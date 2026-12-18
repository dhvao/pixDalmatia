"use strict";

// All distances use dungeon tiles and all timers use simulation seconds.
const Combat = (() => {
  const abilities = {
    bolt: { key: "Q", name: "Attack", cooldown: .8, role: "Melee", description: "Two quick energy slashes, then a ground slam that staggers." },
    teleport: { key: "W", name: "Teleport", cooldown: 5, role: "Teleport", description: "Teleport instantly to the pointer, anywhere on the map. Foes lose you for a moment." },
    beam: { key: "E", name: "Beam", cooldown: 15, role: "Energy", description: "Rise, gather a white ball of light and pour it out as a beam you can steer." },
    // game.js places the charge (demolition.js runs the fuse); the bag holds the count.
    tnt: { key: "T", name: "TNT", cooldown: .45, role: "Throw", description: "Throw a stick at the pointer. It explodes on whatever it hits." }
  };
  // The attack is a chain of three, in order. `half` is how far a blow reaches to
  // either side of the aim, in radians; `cooldown` is the wait before the next.
  const chain = [
    { damage: 12, half: 1.25, cooldown: .26, stagger: 0 },
    { damage: 12, half: 1.25, cooldown: .3, stagger: 0 },
    { damage: 30, half: Math.PI, cooldown: .8, stagger: .6 }
  ];
  const reach = 3;       // tiles from the hero to the edge of a foe
  const chainWait = .7;  // once ready, how long the chain waits before starting over
  // The beam: seconds for each stage, then damage every `tick` to whatever lies
  // within `width` tiles of its line. While firing it swings at `turn` radians a
  // second. `height` is how far off the ground the hero floats.
  const beamRules = { rise: .45, charge: .85, fire: 2, fall: .4, tick: .2, damage: 18,
    length: 8, width: .6, turn: 2.8, height: 1.4 };
  const ease = v => { const t=Math.max(0,Math.min(1,v)); return t*t*(3-2*t); };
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
  // `moves`, for a statue with attacks of its own (grgur.js): tick(e,dt) runs
  // what it has loosed, choose(e,distance,sight) returns the next windup or
  // nothing, release(e,wind) looses it. Without it, it throws `kind.attack`.
  function stationaryThrower(enemy,player,{inSight,launch,slide,direction,area},kind,throwFrom,moves) {
    const rest={x:enemy.x,y:enemy.y}, speed=kind.speed ?? 1.8, leaveTime=.7;
    let route=[], routeWait=0;
    enemy.leave=0;
    function face(e,goal,dt) {
      const heading=Math.atan2(e.x-goal.x,goal.y-e.y);
      if(!kind.turnSpeed) { e.angle=heading; return; }
      const delta=heading-e.angle, turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      e.angle+=Math.sign(turn)*Math.min(Math.abs(turn),kind.turnSpeed*dt);
    }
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
      face(e,next,dt);
      if (slide(e,dir,step)) { e.gait=(e.gait||0)+step; e.pace=1; } else routeWait=0;
    }
    function stepEnemy(e,dt) {
      if (!e.hp) { e.fall=Math.max(0,e.fall-dt); return; }
      const distance=dist(e,player);
      e.hurt=Math.max(0,e.hurt-dt);
      e.release=Math.max(0,e.release-dt);
      e.pace=Math.max(0,(e.pace||0)-dt*6);
      routeWait-=dt;
      moves?.tick(e,dt);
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
        if(kind.turnSpeed) face(e,e.wind.aim,dt);
        e.wind.left-=dt;
        if (e.wind.left<=0) {
          if (moves) moves.release(e,e.wind);
          else launch(throwFrom(e),e.wind.aim,true,kind.attack);
          e.release=.45; e.wind=null; e.recovery=kind.recovery;
        }
        return;
      }
      e.recovery=Math.max(0,e.recovery-dt);
      const sight=inSight(e,player);
      const next=!e.recovery && (moves ? moves.choose(e,distance,sight) :
        distance<=6.5 && sight && {left:kind.windup,duration:kind.windup,aim:point(player)});
      if (next) {
        face(e,player,dt);
        e.wind=next;
      } else if (distance>3.6 || !sight) walk(e,dt);
      else face(e,player,dt);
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
        hp:100, fatalHit:null, quiet:0, hurt:0, castTime:0, beam:null, target:null,
        cooldown:{bolt:0,teleport:0,beam:0,tnt:0}, chain:{step:0,left:0}, shots:[], effects:[], kills:0,
        enemies:[], items:{...Items.empty(),tnt:30}, pickups:[], intro:null
      });
    }
    function enterArea(next,encounters) {
      area=next;
      if (encounters && !visits.has(next)) {
        visits.set(next,encounters.create(next,player,{dist,point,direction,inSight,slide,hurtPlayer,launch,effect,drop,items:state.items,area:next}));
      }
      encounter=visits.get(next);
      state.enemies=encounter?.enemies ?? [];
      state.target=null;
      state.beam=null;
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
      if (state.beam || state.blink>0 || state.hp<=0) return;
      state.hp=Math.max(0,state.hp-amount);
      if (!state.hp) state.fatalHit=source;
      state.hurt=.24;
      state.quiet=0;
      effect("damage",player,.65,{amount,hostile:true});
    }
    function hurtEnemy(enemy,amount,stagger=0) {
      if (enemy.hp<=0) return;
      // A boss fight may hold some of a blow back, or double it (encounter.js).
      if (enemy.take) { amount=enemy.take(amount); if (!amount) return; }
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
      return enemy && !enemy.dormant && enemy.hp>0 && dist(player,enemy)-(enemy.reach ?? 0)<=reach && inSight(player,enemy);
    }
    function launch(from,toward,hostile,type) {
      const dir=direction(from,toward);
      state.shots.push({...point(from),dir,hostile,type,aimDistance:dist(from,toward),remaining:7.4,speed:hostile?4.5:12});
    }
    // Blows wear down whatever stands in their way (game.js breaks the masonry).
    function strikeWalls(aim,half) {
      const grid=area.sightGrid || area, hit=new Set();
      const angles=half<Math.PI ? [aim] : Array.from({length:8},(_,i)=>aim+i*Math.PI/4);
      for (const a of angles) {
        let prev=point(player);
        for (let r=.25;r<=reach;r+=.25) {
          const next={x:player.x+Math.cos(a)*r,y:player.y+Math.sin(a)*r};
          if (!canCross(prev,next,grid)) {
            const tile=Math.floor(next.x)+","+Math.floor(next.y);
            if (!hit.has(tile)) { hit.add(tile); state.onWall?.(next); }
            break;
          }
          prev=next;
        }
      }
    }
    function strike(toward) {
      if (state.chain.left<=0) state.chain.step=0;
      const number=state.chain.step, blow=chain[number];
      const d=direction(player,toward), aim=Math.atan2(d.y,d.x);
      player.angle=Math.atan2(-d.x,d.y);
      for (const e of state.enemies) {
        if (!canBolt(e)) continue;
        const off=Math.atan2(e.y-player.y,e.x-player.x)-aim;
        // A foe right on top of the hero is caught whichever way the blow swings.
        const beside=dist(player,e)-(e.reach ?? 0)<=.8;
        if (!beside && Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))>blow.half) continue;
        hurtEnemy(e,blow.damage,blow.stagger);
        effect("impact",e,.22);
      }
      strikeWalls(aim,blow.half);
      if (blow.stagger) {
        effect("quake",player,.6,{radius:reach});
        state.onSlam?.(point(player));
      } else effect("slash",player,.24,{aim,radius:reach,half:blow.half,way:number?-1:1});
      state.chain.step=(number+1)%chain.length;
      state.chain.left=blow.cooldown+chainWait;
      return blow.cooldown;
    }
    function cast(id,aim) {
      if (state.hp<=0 || state.cooldown[id]>0 || state.beam) return false;
      const forward={x:player.x-Math.sin(player.angle),y:player.y+Math.cos(player.angle)};
      let cooldown=abilities[id]?.cooldown;
      if (id==="bolt") {
        const target=canBolt(state.target) ? state.target :
          state.enemies.filter(canBolt).sort((a,b)=>dist(a,player)-dist(b,player))[0];
        cooldown=strike(target || aim || forward);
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
      } else if (id==="beam") {
        // Without a pointer it opens on the nearest foe, which may then be steered.
        const foe=state.enemies.filter(e=>e.hp>0 && !e.dormant && dist(player,e)<=beamRules.length)
          .sort((a,b)=>dist(a,player)-dist(b,player))[0];
        const d=direction(player,aim || foe || forward), angle=Math.atan2(d.y,d.x);
        player.angle=Math.atan2(-d.x,d.y);
        state.beam={t:0,angle,want:angle,lift:0,thrust:0,ticks:0};
        state.target=null;
      } else return false;
      state.cooldown[id]=cooldown;
      state.castTime=.38;
      return true;
    }
    // Point the beam at a spot; it swings round to it.
    function aimBeam(at) {
      if (state.beam && dist(player,at)>.4) state.beam.want=Math.atan2(at.y-player.y,at.x-player.x);
    }
    // One beat of damage: everything along the line, straight through walls.
    function burn(angle) {
      const c=Math.cos(angle), s=Math.sin(angle);
      for (const e of state.enemies) {
        if (e.hp<=0 || e.dormant) continue;
        const x=e.x-player.x, y=e.y-player.y, radius=e.hitRadius ?? .46;
        const along=x*c+y*s;
        if (along>0 && along<=beamRules.length+radius && Math.abs(x*s-y*c)<=beamRules.width+radius)
          hurtEnemy(e,beamRules.damage);
      }
      // Three lines of spots across its width, for game.js to break what is there.
      const spots=[];
      for (let r=1;r<=beamRules.length;r+=.5) for (const side of [-.45,0,.45])
        spots.push({x:player.x+c*r-s*side,y:player.y+s*r+c*side});
      state.onBeam?.(spots);
    }
    function stepBeam(dt) {
      const beam=state.beam, rules=beamRules;
      beam.t+=dt;
      const start=rules.rise+rules.charge, end=start+rules.fire;
      const down=ease((beam.t-end)/rules.fall);
      beam.lift=ease(beam.t/rules.rise)*(1-down);
      beam.thrust=ease((beam.t-start+.12)/.12)*(1-down);
      // It turns freely while gathering and heavily once it is firing.
      const off=beam.want-beam.angle, turn=Math.atan2(Math.sin(off),Math.cos(off));
      const most=(beam.t<start?12:rules.turn)*dt;
      if (beam.t<end) beam.angle+=Math.max(-most,Math.min(most,turn));
      player.angle=Math.atan2(-Math.cos(beam.angle),Math.sin(beam.angle));
      const beats=Math.round(rules.fire/rules.tick);
      while (beam.ticks<beats && beam.t>=start+beam.ticks*rules.tick) {
        beam.ticks++;
        burn(beam.angle);
      }
      if (beam.t>=end+rules.fall) state.beam=null;
    }
    function stepShots(dt) {
      state.shots=state.shots.filter(shot=>{
        let travel=Math.min(shot.remaining,shot.speed*dt);
        while (travel>.00001) {
          const length=Math.min(.12,travel);
          const next={x:shot.x+shot.dir.x*length,y:shot.y+shot.dir.y*length};
          if (!canCross(shot,next,area.sightGrid || area)) {
            effect("impact",shot,.22);
            return false;
          }
          Object.assign(shot,next);
          travel-=length; shot.remaining-=length;
          if (shot.hostile && dist(shot,player)<.38 && inSight(shot,player)) {
            hurtPlayer(12,shot.type); effect("impact",shot,.22); return false;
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
      state.chain.left=Math.max(0,state.chain.left-dt);
      state.blink=Math.max(0,(state.blink||0)-dt);
      if (state.beam) stepBeam(dt);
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
      state.quiet=state.enemies.some(e=>e.hp && e.alert) ? 0 : state.quiet+dt;
      if (state.hp>0 && state.quiet>5) state.hp=Math.min(100,state.hp+dt*3);
    }
    function save(areaIds) {
      const enemies={};
      for(const [place,visit] of visits) {
        if(!areaIds.has(place)) continue;
        enemies[areaIds.get(place)]=visit.enemies.flatMap((e,index)=>e.boss?[]:[{
          index,kind:e.kind,hp:e.hp,x:e.x,y:e.y,angle:e.angle,dormant:e.dormant,
          introduced:e.introduced,friendly:e.friendly,alert:e.alert
        }]);
      }
      const pickups=state.pickups.filter(p=>areaIds.has(p.area)).map(({item,x,y,area})=>({item,x,y,area:areaIds.get(area)}));
      return {enemies,pickups,kills:state.kills};
    }
    function restore(saved,areas) {
      if(!saved) return;
      const current=area;
      for(const [id,enemies] of Object.entries(saved.enemies ?? {})) {
        const place=Object.hasOwn(areas,id) && areas[id];
        if(!place?.encounter || !Array.isArray(enemies)) continue;
        enterArea(place,place.encounter);
        for(const {index,kind,...data} of enemies) {
          const enemy=state.enemies[index];
          if(enemy && !enemy.boss && enemy.kind===kind && Number.isFinite(data.hp)) Object.assign(enemy,data);
        }
      }
      enterArea(current,current.encounter);
      state.pickups=(saved.pickups ?? []).filter(p=>Object.hasOwn(Items.catalog,p.item) &&
        Object.hasOwn(areas,p.area) && Number.isFinite(p.x) && Number.isFinite(p.y))
        .map(p=>({...p,type:"pickup",area:areas[p.area]}));
      if(Number.isSafeInteger(saved.kills)) state.kills=saved.kills;
    }
    reset();
    // hurtPlayer, hurtEnemy and effect are shared with TNT blasts (game.js).
    return {state,reset,save,restore,cast,step,aimBeam,canBolt,canChallenge,challenge,canGive,give,enterArea,hurtPlayer,hurtEnemy,effect};
  }
  return {create,abilities,beamRules,visible,stationaryThrower};
})();
