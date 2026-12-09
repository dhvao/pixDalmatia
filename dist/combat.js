"use strict";

// All distances use dungeon tiles and all timers use simulation seconds.
const Combat = (() => {
  const abilities = {
    bolt: { key: "Q", name: "Starbolt", cooldown: 1, role: "Ranged", description: "Fire at your target or the nearest visible enemy." },
    teleport: { key: "W", name: "Rift Step", cooldown: 5, role: "Teleport", description: "Teleport instantly to the pointer, anywhere on the map. Foes lose you for a moment." },
    dash: { key: "E", name: "Veilstep", cooldown: 3.5, role: "Evade", description: "Dash toward the pointer or along your path. Evade incoming damage." },
    // game.js places the charge (demolition.js runs the fuse); the bag holds the count.
    tnt: { key: "T", name: "TNT", cooldown: .4, role: "Demolish", description: "Drop a charge at your feet. It explodes after five seconds: walk away." }
  };
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const point = a => ({x:a.x,y:a.y});
  function direction(a,b) {
    const length=dist(a,b);
    if (length < .0001) return {x:-Math.sin(a.angle || 0),y:Math.cos(a.angle || 0)};
    return {x:(b.x-a.x)/length,y:(b.y-a.y)/length};
  }
  function canCross(a,b,area) {
    const ax=Math.floor(a.x), ay=Math.floor(a.y), bx=Math.floor(b.x), by=Math.floor(b.y);
    return area.walkable(bx,by) && (ax===bx || ay===by || (area.walkable(ax,by) && area.walkable(bx,ay)));
  }
  function visible(a,b,area) {
    const steps=Math.ceil(dist(a,b)*10);
    let prev=a;
    for (let i=1;i<=steps;i++) {
      const next={x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps};
      if (!canCross(prev,next,area)) return false;
      prev=next;
    }
    return true;
  }
  // Throwing bosses (Grgur, Kerum). They wake when the hero comes close in
  // plain sight, step down from their plinth or chair to their approach tile,
  // then hunt the hero for the rest of the run: walk into range along the path
  // finder, wind up, and throw at the spot the hero stood on. Only death (theirs
  // or the hero's) or a restart ends the chase.
  //   e.leave     0 → 1 while stepping down; art uses it to stand up or drop.
  //   kind.speed  walking speed in tiles per second.
  function stationaryThrower(enemy,player,{inSight,launch,slide,direction,area},kind,throwFrom) {
    const rest={x:enemy.x,y:enemy.y}, speed=kind.speed ?? 1.8, leaveTime=.7;
    let route=[], routeWait=0;
    enemy.leave=0;
    function walk(e,dt) {
      const goal=area.standingPoint(player);
      if (!goal) return;
      let next=goal;
      if (!area.canTravel(e,goal)) {
        if (routeWait<=0) {
          route=area.route(e,Math.floor(goal.x),Math.floor(goal.y)) || [];
          routeWait=.4;
          if (route.length && !area.canTravel(e,route[0])) route.unshift({x:Math.floor(e.x)+.5,y:Math.floor(e.y)+.5});
        }
        while (route.length && dist(e,route[0])<.07) route.shift();
        if (!route.length) return;
        next=route[0];
      } else { route=[]; routeWait=0; }
      const dir=direction(e,next), step=Math.min(dist(e,next),speed*dt);
      if (step<.001) return;
      e.angle=Math.atan2(-dir.x,dir.y);
      if (slide(e,dir,step)) { e.gait=(e.gait||0)+step; e.pace=1; } else routeWait=0;
    }
    function stepEnemy(e,dt) {
      if (!e.hp) { e.fall=Math.max(0,e.fall-dt); return; }
      const distance=dist(e,player);
      e.hurt=Math.max(0,e.hurt-dt);
      e.release=Math.max(0,e.release-dt);
      e.pace=Math.max(0,(e.pace||0)-dt*6);
      routeWait-=dt;
      if (e.dormant) {
        if (distance>4.25 || !inSight(e,player)) return;
        e.dormant=false; e.alert=true; e.awakening=.85;
      }
      if (e.awakening>0) { e.awakening=Math.max(0,e.awakening-dt); return; }
      if (e.leave<1) {
        // Step down to the approach tile, the first walkable ground.
        e.leave=Math.min(1,e.leave+dt/leaveTime);
        const t=e.leave*e.leave*(3-2*e.leave), to=e.landing||e.approach||rest;
        e.x=rest.x+(to.x-rest.x)*t; e.y=rest.y+(to.y-rest.y)*t;
        return;
      }
      if (e.stun>0) { e.stun=Math.max(0,e.stun-dt); return; }
      if (e.wind) {
        e.wind.left-=dt;
        if (e.wind.left<=0) {
          launch(throwFrom(e),e.wind.aim,true,kind.attack);
          e.release=.45; e.wind=null; e.recovery=kind.recovery;
        }
        return;
      }
      e.recovery=Math.max(0,e.recovery-dt);
      const sight=inSight(e,player);
      if (!e.recovery && distance<=6.5 && sight) {
        e.angle=Math.atan2(e.x-player.x,player.y-e.y);
        e.wind={left:kind.windup,duration:kind.windup,aim:point(player)};
      } else if (distance>3.6 || !sight) walk(e,dt);
      else e.angle=Math.atan2(e.x-player.x,player.y-e.y);
    }
    return {enemies:[enemy],stepEnemy};
  }
  function create(player,startingArea) {
    const state={};
    let area=startingArea, encounter;
    const visits=new Map();
    function reset() {
      area=startingArea;
      visits.clear();
      encounter=null;
      Object.assign(state, {
        hp:100, fatalHit:null, quiet:0, hurt:0, castTime:0, dash:null, target:null,
        cooldown:{bolt:0,teleport:0,dash:0,tnt:0}, shots:[], effects:[], kills:0,
        enemies:[], items:{...Items.empty(),tnt:12}, pickups:[], intro:null
      });
    }
    function enterArea(next,encounters) {
      area=next;
      if (encounters && !visits.has(next)) {
        visits.set(next,encounters.create(next,player,{dist,point,direction,inSight,slide,hurtPlayer,launch,effect,drop,items:state.items,area:next}));
      }
      encounter=visits.get(next);
      state.enemies=encounter?.enemies ?? [];
      state.pickups=state.pickups.filter(p=>p.area===next);
      state.target=null;
      state.dash=null;
      state.shots=[];
      state.effects=[];
      state.castTime=0;
    }
    const inSight=(a,b)=>visible(a,b,area.sightGrid || area);
    function canChallenge(enemy) {
      return enemy?.challenge && enemy.dormant && !enemy.friendly && enemy.hp>0 && state.hp>0 &&
        dist(player,enemy.approach)<=3 && inSight(player,enemy);
    }
    function challenge(enemy) {
      if (!canChallenge(enemy) || !state.enemies.includes(enemy)) return false;
      encounter.awaken(enemy);
      return true;
    }
    // Items: an encounter can drop one on the ground; walking over it picks it up.
    // A figure with `wants` takes that item from the player (see trenerka.js).
    function drop(item,where) {
      state.pickups.push({type:"pickup",item,...point(where),area});
    }
    function canGive(enemy) {
      return Boolean(enemy?.wants) && !enemy.friendly && enemy.dormant && enemy.hp>0 && state.hp>0 &&
        state.items[enemy.wants]>0 && dist(player,enemy)<=3.4 && inSight(player,enemy);
    }
    function give(enemy) {
      if (!canGive(enemy) || !state.enemies.includes(enemy) || !encounter.receive?.(enemy,enemy.wants)) return false;
      state.items[enemy.wants]--;
      effect("gift",enemy,1.4,{item:enemy.wants});
      return true;
    }
    function effect(type,where,duration,extra={}) {
      state.effects.push({type,...point(where),age:0,duration,...extra});
    }
    function hurtPlayer(amount,source) {
      if (state.dash || state.blink>0 || state.hp<=0) return;
      state.hp=Math.max(0,state.hp-amount);
      if (!state.hp) state.fatalHit=source;
      state.hurt=.24;
      state.quiet=0;
      effect("damage",player,.65,{amount,hostile:true});
    }
    function hurtEnemy(enemy,amount,stagger=0) {
      if (enemy.hp<=0) return;
      enemy.hp=Math.max(0,enemy.hp-amount);
      enemy.hurt=.18;
      enemy.alert=true;
      effect("damage",enemy,.65,{amount,hostile:false});
      if (stagger) {
        enemy.wind=null; enemy.pounce=null; enemy.charge=null; enemy.stun=stagger;
        enemy.recovery=Math.max(enemy.recovery,.8);
      }
      if (!enemy.hp) {
        enemy.wind=null; enemy.pounce=null; enemy.charge=null;
        enemy.fall=.46;
        state.kills++;
        if (state.target===enemy) state.target=null;
        effect("shatter",enemy,.65,{kind:enemy.kind});
      }
    }
    function canBolt(enemy) {
      return enemy && !enemy.dormant && enemy.hp>0 && dist(player,enemy)<=7 && inSight(player,enemy);
    }
    function launch(from,toward,hostile,type) {
      const dir=direction(from,toward);
      state.shots.push({...point(from),dir,hostile,type,aimDistance:dist(from,toward),remaining:7.4,speed:hostile?4.5:12});
    }
    function cast(id,aim) {
      if (state.hp<=0 || state.cooldown[id]>0 || state.dash) return false;
      const forward={x:player.x-Math.sin(player.angle),y:player.y+Math.cos(player.angle)};
      if (id==="bolt") {
        const target=canBolt(state.target) ? state.target :
          state.enemies.filter(canBolt).sort((a,b)=>dist(a,player)-dist(b,player))[0];
        const toward=target || aim || forward;
        const d=direction(player,toward);
        player.angle=Math.atan2(-d.x,d.y);
        launch(player,toward,false);
      } else if (id==="teleport") {
        // Land on the open ground nearest the pointer, anywhere in the area.
        const dir=direction(player,aim || forward);
        let spot=aim ? area.standingPoint(aim) : null;
        for (let r=.5;r<=4 && !spot && aim;r+=.5) for (let k=0;k<16 && !spot;k++) {
          const a=k*Math.PI/8;
          spot=area.standingPoint({x:aim.x+Math.cos(a)*r,y:aim.y+Math.sin(a)*r});
        }
        if (!spot || dist(player,spot)<1) return false;
        const from=point(player);
        effect("vanish",from,.42,{to:point(spot)});
        player.x=spot.x; player.y=spot.y;
        player.angle=Math.atan2(-dir.x,dir.y);
        state.shots=state.shots.filter(s=>!s.hostile || dist(s,spot)>1.2);
        for (const e of state.enemies) { e.wind=null; e.pounce=null; e.charge=null; }
        state.blink=.3;
        effect("arrive",spot,.55,{from});
      } else if (id==="dash") {
        const dir=direction(player,aim || forward);
        const first={x:player.x+dir.x*.18,y:player.y+dir.y*.18};
        if (!area.canTravel(player,first)) return false;
        player.angle=Math.atan2(-dir.x,dir.y);
        state.dash={dir,left:.26,trail:0};
      } else return false;
      state.cooldown[id]=abilities[id].cooldown;
      state.castTime=.38;
      return true;
    }
    function stepShots(dt) {
      state.shots=state.shots.filter(shot=>{
        let travel=Math.min(shot.remaining,shot.speed*dt);
        while (travel>.00001) {
          const length=Math.min(.12,travel);
          const next={x:shot.x+shot.dir.x*length,y:shot.y+shot.dir.y*length};
          if (!canCross(shot,next,area.sightGrid || area)) { effect("impact",shot,.22); return false; }
          Object.assign(shot,next);
          travel-=length; shot.remaining-=length;
          if (shot.hostile && dist(shot,player)<.38 && inSight(shot,player)) {
            hurtPlayer(12,shot.type); effect("impact",shot,.22); return false;
          }
          if (!shot.hostile) {
            const hit=state.enemies.find(e=>e.hp>0 && !e.dormant && dist(shot,e)<(e.hitRadius ?? .46) && inSight(shot,e));
            if (hit) { hurtEnemy(hit,22); effect("impact",shot,.22); return false; }
          }
        }
        return shot.remaining>.00001;
      });
    }
    function slide(actor,dir,length) {
      while (length>.00001) {
        const step=Math.min(.10,length);
        const next={x:actor.x+dir.x*step,y:actor.y+dir.y*step};
        if (!area.canTravel(actor,next)) return false;
        Object.assign(actor,next);
        length-=step;
      }
      return true;
    }
    function step(dt) {
      if (state.hp<=0) return;
      for (const id of Object.keys(abilities)) state.cooldown[id]=Math.max(0,state.cooldown[id]-dt);
      state.hurt=Math.max(0,state.hurt-dt);
      state.castTime=Math.max(0,state.castTime-dt);
      state.blink=Math.max(0,(state.blink||0)-dt);
      if (state.dash) {
        const dash=state.dash;
        dash.trail-=dt;
        if (dash.trail<=0) { effect("echo",player,.23); dash.trail=.045; }
        if (!slide(player,dash.dir,Math.min(dt,dash.left)*11)) dash.left=0;
        dash.left-=dt;
      }
      for (const fx of state.effects) {
        fx.age+=dt;
      }
      state.effects=state.effects.filter(fx=>fx.age<fx.duration);
      for (const enemy of state.enemies) encounter.stepEnemy(enemy,dt);
      // A boss that is awake but not yet introduced gets its intro card (game.js
      // pauses for it). This covers waking on approach and the Challenge button.
      for (const enemy of state.enemies) {
        if (enemy.dormant || enemy.introduced || enemy.npc || enemy.hp<=0 || state.intro) continue;
        enemy.introduced=true;
        state.intro=enemy;
      }
      stepShots(dt);
      state.pickups=state.pickups.filter(p=>{
        if (p.area!==area || dist(player,p)>.75) return true;
        state.items[p.item]=(state.items[p.item]||0)+1;
        effect("pickup",player,1.6,{item:p.item});
        return false;
      });
      if (state.dash?.left<=0) state.dash=null;
      state.quiet=state.enemies.some(e=>e.hp && e.alert) ? 0 : state.quiet+dt;
      if (state.hp>0 && state.quiet>5) state.hp=Math.min(100,state.hp+dt*3);
    }
    reset();
    // hurtPlayer, hurtEnemy and effect are shared with TNT blasts (game.js).
    return {state,reset,cast,step,canBolt,canChallenge,challenge,canGive,give,enterArea,hurtPlayer,hurtEnemy,effect};
  }
  return {create,abilities,visible,stationaryThrower};
})();
