"use strict";

const Kerum = (() => {
  const kind={name:"Kerum",attack:"prsut",hp:88,windup:1.10,recovery:1.65,speed:1.9,
    catchphrase:"Who ordered the pršut? Doesn't matter, it's already on its way!"};
  const material=color=>({color,texture:"fine",sculpture:true});
  const navy=material([53,71,99]), trousers=material([38,50,73]), shirt=material([30,45,66]);
  const skin=material([221,158,122]), cheek=material([241,179,142]), hair=material([157,155,147]);
  const shadow=material([67,42,39]), white=material([240,236,219]), gold=material([221,177,78]);
  const chairFrame=material([235,209,166]), chairSeat=material([183,104,65]);
  const glass=material([179,209,199]), drink=material([199,152,75]);
  const meat=material([189,56,48]), rind=material([250,199,141]), crust=material([130,62,42]);
  const restAngle=.12;

  function frame({x,y},angle) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return (u,v,z)=>[x+u*c-v*s,y+u*s+v*c,z];
  }
  function upperBody(e) {
    // Seated he only twists at the waist; once he is up (e.leave) he turns fully.
    if (e.leave>0) return e.angle;
    const delta=e.angle-restAngle;
    const turn=Math.max(-.90,Math.min(.90,Math.atan2(Math.sin(delta),Math.cos(delta))));
    return restAngle+turn;
  }
  function throwingHand(wind,release) {
    return [-.65-.21*wind+.18*release,.33-.39*wind+.51*release,1.12+.88*wind+.30*release];
  }
  function create(area,player,helpers) {
    const seated={id:2,kind:"kerum",...area.kerum,large:true,labelHeight:2.74,hitRadius:.63,
      angle:restAngle,hp:kind.hp,maxHp:kind.hp,dormant:true,alert:false,hurt:0,fall:0,stun:0,
      awakening:0,release:0,recovery:0,wind:null};
    return Combat.stationaryThrower(seated,player,helpers,kind,e=>{
      const [x,y]=frame(e,upperBody(e))(...throwingHand(0,1));
      return {x,y};
    });
  }

  function chair(mesh,where) {
    const at=frame(where,restAngle);
    const block=(u,v,z,w,d,h,m)=>World.box(mesh,...at(u,v,z),w,d,h,m,1,restAngle);
    for (const side of [-1,1]) {
      block(side*.60,.30,0,.11,.11,.63,chairFrame);
      block(side*.60,-.35,0,.11,.11,1.52,chairFrame);
      block(side*.64,-.04,.88,.15,.76,.10,chairFrame);
      block(side*.61,.24,.60,.095,.095,.34,chairFrame);
    }
    block(0,0,.52,1.30,.76,.12,chairSeat);
    block(0,-.35,1.18,1.25,.14,.28,chairSeat);
  }

  // Cross sections follow the limb or ham axis, so the same geometry can swing in three dimensions.
  function taper(mesh,start,end,rings,m,depth=1) {
    const offset=end.map((v,i)=>v-start[i]), length=Math.hypot(...offset);
    const [x,y,z]=offset.map(v=>v/length);
    const level=Math.hypot(x,y), side=level>.001?[-y/level,x/level,0]:[1,0,0];
    const up=[-z*side[1],z*side[0],x*side[1]-y*side[0]];
    const count=10;
    const loops=rings.map(([t,r])=>Array.from({length:count},(_,i)=>{
      const a=i*2*Math.PI/count;
      return start.map((v,k)=>v+offset[k]*t+r*(side[k]*Math.cos(a)+depth*up[k]*Math.sin(a)));
    }));
    for (let n=1;n<loops.length;n++) for (let i=0;i<count;i++) {
      const j=(i+1)%count;
      World.surface(mesh,[loops[n-1][i],loops[n-1][j],loops[n][j],loops[n][i]],m);
    }
  }
  function ham(mesh,from,to) {
    taper(mesh,from,to,[[0,.021],[.12,.070],[.42,.235],[.73,.29],[.93,.20],[1,.028]],meat,.62);
    taper(mesh,from,to,[[0,.028],[.09,.087],[.19,.11]],crust,.85);
    taper(mesh,from,to,[[.85,.252],[.93,.206],[1,.036]],rind,.64);
  }
  function projectile(shot) {
    const mesh=[], travelled=7.4-shot.remaining;
    const progress=Math.min(1,travelled/Math.max(.5,shot.aimDistance));
    const z=1.42-.36*progress+.70*Math.sin(Math.PI*progress);
    const tumble=travelled*4.1, along=.42*Math.cos(tumble), rise=.42*Math.sin(tumble);
    ham(mesh,[shot.x-shot.dir.x*along,shot.y-shot.dir.y*along,z-rise],
      [shot.x+shot.dir.x*along,shot.y+shot.dir.y*along,z+rise]);
    return mesh;
  }

  let stillPose;
  function model(e,now) {
    if (e.dormant && stillPose) return stillPose;
    // Seated, or standing once he has left the chair to chase the hero.
    const mesh=[], stand=Math.min(1,e.leave||0), lift=.36*stand, angle=upperBody(e);
    const seatedAt=frame(e,angle), at=(u,v,z)=>seatedAt(u,v,z+lift);
    const legs=frame(e,stand>0?angle:restAngle);
    const blend=(a,b)=>a.map((v,i)=>v+(b[i]-v)*stand);
    const oval=(u,v,z,rings,m,depth=1)=>World.lathe(mesh,...at(u,v,z),rings,14,m,angle,depth);
    const block=(u,v,z,w,d,h,m)=>World.box(mesh,...at(u,v,z),w,d,h,m,1,angle);
    const limb=(a,b,r0,r1,m)=>taper(mesh,a,b,[[0,r0*.85],[.21,r0],[.84,r1],[1,r1*.85]],m);
    const wind=e.wind ? 1-e.wind.left/e.wind.duration : 0, release=e.release/.45;
    const lean=.21*wind+.19*release+.13*Math.sin(Math.PI*e.awakening/.85);
    const breath=e.dormant ? 0 : Math.sin(now*3)*.024;

    for (const side of [-1,1]) {
      const stride=stand*Math.sin((e.gait||0)*4+side*Math.PI/2)*.18*Math.min(1,e.pace||0);
      const hip=legs(side*.22,-.13,.69+lift), knee=legs(...blend([side*.32,.54,.58],[side*.25,.04+stride,.56]));
      const ankle=legs(...blend([side*.35,.61,.17],[side*.26,stride*1.4,.17]));
      const foot=blend([side*.35,.67,.035],[side*.26,.08+stride*1.4,.035]);
      limb(hip,knee,.23,.20,trousers);
      limb(knee,ankle,.19,.13,trousers);
      World.box(mesh,...legs(...foot),.29,.42,.15,shirt,1,stand>0?angle:restAngle);
      World.box(mesh,...legs(foot[0],foot[1]+.05,.036),.30,.43,.045,white,1,stand>0?angle:restAngle);
    }
    oval(0,-.11+lean,.63,[[0,.33],[.19,.49],[.45,.53],[.72,.51],[.90,.47],[1.04,.31],[1.10,.16]],navy,.74);
    block(0,.235+lean,.78,.36,.08,.74,shirt);
    block(-.15,.275+lean,.78,.045,.05,.73,white);
    block(.05,.29+lean,1.34,.096,.060,.13,gold);

    const shoulder=lean-.13, left=at(.60,.11+lean,1.01), cup=at(.62,.33+lean,.99);
    limb(at(.38,shoulder,1.50),left,.20,.17,navy);
    limb(left,cup,.16,.11,navy);
    oval(.62,.31+lean,1.00,[[0,.095],[.09,.134],[.20,.105]],skin);
    oval(.62,.40+lean,1.08,[[0,.093],[.13,.11],[.15,.113]],drink);
    oval(.62,.40+lean,1.22,[[0,.112],[.13,.126],[.15,.109]],glass);
    block(.40,.02+lean,1.48,.34,.45,.11,white);
    block(.50,.16+lean,1.28,.23,.27,.28,white);
    const handPose=throwingHand(wind,release);
    const elbow=at(-.60-.17*wind,.05+lean,1.10+.26*wind), hand=at(...handPose);
    limb(at(-.37,shoulder,1.50),elbow,.20,.16,navy);
    limb(elbow,hand,.16,.11,navy);
    oval(...handPose,[[0,.10],[.075,.125],[.17,.093]],skin);
    if (!e.dormant && !release) {
      const [u,v,z]=handPose;
      ham(mesh,at(u,v,z+.09),at(u-.08,v+.53*(1-wind),z+.32+.34*wind));
    }

    const face=-.19+lean, head=breath+lean*.10;
    oval(0,face,1.57+head,[[0,.14],[.16,.18],[.27,.20]],skin);
    oval(0,face,1.73+head,[[0,.15],[.12,.27],[.29,.33],[.48,.34],[.60,.30],[.68,.19]],cheek,.88);
    oval(0,face-.088,2.17+head,[[0,.31],[.10,.35],[.23,.30],[.28,.17]],hair,.80);
    for (const side of [-1,1]) {
      oval(side*.31,face-.07,1.97+head,[[0,.059],[.10,.080],[.27,.077],[.36,.028]],hair);
      oval(side*.32,face+.035,1.92+head,[[0,.048],[.08,.074],[.16,.054]],skin);
      block(side*.13,face+.282,2.08+head,.095,.038,.040,shadow);
      block(side*.13,face+.269,2.13+head,.131,.044,.036,hair);
    }
    oval(0,face+.279,1.98+head,[[0,.067],[.082,.095],[.18,.049]],skin,.88);
    block(0,face+.251,1.89+head,.153,.06,.053+.055*wind,shadow);
    // The curved slice and its pale fat edge sit across the forehead.
    for (const [u,v,degrees] of [[-.20,.238,.44],[0,.294,0],[.20,.238,-.44]]) {
      const z=2.195+head;
      World.box(mesh,...at(u,face+v,z),.226,.066,.162,meat,1,angle+degrees);
      World.box(mesh,...at(u,face+v+.012,z-.019),.227,.067,.047,rind,1,angle+degrees);
    }
    if (e.dormant) stillPose=mesh;
    return mesh;
  }
  return {kind,create,chair,model,projectile};
})();
