"use strict";

// Cell coordinates stay global. Only a neighbourhood of the camera has pixels.
// A cell holds the exact word returned by shade() and a single-precision depth.
const Terrain=(()=>{
  const width=80, height=64; // 2 by 2 pages of 40 by 32 glyphs
  function create({columns,rows},draw) {
    const across=Math.ceil(columns/width), down=Math.ceil(rows/height);
    const slots=new Array(across*down), recent=new Map();
    let limit=192, border=null, pending=[];
    const key=(c,r)=>Math.floor(r/height)*across+Math.floor(c/width);
    const offset=(c,r)=>(r%height)*width+c%width;
    // Both page dimensions divide the tile dimensions exactly.
    const hasPixels=(c,r)=>Boolean(slots[key(c,r)]?.ink);
    function ink(c,r) {
      return slots[key(c,r)]?.ink?.[offset(c,r)] ?? 0;
    }
    function depthAt(c,r) {
      const tile=slots[key(c,r)], i=offset(c,r);
      return tile?.ink?.[i] ? tile.depth[i] : -Infinity;
    }
    function visit(c0,r0,c1,r1,fn) {
      const x1=Math.min(across-1,Math.floor(c1/width)), y1=Math.min(down-1,Math.floor(r1/height));
      for(let y=Math.max(0,Math.floor(r0/height));y<=y1;y++)
        for(let x=Math.max(0,Math.floor(c0/width));x<=x1;x++) fn(y*across+x,x*width,y*height);
    }
    function trim(limit) {
      if(!limit) { border=null; pending=[]; }
      while(recent.size>limit) {
        const id=recent.keys().next().value;
        recent.delete(id);
        slots[id]=undefined;
      }
    }
    // Retain at least the entire request, including a wide view or a news crop.
    // Trim after touching all its tiles so moving one column never evicts the next.
    function ensure(c0,r0,c1,r1) {
      let count=0;
      visit(c0,r0,c1,r1,(id,x,y)=>{ count++; load(id,x,y); });
      trim(Math.max(limit,count));
    }
    function load(id,x,y) {
      if(!slots[id]) {
        const tile={x,y,ink:null,depth:null,overview:null};
        draw(tile,{c0:x,r0:y,c1:Math.min(x+width,columns)-1,r1:Math.min(y+height,rows)-1});
        slots[id]=tile;
      }
      recent.delete(id); recent.set(id,true);
    }
    // One ring of spare tiles. A stationary camera warms it on idle time.
    // When panning, spread the incoming row and column over the frames left
    // before they enter the view. This matters most at the widest zoom.
    function view(c0,r0,c1,r1) {
      const x0=Math.floor(c0/width), y0=Math.floor(r0/height);
      const x1=Math.floor(c1/width), y1=Math.floor(r1/height);
      limit=Math.max(192,(x1-x0+3)*(y1-y0+3)+16);
      ensure(c0,r0,c1,r1);
      const prev=border;
      border={x0,y0,x1,y1,c0,r0,c1,r1};
      if(!prev || prev.x0!==x0 || prev.y0!==y0 || prev.x1!==x1 || prev.y1!==y1) {
        pending=[];
        visit(c0-width,r0-height,c1+width,r1+height,(id,x,y)=>{
          if(!slots[id]) pending.push([id,x,y]);
        });
      }
      if(!pending.length || !prev) return;
      function lead(axis,delta,lo,hi,size) {
        if(!delta || Math.abs(delta)>=size) return;
        const edge=delta>0 ? Math.floor(hi/size)+1 : Math.floor(lo/size)-1;
        const gap=delta>0 ? edge*size-hi-1 : lo-(edge+1)*size;
        const frames=1+Math.floor(gap/Math.abs(delta));
        const line=pending.filter(t=>t[axis]===edge*size && !slots[t[0]]);
        const count=Math.min(3,Math.round(line.length/frames));
        for(let i=0;i<count;i++) load(...line[i]);
      }
      // A zoom moves opposite edges in different directions.
      if(Math.abs(c1-c0-prev.c1+prev.c0)<=1 && Math.abs(r1-r0-prev.r1+prev.r0)<=1) {
        lead(1,c0-prev.c0,c0,c1,width);
        lead(2,r0-prev.r0,r0,r1,height);
        trim(limit);
      }
    }
    function warm() {
      while(pending.length) {
        const tile=pending.pop();
        if(slots[tile[0]]) continue;
        load(...tile);
        trim(limit);
        break;
      }
    }
    // Damage lives in the scene. Unloaded tiles pick it up on their next draw.
    function repaint({c0,r0,c1,r1}) {
      let faces=0;
      visit(c0,r0,c1,r1,(id,x,y)=>{
        const tile=slots[id];
        if(!tile) return;
        tile.overview=null;
        faces+=draw(tile,{c0:Math.max(x,c0),r0:Math.max(y,r0),
          c1:Math.min(x+width-1,c1),r1:Math.min(y+height-1,r1)});
      });
      return faces;
    }
    function overview(g,col,row,cols,rows,x,y,w,h,tone) {
      const sx=w/cols, sy=h/rows;
      visit(col,row,col+cols-1,row+rows-1,(id,u,v)=>{
        const tile=slots[id];
        if(!tile?.ink) return;
        if(!tile.overview) {
          const page=tile.overview=document.createElement("canvas");
          page.width=width; page.height=height;
          const brush=page.getContext("2d",{willReadFrequently:true}), image=brush.createImageData(width,height);
          const data=image.data;
          for(let i=0;i<tile.ink.length;i++) {
            const word=tile.ink[i];
            if(!word) continue;
            const j=i*4;
            data[j]=(word>>>24)*tone[0]+tone[3];
            data[j+1]=(word>>>16&255)*tone[1]+tone[4];
            data[j+2]=(word>>>8&255)*tone[2]+tone[5];
            data[j+3]=255;
          }
          brush.putImageData(image,0,0);
        }
        const c=Math.max(u,col), r=Math.max(v,row);
        const cw=Math.min(u+width,col+cols)-c, rh=Math.min(v+height,row+rows)-r;
        g.drawImage(tile.overview,c-u,r-v,cw,rh,x+(c-col)*sx,y+(r-row)*sy,cw*sx,rh*sy);
      });
    }
    // Preserve the old row-major checksum without materialising the whole map.
    function hash() {
      let h=2166136261;
      for(let r=0;r<rows;r+=height) {
        const end=Math.min(rows,r+height);
        ensure(0,r,columns-1,end-1);
        for(let y=r;y<end;y++) for(let x=(7-y*columns%7)%7;x<columns;x+=7) {
          const word=ink(x,y);
          h=Math.imul(h^(word&255)^(word>>>8),16777619);
        }
      }
      return h>>>0;
    }
    return {ink,hasPixels,depthAt,ensure,view,warm,repaint,overview,hash,trim,get pending(){return pending.length;},get size(){return recent.size;}};
  }

  // Camera and sunlight queries share the same index. Each bin keeps source
  // order. A camera draw always stays within one bin.
  function index(box,w,h) {
    const bins=new Map(), key=(x,y)=>y*65536+x;
    for(let j=0;j<box.length;j+=4) {
      if(box[j]>box[j+2] || box[j+1]>box[j+3]) continue;
      const x0=Math.floor(box[j]/w), x1=Math.floor(box[j+2]/w), y1=Math.floor(box[j+3]/h);
      for(let y=Math.floor(box[j+1]/h);y<=y1;y++) for(let x=x0;x<=x1;x++) {
        const k=key(x,y);
        let list=bins.get(k);
        if(!list) bins.set(k,list=[]);
        list.push(j/4);
      }
    }
    // A face spanning bins is visited once, in its first intersecting bin.
    return (x0,y0,x1,y1,visit)=>{
      const left=Math.floor(x0/w), top=Math.floor(y0/h), right=Math.floor(x1/w), bottom=Math.floor(y1/h);
      for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
        const list=bins.get(key(x,y));
        if(!list) continue;
        for(let k=0;k<list.length;k++) {
          const i=list[k], j=i*4;
          if(box[j]>x1 || box[j+2]<x0 || box[j+1]>y1 || box[j+3]<y0) continue;
          if(x>left && box[j]<x*w || y>top && box[j+1]<y*h) continue;
          visit(i);
        }
      }
    };
  }
  return {create,index,width,height};
})();
