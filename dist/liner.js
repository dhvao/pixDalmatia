"use strict";

// MS Jadranska Zvijezda, the big liner anchored in open sea south-east of the
// harbour. She never moves. One deck plan drives the art, the walking grid and
// the boats' collision. game.js supplies the renderer through `create(kit)`.
//
// Local coordinates: u runs from the stern (0) to the bow (LENGTH), v from the
// north side (0) to the south side (BEAM), which faces the camera. She has
// three open decks joined by stairs: the stern terrace, the pool deck on top
// and the foredeck. The doors in DOORS are where rooms can be opened up later.
const Liner=(()=>{
  const NAME="MS Jadranska Zvijezda";
  const X=100, Y=126, LENGTH=100, BEAM=20, MID=50;
  const HULL=5, TERRACE=10.5, TOP=13.5;
  const HITS=4, SINK=24;
  // Where a boat lies to board, and where the lift comes out on the pool deck.
  const pontoon={x:X+41,y:Y+BEAM+2.5};
  const gangway={x:X+42.5,y:Y+16.5};

  // ---- the plan -------------------------------------------------------------
  const halfWidth=u=>{
    if(u<10) return 7+3*Math.sin(u/10*Math.PI/2);
    if(u>72) return Math.max(.25,10*Math.pow(Math.max(0,1-((u-72)/(LENGTH-72))**2),.85));
    return 10;
  };
  const north=u=>BEAM/2-halfWidth(u), south=u=>BEAM/2+halfWidth(u);
  const inside=(u,v,pad=0)=>u>=pad && u<=LENGTH-pad && v>=north(u)+pad && v<=south(u)-pad;
  const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
  // The height of the walking surface at a local point.
  const level=u=>u<18?TERRACE:u<22?TERRACE+(TOP-TERRACE)*(u-18)/4:u<=68?TOP:u<80?TOP-(TOP-HULL)*(u-68)/12:HULL;
  const stairSide=v=>(v>=2 && v<5) || (v>=15 && v<18);
  // Which cells of the hull's footprint are open deck, before furniture.
  function deckArea(u,v) {
    if(u<6) return false;
    if(u<18) return v>=2 && v<18;
    if(u<22) return stairSide(v);
    if(u<68) return v>=2 && v<18;
    if(u<80) return stairSide(v);
    return inside(u,v,.6);
  }
  // Furniture and fittings: each entry is [kind,u,v,width,depth,variant]. The
  // art is drawn from this list and nobody can walk through any of it.
  const props=[];
  const prop=(kind,u,v,w,d,n=0)=>props.push([kind,u,v,w,d,n]);
  // Pool deck.
  prop("funnel",29,7,8,6,0); prop("funnel",50,7,8,6,1);
  prop("pool",40,6,7,8); prop("tub",38,3,2,2); prop("tub",38,15,2,2); prop("tub",47,3,2,2);
  prop("tower",23,8,3,4); prop("mast",63,8,3,4); prop("dome",59,3,2,2,0); prop("dome",59,15,2,2,1); prop("dome",65,14,2,2,2);
  prop("lift",40,14,2,2); prop("bar",24,3,3,2,0); prop("bar",53,15,3,2,1); prop("stage",60,8,2,4);
  for(let u=28,i=0;u<=36;u+=2,i++) { prop("lounger",u,2,1,2,i); if(u!==36) prop("lounger",u,16,1,2,i+1); }
  for(let u=43,i=0;u<=57;u+=2,i++) { if(u!==47) prop("lounger",u,2,1,2,i); if(u<52) prop("lounger",u,16,1,2,i+1); }
  for(const [u,v,n] of [[29,4,0],[34,4,1],[29,14,2],[34,14,3],[45,3,4],[50,4,5],[55,4,0],[49,14,1],[45,15,2]]) prop("parasol",u,v,1,1,n);
  for(const u of [27,48,57]) for(const v of [6,13]) prop("planter",u,v,1,1);
  // Stern terrace.
  prop("pool",8,7,6,6); prop("crane",6,3,2,2);
  for(let u=9,i=0;u<=15;u+=2,i++) { prop("lounger",u,3,1,2,i); prop("lounger",u,15,1,2,i+1); }
  for(const [u,v,n] of [[16,6,0],[16,13,2],[7,13,5]]) prop("parasol",u,v,1,1,n);
  // Foredeck.
  prop("winch",89,6,3,2); prop("winch",89,12,3,2); prop("foremast",92,9,2,2);
  const DOORS=[{u:41,v:14,z:TOP},{u:24.5,v:12,z:TOP},{u:64.5,v:12,z:TOP},{u:80,v:10,z:HULL}];
  const furnished=(u,v)=>props.some(([,a,b,w,d])=>u>=a && u<a+w && v>=b && v<b+d);
  // How far the fittings stand above their deck, for anything flying over.
  const TALL={funnel:8.5,mast:10,foremast:7.6,tower:6.4,crane:5,stage:4,lift:3,dome:3.2,bar:2.6};
  const obstacle=(u,v)=>{
    const found=props.find(([,a,b,w,d])=>u>=a && u<a+w && v>=b && v<b+d);
    return level(u)+(found?TALL[found[0]] ?? 1.5:2.5);
  };
  // Tile codes: z is walkable deck, y is solid ship.
  const plan=[];
  for(let j=0;j<BEAM;j++) for(let i=0;i<LENGTH;i++) {
    if(!inside(i+.5,j+.5)) continue;
    plan.push([X+i,Y+j,deckArea(i+.5,j+.5) && !furnished(i+.5,j+.5)?"z":"y"]);
  }
  for(let j=BEAM;j<BEAM+2;j++) for(let i=36;i<49;i++) plan.push([X+i,Y+j,"y"]);
  const deckCodes=new Map(plan.map(([x,y,c])=>[x+","+y,c]));

  // ---- art ------------------------------------------------------------------
  const paint=(r,g,b)=>({color:[r,g,b],texture:"fine"});
  const white=paint(244,244,238), shade=paint(214,218,220), cream=paint(232,222,196);
  const black=paint(26,31,48), plate=paint(36,43,62), boot=paint(170,36,40), red=paint(198,38,44);
  const gold=paint(240,188,52), yellow=paint(248,172,28), amber=paint(214,132,20);
  const teak=paint(188,138,90), teakDark=paint(164,116,74), mahogany=paint(120,70,46);
  const glass=paint(62,116,148), pane=paint(146,198,214), frame=paint(36,50,66), lit=paint(255,214,120);
  const steel=paint(134,144,154), dark=paint(40,46,58), water=paint(66,190,200), deep=paint(40,146,178);
  const tile=paint(214,236,234), green=paint(62,132,72), leaf=paint(94,162,82), blue=paint(48,108,184);
  const pink=paint(226,100,138), orange=paint(236,116,36), aqua=paint(92,206,222), pad=paint(76,104,100);
  const bright=[red,blue,gold,pink,green,orange];

  function builder() {
    const mesh=[];
    const at=([u,v,z])=>[X+u,Y+v,z];
    const quad=(a,b,c,d,m)=>World.surface(mesh,[at(a),at(b),at(c),at(d)],m);
    // A triangle, turned to face whichever way `out` points.
    const tri=(a,b,c,m,out)=>{
      const p=b.map((q,i)=>q-a[i]), q=c.map((r,i)=>r-a[i]);
      const n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
      if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0) quad(a,c,b,b,m); else quad(a,b,c,c,m);
    };
    const flat=(u,v,w,d,z,m)=>quad([u,v,z],[u+w,v,z],[u+w,v+d,z],[u,v+d,z],m);
    const box=(u,v,z,w,d,h,m,turn=0)=>World.box(mesh,X+u+w/2,Y+v+d/2,z,w,d,h,m,1,turn);
    // Faces on a south wall and on an east wall, a hair proud of it.
    const onSouth=(u,v,z,w,h,m)=>quad([u+w,v+.04,z],[u,v+.04,z],[u,v+.04,z+h],[u+w,v+.04,z+h],m);
    const onEast=(u,v,z,d,h,m)=>quad([u+.04,v,z],[u+.04,v+d,z],[u+.04,v+d,z+h],[u+.04,v,z+h],m);
    const rod=(u,v,z,h,m=white,t=.12)=>box(u-t/2,v-t/2,z,t,t,h,m);
    // A bar between two points, built from short blocks.
    const beam=(a,b,t,m)=>{
      const d=b.map((p,i)=>p-a[i]), flatLength=Math.hypot(d[0],d[1]), n=Math.max(1,Math.ceil(Math.hypot(...d)/.45));
      for(let i=0;i<n;i++) {
        const c=a.map((p,j)=>p+d[j]*(i+.5)/n);
        box(c[0]-flatLength/n/2-.04,c[1]-t/2,c[2]-t/2,flatLength/n+.08,t,t+Math.abs(d[2])/n,m,Math.atan2(d[1],d[0]));
      }
    };
    // Stacked rings: `rings` are [z, centre u, centre v, radius u, radius v].
    const turned=(rings,m,sides=12,cap=m)=>{
      const ring=([z,u,v,a,b])=>Array.from({length:sides},(_,i)=>{ const t=i/sides*Math.PI*2; return [u+Math.cos(t)*a,v+Math.sin(t)*b,z]; });
      for(let k=1;k<rings.length;k++) {
        const lo=ring(rings[k-1]), hi=ring(rings[k]);
        for(let i=0;i<sides;i++) { const j=(i+1)%sides; quad(lo[i],lo[j],hi[j],hi[i],m); }
      }
      const last=rings.at(-1), top=ring(last);
      for(let i=0;i<sides;i++) tri([last[1],last[2],last[0]],top[i],top[(i+1)%sides],cap,[0,0,1]);
    };
    return {mesh,quad,tri,flat,box,onSouth,onEast,rod,beam,turned};
  }

  // The deck outline from `from` to `to`, running the way surfaces face out.
  function outline(from,to) {
    const us=[];
    for(let u=from;u<to;u+=u<10 || u>=72?1:2) us.push(u);
    us.push(to);
    return [...us.map(u=>[u,north(u)]),...[...us].reverse().map(u=>[u,south(u)])];
  }
  // The hull rakes back and flares in towards the waterline at both ends.
  function hullPoint(u,v,z) {
    const f=1-z/HULL, bow=clamp((u-76)/24), stern=clamp((10-u)/10);
    return [u-7*bow*bow*f+1.5*stern*f, BEAM/2+(v-BEAM/2)*(1-(.4*bow+.12*stern)*f), z];
  }

  // Gold scrollwork: a curl of small plates on the hull side.
  function scroll(k,u,z,flip) {
    for(let i=0;i<34;i++) {
      const t=i/33, a=t*Math.PI*3.2, r=1.05*(1-t*.8);
      const su=u+flip*(t*3.2+Math.cos(a)*r*.5), sz=z+Math.sin(a)*r*.6;
      const [pu,pv]=hullPoint(su,south(su),sz);
      k.box(pu-.11,pv-.02,sz-.09,.22,.12,.18,gold);
    }
  }

  function hull(k,from,to) {
    const points=outline(from,to);
    points.forEach(([au,av],i)=>{
      const [bu,bv]=points[(i+1)%points.length];
      // The cut amidships only shows once she has broken.
      const cut=au===bu && au===MID;
      const bands=cut?[[0,HULL,dark]]:[[0,.55,boot],[.55,.75,white],[.75,2.4,black],[2.4,2.5,plate],[2.5,HULL-.55,black],
        [HULL-.55,HULL-.25,gold],[HULL-.25,HULL,white]];
      for(const [lo,hi,m] of bands) k.quad(hullPoint(au,av,lo),hullPoint(bu,bv,lo),hullPoint(bu,bv,hi),hullPoint(au,av,hi),m);
      const length=Math.hypot(bu-au,bv-av);
      if(cut || length<.3) return;
      // Three rows of portholes, a few of them lit.
      const nu=(bv-av)/length, nv=-(bu-au)/length;
      for(let s=.3;s+.36<=length;s+=1) {
        const corner=(t,z)=>{ const p=hullPoint(au+(bu-au)*t/length,av+(bv-av)*t/length,z); return [p[0]+nu*.06,p[1]+nv*.06,z]; };
        for(const z of [1.15,1.95,3.15]) {
          const glow=World.noise(Math.floor((au+s)*3),Math.floor(z*4),5)>.8;
          k.quad(corner(s,z),corner(s+.36,z),corner(s+.36,z+.36),corner(s,z+.36),glow?lit:glass);
        }
      }
    });
    // Teak deck in planks that follow the curve of the hull.
    for(let u=from;u<to;u++) for(let strip=0;strip<10;strip++) {
      const l=(x,t)=>north(x)+(south(x)-north(x))*t;
      k.quad([u,l(u,strip/10),HULL],[u+1,l(u+1,strip/10),HULL],[u+1,l(u+1,(strip+1)/10),HULL],[u,l(u,(strip+1)/10),HULL],
        (u+strip*3)%7<3?teakDark:teak);
    }
    // White guard rail round the edge of the hull deck.
    points.forEach(([au,av],i)=>{
      const [bu,bv]=points[(i+1)%points.length];
      if(au===bu && au===MID) return;
      const steps=Math.max(1,Math.round(Math.hypot(bu-au,bv-av)/.8));
      for(let s=0;s<steps;s++) {
        const p=t=>[au+(bu-au)*t/steps,av+(bv-av)*t/steps];
        const [u,v]=p(s), [u2,v2]=p(s+1);
        k.rod(u,v,HULL,.9,white,.13);
        for(const [z,h] of [[.82,.13],[.45,.06]]) {
          k.quad([u,v,HULL+z],[u2,v2,HULL+z],[u2,v2,HULL+z+h],[u,v,HULL+z+h],white);
          k.quad([u2,v2,HULL+z],[u,v,HULL+z],[u,v,HULL+z+h],[u2,v2,HULL+z+h],white);
        }
      }
    });
    // Scrollwork and anchor.
    if(to>MID) {
      scroll(k,86,3.8,1); scroll(k,85.6,3.8,-1);
      const [au,av]=hullPoint(84,south(84),2.4);
      k.box(au-.14,av,1.5,.28,.14,1.8,gold); k.box(au-.8,av,1.5,1.6,.14,.28,gold);
      k.box(au-.8,av,1.7,.26,.14,.5,gold); k.box(au+.55,av,1.7,.26,.14,.5,gold); k.box(au-.45,av,3,.9,.14,.2,gold);
    } else scroll(k,9,3.8,1);
  }

  function lifeboat(k,u,v,z) {
    k.turned([[z,u+2.1,v+.75,1.55,.45],[z+.35,u+2.1,v+.75,2.05,.72],[z+.7,u+2.1,v+.75,2.1,.75]],yellow,12,amber);
    k.turned([[z+.7,u+2.1,v+.75,1.8,.62],[z+1.15,u+2.1,v+.75,1.45,.45]],yellow,12,white);
    for(let i=0;i<5;i++) k.onSouth(u+.9+i*.55,v+1.42,z+.78,.3,.22,frame);
    k.onSouth(u+.5,v+1.5,z+.4,3.2,.1,white);
  }

  // The white superstructure: the boat deck with its lifeboats, then four
  // decks of balconies up to the pool deck.
  function superstructure(k,from,to) {
    const span=(a,b)=>[Math.max(a,from),Math.min(b,to)];
    // Boat deck: a shaded recess behind the lifeboats, with pillars.
    let [a,b]=span(12,76);
    if(b>a) {
      k.box(a,2.8,HULL,Math.min(b,70)-a,14.4,2.4,shade);
      for(let u=a+.3;u+.8<Math.min(b,70);u+=1.2) k.onSouth(u,17.2,HULL+.5,.8,1.2,World.noise(Math.floor(u*5),1)>.7?lit:frame);
      for(let u=20;u<=70;u+=5.5) if(u>=from && u<to) {
        k.box(u-.18,18.7,HULL,.36,.36,2.4,white); k.box(u-.18,17.2,HULL+2.15,.36,1.9,.25,white);
      }
      for(let u=20.6,i=0;i<9;u+=5.5,i++) if(u>=from && u+4.2<=to) lifeboat(k,u,18.15,HULL+.55);
    }
    // Balcony decks. Each steps in from the stern.
    for(let i=0;i<4;i++) {
      const z=HULL+2.4+i*1.5, start=[12,13.5,22,22][i], end=68;
      [a,b]=span(start,end);
      if(b<=a) continue;
      k.box(a,2,z,b-a,16,1.5,white);
      k.box(a,1.8,z,b-a,16.7,.16,white);
      for(let u=a+.1;u+.9<=b;u+=1.15) {
        const n=World.noise(Math.floor(u*7),i,3);
        k.onSouth(u,18,z+.18,.9,1.22,n>.82?lit:n>.4?glass:frame);
        k.box(u+.94,18,z+.16,.12,.5,1.34,white);
        if(n<.2) k.box(u+.3,18.1,z+.16,.3,.3,.35,n<.1?cream:steel);
      }
      for(let u=a;u<b;u+=1.15) k.box(u,18.45,z+.16,Math.min(1.15,b-u),.06,.55,pane);
      k.box(a,18.42,z+.71,b-a,.12,.1,steel);
    }
    // Fascia under the pool deck with a gold line, and the deck floor itself.
    [a,b]=span(18,68);
    if(b>a) {
      k.box(a,1.6,TOP-.35,b-a,16.9,.34,white);
      k.onSouth(a,18.5,TOP-.3,b-a,.1,gold);
    }
  }

  // Round portholes on the face of the forward block.
  function porthole(k,face,a,z) {
    for(const [da,dz,w,h] of [[-.2,-.32,.4,.64],[-.32,-.2,.64,.4]])
      if(face.east) k.onEast(face.at,a+da,z+dz,w,h,glass); else k.onSouth(a+da,face.at,z+dz,w,h,glass);
  }

  // The forward block: stepped decks with a rounded front, and the bridge.
  function forward(k) {
    for(let i=0;i<5;i++) {
      const z=HULL+i*1.7, front=80-i*2.2;
      const ring=[[68,5],[front-3,5],[front-1.2,5.9],[front-.2,7.6],[front,10],[front-.2,12.4],[front-1.2,14.1],[front-3,15],[68,15]];
      for(let n=0;n+1<ring.length;n++) {
        const [au,av]=ring[n], [bu,bv]=ring[n+1], length=Math.hypot(bu-au,bv-av);
        k.quad([au,av,z],[bu,bv,z],[bu,bv,z+1.7],[au,av,z+1.7],white);
        const nu=(bv-av)/length, nv=-(bu-au)/length;
        for(let s=.45;s<length-.3;s+=1) {
          const p=(t,q)=>[au+(bu-au)*t/length+nu*.05,av+(bv-av)*t/length+nv*.05,q];
          k.quad(p(s-.28,z+.5),p(s+.28,z+.5),p(s+.28,z+1.2),p(s-.28,z+1.2),glass);
        }
        k.tri([68,10,z+1.7],[au,av,z+1.7],[bu,bv,z+1.7],shade,[0,0,1]);
        k.quad([au,av,z+1.55],[bu,bv,z+1.55],[bu,bv,z+1.72],[au,av,z+1.72],white);
      }
    }
    // Bridge: a wide band of windows with wings out over both sides.
    const z=TOP;
    k.box(69,1,z+.6,3.2,18,.3,white);
    k.box(69.2,1.2,z+.9,2.8,17.6,1.3,white);
    k.box(68.8,.8,z+2.2,3.8,18.4,.2,black);
    k.box(69,1,z+2.4,3.4,18,.14,white);
    for(let v=2;v<17.5;v+=2.6) { k.box(69.6,v,z+2.54,1.2,1.4,.3,shade); k.rod(71.4,v+.7,z+2.54,.9,steel); }
    k.turned([[z+2.54,70.5,10,.9,.9],[z+3.2,70.5,10,1.1,1.1],[z+3.9,70.5,10,.45,.45]],white);
    for(let v=1.5;v<18.4;v+=.85) k.onEast(72,v,z+1.05,.7,.95,v>7 && v<13?pane:glass);
    for(let u=69.4;u+.6<=72;u+=.75) k.onSouth(u,18.8,z+1.05,.6,.95,glass);
    k.rod(70.5,1.2,z+2.5,1.4,white); k.rod(70.5,18.8,z+2.5,1.4,white);
  }

  function stairs(k,u0,u1) {
    for(const v of [2,15]) for(let u=u0;u<u1;u+=.5) {
      const z=level(u+.25), base=u<30?TERRACE:HULL;
      k.box(u,v,base,.5,3,z-base,white);
      k.flat(u,v+.25,.5,2.5,z+.01,u*2%2?teakDark:mahogany);
      k.box(u,v+3-.14,z,.5,.14,.95,white); k.box(u,v+3-.16,z+.9,.5,.18,.12,gold);
      k.box(u,v,z,.5,.14,.95,white);
      // Portholes down the outer wall of the flight.
      if(Math.round(u*2)%4===0) for(let h=base+.6;h+.9<z;h+=1.6) porthole(k,{at:v+3},u+.25,h+.3);
    }
  }

  // Glass guard rails along an open edge.
  function railing(k,u0,v0,u1,v1,z) {
    const length=Math.hypot(u1-u0,v1-v0), n=Math.ceil(length/1.2);
    for(let i=0;i<n;i++) {
      const p=t=>[u0+(u1-u0)*t/n,v0+(v1-v0)*t/n];
      const [au,av]=p(i), [bu,bv]=p(i+1);
      k.rod(au,av,z,1,white,.14);
      for(const [lo,h,m] of [[.15,.55,pane],[.92,.13,mahogany]]) {
        k.quad([au,av,z+lo],[bu,bv,z+lo],[bu,bv,z+lo+h],[au,av,z+lo+h],m);
        k.quad([bu,bv,z+lo],[au,av,z+lo],[au,av,z+lo+h],[bu,bv,z+lo+h],m);
      }
    }
  }

  function funnel(k,u,v,n) {
    const cu=u+4.6, cv=v+3, z=TOP;
    const at=(h,a,b)=>[z+h,cu-h*.17,cv,a,b];
    k.box(u+.6,v+.4,z,7,5.2,.5,white);
    k.turned([at(.5,3.3,2.5),at(1.4,3,2.3)],white);
    k.turned([at(1.4,3,2.3),at(5.2,2.75,2.05)],red);
    k.turned([at(5.2,2.95,2.2),at(5.45,2.95,2.2)],gold);
    k.turned([at(5.45,2.75,2.05),at(7,2.6,1.9)],black,12,dark);
    k.turned([at(7,2.95,2.15),at(7.2,2.95,2.15)],black);
    for(const [a,b] of [[-1.4,-.7],[0,-.7],[1.4,-.7],[-1.4,.7],[0,.7],[1.4,.7]])
      k.turned([at(7.2,.42,.42),at(8.5,.42,.42)].map(r=>[r[0],r[1]+a,r[2]+b,r[3],r[4]]),black,8,dark);
    // White louvres sweeping round the after part.
    for(let i=0;i<7;i++) {
      const h=1.7+i*.45, w=2.3-i*.12;
      k.box(cu-h*.17-3.15,cv+.6,z+h,w,1.75,.14,white);
    }
    // Her own emblem: a gold eight-pointed star on a blue disc.
    const face=h=>cv+2.3-(h-1.4)*.066+.12;
    const su=cu-3.2*.17+.55, sh=3.3;
    const point=(a,r)=>[su+Math.cos(a)*r,face(sh+Math.sin(a)*r),z+sh+Math.sin(a)*r];
    for(let i=0;i<20;i++) k.tri([su,face(sh),z+sh],point(i/20*Math.PI*2,1.5),point((i+1)/20*Math.PI*2,1.5),blue,[0,1,0]);
    for(let i=0;i<16;i++) {
      const lift=p=>[p[0],p[1]+.1,p[2]];
      const r=j=>j%2?.42:j%4?.95:1.42;
      k.tri(lift([su,face(sh),z+sh]),lift(point(i/16*Math.PI*2,r(i))),lift(point((i+1)/16*Math.PI*2,r(i+1))),gold,[0,1,0]);
    }
    // Stay wires.
    k.beam([cu-4.4,cv+2.4,z+.5],[cu-3,cv+1,z+6.4],.07,steel);
  }

  // The slide: a clear tube that leaves the tower and loops round the funnel.
  const bends=[[24.5,10,TOP+6.2],[25,5,TOP+5.8],[28,3.2,TOP+5.3],[33,3,TOP+4.8],[38,3.6,TOP+4.4],[40.5,7,TOP+4],
    [40.5,13,TOP+3.7],[38,16.6,TOP+3.5],[33,17.4,TOP+3.4],[28,16.6,TOP+3.2],[26,14,TOP+2.6],[25,12.2,TOP+1.2]];
  const slide=[];
  for(let i=0;i+1<bends.length;i++) for(let j=0;j<4;j++) {
    const [a,b,c,d]=[bends[i-1]||bends[i],bends[i],bends[i+1],bends[i+2]||bends[i+1]], t=j/4;
    slide.push(b.map((q,n)=>.5*(2*q+(c[n]-a[n])*t+(2*a[n]-5*q+4*c[n]-d[n])*t*t+(3*q-a[n]-3*c[n]+d[n])*t*t*t)));
  }
  slide.push(bends.at(-1));

  const fittings={
    pool(k,u,v,w,d) {
      const z=u<18?TERRACE:TOP;
      k.flat(u,v,w,d,z+.02,tile); k.flat(u+.5,v+.5,w-1,d-1,z+.04,water);
      k.flat(u+.5,v+d/2,w-1,d/2-.5,z+.05,deep);
      for(let i=1;i<4;i++) k.flat(u+.8,v+i*d/4,w-1.6,.09,z+.06,blue);
      for(const [a,b,x,y] of [[u,v,w,.5],[u,v+d-.5,w,.5],[u,v+.5,.5,d-1],[u+w-.5,v+.5,.5,d-1]]) k.box(a,b,z,x,y,.34,white);
      for(const x of [u+w-1.4,u+w-.8]) { k.rod(x,v+d-.55,z,1,steel); k.rod(x,v+d-.1,z,1,steel); k.beam([x,v+d-.55,z+1],[x,v+d-.1,z+1],.09,steel); }
      // A gold star laid into the floor of the pool.
      for(let i=0;i<8;i++) k.beam([u+w/2,v+d/2,z+.07],[u+w/2+Math.cos(i*Math.PI/4)*(i%2?.7:1.4),v+d/2+Math.sin(i*Math.PI/4)*(i%2?.7:1.4),z+.07],.16,gold);
    },
    tub(k,u,v) {
      k.turned([[TOP,u+1,v+1,1,1],[TOP+.55,u+1,v+1,1,1]],white,12,tile);
      k.turned([[TOP+.55,u+1,v+1,.72,.72],[TOP+.58,u+1,v+1,.72,.72]],aqua);
    },
    funnel:(k,u,v,w,d,n)=>funnel(k,u,v,n),
    tower(k,u,v) {
      for(const [a,b] of [[.2,.3],[2.6,.3],[.2,3.5],[2.6,3.5]]) k.rod(u+a,v+b,TOP,6,white,.28);
      for(const h of [2.2,4.2]) { k.beam([u+.2,v+3.5,TOP+h-2],[u+2.6,v+3.5,TOP+h],.12,steel); k.beam([u+2.6,v+3.5,TOP+h-2],[u+2.6,v+.3,TOP+h],.12,steel); }
      k.box(u,v,TOP+5.8,3,4,.3,white);
      for(let i=0;i<16;i++) k.box(u+2.7,v+3.4-i*.2,TOP+i*.38,.8,.3,.16,steel);
      k.box(u-.2,v-.2,TOP+8,3.4,4.4,.25,red); k.box(u+.5,v+.8,TOP+8.25,2,2.4,.3,gold);
      for(const [a,b] of [[0,0],[2.8,0],[0,3.8],[2.8,3.8]]) k.rod(u+a+.1,v+b+.1,TOP+6,2,white,.15);
    },
    mast(k,u,v) {
      const cu=u+1.5, cv=v+2;
      k.box(u,v+.5,TOP,3,3,1.6,white);
      for(let i=0;i<3;i++) k.onSouth(u+.3+i*.95,v+3.5,TOP+.5,.6,.7,glass);
      for(const [a,b] of [[-1,-1.2],[-1,1.2],[1,0]]) k.beam([cu+a,cv+b,TOP+1.6],[cu-.5,cv,TOP+8],.22,white);
      k.beam([cu-.5,cv,TOP+8],[cu-.8,cv,TOP+11],.18,white);
      for(const [h,w] of [[4,4.6],[6,3.4],[8,2.2]]) k.box(cu-.7,cv-w/2,TOP+h,.4,w,.16,white);
      for(const [h,r] of [[4.2,.55],[8.2,.45]]) k.turned([[TOP+h,cu+.4,cv,r*.6,r*.6],[TOP+h+r,cu+.4,cv,r,r],[TOP+h+r*1.8,cu+.4,cv,r*.45,r*.45]],white);
    },
    dome(k,u,v,w,d,n) {
      const r=n===2?.75:1.05, cu=u+1, cv=v+1, z=TOP+1.3+n%2*.4;
      k.turned([[TOP,cu,cv,.55,.55],[z,cu,cv,.35,.35]],white);
      k.turned([[z,cu,cv,r*.6,r*.6],[z+r*.45,cu,cv,r*.95,r*.95],[z+r,cu,cv,r,r],[z+r*1.55,cu,cv,r*.8,r*.8],[z+r*1.9,cu,cv,r*.4,r*.4]],white);
    },
    lift(k,u,v) {
      k.box(u,v,TOP,2,1.8,2.8,white); k.box(u-.15,v-.15,TOP+2.8,2.3,2.1,.2,gold);
      k.onSouth(u+.35,v+1.82,TOP,1.3,2.15,mahogany); k.onSouth(u+.5,v+1.84,TOP,.45,1.95,pane); k.onSouth(u+1.05,v+1.84,TOP,.45,1.95,pane);
      k.onSouth(u+.6,v+1.86,TOP+2.3,.8,.28,lit);
    },
    bar(k,u,v,w,d,n) {
      k.box(u+.2,v+.2,TOP,w-.4,d-.4,1.05,mahogany); k.box(u,v,TOP+1.05,w,d,.13,cream);
      for(let i=0;i<4;i++) { k.box(u+.35+i*.7,v+.45,TOP+1.18,.14,.14,.4,[green,gold,red,aqua][i]); k.rod(u+.4+i*.7,v+d+.15,TOP,.7,steel); k.box(u+.25+i*.7,v+d,TOP+.7,.3,.3,.14,red); }
      for(const [a,b] of [[.1,.1],[w-.1,.1],[.1,d-.1],[w-.1,d-.1]]) k.rod(u+a,v+b,TOP,2.4,white,.13);
      for(let i=0;i<6;i++) k.box(u-.2+i*(w+.4)/6,v-.25,TOP+2.4,(w+.4)/6,d+.5,.2,i%2?white:n?blue:red);
    },
    stage(k,u,v,w,d) {
      k.box(u,v,TOP,w,d,.35,mahogany); k.box(u,v,TOP+.35,.25,d,3.4,black);
      k.box(u+.25,v+.4,TOP+1.2,.1,d-.8,2.1,pane);
      for(let i=0;i<9;i++) k.box(u+.05,v+.1+i*.45,TOP+3.75,.25,.25,.25,bright[i%bright.length]);
    },
    lounger(k,u,v,w,d,n) {
      const z=u<18?TERRACE:TOP, m=[white,blue,white,cream][n%4], back=v<10?0:1.45;
      for(const [a,b] of [[.14,.15],[.78,.15],[.14,1.7],[.78,1.7]]) k.box(u+a,v+b,z,.09,.09,.22,steel);
      k.box(u+.1,v+.1,z+.22,.8,1.75,.14,m); k.box(u+.1,v+.1+back,z+.36,.8,.3,.55,m);
      k.box(u+.15,v+.55,z+.37,.7,.6,.05,[red,gold,aqua,pink][n%4]);
    },
    parasol(k,u,v,w,d,n) {
      const z=u<18?TERRACE:TOP, cu=u+.5, cv=v+.5, m=bright[n%bright.length];
      k.rod(cu,cv,z,2.5,steel,.14);
      k.box(u+.15,v+.15,z+.7,.7,.7,.09,cream);
      const rim=i=>[cu+Math.cos(i*Math.PI/4)*1.25,cv+Math.sin(i*Math.PI/4)*1.25,z+2.2];
      for(let i=0;i<8;i++) k.tri([cu,cv,z+2.85],rim(i),rim(i+1),i%2?white:m,[Math.cos((i+.5)*Math.PI/4),Math.sin((i+.5)*Math.PI/4),1]);
    },
    planter(k,u,v) {
      k.box(u+.15,v+.15,TOP,.7,.7,.6,mahogany); k.box(u+.12,v+.12,TOP+.55,.76,.76,.1,gold);
      k.turned([[TOP+.6,u+.5,v+.5,.2,.2],[TOP+1.1,u+.5,v+.5,.55,.55],[TOP+1.7,u+.5,v+.5,.35,.35],[TOP+2.1,u+.5,v+.5,.1,.1]],green,8,leaf);
    },
    crane(k,u,v) {
      k.box(u,v,TERRACE,2,2,.9,dark); k.box(u+.6,v+.6,TERRACE+.9,.8,.8,3,yellow);
      k.beam([u+1,v+1,TERRACE+3.8],[u-3,v+1,TERRACE+5],.35,yellow);
    },
    winch(k,u,v) {
      k.box(u,v+.2,HULL,3,1.6,.25,steel);
      for(const a of [.2,1.8]) { k.box(u+a,v+.3,HULL+.25,1,1.4,.85,dark); k.box(u+a+.2,v+.5,HULL+1.1,.6,1,.3,steel); }
      k.box(u+1.2,v+.9,HULL+.55,.6,.2,.2,gold);
    },
    foremast(k,u,v) {
      k.box(u,v,HULL,2,2,.6,steel); k.rod(u+1,v+1,HULL+.6,7,white,.32);
      k.box(u+.9,v-.4,HULL+5.5,.2,2.8,.18,white);
      k.beam([u+1,v+1,HULL+7],[u+6.5,v+1,HULL+1],.07,steel); k.beam([u+1,v+1,HULL+7],[u-3,v+1,HULL+.3],.07,steel);
    },
  };

  function deckArt(k,side) {
    const own=u=>side?u>=MID:u<MID;
    if(!side) {
      // Stern terrace over the hull, with windowed decks below it.
      k.box(6,2,HULL,6,16,TERRACE-HULL-.2,white);
      for(let z=HULL+.5;z<TERRACE-1;z+=1.7) for(let u=6.7;u<12;u+=1.1) porthole(k,{at:18},u,z+.55);
      k.box(5.7,1.7,TERRACE-.2,12.5,16.6,.18,white);
      k.onSouth(5.7,18.3,TERRACE-.18,12.3,.1,gold);
      k.box(12,2,TERRACE-.3,6,16,.29,white);
      for(let u=6;u<18;u+=1) k.flat(u,2.2,1,15.6,TERRACE+.005,u%3?teak:teakDark);
      railing(k,5.8,18,18,18,TERRACE); railing(k,5.8,2,5.8,18,TERRACE); railing(k,5.8,2,18,2,TERRACE);
      // The house between the two flights, with windows onto the terrace.
      k.box(18,5,TERRACE-.3,4,10,.29,white);
      k.box(20.8,5,TERRACE,1.2,10,TOP-TERRACE-.05,white);
      for(let v=5.6;v<14.4;v+=1.3) k.onEast(22,v,TERRACE+.8,.9,1.4,glass);
      for(let v=5;v<15;v+=1) k.flat(20.8,v,1.2,1,TOP-.04,v%3?teak:teakDark);
      stairs(k,18,22);
      railing(k,22,5,22,15,TOP);
    }
    // Pool deck flooring: teak with a pale ring round the pools.
    for(let u=22;u<68;u++) if(own(u)) for(let v=2;v<18;v+=1) {
      const rim=u>=38 && u<49 && v>=5 && v<15;
      k.flat(u,v,1,1,TOP+.005,rim?((u+v)%2?tile:shade):(u*3+Math.floor(v/4))%5<2?teakDark:teak);
    }
    const [a,b]=side?[MID,68]:[22,MID];
    railing(k,a,18.1,b,18.1,TOP); railing(k,a,1.9,b,1.9,TOP);
    for(const [kind,u,v,w,d,n] of props) if(own(u)) fittings[kind](k,u,v,w,d,n);
    if(!side) {
      for(let i=0;i+1<slide.length;i++) {
        k.beam(slide[i],slide[i+1],.8,Math.floor(i/2)%2?aqua:pane);
        const [u,v,z]=slide[i+1];
        if(i%8===3) { k.box(u-.5,v-.5,z-.12,1,1,.95,white); k.rod(u,v,TOP,z-TOP,steel,.22); }
      }
      k.box(23.6,11.4,TOP,2.6,2.4,.55,white); k.flat(23.9,11.7,2,1.8,TOP+.56,water);
    } else {
      stairs(k,68,80); forward(k);
      // Helipad and anchor chains on the foredeck.
      for(let i=0;i<36;i++) {
        const t=i/36*Math.PI*2, n=(i+1)/36*Math.PI*2, p=(q,r,z)=>[84.5+Math.cos(q)*r*.62,10+Math.sin(q)*r,z];
        k.tri([84.5,10,HULL+.02],p(t,3.6,HULL+.02),p(n,3.6,HULL+.02),pad,[0,0,1]);
        k.quad(p(t,2.9,HULL+.04),p(t,3.3,HULL+.04),p(n,3.3,HULL+.04),p(n,2.9,HULL+.04),gold);
      }
      k.flat(83.6,8.6,.4,2.8,HULL+.05,white); k.flat(85,8.6,.4,2.8,HULL+.05,white); k.flat(84,9.8,1,.4,HULL+.05,white);
      for(let i=0;i<12;i++) for(const v of [7,13]) k.box(90+i*.5,v+(10-v)*i*.035,HULL,.36,.22,.16,dark);
      k.rod(LENGTH-.8,10,HULL,2.6,gold);
    }
  }

  // Hull door, stage and gangway where the boats lie.
  function landing(k) {
    k.onSouth(39.2,BEAM,.9,3.6,3,white); k.onSouth(39.5,BEAM+.02,1,3,2.6,frame);
    k.onSouth(39.9,BEAM+.04,1,2.2,2.3,lit); k.onSouth(40.95,BEAM+.06,1,.12,2.3,mahogany);
    for(let i=0;i<8;i++) k.box(39+i*.5,BEAM,3.9,.5,1.1,.18,i%2?white:red);
    k.box(36,BEAM+1.3,0,13,1.9,.35,teakDark);
    for(let i=0;i<13;i++) { k.rod(36.2+i*1.04,BEAM+3.1,.35,.8,white,.14); k.box(36.3+i*1.02,BEAM+3.15,0,.55,.22,.45,dark); }
    k.box(36,BEAM+3.05,1.1,13,.09,.1,red);
    k.box(39.9,BEAM,.85,2.2,1.6,.16,white);
    for(const u of [39.9,41.98]) { k.rod(u+.05,BEAM+1.5,.35,1.7,gold,.14); k.beam([u+.05,BEAM,2],[u+.05,BEAM+1.5,2],.1,gold); }
    for(const u of [37,48]) { k.rod(u,BEAM+2.9,.35,2,steel,.14); k.box(u-.2,BEAM+2.7,2.35,.4,.4,.4,lit); }
  }

  // Each half as a mesh; `scars` are the local points TNT has hit.
  function half(side,scars) {
    const k=builder(), from=side?MID:0, to=side?LENGTH:MID;
    hull(k,from,to); superstructure(k,from,to); deckArt(k,side);
    if(!side) landing(k);
    // Scorch and tear everything near a hit.
    for(const s of scars) {
      for(const face of k.mesh) {
        const c=face.vertices.reduce((t,p)=>t.map((q,i)=>q+p[i]/4),[0,0,0]);
        const d=Math.hypot(c[0]-X-s.u,c[1]-Y-s.v,(c[2]-s.z)*.8);
        if(d>6.5) continue;
        const n=World.noise(Math.floor(c[0]*2),Math.floor(c[1]*2),Math.floor(c[2]*3));
        if(d/6.5>.35+n*.65) continue;
        const f=.16+.5*d/6.5+n*.12;
        face.material={...face.material,color:face.material.color.map(v=>Math.round(v*f))};
      }
      if(s.u<from || s.u>=to) continue;
      for(let i=0;i<60;i++) {
        const r=n=>World.noise(i,n,Math.floor(s.u*7));
        // A ragged hole in whichever wall faces out, hung with torn plate.
        const su=clamp(s.u+(r(1)-.5)*4.5,1,LENGTH-2), z=clamp(s.z+(r(2)-.5)*3.4,.5,TOP);
        const wall=z<HULL?hullPoint(su,south(su),z)[1]:su<68?18.45:15;
        if(i<34) k.onSouth(su,wall+.05,z,.3+r(3)*.9,.25+r(4)*.7,i%7?dark:paint(236,112,34));
        else k.box(su,wall-.2,z,.2+r(5)*.7,.5,.12+r(6)*.5,i%2?dark:paint(96,68,50));
        const du=clamp(s.u+(r(7)-.5)*5,6,LENGTH-6);
        if(i<20 && deckArea(du,s.v)) k.box(du,clamp(s.v+(r(8)-.5)*4,2.2,17),level(du),.3+r(9)*.8,.2+r(10)*.5,.1+r(11)*.9,dark);
      }
    }
    return k.mesh;
  }

  function create(kit) {
    const {project,raster,buffer,unit,world,glyphStamp,copyStamp,stampW,stampH,sign,blob,rgbOf,visible}=kit;
    const state={hits:0,scars:[],sinking:0,gone:false,rising:false,lost:0};
    const images=[null,null], pending=[null,null];
    let clock=0, waveAt=0, boomAt=0;

    // The two large hull pictures are built in small batches on approach.
    // Keep one depth test across batches and upload only a few rows at a time.
    function* rasterise(side) {
      const mesh=half(side,state.scars);
      let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
      for(const f of mesh) for(const p of f.vertices) {
        const [u,v]=project(...p);
        u0=Math.min(u0,u); u1=Math.max(u1,u); v0=Math.min(v0,v); v1=Math.max(v1,v);
      }
      const c0=Math.floor(u0/world.cellX)-1, r0=Math.floor(v0/world.cellY)-1;
      const columns=Math.ceil(u1/world.cellX)-c0+2, rows=Math.ceil(v1/world.cellY)-r0+2;
      const grid={cellX:world.cellX,cellY:world.cellY,columns,rows};
      const pixels=buffer(grid), ox=c0*world.cellX, oy=r0*world.cellY;
      const local=(x,y,z)=>{ const [u,v,d]=project(x,y,z); return [u-ox,v-oy,d]; };
      pending[side].box={ox,oy,w:columns*world.cellX,h:rows*world.cellY};
      yield;
      for(let i=0;i<mesh.length;i+=256) {
        raster(pixels,mesh.slice(i,i+256),grid,local);
        yield;
      }
      const image=document.createElement("canvas");
      image.width=columns*stampW; image.height=rows*stampH;
      const g=image.getContext("2d",{willReadFrequently:true}), data=g.createImageData(image.width,8*stampH);
      const rgba=new Uint32Array(data.data.buffer);
      for(let row=0;row<rows;row+=8) {
        rgba.fill(0);
        const start=row*columns, end=Math.min(row+8,rows)*columns;
        for(let i=start;i<end;i++) if(pixels.glyphs[i])
          copyStamp(rgba,Math.floor((i-start)/columns)*stampH*image.width+(i%columns)*stampW,image.width,
            glyphStamp(pixels.glyphs[i],pixels.colors[i],"terrain"));
        g.putImageData(data,0,row*stampH);
        yield;
      }
      return {image,c0,r0,columns,rows,depth:pixels.depth,glyphs:pixels.glyphs,
        ox,oy,width:columns*world.cellX,height:rows*world.cellY};
    }
    function discard(side) { images[side]=pending[side]=null; }
    function prepare() {
      const end=performance.now()+2, {u0,v0,u1,v1}=kit.viewBounds();
      for(let side=0;side<2;side++) {
        if(images[side]) continue;
        const job=pending[side] ??= {steps:rasterise(side)};
        if(!job.box) job.steps.next();
        const {ox,oy,w,h}=job.box;
        // A jump straight to the ship needs the visible half immediately.
        const needed=state.sinking || ox<=u1 && ox+w>=u0 && oy<=v1 && oy+h>=v0;
        while(needed || performance.now()<end) {
          const step=job.steps.next();
          if(!step.done) continue;
          images[side]=step.value;
          pending[side]=null;
          break;
        }
      }
    }
    // Her depth at a world cell, so that figures pass behind the cabins.
    function depthAt(col,row) {
      if(state.gone || state.sinking>3) return -Infinity;
      let depth=-Infinity;
      for(const L of images) {
        if(!L) continue;
        const x=col-L.c0, y=row-L.r0;
        if(x<0 || y<0 || x>=L.columns || y>=L.rows) continue;
        const i=y*L.columns+x;
        if(L.glyphs[i]) depth=Math.max(depth,L.depth[i]);
      }
      return depth;
    }

    const codeAt=(x,y)=>state.gone || state.rising?undefined:deckCodes.get(Math.floor(x)+","+Math.floor(y));
    const aboard=p=>codeAt(p.x,p.y)==="z";
    const height=(x,y)=>state.sinking || state.gone || y>=Y+BEAM || !deckCodes.has(Math.floor(x)+","+Math.floor(y))?0:level(x-X);
    // What a screen point is over. `unproject(z)` gives the tile under it at
    // height z; the highest surface wins, as it is the one in view.
    function walkPoint(unproject) {
      for(let z=TOP;z>=HULL-.1;z-=.2) {
        const p=unproject(z);
        if(aboard(p) && Math.abs(level(p.x-X)-z)<.25) return p;
      }
      return null;
    }
    function under(unproject) {
      if(state.gone) return null;
      for(let z=TOP+2;z>=.5;z-=.5) {
        const p=unproject(z);
        if(p.y<Y+BEAM && codeAt(p.x,p.y)!==undefined && z<=level(p.x-X)+2) return p;
      }
      return null;
    }
    // How far a point lies outside her hull, in tiles.
    function gap(x,y) {
      const u=x-X, v=y-Y, cu=Math.max(0,Math.min(LENGTH,u));
      return Math.hypot(u-cu,v-Math.max(north(cu),Math.min(south(cu),v)));
    }
    // A stick of TNT thrown low enough goes off against her side.
    const strikes=(x,y,z)=>!state.gone && !state.sinking && z<level(x-X) && gap(x,y)<.05;
    function stamp(area) {
      for(const [x,y,code] of plan) area.setTiles(x,y,1,1,state.gone?"~":code);
    }
    // One blast. Returns what it did: null for a miss, else "hit" or "sinking".
    function hit(x,y,z=HULL/2) {
      if(state.gone || state.sinking || gap(x,y)>3) return null;
      const u=Math.max(2,Math.min(LENGTH-3,x-X)), v=Math.max(north(u)+.5,Math.min(south(u)-.5,y-Y));
      state.scars.push({u,v,z}); state.hits++;
      // Only a half the scorch reaches needs painting again.
      if(u<MID+8) discard(0);
      if(u>MID-8) discard(1);
      if(state.hits<HITS) return "hit";
      state.sinking=.001;
      return "sinking";
    }
    function reset() {
      Object.assign(state,{hits:0,scars:[],sinking:0,gone:false,rising:false,lost:0});
      discard(0); discard(1);
    }
    // Salvage: a while after she is lost the barges come and lift her, the
    // sinking run backwards. Returns "rising" as it starts, "afloat" at the end.
    function salvage(dt,clear) {
      if(state.gone) {
        state.lost+=dt;
        if(state.lost<60 || !clear()) return null;
        Object.assign(state,{gone:false,rising:true,lost:0,sinking:SINK,hits:0,scars:[]});
        discard(0); discard(1);
        return "rising";
      }
      state.sinking=Math.max(0,state.sinking-dt*.7);
      if(state.sinking || !clear()) return null;
      state.rising=false;
      return "afloat";
    }
    // Returns "gone" on the step she disappears under. `boom` and `ripple` are
    // game.js effects.
    function step(dt,{boom,ripple,clear=()=>true}) {
      if(state.gone || state.rising) return salvage(dt,clear);
      if(!state.sinking) return null;
      const t=state.sinking+=dt;
      boomAt-=dt; waveAt-=dt;
      if(t<13 && boomAt<=0) {
        boomAt=t<4?.28:.75;
        const u=t<4?6+Math.random()*(LENGTH-14):MID+(Math.random()-.5)*14;
        boom(X+u,Y+4+Math.random()*12,t<3?HULL+Math.random()*10:1);
      }
      if(waveAt<=0 && t>2.5) {
        waveAt=1.1;
        ripple(X+MID+(Math.random()-.5)*50,Y+BEAM/2+(Math.random()-.5)*10,3+Math.random()*4);
      }
      if(t>=SINK) { state.gone=true; return "gone"; }
      return null;
    }

    const onScreen=()=>visible(X+MID,Y+BEAM/2,state.sinking?MID+30:MID+9);
    // Fire, smoke, gulls, flags, lamps and foam: glyphs over the scene, laid
    // down before game.js draws its overlay.
    function glyphs(time,calm) {
      clock=time;
      if(!onScreen()) {
        if(!visible(X+MID,Y+BEAM/2,MID+35)) { discard(0); discard(1); }
        return;
      }
      if(!state.gone) prepare();
      const t=calm?0:time;
      const puff=(u,v,z,r,seed,flame,fade=0)=>blob(X+u,Y+v,z,r,seed,(d,n)=>{
        if(n<d*d*.75+fade) return null;
        if(flame) return [d<.4?"@":d<.7?"*":"^",rgbOf(255,230-d*190,90-d*70)];
        const shade=150-n*40-fade*40;
        return [d<.5?"%":d<.8?"o":".",rgbOf(shade,shade+2,shade+6)];
      });
      // Fires where she has been hit: on the side, and up through the deck.
      for(const [i,s] of state.scars.entries()) {
        if(state.sinking>7 || state.gone) break;
        const front=s.z<HULL?south(s.u)+.3:18.8;
        for(let j=0;j<5;j++) {
          const k=(t*.9+j/5+i*.3)%1;
          puff(s.u+(j-2)*.8,front-j%2*.6,s.z+k*1.8,.85*(1-k*.6),j+i*9+Math.floor(t*9),true);
        }
        for(let j=0;j<8;j++) {
          const k=(t*.2+j/8+i*.17)%1;
          puff(s.u-k*7,s.v,level(s.u)+1+k*13,.7+k*2.4,j+i*13,false,k*.7);
        }
      }
      if(state.sinking || state.gone) {
        // Boiling water where she went down.
        if(state.sinking<SINK+1) for(let i=0;i<220;i++) {
          const u=World.noise(i,1)*LENGTH, v=World.noise(i,2)*(BEAM+6)-3;
          if((World.noise(i,3)+t*.7)%1<.55) sign(X+u,Y+v,.1,i%3?"o":"*",i%2?0xe9fbf6:0xbfe6e0);
        }
        return;
      }
      // Smoke from both stacks.
      for(const f of [32.4,53.4]) for(let j=0;j<10;j++) {
        const k=(t*.11+j/10+f)%1;
        puff(f-k*14,10+Math.sin(j*3+t*.7)*(.3+k),TOP+9+k*6,.6+k*1.9,j+Math.floor(f),false,.12+k*.8);
      }
      // Ensign, jack, and strings of flags and lamps between the masts.
      const flag=(u,v,z,length,colours)=>{
        for(let a=0;a<length;a++) for(let b=0;b<colours.length;b++)
          sign(X+u-a*.22,Y+v,z-b*.22+Math.sin(t*5-a*.8)*.14*a/length,"#",colours[b]);
      };
      flag(5.6,10,TERRACE+4,11,[0xd8382f,0xf4f4ee,0x2a4a9c]);
      flag(LENGTH-.8,10,HULL+2.6,6,[0x2a4a9c,0xf4f4ee]);
      flag(63.7,10,TOP+11.6,6,[0xf0bc34,0x2a4a9c]);
      const string=(a,b,count,sag,glyph)=>{
        for(let i=1;i<count;i++) {
          const q=i/count, p=a.map((v,j)=>v+(b[j]-v)*q);
          const on=(i+Math.floor(t*3))%3, colour=[0xe85040,0xf2c23a,0x3a8ad0,0xf4f4ee,0x4aa860][i%5];
          sign(X+p[0],Y+p[1],p[2]-Math.sin(q*Math.PI)*sag+(glyph==="v"?Math.sin(t*4+i)*.09:0),glyph,
            glyph==="v" || on || calm?colour:0x8a7a50);
        }
      };
      string([64,10,TOP+10.5],[LENGTH-7,10,HULL+7.5],44,1.6,"v");
      string([64,10,TOP+10],[53.5,10,TOP+8.6],18,1,"*");
      string([52,10,TOP+8.6],[33,10,TOP+8.6],30,2.2,"*");
      // Radar, navigation lights and the helipad.
      for(let i=-6;i<=6;i++) sign(X+64.5+Math.cos(t*2.4)*i*.28,Y+10+Math.sin(t*2.4)*i*.28,TOP+9.4,"=",0xf4f4ee);
      if(Math.floor(t*2)%2 || calm) {
        sign(X+63.7,Y+10,TOP+11.9,"*",0xff5040); sign(X+93,Y+10,HULL+7.8,"*",0xffffff);
      }
      sign(X+70.5,Y+1.2,TOP+4,"*",0xff4438); sign(X+70.5,Y+18.8,TOP+4,"*",0x40e070);
      for(let i=0;i<14;i++) {
        const a=i/14*Math.PI*2;
        sign(X+84.5+Math.cos(a)*2.4,Y+10+Math.sin(a)*3.7,HULL+.1,"*",(i+Math.floor(t*6))%4?0x8a7430:0xffe070);
      }
      // Pools and tubs: moving light on the water, bubbles in the tubs.
      for(const [kind,u,v,w,d] of props) {
        if(kind==="pool") for(let i=0;i<44;i++) {
          const k=(t*.35+World.noise(i,4,u))%1;
          sign(X+u+.6+World.noise(i,5,u)*(w-1.6)+k*.4,Y+v+.6+World.noise(i,6,u)*(d-1.2),(u<18?TERRACE:TOP)+.12,
            k<.5?"~":"-",k<.5?0xd8fbf6:0x3f9fb0);
        }
        if(kind==="tub") for(let i=0;i<7;i++) {
          const k=(t*1.3+i/7)%1, a=i*2.3+u;
          sign(X+u+1+Math.cos(a)*.5*World.noise(i,2,u),Y+v+1+Math.sin(a)*.5*World.noise(i,3,v),TOP+.62+k*.4,"o",k<.6?0xffffff:0xbfeef0);
        }
      }
      // Water running down the slide and splashing out at the bottom.
      for(let i=0;i<slide.length-1;i++) for(let j=0;j<1;j++) {
        const q=(t*3+i*.37)%1, p=slide[i].map((v,n)=>v+(slide[i+1][n]-v)*q);
        sign(X+p[0],Y+p[1],p[2]+.95,"~",0xeafffd);
      }
      for(let i=0;i<14;i++) {
        const k=(t*1.7+i/14)%1;
        sign(X+25+Math.cos(i*1.7)*k*1.2,Y+12.6+Math.sin(i*1.7)*k*.9,TOP+.7+Math.sin(k*Math.PI)*1.1,"*",0xe9fbf6);
      }
      // Windows catching the light along her side.
      for(let i=0;i<26;i++) {
        const k=(t*.3+World.noise(i,21))%1;
        if(k>.18) continue;
        sign(X+18+World.noise(i,22,Math.floor(t*.3+World.noise(i,21)))*48,Y+18.6,HULL+2.9+Math.floor(World.noise(i,23)*4)*1.5,
          k<.09?"+":".",0xfff6c8);
      }
      // Gulls wheeling over the stern and the funnels.
      for(let i=0;i<11;i++) {
        const a=t*(.3+i*.02)+i*2.1, r=6+i%4*3;
        const u=(i<6?6:46)+Math.cos(a)*r, v=10+Math.sin(a)*r*.8, z=TOP+8+i%3*1.8+Math.sin(t*2+i)*.5;
        const up=Math.sin(t*7+i)>0;
        sign(X+u,Y+v,z,"o",0xffffff);
        sign(X+u-.3,Y+v+.2,z+(up?.3:-.1),up?"\\":"-",0xe8eef0);
        sign(X+u+.3,Y+v-.2,z+(up?.3:-.1),up?"/":"-",0xe8eef0);
      }
      // Water lapping along the sides.
      for(let i=0;i<230;i++) {
        const u=i/230*LENGTH, k=(t*.5+World.noise(i,8))%1;
        for(const side of [south,north]) {
          const [wu,wv]=hullPoint(u,side(u),0), v=wv+(side===south?1:-1)*(.3+k*.9);
          if(!(wu>35 && wu<50 && v>BEAM)) sign(X+wu,Y+v,.06,k<.4?"~":"-",k<.4?0xe9fbf6:0x8fcbc8);
        }
      }
    }

    // One half going down: tipped about the break, cut off at the waterline.
    function wreckHalf(ctx,side,t,calm) {
      const L=images[side];
      const k=Math.max(0,Math.min(1,(t-3)/(SINK-4)));
      const tip=(side?-1:1)*(calm?.16:.42)*Math.min(1,k*2.2);
      const down=Math.pow(k,1.7)*62, jolt=calm?0:Math.sin(t*31+side)*3*(t<5?1:.3);
      const points=outline(side?MID:0,side?LENGTH:MID).map(([u,v])=>project(X+u,Y+v+(v>10?2:0),0));
      const all=[...points,...points.map(([u,v])=>[u,v-unit*90])].sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
      const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
      const chain=list=>list.reduce((h,p)=>{ while(h.length>1 && cross(h.at(-2),h.at(-1),p)<=0) h.pop(); h.push(p); return h; },[]).slice(0,-1);
      const clip=[...chain(all),...chain([...all].reverse())];
      const [px,py]=project(X+MID,Y+BEAM/2,0), [,dy]=project(X+MID,Y+BEAM/2,-down);
      ctx.save();
      ctx.beginPath(); clip.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v)); ctx.closePath(); ctx.clip();
      ctx.translate(px+jolt+(side?1:-1)*k*unit*1.6,dy);
      ctx.rotate(tip);
      ctx.translate(-px,-py);
      ctx.drawImage(L.image,L.ox,L.oy,L.width,L.height);
      ctx.restore();
    }
    // Lifeboats pulling away, and the planks, chairs and buoys left behind.
    function flotsam(ctx,calm) {
      const t=state.sinking, shape=(x,y,z,l,w,a,fill)=>{
        const c=Math.cos(a), s=Math.sin(a);
        ctx.fillStyle=fill; ctx.beginPath();
        [[l/2,0],[l/4,w/2],[-l/2,w/2],[-l/2,-w/2],[l/4,-w/2]].forEach(([i,j],n)=>{
          const [u,v]=project(x+i*c-j*s,y+i*s+j*c,z);
          if(n) ctx.lineTo(u,v); else ctx.moveTo(u,v);
        });
        ctx.closePath(); ctx.fill();
      };
      const bob=i=>calm?0:Math.sin(clock*2+i)*.08;
      for(let i=0;i<150;i++) {
        const born=3+World.noise(i,11)*15;
        if(t<born) continue;
        const u=World.noise(i,12)*LENGTH, v=World.noise(i,13)*(BEAM+12)-6+(World.noise(i,14)-.5)*(t-born)*.3;
        shape(X+u,Y+v,.1+bob(i),.4+World.noise(i,15)*1.1,.2+World.noise(i,16)*.3,i+(calm?0:clock*.1),
          ["#8b5a36","#b98a55","#e8e8e0","#c94a38","#3c78b4","#ec7a26"][i%6]);
      }
      for(let i=0;i<8;i++) {
        const k=Math.min(1,Math.max(0,(t-2-i*.5)/14));
        if(!k) continue;
        const side=i%2?1:-1, x=X+18+i*9+(i<4?-1:1)*k*9, y=Y+BEAM/2+side*(12+k*13), z=.25+bob(i);
        shape(x,y,.05,3.6,1.4,side*.3+i,"#7c3a18");
        shape(x,y,z+.2,3.4,1.2,side*.3+i,"#ec7a26");
        shape(x,y,z+.5,2.2,.7,side*.3+i,"#f4f1e6");
      }
    }

    function draw(ctx,time,calm) {
      clock=time;
      if(!onScreen()) return;
      const t=state.sinking;
      if(!state.gone) {
        if(t>3) { wreckHalf(ctx,0,t,calm); wreckHalf(ctx,1,t,calm); }
        else {
          const jolt=t && !calm?Math.sin(t*40)*3:0;
          for(const L of images) if(L) ctx.drawImage(L.image,L.ox+jolt,L.oy,L.width,L.height);
        }
      }
      if(t) flotsam(ctx,calm);
      // How much more she can take, once she has been hit.
      if(state.hits && !t) {
        const [u,v]=project(X+MID,Y+BEAM/2,TOP+15);
        ctx.save();
        ctx.fillStyle="#10252fcc"; ctx.fillRect(u-110,v-18,220,34);
        for(let i=0;i<HITS;i++) { ctx.fillStyle=i<HITS-state.hits?"#ef6a4a":"#46545a"; ctx.fillRect(u-102+i*52,v-10,48,18); }
        ctx.restore();
      }
    }

    return {state,glyphs,draw,depthAt,step,hit,reset,stamp,gap,strikes,height,aboard,walkPoint,under,
      covers:(x,y)=>codeAt(x,y)!==undefined,solid:(x,y)=>obstacle(x-X,y-Y)};
  }
  return {create,NAME,X,Y,LENGTH,BEAM,HITS,pontoon,gangway,DOORS};
})();
