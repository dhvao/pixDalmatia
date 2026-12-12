"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const read = name => fs.readFileSync(path.join(root, "dist", name), "utf8");
const context = vm.createContext({ Math });
for (const name of ["world.js","stretch.js","items.js","combat.js","dalmatia.js","grgur.js","sphinx.js","kerum.js","works.js","hvar.js","sailing.js","kastela.js",
  "regional-art.js","details.js","east-split.js","koteks.js","bacvice.js","brodarica.js","gaje-bulata.js","marmontova.js","port.js","cementara.js","solin.js","trenerka.js","bunker.js","traffic.js","city-plan.js","poljud.js","neighbourhoods.js","priko.js","graffiti.js","stations.js","split.js","air-response.js","emergency.js","jelacic.js","zagreb.js","house.js","aviation.js","demolition.js","blackhole.js","news.js","air-patrol.js","canadair.js"])
  vm.runInContext(read(name), context, {filename:name});
const [c,world,city,sailing] = vm.runInContext("[Combat, World, Split, Sailing]",context);
// A legal diagonal requires two open side cells, so cardinal flood fill suffices.
function reachableFromStart(area,arrival=area.start) {
  const start={x:Math.floor(arrival.x),y:Math.floor(arrival.y)};
  assert(area.walkable(start.x,start.y),"Arrival must be on walkable ground");
  const cells=new Set([start.y*area.width+start.x]), frontier=[start];
  for (let i=0;i<frontier.length;i++) {
    for (const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      const x=frontier[i].x+dx, y=frontier[i].y+dy, id=y*area.width+x;
      if (!area.walkable(x,y) || cells.has(id)) continue;
      cells.add(id);
      frontier.push({x,y});
    }
  }
  return cells;
}
function checkMesh(mesh,label) {
  assert(mesh.length>0,label+" has no visible faces");
  for (const face of mesh) {
    assert.equal(face.vertices.length,4,label+" face must have four vertices");
    assert(face.vertices.every(v=>v.length===3 && v.every(Number.isFinite)),label+" invalid vertex");
    assert(face.material?.color.length===3 && Number.isFinite(face.light),label+" invalid material or light");
    assert(["stone","brick","cliff","water","fine","grass","earth","brook","ashlar","pavers","adriatic","stucco","pantile"].includes(face.material.texture),label+" unknown texture");
  }
}
// Rows beyond the bay are written as authored; Y moves them with the map.
const Y=vm.runInContext("Stretch",context).y;
const cityTiles=reachableFromStart(city);
if (!process.argv[2]) assert(city.width===361 && city.height===449+130+vm.runInContext('Hvar.DY',context),"The east coast and Kaštela must fit the default map");
for (const [x,y,code] of [[0,-51,"h"],[3,-39,"h"],[5,-45,"r"],[2,-84,"g"],
  [-30,-22,"e"],[163,59,"a"]]) {
  assert.equal(city.tile(x,y),code,"Unexpected Split landmark surface at "+x+","+y);
}
assert(city.canTravel({x:2.5,y:-62.5},{x:2.5,y:-74.5}),"Poljud south tunnel must lead onto the pitch");
assert.equal(city.tile(10,-84),"o","Poljud track should be marked on the map");
assert(city.walkable(10,-84),"Poljud's running lanes should be walkable");
assert(city.walkable(140,84),"The Outer Mole's eastern quay should be walkable");
assert.equal(city.roomAt(140.5,84.5).name,"Outer Mole","The southern quay should keep its land name");
assert.equal(city.roomAt(165.5,87.5).name,"Adriatic Sea","Water beyond the mole should retain its sea name");
for(let y=76;y<=82;y++) {
  assert.match(city.rows[y-city.north].slice(153-city.west,191-city.west),/^~+$/,
    "The water in front of Bačvice must stay open");
}
// Several ports can share one shore (Hvar has five): count each landmass once.
const islands=[...new Map(sailing.ports.slice(1).map(p=>{
  const tiles=reachableFromStart(city,p.land);
  return [Math.min(...tiles),tiles];
})).values()];
const allLand=new Set([...cityTiles,...islands.flatMap(tiles=>[...tiles])]);
assert.equal(allLand.size,islands.reduce((count,tiles)=>count+tiles.size,cityTiles.size),"Island shores must be separate");
// A road has one continuous four-tile carriageway, including its junctions.
// Check its full width independently of the order in which plots were built.
const districts=vm.runInContext("Neighbourhoods",context);
for(const street of districts.streets.map(points=>vm.runInContext("Stretch",context).line(points,false))) for(let i=1;i<street.length;i++) {
  const [a,b]=street[i-1],[c,d]=street[i],dx=c-a,dy=d-b;
  for(let y=Math.floor(Math.min(b,d)-2);y<=Math.max(b,d)+2;y++)
    for(let x=Math.floor(Math.min(a,c)-2);x<=Math.max(a,c)+2;x++) {
      if(!districts.roadEligible(x,vm.runInContext("Stretch",context).back(y))) continue;
      const t=Math.max(0,Math.min(1,((x+.5-a)*dx+(y+.5-b)*dy)/(dx*dx+dy*dy)));
      if(Math.hypot(x+.5-a-t*dx,y+.5-b-t*dy)<=2)
        assert.equal(city.tile(x,y),"r","Blocked carriageway at "+x+","+y);
    }
}
// Include eaves, balconies and canopies in the setback check. Capture the
// actual geometry while performing the normal scene build.
const art=vm.runInContext("Dalmatia",context), draw=art.draw;
const regional=vm.runInContext("RegionalArt",context), drawRegional=regional.draw;
const streetBuildings=new Set(["house","poljud","spinutTower","kineskiZid","northArena",
  "terraceFlats","brickCourt","cornerFlats","stairTowerFlats","konzum","schoolBlock","cubeBlock","bacviceRedHouse","bacviceResidence","bacviceOffices","bacviceVilla","bacvicePavilion","washingtonBlock","osManus","hrtSplit","drzicevaTower","drzicevaShops",
  "platformHall","lido","bastion","rampart","produceHall","islandChapel","loggia","fermai","lavcevic","lavcevicAnnex","smallMallFrame",
  "banovina","pomorskaPrivreda","branimirFrontage","ambasador","mejeVilla","zvoncacIsland"]);
const newLandmarks=new Set(["nakicPalace","sulphurBaths","bajamontiPalace","franeChurch","dominicChurch",
  "synagogue","fineArtsMuseum","sculptureGallery","sustipanPavilion","campusLibrary","campusFaculties","campusFesb","campusResidence","splitCruiser","splitSlab",
  "splitLoggias","splitPrima","solarPavilion","campusLectureTerrace","campusGlasshouse","campusSundial"]);
const regionalLandmarks=new Set(["airportTerminal","airportFootbridge","boardingMark","runway","parkedJet","resnikLookout","resnikDepot",
  "resnikField","kastelaVines","kastelaYard","pottedCitrus",
  "portTerminal","portCanopy","portRamp","portLiner","portCatamaran","portBeacon",
  "vitturi","kastilac","stoneParish","salonaArena","greatHall","yardWorks","skverJib","portCrane","hvarArsenal",
  "fermai","lavcevic","lavcevicAnnex","cubeBlock","smallMallFrame","mallCrane","mallHoarding","mallMaterials",
  "banovina","pomorskaPrivreda","branimirFrontage","ambasador","mejeVilla","zvoncacIsland"]);
function checkStreetSetback(faces,type) {
  assert(faces.length>0,type+" has no geometry");
  const points=faces.flatMap(face=>face.vertices);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const right=Math.max(...xs),bottom=Math.max(...ys);
  for(let y=Math.floor(Math.min(...ys)+.01);y<bottom-.01;y++)
    for(let x=Math.floor(Math.min(...xs)+.01);x<right-.01;x++)
      assert.notEqual(city.tile(x,y),"r",type+" over asphalt at "+x+","+y);
}
regional.draw=(mesh,o)=>{
  const start=mesh.length, handled=drawRegional(mesh,o);
  if(regionalLandmarks.delete(o.type)) checkMesh(mesh.slice(start),o.type);
  if(handled && streetBuildings.has(o.type)) checkStreetSetback(mesh.slice(start),o.type);
  return handled;
};
for(const landmark of newLandmarks) streetBuildings.add(landmark);
art.draw=(mesh,o)=>{
  const start=mesh.length;
  draw(mesh,o);
  if(!streetBuildings.has(o.type)) return;
  newLandmarks.delete(o.type);
  checkStreetSetback(mesh.slice(start),o.type);
};
// East Split, Solin and the street details live in their own art modules.
// Every type they define must be placed at least once and draw valid faces,
// and buildings must not hang over a carriageway.
const artModules=["EastSplit","Solin","Details","Brodarica"].map(name=>[name,vm.runInContext(name,context)]);
const unplaced=new Set(artModules.flatMap(([,module])=>module.types));
const onRoad=new Set(["bridgeRail","footbridge","cat","gull","parkingLot"]);
const solidTypes=new Set(["pointTower","galleryBlock","steppedSlab","bolBlock","familyHouse","newBuild",
  "modernChurch","hospital","faculty","gospaOtok","vranjicChurch","stoneMill","salonaTower","tusculum",
  "cementWorks","springHouse","klisFortress","gripeFortress","bins","playground",
  "brodaricaGreen","brodaricaStriped","brodaricaRose","brodaricaSlate","brodaricaEnd","westgateTower","dalmatiaTower","jokerMall"]);
function insideGripe(o,x,y) {
  const T=vm.runInContext("EastSplit",context).gripeTrace, u=x-(o.x+o.w/2), n=y-(o.y+o.d/2);
  let c=false;
  for(let a=0,b=T.length-1;a<T.length;b=a++) {
    const [ua,na]=T[a],[ub,nb]=T[b];
    if((na>n)!==(nb>n) && u<(ub-ua)*(n-na)/(nb-na)+ua) c=!c;
  }
  return c;
}
const originalDraws=artModules.map(([name,module])=>{
  const original=module.draw;
  module.draw=(mesh,o)=>{
    const start=mesh.length, handled=original(mesh,o);
    if(!handled) return false;
    unplaced.delete(o.type);
    checkMesh(mesh.slice(start),name+" "+o.type);
    // A building's whole footprint must stay solid; a path painted later must not cut it.
    // Gripe's footprint is its star-shaped trace, not the whole rectangle.
    if(solidTypes.has(o.type)) for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++)
      if(o.type!=="gripeFortress" || insideGripe(o,x+.5,y+.5))
        assert(!city.walkable(x,y),o.type+" footprint is walkable at "+x+","+y);
    if(!onRoad.has(o.type)) {
      const points=mesh.slice(start).flatMap(face=>face.vertices);
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      for(let y=Math.floor(Math.min(...ys)+.01);y<Math.max(...ys)-.01;y++)
        for(let x=Math.floor(Math.min(...xs)+.01);x<Math.max(...xs)-.01;x++)
          assert.notEqual(city.tile(x,y),"r",o.type+" over asphalt at "+x+","+y);
    }
    return true;
  };
  return [module,original];
});
checkMesh(city.build(),"Split");
for(const [module,original] of originalDraws) module.draw=original;
assert.equal(unplaced.size,0,"Art type never placed: "+[...unplaced].join(", "));
for(const l of vm.runInContext("EastSplit",context).landmarks)
  assert(l.placed,"EastSplit landmark "+l.type+" at "+l.x+","+l.y+" was skipped: its lot is not open p/g/q ground");
