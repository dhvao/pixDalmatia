"use strict";

// Kaptol, Dolac and the main square. Keep new plots and their approaches here.
const Zagreb=(()=>{
  const width=62, height=68, west=0, north=0;
  // Clouds start well beyond the map on the north side. This grass strip
  // gives their feather room to fade behind the Kaptol frontage.
  const northMargin=24;
  const start={x:35.5,y:22.5};
  const arrivalSite={name:"Kaptol",title:"Kaptol · Return to Split",mapLabel:"Flight to Split",activity:"travel",approach:[35,22]};
  const square={name:"Trg bana Jelačića",title:"Trg bana Jelačića · Ban Jelačić Square",
    approach:[22,35],bounds:[3,29,40,45],mapOverview:true};
  const sites=[
    {name:"Zagrebačka katedrala",title:"Zagrebačka katedrala · Zagreb Cathedral",approach:[35,17],bounds:[30,3,41,20]},
    {name:"Crkva sv. Marka",title:"Crkva sv. Marka · St. Mark's Church",approach:[53,11],bounds:[46,1,61,14]},
    {name:"Dolac",title:"Dolac · Open Market",approach:[16,23],bounds:[12,18,23,25]},
    square,
    {name:"Petrinjska",title:"Petrinjska · East Courtyards",approach:[55,50],bounds:[47,28,62,62],mapOverview:true},
    {name:"Praška",title:"Praška · Tram Quarter",approach:[29,54],bounds:[0,45,62,68],mapOverview:true},
    arrivalSite
  ];
  const ground=Array.from({length:height},()=>Array(width).fill("g"));
  const grid=ground.map(row=>row.slice());
  const objects=[];
  function fill(x,y,w,d,code) {
    for(let row=y;row<y+d;row++) {
      ground[row].fill(code,x,x+w);
      grid[row].fill(code,x,x+w);
    }
  }
  function place(type,x,y,w,d,code,variant=0) {
    objects.push({type,x,y,w,d,variant});
    for(let row=y;row<y+d;row++) grid[row].fill(code,x,x+w);
  }

  // Kaptol and the cathedral rise northeast of the market and the square.
  fill(25,3,20,18,"p");
  fill(28,14,15,10,"q");
  fill(33,21,5,5,"q");
  fill(25,17,20,2,"q");
  place("cathedral",30,4,10,12,"c");
  place("kaptolFountain",26,19,3,3,"c");
  place("palace",25,5,4,8,"h",1);
  place("palace",41,5,4,8,"h",2);
  place("stoneGate",30,18,2,2,"j");
  place("stoneGate",39,18,2,2,"j");
  for(const [x,y,v] of [[25,14,1],[44,14,3],[43,22,7],[27,23,2]])
    place("streetTree",x,y,1,1,"t",v);
  for(const [x,y] of [[27,15],[42,16],[29,22],[40,22]]) place("bench",x,y,2,1,"m");
  for(const [x,y] of [[29,17],[41,17],[31,23],[39,23]]) place("lanternPost",x,y,1,1,"m");
  place("waypost",37,23,1,1,"m",1);
  place("maryColumn",36,17,1,1,"c");

  // St. Mark's square on the grass shelf northeast of the close, where the
  // clouds begin: paving first, then the church and its street furniture.
  fill(46,1,15,13,"q");
  place("markoChurch",49,3,10,6,"c");
  for(const [x,y] of [[47,12],[58,12]]) place("streetTree",x,y,1,1,"t",x+y);
  for(const [x,y] of [[50,10],[54,10]]) place("bench",x,y,2,1,"m");
  for(const [x,y] of [[47,9],[60,9]]) place("squareLamp",x,y,1,1,"m");

  // Ilica opens from the west, with Radićeva branching north and Gajeva south.
  // Splavnica and Harmica pass through the northern frontage to Pod zidom.
  fill(0,24,width,28,"p");
  fill(8,14,19,10,"p");
  fill(11,18,12,6,"s");
  fill(13,23,4,3,"s");
  fill(5,23,9,3,"s");
  fill(5,26,2,6,"s");
  fill(14,24,2,7,"s");
  fill(16,24,21,2,"s");
  fill(24,26,2,4,"s");
  fill(37,24,3,8,"s");
  fill(3,32,37,7,"d");
  fill(7,29,33,3,"d");
  fill(32,37,8,2,"d");
  fill(0,38,47,7,"f");
  fill(9,45,3,7,"f");
  fill(28,44,8,8,"f");
  // The south blocks follow the aerial view from Praška to Petrinjska.
  fill(0,52,9,10,"p");
  fill(13,52,30,6,"p");
  fill(26,45,5,23,"s");
  fill(27,45,3,13,"r");
  fill(47,28,15,34,"p");
  fill(47,40,15,4,"r");
  fill(54,44,3,16,"r");
  fill(47,58,15,4,"s");
  fill(9,62,50,4,"p");
  // The tram loop: the eastern pavement becomes a street, the corridors carry
  // the line down to a new southern street, and the old Ilica lanes turn back
  // on themselves around the square.
  fill(43,45,4,7,"f");
  fill(43,52,4,10,"f");
  fill(9,52,3,9,"f");
  fill(9,58,38,4,"f");
  fill(39,42,7,5,"f");
  fill(32,56,8,5,"f");
  fill(40,53,7,5,"f");
  fill(10,56,8,5,"f");
  fill(10,42,7,5,"f");

  for(const y of [19,21]) for(const x of [12,15,18,21])
    place("dolacStand",x,y,2,1,"m");
  for(const [x,y,w,d,style] of [
    [2,18,4,5,"demeter"],[6,18,5,5,"stankovic"],[10,13,5,4,"zivkovic"],
    [15,13,5,4,"kolmar"],[20,13,4,5,"felbinger"],[19,6,4,5,"demeter"],
    [12,7,5,4,"stankovic"],[28,0,6,3,"felbinger"],[37,0,6,4,"demeter"]
  ]) place("frontage",x,y,w,d,"h",style);

  // The north side is an ordered row of distinct street addresses.
  place("nama",0,28,4,7,"h","nama");
  place("frontage",4,26,3,9,"h","stankovicCorner");
  place("frontage",7,26,3,3,"h","demeter");
  place("frontage",10,26,4,3,"h","generali");
  place("popovicHouse",16,26,4,3,"h");
  place("radoHouse",20,26,3,3,"h");
  place("frontage",23,26,4,3,"h","gavella");
  for(let y=26;y<29;y++) grid[y].fill("s",24,26);
  place("frontage",27,26,4,3,"h","kolmar");
  place("frontage",31,25,6,4,"h","baumgartner");

  // Bakačeva separates the north row from the Gradska kavana block.
  // Jurišićeva passes south of the café and the Feller–Stern corner.
  place("savingsBank",40,27,6,7,"h");
  place("frontage",40,34,6,4,"h","feller");
  place("hotelDubrovnik",12,46,8,6,"h");
  place("frontage",20,45,4,7,"h","felbinger");
  place("frontage",24,45,4,7,"h","insurance");
  place("frontage",36,45,7,7,"h","zivkovic");
  place("frontage",0,45,4,7,"h","discountBank");
  place("ilicaTower",5,47,4,4,"h");

  // Street-facing ranges enclose courts, with breaks for walking through.
  for(const [x,y,w,d,style] of [
    [1,53,6,3,"quarterHotel"],[2,57,6,4,"quarterIvory"],
    [13,52,5,3,"quarterService"],[18,52,6,2,"quarterOchre"],
    [23,54,3,4,"quarterRose"],[15,56,7,2,"quarterIvory"],
    [31,47,4,5,"quarterIvory"],[35,52,6,2,"quarterOchre"],
    [39,54,3,3,"quarterHotel"],[31,56,7,2,"quarterRose"],
    [47,31,6,6,"quarterIvory"],[55,32,6,5,"quarterHotel"],
    [48,45,5,3,"quarterRose"],[48,49,2,7,"quarterService"],
    [51,50,3,6,"quarterOchre"],[49,56,5,2,"quarterIvory"],
    [57,45,5,4,"quarterHotel"],[59,49,3,6,"quarterOchre"],
    [57,55,5,3,"quarterRose"],
    [12,62,7,4,"quarterRose"],[20,62,6,4,"quarterIvory"],
    [31,62,6,4,"quarterOchre"],[38,62,7,4,"quarterHotel"],
    [47,62,5,4,"quarterRose"],[53,62,6,4,"quarterIvory"]
  ]) place("frontage",x,y,w,d,"h",style);

  place("cityClock",7,35,1,1,"m");
  place("banPlinth",Jelacic.spawn.x-1.5,Jelacic.spawn.y-1.5,3,3,"c");
  place("mandusevac",34,32,4,4,"c");
  place("tramShelter",17,43,4,1,"m");
  place("tramShelter",10,38,4,1,"m");
  for(const [x,y] of [[8,31],[26,30],[29,37],[36,37]]) place("bench",x,y,2,1,"m");
  for(const [x,y,variant] of [[16,29,0],[17,29,0],[18,29,0],[16,30,0],[18,30,0],
    [20,29,1],[21,29,1],[28,29,1],[31,29,1],[33,29,1],[35,29,1]])
    place("cafeTable",x,y,1,1,"m",variant);
  for(const [x,y] of [[8,33],[13,31],[23,34],[29,31],[33,31],[14,37],[20,37],[26,37],[32,37],[38,36]])
    place("squareLamp",x,y,1,1,"m");
  for(const [x,y] of [[5,24],[38,25],[26,15],[24,17],[44,19],[47,45],[51,48],[56,60],
    [1,62],[6,64],[17,66],[24,66],[33,66],[40,66],[46,65],[50,66],[57,66]]) {
    place("streetTree",x,y,1,1,"t",x+y);
  }
  for(const [x,y] of [[26,53],[30,55],[48,59],[53,46],[60,39],[27,65]])
    place("lanternPost",x,y,1,1,"m");
  for(const [x,y] of [[18,54],[35,54],[50,58],[34,66]])
    place("bench",x,y,2,1,"m");
  place("tramShelter",30,61,4,1,"m");
  place("parkedCar",32,54,1,2,"m",0);
  place("parkedCar",34,54,1,2,"m",1);
  for(const [x,y] of [[11,30],[23,30],[31,30]]) place("flowerStand",x,y,1,1,"m");

  const rows=grid.map(row=>row.join(""));
  const tile=(x,y)=>rows[y]?.[x] ?? " ";
  const walkable=(x,y)=>"dfgpqrsx".includes(tile(x,y));
  // Rubble from demolition.js; see Split.setTiles.
  const pristineRows=rows.slice();
  function setTiles(x,y,w,d,code) {
    for (let row=y;row<y+d;row++) {
      const s=rows[row];
      if (s===undefined) continue;
      const a=Math.max(0,x), b=Math.min(s.length,x+w);
      if (b>a) rows[row]=s.slice(0,a)+code.repeat(b-a)+s.slice(b);
    }
  }
  function restoreTiles() { for (let i=0;i<rows.length;i++) rows[i]=pristineRows[i]; }
  const {canTravel,standingPoint,route}=World.walking({width,walkable});

  // The tram loop. The old Ilica lane turns back on itself: east along the
  // square, down the new eastern corridor, west along the new southern street
  // and back up the passage beside the Ilica tower. Two trams share the ring
  // in the same direction, spaced a little over half a lap apart.
  const laneY=41.50, returnY=60.05, eastX=44.90, westX=10.75;
  const turnA=(x,y,radius,from)=>({length:radius*Math.PI/2,point:s=>{
    const a=from+s/radius;
    return {x:x+Math.cos(a)*radius,y:y+Math.sin(a)*radius,angle:a+Math.PI/2};
  }});
  const line=(x,y,angle,length)=>({length,point:s=>({x:x+Math.cos(angle)*s,y:y+Math.sin(angle)*s,angle})});
  const loop=[
    line(16,laneY,0,eastX-5.25-16),
    turnA(eastX-5.25,46.75,5.25,-Math.PI/2),
    line(eastX,46.75,Math.PI/2,53.25-46.75),
    turnA(eastX-6.8,53.25,6.8,0),
    line(eastX-6.8,returnY,Math.PI, eastX-6.8-17.55),
    turnA(17.55,53.25,6.8,Math.PI/2),
    line(westX,53.25,-Math.PI/2,53.25-46.75),
    turnA(16,46.75,5.25,Math.PI)
  ];
  const loopLength=loop.reduce((sum,segment)=>sum+segment.length,0);

  function trackPoint(segments,distance) {
    let remaining=((distance%loopLength)+loopLength)%loopLength;
    for(const segment of segments) {
      if(remaining<=segment.length) return segment.point(remaining);
      remaining-=segment.length;
    }
    const last=segments.at(-1);
    return last.point(last.length);
  }

  function tramPoses(time) {
    const travel=time*2.75;
    const pose=(id,distance)=>{
      const point=trackPoint(loop,distance);
      return {...point,id,distance,route:loop,direction:1,tram:true};
    };
    // Two trams a little more than half a lap apart, so the one behind can
    // use the wide passing lane by the square when it catches up.
    return [pose(0,travel),pose(1,travel+loopLength*0.55)];
  }

  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const limestone=mat([220,209,180],"ashlar"), cream=mat([238,223,192],"ashlar");
  const slate=mat([83,107,112],"stone"), dark=mat([65,89,97]), gold=mat([213,166,72]);
  const copper=[mat([104,151,115]),mat([122,163,120]),mat([117,158,116])];
  const tileRed=mat([168,96,66],"pantile"), tileRedLit=mat([184,108,74],"pantile");
  const iron=mat([70,84,81]), voidInk=mat([48,59,58]);
  // New stone for the square: pale marble, the reddish andesite of the facade
  // columns, bronze, statue white, market red and glass.
  const marble=mat([228,220,201],"ashlar"), andesite=mat([151,110,102]);
  const bronze=mat([122,102,66]), statue=mat([230,222,204]);
  const canopyRed=mat([178,74,60]), awning=mat([205,107,83]);
  const glass=mat([133,168,175]), waterTeal=mat([86,152,160]);
  // Glazed roof tiles for St. Mark's: the chequer field, green and gilt bands.
  // The real roof reads as red, blue and white glazed tiles, not red and cream,
  // so the field needs a blue glaze alongside the red one.
  const tileGreen=mat([74,128,88],"pantile"), tileGold=mat([212,164,74],"pantile");
  const tileWhite=mat([238,232,216],"pantile"), glazeRed=mat([176,82,60],"pantile");
  const glazeBlue=mat([92,124,178],"pantile");

  function streets(mesh) {
    const granite=mat([143,134,118],"ashlar"), setts=mat([153,145,128],"pavers");
    const groove=mat([46,57,62]), steel=mat([158,172,175]);
    const stripe=(x,y,w,d,m)=>box(mesh,x,y,.052,w,d,.017,m);
    // Broad stone bands across the warm paving follow the squares in the photo.
    for(const y of [32.15,35.05,37.65]) stripe(22,y,35.9,.22,granite);
    for(let x=7;x<40;x+=3.8) stripe(x,35.03,.20,5.43,granite);
    stripe(23.5,29.10,32.8,.22,granite);
    stripe(23.5,30.85,32.8,.16,granite);
    stripe(24,38.85,28,.14,cream);
    stripe(20,42.65,18,.14,cream);
    for(const x of [9.8,10.3,10.8,11.3]) {
      for(const y of [39.04,42.66]) stripe(x,y,.25,.40,marble);
    }
    for(const x of [27.25,27.75,28.25,28.75,29.25,29.75]) {
      stripe(x,52.55,.23,.72,marble);
      stripe(x,57.35,.23,.72,marble);
    }
    for(const y of [40.35,40.90,41.45,42,42.55,43.10]) stripe(55.5,y,.75,.22,marble);
    for(const x of [31.2,32.05,32.9,33.75,34.6,35.45,36.3,37.15]) stripe(x,55.1,.038,1.0,limestone);
    for(const segment of loop) {
      const steps=Math.ceil(segment.length/.52);
      for(let i=0;i<steps;i++) {
        const a=segment.point(i*segment.length/steps);
        const b=segment.point((i+1)*segment.length/steps);
        if(a.x<0 || b.x>width || b.y>height) continue;
        const edge=(p,offset,z)=>[p.x-Math.sin(p.angle)*offset,p.y+Math.cos(p.angle)*offset,z];
        const strip=(left,right,z,m)=>{
          surface(mesh,[edge(a,left,z),edge(b,left,z),edge(b,right,z),edge(a,right,z)],m);
        };
        strip(-.87,.87,.057,setts);
        for(const rail of [-.52,.52]) {
          strip(rail-.10,rail+.10,.069,groove);
          strip(rail-.031,rail+.075,.078,steel);
        }
      }
    }
  }

  function tramModel({distance,route,direction}) {
    const mesh=[];
    const blue=mat([27,111,207]), lower=mat([22,62,127]), blueLit=mat([54,155,231]);
    const windows=mat([35,74,108]), reflection=mat([126,183,211]), roof=mat([152,180,192]);
    const headlight=mat([255,233,170]), tailLight=mat([213,68,47]);
    for(const part of [-1,0,1]) {
      const point=trackPoint(route,distance+part*2.12*direction);
      const {x,y}=point;
      if(x<0 || x>width || y>height) continue;
      const angle=point.angle+(direction===1?0:Math.PI);
      const c=Math.cos(angle),s=Math.sin(angle);
      const block=(u,v,z,l,w,h,m)=>box(mesh,x+c*u-s*v,y+s*u+c*v,z,l,w,h,m,1,angle);
      block(0,0,.12,1.87,1.27,.30,lower);
      block(0,0,.36,2.02,1.42,1.12,blue);
      block(0,0,1.47,1.89,1.30,.15,blueLit);
      block(0,0,1.64,1.20,.73,.12,roof);
      for(const side of [-1,1]) {
        for(const u of [-.61,0,.61]) {
          block(u,side*.714,.83,.49,.035,.48,windows);
          block(u,side*.735,1.19,.43,.018,.085,reflection);
        }
        block(0,side*.725,.51,1.98,.025,.08,blueLit);
        for(const u of [-.62,.62]) block(u,side*.46,.09,.32,.29,.27,voidInk);
      }
      if(part) {
        block(part*.99,0,.39,.32,1.29,1.00,blue);
        block(part*1.16,0,.84,.044,1.07,.48,windows);
        block(part*1.19,0,1.37,.04,.58,.12,voidInk);
        block(part*1.22,0,1.40,.03,.47,.05,gold);
        for(const side of [-.40,.40]) block(part*1.18,side,.53,.05,.20,.12,part>0?headlight:tailLight);
        const joint=trackPoint(route,distance+part*1.06*direction);
        box(mesh,joint.x,joint.y,.36,.48,1.16,1.08,voidInk,1,joint.angle);
      } else {
        block(0,0,1.75,.81,.22,.10,iron);
        block(.18,0,1.85,.12,.12,.34,iron);
        block(.18,0,2.19,.14,.72,.07,iron);
      }
    }
    return mesh;
  }
  function cathedral(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    const at=(u,n,z)=>[cx+u,cy+n,z];
    const block=(u,n,z,l,span,h,m)=>box(mesh,...at(u,n,z),l,span,h,m);
    function lancet(u,n,z,width,height,material,side=0) {
      const p=(offset,rise)=>side?at(u,n-offset*side,z+rise):at(u+offset,n,z+rise);
      const r=width/2, spring=height*.66;
      surface(mesh,[p(r,0),p(-r,0),p(-r,spring),p(r,spring)],material);
      surface(mesh,[p(r,spring),p(-r,spring),p(0,height),p(0,height)],material);
    }
    // A robed saint: socle, body and head, used for the facade statues.
    function figure(u,n,z,s=1,m=statue) {
      block(u,n,z,.34*s,.26*s,.10*s,cream);
      block(u,n,z+.10*s,.21*s,.15*s,.58*s,m);
      block(u,n,z+.68*s,.13*s,.12*s,.13*s,m);
    }
    block(0,-.13,.05,w-.24,d-.24,.24,limestone);
    block(0,-.90,.29,6.35,8.55,4.68,limestone);
    block(0,-4.45,.29,5.42,2.45,4.42,limestone);

    // The reference shows the cathedral after its copper reroofing.
    function copperSlope(side,lowU,highU,lowZ,highZ,north,south) {
      const sheets=Math.ceil((south-north)*2);
      for(let i=0;i<sheets;i++) {
        const a=north+(south-north)*i/sheets, b=north+(south-north)*(i+1)/sheets;
        const panel=[at(side*lowU,a,lowZ),at(side*lowU,b,lowZ),at(side*highU,b,highZ),at(side*highU,a,highZ)];
        surface(mesh,side>0?panel:panel.reverse(),copper[i%copper.length]);
      }
    }
    for(const side of [-1,1]) {
      copperSlope(side,3.29,0,4.96,7,-5.51,3.58);
      copperSlope(side,4.80,3.175,3.14,4.30,-5.28,3.48);
    }
    // A slim ridge course caps the two slopes.
    block(0,-.965,6.96,.16,9.09,.10,slate);
    // Gable ends close the roof over the nave.
    surface(mesh,[at(3.29,3.58,4.96),at(-3.29,3.58,4.96),at(0,3.58,7.00),at(0,3.58,7.00)],cream);
    surface(mesh,[at(-3.29,-5.51,4.96),at(3.29,-5.51,4.96),at(0,-5.51,7.00),at(0,-5.51,7.00)],limestone);

    for(const side of [-1,1]) {
      block(side*3.73,-.90,.29,1.91,8.60,2.93,limestone);
      for(const end of [-1,1]) {
        const n=end<0?-5.20:3.40;
        const outer=at(side*4.685,n,3.22), inner=at(side*3.175,n,3.22);
        const peak=at(side*3.175,n,4.30);
        const gable=side===end?[outer,inner,peak,peak]:[inner,outer,peak,peak];
        surface(mesh,gable,limestone);
      }
      for(const n of [-4.4,-2.6,-.8,1,2.8]) {
        block(side*4.68,n,.28,.42,.38,2.63,cream);
        block(side*4.73,n,.31,.53,.56,.69,cream);
        lancet(side*3.18,n+.65,3.35,.66,.88,dark,side);
      }
      for(const n of [-3.55,-1.75,.05,1.85]) lancet(side*4.693,n,1.10,.67,1.35,dark,side);
    }

    block(0,4.06,.29,4.56,1.62,4.68,cream);
    const front=4.882;
    // The west portal steps through three pointed orders, the way Bollé's
    // facade does, with the saints standing in the niches beside the door.
    lancet(0,front,.33,2.36,2.83,limestone);
    lancet(0,front+.01,.335,2.02,2.60,cream);
    lancet(0,front+.02,.34,1.69,2.37,dark);
    block(0,front+.043,.35,.061,.05,1.65,gold);
    for(const side of [-1,1]) figure(side*1.72,front+.05,.31,1.42);
    const rose=(u,z)=>at(u,front+.026,z);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6, b=(i+1)*Math.PI/6;
      surface(mesh,[rose(0,3.61),rose(.63*Math.cos(b),3.61+.63*Math.sin(b)),
        rose(.63*Math.cos(a),3.61+.63*Math.sin(a)),rose(0,3.61)],i%2?dark:slate);
    }
    for(const side of [-1,1]) figure(side*1.72,front+.05,2.28,1.0);
    surface(mesh,[at(2.25,front,4.95),at(-2.25,front,4.95),at(0,front,6.39),at(0,front,6.39)],cream);
    // The gable carries the Beyer relief: the Virgin and Child flanked by
    // angels carrying the ribbons, in gilded bronze against the cream stone.
    box(mesh,cx,cy+front+.03,5.10,.30,.06,.52,gold);
    box(mesh,cx,cy+front+.035,5.62,.14,.05,.14,gold);
    for(const side of [-1,1]) {
      box(mesh,cx+side*.44,cy+front+.03,5.02,.18,.06,.42,gold);
      box(mesh,cx+side*.44,cy+front+.035,5.44,.10,.05,.10,gold);
      box(mesh,cx+side*.24,cy+front+.03,5.30,.16,.05,.09,gold);
    }
    for(const side of [-1,1]) {
      const u=side*3.08, n=4.00;
      block(u,n,.29,2.77,3.37,6.72,limestone);
      for(const z of [.44,2.95,5.01,6.90]) block(u,n,z,2.88,3.46,.12,cream);
      for(const offset of [-.85,.85]) block(u+offset,n+1.60,.45,.22,.23,6.61,cream);
      for(const z of [1.05,3.30,5.29]) lancet(u,n+1.695,z,z>5?1.15:.72,1.40,dark);
      // A bronze clock with gilded hands sits high on each tower front.
      const clockN=n+1.70;
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5, b=(i+1)*Math.PI/5;
        surface(mesh,[at(u,clockN,6.63),at(u+.19*Math.cos(b),clockN,6.63+.19*Math.sin(b)),
          at(u+.19*Math.cos(a),clockN,6.63+.19*Math.sin(a)),at(u,clockN,6.63)],bronze);
      }
      box(mesh,cx+u,cy+clockN+.012,6.55,.035,.02,.14,gold);
      box(mesh,cx+u+.05,cy+clockN+.012,6.62,.10,.02,.03,gold);
      // Tiered neo-Gothic spire: a steep pyramid, then a slender needle and a
      // gold cross, with small pinnacles holding the corners.
      lathe(mesh,cx+u,cy+n,7.00,[[0,1.42],[.24,1.42],[.40,1.20],[.90,1.02]],8,cream);
      lathe(mesh,cx+u,cy+n,7.86,[[0,1.04],[1.02,.86],[2.10,.55],[3.30,.26],[4.10,.07]],8,cream);
      lathe(mesh,cx+u,cy+n,11.92,[[0,.10],[.52,.045]],8,cream);
      for(const du of [-.94,.94]) for(const dn of [-1.14,1.14]) {
        lathe(mesh,cx+u+du,cy+n+dn,6.93,[[0,.26],[.34,.26],[.52,.17],[1.32,.05]],6,limestone);
        block(u+du,n+dn,8.22,.05,.05,.24,gold);
      }
      block(u,n,12.40,.07,.07,.62,gold);
      block(u,n,12.62,.36,.074,.068,gold);
    }
  }

  // Crkva sv. Marka on the grass shelf above Kaptol: a Romanesque hall church
  // under an almost vertical roof of glazed chequer tiles, two heraldic shields
  // on the south slope, a polygonal apse and the tall bell tower with its
  // copper cap standing beside the choir, as in the aerial reference.
  function markoChurch(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    const wall=mat([232,224,204],"ashlar"), trim=mat([246,240,222],"ashlar");
    const naveL=7.0, naveD=4.6, eaves=3.9, ridge=7.25, half=2.45;
    const at=(u,v,z)=>[cx+u,cy+v,z];
    const block=(u,v,z,l,s,h,m)=>box(mesh,...at(u,v,z),l,s,h,m);

    // Plinth, hall walls and the cornice under the eaves.
    block(0,0,.05,naveL+.34,naveD+.34,.30,limestone);
    block(0,0,.29,naveL,naveD,eaves-.29,wall);
    block(0,0,eaves-.12,naveL+.16,naveD+.16,.14,trim);

    // Buttresses and lancets along the south face; a plain wall to the north.
    for(const u of [-3.5,-1.75,0,1.75,3.5]) block(u,naveD/2+.10,.29,.40,.28,eaves-.50,trim);
    for(const u of [-2.62,-.87,.87,2.62]) {
      if(Math.abs(u+.87)<.01) continue; // the middle bay carries the side portal
      block(u,naveD/2+.02,1.10,.48,.07,1.34,voidInk);
      block(u,naveD/2+.04,2.40,.60,.06,.10,trim);
    }

    // A side portal on the south wall between the two middle buttresses, so
    // the church has an entrance from the square as well as the west front.
    // It is a projecting porch: solid jambs and a gable cap read from every
    // angle, unlike flat wall quads which vanish edge-on.
    block(-1.42,naveD/2+.42,.33,.26,.50,2.10,limestone);
    block(-.32,naveD/2+.42,.33,.26,.50,2.10,limestone);
    block(-.87,naveD/2+.42,.33,.84,.44,1.90,voidInk);
    block(-.87,naveD/2+.66,.35,.05,.06,1.36,gold);
    surface(mesh,[at(-1.60,naveD/2+.18,2.43),at(-.14,naveD/2+.18,2.43),at(-.87,naveD/2+.18,3.05),at(-.87,naveD/2+.18,3.05)],limestone);
    surface(mesh,[at(-.87,naveD/2+.68,3.05),at(-.14,naveD/2+.68,2.43),at(-1.60,naveD/2+.68,2.43),at(-.87,naveD/2+.68,3.05)],limestone);
    surface(mesh,[at(-1.60,naveD/2+.18,2.43),at(-.87,naveD/2+.18,3.05),at(-.87,naveD/2+.68,3.05),at(-1.60,naveD/2+.68,2.43)],cream);
    surface(mesh,[at(-.87,naveD/2+.18,3.05),at(-.14,naveD/2+.18,2.43),at(-.14,naveD/2+.68,2.43),at(-.87,naveD/2+.68,3.05)],cream);

    // The steep slopes: a glazed red, blue and white chequer over the whole
    // field, laid as one layer of quads so no two surfaces fight for the same
    // depth. In the reference the tiles run in diagonal bands of three colours.
    const nu=16, nv=5;
    function slope(side) {
      for(let i=0;i<nu;i++) for(let j=0;j<nv;j++) {
        const u0=-3.6+7.2*i/nu, u1=-3.6+7.2*(i+1)/nu;
        const p=(u,t)=>at(u,side*t*half,ridge-(ridge-eaves)*t);
        // Diagonal bands step by one row per column, so the colour runs down the
        // slope in stripes as the real glaze does. The border keeps a tighter
        // two-colour chequer to frame the field.
        const border=i<2||i>=nu-2||j===nv-1;
        const band=(i+j)%3;
        const m=border?((i+j)%2?tileWhite:glazeRed)
          :band===0?glazeRed:band===1?tileWhite:glazeBlue;
        surface(mesh,side>0?[p(u0,j/nv),p(u1,j/nv),p(u1,(j+1)/nv),p(u0,(j+1)/nv)]
          :[p(u0,(j+1)/nv),p(u1,(j+1)/nv),p(u1,j/nv),p(u0,j/nv)],m);
      }
    }
    slope(1); slope(-1);
    block(0,0,ridge-.04,7.3,.24,.16,tileRedLit);
    block(0,half,eaves-.18,7.3,.12,.20,tileRedLit);
    block(0,-half,eaves-.18,7.3,.12,.20,tileRedLit);

    // Gable ends close the hall; the west one carries the door and a rose.
    surface(mesh,[at(-3.5,-naveD/2,eaves),at(-3.5,naveD/2,eaves),at(-3.5,0,ridge),at(-3.5,0,ridge)],wall);
    surface(mesh,[at(3.5,naveD/2,eaves),at(3.5,-naveD/2,eaves),at(3.5,0,ridge),at(3.5,0,ridge)],wall);
    function pointed(u,off,width,height,z0,m) {
      const p=(v,z)=>at(u-off,v,z);
      surface(mesh,[p(-width/2,z0),p(width/2,z0),p(width/2,z0+height*.62),p(-width/2,z0+height*.62)],m);
      surface(mesh,[p(-width/2,z0+height*.62),p(width/2,z0+height*.62),p(0,z0+height),p(0,z0+height)],m);
    }
    pointed(-3.5,.02,1.94,2.72,.33,limestone);
    pointed(-3.5,.03,1.62,2.44,.335,cream);
    pointed(-3.5,.04,1.30,2.16,.34,voidInk);
    block(-3.54,0,.35,.06,.05,1.62,gold);
    for(const v of [-.95,.95]) pointed(-3.5,.02,.42,1.05,4.55,voidInk);
    const rose=(u,z)=>at(-3.52,u,z);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4, b=(i+1)*Math.PI/4;
      surface(mesh,[rose(0,6.05),rose(.40*Math.cos(b),6.05+.40*Math.sin(b)),
        rose(.40*Math.cos(a),6.05+.40*Math.sin(a)),rose(0,6.05)],i%2?dark:slate);
    }
    block(-3.5,0,ridge,.08,.08,.52,gold);
    block(-3.5,0,ridge+.22,.34,.07,.06,gold);

    // The heraldic shields ride the south slope: the Croatian chequer and a
    // white shield with a dark charge, each framed in gilt or red.
    function shield(u0,t0,cols,rows,pick,border) {
      const sw=.155, st=.088;
      const p=(u,t)=>at(u,t*half,ridge-(ridge-eaves)*t+.06);
      // A plain cream backing plate sits under the arms first. Without it the
      // chequer shows through the shield and the heraldry dissolves into it.
      // It needs its own lift, below the tiles but clear of the roof plane.
      const q=(u,t)=>at(u,t*half,ridge-(ridge-eaves)*t+.03);
      surface(mesh,[q(u0-.10,t0-.10),q(u0+cols*sw+.10,t0-.10),
        q(u0+cols*sw+.10,t0+rows*st+.10),q(u0-.10,t0+rows*st+.10)],tileWhite);
      for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
        const edge=i===0||j===0||i===cols-1||j===rows-1;
        surface(mesh,[p(u0+i*sw,t0+j*st),p(u0+(i+1)*sw,t0+j*st),
          p(u0+(i+1)*sw,t0+(j+1)*st),p(u0+i*sw,t0+(j+1)*st)],edge?border:pick(i,j));
      }
    }
    shield(-1.62,.30,4,5,(i,j)=>(i+j)%2?tileWhite:glazeRed,tileGold);
    shield(.78,.30,4,5,(i,j)=>((j===2&&i>0&&i<3)||((i===1||i===2)&&j===1))?voidInk:tileWhite,glazeRed);
    // A frieze of glazed diamonds runs along the south eaves.
    const diamond=(u,t)=>at(u,t*half,ridge-(ridge-eaves)*t+.05);
    for(let k=0;k<15;k++) {
      const u=-3.4+k*.46;
      surface(mesh,[diamond(u,.84),diamond(u+.23,.92),diamond(u,1.0),diamond(u-.23,.92)],
        k%2?tileGreen:tileGold);
    }

    // The polygonal apse with its banded conical roof closes the east end,
    // set clear of the nave so its cone stands free against the paving.
    const au=4.35;
    lathe(mesh,cx+au,cy,.05,[[0,1.62],[3.4,1.58]],8,wall);
    lathe(mesh,cx+au,cy,3.45,[[0,1.72],[.18,1.72]],8,trim);
    lathe(mesh,cx+au,cy,3.60,[[0,1.86],[1.15,1.16]],8,glazeRed);
    lathe(mesh,cx+au,cy,4.75,[[0,1.17],[1.55,.12]],8,tileGreen);
    lathe(mesh,cx+au,cy,6.30,[[0,.09],[.26,.045]],8,gold);
    block(cx+au,cy,6.56,.06,.06,.40,gold);
    block(cx+au,cy+1.55,1.30,.40,.06,.90,voidInk);
    box(mesh,cx+au+1.15,cy+1.15,1.30,.70,.06,.90,voidInk,1,-Math.PI/4);

    // The bell tower rises from the choir behind the hall, on the north side as
    // in the reference photo. Standing it on the south side put its 14-unit shaft
    // between the camera and the west front, hiding the door and the rose window.
    const tu=2.0, tv=-3.3;
    block(tu,tv,.05,2.6,2.6,.30,limestone);
    block(tu,tv,.29,2.3,2.3,10.36,wall);
    for(const z of [3.0,5.4,7.8]) block(tu,tv,z,2.44,2.44,.12,trim);
    for(const du of [-1.05,1.05]) for(const dv of [-1.05,1.05])
      block(tu+du,tv+dv,.29,.30,.30,10.36,trim);
    // Belfry: tall lancet openings on all four faces between the pilasters.
    for(const [du,dv,rot] of [[0,1.16,0],[0,-1.16,0],[1.16,0,Math.PI/2],[-1.16,0,Math.PI/2]]) {
      box(mesh,cx+tu+du,cy+tv+dv,8.85,.62,.07,1.40,voidInk,1,rot);
      box(mesh,cx+tu+du*1.02,cy+tv+dv*1.02,10.22,.74,.06,.10,trim,1,rot);
    }
    block(tu,tv,10.65,2.62,2.62,.18,trim);
    lathe(mesh,cx+tu,cy+tv,10.83,[[0,1.02],[.92,.96]],8,wall);
    for(const [du,dv] of [[0,.98],[0,-.98],[.98,0],[-.98,0]])
      box(mesh,cx+tu+du,cy+tv+dv,11.15,.34,.06,.62,voidInk);
    // The cap is a Baroque onion dome, not a cone: the radius swells past the
    // base to a bulb, necks in sharply, then runs up a slender spire to an orb.
    lathe(mesh,cx+tu,cy+tv,11.75,[[0,1.06],[.30,1.24],[.62,1.28],[.95,1.18],
      [1.25,.92],[1.50,.62],[1.72,.40]],10,copper[1]);
    lathe(mesh,cx+tu,cy+tv,13.47,[[0,.42],[.22,.46],[.48,.44],[.72,.34],
      [.95,.22],[1.15,.13]],10,copper[2]);
    lathe(mesh,cx+tu,cy+tv,14.62,[[0,.14],[.18,.16],[.34,.13],[.46,.07]],8,gold);
    block(cx+tu,cy+tv,15.08,.06,.06,.40,gold);
    block(cx+tu,cy+tv,15.24,.28,.06,.05,gold);
  }

  function fountain(mesh,{x,y,w,d}) {
    const cx=x+w/2,cy=y+d/2;
    lathe(mesh,cx,cy,.05,[[0,1.40],[.16,1.40],[.30,1.25]],12,limestone);
    lathe(mesh,cx,cy,.35,[[0,1.19],[.04,1.18]],12,mat([76,146,155]));
    lathe(mesh,cx,cy,.42,[[0,.37],[.18,.37],[.22,.19],[1.72,.13],[1.82,.27],[2.03,.06]],12,gold);
  }

  // A Kaptol chapter palace: plastered walls on a stone socle, arched window
  // rows and a hipped tile roof, matching the residential range in the photo.
  function palace(mesh,{x,y,w,d,variant:v}) {
    const cx=x+w/2,cy=y+d/2, h=4.32, eaves=h+.14;
    const plaster=v%2?mat([232,214,180],"stucco"):mat([224,203,166],"stucco");
    box(mesh,cx,cy,.05,w-.04,d-.04,.30,limestone);
    box(mesh,cx,cy,.30,w-.06,d-.06,h-.30,plaster);
    box(mesh,cx,cy,h-.12,w+.02,d+.02,eaves-h+.12,cream);
    // Hipped roof with a short ridge.
    const rx=Math.max(0,(w-d)/2), ry=Math.max(0,(d-w)/2);
    const l=[cx-rx,cy-ry,eaves+1.05], r=[cx+rx,cy+ry,eaves+1.05];
    const a=[cx-w/2-.12,cy-d/2-.12,eaves], b=[cx+w/2+.12,cy-d/2-.12,eaves];
    const c=[cx+w/2+.12,cy+d/2+.12,eaves], e=[cx-w/2-.12,cy+d/2+.12,eaves];
    if(w>=d) {
      surface(mesh,[a,b,r,l],tileRed); surface(mesh,[b,c,r,r],tileRed);
      surface(mesh,[c,e,l,r],tileRed); surface(mesh,[e,a,l,l],tileRed);
    } else {
      surface(mesh,[a,b,l,l],tileRed); surface(mesh,[b,c,r,l],tileRed);
      surface(mesh,[c,e,r,r],tileRed); surface(mesh,[e,a,l,r],tileRed);
    }
    box(mesh,cx,cy,eaves+1.0,rx*2+.1,ry*2+.1,.10,tileRedLit,1.1);
    // Arched windows on the square-facing sides, two storeys deep.
    function windows(axis,count) {
      const span=axis==="south"?w:d;
      for(let i=0;i<count;i++) {
        const u=span*((i+.5)/count-.5);
        for(const z of [1.02,2.72]) {
          if(axis==="south") {
            box(mesh,cx+u,cy+d/2+.015,z,.42,.06,.62,voidInk);
            box(mesh,cx+u,cy+d/2+.03,z+.60,.56,.05,.10,cream);
          } else {
            box(mesh,cx+w/2+.015,cy+u,z,.06,.42,.62,voidInk);
            box(mesh,cx+w/2+.03,cy+u,z+.60,.05,.56,.10,cream);
          }
        }
      }
    }
    windows("south",Math.max(2,Math.floor(w)));
    windows("east",Math.max(2,Math.floor(d)));
    // A chimney keeps the roofline varied.
    const sx=cx+(v%2?.24:-.28)*w, sy=cy-.16*d;
    box(mesh,sx,sy,eaves+.55,.34,.34,.94,plaster);
    box(mesh,sx,sy,eaves+1.47,.46,.46,.12,tileRed);
  }

  // The Stone Gate towers flanking the close: round shafts with conical caps.
  function stoneGate(mesh,{x,y,w,d}) {
    const cx=x+w/2,cy=y+d/2;
    lathe(mesh,cx,cy,.05,[[0,1.02],[.34,1.02],[.42,.88],[3.30,.80]],10,limestone);
    for(const z of [1.20,2.42]) lathe(mesh,cx,cy,z,[[0,.86],[.14,.86]],10,cream);
    lathe(mesh,cx,cy,3.30,[[0,.98],[.20,.98],[.30,.84],[.52,.84]],10,cream);
    lathe(mesh,cx,cy,3.78,[[0,.94],[.90,.52],[2.02,.10],[2.30,.03]],10,tileRed);
    lathe(mesh,cx,cy,6.02,[[0,.09],[.30,.045]],8,gold);
    // A slit window faces the square.
    box(mesh,cx,cy+.81,1.86,.16,.06,.52,voidInk);
  }

  const facades={
    stankovic:{wall:[212,164,146],trim:[254,220,201],height:5.25,bays:4,roof:"hip",side:3},
    stankovicCorner:{wall:[190,115,100],trim:[245,222,198],height:5.25,bays:3,roof:"mansard",side:3},
    nama:{wall:[220,215,196],trim:[244,235,212],height:6.1,bays:4,roof:"hip",side:3},
    discountBank:{wall:[191,182,155],trim:[232,218,187],height:5.1,bays:4,roof:"mansard",face:1,side:3},
    quarterIvory:{wall:[213,195,173],trim:[240,221,196],height:5.1,bays:5,roof:"hip",face:3,side:0,canopy:null},
    quarterOchre:{wall:[204,163,118],trim:[236,208,167],height:4.75,bays:4,roof:"hip",face:0,canopy:[106,115,87]},
    quarterRose:{wall:[198,153,133],trim:[249,215,184],height:4.95,bays:5,roof:"hip",face:3,side:0,canopy:[133,74,62]},
    quarterHotel:{wall:[212,215,207],trim:[232,230,219],height:5.65,bays:5,roof:"flat",face:0,side:3,
      canopy:[94,106,111],roofCover:mat([159,170,174],"stone")},
    quarterService:{wall:[188,179,162],trim:[221,208,179],height:3.45,bays:3,roof:"flat",canopy:null},
    demeter:{wall:[245,193,125],trim:[255,230,178],height:4.05,bays:3,roof:"hip"},
    generali:{wall:[190,198,190],trim:[229,227,210],height:6.0,bays:4,roof:"flat"},
    gavella:{wall:[247,199,102],trim:[255,235,182],height:5.0,bays:3,roof:"mansard",passage:true},
    kolmar:{wall:[195,201,185],trim:[241,235,216],height:5.5,bays:3,roof:"mansard",bay:true},
    baumgartner:{wall:[219,145,100],trim:[253,215,175],height:5.6,bays:6,roof:"mansard",bay:true},
    feller:{wall:[186,205,215],trim:[233,229,218],height:5.9,bays:4,roof:"flat",face:2},
    felbinger:{wall:[227,166,148],trim:[250,218,192],height:4.2,bays:3,roof:"hip",face:1},
    insurance:{wall:[234,183,111],trim:[248,218,164],height:5.05,bays:3,roof:"hip",face:1,bay:true},
    zivkovic:{wall:[187,209,204],trim:[243,233,214],height:4.95,bays:5,roof:"mansard",face:1,bay:true}
  };

  function townhouseRoof(mesh,{x,y,w,d},eaves,mansard=false) {
    const rim=(inset,z)=>[[x+inset,y+inset,z],[x+w-inset,y+inset,z],
      [x+w-inset,y+d-inset,z],[x+inset,y+d-inset,z]];
    const base=rim(.015,eaves);
    const crown=mansard?rim(.53,eaves+.96):
      [[x+w*.24,y+d/2,eaves+.86],[x+w*.76,y+d/2,eaves+.86],
        [x+w*.76,y+d/2,eaves+.86],[x+w*.24,y+d/2,eaves+.86]];
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      surface(mesh,[base[i],base[j],crown[j],crown[i]],i===2?tileRedLit:tileRed);
    }
    if(mansard) {
      surface(mesh,crown,dark);
      for(const u of [x+w*.23,x+w*.77]) {
        box(mesh,u,y+d-.45,eaves+.42,.48,.46,.42,cream);
        box(mesh,u,y+d-.216,eaves+.48,.29,.05,.27,voidInk);
        box(mesh,u,y+d-.45,eaves+.81,.55,.53,.09,tileRedLit);
      }
    }
  }

  function frontage(mesh,plot) {
    const {x,y,w,d,variant}=plot;
    const {wall,trim,height:h,bays,roof,face=0,side,bay,passage,canopy,roofCover=slate}=facades[variant];
    const plaster=mat(wall,"stucco"), stone=mat(trim,"ashlar"), shop=mat([65,92,91]);
    const cx=x+w/2, cy=y+d/2;
    if(passage) {
      for(const u of [x+.49,x+w-.49]) box(mesh,u,cy,.05,.98,d-.03,1.88,plaster);
      box(mesh,cx,cy,1.93,w-.03,d-.03,h-1.93,plaster);
    } else {
      box(mesh,cx,cy,.05,w-.04,d-.04,h-.05,plaster);
      box(mesh,cx,cy,.05,w-.02,d-.02,.24,stone);
    }
    box(mesh,cx,cy,h-.16,w+.025,d+.025,.20,stone);
    if(roof!=="flat") townhouseRoof(mesh,plot,h+.045,roof==="mansard");
    else box(mesh,cx,cy,h+.04,w-.42,d-.42,.15,roofCover);

    function elevation(f,count,detailed) {
      const span=f%2===0?w:d;
      const detail=(u,z,wide,tall,material,depth=.055,offset=0)=>{
        const out=.021+offset;
        if(f===0) box(mesh,cx+u,y+d+out,z,wide,depth,tall,material);
        else if(f===1) box(mesh,cx+u,y-out,z,wide,depth,tall,material);
        else if(f===2) box(mesh,x-out,cy+u,z,depth,wide,tall,material);
        else box(mesh,x+w+out,cy+u,z,depth,wide,tall,material);
      };
      const step=(span-.18)/count;
      if(!passage || f%2!==0) detail(0,1.52,span,.115,stone,.13);
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)/2)*step;
        const windowWidth=step*(roof==="flat"?.67:.48);
        if(!(passage && f%2===0 && i===Math.floor(count/2))) {
          detail(u,.25,step*.78,.94,shop);
          detail(u,1.26,step*.87,.12,stone);
          detail(u,.28,.056,.88,stone,.065,.026);
        }
        const floors=h>4.6?[1.89,2.91,3.93]:[1.93,2.91];
        for(const z of floors) {
          detail(u,z,windowWidth+.16,.71,stone,.085);
          detail(u,z+.065,windowWidth,.54,voidInk,.035,.047);
          detail(u,z+.10,.047,.47,glass,.039,.065);
          detail(u,z-.04,windowWidth+.23,.095,stone,.13,.018);
        }
        if(detailed && roof!=="flat") {
          detail(u,2.53,windowWidth+.20,.10,stone,.14,.012);
          if(bay && (i===0 || i===count-1)) {
            detail(u,1.73,step*.91,.19,stone,.36,.10);
            detail(u,1.91,step*.78,.27,iron,.07,.27);
          }
        }
      }
      if(detailed) {
        if(!passage && canopy!==null) {
          const color=canopy ?? (variant.startsWith("stankovic")?[141,68,64]:variant==="baumgartner"?[109,130,84]:[169,88,63]);
          detail(0,1.39,span-.26,.13,mat(color),.52,.21);
        }
        for(const u of [-span/2+.15,span/2-.15]) detail(u,1.62,.12,h-1.81,stone,.12);
      }
    }
    elevation(face,bays,true);
    for(const f of [0,2,3]) if(f!==face) elevation(f,Math.max(2,Math.round((f===0?w:d)/1.2)),f===side);

    if(passage) {
      const front=y+d+.05;
      // The open Harmica passage runs beneath Gavella's upper floors.
      for(const u of [-1.02,1.02]) box(mesh,cx+u,front,.05,.16,.21,1.54,stone);
      for(let i=0;i<8;i++) {
        const theta=(i+.5)*Math.PI/8;
        box(mesh,cx+Math.cos(theta)*1.04,front,1.47+Math.sin(theta)*.43,.29,.23,.17,stone);
      }
    }
  }

  function nama(mesh,plot) {
    frontage(mesh,plot);
    const {x,y,w,d}=plot;
    const stone=mat([244,235,212],"ashlar"), dome=mat([88,113,121]), blue=mat([38,83,130]);
    const front=y+d;
    for(const cx of [x+.64,x+w-.64]) {
      const cy=front-.65;
      box(mesh,cx,cy,5.79,1.13,1.14,.83,stone);
      box(mesh,cx,front-.064,6.13,.44,.09,.40,voidInk);
      lathe(mesh,cx,cy,6.62,[[0,.59],[.17,.59],[.39,.48],[.57,.28],[.65,.12]],12,dome);
      box(mesh,cx,cy,7.27,.08,.08,.19,iron);
    }
    box(mesh,x+w/2,front+.068,4.64,w-1.24,.17,.35,blue);
    for(const u of [x+1.27,x+w-1.27]) box(mesh,u,front+.075,1.62,.15,.21,4.18,stone);
  }

  function ilicaTower(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    const lobby=mat([65,99,110]), tower=mat([90,133,146]), mullion=mat([174,196,194]);
    const floorHeight=.58, floors=14, upperHeight=floors*floorHeight;
    const lobbyTop=1.23, roof=lobbyTop+upperHeight;
    const shaftWidth=w-.72, shaftDepth=d-.62;
    box(mesh,cx,cy,.05,w-.04,d-.04,.15,slate);
    box(mesh,cx,cy,.20,shaftWidth+.28,shaftDepth+.28,lobbyTop-.20,lobby);
    box(mesh,cx,cy,lobbyTop,shaftWidth,shaftDepth,upperHeight,tower);
    for(let floor=0;floor<floors;floor++) {
      box(mesh,cx,cy,lobbyTop+floor*floorHeight,shaftWidth+.05,shaftDepth+.05,.055,mullion);
    }
    for(const offset of [-1.05,-.525,0,.525,1.05]) {
      for(const side of [-1,1]) {
        box(mesh,cx+offset,cy+side*shaftDepth/2,lobbyTop,.048,.065,upperHeight,mullion);
        box(mesh,cx+side*shaftWidth/2,cy+offset,lobbyTop,.065,.048,upperHeight,mullion);
        box(mesh,cx+offset,cy+side*(shaftDepth+.28)/2,.20,.055,.055,.98,mullion);
        box(mesh,cx+side*(shaftWidth+.28)/2,cy+offset,.20,.055,.055,.98,mullion);
      }
    }
    box(mesh,cx,cy,roof,shaftWidth+.10,shaftDepth+.10,.13,slate);
  }

  function savingsBank(mesh,plot) {
    const {x,y,w,d}=plot, cx=x+w/2, cy=y+d/2;
    const wall=mat([234,197,139],"stucco"), recess=mat([62,91,92]);
    const bands=mat([252,221,168],"ashlar"), brass=mat([177,128,52]);
    box(mesh,cx,cy,.05,w-.04,d-.04,5.25,wall);
    box(mesh,cx,cy,.05,w+.035,d+.035,.22,bands);
    for(const z of [1.57,3.93,5.16]) box(mesh,cx,cy,z,w+.11,d+.11,.13,bands);
    townhouseRoof(mesh,plot,5.32,true);
    function cafeFace(count,span,block,awning=true) {
      const step=(span-.22)/count;
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)/2)*step;
        block(u,.28,step*.76,.99,recess,.07,0);
        block(u,1.15,step*.84,.17,brass,.12,.035);
        for(const z of [1.93,2.95,4.14]) {
          block(u,z,step*.61,.76,bands,.085,0);
          block(u,z+.08,step*.51,.57,recess,.05,.055);
          block(u,z+.15,.045,.45,cream,.05,.073);
        }
      }
      if(awning) block(0,1.37,span-.20,.12,canopyRed,.56,.25);
      block(0,3.76,span*.78,.12,brass,.08,.045);
    }
    cafeFace(6,d,(u,z,wide,tall,m,depth,out)=>box(mesh,x-.028-out,cy+u,z,depth,wide,tall,m));
    cafeFace(5,w,(u,z,wide,tall,m,depth,out)=>box(mesh,cx+u,y+d+.028+out,z,wide,depth,tall,m));
    cafeFace(6,d,(u,z,wide,tall,m,depth,out)=>box(mesh,x+w+.028+out,cy+u,z,depth,wide,tall,m),false);
  }

  // The Popović House (1905, Baranyai): a pale Secession front carrying
  // Meštrović's polychromed ceramic relief of the villagers, on the north
  // side of the square toward Splavnica and the Dolac steps.
  function popovicHouse(mesh,plot) {
    const {x,y,w,d}=plot;
    const cx=x+w/2, cy=y+d/2, h=4.95, front=cy+d/2+.035;
    box(mesh,cx,cy,.05,w-.02,d-.02,.30,marble);
    box(mesh,cx,cy,.30,w-.05,d-.05,h-.30,mat([222,155,105],"stucco"));
    box(mesh,cx,cy,h-.12,w+.03,d+.03,.16,cream);
    // Full-height white pilasters divide the bays, as on the real house.
    for(const p of [-1.1,0,1.1]) box(mesh,cx+p,front,.30,.12,.07,h-.60,statue);
    // Irregular Secession windows: tall centre bay, shorter flanks.
    for(const [p,ww,z,hh] of [[0,.56,1.05,.92],[-1.1,.42,1.05,.78],[1.1,.42,1.05,.78],
      [0,.50,2.62,.72],[-1.1,.36,2.62,.62],[1.1,.36,2.62,.62]]) {
      box(mesh,cx+p,front,z,ww,.06,hh,voidInk);
      box(mesh,cx+p,front+.005,z+hh,ww+.14,.05,.08,cream);
    }
    // The Meštrović relief: a glazed ceramic panel of standing villagers in
    // greens, ochres and blues set into the facade under the cornice.
    box(mesh,cx,front+.02,3.62,2.30,.06,1.02,mat([196,186,160],"stucco"));
    const glaze=[mat([86,116,92]),mat([172,138,74]),mat([92,112,128]),mat([148,96,72])];
    for(let i=0;i<5;i++) {
      const p=(i-2)*.42;
      box(mesh,cx+p,front+.05,3.70,.20,.05,.56,glaze[i%4]);
      box(mesh,cx+p,front+.05,4.26+.02*(i%2),.14,.05,.14,glaze[(i+2)%4]);
    }
    townhouseRoof(mesh,plot,h+.05);
    const peach=mat([222,157,109],"stucco");
    lathe(mesh,x+.35,front-.12,1.78,[[0,.50],[.19,.60],[1.66,.58],[1.74,.53]],10,peach);
    box(mesh,x+.34,front+.435,2.11,.52,.06,.89,glass);
    box(mesh,x+.34,front+.46,2.12,.055,.045,.86,cream);
    box(mesh,x+.33,front+.35,1.94,.86,.26,.12,iron);
    for(const v of [y+.60,y+1.40,y+2.20]) for(const z of [.49,1.88,3.24]) {
      box(mesh,x-.022,v,z,.065,.53,.66,cream);
      box(mesh,x-.066,v,z+.06,.04,.39,.51,glass);
      box(mesh,x-.090,v,z-.02,.09,.62,.067,limestone);
    }
    for(const u of [x+.78,x+2.02,x+3.19]) {
      box(mesh,u,front,.28,.65,.10,.76,glass);
      box(mesh,u,front+.22,1.08,.77,.49,.12,canopyRed);
    }
  }

  // The Rado House (1905, Bastl), built for the dentist Dr Eugen Rado: white
  // Secession walls with the Asklepi and Higija figures and the stone dogs
  // watching from the cornice.
  function radoHouse(mesh,plot) {
    const {x,y,w,d}=plot;
    const cx=x+w/2, cy=y+d/2, h=4.95, front=cy+d/2+.035;
    box(mesh,cx,cy,.05,w-.02,d-.02,.30,marble);
    box(mesh,cx,cy,.30,w-.05,d-.05,h-.30,mat([236,230,214],"stucco"));
    box(mesh,cx,cy,h-.12,w+.03,d+.03,.16,cream);
    // An oriel window leans out over the pavement on the left bay.
    box(mesh,cx-1.0,cy+d/2+.16,2.30,.72,.40,.90,mat([236,230,214],"stucco"));
    box(mesh,cx-1.0,cy+d/2+.30,2.42,.50,.14,.62,glass);
    for(const [p,ww] of [[-.2,.52],[.9,.44]]) {
      box(mesh,cx+p,front,1.05,ww,.06,.80,voidInk);
      box(mesh,cx+p,front+.005,1.85,ww+.14,.05,.08,cream);
      box(mesh,cx+p,front,2.62,ww,.06,.66,voidInk);
    }
    // The cornice figures: two healed staff-bearers and the pair of dogs.
    for(const p of [-.9,.9]) {
      box(mesh,cx+p,front,h+.04,.16,.14,.34,statue);
      box(mesh,cx+p,front,h+.38,.10,.10,.10,statue);
    }
    for(const p of [-.35,.35]) {
      box(mesh,cx+p,front+.06,h+.04,.20,.24,.16,mat([120,112,100]));
      box(mesh,cx+p,front+.20,h+.16,.10,.10,.10,mat([120,112,100]));
    }
    box(mesh,cx,front+.02,h-.42,w-.30,.06,.10,andesite);
    townhouseRoof(mesh,plot,h+.05,true);
    for(const u of [x+.58,x+1.50,x+2.42]) {
      box(mesh,u,front,.25,.62,.11,.68,glass);
      box(mesh,u,front+.13,.99,.82,.29,.11,slate);
    }
  }

  // Hotel Dubrovnik on the corner of Gajeva: Sunko's 1929 hotel-department
  // store. The lower floors are clean Art Deco stone with the bronze Mercury
  // from the old Hatz palace set above the third floor, an expressionist
  // tower carries the roofline, and the 1982 wing runs along Gajeva behind a
  // blue mirrored glass front with rounded corners.
  function hotelDubrovnik(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    const stone=mat([224,218,202],"ashlar"), band=mat([210,202,184]);
    const mirror=mat([96,124,148]), frame=mat([168,178,186]);
    // The 1929 block: five stone storeys toward the square, set to the north
    // of the plot so the 1982 wing can run along Gajeva behind it.
    const bz=cy-.55, bd=d-1.50;
    box(mesh,cx,cy,.05,w-.02,d-.02,.30,marble);
    box(mesh,cx,bz,.30,w-.05,bd,5.10,stone);
    // Art Deco window bands with strong vertical piers on the square face.
    const front=bz-bd/2-.03;
    for(const z of [1.10,2.30,3.50]) {
      box(mesh,cx,front,z,w-1.1,.06,.62,voidInk);
      box(mesh,cx,front-.005,z+.62,w-1.0,.05,.07,band);
    }
    for(let i=0;i<=5;i++) box(mesh,cx+(i/5-.5)*(w-1.0),front,1.00,.10,.08,3.20,band);
    box(mesh,cx,front,.34,w-.30,.07,.60,band);
    box(mesh,cx,bz,5.22,w+.01,bd+.08,.14,cream);
    // Mercury, the god of trade carried over from the Hatz palace, in bronze
    // above the third-floor windows of the square face.
    box(mesh,cx-.85,front-.05,4.30,.16,.10,.36,bronze);
    box(mesh,cx-.85,front-.05,4.66,.10,.09,.10,bronze);
    box(mesh,cx-1.01,front-.05,4.34,.05,.08,.30,gold);
    box(mesh,cx-.69,front-.05,4.34,.05,.08,.30,gold);
    // From the square the building reads from its north-east, so the Art
    // Deco banding wraps the east flank as well, piers and all.
    const ex=cx+(w-.05)/2+.03;
    for(const z of [1.10,2.30,3.50]) {
      box(mesh,ex,bz,z,.06,bd-1.1,.62,voidInk);
      box(mesh,ex+.005,bz,z+.62,.05,bd-1.0,.07,band);
    }
    for(const p of [-.8,0,.8]) box(mesh,ex,bz+p,1.00,.08,.10,3.20,band);
    // The expressionist tower rises behind the parapet, wearing the band
    // where the illuminated "Hotel Milinov" sign used to read across town.
    box(mesh,cx+.9,bz-.15,5.36,w-2.8,bd-.70,1.54,stone);
    box(mesh,cx+.9,bz-.15-(bd-.70)/2-.02,5.62,w-3.2,.06,.46,mat([150,120,86]));
    box(mesh,cx+.9+(w-2.8)/2+.02,bz-.15,5.62,.06,bd-.90,.46,mat([150,120,86]));
    box(mesh,cx+.9,bz-.15,6.90,w-2.6,bd-.50,.16,cream);
    box(mesh,cx+.9,bz-.15,7.06,.5,.5,.42,stone);
    // The 1982 wing along Gajeva: full-height blue mirror glass with slim
    // aluminium frames, reflecting the old stone back at the street.
    const wingDepth=1.32, wingBack=y+d, wz=wingBack-wingDepth/2;
    box(mesh,cx,wz,.30,w-.06,wingDepth,6.10,mirror);
    for(const du of [-1,1])
      box(mesh,cx+du*(w/2-.20),wz+.10,.30,.36,1.00,6.10,mirror);
    for(const p of [-2.4,-1.6,-.8,0,.8,1.6,2.4])
      box(mesh,cx+p,wingBack+.02,.35,.07,.06,5.95,frame);
    for(const z of [1.7,3.1,4.5,5.9]) {
      box(mesh,cx,wingBack+.02,z,w-.1,.06,.07,frame);
      box(mesh,x+w,wz,z,.06,wingDepth,.07,frame);
    }
    box(mesh,x+w,wz,.35,.06,.07,5.95,frame);
    box(mesh,cx,wz,6.40,w+.01,wingDepth+.02,.14,frame);
    // Kavana Dubrovnik keeps the corner: a bronze-toned canopy over the door
    // on the square face.
    box(mesh,cx+2.2,front-.30,.95,1.30,.60,.10,bronze);
  }

  // The white four-faced clock marks the Ilica entrance.
  function cityClock(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,.05,.82,.82,.16,marble);
    for(const dx of [-.19,.19]) for(const dy of [-.19,.19])
      box(mesh,cx+dx,cy+dy,.21,.09,.09,2.74,cream);
    box(mesh,cx,cy,2.92,.72,.72,.78,cream);
    box(mesh,cx,cy,3.70,.76,.76,.09,slate);
    for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
      const point=(u,v,z)=>[cx+u*Math.cos(angle)-v*Math.sin(angle),
        cy+u*Math.sin(angle)+v*Math.cos(angle),z];
      const face=Array.from({length:12},(_,i)=>point(.29*Math.cos(i*Math.PI/6),.371,3.30+.29*Math.sin(i*Math.PI/6)));
      for(let i=0;i<12;i++) surface(mesh,[face[(i+1)%12],face[i],point(0,.371,3.30),point(0,.371,3.30)],slate);
      box(mesh,...point(0,.385,3.16),.037,.04,.17,statue,1,angle);
      box(mesh,...point(.075,.385,3.305),.18,.04,.034,statue,1,angle);
    }
  }

  function squareLamp(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5;
    const painted=mat([226,226,213]);
    lathe(mesh,cx,cy,.05,[[0,.22],[.18,.16],[.40,.087],[2.71,.062]],8,painted);
    box(mesh,cx,cy,2.5,.82,.06,.068,painted);
    for(const [dx,z] of [[-.35,2.52],[0,2.77],[.35,2.52]]) {
      lathe(mesh,cx+dx,cy,z,[[0,.077],[.125,.136],[.30,.104]],8,cream);
      lathe(mesh,cx+dx,cy,z+.30,[[0,.125],[.09,.09],[.16,.02]],8,painted);
    }
  }

  function cafeTable(mesh,{x,y,variant}) {
    const cx=x+.5,cy=y+.5;
    const cloth=variant?cream:mat([191,54,89]), underside=variant?limestone:mat([218,82,107]);
    box(mesh,cx,cy,.05,.08,.08,2.08,iron);
    lathe(mesh,cx,cy,.56,[[0,.32],[.065,.32]],8,limestone);
    for(const n of [-.31,.31]) {
      box(mesh,cx+n,cy+.27,.05,.19,.22,.39,bronze);
      box(mesh,cx+n,cy+.35,.36,.19,.06,.26,bronze);
    }
    lathe(mesh,cx,cy,1.91,[[0,.54],[.085,.54]],8,underside);
    lathe(mesh,cx,cy,1.995,[[0,.54],[.20,.065]],8,cloth);
  }

  function tramShelter(mesh,{x,y,w,d}) {
    const cx=x+w/2,cy=y+d/2;
    box(mesh,cx,cy,.05,w-.12,.78,.15,limestone);
    for(const offset of [-1.64,0,1.64])
      box(mesh,cx+offset,cy+.24,.20,.065,.075,1.82,slate);
    box(mesh,cx,cy+.24,.54,3.23,.05,1.28,glass);
    box(mesh,cx,cy,2.02,3.62,.82,.11,slate);
    box(mesh,cx-.67,cy+.06,.58,1.55,.29,.10,marble);
    box(mesh,cx+1.34,cy-.22,1.53,.52,.07,.29,slate);
  }

  function banPlinth(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    const patina=mat([68,90,79]);
    box(mesh,cx,cy,.05,2.30,2.30,.26,marble);
    box(mesh,cx,cy,.31,1.72,1.72,1.42,marble);
    box(mesh,cx,cy+d/2*.66,.62,.92,.06,.72,patina);
    box(mesh,cx,cy,1.73,1.92,1.92,Jelacic.pedestalHeight-1.73,cream);
  }

  // Manduševac: the round sunken fountain of the square, its stone rim above
  // the water, a jet at the centre and an iron railing around the basin.
  function mandusevac(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    lathe(mesh,cx,cy,.05,[[0,1.53],[.27,1.53]],16,marble);
    lathe(mesh,cx,cy,.32,[[0,1.34],[.018,1.34]],16,waterTeal);
    for(let i=0;i<16;i++) {
      const point=(j,r)=>[cx+Math.cos(j*Math.PI/8)*r,cy+Math.sin(j*Math.PI/8)*r,.46];
      surface(mesh,[point(i,1.33),point(i,1.54),point(i+1,1.54),point(i+1,1.33)],cream);
    }
    lathe(mesh,cx,cy,.33,[[0,.095],[.66,.07],[.98,.038]],8,mat([172,219,222]));
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4, mid=a+Math.PI/8;
      box(mesh,cx+Math.cos(a)*1.66,cy+Math.sin(a)*1.66,.05,.10,.10,.56,iron);
      box(mesh,cx+Math.cos(mid)*1.53,cy+Math.sin(mid)*1.53,.46,1.24,.05,.05,iron,1,mid+Math.PI/2);
    }
  }

  // A Dolac market stand: trestle table piled with produce under a red parasol.
  function dolacStand(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    const table=w-.15;
    box(mesh,cx,cy,.60,table,.74,.10,mat([152,120,86],"earth"));
    box(mesh,cx,cy,.05,table-.16,.60,.55,mat([120,96,70],"earth"));
    const crates=[canopyRed,mat([126,160,94]),gold,mat([196,120,70])];
    for(let i=0;i<4;i++)
      box(mesh,cx+(i-1.5)*table/4,cy,.70,table*.19,.44,.22,crates[i]);
    box(mesh,cx,cy,.05,.08,.08,2.05,iron);
    lathe(mesh,cx,cy,1.90,[[0,w*.68],[.22,w*.64],[.62,.06]],8,canopyRed);
    lathe(mesh,cx,cy,2.50,[[0,.05],[.10,.03]],8,gold);
  }

  // The gilded Virgin column of Fernkorn stands in front of the cathedral,
  // four angels bearing the ribbons around the shaft.
  function maryColumn(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,.05,.92,.92,.22,marble);
    lathe(mesh,cx,cy,.27,[[0,.48],[.18,.48],[.30,.34]],8,marble);
    lathe(mesh,cx,cy,.57,[[0,.15],[1.70,.12]],8,gold);
    lathe(mesh,cx,cy,2.27,[[0,.19],[.10,.24]],8,gold);
    box(mesh,cx,cy,2.37,.16,.14,.40,gold);
    box(mesh,cx,cy,2.77,.09,.09,.09,gold);
    box(mesh,cx,cy,3.02,.04,.04,.26,gold);
    box(mesh,cx,cy,3.12,.16,.04,.04,gold);
    for(const [du,dv] of [[-.30,-.30],[.30,-.30],[-.30,.30],[.30,.30]]) {
      box(mesh,cx+du,cy+dv,.86,.14,.14,.10,gold);
      box(mesh,cx+du,cy+dv,.96,.10,.10,.30,gold);
      box(mesh,cx+du,cy+dv,1.26,.07,.07,.07,gold);
    }
  }

  function build() {
    const mesh=[];
    box(mesh,width/2,height/2,-.69,width,height,.37,mat([125,120,99],"earth"));
    const apron=Array.from({length:northMargin},(_,row)=>Array.from({length:width},
      (_,x)=>noise(Math.floor(x/3),Math.floor(row/3)+31)<.22?"i":"g"));
    Dalmatia.ground(mesh,apron,west,north-northMargin,{shoreline:false});
    Dalmatia.ground(mesh,ground,west,north,{shoreline:false});
    streets(mesh);
    for(const prop of objects) {
      const from=mesh.length;
      draw(prop);
      prop.faces=[from,mesh.length];
    }
    function draw(prop) {
      if(prop.type==="cathedral") cathedral(mesh,prop);
      else if(prop.type==="kaptolFountain") fountain(mesh,prop);
      else if(prop.type==="palace") palace(mesh,prop);
      else if(prop.type==="stoneGate") stoneGate(mesh,prop);
      else if(prop.type==="frontage") frontage(mesh,prop);
      else if(prop.type==="nama") nama(mesh,prop);
      else if(prop.type==="ilicaTower") ilicaTower(mesh,prop);
      else if(prop.type==="savingsBank") savingsBank(mesh,prop);
      else if(prop.type==="tramShelter") tramShelter(mesh,prop);
      else if(prop.type==="parkedCar") mesh.push(...Traffic.model({
        x:prop.x+prop.w/2,y:prop.y+prop.d/2,angle:-Math.PI/2,vehicle:"car",length:1.52,width:.70,paint:prop.variant
      }));
      else if(prop.type==="squareLamp") squareLamp(mesh,prop);
      else if(prop.type==="cafeTable") cafeTable(mesh,prop);
      else if(prop.type==="popovicHouse") popovicHouse(mesh,prop);
      else if(prop.type==="radoHouse") radoHouse(mesh,prop);
      else if(prop.type==="hotelDubrovnik") hotelDubrovnik(mesh,prop);
      else if(prop.type==="cityClock") cityClock(mesh,prop);
      else if(prop.type==="banPlinth") banPlinth(mesh,prop);
      else if(prop.type==="mandusevac") mandusevac(mesh,prop);
      else if(prop.type==="dolacStand") dolacStand(mesh,prop);
      else if(prop.type==="maryColumn") maryColumn(mesh,prop);
      else if(prop.type==="markoChurch") markoChurch(mesh,prop);
      else Dalmatia.draw(mesh,prop);
    }
    return mesh;
  }

  function roomAt(x,y) {
    for(const site of sites) {
      if(!site.bounds) continue;
      const [l,t,r,b]=site.bounds;
      if(x>=l && x<r && y>=t && y<b) return site;
    }
    return arrivalSite;
  }

  const mapColors={...Split.mapColors,g:"#8ca589",q:"#e0caa6",d:"#ddc19a",c:"#a4896b"};
  const [squareX,squareY]=square.approach;
  const squareEntrance={x:squareX+.5,y:squareY+.5};
  return {width,height,west,north,rows,objects,setTiles,restoreTiles,tile,walkable,canTravel,standingPoint,route,roomAt,start,sites,mapColors,build,
    projectileModel:shot=>Items.groundModel(shot),
    squareEntrance,tramPoses,tramModel,tramLoopLength:loopLength,
    encounter:{kinds:{jelacic:Jelacic.kind},create:Jelacic.create},enemyModel:Jelacic.model,
    sightGrid:{walkable:(x,y)=>walkable(x,y) ||
      (Math.abs(x+.5-Jelacic.spawn.x)<=1 && Math.abs(y+.5-Jelacic.spawn.y)<=1)},
    sunShadows:mesh=>Dalmatia.sunShadows(mesh,width,height,west,north),
    paperTone:Split.paperTone,background:"#738c7e",cloudMargin:{north:northMargin},
    mapName:"Zagreb map",regionName:"ZAGREB"};
})();
