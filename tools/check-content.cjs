"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const read = name => fs.readFileSync(path.join(root, "dist", name), "utf8");
// Every 2D canvas stays in main memory. Left to choose, Firefox moves some to the
// graphics card and then copies them back and forth, several frames' time each.
for (const file of fs.readdirSync(path.join(root, "dist")).filter(f=>f.endsWith(".js")))
  assert.ok(!/getContext\(\s*["']2d["']\s*\)/.test(read(file)), `${file}: 2D contexts need {willReadFrequently:true}`);
const context = vm.createContext({ Math });
for (const name of ["world.js","hero.js","wanderer.js","stretch.js","items.js","starting-kit.js","combat.js","dalmatia.js","statue-fx.js","grgur.js","sphinx.js","kerum.js","works.js","sailing.js","orbital.js","kastela.js","kastela-art.js",
  "regional-art.js","details.js","east-split.js","koteks.js","bacvice.js","brodarica.js","gaje-bulata.js","marmontova.js","port.js","cementara.js","solin-motors.js","solin.js","trenerka.js","bunker.js","regional-traffic.js","traffic.js","marjan-data.js","marjan-art.js","marjan.js","lucac.js","city-plan.js","poljud.js","neighbourhoods.js","priko.js","graffiti.js","stations.js","roadway.js","ciovo.js","trogir-plan.js","trogir-art.js","trogir-sights.js","trogir-heritage.js","trogir-sea.js","trogir-farm.js","ciovo-art.js","brodotrogir.js","trogir.js","trogir-land.js","ciovo-towns.js","solin-more.js","rebuild.js","site-art.js","construction.js","split.js","air-response.js","emergency.js","jelacic.js","zagreb.js","house.js","roman-split.js","rift.js","devourer.js","devourer-fight.js","boss.js","encounter.js","pula-kit.js","pula-plan.js","pula-clouds.js","pula-arena.js","pula-city.js","pula.js","pula-life.js","split-life.js","trogir-life.js","crossing.js","star-machine.js","pula-stage.js","scenery.js","aviation.js","demolition.js","blackhole.js","news.js","air-patrol.js","canadair.js","terrain.js","scene.js","market.js","salvage.js"])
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
    assert(["stone","brick","cliff","water","fine","grass","earth","brook","ashlar","pavers","adriatic","stucco","pantile","meadow","rock"].includes(face.material.texture),label+" unknown texture");
  }
}
// Rows beyond the bay are written as authored; Y moves them with the map.
const Y=vm.runInContext("Stretch",context).y;
const cityTiles=reachableFromStart(city);
if (!process.argv[2]) assert(city.width===1475 && city.height===630,"The east coast and Kaštela must fit the default map");
for (const [x,y,code] of [[0,-51,"h"],[3,-39,"h"],[5,-45,"r"],[2,-84,"g"],
  [-176,-19,"e"],[163,59,"a"]]) {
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
// Each road has a continuous carriageway at its authored width.
// Check its full width independently of the order in which plots were built.
const districts=vm.runInContext("Neighbourhoods",context);
const stretch=vm.runInContext("Stretch",context);
for(const points of districts.streets) {
  const street=stretch.line(points,false), halfWidth=districts.roadHalfWidth(points);
  for(let i=1;i<street.length;i++) {
    const [a,b]=street[i-1],[c,d]=street[i],dx=c-a,dy=d-b;
    for(let y=Math.floor(Math.min(b,d)-halfWidth);y<=Math.max(b,d)+halfWidth;y++)
      for(let x=Math.floor(Math.min(a,c)-halfWidth);x<=Math.max(a,c)+halfWidth;x++) {
        if(!districts.roadEligible(x,stretch.back(y))) continue;
        const t=Math.max(0,Math.min(1,((x+.5-a)*dx+(y+.5-b)*dy)/(dx*dx+dy*dy)));
        if(Math.hypot(x+.5-a-t*dx,y+.5-b-t*dy)<=halfWidth)
          assert.equal(city.tile(x,y),"r","Blocked carriageway at "+x+","+y);
      }
  }
}
{
  // Compare the whole smooth road mesh with collision tiles, including the
  // blended junctions outside the original street centre lines.
  const traffic=vm.runInContext("Traffic",context);
  const key=(x,y)=>(y-city.north)*city.width+x-city.west;
  const scenery=new Set(), checked=new Set(), offsets=[.125,.375,.625,.875];
  for(const object of city.objects) {
    if(object.helper || ["roadway","roadDash","crossing"].includes(object.type)) continue;
    if(object.cells) {
      for(const [x,y] of object.cells) scenery.add(key(x,y));
      continue;
    }
    for(let y=Math.floor(object.y);y<object.y+object.d;y++)
      for(let x=Math.floor(object.x);x<object.x+object.w;x++) scenery.add(key(x,y));
  }
  const inside=(points,x,y)=>{
    let hit=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++) {
      const [ax,ay]=points[i],[bx,by]=points[j];
      if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit;
    }
    return hit;
  };
  for(const object of city.objects) {
    if(object.type!=="roadway") continue;
    for(const {kind,points} of object.variant) {
      if(!["asphalt","kerb","pavement"].includes(kind)) continue;
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++)
        for(let x=Math.floor(Math.min(...xs));x<Math.ceil(Math.max(...xs));x++) {
          const id=key(x,y);
          if(checked.has(id) || scenery.has(id)) continue;
          if(offsets.some(dx=>offsets.some(dy=>inside(points,x+dx,y+dy)))) {
            assert(traffic.groundOpen(city,x,y),`Invisible collision on rendered ${kind} at ${x},${y}`);
            checked.add(id);
          }
        }
    }
  }
}
// Include eaves, balconies and canopies in the setback check. Capture the
// actual geometry while performing the normal scene build.
const art=vm.runInContext("Dalmatia",context), draw=art.draw;
const regional=vm.runInContext("RegionalArt",context), drawRegional=regional.draw;
const streetBuildings=new Set(["resnikMobilities","airportGroundServices","house","poljud","spinutTower","kineskiZid","northArena",
  "terraceFlats","brickCourt","cornerFlats","stairTowerFlats","konzum","schoolBlock","cubeBlock","bacviceRedHouse","bacviceResidence","bacviceOffices","bacviceVilla","bacvicePavilion","washingtonBlock","osManus","hrtSplit","drzicevaTower","drzicevaShops",
  "platformHall","lido","bastion","rampart","produceHall","islandChapel","loggia","fermai","lavcevic","lavcevicAnnex","smallMallFrame",
  "banovina","pomorskaPrivreda","branimirFrontage","ambasador","mejeVilla","zvoncacIsland"]);
const newLandmarks=new Set(["nakicPalace","sulphurBaths","bajamontiPalace",
  "synagogue","fineArtsMuseum","sustipanPavilion","campusLibrary","campusFaculties","campusFesb","campusResidence","splitCruiser","splitSlab",
  "splitLoggias","splitPrima","solarPavilion","campusLectureTerrace","campusGlasshouse","campusSundial"]);
const regionalLandmarks=new Set(["airportTerminal","airportFootbridge","boardingMark","runway","parkedJet","resnikLookout","resnikDepot",
  "divuljeRamp","airportServiceTrack","airportBusBays","resnikMobilities","airportGroundServices","taxiEdgeLight",
  "kastelaVines","kastelaYard","pottedCitrus",
  "portTerminal","portCanopy","portRamp","portLiner","portCatamaran","portBeacon",
  "vitturi","kastilac","salonaArena","greatHall","yardWorks","skverJib","portCrane",
  "fermai","lavcevic","lavcevicAnnex","cubeBlock","smallMallFrame","mallCrane","mallHoarding","mallMaterials",
  "branimirFrontage","ambasador","zvoncacIsland"]);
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
const artModules=["EastSplit","Solin","Details","Brodarica","MarjanArt","Lucac","TrogirArt","TrogirSights","TrogirSea","TrogirFarm","CiovoArt"].map(name=>[name,vm.runInContext(name,context)]);
const unplaced=new Set(artModules.flatMap(([,module])=>module.types));
const onRoad=new Set(["bridgeRail","footbridge","cat","gull","parkingLot","trogirRoadBridge","trogirLiftBridge","trogirFootBridge","trogirNewBridge","trogirStall","trogirParasols","trogirLantern","trogirYard","trogirSupermarket","trogirPetrol","trogirBusStation","trogirGateway","trogirGate","trogirPier","ciovoWharf"]);
const solidTypes=new Set(["pointTower","galleryBlock","steppedSlab","bolBlock","familyHouse","newBuild",
  "modernChurch","hospital","faculty","gospaOtok","vranjicChurch","stoneMill","salonaTower","tusculum",
  "cementWorks","springHouse","holyFamily","solinTownhouse","varosHouse","coronationRuins","gripeFortress","bins","playground",
  "brodaricaGreen","brodaricaStriped","brodaricaRose","brodaricaSlate","brodaricaEnd","westgateTower","dalmatiaTower","jokerMall",
  "salonaMall","guliverEnergija"]);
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
          assert.notEqual(city.tile(x,y),"r",o.type+" over asphalt at "+x+","+y+" (placed "+[o.x,o.y,o.w,o.d]+", mesh "+[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)].map(n=>+n.toFixed(1))+")");
    }
    return true;
  };
  return [module,original];
});
{
  const mesh=city.build();
  checkMesh(mesh,"Split");
  for(const item of city.objects) {
    const b=city.bounds(item);
    if(!b) continue;
    for(let i=item.faces[0];i<item.faces[1];i++) for(const [x,y,z] of mesh[i].vertices)
      if(x<b.x0 || x>b.x1 || y<b.y0 || y>b.y1 || z<b.z0 || z>b.z1)
        assert.fail(item.type+" outside its streaming bounds at "+[x,y,z]);
  }
}
for(const [module,original] of originalDraws) module.draw=original;
assert.equal(unplaced.size,0,"Art type never placed: "+[...unplaced].join(", "));
for(const l of vm.runInContext("EastSplit",context).landmarks)
  assert(l.placed,"EastSplit landmark "+l.type+" at "+l.x+","+l.y+" was skipped: its lot is not open p/g/q ground");
