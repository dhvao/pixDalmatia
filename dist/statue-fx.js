"use strict";

// What the two waking statues (grgur.js, sphinx.js) throw at the hero: the
// hazards themselves, how they hurt and how they look. A hazard belongs to the
// statue that made it (`enemy.hazards`) and runs on by itself once loosed, so
// teleporting or staggering the statue does not take it back.
//
//   zone   a marked circle, struck once after `delay` (style: letter, light,
//          obelisk, slam)
//   track  a circle of light that follows the hero, stops, and then strikes
//   ring   a shockwave running outwards, with gaps to stand in
//   codex  the great book, out and back again
//   gaze   a beam from the eyes, swept across a fan
//   devil  a sand whirlwind that creeps after the hero
const StatueFx = (() => {
  const TAU=Math.PI*2;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
  const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

  function add(enemy,hazard) {
    (enemy.hazards ??= []).push({t:0,hit:false,...hazard});
    return hazard;
  }
  // `hurt(amount)` hurts the hero; `effect` and `sight` are combat.js helpers.
  function step(enemy,dt,player,{hurt,effect,sight}) {
    if (!enemy.hazards?.length) return;
    if (!enemy.hp) { enemy.hazards=[]; return; }
    const strike=(h,amount)=>{ if(!h.hit) { h.hit=true; hurt(amount); } };
    enemy.hazards=enemy.hazards.filter(h=>{
      const before=h.t;
      h.t+=dt;
      switch (h.type) {
        case "track":
          if (h.t<h.follow) { // it gains on the hero, but not quite on a runner
            const gap=far(h,player), go=Math.min(gap,3.4*dt);
            if (gap>.01) { h.x+=(player.x-h.x)/gap*go; h.y+=(player.y-h.y)/gap*go; }
          }
          if (h.t>=h.follow+h.delay && before<h.follow+h.delay) {
            if (far(h,player)<h.r) strike(h,h.damage);
            effect("impact",h,.3);
          }
          return h.t<h.follow+h.delay+h.life;
        case "zone":
          if (h.t>=h.delay && before<h.delay) {
            if (far(h,player)<h.r) strike(h,h.damage);
            effect("impact",h,.22);
          }
          return h.t<h.delay+h.life;
        case "ring": {
          if (h.t<h.delay) return true;
          const r=(h.t-h.delay)*h.speed, was=Math.max(0,before-h.delay)*h.speed;
          const d=far(h,player), a=Math.atan2(player.y-h.y,player.x-h.x);
          if (d>=was-.3 && d<=r+.3 && !h.gaps.some(g=>Math.abs(turn(a-g))<h.gap)) strike(h,h.damage);
          return r<h.reach;
        }
        case "codex": {
          const k=h.t/h.duration;
          if (k>=1) return false;
          // Out past the aim point, then round and home along a second curve.
          const out=Math.sin(Math.PI*k), side=Math.sin(TAU*k)*h.swing;
          const dx=h.to.x-h.from.x, dy=h.to.y-h.from.y, length=Math.hypot(dx,dy)||1;
          h.x=h.from.x+dx*out*1.18-dy/length*side;
          h.y=h.from.y+dy*out*1.18+dx/length*side;
          if (before/h.duration<.5 && k>=.5) h.hit=false; // the way back counts too
          if (far(h,player)<.6) strike(h,h.damage);
          return true;
        }
        case "gaze": {
          const k=(h.t-h.delay)/h.sweep;
          if (k<0) return true;
          const angle=h.from+(h.to-h.from)*smooth(k), last=h.angle ?? h.from;
          h.angle=angle;
          const dx=player.x-h.x, dy=player.y-h.y, d=Math.hypot(dx,dy);
          if (d<h.length && d>.3 && sight(h,player)) {
            const a=Math.atan2(dy,dx), slack=Math.atan2(.42,d), lo=turn(last-a), hi=turn(angle-a);
            if (Math.abs(hi)<slack || Math.abs(lo)<slack || (lo*hi<0 && Math.abs(hi-lo)<Math.PI)) strike(h,h.damage);
          }
          return k<1;
        }
        case "devil": {
          if (h.t<h.delay) return true;
          const gap=far(h,player), go=Math.min(gap,h.speed*dt);
          if (gap>.05) {
            const a=Math.atan2(player.y-h.y,player.x-h.x)+Math.sin(h.t*2.6+h.seed)*.9;
            h.x+=Math.cos(a)*go; h.y+=Math.sin(a)*go;
          }
          h.rest=Math.max(0,(h.rest||0)-dt);
          if (!h.rest && gap<.7) { h.rest=1.1; hurt(h.damage); }
          return h.t<h.delay+h.life;
        }
      }
      return false;
    });
  }

  // ------------------------------------------------------------------ drawing
  // `view`: {project}. Ground marks go down before the figures, the rest after.
  function tools(ctx,{project}) {
    const at=(x,y,z=0)=>project(x,y,z);
    const path=points=>{
      ctx.beginPath();
      points.forEach((p,i)=>{const [u,v]=at(...p); if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v);});
    };
    const circle=(x,y,r,z=0,from=0,to=TAU,n=40)=>
      Array.from({length:n+1},(_,i)=>{const a=from+(to-from)*i/n; return [x+Math.cos(a)*r,y+Math.sin(a)*r,z];});
    const fill=(points,color,alpha=1)=>{ctx.globalAlpha=alpha; path(points); ctx.closePath(); ctx.fillStyle=color; ctx.fill();};
    const line=(points,color,width,alpha=1)=>{ctx.globalAlpha=alpha; path(points); ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();};
    // How many screen pixels one tile of height is.
    const tile=Math.abs(at(0,0,1)[1]-at(0,0,0)[1]);
    return {at,circle,fill,line,tile};
  }
  const GOLD="#ffd36b", PALE="#fff3c4", AMBER="#ff9d3d", SAND="#d9b172", EMBER="#ff6b3d";

  // A warning circle that fills as the blow comes.
  function warning(t,x,y,r,k,color) {
    t.fill(t.circle(x,y,r),color,.12+.14*k);
    t.fill(t.circle(x,y,Math.max(.05,r*k)),color,.16);
    t.line(t.circle(x,y,r),color,2.5,.95);
  }
  // Strokes that read as old Glagolitic letters: loops, bars and triangles.
  function letter(ctx,u,v,size,seed,color,alpha) {
    ctx.save();
    ctx.globalAlpha=alpha; ctx.strokeStyle=color; ctx.lineWidth=Math.max(1.5,size*.14);
    ctx.translate(u,v);
    const s=size/2, loop=(x,y,r)=>{ctx.beginPath(); ctx.arc(x*s,y*s,r*s,0,TAU); ctx.stroke();};
    const bar=(a,b,c,d)=>{ctx.beginPath(); ctx.moveTo(a*s,b*s); ctx.lineTo(c*s,d*s); ctx.stroke();};
    switch (seed%5) {
      case 0: bar(0,-1,0,1); bar(-.8,-.35,.8,-.35); loop(0,.62,.38); break;
      case 1: loop(-.45,-.45,.42); loop(.45,-.45,.42); bar(-.45,-.03,0,1); bar(.45,-.03,0,1); break;
      case 2: bar(-.8,.9,0,-.9); bar(0,-.9,.8,.9); loop(0,.35,.36); break;
      case 3: loop(0,-.5,.45); bar(0,-.05,0,1); bar(-.7,.55,.7,.55); bar(-.7,.55,-.7,1); bar(.7,.55,.7,1); break;
      default: bar(-.7,-.9,-.7,.9); bar(.7,-.9,.7,.9); bar(-.7,0,.7,0); loop(-.7,-.9,.2); loop(.7,.9,.2);
    }
    ctx.restore();
  }
  function book(ctx,t,x,y,z,spin) {
    const c=Math.cos(spin), s=Math.sin(spin);
    const corner=(u,v,dz)=>[x+u*c-v*s,y+u*s+v*c,z+dz];
    const slab=(w,d,dz,color)=>t.fill([corner(-w,-d,dz),corner(w,-d,dz),corner(w,d,dz),corner(-w,d,dz)],color,1);
    slab(.62,.46,0,"#6e2a20"); slab(.57,.42,.09,"#f4dfae"); slab(.62,.46,.19,"#8b3726");
    t.line([corner(-.3,0,.2),corner(.3,0,.2)],GOLD,3); t.line([corner(0,-.22,.2),corner(0,.22,.2)],GOLD,3);
  }

  function ground(ctx,view,enemy) {
    const t=tools(ctx,view), wind=enemy.wind;
    ctx.save(); ctx.lineJoin="round"; ctx.lineCap="round";
    if (wind?.own && enemy.hp>0) {
      const k=1-wind.left/wind.duration;
      if (wind.attack==="pounce") {
        warning(t,wind.aim.x,wind.aim.y,wind.radius,k,EMBER);
        t.line([[enemy.x,enemy.y,0],[wind.aim.x,wind.aim.y,0]],EMBER,2,.5);
      } else if (wind.attack==="stomp") {
        t.line(t.circle(enemy.x,enemy.y,.9+1.2*(1-k)),GOLD,3,.5+.4*k);
      } else {
        // Gathering: a turning seal under the statue's feet.
        const spin=k*4, r=enemy.kind==="grgur"?1.9:1.6;
        t.line(t.circle(enemy.x,enemy.y,r),GOLD,2,.7*k);
        t.line(t.circle(enemy.x,enemy.y,r*.78),GOLD,1.5,.5*k);
        for (let i=0;i<6;i++) {
          const a=spin+i*TAU/6;
          t.line([[enemy.x+Math.cos(a)*r*.78,enemy.y+Math.sin(a)*r*.78,0],
            [enemy.x+Math.cos(a+TAU/3)*r*.78,enemy.y+Math.sin(a+TAU/3)*r*.78,0]],GOLD,1,.45*k);
        }
      }
    }
    if (enemy.enraged && enemy.hp>0) t.fill(t.circle(enemy.x,enemy.y,1.35),EMBER,.14+.07*Math.sin(enemy.glow*7));
    for (const h of enemy.hazards ?? []) {
      if (h.type==="zone") {
        const k=h.t/h.delay, after=(h.t-h.delay)/h.life;
        const color=h.style==="obelisk" || h.style==="slam" ? EMBER : GOLD;
        if (k<1) warning(t,h.x,h.y,h.r,k,color);
        else {
          t.line(t.circle(h.x,h.y,h.r*(1+after*.45)),h.style==="letter"?PALE:SAND,4*(1-after)+.5,1-after);
          // Cracks in the paving where something heavy struck.
          for (let i=0;i<7;i++) {
            const a=i*TAU/7+h.x*3, r=h.r*(.8+.35*((i*5)%3)/2);
            t.line([[h.x,h.y,0],[h.x+Math.cos(a+.2)*r*.55,h.y+Math.sin(a+.2)*r*.55,0],[h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,0]],
              "#2b231c",2,.55*(1-after));
          }
        }
      } else if (h.type==="track") {
        const locked=h.t>=h.follow, k=locked?(h.t-h.follow)/h.delay:0;
        if (k<1) {
          warning(t,h.x,h.y,h.r,k,locked?AMBER:GOLD);
          for (let i=0;i<4;i++) {
            const a=h.t*2.5+i*TAU/4;
            t.line([[h.x+Math.cos(a)*h.r*1.25,h.y+Math.sin(a)*h.r*1.25,0],
              [h.x+Math.cos(a)*h.r*.72,h.y+Math.sin(a)*h.r*.72,0]],PALE,3,.9);
          }
        }
      } else if (h.type==="ring" && h.t>=h.delay) {
        const r=(h.t-h.delay)*h.speed, fade=1-smooth((r-h.reach*.75)/(h.reach*.25));
        // The wall of the wave, broken where the gaps are.
        const edges=h.gaps.map(g=>(g%TAU+TAU)%TAU).sort((a,b)=>a-b);
        edges.forEach((g,i)=>{
          const from=g+h.gap, to=(i+1<edges.length?edges[i+1]:edges[0]+TAU)-h.gap;
          if (to<=from) return;
          t.fill([...t.circle(h.x,h.y,r+.18,0,from,to),...t.circle(h.x,h.y,Math.max(.05,r-.3),0,to,from)],AMBER,.5*fade);
          t.line(t.circle(h.x,h.y,r,.32,from,to),PALE,4,fade);
          t.line(t.circle(h.x,h.y,r+.18,0,from,to),GOLD,2.5,fade);
        });
      } else if (h.type==="gaze") {
        if (h.t<h.delay) {
          const k=h.t/h.delay, lo=Math.min(h.from,h.to), hi=Math.max(h.from,h.to);
          t.fill([[h.x,h.y,0],...t.circle(h.x,h.y,h.length,0,lo,hi,24)],EMBER,.08+.13*k);
          t.line([[h.x,h.y,0],[h.x+Math.cos(h.from)*h.length,h.y+Math.sin(h.from)*h.length,0]],PALE,2,.9);
        } else {
          // Scorched paving behind the beam.
          const a=h.angle ?? h.from;
          t.fill([[h.x,h.y,0],...t.circle(h.x,h.y,h.length,0,h.from,a,20)],"#2a140c",.28);
        }
      } else if (h.type==="devil") {
        t.fill(t.circle(h.x,h.y,.7),SAND,.28);
      }
    }
    ctx.restore();
  }

  function air(ctx,view,enemy,now,calm=false) {
    const t=tools(ctx,view), wind=enemy.wind, time=calm?0:now;
    ctx.save(); ctx.lineJoin="round"; ctx.lineCap="round";
    if (wind?.own && enemy.hp>0 && wind.attack==="letters") {
      // Letters spiral up out of the open book.
      const k=1-wind.left/wind.duration;
      for (let i=0;i<16;i++) {
        const u=(i/16+time*.6)%1, a=i*2.4+time*3, r=.4+1.5*u;
        const [x,y]=t.at(enemy.x+Math.cos(a)*r,enemy.y+Math.sin(a)*r,3.4+u*4.6*k);
        letter(ctx,x,y,t.tile*(.34+.2*((i%3)/2)),i,i%2?GOLD:PALE,k*(1-u*.6));
      }
    }
    if (wind?.own && enemy.hp>0 && wind.attack==="gaze") {
      const k=1-wind.left/wind.duration, [u,v]=t.at(enemy.x,enemy.y,enemy.eyeHeight);
      ctx.globalCompositeOperation="lighter";
      for (const [r,a] of [[.75,.18],[.4,.3],[.18,.8]]) {
        ctx.globalAlpha=a*k; ctx.fillStyle=AMBER; ctx.beginPath(); ctx.arc(u,v,t.tile*r*(1.5-k*.5),0,TAU); ctx.fill();
      }
      ctx.globalCompositeOperation="source-over";
    }
    for (const h of enemy.hazards ?? []) {
      if (h.type==="zone") {
        const k=h.t/h.delay, after=(h.t-h.delay)/h.life;
        if (h.style==="letter" && k<1 && k>.25) {
          const z=9*(1-smooth((k-.25)/.75)**1.6);
          const [u,v]=t.at(h.x,h.y,z+.3);
          t.line([[h.x,h.y,z+.6],[h.x,h.y,z+2.2]],GOLD,4,.35);
          letter(ctx,u,v,t.tile*.95,h.seed,PALE,1);
        } else if (h.style==="letter" && k>=1) {
          for (let i=0;i<6;i++) {
            const a=i*TAU/6+h.seed, r=after*h.r*1.4;
            const [u,v]=t.at(h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,Math.sin(Math.PI*after)*1.1);
            letter(ctx,u,v,t.tile*.34,h.seed+i,GOLD,1-after);
          }
        } else if (h.style==="obelisk" && k>=1) {
          // A granite spike thrust up through the street, then sinking back.
          const up=Math.min(1,after*6)*(1-smooth((after-.62)/.38)), H=2.3*up, w=.3;
          if (H>.02) {
            const base=[[-w,0],[0,-w],[w,0],[0,w]].map(([x,y])=>[h.x+x,h.y+y,0]);
            const neck=base.map(([x,y])=>[h.x+(x-h.x)*.6,h.y+(y-h.y)*.6,H*.78]), tip=[h.x,h.y,H];
            const faces=["#59606b","#3b414b","#2b3038","#474e59"];
            for (let i of [0,1,3,2]) {
              const j=(i+1)%4;
              t.fill([base[i],base[j],neck[j],neck[i]],faces[i],1);
              t.fill([neck[i],neck[j],tip],faces[(i+1)%4],1);
            }
            t.line([base[2],neck[2],tip,neck[3],base[3]],"#aeb6c2",1.5,.8);
            for (let i=1;i<=3;i++) t.line([[h.x-.04,h.y+w*.5,H*i*.2],[h.x+.08,h.y+w*.4,H*i*.2]],AMBER,2.5,.9);
          }
          for (let i=0;i<5;i++) {
            const a=i*TAU/5+h.x, r=.3+after*1.1;
            const [u,v]=t.at(h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,Math.sin(Math.PI*Math.min(1,after*1.6))*.8);
            ctx.globalAlpha=1-after; ctx.fillStyle=SAND; ctx.fillRect(u-3,v-3,6,6);
          }
        } else if (h.style==="slam" && k>=1) {
          for (let i=0;i<14;i++) {
            const a=i*TAU/14, r=h.r*(.6+after*.9);
            const [u,v]=t.at(h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,Math.sin(Math.PI*after)*.9);
            ctx.globalAlpha=.8*(1-after); ctx.fillStyle=SAND; ctx.beginPath(); ctx.arc(u,v,t.tile*.2*(1-after*.5),0,TAU); ctx.fill();
          }
        }
      } else if (h.type==="track") {
        const k=(h.t-h.follow)/h.delay, after=(h.t-h.follow-h.delay)/h.life;
        ctx.globalCompositeOperation="lighter";
        const column=(r,color,alpha)=>{
          const [u,v]=t.at(h.x,h.y,0), [,top]=t.at(h.x,h.y,14);
          ctx.globalAlpha=alpha; ctx.fillStyle=color; ctx.fillRect(u-r*t.tile,top,2*r*t.tile,v-top);
        };
        if (after<0) column(.05+.06*Math.max(0,k),GOLD,.45);
        else {
          column(h.r*(1-after)*1.1,AMBER,.4*(1-after));
          column(h.r*(1-after)*.55,PALE,.85*(1-after));
          t.fill(t.circle(h.x,h.y,h.r*(1+after*.5)),PALE,.5*(1-after));
        }
        ctx.globalCompositeOperation="source-over";
      } else if (h.type==="codex" && h.x!==undefined) {
        for (let i=6;i>0;i--) {
          const [u,v]=t.at(h.x-(h.x-(h.px ?? h.x))*i*.5,h.y-(h.y-(h.py ?? h.y))*i*.5,1.2);
          ctx.globalAlpha=.5*(1-i/7); ctx.fillStyle=GOLD; ctx.beginPath(); ctx.arc(u,v,t.tile*(.34-.035*i),0,TAU); ctx.fill();
        }
        t.fill(t.circle(h.x,h.y,.5),"#000",.25);
        book(ctx,t,h.x,h.y,1.2,h.t*11);
        for (let i=0;i<4;i++) {
          const a=h.t*9+i*TAU/4, [u,v]=t.at(h.x+Math.cos(a)*.95,h.y+Math.sin(a)*.95,1.3);
          letter(ctx,u,v,t.tile*.3,i,PALE,.8);
        }
        h.px=h.x; h.py=h.y;
      } else if (h.type==="gaze" && h.t>=h.delay && enemy.hp>0) {
        const a=h.angle ?? h.from, end=[h.x+Math.cos(a)*h.length,h.y+Math.sin(a)*h.length,.1];
        ctx.globalCompositeOperation="lighter";
        for (const side of [-.14,.14]) {
          const eye=[enemy.x-Math.sin(a)*side+Math.cos(a)*.5,enemy.y+Math.cos(a)*side+Math.sin(a)*.5,enemy.eyeHeight];
          t.line([eye,end],EMBER,12,.3); t.line([eye,end],AMBER,6,.7); t.line([eye,end],PALE,2,1);
        }
        for (let i=0;i<9;i++) {
          const b=i*TAU/9+time*14, r=.25+(i%3)*.14;
          const [u,v]=t.at(end[0]+Math.cos(b)*r,end[1]+Math.sin(b)*r,.2+(i%4)*.18);
          ctx.globalAlpha=.9; ctx.fillStyle=i%2?PALE:AMBER; ctx.fillRect(u-3,v-3,6,6);
        }
        ctx.globalCompositeOperation="source-over";
      } else if (h.type==="devil") {
        const grow=smooth(h.t/Math.max(.1,h.delay))*(1-smooth((h.t-h.delay-h.life+.5)/.5));
        for (let level=0;level<9;level++) {
          const z=level*.27, r=(.16+level*.085)*grow, sway=Math.sin(time*5+level*.8+h.seed)*.09*level/3;
          const spin=time*(9-level*.5)+level+h.seed;
          t.line(t.circle(h.x+sway,h.y-sway,r,z,spin,spin+4.4,18),level%2?SAND:"#b98d52",4.5-level*.25,.85*grow);
        }
        for (let i=0;i<8;i++) {
          const b=time*7+i*2.1+h.seed, r=.35+(i%3)*.2;
          const [u,v]=t.at(h.x+Math.cos(b)*r,h.y+Math.sin(b)*r,(time*1.7+i*.27)%2.1);
          ctx.globalAlpha=.9*grow; ctx.fillStyle="#f0d39c"; ctx.fillRect(u-2,v-2,4,4);
        }
      }
    }
    // Embers rising off a statue in its second fury.
    if (enemy.enraged && enemy.hp>0) for (let i=0;i<12;i++) {
      const u=(i/12+time*.5)%1, a=i*2.1;
      const [x,y]=t.at(enemy.x+Math.cos(a)*.9,enemy.y+Math.sin(a)*.9,u*3.6);
      ctx.globalAlpha=1-u; ctx.fillStyle=i%2?GOLD:EMBER; ctx.fillRect(x-2,y-2,4,4);
    }
    ctx.restore();
  }
  return {add,step,ground,air};
})();
