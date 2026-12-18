"use strict";

// The Resnik-1 flight, from the moment the rocket leaves the pad view to the first orbital pass.
// A small software 3D engine: perspective camera, z-buffered triangles with dithered
// shading, outlines, particles, and a ray-cast planet that wears the game's own map.
// Everything is a pure function of the timeline `t`, so a frame can be held, skipped to or replayed.
const Orbital3D=(()=>{
  const PI=Math.PI, TAU=PI*2, RE=6371000;
  const clamp=(n,a=0,b=1)=>n<a?a:n>b?b:n;
  const ease=n=>{ const t=clamp(n); return t*t*(3-2*t); };
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ramp=(t,a,b)=>ease((t-a)/(b-a));
  const hash=(i,n=0)=>{
    let h=Math.imul(i^0x9e3779b9,0x85ebca6b)^Math.imul(n+1,0xc2b2ae35);
    h^=h>>>13; h=Math.imul(h,0x27d4eb2f); h^=h>>>15;
    return (h>>>0)/4294967296;
  };
  // Vectors are [x,y,z] arrays.
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const len=a=>Math.hypot(a[0],a[1],a[2]);
  const norm=a=>{ const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
  const lin=(B,v)=>[B.x[0]*v[0]+B.y[0]*v[1]+B.z[0]*v[2],B.x[1]*v[0]+B.y[1]*v[1]+B.z[1]*v[2],B.x[2]*v[0]+B.y[2]*v[1]+B.z[2]*v[2]];
  // A basis maps local coordinates to the parent frame (its columns are x, y, z).
  const compose=(P,L)=>({x:lin(P,L.x),y:lin(P,L.y),z:lin(P,L.z)});
  const rotX=a=>({x:[1,0,0],y:[0,Math.cos(a),Math.sin(a)],z:[0,-Math.sin(a),Math.cos(a)]});
  const rotY=a=>({x:[Math.cos(a),0,-Math.sin(a)],y:[0,1,0],z:[Math.sin(a),0,Math.cos(a)]});
  const rotZ=a=>({x:[Math.cos(a),Math.sin(a),0],y:[-Math.sin(a),Math.cos(a),0],z:[0,0,1]});
  const IDENT={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
  // A rotation about the point p (in the parent frame) followed by a drift.
  const pivot=(B,p,drift=[0,0,0])=>add(sub(p,lin(B,p)),drift);

  // ---- materials ----------------------------------------------------------------------------
  const M=(r,g,b,o={})=>({c:[r,g,b],e:o.e||0,back:o.back||null,shine:o.shine||0});
  const mat={
    white:M(238,233,216), cream:M(224,214,188), grey:M(152,164,166), dark:M(62,74,80), black:M(30,36,40),
    clay:M(202,90,54), red:M(208,46,44), amber:M(246,192,84), mint:M(133,234,205),
    gold:M(226,178,78,{shine:1}), goldDeep:M(168,120,46), metal:M(156,172,174,{shine:1}),
    cell1:M(30,76,140,{shine:1}), cell2:M(48,108,170,{shine:1}), cellEdge:M(168,182,176), panelBack:M(156,160,152),
    inner:M(238,150,72), bell:M(44,50,54), glow:M(255,238,196,{e:1}), lamp:M(255,92,70,{e:1}), lampMint:M(150,255,214,{e:1})
  };

  // ---- mesh building ------------------------------------------------------------------------
  const mesh=()=>({p:[],n:[],t:[]});
  function vert(m,p,n) { m.p.push(p[0],p[1],p[2]); m.n.push(n[0],n[1],n[2]); return m.p.length/3-1; }
  function quad(m,a,b,c,d,material,nrm) {
    const n=nrm||norm(cross(sub(b,a),sub(c,a)));
    const i=vert(m,a,n); vert(m,b,n); vert(m,c,n); vert(m,d,n);
    m.t.push(i,i+1,i+2,material,i,i+2,i+3,material);
  }
  function box(m,cx,cy,cz,w,h,d,material) {
    const x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2,z0=cz-d/2,z1=cz+d/2;
    quad(m,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],material,[0,0,1]);
    quad(m,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],material,[0,0,-1]);
    quad(m,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],material,[1,0,0]);
    quad(m,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],material,[-1,0,0]);
    quad(m,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],material,[0,1,0]);
    quad(m,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],material,[0,-1,0]);
  }
  // profile: [[y,r,tag?]...] spun about the Y axis; `at(segment,side)` returns the material.
  function revolve(m,profile,sides,at,a0=0,a1=TAU,ox=0,oz=0) {
    for(let k=0;k<profile.length-1;k++) {
      const [y0,r0]=profile[k], [y1,r1]=profile[k+1];
      const dy=y1-y0, dr=r1-r0, l=Math.hypot(dy,dr)||1, nr=dy/l, ny=-dr/l;
      for(let i=0;i<sides;i++) {
        const t0=a0+(a1-a0)*i/sides, t1=a0+(a1-a0)*(i+1)/sides;
        const c0=Math.cos(t0), s0=Math.sin(t0), c1=Math.cos(t1), s1=Math.sin(t1);
        const base=vert(m,[ox+r0*c0,y0,oz+r0*s0],[nr*c0,ny,nr*s0]);
        vert(m,[ox+r0*c1,y0,oz+r0*s1],[nr*c1,ny,nr*s1]);
        vert(m,[ox+r1*c1,y1,oz+r1*s1],[nr*c1,ny,nr*s1]);
        vert(m,[ox+r1*c0,y1,oz+r1*s0],[nr*c0,ny,nr*s0]);
        const material=at(k,i);
        m.t.push(base,base+1,base+2,material,base,base+2,base+3,material);
      }
    }
  }
  function disc(m,y,r,sides,material,down=false) {
    const n=[0,down?-1:1,0], c=vert(m,[0,y,0],n);
    for(let i=0;i<=sides;i++) { const a=i/sides*TAU; vert(m,[r*Math.cos(a),y,r*Math.sin(a)],n); }
    for(let i=0;i<sides;i++) m.t.push(c,c+1+i,c+2+i,material);
  }
  const one=material=>()=>material;

  // ---- the vehicle --------------------------------------------------------------------------
  let models=null;
  function build() {
    if(models) return models;
    const S=20, core=mesh(), booster=mesh(), upper=mesh(), halfA=mesh(), halfB=mesh(), sat=mesh(), panel=mesh(), dish=mesh();
    const flame=mesh(), nose=mesh();

    // First stage with its interstage ring: y from the engine skirt to the stage-two joint.
    const prof=[[-36.8,2.3],[-36.0,2.3],[-35.2,2.5],[-34.6,2.6],
      [-9,2.6],[-8.6,2.6],[-8.6,2.6],[-6,2.6],[-5.6,2.6],[-2.8,2.6],[-2.6,2.5],
      [-2.6,2.38],[-1.6,2.38],[2,2.38],[2,2.1]];
    const tag=y=>y<-34.6?"dark":y<-9?"white":y<-8.6?"clay":y<-6?"white":y<-5.6?"dark":y<-2.6?"white":"dark";
    revolve(core,prof,S,k=>{
      const y=(prof[k][0]+prof[k+1][0])/2;
      if(y<-35.2) return mat.dark;
      if(y<-34.6) return mat.grey;
      if(y>-2.6) return k%2?mat.dark:mat.grey;
      return mat[tag(y)];
    });
    // Panel lines, the amber ring and the clay stripe read as rings on the tank.
    for(const [y,w,material] of [[-30,.06,mat.cream],[-26,.06,mat.cream],[-22,.06,mat.cream],[-18,.06,mat.cream],[-14,.06,mat.cream],[-11.4,.18,mat.amber]]) {
      revolve(core,[[y-w,2.63],[y+w,2.63]],S,one(material));
    }
    // Croatian chequerboard, five courses of twenty squares.
    for(let row=0;row<5;row++) {
      const y0=-24-row*1.1;
      revolve(core,[[y0-1.1,2.64],[y0,2.64]],S,(k,i)=>(i+row)%2?mat.white:mat.red);
    }
    // Umbilical raceway and four tail fins.
    box(core,0,-18,-2.75,.5,32,.4,mat.metal); box(core,0,-30,-2.82,.52,.4,.46,mat.dark);
    for(let i=0;i<4;i++) {
      const a=i*PI/2+PI/4, c=Math.cos(a), s=Math.sin(a);
      const root=[2.55*c,-35,2.55*s], tip=[4.6*c,-37.3,4.6*s], top=[2.55*c,-27,2.55*s], tipTop=[4.4*c,-35,4.4*s];
      const nrm=norm(cross(sub(tip,root),sub(top,root)));
      quad(core,root,tip,tipTop,top,mat.cream,nrm); quad(core,root,top,tipTop,tip,mat.cream,mul(nrm,-1));
    }
    // Engine bells on the first stage.
    for(const [bx,bz] of [[0,0],[1.15,0],[-1.15,0],[0,1.15],[0,-1.15]]) {
      revolve(core,[[-36.9,.42],[-37.8,.62],[-38.9,.86]],12,one(mat.bell),0,TAU,bx,bz);
      revolve(core,[[-38.9,.86],[-38.9,.2]],12,one(mat.glow),0,TAU,bx,bz);
    }
    // Strap-on booster: nose cone, bands, a bell.
    const bp=[[-32.6,1.0],[-32,1.15],[-30,1.15],[-6,1.15],[-5,1.1],[-3.7,.93],[-2.6,.62],[-1.8,.3],[-1.2,0]];
    revolve(booster,bp,14,k=>k>=4?(k===4?mat.clay:mat.cream):k===0?mat.dark:mat.white);
    revolve(booster,[[-26,1.18],[-25.7,1.18]],14,one(mat.dark));
    revolve(booster,[[-14,1.18],[-13.5,1.18]],14,one(mat.clay));
    revolve(booster,[[-32.8,.34],[-33.7,.52],[-34.7,.74]],12,one(mat.bell));
    revolve(booster,[[-34.7,.74],[-34.7,.18]],12,one(mat.glow));

    // Upper stage: tank, adapter and the vacuum bell.
    const up=[[0,2.1],[.4,2.2],[6,2.2],[6.2,2.25],[6.5,2.25],[6.7,2.2],[12,2.2],[12.2,1.9],[12.4,1.2],[13.6,.9]];
    revolve(upper,up,S,k=>k===2||k===4?mat.clay:k>=7?mat.metal:k===0?mat.dark:mat.white);
    for(let row=0;row<3;row++) revolve(upper,[[8.3+row*.8,2.22],[9.1+row*.8,2.22]],S,(k,i)=>(i+row)%2?mat.white:mat.red);
    revolve(upper,[[-2.6,.46],[-1.5,.85],[-.2,1.3]],14,one(mat.bell));
    revolve(upper,[[-.2,1.3],[-.2,.3]],14,one(mat.glow));

    // Fairing: two clamshell halves with a bronze-foil liner.
    const fp=[[12,2.4],[22.2,2.4],[23.4,2.3],[24.6,2.0],[25.6,1.55],[26.5,1.05],[27.3,.6],[27.9,.2],[28.2,0]];
    revolve(halfA,fp,16,k=>k<2?mat.white:mat.cream,-PI/2,PI/2);
    revolve(halfB,fp,16,k=>k<2?mat.white:mat.cream,PI/2,PI*1.5);
    for(const [half,side] of [[halfA,1],[halfB,-1]]) {
      // Seam flanges and the inner ribs show once the halves open.
      box(half,0,20,side*0.0+0,.1,16.2,.12,mat.metal);
      for(let i=0;i<5;i++) box(half,side*1.0,14+i*2.5,0,2.1,.12,2.3,mat.inner);
      revolve(half,[[12,2.2],[21.5,2.2]],16,one(mat.inner),side>0?-PI/2:PI/2,side>0?PI/2:PI*1.5);
      revolve(half,[[12.5,2.46],[12.9,2.46]],16,one(mat.clay),side>0?-PI/2:PI/2,side>0?PI/2:PI*1.5);
      revolve(half,[[22,2.46],[22.3,2.46]],16,one(mat.dark),side>0?-PI/2:PI/2,side>0?PI/2:PI*1.5);
    }

    // The satellite: gold-foil bus, radiators, star tracker, thruster and the nadir dish mount.
    box(sat,0,0,0,2.4,3.0,2.4,mat.gold);
    box(sat,0,1.46,0,2.5,.12,2.5,mat.goldDeep); box(sat,0,-1.46,0,2.5,.12,2.5,mat.goldDeep);
    for(const z of [-1,1]) {
      box(sat,0,.4,z*1.22,1.7,1.1,.08,mat.white);
      box(sat,0,-.9,z*1.22,1.7,.6,.08,mat.dark);
      for(let i=0;i<4;i++) box(sat,-.62+i*.41,.4,z*1.27,.05,1.0,.03,mat.grey);
    }
    for(const x of [-1,1]) {
      box(sat,x*1.22,.6,0,.08,1.2,1.4,mat.cream);
      box(sat,x*1.3,-.8,.7,.16,.4,.4,mat.metal);
      box(sat,x*1.28,-.2,-.5,.06,.5,.5,mat.black);
    }
    revolve(sat,[[1.52,.28],[2.0,.28],[2.0,.18]],8,one(mat.dark),0,TAU,.6,.6);
    revolve(sat,[[-1.52,.5],[-1.9,.5],[-1.9,.62],[-2.5,.7]],10,one(mat.dark));
    box(sat,.7,1.58,-.7,.26,.1,.26,mat.lampMint);
    box(sat,0,1.8,0,.12,.5,.12,mat.metal); box(sat,0,2.18,0,.34,.14,.34,mat.mint);
    // A solar-array panel hinged at its inner edge (x from 0 to 4): cells in two blues.
    const PW=2.6, PL=4.0, cx=5, cz=4;
    box(panel,PL/2,-.05,0,PL,.06,PW,mat.panelBack);
    for(let i=0;i<cx;i++) for(let j=0;j<cz;j++) {
      const x0=i*PL/cx+.04, x1=(i+1)*PL/cx-.04, z0=-PW/2+j*PW/cz+.04, z1=-PW/2+(j+1)*PW/cz-.04;
      quad(panel,[x0,.0,z1],[x1,.0,z1],[x1,.0,z0],[x0,.0,z0],(i+j)%2?mat.cell1:mat.cell2,[0,1,0]);
    }
    quad(panel,[0,.0,PW/2],[PL,.0,PW/2],[PL,.0,-PW/2],[0,.0,-PW/2],mat.cellEdge,[0,1,0]);
    // Re-add the cell face above the frame so the frame stays a thin border.
    for(let i=0;i<cx;i++) for(let j=0;j<cz;j++) {
      const x0=i*PL/cx+.05, x1=(i+1)*PL/cx-.05, z0=-PW/2+j*PW/cz+.05, z1=-PW/2+(j+1)*PW/cz-.05;
      quad(panel,[x0,.012,z1],[x1,.012,z1],[x1,.012,z0],[x0,.012,z0],(i+j)%2?mat.cell1:mat.cell2,[0,1,0]);
    }
    // Dish on a gimbal arm: a shallow paraboloid facing -Y.
    const dp=[]; for(let i=0;i<=8;i++) { const r=i/8*1.5; dp.push([-.0+r*r*.28,r]); }
    revolve(dish,dp.map(([y,r])=>[y,r]),18,(k)=>k%2?mat.white:mat.cream);
    revolve(dish,[[.0,.12],[-.9,.07]],6,one(mat.dark));
    box(dish,0,-.95,0,.2,.14,.2,mat.mint);
    // Flame body used for the bright core of every plume.
    revolve(flame,[[0,1],[-1,.82],[-3,.55],[-6,.28],[-9,0]],10,(k)=>k<1?mat.glow:k<2?mat.amber:mat.clay);
    revolve(nose,[[0,.5],[-1,.1]],6,one(mat.white));
    models={core,booster,upper,halfA,halfB,sat,panel,dish,flame};
    return models;
  }

  // ---- the planet's face --------------------------------------------------------------------
  let face=null, noiseTex=null;
  function makeNoise() {
    const N=256, f=new Float32Array(N*N), octave=(size,amp,out)=>{
      const g=new Float32Array(size*size); for(let i=0;i<g.length;i++) g[i]=hash(i,size);
      for(let y=0;y<N;y++) for(let x=0;x<N;x++) {
        const u=x/N*size, v=y/N*size, x0=Math.floor(u), y0=Math.floor(v), fx=u-x0, fy=v-y0;
        const a=g[(y0%size)*size+x0%size], b=g[(y0%size)*size+(x0+1)%size], c=g[((y0+1)%size)*size+x0%size], d=g[((y0+1)%size)*size+(x0+1)%size];
        const sx=fx*fx*(3-2*fx), sy=fy*fy*(3-2*fy);
        out[y*N+x]+=amp*(a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy);
      }
    };
    octave(4,.45,f); octave(8,.27,f); octave(16,.17,f); octave(32,.11,f);
    return f;
  }
  const noiseAt=(x,y)=>{
    const xi=Math.floor(x), yi=Math.floor(y), fx=x-xi, fy=y-yi;
    const x0=xi&255, y0=(yi&255)<<8, x1=(xi+1)&255, y1=((yi+1)&255)<<8;
    const a=noiseTex[y0+x0], b=noiseTex[y0+x1], c=noiseTex[y1+x0], d=noiseTex[y1+x1];
    return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;
  };
  const TILE=4;
  const LAND={g:[92,128,78],t:[58,96,62],i:[132,136,84],a:[214,198,150],e:[190,184,164],b:[150,128,92],r:[96,98,102],v:[120,118,110],
    h:[176,112,82],w:[168,150,120],c:[182,170,148],m:[150,140,120],p:[196,184,156],q:[200,190,164],k:[190,178,150],j:[160,140,104]};
  function prepare(area) {
    if(face && face.area===area) return face;
    noiseTex||=makeNoise();
    const w=Math.ceil(area.width/TILE), h=Math.ceil(area.height/TILE);
    const color=new Float32Array(w*h*3), land=new Float32Array(w*h);
    const table=new Float32Array(3*256).fill(-1);
    for(const key of Object.keys(LAND)) { const code=key.charCodeAt(0); table[code*3]=LAND[key][0]; table[code*3+1]=LAND[key][1]; table[code*3+2]=LAND[key][2]; }
    const rows=area.rows;
    for(let y=0;y<h;y++) {
      for(let x=0;x<w;x++) {
        let r=0,g=0,b=0,l=0;
        for(let j=0;j<TILE;j++) {
          const row=rows[Math.min(area.height-1,y*TILE+j)];
          for(let i=0;i<TILE;i++) {
            const c=row.charCodeAt(Math.min(area.width-1,x*TILE+i));
            if(c===126) continue;
            let k=c*3; if(table[k]<0) k=103*3;
            r+=table[k]; g+=table[k+1]; b+=table[k+2]; l++;
          }
        }
        const o=y*w+x;
        land[o]=l/(TILE*TILE);
        if(l) { color[o*3]=r/l; color[o*3+1]=g/l; color[o*3+2]=b/l; }
      }
    }
    // Blur the coastline so the shallows glow turquoise around every island.
    let near=Float32Array.from(land), tmp=new Float32Array(near.length);
    const R=5;
    const box=(src,dst,stride,count,lineStride,lines)=>{
      for(let l=0;l<lines;l++) {
        const base=l*lineStride;
        let sum=0;
        for(let i=-R;i<=R;i++) sum+=src[base+Math.min(count-1,Math.max(0,i))*stride];
        for(let i=0;i<count;i++) {
          dst[base+i*stride]=sum/(R*2+1);
          sum+=src[base+Math.min(count-1,i+R+1)*stride]-src[base+Math.max(0,i-R)*stride];
        }
      }
    };
    for(let pass=0;pass<3;pass++) { box(near,tmp,1,w,w,h); box(tmp,near,w,h,1,w); }
    face={area,w,h,color,land,near};
    return face;
  }
  function sample(f,col,row,out) {
    const x=col/TILE-.5, y=row/TILE-.5;
    let edge=0;
    let cx=x, cy=y;
    if(cx<0 || cy<0 || cx>f.w-1 || cy>f.h-1) {
      edge=Math.max(-cx,-cy,cx-(f.w-1),cy-(f.h-1));
      cx=clamp(cx,0,f.w-1); cy=clamp(cy,0,f.h-1);
    }
    const x0=Math.floor(cx), y0=Math.floor(cy), fx=cx-x0, fy=cy-y0, x1=Math.min(f.w-1,x0+1), y1=Math.min(f.h-1,y0+1);
    const w00=(1-fx)*(1-fy), w10=fx*(1-fy), w01=(1-fx)*fy, w11=fx*fy;
    const i00=y0*f.w+x0, i10=y0*f.w+x1, i01=y1*f.w+x0, i11=y1*f.w+x1;
    const lf=f.land[i00]*w00+f.land[i10]*w10+f.land[i01]*w01+f.land[i11]*w11;
    const nr=f.near[i00]*w00+f.near[i10]*w10+f.near[i01]*w01+f.near[i11]*w11;
    out[3]=lf; out[4]=edge;
    // Land colour is normalised by land coverage (water cells carry none).
    let r=0,g=0,b=0,l0=f.land[i00]*w00, l1=f.land[i10]*w10, l2=f.land[i01]*w01, l3=f.land[i11]*w11;
    const wsum=l0+l1+l2+l3;
    if(wsum>1e-5) {
      const c=f.color;
      r=(c[i00*3]*l0+c[i10*3]*l1+c[i01*3]*l2+c[i11*3]*l3)/wsum;
      g=(c[i00*3+1]*l0+c[i10*3+1]*l1+c[i01*3+1]*l2+c[i11*3+1]*l3)/wsum;
      b=(c[i00*3+2]*l0+c[i10*3+2]*l1+c[i01*3+2]*l2+c[i11*3+2]*l3)/wsum;
    } else { r=92; g=128; b=78; }
    const sea=clamp(nr*2.4);
    const wr=lerp(16,70,sea), wg=lerp(62,170,sea), wb=lerp(112,176,sea);
    out[0]=lerp(wr,r,clamp((lf-.38)*5)); out[1]=lerp(wg,g,clamp((lf-.38)*5)); out[2]=lerp(wb,b,clamp((lf-.38)*5));
  }

  // ---- software renderer --------------------------------------------------------------------
  const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
  const buf={W:0,H:0,img:null,z:null,id:null,sky:null,canvas:null,ctx:null};
  function alloc(W,H) {
    if(buf.W===W && buf.H===H) return buf;
    buf.W=W; buf.H=H; buf.z=new Float32Array(W*H); buf.id=new Uint16Array(W*H); buf.sky=new Uint8Array(W*H);
    if(typeof document!=="undefined") {
      buf.canvas=document.createElement("canvas"); buf.canvas.width=W; buf.canvas.height=H;
      buf.ctx=buf.canvas.getContext("2d",{willReadFrequently:true}); buf.img=buf.ctx.createImageData(W,H);
    } else buf.img={data:new Uint8ClampedArray(W*H*4),width:W,height:H};
    return buf;
  }

  // ---- timeline -----------------------------------------------------------------------------
  const T0=3.3, SB=2.7, SS=4.8, SF=5.7, SC=7.4, SD=8.4;
  const altKm=s=>{
    const f=s=>.06+2.2*Math.pow(Math.max(s,0),2.4);
    return s<SC?f(s):f(SC)+(405-f(SC))*(1-Math.exp(-(s-SC)*1.05));
  };
  const downrange=s=>{ const f=s=>.00018*Math.pow(Math.max(s,0),3); return s<SC?f(s):f(SC)+.03*(s-SC); };
  const pitchOf=s=>1.5*ease((s-.6)/6.6);
  function telemetry(t) {
    const s=Math.max(0,t-T0), alt=altKm(s), speed=.04+7.7*ease(s/SC)*0+(s<SC?7.4*Math.pow(s/SC,1.9):7.6);
    return {alt,speed,clock:t-2.7};
  }
  // The land is shown at a scale that opens out as the camera climbs.
  const tileKm=alt=>.06+.32*ease(alt/260);
  const SUN=[-.25,.42,.87]; // in the flight frame (downrange, up, out of plane)

  function frameVectors(s) {
    const phi=downrange(s), th=pitchOf(s);
    const h=Orbital3D.heading;
    const e3=[0,0,1], hh=[h[0],h[1],0];
    const u=add(mul(hh,Math.sin(phi)),mul(e3,Math.cos(phi))), tg=add(mul(hh,Math.cos(phi)),mul(e3,-Math.sin(phi)));
    const n=cross(hh,e3), axis=add(mul(u,Math.cos(th)),mul(tg,Math.sin(th)));
    return {phi,th,u,tg,n,axis,pos:mul(u,RE+altKm(s)*1000)};
  }

  // camera keyframes around the rocket: azimuth, distance, camera height, aim height
  const RIG=[
    [0,.8,118,-22,-6],[2.4,.55,108,-8,-5],[3.0,.3,112,-2,-8],[4.4,1.1,100,3,-6],[4.9,1.5,96,2,-6],
    [5.7,.75,60,10,10],[7.4,-.25,60,8,11],[8.4,-.6,58,10,13]
  ];
  function rig(s) {
    let k=0; while(k<RIG.length-2 && s>RIG[k+1][0]) k++;
    const a=RIG[k], b=RIG[k+1], w=ease((s-a[0])/(b[0]-a[0]));
    return {az:lerp(a[1],b[1],w),dist:lerp(a[2],b[2],w),cy:lerp(a[3],b[3],w),ty:lerp(a[4],b[4],w)};
  }

  function pose(t,calm) {
    const s=t-T0, F=frameVectors(s), H=Orbital3D.heading;
    const R={x:cross(F.axis,F.n),y:F.axis,z:F.n};
    const alt=altKm(s)*1000;
    const inst=[], parts=[], fx=[];
    const place=(model,B,T,extra={})=>inst.push({model,B,T,...extra});
    const m=build();

    // Stage events as local clocks.
    const dB=s-SB, dS=s-SS, dF=s-SF, dD=s-SD;
    const stack=s<SS;
    // Vehicle bodies (all in the rocket frame, then carried into the world).
    const body=(B,T)=>({B:compose(R,B),T:add(lin(R,T),[0,0,0])});
    const put=(model,B,T,extra)=>{ const c=body(B,T); place(model,c.B,c.T,extra); };

    // First stage and interstage.
    if(dS<2.6) {
      if(dS<=0) put(m.core,IDENT,[0,0,0]);
      else {
        const d=dS, B=compose(rotZ(.18*d+.32*d*d),rotX(.35*d*d)), mid=[0,-18,0];
        put(m.core,B,add(add(mid,lin(B,mul(mid,-1))),[.8*d,-(24*d+30*d*d),.5*d]));
      }
    }
    // Strap-on boosters swing out about their own middles.
    for(const side of [-1,1]) {
      if(dB<2.2) {
        const T0b=[side*3.85,0,0], mid=[side*3.85,-18,0], base=side<0?rotY(PI):IDENT;
        if(dB<=0) put(m.booster,base,T0b);
        else {
          const d=dB, B=compose(rotZ(-side*(.5*d+1.3*d*d)),base);
          put(m.booster,B,add(add(mid,lin(B,sub(T0b,mid))),[side*(9*d+7*d*d),-(16*d*d+7*d),0]));
        }
      }
    }
    // Upper stage, always.
    put(m.upper,IDENT,[0,0,0]);
    // Fairing halves.
    for(const [half,side] of [[m.halfA,1],[m.halfB,-1]]) {
      if(dF<=0) put(half,IDENT,[0,0,0]);
      else if(dF<2.6) {
        const B=rotZ(-side*Math.min(2.4,1.6*dF+1.4*dF*dF));
        const hinge=[side*2.4,12,0];
        put(half,B,pivot(B,hinge,[side*(3*dF+3.5*dF*dF),-(5*dF*dF+3*dF),0]));
      }
    }
    // The satellite: stowed, then released and unfolding.
    const dep=dD<=0?0:dD;
    const release=dD<=0?0:dD, satY=15.2+6.2*release-.18*release*release;
    const tumble=dD<=0?0:.9*Math.exp(-dD*1.3)*Math.sin(dD*3.1)*.6;
    // After release the bus turns its dish to the planet below (the sea is straight down, -u).
    const toNadir=Math.atan2(-dot(F.u,R.x),dot(F.u,R.y));
    const satBasis=compose(rotZ(toNadir*ease((dD-.3)/2.2)+tumble),rotY(.4+dep*.07));
    const satLocalT=[0,satY,0];
    put(m.sat,satBasis,satLocalT);
    // Wings: three panels per side, fan-folded until they open one after another.
    const open=i=>ease((dD-.55-i*.62)/.95);
    for(const side of [-1,1]) {
      let B=compose(satBasis,side<0?rotY(PI):IDENT), P=add(satLocalT,lin(satBasis,[side*1.25,0,0]));
      for(let i=0;i<3;i++) {
        const fold=(1-open(i))*(i===0?1.52:-3.04);
        const Bi=compose(B,rotZ(fold));
        put(m.panel,Bi,P);
        P=add(P,lin(Bi,[4.0,.12,0])); B=Bi;
      }
    }
    // The nadir dish swings out and tracks the sea.
    const dishOut=ease((dD-2.8)/1.3);
    put(m.dish,compose(satBasis,compose(rotX(PI*.5*(1-dishOut)+Math.sin(dD*.9)*.08*dishOut),rotZ(PI))),add(satLocalT,lin(satBasis,[.0,-2.55,.0])));

    // Plumes.
    const plume=(origin,thrust,width,length,seed,dir)=>{
      if(thrust<=.02) return;
      parts.push({kind:"plume",origin,thrust,width,length,seed,dir});
    };
    const nz=(x,y,z)=>add(lin(R,[x,y,z]),[0,0,0]);
    const spread=1+1.1*ease(alt/70000);
    const flick=.88+.12*Math.sin(s*61)+.05*Math.sin(s*97);
    if(s>=0 && s<SS) {
      const thr=ramp(s,-.1,.2)*(dS>-.12?ramp(-dS,-.12,.0)+.0:1);
      for(const [bx,bz] of [[0,0],[1.15,0],[-1.15,0],[0,1.15],[0,-1.15]]) plume(nz(bx,-38.9,bz),thr,.85*spread,54*flick,bx*7+bz*3,R.y);
    }
    if(s<SB) for(const side of [-1,1]) plume(nz(side*3.85,-34.7,0),ramp(-dB,0,.1),.74*spread,36*flick,side+9,R.y);
    if(s>SS+.18 && s<SC+.35) plume(nz(0,-2.6,0),ramp(s,SS+.18,SS+.5)*(1-ramp(s,SC-.1,SC+.35)),1.05*spread,46*flick,77,R.y);
    const sp=add(F.pos,lin(R,satLocalT));
    const scanX=Math.atan2(sp[0],sp[2])*RE, scanY=Math.atan2(sp[1],sp[2])*RE;
    return {s,F,R,alt,inst,parts,fx,sat:{y:satY,B:satBasis,local:satLocalT,dD,dishOut,dep,scanX,scanY},H,calm};
  }

  // ---- camera -------------------------------------------------------------------------------
  function camera(P,t) {
    const {s,R,F}=P, r=rig(s);
    const rocketPos=lin(R,[r.dist*Math.sin(r.az),r.cy,r.dist*Math.cos(r.az)]);
    const rocketAim=lin(R,[0,r.ty,0]);
    let pos=rocketPos, aim=rocketAim, up=norm(add(mul(F.axis,.45),mul(F.u,.55)));
    const w=ease((s-(SD-.2))/1.4);
    if(w>0) {
      const satAt=add(lin(R,P.sat.local),[0,0,0]);
      const az=.55+.34*(s-SD)+(s>12?.12*(s-12):0), dist=lerp(27,33,ease((s-SD)/5))+(s>12.3?3*ease((s-12.3)/2):0);
      const wob=Math.sin(s*.7)*.5;
      const around=add(satAt,add(mul(F.tg,Math.sin(az)*dist),add(mul(F.n,Math.cos(az)*dist),mul(F.u,11+wob+9*ease((s-SD-1)/5)))));
      pos=add(mul(rocketPos,1-w),mul(around,w));
      aim=add(mul(rocketAim,1-w),mul(satAt,w));
      up=norm(add(mul(up,1-w),mul(F.u,w)));
    }
    if(s<3.2 && !P.calm) {
      const k=clamp(1-s/3.2)*.55;
      pos=add(pos,[hash(Math.floor(t*30),1)*k-k/2,hash(Math.floor(t*30),2)*k-k/2,hash(Math.floor(t*30),3)*k-k/2]);
    }
    const f=norm(sub(aim,pos)), rr=norm(cross(f,up)), uu=cross(rr,f);
    return {pos,f,r:rr,u:uu,fov:.74};
  }

  // ---- rendering ----------------------------------------------------------------------------
  function render(W,H,t,area,calm=false) {
    alloc(W,H);
    const P=pose(t,calm), cam=camera(P,t), F=P.F, f=prepare(area);
    const data=buf.img.data, zb=buf.z, idb=buf.id, sky=buf.sky;
    zb.fill(0); idb.fill(0); sky.fill(0);
    const focal=H/2/Math.tan(cam.fov/2);
    // Sun and fills in the world frame.
    const sun=norm(add(add(mul(F.tg,SUN[0]),mul(F.u,SUN[1])),mul(F.n,SUN[2])));
    const down=mul(F.u,-1);
    const camAlt=(len(add(P.F.pos,cam.pos))-RE);
    background(P,cam,f,sun,focal,W,H,camAlt,t);
    // Geometry.
    const ctx={cam,sun,down,focal,W,H,data,zb,idb,sky};
    let id=1;
    for(const inst of P.inst) { drawInstance(ctx,inst,id++); }
    outline(ctx);
    particles(ctx,P,t);
    flare(ctx,sun,cam);
    return {img:buf.img,pose:P,cam};
  }

  function background(P,cam,f,sun,focal,W,H,camAlt,t) {
    const data=buf.img.data, sky=buf.sky, F=P.F, tile=tileKm(camAlt/1000)*1000;
    const oc=add(F.pos,cam.pos); // camera relative to the planet's centre
    const ocLen=len(oc), up=mul(oc,1/ocLen);
    const rho=Math.exp(-Math.max(0,camAlt)/8000), dense=clamp(rho*1.25);
    const e1=[1,0,0], e2=[0,1,0], e3=[0,0,1];
    const h=Orbital3D.heading;
    const padCol=Orbital3D.pad.col, padRow=Orbital3D.pad.row;
    const RC=RE+8500, cloudShift=t*55;
    const sunX=sun[0], sunY=sun[1], sunZ=sun[2];
    const out=[0,0,0,0,0];
    const rotate=t*.0;
    const scanning=P.sat.dD>3.2;
    const scanK=scanning?clamp((P.sat.dD-3.2)/3):0;
    // The planet is solved on a half-resolution grid and blended back up under the dither.
    const ST=3, cw=Math.ceil(W/ST)+1, ch=Math.ceil(H/ST)+1;
    if(!buf.cr || buf.cr.length<cw*ch) { buf.cr=new Float32Array(cw*ch); buf.cg=new Float32Array(cw*ch); buf.cb=new Float32Array(cw*ch); buf.cs=new Uint8Array(cw*ch); }
    if(!buf.ch || buf.ch.length<cw*ch) buf.ch=new Uint8Array(cw*ch);
    const CR=buf.cr, CG=buf.cg, CB=buf.cb, CS=buf.cs, CH=buf.ch;
    let PR=0,PG=0,PB=0,SK=0,HIT=0;
    const shade=(x,y)=>{
        SK=0;
        const dy=-(y+.5-H/2)/focal;
        const dx=(x+.5-W/2)/focal;
        let dX=cam.f[0]+cam.r[0]*dx+cam.u[0]*dy, dY=cam.f[1]+cam.r[1]*dx+cam.u[1]*dy, dZ=cam.f[2]+cam.r[2]*dx+cam.u[2]*dy;
        const il=1/Math.sqrt(dX*dX+dY*dY+dZ*dZ); dX*=il; dY*=il; dZ*=il;
        const b=oc[0]*dX+oc[1]*dY+oc[2]*dZ;
        const disc=b*b-(ocLen*ocLen-RE*RE);
        let r,g,bl, groundHit=false;
        let tg=-1;
        if(disc>0) { const sq=Math.sqrt(disc); if(-b-sq>0) { tg=-b-sq; groundHit=true; } }
        let cloud=0, cloudLit=1, tc=-1, cex=0, cey=0, cloudDone=false;
        if(groundHit) {
          const Px=oc[0]+dX*tg, Py=oc[1]+dY*tg, Pz=oc[2]+dZ*tg;
          const nx=Px/RE, ny=Py/RE, nz=Pz/RE;
          // Map coordinates of the point, relative to the launch site.
          const ex=Math.atan2(Px,Pz)*RE, ey=Math.atan2(Py,Pz)*RE;
          const col=padCol+ex/tile, row=padRow-ey/tile;
          const cosv=-(dX*nx+dY*ny+dZ*nz), slant=8500/Math.max(.08,cosv);
          cex=ex-dX*slant; cey=ey-dY*slant; tc=tg-slant;
          if(tc>0) cloudDone=true;
          sample(f,col,row,out);
          let cr=out[0], cg=out[1], cb=out[2];
          const wet=out[3]<.4;
          const detail=noiseAt(col*3.1,row*3.1)-.5;
          const lam=clamp(nx*sunX+ny*sunY+nz*sunZ);
          let shade=.14+1.0*lam;
          if(wet) {
            shade*=.95+detail*.16;
            const rx=dX-2*(dX*nx+dY*ny+dZ*nz)*nx, ry=dY-2*(dX*nx+dY*ny+dZ*nz)*ny, rz=dZ-2*(dX*nx+dY*ny+dZ*nz)*nz;
            const gl=clamp(rx*sunX+ry*sunY+rz*sunZ+.0);
            let sparkle=0; if(gl>.9) { const g2=gl*gl, g4=g2*g2, g8=g4*g4, g16=g8*g8, g32=g16*g16; sparkle=(detail>0?g32*g32*g32:g32*g16)*1.4+g8*g4*.12; }
            cr+=255*sparkle*lam; cg+=240*sparkle*lam; cb+=210*sparkle*lam;
          } else shade*=.9+detail*.34;
          // Scan rings from the orbital survey.
          if(scanning) {
            const sx=P.sat.scanX, sy=P.sat.scanY;
            const dist=Math.hypot(ex-sx,ey-sy)/1000;
            const ph=(P.sat.dD*.5)%1;
            const rr=[(ph)*70,((ph+.5)%1)*70];
            for(const R0 of rr) { const dd=Math.abs(dist-R0); if(dd<2.4) { const k=(1-dd/2.4)*scanK*(1-R0/70); cr+=110*k; cg+=255*k; cb+=200*k; } }
            if(dist<30) { const k=(1-dist/30)*.28*scanK; cr+=40*k; cg+=170*k; cb+=140*k; }
          }
          const fr=1-clamp(-(dX*nx+dY*ny+dZ*nz)), fres=fr*fr*fr;
          const path=1-Math.exp(-tg/ (30000+9000/Math.max(.05,rho)));
          const haze=clamp(path*rho*1.6+fres*.55);
          r=cr*shade; g=cg*shade; bl=cb*shade;
          r=lerp(r,128+110*lam,haze*.55*(.35+lam*.65)); g=lerp(g,180+60*lam,haze*.62*(.35+lam*.65)); bl=lerp(bl,236,haze*.7*(.4+lam*.6));
          if(fres>.2) { const k=(fres-.2)*.6*(lam+.15); r+=40*k; g+=90*k; bl+=190*k; }
        } else {
          // Sky and the thin blue limb.
          const el=dX*up[0]+dY*up[1]+dZ*up[2];
          const near=(b<0?Math.sqrt(Math.max(0,ocLen*ocLen-b*b)):ocLen)-RE;
          const lamb=clamp(dX*sunX+dY*sunY+dZ*sunZ);
          let skyR=0,skyG=0,skyB=0;
          if(dense>.01) {
            const zen=clamp(el*1.5+.1);
            const e=Math.sqrt(zen);
            skyR=lerp(176,38,e)*dense; skyG=lerp(212,86,e)*dense; skyB=lerp(236,168,e)*dense;
            const l2=lamb*lamb, l4=l2*l2, sg=l4*l4*l2*dense*80;
            skyR+=sg; skyG+=sg*.9; skyB+=sg*.7;
          }
          let limb=0;
          if(b<0 && near<200000) limb=Math.exp(-Math.max(0,near)/17000)*(1-dense);
          const lit=.25+.75*clamp(lamb*1.3+.2);
          r=skyR+limb*70*lit; g=skyG+limb*140*lit; bl=skyB+limb*255*lit;
          SK=1;
          {
            const cc=ocLen*ocLen-RC*RC, dc=b*b-cc;
            if(dc>0) { const sq=Math.sqrt(dc), t0=-b-sq, t1=-b+sq; tc=t0>0?t0:(t1>0?t1:-1); }
            if(tc>0) { const Px=oc[0]+dX*tc, Py=oc[1]+dY*tc, Pz=oc[2]+dZ*tc; cex=Math.atan2(Px,Pz)*RE; cey=Math.atan2(Py,Pz)*RE; cloudDone=true; }
          }
          const nightFade=clamp(1-dense*1.4);
          if(nightFade>0) {
            const l2=lamb*lamb, sunGlow=l2*l2*l2*.16*nightFade;
            r+=sunGlow*255; g+=sunGlow*235; bl+=sunGlow*205;
          }
          r+=3; g+=5; bl+=14;
        }
        if(cloudDone) {
          const cu=cex/9000+cloudShift/9000, cv=cey/9000;
          let n=noiseAt(cu*26,cv*26)*1.35;
          n=(n-.95)*2.1;
          cloud=n<0?0:n>1?.9:n*.9;
          if(cloud>.01) {
            const under=ocLen<RC;
            cloudLit=under?.78:.5+.5*clamp(sunZ*.8+sunY*.4+.4);
            const k=cloud*(under?.82:.95);
            const base=under?196:252;
            r=lerp(r,base*cloudLit,k); g=lerp(g,(base+4)*cloudLit,k); bl=lerp(bl,(base+10)*cloudLit,k);
            SK=0;
          }
        }
        PR=r; PG=g; PB=bl; HIT=(groundHit?1:0)+(cloudDone?2:0)+(SK?4:0);
    };
    for(let y=0;y<ch*ST;y+=ST) {
      for(let x=0;x<cw*ST;x+=ST) {
        const ci=(y/ST)*cw+(x/ST);
        shade(x,y);
        CR[ci]=PR; CG[ci]=PG; CB[ci]=PB; CS[ci]=SK; CH[ci]=HIT;
      }
    }
    // Blend the coarse grid up: first along each coarse row, then between rows.
    if(!buf.hr || buf.hr.length<W*6) buf.hr=new Float32Array(W*6);
    const HR=buf.hr;
    const spanRow=(cj,slot)=>{
      const base=slot*W*3;
      for(let x=0;x<W;x++) {
        const u=x/ST, u0=u|0, fu=u-u0, i0=cj*cw+u0;
        HR[base+x*3]=CR[i0]+(CR[i0+1]-CR[i0])*fu; HR[base+x*3+1]=CG[i0]+(CG[i0+1]-CG[i0])*fu; HR[base+x*3+2]=CB[i0]+(CB[i0+1]-CB[i0])*fu;
      }
    };
    let have=-1;
    for(let y=0;y<H;y++) {
      const v=y/ST, v0=v|0, fv=v-v0;
      if(v0!==have) { if(v0===have+1 && have>=0) { HR.copyWithin(0,W*3,W*6); spanRow(v0+1,1); } else { spanRow(v0,0); spanRow(v0+1,1); } have=v0; }
      const rowSky=(Math.round(v))*cw, bay=(y&3)*4;
      for(let x=0;x<W;x++) {
        const i=x*3, dith=(BAYER[bay+(x&3)]-.5)*7, o=(y*W+x)*4;
        let r=HR[i]+(HR[W*3+i]-HR[i])*fv+dith, g=HR[i+1]+(HR[W*3+i+1]-HR[i+1])*fv+dith, b=HR[i+2]+(HR[W*3+i+2]-HR[i+2])*fv+dith;
        // Where the planet's edge crosses this cell, solve the pixel itself.
        const c0=v0*cw+((x/ST)|0);
        if(CH[c0]!==CH[c0+1] || CH[c0]!==CH[c0+cw] || CH[c0]!==CH[c0+cw+1]) { shade(x,y); r=PR+dith; g=PG+dith; b=PB+dith; sky[y*W+x]=SK; data[o]=((r/6+.5)|0)*6; data[o+1]=((g/6+.5)|0)*6; data[o+2]=((b/6+.5)|0)*6; data[o+3]=255; continue; }
        data[o]=((r/6+.5)|0)*6; data[o+1]=((g/6+.5)|0)*6; data[o+2]=((b/6+.5)|0)*6; data[o+3]=255;
        sky[y*W+x]=CS[rowSky+((x/ST+.5)|0)];
      }
    }
    // Stars on the dark sky.
    const starFade=clamp(1-dense*1.5);
    if(starFade>0) {
      for(let i=0;i<260;i++) {
        const a=hash(i,3)*TAU, z=hash(i,4)*2-1, rad=Math.sqrt(1-z*z);
        const v=[rad*Math.cos(a),z,rad*Math.sin(a)];
        const cx=dot(v,cam.f); if(cx<=.02) continue;
        const sx=Math.round(W/2+dot(v,cam.r)/cx*focal), sy=Math.round(H/2-dot(v,cam.u)/cx*focal);
        if(sx<0||sy<0||sx>=W||sy>=H||!sky[sy*W+sx]) continue;
        const o=(sy*W+sx)*4, br=(.35+hash(i,5)*.65)*starFade;
        const tint=hash(i,6);
        data[o]=Math.min(255,data[o]+br*(tint<.2?255:215)); data[o+1]=Math.min(255,data[o+1]+br*220); data[o+2]=Math.min(255,data[o+2]+br*(tint>.8?190:255));
        if(i%23===0 && sx>0 && sx<W-1) { data[o-4]+=br*70; data[o+4]+=br*70; }
      }
    }
  }

  let scratch=null;
  function drawInstance(ctx,inst,id) {
    const {cam,sun,down,focal,W,H}=ctx;
    const mdl=inst.model, B=inst.B, T=inst.T, count=mdl.p.length/3;
    if(!scratch || scratch.n<count) {
      const n=Math.max(count,2048);
      scratch={n,cx:new Float64Array(n),cy:new Float64Array(n),cz:new Float64Array(n),la:new Float64Array(n),lb:new Float64Array(n),
        sx:new Float64Array(n),sy:new Float64Array(n),iz:new Float64Array(n),wx:new Float64Array(n),wy:new Float64Array(n),wz:new Float64Array(n)};
    }
    const {cx,cy,cz,la,lb,sx,sy,iz,wx,wy,wz}=scratch;
    const rel0=sub(T,cam.pos), r=cam.r, u=cam.u, f=cam.f, ss=ctx.sun, dn=ctx.down;
    const near=.5;
    for(let i=0;i<count;i++) {
      const vx=mdl.p[i*3], vy=mdl.p[i*3+1], vz=mdl.p[i*3+2];
      const X=B.x[0]*vx+B.y[0]*vy+B.z[0]*vz+rel0[0], Y=B.x[1]*vx+B.y[1]*vy+B.z[1]*vz+rel0[1], Z=B.x[2]*vx+B.y[2]*vy+B.z[2]*vz+rel0[2];
      wx[i]=X; wy[i]=Y; wz[i]=Z;
      const a=X*r[0]+Y*r[1]+Z*r[2], b=X*u[0]+Y*u[1]+Z*u[2], c=X*f[0]+Y*f[1]+Z*f[2];
      cx[i]=a; cy[i]=b; cz[i]=c;
      if(c>=near) { sx[i]=W/2+a/c*focal; sy[i]=H/2-b/c*focal; iz[i]=1/c; }
      const nx=mdl.n[i*3], ny=mdl.n[i*3+1], nz=mdl.n[i*3+2];
      const NX=B.x[0]*nx+B.y[0]*ny+B.z[0]*nz, NY=B.x[1]*nx+B.y[1]*ny+B.z[1]*nz, NZ=B.x[2]*nx+B.y[2]*ny+B.z[2]*nz;
      const d=NX*ss[0]+NY*ss[1]+NZ*ss[2], fl=NX*dn[0]+NY*dn[1]+NZ*dn[2];
      la[i]=.16+.96*Math.max(0,d)+.24*Math.max(0,fl);
      lb[i]=.16+.96*Math.max(0,-d)+.24*Math.max(0,-fl);
      // Facing the camera? (normal against the line of sight)
      const facing=NX*X+NY*Y+NZ*Z;
      cx[i]=a; cy[i]=b; cz[i]=c;
      wx[i]=facing; // reuse: sign of facing for this vertex
    }
    for(let k=0;k<mdl.t.length;k+=4) {
      const ia=mdl.t[k], ib=mdl.t[k+1], ic=mdl.t[k+2], material=mdl.t[k+3];
      if(cz[ia]<=0 && cz[ib]<=0 && cz[ic]<=0) continue;
      const back=(wx[ia]+wx[ib]+wx[ic])>0;
      const L=back?lb:la, m=back && material.back?material.back:material;
      if(cz[ia]>=near && cz[ib]>=near && cz[ic]>=near) {
        if(Math.max(sx[ia],sx[ib],sx[ic])<0 || Math.min(sx[ia],sx[ib],sx[ic])>=W || Math.max(sy[ia],sy[ib],sy[ic])<0 || Math.min(sy[ia],sy[ib],sy[ic])>=H) continue;
        fill(ctx,sx[ia],sy[ia],iz[ia],L[ia],sx[ib],sy[ib],iz[ib],L[ib],sx[ic],sy[ic],iz[ic],L[ic],m,id);
        continue;
      }
      // Slow path: clip against the near plane.
      const idx=[ia,ib,ic], poly=[];
      for(let i=0;i<3;i++) {
        const p=idx[i], q=idx[(i+1)%3], pin=cz[p]>=near, qin=cz[q]>=near;
        if(pin) poly.push([cx[p],cy[p],cz[p],L[p]]);
        if(pin!==qin) { const w=(near-cz[p])/(cz[q]-cz[p]); poly.push([lerp(cx[p],cx[q],w),lerp(cy[p],cy[q],w),near,lerp(L[p],L[q],w)]); }
      }
      if(poly.length<3) continue;
      const pr=poly.map(p=>[W/2+p[0]/p[2]*focal,H/2-p[1]/p[2]*focal,1/p[2],p[3]]);
      for(let i=1;i<pr.length-1;i++) fill(ctx,pr[0][0],pr[0][1],pr[0][2],pr[0][3],pr[i][0],pr[i][1],pr[i][2],pr[i][3],pr[i+1][0],pr[i+1][1],pr[i+1][2],pr[i+1][3],m,id);
    }
  }

  function fill(ctx,ax,ay,az,al,bx,by,bz,bl,cx,cy,cz,cl,material,id) {
    const {W,H,data,zb,idb}=ctx;
    const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))), maxX=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)));
    const minY=Math.max(0,Math.floor(Math.min(ay,by,cy))), maxY=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
    if(minX>maxX || minY>maxY) return;
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(Math.abs(det)<1e-9) return;
    const id1=1/det;
    // Barycentric weights are linear in x and y: w1 = p1*x + q1*y + r1.
    const p1=(cy-ay)*id1, q1=-(cx-ax)*id1, r1=-(ax*(cy-ay)-ay*(cx-ax))*id1;
    const p2=-(by-ay)*id1, q2=(bx-ax)*id1, r2=(-(bx-ax)*ay+(by-ay)*ax)*id1;
    const base=material.c, em=material.e, shine=material.shine;
    const sr=base[0]*.34, sg=base[1]*.42, sb=base[2]*.62;
    const dr=Math.min(255,base[0]*1.12)-sr, dg=Math.min(255,base[1]*1.04)-sg, db=Math.min(255,base[2]*.9)-sb;
    for(let y=minY;y<=maxY;y++) {
      const py=y+.5, bay=(y&3)*4;
      let w1=p1*(minX+.5)+q1*py+r1, w2=p2*(minX+.5)+q2*py+r2;
      for(let x=minX;x<=maxX;x++,w1+=p1,w2+=p2) {
        const w0=1-w1-w2;
        if(w0<-.0005||w1<-.0005||w2<-.0005) continue;
        const idx=y*W+x, izv=az*w0+bz*w1+cz*w2;
        if(izv<=zb[idx]) continue;
        zb[idx]=izv; idb[idx]=id;
        const light=al*w0+bl*w1+cl*w2;
        const L=light/1.12, k0=L<0?0:L>1?1:L;
        let q=Math.floor(k0*5+BAYER[bay+(x&3)])/5; if(q>1) q=1;
        const o=idx*4;
        let r=sr+dr*q, g=sg+dg*q, b=sb+db*q;
        if(shine && k0>.8) { r+=40; g+=36; b+=24; }
        if(em) { r=lerp(r,base[0],em); g=lerp(g,base[1],em); b=lerp(b,base[2],em); }
        data[o]=r; data[o+1]=g; data[o+2]=b; data[o+3]=255;
      }
    }
  }

  function outline(ctx) {
    const {W,H,data,idb}=ctx;
    const ink=[20,30,44];
    const mark=new Uint8Array(W*H);
    for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
      const i=y*W+x, a=idb[i];
      if(!a) continue;
      if(x>0 && !idb[i-1] || x<W-1 && !idb[i+1] || y>0 && !idb[i-W] || y<H-1 && !idb[i+W]) mark[i]=1;
    }
    for(let i=0;i<mark.length;i++) if(mark[i]) {
      const o=i*4; data[o]=data[o]*.35+ink[0]*.65; data[o+1]=data[o+1]*.35+ink[1]*.65; data[o+2]=data[o+2]*.35+ink[2]*.65;
    }
  }

  // Soft dithered sprites: smoke, flame and sparks.
  function sprite(ctx,x,y,rad,color,alpha,addBlend,depth,seed) {
    const {W,H,data,zb}=ctx;
    const r=Math.min(70,Math.max(.8,rad)), stp=r>9?2:1;
    const x0=Math.max(0,Math.floor(x-r)), x1=Math.min(W-1,Math.ceil(x+r)), y0=Math.max(0,Math.floor(y-r)), y1=Math.min(H-1,Math.ceil(y+r));
    const k=addBlend?.42:.8, inv=1/(r*r);
    for(let py=y0;py<=y1;py+=stp) for(let px=x0;px<=x1;px+=stp) {
      const dx=px+.5-x, dy=py+.5-y, d=(dx*dx+dy*dy)*inv;
      if(d>1) continue;
      const idx=py*W+px;
      if(depth<zb[idx]) continue;
      const a=(1-d)*alpha;
      if(a<=BAYER[((py+seed)&3)*4+((px+seed*3)&3)]*.92) continue;
      for(let j=0;j<stp && py+j<H;j++) for(let i=0;i<stp && px+i<W;i++) {
        const o=((py+j)*W+px+i)*4;
        if(addBlend) { data[o]=Math.min(255,data[o]+color[0]*k); data[o+1]=Math.min(255,data[o+1]+color[1]*k); data[o+2]=Math.min(255,data[o+2]+color[2]*k); }
        else { data[o]=data[o]+(color[0]-data[o])*k; data[o+1]=data[o+1]+(color[1]-data[o+1])*k; data[o+2]=data[o+2]+(color[2]-data[o+2])*k; }
      }
    }
  }
  function beamTriangle(ctx,ax,ay,bx,by,cx,cy,alpha) {
    const {W,H,data}=ctx;
    const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))), maxX=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)));
    const minY=Math.max(0,Math.floor(Math.min(ay,by,cy))), maxY=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(Math.abs(det)<1e-6) return;
    for(let y=minY;y<=maxY;y++) for(let x=minX;x<=maxX;x++) {
      const px=x+.5, py=y+.5;
      const w1=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))/det, w2=((bx-ax)*(py-ay)-(by-ay)*(px-ax))/det, w0=1-w1-w2;
      if(w0<0||w1<0||w2<0) continue;
      const edge=Math.min(w1,w2)<.04?2.2:1;
      const a=alpha*(.35+.65*(w1+w2))*edge;
      if(a<=BAYER[(y&3)*4+(x&3)]) continue;
      const o=(y*W+x)*4;
      data[o]=Math.min(255,data[o]+60); data[o+1]=Math.min(255,data[o+1]+150); data[o+2]=Math.min(255,data[o+2]+118);
    }
  }
  function particles(ctx,P,t) {
    const {cam,focal,W,H}=ctx, list=[];
    const push=(pos,size,color,alpha,add,seed)=>{
      const rel=sub(pos,cam.pos), z=dot(rel,cam.f);
      if(z<1) return;
      list.push({x:W/2+dot(rel,cam.r)/z*focal,y:H/2-dot(rel,cam.u)/z*focal,rad:size/z*focal,color,alpha,add,z,seed});
    };
    const s=P.s, F=P.F;
    // Flame, smoke and sparks follow the engines.
    for(const pl of P.parts) {
      if(pl.kind!=="plume") continue;
      const N=60, dir=mul(pl.dir,-1);
      for(let i=0;i<N;i++) {
        const k=(hash(i,pl.seed|0)+s*3.6)%1, lateral=hash(i,pl.seed*3+1)-.5, lat2=hash(i,pl.seed*5+2)-.5;
        const head=add(pl.origin,mul(dir,k*pl.length*pl.thrust));
        const side=P.R.z, side2=cross(dir,side);
        const wide=pl.width*(.9+k*5.5);
        const pos=add(head,add(mul(side,lateral*wide),mul(side2,lat2*wide)));
        const c=k<.06?[255,244,214]:k<.3?[255,190,86]:k<.62?[238,118,44]:[170,76,52];
        push(pos,(.8+k*3.0)*pl.width*pl.thrust*1.4,c,(1-k)*.92,true,i);
      }
      // Hot core.
      for(let i=0;i<8;i++) {
        const k=i/8, pos=add(pl.origin,mul(dir,k*pl.length*.3*pl.thrust));
        push(pos,(1.4-k*.9)*pl.width*1.1,[255,246,222],.9,true,i+40);
      }
    }
    // Smoke column left behind in the thick air.
    const thick=1-ease(P.alt/90000);
    if(thick>.02 && s>.3 && s<SS+1) {
      for(let j=0;j<46;j++) {
        const age=j*.05, sj=s-age;
        if(sj<0) break;
        const Fj=frameVectors(sj);
        const at=sub(Fj.pos,F.pos);
        const down=sub(at,mul(F.axis,0));
        const spread=1+age*9;
        const pos=add(add(down,mul(Fj.axis,-30)),[(hash(j,1)-.5)*spread*1.4,(hash(j,2)-.5)*spread*1.4,(hash(j,3)-.5)*spread*1.4]);
        push(pos,(2.4+age*14),[218,222,222],(1-j/46)*.5*thick,false,j);
      }
    }
    // Max-Q vapour collar.
    if(s>1.5 && s<2.7) {
      const k=ramp(s,1.5,1.9)*(1-ramp(s,2.2,2.7));
      for(let i=0;i<22;i++) {
        const a=i/22*TAU+s*.3, ring=add(add(mul(P.R.x,Math.cos(a)*(3.2+k*.8)),mul(P.R.z,Math.sin(a)*(3.2+k*.8))),mul(P.R.y,20-4*hash(i,8)));
        push(ring,1.6+hash(i,9)*1.2,[240,246,250],k*.85,false,i);
      }
    }
    // Separation flashes and sparks.
    const flash=(at,start,span,size)=>{
      const d=s-start; if(d<0||d>span) return;
      const k=d/span;
      for(let i=0;i<24;i++) {
        const a=hash(i,31)*TAU, b=hash(i,32)*PI, sp=(.8+hash(i,33))*size*k;
        const pos=add(at,[Math.cos(a)*Math.sin(b)*sp,Math.cos(b)*sp,Math.sin(a)*Math.sin(b)*sp]);
        push(pos,(1-k)*size*.12+.2,i%3?[255,214,138]:[255,250,226],(1-k)*1.1,true,i);
      }
    };
    flash(lin(P.R,[0,0,0]),SS,.45,9); flash(lin(P.R,[3.85,-6,0]),SB,.35,5); flash(lin(P.R,[-3.85,-6,0]),SB,.35,5);
    flash(lin(P.R,[0,13,0]),SF,.35,6);
    // The satellite sheds a puff when the springs let go; thrusters pulse as the panels lock.
    if(P.sat.dD>0 && P.sat.dD<.5) flash(lin(P.R,P.sat.local),SD,.5,3.5);
    // The scan beam: a dithered fan from the dish to a ring on the sea, with motes racing down it.
    if(P.sat.dD>3.2) {
      const origin=add(lin(P.R,P.sat.local),lin(P.sat.B,[0,-3.2,0]));
      const kk=clamp((P.sat.dD-3.2)/1.2), reach=Math.max(60000,P.alt*.97), spreadR=reach*.1;
      const ground=add(origin,mul(F.u,-reach));
      const ring=[];
      for(let i=0;i<14;i++) {
        const a=i/14*TAU, q=add(ground,add(mul(F.tg,Math.cos(a)*spreadR),mul(F.n,Math.sin(a)*spreadR)));
        const rel=sub(q,cam.pos), z=dot(rel,cam.f);
        ring.push(z>1?[W/2+dot(rel,cam.r)/z*focal,H/2-dot(rel,cam.u)/z*focal]:null);
      }
      const rel0=sub(origin,cam.pos), z0=dot(rel0,cam.f);
      if(z0>1) {
        const ox=W/2+dot(rel0,cam.r)/z0*focal, oy=H/2-dot(rel0,cam.u)/z0*focal;
        for(let i=0;i<14;i++) {
          const p1=ring[i], p2=ring[(i+1)%14];
          if(!p1||!p2) continue;
          beamTriangle(ctx,ox,oy,p1[0],p1[1],p2[0],p2[1],kk*.2);
        }
      }
      for(let i=0;i<60;i++) {
        const along=(hash(i,42)+s*1.1)%1, a=hash(i,40)*TAU, r=Math.sqrt(hash(i,41));
        const dist=lerp(3,reach,along);
        const pos=add(origin,add(mul(F.u,-dist),add(mul(F.tg,Math.cos(a)*r*spreadR*along),mul(F.n,Math.sin(a)*r*spreadR*along))));
        push(pos,Math.max(.3,dist*.0028),[170,255,222],kk*(1-along*.55),true,i);
      }
    }
    list.sort((p,q)=>q.z-p.z);
    for(const p of list) sprite(ctx,p.x,p.y,p.rad,p.color,p.alpha,p.add,1/p.z,p.seed);
  }

  function flare(ctx,sun,cam) {
    const {W,H,focal,sky,data}=ctx;
    const z=dot(sun,cam.f);
    if(z<=.05) return;
    const sx=W/2+dot(sun,cam.r)/z*focal, sy=H/2-dot(sun,cam.u)/z*focal;
    const vis=(sx>=0&&sx<W&&sy>=0&&sy<H)?sky[Math.floor(sy)*W+Math.floor(sx)]:0;
    const power=vis?1:.0;
    if(!power) return;
    const spots=[[0,26,.8],[0,7,1],[.35,5,.35],[.62,9,.22],[1.4,12,.18],[1.9,4,.3]];
    for(const [pos,size,a] of spots) {
      const x=lerp(sx,W-sx,pos*.5), y=lerp(sy,H-sy,pos*.5);
      sprite(ctx,x,y,size,pos?[190,220,255]:[255,240,210],a,true,2,3);
    }
  }

  // ---- public -------------------------------------------------------------------------------
  const config={heading:[-.78,-.64],pad:{col:0,row:0}};
  function setup(area,point) {
    const l=Math.hypot(config.heading[0],config.heading[1]);
    Orbital3D.heading=[config.heading[0]/l,config.heading[1]/l];
    Orbital3D.pad={col:point.x-area.west,row:point.y-area.north};
    prepare(area); build();
  }
  function paint(g,width,height,t,area,point,calm=false) {
    if(!face || face.area!==area || !Orbital3D.pad.col) setup(area,point);
    const H=Math.min(228,Math.max(150,Math.round(height/3.4))), W=Math.round(H*width/height);
    const {img}=render(W,H,t,area,calm);
    buf.ctx.putImageData(img,0,0);
    g.save(); g.imageSmoothingEnabled=false; g.drawImage(buf.canvas,0,0,width,height); g.restore();
  }
  const api={paint,render,setup,telemetry,pad:{col:0,row:0},heading:[-.78,-.64],T0,events:{boosters:T0+SB,stage:T0+SS,fairing:T0+SF,cutoff:T0+SC,deploy:T0+SD}};
  Object.defineProperty(api,"ready",{get:()=>Boolean(face)});
  return api;
})();
if(typeof module!=="undefined") module.exports=Orbital3D;
