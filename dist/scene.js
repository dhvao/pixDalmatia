"use strict";

// The original scene is immutable. Edits replace individual faces with zero or
// more pieces and add rubble at the end. Both projections read this same state.
const Scene=(()=>{
  function pack(area,geometry,world,project,measure) {
    const n=geometry.length, {cellX,cellY}=world;
    const verts=new Float64Array(n*12), light=new Float64Array(n), flags=new Uint8Array(n);
    const mat=new Uint32Array(n), owner=new Int32Array(n).fill(-1);
    const box=new Int32Array(n*4), sun=new Float32Array(n*4);
    const materials=[], ids=new Map(), deferred=new Map();
    const pieces=new Map(), extras=[];
    (area.objects ?? []).forEach((o,k)=>{ if(o.faces) owner.fill(k,o.faces[0],o.faces[1]); });

    for(let i=0;i<n;i++) {
      const face=geometry[i], j=i*4;
      if(face.extent) {
        const {x0,x1,y0,y1,z0,z1}=face.extent;
        // The two axes are monotone over the box. Round outwards, including
        // a face whose projection straddles a pixel or a sunlight sample.
        box[j]=Math.floor(project(x0,y1,0)[0]/cellX);
        box[j+1]=Math.floor(project(x0,y0,z1)[1]/cellY);
        box[j+2]=Math.ceil(project(x1,y0,0)[0]/cellX);
        box[j+3]=Math.ceil(project(x1,y1,z0)[1]/cellY);
        sun[j]=x0+.72*z0; sun[j+1]=y0-.36*z1;
        sun[j+2]=x1+.72*z1; sun[j+3]=y1-.36*z0;
        deferred.set(i,face);
        flags[i]=4|8;
        continue;
      }
      let id=ids.get(face.material);
      if(id===undefined) { id=materials.length; materials.push(face.material); ids.set(face.material,id); }
      mat[i]=id; light[i]=face.light;
      let bits=(face.upward?1:0)|(face.edge==="\\"?2:0);
      let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity,s0=Infinity,s1=-Infinity,t0=Infinity,t1=-Infinity;
      for(let k=0;k<4;k++) {
        const vertex=face.vertices[k], x=vertex[0], y=vertex[1], z=vertex[2], o=i*12+k*3;
        verts[o]=x; verts[o+1]=y; verts[o+2]=z;
        const [u,v]=project(x,y,z);
        if(u<u0) u0=u; if(u>u1) u1=u; if(v<v0) v0=v; if(v>v1) v1=v;
        const su=x+.72*z, sv=y-.36*z;
        if(su<s0) s0=su; if(su>s1) s1=su; if(sv<t0) t0=sv; if(sv>t1) t1=sv;
        if(z>=.24) bits|=4;
      }
      flags[i]=bits;
      box[j]=Math.ceil(u0/cellX-.5); box[j+1]=Math.ceil(v0/cellY-.5);
      box[j+2]=Math.floor(u1/cellX-.5); box[j+3]=Math.floor(v1/cellY-.5);
      sun[j]=s0; sun[j+1]=t0; sun[j+2]=s1; sun[j+3]=t1;
    }
    const screen=Terrain.index(box,Terrain.width,Terrain.height);
    const sunlight=Terrain.index(sun,12,12);
    const cache=new Map();
    let nextId=n, cached=0;
    // Assign stable face IDs the first time an object is drawn. Evicting its
    // vertices cannot lose damage, which is keyed by those IDs.
    function expand(i) {
      let faces=cache.get(i);
      if(faces) cache.delete(i);
      else {
        const entry=deferred.get(i);
        faces=entry.build();
        if(entry.first===undefined) { entry.first=nextId; nextId+=faces.length; }
        for(let j=0;j<faces.length;j++) {
          const f=measure(faces[j]);
          f.index=entry.first+j;
          f.owner=owner[i];
        }
        cached+=faces.length;
      }
      cache.set(i,faces);
      while(cached>30000 && cache.size>1) {
        const first=cache.keys().next().value;
        cached-=cache.get(first).length;
        cache.delete(first);
      }
      return faces;
    }
    function face(i) {
      const v=verts, o=i*12;
      return {vertices:[[v[o],v[o+1],v[o+2]],[v[o+3],v[o+4],v[o+5]],[v[o+6],v[o+7],v[o+8]],[v[o+9],v[o+10],v[o+11]]],
        material:materials[mat[i]],light:light[i],upward:!!(flags[i]&1),edge:flags[i]&2?"\\":"/",owner:owner[i],index:i};
    }
    function objectFaces(index) {
      const range=area.objects?.[index]?.faces, out=[];
      if(!range) return out;
      for(let i=range[0];i<range[1];i++) {
        if(flags[i]&8) out.push(...expand(i));
        else out.push(face(i));
      }
      return out;
    }
    function collect(index,x0,y0,x1,y1,castersOnly=false) {
      const out=[], camera=index===screen;
      const inside=b=>b && b[0]<=x1 && b[2]>=x0 && b[1]<=y1 && b[3]>=y0;
      // Low surfaces receive shadows even though they never cast them.
      const include=f=>camera ? inside(f.box) : f.sun ? inside(f.sun) : !castersOnly;
      function append(f) {
        const kept=pieces.get(f.index);
        if(!kept) out.push(f);
        else for(const piece of kept) if(include(piece)) out.push(piece);
      }
      index(x0,y0,x1,y1,i=>{
        if(castersOnly && !(flags[i]&4)) return;
        if(flags[i]&8) {
          for(const f of expand(i)) if(include(f)) append(f);
        } else append(face(i));
      });
      for(const f of extras) if(include(f)) out.push(f);
      return out;
    }
    // Camera rectangles never cross a bin. Ties in depth therefore keep the
    // original order. Sunlight takes the maximum height, independent of order.
    const visible=({c0,r0,c1,r1})=>collect(screen,c0,r0,c1,r1);
    const casters=(...rect)=>collect(sunlight,...rect,true);
    const receivers=(...rect)=>collect(sunlight,...rect);
    return {n,face,objectFaces,visible,casters,receivers,pieces,extras,dirtyGround:[],dirty:false,objectRects:new Map(),
      shadows:null,restorePending:false,clearCache(){cache.clear(); cached=0;}};
  }
  return {pack};
})();
