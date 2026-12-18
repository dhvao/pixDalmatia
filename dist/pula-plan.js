"use strict";

// Ancient Pula (Pietas Julia): the ground plan, after the real city. North is -y
// (up on the map), so on screen north points up and to the right.
//
// The city stands on the east side of its bay. The round hill with the Capitol is
// in the middle, terraced, with streets round it; the Forum lies at its western
// foot by the water, the Small Theatre is cut into its east slope, the walls run
// round it all with the Arch of the Sergii to the south-east and the Twin Gate and
// Gate of Hercules to the east. Outside them: the Arena near the waterfront to the
// north-north-east, the Great Theatre to the south, and the countryside. The bay
// is closed by a wooded shore to the north and another, with its headland, to the
// south; Uljanik lies in it on a causeway. The land runs on east, north and south
// into cloud, which closes the edge of the world on every side.
//
// The art (pula-arena.js, pula-city.js, pula-life.js), the walkable tiles
// (pula.js) and the cloud (pula-clouds.js) are all read from here.
//
// Tile codes: a arena sand · p street · q marble · y bare ground · r grass
// · d garden · k quay · w pier planks · j gate passage · ~ sea · m wall, cliff
// or stands · h house · c solid thing · o land nobody can stand on
const PulaPlan=(()=>{
  const {inside,lineDistance,lineNear,ragged,upward,walk,soft}=PulaKit;
  const {noise}=World;
  const width=208, height=206;
  const TAU=Math.PI*2, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

  // ---- the coast -----------------------------------------------------------------
  const quayEdge=([ax],[bx])=>ax===49 && bx===49;
  const beyond=([x,y])=>x<0 || y<0 || x>width || y>height;
  // Clockwise: the north shore from the open sea, down the east side of the bay
  // past the old town, out along the south shore, then round behind the clouds.
  const coast=upward(ragged([[-8,22],[4,24],[12,22],[18,28],[26,30],[32,27],[38,32],[46,33],[52,26],[60,24],
    [66,27],[72,22],[80,24],[88,28],[96,32],[99,40],[98,55],[92,66],[80,75],[66,80],[56,86],[49,96],[49,142],
    [54,150],[54,158],[50,166],[44,170],[38,165],[36,155],[30,150],[23,153],[23,163],[27,171],[20,177],
    [10,175],[-8,178],[-8,214],[216,214],[216,-8],[-8,-8]],1.8,3,11,(a,b)=>quayEdge(a,b) || beyond(a) || beyond(b)));
  // Uljanik is large enough to walk: a causeway joins it to the town.
  const uljanik={name:"Uljanik",x:34,y:76,r:17,walk:true,points:upward(ragged([[46,53],[46,62],[44,70],[47,78],
    [43,88],[39,95],[30,97],[22,92],[19,82],[22,70],[28,62],[37,58]],1.3,2,31))};
  const round=(x,y,r,seed,n=18)=>upward(ragged(Array.from({length:n},(_,i)=>{
    const k=r*(.82+noise(i,seed,5)*.34);
    return [x+Math.cos(i*TAU/n)*k,y+Math.sin(i*TAU/n)*k*.92];
  }),.9,2,seed));
  // Sv. Katarina off the north shore and Sv. Andrija further down the bay.
  const islets=[uljanik,...[{name:"Sv. Andrija",x:19,y:133,r:5.4},{name:"Sv. Katarina",x:22,y:43,r:6}]
    .map((o,i)=>({...o,points:round(o.x,o.y,o.r,32+i)}))];
  // Ground that can be walked and built on.
  const onLand=(x,y)=>inside(coast,x,y) || inside(uljanik.points,x,y);
  const shoreDistance=(x,y)=>Math.min(lineDistance(coast,x,y,true),lineDistance(uljanik.points,x,y,true));
  // `shoreDistance(x,y)<limit` (or `<=`), without measuring the whole shore.
  const shoreWithin=(x,y,limit,strict=true)=>lineNear(coast,x,y,limit,true,strict) || lineNear(uljanik.points,x,y,limit,true,strict);

  // ---- the cloud line ------------------------------------------------------------
  // What lies inside is in clear air; outside it the cloud closes over land and sea.
  const clearing=upward(ragged([[10,32],[18,19],[32,14],[50,17],[66,11],[86,13],[104,10],[126,12],[146,10],
    [163,16],[176,28],[184,45],[180,65],[190,83],[188,104],[194,118],[188,135],[190,152],[183,169],[186,183],
    [170,190],[150,188],[128,193],[104,189],[82,193],[60,188],[40,190],[23,185],[11,175],[8,156],[13,138],
    [8,118],[11,96],[7,76],[13,56],[7,44]],5,3,71));
  // Tiles into the cloud from the clearing; the edge billows in and out.
  function veil(x,y) {
    const d=lineDistance(clearing,x,y,true);
    return Math.max(0,(inside(clearing,x,y)?-d:d)+(soft(x/8,y/8,72)-.5)*6+(soft(x/3.5,y/3.5,73)-.5)*2);
  }
  // `veil(x,y)>level`, deciding from the noise and the side of the line first and
  // measuring the distance only when it can matter.
  function veilAbove(x,y,level) {
    const wobble=(soft(x/8,y/8,72)-.5)*6+(soft(x/3.5,y/3.5,73)-.5)*2, room=wobble-level;
    // Inside the line the veil thins with distance: it is above `level` only
    // within `room` of the line. Outside, only beyond `-room` of it.
    if(inside(clearing,x,y)) return room>0 && lineNear(clearing,x,y,room,true,true);
    return room>0 || !lineNear(clearing,x,y,-room,true,false);
  }

  // ---- the water's edge ------------------------------------------------------------
  // Every outline in even steps, each point with the way out to sea and how much
  // beach lies there (0 rock or quay, 1 full width). The beaches lie in coves and
  // each thins out to nothing at both ends.
  const beaches=[[81,26,11],[29,31,9],[93,66,10],[99,40,6],[45,170,10],[24,158,8],[13,175,8],[21,88,7],[29,96,5]];
  const shores=[coast,...islets.map(i=>i.points)].map(outline=>{
    const points=[];
    for(let i=0;i<outline.length;i++) {
      const [ax,ay]=outline[i], [bx,by]=outline[(i+1)%outline.length], l=Math.hypot(bx-ax,by-ay);
      const quay=quayEdge(outline[i],outline[(i+1)%outline.length]);
      const steps=quay || beyond(outline[i]) && beyond(outline[(i+1)%outline.length]) ? 1 : Math.max(1,Math.round(l/1.3));
      for(let k=0;k<steps;k++) points.push({x:ax+(bx-ax)*k/steps,y:ay+(by-ay)*k/steps,quay});
    }
    const n=points.length, at=i=>points[(i%n+n)%n];
    points.forEach((p,i)=>{
      // Averaged over its neighbours, so that bands laid along it never cross.
      let nx=0, ny=0;
      for(let k=-3;k<=2;k++) {
        const a=at(i+k), b=at(i+k+1), dx=b.x-a.x, dy=b.y-a.y, l=Math.hypot(dx,dy) || 1;
        nx+=dy/l; ny-=dx/l;
      }
      const l=Math.hypot(nx,ny) || 1;
      p.nx=nx/l; p.ny=ny/l;
      const near=p.quay || at(i-1).quay ? 0 :
        Math.max(0,...beaches.map(([x,y,r])=>clamp((r-Math.hypot(p.x-x,p.y-y))/(r*.6))));
      p.beach=near*near*(3-2*near);
    });
    return points;
  });
  const beachAt=(x,y,reach=2)=>shores.some(list=>list.some(p=>p.beach>.05 && Math.hypot(p.x-x,p.y-y)<reach));

  // ---- the Arena -------------------------------------------------------------------
  // An ellipse lying square to the screen: s runs across it, t down it.
  const arena={x:132,y:46,a:15.5,b:13,
    // Rings outward from the sand, in tiles.
    podium:1, tier:1.1, tiers:5, walk:7.5, wall:8.5, outer:8.8};
  arena.local=(x,y)=>({s:(x-arena.x)*.78-(y-arena.y)*.626, t:(x-arena.x)*.626+(y-arena.y)*.78});
  arena.at=(s,t)=>({x:arena.x+s*.78+t*.626, y:arena.y-s*.626+t*.78});
  // A point `o` tiles out from the sand's edge at angle `a` (0 right, π/2 near side).
  arena.ring=(a,o)=>arena.at((arena.a+o)*Math.cos(a),(arena.b+o)*Math.sin(a));
  // How far out from the sand a point lies (negative on the sand).
  arena.out=(x,y)=>{
    const {s,t}=arena.local(x,y);
    const r=Math.hypot(s/arena.a,t/arena.b);
    if(r<1) return (r-1)*arena.b;
    let low=0, high=80;
    for(let i=0;i<24;i++) {
      const o=(low+high)/2;
      if(Math.hypot(s/(arena.a+o),t/(arena.b+o))>1) low=o; else high=o;
    }
    return low;
  };
  arena.angle=(x,y)=>{ const {s,t}=arena.local(x,y); return Math.atan2(t/arena.b,s/arena.a); };
  // The gate passage runs south (+y) out of the sand, towards the city.
  // `u` runs outward along it, `v` across it.
  arena.gate={u0:16,u1:24.6,half:2,door:21.6};
  arena.gate.at=(u,v)=>({x:arena.x-v,y:arena.y+u});
  arena.gate.has=(x,y,pad=0)=>y>arena.y && Math.abs(x-arena.x)<arena.gate.half+pad;
  arena.focus={x:arena.x,y:arena.y};
  // Where the fight begins: the hero near the screen, the monster beyond.
  arena.heroStart=arena.at(-1,8);
  arena.bossStart=arena.at(0,-2);

  // ---- the hill --------------------------------------------------------------------
  // Three terraces, each `rise` above the last, joined by stairs.
  const hill={x:104,y:114,rise:1.1,radius:[29,19.8,10.6]};
  // Not a circle: the hill bulges and draws in, a little differently at each height.
  const bulge=(a,r)=>1+.05*Math.sin(3*a+.7+r*.045)+.032*Math.cos(2*a-r*.03)+.016*Math.sin(7*a+r*.11);
  hill.edge=(level,a)=>hill.radius[level]*bulge(a,hill.radius[level]);
  hill.point=(r,a)=>[hill.x+Math.cos(a)*r*bulge(a,r),hill.y+Math.sin(a)*r*bulge(a,r)];
  const PI=Math.PI;
  // [angle, half width] of the stairs up onto each terrace.
  hill.stairs=[
    [[PI,3.2],[PI/2,2.3],[-PI/2,2.3],[.27*PI,2],[-.75*PI,2],[-.3*PI,2]],
    [[PI,2.8],[.62*PI,2.1],[-.42*PI,2.1],[.24*PI,2.1],[-.76*PI,2]],
    [[PI,2.6],[PI/2,2.8],[-PI/2,2]]
  ];
  const turnDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  hill.stairAt=(level,x,y,pad=0)=>{
    const a=Math.atan2(y-hill.y,x-hill.x), r=Math.hypot(x-hill.x,y-hill.y);
    return hill.stairs[level].find(([at,half])=>{
      const d=turnDiff(a,at);
      return Math.abs(d)<1 && Math.abs(Math.sin(d))*r<half+pad;
    });
  };
  // A stair rises over this far to either side of the terrace edge.
  const run=2.1;
  hill.run=run;

  // ---- the theatres ------------------------------------------------------------------
  // The Small Theatre on the east slope: seats climb west into the hill, the
  // stage faces them from the east.
  const theatre={x:130,y:113,inner:4,outer:12,stage:5,half:10.5};
  theatre.seats=(x,y,pad=0)=>x<=theatre.x+.1 && Math.hypot(x-theatre.x,y-theatre.y)<=theatre.outer+pad;
  theatre.has=(x,y,pad=0)=>theatre.seats(x,y,pad) ||
    x>theatre.x && x<theatre.x+theatre.stage+pad && Math.abs(y-theatre.y)<theatre.half+pad;
  // The Great Theatre on Monte Zaro, outside the walls to the south.
  const great={x:92,y:173,inner:5,outer:12};

  // How high the ground stands.
  function elevation(x,y) {
    const dx=x-hill.x, dy=y-hill.y, r=Math.hypot(dx,dy);
    if(r>hill.radius[0]*1.09+run) return 0;
    if(theatre.has(x,y,.6)) return 0;
    const a=Math.atan2(dy,dx);
    let h=0;
    for(let level=0;level<3;level++) {
      const edge=hill.edge(level,a);
      h+=hill.stairAt(level,x,y) ? clamp((edge+run-r)/(run*2)) : r<edge ? 1 : 0;
    }
    return h*hill.rise;
  }
  // The stone face of a terrace: nobody walks through it except by the stairs.
  function retaining(x,y) {
    if(theatre.has(x,y,.6)) return false;
    const a=Math.atan2(y-hill.y,x-hill.x), r=Math.hypot(x-hill.x,y-hill.y);
    for(let level=0;level<3;level++)
      if(Math.abs(r-hill.edge(level,a))<.85 && !hill.stairAt(level,x,y)) return true;
    return false;
  }
  const onStairs=(x,y)=>{
    const a=Math.atan2(y-hill.y,x-hill.x), r=Math.hypot(x-hill.x,y-hill.y);
    return [0,1,2].some(level=>Math.abs(r-hill.edge(level,a))<run && hill.stairAt(level,x,y));
  };

  // ---- walls and gates ---------------------------------------------------------------
  const wallLine=[[57,134],[57,96],[63,85],[76,77],[96,73],[116,74],[132,83],[141,95],[145,112],[145,127],
    [138,141],[126,152],[104,159],[82,157],[66,148]];
  const inTown=(x,y)=>inside(wallLine,x,y);
  // {name, at, half (of the opening), kind}
  const gates=[
    {name:"Gate of Hercules",kind:"herculea",at:[124,78.5],half:2.4},
    {name:"Twin Gate",kind:"gemina",at:[143.6,103.8],half:4},
    {name:"Arch of the Sergii",kind:"sergii",at:[132,146.5],half:5},
    {name:"South gate",kind:"arch",at:[93,158],half:2.4},
    {name:"Sea gate",kind:"arch",at:[57,121],half:2.4}
  ];
  for(const gate of gates) {
    let best=Infinity;
    for(let i=0;i<wallLine.length;i++) {
      const a=wallLine[i], b=wallLine[(i+1)%wallLine.length];
      const d=PulaKit.segmentDistance(gate.at[0],gate.at[1],a,b);
      if(d>=best) continue;
      best=d;
      const dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy);
      const t=((gate.at[0]-a[0])*dx+(gate.at[1]-a[1])*dy)/(l*l);
      gate.on=[a[0]+dx*t,a[1]+dy*t];
      // Turned so that the front (+y) looks towards the camera.
      let angle=Math.atan2(dy,dx);
      if(-Math.sin(angle)*.626+Math.cos(angle)*.78<0) angle+=PI;
      gate.angle=angle; gate.along=[dx/l,dy/l];
    }
  }
  const inGate=(x,y,pad=0)=>gates.some(({on,half,along})=>{
    const dx=x-on[0], dy=y-on[1];
    return Math.abs(dx*along[0]+dy*along[1])<half+pad && Math.abs(dx*along[1]-dy*along[0])<2.6+pad;
  });

  // ---- streets, roads and paving -----------------------------------------------------
  // {points, width, paved}
  const roads=[];
  const road=(points,width,paved=true)=>roads.push({points,width,paved});
  // Outside the walls.
  road([[124,78.5],[129,74],[132,69]],4.2);
  road([[132,70.5],[141,72.5],[150,65],[159,55],[164,45],[160,32],[150,24],[138,21]],3);
  road([[143.6,103.8],[152,102],[160,107],[170,106],[178,101]],3);
  road([[132,146.5],[138,153],[147,156],[158,153],[166,146],[174,142]],3.2);
  road([[93,158],[92,164]],3.4);
  road([[53,96],[57,88],[68,82],[81,77],[93,68],[100,58],[103,48],[102,37],[108,27],[121,21],[138,21]],2.4,false);
  road([[53,140],[57,153],[58,166],[64,176],[74,182],[90,185],[106,183],[120,176],[132,167],[147,156]],2.4,false);
  road([[147,156],[157,145],[160,132],[166,122],[170,106]],2.2,false);
  road([[58,178],[66,166],[76,163],[82,166]],2,false);
  // Ways that carry on out of sight: to Nesactium, Parentium, Medolin and along the south shore.
  road([[178,101],[188,98],[198,100],[212,99]],3);
  road([[138,21],[141,14],[147,7],[149,-4]],3);
  road([[120,176],[123,186],[121,196],[124,210]],2.4,false);
  road([[64,176],[52,179],[38,180],[24,182],[8,188],[-6,190]],2.2,false);
  road([[38,180],[33,170],[31,159]],1.8,false);
  road([[108,27],[96,18],[82,17],[66,18],[50,22],[32,21],[14,17],[-6,14]],2.2,false);
  // On Uljanik, from the causeway to the shipyard and the light.
  road([[45,77.5],[37,80],[31,85]],2.2,false);
  road([[37,80],[36,70],[40,64]],2,false);
  // Within them: three streets round the hill and the ways in from the gates.
  const ringStreet=(r,width)=>road(Array.from({length:97},(_,i)=>hill.point(r,i*TAU/96)),width);
  ringStreet(31.7,2.5); ringStreet(24.4,2.1); ringStreet(15.1,1.9);
  road([[57,121],[66,118],[78,114.5]],3.4);
  road([[124,78.5],[118,82],[110,83.5]],3.4);
  road([[143.6,103.8],[136,101],[133,100]],3.4);
  road([[132,146.5],[127,140],[124,137]],3.6);
  road([[93,158],[95,143]],3.2);
  const roadAt=(x,y,pad=0)=>roads.find(({points,width})=>lineNear(points,x,y,width/2+pad));

  // Paved squares: [x, y, w, d, kind].
  const squares=[
    [60,102,17,29,"forum"],
    [97,102,15,21,"capitol"],
    [129,103,8,21,"stage"]
  ];
  const squareAt=(x,y)=>squares.find(([l,t,w,d])=>x>=l && x<l+w && y>=t && y<t+d);

  // The harbour: the quay, the moles (stone) and the piers (timber).
  const quay={x:49,y:92,w:7.6,d:50};
  const moles=[{points:[[50,114],[36,114]],width:4.4},{points:[[57,87],[50,82],[44,78]],width:3.2}];
  const piers=[[40,99,9,3],[41,127,8,3],[43,137,6,3]];
  // The round stone landing where the star machine stands.
  const machine={x:33,y:114,r:5.6};

  // ---- things ---------------------------------------------------------------------
  // {type,x,y,w,d,variant,angle,z}: `angle` turns it about its middle, z raises it.
  // Solid things block the tiles they cover; the rest are decoration.
  const solid=[], decor=[];
  const make=(type,x,y,w,d,variant,more)=>({type,x,y,w,d,variant,angle:0,
    z:elevation(x+w/2,y+d/2),...more});
  const place=(type,x,y,w,d,variant=0,more)=>{ const o=make(type,x,y,w,d,variant,more); solid.push(o); return o; };
  const put=(type,x,y,w,d,variant=0,more)=>{ const o=make(type,x,y,w,d,variant,more); decor.push(o); return o; };
  // The tiles under a turned footprint.
  function footprint({x,y,w,d,angle=0},pad=0) {
    const cx=x+w/2, cy=y+d/2, c=Math.cos(angle), s=Math.sin(angle), reach=Math.hypot(w,d)/2+pad+1;
    const cells=[];
    for(let ty=Math.floor(cy-reach);ty<=cy+reach;ty++) for(let tx=Math.floor(cx-reach);tx<=cx+reach;tx++) {
      const dx=tx+.5-cx, dy=ty+.5-cy;
      if(Math.abs(dx*c+dy*s)<w/2+pad-.001 && Math.abs(-dx*s+dy*c)<d/2+pad-.001) cells.push([tx,ty]);
    }
    return cells;
  }

  // The walls between the gates, in short lengths, and a tower at each turn.
  for(let i=0;i<wallLine.length;i++) {
    const [ax,ay]=wallLine[i], [bx,by]=wallLine[(i+1)%wallLine.length];
    const length=Math.hypot(bx-ax,by-ay), angle=Math.atan2(by-ay,bx-ax);
    const pieces=Math.max(1,Math.ceil(length/3.2)), piece=length/pieces;
    // Walls on the side of the camera stand lower, to show the town behind.
    const mx=(ax+bx)/2-hill.x, my=(ay+by)/2-hill.y;
    const near=(mx*.626+my*.78)/Math.hypot(mx,my)>.35;
    for(let k=0;k<pieces;k++) {
      const x=ax+(bx-ax)*(k+.5)/pieces, y=ay+(by-ay)*(k+.5)/pieces;
      if(inGate(x,y,piece*.42)) continue;
      put("rampart",x-(piece+.12)/2,y-.8,piece+.12,1.6,near?0:1,{angle,z:0});
    }
    const [px,py]=wallLine[i];
    if(!inGate(px,py,2.2)) put("wallTower",px-2,py-2,4,4,near?0:1,{z:0});
  }
  for(const gate of gates) {
    const [x,y]=gate.on, turned={angle:gate.angle,z:0};
    if(gate.kind==="sergii") {
      put("archSergii",x-5,y-1.5,10,3,0,turned);
      for(const side of [-1,1]) {
        const c=Math.cos(gate.angle), s=Math.sin(gate.angle);
        place("pier",x+c*side*3.5-1.5,y+s*side*3.5-1.5,3,3,0,turned);
      }
    } else if(gate.kind==="gemina") {
      put("portaGemina",x-4,y-1,8,2,0,turned);
      for(const u of [-3.4,0,3.4]) place("pier",x+Math.cos(gate.angle)*u-.6,y+Math.sin(gate.angle)*u-.6,1.2,1.2,0,turned);
    } else {
      put(gate.kind==="herculea"?"portaHerculea":"gateArch",x-3.4,y-1,6.8,2,0,turned);
      for(const u of [-2.8,2.8]) place("pier",x+Math.cos(gate.angle)*u-.6,y+Math.sin(gate.angle)*u-.9,1.2,1.8,0,turned);
    }
  }

  // ---- the Capitol, on the summit ----
  place("capitol",99.5,104.2,9,10.4,0);
  place("altar",102.5,117,3,2,0);
  for(const [x,y,v] of [[97,106,1],[110,106,2],[97,116,3],[110,116,1]]) place("statue",x,y,2,2,v);
  for(let k=0;k<9;k++) {
    const a=-PI*.9+k*PI*.8/8;
    if(Math.abs(turnDiff(a,-PI/2))<.25) continue;
    const [x,y]=hill.point(9.1,a);
    if(x>98.2 && x<109.8 && y>103.2) continue;
    place("column",Math.floor(x),Math.floor(y),1,1);
  }
  for(const [a,r] of [[.12,8.6],[.36,8.8],[.66,8.6],[-.12,8.8]]) {
    const [x,y]=hill.point(r,PI*a);
    place("cypress",Math.floor(x),Math.floor(y),1,1);
  }

  // ---- the Forum, by the sea ----
  place("temple",60.5,92,7.5,11,0); place("temple",69,92,7.5,11,1);
  place("forumFountain",66,112,4,4);
  place("emperorStatue",66.5,105,3,2);
  for(const [x,y,v] of [[61,109,1],[61,116,2],[74,109,2],[74,116,3],[74,124,1]]) place("statue",x,y,2,2,v);
  place("equestrian",62,123,3,3); place("rostra",67,127,8,3);
  place("forumStall",70,120,3,2,0); place("forumStall",70,123.5,3,2,1); place("forumStall",61,104,3,2,2);
  place("basilica",61,133,15,6);
  // A rich house with a garden court and the great mosaic.
  put("domus",66,139.5,15,10.5);
  for(const [x,y,w,d] of [[66,139.5,6,.8],[75,139.5,6,.8],[66,139.5,.8,10.5],[80.2,139.5,.8,10.5],
    [66,149.2,15,.8]]) place("houseWall",x,y,w,d,y>145?.7:1.9);
  place("fountain",71.5,143,3,3);
  for(const x of [68,70,76,78]) for(const y of [142,147]) place("column",x,y,1,1);
  // The baths.
  place("bathHouse",86,145,12,10); put("bathPool",99,147,8,8);
  for(const x of [99,106]) place("column",x,155,1,1);

  // ---- the Small Theatre and the Great ----
  // Each theatre in sections, so that it comes down a piece at a time.
  for(const [site,t,from] of [["small",theatre,PI/2],["great",great,Math.atan2(-.626,.78)-PI]]) {
    const middle=(t.inner+t.outer+.8)/2, d=t.outer-t.inner+1.6;
    for(let k=0;k<4;k++) {
      const a=from+PI*(k+.5)/4, w=2*(t.outer+.5)*Math.sin(PI/8);
      put("theatreSeats",t.x+Math.cos(a)*middle-w/2,t.y+Math.sin(a)*middle-d/2,w,d,k,
        {angle:a+PI/2,z:0,site,i0:k*11,i1:k*11+11,maxHp:170});
    }
  }
  for(const [from,to] of [[-11,-3.5],[-3.5,3.5],[3.5,11]])
    put("theatreStage",theatre.x+theatre.stage-1.2,theatre.y+from,1.6,to-from,0,{z:0,site:"small",from,to,maxHp:120});
  {
    const along=Math.atan2(-.626,.78);
    for(const [from,to] of [[-12,-4.5],[-4.5,4.5],[4.5,12]]) {
      const u=(from+to)/2, w=to-from;
      put("theatreStage",great.x+u*.78+4.8*.626-w/2,great.y-u*.626+4.8*.78-.9,w,1.8,0,{angle:along,z:0,site:"great",from,to,maxHp:120});
    }
  }

  // ---- the north of the town ----
  place("macellum",103,73.6,7,7);
  place("nymphaeum",112.5,76,7,4.4);
  put("ludus",82,76,13,6.4);
  for(const [x,y] of [[85,78],[88,78],[91,78]]) place("palus",x,y,1,1);
  place("weaponRack",82.5,80,3,1); place("weaponRack",92,80,3,1);

  // ---- the harbour ----
  place("horreum",49.5,101,9,4,0,{angle:-PI/2}); place("horreum",49.5,132,9,4,1,{angle:-PI/2});
  place("portCrane",49,108,3,3); place("portCrane",49,124,3,3);
  for(const [x,y] of [[54,96],[50,106],[52,119],[55,126],[50,140]]) place("amphorae",x,y,2,1);
  for(const [x,y] of [[54,111],[51,97],[50,137],[54,141]]) place("cargo",x,y,2,2);
  for(const [x,y,v] of [[53,117,0],[53,121,1]]) place("fishStall",x,y,3,2,v);
  for(let y=94;y<142;y+=4) put("bollard",49.2,y,.6,.6,0);
  place("lighthouse",37,59,4,4);
  place("starMachine",31.5,112.5,3,3);

  // ---- outside the walls: workshops along the roads ----
  const workshop=(type,x,y,w,d,v,things)=>{
    place("workshopHouse",x,y-4,Math.min(w,11),4,v);
    put(type,x,y,w,d);
    for(const [thing,u,q,tw,td,tv=0] of things) place(thing,x+u,y+q,tw,td,tv);
  };
  workshop("smithy",147,90,9,8,0,[["forge",2,1,3,3],["anvil",6,4,1,1],["quench",2,6,2,1]]);
  workshop("pottery",159,89,11,8,1,[["kiln",1,1,3,3],["potterWheel",7,4,1,1],["potShelf",5,1,4,1]]);
  workshop("bakery",147,124,11,8,2,[["oven",1,1,3,3],["millstone",6,3,3,3],["breadTable",1,6,3,1]]);
  workshop("glassworks",164,132,11,8,3,[["glassFurnace",2,1,3,3],["workTable",7,4,3,1],["potShelf",6,1,4,1]]);
  workshop("winePress",146.5,138,11,8,4,[["press",1.5,1,3,3],["treadVat",7,1,3,3],["amphorae",2,6,3,2],["amphorae",8,6,2,2]]);
  workshop("dyeWorks",108,167,9,9,5,[["dyeVat",2,2,2,2,0],["dyeVat",5,2,2,2,1],["dyeVat",2,6,2,2,2]]);
  put("clothLines",113,172,5,5);
  workshop("fullery",121,162,11,8,6,[["treadTub",1,2,2,2],["treadTub",4,2,2,2],["treadTub",7,2,2,2]]);
  workshop("masonYard",142,161,18,8.6,7,[["treadCrane",2,1,3,3],["stoneBlock",7,2,2,2],["stoneBlock",11,5,2,1],
    ["stoneBlock",15,2,2,2],["columnDrum",13,2,1,1],["columnDrum",14,6,1,1],["stoneBlock",3,7,2,1]]);
  place("quarry",154,66,11,9);

  // A farm with its olive press, and the aqueduct striding in from the eastern spring.
  place("villa",150,110.5,11,6);
  for(let x=147.5;x<178;x+=3.4) {
    put("aqueductArch",x,117,3.4,2,x<150?1:0,{z:0});
    place("aqueductPier",x,117.4,1,1.2);
  }
  place("fountain",141,116,3,3);
  place("springHouse",178,116,4,4);

  // Shrines, the mausoleum and the old tombs along the roads.
  place("mausoleum",148,73.5,5,5);
  place("tholos",170,150,5,5);
  for(const [x,y,v] of [[167,100,0],[173,97,1],[152,98.5,2],[159,103,0],[166,110,1],[174,108,2],[144,67,0],[152,60,1],
    [168,44,2],[164,30,0],[148,23,1],[136,159,2],[164,151,0],[161,146,1],[170,138,2],[96,160,0]])
    place("tomb",x,y,2,3,v);
  for(const [x,y,v] of [[139,93,1],[141,110,2],[128,156,3],[121,88,1],[136,88,2],[86,161,2]]) place("statue",x,y,2,2,v);
  for(const [x,y] of [[121,75],[127,75],[134,94],[141,100],[141,108],[135,150],[129,151],[90,155],[96,155],[60,118],[60,125],
    [63,106],[75,104],[75,131],[63,131],[78,110],[78,119],[101,124],[108,124],[130,70],[134,70]])
    place("lampPost",x,y,1,1);
  for(const [x,y] of [[62,126],[72,104],[95,121],[112,121],[104,86],[80,100],[57,110],[126,120]]) place("bench",x,y,2,1);

  // Uljanik's shipyard and shrine.
  put("tholos",26,85,4,4,1,{z:0});
  put("boatShed",32,90,5,3,0,{z:0});
  place("boatShed",23,72,5,3,1); place("boatShed",24,79,5,3,0);
  place("treadCrane",30,72,3,3);
  for(const [x,y] of [[29,68],[31,77],[33,85]]) place("stoneBlock",x,y,2,2);
  place("cargo",40,82,2,2); place("amphorae",42,73,2,1);
  // Sv. Katarina, Sv. Andrija and the south headland.
  put("temple",19,38,6,8,1,{z:0});
  put("watchTower",17.5,131.5,3,3,0,{z:0});
  place("watchTower",28,156,3,3,1);

  // ---- torches and fire bowls: {x, y, z} ----
  const flames=[];
  const fire=(x,y,z=1.55,more)=>flames.push({x,y,z:elevation(x,y)+z,bowl:true,...more});
  for(const [x,y] of [[60.5,104.5],[75.5,104.5],[60.5,129.5],[75.5,129.5],[64,104],[73,104],[99.5,120.5],[108.5,120.5],
    [98,103.5],[111,103.5],[135.5,101.5],[135.5,124.5],[37,112.5],[37,116.5],[29,110],[29,118],[37.5,110.5],
    [122,81.5],[126.5,75],[140,101],[139.5,107],[129,142],[135,150.5],[90.5,160],[95.5,160],[60,117.5],[60,124.5],
    [129,72.5],[135,72.5],[84,160],[101,160],[51,96],[51,136],[50,116.5],[50,111.5],[44.5,78.5],[41,63.5],[31,80],[149,96],[153,96],
    [168.5,149],[168.5,155]]) fire(x,y);
  // Torches in brackets on the faces of the arches.
  for(const gate of gates) {
    const c=Math.cos(gate.angle), s=Math.sin(gate.angle), [x,y]=gate.on;
    const reach=gate.kind==="sergii"?3.6:gate.kind==="gemina"?3.4:2.8, front=gate.kind==="sergii"?1.9:1.15;
    for(const side of [-1,1]) flames.push({x:x+c*side*reach-s*front,y:y+s*side*reach+c*front,z:2.45,wall:true,angle:gate.angle});
  }

  // ---- houses round the hill ----------------------------------------------------------
  // Every tile already spoken for.
  const taken=new Set();
  const claim=(o,pad=0)=>{ for(const [x,y] of footprint(o,pad)) taken.add(y*1000+x); };
  for(const o of solid) claim(o);
  for(const o of decor) if(!["theatreSeats","theatreStage","rampart"].includes(o.type)) claim(o);
  for(const [x,y,w,d] of [[58,90,20,49],[64,138,19,14],[84,143,25,14],[81,75,15,8],[96,101,17,23]])
    claim({x,y,w,d});
  const buildable=(x,y)=>!taken.has(y*1000+x) && onLand(x+.5,y+.5) && !retaining(x+.5,y+.5) &&
    !onStairs(x+.5,y+.5) && !roadAt(x+.5,y+.5,0) && !theatre.has(x+.5,y+.5,1) && !inGate(x+.5,y+.5,1) &&
    Math.hypot(x+.5-great.x,y+.5-great.y)>great.outer+1.8 &&
    !lineNear(wallLine,x+.5,y+.5,1.5,true) && arena.out(x+.5,y+.5)>arena.outer+1;
  function tryHouse(cx,cy,w,d,angle,low,seed) {
    const o={x:cx-w/2,y:cy-d/2,w,d,angle};
    if(!footprint(o,.12).every(([x,y])=>buildable(x,y))) return false;
    // Level ground under all of it.
    const c=Math.cos(angle), s=Math.sin(angle), z=elevation(cx,cy);
    for(const [u,v] of [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]])
      if(Math.abs(elevation(cx+u*c-v*s,cy+u*s+v*c)-z)>.01) return false;
    place(seed%9===0?"insula":"house",o.x,o.y,w,d,low?0:1,{angle,seed,z});
    claim(o);
    return true;
  }
  // Rows of houses round the hill, on both sides of its three streets. Those on
  // the side of the camera stand lower, to show what is behind.
  let seed=1;
  for(const [mid,depth] of [[12.5,2.1],[17.5,2.1],[21.9,2.3],[27,2.4],[34.6,2.7],[38.8,2.8],[43,2.8]]) {
    let a=-PI;
    while(a<PI) {
      seed++;
      const w=2.6+noise(seed,1,201)*2.4, d=depth+noise(seed,2,201)*.45;
      const near=Math.cos(a)*.626+Math.sin(a)*.78>.25;
      const [x,y]=hill.point(mid+(noise(seed,5,201)-.5)*.3,a);
      const turned=a+PI/2+(noise(seed,3,201)-.5)*.14;
      if(inTown(x,y) && tryHouse(x,y,w,d,turned,near,seed)) a+=(w+.35+noise(seed,4,201)*.5)/mid;
      else a+=.8/mid;
    }
  }
  // Farm cottages and fishermen's huts out in the country.
  for(const [x,y,angle] of [[63,170,.3],[69,156,-.2],[141,172,-.5],[175,128,1.5],[172,90,1.2],[88,66,-.6],[64,86,-.5],
    [115,186,.1],[145,104,0],[170,155,.8],[178,108,1.4],[100,181,.2],[55,160,1.4],[160,28,.6],[112,30,-1],
    [45,184,.2],[18,180,-.4],[86,184,.1],[60,15,.3],[76,13,-.2],[40,16,.5],[156,178,-.3],[182,136,1.3],[176,58,1.1]])
    { seed++; tryHouse(x,y,3.4+noise(seed,7,5),2.8,angle,false,seed); }

  // ---- trees, scrub and rocks --------------------------------------------------------
  const scatter=(type,x,y,variant,blocks)=>(blocks?place:put)(type,x,y,1,1,variant);
  const open=(x,y,pad)=>{
    for(let dy=-pad;dy<=pad;dy++) for(let dx=-pad;dx<=pad;dx++) if(!buildable(x+dx,y+dy)) return false;
    return !squareAt(x+.5,y+.5) && !(x>=quay.x-1 && x<quay.x+quay.w && y>=quay.y && y<quay.y+quay.d);
  };
  for(let gy=2;gy<height-2;gy+=2.7) for(let gx=2;gx<width-2;gx+=2.7) {
    const n=noise(Math.round(gx*7),Math.round(gy*7),301), m=noise(Math.round(gx*7),Math.round(gy*7),302);
    const x=Math.floor(gx+(n-.5)*2.2), y=Math.floor(gy+(m-.5)*2.2);
    if(!open(x,y,0) || shoreWithin(x+.5,y+.5,1.3) || inside(uljanik.points,x+.5,y+.5)) continue;
    // Nothing deep in the cloud, where it would never be seen.
    const hidden=veil(x+.5,y+.5);
    if(hidden>10 || shoreWithin(x+.5,y+.5,2.6) && beachAt(x+.5,y+.5,2.6)) continue;
    const town=inTown(x+.5,y+.5), pick=noise(x,y,303), variant=Math.floor(noise(x,y,304)*1000);
    let type=null;
    if(town) {
      // Gardens in the gaps between the houses.
      if(!open(x,y,1)) type=pick<.22?"shrub":pick<.3?"flowers":null;
      else type=pick<.2?"cypress":pick<.34?"olive":pick<.42?"pine":pick<.55?"shrub":pick<.62?"flowers":null;
    } else {
      // Thicker woods towards the cloud, for it to lie in.
      const wood=soft(x/13,y/13,5)+clamp((lineDistance(clearing,x,y,true)<9?.09:0)+(hidden>0?.05:0)), grove=soft(x/11,y/11,8), shore=shoreDistance(x+.5,y+.5);
      if(wood>.57) type=pick<.5?(shore<9?"pine":"oak"):pick<.64?"pine":pick<.72?"cypress":pick<.84?"shrub":null;
      else if(grove>.6) type=pick<.52?"olive":pick<.6?"flowers":null;
      else type=pick<.035?"cypress":pick<.07?"oak":pick<.14?"shrub":pick<.2?"rock":pick<.34?"flowers":pick<.5?"tuft":null;
    }
    if(!type) continue;
    const blocks=!["flowers","tuft","shrub","rock"].includes(type);
    scatter(type,x,y,variant,blocks);
    taken.add(y*1000+x);
  }
  // Garden trees and shrubs in whatever room the houses leave.
  for(let gy=76;gy<158;gy+=1.9) for(let gx=59;gx<144;gx+=1.9) {
    const n=noise(Math.round(gx*7),Math.round(gy*7),331), m=noise(Math.round(gx*7),Math.round(gy*7),332);
    const x=Math.floor(gx+(n-.5)*1.4), y=Math.floor(gy+(m-.5)*1.4);
    if(!inTown(x+.5,y+.5) || !open(x,y,0)) continue;
    let room=0;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) if((dx||dy) && open(x+dx,y+dy,0)) room++;
    const pick=noise(x,y,333), variant=Math.floor(noise(x,y,334)*1000);
    const type=room>=5 ? pick<.2?"cypress":pick<.36?"olive":pick<.44?"pine":pick<.66?"shrub":pick<.8?"flowers":null
      : room>=2 ? pick<.34?"shrub":pick<.52?"flowers":null : null;
    if(!type) continue;
    scatter(type,x,y,variant,!["flowers","shrub"].includes(type));
    taken.add(y*1000+x);
  }
  // Vineyards and an orchard in rows.
  for(const [x0,y0,w,rows] of [[166,149,9,5],[169,120,8,6],[108,24,8,2],[134,158,10,3],[60,157,8,3],[40,174,9,3],[74,180,9,3],[62,14,10,2]]) {
    for(let k=0;k<rows;k++) {
      let x=x0;
      while(x<x0+w) {
        if(open(x,y0+k*2,0) && !shoreWithin(x+.5,y0+k*2+.5,1.5,false)) { place("vine",x,y0+k*2,1,1,x+k); taken.add((y0+k*2)*1000+x); }
        x++;
      }
    }
  }
  // Cypresses lining the roads outside the walls.
  for(const {points,width,paved} of roads) {
    if(!paved) continue;
    walk(points,7.5).forEach(({x,y,angle},i)=>{
      for(const side of i%2?[1]:[-1]) {
        const px=Math.floor(x-Math.sin(angle)*side*(width/2+1.1)), py=Math.floor(y+Math.cos(angle)*side*(width/2+1.1));
        if(inTown(px+.5,py+.5) || !open(px,py,0) || shoreWithin(px+.5,py+.5,1.3)) continue;
        place("cypress",px,py,1,1,i*13); taken.add(py*1000+px);
      }
    });
  }
  // Pines and cypresses on the islets.
  for(const islet of islets) for(let i=0;i<islet.r*islet.r*.55;i++) {
    const x=Math.floor(islet.x+(noise(i,islet.x,311)-.5)*islet.r*1.7), y=Math.floor(islet.y+(noise(i,islet.y,312)-.5)*islet.r*1.6);
    if(!inside(islet.points,x+.5,y+.5) || lineNear(islet.points,x+.5,y+.5,1.2,true,true) || taken.has(y*1000+x) ||
      roadAt(x+.5,y+.5,.6)) continue;
    taken.add(y*1000+x);
    scatter(noise(i,3,313)<.55?"pine":noise(i,3,313)<.75?"cypress":"shrub",x,y,i*7,false);
  }
  // Boulders where the land meets the sea, between the beaches.
  shores.forEach((list,k)=>list.forEach(({x,y,nx,ny,quay},i)=>{
    if(quay || x<=49.6 && x>48 && y>91 && y<143 || noise(i,k+7,321)<.6 || veil(x,y)>9 || beachAt(x,y,2.4)) return;
    const out=(noise(i,8,321)-.3)*1.1;
    put("boulder",x+nx*out-.5,y+ny*out-.5,1,1,Math.floor(noise(i,9,321)*1000),{z:0});
  }));

  return {width,height,coast,islets,clearing,veil,veilAbove,shores,beachAt,onLand,shoreDistance,shoreWithin,arena,hill,theatre,great,elevation,retaining,onStairs,
    wallLine,inTown,gates,inGate,roads,roadAt,squares,squareAt,quay,moles,piers,machine,solid,decor,flames,footprint};
})();
