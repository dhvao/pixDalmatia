"use strict";

// The edge of ancient Pula's world. Beyond the clearing (pula-plan.js) everything
// is cloud, over the sea and over the land that runs on inland. The bank is painted
// once: a thin haze that creeps over the ground, then billows, small at the edge
// and broad further in. A few loose wisps drift along it.
const PulaClouds=(()=>{
  const {noise,axisX,axisY}=World;
  const P=PulaPlan;
  // How deep into the cloud the first billow stands, and where it closes up.
  const clear=3, full=10;
  // Cells of the finished bank per tile of the world.
  const fine=7, slope=.61, unit=48;
  // Tiles into the cloud; 0 in clear air.
  const distance=P.veil;

  // Where a point of the sea's surface falls, in tiles of screen.
  const across=(x,y)=>x*axisX-y*axisY, down=(x,y)=>(x*axisY+y*axisX)*slope;

  // One cumulus: rounded heads over a flat shaded base, lit from the upper left.
  function sprite(seed) {
    const canvas=document.createElement("canvas");
    canvas.width=192; canvas.height=128;
    const g=canvas.getContext("2d",{willReadFrequently:true});
    const lobe=(x,y,r,top,bottom,alpha)=>{
      const fill=g.createRadialGradient(x-r*.3,y-r*.42,r*.1,x,y,r);
      fill.addColorStop(0,`rgba(${top},${alpha})`);
      fill.addColorStop(.62,`rgba(${bottom},${alpha*.96})`);
      fill.addColorStop(1,`rgba(${bottom},0)`);
      g.fillStyle=fill;
      g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
    };
    lobe(96,84,44,"226,231,242","184,194,218",1);
    for(let k=0;k<5;k++) {
      const x=42+k*27+(noise(k,seed,3)-.5)*14, high=Math.sin((k+.5)/5*Math.PI);
      lobe(x,86-high*20-noise(k,seed,4)*8,24+high*17+noise(k,seed,5)*6,"255,253,250","212,220,237",.98);
    }
    for(let k=0;k<3;k++) lobe(66+k*30+(noise(k,seed,6)-.5)*18,56-noise(k,seed,7)*14,18+noise(k,seed,8)*9,
      "255,255,253","232,237,247",.9);
    return canvas;
  }

  let bank=null, puffs=null, wisps=null, shadow=null;
  function paintBank() {
    puffs=[0,1,2,3,4].map(sprite);
    const margin=34;
    const corners=[[-margin,-margin],[P.width+margin,-margin],[P.width+margin,P.height+margin],[-margin,P.height+margin]];
    const u0=Math.min(...corners.map(([x,y])=>across(x,y))), u1=Math.max(...corners.map(([x,y])=>across(x,y)));
    const v0=Math.min(...corners.map(([x,y])=>down(x,y))), v1=Math.max(...corners.map(([x,y])=>down(x,y)));
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil((u1-u0)*fine); canvas.height=Math.ceil((v1-v0)*fine);
    const g=canvas.getContext("2d",{willReadFrequently:true});
    const at=(x,y)=>[(across(x,y)-u0)*fine,(down(x,y)-v0)*fine];
    const places=[], haze=[];
    const reach=margin+26, step=3.4;
    for(let j=0,y=-reach;y<P.height+reach;y+=step,j++) for(let i=0,x=-reach;x<P.width+reach;x+=step,i++) {
      const px=x+(noise(i,j,501)-.5)*step*1.3, py=y+(noise(i,j,502)-.5)*step*1.3;
      const d=distance(px,py);
      if(d>0 && d<full) haze.push({x:px,y:py,d,n:noise(i,j,504)});
      if(d<clear) continue;
      places.push({x:px,y:py,d,n:noise(i,j,503)});
    }
    // The solid body of the bank, so that nothing shows through it.
    g.fillStyle="#dfe4ee";
    for(const p of places) {
      if(p.d<full-1.6) continue;
      const [u,v]=at(p.x,p.y);
      g.beginPath(); g.ellipse(u,v,step*1.5*fine,step*1.5*fine*.72,0,0,Math.PI*2); g.fill();
    }
    // Its shade on land and sea.
    g.fillStyle="rgba(10,34,62,.075)";
    for(const p of places) {
      if(p.d>clear+3) continue;
      const [u,v]=at(p.x,p.y);
      for(const k of [1,1.5]) {
        g.beginPath(); g.ellipse(u,v+1.5*fine,step*k*fine,step*k*fine*.55,0,0,Math.PI*2); g.fill();
      }
    }
    // Thin mist creeping out ahead of it.
    const mist=document.createElement("canvas");
    mist.width=mist.height=64;
    const m=mist.getContext("2d",{willReadFrequently:true}), soft=m.createRadialGradient(32,32,2,32,32,32);
    soft.addColorStop(0,"rgba(236,240,248,.55)"); soft.addColorStop(.55,"rgba(232,236,246,.28)");
    soft.addColorStop(1,"rgba(232,236,246,0)");
    m.fillStyle=soft; m.fillRect(0,0,64,64);
    for(const p of haze) {
      const [u,v]=at(p.x,p.y), w=(5+p.n*4)*fine;
      g.globalAlpha=Math.min(1,.2+p.d/full);
      g.drawImage(mist,u-w/2,v-w*.3,w,w*.6);
    }
    g.globalAlpha=1;
    // The billows, far ones first.
    places.sort((a,b)=>down(a.x,a.y)-down(b.x,b.y));
    for(const p of places) {
      const [u,v]=at(p.x,p.y);
      const depth=Math.min(1,(p.d-clear)/(full-clear+5));
      // Far inside the bank only here and there, so that it stays calm.
      if(p.d>full+9 && p.n>.34) continue;
      // At its edge they break up, with air between them.
      if(p.d<clear+1.5 && p.n<.3) continue;
      const w=(3.4+depth*7.4+p.n*3.4)*fine, h=w*.667;
      g.globalAlpha=p.d>full+9 ? .7 : Math.min(1,.62+depth*1.6);
      g.drawImage(puffs[Math.floor(p.n*997)%puffs.length],u-w/2,v-h*.62,w,h);
    }
    g.globalAlpha=1;
    // A second, sparser sweep in rows of larger heads, for depth.
    for(let k=0;k<places.length;k+=9) {
      const p=places[k];
      if(p.d<full || p.d>full+8) continue;
      const [u,v]=at(p.x,p.y), w=(10+p.n*6)*fine;
      g.globalAlpha=.8;
      g.drawImage(puffs[(k+2)%puffs.length],u-w/2,v-w*.5,w,w*.667);
    }
    g.globalAlpha=1;
    // Its far rim fades into the plain colour painted beyond it.
    const fade=(x0,y0,x1,y1,w,h,x,y)=>{
      const fill=g.createLinearGradient(x0,y0,x1,y1);
      fill.addColorStop(0,"rgba(223,228,238,1)"); fill.addColorStop(1,"rgba(223,228,238,0)");
      g.fillStyle=fill; g.fillRect(x,y,w,h);
    };
    const rim=10*fine;
    fade(0,0,rim,0,rim,canvas.height,0,0);
    fade(canvas.width,0,canvas.width-rim,0,rim,canvas.height,canvas.width-rim,0);
    fade(0,0,0,rim,canvas.width,rim,0,0);
    fade(0,canvas.height,0,canvas.height-rim,canvas.width,rim,0,canvas.height-rim);

    // Loose wisps that drift just inside the edge.
    wisps=haze.filter(p=>p.d>1 && p.d<clear+1.5 && p.n>.72).map((p,i)=>({x:p.x,y:p.y,size:2.4+p.n*3,phase:i*1.7,
      kind:i%puffs.length,u:across(p.x,p.y),v:down(p.x,p.y)}));
    bank={canvas,u0,v0};
  }

  // `origin` is where the world's (0,0,0) falls in the picture's own pixels;
  // `view` is the rectangle of those pixels on screen.
  // The still bank, over the given rectangle. It goes into the kept ground.
  function paint(ctx,origin,view) {
    if(!bank) paintBank();
    const k=unit/fine;
    const left=origin[0]+bank.u0*unit, top=origin[1]+bank.v0*unit;
    const width=bank.canvas.width*k, height=bank.canvas.height*k;
    const {x,y,w,h}=view;
    ctx.save();
    // Plain cloud past the painted bank, for the widest views.
    if(x<left || y<top || x+w>left+width || y+h>top+height) {
      const beyond=new Path2D();
      beyond.rect(x,y,w,h);
      beyond.rect(left+1,top+1,width-2,height-2);
      ctx.fillStyle="#dfe4ee";
      ctx.fill(beyond,"evenodd");
    }
    // Only the part of the bank in view is copied.
    const sx=Math.max(0,Math.floor((x-left)/k)), sy=Math.max(0,Math.floor((y-top)/k));
    const ex=Math.min(bank.canvas.width,Math.ceil((x+w-left)/k)+1), ey=Math.min(bank.canvas.height,Math.ceil((y+h-top)/k)+1);
    ctx.imageSmoothingEnabled=true;
    if(ex>sx && ey>sy) ctx.drawImage(bank.canvas,sx,sy,ex-sx,ey-sy,left+sx*k,top+sy*k,(ex-sx)*k,(ey-sy)*k);
    ctx.restore();
  }
  // The loose wisps, drawn every frame over everything.
  function drift(ctx,origin,view,time,calm) {
    if(!bank) paintBank();
    const {x,y,w,h}=view;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    for(const q of wisps) {
      const drift=calm?0:time*.11+q.phase;
      const u=origin[0]+(q.u+Math.sin(drift)*1.3)*unit, v=origin[1]+(q.v+Math.sin(drift*1.3)*.45)*unit;
      const width_=q.size*unit*1.6, height_=width_*.6;
      if(u+width_/2<x || u-width_/2>x+w || v+height_/2<y || v-height_>y+h) continue;
      ctx.globalAlpha=.5+.14*Math.sin(drift*2.1);
      ctx.drawImage(puffs[q.kind],u-width_/2,v-height_*.62,width_,height_);
    }
    ctx.restore();
  }

  return {distance,bank:paint,wisps:drift,clear,full};
})();
