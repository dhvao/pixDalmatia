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
  const jadro=[[207,-157],[199,-153],[190,-149],[181,-145],[177,-141],[162,-141],[156,-136],
    [148,-132],[140,-130],[133,-129],[127,-126],[123,-121],[120,-121]];
  const island={x:169.5,y:-141,rx:6,ry:1.9};
  // Jure squats by the west wall of the island church (trenerka.js).
  const jure={x:166.5,y:-142.5,approach:{x:167.5,y:-140.5}};
  const klis={x:176,y:-198,w:21,d:11};
  const stadium={x:181,y:-143,w:14,d:9};
  // Old Split north shore, kept to name the new land behind it.
  const oldShore=[[143,-108],[161,-112],[176,-106],[192,-103],[210,-104],[226,-98],[244,-98],[264,-89]];

  const sites=[
    {name:"Gospin otok",title:"Gospin otok · Island church of Our Lady",approach:[167,-140],bounds:[163,-144,177,-139]},
    {name:"Vranjic",title:"Vranjic · Peninsula village and Sv. Martin",approach:[118,-115],bounds:[113,-120,125,-114]},
    {name:"Porta Caesarea",title:"Porta Caesarea · Salona's east gate",approach:[162,-160],bounds:[156,-166,164,-152]},
    {name:"Manastirine",title:"Manastirine · Early Christian cemetery",approach:[131,-170],bounds:[124,-176,137,-167]},
    {name:"Tusculum",title:"Tusculum · Salona museum house",approach:[142,-169],bounds:[138,-176,146,-167]},
    {name:"Salona basilica",title:"Salona · Episcopal centre",approach:[143,-153],bounds:[136,-162,148,-151]},
    {name:"Cementara Sv. Kajo",title:"Cementara Sv. Kajo · Cement works",
      approach:[Math.floor(Cementara.bench.x),Math.floor(Cementara.bench.y)],bounds:[110,-135,127,-119],activity:"service"},
    {name:"Stadion pokraj Jadra",title:"Stadion pokraj Jadra · NK Solin",approach:[188,-136],bounds:[180,-144,196,-134]},
    {name:"Izvor Jadra",title:"Izvor Jadra · Jadro spring at Majdan",approach:[202,-150],bounds:[195,-163,214,-148]},
    {name:"Tvrđava Klis",title:"Tvrđava Klis · Klis Fortress",approach:[174,-185],bounds:[168,-200,198,-183],mapOverview:true}
  ];
  const streets=[
    [[160,-141],[166,-155],[170,-170],[172,-185]],
    [[163,-126],[178,-127],[198,-133],[204,-146]]
  ];

  function shoreAt(x) {
    const i=oldShore.findIndex(([e])=>e>=x);
    if(i<=0) return oldShore[0][1];
    const [a,h]=oldShore[i-1],[b,k]=oldShore[i];
    return h+(k-h)*(x-a)/(b-a);
  }
  function district(x,y) {
    if(x>=112 && x<126 && y>=-121 && y<-113) return "Vranjic";
    if(x<112 || y>=shoreAt(x)) return;
    if(x>=164 && x<200 && y<-180) return "Klis";
    if(y<-190) return "Mosor foothills";
    if(x>=196 && y<-145) return "Majdan";
    if(x>=200) return y<-150?"Mosor foothills":"Mravince";
    if(x>=116) return "Solin";
  }

  function terrain(fill,tile) {
    // Behind Split the hills continue east. The top row keeps the same wavy
    // margin as the Kaštela ridge.
    for(let x=160;x<=264;x++) {
      const ridge=-218+Math.round(3*Math.sin(x*.10));
      for(let y=ridge;y<=-80;y++) if(tile(x,y)==="~") fill(x,y,1,1,"g");
      fill(x,ridge,1,2,"e");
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
  const halfWidth=x=>x>=162 && x<=178?3.7:x>=200?1.9:1.45;

  function build({fill,place,tile,lane,terrace,clear}) {
    // Paint ground without cutting through a road or its pavement.
    const pave=(x,y,w,d,code)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)!=="r" && tile(i,j)!=="v") fill(i,j,1,1,code);
    };
    const open=(x,y,w,d,codes="pgqvbe")=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!codes.includes(tile(i,j))) return false;
      return true;
    };
    // Hills: the Mosor ridge closes the north edge east of the Kozjak faces.
    for(let x=146;x<=258;x+=12) {
      place("ridgeFace",x,-216,8,3,"c",Math.abs(x)%3);
      if(open(x+9,-215,2,2,"g")) place("pine",x+9,-215,1,1,"t",x%7);
    }

    // The Jadro. Road and pavement cells over the water become bridges.
    const bridges=[];
    for(let y=-162;y<=-117;y++) for(let x=118;x<=210;x++) {
      if(riverDistance(x+.5,y+.5)>halfWidth(x)) continue;
      const t=tile(x,y);
      if(t==="r" || t==="v") { bridges.push([x,y]); continue; }
      fill(x,y,1,1,"~");
    }
    // Spring pool at Majdan below the cliff.
    for(let y=-161;y<=-155;y++) for(let x=203;x<=211;x++)
      if(Math.hypot((x+.5-207.5)/4.2,(y+.5-157.5)/3.0)<1) fill(x,y,1,1,"~");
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

    // Jadro spring and the first arches of Diocletian's aqueduct.
    pave(198,-150,8,2,"q");
    place("springHouse",209,-164,4,3,"h");
    place("aqueduct",188,-158,10,1,null);
    for(let x=188;x<198;x+=2) fill(x,-158,1,1,"c");
    place("bench",199,-149,2,1,"m");

    // Klis on its rock above the pass, reached by the hairpin road.
    place("klisFortress",klis.x,klis.y,klis.w,klis.d,"c");
    pave(168,-187,10,3,"q");
    if(open(176,-186,2,1,"qg")) place("bench",176,-186,2,1,"m");
    for(const [x,y] of [[166,-190],[198,-192],[180,-185],[192,-185]]) if(open(x,y,1,1,"g")) place("pine",x,y,1,1,"t",x%6);
    for(const [x,y,w,d] of [[163,-196,4,3],[199,-196,3,4],[186,-184,4,2]]) if(open(x,y,w,d,"g")) place("karst",x,y,w,d,"c");

    // Footpaths from Visoka and Mravince up to the fortress. Drawn before the
    // houses so that the packer builds around them, never across them.
    lane([[226,-106],[224,-122],[214,-140],[205,-150]],1,"b");
    lane([[205,-150],[200,-170],[197,-182]],1,"b");
    // Solin's houses, then the hillside villages and dry-stone terraces.
    const ruins=[[117,-177,165,-146]];
    const placed=EastSplit.pack({fill,place,tile,clear},[[124,-178,200,-112]],
      (x,y)=>y>-150?"solin":"solinNorth",{avoid:[...ruins,[166,-200,200,-182]],anchor:.26});
    Details.amenities({fill,place,tile},placed.filter(p=>p.type!=="familyHouse"));
    // Villages: Mravince, Kučine under Mosor, and Klis-Varoš below the fortress.
    // Everything between them stays as karst, pine and olive terraces.
    const villages=EastSplit.pack({fill,place,tile,clear},[[212,-158,240,-118],[242,-186,262,-152],[182,-181,206,-166]],
      ()=>"village",{avoid:[[168,-200,198,-183]],anchor:.10});
    for(let row=-208;row<=-112;row+=7) for(let col=150;col<=258;col+=8) {
      const n=noise(col,row,707), px=col+Math.floor(n*3), py=row+Math.floor(noise(row,col,708)*3);
      if(district(px,py)===undefined) continue;
      if(n>.78 && open(px,py,5,1,"g")) place("stoneWall",px,py,5,1,"w",0);
      else if(n>.6 && open(px,py+1,2,2,"g")) place("olive",px,py+1,2,2,"t");
      else if(n>.42 && open(px,py,1,1,"g")) place("pine",px,py,1,1,"t",Math.floor(n*20));
      else if(n>.3 && open(px,py,3,2,"g")) place("karst",px,py,3,2,"c");
    }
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
    return [...placed,...villages];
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

  function draw(mesh,o) {
    const {type,x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2;
    const B=(dx,dy,z,l,s,h,m)=>box(mesh,cx+dx,cy+dy,z,l,s,h,m);
    switch(type) {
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
      case "klisFortress": {
        // The rock: stacked cliff blocks rising to the east.
        // The rock: ledges of grey limestone that rise steeply to the east,
        // broken by scrub. Each ward of the fortress sits on its own ledge.
        const rock=[[0,0,0,w-.2,d-.2,2.2],[-.2,-.2,2.2,w-1.4,d-1.6,1.9],[2.4,-.4,4.1,w-8,d-3.4,1.7]];
        for(const [u,n,z,l,s,h] of rock) B(u,n,z,l,s,h,z>3?cliff:cliffDark);
        for(let i=0;i<14;i++) {
          // Buttresses and fallen blocks on the two faces the camera sees.
          const along=noise(i,1,91), south=i%2===0, h=1.2+noise(i,5,91)*2.6;
          const u=south?(along-.5)*(w-2):w/2-.5-noise(i,2,91)*1.2, n=south?d/2-.5-noise(i,2,91)*1.2:(along-.5)*(d-2);
          B(u,n,.05,.9+noise(i,3,91)*1.4,.8+noise(i,4,91)*1.2,h,i%3?cliffDark:cliff);
          if(i%3===0) B(u,n,h,.7,.6,.3,scrub);
        }
        for(let i=0;i<7;i++) B(-w/2+1.2+i*3.0,d/2-.4,.05,.9,.4,.5+noise(i,6,91)*.6,scrub);
        // Lower ward (west), middle ward with the domed church, upper ward and keep (east).
        const wards=[[-6.6,0,2.2,6.0,d-2.4,1.5],[-.4,-.2,4.1,7.0,d-3.4,1.6],[5.8,-.4,5.8,6.2,d-4.6,1.8]];
        for(const [u,n,z,l,s,h] of wards) {
          B(u,n+s/2-.15,z,l,.3,h,limestone);
          B(u+l/2-.15,n,z,.3,s,h,limestone);
          B(u,n-s/2+.15,z,l,.3,h*.8,weathered);
          B(u-l/2+.15,n,z,.3,s,h*.8,weathered);
          merlons(B,u,n+s/2-.15,z+h,l,true,limestone);
          merlons(B,u+l/2-.15,n,z+h,s,false,limestone);
          B(u,n,z,l-.6,s-.6,.12,mat([196,184,156],"pavers"));
        }
        // Gate tower at the west end of the south wall.
        B(-8.4,d/2-1.4,.05,1.4,1.2,4.6,limestone);
        B(-8.4,d/2-.79,.1,.55,.05,1.0,ink);
        merlons(B,-8.4,d/2-.8,4.65,1.4,true,limestone);
        // A ramp climbs from the gate to the lower ward.
        for(let k=0;k<4;k++) B(-7.0+k*.9,d/2-.9,.05,.9,.7,.5+k*.45,weathered);
        // St Vitus with its dome.
        B(-.8,-.3,4.2,1.8,1.8,1.6,limestone);
        lathe(mesh,cx-.8,cy-.3,5.8,[[0,.85],[.35,.78],[.7,.5],[.9,.12],[.95,.02]],12,mat([170,170,160]));
        B(-.8,.61,4.4,.4,.05,.9,ink);
        // Keep with a flag.
        B(7.6,-.6,5.8,1.8,1.8,4.2,limestone);
        merlons(B,7.6,.3,10.0,1.8,true,limestone);
        merlons(B,8.5,-.6,10.0,1.8,false,limestone);
        B(7.6,.31,7.1,.25,.05,.5,ink); B(8.51,-.6,8.1,.05,.25,.5,ink);
        B(7.2,-1.0,10.0,.05,.05,1.6,steel);
        for(const [k,m] of [[0,red],[1,white],[2,seat]]) B(7.55,-1.0,11.25-k*.2,.7,.04,.2,m);
        // Barracks roofs in the lower ward.
        B(-6.6,-1.2,3.7,3.0,1.4,1.0,weathered);
        gable(mesh,cx-6.6,cy-1.2,4.7,3.2,1.6,.5,tiles,weathered);
        return true;
      }
      default: return false;
    }
  }
  const types=["bridgeRail","footbridge","gospaOtok","vranjicChurch","stoneMill","salonaWall","salonaTower",
    "portaCaesarea","basilicaRuin","tusculum","cementWorks","cementBench","smallStadium","springHouse","aqueduct","klisFortress"];
  return {sites,streets,terrain,build,draw,district,types,jadro,jure};
})();
