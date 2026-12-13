"use strict";

const Kastela=(()=>{
  const villages=[
    {name:"Kaštel Štafilić",x:-15,shore:-136},
    {name:"Kaštel Novi",x:4,shore:-135},
    {name:"Kaštel Stari",x:23,shore:-139},
    {name:"Kaštel Lukšić",x:42,shore:-137},
    {name:"Kaštel Kambelovac",x:61,shore:-134},
    {name:"Kaštel Gomilica",x:80,shore:-131},
    {name:"Kaštel Sućurac",x:101,shore:-126}
  ];
  // Zagreb is locked for now: the airport stands as a building site and nobody
  // flies out. Everything behind it is kept; `open:true` brings it all back.
  const flights={open:false, soon:"Airport under construction. New destinations are coming soon!"};
  const departures={x:-53.5,y:-149.5};
  const runway={x:-60,y:-177,length:76,width:5.8,angle:Math.atan2(-.62,.78)};
  const departureJet={x:-64,y:-167,angle:.16,z:0};
  const brodosplit={name:"Brodosplit",title:"Brodosplit · Škver shipyard",mapLabel:"Shipbuilding",activity:"service",
    approach:[34,-98],bounds:[19,-119,63,-93],mapOverview:true};
  const sites=[
    {name:"Split Airport",title:"Split Airport · SPU Departures",mapLabel:flights.open?"Flight to Zagreb":"Under construction",activity:"travel",
      approach:[Math.floor(departures.x),Math.floor(departures.y)],bounds:[-69,-154,-39,-146]},
    {name:"Airport coach station",title:"Airport coach station · Resnik",approach:[-46,-141],bounds:[-56,-143,-39,-136]},
    {name:"Runway viewpoint",title:"Runway viewpoint · 05/23",approach:[-83,-148],bounds:[-89,-151,-77,-144]},
    {name:"Resnik viewing garden",approach:[-86,-135],bounds:[-94,-141,-77,-131]},
    ...villages.map(({name,x,shore})=>({name,approach:[x,shore-3],bounds:[x-8,shore-12,x+9,shore+2]})),
    {name:"Salona",title:"Salona · Amphitheatre ruins",approach:[126,-152],bounds:[120,-159,134,-149]},
    {name:"Solin",title:"Solin · Head of Kaštela Bay",approach:[135,-122],bounds:[127,-129,146,-114]},
    {name:"Škver fitting quay",approach:[36,-115],bounds:[36,-118,40,-113]},
    brodosplit
  ];
  const traffic=[
    {line:[[-63,-144],[-40,-144],[-30,-147],[-22,-146],[-24,-140],[-55,-136],[-64,-137]],
      vehicle:"coach",length:4.65,width:1.30,speed:3.9,start:3,stop:12},
    {line:[[-12,-149],[17,-147],[45,-149],[69,-145],[96,-142],[112,-138],
      [112,-149],[91,-154],[61,-156],[38,-158],[13,-155],[-11,-158]],
      vehicle:"minibus",length:3.25,width:1.10,speed:4.3,start:68,stop:119},
    // The flatbed loops through Solin: along the main road, over the Jadro,
    // round the east side of town and back past Salona's south wall.
    {line:[[122.5,-137.5],[133,-137],[145,-126],[150,-114],[158,-113],[163,-124],
      [160,-141],[146,-147],[128,-146],[121,-143]],
      vehicle:"flatbed",length:3.85,width:1.19,speed:3.8,start:14}
  ];
  const villageLandmarks=[
    ["stoneParish",0,-144,4,3,"c",0], ["stoneParish",38,-144,4,3,"c",1],
    ["vitturi",45,-138,5,4,"c",0], ["cambiTower",63,-136,2,2,"c",0],
    ["wharfStore",104,-130,4,3,"h",0]
  ];
  const streets=[
    [[140,-102],[146,-107],[150,-114],[145,-126],[133,-137],[112,-138]],
    [[112,-138],[104,-132]], [[128,-146],[126,-149]],
    [[-22,-146],[-12,-149]], [[-63,-144],[-75,-143],[-87,-143]]
  ];

  const coast=[[-96,-127],[-70,-129],[-51,-131],[-31,-132],
    ...villages.map(({x,shore})=>[x,shore]),[113,-123],[123,-120],[134,-108],[149,-111],[159,-113]];
  function terrain(fill) {
    for(let i=1;i<coast.length;i++) {
      const [a,h]=coast[i-1],[b,k]=coast[i];
      for(let x=a;x<(i===coast.length-1?b+1:b);x++) {
        const edge=Math.round(h+(k-h)*(x-a)/(b-a)), ridge=-218+Math.round(3*Math.sin(x*.10));
        fill(x,ridge,1,edge-ridge-2,"g");
        fill(x,edge-2,1,3,"e");
      }
    }
    // The road crosses the low ground at the head of the bay into Kopilica.
    fill(139,-117,20,14,"p");
  }

  function build({fill,place,tile,lane}) {
    function open(x,y,w,d,ground="pqgvsebk") {
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!ground.includes(tile(i,j))) return false;
      return true;
    }
    function set(type,x,y,w,d,code,variant=0) {
      if(type==="house") {
        // Leave a full kerb tile for the eaves and balconies.
        for(let j=y-1;j<=y+d;j++) for(let i=x-1;i<=x+w;i++) if(tile(i,j)==="r") return;
      }
      if(open(x,y,w,d) && !villageLandmarks.some(([,a,b,e,f])=>x<a+e && a<x+w && y<b+f && b<y+d))
        place(type,x,y,w,d,code,variant);
    }
    function tint(x,y,w,d,code) {
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if("pgvqsekb".includes(tile(i,j))) fill(i,j,1,1,code);
    }
    function trail(points) {
      for(let i=1;i<points.length;i++) {
        const [x,y]=points[i-1],[endX,endY]=points[i];
        const steps=Math.max(Math.abs(endX-x),Math.abs(endY-y));
        for(let k=0;k<=steps;k++) {
          const u=Math.round(x+(endX-x)*k/steps), v=Math.round(y+(endY-y)*k/steps);
          if(tile(u,v)==="g") fill(u,v,1,1,"b");
        }
      }
    }
    for(const [index,{x,shore}] of villages.entries()) {
      tint(x-8,shore-10,17,9,"p");
      tint(x-3,shore-6,7,5,"q");
      lane([[x-7,shore-3],[x,shore-3],[x+7,shore-3]],1,"s");
      for(const [dx,dy,w,d] of [[-8,-10,4,3],[-3,-10,3,3],[2,-11,4,3],[6,-10,3,3],
        [-8,-5,3,2],[5,-6,3,2],[-8,-16,4,3],[-2,-16,3,3],[5,-16,4,3]]) {
        set("house",x+dx,shore+dy,w,d,"h",31+index*9+dx+dy);
      }
      set("bench",x+1,shore-5,2,1,"m");
      set("flowerStand",x-2,shore-4,1,1,"m",index%3);
      set("stonePlanter",x-4,shore-5,1,1,"m");
      set("fishCounter",x+3,shore-2,2,1,"m");
      set("lanternPost",x-6,shore-3,1,1,"m");
      if(index!==5) {
        fill(x-2,shore,2,4,"j");
        fill(x-2,shore+3,6,1,"j");
        place("boat",x,shore+1,3,1,null,index%4);
      }
      set("busShelter",x+3,shore-13,4,1,"m");
    }
    // Castles occupy the water's edge. Kaštilac is reached across a short causeway.
    fill(44,-139,7,6,"q");
    for (const landmark of villageLandmarks) place(...landmark);
    fill(81,-131,2,8,"j"); fill(78,-126,8,5,"q");
    place("kastilac",78,-126,8,5,null);
    for(const x of [78,79,83,84,85]) fill(x,-126,1,1,"w");
    fill(78,-125,1,4,"w"); fill(85,-125,1,4,"w"); fill(78,-122,8,1,"w");
    place("house",79,-124,2,2,"h",45); place("boat",85,-128,3,1,null,2);
    set("stonePlanter",85,-135,1,1,"m");

    coastDetails({place,fill,open,set,tint,trail});
    // Orchard plots, terraces and dry-stone edges climb inland from the coast.
    // Solin (solin.js) owns the ground east of x 110.
    for(let row=-205;row<=-161;row+=9) for(let col=-18;col<110;col+=9) {
      const n=World.noise(col,row,19), px=col+Math.floor(n*3), py=row+Math.floor(n*2);
      if (n>.69) {
        set("house",px,py,4,3,"h",Math.abs(px+py));
        set("dryStoneWall",px,py+4,4,1,"w",0);
      } else if(n>.41) {
        set("gardenBeds",px,py,4,2,"m",Math.floor(n*4));
        set("olive",px+1,py+3,2,2,"t");
        set("olive",px+4,py+3,2,2,"t");
      } else if(n>.21) set("pine",px,py,2,2,"t",Math.floor(n*40));
      else set("karst",px,py,3,2,"c");
    }
    for(let x=-90;x<=135;x+=13) {
      set("ridgeFace",x,-216,7,3,"c",Math.abs(x)%3);
      set("pine",x+8,-215,2,2,"t",1);
    }
    tint(120,-158,13,9,"b");
    place("salonaArena",120,-158,13,8,null);
    fill(120,-158,13,1,"c");fill(120,-157,1,6,"c");fill(132,-157,1,6,"c");
    fill(120,-151,5,1,"c");fill(128,-151,5,1,"c");
    set("antiquity",130,-149,2,1,"c",1);
    set("bench",121,-149,2,1,"m");
    tint(131,-126,8,8,"q");
    set("olive",133,-119,2,2,"t");
    set("fountain",134,-125,2,2,"c");
    set("marketKiosk",137,-121,2,2,"h",1);

    airport({fill,place,tile,tint,set,trail});
    shipyard({fill,place});
  }

  // Škver: the great hall on the west, the crane's loading pad beside its door,
  // and the quay where the ship is built afloat (works.js).
  function shipyard({fill,place}) {
    fill(20,-105,43,10,"k");
    fill(22,-95,39,2,"v");
    fill(20,-118,43,13,"j");
    // A bigger yard: a wider east apron for the tower cranes. Nothing is authored
    // north of row -119, where the bay is stretched (stretch.js).
    fill(62,-118,5,18,"j");
    fill(67,-118,10,10,"j");
    fill(10,-118,10,8,"j");
    fill(32,-104,5,10,"q");

    place("greatHall",20,-114,12,15,"h");
    place("yardWorks",32,-118,24,18,null);
    for(const x of [32,55]) for(const y of Works.rails.posts) if(y>-118) fill(x,Math.floor(y),1,1,"c");
    fill(40,-101,1,1,"c");

    place("skverJib",57,-110,3,3,"c");
    for(const [x,y] of [[14,-118],[26,-118],[63,-118],[73,-118],[47,-98]]) place("portCrane",x,y,3,3,"c");
    place("wharfStore",58,-100,4,3,"h");
    place("skverSteel",58,-104,2,2,"m");
    place("skverSteel",57,-116,3,2,"m");
    for(const [x,y] of [[31,-117],[60,-117],[61,-108],[65,-104]]) place("bollard",x,y,1,1,"m");
    place("waypost",32,-96,1,1,"m",1);
    place("bench",36,-97,2,1,"m");
  }

  function coastDetails({place,fill,open,set,tint,trail}) {
    for (const [x,y,w,d,variant] of [[-11,-167,8,6,0],[10,-170,8,6,1],[30,-165,9,6,2],
      [51,-172,9,6,0],[73,-170,8,6,1],[92,-166,9,6,2]]) {
      if(!open(x,y,w,d,"g")) continue;
      tint(x,y,w,d,"b");
      place("kastelaVines",x,y,w,d,null,variant);
      for (const row of [y+1,y+3]) fill(x+1,row,w-2,1,"m");
      set("dryStoneWall",x,y+d,w-1,1,"w");
      trail([[x+w-1,y+4],[x+w+2,y+6],[x+w+4,y+10]]);
    }
    // Distinct village yards between the houses, with open aisles along the coast.
    for(const [x,y,w,d,kind] of [[-20,-139,4,2,"oliveCourt"],[1,-141,4,2,"oliveCourt"],
      [24,-146,4,2,"marketCourt"],[37,-140,4,2,"vinePergola"],[58,-140,4,2,"vinePergola"],
      [66,-136,4,2,"fishingYard"],[77,-137,4,2,"fishingYard"],[98,-132,4,2,"boatYard"]]) {
      if(!open(x,y,w,d,"pgqbse")) continue;
      tint(x,y,w,d,"q");
      place("kastelaYard",x,y,w,d,null,kind);
      fill(x,y,w,1,"m");
    }
    for(const [x,y] of [[-16,-144],[7,-146],[21,-145],[43,-143],[56,-143],[72,-143],[91,-138],[107,-133]]) {
      set("pottedCitrus",x,y,1,1,"m",Math.abs(x)%3);
      set("stonePlanter",x+1,y+1,1,1,"m",1);
    }
    for(const [x,y] of [[-5,-160],[16,-163],[37,-161],[68,-166],[84,-162],[103,-159]]) {
      trail([[x-3,y-2],[x,y],[x+2,y+3],[x+3,y+8]]);
      set("cypress",x-2,y+1,1,1,"t",1);
      set("olive",x+2,y-1,2,2,"t",0);
    }
  }

  function airport({fill,place,tile,tint,set,trail}) {
    const {x,y,length,width,angle}=runway,c=Math.cos(angle),s=Math.sin(angle);
    for(let j=-205;j<=-161;j++) for(let i=-94;i<=-29;i++)
      if(tile(i,j)==="g") fill(i,j,1,1,"i");
    fill(-72,-174,36,14,"f");
    fill(-46,-181,8,7,"f");                    // a stand for the water bomber, beside the other aircraft
    // Angled taxi connector from the apron to the middle of the runway.
    for(let j=-191;j<=-167;j++) for(let i=-54;i<=-42;i++) {
      const t=Math.max(0,Math.min(1,(j+.5+189)/22));
      if(Math.abs(i+.5-(-46-6*t))<1.85) fill(i,j,1,1,"f");
    }
    for(let j=-204;j<=-149;j++) for(let i=-94;i<=-26;i++) {
      const dx=i+.5-x,dy=j+.5-y;
      if(Math.abs(dx*c+dy*s)<=length/2 && Math.abs(dy*c-dx*s)<=width/2) fill(i,j,1,1,"u");
    }
    place("runway",x-length/2,y-width/2,length,width,null,angle);
    place("apronGuides",-72,-172,36,12,null);
    place("airportTerminal",-67,-160,25,9,"h");
    tint(-69,-151,31,6,"q");
    place("boardingMark",departures.x-1.5,departures.y-1.5,3,3,null);
    place("airportFootbridge",-45,-151,3,10,null);
    fill(-45,-151,1,1,"c"); fill(-43,-151,1,1,"c");
    fill(-45,-142,3,1,"c");
    place("coachShelter",-56,-141,9,2,null);
    tint(-76,-140,10,7,"v");
    place("parkingBays",-76,-140,10,5,null);
    for(const [px,py,palette] of [[-75,-139,0],[-75,-136,2],[-71,-138,1],[-69,-136,2]])
      set("parkedCar",px,py,2,1,"m",palette);
    set("bench",-53,-141,2,1,"m");
    for(const [px,py] of [[-51,-147],[-42,-148],[-65,-149],[-59,-147]])
      set("stonePlanter",px,py,1,1,"m");
    for(const px of [-55,-50,-45,-41]) set("lanternPost",px,-134,1,1,"m");
    set("marketKiosk",-73,-145,2,2,"h",0);
    set("bench",-84,-150,2,1,"m");
    place("airportFence",-92,-151,16,1,null);
    for(let i=-92;i<-76;i++) if(tile(i,-151)!=="u") fill(i,-151,1,1,"w");
    place("airportHangar",-38,-175,8,6,"h");
    place("airportTower",-38,-161,3,3,"c");
    place("airportHangar",-77,-161,6,4,"h",1);
    place("parkedJet",-56,-168,10,6,null,.09);
    place("baggageTrain",-62,-162,5,2,null);
    place("baggageTrain",-44,-164,5,2,null);
    for(const [px,py,w,d] of [[-92,-204,16,9],[-89,-189,13,11],[-66,-204,12,8]]) {
      let field=true;
      for(let j=py;j<py+d;j++) for(let i=px;i<px+w;i++) if(tile(i,j)!=="i") field=false;
      if(field) place("resnikField",px,py,w,d,null);
    }
    for(const [px,py] of [[-90,-143],[-86,-144],[-77,-147],[-28,-135],[-25,-134],[-21,-135]])
      set("olive",px,py,2,2,"t");

    // Public gardens south of the access road. A path joins the viewing terrace,
    // the airport parking and the low stone wall along the bay.
    trail([[-84,-145],[-87,-141],[-86,-135],[-81,-134],[-76,-136]]);
    trail([[-93,-141],[-93,-136],[-90,-133],[-86,-135]]);
    tint(-89,-138,7,4,"q");
    set("resnikLookout",-89,-138,5,2,null);
    set("dryStoneWall",-90,-132,7,1,"w");
    set("dryStoneWall",-94,-139,2,1,"w");
    for(const [px,py] of [[-92,-140],[-90,-139],[-84,-141],[-81,-140],[-92,-134],[-81,-132],[-79,-136]])
      set("olive",px,py,2,2,"t");
    for(const [px,py] of [[-89,-135],[-84,-135],[-82,-137],[-79,-141],[-78,-133]])
      set("stonePlanter",px,py,1,1,"m");
    set("bench",-87,-134,2,1,"m");
    set("waypost",-83,-139,1,1,"m",1);

    // The eastern fence backs onto a maintenance court with equipment, roof
    // panels and a service apron. Aircraft still have a clear taxi corridor.
    tint(-34,-159,12,8,"p");
    set("resnikDepot",-33,-159,8,5,"h");
    set("baggageTrain",-32,-153,5,2,"m");
    set("airportFence",-33,-151,7,1,null);
    for(const [px,py] of [[-34,-152],[-25,-152],[-21,-156],[-20,-152],[-23,-163]])
      set("olive",px,py,2,2,"t");
    set("busShelter",-31,-143,4,1,"m",1);
    set("marketKiosk",-38,-136,2,2,"h",1);
  }

  function district(x,y) {
    if(y< -128 && x< -24) return y< -192?"Resnik fields":"Resnik";
    if(y< -117 && x>=-24 && x<160) {
      if(y< -168) return "Kozjak foothills";
      return x>=116?"Solin":villages.reduce((a,b)=>Math.abs(x-a.x)<Math.abs(x-b.x)?a:b).name;
    }
  }
  return {flights,departures,runway,departureJet,brodosplit,sites,streets,traffic,terrain,build,district};
})();