// The Jadro runs through Solin under the main road, and Gospin otok is an island.
assert.equal(city.tile(144,Y(-132)),"~","The Jadro stays open between the two crossings");
const detour=vm.runInContext("Kastela.sirinaDetour",context);
const roadNetwork=reachableFromStart({width:city.width,walkable:(x,y)=>city.tile(x,y)==="r"},
  {x:129.5,y:Y(-137.5)});
const kastela=vm.runInContext("Kastela",context);
const airportRoad=[kastela.shift.x-63,kastela.shift.y-144];
for(const [x,y] of [...detour,[90,-156],airportRoad,[178,-127]])
  assert(roadNetwork.has(Math.floor(Y(y))*city.width+Math.floor(x)),"The Širina detour joins the Kaštela, airport and Solin roads");
assert(city.objects.filter(o=>o.type==="sirinaDetourSign").length>=2,"Both approaches are signed");
assert.equal(city.tile(169,Y(-142)),"c","Gospin otok church footprint");
assert.equal(city.tile(169,Y(-145)),"~","Water north of Gospin otok");
const northSite=name=>city.sites.find(site=>site.name===name);
for(const name of ["Crkva Svete Obitelji","Gašpina mlinica","Šuplja crkva","Izvor Jadra","Rupotina","Klis Varoš","Tvrđava Klis"]) {
  const {approach:[x,y]}=northSite(name);
  assert(city.route({x:135.5,y:Y(-121.5)},x,y),name+" must be reachable from Solin");
}
for(let x=165;x<=264;x++) for(let y=Y(-279);y<Y(-209);y++)
  assert.notEqual(city.tile(x,y),"~","Open water behind Klis at "+x+","+y);
const fortress=city.objects.find(o=>o.type==="klisFortress");
assert(fortress.w>=55 && fortress.d>=30,"The fortress must stand on a full ridge");
assert(!city.walkable(fortress.x+30,fortress.y+16),"The crest is solid ground");
assert(!city.walkable(199,Y(-282)) && city.tile(199,Y(-282))==="i","The pass beyond Klis is closed under the cloud bank");
const ridge=city.objects.find(o=>o.type==="mosorRidge");
const cliff=city.objects.find(o=>o.type==="klisRock");
assert(ridge && cliff && cliff.faces[1]>cliff.faces[0],"Klis needs its own cliff geometry");
const demolition=vm.runInContext("Demolition",context), damage=demolition.stateOf(city);
const kind=o=>demolition.infoOf(damage,city.objects.indexOf(o)).kind;
assert.equal(kind(fortress),"shell","Klis walls can collapse separately from their cliff");
assert.equal(kind(cliff),"landmark","Klis limestone survives a collapse");
const backdrop=city.objects.filter(o=>o.type==="mosorBackdrop");
assert(backdrop.length>=2 && backdrop.every(o=>o.y<fortress.y && o.faces[1]>o.faces[0]),
  "Visible ridges extend behind Klis");
for(const type of ["divuljeRails","boardingMark","taxiEdgeLight","runwayLight","coachStation","campusGarage","portBeacon"]) {
  const object=city.objects.find(o=>o.type===type);
  assert(object && !["none","landmark"].includes(kind(object)),type+" must be destructible");
}

const ramp=city.objects.find(o=>o.type==="divuljeRamp");
assert(city.walkable(ramp.x+1,ramp.y-1) && city.tile(ramp.x+1,ramp.y)==="j",
  "The Divulje launch ramp joins the quay");
assert.equal(city.tile(ramp.x+1,ramp.y+ramp.d),"~","The Divulje launch ramp reaches the bay");
const farmSite=northSite("Put prema Trogiru"), airportSite=northSite("Split Airport");
assert.equal(city.tile(...farmSite.approach),"r","The airport road reaches the farms");
assert(city.route({x:airportSite.approach[0]+.5,y:airportSite.approach[1]+.5},...farmSite.approach),
  "The western farms are reachable from the airport");
assert.equal(city.tile(-1120,-85),"i","The land beyond Trogir is closed beneath the clouds");
const [joinX,joinY]=kastela.trogirRoad.at(-1);
assert.equal(city.tile(joinX,Y(joinY)),"r","The Kaštela road joins the Trogir approach");
const coastalCentres=kastela.villages.map(v=>v.x);
assert(coastalCentres.at(-1)-coastalCentres[0]>430,"The seven towns fill the extended shore");
assert(kastela.runway.x<coastalCentres[0]-80 && kastela.runway.x>ramp.x,
  "The airfield is inland from Divulje and west of the historic towns");
assert(city.sites.filter(site=>["Plaža Divulje","Stari Resnik","Gabine"].includes(site.name)).length===3,
  "The western beaches have public approaches");
const trogir=northSite("Trogir");
assert(city.objects.filter(o=>o.x>=trogir.bounds[0] && o.x<trogir.bounds[2] &&
  o.y>=trogir.bounds[1] && o.y<trogir.bounds[3] && /^trogir(House|Palazzo|Shop)$/.test(o.type)).length>150,
  "Trogir's old town is built up");
for(const name of ["Katedrala sv. Lovre","Kula Kamerlengo","Kopnena vrata","Morska vrata","Gradska loža","Most hrvatskih branitelja","Brodogradilište"])
  assert(northSite(name),"Trogir is missing "+name);
for(const name of ["Trogir","Slatine","Mastrinka","Arbanija","Žedno","Okrug Gornji","Okrug Donji","Prizidnica","Mavarštica","Most hrvatskih branitelja","Katedrala sv. Lovre"]) {
  const site=northSite(name);
  assert(site && cityTiles.has(site.approach[1]*city.width+site.approach[0]),
    name+" must have a continuous mainland approach");
}
assert(city.objects.filter(o=>o.type==="forest" && o.x<-318 && o.y>1).length>1700,
  "Čiovo must keep its dense pine canopy");
for(const [x,y] of [[38,92],[108,113],[-35,195],[-34,250]])
  assert.equal(city.tile(x,y),"~","The retired islands must be open sea");

const ruralLots=city.objects.filter(o=>o.x<-658 && o.x>=kastela.coastWest && o.y<Y(-147));
const ruralHomes=ruralLots.filter(o=>["kastelaHouse","kastelaVilla","kastelaFlats"].includes(o.type));
const ruralFields=ruralLots.filter(o=>["kastelaGarden","kastelaVines","kastelaOrchard"].includes(o.type));
assert(ruralHomes.length>=5 && ruralFields.length>=8,
  "Western Resnik should be a strip of working farms with scattered houses");
assert.equal(newLandmarks.size,0,"A new landmark was not placed");
assert.equal(regionalLandmarks.size,0,"A regional landmark was not placed: "+[...regionalLandmarks].join(", "));
assert.equal(city.objects.filter(o=>o.type==="mallCrane").length,2,"Small Mall needs two tower cranes");
assert.equal(city.objects.filter(o=>o.type==="hotelMarjan").length,1,"There is one Hotel Marjan construction site");
assert.equal(city.tile(-62,91),"c","The Zvončac roundabout has a solid centre island");
for(const [x,y] of [[-62,87],[-58,91],[-62,95],[-66,91]])
  assert.equal(city.tile(x,y),"r","The Zvončac roundabout has a continuous carriageway");
