"use strict";

// The geometry kit of ancient Pula: the shapes of world.js, able to be turned and
// raised as a whole (houses follow the curve of the hill and stand on its
// terraces), and the flat geometry the ground plan needs: coasts and roads.
const PulaKit=(()=>{
  const {noise}=World;
  let frame=null;

  const map=p=>{
    if(!frame) return p;
    const dx=p[0]-frame.x, dy=p[1]-frame.y;
    return [frame.x+dx*frame.cos-dy*frame.sin, frame.y+dx*frame.sin+dy*frame.cos, p[2]+frame.z];
  };
  // Everything `draw` adds is turned by `angle` round (x, y) and lifted by z.
  function within(x,y,angle,z,draw) {
    const saved=frame;
    frame={x,y,cos:Math.cos(angle),sin:Math.sin(angle),z};
    try { draw(); } finally { frame=saved; }
  }
  const surface=(mesh,vertices,material,light)=>World.surface(mesh,frame?vertices.map(map):vertices,material,light);

  function box(mesh,x,y,z,width,depth,height,material,light=1,rotation=0) {
    if(!frame) { World.box(mesh,x,y,z,width,depth,height,material,light,rotation); return; }
    const cos=Math.cos(rotation), sin=Math.sin(rotation);
    const v=(dx,dy,dz)=>[x+dx*cos-dy*sin, y+dx*sin+dy*cos, z+dz];
    const a=v(-width/2,-depth/2,0), b=v(width/2,-depth/2,0), c=v(width/2,depth/2,0), d=v(-width/2,depth/2,0);
    const e=v(-width/2,-depth/2,height), f=v(width/2,-depth/2,height), g=v(width/2,depth/2,height), h=v(-width/2,depth/2,height);
    surface(mesh,[e,f,g,h],material,light);
    surface(mesh,[b,c,g,f],material,light);
    surface(mesh,[c,d,h,g],material,light);
    surface(mesh,[d,a,e,h],material,light);
    surface(mesh,[a,b,f,e],material,light);
  }
  function lathe(mesh,x,y,z,rings,sides,material,rotation=0,stretch=1) {
    const vertex=([height,radius],i)=>{
      const a=i*Math.PI*2/sides, u=Math.cos(a)*radius, v=Math.sin(a)*radius*stretch;
      return [x+u*Math.cos(rotation)-v*Math.sin(rotation), y+u*Math.sin(rotation)+v*Math.cos(rotation), z+height];
    };
    for(let n=1;n<rings.length;n++) for(let i=0;i<sides;i++)
      surface(mesh,[vertex(rings[n-1],i),vertex(rings[n-1],i+1),vertex(rings[n],i+1),vertex(rings[n],i)],material);
    const top=rings[rings.length-1];
    for(let i=0;i<sides;i++) {
      const middle=[x,y,z+top[0]];
      surface(mesh,[middle,vertex(top,i),vertex(top,i+1),middle],material);
    }
  }

  // ---- flat geometry ------------------------------------------------------------
  // Signed area: positive for the order in which a flat face looks up.
  const area=points=>points.reduce((sum,[x,y],i)=>{
    const [u,v]=points[(i+1)%points.length];
    return sum+x*v-u*y;
  },0)/2;
  const upward=points=>area(points)<0 ? points.slice().reverse() : points;

  function inside(points,x,y) {
    let hit=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++) {
      const [ax,ay]=points[i], [bx,by]=points[j];
      if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit;
    }
    return hit;
  }
  function segmentDistance(x,y,[ax,ay],[bx,by]) {
    const dx=bx-ax, dy=by-ay, l=dx*dx+dy*dy;
    const t=l ? Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)) : 0;
    return Math.hypot(x-ax-dx*t,y-ay-dy*t);
  }
  function lineDistance(points,x,y,closed=false) {
    let best=Infinity;
    for(let i=0;i<points.length-(closed?0:1);i++)
      best=Math.min(best,segmentDistance(x,y,points[i],points[(i+1)%points.length]));
    return best;
  }
  // A rough outline made ragged: each edge is split and its middle pushed aside.
  // Edges for which `keep` is true (quays) stay straight.
  function ragged(points,amount,levels,seed,keep=()=>false) {
    let list=points.map((p,i)=>({p,straight:keep(p,points[(i+1)%points.length])}));
    for(let level=0;level<levels;level++) {
      const next=[];
      list.forEach(({p,straight},i)=>{
        const q=list[(i+1)%list.length].p;
        next.push({p,straight});
        if(straight) return;
        const dx=q[0]-p[0], dy=q[1]-p[1], length=Math.hypot(dx,dy);
        if(length<2.4) return;
        const k=(noise(i,level,seed)-.5)*2*Math.min(amount/(level+1),length*.2);
        next.push({p:[(p[0]+q[0])/2-dy/length*k,(p[1]+q[1])/2+dx/length*k],straight:false});
      });
      list=next;
    }
    return list.map(v=>v.p);
  }
  // Cut a simple polygon into triangles (ear clipping).
  function triangulate(points) {
    const list=upward(points).slice(), triangles=[];
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    let guard=list.length*list.length;
    while(list.length>3 && guard-->0) {
      let clipped=false;
      for(let i=0;i<list.length;i++) {
        const a=list[(i+list.length-1)%list.length], b=list[i], c=list[(i+1)%list.length];
        if(cross(a,b,c)<=1e-9) continue;
        if(list.some(p=>p!==a && p!==b && p!==c && cross(a,b,p)>=0 && cross(b,c,p)>=0 && cross(c,a,p)>=0)) continue;
        triangles.push([a,b,c]);
        list.splice(i,1);
        clipped=true;
        break;
      }
      if(!clipped) list.splice(0,1);
    }
    if(list.length===3) triangles.push(list);
    return triangles;
  }
  // A flat sheet of any simple shape.
  function sheet(mesh,points,z,material) {
    for(const [a,b,c] of triangulate(points))
      surface(mesh,[[a[0],a[1],z],[b[0],b[1],z],[c[0],c[1],z],[c[0],c[1],z]],material);
  }
  // A walled edge: faces from z0 up to z1 along a line, looking outward from a
  // shape given in the `upward` order.
  function skirt(mesh,points,z0,z1,material,closed=true) {
    for(let i=0;i<points.length-(closed?0:1);i++) {
      const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
      surface(mesh,[[ax,ay,z0],[bx,by,z0],[bx,by,z1],[ax,ay,z1]],material);
    }
  }
  // A road: a band of the given width along a line, with round joints.
  function ribbon(mesh,points,width,z,material) {
    const half=width/2;
    for(let i=0;i+1<points.length;i++) {
      const [ax,ay]=points[i], [bx,by]=points[i+1], l=Math.hypot(bx-ax,by-ay) || 1;
      const nx=-(by-ay)/l*half, ny=(bx-ax)/l*half;
      surface(mesh,[[ax-nx,ay-ny,z],[bx-nx,by-ny,z],[bx+nx,by+ny,z],[ax+nx,ay+ny,z]],material);
      if(i) for(let k=0;k<8;k++) {
        const a0=k*Math.PI/4, a1=(k+1)*Math.PI/4;
        surface(mesh,[[ax,ay,z-.001],[ax+Math.cos(a0)*half,ay+Math.sin(a0)*half,z-.001],
          [ax+Math.cos(a1)*half,ay+Math.sin(a1)*half,z-.001],[ax,ay,z-.001]],material);
      }
    }
  }
  // Points every `step` along a line, with the direction there.
  function walk(points,step,closed=false) {
    const out=[];
    let carry=0;
    for(let i=0;i<points.length-(closed?0:1);i++) {
      const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length], l=Math.hypot(bx-ax,by-ay);
      if(!l) continue;
      for(let d=carry;d<l;d+=step) out.push({x:ax+(bx-ax)*d/l,y:ay+(by-ay)*d/l,angle:Math.atan2(by-ay,bx-ax)});
      carry=(carry-l)%step; if(carry<0) carry+=step;
    }
    return out;
  }
  // Smooth noise between 0 and 1.
  function soft(x,y,seed=0) {
    const ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy;
    const u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy);
    const a=noise(ix,iy,seed), b=noise(ix+1,iy,seed), c=noise(ix,iy+1,seed), d=noise(ix+1,iy+1,seed);
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
  }

  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glow=color=>({color,texture:"fine",lit:true});

  return {within,surface,box,lathe,area,upward,inside,segmentDistance,lineDistance,ragged,triangulate,
    sheet,skirt,ribbon,walk,soft,mat,glow};
})();
