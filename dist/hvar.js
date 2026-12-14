"use strict";

// The island of Hvar: a long limestone ridge south of the Split channel.
//
// West to east, on the sea side that faces Split: Hvar Town (Pjaca, cathedral,
// Arsenal, Fortica, the Franciscan monastery), the head of Stari Grad bay with
// Tvrdalj and the windmill, the Greek plain, Vrboska, Jelsa and Sućuraj with its
// lighthouse. Sveti Nikola rises in the middle. The Pakleni islands lie off the
// south coast and Vis stands far out to sea.
//
// `isLand` is a pure function of the tile, so ports can be computed when the file
// loads. `stamp` paints the tiles and places the objects; `draw` models the types.
const Hvar=(()=>{
  // The island is authored with its harbour at y 105 and moved this far south when it is stamped.
  // Everything this module exports is already in map coordinates.
  const DY=80;
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const limestone=mat([214,198,166],"ashlar"), pale=mat([232,224,201],"ashlar"), warm=mat([201,178,138],"ashlar");
  const stone=mat([176,168,146],"stone"), cliff=mat([164,150,120],"earth");
  const dark=mat([44,54,62]), glassM=mat([62,92,108]), wood=mat([122,86,56]), iron=mat([62,70,72]);
  const roofA=mat([196,104,72],"pantile"), roofB=mat([178,92,66],"pantile"), roofG=mat([150,96,80],"pantile");
  const shutter=mat([78,116,92]), shutterB=mat([80,118,134]), white=mat([240,237,226],"stucco");
  const cream=mat([236,220,184],"stucco"), ochre=mat([226,190,128],"stucco"), rose=mat([226,176,146],"stucco");
  const blue=mat([60,112,170]), red=mat([200,48,52]), gold=mat([232,184,70]), awnRed=mat([196,70,56]), awnBlue=mat([60,106,150]);
  const grassM=mat([116,142,88],"grass"), maquis=mat([92,122,78],"grass"), scrub=mat([138,150,100],"grass");
  const pineM=mat([64,108,74]), cypressM=mat([44,84,62]), oliveM=mat([112,136,100]), trunk=mat([100,78,56]);
  const waterM=mat([70,158,170],"water"), plum=mat([150,118,176]), vineM=mat([104,146,70]), soil=mat([176,140,104],"earth");
  const both=(m,pts,material)=>{ surface(m,pts,material); surface(m,[...pts].reverse(),material); };

  // ---- Coast -------------------------------------------------------------
  const northCoast=[[-82,129],[-76,120],[-66,111],[-54,106],[-46,105],[-26,105],[-14,106.5],[-2,109.5],[10,114.5],
    [24,121.5],[38,127],[52,132],[66,137],[80,140],[96,142],[110,145],[120,150],[126,157]];
  const southCoast=[[126,162],[118,170],[100,177],[80,181],[60,178],[40,172],[20,162],[0,153],[-20,149],[-40,147],
    [-58,144],[-72,139],[-80,134]];
  const outline=[...northCoast,...southCoast];
  function inside(px,py) {
    let c=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++) {
      const [xi,yi]=outline[i],[xj,yj]=outline[j];
      if((yi>py)!==(yj>py) && px<(xj-xi)*(py-yi)/(yj-yi)+xi) c=!c;
    }
    return c;
  }
  const along=(line,x)=>{
    for(let i=1;i<line.length;i++) {
      const [a,b]=line[i-1],[c,d]=line[i];
      if(x>=Math.min(a,c) && x<=Math.max(a,c) && a!==c) return b+(d-b)*(x-a)/(c-a);
    }
    return null;
  };
  // Gentle wobble on the coast, flat in front of every quay.
  const calm=[[-60,5],[28,46],[58,84],[84,110],[108,126]];
  const wobble=(x,y)=>{
    if(calm.some(([a,b])=>x>=a-3 && x<=b+3)) return 0;
    return 1.1*Math.sin(x*.21+y*.11)+.9*Math.sin(x*.067)+(noise(Math.floor(x/2),Math.floor(y/3),5)-.5)*1.2;
  };
  // Stari Grad bay and Vrboska's canal are cut out of the north shore.
  const bay={x:34,top:118,bottom:141};
  const bayHalf=y=>y<132?4.6:y<136?4.2:3.1;
  const canal={x:70.5,top:136,bottom:150};
  const inBay=(x,y)=>y>=bay.top && y<=bay.bottom && Math.abs(x+.5-bay.x)<=bayHalf(y);
  const inCanal=(x,y)=>y>=canal.top && y<=canal.bottom && Math.abs(x+.5-canal.x)<=1.6;
  function isLand(x,y) {
    if(inBay(x,y) || inCanal(x,y)) return false;
    return inside(x+.5,y+.5+wobble(x,y));
  }
  function firstLand(x) {
    for(let y=95;y<200;y++) if(isLand(x,y)) return y;
    return null;
  }
  const contains=p=>{
    const n=along(northCoast,p.x), s=along(southCoast.slice().reverse(),p.x);
    return n!==null && s!==null && p.y>=n-4 && p.y<=s+4;
  };

  // ---- Ports ---------------------------------------------------------------
  const tops={vrboska:firstLand(66),jelsa:firstLand(92),sucuraj:firstLand(112)};
  const ports=[
    {name:"Stari Grad",land:{x:39.5,y:129.5},water:{x:35.5,y:129.5}},
    {name:"Vrboska",land:{x:66.5,y:tops.vrboska+.5},water:{x:66.5,y:tops.vrboska-2.5}},
    {name:"Jelsa",land:{x:92.5,y:tops.jelsa+.5},water:{x:92.5,y:tops.jelsa-2.5}},
    {name:"Sućuraj",land:{x:112.5,y:tops.sucuraj+.5},water:{x:112.5,y:tops.sucuraj-2.5}},
    {name:"Palmižana",land:{x:-20.5,y:165.5},water:{x:-20.5,y:162.5}}
  ];
  // The Pakleni islet with a walkable landing; the others are scenery.
  const klement={x:-20,y:174,rx:16,ry:6};
  // Landmarks are chart markers (`scoutOnly`); the five ports above are the way to travel.
  const marker=site=>({scoutOnly:true,...site});
  const sites=[
    marker({name:"Hvar Town",title:"Hvar Town · Pjaca",approach:[-34,118],bounds:[-50,105,-12,128],mapOverview:true}),
    marker({name:"Fortica",title:"Fortica · Španjola fortress",approach:[-51,128],bounds:[-72,108,-50,134]}),
    marker({name:"Franciscan monastery",approach:[-2,112],bounds:[-12,107,4,124]}),
    marker({name:"Stari Grad · Tvrdalj",approach:[40,135],bounds:[12,116,60,146],mapOverview:true}),
    marker({name:"Stari Grad Plain",title:"Stari Grad Plain · Greek fields",approach:[51,146],bounds:[44,146,64,174]}),
    marker({name:"Vrboska · St Mary",approach:[64,143],bounds:[62,134,86,160]}),
    marker({name:"Jelsa · Perivoj",title:"Jelsa · Pjaca and park",approach:[94,148],bounds:[86,140,108,170],mapOverview:true}),
    marker({name:"Sućuraj · lighthouse",approach:[112,158],bounds:[108,146,128,176]}),
    marker({name:"Sveti Nikola",title:"Sveti Nikola · 628 m",approach:[28,152],bounds:[20,148,44,172]}),
    marker({name:"Velo Grablje",title:"Velo Grablje · lavender village",approach:[-6,138],bounds:[-12,134,8,148]})
  ];

  // ---- Stamp ---------------------------------------------------------------
  const missed=[];
  // Hvar proper, or the Palmižana landing: tiles the seal pass may close.
  const Hvar_region=(x,y)=>contains({x:x+.5,y:y+.5}) || (x>-40 && x<-2 && y>160 && y<190);
  function stamp({fill:fill0,place:place0,tile:tile0}) {
    const fill=(x,y,w,d,c)=>fill0(x,y+DY,w,d,c), place=(t,x,y,w,d,c,v)=>place0(t,x,y+DY,w,d,c,v), tile=(x,y)=>tile0(x,y+DY);
    const at=(x,y)=>tile(x,y), TOWN="gqebaspk";
    const free=(x,y,w,d,codes="g")=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!codes.includes(at(i,j)||" ")) return false;
      return true;
    };
    // Trees keep a tile of clear ground from every wall so their crowns never poke into a house.
    const crowded=(x,y,w,d)=>{
      for(let j=y-1;j<y+d+1;j++) for(let i=x-1;i<x+w+1;i++) if("hwm".includes(at(i,j)||" ")) return true;
      return false;
    };
    const put=(type,x,y,w,d,code,v=0,codes="g")=>{
      if(["pine","olive","palm"].includes(type) && crowded(x,y,w,d)) return false;
      if(free(x,y,w,d,codes)) { place(type,x,y,w,d,code,v); return true; }
      if(codes===TOWN) missed.push(type+" "+x+","+y);
      return false;
    };
    const paint=(x,y,w,d,code,over="gebas")=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(over.includes(at(i,j)||" ")) fill(i,j,1,1,code);
    };
    const path=(points,size,code,over="gebas")=>{
      for(let k=1;k<points.length;k++) {
        const [a,b]=points[k-1],[c,d]=points[k], n=Math.ceil(Math.hypot(c-a,d-b));
        for(let i=0;i<=n;i++) paint(Math.round(a+(c-a)*i/n-size/2+.5),Math.round(b+(d-b)*i/n-size/2+.5),size,size,code,over);
      }
    };
    const quay=(x0,x1,thick=2)=>{
      for(let x=x0;x<=x1;x++) { const y=firstLand(x); if(y!==null) paint(x,y,1,thick,"k","gebas"); }
    };
    const scatter=(type,x0,y0,x1,y1,step,seed,size=1,code="t",chance=.55)=>{
      for(let y=y0;y<y1;y+=step) for(let x=x0;x<x1;x+=step) {
        const n=noise(x,y,seed);
        if(n>chance) put(type,x+Math.floor(noise(y,x,seed+3)*step*.6),y+Math.floor(noise(x,y,seed+7)*step*.6),size,size,code,Math.floor(n*997));
      }
    };

    // The land itself: grass, with a pebble rim where the sea touches it.
    for(let y=98;y<=190;y++) for(let x=-86;x<=130;x++) {
      if(!isLand(x,y)) continue;
      fill(x,y,1,1,"g");
    }
    for(let y=98;y<=190;y++) for(let x=-86;x<=130;x++) {
      if(at(x,y)!=="g") continue;
      const wet=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>at(x+dx,y+dy)==="~");
      if(wet) fill(x,y,1,1,noise(x,y,41)>.62?"a":"e");
    }

    // Hvar Town --------------------------------------------------------------
    // The quay at y 105 is the cruise berth. Everything inland of it is the town.
    paint(-60,105,60,2,"q","gebas"); // Riva along the sea
    fill(-42,105,15,6,"q");
    // St Stephen's Square: a paved room with the sea on one side, the loggia and
    // Arsenal at the harbour end and the cathedral at the far end.
    fill(-44,111,23,12,"q");
    for(let x=-44;x<=-22;x++) { paint(x,122,1,1,"p","q"); }          // border band
    for(let y=111;y<=122;y++) { paint(-44,y,1,1,"p","q"); }
    for(const y of [114,119]) for(let x=-43;x<=-23;x++) paint(x,y,1,1,"p","q");   // stripes of darker stone
    for(let y=-1;y<=1;y++) for(let x=-2;x<=2;x++) if(Math.hypot(x,y)<2.4) paint(-33+x,117+y,1,1,"p","q");  // ring round the well
    // Streets leave the square at its corners.
    path([[-47,123],[-47,140],[-40,146]],2,"s");
    path([[-28,124],[-28,140],[-20,146]],2,"s");
    path([[-45,117],[-58,117]],2,"s");
    path([[-52,112],[-52,132],[-47,140]],2,"s");
    path([[-23,123],[-6,126],[-2,126]],2,"s");
    put("hvarClockTower",-46,110,2,2,"c",0,TOWN);
    put("loggia",-42,111,7,2,"h",0,TOWN);
    put("hvarArsenal",-30,108,6,2,"h",0,TOWN);
    put("fountain",-34,116,2,2,"c",0,TOWN);
    put("hvarCathedral",-38,123,9,7,"c",0,TOWN);
    // A continuous frontage of old-town houses on the three sides that are not the sea.
    for(const [x,y,w,d,v] of [[-49,113,4,3,4],[-49,116,4,3,9],[-49,119,4,3,2],[-46,123,3,3,7],[-42,123,3,3,5],
        [-29,123,3,3,3],[-26,123,4,3,8]]) put("house",x,y,w,d,"h",v,TOWN);
    put("hvarHotel",-54,107,8,5,"h",0,TOWN);   // Hotel Palace beside the loggia
    put("hvarHotel",-22,107,8,5,"h",1,TOWN);   // Hotel Adriana on the Riva
    put("hvarHotel",-13,109,7,4,"h",2,TOWN);   // Riva Marina
    put("hvarCloister",-9,114,12,9,"h",0,TOWN);// Franciscan monastery
    put("hvarCloister",-22,113,9,7,"h",1,TOWN);// Benedictine convent
    // Furniture: cafés under umbrellas by the loggia, stalls on the shady side, benches and lamps.
    put("cafe",-41,114,3,2,"m",0,TOWN); put("cafe",-28,112,3,2,"m",1,TOWN); put("cafe",-26,115,3,2,"m",2,TOWN);
    put("stall",-30,120,3,2,"m",0,TOWN); put("stall",-26,120,3,2,"m",1,TOWN);
    put("flowerStand",-38,120,1,1,"m",0,TOWN);
    for(const [x,y] of [[-43,116],[-43,120],[-37,117],[-31,117]]) put("bench",x,y,2,1,"m",0,TOWN);
    for(const [x,y] of [[-43,112],[-43,122],[-23,122],[-33,113],[-37,113],[-33,121],[-27,118]]) put("lanternPost",x,y,1,1,"m",0,TOWN);
    for(const [x,y] of [[-43,118],[-24,117],[-36,121],[-32,121]]) put("stonePlanter",x,y,1,1,"m",0,TOWN);
    for(const [x,y] of [[-43,114],[-24,119],[-24,113]]) put("palm",x,y,1,1,"t",0,TOWN);
    for(const x of [-39,-37,-35]) put("hvarFlagpole",x,109,1,1,"m",0,TOWN);
    for(const x of [-41,-29,-16,-8]) put("bollard",x,105,1,1,"m",0,TOWN);
    for(const x of [-39,-24,-21]) put("palm",x,107,1,1,"t",0,"qg");
    place("hvarHill",-72,112,22,22,null,136); // Fortica
    ellipseHill(-72,112,22,22);
    village(-66,109,-53,132,9,3); village(-22,127,-2,146,12,5); village(-46,142,-30,148,5,7);
    // Pine woods, olives and lavender on the slopes above the town.
    scatter("pine",-70,128,-12,146,4,11,2); scatter("olive",-30,133,-10,147,5,17,2);
    for(const [x,y] of [[-6,128],[-2,130],[0,134],[-8,131]]) put("lavender",x,y,4,2,"t",0);
    // Houses scattered the way a hillside town really grows: each stands where it
    // fits, with its own doorstep lane running down to the middle of the village.
    // Now and then something unusual turns up: a palazzo, a well.
    function village(x0,y0,x1,y1,n,seed,extras=true) {
      const cx=Math.round((x0+x1)/2), cy=Math.round((y0+y1)/2);
      let placed=0;
      for(let k=0;k<n*10 && placed<n;k++) {
        const u=noise(k,seed,11)/1, v=noise(k,seed,13), r=noise(k,seed,23);
        let type="house", ww=2+Math.floor(noise(k,seed,17)*3), dd=2+Math.floor(noise(k,seed,19)*2);
        if(extras && r>.94) { type="hvarVilla"; ww=5; dd=4; }
        else if(extras && r>.9) { type="hvarWell"; ww=2; dd=2; }
        else if(extras && r>.86) { type="hvarShrine"; ww=1; dd=1; }
        const x=Math.round(x0+u*(x1-x0-ww)), y=Math.round(y0+v*(y1-y0-dd));
        if(!free(x-1,y-1,ww+2,dd+2)) continue;
        const vr=Math.floor(noise(k,seed,29)*997);
        place(type,x,y,ww,dd,type==="house"||type==="hvarVilla"?"h":"c",vr);
        path([[x+(ww>>1),y+dd],[x+(ww>>1),cy],[cx,cy]],1,"s");
        placed++;
      }
    }
    // A building that wants the shore: boathouses and beach bars.
    function coastal(type,w,d,xa,xb,seed,v=0) {
      for(let x=xa;x<xb;x++) {
        const y0=firstLand(x); if(y0===null) continue;
        for(let y=y0+1;y<=y0+3;y++) if(free(x-1,y-1,w+2,d+2) && put(type,x,y,w,d,"h",v+seed)) return true;
      }
      return false;
    }
    function ellipseHill(x,y,w,d) {
      const cx=x+w/2,cy=y+d/2;
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++)
        if(Math.hypot((i+.5-cx)/(w/2),(j+.5-cy)/(d/2))<.94 && "gea".includes(at(i,j)||" ")) fill(i,j,1,1,"c");
    }

    // Hills and Sveti Nikola, either side of the walkers' corridor.
    const corridor=[[-30,132],[0,140],[26,147],[56,155],[80,160],[104,162]];
    const zones=[[-72,104,4,134],[6,114,62,146],[44,146,64,176],[62,134,88,160],[86,140,110,164],[106,144,130,168],[-12,100,20,134]];
    const band=x=>{ const n=along(northCoast,x), s=along(southCoast.slice().reverse(),x); return n===null||s===null?null:[n,s]; };
    function hillFree(x,y,w,d) {
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) {
        if(Math.hypot((i+.5-x-w/2)/(w/2),(j+.5-y-d/2)/(d/2))>1) continue;
        if(!"gea".includes(at(i,j)||" ")) return false;
      }
      return true;
    }
    let hillNo=0;
    for(const side of [-1,1]) for(let x=-40;x<126;x+=9+Math.floor(noise(x,side+7,3)*5)) {
      const b=band(x), c=along(corridor,x);
      if(!b || c===null) continue;
      const top=side<0?b[0]+2.5:c+3.5, bottom=side<0?c-2.5:b[1]-2.5;
      if(bottom-top<5) continue;
      const w=10+Math.floor(noise(x,3,9+side)*9), d=Math.min(Math.floor(bottom-top),7+Math.floor(noise(x,4,9+side)*5));
      const hx=Math.round(x-w/2), hy=Math.round(top+(bottom-top-d)*noise(x,6,side+11));
      if(zones.some(([za,zc,ze,zf])=>hx+w>za && hx<ze && hy+d>zc && hy<zf)) continue;
      if(!hillFree(hx,hy,w,d)) continue;
      const summit=side>0 && Math.abs(x-30)<9;
      const tall=Math.max(.5,1-Math.abs(x-30)/150);
      const h=summit?90:Math.round((28+noise(x,5,9+side)*34)*tall+8);
      place("hvarHill",hx,hy,w,d,null,(summit?200:0)+Math.min(h,99));
      ellipseHill(hx,hy,w,d); hillNo++;
    }
    path(corridor,2,"b");
    path([[30,148],[30,160]],2,"b");
    // Stari Grad: the head of a long bay; Tvrdalj, the windmill, the Dominican belfry ---
    paint(39,118,3,24,"k","gebas"); paint(26,120,3,20,"k","gebas");
    path([[42,130],[42,146],[48,150]],2,"s");
    put("tvrdalj",43,133,12,8,"h",0,TOWN);
    put("hvarFortChurch",45,142,6,5,"h",0,TOWN);              // Dominican monastery belfry
    put("windmill",22,128,3,3,"c",0,TOWN);
    put("hvarFortChurch",16,122,6,5,"h",1,TOWN);               // St Stephen
    village(42,134,62,146,12,2); village(8,119,25,138,12,4);
    coastal("hvarBoathouse",4,3,28,38,1);
    scatter("palm",40,118,60,124,3,21,1,"t",.5);

    // Stari Grad Plain: Greek fields laid out in a grid of stone walls ----------
    for(let gx=45;gx<63;gx+=9) for(let gy=146;gy<178;gy+=8) {
      const n=noise(gx,gy,13);
      paint(gx,gy,1,8,"b","gea"); paint(gx,gy,9,1,"b","gea");
      const kind=n<.3?"hvarVines":n<.55?"lavender":n<.8?"olive":"hvarVines";
      if(kind==="olive") scatter("olive",gx+1,gy+1,gx+8,gy+7,3,gx+gy,2,"t",.35);
      else if(kind==="lavender") { for(let j=0;j<3;j++) for(let i=0;i<2;i++) put("lavender",gx+1+i*4,gy+1+j*2+1,4,2,"t",0); }
      else put("hvarVines",gx+1,gy+1,7,6,"t",Math.floor(n*997));
      if(n>.7) put("kazun",gx+2,gy+2,2,2,"c",0);
    }

    // Vrboska: a canal through the middle of the town --------------------------
    fill(69,141,3,2,"j");
    quay(62,84);
    put("hvarFortChurch",73,140,6,5,"h",0,TOWN);              // fortified church of St Mary
    put("hvarFortChurch",63,144,6,5,"h",1,TOWN);
    village(62,141,68,158,7,6); village(73,146,86,158,10,9);

    // Jelsa --------------------------------------------------------------------
    quay(86,107);
    fill(90,144,10,6,"q");
    put("fountain",94,146,2,2,"c",0,TOWN);
    put("hvarFortChurch",101,143,6,5,"h",1,TOWN);               // St Fabian and Sebastian
    village(86,150,108,162,15,8);
    scatter("palm",86,143,100,153,3,31,1,"t",.5);               // Perivoj park
    coastal("hvarBeachBar",4,3,104,120,3,5);

    // Sućuraj ------------------------------------------------------------------
    quay(108,125);
    put("hvarLighthouse",120,153,3,3,"c",0,TOWN);
    put("hvarFortChurch",110,148,6,5,"h",2,TOWN);
    village(108,156,124,166,9,12);

    // Hill villages: Brusje, Dol, Velo Grablje with its lavender distillery ----
    village(8,134,24,146,6,1);
    put("hvarDistillery",-8,134,6,4,"h",0,TOWN); village(-16,136,2,148,7,3);
    put("hvarBoathouse",-66,130,4,3,"h",1,"ge"); put("hvarBoathouse",-26,143,4,3,"h",0,"ge");
    path([[-10,134],[-8,148]],2,"b");

    // Pines, olives and the lavender terraces above Velo Grablje.
    scatter("pine",-70,106,130,186,6,71,2,"t",.6);
    scatter("olive",-60,110,130,186,7,73,2,"t",.66);
    for(let y=140;y<150;y+=3) for(let x=-24;x<34;x+=5) put("lavender",x,y,4,2,"t",0);
    // Hills inland of the towns on the sea side: the big green backdrop.
    // Pakleni islands ----------------------------------------------------------
    fill(-21,165,2,6,"j");
    put("house",-24,170,4,3,"h",6,TOWN); put("house",-18,171,5,3,"h",3,TOWN);
    for(const [x,y] of [[-14,170],[-10,173],[-30,174],[-6,176]]) put("pine",x,y,2,2,"t",1);
    for(const [x,y] of [[-18,176],[-28,177]]) put("lavender",x,y,4,2,"t",0);
    put("palm",-16,168,1,1,"t"); put("palm",-26,168,1,1,"t");
    for(const [cx,cy,rx,ry,kind] of [[-52,170,9,5,0],[8,182,7,4,0],[-76,204,28,7,1],[-42,188,5,3,0],[-8,194,4,3,0],[30,190,5,3,0],
        [58,196,6,3,0],[-100,260,0,0,2]]) {
      if(!rx) continue;
      for(let y=cy-ry-1;y<=cy+ry+1;y++) for(let x=cx-rx-1;x<=cx+rx+1;x++) {
        const a=Math.atan2((y-cy)/ry,(x-cx)/rx);
        const coast=1+.12*Math.sin(3*a+cx)+.08*Math.cos(5*a);
        if(Math.hypot((x-cx)/rx,(y-cy)/ry)<coast) fill(x,y,1,1,"i");
      }
      place("hvarHill",cx-rx,cy-ry,rx*2,ry*2,null,(kind?30:14)+(Math.abs(cx)%7));
      for(let k=0;k<Math.max(2,rx/2);k++) {
        const px=Math.round(cx-rx*.6+k*rx*1.2/Math.max(2,rx/2)), py=Math.round(cy+(noise(k,cx,3)-.5)*ry);
        if(at(px,py)==="i") place("pine",px,py,1,1,null,k);
      }
    }
    // Anything walkable that the landings cannot reach becomes closed grass.
    {
      const walk="pskqjgaborvex", seen=new Set(), queue=[[-35,105],[-21,165]];
      const key=(x,y)=>y*1000+x+500;
      for(const [x,y] of queue) seen.add(key(x,y));
      for(let i=0;i<queue.length;i++) {
        const [x,y]=queue[i];
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx=x+dx, ny=y+dy;
          if(seen.has(key(nx,ny)) || !walk.includes(at(nx,ny)||" ")) continue;
          seen.add(key(nx,ny)); queue.push([nx,ny]);
        }
      }
      for(let y=98;y<=190;y++) for(let x=-90;x<=140;x++)
        if(walk.includes(at(x,y)||" ") && !seen.has(key(x,y)) && Hvar_region(x,y)) fill(x,y,1,1,"i");
    }
    // Vis, far out to sea, drawn as a single big hill.
    for(let y=252;y<=272;y++) for(let x=-130;x<=-76;x++) {
      if(x<-96) continue;
      const r=Math.hypot((x+104)/28,(y-262)/9);
      if(r<1+.08*Math.sin(x*.5)) fill(x,y,1,1,"i");
    }
    place("hvarHill",-96,254,32,18,null,100*2+60);
  }

  // ---- Drawing --------------------------------------------------------------
  const types=["hvarHill","hvarClockTower","hvarCathedral","hvarCloister","hvarHotel","tvrdalj","hvarFortChurch",
    "windmill","hvarLighthouse","hvarVines","kazun","hvarVilla","hvarWell","hvarShrine","hvarBoathouse","hvarBeachBar","hvarDistillery","hvarFlagpole"];

  function hillMesh(mesh,x,y,w,d,v) {
    const cx=x+w/2, cy=y+d/2, crown=Math.floor(v/100), H=(v%100)/10;
    const plateau=crown===1?.42:crown===2?.05:0;
    const N=20, rings=[1,.9,.78,.65,.52,.4,.28,.15,.04];
    const prof=r=>{ const t=Math.max(0,(r-plateau)/(1-plateau)); return H*Math.pow(Math.max(0,1-t*t),1.1); };
    const rho=i=>1+.1*Math.sin(i*1.7+w)+.07*Math.cos(i*3.1+d)+(noise(i,w,d)-.5)*.1;
    const p=(i,k)=>{
      const a=i*2*Math.PI/N, r=rings[k], rr=rho(i%N);
      const z=k===0?.05:Math.max(.05,prof(r)+(k>0?(noise(i,k,w*3+d)-.5)*.16*H/3:0));
      return [cx+Math.cos(a)*w/2*r*rr,cy+Math.sin(a)*d/2*r*rr,z];
    };
    for(let k=0;k<rings.length-1;k++) for(let i=0;i<N;i++) {
      const q=[p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1)];
      const zz=(q[2][2]+q[3][2])/2/Math.max(H,1);
      const rock=(zz>.72 && !plateau && !crown) || (noise(i,k,v)>.8 && zz>.3 && zz<.9);
      both(mesh,q,rock?cliff:(noise(i*2,k,v)>.55?maquis:grassM));
    }
    const top=[cx,cy,H], last=rings.length-1;
    for(let i=0;i<N;i++) both(mesh,[p(i,last),p(i+1,last),top,top],crown?grassM:scrub);
    // Trees on the slopes.
    if(H>1.2) for(let i=0;i<N;i+=2) {
      const a=p(i,2),n=noise(i,w,d);
      if(n>.35) {
        lathe(mesh,a[0],a[1],a[2],[[0,.12],[.7,.08]],5,trunk);
        lathe(mesh,a[0],a[1],a[2]+.5,[[0,.55],[.5,.42],[1.3,.05]],7,n>.6?pineM:oliveM);
      }
    }
    const crownAt=top;
    if(crown===1) fortica(mesh,cx,cy,H,w,d);
    if(crown===2) summit(mesh,cx,cy,H);
  }
  function summit(mesh,cx,cy,H) {
    box(mesh,cx,cy,H,.9,.7,.5,limestone);
    const a=[cx-.5,cy-.4,H+.5],b=[cx+.5,cy-.4,H+.5],c=[cx+.5,cy+.4,H+.5],e=[cx-.5,cy+.4,H+.5];
    const l=[cx,cy-.4,H+.95],r=[cx,cy+.4,H+.95];
    both(mesh,[a,e,r,l],roofA); both(mesh,[b,c,r,l],roofA);
    box(mesh,cx+.9,cy+.6,H,.09,.09,1.7,iron); box(mesh,cx+.9,cy+.6,H+1.25,.55,.09,.09,iron);
    box(mesh,cx-1.0,cy-.3,H,.09,.09,2.4,iron);
    for(const z of [1.3,1.9]) box(mesh,cx-1.0,cy-.3,H+z,.6,.06,.06,red);
  }
  function fortica(mesh,cx,cy,H,w,d) {
    const fw=Math.min(w*.46,8.4), fd=Math.min(d*.42,6.4), t=.4, wallH=1.25;
    const B=(u,n,z,l,s,h,m)=>box(mesh,cx+u,cy+n,H+z,l,s,h,m);
    B(0,fd/2,0,fw,t,wallH,limestone); B(0,-fd/2,0,fw,t,wallH,limestone);
    B(fw/2,0,0,t,fd,wallH,limestone); B(-fw/2,0,0,t,fd,wallH,limestone);
    for(let i=0;i<fw/.7;i++) {
      B(-fw/2+.35+i*.7,fd/2,wallH,.38,.4,.3,pale); B(-fw/2+.35+i*.7,-fd/2,wallH,.38,.4,.3,pale);
    }
    for(let i=0;i<fd/.7;i++) {
      B(fw/2,-fd/2+.35+i*.7,wallH,.4,.38,.3,pale); B(-fw/2,-fd/2+.35+i*.7,wallH,.4,.38,.3,pale);
    }
    for(const sx of [-1,1]) for(const sy of [-1,1]) {
      lathe(mesh,cx+sx*fw/2,cy+sy*fd/2,H,[[0,1.05],[wallH+.6,.9],[wallH+.75,1.0],[wallH+.95,1.0]],8,limestone,.4);
      lathe(mesh,cx+sx*fw/2,cy+sy*fd/2,H+wallH+.95,[[0,.95],[.2,.85]],8,warm);
    }
    B(0,fd/2+.02,0,1.1,.12,.95,dark);                              // gate
    B(0,-fd*.12,0,fw*.62,fd*.36,1.25,cream);                          // barracks
    const z=H+1.25, a=[cx-fw*.33,cy-fd*.30,z],b=[cx+fw*.33,cy-fd*.30,z],c=[cx+fw*.33,cy+fd*.06,z],e=[cx-fw*.33,cy+fd*.06,z];
    const l=[cx-fw*.33,cy-fd*.12,z+.7],r=[cx+fw*.33,cy-fd*.12,z+.7];
    both(mesh,[a,b,r,l],roofA); both(mesh,[c,e,l,r],roofA);
    for(let i=0;i<5;i++) B(-fw*.25+i*fw*.125,fd*.07,.45,.2,.05,.5,dark);
    B(fw*.18,fd*.28,0,.09,.09,3.4,iron);
    const f=H+3.3, px=cx+fw*.18, py=cy+fd*.28;
    for(const [k,m] of [[0,red],[.17,white],[.34,blue]]) both(mesh,[[px,py,f-k],[px+1.0,py+.0,f-k-.04],[px+1.0,py,f-k-.17],[px,py,f-k-.17]],m);
  }

  function windows(m,cx,cy,w,d,z0,floors,fh,cols,shut,flo=0) {
    for(let f=0;f<floors;f++) for(let i=0;i<cols;i++) {
      const u=(i+.5)/cols*w-w/2, z=z0+f*fh;
      box(m,cx+u,cy+d/2+.02,z,.34,.05,.58,dark);
      box(m,cx+u-.26,cy+d/2+.04,z,.14,.05,.58,shut); box(m,cx+u+.26,cy+d/2+.04,z,.14,.05,.58,shut);
      box(m,cx+u,cy+d/2+.04,z-.07,.5,.08,.06,pale);
    }
    const rows=Math.max(2,Math.round(d/1.3));
    for(let f=0;f<floors;f++) for(let i=0;i<rows;i++) {
      const u=(i+.5)/rows*d-d/2, z=z0+f*fh;
      box(m,cx+w/2+.02,cy+u,z,.05,.34,.58,dark);
    }
  }
  function gable(m,cx,cy,z,w,d,h,material,alongX,wall) {
    const rx=w/2+.18, ry=d/2+.18;
    if(alongX) {
      const a=[cx-rx,cy-ry,z],b=[cx+rx,cy-ry,z],c=[cx+rx,cy+ry,z],e=[cx-rx,cy+ry,z],l=[cx-rx,cy,z+h],r=[cx+rx,cy,z+h];
      both(m,[a,b,r,l],material); both(m,[c,e,l,r],material);
      both(m,[e,a,l,l],wall); both(m,[b,c,r,r],wall);
    } else {
      const a=[cx-rx,cy-ry,z],b=[cx+rx,cy-ry,z],c=[cx+rx,cy+ry,z],e=[cx-rx,cy+ry,z],l=[cx,cy-ry,z+h],r=[cx,cy+ry,z+h];
      both(m,[a,e,r,l],material); both(m,[b,c,r,l],material);
      both(m,[e,c,r,r],wall); both(m,[a,b,l,l],wall);
    }
  }
  function pyramid(m,cx,cy,z,w,d,h,material) {
    const t=[cx,cy,z+h],a=[cx-w/2,cy-d/2,z],b=[cx+w/2,cy-d/2,z],c=[cx+w/2,cy+d/2,z],e=[cx-w/2,cy+d/2,z];
    both(m,[a,b,t,t],material); both(m,[b,c,t,t],material); both(m,[c,e,t,t],material); both(m,[e,a,t,t],material);
  }
  function campanile(m,cx,cy,z,s,h,cap=roofG) {
    const B=(dz,l,hh,mt)=>box(m,cx,cy,z+dz,l,l,hh,mt);
    B(0,s,h*.52,limestone); B(h*.52,s+.12,.1,pale);
    B(h*.62,s,h*.1,limestone); B(h*.72,s+.12,.09,pale);
    for(const [dx,dy,w2,d2] of [[0,s/2,.34,.06],[s/2,0,.06,.34]]) {
      for(const k of [-.28,.28]) {
        box(m,cx+dx+(dy?k*s:0)*(dy?1:0),cy+dy+(dx?k*s:0),z+h*.8,w2,d2,h*.18,dark);
      }
    }
    // Belfry: open arches on each face between slender corner piers.
    const bz=z+h*.76;
    for(const sx of [-1,1]) for(const sy of [-1,1]) box(m,cx+sx*(s/2-.1),cy+sy*(s/2-.1),bz,.2,.2,h*.22,limestone);
    for(const [dx,dy,l,e] of [[0,s/2-.02,s*.5,.1],[s/2-.02,0,.1,s*.5]]) box(m,cx+dx,cy+dy,bz+.05,l,e,h*.17,dark);
    box(m,cx,cy,bz+h*.22,s+.18,s+.18,.1,pale);
    pyramid(m,cx,cy,bz+h*.22+.1,s+.2,s+.2,s*1.1,cap);
    box(m,cx,cy,bz+h*.22+.1+s*1.1,.06,.06,.45,iron); box(m,cx,cy,bz+h*.22+.1+s*1.1+.28,.28,.06,.06,iron);
  }

  function draw(mesh,o) {
    const {type,x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2;
    switch(type) {
      case "hvarHill": hillMesh(mesh,x,y,w,d,v); return true;
      case "hvarClockTower": {
        const B=(z,l,h,m)=>box(mesh,cx,cy,z,l,l,h,m);
        B(.05,1.7,3.4,limestone); B(3.4,1.9,.14,pale); B(3.54,1.5,1.1,limestone);
        for(const [dx,dy,wd,dp] of [[0,.77,.8,.05],[.77,0,.05,.8]]) {
          box(mesh,cx+dx,cy+dy,3.72,wd,dp,.8,white); box(mesh,cx+dx,cy+dy+(dy?.02:0),4.0,dy?.06:.5,dy?.5:.06,.06,dark);
          box(mesh,cx+dx+(dx?.02:0),cy+dy,4.02,dx?.5:.06,dx?.06:.5,.06,dark);
        }
        for(const dz of [.9,1.8,2.7]) box(mesh,cx,cy+.86,dz,.2,.06,.6,dark);
        B(4.64,1.7,.1,pale);
        pyramid(mesh,cx,cy,4.74,1.85,1.85,1.3,roofB);
        box(mesh,cx,cy,6.0,.05,.05,.4,iron);
        return true;
      }
      case "hvarCathedral": {
        // St Stephen: a broad stone facade with a Renaissance campanile at its side.
        const nw=w-2.9, nd=d-.5, nx=x+.3+nw/2, ny=y+.25+nd/2, wallH=3.1;
        box(mesh,nx,ny,.05,nw,nd,wallH,pale);
        box(mesh,nx,ny,.05,nw+.2,nd+.2,.35,limestone);
        gable(mesh,nx,ny,wallH+.05,nw,nd,nw*.33,roofG,false,pale);
        box(mesh,nx,y+.25+nd+.03,.4,1.3,.1,1.9,dark);               // portal
        box(mesh,nx,y+.25+nd+.07,2.3,1.9,.12,.18,limestone);
        box(mesh,nx,y+.25+nd+.05,3.15,.8,.05,.8,dark); box(mesh,nx,y+.25+nd+.07,3.1,1.0,.05,.1,limestone);
        for(const s of [-1,1]) box(mesh,nx+s*(nw/2-.7),y+.25+nd+.03,1.0,.4,.06,1.2,dark);
        for(let i=0;i<4;i++) box(mesh,nx,y+.25+nd+.5-i*.2,.05+i*.1,1.9+i*.5,.2,.1,limestone);
        box(mesh,x+.3+nw+.05,ny,1.2,.06,nd*.7,1.4,dark);
        campanile(mesh,x+w-1.2,y+d-1.4,.05,1.7,8.6);
        return true;
      }
      case "hvarCloister": {
        const mon=v===0, wallH=mon?1.9:1.7, c=mon?cream:ochre;
        const B=(u,n,z,l,s,h,m)=>box(mesh,x+u,y+n,z,l,s,h,m);
        // A square court with a well, ringed by arcades and wings.
        B(w/2,d/2,.05,w-.2,d-.2,.12,warm);
        B(w/2,d-.55,.1,w-.3,.8,wallH,c);           // south arcade wing
        for(let i=0;i<Math.floor((w-1)/1.05);i++) B(.9+i*1.05,d-.1,.4,.55,.06,1.0,dark);
        B(w-.55,d/2,.1,.8,d-1,wallH,c);              // east wing
        for(let i=0;i<Math.floor((d-1.5)/1.05);i++) B(w-.1,1.1+i*1.05,.4,.06,.55,1.0,dark);
        B(.7,d/2,.1,1.2,d-.4,wallH+1.2,c);            // west range
        B(w/2,.9,.1,w-1,1.5,wallH+1.0,c);             // north range / church
        B(w/2,.9,wallH+1.1,w-.9,1.6,.1,limestone);
        gable(mesh,x+w/2,y+.9,wallH+1.15,w-1,1.5,1.0,roofA,true,c);
        gable(mesh,x+.7,y+d/2,wallH+1.3,1.2,d-.4,.8,roofA,false,c);
        for(const [u,n] of [[w-.55,d/2],[w/2,d-.55]]) {
          const along=u>w/2+1?[0,1]:[1,0];
          box(mesh,x+u,y+n,wallH+.1,along[0]?w-.3:.9,along[1]?d-1:.9,.1,roofA);
        }
        lathe(mesh,x+w/2,y+d/2,.15,[[0,.5],[.4,.42],[.5,.5]],8,limestone);
        lathe(mesh,x+w/2,y+d/2,.5,[[0,.1],[.1,.08]],6,waterM);
        for(const [u,n] of [[w/2-1.6,d/2-.5],[w/2+1.8,d/2+.2]]) {          // clipped box hedges, not trees
          box(mesh,x+u,y+n,.15,.9,.9,.3,vineM); box(mesh,x+u,y+n,.4,.7,.7,.14,maquis);
        }
        campanile(mesh,x+w-1.2,y+1.1,wallH+.1,1.25,4.2,mon?roofB:roofG);
        for(let i=0;i<3;i++) B(2.0+i*2.8,d+.0,.05,.7,.1,.5,limestone);
        if(!mon) B(w-1.6,d-.8,wallH+.1,.4,.4,.8,c);
        return true;
      }
      case "hvarHotel": {
        // 0: Hotel Palace, neo-Renaissance. 1: Hotel Adriana, a terraced modern block.
        // 2: Riva Marina, an old waterfront house with an arcaded ground floor.
        const floors=v===1?4:3, fh=1.12, h=floors*fh+.35;
        const body=[cream,mat([234,214,176],"stucco"),ochre][v], B=(u,n,z,l,s2,hh,m)=>box(mesh,x+u,y+n,z,l,s2,hh,m);
        const stripe=[awnRed,awnBlue,mat([226,170,60])];
        B(w/2,d/2,.05,w-.3,d-.3,h,body);
        B(w/2,d/2,.05,w-.1,d-.1,.5,limestone);                        // stone base
        B(w/2,d/2,h,w-.1,d-.1,.14,pale);
        if(v===1) {
          // Terraces step back on each floor, each with a glass rail and planters.
          for(let f=1;f<floors;f++) {
            B(w/2,d-.05,.05+f*fh,w-.5,.55,.1,pale);
            B(w/2,d+.2,.05+f*fh+.1,w-.5,.05,.42,glassM);
            for(let i=0;i<Math.floor((w-1)/1.6);i++) { B(.9+i*1.6,d+.0,.05+f*fh+.1,.5,.25,.22,wood); B(.9+i*1.6,d+.0,.05+f*fh+.3,.4,.2,.16,vineM); }
          }
          // A timber pergola on the roof, with a small canvas panel rather than parasols.
          for(const [u,n] of [[1.2,1.0],[w-1.2,1.0],[1.2,d-1.2],[w-1.2,d-1.2]]) B(u,n,h+.14,.1,.1,1.25,wood);
          for(let i=0;i<5;i++) B(w/2,1.0+i*(d-2.2)/4,h+1.35,w-2.2,.1,.08,wood);
          B(w/2,d/2,h+1.45,w-2.6,d-2.6,.04,stripe[1]);
          gable(mesh,x+w/2,y+d/2,h+.15,w-1.2,d-1.2,.0,roofA,true,body);
        } else if(v===0) {
          B(w/2,d-.1,.1,w-.8,.35,1.0,limestone);
          for(let i=0;i<Math.floor((w-1.4)/.9);i++) B(.9+i*.9+.2,d-.06,.1,.5,.08,.88,dark);
          for(let k=0;k<w-1;k++) B(.7+k,d-.1,h+.14,.25,.14,.4,pale);
          gable(mesh,x+w/2,y+d/2,h+.15,w-.8,d-.8,.8,roofA,true,body);
        } else {
          for(let i=0;i<Math.floor((w-1)/1.15);i++) { B(.9+i*1.15,d-.05,.12,.7,.1,.95,dark); B(.9+i*1.15,d-.1,1.05,.9,.12,.12,pale); }
          gable(mesh,x+w/2,y+d/2,h+.15,w-.5,d-.5,.95,roofB,true,body);
          B(w-1.1,1.1,h+.2,.6,.6,.9,body); pyramid(mesh,x+w-1.1,y+1.1,h+1.05,.8,.8,.45,roofB);
        }
        windows(mesh,x+w/2,y+d/2,w-.9,d-.3,.75,floors,fh,Math.max(3,Math.floor(w/1.4)),v===0?shutter:shutterB);
        // Striped window awnings, one to a window on the upper floors.
        const cols=Math.max(3,Math.floor((w-1)/1.4));
        for(let f=1;f<floors;f++) for(let i=0;i<cols;i++) {
          const u=(i+.5)/cols*(w-1)-(w-1)/2+w/2, z=.75+f*fh+.6;
          both(mesh,[[x+u-.26,y+d-.1,z],[x+u+.26,y+d-.1,z],[x+u+.26,y+d+.2,z-.22],[x+u-.26,y+d+.2,z-.22]],stripe[(i+f+v)%3]);
        }
        B(w/2-.5,d,.1,1.0,.12,.9,dark);
        return true;
      }
      case "tvrdalj": {
        const B=(u,n,z,l,s,h,m)=>box(mesh,x+u,y+n,z,l,s,h,m);
        B(w/2,.35,.05,w-.4,.5,2.2,warm); B(w/2,d-.3,.05,w-.4,.5,1.7,limestone);
        B(.3,d/2,.05,.5,d-.4,1.9,warm); B(w-.3,d/2,.05,.5,d-.4,1.9,limestone);
        for(let i=0;i<Math.floor(w/.7);i++) { B(.4+i*.7,d-.3,1.75,.4,.5,.3,pale); B(.4+i*.7,.35,2.25,.4,.5,.3,pale); }
        for(let i=0;i<Math.floor(d/.7);i++) B(w-.3,.4+i*.7,1.95,.5,.4,.3,pale);
        B(w/2,d-.27,.1,1.3,.12,1.5,dark);
        B(w/2,2.0,.05,w-1.6,1.8,2.1,cream);                       // the loggia range on the north
        for(let i=0;i<Math.floor((w-2)/1.1);i++) B(1.6+i*1.1,2.95,.25,.6,.08,1.2,dark);
        gable(mesh,x+w/2,y+2.0,2.15,w-1.6,1.8,.9,roofA,true,cream);
        B(w/2,d/2+.6,.07,w-3.6,2.4,.1,waterM);
        B(w/2,d/2+.6,.05,w-3.2,2.8,.05,limestone);
        B(w-1.4,d-1.4,.12,1.0,1.0,.4,vineM);                   // a garden bed beside the pond
        lathe(mesh,x+w-.1,y+d-.1,.05,[[0,1.0],[2.9,.86],[3.1,.94],[3.4,.94]],9,limestone,.4);
        lathe(mesh,x+w-.1,y+d-.1,3.4,[[0,.9],[.4,.8]],9,warm);
        return true;
      }
      case "hvarFortChurch": {
        const B=(u,n,z,l,s,h,m)=>box(mesh,x+u,y+n,z,l,s,h,m);
        if(v===1) {                                       // baroque parish church with a clock tower
          B(w/2-.6,d/2,.05,w-1.9,d-.4,2.8,pale);
          gable(mesh,x+w/2-.6,y+d/2,2.85,w-1.9,d-.4,1.3,roofG,false,pale);
          B(w/2-.6,d-.17,.1,.9,.1,1.7,dark);
          B(w/2-.6,d-.15,2.4,.5,.06,.7,dark);
          for(const s of [-1,1]) B(w/2-.6+s*(w/2-1.2),d-.2,2.6,.35,.1,.5,limestone);
          campanile(mesh,x+w-.9,y+d-1.1,.05,1.5,5.2,roofB);
        } else if(v===2) {                                  // a seafront fort with corner towers
          B(w/2,d/2,.05,w-.6,d-.6,1.6,limestone);
          for(const sx of [0,1]) for(const sy of [0,1]) {
            lathe(mesh,x+.45+sx*(w-.9),y+.45+sy*(d-.9),.05,[[0,.6],[1.8,.52],[2.0,.6],[2.3,.6]],8,limestone,.4);
          }
          for(let i=0;i<Math.floor(w/.6);i++) B(.5+i*.6,d-.3,1.65,.35,.34,.3,pale);
          B(w/2,d/2,1.65,2.0,1.6,1.0,cream);
          gable(mesh,x+w/2,y+d/2,2.65,2.0,1.6,.7,roofA,true,cream);
          B(w/2,d-.28,.1,.8,.1,1.1,dark);
        } else {                                              // fortified church: battlements and a slim belfry
          B(w/2,d/2,.05,w-.5,d-.5,2.0,limestone);
          for(let i=0;i<Math.floor((w-.8)/.55);i++) { B(.6+i*.55,d-.27,2.05,.32,.3,.34,pale); B(.6+i*.55,.27,2.05,.32,.3,.34,pale); }
          for(let i=0;i<Math.floor((d-.8)/.55);i++) B(w-.27,.6+i*.55,2.05,.3,.32,.34,pale);
          B(w/2-.6,d/2,2.05,w-1.8,d-1.4,.9,cream);
          gable(mesh,x+w/2-.6,y+d/2,2.9,w-1.8,d-1.4,.7,roofA,true,cream);
          B(w/2-.6,d-.27,.1,.8,.1,1.2,dark);
          campanile(mesh,x+w-.75,y+.85,2.05,1.1,3.6,roofB);
          for(const sx of [0,1]) lathe(mesh,x+.4+sx*(w-.8),y+d-.4,.05,[[0,.45],[2.3,.4],[2.5,.46],[2.7,.46]],8,limestone,.4);
        }
        return true;
      }
      case "windmill": {
        lathe(mesh,cx,cy,.05,[[0,1.35],[1.2,1.15],[3.2,.95],[3.4,1.05],[3.6,1.0]],10,limestone,.25);
        for(let i=0;i<10;i++) {
          const a=(i/10)*Math.PI*2, r=1.2-(i%2)*.0;
          const px=cx+Math.cos(a)*1.45, py=cy+Math.sin(a)*1.45;
          if(i%2) box(mesh,px,py,3.55,.28,.28,.28,pale);
        }
        lathe(mesh,cx,cy,3.6,[[0,1.15],[.6,.75],[1.2,.05]],10,roofB);
        box(mesh,cx,cy+1.0,.05,.7,.12,1.2,dark);
        const hub=[cx,cy+1.42,3.95], turn=.55;
        for(let k=0;k<4;k++) {
          const a=turn+k*Math.PI/2, ux=Math.cos(a), uz=Math.sin(a), nx=-uz, nz=ux;
          const pt=(t,o)=>[hub[0]+ux*t+nx*o,hub[1],hub[2]+uz*t+nz*o];
          both(mesh,[pt(.35,-.04),pt(3.0,-.04),pt(3.0,.04),pt(.35,.04)],wood);          // the whip
          both(mesh,[pt(.9,.04),pt(3.0,.04),pt(3.0,.62),pt(.9,.62)],white);               // canvas
          for(const t of [1.4,1.9,2.4]) both(mesh,[pt(t,.04),pt(t+.05,.04),pt(t+.05,.62),pt(t,.62)],wood);
        }
        lathe(mesh,hub[0],hub[1]-.1,hub[2]-.15,[[0,.16],[.3,.16]],6,iron);
        return true;
      }
      case "hvarLighthouse": {
        box(mesh,cx-1.0,cy+.3,.05,1.6,1.4,1.3,cream);
        gable(mesh,cx-1.0,cy+.3,1.35,1.6,1.4,.6,roofA,true,cream);
        lathe(mesh,cx+.4,cy,.05,[[0,.78],[3.6,.52],[3.8,.7],[4.1,.7]],10,white,.2);
        lathe(mesh,cx+.4,cy,.5,[[0,.77],[.15,.75]],10,red);
        lathe(mesh,cx+.4,cy,4.1,[[0,.6],[.9,.5]],10,glassM);
        lathe(mesh,cx+.4,cy,5.0,[[0,.62],[.5,.3],[.65,.02]],10,red);
        box(mesh,cx+.4,cy+.78,.1,.4,.1,.9,dark);
        return true;
      }
      case "hvarVilla": {
        // A Venetian summer palace: ochre walls, a balconied piano nobile, a walled terrace.
        const paint=[ochre,rose,cream][v%3], B=(u,n,z,l,t,hh,m)=>box(mesh,x+u,y+n,z,l,t,hh,m);
        B(w/2,d/2-.3,.05,w-.8,d-1.2,3.0,paint); B(w/2,d/2-.3,3.05,w-.6,d-1.0,.14,pale);
        gable(mesh,x+w/2,y+d/2-.3,3.2,w-.6,d-1.0,.95,roofA,true,paint);
        B(w/2,d-.55,.1,.7,.1,1.2,dark);
        for(const u of [-1.4,1.4]) { B(w/2+u,d-.55,.55,.4,.06,.8,dark); B(w/2+u,d-.52,1.85,.4,.06,.8,dark); B(w/2+u,d-.52,.5,.52,.08,.08,pale); }
        B(w/2,d-.35,1.7,2.2,.5,.1,limestone);
        for(let i=0;i<8;i++) B(w/2-1.05+i*.3,d-.12,1.8,.07,.07,.4,pale);
        B(w/2,d-.12,2.2,2.2,.07,.07,pale);
        B(w/2,d-.55,1.85,.5,.06,.9,dark);
        for(const u of [-.9,0,.9]) B(w/2+u,d-.52,2.5,.45,.06,.7,dark);
        B(w/2,d-.08,.05,w-.2,.18,.75,limestone);                       // terrace wall
        B(.15,d/2,.05,.18,d-.2,.75,limestone); B(w-.15,d/2,.05,.18,d-.2,.75,limestone);
        B(.7,d+.1,.05,.5,.4,.45,wood); B(.7,d+.1,.5,.4,.3,.22,vineM);   // a planter by the steps
        return true;
      }
      case "hvarWell": {
        lathe(mesh,cx,cy,.05,[[0,.62],[.5,.55],[.62,.62]],10,limestone);
        lathe(mesh,cx,cy,.6,[[0,.4],[.02,.4]],10,waterM);
        for(const s2 of [-1,1]) box(mesh,cx+s2*.5,cy,.6,.1,.1,1.1,limestone);
        box(mesh,cx,cy,1.7,1.2,.12,.12,limestone);
        both(mesh,[[cx-.7,cy-.4,1.7],[cx+.7,cy-.4,1.7],[cx+.7,cy,2.1],[cx-.7,cy,2.1]],roofB);
        both(mesh,[[cx-.7,cy+.4,1.7],[cx+.7,cy+.4,1.7],[cx+.7,cy,2.1],[cx-.7,cy,2.1]],roofB);
        box(mesh,cx,cy,1.0,.05,.05,.7,iron);
        return true;
      }
      case "hvarShrine": {
        box(mesh,cx,cy,.05,.6,.6,.35,limestone); box(mesh,cx,cy,.4,.42,.42,.9,pale);
        box(mesh,cx,cy+.2,.7,.22,.05,.4,dark);
        pyramid(mesh,cx,cy,1.3,.62,.62,.34,roofA);
        box(mesh,cx,cy,1.64,.04,.04,.3,iron); box(mesh,cx,cy,1.8,.2,.04,.04,iron);
        return true;
      }
      case "hvarBoathouse": {
        const B=(u,n,z,l,t,hh,m)=>box(mesh,x+u,y+n,z,l,t,hh,m);
        B(w/2,d/2,.05,w-.3,d-.3,1.7,limestone);
        gable(mesh,x+w/2,y+d/2,1.75,w-.3,d-.3,.75,roofB,true,limestone);
        B(w/2,d-.12,.1,1.5,.1,1.3,dark); B(w/2,d-.1,1.4,1.7,.1,.12,pale);
        // A gajeta drawn up on the stones.
        const bx=x+w+.2, by=y+d-.5;
        both(mesh,[[bx-.3,by-.35,.15],[bx+.3,by-.35,.15],[bx+.15,by+.35,.15],[bx-.15,by+.35,.15]],wood);
        both(mesh,[[bx-.3,by-.35,.15],[bx-.45,by-.35,.55],[bx-.2,by+.35,.55],[bx-.15,by+.35,.15]],blue);
        both(mesh,[[bx+.3,by-.35,.15],[bx+.45,by-.35,.55],[bx+.2,by+.35,.55],[bx+.15,by+.35,.15]],blue);
        return true;
      }
      case "hvarBeachBar": {
        const B=(u,n,z,l,t,hh,m)=>box(mesh,x+u,y+n,z,l,t,hh,m);
        B(w/2,d/2,.05,w-.2,d-.2,.14,wood);
        for(const [u,n] of [[.4,.4],[w-.4,.4],[.4,d-.4],[w-.4,d-.4]]) B(u,n,.15,.1,.1,1.9,wood);
        both(mesh,[[x+.1,y+.1,2.05],[x+w-.1,y+.1,2.05],[x+w-.1,y+d-.1,1.75],[x+.1,y+d-.1,1.75]],v%2?awnRed:awnBlue);
        B(w/2,.8,.15,w-1,.45,.9,wood); B(w/2,.8,1.05,w-.8,.55,.08,white);
        lathe(mesh,x+w+.8,y+d-.6,.05,[[0,.05],[1.5,.04]],5,iron); lathe(mesh,x+w+.8,y+d-.6,1.4,[[0,.55],[.18,.3]],8,awnRed);
        lathe(mesh,x-.7,y+d-.5,.05,[[0,.05],[1.5,.04]],5,iron); lathe(mesh,x-.7,y+d-.5,1.4,[[0,.55],[.18,.3]],8,awnBlue);
        return true;
      }
      case "hvarDistillery": {
        const B=(u,n,z,l,t,hh,m)=>box(mesh,x+u,y+n,z,l,t,hh,m);
        B(w/2,d/2,.05,w-.4,d-.5,1.9,limestone);
        gable(mesh,x+w/2,y+d/2,1.95,w-.4,d-.5,.8,roofG,true,limestone);
        B(w-.9,.9,.05,.9,.9,.1,warm);
        lathe(mesh,x+w-.9,y+.9,.1,[[0,.4],[3.8,.28],[4.0,.34],[4.3,.34]],8,mat([160,92,70],"brick"));
        B(w/2,d-.2,.1,1.1,.1,1.3,dark);
        for(const u of [1.0,2.3]) { B(u,d-.15,.12,.07,.07,.5,dark); B(u,d-.12,.2,.7,.1,.3,plum); }
        for(let i=0;i<3;i++) lathe(mesh,x+.7+i*.6,y+d+.2,.05,[[0,.26],[.3,.28],[.6,.22]],8,wood);
        for(let i=0;i<4;i++) B(w-.5,d-.5-i*.5,.1,.3,.3,.5,plum);
        return true;
      }
      case "hvarFlagpole": {
        box(mesh,cx,cy,.05,.5,.5,.3,limestone); box(mesh,cx,cy,.35,.1,.1,3.6,iron);
        lathe(mesh,cx,cy,3.9,[[0,.1],[.12,.07]],6,gold);
        both(mesh,[[cx,cy,3.7],[cx+.9,cy,3.62],[cx+.9,cy,2.85],[cx,cy,2.9]],red);
        both(mesh,[[cx+.3,cy,3.4],[cx+.6,cy,3.38],[cx+.6,cy,3.1],[cx+.3,cy,3.12]],gold);
        return true;
      }
      case "hvarVines": {
        box(mesh,cx,cy,.05,w-.2,d-.2,.04,soil);
        for(let j=0;j<Math.floor((d-1)/1.0);j++) {
          const yy=y+.6+j*1.0;
          box(mesh,cx,yy,.1,w-.8,.32,.45,vineM);
          for(let i=0;i<Math.floor(w/1.5);i++) box(mesh,x+.5+i*1.5,yy+.2,.1,.05,.05,.7,wood);
        }
        return true;
      }
      case "kazun": {
        lathe(mesh,cx,cy,.05,[[0,.95],[.9,.85],[1.1,.9],[1.7,.5],[2.1,.12],[2.25,.03]],9,stone,.3);
        box(mesh,cx,cy+.8,.05,.45,.1,.65,dark);
        return true;
      }
      default: return false;
    }
  }

  const up=p=>({...p,x:p.x,y:p.y+DY});
  const lift=site=>({...site,approach:[site.approach[0],site.approach[1]+DY],
    bounds:[site.bounds[0],site.bounds[1]+DY,site.bounds[2],site.bounds[3]+DY]});
  return {DY,missed,types,stamp,draw,
    ports:ports.map(p=>({name:p.name,land:up(p.land),water:up(p.water)})),
    klement:{...klement,y:klement.y+DY},
    sites:sites.map(lift),
    contains:p=>contains({x:p.x,y:p.y-DY})};
})();
