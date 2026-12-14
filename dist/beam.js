"use strict";

// The E attack's light: take-off, the white ball gathering between the hands and
// the beam. Painting only; the timing and what it hits are in combat.js. It is
// placed from the hero's position and heading, so it fits any character.
const BeamArt=(()=>{
  const clamp=v=>Math.max(0,Math.min(1,v));
  const noise=(a,b=0)=>{ const v=Math.sin(a*127.1+b*311.7)*43758.5453; return v-Math.floor(v); };
  const TAU=Math.PI*2;

  // view: project(x,y,z) to the screen and floor(x,y), the ground height there.
  function draw(ctx,view,beam,rules,hero,clock,calm) {
    const {project,floor}=view;
    const time=calm?0:clock;
    const start=rules.rise+rules.charge, end=start+rules.fire;
    const since=beam.t-start;
    const dx=Math.cos(beam.angle), dy=Math.sin(beam.angle);
    const base=floor(hero.x,hero.y), body=base+beam.lift*rules.height;
    // Screen pixels per tile.
    const o=project(hero.x,hero.y,0), p=project(hero.x+1,hero.y,0);
    const unit=Math.hypot(p[0]-o[0],p[1]-o[1]);
    const out=.62+.33*beam.thrust;
    const hand=project(hero.x+dx*out,hero.y+dy*out,body+1.05+.15*beam.thrust);
    const gathered=clamp((beam.t-rules.rise)/rules.charge);

    const orb=([x,y],radius,stops)=>{
      if (radius<=0) return;
      const g=ctx.createRadialGradient(x,y,0,x,y,radius);
      for (const [at,ink] of stops) g.addColorStop(at,ink);
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,radius,0,TAU); ctx.fill();
    };
    const line=(points,width,ink)=>{
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.lineWidth=width; ctx.strokeStyle=ink; ctx.stroke();
    };
    const ground=(x,y,radius)=>Array.from({length:41},(_,i)=>{
      const a=i*TAU/40, u=x+Math.cos(a)*radius, v=y+Math.sin(a)*radius;
      return project(u,v,floor(u,v)+.05);
    });
    const white=(centre,radius)=>{
      orb(centre,radius*2.7,[[0,"rgba(190,230,255,.85)"],[.35,"rgba(90,170,255,.45)"],[1,"rgba(60,110,255,0)"]]);
      orb(centre,radius*1.15,[[0,"#fff"],[.72,"#fff"],[.88,"rgba(200,238,255,.95)"],[1,"rgba(120,200,255,0)"]]);
    };

    ctx.save();
    ctx.lineJoin=ctx.lineCap="round";

    // The town darkens around the light, so it stands out on pale stone.
    const dim=.5*beam.lift*(since<0?gathered:1);
    if (dim>0) {
      const g=ctx.createRadialGradient(hand[0],hand[1],unit*1.5,hand[0],hand[1],unit*9);
      g.addColorStop(0,"rgba(8,12,40,0)"); g.addColorStop(1,`rgba(8,12,40,${dim})`);
      ctx.fillStyle=g; ctx.fillRect(hand[0]-1e5,hand[1]-1e5,2e5,2e5);
    }

    // Below the hero: a shadow, and at take-off and while gathering, rings of dust.
    const shadow=ground(hero.x,hero.y,.55-.18*beam.lift);
    ctx.beginPath(); shadow.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.fillStyle=`rgba(10,14,35,${.45*beam.lift})`; ctx.fill();
    if (beam.t<rules.rise*1.6) {
      const t=clamp(beam.t/(rules.rise*1.6));
      line(ground(hero.x,hero.y,.3+2.4*t),unit*.16*(1-t),`rgba(245,235,210,${1-t})`);
    }
    if (beam.t<end) for (let k=0;k<3;k++) {
      const t=(time*1.3+k/3)%1;
      line(ground(hero.x,hero.y,2.2*(1-t)+.3),unit*.05,`rgba(170,220,255,${.7*t*beam.lift})`);
    }

    // The aura: tongues of light licking up round the body.
    for (let i=0;i<16;i++) {
      const phase=(time*(1.8+noise(i))+noise(i,2))%1;
      const a=i*TAU/16+time*.6, r=.55+.12*noise(i,3);
      const x=hero.x+Math.cos(a)*r, y=hero.y+Math.sin(a)*r;
      const z=body-.1+phase*1.9;
      const alpha=beam.lift*(1-phase)*(since<0?.35+.6*gathered:.8);
      line([project(x,y,z),project(x,y,z+.35+.3*noise(i,4))],unit*.09*(1-phase*.6),`rgba(200,238,255,${alpha})`);
    }

    if (since<0 && gathered>0) {
      // Motes drawn in from all round, and sparks cracking off the growing ball.
      const radius=unit*(.08+.36*gathered)*(1+(calm?0:.08*Math.sin(clock*38)));
      for (let i=0;i<30;i++) {
        const phase=(time*(1.4+noise(i,5))+noise(i,6))%1;
        const a=noise(i,7)*TAU+phase*2.4, far=unit*2.4*(1-phase)+radius;
        const tail=far+unit*.34*(1-phase);
        line([[hand[0]+Math.cos(a)*far,hand[1]+Math.sin(a)*far*.8],
          [hand[0]+Math.cos(a-.12)*tail,hand[1]+Math.sin(a-.12)*tail*.8]],
          unit*.05,`rgba(215,242,255,${phase*gathered})`);
      }
      white(hand,radius);
      for (let i=0;i<5;i++) {
        const beat=Math.floor(time*18);
        const a=noise(i,beat)*TAU, reach=radius*(1.5+1.8*noise(i,beat+9));
        const zig=[0,1,2,3].map(k=>{
          const r=reach*k/3, bend=a+(k && (noise(i*7+k,beat)-.5)*.9);
          return [hand[0]+Math.cos(bend)*r,hand[1]+Math.sin(bend)*r];
        });
        line(zig,unit*.075*gathered,"rgba(50,110,230,.7)");
        line(zig,unit*.03*gathered,"#fff");
      }
    }

    if (since>=0 && since<rules.fire) {
      const reach=calm?1:clamp(since/.16), thin=clamp((rules.fire-since)/.25);
      const tipX=hero.x+dx*rules.length*reach, tipY=hero.y+dy*rules.length*reach;
      const tip=project(tipX,tipY,floor(tipX,tipY)+.9);
      const vx=tip[0]-hand[0], vy=tip[1]-hand[1], run=Math.hypot(vx,vy) || 1;
      const nx=-vy/run, ny=vx/run;
      const along=(f,off=0)=>[hand[0]+vx*f+nx*off,hand[1]+vy*f+ny*off];
      // A body with a restless edge: `wide` is its half width in tiles.
      const band=(wide,ink,ripple)=>{
        const left=[], right=[];
        for (let i=0;i<=48;i++) {
          const f=i/48;
          const half=unit*wide*thin*(.55+.45*clamp(f*7))*
            (1+(calm?0:ripple*Math.sin(f*34-time*42)+ripple*.6*Math.sin(f*61+time*27)));
          left.push(along(f,half)); right.push(along(f,-half));
        }
        ctx.beginPath();
        left.concat(right.reverse()).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        ctx.closePath(); ctx.fillStyle=ink; ctx.fill();
      };
      // Light thrown on the ground under it.
      const under=Array.from({length:13},(_,i)=>{
        const f=i/12*rules.length*reach, x=hero.x+dx*f, y=hero.y+dy*f;
        return project(x,y,floor(x,y)+.05);
      });
      line(under,unit*1.3*thin,"rgba(150,210,255,.2)");
      line(under,unit*.5*thin,"rgba(220,242,255,.3)");
      band(.66,"rgba(30,60,170,.38)",.14);
      band(.52,"rgba(90,170,255,.8)",.12);
      band(.36,"rgba(190,232,255,.95)",.09);
      band(.22,"#fff",.06);
      // Rings racing down it and two strands of sparks wound round it.
      const across=Math.atan2(vy,vx);
      for (let k=0;k<5;k++) {
        const f=(time*2.1+k/5)%1, [x,y]=along(f);
        ctx.beginPath();
        ctx.ellipse(x,y,unit*.16*thin,unit*.68*thin,across,0,TAU);
        ctx.lineWidth=unit*.055; ctx.strokeStyle=`rgba(235,250,255,${.8*(1-f*.6)})`; ctx.stroke();
      }
      for (let strand=0;strand<2;strand++) {
        const wind=Array.from({length:61},(_,i)=>
          along(i/60,Math.sin(i*.55-time*24+strand*Math.PI)*unit*.6*thin*clamp(i/8)));
        line(wind,unit*.045,strand?"rgba(180,160,255,.85)":"rgba(160,235,255,.85)");
      }
      // Where it leaves the hands, and the burst at the far end.
      const pulse=calm?1:1+.14*Math.sin(clock*47);
      white(hand,unit*.42*thin*pulse);
      white(tip,unit*.55*thin*pulse);
      for (let i=0;i<18;i++) {
        const beat=Math.floor(time*22), a=noise(i,beat)*TAU;
        const r0=unit*.4*thin, r1=unit*(.8+1.1*noise(i,beat+3))*thin;
        line([[tip[0]+Math.cos(a)*r0,tip[1]+Math.sin(a)*r0*.75],
          [tip[0]+Math.cos(a)*r1,tip[1]+Math.sin(a)*r1*.75]],unit*.06,"rgba(225,246,255,.9)");
      }
      const t=(time*3)%1;
      line(ground(tipX,tipY,.4+1.5*t),unit*.12*(1-t)*thin,`rgba(210,240,255,${1-t})`);
      // The flash as it lets go.
      if (!calm && since<.2) {
        orb(hand,unit*6,[[0,`rgba(255,255,255,${.85*(1-since/.2)})`],[1,"rgba(200,230,255,0)"]]);
      }
    }
    ctx.restore();
  }
  return {draw};
})();
