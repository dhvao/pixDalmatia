"use strict";

// Destructible scenery. A car crash cracks a building, TNT scorches the ground
// and, once a building has taken enough, it collapses the way its kind would:
//
//   pancake    houses and blocks: storeys drop, wall stumps, a rubble heap
//              with the roof lying on top
//   topple     towers, masts, chimneys, lamp posts: rotate about the base edge
//              away from the blast and smash into a line of debris
//   sectional  long slabs and walls: only the bays that took the damage fall,
//              the neighbours stand with a broken edge
//   shell      churches, palaces, Roman stone: the roof caves in, the walls
//              stay at broken height
//   light      kiosks, canopies, stalls: splinter at once into planks
//   tower      the Westgate towers: charges ripple up the facade, the top
//              third tips, the shaft sinks floor by floor into its own dust
//   tree       knocked flat away from the blast, a charred stump stays
//   prop       benches, bins, cars: thrown and flattened
//   domino     Stadion Poljud: the ring is cut into forty slabs that tip into
//              one another from the blast round to the far side, then crumble
//   sink       ships moored in the water (the docked liners, the catamaran,
//              ferries, small boats): the hull lists towards the blast,
//              settles by the damaged end, burns on deck and slides under;
//              a funnel and mast stub, debris and an oil slick stay
//   landmark   protected landmarks and gameplay fixtures: crack and scorch only
//   none       paint, decals, rocks, animals: scorch only
//
// This file is state and geometry only (no DOM). game.js keeps the baked
// scene in packed form, re-rasterises the rectangle a change touches with
// `shader` applied, draws the falling pieces from `pose` and the particles from
// `glyphs`, and wires the T key. Each area keeps its own damage until
// `reset` (Restart). Faces are tagged with their object by the area build
// (`item.faces=[from,to]` in split.js and zagreb.js).
const Demolition=(()=>{
  const {box,surface,noise,axisX:AX,axisY:AY}=World;
  const BREAK_SPEED=3;  // tiles/s at which a car snaps a lamp post or a thin tree
  const breakawayTypes=new Set("fireHydrant kerbLamp streetLamp lanternPost squareLamp marmontLamp harbourLight".split(" "));
  const breakawayType=type=>breakawayTypes.has(type);
  const noBreakaways=Object.freeze([]);
  const fuseTime=5, radius=3.5, maxCharges=24, maxParticles=2600, bagSize=30;
  const kinds={
    pancake:"school schoolWing schoolGym vrzovHouse kapetanija dominicanChurch dominicanCloister dalmacijavino portTerminal splitBakery radunicaHouse radunicaTall turistPalace pazarKiosk karstWall stoneHouse villa obalaRow insula workshopHouse villa bathHouse horreum boatShed rampart houseWall rostra tomb aqueductArch basilica ludus forge kiln oven glassFurnace arenaWall arenaSeats theatreSeats theatreStage "+
      "domus peristilPalazzi vestibulHouse romanRange fireStation dalmaHouse solinHome solinFlats portAuthority marmontFront parkVilla balconyBlock whiteBlock bulataDormers bulataBrown bulataPrima bulataCorner greatHall hajdukBlock greySlab brodaricaGreen brodaricaStriped brodaricaRose brodaricaSlate brodaricaEnd house wallHouse familyHouse solinTownhouse varosHouse resnikMobilities airportGroundServices bolBlock cornerFlats stairTowerFlats terraceFlats brickCourt newBuild faculty "+
      "campusFaculties campusResidence splitPrima konzum schoolBlock cubeBlock bacviceRedHouse bacviceResidence bacviceOffices bacviceVilla washingtonBlock osManus hrtSplit drzicevaShops stoneMill drzicevaTower tusculum springHouse airportHangar wharfStore "+
      "guliverEnergija campusGarage palace frontage nama savingsBank popovicHouse radoHouse hotelDubrovnik",
    topple:"travelLift marjanCross wallTower watchTower lighthouse statue emperorStatue equestrian lampPost treadCrane "+
      "marmontLamp pointTower spinutTower campanile clock arnirTower harbourLight summitMast column cementWorks hrtBlueTree "+
      "yardGantry skverJib portCrane portBeacon sirinaCrane airportTower stoneGate ilicaTower maryColumn kerbLamp streetLamp lanternPost waypost cityClock squareLamp fireHydrant",
    sectional:"officeSlab cityHall mhas vilaDalmacija medils institute archMuseum mestrovicPalace crikvine palaceWall romanGallery romanColonnade romanProtiron romanGate drystone galleryBlock tallSlab splitSlab kineskiZid splitCruiser splitLoggias steppedSlab campusFesb campusLibrary jokerMall "+
      "salonaMall skverHall hospital arcadeWing wall salonaWall stoneWall dryStoneWall parapet courtWall rampart aqueduct "+
      "airportFootbridge airportFence bacviceWall airportTerminal salonaArena northArena smallStadium",
    tower:"jadranTower dalmatiaTower westgateTower",
    shell:"varosChurch smallChurch cliffChapel capitol tholos macellum nymphaeum springHouse portaGemina portaHerculea gateArch archSergii arenaGate "+
      "romanTower romanShrine romanBaths romanDining romanTemplePorch ethnographicCourt mausoleum policeStation hotelPark solinChurch solinChapel jadroMills koteksHall koteksTerraces cathedral temple vestibule protiron colonnade loggia gate tower guard venetianTower bastion nakicPalace "+
      "bajamontiPalace papalic milesi sulphurBaths theatre fineArtsMuseum sculptureGallery synagogue franeChurch bulataBastion "+
      "islandChapel arnir cellarVault fishHall sustipanPavilion campusLectureTerrace modernChurch holyFamily gospaOtok "+
      "basilicaRuin coronationRuins klisFortress bacvicePavilion vranjicChurch salonaTower portaCaesarea stoneParish kastilac vitturi cambiTower hvarArsenal markoChurch",
    light:"pazarStall pazarTents clayCourt villaPool beachTerrace jadranBar jadranLoungers jadranCafe jadranPalm beachBar cabins lapidarium jadranPool zooCages teraca weatherStation harbourOffice marinaClub weaponRack potShelf breadTable workTable fishStall forumStall clothLines smithy pottery bakery glassworks winePress dyeWorks fullery masonYard quarry "+
      "konobaTerrace busStation campusGlasshouse produceHall platformHall solarPavilion beachCanopy lido pergola cafe stall cellarSouvenirs fishCounter "+
      "flowerStand parasol bacviceUmbrellas busShelter washline loom ropeRack press sportCourt slipway footCage playground coachShelter "+
      "coachStation divuljeRails boardingMark sirinaDeck sirinaGate sirinaWorks marketKiosk cafeTable tramShelter dolacStand tennisClub centreCourt resnikLookout kastelaVines kastelaYard portCanopy",
    tree:"pazarPlane forest oak vine shrub willow jadroWillow poplar planeTree tamarisk olive palm pine streetTree cypress oleander agave",
    prop:"donkeyStatue lazaretRuin shoreRocks jadranLadder bronzeStatue stecci cradleBoat sconce amphorae cargo altar palus anvil quench potterWheel millstone dyeVat treadTub treadVat stoneBlock columnDrum tuft flowers rock boulder forumFountain bathPool brazier solinMemorial tricliniumRemains ivyCar stoneWell bacviceBench bench bikeRack bollard stonePlanter parkedCar portParkedCar portParkedCoach fountain campusSundial netBasket gardenFigure marulic antiquity "+
      "taxiEdgeLight runwayLight sirinaDetourSign sirinaExcavator sirinaTruck palmTub bins scooter basketCourt bridgeRail skverSteel parkedJet baggageTrain kaptolFountain pottedCitrus",
    domino:"poljud",
    sink:"buoys mooredBoat yacht researchShip portLiner portCatamaran ferry boat",
    bastion:"gripeFortress",
    landmark:"starMachine sealWall skverHull klisRock banPlinth hotelMarjan plinth bishopPlinth sphinxDais palaceKeyhole mandusevac footbridge cementBench bunkerPost",
    none:"swimLine troutFarm vineRows hotelParkPool coastRocks vegBeds bocceCourt portCarPark marmontPaving bacviceBathers bacvicePicigin shoreBathers bacviceSunbathers bacviceWalkers bacviceShore bacviceQuay gardenBeds lavender beachTowels rosette crossing roadDash roadway railBed karst ridgeFace mosorRidge mosorBackdrop seaRock wreck cat "+
      "gull parkingLot apronGuides divuljeRamp runway airportServiceTrack airportBusBays parkingBays skverSlipway yardWorks resnikField portLane portQuayEdge portRamp bunkerPad"
  };
  // These buildings share structural damage across the footprint. Cap the
  // charge count when a long wing or a high chimney inflates the mesh bounds.
  const wholeBuildingHp={
    school:430, kapetanija:440, dominicanChurch:340, dominicanCloister:400,
    turistPalace:320, dalmacijavino:480, portAuthority:380, portTerminal:370,
    solinHome:300, solinFlats:390, solinTownhouse:320, guliverEnergija:290, greatHall:440,
    kastelaHouse:300, kastelaVilla:360, kastelaFlats:420, kastelaConvent:400, kastelaBarracks:380,
    kastelaCastle:430, kastelaChurch:420, kastelaHangar:440, airportHangar:440, airportHotel:420
  };
  const regionalBays=new Set(["salonaMall","airportTerminal","airportFootbridge","skverHall"]);
  for (const art of [typeof KastelaArt!=="undefined" && KastelaArt, typeof TrogirArt!=="undefined" && TrogirArt,
      typeof TrogirSights!=="undefined" && TrogirSights, typeof TrogirHeritage!=="undefined" && TrogirHeritage, typeof TrogirSea!=="undefined" && TrogirSea, typeof TrogirFarm!=="undefined" && TrogirFarm, typeof CiovoArt!=="undefined" && CiovoArt, typeof Brodotrogir!=="undefined" && Brodotrogir]) if (art)
    for (const [kind,list] of Object.entries(art.kinds)) kinds[kind]+=" "+list;
  const kindOfType=new Map();
  for (const [kind,list] of Object.entries(kinds)) for (const type of list.split(" ")) kindOfType.set(type,kind);
  // Ground paint and animals never hold a tile against rubble.
  const decals=new Set(("swimLine troutFarm vineRows vegBeds bocceCourt bacviceBathers bacvicePicigin shoreBathers bacviceSunbathers bacviceWalkers bacviceShore bacviceQuay gardenBeds lavender beachTowels rosette crossing roadDash roadway railBed cat gull parkingLot apronGuides divuljeRamp runway airportBusBays airportServiceTrack "+
    "parkingBays skverSlipway yardWorks resnikField portLane portQuayEdge portRamp portCarPark").split(" "));
  const parkedVehicle=type=>["parkedCar","portParkedCar","portParkedCoach"].includes(type);
  function craneFoundation(o,x,y) {
    if(["skverJib","portCrane","yardGantry","mallCrane"].includes(o.type)) return true;
    if(o.type!=="hotelMarjan") return false;
    const {x:cx,y:cy}=Dalmatia.craneAt(o);
    return Math.hypot(x+.5-cx,y+.5-cy)<1.8;
  }
  // Hit points: a + b·footprint area + c·height. Two or three charges beside a
  // house bring it down; big blocks take more; landmarks never fall.
  const toughness={pancake:[70,7,6],topple:[60,6,10],sectional:[60,8,6],shell:[90,9,8],light:[26,3,0],
    tree:[34,0,2],prop:[20,2,0],landmark:[300,2,0],tower:[120,2,3],
    domino:[200,0,0],bastion:[160,0,0],sink:[30,.6,6]};

  function rng(seed) {
    let a=seed>>>0;
    return ()=>{
      a=a+0x6D2B79F5|0;
      let t=Math.imul(a^a>>>15,1|a);
      t=t+Math.imul(t^t>>>7,61|t)^t;
      return ((t^t>>>14)>>>0)/4294967296;
    };
  }
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  // Smooth value noise for render patches and ragged edges.
  function field(u,v,seed) {
    const iu=Math.floor(u), iv=Math.floor(v), fu=u-iu, fv=v-iv;
    const su=fu*fu*(3-2*fu), sv=fv*fv*(3-2*fv);
    const a=noise(iu,iv,seed), b=noise(iu+1,iv,seed), c=noise(iu,iv+1,seed), d=noise(iu+1,iv+1,seed);
    return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv;
  }
  const luminance=([r,g,b])=>.3*r+.59*g+.11*b;

  // ---------------------------------------------------------------- per area
  const areas=new Map();
  function stateOf(area) {
    let s=areas.get(area);
    if (!s) {
      s={area,objects:area.objects || [],info:new Map(),scorches:[],scorchGrid:new Map(),cracked:new Map(),
        ruined:new Set(),driveRubble:new Set(),driveBy:new Map(),facesOf:hooks.get(area) ?? null,occupancy:null,version:0};
      areas.set(area,s);
    }
    return s;
  }
  // game.js (or the checker) tells us how to read an object's original faces.
  // The hook outlives `reset`, because the baked scene does.
  const hooks=new Map();
  function attach(area,facesOf) { hooks.set(area,facesOf); stateOf(area).facesOf=facesOf; }
  function kindOf(o) {
    const known=kindOfType.get(o.type);
    if (known) return known;
    const area=o.w*o.d;
    return area>150 ? "landmark" : "pancake";
  }
  function protectedSpots(area) {
    const spots=[];
    for (const key of ["monument","sphinx","kerum"]) if (area[key]) spots.push(area[key]);
    const split=typeof Split!=="undefined" && area===Split;
    if (split && typeof Solin!=="undefined") spots.push(Solin.jure);
    if (typeof Jelacic!=="undefined" && Jelacic.spawn && area.encounter?.kinds?.jelacic) spots.push(Jelacic.spawn);
    return spots;
  }
  // ---------------------------------------------------------------- turned things
  // An object may be turned about its middle (`angle`) and stand on raised ground
  // (`z`). It is measured, cracked and brought down in a frame of its own, where
  // it is square to the grid and stands at height 0, and the result is carried
  // back into the world.
  const framed=o=>Boolean(o.angle || o.z);
  const frames=new WeakMap();
  function frameOf(o) {
    let F=frames.get(o);
    if (F) return F;
    const cx=o.x+o.w/2, cy=o.y+o.d/2, c=Math.cos(o.angle || 0), sn=Math.sin(o.angle || 0), z=o.z || 0;
    F={z,turned:Boolean(o.angle),
      turn:(x,y)=>[x*c-y*sn,x*sn+y*c],
      local:(x,y)=>{ const dx=x-cx, dy=y-cy; return [cx+dx*c+dy*sn,cy-dx*sn+dy*c]; },
      world:(x,y)=>{ const dx=x-cx, dy=y-cy; return [cx+dx*c-dy*sn,cy+dx*sn+dy*c]; }};
    frames.set(o,F);
    return F;
  }
  const toLocal=(o,x,y)=>framed(o) ? frameOf(o).local(x,y) : [x,y];
  const toWorld=(o,x,y)=>framed(o) ? frameOf(o).world(x,y) : [x,y];
  const localFace=(f,F)=>({...f,vertices:f.vertices.map(([x,y,z])=>[...F.local(x,y),z-F.z])});
  const worldFace=(f,F)=>({...f,vertices:f.vertices.map(([x,y,z])=>[...F.world(x,y),z+F.z])});

  // Lazily measured facts about one object: footprint, mesh bounds, the
  // material palette, hit points and, for long blocks, its bays.
  function infoOf(s,index) {
    let info=s.info.get(index);
    if (info) return info;
    const o=s.objects[index];
    let kind=kindOf(o);
    // A boat stored on land breaks up as a prop.
    if (kind==="sink" && s.area.tile?.(Math.floor(o.x+o.w/2),Math.floor(o.y+o.d/2))!=="~") kind="prop";
    if (kind!=="none" && kind!=="landmark") {
      for (const p of s.spots ??= protectedSpots(s.area)) {
        if (p && p.x>=o.x-1 && p.x<=o.x+o.w+1 && p.y>=o.y-1 && p.y<=o.y+o.d+1) { kind="landmark"; break; }
      }
    }
    info={index,o,kind,damage:0,level:0,impacts:[],status:"standing",stats:null,bays:null,seed:index*7919+o.x*31+o.y*17};
    s.info.set(index,info);
    return info;
  }
  function statsOf(s,info) {
    if (info.stats) return info.stats;
    const o=info.o, raw=s.facesOf ? s.facesOf(info.index) : [];
    const faces=framed(o) ? raw.map(f=>localFace(f,frameOf(o))) : raw;
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,H=0;
    let bx0=Infinity,by0=Infinity,bx1=-Infinity,by1=-Infinity;
    const zs=[];
    for (const f of faces) {
      let top=-Infinity;
      for (const [x,y,z] of f.vertices) {
        x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y); H=Math.max(H,z); top=Math.max(top,z);
      }
      zs.push(top);
    }
    for (const f of faces) for (const [x,y,z] of f.vertices) {
      if (z<.06 || z>Math.max(.9,Math.min(1.8,H*.45))) continue;
      if (x<o.x-.6 || x>o.x+o.w+.6 || y<o.y-.6 || y>o.y+o.d+.6) continue;
      bx0=Math.min(bx0,x); by0=Math.min(by0,y); bx1=Math.max(bx1,x); by1=Math.max(by1,y);
    }
    if (!(bx1-bx0>.08 && by1-by0>.08)) { bx0=o.x+.1; by0=o.y+.1; bx1=o.x+o.w-.1; by1=o.y+o.d-.1; }
    if (!faces.length) { x0=o.x; y0=o.y; x1=o.x+o.w; y1=o.y+o.d; H=1; }
    zs.sort((a,b)=>a-b);
    const bodyH=zs.length ? zs[Math.floor(zs.length*.85)] : H;
    const palette=paletteOf(faces,H);
    const area=o.w*o.d;
    const [a,b,c]=toughness[info.kind] ?? [80,6,6];
    // Slender posts (lamps, signposts, clocks on a column) snap easily.
    const post=info.kind==="topple" && area<=2;
    const wholeHp=wholeBuildingHp[o.type];
    info.stats={x0,y0,x1,y1,H,bodyH,base:{x0:bx0,y0:by0,x1:bx1,y1:by1},palette,
      hp:info.kind==="none" ? Infinity : post ? 26+7*H : Math.min(a+b*area+c*H,o.maxHp ?? Infinity,wholeHp ?? Infinity),
      u0:x0*AX-y1*AY,u1:x1*AX-y0*AY};
    // Cracks are laid along the screen, so their reach is measured in the world.
    if (framed(o) && raw.length) {
      let u0=Infinity, u1=-Infinity;
      for (const f of raw) for (const [x,y] of f.vertices) { u0=Math.min(u0,x*AX-y*AY); u1=Math.max(u1,x*AX-y*AY); }
      Object.assign(info.stats,{u0,u1});
    }
    const longBuilding=Math.max(o.w,o.d)>=8 && Math.max(o.w,o.d)/Math.min(o.w,o.d)>=1.8;
    if (!framed(o) && (info.kind==="sectional" || info.kind==="pancake" && !wholeHp && longBuilding)) {
      const axis=o.w>=o.d?0:1, start=axis?o.y:o.x, length=axis?o.d:o.w;
      if (length>=4) {
        const count=Math.max(2,Math.round(length/(H>4?3:2.5)));
        const edges=[];
        for (let k=0;k<=count;k++) edges.push(start+Math.round(k*length/count));
        const bays=[];
        for (let k=0;k<count;k++) {
          const bayArea=(edges[k+1]-edges[k])*(axis?o.w:o.d);
          bays.push({k,from:edges[k],to:edges[k+1],damage:0,fallen:false,hp:Math.min(a*.55+b*bayArea+c*H,regionalBays.has(o.type)?275:Infinity)});
        }
        info.bays={axis,edges,list:bays};
        info.kind="sectional";
      }
    }
    if (info.kind==="sectional" && !info.bays) info.kind=H>3.5?"pancake":"prop";
    if (info.kind==="bastion") info.bays={list:bastionParts(o),halves:[{fallen:false},{fallen:false}]};
    return info.stats;
  }
  function paletteOf(faces,H) {
    const weights=new Map();
    const add=(m,w,role)=>{
      let e=weights.get(m);
      if (!e) weights.set(m,e={m,wall:0,roof:0,all:0});
      e[role]+=w; e.all+=w;
    };
    for (const f of faces) {
      const [a,b,c]=f.vertices;
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const w=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)+.002;
      const top=Math.max(a[2],b[2],c[2]);
      add(f.material,w,f.material.texture==="pantile" || (f.upward && top>H*.55) ? "roof" : "wall");
    }
    const list=[...weights.values()].filter(e=>e.m.color && e.m.texture);
    // Window glass and dark window holes make teal and black specks in a
    // heap, so rubble uses the solid materials; glass only flies as shards.
    // (A car or a glasshouse that is mostly glass keeps it.)
    const glassy=new Set(list.filter(e=>glassLike(e.m)).map(e=>e.m));
    const total=list.reduce((n,e)=>n+e.all,0), solid=list.reduce((n,e)=>n+(glassy.has(e.m)?0:e.all),0);
    const drop=solid>=total*.3;
    const by=role=>list.filter(e=>e[role]>0 && !(drop && glassy.has(e.m))).sort((p,q)=>q[role]-p[role]).map(e=>e.m);
    const wall=by("wall"), roof=by("roof");
    const glass=[...glassy];
    const fallback={color:[176,164,140],texture:"stone",coastal:true};
    return {wall:wall.length?wall:[fallback],roof:roof.length?roof:(wall.length?wall:[fallback]),glass,all:list.map(e=>e.m)};
  }
  function glassLike(m) {
    const [r,,b]=m.color, lum=luminance(m.color);
    return m.texture==="fine" && ((b>=r+20 && lum<140) || lum<75);
  }
  const chars=new Map();
  function char(m,k=.45,texture) {
    const key=m.color.join()+m.texture+k+texture+!!m.coastal;
    let c=chars.get(key);
    if (!c) chars.set(key,c={color:m.color.map(v=>Math.round(v*k+8*(1-k))),texture:texture||m.texture,coastal:m.coastal ?? true});
    return c;
  }
  const dust={color:[176,168,150],texture:"earth",coastal:true};
  const ash={color:[64,58,54],texture:"earth",coastal:true};
  const concrete={color:[150,148,140],texture:"stone",coastal:true};
  const rebar={color:[86,70,60],texture:"fine",coastal:true};

  // ------------------------------------------------------------ geometry kit
  function polygon(face) {
    const out=[];
    for (const v of face.vertices) {
      const last=out[out.length-1];
      if (last && last[0]===v[0] && last[1]===v[1] && last[2]===v[2]) continue;
      out.push(v);
    }
    const first=out[0], last=out[out.length-1];
    if (out.length>1 && first[0]===last[0] && first[1]===last[1] && first[2]===last[2]) out.pop();
    return out;
  }
  // Keep the part of a convex polygon where f(p)<=0.
  function clip(poly,f) {
    const out=[];
    for (let i=0;i<poly.length;i++) {
      const a=poly[i], b=poly[(i+1)%poly.length], fa=f(a), fb=f(b);
      if (fa<=0) out.push(a);
      if ((fa<0 && fb>0) || (fa>0 && fb<0)) {
        const t=fa/(fa-fb);
        out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);
      }
    }
    return out;
  }
  // Fan a polygon into quads that game.js splits exactly as before.
  function pieces(poly,face,owner=face.owner) {
    const out=[];
    if (poly.length<3) return out;
    const make=vertices=>({vertices,material:face.material,light:face.light,upward:face.upward,edge:face.edge,owner});
    for (let i=1;i+1<poly.length;i+=2) {
      const c=poly[i+2] ?? poly[i+1];
      out.push(make([poly[0],poly[i],poly[i+1],c]));
    }
    return out;
  }
  // An oriented block with all six sides; World.surface culls and lights them.
  function block(mesh,cx,cy,cz,w,d,h,mat,yaw=0,pitch=0,roll=0,light=1) {
    const cyw=Math.cos(yaw),syw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    const P=(lx,ly,lz)=>{
      const y1=ly*cr-lz*sr, z1=ly*sr+lz*cr;
      const x2=lx*cp+z1*sp, z2=-lx*sp+z1*cp;
      return [cx+x2*cyw-y1*syw,cy+x2*syw+y1*cyw,cz+z2];
    };
    const W=w/2,D=d/2,Z=h/2;
    const a=P(-W,-D,-Z),b=P(W,-D,-Z),c=P(W,D,-Z),dd=P(-W,D,-Z),e=P(-W,-D,Z),f=P(W,-D,Z),g=P(W,D,Z),hh=P(-W,D,Z);
    surface(mesh,[e,f,g,hh],mat,light); surface(mesh,[b,c,g,f],mat,light); surface(mesh,[c,dd,hh,g],mat,light);
    surface(mesh,[dd,a,e,hh],mat,light); surface(mesh,[a,b,f,e],mat,light); surface(mesh,[a,dd,c,b],mat,light);
  }
  const pick=(list,r)=>list[Math.min(list.length-1,Math.floor(r*list.length))];

  // Jagged wall stumps around a rectangle: `low` to `top+jag`. Sides that face
  // the camera (south, east) start near the cut, because the clipped original
  // facade already stands below it.
  // Each stump breaks in steps: two or three courses, each shorter along the
  // wall than the one below, the top one dirty with dust.
  function stumps(mesh,R,low,top,jag,pal,rnd,{gaps=.18,corner=.5,thick=.26,sides=[1,1,1,1],capOnly=[0,0,0,0]}={}) {
    const edges=[[R.x0,R.y0,R.x1,R.y0],[R.x1,R.y0,R.x1,R.y1],[R.x0,R.y1,R.x1,R.y1],[R.x0,R.y0,R.x0,R.y1]];
    edges.forEach(([ax,ay,bx,by],side)=>{
      if (!sides[side]) return;
      const length=Math.hypot(bx-ax,by-ay);
      const n=Math.max(1,Math.round(length/.5));
      const nx=side===1?-1:side===3?1:0, ny=side===0?1:side===2?-1:0;
      // A broken wall top rises and falls along the wall (a slow field),
      // with a little stone-to-stone jitter, rather than a picket fence.
      const seed=Math.floor(rnd()*65536);
      for (let i=0;i<n;i++) {
        if (rnd()<gaps && i>0 && i<n-1) continue;
        const t=(i+.5)/n, x=ax+(bx-ax)*t+nx*thick/2, y=ay+(by-ay)*t+ny*thick/2;
        const atCorner=i===0 || i===n-1;
        const height=top+(field(i*.45,side,seed)-.4)*jag*1.4+(rnd()-.5)*jag*.3+(atCorner?corner*(.5+rnd()*.5):0);
        const from=capOnly[side]?Math.max(low,top-.35):low;
        if (height-from<.06) continue;
        const along=length/n*(.92+rnd()*.12);
        const m=pick(pal.wall.slice(0,2),rnd()), light=.96+rnd()*.08;
        const tiers=height-from<.45?1:height-from<1.1?2:3;
        const shares=tiers===1?[1]:tiers===2?[.68,.32]:[.52,.28,.2];
        let z=from, len=along, shift=0;
        shares.forEach((share,k)=>{
          const h=(height-from)*share;
          const w=side%2?thick:len, d=side%2?len:thick;
          const ox=side%2?0:shift, oy=side%2?shift:0;
          block(mesh,x+ox,y+oy,z+h/2,w,d,h,k===tiers-1 && tiers>1?char(m,.85):m,0,0,0,light);
          z+=h;
          const next=len*.7;
          shift+=(rnd()-.5)*(len-next);
          len=next;
        });
      }
    });
  }
  // A heap of rubble over a rectangle, highest in the middle.
  function heap(mesh,R,peak,pal,rnd,{inset=.12,roofShare=.2,char:burnt=0}={}) {
    const w=R.x1-R.x0-inset*2, d=R.y1-R.y0-inset*2;
    if (w<=.05 || d<=.05) return;
    const cell=Math.max(.42,Math.sqrt(w*d/150));
    const nx=Math.max(1,Math.round(w/cell)), ny=Math.max(1,Math.round(d/cell));
    for (let j=0;j<ny;j++) for (let i=0;i<nx;i++) {
      const u=(i+.5)/nx*2-1, v=(j+.5)/ny*2-1;
      const fall=1-Math.min(1,(u*u+v*v)*.62);
      const h=peak*fall*(.55+.7*rnd());
      if (h<.07) continue;
      const roof=rnd()<roofShare;
      let m=dusty(roof?pick(pal.roof.slice(0,2),rnd()):pick(pal.wall.slice(0,3),rnd()),.15);
      if (burnt && rnd()<burnt) m=char(m,.5);
      const s=cell*(.85+.45*rnd());
      box(mesh,R.x0+inset+(i+.5)*w/nx+(rnd()-.5)*cell*.4,R.y0+inset+(j+.5)*d/ny+(rnd()-.5)*cell*.4,.04,s,s*(.8+.4*rnd()),h,m,.92+rnd()*.14,rnd()*Math.PI);
    }
    const chunks=Math.min(16,3+Math.round(w*d/5));
    for (let k=0;k<chunks;k++) {
      const x=R.x0+inset+rnd()*w, y=R.y0+inset+rnd()*d;
      const u=(x-R.x0)/(R.x1-R.x0)*2-1, v=(y-R.y0)/(R.y1-R.y0)*2-1;
      const z=peak*(1-Math.min(1,(u*u+v*v)*.62))*.8+.05;
      const m=dusty(pick(pal.wall.slice(0,3),rnd()),.15);
      block(mesh,x,y,z,.25+rnd()*.5,.2+rnd()*.35,.14+rnd()*.22,burnt && rnd()<burnt?char(m,.5):m,rnd()*Math.PI,(rnd()-.5)*.8,(rnd()-.5)*.8);
    }
  }
  // Fallen material spilling just outside the footprint.
  function spill(mesh,R,reach,pal,rnd,count) {
    for (let k=0;k<count;k++) {
      const side=Math.floor(rnd()*4), t=rnd(), out=.08+rnd()*reach;
      const x=side===1?R.x1+out:side===3?R.x0-out:R.x0+(R.x1-R.x0)*t;
      const y=side===0?R.y0-out:side===2?R.y1+out:R.y0+(R.y1-R.y0)*t;
      if (side===0 || side===3) continue; // hidden behind the heap anyway
      const m=dusty(rnd()<.25?pick(pal.roof.slice(0,2),rnd()):pick(pal.wall.slice(0,3),rnd()),.2);
      box(mesh,x,y,.04,.12+rnd()*.26,.1+rnd()*.22,.05+rnd()*.14*(1-out/(reach+.1)),m,.95,rnd()*Math.PI);
    }
  }
  // Tilted roof or floor plates resting on a heap.
  function plates(mesh,R,z,n,mat,rnd,thick=.1) {
    const w=R.x1-R.x0, d=R.y1-R.y0;
    for (let k=0;k<n;k++) {
      const x=R.x0+w*(.25+.5*rnd()), y=R.y0+d*(.25+.5*rnd());
      block(mesh,x,y,z+.05+rnd()*.15,w*(.28+.22*rnd()),d*(.26+.2*rnd()),thick,mat,(rnd()-.5)*.9,(rnd()-.5)*.75,(rnd()-.5)*.75);
    }
  }
  // A line of debris from (x,y) along dir: what a fallen tower leaves.
  // With `sides` the fallen facade itself lies on the line (finish bakes it),
  // so only a third of the cubes are kept, scattered along its flanks.
  function debrisLine(mesh,x,y,dir,length,width,height,pal,rnd,{plate=null,cap=null,burnt=0,sides=false}={}) {
    const steps=Math.max(2,Math.round(length/.42)), across=Math.max(1,Math.round(width/.45));
    const px=-dir.y, py=dir.x;
    for (let i=0;i<steps;i++) {
      const s=(i+.5)/steps*length, taper=.55+.45*Math.sin(Math.PI*Math.min(1,(i+1)/steps));
      for (let j=0;j<across;j++) {
        if (rnd()<(sides?.7:.18)) continue;
        const n=sides?(rnd()<.5?-1:1)*(width/2+.05+rnd()*.35):((j+.5)/across-.5)*width+(rnd()-.5)*.25;
        let m=dusty(pick(pal.wall.slice(0,3),rnd()),.15);
        if (burnt && rnd()<burnt) m=char(m,.5);
        const h=height*taper*(.35+.75*rnd())*(sides?.6:1);
        box(mesh,x+dir.x*s+px*n,y+dir.y*s+py*n,.04,.22+rnd()*.3,.2+rnd()*.28,Math.max(.06,h),m,.94+rnd()*.12,rnd()*Math.PI);
      }
      if (plate && i%3===1) block(mesh,x+dir.x*s,y+dir.y*s,height*.5+.08,width*.9,.5,.07,plate,Math.atan2(dir.y,dir.x)+Math.PI/2,(rnd()-.5)*.5,(rnd()-.5)*.5);
    }
    if (cap) block(mesh,x+dir.x*length*.97,y+dir.y*length*.97,.2,Math.min(1.6,width*.8),Math.min(1.4,width*.7),.32,cap,rnd()*Math.PI,(rnd()-.5)*.7,(rnd()-.5)*.7);
  }

  // ---------------------------------------------------------- collapse plan
  // Split an object's faces into what stays (below a cut), what falls (above
  // it) and what replaces them (the ruin), then describe how the falling part
  // moves. `bays` are the indices of sectional bays falling now.
  //
  // Some falling faces end up in the ruin themselves (`bake`): the roof of a
  // house breaks into a few plates that come to rest on the heap, and a
  // toppled tower or tree lies where it fell, broken into segments. finish()
  // bakes those at pose(collapse,1), so the end of the animation is the ruin.
  function plan(area,index,{from=null,bays=null}={}) {
    const s=stateOf(area), info=infoOf(s,index), st=statsOf(s,info);
    const rnd=rng(info.seed+(bays?bays.join("").length*97+bays[0]*13:0)+s.version*3);
    const F=framed(info.o) ? frameOf(info.o) : null;
    // `extraFaces`: parts of it that move on their own while it stands.
    const found=[...s.facesOf ? s.facesOf(index) : [],...info.o.extraFaces?.() ?? []];
    const faces=F ? found.map(f=>localFace(f,F)) : found;
    const o=F ? {...info.o,angle:0,z:0} : info.o;
    if (F && from) { const [x,y]=F.local(from.x,from.y); from={...from,x,y}; }
    const {base,H}=st, cx=(base.x0+base.x1)/2, cy=(base.y0+base.y1)/2;
    let dir={x:cx-(from?.x ?? cx-.3), y:cy-(from?.y ?? cy-.6)};
    const dl=Math.hypot(dir.x,dir.y);
    dir=dl>.05?{x:dir.x/dl,y:dir.y/dl}:{x:.6,y:.8};
    const kind=from?.airframe && H>=7 && ["pancake","sectional","shell","topple"].includes(info.kind)
      ? "tower" : info.kind;
    // A tree or post falling towards or away from the camera reads as one
    // still standing (or leaning): turn its fall across the screen. (AX,-AY)
    // runs along the screen, (AY,AX) up and down it.
    if (kind==="tree" || (kind==="topple" && H<4)) {
      const along=dir.x*AX-dir.y*AY, down=dir.x*AY+dir.y*AX;
      if (Math.abs(down)>.6) {
        const h=(Math.abs(along)>.05?Math.sign(along):info.seed&1?1:-1)*.8, v=Math.sign(down)*.6;
        dir={x:h*AX+v*AY,y:-h*AY+v*AX};
      }
    }
    const collapse={area,index,kind,type:o.type,from,dir,H,groups:[],moving:[],hide:new Set(),keep:new Map(),
      ruin:[],tiles:[],age:0,delay:0,duration:1.4,bricks:0,palette:st.palette,base,centre:{x:cx,y:cy},owner:index,contacts:[],frame:F};
    const pal=st.palette;
    const addGroup=g=>(collapse.groups.push(g),collapse.groups.length-1);
    if (kind==="sectional") return planSections(collapse,s,info,st,faces,bays,rnd);
    if (kind==="tower") return planTower(collapse,s,info,st,faces,rnd);
    if (kind==="domino") return planDomino(collapse,s,info,st,faces,rnd);
    if (kind==="bastion") return planBreach(collapse,s,info,st,faces,bays,rnd);
    if (kind==="sink") return planSink(collapse,info,st,faces,rnd);
    // How high the stump stands and how the rest falls.
    const storey=o.type==="drzicevaTower" ? .8 : 0;
    let cut, motion;
    if (kind==="pancake") { cut=storey?.74:H<3.5?H*.3:clamp(H*.2,.7,1.5); motion="pancake"; }
    else if (kind==="shell") { cut=Math.min(4.6,H*(.4+.16*rnd())); motion="pancake"; }
    else if (kind==="topple") { cut=clamp(H*.08,.3,1.3); motion="topple"; }
    else if (kind==="tree") { cut=H<1.8?.12:.32; motion=H<1.8?"scatter":"topple"; }
    else if (kind==="light") { cut=.16; motion="scatter"; }
    else { cut=parkedVehicle(o.type) || o.type==="scooter" ? .38 : o.type==="parkedJet" ? .9 : .1; motion="scatter"; }
    collapse.cut=cut;
    // Towers pivot on the base edge that faces away from the blast.
    const edgeOf=(x0,y0,x1,y1,d=dir)=>{
      const reach=(x1-x0)/2*Math.abs(d.x)+(y1-y0)/2*Math.abs(d.y);
      return {x:(x0+x1)/2+d.x*reach,y:(y0+y1)/2+d.y*reach};
    };
    // A tower with a building close in its way falls a little to one side
    // of it if it can; hemmed in, it comes straight down instead.
    if (kind==="topple" && H>=4) {
      const width=clamp(Math.min(base.x1-base.x0,base.y1-base.y0),.25,4), span=Math.max(.5,H-cut);
      let best=null;
      for (const turn of [0,.35,-.35,.6,-.6,.75,-.75]) {
        const c=Math.cos(turn), sn=Math.sin(turn), d={x:dir.x*c-dir.y*sn,y:dir.x*sn+dir.y*c};
        const across=Math.abs(d.y)*(base.x1-base.x0)+Math.abs(d.x)*(base.y1-base.y0);
        const hit=F?.turned ? null : stopOf(s,collapse,{pivot:edgeOf(base.x0,base.y0,base.x1,base.y1,d),dir:d,width,across,span,H});
        const reach=hit?hit.d:Infinity;
        if (!best || reach>best.reach+.5) best={d,reach};
        if (reach>=span*.7) break;
      }
      if (best.reach<span*.45) { motion="pancake"; cut=clamp(H*.2,.7,1.5); collapse.cut=cut; collapse.hemmed=true; }
      else dir=collapse.dir=best.d;
    }
    const body=addGroup({type:motion,cut,H,cx,cy,dir,storey,span:Math.max(.5,H-cut),squash:kind==="shell"?.05:.08,
      across:Math.abs(dir.y)*(base.x1-base.x0)+Math.abs(dir.x)*(base.y1-base.y0),
      pivot:edgeOf(base.x0,base.y0,base.x1,base.y1),push:from?3.2:1.6,tree:kind==="tree",
      width:clamp(Math.min(base.x1-base.x0,base.y1-base.y0),.25,4)});
    // A belfry, spire or stair core that stands well above the body topples
    // on its own.
    let tower=null;
    if (!storey && (kind==="pancake" || kind==="shell") && H>st.bodyH*1.45+1.2 && H>4.5) {
      let tx0=Infinity,ty0=Infinity,tx1=-Infinity,ty1=-Infinity;
      for (const f of faces) for (const [x,y,z] of f.vertices) if (z>st.bodyH+.35) {
        tx0=Math.min(tx0,x); ty0=Math.min(ty0,y); tx1=Math.max(tx1,x); ty1=Math.max(ty1,y);
      }
      const baseArea=(base.x1-base.x0)*(base.y1-base.y0);
      if (tx1>tx0 && (tx1-tx0)*(ty1-ty0)<baseArea*.5) {
        const shear=Math.max(cut+.3,st.bodyH*.6), tcx=(tx0+tx1)/2, tcy=(ty0+ty1)/2;
        tower={x0:tx0-.15,y0:ty0-.15,x1:tx1+.15,y1:ty1+.15,shear,group:addGroup({type:"topple",cut:shear,H,cx:tcx,cy:tcy,dir,
          span:H-shear,pivot:edgeOf(tx0,ty0,tx1,ty1),width:clamp(Math.min(tx1-tx0,ty1-ty0),.4,3)})};
      }
    }
    for (const f of faces) {
      let level=cut, group=body;
      if (tower) {
        let sx=0,sy=0;
        for (const v of f.vertices) { sx+=v[0]; sy+=v[1]; }
        sx/=4; sy/=4;
        if (sx>=tower.x0 && sx<=tower.x1 && sy>=tower.y0 && sy<=tower.y1 && Math.max(...f.vertices.map(v=>v[2]))>tower.shear) {
          level=tower.shear; group=tower.group;
        }
      }
      split(collapse,f,level,group);
    }
    // The ruin, built from the building's own materials.
    const mesh=collapse.ruin;
    const R=base, area2=(R.x1-R.x0)*(R.y1-R.y0);
    const G=collapse.groups[body];
    if (motion==="topple") prepareTopple(collapse,s,G,kind==="tree"?1:0);
    if (tower) prepareTopple(collapse,s,collapse.groups[tower.group],0);
    if (kind==="pancake" || collapse.hemmed) {
      const peak=clamp(.3+H*.1,.35,1.5);
      stumps(mesh,R,.05,cut,.5+H*.05,pal,rnd,{capOnly:[0,1,1,0]});
      heap(mesh,R,peak,pal,rnd,{roofShare:.22});
      // The roof breaks into a few plates that come to rest on the heap.
      if (storey || (!prepareRoof(collapse,G,R,peak,.94,st) && pal.roof[0]!==pal.wall[0])) plates(mesh,R,peak*.8,2+Math.floor(rnd()*3),pal.roof[0],rnd,.11);
      spill(mesh,R,.75,pal,rnd,Math.round((R.x1-R.x0+R.y1-R.y0)*3));
      collapse.duration=storey?3.15:1.35+Math.min(.8,H*.08);
      collapse.bricks=clamp(Math.round(30+area2*5+H*12),60,160);
      if (collapse.hemmed) spill(mesh,R,1.4,pal,rnd,Math.round((R.x1-R.x0+R.y1-R.y0)*3));
    } else if (kind==="shell") {
      // The roof caves in between walls that stand at broken height.
      const inner={x0:R.x0+.3,y0:R.y0+.3,x1:R.x1-.3,y1:R.y1-.3};
      const peak=clamp(cut*.45,.6,1.8);
      stumps(mesh,R,.05,cut,.7+H*.08,pal,rnd,{capOnly:[0,1,1,0],gaps:.2,corner:.9,thick:.32});
      heap(mesh,inner,peak,pal,rnd,{roofShare:.45});
      if (!prepareRoof(collapse,G,inner,peak,.82,st)) plates(mesh,inner,peak*.85,3,pal.roof[0],rnd,.12);
      spill(mesh,R,.6,pal,rnd,Math.round((R.x1-R.x0+R.y1-R.y0)*2));
      collapse.duration=1.5+Math.min(.8,H*.06);
      collapse.bricks=clamp(Math.round(30+area2*4+H*10),60,160);
    } else if (kind==="topple") {
      const width=clamp(Math.min(R.x1-R.x0,R.y1-R.y0),.25,4);
      stumps(mesh,R,.05,cut,.25+Math.min(.5,width*.1),pal,rnd,{capOnly:[0,1,1,0],gaps:.05,thick:Math.min(.26,width/3)});
      // A real tower leaves a heap where it stood, not a fence of stumps.
      if (area2>=4) {
        const peak=clamp(.5+H*.05,.6,1.4);
        heap(mesh,R,peak,pal,rnd,{roofShare:0});
        plates(mesh,R,peak*.8,3,concrete,rnd,.1);
      }
      const tall=H>6;
      debrisLine(mesh,G.pivot.x,G.pivot.y,dir,Math.min((H-cut)*.95,G.reach),width,tall?clamp(width*.22,.3,1.1):clamp(width*.5,.12,.5),pal,rnd,
        {sides:true});
      crumple(mesh,G,pal,rnd);
      collapse.duration=.9+Math.sqrt(H)*.32;
      collapse.bricks=clamp(Math.round(20+H*12+area2*3),30,160);
    } else if (kind==="tree") {
      const trunk=pal.all.find(m=>m.color[0]>m.color[1] && luminance(m.color)<140) || {color:[96,74,54],texture:"fine",coastal:true};
      const leaves=pal.all.filter(m=>m.color[1]>m.color[0]).slice(0,3);
      const foliage=leaves.length?leaves:pal.wall;
      if (H>=1.8) {
        // A charred stump, and the root plate torn up behind it.
        block(mesh,cx,cy,cut+.04,.16,.16,.1,char(trunk,.35),rnd()*Math.PI);
        block(mesh,cx-dir.x*.18,cy-dir.y*.18,.16,.22,.5,.45,char(earth,.8),Math.atan2(dir.y,dir.x),1.05,0);
        crumple(mesh,G,pal,rnd);
      } else for (let k=0;k<4;k++) block(mesh,cx+(rnd()-.5)*.7,cy+(rnd()-.5)*.7,.05,.25+rnd()*.3,.2+rnd()*.3,.06+rnd()*.1,char(pick(foliage,rnd()),.55),rnd()*Math.PI);
      collapse.duration=H>=1.8?1.15+H*.05:.8;
      collapse.bricks=clamp(Math.round(14+H*5),14,40);
    } else {
      collapse.duration=kind==="light"?1.05:.95;
      collapse.bricks=kind==="light"?clamp(Math.round(24+area2*4),24,120):clamp(Math.round(10+area2*3),10,40);
      if (parkedVehicle(o.type) || o.type==="scooter" || o.type==="parkedJet") burntOut(collapse,R,cut,o.type,rnd);
    }
    collapse.tiles=[{x:o.x,y:o.y,w:o.w,d:o.d}];
    if (kind==="shell" && o.w>=3 && o.d>=3) collapse.tiles=[{x:o.x+1,y:o.y+1,w:o.w-2,d:o.d-2}];
    if (motion==="scatter") settleScatter(collapse,rnd);
    if (tower) {
      const g=collapse.groups[tower.group], w=clamp(Math.min(tower.x1-tower.x0,tower.y1-tower.y0),.4,3);
      debrisLine(mesh,g.pivot.x,g.pivot.y,dir,Math.min((H-tower.shear)*.95,g.reach),w,clamp(w*.3,.25,.8),pal,rnd,{sides:true});
      crumple(mesh,g,pal,rnd);
    }
    for (const f of mesh) f.owner=-2;
    if (storey) {
      // Split the long facade and frame at the same heights as the balconies.
      collapse.moving=collapse.moving.flatMap(m=>{
        const poly=polygon(m.face);
        const low=Math.min(...poly.map(v=>v[2])), high=Math.max(...poly.map(v=>v[2]));
        if (high-low<1e-6) {
          return [{...m,floor:clamp(Math.floor((low-cut+.00001)/storey),0,11)}];
        }
        const bands=[];
        for (let floor=0;floor<=11;floor++) {
          const bottom=cut+floor*storey, top=floor===11?Infinity:bottom+storey;
          if (high<=bottom || low>=top) continue;
          const band=clip(clip(poly,p=>bottom-p[2]),p=>p[2]-top);
          for (const face of pieces(band,m.face)) bands.push({...m,face,floor});
        }
        return bands;
      });
    }
    chunkNoise(collapse);
    // What stays and what lies in ruin goes back into the world. The falling
    // part is posed in the frame and carried over frame by frame (`pose`).
    collapse.hide.delete(undefined); collapse.keep.delete(undefined);
    if (F) {
      for (const [i,list] of collapse.keep) collapse.keep.set(i,list.map(f=>worldFace(f,F)));
      // Rubble rises out of the ground it stands on.
      collapse.ruin=collapse.ruin.map(f=>({...worldFace(f,F),base:F.z+.04}));
      const [x,y]=F.world(collapse.centre.x,collapse.centre.y);
      collapse.centre={x,y};
    }
    const cells=info.o.cells;
    if (cells) {
      // A hollow shell keeps the ring its walls stand on.
      const held=new Set(cells.map(([x,y])=>y*100003+x));
      const inner=collapse.kind==="shell" && info.o.w>=3 && info.o.d>=3;
      collapse.tiles=cells.filter(([x,y])=>!inner || [[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy])=>held.has((y+dy)*100003+x+dx)))
        .map(([x,y])=>({x,y,w:1,d:1}));
    }
    return collapse;
  }
  const earth={color:[92,72,52],texture:"earth",coastal:true};
  const centroid=vs=>{
    let x=0,y=0,z=0;
    for (const v of vs) { x+=v[0]; y+=v[1]; z+=v[2]; }
    return [x/vs.length,y/vs.length,z/vs.length];
  };
  // Clip one face at height `level`; the part above falls with `group`.
  function split(collapse,f,level,group) {
    let top=-Infinity, bottom=Infinity;
    for (const v of f.vertices) { top=Math.max(top,v[2]); bottom=Math.min(bottom,v[2]); }
    const roofed=collapse.kind==="pancake" || collapse.kind==="shell" || collapse.hemmed;
    if (top<=level+1e-6) {
      // A floor slab just under the cut would cap the heap like a lid, and a
      // roof just under it would hang as a ring at the broken wall top: both go.
      const lid=top-bottom<1e-4 && bottom>.25 && bottom>level-.4;
      const eave=(f.material.texture==="pantile" || f.upward) && top>level-.3 && bottom>.25;
      if (roofed && (lid || eave)) { collapse.hide.add(f.index); collapse.moving.push({face:f,group}); }
      return;
    }
    collapse.hide.add(f.index);
    // Roof tiles fall whole rather than leave a sliver at the broken wall top.
    const roof=roofed && (f.material.texture==="pantile" || (f.upward && top>level-.3));
    if (bottom<level-1e-6 && !roof) {
      const poly=polygon(f);
      collapse.keep.set(f.index,pieces(clip(poly,p=>p[2]-level),f));
      for (const piece of pieces(clip(poly,p=>level-p[2]),f)) collapse.moving.push({face:piece,group});
    } else collapse.moving.push({face:f,group});
  }
  // The roof of a pancake or shell: break it into a few rigid plates that
  // settle on the heap, tilted, and stay in the ruin. Returns false when the
  // building has no roof to speak of.
  function prepareRoof(collapse,G,R,peak,shrink,st) {
    const group=collapse.groups.indexOf(G), list=[];
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,low=Infinity;
    for (const m of collapse.moving) {
      if (m.group!==group) continue;
      const f=m.face;
      let top=-Infinity;
      for (const v of f.vertices) top=Math.max(top,v[2]);
      if (!(f.material.texture==="pantile" || (f.upward && top>Math.max(G.cut+.4,st.bodyH*.8)))) continue;
      list.push(m);
      for (const [x,y,z] of f.vertices) { x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y); low=Math.min(low,z); }
    }
    if (list.length<2 || (x1-x0)*(y1-y0)<1) return false;
    const size=clamp(Math.sqrt((x1-x0)*(y1-y0))/2.2,1,3);
    const across=Math.max(1,Math.round((x1-x0)/size)), down=Math.max(1,Math.round((y1-y0)/size));
    const heapAt=(x,y)=>{
      const u=((x-R.x0)/(R.x1-R.x0||1))*2-1, v=((y-R.y0)/(R.y1-R.y0||1))*2-1;
      return peak*(1-Math.min(1,(u*u+v*v)*.62));
    };
    const chunks=new Map(), seed=collapse.index*31;
    G.roofBase=low;
    for (const m of list) {
      const [fx,fy]=centroid(m.face.vertices);
      const i=clamp(Math.floor((fx-x0)/(x1-x0)*across),0,across-1), j=clamp(Math.floor((fy-y0)/(y1-y0)*down),0,down-1);
      let ch=chunks.get(j*64+i);
      if (!ch) {
        const ccx=x0+(i+.5)*(x1-x0)/across, ccy=y0+(j+.5)*(y1-y0)/down;
        const tx=(noise(i,j,seed+1)-.5)*.6, ty=(noise(i,j,seed+2)-.5)*.6;
        // Rest on the heap a little above its mean height at the chunk.
        const z=Math.max(.12,heapAt(G.cx+(ccx-G.cx)*shrink,G.cy+(ccy-G.cy)*shrink)*.85+.06+(noise(i,j,seed+3)-.5)*.2);
        chunks.set(j*64+i,ch={cx:ccx,cy:ccy,tx,ty,z,sx:(G.cx-ccx)*(1-shrink),sy:(G.cy-ccy)*(1-shrink)});
      }
      m.chunk=ch; m.bake=true;
    }
    return true;
  }
  // A toppling group: where it is stopped by a building still standing,
  // and the segments it breaks into when it lands.
  function prepareTopple(collapse,s,G,whole) {
    const group=collapse.groups.indexOf(G);
    G.reach=Infinity;
    const hit=collapse.frame?.turned ? null : stopOf(s,collapse,G);
    G.crushes=hit?.crushed ?? [];
    if (hit && hit.d<Infinity) {
      G.stop=hit.d-.1; G.stopH=hit.H; G.reach=Math.max(.3,hit.d-.3); G.struck=hit.index;
      // When the top first meets the wall it is standing in the way of.
      let theta=Math.PI/2;
      for (let a=.02;a<Math.PI/2;a+=.02) {
        const sn=Math.sin(a), cs=Math.cos(a);
        if (G.stop/sn<Math.min(G.span,cs>1e-3?G.stopH/cs:Infinity)) { theta=a; break; }
      }
      const t=Math.sqrt(theta/(Math.PI/2))*.8;
      collapse.contacts.push({t,x:G.pivot.x+G.dir.x*G.stop,y:G.pivot.y+G.dir.y*G.stop,
        z:clamp(Math.min(G.stopH,G.span*Math.cos(theta)+G.cut*(1-Math.sin(theta)))*.6,.4,6),width:G.width,index:hit.index});
    }
    const count=whole?1:G.span>6?4:G.span>3.5?3:G.span>2.2?2:1, length=G.span/count;
    G.segments=[];
    for (let k=0;k<count;k++)
      G.segments.push({mid:(k+.5)*length,yaw:(noise(k,collapse.index,21)-.5)*.21,slide:k*.1+(noise(k,collapse.index,22)-.3)*.12});
    for (const m of collapse.moving) {
      if (m.group!==group) continue;
      const h=centroid(m.face.vertices)[2]-G.cut;
      const k=clamp(Math.floor(h/length),0,count-1);
      m.seg=k;
      // Faces right at a break shatter on landing.
      if (count>1 && Math.abs(h-Math.round(h/length)*length)<.15 && h>.2 && h<G.span-.2) m.gap=true;
      m.bake=!m.gap;
    }
  }
  // The first building standing in the way of a toppling group that is too
  // tall or strong for it to fall through, and the lower ones it flattens on
  // the way (`crushed`).
  function stopOf(s,collapse,G) {
    const occupancy=occupancyOf(s), px=-G.dir.y, py=G.dir.x, w=G.across ?? G.width, crushed=new Set();
    for (let d=.25;d<=G.span;d+=.25) for (const n of [-w*.46,-w*.23,0,w*.23,w*.46]) {
      const x=G.pivot.x+G.dir.x*d+px*n, y=G.pivot.y+G.dir.y*d+py*n;
      for (const j of occupancy.get(Math.floor(y)*100003+Math.floor(x)) ?? []) {
        if (j===collapse.index) continue;
        const other=infoOf(s,j);
        if (other.status!=="standing" || !["pancake","shell","sectional","landmark","topple","tower"].includes(other.kind)) continue;
        const ost=statsOf(s,other), b=ost.base, [ox,oy]=toLocal(other.o,x,y);
        if (ost.H<=1.5 || ox<b.x0-.05 || ox>b.x1+.05 || oy<b.y0-.05 || oy>b.y1+.05) continue;
        if (other.bays) {
          const p=other.bays.axis?y:x;
          if (!other.bays.list.some(bay=>!bay.fallen && p>=bay.from && p<bay.to)) continue;
        }
        if (other.kind!=="landmark" && !other.bays && ost.H<G.H*.55) { crushed.add(j); continue; }
        return {d,index:j,H:ost.H,crushed:[...crushed]};
      }
    }
    return crushed.size?{d:Infinity,crushed:[...crushed]}:null;
  }
  // Where a toppled tower meets a standing wall it crumples into a pile.
  function crumple(mesh,G,pal,rnd) {
    if (!(G.stop<Infinity)) return;
    const at=Math.max(.4,G.stop-.75), x=G.pivot.x+G.dir.x*at, y=G.pivot.y+G.dir.y*at;
    const hx=Math.abs(G.dir.x)*.7+Math.abs(G.dir.y)*G.width/2, hy=Math.abs(G.dir.y)*.7+Math.abs(G.dir.x)*G.width/2;
    heap(mesh,{x0:x-hx,y0:y-hy,x1:x+hx,y1:y+hy},clamp(G.width*.3,.6,1.6),pal,rnd,{roofShare:.3,inset:.02});
  }
  // A car or scooter burns out: a charred shell, a bare cabin frame and a
  // dented roof.
  function burntOut(collapse,R,cut,type,rnd) {
    const mesh=collapse.ruin, cx=(R.x0+R.x1)/2, cy=(R.y0+R.y1)/2, w=R.x1-R.x0, d=R.y1-R.y0;
    for (const [index,list] of collapse.keep) collapse.keep.set(index,list.map(f=>({...f,material:char(f.material,.35)})));
    block(mesh,cx,cy,cut+.06,w*.9,d*.9,.12,charcoal,(rnd()-.5)*.08,(rnd()-.5)*.08,(rnd()-.5)*.08);
    if (type==="parkedJet") return;
    const along=w>=d, hw=(along?w*.24:w*.3), hd=(along?d*.3:d*.24), z0=cut+.12;
    const rail=type==="scooter"?.2:.3;
    // Bare pillars and a sagging roof, a shade paler than the burnt body so
    // the frame reads against it.
    for (const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      block(mesh,cx+sx*hw,cy+sy*hd,z0+rail/2,.07,.07,rail,rnd()<.3?rust:frame);
    block(mesh,cx,cy,z0+rail+.02,hw*2+.08,hd*2+.08,.05,frame,0,along?.08:0,along?0:.08);
    block(mesh,cx+(rnd()-.5)*hw,cy+(rnd()-.5)*hd,z0+rail+.05,hw*.8,hd*.7,.02,rust,0,.05,-.04);
    collapse.wisp=true;
  }
  const charcoal={color:[46,40,38],texture:"fine",coastal:true};
  const frame={color:[84,76,70],texture:"fine",coastal:true};
  const rust={color:[120,70,44],texture:"fine",coastal:true};
  function planSections(collapse,s,info,st,faces,falling,rnd) {
    const {axis,list}=info.bays, H=st.H, pal=st.palette, o=info.o;
    for (const k of falling) list[k].fallen=true;
    const wallish=H<4;
    const cutOf=bay=>wallish?Math.max(.12,H*(.18+.12*noise(bay.k,info.index,5))):clamp(H*.12,.6,1.4)*(.8+.4*noise(bay.k,info.index,6));
    const groups=new Map();
    for (const k of falling) {
      const bay=list[k], lo=bay.from, hi=bay.to;
      const cx=axis?(st.base.x0+st.base.x1)/2:(lo+hi)/2, cy=axis?(lo+hi)/2:(st.base.y0+st.base.y1)/2;
      groups.set(k,collapse.groups.push({type:"pancake",cut:cutOf(bay),H,cx,cy,dir:collapse.dir,span:Math.max(.5,H-cutOf(bay)),squash:.07})-1);
    }
    const coord=p=>p[axis?1:0];
    // Every face is rebuilt from the original so earlier fallen bays keep their stumps.
    for (const f of faces) {
      let lo=Infinity, hi=-Infinity;
      for (const v of f.vertices) { lo=Math.min(lo,coord(v)); hi=Math.max(hi,coord(v)); }
      const from=k=>k===0?-Infinity:list[k].from, to=k=>k===list.length-1?Infinity:list[k].to;
      // A face lying exactly on a bay edge (the end of a wall section) belongs
      // to both bays: it stands while either does.
      if (hi-lo<1e-6) {
        const touched=list.filter((bay,k)=>from(k)<=hi+1e-6 && to(k)>=lo-1e-6);
        if (touched.some(bay=>!bay.fallen) || !touched.length) continue;
        collapse.hide.add(f.index);
        const k=touched.find(bay=>groups.has(bay.k))?.k;
        if (k!==undefined) {
          const cut=cutOf(list[k]), poly=polygon(f);
          collapse.keep.set(f.index,pieces(clip(poly,p=>p[2]-cut),f));
          for (const piece of pieces(clip(poly,p=>cut-p[2]),f)) collapse.moving.push({face:piece,group:groups.get(k)});
        } else {
          const cut=Math.min(...touched.map(cutOf));
          collapse.keep.set(f.index,pieces(clip(polygon(f),p=>p[2]-cut),f));
        }
        continue;
      }
      const touched=list.filter((bay,k)=>from(k)<hi && to(k)>lo);
      if (touched.every(bay=>!bay.fallen)) continue;
      collapse.hide.add(f.index);
      const kept=[];
      const poly=polygon(f);
      const flat=f.vertices.every(v=>Math.abs(v[2]-f.vertices[0][2])<1e-4), z0=f.vertices[0][2];
      for (const bay of touched) {
        const k=bay.k;
        let part=poly;
        if (k>0) part=clip(part,p=>bay.from-coord(p));
        if (k<list.length-1) part=clip(part,p=>coord(p)-bay.to);
        if (part.length<3) continue;
        if (!bay.fallen) { kept.push(...pieces(part,f)); continue; }
        const cut=cutOf(bay);
        // A floor slab just under the cut would lie over the heap like a lid.
        if (flat && z0>.25 && z0>cut-.4) {
          if (groups.has(k)) for (const piece of pieces(part,f)) collapse.moving.push({face:piece,group:groups.get(k)});
          continue;
        }
        kept.push(...pieces(clip(part,p=>p[2]-cut),f));
        if (groups.has(k)) for (const piece of pieces(clip(part,p=>cut-p[2]),f)) collapse.moving.push({face:piece,group:groups.get(k)});
      }
      collapse.keep.set(f.index,kept);
    }
    // Ruin for the bays falling now: stumps, heap and broken edges on the
    // standing neighbours.
    const mesh=collapse.ruin;
    for (const k of falling) {
      const bay=list[k], cut=cutOf(bay);
      const R=axis?{x0:st.base.x0,x1:st.base.x1,y0:Math.max(st.base.y0,bay.from),y1:Math.min(st.base.y1,bay.to)}:
        {x0:Math.max(st.base.x0,bay.from),x1:Math.min(st.base.x1,bay.to),y0:st.base.y0,y1:st.base.y1};
      if (R.x1-R.x0<.1 || R.y1-R.y0<.1) continue;
      const sides=axis?[k===0,1,k===list.length-1,1]:[1,k===list.length-1,1,k===0];
      stumps(mesh,R,.05,cut,wallish?H*.25:.5+H*.04,pal,rnd,{sides:sides.map(Number),capOnly:[0,1,1,0],gaps:wallish?.3:.15});
      const peak=wallish?Math.max(clamp(H*.28,.15,.7),cut*.8):Math.max(clamp(.35+H*.07,.4,1.3),cut*.95);
      heap(mesh,R,peak,pal,rnd,{roofShare:.15});
      if (!wallish) plates(mesh,R,peak*.75,2,concrete,rnd,.09);
      spill(mesh,R,wallish?.5:.8,pal,rnd,Math.round((R.x1-R.x0+R.y1-R.y0)*2));
      // A standing neighbour to the west/north shows its torn end to the camera.
      const neighbour=list[k-1];
      if (neighbour && !neighbour.fallen && !wallish) {
        // Remember whose end this is: it goes when that bay falls too.
        const first=mesh.length;
        brokenEdge(mesh,axis,bay.from,st,pal,rnd);
        for (let i=first;i<mesh.length;i++) mesh[i].torn=neighbour;
      }
      collapse.tiles.push(axis?{x:o.x,y:bay.from,w:o.w,d:bay.to-bay.from}:{x:bay.from,y:o.y,w:bay.to-bay.from,d:o.d});
      collapse.bricks+=clamp(Math.round(20+(R.x1-R.x0)*(R.y1-R.y0)*4+H*8),40,200);
    }
    // (A fallen bay west or north of a standing one exposes a face the camera
    // never sees, so that side needs no broken edge.)
    collapse.bricks=Math.min(160,collapse.bricks);
    collapse.duration=1.3+Math.min(.7,H*.05);
    collapse.cut=cutOf(list[falling[0]]);
    collapse.bays=falling.slice();
    const R=st.base, b=list[falling[0]];
    collapse.centre=axis?{x:(R.x0+R.x1)/2,y:(b.from+b.to)/2}:{x:(b.from+b.to)/2,y:(R.y0+R.y1)/2};
    collapse.base=axis?{x0:R.x0,x1:R.x1,y0:b.from,y1:b.to}:{x0:b.from,x1:b.to,y0:R.y0,y1:R.y1};
    for (const f of mesh) f.owner=-2;
    chunkNoise(collapse);
    return collapse;
  }
  // The sheared end of a standing slab: dark rooms between floor slabs that
  // stick out of the torn wall, partition stubs, bent rebar and one slab
  // drooping into the gap.
  function brokenEdge(mesh,axis,at,st,pal,rnd) {
    const {base,bodyH}=st, top=bodyH*.98;
    const span=axis?[base.x0,base.x1]:[base.y0,base.y1], len=span[1]-span[0];
    const n=Math.max(2,Math.round(len/.45));
    // The torn wall itself is the building's own render, dusty; the rooms
    // behind it show as dark openings between the floors.
    const torn=char(dusty(pal.wall[0],.2),.8);
    const heights=[];
    // Along the edge `t`, out of the wall `o`, at height z.
    const P=(t,o,z)=>axis?[t,at+o,z]:[at+o,t,z];
    const quad=(a,b,o,z0,z1)=>axis?[P(b,o,z0),P(a,o,z0),P(a,o,z1),P(b,o,z1)]:[P(a,o,z0),P(b,o,z0),P(b,o,z1),P(a,o,z1)];
    const put=(t,o,z,w,d,h,m,pitch=0)=>axis?block(mesh,t,at+o,z,w,d,h,m,0,0,-pitch):block(mesh,at+o,t,z,d,w,h,m,0,pitch,0);
    // The broken top rises and falls slowly along the edge, not as pickets.
    const seed=Math.floor(rnd()*65536);
    for (let i=0;i<n;i++) {
      const a=span[0]+len*i/n, b=span[0]+len*(i+1)/n;
      const h=Math.min(top,top*(.6+.42*field(i*.38,7,seed))+(rnd()-.5)*.1*top);
      heights.push(h);
      // (An east or south end face is lit about half as much as a roof and
      // usually stands in its own block's shadow: lift it so it reads.)
      // A hair proud of the bay edge: the standing bay may have faces of its
      // own lying exactly there.
      surface(mesh,quad(a,b,.025,.05,h),torn,1.75+rnd()*.1);
    }
    const heightAt=t=>heights[clamp(Math.floor((t-span[0])/len*n),0,n-1)];
    // Rooms about a tile wide between partition walls: one dark opening per
    // room and floor, framed by the torn wall and the slab edges.
    const walls=[span[0]];
    for (let t=span[0]+.8+rnd()*.4;t<span[1]-.3;t+=.9+rnd()*.3) walls.push(t);
    walls.push(span[1]);
    for (let k=0;k+1<walls.length;k++) {
      const a=walls[k]+.09, b=walls[k+1]-.09;
      if (b-a<.2) continue;
      let h=Infinity;
      for (let t=a;t<=b+1e-6;t+=.1) h=Math.min(h,heightAt(Math.min(t,b)));
      for (let z=0;z<h-.35;z+=1.35) {
        const z0=z+(z?.17:.1), z1=Math.min(z+1.24,h-.14);
        if (z1-z0>.2) surface(mesh,quad(a,b,.04,z0,z1),room,1.3+rnd()*.1);
      }
    }
    let highest=0;
    for (let z=1.35;z<top;z+=1.35) {
      // Floor slab edges, broken where the wall above has gone.
      for (let i=0;i<n;i++) {
        if (heights[i]<z+.05) continue;
        const t=span[0]+len*(i+.5)/n;
        put(t,.12+rnd()*.06,z,len/n*1.02,.25+rnd()*.08,.12,slab,(rnd()-.5)*.06);
        highest=Math.max(highest,z);
      }
      for (let k=0;k<5;k++) {
        const t=span[0]+len*(.08+.84*rnd());
        if (heightAt(t)<z+.05) continue;
        const tilt=(rnd()-.5)*.8;
        put(t,.32+rnd()*.06,z+.03,.03,.45,.03,steel,tilt);
      }
    }
    // Partition stubs between the rooms.
    for (const t of walls.slice(1,-1)) {
      const h=heightAt(t)*.92;
      if (h>.3) put(t,.05,h/2+.03,.07,.1,h-.06,partition);
    }
    // The top slab hangs down into the fallen bay where the wall still
    // stands to that floor.
    const holds=heights.map((h,i)=>h>=highest+.05?i:-1).filter(i=>i>=0);
    if (highest>0 && holds.length) {
      const i=holds[Math.floor(rnd()*holds.length)];
      put(span[0]+len*(i+.5)/n,.42,highest-.17,Math.min(len*.4,len/n*2.2),.75,.1,slab,.44);
    }
  }
  const room={color:[92,84,76],texture:"fine",coastal:true};
  const slab={color:[170,168,160],texture:"stone",coastal:true};
  const steel={color:[120,80,60],texture:"fine",coastal:true};
  const partition={color:[128,124,118],texture:"stone",coastal:true};
  // Light things and props fly apart: give each falling piece a velocity and
  // spin, and leave splinters where they land.
  function settleScatter(collapse,rnd) {
    const g=9.8;
    const counted=collapse.moving.slice(0,Math.min(collapse.moving.length,700));
    for (const m of collapse.moving) {
      const vs=m.face.vertices;
      let cx=0,cy=0,cz=0;
      for (const v of vs) { cx+=v[0]; cy+=v[1]; cz+=v[2]; }
      m.c=[cx/4,cy/4,cz/4];
      const away=collapse.from?{x:m.c[0]-collapse.from.x,y:m.c[1]-collapse.from.y}:{x:m.c[0]-collapse.centre.x,y:m.c[1]-collapse.centre.y};
      const l=Math.hypot(away.x,away.y)||1;
      const push=(collapse.groups[m.group]?.push ?? 2)*(.5+rnd());
      m.v=[away.x/l*push+(rnd()-.5)*1.4,away.y/l*push+(rnd()-.5)*1.4,1.5+rnd()*3.2];
      const ax=rnd()-.5, ay=rnd()-.5, az=rnd()-.5, al=Math.hypot(ax,ay,az)||1;
      m.axis=[ax/al,ay/al,az/al]; m.spin=(rnd()-.5)*14;
      const tl=(m.v[2]+Math.sqrt(m.v[2]*m.v[2]+2*g*Math.max(0,m.c[2])))/g;
      m.land=[m.c[0]+m.v[0]*tl,m.c[1]+m.v[1]*tl];
    }
    // A canopy, parasol or kiosk roof comes down in a few big pieces: the
    // largest faces land at their true size, tilted against the debris.
    const whole=new Set();
    if (collapse.kind==="light") {
      const sized=collapse.moving.map(m=>{
        const [a,b,,d]=m.face.vertices;
        const e1=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]), e2=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
        return {m,e1,e2,area:e1*e2};
      }).filter(e=>e.area>.04 && !glassLike(e.m.face.material)).sort((p,q)=>q.area-p.area);
      const count=Math.min(sized.length,2+Math.floor(rnd()*3));
      for (let k=0;k<count;k++) {
        const {m,e1,e2}=sized[k];
        whole.add(m);
        const tilt=(.17+rnd()*.35)*(rnd()<.5?-1:1);
        // A canopy is too broad to fly far: it comes down beside the stall,
        // in the open, not under the next building.
        const B=collapse.base, c=collapse.centre;
        const lx=clamp(c.x+(m.land[0]-c.x)*.35,B.x0-.9,B.x1+.9), ly=clamp(c.y+(m.land[1]-c.y)*.35,B.y0-.9,B.y1+.9);
        m.land=[lx,ly];
        const tl=(m.v[2]+Math.sqrt(m.v[2]*m.v[2]+2*g*Math.max(0,m.c[2])))/g;
        m.v[0]=(lx-m.c[0])/tl; m.v[1]=(ly-m.c[1])/tl;
        block(collapse.ruin,m.land[0],m.land[1],.08+Math.min(e1,e2)*Math.abs(Math.sin(tilt))*.35,Math.min(1.8,Math.max(e1,e2)),Math.min(1.8,Math.max(.12,Math.min(e1,e2))),.04,
          m.face.material,rnd()*Math.PI,tilt,(rnd()-.5)*.2,1.02);
      }
      // A pole or two lying in the wreck.
      const pole=collapse.palette.all.filter(m=>luminance(m.color)<150 && !glassLike(m)).sort((p,q)=>luminance(p.color)-luminance(q.color))[0] ?? timberDark;
      const {x,y}=collapse.centre;
      for (let k=0;k<1+Math.floor(rnd()*2);k++)
        block(collapse.ruin,x+(rnd()-.5)*.8,y+(rnd()-.5)*.8,.06,.9,.06,.06,pole,rnd()*Math.PI,(rnd()-.5)*.1);
    }
    for (const m of counted) {
      if (rnd()>.45 || whole.has(m)) continue;
      let size=0;
      const vs=m.face.vertices;
      for (const v of vs) size=Math.max(size,Math.hypot(v[0]-m.c[0],v[1]-m.c[1],v[2]-m.c[2]));
      const k=collapse.kind==="tree"?.7:1;
      block(collapse.ruin,m.land[0],m.land[1],.07,clamp(size*1.3,.08,.55),clamp(size*.5,.05,.16),.04+rnd()*.05,
        k<1?char(m.face.material,.6):m.face.material,rnd()*Math.PI,(rnd()-.5)*.3,(rnd()-.5)*.3);
    }
  }

  // ------------------------------------------------------------ tall towers
  // The shaft is sliced into storeys. After the charges (to towerStart) it
  // falls with gathering speed; whatever reaches the rubble line bursts
  // outwards and is gone. The upper third tips as it comes. The crown, the
  // sign and a few panels of curtain wall end up lying on the heap.
  const towerStart=.13, towerEnd=.82, towerPower=2.1, storeyHeight=1.15;
  const towerConcrete={color:[158,156,150],texture:"stone",coastal:true};
  const towerSteel={color:[178,188,202],texture:"fine",coastal:true};
  const towerGlass={color:[48,66,92],texture:"fine",coastal:true};
  const towerCore={color:[66,66,70],texture:"stone",coastal:true};
  function planTower(collapse,s,info,st,faces,rnd) {
    const {base,H}=st, {dir}=collapse, o=info.o;
    const cx=(base.x0+base.x1)/2, cy=(base.y0+base.y1)/2;
    const hw=(base.x1-base.x0)/2, hd=(base.y1-base.y0)/2, cut=.35;
    collapse.cut=cut;
    const impact=collapse.from?.airframe?collapse.from:null;
    const hinge=impact?clamp(impact.z,.75,H-.65):H*.63, reach=hw*Math.abs(dir.x)+hd*Math.abs(dir.y);
    collapse.groups.push({type:"implode",cut,H,cx,cy,hw,hd,dir,hinge,impact,lean:H>25?.55:.4,
      px:cx+dir.x*reach,py:cy+dir.y*reach});
    for (const f of faces) split(collapse,f,cut,0);
    // Use the real shaft faces. The footprint includes the wider podium and
    // would put synthetic floor slabs outside the glass as the tower bends.
    collapse.moving=collapse.moving.flatMap(m=>{
      const poly=polygon(m.face);
      const low=Math.min(...poly.map(v=>v[2])), high=Math.max(...poly.map(v=>v[2]));
      const cuts=[low];
      for(let z=low+storeyHeight;z<high-1e-6;z+=storeyHeight) cuts.push(z);
      if(impact) for(const z of [hinge-.43,hinge+.43]) if(z>low+.001 && z<high-.001) cuts.push(z);
      if(cuts.length===1) return [m];
      cuts.push(high);
      cuts.sort((a,b)=>a-b);
      const out=[];
      for(let i=1;i<cuts.length;i++) {
        if(cuts[i]-cuts[i-1]<1e-4) continue;
        const band=clip(clip(poly,q=>cuts[i-1]-q[2]),q=>q[2]-cuts[i]);
        for (const face of pieces(band,m.face)) out.push({...m,face});
      }
      return out;
    });
    // What survives to lie on the heap: big rigid plates.
    const chunks=new Map();
    const peak=clamp(.7+H*.032,1.1,1.8);
    for (const m of collapse.moving) {
      const [fx,fy,fz]=centroid(m.face.vertices);
      const crown=fz>H-3.2;
      const ix=Math.floor((fx-cx)/1.6), iy=Math.floor((fy-cy)/1.6), iz=Math.floor(fz/2.3);
      if (!crown && !(fz>4 && noise(ix*7+iy,iz,collapse.index+31)<.09)) continue;
      const key=crown?"c"+ix+","+iy:ix+","+iy+","+iz;
      let ch=chunks.get(key);
      if (!ch) {
        const n=chunks.size, r=k=>noise(n,k,collapse.index+77);
        const side=crown?1:(r(0)<.5?-1:1);
        chunks.set(key,ch={cx:cx+(ix+.5)*1.6,cy:cy+(iy+.5)*1.6,cz:(iz+.5)*2.3,
          x:cx+(r(1)-.5)*hw*1.5+dir.x*(crown?1.4:0)*side,y:cy+(r(2)-.5)*hd*1.5+dir.y*(crown?1.4:0)*side,
          z:peak*(crown?.9:.55)+r(3)*.35,tx:(r(4)-.5)*.7,ty:(r(5)-.5)*.7,yaw:(r(6)-.5)*2.4,
          flat:!crown});
        if (crown) ch.cz=H-1.6;
      }
      m.chunk=ch; m.bake=true;
    }
    towerRuin(collapse,base,H,peak,rnd);
    for (const f of collapse.ruin) f.owner=-2;
    collapse.duration=3.7+H*.09;
    collapse.bricks=clamp(Math.round(H*8),130,260);
    collapse.tiles=[{x:o.x,y:o.y,w:o.w,d:o.d}];
    collapse.rumble=true;
    chunkNoise(collapse);
    return collapse;
  }
  // A mound of concrete and glass, the stub of the lift core with its rebar,
  // slabs, and the bent steel fins thrown across it.
  function towerRuin(collapse,R,H,peak,rnd) {
    const mesh=collapse.ruin, {x:cx,y:cy}=collapse.centre;
    const pal={wall:[towerConcrete,towerGlass,towerSteel],roof:[towerConcrete]};
    const w=R.x1-R.x0, d=R.y1-R.y0;
    stumps(mesh,R,.05,.8,1.0,{wall:[towerConcrete,towerCore],roof:[towerConcrete]},rnd,{capOnly:[0,1,1,0],gaps:.35,corner:.7});
    heap(mesh,R,peak,pal,rnd,{roofShare:.1});
    const core={x:cx-w*.12,y:cy-d*.14}, tall=clamp(H*.085,1.6,2.7);
    block(mesh,core.x,core.y,tall/2,w*.2,.3,tall,towerCore);
    block(mesh,core.x-w*.1,core.y+d*.1,tall*.36,.3,d*.2,tall*.72,towerCore);
    for (let i=0;i<9;i++)
      block(mesh,core.x+(rnd()-.5)*w*.25,core.y+(rnd()-.5)*d*.2,tall*(.55+rnd()*.4),.04,.04,.5+rnd()*.7,rebar,0,(rnd()-.5)*.8,(rnd()-.5)*.8);
    plates(mesh,R,peak*.75,6,towerConcrete,rnd,.13);
    for (let i=0,n=Math.round(H*1.1);i<n;i++) {
      const x=R.x0-.4+rnd()*(w+.8), y=R.y0-.4+rnd()*(d+.8);
      const u=(x-cx)/w*2, v=(y-cy)/d*2, z=peak*Math.max(0,1-(u*u+v*v)*.55)+.1+rnd()*.3;
      block(mesh,x,y,z,.9+rnd()*2.1,.1,.1,rnd()<.75?towerSteel:towerConcrete,rnd()*Math.PI,(rnd()-.5)*.7,0,1.15);
    }
    spill(mesh,R,2.1,pal,rnd,Math.round((w+d)*7));
  }
  // When the falling shaft brings height z down to the rubble line.
  function towerFront(collapse,z) {
    const G=collapse.groups[0], p=Math.pow(clamp((z-1.4)/((G.H-G.cut)*1.12),0,1),1/towerPower);
    return collapse.delay+collapse.duration*(towerStart+(towerEnd-towerStart)*p);
  }
  function poseImplode(collapse,G,m,t) {
    const angle=G.lean*smooth(G.impact?.08:towerStart+.03,.62,t), cs=Math.cos(angle), sn=Math.sin(angle);
    // The charges make the whole shaft jump before it goes.
    const jolt=t<towerStart+.06?Math.sin(t*410)*.07*smooth(0,towerStart,t):0;
    const [r0,r1,r2]=m.r, moved=new Array(4);
    let deepest=0;
    for (let i=0;i<4;i++) {
      let [x,y,z]=m.face.vertices[i];
      const lower=Math.max(0,G.hinge-z);
      const lag=G.impact?.12*Math.min(1,lower/(G.hinge || 1)):0;
      const fall=clamp((t-towerStart-lag)/(towerEnd-towerStart-lag),0,1);
      const breakAt=G.impact?Math.max(0,1-Math.abs(z-G.hinge)/2)*smooth(.04,.24,t):0;
      const drop=(G.H-G.cut)*1.12*Math.pow(fall,towerPower)+breakAt*.85;
      x-=G.dir.x*breakAt*(.5+r2); y-=G.dir.y*breakAt*(.5+r2);
      if (z>G.hinge) {
        const s=(x-G.px)*G.dir.x+(y-G.py)*G.dir.y, h=z-G.hinge;
        const s2=s*cs+h*sn, h2=-s*sn+h*cs;
        x+=G.dir.x*(s2-s); y+=G.dir.y*(s2-s); z=G.hinge+h2;
      } else {
        // Below the break the shaft bows the other way.
        const bow=Math.sin(Math.PI*z/G.hinge)*angle*1.5;
        x-=G.dir.x*bow; y-=G.dir.y*bow;
      }
      let zz=z-drop;
      const dx=x-G.cx, dy=y-G.cy, l=Math.hypot(dx,dy)||1;
      const line=1.05+.9*Math.max(0,1-l/(G.hw+G.hd));
      const over=line-zz;
      if (over>0) {
        deepest=Math.max(deepest,over);
        const push=Math.min(2.8,over*.55)*(.35+r2);
        x+=dx/l*push+r0*Math.min(1.6,over*.4); y+=dy/l*push+r1*Math.min(1.6,over*.4);
        // Lumps are flung up and out of the crush before they settle.
        zz=Math.max(.05,line*(.3+r2*.6)+Math.sin(Math.PI*Math.min(1,over/3.2))*r2*2.6-over*.1);
      }
      moved[i]=[x+jolt,y,Math.max(.04,zz)];
    }
    const ch=m.chunk;
    if (ch) {
      const settle=smooth(0,2.5,deepest)*smooth(.42,.8,t);
      if (settle>0) {
        const c=Math.cos(ch.yaw), s=Math.sin(ch.yaw);
        for (let i=0;i<4;i++) {
          const [x,y,z]=m.face.vertices[i], ux=x-ch.cx, uy=y-ch.cy, uz=z-ch.cz;
          // A wall panel lands on its back; the crown stays the right way up.
          const lx=ux*.9, ly=ch.flat?uy*.5+uz*.8:uy*.9, lz=ch.flat?uy*.25:uz*.45;
          const rx=ch.x+lx*c-ly*s, ry=ch.y+lx*s+ly*c;
          const rz=Math.max(.06,ch.z+lz+(rx-ch.x)*ch.tx*.5+(ry-ch.y)*ch.ty*.5);
          const q=moved[i];
          moved[i]=[q[0]+(rx-q[0])*settle,q[1]+(ry-q[1])*settle,q[2]+(rz-q[2])*settle];
        }
      }
    } else if (deepest>2.6+r2*3 || (t>.9 && deepest>0) || t>.95+r2*.04) return null;
    return moved;
  }
  // A camera rumble that lasts as long as the tower is coming down.
  function rumble(collapse) {
    const t=collapse.age/collapse.duration;
    if (collapse.kind==="bastion") {
      return Math.max(0,7*(1-t));
    }
    if (collapse.first!==undefined) {
      // The shaking follows the two fronts round the ring.
      const hop=Math.min(slabs/2,Math.max(0,Math.floor((collapse.age-dominoFall)/dominoStep)));
      const side=Math.floor(collapse.age*9)%2?1:-1, G=collapse.groups[(collapse.first+side*hop+slabs)%slabs];
      collapse.centre={x:G.x,y:G.y};
      return t<.8 ? 8 : 8*(1-t)*5;
    }
    if (t<towerStart) return 4;
    return 3+11*Math.sin(Math.PI*clamp((t-towerStart)/(1-towerStart),0,1));
  }
  function beginTower(collapse) {
    const {base:R,H,delay,duration:T,palette,area}=collapse;
    const w=R.x1-R.x0, d=R.y1-R.y0, cx=(R.x0+R.x1)/2, cy=(R.y0+R.y1)/2, size=clamp(H/32,.6,1);
    const random=Math.random, seed=()=>Math.floor(random()*65536);
    // A point on the south or east wall, the two the camera sees.
    const wall=()=>random()<w/(w+d)?[R.x0+random()*w,R.y1,0,1]:[R.x1,R.y0+random()*d,1,0];
    // Charges ripple up the shaft: a flash, a jet of dust and burst glazing.
    const hit=collapse.groups[0].impact;
    for (let z=hit?Math.max(.7,hit.z-1.1):.9,k=0;z<(hit?Math.min(H,hit.z+1.8):H-3);z+=hit?.63:2.7,k++) for (let j=0;j<3;j++) {
      const [x,y,nx,ny]=hit?[hit.x+(random()-.5)*.9,hit.y+(random()-.5)*.9,-collapse.dir.x,-collapse.dir.y]:wall();
      const when=delay+k*.065+random()*.08;
      for (let i=0;i<18;i++) spawn({kind:"fire",area,x:x+(random()-.5)*.7,y:y+(random()-.5)*.7,z:z+(random()-.5)*.5,
        vx:nx*(1.5+random()*5)+(random()-.5)*3,vy:ny*(1.5+random()*5)+(random()-.5)*3,
        vz:(random()-.3)*3,age:0,delay:when,life:.4+random()*.45,drag:3,grav:-1,seed:i+k*7});
      for (let i=0;i<4;i++) spawn({kind:"dust",area,x,y,z,vx:nx*(2+random()*3.5),vy:ny*(2+random()*3.5),vz:(random()-.3)*.8,
        age:0,delay:when+.08,life:1+random(),drag:2.2,grav:-.1,seed:seed(),tint:[190,184,174]});
      for (let i=0;i<3;i++) spawn({kind:"chip",area,x,y,z,vx:nx*(2+random()*4),vy:ny*(2+random()*4),vz:random()*2,
        age:0,delay:when,life:2.6,drag:.3,grav:9.8,bounce:.25,seed:seed(),tint:[210,236,255]});
    }
    // Glass rains off each storey as the fall reaches it.
    for (let i=0;i<240;i++) {
      const [x,y,nx,ny]=wall(), z=1+random()*(H-1);
      spawn({kind:"chip",area,x,y,z:hit?z:Math.max(1,z*.6),vx:nx*(.8+random()*3.4),vy:ny*(.8+random()*3.4),vz:random()*2.5,
        age:0,delay:hit?delay+Math.abs(hit.z-z)/H*T*.58+random()*.15:Math.max(delay,towerFront(collapse,z)-.7*random()),life:2.4,drag:.35,grav:9.8,bounce:.3,seed:i,
        tint:i%3===0?[236,244,255]:i%3===1?[150,196,232]:[176,188,204]});
    }
    const solid=[towerConcrete,towerConcrete,towerSteel,towerGlass,...palette.wall.slice(0,2)];
    for (let i=0;i<collapse.bricks;i++) {
      const [x,y,nx,ny]=onPerimeter(R,random()), z=random()*H, m=solid[i%solid.length];
      const sp=1.2+random()*3.4;
      spawn({kind:"brick",area,owner:collapse,x,y,z:.6+random()*2.4,vx:nx*sp,vy:ny*sp,vz:1+random()*5,
        age:0,delay:towerFront(collapse,z),life:99,drag:.2,grav:9.8,bounce:.3,material:m,glyph:brickGlyph(m),seed:i});
    }
    // The surge: dust driven out of the foot and rolling across the streets.
    for (let i=0;i<300;i++) {
      const a=random()*Math.PI*2, sp=2+random()*6*size;
      spawn({kind:"dust",area,x:cx+Math.cos(a)*w*.45,y:cy+Math.sin(a)*d*.45,z:.1+random()*1.2,
        vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:.1+random()*.9,age:0,delay:delay+T*(.18+random()*.65),
        life:2+random()*2.4,drag:1.15,grav:-.08,seed:i,tint:[188,182,170]});
    }
    for (let i=0;i<48;i++) {
      const a=i*2.4+random()*.5, sp=(2+random()*5)*size, late=i/48;
      clouds.push({area,x:cx+Math.cos(a)*w*.4,y:cy+Math.sin(a)*d*.4,z:.4+random()*.6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,
        r0:.7,r1:(2.1+random()*1.9)*size,rise:.4+random()*1.4,age:0,delay:delay+T*(.16+late*.66),
        life:4.4+random()*2.8,seed:seed(),tint:i%3?[184,178,168]:[160,155,148]});
    }
    // And a column that boils up where the tower stood.
    for (let i=0;i<10;i++)
      clouds.push({area,x:cx+(random()-.5)*w*.5,y:cy+(random()-.5)*d*.5,z:.5+i*.3,vx:(random()-.5)*.5,vy:(random()-.5)*.5,
        r0:.7,r1:(2+random())*size,rise:(2.2+i*.75)*size,age:0,delay:delay+T*(.5+i*.04),life:4.5+random()*2,
        seed:seed(),tint:[172,166,157]});
    emitters.push({kind:"wisp",area,x:cx,y:cy,age:-(delay+T),until:11,rate:3.5,carry:0});
    return collapse;
  }

  // ------------------------------------------------------------ the stadium
  // Poljud comes down like a ring of dominoes. The slab nearest the blast tips
  // onto its neighbour, the wave runs both ways round the bowl and the two
  // chains meet on the far side.
  const slabs=40, dominoStep=.17, dominoFall=1.05, dominoCrumble=1.85, dominoLean=1.12;
  const ringAt=(o,a,r)=>{const [x,y]=Poljud.oval(a,r);return {x:o.x+o.w/2+x,y:o.y+o.d/2+y};};
  function ringDistance(o,x,y) {
    let best=Infinity;
    for (let i=0;i<96;i++) { const p=ringAt(o,i/96*Math.PI*2,.8); best=Math.min(best,Math.hypot(x-p.x,y-p.y)); }
    return Math.max(0,best-3);
  }
  function planDomino(collapse,s,info,st,faces,rnd) {
    const o=info.o, cx=o.x+o.w/2, cy=o.y+o.d/2, {rim,track}=Poljud, span=Math.PI*2/slabs;
    // The rubble is the stand's own concrete and shell, never the pitch's turf.
    const stand=color=>({color,texture:"stone",coastal:true});
    const pal={...st.palette,wall:[stand([190,188,176]),stand([212,209,196]),stand([160,157,146])],roof:[stand([218,214,200]),stand([232,234,230])]};
    collapse.palette=pal;
    const angleOf=(x,y)=>(Math.atan2((y-cy)/rim.y,(x-cx)/rim.x)+Math.PI*2)%(Math.PI*2);
    const first=Math.floor(angleOf(collapse.from?.x ?? cx,collapse.from?.y ?? cy+rim.y)/span)%slabs;
    for (let k=0;k<slabs;k++) {
      // Hops from the first slab, and which way this chain is running.
      let hop=(k-first+slabs)%slabs, way=1;
      if (hop>slabs/2) { hop=slabs-hop; way=-1; }
      const mid=(k+.5)*span, ahead=(k+(way>0?1:0))*span;
      const [ex,ey]=Poljud.oval(ahead), length=Math.hypot(ex,ey), ux=ex/length, uy=ey/length;
      const at=ringAt(o,mid,.82);
      collapse.groups.push({type:"domino",t0:hop*dominoStep,hop,way,mid,ux,uy,tx:-uy*way,ty:ux*way,
        px:cx,py:cy,x:at.x,y:at.y,covered:Poljud.covered(mid),lean:dominoLean*(.92+.16*rnd()),cut:0,H:st.H,span:0,dir:collapse.dir});
    }
    const run=(x,y)=>Math.hypot(x-cx,Math.max(0,Math.abs(y-cy)-track.straight));
    for (const f of faces) {
      let top=0, outermost=0, x=0, y=0;
      for (const v of f.vertices) { top=Math.max(top,v[2]); outermost=Math.max(outermost,run(v[0],v[1])); x+=v[0]/4; y+=v[1]/4; }
      // The grass, the track and what stands round the pitch stay.
      if (top<=.13 || (top<=1.35 && outermost<=track.outer+.35)) continue;
      collapse.hide.add(f.index);
      collapse.moving.push({face:f,group:Math.floor(angleOf(x,y)/span)%slabs});
    }
    for (let k=0;k<slabs;k++) for (const a of [k*span+.004,(k+1)*span-.004]) {
      const mesh=[];
      Poljud.section(mesh,cx,cy,a);
      for (const face of mesh) collapse.moving.push({face:{...face,owner:info.index},group:k,cap:true});
    }
    chunkNoise(collapse);
    // About a third of the pieces survive as slabs lying in the ruin.
    for (const m of collapse.moving) {
      m.keep=!m.cap && noise(Math.floor(m.face.vertices[0][0]*1.7),Math.floor(m.face.vertices[0][1]*1.7),m.group+303)<.34;
      m.bake=m.keep;
    }
    const mesh=collapse.ruin, bright={color:[236,238,232],texture:"fine",coastal:true};
    const cool={color:[164,176,176],texture:"fine",coastal:true}, plate={color:[214,210,196],texture:"stone",coastal:true};
    const seat={color:[226,230,228],texture:"fine",coastal:true};
    collapse.groups.forEach((G,k)=>{
      const from=mesh.length;
      const R={x0:G.x-1.7,x1:G.x+1.7,y0:G.y-1.7,y1:G.y+1.7};
      heap(mesh,R,.55+rnd()*.7,pal,rnd,{roofShare:G.covered?.3:.05});
      // Stubs of the outer wall, still standing at ragged heights.
      for (let i=0;i<3;i++) {
        const a=(k+(i+.5)/3)*span, p=ringAt(o,a,.985), q=ringAt(o,a+.01,.985);
        block(mesh,p.x,p.y,0,Math.hypot((rim.x+rim.y)/2*span/3,0)*.9,.3,.25+rnd()*rnd()*1.7,concrete,Math.atan2(q.y-p.y,q.x-p.x));
      }
      for (let i=0;i<(G.covered?3:1);i++) {
        const p=ringAt(o,(k+rnd())*span,.55+rnd()*.42);
        // Lengths of the white trusses from the roof, lying across the rubble.
        if (G.covered) block(mesh,p.x,p.y,.5+rnd()*.9,1.6+rnd()*2,.14,.12,rnd()<.6?bright:cool,rnd()*Math.PI,(rnd()-.5)*.7,rnd()-.5);
        block(mesh,p.x+rnd()-.5,p.y+rnd()-.5,.3+rnd()*.7,.9+rnd()*.9,.7+rnd()*.5,.1,rnd()<.5?plate:seat,rnd()*Math.PI,(rnd()-.5)*.8,(rnd()-.5)*.8);
      }
      for (let i=from;i<mesh.length;i++) mesh[i].t0=G.t0;
    });
    for (const f of mesh) f.owner=-2;
    collapse.cut=.3;
    collapse.rumble=true;
    collapse.first=first;
    collapse.length=collapse.duration=slabs/2*dominoStep+dominoFall+dominoCrumble;
    collapse.bricks=320;
    collapse.base={x0:o.x,y0:o.y,x1:o.x+o.w,y1:o.y+o.d};
    collapse.centre={x:collapse.groups[first].x,y:collapse.groups[first].y};
    collapse.tiles=[{x:o.x,y:o.y,w:o.w,d:o.d}];
    return collapse;
  }
  // A slab turns about the radial line at its leading edge, strikes the next
  // one, leans there a moment and breaks up.
  function poseDomino(collapse,G,m,t) {
    const tau=t*collapse.length-G.t0;
    if (tau<=0) return m.face.vertices;
    const [r0,r1,r2]=m.r;
    const p=Math.min(1,tau/dominoFall), after=Math.max(0,tau-dominoFall);
    const theta=G.lean*p*p*(.35+.65*p)-.09*Math.sin(Math.min(1,after/.34)*Math.PI)*(after<.34?1:0);
    const cs=Math.cos(theta), sn=Math.sin(theta);
    const late=tau-dominoFall-.3-r2*.45, q=smooth(0,.8,late);
    // Most of a slab turns to dust as it lands in the heap.
    if (!m.keep && late>.55+r2*.4) return null;
    const lift=r0*.2*p;
    return m.face.vertices.map(([x,y,z])=>{
      const dx=x-G.px, dy=y-G.py, s=dx*G.tx+dy*G.ty, n=dx*G.ux+dy*G.uy;
      const forward=s*cs+z*sn+q*(.5+r0*1.3)+lift*.5, high=Math.max(0,z*cs-s*sn);
      const out=n+r1*.2*p+r1*q*1.7;
      const h=high*(1-q*(.8+r2*.16))+(m.keep?q*(r2*.5):0);
      return [G.px+forward*G.tx+out*G.ux,G.py+forward*G.ty+out*G.uy,Math.max(.04,h)];
    });
  }
  // Tvrđava Gripe never comes down at once. Its walls are sections that breach
  // one at a time, on any side, the filled earth behind spilling out of the
  // hole. Whatever stands close behind slides down with the dirt, and one more
  // charge on what slid finishes it; a building hit directly takes two. The
  // fort is two halves, west and east of its centre: once `halfBreaches`
  // sections of one half are down, the rest of that half gives way, walls,
  // buildings and the earth fill slumping into one mound, and the other half
  // can be brought down the same way.
  // Charges it takes to breach a section of wall; what has slid takes one.
  const wallCharges=2, itemCharges=2, halfBreaches=3, slideReach=5, slideBy=1.5, slideDrop=1.35, ground=2.7;
  // Which half (0 west, 1 east) a point of the fort belongs to.
  const halfAt=(o,x)=>x<o.x+o.w/2 ? 0 : 1;
  function insideTrace(o,x,y,grow=0) {
    const T=EastSplit.gripeTrace, u=x-(o.x+o.w/2), n=y-(o.y+o.d/2);
    let c=false;
    for (let a=0,b=T.length-1;a<T.length;b=a++) {
      const [ua,na]=T[a], [ub,nb]=T[b];
      if ((na>n)!==(nb>n) && u<(ub-ua)*(n-na)/(nb-na)+ua) c=!c;
    }
    if (c || grow<=0) return c;
    return T.some((p,i)=>{
      const q=T[(i+1)%T.length], dx=q[0]-p[0], dy=q[1]-p[1];
      const t=clamp(((u-p[0])*dx+(n-p[1])*dy)/(dx*dx+dy*dy),0,1);
      return Math.hypot(u-p[0]-dx*t,n-p[1]-dy*t)<grow;
    });
  }
  // How deep a point lies inside the walls, in tiles (0 on or outside them).
  function traceDepth(o,x,y) {
    if (!insideTrace(o,x,y)) return 0;
    const T=EastSplit.gripeTrace, u=x-(o.x+o.w/2), n=y-(o.y+o.d/2);
    return Math.min(...T.map((p,i)=>{
      const q=T[(i+1)%T.length], dx=q[0]-p[0], dy=q[1]-p[1];
      const t=clamp(((u-p[0])*dx+(n-p[1])*dy)/(dx*dx+dy*dy),0,1);
      return Math.hypot(u-p[0]-dx*t,n-p[1]-dy*t);
    }));
  }
  // The slumped earth of a fallen half: low at the old wall line, highest in
  // the middle. Continuous, so neighbouring patches of the mound meet.
  const moundHeight=(o,x,y)=>.12+Math.min(1.25,traceDepth(o,x,y)*.42)+(noise(Math.floor(x*2),Math.floor(y*2),417)-.5)*.18;
  // What stands in the fort, as [west,north,east,south] from its centre.
  // The two barracks ranges each stand across two items; where one part goes,
  // the end of the other is closed with a broken cross wall (see planBreach).
  // [items, cut along x, centre north, depth, wall height] from the fort's
  // centre, matching the ranges in east-split.js.
  const barracks=[[["northWest","northEast"],0,-6,2.9,2.3],[["southWest","southEast"],-1.6,3.7,2.5,1.25]];
  const fortItems={northWest:[-6.1,-7.8,0,-4.3],northEast:[0,-7.8,6.2,-4.3],southWest:[-6.2,2.2,-1.6,5.3],
    southEast:[-1.6,2.2,3.1,5.3],church:[1.3,-2.5,4.2,1.1],bakar:[4.2,-2.7,7,5.2],boats:[-4.7,-1.5,-.1,1.3],
    gunWest:[1,8.7,2.9,11.4],gunEast:[2.9,8.7,4.9,11.4]};
  function bastionParts(o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, list=[], trace=EastSplit.gripeTrace;
    for (let i=0;i<trace.length;i++) {
      const p=trace[i], q=trace[(i+1)%trace.length], dx=q[0]-p[0], dy=q[1]-p[1];
      const count=Math.max(1,Math.round(Math.hypot(dx,dy)/3.2));
      for (let j=0;j<count;j++) {
        const ax=cx+p[0]+dx*j/count, ay=cy+p[1]+dy*j/count, len=Math.hypot(dx,dy)/count;
        const tx=dx/Math.hypot(dx,dy), ty=dy/Math.hypot(dx,dy);
        // The trace runs clockwise, so (-ty,tx) points into the fort.
        list.push({k:list.length,wall:true,ax,ay,tx,ty,ix:-ty,iy:tx,len,damage:0,fallen:false,hp:wallCharges,
          half:halfAt(o,ax+tx*len/2)});
      }
    }
    for (const [name,[w,n,e,s]] of Object.entries(fortItems))
      list.push({k:list.length,name,gun:name.startsWith("gun"),x0:cx+w,y0:cy+n,x1:cx+e,y1:cy+s,
        slid:null,damage:0,fallen:false,hp:name.startsWith("gun")?1:itemCharges,half:name.startsWith("gun")?null:halfAt(o,cx+(w+e)/2)});
    return list;
  }
  function segmentDistance(S,x,y) {
    const s=clamp((x-S.ax)*S.tx+(y-S.ay)*S.ty,0,S.len);
    return Math.hypot(x-S.ax-S.tx*s,y-S.ay-S.ty*s);
  }
  // Is a point of the courtyard in the ground that a breached section takes?
  const inNotch=(S,x,y,from=-.8,to=1.8)=>{
    const s=(x-S.ax)*S.tx+(y-S.ay)*S.ty, q=(x-S.ax)*S.ix+(y-S.ay)*S.iy;
    return s>=-.05 && s<=S.len+.05 && q>=from && q<=to;
  };
  // The rectangle an item occupies, where it stands or where it has slid to.
  const itemRect=P=>P.slid ? [P.x0+P.slid.dx,P.y0+P.slid.dy,P.x1+P.slid.dx,P.y1+P.slid.dy] : [P.x0,P.y0,P.x1,P.y1];
  const centreOf=P=>{ const [x0,y0,x1,y1]=itemRect(P); return [(x0+x1)/2,(y0+y1)/2]; };
  // The one thing a charge at x,y works on: the nearest standing wall section,
  // something that has already slid, a building it lands on or by, or a cannon.
  function bastionTarget(info,x,y,reach) {
    const list=info.bays.list;
    let best=null, near=Math.min(reach,2.6);
    const byWall=list.some(S=>S.wall && !S.fallen && segmentDistance(S,x,y)<1.2);
    for (const P of list) {
      if (P.fallen) continue;
      // Slid wreckage wins over a wall that is about as close; a building or a
      // cannon only takes a charge that lands on or right by it, clear of the wall.
      let d=P.wall ? segmentDistance(P,x,y) : rectDistance(x,y,...itemRect(P));
      if (P.slid) d-=.6;
      else if (P.gun) d=d>0 || byWall ? Infinity : -.1;
      else if (!P.wall) d=d>.6 || byWall ? Infinity : d-.2;
      if (d<near) { near=d; best=P; }
    }
    return best && {part:best,d:Math.max(0,near)};
  }
  // Walls still standing in a half, and those already down.
  function halfWalls(list,h) {
    let down=0, up=0;
    for (const P of list) if (P.wall && P.half===h) { if (P.fallen) down++; else up++; }
    return {down,up};
  }
  // How high the ground stands where something walks: on the mound of a
  // fallen half of Gripe, or up the earth spilled through a breach. The walking
  // grid itself is flat; figures are drawn at this height. 0 elsewhere.
  function groundHeight(area,x,y) {
    const s=stateOf(area);
    if (!s.ruined.size && !collapses.length && !s.fortBreached) return 0;
    for (const index of occupancyOf(s).get(Math.floor(y)*100003+Math.floor(x)) ?? []) {
      const info=infoOf(s,index);
      if (info.kind!=="bastion" || !info.bays) continue;
      const o=info.o;
      if (info.bays.halves[halfAt(o,x)].fallen && insideTrace(o,x,y,.3)) return Math.max(.07,moundHeight(o,x,y))+.08;
      let h=0;
      for (const S of info.bays.list) {
        if (!S.wall || !S.fallen || !inNotch(S,x,y,-1.6,1.8)) continue;
        // The spill runs from .07 at 1.5 outside the wall up to the fill 1.75 inside.
        const q=(x-S.ax)*S.ix+(y-S.ay)*S.iy;
        h=Math.max(h,.07+(ground-.22)*clamp((q+1.5)/3.25,0,1));
      }
      return h;
    }
    return 0;
  }
  // How high a thrown charge can fly over a point of the fort before it
  // strikes: the rampart and the courtyard, a building, a cannon, a breach.
  // Undefined away from the fort.
  function strikeTop(area,x,y) {
    const s=stateOf(area), occupancy=occupancyOf(s);
    for (const index of occupancy.get(Math.floor(y)*100003+Math.floor(x)) ?? []) {
      const info=infoOf(s,index);
      if (info.kind!=="bastion") continue;
      statsOf(s,info);
      const o=info.o, list=info.bays.list;
      for (const P of list) {
        if (P.wall || P.fallen) continue;
        const [x0,y0,x1,y1]=itemRect(P);
        if (x>=x0 && x<x1 && y>=y0 && y<y1) return P.gun ? 1.6 : P.slid ? 5.6-P.slid.drop : 5.6;
      }
      if (!insideTrace(o,x,y,.3)) return 1.6;
      if (info.bays.halves[halfAt(o,x)].fallen) return moundHeight(o,x,y)+.3;
      if (list.some(S=>S.wall && S.fallen && inNotch(S,x,y))) return 1.4;
      return 3.1;
    }
    return undefined;
  }
  // A point of an item, p of the way through its slide: it moves towards the
  // breach, sinks and leans that way.
  function slidPoint(slide,[x,y,z],p) {
    const along=(x-slide.cx)*slide.ux+(y-slide.cy)*slide.uy, h=z-ground, a=slide.tilt*p;
    const cs=Math.cos(a), sn=Math.sin(a), a2=along*cs+h*sn;
    return [x+slide.ux*(a2-along)+slide.dx*p,y+slide.uy*(a2-along)+slide.dy*p,
      Math.max(.05,ground+h*cs-along*sn-slide.drop*p)];
  }
  // A large face cut into pieces, so that a hole can be torn in it.
  function shards(f,out=[]) {
    const v=f.vertices, far=(a,b)=>Math.hypot(v[a][0]-v[b][0],v[a][1]-v[b][1],v[a][2]-v[b][2]);
    const along=Math.max(far(0,1),far(3,2)), across=Math.max(far(1,2),far(0,3));
    if (Math.max(along,across)<=1) { out.push(f); return out; }
    const mid=(a,b)=>v[a].map((n,i)=>(n+v[b][i])/2);
    const halves=along>=across ? [[v[0],mid(0,1),mid(3,2),v[3]],[mid(0,1),v[1],v[2],mid(3,2)]]
      : [[v[0],v[1],mid(1,2),mid(0,3)],[mid(0,3),mid(1,2),v[2],v[3]]];
    for (const vertices of halves) shards({...f,vertices},out);
    return out;
  }
  // A strip of broken earth from the edge a (high) to the edge b (low), in
  // lumpy facets of two browns, with stones lying on it.
  function dirtSlope(mesh,a0,a1,b0,b1,rnd,stones) {
    const soils=[[126,94,62],[104,78,52],[146,114,78]].map(color=>({color,texture:"earth",coastal:true}));
    const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t), N=4, grid=[];
    for (let j=0;j<=N;j++) {
      const row=[];
      for (let i=0;i<=N;i++) {
        const v=mix(mix(a0,a1,i/N),mix(b0,b1,i/N),j/N);
        if (j>0 && j<N && i>0 && i<N) v[2]=Math.max(.05,v[2]+(rnd()-.5)*.55);
        row.push(v);
      }
      grid.push(row);
    }
    for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
      const q=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]], m=soils[Math.floor(rnd()*3)];
      surface(mesh,q,m); surface(mesh,[...q].reverse(),m);
    }
    for (let i=0;i<stones.count;i++) {
      const t=rnd(), s=rnd(), v=mix(mix(a0,a1,s),mix(b0,b1,s),t);
      block(mesh,v[0],v[1],v[2]-.05,.18+rnd()*.45,.15+rnd()*.35,.1+rnd()*.25,
        rnd()<.55?soils[Math.floor(rnd()*3)]:stones.materials[Math.floor(rnd()*stones.materials.length)],rnd()*Math.PI,rnd()-.5,rnd()-.5);
    }
  }
  function planBreach(collapse,s,info,st,faces,falling,rnd) {
    const o=info.o, list=info.bays.list, cx=o.x+o.w/2, cy=o.y+o.d/2;
    const stone=color=>({color,texture:"stone",coastal:true});
    const rocks=[stone([122,118,106]),stone([96,94,86]),stone([146,141,126])];
    collapse.palette={...st.palette,wall:rocks,roof:[{color:[178,98,72],texture:"pantile",coastal:true},stone([188,181,162])]};
    // Which walls go now, which items are finished off, which start to slide.
    const walls=[], wrecked=[], sliding=[];
    for (const k of falling) {
      const P=list[k];
      P.fallen=true;
      (P.wall?walls:wrecked).push(P);
    }
    s.fortBreached=true;
    // A half whose walls are all down now gives way. Earlier dirt, heaps and
    // slid wreckage there were tagged with the half and go with it (torn).
    const halves=info.bays.halves, giving=[false,false];
    for (const h of [0,1]) if (!halves[h].fallen && halfWalls(list,h).up===0) { halves[h].fallen=true; giving[h]=true; }
    const halfOf=(x,y)=>halves[halfAt(o,x)];
    const fallenHalf=(x,y)=>halfOf(x,y).fallen;
    // Where the falling pieces of a building come to rest.
    const floorOf=P=>P.gun ? .08 : halves[P.half].fallen ? moundHeight(o,...centreOf(P)) : P.slid ? ground-P.slid.drop : ground;
    for (const S of walls) {
      if (giving[S.half]) continue;
      const mx=S.ax+S.tx*S.len/2, my=S.ay+S.ty*S.len/2;
      for (const P of list) {
        if (P.wall || P.gun || P.fallen || P.slid) continue;
        const d=rectDistance(mx,my,P.x0,P.y0,P.x1,P.y1);
        if (d>slideReach) continue;
        const px=(P.x0+P.x1)/2, py=(P.y0+P.y1)/2, l=Math.hypot(mx-px,my-py)||1;
        const ux=(mx-px)/l, uy=(my-py)/l, far=slideBy*(1-d/slideReach*.45);
        const half=Math.abs(ux)*(P.x1-P.x0)/2+Math.abs(uy)*(P.y1-P.y0)/2;
        P.slid={cx:px,cy:py,ux,uy,dx:ux*far,dy:uy*far,drop:slideDrop*(1-d/slideReach*.4),tilt:Math.min(.3,.65/half)};
        // What slid takes one more charge.
        P.hp=P.damage+1;
        sliding.push(P);
      }
    }
    const items=list.filter(P=>!P.wall);
    const itemOf=(x,y,z,top)=>items.find(P=>x>=P.x0 && x<P.x1 && y>=P.y0 && y<P.y1 &&
      (P.gun ? top<1.9 : z>ground+.02));
    const isGround=(low,top)=>low>=2.55 && top<=2.72;
    const wallOf=(x,y)=>{
      let best=null, near=1.7;
      for (const S of list) {
        if (!S.wall) break;
        const d=segmentDistance(S,x,y);
        if (d<near) { near=d; best=S; }
      }
      return best;
    };
    // The courtyard ground an item rested on goes down with it.
    const under=(P,x,y)=>{
      if (!P.slid || P.gun) return false;
      const [x0,y0,x1,y1]=itemRect(P);
      return x>=Math.min(x0,P.x0) && x<Math.max(x1,P.x1) && y>=Math.min(y0,P.y0) && y<Math.max(y1,P.y1);
    };
    const groups=new Map();
    const groupFor=(key,make)=>{
      let index=groups.get(key);
      if (index===undefined) groups.set(key,index=collapse.groups.push({type:"breach",cut:0,H:st.H,span:0,dir:collapse.dir,...make})-1);
      return index;
    };
    // Every face is rebuilt from the original, so earlier holes stay open.
    for (const f of faces) {
      const parts=shards(f), kept=[];
      let touched=false;
      for (const face of parts) {
        const [x,y,z]=centroid(face.vertices);
        let low=Infinity, top=-Infinity;
        for (const v of face.vertices) { low=Math.min(low,v[2]); top=Math.max(top,v[2]); }
        const floor=isGround(low,top), item=floor?null:itemOf(x,y,z,top);
        let owner=item, gone, loose=false;
        if (item) gone=item.fallen || Boolean(item.slid);
        else if (floor) {
          // The courtyard under a standing building keeps to that building's half.
          const on=items.find(P=>!P.gun && x>=P.x0 && x<P.x1 && y>=P.y0 && y<P.y1);
          owner=list.find(S=>S.wall && S.fallen && inNotch(S,x,y));
          gone=Boolean(owner) || items.some(P=>under(P,x,y)) || (on ? halves[on.half].fallen : fallenHalf(x,y));
        } else {
          owner=wallOf(x,y);
          gone=Boolean(owner?.fallen) && z>.08;
          // Anything else on the fill (trees, the bellcote's neighbours) goes with its half.
          if (!owner && z>ground-.2 && fallenHalf(x,y) && insideTrace(o,x,y)) { gone=true; loose=true; }
        }
        if (!gone) { kept.push(face); continue; }
        touched=true;
        if (item && sliding.includes(item)) {
          collapse.moving.push({face,group:groupFor("slide"+item.k,{mode:"slide",slide:item.slid}),keep:true,bake:true,tag:item});
        } else if (item && wrecked.includes(item)) {
          const from=item.slid ? {...face,vertices:face.vertices.map(v=>slidPoint(item.slid,v,1))} : face;
          const [px,py]=itemRect(item);
          collapse.moving.push({face:from,group:groupFor("wreck"+item.k,{mode:"fall",
            x:px+(item.x1-item.x0)/2,y:py+(item.y1-item.y0)/2,ox:0,oy:0,floor:floorOf(item)})});
        } else if (!item && owner && walls.includes(owner)) {
          collapse.moving.push({face,group:groupFor("wall"+owner.k,{mode:"fall",
            x:owner.ax+owner.tx*owner.len/2,y:owner.ay+owner.ty*owner.len/2,ox:-owner.ix,oy:-owner.iy})});
        } else if (loose && giving[halfAt(o,x)]) {
          collapse.moving.push({face,group:groupFor("loose"+halfAt(o,x),{mode:"fall",x,y,ox:0,oy:0,floor:moundHeight(o,x,y)})});
        }
      }
      if (touched) { collapse.hide.add(f.index); collapse.keep.set(f.index,kept); }
    }
    chunkNoise(collapse);
    for (const m of collapse.moving) {
      m.c=centroid(m.face.vertices);
      if (collapse.groups[m.group].mode==="fall") {
        m.keep=noise(Math.floor(m.c[0]*2.3),Math.floor(m.c[1]*2.3),Math.floor(m.c[2]*3)+91)<.22;
        m.bake=m.keep;
      }
    }
    const mesh=collapse.ruin, stones={count:22,materials:rocks};
    // Everything built below is tagged with the half it lies in, so that it
    // is cleared when that half gives way later (game.js drops torn extras).
    const tagHalf=(from,h)=>{ for (let i=from;i<mesh.length;i++) if (!mesh[i].torn && !halves[h].fallen) mesh[i].torn=halves[h]; };
    for (const S of walls) {
      const at=(s,q,z)=>[S.ax+S.tx*s+S.ix*q,S.ay+S.ty*s+S.iy*q,z];
      const start=mesh.length;
      // The earth that was behind the wall slumps out over its foot. Where the
      // whole half goes, the mound below takes its place.
      if (!giving[S.half])
        dirtSlope(mesh,at(0,1.75,ground-.15),at(S.len,1.75,ground-.15),at(-.35,-1.5,.07),at(S.len+.35,-1.5,.07),rnd,stones);
      // The spill pours out of the hole rather than growing out of the grass.
      for (let i=start;i<mesh.length;i++) mesh[i].spill={ax:S.ax,ay:S.ay,ix:S.ix,iy:S.iy,d0:.05+rnd()*.12};
      // Torn ends of the standing neighbours, gone again if they fall too.
      for (const [end,sx] of [[0,0],[S.len,S.len]]) {
        const next=list.find(P=>P.wall && P!==S && !P.fallen && segmentDistance(P,...at(sx,0,0).slice(0,2))<.1);
        if (!next) continue;
        const from=mesh.length, q=[at(end,-.35,.05),at(end,1.75,.05),at(end,1.75,ground),at(end,.1,ground)];
        const earthy={color:[112,86,58],texture:"earth",coastal:true};
        surface(mesh,q,earthy); surface(mesh,[...q].reverse(),earthy);
        for (let i=0;i<7;i++) { const p=at(end,rnd()*.6-.2,.2+i*.34); block(mesh,p[0],p[1],p[2],.42,.4,.28,rocks[i%3],Math.atan2(S.ty,S.tx)); }
        for (let i=from;i<mesh.length;i++) mesh[i].torn=next;
      }
      for (let i=0;i<10;i++) {
        const p=at(rnd()*S.len,-.5-rnd()*1.8,.04);
        block(mesh,p[0],p[1],p[2],.2+rnd()*.5,.15+rnd()*.4,.12+rnd()*.3,rocks[Math.floor(rnd()*3)],rnd()*Math.PI,rnd()-.5,rnd()-.5);
      }
      tagHalf(start,S.half);
      for (let y=o.y;y<o.y+o.d;y++) for (let x=o.x;x<o.x+o.w;x++)
        if (inNotch(S,x+.5,y+.5)) collapse.tiles.push({x,y,w:1,d:1});
    }
    // A half giving way: its earth fill slumps into one lumpy mound over the
    // old trace, in 2 × 2 patches that share their edge heights, and all of
    // it becomes rubble to walk on.
    for (const h of [0,1]) {
      if (!giving[h]) continue;
      const cx=o.x+o.w/2, x0=h ? cx : o.x-1, x1=h ? o.x+o.w+1 : cx;
      const height=(x,y)=>insideTrace(o,x,y) ? moundHeight(o,x,y) : .07;
      for (let y=o.y-1;y<o.y+o.d+1;y+=2) for (let x=x0;x<x1;x+=2) {
        const xe=Math.min(x1,x+2), ye=y+2;
        if (!insideTrace(o,(x+xe)/2,(y+ye)/2,1)) continue;
        const from=mesh.length;
        dirtSlope(mesh,[x,y,height(x,y)],[xe,y,height(xe,y)],[x,ye,height(x,ye)],[xe,ye,height(xe,ye)],rnd,{count:5,materials:rocks});
        // Each patch of the fill sinks from the rampart's height to the mound,
        // the edges by the walls first and the middle last.
        const d0=.08+Math.min(.3,traceDepth(o,(x+xe)/2,(y+ye)/2)*.05)+rnd()*.06;
        for (let i=from;i<mesh.length;i++) mesh[i].slump={o,d0};
      }
      for (let y=o.y;y<o.y+o.d;y++) for (let x=o.x;x<o.x+o.w;x++)
        if (halfAt(o,x+.5)===h && insideTrace(o,x+.5,y+.5,.3)) collapse.tiles.push({x,y,w:1,d:1});
    }
    // Under each thing that slid: the slope it came down on.
    for (const P of sliding) {
      const start=mesh.length;
      const {ux,uy}=P.slid, east=Math.abs(ux)>Math.abs(uy), [a,b,c,d]=itemRect(P);
      const x0=Math.min(a,P.x0), y0=Math.min(b,P.y0), x1=Math.max(c,P.x1), y1=Math.max(d,P.y1);
      const hi=ground-.2, lo=ground-P.slid.drop-.45;
      if (east) {
        const high=ux>0?x0:x1, low=ux>0?x1:x0;
        dirtSlope(mesh,[high,y0,hi],[high,y1,hi],[low,y0,lo],[low,y1,lo],rnd,{count:12,materials:rocks});
      } else {
        const high=uy>0?y0:y1, low=uy>0?y1:y0;
        dirtSlope(mesh,[x0,high,hi],[x1,high,hi],[x0,low,lo],[x1,low,lo],rnd,{count:12,materials:rocks});
      }
      tagHalf(start,P.half);
    }
    // What is left of a finished building or boat.
    const timber={color:[84,62,46],texture:"fine",coastal:true}, white={color:[214,214,206],texture:"stucco",coastal:true};
    for (const P of wrecked) {
      const [x0,y0,x1,y1]=itemRect(P), R={x0,y0,x1,y1};
      const built=!P.gun && P.name!=="bakar" && P.name!=="boats", from=mesh.length;
      const pal={...collapse.palette,wall:P.name==="bakar"?[white,timber,white]:P.gun||P.name==="boats"?[timber,timber,timber]:rocks};
      heap(mesh,R,P.gun?.35:1.1,pal,rnd,{roofShare:built?.5:0});
      for (let i=0;i<(P.gun?3:9);i++) block(mesh,x0+rnd()*(x1-x0),y0+rnd()*(y1-y0),.4+rnd()*.7,.8+rnd()*1.4,.12,.12,
        P.name==="bakar"&&i%2?white:timber,rnd()*Math.PI,(rnd()-.5)*.9,rnd()-.5);
      // The remains lie where it stood: on the slope it slid down, the
      // courtyard, or the mound of a fallen half.
      const lift=P.gun ? 0 : floorOf(P)-(halves[P.half].fallen || P.slid ? .35 : .1);
      // The heap builds up from what it rests on, not from under the fort.
      for (let i=from;i<mesh.length;i++) mesh[i]={...mesh[i],base:lift+.04,vertices:mesh[i].vertices.map(([x,y,z])=>[x,y,z+lift])};
      if (!P.gun) tagHalf(from,P.half);
    }
    // The end left open where half of a barracks fell or slid: a rough cross
    // wall and gable, there at once, gone again if the rest falls (torn).
    const rough=[stone([170,162,144]),stone([150,143,127]),stone([186,178,158])];
    for (const [names,cut,n,depth,h] of barracks) {
      const [A,B]=names.map(name=>list.find(P=>P.name===name));
      const gone=P=>P.fallen || P.slid;
      const keep=gone(A) && !gone(B) ? B : gone(B) && !gone(A) ? A : null;
      if (!keep || keep.capped) continue;
      keep.capped=true;
      const from=mesh.length, x=cx+cut+(keep===A ? -.03 : .03), y=cy+n, z0=ground-.02, top=z0+h;
      const half=depth/2;
      const wall=[[x,y-half,z0],[x,y+half,z0],[x,y+half,top],[x,y-half,top]];
      const gable=[[x,y-half-.17,top],[x,y+half+.17,top],[x,y,top+.85],[x,y,top+.85]];
      for (const q of [wall,gable]) { surface(mesh,q,rough[0]); surface(mesh,[...q].reverse(),rough[0]); }
      // Torn stonework and the broken ends of the floors along the cut.
      const away=keep===A ? -1 : 1;
      for (let i=0;i<14;i++) {
        const along=(rnd()-.5)*depth, up=rnd()*(h+.5);
        block(mesh,x+away*.05,y+along,z0+up,.12+rnd()*.14,.2+rnd()*.3,.12+rnd()*.2,rough[i%3],0,rnd()-.5,rnd()-.5);
      }
      for (let f=1;f<=Math.round((h-.2)/1.05);f++) block(mesh,x+away*.08,y,z0+f*1.05,.16,depth*.92,.1,rough[1]);
      for (let i=from;i<mesh.length;i++) { mesh[i].torn=keep; mesh[i].still=true; }
    }
    for (const f of mesh) f.owner=-2;
    const first=walls[0] ?? wrecked[0];
    const mid=first.wall ? {x:first.ax+first.tx*first.len/2,y:first.ay+first.ty*first.len/2}
      : (([x0,y0,x1,y1])=>({x:(x0+x1)/2,y:(y0+y1)/2}))(itemRect(first));
    collapse.centre=mid;
    collapse.base={x0:mid.x-1.7,x1:mid.x+1.7,y0:mid.y-1.7,y1:mid.y+1.7};
    collapse.spills=walls;
    collapse.bays=falling.slice();
    collapse.rumble=true;
    collapse.H=3;
    collapse.cut=.3;
    collapse.duration=giving.some(Boolean)?3.2:sliding.length?2.6:1.9;
    collapse.bricks=90;
    return collapse;
  }
  function poseBreach(collapse,G,m,t) {
    if (G.mode==="slide") {
      // It holds a moment while the wall goes, then slides and settles.
      const p=smooth(.22,.9,t), jolt=Math.sin(Math.PI*smooth(.85,1,t))*.06;
      return m.face.vertices.map(v=>{ const q=slidPoint(G.slide,v,p); q[2]=Math.max(.05,q[2]+jolt); return q; });
    }
    const time=t*collapse.duration, [r0,r1,r2]=m.r, [x0,y0,z0]=m.c, floor=G.floor ?? .08;
    const g=9.8, up=.4+r2*2.6, land=(up+Math.sqrt(up*up+2*g*Math.max(0,z0-floor-.02)))/g;
    const air=Math.min(time,land), rest=Math.max(0,time-land);
    if (!m.keep && rest>.15+r2*.4) return null;
    const out=.7+r2*1.4;
    const px=x0+(G.ox*out+r0*1.4)*air, py=y0+(G.oy*out+r1*1.4)*air, pz=Math.max(floor,z0+up*air-g/2*air*air);
    const spin=(r0+r1)*7*air, cs=Math.cos(spin), sn=Math.sin(spin), flat=smooth(land*.7,land,time);
    return m.face.vertices.map(([x,y,z])=>{
      const dx=x-x0, dz=z-z0;
      return [px+dx*cs+dz*sn,py+y-y0,Math.max(floor-.04,pz+(dz*cs-dx*sn)*(1-flat*.8))];
    });
  }
  // How far a piece of ruin has risen: with its own slab where the collapse
  // travels, otherwise with the whole building.
  // Where a piece of ruin is drawn at progress t of its collapse, or null while
  // it is not drawn yet. Most ruin rises from the ground it rests on; Gripe's
  // earth moves as earth does: a breach pours its spill out from behind the
  // wall foot, and a fallen half's fill sinks from the rampart into its mound.
  function ruinShape(collapse,f,t) {
    if (f.still) return f.vertices;
    if (f.slump) {
      const p=smooth(f.slump.d0,f.slump.d0+.62,t);
      return f.vertices.map(([x,y,z])=>{
        const top=insideTrace(f.slump.o,x,y) ? ground-.12 : z;
        return [x,y,top+(z-top)*p];
      });
    }
    if (f.spill) {
      const S=f.spill, p=smooth(S.d0,S.d0+.7,t);
      if (p<=0) return null;
      return f.vertices.map(([x,y,z])=>{
        // Outside the wall (q<0) the earth starts at the foot, high, and runs out.
        const q=(x-S.ax)*S.ix+(y-S.ay)*S.iy, out=Math.min(0,q);
        const sx=x-S.ix*out, sy=y-S.iy*out, sz=q<0 ? Math.max(z,ground*.75) : Math.max(z,ground-.15);
        return [sx+(x-sx)*p,sy+(y-sy)*p,sz+(z-sz)*p];
      });
    }
    const rise=riseOf(collapse,f,t), base=f.base ?? .04;
    return rise>.02 ? f.vertices.map(([x,y,z])=>[x,y,base+(z-base)*rise]) : null;
  }
  const riseOf=(collapse,f,t)=>collapse.kind==="sink" ? (f.debris ? smooth(.8,.9,t) : 0) :
    f.t0===undefined ? ruinRise(t) : smooth(f.t0+dominoFall*.8,f.t0+dominoFall+1.2,t*collapse.length);
  function beginDomino(collapse) {
    const {delay,area}=collapse, random=Math.random, seed=()=>Math.floor(random()*65536);
    const solid=collapse.palette.wall.slice(0,4);
    for (const [k,G] of collapse.groups.entries()) {
      // Where the leading edge comes down.
      const hit=delay+G.t0+dominoFall*.9, lx=G.x+G.tx*2.6, ly=G.y+G.ty*2.6;
      for (let i=0;i<26;i++) {
        const along=(random()-.5)*6, x=lx+G.ux*along, y=ly+G.uy*along;
        spawn({kind:"dust",area,x,y,z:.2+random()*.8,vx:G.tx*(1+random()*2.4)+(random()-.5)*1.6,vy:G.ty*(1+random()*2.4)+(random()-.5)*1.6,
          vz:.2+random()*1.1,age:0,delay:hit+random()*.12,life:1.3+random()*1.3,drag:1.5,grav:-.05,seed:i+k,tint:[206,201,188]});
      }
      for (let i=0;i<8;i++) {
        const m=dusty(solid[Math.floor(random()*solid.length)],.2), along=(random()-.5)*5;
        spawn({kind:"brick",area,owner:collapse,x:lx+G.ux*along,y:ly+G.uy*along,z:.8+random()*2.4,
          vx:G.tx*(1+random()*3)+G.ux*(random()-.5)*2.5,vy:G.ty*(1+random()*3)+G.uy*(random()-.5)*2.5,vz:1+random()*4,
          age:0,delay:hit+random()*.1,life:99,drag:.2,grav:9.8,bounce:.3,material:m,glyph:brickGlyph(m),seed:i+k*31});
      }
      // Sparks off the steel where slab strikes slab, and the lamps bursting.
      for (let i=0;i<10;i++) {
        const z=G.covered?4+random()*2.5:1.4+random();
        spawn({kind:"ember",area,x:lx,y:ly,z,vx:G.tx*(random()*3)+(random()-.5)*4,vy:G.ty*(random()*3)+(random()-.5)*4,vz:random()*4,
          age:0,delay:hit-.12,life:.7+random()*.7,drag:.6,grav:9.8,bounce:.3,seed:i});
        if (G.covered && i<6) spawn({kind:"chip",area,x:G.x,y:G.y,z:5+random()*2,vx:(random()-.5)*3,vy:(random()-.5)*3,vz:random()*2,
          age:0,delay:delay+G.t0+.15+random()*.3,life:2.4,drag:.35,grav:9.8,bounce:.3,seed:i,tint:i%2?[240,246,255]:[255,226,150]});
      }
      if (k%2===0) clouds.push({area,x:lx,y:ly,z:.5,vx:G.tx*.8+G.ux*.5,vy:G.ty*.8+G.uy*.5,r0:.5,r1:1.7+random()*1.1,rise:.9+random(),
        age:0,delay:hit+.05,life:3+random()*1.6,seed:seed(),tint:[196,190,178]});
    }
    // The first slab goes with a flash.
    const G=collapse.groups[collapse.first];
    for (let i=0;i<90;i++) {
      const a=random()*Math.PI*2, sp=1.5+random()*5;
      spawn({kind:"fire",area,x:G.x+(random()-.5)*3,y:G.y+(random()-.5)*3,z:.5+random()*3,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:(random()-.2)*3,
        age:0,delay:delay+random()*.25,life:.4+random()*.5,drag:3,grav:-1,seed:i});
    }
    return collapse;
  }

  // Dust off the breach, stones thrown clear and the earth pouring out of it.
  function beginBreach(collapse) {
    const {delay,area,base:R,centre}=collapse, random=Math.random, seed=()=>Math.floor(random()*65536);
    const soil={color:[118,88,58],texture:"earth",coastal:true};
    for (let i=0;i<30;i++) {
      const a=random()*Math.PI*2, v=1+random()*4;
      spawn({kind:"fire",area,x:centre.x,y:centre.y,z:.6+random(),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:random()*3,
        age:0,delay:delay+random()*.1,life:.35+random()*.4,drag:3,grav:-1,seed:i});
    }
    for (let i=0;i<110;i++) spawn({kind:"dust",area,x:R.x0+random()*(R.x1-R.x0),y:R.y0+random()*(R.y1-R.y0),z:.2+random()*2.4,
      vx:(random()-.5)*2.4,vy:(random()-.5)*2.4,vz:.2+random(),age:0,delay:delay+random()*.7,life:1.3+random()*1.6,drag:1.4,grav:-.04,
      seed:i,tint:i%2?[150,118,84]:[172,166,152]});
    // Clods keep tumbling out for a second after the stones have gone.
    for (const S of collapse.spills) for (let i=0;i<46;i++) {
      const s=random()*S.len, q=.3+random()*1.1, out=.4+random()*1.8, rock=i%4===0;
      const m=rock?collapse.palette.wall[i%3]:soil;
      spawn({kind:"brick",area,owner:collapse,x:S.ax+S.tx*s+S.ix*q,y:S.ay+S.ty*s+S.iy*q,z:1.2+random()*1.6,
        vx:-S.ix*out+(random()-.5),vy:-S.iy*out+(random()-.5),vz:random()*2.2,
        age:0,delay:delay+random()*1.1,life:99,drag:.3,grav:9.8,bounce:.25,material:m,glyph:rock?brickGlyph(m):".",seed:i+S.k*53});
    }
    for (let i=0;i<4;i++) clouds.push({area,x:centre.x+(random()-.5)*2,y:centre.y+(random()-.5)*2,z:.4,vx:(random()-.5)*.8,vy:(random()-.5)*.8,
      r0:.4,r1:1.1+random()*.8,rise:.6+random()*.6,age:0,delay:delay+i*.18,life:2.6+random()*1.5,seed:seed(),tint:[160,138,108]});
    return collapse;
  }

  // ------------------------------------------------------------- animation
  // Vertex positions of the falling pieces at progress t (0..1). A piece is
  // null while it is not drawn: shattered at a break in a toppled tower, or
  // gone into a building that stopped the fall.
  // ------------------------------------------------------------- sinking
  // A moored hull goes down as one rigid body: it rolls towards the side the
  // blast came from, settles by the damaged end, dives as the water reaches
  // the upper decks and comes to rest on the harbour floor with its funnel
  // and mast tips above the water (small boats go right under). Faces are
  // moved by `sinkMove` and cut at the waterline by `posed`, so nothing is
  // drawn under the sea. Keys: [t, roll, pitch, share of the final depth].
  const sinkKeys=[[0,0,0,0],[.07,-.035,0,0],[.16,.05,.01,.08],[.45,.15,.035,.26],[.72,.30,.15,.58],[.88,.42,.1,.93],[1,.44,.015,1]];
  function sinkFrame(G,t) {
    let k=1;
    while (k<sinkKeys.length-1 && sinkKeys[k][0]<t) k++;
    const a=sinkKeys[k-1], b=sinkKeys[k], f=smooth(a[0],b[0],clamp(t,a[0],b[0]));
    const time=t*G.duration;
    // The blast jolts her, then she rocks a little as she goes.
    const jolt=G.calm?0:.045*Math.sin(time*9)*Math.exp(-time*2.2)+.012*Math.sin(time*1.7)*(1-t);
    const roll=(a[1]+(b[1]-a[1])*f)*G.rollScale+jolt, pitch=(a[2]+(b[2]-a[2])*f)*G.pitchScale;
    return {cr:Math.cos(roll),sr:Math.sin(roll),cp:Math.cos(pitch),sp:Math.sin(pitch),drop:(a[3]+(b[3]-a[3])*f)*G.depth};
  }
  function sinkMove(G,F,x,y,z) {
    const dx=x-G.cx, dy=y-G.cy;
    const u=(dx*G.along.x+dy*G.along.y)*G.end, v=(dx*G.across.x+dy*G.across.y)*G.side;
    const u1=u*F.cp+z*F.sp, w1=-u*F.sp+z*F.cp;
    const v2=v*F.cr+w1*F.sr, w2=-v*F.sr+w1*F.cr;
    const U=u1*G.end, V=v2*G.side;
    return [G.cx+U*G.along.x+V*G.across.x,G.cy+U*G.along.y+V*G.across.y,w2-F.drop];
  }
  // Where a point of the hull is at time t of the collapse (deck fires ride
  // the ship down).
  function sinkPoint(collapse,[x,y,z],t) {
    const G=collapse.groups[0];
    return sinkMove(G,sinkFrame(G,t),x,y,z);
  }
  // The part of a moved face above the water, as quads (a pentagon becomes
  // a quad and a triangle), with the matching points of the original face so
  // shading stays put. Returns [[original,moved],...].
  const lerp3=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  function aboveWater(vs,moved,level=0) {
    const o=[], m=[];
    for (let i=0;i<4;i++) {
      const j=(i+1)%4, a=moved[i], b=moved[j], ain=a[2]>=level, bin=b[2]>=level;
      if (ain) { o.push(vs[i]); m.push(a); }
      if (ain!==bin) { const k=(level-a[2])/(b[2]-a[2]); o.push(lerp3(vs[i],vs[j],k)); m.push(lerp3(a,b,k)); }
    }
    const out=[];
    for (let i=1;i+1<m.length;i+=2) {
      const c=Math.min(i+2,m.length-1);
      out.push([[o[0],o[i],o[i+1],o[c]],[m[0],m[i],m[i+1],m[c]]]);
    }
    return out;
  }
  function planSink(collapse,info,st,faces,rnd) {
    const o=info.o, long=o.w>=o.d;
    const along=long?{x:1,y:0}:{x:0,y:1}, across=long?{x:0,y:1}:{x:-1,y:0};
    const cx=o.x+o.w/2, cy=o.y+o.d/2, half=Math.max(o.w,o.d)/2, beam=Math.min(o.w,o.d)/2;
    const from=collapse.from ?? {x:cx+across.x*beam*2,y:cy+across.y*beam*2};
    const lateral=(from.x-cx)*across.x+(from.y-cy)*across.y, end=(from.x-cx)*along.x+(from.y-cy)*along.y;
    const big=half>=6, boat=half<2.2;
    const G={type:"sink",cx,cy,along,across,half,beam,big,H:st.H,calm,
      side:lateral>=0?1:-1,end:Math.abs(end)>half*.1?Math.sign(end):(rnd()<.5?-1:1),
      rollScale:big?1:boat?2.3:1.6,pitchScale:big?1:1.5,depth:0,duration:big?9.5:boat?3.2:5.5};
    collapse.groups.push(G);
    for (const f of faces) { collapse.hide.add(f.index); collapse.moving.push({face:f,group:0}); }
    // How deep she settles: a big ship rests with its highest point (a funnel
    // or the mast) about three quarters of a tile out of the water.
    const end1=sinkFrame(G,1);
    let top=0;
    for (const f of faces) for (const [x,y,z] of f.vertices) top=Math.max(top,sinkMove(G,end1,x,y,z)[2]);
    G.depth=big?Math.max(1,top-.45):top+.2;
    const final=sinkFrame(G,1), mesh=collapse.ruin;
    // The stub that stays above the water, exactly as the last frame shows it.
    const stub=[];
    for (const f of faces) {
      const moved=f.vertices.map(([x,y,z])=>sinkMove(G,final,x,y,z));
      if (moved.every(v=>v[2]<.02)) continue;
      for (const [,m] of aboveWater(f.vertices,moved,.02)) stub.push(rested(f,m));
    }
    mesh.push(...stub);
    // Debris and lifebelts float where she went down.
    const pal=st.palette, solid=[...pal.wall.slice(0,3),...pal.roof.slice(0,1)];
    const lifebelt={color:[226,108,62],texture:"fine",coastal:true};
    const count=big?22:boat?4:9;
    for (let k=0;k<count;k++) {
      const a=rnd()*Math.PI*2, r=Math.sqrt(rnd());
      const u=Math.cos(a)*(half+.8)*r, n=Math.sin(a)*(beam+1)*r;
      const x=cx+u*along.x+n*across.x, y=cy+u*along.y+n*across.y;
      const m=k%7===3?lifebelt:dusty(pick(solid,rnd()),.15);
      const piece=[];
      block(piece,x,y,0,.18+rnd()*.34,.1+rnd()*.14,.04+rnd()*.03,m,rnd()*Math.PI);
      for (const f of piece) f.debris=true;
      mesh.push(...piece);
    }
    collapse.stubTiles=[];
    for (const f of stub) {
      let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,high=0;
      for (const [x,y,z] of f.vertices) { x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y); high=Math.max(high,z); }
      if (high<.25) continue;
      for (let j=Math.floor(y0);j<=Math.floor(y1);j++) for (let i=Math.floor(x0);i<=Math.floor(x1);i++)
        if (!collapse.stubTiles.some(([p,q])=>p===i && q===j)) collapse.stubTiles.push([i,j]);
    }
    collapse.duration=G.duration;
    collapse.bricks=0;
    collapse.cut=0;
    collapse.tiles=[];
    return collapse;
  }
  // The faces to draw this frame and where: for a sinking hull only what is
  // above the water.
  function posed(collapse,t) {
    const F=collapse.frame, positions=pose(collapse,t);
    const faces=collapse.moving.map(m=>F ? m.shown ??= worldFace(m.face,F) : m.face);
    if (collapse.kind!=="sink") return {faces,positions};
    const outFaces=[], outPositions=[];
    for (let k=0;k<faces.length;k++) {
      const moved=positions[k];
      if (!moved) continue;
      let low=Infinity, high=-Infinity;
      for (const v of moved) { low=Math.min(low,v[2]); high=Math.max(high,v[2]); }
      if (high<0) continue;
      if (low>=0) { outFaces.push(faces[k]); outPositions.push(moved); continue; }
      for (const [o,m] of aboveWater(faces[k].vertices,moved)) { outFaces.push({...faces[k],vertices:o}); outPositions.push(m); }
    }
    return {faces:outFaces,positions:outPositions};
  }
  function pose(collapse,t) {
    const out=poseLocal(collapse,t), F=collapse.frame;
    if (F) for (let k=0;k<out.length;k++) if (out[k]) out[k]=out[k].map(([x,y,z])=>[...F.world(x,y),z+F.z]);
    return out;
  }
  function poseLocal(collapse,t) {
    const out=new Array(collapse.moving.length);
    if (collapse.kind==="sink") {
      const G=collapse.groups[0], F=sinkFrame(G,t);
      for (let k=0;k<collapse.moving.length;k++) out[k]=collapse.moving[k].face.vertices.map(([x,y,z])=>sinkMove(G,F,x,y,z));
      return out;
    }
    const time=t*collapse.duration;
    const floors=[];
    if (collapse.groups.some(g=>g.storey)) {
      let drop=0;
      for (let floor=0;floor<=11;floor++) {
        const crush=smooth(.10+floor*.047,.31+floor*.047,t);
        floors.push({crush,drop});
        drop+=crush;
      }
    }
    for (let k=0;k<collapse.moving.length;k++) {
      const m=collapse.moving[k], G=collapse.groups[m.group];
      const [r0,r1,r2]=m.r ?? [0,0,.5];
      if (G.type==="implode") { out[k]=poseImplode(collapse,G,m,t); continue; }
      if (G.type==="breach") { out[k]=poseBreach(collapse,G,m,t); continue; }
      if (G.type==="domino") { out[k]=poseDomino(collapse,G,m,t); continue; }
      const vs=m.face.vertices, moved=new Array(4);
      if (G.storey) {
        const floor=m.floor, base=G.cut+floor*G.storey;
        const {crush,drop}=floors[floor];
        const sink=smooth(.67,1,t)*(.25+floor*.045);
        if (t>.86+floor*.01) { out[k]=null; continue; }
        const buckle=smooth(.16,.49,t)*(1-smooth(.62,.91,t));
        const tilt=buckle*Math.max(0,floor-1)*.075;
        const slip=(noise(floor,collapse.index,7)-.5)*crush*.83;
        for (let i=0;i<4;i++) {
          const [x,y,z]=vs[i];
          const along=(x-G.cx)*G.dir.x+(y-G.cy)*G.dir.y;
          const lean=tilt+(z-base)*buckle*.09+slip;
          // The upper floors lean together while the lower storeys buckle.
          // Each floor plate then folds in the direction of the broken supports.
          const roll=along*(buckle*.17+crush*.12);
          moved[i]=[x+G.dir.x*lean,y+G.dir.y*lean,Math.max(.05,z-drop*G.storey*.96-(z-base)*crush*.96-sink-roll)];
        }
      } else if (G.type==="pancake") {
        const prog=Math.min(1,t*t*1.15), fall=G.span*prog;
        const late=Math.max(0,(t-.55)/.45);
        if (!m.bake && t>.90+r2*.12) { out[k]=null; continue; }
        const lean=Math.sin(Math.PI*Math.min(1,t*1.3))*.07;
        const ch=m.chunk;
        for (let i=0;i<4;i++) {
          const [x,y,z]=vs[i], h=z-G.cut;
          if (ch) {
            // A roof plate: rigid, it comes down until it lies on the heap.
            const rest=Math.max(.05-G.cut,ch.z+(z-G.roofBase)*.15+(x-ch.cx)*ch.tx+(y-ch.cy)*ch.ty-G.cut);
            const hz=Math.max(rest,h-(G.span+G.cut)*prog);
            // Plates draw apart a little so the breaks between them show.
            moved[i]=[x+(ch.sx+(ch.cx-x)*.1)*prog+G.dir.x*hz*lean+r0*late*.12,y+(ch.sy+(ch.cy-y)*.1)*prog+G.dir.y*hz*lean+r1*late*.12,Math.max(.03,G.cut+hz)];
            continue;
          }
          const rest=h*G.squash+(h>0?.04:0);
          const free=h-fall, hz=Math.max(rest,free);
          const crushed=free<rest?Math.min(1,(rest-free)/1.1):0;
          moved[i]=[x+(x-G.cx)*crushed*.14+G.dir.x*hz*lean+r0*late*.45+r0*crushed*.12,
            y+(y-G.cy)*crushed*.14+G.dir.y*hz*lean+r1*late*.45+r1*crushed*.12,
            Math.max(.03,G.cut+hz-late*(r2+.5)*.4)];
        }
      } else if (G.type==="topple") {
        const fallT=Math.min(1,t/.8), theta=Math.PI/2*fallT*fallT;
        const cs=Math.cos(theta), sn=Math.sin(theta), b=Math.max(0,(t-.8)/.2);
        if (m.gap && b>.35) { out[k]=null; continue; }
        // On landing the tower breaks into segments that skew apart a little.
        const seg=G.segments?.[m.seg ?? 0], yaw=seg?seg.yaw*b:0, cy=Math.cos(yaw), sy=Math.sin(yaw);
        let gone=false;
        for (let i=0;i<4;i++) {
          const [x,y,z]=vs[i], dx=x-G.pivot.x, dy=y-G.pivot.y;
          const s=dx*G.dir.x+dy*G.dir.y, n=-dx*G.dir.y+dy*G.dir.x, h=z-G.cut;
          let s2=s*cs+h*sn, n2=n;
          const h2=(-s*sn+h*cs)*(1-.6*b);
          if (seg) { const ds=s2-seg.mid; s2=seg.mid+ds*cy-n2*sy+seg.slide*b; n2=ds*sy+n2*cy; }
          const zz=Math.max(.03,G.cut*(1-sn)+h2);
          if (s2>G.stop && zz<G.stopH+.2) gone=true;
          moved[i]=[G.pivot.x+s2*G.dir.x-n2*G.dir.y,G.pivot.y+s2*G.dir.y+n2*G.dir.x,zz];
        }
        if (gone) { out[k]=null; continue; }
      } else {
        const g=9.8, c=m.c, v=m.v;
        const tl=(v[2]+Math.sqrt(v[2]*v[2]+2*g*Math.max(0,c[2])))/g;
        const tc=Math.min(time,tl), slide=Math.max(0,time-tl);
        const px=c[0]+v[0]*(tc+slide*.15), py=c[1]+v[1]*(tc+slide*.15), pz=Math.max(.03,c[2]+v[2]*tc-g/2*tc*tc);
        const angle=m.spin*tc, cs=Math.cos(angle), sn=Math.sin(angle), [kx,ky,kz]=m.axis;
        const shrink=1-.45*Math.min(1,t);
        for (let i=0;i<4;i++) {
          const ux=vs[i][0]-c[0], uy=vs[i][1]-c[1], uz=vs[i][2]-c[2];
          const dot=kx*ux+ky*uy+kz*uz;
          const rx=ux*cs+(ky*uz-kz*uy)*sn+kx*dot*(1-cs);
          const ry=uy*cs+(kz*ux-kx*uz)*sn+ky*dot*(1-cs);
          const rz=uz*cs+(kx*uy-ky*ux)*sn+kz*dot*(1-cs);
          moved[i]=[px+rx*shrink,py+ry*shrink,Math.max(.02,pz+rz*shrink)];
        }
      }
      out[k]=moved;
    }
    return out;
  }
  // Pieces move in chunks of about .75 tiles (and roofs in their plates), so
  // a falling wall breaks into lumps rather than confetti.
  function chunkNoise(collapse) {
    for (const m of collapse.moving) {
      const c=m.chunk ? [m.chunk.cx,m.chunk.cy,9] : centroid(m.face.vertices);
      const kx=Math.floor(c[0]/.75), ky=Math.floor(c[1]/.75), kz=Math.floor(c[2]/.75)*3+collapse.index*7;
      m.r=[noise(kx,ky,kz+11)-.5,noise(kx,ky,kz+12)-.5,noise(kx,ky,kz+13)];
    }
  }
  // The rubble rises as the building comes down into it.
  const ruinRise=t=>smooth(.34,.91,t);

  // ------------------------------------------------------------- damage
  function rectDistance(x,y,x0,y0,x1,y1) {
    const dx=Math.max(x0-x,0,x-x1), dy=Math.max(y0-y,0,y-y1);
    return Math.hypot(dx,dy);
  }
  const power=d=>d>=radius?0:100*(1-Math.pow(d/radius,1.5));
  function levelFor(info,hp) {
    const r=info.damage/hp;
    return r>=.65?4:r>=.42?3:r>=.2?2:r>=.04?1:0;
  }
  // A hit at x,y,z. Hits close to an earlier one deepen it instead of
  // stacking another fan of cracks. Returns the impact, or null when the
  // object already shows all the hits it can (eight).
  function addImpact(s,info,x,y,z,strength,{room=true}={}) {
    const st=statsOf(s,info), b=st.base, [lx,ly]=toLocal(info.o,x,y);
    const [px,py]=toWorld(info.o,clamp(lx,b.x0,b.x1),clamp(ly,b.y0,b.y1)), u=px*AX-py*AY, h=clamp(z,.15,st.H*.8);
    s.cracked.set(info.index,null);
    for (const impact of info.impacts) if (Math.abs(impact.u-u)<.4 && Math.abs(impact.z-h)<.3) {
      impact.power+=strength;
      return {impact,full:false};
    }
    if (!room && info.impacts.length>=8) return null;
    const impact={u,z:h,power:strength,seed:info.hits=(info.hits ?? 0)+1};
    info.impacts.push(impact);
    // Dropping the oldest hit changes cracks anywhere on the object.
    let full=false;
    if (info.impacts.length>8) { info.impacts.shift(); full=true; }
    return {impact,full};
  }
  function setLevel(s,info) {
    const st=statsOf(s,info);
    const level=Math.min(4,levelFor(info,info.kind==="landmark"?300:st.hp));
    if (level===info.level) return false;
    info.level=level;
    s.cracked.set(info.index,null);
    s.version++;
    return true;
  }
  // What a redraw must cover after a hit: the whole object when its crack
  // level changed (every crack and the chipped corners change), otherwise
  // only the band of the facade the new cracks reach.
  function crackChange(s,info,hit,levelChanged,out) {
    if (!hit && !levelChanged) return;
    if (hit?.full) { out.full.add(info.index); return; }
    if (levelChanged) {
      const st=statsOf(s,info);
      if (!(info.kind==="landmark" || st.u1-st.u0>9)) { out.full.add(info.index); return; }
      // A long facade or a landmark: every hit's band, old cracks and new.
      const before=info.impacts.map(i=>i.span);
      cracksOf(s,info);
      info.impacts.forEach((impact,k)=>{
        const a=before[k] ?? impact.span, b=impact.span;
        out.windows.push({index:info.index,u0:Math.min(a[0],b[0],impact.u-nearHit-.1),u1:Math.max(a[1],b[1],impact.u+nearHit+.1)});
      });
      return;
    }
    // A deeper hit can add a crack and turn the others: cover where they were.
    const was=hit.impact.span;
    cracksOf(s,info);
    const [u0,u1]=hit.impact.span ?? [hit.impact.u-1.5,hit.impact.u+1.5];
    out.windows.push({index:info.index,u0:Math.min(u0,was?.[0] ?? u0),u1:Math.max(u1,was?.[1] ?? u1)});
  }
  const changes=()=>({full:new Set(),windows:[]});
  const report=(out,extra)=>({cracked:[...out.full],windows:out.windows.filter(w=>!out.full.has(w.index)),...extra});
  // TNT at x,y. Returns the objects whose cracks changed (`cracked`: redraw
  // the whole object, `windows`: a band of it), the scorch mark and the
  // collapses (whole objects, or bays of a long block) that should start now.
  // In the water (`wet`) nothing is scorched: the sea takes no mark.
  function blast(area,x,y,strikeRadius=0,{wet=false}={}) {
    const s=stateOf(area), out=changes(), collapses=[];
    const scorch=wet ? null : addScorch(s,x,y,strikeRadius);
    const reach=strikeRadius || radius;
    const impact=d=>power(d*radius/reach)*(strikeRadius?3.1:1);
    s.objects.forEach((o,index)=>{
      const [lx,ly]=toLocal(o,x,y);
      if (o.helper || rectDistance(lx,ly,o.x,o.y,o.x+o.w,o.y+o.d)>=reach) return;
      const info=infoOf(s,index);
      if (info.kind==="none" || info.status!=="standing") return;
      const st=statsOf(s,info), b=st.base;
      const d=info.kind==="domino" ? ringDistance(o,x,y) : rectDistance(lx,ly,b.x0,b.y0,b.x1,b.y1);
      const amount=impact(d);
      if (amount<=0) return;
      if (info.kind==="bastion") {
        // Air strikes leave the old walls alone. A charge works on one thing.
        const target=!strikeRadius && bastionTarget(info,x,y,reach);
        if (!target) return;
        const part=target.part;
        part.damage++;
        crackChange(s,info,addImpact(s,info,x,y,.4+Math.random()*1.4,amount),false,out);
        if (part.damage<part.hp) return;
        const bays=[part.k], list=info.bays.list;
        // Enough of a half's walls down: the rest of that half comes with this one.
        if (part.wall && !info.bays.halves[part.half].fallen && halfWalls(list,part.half).down+1>=halfBreaches)
          for (const P of list) if (P!==part && !P.fallen && P.half===part.half) bays.push(P.k);
        collapses.push({index,bays,from:{x,y}});
        return;
      }
      const hit=addImpact(s,info,x,y,.25+Math.random()*.3,amount);
      if (info.kind==="sectional") {
        const falling=[];
        for (const bay of info.bays.list) {
          if (bay.fallen) continue;
          const r=info.bays.axis?[b.x0,bay.from,b.x1,bay.to]:[bay.from,b.y0,bay.to,b.y1];
          bay.damage+=impact(rectDistance(lx,ly,...r));
          if (bay.damage>=bay.hp) falling.push(bay.k);
        }
        info.damage=Math.min(info.damage+amount*.6,st.hp*.8);
        crackChange(s,info,hit,setLevel(s,info),out);
        if (falling.length) collapses.push({index,bays:falling,from:{x,y}});
        return;
      }
      info.damage+=amount;
      if (info.kind!=="landmark" && (info.damage>=st.hp || strikeRadius && d<.85)) {
        info.status="falling";
        collapses.push({index,from:{x,y}});
      } else {
        if (info.kind==="landmark") info.damage=Math.min(info.damage,280);
        crackChange(s,info,hit,setLevel(s,info),out);
      }
    });
    s.version++;
    return report(out,{collapses,scorch});
  }
  // True when everything the tiles touch is scenery a car brushes aside (trees,
  // lamp posts, small props), so the car itself should barely be scratched.
  function soft(area,tiles) {
    const s=stateOf(area), occupancy=occupancyOf(s);
    let any=false;
    for (const [x,y] of tiles) for (const index of occupancy.get(y*100003+x) ?? []) {
      const {kind,o}=infoOf(s,index);
      if (kind==="none") continue;
      if(craneFoundation(o,x,y)) return false;
      if (!["tree","prop","light","topple"].includes(kind)) return false;
      any=true;
    }
    return any;
  }
  // The 4×4 hit solid tiles at `speed` tiles/s. Crashes crack, never
  // collapse. Returns the same {cracked,windows} as `blast`.
  // What a tank rolls straight over: trees, lamp posts, small props and light
  // stands. Anything heavier stops it until it has been knocked down.
  function crushable(area,x,y) {
    const s=stateOf(area), list=occupancyOf(s).get(y*100003+x);
    if (!list) return false;
    let any=false;
    for (const index of list) {
      const info=infoOf(s,index);
      if (info.kind==="none" || (info.status!=="standing" && info.status!=="falling")) continue;
      if (craneFoundation(info.o,x,y)) return false;
      const st=statsOf(s,info);
      const slender=(info.kind==="topple" && st.hp<=26+7*st.H+1e-6) || info.kind==="tree" || info.kind==="prop" || info.kind==="light";
      // A tree or post already going over is no obstacle either: the tank keeps rolling.
      if (!slender) return false;
      any=true;
    }
    return any;
  }
  // A tank ramming: everything it drives into comes down, except landmarks
  // and the old fortress walls, which only crack.
  function ram(area,tiles,at) {
    const s=stateOf(area), out=changes(), collapses=[];
    const occupancy=occupancyOf(s), seen=new Set(), from={x:at.from?.x ?? at.x,y:at.from?.y ?? at.y};
    for (const [x,y] of tiles) for (const index of occupancy.get(y*100003+x) ?? []) {
      if (seen.has(index)) continue;
      seen.add(index);
      const info=infoOf(s,index);
      if (info.kind==="none" || info.status!=="standing" || craneFoundation(info.o,x,y)) continue;
      const st=statsOf(s,info), b=st.base;
      if (["landmark","bastion","sink"].includes(info.kind)) {
        const cap=280, capped=info.damage>=cap;
        if (!capped) info.damage=Math.min(cap,info.damage+20);
        crackChange(s,info,addImpact(s,info,at.x,at.y,.35+Math.random()*.4,20,{room:!capped}),!capped && setLevel(s,info),out);
        s.version++;
        continue;
      }
      if (info.kind==="sectional") {
        // The bays nearest the hull go; the rest of a long wall stands.
        const near=info.bays.list.filter(bay=>!bay.fallen).map(bay=>{
          const r=info.bays.axis?[b.x0,bay.from,b.x1,bay.to]:[bay.from,b.y0,bay.to,b.y1];
          return {bay,d:rectDistance(at.x,at.y,...r)};
        }).sort((p,q)=>p.d-q.d);
        const falling=near.filter((p,i)=>i===0 || p.d<1.6).map(p=>{ p.bay.damage=p.bay.hp; return p.bay.k; });
        if (falling.length) collapses.push({index,bays:falling,from});
        s.version++;
        continue;
      }
      info.damage=st.hp;
      info.status="falling";
      collapses.push({index,from});
      s.version++;
    }
    return report(out,{collapses});
  }
  function crash(area,tiles,speed,at) {
    if (at?.ram) return ram(area,tiles,at);
    const s=stateOf(area), out=changes(), collapses=[];
    if (speed<2.5) return report(out);
    const occupancy=occupancyOf(s), seen=new Set();
    for (const [x,y] of tiles) for (const index of occupancy.get(y*100003+x) ?? []) {
      if (seen.has(index)) continue;
      seen.add(index);
      const info=infoOf(s,index);
      if (info.kind==="none" || info.status!=="standing") continue;
      // Road impacts stop at the crane's foundation. Deforming the whole
      // elevated lattice from a bumper hit creates detached facade fragments.
      if(craneFoundation(info.o,x,y)) continue;
      const st=statsOf(s,info);
      // Lamp posts and slender trees are not built to stop a car: at a fair
      // pace they snap and fall away from it.
      const slender=(info.kind==="topple" && st.hp<=26+7*st.H+1e-6) || (info.kind==="tree" && (o=>o.w*o.d)(s.objects[index])<=1);
      if (slender && speed>=BREAK_SPEED) {
        info.damage=st.hp;
        info.status="falling";
        collapses.push({index,from:{x:at.from?.x ?? at.x,y:at.from?.y ?? at.y}});
        s.version++;
        continue;
      }
      // A full-speed hit (9.5 tiles/s) is about a quarter of a house's strength.
      const amount=6+(speed-2.5)*6;
      if(parkedVehicle(info.o.type) && info.damage+amount>=st.hp) {
        info.damage=st.hp;
        info.status="falling";
        collapses.push({index,from:{x:at.x,y:at.y}});
        s.version++;
        continue;
      }
      const cap=info.kind==="landmark"||info.kind==="bastion"?280:parkedVehicle(info.o.type)?st.hp:st.hp*.8;
      const capped=info.damage>=cap;
      if (!capped) info.damage=Math.min(cap,info.damage+amount*(info.kind==="tree" || info.kind==="prop" || info.kind==="light"?1.6:1));
      // At the cap a new spot still cracks while there is room for it.
      const hit=addImpact(s,info,at.x,at.y,.35+Math.random()*.4,amount,{room:!capped});
      crackChange(s,info,hit,!capped && setLevel(s,info),out);
      s.version++;
    }
    return report(out,{collapses});
  }
  function occupancyOf(s) {
    if (s.occupancy) return s.occupancy;
    const map=new Map();
    const props=new Map();
    s.objects.forEach((o,index)=>{
      if (decals.has(o.type) || o.helper) return;
      const breakaway=breakawayType(o.type);
      const add=(x,y)=>{
        const key=y*100003+x;
        let list=map.get(key);
        if (!list) map.set(key,list=[]);
        list.push(index);
        if(breakaway) {
          let entries=props.get(key);
          if(!entries) props.set(key,entries=[]);
          entries.push(index);
        }
      };
      // `cells`: the tiles of a turned or odd-shaped thing.
      if (o.cells) for (const [x,y] of o.cells) add(x,y);
      else for (let y=o.y;y<o.y+o.d;y++) for (let x=o.x;x<o.x+o.w;x++) add(x,y);
    });
    s.breakawayCells=props;
    return s.occupancy=map;
  }
  function breakawayAt(area,x,y) {
    if(!area.objects?.length) return noBreakaways;
    const s=stateOf(area), occupancy=occupancyOf(s), key=y*100003+x;
    const props=s.breakawayCells.get(key);
    if(!props || occupancy.get(key).some(index=>{
      if(breakawayType(s.objects[index].type)) return false;
      const info=infoOf(s,index);
      return info.kind!=="none" && info.status!=="ruined";
    })) return noBreakaways;
    return props;
  }
  // The top of the scenery straight above x,y, for setting an aircraft down.
  // Undefined where nothing stands on the tile, null where the point is clear
  // of everything that does; `flat` says whether that top face is level.
  function surfaceAt(area,x,y) {
    const s=stateOf(area), list=occupancyOf(s).get(Math.floor(y)*100003+Math.floor(x));
    if(!list?.length) return undefined;
    let top=null, solid=false;
    for(const index of list) {
      const info=infoOf(s,index);
      if(info.kind==="sectional" && info.bays) {
        const [lx,ly]=toLocal(info.o,x,y), at=info.bays.axis?ly:lx;
        if(info.bays.list.some(bay=>bay.fallen && at>=bay.from && at<bay.to)) continue;
      }
      // Lamps, benches and the like give way, as they do to her in flight.
      if(info.kind==="prop" || info.kind==="light") continue;
      solid=true;
      if(info.status!=="standing" || !s.facesOf) continue;
      for(const face of info.tops ??= s.facesOf(index).filter(f=>f.upward)) {
        const v=face.vertices;
        let inside=false;
        for(let i=0,j=3;i<4;j=i++) if((v[i][1]>y)!==(v[j][1]>y) &&
          x<(v[j][0]-v[i][0])*(y-v[i][1])/(v[j][1]-v[i][1])+v[i][0]) inside=!inside;
        if(!inside) continue;
        const zs=v.map(p=>p[2]), z=Math.max(...zs);
        if(!top || z>top.z) top={z,flat:z-Math.min(...zs)<.08};
      }
    }
    return solid?top:undefined;
  }
  // Check the swept cabin against solid map scenery at the current floor height.
  // Which bays of a long object have come down, and does it still stand?
  function bayState(area,index) {
    const s=stateOf(area), info=infoOf(s,index);
    statsOf(s,info);
    return {standing:info.status==="standing",
      fallen:(info.bays?.list ?? []).filter(b=>b.fallen || info.status!=="standing").map(b=>[b.from,b.to])};
  }
  // A tower crane's jib reaches far beyond its footprint. Aircraft meet it there.
  function jibContact(s,x,y,z,clearance) {
    s.jibs ??= s.objects.map((o,index)=>o.type==="portCrane"?index:-1).filter(i=>i>=0);
    for(const index of s.jibs) {
      const info=infoOf(s,index);
      if(info.status!=="standing") continue;
      const st=statsOf(s,info);
      if(z<15 || z>st.H || rectDistance(x,y,st.x0,st.y0,st.x1,st.y1)>clearance) continue;
      const o=info.o;
      return {index,x:clamp(x,o.x,o.x+o.w),y:clamp(y,o.y,o.y+o.d),z:Math.max(.3,Math.min(st.H,z+.43)),airframe:true};
    }
    return null;
  }
  function airContact(area,from,to,underPad=false) {
    const s=stateOf(area), occupancy=occupancyOf(s), clearance=.5;
    const samples=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)/.22));
    for(let i=1;i<=samples;i++) {
      const f=i/samples, x=from.x+(to.x-from.x)*f, y=from.y+(to.y-from.y)*f, z=from.z+(to.z-from.z)*f;
      const jib=jibContact(s,x,y,z,clearance);
      if(jib) return jib;
      for(let py=Math.floor(y-clearance);py<=Math.floor(y+clearance);py++)
        for(let px=Math.floor(x-clearance);px<=Math.floor(x+clearance);px++)
          for(const index of occupancy.get(py*100003+px) ?? []) {
            const info=infoOf(s,index);
            if(info.status!=="standing" || ["none","prop","light"].includes(info.kind) ||
              underPad && info.o.type==="hrtSplit" || info.kind==="domino" && area.walkable(px,py)) continue;
            const st=statsOf(s,info), b=st.base;
            if(st.H<1.1 || z>st.H || rectDistance(x,y,b.x0,b.y0,b.x1,b.y1)>clearance) continue;
            return {index,x:clamp(x,b.x0,b.x1),y:clamp(y,b.y0,b.y1),z:Math.max(.3,Math.min(st.H,z+.43)),airframe:true};
          }
    }
    return null;
  }

  function hitByHelicopter(area,hit) {
    const s=stateOf(area), info=infoOf(s,hit.index), out=changes(), st=statsOf(s,info);
    if(info.status!=="standing") return report(out,{collapses:[]});
    const impact=addImpact(s,info,hit.x,hit.y,hit.z,st.hp);
    if(info.kind==="landmark" || info.kind==="bastion") {
      info.damage=Math.min(280,info.damage+175);
      crackChange(s,info,impact,setLevel(s,info),out);
      return report(out,{collapses:[]});
    }
    info.status="falling";
    info.damage=st.hp;
    s.version++;
    return report(out,{collapses:[{index:hit.index,from:hit,source:"player"}]});
  }
  // A toppled tower or tree lands on whatever stands in its way: those take
  // damage too and may fall in turn. Returns the same shape as `blast`, plus
  // the ground it covered (for hurting whoever stood there).
  function crush(collapse) {
    const s=stateOf(collapse.area), out=changes(), collapses=[], hit=new Map(), zones=[];
    const occupancy=occupancyOf(s);
    const F=collapse.frame;
    for (let g of collapse.groups) {
      if (F && g.type==="topple") {
        const [x,y]=F.world(g.pivot.x,g.pivot.y), [dx,dy]=F.turn(g.dir.x,g.dir.y);
        g={...g,pivot:{x,y},dir:{x:dx,y:dy}};
      }
      if (g.type==="implode")
        zones.push({x:g.cx-g.hw-2,y:g.cy,dir:{x:1,y:0},length:g.hw*2+4,width:g.hd*2+4});
      if (g.type!=="topple" || g.span<1.2) continue;
      // A building that stopped the fall takes the blow; nothing beyond it does.
      const length=Math.min(g.span*.95,g.stop ?? Infinity), width=g.width ?? 1, px=-g.dir.y, py=g.dir.x;
      zones.push({x:g.pivot.x,y:g.pivot.y,dir:g.dir,length,width});
      const weight=collapse.kind==="tree"?12+g.span*4:30+g.span*9;
      for (let d=.4;d<=Math.min(g.span*.95,(g.stop ?? Infinity)+.6);d+=.45) for (let n=-width/2;n<=width/2+1e-6;n+=.45) {
        const x=g.pivot.x+g.dir.x*d+px*n, y=g.pivot.y+g.dir.y*d+py*n;
        for (const index of occupancy.get(Math.floor(y)*100003+Math.floor(x)) ?? []) {
          if (index===collapse.index) continue;
          hit.set(index,Math.max(hit.get(index) ?? 0,weight*(1-.35*d/length)));
        }
      }
    }
    const contactOf=index=>collapse.contacts.find(c=>c.index===index);
    // Lower buildings a tower falls across are flattened.
    const flattened=new Set(collapse.groups.flatMap(g=>g.crushes ?? []));
    for (const [index,amount] of hit) {
      const info=infoOf(s,index);
      if (info.kind==="none" || info.status!=="standing") continue;
      const st=statsOf(s,info), contact=contactOf(index);
      const [cx,cy]=toLocal(info.o,collapse.centre.x,collapse.centre.y);
      const [nx,ny]=toWorld(info.o,clamp(cx,st.base.x0,st.base.x1),clamp(cy,st.base.y0,st.base.y1));
      const at=contact ?? {x:nx,y:ny,z:.6+Math.random()*.6};
      const blow=addImpact(s,info,at.x,at.y,at.z,amount);
      if (info.kind==="sectional") {
        const falling=[];
        for (const bay of info.bays.list) {
          if (bay.fallen) continue;
          bay.damage+=amount;
          if (bay.damage>=bay.hp) falling.push(bay.k);
        }
        if (contact) info.damage=Math.max(info.damage,Math.min(st.hp*.8,st.hp*.45));
        if (falling.length) collapses.push({index,bays:falling,from:collapse.centre});
        crackChange(s,info,blow,setLevel(s,info),out);
        continue;
      }
      info.damage+=amount;
      if (flattened.has(index)) info.damage=Math.max(info.damage,st.hp);
      // The building that stopped a tower shows the blow plainly.
      if (contact && info.kind!=="landmark" && info.kind!=="bastion") info.damage=Math.max(info.damage,st.hp*.45);
      if (info.kind!=="landmark" && info.kind!=="bastion" && info.damage>=st.hp) { info.status="falling"; collapses.push({index,from:collapse.centre}); }
      else {
        if (info.kind==="landmark") info.damage=Math.min(info.damage,280);
        crackChange(s,info,blow,setLevel(s,info),out);
      }
    }
    s.version++;
    return report(out,{collapses,zones});
  }
  const inZone=(p,z)=>{
    const dx=p.x-z.x, dy=p.y-z.y, along=dx*z.dir.x+dy*z.dir.y, across=-dx*z.dir.y+dy*z.dir.x;
    return along>=0 && along<=z.length && Math.abs(across)<=z.width/2+.3;
  };
  // Tiles that become walkable rubble when a collapse finishes. A tile stays
  // as it is if it is open already, is water or road, or another standing
  // object still covers it.
  function rubbleTiles(collapse) {
    const s=stateOf(collapse.area), area=collapse.area, out=[];
    const occupancy=occupancyOf(s);
    for (const r of collapse.tiles) for (let y=r.y;y<r.y+r.d;y++) for (let x=r.x;x<r.x+r.w;x++) {
      const code=area.tile(x,y);
      if (area.walkable(x,y) || "~rvuif ".includes(code)) continue;
      const blocked=(occupancy.get(y*100003+x) ?? []).some(j=>{
        if (j===collapse.index) return false;
        const other=infoOf(s,j);
        if (other.status==="ruined") return false;
        if (other.bays) {
          const p=other.bays.axis?y:x;
          return other.bays.list.some(b=>!b.fallen && p>=b.from && p<b.to);
        }
        return true;
      });
      if (!blocked) out.push([x,y]);
    }
    return out;
  }

  // Store the footprint of raised wreckage separately from walkable rubble.
  function markDriveRubble(state,mesh,index) {
    // Whose wreckage it is, so that clearing it opens the way again.
    let own=state.driveBy.get(index);
    if(!own) state.driveBy.set(index,own=new Set());
    for(const face of mesh) {
      // Use the actual face at car height. A bounding box around upper
      // vertices can make empty asphalt solid under an overhang or diagonal.
      if(!face.vertices.some(p=>p[2]>=.62) || !face.vertices.some(p=>p[2]<=1.55)) continue;
      const vertices=clip(clip(polygon(face),p=>.62-p[2]),p=>p[2]-1.55);
      if(!vertices.length) continue;
      const xs=vertices.map(p=>p[0]), ys=vertices.map(p=>p[1]);
      for(let y=Math.floor(Math.min(...ys));y<=Math.floor(Math.max(...ys));y++)
        for(let x=Math.floor(Math.min(...xs));x<=Math.floor(Math.max(...xs));x++) {
          const key=y*100003+x;
          if(own.has(key)) continue;
          const column=clip(clip(vertices,p=>x+.12-p[0]),p=>p[0]-x-.88);
          if(!clip(clip(column,p=>y+.12-p[1]),p=>p[1]-y-.88).length) continue;
          state.driveRubble.add(key);
          own.add(key);
        }
    }
  }
  const blocksVehicles=(area,x,y)=>Boolean(areas.get(area)?.driveRubble.has(y*100003+x));

  // -------------------------------------------------------------- scorch
  // A mark's ragged rim, with the blast's radial streaks, is sampled once
  // into a table by angle so shading a cell needs no noise field.
  const rimSteps=72;
  function rim(mark) {
    const table=mark.rim ??= new Float32Array(rimSteps);
    let most=0;
    for (let i=0;i<rimSteps;i++) {
      const angle=i/rimSteps*Math.PI*2-Math.PI;
      const edge=mark.r*(.74+.36*field(angle*1.3+3.2,mark.seed%97,mark.seed));
      const streak=Math.max(0,field(angle*6.5+11,mark.seed%89+5,mark.seed+1)-.45)*2;
      table[i]=Math.min(mark.r*1.25,edge*(1+.5*streak*streak));
      most=Math.max(most,table[i]);
    }
    mark.reach=most*1.2+.12;
  }
  function register(s,mark) {
    const R=mark.reach;
    for (let gy=Math.floor((mark.y-R)/4);gy<=Math.floor((mark.y+R)/4);gy++)
      for (let gx=Math.floor((mark.x-R)/4);gx<=Math.floor((mark.x+R)/4);gx++) {
        const key=gy*65536+gx;
        let list=s.scorchGrid.get(key);
        if (!list) s.scorchGrid.set(key,list=[]);
        if (!list.includes(mark)) list.push(mark);
      }
  }
  // A charge where one already went off deepens and widens that mark instead
  // of stacking another: each mark costs shading time on every redraw.
  function addScorch(s,x,y,strikeRadius=0) {
    let best=null, distance=Infinity, crowd=0;
    for (const m of s.scorchGrid.get(Math.floor(y/4)*65536+Math.floor(x/4)) ?? []) {
      const d=Math.hypot(m.x-x,m.y-y);
      if (d<4) crowd++;
      if (d<distance) { distance=d; best=m; }
    }
    if (!strikeRadius && best && (distance<1 || (crowd>=4 && distance<2.6))) {
      best.strength=Math.min(1.3,best.strength+.2);
      best.r=Math.min(3,Math.max(best.r+.12,distance+1.7));
      rim(best); register(s,best); s.version++;
      return best;
    }
    const seed=(s.scorches.length*977+Math.floor(x*13)*31+Math.floor(y*7))>>>0;
    const mark={x,y,r:strikeRadius || 2.1+noise(seed,1,2)*.7,seed,
      strength:strikeRadius?1.18:.85,strike:Boolean(strikeRadius)};
    rim(mark); s.scorches.push(mark); register(s,mark); s.version++;
    return mark;
  }
  // World box a scorch can change: the ground and the foot of nearby walls.
  const scorchBox=mark=>({x0:mark.x-mark.reach,y0:mark.y-mark.reach,x1:mark.x+mark.reach,y1:mark.y+mark.reach,z0:0,z1:1.75});

  // -------------------------------------------------------------- cracks
  const cellU=4.5/48, cellZ=6/(48*World.rise);
  function cracksOf(s,info) {
    let c=s.cracked.get(info.index);
    if (c) return c;
    const st=statsOf(s,info), level=info.level;
    const segs=[];
    const u0=st.u0-.05, u1=st.u1+.05, z1=st.H;
    const branch=Math.min(.16,.06+level*.025);
    let rnd, lo=0, hi=0;
    function walk(u,z,angle,steps,width,depth) {
      for (let i=0;i<steps;i++) {
        const len=.09+rnd()*.13;
        angle+=(rnd()-.5)*.95;
        const nu=u+Math.cos(angle)*len, nz=z+Math.sin(angle)*len*1.4;
        if (nu<u0 || nu>u1 || nz<.03 || nz>z1) break;
        segs.push(u/cellU,z/cellZ,nu/cellU,nz/cellZ,width);
        lo=Math.min(lo,nu); hi=Math.max(hi,nu);
        if (depth<1 && rnd()<branch) walk(nu,nz,angle+(rnd()<.5?-1:1)*(.55+rnd()*.6),Math.ceil(steps*.45),width*.85,depth+1);
        u=nu; z=nz;
        width*=.97;
      }
    }
    // Each hit has cracks of its own random stream, so a new hit leaves the
    // others exactly as they were and only its band of the facade is redrawn.
    // Hairlines first; from level 3 one main crack per hit.
    const hairline=.3, main=level>=3?.42:hairline;
    // On a long facade or a landmark, everything a crack level adds (stress
    // cracks, chipped corners, broken panes) stays near the hits, so a new
    // level redraws bands of the facade rather than the whole of a fortress.
    const local=info.kind==="landmark" || st.u1-st.u0>9;
    for (const impact of info.impacts) {
      rnd=rng(info.seed*3+impact.seed*101+level*7);
      lo=hi=impact.u;
      // They radiate from the hit, spread round it rather than bunched.
      const count=level===0?1:level<=2?2:Math.min(5,level+(impact.power>120?1:0));
      const turn=rnd()*Math.PI*2;
      for (let k=0;k<count;k++) {
        const angle=turn+k*Math.PI*2/count+(rnd()-.5)*.8;
        const steps=level<=1?8+Math.floor(rnd()*3):6+level*2;
        walk(impact.u+(rnd()-.5)*.2,impact.z+(rnd()-.5)*.15,angle,steps,k===0?main:hairline,0);
      }
      if (local && level>=2) for (let k=0;k<(level>=4?2:1);k++)
        walk(impact.u+(rnd()-.5)*2,.6+rnd()*Math.max(.5,st.H-1),Math.PI/2+(rnd()-.5)*1.8,3+level*2,level>=3?.34:hairline,1);
      // Broken render shows within about a tile of the hit (and on a local
      // facade, chips and broken panes within nearHit).
      const reach=local?nearHit:1.15;
      impact.span=[Math.min(lo,impact.u-reach)-.15,Math.max(hi,impact.u+reach)+.15];
    }
    // Stress cracks from window heads once the walls are weak.
    if (level>=2 && !local) {
      rnd=rng(info.seed*5+level*13);
      for (let k=0;k<level-1;k++) {
        const u=st.u0+rnd()*(st.u1-st.u0), z=.6+rnd()*Math.max(.5,st.H-1);
        walk(u,z,Math.PI/2+(rnd()-.5)*1.8,3+level*2,level>=3?.34:hairline,1);
      }
    }
    const b=st.base;
    // Bucket the segments by 8×8 cells so a pixel only tests its neighbours
    // (with a margin for the lit lip one cell above a crack).
    const buckets=new Map();
    for (let i=0;i<segs.length;i+=5) {
      const pad=segs[i+4]+1.5;
      for (let bx=Math.floor((Math.min(segs[i],segs[i+2])-pad)/8);bx<=Math.floor((Math.max(segs[i],segs[i+2])+pad)/8);bx++)
        for (let bz=Math.floor((Math.min(segs[i+1],segs[i+3])-pad)/8);bz<=Math.floor((Math.max(segs[i+1],segs[i+3])+pad)/8);bz++) {
          const key=bx*1024+bz;
          let list=buckets.get(key);
          if (!list) buckets.set(key,list=[]);
          list.push(i);
        }
    }
    c={level,segs:new Float32Array(segs),buckets,corners:[b.x0*AX-b.y1*AY,b.x1*AX-b.y1*AY,b.x1*AX-b.y0*AY],
      u0:st.u0,u1:st.u1,H:st.H,seed:info.seed&65535,impacts:info.impacts.map(i=>[i.u,i.z]),local};
    s.cracked.set(info.index,c);
    return c;
  }
  const glassy=new WeakMap();
  function isGlass(m) {
    let v=glassy.get(m);
    if (v===undefined) glassy.set(m,v=luminance(m.color)<96 && m.color[2]>=m.color[0]-10);
    return v;
  }
  // How far from a hit a local crack level reaches (see cracksOf).
  const nearHit=2.4;
  const crackGlyph=(dx,dz)=>Math.abs(dz)>2*Math.abs(dx)?124:Math.abs(dx)>2*Math.abs(dz)?45:dx*dz>0?47:92;

  // The shade() modifier for this area: cracks on damaged objects, soot and
  // the crater for every scorch. `packed` is (ink<<8)|glyph, as shade returns.
  function shader(area) {
    const s=areas.get(area);
    if (!s || (!s.scorches.length && ![...s.info.values()].some(i=>i.level>0 || i.impacts.length))) return null;
    const grid=s.scorchGrid;
    return (packed,x,y,height,face)=>{
      let z=height;
      let ink=packed>>>8, glyph=packed&255;
      let r=ink>>16&255, g=ink>>8&255, b=ink&255;
      let changed=false;
      const owner=face.owner;
      if (owner>=0 && !face.upward && z>.03) {
        const info=s.info.get(owner);
        if (info && (info.level>0 || info.impacts.length)) {
          z=height-(info.o.z ?? 0);
          const c=cracksOf(s,info);
          const u=x*AX-y*AY, pu=u/cellU, pz=z/cellZ, segs=c.segs;
          if (u>c.u0-.3 && u<c.u1+.3) {
            const level=c.level;
            let lip=false;
            for (const i of c.buckets.get(Math.floor(pu/8)*1024+Math.floor(pz/8)) ?? []) {
              const ax=segs[i], az=segs[i+1], bx=segs[i+2], bz=segs[i+3], w=segs[i+4];
              const sx=bx-ax, sz=bz-az, l2=sx*sx+sz*sz||1;
              let t=clamp(((pu-ax)*sx+(pz-az)*sz)/l2,0,1);
              const dx=pu-ax-t*sx, dz=pz-az-t*sz;
              if (dx*dx+dz*dz<w*w) {
                glyph=crackGlyph(sx,sz);
                const k=w>.38?.3:level<=1?.36:.42;
                r*=k; g*=k; b*=k; changed=true;
                break;
              }
              // The lip just above a main crack catches the light.
              if (!lip && w>.38) {
                t=clamp(((pu-ax)*sx+(pz-1-az)*sz)/l2,0,1);
                const ex=pu-ax-t*sx, ez=pz-1-az-t*sz;
                if (ex*ex+ez*ez<w*w) lip=true;
              }
            }
            const near=!c.local || c.impacts.some(([iu])=>Math.abs(u-iu)<nearHit);
            if (!changed && level>=2 && near) {
              for (const cu of c.corners) if (Math.abs(u-cu)<.06+level*.02 && field(z*3.1,cu,c.seed)>.66-level*.05) {
                glyph=noise(Math.floor(z*19),Math.floor(u*17),c.seed)>.5?46:58; r*=.6; g*=.58; b*=.56; changed=true; break;
              }
              if (!changed && z>c.H-.2-level*.04 && field(u*4,z,c.seed+3)>.7-level*.05) { glyph=46; r*=.62; g*=.6; b*=.58; changed=true; }
            }
            // Broken panes: bright shards of glass, a few dark holes.
            if (!changed && level>=2 && near && isGlass(face.material) && noise(Math.floor(u*21),Math.floor(z*15),c.seed)>(level>=4?.62:level>=3?.74:.88)) {
              const n=noise(Math.floor(u*23),Math.floor(z*13),7);
              if (n<.3) { glyph=37; r*=.5; g*=.5; b*=.55; }
              else { glyph=n<.65?47:92; r=r*1.3+8; g=g*1.3+16; b=b*1.3+30; }
              changed=true;
            }
            // Render knocked off round a hit: brick courses under stucco,
            // fresh pale breaks in stone.
            const tex=face.material.texture;
            if (!changed && level>=3 && (tex==="stucco" || tex==="ashlar")) {
              for (const [iu,iz] of c.impacts) {
                const du=u-iu, dz=(z-iz)*1.2, d2=du*du+dz*dz;
                if (d2>.6 || field(u*1.7,z*2.3,c.seed+9)<(level===3?.55:.46)+d2*.55) continue;
                if (tex==="stucco") {
                  const m=face.material.color, lit=(r+g+b)/Math.max(1,m[0]+m[1]+m[2]);
                  const mortar=Math.floor(pz)%3===0;
                  glyph=mortar?45:61;
                  r=(mortar?190:150)*lit; g=(mortar?176:84)*lit; b=(mortar?156:62)*lit;
                } else { glyph=35; r*=1.12; g*=1.12; b*=1.12; }
                changed=true;
                break;
              }
            }
            if (!changed && lip) { r*=1.18; g*=1.18; b*=1.18; changed=true; }
          }
        }
      }
      z=height;
      {
        const list=grid.get(Math.floor(y/4)*65536+Math.floor(x/4));
        // Heights are taken from the ground there, which may be a terrace.
        if (list) z=height-(area.elevation?.(x,y) ?? 0);
        if (list && z<1.75) {
          let keep=1, crater=0, eject=false, bowl=0;
          for (const m of list) {
            const dx=x-m.x, dy=y-m.y, d2=dx*dx+dy*dy;
            if (d2>m.reach*m.reach) continue;
            const d=Math.sqrt(d2), a=(Math.atan2(dy,dx)+Math.PI)/(Math.PI*2)*rimSteps;
            const i0=Math.floor(a)%rimSteps, f=a-Math.floor(a), edge=m.rim[i0]+(m.rim[(i0+1)%rimSteps]-m.rim[i0])*f;
            const speck=noise(Math.floor(x*9),Math.floor(y*9),m.seed)*.35;
            const outer=edge*1.04+speck*.3;
            if (d<outer) {
              const k=1-smooth(edge*.45,outer,d);
              const lift=z<.22?1:Math.max(0,1-(z-.22)/1.45)*(face.upward?1:.9);
              keep*=Math.max(0,1-k*lift*m.strength);
            } else if (face.upward && z<.3 && d<edge*1.24 && noise(Math.floor(x*11),Math.floor(y*11),m.seed+5)<.15) eject=true;
            if (z<.3 && face.upward && d<m.r*.34) crater=Math.max(crater,1-d/(m.r*.34));
            if (m.strike && z<.22 && face.upward && d<edge*.58 && area.tile(Math.floor(x),Math.floor(y))!=="~") {
              const t=d/(edge*.58);
              bowl=Math.max(bowl,(1-t)*.72+Math.max(0,(dx+dy)/edge)*t*.6+.1);
            }
            if (keep<.2) break;
          }
          // Soot in three bands with dithered borders: a scorch, not a soft
          // shadow. Stacked charges stop at the darkest band.
          // Rubble came down after the blast: only its foot is sooty.
          const dark=Math.min(.8,1-keep)*(owner===-2?(z<.15?.45:0):1);
          const v=dark+(noise(Math.floor(x*9),Math.floor(y*9),41)-.5)*.14;
          const band=dark<.02?0:v>.62?3:v>.4?2:v>.16?1:0;
          if (band) {
            const m=face.material.color, lit=clamp((r+g+b)/Math.max(1,m[0]+m[1]+m[2]),.5,1.25);
            const mix=band===3?.86:band===2?.58:.32, f=1-.3*crater;
            r=(r*(1-mix)+58*lit*mix)*f; g=(g*(1-mix)+48*lit*mix)*f; b=(b*(1-mix)+42*lit*mix)*f;
            if (crater>.05) {
              glyph="o%*#"[Math.floor(noise(Math.floor(x*11),Math.floor(y*11),5)*4)].charCodeAt(0);
            } else if (band>=2 && noise(Math.floor(x*13),Math.floor(y*13),Math.floor(z*7)+3)>(band===3?.48:.7)) {
              glyph=",;:'`."[Math.floor(noise(Math.floor(x*15),Math.floor(y*15),9)*6)].charCodeAt(0);
            }
            changed=true;
          } else if (eject && dark<.16) {
            // Light grit thrown out past the rim.
            r*=1.25; g*=1.25; b*=1.25;
            glyph=noise(Math.floor(x*7),Math.floor(y*7),13)<.5?44:46;
            changed=true;
          }
          if(bowl) {
            r=r*(1-bowl)+57*bowl;
            g=g*(1-bowl)+36*bowl;
            b=b*(1-bowl)+26*bowl;
            glyph=(bowl>.54?"@%#":"o.:")[Math.floor(field(x*8,y*8,27)*3)].charCodeAt(0);
            changed=true;
          }
        }
      }
      if (!changed) return packed;
      const q=v=>Math.min(255,Math.max(0,Math.round(v/6)*6));
      ink=q(r)<<16|q(g)<<8|q(b);
      return (ink<<8)|glyph;
    };
  }

  // ------------------------------------------------------------ TNT charges
  const charges=[];
  let nextCharge=1;
  // Open water: sea, and not under a moored hull.
  const floatFuse=2;
  const wetAt=(area,x,y)=>{
    const i=Math.floor(x), j=Math.floor(y);
    return area.tile?.(i,j)==="~" && !area.mooredHulls?.has(j*area.width+i);
  };
  function place(area,x,y) {
    if (charges.filter(c=>c.area===area).length>=maxCharges) return null;
    const charge={id:nextCharge++,type:"tnt",prop:true,area,x,y,fuse:fuseTime,placed:0};
    if (wetAt(area,x,y)) charge.afloat=true;
    charges.push(charge);
    return charge;
  }
  // A thrown stick flies in an arc and goes off where it first strikes
  // something, or where it comes down.
  function toss(area,from,to) {
    const charge=place(area,from.x,from.y);
    if (!charge) return null;
    const run=Math.hypot(to.x-from.x,to.y-from.y);
    charge.z=.9; charge.afloat=false;
    charge.flight={from:{x:from.x,y:from.y},to:{x:to.x,y:to.y},t:0,run,duration:.3+run*.055,peak:.7+run*.2};
    return charge;
  }
  function fly(c,dt,strikes) {
    const f=c.flight, next=Math.min(1,f.t+dt/f.duration);
    const steps=Math.max(1,Math.ceil((next-f.t)*Math.max(f.run,f.peak*4)/.2));
    for (let i=1;i<=steps;i++) {
      const t=f.t+(next-f.t)*i/steps;
      c.x=f.from.x+(f.to.x-f.from.x)*t; c.y=f.from.y+(f.to.y-f.from.y)*t;
      c.z=.9*(1-t)+f.peak*4*t*(1-t);
      const struck=t<1 && strikes?.(c.x,c.y,c.z,c);
      if (t>=1 || struck) {
        if (struck) c.burstZ=c.z; else c.landed=true;
        c.z=0; c.flight=null; c.fuse=0; return;
      }
    }
    f.t=next;
  }
  // Advance flights and fuses. Returns the charges that go off this step; a
  // charge inside another one's blast follows it a moment later.
  function stepCharges(dt,area,strikes) {
    const out=[];
    for (const c of charges) {
      if (c.area!==area) continue;
      c.placed+=dt;
      if (c.flight) {
        fly(c,dt,strikes);
        // A stick that comes down in open water floats, fizzing, for a
        // moment before it goes off; on a moored hull it bursts on deck.
        if (!c.flight && c.landed) {
          if (wetAt(area,c.x,c.y)) { c.afloat=true; c.fuse=floatFuse; }
          else if (area.mooredHulls?.has(Math.floor(c.y)*area.width+Math.floor(c.x))) c.burstZ=1.2;
        }
      } else c.fuse-=dt;
      if (c.fuse<=0) out.push(c);
    }
    for (const c of out) {
      charges.splice(charges.indexOf(c),1);
      for (const other of charges) {
        if (other.area!==area || other.flight) continue;
        const d=Math.hypot(other.x-c.x,other.y-c.y);
        if (d<radius) other.fuse=Math.min(other.fuse,.12+d*.07);
      }
    }
    return out;
  }

  // -------------------------------------------------------------- particles
  // Particles never touch the baked scene; game.js draws them each frame as
  // glyphs over it. Settled bricks become part of the ruin.
  const particles=[];
  const emitters=[];
  // Billowing dust clouds, drawn by game.js as round puffs of glyphs.
  const clouds=[];
  const collapses=[];
  let calm=false;
  function spawn(p) {
    if (particles.length>=maxParticles) {
      const i=particles.findIndex(q=>q.kind==="smoke" || q.kind==="dust");
      if (i<0) return;
      particles.splice(i,1);
    }
    particles.push(p);
  }
  // A blast at x,y. `ground` is the colour of the surface it went off on,
  // for the grit it throws.
  function explode(area,x,y,ground=[120,112,100],altitude=0) {
    // On a terrace the sparks and clods come down on the terrace.
    const floor=area.elevation?.(x,y);
    if (floor) return carry({world:(a,b)=>[a,b],turn:(a,b)=>[a,b],z:floor},()=>burstAt(area,x,y,ground,altitude-floor));
    return burstAt(area,x,y,ground,altitude);
  }
  function burstAt(area,x,y,ground,altitude) {
    if (calm) {
      for (let i=0;i<24;i++) {
        const a=i/24*Math.PI*2;
        spawn({kind:"smoke",area,x:x+Math.cos(a)*1.1,y:y+Math.sin(a)*1.1,z:altitude+.3,vx:0,vy:0,vz:0,age:0,life:1.6,drag:0,grav:0,seed:i});
      }
      return;
    }
    for (let i=0;i<110;i++) {
      const a=Math.random()*Math.PI*2, e=Math.random()*Math.PI*.45, sp=2.2+Math.random()*4.5;
      spawn({kind:"fire",area,x,y,z:altitude+.25+Math.random()*.3,vx:Math.cos(a)*Math.cos(e)*sp,vy:Math.sin(a)*Math.cos(e)*sp,
        vz:Math.sin(e)*sp*.8+1.2,age:0,life:.45+Math.random()*.45,drag:3.2,grav:-1.4,seed:i});
    }
    for (let i=0;i<55;i++) {
      const a=Math.random()*Math.PI*2, sp=4+Math.random()*6;
      spawn({kind:"ember",area,x,y,z:altitude+.4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:2+Math.random()*5,age:0,life:.9+Math.random()*1.1,
        drag:.6,grav:9.8,bounce:.3,seed:i});
    }
    for (let i=0;i<36;i++) {
      const a=Math.random()*Math.PI*2, sp=1.2+Math.random()*2;
      spawn({kind:"dust",area,x,y,z:altitude+.12,vx:Math.cos(a)*sp*1.6,vy:Math.sin(a)*sp*1.6,vz:.25+Math.random()*.5,age:0,
        life:1.6+Math.random()*1.4,drag:1.7,grav:0,seed:i,tint:[150,140,126]});
    }
    // Grit from the ground it went off on, thrown a couple of tiles.
    const grit=ground.map(v=>Math.round(v*.85));
    for (let i=0,n=18+Math.floor(Math.random()*7);i<n;i++) {
      const a=Math.random()*Math.PI*2, sp=3.6+Math.random()*2;
      spawn({kind:"chip",area,x,y,z:altitude+.15,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:2+Math.random()*1.4,age:0,life:2.2,
        drag:.4,grav:9.8,bounce:.25,seed:i,tint:grit});
    }
    // A column of smoke billows up out of the fireball and drifts away.
    // Puffs leave one after another, so at any moment the column holds
    // puffs at several heights: dark and dense low down, pale and thin above.
    for (let i=0,n=5+Math.floor(Math.random()*3);i<n;i++) {
      const a=Math.random()*Math.PI*2, r=Math.random()*.3;
      clouds.push({kind:"smoke",area,x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:altitude+.6,vx:(Math.random()-.5)*.2,vy:(Math.random()-.5)*.2,
        r0:.45,r1:.95+Math.random()*.3,rise:2.4+Math.random()*.6,age:0,delay:.3+i*.3+Math.random()*.1,life:2.8+Math.random()*.6,
        seed:Math.floor(Math.random()*65536),tint:[70,66,62]});
    }
  }
  function vehicleSmoke(area,vehicle) {
    if (calm) return;
    const reach=vehicle.length*.31;
    const x=vehicle.x+Math.cos(vehicle.angle)*reach, y=vehicle.y+Math.sin(vehicle.angle)*reach;
    clouds.push({kind:"smoke",area,x,y,z:.65,vx:.22,vy:-.10,r0:.15,
      r1:vehicle.wrecked?.66:.45,rise:1.15,age:0,delay:0,life:1.85,
      seed:Math.floor(Math.random()*65536),tint:vehicle.wrecked?[64,58,54]:[95,97,96]});
  }
  function puff(area,x,y,z,count=26,tint=[168,158,140]) {
    if (calm) return;
    for (let i=0;i<count;i++) {
      const a=Math.random()*Math.PI*2, sp=.6+Math.random()*1.8;
      spawn({kind:"dust",area,x,y,z,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:.3+Math.random()*.9,age:0,life:.9+Math.random()*.9,
        drag:2,grav:0,seed:i,tint});
    }
    for (let i=0;i<Math.ceil(count/3);i++) {
      const a=Math.random()*Math.PI*2, sp=1.5+Math.random()*2.5;
      spawn({kind:"chip",area,x,y,z:z+.2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:1.5+Math.random()*2.5,age:0,life:1.4,
        drag:.4,grav:9.8,bounce:.3,seed:i,tint});
    }
  }
  // TNT in the water: no fire to speak of, a burst of spray thrown high that
  // rains back onto the sea, and mist rolling out over the surface. The
  // column itself is drawn by game.js.
  const waves=()=>typeof Sailing!=="undefined" ? Sailing.waves : null;
  function hydrantSpray(area,x,y,count) {
    for(let i=0;i<count;i++) {
      const angle=Math.random()*Math.PI*2, speed=.3+Math.random()*1.4;
      spawn({kind:"spray",area,x,y,z:.22,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        vz:4+Math.random()*3,age:0,life:1.35,drag:.46,grav:10,seed:i});
    }
  }
  function splash(area,x,y,size=1) {
    if (calm) {
      for (let i=0;i<18;i++) {
        const a=i/18*Math.PI*2;
        spawn({kind:"dust",area,x:x+Math.cos(a)*1.2,y:y+Math.sin(a)*1.2,z:.25,vx:0,vy:0,vz:0,age:0,life:1.4,drag:0,grav:0,seed:i,tint:[214,232,232]});
      }
      return;
    }
    for (let i=0,n=Math.round(120*size);i<n;i++) {
      const a=Math.random()*Math.PI*2, out=Math.random(), up=4+Math.random()*7*(1-out*.6);
      spawn({kind:"spray",area,x:x+Math.cos(a)*.25,y:y+Math.sin(a)*.25,z:.1+Math.random()*.4,vx:Math.cos(a)*(.4+out*3.2)*size,vy:Math.sin(a)*(.4+out*3.2)*size,
        vz:up*size,age:0,delay:Math.random()*.12,life:3,drag:.5,grav:9.8,seed:i});
    }
    for (let i=0;i<10;i++) {
      const a=Math.random()*Math.PI*2, sp=1+Math.random()*2.4;
      spawn({kind:"fire",area,x,y,z:.15,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:1+Math.random(),age:0,life:.18+Math.random()*.12,drag:4,grav:0,seed:i});
    }
    // A low ring of spray mist rolls out over the water and is gone quickly
    // (glyph cells over the sea read as grey once they fade).
    for (let i=0;i<24;i++) {
      const a=Math.random()*Math.PI*2, sp=1.4+Math.random()*2.2;
      spawn({kind:"dust",area,x,y,z:.12,vx:Math.cos(a)*sp*1.5,vy:Math.sin(a)*sp*1.5,vz:.2+Math.random()*.4,age:0,delay:.1+Math.random()*.2,
        life:.7+Math.random()*.5,drag:1.6,grav:0,seed:i,tint:[230,244,244]});
    }
  }
  // Spray along the waterline of a sinking hull, from n random points of the
  // hull where the sea is cutting it now.
  function sinkSpray(c,t,n) {
    const G=c.groups[0], F=sinkFrame(G,t);
    for (let i=0;i<n;i++) {
      const u=(Math.random()*2-1)*G.half*.92, v=(Math.random()<.5?-1:1)*G.beam*.9, z=Math.random()*Math.min(G.H,4);
      const p=sinkMove(G,F,G.cx+u*G.along.x+v*G.across.x,G.cy+u*G.along.y+v*G.across.y,z);
      if (Math.abs(p[2])>.3) continue;
      const nx=G.across.x*Math.sign(v), ny=G.across.y*Math.sign(v), sp=.5+Math.random()*1.6;
      spawn({kind:"spray",area:c.area,x:p[0],y:p[1],z:.05,vx:nx*sp+(Math.random()-.5)*.6,vy:ny*sp+(Math.random()-.5)*.6,
        vz:1.5+Math.random()*2.5*(G.big?1.2:.8),age:0,life:2,drag:.6,grav:9.8,seed:i});
    }
  }
  function beginSink(collapse) {
    const G=collapse.groups[0], {area,delay}=collapse;
    const at=(u,v,z)=>[G.cx+u*G.along.x+v*G.across.x,G.cy+u*G.along.y+v*G.across.y,z];
    // Fires break out on deck at the end and side that were hit.
    const fires=G.big?3:G.half>=2.2?2:0;
    for (let i=0;i<fires;i++) {
      const u=G.end*G.half*(.15+.22*i+Math.random()*.1), v=G.side*G.beam*(Math.random()*.5);
      emitters.push({kind:"deck",area,collapse,local:at(u,v,G.H*(G.big?.72:.8)),age:-delay-i*.6,until:G.duration*.95,rate:G.big?3.2:2.4,carry:0,flame:0});
    }
    if (!fires) emitters.push({kind:"deck",area,collapse,local:at(0,0,G.H*.7),age:-delay,until:G.duration,rate:2,carry:0,flame:0,smokeOnly:true});
    const w=waves();
    if (w) {
      const rx=G.half*Math.abs(G.along.x)+G.beam*Math.abs(G.across.x), ry=G.half*Math.abs(G.along.y)+G.beam*Math.abs(G.across.y);
      // A slap of foam round the hull as the blast rocks her, swell as she
      // settles, and the big ring when she goes under.
      w.ring(area,G.cx,G.cy,{rx,ry,speed:1.3,life:2.4,crests:2,foam:1.4,strength:.9,delay});
      w.ring(area,G.cx,G.cy,{rx,ry,speed:1.1,life:3.5,crests:2,strength:.6,delay:delay+G.duration*.4});
      w.ring(area,G.cx,G.cy,{rx:rx*.85,ry:ry*.85,speed:G.big?2.2:1.6,life:G.big?7:4,crests:G.big?4:3,gap:.8,foam:2.5,strength:1.2,delay:delay+G.duration*.82});
    }
    collapse.sprayCarry=0;
    return collapse;
  }
  // Rubble colours lean towards the dust they come down in.
  const dusted=new Map();
  function dusty(m,k) {
    const key=m.color.join()+m.texture+k;
    let d=dusted.get(key);
    if (!d) dusted.set(key,d={color:m.color.map((v,i)=>Math.round(v*(1-k)+[150,144,132][i]*k)),texture:m.texture,coastal:m.coastal ?? true});
    return d;
  }
  const brickGlyph=m=>m.texture==="pantile"?"=":m.texture==="brick"?"#":"*";
  // Start a planned collapse: the dust and flying bricks belong to it. It
  // starts moving a moment after the blast, as the flash fades.
  function begin(collapse) {
    collapse.age=0;
    collapse.done=false;
    collapse.delay=calm?0:.3;
    collapses.push(collapse);
    const s=stateOf(collapse.area), info=infoOf(s,collapse.index);
    if (!collapse.bays) info.status="falling";
    if (calm || collapse.type==="fireHydrant") return collapse;
    if (collapse.frame) return carry(collapse.frame,()=>burst(collapse));
    return burst(collapse);
  }
  // Everything `make` throws up is carried from the object's frame to the world.
  function carry(F,make) {
    const lists=[particles,clouds,emitters], had=lists.map(list=>new Set(list));
    const result=make();
    lists.forEach((list,k)=>{
      for (const p of list) {
        if (had[k].has(p)) continue;
        [p.x,p.y]=F.world(p.x,p.y);
        if (p.vx!==undefined) [p.vx,p.vy]=F.turn(p.vx,p.vy);
        if (p.z!==undefined) p.z+=F.z;
        p.floor=F.z;
      }
    });
    return result;
  }
  function burst(collapse) {
    if (collapse.kind==="tower") return beginTower(collapse);
    if (collapse.kind==="domino") return beginDomino(collapse);
    if (collapse.kind==="bastion") return beginBreach(collapse);
    if (collapse.kind==="sink") return beginSink(collapse);
    const {base,H,palette,delay,duration}=collapse;
    const tintOf=m=>m.color.map(v=>Math.round(v*.55+190*.45));
    const wallTint=tintOf(palette.wall[0]);
    const area=(base.x1-base.x0)*(base.y1-base.y0);
    const dustCount=clamp(Math.round(50+area*3+H*12),50,260);
    const cx=(base.x0+base.x1)/2, cy=(base.y0+base.y1)/2;
    for (let i=0;i<dustCount;i++) {
      const side=Math.random();
      const x=base.x0+Math.random()*(base.x1-base.x0), y=base.y0+Math.random()*(base.y1-base.y0);
      const dx=x-cx+(Math.random()-.5)*.4, dy=y-cy+(Math.random()-.5)*.4, l=Math.hypot(dx,dy)||1, sp=1+Math.random()*2.6+H*.08;
      spawn({kind:"dust",area:collapse.area,x,y,z:.1+Math.random()*Math.min(1.5,H*.25),vx:dx/l*sp,vy:dy/l*sp,
        vz:.15+Math.random()*.6,age:0,delay:delay+side*duration*.55,life:2.4+Math.random()*2.2,drag:1.25,grav:-.05,seed:i,tint:wallTint});
    }
    // The base gives way first: a quick ring of dust round the foot.
    const perimeter=2*((base.x1-base.x0)+(base.y1-base.y0));
    for (let i=0,n=clamp(Math.round(perimeter*3),12,90);i<n;i++) {
      const [x,y,nx,ny]=onPerimeter(base,Math.random());
      const sp=1.2+Math.random()*1.6;
      spawn({kind:"dust",area:collapse.area,x,y,z:.1,vx:nx*sp+(Math.random()-.5)*.4,vy:ny*sp+(Math.random()-.5)*.4,vz:.2+Math.random()*.3,
        age:0,delay:delay+Math.random()*.2,life:1.2+Math.random()*.8,drag:1.8,grav:-.05,seed:i+977,tint:wallTint});
    }
    // A ring of big dust puffs rolls out from the foot of the building.
    const puffs=clamp(Math.round(4+Math.sqrt(area)*1.6+H*.5),5,18);
    for (let i=0;i<puffs;i++) {
      const a=i/puffs*Math.PI*2+Math.random()*.4;
      const rx=(base.x1-base.x0)/2+.3, ry=(base.y1-base.y0)/2+.3;
      const big=collapse.kind==="light" || collapse.kind==="prop" || collapse.kind==="tree" ? .45 : 1;
      clouds.push({area:collapse.area,x:cx+Math.cos(a)*rx*.8,y:cy+Math.sin(a)*ry*.8,z:.3+Math.random()*.4,
        vx:Math.cos(a)*(.5+Math.random()*.6),vy:Math.sin(a)*(.5+Math.random()*.6),
        r0:.3*big,r1:(.9+Math.random()*.6+Math.min(1.2,H*.08))*big,rise:.4+Math.random()*.6+H*.05,
        age:0,delay:delay+Math.random()*duration*.5,life:3.4+Math.random()*1.8,seed:Math.floor(Math.random()*65536),tint:wallTint});
    }
    // Compression sends successive jets of dust out at the base and along
    // adjoining faces. Keep the bursts local and stagger them with the fall.
    if (["pancake","shell","sectional","topple"].includes(collapse.kind)) {
      const storeys=collapse.groups.some(g=>g.storey);
      const bursts=storeys?6:clamp(Math.round(H/2),2,4);
      for (let i=0;i<bursts;i++) {
        const [x,y,nx,ny]=onPerimeter(base,(.52+i*.23)%1);
        const when=delay+duration*(.15+i*.095);
        const z=storeys?.45+i*.36:.4+Math.min(1.6,H*.23);
        clouds.push({area:collapse.area,x:x+nx*.16,y:y+ny*.16,z,
          vx:nx*1.6,vy:ny*1.6,r0:.24,r1:.85+H*.04,rise:.6,
          age:0,delay:when,life:1.65,seed:Math.floor(Math.random()*65536),tint:wallTint});
      }
    }
    if (collapse.groups.some(g=>g.storey)) {
      // Release glazing and pieces of the rooftop frame as the upper floors pitch.
      for (let i=0;i<40;i++) {
        const [x,y,nx,ny]=onPerimeter(base,Math.random()), level=2+Math.floor(Math.random()*9);
        spawn({kind:"chip",area:collapse.area,x:x+nx*.15,y:y+ny*.15,z:1.5+level*.53,
          vx:nx*(1.1+Math.random()*1.7),vy:ny*(1.1+Math.random()*1.7),vz:.25+Math.random(),
          age:0,delay:delay+duration*(.25+level*.029),life:1.7,drag:.35,grav:9.8,bounce:.22,
          tint:i%3===0?[200,201,187]:[116,154,169],seed:i+321});
      }
    }
    // Bricks break off where the storeys crush, round the edge of the
    // building; roof tiles only once the roof has come down that far.
    const solid=[...palette.wall.slice(0,4),...palette.roof.slice(0,2)];
    const cut=collapse.cut ?? .3, crush=Math.max(.3,Math.min(1.6,H-cut));
    for (let i=0;i<collapse.bricks;i++) {
      let m=palette.glass.length && Math.random()<.08 ? palette.glass[0] : solid[Math.floor(Math.random()*solid.length)];
      const glass=palette.glass.includes(m);
      let wait=Math.random()*duration*.6;
      if (m.texture==="pantile") wait=duration*(.4+Math.random()*.3);
      const [px,py]=onPerimeter(base,Math.random());
      const x=px+(Math.random()-.5)*.2, y=py+(Math.random()-.5)*.2, z=cut+Math.random()*crush;
      const dx=x-cx, dy=y-cy, l=Math.hypot(dx,dy)||1, out=1+Math.random()*2.6;
      const push=collapse.from?2.2*Math.random():0;
      if (!glass) m=dusty(m,.25);
      spawn({kind:"brick",area:collapse.area,owner:collapse,x,y,z,vx:dx/l*out+collapse.dir.x*push,vy:dy/l*out+collapse.dir.y*push,
        vz:1+Math.random()*3.5,age:0,delay:delay+wait,life:99,drag:.25,grav:9.8,bounce:.32,
        material:m,glass,glyph:glass?"'":brickGlyph(m),seed:i});
    }
    // A toppling tower that meets a standing wall shatters against it.
    for (const contact of collapse.contacts) {
      const when=delay+contact.t*duration;
      for (let i=0;i<40;i++) {
        const m=dusty(solid[Math.floor(Math.random()*solid.length)],.25);
        const a=Math.random()*Math.PI*2, sp=1+Math.random()*2.4;
        spawn({kind:"brick",area:collapse.area,owner:collapse,x:contact.x+(Math.random()-.5)*contact.width,y:contact.y+(Math.random()-.5)*contact.width,
          z:contact.z+(Math.random()-.5)*.6,vx:Math.cos(a)*sp-collapse.dir.x*1.5,vy:Math.sin(a)*sp-collapse.dir.y*1.5,vz:.5+Math.random()*2.5,
          age:0,delay:when+Math.random()*.15,life:99,drag:.25,grav:9.8,bounce:.3,material:m,glyph:brickGlyph(m),seed:i+500});
      }
      for (let i=0;i<3;i++) clouds.push({area:collapse.area,x:contact.x-collapse.dir.x*.4+(Math.random()-.5)*.6,y:contact.y-collapse.dir.y*.4+(Math.random()-.5)*.6,
        z:Math.max(.4,contact.z*.7),vx:-collapse.dir.x*.4+(Math.random()-.5)*.4,vy:-collapse.dir.y*.4+(Math.random()-.5)*.4,r0:.3,r1:.9+Math.random()*.5,
        rise:.6+Math.random()*.4,age:0,delay:when+i*.08,life:2.6+Math.random(),seed:Math.floor(Math.random()*65536),tint:wallTint});
    }
    // A burnt-out car keeps smouldering for a while.
    if (collapse.wisp) emitters.push({kind:"wisp",area:collapse.area,x:cx,y:cy,age:-(delay+duration*.7),until:8,rate:3,carry:0});
    return collapse;
  }
  // A point on the edge of a rectangle, with its outward normal.
  function onPerimeter(R,t) {
    const w=R.x1-R.x0, d=R.y1-R.y0, p=t*2*(w+d);
    if (p<w) return [R.x0+p,R.y0,0,-1];
    if (p<w+d) return [R.x1,R.y0+p-w,1,0];
    if (p<2*w+d) return [R.x1-(p-w-d),R.y1,0,1];
    return [R.x0,R.y1-(p-2*w-d),-1,0];
  }
  function stepParticles(dt,area) {
    for (const e of emitters) {
      if (e.area!==area) continue;
      e.age+=dt;
      if (e.age<0) continue;
      if (e.kind==="deck") { deckFire(e,dt); continue; }
      e.carry+=dt*e.rate*(1-e.age/e.until*.6);
      while (e.carry>=1 && e.age<e.until) {
        e.carry--;
        const a=Math.random()*Math.PI*2, r=Math.random()*.25;
        clouds.push({kind:"smoke",area,x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,z:.35,vx:(Math.random()-.5)*.15,vy:(Math.random()-.5)*.15,
          r0:.12,r1:.35+Math.random()*.15,rise:1.4+Math.random()*.5,age:0,delay:0,life:2.2+Math.random(),
          seed:Math.floor(Math.random()*65536),tint:[70,66,62],thin:true});
      }
    }
    for (let i=emitters.length-1;i>=0;i--) if (emitters[i].age>=emitters[i].until) emitters.splice(i,1);
    for (const c of clouds) {
      if (c.area!==area) continue;
      if (c.delay>0) { c.delay-=dt; continue; }
      c.age+=dt;
      const drag=Math.exp(-dt*.9);
      c.vx*=drag; c.vy*=drag; c.x+=c.vx*dt+.06*dt; c.y+=c.vy*dt-.04*dt;
    }
    for (let i=clouds.length-1;i>=0;i--) if (clouds[i].age>=clouds[i].life) clouds.splice(i,1);
    for (const p of particles) {
      if (p.area!==area) continue;
      if (p.delay>0) { p.delay-=dt; continue; }
      p.age+=dt;
      if (p.settled) continue;
      const drag=Math.exp(-p.drag*dt);
      p.vx*=drag; p.vy*=drag;
      if (p.kind==="smoke") { p.vx+=.32*dt; p.vy-=.2*dt; p.vz*=Math.exp(-.12*dt); }
      p.vz-=p.grav*dt;
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
      const floor=p.floor ?? 0;
      if (p.z<=floor+.04 && p.vz<0) {
        if (p.kind==="spray") { p.gone=true; continue; }
        if (p.bounce && !p.bounced) {
          p.bounced=true; p.z=floor+.04; p.vz=-p.vz*p.bounce; p.vx*=.5; p.vy*=.5;
        } else if (p.bounce) {
          p.z=floor+.04; p.vx=p.vy=p.vz=0; p.settled=true;
          if (p.kind==="brick") land(area,p);
        } else { p.z=floor+.04; p.vz=0; }
      }
    }
    for (let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      if (p.gone || (p.kind!=="brick" && p.age>=p.life)) particles.splice(i,1);
    }
  }
  // A fire on the deck of a sinking ship rides it down: flames and black
  // smoke while it is above the water, a hiss of steam when the sea takes it.
  function deckFire(e,dt) {
    const c=e.collapse, t=clamp(c.age/Math.max(.001,c.duration),0,1);
    const [x,y,z]=sinkPoint(c,e.local,t);
    if (z<.12 || c.done) {
      if (!e.doused && !c.done) clouds.push({area:e.area,x,y,z:.3,vx:0,vy:0,r0:.35,r1:1.2,rise:1.6,age:0,delay:0,life:2.6,
        seed:Math.floor(Math.random()*65536),tint:[226,230,228]});
      e.doused=true; e.age=e.until;
      return;
    }
    e.carry+=dt*e.rate;
    while (e.carry>=1) {
      e.carry--;
      clouds.push({kind:"smoke",area:e.area,x:x+(Math.random()-.5)*.4,y:y+(Math.random()-.5)*.4,z:z+.3,vx:(Math.random()-.5)*.2,vy:(Math.random()-.5)*.2,
        r0:.25,r1:(e.smokeOnly?.5:.8)+Math.random()*.4,rise:2+Math.random(),age:0,delay:0,life:2.6+Math.random(),
        seed:Math.floor(Math.random()*65536),tint:[60,56,54],thin:e.smokeOnly});
    }
    if (e.smokeOnly) return;
    e.flame+=dt*26;
    while (e.flame>=1) {
      e.flame--;
      const a=Math.random()*Math.PI*2, r=Math.random()*.45;
      spawn({kind:"fire",area:e.area,x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:z+.05,vx:(Math.random()-.5)*.4,vy:(Math.random()-.5)*.4,
        vz:.9+Math.random()*1.1,age:0,life:.35+Math.random()*.35,drag:2,grav:-1,seed:Math.floor(Math.random()*9)});
    }
  }
  // A brick that lands in the sea or on a roof is gone.
  function land(area,p) {
    const x=Math.floor(p.x), y=Math.floor(p.y);
    if (area.tile(x,y)==="~" || (!area.walkable(x,y) && !insideRuin(p))) p.gone=true;
  }
  function insideRuin(p) {
    const c=p.owner;
    if (!c) return false;
    const b=c.base, [x,y]=c.frame ? c.frame.local(p.x,p.y) : [p.x,p.y];
    return x>=b.x0-.2 && x<=b.x1+.2 && y>=b.y0-.2 && y<=b.y1+.2;
  }
  // Advance charges, collapses and particles in the loaded area. Returns
  // {detonated:[charge], finished:[collapse]}; game.js does the rest.
  function step(dt,area,strikes) {
    const detonated=stepCharges(dt,area,strikes);
    const finished=[];
    for (const c of collapses) {
      if (c.area!==area || c.done) continue;
      if (c.delay>0) { c.delay-=dt; continue; }
      c.age+=dt;
      if (c.kind==="sink" && !calm) {
        // Spray where the sea cuts the hull, most of it as she dives.
        const t=c.age/c.duration, G=c.groups[0];
        c.sprayCarry+=dt*(G.big?40:14)*(.35+smooth(.4,.7,t)*1.6-smooth(.9,1,t)*1.6);
        const n=Math.floor(c.sprayCarry);
        if (n>0) { c.sprayCarry-=n; sinkSpray(c,t,n); }
      }
      const bricksDown=!particles.some(p=>p.owner===c && !p.settled && !p.gone);
      // Under reduced motion the ruin replaces the building at once.
      const due=calm?Math.min(c.duration,.05):c.duration;
      if (c.age>=due && (bricksDown || calm || c.age>due+1.6)) { c.done=true; finished.push(c); }
    }
    for (let i=collapses.length-1;i>=0;i--) if (collapses[i].done) collapses.splice(i,1);
    for (const w of areas.get(area)?.sunk ?? []) w.age+=dt;
    stepParticles(dt,area);
    return {detonated,finished};
  }
  // A falling face baked into the ruin where it came to rest, lit for the
  // way it now lies.
  function rested(face,vertices) {
    const [a,b,,d]=vertices;
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz)||1;
    if (nx*AY+ny*AX+nz*World.slope/World.rise<0) { nx=-nx; ny=-ny; nz=-nz; }
    const light=clamp(.56+(nx*-.035+ny*.2+nz*.51)/l,.4,1.1);
    return {vertices,material:face.material,light,upward:nz/l>.7,edge:Math.abs(nx)>Math.abs(ny)?"\\":"/",owner:-2};
  }
  // The ruin of a finished collapse, with the falling faces that stay in it
  // and its settled bricks, ready to bake.
  function finish(collapse) {
    const s=stateOf(collapse.area), info=infoOf(s,collapse.index);
    if (!collapse.bays || info.bays.list.every(b=>b.fallen)) { info.status="ruined"; s.ruined.add(collapse.index); }
    let mesh=collapse.ruin.slice();
    const final=pose(collapse,1);
    collapse.moving.forEach((m,k)=>{
      if (!m.bake || !final[k]) return;
      const face=rested(m.face,final[k]);
      // Something that slid is taken away again when it is finished off.
      if (m.tag) face.torn=m.tag;
      mesh.push(face);
    });
    // Bricks that came to rest near the ruin stay, in dusty colours; the
    // ones thrown far or made of glass are swept away.
    const b=collapse.base;
    let kept=0;
    for (let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      if (p.owner!==collapse) continue;
      particles.splice(i,1);
      if (!p.settled || p.gone || p.glass || kept>=80) continue;
      const [lx,ly]=collapse.frame ? collapse.frame.local(p.x,p.y) : [p.x,p.y];
      if (rectDistance(lx,ly,b.x0,b.y0,b.x1,b.y1)>1.5) continue;
      box(mesh,p.x,p.y,(p.floor ?? 0)+.04,.13,.09,.07,dusty(p.material,.4),.95,p.seed);
      kept++;
    }
    // Where the sea takes what falls into it, none of it is left lying on top.
    if (collapse.area.drowns) mesh=mesh.filter(f=>{
      const [x,y]=centroid(f.vertices);
      return !"~ ".includes(collapse.area.tile(Math.floor(x),Math.floor(y)));
    });
    for (const f of mesh) f.owner=-2;
    if (collapse.kind==="sink") {
      // Bubbles rise where she lies for a while, and fuel oil spreads.
      const G=collapse.groups[0], rx=G.half*Math.abs(G.along.x)+G.beam*Math.abs(G.across.x), ry=G.half*Math.abs(G.along.y)+G.beam*Math.abs(G.across.y);
      sunkAt(collapse.area,G.cx,G.cy,rx,ry,G.big,collapse.index);
    } else if(!breakawayType(collapse.type)) markDriveRubble(s,mesh,collapse.index);
    s.version++;
    return mesh;
  }
  // Where a hull went down: bubbles (drawn by `glyphs`) and an oil slick.
  // game.js also calls this for the boats in sailing.js.
  function sunkAt(area,x,y,rx,ry,big=false,seed=0) {
    const s=stateOf(area);
    (s.sunk ??= []).push({x,y,rx,ry,big,age:0,seed});
    waves()?.slick(area,x,y,rx,ry,big?1:Math.min(.6,.2+(rx+ry)*.06));
  }
  // Leaving an area: finish its collapses at once and take back unlit charges.
  function flush(area) {
    const finished=collapses.filter(c=>c.area===area && !c.done);
    for (const c of finished) { c.done=true; c.age=c.duration; c.delay=0; }
    for (let i=collapses.length-1;i>=0;i--) if (collapses[i].done) collapses.splice(i,1);
    // Bricks still in the air drop where they are, unless that is the sea
    // or another building.
    for (const p of particles) if (p.area===area && p.kind==="brick" && !p.settled) {
      p.settled=true; p.z=(p.floor ?? 0)+.04;
      if (p.delay>0) p.gone=true;
      else land(area,p);
    }
    const refunded=charges.filter(c=>c.area===area).length;
    for (let i=charges.length-1;i>=0;i--) if (charges[i].area===area) charges.splice(i,1);
    const results=finished.map(c=>({collapse:c,ruin:finish(c)}));
    for (let i=particles.length-1;i>=0;i--) if (particles[i].area===area) particles.splice(i,1);
    for (let i=emitters.length-1;i>=0;i--) if (emitters[i].area===area) emitters.splice(i,1);
    for (let i=clouds.length-1;i>=0;i--) if (clouds[i].area===area) clouds.splice(i,1);
    return {finished:results,refunded};
  }
  // A site the builders have taken: nothing more can be done to it.
  function hold(area,index) {
    const s=stateOf(area);
    infoOf(s,index).status="building";
    s.version++;
  }
  // Hand it back as they found it (the job was dropped).
  function release(area,index) {
    const s=stateOf(area), info=infoOf(s,index);
    info.status=info.bays?.list.some(b=>!b.fallen) ? "standing" : "ruined";
    s.version++;
  }
  // As good as new: no damage, cracks, scorch or wreckage.
  // The wreckage of one object has been carted off: vehicles may pass again
  // wherever no other wreck lies, however far it had been thrown.
  function unblock(area,index) {
    const s=stateOf(area), own=s.driveBy.get(index);
    if(!own) return;
    s.driveBy.delete(index);
    for(const key of own) if(![...s.driveBy.values()].some(other=>other.has(key))) s.driveRubble.delete(key);
  }
  function rebuild(area,index) {
    unblock(area,index);
    const s=stateOf(area), info=infoOf(s,index), o=info.o;
    Object.assign(info,{status:"standing",damage:0,level:0,impacts:[]});
    for(const bay of info.bays?.list ?? []) Object.assign(bay,{fallen:false,damage:0});
    for(const half of info.bays?.halves ?? []) half.fallen=false;
    s.ruined.delete(index); s.cracked.delete(index);
    s.scorches=s.scorches.filter(m=>rectDistance(m.x,m.y,o.x,o.y,o.x+o.w,o.y+o.d)>1);
    s.scorchGrid.clear();
    for(const mark of s.scorches) register(s,mark);
    for(let y=Math.floor(o.y)-1;y<=o.y+o.d+1;y++) for(let x=Math.floor(o.x)-1;x<=o.x+o.w+1;x++) s.driveRubble.delete(y*100003+x);
    s.version++;
  }
  function reset() {
    areas.clear(); charges.length=0; particles.length=0; emitters.length=0; collapses.length=0; clouds.length=0;
  }
  function clear(area) {
    areas.delete(area);
    for (const list of [charges,particles,emitters,collapses,clouds])
      for (let i=list.length-1;i>=0;i--) if (list[i].area===area) list.splice(i,1);
  }
  // A light blow on one tile (a bolt on masonry): no scorch, no splash. It
  // wears a thing down through the same damage, cracks and collapse as TNT.
  // `seen` is shared by the calls of one sweep, so that a thing lying across
  // several of its spots is only worn down once. `hit` says if anything was.
  function chip(area,x,y,amount,seen=null) {
    const s=stateOf(area), out=changes(), collapses=[];
    let struck=false;
    for (const index of occupancyOf(s).get(Math.floor(y)*100003+Math.floor(x)) ?? []) {
      const info=infoOf(s,index);
      if (info.kind==="none" || info.kind==="bastion" || info.status!=="standing") continue;
      const st=statsOf(s,info);
      let bay=null;
      if (info.kind==="sectional") {
        const [lx,ly]=toLocal(info.o,x,y), at=info.bays.axis?ly:lx;
        bay=info.bays.list.find(b=>!b.fallen && at>=b.from && at<b.to);
        if (!bay) continue;
      }
      const key=bay ? index+":"+bay.k : index;
      if (seen?.has(key)) continue;
      seen?.add(key);
      struck=true;
      const hit=addImpact(s,info,x,y,.4+Math.random()*.6,amount);
      if (info.kind==="sectional") {
        bay.damage+=amount;
        info.damage=Math.min(info.damage+amount*.6,st.hp*.8);
        crackChange(s,info,hit,setLevel(s,info),out);
        if (bay.damage>=bay.hp) collapses.push({index,bays:[bay.k],from:{x,y}});
        continue;
      }
      info.damage+=amount;
      if (info.kind!=="landmark" && info.damage>=st.hp) { info.status="falling"; collapses.push({index,from:{x,y}}); }
      else {
        if (info.kind==="landmark") info.damage=Math.min(info.damage,280);
        crackChange(s,info,hit,setLevel(s,info),out);
      }
    }
    if (struck) s.version++;
    return report(out,{collapses,hit:struck});
  }
  function damaged(area) {
    const s=areas.get(area);
    return !!s && (s.scorches.length>0 || s.ruined.size>0 || [...s.info.values()].some(i=>i.damage>0 || i.status!=="standing"));
  }

  // Glyph colour ramps for the explosion, smoke, dust and debris.
  const fireRamp=[[255,250,226,"@"],[255,224,120,"@"],[255,190,72,"#"],[250,140,48,"%"],[214,84,40,"*"],[120,72,58,"+"],[78,70,66,":"]];
  const smokeRamp=[[58,54,52,"@"],[74,70,67,"&"],[96,92,88,"%"],[122,118,112,"o"],[150,146,140,":"],[172,168,162,"."]];
  const rgb=(r,g,b)=>Math.min(255,Math.max(0,Math.round(r)))<<16|Math.min(255,Math.max(0,Math.round(g)))<<8|Math.min(255,Math.max(0,Math.round(b)));
  // Emit every particle of the loaded area as emit(x,y,z,glyph,rgb), back to front.
  function glyphs(area,now,emit) {
    // Bubbles over a ship on the bottom: a boil at first, thinning to a few
    // that still break the surface now and then.
    for (const w of areas.get(area)?.sunk ?? []) {
      const n=Math.round((w.big?3:1)+(w.big?30:8)*Math.exp(-w.age/(w.big?24:10)));
      for (let i=0;i<n;i++) {
        const rate=.7+noise(i,w.seed,5)*.8, cycle=calm?0:Math.floor(w.age*rate+noise(i,w.seed,6)*7), phase=calm?.3:(w.age*rate+noise(i,w.seed,6)*7)%1;
        if (phase>.85) continue;
        const a=noise(i,cycle,w.seed)*Math.PI*2, r=Math.sqrt(noise(cycle,i,w.seed+1));
        const x=w.x+Math.cos(a)*w.rx*.9*r, y=w.y+Math.sin(a)*w.ry*.9*r;
        const glyph=phase<.35?".":phase<.65?"o":phase<.78?"O":"*";
        emit(x,y,.05+phase*.06,glyph,phase<.65?rgb(170,222,226):rgb(236,250,250));
      }
    }
    for (const p of particles) {
      if (p.area!==area || p.kind!=="spray" || p.delay>0) continue;
      const t=p.age/p.life, up=p.vz>0;
      emit(p.x,p.y,p.z,up?(t<.15?"|":"'"):p.z<.4?",":".",up?rgb(242,252,252):rgb(196,232,236));
    }
    for (const kind of ["smoke","dust","brick","chip","fire","ember"]) for (const p of particles) {
      if (p.area!==area || p.kind!==kind || p.delay>0) continue;
      const t=Math.min(.999,p.age/p.life);
      if (kind==="fire") {
        const step=Math.floor(t*fireRamp.length);
        const [r,g,b,glyph]=fireRamp[step];
        emit(p.x,p.y,p.z,glyph,rgb(r,g,b));
        // Young flames are fat: a few cooler glyphs round each one.
        if (t<.55) for (let i=0;i<3;i++) {
          const a=p.seed+i*2.1, k=.09+.08*(1-t);
          const [rr,gg,bb,gl]=fireRamp[Math.min(fireRamp.length-1,step+1)];
          emit(p.x+Math.cos(a)*k,p.y+Math.sin(a)*k,p.z+(i-1)*k*.8,gl,rgb(rr,gg,bb));
        }
      } else if (kind==="smoke") {
        // Reduced motion only: a still ring of smoke (the column is clouds).
        const [r,g,b,glyph]=smokeRamp[calm?4:Math.min(smokeRamp.length-1,Math.floor(t*smokeRamp.length))];
        emit(p.x,p.y,p.z,glyph,rgb(r,g,b));
        emit(p.x+.12,p.y,p.z+.08,":",rgb(r*1.08,g*1.08,b*1.08));
      } else if (kind==="dust") {
        // Billowing dust: a thick core with a soft rim that spreads out.
        const [r,g,b]=p.tint ?? [168,158,140];
        const fade=1-t*.3;
        emit(p.x,p.y,p.z,t<.3?"@":t<.55?"%":":",rgb(r*fade*.94,g*fade*.94,b*fade*.94));
        const radius=.14+t*.5, ring=t<.4?7:t<.75?5:3;
        for (let i=0;i<ring;i++) {
          const a=p.seed*1.3+i*Math.PI*2/ring, k=.5+.5*((p.seed*5+i*7)%6)/5;
          const glyph=t<.35?(i%2?"%":"&"):t<.7?(i%2?":":"%"):(i%2?".":":");
          const shade=fade*(.9+.1*((i+p.seed)%3)/2);
          emit(p.x+Math.cos(a)*radius*k,p.y+Math.sin(a)*radius*k,p.z+(Math.sin(a*2.3)*.5+.3)*radius*.8,glyph,rgb(r*shade,g*shade,b*shade));
        }
      } else if (kind==="ember") {
        const hot=1-t;
        emit(p.x,p.y,p.z,t<.5?"'":".",rgb(255,120+110*hot,40+60*hot));
      } else if (kind==="chip") {
        const [r,g,b]=p.tint;
        emit(p.x,p.y,p.z,p.settled?".":"`",rgb(r*.7,g*.7,b*.7));
      } else {
        const [r,g,b]=p.material.color;
        const k=p.settled?.7:.92;
        emit(p.x,p.y,p.z,p.settled?(p.glyph==="'"?",":"."):p.glyph,rgb(r*k,g*k,b*k));
      }
    }
  }

  // ------------------------------------------------------------- models
  const fine=color=>({color,texture:"fine"});
  const red=fine([196,46,38]), tape=fine([38,36,34]), fuseCord=fine([214,196,150]), timber=fine([150,108,66]);
  const timberDark=fine([104,74,46]), stencil=fine([214,52,40]);
  // A lit bundle: three red sticks, black tape, a short fuse that burns down.
  function chargeModel(charge,now) {
    if (charge.afloat) {
      // Floating on its side, rocking in the swell, the fuse still fizzing.
      const mesh=[], {x,y}=charge, roll=calm?0:Math.sin(now*2.6+charge.id), yaw=charge.id*1.7+(calm?0:Math.sin(now*.8)*.3);
      const c=Math.cos(yaw), s=Math.sin(yaw), h=.07+.025*roll;
      for (const k of [-1,0,1]) box(mesh,x-s*k*.13,y+c*k*.13,0,.44,.12,h+(k===0?.03:0),red,1,yaw);
      box(mesh,x,y,0,.08,.44,h+.05,tape,1,yaw);
      const left=Math.max(0,charge.fuse/floatFuse);
      box(mesh,x+c*.2,y+s*.2,h,.04,.04,.04+.1*left,fuseCord,1);
      return mesh;
    }
    const mesh=[], {x,y}=charge, z=charge.flight?charge.z:0;
    const spin=charge.flight?now*14:0, c=Math.cos(spin), s=Math.sin(spin);
    for (const [dx,dy] of [[-.09,0],[.09,0],[0,.1]]) box(mesh,x+dx*c-dy*s,y+dx*s+dy*c,z+.02,.14,.14,.42,red,1,spin);
    box(mesh,x,y+.03,z+.2,.36,.3,.07,tape,1,spin);
    const left=Math.max(0,charge.fuse/fuseTime);
    box(mesh,x+.05,y+.02,z+.44,.04,.04,.06+.16*left,fuseCord,1);
    return mesh;
  }
  // A supply crate that refills the bag.
  function crateModel(depot,now) {
    const mesh=[], {x,y}=depot;
    box(mesh,x,y,.02,.82,.62,.5,timber,1);
    for (const dz of [.05,.42]) box(mesh,x,y,dz,.86,.66,.05,timberDark,1);
    box(mesh,x,y,.24,.84,.64,.1,stencil,1);
    for (const [dx,dy] of [[-.12,-.05],[0,-.05],[.12,-.05]]) box(mesh,x+dx,y+dy,.52,.1,.1,.34,red,1);
    box(mesh,x,y-.05,.62,.38,.14,.05,tape,1);
    return mesh;
  }
  function model(actor,now) { return actor.type==="crate" ? crateModel(actor,now) : chargeModel(actor,now); }
  // Supply crates: Brodosplit and the Sv. Kajo cement works.
  const depotList=new Map();
  function depots(area) {
    if (!depotList.has(area)) {
      const list=[];
      if (typeof Split!=="undefined" && area===Split) {
        list.push({type:"crate",prop:true,area,x:38.5,y:-99.5,name:"Brodosplit"},
          {type:"crate",prop:true,area,x:123.5,y:Stretch.y(-130.5),name:"Cementara Sv. Kajo"});
      }
      for (const [x,y,name] of area.tntCrates ?? []) list.push({type:"crate",prop:true,area,x,y,name});
      depotList.set(area,list);
    }
    return depotList.get(area);
  }

  const known=type=>kindOfType.has(type);
  return {hold,release,rebuild,unblock,chip,clear,soft,crushable,breakawayAt,breakawayType,kinds,kindOf,known,fuseTime,floatFuse,wetAt,radius,bagSize,attach,stateOf,infoOf,statsOf,plan,pose,posed,sinkPoint,splash,hydrantSpray,sunkAt,rumble,ruinRise,riseOf,blast,crash,rubbleTiles,blocksVehicles,parkedVehicle,strikeTop,ruinShape,groundHeight,
    airContact,surfaceAt,bayState,hitByHelicopter,crush,inZone,scorchBox,shader,place,toss,charges,particles,clouds,collapses,begin,step,finish,flush,reset,damaged,explode,puff,vehicleSmoke,glyphs,
    model,depots,get calm(){return calm;},set calm(v){calm=v;}};
})();
