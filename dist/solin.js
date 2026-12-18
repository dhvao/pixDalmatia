"use strict";

// Solin at the head of Kaštela Bay, compressed to the game's scale.
// The Jadro rises at Majdan in the east, splits around Gospin otok (the island
// church of Our Lady) in the middle of town, and reaches the bay beside the
// little peninsula of Vranjic. Salona's walls, basilicas, the Porta Caesarea and
// the amphitheatre lie north of the river. The Sv. Kajo cement works stands on
// the shore towards Kaštel Sućurac, Klis fortress guards the pass on the hill
// above, and a short run of Diocletian's aqueduct leaves the spring for Split.
//
//   terrain(fill,tile)  turns the sea north-east of Split into the hills behind
//                       Solin and Mravince. Runs before the roads are stamped.
//   streets             road centre lines (stamped by Neighbourhoods.roads).
//   build(api)          river, island, ruins, landmarks and houses.
//   draw(mesh,o)        returns true for the Solin art types.
//   district(x,y)       area names for the room label.
const Solin=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const limestone=mat([212,198,166],"ashlar"), ruin=mat([200,190,164],"ashlar"), weathered=mat([178,170,150],"ashlar");
  const cliff=mat([164,156,136],"stone"), cliffDark=mat([136,130,114],"stone"), scrub=mat([96,122,82]);
  const tiles=mat([190,104,74],"pantile"), ink=mat([45,54,56]), timber=mat([120,88,60]);
  const cement=mat([196,196,190],"stucco"), cementDark=mat([156,158,156],"stucco"), rust=mat([150,96,70]);
  const steel=mat([120,126,128]), red=mat([196,62,50]), white=mat([236,234,226]), seat=mat([66,110,160]);
  const turf=mat([92,150,92],"grass"), turfLight=mat([112,166,104],"grass"), lineWhite=mat([236,236,226]);
  const leaf=[mat([88,134,88]),mat([110,150,92]),mat([72,118,84])];

  // The river centre line, east to west. The wide stretch holds the island.
  const jadro=[[239,-166],[231,-167],[223,-165],[217,-160],[207,-157],[199,-153],[190,-149],[181,-145],[177,-141],[162,-141],[156,-136],
    [148,-132],[140,-130],[133,-129],[127,-126],[123,-121],[120,-121]];
  const island={x:169.5,y:-141,rx:6,ry:1.9};
  // Jure squats by the west wall of the island church (trenerka.js).
  const jure={x:166.5,y:-142.5,approach:{x:167.5,y:-140.5}};
  const klis={x:176,y:-270,w:60,d:34};
  const foothills=[[139,-265,31,27],[239,-269,24,29],[232,-230,26,20],[235,-207,25,15]];
  const mountains=[
    {x:104,y:-321,w:166,d:53,peaks:[[.24,.48,39,.24],[.44,.37,51,.20],[.65,.43,43,.24],[.84,.48,53,.25]]},
    {x:205,y:-298,w:86,d:29,peaks:[[.17,.50,23,.23],[.40,.44,33,.28],[.72,.44,39,.32]]}
  ];
  const spring={x:239,y:-166};
  const stadium={x:181,y:-143,w:14,d:9};
  // Old Split north shore, kept to name the new land behind it.
  const oldShore=[[143,-108],[161,-112],[176,-106],[192,-103],[210,-104],[226,-98],[244,-98],[264,-89]];

  const sites=[
    {name:SolinMotors.name,approach:SolinMotors.approach,bounds:SolinMotors.lot,activity:"service",dealership:true},
    {name:"Širina",title:"Širina · Jadro overpass under construction",approach:[136,-123],bounds:[126,-138,148,-122],mapOverview:true},
    {name:"Guliver Energija",title:"Guliver Energija · Fitness centre",approach:[169,-120],bounds:[165,-126,175,-119]},
    {name:"Salona Mall",title:"Salona Mall · Shopping centre",approach:[181,-120],bounds:[175,-127,195,-119]},
    {name:"Gospin otok",title:"Gospin otok · Island church of Our Lady",approach:[167,-140],bounds:[163,-144,177,-139]},
    {name:"Vranjic",title:"Vranjic · Peninsula village and Sv. Martin",approach:[118,-115],bounds:[86,-134,126,-113]},
    {name:"Porta Caesarea",title:"Porta Caesarea · Salona's east gate",approach:[162,-160],bounds:[156,-166,164,-152]},
    {name:"Manastirine",title:"Manastirine · Early Christian cemetery",approach:[131,-170],bounds:[124,-176,137,-167]},
    {name:"Tusculum",title:"Tusculum · Salona museum house",approach:[142,-169],bounds:[138,-176,146,-167]},
    {name:"Salona basilica",title:"Salona · Episcopal centre",approach:[143,-153],bounds:[136,-162,148,-151]},
    {name:"Cementara Sv. Kajo",title:"Cementara Sv. Kajo · Cement works",
      approach:[Math.floor(Cementara.bench.x),Math.floor(Cementara.bench.y)],bounds:[110,-135,127,-119],activity:"service"},
    {name:"Stadion pokraj Jadra",title:"Stadion pokraj Jadra · NK Solin",approach:[188,-136],bounds:[180,-144,196,-134]},
    {name:"Crkva Svete Obitelji",title:"Crkva Svete Obitelji · Church of the Holy Family",approach:[176,-131],bounds:[170,-136,180,-127]},
    {name:"Gašpina mlinica",title:"Gašpina mlinica · Jadro watermill",approach:[185,-153],bounds:[183,-156,191,-150]},
    {name:"Šuplja crkva",title:"Šuplja crkva · Coronation basilica ruins",approach:[202,-162],bounds:[197,-171,207,-160]},
    {name:"Izvor Jadra",title:"Izvor Jadra · Jadro spring at Majdan",approach:[234,-161],bounds:[232,-172,248,-158]},
    {name:"Rupotina",title:"Rupotina · The old road to Klis",approach:[160,-203],bounds:[155,-208,168,-199]},
    {name:"Klis Varoš",title:"Klis Varoš · Village below the fortress",approach:[205,-216],bounds:[197,-228,220,-215]},
    {name:"Tvrđava Klis",title:"Tvrđava Klis · Klis Fortress",approach:[188,-233],bounds:[176,-270,236,-229],mapOverview:true}
  ];
  const streets=[
    [[160,-141],[166,-155],[170,-170],[172,-185],[164,-194],[160,-203],
      [170,-211],[185,-213],[194,-220],[196,-227],[188,-232]],
    [[163,-126],[178,-127],[198,-133],[204,-146],[215,-148],[228,-153],[234,-158]],
    [[170,-170],[183,-173],[191,-177],[207,-178],[218,-182],[232,-185],[247,-181]],
    [[172,-185],[185,-190],[196,-185],[207,-178]],
    [[185,-213],[203,-214],[215,-221],[227,-224]],
    [[191,-177],[195,-166],[197,-156],[204,-146]],
    [[218,-182],[222,-172],[227,-161],[228,-153]],
    [[204,-146],[215,-137],[232,-131],[246,-135],[254,-143],[254,-155],[247,-164],[247,-181]],
    [[143,-177],[151,-182],[162,-183],[172,-185]],
    [[151,-182],[148,-194],[152,-205],[160,-203]]
  ];

  function shoreAt(x) {
    const i=oldShore.findIndex(([e])=>e>=x);
    if(i<=0) return oldShore[0][1];
    const [a,h]=oldShore[i-1],[b,k]=oldShore[i];
    return h+(k-h)*(x-a)/(b-a);
  }
  function district(x,y) {
    if(x>=86 && x<126 && y>=-134 && y<-113) return "Vranjic";
    if(x<112 || y>=shoreAt(x)) return;
    if(x>=171 && x<236 && y<-212) return "Klis";
    if(x>=143 && x<186 && y<-195) return "Rupotina";
    if(y<-190) return "Mosor foothills";
    if(x>=204 && y<-150) return "Majdan";
    if(x>=174 && y<-155) return "Srednja strana";
    if(x>=200) return y<-150?"Mosor foothills":"Mravince";
    if(x>=116) return "Solin";
  }

  function terrain(fill,tile) {
    // The bay ends at Solin. Inland limestone continues north behind the pass.
    for(let x=160;x<=264;x++) {
      for(let y=-300;y<=-80;y++) if(tile(x,y)==="~") fill(x,y,1,1,"g");
    }
    for(let x=128;x<=264;x++) {
      const limit=-272+Math.round(2*Math.sin(x*.09)+2*Math.sin(x*.23));
      fill(x,-300,1,limit+300,"i");
    }
    // The old beach strip where Kaštela's coast met that sea is now inland.
    for(let y=-122;y<=-100;y++) for(let x=136;x<=175;x++)
      if(tile(x,y)==="e" || tile(x,y)==="~") fill(x,y,1,1,"g");
    // So is Split's old north shore further east.
    for(let x=160;x<=264;x++) for(let y=Math.floor(shoreAt(x))-4;y<=Math.ceil(shoreAt(x))+4;y++)
      if(tile(x,y)==="e") fill(x,y,1,1,"g");
  }

  // Distance from a point to the river centre line.
  function riverDistance(x,y) {
    let best=Infinity;
    for(let i=1;i<jadro.length;i++) {
      const [ax,ay]=jadro[i-1],[bx,by]=jadro[i],dx=bx-ax,dy=by-ay;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      best=Math.min(best,Math.hypot(x-ax-t*dx,y-ay-t*dy));
    }
    return best;
  }
  const halfWidth=x=>x>=162 && x<=178?3.7:x>=218?1.35:x>=200?1.9:1.45;

  function build({fill,place,tile,lane,terrace,clear}) {
    // Paint ground without cutting through a road or its pavement.
    const pave=(x,y,w,d,code)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)!=="r" && tile(i,j)!=="v") fill(i,j,1,1,code);
    };
    const open=(x,y,w,d,codes="pgqvbe")=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!codes.includes(tile(i,j))) return false;
      return true;
    };
    // Leave the skirt of each hill on the walking grid. The steep slopes and
    // fortress rock occupy the cells where the raised mesh meets the ground.
    function hill(type,x,y,w,d) {
      place(type,x,y,w,d,null);
      const height=(u,v)=>rockHeight(u,v,w,d,type==="klisRock");
      for(let v=0;v<d;v++) for(let u=0;u<w;u++)
        if(tile(x+u,y+v)==="g" && height(u+.5,v+.5)>.55) fill(x+u,y+v,1,1,"c");
    }
    for(const [x,y,w,d] of foothills) hill("mosorRidge",x,y,w,d);
    hill("klisRock",klis.x,klis.y,klis.w,klis.d);
    place("klisFortress",klis.x,klis.y,klis.w,klis.d,null);
    for(const [variant,{x,y,w,d}] of mountains.entries()) {
      place("mosorBackdrop",x,y,w,d,null,variant);
      for(let v=0;v<d;v++) for(let u=0;u<w;u++)
        if(tile(x+u,y+v)==="g" && mountainHeight(mountains[variant],u,v)>1) fill(x+u,y+v,1,1,"i");
    }

    // The Jadro. Road and pavement cells over the water become bridges.
    const bridges=[];
    for(let y=-171;y<=-117;y++) for(let x=118;x<=244;x++) {
      if(riverDistance(x+.5,y+.5)>halfWidth(x)) continue;
      const t=tile(x,y);
      if(t==="r" || t==="v") { bridges.push([x,y]); continue; }
      fill(x,y,1,1,"~");
    }
    // Spring pool at Majdan below the cliff.
    for(let y=spring.y-4;y<=spring.y+4;y++) for(let x=spring.x-5;x<=spring.x+5;x++)
      if("g~".includes(tile(x,y)) && Math.hypot((x+.5-spring.x)/4.3,(y+.5-spring.y)/2.9)<1)
        fill(x,y,1,1,"~");
    for(const [x,y] of bridges) {
      for(const [side,dx,dy] of [[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]])
        if(tile(x+dx,y+dy)==="~") place("bridgeRail",x,y,1,1,null,side);
    }

    // Gospin otok: the island inside the wide stretch, with two footbridges.
    for(let y=-144;y<=-138;y++) for(let x=163;x<=176;x++)
      if(Math.hypot((x+.5-island.x)/island.rx,(y+.5-island.y)/island.ry)<1) fill(x,y,1,1,"g");
    fill(166,-141,7,2,"b");
    place("gospaOtok",168,-143,5,2,"c");
    fill(Math.floor(jure.x),Math.floor(jure.y),1,1,"m");
    for(const [x,dir] of [[166,1],[173,-1]]) {
      // Walk away from the island until the far bank.
      let y=dir>0?-139:-142;
      while(tile(x,y)!=="~" && y>-146 && y<-134) y+=dir;
      const start=y;
      while(tile(x,y)==="~") { fill(x,y,1,1,"j"); fill(x+1,y,1,1,"j"); y+=dir; }
      place("footbridge",x,Math.min(start,y-dir),2,Math.abs(y-start),null,dir>0?0:1);
    }
    for(const [x,y,v] of [[165,-142,0],[174,-141,2]]) if(tile(x,y)==="g") place("pine",x,y,1,1,"t",v);
    for(const [x,y] of [[158,-139],[178,-139],[152,-131],[186,-150]]) if(open(x,y,1,1,"g")) place("cypress",x,y,1,1,"t",x%5);

    // Old mill on the north bank, its wheel turning in the stream.
    if(open(186,-154,4,3)) place("stoneMill",186,-154,4,3,"h");

    // Vranjic: a stone village on a peninsula at the river mouth.
    for(const [y,a,b] of [[-119,117,121],[-118,115,123],[-117,115,123],[-116,114,123],[-115,114,124]])
      for(let x=a;x<=b;x++) fill(x,y,1,1,y===-119||x===a||x===b?"k":"p");
    place("vranjicChurch",119,-119,3,2,"c");
    place("house",115,-118,3,2,"h",520); place("house",122,-117,2,2,"h",523);
    fill(116,-115,7,1,"q");
    place("boat",109,-117,3,1,null,1); place("boat",110,-114,3,1,null,3);
    place("palm",123,-116,1,1,"t");

    // Sv. Kajo cement works on the shore, with a jetty for the bulk carrier.
    const works=Cementara.works;
    place("cementWorks",works.x,works.y,works.w,works.d,"c");
    pave(122,-130,4,3,"q");
    for(const part of Cementara.parts) pave(Math.floor(part.x),Math.floor(part.y),1,1,"q");
    place("cementBench",Math.floor(Cementara.controls.x),Math.floor(Cementara.controls.y),1,1,"m");
    for(let y=-126;y<=-120;y++) fill(113,y,2,1,"j");
    place("boat",109,-121,4,1,null,2);

    // Salona: amphitheatre (in kastela.js), broken walls with towers, the east
    // gate, the episcopal basilica, and Manastirine with Tusculum outside the walls.
    // Worn ground among the ruins, in patches rather than single tiles.
    for(let y=-170;y<=-148;y++) for(let x=118;x<=163;x++)
      if(tile(x,y)==="g" && noise(Math.floor(x/4),Math.floor(y/3),77)<.4) fill(x,y,1,1,"b");
    // Paths first; the wall runs leave gaps where they cross (x 135–136 and 149).
    lane([[136,-151],[140,-156],[150,-160],[157,-160]],1,"s"); lane([[161,-160],[163,-160]],1,"s");
    lane([[136,-165],[135,-167],[134,-169],[131,-171]],1,"b");
    lane([[135,-167],[137,-169],[142,-169]],1,"b");
    const wallRuns=[[122,-166,6],[130,-166,5],[137,-166,2],[141,-166,6],[150,-166,8]];
    for(const [x,y,w] of wallRuns) place("salonaWall",x,y,w,1,"w",x);
    for(const x of [128,139,147]) place("salonaTower",x,-167,2,2,"w",x);
    place("salonaWall",158,-166,1,4,"w",3);
    place("portaCaesarea",158,-162,3,6,null);
    for(const [x,y] of [[158,-162],[160,-162],[158,-161],[160,-161],[158,-158],[160,-158],[158,-157],[160,-157]]) fill(x,y,1,1,"c");
    fill(158,-160,3,2,"s");
    place("salonaWall",158,-156,1,5,"w",7);
    place("basilicaRuin",138,-160,8,5,null,0);
    for(const [x,y] of [[140,-158],[143,-158]]) fill(x,y,1,1,"c");
    place("basilicaRuin",126,-174,8,4,null,1);
    for(const [x,y,v] of [[127,-169,0],[131,-169,1],[135,-173,0]]) if(open(x,y,2,1,"gb")) place("antiquity",x,y,2,1,"c",v);
    place("tusculum",140,-175,4,3,"h");
    for(const [x,y,v] of [[139,-171,1],[144,-171,0]]) if(open(x,y,2,1,"gb")) place("antiquity",x,y,2,1,"c",v);
    for(const [x,y] of [[124,-172],[137,-176],[146,-173],[152,-170]]) if(open(x,y,1,1,"gb")) place("cypress",x,y,1,1,"t",x%4);

    // NK Solin's ground beside the river.
    const {x:sx,y:sy,w:sw,d:sd}=stadium;
    for(let y=sy;y<sy+sd;y++) for(let x=sx;x<sx+sw;x++) if(tile(x,y)!=="~" && tile(x,y)!=="r" && tile(x,y)!=="v") fill(x,y,1,1,"g");
    place("smallStadium",sx,sy,sw,sd,null);
    fill(sx,sy,sw,2,"h");
    for(const [x,y] of [[sx,sy+sd-1],[sx+sw-1,sy+sd-1]]) fill(x,y,1,1,"m");

    // Mostly decked over, with exposed steel at the Split end. The access
    // ramps and work pads are closed at grade while the detour carries traffic.
    for(let y=-137;y<=-122;y++) for(let x=128;x<=148;x++) {
      const u=(x+.5-130)*.75+(y+.5+136)*.66;
      const n=(y+.5+136)*.75-(x+.5-130)*.66;
      if(u>=0 && u<21 && Math.abs(n)<2 && "gpqvb".includes(tile(x,y))) fill(x,y,1,1,"c");
    }
    for(let i=0;i<4;i++)
      place("sirinaDeck",131+3.54*i,-133.7+3.1*i,2,2,null,i===3?1:0);
    place("sirinaGate",129,-135,2,2,"c",0);
    place("sirinaGate",144,-123,1,1,"c",1);
    place("sirinaCrane",126,-133,2,2,"c",0);
    place("sirinaCrane",142,-130,2,2,"c",1);
    place("sirinaExcavator",137,-126,2,2,"c");
    place("sirinaTruck",140,-124,3,2,"c");
    place("sirinaWorks",130,-133,2,1,"c");
    place("sirinaWorks",139,-124,2,1,"c");
    for(const [x,y,v] of [[126,-136,0],[137,-137,0],[146,-122,0],[154,-121,1]])
      if("gpqvb".includes(tile(x,y))) place("sirinaDetourSign",x,y,1,1,"m",v);
    pave(136,-123,1,1,"q");

    // The mall is east of the gym, on the Split side of the Jadro.
    pave(164,-120,31,1,"q");
    pave(174,-124,5,4,"q");
    place("guliverEnergija",166,-124,8,4,"h");
    place("salonaMall",179,-125,15,5,"h");

    const landscape={fill,place,tile,pave,open,clear};
    riverside(landscape);
    const placed=districtLots(landscape);

    // Between the Visoka towers and the hillside lanes, step down through
    // a few blocks and garden courts rather than ending all the towers in a row.
    const transition=[
      ["pointTower",203,-108,6,5,64],["pointTower",220,-110,5,5,83],
      ["pointTower",237,-110,5,5,99],["steppedSlab",207,-114,5,4,18],
      ["steppedSlab",244,-114,7,5,11],["bolBlock",253,-119,5,5,34],
      ["bolBlock",252,-109,5,5,44]
    ];
    const planted=transition.filter(([type,x,y,w,d])=>open(x,y,w,d,"g"));
    const path=(points)=>{
      for (let i=1;i<points.length;i++) {
        const [ax,ay]=points[i-1], [bx,by]=points[i], n=Math.max(Math.abs(bx-ax),Math.abs(by-ay));
        for (let j=0;j<=n;j++) {
          const x=Math.round(ax+(bx-ax)*j/n), y=Math.round(ay+(by-ay)*j/n);
          if (tile(x,y)==="g" && !planted.some(([,u,v,w,d])=>x>=u && x<u+w && y>=v && y<v+d)) fill(x,y,1,1,"b");
        }
      }
    };
    path([[212,-103],[211,-109],[214,-110],[221,-112],[225,-111]]);
    path([[225,-111],[231,-112],[238,-112],[242,-116],[243,-124],[247,-128]]);
    path([[224,-120],[223,-118],[220,-117],[216,-117]]);
    for (const [type,x,y,w,d,v] of planted) {
      if (!open(x,y,w,d,"g")) continue;
      place(type,x,y,w,d,"h",v);
      for (let u=x+1;u<x+w-1;u++) if (tile(u,y+d)==="g") fill(u,y+d,1,1,"q");
    }
    for (const [x,y,v] of [[210,-108,2],[215,-112,4],[225,-115,1],[231,-113,3],
      [234,-110,5],[242,-114,6],[242,-119,1],[250,-120,7],[245,-129,9]]) {
      if (open(x,y,1,1,"g")) place("cypress",x,y,1,1,"t",v);
    }
    Details.scatter({place,tile},[118,-200,214,-112],3,1.3);
    return placed;
  }

  function path({fill,tile},points,width=1,code="b") {
    for(let i=1;i<points.length;i++) {
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      const steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay));
      for(let step=0;step<=steps;step++) {
        const x=Math.round(ax+(bx-ax)*step/steps), y=Math.round(ay+(by-ay)*step/steps);
        for(let j=0;j<width;j++) for(let k=0;k<width;k++)
          if(tile(x+k,y+j)==="g") fill(x+k,y+j,1,1,code);
      }
    }
  }

  function riverside(api) {
    const {fill,place,tile,pave,open}=api;
    const lot=(type,x,y,w,d,code,v=0)=>{
      if(open(x,y,w,d,"gqb")) place(type,x,y,w,d,code,v);
    };
    // A promenade between the old island sanctuary, the round church and the pitch.
    path(api,[[167,-137],[171,-136],[176,-136],[180,-135]],2,"q");
    path(api,[[170,-136],[170,-130],[177,-129],[180,-129]],2,"q");
    pave(172,-130,8,2,"q");
    lot("holyFamily",172,-136,7,5,"h");
    lot("cypress",172,-137,1,1,"t",4);
    lot("bench",174,-129,2,1,"m");
    lot("stonePlanter",179,-130,1,1,"m");
    lot("stonePlanter",172,-128,1,1,"m",1);

    // Walled gardens and the coronation basilica on the north bank of the Jadro.
    for(let y=-170;y<-162;y++) for(let x=198;x<207;x++)
      if(tile(x,y)==="g" && noise(Math.floor(x/3),Math.floor(y/2),70)<.7) fill(x,y,1,1,"b");
    path(api,[[197,-164],[202,-162],[207,-162],[213,-162],[223,-158],[234,-161]],1,"q");
    lot("coronationRuins",199,-169,7,5,"c");
    lot("antiquity",201,-164,2,1,"c",1);
    lot("cypress",198,-167,1,1,"t",4);
    lot("cypress",206,-170,1,1,"t",2);
    lot("bench",204,-162,2,1,"m");

    // The water supply buildings and the spring pool at the head of the valley.
    path(api,[[231,-158],[234,-161],[238,-161],[243,-162]],2,"b");
    lot("springHouse",233,-176,5,3,"h");
    lot("aqueduct",229,-172,9,1,null);
    for(let x=229;x<238;x+=2) if(tile(x,-172)==="g") fill(x,-172,1,1,"c");
    lot("bench",236,-161,2,1,"m");
    lot("stoneWall",242,-162,3,1,"w");
    for(const [x,y] of [[191,-151],[200,-152],[211,-156],[215,-158],[220,-161],[231,-163],[244,-164]])
      lot("jadroWillow",x,y,2,2,"t",x%3);
  }

  function districtLots(api) {
    const {fill,place,tile,pave,open,clear}=api;
    const houses=[
      ["solinTownhouse",151,-149,5,3,0],["solinTownhouse",155,-144,3,4,1],
      ["solinTownhouse",175,-153,5,4,2],["solinTownhouse",177,-160,5,4,1],
      ["solinTownhouse",185,-165,6,4,0],["solinTownhouse",180,-183,5,4,0],
      ["newBuild",203,-193,5,4,9],["solinTownhouse",200,-183,5,3,2],["solinTownhouse",217,-191,6,4,1],
      ["solinTownhouse",218,-141,5,4,2],["solinTownhouse",231,-142,5,4,1],
      ["varosHouse",148,-210,5,4,0],["varosHouse",156,-209,4,3,1],
      ["varosHouse",172,-208,5,3,2],["varosHouse",178,-207,5,4,3],
      ["varosHouse",200,-230,5,4,1],["varosHouse",208,-228,5,4,0],
      ["varosHouse",213,-216,5,4,2],["varosHouse",222,-219,5,4,3],
      ["varosHouse",220,-201,5,4,1],["varosHouse",231,-199,5,4,2]
    ];
    for(const [type,x,y,w,d,v] of houses) {
      if(!open(x,y,w,d,"g")) continue;
      place(type,x,y,w,d,"h",v);
      for(let i=x;i<x+w;i++) if(tile(i,y+d)==="g") fill(i,y+d,1,1,"q");
      if(open(x+w,y,1,1,"g")) place("cypress",x+w,y,1,1,"t",v);
      if(open(x,y+d+1,1,1,"g")) place("stonePlanter",x,y+d+1,1,1,"m",v);
    }
    for(const points of [
      [[165,-174],[161,-178],[153,-177]],[[173,-167],[180,-166],[185,-169]],
      [[175,-184],[179,-181],[185,-181]],[[203,-193],[208,-190],[218,-185]],
      [[216,-145],[222,-141],[232,-142]],[[238,-146],[242,-152],[248,-153]],
      [[154,-207],[154,-211],[159,-215]],[[176,-210],[175,-205],[179,-202]],
      [[198,-226],[204,-225],[208,-224],[211,-221]],[[208,-214],[210,-209],[220,-205]],
      [[184,-232],[188,-234],[193,-236]],[[226,-106],[224,-122],[214,-140],[205,-150]]
    ]) path(api,points);

    const ruins=[117,-177,165,-146];
    const riverPark=[162,-145,180,-127];
    const [west,north,east,south]=SolinMotors.lot;
    pave(west,north,east-west,south-north,"p");
    place("solinShowroom",206,-128,9,3,"h");
    place("parkingLot",206,-123,10,3,null);
    place("parkingLot",216,-129,18,10,null);
    const urban=EastSplit.pack({place,clear},[
      [126,-151,198,-118],[163,-186,193,-146],[206,-184,226,-171],
      [213,-151,251,-127],[142,-197,174,-181],[172,-194,216,-180]
    ],(x,y)=>x>204 || y<-161?"solinNorth":"solin",
    {avoid:[ruins,riverPark,SolinMotors.lot,[194,-172,229,-153]],anchor:.20});
    Details.amenities({fill,place,tile},urban.filter(p=>p.type!=="familyHouse"));
    const village=EastSplit.pack({place,clear},[
      [148,-220,193,-199],[196,-234,229,-211],[198,-209,227,-195],
      [212,-158,241,-118],[246,-175,263,-145]
    ],()=>"village",{avoid:[[176,-270,236,-235],[231,-172,247,-157]],anchor:.10});

    // A small cluster on the shelf between the fortress and the eastern hill.
    path(api,[[227,-225],[231,-229],[232,-235],[239,-239],[250,-239]],1);
    for(const [x,y,w,d,v] of [[235,-236,4,3,11],[240,-244,5,4,12],[245,-236,5,4,13],
      [252,-238,4,3,14],[256,-244,4,3,15]]) {
      if(!open(x,y,w,d,"g")) continue;
      place("varosHouse",x,y,w,d,"h",v);
      for(let u=x;u<x+w;u++) if(tile(u,y+d)==="g") fill(u,y+d,1,1,"q");
      if(open(x+w,y,1,1,"g")) place("cypress",x+w,y,1,1,"t",v);
    }

    // Olive terraces follow the foot of the pass. Cypress and exposed stone
    // thicken towards the foothills, leaving the Jadro valley open.
    for(const [x,y,w] of [[145,-219,10],[155,-222,13],[161,-228,11],[173,-224,9],
      [202,-208,12],[215,-211,10],[225,-206,7],[239,-193,9]]) {
      if(open(x,y,w,1,"g")) place("stoneWall",x,y,w,1,"w",x%4);
      for(let u=x+1;u<x+w-1;u+=3) if(open(u,y+1,2,2,"g")) place("olive",u,y+1,2,2,"t",u%3);
    }
    for(let y=-266;y<-177;y+=5) for(let x=136;x<264;x+=6) {
      const n=noise(x,y,707), u=x+Math.floor(n*3), v=y+Math.floor(noise(y,x,708)*3);
      if(n>.55 && open(u,v,2,2,"g")) place("pine",u,v,2,2,"t",Math.floor(n*20));
      else if(n<.15 && open(u,v,3,2,"g")) place("karst",u,v,3,2,"c");
    }
    return [...urban,...village];
  }

  // Art ---------------------------------------------------------------------
  function both(mesh,pts,m) { surface(mesh,pts,m); surface(mesh,[...pts].reverse(),m); }
  // A horizontal cylinder along x, for the kiln.
  function cylinderX(mesh,x0,x1,cy,cz,r,m) {
    const p=(x,t)=>[x,cy+Math.cos(t)*r,cz+Math.sin(t)*r];
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
      both(mesh,[p(x0,a),p(x1,a),p(x1,b),p(x0,b)],m);
      both(mesh,[[x1,cy,cz],p(x1,a),p(x1,b),[x1,cy,cz]],m);
    }
  }
  function gable(mesh,cx,cy,z,w,d,h,m,end) {
    const a=[cx-w/2,cy-d/2,z],b=[cx+w/2,cy-d/2,z],c=[cx+w/2,cy+d/2,z],e=[cx-w/2,cy+d/2,z];
    const l=[cx-w/2,cy,z+h],r=[cx+w/2,cy,z+h];
    surface(mesh,[a,b,r,l],m); surface(mesh,[c,e,l,r],m);
    surface(mesh,[b,c,r,r],end); surface(mesh,[e,a,l,l],end);
  }
  function pyramid(mesh,cx,cy,z,s,h,m) {
    const t=[cx,cy,z+h], a=[cx-s/2,cy-s/2,z],b=[cx+s/2,cy-s/2,z],c=[cx+s/2,cy+s/2,z],e=[cx-s/2,cy+s/2,z];
    surface(mesh,[a,b,t,t],m); surface(mesh,[b,c,t,t],m); surface(mesh,[c,e,t,t],m); surface(mesh,[e,a,t,t],m);
  }
  function merlons(B,dx,dy,z,len,horizontal,m) {
    for(let i=0;i<Math.floor(len/.5);i++) {
      const u=-len/2+.25+i*.5;
      if(i%2===0) B(horizontal?dx+u:dx,horizontal?dy:dy+u,z,horizontal?.3:.3,horizontal?.3:.3,.28,m);
    }
  }
  function belfry(B,mesh,cx,cy,dx,dy,z,s,h,m) {
    B(dx,dy,z,s,s,h,m);
    B(dx,dy+s/2+.01,z+h-1.0,s*.35,.05,.6,ink);
    B(dx+s/2+.01,dy,z+h-1.0,.05,s*.35,.6,ink);
    B(dx,dy,z+h,s+.12,s+.12,.1,m);
    pyramid(mesh,cx+dx,cy+dy,z+h+.1,s+.1,.9,tiles);
  }

  function rockHeight(x,y,w,d,fortress) {
    const u=2*x/w-1;
    const v=(2*y/d-1)+(fortress?.28*u:0);
    const outline=Math.max(0,1-u*u-v*v*(fortress?1.43:1.14));
    const folds=.94+.034*Math.sin(u*11+v*7)+.026*Math.cos(v*22-u*5);
    return Math.pow(outline,fortress?.92:1.35)*(fortress?18.2*(.91+.28*u):7.9)*folds;
  }

  function mountainHeight({w,d,peaks},u,v) {
    const x=u/w, y=v/d;
    const folds=.92+.07*Math.sin(u*.58+v*.36)+.045*Math.cos(u*.41-v*.92);
    const foot=.90+.065*Math.sin(u*.16)+.025*Math.cos(u*.38);
    const edge=Math.max(0,Math.min(1,x*22,(1-x)*22,y*13,(foot-y)*7));
    return edge*folds*Math.max(...peaks.map(([px,py,h,span])=>{
      const ridge=px+.13*(y-py);
      const distance=Math.hypot((x-ridge)/span,(y-py)/.56);
      return h*Math.pow(Math.max(0,1-distance),1.12);
    }));
  }

  function drawMountains(mesh,{x,y,w,d,variant}) {
    const colors=(variant===0
      ? [[106,132,120],[120,143,134],[135,151,146],[153,165,159],[169,178,171]]
      : [[105,132,93],[117,138,108],[134,149,129],[153,160,143],[178,178,164]]).map(color=>mat(color));
    const at=(u,v)=>[x+u,y+v,mountainHeight(mountains[variant],u,v)+.035];
    for(let j=0;j<d;j+=2.5) for(let i=0;i<w;i+=2.5) {
      const u=Math.min(w,i+2.5), v=Math.min(d,j+2.5);
      const [a,b,c,e]=[at(i,j),at(u,j),at(u,v),at(i,v)];
      if(Math.max(a[2],b[2],c[2],e[2])<.10) continue;
      for(const face of [[a,b,c,c],[a,c,e,e]]) {
        const z=face.slice(0,3).map(point=>point[2]);
        const crest=Math.max(...z);
        const stone=(crest-Math.min(...z))*.48*Math.min(1,crest/5)+crest*.036;
        const strata=.58*Math.sin(i*.35+j*.47)+.4*noise(i,j,619);
        const shade=Math.max(0,Math.min(4,Math.round(stone+strata)));
        surface(mesh,face,colors[shade]);
      }
    }
  }

  function drawRidge(mesh,{type,x,y,w,d}) {
    const fortress=type==="klisRock";
    const chalk=mat([184,178,161]), broken=mat([151,148,131]);
    const slopes=[[103,123,81],[114,129,90],[126,135,102],[142,143,119],
      [155,151,134],[169,161,146],[180,173,157]].map(color=>mat(color));
    const height=(u,v)=>rockHeight(u,v,w,d,fortress);
    const at=(u,v)=>[x+u,y+v,height(u,v)+.03];
    for(let j=0;j<d;j+=1.5) for(let i=0;i<w;i+=1.5) {
      const u=Math.min(w,i+1.5), v=Math.min(d,j+1.5);
      const [a,b,c,e]=[at(i,j),at(u,j),at(u,v),at(i,v)];
      const low=Math.min(a[2],b[2],c[2],e[2]), high=Math.max(a[2],b[2],c[2],e[2]);
      if(high<.11) continue;
      const exposure=Math.min(1,(high-low)/1.62)*Math.min(1,high/3.3);
      const ledges=Math.sin(i*.53+j*.48)+.62*Math.cos(j*.91-i*.22);
      const tint=Math.max(0,Math.min(slopes.length-1,Math.round(exposure*(fortress?5.2:3.8)+ledges*.83)));
      const lighting=.94+.075*Math.sin((low+high)*1.71+i*.14-j*.08);
      surface(mesh,[a,b,c,c],slopes[tint],lighting);
      surface(mesh,[a,c,e,e],slopes[tint],lighting);
    }
    for(let j=2;j<d;j+=3) for(let i=2;i<w;i+=3) {
      const n=noise(i,j,870), u=i+n, v=j+noise(i,j,871);
      const z=height(u,v), grade=Math.abs(height(u,v+1)-height(u,v-1));
      if(z<.6 || fortress && (z>10 || u>11 && u<20 && v>d*.59)) continue;
      if(n>(fortress?.61:.49) && grade<1.64) {
        const h=.65+n*.87;
        lathe(mesh,x+u,y+v,z-.12,[[0,.12],[h*.78,.075]],5,timber);
        lathe(mesh,x+u,y+v,z+h*.39,[[0,.16],[.21,h*.47],[.50,h*.38],[h*.82,.04]],7,n>.83?leaf[0]:leaf[2],n);
      } else if(n<.37) {
        lathe(mesh,x+u,y+v,z-.24,[[0,.68],[.49,.57],[.74,.19]],6,n<.19?chalk:broken,n);
      } else if(grade<1.7) {
        lathe(mesh,x+u,y+v,z-.05,[[0,.39],[.16,.42],[.31,.26],[.38,.04]],7,leaf[(i+j)%3],n);
      }
    }
  }

  function drawFortress(mesh,{x,y,w,d}) {
    const height=(u,v)=>rockHeight(u,v,w,d,true);
    const stone=mat([195,190,175],"ashlar"), cap=mat([214,210,192],"ashlar");
    const scree=mat([155,151,132],"pavers");
    const B=(u,v,z,w,d,h,m,rotation=0)=>box(mesh,x+u,y+v,z,w,d,h,m,1,rotation);
    const wards=[
      {outline:[[9,20],[10,15],[19,13],[22,15],[20,21],[14,23]],height:1.65},
      {outline:[[19,15],[24,11],[32,10],[38,12],[35,17],[27,20],[21,20]],height:1.85},
      {outline:[[35,12],[40,8],[50,8],[54,11],[51,16],[45,17],[37,16]],height:2.1}
    ];
    for(const ward of wards) {
      const {outline}=ward;
      const u=outline.reduce((sum,p)=>sum+p[0],0)/outline.length;
      const v=outline.reduce((sum,p)=>sum+p[1],0)/outline.length;
      ward.floor=Math.max(height(u,v),...outline.map(([a,b])=>height(a,b)))+.25;
      for(let i=0;i<outline.length;i++) {
        const [a,b]=outline[i], [c,e]=outline[(i+1)%outline.length];
        const top=ward.floor+ward.height;
        const len=Math.hypot(c-a,e-b), angle=Math.atan2(e-b,c-a);
        const z=Math.min(height(a,b),height(c,e),height((a+c)/2,(b+e)/2))-.10;
        const point=(u,v,z)=>[x+u,y+v,z];
        const deck=ward.floor;
        both(mesh,[point(u,v,deck),point(a,b,deck),point(c,e,deck),point(c,e,deck)],scree);
        B((a+c)/2,(b+e)/2,z,len+.15,.48,top-z,stone,angle);
        B((a+c)/2,(b+e)/2,top,len+.16,.59,.16,cap,angle);
        for(let k=0;k<len-.48;k+=.76) {
          const t=(k+.3)/len, px=a+(c-a)*t, py=b+(e-b)*t;
          B(px,py,top+.16,.40,.50,.37,stone,angle);
        }
        if(i%2===1) {
          const nx=Math.sin(angle)*.27, ny=-Math.cos(angle)*.27;
          for(const t of [.26,.69])
            B(a+(c-a)*t+nx,b+(e-b)*t+ny,top-1.03,.18,.035,.47,ink,angle);
        }
      }
    }

    // South-west entrance, with a limestone stair climbing up from the bend.
    const lower=wards[0].floor, middle=wards[1].floor, upper=wards[2].floor;
    for(let i=0;i<26;i++) {
      const t=i/25, u=13.2+t*1.2, v=d-.17-t*(d-22.35);
      const z=Math.max(height(u,v)+.20,lower*t*t);
      B(u,v,z-.26,1.72,.51,.32,cap,.1);
      for(const side of [-1,1]) B(u+side*.91,v,z-.25,.24,.48,.55,stone,.1);
    }
    B(14.5,22.0,lower-.14,2.65,1.4,2.40,stone);
    B(14.5,22.74,lower-.05,1.1,.065,1.40,ink);
    lathe(mesh,x+14.5,y+22.73,lower+1.15,[[0,.56],[.30,.29],[.38,.07]],9,ink,0,.065);
    B(14.5,22.0,lower+2.26,2.86,1.53,.16,cap);
    merlons(B,14.5,22.64,lower+2.42,2.7,true,stone);

    for(const [u,v,z] of [[18,16,lower],[47.1,11,upper]]) {
      B(u,v,z,3.8,2.0,1.15,weathered);
      gable(mesh,x+u,y+v,z+1.15,4.05,2.16,.72,tiles,stone);
      for(const offset of [-1.15,0,1.15]) B(u+offset,v+1.02,z+.34,.23,.052,.51,ink);
    }
    // St Vitus, the courtyard cistern and the tower at the high end of the ridge.
    B(28.5,14.4,middle,3.05,2.75,2.05,stone);
    B(28.5,14.4,middle+1.92,3.24,2.93,.22,cap);
    lathe(mesh,x+28.5,y+14.4,middle+2.12,[[0,1.27],[.32,1.24],[.65,1.01],[.91,.62],[1.03,.06]],16,weathered);
    B(28.5,15.80,middle,.59,.055,1.35,ink);
    B(29.34,15.81,middle+.89,.20,.045,.42,ink);
    lathe(mesh,x+33,y+15.7,middle,[[0,.62],[.15,.65],[.27,.52],[.27,.42],[.12,.41]],10,cap);
    B(51,10.55,upper,2.56,2.32,3.02,stone);
    B(51,10.55,upper+3.02,2.73,2.52,.16,cap);
    merlons(B,51,11.70,upper+3.18,2.5,true,stone);
    for(const z of [upper+.8,upper+1.82]) B(51.15,11.73,z,.21,.045,.53,ink);
    B(51.4,10.2,upper+3.12,.056,.056,1.9,steel);
    for(const [i,m] of [[0,red],[1,white],[2,seat]]) B(51.91,10.2,upper+4.85-i*.21,1.0,.048,.21,m);
  }

  function holyFamily(mesh,{x,y,w,d}) {
    const cx=x+w*.40, cy=y+d*.48;
    const drum=mat([218,216,201],"stucco"), copper=mat([134,153,150]);
    const glass=mat([61,92,108]), doors=mat([74,63,56]);
    lathe(mesh,cx,cy,.04,[[0,2.25],[.17,2.25],[.18,2.06],[1.58,2.06],[1.73,2.18]],24,drum,0,.88);
    lathe(mesh,cx,cy,1.76,[[0,2.18],[.15,2.18],[.39,1.72],[.56,1.18],[.64,.39],[.68,.05]],24,copper,0,.88);
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12;
      box(mesh,cx+2.04*Math.cos(a),cy+1.80*Math.sin(a),1.07,.083,.21,.36,glass,1,a);
    }
    box(mesh,cx,cy+1.82,.15,1.10,.11,.89,doors);
    box(mesh,cx,cy+1.91,1.02,1.45,.33,.15,white);
    box(mesh,cx,cy,2.44,.058,.058,.60,steel);
    box(mesh,cx,cy,2.86,.36,.054,.058,steel);
    const tx=x+w-1.30, ty=y+d*.38;
    box(mesh,tx,ty,.05,1.42,1.48,4.2,drum);
    for(const z of [1.12,2.1,3.12]) box(mesh,tx,ty+.749,z,.16,.042,.52,glass);
    for(const u of [-.33,.33]) box(mesh,tx+u,ty+.751,3.57,.26,.044,.51,ink);
    box(mesh,tx,ty,4.24,1.58,1.65,.14,white);
    box(mesh,tx,ty,4.38,.052,.052,.47,steel);
    box(mesh,tx,ty,4.68,.31,.05,.056,steel);
    box(mesh,cx+1.19,y+d-.24,.04,3.82,.41,.10,limestone);
  }

  function solinHouse(mesh,{x,y,w,d,variant:v},varos) {
    const cx=x+w/2, cy=y+d/2;
    const plaster=[mat([216,203,179],"stucco"),mat([197,177,150],"stucco"),
      mat([224,219,198],"stucco"),mat([187,183,168],"ashlar")][v%4];
    const frame=[mat([78,108,94]),mat([79,114,136]),mat([114,83,66]),mat([96,119,100])][v%4];
    const B=(u,n,z,w,d,h,m)=>box(mesh,cx+u,cy+n,z,w,d,h,m);
    const front=d/2-.21, right=w/2-.23, h=varos?2.05:2.95;
    B(0,0,.04,w-.36,d-.35,.31,weathered);
    B(0,0,.35,w-.44,d-.42,h-.35,plaster);
    B(0,0,h-.15,w-.29,d-.31,.16,limestone);
    gable(mesh,cx,cy,h,w-.16,d-.18,varos?.78:1.0,tiles,plaster);
    B(-right*.56,-d*.18,h+.30,.31,.38,.69,weathered);
    B(-right*.56,-d*.18,h+.96,.41,.45,.12,limestone);
    B(-right*.62,front+.02,.26,.53,.062,1.12,timber);
    B(-right*.62,front+.021,1.36,.71,.09,.13,limestone);
    B(-right*.62,front+.115,.07,.88,.18,.16,limestone);
    for(let i=0;i<Math.floor(w);i++) {
      const u=(i/(Math.floor(w)-1)-.5)*(w-1.12);
      const z=varos?1.40:1.89;
      B(u,front+.012,z,.38,.049,.52,ink);
      B(u,front+.058,z-.04,.52,.10,.068,limestone);
      for(const sign of [-1,1]) B(u+sign*.25,front+.038,z,.13,.051,.52,frame);
      if(varos || i===0) continue;
      B(u,front+.10,.72,.36,.064,.39,ink);
      if((i+v)%2===0) {
        B(u,front+.18,z-.18,.76,.28,.10,limestone);
        B(u,front+.302,z-.08,.73,.039,.28,steel);
        for(const offset of [-.3,0,.30]) B(u+offset,front+.29,z-.01,.027,.031,.38,steel);
      }
    }
    for(const n of [-d*.24,d*.24]) {
      B(right+.017,n,h*.53,.056,.38,.51,ink);
      B(right+.054,n,h*.52,.063,.53,.065,limestone);
      B(right+.023,n+.26,h*.53,.055,.13,.52,frame);
    }
    if(!varos) {
      B(right-.70,-d*.18,h+.12,.63,.78,.08,seat);
      B(right-.70,-d*.18,h+.17,.66,.047,.145,steel);
      B(right-.72,front+.052,1.31,.32,.12,.27,cement);
    } else {
      B(right-.35,front+.094,.27,.46,.21,.32,cliff);
      for(const u of [right-.48,right-.20])
        lathe(mesh,cx+u,cy+front+.065,.55,[[0,.07],[.22,.16],[.42,.08]],7,leaf[1]);
    }
  }

  function coronationRuins(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    for(const v of [-d/2+.29,d/2-.29]) {
      for(let i=0;i<w-1.35;i+=.65)
        box(mesh,x+.35+i,cy+v,.04,.72,.43,.25+noise(i,v,711)*.30,ruin);
    }
    for(const u of [-w*.31,-w*.05,w*.18]) {
      for(const side of [-1,1]) {
        box(mesh,cx+u,cy+side*.85,.035,.42,.41,.19,weathered);
        lathe(mesh,cx+u,cy+side*.85,.20,[[0,.23],[.09,.23],[.25+noise(u,side,710)*.46,.16]],9,limestone);
      }
    }
    for(const radius of [1.55,.94]) for(let i=-3;i<=3;i++) {
      const a=i*Math.PI/7;
      box(mesh,x+w-1.85+Math.cos(a)*radius,cy+Math.sin(a)*radius,.04,.45,.62,.34+noise(radius,i,712)*.31,ruin,1,a);
    }
    box(mesh,x+w-2.0,cy,.05,.85,.62,.19,limestone);
    box(mesh,x+.28,cy-.76,.04,.46,1.08,.43,ruin);
    box(mesh,x+.28,cy+.76,.04,.46,1.08,.43,ruin);
  }

  function willow(mesh,{x,y,variant:v}) {
    const cx=x+1, cy=y+1;
    lathe(mesh,cx,cy,.04,[[0,.20],[.28,.13],[1.81,.09],[2.53,.025]],8,timber);
    for(let i=0;i<7;i++) {
      const a=i*Math.PI*2/7+v*.2, r=.31+noise(i,v,646)*.37;
      lathe(mesh,cx+Math.cos(a)*r,cy+Math.sin(a)*r,1.31,
        [[0,.09],[.22,.28],[.56,.43],[1.14,.4],[1.54,.12],[1.60,.026]],8,leaf[(i+v)%3],a);
    }
  }

  function drawRetail(mesh,o) {
    const {type,x,y,w,d}=o, cx=x+w/2, cy=y+d/2, front=d/2-.35;
    const B=(dx,dy,z,l,s,h,m)=>box(mesh,cx+dx,cy+dy,z,l,s,h,m);
    const glass=mat([63,109,128]), darkGlass=mat([42,72,86]), roof=mat([222,223,217]);
    if(type==="guliverEnergija") {
      const rose=mat([157,102,92],"stucco"), rib=mat([184,119,105],"stucco");
      B(-.7,0,.05,w-1.75,d-.72,.45,cementDark);
      B(-.7,0,.5,w-1.75,d-.72,2.5,rose);
      B(1.61,front-.008,.08,.85,.11,.23,cementDark);
      B(1.61,front+.012,.31,.72,.1,1.27,darkGlass);
      for(let i=-3.55;i<2.25;i+=.45) B(i,front,.52,.16,.08,2.43,rib);
      B(-.7,0,3,w-1.8,d-.72,.13,cementDark);
      B(-.7,front-.22,3.1,w-2,.22,.55,ink);
      Koteks.pixelText(mesh,cx,cy,"GULIVER ENERGIJA",{at:front-.09,mid:-.7,z:3.13,px:.097,depth:.025,m:white,light:1.25});
      lathe(mesh,cx+2.65,cy+.32,.06,[[0,1.13],[.43,1.13],[.43,1],[2.33,1]],16,darkGlass);
      for(const z of [1.2,2.27]) lathe(mesh,cx+2.65,cy+.32,z,[[0,1.04],[.11,1.04]],16,cement);
      B(-.6,-.45,3.13,2,1.45,.45,cementDark);
      return;
    }
    const blue=mat([49,68,98]), deepBlue=mat([32,47,70]), canopy=mat([237,235,226]);
    B(0,0,.04,w-.62,d-.7,.48,cementDark);
    B(0,0,.52,w-.68,d-.78,2.84,blue);
    B(0,0,3.36,w-.48,d-.59,.18,roof);
    for(let i=-6;i<=6;i+=3) B(i,-.35,3.54,.75,.54,.28,cementDark);
    const entrance=-3.9, half=2.1;
    B(entrance,front-.035,.24,4.35,.12,1.6,darkGlass);
    for(const u of [-2.06,-1.04,0,1.04,2.06]) B(entrance+u,front+.045,.25,.055,.07,1.54,steel);
    B(entrance,front+.01,2.51,4.65,.12,.67,deepBlue);
    Koteks.pixelText(mesh,cx,cy,"SALONA MALL",{at:front+.09,mid:entrance,z:2.6,px:.105,depth:.02,m:white,light:1.25});
    for(let i=0;i<8;i++) {
      const a=-1+i/4,b=a+.25;
      const arch=t=>.52*(1-t*t);
      both(mesh,[[cx+entrance+a*half,cy+front-.25,2.18+arch(a)],[cx+entrance+b*half,cy+front-.25,2.18+arch(b)],
        [cx+entrance+b*half,y+d-.04,1.75+arch(b)],[cx+entrance+a*half,y+d-.04,1.75+arch(a)]],canopy);
    }
    for(const u of [-1.95,1.95]) B(entrance+u,front+.25,.08,.085,.085,1.72,steel);
    for(const [u,z,l,m] of [[.6,1.72,2.5,red],[3.6,1.72,2.7,seat],[6.1,1.72,1.35,white],
      [.6,1.06,2.5,seat],[3.6,1.06,2.7,white],[6.1,1.06,1.35,rust]]) B(u,front+.015,z,l,.11,.42,m);
    for(let i=-1.8;i<=1.8;i+=.65) B(w/2-.34,i,.85,.1,.46,.59,glass);
  }

  function draw(mesh,o) {
    const {type,x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2;
    const B=(dx,dy,z,l,s,h,m)=>box(mesh,cx+dx,cy+dy,z,l,s,h,m);
    switch(type) {
      case "solinShowroom": SolinMotors.showroom(mesh,o); return true;
      case "salonaMall":
      case "guliverEnergija":
        drawRetail(mesh,o);
        return true;
      case "sirinaDeck": {
        const angle=.72,c=Math.cos(angle),s=Math.sin(angle);
        const block=(u,n,z,l,b,h,m)=>box(mesh,cx+u*c-n*s,cy+u*s+n*c,z,l,b,h,m,1,angle);
        const asphalt=mat([83,87,89]), steelBlue=mat([58,81,90]), zinc=mat([196,200,195]);
        const length=4.74;
        block(0,0,.03,1.62,2.6,.35,cementDark);
        for(const n of [-.78,.78]) block(0,n,.36,1.02,.79,3.33,cement);
        block(0,0,3.69,1.43,3.06,.41,cement);
        for(const n of [-1.17,-.39,.39,1.17]) {
          block(0,n,4.1,length,.19,.39,steelBlue);
          block(0,n,4.47,length,.32,.09,zinc);
        }
        for(const u of [-1.8,0,1.8]) block(u,0,4.18,.17,2.67,.23,steelBlue);
        if(v) {
          block(-1.49,0,4.56,2.23,3.35,.25,cement);
          for(let n=-1.44;n<1.5;n+=.17) block(-.31,n,4.66,.43,.038,.04,rust);
          for(let u=-2.4;u<2.46;u+=.38) block(u,-1.47,4.59,.055,.055,.36,rust);
        } else {
          block(0,0,4.56,length,3.42,.25,cement);
          block(0,0,4.81,length-.028,2.9,.04,asphalt);
          block(0,0,4.854,1.32,.055,.012,lineWhite);
          for(const n of [-1.58,1.58]) {
            block(0,n,4.82,length,.16,.28,cement);
            for(const u of [-1.95,-.65,.65,1.95]) block(u,n,5.1,.06,.06,.28,steel);
            block(0,n,5.32,length,.065,.07,zinc);
          }
        }
        return true;
      }
      case "sirinaCrane": {
        const yellow=mat([242,171,35]), z=v?8.6:9.35;
        B(0,0,.05,1.72,1.72,.36,cementDark);
        for(const dx of [-.34,.34]) for(const dy of [-.34,.34]) B(dx,dy,.4,.10,.10,z-.4,yellow);
        for(let h=.51;h<z-.48;h+=.67) {
          B(0,0,h,.77,.77,.06,yellow);
          both(mesh,[[cx-.35,cy+.34,h],[cx+.35,cy+.34,h+.59],
            [cx+.35,cy+.34,h+.69],[cx-.35,cy+.34,h+.1]],yellow);
          both(mesh,[[cx+.34,cy-.35,h],[cx+.34,cy+.35,h+.59],
            [cx+.34,cy+.35,h+.69],[cx+.34,cy-.35,h+.1]],yellow);
        }
        mesh.push(...Dalmatia.craneJib({x:cx,y:cy,z,heading:v?2.29:.28},0));
        return true;
      }
      case "sirinaTruck": {
        const yellow=mat([232,157,31]), window=mat([62,96,112]);
        for(const u of [-.92,.54,.98]) for(const n of [-.56,.56]) {
          B(u,n,.06,.43,.26,.44,ink);
          B(u,n*1.14,.19,.21,.12,.18,steel);
        }
        B(0,0,.38,2.55,1.12,.28,steel);
        B(-.91,0,.66,.76,1.13,.82,yellow);
        B(-.94,.568,1,.47,.035,.33,window);
        B(-1.299,0,1,.035,.82,.29,window);
        B(.44,0,.66,1.63,1.08,.14,cementDark);
        for(const n of [-.55,.55]) B(.44,n,.78,1.64,.08,.48,yellow);
        B(1.25,0,.78,.08,1.12,.48,yellow);
        for(const n of [-.32,0,.32]) B(.44,n,.8,1.42,.29,.16,rust);
        return true;
      }
      case "sirinaGate":
      case "sirinaDetourSign": {
        const amber={...mat([255,204,47]),bulb:true}, orange=mat([246,151,41]);
        const gate=type==="sirinaGate", angle=gate?2.29:0, c=Math.cos(angle),s=Math.sin(angle);
        const block=(u,n,z,l,b,h,m)=>box(mesh,cx+u*c-n*s,cy+u*s+n*c,z,l,b,h,m,1,angle);
        if(gate) {
          for(const u of [-.92,0,.92]) {
            block(u,0,.05,.97,.64,.4,cement);
            block(u,0,.45,.97,.32,.75,u===0?red:white);
            block(u,0,1.2,.28,.28,.12,ink);
            block(u,0,1.32,.23,.23,.23,amber);
          }
        } else {
          B(0,0,.05,.54,.55,.26,cement);
          B(0,0,.3,.09,.1,1.11,steel);
          B(0,0,1.16,.98,.19,.79,orange);
          B(0,0,1.95,.22,.21,.19,amber);
          Koteks.pixelText(mesh,cx,cy,"OBILAZAK",{at:.107,z:1.72,px:.029,m:ink,depth:.03,light:1.12});
          const dir=v?-1:1;
          B(0,.107,1.48,.57,.027,.075,ink);
          for(const i of [-1,0,1]) B((.26-Math.abs(i)*.085)*dir,.107,1.48+i*.074,.105,.038,.086,ink);
        }
        return true;
      }
      case "sirinaExcavator": {
        const yellow=mat([230,160,43]), glass=mat([61,91,105]);
        for(const dy of [-.36,.36]) B(-.27,dy,.04,1.35,.27,.28,ink);
        B(-.27,0,.32,1.18,.72,.36,yellow);
        B(-.57,.16,.68,.43,.43,.51,glass);
        B(-.57,.16,1.19,.46,.46,.07,yellow);
        both(mesh,[[.03,-.19,.62],[.45,-.19,1.35],[.59,-.19,1.3],[.16,-.19,.57]]
          .map(([u,n,z])=>[cx+u,cy+n,z]),yellow);
        both(mesh,[[.45,-.19,1.35],[.79,-.19,.39],[.68,-.19,.36],[.37,-.19,1.29]]
          .map(([u,n,z])=>[cx+u,cy+n,z]),yellow);
        B(.76,-.19,.09,.32,.42,.26,steel);
        return true;
      }
      case "sirinaWorks": {
        const orange=mat([231,126,42]);
        B(0,0,.04,1.9,.95,.09,cementDark);
        for(const u of [-.75,-.25,.25,.75]) {
          B(u,.32,.13,.055,.055,.95,steel);
          B(u,.32,.41,.47,.055,.43,orange);
          B(u,.35,.56,.2,.018,.11,white);
        }
        for(const z of [.14,.35]) B(0,-.2,z,1.72,.24,.11,rust);
        return true;
      }
      case "bridgeRail": {
        const t=.18, h=.55;
        if(v===0) box(mesh,x+.5,y+t/2,.05,1.02,t,h,limestone);
        if(v===2) box(mesh,x+.5,y+1-t/2,.05,1.02,t,h,limestone);
        if(v===1) box(mesh,x+1-t/2,y+.5,.05,t,1.02,h,limestone);
        if(v===3) box(mesh,x+t/2,y+.5,.05,t,1.02,h,limestone);
        return true;
      }
      case "footbridge": {
        B(0,0,.12,w-.1,d+.2,.1,timber);
        for(const s of [-1,1]) {
          B(s*(w/2-.08),0,.22,.06,d+.2,.06,timber);
          B(s*(w/2-.08),0,.62,.06,d+.2,.05,timber);
          for(let i=0;i<=d;i++) B(s*(w/2-.08),-d/2+i,.12,.07,.07,.55,timber);
        }
        return true;
      }
      case "gospaOtok": {
        // Single nave in pale stone with a bell tower at the east end.
        B(-.5,0,.05,w-1.3,d-.3,2.4,limestone);
        gable(mesh,cx-.5,cy,2.45,w-1.1,d-.1,.85,tiles,limestone);
        for(const u of [-1.4,-.4]) { B(u,d/2-.14,1.05,.22,.05,.7,ink); B(u,d/2-.13,1.73,.24,.05,.1,limestone); }
        B(-2.0,d/2-.12,.1,.6,.05,1.15,timber);
        B(-2.0,d/2-.12,1.4,.3,.05,.3,ink);
        belfry(B,mesh,cx,cy,w/2-.65,0,.05,1.15,4.6,limestone);
        B(w/2-.65,0,5.75,.05,.05,.5,ink); B(w/2-.65,0,6.05,.3,.05,.05,ink);
        return true;
      }
      case "vranjicChurch": {
        B(-.3,0,.05,w-.9,d-.2,2.2,limestone);
        gable(mesh,cx-.3,cy,2.25,w-.7,d,.7,tiles,limestone);
        B(-.6,d/2-.08,.1,.45,.05,1.0,timber);
        B(-.6,d/2-.08,1.5,.32,.05,.32,ink);
        belfry(B,mesh,cx,cy,w/2-.45,0,.05,.9,5.2,limestone);
        return true;
      }
      case "stoneMill": {
        B(0,-.3,.05,w-.4,d-.9,1.9,weathered);
        gable(mesh,cx,cy-.3,1.95,w-.2,d-.7,.8,tiles,weathered);
        B(-.6,d/2-.74,.1,.5,.05,.9,timber);
        B(.8,d/2-.74,.9,.35,.05,.4,ink);
        // Water wheel on the river side.
        const wx=cx+w/2-.8, wy=cy+d/2-.2;
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4;
          box(mesh,wx+Math.cos(a)*.55,wy,.75+Math.sin(a)*.55,.18,.36,.12,timber);
        }
        box(mesh,wx,wy,.72,.12,.5,.12,timber);
        return true;
      }
      case "salonaWall": {
        const horizontal=w>=d, n=Math.max(w,d)*2;
        for(let i=0;i<n;i++) {
          const u=(i+.5)/2-Math.max(w,d)/2, h=.45+noise(v,i,31)*1.25;
          if(noise(v,i,37)<.12) continue;
          if(horizontal) B(u,0,.05,.5,.78,h,i%3?ruin:weathered);
          else B(0,u,.05,.78,.5,h,i%3?ruin:weathered);
        }
        return true;
      }
      case "salonaTower": {
        const h=1.5+noise(v,1,5)*.9;
        B(0,0,.05,w-.15,d-.15,h,ruin);
        B(-.3,-.2,h,w*.5,d*.6,.4,weathered);
        B(0,d/2-.06,.4,.45,.05,.6,ink);
        return true;
      }
      case "portaCaesarea": {
        // Two octagonal towers flank the paved east entrance.
        for(const dy of [-2.0,2.0]) {
          lathe(mesh,cx,cy+dy,.05,[[0,1.05],[1.1+(dy>0?.4:0),1.0]],8,ruin);
          lathe(mesh,cx,cy+dy,1.15+(dy>0?.4:0),[[0,.75],[.25,.65]],8,weathered);
        }
        for(const s of [-1,1]) B(0,s*.98,.05,w-.3,.16,1.2,ruin);
        B(0,0,.05,w-.2,1.8,.04,mat([196,184,156],"pavers"));
        return true;
      }
      case "basilicaRuin": {
        // Foundations a step high, column stumps and a mosaic patch.
        const h=.32;
        B(0,-d/2+.15,.05,w-.6,.25,h,ruin); B(0,d/2-.15,.05,w-.6,.25,h,ruin);
        B(-w/2+.3,0,.05,.25,d-.3,h,ruin);
        for(let i=0;i<7;i++) {
          const a=-Math.PI/2+i*Math.PI/6;
          B(w/2-.6+Math.cos(a)*1.1,Math.sin(a)*1.1,.05,.3,.3,h+.1,ruin);
        }
        B(-.8,0,.05,w*.4,d*.45,.03,v?mat([166,112,86]):mat([176,150,110]));
        B(-.8,0,.08,w*.3,d*.3,.01,v?mat([120,140,150]):mat([150,90,70]));
        for(const u of [-2.0,-.6,.8]) for(const n of [-.8,.8]) lathe(mesh,cx+u,cy+n,.05,[[0,.18],[.4+noise(u*10,n*10,v)*.6,.16]],8,limestone);
        return true;
      }
      case "tusculum": {
        B(0,-.2,.05,w-.4,d-.6,2.5,weathered);
        gable(mesh,cx,cy-.2,2.55,w-.2,d-.4,.7,tiles,weathered);
        for(const u of [-1.0,0,1.0]) { B(u,d/2-.48,.05,.18,.18,1.6,limestone); }
        B(0,d/2-.48,1.6,w-.6,.2,.18,limestone);
        B(0,d/2-.52,.05,w-.7,.05,1.6,ink);
        for(const u of [-1.2,.4]) B(u,d/2-.48,1.95,.32,.05,.36,ink);
        B(.8,d/2-.46,.7,.5,.06,.35,mat([226,214,190]));
        return true;
      }
      case "cementWorks": {
        // Silos, the preheater tower, the long kiln, a chimney and a conveyor to the jetty.
        for(const [u,n] of [[-3.6,-1.6],[-2.0,-1.6],[-3.6,.2]]) {
          lathe(mesh,cx+u,cy+n,.05,[[0,.78],[7.0,.78],[7.6,.2]],12,cement);
          lathe(mesh,cx+u,cy+n,7.5,[[0,.25],[.4,.25]],8,cementDark);
        }
        B(-2.8,-.7,7.4,2.4,2.6,.5,cementDark);
        B(.4,-1.6,.05,2.2,2.2,10.5,steel);
        for(let i=0;i<5;i++) B(.4,-1.6,1.5+i*2.0,2.4,2.4,.18,rust);
        for(const [u,z] of [[-.2,8.4],[1.0,7.0],[-.2,5.4]]) lathe(mesh,cx+.4+u,cy-1.6+1.25,z,[[0,.4],[1.2,.4],[1.7,.12]],8,cementDark);
        cylinderX(mesh,cx+1.2,cx+4.6,cy+.9,1.0,.55,rust);
        for(const u of [1.8,3.0,4.2]) B(u,.9,.05,.5,.9,.6,cementDark);
        lathe(mesh,cx+3.8,cy-2.4,.05,[[0,.55],[2.5,.5],[2.9,.5],[3.3,.47],[5.8,.42],[6.2,.42],[6.6,.4],[9.2,.35],[9.6,.36],[13.5,.3]],10,white);
        for(const z of [2.5,5.8,9.2,13.2]) lathe(mesh,cx+3.8,cy-2.4,z,[[0,.56-z*.02],[.4,.55-z*.02]],10,red);
        B(1.4,2.4,.05,5.4,2.0,3.2,cementDark);
        gable(mesh,cx+1.4,cy+2.4,3.25,5.6,2.2,.7,steel,cementDark);
        Cementara.fixtures(mesh);
        return true;
      }
      case "cementBench":
        Cementara.benchModel(mesh,cx,cy);
        return true;
      case "smallStadium": {
        // Striped pitch, lines and goals, with a covered stand on the north side.
        B(0,1.0,.05,w-.6,d-2.6,.03,turf);
        for(let i=0;i<7;i++) if(i%2) B(-w/2+.3+(i+.5)*(w-.6)/7,1.0,.08,(w-.6)/7,d-2.6,.005,turfLight);
        const pw=w-1.6, pd=d-3.6;
        for(const s of [-1,1]) { B(0,1.0+s*pd/2,.09,pw,.06,.006,lineWhite); B(s*pw/2,1.0,.09,.06,pd,.006,lineWhite); }
        B(0,1.0,.09,.06,pd,.006,lineWhite);
        lathe(mesh,cx,cy+1.0,.09,[[0,.95],[.006,.95]],14,lineWhite);
        lathe(mesh,cx,cy+1.0,.095,[[0,.88],[.006,.88]],14,turf);
        for(const s of [-1,1]) {
          B(s*(pw/2-.6),1.0,.09,1.2,2.6,.006,lineWhite);
          B(s*(pw/2-.62),1.0,.1,1.1,2.45,.006,turf);
          B(s*(pw/2+.15),1.0,.05,.06,1.6,.8,white);
          B(s*(pw/2+.15),1.0-.8,.05,.06,.06,.8,white);
        }
        // Stand: three stepped tiers of seats under a cantilevered roof.
        for(let i=0;i<3;i++) {
          B(0,-d/2+1.5-i*.45,.05,w-1.2,.5,.35+i*.42,mat([186,182,170],"stucco"));
          B(0,-d/2+1.5-i*.45+.18,.4+i*.42,w-1.4,.18,.08,seat);
        }
        B(0,-d/2+.3,.05,w-1.0,.4,2.8,mat([176,172,160],"stucco"));
        B(0,-d/2+1.1,2.85,w-.8,2.0,.12,white);
        for(const u of [-w/2+1,0,w/2-1]) B(u,-d/2+.3,.05,.15,.15,2.8,steel);
        // Floodlights at the two southern corners.
        for(const s of [-1,1]) {
          B(s*(w/2-.5),d/2-.5,.05,.2,.2,6.2,steel);
          B(s*(w/2-.5),d/2-.5,6.2,1.0,.25,.7,white);
        }
        return true;
      }
      case "springHouse": {
        // The waterworks house above the spring and a cliff behind it.
        B(0,-.6,.05,w+.6,.8,3.2,cliff);
        B(0,.4,.05,w-.6,d-1.6,1.8,limestone);
        gable(mesh,cx,cy+.4,1.85,w-.4,d-1.4,.6,tiles,limestone);
        B(-.4,.4+(d-1.6)/2+.01,.1,.5,.05,.9,timber);
        B(.6,.4+(d-1.6)/2+.01,.9,.35,.05,.4,ink);
        return true;
      }
      case "aqueduct": {
        // Piers on every other tile carry the covered channel.
        for(let i=0;i<w;i+=2) B(-w/2+i+.5,0,.05,.8,.75,2.0,ruin);
        for(let i=0;i<w-1;i+=2) {
          const ax=cx-w/2+i+1.5;
          for(let k=0;k<5;k++) {
            const a=k*Math.PI/4;
            box(mesh,ax-Math.cos(a)*.6,cy,1.6+Math.sin(a)*.45,.32,.75,.22,weathered);
          }
        }
        B(0,0,2.05,w-.1,.8,.45,ruin);
        B(0,0,2.5,w-.2,.4,.08,weathered);
        return true;
      }
      case "holyFamily":
        holyFamily(mesh,o);
        return true;
      case "solinTownhouse":
      case "varosHouse":
        solinHouse(mesh,o,type==="varosHouse");
        return true;
      case "coronationRuins":
        coronationRuins(mesh,o);
        return true;
      case "jadroWillow":
        willow(mesh,o);
        return true;
      case "mosorRidge":
      case "klisRock":
        drawRidge(mesh,o);
        return true;
      case "klisFortress":
        drawFortress(mesh,o);
        return true;
      case "mosorBackdrop":
        drawMountains(mesh,o);
        return true;
      default: return false;
    }
  }
  const types=["solinShowroom","salonaMall","guliverEnergija","sirinaDeck","sirinaCrane","sirinaTruck","sirinaGate","sirinaDetourSign","sirinaWorks","sirinaExcavator","bridgeRail","footbridge","gospaOtok","vranjicChurch","stoneMill","salonaWall","salonaTower",
    "portaCaesarea","basilicaRuin","tusculum","cementWorks","cementBench","smallStadium","springHouse","aqueduct","holyFamily","coronationRuins","solinTownhouse","varosHouse","jadroWillow","mosorRidge","klisRock","klisFortress","mosorBackdrop"];
  return {sites,streets,terrain,build,draw,district,types,jadro,jure};
})();
