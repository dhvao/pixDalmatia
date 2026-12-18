"use strict";

const Orbital=(()=>{
  const price=2800, pulseDuration=8, pulseRecharge=14, pulseRange=390;
  const initial=()=>({phase:"unfunded",scanned:false});
  function purchase(state,boat) {
    if(!Salvage.upgradesUnlocked(boat) || state.orbital.phase!=="unfunded" || state.euros<price) return false;
    state.euros-=price;
    state.orbital.phase="building";
    return true;
  }
  function startLaunch(state) {
    if(state.orbital.phase!=="ready") return false;
    state.orbital.phase="launching";
    return true;
  }
  function survey(state) {
    if(state.orbital.phase!=="orbit") return;
    for(const site of Salvage.surveySites) if(Salvage.remaining(state,site)) state.found.add(site);
    state.orbital.scanned=true;
  }
  function ping(state) {
    const d=state.dive;
    if(!state.orbital.scanned || state.phase!=="bottom" || d.elapsed<d.nextPulse) return false;
    d.pulseAt=d.elapsed;
    d.pulseOrigin={x:d.x,y:d.y};
    d.nextPulse=d.elapsed+pulseRecharge;
    d.echoes=d.items.filter(item=>!state.recovered.has(d.site.name+item.i) && Salvage.gap(item,d)<=pulseRange)
      .map(item=>({item,distance:Salvage.gap(item,d)}));
    return true;
  }
  const {box,lathe,surface}=World;
  const metal={color:[132,155,157],texture:"fine"}, white={color:[235,230,208],texture:"fine"};
  const dark={color:[48,65,68],texture:"fine"}, clay={color:[208,91,49],texture:"fine"};
  const amber={color:[248,191,77],texture:"fine"}, mint={color:[133,234,205],texture:"fine"};
  const pad={color:[157,163,153],texture:"stone"};
  const buildTime=15, launchTime=19, orbitAt=7.35;
  const ramp=(t,a,b)=>Works.ease(Works.clamp((t-a)/(b-a)));
  const lifts=[
    {part:"tower",start:2.6,end:3.92,from:[2.8,1.9],to:[-2.55,-1.25,.64],height:2.7},
    {part:"tower",start:3.92,end:5.22,from:[2.8,1.9],to:[-2.55,-1.25,3.34],height:2.7},
    {part:"tower",start:5.22,end:6.55,from:[2.8,1.9],to:[-2.55,-1.25,6.04],height:3.22,crown:true},
    {part:"core",start:6.65,end:8.55,from:[3.1,2.1],to:[0,0,0],height:7.68},
    {part:"boosters",start:8.65,end:10.2,from:[3.4,-1.9],to:[0,0,0],height:4.53},
    {part:"payload",start:10.3,end:12.4,from:[3.35,1.1],to:[0,0,0],height:11.16}
  ];
  function seats(t) {
    return lifts.map(job=>{
      const [tx,ty,tz]=job.to, [sx,sy]=job.from;
      const {start,end,part,height}=job;
      const active=t>=start && t<end, progress=ramp(t,start,end), reach=ramp(t,start+.18,end-.29);
      const picked=ramp(t,start,start+.42), landed=ramp(t,end-.43,end);
      const offset=part==="payload"?-7:0;
      const z=(offset+(tz-offset)*landed)+(job.crown?3.6:1.85)*picked*(1-landed);
      return {...job,active,progress,dx:sx+(tx-sx)*reach,dy:sy+(ty-sy)*reach,z,
        top:z+height+.08,buckle:Math.sin(progress*Math.PI)*.08};
    });
  }
  function poses(kind,t,pad) {
    if(kind==="build") {
      const parts=seats(t), load=parts.find(part=>part.active);
      return {slab:ramp(t,.92,2.75),parts,load,seal:ramp(t,12,12.55),
        crane:ramp(t,.6,2.05)*(1-ramp(t,13.15,14.15)), transit:ramp(t,.6,2.65)};
    }
    const lift=Math.max(0,t-2.7), turn=ramp(t,3.05,7.45);
    return {x:pad.x+.78*lift*lift,y:pad.y-.64*lift*lift,z:Math.min(175,lift*lift*4.9),
      tilt:turn*.73, thrust:ramp(t,1.65,2.7)*(1-ramp(t,7.15,7.68)),
      release:ramp(t,5.55,7.15), arm:ramp(t,.28,1.56)};
  }
  function model(x,y,phase,build,arm=phase==="ready"?0:1) {
    const mesh=[], block=(dx,dy,z,w,d,h,mat)=>box(mesh,x+dx,y+dy,z,w,d,h,mat);
    const round=(dx,dy,z,rings,mat,sides=12)=>lathe(mesh,x+dx,y+dy,z,rings,sides,mat);
    const slab=build?.slab ?? 1;
    if(phase==="unfunded" || build && slab<1 || phase==="building" && !build) {
      for(const dx of [-2.65,2.65]) for(const dy of [-2.65,2.65]) {
        block(dx,dy,0,1.5,1.5,.24,pad);
        for(const u of [-.42,.42]) for(const v of [-.42,.42]) block(dx+u,dy+v,.24,.08,.08,.56,metal);
      }
      for(let i=0;i<6;i++) block(-2+i*.7,2.2,.05,.53,.3,.35,i%2?white:clay);
      for(let i=0;i<4;i++) block(-2.9,1-i*.6,.11,1.25,.15,.17,metal);
      if(phase==="unfunded" || !build) return mesh;
    }
    if(build) {
      crane(mesh,x,y,build);
      transporter(mesh,x,y,build.transit);
    }
    if(slab<=0) return mesh;

    if(slab<1) {
      for(let i=0;i<3;i++) {
        const advance=ramp(slab,i*.16,.55+i*.16);
        if(!advance) continue;
        const dx=(i-1)*2.55, dy=(1-advance)*(i%2?-3.1:3.1), hoist=(1-advance)*.48;
        block(dx,dy,hoist,2.54,7.05,.5,pad);
        block(dx,dy,.5+hoist,2.48,6.68,.13,dark);
        block(dx,dy+3.12,.63+hoist,.51,.27,.055,amber);
      }
      return mesh;
    }
    block(0,0,0,7.7,7.1,.52,pad);
    block(0,0,.52,7.3,6.75,.16,dark);
    block(0,0,.68,3.4,3.75,.32,metal);
    for(const dx of [-3.45,3.45]) for(const dy of [-3.1,3.1]) {
      block(dx,dy,.47,.42,.42,.59,dark);
      block(dx,dy,1.06,.24,.24,.14,mint);
    }
    for(let i=0;i<10;i++) block(-3.35+i*.74,3.13,.68,.36,.35,.05,i%2?dark:amber);
    for(const dx of [-1.2,1.2]) {
      block(dx,2,.04,.16,2.8,.32,metal);
      block(dx,2,.36,.07,2.8,.07,amber);
    }
    if(build) {
      for(const part of build.parts) {
        if(!part.active && part.progress<1) continue;
        const px=x+part.dx, py=y+part.dy;
        if(part.part==="tower") tower(mesh,px,py,part.z,part.crown);
        else mesh.push(...rocket(px,py,part.z,part.buckle,{section:part.part,seal:build.seal}));
      }
      if(build.seal<1) return mesh;
    } else {
      for(let i=0;i<3;i++) tower(mesh,x-2.55,y-1.25,.64+i*2.7,i===2);
    }
    block(-1.66-.95*arm,-.68,6.85,1.52,.32,.25,amber);
    for(const dx of [-1.22,1.23]) block(dx,-1.48,.99,.48,.45,.61,dark);
    if(phase==="ready") mesh.push(...rocket(x,y));
    return mesh;
  }
  function tower(mesh,x,y,z,crown) {
    const height=crown?2.99:2.71;
    const post=(dx,dy,h,w,d,b,mat)=>box(mesh,x+dx,y+dy,z+h,w,d,b,mat);
    for(const dx of [-.57,.57]) for(const dy of [-.53,.53]) post(dx,dy,0,.15,.15,height,clay);
    for(let deck=0;deck<2;deck++) {
      const h=.13+deck*1.22;
      post(0,0,h,1.4,1.37,.12,dark);
      const a=[x-.55,y+.54,z+h], b=[x+.55,y+.54,z+h+1.03];
      const verts=[a,b,[b[0]+.13,b[1],b[2]],[a[0]+.13,a[1],a[2]]];
      surface(mesh,verts,metal); surface(mesh,[...verts].reverse(),metal);
      for(let i=0;i<4;i++) post(.66,0,h+i*.26,.06,.7,.045,metal);
    }
    if(crown) {
      post(0,0,height,1.7,1.53,.22,metal);
      post(0,0,height+.22,.7,.73,.39,clay);
      post(0,0,height+.61,.12,.12,.32,amber);
    }
  }
  function transporter(mesh,x,y,progress) {
    if(progress<=0 || progress>=1) return;
    const px=x+3.1-5.9*progress, py=y+1.9;
    const piece=(dx,dy,z,w,d,h,mat)=>box(mesh,px+dx,py+dy,z,w,d,h,mat);
    for(const dx of [-.72,.68]) for(const dy of [-.4,.4]) piece(dx,dy,0,.44,.22,.38,dark);
    piece(0,0,.25,2.45,.79,.23,clay);
    piece(-.83,0,.48,.64,.72,.68,amber);
    piece(-.82,.37,.81,.46,.055,.24,mint);
    for(let i=0;i<4;i++) piece(.28,0,.49+i*.08,1.4,.69,.08,i%2?metal:pad);
  }
  function crane(mesh,x,y,build) {
    if(build.crane<=.025) return;
    const cx=x+3.85, cy=y-2.45, head=14.6*build.crane;
    const load=build.load, hookX=x+(load?.dx ?? 2.65), hookY=y+(load?.dy ?? 1.9);
    box(mesh,cx,cy,0,1.5,1.35,.33,dark);
    for(const dx of [-.24,.24]) for(const dy of [-.24,.24]) box(mesh,cx+dx,cy+dy,0,.1,.1,head,amber);
    for(let z=.7;z<head;z+=.72) box(mesh,cx,cy,z,.62,.62,.09,dark);
    const span=Math.hypot(hookX-cx,hookY-cy), angle=Math.atan2(hookY-cy,hookX-cx);
    box(mesh,(cx+hookX)/2,(cy+hookY)/2,head,span+.5,.29,.23,amber,1,angle);
    box(mesh,cx,cy,head,.75,.68,.5,metal);
    const hook=Math.max(.2,Math.min(head-.2,load?.top ?? head*.76));
    box(mesh,hookX,hookY,hook,.06,.06,head-hook,dark);
    box(mesh,hookX,hookY,hook-.12,load?.part==="boosters"?2.1:.23,.19,.14,clay);
  }
  function rocket(x,y,z=0,tilt=0,{section="full",seal=1,release=0}={}) {
    const mesh=[], block=(dx,dy,h,w,d,b,mat)=>box(mesh,dx,dy,h,w,d,b,mat);
    const round=(dx,dy,h,rings,mat,sides=12)=>lathe(mesh,dx,dy,h,rings,sides,mat);
    if(section==="full" || section==="core") {
      round(0,0,0,[[1,.53],[1.33,.41],[1.65,.33]],dark);
      round(0,0,0,[[1.56,.49],[1.86,.69],[2.27,.69]],metal);
      round(0,0,0,[[2.27,.69],[6.86,.69],[7.23,.48],[7.68,.48]],white,16);
      for(const z of [2.25,3.08,5.91,6.58,7.65,8.16]) round(0,0,0,[[z,.71-(z>7?.065:0)],[z+.1,.71-(z>7?.065:0)]],z===5.91 || z===8.16?clay:dark,16);
      for(let i=0;i<4;i++) block(0,.68,4.02+i*.28,.32,.07,.13,i%2?white:clay);
      block(.28,.67,6.15,.13,.08,.32,mint);
    }
    if(section==="full" || section==="boosters") {
      for(const side of [-1,1]) {
        const dx=side*(.86+release*2.9), fall=release*-3.1;
        round(dx,0,fall,[[1.45,.21],[1.85,.31],[3.87,.31],[4.53,.05]],white,10);
        round(dx,0,fall,[[1.65,.33],[1.82,.33]],clay,10);
        block(dx,.62,2.08+fall,.22,.1,1.1,metal);
      }
    }
    if(section==="full" || section==="payload") {
      const first=mesh.length;
      round(0,0,0,[[7.68,.48],[8.11,.63],[9.35,.63],[10.12,.49],[10.94,.2],[11.16,.045]],white,16);
      if(seal<1) {
        for(let i=first;i<mesh.length;i++) {
          const verts=mesh[i].vertices, side=verts.reduce((sum,p)=>sum+p[0],0)<0?-1:1;
          mesh[i].vertices=verts.map(([u,v,h])=>[u+side*(1-seal)*.82,v,h]);
        }
        block(0,0,8.35,.67,.72,1.02,amber);
        for(const dx of [-.37,.37]) block(dx,0,8.46,.09,.64,.91,mint);
        round(0,0,0,[[9.34,.29],[9.55,.14]],metal);
      }
    }
    const c=Math.cos(tilt), s=Math.sin(tilt);
    // The fairing, boosters and detail all share the same pitch and altitude.
    for(const p of new Set(mesh.flatMap(face=>face.vertices))) {
      const [dx,dy,h]=p; p[0]=x+dx*c+h*s; p[1]=y+dy; p[2]=z+h*c-dx*s;
    }
    return mesh;
  }
  return {price,pulseDuration,pulseRecharge,pulseRange,buildTime,launchTime,orbitAt,initial,purchase,startLaunch,survey,ping,model,rocket,poses,ramp};
})();
