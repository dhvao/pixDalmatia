"use strict";

// Roman Split: Diocletian's palace as a small sealed realm of its own. It uses
// the same tile coordinates as modern Split, so the Palace Key turns one into
// the other without the hero or the camera moving (rift.js, game.js).
//
// Plan: everything inside the outer wall starts built up, then lanes and courts
// are carved out of it. The palace walls keep their modern line (x 24–66,
// y 12–45) and the Peristil is widened into the central arena.
const RomanSplit=(()=>{
  const {box,lathe,surface,noise}=World;
  const west=10, north=-2, width=70, height=58;
  // The line the realm is sealed along (the middle of the outer wall) and the
  // height of that wall on each side. The seaward sides are cut low so that
  // they never hide the hero from the south-eastern camera.
  const perimeter={x0:13.5,y0:1.5,x1:75.5,y1:53.5,z:{north:2.3,west:2.3,east:1.15,south:.75}};

  const grid=Array.from({length:height},()=>Array(width).fill(" "));
  const set=(x,y,w,d,code)=>{ for(let row=y;row<y+d;row++) grid[row-north].fill(code,x-west,x-west+w); };
  const at=(x,y)=>grid[y-north]?.[x-west] ?? " ";

  set(13,1,63,53,"h");
  // Outer lanes: a ring that runs from the forecourt round to the landing.
  set(15,6,3,44,"p"); set(71,6,3,44,"p");
  set(15,6,59,3,"p"); set(15,47,59,3,"p");
  // Palace walls and corner towers. The axial streets cut the gates below.
  set(24,12,43,1,"m"); set(24,45,43,1,"m"); set(24,13,1,32,"m"); set(66,13,1,32,"m");
  for(const [x,y] of [[23,11],[65,11],[23,44],[65,44]]) set(x,y,3,3,"m");
  // Courts: Golden Gate forecourt, towards the Pjaca, towards the Pazar, and
  // the two small courts off the outer lanes.
  set(34,3,23,9,"q");
  set(14,19,9,11,"q"); set(68,19,7,12,"q");
  set(14,35,8,7,"q"); set(68,37,7,7,"q");
  // Decumanus (Iron Gate to Silver Gate) and cardo (Golden Gate to the arena).
  set(14,22,61,4,"s"); set(43,9,4,17,"s");
  // The Peristil, widened into the arena.
  set(36,26,17,14,"q");
  // The way to the Bronze Gate, the landing outside it and the water.
  set(43,40,4,7,"s"); set(34,46,23,5,"k");
  set(28,51,35,2,"~"); set(42,51,6,2,"k");
  // Jupiter's court (west) and the mausoleum court (east), each with a way to
  // the arena and another to the decumanus, so no court is a dead end.
  set(26,28,9,14,"q"); set(35,33,1,3,"q"); set(30,26,3,2,"s");
  set(54,27,11,15,"q"); set(53,32,1,3,"q"); set(57,26,3,1,"s");
  set(42,40,6,5,"s");
  set(39,40,3,2,"q"); set(48,40,1,2,"q");
  set(26,42,17,3,"q"); set(48,42,17,3,"q");
  // Two garden courts in the northern quarter, between cardo and decumanus.
  set(28,15,11,5,"q"); set(39,16,4,2,"s"); set(31,20,3,2,"s");
  set(51,15,11,5,"q"); set(47,16,4,2,"s"); set(56,20,3,2,"s");
  // The outer wall, drawn last so nothing carved above can open it.
  set(13,1,63,1,"m"); set(13,53,63,1,"m"); set(13,1,1,53,"m"); set(75,1,1,53,"m");

  // ---- solid things --------------------------------------------------------
  const props=[];
  function place(type,x,y,w,d,variant=0) {
    props.push({type,x,y,w,d,variant});
    set(x,y,w,d,"c");
  }
  const decor=(type,x,y,w,d,variant=0)=>props.push({type,x,y,w,d,variant});

  place("palaceKeyhole",44,32,1,1);
  // The two statues' stands, either side of where Diocletian rises.
  place("sphinxDais",44,26,3,2);
  place("bishopPlinth",36,34,3,1);
  decor("rosette",42,28,5,5);
  // Peristil: a colonnade down each long side and the protiron across the south.
  // A lintel and the columns under it are one thing, so nothing is left hanging.
  for(const x of [37,51]) {
    place("column",x,36,1,1);
    decor("romanColonnade",x,28,1,4); set(x,28,1,1,"c"); set(x,31,1,1,"c");
  }
  decor("romanProtiron",40,39,10,1);
  for(const x of [40,42,47,49]) set(x,39,1,1,"c");
  place("temple",27,32,5,5);
  decor("romanTemplePorch",32,32,2,5);
  set(32,33,1,3,"c");
  place("romanShrine",27,28,2,2);
  place("romanShrine",31,28,2,2,1);
  decor("rosette",33,33,2,2,1);
  place("mausoleum",56,30,7,7);
  decor("rosette",54,33,2,2,1);
  // Service and guard ranges, with sheltered walks facing the courts.
  for(const [x,y,w,v] of [[28,13,11,0],[51,13,11,1],[27,20,4,0],[34,20,5,0],[51,20,5,1],[59,20,4,1]])
    place("romanRange",x,y,w,2,v);
  decor("rosette",32,15,3,3);
  decor("rosette",54,15,3,3);
  place("fountain",33,16,2,2);

  // The play map folds the lower passage and imperial rooms into one level.
  decor("vestibule",42,40,6,5,1);
  decor("rosette",43,41,4,3);
  for(const x of [42,47]) set(x,41,1,3,"c");
  for(const y of [40,44]) for(const x of [43,46]) set(x,y,1,1,"c");
  place("romanBaths",30,42,9,3);
  place("romanDining",55,40,8,4);
  for(const [x,w] of [[26,4],[49,5],[63,2]]) {
    decor("romanGallery",x,44,w,1);
    for(let u=0;u<w;u++) set(x+u,44,1,1,"c");
  }
  decor("rosette",43,5,5,5);
  place("plinth",38,5,1,1); place("plinth",51,5,1,1);
  for(const [x,y,v] of [[37,9,0],[51,9,1],[16,19,2],[16,28,0],[69,19,1],[69,28,2],[36,46,2],[51,46,0]])
    place("stall",x,y,3,2,v);
  place("olive",29,16,2,2); place("olive",59,16,2,2);
  place("fountain",18,37,2,2); place("fountain",71,39,2,2);
  for(const [x,y] of [[35,17],[53,17],[62,29],[27,40]]) place("bench",x,y,2,1);
  for(const [x,y,v] of [[33,51,3],[55,51,1]]) decor("boat",x,y,4,2,v);
  // Fire bowls mark the gates, the arena corners and the ends of the courts.
  const braziers=[[36,26],[52,26],[36,39],[52,39],[41,11],[48,11],[41,46],[48,46],[34,3],[56,3],
    [34,11],[56,11],[14,19],[14,29],[74,19],[74,30],[26,41],[64,27],[64,41],[34,50],[56,50],[15,6],[73,6],[15,49],[73,49]];
  for(const [x,y] of braziers) place("brazier",x,y,1,1);

  // The gates and walls of the palace itself.
  decor("romanGate",42,12,6,1,0); decor("romanGate",42,45,6,1,2);
  decor("romanGate",24,21,1,6,1); decor("romanGate",66,21,1,6,1);
  for(const [x,w] of [[26,16],[48,17]]) { decor("palaceWall",x,12,w,1,32); decor("palaceWall",x,45,w,1,15); }
  for(const [y,d] of [[14,7],[27,17]]) { decor("palaceWall",24,y,1,d,24); decor("palaceWall",66,y,1,d,17); }
  for(const [x,y,h] of [[23,11,42],[65,11,42],[23,44,26],[65,44,26]]) decor("romanTower",x,y,3,3,h);
  decor("sealWall",13,1,63,1,23); decor("sealWall",13,2,1,51,23);
  decor("sealWall",75,2,1,51,11); decor("sealWall",13,53,63,1,7);
  // Imperial cloth on the walls that face the camera.
  const banners=[...[28,34,53,59].map(x=>({x,y:12,d:1})),...[20,26,62,68].map(x=>({x,y:1,d:1}))];

  // Houses: the built-up cells, cut into blocks of at most 4 × 3.
  {
    const taken=new Set(), free=(x,y)=>at(x,y)==="h" && !taken.has(x+","+y);
    // A block stays low if the hero could walk just behind it, out of sight.
    const open=(x,y)=>"pqsk".includes(at(x,y));
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;x++) {
      if(!free(x,y)) continue;
      let w=1, d=1;
      while(w<4 && free(x+w,y)) w++;
      const row=r=>Array.from({length:w},(_,i)=>free(x+i,r)).every(Boolean);
      while(d<3 && row(y+d)) d++;
      for(let j=0;j<d;j++) for(let i=0;i<w;i++) taken.add((x+i)+","+(y+j));
      let hides=false;
      for(let k=1;k<=3;k++) {
        for(let i=0;i<w;i++) hides ||= open(x+i-k,y-k) || open(x+i,y-k);
        for(let j=0;j<d;j++) hides ||= open(x-k,y+j-k) || open(x-k,y+j);
      }
      decor("domus",x,y,w,d,hides?0:1);
    }
  }

  const rows=grid.map(row=>row.join(""));
  const original=rows.slice();
  const tile=(x,y)=>rows[y-north]?.[x-west] ?? " ";
  // Ground a standing colossus fills (diocletian.js).
  const blocked=new Set();
  const block=cells=>{ blocked.clear(); for(const [x,y] of cells) blocked.add(y*1000+x); };
  const walkable=(x,y)=>"pqskx".includes(tile(x,y)) && !blocked.has(y*1000+x);
  const {canTravel,standingPoint,route}=World.walking({width,walkable});

  // Rubble (demolition.js) opens ground, but never the seal or the water.
  const inside=(x,y)=>x>13 && x<75 && y>1 && y<53;
  function setTiles(x,y,w,d,code) {
    for(let row=y;row<y+d;row++) for(let col=x;col<x+w;col++) {
      if(!inside(col,row) || tile(col,row)==="~") continue;
      const line=rows[row-north];
      rows[row-north]=line.slice(0,col-west)+code+line.slice(col-west+1);
    }
  }
  const restoreTiles=()=>{ original.forEach((line,i)=>{ rows[i]=line; }); };

  const court=(name,title,approach,bounds)=>({name,title,approach,bounds,mapOverview:true});
  const sites=[
    court("Peristil arena","Peristil · Arena",[44,30],[36,26,53,40]),
    court("Golden Gate forecourt","Golden Gate · Northern forecourt",[45,9],[34,3,57,12]),
    court("West court","Iron Gate · West court, towards the Pjaca",[19,24],[14,19,23,30]),
    court("East market","Silver Gate · East market, towards the Pazar",[71,24],[68,19,75,31]),
    court("Guard quarters","North-west court · Guard quarters",[38,16],[27,13,42,22]),
    court("Service court","North-east court · Palace stores",[51,16],[49,13,63,22]),
    court("Jupiter’s court","Temple of Jupiter · West court",[34,34],[26,28,36,42]),
    court("Mausoleum court","Mausoleum of Diocletian · East court",[55,39],[54,27,65,42]),
    court("Imperial Vestibule","Vestibule · Imperial residence",[44,42],[42,40,48,45]),
    court("Western baths","Thermae · Imperial baths",[40,43],[26,42,42,45]),
    court("Imperial dining hall","Triclinium · Imperial dining hall",[54,43],[48,42,65,45]),
    court("Bronze Gate landing","Bronze Gate · Landing",[45,49],[34,46,57,53])
  ];
  const realm={name:"Roman Split"};
  function roomAt(x,y) {
    return sites.find(({bounds:[l,t,r,b]})=>x>=l && x<r && y>=t && y<b) ?? realm;
  }

  const palacePeople=[
    [43.3,14.5,.2,"guard",0],[46.7,14.5,-.3,"guard",1],
    [37.5,16.5,1,"guard",2],[56.5,18.5,.65,"porter",0],
    [58.5,16.5,2.5,"porter",1],[34.6,34.5,Math.PI/2,"attendant",0],
    [54.65,34.6,-Math.PI/2,"attendant",1],[41.4,43.1,-.7,"porter",2],
    [54.2,43.55,-1.2,"attendant",2],[50.4,46.6,.85,"guard",1]
  ].map(([x,y,angle,palaceRole,variant])=>({x,y,angle,palaceRole,variant,citizen:true,fall:.46}));

  const flames=braziers.map(([x,y])=>({x:x+.5,y:y+.5}));

  // ---- art -----------------------------------------------------------------
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glow=color=>({color,texture:"fine",lit:true});
  // Sun-warmed Brač limestone, ochre plaster and terracotta.
  const paving={p:mat([186,150,108],"pavers"),q:mat([200,168,124],"pavers"),
    s:mat([214,184,138],"pavers"),k:mat([162,134,100],"ashlar")};
  const stone=mat([214,180,128],"ashlar"), coping=mat([242,216,164],"ashlar"), footing=mat([138,108,78],"ashlar");
  const shade=mat([92,70,58]), water=mat([52,112,128],"adriatic");
  const plaster=[mat([226,176,120],"stucco"),mat([214,154,104],"stucco"),mat([236,204,148],"stucco"),mat([196,128,92],"stucco")];
  const tiles=[mat([188,92,56],"pantile"),mat([170,78,50],"pantile"),mat([204,108,62],"pantile")];
  const porphyry=mat([142,66,72],"ashlar"), bronze=mat([150,112,62]), gold=mat([236,184,88]);
  const crimson=mat([168,42,50]), purple=mat([104,48,100]);
  const embers=glow([255,128,40]), flame=glow([255,196,86]);

  function ground(mesh) {
    // Solid things stand on the same limestone as the lane beside them.
    const look=(x,y)=>{
      const code=tile(x,y);
      return code===" " ? null : code==="~" ? "~" : paving[code] ? code : "p";
    };
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;) {
      const code=look(x,y);
      let end=x+1;
      while(end<west+width && look(end,y)===code) end++;
      if(code==="~") surface(mesh,[[x,y,-.14],[end,y,-.14],[end,y+1,-.14],[x,y+1,-.14]],water);
      else if(code) box(mesh,(x+end)/2,y+.5,-.32,end-x,1,.37,paving[code]);
      x=end;
    }
  }

  // Merlons along the top of a wall that runs east–west or north–south.
  function crenels(mesh,x,y,w,d,z) {
    const along=w>=d, length=along?w:d;
    for(let i=.5;i<length;i+=1.5)
      box(mesh,along?x+i:x+w/2,along?y+d/2:y+i,z,along?.6:w+.08,along?d+.08:.6,.26,coping);
  }
  function palaceWall(mesh,{x,y,w,d,variant}) {
    const h=variant/10, cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,.05,w,d,h,stone);
    box(mesh,cx,cy,.05,w+.1,d+.1,.18,footing);
    box(mesh,cx,cy,h+.05,w+.12,d+.12,.14,coping);
    crenels(mesh,x,y,w,d,h+.19);
    for(const cloth of banners) if(cloth.y===y && cloth.x>=x && cloth.x<x+w && d===1) banner(mesh,cloth);
    // Arched windows on the faces the camera sees.
    if(h<1.4) return;
    const along=w>d, length=along?w:d;
    for(let i=1;i<length-.5;i+=2) {
      const z=h*.46, tall=Math.min(.85,h*.34);
      if(along) {
        box(mesh,x+i,y+d+.02,z,.56,.05,tall,shade);
        box(mesh,x+i,y+d+.04,z+tall,.76,.08,.12,coping);
      } else {
        box(mesh,x+w+.02,y+i,z,.05,.5,tall,shade);
        box(mesh,x+w+.04,y+i,z+tall,.08,.7,.12,coping);
      }
    }
  }
  function romanTower(mesh,{x,y,w,d,variant}) {
    const h=variant/10, cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,.05,w,d,h,stone);
    for(const z of [h*.55,h]) box(mesh,cx,cy,z,w+.18,d+.18,.16,coping);
    for(const [dx,dy] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]])
      box(mesh,cx+dx*1.2,cy+dy*1.2,h+.16,.55,.55,.34,coping);
    for(const dx of [-.6,.6]) {
      box(mesh,cx+dx,y+d+.02,h*.68,.3,.05,h*.2,shade);
      box(mesh,x+w+.02,cy+dx,h*.68,.05,.3,h*.2,shade);
    }
  }
  function domus(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2, seed=noise(x,y,57);
    const h=variant ? 1.35+seed*.8 : .62+seed*.34;
    const wall=plaster[Math.floor(noise(x,y,11)*plaster.length)];
    const roofing=tiles[Math.floor(noise(x,y,23)*tiles.length)];
    box(mesh,cx,cy,.05,w-.08,d-.08,h,wall);
    box(mesh,cx,cy,.05,w-.02,d-.02,.14,footing);
    // A shallow hip roof with its ridge along the longer side.
    const top=h+.05, rise=Math.min(w,d)*(variant?.26:.14), e=.04;
    const a=[x+e,y+e,top], b=[x+w-e,y+e,top], c=[x+w-e,y+d-e,top], f=[x+e,y+d-e,top];
    const run=Math.min(w,d)/2;
    const p=w>=d ? [x+run,cy,top+rise] : [cx,y+run,top+rise];
    const q=w>=d ? [x+w-run,cy,top+rise] : [cx,y+d-run,top+rise];
    if(w>=d) {
      surface(mesh,[a,b,q,p],roofing); surface(mesh,[p,q,c,f],roofing);
      surface(mesh,[a,p,f,f],roofing,.92); surface(mesh,[b,c,q,q],roofing,.92);
    } else {
      surface(mesh,[a,p,q,f],roofing,.92); surface(mesh,[b,c,q,p],roofing,.92);
      surface(mesh,[a,b,p,p],roofing); surface(mesh,[f,q,c,c],roofing);
    }
    // A door and shuttered windows on the two faces in view.
    const front=y+d-.03;
    box(mesh,x+.5,front,.1,.34,.05,Math.min(.55,h-.12),shade);
    if(h>1) for(let i=1;i<w;i++) box(mesh,x+i+.5,front,h*.56,.26,.05,.28,shade);
    if(h>1) for(let j=0;j<d;j++) box(mesh,x+w-.03,y+j+.5,h*.56,.05,.26,.28,shade);
  }
  function mausoleum(mesh,{x,y,w,d}) {
    // The octagon before it became a cathedral: no tower, no cross.
    const cx=x+w/2, cy=y+d/2, eight=Math.PI/8;
    lathe(mesh,cx,cy,.05,[[0,3.35],[.2,3.35],[.21,3.12],[.42,3.12]],8,footing,eight);
    lathe(mesh,cx,cy,.47,[[0,2.25],[2.85,2.25],[2.97,2.4],[3.1,2.4]],8,stone,eight);
    for(let i=0;i<16;i++) {
      const a=(i+.5)*eight, px=cx+2.84*Math.cos(a), py=cy+2.84*Math.sin(a);
      lathe(mesh,px,py,.47,[[0,.2],[.12,.13],[1.72,.11],[1.88,.19]],7,porphyry);
    }
    lathe(mesh,cx,cy,2.35,[[0,3.05],[.15,3.05],[.52,2.3]],8,tiles[1],eight);
    lathe(mesh,cx,cy,3.57,[[0,2.52],[.16,2.52],[1.35,.16]],8,tiles[0],eight);
    lathe(mesh,cx,cy,4.9,[[0,.12],[.16,.24],[.36,.2],[.48,.05]],8,gold);
    // The entrance faces west towards the Peristil.
    box(mesh,cx-2.10,cy,.47,.21,1.16,1.60,shade);
    box(mesh,cx-2.24,cy,2.05,.34,1.54,.18,coping);
    for(const dy of [-.65,.65]) box(mesh,cx-2.23,cy+dy,.47,.25,.18,1.61,coping);
    for(let i=0;i<3;i++) box(mesh,cx-3.12+i*.16,cy,.05,.68,1.62,.15*(i+1),coping);
  }
  function romanTemplePorch(mesh,{x,y}) {
    const cy=y+2.5;
    box(mesh,x+.7,cy,.05,2.1,3.4,.56,stone);
    for(let i=0;i<3;i++) box(mesh,x+1.73-i*.23,cy,.05,.30,3.4,.18*(i+1),coping);
    for(const dy of [-1.36,-.45,.45,1.36])
      lathe(mesh,x+.35,cy+dy,.61,[[0,.15],[.15,.12],[2.36,.10],[2.53,.17]],8,coping);
    box(mesh,x+.16,cy,3.14,1.08,3.45,.26,coping);
    for(const side of [-1,1]) {
      const edge=cy+side*1.67;
      const face=[[x-.38,edge,3.40],[x+.7,edge,3.40],[x+.7,cy,4.22],[x-.38,cy,4.22]];
      surface(mesh,side<0?face.reverse():face,tiles[2]);
    }
    surface(mesh,[[x+.7,cy-1.67,3.4],[x+.7,cy+1.67,3.4],[x+.7,cy,4.22],[x+.7,cy,4.22]],stone);
  }
  function romanShrine(mesh,{x,y,variant}) {
    const cx=x+1,cy=y+1;
    lathe(mesh,cx,cy,.05,[[0,.94],[.14,.94],[.16,.84],[.28,.81]],16,coping);
    lathe(mesh,cx,cy,.33,[[0,.44],[1.12,.44]],12,stone);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      lathe(mesh,cx+.64*Math.cos(a),cy+.64*Math.sin(a),.33,
        [[0,.10],[.1,.072],[1.13,.062],[1.21,.104]],7,variant?porphyry:coping);
    }
    lathe(mesh,cx,cy,1.54,[[0,.77],[.15,.77],[.18,.82],[.32,.80],[.61,.57],[.81,.06]],16,tiles[variant]);
    lathe(mesh,cx,cy,2.35,[[0,.12],[.14,.08],[.21,.025]],8,bronze);
  }
  function romanRange(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2,cy=y+d/2;
    box(mesh,cx,y+.53,.05,w-.12,.98,1.82,plaster[variant]);
    box(mesh,cx,cy,.05,w,d,.12,footing);
    for(let u=.55;u<w;u+=1.18) {
      lathe(mesh,x+u,y+d-.28,.13,[[0,.15],[.12,.095],[1.6,.077],[1.72,.14]],7,coping);
      box(mesh,x+u,cy,1.91,.09,d,.14,footing);
    }
    box(mesh,cx,y+d-.28,1.84,w,.35,.16,stone);
    surface(mesh,[[x,y,2.40],[x+w,y,2.40],[x+w,y+d,2.05],[x,y+d,2.05]],tiles[variant]);
  }
  function romanBaths(mesh,{x,y,w,d}) {
    const cx=x+w/2,cy=y+d/2;
    box(mesh,cx,cy,.05,w-.10,d-.12,.16,coping);
    box(mesh,cx,y+.12,.21,w,.24,1.4,stone);
    for(const u of [.12,3.1,6,w-.12]) box(mesh,x+u,cy,.21,.24,d,1.13,stone);
    for(const u of [1.62,4.55]) {
      box(mesh,x+u,cy,.22,2.22,1.82,.07,water);
      for(const side of [-1,1]) box(mesh,x+u+side*1.14,cy,.21,.14,2.02,.27,coping);
      for(const side of [-1,1]) box(mesh,x+u,cy+side*.98,.21,2.41,.17,.27,coping);
      for(let i=0;i<3;i++) box(mesh,x+u-.9+i*.22,cy,.28,.22,1.34,.03*(3-i),stone);
    }
    for(let i=0;i<3;i++) for(let j=0;j<3;j++)
      box(mesh,x+6.55+i*.71,y+.68+j*.71,.22,.68,.68,.016,(i+j)%2?porphyry:coping);
  }
  function romanDining(mesh,{x,y,w,d}) {
    const cx=x+w/2,cy=y+d/2;
    box(mesh,cx,cy,.05,w-.2,d,.22,footing);
    for(const side of [-1,1]) {
      const px=cx+side*2.58;
      lathe(mesh,px,cy,.27,[[0,1.23],[1.34,1.23],[1.45,1.33]],12,stone);
      lathe(mesh,px,cy,1.72,[[0,1.35],[.10,1.35],[.67,.12]],12,tiles[2]);
    }
    lathe(mesh,cx,cy,.27,[[0,2.04],[2.18,2.04],[2.30,2.11]],8,stone,Math.PI/8);
    lathe(mesh,cx,cy,2.57,[[0,2.13],[.10,2.14],[.58,1.77],[1,1.18],[1.25,.47],[1.32,.05]],8,tiles[0],Math.PI/8);
    box(mesh,cx,y+d-.1,.27,1.16,.16,1.57,shade);
    for(const u of [-.72,.72]) lathe(mesh,cx+u,y+d-.04,.27,[[0,.14],[.10,.093],[1.54,.079],[1.67,.14]],8,porphyry);
    box(mesh,cx,y+d-.04,1.94,1.77,.25,.14,coping);
  }
  function romanGallery(mesh,{x,y,w}) {
    box(mesh,x+w/2,y+.76,1.87,w,.32,.18,stone);
    box(mesh,x+w/2,y+.55,2.06,w,1.1,.14,tiles[1]);
    for(let u=.4;u<w;u+=1.05)
      lathe(mesh,x+u,y+.76,.05,[[0,.14],[.13,.10],[1.76,.087],[1.83,.14]],8,coping);
  }
  function romanColonnade(mesh,{x,y,d}) {
    for(const row of [y,y+3]) Dalmatia.draw(mesh,{type:"column",x,y:row,w:1,d:1,variant:0});
    box(mesh,x+.5,y+d/2,2.9,.5,d-.1,.22,coping);
    box(mesh,x+.5,y+d/2,3.12,.66,d,.1,stone);
  }
  function romanProtiron(mesh,{x,y}) {
    const front=y+.5;
    for(const left of [x,x+2,x+7,x+9]) Dalmatia.draw(mesh,{type:"column",x:left,y,w:1,d:1,variant:0});
    for(const left of [x,x+7]) box(mesh,left+1.5,front,2.9,2.55,.5,.24,coping);
    // The open pediment over the way to the Bronze Gate.
    const peak=[x+5,front+.12,4.05];
    for(const [from,to] of [[x+2.6,x+4.1],[x+7.4,x+5.9]]) {
      const a=[from,front+.12,3.14], b=[to,front+.12,3.14];
      surface(mesh,from<to?[a,b,peak,peak]:[b,a,peak,peak],coping);
    }
    box(mesh,x+5,front,4.02,.34,.3,.2,gold);
  }
  function brazier(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5;
    lathe(mesh,cx,cy,.05,[[0,.26],[.12,.22],[.2,.1],[.72,.09],[.82,.17]],8,footing);
    lathe(mesh,cx,cy,.87,[[0,.16],[.22,.34],[.28,.36]],9,bronze);
    box(mesh,cx,cy,1.12,.4,.4,.08,embers);
    box(mesh,cx+.04,cy,1.2,.2,.2,.17,flame);
  }
  function banner(mesh,{x,y,d}) {
    const front=y+d+.04, cloth=(x<34 || x>55)?crimson:purple;
    box(mesh,x+.5,front,1.98,.86,.09,.09,bronze);
    box(mesh,x+.5,front,.86,.66,.05,1.12,cloth);
    box(mesh,x+.5,front+.02,1.34,.3,.05,.3,gold);
    box(mesh,x+.5,front+.02,.98,.66,.05,.08,gold);
  }
  const art={palaceWall,sealWall:palaceWall,romanTower,domus,mausoleum,romanColonnade,romanProtiron,brazier,
    romanTemplePorch,romanShrine,romanRange,romanBaths,romanDining,romanGallery,
    romanGate:(mesh,o)=>Dalmatia.draw(mesh,{...o,type:"gate"})};
  function build() {
    const mesh=[];
    ground(mesh);
    // Each thing knows its faces, so demolition.js can bring it down alone.
    for(const prop of props) {
      const from=mesh.length;
      (art[prop.type] ?? Dalmatia.draw)(mesh,prop);
      prop.faces=[from,mesh.length];
    }
    return mesh;
  }

  const mapColors={p:"#d9bd87",q:"#ecd3a0",s:"#e2c48c",k:"#bba076",h:"#98603f",m:"#6e5a47",x:"#b59a78",
    c:"#a88455","~":"#34717f"," ":"#1a1524"};
  return {width,height,west,north,rows,props,objects:props,setTiles,restoreTiles,block,
    tile,walkable,canTravel,standingPoint,route,roomAt,sites,palacePeople,build,
    start:{x:44.5,y:30.5},perimeter,sealed:true,
    // Bolts and sight lines pass through the ground the monster stands on.
    sightGrid:{walkable:(x,y)=>"pqskx".includes(tile(x,y))},
    // A bowl that has been knocked down has no flame: its tile is rubble.
    get braziers() { return flames.filter(b=>tile(Math.floor(b.x),Math.floor(b.y))==="c"); },
    sunShadows:mesh=>Dalmatia.sunShadows(mesh,width,height,west,north),
    projectileModel:shot=>shot.type==="book"?Grgur.projectile(shot):Items.groundModel(shot),
    mapColors,paperTone:Split.paperTone,background:"#15111f",
    mapName:"Roman Split map",regionName:"ROMAN SPLIT"};
})();
