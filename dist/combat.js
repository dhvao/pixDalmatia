"use strict";

// All distances use dungeon tiles and all timers use simulation seconds.
const Combat = (() => {
  const abilities = {
    bolt: { key: "Q", name: "Starbolt", cooldown: 1, role: "Ranged", description: "Fire at your target or the nearest visible enemy." },
    nova: { key: "W", name: "Ember Nova", cooldown: 4.5, role: "Area stun", description: "Release a ring that damages and staggers nearby foes." },
    dash: { key: "E", name: "Veilstep", cooldown: 3.5, role: "Evade", description: "Dash toward the pointer or along your path. Evade incoming damage." }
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
  // Fixed encounters wake on a clear approach and throw at the marked spot.
  function stationaryThrower(enemy,player,{inSight,launch},kind,throwFrom) {
    const restAngle=enemy.angle;
    function stepEnemy(e,dt) {
      if (!e.hp) { e.fall=Math.max(0,e.fall-dt); return; }
      const distance=dist(e,player);
      e.hurt=Math.max(0,e.hurt-dt);
      e.release=Math.max(0,e.release-dt);
      if (e.dormant) {
        if (distance>4.25 || !inSight(e,player)) return;
        e.dormant=false; e.alert=true; e.awakening=.85;
      }
      if (distance>8) {
        e.dormant=true; e.alert=false; e.wind=null; e.recovery=0;
        e.angle=restAngle; e.stun=0; e.release=0; e.awakening=0;
        return;
      }
      if (e.awakening>0) { e.awakening=Math.max(0,e.awakening-dt); return; }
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
      if (!e.recovery && distance<=6.5 && inSight(e,player)) {
        e.angle=Math.atan2(e.x-player.x,player.y-e.y);
        e.wind={left:kind.windup,duration:kind.windup,aim:point(player)};
      }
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
        cooldown:{bolt:0,nova:0,dash:0}, shots:[], effects:[], kills:0,
        enemies:[]
      });
    }
    function enterArea(next,encounters) {
      area=next;
      if (encounters && !visits.has(next)) {
        visits.set(next,encounters.create(next,player,{dist,point,direction,inSight,slide,hurtPlayer,launch,effect}));
      }
      encounter=visits.get(next);
      state.enemies=encounter?.enemies ?? [];
      state.target=null;
      state.dash=null;
      state.shots=[];
      state.effects=[];
      state.castTime=0;
    }
    const inSight=(a,b)=>visible(a,b,area.sightGrid || area);
    function canChallenge(enemy) {
      return enemy?.challenge && enemy.dormant && enemy.hp>0 && state.hp>0 &&
        dist(player,enemy.approach)<=3 && inSight(player,enemy);
    }
    function challenge(enemy) {
      if (!canChallenge(enemy) || !state.enemies.includes(enemy)) return false;
      encounter.awaken();
      return true;
    }
    function effect(type,where,duration,extra={}) {
      state.effects.push({type,...point(where),age:0,duration,...extra});
    }
    function hurtPlayer(amount,source) {
      if (state.dash || state.hp<=0) return;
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
      } else if (id==="nova") {
        effect("nova",player,.52,{hit:new Set()});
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
      if (state.dash) {
        const dash=state.dash;
        dash.trail-=dt;
        if (dash.trail<=0) { effect("echo",player,.23); dash.trail=.045; }
        if (!slide(player,dash.dir,Math.min(dt,dash.left)*11)) dash.left=0;
        dash.left-=dt;
      }
      for (const fx of state.effects) {
        fx.age+=dt;
        if (fx.type!=="nova") continue;
        const radius=Math.min(1,fx.age/fx.duration)*3.2;
        for (const enemy of state.enemies) {
          if (enemy.hp && !enemy.dormant && !fx.hit.has(enemy.id) && dist(enemy,fx)<=radius+.24 && inSight(fx,enemy)) {
            fx.hit.add(enemy.id); hurtEnemy(enemy,30,.85);
          }
        }
      }
      state.effects=state.effects.filter(fx=>fx.age<fx.duration);
      for (const enemy of state.enemies) encounter.stepEnemy(enemy,dt);
      stepShots(dt);
      if (state.dash?.left<=0) state.dash=null;
      state.quiet=state.enemies.some(e=>e.hp && e.alert) ? 0 : state.quiet+dt;
      if (state.hp>0 && state.quiet>5) state.hp=Math.min(100,state.hp+dt*3);
    }
    reset();
    return {state,reset,cast,step,canBolt,canChallenge,challenge,enterArea};
  }
  return {create,abilities,visible,stationaryThrower};
})();
