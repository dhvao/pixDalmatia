"use strict";

const Jelacic = (() => {
  const kind={name:"Ban Jelačić",hp:286,
    catchphrase:"Half of Zagreb meets under my horse's tail. You get the hooves."};
  const spawn={x:20.5,y:32.5}, approach={x:20.5,y:34.5};
  const pedestalHeight=1.87, wakeTime=1.05;
  const restAngle=.34;
  const bronze={color:[72,100,85],texture:"fine",sculpture:true};
  const patina={...bronze,color:[92,126,102]};
  const shadow={...bronze,color:[47,69,61]};
  const gold={...bronze,color:[191,165,104]};
  const ember={color:[255,165,75],texture:"fine",lit:true};

  function create(area,player,{dist,point,direction,inSight,slide,hurtPlayer,effect}) {
    const boss={id:3,kind:"jelacic",challenge:true,large:true,hitRadius:.92};
    let route=[], routeWait=0;
    function rest() {
      Object.assign(boss,{...spawn,angle:restAngle,approach,hp:kind.hp,maxHp:kind.hp,
        dormant:true,alert:false,phase:"rest",rise:0,labelHeight:4.85,gait:0,pace:0,stun:0,fall:0,hurt:0,
        recovery:0,wind:null,charge:null,attacks:0});
      route=[]; routeWait=0;
    }
    rest();
    function awaken() {
      Object.assign(boss,{dormant:false,alert:true,phase:"rise",approach:null});
    }
    function turn(dir) {
      boss.angle=Math.atan2(-dir.x,dir.y);
    }
    function walk(speed,dt) {
      const goal=area.standingPoint(player);
      if (!goal) return;
      let next=goal;
      if (!area.canTravel(boss,goal)) {
        if (routeWait<=0) {
          route=area.route(boss,Math.floor(goal.x),Math.floor(goal.y)) || [];
          routeWait=.32;
          if (route.length && !area.canTravel(boss,route[0])) {
            route.unshift({x:Math.floor(boss.x)+.5,y:Math.floor(boss.y)+.5});
          }
        }
        while(route.length && dist(boss,route[0])<.07) route.shift();
        if (!route.length) return;
        next=route[0];
      } else {
        route=[]; routeWait=0;
      }
      const dir=direction(boss,next), step=Math.min(dist(boss,next),speed*dt);
      turn(dir);
      if (slide(boss,dir,step)) { boss.gait+=step*4.8; boss.pace=1; }
    }
    function stepEnemy(e,dt) {
      if (!e.hp) { e.fall=Math.max(0,e.fall-dt); return; }
      if (e.dormant) return;
      // Once challenged he follows the hero across the square until one of them falls.
      e.hurt=Math.max(0,e.hurt-dt);
      e.pace=Math.max(0,e.pace-dt*7);
      routeWait-=dt;
      if (e.stun>0) { e.stun=Math.max(0,e.stun-dt); return; }
      if (e.phase==="rise") {
        e.rise=Math.min(1,e.rise+dt/wakeTime);
        const progress=e.rise*e.rise*(3-2*e.rise);
        e.y=spawn.y+(approach.y-spawn.y)*progress;
        e.angle=restAngle*(1-progress);
        e.labelHeight=4.85-(pedestalHeight-.05)*progress;
        if (e.rise===1) { e.phase="hunt"; e.recovery=.35; }
        return;
      }
      const enraged=e.hp<=e.maxHp/2;
      const gap=dist(e,player);
      if (e.wind) {
        const wind=e.wind;
        wind.left-=dt;
        if (wind.left>0) return;
        e.wind=null;
        if (wind.attack==="stomp") {
          effect("slam",e,.45,{radius:wind.radius});
          if (gap<wind.radius && inSight(e,player)) hurtPlayer(enraged?32:24,"jelacic");
          e.recovery=enraged?.72:1.2;
        } else {
          e.charge={dir:direction(e,wind.aim),left:dist(e,wind.aim),hit:false};
        }
        return;
      }
      if (e.charge) {
        const charge=e.charge, step=Math.min(charge.left,(enraged?11.5:9)*dt);
        const clear=slide(e,charge.dir,step);
        charge.left-=step;
        e.gait+=step*5.4; e.pace=1;
        if (!charge.hit && dist(e,player)<1.12 && inSight(e,player)) {
          hurtPlayer(enraged?36:28,"jelacic");
          charge.hit=true;
        }
        if (!clear || charge.left<.001) {
          e.charge=null; e.recovery=enraged?.68:1.1;
          effect("impact",e,.24);
        }
        return;
      }
      e.recovery=Math.max(0,e.recovery-dt);
      const dir=direction(e,player);
      if (!e.recovery && gap<=5.7 && inSight(e,player)) {
        const radius=enraged?2.9:2.45;
        const attack=gap<radius-.20 && (gap<1.5 || e.attacks%2===0) ? "stomp" : "charge";
        const duration=attack==="stomp"?(enraged?.58:.83):(enraged?.52:.78);
        const reach=Math.max(2,Math.min(6.6,gap+.95));
        const aim=attack==="stomp"?point(e):{x:e.x+dir.x*reach,y:e.y+dir.y*reach};
        turn(dir);
        e.attacks++;
        e.wind={attack,radius,duration,left:duration,aim};
      } else if (gap>1.55) walk(enraged?3.15:2.40,dt);
      else turn(dir);
    }
    return {enemies:[boss],stepEnemy,awaken};
  }

  let restingMesh;
  function model(boss) {
    if (boss.dormant && restingMesh) return restingMesh;
    const mesh=[], {box,lathe,surface}=World;
    const c=Math.cos(boss.angle), s=Math.sin(boss.angle);
    const progress=boss.rise*boss.rise*(3-2*boss.rise);
    const wind=boss.wind ? 1-boss.wind.left/boss.wind.duration : 0;
    const rear=.21*(1-progress)+wind*(boss.wind?.attack==="stomp"?.72:.24);
    const ground=.05+(pedestalHeight-.05)*(1-progress);
    const z=ground+.06*Math.sin(boss.gait*2)*boss.pace;
    const at=(u,v,h)=>[boss.x+u*c-v*s,boss.y+u*s+v*c,h];
    const block=(u,v,h,w,d,high,m)=>box(mesh,...at(u,v,h),w,d,high,m,1,boss.angle);
    function oval(u,v,h,w,d,high,m) {
      lathe(mesh,...at(u,v,h-high),[[0,w*.28],[high*.56,w*.88],[high,w],
        [high*1.55,w*.84],[high*2,w*.27]],10,m,boss.angle,d/w);
    }
    function limb(a,b,r0,r1,m) {
      const [dx,dy,dz]=b.map((v,i)=>v-a[i]), length=Math.hypot(dx,dy,dz);
      const axis=[dx/length,dy/length,dz/length], transverse=Math.hypot(dy,dz);
      const across=transverse>.001?[0,-dz/transverse,dy/transverse]:[0,1,0];
      const up=[axis[1]*across[2]-axis[2]*across[1],axis[2]*across[0]-axis[0]*across[2],
        axis[0]*across[1]-axis[1]*across[0]];
      const ring=(p,r)=>Array.from({length:6},(_,i)=>{
        const a=i*Math.PI/3;
        return at(...p.map((v,j)=>v+r*(across[j]*Math.cos(a)+up[j]*Math.sin(a))));
      });
      const start=ring(a,r0), end=ring(b,r1);
      for(let i=0;i<6;i++) {
        const next=(i+1)%6;
        surface(mesh,[start[i],start[next],end[next],end[i]],m);
      }
    }
    oval(0,-.15,z+1.04,.39,.89,.40,bronze);
    oval(0,.51,z+1.15+rear,.35,.42,.38,patina);
    for (const side of [-1,1]) for (const front of [true,false]) {
      const v=front?.53:-.61, phase=boss.gait+(side<0?Math.PI:0)+(front?0:Math.PI);
      const step=Math.sin(phase)*.35*boss.pace;
      const raised=front && side>0 ? .39*(1-progress) : 0;
      const lift=Math.max(0,Math.cos(phase))*.22*boss.pace+(front?rear+raised:0);
      const hoof=[side*.26,v+step+(front?rear*.46+raised*.25:0),ground+lift];
      const knee=[side*.26,v+step*.52+(front?.11:-.16),z+.49+lift*.61];
      limb([side*.24,v,z+1.01+(front?rear:0)],knee,.158,.091,patina);
      limb(knee,[hoof[0],hoof[1],hoof[2]+.12],.092,.068,bronze);
      block(...hoof,.17,.21,.13,shadow);
    }
    limb([0,.51,z+1.32+rear],[0,.89,z+1.99+rear],.27,.17,bronze);
    oval(0,.96,z+1.99+rear,.21,.33,.21,patina);
    oval(0,1.24,z+1.85+rear,.145,.22,.14,shadow);
    for(const side of [-1,1]) {
      limb([side*.11,.91,z+2.12+rear],[side*.14,.87,z+2.31+rear],.068,.015,bronze);
      block(side*.18,1.045,z+2.019+rear,.046,.051,.048,boss.alert?ember:shadow);
    }
    limb([0,-.80,z+1.14],[.07,-1.16,z+.78],.13,.083,shadow);
    limb([.07,-1.16,z+.78],[.13,-1.12,z+.39],.083,.035,shadow);
    block(0,-.27,z+1.30,.64,.54,.19,shadow);
    oval(0,-.27,z+1.81+rear*.42,.23,.16,.40,patina);
    oval(0,-.21,z+2.31+rear*.42,.145,.14,.17,bronze);
    block(0,-.21,z+2.42+rear*.42,.36,.35,.09,shadow);
    for(const side of [-1,1]) {
      limb([side*.13,-.27,z+1.62],[side*.37,-.09,z+1.26],.115,.08,bronze);
      limb([side*.37,-.09,z+1.26],[side*.34,-.28,z+1.00],.08,.06,patina);
    }
    const sword=[-.45,.19,z+2.02+rear*.62];
    limb([-.18,-.25,z+2.0+rear*.42],sword,.099,.068,patina);
    limb(sword,[-.61,.53,z+2.67+rear*.55],.058,.008,boss.alert?gold:patina);
    block(sword[0],sword[1],sword[2],.22,.16,.065,gold);
    limb([.19,-.23,z+1.98],[.14,.50,z+1.64+rear],.088,.057,bronze);
    limb([.14,.50,z+1.64+rear],[.04,1.12,z+1.85+rear],.029,.024,gold);
    if (boss.dormant) restingMesh=mesh;
    return mesh;
  }
  return {kind,spawn,approach,pedestalHeight,create,model};
})();
