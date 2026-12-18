"use strict";

// Kaštela, the airport and the coast to the west. Everything here is authored in
// the pre-stretch rows (see stretch.js); the north shore of the bay is moved 60 rows
// further away when the map is finished.
//
// From the east: Solin and Salona (kept as they were), then the seven castle towns
// Sućurac, Gomilica, Kambelovac, Lukšić, Stari, Novi and Štafilić, the Divulje base,
// and Split Airport at Resnik. West of it, the road skirts a belt of farms. Art for the
// buildings is in kastela-art.js.
const Kastela=(()=>{
  const {noise}=World;
  // The runway lies inland from Divulje and Resnik, west of the seven towns.
  // Flight and ground-service routes share the airport's local coordinates.
  const shift={x:-553,y:-66}, coastWest=-704;
  const divulje={x:-504,y:19};
  const coast=[
    [coastWest,-123],[-692,-128],[-682,-135],[-654,-137],[-643,-140],
    [-637,-149],[-626,-154],[-613,-156],[-592,-162],[-577,-159],
    [-557,-164],[-547,-165],[-536,-163],[-528,-158],[-504,-158],[-488,-165],
    [-477,-169],[-439,-175],[-422,-179],[-411,-179],[-399,-178],[-378,-177],
    [-359,-175],[-337,-172],[-320,-168],[-293,-165],[-270,-156],[-249,-153],
    [-234,-154],[-209,-152],[-185,-146],[-166,-149],[-143,-146],[-122,-143],
    [-105,-137],[-84,-136],[-67,-139],[-27,-138],[-12,-135],[2,-139],[36,-136],
    [70,-132],[104,-127],[113,-123],[123,-120],[134,-108],[149,-111],[159,-113]
  ];
  function coastY(x) {
    let i=1;
    while(i<coast.length-1 && coast[i][0]<x) i++;
    const [a,h]=coast[i-1],[b,k]=coast[i], t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    const bump=x<-100?Math.sin(x*.13)*1.1+Math.sin(x*.37)*.7:Math.sin(x*.21)*.9+Math.sin(x*.53)*.6;
    return Math.round(h+(k-h)*t+bump);
  }
  const villages=[
    {id:"stafilic",name:"Kaštel Štafilić",x:-514,title:"Kaštel Štafilić · Nehaj tower and the Mastrinka olive"},
    {id:"novi",name:"Kaštel Novi",x:-456,title:"Kaštel Novi · Ćipiko castle"},
    {id:"stari",name:"Kaštel Stari",x:-394,title:"Kaštel Stari · Koriolan castle"},
    {id:"luksic",name:"Kaštel Lukšić",x:-305,title:"Kaštel Lukšić · Vitturi and Rosani castles"},
    {id:"kambelovac",name:"Kaštel Kambelovac",x:-223,title:"Kaštel Kambelovac · Cambi tower"},
    {id:"gomilica",name:"Kaštel Gomilica",x:-155,title:"Kaštel Gomilica · Kaštilac on its sea cliff"},
    {id:"sucurac",name:"Kaštel Sućurac",x:-49,title:"Kaštel Sućurac · Glavica tower"}
  ].map(v=>({...v,shore:coastY(v.x)}));
  const D8=x=>coastY(x)-27;
  const BACK=x=>Math.round((coastY(x-24)+coastY(x)*2+coastY(x+24))/4)-55;
  const marinaX=-124, marinaY=coastY(marinaX);

  // Zagreb is locked for now: the airport stands as a building site and nobody
  // flies out. Everything behind it is kept; `open:true` brings it all back.
  const flights={open:false, soon:"Airport under construction. New destinations are coming soon!"};
  const departures={x:-53.5+shift.x,y:-149.5+shift.y};
  const runway={x:-60+shift.x,y:-177+shift.y,length:76,width:5.8,angle:Math.atan2(-.62,.78)};
  const departureJet={x:-64+shift.x,y:-167+shift.y,angle:.16,z:0};
  const brodosplit={name:"Brodosplit",title:"Brodosplit · Škver shipyard",mapLabel:"Shipbuilding",activity:"service",
    approach:[34,-98],bounds:[19,-119,63,-93],mapOverview:true};
  const S=(x,y)=>[x+shift.x,y+shift.y];
  const orbitalPad={x:shift.x+17.5,y:Stretch.y(shift.y-160.5),entry:{x:shift.x+17.5,y:Stretch.y(shift.y-153.5)}};
  const divuljePoint=(x,y)=>[x+divulje.x,y+divulje.y];
  const trogirApproach=[coastWest,-141], farmApproach=[-695,-155];
  const westernBeaches=[[-647,-629,"Plaža Divulje"],[-594,-569,"Stari Resnik"],[-552,-530,"Gabine"]];
  const beachSites=westernBeaches.map(([a,b,name])=>{
    const x=Math.floor((a+b)/2), y=coastY(x)-5;
    return {name,approach:[x,y],bounds:[x-5,y-3,x+5,y+5]};
  });
  const trogirRoad=[S(-87,-143),[-658,-202],[-675,-188],[-688,-168],farmApproach,trogirApproach];
  const sites=[
    {name:"Split Airport",title:"Split Airport · SPU Departures",mapLabel:flights.open?"Flight to Zagreb":"Under construction",activity:"travel",
      approach:S(Math.floor(-53.5),Math.floor(-149.5)),bounds:[...S(-69,-154),...S(-39,-146)]},
    {name:"Resnik Launch Complex",mapLabel:"Launch complex",activity:"service",mapOverview:true,
      approach:S(17,-154),bounds:[...S(11,-166),...S(24,-152)]},
    {name:"Airport coach station",title:"Airport coach station · Resnik",approach:S(-46,-141),bounds:[...S(-56,-143),...S(-39,-136)]},
    {name:"Runway viewpoint",title:"Runway viewpoint · 05/23",approach:S(-83,-148),bounds:[...S(-89,-151),...S(-77,-144)]},
    {name:"Resnik viewing garden",approach:S(-86,-135),bounds:[...S(-94,-141),...S(-77,-131)]},
    {name:"Divulje base",title:"Divulje · Old seaplane station",approach:divuljePoint(-166,-158),bounds:[...divuljePoint(-184,-176),...divuljePoint(-146,-146)]},
    {name:"Put prema Trogiru",title:"Put prema Trogiru · Western Resnik farms",approach:farmApproach.slice(),bounds:[-704,-187,-688,-144]},
    {name:"Mastrinka olive",title:"Mastrinka · The 1,500-year-old olive",approach:[-506,-162],bounds:[-510,-167,-501,-159]},
    ...beachSites,
    {name:"Marina Kaštela",approach:[marinaX,marinaY+1],
      bounds:[marinaX-9,marinaY-11,marinaX+19,marinaY+18],mapOverview:true},
    ...villages.map(({name,title,x,shore})=>({name,title,approach:[x+2,shore-3],bounds:[x-17,shore-24,x+17,shore+2]})),
    {name:"Salona",title:"Salona · Amphitheatre ruins",approach:[126,-152],bounds:[120,-159,134,-149]},
    {name:"Solin",title:"Solin · Head of Kaštela Bay",approach:[135,-122],bounds:[127,-129,146,-114]},
    {name:"Škver fitting quay",approach:[36,-115],bounds:[36,-118,40,-113]},
    brodosplit
  ];

  // The coast road (D8) and the back road. One minibus loop runs the length of the
  // bay; a second small loop serves the airport forecourt.
  const roadPoints=(f,from,to,step=8)=>{
    const out=[];
    for(let x=from;(from<to?x<=to:x>=to);x+=from<to?step:-step) out.push([x,f(x)]);
    return out;
  };
  const trunk=roadPoints(D8,90,-510);
  const back=roadPoints(BACK,-510,90);
  // Each coastal pocket has a street down to the shore and a second way
  // back up to the main road. Historic waterfronts retain their stone lanes.
  const coastalStreets=villages.slice(1).flatMap((v,i)=>{
    const a=villages[i].x+23, b=v.x-23;
    const frontage=roadPoints(x=>coastY(x)-15,a,b,6);
    const end=frontage.at(-1)[0];
    return [frontage,[[a,D8(a)],[a,coastY(a)-15]],[[end,D8(end)],[end,coastY(end)-15]]];
  });
  // Both ends tie back into the D8. The old alignment belongs to the worksite.
  const sirinaDetour=[[129,-138],[137,-139],[145,-138],[151,-134],[154,-129],
    [154,-125,1.5],[152,-122,1.45],[150,-116,1.55],[150,-114,.65]];
  const traffic=[
    {line:[S(-63,-144),S(-40,-144),S(-30,-147),S(-22,-146),S(-24,-140),S(-55,-136),S(-64,-137)],
      vehicle:"coach",length:4.65,width:1.30,speed:3.9,start:3,stop:12},
    {line:[...trunk,...back],
      vehicle:"minibus",length:3.25,width:1.10,speed:4.3,start:40,stop:119},
    // The flatbed loops through Solin: along the signed detour over the Jadro,
    // round the east side of town and back past Salona's south wall.
    {line:[[122.5,-137.5],...sirinaDetour,[158,-113],[163,-124],
      [160,-141],[146,-147],[128,-146],[121,-143]],
      vehicle:"flatbed",length:3.85,width:1.19,speed:3.8,start:14},
    // A second minibus a long way round the same bay.
    {line:[...trunk,...back],vehicle:"minibus",length:3.25,width:1.10,speed:4.3,start:520,stop:119}
  ];
  const streets=[
    [[112,-138],[122.5,-137.5]], [[150,-114],[146,-107],[140,-102]],
    [[90,D8(90)],[98,D8(98)],[111,-155],[112,-138],[104,-132]],
    [[128,-146],[126,-149]],
    // From the coast road to the airport forecourt, and the access road behind it.
    [[-510,D8(-510)],[-531,-188],[-551,-196],[-569,-202],[...S(-30,-144)],[...S(-63,-144)],[...S(-87,-143)]],
    trogirRoad,
    [[-675,-188],[-675,-167],[-668,-156]],
    [[-547,-194],[-548,-183],[-540,-174]],
    ...coastalStreets,
    // Short streets from the coast road down to each waterfront.
    ...villages.map(v=>[[v.x+9,BACK(v.x)],[v.x+9,v.shore-30]])
  ];

  // ---- ground -------------------------------------------------------------------------------
  const rock=(x,y)=>noise(x,y,9);
  function terrain(fill) {
    const top=-300;
    for(let x=coast[0][0];x<=coast[coast.length-1][0];x++) {
      const edge=coastY(x);
      fill(x,top,1,edge-top-2,"g");
      fill(x,edge-2,1,3,"e");
    }
    // The road crosses the low ground at the head of the bay into Kopilica.
    fill(139,-117,20,14,"p");
  }

  // ---- buildings ----------------------------------------------------------------------------
  function build({fill,place,tile,lane}) {
    function open(x,y,w,d,ground="pqgvsebk") {
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!ground.includes(tile(i,j))) return false;
      return true;
    }
    function set(type,x,y,w,d,code,variant=0) {
      if(type==="house" || type.startsWith("kastela")&&d>=3) {
        // Leave a full kerb tile for the eaves and balconies.
        for(let j=y-1;j<=y+d;j++) for(let i=x-1;i<=x+w;i++) if(tile(i,j)==="r") return false;
      }
      if(!open(x,y,w,d)) return false;
      place(type,x,y,w,d,code,variant);
      return true;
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
    const api={fill,place,tile,lane,open,set,tint,trail};

    for(const [index,v] of villages.entries()) town(api,v,index);
    west(localPlan(api,divulje));
    airport(api);
    coastalNeighbourhoods(api);
    gomilicaMarina(api);
    westernFarms(api);
    inland(api);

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


    shipyard({fill,place});
  }

  // One of the seven castle towns: pebbles and a harbour in front, a stone riva with
  // its cafés, three rows of old houses with lanes between, the coast road behind
  // them and newer villas beyond.
  function town({fill,place,tile,open,set,tint,trail},v,index) {
    const {x,shore:S}=v, L=x-17, R=Math.min(x+17,108);
    tint(L,S-23,34,21,"p");
    tint(L,S-5,34,3,"q");
    // Harbour: a mole with boats along both sides, and a slip.
    const mx=x+(index%2?-9:7);
    fill(mx,S-1,3,6,"j"); fill(mx-1,S+4,5,2,"j");
    for(const [dx,dy,k] of [[-4,2,0],[3,1,1],[3,4,2],[-4,5,3]]) place("boat",mx+dx,S+dy,3,1,null,(index+k)%4);
    fill(L+2,S-1,3,3,"j");
    // Landmarks first, so the houses make room for them.
    const specs={
      stafilic:[["kastelaCastle",L+1,S-11,12,9,0],["kastelaTower",x+8,S-12,4,4,1],["kastelaChurch",x-2,S-22,8,11,0]],
      novi:[["kastelaCastle",L+2,S-12,13,10,1],["kastelaChurch",x+3,S-22,8,11,1],["kastelaStation",x+9,S-21,9,4,0]],
      stari:[["kastelaCastle",x-14,S-12,13,10,2],["kastelaChurch",x+4,S-22,8,11,2],["kastelaPortico",x-2,S-9,8,4,0]],
      luksic:[["vitturi",x-15,S-10,5,4,0],["kastelaChurch",x+4,S-22,8,11,3],["kastelaRosani",x+7,S+3,6,5,0]],
      kambelovac:[["cambiTower",x-12,S-12,2,2,0],["kastelaCastle",x-9,S-12,12,9,3],["kastelaChurch",x+7,S-22,8,11,4]],
      gomilica:[["kastilac",x-6,S-8,8,5,0],["kastelaChurch",x+5,S-22,8,11,5],["kastelaConvent",x-14,S-21,10,8,0]],
      sucurac:[["kastelaTower",x-14,S-12,4,4,0],["kastelaCastle",x-9,S-12,12,9,4],["kastelaChurch",x+4,S-22,8,11,6]]
    }[v.id];
    for(const [type,px,py,w,d,variant] of specs) {
      if(type==="kastelaRosani") { fill(px-3,S-1,4,3,"j"); place(type,px,py,w,d,"h",variant); continue; }
      if(type==="kastilac") {
        fill(x-8,S+1,2,8,"j"); fill(x-10,S+4,8,5,"q");
        for(const k of [0,1,5,6,7]) fill(x-6+k,S+4,1,1,"w");
        place(type,x-10,S+4,8,5,null);
        continue;
      }
      tint(px-1,py-1,w+2,d+2,"q");
      place(type,px,py,w,d,"h",variant);
    }
    // Three rows of old houses.
    for(const [row,oy] of [[0,-9],[1,-15],[2,-21]]) {
      let px=L;
      while(px<R) {
        const n=noise(px,S+row,40+index);
        const w=3+Math.floor(n*3), d=4;
        if(set("kastelaHouse",px,S+oy,w,d,"h",Math.floor(n*997)+px*7+row)) px+=w+(n<.22?1:0);
        else px++;
      }
    }
    // Lanes: three along the rows, a few running down to the riva.
    for(const oy of [-10,-16,-22]) tint(L,S+oy,34,1,"s");
    for(const dx of [-10,-2,6,13]) tint(x+dx,S-22,1,18,"s");
    // Riva and waterfront furniture.
    for(let k=-15;k<=15;k+=5) set("lanternPost",x+k,S-5,1,1,"m");
    for(const [k,type,var_] of [[-12,"bench",0],[-7,"flowerStand",index%3],[-1,"fishCounter",0],[4,"bench",1],[10,"stonePlanter",0],[14,"pottedCitrus",index%3]])
      set(type,x+k,S-4,type==="bench"||type==="fishCounter"?2:1,1,"m",var_);
    for(const k of [-13,-4,9]) set("cafe",x+k,S-8,3,2,"m",(index+k)&3);
    for(const [dx,dy,kind] of [[-16,-2,"oliveCourt"],[-12,-23,"marketCourt"],[12,-23,"vinePergola"],[14,-17,"fishingYard"],[-16,-17,"boatYard"]]) {
      if(!open(x+dx,S+dy,4,2,"pgqbse")) continue;
      tint(x+dx,S+dy,4,2,"q");
      place("kastelaYard",x+dx,S+dy,4,2,null,kind);
      fill(x+dx,S+dy,4,1,"m");
    }
    // Newer houses behind the coast road, and the shops and services every town needs.
    for(let px=L;px<R;) {
      const n=noise(px,S,61+index), w=5+Math.floor(n*3);
      const type=n>.7?"kastelaFlats":"kastelaVilla";
      const d=type==="kastelaFlats"?6:6;
      if(set(type,px,S-37,w+(type==="kastelaFlats"?3:0),d,"h",Math.floor(n*997)+index*13)) px+=w+(type==="kastelaFlats"?3:0)+2;
      else px+=2;
    }
    set("busShelter",x+3,S-24,4,1,"m",index&1);
    if(index%3===1) set("petrolStation",x+11,S-31,10,7,"h",index);
    if(index%3===0) set("konzum",x-16,S-31,9,5,"h");
  }

  function localPlan({fill,place,tile,open,set,tint,trail},{x:dx,y:dy}) {
    return {
      fill:(x,y,w,d,code)=>fill(x+dx,y+dy,w,d,code),
      place:(type,x,y,w,d,code,v)=>place(type,x+dx,y+dy,w,d,code,v),
      tile:(x,y)=>tile(x+dx,y+dy),
      open:(x,y,w,d,ground)=>open(x+dx,y+dy,w,d,ground),
      set:(type,x,y,w,d,code,v)=>set(type,x+dx,y+dy,w,d,code,v),
      tint:(x,y,w,d,code)=>tint(x+dx,y+dy,w,d,code),
      trail:points=>trail(points.map(([x,y])=>[x+dx,y+dy]))
    };
  }

  // ---- Divulje, and the cape ---------------------------------------------------
  function west({fill,place,tile,open,set,tint,trail}) {
    const shore=x=>coastY(x+divulje.x)-divulje.y;
    // Divulje: a compact seaplane station, with a working waterfront.
    for(let x=-184;x<-146;x++) {
      const quay=Math.min(-148,shore(x)+2);
      for(let y=-175;y<=quay;y++) {
        if("gpe".includes(tile(x,y))) fill(x,y,1,1,y>=quay-1?"k":"p");
        else if(tile(x,y)==="~" && y>=quay-1) fill(x,y,1,1,"k");
      }
    }
    const rampX=-166, rampY=shore(rampX)-3;
    place("divuljeRamp",rampX,rampY,4,7,"j");
    place("divuljeRails",rampX,rampY,4,7,null);
    tint(-181,-172,32,3,"v");
    // A continuous quayside path meets the slipway and wraps the forecourt.
    for(let x=-184;x<-146;x++) {
      const quay=Math.min(-148,shore(x)+2);
      tint(x,quay-4,1,3,"q");
      if((x<-168 || x>-161) && tile(x,quay-1)==="k")
        place("divuljeQuayEdge",x,quay-1,1,1,null,x%5===0?1:0);
    }
    tint(-181,-160,28,1,"q");
    tint(-168,-169,2,11,"q");
    tint(-157,-169,2,11,"q");
    for(const [x,y,w,d,v] of [[-181,-174,12,5,0],[-181,-167,12,5,1],[-166,-172,9,6,2],[-166,-165,9,5,3]])
      set("kastelaBarracks",x,y,w,d,"h",v);
    set("kastelaHangar",-153,-170,10,8,"h",0);
    set("flagpole",-160,-155,1,1,"m");
    for(const [x,y,v] of [[-177,-158,0],[-171,-157,1],[-153,-155,2]])
      set("bollard",x,y,1,1,"m",v);
    for(const [x,y,v] of [[-175,-161,1],[-172,-161,2],[-157,-159,0]])
      set("parkedCar",x,y,2,1,"m",v);
    set("shed",-179,-162,3,2,"h");
    set("olive",-148,-156,2,2,"t");
    set("divuljeSign",-164,-158,2,1,"m");
    for(const [x,y] of [[-181,-160],[-175,-156],[-169,-154],[-157,-153],[-150,-157]]) {
      set("streetLamp",x,y,1,1,"m");
      if(open(x+1,y,2,1,"pq")) set("bench",x+1,y,2,1,"m");
    }
    for(const [x,y] of [[-184,-163],[-176,-154],[-159,-154],[-151,-163],[-142,-160],
      [-136,-156],[-131,-151],[-127,-149],[-121,-146]]) {
      if(open(x,y,2,2,"gpq")) {
        tint(x,y,2,2,"g");
        set("olive",x,y,2,2,"t",Math.abs(x)%9);
      }
    }
    if(open(-156,-158,6,2,"pq")) place("parkingLot",-156,-158,6,2,null);
    if(open(-180,-161,6,2,"pq")) place("parkingLot",-180,-161,6,2,null);
  }

  // The new gaps are distinct stretches of beach, housing and cultivation.
  // The houses face their access lanes with kitchen gardens set behind them.
  function coastalNeighbourhoods({fill,open,set,tile,tint,trail}) {
    const beaches=[
      ...westernBeaches,
      [-486,-475],[-435,-419],[-373,-353],[-285,-259],[-203,-185],[-141,-135],[-92,-74]
    ];
    for(const [a,b,name] of beaches) {
      for(let x=a;x<=b;x++) {
        const coast=coastY(x), depth=2+Math.round(2*Math.sin(Math.PI*(x-a)/(b-a)));
        for(let j=0;j<=depth;j++) if("ge".includes(tile(x,coast-j))) fill(x,coast-j,1,1,j===0?"e":"a");
        if(tile(x,coast-depth-1)==="g") fill(x,coast-depth-1,1,1,"s");
        if(x%7===0) set("bench",x,coast-depth-3,2,1,"m",1);
      }
      if(!name) continue;
      const x=Math.floor((a+b)/2), y=coastY(x)-5;
      tint(x-3,y-2,7,3,"q");
      set("stonePlanter",x-3,y-1,1,1,"m");
      set("lanternPost",x+3,y-1,1,1,"m");
      set("beachBar",x-2,y-5,4,3,"h",(x+700)%5);
    }

    const pockets=[[-555,-530],...villages.slice(1).map((v,i)=>[villages[i].x+21,v.x-21])];
    for(const [a,b] of pockets) {
      for(let x=a;x+6<b;) {
        const coast=coastY(x), n=noise(x,coast,764), w=5+Math.floor(n*3);
        const street=coast-15;
        if(n<.13) {
          set("kastelaOrchard",x,street-9,7,5,null,x+800);
        } else if(open(x,street+4,w,4,"g")) {
          set("kastelaHouse",x,street+4,w,4,"h",x+800);
          tint(x,street+3,w,1,"q");
          trail([[x+2,street+8],[x+2,coast-5]]);
        }
        const y=D8(x)-11;
        if(open(x,y,w,5,"g") && set(n>.72?"kastelaVilla":"kastelaHouse",x,y,w,5,"h",x+800)) {
          tint(x,y+5,w,2,"q");
          if(n>.38) set("parkedCar",x+1,y+5,2,1,"m",Math.floor(n*4));
          if(open(x,y-5,w,4,"g")) set("kastelaGarden",x,y-5,w,4,null,x+811);
          trail([[x+w,y+5],[x+w,D8(x)-4]]);
        }
        if(n>.4) set("olive",x+w,coast-8,1,1,"t",x+800);
        x+=w+2;
      }
    }
    // A public forecourt and the old olive link Gabine to historic Štafilić.
    tint(-509,-166,8,4,"q");
    set("olive",-507,-165,2,2,"t",3);
    set("bench",-509,-163,2,1,"m");
  }

  function gomilicaMarina({fill,tile,place,set,tint}) {
    const x=marinaX, y=marinaY;
    for(let col=x-9;col<=x+17;col++) {
      const shore=coastY(col);
      for(let row=shore-3;row<=shore+2;row++) {
        if("gespq~".includes(tile(col,row))) fill(col,row,1,1,row>=shore?"k":"q");
      }
    }
    // The western mole shelters the finger piers. Boats enter from the east.
    fill(x-9,y+1,3,17,"k");
    fill(x-9,y+15,23,3,"k");
    for(const offset of [-3,4,11]) {
      const col=x+offset, shore=coastY(col);
      fill(col,shore+2,2,y+12-shore,"j");
      for(const step of [4,8]) {
        const row=shore+step;
        if(tile(col+2,row)==="~") place("boat",col+2,row,3,1,null,(offset+step)&3);
      }
      place("bollard",col,shore+2,1,1,null);
    }
    set("kastelaHangar",x+7,y-9,8,5,"h",1);
    tint(x-5,y-7,9,4,"q");
    set("bench",x-4,y-3,2,1,"m");
    set("lanternPost",x+4,y-2,1,1,"m");
    place("portBeacon",x+13,y+15,1,1,null,1);
  }

  function westernFarms({fill,open,set,tint,trail}) {
    // The plain west of the runway narrows toward Divulje. Keep the houses
    // scattered, with walled parcels and service tracks behind the road.
    for(const [x,y,v] of [[-701,-181,3],[-685,-202,4],[-699,-218,5],
      [-674,-224,7],[-690,-246,8],[-669,-253,9],[-687,-275,10]]) {
      if(!open(x,y,6,5,"g") || !set("kastelaHouse",x,y,6,5,"h",v)) continue;
      tint(x,y+5,6,2,"q");
      trail([[x+3,y+7],[x+3,y+9],[x+7,y+10]]);
      if(open(x+7,y,5,4,"g")) set("kastelaBarn",x+7,y,5,4,"h",v);
      if(open(x,y-5,6,4,"g")) set("kastelaGarden",x,y-5,6,4,null,v);
    }
    for(let x=coastWest+3;x<-649;x+=12) {
      const road=x<-690?-152:x<-676?-170:-187;
      trail([[x+5,road],[x+5,road-22],[x+7,road-63]]);
      for(let depth=13;depth<=92;depth+=15) {
        const y=road-depth, v=Math.floor(noise(x,y,89)*97), w=8+v%3, d=7+v%4;
        if(!open(x,y,w,d,"g")) continue;
        const crop=v%3===0?"kastelaOrchard":v%3===1?"kastelaVines":"kastelaGarden";
        if(v%3!==0) fill(x,y,w,d,"b");
        set(crop,x,y,w,d,null,v);
        if(open(x,y-1,w,1,"g")) set("dryStoneWall",x,y-1,w,1,"w",v);

      }
    }
  }

  // ---- everything between the coast and the ridge -------------------------------------------
  // Behind the towns the houses climb the slope on contour streets, each house with a forecourt,
  // a garden behind it, a car and a little path between neighbours. Higher up come the homesteads,
  // orchards, vineyards and olive groves, then pine and rock to the ridge.
  function inland({fill,place,tile,open,set,tint,trail}) {
    const hash=(a,b,c=0)=>Math.floor(noise(a,b,c)*100000);
    // The airfield, its apron and the airport buildings keep their own detail; houses may stand right up to the fence.
    const rc=Math.cos(runway.angle), rs=Math.sin(runway.angle);
    const inAirport=(x,y,w,d)=>{
      for(const [px,py] of [[x,y],[x+w,y],[x,y+d],[x+w,y+d],[x+w/2,y+d/2]]) {
        const dx=px-runway.x, dy=py-runway.y, along=dx*rc+dy*rs, across=dy*rc-dx*rs;
        if(Math.abs(along)<runway.length/2+10 && across>-24 && across<16) return true;
      }
      return x+w>shift.x-83 && x<shift.x+26 && y+d>shift.y-202 && y<shift.y-127;
    };
    const clampX=x=>Math.max(coastWest,Math.min(159,x));
    const tree=(x,y,k)=>set(k%5===0?"cypress":k%5===1?"pine":"olive",x,y,k%5===0?1:2,k%5===0?1:2,"t",k%7);
    const wall=(x,y,w,d)=>{ set("dryStoneWall",x,y,w,1,"w"); set("dryStoneWall",x,y+1,1,d-1,"w"); set("dryStoneWall",x+w-1,y+1,1,d-1,"w"); };
    const carColors=4;

    // ---- contour streets with houses on their north side --------------------------------------
    const depths=[41,62,76,90,104,118];
    const segment=36;
    for(const [li,D] of depths.entries()) {
      let prevY=null;
      for(let x0=-542+Math.floor(noise(li,1,2)*6);x0<106;x0+=segment) {
        const S=coastY(clampX(x0)), yl=S-D, x1=Math.min(x0+segment,108);
        // The street: two tiles of paving with a jog to the previous section, and a stepped path down.
        for(let t=x0;t<x1;t+=4) if(!inAirport(t,yl-2,4,4)) tint(t,yl,Math.min(4,x1-t),2,"s");
        if(prevY!==null && prevY!==yl && !inAirport(x0,Math.min(prevY,yl),2,Math.abs(prevY-yl)+2))
          tint(x0,Math.min(prevY,yl),2,Math.abs(prevY-yl)+2,"s");
        prevY=yl;
        const link=x0+16+Math.floor(noise(x0,li,3)*5);                  // a footpath down to the street below
        const below=li?S-depths[li-1]:S-28;
        for(let y=yl+2;y<below;y++) if(!inAirport(link,y,1,1)) tint(link,y,1,1,"s");
        const nearest=Math.min(...villages.map(v=>Math.abs(v.x-(x0+segment/2))));
        const farm=D>=90 && noise(x0,li,4)<.48 || D>=62 && nearest>28 && noise(x0,li,14)<.58;
        if(farm) { homestead(x0+2,yl-14,hash(x0,li,5)); continue; }
        // Houses along the street, never across the footpath.
        for(let x=x0+1;x<x1-4;) {
          if(x>=link-1 && x<=link+1) { x=link+2; continue; }
          const n=noise(x,yl,6), flats=n>.9 && D<80;
          const w=flats?10:5+Math.floor(n*4), type=flats?"kastelaFlats":n>.45?"kastelaVilla":"kastelaHouse";
          const d=type==="kastelaHouse"?5:6;
          if(x+w>=link-1 && x<=link+1) { x=link+2; continue; }
          if(inAirport(x,yl-d-6,w,d+7)) { x+=2; continue; }
          if(set(type,x,yl-1-d,w,d,"h",hash(x,yl,7))) {
            // forecourt with a car, a garden behind, a hedge or tree beside
            if(noise(x,yl,8)>.35) set("parkedCar",x+(n>.5?0:w-2),yl-1,2,1,"m",hash(x,yl,9)%carColors);
            set("kastelaGarden",x,yl-d-5,Math.min(w,7),4,null,hash(x,yl,10));
            if(noise(x,yl,11)>.6) tree(x+w,yl-d-3,hash(x,yl,12));
            tint(x+w,yl-d-6,1,d+7,"s");                                   // the little path between neighbours
            x+=w+1+(noise(x,yl,13)>.7?1:0);
          } else x++;
        }
        // the occasional street lamp and bin along the pavement
        for(let x=x0+3;x<x1;x+=11) if(tile(x,yl+1)==="s" && !inAirport(x,yl+1,1,1))
          set("lanternPost",x,yl+1,1,1,"m");
      }
    }

    // ---- a working homestead: house, barn, garden, tractor, well, hens, hay -------------------
    function homestead(px,py,hv) {
      const m=noise(px,py,32), side=m>.5, hx=side?px+13:px+1, bx=side?px+1:px+8;
      tint(hx-1,py,8,7,"b");
      set("kastelaHouse",hx,py+1,5,4,"h",hv);
      if(m>.15) set("kastelaBarn",bx,py+1,6,5,"h",hv+1);
      set("kastelaGarden",side?px+7:px+1,py+7,5,4,null,hv+2);
      if(m<.7) set("tractor",px+8+(side?5:0),py+8,3,2,"m",hv+3);
      if(m>.3) set("haybale",px+12,py+9,2,2,"m",hv+4);
      if(m<.45) set("henhouse",px+16,py+1,3,2,"m",hv+5);
      set("farmWell",px+6,py+6,2,2,"c",hv+6);
      if(m>.55) set("beehives",px+17,py+7,2,1,"m",hv+7);
      if(m<.25) set("shed",px+17,py+4,3,2,"h",hv+8);
      set("parkedCar",px+hx-px+(side?-3:6),py+6,2,1,"m",hv%carColors);
      tree(px+19,py+3,hv+10); tree(px+13,py+7,hv+11);
    }

    // ---- the patchwork above the houses, and the western plain --------------------------------
    for(let row=-297;row<-60;row+=17) for(let col=-535;col<108;col+=23) {
      const n=noise(col,row,31), m=noise(col,row,32), px=col+Math.floor(noise(col,row,33)*4), py=row+Math.floor(noise(col,row,34)*3);
      const S=coastY(clampX(px)), depth=S-py;
      if(inAirport(px,py,23,17)) continue;
      if(depth<137) continue;                                  // houses own the slope below
      const hv=hash(px,py,1);
      if(depth>195 && n>.25) {                                 // high ground: pines, karst, bare rock
        for(let k=0;k<5;k++) {
          const q=noise(px,py,40+k);
          if(q>.5) set("pine",px+Math.floor(q*18),py+k*3,2,2,"t",k+hv%9); else if(q>.25) set("karst",px+Math.floor(q*20),py+k*3,3,2,"c"); else set("ridgeFace",px+Math.floor(q*16),py+k*3,7,3,"c",hv%3);
        }
        continue;
      }
      if(n<.3) homestead(px,py,hv);
      else if(n<.5) {                                          // kitchen gardens and a polytunnel
        for(let k=0;k<4;k++) set("kastelaGarden",px+(k%2)*8,py+Math.floor(k/2)*6,6+(hv+k)%3,4,null,hv+k);
        set("greenhouse",px+16,py+1,6,4,null,hv+20); if(m>.5) set("tractor",px+17,py+8,3,2,"m",hv+21);
      } else if(n<.65) {
        set("kastelaOrchard",px,py,10,8,null,hv); set("kastelaOrchard",px+11,py,10,8,null,hv+1);
        set("shed",px+16,py+10,3,2,"h",hv+3); set("haybale",px+19,py+12,2,2,"m",hv+4);
      } else if(n<.8) {
        for(let k=0;k<3;k++) { tint(px,py+k*5,18,5,"b"); set("kastelaVines",px,py+k*5,9,5,null,hv+k); set("kastelaVines",px+9,py+k*5,9,5,null,hv+k+3); }
        set("kastelaBarn",px+18,py+2,5,5,"h",hv);
      } else if(n<.9) {
        for(let r=0;r<3;r++) for(let c=0;c<5;c++) set("olive",px+c*4+(r%2)*2,py+r*5,2,2,"t",hv+r*5+c);
        set("kazun",px+18,py+3,2,2,"c",hv); wall(px-1,py-1,23,17);
      } else {
        set("sheepPen",px+1,py+1,9,6,null,hv); set("sheepPen",px+11,py+4,8,6,null,hv+1);
        set("shed",px+2,py+9,3,2,"h",hv+2); set("haybale",px+7,py+10,2,2,"m",hv+3);
      }
    }
    // Pylons climb the hill, and farm tracks run up between the plots.
    for(let k=0;k<9;k++) set("pylon",-190+k*38,-186-k*13,2,2,"c",k);
    for(let x=-110;x<108;x+=45) {
      const S=coastY(x);
      for(let k=0;k<10;k++) set("cypress",x+(k%2)*2,S-130-k*5,1,1,"t");
    }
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



  // ---- the airport ---------------------------------------------------------------------------
  function airport(api) {
    const {fill,place,tile,tint,set,trail}=localPlan(api,shift);
    const {x:rx,y:ry}=runway, x=rx-shift.x, y=ry-shift.y, {length,width,angle}=runway;
    const c=Math.cos(angle),s=Math.sin(angle), L2=Math.round(length/2)+6;
    // The grass inside the airfield is closed, but only a band round the runway; mown in stripes.
    for(let j=-225;j<=-135;j++) for(let i=-112;i<=0;i++) {
      const dx=i+.5-x,dy=j+.5-y, along=dx*c+dy*s, across=dy*c-dx*s;
      if(Math.abs(along)<length/2+6 && across>-13 && across<7 && tile(i,j)==="g") fill(i,j,1,1,"i");
    }
    fill(-72,-174,36,14,"f");
    fill(-46,-181,8,7,"f");                    // stands for the three water bombers, beside the other aircraft
    fill(-46,-176,10,15,"f");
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
    for(const side of [-1,1]) {
      const light=(along,across,variant)=>{
        const px=x+along*c-across*s, py=y+along*s+across*c;
        place("runwayLight",px-.5,py-.5,1,1,null,variant);
      };
      for(let u=5;u<length/2-2;u+=4) light(side*u,side*(width/2+.28),side>0?1:0);
      for(let i=1;i<5;i++) light(side*(length/2+i*.74),0,1);
    }
    // A parallel taxiway on the apron side, with connectors, edge lights and hold-short signs.
    for(let j=-225;j<=-135;j++) for(let i=-112;i<=0;i++) {
      const dx=i+.5-x,dy=j+.5-y, along=dx*c+dy*s, across=dy*c-dx*s;
      const lane=along>-20 && along<44 && across>8.5 && across<11.5;
      const link=(along>-21 && along<-17 || along>37 && along<41) && across>6.5 && across<11.5;
      if((lane || link) && "gifb".includes(tile(i,j))) fill(i,j,1,1,"f");
    }
    for(let a=-18;a<44;a+=6) {
      for(const offset of [8.65,11.37]) {
        const px=x+a*c-offset*s, py=y+a*s+offset*c;
        if(tile(Math.floor(px),Math.floor(py))==="f") place("taxiEdgeLight",px-.5,py-.5,1,1,null);
      }
    }
    // A maintenance road and a fence round the north-west side, a windbreak of cypress beyond it.
    for(let a=-L2;a<=L2;a+=1) {
      const px=Math.round(x+a*c+14.5*s), py=Math.round(y+a*s-14.5*c);
      if("gi".includes(tile(px,py))) fill(px,py,1,1,"v");
    }
    place("airportServiceTrack",x+14.5*s-L2,y-14.5*c-.5,L2*2,1,null,angle);
    for(let a=-L2;a<=L2-3;a+=4) {
      const px=x+(a+2)*c+17.5*s, py=y+(a+2)*s-17.5*c;
      place("airportFence",px-2,py-.5,4,1,null,angle);
    }
    for(let a=-L2;a<=L2;a+=5) {
      const px=Math.round(x+a*c+20*s), py=Math.round(y+a*s-20*c);
      set("cypress",px,py,1,1,"t",a&3);
    }
    // On the airfield itself: navaid huts, mowing tractors, a radar and windsocks.
    for(const [a,n,t,w,d,v] of [[-30,-10,"shed",3,2,0],[0,-10,"shed",3,2,1],[30,-10,"shed",3,2,2],[10,-7,"radarDome",2,2,0],
      [-14,-8,"tractor",3,2,1],[20,-9,"tractor",3,2,3],[-4,6,"tractor",3,2,4],[34,-7,"windsock",1,1,0]]) {
      const px=Math.round(x+a*c+n*s), py=Math.round(y+a*s-n*c);
      place(t,px,py,w,d,null,v);
    }
    place("apronGuides",-72,-172,36,12,null);
    place("airportTerminal",-67,-160,25,9,"h");
    tint(-69,-151,31,6,"q");
    place("boardingMark",departures.x-shift.x-1.5,departures.y-shift.y-1.5,3,3,null);
    place("airportFootbridge",-45,-151,3,10,null);
    fill(-45,-151,1,1,"c"); fill(-43,-151,1,1,"c");
    fill(-45,-142,3,1,"c");
    place("coachShelter",-56,-141,9,2,null);
    tint(-76,-140,10,7,"v");
    place("parkingBays",-76,-140,10,5,null);
    for(const [px,py,palette] of [[-75,-139,0],[-75,-136,2],[-71,-138,1],[-69,-136,2]])
      set("parkedCar",px,py,2,1,"m",palette);
    tint(-65,-139,26,3,"q");
    tint(-64,-136,20,4,"q");
    place("airportBusBays",-64,-140,24,3,null);
    set("resnikMobilities",-63,-133,7,4,"h");
    set("bench",-53,-141,2,1,"m");
    for(const [px,py] of [[-51,-147],[-42,-148],[-65,-149],[-59,-147]]) set("stonePlanter",px,py,1,1,"m");
    for(const px of [-55,-50,-45,-41]) {
      if(tile(px,-137)==="q") set("lanternPost",px,-137,1,1,"m");
    }
    set("marketKiosk",-73,-145,2,2,"h",0);
    set("bench",-84,-150,2,1,"m");
    place("airportFence",-92,-151,16,1,null);
    for(let i=-92;i<-76;i++) if(tile(i,-151)!=="u") fill(i,-151,1,1,"w");
    place("airportHangar",-38,-175,8,6,"h");
    place("airportTower",-38,-161,3,3,"c");
    place("airportHangar",-77,-161,6,4,"h",1);
    place("baggageTrain",-62,-162,5,2,null);
    place("baggageTrain",-44,-164,5,2,null);
    trail([[-84,-145],[-87,-141],[-86,-135],[-81,-134],[-76,-136]]);
    trail([[-93,-141],[-93,-136],[-90,-133],[-86,-135]]);
    tint(-89,-138,7,4,"q");
    set("resnikLookout",-89,-138,5,2,null);
    set("dryStoneWall",-90,-132,7,1,"w");
    for(const [px,py] of [[-92,-140],[-90,-139],[-84,-141],[-81,-140],[-92,-134],[-81,-132],[-79,-136]]) set("olive",px,py,2,2,"t");
    for(const [px,py] of [[-89,-135],[-84,-135],[-82,-137],[-79,-141],[-78,-133]]) set("stonePlanter",px,py,1,1,"m");
    set("bench",-87,-134,2,1,"m");
    set("waypost",-83,-139,1,1,"m",1);
    tint(-34,-159,12,8,"p");
    set("resnikDepot",-33,-159,8,5,"h");
    set("baggageTrain",-32,-153,5,2,"m");
    set("airportFence",-33,-151,7,1,null);
    set("busShelter",-31,-143,4,1,"m",1);
    set("marketKiosk",-38,-136,2,2,"h",1);
    // A general-aviation apron with light aircraft, the helicopter pads, the fuel farm, the
    // airport fire station, the radar, the approach lights and the hotel and car park.
    fill(-37,-191,18,9,"f");
    for(const [px,py,v] of [[-36,-190,0],[-32,-190,1],[-28,-190,2],[-24,-190,3],[-35,-186,4],[-30,-186,5],[-25,-186,6]]) place("lightPlane",px,py,3,3,null,v);
    place("apronGuides",-37,-182,18,1,null);
    fill(-22,-177,10,6,"f");
    place("parkedHeli",-21,-176,4,4,null,0); place("parkedHeli",-16,-176,4,4,null,1);
    place("parkedJet",-70,-169,10,6,null,0);
    place("windsock",-92,-157,1,1,"m"); place("windsock",-27,-197,1,1,"m");
    place("ilsMast",-27,-207,1,4,"m");
    for(let k=0;k<5;k++) place("ilsMast",-93-k*1.5,-151+k*.6,1,3,null);      // clear of the Trogir road
    tint(-34,-170,14,10,"p");
    set("fuelTank",-28,-168,8,4,"h",1);
    tint(-24,-166,34,16,"p");
    set("airportFire",-21,-163,10,5,"h");
    set("radarDome",-9,-166,2,2,"c");
    set("airportHotel",-8,-158,14,7,"h",2);
    // The launch lot is east of the hotel, clear of the runway and airport road.
    fill(12,-166,11,11,"p");
    fill(14,-164,7,7,"c");
    tint(16,-155,3,4,"q");
    place("orbitalWorksite",12,-166,11,11,null);
    set("carParkDeck",-8,-149,14,8,"h",1);
    tint(-32,-150,23,5,"v");
    place("parkingBays",-33,-150,14,4,null);
    for(const [px,py,v] of [[-32,-149,1],[-27,-149,0],[-23,-148,3],[-14,-149,2]])
      set("parkedCar",px,py,2,1,"m",v);
    for(const px of [-29,-22,-15]) if(tile(px,-150)==="v") set("lanternPost",px,-150,1,1,"m");
    for(const [px,py,v] of [[-20,-152,0],[-12,-151,1],[-11,-147,2],[-66,-136,1],[-43,-136,2]])
      set("stonePlanter",px,py,1,1,"m",v);
    tint(-77,-154,8,6,"p");
    set("airportGroundServices",-76,-154,5,4,"h");
    set("baggageTrain",-76,-150,5,2,null,1);
    set("flagpole",-35,-151,1,1,"m");
    for(let k=0;k<5;k++) set("parkedCar",-22+k*2,-143,2,1,"m",k%4);
    for(const [px,py] of [[-60,-137],[-58,-137],[-52,-139]]) set("olive",px,py,2,2,"t");
    for(let j=-225;j<=-135;j+=5) for(let i=-112;i<=0;i+=6) {
      let field=true;
      for(let b=j;b<j+5;b++) for(let a=i;a<i+6;a++) if(tile(a,b)!=="i") field=false;
      if(field) place("resnikField",i,j,6,5,null,Math.abs(i+j)%3);
    }
  }

  // Vranjic, the half-island at the head of the bay: a village on a rounded peninsula, joined
  // to the shore only at its east end, with Split's Kopilica across a narrow channel to the south.
  // Built on the finished map (final rows), after the bay has been widened.
  function vranjic({fill,place,tile}) {
    const open=(x,y,w,d)=>{ for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!"pqgvsebk".includes(tile(i,j))) return false; return true; };
    const set=(type,x,y,w,d,code,v=0)=>{ if(!open(x,y,w,d)) return false; place(type,x,y,w,d,code,v); return true; };
    const cx=103, cy=-124, rx=14, ry=7.4;
    // the channel to the south, so that Vranjic is surrounded by water on three sides
    for(let y=-114;y<=-111;y++) for(let x=96;x<=116;x++) if(tile(x,y)!=="~" && !(y===-111 && x>111)) fill(x,y,1,1,"~");
    const cells=new Set(), key=(x,y)=>(y+1000)*2000+(x+500);
    for(let y=cy-9;y<=cy+9;y++) for(let x=cx-rx-2;x<=cx+rx+4;x++) {
      const u=(x+.5-cx)/rx, v=(y+.5-cy)/ry, wob=Math.sin(x*.7)*.05+Math.sin(y*1.3)*.06;
      if(u*u+v*v<(1+wob)**2) cells.add(key(x,y));
    }
    for(const k of cells) {
      const y=Math.floor(k/2000)-1000, x=k%2000-500;
      const rim=![[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>cells.has(key(x+a,y+b)));
      if(tile(x,y)==="~" || "ekgp".includes(tile(x,y))) fill(x,y,1,1,rim?"k":Math.hypot((x-cx)/rx,(y-cy)/ry)<.78?"p":"g");
    }
    // the causeway that joins the bulb to the old stub and the shore
    for(let y=-122;y<=-118;y++) for(let x=112;x<=122;x++) if("~egk".includes(tile(x,y))) fill(x,y,1,1,y===-122||y===-118?"k":"p");
    // landmarks: a parish church on the north side, the old church stays at the east end
    for(let y=cy-7;y<=cy-5;y++) for(let x=cx-5;x<=cx+4;x++) if("pg".includes(tile(x,y))) fill(x,y,1,1,"q");
    place("kastelaChurch",cx-4,cy-6,8,9,"h",8);
    place("kastelaPortico",cx+5,cy-1,8,4,"h",3);
    // houses in tight rows with lanes between them, as on the real peninsula
    for(const [oy,d] of [[-5,4],[-1,4],[3,4]]) {
      let x=cx-rx+1;
      while(x<cx+rx-1) {
        const n=noise(x,cy+oy,91), w=3+Math.floor(n*3);
        if(set("kastelaHouse",x,cy+oy,w,d,"h",Math.floor(n*997)+oy)) x+=w+(n<.3?1:0); else x++;
      }
    }
    for(const oy of [-1,-5-1,3-1]) for(let x=cx-rx+1;x<cx+rx;x++) if("pg".includes(tile(x,cy+oy))) fill(x,cy+oy,1,1,"s");
    for(let k=-10;k<=12;k+=5) set("lanternPost",cx+k,cy+6,1,1,"m");
    for(const [dx,dy,t] of [[-9,6,"bench"],[0,6,"fishCounter"],[7,6,"bench"]]) set(t,cx+dx,cy+dy,2,1,"m");
    // the harbour: a jetty on the south side and fishing boats all round
    fill(cx-8,cy+7,2,6,"j"); fill(cx+4,cy+7,2,5,"j");
    for(const [dx,dy,k] of [[-12,9,0],[-5,9,1],[1,8,2],[8,9,3],[-6,4,2]]) place("boat",cx+dx,cy+dy,3,1,null,k);
    for(const [dx,dy,k] of [[-4,-11,1],[5,-10,0],[-13,-3,3]]) place("boat",cx+dx,cy+dy,3,1,null,k);
    set("kastelaTower",cx-rx+1,cy+1,4,4,"h",0);
    // Any floor the houses have cut off from the shore becomes closed grass, as elsewhere in the city.
    const walk=(x,y)=>"pskqjgaborvexz".includes(tile(x,y)), seen=new Set(), q=[[118,-116]];
    seen.add(key(118,-116));
    for(let i=0;i<q.length;i++) for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x=q[i][0]+dx, y=q[i][1]+dy;
      if(x<84 || x>130 || y<-140 || y>-108 || !walk(x,y) || seen.has(key(x,y))) continue;
      seen.add(key(x,y)); q.push([x,y]);
    }
    for(let y=-140;y<=-112;y++) for(let x=84;x<=118;x++) if(walk(x,y) && !seen.has(key(x,y))) fill(x,y,1,1,"i");
  }

  function district(x,y) {
    if(y>-128 || x>=160) return;
    if(x<-688) return "Resnik fields";
    if(x<-650) return "Divulje";
    if(x<-536) return "Resnik";
    if(y<-168 && y<coastY(x)-60) return "Kozjak foothills";
    return x>=116?"Solin":villages.reduce((a,b)=>Math.abs(x-a.x)<Math.abs(x-b.x)?a:b).name;
  }
  return {flights,departures,runway,departureJet,orbitalPad,brodosplit,sites,streets,traffic,terrain,build,vranjic,district,shift,coastY,coastWest,trogirRoad,villages,sirinaDetour};
})();
