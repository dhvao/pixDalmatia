"use strict";

// Street lamps and light sprites. Split has few authored lamps, so lamp posts
// are stood along the pavements; `sprite` is the soft glow used by effects.
const Lamps=(()=>{
  const {box,lathe}=World;

  // ---- street lamps -------------------------------------------------------
  //
  const iron={color:[70,78,80],texture:"fine"}, bulb={color:[236,228,196],texture:"fine",bulb:true};
  const kerbs=new WeakMap();
  function kerbLamps(area) {
    let list=kerbs.get(area);
    if(list) return list;
    list=[];
    const taken=new Map(), key=(x,y)=>Math.floor(x/8)+","+Math.floor(y/8), gap=7;
    const near=(x,y)=>{
      for(let dy=-8;dy<=8;dy+=8) for(let dx=-8;dx<=8;dx+=8)
        if((taken.get(key(x+dx,y+dy)) ?? []).some(p=>Math.hypot(p.x-x,p.y-y)<gap)) return true;
      return false;
    };
    for(let y=area.north+1;y<area.north+area.height-1;y++) for(let x=area.west+1;x<area.west+area.width-1;x++) {
      if(area.tile(x,y)!=="v" || area.unlitRoad?.(x,y)) continue;
      const side=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>area.tile(x+dx,y+dy)==="r");
      if(!side || near(x,y)) continue;
      const spot={x:x+.5+side[0]*.3,y:y+.5+side[1]*.3,dx:side[0],dy:side[1],tx:x,ty:y};
      if(!taken.has(key(x,y))) taken.set(key(x,y),[]);
      taken.get(key(x,y)).push(spot);
      list.push(spot);
    }
    kerbs.set(area,list);
    return list;
  }
  // The posts, added to the city mesh as objects of their own so that they stand
  // by day as well, can be knocked down, and take their lamp with them.
  function install(area,geometry) {
    if(area.regionName!=="DALMATIA" || area.indoor || area.kerbInstalled || !area.objects) return;
    area.kerbInstalled=true;
    for(const p of kerbLamps(area)) {
      const from=geometry.length, mesh=[];
      lathe(mesh,p.x,p.y,.04,[[0,.1],[.2,.055],[2.5,.035]],5,iron);
      box(mesh,p.x+p.dx*.2,p.y+p.dy*.2,2.5,.12+Math.abs(p.dx)*.4,.12+Math.abs(p.dy)*.4,.06,iron);
      box(mesh,p.x+p.dx*.4,p.y+p.dy*.4,2.4,.2,.2,.13,bulb);
      for(const face of mesh) geometry.push(face);
      area.objects.push({type:"kerbLamp",x:p.tx,y:p.ty,w:1,d:1,variant:0,faces:[from,geometry.length],kerb:p});
    }
  }
  // The kerb post standing on a tile, if any.
  const byTile=new WeakMap();
  function kerbAt(area,x,y) {
    let map=byTile.get(area);
    if(!map) {
      byTile.set(area,map=new Map());
      area.objects?.forEach((o,index)=>{ if(o.kerb) map.set(o.kerb.ty*100003+o.kerb.tx,index); });
    }
    return map.get(y*100003+x);
  }

  // ---- drawing helpers for the moving lights ------------------------------
  const sprites=new Map();
  function sprite(color) {
    const key=color.join();
    let image=sprites.get(key);
    if(image) return image;
    image=document.createElement("canvas");
    image.width=image.height=64;
    const g=image.getContext("2d",{willReadFrequently:true}), fill=g.createRadialGradient(32,32,0,32,32,32);
    fill.addColorStop(0,`rgba(${key},1)`);
    fill.addColorStop(.25,`rgba(${key},.45)`);
    fill.addColorStop(.6,`rgba(${key},.13)`);
    fill.addColorStop(1,`rgba(${key},0)`);
    g.fillStyle=fill;
    g.fillRect(0,0,64,64);
    sprites.set(key,image);
    return image;
  }

  return {install,kerbAt,sprite};
})();
