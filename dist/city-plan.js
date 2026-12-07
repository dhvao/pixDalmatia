"use strict";

// Landmark relationships translated to the play map. The eastern promenade
// bends with the coastal coves.
const CityPlan=(()=>{
  const sites=[
    {name:"Trg Gaje Bulata",title:"Trg Gaje Bulata · Theatre square",approach:[8,7],bounds:[2,6,12,9]},
    {name:"Sumporno kupalište",title:"Sumporno kupalište · Sulphur baths",approach:[14,11],bounds:[12,8,17,12]},
    {name:"Palača Nakić",title:"Palača Nakić · Art Nouveau palace",approach:[15,23],bounds:[12,20,17,24]},
    {name:"Sinagoga",title:"Sinagoga · Jewish quarter",approach:[28,21],bounds:[25,18,30,23]},
    {name:"Galerija umjetnina",title:"Galerija umjetnina · Museum of Fine Arts",approach:[52,-1],bounds:[48,-6,57,0]},
    {name:"Sv. Dominik",title:"Sv. Dominik · Dominican church",approach:[69,29],bounds:[67,27,72,31]},
    {name:"Šperun",title:"Šperun · Veli Varoš square",approach:[-4,43],bounds:[-6,42,-2,44]},
    {name:"Sv. Frane",title:"Sv. Frane · Franciscan church",approach:[-3,45],bounds:[-5,39,-2,46]},
    {name:"Trg Franje Tuđmana",title:"Trg Franje Tuđmana · West end of the Riva",approach:[4,46],bounds:[-2,44,8,49]},
    {name:"Galerija Meštrović",title:"Galerija Meštrović · Sculpture gardens",approach:[-29,41],bounds:[-33,36,-25,43]},
    {name:"Sustipan",title:"Sustipan · Headland and pavilion",approach:[-21,58],bounds:[-25,52,-17,63]},
    {name:"ACI Marina",title:"ACI Marina · West harbour",approach:[-17,56],bounds:[-18,54,-14,63]},
    {name:"Ovčice",title:"Ovčice · Pebble cove",approach:[182,62],bounds:[175,58,189,73]},
    {name:"Firule",title:"Firule · Sandy cove and tennis club",approach:[198,62],bounds:[189,53,205,72]},
    {name:"Zenta",title:"Zenta · Marina and breakwater",approach:[210,72],bounds:[205,63,218,84]},
    {name:"Trstenik",title:"Trstenik · Cove and promenade",approach:[225,64],bounds:[218,57,233,77]},
    {name:"Žnjan",title:"Žnjan · Beach and recreation park",approach:[247,72],bounds:[233,58,265,84]},
    {name:"Krstarica",title:"Krstarica · Split 3’s Cruiser apartments",approach:[212,30],bounds:[204,20,213,32]},
    {name:"Prima 3",title:"Prima 3 · Split 3 shopping arcade",approach:[221,33],bounds:[218,30,226,34]},
    {name:"Papandopulova",title:"Papandopulova · Terraced apartments",approach:[222,45],bounds:[220,34,227,46]},
    {name:"Split 3",title:"Split 3 · Ulica Ruđera Boškovića",approach:[215,27],bounds:[203,17,227,44],mapOverview:true},
    {name:"Kampus West",title:"Kampus West · Garden and lecture terrace",approach:[186,-12],bounds:[168,-29,198,-4]},
    {name:"Kampus",title:"Kampus · University Library",approach:[215,-24],bounds:[204,-37,227,-18],mapOverview:true},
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
    [[201,-13],[211,-16],[230,-17],[254,-14],[261,-14]]
  ];
  const coastWalk=[[172,60],[181,61],[188,64],[193,63],[198,61],[203,64],[210,68],
    [217,67],[225,63],[231,66],[237,70],[247,71],[261,72]];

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
    place("fineArtsMuseum",49,-5,7,4,"c");
    landscape(48,-1,9,2,"q");
    place("dominicChurch",68,27,4,2,"c");
    fixtures("flowerStand",[[4,6,0],[16,11,2],[20,27,1],[72,21,0],[74,31,2],[94,19,1]],1,1,"m");
    fixtures("cafe",[[3,30,2],[19,39,1],[37,47,2],[47,48,0],[64,48,2],
      [98,22,1],[130,43,0]],3,2,"m");
    fixtures("cafe",[[5,39,0]],2,2,"m");
    fixtures("stonePlanter",[[3,8],[7,8],[14,29],[20,37],[52,0],[60,9],[51,49],[68,51],
      [35,-40],[75,-76],[118,-95],[110,27],[142,11]],1,1,"m");
    fixtures("lanternPost",[[8,8],[12,18],[22,22],[21,34],[38,8],[55,21],[58,37],[67,26],
      [3,50],[12,51],[34,51],[48,51],[75,49],[-7,30],[-11,40],[-14,51]],1,1,"m");
    fixtures("shopCanopy",[[12,30,0],[22,16,2],[20,34,1],[28,22,2],[58,20,0],
      [74,36,1],[102,27,2],[138,31,0]].filter(([x,y])=>"hc".includes(tile(x,y-1))),1,1,null);

    // The Franciscan church turns the corner of the waterfront; the palace
    // closes the western edge of the open forecourt below Prokurative.
    landscape(-6,41,6,6,"q");
    place("franeChurch",-5,39,5,3,"c");
    place("bajamontiPalace",-2,44,5,2,"h");
    place("rosette",3,44,4,4,null);
    fixtures("cafe",[[-5,46,1]],3,2,"m");
    fixtures("flowerStand",[[-6,43,0]],1,1,"m");
    fixtures("stonePlanter",[[-3,43],[7,45],[-7,39]],1,1,"m");
    fixtures("bench",[[5,48],[-8,47]],2,1,"m");

    // Meje villas and the pine headland add a second public walk beside the
    // existing hotel and fishing pier.
    landscape(-33,36,8,7,"g");
    lane([[-36,35],[-32,40],[-27,41],[-23,43],[-20,47]],1,"s");
    landscape(-32,39,7,3,"q");
    place("sculptureGallery",-32,36,7,3,"c");
    fixtures("gardenFigure",[[-31,40,0],[-27,40,1]],1,1,"m");
    fixtures("stonePlanter",[[-32,41],[-26,41],[-26,45]],1,1,"m");
    fixtures("bench",[[-38,28],[-60,-7],[-46,11],[-72,18],[-33,42],[-29,47]],2,1,"m");
    fixtures("waypost",[[-63,-8,0],[-48,12,1],[-52,29,2],[-23,44,1],[-23,22,0]],1,1,"m");
    for(let x=-25;x<=-17;x++) {
      const shore=[53,57,60,62,63,63,62,60,56][x+25];
      for(let y=50;y<=shore;y++) fill(x,y,1,1,y===shore?"e":"g");
    }
    landscape(-24,54,7,7,"g");
    lane([[-23,47],[-22,51],[-21,54],[-21,58],[-19,59]],1,"s");
    place("sustipanPavilion",-24,56,3,3,"c");
    fixtures("pine",[[-24,54,1],[-20,55,7],[-23,60,4],[-19,60,8],[-18,54,5]],1,1,"t");
    fixtures("bench",[[-22,52],[-20,58]],2,1,"m");
    fill(-19,55,3,2,"k"); fill(-17,55,1,8,"j"); fill(-16,61,4,1,"j");
    place("boat",-16,58,3,1,null,2); place("boat",-16,60,3,1,null,0);
    fixtures("bollard",[[-17,55],[-13,61]],1,1,"m");

    // Draw the linked beach walk inside the surveyed sequence of coves.
    lane(coastWalk,2,"q");
    landscape(179,63,7,4,"e"); landscape(194,63,7,3,"a");
    landscape(235,74,28,4,"e");
    fixtures("cafe",[[176,59,1],[183,59,2],[203,60,0],[225,60,1],[242,68,2],[258,69,0]],3,2,"m");
    fixtures("parasol",[[178,65,0],[184,67,2],[188,67,1],[193,65,2],[199,65,0],[201,65,1],
      [223,67,2],[228,70,0],[238,76,0],[243,77,1],[249,77,2],[254,78,0],[261,76,1]],1,1,"m");
    fixtures("beachTowels",[[180,66,0],[186,68,0],[194,66,0],[227,70,0],[241,77,0],[252,78,0]],2,1,null);
    place("sportCourt",194,52,8,6,null,0);
    fill(198,53,1,4,"m");
    place("solarPavilion",251,62,8,4,"h");
    place("beachCanopy",245,64,5,4,"m");
    place("sportCourt",235,61,9,7,null,1);
    fill(235,64,1,1,"m"); fill(243,64,1,1,"m");
    fixtures("stonePlanter",[[188,57],[197,59],[202,56],[223,58],[237,69],[246,69],[253,70],[260,69]],1,1,"m");
    fixtures("bench",[[176,63],[188,60],[192,61],[201,60],[223,65],[239,73],[250,72],[257,73]],2,1,"m");
    fixtures("palm",[[177,62],[185,65],[191,61],[203,65],[221,65],[230,65],[237,72],[245,73],[254,73],[259,74]],1,1,"t");
    // Zenta's arm shelters a basin set back from the public path.
    fill(207,75,10,6,"~"); fill(206,73,12,2,"j");
    fill(206,75,2,7,"j"); fill(216,75,2,6,"j"); fill(208,81,5,1,"j");
    for(const [x,y,v] of [[208,76,0],[212,76,1],[209,79,0],[213,79,2]])
      place("boat",x,y,3,1,null,v);
    fixtures("bollard",[[207,78],[211,74],[216,78],[212,81]],1,1,"m");
    fixtures("lanternPost",[[207,72],[214,72],[221,66],[232,68],[240,69],[253,71]],1,1,"m");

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

    // The west garden gives the campus an approach from the residential blocks.
    landscape(168,-29,30,25,"g");
    landscape(169,-21,27,3,"q");
    landscape(176,-27,3,22,"q");
    landscape(186,-24,3,17,"q");
    landscape(173,-9,24,3,"q");
    lane([[195,-19],[197,-22],[198,-23]],2,"v");
    landscape(204,-24,5,3,"v");
    place("campusLectureTerrace",169,-27,7,6,"c");
    place("campusGlasshouse",189,-24,7,6,"h");
    place("campusSundial",189,-14,6,5,"c");
    fixtures("gardenBeds",[[178,-25,1],[182,-23,2],[169,-14,3],[174,-11,1],[181,-8,0],[193,-7,2]],3,2,"m");
    fixtures("olive",[[171,-17,1],[177,-7,2],[191,-29,3]],2,2,"t");
    fixtures("bench",[[171,-20],[178,-22],[185,-20],[191,-17],[194,-11],[182,-6]],2,1,"m");
    fixtures("waypost",[[195,-20,1],[175,-8,2]],1,1,"m");
    for(const [x,y,w,d] of [[235,22,15,19],[235,-34,12,10],[207,-59,14,11],[240,-62,8,12]])
      landscape(x,y,w,d,"g");
    lane([[238,24],[240,28],[245,28],[247,32],[245,36],[237,39]],2,"v");
    place("sportCourt",236,30,7,6,null,1);
    fill(236,33,1,1,"m"); fill(242,33,1,1,"m");
    fixtures("gardenBeds",[[236,24,1],[246,37,2],[208,-55,0],[244,-57,1],[245,-32,0]],3,2,"m");
    fixtures("streetTree",[[238,22],[244,23],[248,25],[245,33],[248,40],[237,38],
      [209,-54],[218,-52],[243,-60],[247,-55],[239,-29],[243,-29]],1,1,"t");
    fixtures("bench",[[237,27],[243,29],[247,35],[208,-50],[238,-25]],2,1,"m");

    // Blocks change with the district. Courts, gardens and passages separate
    // the uphill apartment slabs from the lower seaside terraces.
    const homes=["terraceFlats","brickCourt","cornerFlats","stairTowerFlats"];
    for(let row=-93;row<59;row+=9) for(let col=194;col<258;col+=10) {
      const n=World.noise(col,row,303), x=col+Math.floor(n*3), y=row+Math.floor(n*2);
      const w=5+Math.floor(n*3), d=3+Math.floor(n*3), v=Math.floor(n*4);
      if(x<227 && x+w>203 && y<46 && y+d>-38) continue;
      if(!clear(x,y,w,d)) continue;
      place(row>=44?"house":homes[v],x,y,w,d,"h",Math.floor(n*33));
      fixtures(n>.42?"streetTree":"gardenBeds",[[x+1,y+d+1,v]],n>.42?1:3,n>.42?1:2,n>.42?"t":"m");
      if(n>.68) fixtures("bench",[[x+3,y+d+1]],2,1,"m");
    }
    fixtures("flowerStand",[[9,-4,1],[19,-18,2],[39,-42,0],[72,-73,1],[84,70,0],[180,34,2]],1,1,"m");
    fixtures("waypost",[[14,51,0],[80,70,1],[174,59,2],[190,62,1],[220,64,2],[248,71,0]],1,1,"m");
  }
  return {sites,streets,build};
})();
