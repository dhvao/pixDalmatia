"use strict";

// A fictional arcade flyover. Each approach locks one point and gives the
// player a fixed window to clear the circle before the impact.
const AirPatrol=(()=>{
  const radius=3.25, warning=3.6, interval=2.15;
  const {noise,surface}=World;
  const patrols=new Map();
  const turns=[-.63,2.05,.78,-2.52];
  const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));

  // `hunt`: three runs at the tank, and a hit is fatal (game.js). A hunt
  // replaces a patrol that is already in the air.
  function dispatch(area,hunt=false) {
    const patrol=patrols.get(area);
    if(patrol && !hunt) { patrol.queued++; return; }
    if(patrol?.hunt) { patrol.passes+=3; return; }
    patrols.set(area,{pass:0,queued:patrol?.queued ?? 0,wait:hunt?4:2.8,run:null,hunt,passes:hunt?3:turns.length});
  }

  function step(dt,area,player,eligible,onImpact) {
    const patrol=patrols.get(area);
    if(!patrol) return;
    if(!patrol.run) {
      if(!eligible) return;
      patrol.wait-=dt;
      if(patrol.wait<=0) {
        patrol.run={x:player.x,y:player.y,time:0,pass:patrol.pass,
          angle:turns[patrol.pass%turns.length],jet:patrol.pass%2,applied:false,lethal:patrol.hunt};
      }
      return;
    }
    const run=patrol.run;
    run.time+=dt;
    if(!run.applied && run.time>=warning) {
      run.applied=true;
      onImpact(run);
    }
    if(run.time<warning+1.35) return;
    patrol.run=null;
    patrol.pass++;
    patrol.wait=interval;
    if(patrol.pass<patrol.passes) return;
    if(patrol.queued) {
      patrol.hunt=false; patrol.passes=turns.length;
      patrol.queued--;
      patrol.pass=0;
      patrol.wait=9;
    } else patrols.delete(area);
  }

  const active=area=>patrols.get(area)?.run ?? null;
  const pending=area=>patrols.has(area);
  function flightPath(run,time,escort) {
    const f=time-warning+.17, side=run.jet?-1:1, d=f*23-(escort?3.2:0);
    const entry=clamp(-f/1.5,0,1), exit=Math.max(0,f), breakaway=escort?Math.max(0,f+.6):0;
    const lateral=side*(entry*entry*4.6-exit*exit*3.8+(escort?4.3+breakaway*breakaway*4.3:0));
    const c=Math.cos(run.angle),s=Math.sin(run.angle);
    return {x:run.x+c*d-s*lateral,y:run.y+s*d+c*lateral,
      z:4.9+Math.min(12,Math.abs(d)*.13)+exit*exit*2.4+(escort?1+breakaway*1.1:0),
      bank:side*(entry*.51+exit*.47-breakaway*.63),burn:clamp(.58+exit*1.5,0,1)};
  }
  function pose(run,time=run.time,escort=false) {
    const a=flightPath(run,time,escort), b=flightPath(run,time+.02,escort);
    const dx=b.x-a.x, dy=b.y-a.y;
    return {...a,angle:Math.atan2(dy,dx),pitch:Math.atan2(b.z-a.z,Math.hypot(dx,dy)),
      aircraft:true,patrol:true,id:escort?1:run.jet,escort,age:time};
  }
  function poses(run) {
    if(!run) return [];
    const lead=pose(run);
    if(run.pass!==0 || run.time>warning+.4) return [lead];
    return [lead,pose(run,run.time,true)];
  }
  const releaseAt=warning-.72;
  function projectileAt(run,t) {
    const from=frame(pose(run,releaseAt))(.44,run.jet?.4:-.4,.15);
    return {x:from[0]+(run.x-from[0])*t,y:from[1]+(run.y-from[1])*t,
      z:from[2]*(1-t*t)+Math.sin(t*Math.PI)*.42};
  }
  function shot(run) {
    if(!run || run.time<releaseAt || run.time>=warning) return null;
    const t=(run.time-releaseAt)/.72;
    return {...projectileAt(run,t),t};
  }

  const mat=color=>({color,texture:"fine",sculpture:true});
  const body=mat([100,124,142]), wing=mat([151,174,186]), belly=mat([58,73,87]);
  const canopy=mat([44,103,139]), glint=mat([110,192,221]), dark=mat([30,42,53]);
  const steel=mat([118,130,137]), heat=mat([255,169,87]), white=mat([235,234,217]);
  const accents=[mat([223,84,48]),mat([70,188,178])];
  const port=mat([253,88,73]), starboard=mat([140,250,168]);
  const digits=["111/101/111","010/010/010","110/010/011"];

  function frame({x,y,z,angle,bank=0,pitch=0}) {
    const c=Math.cos(angle), s=Math.sin(angle), r=Math.cos(bank), b=Math.sin(bank);
    const p=Math.cos(pitch), q=Math.sin(pitch);
    return (u,v,h)=>{
      const across=v*r-(h-.53)*b, height=v*b+(h-.53)*r;
      const along=u*p-height*q;
      return [x+c*along-s*across,y+s*along+c*across,z+.53+u*q+height*p];
    };
  }

  function model(actor,calm=false) {
    const mesh=[], {id}=actor, accent=accents[id];
    const at=frame(calm?{...actor,bank:actor.bank*.45,pitch:actor.pitch*.65}:actor);
    const skin=(points,m)=>{
      const vertices=points.map(p=>at(...p));
      surface(mesh,vertices,m); surface(mesh,[...vertices].reverse(),m);
    };
    const profile=[[0,0],[.72,.20],[1,.53],[.72,.92],[.35,1],[-.35,1],[-.72,.92],[-1,.53],[-.72,.20]];
    const loft=(sections,material,lower=material)=>{
      const rings=sections.map(([u,w,lo,hi,v=0])=>profile.map(([f,t])=>[u,v+w*f,lo+(hi-lo)*t]));
      for(let j=1;j<rings.length;j++) for(let i=0;i<profile.length;i++) {
        const k=(i+1)%profile.length;
        skin([rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]],i===0 || i===8?lower:material);
      }
    };
    const wingPanel=(outline,top,bottom=belly)=>{
      const underside=outline.map(([u,v,h])=>[u,v,h-.10]);
      skin(outline,top); skin(underside,bottom);
      for(let i=0;i<outline.length;i++) {
        const j=(i+1)%outline.length;
        skin([outline[i],outline[j],underside[j],underside[i]],bottom);
      }
    };
    // Blended fuselage, tapered nose and a separate bubble canopy.
    loft([[-3.04,.54,.24,.70],[-2.52,.7,.15,.82],[-1.33,.77,.04,.91],[.15,.63,.03,.97],
      [1.26,.47,.12,.98],[2.35,.27,.26,.69],[3.46,.026,.40,.47]],body,belly);
    loft([[-.18,.26,.84,.96],[.2,.36,.90,1.31],[1.02,.32,.89,1.30],[1.69,.18,.81,1.06],[1.92,.03,.78,.82]],canopy,steel);
    skin([[.24,-.132,1.31],[1.02,-.11,1.304],[1.62,-.06,1.085],[.95,-.19,1.263]],glint);
    for(const side of [-1,1]) {
      const P=(u,v,h)=>[u,side*v,h];
      wingPanel([P(.86,.51,.63),P(-1.14,2.92,.50),P(-1.91,2.83,.48),P(-2.14,.56,.57)],wing);
      skin([P(-1.01,2.78,.514),P(-1.14,2.92,.512),P(-1.90,2.83,.492),P(-1.92,2.66,.5)],accent);
      skin([P(-.61,1.99,.572),P(-1.28,2.02,.56),P(-1.54,2.01,.557),P(-.72,1.85,.575)],white);
      wingPanel([P(-1.83,.55,.76),P(-2.78,1.70,.72),P(-3.19,1.57,.72),P(-3.09,.52,.68)],body);
      const fin=[P(-2.85,.49,.68),P(-1.66,.52,.74),P(-2.35,.82,2.04),P(-2.88,.82,1.98)];
      wingPanel(fin,body);
      skin([P(-2.35,.825,2.04),P(-2.88,.825,1.98),P(-2.87,.78,1.80),P(-2.24,.78,1.83)],accent);
      const n=String(id+1);
      for(const [i,number] of ["0",n].entries()) digits[number].split("/").forEach((row,j)=>[...row].forEach((pixel,k)=>{
        if(pixel!=="1") return;
        const u=-2.74+i*.25+k*.046, z=1.57-j*.082, v=.53+(z-.72)*.227;
        skin([P(u,v,z),P(u+.042,v,z),P(u+.042,v+.015,z+.07),P(u,v+.015,z+.07)],white);
      }));
      // Intakes, paired exhaust collars and steady navigation lights.
      loft([[-3.20,.22,.25,.62,side*.32],[-2.86,.26,.18,.68,side*.34],[-2.54,.24,.18,.66,side*.37]],steel,dark);
      skin([P(-3.206,.14,.31),P(-3.206,.50,.31),P(-3.206,.50,.54),P(-3.206,.14,.54)],dark);
      skin([P(-3.21,.24,.36),P(-3.21,.40,.36),P(-3.21,.40,.49),P(-3.21,.24,.49)],heat);
      loft([[-.96,.16,.15,.49,side*.46],[-.35,.21,.13,.57,side*.51],[.64,.15,.22,.53,side*.51]],belly,dark);
      skin([P(.645,.40,.26),P(.645,.65,.26),P(.645,.64,.48),P(.645,.42,.48)],dark);
      skin([P(-1.43,2.88,.52),P(-1.55,2.96,.51),P(-1.72,2.91,.51),P(-1.70,2.82,.52)],side<0?port:starboard);
    }
    return mesh;
  }

  function effects(run,jets,sign,calm) {
    if(!run) return;
    if(!calm) for(const jet of jets) {
      for(let i=0;i<18;i++) {
        const t=i*.036;
        const jetFrame=frame(pose(run,jet.age-t,jet.escort));
        for(const side of [-1,1]) {
          const haze=noise(i,jet.id,Math.floor(run.time*16));
          if(i<9 || jet.burn>.85 && i%2===0) {
            const point=jetFrame(-3.19-t*1.2,side*(.32+t*.14),.39+haze*t*.25);
            sign(...point,i<2?"*":i<4?"+":".",i<2?0xffedb2:i<5?0xffac6a:0xa99fac);
          }
          if(Math.abs(jet.bank)>.25) {
            const p=jetFrame(-1.42,side*(2.87+t*.32),.51+haze*t*.3);
            sign(...p,i%4?".":"'",i<7?0xd5edf4:0x97afbb);
          }
        }
      }
    }
    const projectile=shot(run);
    if(projectile) {
      for(let i=0;i<(calm?7:25);i++) {
        const t=projectile.t-i*.023;
        if(t<0) break;
        const {x,y,z}=projectileAt(run,t);
        const drift=calm?0:i*.021;
        sign(x+Math.sin(i*2.1)*drift,y+Math.cos(i*2)*drift,z+drift,
          i<2?"*":i%3?".":"o",i<2?0xfff5c5:i<7?0xffad5c:0xb19b91);
      }
    }
    const after=run.time-warning;
    if(calm || after<0 || after>.85) return;
    for(let i=0;i<34;i++) {
      const a=i*2.39996, r=.2+after*(1.7+noise(i,run.pass,13)*5.8);
      const z=.2+Math.max(0,after*(3.6+noise(i,run.pass,15)*4.8)-after*after*7);
      sign(run.x+Math.cos(a)*r,run.y+Math.sin(a)*r,z,i%3?".":"*",after<.25?0xffcb83:0xc28d6b);
    }
  }

  return {radius,warning,dispatch,step,active,pending,poses,shot,model,effects,reset:()=>patrols.clear()};
})();