// The Jadro runs through Solin under the main road, and Gospin otok is an island.
assert.equal(city.tile(150,Y(-133)),"~","The Jadro should flow through Solin");
assert.equal(city.tile(169,Y(-142)),"c","Gospin otok church footprint");
assert.equal(city.tile(169,Y(-145)),"~","Water north of Gospin otok");
assert(city.route({x:135.5,y:Y(-121.5)},176,Y(-185)),"Klis must be reachable from Solin");
assert.equal(newLandmarks.size,0,"A new landmark was not placed");
assert.equal(regionalLandmarks.size,0,"A regional landmark was not placed");
assert.equal(city.objects.filter(o=>o.type==="mallCrane").length,2,"Small Mall needs two tower cranes");
assert.equal(city.objects.filter(o=>o.type==="hotelMarjan").length,1,"There is one Hotel Marjan construction site");
assert.equal(city.tile(-37,45),"c","The Zvončac roundabout has a solid centre island");
for(const [x,y] of [[-37,41],[-33,45],[-37,49],[-41,45]])
  assert.equal(city.tile(x,y),"r","The Zvončac roundabout has a continuous carriageway");
assert(city.route({x:-11.5,y:48.5},-44,37),"The waterfront connects Hotel Marjan and Meje");
{
  const [plant,items]=vm.runInContext("[Cementara,Items]",context);
  const repair=plant.create(), bag=items.empty();
  assert.equal(repair.use(city.start,bag,0),false,"The cement works must be repaired on site");
  assert.equal(repair.use(plant.bench,bag,0),false,"The control bench needs the replacement parts");
  for(const part of [...plant.parts].reverse()) {
    assert(city.canTravel(part,part) && city.route(city.start,Math.floor(part.x),Math.floor(part.y)),part.name+" is reachable");
    checkMesh(plant.partModel(part),part.name);
    assert.equal(repair.use(part,bag,0),"collected");
    assert.equal(repair.use(part,bag,0),false,"A part can only be collected once");
  }
  assert.equal(repair.use(plant.bench,bag,1),"installed");
  assert.equal(repair.use(plant.bench,bag,2),"installed");
  assert.equal(repair.startedAt,null);
  assert.equal(bag.iron,0);
  assert.equal(repair.use(plant.bench,bag,3),"online");
  assert.equal(repair.startedAt,3);
  assert.equal(repair.use(plant.bench,bag,4),false);
  assert.equal(bag.iron,1,"The repair gives one ingot");
  const running=plant.machineModel(repair.installed,1);
  checkMesh(running,"Operating cement works");
  assert.notDeepEqual(plant.machineModel(repair.installed,2),running,"The conveyor and kiln must move");
  assert.equal(plant.plumes(0)[0].z,plant.stack.z);
  assert(plant.plumes(3).some(puff=>puff.z>plant.stack.z+1),"The active stack sends up a plume");
  checkMesh(items.groundModel({item:"iron",x:0,y:0}),"Iron ingot");
  repair.reset();
  assert.equal(repair.collected,0);
  assert.equal(repair.installed,0);
  assert.equal(repair.startedAt,null);
}
for(const ship of city.objects.filter(o=>o.type==="portLiner" || o.type==="portCatamaran")) {
  for(let y=ship.y;y<ship.y+ship.d;y++) for(let x=ship.x;x<ship.x+ship.w;x++) {
    assert.equal(city.tile(x,y),"~","A moored passenger ship belongs in water");
    assert(city.mooredHulls.has(y*city.width+x),"A moored passenger ship blocks sailing through its hull");
  }
}
art.draw=draw;
regional.draw=drawRegional;
const jib=art.craneJib(city.crane,0),turned=art.craneJib(city.crane,4);
checkMesh(jib,"Crane jib");checkMesh(turned,"Turning crane jib");
assert.notDeepEqual(jib[0].vertices,turned[0].vertices);

// The yard connects to Poljud. The hall and the crane's columns are solid, the
// quay is open and the great ship's berth stays open water.
assert(city.route({x:2.5,y:-62.5},34,-98));
assert(city.route({x:34.5,y:-97.5},44,-117));
for(const [x,y,code] of [[25,-108,"h"],[32,-113,"c"],[55,-113,"c"],[40,-101,"c"],[44,-124,"~"],[44,-107,"j"],[44,-118,"j"]])
  assert.equal(city.tile(x,y),code,"Unexpected Škver footprint at "+x+","+y);