assert(city.route({x:-38.5,y:59.5},-82,83),"The waterfront connects Hotel Marjan and Meje");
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
  assert.equal(city.tile(221,75),"j","Zenta's finger pier should connect to the north quay");
  assert.equal(city.tile(221,78),"~","The finger piers should leave a continuous fairway");
  assert.equal(city.tile(214,85),"k","The Zenta breakwater should shelter the basin");
  assert.equal(city.tile(-28,101),"~","ACI Marina should have a clear fairway inside the eastern arm");
  assert.equal(city.tile(-24,101),"k","The ACI breakwater should run back to Sustipan");
  const markers=city.objects.filter(o=>o.type==="swimLine" && o.course);
  assert(markers.length>=8,"Split's bathing coves should have marker lines");
  for(const line of markers) for(const [x,y] of line.course)
    assert.equal(city.tile(Math.floor(x),Math.floor(y)),"~","A floating marker must be over seawater");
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
    if (city.walkable(x,y)) assert(cityTiles.has(y*city.width+x),"Isolated city floor at "+x+","+y);
  }
}
// A whole lap must fit on asphalt, including the bus overhang on a turn.
{
  const traffic=vm.runInContext("Traffic",context), fleet=traffic.create();
  assert.deepEqual(Array.from(fleet.vehicles,v=>v.vehicle),["bus","hatch","wagon","delivery","coach","minibus","flatbed","minibus",
    "police","wagon","fire","pickup","coupe","rover",...Array(4).fill("bus")]);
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
  const traffic=vm.runInContext("Traffic",context);
  const fleet=traffic.create(city), regional=fleet.vehicles.filter(v=>v.region);
  assert.equal(regional.length,16,"Civilian traffic reaches all sixteen regional loops");
  const driven=regional.map(v=>({v,x:v.x,y:v.y,travel:0}));
  for(let frame=0;frame<450;frame++) {
    fleet.step(.05,null,{x:270,y:160});
    for(const record of driven) {
      const {v,x,y}=record, distance=Math.hypot(v.x-x,v.y-y);
      if(distance<1) record.travel+=distance;
      Object.assign(record,{x:v.x,y:v.y});
    }
  }
  for(const {v,travel} of driven) {
    assert(travel>10,v.region+" should have active civilian traffic");
    assert(!traffic.blockedBody(v,(x,y)=>traffic.groundOpen(city,x,y)),v.region+" traffic stays on clear ground");
    checkMesh(traffic.model(v),v.region+" civilian vehicle");
  }
}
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
  for(let fraction=-.46;fraction<=.46;fraction+=.0125) {
    const x=Math.floor(runway.x+runway.length*fraction*Math.cos(runway.angle));
    const y=Math.floor(runway.y+runway.length*fraction*Math.sin(runway.angle));
    assert.equal(city.tile(x,y),"u");
    assert(!city.walkable(x,y));
  }
  assert(city.route({x:2.5,y:-62.5},Math.floor(departures.x),Math.floor(departures.y)));
  const drive=traffic.driving(city), fleet=traffic.create(), driver={...drive.car};
  assert(drive.enter(driver) && drive.driveTo(departures,true));
  const destination={...drive.car.route.at(-1)};
  for(let frame=0;frame<12000 && drive.car.route.length;frame++) {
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
  Object.assign(duelist,{x:24,y:35.6});
  advance(()=>!boss.wind);
  assert.equal(duel.state.hp,100,"Stepping out of the stomp radius should clear it");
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
// The showroom must be able to deliver all three cars at once, with room to
// get into each one and leave the lot.
{
  const [traffic,motors]=vm.runInContext("[Traffic,SolinMotors]",context);
  const drive=traffic.driving(city);
  const site=city.sites.find(site=>site.dealership);
  const customer={x:site.approach[0]+.5,y:site.approach[1]+.5};
  const claimed=Object.keys(motors.catalog).map(id=>{
    const car=drive.acquire(id,drive.vehicles,customer);
    assert.ok(car,id+" has a clear delivery bay");
    assert.equal(drive.acquire(id),null,id+" may be collected only once");
    checkMesh(traffic.model(car),car.name);
    return car;
  });
  for(const car of claimed) {
    const parked=drive.vehicles.filter(other=>other!==car);
    const driver=drive.doors(parked,car)[0];
    assert.ok(driver && drive.enter(driver,car),car.name+" has an accessible door");
    assert(drive.driveTo({x:201.5,y:-178.5},true,parked),car.name+" can leave the forecourt");
    for(let frame=0;frame<300 && car.route.length;frame++) drive.step(.04,driver,0,0,parked);
    assert(!car.route.length,car.name+" reaches the road");
    assert(drive.leave(driver,parked),car.name+" can be parked");
    // Clear the road for the next delivery.
    Object.assign(car,motors.home(car.vehicle));
  }
  const car=claimed[1], driver={x:car.x,y:car.y};
  assert(drive.enter(driver,car));
  Object.assign(car,{x:33.5,y:-50,angle:Math.PI/2});
  car.tune={armour:true,boost:true};
  traffic.damage(car,20,1);
  assert.equal(car.condition,87);
  const wheel=car.wheelRoll;
  drive.step(.04,driver,1,0,[],false,true);
  assert(car.boosting && car.boost<1 && car.wheelRoll!==wheel);
}
// A brief key press can change lanes at speed. The touch stick stays gentler,
// and releasing the steering holds the new heading.
{
  const traffic=vm.runInContext("Traffic",context);
  const drive=traffic.driving({width:40,walkable:()=>true});
  const driver={x:10,y:10}, car=drive.car;
  function turn(touch,speed) {
    Object.assign(car,{x:10,y:10,angle:0,speed,steering:0,occupied:true});
    for(let i=0;i<9;i++) drive.step(1/60,driver,1,1,[],touch);
    const heading=car.angle;
    drive.step(1/60,driver,1,0,[],touch);
    assert.equal(car.angle,heading);
    return heading;
  }
  const cruising=turn(false,8.5);
  assert(cruising>.20 && cruising<.36 && cruising>2*turn(true,8.5),"Desktop steering responds with a short press at speed");
  assert(turn(false,2)>.10,"Desktop steering responds while manoeuvring");
}
// Contact at both bumpers can wedge a stationary car. A wall at one end
// must still allow ordinary reversing without moving the car automatically.
{
  const traffic=vm.runInContext("Traffic",context);
  const drive=traffic.driving({width:40,walkable:(x,y)=>x<12 && x>=0 && y>=0 && y<40});
  const car=drive.car,driver={};
  Object.assign(car,{x:10.64,y:10.5,angle:0,speed:0,occupied:true});
  for(let i=0;i<40;i++) drive.step(.02,driver,1,0,[]);
  assert(Math.abs(car.x-10.64)<.01 && car.angle===0,"A nose against a wall does not trigger recovery");
  for(let i=0;i<20;i++) drive.step(.02,driver,-1,0,[]);
  assert(car.x<10.3 && drive.fits(car,[]),"Reverse clears the wall");

  Object.assign(car,{x:10.75,y:10.5,angle:1.08,speed:5});
  for(let i=0;i<15;i++) drive.step(.02,driver,1,0,[]);
  assert(car.y>11.5 && car.speed>3 && drive.fits(car,[]),"A glancing corner hit retains forward motion");

  Object.assign(car,{x:10.64,y:10.5,angle:0,speed:0});
  const blocker={x:8.83,y:10.5,angle:0,length:.9,width:1.5};
  for(let i=0;i<40;i++) drive.step(.02,driver,1,0,[blocker]);
  assert(drive.fits(car,[blocker]) && (Math.abs(car.y-10.5)>.2 || Math.abs(car.angle)>.2),
    "A car pinned at both ends reaches a clear pose");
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
  const stridePose=(gait,y)=>city.enemyModel({...statue,x:20,y,angle:0,leave:1,gait,pace:1,wind:null,release:0},2);
  const toe=(mesh)=>{
    const gold=mesh.filter(f=>{
      const [r,g,b]=f.material.color;
      return r>=225 && g>=170 && b<=190 && f.vertices.every(v=>v[2]<.45);
    });
    assert(gold.length>0,"The golden toe should be part of Grgur's foot mesh");
    const vertices=gold.flatMap(f=>f.vertices);
    return vertices.reduce((n,v)=>n+v[1],0)/vertices.length;
  };
  const firstStep=stridePose(0,20), duringStep=stridePose(.23,20.23);
  checkMesh(duringStep,"Grgur's walking pose");
  assert(Math.abs(toe(firstStep)-toe(duringStep))<.02,"Grgur's golden toe should stay planted during the stride");
  // His first move rains letters on marked circles; standing still costs blood.
  assert(statue.wind.own && statue.wind.attack==="letters","Grgur opens with the letters");
  until(()=>statue.hazards.length>=5,2,"No letters fell");
  assert(statue.hazards.every(h=>h.type==="zone" && h.style==="letter"));
  until(()=>visit.state.hp<100,3,"A letter must damage a visitor who stands still");
  // The rest of his moves, each dodged or not, come round in turn.
  const seen=new Set();
  for(let i=0;i<60*30;i++) {
    visit.state.hp=100; visit.step(1/60);
    if(statue.wind) seen.add(statue.wind.attack);
    if(i===60*14) statue.hp=statue.maxHp/2;
  }
  for(const move of ["letters","codex","stomp","judge"]) assert(seen.has(move),"Grgur never used "+move+", saw "+[...seen]);
  assert(statue.enraged,"Half his health must rouse him");
  // Walking away does not put him back on the plinth; he follows.
  Object.assign(visitor,{x:45.5,y:24.5});
  const gapBefore=Math.hypot(statue.x-visitor.x,statue.y-visitor.y);
  advance(4);
  assert(!statue.dormant && statue.alert,"Grgur must stay awake");
  assert(Math.hypot(statue.x-visitor.x,statue.y-visitor.y)<gapBefore,"Grgur must follow the hero");
  visit.state.hp=100;
  visit.enterArea(city,city.encounter); assert.equal(visit.state.enemies[0],statue);
  visit.reset(); visit.enterArea(city,city.encounter);
  assert(visit.state.enemies[0].dormant && visit.state.enemies[0]!==statue);
}
// The chair is outside the hotel, with sightlines across the public waterfront.
{
  const visitor={x:city.kerum.x+5,y:city.kerum.y+1,angle:0}, visit=c.create(visitor,city);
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
  Object.assign(visitor,{x:kerum.x-3,y:kerum.y-2});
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
  Object.assign(visitor,{x:kerum.x+11,y:kerum.y+4});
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
// Let a whole pounce play out, then dodge the gaze and the spikes that follow.
{
  const visitor={...city.start,angle:0}, visit=c.create(visitor,city);
  visit.enterArea(city,city.encounter);
  const cat=visit.state.enemies.find(e=>e.kind==="sphinx");
  const {landing,approach}=city.sphinx;
  const until=(condition,seconds,label)=>{
    for(let i=0;i<seconds*60 && !condition();i++) visit.step(1/60);
    assert(condition(),label);
  };
  assert(!city.walkable(city.sphinx.x|0,city.sphinx.y|0) && city.standingPoint(landing));
  visit.step(1/60);
  assert(cat.dormant && !visit.canBolt(cat));
  const rest=city.enemyModel(cat,0);
  checkMesh(rest,"Resting sphinx");
  assert.equal(rest,city.enemyModel(cat,1));
  Object.assign(visitor,approach);
  until(()=>cat.phase==="rise",1,"Sphinx did not wake on approach");
  until(()=>cat.wind,4,"Sphinx did not crouch");
  assert(cat.wind.attack==="pounce" && cat.alert && visit.canBolt(cat) && city.standingPoint(cat));
  checkMesh(city.enemyModel(cat,2),"Crouching sphinx");
  until(()=>cat.pounce?.age>.10,2,"Sphinx did not spring");
  checkMesh(city.enemyModel(cat,3),"Leaping sphinx");
  until(()=>!cat.pounce,1,"Leap did not end");
  assert.equal(visit.state.hp,86,"One leap deals damage once");
  until(()=>cat.wind,4,"Missing the gaze");
  assert.equal(cat.wind.attack,"gaze");
  checkMesh(city.enemyModel(cat,4),"Gazing sphinx");
  until(()=>cat.hazards.some(h=>h.type==="gaze"),2,"No beam");
  until(()=>visit.state.hp<86,2,"The beam must sweep across a visitor who stands still");
  assert.equal(visit.state.hp,71,"One sweep burns once");
  const seen=new Set(["pounce","gaze"]);
  for(let i=0;i<60*30;i++) {
    visit.state.hp=100; visit.step(1/60);
    if(cat.wind) seen.add(cat.wind.attack);
    if(i===60*10) cat.hp=cat.maxHp/2;
  }
  for(const move of ["pounce","gaze","spikes","devils"]) assert(seen.has(move),"The sphinx never used "+move+", saw "+[...seen]);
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
// Take the same hull to the quay and wild shores, then enter the wreck's kill radius.
{
  const player={...city.start}, trip=sailing.create(city), boat=trip.boat;
  assert(!trip.board(player));Object.assign(player,sailing.ports[0].land);assert(trip.board(player));
  assert(!trip.setCourse(city.start)); assert(!trip.setCourse({x:city.west-1,y:90}));
  for(const port of sailing.ports) {
    assert(trip.setCourse(port.water),"No sea route to "+port.name);
    for(let i=0;i<2400 && boat.course.length;i++) {
      assert(!trip.step(1/60,player));assert.equal(city.tile(player.x|0,player.y|0),"~");
    }
    assert.equal(trip.nearbyPort(),port);assert(trip.land(player));assert.equal(boat.port,port);
    assert(trip.board(player));
  }
  for(const [x,y] of [[-170,85],[-262,45],[-306,124]]) {
    const destination={x:x+.5,y:y+.5};
    assert(trip.sailToLand(destination),"Unreachable shore at "+x+","+y);
    for(let i=0;i<12000 && boat.course.length;i++) assert(!trip.step(1/60,player));
    assert.equal(boat.course.length,0);
    const berth={x:boat.x,y:boat.y};
    assert(trip.land(player,destination) && !sailing.ports.includes(boat.port));
    assert(city.canTravel(player,player) && sailing.distance(player,destination)<8,"Landing should stay near "+x+","+y);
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
// Take the tender to the offshore liner, test its clearance and the deep-water berth.
{
  const [split]=sailing.berths;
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
  assert(!trip.setCourse(split.port.water),"Liner must keep clear of the shallow Mandrač quay");
  const moored={x:trip.boat.x,y:trip.boat.y,angle:trip.boat.angle};
  sailTo({x:108.5,y:98.5});
  assert(!trip.land(player),"The open channel has no berth");
  sailTo(sailing.wreck);
  for(let frame=0;frame<180;frame++) assert(!trip.step(.04,player));
  assert(!trip.active.attack && !trip.land(player),"The liner must survive at the wreck and cannot dock there");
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
// Every choice in the editor, from four sides, walking and at rest, and in the beam pose.
for (const [field,{options}] of Object.entries(world.looks)) for (const value of Object.keys(options)) {
  const appearance={...world.looksDefaults,cloak:"madder",light:"iris",[field]:value};
  for (const angle of [0,1.57,3.14,4.71]) {
    checkMesh(world.avatar({...player,angle,appearance},.4,true,{}),field+" "+value);
    checkMesh(world.avatar({...player,angle,appearance},.4,false,{cast:.8,beam:.6,thrust:1}),field+" "+value+" beam");
  }
}
for (const {label,look} of Object.values(world.presets)) {
  for (const [field,value] of Object.entries(look)) assert(Object.hasOwn(world.looks[field].options,value),label+" has an unknown "+field);
  checkMesh(world.avatar({...player,appearance:look},.4,true,{}),label);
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
// The explorer berths near Rt Marjan, reaches the returns, and earns the Palace Key once.
{
  const [Works,Salvage,Items,Market]=vm.runInContext("[Works,Salvage,Items,Market]",context);
  assert.equal(Works.designs.length,8);
  for(const [i,design] of Works.designs.entries()) {
    const yard=Works.create();
    assert(yard.order(i) && !yard.order(i),"Each build has a single catalogue order");
    checkMesh(Works.ship(Works.sections.length,0,0,.37,[],null,i),design.name);
  }
  const voyage=sailing.create(city,{rand:()=>.5}), boat=voyage.great, player={...Works.gangway};
  Object.assign(boat,Works.anchorage,{launched:true,port:sailing.greatPort});
  assert(voyage.board(player,boat) && voyage.sailToLand(Salvage.fisherman),"The explorer can plot a course to Rt Marjan");
  for(let i=0;i<6000 && boat.course.length;i++) voyage.step(.04,player);
  assert(!boat.course.length && voyage.land(player,Salvage.fisherman),"The explorer can go ashore near Rt Marjan");
  assert(city.route(player,Math.floor(Salvage.fisherman.x),Math.floor(Salvage.fisherman.y)),"The fisherman is walkable from the berth");
  assert(voyage.board(player,boat),"The explorer can reboard near Rt Marjan");
  for(const site of Salvage.surveySites) assert(voyage.setCourse(site),site.name+" needs a navigable launch point");
  assert(voyage.sailToLand(Works.gangway),"The explorer can return to Škver");
  const state=Salvage.initial(), bag=Items.empty(), site=Salvage.sites.find(p=>p.loot.includes("palaceKey"));
  const input={x:0,y:0,turn:0,thrust:0};
  const step=seconds=>{ for(let i=0;i<seconds*25;i++) Salvage.stepDive(state,.04,input,true); };
  Salvage.scan(state,site,.04);
  assert.equal(state.found.size,0,"Sonar starts when installed");
  state.radar=true;
  Salvage.scan(state,{x:site.x+25,y:site.y},.04);
  assert(!state.found.has(site),"A return beyond the ring stays unlogged");
  Salvage.scan(state,site,.04);
  assert(state.found.has(site) && Salvage.launch(state,site),"The radar logs a nearby return that can be dived");
  step(3);
  assert.equal(state.phase,"floating");
  Salvage.action(state,bag); step(2);
  assert.equal(state.phase,"bottom");
  const rib=state.dive.hazards.find(hazard=>hazard.kind==="rib");
  Object.assign(state.dive,{x:rib.x-rib.r-13,y:rib.y,angle:0,vx:180,vy:0});
  const air=state.dive.air;
  Salvage.stepDive(state,.04,{...input,x:1},true);
  assert(rib.broken && state.dive.air<air-3,"A fast impact breaks loose timbers and spends oxygen");
  const key=state.dive.items.find(item=>item.id==="palaceKey");
  Object.assign(state.dive,{x:key.x,y:key.y});
  Salvage.action(state,bag);
  step(Market.value(state,"arm")+.08);
  assert.equal(bag.palaceKey,1,"The legendary find is only recoverable once");
  assert.equal(Salvage.recoverable(bag),undefined,"Mate cannot take the unique key");
  step(105);
  assert(state.phase==="deck" && bag.palaceKey===1,"Reserve air returns the diver with the recovered key");
  assert(Salvage.launch(state,site),"A wreck can be revisited for its remaining finds");
  step(3); Salvage.action(state,bag); step(2);
  Object.assign(state.dive,{x:key.x,y:key.y});
  assert.equal(Salvage.itemNear(state),undefined,"Revisiting the wreck does not respawn its key");
}
// The orbital survey unlocks a distinct set of dive sites and a local X-ray pulse.
{
  const [Orbital,Salvage,Items,Kastela]=vm.runInContext("[Orbital,Salvage,Items,Kastela]",context);
  const state=Salvage.initial(), bag=Items.empty(), pad=Kastela.orbitalPad;
  const site=Salvage.surveySites.find(site=>site.orbital), input={x:0,y:0,turn:0,thrust:0};
  for(const phase of ["unfunded","ready","orbit"]) checkMesh(Orbital.model(pad.x,pad.y,phase),"Resnik pad "+phase);
  const boat={great:true,launched:false,sink:0};
  state.euros=Orbital.price;
  assert(!Orbital.purchase(state,boat) && !Salvage.buy(state,"sonar",boat) && state.euros===Orbital.price,
    "A funded captain must launch the explorer before buying anything");
  boat.launched=true;
  assert(Salvage.buy(state,"sonar",boat),"The yard fits upgrades once the explorer is launched");
  state.euros=Orbital.price-1;
  assert(!Orbital.purchase(state,boat) && state.euros===Orbital.price-1,"An unaffordable pad order leaves the wallet alone");
  state.euros++;
  assert(Orbital.purchase(state,boat) && !Orbital.purchase(state,boat) && state.euros===0,"The pad can be funded only once");
  assert(!Orbital.startLaunch(state),"The rocket waits for the pad to finish");
  state.radar=true;
  Salvage.scan(state,site,.04);
  assert(!state.found.has(site),"Sonar cannot discover the orbital returns");
  state.orbital.phase="ready";
  assert(Orbital.startLaunch(state) && !Orbital.startLaunch(state),"The launch console arms only once");
  Orbital.survey(state);
  assert(!state.orbital.scanned,"The survey waits for orbit");
  state.orbital.phase="orbit";
  Orbital.survey(state);
  assert(state.orbital.scanned && Salvage.surveySites.every(site=>state.found.has(site)),"The survey logs the entire chart");
  state.radar=false;
  assert(Salvage.launch(state,site) && !Orbital.ping(state),"Orbital returns can be dived and scanned only after descent");
  for(let i=0;i<80;i++) Salvage.stepDive(state,.04,input,true);
  Salvage.action(state,bag);
  for(let i=0;i<60;i++) Salvage.stepDive(state,.04,input,true);
  assert.equal(state.phase,"bottom");
  const first=state.dive.items[0];
  assert(Orbital.ping(state) && !Orbital.ping(state),"The pulse starts an immediate cooldown");
  assert(state.dive.echoes.some(echo=>echo.item===first),"A nearby find is tracked");
  assert(state.dive.echoes.length<state.dive.items.length,"A pulse has finite range");
  state.dive.elapsed=state.dive.nextPulse;
  state.recovered.add(site.name+first.i);
  assert(Orbital.ping(state) && !state.dive.echoes.some(echo=>echo.item===first),"Recovered artifacts no longer return an echo");
}
// The second haul of finds, what the yard charges, and what the explorer can take.
{
  const [Works,Salvage,Items,Market,Orbital,Bacvice]=vm.runInContext("[Works,Salvage,Items,Market,Orbital,Bacvice]",context);
  const best={Common:1,Rare:1.25,Mythic:1.4};
  const worth=id=>Math.round(Market.prices[id]*(best[Items.catalog[id].rarity] ?? 0));
  const siteWorth=site=>site.loot.reduce((n,id)=>n+(id==="palaceKey"?0:worth(id)),0);
  for(const id of new Set(Salvage.surveySites.flatMap(site=>site.loot))) {
    assert(Items.catalog[id]?.icon?.length===16 && Items.catalog[id].icon.every(row=>row.length===16),id+" needs a 16 × 16 icon");
    if(id!=="palaceKey") assert(Market.prices[id]>0,id+" needs a price");
    checkMesh(Items.groundModel({item:id,x:0,y:0}),id);
  }
  for(const id of ["clayPipe","navyButton","cannonball","urchinFossil","messageBottle","issaDrachma","filigreeButton","spyglass",
    "muranoFish","glagoliticTablet","spongeHelmet","illyrianHelmet","bronzeHand"])
    assert(Salvage.surveySites.some(site=>site.loot.includes(id)),id+" must lie at a dive site");
  const layouts={reef:7,wreck:8,temple:7,cistern:7};
  for(const site of Salvage.surveySites) assert(site.loot.length<=layouts[site.theme],site.name+" has more finds than seabed places");
  // Fittings priced against the sea: a first tier for a decent dive, the last
  // ones for the great pieces, the whole refit most of what the sea holds.
  const sonarValue=Salvage.sites.reduce((n,s)=>n+siteWorth(s),0), seaValue=Salvage.surveySites.reduce((n,s)=>n+siteWorth(s),0);
  const values=Salvage.sites.map(siteWorth).sort((a,b)=>a-b), median=values[values.length>>1];
  const refit=Market.upgrades.reduce((n,u)=>n+u.prices.reduce((a,b)=>a+b,0),0)+Orbital.price;
  const commonTop=Math.max(...Object.keys(Market.prices).filter(id=>Items.catalog[id]?.rarity==="Common").map(worth));
  for(const u of Market.upgrades) {
    assert(u.prices.every((p,i)=>!i || p>u.prices[i-1]*2),u.name+" tiers should each cost well over the last");
    assert(u.prices[0]>commonTop && u.prices[0]<median,u.name+": a first tier should cost more than a find and less than a wreck");
    assert(u.prices[2]>values[values.length>>2]*1.3,u.name+": the last tier should need several wrecks");
  }
  assert(refit>seaValue*.5 && refit<seaValue*1.1,`A full refit (€${refit}) should be most of the sea's worth (€${seaValue})`);
  assert(Orbital.price<seaValue-sonarValue,"The satellite must pay for itself in what it charts");
  const fix=Market.repairQuote(40,1e6);
  assert(fix.to===100 && fix.cost<median,"Mending a holed hull costs less than one wreck brings in");
  assert(Market.rebuildPrice>median && Market.rebuildPrice<refit*.2,"A new explorer costs more than a wreck pays and far less than her fittings");
  const patched=Market.repairQuote(10,0);
  assert(patched.to===Market.patch && patched.cost===0 && patched.free,"A broke captain gets a free patch");
  assert.equal(Market.repairQuote(50,0),null,"A patched hull is only mended for money");
  assert.equal(Market.repairQuote(50,41).to,60,"Part of a repair is sold at the percent rate");
  assert.equal(Market.repairQuote(100,500),null,"A sound hull needs nothing");
  const wallet={euros:0,debt:300};
  assert(Market.credit(wallet,200)===200 && wallet.euros===0 && wallet.debt===100,"Sales go to the yard first");
  assert(Market.credit(wallet,250)===100 && wallet.euros===150 && wallet.debt===0,"Then into the wallet");
  const owed=Market.rebuildQuote(500);
  assert(owed.paid===500 && owed.owed===Market.rebuildPrice-500,"What a rebuild cannot take from the wallet is owed");
  // The explorer is an ice-class hull, and the Reinforced hull fitting makes her tougher still.
  const trip=sailing.create(city,{rand:()=>.5}), great=trip.great, hero={...Works.gangway};
  Object.assign(great,Works.anchorage,{launched:true,port:sailing.greatPort});
  let charges=0;
  while(!great.sink && charges<40) { trip.blast(great.x,great.y+3,3.5); charges++; }
  assert(charges>=8,"Eight charges against her side before the explorer goes down, not "+charges);
  trip.reset(); Object.assign(great,Works.anchorage,{launched:true,port:sailing.greatPort,armour:Market.upgradeById.armour.values[3]/100});
  let armoured=0;
  while(!great.sink && armoured<60) { trip.blast(great.x,great.y+3,3.5); armoured++; }
  assert(armoured>=charges*2,"Full armour should more than double what she can take");
  trip.reset(); Object.assign(great,Works.anchorage,{launched:true,port:sailing.greatPort,repairing:true});
  trip.blast(great.x,great.y+3,3.5);
  assert.equal(great.hull,100,"Nothing touches her while she is in for repairs");
  assert(!trip.canBoard({...Works.gangway},great),"Nobody boards her in the berth");
  // Marks: none when sound, more and worse as she is hurt, drawable on every design.
  assert(Works.scarLevels(100).every(v=>v===0) && Works.scarLevels(5).every(v=>v>0),"Marks follow the hull");
  for(let h=100;h>0;h-=7) {
    const a=Works.scarLevels(h), b=Works.scarLevels(h-7);
    assert(b.every((v,i)=>v>=a[i]),"Marks never heal as the hull drops");
  }
  for(const [i] of Works.designs.entries()) {
    checkMesh(Works.scars([],0,0,.4,Works.scarLevels(3),i),"explorer marks "+i);
    checkMesh(Works.patches([],0,0,.4,[{k:0,heat:1,paint:0},{k:3,heat:0,paint:1}],i),"repair plates "+i);
  }
  // The repair runs from the anchorage to the berth and back, every hook
  // position inside the crane's reach, every plate seated in turn.
  for(let plates=1;plates<=5;plates++) {
    const yard=Works.create();
    Object.assign(yard,{phase:"afloat",placed:Works.sections.length,launched:true,lines:[true,true]});
    assert(yard.startRepair({plates,from:20,to:100,cost:320}) && !yard.startRepair({plates,from:20,to:100}),"One repair at a time");
    let seated=0, steps=0;
    while(yard.repair && steps<20000) {
      yard.step(.05,{x:0,y:0}); steps++;
      const pose=yard.repair?.pose;
      if(!pose) break;
      assert(pose.seated>=seated && pose.seated<=plates,"Plates go on one at a time");
      seated=pose.seated;
      if(pose.hook) {
        const {x,y}=pose.hook;
        assert(x>=Works.reach.x0-.01 && x<=Works.reach.x1+.01 && y>=Works.reach.y0-.01 && y<=Works.reach.y1+.01,`The hook leaves the crane's reach at ${x},${y}`);
      }
      const {ship}=pose, {anchorage,berth,rails}=Works;
      assert(ship.x>=anchorage.x-.01 && ship.x<=berth.x+.01 && ship.y<=berth.y+.01 && ship.y>=anchorage.y-.01,"She stays between her anchorage and the berth");
      // Alongside the rails' ends she is already square between them.
      assert(ship.y<rails.north-4 || (ship.x-9>rails.west && ship.x+9<rails.east),`She fouls the gantry at ${ship.x},${ship.y}`);
    }
    assert(yard.repaired?.to===100 && seated===plates && !yard.repair,"The repair finishes with every plate on");
    assert(Math.abs(steps*.05-Works.repairLength(plates))<.2,"The repair takes as long as it says");
  }
  // A replacement explorer builds and launches herself.
  for(const design of [0,5]) {
    const yard=Works.create();
    assert(yard.order(design),"The yard takes the order");
    yard.autopilot=true;
    let t=0;
    while(!yard.launched && t<400) { yard.step(.04,{x:0,y:0}); t+=.04; }
    assert(yard.launched && yard.placed===Works.sections.length && !yard.autopilot,"The yard crew builds and launches a replacement on its own (design "+design+", "+t.toFixed(1)+" s)");
  }
  // A cleared wreck fills again with everyday and rare pieces, never the great ones or the key.
  {
    const state=Salvage.initial(), site=Salvage.sites.find(s=>s.loot.includes("palaceKey"));
    site.loot.forEach((_,i)=>state.recovered.add(site.name+i));
    Salvage.tick(state,1);
    assert(state.restock[site.name]>0,"An emptied site is marked for the swell");
    Salvage.tick(state,Salvage.restockAfter);
    site.loot.forEach((id,i)=>{
      const back=!state.recovered.has(site.name+i), kind=Items.catalog[id].rarity;
      assert.equal(back,kind==="Common" || kind==="Rare",`${id} (${kind}) ${back?"came back":"stayed gone"}`);
    });
  }
  // Bathers off every other beach, in the water, as at Bačvice.
  const lines=city.objects.filter(o=>o.type==="swimLine" && o.course);
  const shores=city.objects.filter(o=>o.type==="shoreBathers");
  assert(shores.length>=6,"Every beach with a buoy line gets bathers");
  for(const o of shores) {
    const mesh=[];
    Bacvice.draw(mesh,o);
    assert(o.people.length>=10,`Too few bathers by ${city.roomAt(o.x+o.w/2,o.y+o.d/2).name} (${o.people.length})`);
    for(const p of o.people) {
      assert.equal(city.tile(Math.floor(p.x),Math.floor(p.y)),"~","A bather stands in the water");
      assert(p.to>p.from,"Each bather has faces to hide when run over");
    }
  }
  assert(lines.length===shores.length+2,"Bačvice and Ovčice keep their own bathers");
}

// Local boats leave the marina, fish or cruise, and turn up at other harbours.
{
  let seed=29;
  const trip=sailing.create(city,{rand:()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32});
  const {fleet}=trip.locals, states=new Set(), ports=new Set();
  const designs=new Map(fleet.map(boat=>[boat.kind,boat]));
  assert.equal(designs.size,4,"The roaming fleet should have four hull shapes");
  for(const boat of designs.values()) {
    assert(boat.design.length>2.45 && boat.design.length<3.5,"Local hulls should stay between the old skiffs and player boats");
    checkMesh(sailing.boatModel(boat,0,true),"local "+boat.kind);
  }
  assert.deepEqual([...new Set(fleet.map(b=>b.home.port))],[0,1],"Local berths in ACI and Zenta");
  for(let tick=0;tick<16000;tick++) {
    trip.locals.step(.05,()=>false);
    const active=fleet.filter(b=>b.state!=="moored");
    assert(active.length<=5,"The sea should never be crowded with local traffic");
    for(const b of active) {
      assert.equal(city.tile(Math.floor(b.x),Math.floor(b.y)),"~","Local traffic must stay in open water");
      states.add(b.state);
    }
    for(const b of fleet) if(b.berth && b.berth.port!==b.home.port) ports.add(b.berth.port);
  }
  assert(states.has("fishing") && states.has("returning") && states.has("docking") && ports.size>=2,
    "Fishing, return trips and visits between harbours should all take place");
  trip.reset();
  assert(fleet.every(b=>b.state==="moored" && b.berth===b.home),"Restart should restore the original moorings");
  const target=fleet[0], hero={};
  Object.assign(target,{x:.5,y:131.5,angle:0});
  Object.assign(trip.boat,{x:.5,y:124.5,angle:0,afloat:true});
  assert(trip.helmTo({x:.5,y:137.5}),"The player's boat can steer directly at the local boat");
  const impacts=[];
  for(let tick=0;tick<60 && !target.sink;tick++) trip.step(.05,hero,boat=>impacts.push(boat));
  assert(impacts.length===1 && impacts[0]===target && target.scuttled && !target.hull,
    "Ramming a local boat should sink it and report the impact once");
  trip.drift(.5);
  assert(target.sink>.5 && trip.boat.hull>0,"The wreck should settle while the player's boat remains afloat");
  trip.reset();
  assert(target.hull===100 && !target.sink,"Restart should restore a sunken local boat");
}

// HRT covers major damage from the air. Emergency vehicles handle city fires.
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
  Object.assign(air.current(),{state:"grounded",z:12});
  air.step(.05,()=>({z:12}));
  assert.equal(air.current().state,"grounded","A sound roof supports the helicopter");
  air.step(.05,()=>({z:0}));
  assert(air.current().state==="falling" && air.current().z<12,"Losing a roof starts a fall");
  let impact=null;
  for(let i=0;i<40 && !impact;i++) impact=air.step(.05,()=>({z:0}));
  assert(impact?.z===0 && air.current().state==="disabled" && air.fragments.length>0,
    "The helicopter should break up on impact with the ground");
  air.reset();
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
  let sprayed=false;
  for(let i=0;i<2400;i++) {
    emergency.step(.05,city,null,true,{eye});
    for(const unit of emergency.units) {
      assert(!traffic.blockedBody(unit,open),unit.vehicle+" clipped scenery on a Palace call-out");
      if(unit.vehicle==="fire") {
        seen.add(unit.state);
        if(!sprayed && emergency.spraying(unit)) {
          checkMesh(emergency.model(unit,1),"Fire engine with its water cannon aimed");
          sprayed=true;
        }
      }
    }
    if(incident.over && emergency.units.every(unit=>unit.state==="parked" || unit.beat)) break;
  }
  assert(seen.has("scene") && seen.has("return") && sprayed,"A Palace fire needs an engine that arrives, sprays and leaves");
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
  const house=city.objects.findIndex(o=>o.type==="house" && o.x===12 && o.y===26);
  assert(house>=0,"Demolition sample house moved");
  // Fuse: five seconds, and a charge inside another blast follows it.
  demolition.place(city,15.4,28);
  demolition.step(1,city);
  demolition.place(city,15.4,30);
  assert.equal(demolition.step(3.9,city).detonated.length,0);
  assert.equal(demolition.step(.15,city).detonated.length,1,"A charge goes off after five seconds");
  assert.equal(demolition.step(.3,city).detonated.length,1,"A charge in the blast goes off with it");
  // Crashes crack but never bring a building down.
  for (let k=0;k<12;k++) demolition.crash(city,[[14,28]],9.5,{x:15,y:28});
  const cracked=demolition.infoOf(demolition.stateOf(city),house);
  assert(cracked.level>0 && cracked.status==="standing","A crash cracks without collapsing");
  // Three charges beside a house bring it down.
  let order=null;
  for (const [x,y] of [[15.4,28],[15.4,30],[13.5,31.4]]) order=demolition.blast(city,x,y).collapses.find(o=>o.index===house) || order;
  assert(order,"Three charges should collapse a house");
  const collapse=demolition.plan(city,house,{from:order.from});
  checkMesh(collapse.ruin,"House ruin");
  for (const list of collapse.keep.values()) if (list.length) checkMesh(list,"House stump");
  for (const t of [0,.5,1]) for (const quad of demolition.pose(collapse,t))
    assert(quad===null || quad.every(v=>v.every(Number.isFinite)),"Collapse pose must be finite");
  const rubble=demolition.rubbleTiles(collapse);
  assert(rubble.length>=10 && rubble.every(([x,y])=>x>=12 && x<15 && y>=26 && y<31),"Rubble stays inside the footprint");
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
  demolition.blast(city,15.4,33.6); demolition.blast(city,15.7,33.9);
  assert.equal(marks.length,1,"A second charge on the same spot reuses its scorch mark");
  // A new crack that leaves the crack level alone redraws only its band of
  // the facade.
  const sameLevel=[1,2,3,4,5,6].map(()=>demolition.crash(city,[[14,30]],3,{x:13,y:31})).pop();
  assert(sameLevel.cracked.length===0 && sameLevel.windows.length===1 && sameLevel.windows[0].u1>sameLevel.windows[0].u0,
    "A crash at the same crack level redraws a window, not the whole house");
  // Rubble is made of the building's own solid materials, never its glass.
  const ruin=demolition.plan(city,house,{from:{x:15.4,y:32}}).ruin;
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
  assert.equal(visit.state.items.tnt,30,"The hero starts with thirty charges");
}
// Lučac and the port's long buildings can come down from one damaged frontage.
{
  const demolition=vm.runInContext("Demolition",context);
  for (const type of ["kapetanija","dalmacijavino","portAuthority","portTerminal",
    "turistPalace","school","dominicanChurch","dominicanCloister"]) {
    demolition.clear(city);
    const index=city.objects.findIndex(o=>o.type===type);
    const {x,y,w,d}=city.objects[index];
    const state=demolition.stateOf(city);
    const info=demolition.infoOf(state,index);
    const {base}=demolition.statsOf(state,info);
    const front={x:base.x0+(base.x1-base.x0)*.3,y:y+d+.3};
    let order;
    for (let charge=0;charge<8 && !order;charge++)
      order=demolition.blast(city,front.x,front.y).collapses.find(h=>h.index===index);
    assert(order,type+" must collapse after charges against its frontage");
    const collapse=demolition.plan(city,index,order);
    assert.equal(collapse.kind,"pancake",type+" must fall across its whole footprint");
    assert.deepEqual({...collapse.tiles[0]},{x,y,w,d});
    assert(collapse.cut<=1.5,type+" must leave only a low stump");
    assert(!info.bays,type+" must fall in one collapse");
    assert(demolition.rubbleTiles(collapse).some(([tx,ty])=>tx===x && ty===y),type+" must open its outside wall to walking");
    checkMesh(collapse.ruin,type+" rubble");
  }
  demolition.clear(city);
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
  assert(city.walkable(-108,42),"The Telegrin approach must be walkable");
  assert(hole.nearFlag(-107.5,42.5),"Standing on the Telegrin approach sets it off");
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
  const exits=[[-107.5,42.5],[-107.5,40.5]];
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
// The Palace Key, the keyhole and Roman Split.
{
  const [kit,items,realm,rift,cargo]=vm.runInContext("[StartingKit, Items, RomanSplit, Rift, Combat]",context);
  assert(items.catalog.palaceKey?.name==="Palace Key","The key needs its own catalog entry");
  assert.equal(items.empty().palaceKey,0,"An empty bag has no key: the grant is separate");
  const bag=items.empty(); kit.grant(bag); kit.grant(bag);
  assert.equal(bag.palaceKey,0,"The Palace Key must be recovered at sea");

  const k=rift.keyhole, kx=Math.floor(k.x), ky=Math.floor(k.y);
  assert(!city.walkable(kx,ky) && !realm.walkable(kx,ky),"The keyhole is a solid stone in both maps");
  let approaches=0;
  for(let y=ky-2;y<=ky+2;y++) for(let x=kx-2;x<=kx+2;x++) {
    const spot={x:x+.5,y:y+.5};
    if(!rift.near(spot) || !city.standingPoint(spot)) continue;
    approaches++;
    assert(realm.standingPoint(spot),"Turning the key at "+x+","+y+" would put the hero in a wall");
  }
  assert(approaches>=4,"The keyhole needs open ground round it");

  // Every open tile of the realm joins up, and every one lies inside the seal.
  const open=reachableFromStart(realm);
  let tiles=0;
  const {x0,y0,x1,y1}=realm.perimeter;
  for(let y=realm.north;y<realm.north+realm.height;y++) for(let x=realm.west;x<realm.west+realm.width;x++) {
    if(!realm.walkable(x,y)) continue;
    tiles++;
    assert(x>=x0 && x+1<=x1 && y>=y0 && y+1<=y1,"Open ground outside the perimeter at "+x+","+y);
  }
  assert.equal(open.size,tiles,"Unreachable ground in Roman Split");
  assert(tiles>900,"The realm is too cramped");
  for(const site of realm.sites) {
    const [x,y]=site.approach;
    assert(realm.walkable(x,y),site.name+" approach is blocked");
    assert.equal(realm.roomAt(x+.5,y+.5).name,site.name);
  }
  // Teleporting stays in the realm.
  const hero={...realm.start,angle:0}, fighting=cargo.create(hero,realm);
  kit.grant(fighting.state.items);
  assert(fighting.cast("teleport",{x:hero.x+3,y:hero.y}) && hero.x>realm.start.x+2,"Teleport must work inside the realm");
  for(const far of [{x:5,y:27},{x:90,y:27},{x:44.5,y:-20},{x:44.5,y:90}]) {
    Object.assign(hero,realm.start); fighting.state.cooldown.teleport=0;
    fighting.cast("teleport",far);
    assert(realm.standingPoint(hero),"Teleport left the realm towards "+far.x+","+far.y);
    assert(hero.x>x0 && hero.x<x1 && hero.y>y0 && hero.y<y1);
  }
  checkMesh(realm.build(),"Roman Split");
  checkMesh(items.groundModel({item:"palaceKey",x:44.5,y:30.5}),"Dropped Palace Key");

  // The change runs gather → race → done, and back glide → contract → done.
  for(const calm of [false,true]) for(const [make,first,second] of [[rift.enter,"gather","race"],[rift.unlock,"glide","contract"]]) {
    const state=make(calm); state.max=30;
    const ended=[], radii=[];
    assert.equal(state.phase,first);
    for(let i=0;i<600 && state.phase!=="done";i++) {
      const done=rift.step(state,1/60);
      if(done) ended.push(done);
      if(state.phase===second) radii.push(rift.radius(state));
    }
    assert.deepEqual([...ended],[first,second]);
    const grows=second==="race";
    assert(radii.every((r,i)=>!i || (grows?r>=radii[i-1]:r<=radii[i-1])),"The ring must "+(grows?"grow":"close"));
  }
}
// The Devourer's attacks: each warns before it lands and can be escaped.
{
  const [monster,fighting,realm]=vm.runInContext("[Devourer, DevourerFight, RomanSplit]",context);
  const rules=fighting.rules;
  const stage=(at,only)=>{
    const duel=fighting.create(monster.spot,monster.facing), hero={...at,angle:0}, events=[], hurts=[];
    const env={player:hero,area:realm,statues:monster.statues(),
      hurt:(amount,cause)=>{ hurts.push([amount,cause]); return true; },
      burn:()=>events.push("burn"),event:name=>events.push(name)};
    const run=(seconds,each)=>{ for(let t=0;t<seconds;t+=1/30) { each?.(); duel.step(1/30,env); } };
    if(only) { duel.state.rest=0; for(const id of Object.keys(duel.state.cooldown)) duel.state.cooldown[id]=id===only?0:999; }
    return {duel,hero,events,hurts,run};
  };
  const near={x:monster.spot.x+4,y:monster.spot.y+5};
  {
    const {duel,hurts,run}=stage(near);
    run(rules.grace+.1);
    assert(duel.threats().rush?.lanes.length===9 && !hurts.length);
    run(rules.rush.warn+rules.rush.travel);
    assert.equal(hurts.length,1);
    assert.equal(hurts[0][1],"nineLives");
  }
  for(const attack of ["pounce","cradle"]) for(const dodge of [false,true]) {
    const {duel,hero,hurts,run}=stage(near,attack);
    const r=rules[attack];
    run(.2);
    const pack=duel.threats().pack;
    assert(pack.marks.length && !hurts.length);
    assert.equal(duel.pose().away.size,pack.cats.length);
    run(r.warn+2*r.gap+1.7,()=>{ if(dodge) hero.x+=3.8/30; });
    assert.equal(hurts.length,dodge?0:attack==="pounce"?3:2,attack+" damage");
    assert(!duel.threats().pack && !duel.pose().away);
  }
  for(const distance of [2,6,10]) {
    const {duel,hero,hurts,run}=stage(near,"seal");
    run(.1);
    assert(duel.threats().seal && !hurts.length);
    hero.x=monster.spot.x+distance; hero.y=monster.spot.y;
    run(rules.seal.warn);
    assert.equal(hurts.length,distance===6?1:0);
  }
  {
    const {duel,events,hurts,run}=stage(near,"beam");
    run(.1);
    assert.equal(duel.state.act?.type,"beam");
    assert(duel.threats().beam.charging && !hurts.length,"The beam is shown before it fires");
    run(rules.beam.charge+rules.beam.sweep);
    assert(events.includes("burn") && hurts.length===1 && hurts[0][1]==="soulBeam","The sweep cuts walls and hits once");
  }
  {
    // Behind it is out of the sweep.
    const {duel,hero,hurts,run}=stage(near,"beam");
    run(.1);
    const a=duel.state.act.aim+Math.PI;
    hero.x=duel.state.x+Math.cos(a)*5; hero.y=duel.state.y+Math.sin(a)*5;
    run(rules.beam.charge+rules.beam.sweep);
    assert(!hurts.length,"The beam must miss behind it");
  }
  {
    const {duel,events,hurts,run}=stage(near,"meteor");
    run(rules.meteor.cast*.3+.2);
    assert(duel.state.meteors.length && !hurts.length,"A ring warns before a soul lands");
    run(rules.meteor.cast+rules.meteor.delay);
    assert(events.includes("meteor") && hurts.some(([,c])=>c==="soulRain"),"A hero who stands still is hit");
    run(1); assert.equal(duel.state.meteors.length,0);
  }
  {
    // Stepping out of each ring as it opens is enough.
    const {duel,hero,hurts,run}=stage(near,"meteor");
    run(4,()=>{
      for(const m of duel.state.meteors) {
        const dx=hero.x-m.x, dy=hero.y-m.y, d=Math.hypot(dx,dy);
        if(m.age<m.delay && d<m.radius+.2) { hero.x+=(d?dx/d:1)*3.8/30; hero.y+=(d?dy/d:0)*3.8/30; break; }
      }
    });
    assert(!hurts.length,"A hero who steps out of the rings escapes: "+hurts.length);
  }
  {
    const {duel,hero,events,hurts,run}=stage(near,"vortex");
    const before=Math.hypot(hero.x-monster.spot.x,hero.y-monster.spot.y);
    run(rules.vortex.open-.1); assert(duel.threats().vortex && !hurts.length && hero.x===near.x,"The pull is shown before it starts");
    run(rules.vortex.pull+.2);
    assert(hurts.some(([,c])=>c==="devoured") && events.includes("bite"),"A hero who stands still is swallowed");
    assert(Math.hypot(hero.x-duel.state.x,hero.y-duel.state.y)>before-1,"It spits the hero back out");
    assert(realm.canTravel(hero,hero),"Spat into a wall");
  }
  {
    // Walking away beats the pull.
    const {duel,hero,hurts,run}=stage(near,"vortex");
    run(rules.vortex.open+rules.vortex.pull,()=>{ const d=Math.hypot(hero.x-duel.state.x,hero.y-duel.state.y);
      const to={x:hero.x+(hero.x-duel.state.x)/d*3.8/30,y:hero.y+(hero.y-duel.state.y)/d*3.8/30};
      if(realm.canTravel(hero,to)) Object.assign(hero,to); });
    assert(!hurts.length,"Walking must beat the pull");
  }
  {
    // It follows, stops short of the hero and stays inside the realm.
    const {duel,hero,run}=stage({x:monster.spot.x-12,y:monster.spot.y+2},"none");
    run(20);
    const d=Math.hypot(duel.state.x-hero.x,duel.state.y-hero.y);
    assert(d<Math.hypot(monster.spot.x-hero.x,monster.spot.y-hero.y)-1,"It does not follow: "+d);
    assert(d>=rules.keep-.05,"It drifts onto the hero");
    assert("pqsx".includes(realm.tile(Math.floor(duel.state.x),Math.floor(duel.state.y))));
    duel.reset(); assert(duel.state.x===monster.spot.x && !duel.state.meteors.length);
  }
  for(const [name,act] of [["at rest",{}],["jaws open",{maw:1,lean:.6}],["hurling",{raise:1}],["swallowing",{maw:1,spread:1}],["drifting",{pace:1,gait:1}]])
    checkMesh(monster.model(monster.pose(99),3,{act}).mesh,"Devourer "+name);
}

// The beam charges before it hurts, deals its full damage once along its line,
// shields the hero while it lasts and then waits fifteen seconds.
{
  const hero={...city.start,angle:0}, fight=c.create(hero,city), rules=c.beamRules;
  const foe=(x,y)=>({x,y,hp:1000,maxHp:1000,dormant:false,recovery:0});
  const ahead=foe(hero.x+5,hero.y), behind=foe(hero.x-5,hero.y), aside=foe(hero.x,hero.y+5);
  fight.enterArea(city,{create:()=>({enemies:[ahead,behind,aside],stepEnemy(){}})});
  for (const e of fight.state.enemies) e.introduced=true;
  const run=seconds=>{ for (let t=0;t<seconds-1e-9;t+=1/60) fight.step(1/60); };
  assert(fight.cast("beam",ahead));
  assert(!fight.cast("teleport",{x:hero.x+3,y:hero.y}) && !fight.cast("bolt"),"The beam takes both hands");
  run(rules.rise+rules.charge-.05);
  assert(ahead.hp===1000 && fight.state.beam.lift>.99,"Nothing is hurt while it charges");
  fight.hurtPlayer(50,"test");
  assert.equal(fight.state.hp,100,"The hero is shielded in the air");
  run(rules.fire+rules.fall+.1);
  assert(!fight.state.beam,"The beam ends");
  assert.equal(1000-ahead.hp,rules.damage*Math.round(rules.fire/rules.tick));
  assert(behind.hp===1000 && aside.hp===1000,"Only what lies along the beam is hit");
  run(15-rules.rise-rules.charge-rules.fire-rules.fall-.5);
  assert(!fight.cast("beam",ahead),"It is not ready before fifteen seconds");
  run(1);
  assert(fight.cast("beam",ahead));
  // Steered onto the foe at the side, it swings round and catches it.
  run(rules.rise+rules.charge);
  fight.aimBeam(aside);
  run(rules.fire);
  assert(aside.hp<1000,"The beam can be steered");
}

// The slam is aimed once, warns before it lands, and leaves it open if it misses.
{
  const [monster,fighting,realm]=vm.runInContext("[Devourer, DevourerFight, RomanSplit]",context);
  const slam=fighting.rules.slam;
  const swing=dodge=>{
    const duel=fighting.create(monster.spot,monster.facing), hero={x:monster.spot.x+3,y:monster.spot.y+3,angle:0}, hurts=[];
    const env={player:hero,area:realm,statues:monster.statues(),event:()=>{},burn:()=>{},
      hurt:(amount,cause)=>{ hurts.push([amount,cause]); return true; }};
    const run=seconds=>{ for(let t=0;t<seconds;t+=1/30) duel.step(1/30,env); };
    duel.state.rest=0;
    for(const id of Object.keys(duel.state.cooldown)) duel.state.cooldown[id]=id==="slam"?0:999;
    run(.1);
    assert(duel.threats().slam && !hurts.length && !duel.exposed,"The slam is shown before it lands");
    if(dodge) {
      const a=duel.state.act.aim+Math.PI/2;
      hero.x=duel.state.x+Math.cos(a)*5; hero.y=duel.state.y+Math.sin(a)*5;
    }
    run(slam.windup);
    return {duel,hurts,run};
  };
  const hit=swing(false);
  assert(hit.hurts.length===1 && hit.hurts[0][1]==="soulSlam" && !hit.duel.exposed,"Standing still is struck once");
  const miss=swing(true);
  assert(!miss.hurts.length && miss.duel.exposed,"Stepping aside leaves it open");
  miss.run(slam.hit+slam.opening);
  assert(!miss.duel.exposed,"The opening closes");
}
// The fight's health: 30% is a stop it cannot be carried past, once, and the
// move to the Arena keeps what is left.
{
  const [Encounter,Boss]=vm.runInContext("[Encounter, Boss]",context);
  const bout=Encounter.create(Boss), {state,proxy}=bout;
  assert.equal(bout.take(50),0,"Nothing lands before it has risen");
  bout.begin(); state.present=true;
  const hit=amount=>{ const real=bout.take(amount); proxy.hp-=real; return real; };
  assert.equal(hit(10000),state.max-bout.threshold());
  assert(state.crossDue && state.hp===bout.threshold() && hit(50)===0,"It waits at 30% for the move");
  bout.cross();
  assert(state.stage==="arena" && state.crossed && !state.crossDue && state.hp===bout.threshold());
  state.exposed=true;
  assert.equal(hit(10),10*Boss.openingBonus,"An opening is worth striking");
  state.exposed=false; hit(10000);
  assert.equal(state.hp,0);
  bout.reset();
  assert(state.hp===state.max && !state.crossed && state.stage==="realm" && state.status==="idle");
}
// Ancient Pula: one walkable city, the sand alone while the gate is barred, and
// every solid and moving shape well formed.
{
  const [pula,plan]=vm.runInContext("[Pula, PulaPlan]",context);
  const machine={x:plan.machine.x,y:plan.machine.y-3};
  const cells=reachableFromStart(pula);
  let open=0;
  for(let y=0;y<pula.height;y++) for(let x=0;x<pula.width;x++) if(pula.walkable(x,y)) open++;
  assert.equal(cells.size,open,"Every open tile of Pula can be walked to from the sand");
  assert(open>8000,"Pula is a large city: "+open);
  assert(cells.has(Math.floor(machine.y)*pula.width+Math.floor(machine.x)),"The star machine can be reached");
  for(const site of pula.sites) assert(cells.has(site.approach[1]*pula.width+site.approach[0]),"Cannot walk to "+site.name);
  pula.mood.locked=true; pula.mood.doorOpen=0;
  const sand=reachableFromStart(pula);
  for(const cell of sand) assert.equal(pula.tile(cell%pula.width,Math.floor(cell/pula.width)),"a","The barred gate lets the hero out");
  pula.mood.locked=false; pula.mood.doorOpen=1;
  checkMesh(pula.build(),"Pula");
  for(const [index,piece] of pula.pieces().entries()) for(let frame=0;frame<(piece.frames ?? 1);frame++) {
    const mesh=piece.build(frame,piece.frames ?? 1);
    if(mesh.length) checkMesh(mesh,"Pula moving piece "+index+" frame "+frame);
  }
}

// The Devourer's entrance, its model and the two statues. Then every building in
// Roman Split is flattened at once: the seal must hold, no open ground may be
// lost, modern Split must not change and a restore must put it all back.
{
  const [dio,demolition,realm,grgur,sphinx]=vm.runInContext("[Devourer, Demolition, RomanSplit, Grgur, Sphinx]",context);
  const beats=dio.beats;
  let lastForm=0;
  for(let t=0;t<=beats.end+1;t+=.2) {
    const pose=dio.pose(t);
    assert(pose.form>=lastForm && pose.form<=1 && pose.gloom>=0 && pose.gloom<=.6,"Odd entrance at "+t);
    lastForm=pose.form;
    const {mesh}=dio.model(pose,t,{});
    if(t<=beats.form) assert.equal(mesh.length,0,"No body before the cats pile up, at "+t);
    else if(mesh.length) checkMesh(mesh,"Devourer at "+t.toFixed(1));
    for(const face of mesh) for(const [x,y,z] of face.vertices) assert(z>-.001,"Something shows below the paving at "+t);
  }
  assert.equal(dio.pose(beats.end).form,1,"It must finish formed");
  assert.equal(dio.pose(beats.eyes-.1).eyes,0);
  const top=Math.max(...dio.model(dio.pose(beats.end),1,{}).mesh.flatMap(f=>f.vertices.map(v=>v[2])));
  assert(top>3.5 && top<5,"The stacked cats should stand taller than the hero: "+top);
  assert(beats.end>=5 && beats.end<=6);
  const pack=dio.gatherCats();
  const counts=[.5,1,1.5,2,2.2].map(t=>dio.runners(pack,t).length);
  assert(counts[0]>0 && counts[2]>=counts[1]*2 && counts[3]>=counts[2]*2 && counts[4]===pack.length);
  assert.equal(dio.runners(pack,beats.burst).length,0);

  const statues=dio.statues(), [bishop,cat]=statues;
  for(const s of statues) assert(!("hp" in s),"A realm statue must not be a target");
  const draw=()=>{ checkMesh(grgur.model(bishop,1),"Realm Grgur"); checkMesh(sphinx.model(cat,1),"Realm Sphinx"); };
  dio.stepStatues(statues,beats.grip-.1); assert(bishop.dormant && cat.dormant && !bishop.grip && !cat.paw); draw();
  dio.stepStatues(statues,beats.step); assert(bishop.grip===1 && bishop.leave===0,"The fingers close before he steps down");
  assert(cat.paw===1 && cat.head===0,"The paw slides before the head lifts"); draw();
  dio.stepStatues(statues,beats.end); assert(bishop.leave===1 && cat.head===1 && cat.alert);
  assert(realm.walkable(Math.floor(bishop.x),Math.floor(bishop.y)),"Grgur steps down onto open ground"); draw();

  const open=()=>reachableFromStart(realm);
  const before=open();
  realm.block(dio.footprint);
  assert.equal(open().size,before.size-dio.footprint.filter(([x,y])=>before.has(y*realm.width+x)).length,
    "Formed, it must block its own tiles and cut nothing else off");
  assert(realm.standingPoint(dio.mark),"The hero is thrown to open ground");
  for(const site of realm.sites) assert(realm.route(dio.mark,...site.approach),"No way to "+site.name+" round it");
  realm.block([]);

  const mesh=realm.build(), splitDamaged=demolition.damaged(city), splitRows=city.rows.join("");
  demolition.clear(realm);
  demolition.attach(realm,index=>{
    const [from,to]=realm.objects[index].faces;
    return mesh.slice(from,to).map((f,i)=>Object.assign(f,{index:from+i,owner:index}));
  });
  const land=(area,collapse)=>{
    demolition.plan(area,collapse.index,{from:collapse.from,bays:collapse.bays});
    const plan=demolition.plan(area,collapse.index,{from:collapse.from,bays:collapse.bays});
    for(const [x,y] of demolition.rubbleTiles(plan)) area.setTiles(x,y,1,1,"x");
  };
  for(let pass=0;pass<6;pass++) for(const o of realm.objects) {
    const result=demolition.blast(realm,o.x+o.w/2,o.y+o.d/2);
    for(const order of result.collapses) land(realm,order);
  }
  const state=demolition.stateOf(realm);
  let fallen=0;
  realm.objects.forEach((o,index)=>{
    const info=demolition.infoOf(state,index);
    if(info.status!=="standing" || info.bays?.list.some(b=>b.fallen)) fallen++;
    if(["sealWall","palaceKeyhole","plinth","bishopPlinth","sphinxDais"].includes(o.type))
      assert(info.status==="standing" && !info.bays,o.type+" must not fall");
  });
  assert(fallen>150,"Most of the palace should come down, not "+fallen);
  const after=open();
  for(const tile of before) assert(after.has(tile),"Rubble cut off ground that was open");
  assert(after.size>before.size+500,"Rubble should open new ground");
  const {x0,y0,x1,y1}=realm.perimeter;
  for(const key of after) {
    // Keys are y*width+x, and the realm's eastern columns run past its width.
    let x=((key%realm.width)+realm.width)%realm.width, y=Math.floor(key/realm.width);
    if(x<x0-1) { x+=realm.width; y--; }
    assert(x>=x0 && x+1<=x1 && y>=y0 && y+1<=y1,"A breach opened the realm boundary at "+x+","+y);
  }
  for(let x=13;x<=75;x++) assert(!realm.walkable(x,1) && !realm.walkable(x,53),"The seal fell at column "+x);
  for(let y=1;y<=53;y++) assert(!realm.walkable(13,y) && !realm.walkable(75,y),"The seal fell at row "+y);
  assert.equal(demolition.damaged(city),splitDamaged,"Roman damage reached modern Split");
  assert.equal(city.rows.join(""),splitRows,"Roman rubble changed modern Split's ground");
  demolition.clear(realm); realm.restoreTiles();
  assert.equal(open().size,before.size,"A fresh encounter must put every wall back");
}
const html=read("index.html");
for (const id of Object.keys(c.abilities)) {
  for (const prefix of ["skill-","timer-"]) assert(html.includes('id="'+prefix+id+'"'),prefix+id+" missing");
}
console.log(city.width+" × "+city.height+" Split, "+cityTiles.size+" reachable land tiles. Landmarks, wardrobe, encounter and HUD passed.");
