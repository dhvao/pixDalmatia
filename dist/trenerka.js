"use strict";

// Jure: a man in a black three-stripe tracksuit standing by the
// church on Gospin otok in Solin. He is not a boss and never fights. He asks
// everyone who comes near for a cigarette. Kerum drops a pack when he is
// defeated; walk over it to pick it up, then press F (or "Give Jure a
// cigarette") beside Jure. He lights up and thanks you.
//
// He lives in the encounter list so he gets a nameplate, a speech line and the
// give action, but he is always `dormant`, so spells and targeting ignore him.
const Trenerka = (() => {
  const kind={name:"Jure",npc:true};
  const restAngle=-.55, askRange=3.4;
  const lines={
    ask:"Imaš cigaretu, brate? (Got a cigarette, mate?)",
    waiting:"E, to je to! Daj jednu. (That's the one! Go on.)",
    thanks:"Fala, legendo! (Cheers, legend!)",
    smoking:"Solin je najlipši. (Best town there is.)"
  };
  const material=color=>({color,texture:"fine",sculpture:true});
  const suit=material([32,34,42]), suitLight=material([52,55,66]), stripe=material([238,238,232]);
  const skin=material([222,166,128]), hair=material([42,34,30]), stubble=material([150,112,92]);
  const shoe=material([240,240,236]), sole=material([60,60,64]);
  const ember={color:[255,150,70],texture:"fine",lit:true};
  const paper=material([244,242,236]), filter=material([214,150,90]);

  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function frame({x,y},angle) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return (u,v,z)=>[x+u*c-v*s,y+u*s+v*c,z];
  }
  // A tube along an axis, the same construction Kerum's arms use.
  function taper(mesh,start,end,rings,m) {
    const offset=end.map((v,i)=>v-start[i]), length=Math.hypot(...offset)||1e-6;
    const [x,y,z]=offset.map(v=>v/length);
    const level=Math.hypot(x,y), side=level>.001?[-y/level,x/level,0]:[1,0,0];
    const up=[-z*side[1],z*side[0],x*side[1]-y*side[0]];
    const count=8;
    const loops=rings.map(([t,r])=>Array.from({length:count},(_,i)=>{
      const a=i*2*Math.PI/count;
      return start.map((v,k)=>v+offset[k]*t+r*(side[k]*Math.cos(a)+up[k]*Math.sin(a)));
    }));
    for (let n=1;n<loops.length;n++) for (let i=0;i<count;i++) {
      const j=(i+1)%count;
      World.surface(mesh,[loops[n-1][i],loops[n-1][j],loops[n][j],loops[n][i]],m);
    }
  }
  // A tracksuit sleeve or leg with three white stripes down its outer side.
  function limb(mesh,a,b,r0,r1,outward) {
    taper(mesh,a,b,[[0,r0*.9],[.15,r0],[.85,r1],[1,r1*.9]],suit);
    for (const k of [-.045,0,.045]) {
      const shift=p=>[p[0]+outward[0]*r0*.92-k*outward[1],p[1]+outward[1]*r0*.92+k*outward[0],p[2]];
      taper(mesh,shift(a),shift(b),[[0,.018],[1,.016]],stripe);
    }
  }

  function create(area,player,helpers) {
    const spot=Solin.jure;
    const man={id:5,kind:"jure",npc:true,...spot,approach:spot.approach,large:true,wants:"cigarette",
      labelHeight:2.45,angle:restAngle,hp:1,maxHp:1,dormant:true,alert:false,
      hurt:0,fall:0,stun:0,friendly:false,speech:null,shout:0,smoke:0};
    function stepEnemy(e,dt) {
      e.shout=Math.max(0,e.shout-dt);
      const distance=helpers.dist(e,player), near=distance<=askRange && helpers.inSight(e,player);
      if (e.friendly) e.smoke+=dt;
      if (!e.shout) e.speech=distance>=7?null:e.friendly?lines.smoking:
        near && helpers.items.cigarette>0?lines.waiting:lines.ask;
      // He turns to whoever is talking to him.
      e.angle=near?Math.atan2(e.x-player.x,player.y-e.y):restAngle;
    }
    return {
      enemies:[man],stepEnemy,
      receive(enemy,item) {
        if (enemy!==man || item!=="cigarette" || man.friendly) return false;
        man.friendly=true; man.speech=lines.thanks; man.shout=3;
        return true;
      }
    };
  }

  // He is drawn like a resting statue, so reuse the mesh while nothing changes.
  let cached={key:null,mesh:null};
  function model(e,now) {
    const key=e.angle.toFixed(3)+","+e.friendly+","+(e.friendly && Math.sin(e.smoke*.9)>.35)+","+(Math.sin(now*1.7)>-.2);
    if (cached.key===key) return cached.mesh;
    const mesh=[], at=frame(e,e.angle), breath=0;
    const right=[Math.cos(e.angle),Math.sin(e.angle)], front=[-Math.sin(e.angle),Math.cos(e.angle)];
    for (const side of [-1,1]) {
      const out=[right[0]*side,right[1]*side];
      const hip=at(side*.17,0,.98), knee=at(side*.19,.05,.54), ankle=at(side*.2,0,.12);
      limb(mesh,hip,knee,.15,.12,out);
      limb(mesh,knee,ankle,.12,.09,out);
      const [fx,fy]=at(side*.2,.1,0);
      World.box(mesh,fx,fy,.04,.2,.38,.14,shoe,1,e.angle);
      World.box(mesh,fx,fy,.02,.21,.39,.04,sole,1,e.angle);
    }
    // Zipped jacket with a collar and a white stripe down the zip.
    const pelvis=at(0,0,1.0), chest=at(0,0,1.62+breath);
    taper(mesh,pelvis,chest,[[0,.22],[.3,.27],[.8,.27],[1,.2]],suit);
    taper(mesh,chest,[chest[0],chest[1],chest[2]+.12],[[0,.17],[1,.13]],suitLight);
    World.box(mesh,pelvis[0]+front[0]*.26,pelvis[1]+front[1]*.26,1.05,.03,.03,.55,stripe,1,e.angle);
    // Arms hang loose; once he has a cigarette the right hand holds it.
    const smoking=e.friendly && Math.sin(e.smoke*.9)>.35;
    for (const side of [-1,1]) {
      const out=[right[0]*side,right[1]*side];
      const shoulder=at(side*.3,0,1.56+breath);
      const elbow=side<0 && smoking?at(-.36,.18,1.28):at(side*.35,.04,1.18);
      const hand=side<0 && smoking?at(-.12,.3,1.82):at(side*.34,.1,.86);
      limb(mesh,shoulder,elbow,.1,.085,out);
      limb(mesh,elbow,hand,.085,.07,out);
      World.lathe(mesh,...hand,[[0,.06],[.08,.075],[.14,.05]],6,skin);
    }
    // Head: buzz cut, stubble and, once given one, a lit cigarette.
    const neck=[chest[0],chest[1],chest[2]+.1], head=[neck[0],neck[1],neck[2]+.22];
    World.lathe(mesh,...neck,[[0,.09],[.12,.1]],7,skin);
    World.lathe(mesh,...head,[[0,.15],[.1,.2],[.24,.21],[.36,.17],[.42,.06]],10,skin);
    World.lathe(mesh,head[0],head[1],head[2]+.24,[[0,.2],[.1,.18],[.18,.06]],10,hair);
    const face=(dv,dz)=>[head[0]+front[0]*dv,head[1]+front[1]*dv,head[2]+dz];
    World.box(mesh,...face(.17,.0),.2,.06,.1,stubble,1,e.angle);
    for (const side of [-1,1]) {
      const [ex,ey,ez]=face(.19,.2);
      World.box(mesh,ex+side*.07*right[0],ey+side*.07*right[1],ez,.05,.03,.04,hair,1,e.angle);
    }
    if (e.friendly) {
      const lip=face(.2,.08), tip=[lip[0]+front[0]*.22+right[0]*.05,lip[1]+front[1]*.22+right[1]*.05,lip[2]-.03];
      taper(mesh,lip,tip,[[0,.02],[1,.022]],paper);
      taper(mesh,lip,mix(lip,tip,.25),[[0,.023],[1,.023]],filter);
      if (Math.sin(now*1.7)>-.2) World.box(mesh,...tip,.045,.045,.045,ember);
    }
    cached={key,mesh};
    return mesh;
  }

  return {kind,lines,create,model};
})();