for (const [x,y] of [[45,12],[45,45],[24,24],[66,24],[44,40]]) {
  assert(city.walkable(x,y) && cityTiles.has(y*city.width+x),"Blocked palace passage at "+x+","+y);
}
for (const [x,y] of [[24,18],[50,30],[54,31],[19,55]]) {
  assert(!city.walkable(x,y),"Expected solid masonry or water at "+x+","+y);
}
// Check the direct historic walks, including the open south end of Prokurative
// and the single-tile lane leading west from the Peristil to Jupiter's portal.
for (const [a,b] of [
  [[4,36],[4,48]], [[4,35],[10,35]], [[10,45],[10,7]],
  [[24,24],[73,24]], [[45,13],[45,24]], [[41,33],[36,33]],
  [[44,40],[44,46]]
]) {
  assert(city.canTravel({x:a[0]+.5,y:a[1]+.5},{x:b[0]+.5,y:b[1]+.5}),
    "Historic walking route blocked between "+a+" and "+b);
}
// Follow the shore east without detouring through the inland street grid.
{
  const shore={width:city.width,walkable:(x,y)=>y>=57 && city.walkable(x,y)};
  const beaches=["Bačvice","Ovčice","Firule","Zenta","Trstenik","Žnjan"];
  for(let i=1;i<beaches.length;i++) {
    const [x,y]=city.sites.find(site=>site.name===beaches[i-1]).approach;
    const [east,south]=city.sites.find(site=>site.name===beaches[i]).approach;
    const path=world.routeOn(shore,{x:x+.5,y:y+.5},east,south);
    assert(path && path.length<32,"Disconnected shore between "+beaches[i-1]+" and "+beaches[i]);
  }
  assert.equal(city.tile(214,78),"~","Zenta must have a water basin inside the breakwater");
  assert.equal(city.tile(222,75),"j","The Zenta marina pier must run down the middle of the basin");
}
// Clearance is measured at the boots, across the whole walk or dash.
{
  const from={x:84.5,y:49.5}, tree={x:85.5,y:49.5};
  assert.equal(city.standingPoint(tree),null);
  const beside=city.standingPoint({x:84.99,y:49.5});
  assert(Math.abs(beside.x-84.76)<1e-6 && beside.y===49.5);
  assert(city.canTravel(from,beside) && !city.canTravel(from,tree));
  // The centre line misses the palm tile, but the near corner clips the boots.
  const a={x:84.6,y:49.3}, b={x:85.3,y:48.6};
  assert(c.visible(a,b,city) && !city.canTravel(a,b) && !city.canTravel(b,a));
  // The one-tile opening between two Peristil columns remains wide enough.
  assert(city.canTravel({x:39.5,y:29.5},{x:41.5,y:29.5}));
  const dashPlayer={...from,angle:0}, fight=c.create(dashPlayer,city);
  assert(fight.cast("dash",tree));
  for (let frame=0;frame<20;frame++) fight.step(1/60);
  assert(dashPlayer.x>from.x && dashPlayer.x<=beside.x && city.canTravel(from,dashPlayer));
}
for (const [x,y] of [[42,12],[47,45],[24,22],[66,26]]) assert(!city.walkable(x,y),"Open gate pier");
for (const site of city.sites) {
  const [x,y]=site.approach;
  assert.equal(city.roomAt(x+.5,y+.5).name,site.name);
  if(site.sea) {assert.equal(city.tile(x,y),"~");continue;}
  const home=sailing.portForLand({x:x+.5,y:y+.5});
  const origin=site.port?.land || (home===sailing.ports[0]?city.start:home.land);
  const route=city.route(origin,x,y);
  assert(route,"No route to "+site.name);
  let prev=origin;
  for (const next of route) {
    assert(city.canTravel(prev,next),"Body clips scenery on route to "+site.name);
    prev=next;
  }
}
for (const [j,row] of city.rows.entries()) {
  assert.equal(row.length,city.width);
  for (let i=0;i<city.width;i++) {
    const x=city.west+i, y=city.north+j;
    assert(city.mapColors[row[i]],"Unmapped city tile "+row[i]);
    if (city.walkable(x,y)) assert(allLand.has(y*city.width+x),"Isolated city floor at "+x+","+y);
  }
}
// A whole lap must fit on asphalt, including the bus overhang on a turn.
{
  const traffic=vm.runInContext("Traffic",context), fleet=traffic.create();
  assert.deepEqual(Array.from(fleet.vehicles,v=>v.vehicle),["bus","hatch","wagon","delivery","coach","minibus","flatbed",
    "police","ambulance","fire","pickup","coupe","rover",...Array(4).fill("bus")]);
  for(const v of fleet.vehicles) checkMesh(traffic.model(v),v.vehicle);
  for(let frame=0;frame<2500;frame++) {
    assert.equal(fleet.step(.04,{x:-7.5,y:-41.5},{x:-7.5,y:-41.5}),null,"Bus stop must be safe");
    for(const v of fleet.vehicles) {
      const cs=Math.cos(v.angle),sn=Math.sin(v.angle);
      for(const u of [-.5,0,.5]) for(const side of [-.5,.5]) {
        const x=Math.floor(v.x+cs*u*v.length-sn*side*v.width);
        const y=Math.floor(v.y+sn*u*v.length+cs*side*v.width);
        assert.equal(city.tile(x,y),"r",v.vehicle+" left the road at "+x+","+y);
      }
    }
  }
  for(const v of fleet.vehicles) {
    fleet.reset();
    const here={x:v.x,y:v.y};
    assert.equal(fleet.step(.03,here,here),v.vehicle);
  }
}
// Civilians can be boarded. Emergency vehicles stay in the traffic fleet.
{
  const traffic=vm.runInContext("Traffic",context), drive=traffic.driving(city);
  const garage=vm.runInContext("CityPlan.garage",context);
  const goal={x:garage.approach[0]+.5,y:garage.approach[1]+.5};
  for (const v of drive.vehicles) {
    assert(drive.fits(v,[]),v.name+" has a clear parking bay");
    // The tank only comes out once the bunker's lift has brought it up.
    if (v.tank) { assert(v.stowed && !drive.nearby({x:v.x+1,y:v.y},v),"The tank waits stowed in its bunker"); v.stowed=false; }
    const driver={x:v.x,y:v.y};
    assert(drive.enter(driver,v) && drive.car===v);
    checkMesh(traffic.model(v),v.name);
    const parked=drive.vehicles.filter(other=>other!==v);
    assert(drive.driveTo(goal,true,parked),v.name+" can plot a route to the garage");
    for (let i=0;i<2500 && v.route.length;i++) drive.step(.04,driver,0,0,parked);
    assert(!v.route.length && Math.hypot(v.x-goal.x,v.y-goal.y)<.1,v.name+" can enter the service bay");
    assert(!traffic.damage(v,37,1) && traffic.repair(v) && v.condition===100,v.name+" can have its bodywork repaired");
    drive.reset();
  }
  const fleet=traffic.create(city), patrol=fleet.vehicles.find(v=>v.vehicle==="police");
  for (const service of fleet.vehicles.filter(v=>v.lights)) {
    assert(!drive.enter({...service},service),service.vehicle+" cannot be boarded");
  }
  assert.equal(fleet.signals.length,7,"Every road loop has a traffic signal");
  for (const light of fleet.signals) {
    assert("vpsqg".includes(city.tile(Math.floor(light.x),Math.floor(light.y))),"Signal pole belongs off the road");
    checkMesh(traffic.signalModel(light),"Traffic signal");
  }
  // The extra yellow buses may queue ahead of a line's own vehicle; this check is about the first one.
  fleet.vehicles.length=13;
  const lightChecks=fleet.signals.map((signal,i)=>{
    const vehicle=fleet.vehicles[i];
    return {signal,vehicle,stop:signal.distance-vehicle.length/2-.5,waited:false,moved:false};
  });
  for (let i=0;i<10000 && lightChecks.some(test=>!test.moved);i++) {
    fleet.step(.04,null,null);
    for (const test of lightChecks) {
      const {signal,vehicle,stop}=test;
      test.waited ||= signal.color!=="green" && Math.abs(vehicle.distance-stop)<.001 && vehicle.roadSpeed===0;
      test.moved ||= test.waited && signal.color==="green" && vehicle.distance>stop+.15 && vehicle.distance<stop+3;
    }
  }
  for (const {vehicle,moved} of lightChecks)
    assert(moved,vehicle.vehicle+" stops at a signal and continues when it turns green");
  const car=drive.car, driver={x:car.x,y:car.y};
  assert(drive.enter(driver));
  Object.assign(car,{x:23,y:-14.5,speed:9.5});
  Object.assign(patrol,{x:26.2,y:-14.5,angle:Math.PI,roadSpeed:0});
  for (let i=0;i<12 && !car.bump;i++) drive.step(.04,driver,1,0,[patrol]);
  assert(car.bump?.other===patrol && car.bump.speed>5 && !car.bump.tiles.length,"An impact identifies the other vehicle");
  assert(!traffic.damage(car,44,1) && car.impactTime>0);
  assert(traffic.damage(car,56,-1) && car.wrecked && !car.speed);
  checkMesh(traffic.model(car),"Burned out 4x4");
  drive.reset();
  assert(!car.wrecked && car.condition===100,"Reset restores the fleet");
  const bus=fleet.vehicles[0], busPosition=[bus.x,bus.y];
  assert(traffic.damage(bus,100,1));
  for(let i=0;i<750;i++) fleet.step(.04,null,null);
  assert(bus.wrecked && bus.condition===0 && bus.roadSpeed===0 && bus.x===busPosition[0] && bus.y===busPosition[1],
    "The wrecked bus stays in place");
  fleet.reset();
  assert(!bus.wrecked && bus.condition===100,"Restart restores the bus");
}
// Reach the airport by the public road. The standing tile is on the terminal
// side of the coach loop, separate from the aircraft apron and runway.
{
  const [plan,traffic]=vm.runInContext("[Kastela,Traffic]",context);
  const {departures,runway}=plan;
  assert(city.canTravel(departures,departures) && city.roomAt(departures.x,departures.y).name==="Split Airport");
  for(const fraction of [-.46,0,.46]) {
    const x=Math.floor(runway.x+runway.length*fraction*Math.cos(runway.angle));
    const y=Math.floor(runway.y+runway.length*fraction*Math.sin(runway.angle));
    assert.equal(city.tile(x,y),"u");
    assert(!city.walkable(x,y));
  }
  assert(city.route({x:2.5,y:-62.5},Math.floor(departures.x),Math.floor(departures.y)));
  const drive=traffic.driving(city), fleet=traffic.create(), driver={...drive.car};
  assert(drive.enter(driver) && drive.driveTo(departures,true));
  const destination={...drive.car.route.at(-1)};
  for(let frame=0;frame<3200 && drive.car.route.length;frame++) {
    drive.step(.04,driver,0,0,fleet.vehicles);
    fleet.step(.04,null,null,drive.car);
  }
  assert(!drive.car.route.length && Math.hypot(driver.x-destination.x,driver.y-destination.y)<.12);
  assert(Math.hypot(driver.x-departures.x,driver.y-departures.y)<8);
}
// Zagreb has its own walkable cells and the same boot clearance as Split.
{
  const [area,air]=vm.runInContext("[Zagreb,Aviation]",context);
  checkMesh(area.build(),"Zagreb");
  const land=reachableFromStart(area);
  for(const [y,row] of area.rows.entries()) {
    assert.equal(row.length,area.width);
    for(let x=0;x<row.length;x++) {
      assert(area.mapColors[area.tile(x,y)]);
      if(area.walkable(x,y)) assert(land.has(y*area.width+x),"Disconnected Zagreb cell at "+x+","+y);
    }
  }
  for(const site of area.sites) {
    const [x,y]=site.approach;
    assert(area.route(area.start,x,y),"No route to "+site.name);
    assert.equal(area.roomAt(x+.5,y+.5).name,site.name);
  }
  assert(!area.standingPoint({x:35.5,y:11.5}),"The cathedral footprint must be solid");
  assert(!area.standingPoint({x:36.5,y:17.5}),"The Marian column must occupy its own tile in the close");
  assert(area.canTravel(area.start,{x:35.5,y:17.5}),"The Kaptol approach must stay open");
  assert.equal(area.roomAt(area.squareEntrance.x,area.squareEntrance.y).name,"Trg bana Jelačića");
  for(const [x,y] of [[20.5,32.5],[36,34],[16.5,46.5]]) {
    assert(!area.standingPoint({x,y}),"Square landmark footprints must be solid");
  }
  assert(area.canTravel({x:25,y:25.5},{x:25,y:30.5}),"Harmica must open through the frontage");
  for(const [x,y] of [[2.5,33.5],[2.5,49.5],[7.5,49.5]])
    assert(!area.standingPoint({x,y}),"The Ilica buildings must have solid footprints");
  assert(area.canTravel({x:4.5,y:45.5},{x:4.5,y:50.5}),"The passage beside the Ilica tower must stay open");
  assert(area.route(area.squareEntrance,7,36),"The White Clock must have a walkable approach");
  const rider=vm.runInContext("Jelacic",context);
  const duelist={...area.squareEntrance,angle:0}, duel=c.create(duelist,city);
  duel.enterArea(area,area.encounter);
  const [boss]=duel.state.enemies;
  const advance=(until,frames=300)=>{
    for(let i=0;i<frames && !until();i++) duel.step(.025);
    assert(until(),"The Ban Jelačić encounter did not reach the expected state");
  };
  for(let i=0;i<120;i++) duel.step(.025);
  assert(boss.dormant && duel.state.hp===100 && duel.canChallenge(boss));
  checkMesh(rider.model(boss),"Ban Jelačić at rest");
  assert(duel.challenge(boss));
  duel.step(.025);
  assert.equal(duel.state.intro,boss,"The Challenge button must queue the intro card");
  advance(()=>boss.phase==="hunt");
  checkMesh(rider.model(boss),"Mounted boss off the pedestal");
  Object.assign(duelist,{x:20.5,y:35.6});
  advance(()=>boss.wind?.attack==="stomp");
  assert(duel.cast("dash",{x:24,y:35.6}));
  advance(()=>!boss.wind);
  assert.equal(duel.state.hp,100,"Veilstep should clear the stomp radius");
  Object.assign(duelist,{x:22.5,y:38.5});
  advance(()=>boss.wind?.attack==="charge");
  advance(()=>boss.charge);
  advance(()=>!boss.charge);
  assert.equal(duel.state.hp,72,"Standing in the charge lane should hurt once");
  // Bosses never reset once awake: retreating only makes him follow.
  Object.assign(duelist,area.start);
  const gapBefore=Math.hypot(boss.x-duelist.x,boss.y-duelist.y);
  for(let i=0;i<80;i++) { duel.state.hp=100; duel.step(.025); }
  assert(!boss.dormant && boss.phase==="hunt" && !duel.canChallenge(boss),"Retreat must not reset the duel");
  assert(Math.hypot(boss.x-duelist.x,boss.y-duelist.y)<gapBefore,"Ban Jelačić must follow a retreating hero");
  Object.assign(duelist,area.squareEntrance);
  // Hold a clear line from the south, using both spells to finish the fight.
  for(let i=0;i<900 && boss.hp>0;i++) {
    Object.assign(duelist,{x:boss.x,y:boss.y+2.6});
    duel.state.hp=100;
    duel.cast("bolt",boss);
    if(boss.wind) duel.hurtEnemy(boss,30,.85);
    duel.step(.025);
  }
  assert.equal(boss.hp,0,"Both spells should be able to finish the duel");
  assert.equal(duel.state.kills,1);
  duel.enterArea(city,city.encounter);
  duel.enterArea(area,area.encounter);
  assert.equal(duel.state.enemies[0].hp,0,"Defeat persists while visiting Split");
  // The two trams run a closed ring: they never leave the map and always ride
  // the paved loop, meeting again after one lap.
  const laps=area.tramPoses(0).map(tram=>tram.distance);
  assert.equal(laps.length,2,"At most two trams");
  const span=area.tramPoses(0)[1].distance-area.tramPoses(0)[0].distance;
  assert(span>0 && span<area.tramLoopLength,"The trams share one loop");
  for(let time=0;time<=80;time+=.125) {
    const trams=area.tramPoses(time);
    assert.equal(trams.length,2);
    for(const tram of trams) {
      assert(tram.x>=0 && tram.x<area.width && tram.y>=0 && tram.y<area.height,
        "The loop must stay inside the map");
      assert.equal(area.tile(Math.floor(tram.x),Math.floor(tram.y)),"f","Tram must stay on the paved tracks");
      for(const side of [-1,1]) {
        const x=tram.x-side*Math.sin(tram.angle)*.91, y=tram.y+side*Math.cos(tram.angle)*.91;
        assert(area.walkable(Math.floor(x),Math.floor(y)),"Scenery must leave clearance beside the tram");
      }
      if(time%1===0) checkMesh(area.tramModel(tram),"Zagreb tram");
    }
  }
  const first=area.tramPoses(0), later=area.tramPoses(40);
  for(let i=0;i<2;i++) {
    const a=first[i], b=later[i];
    assert(Math.hypot(a.x-b.x,a.y-b.y)>2 || Math.abs(a.distance-b.distance)>2,
      "Tram "+i+" must keep running");
  }
  const flight=air.trip(true,false), grounded=air.pose(5.4), airborne=air.pose(8);
  assert.equal(city.tile(Math.floor(grounded.x),Math.floor(grounded.y)),"u");
  assert.equal(grounded.z,0);
  assert(airborne.z>1 && Math.hypot(airborne.x-grounded.x,airborne.y-grounded.y)>10);
  const mesh=[];
  regional.plane(mesh,airborne.x,airborne.y,airborne.angle,airborne.z,airborne.pitch);
  checkMesh(mesh,"Departing jet");
  assert(airborne.pitch>0 && airborne.pitch<=.35);
  assert(mesh.every(face=>face.vertices.every(p=>p[2]>=airborne.z-1.2)));
  assert.equal(air.cover({...flight,elapsed:flight.handoff}),1);
  assert.equal(air.cover({...flight,elapsed:flight.duration}),0);
  assert(air.trip(true,true).duration<flight.duration && !air.trip(true,true).animate);
}
{
  const traffic=vm.runInContext("Traffic",context), drive=traffic.driving(city), car=drive.car;
  const driver={...city.start}, start={...car};
  assert(!drive.enter(driver));
  assert(drive.fits(car,[]));checkMesh(traffic.model(car),"Two-tone 4×4");
  Object.assign(driver,drive.doors()[0]); assert(drive.enter(driver));
  for(let i=0;i<45;i++) drive.step(1/60,driver,1,0,[]);
  assert(car.x>start.x+1 && car.speed>0 && car.x===driver.x);
  for(let i=0;i<14;i++) drive.step(1/60,driver,1,.6,[]);
  assert(car.angle>.08 && car.y>start.y && drive.fits(car,[]));
  const parkedAt={x:car.x,y:car.y};
  assert(drive.leave(driver,[]) && !car.occupied && !car.speed);
  assert(city.canTravel(driver,driver) && drive.canEnter(driver));
  assert(drive.enter(driver));
  for(let i=0;i<160;i++) drive.step(1/60,driver,-1,0,[]);
  assert(car.x<parkedAt.x-1 && drive.fits(car,[]));
  assert(!drive.fits({...car,x:21,y:-43},[]),"A supermarket wall must stop the car");
  assert(!drive.fits({...car,x:41.5,y:27.5,angle:0},[]),"Palace columns must stop the car");
  assert(!drive.fits({...car,x:39,y:78},[]),"Water must stop the car");
  for(const [x,y,code] of [[19.5,23.5,"q"],[2.5,-84.5,"g"],[163.5,59.5,"a"],[206.5,57.5,"q"]]) {
    assert.equal(city.tile(Math.floor(x),Math.floor(y)),code);
    assert(drive.fits({...car,x,y,angle:0},[]),"Flat ground must carry the car at "+x+","+y);
  }
  drive.reset();assert(!car.occupied && car.x===start.x);
  Object.assign(driver,drive.doors()[0]);assert(drive.enter(driver));
  const fleet=traffic.create();
  for(const [x,y] of [[33,-24],[27,-9],[-7,-45],[120,-41],[76,-70]]) {
    assert(drive.driveTo({x:x+.5,y:y+.5}));
    const target={...car.route.at(-1)};
    for(let frame=0;frame<3000 && car.route.length;frame++) {
      drive.step(.04,driver,0,0,fleet.vehicles);
      fleet.step(.04,null,null,car);
    }
    assert(!car.route.length && Math.hypot(car.x-target.x,car.y-target.y)<3,"Driving order failed at "+x+","+y);
  }
}
// A two-tile passage fits the car facing down it, but leaves no turning room.
{
  const traffic=vm.runInContext("Traffic",context);
  const drive=traffic.driving({width:20,walkable:(x,y)=>x>=0 && x<20 && y>=0 && y<2});
  const driver={x:4,y:1};
  Object.assign(drive.car,driver,{occupied:true});
  const goal={x:13,y:1};
  assert(drive.driveTo(goal));
  for(let i=0;i<120;i++) drive.step(.04,driver,0,0,[]);
  assert(Math.hypot(driver.x-goal.x,driver.y-goal.y)<.03);
  assert(!drive.fits({...drive.car,angle:Math.PI/2},[]),"The bumper must not swing through a wall");
}
// The statue wakes only on a visible approach and commits each throw to one aim point.
{
  const {x,y}=city.monument;
  assert(!city.walkable(x|0,y|0));
  const visitor={x:x+5,y,angle:0}, visit=c.create(visitor,city);
  visit.enterArea(city,city.encounter);
  const statue=visit.state.enemies[0];
  const advance=seconds=>{for(let i=0;i<Math.ceil(seconds*60);i++) visit.step(1/60);};
  advance(1);
  assert(statue.dormant && !visit.canBolt(statue));
  checkMesh(city.enemyModel(statue,1),"Sleeping Grgur Ninski");
  visitor.y+=3; visitor.x=x;
  const until=(condition,seconds,message)=>{
    for(let i=0;i<seconds*60 && !condition();i++) visit.step(1/60);
    assert(condition(),message);
  };
  until(()=>statue.wind,4,"Grgur did not step down and wind up");
  assert(statue.alert && statue.leave===1 && city.walkable(Math.floor(statue.x),Math.floor(statue.y)),
    "Grgur must step off the plinth onto walkable ground");
  assert.equal(visit.state.intro,statue,"Waking a boss must queue its intro card");
  checkMesh(city.enemyModel(statue,2),"Awakened Grgur Ninski");
  // Sidestep after the arm rises. The original line remains clear to the end.
  visitor.x+=2.3;
  until(()=>visit.state.shots.some(s=>s.type==="book"),2,"Grgur did not throw");
  const book=visit.state.shots.find(s=>s.type==="book");
  assert(book && book.hostile);
  checkMesh(city.projectileModel(book),"Thrown book");
  advance(1.5);
  assert.equal(visit.state.hp,100);
  visitor.x=x;
  until(()=>visit.state.hp<100,6,"A book must damage a stationary visitor");
  // Walking away does not put him back on the plinth; he follows.
  Object.assign(visitor,{x:45.5,y:24.5});
  const gapBefore=Math.hypot(statue.x-visitor.x,statue.y-visitor.y);
  advance(4);
  assert(!statue.dormant && statue.alert,"Grgur must stay awake");
  assert(Math.hypot(statue.x-visitor.x,statue.y-visitor.y)<gapBefore,"Grgur must follow the hero");
  visit.enterArea(city,city.encounter); assert.equal(visit.state.enemies[0],statue);
  visit.reset(); visit.enterArea(city,city.encounter);
  assert(visit.state.enemies[0].dormant && visit.state.enemies[0]!==statue);
}
// The chair is outside the hotel, with sightlines across the public waterfront.
{
  const visitor={x:-8.5,y:49.5,angle:0}, visit=c.create(visitor,city);
  visit.enterArea(city,city.encounter);
  const kerum=visit.state.enemies.find(e=>e.kind==="kerum");
  const advance=seconds=>{for(let i=0;i<Math.ceil(seconds*60);i++) visit.step(1/60);};
  const until=(condition,seconds,message)=>{
    for(let i=0;i<seconds*60 && !condition();i++) visit.step(1/60);
    assert(condition(),message);
  };
  assert(!city.walkable(Math.floor(kerum.x),Math.floor(kerum.y)));
  assert(city.standingPoint(kerum.approach) && city.route(city.start,Math.floor(kerum.approach.x),Math.floor(kerum.approach.y)));
  advance(1);
  assert(kerum.dormant && !visit.canBolt(kerum));
  Object.assign(visitor,{x:-17.5,y:47.5});
  assert(city.standingPoint(visitor) && Math.hypot(kerum.x-visitor.x,kerum.y-visitor.y)<4.25);
  advance(1);
  assert(kerum.dormant,"Kerum must stay seated and idle out of sight");
  checkMesh(city.enemyModel(kerum,0),"Seated Kerum");
  Object.assign(visitor,kerum.approach);
  until(()=>kerum.wind,2,"Kerum did not wind up near the chair");
  checkMesh(city.enemyModel(kerum,1),"Kerum winding up");
  visitor.y+=2;
  until(()=>visit.state.shots.some(shot=>shot.type==="prsut"),2,"Kerum did not throw pršut");
  const prsut=visit.state.shots.find(shot=>shot.type==="prsut");
  assert(prsut.hostile);
  checkMesh(city.projectileModel(prsut),"Thrown pršut");
  advance(1.1);
  assert.equal(visit.state.hp,100,"Sidestepping the marked throw must avoid damage");
  Object.assign(visitor,kerum.approach);
  until(()=>visit.state.hp<100,5,"Pršut must damage a stationary visitor");
  Object.assign(visitor,{x:-2.5,y:52.5});
  const gapBefore=Math.hypot(kerum.x-visitor.x,kerum.y-visitor.y);
  for(let i=0;i<180;i++) { visit.state.hp=100; visit.step(1/60); }
  assert(!kerum.dormant && kerum.alert,"Kerum must stay awake once he is up");
  assert(Math.hypot(kerum.x-visitor.x,kerum.y-visitor.y)<gapBefore,"Kerum must leave the chair and follow");
  checkMesh(city.enemyModel(kerum,2),"Kerum on his feet");
  // Step in close enough to stagger him.
  const close=[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]].map(([dx,dy])=>({x:kerum.x+dx,y:kerum.y+dy}))
    .find(p=>city.standingPoint(p) && city.canTravel(kerum,p));
  assert(close,"No open ground beside Kerum");
  Object.assign(visitor,close);
  until(()=>{visit.state.hp=100;return kerum.wind;},4,"Kerum did not wind up again");
  visit.hurtEnemy(kerum,30,.85);
  until(()=>kerum.stun>0,1,"A stagger must interrupt the throw");
  assert(!kerum.wind);
  visit.state.target=kerum;
  // Keep a straight line of fire beside him while he walks.
  until(()=>{
    visit.state.hp=100;
    const side={x:kerum.x+2.2,y:kerum.y};
    if(city.walkable(Math.floor(side.x),Math.floor(side.y))) Object.assign(visitor,side);
    if(kerum.hp && !visit.state.cooldown.bolt) visit.cast("bolt");
    return !kerum.hp;
  },8,"Cannot defeat Kerum");
  assert.equal(visit.state.kills,1);
  assert.equal(visit.state.target,null);
  // He drops a cigarette pack by the chair. Walking over it puts it in the bag.
  visit.step(1/60);
  const pack=visit.state.pickups.find(p=>p.item==="cigarette");
  assert(pack && city.walkable(Math.floor(pack.x),Math.floor(pack.y)),"Kerum must drop a cigarette on open ground");
  checkMesh(city.projectileModel(pack),"Cigarette pack");
  Object.assign(visitor,pack); visit.step(1/60);
  assert.equal(visit.state.items.cigarette,1,"Walking over the pack must pick it up");
  assert(!visit.state.pickups.length);
  visit.reset(); visit.enterArea(city,city.encounter);
  assert(visit.state.enemies.some(e=>e.kind==="kerum" && e.dormant && e.hp===e.maxHp));
  assert.equal(visit.state.items.cigarette,0,"Restart empties the bag");
}
// Jure by the church on Gospin otok asks for a cigarette and never fights.
{
  const solin=vm.runInContext("Solin",context), items=vm.runInContext("Items",context);
  assert(items.ids.includes("cigarette"));
  const visitor={...solin.jure.approach,angle:0}, visit=c.create(visitor,city);
  visit.enterArea(city,city.encounter);
  const jure=visit.state.enemies.find(e=>e.kind==="jure");
  assert.equal(city.encounter.kinds[jure.kind].name,"Jure");
  assert(!city.walkable(Math.floor(jure.x),Math.floor(jure.y)),"Jure stands on his own tile");
  assert(city.route(city.start,Math.floor(jure.approach.x),Math.floor(jure.approach.y)),"Jure must be reachable");
  for(let i=0;i<600;i++) visit.step(1/60);
  assert(jure.dormant && jure.hp===jure.maxHp && !visit.state.shots.length && visit.state.hp===100,"Jure must never attack");
  assert(!visit.canChallenge(jure) && !visit.canBolt(jure) && !visit.canGive(jure));
  assert(/cigaret/i.test(jure.speech),"Jure asks for a cigarette");
  assert.equal(visit.state.intro,null,"Jure is not a boss and has no intro card");
  checkMesh(city.enemyModel(jure,0),"Jure");
  visit.state.items.cigarette=1;
  assert(visit.canGive(jure) && visit.give(jure),"A carried cigarette can be given");
  assert(jure.friendly && visit.state.items.cigarette===0 && !visit.canGive(jure));
  checkMesh(city.enemyModel(jure,1),"Jure smoking");
}
// Let a whole pounce play out, then dodge another after the aim is locked.
{
  const visitor={...city.start,angle:0}, visit=c.create(visitor,city);
  visit.enterArea(city,city.encounter);
  const cat=visit.state.enemies.find(e=>e.kind==="sphinx");
  const {x,y,landing,approach}=city.sphinx;
  const until=(condition,seconds,label)=>{
    for(let i=0;i<seconds*60 && !condition();i++) visit.step(1/60);
    assert(condition(),label);
  };
  assert(!city.walkable(x|0,y|0) && city.standingPoint(landing));
  visit.step(1/60);
  assert(cat.dormant && !visit.canBolt(cat));
  const rest=city.enemyModel(cat,0);
  checkMesh(rest,"Resting sphinx");
  assert.equal(rest,city.enemyModel(cat,1));
  Object.assign(visitor,approach);
  until(()=>cat.phase==="rise",1,"Sphinx did not wake on approach");
  until(()=>cat.wind,4,"Sphinx did not crouch");
  assert(cat.alert && visit.canBolt(cat) && city.standingPoint(cat));
  checkMesh(city.enemyModel(cat,2),"Crouching sphinx");
  until(()=>cat.pounce?.age>.10,2,"Sphinx did not spring");
  checkMesh(city.enemyModel(cat,3),"Leaping sphinx");
  until(()=>!cat.pounce,1,"Leap did not end");
  assert.equal(visit.state.hp,86,"One leap deals damage once");
  until(()=>cat.wind,4,"Missing second pounce");
  const aim={...cat.wind.aim};
  Object.assign(visitor,{x:42.5,y:32.5});
  assert.equal(cat.wind.aim.x,aim.x);
  until(()=>cat.pounce,1,"Lost committed leap");
  until(()=>!cat.pounce,1,"Missed leap did not end");
  assert.equal(visit.state.hp,86,"Sidestepping a marked landing must avoid the attack");
  // Running away does not send it back to the dais: it follows.
  Object.assign(visitor,city.start);
  const gapBefore=Math.hypot(cat.x-visitor.x,cat.y-visitor.y);
  for(let i=0;i<240;i++) { visit.state.hp=100; visit.step(1/60); }
  assert(!cat.dormant && cat.alert,"The sphinx must not return to its dais");
  assert(Math.hypot(cat.x-visitor.x,cat.y-visitor.y)<gapBefore,"The sphinx must follow the hero");
  // Stand next to it on open ground with a clear run between you.
  const beside=[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[1.1,1.1],[-1.1,1.1],[1.1,-1.1],[-1.1,-1.1]]
    .map(([dx,dy])=>({x:cat.x+dx,y:cat.y+dy}))
    .find(p=>city.standingPoint(p) && city.canTravel(cat,p));
  assert(beside,"No open ground beside the sphinx");
  Object.assign(visitor,beside);
  until(()=>{visit.state.hp=100;return cat.wind;},5,"Sphinx did not crouch again");
  visit.hurtEnemy(cat,30,.85);
  until(()=>cat.stun>0,1,"A stagger must interrupt the crouch");
  assert(!cat.wind && cat.hp<cat.maxHp);
  visit.state.target=cat;
  until(()=>{visit.state.hp=100;if(cat.hp && !visit.state.cooldown.bolt) visit.cast("bolt");return !cat.hp;},10,"Cannot defeat sphinx");
  assert.equal(visit.state.kills,1);
  visit.reset(); visit.enterArea(city,city.encounter);
  assert(visit.state.enemies.every(e=>e.dormant && e.hp===e.maxHp));
}
// Board the same hull, visit both islands, return, and enter the wreck's kill radius.
{
  const player={...city.start}, trip=sailing.create(city), boat=trip.boat;
  assert(!trip.board(player));Object.assign(player,sailing.ports[0].land);assert(trip.board(player));
  assert(!trip.setCourse(city.start)); assert(!trip.setCourse({x:city.west-1,y:90}));
  for(const port of [...sailing.ports.slice(1),sailing.ports[0]]) {
    assert(trip.setCourse(port.water),"No sea route to "+port.name);
    for(let i=0;i<2400 && boat.course.length;i++) {
      assert(!trip.step(1/60,player));assert.equal(city.tile(player.x|0,player.y|0),"~");
    }
    assert.equal(trip.nearbyPort(),port);assert(trip.land(player));assert.equal(boat.port,port);
    assert(trip.board(player));
  }
  for(const [x,y] of [[-49,32],[-84,11],[39,98]]) {
    const destination={x:x+.5,y:y+.5};
    assert(trip.sailToLand(destination),"Unreachable shore at "+x+","+y);
    for(let i=0;i<6000 && boat.course.length;i++) assert(!trip.step(1/60,player));
    assert.equal(boat.course.length,0);
    const berth={x:boat.x,y:boat.y};
    assert(trip.land(player,destination) && !sailing.ports.includes(boat.port));
    assert(city.canTravel(player,player) && sailing.distance(player,destination)<8);
    assert.equal(sailing.distance(boat,berth),0,"Keep the hull where it stopped");
    assert(!trip.canBoard(city.start));
    assert(trip.canBoard(player) && trip.board(player));
  }
  assert(trip.setCourse({x:41.5,y:121.5}));
  for(let i=0;i<3500 && boat.course.length;i++) assert(!trip.step(1/60,player));
  assert(!trip.nearbyPort() && !trip.land(player),"Open water has no landing");
  checkMesh(sailing.vessel(boat,1),"Lateen boat");
  const stormEdge={x:sailing.wreck.x-11,y:sailing.wreck.y};
  assert(trip.setCourse(stormEdge));
  for(let i=0;i<1600 && boat.course.length;i++) assert(!trip.step(1/60,player));
  assert(sailing.distance(boat,stormEdge)<.01 && !boat.attack);
  assert(trip.setCourse({x:sailing.wreck.x-19,y:sailing.wreck.y}));
  for(let i=0;i<180 && boat.course.length;i++) trip.step(1/60,player);
  assert(sailing.distance(boat,sailing.wreck)>17 && !boat.attack,"The outer storm must leave room to turn back");
  assert(trip.setCourse(sailing.wreck));
  let sunk=false;
  for(let i=0;i<2400 && !sunk;i++) sunk=trip.step(1/60,player);
  assert(sunk && !trip.land(player) && !trip.setCourse(sailing.ports[0].water));
  for(const attack of [.25,1.2,2.8,4.4]) checkMesh(sailing.vessel({...boat,attack},2),"Octopus attack");
  trip.reset();assert(!boat.afloat && !boat.attack && boat.port===sailing.ports[0]);
}
// Take the tender to the offshore liner, test its clearance and both deep-water berths.
{
  const [split,hvar]=sailing.berths;
  const trip=sailing.create(city), player={...split.port.land};
  const sailTo=point=>{
    assert(trip.setCourse(point),"No course to "+JSON.stringify(point));
    for(let i=0;i<5000 && trip.active.course.length;i++) assert(!trip.step(.04,player));
    assert(sailing.distance(player,point)<.01 && !trip.active.attack);
  };
  assert(trip.board(player) && !trip.boardCruise(player));
  sailTo(split.tender);
  assert(trip.boardCruise(player) && trip.active===trip.cruise);
  checkMesh(sailing.liner(trip.cruise,1),"Cruise liner");
  assert(!trip.setCourse(split.port.water),"Liner must keep clear of the short pier");
  const moored={x:trip.boat.x,y:trip.boat.y,angle:trip.boat.angle};
  assert(!trip.setCourse(sailing.ports[1].water));
  sailTo({x:108.5,y:98.5});
  assert(!trip.land(player),"Gull Islet’s narrow jetty cannot take the cruise ship");
  sailTo(sailing.wreck);
  for(let frame=0;frame<180;frame++) assert(!trip.step(.04,player));
  assert(!trip.active.attack && !trip.land(player),"The liner must survive at the wreck and cannot dock there");
  sailTo(hvar.water);
  assert(trip.land(player) && trip.active===trip.cruise && !trip.active.afloat);
  assert.equal(sailing.distance(player,hvar.port.land),0);
  assert(trip.board(player));
  assert(trip.sailToLand({x:130.5,y:81.5}));
  for(let i=0;i<5000 && trip.active.course.length;i++) assert(!trip.step(.04,player));
  assert.equal(trip.nearbyPort().name,"Vanjski gat");
  assert(trip.land(player) && city.canTravel(player,player) && trip.board(player));
  assert.deepEqual({x:trip.boat.x,y:trip.boat.y,angle:trip.boat.angle},moored);

  sailTo(split.water);assert(trip.land(player) && trip.active===trip.boat && trip.active.afloat);
  assert.equal(sailing.distance(trip.boat,moored),0);
  sailTo(split.port.water);assert(trip.land(player));
  trip.reset();assert.equal(trip.cruise.berth,split);
}
const player={...city.start,angle:0};
for (const hat of Object.keys(world.headwear)) for (const angle of [0,1.57,3.14,4.71]) {
  checkMesh(world.avatar({...player,angle,appearance:{hat,cloak:"madder",light:"iris"}},.4,true,{cast:.8,dash:.4}),hat);
}
// Škver: the great ship can be built by driving the crane, then launched and sailed.
{
  const Works=vm.runInContext("Works",context), w=Works.create(), still={x:0,y:0,lift:0,turn:0};
  for(const p of [Works.booth,Works.gangway,...Works.lines])
    assert(city.route(city.start,Math.floor(p.x),Math.floor(p.y)),"Škver work spot "+p.x+","+p.y+" is reachable");
  checkMesh(Works.sections.flatMap((_,i)=>Works.posed(i,0,0,0)),"great ship sections");
  const run=(until,input=()=>still)=>{
    for(let n=0;n<6000;n++) { if(until()) return; w.step(1/60,input()); }
    assert.fail("The shipyard stalled while "+w.phase+" after "+w.placed+" sections");
  };
  // A driver that only uses the same controls as the player: WASD, nothing else.
  // Like a player: steer while far off, let go when close and wait.
  const toward=v=>Math.abs(v)<.35?0:Math.max(-1,Math.min(1,v*.7));
  const steerTo=(point,until)=>run(until,()=>{
    const h=w.hookAt();
    return {x:toward(point.x-h.x),y:toward(point.y-h.y)};
  });
  w.wake(); w.operating=true;
  for(let i=0;i<Works.sections.length;i++) {
    run(()=>w.phase==="ready");
    steerTo(w.waiting,()=>w.phase==="carried");
    assert(w.load,"The crane lifts section "+i+" by itself");
    steerTo(w.seat(i),()=>w.phase==="setting");
    run(()=>w.placed===i+1);
  }
  run(()=>w.phase==="complete");
  assert(w.release(0) && !w.release(0) && w.release(1),"Both mooring lines cast off once");
  run(()=>w.launched);
  const trip=sailing.create(city), great=trip.great;
  Object.assign(great,Works.anchorage,{launched:true,port:sailing.greatPort});
  const player={...Works.gangway};
  assert(trip.board(player,great) && trip.active===great,"The great ship boards from the gangway");
  checkMesh(sailing.boatModel(great,0),"great ship");
  assert(trip.setCourse({x:20.5,y:-150.5}),"She can set a course for open water");
  for(let i=0;i<900 && great.course.length;i++) trip.step(1/30,player);
  assert(great.x<26 && great.hull===100,"She gets there unharmed: "+great.x+","+great.y+" hull "+great.hull);
}
// HRT is the only service aircraft. Fire engines handle fire calls.
{
  const [air,emergency]=vm.runInContext("[AirResponse,Emergency]",context);
  const advance=seconds=>{
    for(let i=0;i<seconds*20;i++) air.step(.05);
  };
  assert.equal(air.aircraft.length,1);
  checkMesh(air.model(air.current(),0,true),"HRT helicopter");
  checkMesh(air.model({...air.current(),state:"piloted",bank:.29,pitch:-.21},1,false),"HRT helicopter banking");
  const site=city.sites.find(s=>s.name==="HRT Radio Split");
  assert(site && city.walkable(...site.approach),"HRT must have a public approach");
  const school=city.sites.find(s=>s.name==="OŠ Manuš");
  const [hx,hy]=site.approach;
  assert(school && city.route({x:hx+.5,y:hy+.5},...school.approach),"The school and HRT forecourt must connect on foot");
  assert(city.objects.some(o=>o.type==="hrtBlueTree"),"HRT's blue sculpture must be placed");
  assert(!city.objects.some(o=>o.type==="apronGuides" && o.variant),"Removed aircraft stands must stay off the airport apron");

  emergency.report(city,{x:143.5,y:-44.5,fire:true,rand:()=>1});
  emergency.step(.05,city,null,true);
  assert(emergency.units.some(u=>u.vehicle==="fire" && u.state!=="parked"),"Ground engines should respond");
  advance(.5);
  assert.equal(air.current().state,"parked","Fire alone is not an HRT call-out");
  assert(air.board({x:hx+.5,y:hy+.5}),"The player can take the parked HRT helicopter");
  assert(air.piloted && air.leave(),"The player can get out while on the roof");

  air.story(12,77,-83,21,1);
  advance(.5);
  assert.equal(air.current().state,"parked","HRT waits for the scheduled damage");
  advance(.8);
  assert.equal(air.current().state,"observe","HRT should leave the roof to cover the damage");
  air.story(12,77,-83,21);
  advance(60);
  assert.equal(air.current().state,"parked","HRT should return without repeating the same story");
  air.reset(); emergency.reset();
  assert.equal(emergency.fires.length,0,"Restart should clear fires");
  assert(air.aircraft.every(a=>a.state==="parked" && a.x===a.home.x && a.y===a.home.y),"Restart should restore HRT");
}

