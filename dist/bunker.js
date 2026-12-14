"use strict";

// The bunker in the meadow below the Kaštela ridge, and the tank inside it.
//
// On the surface there is a concrete apron round a pair of steel blast doors
// set flush in the grass, two warning beacons and a control console. Pull the
// lever (F at the console) and the bunker opens: the bolts slide back, the
// doors swing up, and a lift brings the tank up out of the shaft. The tank is
// one of the drivable vehicles (traffic.js); this file owns its look.
//
//   build(api)            apron and console, placed with the Kaštela meadow
//   draw(mesh,o)          returns true for the baked bunker types
//   create() / reset(s)   the opening sequence
//   step(s,dt,tank)       advance it; returns a camera shake strength
//   model(s,now,tank)     the moving parts (doors, shaft, lift, beacons, lever)
//   tankModel(v,now,calm) the tank itself
const Bunker=(()=>{
  const {box,lathe,noise}=World;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=t=>t*t*(3-2*t);
  const mat=(color,more)=>({color,texture:"fine",...more});
  const concrete=mat([168,166,156],{texture:"stucco",coastal:true}), concreteDark=mat([132,130,122],{texture:"stucco",coastal:true});
  const steel=mat([108,116,112]), steelDark=mat([66,72,70]), black=mat([30,32,32]), yellow=mat([236,186,42]);
  const red=mat([200,54,44]), amber=mat([255,170,40]), amberDim=mat([150,96,36]), green=mat([90,255,140]);
  const glass=mat([60,96,110]), white=mat([232,230,220]), rust=mat([132,86,60]);

  // Authored coordinates (before the bay is stretched): the apron, the doors'
  // opening and the console. `live` turns them into map coordinates.
  const pad={x:127,y:-207,w:6,d:7};
  const hole={x0:128,x1:132,y0:-206,y1:-201};
  const post={x:134,y:-204};
  const sites=[{name:"Bunker",title:"Bunker · Blast doors in the meadow",approach:[135,-203],bounds:[126,-208,137,-199]}];
  const live=y=>Stretch.y(y);
  const L={x0:hole.x0,x1:hole.x1,y0:live(hole.y0),y1:live(hole.y1)};
  const centre={x:(L.x0+L.x1)/2,y:(L.y0+L.y1)/2};
  const console_={x:post.x+.5,y:live(post.y)+.5};
  const lamps=[{x:pad.x+.45,y:live(pad.y)+.45},{x:pad.x+pad.w-.45,y:live(pad.y+pad.d)-.45}];
  const DEPTH=3.05;                       // floor of the shaft below the grass
  const bay={x:centre.x,y:centre.y,angle:Math.PI/2};
  const spec={name:"Tank",length:3.7,width:1.95,cruise:5.2,tank:true,armour:.1};

  // ---- baked: apron, frame, beacon posts, console -------------------------
  function build({place,tile}) {
    place("bunkerPad",pad.x,pad.y,pad.w,pad.d,"q");
    place("bunkerPost",post.x,post.y,1,1,"m");
    // Pines and cypresses ring the meadow. The console and the tank's exit
    // have open ground on the east and south sides.
    for(const [x,y,w] of [[120,-216,2],[125,-215,2],[130,-217,2],[135,-215,2],[139,-212,2],
      [118,-212,2],[122,-211,1],[126,-212,2],[131,-212,1],[135,-211,1],[138,-208,2],
      [119,-207,2],[122,-205,2],[118,-202,1],[122,-200,1],[119,-198,2],[124,-196,2],
      [136,-198,1],[140,-200,2],[142,-205,1],[137,-194,2]]) {
      let grass=true;
      for(let j=y;j<y+w;j++) for(let i=x;i<x+w;i++) grass &&=tile(i,j)==="g";
      if(grass) place(w===2?"pine":"cypress",x,y,w,w,"t",x+y+100);
    }
  }
  function apron(mesh,o) {
    const P=(x,y,z,w,d,h,m)=>box(mesh,x,y,z,w,d,h,m);
    const {x,y,w,d}=o, X0=hole.x0, X1=hole.x1, Y0=o.y+1, Y1=Y0+(hole.y1-hole.y0);
    // Slabs round the opening, never over it.
    P(x+w/2,y+.5,0,w,1,.07,concrete); P(x+w/2,y+d-.5,0,w,1,.07,concrete);
    P(x+.5,(Y0+Y1)/2,0,1,Y1-Y0,.07,concreteDark); P(x+w-.5,(Y0+Y1)/2,0,1,Y1-Y0,.07,concreteDark);
    for(let i=0;i<w;i++) { P(x+i+.5,y+1.005,.07,.96,.01,.004,concreteDark); P(x+i+.5,y+d-1,.07,.96,.01,.004,concreteDark); }
    // Steel frame and hazard stripes round the lip.
    P((X0+X1)/2,Y0-.08,.07,X1-X0+.32,.16,.06,steelDark); P((X0+X1)/2,Y1+.08,.07,X1-X0+.32,.16,.06,steelDark);
    P(X0-.08,(Y0+Y1)/2,.07,.16,Y1-Y0,.06,steelDark); P(X1+.08,(Y0+Y1)/2,.07,.16,Y1-Y0,.06,steelDark);
    for(let i=0;i<10;i++) {
      P(X0+.2+i*.4,Y1+.3,.07,.2,.22,.012,i%2?yellow:black); P(X0+.2+i*.4,Y0-.3,.07,.2,.22,.012,i%2?yellow:black);
    }
    for(let i=0;i<12;i++) { P(X0-.3,Y0+.2+i*.4,.07,.22,.2,.012,i%2?yellow:black); P(X1+.3,Y0+.2+i*.4,.07,.22,.2,.012,i%2?yellow:black); }
    // Hinge housings along both long edges.
    for(const hx of [X0-.12,X1+.12]) for(let k=0;k<3;k++) P(hx,Y0+.7+k*1.8,.07,.2,.7,.16,steel);
    // Two mushroom vents on the north slab and a stencilled warning plate.
    for(const vx of [x+1.2,x+w-1.2]) { lathe(mesh,vx,y+.5,.07,[[0,.12],[.45,.12]],8,steelDark); lathe(mesh,vx,y+.5,.52,[[0,.28],[.12,.22],[.14,0]],8,steel); }
    P(x+w/2,y+.25,.07,1.4,.06,.5,steelDark); P(x+w/2,y+.29,.2,1.2,.02,.26,yellow);
    for(let i=0;i<3;i++) P(x+w/2-.3+i*.3,y+.31,.25,.12,.02,.16,black);
    // Beacon posts at two corners (the lamps on top turn: see `model`).
    for(const [bx,by] of [[x+.45,y+.45],[x+w-.45,y+d-.45]]) {
      P(bx,by,.07,.18,.18,1.55,steelDark); P(bx,by,1.62,.34,.34,.1,steel); P(bx,by,2.12,.36,.36,.06,steel);
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) P(bx+a*.15,by+b*.15,1.72,.04,.04,.4,steel);
    }
  }
  function consoleArt(mesh,o) {
    const P=(x,y,z,w,d,h,m)=>box(mesh,x,y,z,w,d,h,m), cx=o.x+.5, cy=o.y+.5;
    P(cx,cy,0,.9,.9,.12,concrete);
    P(cx,cy,.12,.55,.62,.82,steelDark);
    P(cx,cy,.25,.57,.64,.06,yellow); P(cx,cy,.55,.57,.64,.06,black);
    // A sloped desk facing south-east with a screen, keys and the lever slot.
    World.surface(mesh,[[cx-.33,cy-.36,.94],[cx+.33,cy-.36,.94],[cx+.33,cy+.42,1.06],[cx-.33,cy+.42,1.06]].map(([a,b,c])=>[a,b,c]).reverse(),steel);
    P(cx,cy-.33,.94,.66,.12,.32,steelDark);
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) P(cx-.14+i*.1,cy+.05+j*.11,1.0+j*.016,.07,.07,.03,i===2&&j===1?red:white);
    P(cx+.24,cy+.18,1.02,.08,.3,.04,black);
    P(cx-.1,cy+.43,.5,.44,.02,.3,yellow); P(cx-.1,cy+.445,.57,.3,.02,.15,black);
  }
  function draw(mesh,o) {
    if(o.type==="bunkerPad") { apron(mesh,o); return true; }
    if(o.type==="bunkerPost") { consoleArt(mesh,o); return true; }
    return false;
  }

  // ---- the opening sequence -------------------------------------------------
  const UNLOCK=1.7, OPEN=2.4, RISE=3.8, LOWER=2.8, CLOSE=2.3;
  function create() { const s={}; reset(s); return s; }
  function reset(s) {
    return Object.assign(s,{phase:"sealed",t:0,lever:0,bolts:0,doors:0,lift:0,lit:false,clock:0,holding:true});
  }
  const canOpen=(s,p)=>s.phase==="sealed" && Math.hypot(p.x-console_.x,p.y-console_.y)<1.9;
  function open(s) { if(s.phase!=="sealed") return false; s.phase="unlock"; s.t=0; s.lit=true; return true; }
  const steam=(x,y,z,n=4,size=1)=>{
    if(typeof Demolition==="undefined" || Demolition.calm) return;
    for(let i=0;i<n;i++) Demolition.clouds.push({kind:"smoke",area:Split,x:x+(Math.random()-.5)*.6,y:y+(Math.random()-.5)*.6,z,
      vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3,r0:.2*size,r1:(.7+Math.random()*.4)*size,rise:1.6+Math.random(),age:0,
      delay:i*.08,life:1.6+Math.random()*.6,seed:Math.floor(Math.random()*65536),tint:[226,228,226]});
  };
  const dust=(x,y,n)=>typeof Demolition!=="undefined" && Demolition.puff(Split,x,y,.1,n,[150,142,120]);
  // Moves the sequence on. Returns how hard to shake the camera this frame.
  function step(s,dt,tank) {
    s.clock+=dt;
    if(s.phase==="sealed" || s.phase==="spent") return 0;
    const before=s.t; s.t+=dt;
    const crossed=k=>before<k && s.t>=k;
    let shake=0;
    if(s.phase==="unlock") {
      s.lever=ease(clamp(s.t/.55));
      s.bolts=ease(clamp((s.t-.6)/1));
      if(crossed(.6)) { shake=1.5; steam(centre.x,L.y0+.3,.2,2,.6); }
      if(s.t>=UNLOCK) { s.phase="opening"; s.t=0; dust(centre.x,centre.y,24); shake=3; }
    } else if(s.phase==="opening") {
      // Slow off the seat, quick through the middle, and a heavy stop at the top.
      const k=clamp(s.t/OPEN);
      s.doors=k<.15?k*k*2.2:ease(k);
      if(s.t<1.6 && Math.floor(s.t*6)!==Math.floor(before*6)) steam(centre.x+(Math.random()-.5)*2.5,centre.y+(Math.random()-.5)*3.5,-.2,2,.9);
      if(s.t>=OPEN) { s.doors=1; s.phase="rising"; s.t=0; shake=4; dust(L.x0-.2,centre.y,12); dust(L.x1+.2,centre.y,12); }
    } else if(s.phase==="rising") {
      s.lift=ease(clamp(s.t/RISE));
      if(crossed(.1)) steam(centre.x,centre.y,-1,6,1.2);
      if(Math.floor(s.t*3)!==Math.floor(before*3)) shake=.8;
      if(s.t>=RISE) {
        s.lift=1; s.phase="ready"; s.t=0; shake=3.5;
        steam(L.x0+.3,centre.y,.1,3,.8); steam(L.x1-.3,centre.y,.1,3,.8);
        if(tank) tank.stowed=false;
      }
    } else if(s.phase==="ready") {
      // Once the tank has driven clear the lift goes down and the doors close.
      if(tank && !tank.stowed && Math.hypot(tank.x-centre.x,tank.y-centre.y)>5.5) { s.phase="lowering"; s.t=0; s.holding=false; }
    } else if(s.phase==="lowering") {
      s.lift=1-ease(clamp(s.t/LOWER));
      if(s.t>=LOWER) { s.lift=0; s.phase="closing"; s.t=0; }
    } else if(s.phase==="closing") {
      s.doors=1-ease(clamp(s.t/CLOSE));
      s.bolts=s.doors>0?1:0;
      if(s.t>=CLOSE) { s.doors=0; s.bolts=0; s.lever=0; s.phase="spent"; s.t=0; s.lit=false; shake=3; dust(centre.x,centre.y,16); }
    }
    return shake;
  }
  const isOpen=s=>s.doors>0;
  const inHole=(x,y)=>x>L.x0 && x<L.x1 && y>L.y0 && y<L.y1;
  // A line for the objective bar; `d` is the hero's distance from the console.
  function note(s,d) {
    if(d>16) return "";
    switch(s.phase) {
      case "sealed": return d<4.5?"Blast doors in the grass. Pull the lever on the console (F).":"";
      case "unlock": return "Bolts withdrawing…";
      case "opening": return "The blast doors are opening.";
      case "rising": return "Something is coming up the shaft…";
      case "ready": return s.holding ? "A tank! Walk up to it and press F to climb in." : "";
      default: return "";
    }
  }

  // ---- a generic posed box ---------------------------------------------------
  // Corners of a box given in some local frame are carried into the world by
  // `T` (a rigid motion, so the faces keep their orientation). Faces are
  // oriented by their outward axis before the move.
  function cuboid(mesh,T,cx,cy,cz,l,w,h,m,bottom=false) {
    const p=(a,b,c)=>T(cx+a*l/2,cy+b*w/2,cz+c*h);
    const A=p(-1,-1,0),Bv=p(1,-1,0),C=p(1,1,0),D=p(-1,1,0),E=p(-1,-1,1),F=p(1,-1,1),G=p(1,1,1),H=p(-1,1,1);
    World.surface(mesh,[E,F,G,H],m); World.surface(mesh,[Bv,C,G,F],m); World.surface(mesh,[C,D,H,G],m);
    World.surface(mesh,[D,A,E,H],m); World.surface(mesh,[A,Bv,F,E],m);
    if(bottom) World.surface(mesh,[D,C,Bv,A],m);
  }
  // A flat polygon, wound so that its front faces `out` (in the same frame).
  function poly(mesh,T,pts,out,m) {
    const [a,b,c]=pts;
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const q=n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0?pts.slice().reverse():pts;
    if(q.length<=4) World.surface(mesh,q.map(p=>T(...p)),m);
    else for(let i=1;i<q.length-1;i++) World.surface(mesh,[q[0],q[i],q[i+1],q[i+1]].map(p=>T(...p)),m);
  }
  const ID=(x,y,z)=>[x,y,z];

  // ---- the moving parts of the bunker ----------------------------------------
  function model(s,now,tank) {
    const mesh=[], X0=L.x0, X1=L.x1, Y0=L.y0, Y1=L.y1, cy=centre.y;
    const open=s.doors>0, liftZ=-DEPTH+.18+s.lift*(DEPTH-.18);
    if(open) {
      // The shaft: only its far walls can be seen from above, plus the floor.
      box(mesh,(X0+X1)/2,Y0-.15,-DEPTH,X1-X0+.3,.3,DEPTH,concreteDark);
      box(mesh,X0-.15,cy,-DEPTH,.3,Y1-Y0,DEPTH,concrete);
      box(mesh,(X0+X1)/2,cy,-DEPTH-.05,X1-X0,Y1-Y0,.05,concreteDark);
      for(let z=-DEPTH+.6;z<-.3;z+=.7) {
        box(mesh,(X0+X1)/2,Y0+.005,z,X1-X0,.01,.03,black);
        box(mesh,X0+.005,cy,z,.01,Y1-Y0,.03,black);
      }
      for(let i=0;i<10;i++) { box(mesh,X0+.2+i*.4,Y0+.01,-.35,.2,.02,.2,i%2?yellow:black); }
      for(let i=0;i<12;i++) { box(mesh,X0+.01,Y0+.2+i*.42,-.35,.02,.21,.2,i%2?yellow:black); }
      // Wall lamps, a cable tray and the ladder.
      for(const x of [X0+.8,X1-.8]) box(mesh,x,Y0+.04,-1.1,.36,.08,.16,mat([255,236,170],{lit:true}));
      for(const y of [Y0+1.2,Y1-1.2]) box(mesh,X0+.04,y,-1.1,.08,.36,.16,mat([255,236,170],{lit:true}));
      box(mesh,X0+.08,cy,-.75,.08,Y1-Y0-.2,.06,steelDark);
      for(const x of [X0+2.3,X0+2.75]) box(mesh,x,Y0+.06,-DEPTH,.05,.05,DEPTH-.05,steel);
      for(let z=-DEPTH+.3;z<-.1;z+=.3) box(mesh,X0+2.525,Y0+.06,z,.45,.04,.04,steel);
      // The lift: telescoping rams under a deck plate edged in hazard paint.
      for(const x of [X0+1,X1-1]) {
        const top=liftZ-.25, span=top+DEPTH;
        lathe(mesh,x,cy,-DEPTH,[[0,.24],[span*.4,.24]],8,steelDark);
        lathe(mesh,x,cy,-DEPTH+span*.4,[[0,.18],[span*.35,.18]],8,steel);
        lathe(mesh,x,cy,-DEPTH+span*.75,[[0,.13],[span*.25,.13]],8,white);
      }
      box(mesh,(X0+X1)/2,cy,liftZ-.25,X1-X0-.12,Y1-Y0-.12,.25,steelDark);
      for(let i=0;i<5;i++) box(mesh,X0+.45+i*.78,cy,liftZ-.01,.6,Y1-Y0-.5,.012,steel);
      for(let i=0;i<9;i++) {
        box(mesh,X0+.3+i*.43,Y1-.14,liftZ-.005,.22,.14,.008,i%2?yellow:black);
        box(mesh,X0+.3+i*.43,Y0+.14,liftZ-.005,.22,.14,.008,i%2?yellow:black);
      }
      if(tank && tank.stowed) for(const f of tankModel({...tank,z:liftZ,x:bay.x,y:bay.y,angle:bay.angle},now,false)) mesh.push(f);
    }
    // The two door leaves, hinged on the long edges, swinging up and over.
    const theta=s.doors*1.86;
    for(const side of [-1,1]) {
      const hx=side<0?X0:X1, phi=side<0?theta:-theta, c=Math.cos(phi), sn=Math.sin(phi);
      const T=(x,y,z)=>[hx+(x-hx)*c-z*sn,y,(x-hx)*sn+z*c+.07];
      const near=side<0?X0+1:X1-1;
      cuboid(mesh,T,near,cy,0,1.98,Y1-Y0-.04,.12,steel,true);
      // Raised ribs on top, chevrons on the meeting edge, bolt housings.
      for(let k=0;k<4;k++) cuboid(mesh,T,near,Y0+.6+k*1.27,.12,1.7,.12,.06,steelDark);
      cuboid(mesh,T,near,cy,.12,.12,Y1-Y0-.4,.06,steelDark);
      const edge=side<0?X0+1.86:X1-1.86;
      for(let k=0;k<10;k++) cuboid(mesh,T,edge,Y0+.25+k*.5,.12,.2,.25,.015,k%2?yellow:black);
      // Underside (seen once a leaf is past upright): darker plate and ribs.
      cuboid(mesh,T,near,cy,-.06,1.8,Y1-Y0-.4,.06,rust,true);
      // Rams from the shaft wall to the leaf.
      if(open) for(const y of [Y0+1,Y1-1]) {
        const tip=T(near,y,0), base=[hx+side*.05,y,-1.2];
        const dx=tip[0]-base[0], dz=tip[2]-base[2], len=Math.hypot(dx,dz), ang=Math.atan2(dz,dx);
        const R=(x,yy,z)=>[base[0]+x*Math.cos(ang)-z*Math.sin(ang),yy,base[2]+x*Math.sin(ang)+z*Math.cos(ang)];
        cuboid(mesh,R,len*.3,y,-.07,len*.6,.14,.14,steelDark,true);
        cuboid(mesh,R,len*.75,y,-.045,len*.5,.09,.09,white,true);
      }
    }
    // Locking bolts across the seam, sliding back into the left leaf.
    if(s.doors===0) for(let k=0;k<3;k++) {
      const y=Y0+.9+k*1.6, slide=s.bolts*.5;
      box(mesh,(X0+X1)/2-slide,y,.19,.9,.16,.08,s.bolts>0&&s.bolts<1?white:yellow);
    }
    // Beacons: a reflector turns inside each lamp while the bunker is awake.
    for(const b of lamps) {
      const spin=s.lit?s.clock*7:0;
      box(mesh,b.x,b.y,1.72,.26,.26,.4,s.lit?amber:amberDim);
      for(const off of [0,Math.PI]) {
        const a=spin+off;
        box(mesh,b.x+Math.cos(a)*.08,b.y+Math.sin(a)*.08,1.76,.06,.2,.3,s.lit?mat([255,248,200],{lit:true}):amberDim,1,a);
      }
    }
    // The lever on the console and its screen.
    const lx=console_.x+.24, ly=console_.y+.18, tilt=-.7+s.lever*1.5;
    const LT=(x,y,z)=>[lx,ly+(y-ly)*Math.cos(tilt)-(z-1.04)*Math.sin(tilt),1.04+(y-ly)*Math.sin(tilt)+(z-1.04)*Math.cos(tilt)];
    cuboid(mesh,(x,y,z)=>LT(x,y,z),lx,ly,1.04,.05,.05,.42,steel);
    cuboid(mesh,(x,y,z)=>LT(x,y,z),lx,ly,1.44,.1,.1,.1,red);
    const blink=Math.floor(s.clock*2)%2===0;
    const screen=s.phase==="sealed"?(blink?red:black):s.phase==="spent"?amberDim:green;
    box(mesh,console_.x,console_.y-.27,1.0,.5,.02,.22,screen);
    return mesh;
  }
  // ---- the tank ---------------------------------------------------------------
  // Local frame: u forward along the hull, n across (positive to the right of
  // the camera's view of the left side), z up. Everything is posed through P,
  // which adds the hull's pitch, its height and its place on the map.
  const olive=mat([98,112,72],{sculpture:true}), oliveDark=mat([72,84,54],{sculpture:true}), sand=mat([150,138,96],{sculpture:true});
  const trackDark=mat([44,44,42],{sculpture:true}), trackLight=mat([70,68,62],{sculpture:true}), rubber=mat([34,34,34],{sculpture:true});
  const steelT=mat([128,132,124],{sculpture:true}), gunMetal=mat([62,68,58],{sculpture:true}), lampLens=mat([255,240,190],{sculpture:true});
  const tail=mat([200,50,40],{sculpture:true}), soot=mat([46,42,40],{sculpture:true}), char=mat([70,60,52],{sculpture:true});
  const skin=mat([224,178,142],{sculpture:true}), helmet=mat([84,96,60],{sculpture:true}), glassT=mat([70,110,128],{sculpture:true});
  const flashA=mat([255,250,200],{lit:true}), flashB=mat([255,170,60],{lit:true});
  // The track's side profile, traced clockwise so that each link faces out.
  const profile=[[1.42,.03],[-1.42,.03],[-1.98,.42],[-1.78,.68],[1.78,.68],[1.96,.44]];
  const perimeter=(()=>{
    const seg=[]; let total=0;
    for(let i=0;i<profile.length;i++) {
      const a=profile[i], b=profile[(i+1)%profile.length], len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      seg.push({a,b,len,from:total}); total+=len;
    }
    return {seg,total};
  })();
  function along(d) {
    d=((d%perimeter.total)+perimeter.total)%perimeter.total;
    const s=perimeter.seg.find(q=>d<q.from+q.len) ?? perimeter.seg[perimeter.seg.length-1];
    const k=(d-s.from)/s.len, tu=(s.b[0]-s.a[0])/s.len, tz=(s.b[1]-s.a[1])/s.len;
    return {u:s.a[0]+tu*s.len*k,z:s.a[1]+tz*s.len*k,tu,tz};
  }
  const LINKS=42;
  function tankModel(v,now=0,calm=false) {
    const mesh=[], W=v.width ?? spec.width, half=W/2;
    const cs=Math.cos(v.angle), sn=Math.sin(v.angle), base=v.z ?? 0;
    const wreck=Boolean(v.wrecked);
    const idle=!calm && v.occupied && !wreck ? Math.sin(now*42)*.006 : 0;
    const pitch=(v.pitch ?? 0)+(v.rock ?? 0)*.05;
    const pc=Math.cos(pitch), ps=Math.sin(pitch);
    const P=(u,n,z)=>{
      const zz=z-.5, uu=u*pc-zz*ps, z2=u*ps+zz*pc+.5+base+idle;
      return [v.x+cs*uu-sn*n,v.y+sn*uu+cs*n,z2];
    };
    const paint=k=>wreck?(k%3?soot:char):[olive,oliveDark,olive,sand,olive,oliveDark][k%6];
    const blk=(u,n,z,l,w,h,m,bottom=false)=>cuboid(mesh,P,u,n,z,l,w,h,m,bottom);
    const face=(pts,out,m)=>poly(mesh,P,pts,out,m);

    // Tracks: links that run round the profile as the tank moves.
    for(const side of [-1,1]) {
      const n0=side*(half-.23), odo=side<0?(v.trackL ?? 0):(v.trackR ?? 0), step=perimeter.total/LINKS;
      for(let k=0;k<LINKS;k++) {
        const d=k*step+(wreck?0:odo), c=along(d);
        // The top run hides under the fender.
        if(c.z>.6 && Math.abs(c.u)<1.65) continue;
        const nu=-c.tz, nz=c.tu, thick=k%2?.1:.06, l=step*.42;
        const pt=(a,b,t)=>[c.u+c.tu*a*l+nu*t,n0+b*.23,c.z+c.tz*a*l+nz*t];
        const A=pt(-1,-1,0),Bv=pt(1,-1,0),C=pt(1,1,0),D=pt(-1,1,0),E=pt(-1,-1,thick),F=pt(1,-1,thick),G=pt(1,1,thick),H=pt(-1,1,thick);
        const m=k%2?trackLight:trackDark;
        face([E,F,G,H],[nu,0,nz],m);
        face([A,Bv,F,E],[0,-1,0],m); face([D,C,G,H],[0,1,0],m);
        face([Bv,C,G,F],[c.tu,0,c.tz],m); face([A,D,H,E],[-c.tu,0,-c.tz],m);
      }
      // Road wheels, the drive sprocket at the back and the idler in front.
      const outer=side*(half-.005), spin=wreck?0:odo;
      const wheel=(u,z,r,teeth=0)=>{
        const sides=12, rot=spin/r;
        for(let i=0;i<sides;i++) {
          const a=rot+i*Math.PI*2/sides, b=rot+(i+1)*Math.PI*2/sides;
          const at=(rr,t)=>[u+Math.cos(t)*rr,outer,z+Math.sin(t)*rr];
          face([at(r,a),at(r,b),at(r*.78,b),at(r*.78,a)],[0,side,0],rubber);
          face([at(r*.78,a),at(r*.78,b),at(r*.32,b),at(r*.32,a)],[0,side,0],i%3===0?gunMetal:(wreck?soot:oliveDark));
          face([at(r*.32,a),at(r*.32,b),[u,outer,z],[u,outer,z]],[0,side,0],steelT);
          if(teeth && i%2===0) face([at(r,a),at(r*1.18,(a+b)/2),at(r,b),at(r,b)],[0,side,0],steelT);
        }
      };
      for(const u of [-1.2,-.6,0,.6,1.2]) wheel(u,.27,.24);
      wheel(-1.68,.42,.24,1); wheel(1.66,.44,.2);
      // Armoured skirt over the upper wheels, in camouflage panels, with bolts.
      for(let k=0;k<5;k++) {
        const u0=-1.95+k*.78;
        blk(u0+.39,side*(half+.02),.38,.78,.04,.34,paint(k+(side>0?2:0)));
        for(const bu of [.15,.63]) blk(u0+bu,side*(half+.045),.66,.05,.01,.05,gunMetal);
      }
      // Fender over the track, a stowage box, tools and a mud flap.
      blk(0,side*(half-.23),.72,3.95,.5,.04,paint(side>0?1:4));
      blk(-.5,side*(half-.22),.76,.9,.38,.22,paint(side>0?3:0));
      blk(-.5,side*(half-.22),.98,.92,.4,.02,gunMetal);
      blk(.75,side*(half-.06),.76,.95,.04,.05,mat([140,104,64],{sculpture:true}));
      blk(1.25,side*(half-.06),.78,.18,.05,.1,steelT);
      blk(-1.96,side*(half-.23),.32,.03,.46,.42,rubber);
    }
    // Hull: the belly between the tracks, the deck and the sloped glacis.
    blk(-.1,0,.18,3.5,W-.9,.46,gunMetal);
    blk(-.4,0,.62,3.1,W+.02,.32,paint(0));
    face([[1.15,-half,.94],[2.02,-half+.24,.5],[2.02,half-.24,.5],[1.15,half,.94]],[1,0,1],paint(2));
    face([[2.02,-half+.24,.5],[1.82,-half+.3,.18],[1.82,half-.3,.18],[2.02,half-.24,.5]],[1,0,-.6],paint(5));
    for(const side of [-1,1]) {
      face([[1.15,side*half,.62],[1.15,side*half,.94],[2.02,side*(half-.24),.5],[1.82,side*(half-.3),.18]],[0,side,0],paint(1));
    }
    // Spare track links, tow hooks, headlights in their guards, the driver's hatch.
    for(let i=0;i<3;i++) blk(1.38+i*.2,0,.82-i*.1,.14,1.1,.05,i%2?trackLight:trackDark);
    for(const side of [-1,1]) {
      blk(1.96,side*.55,.25,.12,.12,.14,steelT);
      blk(1.6,side*(half-.18),.86,.16,.18,.14,gunMetal);
      blk(1.69,side*(half-.18),.89,.02,.13,.09,v.occupied&&!wreck?lampLens:mat([180,176,150],{sculpture:true}));
      blk(1.72,side*(half-.18),.82,.05,.24,.02,steelT);
      blk(-1.97,side*(half-.3),.72,.04,.14,.08,tail);
    }
    blk(.92,.42,.94,.48,.44,.05,paint(4));
    for(let i=0;i<3;i++) blk(1.12,.27+i*.15,.99,.06,.09,.08,glassT);
    // Engine deck: grilles, two exhausts with heat shields, jerry cans.
    for(let i=0;i<6;i++) blk(-1.82+i*.17,0,.94,.07,1.2,.03,gunMetal);
    for(const side of [-1,1]) {
      blk(-1.92,side*.62,.62,.2,.26,.26,soot);
      blk(-1.95,side*.62,.88,.24,.3,.03,steelT);
    }
    for(const n of [-.3,-.05,.2]) blk(-2.0,n,.36,.1,.22,.32,paint(1));

    // Turret: turns about its ring. Its frame shares the hull's pitch.
    const ring=[-.25,0,.95], yaw=(v.turret ?? 0)+(wreck?.55:0), yc=Math.cos(yaw), ys=Math.sin(yaw);
    const shift=wreck?[.25,.35,-.06]:[0,0,0], tilt=wreck?.12:0;
    const TT=(u,n,z)=>{
      const zz=z*Math.cos(tilt)-n*Math.sin(tilt), nn=n*Math.cos(tilt)+z*Math.sin(tilt);
      return P(ring[0]+u*yc-nn*ys+shift[0],ring[1]+u*ys+nn*yc+shift[1],ring[2]+zz+shift[2]);
    };
    const tb=(u,n,z,l,w,h,m,bottom=false)=>cuboid(mesh,TT,u,n,z,l,w,h,m,bottom);
    const tf=(pts,out,m)=>poly(mesh,TT,pts,out,m);
    const lower=[[1.0,-.42],[.55,-.86],[-.75,-.88],[-1.05,-.6],[-1.05,.6],[-.75,.88],[.55,.86],[1.0,.42]];
    const upper=[[.74,-.32],[.4,-.7],[-.7,-.74],[-.96,-.5],[-.96,.5],[-.7,.74],[.4,.7],[.74,.32]];
    for(let i=0;i<8;i++) {
      const j=(i+1)%8, a=lower[i], b=lower[j], c=upper[j], d=upper[i];
      const mid=[(a[0]+b[0])/2+.05,(a[1]+b[1])/2];
      tf([[a[0],a[1],0],[b[0],b[1],0],[c[0],c[1],.46],[d[0],d[1],.46]],[mid[0],mid[1],.4],paint(i));
    }
    tf(upper.map(([u,n])=>[u,n,.46]),[0,0,1],paint(2));
    // Bustle rack at the back with a rolled tarpaulin and crates.
    tb(-1.2,0,.12,.34,1.3,.04,gunMetal);
    for(const n of [-.62,.62]) tb(-1.36,n,.16,.04,.04,.3,gunMetal);
    tb(-1.36,0,.42,.04,1.28,.04,gunMetal);
    tb(-1.2,-.3,.16,.28,.5,.22,sand); tb(-1.2,.32,.16,.28,.46,.18,paint(1));
    // Commander's cupola and open hatch, with the hero looking out.
    lathe(mesh,...TT(-.35,.38,.46).slice(0,2),TT(-.35,.38,.46)[2],[[0,.26],[.2,.24]],8,paint(3));
    tb(-.62,.38,.66,.06,.5,.42,paint(1));
    if(v.occupied && !wreck) {
      tb(-.33,.38,.6,.2,.2,.24,skin);
      tb(-.33,.38,.82,.28,.28,.1,helmet);
      tb(-.33,.38,.6,.3,.34,.08,mat([70,110,150],{sculpture:true}));
    }
    tb(-.1,.38,.66,.5,.04,.04,gunMetal);
    tb(.15,-.36,.46,.3,.22,.18,gunMetal); tb(.31,-.36,.52,.02,.16,.08,glassT);
    // Smoke dischargers on the cheeks.
    for(const side of [-1,1]) for(let i=0;i<3;i++) tb(.42-i*.1,side*.78,.24,.08,.08,.14,gunMetal);
    // Radio aerial: leans back when the tank pulls away.
    {
      const sway=wreck?0:clamp(-(v.pitch ?? 0)*6+(v.rock ?? 0)*.4,-.5,.5);
      let p0=[-.85,-.55,.46];
      for(let i=0;i<4;i++) {
        const p1=[p0[0]-sway*.12*(i+1),p0[1],p0[2]+.36];
        tb((p0[0]+p1[0])/2,p0[1],p0[2],.025+Math.abs(p1[0]-p0[0]),.025,.36,black);
        p0=p1;
      }
    }
    // Mantlet and gun: a sleeved barrel with a fume extractor and muzzle brake.
    tb(1.05,0,.06,.24,.66,.36,gunMetal);
    const back=wreck?0:(v.recoil ?? 0)*.42, droop=wreck?-.12:0;
    const barrel=(u0,u1,r,m)=>{
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4, b=(i+1)*Math.PI/4, at=(u,t)=>[u-back,Math.cos(t)*r,.24+Math.sin(t)*r+(u-1.1)*droop];
        tf([at(u0,a),at(u1,a),at(u1,b),at(u0,b)],[0,Math.cos((a+b)/2),Math.sin((a+b)/2)],m);
      }
    };
    barrel(1.15,2.05,.1,paint(0)); barrel(2.05,2.4,.13,paint(5)); barrel(2.4,3.2,.075,gunMetal); barrel(3.2,3.42,.105,gunMetal);
    {
      const cap=[];
      for(let i=0;i<8;i++) cap.push([3.42-back,Math.cos(i*Math.PI/4)*.105,.24+Math.sin(i*Math.PI/4)*.105+(3.42-1.1)*droop]);
      tf(cap,[1,0,0],black);
    }
    // Muzzle flash.
    if(!wreck && (v.flash ?? 0)>0) {
      const f=v.flash/.14, u=3.5;
      tb(u+.3*f,0,.24-.2*f,.6*f+.1,.4*f+.1,.4*f+.1,flashA);
      tb(u+.55*f,0,.24-.12*f,.5*f,.18*f+.05,.24*f+.05,flashB);
      for(const side of [-1,1]) tb(u-.05,side*.32*f,.2,.18,.4*f,.12,flashB);
    }
    return mesh;
  }

  return {pad,hole,post,sites,bay,spec,centre,console:console_,build,draw,create,reset,step,open,canOpen,isOpen,inHole,
    note,model,tankModel,DEPTH};
})();
