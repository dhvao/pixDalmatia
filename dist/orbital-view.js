"use strict";

const OrbitalView=(()=>{
  const W=640, H=344, TAU=Math.PI*2;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>{ const t=clamp(n); return t*t*(3-2*t); };
  const noise=(i,n)=>World.noise(i,n,74);
  function rect(g,color,x,y,w,h) {
    if(w<=0 || h<=0) return;
    g.fillStyle=color; g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function path(g,color,points,stroke=false,width=1) {
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if(stroke) { g.strokeStyle=color; g.lineWidth=width; g.stroke(); }
    else { g.closePath(); g.fillStyle=color; g.fill(); }
  }
  function oval(g,color,x,y,rx,ry) {
    g.beginPath(); g.ellipse(x,y,rx,ry,0,0,TAU); g.fillStyle=color; g.fill();
  }
  function gradient(g,x,y,bottom,stops) {
    const fill=g.createLinearGradient(x,y,x,bottom);
    for(const [at,color] of stops) fill.addColorStop(at,color);
    return fill;
  }

  function satellite(g,x,y,deploy,t,wings=true) {
    g.save(); g.translate(Math.round(x),Math.round(y)); g.rotate(-.14+Math.sin(t*.6)*.08);
    if(wings) for(const side of [-1,1]) {
      g.save(); g.scale(side,1); g.translate(17,1);
      const shoulder=ease(deploy*2);
      g.rotate(-1.39*(1-shoulder));
      rect(g,"#9f9d78",0,-2,13,5); rect(g,"#e1cd8e",5,-1,10,1);
      g.translate(12,0);
      for(let j=0;j<3;j++) {
        const hinge=ease((deploy-.16*j)*1.45);
        g.rotate((j%2===0?1:-1)*1.45*(1-hinge));
        const width=25, panel=j===1?"#235579":"#193d68";
        rect(g,"#a8b9ad",0,-15,width,30);
        rect(g,panel,2,-13,width-4,26);
        for(let u=4;u<width-3;u+=5) for(let v=-11;v<11;v+=5)
          rect(g,(u+v+j)%3?"#417eab":"#89b2c4",u,v,3,3);
        rect(g,"#d7d6a0",0,-4,2,8);
        g.translate(width,0);
      }
      g.restore();
    }
    path(g,"#607a81",[[-17,-19],[-9,-26],[20,-26],[26,-17],[26,15],[12,21],[-16,19]]);
    rect(g,"#d0b67d",-17,-19,36,34); rect(g,"#e8d197",-14,-17,28,6);
    rect(g,"#856f55",17,-16,7,30);
    for(let i=-12;i<17;i+=6) rect(g,"#a68f65",i,-9,2,20);
    rect(g,"#435d64",-10,-2,19,12); rect(g,"#98efd2",-7,0,4,3);
    rect(g,"#dcc28b",-2,17,6,12);
    g.save(); g.translate(1,28);
    const dish=ease((deploy-.65)/.35);
    g.rotate(.91*(1-dish)+Math.sin(t*.6)*.17*dish);
    oval(g,"#596d72",0,3,15,7); oval(g,"#a2c0b9",0,0,14,5);
    oval(g,"#183f51",0,0,6,3); rect(g,"#e7ddad",-1,-1,2,8);
    g.restore();
    const mast=ease((deploy-.68)/.32);
    path(g,"#d6d6b0",[[8,-16],[9+8*mast,-17-18*mast],[12+14*mast,-18-25*mast]],true,1.5);
    rect(g,"#a6efd2",11+14*mast,-19-25*mast,3,2);
    g.restore();
  }
  const chartBox={x:26,y:21,w:588,h:302};
  let chart=null;
  function chartLayout(area) {
    const {x,y,w,h}=chartBox, scale=Math.min(w/area.width,h/area.height);
    return {scale,left:x+(w-area.width*scale)/2,top:y+(h-area.height*scale)/2};
  }
  function plot(area,point) {
    const {scale,left,top}=chartLayout(area);
    return [left+(point.x-area.west)*scale,top+(point.y-area.north)*scale];
  }
  function chartBackground(area) {
    if(chart) return chart;
    chart=document.createElement("canvas"); chart.width=W; chart.height=H;
    const g=chart.getContext("2d",{willReadFrequently:true}), {scale,left,top}=chartLayout(area);
    // A teal sea chart with land inked in survey sepia, ruled in brass like the other charts of the game.
    rect(g,gradient(g,0,0,H,[[0,"#1c5360"],[1,"#12363f"]]),0,0,W,H);
    const step=Math.ceil(2/scale), pixel=Math.ceil(step*scale);
    for(let y=0;y<area.height;y+=step) for(let x=0;x<area.width;x+=step) {
      const tile=area.rows[y][x], shade=noise(x>>3,y>>3);
      const color=tile==="~"?(shade>.79?"#1b5662":shade>.39?"#1a505c":"#194a56"):
        tile==="e"?"#d3c28d":tile==="r"?"#8a7a56":shade>.5?"#b3a06c":"#a69462";
      rect(g,color,left+x*scale,top+y*scale,pixel,pixel);
    }
    for(let x=26;x<=614;x+=42) rect(g,"#e8c98a24",x,21,1,302);
    for(let y=21;y<=323;y+=32) rect(g,"#e8c98a24",26,y,588,1);
    g.strokeStyle="#d8b06a"; g.lineWidth=1.5; g.strokeRect(26,21,588,302);
    g.strokeStyle="#d8b06a66"; g.lineWidth=1; g.strokeRect(22.5,17.5,595,309);
    for(let x=26;x<=614;x+=42) { rect(g,"#d8b06a",x,17,1,4); rect(g,"#d8b06a",x,323,1,4); }
    for(let y=21;y<=323;y+=32) { rect(g,"#d8b06a",22,y,4,1); rect(g,"#d8b06a",614,y,4,1); }
    g.font="italic 13px Georgia, serif"; g.fillStyle="#e7cf9c";
    g.fillText("Adriatic Sea",42,309);
    // Compass rose.
    g.save(); g.translate(578,52);
    path(g,"#e7cf9c",[[0,-19],[4,-4],[0,0],[-4,-4]]); path(g,"#8a6630",[[0,19],[4,4],[0,0],[-4,4]]);
    path(g,"#b89655",[[19,0],[4,-4],[0,0],[4,4]]); path(g,"#b89655",[[-19,0],[-4,-4],[0,0],[-4,4]]);
    g.font="bold 10px Georgia, serif"; g.textAlign="center"; g.fillStyle="#f3e2b4"; g.fillText("N",0,-24);
    g.restore();
    return chart;
  }
  function scan(g,area,sites,t,reported,selected) {
    g.drawImage(chartBackground(area),0,0);
    const k=ease(t/3.05), sweep=chartBox.y+k*chartBox.h;
    if(!reported) {
      const top=Math.max(chartBox.y,sweep-53);
      if(sweep>top) rect(g,gradient(g,0,top,sweep,[[0,"#70e9d900"],[1,"#70e9d956"]]),26,top,588,sweep-top);
      rect(g,"#a1ffdf",26,sweep,588,2);
    }
    for(const site of sites) {
      const [x,y]=plot(area,site);
      if(!reported && y>sweep) continue;
      const color=site.orbital?"#f7c278":"#a0f3d5";
      const active=site===selected, phase=(t*1.12+(y%23)/23)%1, radius=4+phase*11;
      if(!reported) {
        g.globalAlpha=.8*(1-phase);
        g.strokeStyle=color; g.beginPath(); g.arc(x,y,radius,0,TAU); g.stroke();
        g.globalAlpha=1;
      }
      if(active) { g.strokeStyle="#ffe4a6"; g.lineWidth=1.5; g.strokeRect(x-9,y-9,18,18); g.lineWidth=1; }
      path(g,color,[[x,y-5],[x+5,y],[x,y+5],[x-5,y]]);
      rect(g,"#213b44",x-1,y-1,2,2);
    }
  }
  function icon(canvas) {
    canvas.width=48; canvas.height=48;
    const g=canvas.getContext("2d",{willReadFrequently:true});
    rect(g,"#163747",0,0,48,48);
    for(let i=0;i<14;i++) rect(g,i%3?"#74948f":"#d2c994",noise(i,4)*47,noise(i,7)*47,1,1);
    oval(g,"#508997",32,54,33,18);
    oval(g,"#326679",32,56,33,19);
    g.translate(24,22); g.scale(.17,.17); g.rotate(-.31);
    satellite(g,0,0,1,0);
  }
  return {scan,plot,icon};
})();
