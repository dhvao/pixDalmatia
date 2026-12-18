"use strict";

// Street plan in local tiles. The same footprints drive drawing, collision and the map.
const Split = (() => {
  // `height` and `north` grow when the bay is widened at the end of the build.
  // The grid runs west past Čiovo and the Trogir Channel.
  const width=1475, west=-1210;
  let height=465, north=-300;
  const start={x:18.5,y:24.5};
  const grid=Array.from({length:height},()=>Array(width).fill("~"));
  const groundCodes="pskqjgaborveuif~";
  const surfaces=grid.map(row=>row.slice());
  // Open sea beyond the Split roadstead and the south shore of Čiovo.
  const seaSouth=105;
  for(let i=0;i<seaSouth;i++) { grid.push(Array(width).fill("~")); surfaces.push(Array(width).fill("~")); }
  height+=seaSouth;
  // `landing` is where each throwing boss steps down to when it wakes: off its
  // plinth or chair, but not onto the tile where the hero stands to face it.
  const monument={x:43.5,y:6.5,approach:{x:43.5,y:8.5},landing:{x:43.5,y:7.6}};
  const sphinx={x:47,y:33,approach:{x:44.5,y:30.5},landing:{x:47,y:35.5}};
  const {x:hotelX,y:hotelY}=Marjan.hotel;
  const kerum={x:hotelX+2.5,y:hotelY+4.5,approach:{x:hotelX+4.5,y:hotelY+5.5},landing:{x:hotelX+3.5,y:hotelY+4.6}};
  const enemyTypes={grgur:Grgur,sphinx:Sphinx,kerum:Kerum,jure:Trenerka};
  const encounter={
    kinds:{...Grgur.kinds,sphinx:Sphinx.kind,kerum:Kerum.kind,jure:Trenerka.kind},
    // Figures that never wake in modern Split. The palace statues fight now.
    inert:new Set(),
    create(area,player,helpers) {
      const spawns=Object.fromEntries(Object.entries(enemyTypes).map(([kind,type])=>[kind,type.create(area,player,helpers)]));
      const enemies=Object.values(spawns).flatMap(spawn=>spawn.enemies);
      for (const enemy of enemies) enemy.inert=encounter.inert.has(enemy.kind);
      return {enemies,
        stepEnemy(enemy,dt) {
          if (encounter.inert.has(enemy.kind)) return;
          spawns[enemy.kind].stepEnemy(enemy,dt);
          // Kerum drops a cigarette pack by his chair when defeated. Jure wants it.
          if(enemy.kind==="kerum" && !enemy.hp && !enemy.dropped) {
            enemy.dropped=true;
            helpers.drop("cigarette",{x:kerum.approach.x-.4,y:kerum.approach.y});
          }
        },
        awaken(enemy) { spawns[enemy.kind]?.awaken?.(enemy); },
        receive(enemy,item) { return spawns[enemy.kind]?.receive?.(enemy,item) ?? false; }
      };
    }
  };
  const objects=[];
  const sites=[
    {name:"Pjaca",title:"Pjaca · People's Square",approach:[18,24],labelOffset:[0,16]},
    {name:"Voćni trg",title:"Voćni trg · Fruit Square",approach:[18,38],labelOffset:[0,16]},
    {name:"Prokurative",title:"Prokurative · Republic Square",approach:[4,36],bounds:[0,27,9,45],labelOffset:[36,4]},
    {name:"Marmontova",approach:[10,31],bounds:[9,7,12,47],labelOffset:[33,6]},
    {name:"Peškarija",title:"Peškarija · Fish Market",approach:[13,17],bounds:[12,12,18,18],labelOffset:[0,16]},
    {name:"HNK Split",title:"HNK Split · Croatian National Theatre",approach:[8,5],bounds:[-2,-1,9,11],labelOffset:[0,16]},
    {name:"Dioklecijanova palača",title:"Dioklecijanova palača · Diocletian’s Palace",approach:[45,24],labelOffset:[0,16]},
    {name:"Zlatna vrata",title:"Zlatna vrata · Golden Gate",approach:[45,10],labelOffset:[0,16]},
    {name:"Grgur Ninski",title:"Grgur Ninski · Gregory of Nin",approach:[43,8],labelOffset:[0,-2]},
    {name:"Đardin",title:"Đardin · Strossmayer Park",approach:[56,6],bounds:[50,0,67,11],labelOffset:[0,16]},
    {name:"Željezna vrata",title:"Željezna vrata · Iron Gate",approach:[24,24],bounds:[23,22,27,27],labelOffset:[30,-2]},
    {name:"Srebrna vrata",title:"Srebrna vrata · Silver Gate",approach:[66,24],bounds:[64,22,68,27],labelOffset:[0,-2]},
    {name:"Mjedena vrata",title:"Mjedena vrata · Bronze Gate",approach:[45,45],bounds:[42,45,48,47],labelOffset:[33,16]},
    {name:"Peristil",title:"Peristil · Peristyle and Sphinx",approach:[44,30],bounds:[41,26,49,36],labelOffset:[27,8]},
    {name:"Sv. Duje",title:"Sv. Duje · Cathedral and Bell Tower of St Domnius",approach:[51,34],bounds:[49,26,59,37],labelOffset:[27,8]},
    {name:"Jupiterov hram",title:"Jupiterov hram · Temple of Jupiter",approach:[36,33],bounds:[31,31,41,35],labelOffset:[3,16]},
    {name:"Vestibul",title:"Vestibul · Vestibule",approach:[44,40],bounds:[42,38,48,43],labelOffset:[-24,16]},
    {name:"Podrumi",title:"Podrumi · Palace Cellars",approach:[45,43],bounds:[41,43,49,45],labelOffset:[24,4]},
    {name:"Papalićeva palača",title:"Papalićeva palača · Split City Museum",approach:[54,21],bounds:[50,15,59,23],labelOffset:[0,-4]},
    {name:"Etnografski muzej",title:"Etnografski muzej · Ethnographic Museum",approach:[54,38],bounds:[51,37,60,42],labelOffset:[48,8]},
    {name:"Triklinij",title:"Triklinij · Imperial Dining Hall Remains",approach:[59,35],bounds:[59,35,65,37],labelOffset:[34,11]},
    {name:"Pazar",title:"Pazar · Green Market",approach:[83,24],bounds:[69,8,88,26],labelOffset:[0,16]},
    {name:"Riva",approach:[43,50],labelOffset:[0,16]},
    {name:"Mandrač",approach:[12,50],bounds:[1,50,30,60],labelOffset:[0,16]},
    {name:"Shipwrights’ Quay",approach:[111,64],labelOffset:[0,16]},
    {name:"Outer Mole",approach:[141,76],labelOffset:[0,16]}
  ];
  const mapColors={p:"#b5a78d",s:"#e3d1ae",k:"#c9b894",q:"#e7d5b5","~":"#3a8494",
    e:"#cccbba",r:"#677579",v:"#c8c2af",a:"#dcbf89",b:"#bfab8a",g:"#89a17c",h:"#ad7157",w:"#968d7e",c:"#d6b378",m:"#bc8560",t:"#578270",j:"#b99e79",
    u:"#515866",f:"#a8a9a0",i:"#819b77",o:"#ae5946",x:"#8f8273",z:"#e9e2cf",y:"#c9d2d6"};
  function fill(x,y,w,d,code) {
    for (let row=y;row<y+d;row++) {
      grid[row-north].fill(code,x-west,x-west+w);
      if (groundCodes.includes(code)) surfaces[row-north].fill(code,x-west,x-west+w);
    }
  }
  function place(type,x,y,w,d,code,variant=0) {
    objects.push({type,x,y,w,d,variant});
    if (code) fill(x,y,w,d,code);
  }
  function lane(points,size,code) {
    for (let i=1;i<points.length;i++) {
      const [ax,ay]=points[i-1], [bx,by]=points[i], steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay));
      for (let j=0;j<=steps;j++)
        fill(Math.round(ax+(bx-ax)*j/steps),Math.round(ay+(by-ay)*j/steps),size,size,code);
    }
  }
  function terrace(x,y,length,depth,seed) {
    let used=0, i=0;
    while (used<length-2) {
      const n=World.noise(seed,i++,43);
      const w=Math.min(length-used,3+Math.floor(n*3));
      const setback=n>.58?1:0;
      place("house",x+used,y+setback,w,depth-setback,"h",seed+i);
      used+=w+(i%3===0?1:0);
    }
  }
  // Paving reserves the two Roman axes and the ceremonial court.
  fill(0,0,156,53,"p");
  fill(12,23,156-12,3,"s");
  fill(43,0,4,47,"s"); fill(14,19,10,11,"q"); fill(40,26,10,12,"q");
  fill(0,47,156,6,"q"); fill(0,52,156,1,"k");

  // Marmontova leads from the theatre to the Riva, between Republic Square
  // and the fish market. The square opens south, with a side passage to the street.
  fill(9,6,3,41,"s"); fill(1,27,7,19,"q"); fill(7,34,3,2,"s");
  fill(12,12,6,6,"q"); fill(2,5,13,4,"q");
  fill(50,1,17,10,"g"); fill(50,6,17,2,"p"); fill(56,1,2,10,"p");
  fill(36,32,5,2,"s"); fill(50,20,9,3,"q");

  // The fruit square sits one turning inland from the Riva, south of the Pjaca.
  fill(12,34,11,9,"q"); fill(20,30,2,4,"s"); fill(18,43,3,4,"s");

  // The working harbour east of the old town.
  fill(89,53,38,13,"k"); fill(105,66,13,4,"j");
  // The headland that carries the port south and closes Bačvice bay on the west:
  // quays on the harbour side, a park and promenade above the beach.
  fill(136,53,16,17,"k"); fill(137,70,15,15,"k"); fill(139,85,11,8,"k"); fill(142,93,6,4,"k");
  // The park keeps an uneven outline: each side wanders on its own smooth noise.
  const wander=(y,seed)=>{
    const i=Math.floor(y/4), t=y/4-i, k=t*t*(3-2*t);
    return World.noise(seed,i,91)*(1-k)+World.noise(seed,i+1,91)*k-.5;
  };
  const parkWest=y=>Math.round(142.8+wander(y,2)*4+(y<60 || y>88?1.2:0));
  const parkEast=y=>Math.min(y<85?150:148,Math.round(149.4+wander(y,23)*4.6-(y<60?1:0)));
  for(let y=53;y<=93;y++) fill(parkWest(y)-2,y,2,1,"q");
  for(let y=58;y<=91;y++) fill(parkWest(y),y,parkEast(y)-parkWest(y),1,"g");
  for(let y=55;y<=91;y++) fill(parkEast(y),y,1,1,"q");

  // A roofscape of attached dwellings broken by stepped lanes and small courts.
  for (const [x,y,l,d,seed] of [
    [18,9,5,6,15],
    [12,26,3,5,40],[12,42,3,3,47],
    [26,14,8,6,53],[35,14,7,5,54],[29,21,12,2,55],[60,14,5,8,56],[27,26,11,4,62],
    [28,37,10,5,67],[60,38,5,4,69]
  ]) terrace(x,y,l,d,seed);

  // Trg Gaje Bulata (art in gaje-bulata.js), by the real compass: the theatre
  // faces east over the square, between the dormered house and the Venetian
  // bastion. The ochre corner house stands across the square, the Prima block
  // and the brown house beyond it, and Marmontova 3 on the way to Prokurative.
  // West of x=0 the land is only laid later, so pave under those tiles first.
  fill(-2,0,2,14,"p"); fill(6,-1,9,9,"q"); // The bus station: a platform on the west and a bay the buses turn in.
  fill(19,0,1,7,"q"); fill(20,0,8,7,"r");
  place("theatre",-1,1,7,8,"c");
  place("bulataBastion",-1,10,4,3,"w");
  place("bulataDormers",4,-4,10,3,"h");
  place("bulataCorner",15,0,4,6,"h");
  place("bulataPrima",28,0,7,6,"h");
  place("busStation",19,0,1,7,"m");
  place("bulataBrown",28,7,6,4,"h");
  place("bulataMarmont",2,20,7,5,"h");
  // Marmontova (art in marmontova.js): the sulphur baths front and the houses
  // that face the street, its polished paving and lamps.
  place("marmontFront",2,14,7,6,"h",0);
  place("marmontPaving",9,9,3,38,null);
  for (const [x,ys] of [[9,[12,16,20,24,28,32,38,42]],[11,[14,18,22,26,30,36,40,44]]])
    for (const y of ys) place("marmontLamp",x,y,1,1,"m");
  for (const y of [2,4,5,7]) place("squareLamp",7,y,1,1,"m");
  for (const [i,[x,y]] of [[8,-1],[10,-1],[12,-1],[14,2],[14,4],[13,7],[8,8]].entries())
    place("palmTub",x,y,1,1,"m",i);
  // Gajin gaj: the Dobri fountain among its lawns, the monument and benches.
  fill(9,0,2,2,"g"); fill(13,0,1,2,"g"); fill(12,5,2,2,"g");
  place("fountain",11,0,2,2,"c"); place("gardenFigure",11,5,1,1,"m");
  place("bench",9,3,2,1,"m"); place("bench",12,3,2,1,"m");
  place("fishHall",12,12,6,3,"c");
  for (const x of [12,16]) place("fishCounter",x,16,2,1,"m");
  place("arcadeWing",0,26,9,2,"h");  // north range
  place("arcadeWing",0,28,2,16,"h",1);
  // The east range of Prokurative turns its back, a row of house fronts, to Marmontova.
  place("marmontFront",7,28,2,6,"h",1);
  place("marmontFront",7,36,2,4,"h",2); place("marmontFront",7,40,2,4,"h",3);
  for (const [x,y] of [[51,2],[61,2],[64,3],[51,8],[62,8]]) place("olive",x,y,2,2,"t");
  place("fountain",58,4,2,2,"c"); place("bench",53,5,2,1,"m");
  place("peristilPalazzi",36,29,3,4,"h");
  place("peristilPalazzi",38,26,2,3,"h",1);
  place("courtWall",36,34,3,1,"w");
  place("papalic",50,15,8,5,"c");
  fill(49,37,10,2,"q");
  fill(49,26,11,11,"q");
  place("vestibulHouse",49,39,2,4,"h");
  place("ethnographicCourt",52,39,5,3,"c");
  place("tricliniumRemains",60,35,5,2,"c");

  // Rectangular palace enceinte with four corner towers and open axial gates.
  for (const y of [12,45]) {
    place("wall",24,y,18,1,"w",y===45?2:0);
    place("wall",48,y,19,1,"w",y===45?2:0);
    place("gate",42,y,6,1,null,y===12?3:4);
    for (const post of [42,47]) fill(post,y,1,1,"w");
  }
  for (const x of [24,66]) {
    place("wall",x,13,1,9,"w",1);
    place("wall",x,27,1,18,"w",1);
    place("gate",x,22,1,5,null,x===24?5:6);
    for (const post of [22,26]) fill(x,post,1,1,"w");
  }
  for (const x of [23,65]) for (const y of [11,44]) place("tower",x,y,3,3,"w");
  // Later homes occupy bays of the seaward wall. Keep the Bronze Gate clear.
  for (const [x,w,v] of [[28,4,0],[32,4,1],[36,4,2],[53,4,1],[57,3,2],[61,3,0]])
    place("wallHouse",x,43,w,3,"h",v);
  for (const x of [39,49]) place("guard",x,10,2,2,"w");

  place("arnir",36,2,5,4,"c");
  place("arnirTower",40,1,2,2,"c");
  place("bishopPlinth",42,6,3,1,"c");
  place("temple",31,31,5,5,"c",1);
  place("cathedral",52,27,7,7,"c"); place("campanile",49,29,3,3,"c");
  for (const x of [40,48]) {
    for (const y of [26,28,30,32,34]) place("column",x,y,1,1,"c",1);
    place("colonnade",x,26,1,9,null);
  }
  place("protiron",41,35,7,2,null);
  for (const x of [41,43,45,47]) fill(x,36,1,1,"c");
  place("vestibule",42,38,6,5,null);
  // An axial passage passes through the circular vestibule to the southern gate.
  fill(42,39,1,3,"c"); fill(47,39,1,3,"c");
  for (const y of [38,42]) for (const x of [43,46]) fill(x,y,1,1,"c");
  // Two transverse vaults mark the central cellar passage beneath the south range.
  for (const y of [43,44]) {
    place("cellarVault",41,y,8,1,null);
    for (const x of [41,48]) fill(x,y,1,1,"c");
  }
  place("sphinxDais",46,32,2,2,"c",1);
  for(const x of [42,47]) place("cellarSouvenirs",x,44,1,1,"m",x===47?1:0);
  // The way into Roman Split (rift.js): turn the Palace Key here.
  place("palaceKeyhole",44,32,1,1,"c");
  place("milesi",12,31,8,3,"h");
  place("venetianTower",14,41,4,4,"w");
  place("marulic",16,36,1,1,"c");
  place("loggia",14,17,7,2,"c");
  place("clock",22,26,2,2,"c");
  place("rosette",16,21,5,5,null);
  place("rosette",42,28,5,5,null,1);
  place("fountain",16,27,2,2,"c");

  for (const x of [5,14,22,30,38,51,60,69,79,85]) place("palm",x,49,1,1,"t");
  for (const x of [8,26,35,55,64,82]) place("bench",x,51,2,1,"m");
  for (const [x,v] of [[10,0],[16,0],[53,2],[60,2],[77,1]]) place("cafe",x,47,3,2,"m",v);
  for (const x of [3,9,20,32,45,58,70,80,86]) place("bollard",x,52,1,1,"m");

  for (const x of [89,98,107,118,129,141,152]) place("palm",x,49,1,1,"t");
  for (const x of [94,115,133,145]) place("cafe",x,47,3,2,"m",x);
  // The city port: the coach station, then the derelict Dalmacijavino works
  // over its car park (art in port.js).
  place("coachStation",91,54,7,10,null);
  fill(91,54,7,1,"m");
  place("dalmacijavino",100,54,24,5,"h");
  place("portCarPark",100,60,22,4,null);
  PortSplit.parking(place);
  for (const x of [92,101,117,124]) place("bollard",x,65,1,1,"m");
  place("harbourLight",143,93,3,3,"c");
  // Pines, salt cedars and two old villas on the headland.
  place("bacviceVilla",137,56,4,4,"h",1); place("bacviceVilla",145,53,4,4,"h",3);
  for(const [x,y,n] of [[145,60,0],[148,62,3],[146,66,1],[149,69,5],[144,71,2],[147,73,6],[145,77,4],
    [148,80,7],[146,83,8],[144,87,1],[146,89,2]]) place("pine",x,y,1,1,"t",n);
  for(const [x,y,n] of [[149,58,2],[149,64,5],[148,74,1],[149,77,4],[147,86,3]]) place("tamarisk",x,y,1,1,"t",n);
  for(const [x,y] of [[145,64],[147,70],[145,81]]) place("palm",x,y,1,1,"t");
  for(const [x,y,n] of [[143,63,1],[149,67,4],[143,74,2],[148,70,6],[144,84,3],[147,77,5],[143,79,7]])
    place("oleander",x,y,1,1,"t",n);
  // Benches along the promenade look east, over the beach.
  for(const y of [60,68,75,81]) place("bacviceBench",Math.min(parkEast(y),parkEast(y+1))-1,y,1,2,"m");
  place("bacviceSunbathers",147,92,3,1,null);
  // Life on the harbour side: lamps and bollards along the edge, café tables,
  // nets, crates of flowers and walkers on the way to the point.
  for(const y of [57,65,74,83]) place("bollard",136+(y>=70)+(y>=85)*2,y,1,1,"m");
  for(const y of [61,71,80]) place("lanternPost",138,y,1,1,"m");
  place("cafe",138,66,3,2,"m",1); place("marketKiosk",139,55,2,2,"h",1);
  place("netBasket",138,59,2,1,"m"); place("netBasket",138,76,2,1,"m");
  for(const [x,y] of [[141,60],[141,72],[141,84]]) place("stonePlanter",x,y,1,1,"m");
  place("bacviceWalkers",138,63,3,1,null); place("bacviceWalkers",142,88,1,1,null);
  place("bacviceQuay",136,53,16,44,null);
  place("bollard",138,84,1,1,"m"); place("bollard",140,92,1,1,"m");

  // Lučac, the market and the quay east of the palace (art in lucac.js).
  Lucac.stamp({fill,place,lane,tile:(x,y)=>grid[y-north]?.[x-west]});
  Neighbourhoods.build({fill,place,terrace,tile:(x,y)=>grid[y-north]?.[x-west]});
  RegionalArt.cityPort({fill,place,tile:(x,y)=>grid[y-north]?.[x-west]});
  // Cats and gulls on the old town's paving and quays (no collision).
  Details.scatter({place,tile:(x,y)=>grid[y-north]?.[x-west]},[-20,-10,156,66],2,.5);
  const groveTile=(x,y)=>grid[y-north]?.[x-west];
  const treeExclusions=new Set();
  const protectTreeLot=(x,y,w,d)=>{
    for(let j=Math.floor(y);j<y+d;j++) for(let i=Math.floor(x);i<x+w;i++) treeExclusions.add(j*width+i);
  };
  for(const site of [...Kastela.sites,...Solin.sites]) protectTreeLot(site.approach[0],site.approach[1],1,1);
  for(const {x,y,w,d} of objects) if(y<-112) protectTreeLot(x,y,w,d);
  const plantable=(x,y)=>!treeExclusions.has(y*width+x);
  Details.groves({tile:groveTile,place},[Kastela.coastWest,-293,118,-128],4,403,(x,y)=>{
    if(!plantable(x,y) || y>=Kastela.coastY(x)-2) return false;
    // Keep the airfield's mown strip and approaches clear of tall planting.
    const dx=x-Kastela.runway.x, dy=y-Kastela.runway.y;
    const c=Math.cos(Kastela.runway.angle), s=Math.sin(Kastela.runway.angle);
    return Math.abs(dx*c+dy*s)>58 || Math.abs(dy*c-dx*s)>25;
  });
  Details.groves({tile:groveTile,place},[110,-276,265,-108],3,589,plantable);
  // Dense blocks can enclose a lawn. Make any unreachable floor unwalkable grass.
  Details.seal({fill,tile:(x,y)=>grid[y-north]?.[x-west]},{west,north,width,height},
    {x:Math.floor(start.x),y:Math.floor(start.y)});
  sites.push(...CityPlan.sites,...EastSplit.sites,...Neighbourhoods.sites,...Marjan.sites);
  sites.push(...RegionalArt.portSites,...Lucac.sites);
  sites.push(...Solin.sites,...Kastela.sites,...Bunker.sites);
  Sailing.stamp(fill,place,(x,y)=>grid[y-north]?.[x-west]);
  RegionalArt.touchups({place,tile:(x,y)=>grid[y-north]?.[x-west]});
  for (const port of Sailing.ports) sites.push({name:port.name,port,approach:[Math.floor(port.land.x),Math.floor(port.land.y)],labelOffset:[0,-3]});
  for(const berth of Sailing.berths) sites.push({name:berth.name,sea:true,berth,
    approach:[Math.floor(berth.water.x),Math.floor(berth.water.y)]});
  // The liner at anchor. liner.js lays her deck on the map when the game starts.
  sites.push({name:"MS Jadranska Zvijezda",sea:true,approach:[141,149]});
  sites.push({name:Sailing.wreck.name,sea:true,activity:"danger",approach:[Math.floor(Sailing.wreck.x),Math.floor(Sailing.wreck.y)]});
  fill(Math.floor(kerum.x),Math.floor(kerum.y),1,1,"m");
  // Move the far shore of Kaštela Bay away, then everything that holds a place on it.
  Stretch.world({grids:[grid,surfaces],objects,west,north});
  north-=Stretch.by; height+=Stretch.by;
  // Where a bus or lorry loop crosses the cut, pave the whole of the longer leg.
  for(const loop of Traffic.lines.map(line=>Stretch.line(line))) loop.forEach(([ax,ay,radius],i)=>{
    const [bx,by]=loop[(i+1)%loop.length];
    if(ay-by!==Stretch.by && by-ay!==Stretch.by || radius!==.4) return;
    for(let y=Math.min(ay,by)-2;y<Math.max(ay,by)+2;y++)
      for(let x=Math.floor(Math.min(ax,bx))-2;x<=Math.max(ax,bx)+2;x++)
        if("vgpq".includes(grid[y-north]?.[x-west]) && Math.abs(x+.5-(ax+bx)/2)<=2.3)
          fill(x,y,1,1,"r");
  });
  for(const site of sites) {
    const [x,y]=site.approach;
    if(y>=Stretch.cut) continue;
    site.approach=[x,y-Stretch.by];
    if(site.bounds) site.bounds=[site.bounds[0],site.bounds[1]-Stretch.by,site.bounds[2],site.bounds[3]-Stretch.by];
  }
  // The new coast round the head of the bay, then the police and fire stations.
  Priko.build({fill,place,objects,sites,tile:(x,y)=>grid[y-north]?.[x-west]});
  // Police and fire stations take their lots on the finished map.
  Stations.stamp({fill,place,objects,sites,tile:(x,y)=>grid[y-north]?.[x-west]});
  Construction.stamp({fill,place,objects,tile:(x,y)=>grid[y-north]?.[x-west]});
  // Vranjic grows into a half-island in the finished bay.
  Kastela.vranjic({fill,place,tile:(x,y)=>grid[y-north]?.[x-west]});
  for(const spot of [Solin.jure,Solin.jure.approach,Cementara.works,Cementara.bench,Cementara.controls,
    ...Cementara.parts,Cementara.machine,Cementara.stack,Cementara.vent,Kastela.departures,
    Kastela.departureJet,Kastela.runway,...Sailing.shoals]) spot.y=Stretch.y(spot.y);
  // West of the far shore's old edge the land ends in a rounded coast, so that
  // Kaštela and the islands do not stop in a straight line at the channel.
  Stretch.westCoast({grids:[grid,surfaces],west,north,edge:-96});
  Ciovo.build({fill,place,north,tile:groveTile});
  sites.push(...Ciovo.sites.filter(s=>!CiovoTowns.TOWNS.some(t=>t.name===s.name)));
  Trogir.build({fill,place,north,objects,tile:groveTile});
  const fitSite=s=>{ if(s.bounds && s.approach) { const [a,b,c,d]=s.bounds, [x,y]=s.approach; s.bounds=[Math.min(a,x),Math.min(b,y),Math.max(c,x+1),Math.max(d,y+1)]; } return s; };
  sites.push(...Trogir.sights.map(fitSite),...Trogir.sites.map(fitSite));
  TrogirLand.build({fill,place,north,objects,tile:groveTile});
  sites.push(...TrogirLand.sites.map(fitSite));
  CiovoTowns.build({fill,place,north,objects,tile:groveTile});
  sites.push(...CiovoTowns.sites.map(fitSite));
  SolinMore.build({fill,place,tile:groveTile,objects});
  sites.push(...SolinMore.sites.map(fitSite));
  TrogirLand.stations({fill,place,tile:groveTile,objects,sites});
  sites.push(...TrogirLand.stationSites.map(fitSite));
  Brodotrogir.build({fill,place,objects,tile:groveTile});
  sites.push(...Brodotrogir.sites.map(fitSite));
  Stations.stamp({fill,place,objects,sites,tile:groveTile,late:true});
  Construction.stampTrogir({fill,place,objects,tile:groveTile});
  Trogir.sweep(objects,groveTile,fill);
  Trogir.seal({fill,tile:groveTile});
  // Split's own streets, in the same smooth style as those round Trogir.
  for(const {points,half,...style} of [...Neighbourhoods.ribbons(),...Marjan.ribbons()])
    Roadway.town(Stretch.line(points,false),half,style);
  for(const {points,half,...style} of Priko.ribbons()) Roadway.town(points,half,style);
  const bare=Marjan.underRoads(surfaces,west,north,groveTile);
  const drawnPaving=Roadway.finish({place,objects,tile:groveTile,ground:(x,y)=>bare[y-north]?.[x-west],origin:{west,north}});
  {
    // pockets the late building left shut in: the hinterland, the Čiovo villages, Klis
    const [sx0,sy0,sx1,sy1]=SolinMore.REGION, solinRoad=sites.find(s=>s.name==="Rupotina").approach;
    Details.seal({fill,tile:groveTile},{west:sx0,north:sy0,width:sx1-sx0,height:sy1-sy0},{x:solinRoad[0],y:solinRoad[1]});
    Details.seal({fill,tile:groveTile},{west:-1010,north:-300,width:310,height:168},{x:-855,y:-250});
    for(const T of CiovoTowns.TOWNS) {
      const site=sites.find(s=>s.name===T.name), [px,py]=site.approach;
      const l=Math.floor(T.x-T.rx-10), n=Math.floor(T.y-T.ry-12);
      Details.seal({fill,tile:groveTile},{west:l,north:n,width:Math.ceil(T.rx*2+20),height:Math.ceil(T.ry*2+24)},{x:px,y:py});
    }
  }
  {
    // Sights tucked between houses: point each approach at the nearest ground the hero can reach.
    const home=sites.find(s=>s.name==="Rupotina").approach, W=width, id=(x,y)=>(y-north)*W+(x-west);
    const ok=(x,y)=>"pskqjgaborvexz".includes(groveTile(x,y)||"~");
    const seen=new Uint8Array(W*height), stack=[home];
    seen[id(...home)]=1;
    while(stack.length) {
      const [x,y]=stack.pop();
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx=x+a, ny=y+b; if(nx<west || ny<north || nx>=west+W || ny>=north+height || seen[id(nx,ny)] || !ok(nx,ny)) continue; seen[id(nx,ny)]=1; stack.push([nx,ny]); }
    }
    const mine=new Set([...Trogir.sights,...Trogir.sites,...TrogirLand.sites,...CiovoTowns.sites,...SolinMore.sites,...TrogirLand.stationSites]);
    for(const s of mine) {
      if(!s.approach || s.sea) continue;
      const [ax,ay]=s.approach;
      if(seen[id(ax,ay)]) continue;
      let best=null;
      for(let r=1;r<=14 && !best;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) if(Math.max(Math.abs(i),Math.abs(j))===r && seen[id(ax+i,ay+j)] && (!best || i*i+j*j<best.e)) best={e:i*i+j*j,p:[ax+i,ay+j]};
      if(best) { s.approach=best.p; if(s.bounds) { const [a,b,c,d]=s.bounds; s.bounds=[Math.min(a,best.p[0]),Math.min(b,best.p[1]),Math.max(c,best.p[0]+1),Math.max(d,best.p[1]+1)]; } }
    }
  }
  // Late road joins can leave planting on the asphalt or on a one-tile
  // remnant inside a corner. Clear those lots after the final road stamps.
  const roadAt=(x,y)=>grid[y-north]?.[x-west]==="r" || surfaces[y-north]?.[x-west]==="r";
  const streetTrees=new Set(["streetTree","pine","cypress","olive","planeTree","poplar","tamarisk","willow","jadroWillow","palm"]);
  const cardinal=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let i=objects.length-1;i>=0;i--) {
    const {type,x,y,w,d}=objects[i];
    if(!streetTrees.has(type)) continue;
    const cx=Math.floor(x+w/2), cy=Math.floor(y+d/2);
    const inJunction=cardinal.filter(([dx,dy])=>roadAt(cx+dx,cy+dy)).length>=2;
    let onRoad=false;
    for(let j=y;j<y+d;j++) for(let k=x;k<x+w;k++) onRoad ||= roadAt(k,j);
    if(!onRoad && !inJunction) continue;
    objects.splice(i,1);
    for(let j=y;j<y+d;j++) for(let k=x;k<x+w;k++) {
      if(grid[j-north][k-west]!=="t") continue;
      const surface=surfaces[j-north][k-west];
      const betweenLanes=roadAt(k-1,j) && roadAt(k+1,j) || roadAt(k,j-1) && roadAt(k,j+1);
      fill(k,j,1,1,surface==="r" || betweenLanes?"r":"i");
    }
  }

  // Čiovo's pavements are drawn by its road ribbons, so its bare verges are grass.
  for(const [x,y] of Ciovo.verges) if(grid[y-north]?.[x-west]==="v") fill(x,y,1,1,"g");
  // Nor do pale squares lie about the Trogir fields: single pavement tiles with
  // no road beside them read as litter.
  // A scrap of a few pavement tiles in the grass is litter too.
  {
    const seen=new Set();
    for(let y=-300;y<180;y++) for(let x=-1205;x<-660;x++) {
      if(grid[y-north]?.[x-west]!=="v" || seen.has(y*8192+x)) continue;
      const patch=[[x,y]];
      seen.add(y*8192+x);
      for(let n=0;n<patch.length;n++) for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const u=patch[n][0]+a, v=patch[n][1]+b;
        if(grid[v-north]?.[u-west]==="v" && !seen.has(v*8192+u)) { seen.add(v*8192+u); patch.push([u,v]); }
      }
      if(patch.length<12) for(const [u,v] of patch) fill(u,v,1,1,"g");
    }
  }

  // Rounded streets and junctions can paint over sealed grass or an old prop
  // slot. Open the actual paving where no object stands, keeping the rendered
  // surface and the authored footprints of buildings, trees and planters.
  const emptyPaving=new Map();
  const tileId=(x,y)=>(y-north)*width+x-west;
  for(const paving of drawnPaving) {
    const {x,y}=paving;
    if(["i","m","t"].includes(groveTile(x,y))) emptyPaving.set(tileId(x,y),paving);
  }
  const roadDecal=new Set(["roadway","roadDash","crossing"]);
  for(const o of objects) {
    if(o.helper || roadDecal.has(o.type)) continue;
    if(o.cells) {
      for(const [x,y] of o.cells) emptyPaving.delete(tileId(x,y));
      continue;
    }
    for(let y=Math.floor(o.y);y<o.y+o.d;y++) for(let x=Math.floor(o.x);x<o.x+o.w;x++)
      emptyPaving.delete(tileId(x,y));
  }
  for(const {x,y,asphalt} of emptyPaving.values()) grid[y-north][x-west]=asphalt?"r":"v";

  // Hydrants sit at the road edge on the paved verge, within reach of a bumper.
  const occupiedVerge=new Set();
  for(const o of objects) {
    if(o.type==="roadDash" || o.type==="roadway" || o.type==="crossing") continue;
    for(let y=Math.ceil(o.y);y<o.y+o.d;y++) for(let x=Math.ceil(o.x);x<o.x+o.w;x++) {
      if(grid[y-north]?.[x-west]==="v") occupiedVerge.add(y*width+x);
    }
  }
  const hydrants=[];
  for(let y=-118;y<=57;y+=13) for(let x=-43;x<=238;x+=18) {
    let site=null;
    for(let dy=0;dy<7 && !site;dy++) for(let dx=0;dx<9 && !site;dx++) {
      const px=x+dx, py=y+dy;
      if(grid[py-north][px-west]!=="v") continue;
      const side=cardinal.find(([a,b])=>grid[py+b-north][px+a-west]==="r");
      if(!side || occupiedVerge.has(py*width+px)) continue;
      site={x:px,y:py,side};
    }
    if(!site) continue;
    const {x:px,y:py,side:[dx,dy]}=site;
    const variant=cardinal.findIndex(([a,b])=>a===dx && b===dy);
    hydrants.push({index:objects.length,x:px+.5+dx*.20,y:py+.5+dy*.20});
    place("fireHydrant",px,py,1,1,null,variant);
  }

  const mooredHulls=new Set();
  for(const o of objects) if(["boat","ferry","seaRock","portLiner","portCatamaran","mooredBoat","yacht","researchShip",...TrogirSea.hulls].includes(o.type)) {
    for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++) mooredHulls.add(y*width+x);
  }
  // Water under Trogir's bridge decks: closed to walkers, open to small boats.
  const bridgeSpans=new Set(Trogir.spans.map(([x,y])=>y*width+x));
  // A single tile of sea left cut into a quay, a pavement or a road, or shut in
  // by land all round, reads as a hole in the ground: it is filled with the
  // quay or pavement beside it. Coves with a beach or pebbles, jetties, hulls,
  // bridge decks and the dead end of a river are left as they are.
  {
    const at=(x,y)=>grid[y-north]?.[x-west];
    const sides=[[1,0],[-1,0],[0,1],[0,-1]], paved="kqvrps", built="kqvrpshwcmtgi";
    const covered=new Set();
    for(const o of objects) if(!o.helper && o.type!=="roadway")
      for(let y=Math.floor(o.y);y<o.y+o.d;y++) for(let x=Math.floor(o.x);x<o.x+o.w;x++) covered.add(y*width+x);
    const fills=[];
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;x++) {
      const key=y*width+x;
      if(at(x,y)!=="~" || mooredHulls.has(key) || bridgeSpans.has(key) || covered.has(key)) continue;
      const round=sides.map(([dx,dy])=>at(x+dx,y+dy) ?? "~"), land=round.filter(c=>c!=="~");
      if(land.length===3) {
        if(!land.every(c=>built.includes(c)) || !land.some(c=>paved.includes(c))) continue;
        // It must open on to a wider stretch of water, not end a river.
        const [dx,dy]=sides[round.indexOf("~")];
        if(sides.filter(([ex,ey])=>!(ex===-dx && ey===-dy) && at(x+dx+ex,y+dy+ey)==="~").length<2) continue;
      } else if(land.length!==4) continue;
      fills.push([x,y,[..."kqvps"].find(c=>land.includes(c)) ?? (land.includes("r")?"v":land.find(c=>"gaeb".includes(c)) ?? "k")]);
    }
    for(const [x,y,code] of fills) { grid[y-north][x-west]=code; surfaces[y-north][x-west]=code; }
    // A little pocket of sea shut off from the open water between a quay and the
    // shore (as between Škver and Brodarica) is a hole too. Rivers (crossed by
    // roads), sandy lagoons and walled basins keep their water. Each tile takes
    // the ground of the nearest edge, so the quay and the shore both run on.
    const seen=new Set();
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;x++) {
      if(at(x,y)!=="~" || seen.has(y*width+x)) continue;
      const pool=[[x,y]], mine=new Set([y*width+x]), border={};
      let open=false;
      seen.add(y*width+x);
      for(let i=0;i<pool.length && pool.length<=30 && !open;i++) for(const [dx,dy] of sides) {
        const nx=pool[i][0]+dx, ny=pool[i][1]+dy, c=at(nx,ny), key=ny*width+nx;
        if(c===undefined) { open=true; continue; }
        if(c!=="~") { border[c]=(border[c] ?? 0)+1; continue; }
        if(mine.has(key)) continue;
        // Water looked at before belongs to a stretch already found too big.
        if(seen.has(key)) { open=true; continue; }
        seen.add(key); mine.add(key); pool.push([nx,ny]);
      }
      if(open || pool.length>30 || !border.e || border.r || border.a || (border.g ?? 0)>2) continue;
      if(pool.some(([px,py])=>mooredHulls.has(py*width+px) || bridgeSpans.has(py*width+px))) continue;
      let left=pool;
      while(left.length) {
        const now=[], still=[];
        for(const [px,py] of left) {
          const ground=sides.map(([dx,dy])=>at(px+dx,py+dy)).find(c=>c && "jkeqvpgsb".includes(c));
          (ground?now:still).push([px,py,ground]);
        }
        if(!now.length) break;
        for(const [px,py,ground] of now) { grid[py-north][px-west]=ground; surfaces[py-north][px-west]=ground; }
        left=still;
      }
    }
  }
  Sailing.swimBoundaries(objects,(x,y)=>grid[y-north]?.[x-west]==="~" && !mooredHulls.has(y*width+x));
  // Bathers inside every other beach's buoy line, as at Bačvice (bacvice.js).
  Bacvice.placeShoreBathers(objects);
  const rows=grid.map(r=>r.join(""));
  const tile=(x,y)=>rows[y-north]?.[x-west] ?? " ";
  // "x" is rubble left by a collapsed building (see demolition.js). It is never
  // in the authored rows; setTiles writes it at runtime and restoreTiles undoes it.
  const walkable=(x,y)=>"pskqjgaborvexz".includes(tile(x,y));
  const pristineRows=rows.slice();
  function setTiles(x,y,w,d,code) {
    for (let row=y;row<y+d;row++) {
      const i=row-north, s=rows[i];
      if (s===undefined) continue;
      const a=Math.max(0,x-west), b=Math.min(s.length,x-west+w);
      if (b>a) rows[i]=s.slice(0,a)+code.repeat(b-a)+s.slice(b);
    }
  }
  // With a rectangle, only that footprint goes back to the way it was built.
  function restoreTiles(x,y,w,d) {
    if(x===undefined) { for (let i=0;i<rows.length;i++) rows[i]=pristineRows[i]; return; }
    for(let row=Math.floor(y);row<y+d;row++) for(let col=Math.floor(x);col<x+w;col++) {
      const code=pristineRows[row-north]?.[col-west];
      if(code!==undefined) setTiles(col,row,1,1,code);
    }
  }
  const {canTravel,standingPoint,route}=World.walking({width,walkable});
  function roomAt(x,y) {
    const ground=tile(Math.floor(x),Math.floor(y));
    const isWater=ground==="~" || ground===" ";
    for(const berth of Sailing.berths) if(Sailing.distance({x,y},berth.water)<2) return {name:berth.name};
    const [kx0,ky0,kx1,ky1]=Construction.lot;
    if(x>=kx0 && x<kx1 && y>=ky0-1 && y<ky1) return {name:"Karepovac"};
    const [tx0,ty0,tx1,ty1]=Construction.trogirLot;
    if(x>=tx0 && x<tx1 && y>=ty0 && y<ty1) return {name:"Trogir works yard"};
    if(x>=100 && x<200 && y>=126 && y<152) return {name:"MS Jadranska Zvijezda"};
    for(const p of Sailing.ports) if(Math.hypot(x-p.land.x,y-p.land.y)<1.5) return {name:p.name};
    if(isWater && y>=83) {
      const d=Math.hypot(x-Sailing.wreck.x,y-Sailing.wreck.y);
      return {name:d<6?Sailing.wreck.name:d<17?"Red Shoal":"Adriatic Sea"};
    }
    for (const site of sites) {
      if (!site.bounds) continue;
      const [west,north,east,south]=site.bounds;
      if (x>=west && x<east && y>=north && y<south) return {name:site.name};
    }
    if (isWater && (x<0 || x>=156 || y<0)) return {name:"Adriatic Sea"};
    const authored=Stretch.back(y);
    const district=(!isWater && Ciovo.district(x,y)) || Solin.district(x,authored) || Kastela.district(x,authored) || Neighbourhoods.district(x,authored);
    if (district) return {name:district};
    let name;
    if (x>=120 && y>=70) name="Outer Mole";
    else if (x>=88 && y>=53) name="Shipwrights’ Quay";
    else if (y>=53) name="Mandrač";
    else if (y>=46) name="Riva";
    else if (x>67 && x<88 && y<46) name="Pazar";
    else if (x>=12 && x<23 && y>=34 && y<43) name="Voćni trg";
    else if (x<24) name=y>17 && y<31 && x>12?"Pjaca":"Varoš";
    else if (x>66) name="Lučac";
    else if (x>=35 && x<42 && y<8) name="Kapela sv. Arnira";
    else if (x>=42 && x<46 && y>=5 && y<9.5) name="Grgur Ninski";
    else if (y<14 && x>=39 && x<51) name="Zlatna vrata";
    else if (y>25 && y<38 && x>=49 && x<=60) name="Sv. Duje";
    else if (y>25 && y<38 && x>=39 && x<49) name="Peristil";
    else if (y>37 && x>=41 && x<49) name="Vestibul";
    else if (x<38 && y>=30 && y<=37) name="Jupiterov hram";
    else name="Dioklecijanova palača";
    return {name};
  }
  // The checker validates these conservative envelopes against every vertex.
  // Keep unusual silhouettes, painted walls and tile-dependent shore art
  // in the fixed mesh. All other objects can be drawn from their recipes.
  const fixed=new Set((
    "fireStation mosorBackdrop klisFortress koteksTerraces dalmatiaTower portCrane yardWorks sirinaDeck "+
    "cementWorks mallCrane sirinaCrane runway skverJib apronGuides airportBusBays airportServiceTrack"
  ).split(" "));
  const low=new Set((
    "pine forest olive streetTree tamarisk cypress shoreRocks palm oleander lanternPost agave streetLamp "+
    "kastelaHouse kastelaGarden kastelaVilla kastelaVines kastelaOrchard kastelaFlats villa parkedCar stoneHouse "+
    "trogirHouse trogirShop trogirFlats trogirVilla trogirSloop trogirPier trogirVineyard trogirGreenhouse "+
    "trogirRib trogirRunabout mooredBoat fireHydrant roadDash roadway"
  ).split(" "));
  function bounds({type,x,y,w,d}) {
    if(fixed.has(type) || Graffiti.walls.has(type) || Bacvice.types[type] && type!=="tamarisk") return null;
    return {x0:x-2,y0:y-2,x1:x+w+2,y1:y+d+2,z0:-1,z1:low.has(type)?8:18};
  }
  function drawObject(mesh,item) {
    if(!RegionalArt.draw(mesh,item) && !Lucac.draw(mesh,item) && !EastSplit.draw(mesh,item) && !Koteks.draw(mesh,item) && !Bacvice.draw(mesh,item) &&
        !Brodarica.draw(mesh,item) && !GajeBulata.draw(mesh,item) && !Marmontova.draw(mesh,item) && !PortSplit.draw(mesh,item) &&
        !KastelaArt.draw(mesh,item) && !TrogirArt.draw(mesh,item) && !TrogirSights.draw(mesh,item) && !TrogirHeritage.draw(mesh,item) && !TrogirSea.draw(mesh,item) && !TrogirFarm.draw(mesh,item) && !CiovoArt.draw(mesh,item) && !Brodotrogir.draw(mesh,item) && !MarjanArt.draw(mesh,item) && !Solin.draw(mesh,item) && !Priko.draw(mesh,item) && !Stations.draw(mesh,item) && !Construction.draw(mesh,item) && !Details.draw(mesh,item) && !Bunker.draw(mesh,item)) Dalmatia.draw(mesh,item);
  }
  function build({stream=false}={}) {
    const mesh=[];
    Dalmatia.ground(mesh,Roadway.beneath(Marjan.underRoads(surfaces,west,north,tile),west,north),west,north);
    Dalmatia.hinterland(mesh,surfaces,west,north);
    for (const item of objects) {
      const from=mesh.length;
      const extent=stream && bounds(item);
      if(extent) mesh.push({extent,build:()=>{const faces=[]; drawObject(faces,item); return faces;}});
      else drawObject(mesh,item);
      item.faces=[from,mesh.length];
    }
    Graffiti.paint(mesh,objects);
    Kerum.chair(mesh,kerum);
    return mesh;
  }
  const crane=Dalmatia.craneAt(objects.find(o=>o.type==="hotelMarjan"));
  return {crane,width,height,west,north,rows,objects,hydrants,setTiles,restoreTiles,mooredHulls,bridgeSpans,tile,walkable,canTravel,standingPoint,route,roomAt,start,sites,mapColors,build,bounds,get drawSea(){return Dalmatia.drawSea;},
    cloudCornerRadius:38,
    cloudFeather:{west:25,north:9,east:9,south:6},
    cloudBody:.78,
    cloudBanks:[
      {bounds:[-1270,-419,-972,40],direction:"west",feather:20,sideFeather:59},
      {bounds:[-1270,18,-1084,300],direction:"west",feather:22,sideFeather:48},
      {bounds:[-1100,-430,-725,-306],direction:"north",feather:22,sideFeather:83},
      {bounds:[117,-415,310,-331],direction:"north",feather:24,sideFeather:39,opacity:.81}
    ],
    unlitRoad:(x,y)=>x<-688 && y<-182,
    monument,sphinx,kerum,encounter,enemyModel:(actor,now)=>enemyTypes[actor.kind].model(actor,now),
    projectileModel:shot=>shot.type==="pickup"?Items.groundModel(shot):
      Kerum.projectile(shot),
    // Low plinths and the chair block movement while leaving sightlines open.
    sightGrid:{walkable:(x,y)=>walkable(x,y) || (Math.abs(x-Math.floor(monument.x))<2 && y===Math.floor(monument.y)) ||
      (x>=sphinx.x-1 && x<sphinx.x + 1 && y>=sphinx.y-1 && y<=sphinx.y) ||
      (x===Math.floor(kerum.x) && y===Math.floor(kerum.y)) ||
      (x===Math.floor(Solin.jure.x) && y===Math.floor(Solin.jure.y))},
    sunShadows:mesh=>Dalmatia.sunShadows(mesh,width,height,west,north),
    theme:"coastal",paperTone:[.83,.84,.87,4,4,5],mapName:"Split map",regionName:"DALMATIA",objective:"Explore Split or board the ship at Mandrač landing"};
})();
