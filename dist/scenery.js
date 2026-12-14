"use strict";

// Moving scenery, rasterised ahead: crowds, awnings, boats, people at work.
// Each piece is a short loop of meshes, drawn once into the city's own cells and
// then only copied to the screen, so hundreds of figures cost a few copies a
// frame. game.js supplies the rasteriser.
//
// A piece: {bounds:{x0,y0,x1,y1,z0,z1}, frames, fps, phase, build(i,frames) → mesh,
//           frame?(time,calm) → i, alpha?() → 0…1, over?: drawn on top of the rest,
//           sortAt?: [x,y] the point it is sorted by,
//           shift?(time) → [dx,dy,dz] in tiles: glides it from where it was drawn}
const Scenery=(()=>{
  const {axisX,axisY}=World;
  const bucket=32;
  function create({project,raster,buffer,world,stampW,stampH,stamp,copyStamp,staticDepth,ensureBaked,lit}) {
    const sets=new WeakMap();
    function setFor(area) {
      let set=sets.get(area);
      if(set) return set;
      // Layers are painted far to near, by the middle of their bounds unless
      // they say which point stands for them (`sortAt`).
      const depthOf=p=>p.sortAt ? p.sortAt[0]*axisY+p.sortAt[1]*axisX :
        ((p.bounds.x0+p.bounds.x1)*axisY+(p.bounds.y0+p.bounds.y1)*axisX)/2;
      const pieces=(area.pieces?.() ?? []).map(p=>({...p,order:depthOf(p)+(p.over?1000:0),ready:null,current:0,shown:0}));
      pieces.sort((a,b)=>a.order-b.order);
      set={pieces,buckets:new Map(),next:0};
      // The stretch of cells each piece can cover, before it is drawn.
      for(const p of pieces) {
        let c0=Infinity,r0=Infinity,c1=-Infinity,r1=-Infinity;
        const {x0,y0,x1,y1,z0=0,z1=2}=p.bounds;
        for(const x of [x0,x1]) for(const y of [y0,y1]) for(const z of [z0,z1]) {
          const [u,v]=project(x,y,z);
          c0=Math.min(c0,u/world.cellX); c1=Math.max(c1,u/world.cellX);
          r0=Math.min(r0,v/world.cellY); r1=Math.max(r1,v/world.cellY);
        }
        p.rect={c0:Math.floor(c0)-1,r0:Math.floor(r0)-1,c1:Math.ceil(c1)+1,r1:Math.ceil(r1)+1};
      }
      sets.set(area,set);
      return set;
    }
    const meets=(a,b)=>a.c0<=b.c1 && a.c1>=b.c0 && a.r0<=b.r1 && a.r1>=b.r0;

    function prepare(set,piece) {
      const count=piece.frames ?? 1;
      const meshes=Array.from({length:count},(_,i)=>piece.build(i,count));
      let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
      for(const mesh of meshes) for(const face of mesh) for(const [x,y,z] of face.vertices) {
        const [u,v]=project(x,y,z);
        if(u<u0) u0=u; if(u>u1) u1=u; if(v<v0) v0=v; if(v>v1) v1=v;
      }
      const c0=Math.max(0,Math.floor(u0/world.cellX)-1), c1=Math.min(world.columns-1,Math.ceil(u1/world.cellX)+1);
      const r0=Math.max(0,Math.floor(v0/world.cellY)-1), r1=Math.min(world.rows-1,Math.ceil(v1/world.cellY)+1);
      if(!(c1>=c0 && r1>=r0)) { piece.ready={empty:true}; return; }
      ensureBaked(c0,r0,c1,r1);
      const columns=c1-c0+1, rows=r1-r0+1, grid={columns,rows,cellX:world.cellX,cellY:world.cellY};
      const ox=c0*world.cellX, oy=r0*world.cellY;
      const local=(x,y,z)=>{ const [u,v,d]=project(x,y,z); return [u-ox,v-oy,d]; };
      const frames=meshes.map(mesh=>{
        const pixels=buffer(grid), {depth,glyphs,colors}=pixels;
        lit(()=>raster(pixels,mesh,grid,local));
        const canvas=document.createElement("canvas");
        canvas.width=columns*stampW; canvas.height=rows*stampH;
        const g=canvas.getContext("2d",{willReadFrequently:true}), image=g.createImageData(canvas.width,canvas.height);
        const rgba=new Uint32Array(image.data.buffer);
        for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
          const i=row*columns+col;
          if(!glyphs[i]) continue;
          // Behind the fixed scenery: never drawn.
          if(!piece.over && depth[i]<staticDepth(c0+col,r0+row)-.03) { glyphs[i]=0; continue; }
          copyStamp(rgba,row*stampH*canvas.width+col*stampW,canvas.width,stamp(glyphs[i],colors[i]));
        }
        g.putImageData(image,0,0);
        return {canvas,depth,glyphs};
      });
      piece.ready={c0,r0,columns,rows,frames};
      for(let by=Math.floor(r0/bucket);by<=Math.floor(r1/bucket);by++)
        for(let bx=Math.floor(c0/bucket);bx<=Math.floor(c1/bucket);bx++) {
          const key=by*4096+bx;
          if(!set.buckets.has(key)) set.buckets.set(key,[]);
          set.buckets.get(key).push(piece);
        }
    }

    // Draw every piece in the view. `view` is a rectangle of cells.
    let lastZoom=0, steady=0;
    function draw(area,ctx,view,time,calm) {
      const set=setFor(area), m=ctx.getTransform(), k=m.a;
      // Frames are only refitted once the zoom has settled.
      steady=k===lastZoom ? steady+1 : 0; lastZoom=k;
      for(const piece of set.pieces) {
        const alpha=piece.alpha ? piece.alpha() : 1;
        piece.shown=0;
        if(alpha<=.01 || !meets(piece.rect,view)) continue;
        if(!piece.ready) prepare(set,piece);
        const ready=piece.ready;
        if(ready.empty) continue;
        const count=ready.frames.length;
        let frame=piece.frame ? piece.frame(time,calm) :
          calm ? 0 : Math.floor(time*(piece.fps ?? 6)+(piece.phase ?? 0));
        frame=((Math.floor(frame)%count)+count)%count;
        piece.current=frame; piece.shown=alpha;
        ctx.globalAlpha=Math.min(1,alpha);
        // A glide moves the finished picture, so it is smooth at any frame count.
        let du=0, dv=0;
        if(piece.shift && !calm) {
          const [u,v]=project(...piece.shift(time)), [u0,v0]=project(0,0,0);
          du=u-u0; dv=v-v0;
        }
        const shot=ready.frames[frame];
        if(shot.fit?.k!==k) {
          if(steady<3) {
            ctx.drawImage(shot.canvas,ready.c0*world.cellX+du,ready.r0*world.cellY+dv,
              ready.columns*world.cellX,ready.rows*world.cellY);
            continue;
          }
          shot.fit=fit(ready,shot,k);
        }
        ctx.setTransform(1,0,0,1,0,0);
        const x=Math.round(m.e+du*k), y=Math.round(m.f+dv*k);
        for(const part of shot.fit.parts) ctx.drawImage(part.canvas,x+part.x,y+part.y);
        ctx.setTransform(m);
      }
      ctx.globalAlpha=1;
    }
    // A frame cut to the stretches that hold something, at the screen's own
    // size: most of a crowd's rectangle is empty air.
    const tileColumns=16, tileRows=12;
    function fit(ready,shot,k) {
      const parts=[], {columns,rows,c0,r0}=ready, {glyphs}=shot;
      for(let row=0;row<rows;row+=tileRows) {
        const high=Math.min(tileRows,rows-row);
        let from=null;
        for(let col=0;col<columns+tileColumns;col+=tileColumns) {
          let held=false;
          for(let r=row;r<row+high && !held;r++) for(let c=col;c<Math.min(columns,col+tileColumns);c++)
            if(glyphs[r*columns+c]) { held=true; break; }
          if(held && from===null) from=col;
          if(held || from===null) continue;
          const to=Math.min(columns,col);
          const x=Math.round((c0+from)*world.cellX*k), y=Math.round((r0+row)*world.cellY*k);
          const canvas=document.createElement("canvas");
          canvas.width=Math.max(1,Math.round((c0+to)*world.cellX*k)-x);
          canvas.height=Math.max(1,Math.round((r0+row+high)*world.cellY*k)-y);
          canvas.getContext("2d",{willReadFrequently:true}).drawImage(shot.canvas,from*stampW,row*stampH,
            (to-from)*stampW,high*stampH,0,0,canvas.width,canvas.height);
          parts.push({canvas,x,y});
          from=null;
        }
      }
      return {k,parts};
    }
    // Ready the rest a little at a time, so nothing stalls as it comes into view.
    function warm(area,budget) {
      const set=setFor(area), end=performance.now()+budget;
      while(set.next<set.pieces.length && performance.now()<end) {
        const piece=set.pieces[set.next++];
        // `lazy` pieces are built only when they first show.
        if(!piece.ready && !piece.lazy) prepare(set,piece);
      }
      return set.next>=set.pieces.length;
    }
    // How near the camera the moving scenery stands at a cell, as drawn.
    function depthAt(area,col,row) {
      const set=sets.get(area);
      if(!set) return -Infinity;
      const list=set.buckets.get(Math.floor(row/bucket)*4096+Math.floor(col/bucket));
      let depth=-Infinity;
      if(list) for(const piece of list) {
        if(piece.shown<=.5 || piece.over) continue;
        const r=piece.ready, x=col-r.c0, y=row-r.r0;
        if(x<0 || y<0 || x>=r.columns || y>=r.rows) continue;
        const frame=r.frames[piece.current], i=y*r.columns+x;
        if(frame.glyphs[i] && frame.depth[i]>depth) depth=frame.depth[i];
      }
      return depth;
    }
    const forget=area=>sets.delete(area);
    // The fixed scenery changed in these cells: pieces there were cut against
    // what stood before, so they are drawn again when next seen.
    function refresh(area,rect) {
      const set=sets.get(area);
      if(!set) return;
      const stale=new Set(set.pieces.filter(p=>p.ready && !p.over && meets(p.rect,rect)));
      for(const p of stale) p.ready=null;
      for(const [key,list] of set.buckets) set.buckets.set(key,list.filter(p=>!stale.has(p)));
    }
    return {draw,warm,depthAt,forget,refresh,set:setFor};
  }
  return {create};
})();
