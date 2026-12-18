"use strict";

// The order a wrecked building goes back up in: which of its own faces come
// back at which moment. Pure geometry (no DOM, no scene): game.js shows and
// hides the baked faces, construction.js draws the site round them.
//
// `u` runs from 0 (nothing but the ground) to 1 (whole). Walls climb course by
// course, then the roof is laid from one end. Poljud rises bay by bay from both
// ends of the long axis, and its two shells then grow from the outer wall in to
// the arch.
const Rebuild=(()=>{
  const {noise}=World;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const STEP=.6;

  // Painted on the ground: it never left, so it is never taken up or laid.
  const isGround=(lo,hi,base)=>hi-base<=.2 && hi-lo<=.12;

  function measure(face) {
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(const [x,y,z] of face.vertices) {
      x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); z0=Math.min(z0,z); z1=Math.max(z1,z);
    }
    return {x0,y0,z0,x1,y1,z1};
  }
  // How nearly a face lies flat: 1 is level, 0 upright.
  function levelness([a,b,c,d]) {
    const ux=c[0]-a[0], uy=c[1]-a[1], uz=c[2]-a[2], last=d ?? c;
    const vx=last[0]-b[0], vy=last[1]-b[1], vz=last[2]-b[2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    return Math.abs(nz)/(Math.hypot(nx,ny,nz) || 1);
  }

  // `faces` are the object's own, as baked. `o` is its map object and `ring`
  // is set for Poljud.
  function plan(faces,o,ring=false) {
    const boxes=faces.map(measure);
    const base=o.z ?? 0;
    let top=-Infinity;
    for(const b of boxes) top=Math.max(top,b.z1);
    const H=Math.max(.3,top-base), cx=o.x+o.w/2, cy=o.y+o.d/2, along=o.w>=o.d;
    const parts=new Map(), ground=new Set(), levels=[];
    let roofs=0;
    for(const [i,face] of faces.entries()) {
      const b=boxes[i];
      if(isGround(b.z0,b.z1,base)) { ground.add(face.index); continue; }
      const roof=!ring && levelness(face.vertices)>.3 && b.z0-base>Math.max(1.1,H*.55);
      if(roof) roofs++;
      parts.set(face.index,{lo:b.z0,hi:b.z1,roof,x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2,s:0,e:0});
      for(let k=Math.max(0,Math.floor((b.z0-base)/STEP));k<=Math.floor((b.z1-base)/STEP);k++) {
        const l=levels[k] ??= {x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity};
        l.x0=Math.min(l.x0,b.x0); l.x1=Math.max(l.x1,b.x1); l.y0=Math.min(l.y0,b.y0); l.y1=Math.max(l.y1,b.y1);
      }
    }
    // What the building covers and how high it goes there, in half tiles, from
    // its level and pitched faces: the floor being worked on fills this, so
    // that half-built walls are never an empty shell.
    const lids=new Map();
    if(!ring) for(const [i,face] of faces.entries()) {
      const b=boxes[i];
      if(ground.has(face.index) || levelness(face.vertices)<=.3 || b.z0-base<.4) continue;
      const v=face.vertices;
      for(let cy=Math.ceil(b.y0*2-.5);cy<=Math.floor(b.y1*2-.5);cy++)
        for(let cx=Math.ceil(b.x0*2-.5);cx<=Math.floor(b.x1*2-.5);cx++) {
          const x=(cx+.5)/2, y=(cy+.5)/2;
          let inside=false;
          for(let a=0,c=v.length-1;a<v.length;c=a++)
            if((v[a][1]>y)!==(v[c][1]>y) && x<(v[c][0]-v[a][0])*(y-v[a][1])/(v[c][1]-v[a][1])+v[a][0]) inside=!inside;
          if(!inside) continue;
          const key=cy*65536+cx;
          if(!(lids.get(key)?.z>=b.z0)) lids.set(key,{cx,cy,z:b.z0});
        }
    }
    // Walls take the whole run if there is no roof to lay after them.
    const walls=ring?.62:roofs?.8:1;
    for(const [index,p] of parts) {
      if(ring) ringTimes(p,o,cx,cy,base,index);
      else if(p.roof) {
        const run=along?(p.x-o.x)/o.w:(p.y-o.y)/o.d;
        p.s=p.e=walls+(1-walls)*clamp(clamp(run,0,1)*.86+noise(index,3,71)*.14,.01,1);
      } else {
        p.s=walls*clamp((p.lo-base)/H,0,1);
        p.e=walls*clamp((p.hi-base)/H,0,1);
      }
    }
    const count=parts.size;
    // Enough steps that no single one is a visible jump, not so many that the
    // town is being redrawn all the time.
    const stages=ring?110:clamp(Math.round(H*5),14,48);
    return {parts,ground,levels,lids:[...lids.values()].sort((a,b)=>a.cy-b.cy || a.cx-b.cx),base,H,walls,ring,count,stages};
  }
  // Is a point of the stadium on one of the two shells?
  function shellRadius(p,cx,cy) {
    const dx=p.x-cx, dy=p.y-cy, rx=17.2, ry=21.2;
    const a=Math.atan2(dy/ry,dx/rx), off=Math.abs(Math.atan2(Math.sin(a),Math.abs(Math.cos(a))));
    return p.lo>3 && off<1.2?Math.hypot(dx/rx,dy/ry):null;
  }
  function ringTimes(p,o,cx,cy,base,index) {
    const radius=shellRadius(p,cx,cy);
    if(radius!==null) {
      // Cantilevered out: the lip on the wall first, the arch closes last.
      p.shell=true;
      p.s=p.e=.62+.37*clamp((1.01-radius)/.42,0,1)+noise(index,5,73)*.01;
      return;
    }
    const sector=ringSector(p.x-cx,p.y-cy), start=ringStart(sector);
    p.sector=sector;
    const low=clamp((p.lo-base)/4,0,1), high=clamp((p.hi-base)/4,0,1);
    p.s=start+low*.2; p.e=start+high*.2;
  }
  const SECTORS=24;
  const ringSector=(dx,dy)=>Math.floor((Math.atan2(dy/21.2,dx/17.2)+Math.PI)/(Math.PI*2)*SECTORS)%SECTORS;
  // Two waves, setting out from the north and south ends and meeting in the
  // middle of the long sides, never quite in step.
  function ringStart(sector) {
    const a=(sector+.5)/SECTORS*Math.PI*2-Math.PI;
    const from=Math.min(Math.abs(Math.atan2(Math.sin(a-Math.PI/2),Math.cos(a-Math.PI/2))),
      Math.abs(Math.atan2(Math.sin(a+Math.PI/2),Math.cos(a+Math.PI/2))))/(Math.PI/2);
    return clamp(from*.34+noise(sector,9,75)*.07,0,.41);
  }

  // How much of a face shows at `u`: 0 none, 1 all, else the height it is up to.
  function showing(part,u) {
    if(u>=part.e-1e-6) return 1;
    if(u<=part.s+1e-6) return 0;
    return {top:part.lo+(part.hi-part.lo)*(u-part.s)/(part.e-part.s)};
  }
  // The floor at height `z`: level slabs [x0,y0,x1,y1,z,shade] over whatever
  // of the building goes higher than that, and on its own top where it does not.
  function deck(p,z) {
    const out=[];
    let run=null;
    for(const lid of p.lids) {
      const at=Math.min(z,lid.z)-.08;
      if(at<p.base+.2) continue;
      const shade=((lid.cx>>2)+(lid.cy>>2))&1;
      if(run && run.cy===lid.cy && run.end===lid.cx && run.at===at && run.shade===shade) { run.end++; run.quad[2]=run.end/2; }
      else {
        run={cy:lid.cy,end:lid.cx+1,at,shade,quad:[lid.cx/2,lid.cy/2,(lid.cx+1)/2,(lid.cy+1)/2,at,shade]};
        out.push(run.quad);
      }
    }
    return out;
  }
  // The height the walls have reached.
  const front=(p,u)=>p.base+p.H*clamp(u/p.walls,0,1);
  // The footprint of what stands at height z (above the base), for scaffolding.
  function outline(p,z) {
    let k=clamp(Math.floor((z-p.base)/STEP),0,p.levels.length-1);
    while(k>0 && !p.levels[k]) k--;
    while(k<p.levels.length-1 && !p.levels[k]) k++;
    return p.levels[k] ?? null;
  }

  return {plan,showing,front,outline,deck,ringSector,ringStart,SECTORS,STEP,isGround};
})();