// Emergency routing must keep the complete body outside walls and return
// trucks after an incident has cleared, even if some are still on the road.
{
  const [emergency,traffic]=vm.runInContext("[Emergency,Traffic]",context);
  const eye={x:46.5,y:24.5};
  const open=(x,y)=>traffic.groundOpen(city,x,y) || ["i","u","f"].includes(city.tile(x,y));
  assert(emergency.units.every(unit=>!traffic.blockedBody(unit,open)),"Service vehicles must start in open bays");
  const incident=emergency.report(city,{...eye,level:2,fire:true,rand:()=>1});
  const seen=new Set();
  for(let i=0;i<2400;i++) {
    emergency.step(.05,city,null,true,{eye});
    for(const unit of emergency.units) {
      assert(!traffic.blockedBody(unit,open),unit.vehicle+" clipped scenery on a Palace call-out");
      if(unit.vehicle==="fire") seen.add(unit.state);
    }
    if(incident.over && emergency.units.every(unit=>unit.state==="parked" || unit.beat)) break;
  }
  assert(seen.has("scene") && seen.has("return"),"A Palace fire needs an engine that arrives and leaves");
  assert(incident.over && emergency.units.every(unit=>unit.state==="parked" || unit.beat),"Cleared crews must get back to their bays");
  assert(![...incident.units].some(unit=>unit.vehicle==="police"),"The police answer no call-outs");
  emergency.reset();
  const quick=emergency.report(city,{...eye,level:2,fire:true,rand:()=>1});
  quick.fires[0].heat=0;
  for(let i=0;i<130;i++) emergency.step(.05,city,null,true,{eye});
  assert(quick.over,"A clear incident must close while crews are still heading there");
  // A crash with no fire brings nobody; now and then a patrol car drives a
  // round and comes home, its whole body on open ground.
  emergency.reset();
  emergency.report(city,{x:143.5,y:-44.5,level:1,fire:false,rand:()=>1});
  const states=new Set();
  for(let i=0;i<20*400;i++) {
    emergency.step(.05,city,null,true,{eye:{x:-90,y:150}});
    for(const unit of emergency.units) {
      assert(!traffic.blockedBody(unit,open),unit.vehicle+" clipped scenery on patrol");
      assert(unit.vehicle==="police" || unit.state==="parked","Only police go out when nothing burns");
      if(unit.vehicle==="police") states.add(unit.state);
    }
    if(states.has("patrol") && emergency.units.every(unit=>unit.state==="parked")) break;
  }
  assert(states.has("patrol") && emergency.units.every(unit=>unit.state==="parked"),"A patrol car must go out and come home");
  emergency.reset();
}

