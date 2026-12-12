"use strict";

// The peninsula narrows at Marjan. Poljud Bay cuts into its northern shore,
// while the old fishing harbour and the sandy arc of Bačvice face south.
const Neighbourhoods=(()=>{
  const hrt={x:51,y:-48,w:8,d:6,pad:{dx:.65,dy:1.14,z:3.80,angle:0}};
  const sites=[
    {name:"Hotel Marjan",title:"Hotel Marjan · Zapadna obala",approach:[-11,48],bounds:[-16,44,-7,49]},
    {name:"Washingtona",title:"Washingtona · Tower in the cypresses",approach:[73,-29],bounds:[67,-35,78,-28]},
    {name:"Small Mall",title:"Small Mall · Construction site",approach:[67,-8],bounds:[65,-10,83,1],mapOverview:true},
    {name:"Vila Plevna",title:"Vila Plevna · Livanjska ulica",approach:[36,-13],bounds:[36,-16,41,-11]},
    {name:"Heritage Hotel FERMAI",title:"Heritage Hotel FERMAI · Livanjska ulica",approach:[49,-16],bounds:[48,-19,59,-14]},
    {name:"Lavčević",title:"Lavčević · NOIR, Bihaćka ulica",approach:[59,-23],bounds:[48,-31,61,-19]},
    {name:"Manuš",title:"Manuš · Ulica Marina Držića",approach:[66,-26],bounds:[59,-33,76,-14]},
    {name:"Kotarska tržnica",title:"Kotarska tržnica · Neighbourhood market",approach:[181,33],bounds:[175,26,191,35]},
    {name:"HRT Radio Split",title:"HRT Radio Split · Studios and rooftop helipad",approach:[54,-42],bounds:[50,-49,59,-40],mapOverview:true},
    {name:"OŠ Manuš",title:"OŠ Manuš · School and football pitch",approach:[62,-43],bounds:[59,-50,78,-42]},
    {name:"Konzum",title:"Konzum · Spinut neighbourhood market",approach:[24,-37],bounds:[21,-40,32,-36]},
    {name:"Tehnička škola",title:"Tehnička škola za strojarstvo i mehatroniku · Zrinsko-Frankopanska 23",approach:[18,-41],bounds:[14,-45,23,-40]},
    {name:"Sjemenište",title:"Nadbiskupsko sjemenište i klasična gimnazija · Zrinsko-Frankopanska",approach:[27,-41],bounds:[23,-45,32,-40]},
    {name:"Industrijska škola",title:"Industrijska škola · Zrinsko-Frankopanska 40",approach:[16,-36],bounds:[12,-40,21,-35]},
    {name:"Telegrin",title:"Telegrin · Marjan ridge lookout",approach:[-48,9],bounds:[-53,4,-43,13]},
    {name:"Šantine stine",title:"Šantine stine · Cliffs and St Jerome’s chapel",approach:[-66,24],bounds:[-72,13,-52,28]},
    {name:"Rt Marjan",title:"Rt Marjan · St George’s headland",approach:[-84,11],bounds:[-93,5,-77,23]},
    {name:"Spaladium Arena",approach:[33,-76],bounds:[22,-89,44,-73]},
    {name:"Brodarica",title:"Brodarica · Joker shopping plaza",approach:[76,-75],bounds:[65,-88,100,-72]},
    {name:"Dalmatia Tower",title:"Dalmatia Tower · AC Hotel Split and Westgate",approach:[117,-77],bounds:[106,-88,130,-72],mapOverview:true},
    {name:"Kopilica",title:"Kopilica · Split Predgrađe station",approach:[121,-97],bounds:[107,-106,140,-93]},
    {name:"Gradska luka",title:"Gradska luka · Split ferry port",mapLabel:"Gat sv. Petra",approach:[83,73],bounds:[76,65,90,76]},
    {name:"Kolodvor Split",title:"Kolodvor Split · Waterfront station",approach:[87,59],bounds:[82,53,90,65]},
    {name:"Bene",title:"Bene · Pine-shaded north beach",approach:[-60,-10],bounds:[-69,-15,-52,-6]},
    {name:"Kašjuni",title:"Kašjuni · Pebble bay",approach:[-59,28],bounds:[-64,28,-56,32]},
    {name:"Kaštelet",title:"Kaštelet · Meje waterfront",approach:[-55,30],bounds:[-56,28,-52,34]},
    {name:"Veli Varoš",title:"Veli Varoš · Senjska street",approach:[-8,31],bounds:[-16,4,0,47]},
    {name:"Prva Vidilica",title:"Prva Vidilica · Marjan lookout",approach:[-21,22],bounds:[-26,17,-16,26]},
    {name:"Sv. Nikola na Marjanu",title:"Sv. Nikola na Marjanu · Hill chapel",approach:[-28,12],bounds:[-32,6,-24,16]},
    {name:"Matejuška",title:"Matejuška · Fishing harbour",approach:[-8,51],bounds:[-19,47,0,61]},
    {name:"Spinut bus stop",title:"Spinut bus stop · Promet Split",approach:[-8,-42],bounds:[-11,-44,-5,-41]},
    {name:"Kineski zid",title:"Kineski zid · Chinese Wall apartments",approach:[4,-42],bounds:[-13,-53,13,-36]},
    {name:"Karamanova",title:"Karamanova · Spinut apartment towers",approach:[37,-42],bounds:[23,-54,45,-35]},
    {name:"Stadion Poljud",title:"Stadion Poljud · Hajduk Split",approach:[2,-61],bounds:[-16,-106,20,-60]},
    {name:"Marina Spinut",title:"Marina Spinut · Poljud Bay",approach:[-23,-45],bounds:[-34,-63,-14,-40]},
    {name:"Sv. Ante",title:"Sv. Ante · Poljud monastery",approach:[-13,-56],bounds:[-20,-65,-6,-53]},
    {name:"Arheološki muzej",title:"Arheološki muzej · Lapidarium garden",approach:[7,-4],bounds:[-3,-10,18,0]},
    {name:"Hajdukova zgrada",title:"Hajdukova zgrada · The block with the Hajduk crest",approach:[117,-16],bounds:[112,-28,122,-15]},
    {name:"Koteks",title:"Koteks · Gripe sports hall and terraces",approach:[129,-17],bounds:[111,-38,146,-14],mapOverview:true},
    {name:"Tvrđava Gripe",title:"Tvrđava Gripe · Maritime museum",approach:[89,-12],bounds:[75,-38,104,-9]},
    {name:"Hotel Park",title:"Hotel Park · Hatzeov perivoj, above Bačvice",approach:[184,43],bounds:[176,35,188,49],mapOverview:true},
    {name:"Bačvice",title:"Bačvice · Sandy beach and bathing pavilion",approach:[163,59],bounds:[151,53,175,80]}
  ];
  const reservedSites=[...sites,...CityPlan.sites,...EastSplit.sites,...Solin.sites,...Kastela.sites,Kastela.brodosplit];
  // Piecewise linear shore profiles in world tiles, west to east.
  const upper=[[-90,11],[-86,3],[-80,0],[-76,-6],[-69,-8],[-62,-13],[-56,-11],[-49,-14],[-42,-7],[-36,-7],[-34,-19],[-31,-26],[-27,-22],[-24,-19],[-21,-24],[-19,-37],[-18,-62],[-17,-101],[-12,-108],
    [-6,-111],[8,-111],[15,-108],[19,-102],[21,-94],[32,-102],[44,-99],
    [53,-93],[61,-98],[72,-108],[92,-107],[104,-113],[127,-114],[143,-108],[161,-112],[176,-106],[192,-103],
    [210,-104],[226,-98],[244,-98],[264,-89]];
  const lower=[[-90,12],[-87,18],[-81,22],[-76,21],[-68,29],[-61,27],[-55,32],[-53,37],[-48,43],[-44,49],
    [-41,54],[-39,57],[-37,58],[-34,57],[-31,55],[-28,55],[-25,55],[-22,55],[-18,55],[-16,54],[-12,52],[-7,51],[0,52],
    [149,52],[151,76],[154,70],[157,66],[161,63],[167,63],[170,65],[172,68],[174,72],[177,75],[180,72],[185,73],[192,72],
    [197,66],[203,71],[208,78],[212,84],[218,80],[226,71],[233,75],[239,81],[247,83],[256,81],[264,82]];
  function shore(x,points) {
    const i=points.findIndex(([end])=>end>=x);
    if (i===0) return points[0][1];
    const [a,h]=points[i-1], [b,k]=points[i];
    return Math.round(h+(k-h)*(x-a)/(b-a));
  }
  // Centre lines use world coordinates. The grid carries both road and pavement
  // so the chart, crossings and walkable ground all follow the same bends.
  const zvoncac={x:-37,y:45,radius:4.2};
  const roundabout=Array.from({length:16},(_,i)=>{
    const angle=i*Math.PI/8;
    return [zvoncac.x+zvoncac.radius*Math.cos(angle),zvoncac.y+zvoncac.radius*Math.sin(angle)];
  });
  const waterfrontRoads=[
    [...roundabout,roundabout[0]],
    [roundabout[15],[-30,41.5],[-25,40.5],[-18,40],[-8,40]],
    [roundabout[8],[-43,42],[-46,38],[-50,35],[-53,32]],
    [roundabout[12],[-37,34]],
    [roundabout[4],[-38,52],[-35,53],[-31,52]]
  ];
  const westRoad=(x,y)=>x<0 && y>=29;
  const roadEligible=(x,y)=>y<0 || x>=87 || westRoad(x,y);
  // The Spinut road keeps its full width past the bus station turn-off. It only
  // widens asphalt that a bus line already marks and furnishes.
  const spinutKerb=[[34,-14],[18,-13],[-8,-13]];
  const streets=[
    ...Traffic.lines.map(loop=>[...loop,loop[0]]),
    [[-8,-13],[-10,-7],[-6,-2],[0,2]],
    [[17,-13],[22,-5],[27,-2],[45,-11],[64,-12],[72,-12],[80,-9],[88,-6],[99,-8],[104,-11],[107,-16]],
    [[9,-55],[21,-55],[25,-56]],
    [[20,-49],[23,-54],[25,-58]],
    [[34,-29],[42,-31]], [[105,-41],[108,-41],[174,-42]],
    [[45,0],[45,-11],[39,-21],[39,-35]],
    [[100,1],[106,-16],[108,-41],[104,-55],[104,-63]],
    [[148,-2],[148,-8]], [[148,-41],[139,-63]],
    [[104,-55],[131,-54],[155,-51],[174,-52]],
    [[88,24],[157,24],[174,24]],
    [[160,1],[158,11],[156,24],[156,43],[159,53],[168,53],[174,55]],
    [[23,-55],[23,-68],[23,-82],[23,-90],[24,-91]],
    [[28,-51],[43,-58],[45,-72],[45,-88],[60,-91],[74,-91],[94,-90],[106,-89],[137,-90],[157,-90],[180,-89]],
    [[23,-72],[32,-73],[43,-72],[63,-71],[80,-70],[102,-70],[118,-72],[138,-76],[161,-76],[177,-79]],
    [[63,-71],[65,-82],[67,-91],[69,-101]], [[34,-49],[44,-55],[45,-63],[47,-71]],
    [[104,-63],[102,-70],[103,-89],[104,-102]], [[139,-63],[138,-76],[137,-90],[140,-102]],
    [[174,-52],[180,-52],[182,-44],[180,-41],[174,-42]],
    [[174,24],[181,24],[182,17],[177,10],[161,8]],
    [[100,-1],[100,10],[100,24],[100,38],[127,39],[153,39],[156,43]],
    [[63,-36],[63,-29],[63,-22],[64,-12],[61,-8],[61,-3]],
    ...CityPlan.streets,...Kastela.streets,...Solin.streets,...waterfrontRoads,
    // The street through the houses between the old town and the Chinese walls.
    [[-13,-21],[34,-21]],spinutKerb
  ];
  function roads({fill,place,tile}) {
    const marks=[], verges=[], crossroads=new Set(), owners=new Map();
    const key=(x,y)=>x+','+y;
    for(const [id,points] of streets.entries()) for(let i=1;i<points.length;i++) {
      const [ax,ay]=points[i-1], [bx,by]=points[i], dx=bx-ax, dy=by-ay;
      const len=Math.hypot(dx,dy), ux=dx/len, uy=dy/len, angle=Math.atan2(dy,dx);
      for(let y=Math.floor(Math.min(ay,by)-4);y<=Math.ceil(Math.max(ay,by)+4);y++)
        for(let x=Math.floor(Math.min(ax,bx)-4);x<=Math.ceil(Math.max(ax,bx)+4);x++) {
          const code=tile(x,y);
          if(!roadEligible(x,y) || !(westRoad(x,y)?"gspvrqabe":"gspvrqa").includes(code)) continue;
          const along=Math.max(0,Math.min(len,(x+.5-ax)*ux+(y+.5-ay)*uy));
          const gap=Math.hypot(x+.5-ax-along*ux,y+.5-ay-along*uy);
          if(gap<=2) {
            const k=key(x,y);
            if(points!==spinutKerb) {
              if(owners.has(k) && owners.get(k)!==id) crossroads.add(k);
              owners.set(k,id);
            }
            fill(x,y,1,1,"r");
          } else if(gap<=3.7 && code!=="r") fill(x,y,1,1,"v");
        }
      if(points===spinutKerb) continue;
      for(let t=2;t<len-1;t+=3) marks.push([ax+t*ux,ay+t*uy,angle]);
      for(let t=4;t<len-2;t+=7) for(const side of [-1,1]) {
        const offset=side*3.14;
        verges.push([Math.floor(ax+t*ux-offset*uy),Math.floor(ay+t*uy+offset*ux),id,angle]);
      }
    }
    // Furnish after the lots and courts are built, so doors, corners, crossings
    // and landmarks take precedence over regularly spaced street furniture.
    return function finish() {
      // Keep the asphalt continuous where a forecourt or a lawn meets it.
      for(const cell of owners.keys()) {
        const [x,y]=cell.split(",").map(Number);
        if("gpvskqabe".includes(tile(x,y))) fill(x,y,1,1,"r");
      }
      const crossings=[[5,-45,0],[5,-21,0],[17,-13,0],[58,-12,0],[70,-12,0],[64,-16,Math.PI/2],
        [61,-7,Math.PI/2],[116,-41,0],[97,24,0],[137,39,0],[159,13,Math.PI/2],
        [201,-23,Math.PI/2],[215,-17,0],[215,13,0],[215,50,0],
        [-29,41,0],[-43,42,Math.PI/4],[-38,52,Math.PI/2]];
      for(const [x,y,angle] of marks) {
        const tx=Math.floor(x), ty=Math.floor(y);
        if(tile(tx,ty)==="r" && !crossroads.has(key(tx,ty)) &&
          !crossings.some(([cx,cy])=>Math.hypot(x-cx,y-cy)<2.9))
          place("roadDash",x-.5,y-.5,1,1,null,angle);
      }
      for(const [x,y,angle] of crossings) if(tile(x,y)==="r") place("crossing",x,y,1,1,null,angle);
      let parked=false;
      for(const [x,y,id,angle] of verges) {
        if(tile(x,y)!=="v" || crossroads.has(key(x,y)) ||
          crossings.some(([cx,cy])=>Math.hypot(x+.5-cx,y+.5-cy)<3.4)) continue;
        // No posts or trees where the buses swing into the station.
        if(x>=17 && x<31 && y>=-18 && y<8) continue;
        const n=World.noise(x,y,id);
        if(n<.15) place("streetLamp",x,y,1,1,"m");
        else if(n<.31 && !parked && id===2) {
          const horizontal=Math.abs(Math.cos(angle))>.93, vertical=Math.abs(Math.sin(angle))>.93;
          if((horizontal && tile(x+1,y)==="v") || (vertical && tile(x,y+1)==="v")) {
            place("parkedCar",x,y,horizontal?2:1,horizontal?1:2,"m",Math.floor(n*100));
            parked=true;
          }
        } else place("streetTree",x,y,1,1,"t",Math.floor(n*17));
      }
    };
  }
  const residences=["terraceFlats","brickCourt","cornerFlats","stairTowerFlats"];
  function build({fill,place,terrace,tile}) {
    for (let x=upper[0][0];x<=upper[upper.length-1][0];x++) {
      const top=shore(x,upper), bottom=shore(x,lower);
      for (let y=top;y<=bottom;y++) {
        if (tile(x,y)!=="~") continue;
        let material=x < -15 || y < -30 ? "g" : "p";
        if (x>=-34 && x<=-20 && y<=top+4) material="e";
        else if (x>=-34 && x<=-15 && y>=bottom-4) material="e";
        else if (x>=152 && y>=bottom-6)
          material=x<175 || (x>=190 && x<205) ? "a" : "e";
        else if(x>=-69 && x<=-54 && y<=top+3 || x>=-54 && x<=-42 && y>=bottom-4) material="e";
        else if (x< -36 && (y<top+2 || y>bottom-3)) material="e";
        else if (y===bottom || y===top) material=x<0 || y<0 || x>155?"e":"k";
        fill(x,y,1,1,material);
      }
    }
    Kastela.terrain(fill);
    Solin.terrain(fill,tile);
    // The Senjska lane kinks between houses, then turns onto the forest path.
    function lane(points,size,code) {
      for (let i=1;i<points.length;i++) {
        const [ax,ay]=points[i-1], [bx,by]=points[i], steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay));
        for (let j=0;j<=steps;j++)
          fill(Math.round(ax+(bx-ax)*j/steps),Math.round(ay+(by-ay)*j/steps),size,size,code);
      }
    }
    lane([[0,48],[-6,44],[-8,32],[-14,28],[-19,22],[-22,21]],2,"s");
    lane([[-22,21],[-26,16],[-28,12],[-26,4],[-20,-4],[-15,-3],[-8,3],[0,7]],2,"b");
    lane([[-30,9],[-31,14],[-28,22],[-22,30],[-16,34]],1,"b");
    // The ridge path forks to the shaded north shore and follows the southern
    // bluffs down to Kašjuni. A second trail continues east along the sea.
    lane([[-26,4],[-31,-3],[-29,-9],[-24,-13],[-27,-18]],2,"b");
    lane([[-32,15],[-33,24],[-30,32],[-26,35],[-27,41]],2,"b");
    lane([[-26,36],[-22,38],[-20,39]],2,"b");
    lane([[-30,32],[-21,29],[-19,22]],1,"b");
    // Three connected walks cross the peninsula: the ridge, the north shore
    // and the southern cliff path. All rejoin at the chapel on the headland.
    lane([[-28,12],[-36,11],[-41,5],[-49,9],[-57,7],[-64,12],[-72,9],[-79,13],[-85,12]],2,"b");
    lane([[-27,-18],[-33,-12],[-40,-6],[-50,-10],[-59,-8],[-69,-3],[-78,2],[-85,12]],2,"b");
    lane([[-27,42],[-33,38],[-41,29],[-50,31],[-58,24],[-65,25],[-73,19],[-82,19],[-85,12]],2,"b");
    lane([[-49,9],[-46,14],[-51,19],[-48,24],[-50,31]],2,"b");
    lane([[-64,12],[-61,16],[-65,21],[-65,25]],2,"b");
    fill(-51,7,7,4,"q"); place("summitMast",-51,7,1,1,"m");
    place("parapet",-49,7,5,1,"w"); place("bench",-46,10,2,1,"m");
    place("islandChapel",-69,20,4,4,"c",1); fill(-69,24,5,2,"q");
    place("ridgeFace",-70,14,9,4,"c",1); place("ridgeFace",-60,17,9,4,"c",2);
    place("ridgeFace",-55,2,10,4,"c",0); place("ridgeFace",-44,19,5,3,"c",3);
    place("islandChapel",-86,8,4,3,"c"); fill(-86,11,5,2,"q");
    place("beachTowels",-62,-11,2,1,null); place("beachTowels",-58,-10,2,1,null);
    place("bikeRack",-57,-8,2,1,"m"); place("parasol",-46,32,1,1,"m",1);
    place("beachTowels",-60,27,2,1,null); place("beachTowels",-58,29,2,1,null);
    for(const [x,y] of [[-54,-8],[-78,18]]) place("bench",x,y,2,1,"m");
    for(let y=-13;y<=38;y+=3) for(let x=-87;x< -35;x+=3) {
      const n=World.noise(x,y,63), px=x+Math.floor(n*2), py=y+Math.floor(World.noise(y,x,44)*2);
      if(tile(px,py)==="g" && n>.19 && (px< -56 || py<23))
        place(n>.91?"seaRock":n>.73?"cypress":"pine",px,py,1,1,n>.91?"c":"t",Math.floor(n*18));
    }
    for(const [x,y,w,d] of [[-33,-8,2,4],[-31,-13,3,4],[-23,-10,3,5],
      [-24,33,4,3]])
      place("karst",x,y,w,d,"c");
    place("bench",-31,-18,2,1,"m"); place("bikeRack",-23,-17,2,1,"m");
    for(const [x,y] of [[-31,-22],[-25,-18]])
      place("beachTowels",x,y,2,1,null);
    for(const [x,y] of [[-32,-28],[-20,-26]])
      place("seaRock",x,y,1,1,null);
    for(const [x,y,l,d,seed] of [
      [-14,5,11,4,201],[-12,12,10,4,205],[-15,19,12,4,209],[-10,25,8,4,213],
      [-16,34,7,3,217],[-6,34,6,4,221]
    ]) terrace(x,y,l,d,seed);
    for(const [x,y] of [[-12,17],[-5,11],[-13,31]]) place("olive",x,y,2,2,"t");
    place("washline",-6,30,5,1,null);
    fill(-6,30,1,1,"m"); fill(-2,30,1,1,"m");
    place("bench",-7,48,2,1,"m");
    fill(-25,18,8,6,"q");
    for(const [x,y,w] of [[-25,23,3],[-20,23,3],[-30,14,3]])
      place("parapet",x,y,w,1,"w");
    place("bench",-24,19,2,1,"m");
    place("islandChapel",-31,7,4,4,"c",1);
    fill(-30,11,4,2,"q");
    for(const [x,y,w,d] of [[-29,17,2,3],[-25,7,4,3],[-26,-2,3,4],[-20,9,2,5],[-22,27,3,2]])
      place("karst",x,y,w,d,"c");
    // The parcel and public approach of the Hotel Marjan construction site.
    fill(-16,44,9,5,"q");
    place("hotelMarjan",-16,44,9,4,"h");
    for(let y=-24;y<=34;y+=3) for(let x=-35;x< -15;x+=3) {
      const px=x+Math.floor(World.noise(x,y)*2), py=y+Math.floor(World.noise(y,x)*2);
      const mix=World.noise(x,y,92);
      if(tile(px,py)==="g" && mix>.18) place(mix>.75?"cypress":"pine",px,py,1,1,"t",px+40);
    }

    // Matejuška's stone arm shelters the fishing boats off the west end of the Riva.
    fill(-12,49,12,4,"k"); fill(-13,49,2,10,"j"); fill(-13,57,12,2,"j");
    for(const x of [-11,-6,-2]) place("bollard",x,58,1,1,"m");
    for(const [x,y,w,v] of [[-10,54,4,0],[-5,55,3,1],[-16,55,2,2]])
      place("boat",x,y,w,1,null,v);
    place("netBasket",-10,50,2,1,"m");
    place("fishCounter",-8,52,2,1,"m");

    const finishRoads=roads({fill,place,tile});
    for(let y=zvoncac.y-2;y<zvoncac.y+2;y++)
      for(let x=zvoncac.x-2;x<zvoncac.x+2;x++)
        if(Math.hypot(x+.5-zvoncac.x,y+.5-zvoncac.y)<2) fill(x,y,1,1,"c");
    place("zvoncacIsland",zvoncac.x-1,zvoncac.y-1,2,2,null);
    // Public sea wall and footway on the outside of the Zvončac road bend.
    for(let x=-54;x<=-29;x++) {
      const edge=shore(x,lower);
      for(let y=edge-2;y<=edge;y++)
        if("egpv".includes(tile(x,y))) fill(x,y,1,1,y===edge?"k":"q");
    }
    // Livanjska meets Vukovarska between FERMAI, Lavčević and the Small Mall lot.
    // Bihaćka runs between them, so FERMAI stands across the street from the
    // rounded Lavčević/NOIR building. The block is tight, so both are drawn a
    // little shallower (regional-art.js squeezes them) and the street is a
    // two-lane asphalt lane with a pavement on its north side, joining Livanjska
    // on the west to the avenue on the east.
    fill(49,-25,10,9,"q");
    place("lavcevicAnnex",51,-30,8,4,"h");
    place("lavcevic",51,-26,8,4,"h");
    // A stepped, boxy block on the bare paving west of Lavčević, ringed with trees.
    place("cubeBlock",45,-28,5,5,"h");
    for(const [x,y,n] of [[44,-27,2],[44,-24,5],[46,-18,4],[49,-18,6]])
      place("streetTree",x,y,1,1,"t",n);
    fill(41,-21,20,3,"r");
    for(let x=43;x<59;x+=3) place("roadDash",x,-20,1,1,null,0);
    fill(49,-9,9,7,"q");
    place("fermai",50,-18,9,4,"h");
    // Vila Plevna (art in marmontova.js) on the island of pavement where Livanjska
    // meets the avenue, beside the trees, with its tower to the street corner.
    place("vilaPlevna",37,-15,3,3,"h");
    // The villas on the tree-lined street along the north side of Đardin.
    fill(49,-9,10,9,"q");
    place("parkVilla",49,-9,5,7,"h",0); place("parkVilla",54,-9,5,7,"h",1);
    for(const [x,v] of [[49,0],[53,1],[57,2]]) place("planeTree",x,-2,1,1,"t",v);
    // Tower and slab in a garden of cypress and pine, with a paved path to the door.
    fill(67,-34,10,6,"g"); fill(67,-28,10,1,"q"); fill(72,-30,2,2,"q");
    place("washingtonBlock",70,-34,6,4,"h");
    for(const [x,y,n] of [[68,-33,0],[69,-31,3],[69,-29,2],[76,-34,4],[76,-32,0],[77,-30,2],
      [77,-34,1],[68,-35,4],[75,-30,8],[70,-30,6]])
      place(n%4===1?"pine":n%4===3?"streetTree":"cypress",x,y,1,1,"t",n*5+2);

    // Two entrances and a level walking route from the HRT forecourt to the pitch.
    // Keep the gaps through the gardens clear to the verges and the school door.
    fill(52,-42,7,1,"q");
    fill(53,-41,3,2,"q");
    fill(59,-43,9,1,"p");
    fill(62,-42,3,1,"p");
    fill(66,-44,2,1,"p");
    for(const [x,y,w,v] of [[51,-41,2,4],[59,-42,2,9],[64,-44,2,11]]) {
      if(Array.from({length:w},(_,i)=>tile(x+i,y)).every(code=>code==="g"))
        place("lavender",x,y,w,1,null,v);
    }
    place("hrtSplit",hrt.x,hrt.y,hrt.w,hrt.d,"h");
    place("bench",55,-40,2,1,"m");
    place("hrtBlueTree",57,-41,1,1,"m");
    place("osManus",59,-48,8,4,"h",0);
    place("koteksPitch",68,-49,9,6,"q",1);
    place("bikeRack",60,-42,2,1,"m");
    place("house",82,-49,3,3,"h",611); place("house",87,-49,3,3,"h",612);
    place("house",92,-49,3,3,"h",613);
    place("cypress",80,-49,1,1,"t",31);

    fill(67,-9,2,1,"q");
    for(let y=-8;y<=0;y++) for(let x=65;x<=81;x++)
      if("pg".includes(tile(x,y))) fill(x,y,1,1,"b");
    place("smallMallFrame",69,-5,10,4,"h");
    place("mallCrane",67,-6,1,1,"c",0);
    place("mallCrane",80,-3,1,1,"c",1);
    place("mallHoarding",65,-8,2,1,"w");
    place("mallHoarding",69,-8,4,1,"w");
    place("mallHoarding",73,-7,4,1,"w");
    place("mallHoarding",77,-6,5,1,"w");
    place("mallHoarding",65,-7,1,8,"w");
    place("mallHoarding",81,-5,1,6,"w");
    place("mallHoarding",66,0,15,1,"w");
    place("mallMaterials",66,-3,2,1,"m");
    place("mallMaterials",79,-5,2,1,"m",1);
    // Poljud lies across the head of the bay (art in poljud.js): a walkable
    // pitch and track, a solid bowl and a paved apron round it.
    {
      const x0=-16,y0=-106,{w,d}=Poljud.size,sx=x0+w/2,sy=y0+d/2;
      for(let y=y0;y<y0+d;y++) for(let x=x0;x<x0+w;x++) fill(x,y,1,1,Poljud.zone(x+.5-sx,y+.5-sy));
      place("poljud",x0,y0,w,d,null);
      // A stone edge along the water on the west side.
      for(let y=-100;y<=-63;y++) if("gv".includes(tile(-18,y))) fill(-18,y,1,1,"k");
      for(const x of [-16,18]) {
        place("bench",x,-63,2,1,"m");
        for(const y of [-104,-69]) place("pine",x,y,1,1,"t",1);
      }
    }
    fill(-18,-61,10,9,"q"); place("islandChapel",-18,-61,4,5,"c");
    place("arnirTower",-14,-61,2,2,"c"); place("house",-11,-61,3,5,"h",236);
    place("olive",-11,-54,2,2,"t");

    // Marina Držića lies between Đardin and Gripe. Low shops on its east
    // pavement frame the open roof and butter-yellow facade of the tower.
    fill(66,-27,10,13,"v");
    place("drzicevaTower",68,-26,6,4,"h");
    place("drzicevaShops",67,-20,5,3,"h",0); place("drzicevaShops",73,-20,3,3,"h",1);
    place("streetTree",60,-25,1,1,"t",5); place("bench",68,-15,2,1,"m");
    place("bikeRack",73,-15,2,1,"m");
    // The museum sits on the inland approach to Marjan, south of the Spinut road.
    fill(-3,-10,21,10,"g"); fill(-2,-4,19,2,"q"); fill(6,-7,3,7,"q");
    place("loggia",2,-10,10,2,"c");
    for(const x of [-3,13]) {
      place("pergola",x,-10,4,6,null);
      for(const dx of [0,3]) for(const dy of [0,5]) fill(x+dx,-10+dy,1,1,"c");
    }
    for(const [x,y,v] of [[1,-7,0],[10,-6,1]]) place("antiquity",x,y,2,1,"c",v);
    place("olive",0,-2,2,2,"t");

    // Gripe stands on level ground (art in east-split.js). The bastioned fortress
    // is one solid footprint with grass round its walls; the gate and its two
    // cannons face a small forecourt, which is the public viewpoint.
    fill(76,-37,27,27,"g");
    place("gripeFortress",76,-37,26,24,"c");
    // Only the star itself is solid: tiles whose centre lies outside the wall
    // foot (by more than a hair) go back to the grass round it, so walkers,
    // cars and thrown charges reach the wall face on every side. The cannons
    // by the gate stay solid (their rectangles are in Demolition's fortItems).
    {
      const T=EastSplit.gripeTrace, cx=89, cy=-25;
      const inside=(u,n)=>{ let c=false; for(let a=0,b=T.length-1;a<T.length;b=a++) {
        const [ua,na]=T[a], [ub,nb]=T[b];
        if((na>n)!==(nb>n) && u<(ub-ua)*(n-na)/(nb-na)+ua) c=!c; } return c; };
      const edge=(u,n)=>Math.min(...T.map((p,i)=>{ const q=T[(i+1)%T.length], dx=q[0]-p[0], dy=q[1]-p[1];
        const t=Math.max(0,Math.min(1,((u-p[0])*dx+(n-p[1])*dy)/(dx*dx+dy*dy)));
        return Math.hypot(u-p[0]-dx*t,n-p[1]-dy*t); }));
      const gun=(u,n)=>n>=8.7 && n<11.4 && u>=1 && u<4.9;
      for(let y=-37;y<-13;y++) for(let x=76;x<102;x++) {
        const u=x+.5-cx, n=y+.5-cy;
        if(!inside(u,n) && edge(u,n)>.3 && !gun(u,n)) fill(x,y,1,1,"g");
      }
    }
    fill(86,-13,7,2,"q");
    place("bench",84,-13,2,1,"m"); place("bench",93,-13,2,1,"m");
    for (const x of [78,98]) place("pine",x,-13,1,1,"t",3);

    // East of Gripe, across the avenue that runs north past the fortress (Ulica
    // Domovinskog rata): Koteks and the Gripe sports hall, as in the real city,
    // where the hall stands about 260 m east of the fortress, between Vukovarska
    // and Matice hrvatske, and the photograph of the crest is taken from the
    // fortress hill. The hall takes the north-east of the block, the stepped
    // KOTEKS terraces the south-west, the slab with the Hajduk crest stands on
    // the avenue facing the fortress, with the balconied block behind it, and the
    // darker twin closes the south-east corner. Paving the block first keeps the
    // lot generator and the east planner off it. Roads and verges are never repainted.
    const pave=(x,y,w,d,code)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!"rv".includes(tile(i,j))) fill(i,j,1,1,code);
    };
    pave(111,-37,35,23,"q");
    place("balconyBlock",113,-37,8,9,"h",0);
    place("hajdukBlock",113,-25,8,8,"h",0);
    place("koteksHall",130,-37,14,9,"h",0);
    place("koteksTerraces",123,-26,13,9,"h",0);
    place("greySlab",138,-25,7,8,"h",0);
    // A street-ball court on the plaza north of the terraces, where the real
    // centre has its outdoor pitches beside the hall.
    place("basketCourt",122,-36,7,4,null,4); fill(122,-35,1,2,"m"); fill(128,-35,1,2,"m");
    for(const [x,y,n] of [[122,-28,2],[128,-28,5],[137,-28,1],[144,-27,7],[121,-17,3],[137,-16,6],[144,-17,0]])
      place("streetTree",x,y,1,1,"t",n);
    for(const [x,y] of [[125,-16],[132,-16],[124,-28]]) place("bench",x,y,2,1,"m");
    place("bikeRack",140,-16,2,1,"m");
    // Where Koteks stood before, north of the old Manuš blocks, there are now plain
    // white apartment blocks on lawns, each with a path to its door.
    pave(62,-67,41,9,"g"); pave(107,-67,28,9,"g");
    // Different widths, depths and setbacks, so the row does not read as one block repeated.
    for(const [x,y,w,d,v] of [[63,-66,8,6,0],[73,-65,7,5,1],[82,-67,9,7,2],[93,-65,6,5,3],[109,-67,7,7,4],[118,-66,7,5,5],[127,-65,7,5,6]]) {
      place("whiteBlock",x,y,w,d,"h",v);
      pave(x+Math.floor(w/2)-1,y+d,2,-59-y-d,"q");
    }
    pave(62,-59,41,1,"q"); pave(107,-59,28,1,"q");
    for(const x of [71,81,91,107,116,125,134]) if(tile(x,-63)==="g") place("cypress",x,-63,1,1,"t",x%5);
    for(const [x,y] of [[70,-60],[99,-60],[115,-60]]) place("bench",x,y,2,1,"m");

    // The full-height Rendićeva slab faces Poljud. Its lower companion
    // stands across the tree-lined residential street and green courts.
    place("kineskiZid",-12,-52,21,3,"h",0);
    place("kineskiZid",-3,-40,14,3,"h",1);
    fill(-8,-43,16,3,"g"); fill(3,-43,2,3,"v");
    for(const x of [-6,7]) place("streetTree",x,-42,1,1,"t",5);
    place("bench",-1,-42,2,1,"m"); place("bikeRack",6,-41,2,1,"m");
    place("busShelter",-10,-43,4,1,"m");
    for(const [x,y,v] of [[28,-60,0],[38,-43,1]])
      place("spinutTower",x,y,4,4,"h",v);
    place("bench",36,-38,2,1,"m");
    place("busShelter",53,-31,4,1,"m");
    place("bikeRack",47,-23,2,1,"m");
    // In Lovret and Manuš each block has a street frontage, a rear garden and side lanes.
    // Reserve the diagonal avenues and landmark courts before subdividing the lots.
    function clear(x,y,w,d) {
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++)
        if(!["p","g"].includes(tile(i,j))) return false;
      return !reservedSites.some(({bounds:[l,t,r,b]})=>x<r && x+w>l && y<b && y+d>t);
    }
    for(let y=-61;y<=-5;y+=9) for(let col=0;col<14;col++) {
      const seed=310+(y+64)*16+col, n=World.noise(col,y,5);
      const x=-12+col*14+Math.floor(n*4)+(y%2?2:0), w=7+Math.floor(n*5);
      if (x+w>118) continue; // East of Gripe, EastSplit.plots places the blocks.
      if (!clear(x,y,w,6)) {
        if(clear(x,y,4,3)) place("house",x,y,4,3,"h",seed);
        else if(clear(x+3,y+4,3,2)) place("gardenBeds",x+3,y+4,3,2,"m",col);
        continue;
      }
      terrace(x,y,w,3+Math.floor(n*2),seed);
      if(n>.65) {
        place("washline",x+1,y+5,5,1,null);
        fill(x+1,y+5,1,1,"m"); fill(x+5,y+5,1,1,"m");
      }
      else if(n>.32) place("olive",x+1,y+4,2,2,"t");
      else place("gardenBeds",x+1,y+4,4,2,"m",col);
    }
    // Small groves occupy leftover triangular blocks alongside the avenues.
    for(let y=-61;y< -3;y+=5) for(let x=46;x<118;x+=7) {
      const n=World.noise(x,y,82), px=x+Math.floor(n*3);
      if(n>.50 && clear(px,y,2,2)) place(n>.76?"cypress":"pine",px,y,1,1,"t",x%13);
    }
    // Lora's arena is north of the stadium. The road east leads into the
    // newer residential and shopping blocks of Brodarica and the rail district.
    fill(23,-88,21,15,"v"); place("northArena",26,-87,16,10,"c");
    for(const x of [26,32,39]) place("bench",x,-77,2,1,"m");
    fill(69,-87,15,14,"q"); place("jokerMall",69,-86,13,9,"h");
    place("bikeRack",70,-75,2,1,"m"); place("cafe",79,-75,3,2,"m",2);
    for(let y=-76;y<-63;y++) for(let x=49;x<63;x++)
      if(tile(x,y)!=="r") fill(x,y,1,1,x===55 || x===56?"v":"g");
    for(const [x,y] of [[50,-76],[59,-74],[50,-66],[60,-67]]) place("streetTree",x,y,1,1,"t",6);
    place("bench",49,-65,2,1,"m");
    // East of Joker: the coloured blocks of Brodarica, joined into one C round
    // a court that opens to the east (art in brodarica.js; the variant lists the
    // joined sides: 1 west, 2 east, 4 north, 8 south). Along the front: green,
    // banded, blue-grey end. Behind: the slate wing and the rose wing.
    pave(84,-86,16,13,"q");
    place("brodaricaSlate",85,-84,4,6,"h",2|8); place("brodaricaRose",89,-85,10,4,"h",1);
    fill(90,-81,8,2,"g");
    place("brodaricaGreen",85,-78,7,4,"h",2|4); place("brodaricaStriped",92,-78,4,3,"h",1|2);
    place("brodaricaEnd",96,-78,3,4,"h",1);
    for(const x of [91,95]) place("bench",x,-79,2,1,"m");
    // Across the road, the two Westgate towers on their plaza: the lower one to
    // the south-west, Dalmatia Tower to the north-east.
    pave(107,-86,24,13,"q");
    place("westgateTower",108,-81,8,6,"h"); place("dalmatiaTower",119,-85,9,7,"h");
    for(const [x,y] of [[110,-84],[115,-85],[129,-80]]) place("streetTree",x,y,1,1,"t",x);
    place("bench",121,-78,2,1,"m"); place("bikeRack",125,-78,2,1,"m");
    // Vary the setbacks and heights by block. Each house fronts a pavement
    // and has a planted rear court with space between the balconies.
    for(const [x,y,w,d,v] of [
      [27,-69,8,4,2],[51,-68,7,5,0],
      [48,-85,8,5,2],[55,-79,6,4,0],[36,-69,5,5,3],[57,-85,5,5,1],
      [74,-100,7,5,1],[84,-98,8,4,3],
      // (The flats that stood at 77,-65 / 92,-67 / 107,-65 / 119,-68 made way for the row of white blocks.)
      [141,-86,8,5,3],[142,-71,8,4,2]
    ]) {
      place(residences[v],x,y,w,d,"h");
      if(tile(x+1,y+d+1)==="g") place("bench",x+1,y+d+1,2,1,"m");
    }
    fill(108,-105,31,11,"v"); place("platformHall",110,-101,11,3,"c");
    place("railBed",109,-104,29,2,"c");
    for(const x of [112,122,132]) place("bench",x,-96,2,1,"m");
    // Fill the spaces between boulevards with community gardens, smaller
    // buildings and pines, keeping the shore open as a continuous footpath.
    for(let y=-109;y< -64;y+=7) for(let x=3;x<150;x+=9) {
      const n=World.noise(x,y,311), px=x+Math.floor(n*3);
      if(!clear(px,y,4,3)) continue;
      if(n>.72) place("gardenBeds",px,y,4,2,"m",x%4);
      else if(n>.35) place(n>.58?"cypress":"pine",px+1,y+1,1,1,"t",x%9);
    }
    // The passenger platforms run beside the ferry gates, on the east side
    // of the inner basin, along Obala kneza Domagoja on the way to Bačvice.
    fill(82,53,8,22,"k"); fill(77,72,10,3,"j"); fill(78,66,7,2,"j");
    place("portAuthority",83,56,4,13,"c"); place("railBed",88,54,2,17,"c");
    place("ferry",72,68,10,3,null); place("bollard",78,73,1,1,"m");
    place("busShelter",83,53,4,1,"m");
    place("bench",84,69,2,1,"m");
    // The eastern waterfront turns around the headland and onto a sheltered sand beach.

    // (Three rows of old stone terraces stood here at 164,1, 162,14 and 160,28. Lokve
    // is a neighbourhood of tall slabs, which east-split.js packs onto this ground,
    // and the police station took the third lot, see stations.js.)
    lane([[156,52],[159,54],[165,53],[170,54],[174,57]],1,"q");
    bacvice({fill,place,tile});
    // The old museum plot now faces the Spinut bus loop and the apartment slabs.
    // Zrinsko-Frankopanska: two schools face the street on the north row, the
    // Industrijska škola and Konzum share the south row.
    fill(14,-45,18,9,"v");
    place("schoolBlock",14,-45,9,5,"h",0); fill(14,-41,9,1,"v");
    place("schoolBlock",23,-45,9,5,"h",1); fill(23,-41,9,1,"v");
    place("schoolBlock",12,-40,9,5,"h",2); fill(12,-36,9,1,"v");
    place("konzum",21,-40,10,3,"h");
    place("bikeRack",21,-37,2,1,"m");
    // Three rows of ordinary houses keep the old town apart from the tall blocks.
    for(const [y,seed] of [[-35,419],[-29,433],[-18,447]])
      for(let x=-9,i=0;x<31;i++) {
        const w=4+Math.floor(World.noise(seed,i,911)*3), mix=World.noise(seed,i,914);
        const free=()=>{
          for(let j=y;j<y+4;j++) for(let k=x-1;k<=x+w;k++) if(!"vgpq".includes(tile(k,j))) return false;
          return true;
        };
        if(x+w>31 || !free()) { x++; continue; }
        fill(x-1,y,w+2,4,"p"); place("house",x,y,w,4,"h",seed+i);
        x+=w+2;
        if(mix>.65) place(mix>.82?"cypress":"olive",x-1,y+3,1,1,"t",Math.floor(mix*40)%5);
      }
    // Pazar leads to the ferry gates along the east side of the old waterfront.
    lane([[75,31],[77,33],[78,35],[78,44],[80,47]],2,"s");
    lane([[81,50],[83,52],[84,54]],2,"k");
    fill(176,27,14,8,"v");
    place("produceHall",177,28,10,4,"h");
    place("bench",176,33,2,1,"m"); place("bikeRack",187,33,2,1,"m");
    CityPlan.build({fill,place,tile,lane,clear});
    Kastela.build({fill,place,tile,lane});
    Solin.build({fill,place,tile,lane,terrace,clear});
    Bunker.build({fill,place,tile});
    finishRoads();
    busStops(place,tile);
  }
  // Bačvice bay and the slope above it. Roads and pavements are never repainted;
  // the people and the surf are painted scenery and block nothing.
  function bacvice({fill,place,tile}) {
    const lay=(x,y,w,d,code,over)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(over.includes(tile(i,j))) fill(i,j,1,1,code);
    };
    // Lawns up the slope and behind the sand.
    lay(160,36,23,14,"g","pg");
    lay(155,55,18,3,"g","pa");
    lay(152,55,3,6,"g","pa");
    lay(152,58,12,8,"a","p");
    for(const [x,y,n] of [[153,57,4],[152,60,7]]) place("tamarisk",x,y,1,1,"t",n);
    // The row on the slope: villa, balcony block and the red house; the glazed
    // offices and two villas behind them.
    place("bacviceVilla",160,45,4,4,"h",0);
    place("bacviceResidence",165,43,5,6,"h");
    place("bacviceRedHouse",170,45,5,4,"h");
    place("bacviceOffices",160,37,5,4,"h");
    place("bacviceVilla",166,36,5,4,"h",2);
    place("bacviceVilla",172,38,4,4,"h",3);
    lay(160,49,23,1,"q","g");
    for(const [x,y,n] of [[161,42,0],[163,43,3],[170,41,1],[171,43,5],[175,42,2],[165,41,4],[170,37,6],
      [172,35,1],[159,35,2]])
      place("pine",x,y,1,1,"t",n);
    // Hotel Park at the north-east corner of the bay (art in bacvice.js): the
    // 1921 block facing the sea over its palm terrace, the white annex to the
    // west, the pool in the garden and a path down to the coast road. The real
    // hotel is 44 × 19 m; here the block is ten tiles by four plus the terrace.
    lay(176,35,12,14,"g","pgq");
    place("hotelPark",177,35,11,7,"h");
    lay(183,42,2,8,"q","g");
    place("hotelParkPool",177,43,4,2,"c");
    for(const [x,y] of [[178,47],[181,45],[186,42]]) if(tile(x,y)==="g") place("palm",x,y,1,1,"t");
    for(const [x,y,n] of [[176,36,3],[176,40,5],[187,37,1],[187,40,4]]) if(tile(x,y)==="g") place("cypress",x,y,1,1,"t",n);
    for(const [x,y,n] of [[164,45,2],[175,46,5],[175,49,1],[164,48,4],[175,41,3]]) place("cypress",x,y,1,1,"t",n);
    // Salt cedars and palms shade the lawn above the beach and the east arm.
    for(const [x,y,n] of [[156,55,1],[160,55,2],[165,55,3],[167,55,5],[170,56,0],[173,57,4],[174,68,1],[177,73,5]])
      place("tamarisk",x,y,1,1,"t",n);
    for(const [x,y] of [[157,55],[162,55],[172,59],[173,68]]) place("palm",x,y,1,1,"t");
    place("bacviceWall",156,56,6,1,"m");
    place("bacviceWall",165,56,6,1,"m");
    place("bacvicePavilion",173,60,4,6,"c");
    place("bench",155,57,2,1,"m");
    for(const [x,y,n] of [[156,61,0],[158,60,1],[160,59,2],[162,60,6],[165,58,3],[167,60,0],[169,59,1],[171,61,2],
      [166,61,5],[170,63,4]]) place("bacviceUmbrellas",x,y,1,1,null,n);
    place("bacviceSunbathers",157,62,4,1,null);
    place("bacviceSunbathers",164,61,5,1,null);
    place("bacviceWalkers",156,58,15,1,null);
    place("bacviceShore",150,56,27,34,null);
    place("bacviceBathers",153,64,19,16,null);
    place("bacvicePicigin",162,65,3,3,null);
  }
  // A shelter beside the kerb at every stop of the yellow buses, on whichever
  // side of the street has paving or grass to spare.
  function busStops(place,tile) {
    const free=(x,y,w,d)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!"pgv".includes(tile(i,j))) return false;
      return true;
    };
    for(const {x,y,angle} of Traffic.busStops()) {
      if(Math.abs(Math.sin(angle))>.2) continue;
      const near=Math.round(x-2);
      const spot=[[near,Math.round(y-3)],[near,Math.round(y+2)],[near,Math.round(y-4)],[near,Math.round(y+3)],
        [near-2,Math.round(y-3)],[near+2,Math.round(y+2)]].find(([sx,sy])=>free(sx,sy,4,1));
      if(spot) place("busShelter",spot[0],spot[1],4,1,"m");
    }
  }
  function district(x,y) {
    if (x>=193) {
      if (y< -38) return "Visoka";
      if (y<14) return x<230?"Kampus":"Smrdečac";
      if (y<57) return x<230?"Split 3":"Mertojak";
      return x<205?"Firule":x<220?"Zenta":x<233?"Trstenik":"Žnjan";
    }
    if(x<0 || y<0 || x>=156) {
      if(y< -63) return x<48?"Lora":x<104?"Brodarica":"Kopilica";
      if (x>=-53 && x< -15 && y>=27 && y<56) return "Meje";
      if (x< -15 && y>=-27 && y<56) return "Marjan";
      if (x<22 && y>=-45 && y<0) return "Spinut";
      if (x<22 && y< -45) return "Poljud";
      if (y< -30) return x<75?"Lovret":"Bol";
      if (y<0) return x<55?"Dobri":x<115?"Manuš":"Gripe";
      return x<0?"Veli Varoš":"Lučac";
    }
  }
  return {sites,streets,roadEligible,build,district,hrt};
})();
