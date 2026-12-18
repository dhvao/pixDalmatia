"use strict";

// The Palace Key gate between modern Split and Roman Split: who may use the
// keyhole, the timeline of the change, and everything it paints. game.js owns
// the areas, the camera and the input lock; this module draws on the canvas it
// is handed, in the same world coordinates as the city.
const Rift=(()=>{
  const {slope,rise,axisX,axisY,noise}=World;
  const keyhole={x:44.5,y:32.5}, reach=1.7;
  const hint="An old stone keyhole. The Palace Key lies in the Split Channel. See What the Sea Kept in Quests.";
  const near=p=>Math.hypot(p.x-keyhole.x,p.y-keyhole.y)<=reach;

  // ---- timeline -------------------------------------------------------------
  // Turning the key: gather (light wakes in the stone), then race (the ring
  // runs out and Roman Split is behind it). Unlocking: glide (the view returns
  // to the keyhole), then contract (the ring draws the realm back in).
  const seconds={gather:.8,race:1.05,glide:.7,contract:1.9};
  const brief={gather:.15,race:.45,glide:.05,contract:.45};
  const enter=calm=>({kind:"enter",phase:"gather",t:0,calm,max:0});
  const unlock=calm=>({kind:"unlock",phase:"glide",t:0,calm,max:0});
  const duration=s=>(s.calm?brief:seconds)[s.phase];
  const progress=s=>s.phase==="done"?1:Math.min(1,s.t/duration(s));
  const smooth=k=>k*k*(3-2*k);
  const after={gather:"race",race:"done",glide:"contract",contract:"done"};
  // Returns the name of the phase that ended on this step, if one did.
  function step(state,dt) {
    if(state.phase==="done") return null;
    state.t+=dt;
    if(state.t<duration(state)) return null;
    const ended=state.phase;
    state.phase=after[ended];
    state.t=0;
    return ended;
  }
  // Ground radius of the ring, out to `state.max` tiles.
  function radius(state) {
    if(state.phase==="race") return state.max*smooth(progress(state));
    if(state.phase==="contract") return state.max*(1-smooth(progress(state)));
    return state.phase==="glide"?state.max:0;
  }

  // ---- the ring and the light in the joints ---------------------------------
  function ringPath(path,project,r,z=.05) {
    for(let i=0;i<=120;i++) {
      const a=i*Math.PI/60;
      const [u,v]=project(keyhole.x+Math.cos(a)*r,keyhole.y+Math.sin(a)*r,z);
      if(i) path.lineTo(u,v); else path.moveTo(u,v);
    }
    path.closePath();
    return path;
  }
  // Light in the mortar of the paving, between `from` and `to` tiles from the
  // keyhole. The lattice is the one the "pavers" texture draws (game.js shade).
  function joints(ctx,{project,paved,onScreen,origin=keyhole},from,to,strength=1) {
    if(to<=0 || strength<=0) return;
    from=Math.max(0,from);
    const course=.38, block=.92, {x:cx,y:cy}=origin;
    const paths=[new Path2D(),new Path2D(),new Path2D()];
    const add=(x1,y1,x2,y2)=>{
      const mx=(x1+x2)/2, my=(y1+y2)/2, d=Math.hypot(mx-cx,my-cy);
      if(d<from || d>to || !paved(Math.floor(mx),Math.floor(my)) || !onScreen(mx,my)) return;
      // Brightest at the leading edge.
      const path=paths[Math.min(2,Math.floor((d-from)/Math.max(.001,to-from)*3))];
      const [u1,v1]=project(x1,y1,.06), [u2,v2]=project(x2,y2,.06);
      path.moveTo(u1,v1); path.lineTo(u2,v2);
    };
    for(let j=Math.floor((cy-to)/course);j*course<=cy+to;j++) {
      const y=j*course+.02, half=Math.sqrt(Math.max(0,to*to-(y-cy)**2));
      for(let x=Math.floor((cx-half)/.46)*.46;x<cx+half;x+=.46) add(x,y,x+.46,y);
      const offset=(((j%2)+2)%2)*.5;
      for(let m=Math.floor((cx-half)/block);m*block<cx+half+block;m++) {
        const x=(m-offset)*block+.03;
        add(x,j*course,x,(j+1)*course);
      }
    }
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    ctx.lineCap="round";
    [.10,.24,.55].forEach((alpha,i)=>{
      ctx.strokeStyle=`rgba(255,${150+i*30},${40+i*30},${alpha*strength})`;
      ctx.lineWidth=1+i*.45;
      ctx.stroke(paths[i]);
    });
    ctx.restore();
  }
  // The amber ring itself: a band of light on the ground and a low wall of it.
  function ring(ctx,project,r,time,strength=1) {
    if(r<=.05 || strength<=0) return;
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    ctx.lineJoin="round";
    const path=ringPath(new Path2D(),project,r);
    for(const [width,color] of [[30,`rgba(255,120,30,${.13*strength})`],[13,`rgba(255,158,44,${.34*strength})`],
      [4.5,`rgba(255,196,86,${.85*strength})`],[1.6,`rgba(255,244,205,${strength})`]]) {
      ctx.lineWidth=width; ctx.strokeStyle=color; ctx.stroke(path);
    }
    const curtain=new Path2D(), sparks=new Path2D(), count=Math.min(300,Math.ceil(r*14));
    for(let i=0;i<count;i++) {
      const a=i*Math.PI*2/count, x=keyhole.x+Math.cos(a)*r, y=keyhole.y+Math.sin(a)*r;
      const tall=.35+noise(i,3,7)*1.1*(.7+.3*Math.sin(time*9+i));
      const [u,v]=project(x,y,.06), [,top]=project(x,y,tall);
      curtain.moveTo(u,v); curtain.lineTo(u,top);
      if(noise(i,11,5)>.7) sparks.rect(u-1.5,top-4-((time*26+i*13)%22),3,3);
    }
    ctx.lineWidth=2.2; ctx.strokeStyle=`rgba(255,170,60,${.3*strength})`; ctx.stroke(curtain);
    ctx.fillStyle=`rgba(255,226,150,${.8*strength})`; ctx.fill(sparks);
    ctx.restore();
  }
  // The keyhole flaring as the key turns, or sealing again.
  function flare(ctx,project,unit,strength) {
    if(strength<=0) return;
    const [u,v]=project(keyhole.x,keyhole.y+.28,.85);
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=Math.min(1,strength);
    const size=unit*(1.2+strength*2.4);
    ctx.drawImage(Lamps.sprite([255,176,66]),u-size/2,v-size/2,size,size);
    ctx.globalAlpha=Math.min(1,strength*.9);
    ctx.fillStyle="#fff2c4";
    ctx.fillRect(u-unit*.03,v-unit*(.3+strength*.9),unit*.06,unit*(.6+strength*1.8));
    ctx.restore();
  }

  // ---- beyond the wall: modern Split as a silhouette -------------------------
  // The stretch of modern city kept behind the realm, in tiles round the wall.
  const margin=18;
  // Which cells of the baked city picture that covers. `project` is the city's.
  function silhouetteCells(project,picture,{x0,y0,x1,y1}) {
    let c0=Infinity, r0=Infinity, c1=-Infinity, r1=-Infinity;
    for(const x of [x0-margin,x1+margin]) for(const y of [y0-margin,y1+margin]) for(const z of [0,6]) {
      const [u,v]=project(x,y,z);
      c0=Math.min(c0,u/picture.cellX); c1=Math.max(c1,u/picture.cellX);
      r0=Math.min(r0,v/picture.cellY); r1=Math.max(r1,v/picture.cellY);
    }
    return {c0:Math.max(0,Math.floor(c0)),r0:Math.max(0,Math.floor(r0)),
      c1:Math.min(picture.columns-1,Math.ceil(c1)),r1:Math.min(picture.rows-1,Math.ceil(r1))};
  }
  // Cut a dim, flat copy of the city from its baked glyph, colour and depth
  // buffers: roofs and towers go near black, the streets a violet dusk, and the
  // whole of it thins away with distance from the wall.
  function silhouette(picture,cells,wall,unit) {
    const {still,left,top,cellX,cellY}=picture, {c0,r0,c1,r1}=cells;
    const w=c1-c0+1, h=r1-r0+1;
    const canvas=document.createElement("canvas");
    canvas.width=w; canvas.height=h;
    const g=canvas.getContext("2d",{willReadFrequently:true}), image=g.createImageData(w,h), data=image.data;
    const above=new Float32Array(w);
    for(let row=0;row<h;row++) for(let col=0;col<w;col++) {
      const word=still.ink(c0+col,r0+row);
      if(!word) { above[col]=0; continue; }
      const u=((c0+col+.5)*cellX+left)/unit, v=((r0+row+.5)*cellY+top)/unit, depth=still.depthAt(c0+col,r0+row);
      const forward=v*slope+depth*rise, z=depth*slope-v*rise;
      const x=u*axisX+forward*axisY, y=forward*axisX-u*axisY;
      const off=Math.max(wall.x0-x,x-wall.x1,wall.y0-y,y-wall.y1,0);
      const ink=word>>>8, light=((ink>>16)*.3+(ink>>8&255)*.59+(ink&255)*.11)/255;
      // A building's upper edge keeps a faint rim so its outline reads.
      const rim=z>.5 && above[col]<z-.7, tall=z>.45;
      above[col]=z;
      const [red,green,blue]=rim?[112,82,108]:tall?[19+light*22,15+light*17,31+light*26]:[52+light*46,42+light*36,70+light*48];
      const p=(row*w+col)*4;
      data[p]=red; data[p+1]=green; data[p+2]=blue;
      data[p+3]=255*Math.max(0,Math.min(1,1-(off-5)/(margin-6)));
    }
    g.putImageData(image,0,0);
    return {canvas,c0,r0,cellX,cellY,left,top};
  }
  // Painted under the realm. `left`,`top` are the realm picture's own origin.
  function beyond(ctx,cut,{left,top,project,onScreen,unit,time,wall}) {
    if(!cut) return;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(cut.canvas,cut.c0*cut.cellX+cut.left-left,cut.r0*cut.cellY+cut.top-top,
      cut.canvas.width*cut.cellX,cut.canvas.height*cut.cellY);
    // Slow banks of haze just outside the wall.
    const mist=Lamps.sprite([112,88,140]), warm=Lamps.sprite([190,112,88]);
    const {x0,y0,x1,y1}=wall;
    const banks=[];
    for(let x=x0-6;x<=x1+6;x+=7) banks.push([x,y0-4],[x+3,y1+6],[x+2,y0-12],[x,y1+13]);
    for(let y=y0;y<=y1;y+=7) banks.push([x0-4,y],[x1+4,y+3],[x0-12,y+2],[x1+12,y]);
    banks.forEach(([x,y],i)=>{
      const dx=x+Math.sin(time*.21+i*1.7)*1.6, dy=y+Math.cos(time*.17+i*2.3)*1.2;
      if(!onScreen(dx,dy,7)) return;
      const [u,v]=project(dx,dy,.6), size=unit*(9+noise(i,5,3)*5);
      ctx.globalAlpha=.3+noise(i,9,1)*.18;
      ctx.drawImage(i%5?mist:warm,u-size/2,v-size*.31,size,size*.62);
    });
    ctx.restore();
  }

  // ---- inside the realm ------------------------------------------------------
  function wallPath(project,{x0,y0,x1,y1}) {
    const path=new Path2D();
    [[x0,y0],[x1,y0],[x1,y1],[x0,y1]].forEach(([x,y],i)=>{
      const [u,v]=project(x,y,0);
      if(i) path.lineTo(u,v); else path.moveTo(u,v);
    });
    path.closePath();
    return path;
  }
  // Warm light: a golden wash inside the wall, which never changes and so is
  // painted into the kept ground, and a flickering pool round every brazier.
  function wash(ctx,area,project,{x,y,w,h}) {
    ctx.save();
    ctx.clip(wallPath(project,area.perimeter));
    ctx.globalCompositeOperation="soft-light";
    ctx.fillStyle="rgba(255,150,54,.24)";
    ctx.fillRect(x,y,w,h);
    ctx.restore();
  }
  function warmth(ctx,area,{project,onScreen,unit,time,calm}) {
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    const sprite=Lamps.sprite([255,150,54]);
    area.braziers.forEach((b,i)=>{
      if(!onScreen(b.x,b.y,3)) return;
      const flicker=calm?1:.9+.1*Math.sin(time*11+i*2.1)*Math.sin(time*5.3+i);
      const [u,v]=project(b.x,b.y,.1), [,top]=project(b.x,b.y,1.3);
      const pool=unit*4.4*flicker;
      ctx.globalAlpha=.34*flicker;
      ctx.drawImage(sprite,u-pool/2,v-pool*.31,pool,pool*.62);
      ctx.globalAlpha=.6*flicker;
      ctx.drawImage(sprite,u-unit*.6,top-unit*.6,unit*1.2,unit*1.2);
    });
    ctx.restore();
  }
  // The seal: a line of amber along the whole outer wall, with a veil above it.
  function seal(ctx,area,{project,onScreen,unit,time,calm}) {
    const {x0,y0,x1,y1,z}=area.perimeter;
    const sides=[[x0,y0,x1,y0,z.north],[x0,y0,x0,y1,z.west],[x1,y0,x1,y1,z.east],[x0,y1,x1,y1,z.south]];
    const pulse=calm?1:.86+.14*Math.sin(time*2.2);
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    ctx.lineCap="round";
    const line=new Path2D(), motes=new Path2D(), veils=[new Path2D(),new Path2D(),new Path2D()];
    for(const [ax,ay,bx,by,h] of sides) {
      const length=Math.hypot(bx-ax,by-ay), n=Math.ceil(length/1.5), top=h+.5;
      for(let i=0;i<n;i++) {
        const at=t=>[ax+(bx-ax)*t,ay+(by-ay)*t];
        const [px,py]=at(i/n), [qx,qy]=at((i+1)/n);
        if(!onScreen(px,py,4) && !onScreen(qx,qy,4)) continue;
        const a=project(px,py,top), b=project(qx,qy,top);
        line.moveTo(a[0],a[1]); line.lineTo(b[0],b[1]);
        veils.forEach((veil,k)=>{
          const low=top+k*.42, high=low+.42;
          const corners=[project(px,py,low),project(qx,qy,low),project(qx,qy,high),project(px,py,high)];
          corners.forEach(([u,v],j)=>{ if(j) veil.lineTo(u,v); else veil.moveTo(u,v); });
          veil.closePath();
        });
        const lift=calm?.4:(time*.5+noise(Math.floor(px*3),Math.floor(py*3),2))%1;
        const [u,v]=project(px,py,top+lift*1.5);
        motes.rect(u-1.5,v-1.5,3,3);
      }
    }
    veils.forEach((veil,k)=>{ ctx.fillStyle=`rgba(255,144,44,${[.17,.09,.04][k]*pulse})`; ctx.fill(veil); });
    for(const [width,color] of [[14,`rgba(255,126,34,${.22*pulse})`],[5,`rgba(255,172,58,${.7*pulse})`],[1.6,"rgba(255,238,190,.95)"]]) {
      ctx.lineWidth=width; ctx.strokeStyle=color; ctx.stroke(line);
    }
    ctx.fillStyle="rgba(255,214,130,.75)"; ctx.fill(motes);
    ctx.restore();
  }
  // The wall may be far off screen, so the edges of the view carry its light
  // too: you can always tell the realm is shut. Drawn in screen pixels.
  function frame(ctx,width,height,time,calm,strength=1) {
    const band=Math.max(26,Math.min(width,height)*.085);
    const alpha=(calm?.3:.27+.05*Math.sin(time*2.2))*strength;
    for(const [x,y,w,h,gx0,gy0,gx1,gy1] of [
      [0,0,width,band,0,0,0,band],[0,height-band,width,band,0,height,0,height-band],
      [0,0,band,height,0,0,band,0],[width-band,0,band,height,width,0,width-band,0]]) {
      const fade=ctx.createLinearGradient(gx0,gy0,gx1,gy1);
      fade.addColorStop(0,`rgba(255,150,46,${alpha})`);
      fade.addColorStop(1,"rgba(255,150,46,0)");
      ctx.fillStyle=fade;
      ctx.fillRect(x,y,w,h);
    }
    ctx.strokeStyle=`rgba(255,188,92,${.7*strength})`;
    ctx.lineWidth=2;
    ctx.strokeRect(1,1,width-2,height-2);
  }
  // The same seal on the minimap.
  function chartSeal(g,{x0,y0,x1,y1},px,py) {
    g.save();
    g.lineWidth=4; g.strokeStyle="#7a3d14"; g.strokeRect(px(x0),py(y0),px(x1)-px(x0),py(y1)-py(y0));
    g.lineWidth=2; g.strokeStyle="#ffb94f"; g.strokeRect(px(x0),py(y0),px(x1)-px(x0),py(y1)-py(y0));
    g.restore();
  }

  return {keyhole,reach,hint,near,enter,unlock,step,duration,progress,radius,smooth,
    ringPath,joints,ring,flare,silhouetteCells,silhouette,beyond,warmth,wash,seal,frame,chartSeal};
})();