// Newspapers and fighter passes, without a rendering or browser dependency.
{
  const [news,patrol,zagreb]=vm.runInContext("[NewsDesk,AirPatrol,Zagreb]",context);
  const photo=event=>event.x;
  for(let index=0;index<4;index++) {
    news.record(city,{index,source:"player",x:index*5,y:0});
    assert.equal(news.flush(city,photo).length,0,"The first four buildings do not publish an edition");
  }
  news.record(city,{index:3,source:"player",x:15,y:0});
  assert.equal(news.flush(city,photo).length,0,"Repeated reports of a ruin must count once");
  news.record(city,{index:4,source:"player",x:20,y:0});
  const [edition]=news.flush(city,photo);
  assert.equal(edition.headline,"Lunatic on the Loose");
  assert(edition.response && edition.photos.length===2,"The fifth building brings coverage and a response");
  news.record(city,{index:6,source:"patrol",x:22,y:1,name:"Stadion Poljud",headline:"Poljud Is Down"});
  assert.equal(news.flush(city,photo)[0].response,false,"Patrol damage must not dispatch more fighters");
  for(let index=7;index<11;index++) news.record(city,{index,source:"patrol",x:index*5,y:1});
  const [collateral]=news.flush(city,photo);
  assert.equal(collateral.headline,"Air Strikes Leave Streets in Ruins");
  assert.equal(collateral.response,false,"Coverage of accumulated patrol damage must not cause a new patrol");
  assert.equal(news.alien([1,2]).response,false,"The alien edition must not dispatch fighters");
  news.record(zagreb,{index:6,source:"player",x:23,y:4,name:"A high-rise",headline:"A High-Rise Comes Down"});
  assert(news.flush(zagreb,photo)[0].response,"A separate area has its own building indices");
  patrol.dispatch(city);
  const hero={x:1,y:2}, hits=[];
  let marked=null;
  for(let i=0;i<800;i++) {
    patrol.step(.05,city,hero,true,run=>hits.push({x:run.x,y:run.y,jet:run.jet,time:run.time}));
    const run=patrol.active(city);
    if(run && run!==marked) {
      marked=run;
      assert.equal(run.x,hero.x);
      hero.x+=10;
      if(run.pass===0) for(const actor of patrol.poses(run)) checkMesh(patrol.model(actor),"Fighter");
    }
  }
  assert.deepEqual(hits.map(hit=>[hit.x,hit.jet]),[[1,0],[11,1],[21,0],[31,1]]);
  assert(hits.every(hit=>hit.time>=patrol.warning),"Every pass must wait through the warning");
  assert(!patrol.pending(city),"Both fighters leave after two passes each");
  news.reset(); patrol.reset();
}

