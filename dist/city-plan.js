"use strict";

// Landmark relationships translated to the play map. The eastern promenade
// bends with the coastal coves.
const CityPlan=(()=>{
  const garage={name:"Kampus Garage",activity:"service",approach:[216,-48],entrance:{x:216.5,y:-45.2},bounds:[212,-51,221,-43],
    bay:[214,-50,219,-45.5],mapOverview:true};
  const sites=[
    {name:"Trg Gaje Bulata",title:"Trg Gaje Bulata · Theatre square",approach:[11,4],bounds:[9,-1,15,9]},
    {name:"Sumporno kupalište",title:"Sumporno kupalište · Sulphur baths",approach:[14,11],bounds:[12,8,17,12]},
    {name:"Palača Nakić",title:"Palača Nakić · Art Nouveau palace",approach:[15,23],bounds:[12,20,17,24]},
    {name:"Sinagoga",title:"Sinagoga · Jewish quarter",approach:[28,21],bounds:[25,18,30,23]},
    {name:"Galerija umjetnina",title:"Galerija umjetnina · Museum of Fine Arts",approach:[38,1],bounds:[34,-4,43,2]},
    {name:"Sv. Dominik",title:"Sv. Dominik · Dominican church",approach:[69,29],bounds:[67,27,72,31]},
    {name:"Šperun",title:"Šperun · Veli Varoš square",approach:[-4,43],bounds:[-6,42,-2,44]},
    {name:"Sv. Frane",title:"Sv. Frane · Franciscan church",approach:[-3,45],bounds:[-5,39,-2,46]},
    {name:"Trg Franje Tuđmana",title:"Trg Franje Tuđmana · West end of the Riva",approach:[4,46],bounds:[-2,44,8,49]},
    {name:"Galerija Meštrović",title:"Galerija Meštrović · Sculpture gardens",approach:[-48,28],bounds:[-54,24,-46,29]},
    {name:"Banovina",title:"Banovina · City Hall",approach:[-26,49],bounds:[-30,44,-23,50]},
    {name:"Pomorska privreda",title:"Pomorska privreda · Zapadna obala",approach:[-20,49],bounds:[-22,44,-17,50]},
    {name:"Zapadna obala",title:"Zapadna obala · West waterfront",approach:[-16,52],bounds:[-31,49,-13,55],mapOverview:true},
    {name:"Hotel Ambasador",title:"Hotel Ambasador · Trumbićeva obala",approach:[-3,48],bounds:[-6,47,-1,52]},
    {name:"Zvončac",title:"Zvončac · Waterfront roundabout",approach:[-33,49],bounds:[-43,39,-31,52]},
    {name:"Meje",title:"Meje · Villas and gardens",approach:[-44,37],bounds:[-52,29,-38,39]},
    {name:"Sustipan",title:"Sustipan · Headland and pavilion",approach:[-21,58],bounds:[-25,52,-17,63]},
    {name:"ACI Marina",title:"ACI Marina · West harbour",approach:[-17,56],bounds:[-18,54,-14,63]},
    {name:"Tenis centar Firule",title:"Tenis centar Firule · Clay courts and centre court",approach:[197,58],bounds:[189,50,212,61]},
    {name:"Ovčice",title:"Ovčice · Pebble cove",approach:[182,62],bounds:[175,58,189,73]},
    {name:"Firule",title:"Firule · Sandy cove and tennis club",approach:[198,62],bounds:[189,53,205,72]},
    {name:"Zenta",title:"Zenta · Marina and breakwater",approach:[214,69],bounds:[204,63,238,86],mapOverview:true},
    {name:"Trstenik",title:"Trstenik · Cove and promenade",approach:[240,72],bounds:[238,60,246,85]},
    {name:"Žnjan",title:"Žnjan · Beach and recreation park",approach:[247,72],bounds:[233,58,265,84]},
    {name:"Krstarica",title:"Krstarica · Split 3’s Cruiser apartments",approach:[212,30],bounds:[204,20,213,32]},
    {name:"Prima 3",title:"Prima 3 · Split 3 shopping arcade",approach:[221,33],bounds:[218,30,226,34]},
    {name:"Papandopulova",title:"Papandopulova · Terraced apartments",approach:[222,45],bounds:[220,34,227,46]},
    {name:"Split 3",title:"Split 3 · Ulica Ruđera Boškovića",approach:[215,27],bounds:[203,17,227,44],mapOverview:true},
    {name:"Kampus West",title:"Kampus West · Garden and lecture terrace",approach:[186,-12],bounds:[168,-29,198,-4]},
    {name:"Kampus",title:"Kampus · University Library",approach:[215,-24],bounds:[204,-37,227,-18],mapOverview:true},
    garage,
    {name:"FESB",title:"FESB · Engineering faculty",approach:[221,-2],bounds:[219,-12,227,-1]},
    {name:"Zgrada tri fakulteta",title:"Zgrada tri fakulteta · Three Faculties Building",approach:[209,-5],bounds:[205,-12,213,-3]},
    {name:"Studentski dom",title:"Studentski dom · Campus residence",approach:[221,8],bounds:[219,0,227,10]},
    {name:"Mertojak",title:"Mertojak · Neighbourhood park",approach:[245,28],bounds:[235,20,252,43]}
  ];
  const streets=[
    [[180,-41],[204,-40],[227,-41],[250,-37],[261,-40]],
    [[177,-79],[197,-73],[224,-73],[245,-66],[261,-66]],
    [[182,17],[193,13],[208,14],[224,12],[242,15],[259,16]],
    [[174,55],[187,48],[202,47],[217,51],[233,47],[249,48],[261,46]],
    [[198,-72],[199,-40],[202,-13],[202,7]],
    [[231,-71],[230,-42],[231,-17],[229,13],[233,47]],
    [[255,-66],[252,-37],[254,-14],[254,16],[249,48]],
    [[201,-13],[211,-16],[230,-17],[254,-14],[261,-14]],
    // The second way into the high-rises: it leaves the road south of the Jadro
    // and ends at the car park west of the towers.
    [[198,-133],[201,-130],[203,-126],[203,-116],[200,-112],[196,-111]]
  ];
  const coastWalk=[[172,60],[181,61],[188,64],[193,63],[198,61],[203,64],[210,68],
    [217,67],[225,63],[231,66],[237,70],[247,71],[261,72]];

  // A car park at the end of the new road and thin footpaths through the lawns
  // between the high-rises. The grass stays; only single tiles are paved, and
  // only where the ground is still open lawn.
  function northAccess({fill,place,tile}) {
    const [lotX,lotY,lotW,lotD]=[189,-108,10,6];
    for(let y=lotY;y<lotY+lotD;y++) for(let x=lotX;x<lotX+lotW;x++)
      if("gv".includes(tile(x,y))) fill(x,y,1,1,"v");
    place("parkingLot",lotX,lotY,lotW,lotD,null);
    for(const row of [lotY,lotY+lotD-2]) for(let i=0;i<lotW;i+=2) {
      const n=World.noise(lotX+i,row,811);
      if(n>.3 && "v".includes(tile(lotX+i,row)) && "v".includes(tile(lotX+i,row+1)))
        place("parkedCar",lotX+i,row,1,2,"m",Math.floor(n*40));
    }
    // Shortest open-lawn route from a tile to any tile of the target row. Bends cost extra, so the
    // paths run straight through the gaps between buildings.
    function route(from,to) {
      const key=(x,y,h)=>x+","+y+","+h, best=new Map(), queue=[{x:from[0],y:from[1],h:4,cost:0,prev:null}];
      best.set(key(from[0],from[1],4),0);
      while(queue.length) {
        queue.sort((a,b)=>a.cost-b.cost);
        const cur=queue.shift();
        if(cur.y===to[1]) {
          const path=[];
          for(let n=cur;n;n=n.prev) path.push([n.x,n.y]);
          return path;
        }
        for(const [h,[dx,dy]] of [[0,[1,0]],[1,[-1,0]],[2,[0,1]],[3,[0,-1]]]) {
          const x=cur.x+dx, y=cur.y+dy;
          if(!"gp".includes(tile(x,y))) continue;
          const cost=cur.cost+1+(cur.h!==4 && cur.h!==h?4:0), id=key(x,y,h);
          if(best.has(id) && best.get(id)<=cost) continue;
          best.set(id,cost); queue.push({x,y,h,cost,prev:cur});
        }
      }
      return [];
    }
    const pave=path=>{ for(const [x,y] of path) if(tile(x,y)==="g") fill(x,y,1,1,"p"); };
    // The lot opens onto the lawn row above the first line of towers, which
    // becomes a footpath all the way east.
    for(let x=lotX+lotW;x<262;x++) if(tile(x,-102)==="g") fill(x,-102,1,1,"p");
    for(let x=lotX;x<lotX+lotW;x++) if(tile(x,-102)==="g") fill(x,-102,1,1,"p");
    // Short cuts south between the blocks to the street along their far side.
    for(const x of [186,200,213,226,238,249,258]) { const r=route([x,-102],[x,-78]); pave(r); }
  }

  function build({fill,place,tile,lane,clear}) {
    function landscape(x,y,w,d,code) {
      for(let row=y;row<y+d;row++) for(let col=x;col<x+w;col++) {
        if("pgsqabekv".includes(tile(col,row))) fill(col,row,1,1,code);
      }
    }
    function fixtures(type,points,w,d,code) {
      for (const [x,y,variant=0] of points) {
        if (Array.from({length:d},(_,j)=>Array.from({length:w},(_,i)=>tile(x+i,y+j)))
          .every(row=>row.every(cell=>"pqsgvabekj".includes(cell)))) place(type,x,y,w,d,code,variant);
      }
    }

    // The theatre and the baths bookend Marmontova. Add the west-facing
    // Pjaca frontage and the two religious buildings beside the palace gates.
    place("sulphurBaths",12,8,5,3,"c");
    place("nakicPalace",12,20,5,3,"h");
    place("synagogue",26,19,3,2,"c");
    place("fineArtsMuseum",35,-3,7,4,"c");
    landscape(35,1,5,1,"q");
    place("dominicChurch",68,27,4,2,"c");
    fixtures("flowerStand",[[16,11,2],[20,27,1],[72,21,0],[74,31,2],[94,19,1]],1,1,"m");
    fixtures("cafe",[[3,30,2],[19,39,1],[37,47,2],[47,48,0],[64,48,2],
      [98,22,1],[130,43,0]],3,2,"m");
    fixtures("cafe",[[5,39,0]],2,2,"m");
    fixtures("stonePlanter",[[14,29],[20,37],[52,0],[60,9],[51,49],[68,51],
      [35,-40],[75,-76],[118,-95],[110,27],[142,11]],1,1,"m");
    fixtures("lanternPost",[[12,18],[22,22],[21,34],[38,8],[55,21],[58,37],[67,26],
      [3,50],[12,51],[34,51],[48,51],[75,49],[-7,30],[-11,40],[-14,51]],1,1,"m");
    fixtures("shopCanopy",[[12,30,0],[22,16,2],[20,34,1],[28,22,2],[58,20,0],
      [74,36,1],[102,27,2],[138,31,0]].filter(([x,y])=>"hc".includes(tile(x,y-1))),1,1,null);

    // The Franciscan church turns the corner of the waterfront; the palace
    // closes the western edge of the open forecourt below Prokurative.
    landscape(-6,41,6,6,"q");
    place("franeChurch",-5,39,5,3,"c");
    place("bajamontiPalace",-2,44,5,2,"h");
    place("rosette",3,44,4,4,null);
    fixtures("flowerStand",[[-6,43,0]],1,1,"m");
    fixtures("stonePlanter",[[-3,43],[7,45],[-7,39]],1,1,"m");
    fixtures("bench",[[5,48],[-8,47]],2,1,"m");

    // The stone waterfront widens past Hotel Marjan toward Baluni and Zvončac.
    landscape(-31,49,18,5,"q");
    landscape(-29,54,13,2,"k");
    landscape(-30,43,13,6,"q");
    place("banovina",-30,44,7,5,"h");
    place("pomorskaPrivreda",-22,44,4,5,"h");
    place("branimirFrontage",-7,44,4,3,"h");
    place("ambasador",-5,49,4,3,"h");
    fixtures("cafe",[[-28,53,1]],2,2,"m");
    fixtures("palm",[[-29,53],[-25,53],[-21,53],[-17,53]],1,1,"t");
    fixtures("lanternPost",[[-29,50],[-23,50],[-18,51],[-14,50]],1,1,"m");
    fixtures("bench",[[-27,51],[-22,52],[-18,52]],2,1,"m");
    fixtures("bollard",[[-28,55],[-24,55],[-20,55],[-16,54]],1,1,"m");

    // Villas, gardens and the gallery bridge the streets and Marjan's pine trails.
    for(const [x,y,v] of [[-49,29,0],[-44,32,1],[-43,26,2]]) {
      landscape(x-1,y-1,7,6,"g");
      place("mejeVilla",x,y,5,3,"h",v);
      landscape(x,y+3,5,1,"q");
    }
    landscape(-53,27,7,2,"q");
    place("sculptureGallery",-53,24,7,3,"c");
    place("islandChapel",-55,27,2,2,"c",1);
    fixtures("gardenFigure",[[-52,27,0],[-47,27,1]],1,1,"m");
    fixtures("stonePlanter",[[-49,33],[-43,36],[-41,29]],1,1,"m");
    fixtures("cypress",[[-45,28],[-38,28],[-46,33],[-42,30]],1,1,"t");
    fixtures("bench",[[-60,-7],[-46,11],[-72,18],[-46,37]],2,1,"m");
    fixtures("waypost",[[-63,-8,0],[-48,12,1],[-54,32,2],[-23,22,0]],1,1,"m");
    for(let x=-25;x<=-17;x++) {
      const shore=[53,57,60,62,63,63,62,60,56][x+25];
      for(let y=56;y<=shore;y++) fill(x,y,1,1,y===shore?"e":"g");
    }
    landscape(-24,56,7,5,"g");
    lane([[-23,47],[-22,51],[-21,54],[-21,58],[-19,59]],1,"s");
    place("sustipanPavilion",-24,56,3,3,"c");
    fixtures("pine",[[-24,54,1],[-20,55,7],[-23,60,4],[-19,60,8],[-18,54,5]],1,1,"t");
    fixtures("bench",[[-22,52],[-20,58]],2,1,"m");
    fill(-19,55,3,2,"k"); fill(-17,55,1,8,"j"); fill(-16,61,4,1,"j");
    place("boat",-16,58,3,1,null,2); place("boat",-16,60,3,1,null,0);
    fixtures("bollard",[[-17,55],[-13,61]],1,1,"m");

    // Bačvice, Ovčice, Firule and Zenta are one shore: a pine wood on a lawn
    // behind the coves, rocky points between them and a path along the water.
    // The ground behind the beaches was bare paving; it becomes the wood's lawn.
    for(let y=50;y<=62;y++) for(let x=176;x<=218;x++) if(tile(x,y)==="p") fill(x,y,1,1,"g");
    // Draw the linked beach walk inside the surveyed sequence of coves.
    lane(coastWalk,2,"q");
    landscape(179,63,7,4,"e"); landscape(194,63,7,3,"a");
    landscape(235,74,28,4,"e");
    // Past Firule: the Zenta headland with its pool, then the marina (Sportska
    // lučica Zenta). As on the chart, a long breakwater closes the basin to the
    // south and turns up its east side to the shore; the entrance is at the
    // south-west, under the headland. A pier runs down the middle from the quay
    // and three pontoons cross it, with boats moored along both sides. The real
    // basin is about 470 × 270 m; here 26 × 13 tiles. Trstenik's beach is east of it.
    fill(204,70,4,10,"p");                 // the headland
    fill(203,80,7,3,"~");                  // the entrance
    fill(210,70,26,13,"~");                // the basin
    fill(208,68,30,2,"k");                 // the north quay
    fill(208,70,2,10,"k");                 // the arm off the headland
    fill(236,70,2,15,"k");                 // the east arm
    fill(210,83,28,2,"k");                 // the breakwater
    fill(222,70,2,10,"j");                 // the middle pier
    for(const y of [72,76,80]) fill(212,y,22,1,"j");
    place("hotelParkPool",204,74,4,2,"c");
    for(const [y,row] of [[71,0],[73,1],[75,2],[77,3],[79,4],[81,5]])
      for(const x of [212,215,218,224,227,230]) {
        const n=World.noise(x,y,733);
        if(n>.14) place("boat",x,y,3,1,null,Math.floor(n*40+row)%4);
      }
    // Rock armour on the seaward face of the breakwater.
    place("coastRocks",208,84,31,4,null,4);
    // Ovčice: a pine grove behind the pebbles, salt cedars and bathers at the water.
    place("bacviceShore",177,60,13,17,null);
    for(const [x,y,n] of [[179,57,1],[181,58,4],[187,58,2],[182,57,0]]) place("pine",x,y,1,1,"t",n);
    for(const [x,y,n] of [[179,62,2],[182,64,5],[187,64,1],[190,63,6]]) place("tamarisk",x,y,1,1,"t",n);
    place("bacviceSunbathers",178,67,5,1,null); place("bacviceSunbathers",186,70,3,1,null);
    place("bacviceUmbrellas",181,67,1,1,null,3);
    place("bacviceBathers",177,68,13,8,null);
    place("playground",184,63,3,3,"m");
    fixtures("cafe",[[176,59,1],[183,59,2],[203,60,0],[225,60,1],[242,68,2],[258,69,0]],3,2,"m");
    fixtures("parasol",[[178,65,0],[184,67,2],[188,67,1],[193,65,2],[199,65,0],[201,65,1],
      [223,67,2],[228,70,0],[238,76,0],[243,77,1],[249,77,2],[254,78,0],[261,76,1]],1,1,"m");
    fixtures("beachTowels",[[180,66,0],[186,68,0],[194,66,0],[227,70,0],[241,77,0],[252,78,0]],2,1,null);
    // Tenis centar Firule behind the sandy cove (art in bacvice.js): three red clay
    // courts in a row running north to south, the centre court with its covered
    // north stand and open west stand, and the club house with the bar terrace
    // over the beach. The real centre has eight clay courts, two hard courts and a
    // stadium court for 1,500; the game keeps the row, the stadium and the bar.
    for(const [x,v] of [[190,0],[194,0],[198,0]]) { fill(x,51,4,7,"q"); place("clayCourt",x,51,4,7,null,v); }
    fill(202,53,9,8,"q"); place("centreCourt",202,53,9,8,null);
    fill(204,53,7,2,"c"); fill(202,53,2,8,"c");
    place("tennisClub",191,58,6,3,"h");
    // Villas under the pines on Put Firula, between the courts and Zenta.
    for(const [x,y,w,d,v] of [[211,55,5,4,1],[212,60,4,4,0]]) {
      let open=true;
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!"pgq".includes(tile(i,j))) open=false;
      if(open) place("bacviceVilla",x,y,w,d,"h",v);
    }
    // Pale limestone at the three points between the coves. The art follows the
    // water's edge inside each rectangle; nobody is blocked by it.
    for(const [x,y,w,d,v] of [[170,64,11,16,0],[185,66,8,10,1],[202,62,7,10,2],[216,63,4,8,3]])
      place("coastRocks",x,y,w,d,null,v);
    place("solarPavilion",251,62,8,4,"h");
    place("beachCanopy",245,64,5,4,"m");
    place("sportCourt",235,61,9,7,null,1);
    fill(235,64,1,1,"m"); fill(243,64,1,1,"m");
    fixtures("stonePlanter",[[188,57],[197,59],[202,56],[223,58],[237,69],[246,69],[253,70],[260,69]],1,1,"m");
    fixtures("bench",[[176,63],[188,60],[192,61],[201,60],[223,65],[239,73],[250,72],[257,73]],2,1,"m");
    fixtures("palm",[[177,62],[185,65],[191,61],[203,65],[221,65],[230,65],[237,72],[245,73],[254,73],[259,74]],1,1,"t");
    fixtures("bollard",[[212,68],[217,68],[227,68],[233,68],[236,76],[236,81]],1,1,"m");
    fixtures("lanternPost",[[207,72],[219,69],[221,66],[232,68],[240,69],[253,71]],1,1,"m");
    // The pine wood: Aleppo pines on the lawns between the road and the coves,
    // spaced so a path always leads between them, with a few stone pines and
    // salt cedars nearer the water.
    for(let y=50;y<=62;y++) for(let x=176;x<=218;x++) {
      const n=World.noise(x,y,571);
      if(n<.42 || tile(x,y)!=="g") continue;
      let room=true;
      for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) if(!"gpv".includes(tile(x+i,y+j))) room=false;
      if(room) place(y>59 && n>.9?"tamarisk":"pine",x,y,1,1,"t",Math.floor(n*97)%9);
    }

    // Ruđera Boškovića links the library forecourt, Split 3 and the coast.
    landscape(213,-32,6,94,"q");
    landscape(205,-27,21,8,"q");
    landscape(205,-12,22,22,"g");
    landscape(213,-12,6,22,"q");
    landscape(205,-6,22,3,"q");
    landscape(217,7,9,3,"q");
    place("campusLibrary",209,-33,12,6,"h");
    place("campusFaculties",206,-11,7,5,"h");
    place("campusFesb",220,-11,6,8,"h");
    place("campusResidence",219,0,7,7,"h");
    landscape(211,17,9,29,"q");
    landscape(203,32,24,2,"q");
    place("splitCruiser",204,20,7,12,"h");
    place("splitSlab",220,19,6,11,"h",1);
    place("splitSlab",204,35,7,10,"h",2);
    place("splitLoggias",220,34,6,10,"h");
    place("splitPrima",218,30,8,3,"h");
    fixtures("cafe",[[204,-23,1],[222,-24,0],[211,33,0],[216,41,1],[239,38,2]],3,2,"m");
    fixtures("stonePlanter",[[212,-24],[220,-24],[214,-18],[214,19],[217,26],[213,35],[217,39],[213,47]],1,1,"m");
    fixtures("streetTree",[[208,-25,2],[222,-26,7],[212,-4,3],[219,-3,5],[207,0,2],[223,8,3],
      [212,21,4],[218,25,3],[217,35,5],[212,43,6]],1,1,"t");
    fixtures("bench",[[209,-23],[210,-3],[214,5],[216,20],[216,37],[223,44]],2,1,"m");
    fixtures("bikeRack",[[219,-21],[217,-4],[219,9],[214,52],[252,69]],2,1,"m");
    fixtures("waypost",[[216,-22,0],[214,18,1],[217,45,2]],1,1,"m");

    // The west block between the campus and Koteks: slabs scattered over one
    // garden, with narrow paved walks between them. The campus garden pieces sit
    // among them. EastSplit.pack leaves the whole block alone (see westCourt).
    const [courtW,courtN,courtE,courtS]=EastSplit.westCourt;
    for(let y=courtN;y<courtS;y++) for(let x=courtW;x<courtE;x++) if(tile(x,y)==="p") fill(x,y,1,1,"g");
    // Walks cross open lawn only, so they never paint over a street or a verge.
    function walk(points,code="q") {
      for(let i=1;i<points.length;i++) {
        const [ax,ay]=points[i-1], [bx,by]=points[i], steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay));
        for(let j=0;j<=steps;j++) {
          const x=Math.round(ax+(bx-ax)*j/steps), y=Math.round(ay+(by-ay)*j/steps);
          if(tile(x,y)==="g") fill(x,y,1,1,code);
        }
      }
    }
    // The sundial court in the middle, then the walks that meet there.
    landscape(174,-17,10,9,"q");
    walk([[163,-38],[163,-30],[162,-30],[162,-20],[163,-20],[163,-4],[165,-4],[165,0]]);
    walk([[174,-38],[174,-29],[173,-29],[173,-19],[175,-19],[175,-17]]);
    walk([[178,-9],[178,-7],[176,-7],[176,3],[177,3],[177,7]]);
    walk([[187,-38],[187,-29],[185,-29],[185,-19],[184,-19],[184,-7],[188,-7],[188,2],[190,2],[190,8]]);
    walk([[155,-20],[168,-20],[168,-19],[181,-19],[181,-17]]);
    walk([[155,-11],[163,-11],[163,-7],[171,-7],[171,-12],[174,-12]]);
    walk([[183,-13],[187,-13],[187,-11],[194,-11],[194,-23],[196,-23]]);
    walk([[163,-29],[173,-29],[173,-30],[184,-30],[185,-29],[196,-29]]);
    walk([[176,-7],[184,-7]]);
    // Eight- to thirteen-floor slabs, spaced so no two stand shoulder to shoulder.
    for(const [x,y,w,d,v] of [
      [166,-37,5,6,356],[177,-37,8,5,889],[190,-36,6,5,869],
      [176,-27,6,6,81],[165,-16,5,6,339],[189,-20,5,6,371],
      [155,-17,5,5,624],[155,-9,5,5,306],[167,-3,7,5,985],
      [179,-4,7,7,215],[191,-5,5,5,836],[190,1,6,5,844]
    ]) place("tallSlab",x,y,w,d,"h",v);
    place("campusLectureTerrace",165,-27,7,6,"c");
    place("campusGlasshouse",188,-28,7,6,"h");
    place("campusSundial",176,-15,6,5,"c");
    // Something to do in the gaps: a court and a playground by the church, a
    // second playground to the south, vegetable beds, benches and bins.
    landscape(155,-37,7,4,"q");
    place("basketCourt",155,-37,7,4,null,1); fill(155,-36,1,2,"m"); fill(161,-36,1,2,"m");
    fixtures("playground",[[155,-21,3],[180,5,8]],4,3,"m");
    fixtures("gardenBeds",[[169,-35,1],[170,-11,2],[183,-24,3],[168,-24,1],[185,-35,2]],3,2,"m");
    fixtures("bench",[[175,-10],[180,-10],[181,-16],[165,-18],[175,-24],[185,-9],[166,-8],[192,-9]],2,1,"m");
    fixtures("bins",[[158,-22],[171,-23],[186,-2],[192,-33]],2,1,"m");
    fixtures("scooter",[[164,-32],[186,-18]],1,1,"m");
    fixtures("cat",[[172,-9,0],[186,-27,1],[161,-4,3]],1,1,null);
    fixtures("waypost",[[196,-22,1],[175,-8,2]],1,1,"m");
    // Pines, olives and flowering shrubs fill the lawn, each with grass all
    // round it so that no walk or doorway is pinched.
    for(let y=courtN+1;y<courtS-1;y++) for(let x=courtW;x<courtE-1;x++) {
      const n=World.noise(x,y,617);
      // The co-cathedral of St Peter is placed on this lawn afterwards.
      if(n>.34 || (x>=153 && x<163 && y>=-33 && y<-22)) continue;
      let room=true;
      for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) if(tile(x+i,y+j)!=="g") room=false;
      if(!room) continue;
      const k=Math.floor(World.noise(y,x,619)*10), v=Math.floor(n*977)%7;
      const type=k<4?"streetTree":k<6?"pine":k<8?"oleander":k<9?"cypress":"agave";
      place(type,x,y,1,1,type==="agave"?"m":"t",v);
    }
    for(const [x,y,w,d] of [[235,22,15,19],[235,-34,12,10],[207,-59,14,11],[240,-62,8,12]])
      landscape(x,y,w,d,"g");
    lane([[238,24],[240,28],[245,28],[247,32],[245,36],[237,39]],2,"v");
    place("sportCourt",236,30,7,6,null,1);
    fill(236,33,1,1,"m"); fill(242,33,1,1,"m");
    fixtures("gardenBeds",[[236,24,1],[246,37,2],[244,-57,1],[245,-32,0]],3,2,"m");
    fixtures("streetTree",[[238,22],[244,23],[248,25],[245,33],[248,40],[237,38],
      [243,-60],[247,-55],[239,-29],[243,-29]],1,1,"t");
    fixtures("bench",[[237,27],[243,29],[247,35],[238,-25]],2,1,"m");

    // East Split: each district gets its own building mix (towers at Visoka,
    // awning slabs and terraces in Split 3, tiled blocks in Bol and Lokve,
    // family houses with yards towards the coast). See east-split.js.
    const blocks=EastSplit.plots({fill,place,tile,clear});
    Details.amenities({fill,place,tile},blocks,[EastSplit.eastSeam]);
    Details.scatter({place,tile},[118,-101,263,59],1,1,[EastSplit.eastSeam]);
    northAccess({fill,place,tile});
    fixtures("flowerStand",[[9,-4,1],[19,-18,2],[39,-42,0],[72,-73,1],[84,70,0],[180,34,2]],1,1,"m");
    fixtures("waypost",[[14,51,0],[80,70,1],[174,59,2],[190,62,1],[220,64,2],[248,71,0]],1,1,"m");
    const [gx,gy,east,south]=garage.bounds, width=east-gx, depth=south-gy-2;
    fill(gx,gy,width,south-gy,"p");
    fill(gx,gy,width,1,"h");
    fill(gx,gy,1,depth,"h");
    fill(east-1,gy,1,depth,"h");
    place("campusGarage",gx,gy,width,depth,null);
  }
  return {sites,streets,build,garage};
})();
