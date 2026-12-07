"use strict";

// A compact Kaptol square. Keep new plots and their approaches in this file.
const Zagreb=(()=>{
  const width=30, height=26, west=0, north=0;
  const start={x:15.5,y:22.5};
  const arrivalSite={name:"Kaptol",title:"Kaptol · Return to Split",approach:[15,22]};
  const sites=[
    {name:"Zagrebačka katedrala",title:"Zagrebačka katedrala · Zagreb Cathedral",approach:[15,17],bounds:[10,3,21,20]},
    arrivalSite
  ];
  const ground=Array.from({length:height},()=>Array(width).fill("g"));
  const grid=ground.map(row=>row.slice());
  const objects=[];
  function fill(x,y,w,d,code) {
    for(let row=y;row<y+d;row++) {
      ground[row].fill(code,x,x+w);
      grid[row].fill(code,x,x+w);
    }
  }
  function place(type,x,y,w,d,code,variant=0) {
    objects.push({type,x,y,w,d,variant});
    for(let row=y;row<y+d;row++) grid[row].fill(code,x,x+w);
  }

  fill(5,3,20,18,"p");
  fill(8,14,15,10,"q");
  fill(13,21,5,5,"q");
  fill(5,17,20,2,"q");
  place("cathedral",10,4,10,12,"c");
  place("kaptolFountain",6,19,3,3,"c");
  // The chapter palace and the episcopal residence frame the square, with the
  // Stone Gate towers keeping the ceremonial approach open.
  place("palace",5,5,4,8,"h",1);
  place("palace",21,5,4,8,"h",2);
  place("stoneGate",10,18,2,2,"j",0);
  place("stoneGate",19,18,2,2,"j",1);
  for(const [x,y,v] of [[5,14,1],[24,14,3],[23,22,7],[7,23,2]])
    place("streetTree",x,y,1,1,"t",v);
  for(const [x,y] of [[7,15],[22,16],[9,22],[20,22]]) place("bench",x,y,2,1,"m");
  for(const [x,y] of [[9,17],[21,17],[11,23],[19,23]]) place("lanternPost",x,y,1,1,"m");
  place("waypost",17,23,1,1,"m",1);

  const rows=grid.map(row=>row.join(""));
  const tile=(x,y)=>rows[y]?.[x] ?? " ";
  const walkable=(x,y)=>"gpq".includes(tile(x,y));
  const {canTravel,standingPoint,route}=World.walking({width,walkable});

  const {box,lathe,surface}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const limestone=mat([220,209,180],"ashlar"), cream=mat([238,223,192],"ashlar");
  const slate=mat([83,107,112],"stone"), dark=mat([65,89,97]), gold=mat([213,166,72]);
  // The cathedral roof is laid in the alternating green and red tiles of the
  // original, so both colours read from the square and from the air.
  const tileGreen=mat([96,132,104],"pantile"), tileRed=mat([168,96,66],"pantile");
  const tileGreenLit=mat([108,146,114],"pantile"), tileRedLit=mat([184,108,74],"pantile");
  const iron=mat([70,84,81]), voidInk=mat([48,59,58]);

  function cathedral(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    const at=(u,n,z)=>[cx+u,cy+n,z];
    const block=(u,n,z,l,span,h,m)=>box(mesh,...at(u,n,z),l,span,h,m);
    function lancet(u,n,z,width,height,material,east=false) {
      const p=(offset,rise)=>east?at(u,n-offset,z+rise):at(u+offset,n,z+rise);
      const r=width/2, spring=height*.66;
      surface(mesh,[p(r,0),p(-r,0),p(-r,spring),p(r,spring)],material);
      surface(mesh,[p(r,spring),p(-r,spring),p(0,height),p(0,height)],material);
    }
    block(0,-.13,.05,w-.24,d-.24,.24,limestone);
    block(0,-.90,.29,6.35,8.55,4.68,limestone);
    block(0,-4.45,.29,5.42,2.45,4.42,limestone);

    // The nave roof is the famous checkered pattern: green and red tiles in
    // a diamond checker, tiled from each eave up to the ridge.
    function checkeredRoof(side) {
      const eaveU=3.29*side, n0=-5.51, n1=3.58, eaveZ=4.96, ridgeZ=7.00;
      const rows=6, cols=11;
      for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
        const a=n0+(n1-n0)*i/cols, b=n0+(n1-n0)*(i+1)/cols;
        const z0=eaveZ+(ridgeZ-eaveZ)*j/rows, z1=eaveZ+(ridgeZ-eaveZ)*(j+1)/rows;
        const u0=eaveU*(1-j/rows), u1=eaveU*(1-(j+1)/rows);
        const green=(i+j)%2===0, lit=(i-j)%3===0;
        const m=green?(lit?tileGreenLit:tileGreen):(lit?tileRedLit:tileRed);
        if(side>0) surface(mesh,[at(u0,a,z0),at(u0,b,z0),at(u1,b,z1),at(u1,a,z1)],m);
        else surface(mesh,[at(u0,b,z0),at(u0,a,z0),at(u1,a,z1),at(u1,b,z1)],m);
      }
    }
    checkeredRoof(1);
    checkeredRoof(-1);
    // A slim ridge course caps the two slopes.
    block(0,-.965,6.96,.16,9.09,.10,slate);
    // Gable ends close the roof over the nave.
    surface(mesh,[at(3.29,3.58,4.96),at(-3.29,3.58,4.96),at(0,3.58,7.00),at(0,3.58,7.00)],cream);
    surface(mesh,[at(3.29,-5.51,4.96),at(-3.29,-5.51,4.96),at(0,-5.51,7.00),at(0,-5.51,7.00)],limestone);

    for(const u of [-3.73,3.73]) block(u,-.90,.29,1.91,8.60,2.75,limestone);
    // The aisles carry their own sloping tile roofs, checked like the nave so
    // the whole silhouette reads in the same green and red from every side.
    for(const side of [1,-1]) {
      const uo=4.80*side, ui=3.175*side, ze=3.14, zi=4.30;
      const n0=-5.28, n1=3.48, bands=3, sections=7;
      for(let i=0;i<bands;i++) for(let k=0;k<sections;k++) {
        const a=n0+(n1-n0)*k/sections, b=n0+(n1-n0)*(k+1)/sections;
        const za=ze+(zi-ze)*i/bands, zb=ze+(zi-ze)*(i+1)/bands;
        const ua=uo+(ui-uo)*i/bands, ub=uo+(ui-uo)*(i+1)/bands;
        const green=(i+k)%2===0, lit=(i+k)%5===0;
        const m=green?(lit?tileGreenLit:tileGreen):(lit?tileRedLit:tileRed);
        if(side>0) surface(mesh,[at(ua,a,za),at(ua,b,za),at(ub,b,zb),at(ub,a,zb)],m);
        else surface(mesh,[at(ua,b,za),at(ua,a,za),at(ub,a,zb),at(ub,b,zb)],m);
      }
    }
    for(const n of [-4.4,-2.6,-.8,1,2.8]) {
      block(4.68,n,.28,.42,.38,2.63,cream);
      block(4.73,n,.31,.53,.56,.69,cream);
      lancet(3.18,n+.65,3.35,.66,.88,dark,true);
    }
    for(const n of [-3.55,-1.75,.05,1.85]) lancet(4.693,n,1.10,.67,1.35,dark,true);

    block(0,4.06,.29,4.56,1.62,4.68,cream);
    const front=4.882;
    lancet(0,front,.33,2.36,2.83,limestone);
    lancet(0,front+.02,.34,1.69,2.37,dark);
    block(0,front+.043,.35,.061,.05,1.65,gold);
    const rose=(u,z)=>at(u,front+.026,z);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6, b=(i+1)*Math.PI/6;
      surface(mesh,[rose(0,3.61),rose(.63*Math.cos(b),3.61+.63*Math.sin(b)),
        rose(.63*Math.cos(a),3.61+.63*Math.sin(a)),rose(0,3.61)],i%2?dark:slate);
    }
    surface(mesh,[at(2.25,front,4.95),at(-2.25,front,4.95),at(0,front,6.39),at(0,front,6.39)],cream);
    for(const side of [-1,1]) {
      const u=side*3.08, n=4.00;
      block(u,n,.29,2.77,3.37,6.72,limestone);
      for(const z of [.44,2.95,5.01,6.90]) block(u,n,z,2.88,3.46,.12,cream);
      for(const offset of [-.85,.85]) block(u+offset,n+1.60,.45,.22,.23,6.61,cream);
      for(const z of [1.05,3.30,5.29]) lancet(u,n+1.695,z,z>5?1.15:.72,1.40,dark);
      // Tiered neo-Gothic spire: a steep pyramid, then a slender needle and a
      // gold cross, with small pinnacles holding the corners.
      lathe(mesh,cx+u,cy+n,7.00,[[0,1.42],[.24,1.42],[.40,1.20],[.90,1.02]],8,cream);
      lathe(mesh,cx+u,cy+n,7.86,[[0,1.04],[1.02,.86],[2.10,.55],[3.30,.26],[4.10,.07]],8,cream);
      lathe(mesh,cx+u,cy+n,11.92,[[0,.10],[.52,.045]],8,cream);
      for(const du of [-.94,.94]) for(const dn of [-1.14,1.14]) {
        lathe(mesh,cx+u+du,cy+n+dn,6.93,[[0,.26],[.34,.26],[.52,.17],[1.32,.05]],6,limestone);
        block(u+du,n+dn,8.22,.05,.05,.24,gold);
      }
      block(u,n,12.40,.07,.07,.62,gold);
      block(u,n,12.62,.36,.074,.068,gold);
    }
  }

  function fountain(mesh,{x,y,w,d}) {
    const cx=x+w/2,cy=y+d/2;
    lathe(mesh,cx,cy,.05,[[0,1.40],[.16,1.40],[.30,1.25]],12,limestone);
    lathe(mesh,cx,cy,.35,[[0,1.19],[.04,1.18]],12,mat([76,146,155]));
    lathe(mesh,cx,cy,.42,[[0,.37],[.18,.37],[.22,.19],[1.72,.13],[1.82,.27],[2.03,.06]],12,gold);
  }

  // A Kaptol chapter palace: plastered walls on a stone socle, arched window
  // rows and a hipped tile roof, matching the residential range in the photo.
  function palace(mesh,{x,y,w,d,variant:v}) {
    const cx=x+w/2,cy=y+d/2, h=4.32, eaves=h+.14;
    const plaster=v%2?mat([232,214,180],"stucco"):mat([224,203,166],"stucco");
    box(mesh,cx,cy,.05,w-.04,d-.04,.30,limestone);
    box(mesh,cx,cy,.30,w-.06,d-.06,h-.30,plaster);
    box(mesh,cx,cy,h-.12,w+.02,d+.02,.14,cream);
    // Hipped roof with a short ridge.
    const rx=Math.max(0,(w-d)/2), ry=Math.max(0,(d-w)/2);
    const l=[cx-rx,cy-ry,eaves+1.05], r=[cx+rx,cy+ry,eaves+1.05];
    const a=[cx-w/2-.12,cy-d/2-.12,eaves], b=[cx+w/2+.12,cy-d/2-.12,eaves];
    const c=[cx+w/2+.12,cy+d/2+.12,eaves], e=[cx-w/2-.12,cy+d/2+.12,eaves];
    if(w>=d) {
      surface(mesh,[a,b,r,l],tileRed); surface(mesh,[b,c,r,r],tileRed);
      surface(mesh,[c,e,l,r],tileRed); surface(mesh,[e,a,l,l],tileRed);
    } else {
      surface(mesh,[a,b,l,l],tileRed); surface(mesh,[b,c,r,l],tileRed);
      surface(mesh,[c,e,r,r],tileRed); surface(mesh,[e,a,l,r],tileRed);
    }
    box(mesh,cx,cy,eaves+1.0,rx*2+.1,ry*2+.1,.10,tileRedLit,1.1);
    // Arched windows on the square-facing sides, two storeys deep.
    function windows(axis,count) {
      const span=axis==="south"?w:d;
      for(let i=0;i<count;i++) {
        const u=span*((i+.5)/count-.5);
        for(const z of [1.02,2.72]) {
          if(axis==="south") {
            box(mesh,cx+u,cy+d/2+.015,z,.42,.06,.62,voidInk);
            box(mesh,cx+u,cy+d/2+.03,z+.60,.56,.05,.10,cream);
          } else {
            box(mesh,cx+w/2+.015,cy+u,z,.06,.42,.62,voidInk);
            box(mesh,cx+w/2+.03,cy+u,z+.60,.05,.56,.10,cream);
          }
        }
      }
    }
    windows("south",Math.max(2,Math.floor(w)));
    windows(v%2?"east":"west",Math.max(2,Math.floor(d)));
    // A chimney keeps the roofline varied.
    const sx=cx+(v%2?.24:-.28)*w, sy=cy-.16*d;
    box(mesh,sx,sy,eaves+.55,.34,.34,.94,plaster);
    box(mesh,sx,sy,eaves+1.47,.46,.46,.12,tileRed);
  }

  // The Stone Gate towers flanking the close: round shafts with conical caps.
  function stoneGate(mesh,{x,y,w,d,variant:v}) {
    const cx=x+w/2,cy=y+d/2;
    lathe(mesh,cx,cy,.05,[[0,1.02],[.34,1.02],[.42,.88],[3.30,.80]],10,limestone);
    for(const z of [1.20,2.42]) lathe(mesh,cx,cy,z,[[0,.86],[.14,.86]],10,cream);
    lathe(mesh,cx,cy,3.30,[[0,.98],[.20,.98],[.30,.84],[.52,.84]],10,cream);
    lathe(mesh,cx,cy,3.78,[[0,.94],[.90,.52],[2.02,.10],[2.30,.03]],10,tileRed);
    lathe(mesh,cx,cy,6.02,[[0,.09],[.30,.045]],8,gold);
    // A slit window faces the square.
    box(mesh,cx,cy+(v?1:-1)*.81,1.86,.16,.06,.52,voidInk);
  }

  function build() {
    const mesh=[];
    box(mesh,width/2,height/2,-.69,width,height,.37,mat([125,120,99],"earth"));
    Dalmatia.ground(mesh,ground,west,north,{shoreline:false});
    for(const prop of objects) {
      if(prop.type==="cathedral") cathedral(mesh,prop);
      else if(prop.type==="kaptolFountain") fountain(mesh,prop);
      else if(prop.type==="palace") palace(mesh,prop);
      else if(prop.type==="stoneGate") stoneGate(mesh,prop);
      else Dalmatia.draw(mesh,prop);
    }
    return mesh;
  }

  function roomAt(x,y) {
    for(const site of sites) {
      if(!site.bounds) continue;
      const [l,t,r,b]=site.bounds;
      if(x>=l && x<r && y>=t && y<b) return site;
    }
    return arrivalSite;
  }

  const mapColors={...Split.mapColors,g:"#8ca589",q:"#e0caa6",c:"#a4896b"};
  return {width,height,west,north,rows,tile,walkable,canTravel,standingPoint,route,roomAt,start,sites,mapColors,build,
    sunShadows:mesh=>Dalmatia.sunShadows(mesh,width,height,west,north),
    paperTone:Split.paperTone,background:"#738c7e",cameraFrame:[.35,.74],mapName:"Zagreb map",regionName:"ZAGREB"};
})();