// Demolition: every placed type collapses in a known way; TNT fuses, chains,
// blasts a house down into walkable rubble; crashes only crack.
{
  const demolition=vm.runInContext("Demolition",context), zagreb=vm.runInContext("Zagreb",context);
  const items=vm.runInContext("Items",context);
  assert(items.ids.includes("tnt") && c.abilities.tnt.key==="T","TNT item and T ability");
  for (const area of [city,zagreb]) {
    // New types fall back to a kind guessed from their size; list them in
    // `kinds` (demolition.js) to choose how they fall.
    for (const o of area.objects) assert(Object.keys(demolition.kinds).includes(demolition.kindOf(o)),"Bad collapse kind for "+o.type);
    assert(area.mapColors.x && !area.rows.some(row=>row.includes("x")),"Rubble 'x' is runtime only and needs a map colour");
    assert(area.setTiles && area.restoreTiles,"Area needs setTiles/restoreTiles for rubble");
  }
  for (const depot of demolition.depots(city)) assert(cityTiles.has(Math.floor(depot.y)*city.width+Math.floor(depot.x)),
    "TNT crate at "+depot.x+","+depot.y+" must stand on reachable ground");
  const mesh=city.build();
  demolition.reset();
  demolition.attach(city,index=>{
    const [from,to]=city.objects[index].faces;
    return mesh.slice(from,to).map((face,k)=>({...face,owner:index,index:from+k}));
  });
  for(const type of ["portParkedCoach","portParkedCar"]) {
    const index=city.objects.findIndex(o=>o.type===type);
    const o=city.objects[index], x=o.x+o.w/2, y=o.y+o.d/2;
    assert.equal(city.tile(Math.floor(x),Math.floor(y)),"m",type+" needs a solid footprint");
    const hit=demolition.blast(city,x,y);
    assert(hit.collapses.some(order=>order.index===index),type+" must take blast damage independently of its lot");
    demolition.reset();
  }
  const crane=city.objects.find(o=>o.type==="skverJib");
  const craneImpact=demolition.crash(city,[[crane.x,crane.y]],9.5,{x:crane.x,y:crane.y});
  assert(!craneImpact.collapses.length && !craneImpact.cracked.length && !craneImpact.windows.length,
    "A collision at the crane foundation must not deform its elevated jib");
  for(const type of ["dalmatiaTower","westgateTower","pointTower"]) {
    const index=city.objects.findIndex(o=>o.type===type);
    const state=demolition.stateOf(city), info=demolition.infoOf(state,index);
    const {base,H}=demolition.statsOf(state,info);
    assert(H>=7,type+" must be tall enough for a floor-level collision test");
    const y=(base.y0+base.y1)/2, z=H*.49;
    const hit=demolition.airContact(city,{x:base.x1+.8,y,z},{x:base.x1-.08,y,z});
    assert.equal(hit?.index,index,type+" must register a cabin collision against its facade");
    const fall=demolition.plan(city,index,{from:hit});
    assert.equal(fall.groups[0].hinge,hit.z,type+" must fracture at the impact height");
    checkMesh(fall.ruin,type+" helicopter-impact ruin");
    if(type==="pointTower") {
      const high=demolition.plan(city,index,{from:{...hit,z:H*.75}});
      assert.equal(high.groups[0].hinge,H*.75,"A higher impact must move the point tower's fracture upward");
    }
  }
  const house=city.objects.findIndex(o=>o.type==="house" && o.x===92 && o.y===16);
  assert(house>=0,"Demolition sample house moved");
  // Fuse: five seconds, and a charge inside another blast follows it.
  demolition.place(city,95.4,18);
  demolition.step(1,city);
  demolition.place(city,95.4,20);
  assert.equal(demolition.step(3.9,city).detonated.length,0);
  assert.equal(demolition.step(.15,city).detonated.length,1,"A charge goes off after five seconds");
  assert.equal(demolition.step(.3,city).detonated.length,1,"A charge in the blast goes off with it");
  // Crashes crack but never bring a building down.
  for (let k=0;k<12;k++) demolition.crash(city,[[94,18]],9.5,{x:95,y:18});
  const cracked=demolition.infoOf(demolition.stateOf(city),house);
  assert(cracked.level>0 && cracked.status==="standing","A crash cracks without collapsing");
  // Three charges beside a house bring it down.
  let order=null;
  for (const [x,y] of [[95.4,18],[95.4,20],[93.5,21.4]]) order=demolition.blast(city,x,y).collapses.find(o=>o.index===house) || order;
  assert(order,"Three charges should collapse a house");
  const collapse=demolition.plan(city,house,{from:order.from});
  checkMesh(collapse.ruin,"House ruin");
  for (const list of collapse.keep.values()) if (list.length) checkMesh(list,"House stump");
  for (const t of [0,.5,1]) for (const quad of demolition.pose(collapse,t))
    assert(quad===null || quad.every(v=>v.every(Number.isFinite)),"Collapse pose must be finite");
  const rubble=demolition.rubbleTiles(collapse);
  assert(rubble.length>=10 && rubble.every(([x,y])=>x>=92 && x<95 && y>=16 && y<21),"Rubble stays inside the footprint");
  // The Manu? tower buckles from the ground up instead of moving as one wall.
  const manus=city.objects.findIndex(o=>o.type==="drzicevaTower");
  const tower=demolition.plan(city,manus);
  assert.equal(new Set(tower.moving.map(m=>m.floor)).size,12,"Keep eleven storeys and the roof frame separate");
  const initial=demolition.pose(tower,0), falling=demolition.pose(tower,.28);
  let earlyDrop=0, highDrop=0;
  for (const [i,part] of tower.moving.entries()) {
    for (const [j,v] of part.face.vertices.entries()) {
      assert(initial[i][j].every((coord,k)=>Math.abs(coord-v[k])<1e-6),"The tower starts in its standing pose");
      const drop=v[2]-falling[i][j][2];
      if (part.floor===0) earlyDrop=Math.max(earlyDrop,drop);
      if (part.floor===9) highDrop=Math.max(highDrop,drop);
    }
  }
  assert(earlyDrop>.4 && highDrop<2.5,"The lower storeys crush while the upper floors are still intact");
  // Landmarks crack only.
  const fort=city.objects.findIndex(o=>o.type==="klisFortress");
  const before=demolition.infoOf(demolition.stateOf(city),fort);
  for (let k=0;k<20;k++) demolition.blast(city,city.objects[fort].x+1,city.objects[fort].y+1);
  assert.equal(before.status,"standing","Landmarks never collapse");
  // Gripe is breached one wall section at a time; what slides can then be finished.
  const gripeAt=city.objects.findIndex(o=>o.type==="gripeFortress"), gripeFort=city.objects[gripeAt];
  const gripeInfo=demolition.infoOf(demolition.stateOf(city),gripeAt);
  demolition.statsOf(demolition.stateOf(city),gripeInfo);
  const southWall={x:gripeFort.x+9,y:gripeFort.y+gripeFort.d/2+8.8};
  // Only the star is solid: the grass right outside every wall is open ground.
  {
    const cx=gripeFort.x+gripeFort.w/2, cy=gripeFort.y+gripeFort.d/2;
    for (const S of gripeInfo.bays.list.filter(p=>p.wall)) {
      const mx=S.ax+S.tx*S.len/2-S.ix*1.4, my=S.ay+S.ty*S.len/2-S.iy*1.4;
      const byGun=gripeInfo.bays.list.some(p=>p.gun && mx>=p.x0-.5 && mx<p.x1+.5 && my>=p.y0-.5 && my<p.y1+.5);
      const tx=Math.floor(mx)+.5-cx, ty=Math.floor(my)+.5-cy, T=vm.runInContext("EastSplit",context).gripeTrace;
      const foot=Math.min(...T.map((p,i)=>{ const q=T[(i+1)%T.length], dx=q[0]-p[0], dy=q[1]-p[1];
        const t=Math.max(0,Math.min(1,((tx-p[0])*dx+(ty-p[1])*dy)/(dx*dx+dy*dy))); return Math.hypot(tx-p[0]-dx*t,ty-p[1]-dy*t); }));
      assert(byGun || foot<.75 || insideGripe(gripeFort,mx,my) || city.walkable(Math.floor(mx),Math.floor(my)) || !(mx>=gripeFort.x && mx<gripeFort.x+gripeFort.w && my>=gripeFort.y && my<gripeFort.y+gripeFort.d),
        `Open ground just outside Gripe's wall section ${S.k} at ${mx.toFixed(1)},${my.toFixed(1)}`);
      assert(demolition.strikeTop(city,S.ax+S.tx*S.len/2+S.ix*.6,S.ay+S.ty*S.len/2+S.iy*.6)>2.9,"A thrown stick strikes the rampart");
    }
    assert(!city.walkable(Math.floor(cx),Math.floor(cy)),"The fort itself stays solid");
  }
  assert.equal(demolition.blast(city,southWall.x,southWall.y).collapses.length,0,"One charge only cracks Gripe");
  const breach=demolition.blast(city,southWall.x,southWall.y).collapses.find(o=>o.index===gripeAt);
  assert(breach && breach.bays.length===1,"The second charge breaches one section");
  const hole=demolition.plan(city,gripeAt,breach);
  assert.equal(gripeInfo.bays.list.filter(p=>p.fallen).length,1,"Only that section falls");
  const slid=gripeInfo.bays.list.filter(p=>p.slid);
  assert(slid.length>0,"Something behind the breach slides down with the earth");
  for (const t of [0,.5,1]) assert(demolition.pose(hole,t).filter(Boolean).every(vs=>vs.every(v=>v.every(Number.isFinite))),"Breach pieces stay finite");
  checkMesh(hole.ruin,"Gripe breach");
  const P=slid[0], second=demolition.blast(city,(P.x0+P.x1)/2+P.slid.dx,(P.y0+P.y1)/2+P.slid.dy).collapses.find(o=>o.index===gripeAt);
  assert(second && second.bays.includes(P.k),"One charge finishes off what slid");
  checkMesh(demolition.plan(city,gripeAt,second).ruin,"Gripe wreck");
  // Any side can be breached, and three sections down bring the rest of that
  // half with them: walls, buildings and the earth fill. Then the other half.
  const parts=gripeInfo.bays.list;
  for (const half of [0,1]) {
    let fell=null;
    for (let n=0;n<3 && !fell?.whole;n++) {
      const S=parts.find(p=>p.wall && p.half===half && !p.fallen && (n>0 || p.k%5===half*2));
      const at={x:S.ax+S.tx*S.len/2-S.ix*.3,y:S.ay+S.ty*S.len/2-S.iy*.3};
      // Slid wreckage beside the wall takes a charge first; keep at it.
      let plan=null, blasts=0;
      while (!S.fallen && blasts<6) {
        blasts++;
        for (const order of demolition.blast(city,at.x,at.y).collapses.filter(o=>o.index===gripeAt)) {
          plan=demolition.plan(city,gripeAt,order);
          for (const t of [0,.5,1]) assert(demolition.pose(plan,t).filter(Boolean).every(vs=>vs.every(v=>v.every(Number.isFinite))),"Gripe pieces stay finite");
          checkMesh(plan.ruin,"Gripe half");
        }
        if (blasts===1) assert(!S.fallen,`One charge only cracks section ${S.k}`);
      }
      assert(S.fallen,`Section ${S.k} (half ${half}) can be breached`);
      fell={whole:gripeInfo.bays.halves[half].fallen,plan};
    }
    assert(fell.whole,`Half ${half} of Gripe gives way after three breaches`);
    assert(parts.filter(p=>p.half===half).every(p=>p.fallen),`Everything in half ${half} is down`);
    assert(fell.plan.tiles.length>60,"The fallen half is rubble to walk on");
    if (!half) assert(parts.some(p=>p.half===1 && !p.fallen),"The east half still stands");
  }
  assert(parts.filter(p=>p.gun).every(p=>!p.fallen),"The cannons by the gate are left alone");
  // Poljud falls like dominoes, starting at the blast and running both ways.
  const stadium=city.objects.findIndex(o=>o.type==="poljud"), ground=city.objects[stadium];
  const west={x:ground.x+3,y:ground.y+ground.d/2};
  let fall=null;
  for (let k=0;k<4 && !fall;k++) fall=demolition.blast(city,west.x,west.y).collapses.find(o=>o.index===stadium);
  assert(fall,"A few charges against the stand should bring the stadium down");
  const domino=demolition.plan(city,stadium,{from:fall.from});
  assert.equal(domino.kind,"domino");
  const starts=domino.groups.map(g=>g.t0);
  assert(domino.groups[domino.first].t0===0 && Math.max(...starts)>3,"The wave starts at the blast and takes seconds to cross");
  assert(starts.filter(t=>t===starts[(domino.first+1)%40]).length===2,"Two chains run round the ring");
  checkMesh(domino.ruin,"Stadium ruin");
  for (const t of [0,.2,.5,.8,1]) for (const quad of demolition.pose(domino,t))
    assert(quad===null || quad.every(v=>v.every(Number.isFinite)),"Stadium pose must be finite");
  assert(demolition.rubbleTiles(domino).length>300,"The stands become rubble");
  // A charge where one already went off deepens that scorch mark rather
  // than adding another (each mark costs shading time on every redraw).
  demolition.reset();
  const marks=demolition.stateOf(city).scorches;
  demolition.blast(city,95.4,23.6); demolition.blast(city,95.7,23.9);
  assert.equal(marks.length,1,"A second charge on the same spot reuses its scorch mark");
  // A new crack that leaves the crack level alone redraws only its band of
  // the facade.
  const sameLevel=[1,2,3,4,5,6].map(()=>demolition.crash(city,[[94,20]],3,{x:93,y:21})).pop();
  assert(sameLevel.cracked.length===0 && sameLevel.windows.length===1 && sameLevel.windows[0].u1>sameLevel.windows[0].u0,
    "A crash at the same crack level redraws a window, not the whole house");
  // Rubble is made of the building's own solid materials, never its glass.
  const ruin=demolition.plan(city,house,{from:{x:95.4,y:22}}).ruin;
  assert(!ruin.some(f=>f.material.texture==="fine" && f.material.color[2]>=f.material.color[0]+20 && f.material.color.reduce((a,b)=>a+b)<330),
    "Window glass must not go into rubble");
  // Ships and boats moored in the water sink: every hull on a water tile is
  // the `sink` kind, two charges at a liner's side send her down, the drawn
  // pose never shows anything under the water, a blast in the sea leaves no
  // scorch, and a stick that lands in open water floats on a short fuse.
  demolition.reset();
  {
    const state=demolition.stateOf(city);
    city.objects.forEach((o,index)=>{
      if (["boat","ferry","portCatamaran","portLiner"].includes(o.type) && city.tile(Math.floor(o.x+o.w/2),Math.floor(o.y+o.d/2))==="~")
        assert.equal(demolition.infoOf(state,index).kind,"sink",o.type+" at "+o.x+","+o.y+" must sink when blown up");
    });
    const liner=city.objects.findIndex(o=>o.type==="portLiner"), ship=city.objects[liner];
    const side={x:ship.x+ship.w/2,y:ship.y-.4};
    let order=null;
    for (let k=0;k<2 && !order;k++) order=demolition.blast(city,side.x,side.y,0,{wet:true}).collapses.find(o=>o.index===liner);
    assert(order,"Two charges at a docked liner's side sink her");
    assert.equal(state.scorches.length,0,"A blast in the water leaves no scorch mark");
    const sinking=demolition.plan(city,liner,{from:order.from});
    assert.equal(sinking.kind,"sink");
    checkMesh(sinking.ruin,"Sunk liner stub and debris");
    for (const t of [0,.3,.6,.85,1]) {
      const {faces,positions}=demolition.posed(sinking,t);
      assert.equal(faces.length,positions.length);
      for (const quad of positions) assert(quad.length===4 && quad.every(v=>v.every(Number.isFinite) && v[2]>=-1e-6),"A sinking hull is drawn only above the water");
    }
    const end=demolition.posed(sinking,1).positions;
    assert(end.length>0 && end.length<sinking.moving.length/4 && Math.max(...end.flat().map(v=>v[2]))<.6,"At rest only a stub of the liner shows");
    assert(demolition.rubbleTiles(sinking).length===0,"A sunk ship turns no tiles to rubble");
    assert(sinking.stubTiles.every(([x,y])=>x>=ship.x-2 && x<ship.x+ship.w+2 && y>=ship.y-2 && y<ship.y+ship.d+2),"The stub stays over the berth");
    demolition.reset();
    const sea={x:ship.x+ship.w/2,y:ship.y+ship.d+6};
    assert.equal(city.tile(Math.floor(sea.x),Math.floor(sea.y)),"~");
    const stick=demolition.toss(city,{x:sea.x,y:sea.y-4},sea);
    let gone=false;
    for (let k=0;k<40 && !stick.afloat;k++) gone=demolition.step(.05,city).detonated.length>0 || gone;
    assert(stick.afloat && !gone && stick.fuse===demolition.floatFuse,"A stick that lands in the sea floats before it goes off");
    demolition.reset();
    const fleet=sailing.create(city), boat=fleet.marina[0];
    const hit=fleet.blast(boat.x+.3,boat.y);
    assert(hit.some(h=>h.vessel===boat && h.sunk) && boat.scuttled,"TNT beside a moored marina boat sinks it");
    for (let k=0;k<80;k++) fleet.drift(.05);
    assert(!fleet.boardable({x:boat.home.land.x,y:boat.home.land.y}) || fleet.boardable(boat.home.land)!==boat,"A sunk boat cannot be boarded");
    fleet.reset();
    assert(!boat.scuttled && boat.hull===100,"Restart refloats the boats");
  }
  demolition.reset();
  assert(!demolition.damaged(city));
  const visit=c.create({...city.start,angle:0},city);
  assert.equal(visit.state.items.tnt,12,"The hero starts with twelve charges");
}
// Koteks and the Hajduk-crest block east of Tvrđava Gripe, across the avenue (dist/koteks.js).
{
  const koteks=vm.runInContext("Koteks",context);
  for (const type of Object.keys(koteks.types)) {
    const placed=city.objects.filter(o=>o.type===type);
    assert.equal(placed.length,1,"Koteks type "+type+" must be placed exactly once");
    const mesh=[]; assert(koteks.draw(mesh,placed[0]),type+" must draw"); checkMesh(mesh,type);
    // Nothing of it hangs over a road.
    for (let y=placed[0].y-1;y<=placed[0].y+placed[0].d;y++) for (let x=placed[0].x-1;x<=placed[0].x+placed[0].w;x++)
      if (x>=placed[0].x && x<placed[0].x+placed[0].w && y>=placed[0].y && y<placed[0].y+placed[0].d)
        assert.notEqual(city.tile(x,y),"r",type+" sits on a road at "+x+","+y);
  }
  const gripe=city.objects.find(o=>o.type==="gripeFortress"), hall=city.objects.find(o=>o.type==="koteksHall"), block=city.objects.find(o=>o.type==="hajdukBlock");
  const across=o=>o.x>=gripe.x+gripe.w && o.y<gripe.y+gripe.d && o.y+o.d>gripe.y;
  assert(across(hall) && across(block),"Koteks and the Hajduk block stand east of Gripe, level with it");
  // The plain white blocks fill the old Koteks plot north of Manuš.
  assert(city.objects.filter(o=>o.type==="whiteBlock" && o.y<-55).length>=5,"White blocks stand where Koteks was");
  for (const name of ["Koteks","Hajdukova zgrada"]) {
    const site=city.sites.find(s=>s.name===name);
    assert(site,name+" must be a site");
    assert(city.walkable(...site.approach) && cityTiles.has(site.approach[1]*city.width+site.approach[0]),name+" approach must be walkable and reachable");
  }
  // The crest: its disc and its letters are on the east wall of the block, inside its footprint's height.
  const crest=[]; koteks.draw(crest,block);
  assert(crest.length>400,"The Hajduk block should carry the crest: "+crest.length+" faces");
}
// The Telegrin flag, the saucer and the black hole (dist/blackhole.js).
{
  const hole=vm.runInContext("BlackHole",context), T=hole.time, state=hole.create(city);
  // The flag stands where the event says, on ground the hero can reach.
  const mast=city.objects.find(o=>o.type==="summitMast");
  assert(mast && mast.x+.5===hole.centre.x && mast.y+.5===hole.centre.y,"The black hole is centred on the summit mast");
  assert(city.walkable(-48,9),"The Telegrin approach must be walkable");
  assert(hole.nearFlag(-47.5,9.5),"Standing on the Telegrin approach sets it off");
  // The timeline runs in order and the countdown is five seconds.
  assert(T.arrive<T.release && T.release<T.land && T.land<T.gone && Math.abs(T.ignite-T.land-5)<1e-9 &&
    T.ignite<T.holdAt && T.holdAt<T.collapseAt && T.collapseAt<T.burst && T.burst<T.done,"The black hole timeline is out of order");
  // The hole is over in three seconds; the horizon never shrinks while it grows and ends at the full radius.
  assert(Math.abs(T.done-T.ignite-3)<1e-9,"The black hole should be over three seconds after the countdown: "+(T.done-T.ignite));
  let last=0;
  for (let u=0;u<=T.grow;u+=.05) { const r=hole.radiusAt(u); assert(r>=last-.15,"The horizon shrank while growing"); last=r; }
  assert(Math.abs(hole.radiusAt(T.grow)-hole.rMax)<.3 && hole.radiusAt(T.burst-T.ignite)===0,"The horizon grows to its full radius and closes");
  // It never covers the sea.
  assert(state.tiles.every(t=>city.tile(t.x,t.y)!=="~"),"The black hole may only cover land");
  assert(hole.rMax>=14 && hole.rMax<=18,"The circle can be walked out of during the countdown: "+hole.rMax);
  // A hero who sets it off and runs straight away gets clear, on foot, with time to spare.
  const exits=[[-47.5,9.5],[-47.5,7.5]];
  for (const [sx,sy] of exits) {
    const seen=new Map([[Math.floor(sy)*city.width+Math.floor(sx),0]]), queue=[{x:Math.floor(sx),y:Math.floor(sy),d:0}];
    let best=Infinity;
    for (let i=0;i<queue.length;i++) {
      const q=queue[i];
      if (Math.hypot(q.x+.5-hole.centre.x,q.y+.5-hole.centre.y)>hole.rMax+2) { best=Math.min(best,q.d); continue; }
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const x=q.x+dx, y=q.y+dy, id=y*city.width+x;
        if (seen.has(id) || !city.walkable(x,y)) continue;
        if (dx && dy && (!city.walkable(q.x+dx,q.y) || !city.walkable(q.x,q.y+dy))) continue;
        seen.set(id,q.d+Math.hypot(dx,dy)); queue.push({x,y,d:q.d+Math.hypot(dx,dy)});
      }
    }
    // Leaving when the ball lands, the hero walks 3.8 tiles a second and must be clear before the fuse ends.
    assert(Number.isFinite(best) && best/3.8<T.fuse-.5,"The hero must be able to walk out of the circle in time: "+best);
  }
  // Run the whole event: every object inside the circle is handed over, nearest first, exactly once.
  hole.start(state);
  const kinds=new Set(); let handed=0, lastD=-1;
  for (let i=0;i<30*50;i++) {
    for (const e of hole.step(state,1/30,{x:0,y:0})) kinds.add(e.type);
    for (const o of state.orders.splice(0)) { assert(o.d>=lastD-1e-9,"Objects go in nearest first"); lastD=o.d; handed++; }
  }
  for (const type of ["thunder","release","land","tick","ignite","hold","collapse","burst"]) assert(kinds.has(type),"Missing event "+type);
  assert.equal(handed,state.targets.length,"Every object in the circle goes in");
  assert(state.won && state.phase==="after" && state.craterOn && state.blocks.length>=9,"The event ends in a crater");
  assert(!hole.swallows(state,hole.centre.x,hole.centre.y),"Nothing is swallowed once the hole has gone");
  // The saucer is a valid mesh at every height of its visit and the crater leaves the sea alone.
  for (const t of [.5,1.2,1.8,2.2,3.1]) {
    const mesh=hole.shipModel(hole.shipAt(t),t);
    checkMesh(mesh,"Saucer at "+t+" s");
  }
  const shader=hole.shader(state,null), water={material:{texture:"adriatic",color:[60,130,150]},upward:true,light:1};
  const ground={material:{texture:"grass",color:[90,130,70]},upward:true,light:1}, packed=((90<<16|130<<8|70)<<8)|46;
  assert.equal(shader(packed,-52,-16,.02,water),packed,"The crater leaves water alone");
  assert.notEqual(shader(packed,hole.centre.x+3,hole.centre.y+2,.02,ground),packed,"The crater scars the ground");
  assert.equal(shader(packed,hole.centre.x+hole.rMax+4,hole.centre.y,.02,ground),packed,"The crater stops at the edge of the circle");
  // Gravity pulls the hero in, gently; a hero it catches spirals to the middle and dies only after the explosion.
  hole.reset(state); hole.start(state);
  while (state.t<T.ignite+1) hole.step(state,1/30,{x:0,y:0});
  const R=state.R, mid=hole.centre;
  assert.equal(hole.pull(state,mid.x+R+12,mid.y,.1),null,"No pull far from the horizon");
  const tug=hole.pull(state,mid.x+R+2,mid.y,.1);
  assert(tug && tug.x<0 && Math.abs(tug.y)<1e-9 && Math.hypot(tug.x,tug.y)<=1.6*.1+1e-9,"Gravity pulls towards the middle, slower than the hero walks");
  assert(hole.swallows(state,mid.x+R-1,mid.y) && !hole.swallows(state,mid.x+R+1,mid.y),"The horizon catches whoever it reaches");
  state.dead=true;
  let at={x:mid.x+R-.5,y:mid.y,angle:0}, spun=0;
  while (!state.absorbed && spun++<30*60) at=hole.capture(state,at,1/30);
  assert(state.absorbed && spun<30*30,"A caught hero is drawn in to the middle in good time: "+spun);
  assert.equal(hole.pull(state,mid.x+R+2,mid.y,.1),null,"A caught hero is not also pulled by the edge");
  while (state.t<T.done-.1) hole.step(state,1/30,{x:0,y:0});
  assert(!hole.doomed(state),"The hero must not die before the explosion is over");
  while (state.t<T.done+.1) hole.step(state,1/30,{x:0,y:0});
  assert(hole.doomed(state) && !state.won,"The hero dies once the explosion is over");
  hole.reset(state);
  assert(!state.started && state.phase==="idle" && !state.craterOn && state.targets.every(t=>!t.taken),"Restart puts the flag back");
  assert(!state.dead && !state.absorbed && !hole.doomed(state),"Restart frees the hero");
}
const html=read("index.html");
for (const id of Object.keys(c.abilities)) {
  for (const prefix of ["skill-","timer-"]) assert(html.includes('id="'+prefix+id+'"'),prefix+id+" missing");
}
console.log(city.width+" × "+city.height+" Split, "+cityTiles.size+" reachable mainland tiles and "+(allLand.size-cityTiles.size)+" island tiles. Landmarks, wardrobe, encounter and HUD passed.");
