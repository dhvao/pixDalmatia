"use strict";

(() => {
  const canvas = document.querySelector("#dungeon");
  const ctx = canvas.getContext("2d",{willReadFrequently:true});
  const minimap = document.querySelector("#minimap");
  const mapPanel = document.querySelector(".map-panel");
  const mapToggle = document.querySelector("#map-toggle");
  const mapZoomIn=document.querySelector("#map-zoom-in"), mapZoomOut=document.querySelector("#map-zoom-out");
  let expandedMap=false;
  const chartScales=[.25,.35,.5,.7,1,1.4,2,2.8,4,5.6,8,11.2,16];
  const defaultChartScale=4;
  let mapCenter=null, mapScale=defaultChartScale, mapGesture=null;
  let waypoint=null, waypointNote=null;
  const destinations=document.querySelector("#city-destination");
  const mapContext = minimap.getContext("2d",{willReadFrequently:true});
  const objective = document.querySelector("#objective-text");
  const status = document.querySelector("#character-status");
  const progressNote=document.querySelector("#progress-note");
  const coordinates = document.querySelector("#coordinates");
  const zoomLabel = document.querySelector("#zoom-value");
  const cameraZoomOut=document.querySelector("#camera-zoom-out"), cameraZoomIn=document.querySelector("#camera-zoom-in");
  const cameraZoomValue=document.querySelector("#camera-zoom-value");
  const phoneZoom=window.matchMedia("(max-width: 680px), (pointer: coarse)");
  const minimumZoom=.4;
  const maximumZoom=1.1;
  const startingZoom=1;
  const fullscreen = document.querySelector("#fullscreen");
  const complete = document.querySelector("#complete");
  const stage=canvas.closest("main"), controls=document.querySelector("#controls");
  const replay = document.querySelector("#replay");

  const {axisX,axisY,slope,rise,noise}=World;
  let area=Split;
  const bakedAreas=new Map();
  const terrainPages = new Map();
  const pageColumns=40, pageRows=32;
  const cameraButton = document.querySelector("#camera-lock");
  const mapHelp = document.querySelector("#map-help");
  const waypointPanel=document.querySelector("#map-waypoint"), waypointStatus=document.querySelector("#waypoint-status");
  const camera = { locked:true, x:area.start.x, y:area.start.y };
  let drag = null;
  let edge = {x:0,y:0};
  let ignoreEdge = false;
  let mapCache = null;
  let mapStamp = -Infinity;
  const roomName = document.querySelector("#room-name");
  const playerLabel = document.querySelector("#player-label");
  const player = { ...area.start, angle: -.25, appearance:Wardrobe.read() };
  const simulation=Simulation.create(player,camera,onScreenAt);
  const voyage=Sailing.create(Split);
  const works=Works.create();
  // Testing only: index.html?debug (or #debug) adds debug buttons and starts with €10,000.
  const debugTools=/[?#&]debug\b/.test(location.search+location.hash);
  const playtest=/[?#&]playtest\b/.test(location.search+location.hash);
  // Tests can hold the clock and step the rebuilding by hand (window.rebuilding).
  let simHeld=false;
  const freshSalvage=()=>Object.assign(Salvage.initial(),debugTools && {euros:10000});
  let salvage=freshSalvage();
  const launchPad={...Kastela.orbitalPad,orbitalPad:true};
  const orbitalAction=document.getElementById("orbital-action");
  const resnikSign=document.getElementById("resnik-sign"), resnikRoute=document.getElementById("resnik-route");
  const orbitalHud=document.getElementById("orbital-cinematic");
  const orbitalTelemetry=document.getElementById("orbital-telemetry"), orbitalTitle=document.getElementById("orbital-cinematic-title"), orbitalDetail=document.getElementById("orbital-cinematic-detail");
  const orbitalSkip=document.getElementById("orbital-skip");
  const launchVehicle={orbitalRocket:true};
  let orbitalSequence=null;
  const brokenHydrants=new Map();
  const hydrantBases=new Map(Split.hydrants.map(hydrant=>[hydrant.index,hydrant]));
  const mate={...Salvage.fisherman,salvageNpc:true,citizen:true,fall:.46};
  // Baba Ana sells vegetables just inside the Silver Gate at Pazar. Mirko stands in the auction house (auction.js).
  const ana={x:76.5,y:22.5,name:"Baba Ana · Pazar",salvageNpc:true,vendor:"ana",citizen:true,fall:.46};
  const marketAction=document.querySelector("#market-action");
  const fishermanAction=document.querySelector("#fisherman-action");
  const craneView={x:0,y:0};
  // Swimmers a boat has gone over, and the red water it left (runover.js).
  const runOver=RunOver.create((x,y)=>Split.tile(x,y)==="~");
  const cement=Cementara.create();
  // The Telegrin flag, the saucer and the black hole (blackhole.js).
  const hole=BlackHole.create(Split);
  let craterOnMap=null;
  const cementWorksIndex=Split.objects.findIndex(object=>object.type==="cementWorks");
  const cementStanding=()=>Demolition.infoOf(Demolition.stateOf(Split),cementWorksIndex).status==="standing";
  let ship=voyage.active;
  const traffic=Traffic.create(Split), drive=Traffic.driving(Split);
  let car=drive.car, vehicleDeathAt=Infinity, nextVehicleCheck=0;
  let carSites=[];
  // The bunker in the meadow and the tank it keeps (bunker.js).
  const bunker=Bunker.create(), tank=drive.vehicles.find(vehicle=>vehicle.tank);
  const bunkerSite={bunker:true,x:Bunker.centre.x,y:Bunker.centre.y,z:0};
  const shells=[];
  const bunkerAction=document.querySelector("#bunker-action");
  let sites=[];
  const driveInputs=new Map();
  const pressedDriveInputs=new Map();
  const driveControls=document.querySelector("#drive-controls");
  const recoverAction=document.querySelector("#recover-car");
  const driveButtons=driveControls.querySelectorAll("[data-drive]");
  const driveJoystick=document.querySelector("#drive-joystick");
  const joystickKnob=driveJoystick.querySelector(".joystick-knob");
  const driveStick={id:null,throttle:0,steer:0};
  const boostControls=driveControls.querySelector(".drive-boost");
  const boostMeter=document.querySelector("#boost-charge");
  let pressedDriveStick=null;
  const driveTnt=document.querySelector("#drive-tnt"), driveTntCount=document.querySelector("#drive-tnt-count");
  const vehicleCondition=document.querySelector("#vehicle-condition");
  const roadObstacles=()=>[...traffic.vehicles,...drive.vehicles,...(area===Split?[...Emergency.units,...Construction.vehicles]:[])];
  const parkedObstacles=()=>drive.vehicles.filter(v=>v!==car);
  function markCars() {
    carSites=drive.vehicles.filter(vehicle=>!vehicle.tank).map(vehicle=>{
      const point=drive.doors([],vehicle)[0] || vehicle;
      const name=(vehicle.dealerStock && vehicle.original?"Owned ":"Parked ")+vehicle.name;
      return {name,vehicle,approach:[Math.floor(point.x),Math.floor(point.y)]};
    });
  }
  markCars();
  const trafficGrid={columns:106,rows:92,cellX:2.35,cellY:2.5};
  const tankGrid={columns:156,rows:136,cellX:2.35,cellY:2.5};
  const bunkerGrid={columns:212,rows:172,cellX:2.65,cellY:3.05};
  const tramGrid={columns:156,rows:111,cellX:2.35,cellY:2.5};
  const boatAction=document.querySelector("#boat-action");
  const garageAction=document.querySelector("#garage-action");
  const garageEntrance=document.querySelector("#garage-entrance");
  const garage=document.querySelector("#garage"), garageForm=document.querySelector("#garage-form");
  const garagePreview=document.querySelector("#garage-preview"), garageRepair=document.querySelector("#garage-repair");
  const garageStatus=document.querySelector("#garage-repair-status");
  const garageCondition=document.querySelector("#garage-condition"), garageConditionText=document.querySelector("#garage-condition-text");
  let garageAngle=.52, garageDrag=null;
  const dealership=document.querySelector("#car-dealer"), dealerAction=document.querySelector("#dealer-action");
  const dealerSite=Split.sites.find(site=>site.dealership);
  const yardTask=document.querySelector("#yard-task"), yardAction=document.querySelector("#yard-action");
  const yardHint=document.querySelector("#yard-hint"), craneStep=document.querySelector("#crane-step");
  const debugExplorer=document.querySelector("#debug-explorer");
  const cementTask=document.querySelector("#cement-task"), cementAction=document.querySelector("#cement-action");
  const cementHint=document.querySelector("#cement-hint");
  const flightAction=document.querySelector("#flight-action");
  const heliAction=document.querySelector("#heli-action");
  const doorAction=document.querySelector("#door-action");
  const heliControls=document.querySelector("#heli-controls"), heliAltitude=document.querySelector("#heli-altitude");
  const heliTouch=document.querySelector("#heli-touch");
  const heliStick=heliTouch.querySelector(".heli-stick"), heliLift=heliTouch.querySelector(".heli-lift");
  const touchPilot={id:null,thrust:0,heading:null,lift:0};
  const pilotInputs=new Map();
  let heliCrashView=null;
  const challengeAction=document.querySelector("#challenge-action");
  const giveAction=document.querySelector("#give-action");
  const bossIntro=document.querySelector("#boss-intro"), bossIntroSkip=document.querySelector("#boss-intro-skip");
  const inventoryPanel=document.querySelector("#inventory"), inventoryToggle=document.querySelector("#inventory-toggle");
  const inventoryList=document.querySelector("#inventory-list"), inventoryEmpty=document.querySelector("#inventory-empty");
  const inventoryCount=document.querySelector("#inventory-count");
  const completeNews=document.querySelector("#complete-news");
  const newsDesk=NewsDesk.mount(()=>{
    if(flight || expandedMap || wardrobe.open || garage.open || dealership.open || introEnemy) return false;
    setInventoryOpen(false);
    clearDriveInput(); cancelGesture();
    return true;
  },()=>{ lastDraw=-Infinity; return finished?completeNews:null; });
  let saucerPhoto=null;
  const itemViewer=document.querySelector("#item-viewer"), itemViewerIcon=document.querySelector("#item-viewer-icon");
  const itemViewerName=document.querySelector("#item-viewer-name"), itemViewerDesc=document.querySelector("#item-viewer-desc");
  let introEnemy=null, inventoryKey="";
  const departureSign=document.querySelector("#departure-sign");
  const jet={aircraft:true,...Aviation.departureJet};
  const planeGrid={columns:232,rows:176,cellX:2.65,cellY:3.05};
  const responseGrid={columns:140,rows:110,cellX:2.65,cellY:3.05};
  const canadairGrid={columns:250,rows:190,cellX:2.65,cellY:3.05};
  let flight=null;
  const helm=document.querySelector("#helm"), skillbar=document.querySelector(".skillbar");
  const needle=helm.querySelector("i"), helmHeading=document.querySelector("#helm-heading"), helmCourse=document.querySelector("#helm-course");
  const helmHull=document.querySelector("#helm-hull"), hullWarning=document.querySelector("#hull-warning"), hullVignette=document.querySelector("#hull-vignette");
  const hullWarningTitle=document.querySelector("#hull-warning-title"), hullWarningText=document.querySelector("#hull-warning-text");
  const hullWarningFill=document.querySelector("#hull-warning-fill"), hullWarningRoute=document.querySelector("#hull-warning-route");
  // The explorer's hull bands: a warning at 40%, the alarm at 15%.
  const hullWarn=40, hullCritical=15;
  let hullBand=0;
  const compassPoints=["N","NE","E","SE","S","SW","W","NW"];
  let boarding=false, sailAfterBoard=null, walkAfterLanding=null;
  const shipGrid={columns:84,rows:77,cellX:2.65,cellY:3.25};
  const cruiseGrid={columns:148,rows:108,cellX:4,cellY:4.2};
  const octopusGrid={columns:175,rows:110,cellX:3.9,cellY:3.9};
  const fight = Combat.create(player,Split);
  const battle = fight.state;
  StartingKit.grant(battle.items);
  const skillButtons = Object.fromEntries(Object.keys(Combat.abilities).map(id => [id,{
    button: document.querySelector("#skill-"+id), timer: document.querySelector("#timer-"+id)
  }]));
  const hpText = document.querySelector("#hp-text");
  const hpBar = document.querySelector("#hp-bar");
  let aim = null;
  let chaseTimer = 0;
  const palette = new Map();
  const paper=new Map();
  let sampleSunShadow;
  // Cracks and scorch marks from demolition.js, applied while a damaged
  // rectangle of the scene is re-rasterised (see repaintScene).
  let shadeModifier=null;
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const textures = {
    stone: " ...,,:';-=+",
    brick: "..,::-==++*#",
    cliff: "  ...,,:::|!",
    water: "....-~~~~==",
    grass: ".,''`vii/|",
    earth: ".,:;~-=+",
    brook: "..-~~=~-",
    ashlar: ".,:-=+#", stucco: "....,:;", pavers: ".,:;-+",
    pantile: ",:;~==+", adriatic: "..---~~~=",
    // Ancient Pula's summer meadow and its shore rock.
    meadow: ".,''`:;v\"", rock: ".,:-=+*#",

    fine: ".:-+=*#%@"
  };

  let viewport;
  let still;
  let path = [];
  const paintedActors = [];
  let marker = null;
  let hovered = null;
  let zoom = startingZoom, explorerZoom=null;
  const atExplorerHelm=()=>ship.great && ship.afloat;
  const atGangway=()=>area===Split && !ship.afloat && !car.occupied && !AirResponse.piloted &&
    explorerAtYard() && Salvage.gap(player,Works.gangway)<7;
  const explorerView=()=>atExplorerHelm() || atGangway();
  let lastExplorerView=false;
  const explorerCameraZoom=()=>explorerZoom ?? Math.min(zoom,phoneZoom.matches?.4:.6);
  let finished = false;
  let time = 0;
  let areaEnteredAt = 0;
  let lastTime = 0;
  const frameInterval=1000/60;
  let lastDraw = -Infinity;
  let lastHud = "";
  const unit = 48;
  const world = { cellX: 4.5, cellY: 6.0 };
  const overlay=new Map();
  const hero = { columns: 52, rows: 52, cellX: 2.35, cellY: 3.25 };
  const catGrid={...hero,columns:24,rows:22};
  const actorBuffers=new Map();
  const orbitalGrid={columns:190,rows:268,cellX:3.15,cellY:3.35};
  const monumentGrid={...hero,columns:104,rows:152,cellX:1.8,cellY:2.45};
  // The sphinx is long and leaps: a wider, shallower canvas of its own.
  const sphinxGrid={...monumentGrid,columns:190,rows:150};
  let restingFigures=new WeakMap();
  const keptFigures=new WeakMap();
  let left, top;

  function project(x,y,z=0) {
    const forward = x*axisY + y*axisX;
    return [(x*axisX-y*axisY)*unit-left, (forward*slope-z*rise)*unit-top, forward*rise+z*slope];
  }

  function screenPoint(x,y,z=0) {
    const [u,v] = project(x,y,z);
    return [u*viewport.scale + viewport.dx, v*viewport.scale + viewport.dy];
  }

  function unproject(screenX, screenY, height=.05) {
    const u = ((screenX-viewport.dx)/viewport.scale+left)/unit;
    const v = (((screenY-viewport.dy)/viewport.scale+top)/unit+height*rise)/slope;
    return { x: u*axisX+v*axisY, y: -u*axisY+v*axisX };
  }

  function buffer(grid) {
    const size = grid.columns * grid.rows, depth=new Float32Array(size);
    depth.fill(-Infinity);
    return {depth,glyphs:new Uint8Array(size),colors:new Uint32Array(size)};
  }

  function color(r, g, b) {
    return Math.min(255, Math.max(0, r)) << 16 |
      Math.min(255, Math.max(0, g)) << 8 | Math.min(255, Math.max(0, b));
  }

  function styles(rgb) {
    if (!palette.has(rgb)) {
      const r = rgb >> 16, g = rgb >> 8 & 255, b = rgb & 255;
      palette.set(rgb, [`rgb(${r},${g},${b})`, `rgba(${r},${g},${b},.15)`]);
    }
    return palette.get(rgb);
  }

  function output(target, index, character, rgb) {
    const col = index % world.columns;
    const row = Math.floor(index / world.columns);
    const x = col * world.cellX;
    const y = row * world.cellY;
    const [ink, tint] = styles(rgb);
    if (still.ink(col,row)) {
      if (!paper.has(rgb)) {
        const [r,g,b]=[rgb>>16,rgb>>8&255,rgb&255];
        const [red,green,blue,rBias,gBias,bBias]=area.paperTone;
        const channels=[r*red+rBias,g*green+gBias,b*blue+bBias];
        paper.set(rgb,`rgb(${channels.map(Math.round).join(",")})`);
      }
      target.fillStyle=paper.get(rgb);
      target.fillRect(x,y,world.cellX+.1,world.cellY+.1);
    } else if (character !== 32) {
      target.fillStyle = tint;
      target.fillRect(x, y, world.cellX, world.cellY);
    }
    target.fillStyle = ink;
    target.fillText(String.fromCharCode(character), x + world.cellX / 2, y + world.cellY / 2 + .1);
  }

  function shade(x, y, z, face) {
    const {light: faceLight, upward, edge} = face;
    const ix = Math.floor(x * 17), iy = Math.floor(y * 17), iz = Math.floor(z * 19);
    const grain = noise(ix, iy, iz);
    const material=face.material;
    const variation = .84 + grain * .20;
    let r = 0, g = 0, b = 0;
    const tint = material.color, red = tint[0], green = tint[1], blue = tint[2];
    let lighting = faceLight * variation;
    const texture = material.texture;
    const ramp = textures[texture];
    const density = Math.min(ramp.length - 1, Math.floor((grain * .61 + Math.min(.37, lighting * .24 + r / 400)) * ramp.length));
    let glyph = ramp[density];
    if (material.sculpture) {
      lighting=faceLight*(.965+grain*.07);
      glyph=".,:-=+"[Math.min(5,Math.floor((.35*grain+.62*Math.max(0,faceLight))*5))];
    }
    // Long hair: fine flecks, with the lie of the coat showing through.
    if (material.fur) {
      lighting=faceLight*(.9+grain*.2);
      glyph=grain>.62 ? material.fur : ".,':;`"[Math.floor(grain*9.6)];
    }
    if (material.coastal) {
      const shadow=sampleSunShadow ? sampleSunShadow(x,y,z) : 0;
      lighting=(.32+faceLight*.76)*(.96+grain*.065)*(1-.36*shadow);
      g+=4*shadow; b+=14*shadow;
      if (texture==="ashlar" || texture==="pavers") {
        const course=Math.floor((upward?y:z)/.38);
        const v=(upward?y:z)/.38, u=(upward?x:x+y)/.92+(course%2)*.5;
        if (v-Math.floor(v)<.105 || u-Math.floor(u)<.064) { glyph=upward?".":"-"; lighting*=upward?.87:.82; }
      } else if (texture==="pantile") {
        const rib=Math.cos((x*.78+y*.62)*34);
        glyph=rib>.45?"/":rib<-.45?"'":":";
        lighting*=.94+.16*rib;
      } else if (texture==="adriatic") {
        const wave=Math.sin(x*2.2+y*3.4+1.5*Math.sin(y*.27))+.6*Math.sin(x*.61-y*2.4+Math.cos(x*.5));
        lighting*=.96+wave*.055;
        if (wave>1.11) glyph="~";
      }
    }
    if (texture==="meadow") {
      // Drifts of dry grass and of deep green, and a flower here and there.
      const drift=Math.sin(x*.71+1.8*Math.sin(y*.33))+Math.sin(y*.93-x*.29+1.3*Math.cos(x*.23));
      const clump=Math.sin(x*3.1+y*1.2)*Math.sin(y*2.7-x*.8);
      lighting*=1+drift*.045+clump*.07;
      if (drift>.85) { r+=drift*17-8; g+=8; b-=6; }
      else if (drift<-.9) { r-=10; b+=4; }
      if (grain>.988) { glyph="*"; r+=70; g+=52; b+=drift>0?-10:60; }
    } else if (texture==="rock") {
      const strata=Math.sin((z*2.6+x*.55-y*.4)*5+Math.sin(x*1.7+y*2.3)*1.6);
      lighting*=1+strata*.11;
      if (strata<-.82) glyph=upward?":":"-";
      else if (grain>.83) glyph=upward?"^":"/";
    } else if (texture==="grass" || texture==="brook") {
      const wave=Math.sin(x*2.8+y*1.6)+.55*Math.cos(y*3.3-x*.78);
      lighting*=1+wave*(texture==="grass"?.095:.12);
      if (texture==="brook" && wave>1.18) glyph="~";
    } else if (texture === "stone" && upward) {
      const localX = x - Math.round(x), localY = y - Math.round(y);
      if (Math.abs(localX) < .13 && Math.abs(localY) < .13) glyph = "+";
      else if (Math.abs(localX) < .092) glyph = "/";
      else if (Math.abs(localY) < .092) glyph = "\\";
      if (glyph === "/" || glyph === "\\" || glyph === "+") lighting *= localX > .04 || localY > .04 ? 1.19 : .68;
    } else if (texture === "brick") {
      const course = (z - .09) / .29;
      const mortar = Math.abs(course - Math.round(course));
      if (upward) {
        const capX = Math.abs(x - Math.round(x));
        const capY = Math.abs(y - Math.round(y));
        if (capX < .10 || capY < .10) {
          glyph = capX < capY ? "/" : "\\";
          lighting *= 1.24;
        }
      } else if (mortar < .18) {
        glyph = "-";
        lighting *= .59;
      } else if (grain > .76) {
        glyph = edge;
      }
    } else if (texture === "cliff") {
      lighting *= Math.max(.21, 1 + (z + .19) * .42);
      if (Math.abs((z + .44) % .45) < .10 && grain > .44) glyph = "-";
    }
    const ink = color(quantize(red * lighting + r), quantize(green * lighting + g), quantize(blue * lighting + b));
    return (ink << 8) | glyph.charCodeAt(0);
  }
  function quantize(value) { return Math.round(value / 6) * 6; }

  // `clip` ({c0,r0,c1,r1}, inclusive cells) limits the fill to one rectangle.
  // Every cell is solved on its own, so a clipped redraw matches a full one.
  function triangle(target, a, b, c, va, vb, vc, face, grid, clip) {
    const dxB = b[0] - a[0], dyB = b[1] - a[1];
    const dxC = c[0] - a[0], dyC = c[1] - a[1];
    const determinant = dxB * dyC - dyB * dxC;
    if (Math.abs(determinant) < .0001) return;
    const { cellX, cellY, columns, rows } = grid;
    const minX = Math.max(clip ? clip.c0 : 0, Math.ceil(Math.min(a[0], b[0], c[0]) / cellX - .5));
    const maxX = Math.min(clip ? clip.c1 : columns - 1, Math.floor(Math.max(a[0], b[0], c[0]) / cellX - .5));
    const minY = Math.max(clip ? clip.r0 : 0, Math.ceil(Math.min(a[1], b[1], c[1]) / cellY - .5));
    const maxY = Math.min(clip ? clip.r1 : rows - 1, Math.floor(Math.max(a[1], b[1], c[1]) / cellY - .5));
    if (minY > maxY || minX > maxX) return;
    // Hot loop for every baked and repainted cell: scalars are read once and the
    // three edges are unrolled, with the same arithmetic as before.
    const ax = a[0], ay = a[1], az = a[2], bx = b[0], by = b[1], bz = b[2], cx = c[0], cy = c[1], cz = c[2];
    const va0 = va[0], va1 = va[1], va2 = va[2], vb0 = vb[0], vb1 = vb[1], vb2 = vb[2], vc0 = vc[0], vc1 = vc[1], vc2 = vc[2];
    const depths = target.depth, glyphs = target.glyphs, colors = target.colors;
    for (let row = minY; row <= maxY; row++) {
      const y = (row + .5) * cellY - ay;
      // Visit only the span this row crosses (plus a column of margin); the
      // per-cell test below still decides, so the result is unchanged.
      const rowY = y + ay;
      span.left = Infinity; span.right = -Infinity;
      edgeSpan(rowY, ax, ay, bx, by);
      edgeSpan(rowY, bx, by, cx, cy);
      edgeSpan(rowY, cx, cy, ax, ay);
      const left = span.left, right = span.right;
      const from = left === Infinity ? minX : Math.max(minX, Math.floor(left / cellX - .5) - 1);
      const to = right === -Infinity ? maxX : Math.min(maxX, Math.ceil(right / cellX - .5) + 1);
      const rowStart = row * columns;
      for (let col = from; col <= to; col++) {
        const x = (col + .5) * cellX - ax;
        const wb = (x * dyC - y * dxC) / determinant;
        const wc = (y * dxB - x * dyB) / determinant;
        const wa = 1 - wb - wc;
        if (wa < -.00001 || wb < -.00001 || wc < -.00001) continue;
        const depth = az * wa + bz * wb + cz * wc;
        const index = rowStart + col;
        if (glyphs[index] && depth <= depths[index]) continue;
        const px = va0 * wa + vb0 * wb + vc0 * wc;
        const py = va1 * wa + vb1 * wb + vc1 * wc, pz = va2 * wa + vb2 * wb + vc2 * wc;
        let packed = shade(px, py, pz, face);
        if (shadeModifier) packed = shadeModifier(packed, px, py, pz, face);
        depths[index] = depth;
        glyphs[index] = packed & 255;
        colors[index] = packed >>> 8;
      }
    }
  }
  const span = { left: Infinity, right: -Infinity };
  function edgeSpan(rowY, px, py, qx, qy) {
    if ((rowY < py && rowY < qy) || (rowY > py && rowY > qy)) return;
    if (py === qy) { span.left = Math.min(span.left, px, qx); span.right = Math.max(span.right, px, qx); return; }
    const x = px + (rowY - py) * (qx - px) / (qy - py);
    span.left = Math.min(span.left, x); span.right = Math.max(span.right, x);
  }

  // ---- Region raster with deferred shading ---------------------------------
  // The baked scene is built rectangle by rectangle (a bake chunk, or the cells
  // a blast changed). `triangle` shades every cell that passes the depth test
  // when it is drawn, and a city is drawn back to front over ground that is
  // later covered, so about half of that shading is thrown away. This pass
  // keeps only the winning face and its point for each cell, and shades each
  // cell once at the end. The depth test is the same comparison against the
  // same single-precision values, and `shade` depends only on that point and
  // face, so the result is identical to `raster`. The rectangle must be empty.
  const region={cells:0,depth:null,face:null,x:null,y:null,z:null};
  function regionRoom(cells) {
    if (cells<=region.cells) return;
    region.cells=Math.ceil(cells*1.25);
    region.depth=new Float32Array(region.cells); region.face=new Int32Array(region.cells);
    region.x=new Float64Array(region.cells); region.y=new Float64Array(region.cells); region.z=new Float64Array(region.cells);
  }
  function windowTriangle(k, a, b, c, va, vb, vc, grid, clip) {
    const dxB = b[0] - a[0], dyB = b[1] - a[1];
    const dxC = c[0] - a[0], dyC = c[1] - a[1];
    const determinant = dxB * dyC - dyB * dxC;
    if (Math.abs(determinant) < .0001) return;
    const { cellX, cellY } = grid;
    const minX = Math.max(clip.c0, Math.ceil(Math.min(a[0], b[0], c[0]) / cellX - .5));
    const maxX = Math.min(clip.c1, Math.floor(Math.max(a[0], b[0], c[0]) / cellX - .5));
    const minY = Math.max(clip.r0, Math.ceil(Math.min(a[1], b[1], c[1]) / cellY - .5));
    const maxY = Math.min(clip.r1, Math.floor(Math.max(a[1], b[1], c[1]) / cellY - .5));
    if (minY > maxY || minX > maxX) return;
    const ax = a[0], ay = a[1], az = a[2], bx = b[0], by = b[1], bz = b[2], cx = c[0], cy = c[1], cz = c[2];
    const va0 = va[0], va1 = va[1], va2 = va[2], vb0 = vb[0], vb1 = vb[1], vb2 = vb[2], vc0 = vc[0], vc1 = vc[1], vc2 = vc[2];
    const depths = region.depth, faces = region.face, xs = region.x, ys = region.y, zs = region.z;
    const width = clip.c1 - clip.c0 + 1;
    for (let row = minY; row <= maxY; row++) {
      const y = (row + .5) * cellY - ay;
      const rowY = y + ay;
      let from=minX, to=maxX;
      // Most small faces fit in the span's existing one-cell padding.
      if(maxX-minX>2) {
        span.left = Infinity; span.right = -Infinity;
        edgeSpan(rowY, ax, ay, bx, by);
        edgeSpan(rowY, bx, by, cx, cy);
        edgeSpan(rowY, cx, cy, ax, ay);
        if(span.left!==Infinity) from=Math.max(minX,Math.floor(span.left/cellX-.5)-1);
        if(span.right!==-Infinity) to=Math.min(maxX,Math.ceil(span.right/cellX-.5)+1);
      }
      const rowStart = (row - clip.r0) * width - clip.c0;
      for (let col = from; col <= to; col++) {
        const x = (col + .5) * cellX - ax;
        const wb = (x * dyC - y * dxC) / determinant;
        const wc = (y * dxB - x * dyB) / determinant;
        const wa = 1 - wb - wc;
        if (wa < -.00001 || wb < -.00001 || wc < -.00001) continue;
        const depth = az * wa + bz * wb + cz * wc;
        const index = rowStart + col;
        if (faces[index] >= 0 && depth <= depths[index]) continue;
        depths[index] = depth;
        faces[index] = k;
        xs[index] = va0 * wa + vb0 * wb + vc0 * wc;
        ys[index] = va1 * wa + vb1 * wb + vc1 * wc;
        zs[index] = va2 * wa + vb2 * wb + vc2 * wc;
      }
    }
  }
  // Terrain and actors share the same scratch buffer. Each pass resolves
  // its visible cells before the next mesh reuses the buffer.
  function rasterFaces(mesh,grid,projection,clip) {
    const count=(clip.c1-clip.c0+1)*(clip.r1-clip.r0+1);
    regionRoom(count);
    region.face.fill(-1,0,count);
    for (let k = 0; k < mesh.length; k++) {
      const [va, vb, vc, vd] = mesh[k].vertices;
      const a = projection(...va), b = projection(...vb), c = projection(...vc), d = projection(...vd);
      windowTriangle(k, a, b, c, va, vb, vc, grid, clip);
      windowTriangle(k, a, c, d, va, vc, vd, grid, clip);
    }
  }

  function rasterRegion(target, mesh, grid, projection, clip) {
    const width = clip.c1 - clip.c0 + 1, height = clip.r1 - clip.r0 + 1;
    if (width <= 0 || height <= 0) return;
    rasterFaces(mesh,grid,projection,clip);
    const { depth: depths, face: faces, x: xs, y: ys, z: zs } = region;
    const td=target.depth, ink=target.ink;
    for (let row = 0; row < height; row++) {
      const base=row*width, out=(clip.r0+row-target.y)*Terrain.width+clip.c0-target.x;
      ink.fill(0,out,out+width);
      for (let col = 0; col < width; col++) {
        const k = faces[base + col];
        if (k < 0) continue;
        const px = xs[base + col], py = ys[base + col], pz = zs[base + col];
        let packed = shade(px, py, pz, mesh[k]);
        if (shadeModifier) packed = shadeModifier(packed, px, py, pz, mesh[k]);
        td[out + col] = depths[base + col];
        ink[out + col] = packed;
      }
    }
  }

  function raster(target, mesh, grid = world, projection = project, clip = null) {
    for (const face of mesh) {
      const [va, vb, vc, vd] = face.vertices;
      const a = projection(...va), b = projection(...vb), c = projection(...vc), d = projection(...vd);
      triangle(target, a, b, c, va, vb, vc, face, grid, clip);
      triangle(target, a, c, d, va, vc, vd, face, grid, clip);
    }
  }

  // Draw faces at moved positions while shading them at their original ones,
  // so a falling wall keeps its texture (demolition.js `pose`).
  function rasterMoved(target, faces, positions, grid, projection) {
    for (let k = 0; k < faces.length; k++) {
      if (!positions[k]) continue;
      const face = faces[k], [va, vb, vc, vd] = face.vertices, [pa, pb, pc, pd] = positions[k];
      const a = projection(...pa), b = projection(...pb), c = projection(...pc), d = projection(...pd);
      triangle(target, a, b, c, va, vb, vc, face, grid);
      triangle(target, a, c, d, va, vc, vd, face, grid);
    }
  }

  function textStyle(target, size) {
    target.font = `${size}px "DejaVu Sans Mono", Consolas, monospace`;
    target.textAlign = "center";
    target.textBaseline = "middle";
  }

  function loadWorld() {
    still?.trim(0);
    scene?.clearCache();
    scene?.shadows?.clear();
    const saved=bakedAreas.get(area);
    if(saved) {
      ({left,top,still,scene}=saved);
      Object.assign(world,saved.dimensions);
    } else bakeWorld();
    overlay.clear();
    restingFigures=new WeakMap();
    parkedPictures=new WeakMap();
    paintedActors.length=0;
    terrainPages.clear();
    forgetGround();
    mapCache=null;
    restoreScene();
  }

  function bakeWorld() {
    const geometry=area.build({stream:true});
    Lamps.install(area,geometry);
    left=Infinity; top=Infinity;
    let right=-Infinity, bottom=-Infinity;
    function include(vertices) {
      for(const [x,y,z] of vertices) {
        const u=(x*axisX-y*axisY)*unit, v=((x*axisY+y*axisX)*slope-z*rise)*unit;
        left=Math.min(u,left); right=Math.max(u,right);
        top=Math.min(v,top); bottom=Math.max(v,bottom);
      }
    }
    for(const face of geometry) if(!face.extent) include(face.vertices);
    // Only an object at the outer rim could change the global pixel origin.
    for(const entry of geometry) if(entry.extent) {
      const {x0,x1,y0,y1,z0,z1}=entry.extent;
      if((x0*axisX-y1*axisY)*unit<left || (x1*axisX-y0*axisY)*unit>right ||
         ((x0*axisY+y0*axisX)*slope-z1*rise)*unit<top || ((x1*axisY+y1*axisX)*slope-z0*rise)*unit>bottom)
        for(const face of entry.build()) include(face.vertices);
    }
    left-=unit; top-=unit;
    world.columns=Math.ceil((right+unit-left)/world.cellX);
    world.rows=Math.ceil((bottom+unit-top)/world.cellY);
    const packStart=performance.now();
    scene=Scene.pack(area,geometry,world,project,measure);
    scene.shadows=area.sunShadows?.(scene.casters);
    if(area===Split) scene.swimmers=Split.objects.flatMap(o=>o.people ?? []);
    demolitionStats.pack=performance.now()-packStart;
    still=Terrain.create(world,bakeChunk);
    bakedAreas.set(area,{left,top,still,scene,dimensions:{columns:world.columns,rows:world.rows}});
    Demolition.attach(area,scene.objectFaces);
  }

  // First draw, a return after eviction and a local edit use the same faces,
  // lighting and damage. Empty stretches of sea need no backing arrays.
  function bakeChunk(tile,clip) {
    const list=scene.visible(clip);
    if(!tile.ink) {
      if(!list.length) return 0;
      tile.ink=new Uint32Array(Terrain.width*Terrain.height);
      tile.depth=new Float32Array(tile.ink.length);
    }
    sampleSunShadow=scene.shadows;
    shadeModifier=Demolition.shader(area);
    if(area===Split) shadeModifier=BlackHole.shader(hole,shadeModifier);
    rasterRegion(tile,list,world,project,clip);
    sampleSunShadow=null; shadeModifier=null;
    return list.length;
  }
  function ensureBaked(c0,r0,c1,r1) {
    still.ensure(c0,r0,c1,r1);
  }

  // putImageData copies the pixels. Only the canvas has to live for the
  // lifetime of a page, so all full-size pages can share one staging buffer.
  let pagePixels;
  function terrainPage(col0,row0,cols,rows,page=null) {
    if(!page) page=document.createElement("canvas");
    if(page.width!==cols*stampW) page.width=cols*stampW;
    if(page.height!==rows*stampH) page.height=rows*stampH;
    const g=page.getContext("2d",{willReadFrequently:true});
    const regular=cols===pageColumns && rows===pageRows;
    let pixels=regular && pagePixels;
    if(pixels) pixels.rgba.fill(0);
    else {
      const image=g.createImageData(page.width,page.height);
      pixels={image,rgba:new Uint32Array(image.data.buffer)};
      if(regular) pagePixels=pixels;
    }
    const {image,rgba}=pixels;
    for (let row=0;row<rows;row++) for (let col=0;col<cols;col++) {
      const word=still.ink(col0+col,row0+row);
      if(!word) continue;
      const stamp=glyphStamp(word&255,word>>>8,"terrain");
      copyStamp(rgba,row*stampH*page.width+col*stampW,page.width,stamp);
    }
    g.putImageData(image,0,0);
    return page;
  }

  // Crop the baked terrain rather than the viewport, so a collapse outside
  // the player's camera still gets a photograph of the actual damage.
  function newsPhoto({x,y,z=0,span=17,caption,mesh=null}) {
    const [u,v]=project(x,y,z);
    const cols=Math.min(world.columns,Math.ceil(span*unit/world.cellX));
    const rows=Math.min(world.rows,Math.ceil(cols*world.cellX*300/(576*world.cellY)));
    const c0=Math.max(0,Math.min(world.columns-cols,Math.round(u/world.cellX-cols/2)));
    const r0=Math.max(0,Math.min(world.rows-rows,Math.round(v/world.cellY-rows/2)));
    ensureBaked(c0,r0,c0+cols-1,r0+rows-1);
    const photo=document.createElement("canvas");
    photo.width=576; photo.height=300;
    const g=photo.getContext("2d",{willReadFrequently:true});
    g.fillStyle=area.background || "#28404a";
    g.fillRect(0,0,photo.width,photo.height);
    g.imageSmoothingEnabled=false;
    if(cols<=260) g.drawImage(terrainPage(c0,r0,cols,rows),0,0,photo.width,photo.height);
    else drawOverview(g,c0,r0,cols,rows,0,0,photo.width,photo.height);
    if(mesh) {
      const grid={...world,columns:cols,rows}, pixels=buffer(grid);
      raster(pixels,mesh,grid,(x,y,z)=>{
        const [u,v,depth]=project(x,y,z);
        return [u-c0*world.cellX,v-r0*world.cellY,depth];
      });
      const layer=document.createElement("canvas");
      layer.width=cols; layer.height=rows;
      const brush=layer.getContext("2d",{willReadFrequently:true}), image=brush.createImageData(cols,rows);
      for(let i=0;i<pixels.glyphs.length;i++) {
        if(!pixels.glyphs[i]) continue;
        const rgb=pixels.colors[i], p=i*4;
        image.data[p]=rgb>>16;
        image.data[p+1]=rgb>>8&255;
        image.data[p+2]=rgb&255;
        image.data[p+3]=255;
      }
      brush.putImageData(image,0,0);
      g.drawImage(layer,0,0,photo.width,photo.height);
    }
    return {src:photo.toDataURL("image/jpeg",.81),caption};
  }

  // The visible stretch of world, in the canvas coordinates the city is drawn in.
  function viewBounds() {
    const {scale,dx,dy,width,height}=viewport;
    return {u0:-dx/scale,v0:-dy/scale,u1:(width-dx)/scale,v1:(height-dy)/scale};
  }

  const yardView=YardView.create({project,raster,buffer,paintFigure,sceneDepth,unit,world,radarHead:Works.radarHead});
  const liner=Liner.create({project,viewBounds,raster,buffer,unit,world,glyphStamp:(...a)=>glyphStamp(...a),
    copyStamp:(...a)=>copyStamp(...a),stampW:6,stampH:8,sign,blob:(...a)=>blob(...a),
    rgbOf:(r,g,b)=>rgbOf(r,g,b),visible:(x,y,m)=>onScreenAt(x,y,m)});
  // She is part of the map: walkable deck, solid to boats.
  liner.stamp(Split); voyage.refresh(Liner.X,Liner.Y);
  // How high the walking surface stands: heaped rubble, or the liner's deck.
  // Built-up floors: the liner's decks in Split, the terraced hill of ancient Pula.
  const floorAt=(a,x,y)=>a===Split?liner.height(x,y):a.elevation?.(x,y) ?? 0;
  const groundAt=(a,x,y)=>Math.max(Demolition.groundHeight(a,x,y),floorAt(a,x,y));
  // The ground is kept at screen resolution (ground.js). `arenaShade` is how far
  // the world outside Pula's Arena is darkened, and it is painted into the ground.
  const ground=Ground.create(), pageSea=new Map();
  const realmOpen=(x,y)=>"pqsx".includes(RomanSplit.tile(x,y));
  // Has the monster risen for good? Then its cracks are part of the floor.
  const scarred=()=>area===RomanSplit && risen && !reveal && bout.state.stage==="realm" && Boolean(Boss.art.scars);
  let arenaShade=0;
  function forgetGround() { ground.reset(); pageSea.clear(); }
  // Cells changed: repaint them, and look again for sea showing through.
  function groundChanged({c0,r0,c1,r1}) {
    const pagesAcross=Math.ceil(world.columns/pageColumns);
    for(let py=Math.floor(r0/pageRows);py<=Math.floor(r1/pageRows);py++)
      for(let px=Math.floor(c0/pageColumns);px<=Math.floor(c1/pageColumns);px++) pageSea.delete(py*pagesAcross+px);
    if(!viewport) return;
    const k=viewport.dpr*viewport.scale;
    ground.invalidate(Math.floor(c0*world.cellX*k)-2,Math.floor(r0*world.cellY*k)-2,
      Math.ceil((c1+1)*world.cellX*k)+2,Math.ceil((r1+1)*world.cellY*k)+2);
  }
  // The screen in ground pixels, and the pages that cover it and its margin.
  function groundView() {
    const k=viewport.dpr*viewport.scale;
    const x=-Math.round(viewport.dpr*viewport.dx), y=-Math.round(viewport.dpr*viewport.dy);
    const {width,height}=canvas, m=ground.margin;
    const w=pageColumns*world.cellX*k, h=pageRows*world.cellY*k;
    // At the widest view a glyph is narrower than two CSS pixels.
    const overview=area===Split && viewport.scale*unit/viewport.base<=minimumZoom+.005;
    return {k,x,y,width,height,w,h,overview,
      x0:Math.floor((x-m)/w),y0:Math.floor((y-m)/h),x1:Math.ceil((x+width+m)/w),y1:Math.ceil((y+height+m)/h)};
  }
  let warming=false;
  function warmBorder() {
    if(warming || !still.pending || !window.requestIdleCallback) return;
    warming=true;
    requestIdleCallback(deadline=>{
      warming=false;
      if(still?.pending && deadline.timeRemaining()>4 && !Salvage.underwater(salvage.phase)) still.warm();
    });
  }
  function prepareGround(view) {
    const pagesAcross=Math.ceil(world.columns/pageColumns), pagesDown=Math.ceil(world.rows/pageRows);
    const x0=Math.max(0,view.x0), y0=Math.max(0,view.y0), x1=Math.min(pagesAcross,view.x1), y1=Math.min(pagesDown,view.y1);
    const sx=world.cellX*view.k, sy=world.cellY*view.k, m=ground.margin;
    // The overview reads individual cells and its screen margin already covers
    // the edge figures. Detailed views also need complete outer glyph pages.
    const padX=view.overview ? m : m+view.w, padY=view.overview ? m : m+view.h;
    still.view(Math.floor((view.x-padX)/sx),Math.floor((view.y-padY)/sy),
      Math.ceil((view.x+view.width+padX)/sx)-1,Math.ceil((view.y+view.height+padY)/sy)-1);
    warmBorder();
    if(view.overview) return;
    const missing=[], cx=view.x+view.width/2, cy=view.y+view.height/2;
    for (let py=y0;py<y1;py++) for (let px=x0;px<x1;px++) {
      const key=py*pagesAcross+px, page=terrainPages.get(key);
      if(page===undefined) {
        // A page lies wholly inside one terrain tile. Open sea can be
        // remembered without allocating a blank 240 x 256 canvas.
        if(!still.hasPixels(px*pageColumns,py*pageRows)) terrainPages.set(key,null);
        else missing.push([px,py,Math.hypot((px+.5)*view.w-cx,(py+.5)*view.h-cy)]);
        continue;
      }
      // Re-insert so the least recently drawn pages are the ones evicted.
      terrainPages.delete(key); terrainPages.set(key,page);
    }
    // A rapid drag, zoom or map jump can expose hundreds of pages in a single
    // frame. A stand-in is hard to tell from the real page, so the budget is small.
    missing.sort((a,b)=>a[2]-b[2]);
    const limit=Math.max(160,(x1-x0+4)*(y1-y0+4));
    let spent=0;
    for (const [px,py] of missing) {
      if (spent>=2 && !hurry) break;
      const began=performance.now(), col=px*pageColumns, row=py*pageRows;
      const cols=Math.min(pageColumns,world.columns-col), rows=Math.min(pageRows,world.rows-row);
      // All visible pages were moved to the back above. Recycle the
      // oldest offscreen canvas as the camera moves through the city.
      let spare=null;
      if(terrainPages.size>=limit) {
        const oldest=terrainPages.keys().next().value;
        spare=terrainPages.get(oldest);
        terrainPages.delete(oldest);
      }
      terrainPages.set(py*pagesAcross+px,terrainPage(col,row,cols,rows,spare));
      groundChanged({c0:col,r0:row,c1:col+cols-1,r1:row+rows-1});
      spent+=performance.now()-began;
    }
    if(area!==Pula) hurry=false;
    while (terrainPages.size>limit) terrainPages.delete(terrainPages.keys().next().value);
  }
  // Does the sea show anywhere on this page? Beneath solid cloud it does not.
  function seaOnPage(px,py) {
    const pagesAcross=Math.ceil(world.columns/pageColumns);
    const col=px*pageColumns, row=py*pageRows;
    if(px<0 || py<0 || col>=world.columns || row>=world.rows) return !area.seaHidden;
    const key=py*pagesAcross+px;
    let sea=pageSea.get(key);
    if(sea!==undefined) return sea;
    sea=false;
    for(let r=row;r<row+pageRows && !sea;r++) for(let c=col;c<col+pageColumns;c++) {
      if(c<world.columns && r<world.rows && still.ink(c,r)) continue;
      if(area.seaHidden) {
        const u=((c+.5)*world.cellX+left)/unit, v=((r+.5)*world.cellY+top)/unit/slope;
        if(area.seaHidden(u*axisX+v*axisY,-u*axisY+v*axisX)) continue;
      }
      sea=true; break;
    }
    pageSea.set(key,sea);
    return sea;
  }
  // The stretches of the view where water can be seen, or null where none can.
  function seaPath(view) {
    const w=pageColumns*world.cellX, h=pageRows*world.cellY, path=new Path2D();
    const end=Math.ceil((view.x+view.width)/view.w);
    let any=false;
    for(let py=Math.floor(view.y/view.h);py<Math.ceil((view.y+view.height)/view.h);py++) {
      let from=null;
      for(let px=Math.floor(view.x/view.w);px<=end;px++) {
        const sea=px<end && seaOnPage(px,py);
        if(sea && from===null) from=px;
        if(!sea && from!==null) { path.rect(from*w-.5,py*h-.5,(px-from)*w+1,h+1); from=null; any=true; }
      }
    }
    return any ? path : null;
  }
  // Paint one stretch of the ground; `g` shows ground pixels from (gx,gy).
  function paintGround(g,gx,gy,x0,y0,x1,y1,view) {
    const {k,w,h}=view, pagesAcross=Math.ceil(world.columns/pageColumns);
    if(view.overview) {
      const sx=world.cellX*k, sy=world.cellY*k;
      const c0=Math.max(0,Math.floor(x0/sx)), r0=Math.max(0,Math.floor(y0/sy));
      const c1=Math.min(world.columns,Math.ceil(x1/sx)), r1=Math.min(world.rows,Math.ceil(y1/sy));
      if(c1>c0 && r1>r0) {
        g.imageSmoothingEnabled=false;
        g.setTransform(sx,0,0,sy,-gx,-gy);
        // A single projection keeps its pixels aligned when the cache fills a new strip.
        drawOverview(g,c0,r0,c1-c0,r1-r0,c0,r0,c1-c0,r1-r0);
      }
      return;
    }
    const px1=Math.min(pagesAcross,Math.ceil(x1/w)), py1=Math.min(Math.ceil(world.rows/pageRows),Math.ceil(y1/h));
    for (let py=Math.max(0,Math.floor(y0/h));py<py1;py++) for (let px=Math.max(0,Math.floor(x0/w));px<px1;px++) {
      const col=px*pageColumns, row=py*pageRows;
      const cols=Math.min(pageColumns,world.columns-col), rows=Math.min(pageRows,world.rows-row);
      // Adjacent pages must meet on the same pixel, at any zoom.
      const ax=Math.round(px*w), ay=Math.round(py*h);
      const bx=Math.round((col+cols)*world.cellX*k), by=Math.round((row+rows)*world.cellY*k);
      const page=terrainPages.get(py*pagesAcross+px);
      if(page===null) continue;
      if (page) { g.imageSmoothingEnabled=true; g.drawImage(page,ax-gx,ay-gy,bx-ax,by-ay); }
      else { g.imageSmoothingEnabled=false; drawOverview(g,col,row,cols,rows,ax-gx,ay-gy,bx-ax,by-ay); }
    }
    if(area!==Pula && area!==RomanSplit) return;
    g.imageSmoothingEnabled=true;
    g.setTransform(k,0,0,k,-gx,-gy);
    const rect={x:x0/k,y:y0/k,w:(x1-x0)/k,h:(y1-y0)/k};
    if(area===RomanSplit) {
      Rift.wash(g,RomanSplit,project,rect);
      if(view.scarred) Boss.art.scars(g,{project,unit,open:realmOpen},colossusPose());
      return;
    }
    PulaClouds.bank(g,project(0,0,0),rect);
    if(view.shade>.01) {
      // Four thin veils, each starting a little further out: a soft edge.
      const {arena}=PulaPlan, [u,v]=project(arena.x,arena.y,0);
      g.fillStyle=`rgba(12,8,28,${.22*view.shade})`;
      for(let i=0;i<4;i++) {
        const veil=new Path2D();
        veil.rect(rect.x,rect.y,rect.w,rect.h);
        veil.ellipse(u,v-unit*4.2,unit*(26.8+i*.8),unit*(20+i*.8),0,0,Math.PI*2);
        g.fill(veil,"evenodd");
      }
    }
  }
  // A picture kept at screen resolution, its corner at (u,v) of the drawing:
  // set on a whole pixel and copied, not resampled. `k` is the scale it was made at.
  function copyKept(image,u,v,k) {
    const m=ctx.getTransform();
    if(Math.abs(m.a-k)>1e-6) { ctx.drawImage(image,u,v,image.width/k,image.height/k); return; }
    ctx.setTransform(1,0,0,1,Math.round(m.e+u*m.a),Math.round(m.f+v*m.d));
    ctx.drawImage(image,0,0);
    ctx.setTransform(m);
  }
  function drawGround(view) {
    view.key=`${view.k}|${view.shade}|${view.scarred}`;
    ground.draw(ctx,view,(g,gx,gy,x0,y0,x1,y1)=>paintGround(g,gx,gy,x0,y0,x1,y1,view));
  }

  // ---------------------------------------------------------------------------
  // Destructible scenery (demolition.js). The baked mesh is kept in packed form
  // (Float64 vertices, so a redraw reproduces the bake exactly) with each face's
  // owning object and its cell rectangle. A crash, a blast or a collapse then
  // re-rasterises only the rectangle it touched: faces that fell are hidden,
  // the parts that stand are drawn as clipped pieces, the ruin as extra faces.
  let scene=null;
  const demolitionStats={pack:0,repaints:0,lastRepaint:0,lastShadow:0,lastCells:0,lastFaces:0,layer:0};
  function objectHeight(index) {
    const faces=scene.objectFaces(index);
    if(!faces.length) return 1;
    let height=0;
    for(const face of faces) for(const p of face.vertices) height=Math.max(height,p[2]);
    return Math.max(0,height-(area.objects[index].z || 0));
  }
  // Cell rectangle and sun-space bounds of a face that is not in the packed mesh.
  function measure(face) {
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity,s0=Infinity,s1=-Infinity,t0=Infinity,t1=-Infinity,casts=false;
    for (const [x,y,z] of face.vertices) {
      const [u,v]=project(x,y,z);
      u0=Math.min(u0,u); u1=Math.max(u1,u); v0=Math.min(v0,v); v1=Math.max(v1,v);
      s0=Math.min(s0,x+.72*z); s1=Math.max(s1,x+.72*z); t0=Math.min(t0,y-.36*z); t1=Math.max(t1,y-.36*z);
      if (z>=.24) casts=true;
    }
    face.box=[Math.ceil(u0/world.cellX-.5),Math.ceil(v0/world.cellY-.5),Math.floor(u1/world.cellX-.5),Math.floor(v1/world.cellY-.5)];
    face.sun=casts?[s0,t0,s1,t1]:null;
    return face;
  }
  const emptyRect=()=>({c0:Infinity,r0:Infinity,c1:-Infinity,r1:-Infinity});
  function grow(rect,c0,r0,c1,r1) {
    rect.c0=Math.min(rect.c0,c0); rect.r0=Math.min(rect.r0,r0); rect.c1=Math.max(rect.c1,c1); rect.r1=Math.max(rect.r1,r1);
    return rect;
  }
  function objectRect(index) {
    let rect=scene.objectRects.get(index);
    if (rect) return rect;
    rect=facesRect(scene.objectFaces(index).map(measure));
    scene.objectRects.set(index,rect);
    return rect;
  }
  function facesRect(faces,rect=emptyRect()) {
    for (const f of faces) grow(rect,...f.box);
    return rect;
  }
  // A world-space box (tiles) as a cell rectangle.
  function worldRect({x0,y0,x1,y1,z0=0,z1=0},rect=emptyRect()) {
    for (const x of [x0,x1]) for (const y of [y0,y1]) for (const z of [z0,z1]) {
      const [u,v]=project(x,y,z), c=Math.floor(u/world.cellX), r=Math.floor(v/world.cellY);
      grow(rect,c,r,c,r);
    }
    return rect;
  }
  // A band of an object's facade (tile-space u = x·axisX − y·axisY), full
  // height, as cells: what a new crack changes.
  function windowRect({index,u0,u1}) {
    const r=objectRect(index), col=u=>Math.floor(project(u/axisX,0,0)[0]/world.cellX);
    return {c0:Math.max(r.c0,col(u0)-1),r0:r.r0,c1:Math.min(r.c1,col(u1)+1),r1:r.r1};
  }
  function growCracks(dirty,result) {
    for (const index of result.cracked) { const r=objectRect(index); grow(dirty,r.c0,r.r0,r.c1,r.r1); }
    // Bands are queued on their own: two hits far apart on a fortress are
    // two narrow redraws, not one across everything between them.
    for (const w of result.windows) queueRepaint(windowRect(w));
    return dirty;
  }
  // Recompute sun shadows for faces whose casters changed, then return the
  // cells whose shading may differ (`receivers`).
  function updateShadows(changed) {
    if(!scene.shadows) return null;
    let s0=Infinity,t0=Infinity,s1=-Infinity,t1=-Infinity;
    for (const f of changed) {
      if (!f.sun) continue;
      s0=Math.min(s0,f.sun[0]); t0=Math.min(t0,f.sun[1]); s1=Math.max(s1,f.sun[2]); t1=Math.max(t1,f.sun[3]);
    }
    if (!(s1>=s0)) return null;
    s0-=.45; t0-=.45; s1+=.45; t1+=.45;
    const started=performance.now();
    scene.shadows.invalidate(s0,t0,s1,t1);
    // A receiver at height z samples x+.72z, y-.36z. Clip long ground
    // ribbons to this sun window before projecting their affected part.
    const receivers=emptyRect(), m=.5;
    for(const f of scene.receivers(s0-m,t0-m,s1+m,t1+m)) {
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      for(const [x,y,z] of f.vertices) {
        x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); z0=Math.min(z0,z); z1=Math.max(z1,z);
      }
      x0=Math.max(x0,s0-m-.72*z1); x1=Math.min(x1,s1+m-.72*z0);
      y0=Math.max(y0,t0-m+.36*z0); y1=Math.min(y1,t1+m+.36*z1);
      if(x1<x0 || y1<y0) continue;
      const r=worldRect({x0,x1,y0,y1,z0,z1}), b=f.box ?? measure(f).box;
      grow(receivers,Math.max(r.c0-1,b[0]),Math.max(r.r0-1,b[1]),Math.min(r.c1+1,b[2]),Math.min(r.r1+1,b[3]));
    }
    demolitionStats.lastShadow=performance.now()-started;
    return receivers.c1>=receivers.c0 ? receivers : null;
  }
  // Re-rasterise one rectangle of the baked scene with every change applied.
  function repaintScene(rect) {
    if (!scene || !(rect.c1>=rect.c0)) return;
    const started=performance.now();
    const c0=Math.max(0,rect.c0-1), r0=Math.max(0,rect.r0-1);
    const c1=Math.min(world.columns-1,rect.c1+1), r1=Math.min(world.rows-1,rect.r1+1);
    if (c1<c0 || r1<r0) return;
    const clip={c0,r0,c1,r1};
    const count=still.repaint(clip);
    const rastered=performance.now();
    groundChanged(clip);
    // Pages on screen are rebuilt now so the change shows this frame; cached
    // pages off screen are dropped and rebuilt when they come into view.
    const view=viewport ? {
      c0:Math.floor(-viewport.dx/viewport.scale/world.cellX),r0:Math.floor(-viewport.dy/viewport.scale/world.cellY),
      c1:Math.ceil((viewport.width-viewport.dx)/viewport.scale/world.cellX),r1:Math.ceil((viewport.height-viewport.dy)/viewport.scale/world.cellY)} : null;
    for (let py=Math.floor(r0/pageRows);py<=Math.floor(r1/pageRows);py++)
      for (let px=Math.floor(c0/pageColumns);px<=Math.floor(c1/pageColumns);px++) {
        const key=py*Math.ceil(world.columns/pageColumns)+px;
        if (!terrainPages.has(key)) continue;
        const col=px*pageColumns, row=py*pageRows;
        const visible=view && col<=view.c1 && col+pageColumns>=view.c0 && row<=view.r1 && row+pageRows>=view.r0;
        if (!visible) { terrainPages.delete(key); continue; }
        ensureBaked(col,row,col+pageColumns-1,row+pageRows-1);
        terrainPages.set(key,terrainPage(col,row,Math.min(pageColumns,world.columns-col),Math.min(pageRows,world.rows-row),terrainPages.get(key)));
      }
    restingFigures=new WeakMap();
    parkedPictures=new WeakMap();
    lastDraw=-Infinity;
    demolitionStats.split=[rastered-started,performance.now()-rastered].map(Math.round);
    scene.dirty=true;
    demolitionStats.repaints++;
    demolitionStats.lastRepaint=performance.now()-started;
    demolitionStats.lastCells=(c1-c0+1)*(r1-r0+1);
    demolitionStats.lastFaces=count;
  }
  // Several charges can go off in one frame: collect their rectangles and
  // redraw each overlapping group once (flushRepaints, end of the step).
  const pendingRepaints=[];
  function queueRepaint(rect) {
    if (rect && rect.c1>=rect.c0) pendingRepaints.push({...rect});
  }
  let staleScenery=null;
  function flushRepaints() {
    const list=pendingRepaints.splice(0);
    for (let merged=true;merged;) {
      merged=false;
      for (let i=0;i<list.length && !merged;i++) for (let j=i+1;j<list.length;j++) {
        const a=list[i], b=list[j];
        if (a.c0>b.c1+2 || b.c0>a.c1+2 || a.r0>b.r1+2 || b.r0>a.r1+2) continue;
        grow(a,b.c0,b.r0,b.c1,b.r1); list.splice(j,1); merged=true; break;
      }
    }
    for (const rect of list) repaintScene(rect);
    if(staleScenery && area.pieces) { scenery.refresh(area,staleScenery); staleScenery=null; }
  }
  function drawOverview(g,col,row,cols,rows,x,y,w,h) {
    still.overview(g,col,row,cols,rows,x,y,w,h,area.paperTone);
  }
  // Rubble tiles: walkable, drivable and drawn on the map.
  function setRubble(tiles) {
    if (!tiles.length || !area.setTiles) return;
    const g=mapCache?.getContext("2d",{willReadFrequently:true});
    if (g) g.fillStyle=area.mapColors.x;
    for (const [x,y] of tiles) {
      area.setTiles(x,y,1,1,"x");
      g?.fillRect(x-area.west,y-area.north,1,1);
    }
    if(area===Split && hole.phase==="after") craterOnMap=null;
    drive.forgetTiles();
    mapStamp=-Infinity;
  }
  // A building starts to fall: hide what falls, keep the stump, recompute
  // its shadow and redraw. The falling part is drawn each frame by drawLayers.
  function beginCollapse(order) {
    const collapse=Demolition.plan(area,order.index,{from:order.from,bays:order.bays});
    collapse.source=order.source;
    if(area===Split && collapse.type==="fireHydrant") brokenHydrants.set(order.index,0);
    const changed=[];
    for(const f of scene.objectFaces(order.index)) {
      const i=f.index;
      if(scene.pieces.has(i) || collapse.hide.has(i)) changed.push(measure(f));
      scene.pieces.delete(i);
    }
    for(const i of collapse.hide) scene.pieces.set(i,(collapse.keep.get(i) ?? []).map(measure));
    for (const list of scene.pieces.values()) for (const f of list) if (f.owner===order.index) changed.push(f);
    for (const f of collapse.ruin) measure(f);
    // Torn ends left on bays that are falling now come down with them.
    const torn=scene.extras.filter(f=>f.torn?.fallen);
    if (torn.length) {
      for(let i=scene.extras.length-1;i>=0;i--) if(scene.extras[i].torn?.fallen) scene.extras.splice(i,1);
      changed.push(...torn);
    }
    const rect=objectRect(order.index);
    const receivers=updateShadows(changed);
    const dirty=grow(emptyRect(),rect.c0,rect.r0,rect.c1,rect.r1);
    if (torn.length) { const r=facesRect(torn); grow(dirty,r.c0,r.r0,r.c1,r.r1); }
    if (receivers) grow(dirty,receivers.c0,receivers.r0,receivers.c1,receivers.r1);
    // Under reduced motion the building is replaced by its ruin next frame.
    if (motionPreference.matches) collapse.duration=.05;
    if(restoringProgress) {
      if(area===Split) AirResponse.losePad(collapse.type);
      commitRuin(collapse,Demolition.finish(collapse));
      return dirty;
    }
    if(progressStore) rememberCollapse(order);
    Demolition.begin(collapse);
    reportCollapse(collapse,order.index,order.from);
    const size=Math.min(1,(collapse.H+Math.sqrt((collapse.base.x1-collapse.base.x0)*(collapse.base.y1-collapse.base.y0)))/14);
    shakeAt(collapse.centre.x,collapse.centre.y,2+size*8);
    return dirty;
  }
  // The collapse has landed: bake the ruin (and settled bricks) in for good.
  function commitRuin(collapse,ruin) {
    ruin=ruin.filter(f=>!f.torn?.fallen);
    for (const f of ruin) { f.unlit=true; f.site=collapse.index; measure(f); }
    scene.extras.push(...ruin);
    if(area===Split) addSite(collapse.index,collapse.kind,collapse.H);
    const receivers=updateShadows(ruin);
    const rect=facesRect(ruin);
    if (receivers) grow(rect,receivers.c0,receivers.r0,receivers.c1,receivers.r1);
    queueRepaint(rect);
    if(area.pieces) staleScenery=staleScenery ? grow(staleScenery,rect.c0,rect.r0,rect.c1,rect.r1) : {...rect};
    setRubble(Demolition.rubbleTiles(collapse));
    if (collapse.kind==="sink") freeHull(collapse);
    if(!restoringProgress) recordRuin(collapse);
  }
  // --- Clearing up and building again (dist/construction.js) -------------------
  function addSite(index,kind,H) {
    const o=Split.objects[index];
    if(o.helper || /^karepovac/.test(o.type) || kind==="none") return;
    Construction.add(index,o,H ?? objectHeight(index),kind);
  }
  // Redraw after a site's faces changed.
  function redrawSite(faces) {
    if(!faces.length) return;
    const receivers=updateShadows(faces), rect=facesRect(faces);
    if(receivers) grow(rect,receivers.c0,receivers.r0,receivers.c1,receivers.r1);
    queueRepaint(rect);
    flushRepaints();
  }
  const middle=face=>{
    let x=0,y=0,z=0;
    for(const p of face.vertices) { x+=p[0]; y+=p[1]; z+=p[2]; }
    const n=face.vertices.length;
    return {x:x/n,y:y/n,z:z/n};
  };
  // Everything a ruin left standing or lying: the wreckage and any stumps.
  function remains(index) {
    const out=scene.extras.filter(f=>f.site===index).map(face=>({face}));
    for(const f of scene.objectFaces(index))
      for(const face of scene.pieces.get(f.index) ?? []) out.push({face,key:f.index});
    return out;
  }
  function removeRemains(list) {
    const gone=new Set(list.map(e=>e.face));
    let kept=0;
    for(const face of scene.extras) if(!gone.has(face)) scene.extras[kept++]=face;
    scene.extras.length=kept;
    for(const key of new Set(list.map(e=>e.key))) {
      if(key===undefined || !scene.pieces.has(key)) continue;
      scene.pieces.set(key,scene.pieces.get(key).filter(f=>!gone.has(f)));
    }
    return list.map(e=>e.face.box?e.face:measure(e.face));
  }
  // Hide whatever of the object is still in the picture.
  function blank(index) {
    const faces=removeRemains(remains(index));
    for(const f of scene.objectFaces(index)) {
      if(!scene.pieces.has(f.index)) faces.push(measure(f));
      scene.pieces.set(f.index,[]);
    }
    return faces;
  }
  // --- Rubble goes a little at a time, never in a slab -------------------------
  // A big face cut into small quads, which look the same until they are taken.
  function crumble(face) {
    const [a,b,c,d]=face.vertices, span=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
    let nu=Math.ceil(Math.max(span(a,b),span(d,c))) || 1, nv=Math.ceil(Math.max(span(b,c),span(a,d))) || 1;
    while(nu*nv>64) { if(nu>nv) nu--; else nv--; }
    if(nu*nv<2) return [face];
    const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t), at=(s,t)=>mix(mix(a,b,s),mix(d,c,s),t);
    const out=[];
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++)
      out.push(measure({...face,vertices:[at(i/nu,j/nv),at((i+1)/nu,j/nv),at((i+1)/nu,(j+1)/nv),at(i/nu,(j+1)/nv)]}));
    return out;
  }
  // All that is left of a site, stumps included, as loose chunks. Looks no
  // different until they start to go.
  function loosen(index) {
    loosened.add(index);
    // Paint on the ground (a pitch, a track, a forecourt) is not rubble.
    const flat=groundOf(index);
    for(const f of scene.objectFaces(index)) {
      if(flat.has(f.index)) { if(scene.pieces.has(f.index)) { scene.pieces.delete(f.index); scene.dirtyGround.push(measure(f)); } }
      else if(!scene.pieces.has(f.index)) scene.pieces.set(f.index,[measure({...f})]);
    }
    const extras=[];
    for(const face of scene.extras) {
      if(face.site!==index) extras.push(face);
      else for(const part of crumble(face)) extras.push(part);
    }
    scene.extras.length=0;
    for(const face of extras) scene.extras.push(face);
    for(const f of scene.objectFaces(index)) if(!flat.has(f.index)) scene.pieces.set(f.index,scene.pieces.get(f.index).flatMap(crumble));
    if(scene.dirtyGround.length) redrawSite(scene.dirtyGround.splice(0));
    return remains(index).map(e=>({...e,at:middle(e.face),due:Infinity}));
  }
  // Which tiles of a half-cleared wreck still have rubble on them, and putting
  // a freshly restored wreck back to that.
  const loosened=new Set();
  const cellOf=face=>{ const p=middle(face); return Math.floor(p.x)+","+Math.floor(p.y); };
  function leftover(index) {
    return loosened.has(index)?[...new Set(remains(index).map(e=>cellOf(e.face)))]:null;
  }
  function trim(index,cells) {
    const keep=new Set(cells), all=loosen(index);
    redrawSite(removeRemains(all.filter(e=>!keep.has(cellOf(e.face)))));
  }
  function groundOf(index) {
    const out=new Set(), o=Split.objects[index], faces=scene.objectFaces(index);
    const base=o.z ?? 0;
    for(const f of faces) {
      let lo=Infinity, hi=-Infinity;
      for(const p of f.vertices) { lo=Math.min(lo,p[2]); hi=Math.max(hi,p[2]); }
      if(Rebuild.isGround(lo,hi,base)) out.add(f.index);
    }
    return out;
  }
  const grain=(p,seed)=>World.noise(Math.floor(p.x*1.6),Math.floor(p.y*1.6),seed);
  // A skip on open ground near `at`, for rubble with no truck to go in. One
  // already standing within `reach` is used again.
  function skipNear(job,at,toward,clearOf,reach) {
    job.skips ??= [];
    const near=job.skips.find(s=>{ const d=Math.hypot(s.x-at.x,s.y-at.y); return d>=2 && d<=reach; });
    if(near) return near;
    const inSite=p=>job.sites.some(({o})=>p.x>o.x-.9 && p.x<o.x+o.w+.9 && p.y>o.y-.9 && p.y<o.y+o.d+.9);
    const ground=p=>[[0,0],[.85,.5],[-.85,.5],[.85,-.5],[-.85,-.5]].every(([u,v])=>
      siteHooks.open(Math.floor(p.x+u),Math.floor(p.y+v))) && !inSite(p) && clearOf(p) &&
      job.skips.every(s=>Math.hypot(s.x-p.x,s.y-p.y)>2.2);
    let spot=null;
    for(const r of [3,3.8,4.6,5.4]) for(const turn of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,Math.PI]) {
      const p={x:at.x+Math.cos(toward+turn)*r,y:at.y+Math.sin(toward+turn)*r};
      if(!spot && ground(p)) spot=p;
    }
    // Hemmed in: it stands on the cleared part of the site.
    spot ??= {x:at.x+Math.cos(toward)*3,y:at.y+Math.sin(toward)*3};
    const skip={x:spot.x,y:spot.y,angle:Math.round(toward/(Math.PI/2))*Math.PI/2,load:0,cap:0};
    job.skips.push(skip);
    return skip;
  }
  // Where a clean-up crane stands beside its truck, and the patches it lifts
  // away: each a few tiles of wreckage, taken in no tidy order and at no
  // steady beat. Its jib is a fixed length: wreckage beyond it is crawled to.
  function grabPlan(job,rest,truck,centre) {
    // Part of the way from the truck out to its wreckage, so that the jib
    // reaches both where it can.
    const mid={x:rest.reduce((n,e)=>n+e.at.x,0)/rest.length,y:rest.reduce((n,e)=>n+e.at.y,0)/rest.length};
    const far=Math.hypot(mid.x-truck.x,mid.y-truck.y) || 1;
    const reach=Construction.JIB-1;
    const inward=Math.atan2(mid.y-truck.y,mid.x-truck.x), out=Math.max(3.6,Math.min(reach-1,far*.55));
    const clearOf=p=>Construction.vehicles.every(v=>v.state==="parked" || Math.hypot(v.x-p.x,v.y-p.y)>3) &&
      Construction.crews.every(c=>!c.job?.crane || c.job===job || Math.hypot(c.job.crane.x-p.x,c.job.crane.y-p.y)>5);
    const stands=p=>(siteHooks.open(Math.floor(p.x),Math.floor(p.y)) || job.sites.some(({o})=>p.x>o.x && p.x<o.x+o.w && p.y>o.y && p.y<o.y+o.d)) && clearOf(p);
    // The bed of the truck where it will stand while loaded (it may still be
    // backing in). Every grab is swung into it if the jib reaches.
    const lorryTruck=job.truck?.state==="working"?job.truck:null;
    const parked=lorryTruck?.line?{x:lorryTruck.line.to.x,y:lorryTruck.line.to.y,angle:lorryTruck.line.angle}:lorryTruck;
    const bed=parked?{x:parked.x-Math.cos(parked.angle)*.62,y:parked.y-Math.sin(parked.angle)*.62}:null;
    const feeds=p=>Boolean(bed) && Math.hypot(p.x-bed.x,p.y-bed.y)<=Construction.JIB-1.6 && Math.hypot(p.x-bed.x,p.y-bed.y)>=2;
    let crane=null, spare=null;
    for(const radius of [out,out*.75,out*1.25,4]) for(const turn of [0,.35,-.35,.7,-.7,1.2,-1.2,1.9,-1.9]) {
      if(crane) break;
      const p={x:truck.x+Math.cos(inward+turn)*radius,y:truck.y+Math.sin(inward+turn)*radius};
      if(!stands(p)) continue;
      if(!bed || feeds(p)) crane=p; else spare??=p;
    }
    job.crane=crane ?? spare ?? {x:truck.x+Math.cos(inward)*4,y:truck.y+Math.sin(inward)*4};
    const skipFor=mast=>skipNear(job,mast,Math.atan2(truck.y-mast.y,truck.x-mast.x),clearOf,Construction.JIB-1.5);
    const dropFor=mast=>{
      // A margin, so that a truck stopping a little off its mark is still in reach.
      if(bed && Math.hypot(mast.x-bed.x,mast.y-bed.y)<=Construction.JIB-1.4) return {x:bed.x,y:bed.y};
      const skip=skipFor(mast);
      skip.cap++;
      return {x:skip.x,y:skip.y,skip};
    };
    // Patches of about ten square tiles, on a grid nudged off square.
    const patches=new Map();
    for(const e of rest) {
      const x=e.at.x+grain(e.at,11)*1.6, y=e.at.y+grain(e.at,12)*1.6;
      const key=Math.floor((x+y*.35)/3.4)+","+Math.floor((y-x*.35)/3.4);
      let patch=patches.get(key);
      if(!patch) patches.set(key,patch=[]);
      patch.push(e);
    }
    const left=[...patches.values()].map(list=>({list,
      x:list.reduce((n,e)=>n+e.at.x,0)/list.length,y:list.reduce((n,e)=>n+e.at.y,0)/list.length}));
    const beat=Math.max(2.3,Math.min(4.6,75/Math.max(1,left.length)));
    // A crane that comes on the lorry is put together before it lifts.
    const lorry=Construction.crews.find(c=>c.job===job)?.lorry;
    let from=job.crane, at=(lorry?.state==="working"?11:6)+Math.random()*3, mast=job.crane;
    job.grabs=[];
    while(left.length) {
      // One of the handful nearest the last: it wanders, but not to and fro.
      left.sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y));
      const [patch]=left.splice(Math.floor(Math.random()*Math.min(5,left.length)),1);
      // Mostly steady work, now and then a snag that holds it up.
      at+=beat*(.6+Math.random()*.7)+(Math.random()<.12?2.5+Math.random()*3:0);
      // Out of the jib's reach (or right under the mast): it moves up first,
      // the shortest way that brings the patch well inside its swing.
      // It also moves if where it stands cannot swing the load into the truck,
      // to the stand nearest it that reaches both.
      const gap=Math.hypot(patch.x-mast.x,patch.y-mast.y), reaches=gap<=reach && gap>=1.6;
      if(!reaches || (bed && !feeds(mast))) {
        const back=Math.atan2(mast.y-patch.y,mast.x-patch.x);
        let spot=null, best=Infinity, loose=null;
        for(const r of [reach-1.5,reach-3,4]) for(const turn of [0,.4,-.4,.9,-.9,1.6,-1.6,2.4,-2.4,Math.PI]) {
          const p={x:patch.x+Math.cos(back+turn)*r,y:patch.y+Math.sin(back+turn)*r};
          if(!stands(p)) continue;
          loose??=p;
          const d=Math.hypot(p.x-mast.x,p.y-mast.y);
          if(feeds(p) && d<best) { spot=p; best=d; }
        }
        // No stand reaches both: it stays put if it already reaches the patch.
        spot ??= reaches?mast:loose ?? {x:patch.x+Math.cos(back)*(reach-1.5),y:patch.y+Math.sin(back)*(reach-1.5)};
        if(spot!==mast) { at+=Math.hypot(spot.x-mast.x,spot.y-mast.y)/3; mast=spot; }
      }
      for(const e of patch.list) e.due=at+Math.random()*.3;
      job.grabs.push({x:patch.x,y:patch.y,z:.2,t:at,mast,drop:dropFor(mast)});
      from=patch;
    }
  }
  // Send `list` on its way, spreading out from `centre` over `seconds`.
  function release(job,list,centre,seconds) {
    const far=Math.max(1,...list.map(e=>Math.hypot(e.at.x-centre.x,e.at.y-centre.y)));
    for(const e of list)
      e.due=Math.min(e.due,job.clock+Math.hypot(e.at.x-centre.x,e.at.y-centre.y)/far*seconds+grain(e.at,3)*seconds*.3);
  }
  const floorInk=[[150,146,136],[138,134,126]].map(color=>({color,texture:"fine",sculpture:true}));
  const clearing=new Set();
  let peelWait=0;
  // Finishing, revealing and loosening each redraw part of the town. However
  // many sites are busy, they are done in turn, about one a frame.
  const chores=[];
  function stepChores() {
    const started=performance.now();
    while(chores.length && performance.now()-started<4) chores.shift()();
  }
  function stepRubble(dt) {
    if(!clearing.size) return;
    for(const job of clearing) job.clock+=dt;
    if((peelWait-=dt)>0) return;
    const started=performance.now(), changed=[];
    for(const job of clearing) {
      // The excavator crushes its own way through instead of wading.
      const digger=Construction.vehicles.find(v=>v.vehicle==="excavator" && v.state==="working" && Construction.crews[v.crew].job===job);
      const gone=[], kept=[];
      for(const e of job.loose) {
        if(digger && e.at.z<2.6 && Math.hypot(e.at.x-digger.x,e.at.y-digger.y)<1.45) e.due=0;
        (e.due<=job.clock?gone:kept).push(e);
      }
      job.loose=kept;
      if(gone.length) {
        changed.push(...removeRemains(gone));
        // A few of them are seen to go: they hop, and leave dust behind.
        const step=Math.max(1,Math.floor(gone.length/5));
        for(let i=0;i<gone.length;i+=step) {
          const {at}=gone[i], bed=job.truck?.state==="working"?job.truck:null;
          const near=digger && Math.hypot(at.x-digger.x,at.y-digger.y)<4;
          Construction.toss(at,near && bed?{x:(at.x+digger.x)/2,y:(at.y+digger.y)/2,z:at.z}:
            {x:at.x+(grain(at,7)-.5)*1.4,y:at.y+(grain(at,8)-.5)*1.4,z:.05});
          if(i%(step*2)===0) Demolition.puff(Split,at.x,at.y,Math.max(.2,at.z),3,[190,178,158]);
        }
      }
      // Its clock runs on until the crane has made its last swing.
      if(!job.loose.length && !siteHooks.craning(job)) clearing.delete(job);
    }
    redrawSite(changed);
    // Slow machines get fewer, larger steps.
    peelWait=Math.max(.11,(performance.now()-started)/1000*4);
  }
  function raiseHulls(index) {
    const o=Split.objects[index];
    let any=false;
    for(let i=freedHulls.length-1;i>=0;i--) {
      const [place,key,added]=freedHulls[i], x=key%place.width, y=Math.floor(key/place.width);
      if(place!==Split || x<o.x || x>=o.x+o.w || y<o.y || y>=o.y+o.d) continue;
      if(added) place.mooredHulls.delete(key); else place.mooredHulls.add(key);
      freedHulls.splice(i,1); any=true;
    }
    if(any) voyage.refresh();
  }
  const retile=o=>{
    Split.restoreTiles(o.x,o.y,o.w,o.d);
    drive.forgetTiles(); path=[]; marker=null; mapCache=null; mapStamp=-Infinity;
  };
  let crackScan=0;
  // The nearest clear spot off the site's edge for a parked car.
  function towClear(v,o,outside) {
    const open=(x,y)=>Traffic.groundOpen(Split,x,y);
    const others=[...drive.vehicles,...Emergency.units,...Construction.vehicles.filter(c=>c.state!=="parked")];
    const sides=[[o.x-2.5,o.y+o.d/2,Math.PI/2],[o.x+o.w+2.5,o.y+o.d/2,Math.PI/2],
      [o.x+o.w/2,o.y-2.5,0],[o.x+o.w/2,o.y+o.d+2.5,0]].sort((a,b)=>Math.hypot(a[0]-v.x,a[1]-v.y)-Math.hypot(b[0]-v.x,b[1]-v.y));
    for(const [x,y,angle] of sides) {
      const p=Traffic.nearbySpawn(v,{x,y,angle},open,others,player,outside);
      if(!p) continue;
      Demolition.puff(Split,v.x,v.y,.3,10,[196,190,178]);
      Object.assign(v,{x:p.x,y:p.y,angle:p.angle,speed:0,route:[]});
      Demolition.puff(Split,p.x,p.y,.3,10,[196,190,178]);
      return true;
    }
    return false;
  }
  const siteHooks={
    get area() { return Split; },
    get eye() { return ship.afloat || AirResponse.piloted?null:car.occupied?car:player; },
    onScreen:p=>onScreenAt(p.x,p.y,6),
    burning:site=>Emergency.fires.some(f=>Math.hypot(f.x-site.x,f.y-site.y)<site.r+5),
    busy:index=>Demolition.collapses.some(c=>c.area===Split && c.index===index && !c.done),
    // A stadium is an oval: the corners of its lot are clear of it, but the
    // pitch is not, as closing the stands would shut a person in.
    // Only the player holds the fence up. A car left standing on the site is
    // towed clear (in a puff of dust) rather than stopping the job for ever.
    occupied({o,style}) {
      if(ship.afloat) return false;
      const inside=(p,pad=.6)=>style==="ring"
        ?Math.hypot((p.x-o.x-o.w/2)/(o.w/2+pad-.6),(p.y-o.y-o.d/2)/(o.d/2+pad-.6))<1.04
        :p.x>o.x-pad && p.x<o.x+o.w+pad && p.y>o.y-pad && p.y<o.y+o.d+pad;
      const who=car.occupied?car:player;
      if(inside(who)) return true;
      let held=false;
      for(const v of drive.vehicles) if(v!==who && !v.stowed && !v.occupied && inside(v) && !towClear(v,o,p=>!inside(p,1.6))) held=true;
      return held;
    },
    open:(x,y)=>Split.walkable(x,y) || "r".includes(Split.tile(x,y) || "-"),
    fits:body=>!Traffic.blockedBody(body,(x,y)=>Split.walkable(x,y) || Split.tile(x,y)==="r"),
    puff:(x,y)=>Demolition.puff(Split,x,y,.4,22,[190,178,158]),
    hold:index=>Demolition.hold(Split,index),
    unblock(index) { Demolition.unblock(Split,index); drive.forgetTiles(); },
    // Divide the wreckage of a job into bucketfuls, nearest first.
    pits(job,from) {
      let all;
      if(job.team) {
        // Several crews on one great wreck: each takes the part nearest it.
        const {team}=job;
        team.all ??= job.sites.flatMap(site=>loosen(site.index)).map(e=>{
          const far=k=>Math.hypot(e.at.x-team.spots[k].x,e.at.y-team.spots[k].y);
          return Object.assign(e,{slot:team.slots.reduce((a,b)=>far(b)<far(a)?b:a)});
        });
        all=team.all.filter(e=>e.slot===job.slot);
      } else all=job.sites.flatMap(site=>loosen(site.index));
      job.loose=all.slice(); job.clock=0; clearing.add(job);
      // On a site too big to dig from one stand, the excavator works the end by
      // its truck, and grab cranes take the rest, going round.
      const truck=job.truck?.state==="working"?job.truck:from, centre=job.sites[0];
      let dig=all.filter(e=>Math.hypot(e.at.x-truck.x,e.at.y-truck.y)<=8);
      if(dig.length<60) dig=all.slice().sort((a,b)=>Math.hypot(a.at.x-truck.x,a.at.y-truck.y)-Math.hypot(b.at.x-truck.x,b.at.y-truck.y)).slice(0,300);
      const near=new Set(dig);
      // What is too far for the excavator goes by this crew's own crane, in
      // ragged grabs at uneven moments.
      job.swept=all.length-near.size>200;
      job.grabs=null;
      job.skips=null;
      if(!job.swept) dig=all;
      else grabPlan(job,all.filter(e=>!near.has(e)),truck,centre);
      // No truck got here: the excavator loads a skip beside the wreck instead.
      const digger=job.excavator;
      if(job.truck?.state!=="working" && digger?.state==="working") {
        const clear=p=>Construction.vehicles.every(v=>v===digger || v.state==="parked" || Math.hypot(v.x-p.x,v.y-p.y)>2.6);
        job.ownSkip=skipNear(job,digger,Math.atan2(digger.y-centre.y,digger.x-centre.x),clear,4.5);
      } else job.ownSkip=null;
      const area=job.sites.reduce((n,s)=>n+s.o.w*s.o.d,0);
      const count=Math.max(5,Math.min(job.swept?8:14,Math.round(area/8)+3));
      const gapTo=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
      const seeds=[];
      if(dig.length) seeds.push(dig.reduce((a,b)=>gapTo(a.at,from)<gapTo(b.at,from)?a:b).at);
      else seeds.push({x:job.sites[0].x,y:job.sites[0].y,z:0});
      const best=dig.map(e=>gapTo(e.at,seeds[0]));
      while(seeds.length<count && dig.length) {
        let k=0;
        for(let i=1;i<dig.length;i++) if(best[i]>best[k]) k=i;
        if(best[k]<1) break;
        seeds.push(dig[k].at);
        dig.forEach((e,i)=>{ best[i]=Math.min(best[i],gapTo(e.at,dig[k].at)); });
      }
      seeds.sort((a,b)=>gapTo(a,from)-gapTo(b,from));
      job.lumps=seeds.map(()=>[]);
      for(const e of dig) {
        let k=0;
        // Ragged borders between one bucketful and the next.
        const reach=i=>gapTo(e.at,seeds[i])+grain(e.at,i)*2.2;
        for(let i=1;i<seeds.length;i++) if(reach(i)<reach(k)) k=i;
        job.lumps[k].push(e);
      }
      if(job.ownSkip) job.ownSkip.cap+=seeds.length;
      return seeds.map(({x,y,z})=>({x,y,z:Math.min(1.2,z)}));
    },
    scoop(job,k) {
      const lump=job.lumps?.[k];
      if(lump?.length) release(job,lump,lump.reduce((a,b)=>a.at.z<b.at.z?a:b).at,3.2);
    },
    sweep(job) {
      for(const site of job.sites) Demolition.unblock(Split,site.index);
      drive.forgetTiles();
      // Whatever a crew that never got through was to take.
      if(job.team?.all && !job.helper)
        job.loose=job.loose.concat(job.team.all.filter(e=>e.due===Infinity && !job.team.slots.includes(e.slot)));
      release(job,job.loose.filter(e=>e.due===Infinity),job.gate ?? job.sites[0],3.5);
      clearing.add(job);
    },
    peeling:job=>Boolean(job.loose?.length),
    // The truck has backed in and stopped: drops planned for its bed follow it
    // there, and any it ended up out of reach of go to a skip instead.
    retarget(job) {
      const t=job.truck;
      if(!job.grabs?.length) return;
      const bed=t?.state==="working"?{x:t.x-Math.cos(t.angle)*.62,y:t.y-Math.sin(t.angle)*.62}:null;
      const clearOf=p=>Construction.vehicles.every(v=>v.state==="parked" || Math.hypot(v.x-p.x,v.y-p.y)>3);
      for(const g of job.grabs) {
        if(!g.drop || g.drop.skip || g.t+1.6<=job.clock) continue;
        if(bed && Math.hypot(bed.x-g.mast.x,bed.y-g.mast.y)<=Construction.JIB-.8) { g.drop={x:bed.x,y:bed.y}; continue; }
        const skip=skipNear(job,g.mast,bed?Math.atan2(bed.y-g.mast.y,bed.x-g.mast.x):0,clearOf,Construction.JIB-1.5);
        skip.cap++;
        g.drop={x:skip.x,y:skip.y,skip};
      }
    },
    craning:job=>Boolean(job.grabs?.length && job.clock<job.grabs[job.grabs.length-1].t+1.5),
    // A small wreck with no crew is cleared behind its scaffolding.
    tidy(site) {
      chores.push(()=>{
        Demolition.unblock(Split,site.index);
        const job={clock:0,loose:loosen(site.index),sites:[site]};
        release(job,job.loose,site,8); clearing.add(job);
      });
    },
    // The tallest roof near a site, for the crane to clear.
    skyline(site) {
      let top=0;
      for(let i=0;i<Split.objects.length;i++) {
        const o=Split.objects[i];
        if(i===site.index || o.helper || o.w*o.d<4) continue;
        if(Math.max(o.x-site.x,site.x-o.x-o.w,o.y-site.y,site.y-o.y-o.d)<site.r+7) top=Math.max(top,objectHeight(i));
      }
      return top;
    },
    // Small things, masts, trees and ships are animated with their own faces.
    hide(site) {
      site.faces=scene.objectFaces(site.index);
      redrawSite(blank(site.index));
    },
    close(site) { retile(site.o); },
    // The ground is clear: take away whatever is left of the old building, but
    // not the paint under it, and work out the order it goes back up in.
    trim,
    begin(site) {
      loosened.delete(site.index);
      const faces=scene.objectFaces(site.index);
      const plan=Rebuild.plan(faces,site.o,site.style==="ring");
      const changed=removeRemains(remains(site.index));
      plan.seen=new Map();
      for(const f of faces) {
        if(plan.parts.has(f.index)) { scene.pieces.set(f.index,[]); plan.seen.set(f.index,0); changed.push(measure(f)); }
        else if(scene.pieces.has(f.index)) { scene.pieces.delete(f.index); changed.push(measure(f)); }
      }
      redrawSite(changed);
      return plan;
    },
    cleared(site) {
      if(site.solo && !site.tidied) return false;
      for(const job of clearing) if(job.sites.includes(site) && job.loose.length) return false;
      return !chores.length;
    },
    // Show the building as far as `u` of the way up.
    reveal(site,u) { chores.push(()=>this.raise(site,u)); },
    raise(site,u) {
      const {plan}=site;
      if(!plan || !Construction.sites.has(site.index)) return;
      // The two halves are redrawn apart, so that bays going up at opposite
      // ends of a stadium do not repaint everything between them.
      const changed=[[],[],[],[]];
      for(const f of scene.objectFaces(site.index)) {
        const part=plan.parts.get(f.index);
        if(!part) continue;
        const show=Rebuild.showing(part,u), was=plan.seen.get(f.index);
        const state=show===0?0:show===1?1:Math.round(show.top*8)/8+2;
        if(state===was) continue;
        plan.seen.set(f.index,state);
        const half=plan.ring?(part.x<site.x?0:1)+(part.y<site.y?0:2):0;
        if(state===1) { scene.pieces.delete(f.index); changed[half].push(measure(f)); }
        else if(state===0) scene.pieces.set(f.index,[]);
        else {
          const cut=measure({...f,vertices:f.vertices.map(([x,y,z])=>[x,y,Math.min(z,show.top)])});
          scene.pieces.set(f.index,[cut]); changed[half].push(cut);
        }
      }
      // The floor climbs with the walls.
      const level=Math.floor((plan.base+plan.H*Math.min(1,u/plan.walls))*4)/4;
      if(!plan.ring && level!==plan.floor) {
        plan.floor=level;
        const old=scene.extras.filter(f=>f.site===site.index && f.deck);
        if(old.length) changed[0].push(...removeRemains(old.map(face=>({face}))));
        const mesh=[];
        for(const [x0,y0,x1,y1,z,shade] of Rebuild.deck(plan,level))
          World.surface(mesh,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],floorInk[shade]);
        for(const f of mesh) {
          Object.assign(f,{unlit:true,site:site.index,deck:true});
          scene.extras.push(measure(f));
          changed[0].push(f);
        }
      }
      for(const group of changed) redrawSite(group);
    },
    // The save forgets the wreck at once: a reload between this and the redraw
    // must not bring a finished building down again.
    finish(site) {
      const orders=collapseHistory.get(Split);
      if(orders) collapseHistory.set(Split,orders.filter(order=>order.index!==site.index));
      loosened.delete(site.index);
      chores.push(()=>this.restore(site));
    },
    restore(site) {
      const {index}=site;
      // A cracked building only needs its cracks painted out: no new shadows,
      // and nobody's walk is interrupted.
      if(site.style==="repair" && !remains(index).length && !scene.objectFaces(index).some(f=>scene.pieces.has(f.index))) {
        Demolition.rebuild(Split,index);
        queueRepaint(objectRect(index)); flushRepaints(); queueProgress();
        return;
      }
      const faces=removeRemains(remains(index));
      for(const f of scene.objectFaces(index)) {
        if(scene.pieces.has(f.index)) faces.push(measure(f));
        scene.pieces.delete(f.index);
      }
      if(!faces.length) faces.push(...scene.objectFaces(index).map(measure));
      Demolition.rebuild(Split,index);
      retile(site.o);
      raiseHulls(index);
      brokenHydrants.delete(index);
      redrawSite(faces);
      queueProgress();
    }
  };
  // Buildings cracked but still standing are sheeted and repaired.
  function findCracks() {
    const state=Demolition.stateOf(Split);
    for(const index of state.cracked.keys()) {
      const info=Demolition.infoOf(state,index);
      if(info.status==="standing" && info.level>=2 && !Construction.sites.has(index) && !info.bays?.list.some(b=>b.fallen) &&
        !["tree","prop","light","sink","topple","bastion"].includes(info.kind)) addSite(index,"repair");
    }
  }
  function stepConstruction(dt) {
    if(area!==Split || !scene || !emergencyOpen()) return;
    if((crackScan-=dt)<=0) { crackScan=6; findCracks(); }
    Construction.step(dt,siteHooks);
    stepRubble(dt);
    stepChores();
  }
  // The scenery of a site or a tall heap needs a picture of its own size.
  function siteGrid(actor) {
    if(actor.grid) return actor.grid;
    const {r,h}=actor.extent, cellX=2.65, cellY=3.05, [u,v]=project(actor.x,actor.y,0);
    let x0=0,y0=0,x1=0,y1=0;
    for(const x of [-r,r]) for(const y of [-r,r]) for(const z of [0,h]) {
      const [px,py]=project(actor.x+x,actor.y+y,z);
      x0=Math.min(x0,px-u); x1=Math.max(x1,px-u); y0=Math.min(y0,py-v); y1=Math.max(y1,py-v);
    }
    const columns=Math.ceil((x1-x0)/cellX)+2, rows=Math.ceil((y1-y0)/cellY)+2;
    return actor.grid={columns,rows,cellX,cellY,anchorX:cellX-x0,anchorY:cellY-y0};
  }

  // A sunk hull no longer blocks the water it lay on, except under the stub
  // that still stands out of it. Restart puts the hulls back (restoreHulls).
  const freedHulls=[];
  function freeHull(collapse) {
    if (!area.mooredHulls) return;
    const o=area.objects[collapse.index], keep=new Set((collapse.stubTiles ?? []).map(([x,y])=>y*area.width+x));
    for (let y=o.y;y<o.y+o.d;y++) for (let x=o.x;x<o.x+o.w;x++) {
      const key=y*area.width+x;
      if (keep.has(key) || !area.mooredHulls.has(key)) continue;
      area.mooredHulls.delete(key); freedHulls.push([area,key]);
    }
    for (const key of keep) if (!area.mooredHulls.has(key) && area.tile(key%area.width,Math.floor(key/area.width))==="~") {
      area.mooredHulls.add(key); freedHulls.push([area,key,true]);
    }
    if (area===Split) voyage.refresh();
  }
  function restoreHulls() {
    for (const [place,key,added] of freedHulls.splice(0)) {
      if (added) place.mooredHulls.delete(key); else place.mooredHulls.add(key);
    }
    voyage.refresh();
  }

  function highRise(o,kind,height) {
    return kind==="tower" ||
      (kind==="pancake" || kind==="sectional" || ["spinutTower","pointTower"].includes(o.type)) && height>=12;
  }

  function recordRuin({index,kind,H,source,centre}) {
    // Nothing that happens inside the sealed realm reaches the papers or the jets.
    if(!source || area.sealed) return;
    // Gripe makes the front page at its first breach, and never brings the jets.
    if(kind!=="bastion" && Demolition.infoOf(Demolition.stateOf(area),index).status!=="ruined") return;
    if(Demolition.collapses.some(c=>c.area===area && c.index===index && !c.done)) return;
    const o=area.objects[index], stadium=kind==="domino", tower=highRise(o,kind,H);
    if(kind==="bastion") {
      NewsDesk.record(area,{index,source,quiet:true,name:"Tvrđava Gripe",headline:"Gripe Falls at Last",x:centre.x,y:centre.y,z:1.2,span:20,
        story:"The Venetians began it in 1647. The Ottomans stormed it in 1657 and were thrown out the same day. Austria gave it barracks, "+
          "and the Croatian Maritime Museum filled them with the sea. After more than three and a half centuries, the walls of Tvrđava Gripe have "+
          "finally fallen to some maniac with a bag of TNT. Earth is pouring out of the breach.",
        caption:"The breach in the wall of Tvrđava Gripe."});
      return;
    }
    const building=["pancake","sectional","shell"].includes(kind) && H>=2.5 && o.w*o.d>=8;
    if(!stadium && !tower && !building) return;
    const name=stadium?"Stadion Poljud":o.type==="dalmatiaTower"?"Dalmatia Tower"
      :o.type==="westgateTower"?"A Westgate Tower":tower?"A high-rise":"A building";
    const headline=stadium?"Poljud Is Down":tower?`${name==="A high-rise"?"A High-Rise":name} Comes Down`:null;
    const site=area.roomAt(o.x+o.w/2,o.y+o.d/2)?.name ?? area.regionName;
    NewsDesk.record(area,{index,source,name,headline,x:o.x+o.w/2,y:o.y+o.d/2,
      z:stadium?2.5:1.25,span:Math.max(16,(o.w+o.d)*.83),
      caption:stadium?"The remains of Stadion Poljud.":`Rubble at ${site}.`});
  }

  function publishDamage() {
    const editions=NewsDesk.flush(area,newsPhoto);
    if(!editions.length) return;
    if(editions.some(edition=>edition.response)) AirPatrol.dispatch(area);
    newsDesk.announce(editions);
  }
  // Restart: put every damaged area back as it was baked. The loaded area is
  // redrawn now; others when they are next loaded.
  function restoreScene() {
    if (!scene?.restorePending) return;
    scene.restorePending=false;
    scene.pieces.clear(); scene.extras.length=0; scene.dirty=false; clearing.clear(); chores.length=0;
    scene.shadows?.clear();
    still.trim(0);
    terrainPages.clear();
    forgetGround();
    mapCache=null; mapStamp=-Infinity;
  }

  // Take everyone the hull has reached out of the baked scene and redraw there.
  function stepRunOver(dt) {
    if(area!==Split || !scene) return;
    const hit=runOver.step(dt,ship,scene.swimmers);
    if(!hit.length) return;
    const gone=[];
    for(const person of hit) {
      for(let i=person.from;i<person.to;i++) {
        gone.push(measure(scene.face(i)));
        scene.pieces.set(i,[]);
      }
      shakeAt(person.x,person.y,3);
    }
    queueRepaint(facesRect(gone));
    queueRepaint(updateShadows(gone));
    flushRepaints();
  }
  function paintRedSea() {
    runOver.paint(ctx,project,(x,y)=>{
      const [u,v,depth]=project(x,y,0);
      return sceneDepth(Math.floor(u/world.cellX),Math.floor(v/world.cellY))>depth+.2;
    });
  }

  // --- TNT, crashes and the effects drawn over the scene ----------------------
  const blasts=[];
  const shake={amp:0};
  // Camera shake falls off with distance from the hero.
  function shakeAt(x,y,strength) {
    if (motionPreference.matches) return;
    const d=Math.hypot(player.x-x,player.y-y);
    shake.amp=Math.max(shake.amp,strength*Math.max(0,1-d/22));
  }
  // TNT is thrown: at the pointer, or the way the hero faces when there is
  // nothing to aim with. From the 4×4 it is lobbed back over the tailboard.
  const throwRange=11;
  let throwAim=null;
  // Where the mouse is over the street, kept in screen pixels so that the aim
  // stays under the pointer while the camera follows the hero.
  let aimMouse=null;
  // Aiming at the liner's deck means the deck, not the sea hidden behind it.
  // On a terraced hill, take the highest ground the pointer is really over.
  function terraceAt(x,y) {
    if(area.elevation) for(let z=3.3;z>0;z-=.22) {
      const point=unproject(x,y,z+.05);
      if(Math.abs(area.elevation(point.x,point.y)-z)<.14) return point;
    }
    return null;
  }
  const groundHit=(x,y)=>terraceAt(x,y) ?? unproject(x,y);
  // The beam runs above the ground: aim it where it will be seen to cross.
  const beamSpot=(x,y)=>unproject(x,y,(area.elevation ? area.elevation(player.x,player.y) : 0)+1.2);
  const beamLift=()=>(battle.beam?.lift ?? 0)*Combat.beamRules.height;
  const aimAt=(x,y)=>{
    return area===Split && liner.under(z=>unproject(x,y,z)) || groundHit(x,y);
  };
  const withinReach=point=>{
    const from=thrower(), run=Math.hypot(point.x-from.x,point.y-from.y);
    return run<=throwRange ? point : {x:from.x+(point.x-from.x)*throwRange/run,y:from.y+(point.y-from.y)*throwRange/run};
  };
  // The flight a stick would take to the mouse pointer, up to whatever it would
  // go off against on the way, with a ring where it ends.
  function throwArc() {
    if (!aimMouse) return;
    const from=thrower(), to=withinReach(aimAt(aimMouse.x,aimMouse.y)), px=1/viewport.scale;
    const run=Math.hypot(to.x-from.x,to.y-from.y), peak=.7+run*.2, steps=Math.max(24,Math.ceil(run*8));
    const charge={flight:{from:{x:from.x,y:from.y}},own:car.occupied?car:null};
    const points=[], deckLift=area===Split?liner.height(from.x,from.y):0;
    const liftAt=(x,y)=>area.elevation?.(x,y) ?? deckLift;
    let end={x:from.x,y:from.y,z:.9};
    for (let i=0;i<=steps;i++) {
      const t=i/steps;
      end={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:.9*(1-t)+peak*4*t*(1-t)};
      points.push(project(end.x,end.y,end.z+liftAt(end.x,end.y)));
      if (i && i<steps && chargeStrikes(end.x,end.y,end.z,charge)) break;
    }
    const stroke=(path,width,style)=>{
      ctx.beginPath();
      path.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));
      ctx.lineWidth=width*px; ctx.strokeStyle=style; ctx.stroke();
    };
    const ring=[];
    for (let i=0;i<=32;i++) {
      const a=i*Math.PI/16;
      const u=end.x+Math.cos(a)*.6, v=end.y+Math.sin(a)*.6;
      ring.push(project(u,v,end.z+.05+liftAt(end.x,end.y)));
    }
    ctx.save();
    stroke(points,7,"rgba(40,16,8,.8)"); stroke(ring,7,"rgba(40,16,8,.8)");
    stroke(ring,3,"#ff7d4a");
    ctx.setLineDash([11*px,7*px]);
    ctx.lineDashOffset=motionPreference.matches ? 0 : -time*40*px;
    stroke(points,3.5,"#ffe39a");
    ctx.restore();
  }
  // A stick can be thrown from a boat too, unless she is going down.
  const canThrow=()=>!(hole.dead || finished || expandedMap || flight || ship.afloat && (ship.sink || ship.attack) || AirResponse.piloted || battle.hp<=0 || battle.beam) &&
    battle.items.tnt>0 && !(battle.cooldown.tnt>0);
  function spendCharge(charge) {
    if (!charge) return false;
    battle.items.tnt--;
    battle.cooldown.tnt=Combat.abilities.tnt.cooldown;
    battle.castTime=.3;
    updateHud();
    return true;
  }
  function throwCharge(target=throwAim) {
    if(area.indoor) return false;
    if (!canThrow()) return false;
    const from=car.occupied ? {x:car.x,y:car.y} : {x:player.x,y:player.y};
    let to=target;
    if (!to) {
      const dir=car.occupied ? {x:-Math.cos(car.angle),y:-Math.sin(car.angle)} : {x:-Math.sin(player.angle),y:Math.cos(player.angle)};
      to={x:from.x+dir.x*6,y:from.y+dir.y*6};
    }
    const run=Math.hypot(to.x-from.x,to.y-from.y);
    if (run>throwRange) to={x:from.x+(to.x-from.x)*throwRange/run,y:from.y+(to.y-from.y)*throwRange/run};
    const charge=Demolition.toss(area,from,to);
    if (charge && car.occupied) charge.own=car;
    if (charge && !car.occupied && run>.1) player.angle=Math.atan2(-(to.x-from.x),to.y-from.y);
    return spendCharge(charge);
  }
  const thrower=()=>car.occupied ? car : player;
  // On a phone the whole reach is wider than the screen, so an armed throw
  // steps the view back until the circle fits. The player's zoom is untouched.
  // The yard takes the view while the hero works the crane, while she is
  // launched, and while the hero stands in the yard to watch a repair or the
  // crew building a replacement.
  function yardFocus() {
    if(works.operating || works.phase==="launching") return true;
    const watching=!ship.afloat && !car.occupied && !AirResponse.piloted && player.x>=19 && player.x<64 && player.y>=-119 && player.y<-93;
    return watching && (Boolean(works.repair) || works.autopilot && !works.launched);
  }
  function viewZoomNow() {
    let view=explorerView()?explorerCameraZoom():zoom;
    if(heliCrashView) {
      const fit=viewport.height*.73/(viewport.base*(heliCrashView.height+4)*rise);
      return Math.max(minimumZoom,Math.min(view,fit));
    }
    if(AirResponse.piloted && !AirResponse.current().settled) view=Math.min(view,.86);
    if(tntArmed && phoneZoom.matches) {
      const reach=throwRange*viewport.base;
      view=Math.min(view,(viewport.width*.5-10)/reach,viewport.height*.36/(reach*slope));
    }
    if(area===Split && yardFocus()) view=Math.min(view,phoneZoom.matches?.4:.65);
    const padFocus=orbitalFraming();
    if(padFocus) {
      const fit=Math.min(viewport.width*.86/(viewport.base*12),viewport.height*.72/(viewport.base*13));
      view=Math.round((view+(Math.min(view,fit)-view)*padFocus)*40)/40;
    }
    const framed=realmFraming(view);
    if(framed) view=framed.zoom;
    const flyover=AirPatrol.active(area);
    if(flyover && !motionPreference.matches) {
      const rise=Math.min(1,Math.max(0,(flyover.time-.7)/.85));
      const settle=Math.min(1,Math.max(0,(AirPatrol.warning+1.35-flyover.time)/.65));
      const ease=Math.min(rise,settle);
      const wide=phoneZoom.matches?.72:.82;
      view+= (Math.min(view,wide)-view)*ease*ease*(3-2*ease);
    }
    const held=journey.framing(view);
    if(held) return Math.max(minimumZoom,held.zoom);
    return Math.max(minimumZoom,view);
  }
  // The reach of an armed throw, drawn on the ground round the thrower.
  function throwCircle() {
    const from=thrower(), px=1/viewport.scale;
    const calm=motionPreference.matches;
    ctx.save();
    ctx.beginPath();
    for (let i=0;i<=72;i++) {
      const a=i*Math.PI/36;
      const [u,v]=project(from.x+Math.cos(a)*throwRange,from.y+Math.sin(a)*throwRange,.1+floorAt(area,from.x,from.y));
      if (i) ctx.lineTo(u,v); else ctx.moveTo(u,v);
    }
    ctx.closePath();
    ctx.fillStyle="rgba(255,176,72,.13)";
    ctx.fill();
    ctx.lineWidth=5*px;
    ctx.strokeStyle="rgba(40,16,8,.75)";
    ctx.stroke();
    ctx.setLineDash([12*px,8*px]);
    ctx.lineDashOffset=calm ? 0 : -time*26*px;
    ctx.lineWidth=2.5*px;
    ctx.strokeStyle="#ffd27a";
    ctx.stroke();
    ctx.restore();
  }

  function clearOfStrike(run) {
    const target=car.occupied?car:player;
    return Math.hypot(target.x-run.x,target.y-run.y)>=AirPatrol.radius ||
      AirResponse.piloted && AirResponse.current().z>=AirPatrol.radius;
  }

  function drawPatrolMark(run) {
    if(!run) return;
    const calm=motionPreference.matches, p=1/viewport.scale;
    const age=run.time-AirPatrol.warning;
    if(age>.65 || age>=0 && calm) return;
    const radius=age<0?AirPatrol.radius:.75+age*9;
    ctx.save();
    ctx.beginPath();
    for(let i=0;i<=64;i++) {
      const a=i*Math.PI/32;
      const [u,v]=project(run.x+Math.cos(a)*radius,run.y+Math.sin(a)*radius,.11);
      if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v);
    }
    ctx.closePath();
    if(age<0) {
      const clear=clearOfStrike(run);
      ctx.fillStyle=clear?"rgba(66,164,166,.16)":"rgba(179,48,32,.21)";
      ctx.fill();
      ctx.strokeStyle="#42221a";
      ctx.lineWidth=6*p;
      ctx.stroke();
      ctx.setLineDash([12*p,6*p]);
      ctx.lineDashOffset=calm?0:-run.time*24*p;
      ctx.lineWidth=2.6*p;
      ctx.strokeStyle=clear?"#a0e2de":"#ffbb71";
      ctx.stroke();
      ctx.setLineDash([]);
      const [x,y]=project(run.x,run.y,.17);
      ctx.beginPath();
      ctx.moveTo(x-10*p,y); ctx.lineTo(x+10*p,y);
      ctx.moveTo(x,y-8*p); ctx.lineTo(x,y+8*p);
      ctx.stroke();
      ctx.beginPath();
      for(let i=0;i<=42;i++) {
        const a=(i/42)*(1-run.time/AirPatrol.warning)*Math.PI*2-Math.PI/2;
        const [u,v]=project(run.x+Math.cos(a)*radius*.9,run.y+Math.sin(a)*radius*.9,.18);
        if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v);
      }
      ctx.lineWidth=2*p;
      ctx.strokeStyle=clear?"#d7fff4":"#ffede0";
      ctx.stroke();
    } else {
      ctx.globalAlpha=Math.max(0,1-age/.65);
      ctx.strokeStyle="#ffd6a1";
      ctx.lineWidth=(5-age*4)*p;
      ctx.stroke();
    }
    ctx.restore();
  }
  // A charge set down with its fuse lit (the test hooks use this).
  const dropCharge=()=>canThrow() && spendCharge(Demolition.place(area,player.x,player.y));
  // What a stick in flight goes off against: walls, trees, cars, enemies.
  function chargeStrikes(x,y,z,charge) {
    if (area===Split && !liner.covers(charge.flight.from.x,charge.flight.from.y) && liner.strikes(x,y,z)) return true;
    const from=charge.flight.from, gone=Math.hypot(x-from.x,y-from.y);
    if (gone<.8) return false;
    const heli=AirResponse.current();
    if(area===Split && AirResponse.onGround(heli) && z>=heli.z && z<heli.z+1.7 && Math.hypot(x-heli.x,y-heli.y)<1.35) return true;
    if (z<1.8 && area===Split && roadObstacles().some(v=>!(v===charge.own && gone<2.6) && Traffic.bodyDistanceSquared(v,{x,y})<.03)) return true;
    if (z<2.4 && battle.enemies.some(e=>e.hp>0 && !e.friendly && !e.npc && !e.dormant && Math.hypot(e.x-x,e.y-y)<(e.hitRadius ?? .46))) return true;
    const tx=Math.floor(x), ty=Math.floor(y);
    // A moored hull is struck below its rail or its upperworks.
    const hull=hullTops().get(ty*area.width+tx);
    if (hull && z<hull.top && Demolition.infoOf(Demolition.stateOf(area),hull.index).status==="standing") return true;
    // Tvrđava Gripe: a stick clears the rampart and lands in the courtyard,
    // strikes the wall face, or a building in the fort.
    if (!area.walkable(tx,ty)) {
      const top=Demolition.strikeTop(area,x,y);
      if (top!==undefined) return z<top;
    }
    return z<4 &&!area.walkable(tx,ty) && !"~iuwf".includes(area.tile(tx,ty));
  }
  // How high each moored hull stands over its water tiles, for thrown sticks.
  const hullTopCache=new Map();
  function hullTops() {
    let map=hullTopCache.get(area);
    if (map) return map;
    hullTopCache.set(area,map=new Map());
    (area.objects ?? []).forEach((o,index)=>{
      if (Demolition.kindOf(o)!=="sink") return;
      const top=o.type==="portLiner"?4.6:o.type==="boat"?.9:2.2;
      for (let y=o.y;y<o.y+o.d;y++) for (let x=o.x;x<o.x+o.w;x++) map.set(y*area.width+x,{index,top});
    });
    return map;
  }
  const seaAt=(x,y)=>Demolition.wetAt(area,x,y);

  function blastEffect(x,y,size=1,z=0) {
    // Charges going off together make one bigger fireball, not a stack.
    const near=blasts.find(b=>b.area===area && !b.wet && b.age<.35 && Math.hypot(b.x-x,b.y-y,b.z-z)<3);
    if (near) { near.size=Math.min(1.6,near.size*1.25); near.age=Math.min(near.age,.1); }
    else blasts.push({x,y,z,age:0,area,size,seed:Math.floor(Math.random()*65536)});
    const [gu,gv]=project(x,y,0), groundCol=Math.floor(gu/world.cellX), groundRow=Math.floor(gv/world.cellY);
    ensureBaked(groundCol,groundRow,groundCol,groundRow);
    const ground=still.ink(groundCol,groundRow)>>>8;
    Demolition.explode(area,x,y,[ground>>16&255,ground>>8&255,ground&255],z);
    shakeAt(x,y,14);
  }
  // The boat at the helm is blown from under the hero: they are pulled out
  // onto the nearest mainland shore, shaken, and the boat goes down.
  function abandonShip() {
    const shore=voyage.abandon();
    ship=voyage.active;
    path=[]; marker=null; walkAfterLanding=null; armThrow(false);
    if (shore) Object.assign(player,{x:shore.x,y:shore.y});
    fight.hurtPlayer(15,"tnt");
    setCameraLocked(true);
    mapStamp=-Infinity;
    updateHud();
  }
  // TNT in open water: a white column of spray, foam and swell rings, no fire.
  function waterBlastEffect(x,y,size=1) {
    blasts.push({x,y,z:0,age:0,area,size,wet:true,seed:Math.floor(Math.random()*65536)});
    Demolition.splash(area,x,y,size);
    Sailing.waves.ring(area,x,y,{rx:.3,speed:3.4,life:1.4,crests:1,foam:.9,strength:1.3});
    Sailing.waves.ring(area,x,y,{rx:.6,speed:2.1,life:5,crests:4,gap:.7,strength:1.1,delay:.25});
    Sailing.waves.ring(area,x,y,{rx:1,speed:1.6,life:4,crests:2,gap:.9,strength:.7,delay:1.2});
    Sailing.waves.ring(area,x,y,{rx:.7*size,speed:.8,life:3.2,crests:2,gap:.35,foam:2.4,strength:1,delay:.85});
    shakeAt(x,y,9);
  }
  // Boats, awnings, washing and the like are not part of the fixed scenery.
  function breakMoving(x,y) {
    for(const thing of PulaLife.blast(x,y)) {
      if(thing.kind==="boat") {
        const size=thing.size/5;
        Demolition.splash(area,thing.x,thing.y,Math.min(1.6,size));
        Sailing.waves.ring(area,thing.x,thing.y,{rx:size,ry:size,speed:1.8,life:5,crests:3,foam:2,strength:1.1,delay:.5});
        Demolition.puff(area,thing.x,thing.y,.8,Math.round(16+thing.size*3),[126,86,56]);
      } else if(thing.kind!=="cat")
        Demolition.puff(area,thing.x,thing.y,1.2+(area.elevation?.(thing.x,thing.y) ?? 0),14,thing.kind==="cloth"?[220,190,150]:[140,100,66]);
    }
  }
  function sinkingBoatEffects(vessel) {
    const big=Boolean(vessel.cruise), r=big?1.6:.6;
    Sailing.waves.ring(area,vessel.x,vessel.y,{rx:r,ry:r,speed:big?2:1.5,life:big?6:4,crests:3,foam:2,strength:1.1,delay:big?1.6:.6});
    Demolition.sunkAt(area,vessel.x,vessel.y,r,r,big,Math.floor(vessel.x*7+vessel.y));
  }

  function detonate(charge) {
    const onLiner=area===Split && liner.gap(charge.x,charge.y)<3 && !liner.state.gone && !liner.state.sinking;
    // On her deck the fireball goes off up there, not down at sea level.
    if (onLiner && charge.burstZ===undefined && liner.covers(charge.x,charge.y)) charge.burstZ=liner.height(charge.x,charge.y);
    const {x,y,source="player"}=charge, strike=source==="patrol";
    const R=strike?AirPatrol.radius:Demolition.radius;
    const wet=seaAt(x,y);
    if (wet) waterBlastEffect(x,y,strike?1.5:1);
    else {
      blastEffect(x,y,strike?1.6:1,charge.burstZ ?? area.elevation?.(x,y) ?? 0);
      // A charge on a moored hull still throws up spray along her side.
      if (charge.burstZ!==undefined || area.tile(Math.floor(x),Math.floor(y))==="~")
        Sailing.waves.ring(area,x,y,{rx:.4,speed:2.2,life:2.6,crests:2,foam:.8,strength:.9});
    }
    // The hero: dangerous at the charge, never fatal from full health alone.
    const d=Math.hypot(player.x-x,player.y-y);
    // Except the jets hunting the tank: a hit is the end, armour or not.
    if (charge.lethal && battle.hp>0 && !ship.afloat && Math.hypot((car.occupied?car:player).x-x,(car.occupied?car:player).y-y)<R) {
      if (car.occupied && !car.wrecked) { Traffic.damage(car,1e6,1); car.condition=0; car.wrecked=true; wreckVehicle(car); }
      else { fight.hurtPlayer(battle.hp,"airPatrol"); vehicleDeathAt=time+.7; }
    }
    if (d<R && !flight && !ship.afloat && !(car.occupied && car.tank) && (!AirResponse.piloted || AirResponse.current().z<R)) {
      const amount=Math.round((car.occupied?.5:1)*(6+(strike?54:46)*Math.pow(1-d/R,1.3)));
      fight.hurtPlayer(amount,strike?"airPatrol":"tnt");
    }
    for (const e of battle.enemies) {
      if (e.hp<=0 || e.dormant || e.npc || e.friendly) continue;
      const de=Math.hypot(e.x-x,e.y-y);
      if (de<R+(e.hitRadius ?? .46)) fight.hurtEnemy(e,Math.round(85*(1-Math.min(1,de/R)*.6)),1.4);
    }
    if(area===Split) {
      const height=charge.burstZ ?? floorAt(area,x,y);
      const impact=AirResponse.blast(x,y,height,R);
      if(impact?.occupied) crashHelicopter(impact);
      else if(impact) {
        blastEffect(impact.x,impact.y,.8,impact.z);
        Demolition.explode(area,impact.x,impact.y,[120,112,100],impact.z);
        mapStamp=-Infinity;
      }
    }
    if (area===Split) {
      for (const vehicle of roadObstacles()) {
        const distance=Math.sqrt(Traffic.bodyDistanceSquared(vehicle,charge));
        if (distance>=R) continue;
        // One charge within a tile of the body can wreck a healthy vehicle.
        const damage=Math.round(100*(1-Math.max(0,distance-1)/(R-1)));
        if (damage===0) continue;
        const side=(x-vehicle.x)*Math.sin(vehicle.angle)-(y-vehicle.y)*Math.cos(vehicle.angle)<0 ? -1 : 1;
        if (Traffic.damage(vehicle,damage,side)) {
          wreckVehicle(vehicle);
          mapStamp=-Infinity;
          if (charge.tank && vehicle!==tank) tankKill();
        }
      }
    }
    if (area===Split && works.blast(x,y,R)) {
      Sailing.waves.ring(area,Works.berth.x,Works.berth.y,{rx:2.2,ry:1.2,speed:2,life:6,crests:3,foam:2,strength:1.1,delay:.4});
      Demolition.sunkAt(area,Works.berth.x,Works.berth.y,2.2,1.2,true,Math.floor(x*7+y));
      shakeAt(x,y,5);
    }
    if (area===Split) for (const {vessel,sunk,aboard} of voyage.blast(x,y,R)) {
      if (vessel===ship && ship.afloat) shakeAt(x,y,6);
      if (!sunk) continue;
      sinkingBoatEffects(vessel);
      if (aboard) abandonShip();
    }
    if(area===Pula) breakMoving(x,y);
    else if(area===Split) { SplitLife.startle(x,y); TrogirLife.startle(x,y); }
    const result=Demolition.blast(area,x,y,strike?R:0,{wet:wet || onLiner});
    if (onLiner && !strike && liner.hit(x,y,charge.burstZ)) { shakeAt(x,y,liner.state.sinking?16:8); if (liner.state.sinking) {
      const heli=AirResponse.current();
      if (heli.state==="grounded" && liner.covers(heli.x,heli.y)) AirResponse.destroy();
      leaveLiner();
    } }
    const woodsFire=emergencyOpen() && source==="player" && !charge.tank &&
      Emergency.igniteWoods(area,[...result.collapses.map(o=>o.index),...result.cracked,...result.windows.map(o=>o.index)],charge);
    if (charge.tank) countBuildings(result);
    reportArenaDamage(result);
    if (!result.collapses.length && !wet && !woodsFire) reportBlast(x,y,result);
    const dirty=growCracks(result.scorch?worldRect(Demolition.scorchBox(result.scorch)):emptyRect(),result);
    for (const order of result.collapses) {
      const r=beginCollapse({...order,source});
      if (r) grow(dirty,r.c0,r.r0,r.c1,r.r1);
    }
    queueRepaint(dirty);
  }

  // --- The liner at anchor (liner.js) ----------------------------------------
  // The boat the hero came in waits alongside while they walk her deck.
  const linerAction=()=>{
    if (area!==Split || finished || flight || car.occupied || AirResponse.piloted || liner.state.gone || liner.state.sinking || battle.hp<=0) return null;
    if (ship.afloat) return !ship.sink && !ship.attack && Sailing.distance(ship,Liner.pontoon)<7 ? "board" : null;
    return liner.aboard(player) && Sailing.distance(player,Liner.gangway)<4 && Sailing.distance(ship,Liner.pontoon)<9 ? "leave" : null;
  };
  function boardLiner() {
    voyage.park();
    Object.assign(player,{...Liner.gangway,angle:Math.PI});
  }
  // Back into the waiting boat; if she was lost, the nearest shore.
  function leaveLiner() {
    if (ship.afloat || !(liner.aboard(player) || liner.covers(player.x,player.y))) return;
    path=[]; marker=null; battle.target=null;
    // Flown here, or the boat is lost: the pilot is picked up and put ashore.
    if (Sailing.distance(ship,Liner.pontoon)>=9 || !voyage.unpark(player)) Object.assign(player,Sailing.ports[0].land);
    ship=voyage.active;
    setCameraLocked(true); mapStamp=-Infinity; updateHud();
  }
  function stepLiner(dt) {
    const gone=liner.step(dt,{
      boom:(x,y,z)=>{ blastEffect(x,y,1.5,z); Sailing.waves.ring(area===Split?area:Split,x,y,{rx:1,speed:3,life:3,crests:2,foam:1,strength:1}); },
      ripple:(x,y,r)=>Sailing.waves.ring(Split,x,y,{rx:r,ry:r*.5,speed:3,life:5,crests:3,foam:2,strength:1.1}),
      // She does not come up under anybody.
      clear:()=>!liner.covers(player.x,player.y) && !liner.covers(ship.x,ship.y)
    });
    Construction.salvage(liner.state.rising?[22,70].map(u=>({x:Liner.X+u,y:Liner.Y+Liner.BEAM+7})):null);
    if (gone!=="gone" && gone!=="afloat") return;
    liner.stamp(Split); voyage.refresh(Liner.X,Liner.Y); mapCache=null; mapStamp=-Infinity;
    Sailing.waves.slick(Split,Liner.X+Liner.LENGTH/2,Liner.Y+Liner.BEAM/2,24,6,2);
  }

  // --- Where the helicopter can set down ----------------------------------------
  const flatGround="pskqjgaborveuifxz";
  function surfacePoint(x,y) {
    if(area===Split && !liner.state.gone && !liner.state.sinking && liner.covers(x,y)) {
      const open=liner.aboard({x,y});
      return {z:open?liner.height(x,y):liner.solid(x,y),ok:open,wall:true};
    }
    const code=area.tile(Math.floor(x),Math.floor(y));
    if(code==="~" || code===" ") return {z:0,ok:false};
    const top=Demolition.surfaceAt(area,x,y);
    if(top && top.z>.6) return {z:top.z,ok:top.flat};
    return {z:Demolition.groundHeight(area,x,y),ok:flatGround.includes(code) || top!==undefined};
  }
  // Level ground under the whole of her skids.
  function heliSurface(x,y) {
    const spot=surfacePoint(x,y);
    for(let i=0;i<8 && spot.ok;i++) {
      const near=surfacePoint(x+Math.cos(i*Math.PI/4)*.5,y+Math.sin(i*Math.PI/4)*.5);
      if(!near.ok || Math.abs(near.z-spot.z)>.3) spot.ok=false;
    }
    return spot;
  }
  // Where the pilot gets to: the spot itself, or from a roof the street below.
  function stepDown(unit) {
    const here={x:unit.x,y:unit.y};
    const onFootAt=(x,y)=>area.walkable(Math.floor(x),Math.floor(y));
    const level=(x,y)=>onFootAt(x,y) && Math.abs(unit.z-groundAt(area,x,y))<.5;
    if(level(unit.x,unit.y)) {
      // Out of one side door or the other, clear of the cabin.
      for(const turn of [Math.PI/2,-Math.PI/2,Math.PI,0]) {
        const x=unit.x+Math.cos(unit.angle+turn)*1.3, y=unit.y+Math.sin(unit.angle+turn)*1.3;
        if(level(x,y)) return {x,y};
      }
      return area.standingPoint(here) ?? here;
    }
    for(let r=1;r<=10;r++) {
      let best=null,gap=Infinity;
      for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++) {
        const x=Math.floor(unit.x)+dx+.5, y=Math.floor(unit.y)+dy+.5, d=Math.hypot(x-unit.x,y-unit.y);
        if(d<gap && onFootAt(x,y) && !(area===Split && liner.covers(x,y))) { best={x,y}; gap=d; }
      }
      if(best) return best;
    }
    return null;
  }
  // A ring under the helicopter: green where she can land, red where not.
  function landingMarker() {
    if(area!==Split || !AirResponse.piloted) return;
    const unit=AirResponse.current();
    if(unit.settled) return;
    const spot=heliSurface(unit.x,unit.y);
    for(let i=0;i<20;i++) {
      const a=i*Math.PI/10;
      sign(unit.x+Math.cos(a)*1.3,unit.y+Math.sin(a)*1.3,Math.max(.2,spot.z+.12),"+",spot.ok?0x7dff9a:0xff6a4a);
    }
    sign(unit.x,unit.y,Math.max(.2,spot.z+.12),spot.ok?"H":"x",spot.ok?0x7dff9a:0xff6a4a);
  }

  function pilotHelicopter(dt) {
    const held=new Set(pilotInputs.values()), axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
    const controls=touchPilot.id===null
      ? {turn:axis("right","left"),thrust:axis("forward","back"),lift:axis("rise","sink")}
      : {turn:0,thrust:touchPilot.thrust,heading:touchPilot.heading,lift:touchPilot.lift};
    const impact=AirResponse.pilot(dt,area,{...controls,assisted:phoneZoom.matches || touchPilot.id!==null,surface:heliSurface});
    const unit=AirResponse.current();
    Object.assign(player,{x:unit.x,y:unit.y});
    if(impact) crashHelicopter(impact);
  }
  function crashHelicopter(impact) {
    const {x,y,z}=impact;
    heliCrashView={x,y,at:time,height:Math.max(8,z+3)};
    Object.assign(player,{x,y});
    setCameraLocked(true);
    blastEffect(x,y,1.6,z);
    let aftermath=2.2;
    let fell=false;
    if(impact.index!==undefined) {
      const result=Demolition.hitByHelicopter(area,impact);
      const dirty=growCracks(emptyRect(),result);
      for(const order of result.collapses) {
        const rect=beginCollapse(order);
        if(rect) { fell=true; grow(dirty,rect.c0,rect.r0,rect.c1,rect.r1); }
      }
      queueRepaint(dirty);
      const fall=Demolition.collapses.find(c=>c.area===area && c.index===impact.index);
      if(fall) {
        aftermath=Math.max(aftermath,fall.duration+.55);
        Object.assign(heliCrashView,{...fall.centre,height:Math.max(fall.H,heliCrashView.height)});
      }
    }
    if(!fell) Emergency.report(area,{x,y,z,level:2,fire:true,kind:z>1?"roof":"fuel"});
    clearDriveInput();
    battle.hp=0;
    battle.fatalHit="helicopterCrash";
    vehicleDeathAt=time+aftermath;
  }

  function canTakeHelicopter() {
    return area===Split && !finished && !flight && !expandedMap && !ship.afloat && !car.occupied &&
      battle.hp>0 && !battle.beam && !hole.dead && AirResponse.nearby(player);
  }

  function useHelicopter() {
    if(AirResponse.piloted) {
      const exit=AirResponse.leave(stepDown);
      if(!exit) return false;
      Object.assign(player,exit);
    } else {
      if(!canTakeHelicopter() || !AirResponse.board(player)) return false;
      const {x,y}=AirResponse.current();
      Object.assign(player,{x,y});
    }
    clearDriveInput(); cancelGesture();
    boarding=false; marker=null; path=[]; battle.target=null;
    armThrow(false); armTeleport(false);
    setCameraLocked(true);
    canvas.focus({preventScroll:true});
    updateHud();
    return true;
  }
  let vehicleHitUntil=0, crashContacts=new WeakMap(), terrainContacts=new WeakMap();
  function wreckVehicle(vehicle) {
    queueProgress();
    blastEffect(vehicle.x,vehicle.y,1.18);
    // Spilled fuel burns under the engine, along the body.
    const nose=vehicle.length*.3;
    callOut({x:vehicle.x+Math.cos(vehicle.angle)*nose,y:vehicle.y+Math.sin(vehicle.angle)*nose,level:2,
      fire:Math.random()<.8,kind:"fuel",axis:vehicle.angle,z:.5});
    const distance=Math.hypot(player.x-vehicle.x,player.y-vehicle.y);
    if (vehicle===car && car.occupied) {
      fight.hurtPlayer(battle.hp,"vehicleWreck");
      vehicleDeathAt=time+.7;
      clearDriveInput();
    } else if (!ship.afloat && distance<2.7 && !(car.occupied && car.tank)) {
      fight.hurtPlayer(Math.round(30*(1-distance/2.7)),"vehicleWreck");
      if (!battle.hp) vehicleDeathAt=time+.7;
    }
  }
  function handleCrash(bump) {
    if (bump.vehicle?.tank || bump.other?.tank) { tankImpact(bump); return; }
    if (bump.speed<1.3 || !scene || bump.vehicle?.wrecked) return;
    const {vehicle,other,speed,x,y,tiles}=bump;
    if(vehicle && other) {
      // Both the driver and the traffic simulation may report the same hit.
      // Pressure from the same pair of bumpers stays one contact.
      const contacts=crashContacts.get(vehicle) ?? new WeakMap();
      const recent=Math.max(contacts.get(other) ?? -Infinity,crashContacts.get(other)?.get(vehicle) ?? -Infinity);
      contacts.set(other,time);
      crashContacts.set(vehicle,contacts);
      if(time-recent<.4) return;
    } else if(vehicle && tiles.length) {
      const previous=terrainContacts.get(vehicle);
      terrainContacts.set(vehicle,{x,y,time});
      if(previous && time-previous.time<.4 && Math.hypot(x-previous.x,y-previous.y)<1.5) return;
    }
    const cushion=!other && tiles.length && Demolition.soft(area,tiles) ? .2 : 1;
    const damage=Math.round(Math.min(46,(speed-1)**1.25*2.25)*cushion);
    const side=vehicle && (x-vehicle.x)*Math.sin(vehicle.angle)-(y-vehicle.y)*Math.cos(vehicle.angle)<0 ? -1 : 1;
    const wrecks=[];
    if (vehicle && Traffic.damage(vehicle,damage,side)) wrecks.push(vehicle);
    if (other && Traffic.damage(other,Math.round(damage*.82),-side)) wrecks.push(other);
    Demolition.puff(area,x,y,.45,Math.round(8+speed*3),[150,147,139]);
    shakeAt(x,y,2+speed*.8);
    if (speed>=2.5 && tiles.length) {
      const result=Demolition.crash(area,tiles,speed,{...bump,from:vehicle ? {x:vehicle.x,y:vehicle.y} : undefined});
      reportArenaDamage(result);
      const dirty=growCracks(emptyRect(),result);
      for (const order of result.collapses) {
        const r=beginCollapse(order);
        if (r) grow(dirty,r.c0,r.r0,r.c1,r.r1);
      }
      queueRepaint(dirty);
      flushRepaints();
    }
    for (const wreck of wrecks) wreckVehicle(wreck);
    if (speed>=4.5 && !wrecks.length) callOut({x,y,level:1,fire:false});
    mapStamp=-Infinity;
  }
  // --- The bunker and the tank (dist/bunker.js) ---------------------------------
  // The ground point a baked cell shows, from its depth.
  function overHole(col,row) {
    if (col<0 || row<0 || col>=world.columns || row>=world.rows) return false;
    const u=((col+.5)*world.cellX+left)/unit, v=((row+.5)*world.cellY+top)/unit, depth=still.depthAt(col,row);
    const forward=v*slope+depth*rise, z=depth*slope-v*rise;
    return z<.3 && Bunker.inHole(u*axisX+forward*axisY,forward*axisX-u*axisY);
  }
  const canUseBunker=()=>onFoot() && battle.hp>0 && Bunker.canOpen(bunker,player);
  function useBunker() {
    if (!canUseBunker() || !Bunker.open(bunker)) return false;
    path=[]; marker=null; battle.target=null;
    player.angle=Math.atan2(-(Bunker.console.x-player.x),Bunker.console.y-player.y);
    updateHud();
    return true;
  }
  bunkerAction.addEventListener("click",()=>{ if(useBunker()) canvas.focus({preventScroll:true}); });
  let tankHint=0, tankKills=0, tankWarn=0;
  // Five vehicles or buildings destroyed from the tank bring the jets: three
  // strike runs, and a hit kills. Every five more sends them again.
  const HUNT=5, slender=new Set("kerbLamp streetLamp lanternPost waypost squareLamp marmontLamp hrtBlueTree harbourLight fireHydrant".split(" "));
  function tankKill(n=1) {
    tankKills+=n;
    if (Math.floor(tankKills/HUNT)>Math.floor((tankKills-n)/HUNT)) {
      AirPatrol.dispatch(area,true);
      tankWarn=6;
    }
  }
  function countBuildings(result) {
    let n=0;
    for (const order of result.collapses) {
      const o=area.objects?.[order.index];
      if (o && !["tree","prop","light","none"].includes(Demolition.kindOf(o)) && !slender.has(o.type)) n++;
    }
    if (n) tankKill(n);
  }
  // Tracks, pitch, the turret following the pointer, exhaust, dust and shells.
  function stepTank(dt) {
    const quake=Bunker.step(bunker,dt,tank);
    if (quake) shakeAt(Bunker.centre.x,Bunker.centre.y,quake);
    stepShells(dt);
    const t=tank, calm=motionPreference.matches;
    if (t.last) {
      const dx=t.x-t.last.x, dy=t.y-t.last.y, c=Math.cos(t.angle), sn=Math.sin(t.angle);
      const forward=dx*c+dy*sn, turn=Math.atan2(Math.sin(t.angle-t.last.angle),Math.cos(t.angle-t.last.angle));
      t.trackL=(t.trackL ?? 0)+forward-turn*t.width/2;
      t.trackR=(t.trackR ?? 0)+forward+turn*t.width/2;
      const speed=dt>0?forward/dt:0, accel=dt>0?(speed-(t.last.speed ?? 0))/dt:0;
      t.pitch=(t.pitch ?? 0)+(Math.max(-.07,Math.min(.07,-accel*.012))-(t.pitch ?? 0))*Math.min(1,dt*6);
      t.last.speed=speed;
      // The hull rocks back on its springs after a shot.
      t.rockV=((t.rockV ?? 0)-(t.rock ?? 0)*90*dt)*Math.exp(-dt*5);
      t.rock=(t.rock ?? 0)+t.rockV*dt;
      if (!calm && !t.wrecked && t.occupied) {
        t.smokeClock=(t.smokeClock ?? 0)-dt;
        if (t.smokeClock<=0) {
          t.smokeClock=Math.abs(accel)>2?.12:Math.abs(speed)>.5?.22:.5;
          for (const side of [-1,1]) {
            const ex=t.x-c*1.95-sn*side*.62, ey=t.y-sn*1.95+c*side*.62;
            Demolition.clouds.push({kind:"smoke",area,x:ex,y:ey,z:.95,vx:-c*.4,vy:-sn*.4,r0:.12,r1:Math.abs(accel)>2?.6:.38,rise:1.2,
              age:0,delay:0,life:1.4,seed:Math.floor(Math.random()*65536),tint:Math.abs(accel)>2?[54,52,50]:[96,96,92]});
          }
        }
        // Dust thrown up behind the tracks on bare ground.
        if (Math.abs(speed)>1.2) {
          t.dustClock=(t.dustClock ?? 0)-dt;
          if (t.dustClock<=0) {
            t.dustClock=.12;
            const ground=area.tile(Math.floor(t.x),Math.floor(t.y));
            if ("gbex".includes(ground)) for (const side of [-1,1])
              Demolition.puff(area,t.x-c*1.7*Math.sign(speed)-sn*side*.75,t.y-sn*1.7*Math.sign(speed)+c*side*.75,.05,3,ground==="g"?[118,110,84]:[156,146,122]);
          }
        }
      }
    }
    t.last={x:t.x,y:t.y,angle:t.angle,speed:t.last?.speed ?? 0};
    t.reload=Math.max(0,(t.reload ?? 0)-dt);
    t.recoil=Math.max(0,(t.recoil ?? 0)-dt*(t.recoil>.6?1.2:2.2));
    t.flash=Math.max(0,(t.flash ?? 0)-dt);
    tankHint=Math.max(0,tankHint-dt);
    tankWarn=Math.max(0,tankWarn-dt);
    // The turret swings round towards the pointer, or back to the front.
    let want=0;
    if (car===t && t.occupied && aimMouse && viewport) {
      const p=unproject(aimMouse.x,aimMouse.y);
      want=Math.atan2(p.y-t.y,p.x-t.x)-t.angle;
    }
    const error=Math.atan2(Math.sin(want-(t.turret ?? 0)),Math.cos(want-(t.turret ?? 0)));
    t.turret=(t.turret ?? 0)+Math.sign(error)*Math.min(Math.abs(error),dt*2.4);
    if (!t.occupied || t.wrecked) return;
    if (t.entered!==true) { t.entered=true; tankHint=8; }
    // Whatever light stands under the hull is flattened as it rolls on.
    const crushed=[];
    Traffic.blockedBody(t,(x,y)=>!Demolition.crushable(area,x,y),crushed);
    // Check their actual positions as kerb lamps can overhang their indexed tile.
    const reach=Math.ceil(Math.hypot(t.length,t.width)/2);
    for (let y=Math.floor(t.y)-reach;y<=Math.floor(t.y)+reach;y++) for (let x=Math.floor(t.x)-reach;x<=Math.floor(t.x)+reach;x++) {
      const post=Lamps.kerbAt(area,x,y);
      if (post===undefined || Demolition.infoOf(Demolition.stateOf(area),post).status!=="standing") continue;
      const spot=area.objects[post].kerb;
      if (Traffic.overlap(t,{x:spot.x,y:spot.y,length:.3,width:.3,angle:0})) crushed.push([x,y]);
    }
    const soft=crushed.filter(([x,y])=>Demolition.crushable(area,x,y));
    if (soft.length) tankImpact({vehicle:t,other:null,speed:Math.abs(t.speed),tiles:soft,x:t.x,y:t.y,crush:true});
    // Wrecks under the tracks are squashed flat.
    for (const v of roadObstacles()) if (v!==t && v.wrecked && !v.crushed && Traffic.overlap(t,v)) {
      v.crushed=true; Demolition.puff(area,v.x,v.y,.3,10,[90,86,80]); shakeAt(v.x,v.y,2);
    }
  }
  // What the tank drove into: buildings come down, vehicles are wrecked, the
  // tank itself only gets a knock.
  function tankImpact(bump) {
    const t=bump.vehicle?.tank?bump.vehicle:bump.other, other=bump.vehicle===t?bump.other:bump.vehicle;
    if (!scene) return;
    if (other && !other.wrecked && !other.tank) {
      const side=(other.x-t.x)*Math.sin(t.angle)-(other.y-t.y)*Math.cos(t.angle)<0?1:-1;
      if (Traffic.damage(other,100,side)) { wreckVehicle(other); mapStamp=-Infinity; tankKill(); }
      shakeAt(other.x,other.y,4);
    }
    const tiles=(bump.tiles ?? []).filter(([x,y])=>bump.crush || !area.walkable(x,y));
    if (!tiles.length) return;
    // Hard hits are worth a puff of dust and a jolt, not every frame.
    if (!bump.crush) {
      if(time-(t.ramAt ?? -9)<.35) return;
      t.ramAt=time;
    }
    const result=Demolition.crash(area,tiles,Math.max(3,bump.speed),{...bump,ram:true,from:{x:t.x,y:t.y}});
    if (!result.collapses.length && !result.cracked.length && !result.windows.length) return;
    if (!bump.crush) countBuildings(result);
    reportArenaDamage(result);
    if (!bump.crush) { Demolition.puff(area,bump.x,bump.y,.45,16,[150,147,139]); shakeAt(bump.x,bump.y,5); t.rockV=(t.rockV ?? 0)-1.2; }
    const dirty=growCracks(emptyRect(),result);
    for (const order of result.collapses) {
      const r=beginCollapse({...order,source:"tank"});
      if (r) grow(dirty,r.c0,r.r0,r.c1,r.r1);
    }
    queueRepaint(dirty);
    drive.forgetTiles();
    mapStamp=-Infinity;
  }
  // The main gun: a shell flies flat and fast along the barrel and goes off
  // like a stick of TNT on the first thing it meets.
  const SHELL_SPEED=30, SHELL_RANGE=20;
  function muzzle(t) {
    const yaw=t.angle+(t.turret ?? 0), rx=t.x+Math.cos(t.angle)*-.25, ry=t.y+Math.sin(t.angle)*-.25;
    return {x:rx+Math.cos(yaw)*3.45,y:ry+Math.sin(yaw)*3.45,z:1.2,yaw};
  }
  function fireCannon(yaw) {
    const t=car;
    if (!t?.tank || !t.occupied || t.wrecked || (t.reload ?? 0)>0 || finished || expandedMap || battle.hp<=0 || area!==Split) return false;
    if(Number.isFinite(yaw)) t.turret=yaw-t.angle;
    const m=muzzle(t);
    shells.push({x:m.x,y:m.y,z:m.z,vx:Math.cos(m.yaw)*SHELL_SPEED,vy:Math.sin(m.yaw)*SHELL_SPEED,run:0,from:{x:t.x,y:t.y},trail:[]});
    t.reload=1.2; t.recoil=1; t.flash=.14; t.rockV=(t.rockV ?? 0)-2.4;
    shakeAt(t.x,t.y,6);
    if (!motionPreference.matches) {
      for (let i=0;i<5;i++) Demolition.clouds.push({kind:"smoke",area,x:m.x+Math.cos(m.yaw)*i*.25,y:m.y+Math.sin(m.yaw)*i*.25,z:m.z,
        vx:Math.cos(m.yaw)*(1.4-i*.2),vy:Math.sin(m.yaw)*(1.4-i*.2),r0:.2,r1:.7+i*.1,rise:.5,age:0,delay:i*.03,life:1.6,
        seed:Math.floor(Math.random()*65536),tint:[178,174,166]});
      // The blast lifts dust off the ground round the hull.
      Demolition.puff(area,t.x+Math.cos(m.yaw)*1.4,t.y+Math.sin(m.yaw)*1.4,.05,14,[150,140,116]);
    }
    updateHud();
    return true;
  }
  function stepShells(dt) {
    for (let k=shells.length-1;k>=0;k--) {
      const shot=shells[k], steps=Math.max(1,Math.ceil(SHELL_SPEED*dt/.15));
      let hit=false;
      for (let i=0;i<steps && !hit;i++) {
        shot.x+=shot.vx*dt/steps; shot.y+=shot.vy*dt/steps;
        shot.run+=SHELL_SPEED*dt/steps;
        shot.z=1.2-shot.run*shot.run*.0028;
        hit=shot.z<=.05 || shot.run>=SHELL_RANGE || chargeStrikes(shot.x,shot.y,shot.z,{flight:{from:shot.from},own:tank});
      }
      shot.trail.unshift({x:shot.x,y:shot.y,z:shot.z});
      shot.trail.length=Math.min(shot.trail.length,6);
      if (!hit) continue;
      shells.splice(k,1);
      detonate({x:shot.x,y:shot.y,source:"player",tank:true});
    }
  }
  function shellGlyphs() {
    for (const shot of shells) {
      sign(shot.x,shot.y,shot.z,"*",0xfff4b0);
      shot.trail.forEach((p,i)=>{ if(i) sign(p.x,p.y,p.z,i<3?"=":"-",i<3?0xffb35a:0xb0a898); });
    }
  }
  // A thin line along the gun and a ring where the shell would land.
  function gunSight() {
    const t=car, m=muzzle(t), px=1/viewport.scale;
    let end={x:m.x,y:m.y,z:m.z}, run=0;
    while (run<SHELL_RANGE) {
      run+=.25;
      const p={x:m.x+Math.cos(m.yaw)*run,y:m.y+Math.sin(m.yaw)*run,z:1.2-run*run*.0028};
      end=p;
      if (p.z<=.05 || chargeStrikes(p.x,p.y,p.z,{flight:{from:{x:t.x,y:t.y}},own:t})) break;
    }
    const ready=!(t.reload>0);
    ctx.save();
    ctx.setLineDash([6*px,9*px]);
    ctx.lineWidth=2*px;
    ctx.strokeStyle=ready?"rgba(255,222,140,.9)":"rgba(255,255,255,.55)";
    ctx.beginPath(); ctx.moveTo(...project(m.x,m.y,m.z).slice(0,2)); ctx.lineTo(...project(end.x,end.y,end.z).slice(0,2)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    for (let i=0;i<=24;i++) {
      const a=i*Math.PI/12, [u,v]=project(end.x+Math.cos(a)*.55,end.y+Math.sin(a)*.55,end.z+.05);
      if (i) ctx.lineTo(u,v); else ctx.moveTo(u,v);
    }
    ctx.lineWidth=4*px; ctx.strokeStyle="rgba(40,16,8,.7)"; ctx.stroke();
    ctx.lineWidth=2*px; ctx.strokeStyle=ready?"#ff8a4a":"#9a948a"; ctx.stroke();
    ctx.restore();
  }

  // --- Police, fire brigade and ambulances (dist/emergency.js) -----------------
  const emergencyOpen=()=>area===Split && (!hole.started || hole.phase==="after");
  const callOut=event=>emergencyOpen()?Emergency.report(area,event):null;

  // These two venues can fracture but never go through Poljud's collapse.
  function reportArenaDamage(result) {
    if(area!==Split) return;
    const state=Demolition.stateOf(area);
    const changed=new Set([...result.cracked,...result.windows.map(window=>window.index)]);
    for(const index of changed) {
      const o=area.objects[index];
      if(o.type!=="northArena" && o.type!=="smallStadium") continue;
      const info=Demolition.infoOf(state,index);
      if(info.level>=3) AirResponse.story(index,o.x+o.w/2,o.y+o.d/2,info.stats.H);
    }
  }
  // A charge that brought nothing down: a patrol looks in. A building it
  // cracked badly may catch, and burns from the roof.
  function reportBlast(x,y,result) {
    if (!emergencyOpen()) return;
    const s=Demolition.stateOf(area);
    for (const index of result.cracked) {
      const info=Demolition.infoOf(s,index), st=info.stats;
      if (info.status!=="standing" || info.level<2 || !st || st.H<2 || !["pancake","shell","sectional","domino","landmark"].includes(info.kind)) continue;
      if (Math.random()>.5) continue;
      const o=area.objects[index], b=st.base, inside=(v,lo,hi)=>Math.max(lo+.4,Math.min(hi-.4,v));
      callOut({x:inside(x,b.x0,b.x1),y:inside(y,b.y0,b.y1),z:Math.min(st.H,st.bodyH)+.1,level:2,fire:true,wide:Math.min(o.w,o.d)/2,
        kind:"roof",axis:o.w>=o.d?0:Math.PI/2});
      return;
    }
    callOut({x,y,level:1});
  }
  // Where a collapse burns depends on what came down and where it was hit
  // from: a seat of fire by the charge, then wherever the wreckage fell.
  function reportCollapse(collapse,index,hit=null) {
    if (area!==Split) return;
    const o=area.objects[index], {kind,H}=collapse, {x,y}={x:o.x+o.w/2,y:o.y+o.d/2};
    // A ship going down in the harbour is beyond the fire brigade's reach.
    if (kind==="sink" || Demolition.breakawayType(o.type)) return;
    if(Demolition.parkedVehicle(o.type)) {
      blastEffect(x,y,o.type==="portParkedCoach"?1.45:1.05);
      callOut({x,y,level:2,fire:true,z:.45,kind:"fuel"});
      return;
    }
    if (kind==="bastion") {
      if (emergencyOpen()) callOut({...collapse.centre,level:1,fire:false});
      return;
    }
    AirResponse.losePad(o.type);
    if (kind==="domino" || highRise(o,kind,H)) AirResponse.story(index,x,y,H,collapse.delay);
    if (!emergencyOpen()) return;
    const between=(a,b)=>a+Math.random()*(b-a);
    if (kind==="domino") {
      const groups=[...collapse.groups].sort((a,b)=>a.t0-b.t0), after=g=>collapse.delay+g.t0+between(1,2.6);
      const spots=[], radial=g=>Math.atan2(g.y-y,g.x-x);
      const put=(g,out,round,heat,delay=after(g))=>{
        const a=radial(g);
        spots.push({x:g.x+Math.cos(a)*out-Math.sin(a)*round,y:g.y+Math.sin(a)*out+Math.cos(a)*round,z:.8,
          heat,delay,axis:a+Math.PI/2+between(-.3,.3)});
      };
      // The seat of the blast burns hardest.
      put(groups[0],between(-.6,.4),0,2.3,collapse.delay+.6);
      put(groups[1] ?? groups[0],between(.2,1.4),between(-.8,.8),1.5);
      put(groups[2] ?? groups[0],between(-1.4,-.4),between(-.8,.8),1);
      // Then a few pockets where something caught on the way round, unevenly
      // spaced, each its own size.
      let at=3+Math.floor(between(2,8));
      while (at<groups.length && spots.length<12) {
        const heat=between(.7,1.9);
        put(groups[at],between(-1,1.2),between(-.6,.6),heat);
        if (heat>1.2 && Math.random()<.6) put(groups[at],between(-1.6,1.6),between(1.2,2.4),heat*between(.45,.7));
        at+=Math.floor(between(4,13));
      }
      callOut({x,y,level:3,wide:Math.max(o.w,o.d)/2,spots,engines:4,
        fuel:(a,b)=>groups.some(g=>Math.hypot(g.x-a,g.y-b)<3.2)});
      return;
    }
    if (["tree","prop","light"].includes(kind) || (kind==="topple" && H<4)) {
      if(!Emergency.woodTree(o) && collapse.source!=="tank") callOut({x,y,level:1,fire:false});
      return;
    }
    const b=collapse.base, fuel=(a,c)=>a>b.x0-2 && a<b.x1+2 && c>b.y0-2 && c<b.y1+2;
    // Towards the side the charge was on.
    const toward=hit ?? {x,y};
    const seat={x:Math.max(b.x0,Math.min(b.x1,toward.x+between(-.8,.8))),y:Math.max(b.y0,Math.min(b.y1,toward.y+between(-.8,.8)))};
    const loose=()=>({x:between(b.x0,b.x1),y:between(b.y0,b.y1)});
    const great=kind==="tower" || (H>=5 && o.w*o.d>=70) || H>=9;
    if (great) {
      const reach=Math.max(o.w,o.d)/2+4, fall=collapse.delay+collapse.duration;
      const spots=[{...seat,z:.8,heat:2.1,delay:fall*.7,reach}];
      const more=Math.floor(between(2,5));
      for (let i=0;i<more;i++) spots.push({...loose(),z:.8,heat:between(.7,1.6),delay:fall*between(.8,1.6),reach});
      callOut({x,y,level:3,wide:Math.max(o.w,o.d)/2,spots,engines:Math.min(3,Math.ceil(spots.length/2)),fuel});
      return;
    }
    // A house: the fire starts by the charge and may catch the far end later.
    const incident=Emergency.report(area,{...seat,level:2,wide:Math.max(o.w,o.d)/2,z:.5,fuel,axis:Math.random()*Math.PI});
    if (incident?.fires.length && o.w*o.d>=12 && Math.random()<.5)
      callOut({...loose(),level:2,fire:true,z:.5,wide:Math.max(o.w,o.d)/2,fuel});
  }
  // Boats the water bomber must not skim through.
  const seaTraffic=()=>[...voyage.locals.fleet,...voyage.marina,voyage.cruise,voyage.boat,...voyage.reefs,ship.afloat?ship:null]
    .filter(o=>o && !o.sink && Number.isFinite(o.x) && Number.isFinite(o.y));
  function stepEmergency(dt) {
    if(area===Split) {
      const crash=AirResponse.step(dt,surfacePoint);
      if(crash?.occupied) crashHelicopter(crash);
      else if(crash) {
        if(seaAt(crash.x,crash.y)) waterBlastEffect(crash.x,crash.y,1.5);
        else {
          blastEffect(crash.x,crash.y,1.6,crash.z);
          callOut({...crash,level:2,fire:true,kind:"fuel"});
        }
      }
      Canadair.step(dt,area,{calm:motionPreference.matches,avoid:seaTraffic,hold:Boolean(flight),heightOf:objectHeight});
    }
    const onFoot=!car.occupied && !ship.afloat && !flight && !AirResponse.piloted;
    // The clean-up vehicles are as solid as any other, to each other too.
    const burn=Emergency.step(dt,area,onFoot?player:null,motionPreference.matches,
      {vehicles:area===Split?[...traffic.vehicles,...drive.vehicles,...Construction.vehicles.filter(v=>v.state!=="parked")]:[],
        eye:player,wildfires:emergencyOpen(),visible:onScreen,signals:area===Split?traffic.signals:[]});
    if (burn && battle.hp>0) fight.hurtPlayer(burn,"tnt");
  }
  // Traffic lights stand on the kerb, off the tile grid. The 4×4 snaps one
  // off its base if it hits it at pace; it falls away from the car and the
  // light stops working until it is stood up again.
  function breakSignals(dt) {
    for (const signal of traffic.signals) {
      if (signal.broken) {
        // Some while later it is stood up again.
        signal.down=(signal.down ?? 0)+dt;
        if(signal.down<45 || (car.occupied && Traffic.bodyDistanceSquared(car,signal)<9)) signal.tilt=Math.min(1.5,(signal.tilt ?? 0)+dt*3.2);
        else if((signal.tilt-=dt*.7)<=0) {
          Object.assign(signal,{broken:false,tilt:0,down:0});
          Demolition.puff(area,signal.x,signal.y,.2,6,[210,210,200]);
        }
        continue;
      }
      if (!car.occupied || Math.abs(car.speed)<(car.tank?.3:2.2) || Traffic.bodyDistanceSquared(car,signal)>(car.tank?.5*.5:.3*.3)) continue;
      const dx=signal.x-car.x, dy=signal.y-car.y, d=Math.hypot(dx,dy) || 1;
      Object.assign(signal,{broken:true,tilt:0,fallX:dx/d,fallY:dy/d});
      Demolition.puff(area,signal.x,signal.y,.4,10,[170,170,160]);
      shakeAt(signal.x,signal.y,2.5);
    }
  }
  function stepHydrants(dt) {
    for(const hydrant of Split.hydrants) {
      const {index,x,y}=hydrant;
      if(!brokenHydrants.has(index) || !onScreenAt(x,y,5)) continue;
      const carry=brokenHydrants.get(index)+dt*(motionPreference.matches?4:27), count=Math.floor(carry);
      brokenHydrants.set(index,carry-count);
      if(count) Demolition.hydrantSpray(Split,x,y,count);
    }
  }
  function breakRoadProps(from) {
    const radius=Math.hypot(car.length,car.width)/2;
    const state=Demolition.stateOf(area);
    for(let y=Math.floor(car.y-radius);y<=Math.floor(car.y+radius);y++) {
      for(let x=Math.floor(car.x-radius);x<=Math.floor(car.x+radius);x++) {
        if(!Traffic.overlap(car,{x:x+.5,y:y+.5,angle:0,length:1,width:1})) continue;
        for(const index of Demolition.breakawayAt(area,x,y)) {
          const info=Demolition.infoOf(state,index);
          if(info.status!=="standing") continue;
          const {x:west,y:north,w,d}=info.o;
          const base=hydrantBases.get(index) ?? {x:west+w/2,y:north+d/2};
          if(Traffic.bodyDistanceSquared(car,base)>.30**2) continue;
          info.status="falling";
          queueRepaint(beginCollapse({index,from}));
        }
      }
    }
  }
  function stepVehicleEffects(dt) {
    for (const vehicle of roadObstacles()) {
      if (vehicle.unit && !vehicle.wrecked) continue;
      vehicle.impactTime=Math.max(0,vehicle.impactTime-dt);
      if (vehicle.wrecked) vehicle.wreckAge+=dt;
      if (vehicle.condition>45 || (!vehicle.drivable && vehicle.wreckAge>8) || !onScreen(vehicle)) continue;
      vehicle.smokeClock-=dt;
      if (vehicle.smokeClock>0) continue;
      vehicle.smokeClock=vehicle.wrecked?.42:.65;
      Demolition.vehicleSmoke(area,vehicle);
    }
  }
  function replaceWreckedVehicles(now) {
    const obstacles=[...traffic.vehicles,...drive.vehicles,...Emergency.units,...Construction.vehicles];
    const nearbyPlayer=area===Split && !ship.afloat && !AirResponse.piloted?player:null;
    for(const vehicle of obstacles) {
      if(!vehicle.wrecked) continue;
      const fleet=vehicle.drivable?drive:vehicle.unit?Emergency:traffic;
      if(!fleet.replace(vehicle,now,obstacles,nearbyPlayer)) continue;
      if(vehicle===tank) Bunker.reset(bunker);
      if(vehicle.drivable) markCars();
      lastDraw=mapStamp=-Infinity;
      queueProgress();
    }
  }
  function stepDemolition(dt) {
    Demolition.calm=motionPreference.matches;
    const {detonated,finished:landed}=Demolition.step(dt,area,chargeStrikes);
    for (const charge of detonated) detonate(charge);
    for (const c of Demolition.collapses)
      if (c.rumble && c.area===area && !c.done && c.delay<=0) shakeAt(c.centre.x,c.centre.y,Demolition.rumble(c));
    for (const collapse of landed) {
      commitRuin(collapse,Demolition.finish(collapse));
      landing(collapse);
    }
    flushRepaints();
    publishDamage();
    for (const b of blasts) b.age+=dt;
    while (blasts.length && blasts[0].age>2.2) blasts.shift();
    for (const depot of Demolition.depots(area)) {
      if (ship.afloat || car.occupied || battle.items.tnt>=Demolition.bagSize || Math.hypot(player.x-depot.x,player.y-depot.y)>1.35) continue;
      battle.items.tnt=Demolition.bagSize;
      fight.effect("pickup",player,1.6,{item:"tnt"});
    }
  }
  // Waves: the wake of the boat at the helm, scuttled boats settling,
  // ripples round a stick floating with its fuse lit.
  const wakeSize=b=>b.cruise?{length:4.9,beam:1.5,big:true}:b.great?{length:10,beam:3,big:true}:{length:1.6,beam:.75};
  function stepWater(dt) {
    Sailing.waves.step(dt);
    if (area!==Split) return;
    voyage.drift(dt);
    voyage.locals.step(dt,onScreen,simulation);
    if (ship.afloat && !ship.sink && !ship.attack) Sailing.waves.wake(area,ship,dt,wakeSize(ship));
    if (ship.afloat && ship.sink && !ship.rung) {
      ship.rung=true;
      Sailing.waves.ring(area,ship.x,ship.y,{rx:ship.cruise?1.5:.5,speed:1.5,life:4,crests:3,foam:2,strength:1,delay:ship.cruise?1.5:.8});
    }
    for (const c of Demolition.charges) {
      if (c.area!==area || !c.afloat) continue;
      c.ripple=(c.ripple ?? 0)-dt;
      if (c.ripple>0) continue;
      c.ripple=.55;
      Sailing.waves.ring(area,c.x,c.y,{rx:.15,speed:.7,life:1.5,crests:1,strength:.7});
    }
  }
  // A toppled tower lands: it hurts whoever stood there and crushes what it
  // falls on, which may come down in turn.
  function landing(collapse) {
    if(Demolition.breakawayType(collapse.type)) return;
    const result=Demolition.crush(collapse), {collapses,zones}=result;
    if (!zones.length) return;
    const heavy=collapse.kind!=="tree" && collapse.kind!=="prop";
    for (const zone of zones) {
      const end={x:zone.x+zone.dir.x*zone.length*.7,y:zone.y+zone.dir.y*zone.length*.7};
      shakeAt(end.x,end.y,heavy?4+Math.min(10,collapse.H*.7):1.5);
      Demolition.puff(collapse.area,end.x,end.y,.3,heavy?40:12);
      if (!flight && !ship.afloat && Demolition.inZone(player,zone)) fight.hurtPlayer(heavy?34:12,"tnt");
      for (const e of battle.enemies)
        if (e.hp>0 && !e.dormant && !e.npc && !e.friendly && Demolition.inZone(e,zone)) fight.hurtEnemy(e,heavy?70:20,1.2);
    }
    const dirty=growCracks(emptyRect(),result);
    for (const order of collapses) {
      const r=beginCollapse({...order,source:collapse.source});
      if (r) grow(dirty,r.c0,r.r0,r.c1,r.r1);
    }
    queueRepaint(dirty);
  }
  // Leaving an area: finish its collapses, take back lit charges.
  function flushDemolition() {
    if (!scene) return;
    const {finished:done,refunded}=Demolition.flush(area);
    for (const {collapse,ruin} of done) commitRuin(collapse,ruin);
    flushRepaints();
    publishDamage();
    // Charges still lit go back in the bag, which never holds more than it can.
    battle.items.tnt=Math.max(battle.items.tnt,Math.min(Demolition.bagSize,battle.items.tnt+refunded));
    blasts.length=0; shake.amp=0;
  }
  // The falling part of each collapse, drawn over the terrain. Each frame the
  // moved faces are rasterised into a small buffer on the world grid and only
  // cells in front of the baked scene are stamped.
  const layers=[];
  function buildLayers() {
    layers.length=0;
    if (!scene || !viewport) return;
    const vc0=Math.max(0,Math.floor(-viewport.dx/viewport.scale/world.cellX)-1);
    const vr0=Math.max(0,Math.floor(-viewport.dy/viewport.scale/world.cellY)-1);
    const vc1=Math.min(world.columns-1,Math.ceil((viewport.width-viewport.dx)/viewport.scale/world.cellX)+1);
    const vr1=Math.min(world.rows-1,Math.ceil((viewport.height-viewport.dy)/viewport.scale/world.cellY)+1);
    const view=`${vc0},${vr0},${vc1},${vr1},${demolitionStats.repaints}`;
    for (const c of Demolition.collapses) {
      if (c.area!==area || c.done) continue;
      const t=Math.min(1,c.age/Math.max(.001,c.duration));
      if (c.layer && time-c.layer.time<1/30 && c.layer.view===view) { layers.push(c.layer); continue; }
      const started=performance.now();
      const {positions,faces}=Demolition.posed(c,t);
      const ruin=c.ruin.filter(f=>!f.torn?.fallen);
      const ruinPositions=ruin.map(f=>Demolition.ruinShape(c,f,t));
      let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
      for (const set of [positions,ruinPositions]) for (const quad of set) if (quad) for (const [x,y,z] of quad) {
        const [u,v]=project(x,y,z);
        u0=Math.min(u0,u); u1=Math.max(u1,u); v0=Math.min(v0,v); v1=Math.max(v1,v);
      }
      const c0=Math.max(vc0,Math.floor(u0/world.cellX)-1), c1=Math.min(vc1,Math.ceil(u1/world.cellX)+1);
      const r0=Math.max(vr0,Math.floor(v0/world.cellY)-1), r1=Math.min(vr1,Math.ceil(v1/world.cellY)+1);
      if (c1<c0 || r1<r0) { c.layer=null; continue; }
      const cols=c1-c0+1, rows=r1-r0+1;
      const grid={cellX:world.cellX,cellY:world.cellY,columns:cols,rows};
      const buf=buffer(grid);
      const ox=c0*world.cellX, oy=r0*world.cellY;
      const local=(x,y,z)=>{const [u,v,d]=project(x,y,z);return [u-ox,v-oy,d];};
      rasterMoved(buf,faces,positions,grid,local);
      rasterMoved(buf,ruin,ruinPositions,grid,local);
      for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
        const i=r*cols+k;
        if (buf.glyphs[i] && buf.depth[i]<=still.depthAt(c0+k,r0+r)) buf.glyphs[i]=0;
      }
      const image=c.layer?.image ?? document.createElement("canvas");
      c.layer={...buf,c0,r0,cols,rows,image,time,view,clippedImage:c.layer?.clippedImage};
      paintCollapseLayer(c.layer,image,[]);
      layers.push(c.layer);
      demolitionStats.layer=performance.now()-started;
    }
  }

  function paintCollapseLayer(layer,image,blockers) {
    const {c0,r0,cols,rows,depth,glyphs,colors}=layer;
    if (image.width!==cols*stampW || image.height!==rows*stampH) {
      image.width=cols*stampW;
      image.height=rows*stampH;
    }
    const g=image.getContext("2d",{willReadFrequently:true}), data=g.createImageData(image.width,image.height);
    const rgba=new Uint32Array(data.data.buffer);
    for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
      const i=r*cols+c;
      if (!glyphs[i]) continue;
      const hidden=blockers.length && blockers.some(L=>{
        const x=c0+c-L.c0, y=r0+r-L.r0;
        if (x<0 || x>=L.cols || y<0 || y>=L.rows) return false;
        const j=y*L.cols+x;
        return L.glyphs[j] && L.depth[j]>=depth[i];
      });
      if (!hidden) copyStamp(rgba,r*stampH*image.width+c*stampW,image.width,glyphStamp(glyphs[i],colors[i],"terrain"));
    }
    g.putImageData(data,0,0);
  }

  function drawLayers() {
    for (const [i,L] of layers.entries()) {
      // Later collapses must still go behind closer rubble from earlier ones.
      const blockers=layers.slice(0,i).filter(other=>other.c0<L.c0+L.cols && L.c0<other.c0+other.cols &&
        other.r0<L.r0+L.rows && L.r0<other.r0+other.rows);
      let image=L.image;
      if (blockers.length) {
        image=L.clippedImage ??= document.createElement("canvas");
        if (!L.clippedAgainst || blockers.length!==L.clippedAgainst.length || blockers.some((other,k)=>other!==L.clippedAgainst[k])) {
          paintCollapseLayer(L,image,blockers);
          L.clippedAgainst=blockers;
        }
      }
      ctx.drawImage(image,L.c0*world.cellX,L.r0*world.cellY,L.cols*world.cellX,L.rows*world.cellY);
    }
  }
  function demolitionGlyphs(now) {
    const calm=motionPreference.matches;
    for (const c of Demolition.charges) {
      if (c.area!==area || !onScreen(c)) continue;
      if (c.flight) arc(c.flight.to.x,c.flight.to.y,.55,.06,0xffb06a,"+",20,now*4);
      const tip=c.afloat?.16+.1*Math.max(0,c.fuse/Demolition.floatFuse):.5+.16*Math.max(0,c.fuse/Demolition.fuseTime)+(c.flight?c.z:0)+floorAt(area,c.x,c.y);
      if (calm) sign(c.x+.05,c.y+.02,tip+.06,"*",0xffd27a);
      else {
        const flick=Math.floor(now*28+c.id*3)%3;
        sign(c.x+.05,c.y+.02,tip+.07,"*+x"[flick],[0xfff4b8,0xffb347,0xff7a3a][flick]);
        for (let i=0;i<5;i++) {
          const a=now*19+i*1.26+c.id, r=.08+.22*((now*7+i*.37)%1);
          sign(c.x+.05+Math.cos(a)*r,c.y+.02+Math.sin(a)*r*.6,tip+.06+.16*((now*5+i*.3)%1),i%2?".":"'",i%3?0xffc96a:0xfff0b0);
        }
        // A thread of fuse smoke curls up and fades.
        for (let i=0;i<3;i++) {
          const k=(now*.7+i/3)%1, grey=Math.round(150-60*k);
          sign(c.x+.05+k*.22+Math.sin(now*3+i*2)*.05,c.y+.02-k*.12,tip+.25+k*.65,k<.45?":":".",grey<<16|grey<<8|(grey-6));
        }
      }
      // The danger ring pulses for the last two seconds.
      if (c.fuse<2.2) arc(c.x,c.y,Demolition.radius,.08,Math.floor(now*6)%2||calm?0xff6a4a:0xc9402c,calm?".":"!",64,now*.6);
    }
    // Dust from collapses and the smoke over each blast, as billowing puffs:
    // lit on top, shaded underneath, fraying at the edge as they thin.
    for (const cloud of Demolition.clouds) {
      if (cloud.area!==area || cloud.delay>0) continue;
      const smoke=cloud.kind==="smoke";
      const t=cloud.age/cloud.life, grow=1-Math.exp(-cloud.age*(smoke?1:1.4));
      const r=cloud.r0+(cloud.r1-cloud.r0)*grow;
      const frame=calm?0:Math.floor(cloud.age*(smoke?4:6));
      const shade=dv=>dv<0?1+.2*Math.min(1,-dv*1.5):1-(smoke?.3:.2)*Math.min(1,dv*1.5);
      if (smoke) {
        // Soot grey going paler as it rises; it breaks into separate billows
        // with gaps between them, and thins to wisps.
        const grey=56+46*t;
        blob(cloud.x,cloud.y,cloud.z+grow*cloud.rise,r,cloud.seed+frame,(d,n,du,dv,m)=>{
          if (m<.3+d*d*.55+t*.4-n*.12) return null;
          if (n<d*d*.6+t*.95-.2+(cloud.thin?.2:0)) return null;
          const k=shade(dv)*(.6+.7*m)+(n-.5)*.12;
          const dense=m+(1-d)*.3-t*.5;
          const glyph=dense>.9?"@":dense>.7?"%":dense>.5?"&":dense>.3?"o":":";
          return [glyph,rgbOf(grey*k,grey*.97*k,grey*.94*k)];
        },cloud.seed);
        continue;
      }
      const [tr,tg,tb]=cloud.tint;
      blob(cloud.x,cloud.y,cloud.z+grow*cloud.rise,r,cloud.seed+frame,(d,n,du,dv,m)=>{
        if (m*.9+n*.25<d*d*.9+t*.7-.05) return null;
        if (n<.35 && d>.7) return null;
        const k=(.62+.4*m)*shade(dv)*(1-t*.22);
        const band=m-t*.3;
        const glyph=band>.72?"@":band>.56?"%":band>.4?"&":band>.24?":":".";
        return [glyph,rgbOf(tr*k,tg*k,tb*k)];
      },cloud.seed);
    }
    Demolition.glyphs(area,now,sign);
    if (area===Split) { Emergency.glyphs(area,now,{sign,blob,onScreen,calm}); Canadair.glyphs(area,now,{sign,onScreen,calm}); }
    for (const b of blasts) {
      if (b.area!==area) continue;
      if (b.wet) { waterColumn(b,calm); continue; }
      // Shock ring on the ground; under reduced motion a still ring, briefly.
      if (calm) { if (b.age<.3) arc(b.x,b.y,2.2,b.z+.1,0xe8c590,"o",72); }
      else if (b.age<.5) {
        const t=b.age/.5, r=.3+4.4*Math.sqrt(t);
        arc(b.x,b.y,r,b.z+.1,t<.4?0xfff4d2:0xe8c590,t<.3?"O":"o",84);
        arc(b.x,b.y,r*.86,b.z+.07,0xd9a26b,".",60,.3);
      }
      if (!calm) for (let i=0;i<3;i++) {
        const age=b.age-.09-i*.09;
        if (age<0 || age>.55) continue;
        const t=age/.55, angle=b.seed+i*2.4, reach=(.35+t*1.4)*b.size;
        const x=b.x+Math.cos(angle)*reach, y=b.y+Math.sin(angle)*reach;
        blob(x,y,b.z+.32+t*(.8+i*.16),(.27+Math.sin(Math.PI*t*.8)*.62)*b.size,b.seed+i*71,(d,n,du,dv,m)=>{
          if (d>.62+m*.25 || n<t*.64) return null;
          if (d<.45 && t<.36) return ["*",0xffe5a1];
          return t<.55?["%",0xf59b45]:["&",0x84604a];
        });
      }
      // The fireball: a white core blooming into orange, then a dark smoke
      // ball that breaks up so the building behind shows through.
      const life=calm?.5:1;
      if (b.age>life) continue;
      const t=b.age/life, frame=calm?0:Math.floor(b.age*24), size=b.size ?? 1;
      const r=Math.min(1.6,(calm?.9:.45+.7*Math.sqrt(Math.min(1,b.age/.35))+t*.1)*size);
      blob(b.x,b.y,b.z+(calm?.5:.35+b.age*1.2),r,b.seed+frame,(d,n,du,dv,m)=>{
        if (d>.7+.2*m+.1*n) return null;
        const heat=(1-d)*(1-t*1.15)+(m-.5)*.45+(n-.5)*.2-dv*.12;
        if (t>.45 && n<(t-.45)*1.3+.5) return null;
        if (heat>.78) return ["@",0xfffbe6];
        if (heat>.58) return ["#",0xffde7a];
        if (heat>.4) return ["%",0xffa643];
        if (heat>.24) return ["*",0xec6a2e];
        if (heat>.1) return ["+",0xa8402a];
        return [n>.5?"&":"%",rgbOf(64+m*44,58+m*38,54+m*32)];
      },calm?b.seed:b.seed+Math.floor(b.age*8));
    }
  }

  // A charge going off under the surface: a shock ring racing out over the
  // water, then a white column of spray that climbs, hangs and falls back
  // into a spreading skirt of foam.
  function waterColumn(b,calm) {
    const size=b.size ?? 1;
    if (calm) {
      if (b.age<.6) {
        arc(b.x,b.y,1.6,.06,0xe6f6f4,"o",56);
        blob(b.x,b.y,1.1,.9*size,b.seed,(d,n)=>d>.8+.2*n?null:[d<.5?"@":"%",0xeef8f6],b.seed);
      }
      return;
    }
    if (b.age<.45) {
      const t=b.age/.45, r=.3+5*Math.sqrt(t);
      arc(b.x,b.y,r,.06,t<.4?0xffffff:0xcfeeee,t<.3?"O":"o",96);
      arc(b.x,b.y,r*.8,.05,0x9fd6d8,".",64,.3);
    }
    // The flash under the water, a pale bulge before the column breaks.
    if (b.age<.18) blob(b.x,b.y,.15,(.5+b.age*3)*size,b.seed,(d,n)=>d>.85?null:[d<.4?"@":"O",d<.4?0xfffbe0:0xbfeff0],b.seed);
    const life=2.1;
    if (b.age>life) return;
    const t=b.age/life, rise=Math.min(1,b.age/.55), fall=Math.max(0,(b.age-.8)/1.3);
    const height=(3.8*Math.sqrt(rise)-2.6*fall*fall)*size, frame=Math.floor(b.age*16);
    // The column: puffs stacked up its height, widest at the crown, white and
    // dense at first, then breaking into falling sheets that thin to mist.
    const puffs=7;
    for (let i=0;i<puffs;i++) {
      const k=i/(puffs-1), z=.15+height*k;
      if (z<.05) continue;
      const crown=k>.7, r=((.55+.3*k+(crown?.3*rise:0))*(1+fall*.7))*size;
      const spread=fall*1.2*k, a=b.seed+i*2.3;
      blob(b.x+Math.cos(a)*spread*.3,b.y+Math.sin(a)*spread*.3,z,r,b.seed+i*31+frame,(d,n,du,dv,m)=>{
        const thin=t*.9+fall*.5;
        // It thins by dropping cells, never by going grey.
        if (d>.72+.25*m || n<thin*.9-.1+d*.3) return null;
        const lit=1.06-Math.max(0,dv)*.12;
        const dense=m+(1-d)*.35;
        const glyph=dense>.95?"@":dense>.72?"#":dense>.5?"%":"*";
        const g=dense>.6?[240,250,250]:[200,234,238];
        return [glyph,rgbOf(g[0]*lit,g[1]*lit,g[2]*lit)];
      },b.seed+i);
    }
    // The foam skirt where it falls back is a wave ring (waterBlastEffect):
    // glyph cells on open water read as dark squares.
  }

  function cementSmoke(elapsed) {
    for(const p of Cementara.plumes(elapsed)) {
      blob(p.x,p.y,p.z,p.radius,p.seed,(d,n,du,dv,m)=>{
        const density=m*.72+n*.25-d*d*.56-p.t*.33;
        if (density<.10) return null;
        const shade=124+71*density-30*dv+13*p.t;
        const glyph=density>.56?"@":density>.42?"%":density>.27?"o":density>.18?":":".";
        return [glyph,rgbOf(shade+5,shade+4,shade)];
      });
    }
  }
  const rgbOf=(r,g,b)=>Math.max(0,Math.min(255,Math.round(r)))<<16|Math.max(0,Math.min(255,Math.round(g)))<<8|Math.max(0,Math.min(255,Math.round(b)));
  // Fill a round puff of glyphs (fireball, dust) straight into the overlay,
  // depth-tested as a sphere against the scene. paint(d,n,du,dv) returns
  // [glyph,rgb] or null; d is 0 at the centre and 1 at the rim, n is noise.
  function blob(x,y,z,radius,seed,paint,billow=seed) {
    const [u,v,depth]=project(x,y,z), R=radius*unit;
    const c0=Math.max(0,visibleCells.c0,Math.floor((u-R)/world.cellX)), c1=Math.min(world.columns-1,visibleCells.c1,Math.ceil((u+R)/world.cellX));
    const r0=Math.max(0,visibleCells.r0,Math.floor((v-R)/world.cellY)), r1=Math.min(world.rows-1,visibleCells.r1,Math.ceil((v+R)/world.cellY));
    for (let row=r0;row<=r1;row++) for (let col=c0;col<=c1;col++) {
      const du=((col+.5)*world.cellX-u)/R, dv=((row+.5)*world.cellY-v)/R, d=Math.sqrt(du*du+dv*dv);
      if (d>=1) continue;
      // m: a smooth field over ~5 cells for billows; n: per-cell grain.
      const fx=(col-u/world.cellX)/5+50, fy=(row-v/world.cellY)/4+50, ix=Math.floor(fx), iy=Math.floor(fy), ax=fx-ix, ay=fy-iy;
      const sx=ax*ax*(3-2*ax), sy=ay*ay*(3-2*ay);
      const m00=noise(ix,iy,billow), m10=noise(ix+1,iy,billow), m01=noise(ix,iy+1,billow), m11=noise(ix+1,iy+1,billow);
      const m=m00+(m10-m00)*sx+(m01-m00)*sy+(m00-m10-m01+m11)*sx*sy;
      const out=paint(d,noise(col,row,seed),du,dv,m);
      if (!out) continue;
      const near=depth+radius*Math.sqrt(1-d*d)*.8, index=row*world.columns+col;
      if (sceneDepth(col,row)<=near+.035 && (overlay.get(index)?.depth ?? -Infinity)<=near) overlay.set(index,{depth:near,glyph:out[0].charCodeAt(0),rgb:out[1]});
    }
  }
  // A short white flash over the blast.
  function drawFlashes() {
    for (const b of blasts) {
      if (b.area!==area || b.age>(b.wet?.14:.24)) continue;
      if (b.wet) {
        // Under water the flash is a brief pale glow, not a fireball.
        const [x,y]=project(b.x,b.y,.2), t=b.age/.14, r=unit*(1.6+3*t), a=(motionPreference.matches?.18:.45)*(1-t);
        const glow=ctx.createRadialGradient(x,y,0,x,y,r);
        glow.addColorStop(0,`rgba(236,255,250,${a})`);
        glow.addColorStop(1,"rgba(160,230,230,0)");
        ctx.save(); ctx.globalCompositeOperation="lighter"; ctx.fillStyle=glow; ctx.fillRect(x-r,y-r,r*2,r*2); ctx.restore();
        continue;
      }
      const [x,y]=project(b.x,b.y,b.z+.6), t=b.age/.24, r=unit*(2.5+5*t);
      const glow=ctx.createRadialGradient(x,y,0,x,y,r);
      const a=(motionPreference.matches?.25:.7)*(1-t);
      glow.addColorStop(0,`rgba(255,250,228,${a})`);
      glow.addColorStop(.45,`rgba(255,196,110,${a*.55})`);
      glow.addColorStop(1,"rgba(255,140,60,0)");
      ctx.save();
      ctx.globalCompositeOperation="lighter";
      ctx.fillStyle=glow;
      ctx.fillRect(x-r,y-r,r*2,r*2);
      ctx.restore();
    }
  }

  // --- The saucer and the black hole on Marjan (blackhole.js) ------------------
  // blackhole.js owns the clock, the art and the rules. This is the glue to
  // what only game.js can reach: the baked scene, the collapse code, the HUD.
  function onScreenAt(x,y,margin=0) {
    if (!viewport) return false;
    const [sx,sy]=screenPoint(x,y,0), m=(margin+3)*unit*viewport.scale;
    return sx>-m && sx<viewport.width+m && sy>-m && sy<viewport.height+m;
  }
  const holeFx={sign,blob,project,rgbOf,unit,cellY:world.cellY,onScreen:onScreenAt,
    get calm() { return motionPreference.matches; }};
  const holeView=()=>({dpr:viewport.dpr,width:viewport.width,height:viewport.height,scale:viewport.scale,dx:viewport.dx,dy:viewport.dy});
  // Everything in the circle is taken out of the baked scene at once, under
  // the ignition flash, with one shadow update. Nothing changes on screen until
  // the crater blocks are redrawn under the void. No falling buildings: a
  // hundred collapses in three seconds is what made this stutter.
  function hideTargets() {
    Construction.abort(index=>Demolition.release(Split,index),new Set(hole.targets.map(t=>t.index)));
    const s=Demolition.stateOf(Split), changed=[];
    for (const target of hole.targets) {
      if(Demolition.infoOf(s,target.index).status!=="standing") continue;
      for(const f of scene.objectFaces(target.index)) {
        if(scene.pieces.has(f.index)) continue;
        changed.push(measure(f));
        scene.pieces.set(f.index,[]);
      }
    }
    if (changed.length) updateShadows(changed);
  }
  // The horizon reaches an object: bits of it fly in and, unless it is rock or
  // a landmark, its footprint turns to rubble.
  function consume(order) {
    const s=Demolition.stateOf(Split), info=Demolition.infoOf(s,order.index);
    if (info.status!=="standing") return;
    if(!restoringProgress) BlackHole.burst(hole,order,order.kind==="none"?1:3);
    if (info.kind==="none" || info.kind==="landmark") return;
    info.status="ruined"; s.ruined.add(order.index);
    const o=area.objects[order.index];
    setRubble(Demolition.rubbleTiles({area:Split,index:order.index,tiles:[{x:o.x,y:o.y,w:o.w,d:o.d}]}));
  }
  // The ground shakes for everyone on Marjan, less far away.
  function holeShake(strength,from=BlackHole.centre) {
    if (motionPreference.matches) return;
    const d=Math.hypot(player.x-from.x,player.y-from.y);
    shake.amp=Math.max(shake.amp,strength*Math.max(.2,1-d/70));
  }
  function craterFires() {
    const c=BlackHole.centre, spots=[];
    for (let i=0;i<48 && spots.length<5;i++) {
      const angle=i*Math.PI*(3-Math.sqrt(5)), r=BlackHole.rMax*(.73+World.noise(i,8,27)*.3);
      const x=c.x+Math.cos(angle)*r, y=c.y+Math.sin(angle)*r;
      if (!BlackHole.isLand(hole,x,y) || Split.tile(Math.floor(x),Math.floor(y))==="r" ||
        spots.some(spot=>Math.hypot(spot.x-x,spot.y-y)<4)) continue;
      const heat=[2.25,.85,1.95,1.1,.75][spots.length];
      spots.push({x,y,z:.12,heat,kind:"crater",axis:angle});
    }
    if (spots.length) Emergency.report(Split,{...c,level:3,wide:BlackHole.rMax,spots,engines:3});
  }
  function holeEvent(e) {
    const c=BlackHole.centre, o=hole.orb ?? BlackHole.orbSpot;
    switch (e.type) {
      case "thunder": holeShake(7); break;
      case "release":
        if(hole.ship) {
          const {x,y,z}=hole.ship;
          saucerPhoto=newsPhoto({x,y,z:z+.35,span:13,caption:"The unidentified craft over Telegrin.",
            mesh:BlackHole.shipModel(hole.ship,hole.t)});
        }
        break;
      case "land": Demolition.puff(Split,o.x,o.y,.3,34,[172,160,148]); holeShake(8); break;
      case "tick": holeShake(3+(5-e.n)*.6); break;
      case "ignite": hideTargets(); Demolition.puff(Split,c.x,c.y,.5,30,[130,96,180]); holeShake(15); break;
      case "hold": holeShake(9); break;
      case "collapse": holeShake(13); break;
      case "burst": {
        // The last of it goes off everywhere inside the crater.
        for (let i=0;i<4;i++) {
          const a=Math.random()*Math.PI*2, r=Math.sqrt(Math.random())*BlackHole.rMax*.78;
          const x=c.x+Math.cos(a)*r, y=c.y+Math.sin(a)*r;
          if (BlackHole.isLand(hole,x,y)) blastEffect(x,y,1.1+Math.random()*.5);
        }
        repaintCrater(true);
        craterFires();
        const extra=NewsDesk.alien([saucerPhoto,newsPhoto({...c,span:41,caption:"The crater left on Marjan after the shockwave."})].filter(Boolean));
        saucerPhoto=null;
        newsDesk.announce([extra]);
        holeShake(28);
        mapStamp=-Infinity;
        break;
      }
    }
  }
  // Once the void covers Marjan the ground under it is redrawn as a crater,
  // a few blocks a frame, so nothing is seen to change.
  function repaintCrater(all) {
    const started=performance.now();
    // A block is redrawn once the horizon is well past it, so the change is
    // under the void; a few ms a frame, so nothing stalls.
    while (hole.blockIndex<hole.blocks.length) {
      const b=hole.blocks[hole.blockIndex];
      if (!all && !hole.craterFull && b.far>hole.R-1.5) break;
      hole.blockIndex++;
      repaintScene(worldRect({x0:b.x0,y0:b.y0,x1:b.x1,y1:b.y1,z0:0,z1:7}));
      if (!all && performance.now()-started>5) break;
    }
  }
  function stepBlackHole(dt) {
    if (area!==Split || flight || !scene) return;
    if (!hole.started) {
      if (battle.hp<=0 || ship.afloat || AirResponse.piloted || !BlackHole.nearFlag(player.x,player.y)) return;
      BlackHole.start(hole);
      setCameraLocked(true);
    }
    for (const e of BlackHole.step(hole,dt,player)) holeEvent(e);
    for (const order of hole.orders.splice(0)) consume(order);
    repaintCrater(false);
    const c=BlackHole.centre, d=Math.hypot(player.x-c.x,player.y-c.y);
    if (!motionPreference.matches && hole.shake>0)
      shake.amp=Math.max(shake.amp,hole.shake*.6*Math.max(.12,1-(hole.R>1?Math.max(0,d-hole.R):d*.5)/45));
    // The sky opens: ease the view out so the whole thing can be seen.
    const T=BlackHole.time;
    if (hole.t>T.ignite-2 && hole.t<T.done && zoom>.62 && !motionPreference.matches) {
      zoom=Math.max(.62,zoom-dt*.16);
      updateCameraZoom();
    }
    // Too late: the hero is caught and spiralled in to the middle. Nothing
    // they do now changes anything; they die once the explosion is over.
    if (battle.hp>0 && !hole.dead && !AirResponse.piloted && BlackHole.swallows(hole,player.x,player.y)) {
      hole.dead=true;
      BlackHole.burst(hole,{x:player.x,y:player.y,w:1,dd:1,kind:"tree",type:"hero"},26);
      holeShake(10);
    }
    if (hole.dead && battle.fatalHit!=="blackhole") {
      // Whatever falls on a caught hero (the trees and the mast come down round them) cannot kill them early:
      // they die when the explosion is over, not before.
      if (battle.hp<=0) { battle.hp=1; battle.fatalHit=null; }
      clearDriveInput(); path=[]; battle.target=null; marker=null; battle.beam=null;
      if (!hole.absorbed) {
        const at=BlackHole.capture(hole,player,dt);
        player.x=at.x; player.y=at.y; player.angle=at.angle;
        if (hole.absorbed) { BlackHole.burst(hole,{x:player.x,y:player.y,w:1,dd:1,kind:"tree",type:"hero"},40); holeShake(14); }
      }
      if (BlackHole.doomed(hole)) {
        battle.hp=0; battle.fatalHit="blackhole";
        vehicleDeathAt=time;
      }
    }
  }
  function paintMapCrater() {
    if (hole.phase==="after" && craterOnMap!==mapCache) {
      const paint=mapCache.getContext("2d",{willReadFrequently:true});
      for (const t of hole.tiles) {
        if (t.d>BlackHole.rMax*.94) break;
        paint.fillStyle=t.d<6?"#2b2530":"#5c5450";
        paint.fillRect(t.x-area.west,t.y-area.north,1,1);
      }
      craterOnMap=mapCache;
    }
  }
  // The hole's changing horizon is drawn over the cached, permanent terrain.
  function drawHoleOnMap(g,px,py,size) {
    const c=BlackHole.centre;
    if (hole.R>.4 && hole.phase!=="after") {
      // Rows of tiles cut to the circle: land goes black, water goes dark violet.
      const R=hole.R;
      for (const [runs,fill] of [[hole.seaRuns,"#2a1a6acc"],[hole.landRuns,"#10041ae6"]]) {
        g.fillStyle=fill;
        for (const r of runs) {
          const dy=r.y+.5-c.y;
          if (Math.abs(dy)>=R) continue;
          const half=Math.sqrt(R*R-dy*dy), x0=Math.max(r.x0,c.x-half), x1=Math.min(r.x1+1,c.x+half);
          if (x1>x0) g.fillRect(px(x0),py(r.y),(x1-x0)*size+.4,size+.5);
        }
      }
      g.beginPath(); g.arc(px(c.x),py(c.y),R*size,0,2*Math.PI);
      g.strokeStyle="#ffb06acc"; g.lineWidth=1.4; g.stroke();
    }
    if (hole.phase==="fuse" || hole.phase==="grow" || hole.phase==="hold") {
      g.save();
      g.setLineDash([4,4]);
      g.beginPath(); g.arc(px(c.x),py(c.y),BlackHole.rMax*size,0,2*Math.PI);
      g.strokeStyle="#ff5a46"; g.lineWidth=1.3; g.stroke();
      g.restore();
    }
    if (!hole.started) {
      // A ping on the flag, so there is somewhere to go.
      const k=(time*.8)%1;
      g.beginPath(); g.arc(px(c.x),py(c.y),3+k*11,0,2*Math.PI);
      g.strokeStyle=`rgba(190,120,255,${1-k})`; g.lineWidth=1.6; g.stroke();
      g.beginPath(); g.arc(px(c.x),py(c.y),2.6,0,2*Math.PI);
      g.fillStyle="#d9a8ff"; g.fill();
    }
  }

  function setCameraLocked(locked) {
    camera.locked=locked;
    edge={x:0,y:0};
    ignoreEdge=locked;
    if (locked) { camera.x=player.x; camera.y=player.y; }
    cameraButton.textContent=locked ? "Unlock camera" : "Follow player";
    cameraButton.setAttribute("aria-pressed",String(locked));
    cameraButton.title=locked ? "Unlock camera for scouting" : "Lock camera to your character (Space)";
    updateMapHelp();
    lastDraw=-Infinity;
    mapStamp=-Infinity;
  }

  function panCamera(dx,dy) {
    if (camera.locked) setCameraLocked(false);
    const u=dx/(viewport.scale*unit), v=dy/(viewport.scale*unit*slope);
    const edge=area.panBounds ?? {x0:area.west+.5,x1:area.west+area.width-.5,y0:area.north+.5,y1:area.north+area.height-.5};
    camera.x=Math.max(edge.x0,Math.min(edge.x1,camera.x+u*axisX+v*axisY));
    camera.y=Math.max(edge.y0,Math.min(edge.y1,camera.y-u*axisY+v*axisX));
    hovered=null;
  }

  function scoutPoint(point) {
    if(flight || rift || reveal || orbitalSequence || journey.holding()) return;
    setCameraLocked(false);
    camera.x=point.x; camera.y=point.y;
    hovered=null;
    if(expandedMap) setMapExpanded(false);
    canvas.focus({preventScroll:true});
  }

  let viewRise=0, riseArea=null;
  function follow() {
    const flying=flight?.animate && !flight.swapped;
    if(flying) {
      camera.x=jet.x;
      camera.y=jet.y;
    } else if (camera.locked && area.indoor) {
      camera.x=area.focus.x;
      camera.y=area.focus.y;
    } else if (camera.locked) {
      const focus=ship.attack ? .24*Math.min(1,ship.attack) : 0;
      camera.x=player.x+(Sailing.wreck.x-player.x)*focus;
      camera.y=player.y+(Sailing.wreck.y-player.y)*focus;
      if(car.occupied && !car.wrecked && !motionPreference.matches) {
        const ahead=Math.max(-1.15,Math.min(2.15,car.speed*.24));
        camera.x+=Math.cos(car.angle)*ahead;
        camera.y+=Math.sin(car.angle)*ahead;
      }
      // While the saucer visits, the view drifts up towards it.
      const look=area===Split && !motionPreference.matches ? BlackHole.look(hole) : null;
      if (look) { camera.x+=(look.x-camera.x)*look.k; camera.y+=(look.y-camera.y)*look.k; }
      // At the crane and during a launch the view leaves the hero.
      if (area===Split && yardFocus()) {
        const launch=works.phase==="launching", c=works.crane, mend=works.repair?.pose;
        // A repair is watched from the quay: the ship, the crane and the hook in one view.
        const tx=mend ? mend.ship.x-1.5+((mend.hook?.x ?? mend.ship.x)-mend.ship.x)*.25 : launch ? works.ship.x-3 : (c.x+Works.berth.x)/2-2.5;
        const ty=mend ? mend.ship.y+3.5+((mend.hook?.y ?? mend.ship.y)-mend.ship.y)*.2 : launch ? works.ship.y+1 : (c.y-117)/2-2.5;
        craneView.x+=(tx-craneView.x)*.07; craneView.y+=(ty-craneView.y)*.07;
        camera.x=craneView.x; camera.y=craneView.y;
      } else {
        if(atGangway()) {
          const weight=.53*Works.clamp((7-Salvage.gap(player,Works.gangway))/4);
          camera.x+=(Works.anchorage.x-camera.x)*weight;
          camera.y+=(Works.anchorage.y-camera.y)*weight;
        }
        craneView.x=camera.x; craneView.y=camera.y;
      }
    }
    const padFocus=orbitalFraming();
    if(padFocus) {
      camera.x+=(launchPad.x-camera.x)*padFocus*.55;
      camera.y+=(launchPad.y-camera.y)*padFocus*.55;
    }
    const framed=realmFraming(zoom);
    if(framed && camera.locked) { camera.x=framed.x; camera.y=framed.y; }
    // In the Arena the view is held, wherever the pointer drags.
    const held=journey.framing(zoom);
    if(held && (camera.locked || journey.holding())) { camera.x=held.x; camera.y=held.y; }
    if(rift?.phase==="glide" && riftReturn) {
      const k=Rift.smooth(Rift.progress(rift));
      camera.x=rift.from.x+(riftReturn.x-rift.from.x)*k;
      camera.y=rift.from.y+(riftReturn.y-rift.from.y)*k;
    }
    if(heliCrashView) { camera.x=heliCrashView.x; camera.y=heliCrashView.y; }
    // The view climbs a flight of stairs gently.
    const orbitalShot=orbitalSequence?.shot;
    if(orbitalShot) { camera.x=orbitalShot.x; camera.y=orbitalShot.y; }
    const standing=floorAt(area,camera.x,camera.y);
    viewRise=Math.abs(standing-viewRise)>2 || area!==riseArea ? standing : viewRise+(standing-viewRise)*.14;
    riseArea=area;
    const crashHeight=heliCrashView?heliCrashView.height*.46*Math.max(.14,1-(time-heliCrashView.at)*.17):0;
    const altitude=orbitalShot?orbitalShot.z:flying?jet.z*.8:AirResponse.piloted?AirResponse.current().z*.9:crashHeight ||
      (camera.locked ? viewRise+padFocus*3.65 : 0);
    const [u,v] = project(camera.x,camera.y,altitude);
    viewport.dx = viewport.width*.5 - u*viewport.scale;
    viewport.dy = viewport.height*(viewport.width<750?.61:.59) - v*viewport.scale;
    if (shake.amp>.05 && !motionPreference.matches) {
      viewport.dx+=shake.amp*(Math.sin(time*71)+.55*Math.sin(time*39+1.3))/1.55;
      viewport.dy+=shake.amp*(Math.cos(time*63)+.5*Math.sin(time*47+.4))/1.5*.8;
    }
    const [px,py] = screenPoint(player.x,player.y,World.headTop(player.appearance)+groundAt(area,player.x,player.y)+beamLift());
    playerLabel.hidden=!!flight || AirResponse.piloted || Boolean(heliCrashView) || !!ship.attack || !!ship.sink || hole.dead || px<12 || px>viewport.width-12 || py<18 || py>viewport.height;
    playerLabel.style.left = `${px}px`;
    playerLabel.style.top = `${py-6}px`;
    updateDepartureSign();
    updateGarageEntrance();
    updateResnikSign();
  }

  // Messages sit in one column at the top; signs pinned to the world give way.
  const hudTop=document.querySelector("#hud-top");
  let hudClear=0;
  new ResizeObserver(()=>{ hudClear=hudTop.offsetHeight ? hudTop.offsetTop+hudTop.offsetHeight : 0; }).observe(hudTop);
  // Where the sign's foot goes, or null when there is no room for it.
  function signFoot(sign,x,y) {
    const width=sign.offsetWidth||180, height=sign.offsetHeight||40;
    if(!playerLabel.hidden) {
      const w=playerLabel.offsetWidth, h=playerLabel.offsetHeight;
      const lx=parseFloat(playerLabel.style.left), ly=parseFloat(playerLabel.style.top);
      if(Math.abs(x-lx)<(width+w)/2 && y>ly-h-6 && y-height<ly+8) y=ly-h-10;
    }
    return y-height<hudClear+4 ? null : y;
  }

  function updateGarageEntrance() {
    const point=CityPlan.garage.entrance;
    const [sx,sy]=screenPoint(point.x,point.y,1.15);
    const visible=area===Split && !ship.afloat && !flight && !finished && !expandedMap && !inGarage() &&
      Math.hypot(player.x-point.x,player.y-point.y)<=13 &&
      sx>=12 && sx<=viewport.width-12 && sy>=52 && sy<=viewport.height-12;
    garageEntrance.hidden=!visible;
    if(!visible) return;
    const left=Math.max(81,Math.min(viewport.width-81,sx));
    garageEntrance.style.left=`${left}px`;
    const foot=signFoot(garageEntrance,left,sy);
    garageEntrance.hidden=foot===null;
    garageEntrance.style.top=`${foot}px`;
    garageEntrance.style.setProperty("--sign-arrow",`${sx-left}px`);
  }

  function updateDepartureSign() {
    const {x,y}=Aviation.departures;
    const [sx,sy]=screenPoint(x,y,.75);
    const label=Kastela.flights.open?"Zagreb departures":"New destinations soon";
    if(departureSign.lastChild.textContent!==" "+label) departureSign.lastChild.textContent=" "+label;
    const visible=area===Split && !ship.afloat && !flight && !finished && !atGate() &&
      sx>=13 && sx<=viewport.width-13 && sy>=42 && sy<=viewport.height-12;
    departureSign.hidden=!visible;
    if(visible) {
      const left=Math.max(98,Math.min(viewport.width-98,sx));
      departureSign.style.left=`${left}px`;
      const foot=signFoot(departureSign,left,sy);
      departureSign.hidden=foot===null;
      departureSign.style.top=`${foot}px`;
      departureSign.style.setProperty("--sign-arrow", `${sx-left}px`);
    }
  }

  // Adaptive resolution: on a high-density screen that cannot keep up, draw
  // the canvas at a lower density, one step at a time and never below 1×, and
  // never step back up in this session, so the picture does not flicker
  // between sharpnesses. Screens at 1× are never touched.
  let renderDensity=Infinity;
  // The free camera can show a whole district. One pixel per CSS pixel
  // keeps the large ground copies cheap without changing world coordinates.
  function fitCanvas() {
    viewport.scouting=area===Split && !camera.locked && !flight && !reveal && !rift && !orbitalSequence &&
      viewport.scale*unit/viewport.base<=.405;
    const dpr=viewport.scouting ? Math.min(1,viewport.density) : viewport.density;
    if(viewport.dpr===dpr) return;
    viewport.dpr=dpr;
    canvas.width=Math.round(viewport.width*dpr);
    canvas.height=Math.round(viewport.height*dpr);
    paintGaps.length=0;
  }
  const paintGaps=[];
  function watchFrameRate(stamp,previous) {
    const gap=stamp-previous;
    // Ignore pauses, area switches and loading.
    if (!viewport || viewport.dpr<=1 || gap>100) { paintGaps.length=0; return; }
    paintGaps.push(gap);
    if (paintGaps.length<120) return;
    const average=paintGaps.reduce((a,b)=>a+b,0)/paintGaps.length;
    paintGaps.length=0;
    if (average<=22) return;
    renderDensity=Math.max(1,viewport.dpr-.25);
    resize();
  }

  function resize() {
    const { width,height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    zoom=Math.max(zoom,minimumZoom);
    updateCameraZoom();
    const base = Math.min(76, Math.max(31, Math.min(width/(width<750 ? 9.6 : 18),height/10.9)));
    const density=Math.min(window.devicePixelRatio || 1,2,renderDensity);
    viewport = {width,height,density,base,scale:base*(explorerView()?explorerCameraZoom():zoom)/unit};
    mapStamp=-Infinity;
    fitCanvas();
    follow();
    sizeMap();
    lastDraw = -Infinity;
  }

  function sceneDepth(col,row) {
    if (col<0 || row<0 || col>=world.columns || row>=world.rows) return -Infinity;
    let depth=still.depthAt(col,row);
    if (area===Split) depth=Math.max(depth,liner.depthAt(col,row));
    if (area.pieces) depth=Math.max(depth,scenery.depthAt(area,col,row));
    for (const L of layers) {
      const x=col-L.c0, y=row-L.r0;
      if (x<0 || y<0 || x>=L.cols || y>=L.rows) continue;
      const i=y*L.cols+x;
      if (L.glyphs[i]) depth=Math.max(depth,L.depth[i]);
    }
    return depth;
  }

  function sign(x, y, z, glyph, rgb, offsetX = 0, offsetY = 0) {
    // Marks laid on the ground come up with the deck or the terrace.
    if (z<.2) z+=floorAt(area,x,y);
    const [px, py, depth] = project(x, y, z);
    const col = Math.floor(px / world.cellX) + offsetX;
    const row = Math.floor(py / world.cellY) + offsetY;
    if (col < 0 || col >= world.columns || row < 0 || row >= world.rows) return;
    if (col < visibleCells.c0 || col > visibleCells.c1 || row < visibleCells.r0 || row > visibleCells.r1) return;
    const index = row * world.columns + col;
    if (Math.max(overlay.get(index)?.depth ?? -Infinity,sceneDepth(col,row)) > depth+.035) return;
    overlay.set(index,{depth,glyph:glyph.charCodeAt(0),rgb});
  }

  function circle(x, y, radius, tint, glyph = ".", phase = 0) {
    for (let i = 0; i < 18; i++) {
      const angle = i * Math.PI / 9 + phase;
      sign(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, .09, glyph, tint);
    }
  }

  // These actors already own a separate bitmap. Replay its exact crop and
  // outline while the pose and the scenery hiding it are both unchanged.
  // The bridges boats pass under (trogir.js places them across open water).
  const bridgeDecks=Split.objects.filter(o=>/Bridge$/.test(o.type));
  let parkedPictures=new WeakMap();
  function parkedPose(actor,now) {
    if(layers.length || actor.hurt || actor.impact || actor.impactTime>0 || actor.sink || actor.aground || actor.lights || actor.occupied) return null;
    const helicopter=actor.response && (actor.state==="parked" || actor.state==="grounded");
    const stopped=actor.vehicle && !actor.tank && !actor.unit && !actor.drivable && !actor.roadSpeed && !actor.wrecked;
    const moored=actor.maritime && !actor.afloat && !actor.attack &&
      (actor.cruise || actor.marina || actor===voyage.boat || actor.local && actor.state==="moored");
    if(!helicopter && !stopped && !moored) return null;
    // At wide zoom the bobbing of a moored boat moves a fraction of a
    // pixel. Sample that pose at 15 Hz, keeping the camera at full rate.
    if(moored && viewport.scale*unit/viewport.base>.405) return null;
    const phase=moored ? Math.floor(now*15) : 0;
    return [phase,actor.x,actor.y,actor.z,actor.angle,actor.pitch,actor.bank,actor.condition,
      actor.paint,actor.state,motionPreference.matches].join();
  }

  // Cache a distant actor's local pose, before occlusion. It still moves,
  // sorts, and passes behind scenery at the camera's full frame rate.
  const ambientPoses=new WeakMap();
  function drawAmbient(pose,pixels,grid,ox,oy,footDepth,small) {
    // When scouting, each cell covers about one pixel. Draw its shaded
    // ink directly instead of expanding it into a 6 by 8 letter first.
    if(small && !pixels.preview) {
      const sheet=document.createElement("canvas");
      sheet.width=grid.columns; sheet.height=grid.rows;
      const brush=sheet.getContext("2d",{willReadFrequently:true});
      const image=brush.createImageData(sheet.width,sheet.height);
      pixels.preview={sheet,brush,image};
    }
    const rgba=small && pixels.preview.image.data;
    if(small) rgba.fill(0);
    else pixels.glyphs.fill(0);
    const shift=footDepth-pose.footDepth;
    for(let j=0;j<pose.count;j++) {
      const i=pose.indices[j];
      const u=ox+(i%grid.columns+.5)*grid.cellX;
      const v=oy+(Math.floor(i/grid.columns)+.5)*grid.cellY;
      const scenery=sceneDepth(Math.floor(u/world.cellX),Math.floor(v/world.cellY));
      if(Math.max(scenery,yardView.craneDepth(u,v))>pose.depth[j]+shift+.14) continue;
      const ink=pose.ink[j];
      if(small) {
        rgba[i*4]=ink>>>24;
        rgba[i*4+1]=ink>>>16&255;
        rgba[i*4+2]=ink>>>8&255;
        rgba[i*4+3]=255;
      } else {
        pixels.glyphs[i]=ink&255;
        pixels.colors[i]=ink>>>8;
      }
    }
    if(small) {
      const {brush,image,sheet}=pixels.preview;
      brush.putImageData(image,0,0);
      ctx.drawImage(sheet,ox,oy,grid.columns*grid.cellX,grid.rows*grid.cellY);
    } else paintFigure(ctx,grid,pixels,ox,oy,undefined,true,false);
  }

  // Compare fine actor glyphs with scenery at the same projected position.
  let redrawsAt=-1, redraws=0;
  function drawActor(actor, now, cementElapsed) {
    const isPlayer = actor === player;
    const driven=actor===car && car.occupied && !car.wrecked;
    const isProjectile = Boolean(actor.type);
    const crane=actor===area.crane;
    // A crew's machines, one alone or several standing close and drawn as one.
    const machine=Boolean(actor.vehicle || actor.works);
    const scenery=crane || actor.orbitalRocket || actor.orbitalPad || actor.local || actor.bunker || actor.aircraft || actor.tram || actor.signal || actor.shoal || actor.cementPart || actor.cementMachine || actor.build && !actor.works;
    const grid=actor.extent ? siteGrid(actor) : actor.orbitalPad || actor.orbitalRocket ? orbitalGrid : actor.summoned ? catGrid : actor.bunker ? bunkerGrid : actor.tank ? tankGrid : actor.tram ? tramGrid : actor.canadair ? canadairGrid : actor.response ? responseGrid : actor.aircraft ? planeGrid : crane || actor.cruise || actor.cementMachine ? cruiseGrid : actor.vehicle ? trafficGrid :
      actor.maritime ? (actor.attack?octopusGrid:shipGrid) : actor.kind==="sphinx" ? sphinxGrid : actor.large ? monumentGrid : hero;
    // Figures stand on top of heaped earth (a fallen half of Gripe, a breach).
    const afoot=!scenery && !actor.aircraft && !machine && !actor.maritime;
    const lift=actor.summoned ? actor.lift : !afoot ? 0 : isPlayer || actor.hp!==undefined || actor.type==="pickup" || actor.citizen ?
      groundAt(area,actor.x,actor.y)+(isPlayer?beamLift():0) : floorAt(area,actor.x,actor.y);
    const [footX,footY,footDepth] = project(actor.x,actor.y,scenery ? actor.z ?? 0 : lift);
    const anchorX = grid.anchorX ?? grid.columns*grid.cellX/2, anchorY = grid.anchorY ?? grid.rows*grid.cellY*((actor.orbitalPad || actor.orbitalRocket) ? .84 : scenery || actor.maritime || actor.vehicle ? .56 : .82);
    const statue=actor.statue ?? (actor.kind==="grgur" || actor.kind==="sphinx" ? actor.kind : null);
    const waking=Boolean(statue) && !actor.dormant, k=viewport.dpr*viewport.scale;
    const parked=actor.vehicle && actor.drivable && !actor.tank && !actor.unit && !actor.occupied &&
      !actor.wrecked && !actor.lights && actor.condition===100;
    // A Canadair waiting on its stand changes only with its beacon.
    const idlePlane=actor.canadair && actor.state==="parked";
    const fixed=!layers.length && (actor.signal || parked || idlePlane || actor.orbitalPad && (!orbitalSequence || orbitalSequence.kind==="launch" && launchVehicle.arm===1));
    const poseKey=actor.orbitalPad?[salvage.orbital.phase,demolitionStats.repaints].join():actor.signal?[actor.color,actor.broken,actor.tilt,demolitionStats.repaints].join():
      parked?[actor.x,actor.y,actor.angle,actor.finish?.paint ?? actor.paint,actor.finish?.wheels,demolitionStats.repaints].join():
      idlePlane?[actor.x,actor.y,actor.angle,actor.doors,actor.probe,Math.sin(now*9)>.2,motionPreference.matches,demolitionStats.repaints].join():null;
    // Scaffolding and cranes are big and slow: redrawn a few times a second.
    const building=Boolean(actor.build && !actor.works);
    const kept=(waking || fixed || building) && keptFigures.get(actor);
    if(redrawsAt!==time) { redrawsAt=time; redraws=0; }
    const figureRate=statue==="grgur" && actor.pace>.05?18:12;
    if(kept && kept.k===k && (fixed?kept.poseKey===poseKey:time>=kept.time && (time-kept.time<1/(actor.live?30:building?(grid.columns*grid.rows>60000?8:12):figureRate) ||
        // Only so many site pictures a frame, but none waits long for its turn.
        building && !actor.live && redraws>=3 && time-kept.time<.5))) {
      const ox=footX-anchorX, oy=footY-anchorY;
      if(kept.glyphs) paintedActors.push({actor,ox,oy,grid,glyphs:kept.glyphs});
      copyKept(kept.image,ox,oy,k);
      return;
    }
    if(building) redraws++;
    const ox=footX-anchorX, oy=footY-anchorY;
    const parkedKey=parkedPose(actor,now);
    const picture=parkedPictures.get(actor);
    if(picture && picture.key===parkedKey) {
      if(picture.glyphs) paintedActors.push({actor,ox,oy,grid,glyphs:picture.glyphs});
      ctx.fillStyle="#08121c";
      for(const rect of picture.outline) ctx.fillRect(...rect);
      drawFigureCrop(ctx,picture,grid,ox,oy);
      return;
    }
    if(picture) parkedPictures.delete(actor);
    let pixels=actorBuffers.get(grid);
    if(!pixels) {
      const size=grid.columns*grid.rows;
      pixels={glyphs:new Uint8Array(size),colors:new Uint32Array(size),
        clip:{c0:0,r0:0,c1:grid.columns-1,r1:grid.rows-1}};
      actorBuffers.set(grid,pixels);
    }
    const small=viewport.scouting;
    const trafficPose=small && actor.routeIndex!==undefined &&
      actor.roadSpeed>0 && !actor.wrecked && !actor.lights && !actor.impactTime && !actor.hurt;
    const rate=trafficPose ? 12 : area===Split && actor.citizen ? simulation.poseRate(actor,viewport.scale*unit/viewport.base) : 0;
    const phase=Math.floor(now*rate+(trafficPose ? actor.routeIndex : actor.n ?? actor.id ?? 0)*.618);
    let ambient=rate && ambientPoses.get(actor);
    if(ambient && ambient.phase===phase && ambient.rate===rate && ambient.calm===motionPreference.matches &&
        (trafficPose ? Math.abs(actor.angle-ambient.angle)<.04 && Math.hypot(ox-ambient.ox,oy-ambient.oy)<unit :
          Math.hypot(ox-ambient.ox,oy-ambient.oy)<unit*.15)) {
      drawAmbient(ambient,pixels,grid,ox,oy,footDepth,small);
      return;
    }
    function localProject(x,y,z) {
      const [px,py,depth] = project(x,y,z+lift);
      const collapse=scenery || isPlayer || isProjectile || machine || actor.hp ? 0 : 1-actor.fall/.46 || 0;
      return [px-footX+anchorX+(footY-py)*collapse*.24,
        (py-footY)*(1-collapse*.92)+anchorY,depth];
    }
    const pose = {cast:Math.sin(Math.PI*battle.castTime/.38),beam:battle.beam?.lift,thrust:battle.beam?.thrust};
    let plane;
    if(actor.orbitalPad) plane=Orbital.model(actor.x,actor.y,salvage.orbital.phase,orbitalSequence?.build,orbitalSequence?.kind==="launch"?launchVehicle.arm:undefined);
    else if(actor.orbitalRocket) plane=Orbital.rocket(actor.x,actor.y,actor.z,actor.tilt,actor);
    else if(actor.bunker) plane=Bunker.model(bunker,now,tank);
    else if(actor.ufo) plane=BlackHole.shipModel(actor,now);
    else if(actor.patrol) plane=AirPatrol.model(actor,motionPreference.matches);
    else if(actor.canadair) plane=Canadair.model(actor,now,motionPreference.matches);
    else if(actor.response) plane=AirResponse.model(actor,now,motionPreference.matches);
    else if(actor.aircraft) {
      plane=[];
      RegionalArt.plane(plane,actor.x,actor.y,actor.angle,actor.z,actor.pitch||0);
    }
    const model = plane || (actor.build ? Construction.model(actor,now,motionPreference.matches) : actor.salvageNpc ? MarketArt.sign(actor,now) : actor.summoned ? PulaLife.actorModel(actor) : actor.cementPart ? Cementara.partModel(actor) :
      actor.cementMachine ? Cementara.machineModel(cement.installed,cementElapsed) :
      actor.tram ? area.tramModel(actor) : crane ? Dalmatia.craneJib(actor,now) : actor.signal ? Traffic.signalModel(actor) : actor.unit ? Emergency.model(actor,now,motionPreference.matches) : actor.vehicle ? Traffic.model(actor,now,motionPreference.matches) : actor.shoal ? Sailing.shoalModel(actor) : actor.maritime ? Sailing.underDecks(Sailing.boatModel(actor,now,motionPreference.matches),actor,area===Split?bridgeDecks:[]) : isPlayer ? World.avatar(player,now,path.length>0,pose) :
      isProjectile ? (actor.prop ? Demolition.model(actor,now) : area.projectileModel(actor)) :
      statue ? (statue==="grgur"?Grgur:Sphinx).model(actor,now,motionPreference.matches) : actor.citizen ? area.actorModel(actor,now) : area.enemyModel(actor,now));
    const vehicleSurface=actor.tram ? tramSurfaces[actor.id] : actor.vehicle ? actor : null;
    // A resting monument has a fixed pose, position and scenery depth.
    const resting=actor.dormant && restingFigures.get(model);
    if (resting) {
      paintedActors.push({actor,ox,oy,grid,glyphs:resting.glyphs});
      ctx.drawImage(resting.image,ox,oy,grid.columns*grid.cellX,grid.rows*grid.cellY);
      return;
    }
    rasterFaces(model,grid,localProject,pixels.clip);
    const {face,depth}=region;
    if(rate) {
      if(!ambient) {
        const size=grid.columns*grid.rows;
        ambient={indices:new Uint16Array(size),depth:new Float32Array(size),ink:new Uint32Array(size)};
        ambientPoses.set(actor,ambient);
      }
      Object.assign(ambient,{phase,rate,ox,oy,footDepth,angle:actor.angle,calm:motionPreference.matches,count:0});
      for(let i=0;i<pixels.glyphs.length;i++) {
        if(face[i]<0) continue;
        const j=ambient.count++;
        ambient.indices[j]=i;
        ambient.depth[j]=depth[i];
        ambient.ink[j]=shade(region.x[i],region.y[i],region.z[i],model[face[i]]);
      }
      drawAmbient(ambient,pixels,grid,ox,oy,footDepth,small);
      return;
    }
    let hiddenEdge=null, hiddenBody=null;
    pixels.glyphs.fill(0);
    for(let i=0;i<pixels.glyphs.length;i++) {
      if(face[i]<0) continue;
      const x=i%grid.columns, y=Math.floor(i/grid.columns);
      const u=ox+(x+.5)*grid.cellX, v=oy+(y+.5)*grid.cellY;
      const col=Math.floor(u/world.cellX), row=Math.floor(v/world.cellY);
      // Flyovers ignore scenery. The open bunker removes the ground over its shaft.
      if(actor.patrol || Math.max(sceneDepth(col,row),yardView.craneDepth(u,v))<=depth[i]+.14 ||
          actor.bunker && Bunker.isOpen(bunker) && overHole(col,row)) {
        const packed=shade(region.x[i],region.y[i],region.z[i],model[face[i]]);
        pixels.glyphs[i]=packed&255;
        pixels.colors[i]=packed>>>8;
        continue;
      }
      if(driven) {
        hiddenBody ??= new Path2D();
        hiddenBody.rect(ox+x*grid.cellX,oy+y*grid.cellY,grid.cellX,grid.cellY);
      }
      if(!isPlayer && !driven) continue;
      // Use the complete silhouette, including neighbours hidden by scenery.
      if (x===0 || x===grid.columns-1 || y===0 || y===grid.rows-1 ||
          face[i-1]<0 || face[i+1]<0 || face[i-grid.columns]<0 || face[i+grid.columns]<0) {
        hiddenEdge ??= new Path2D();
        hiddenEdge.rect(ox+x*grid.cellX,oy+y*grid.cellY,grid.cellX,grid.cellY);
      }
    }
    if (hiddenBody) {
      ctx.fillStyle="#10353a94";
      ctx.fill(hiddenBody);
    }
    if (hiddenEdge) {
      ctx.save();
      if(!driven) ctx.globalCompositeOperation="difference";
      ctx.fillStyle=driven?"#b8fff0":"#fff";
      ctx.fill(hiddenEdge);
      ctx.restore();
    }
    let glyphs=null;
    if (!scenery && !isProjectile && (isPlayer || actor.dormant || actor.hp || actor.salvageNpc || actor.drivable) &&
        (!actor.vehicle || (actor.drivable && !actor.wrecked))) {
      glyphs=pixels.glyphs.slice();
      paintedActors.push({actor,ox,oy,grid,glyphs});
      if (actor.dormant) {
        const image=document.createElement("canvas");
        const w=grid.columns*grid.cellX, h=grid.rows*grid.cellY;
        image.width=Math.ceil(w*2); image.height=Math.ceil(h*2);
        const g=image.getContext("2d",{willReadFrequently:true});
        g.scale(image.width/w,image.height/h);
        paintFigure(g,grid,pixels,0,0,undefined,true);
        restingFigures.set(model,{glyphs,image});
        ctx.drawImage(image,ox,oy,w,h);
        return;
      }
    }
    if(waking || fixed || building) {
      const image=kept?.image ?? document.createElement("canvas");
      const width=Math.ceil(grid.columns*grid.cellX*k), height=Math.ceil(grid.rows*grid.cellY*k);
      if(image.width!==width || image.height!==height) { image.width=width; image.height=height; }
      const g=image.getContext("2d",{willReadFrequently:true});
      g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,width,height); g.setTransform(k,0,0,k,0,0);
      // Scaffolding, fences and cranes are fine lines: a dark edge round each
      // would turn them into a black cage over the building.
      paintFigure(g,grid,pixels,0,0,undefined,true,!building);
      keptFigures.set(actor,{image,k,time,glyphs,poseKey});
      copyKept(image,ox,oy,k);
      return;
    }
    const flash=isPlayer ? battle.hurt : actor.hurt;
    const flashInk=flash>.12 && !motionPreference.matches ? (isPlayer ? 0xe29a89 : 0xffdfbd) : undefined;
    // Keep each vehicle and vessel's canvas stable until the browser composites
    // the frame, even when two actors use the same glyph grid.
    const surface=actor.patrol?patrolSurfaces[actor.id]:
      actor.aircraft || actor.maritime || grid===cruiseGrid?actor:vehicleSurface ?? grid;
    const save=parkedKey===null ? null : {key:parkedKey,glyphs,outline:[]};
    paintFigure(ctx,grid,pixels,ox,oy,flashInk,scenery || actor.large || actor.maritime || machine || actor.citizen,
      !scenery && !vehicleSurface && !actor.sink && !actor.citizen,surface,save);
    if(save?.sheet) parkedPictures.set(actor,save);
  }

  // Compose the fine ASCII body into one small bitmap per actor. Letters are
  // rasterized once and their shaded cells are reused across poses.
  const stampW=6, stampH=8;
  const letterCanvas=document.createElement("canvas");
  letterCanvas.width=stampW; letterCanvas.height=stampH;
  const letterBrush=letterCanvas.getContext("2d",{willReadFrequently:true});
  textStyle(letterBrush,stampW*1.59);
  // A miss replaces a single stamp. Keep its storage for the next colour
  // instead of discarding thousands of hot glyphs when a cache fills up.
  function stampCache(bits) {
    return {shift:32-bits,keys:new Uint32Array(1<<bits),slots:new Array(1<<bits)};
  }
  const letters=new Map(), stamps={figure:stampCache(13),sculpture:stampCache(13),terrain:stampCache(15)};
  const figureLayers=new WeakMap();
  const tramSurfaces=[{},{}];
  const patrolSurfaces=[{},{}];

  function glyphStamp(glyph,ink,kind) {
    const key=(ink<<8|glyph)>>>0, cache=stamps[kind];
    const slot=Math.imul(key,0x9e3779b1)>>>cache.shift;
    let stamp=cache.slots[slot];
    if(stamp && cache.keys[slot]===key) return stamp.words;
    let mask=letters.get(glyph);
    if (!mask) {
      letterBrush.clearRect(0,0,stampW,stampH);
      letterBrush.fillText(String.fromCharCode(glyph),stampW/2,stampH/2,stampW);
      mask=letterBrush.getImageData(0,0,stampW,stampH).data;
      letters.set(glyph,mask);
    }
    const terrain=kind==="terrain", sculpture=kind==="sculpture";
    const paper=sculpture?.86:.66, letter=sculpture?1.20:1.40;
    if(!stamp) {
      const bytes=new Uint8ClampedArray(mask.length);
      for(let i=3;i<bytes.length;i+=4) bytes[i]=255;
      stamp=cache.slots[slot]={bytes,words:new Uint32Array(bytes.buffer)};
    }
    const rgba=stamp.bytes;
    for (let channel=0;channel<3;channel++) {
      const value=ink>>(16-channel*8)&255;
      const dark=terrain ? value*area.paperTone[channel]+area.paperTone[channel+3] : value*paper;
      const bright=terrain ? value : Math.min(255,value*letter+12);
      for (let i=0;i<rgba.length;i+=4) rgba[i+channel]=dark+(bright-dark)*mask[i+3]/255;
    }
    cache.keys[slot]=key;
    return stamp.words;
  }

  function copyStamp(rgba,dest,stride,stamp) {
    // The six pixels of one font row, copied as packed RGBA words.
    for(let i=0;i<stampW*stampH;i+=stampW,dest+=stride) {
      rgba[dest]=stamp[i]; rgba[dest+1]=stamp[i+1]; rgba[dest+2]=stamp[i+2];
      rgba[dest+3]=stamp[i+3]; rgba[dest+4]=stamp[i+4]; rgba[dest+5]=stamp[i+5];
    }
  }

  function drawFigureCrop(target,{sheet,left,top,w,h},grid,ox,oy) {
    target.drawImage(sheet,left*stampW,top*stampH,w*stampW,h*stampH,
      ox+left*grid.cellX,oy+top*grid.cellY,w*grid.cellX,h*grid.cellY);
  }

  function paintFigure(target,grid,pixels,ox,oy,flashInk,sculpture=false,outline=true,surface=grid,save=null) {
    let layer=figureLayers.get(surface);
    if (!layer || layer.sheet.width!==grid.columns*stampW || layer.sheet.height!==grid.rows*stampH) {
      const sheet=document.createElement("canvas");
      sheet.width=grid.columns*stampW; sheet.height=grid.rows*stampH;
      const brush=sheet.getContext("2d",{willReadFrequently:true});
      const image=brush.createImageData(sheet.width,sheet.height);
      layer={sheet,brush,image,rgba:new Uint32Array(image.data.buffer)};
      figureLayers.set(surface,layer);
    }
    const {sheet,brush,image,rgba}=layer;
    rgba.fill(0);
    target.fillStyle="#08121c";
    let left=grid.columns, right=0, top=grid.rows, bottom=0;
    for (let row=0;row<grid.rows;row++) {
      let runStart=-1;
      for (let col=0;col<=grid.columns;col++) {
        const i=row*grid.columns+col, glyph=col<grid.columns && pixels.glyphs[i];
        if (!glyph) {
          if (runStart>=0) {
            if(outline) {
              const x=ox+(runStart-1)*grid.cellX, y=oy+(row-1)*grid.cellY;
              const w=(col-runStart+2)*grid.cellX, h=3*grid.cellY;
              target.fillRect(x,y,w,h);
              if(save) save.outline.push([x,y,w,h]);
            }
            left=Math.min(left,runStart); right=Math.max(right,col);
            top=Math.min(top,row); bottom=row+1;
            runStart=-1;
          }
          continue;
        }
        if (runStart<0) runStart=col;
        const stamp=glyphStamp(glyph,flashInk ?? pixels.colors[i],sculpture?"sculpture":"figure");
        copyStamp(rgba,row*stampH*sheet.width+col*stampW,sheet.width,stamp);
      }
    }
    if (right<=left) return;
    if (surface!==grid) {
      // Upload a clear border as well so filtering at fractional phone zoom
      // cannot sample the edge of a previous pose on this surface.
      left=Math.max(0,left-1); right=Math.min(grid.columns,right+1);
      top=Math.max(0,top-1); bottom=Math.min(grid.rows,bottom+1);
    }
    const w=right-left, h=bottom-top;
    brush.putImageData(image,0,0,left*stampW,top*stampH,w*stampW,h*stampH);
    const crop={sheet,left,top,w,h};
    if(save) Object.assign(save,crop);
    drawFigureCrop(target,crop,grid,ox,oy);
  }

  // The wardrobe can frame the head, full figure or studio stage.
  // [width, height, where the feet go, sideways shift]
  const portraitFrames={figure:[104,148,.92],body:[86,128,.93],stage:[132,160,.9]};
  let portraitPixels=null;
  function portrait(canvas,appearance,angle,{time=0,moving=false,crop="figure"}={}) {
    const target=canvas.getContext("2d",{willReadFrequently:true});
    const pixels=portraitPixels ??= buffer(hero);
    pixels.depth.fill(-Infinity); pixels.glyphs.fill(0);
    const anchorX=hero.columns*hero.cellX/2,anchorY=hero.rows*hero.cellY*.82;
    const model=World.avatar({x:0,y:0,angle,appearance},time,moving,{bare:crop==="head"});
    // A studio camera sits lower than the city's, so that faces can be seen.
    const tilt=crop==="head" ? .26 : crop==="stage" ? .46 : slope, up=Math.sqrt(1-tilt*tilt);
    function studioProject(x,y,z) {
      const forward=x*axisY+y*axisX;
      return [anchorX+(x*axisX-y*axisY)*unit,anchorY+(forward*tilt-z*up)*unit,forward*up+z*tilt];
    }
    raster(pixels,model,hero,studioProject);
    target.clearRect(0,0,canvas.width,canvas.height);
    target.save();
    target.imageSmoothingEnabled=false;
    if(crop==="head") {
      const scale=canvas.width/68;
      target.translate(canvas.width*.5,canvas.height*.5+87*(appearance.build==="tall"?1.1:appearance.build==="small"?.87:1)*scale);
      target.scale(scale,scale);
    } else {
      const [width,height,feet,aside=0]=portraitFrames[crop] ?? portraitFrames.figure;
      const scale=Math.min(canvas.width/width,canvas.height/height);
      target.translate(canvas.width*.5+aside*scale,canvas.height*feet);
      target.scale(scale,scale);
      if(crop==="stage") {
        target.fillStyle="#2b221066";
        target.beginPath(); target.ellipse(0,1,30,8,0,0,Math.PI*2); target.fill();
      }
    }
    paintFigure(target,hero,pixels,-anchorX,-anchorY);
    target.restore();
  }

  function inGarage() {
    if(area!==Split || !car.occupied || car.wrecked || finished || expandedMap || flight) return false;
    const [west,north,east,south]=CityPlan.garage.bay;
    const c=Math.abs(Math.cos(car.angle)), s=Math.abs(Math.sin(car.angle));
    const x=(c*car.length+s*car.width)/2, y=(s*car.length+c*car.width)/2;
    if(car.x-x>=west && car.y-y>=north && car.x+x<=east && car.y+y<=south) return true;
    // A long hull, a tank especially, can barely be steered square into the bay
    // (a thumb on a phone certainly cannot): being well inside it is enough, and
    // opening the garage sets the vehicle straight (see openGarage).
    return car.x>=west+.8 && car.x<=east-.8 && car.y>=north+.8 && car.y<=south-.8;
  }
  function garageFinish() {
    const fields=garageForm.elements;
    return {paint:fields.paint.value,wheels:fields.wheels.value,stripe:fields.stripe.checked,rack:fields.rack.checked};
  }
  function drawGarage() {
    const finish=garageFinish();
    document.querySelector("#garage-paint-name").value=Traffic.paints[finish.paint].name;
    garageCondition.value=car.condition;
    garageConditionText.value=car.condition+"%";
    garageRepair.disabled=car.condition===100;
    drawVehiclePreview(garagePreview,{...car,finish},garageAngle);
  }

  function drawVehiclePreview(canvas,vehicle,angle,zoom=1) {
    const grid=trafficGrid, pixels=buffer(grid);
    const width=grid.columns*grid.cellX, height=grid.rows*grid.cellY;
    const fit=Math.min(width,height)*.93*zoom/(vehicle.length+vehicle.width);
    const faces=Traffic.model({...vehicle,x:0,y:0,angle},0,true);
    raster(pixels,faces,grid,(x,y,z)=>{
      const forward=x*axisY+y*axisX;
      return [width*.5+(x*axisX-y*axisY)*fit,height*.57+(forward*slope-z*rise)*fit,forward*rise+z*slope];
    });
    const target=canvas.getContext("2d",{willReadFrequently:true});
    target.clearRect(0,0,canvas.width,canvas.height);
    const scale=Math.min(canvas.width/width,canvas.height/height);
    target.save();
    target.translate((canvas.width-width*scale)/2,(canvas.height-height*scale)/2);
    target.scale(scale,scale);
    target.imageSmoothingEnabled=false;
    paintFigure(target,grid,pixels,0,0,undefined,true);
    target.restore();
  }
  function openGarage() {
    if(garage.open || !inGarage()) return;
    clearDriveInput();
    car.speed=0; car.route=[]; marker=null;
    {
      // Square the vehicle up in the middle of the bay, nose to the back wall.
      const [west,north,east,south]=CityPlan.garage.bay;
      Object.assign(car,{x:(west+east)/2,y:(north+south)/2,angle:-Math.PI/2});
    }
    const fields=garageForm.elements, {paint="olive",wheels="alloy",stripe=false,rack=false}=car.finish ?? {};
    fields.paint.value=paint; fields.wheels.value=wheels;
    fields.stripe.checked=stripe; fields.rack.checked=rack;
    // A tank is only ever olive drab: its bay is for repairs, not paint.
    garage.toggleAttribute("data-tank",Boolean(car.tank));
    document.querySelector("#garage-vehicle").textContent=car.name;
    garageStatus.textContent="";
    garageAngle=.52;
    garage.showModal();
    drawGarage();
  }
  function addGarageChoices(container,name,choices,paint) {
    for(const [key,{name:label,color}] of Object.entries(choices)) {
      const option=document.createElement("label"), input=document.createElement("input"), sample=document.createElement("span");
      option.className="garage-choice";
      input.type="radio"; input.name=name; input.value=key;
      input.setAttribute("aria-label",label);
      option.title=label;
      sample.className=paint?"garage-swatch":"garage-rim";
      sample.style.setProperty("--sample",`rgb(${color.join(" ")})`);
      sample.setAttribute("aria-hidden","true");
      option.append(input,sample);
      if(!paint) option.append(label);
      container.append(option);
    }
  }
  addGarageChoices(document.querySelector("#garage-paints"),"paint",Traffic.paints,true);
  addGarageChoices(document.querySelector("#garage-wheels"),"wheels",Traffic.wheels,false);
  garageAction.addEventListener("click",openGarage);
  document.querySelector("#garage-close").addEventListener("click",()=>garage.close());
  garageForm.addEventListener("change",drawGarage);
  garageForm.addEventListener("submit",event=>{
    event.preventDefault();
    if(!inGarage()) return;
    if(!car.tank) car.finish=garageFinish();
    garage.close();
  });
  garageRepair.addEventListener("click",()=>{
    if(!inGarage() || !Traffic.repair(car)) return;
    garageStatus.textContent="Bodywork repaired. Condition restored.";
    drawGarage();
    updateHud();
  });
  for(const button of garage.querySelectorAll("[data-garage-turn]")) {
    button.addEventListener("click",()=>{
      garageAngle+=Number(button.dataset.garageTurn)*Math.PI/6;
      drawGarage();
    });
  }
  garagePreview.addEventListener("pointerdown",event=>{
    if(garageDrag || event.button!==0) return;
    garageDrag={id:event.pointerId,x:event.clientX};
    garagePreview.setPointerCapture(event.pointerId);
    garagePreview.setAttribute("data-turning","");
  });
  garagePreview.addEventListener("pointermove",event=>{
    if(garageDrag?.id!==event.pointerId) return;
    garageAngle+=(event.clientX-garageDrag.x)*.017;
    garageDrag.x=event.clientX;
    drawGarage();
  });
  garagePreview.addEventListener("lostpointercapture",()=>{
    garageDrag=null;
    garagePreview.removeAttribute("data-turning");
  });
  garage.addEventListener("close",()=>{
    lastDraw=-Infinity;
    canvas.focus({preventScroll:true});
  });

  const dealerModels=document.querySelector("#dealer-car"), dealerPreview=document.querySelector("#dealer-preview");
  const dealerBuy=document.querySelector("#dealer-buy"), dealerStatus=document.querySelector("#dealer-status");
  const dealerBalance=document.querySelector("#dealer-balance"), dealerUpgrades=document.querySelector("#dealer-upgrades");
  const showroomAngle=-.37;
  let dealerAngle=showroomAngle;
  const ownedDealerCar=id=>drive.vehicles.find(vehicle=>vehicle.saveKey===SolinMotors.stockKey(id));
  function canBrowseCars() {
    if(area!==Split || car.occupied || ship.afloat || AirResponse.piloted || flight || finished || expandedMap ||
        battle.beam || salvage.phase!=="deck" || journey.holding()) return false;
    const [x,y]=dealerSite.approach;
    const counter={x:x+.5,y:y+.5};
    return Math.hypot(player.x-counter.x,player.y-counter.y)<=2.4 && area.canTravel(player,counter);
  }
  function openCarDealer() {
    if(dealership.open || !canBrowseCars()) return false;
    path=[]; marker=null; battle.target=null;
    clearDriveInput(); cancelGesture();
    dealerStatus.textContent="";
    dealership.showModal();
    drawCarDealer();
    return true;
  }
  function drawCarDealer() {
    const id=dealerModels.value, spec=SolinMotors.catalog[id], owned=ownedDealerCar(id), tune=owned?.tune;
    drawVehiclePreview(dealerPreview,owned && !owned.wrecked?owned:SolinMotors.home(id),dealerAngle,1.44);
    dealerBalance.value="Wallet €"+salvage.euros.toLocaleString();
    document.querySelector("#dealer-model").textContent=spec.type;
    document.querySelector("#dealer-description").textContent=spec.description;
    document.querySelector("#dealer-stats").textContent=
      `Top speed ${(spec.topSpeed+(tune?.engine?1.3:0)).toFixed(1)} tiles/s · ${tune?.armour?65:100}% damage taken`;
    dealerBuy.disabled=Boolean(owned);
    dealerBuy.textContent=owned?"In your fleet":"Collect for free";
    for(const {id,name,price} of SolinMotors.upgrades) {
      const button=dealerUpgrades.querySelector(`button[data-upgrade="${id}"]`);
      button.disabled=!owned || Boolean(tune?.[id]) || salvage.euros<price;
      button.textContent=tune?.[id]?"Installed":"€"+price.toLocaleString();
      button.setAttribute("aria-label",tune?.[id]?`${name} installed`:`Buy ${name} for €${price}`);
    }
  }
  for(const [label,ids] of [
    ["Sport and luxury",["highline","rossa","veloce","bura","coupe"]],
    ["Everyday drivers",["hatch","wagon","mare","rover"]],
    ["Utility and touring",["pickup","jadran","delivery","flatbed"]]
  ]) {
    const group=document.createElement("optgroup");
    group.label=label;
    for(const id of ids) group.append(new Option(SolinMotors.catalog[id].name,id));
    dealerModels.append(group);
  }
  for(const {id,name,effect} of SolinMotors.upgrades) {
    const row=document.createElement("div"), text=document.createElement("div"), label=document.createElement("strong");
    const caption=document.createElement("small"), button=document.createElement("button");
    label.textContent=name; caption.textContent=effect; button.type="button"; button.dataset.upgrade=id;
    text.append(label,caption); row.append(text,button); dealerUpgrades.append(row);
  }
  dealerAction.addEventListener("click",openCarDealer);
  document.querySelector("#dealer-close").addEventListener("click",()=>dealership.close());
  dealership.addEventListener("close",()=>{
    lastDraw=-Infinity;
    canvas.focus({preventScroll:true});
  });
  dealerModels.addEventListener("change",()=>{
    dealerStatus.textContent="";
    dealerAngle=showroomAngle;
    drawCarDealer();
  });
  for(const button of dealership.querySelectorAll("[data-dealer-turn]")) {
    button.addEventListener("click",()=>{
      dealerAngle+=Number(button.dataset.dealerTurn)*Math.PI/6;
      drawCarDealer();
    });
  }
  dealerBuy.addEventListener("click",()=>{
    if(!dealership.open || !canBrowseCars() || ownedDealerCar(dealerModels.value)) return;
    const vehicle=drive.acquire(dealerModels.value,roadObstacles(),player);
    if(!vehicle) {
      dealerStatus.textContent="Clear the delivery bay and try again.";
      return;
    }
    markCars(); mapStamp=-Infinity; queueProgress();
    dealerStatus.textContent=vehicle.name+" is parked in the forecourt.";
    drawCarDealer();
  });
  dealerUpgrades.addEventListener("click",event=>{
    const upgrade=SolinMotors.upgrades.find(({id})=>id===event.target.dataset.upgrade);
    const vehicle=ownedDealerCar(dealerModels.value);
    if(!dealership.open || !canBrowseCars() || !vehicle || !upgrade ||
        vehicle.tune?.[upgrade.id] || salvage.euros<upgrade.price) return;
    salvage.euros-=upgrade.price;
    vehicle.tune={...vehicle.tune,[upgrade.id]:true};
    dealerStatus.textContent=upgrade.name+" fitted to "+vehicle.name+".";
    queueProgress();
    drawCarDealer();
  });


  // Boss portraits: render the boss mesh head-on, then shrink and enlarge the
  // glyph image without smoothing so it reads as chunky pixel art.
  function bossPortrait(canvas,enemy) {
    const grid=monumentGrid, pixels=buffer(grid);
    const pose={...enemy,x:0,y:0,angle:-.62,leave:1,wind:null,release:0,pounce:null,charge:null,
      dormant:false,awakening:0,rise:1,phase:"hunt",stun:0,hurt:0,pace:0,home:null,hazards:[]};
    const model=area.enemyModel(pose,1.3);
    const flat=(x,y,z)=>{const forward=x*axisY+y*axisX;return [x*axisX-y*axisY,forward*slope-z*rise,forward*rise+z*slope];};
    let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
    for (const face of model) for (const [x,y,z] of face.vertices) {
      const [u,v]=flat(x,y,z);
      minU=Math.min(minU,u); maxU=Math.max(maxU,u); minV=Math.min(minV,v); maxV=Math.max(maxV,v);
    }
    const W=grid.columns*grid.cellX, H=grid.rows*grid.cellY;
    const fit=Math.min(W*.9/(maxU-minU),H*.9/(maxV-minV));
    const offU=W/2-(minU+maxU)/2*fit, offV=H/2-(minV+maxV)/2*fit;
    raster(pixels,model,grid,(x,y,z)=>{const [u,v,d]=flat(x,y,z);return [offU+u*fit,offV+v*fit,d];});
    const full=document.createElement("canvas"); full.width=Math.ceil(W); full.height=Math.ceil(H);
    paintFigure(full.getContext("2d",{willReadFrequently:true}),grid,pixels,0,0,undefined,true);
    const small=document.createElement("canvas"); small.width=60; small.height=Math.round(60*H/W);
    const s2=small.getContext("2d",{willReadFrequently:true}); s2.imageSmoothingEnabled=true; s2.drawImage(full,0,0,small.width,small.height);
    const g=canvas.getContext("2d",{willReadFrequently:true});
    g.clearRect(0,0,canvas.width,canvas.height);
    g.imageSmoothingEnabled=false;
    const scale=Math.min(canvas.width/small.width,canvas.height/small.height);
    g.drawImage(small,(canvas.width-small.width*scale)/2,(canvas.height-small.height*scale)/2,small.width*scale,small.height*scale);
  }
  // The card pauses the game. Skipping it lets the boss attack.
  function showBossIntro(enemy) {
    const kind=area.encounter.kinds[enemy.kind];
    introEnemy=enemy;
    // The game is paused, so a walk in progress simply resumes after the card.
    clearDriveInput(); cancelGesture();
    document.querySelector("#boss-intro-name").textContent=kind.name;
    document.querySelector("#boss-intro-line").textContent="“"+(kind.catchphrase ?? "You picked the wrong fight.")+"”";
    bossPortrait(document.querySelector("#boss-intro-portrait"),enemy);
    bossIntro.hidden=false;
    controls.inert=true;
    bossIntroSkip.focus({preventScroll:true});
  }
  function closeBossIntro() {
    if (!introEnemy) return;
    introEnemy=null;
    battle.intro=null;
    bossIntro.hidden=true;
    controls.inert=false;
    canvas.focus({preventScroll:true});
  }
  // The bag lists every catalogued item the hero is carrying (see items.js).
  function renderInventory() {
    const held=Items.ids.filter(id=>battle.items[id]>0);
    const key=held.map(id=>id+battle.items[id]).join(",");
    if (key===inventoryKey) return;
    inventoryKey=key;
    const total=held.reduce((n,id)=>n+battle.items[id],0);
    inventoryCount.textContent=String(total);
    inventoryCount.hidden=!total;
    inventoryList.replaceChildren(...held.map(id=>{
      const item=Items.catalog[id], li=document.createElement("li"), icon=document.createElement("canvas");
      icon.width=icon.height=48; icon.setAttribute("aria-hidden","true");
      Items.drawIcon(icon,id);
      const text=document.createElement("div");
      const title=document.createElement("b"); title.textContent=item.name+(battle.items[id]>1?" × "+battle.items[id]:"");
      const note=document.createElement("small"); note.textContent=item.description;
      text.append(title);
      if(item.rarity) {
        const rarity=document.createElement("span");
        rarity.className="inventory-rarity"; rarity.textContent=item.rarity;
        rarity.style.color=Salvage.tiers[item.rarity];
        text.append(rarity);
      }
      text.append(note); li.append(icon,text);
      // Add click handler to view item enlarged
      li.addEventListener("click",()=>{
        Items.drawIcon(itemViewerIcon,id);
        itemViewerName.textContent=item.name;
        itemViewerDesc.textContent=item.description;
        itemViewer.showModal();
      });
      return li;
    }));
    inventoryEmpty.hidden=held.length>0;
  }
  function setInventoryOpen(open) {
    inventoryPanel.hidden=!open;
    inventoryToggle.setAttribute("aria-expanded",String(open));
    if(open) renderInventory();
  }
  function giveItem() {
    const enemy=battle.enemies.find(fight.canGive);
    if(!enemy || giveAction.hidden || finished || flight || expandedMap) return false;
    fight.give(enemy);
    canvas.focus({preventScroll:true});
    updateHud();
    return true;
  }

  function showIdentity() {
    const name=player.appearance.name;
    const hudName=document.querySelector("#hero-name");
    hudName.textContent=name; hudName.title=name;
    playerLabel.textContent=name;
    portrait(document.querySelector("#hud-portrait"),player.appearance,-.48,{crop:"head"});
    lastHud=""; lastDraw=-Infinity;
  }

  function onScreen(entity) {
    if(!entity) return false;
    const [x,y]=screenPoint(entity.x,entity.y,entity===area.crane || entity.aircraft || entity.cementMachine?entity.z:0);
    const margin=unit*viewport.scale*(entity.cruise || entity===area.crane || entity.aircraft || entity.cementMachine?7:entity.tram || entity.large?5:3);
    return x>-margin && y>-margin && x<viewport.width+margin && y<viewport.height+margin;
  }

  function arc(x,y,r,z,ink,glyph,n=48,phase=0) {
    for (let i=0;i<n;i++) {
      const angle=phase+i*2*Math.PI/n;
      sign(x+Math.cos(angle)*r,y+Math.sin(angle)*r,z,glyph,ink);
    }
  }

  // The attack's light: a crescent that sweeps across for each slash, and for the
  // slam a ring that races out along the ground with cracks behind it.
  function strikeArcs() {
    const px=1/viewport.scale, calm=motionPreference.matches;
    for (const fx of battle.effects) {
      if (fx.type!=="slash" && fx.type!=="quake") continue;
      const t=fx.age/fx.duration, fade=1-t*t;
      const at=(a,r,z)=>{
        const x=fx.x+Math.cos(a)*r, y=fx.y+Math.sin(a)*r;
        return project(x,y,z+floorAt(area,x,y));
      };
      const path=points=>{
        ctx.beginPath();
        points.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));
      };
      const stroke=(points,width,style)=>{
        path(points); ctx.lineWidth=width*px; ctx.strokeStyle=style; ctx.stroke();
      };
      ctx.save();
      ctx.lineJoin=ctx.lineCap="round";
      if (fx.type==="slash") {
        const sweep=calm?1:Math.min(1,t*2.2);
        const from=fx.aim-fx.half*fx.way, to=from+2*fx.half*fx.way*sweep;
        const outer=[], inner=[];
        for (let i=0;i<=24;i++) {
          const f=i/24, a=from+(to-from)*f;
          // Thin at the tail, broad just behind the leading edge.
          const wide=1.25*Math.sin(Math.PI*Math.min(.94,f));
          outer.push(at(a,fx.radius*.92,.9));
          inner.push(at(a,fx.radius*.92-wide,.9));
        }
        path(outer.concat(inner.reverse())); ctx.closePath();
        ctx.fillStyle=`rgba(90,215,255,${.55*fade})`; ctx.fill();
        stroke(outer,9,`rgba(20,60,120,${.5*fade})`);
        stroke(outer,4,`rgba(235,253,255,${fade})`);
      } else {
        const r=calm?fx.radius:Math.max(.3,fx.radius*(1-(1-t)**3));
        const ring=radius=>Array.from({length:49},(_,i)=>at(i*Math.PI/24,radius,.08));
        path(ring(r)); ctx.fillStyle=`rgba(120,220,255,${.3*(1-t)})`; ctx.fill();
        stroke(ring(r),14,`rgba(20,50,110,${.55*fade})`);
        stroke(ring(r),7,`rgba(120,225,255,${fade})`);
        stroke(ring(r),2.5,`rgba(255,255,255,${fade})`);
        stroke(ring(r*.66),3,`rgba(190,160,255,${.8*fade})`);
        for (let i=0;i<9;i++) {
          const a=i*Math.PI*2/9+.3;
          const crack=[0,1,2,3].map(k=>at(a+(k%2?.13:-.09)*(k?1:0),r*k/3.4,.05));
          stroke(crack,4.5,`rgba(30,35,70,${.75*fade})`);
          stroke(crack,1.6,`rgba(190,240,255,${fade})`);
        }
      }
      ctx.restore();
    }
  }

  function combatGlyphs(now) {
    for (const e of battle.enemies) {
      if (!e.hp || !onScreen(e)) continue;
      if (e===battle.target && !(e.boss && e.inert)) circle(e.x,e.y,e.boss?e.hitRadius:.73,0xffa177,"+");
      if (e.stun>0) sign(e.x,e.y,2.05,"*",0xffce7e);
      // The statues draw their own warnings (statue-fx.js).
      if (!e.wind || e.wind.own) continue;
      const progress=1-e.wind.left/e.wind.duration;
      const attack=e.wind.attack ?? area.encounter.kinds[e.kind].attack;
      if (attack==="slam" || attack==="stomp") {
        const radius=e.wind.radius ?? 2.15;
        arc(e.x,e.y,radius,.16,0xff734d,"!",56);
        arc(e.x,e.y,.20+(radius-.20)*progress,.16,0xf7ae66,".");
      } else if (attack==="pounce" || attack==="charge") {
        const dx=e.wind.aim.x-e.x,dy=e.wind.aim.y-e.y;
        for (let i=1;i<=7;i++) {
          const t=i/8;
          sign(e.x+t*dx,e.y+t*dy,.15,i<progress*8?"*":"·",0xeeba61);
        }
        arc(e.wind.aim.x,e.wind.aim.y,attack==="charge"?1.12:.76,.16,0xffc77a,"+",24);
      } else {
        const start=attack==="book"?.13:attack==="shot"?1.1:.12;
        for (let i=1;i<=15;i++) {
          const f=i/15;
          sign(e.x+(e.wind.aim.x-e.x)*f,e.y+(e.wind.aim.y-e.y)*f,start,
            i<progress*15?"+":".",attack==="book"?0xffbc57:attack==="shot"?0xe3a3ff:0xff935e);
        }
        circle(e.wind.aim.x,e.wind.aim.y,.40,0xea8163,"+");
      }
    }
    for (const shot of battle.shots) {
      if (shot.type) continue;
      for (let i=5;i>=0;i--) {
        sign(shot.x-shot.dir.x*i*.115,shot.y-shot.dir.y*i*.115,1.05,
          i===0?"@":i<3?"*":".",shot.hostile ? (i<2?0xffbcff:0xb979e9) : (i<2?0xd6fff2:0x52cfe6));
      }
    }
    for (const fx of battle.effects) {
      if (!onScreen(fx)) continue;
      const t=fx.age/fx.duration;
      if (fx.type==="slam") {
        const r=Math.max(.15,(fx.radius ?? 2.15)*t);
        arc(fx.x,fx.y,r,.24,0xfe7357,"*",56);
        arc(fx.x,fx.y,r*.82,.13,0xd65f4e,"+",28);
      } else if (fx.type==="vanish") {
        // Rift Step, departure: rings pinch shut around the caster while a
        // spiral of glyphs is drawn up into a closing column of light.
        const k=1-t;
        arc(fx.x,fx.y,Math.max(.1,1.5*k*k),.08,0x9a7bff,"*",40,t*6);
        arc(fx.x,fx.y,Math.max(.1,1.0*k),.9*t+.1,0x7fe7ff,"+",28,-t*8);
        for (let i=0;i<14;i++) {
          const a=i*Math.PI*2/14+t*9, rr=.75*k;
          sign(fx.x+Math.cos(a)*rr,fx.y+Math.sin(a)*rr,.15+t*3.6+(i%3)*.25,i%2?"*":"+",i%3?0xb69cff:0xc9f6ff);
        }
        // A fading streak left along the jump.
        const span=Math.hypot(fx.to.x-fx.x,fx.to.y-fx.y), n=Math.min(40,Math.ceil(span*1.5));
        for (let i=1;i<=n;i++) {
          const f=i/(n+1);
          if (f>t*2) break;
          sign(fx.x+(fx.to.x-fx.x)*f,fx.y+(fx.to.y-fx.y)*f,.4+Math.sin(f*Math.PI)*.6,
            i%2?":":"*",i%3?0x8fb4ff:0xc9f6ff);
        }
      } else if (fx.type==="arrive") {
        // Arrival: a ring bursts outward, a second one chases it, and sparks
        // spiral up and fall back as the flash dies.
        arc(fx.x,fx.y,Math.max(.12,2.1*Math.sqrt(t)),.06,0x7fe7ff,"*",56,t*4);
        arc(fx.x,fx.y,Math.max(.12,1.5*t),.5*(1-t)+.08,0xb69cff,"+",36,-t*5);
        if (t<.35) circle(fx.x,fx.y,.9*(1-t/.35),0xe7fbff,"@");
        for (let i=0;i<6;i++) sign(fx.x,fx.y,.2+i*.7*(1-t*.5),t<.5?"|":":",i%2?0xc9f6ff:0xa98bff);
        for (let i=0;i<16;i++) {
          const a=i*Math.PI/8+t*7, rr=.2+t*.95;
          sign(fx.x+Math.cos(a)*rr,fx.y+Math.sin(a)*rr,.2+Math.sin(Math.min(1,t*1.4)*Math.PI)*(1.2+(i%4)*.35),
            t<.6?(i%2?"*":"+"):".",i%2?0xc9f6ff:0xa98bff);
        }
      } else if (fx.type==="pickup") {
        for (let i=0;i<12;i++) {
          const a=i*Math.PI/6+t;
          sign(fx.x+Math.cos(a)*(1-t)*.65,fx.y+Math.sin(a)*(1-t)*.65,.22+2*t,
            i%2?"*":"+",0xffd38a);
        }
      } else if (fx.type==="quake") {
        // Grit thrown up along the ring.
        for (let i=0;i<20;i++) {
          const a=i*Math.PI/10, r=(fx.radius ?? 3)*(1-(1-t)**3)*(i%2?1:.8);
          sign(fx.x+Math.cos(a)*r,fx.y+Math.sin(a)*r,.15+Math.sin(Math.PI*t)*(.9+(i%3)*.4),
            t<.55?"*":".",i%2?0xd6fff2:0xb69cff);
        }
      } else if (fx.type==="shatter" || fx.type==="impact") {
        for (let i=0;i<12;i++) {
          const a=i*Math.PI/6;
          const r=t*(fx.type==="shatter"?1.10:.43);
          sign(fx.x+Math.cos(a)*r,fx.y+Math.sin(a)*r,1+Math.sin(t*Math.PI)*.6-t*.6,
            t<.5?"*":".",fx.type==="shatter"?0xffb075:0xbce8fa);
        }
      }
    }
  }

  // Every name, warning and countdown drawn in the world is a "plate". They share
  // one look and are placed together, so that none sits on another.
  const plateLooks={
    name:["#12313af2","#d8b26e","#ffe8b0"],friend:["#11463af2","#8fd9bd","#e4fff2"],
    speech:["#f6e9c8","#8a6a3f","#26332f"],warn:["#6e2117f2","#ffb877","#ffe6bd"],
    urgent:["#c8321ff8","#fff0c0","#fff6dc"],supply:["#4a1a14f2","#e0986a","#ffd9a0"]
  };
  const plates=[];
  // `y` is the foot of the plate. Lower `rank`s keep their place; others move up.
  function plate(look,text,x,y,{bar=null,size=11.5,rank=2,mono=false}={}) {
    plates.push({look,text,x,y,bar,size,rank,mono});
  }
  function wrapWords(text,limit) {
    const lines=[""];
    for(const word of text.split(" ")) {
      const last=lines.length-1, next=lines[last] ? lines[last]+" "+word : word;
      if(next.length>limit && lines[last]) lines.push(word);
      else lines[last]=next;
    }
    return lines;
  }
  function drawPlates(px,taken) {
    plates.sort((a,b)=>a.rank-b.rank || b.y-a.y);
    ctx.textAlign="center"; ctx.textBaseline="middle";
    for(const item of plates) {
      const size=item.size*px, lines=item.look==="speech" ? wrapWords(item.text,30) : [item.text];
      ctx.font=item.mono ? `700 ${size}px "DejaVu Sans Mono", Consolas, monospace` : `600 ${size}px Spectral, Georgia, serif`;
      const w=Math.max(...lines.map(line=>ctx.measureText(line).width),item.bar===null ? 0 : 46*px)+12*px;
      const h=lines.length*size*1.18+5*px+(item.bar===null ? 0 : 7*px);
      const box={x0:item.x-w/2,x1:item.x+w/2,y0:item.y-h,y1:item.y};
      for(let tries=0;tries<12;tries++) {
        const hit=taken.find(o=>box.x0<o.x1 && box.x1>o.x0 && box.y0<o.y1 && box.y1>o.y0);
        if(!hit) break;
        box.y1=hit.y0-2*px; box.y0=box.y1-h;
      }
      taken.push(box);
      const [fill,edge,ink]=plateLooks[item.look];
      // A thread back to whatever a moved plate belongs to.
      if(item.y-box.y1>6*px) {
        ctx.strokeStyle=edge; ctx.lineWidth=px;
        ctx.beginPath(); ctx.moveTo(item.x,box.y1); ctx.lineTo(item.x,item.y); ctx.stroke();
      }
      ctx.fillStyle=fill;
      ctx.beginPath(); ctx.roundRect(box.x0,box.y0,w,h,3*px); ctx.fill();
      ctx.strokeStyle=edge; ctx.lineWidth=1.3*px; ctx.stroke();
      ctx.fillStyle=ink;
      lines.forEach((line,i)=>ctx.fillText(line,item.x,box.y0+3*px+size*1.18*(i+.5)));
      if(item.bar!==null) {
        const bw=w-10*px, by=box.y1-6.5*px;
        ctx.fillStyle="#0a0d12"; ctx.fillRect(item.x-bw/2,by,bw,4*px);
        ctx.fillStyle=item.look==="warn" ? "#ffd595" : "#f07d68"; ctx.fillRect(item.x-bw/2,by,bw*item.bar,4*px);
      }
    }
    plates.length=0;
  }

  function combatLabels() {
    const em=1/Math.min(1,viewport.scale);
    // The hero's own name plate is page text over the canvas: keep off it.
    const taken=[];
    if(!playerLabel.hidden) {
      const s=viewport.scale, x=(parseFloat(playerLabel.style.left)-viewport.dx)/s, y=(parseFloat(playerLabel.style.top)-viewport.dy)/s;
      const w=playerLabel.offsetWidth/s, h=playerLabel.offsetHeight/s;
      taken.push({x0:x-w/2,x1:x+w/2,y0:y-h,y1:y+6/s});
    }
    // Every boss carries its name above its head; awake ones add a health bar
    // and the warning for the attack they are winding up. Friendly figures
    // (Jure) get a green plate and their speech line.
    // The monster's name and health are on the bar at the top (updateBossBar).
    for (const e of battle.enemies) {
      if (e.boss || !e.hp || !onScreen(e)) continue;
      const lift=e.pounce ? .63*Math.sin(Math.PI*e.pounce.age/e.pounce.duration) : 0;
      const [x,y]=project(e.x,e.y,lift+(e.labelHeight ?? (e.large?5.86:e.model==="hound"?1.52:2.26)));
      const name=area.encounter.kinds[e.kind].name;
      plate(e.npc?"friend":"name",name,x,y,{bar:e.dormant?null:e.hp/e.maxHp,rank:1});
      if (e.wind) {
        const warning=e.wind.attack==="charge"?"Charge!":e.wind.attack==="stomp"?"Stomp!":"!";
        plate("warn",warning,x,y-10*em);
      }
      if (e.speech) plate("speech",e.speech,x,y-12*em,{size:11});
    }
    // TNT: the seconds left over each charge, and a tag over the supply crates.
    for (const c of Demolition.charges) {
      if (c.area!==area || c.flight || !onScreen(c)) continue;
      const [x,y]=project(c.x,c.y,1.35+floorAt(area,c.x,c.y));
      const urgent=c.fuse<1.5 && !motionPreference.matches && Math.floor(time*8)%2===0;
      plate(urgent?"urgent":"warn",String(Math.max(1,Math.ceil(c.fuse))),x,y,{size:13,rank:0,mono:true});
    }
    for (const depot of Demolition.depots(area)) {
      if (!onScreen(depot)) continue;
      const [x,y]=project(depot.x,depot.y,1.45);
      plate("supply","TNT · refill",x,y);
    }
    if(area===Split && liner.state.rising) {
      const [x,y]=project(Liner.X+Liner.LENGTH/2,Liner.Y+Liner.BEAM/2,16);
      plate("name","Salvaging "+Math.round(100-liner.state.sinking/24*100)+"%",x,y);
    }
    // What the builders are up to.
    // Only the nearest few, so that a busy street is not papered with them.
    if(area===Split) for(const sign of Construction.labels().filter(s=>onScreenAt(s.x,s.y,4))
        .sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,3)) {
      const [x,y]=project(sign.x,sign.y,sign.z);
      plate("name",sign.text,x,y);
    }
    if(area===Split && Cementara.inYard(player) && cementStanding()) {
      for(const part of cement.looseParts()) {
        if(!onScreen(part)) continue;
        const [x,y]=project(part.x,part.y,.84);
        plate("name",part.name,x,y);
      }
    }
    for (const fx of battle.effects) {
      if ((fx.type==="pickup" || fx.type==="gift") && onScreen(fx)) {
        const [x,y]=project(fx.x,fx.y,2.5+(motionPreference.matches?0:fx.age*.6));
        plate("friend",(fx.type==="pickup"?"+ ":"Gave ")+Items.name(fx.item),x,y,{rank:3});
      }
    }
    drawPlates(em,taken);
    textStyle(ctx,13*em);
    ctx.font=`700 ${13*em}px "DejaVu Sans Mono", Consolas, monospace`;
    ctx.lineWidth=3*em; ctx.strokeStyle="#190f16";
    for (const fx of battle.effects) {
      if (fx.type!=="damage" || !onScreen(fx)) continue;
      const height=2.08+(motionPreference.matches?0:fx.age*.95);
      const [x,y]=project(fx.x,fx.y,height);
      ctx.strokeText("-"+fx.amount,x+12*em,y);
      ctx.fillStyle=fx.hostile?"#ff9689":"#fff1b9";
      ctx.fillText("-"+fx.amount,x+12*em,y);
    }
  }

  // Cells in view (plus a margin) for sign() and blob(); set at each paint.
  let visibleCells={c0:0,r0:0,c1:Infinity,r1:Infinity};
  // Few glyphs are written with fillText. Dust clouds and fireballs can make
  // thousands, so those are stamped into page-sized bitmaps like the terrain.
  const overlayPool=new Map();
  function drawOverlay() {
    if (overlay.size<260) {
      for (const [i,{glyph,rgb}] of overlay) {
        const x = i%world.columns*world.cellX, y=Math.floor(i/world.columns)*world.cellY;
        ctx.fillStyle="#121511";
        ctx.fillRect(x,y,world.cellX,world.cellY);
        output(ctx,i,glyph,rgb);
      }
      return;
    }
    const pagesAcross=Math.ceil(world.columns/pageColumns), groups=new Map();
    for (const [i,cell] of overlay) {
      const col=i%world.columns, row=(i-col)/world.columns;
      const key=Math.floor(row/pageRows)*pagesAcross+Math.floor(col/pageColumns);
      let list=groups.get(key);
      if (!list) groups.set(key,list=[]);
      list.push(col,row,cell);
    }
    let slot=0;
    for (const [key,list] of groups) {
      let page=overlayPool.get(slot);
      if (!page) {
        const canvas=document.createElement("canvas");
        canvas.width=pageColumns*stampW; canvas.height=pageRows*stampH;
        const g=canvas.getContext("2d",{willReadFrequently:true}), image=g.createImageData(canvas.width,canvas.height);
        overlayPool.set(slot,page={canvas,g,image,rgba:new Uint32Array(image.data.buffer)});
      }
      slot++;
      const px=key%pagesAcross, py=(key-px)/pagesAcross, col0=px*pageColumns, row0=py*pageRows;
      // The stretch of the page in use: all that need be uploaded and drawn.
      let c0=pageColumns, r0=pageRows, c1=0, r1=0;
      for (let k=0;k<list.length;k+=3) {
        const c=list[k]-col0, r=list[k+1]-row0;
        if(c<c0) c0=c; if(c>=c1) c1=c+1; if(r<r0) r0=r; if(r>=r1) r1=r+1;
      }
      const x=c0*stampW, y=r0*stampH, w=(c1-c0)*stampW, h=(r1-r0)*stampH;
      for(let line=y;line<y+h;line++) page.rgba.fill(0,line*page.canvas.width+x,line*page.canvas.width+x+w);
      for (let k=0;k<list.length;k+=3) {
        const cell=list[k+2];
        copyStamp(page.rgba,(list[k+1]-row0)*stampH*page.canvas.width+(list[k]-col0)*stampW,page.canvas.width,
          glyphStamp(cell.glyph,cell.rgb,"terrain"));
      }
      page.g.putImageData(page.image,0,0,x,y,w,h);
      ctx.drawImage(page.canvas,x,y,w,h,(col0+c0)*world.cellX,(row0+r0)*world.cellY,(c1-c0)*world.cellX,(r1-r0)*world.cellY);
    }
  }

  function paint(bare=false) {
    if(orbitalSequence?.shot?.space===1) { paintOrbitalOverlay(); return; }
    fitCanvas();
    const view=groundView();
    prepareGround(view);
    paintedActors.length = 0;
    overlay.clear();
    visibleCells={c0:Math.floor(-viewport.dx/viewport.scale/world.cellX)-2,r0:Math.floor(-viewport.dy/viewport.scale/world.cellY)-2,
      c1:Math.ceil((viewport.width-viewport.dx)/viewport.scale/world.cellX)+2,r1:Math.ceil((viewport.height-viewport.dy)/viewport.scale/world.cellY)+2};
    const animationTime = motionPreference.matches ? 0 : time;
    const plantVisible=area===Split && onScreen(Cementara.machine) && cementStanding();
    const cementElapsed=plantVisible && cement.startedAt!==null ? (motionPreference.matches?4.8:time-cement.startedAt) : null;
    if (hovered && !finished && !marker) circle(hovered.x, hovered.y, .34, 0x88764f, ".");
    if (path.length) {
      for (const [index, point] of path.entries()) {
        if (index % 2 === 0) sign(point.x, point.y, .081, ".", 0x8f9174);
      }
    }
    if (marker && !marker.blocked && time - marker.time < 2.4) {
      const age = time - marker.time;
      const tint = age < .35 ? 0xffe4a5 : 0xd1a161;
      circle(marker.x, marker.y, .31 + Math.max(0, .28 - age) * .65, tint, "+");
      sign(marker.x, marker.y, .09, "+", tint);
    }
    buildLayers();
    combatGlyphs(animationTime);
    demolitionGlyphs(animationTime);
    const patrolRun=AirPatrol.active(area);
    const patrolJets=AirPatrol.poses(patrolRun).filter(onScreen);
    AirPatrol.effects(patrolRun,patrolJets,sign,motionPreference.matches);
    if(cementElapsed!==null) cementSmoke(cementElapsed);
    if (area===Split) { waterEffects(animationTime); BlackHole.glyphs(hole,animationTime,holeFx); }
    if (area===Split) liner.glyphs(animationTime,motionPreference.matches);
    doorEffects(animationTime);
    if (area===RomanSplit) realmFlames(animationTime);
    if (area===Pula) PulaLife.effects({sign,onScreen:onScreenAt},time,motionPreference.matches,
      {ignite:Pula.mood.ignite,flames:Pula.flames});
    shellGlyphs();
    landingMarker();
    if(!ship.afloat && !car.occupied && !AirResponse.piloted && !heliCrashView && !hole.absorbed) circle(player.x,player.y,.78,0x81fff0,"+");

    const {dpr,scale,dx,dy,width,height} = viewport;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    showDusk(area===Pula && !journey.crossing?.covered && !expandedMap);
    if(journey.crossing?.covered) { paintCrossing(); return; }
    ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*dx,dpr*dy);
    view.shade=0;
    view.scarred=scarred();
    if(area===Pula) {
      const held=journey.state.mode==="fight" || journey.state.mode==="victory" && journey.state.t<journey.timing.gate[0];
      arenaShade+=((held?1:0)-arenaShade)*.06;
      if(journey.state.mode==="crossing") arenaShade=1;
      view.shade=Math.round(arenaShade*12)/12;
    } else arenaShade=0;
    const realmView=area===RomanSplit ? {left,top,project,unit,time:animationTime,calm:motionPreference.matches,
      onScreen:(x,y,m)=>onScreenAt(x,y,m),wall:RomanSplit.perimeter,bounds:viewBounds()} : null;
    const water=seaPath(view);
    if(water) {
      ctx.save();
      ctx.clip(water);
      if(area.drawSea) {
        area.drawSea(ctx,-dx/scale,-dy/scale,width/scale,height/scale,animationTime);
        seaSurface(animationTime);
        Sailing.waves.draw(ctx,area,project,(x,y,r)=>onScreenAt(x,y,r),motionPreference.matches);
      } else {
        ctx.fillStyle=area.background;
        ctx.fillRect(-dx/scale,-dy/scale,width/scale,height/scale);
      }
      if (realmView) Rift.beyond(ctx,riftBeyond,realmView);
      ctx.restore();
    }
    drawGround(view);
    if (area.pieces) scenery.draw(area,ctx,visibleCells,time,motionPreference.matches);
    if (area===Pula) paintSand();
    if (realmView) {
      Rift.warmth(ctx,RomanSplit,realmView);
      Rift.seal(ctx,RomanSplit,realmView);
      if ((reveal || risen) && bout.state.stage==="realm")
        Boss.art.ground(ctx,{project,unit,open:realmOpen},colossusPose(),motionPreference.matches,duel.state,view.scarred);
      realmGloom();
    }
    if (area===Split) paintRedSea();
    if(area===Split && ship===voyage.great && ship.afloat && Salvage.radarActive(salvage) && !ship.sink && water) {
      ctx.save(); ctx.clip(water);
      SalvageView.radar(ctx,project,salvage,ship,time,motionPreference.matches);
      ctx.restore();
    }
    if (area===Split) BlackHole.drawGround(hole,ctx,holeFx,animationTime);
    drawLayers();
    if (journey.crossing) journey.crossing.ground(ctx,{project,unit},duel.state);
    if (area===Split) liner.draw(ctx,animationTime,motionPreference.matches);
    drawPatrolMark(patrolRun);
    textStyle(ctx,world.cellX*1.50);
    drawOverlay();
    const yardShown=area===Split && yardInView();
    const look=area===Split ? yardLook(animationTime) : null;
    yardView.clearCraneDepth();
    if(yardShown) look.cranePose=works.wreck?Math.min(3.2,works.wreck.age).toFixed(2):
      [works.crane.x,works.crane.y,works.crane.z].map(v=>Math.round(v*16)).join(",");
    const explorerShown=area===Split && voyage.great.launched && onScreenAt(voyage.great.x,voyage.great.y,16);
    // In for repairs she lies under the gantry, so the crane, its hook and the
    // plate on it are drawn over her, as over a hull being built; nothing of the
    // crane is cut out of her picture, so its moving does not repaint her.
    const underCrane=explorerShown && Boolean(works.repair);
    const paintExplorer=()=>yardView.atSea(ctx,voyage.great,underCrane?{...look,cranePose:"",nearLand:false}:look,
      boat=>Sailing.boatModel(boat,animationTime,motionPreference.matches));
    if (underCrane) paintExplorer();
    if (yardShown) { yardView.hull(ctx,works,look); yardView.ground(ctx,works,look); yardView.crane(ctx,works,look); }
    if (explorerShown && !underCrane) paintExplorer();
    if(yardShown && explorerAtYard()) yardView.gangway(ctx,motionPreference.matches,animationTime);
    if(reveal && area===Split) realmGloom();
    if(bare && reveal) return;
    if(reveal && rift?.phase==="race") {
      ctx.save();
      paintRift(animationTime);
      ctx.restore();
    }
    const actors=battle.enemies.filter(e=>!e.boss && (e.hp>0 || e.fall>0) && onScreen(e));
    for (const shot of battle.shots) if (shot.type && onScreen(shot)) actors.push(shot);
    for (const item of battle.pickups) if (item.area===area && onScreen(item)) actors.push(item);
    for (const charge of Demolition.charges) if (charge.area===area && onScreen(charge)) actors.push(charge);
    for (const depot of Demolition.depots(area)) if (onScreen(depot)) actors.push(depot);
    actors.push(...patrolJets);
    if(area===Auction && onScreen(Auction.mirko)) actors.push(Auction.mirko);
    if(area===Split) {
      for(const vehicle of roadObstacles()) if(!vehicle.works && !vehicle.stowed && onScreen(vehicle)) actors.push(vehicle);
      for(const signal of traffic.signals) if(onScreen(signal)) actors.push(signal);
      for(const work of Construction.actors()) if(onScreenAt(work.x,work.y,work.extent.r+6)) actors.push(work);
      if(onScreenAt(launchPad.x,launchPad.y,14)) actors.push(launchPad);
      if(orbitalSequence?.kind==="launch") actors.push(launchVehicle);
      if(onScreen(mate)) actors.push(mate);
      if(area===Split && onScreen(ana)) actors.push(ana);
      for(const object of [area.crane,voyage.cruise,voyage.boat,Kastela.flights.open?jet:null]) if(object && onScreen(object)) actors.push(object);
      for(const unit of AirResponse.aircraft) if(unit.state!=="disabled" && onScreen(unit)) actors.push(unit);
      for(const part of AirResponse.fragments) if(onScreen(part)) actors.push(part);
      for(const bomber of Canadair.units) if(onScreen(bomber)) actors.push(bomber);
      for(const vessel of voyage.marina) if(onScreen(vessel)) actors.push(vessel);
      for(const vessel of voyage.locals.fleet) if(vessel.sink<3.45 && onScreen(vessel)) actors.push(vessel);
      if(plantVisible) {
        if(cement.installed) actors.push(Cementara.machine);
        for(const part of cement.looseParts()) if(onScreen(part)) actors.push(part);
      }
      for (const reef of voyage.reefs) if (onScreen(reef)) actors.push(reef);
      if (hole.ship && onScreen(hole.ship)) actors.push(hole.ship);
    }
    for(const tram of area.tramPoses?.(motionPreference.matches?0:time-areaEnteredAt) ?? [])
      if(onScreen(tram)) actors.push(tram);
    if ((!flight || flight.swapped) && !ship.afloat && !car.occupied && !AirResponse.piloted && !heliCrashView && !hole.absorbed && !orbitalSequence && onScreen(player)) actors.push(player);
    if (area===RomanSplit && !risen) for (const statue of realmCast) {
      const reached=rift?.phase!=="race" || Math.hypot(statue.x-duel.state.x,statue.y-duel.state.y)<Rift.radius(rift);
      if (reached && onScreen(statue)) actors.push(statue);
    }
    if (monsterHere() && onScreenAt(duel.state.x,duel.state.y,14)) actors.push(colossusActor);
    if (area===Split) {
      if(reveal && !motionPreference.matches) actors.push(...Boss.art.runners(reveal.pack,reveal.t));
      else {
        const bounds=Simulation.view(viewport,unit,unproject);
        for(const life of [SplitLife,TrogirLife]) {
          for(const actor of life.actors(time,motionPreference.matches,bounds)) {
            if(onScreen(actor)) actors.push(actor);
          }
        }
      }
    }
    if (area===Pula) {
      for (const walker of PulaLife.walk(motionPreference.matches?0:time)) if (onScreen(walker)) actors.push(walker);
      if (onScreenAt(StarMachine.centre[0],StarMachine.centre[1],6)) actors.push(machineActor);
    }
    if (monsterHere() && risen) {
      ctx.save();
      // In the Arena the marks lie on the sand, not across the seats.
      if (area===Pula) clipToSand();
      const threats=duel.threats();
      Boss.art.warnings(ctx,{project},threats);
      if(threats.pack) {
        const pack=duel.state.pack ?? SplitLife.cats;
        for(const cat of threats.pack.cats) {
          actors.push({...cat,n:pack[cat.id].n,summoned:true,citizen:true,kind:"cat",
            moving:true,fall:.46,pause:0,alpha:1});
        }
      }
      const rush=threats.rush;
      if(rush && rush.t>=rush.warn) {
        const d=(rush.t-rush.warn)/rush.travel*rush.reach;
        for(const [n,{dx,dy}] of rush.lanes.entries()) {
          actors.push({summoned:true,citizen:true,kind:"cat",n,dir:[dx,dy],gait:d*11,moving:true,
            x:rush.x+dx*d,y:rush.y+dy*d,fall:.46,pause:0,lift:.14,alpha:1});
        }
      }
      ctx.restore();
    }
    actors.sort((a,b)=>((a.sx??a.x)-(b.sx??b.x))*axisY+((a.sy??a.y)-(b.sy??b.y))*axisX);
    // The statues' marks lie under the figures, their light and dust over them.
    const statues=battle.enemies.filter(e=>(e.kind==="grgur" || e.kind==="sphinx") && !e.inert);
    for (const statue of statues) StatueFx.ground(ctx,{project},statue);
    // The bunker lies in the ground: everything on it is drawn over it.
    if (area===Split && onScreenAt(bunkerSite.x,bunkerSite.y,4)) drawActor(bunkerSite,animationTime,cementElapsed);
    for (const actor of actors) {
      if(actor===launchVehicle) rocketTrail(launchVehicle,orbitalSequence.t);
      if (actor===colossusActor) drawColossus(animationTime);
      else if (actor===machineActor) drawMachine();
      else if(actor.summoned) {
        ctx.save();
        ctx.globalAlpha=actor.alpha;
        drawActor(actor,animationTime,cementElapsed);
        ctx.restore();
      }
      else drawActor(actor,animationTime,cementElapsed);
    }
    for (const statue of statues) StatueFx.air(ctx,{project},statue,animationTime,motionPreference.matches);
    if(orbitalSequence?.kind==="build" && !orbitalSequence.calm) assemblySparks(orbitalSequence.t);
    if (monsterHere() || area===RomanSplit) {
      const hero=actors.indexOf(player), giant=actors.indexOf(colossusActor);
      if (hero>=0 && giant>hero) heroBehindColossus();
      // Souls, light and whatever is being thrown at the hero go over everything.
      const light={project,unit}, calm=motionPreference.matches;
      if (reveal && !calm) Boss.art.stream(ctx,light,colossusPose());
      if (reveal && !calm && colossusLayer) Boss.art.arcs(ctx,light,colossusLayer.pose,time,colossusLayer.raised,realmCast);
      if (monsterHere() && risen && !calm && !journey.holding() && !journey.falling) Boss.art.wisps(ctx,light,duel.state,time);
      if (monsterHere() && risen && colossusLayer && !journey.holding())
        Boss.art.attacks(ctx,light,duel.threats(),colossusLayer.raised,animationTime || time);
      Boss.art.drawGrit(ctx,{project,cell:{x:world.cellX,y:world.cellY}});
    }
    if (journey.crossing) journey.crossing.air(ctx,{project,unit},duel.state);
    if (area===Pula) paintPulaAir();
    if (area===Split && car.occupied && car.tank) gunSight();
    if (yardShown) yardView.effects(ctx,works,look);
    if(area===Split && ship===voyage.great && onScreenAt(ship.x,ship.y,18)) SalvageView.splash(ctx,project,ship,time,motionPreference.matches);
    drawFlashes();
    strikeArcs();
    if (battle.beam) BeamArt.draw(ctx,{project,floor:(x,y)=>floorAt(area,x,y)},
      battle.beam,Combat.beamRules,player,animationTime,motionPreference.matches);
    if (area===Split) yardView.fireworks(ctx,works);
    if (area===Split && yardShown) yardView.ropes(ctx,works,{time:animationTime,calm:motionPreference.matches,hero:onFoot()?player:null});
    if (tntArmed) { throwCircle(); throwArc(); }
    if(!area.indoor && !area.sealed) MapClouds.draw(ctx,area,viewport,screenPoint,unproject,animationTime);
    // The bank of cloud that closes off the edge of Pula's world.
    if(area===Pula) PulaClouds.wisps(ctx,project(0,0,0),
      {x:-dx/scale,y:-dy/scale,w:width/scale,h:height/scale},time,motionPreference.matches);
    if(!reveal && !orbitalSequence) { combatLabels(); drawInteractionLights(); }
    if (marker?.blocked && time-marker.time<.45) {
      const [x,y]=project(marker.x,marker.y,.08);
      textStyle(ctx,15);
      ctx.fillStyle="#f3947b";
      ctx.fillText("x",x,y);
    }
    if (area===Split && !flight) BlackHole.drawSky(hole,ctx,holeFx,animationTime,holeView());
    if(flight) {
      ctx.setTransform(dpr,0,0,dpr,0,0);
      Aviation.clouds(ctx,width,height,flight);
    }
    if(area===RomanSplit && !rift) {
      ctx.setTransform(dpr,0,0,dpr,0,0);
      Rift.frame(ctx,width,height,animationTime,motionPreference.matches);
    }
    if(rift && !bare && !reveal) paintRift(animationTime);
    if(journey.crossing) paintCrossing();
    if(journey.travel && !bare) paintTravel();
    else if(!journey.travel) way=null;
    if(orbitalSequence) paintOrbitalOverlay();
  }

  const interactionLights=[];
  function drawInteractionLights() {
    interactionLights.length=0;
    if(finished || expandedMap || flight || rift) return;
    const {dpr,width,height}=viewport, calm=motionPreference.matches;
    const bob=calm?0:Math.sin(time*3)*2;
    ctx.save();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    function light(point,alt,kind,act) {
      if(Salvage.gap(player,point)>39) return;
      const [x,y]=screenPoint(point.x,point.y,alt);
      if(x<10 || x>width-10 || y<12 || y>height-17) return;
      interactionLights.push({x,y:y+bob,point,act});
      const color=kind==="talk"?"#95f2dc":kind==="door"?"#b5d8ff":"#ffdc94";
      const r=8+bob*.3;
      ctx.beginPath(); ctx.arc(x,y+bob,13+bob*.45,0,Math.PI*2);
      ctx.globalAlpha=.17; ctx.fillStyle=color; ctx.fill(); ctx.globalAlpha=1;
      ctx.translate(x,y+bob);
      ctx.fillStyle="#142b33"; ctx.strokeStyle=color; ctx.lineWidth=1.6;
      ctx.beginPath();
      ctx.moveTo(0,-r); ctx.lineTo(r,0); ctx.lineTo(0,r); ctx.lineTo(-r,0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle=color;
      if(kind==="door") {
        ctx.strokeRect(-2.3,-3.5,4.6,7); ctx.fillRect(.3,-.4,1.4,1.4);
      } else if(kind==="talk") {
        ctx.fillRect(-3,-1,2,2); ctx.fillRect(1,-1,2,2);
      } else {
        ctx.fillRect(-.8,-3.8,1.6,4.5); ctx.fillRect(-.8,2,1.6,1.6);
      }
      ctx.translate(-x,-y-bob);
    }
    if(area===Split) {
      for(const d of doors) if(doorStanding(d)) light(d.door,2,"door",useDoor);
      light(ana,2.8,"talk",talkToDealer); light(mate,2.8,"talk",talkToMate);
      if(!works.wreck && !works.sink) light(Works.booth,2.45,"quest",useWorks);
      light(Rift.keyhole,2.65,"quest",useKeyhole);
      if(cement.startedAt===null) {
        const loose=cement.looseParts();
        for(const part of loose.length?loose:[Cementara.bench]) light(part,1.25,"quest");
      }
    } else {
      for(const d of doors) if(d.inside===area) light(d.exit,1.3,"door",useDoor);
      if(area===Auction) light(Auction.mirko,2.8,"talk",talkToDealer);
    }
    for(const npc of battle.enemies) {
      if(npc.hp>0 && npc.npc && npc.wants) light(npc,npc.height??2.75,"talk",giveItem);
    }
    ctx.restore();
  }

  function doorEffects(t) {
    if(area!==House || motionPreference.matches) return;
    for(let i=0;i<9;i++) {
      const k=(t*.9+i*.37)%1;
      sign(House.hearth.x+Math.sin(i*2.4+t*2)*.3*(1-k),House.hearth.y+.2,.25+k*.95,k<.5?"*":".",k<.35?0xfff0a0:k<.7?0xffa83c:0xd8542c);
    }
  }

  function waterEffects(t) {
    const calm=motionPreference.matches;
    for(const {x,y,age} of runOver.state.splashes) {
      arc(x,y,.3+age*1.8,.09,0xd83a40,"o",30,t);
      if(!calm) for(let i=0;i<14;i++) {
        const a=i*2.4, d=.15+age*(1+World.noise(i,9,5)*1.4);
        sign(x+Math.cos(a)*d,y+Math.sin(a)*d,.1+Math.sin(age/.7*Math.PI)*(.3+World.noise(i,11,5)*.9),"*",i%4?0xc4161f:0xf2e9e4);
      }
    }
    if (ship.sink || (ship.impact && ship.contactSpot)) {
      const spot=ship.sink?ship:ship.contactSpot, age=ship.sink%1 || (.65-ship.impact);
      const r=ship.sink?(ship.cruise?2.2:1)+age*2:.38+age*2.3;
      arc(spot.x,spot.y,r,.09,0xc6edf0,"o",36,t*.4);
      if (!calm) for (let i=0;i<13;i++) {
        const a=i*2.4+t*.7,d=r*(.44+World.noise(i,3)*.56);
        sign(spot.x+Math.cos(a)*d,spot.y+Math.sin(a)*d,.08+Math.sin(age*Math.PI)*World.noise(i,5)*.55,"*",0xe8fbff);
      }
    }
  }

  function seaSurface(t) {
    const [sx,sy]=screenPoint(Sailing.wreck.x,Sailing.wreck.y), r=17*unit*viewport.scale;
    if(sx>-r && sx<viewport.width+r && sy>-r && sy<viewport.height+r) {
      const [wx,wy]=project(Sailing.wreck.x,Sailing.wreck.y);
      ctx.save();ctx.translate(wx,wy);ctx.scale(unit,unit*slope);
      const cloud=ctx.createRadialGradient(0,0,1,0,0,17);
      cloud.addColorStop(0,"#19272fec");cloud.addColorStop(.57,"#243542da");cloud.addColorStop(1,"#344c5900");
      ctx.fillStyle=cloud;ctx.fillRect(-17,-17,34,34);
      ctx.lineWidth=.045;
      for(let i=0;i<144;i++) {
        const theta=i*2.39996,rad=Math.sqrt((i+.5)/144)*15.7;
        const x=Math.cos(theta)*rad,y=Math.sin(theta)*rad,phase=(t*1.4+i*.617)%1;
        ctx.strokeStyle=i%3?"#a5bfc047":"#e3e6d894";ctx.beginPath();
        ctx.moveTo(x+.25-phase*.55,y-.45+phase*.75);ctx.lineTo(x-phase*.55,y+phase*.75);ctx.stroke();
        if(i%5===0){ctx.fillStyle="#a3babe";ctx.fillRect(x-.28,y+.25*Math.sin(t*2+i),.42,.055);}
      }
      ctx.restore();
    }
    if(ship.afloat && onScreen(ship) && (ship.moving || ship.attack)) {
      ctx.save();ctx.strokeStyle="#c5e8dd";ctx.lineWidth=2;
      const c=Math.cos(ship.angle),s=Math.sin(ship.angle);
      for(let i=0;i<5;i++) {
        const f=(i+t*1.4)%5/5;
        ctx.globalAlpha=(1-f)*.68;
        ctx.beginPath();
        if(ship.attack){
          const [x,y]=project(ship.x,ship.y);ctx.ellipse(x,y,(1.4+3*f)*unit,(1.4+3*f)*unit*slope,0,0,Math.PI*2);
        }else for(const j of [-1,0,1]) {
          const beam=ship.cruise?1.35:.55,stern=ship.cruise?4.8:1.2;
          const u=j*(beam+.96*f),v=-stern-2.7*f+Math.abs(j)*.34;
          const [x,y]=project(ship.x+u*c-v*s,ship.y+u*s+v*c);
          if(j===-1)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function onMap(x,y,{west,north,width,height}) {
    return x>=west && y>=north && x<west+width && y<north+height;
  }
  const activityType=site=>site.activity ?? (site.port || site.berth ? "travel" : "");
  const siteTarget=site=>site.target ?? {x:site.approach[0]+.5,y:site.approach[1]+.5};
  const sitePoint=site=>site.point ?? siteTarget(site);
  function activitySite(name,point,activity,target=point) {
    return {name,point,activity,target};
  }
  function activeChartSites() {
    const live=battle.enemies.filter(enemy=>enemy.hp>0 && !enemy.inert).map(enemy=>
      activitySite(area.encounter.kinds[enemy.kind].name,enemy,enemy.npc?"service":"danger",
        enemy.approach ?? area.standingPoint(enemy) ?? enemy));
    for(const pickup of battle.pickups) if(pickup.area===area)
      live.push(activitySite(Items.name(pickup.item)+" pickup",pickup,"service"));
    for(const charge of Demolition.charges) {
      if(charge.area===area) live.push({...activitySite("Lit TNT #"+charge.id,charge,"danger"),
        mapLabel:"Lit TNT",scoutOnly:true});
    }
    if(area!==Split) return live;
    for(const site of carSites) {
      if(!site.vehicle.occupied && !site.vehicle.wrecked) live.push({...site,point:site.vehicle,activity:"travel"});
    }
    for(const depot of Demolition.depots(area)) live.push(activitySite(depot.name+" TNT refill",depot,"service"));
    if(!works.launched) live.push(activitySite("Škver crane",Works.booth,"service"));
    live.push({...activitySite(mate.name,mate,"service"),salvageMate:true});
    live.push({...activitySite(ana.name,ana,"service"),marketDealer:"ana"});
    for(const site of salvage.found) if(Salvage.remaining(salvage,site))
      live.push({...activitySite(site.name,site,"service"),salvageSite:site,scoutOnly:ship!==voyage.great || !ship.afloat});
    for(const [vessel,name] of [[voyage.boat,"Small boat"],[voyage.cruise,"Cruise ship"],[voyage.great,"Explorer · "+Works.designs[works.design].name],...voyage.marina.map(v=>[v,v.title])]) {
      if(vessel.sink || (vessel.great && !vessel.launched)) continue;
      const dock=vessel.port ?? vessel.berth;
      live.push({...activitySite(name,vessel,"travel",dock?.land ?? vessel),
        port:vessel.port,berth:vessel.cruise?vessel.berth:null,vessel,scoutOnly:!dock});
    }
    return live;
  }
  function currentChartSites() {
    const live=activeChartSites(), byName=new Map(live.map(site=>[site.name,site]));
    const authored=area.sites.map(site=>{
      const activity=byName.get(site.name);
      if(!activity) return site;
      byName.delete(site.name);
      return {...site,...activity};
    });
    // A liner sunk at her berth leaves the chart.
    const afloat=variant=>{
      const index=area.objects.findIndex(o=>o.type==="portLiner" && o.variant===variant);
      return index<0 || Demolition.infoOf(Demolition.stateOf(area),index).status==="standing";
    };
    const liners=area===Split ? RegionalArt.portLiners.filter((_,variant)=>afloat(variant)).map(({name,x,y,w,d})=>{
      const point={x:x+w/2,y:y+d/2};
      return {name,point,target:point,mapOverview:true,scoutOnly:true};
    }) : [];
    return [...authored,...byName.values(),...liners];
  }
  function refreshChartDestinations(preferred=sites[destinations.selectedIndex]?.name) {
    const available=currentChartSites();
    const groups=[["Activities",available.filter(activityType)],["Places",available.filter(site=>!activityType(site))]];
    sites=[];
    destinations.replaceChildren(...groups.map(([label,entries])=>{
      const group=document.createElement("optgroup");
      group.label=label;
      for(const site of entries) {
        group.append(new Option(site.title || site.name,String(sites.length)));
        sites.push(site);
      }
      return group;
    }));
    const selected=sites.findIndex(site=>site.name===preferred);
    if(selected>=0) destinations.selectedIndex=selected;
    else {
      const closest=area.sites.reduce((best,site)=>{
        const p=siteTarget(site), q=siteTarget(best);
        return Math.hypot(p.x-player.x,p.y-player.y)<Math.hypot(q.x-player.x,q.y-player.y)?site:best;
      });
      destinations.selectedIndex=sites.findIndex(site=>site.name===closest.name);
    }
  }
  function mapFitScale() {
    return Math.min((minimap.width-20)/area.width,(minimap.height-18)/area.height);
  }

  function mapLayout() {
    const size=Math.max(mapFitScale(),mapScale);
    const width=minimap.width/size, height=minimap.height/size;
    const center=expandedMap?mapCenter ?? player:player;
    const bounded=(value,start,span,view)=>{
      const inset=Math.min(span,view)/2;
      return Math.max(start+inset,Math.min(start+span-inset,value));
    };
    const west=(expandedMap?bounded(center.x,area.west,area.width,width):center.x)-width/2;
    const north=(expandedMap?bounded(center.y,area.north,area.height,height):center.y)-height/2;
    return {west,north,width,height,size,left:-west*size,top:-north*size};
  }

  const overviewPlaces=new Set([
    "Dioklecijanova palača","Telegrin","Stadion Poljud","Bačvice","Žnjan","Split Airport","Salona",
    "Brodarica","Brodosplit","Tvrđava Klis","HRT Radio Split","Trogir","Slatine","Mandrač landing"
  ]);
  const mapFireLegend=document.querySelector("#map-fire-legend");

  function waypointRoute() {
    const pin=waypoint?.area===area?waypoint:null;
    waypointPanel.hidden=!pin;
    if(!pin) return null;
    const mode=car.occupied?"driving":ship.afloat || AirResponse.piloted || flight?"aboard":"walking";
    const origin=car.occupied?car:player;
    const moved=pin.origin && Math.hypot(pin.origin.x-origin.x,pin.origin.y-origin.y);
    const revision=Demolition.stateOf(area).version;
    if(pin.mode!==mode || time-pin.checked>.8 && (pin.revision!==revision || moved>=2.5)) {
      pin.mode=mode; pin.revision=revision; pin.checked=time;
      pin.origin={x:origin.x,y:origin.y};
      pin.route=mode==="aboard"?null:MapWaypoint[mode](area,origin,pin.point);
    }
    const route=pin.route;
    // Arrived: the pin goes, with a word to say so.
    const goal=route?.near?route.end:pin.point;
    if(mode!=="aboard" && Math.hypot(goal.x-origin.x,goal.y-origin.y)<(mode==="driving"?3:2)) {
      waypoint=null; waypointPanel.hidden=true;
      waypointNote={text:"You have reached your waypoint.",until:time+3.5};
      return null;
    }
    // How far is left along the route, from where you are now.
    let left=0;
    if(route?.points.length) {
      let at=origin;
      for(const point of route.points) { left+=Math.hypot(point.x-at.x,point.y-at.y); at=point; }
    }
    const far=left?` · ${left<20?Math.max(1,Math.round(left)):Math.round(left/5)*5} tiles`:"";
    const text=mode==="aboard"?"Waypoint set · route available on land":route?
      (mode==="driving"?(route.near?"Road route · park near the waypoint":"Road route"):
        (route.near?"Walking route · ends near the waypoint":"Walking route"))+far:
      (mode==="driving"?"No connected road near the waypoint":"No walking route to the waypoint");
    if(waypointStatus.value!==text) waypointStatus.value=text;
    return pin;
  }

  // The waypoint: a coral map pin with a slow pulse where it stands, or, when
  // it is off the corner map, an arrow on the map's edge pointing the way.
  function drawWaypointPin(g,tag,layout,px,py) {
    const {west,north,width,height}=layout, coral="#ff5d4d", ink="#3a1512";
    if(onMap(tag.point.x,tag.point.y,layout)) {
      const x=px(tag.point.x), y=py(tag.point.y), r=expandedMap?7:5.5, head=y-r*1.9;
      if(!motionPreference.matches) {
        const pulse=(time*.8)%1;
        g.beginPath(); g.arc(x,y,r*.5+pulse*r*1.7,0,2*Math.PI);
        g.strokeStyle=`rgba(255,93,77,${((1-pulse)*.85).toFixed(3)})`; g.lineWidth=1.6; g.stroke();
      }
      g.beginPath(); g.ellipse(x,y,r*.6,r*.28,0,0,2*Math.PI); g.fillStyle="#00000055"; g.fill();
      g.beginPath();
      g.moveTo(x,y);
      g.bezierCurveTo(x-r*.3,y-r*.55,x-r,y-r*1.15,x-r,head);
      g.arc(x,head,r,Math.PI,0);
      g.bezierCurveTo(x+r,y-r*1.15,x+r*.3,y-r*.55,x,y);
      g.closePath();
      g.fillStyle=coral; g.fill(); g.strokeStyle=ink; g.lineWidth=1.4; g.stroke();
      g.beginPath(); g.arc(x,head,r*.42,0,2*Math.PI); g.fillStyle="#fff7ef"; g.fill();
      return;
    }
    if(expandedMap) return;
    // From where you are on the map toward the pin, stopped at the edge.
    const here=car.occupied?car:player;
    const x0=px(west), y0=py(north), x1=px(west+width), y1=py(north+height);
    const cx=Math.min(x1,Math.max(x0,px(here.x))), cy=Math.min(y1,Math.max(y0,py(here.y)));
    const dx=px(tag.point.x)-cx, dy=py(tag.point.y)-cy, inset=9;
    const t=Math.min(dx>0?(x1-inset-cx)/dx:dx<0?(x0+inset-cx)/dx:Infinity,dy>0?(y1-inset-cy)/dy:dy<0?(y0+inset-cy)/dy:Infinity);
    if(!Number.isFinite(t) || t<=0) return;
    const ax=cx+dx*t, ay=cy+dy*t, a=Math.atan2(dy,dx), c=Math.cos(a), s=Math.sin(a), k=7;
    g.beginPath();
    g.moveTo(ax+c*k,ay+s*k);
    g.lineTo(ax-c*k*.7-s*k*.75,ay-s*k*.7+c*k*.75);
    g.lineTo(ax-c*k*.3,ay-s*k*.3);
    g.lineTo(ax-c*k*.7+s*k*.75,ay-s*k*.7-c*k*.75);
    g.closePath();
    g.fillStyle=coral; g.fill(); g.strokeStyle=ink; g.lineWidth=1.3; g.stroke();
  }

  function drawMinimap() {
    const g=mapContext, layout=mapLayout();
    const {size,left,top,west,north,width,height}=layout;
    const px=x=>left+x*size, py=y=>top+y*size;
    const overview=size<2;
    mapZoomIn.disabled=size>=chartScales.at(-1);
    mapZoomOut.disabled=size<=mapFitScale();
    const playerInView=onMap(player.x,player.y,layout);
    if (!mapCache) {
      mapCache=document.createElement("canvas");
      mapCache.width=area.width;
      mapCache.height=area.height;
      const terrain=mapCache.getContext("2d",{willReadFrequently:true});
      area.rows.forEach((row,y)=>{
        for(let x=0;x<row.length;) {
          const code=row[x];
          let end=x+1;
          while(row[end]===code) end++;
          terrain.fillStyle=area.mapColors[code];
          terrain.fillRect(x,y,end-x,1);
          x=end;
        }
      });
    }
    if(area===Split) paintMapCrater();
    if(expandedMap) mapFireLegend.hidden=area!==Split || !Emergency.fires.some(f=>f.delay<=0 && f.heat>0);
    g.fillStyle=area.sealed?area.background:"#294b54";
    g.fillRect(0,0,minimap.width,minimap.height);
    g.save();
    g.beginPath();
    g.rect(px(west),py(north),width*size,height*size);
    g.clip();
    g.imageSmoothingEnabled=size<1;
    const x0=Math.max(area.west,Math.floor(west)), y0=Math.max(area.north,Math.floor(north));
    const x1=Math.min(area.west+area.width,Math.ceil(west+width));
    const y1=Math.min(area.north+area.height,Math.ceil(north+height));
    if(x1>x0 && y1>y0) {
      g.drawImage(mapCache,x0-area.west,y0-area.north,x1-x0,y1-y0,px(x0),py(y0),(x1-x0)*size,(y1-y0)*size);
    }
    if(expandedMap) {
      const step=size<.6?100:overview?40:20;
      g.beginPath();
      for(let x=Math.ceil(west/step)*step;x<west+width;x+=step) {
        g.moveTo(px(x),py(north)); g.lineTo(px(x),py(north+height));
      }
      for(let y=Math.ceil(north/step)*step;y<north+height;y+=step) {
        g.moveTo(px(west),py(y)); g.lineTo(px(west+width),py(y));
      }
      g.strokeStyle="#1b40461a"; g.lineWidth=1; g.stroke();
    }
    if(area===Split) {
      g.beginPath();
      g.arc(px(Sailing.wreck.x),py(Sailing.wreck.y),17*size,0,2*Math.PI);
      g.fillStyle="#40253870"; g.fill();
      g.strokeStyle="#e09e8199"; g.lineWidth=1; g.stroke();
      drawHoleOnMap(g,px,py,size);
    }
    for(const mark of Demolition.stateOf(area).scorches) {
      if(!mark.strike || !onMap(mark.x,mark.y,layout)) continue;
      g.beginPath();
      g.arc(px(mark.x),py(mark.y),Math.max(2,mark.r*size*.56),0,2*Math.PI);
      g.fillStyle="#513930cc"; g.fill();
      g.strokeStyle="#d7a37a"; g.lineWidth=.8; g.stroke();
    }
    if(area===RomanSplit) Rift.chartSeal(g,RomanSplit.perimeter,px,py);
    const route=car.occupied?car.route:ship.afloat?ship.course:path;
    if(route.length) {
      g.beginPath();
      g.moveTo(px(player.x),py(player.y));
      for(const point of route) g.lineTo(px(point.x),py(point.y));
      g.lineJoin="round"; g.lineCap="round";
      g.strokeStyle="#263f3d"; g.lineWidth=3.7; g.stroke();
      g.strokeStyle="#f8d58d"; g.lineWidth=2; g.stroke();
    }
    const tag=waypointRoute();
    if(tag?.route?.points.length) {
      const here=car.occupied?car:player;
      g.beginPath();
      g.moveTo(px(here.x),py(here.y));
      for(const point of tag.route.points) g.lineTo(px(point.x),py(point.y));
      g.lineJoin="round"; g.lineCap="round";
      g.strokeStyle="#103c3d"; g.lineWidth=5; g.stroke();
      g.strokeStyle="#83f2db"; g.lineWidth=2.6; g.stroke();
      if(tag.route.near && tag.mode==="driving") {
        g.beginPath(); g.arc(px(tag.route.end.x),py(tag.route.end.y),3.5,0,2*Math.PI);
        g.fillStyle="#83f2db"; g.fill(); g.strokeStyle="#103c3d"; g.lineWidth=1.2; g.stroke();
      }
    }
    g.restore();

    const diamond=(point,fill,radius)=>{
      if (!onMap(point.x,point.y,layout)) return;
      const x=px(point.x), y=py(point.y);
      g.beginPath();
      g.moveTo(x,y-radius); g.lineTo(x+radius,y);
      g.lineTo(x,y+radius); g.lineTo(x-radius,y);
      g.closePath(); g.fillStyle=fill; g.fill();
    };
    const entries=expandedMap?sites:currentChartSites();
    const visible=entries.flatMap((site,index)=>{
      const point=sitePoint(site);
      return onMap(point.x,point.y,layout)?[{site,point,selected:expandedMap && index===destinations.selectedIndex}]:[];
    });
    const pinColor=site=>activityType(site)==="danger"?"#ff9a86":activityType(site)?"#ffd187":"#725748";
    if (area===Split) {
      // Where something is burning, and who is on the way.
      for (const unit of Construction.vehicles) if (unit.state!=="parked") diamond(unit,"#ffc43d",2.6);
      for (const unit of Emergency.units) if (unit.state!=="parked" && !unit.wrecked) diamond(unit,unit.vehicle==="fire"?"#ff8d6a":"#7fb8ff",2.6);
      for (const unit of AirResponse.aircraft) if (unit.state!=="parked" && unit.state!=="disabled")
        diamond(unit,"#b1e5ff",3);
      for (const bomber of Canadair.units) if(bomber.state!=="parked") diamond(bomber,"#ffffff",3.4);
      for (const fire of Emergency.fires) {
        if(fire.delay>0 || fire.heat<=0 || !onMap(fire.x,fire.y,layout)) continue;
        const radius=(overview?1.4:2.4)+Math.min(1.8,fire.heat);
        g.beginPath();
        g.arc(px(fire.x),py(fire.y),radius,0,2*Math.PI);
        g.fillStyle="#ffad58"; g.fill();
        g.strokeStyle="#a53b22"; g.lineWidth=1; g.stroke();
      }
    }
    for(const {site,point,selected} of visible) {
      if(!activityType(site) && (!overview || selected || overviewPlaces.has(site.name) || site.mapOverview)) diamond(point,selected?"#ffe7aa":pinColor(site),selected?4.5:overview?1.5:2.6);
    }
    for(const {site,point,selected} of visible) {
      if(activityType(site)) {
        diamond(point,"#263a3a",selected?5.5:overview?2.8:4);
        diamond(point,selected?"#ffe7aa":pinColor(site),selected?4:overview?1.7:2.8);
      }
    }
    if(tag) drawWaypointPin(g,tag,layout,px,py);
    {
      g.save();
      g.font=expandedMap?'12px Georgia, serif':'11px Georgia, serif';
      g.textBaseline="middle";
      g.textAlign="center";
      const labels=[];
      const labelLimit=Math.max(2,Math.floor(minimap.width*minimap.height/15500));
      const priority=({site,selected})=>selected?4:overviewPlaces.has(site.name)?3:
        site.mapOverview && !site.scoutOnly?2:activityType(site)==="danger"?1:0;
      visible.sort((a,b)=>priority(b)-priority(a));
      for(const {site,point,selected} of visible) {
        if(labels.length>=labelLimit) break;
        const activity=activityType(site), text=site.mapLabel || site.name;
        const regional=overviewPlaces.has(site.name) || site.mapOverview && !site.scoutOnly;
        if(!selected && (overview && !regional || !expandedMap && !regional && !activity)) continue;
        const x=px(point.x),y=py(point.y),w=Math.ceil(g.measureText(text).width)+10;
        const [dx,dy]=expandedMap && !overview && site.labelOffset || [0,0];
        const offsets=activity || overview ? [[0,-12],[0,16],[0,-29],[0,33],[w/2+10,-5],[-w/2-10,-5],[0,-46],[0,50]] :
          [[0,-12],[0,5],[0,-29],[0,22],[0,-46]];
        for(const [ox,oy] of offsets) {
          const u=Math.max(w/2+4,Math.min(minimap.width-w/2-4,x+dx+ox));
          const v=Math.max(11,Math.min(minimap.height-11,y+dy+oy));
          if(w>minimap.width-10 || expandedMap && u+w/2>minimap.width-38 && v<42) continue;
          if(expandedMap && v>minimap.height-42 && (u-w/2<95 || u+w/2>minimap.width-123)) continue;
          if(playerInView && Math.abs(px(player.x)-u)<w/2+12 && Math.abs(py(player.y)-v)<17) continue;
          if(labels.some(label=>Math.abs(label.u-u)<(label.w+w)/2+3 && Math.abs(label.v-v)<22)) continue;
          labels.push({text,activity,x,y,u,v,w,selected});
          break;
        }
      }
      for(const {text,activity,x,y,u,v,selected} of labels) {
        if(expandedMap && Math.hypot(x-u,y-v)>16) {
          g.strokeStyle="#263c3866";
          g.lineWidth=.65;
          g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); g.stroke();
        }
        g.lineJoin="round";
        g.lineWidth=2;
        g.strokeStyle="#253c3bcf";
        g.strokeText(text,u,v);
        g.fillStyle=selected?"#ffe1a0":activity==="danger"?"#ffb3a3":activity?"#f9d6a0":"#fff3da";
        g.fillText(text,u,v);
      }
      if(expandedMap) {
        const x=minimap.width-23, y=22;
        g.strokeStyle="#efdcb48c"; g.lineWidth=1;
        g.fillStyle="#193d45e0"; g.beginPath(); g.arc(x,y,14,0,2*Math.PI); g.fill(); g.stroke();
        g.fillStyle="#ffedc6"; g.font="10px Georgia, serif"; g.fillText("N",x,y-6);
        g.beginPath(); g.moveTo(x,y-1); g.lineTo(x+4,y+8); g.lineTo(x,y+5); g.lineTo(x-4,y+8); g.fill();
        const tiles=[5,10,20,40,80,160].find(n=>n*size>=36) || 160;
        const bar=tiles*size, by=minimap.height-13;
        g.fillStyle="#193d45e0"; g.fillRect(10,by-17,Math.max(45,bar+12),23);
        g.strokeStyle="#ffedc6"; g.beginPath();
        g.moveTo(16,by-3); g.lineTo(16,by); g.lineTo(16+bar,by); g.lineTo(16+bar,by-3);
        g.stroke();
        g.fillStyle="#ffedc6";
        g.fillText(tiles+" tiles",16+bar/2,by-10);
      }
      g.restore();
    }
    if(area===Split) {
      for (const reef of voyage.reefs) diamond(reef,"#cf8151",2);
    }
    const strike=AirPatrol.active(area);
    if(strike && !strike.applied && onMap(strike.x,strike.y,layout)) {
      const x=px(strike.x), y=py(strike.y), r=Math.max(4,AirPatrol.radius*size);
      g.save();
      g.beginPath(); g.arc(x,y,r,0,2*Math.PI);
      g.fillStyle="#ed62442e"; g.fill();
      g.strokeStyle="#963b24"; g.lineWidth=3; g.stroke();
      g.setLineDash([3,2]);
      g.strokeStyle="#ffd58d"; g.lineWidth=1.4; g.stroke();
      g.restore();
    }
    for(const aircraft of AirPatrol.poses(strike)) {
      if(!onMap(aircraft.x,aircraft.y,layout)) continue;
      g.save();
      g.translate(px(aircraft.x),py(aircraft.y)); g.rotate(aircraft.angle);
      g.beginPath(); g.moveTo(6,0); g.lineTo(-5,3.6); g.lineTo(-2,0); g.lineTo(-5,-3.6); g.closePath();
      g.fillStyle=aircraft.id?"#8ad9d4":"#ffae7a"; g.fill();
      g.strokeStyle="#223640"; g.lineWidth=1; g.stroke(); g.restore();
    }
    if(route.length) diamond(route.at(-1),"#ffe4a2",3);
    const radius=expandedMap?7:6;
    const inset=radius+5;
    const x=Math.max(inset,Math.min(minimap.width-inset,px(player.x)));
    const y=Math.max(inset,Math.min(minimap.height-inset,py(player.y)));
    g.save();
    g.translate(x,y);
    if(playerInView) {
      g.beginPath(); g.arc(0,0,radius+3,0,2*Math.PI);
      g.fillStyle="#16393d99"; g.fill();
      g.beginPath(); g.arc(0,0,radius,0,2*Math.PI);
      g.fillStyle="#70e6d4"; g.fill();
      g.strokeStyle="#f7ffef"; g.lineWidth=1.3; g.stroke();
      g.rotate(player.angle);
      g.beginPath(); g.moveTo(4,0); g.lineTo(-2,3); g.lineTo(-1.3,0); g.lineTo(-2,-3); g.closePath();
      g.fillStyle="#143c41"; g.fill();
    } else {
      g.rotate(Math.atan2(py(player.y)-y,px(player.x)-x));
      g.beginPath(); g.moveTo(radius+1,0); g.lineTo(-radius,5); g.lineTo(-radius,-5); g.closePath();
      g.fillStyle="#70e6d4"; g.fill();
      g.strokeStyle="#16393d"; g.lineWidth=1.5; g.stroke();
    }
    g.restore();
  }

  // The dark wedge that winds back round an ability while it recovers.
  const recovering=new WeakMap();
  function sweep(button,wait) {
    let state=recovering.get(button);
    if(!state) recovering.set(button,state={peak:0,left:0,share:"0"});
    if(wait>state.left+1e-6) state.peak=wait;
    const long=state.peak>1 && wait>0, done=state.left>0 && wait<=0 && state.peak>1;
    state.left=wait;
    const share=wait>0 && state.peak ? (Math.ceil(wait/state.peak*40)/40).toFixed(3) : "0";
    if(share!==state.share) { state.share=share; button.style.setProperty("--wait",share); }
    if(button.classList.contains("cooling")!==long) button.classList.toggle("cooling",long);
    // A short recovery only sweeps: greying the coin for it would flicker.
    if(button.classList.contains("waiting")!==wait>0) button.classList.toggle("waiting",wait>0);
    if(done) button.classList.add("charged");
  }
  for(const {button} of Object.values(skillButtons)) {
    button.addEventListener("animationend",()=>button.classList.remove("charged"));
  }

  function updateHud() {
    const x = Math.floor(player.x), y = Math.floor(player.y);
    const hp=Math.ceil(battle.hp);
    const inSplit=area===Split;
    const orbitalLabel=nearOrbitalPad()?({unfunded:"Inspect launch site",ready:"Launch Resnik-1",orbit:"Open orbital chart"})[salvage.orbital.phase]:null;
    const hideOrbital=!orbitalLabel;
    resnikRoute.hidden=!inSplit || finished || expandedMap || salvage.orbital.phase!=="ready" || Boolean(orbitalLabel) || salvage.phase!=="deck";
    if(orbitalAction.hidden!==hideOrbital) orbitalAction.hidden=hideOrbital;
    if(orbitalLabel && orbitalAction.textContent!==orbitalLabel) orbitalAction.textContent=orbitalLabel;
    const nearby=inSplit && (ship.afloat?voyage.nearbyPort():ship.port);
    const transfer=inSplit && voyage.canTransfer();
    const flyingHrt=AirResponse.piloted;
    const riding=ship.afloat || car.occupied || flyingHrt;
    heliControls.hidden=!flyingHrt;
    heliAction.hidden=finished || expandedMap || !(canTakeHelicopter() || flyingHrt && AirResponse.current().settled);
    const heliLabel=flyingHrt?"Get out of helicopter":"Take HRT helicopter";
    if(heliAction.textContent!==heliLabel) heliAction.textContent=heliLabel;
    if(heliAction.title!==heliLabel+" (F)") heliAction.title=heliLabel+" (F)";
    if(flyingHrt) {
      const rotor=AirResponse.current();
      const altitude=rotor.settled?"Landed":`${Math.max(0,rotor.z-heliSurface(rotor.x,rotor.y).z).toFixed(1)} tiles above ground`;
      if(heliAltitude.value!==altitude) heliAltitude.value=altitude;
    }
    const hideGarage=!inGarage();
    if (garageAction.hidden!==hideGarage) garageAction.hidden=hideGarage;
    dealerAction.hidden=!canBrowseCars();
    const hideRift=!canUseKeyhole() || finished || expandedMap;
    if(riftAction.hidden!==hideRift) riftAction.hidden=hideRift;
    const riftLabel=battle.items.palaceKey>0?"Turn the Palace Key":"Examine the keyhole";
    if(riftAction.textContent!==riftLabel) riftAction.textContent=riftLabel;
    const hideExit=!debugTools || area!==RomanSplit || Boolean(rift) || Boolean(reveal) || finished || expandedMap;
    if(riftExit.hidden!==hideExit) riftExit.hidden=hideExit;
    const hideReplay=!debugTools || (area!==RomanSplit && area!==Split) || Boolean(rift) || Boolean(reveal) || finished || expandedMap;
    if(riftReplay.hidden!==hideReplay) riftReplay.hidden=hideReplay;
    updatePulaHud();
    const hideBunker=!canUseBunker();
    if(bunkerAction.hidden!==hideBunker) bunkerAction.hidden=hideBunker;
    const hideDoor=!canUseDoor();
    if(doorAction.hidden!==hideDoor) doorAction.hidden=hideDoor;
    const doorLabel=area.indoor?"Go outside":"Go inside";
    if(doorAction.textContent!==doorLabel) doorAction.textContent=doorLabel;
    driveControls.hidden=!car.occupied;
    driveControls.toggleAttribute("data-tank",Boolean(car.occupied && car.tank));
    recoverAction.hidden=!car.occupied || car.tank || car.wrecked || finished || expandedMap || Math.abs(car.speed)>.5;
    if(craneDeck.hidden===works.operating) craneDeck.hidden=!works.operating;
    if(car.occupied) {
      boostControls.hidden=!car.tune?.boost;
      if(!boostControls.hidden) boostMeter.value=car.boost;
      const condition=car.condition+"%";
      if (vehicleCondition.value!==condition) vehicleCondition.value=condition;
      vehicleCondition.dataset.low=String(car.condition<=45);
      const left=car.tank?"Fire":battle.items.tnt>0?battle.items.tnt:0, off=car.tank?(car.reload>0 || finished || expandedMap):!left || battle.cooldown.tnt>0 || finished || expandedMap;
      if(driveTnt.disabled!==off) driveTnt.disabled=off;
      if(driveTntCount.textContent!==String(left)) driveTntCount.textContent=String(left);
      const chargeLabel=car.tank?"Fire the main gun (click or T)":`Throw TNT from the ${car.name}, ${left} left`;
      if(driveTnt.getAttribute("aria-label")!==chargeLabel) driveTnt.setAttribute("aria-label",chargeLabel);
    }
    helm.hidden=!riding || flyingHrt;
    const hideSkills=riding || works.operating;
    if(skillbar.hidden!==hideSkills) {
      skillbar.hidden=hideSkills;
      canvas.title=flyingHrt?"Fly with WASD or arrows. R climbs, C descends. Land and press F to get out.":car.occupied?(car.tank?"WASD or arrows drive. Left-click or right-click to fire. F gets out.":"Right-click or use WASD to drive. F parks. R recovers a stuck car."):ship.afloat?"Right-click or tap to steer":"Right-click to walk or attack. Left-click to move the camera.";
      if(flyingHrt) canvas.setAttribute("aria-label",canvas.title);
      else if(car.occupied) canvas.setAttribute("aria-label",canvas.title);
      else if(ship.afloat) canvas.setAttribute("aria-label","Sail the Adriatic. Right-click or tap to steer. Press F to board, dock or go ashore when an action appears.");
      else labelWalkingCanvas();
    }
    if(ship.afloat) {
      // The boat model faces south at zero rotation. The compass face has north at the top.
      const degrees=Math.round(ship.angle*180/Math.PI+180);
      const heading=compassPoints[((Math.round(degrees/45)%8)+8)%8];
      const title=ship.attack || ship.sink?"Taking on water":ship.aground?"Aground!":"Heading "+heading;
      const goal=ship.course[ship.course.length-1];
      const hint=ship.sink?"Flooding":ship.attack?"Rudder unresponsive":
        ship.aground?(ship.aground.pulling?"Working her off the shoal…":"Stuck fast · steer away from the shore"):
        goal?Math.ceil(Sailing.distance(ship,goal))+" tiles to your mark":
        ship.cruise?(nearby?"Berth within reach":"Select a shore to find a berth"):
        transfer?"Cruise ship alongside":nearby?"Shore within reach":"Right-click or tap to steer";
      if(helmHeading.textContent!==title) helmHeading.textContent=title;
      const courseText=ship.sink || ship.attack ? hint : "Hull "+Math.ceil(ship.hull)+"% · "+hint;
      if(helmCourse.textContent!==courseText) helmCourse.textContent=courseText;
      const rotation="rotate("+degrees+"deg)";
      if(needle.style.transform!==rotation) needle.style.transform=rotation;
    }
    updateHullWarning();
    if(car.occupied) {
      helmHeading.textContent=car.tank?"In the tank":"At the wheel";
      helmCourse.textContent=car.tank?"WASD or arrows drive · Both mouse buttons fire":"Right-click to drive · WASD or arrows";
      needle.style.transform="rotate("+(car.angle*180/Math.PI+90)+"deg)";
    }
    const enterable=inSplit && !ship.afloat && drive.nearby(player);
    const boardable=inSplit && !car.occupied && voyage.boardable(player);
    const cruiseBoardable=boardable===voyage.cruise;
    const hideBoatAction=salvage.phase!=="deck" || flyingHrt || finished || expandedMap || !!flight || ship.afloat && !!(ship.attack || ship.sink) || !(ship.afloat?(nearby || transfer):boardable || enterable || car.occupied) && !linerAction();
    if(boatAction.hidden!==hideBoatAction) boatAction.hidden=hideBoatAction;
    const atLiner=linerAction();
    const action=atLiner==="board"?"Board the liner":atLiner==="leave"?"Back to your boat":car.occupied?"Park and get out":enterable?"Drive "+enterable.name:
      ship.afloat && ship.cruise?(nearby && !nearby.land?"Return to small boat":"Dock cruise ship"):(transfer || cruiseBoardable)?"Board cruise ship":ship.afloat?(ship.great?"Dock and go ashore":"Go ashore"):boardable?.great?(explorerAtYard()?"Board via gangway":"Board the explorer"):boardable?.marina?"Board "+boardable.title:"Board ship";
    if(boatAction.textContent!==action)boatAction.textContent=action;
    boatAction.title=action+" (F)";
    const dealer=nearDealer(), hideMarket=!dealer;
    if(marketAction.hidden!==hideMarket) marketAction.hidden=hideMarket;
    if(dealer) { const label=dealer.vendor==='mirko'?'Talk to Mirko':'Sell finds to Baba Ana'; if(marketAction.textContent!==label) marketAction.textContent=label; }
    const hideFisherman=!nearMate();
    if(fishermanAction.hidden!==hideFisherman) fishermanAction.hidden=hideFisherman;
    const explorer=atExplorerHelm(), viewingExplorer=explorer || atGangway();
    if(viewingExplorer!==lastExplorerView) {
      lastExplorerView=viewingExplorer; updateCameraZoom();
    }
    const hideDebugExplorer=!debugTools || !(onFoot() || explorer) || salvage.phase!=="deck" || !!rift || !!reveal;
    if(debugExplorer.hidden!==hideDebugExplorer) debugExplorer.hidden=hideDebugExplorer;
    updateYard(inSplit && !riding && !flight && !finished && !expandedMap);
    updateCementara();

    const hideFlightAction=!atGate();
    if(flightAction.hidden!==hideFlightAction) flightAction.hidden=hideFlightAction;
    const flightLabel=area!==Split?"Return to Split":gateShut()?"Departures closed":"Board flight to Zagreb";
    if(flightAction.textContent!==flightLabel) { flightAction.textContent=flightLabel; flightAction.title=flightLabel+" (F)"; }
    const challenger=battle.enemies.find(fight.canChallenge);
    const hideChallenge=finished || expandedMap || Boolean(flight) || riding || !challenger;
    if(challengeAction.hidden!==hideChallenge) challengeAction.hidden=hideChallenge;
    if(challenger) {
      const label="Challenge "+area.encounter.kinds[challenger.kind].name;
      if(challengeAction.textContent!==label) challengeAction.textContent=label;
    }
    const receiver=battle.enemies.find(fight.canGive);
    const hideGive=finished || expandedMap || Boolean(flight) || riding || !receiver;
    if(giveAction.hidden!==hideGive) giveAction.hidden=hideGive;
    if(receiver) {
      const label="Give "+area.encounter.kinds[receiver.kind].name.split(" ")[0]+" a "+Items.name(receiver.wants).toLowerCase();
      if(giveAction.textContent!==label) giveAction.textContent=label;
    }
    renderInventory();
    stage.classList.toggle("beaming",Boolean(battle.beam));
    const storm=ship.afloat && !ship.cruise && Sailing.distance(ship,Sailing.wreck)<17;
    const character = flight ? "In flight" : battle.hp<=0 ? "Fallen" : flyingHrt ? "Piloting" : car.occupied ? (car.tank?"Tank":"Driving") : ship.afloat && (ship.attack || ship.sink)?"Ship sinking" : ship.afloat && ship.cruise?"Cruise helm":ship.afloat?(storm?"Storm waters":"Under sail") : battle.beam ? "Channelling" :
      battle.target?.hp ? area.encounter.kinds[battle.target.kind].name : path.length ? "Walking" : "On foot";
    if (hpBar.value!==hp) {
      hpBar.value=hp;
      hpText.textContent=hp+" / 100";
      hpBar.closest(".character").dataset.low=String(hp<=30);
    }
    for (const [id,{button,timer}] of Object.entries(skillButtons)) {
      const wait=battle.cooldown[id];
      const tnt=id==="tnt";
      const text=tnt ? (battle.items.tnt>0 ? battle.items.tnt+" left" : "Empty") :
        wait>0 ? Math.ceil(wait*10)/10+"s" : Combat.abilities[id].role;
      if (timer.textContent!==text) timer.textContent=text;
      const helmThrow=tnt && ship.afloat && !car.occupied && !flyingHrt && !ship.sink && !ship.attack;
      const disabled=(riding && !helmThrow) || works.operating || finished || wait>0 || Boolean(battle.beam) || expandedMap || Boolean(flight) || (tnt && !(battle.items.tnt>0));
      if (button.disabled!==disabled) button.disabled=disabled;
      sweep(button,wait);
    }
    if (teleportArmed && (riding || finished || flight)) armTeleport(false);
    if (tntArmed && (ship.sink || ship.attack || finished || flight || expandedMap || !(battle.items.tnt>0))) armThrow(false);
    const room=area.roomAt(camera.x,camera.y)?.name ?? area.regionName;
    const chartPosition=Math.floor(camera.x)+", "+Math.floor(camera.y);
    const defeated=battle.enemies.find(enemy=>enemy.challenge && !enemy.hp &&
      Math.hypot(player.x-enemy.x,player.y-enemy.y)<8);
    const asker=battle.enemies.find(e=>e.wants && !e.friendly && e.hp>0 && Math.hypot(player.x-e.x,player.y-e.y)<6);
    const wish=asker && (battle.items[asker.wants]>0 ? "Press F to give "+area.encounter.kinds[asker.kind].name.split(" ")[0]+" your "+Items.name(asker.wants).toLowerCase()+"." :
      area.encounter.kinds[asker.kind].name.split(" ")[0]+" wants a "+Items.name(asker.wants).toLowerCase()+". Kerum on Zapadna obala has a pack.");
    const holeNote=inSplit && !riding && !flight && battle.hp>0 ? BlackHole.note(hole,player.x,player.y) : "";
    const run=AirPatrol.active(area);
    const airWarning=!flight && battle.hp>0 && run && !run.applied;
    const clear=airWarning && clearOfStrike(run);
    const airNote=airWarning?clear?`Clear of the marked zone. Impact in ${Math.ceil(AirPatrol.warning-run.time)} s.`:
      `Air strike in ${Math.ceil(AirPatrol.warning-run.time)} s. Leave the marked circle${run.lethal?": a hit is fatal!":"."}`
      : !flight && battle.hp>0 && !run && AirPatrol.pending(area)?"Fighter patrol inbound. Watch for the marked circle.":"";
    const heliNote=flyingHrt?(phoneZoom.matches
      ? (AirResponse.current().settled?"Hold Climb, then drag the stick to fly.":"Drag to fly, slide to Climb or Descend. Release to hover.")
      : (AirResponse.current().settled?"R to climb. F to get out.":"WASD or arrows to fly. R to climb, C to descend. Green ring: clear to land.")):"";
    const bunkerNote=inSplit && !flight && battle.hp>0 ? (car.occupied && car.tank ? (tankWarn>0?"Fighter jets scrambled! Three strike runs: one hit and you are dead. Keep moving.":
      tankHint>0?"WASD or arrows drive. Left-click or right-click to fire.":tankKills%HUNT?`Destroyed ${tankKills%HUNT} of ${HUNT}: then the jets come.`:"") :
      !riding ? Bunker.note(bunker,Math.hypot(player.x-Bunker.console.x,player.y-Bunker.console.y)) : "") : "";
    const riftLine=riftNote && time<riftNote.until ? riftNote.text : "";
    // Only one message shows at a time: the first of these that has words.
    const [note,kind,heading]=[
      [riftLine,"story","Story"],
      [airNote,clear?"safe":"danger",clear?"Clear":"Air raid"],
      [heliNote,"hint","Helicopter"],
      [bunkerNote,tankWarn>0?"danger":"hint",car.occupied?"Tank":"Bunker"],
      [flight?Aviation.title(flight):"","travel","Journey"],
      [ship.attack?"Something’s got hold of the keel.":"","danger","Danger"],
      [storm?"Broken mast ahead. Give the wreck a wide berth.":"","warn","Storm"],
      [ship.afloat && ship.aground ? (ship.aground.pulling?"Full astern… hold on while she slides off.":"Aground in the shallows! Tap or steer back towards open water."):"","warn","Aground"],
      [teleportArmed?"Right-click or tap where to land. Zoom out or open the map for farther.":"","aim","Teleport"],
      [tntArmed?(phoneZoom.matches?"Tap inside the circle to throw. Tap the TNT button again to cancel.":"Click where it should land, left or right. Press T again to cancel."):"","aim","TNT"],
      [defeated?area.encounter.kinds[defeated.kind].name+" defeated.":"","win","Victory"],
      [waypointNote && time<waypointNote.until?waypointNote.text:"","safe","Waypoint"],
      [holeNote,"danger","Telegrin"],
      [wish,"quest","Request"]
    ].find(entry=>entry[0]) ?? ["","info",""];
    if(objective.dataset.kind!==kind) objective.dataset.kind=kind;
    if(objective.dataset.title!==heading) objective.dataset.title=heading;
    objective.classList.toggle("strike-warning",Boolean(airWarning && !clear));
    objective.classList.toggle("strike-clear",Boolean(clear));
    if (note!==objective.textContent) objective.textContent=note;
    objective.hidden=!note || finished;
    const key = `${x},${y},${character},${room},${chartPosition},${nearby?.name},${boardable}`;
    if (key === lastHud) return;
    lastHud = key;
    roomName.textContent = room;
    if (status.textContent !== character) status.textContent = character;
    coordinates.textContent=chartPosition;
  }

  function reset() {
    crashContacts=new WeakMap();
    terrainContacts=new WeakMap();
    waypoint=null;
    collapseHistory.clear();
    checkpoint=ashore=null;
    checkpointDue=0;
    mapCenter=null;
    mapScale=defaultChartScale;
    // The crater and the black hole go first, so the redraw below is the old Marjan.
    BlackHole.reset(hole); craterOnMap=null; mapCache=null;
    if(garage.open) garage.close();
    if(dealership.open) dealership.close();
    closeBossIntro();
    setInventoryOpen(false);
    newsDesk.setOpen(false,false);
    NewsDesk.reset();
    newsDesk.refresh();
    AirPatrol.reset();
    saucerPhoto=null;
    finishFlight();
    // Every cracked, scorched or fallen building goes back up.
    for (const [place,saved] of bakedAreas) {
      if(!Demolition.damaged(place) && !saved.scene.extras.length && !saved.scene.dirty && !saved.scene.pieces.size) continue;
      place.restoreTiles?.();
      saved.scene.restorePending=true;
    }
    Demolition.reset();
    Pula.restoreTiles(); SplitLife.settle(); TrogirLife.settle(); scenery.forget(Pula); staleScenery=null;
    Emergency.reset();
    Construction.reset();
    simulation.reset();
    AirResponse.reset(); brokenHydrants.clear();
    Canadair.reset();
    heliCrashView=null;
    blasts.length=0; shake.amp=0; layers.length=0;
    runOver.reset();
    restoreHulls();
    Sailing.waves.reset();
    clearDriveInput(); armTeleport(false); armThrow(false); throwAim=null; drive.reset(); car=drive.car; vehicleDeathAt=Infinity; markCars();
    Bunker.reset(bunker); shells.length=0; tankKills=0; tankWarn=0;
    traffic.reset();
    leaveCrane(); works.reset(); yardView.reset();
    clearOrbitalSequence(); salvageUI.reset(); orbitalUI.reset(); marketUI.close(); salvage=freshSalvage(); explorerZoom=null; hullBand=0;
    voyage.reset();ship=voyage.active;boarding=false;sailAfterBoard=null;walkAfterLanding=null;
    liner.reset();
    cancelRift();
    journey.reset(); bout.reset(); StarMachine.rest();
    fight.reset();
    StartingKit.grant(battle.items);
    cement.reset();
    finished=false;
    complete.hidden=true;
    stage.inert=false; controls.inert=false;
    player.angle=-.25;
    enterArea(Split,Split.start);
    restoreScene();
    liner.stamp(Split); voyage.refresh(Liner.X,Liner.Y); mapCache=null;
    drive.forgetTiles();
    queueProgress();
  }

  function move(dt) {
    let remaining = dt * 3.8;
    while (path.length && remaining > 0) {
      const next = path[0];
      const dx = next.x - player.x, dy = next.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > .001) {
        const desired = Math.atan2(-dx, dy);
        const turn = Math.atan2(Math.sin(desired - player.angle), Math.cos(desired - player.angle));
        player.angle += turn * Math.min(1, dt * 19);
      }
      if (distance <= remaining) {
        player.x = next.x;
        player.y = next.y;
        path.shift();
        remaining -= distance;
      } else {
        player.x += dx / distance * remaining;
        player.y += dy / distance * remaining;
        remaining = 0;
      }
    }
    // Near the black hole's edge gravity pulls the hero in, on top of their own walking.
    const pulled=area===Split ? BlackHole.pull(hole,player.x,player.y,dt) : null;
    if (pulled && area.walkable(Math.floor(player.x+pulled.x),Math.floor(player.y+pulled.y))) { player.x+=pulled.x; player.y+=pulled.y; }
  }

  function enterArea(next,arrival) {
    const changed=next!==area || !still;
    if(changed) {
      if(next!==area) flushDemolition();
      area=next;
      areaEnteredAt=time;
      loadWorld();
      mapPanel.hidden=Boolean(area.indoor);
      mapCenter=null;
      mapScale=defaultChartScale;
      document.querySelector("#map-title").textContent=area.mapName;
      minimap.setAttribute("aria-label",area.mapName+". Open the map to set a waypoint. Right-click to travel.");
      labelWalkingCanvas();
    }
    fight.enterArea(area,area.encounter);
    Object.assign(player,arrival);
    refreshChartDestinations(area.roomAt(player.x,player.y)?.name);
    cancelGesture();
    path=[];
    aim=null;
    hovered=null;
    marker=null;
    chaseTimer=0;
    zoom=startingZoom;
    setCameraLocked(true);
    lastHud="";
    resize();
    // Indoors, start at the closest zoom that still shows the whole room.
    if(area.indoor && viewport) {
      const fit=Math.min(viewport.width/area.span.u,viewport.height/area.span.v)/viewport.base;
      zoom=Math.max(minimumZoom,Math.min(maximumZoom,Math.floor(fit*20)/20));
      updateCameraZoom();
    }
    setMapExpanded(false);
    updateHud();
    canvas.focus({preventScroll:true});
  }

  function labelWalkingCanvas() {
    canvas.setAttribute("aria-label",area.mapName.replace(/ map$/,"")+
      ". Right-click or tap the ground to walk. Left-click to move the camera. Q attacks, W teleports, E fires a beam, and T throws TNT.");
  }

  // Doors into the two interiors, from either side. A cracked or fallen building stays shut.
  const doors=[
    {inside:House,door:House.door,exit:House.exit,start:House.start,index:Split.objects.findIndex(o=>o.type==="house" && o.x===82 && o.y===-49)},
    {inside:Auction,door:Auction.door,exit:Auction.exit,start:Auction.start,index:Split.objects.findIndex(o=>o.type==="vilaPlevna")}
  ];
  const doorStanding=d=>d.index<0 || Demolition.infoOf(Demolition.stateOf(Split),d.index).status==="standing";
  const doorHere=()=>area===Split?doors.find(d=>Math.hypot(player.x-d.door.x,player.y-d.door.y)<=1.3 && doorStanding(d)):
    doors.find(d=>d.inside===area && Math.hypot(player.x-d.exit.x,player.y-d.exit.y)<=1.2);
  function canUseDoor() {
    if(finished || flight || expandedMap || ship.afloat || car.occupied || AirResponse.piloted || battle.beam) return false;
    return Boolean(doorHere());
  }
  function useDoor() {
    if(!canUseDoor()) return false;
    const d=doorHere();
    boarding=false; sailAfterBoard=null; walkAfterLanding=null;
    clearDriveInput(); armTeleport(false); armThrow(false);
    if(area===Split) {
      enterArea(d.inside,d.start);
      player.angle=-Math.PI/2;
    } else {
      enterArea(Split,d.door);
      player.angle=Math.PI/2;
    }
    return true;
  }
  doorAction.addEventListener("click",useDoor);

  // ---------------------------------------------------------------------------
  // The Palace Key (rift.js, roman-split.js). Turning it in the Peristil keyhole
  // changes the area under the hero's feet: both maps share tile coordinates, so
  // neither the hero nor the camera moves. The world holds still meanwhile.
  const riftAction=document.querySelector("#rift-action"), riftExit=document.querySelector("#rift-exit");
  // rift: the transition under way. riftReturn: where to put the hero back.
  let rift=null, riftReturn=null, riftSnapshot=null, riftBeyond=null, riftNote=null;
  const sayRift=(text,seconds=4)=>{ riftNote={text,until:time+seconds}; lastHud=""; };
  const canUseKeyhole=()=>!rift && onFoot() && battle.hp>0 && !battle.beam && !hole.dead && Rift.near(player);
  function useKeyhole() {
    if(!canUseKeyhole()) return false;
    if(!(battle.items.palaceKey>0)) { sayRift(Rift.hint,3.5); updateHud(); return true; }
    salvage.realmEntered=true;
    startRift(Rift.enter(motionPreference.matches));
    return true;
  }
  // Releases the realm. Only the debug button calls it until there is a fight to win.
  function unlockRealm() {
    if(area!==RomanSplit || rift || finished || !riftReturn) return false;
    const from={x:camera.x,y:camera.y};
    startRift({...Rift.unlock(motionPreference.matches),from},false);
    return true;
  }
  function startRift(next,follows=true) {
    boarding=false; sailAfterBoard=null; walkAfterLanding=null;    path=[]; marker=null; hovered=null; aim=null; battle.target=null; battle.beam=null;
    clearDriveInput(); armTeleport(false); armThrow(false); cancelGesture();
    setMapExpanded(false); setInventoryOpen(false);
    if(follows) setCameraLocked(true);
    rift=next; riftNote=null;
    if(next.kind==="enter") {
      riftReturn={x:player.x,y:player.y,angle:player.angle};
      freshRealm();
      startReveal();
    }
    stage.inert=true; controls.inert=true;
    lastHud=""; lastDraw=-Infinity;
    updateHud();
  }
  // The modern city's baked picture, baked far enough round the palace to cut.
  function modernBeyond() {
    const picture={still,left,top,columns:world.columns,rows:world.rows,cellX:world.cellX,cellY:world.cellY};
    const cells=Rift.silhouetteCells(project,picture,RomanSplit.perimeter);
    ensureBaked(cells.c0,cells.r0,cells.c1,cells.r1);
    return Rift.silhouette(picture,cells,RomanSplit.perimeter,unit);
  }
  // The moment the areas change over: keep a picture of the view as it was, to
  // show outside the ring as it grows (or inside it as it closes).
  function crossRift() {
    const outbound=rift.kind==="enter";
    if(!outbound) Object.assign(player,{x:riftReturn.x,y:riftReturn.y,angle:riftReturn.angle});
    follow();
    paint(true);
    riftSnapshot=document.createElement("canvas");
    riftSnapshot.width=canvas.width; riftSnapshot.height=canvas.height;
    riftSnapshot.getContext("2d",{willReadFrequently:true}).drawImage(canvas,0,0);
    if(outbound) {
      riftBeyond=modernBeyond();
      colossusLayer=colossusNext=null;
    // Leaving the realm ends its fight: the star machine has nothing to resume.
    } else bout.reset();
    const held=zoom, angle=player.angle;
    enterArea(outbound?RomanSplit:Split,{x:player.x,y:player.y});
    zoom=held; player.angle=angle;
    if(outbound) clearOfColossus();
    updateCameraZoom();
    viewport.scale=viewport.base*viewZoomNow()/unit;
    follow();
    // Far enough to sweep past every corner of the screen.
    rift.max=4+Math.max(...[[0,0],[viewport.width,0],[viewport.width,viewport.height],[0,viewport.height]].map(([x,y])=>{
      const point=unproject(x,y);
      const origin=outbound?Boss.art.spot:Rift.keyhole;
      return Math.hypot(point.x-origin.x,point.y-origin.y);
    }));
  }
  function endRift() {
    const outbound=rift.kind==="enter";
    rift=null; riftSnapshot=null;
    if(outbound) return;
    stage.inert=false; controls.inert=false;
    riftReturn=null; riftBeyond=null;
    sayRift("The seal breaks. Split returns.");
    lastHud=""; lastDraw=-Infinity; mapStamp=-Infinity;
    canvas.focus({preventScroll:true});

  }
  // Restart drops the whole thing, mid-change or not.
  function cancelRift() {
    rift=null; riftSnapshot=null; riftBeyond=null; riftReturn=null; riftNote=null;
    if(reveal) releaseReveal();
    reveal=null; risen=false; colossusLayer=colossusNext=null;
    realmCast=Boss.art.statues(); vistaOn=true; vista=0;
    RomanSplit.block([]); Boss.art.clearGrit();
  }

  // ---------------------------------------------------------------------------
  // Anubis (devourer.js): its entrance, the camera that frames it, how it
  // is drawn and the fresh start the realm gets on every visit.
  const revealSkip=document.querySelector("#reveal-skip"), riftReplay=document.querySelector("#rift-replay");
  // It drifts: everything that draws it asks where it is now.
  const duel=Boss.moves.create(Boss.art.spot,Boss.art.facing);
  // The fight's health and its one move to Pula (encounter.js). Both areas hold it.
  const bout=Encounter.create(Boss);
  bout.follow(()=>duel.state);
  let realmEncounter=null;
  RomanSplit.encounter={
    kinds:{...bout.encounter.kinds,...Grgur.kinds,sphinx:Sphinx.kind},
    create(realm,hero,helpers) {
      const base=bout.encounter.create(), steps=new Map();
      realmEncounter={
        enemies:base.enemies,
        summon([grgur,sphinx]) {
          this.clear();
          const bishop=Grgur.create(realm,hero,helpers,grgur,grgur);
          const landing=realm.standingPoint({x:sphinx.x,y:sphinx.y+2});
          const cat=Sphinx.create(realm,hero,helpers,{x:sphinx.x,y:sphinx.y,landing},sphinx);
          Object.assign(grgur,{leave:1,grip:1,recovery:2.1});
          Object.assign(sphinx,{phase:"rise",head:1,recovery:.8});
          for(const [actor,encounter] of [[grgur,bishop],[sphinx,cat]]) {
            Object.assign(actor,{dormant:false,alert:true,introduced:true});
            steps.set(actor,encounter.stepEnemy);
            this.enemies.push(actor);
          }
        },
        clear() { steps.clear(); this.enemies.splice(1); },
        stepEnemy(enemy,dt) {
          if(enemy===bout.proxy) base.stepEnemy(enemy,dt);
          else if(!duelHeld && !bout.state.crossDue && bout.state.status==="fighting") steps.get(enemy)(enemy,dt);
        }
      };
      return realmEncounter;
    }
  };
  Pula.encounter=bout.encounter;
  const bossArea=()=>bout.state.stage==="arena" ? Pula : RomanSplit;
  const monsterHere=()=>Boolean(reveal) || risen && area===bossArea() && !journey.gone;
  const colossusActor={get x() { return duel.state.x; },get y() { return duel.state.y; }};
  // duelHeld: tests stop its attacks to look at everything else.
  let duelEnv=null, duelTiles="", duelHeld=false;
  const standOn=where=>{
    const cells=Boss.moves.footprint(where), key=bout.state.stage+cells.join();
    if(key===duelTiles) return;
    duelTiles=key;
    bossArea().block(cells);
    clearOfColossus();
  };
  const lerp=(a,b,k)=>a+(b-a)*k, unitRange=v=>Math.max(0,Math.min(1,v));
  let realmCast=Boss.art.statues();
  // reveal: the entrance under way. risen: he stands.
  let reveal=null, risen=false;
  // The view that keeps him whole while the hero is near, until the player zooms.
  let vista=0, vistaOn=true;

  function freshRealm() {
    bout.reset(); journey.reset();
    RomanSplit.block([]);
    blasts.length=0; battle.shots=[];
    reveal=null; risen=false; colossusLayer=colossusNext=null;
    duel.reset(); duelTiles="";
    realmEncounter?.clear();
    realmCast=Boss.art.statues(); vistaOn=true; vista=0;
    Boss.art.clearGrit();
    mapStamp=-Infinity; lastDraw=-Infinity;
  }
  function standColossus() {
    risen=true;
    bout.begin();
    duelTiles=""; standOn(duel.state);
    Boss.art.stepStatues(realmCast,Boss.art.beats.end);
    realmEncounter?.summon(realmCast);
  }
  // The hero never ends up inside him: step them to the nearest open ground.
  function clearOfColossus() {
    const home=bossArea();
    if(area!==home || !risen || bout.state.status==="won" || home.canTravel(player,player)) return;
    for(let r=.25;r<6;r+=.25) for(let k=0;k<24;k++) {
      const spot={x:player.x+Math.cos(k*Math.PI/12)*r,y:player.y+Math.sin(k*Math.PI/12)*r};
      if(home.canTravel(spot,spot)) { Object.assign(player,spot); return; }
    }
  }
  function startReveal() {
    risen=false;
    duel.reset(); duelTiles="";
    reveal={t:0,last:-1,hold:false,pack:motionPreference.matches?[]:Boss.art.gatherCats(),from:{x:player.x,y:player.y}};
    duel.state.pack=reveal.pack.length ? reveal.pack : undefined;
    realmCast=Boss.art.statues(); colossusLayer=colossusNext=null;
    RomanSplit.block([]); Boss.art.clearGrit();
    boarding=false; sailAfterBoard=null; walkAfterLanding=null;    path=[]; marker=null; hovered=null; aim=null; battle.target=null; battle.beam=null;
    clearDriveInput(); armTeleport(false); armThrow(false); cancelGesture();
    setMapExpanded(false); setInventoryOpen(false); setCameraLocked(true);
    vistaOn=true; vista=1; riftNote=null;
    stage.inert=true; controls.inert=true; stage.classList.add("cinematic");
    revealSkip.hidden=false; revealSkip.focus({preventScroll:true});
    lastHud=""; lastDraw=-Infinity;
    updateHud();
  }
  function releaseReveal() {
    stage.inert=false; controls.inert=false; stage.classList.remove("cinematic");
    revealSkip.hidden=true;
  }
  function endReveal() {
    if(!reveal) return;
    if(rift) {
      if(area===Split) crossRift();
      endRift();
    }
    Object.assign(player,Boss.art.mark);
    reveal=null; colossusLayer=colossusNext=null;
    standColossus();
    releaseReveal();
    sayRift("Anubis has sealed Roman Split.",1.8);
    lastHud=""; lastDraw=-Infinity; mapStamp=-Infinity;
    canvas.focus({preventScroll:true});
  }
  const facingColossus=()=>Math.atan2(-(duel.state.x-player.x),duel.state.y-player.y);
  // One-off shocks and showers of stone, each at its moment on the timeline.
  function revealBeat(name) {
    const {x,y}=Boss.art.spot;
    const stones=(where,z,n,options)=>Boss.art.scatter(where[0],where[1],z,n,options);
    const dust=(where,n,spread)=>stones(where,.1,n,{dust:true,spread,up:.5,out:2.4,size:2});
    if(name==="crack") dust([x,y],6,.45);
    if(name==="pour") dust([x,y],8,.8);
    if(name==="gather") shakeAt(x,y,9);
    if(name==="form") shakeAt(x,y,12);
    if(name==="burst") { shakeAt(x,y,22); stones([x,y],.2,90,{up:4,out:4,spread:2}); dust([x,y],80,3.4); }
    if(name==="command") shakeAt(x,y,12);
    if(name==="grip") { const s=realmCast[1]; stones([s.x+.7,s.y+1.35],.35,22,{up:.4,out:.5,spread:.25,size:.7}); }
    if(name==="landed") { const g=realmCast[0]; shakeAt(g.x,g.y,7); dust([g.x,g.y+.3],22,.7); }
  }
  const revealBeats=()=>{
    const b=Boss.art.beats;
    return {crack:b.crack,pour:b.pour,gather:b.gather,form:b.form,burst:b.burst,command:b.command,grip:b.grip+.28,landed:b.step+.43};
  };
  function stepReveal(dt) {
    const calm=motionPreference.matches, beats=Boss.art.beats;
    if(!reveal.hold) reveal.t+=dt;
    const t=reveal.t;
    player.angle=facingColossus();
    if(calm) {
      // Reduced motion: it fades in where it hangs, with nothing moving.
      Object.assign(player,Boss.art.mark);
      Boss.art.stepStatues(realmCast,beats.end);
      if(t>=Boss.art.calmEnd) endReveal();
      return;
    }
    // The wave throws the hero back into the foreground.
    const k=Rift.smooth(unitRange((t-beats.burst-.65)/.68));
    player.x=lerp(reveal.from.x,Boss.art.mark.x,k); player.y=lerp(reveal.from.y,Boss.art.mark.y,k);
    for(const [name,at] of Object.entries(revealBeats())) if(at>reveal.last && at<=t) revealBeat(name);
    // A low tremor builds as the pile grows.
    if(t>beats.pour && t<beats.burst) shakeAt(Boss.art.spot.x,Boss.art.spot.y,.5+2*(t-beats.pour)/(beats.burst-beats.pour));
    if(t>beats.form) RomanSplit.block(Boss.art.footprint);
    Boss.art.stepStatues(realmCast,t);
    reveal.last=t;
    if(t>=beats.end) endReveal();
  }
  // The beam cuts through whatever it sweeps, and a falling soul cracks what it hits.
  function strikeMasonry(spots,amount) {
    if(area===Pula) return;
    const orders=new Map(), dirty=emptyRect();
    for(const {x,y} of spots) {
      const result=Demolition.chip(area,x,y,amount);
      growCracks(dirty,result);
      for(const order of result.collapses) orders.set(order.index+":"+(order.bays ?? ""),order);
    }
    for(const order of orders.values()) {
      const r=beginCollapse({...order,source:"devourer"});
      if(r) grow(dirty,r.c0,r.r0,r.c1,r.r1);
    }
    queueRepaint(dirty);
    mapStamp=-Infinity;
  }
  function burnLine(act,angle,reach) {
    const spots=[];
    for(let r=2;r<=reach;r+=.9) spots.push({x:act.x+Math.cos(angle)*r,y:act.y+Math.sin(angle)*r});
    strikeMasonry(spots,90);
    shakeAt(act.x,act.y,9);
    const end=spots[2+Math.floor(Math.random()*(spots.length-2))];
    Boss.art.scatter(end.x,end.y,.2,5,{up:2.4,spread:.4,out:1.6,size:.9});
    Demolition.puff(area,end.x,end.y,.5,3,[150,200,190]);
  }
  function duelEvent(name,what) {
    const stones=(x,y,z,n,options)=>Boss.art.scatter(x,y,z,n,options);
    if(name==="pounce") {
      shakeAt(what.x,what.y,6);
      stones(what.x,what.y,.1,14,{dust:true,spread:.7,up:.8,out:1.8,size:1.3});
    }
    if(name==="fire") shakeAt(what.x,what.y,14);
    if(name==="meteor") {
      shakeAt(what.x,what.y,9);
      stones(what.x,what.y,.1,20,{up:3,spread:.7,out:2.4,size:1});
      stones(what.x,what.y,.1,10,{dust:true,spread:.9,up:.5,out:2,size:1.8});
      strikeMasonry([what,{x:what.x+1,y:what.y},{x:what.x-1,y:what.y},{x:what.x,y:what.y+1},{x:what.x,y:what.y-1}],70);
    }
    if(name==="vortex") sayRift("It is pulling you in. Run!",2.5);
    if(name==="dragged") { shakeAt(what.x,what.y,3); if(Math.random()<.25) stones(what.x,what.y,.1,1,{dust:true,spread:.3,up:.3,out:.4,size:1.4}); }
    if(name==="bite") { shakeAt(what.x,what.y,24); stones(what.x,what.y,3,40,{up:2,spread:1.5,out:3.4}); }
  }
  duelEnv={player,
    get area() { return bossArea(); },
    get statues() { return bout.state.stage==="realm" ? realmCast.filter(statue=>statue.hp>0) : []; },
    hurt(amount,cause) {
      const before=battle.hp;
      fight.hurtPlayer(amount,cause);
      return battle.hp<before;
    },
    burn:burnLine,event:duelEvent};
  function stepDuel(dt) {
    bout.state.present=area===bossArea();
    if(!bout.state.present || bout.state.status!=="fighting" || !risen || reveal || battle.hp<=0) return;
    // Where the hero walks to when told to attack it from too far off.
    const dx=player.x-duel.state.x, dy=player.y-duel.state.y, far=Math.hypot(dx,dy) || 1;
    bout.proxy.approach={x:duel.state.x+dx/far*4.2,y:duel.state.y+dy/far*4.2};
    bout.proxy.alert=true;
    // The moment it is brought to 30% the fight goes to Pula, held or not.
    if(bout.state.crossDue && area===RomanSplit) { journey.startCrossing(); return; }
    if(bout.state.hp<=0) { journey.startVictory(); return; }
    if(duelHeld) return;
    const from={x:player.x,y:player.y};
    duel.step(dt,duelEnv);
    bout.state.exposed=Boolean(duel.exposed);
    standOn(duel.state);
    // Dragged or thrown: a walk that would now cross a wall is dropped.
    if((player.x!==from.x || player.y!==from.y) && path.length && !area.canTravel(player,path[0])) { path=[]; marker=null; }
  }
  // The dark that comes with it, over the ground and walls but under the figures.
  function realmGloom() {
    if(!reveal && !(area===RomanSplit && risen)) return;
    const gloom=colossusPose().gloom*(reveal && motionPreference.matches ? unitRange(reveal.t/1.2) : 1);
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle=`rgba(14,8,34,${gloom})`;
    ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
    ctx.restore();
  }

  // Camera: screen tiles round his feet (right +, down +) → a place to look.
  function frameOn(box,view,hero) {
    const {width,height,base}=viewport, anchor=width<750?.61:.59;
    const fit=Math.min(width*.97/((box.right-box.left)*base),(height-56)/((box.bottom-box.top)*base));
    const zoomTo=Math.max(minimumZoom,Math.min(1,fit));
    const size=base*(hero?Math.min(view,Math.max(zoomTo,Math.min(view,.55))):zoomTo);
    let u=(box.left+box.right)/2, v=(box.top+box.bottom)/2+(anchor-.5)*height/size;
    if(hero) {
      // Whatever else it holds, the view never lets go of the hero.
      u=Math.max(hero.u-.38*width/size,Math.min(hero.u+.38*width/size,u));
      v=Math.max(hero.v-(.92-anchor)*height/size,Math.min(hero.v+(anchor-.3)*height/size,v));
    }
    return {x:duel.state.x+u*axisX+v/slope*axisY,y:duel.state.y-u*axisY+v/slope*axisX,zoom:size/base};
  }
  // Where the camera and zoom go in the realm, given the player's own zoom.
  function realmFraming(view) {
    if(!viewport || (!reveal && area!==RomanSplit) || rift?.kind==="unlock" || !(reveal || risen)) return null;
    const box=Boss.art.frame, {mark,beats}=Boss.art, spot=duel.state;
    const screen=p=>({u:(p.x-spot.x)*axisX-(p.y-spot.y)*axisY,v:((p.x-spot.x)*axisY+(p.y-spot.y)*axisX)*slope});
    const result={x:player.x,y:player.y,zoom:view};
    const k=vista;
    if(k>.001) {
      const hero=screen(reveal?mark:player), statues=realmCast.map(screen);
      // Statues he has walked away from drop out of the frame.
      const by=reveal ? statues : statues.filter(p=>Math.hypot(p.u,p.v/slope)<9);
      const near=frameOn({left:Math.min(box.left,hero.u-.8,...by.map(p=>p.u-2)),
        right:Math.max(box.right,hero.u+.8,...by.map(p=>p.u+1.7)),
        top:Math.min(box.top,hero.v-2.6),bottom:Math.max(box.bottom,hero.v+.6,...by.map(p=>p.v+.5))},view,hero);
      result.x=lerp(result.x,near.x,k); result.y=lerp(result.y,near.y,k);
      result.zoom=lerp(view,Math.min(view,near.zoom),k);
    }
    if(reveal) {
      // The whole stage for the entrance: him, both statues and the hero.
      const calm=motionPreference.matches;
      const w=calm?1:Rift.smooth(unitRange((reveal.t-.15)/.85))*
        (1-Rift.smooth(unitRange((reveal.t-beats.release)/(beats.end-beats.release))));
      const all=[screen(mark),...realmCast.map(screen)];
      const stageView=frameOn({left:Math.min(box.left,...all.map(p=>p.u-2.1)),right:Math.max(box.right,...all.map(p=>p.u+1.9)),
        top:Math.min(box.top-.6,all[1].v-7),bottom:Math.max(...all.map(p=>p.v+1.1))},view);
      result.x=lerp(result.x,stageView.x,w); result.y=lerp(result.y,stageView.y,w);
      result.zoom=lerp(result.zoom,stageView.zoom,w);
    }
    return result;
  }
  function stepVista(dt) {
    if(!reveal && area!==RomanSplit) return;
    const d=Math.hypot(player.x-duel.state.x,player.y-duel.state.y);
    const want=reveal ? 1 : risen && vistaOn ? unitRange((14-d)/4) : 0;
    vista+=(want-vista)*Math.min(1,dt*(vistaOn?2.5:12));
    Boss.art.stepGrit(dt);
  }

  // He is far bigger than any other figure, so he has his own grid, sized to
  // the pose, and his own cached picture.
  const colossusCell={x:1.55,y:2.1};
  // Its picture costs far more than a frame has to spare, so it is rasterised on
  // one frame, painted on the next, and between redraws only copied, sliding
  // with the monster. Two sets of cells, so the one on screen is never overwritten.
  let colossusLayer=null, colossusNext=null, colossusTurn=0;
  const colossusBuffers=[null,null];
  const colossusCanvas=document.createElement("canvas"), colossusSurface={};
  const colossusPose=()=>Boss.art.pose(!reveal || motionPreference.matches ? Boss.art.beats.end+1 : reveal.t);
  function renderColossus(p) {
    const calm=motionPreference.matches, {x:cx,y:cy}=colossusCell;
    const at=duel.state;
    const {mesh,glows,raised}=Boss.art.model(p,calm?0:time,{calm,
      pack:at.pack,place:{x:at.x,y:at.y,facing:at.facing},act:journey.act() ?? (risen?duel.pose():{})});
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for(const face of mesh) for(const [px,py,pz] of face.vertices) {
      const [u,v]=project(px,py,pz);
      if(u<u0) u0=u; if(u>u1) u1=u; if(v<v0) v0=v; if(v>v1) v1=v;
    }
    if(!mesh.length) return null;
    const c0=Math.floor(u0/cx)-2, r0=Math.floor(v0/cy)-2;
    const columns=Math.ceil((Math.ceil(u1/cx)+3-c0)/16)*16, rows=Math.ceil((Math.ceil(v1/cy)+3-r0)/16)*16;
    const grid={columns,rows,cellX:cx,cellY:cy};
    colossusTurn=1-colossusTurn;
    let pixels=colossusBuffers[colossusTurn];
    if(!pixels || pixels.columns!==columns || pixels.rows!==rows)
      pixels=colossusBuffers[colossusTurn]={columns,rows,...buffer(grid),edge:new Uint8Array(columns*rows)};
    const {depth,glyphs,colors,edge}=pixels;
    depth.fill(-Infinity); glyphs.fill(0); edge.fill(0);
    raster(pixels,mesh,grid,(px,py,pz)=>{ const [u,v,d]=project(px,py,pz); return [u-c0*cx,v-r0*cy,d]; });
    // An inked line where one part passes in front of another: an arm over
    // the chest, one finger over the next.
    for(let i=columns;i<columns*(rows-1);i++) {
      if(!glyphs[i]) continue;
      for(const j of [i-1,i+1,i-columns,i+columns]) if(glyphs[j] && depth[j]-depth[i]>.3) { edge[i]=1; break; }
    }
    for(let i=0;i<columns*rows;i++) {
      if(!glyphs[i]) continue;
      const col=Math.floor((c0+i%columns+.5)*cx/world.cellX), row=Math.floor((r0+Math.floor(i/columns)+.5)*cy/world.cellY);
      if(!reveal && sceneDepth(col,row)>depth[i]+.14) { glyphs[i]=0; continue; }
      if(edge[i]) { const c=colors[i]; colors[i]=(c>>1&0x7f7f7f); }
    }
    return {ox:c0*cx,oy:r0*cy,w:columns*cx,h:rows*cy,c0,r0,columns,rows,depth,glyphs,glows,raised,pose:p,now:time,
      stamp:demolitionStats.repaints,grid,pixels,anchor:project(at.x,at.y,0)};
  }
  function paintColossus(job) {
    const {w,h,grid,pixels}=job, k=viewport.dpr*viewport.scale;
    const width=Math.ceil(w*k), height=Math.ceil(h*k);
    if(colossusCanvas.width!==width || colossusCanvas.height!==height) {
      colossusCanvas.width=width; colossusCanvas.height=height;
    }
    const g=colossusCanvas.getContext("2d",{willReadFrequently:true});
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,width,height);
    g.setTransform(k,0,0,k,0,0);
    paintFigure(g,grid,pixels,0,0,undefined,true,true,colossusSurface);
    return {...job,k,baseX:job.ox,baseY:job.oy};
  }
  function drawColossus(now) {
    const calm=motionPreference.matches, live=reveal && !calm;
    const L=colossusLayer;
    // It writhes all the time, and is redrawn most often while it attacks or drifts.
    const busy=live || journey.holding() || journey.falling || risen && (duel.state.act || duel.state.pace>0);
    if(colossusNext) { colossusLayer=paintColossus(colossusNext); colossusNext=null; }
    else if(!L || L.stamp!==demolitionStats.repaints || L.k!==viewport.dpr*viewport.scale ||
      time-L.now>=(busy?1/20:1/14) || time<L.now) {
      colossusNext=renderColossus(colossusPose());
      // With nothing to show yet, there is no waiting.
      if(!L && colossusNext) { colossusLayer=paintColossus(colossusNext); colossusNext=null; }
    }
    const layer=colossusLayer;
    // Falling into the Arena from the crossing, or sinking as it dies.
    const lift=journey.lift(), fall=journey.falling;
    if(!layer || lift===null) return;
    ctx.save();
    if(reveal && calm) ctx.globalAlpha=unitRange(reveal.t/1.2);
    if(lift) ctx.translate(0,-lift*rise*unit);
    if(fall) {
      // It shudders and goes down into the sand, fading.
      const foot=project(duel.state.x,duel.state.y,0)[1];
      ctx.beginPath(); ctx.rect(layer.ox-unit*4,layer.oy-unit*4,layer.w+unit*8,foot-layer.oy+unit*5); ctx.clip();
      ctx.globalAlpha=1-Rift.smooth(unitRange((fall-.45)/.55));
      ctx.translate(calm?0:Math.sin(time*47)*unit*.12*fall,calm?0:fall*fall*unit*6);
    }
    // Carried along since it was drawn, and set on a whole pixel.
    const here=project(duel.state.x,duel.state.y,0), k=layer.k;
    const slideX=here[0]-layer.anchor[0], slideY=here[1]-layer.anchor[1];
    layer.ox=layer.baseX+slideX; layer.oy=layer.baseY+slideY;
    copyKept(colossusCanvas,layer.ox,layer.oy,k);
    // The storm in the eyes, heart and joints, where nothing stands in front of it.
    ctx.globalCompositeOperation="lighter";
    const strength0=ctx.globalAlpha;
    const sprite=Lamps.sprite(Boss.art.glowColor), p=layer.pose;
    const pulse=now ? .85+.15*Math.sin(now*2.1) : 1;
    for(const {at,size,strength,eye} of layer.glows) {
      const lit=eye ? strength : strength*p.eyes*pulse;
      if(lit<=.02) continue;
      let [u,v,d]=project(...at);
      u+=slideX; v+=slideY;
      const col=Math.floor((u-layer.ox)/colossusCell.x), row=Math.floor((v-layer.oy)/colossusCell.y);
      const i=row*layer.columns+col;
      if(!layer.glyphs[i] || layer.depth[i]>d+.45) continue;
      const r=unit*size;
      ctx.globalAlpha=Math.min(1,lit*(eye?.85:.5))*strength0;
      ctx.drawImage(sprite,u-r/2,v-r/2,r,r);
    }
    ctx.restore();
  }
  // Walked round behind him, the hero shows through as an outline.
  function heroBehindColossus() {
    const L=colossusLayer, painted=paintedActors.find(a=>a.actor===player);
    if(!L || !painted) return;
    const {ox,oy,grid,glyphs}=painted, path=new Path2D();
    let any=false;
    for(let i=0;i<glyphs.length;i++) {
      if(!glyphs[i]) continue;
      const x=i%grid.columns, y=Math.floor(i/grid.columns);
      if(glyphs[i-1] && glyphs[i+1] && glyphs[i-grid.columns] && glyphs[i+grid.columns]) continue;
      const u=ox+(x+.5)*grid.cellX, v=oy+(y+.5)*grid.cellY;
      const col=Math.floor((u-L.ox)/colossusCell.x), row=Math.floor((v-L.oy)/colossusCell.y);
      if(col<0 || col>=L.columns || row<0 || row>=L.rows || !L.glyphs[row*L.columns+col]) continue;
      path.rect(ox+x*grid.cellX,oy+y*grid.cellY,grid.cellX,grid.cellY); any=true;
    }
    if(!any) return;
    ctx.save();
    ctx.globalCompositeOperation="difference";
    ctx.fillStyle="#fff";
    ctx.fill(path);
    ctx.restore();
  }
  // Testing only: put the realm back and play the entrance again.
  function replayReveal() {
    if(!debugTools || rift || reveal || finished || battle.hp<=0) return;
    const byKeyhole={x:43.4,y:33.2};
    if(area===RomanSplit) {
      enterSplit();
      startRift(Rift.enter(motionPreference.matches));
    } else if(area===Split) {
      if(!onFoot()) { sayRift("Step ashore or out of the car first."); return; }
      Object.assign(player,byKeyhole);
      battle.items.palaceKey=Math.max(1,battle.items.palaceKey||0);
      setCameraLocked(true);
      startRift(Rift.enter(motionPreference.matches));
    }
  }
  // ---------------------------------------------------------------------------
  // The fight's move to Pula, the city and the way home (pula-stage.js).
  const crankAction=document.querySelector("#crank-action"), bossWeaken=document.querySelector("#boss-weaken"),
    pulaVisit=document.querySelector("#pula-visit"), bossBar=document.querySelector("#boss-bar"),
    bossBarName=document.querySelector("#boss-bar-name"), bossBarNote=document.querySelector("#boss-bar-note"),
    bossBarTrack=document.querySelector("#boss-bar-track"), bossBarFill=document.querySelector("#boss-bar-fill"),
    bossBarGhost=document.querySelector("#boss-bar-ghost"), bossBarMark=document.querySelector("#boss-bar-mark");
  const scenery=Scenery.create({project,raster,buffer,world,stampW:6,stampH:8,copyStamp:(...a)=>copyStamp(...a),ensureBaked,
    stamp:(glyph,ink)=>glyphStamp(glyph,ink,"terrain"),
    staticDepth:(col,row)=>still.depthAt(col,row),
    // Things that move are lit without the baked shadows.
    lit(draw) { const saved=sampleSunShadow; sampleSunShadow=null; draw(); sampleSunShadow=saved; }});
  let inCinema=false, realmSpot=null;
  function cinematic(on) {
    if(on===inCinema) return;
    inCinema=on;
    stage.inert=on; controls.inert=on; stage.classList.toggle("cinematic",on);
    revealSkip.hidden=!on;
    if(on) revealSkip.focus({preventScroll:true}); else canvas.focus({preventScroll:true});
    lastHud=""; lastDraw=-Infinity;
    updateHud();
  }
  function cancelOrders() {
    boarding=false; sailAfterBoard=null; walkAfterLanding=null;    path=[]; marker=null; hovered=null; aim=null; battle.target=null; battle.beam=null; chaseTimer=0;
    clearDriveInput(); armTeleport(false); armThrow(false); cancelGesture();
    setMapExpanded(false); setInventoryOpen(false); setCameraLocked(true);
    riftNote=null;
  }
  // Build the far side of the crossing a little at a time, while it is unseen.
  function preparePula() {
    // On return the current view is reconstructed from the saved scene.
    return scenery.warm(Pula,10);
  }
  function enterRealm() {
    enterArea(RomanSplit,realmSpot ?? Boss.art.mark);
    duelTiles=""; standOn(duel.state);
  }
  function enterSplit() {
    const back=riftReturn ?? {x:43.4,y:33.2,angle:0};
    riftReturn=null; riftBeyond=null;
    enterArea(Split,{x:back.x,y:back.y});
    player.angle=back.angle;
  }
  const journey=PulaStage.create({player,battle,bout,duel,view:{axisX,axisY,slope},
    calm:()=>motionPreference.matches,area:()=>area,viewport:()=>viewport,
    enterPula:where=>enterArea(Pula,where),enterRealm,enterSplit,openWay,
    say:sayRift,shake:shakeAt,cinematic,cancelOrders,prepare:preparePula,
    standBoss() { duelTiles=""; standOn(duel.state); },
    clearBoss() { bossArea().block([]); duelTiles="gone"; colossusLayer=colossusNext=null; }});
  Object.assign(journey,{
    // How the monster is drawn while the story, not the fight, has hold of it.
    act() {
      if(journey.crossing) return journey.crossing.act();
      const k=journey.falling;
      return k ? {lean:-.75*Math.min(1,k*2),maw:1,spread:1-k,raise:Math.max(0,.6-k),pace:0} : null;
    },
    lift:()=>journey.crossing ? journey.crossing.lift() : 0
  });
  function visitPula(x=PulaPlan.machine.x,y=PulaPlan.machine.y-4) {
    if(finished || rift || reveal || journey.holding()) return false;
    if(area===RomanSplit) realmSpot={x:player.x,y:player.y};
    else if(area===Split) {
      if(!onFoot()) return false;
      riftReturn ??= {x:player.x,y:player.y,angle:player.angle};
    }
    cancelOrders();
    journey.visit({x,y});
    return true;
  }
  pulaVisit.addEventListener("click",()=>{ if(visitPula()) canvas.focus({preventScroll:true}); });
  bossWeaken.addEventListener("click",()=>{
    const goal=Math.round(bout.state.max*(Boss.crossAt+.01));
    if(bout.state.status==="fighting" && !bout.state.crossed) bout.state.hp=Math.min(bout.state.hp,goal);
    lastHud=""; updateHud(); canvas.focus({preventScroll:true});
  });
  crankAction.addEventListener("click",()=>{ if(journey.turnCrank()) canvas.focus({preventScroll:true}); });
  const shown=(element,on)=>{ if(element.hidden===on) element.hidden=!on; };
  let barText="";
  function updatePulaHud() {
    const free=!finished && !expandedMap && !rift && !reveal && !journey.holding();
    shown(crankAction,!finished && !expandedMap && journey.nearCrank());
    shown(bossWeaken,debugTools && free && area===RomanSplit && risen && bout.state.status==="fighting" && !bout.state.crossed);
    shown(pulaVisit,debugTools && free && (area===RomanSplit || area===Split && onFoot()) && journey.state.mode==="idle");
    stage.classList.toggle("arena",journey.state.mode==="fight" || journey.state.mode==="victory");
    const bar=!finished && !expandedMap && !reveal && bout.state.status==="fighting" && risen && area===bossArea();
    shown(bossBar,bar);
    stage.classList.toggle("with-boss",bar);
    if(!bar) return;
    const share=bout.state.hp/bout.state.max, exposed=bout.state.exposed;
    const move=Boss.moves.names?.[duel.state.act?.type] || "";
    const text=[bout.state.hp,exposed,bout.state.crossed,move].join();
    if(text===barText) return;
    barText=text;
    bossBarName.textContent=Boss.name;
    bossBarNote.textContent=exposed?"Open! Strike now":move;
    bossBar.classList.toggle("exposed",exposed);
    bossBarFill.style.width=bossBarGhost.style.width=(share*100).toFixed(1)+"%";
    bossBarTrack.setAttribute("aria-valuenow",String(Math.ceil(share*100)));
    bossBarMark.style.left=(Boss.crossAt*100)+"%";
    bossBarMark.hidden=bout.state.crossed;
  }

  // ---- what is drawn for Pula ---------------------------------------------------
  const machineActor={x:PulaPlan.machine.x,y:PulaPlan.machine.y};
  // Pictures made of the small cells the monster uses: it, the machine's rings.
  const slots=new Map();
  function figure(name,mesh,occlude=false,outline=true) {
    if(!slots.has(name)) slots.set(name,{canvas:document.createElement("canvas"),surface:{},buffer:null});
    const slot=slots.get(name), {x:cx,y:cy}=colossusCell;
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for(const face of mesh) for(const [px,py,pz] of face.vertices) {
      const [u,v]=project(px,py,pz);
      if(u<u0) u0=u; if(u>u1) u1=u; if(v<v0) v0=v; if(v>v1) v1=v;
    }
    if(!mesh.length) return null;
    const c0=Math.floor(u0/cx)-2, r0=Math.floor(v0/cy)-2;
    const columns=Math.ceil((Math.ceil(u1/cx)+3-c0)/16)*16, rows=Math.ceil((Math.ceil(v1/cy)+3-r0)/16)*16;
    const grid={columns,rows,cellX:cx,cellY:cy};
    if(!slot.buffer || slot.buffer.columns!==columns || slot.buffer.rows!==rows) slot.buffer={columns,rows,...buffer(grid)};
    const pixels=slot.buffer, {depth,glyphs}=pixels;
    depth.fill(-Infinity); glyphs.fill(0);
    const saved=sampleSunShadow;
    sampleSunShadow=null;
    raster(pixels,mesh,grid,(px,py,pz)=>{ const [u,v,d]=project(px,py,pz); return [u-c0*cx,v-r0*cy,d]; });
    sampleSunShadow=saved;
    if(occlude) for(let i=0;i<columns*rows;i++) {
      if(!glyphs[i]) continue;
      const col=Math.floor((c0+i%columns+.5)*cx/world.cellX), row=Math.floor((r0+Math.floor(i/columns)+.5)*cy/world.cellY);
      if(sceneDepth(col,row)>depth[i]+.14) glyphs[i]=0;
    }
    const w=columns*cx, h=rows*cy, canvas_=slot.canvas;
    if(canvas_.width!==Math.ceil(w*2) || canvas_.height!==Math.ceil(h*2)) { canvas_.width=Math.ceil(w*2); canvas_.height=Math.ceil(h*2); }
    const g=canvas_.getContext("2d",{willReadFrequently:true});
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,canvas_.width,canvas_.height);
    g.setTransform(canvas_.width/w,0,0,canvas_.height/h,0,0);
    paintFigure(g,grid,pixels,0,0,undefined,true,outline,slot.surface);
    return {canvas:canvas_,ox:c0*cx,oy:r0*cy,w,h};
  }
  let machineLayers=null;
  function drawMachine() {
    const calm=motionPreference.matches, clock=calm?0:time;
    // The rings are redrawn often only while they spin fast.
    const busy=StarMachine.running;
    if(!machineLayers || Math.abs(time-machineLayers.at)>=(busy?1/40:1/15)) {
      const {back,front}=StarMachine.model(clock);
      machineLayers={at:time,back:figure("rings-back",back,true),front:figure("rings-front",front,true)};
    }
    const {back,front}=machineLayers, [x,y,z]=StarMachine.centre;
    if(back) ctx.drawImage(back.canvas,back.ox,back.oy,back.w,back.h);
    const [u,v]=project(x,y,z);
    StarMachine.glass(ctx,u,v,StarMachine.sphere*unit,clock,StarMachine.clarity());
    if(front) ctx.drawImage(front.canvas,front.ox,front.oy,front.w,front.h);
  }
  // The star machine's way home: the view of Pula as it was, pushed aside by the
  // real city seen through the swelling glass.
  let way=null, hurry=false;
  function openWay() {
    const [x,y,z]=StarMachine.centre;
    follow();
    paint(true);
    const picture=document.createElement("canvas");
    picture.width=canvas.width; picture.height=canvas.height;
    const g=picture.getContext("2d",{willReadFrequently:true});
    g.drawImage(canvas,0,0);
    // The evening tint lies over the canvas, so it is painted into the copy.
    if(!dusk.hidden) tintDusk(g,picture.width,picture.height);
    way={picture,at:screenPoint(x,y,z),radius:StarMachine.sphere*unit*viewport.scale};
    // What is about to be seen is drawn at once, not filled in while it is watched.
    hurry=true;
  }
  function paintTravel() {
    const {dpr,width,height}=viewport;
    if(!way || way.picture.width!==canvas.width || way.picture.height!==canvas.height) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    StarMachine.screen(ctx,width,height,{t:journey.state.t,calm:journey.travel.calm,
      at:way.at,radius:way.radius,before:way.picture});
  }
  // The hero and the monster as small pictures, for the crossing.
  let crossingCast=null;
  function paintCrossing() {
    const {dpr,width,height}=viewport, crossing=journey.crossing;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!crossingCast || crossingCast.of!==crossing) {
      const self={...player,x:0,y:0,angle:-.6};
      crossingCast={of:crossing,figures:{hero:figure("crossing-hero",World.avatar(self,0,false,{cast:0})),
        boss:figure("crossing-boss",Boss.art.model(Boss.art.pose(99),0,{calm:true,pack:duel.state.pack,place:{x:0,y:0,facing:-.4},act:{maw:1,spread:.8}}).mesh)}};
    }
    // Where the monster stands on screen (or where it will land).
    const at=screenPoint(duel.state.x,duel.state.y,4);
    const focus=[Math.max(0,Math.min(width,at[0])),Math.max(0,Math.min(height,at[1]))];
    crossing.screen(ctx,width,height,{focus,figures:crossingCast.figures,density:dpr});
  }
  function clipToSand() {
    ctx.beginPath();
    for(let i=0;i<64;i++) {
      const p=PulaPlan.arena.ring(i*Math.PI/32,0), [u,v]=project(p.x,p.y,.06);
      if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v);
    }
    ctx.clip();
  }
  // On the sand: its shadow.
  function paintSand() {
    if(!monsterHere() || journey.falling>.8 || journey.lift()===null) return;
    const [u,v]=project(duel.state.x,duel.state.y,.08), high=journey.lift();
    const r=unit*3.4*(1-high/30);
    ctx.save();
    ctx.translate(u,v); ctx.scale(1,.55);
    const fade=ctx.createRadialGradient(0,0,r*.1,0,0,r);
    fade.addColorStop(0,"rgba(12,6,20,.7)"); fade.addColorStop(.6,"rgba(30,30,52,.45)");
    fade.addColorStop(.82,"rgba(80,255,205,.2)"); fade.addColorStop(1,"rgba(80,255,205,0)");
    ctx.fillStyle=fade; ctx.fillRect(-r,-r,r*2,r*2);
    ctx.restore();
  }
  // Glow round the fires, and dust, souls and petals.
  function paintPulaAir() {
    const calm=motionPreference.matches, sprite=Lamps.sprite([255,150,60]);
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    let lit=0;
    const arena=Pula.flames.filter(f=>f.arena).length;
    for(let i=0;i<Pula.flames.length;i++) {
      const f=Pula.flames[i];
      if(f.arena && lit++>=Math.round(Pula.mood.ignite*arena)) continue;
      if(!onScreenAt(f.x,f.y,3)) continue;
      const [u,v,d]=project(f.x,f.y,f.z+.3);
      const col=Math.floor(u/world.cellX), row=Math.floor(v/world.cellY);
      if(sceneDepth(col,row)>d+.8) continue;
      const r=unit*(3.1+(calm?0:.25*Math.sin(time*9+i*2.7)));
      ctx.globalAlpha=.34;
      ctx.drawImage(sprite,u-r/2,v-r/2,r,r);
    }
    ctx.globalAlpha=1;
    const soul=Lamps.sprite(Boss.art.glowColor);
    for(const q of journey.souls) {
      const [u,v]=project(q.x,q.y,q.z), k=q.age/q.life, r=unit*q.size*5;
      ctx.globalAlpha=Math.min(1,(1-k)*1.5)*.7;
      ctx.drawImage(soul,u-r/2,v-r/2,r,r);
      const [tu,tv]=project(q.x-q.vx*.14,q.y-q.vy*.14,q.z-q.vz*.14);
      ctx.strokeStyle="#d6fff0"; ctx.lineWidth=unit*q.size*.45; ctx.lineCap="round";
      ctx.beginPath(); ctx.moveTo(tu,tv); ctx.lineTo(u,v); ctx.stroke();
    }
    ctx.globalCompositeOperation="source-over";
    ctx.globalAlpha=1;
    for(const q of journey.dust) {
      const [u,v]=project(q.x,q.y,q.z), k=q.age/q.life, n=Math.max(1,Math.round(q.size*(1+k*3)));
      ctx.fillStyle=`rgba(224,196,150,${.6*(1-k)*(1-k)})`;
      ctx.fillRect(Math.floor(u/world.cellX)*world.cellX,Math.floor(v/world.cellY)*world.cellY,world.cellX*n,world.cellY*n*.75);
    }
    const tones=["#f3566a","#ffd56a","#fff2e0","#e8489a"];
    for(const q of journey.petals) {
      const [u,v]=project(q.x,q.y,q.z), k=q.age/q.life;
      ctx.globalAlpha=Math.min(1,(1-k)*4);
      ctx.fillStyle=tones[q.tone];
      const w=unit*.2*(.5+Math.abs(Math.sin(q.age*5+q.spin))), h=unit*.16;
      ctx.fillRect(u-w/2,v-h/2,w,h);
    }
    ctx.restore();
  }
  // The same two washes painted onto a copy of the view.
  function tintDusk(g,width,height) {
    const sky=g.createLinearGradient(0,0,0,height);
    sky.addColorStop(0,"rgba(70,44,120,.2)"); sky.addColorStop(.45,"rgba(255,150,90,.05)"); sky.addColorStop(1,"rgba(255,170,80,.08)");
    g.fillStyle=sky; g.fillRect(0,0,width,height);
    const edge=g.createRadialGradient(width/2,height*.55,Math.min(width,height)*.35,width/2,height*.55,Math.hypot(width,height)*.62);
    edge.addColorStop(0,"rgba(16,8,30,0)"); edge.addColorStop(1,"rgba(16,8,30,.46)");
    g.fillStyle=edge; g.fillRect(0,0,width,height);
  }
  // Evening light over the city, laid over the canvas by the browser itself.
  const dusk=document.querySelector("#dusk");
  let duskSize="";
  function showDusk(on) {
    dusk.hidden=!on;
    if(!on) return;
    const {width,height}=viewport, size=`${width}x${height}`;
    if(size===duskSize) return;
    duskSize=size;
    const inner=Math.min(width,height)*.35, outer=Math.hypot(width,height)*.62;
    dusk.style.background=`radial-gradient(circle ${outer}px at 50% 55%,rgba(16,8,30,0) ${inner}px,rgba(16,8,30,.46) 100%),`+
      "linear-gradient(rgba(70,44,120,.2),rgba(255,150,90,.05) 45%,rgba(255,170,80,.08))";
  }

  // The hero's blows wear the palace masonry down, a chip at a time.
  battle.onSlam=spot=>shakeAt(spot.x,spot.y,6);
  // The beam wears down all it crosses, a beat at a time: buildings crack and
  // then fall, vehicles are wrecked. The Arena stands while the fight is on.
  battle.onBeam=spots=>{
    if(area===Pula && Pula.mood.locked) return;
    const seen=new Set(), dirty=emptyRect();
    let dust=0;
    for(const spot of spots) {
      const result=Demolition.chip(area,spot.x,spot.y,28,seen);
      if(!result.hit) continue;
      const cracked=growCracks(emptyRect(),result);
      grow(dirty,cracked.c0,cracked.r0,cracked.c1,cracked.r1);
      for(const order of result.collapses) {
        const r=beginCollapse({...order,source:"player"});
        if(r) grow(dirty,r.c0,r.r0,r.c1,r.r1);
      }
      if(dust<6) { dust++; Demolition.puff(area,spot.x,spot.y,.9,4,[206,184,144]); }
    }
    queueRepaint(dirty);
    if(area!==Split) return;
    for(const vehicle of roadObstacles()) {
      const spot=spots.find(at=>Traffic.bodyDistanceSquared(vehicle,at)<.2);
      if(!spot) continue;
      const side=(spot.x-vehicle.x)*Math.sin(vehicle.angle)-(spot.y-vehicle.y)*Math.cos(vehicle.angle)<0 ? -1 : 1;
      if(Traffic.damage(vehicle,14,side)) { wreckVehicle(vehicle); mapStamp=-Infinity; }
    }
  };
  battle.onWall=spot=>{
    if(area!==RomanSplit && !(area===Pula && !Pula.mood.locked)) return;
    const result=Demolition.chip(area,spot.x,spot.y,20);
    const dirty=growCracks(emptyRect(),result);
    for(const order of result.collapses) {
      const r=beginCollapse({...order,source:"player"});
      if(r) grow(dirty,r.c0,r.r0,r.c1,r.r1);
    }
    queueRepaint(dirty);
    Demolition.puff(area,spot.x,spot.y,.7,4,[206,184,144]);
  };
  revealSkip.addEventListener("click",()=>{ if(reveal) endReveal(); else journey.skip(); });
  riftReplay.addEventListener("click",replayReveal);
  function stepRift(dt) {
    if(reveal && rift.phase==="gather" && !rift.calm) {
      stepReveal(dt);
      if(!rift || reveal.t<Boss.art.beats.burst) return;
      rift.t=Rift.duration(rift);
    }
    // The flash subsides and the eyes ignite while the wave crosses the square.
    if(reveal && rift.phase==="race" && !rift.calm && !reveal.hold) {
      stepReveal(dt);
      if(!rift) return;
    }
    // A resized screen no longer lines up with the saved picture.
    const resized=riftSnapshot && (riftSnapshot.width!==canvas.width || riftSnapshot.height!==canvas.height);
    const done=Rift.step(rift,resized?99:dt);
    if(done==="gather" || done==="glide") crossRift();
    if(rift.phase==="done") endRift();
  }
  // Drawn over the finished frame while a change is under way.
  function paintRift(animationTime) {
    const {dpr,scale,dx,dy}=viewport;
    const k=Rift.progress(rift), r=Rift.radius(rift);
    const origin=rift.kind==="enter" ? Boss.art.spot : Rift.keyhole;
    const ringProject=(x,y,z)=>project(x+origin.x-Rift.keyhole.x,y+origin.y-Rift.keyhole.y,z);
    const tools={project,unit,origin,paved:(x,y)=>area.walkable(x,y),onScreen:(x,y)=>onScreenAt(x,y,2)};
    const city=()=>ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*dx,dpr*dy);
    city();
    if(rift.phase==="glide") return;
    const outward=rift.phase==="race";
    if(riftSnapshot) {
      ctx.save();
      if(!rift.calm) {
        // The old view keeps to the outside of a growing ring, and to the
        // outside of a closing one it is the city that is showing through.
        const clip=new Path2D();
        if(outward) clip.rect(-dx/scale,-dy/scale,viewport.width/scale,viewport.height/scale);
        Rift.ringPath(clip,ringProject,r);
        ctx.clip(clip,"evenodd");
      } else ctx.globalAlpha=1-k;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(riftSnapshot,0,0);
      ctx.restore();
    }
    city();
    if(!rift.calm) {
      // Light runs through the joints just behind the ring.
      if(outward) Rift.joints(ctx,tools,r-2.8,r,1-k*k*.6);
      else Rift.joints(ctx,tools,r,r+2.8,.4+.6*(1-k));
      Rift.ring(ctx,ringProject,r,animationTime,outward?1-Math.max(0,k-.8)*4:1);
    }
    Rift.flare(ctx,ringProject,unit,outward?1-k*2:Math.max(0,k*2-1));
    ctx.setTransform(dpr,0,0,dpr,0,0);
    Rift.frame(ctx,viewport.width,viewport.height,animationTime,rift.calm,outward?k:1-k);
  }
  function realmFlames(t) {
    const calm=motionPreference.matches;
    RomanSplit.braziers.forEach((b,i)=>{
      if(!onScreen(b)) return;
      for(let n=0;n<6;n++) {
        const k=calm?n/6:(t*1.3+n*.21+i*.37)%1;
        sign(b.x+Math.sin(n*2.4+t*3+i)*.17*(1-k),b.y+.02,1.22+k*.75,k<.45?"*":k<.75?"+":".",
          k<.3?0xfff0a0:k<.65?0xffa83c:0xd8542c);
      }
    });
  }
  riftAction.addEventListener("click",()=>{ if(useKeyhole() && !rift) canvas.focus({preventScroll:true}); });
  riftExit.addEventListener("click",unlockRealm);

  // Standing at a boarding point, whether or not anything flies from it.
  function atGate() {
    if(area!==Split && area!==Zagreb) return false;
    if(finished || flight || expandedMap || ship.afloat || car.occupied || AirResponse.piloted || battle.beam) return false;
    const gate=area===Split?Aviation.departures:Zagreb.start;
    return Math.hypot(player.x-gate.x,player.y-gate.y)<=2.1 && area.canTravel(player,gate);
  }
  // Split's departures are shut while the airport is a building site. The way
  // home from Zagreb always works.
  const gateShut=()=>area===Split && !Kastela.flights.open;
  const canFly=()=>atGate() && !gateShut();
  const sayShut=()=>{ sayRift(Kastela.flights.soon,5); updateHud(); };

  function beginFlight() {
    if(atGate() && gateShut()) { sayShut(); return; }
    if(!canFly()) return;
    flight=Aviation.trip(area===Split,motionPreference.matches);
    canvas.inert=true;
    mapPanel.hidden=true;
    cancelGesture();
    setCameraLocked(true);
    Object.assign(jet,Aviation.departureJet,{pitch:0});
    path=[];
    marker=null;
    hovered=null;
    boarding=false;
    flightAction.hidden=true;
    updateHud();
  }

  function finishFlight() {
    flight=null;
    Object.assign(jet,Aviation.departureJet,{pitch:0});
    canvas.inert=false;
    mapPanel.hidden=false;
    lastHud="";
  }

  function stepFlight(dt) {
    flight.elapsed+=dt;
    if(!flight.swapped && flight.elapsed>=flight.handoff) {
      flight.swapped=true;
      const next=flight.outbound?Zagreb:Split;
      enterArea(next,flight.outbound?Zagreb.start:Aviation.departures);
    }
    if(flight.animate && !flight.swapped) Object.assign(jet,Aviation.pose(flight.elapsed));
    if(flight.elapsed>=flight.duration) {
      finishFlight();
      canvas.focus({preventScroll:true});
    }
  }

  // A quick second tap on a phone must never zoom the page (iOS Safari ignores
  // user-scalable and, on some versions, touch-action), nor pinch it.
  {
    let lastTap=0;
    document.addEventListener("touchend",event=>{
      const now=performance.now();
      if(now-lastTap<350 && !event.target.closest("input,textarea,select,label,button")) event.preventDefault();
      lastTap=now;
    },{passive:false});
    for(const name of ["gesturestart","gesturechange","gestureend"]) document.addEventListener(name,event=>event.preventDefault());
    document.addEventListener("dblclick",event=>{ if(!event.target.closest("input,textarea")) event.preventDefault(); });
  }
  flightAction.addEventListener("click",beginFlight);
  heliAction.addEventListener("click",useHelicopter);
  departureSign.addEventListener("click",()=>{
    if(area!==Split || flight || finished || !moveTo(Aviation.departures)) return;
    if(gateShut()) sayShut();
    setCameraLocked(true);
    canvas.focus({preventScroll:true});
  });
  garageEntrance.addEventListener("click",()=>{
    if(garageEntrance.hidden || car.occupied && car.tank) return;
    const point=siteTarget(CityPlan.garage);
    if(car.occupied) {
      if(!drive.driveTo(point,true,parkedObstacles())) return;
      marker={...car.route.at(-1) || point,time};
    } else if(!moveTo(point)) return;
    setCameraLocked(true);
    canvas.focus({preventScroll:true});
  });

  function endRun() {
    finished=true;
    clearDriveInput();
    path=[];
    battle.target=null;
    setMapExpanded(false);
    stage.inert=true; controls.inert=true;
    const cause=ship.attack?"octopus":battle.fatalHit;
    if(car.occupied && car.wrecked) car.occupied=false;
    if(ship.afloat && (ship.attack || ship.sink)) {
      voyage.abandon();
      ship=voyage.active;
      checkpoint=ashore;
    }
    complete.dataset.cause=cause || "street";
    // However you died, the card says the same thing: Dead.
    complete.hidden=false;
    completeNews.hidden=!NewsDesk.issues.length;
    replay.focus();
    queueProgress();
  }

  function respawn() {
    if(!finished) return;
    const aboard=area===Split && ship.afloat;
    if(aboard) Object.assign(ship,{course:[],moving:false,direct:false,speed:0});
    if(car.occupied) Object.assign(car,{occupied:false,route:[],speed:0,bump:null});
    if(AirResponse.piloted && !AirResponse.leave(stepDown)) AirResponse.destroy();
    if(works.operating) leaveCrane();
    if(salvage.phase!=="deck") {
      Object.assign(salvage,{phase:"deck",age:0,site:null,dive:null});
      salvageUI.reset();
    }
    if(hole.dead) { hole.dead=false; hole.absorbed=false; }
    heliCrashView=null;
    vehicleDeathAt=Infinity;
    vehicleHitUntil=time+1.5;
    if(flight) finishFlight();
    cancelOrders();
    const inArena=area===Pula && journey.state.mode==="fight";
    const savedArea=ashore && saveAreas[ashore.area];
    const validShore=savedArea && (!inArena || savedArea===Pula) && walkable(savedArea,ashore.point);
    const destination=aboard?Split:validShore?savedArea:area;
    const start=inArena?PulaPlan.arena.heroStart:destination.start;
    const point=aboard?pointOf(ship):validShore?ashore.point:pointOf(start);
    const previousZoom=zoom;
    Object.assign(battle,{hp:100,fatalHit:null,hurt:0,quiet:0,blink:1.5,intro:null});
    finished=false;
    complete.hidden=true;
    stage.inert=false;
    controls.inert=false;
    enterArea(destination,point);
    zoom=previousZoom;
    updateCameraZoom();
    recordCheckpoint();
    queueProgress();
  }

  function useAbility(id) {
    if (hole.dead || AirResponse.piloted) return;
    if (id==="tnt") { throwCharge(); return; }
    if (finished || expandedMap || ship.afloat || car.occupied) return;
    // The attack swings at the mouse even over a wall, where nobody could walk.
    const destination=id==="beam" ? aimMouse && beamSpot(aimMouse.x,aimMouse.y) :
      id==="bolt" && aimMouse ? groundHit(aimMouse.x,aimMouse.y) : aim;
    if (!fight.cast(id,destination)) return;
    if (id==="beam") {
      path=[]; marker=null; armThrow(false); armTeleport(false);
    } else if (id==="teleport") {
      path=[]; marker=null; clearDriveInput();
    }
    updateHud();
  }

  function pursue(dt) {
    const target=battle.target;
    if (target?.dormant) battle.target=null;
    if (!battle.target?.hp || battle.beam) return;
    // A woken foe is chased to where it stands now, close enough to strike.
    if (fight.canBolt(target)) {
      path=[];
      if (battle.cooldown.bolt===0) fight.cast("bolt",target);
      return;
    }
    chaseTimer-=dt;
    if (chaseTimer<=0) {
      chaseTimer=.55;
      if (!moveTo({x:target.x,y:target.y},true) && !(target.approach && moveTo(target.approach,true))) battle.target=null;
    }
  }

  let lastPaintAt=null;
  function tick(stamp) {
    const frameStarted=performance.now();
    if(stamp>=nextVehicleCheck) {
      nextVehicleCheck=stamp+1000;
      replaceWreckedVehicles(Date.now());
    }
    // Keep the key cinematic on time even when a busy frame exceeds 50 ms.
    const dt = lastTime ? Math.min(reveal ? .2 : orbitalSequence ? .12 : .05, (stamp - lastTime) / 1000) : 0;
    lastTime = stamp;
    if (wardrobe.open || garage.open || dealership.open || introEnemy || newsDesk.open || salvageUI.modal || marketUI.modal || orbitalUI.modal) { requestAnimationFrame(tick); return; }
    if(orbitalSequence) {
      stepOrbitalSequence(stamp,dt);
      requestAnimationFrame(tick);
      return;
    }
    if(simHeld) {
      if(viewport && stamp-lastDraw>=frameInterval) { viewport.scale=viewport.base*viewZoomNow()/unit; follow(); paint(); lastDraw=stamp; }
      requestAnimationFrame(tick); return;
    }
    time += dt;
    if(time>=checkpointDue) {
      checkpointDue=time+2;
      recordCheckpoint();
    }
    if (marker && time - marker.time > (marker.blocked ? .45 : 2.4)) marker = null;
    const diving=salvage.phase!=="deck";
    if(diving) {
      const phase=salvage.phase;
      if(inventoryPanel.hidden) Salvage.stepDive(salvage,dt,salvageUI.input(),motionPreference.matches);
      Salvage.rig(salvage,voyage.great,time,motionPreference.matches);
      if(Salvage.underwater(salvage.phase) && !Salvage.underwater(phase)) setInventoryOpen(false);
      if(salvage.phase==="deck") {
        setInventoryOpen(false); canvas.focus({preventScroll:true}); lastDraw=-Infinity; mapStamp=-Infinity;
      }
      salvageUI.update(time);
      renderInventory();
      if(Salvage.underwater(salvage.phase)) {
        put(status,salvage.phase==="bottom"?"Piloting the submersible":salvage.phase==="descending"?"Descending":"Surfacing");
        requestAnimationFrame(tick); return;
      }
    }
    if(!diving) stepVista(dt);
    bout.state.present=area===bossArea();
    if(!finished) journey.step(dt);
    if(rift) stepRift(dt);
    else if(reveal) stepReveal(dt);
    else if(journey.holding() && journey.state.mode!=="fight" && journey.state.mode!=="victory") Boss.art.stepGrit(0);
    else if(flight) stepFlight(dt);
    else if (!diving && !finished && !expandedMap) {
      if (area===Split) stepWorks(dt);
      const walkingFrom=ship.afloat || car.occupied || AirResponse.piloted?null:{x:player.x,y:player.y};
      if(AirResponse.piloted && battle.hp>0) {
        if(AirResponse.current().state!=="falling") pilotHelicopter(dt);
      }
      else if(ship.afloat) {
        const wasAttacking=ship.attack>0;
        if(voyage.step(dt,player,sinkingBoatEffects)) {
          if (ship.sink) battle.fatalHit="sunk";
          battle.hp=0;
        }
        // The explorer does not take her captain down with her: the crew get
        // them into a boat and ashore while she goes under.
        if(ship===voyage.great && ship.sink && ship.afloat) {
          sinkingBoatEffects(ship);
          Sailing.waves.ring(area,ship.x,ship.y,{rx:3,ry:1.4,speed:2,life:6,crests:3,foam:2.2,strength:1.2,delay:.3});
          shakeAt(ship.x,ship.y,8);
          abandonShip();
        }
        if(ship===voyage.great) {
          salvage.boarded=true;
          const count=salvage.found.size;
          Salvage.scan(salvage,ship,dt);
          if(count!==salvage.found.size) mapStamp=-Infinity;
        }
        stepRunOver(dt);
        if (ship.splash) {
          ship.contactSpot=ship.splash;
          shakeAt(ship.splash.x,ship.splash.y,5);
          ship.splash=null;
        }
        if(ship.attack && !wasAttacking) setCameraLocked(true);
        if(walkAfterLanding && !ship.course.length && goAshore(walkAfterLanding)) {
          const next=walkAfterLanding;walkAfterLanding=null;moveTo(next);
        }
      } else if(car.occupied && battle.hp>0) {
        stepDriving(dt);
      } else if (battle.hp>0) pursue(dt);
      if(car.occupied && car.bump) { handleCrash(car.bump); car.bump=null; }
      if (area===Split) stepTank(dt);
      if (area===Split) { breakSignals(dt); stepHydrants(dt); }
      if(battle.beam && aimMouse) fight.aimBeam(beamSpot(aimMouse.x,aimMouse.y));
      if(!AirResponse.piloted && !heliCrashView) fight.step(dt);
      if(battle.beam?.thrust>.5) shakeAt(player.x,player.y,battle.beam.ticks<3?7:3.2);
      stepDuel(dt);
      stepDemolition(dt);
      stepWater(dt);
      if (area===Split) stepLiner(dt);
      stepEmergency(dt);
      stepConstruction(dt);
      stepBlackHole(dt);
      if(area!==Split || !hole.started || hole.phase==="after") {
        const target=car.occupied?car:player;
        const eligible=!ship.afloat && battle.hp>0 && area.tile(Math.floor(target.x),Math.floor(target.y))!=="~";
        AirPatrol.step(dt,area,target,eligible,impact=>detonate({...impact,source:"patrol",lethal:impact.lethal}));
      }
      if (area===Split && viewport) stepVehicleEffects(dt);
      if (battle.intro && !introEnemy && battle.hp>0) showBossIntro(battle.intro);
      if (battle.hp<=0) {
        const impactStillFalling=heliCrashView && Demolition.collapses.some(c=>c.area===area && c.from?.airframe && !c.done);
        if (!impactStillFalling && (time>=vehicleDeathAt || vehicleDeathAt===Infinity)) endRun();
      } else {
        if(!ship.afloat && !car.occupied && !AirResponse.piloted) move(dt);
        const hit=area===Split && traffic.step(dt,walkingFrom,player,[...drive.vehicles,...Emergency.units,...Construction.vehicles],simulation);
        if (area===Split) for (const impact of traffic.impacts) handleCrash(impact);
        if(hit && battle.hp>0) {
          // Being clipped by a vehicle hurts but is not fatal on its own; a short
          // grace stops one pass from landing every frame.
          if(time>=vehicleHitUntil) {
            vehicleHitUntil=time+1.2;
            fight.hurtPlayer(35,hit);
            shakeAt(player.x,player.y,3);
            if(battle.hp<=0) endRun();
          }
        } else if(boarding && !path.length && voyage.board(player,boarding)) {
          ship=voyage.active;boarding=false;
          if(sailAfterBoard) {
            if(area.walkable(Math.floor(sailAfterBoard.x),Math.floor(sailAfterBoard.y))) voyage.sailToLand(sailAfterBoard);
            else voyage.setCourse(sailAfterBoard);
          }
          else if(walkAfterLanding) voyage.sailToLand(walkAfterLanding);
          sailAfterBoard=null;mapStamp=-Infinity;
        }
      }
    }
    shake.amp=shake.amp>.1?shake.amp*Math.exp(-dt*5.5):0;
    if(!diving) {
      if(area===Split) Salvage.rig(salvage,voyage.great,time,motionPreference.matches);
      if(!ship.afloat || ship!==voyage.great) salvage.noticeTime=Math.max(0,salvage.noticeTime-dt);
      salvageUI.update(time);
    }
    updateHud();
    if (viewport && !flight && !rift && !reveal && !finished && !expandedMap && (edge.x || edge.y)) {
      panCamera(edge.x*dt*760,edge.y*dt*760);
    }
    const redraw=lastDraw===-Infinity;
    // Accept a slightly early refresh. Otherwise timer jitter can skip a
    // paint at 60 Hz despite the preceding frame finishing with time to spare.
    const intervals=Math.floor((stamp-lastDraw+2)/frameInterval);
    if (viewport && (redraw || (!expandedMap && !finished && intervals>=1))) {
      const viewZoom=flight?.animate && !flight.swapped?Math.min(.63,zoom):viewZoomNow();
      viewport.scale=viewport.base*viewZoom/unit;
      follow();
      if (lastPaintAt!==null) watchFrameRate(stamp,lastPaintAt);
      lastPaintAt=stamp;
      paint();
      if (area.pieces) scenery.warm(area,Math.max(2,12-(performance.now()-frameStarted)));
      const mapInterval=ship.afloat && !ship.direct && ship.course.length?200:90;
      if (mapStamp===-Infinity || (!flight && stamp-mapStamp>=mapInterval)) { drawMinimap(); mapStamp=stamp; }
      lastDraw=redraw ? stamp : lastDraw+intervals*frameInterval;
    }
    requestAnimationFrame(tick);
  }

  function pointerTarget(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
    if(ship.afloat || car.occupied)return unproject(x,y);
    if(area===Split) { const deck=liner.walkPoint(z=>unproject(x,y,z)); if(deck) return deck; }
    const tolerance=event.pointerType==="touch" ? .28 : .14;
    return floorNear(groundHit(x,y),tolerance);
  }

  // Give edges a small tolerance. The visible depth buffer contains roofs,
  // railings and ornament, so it cannot decide which ground cells are legal.
  function floorNear(point, tolerance) {
    const tx=Math.floor(point.x), ty=Math.floor(point.y);
    if (area.walkable(tx,ty)) return point;
    let best=null, distance=tolerance;
    for (let y=ty-1;y<=ty+1;y++) {
      for (let x=tx-1;x<=tx+1;x++) {
        if (!area.walkable(x,y)) continue;
        const nearest={
          x:Math.max(x+.015,Math.min(x+.985,point.x)),
          y:Math.max(y+.015,Math.min(y+.985,point.y))
        };
        const gap=Math.hypot(point.x-nearest.x,point.y-nearest.y);
        if (gap<=distance) { best=nearest; distance=gap; }
      }
    }
    return best;
  }

  const localPort=Sailing.portForLand;
  function requestBoard(goal=null,vessel=ship) {
    if(ship.afloat || car.occupied || finished) return false;
    if(!vessel.port || !moveTo(vessel.port.land)) return false;
    boarding=vessel;sailAfterBoard=goal;setCameraLocked(true);return true;
  }
  function steer(destination) {
    if (salvage.phase!=="deck" || !destination || !voyage.helmTo(destination)) return false;
    walkAfterLanding=null;
    marker=null;mapStamp=-Infinity;return true;
  }
  function berthExplorer(at) {
    if(ship!==voyage.great || salvage.phase!=="deck" || area!==Split) return false;
    if(Split.tile(Math.floor(at.x),Math.floor(at.y))==="~") return false;
    // With no berth to make for she stays where she is, rather than ram the shore.
    const ok=voyage.berthNear(at);
    walkAfterLanding=null; mapStamp=-Infinity; marker=ok?null:{...at,time,blocked:true};
    Salvage.tell(salvage,ok?"Making for the nearest berth.":"No clear course to a berth there. Right-click the water to steer.");
    return true;
  }
  function goAshore(preferred=null) {
    if(!voyage.land(player,preferred)) return false;
    ship=voyage.active;
    return true;
  }
  function operateVehicle(preferred=null) {
    if(finished || expandedMap || ship.attack || salvage.phase!=="deck")return;
    if(atGate()) {beginFlight();return;}
    if(flight || area!==Split) return;
    const atLiner=linerAction();
    if(atLiner==="board") boardLiner();
    else if(atLiner==="leave") leaveLiner();
    else if(car.occupied) {
      if(!drive.leave(player,roadObstacles())) return;
      clearDriveInput(); markCars();
    } else if(!ship.afloat && drive.enter(player,preferred)) {
      car=drive.car;
      clearDriveInput();
    } else if(voyage.boardCruise(player)) {
      ship=voyage.active;walkAfterLanding=null;
    } else if(ship.afloat){if(!goAshore())return;walkAfterLanding=null;}
    else {
      const vessel=voyage.boardable(player);
      if (!vessel) return;
      if(!voyage.board(player,vessel)) return;
      ship=voyage.active;
    }
    boarding=false;sailAfterBoard=null;path=[];marker=null;battle.target=null;battle.beam=null;
    setCameraLocked(true);mapStamp=-Infinity;canvas.focus({preventScroll:true});
  }
  function recoverVehicle() {
    if(car.tank || finished || expandedMap || flight || !drive.recover(player,roadObstacles())) return false;
    marker=null; clearDriveInput(); setCameraLocked(true); mapStamp=-Infinity; lastDraw=-Infinity;
    canvas.focus({preventScroll:true});
    return true;
  }
  recoverAction.addEventListener("click",recoverVehicle);
  // ---------------------------------------------------------------------------
  // The Škver yard (works.js, yard-view.js).
  const hallIndex=Split.objects.findIndex(object=>object.type==="greatHall");
  // The hall works only while every bay stands. The crane is lost with either
  // end column or the console bay.
  const hallStands=()=>Demolition.infoOf(Demolition.stateOf(Split),hallIndex).status==="standing";
  const inYard=()=>player.x>=19 && player.x<64 && player.y>=-119 && player.y<-93;
  const onFoot=()=>area===Split && !finished && !flight && !expandedMap && !ship.afloat && !car.occupied && !AirResponse.piloted;
  const craneHeld=new Map();
  // The phone stick drives the hook in proportion to how far it is pushed.
  const craneDeck=document.querySelector("#crane-deck"), craneJoystick=document.querySelector("#crane-joystick");
  const craneKnob=craneJoystick.querySelector(".joystick-knob"), craneStick={id:null,x:0,y:0};
  function releaseCraneStick() {
    const id=craneStick.id;
    craneStick.id=null; craneStick.x=0; craneStick.y=0;
    craneJoystick.removeAttribute("data-active");
    craneJoystick.style.removeProperty("--stick-x"); craneJoystick.style.removeProperty("--stick-y");
    if(id!==null && craneJoystick.hasPointerCapture(id)) craneJoystick.releasePointerCapture(id);
  }
  function readCraneStick(event) {
    const rect=craneJoystick.getBoundingClientRect(), radius=(rect.width-craneKnob.offsetWidth)/2;
    const dx=event.clientX-rect.left-rect.width/2, dy=event.clientY-rect.top-rect.height/2;
    const range=Math.max(radius,Math.hypot(dx,dy)), u=dx/range, v=dy/range;
    // Screen right and down, turned into the ground directions the crane runs along.
    const strength=Math.min(1,Math.max(0,(Math.hypot(u,v)-.14)/.8));
    const gx=u*axisX+v*axisY/slope, gy=-u*axisY+v*axisX/slope, gl=Math.hypot(gx,gy)||1;
    craneStick.x=gx/gl*strength; craneStick.y=gy/gl*strength;
    craneJoystick.style.setProperty("--stick-x",`${u*radius}px`);
    craneJoystick.style.setProperty("--stick-y",`${v*radius}px`);
  }
  craneJoystick.addEventListener("pointerdown",event=>{
    if(!works.operating || craneStick.id!==null || event.button!==0) return;
    event.preventDefault();
    craneJoystick.setPointerCapture(event.pointerId);
    craneStick.id=event.pointerId;
    craneJoystick.setAttribute("data-active","");
    readCraneStick(event);
  });
  craneJoystick.addEventListener("pointermove",event=>{ if(craneStick.id===event.pointerId) readCraneStick(event); });
  for(const type of ["pointerup","pointercancel","lostpointercapture"])
    craneJoystick.addEventListener(type,event=>{ if(craneStick.id===event.pointerId) releaseCraneStick(); });
  document.querySelector("#crane-exit").addEventListener("click",()=>{ leaveCrane(); updateHud(); canvas.focus({preventScroll:true}); });
  function leaveCrane() {
    works.operating=false; craneHeld.clear(); works.crane.target=null; releaseCraneStick();
    stage.classList.remove("craning"); mapStamp=-Infinity; lastDraw=-Infinity;
  }
  function takeCrane() {
    path=[]; marker=null; battle.target=null; cancelGesture(); armThrow(false); armTeleport(false);
    works.operating=true; works.wake();
    craneView.x=camera.x; craneView.y=camera.y;
    player.angle=-Math.PI/2;
    setCameraLocked(true);
    stage.classList.add("craning");
    canvas.focus({preventScroll:true});
  }
  // The one thing F does here, if anything: it depends where the hero stands.
  function worksChoice() {
    if(!onFoot() || works.operating) return null;
    const atBooth=Math.hypot(player.x-Works.booth.x,player.y-Works.booth.y)<2.2, great=voyage.great;
    if(atBooth) {
      // A lost explorer is bought again here, a broken one mended, a repair hurried along.
      if(works.launched && great.launched && great.sink)
        return {label:`Rebuy the explorer · €${MarketUI.num(Market.rebuildPrice)}`,run:()=>salvageUI.openCatalogue("rebuild")};
      if(works.repair) return {label:"Hurry the repairs along",run:()=>works.skipRepair()};
      const quote=works.launched && explorerAtYard()?repairQuote():null;
      if(quote) return {label:quote.free?`Patch the hull to ${quote.to}% · free`:
        `Repair the hull${quote.full?"":` to ${quote.to}%`} · €${MarketUI.num(quote.cost)}`,run:startRepair};
    }
    if(works.wreck || works.sink) return null;
    if(atBooth) {
      if(works.phase==="quiet") return {label:"Open explorer catalogue",run:()=>salvageUI.openCatalogue()};
      if(["making","rolling","ready","carried","setting","welding"].includes(works.phase))
        return {label:"Take the crane",run:takeCrane};
      if(works.launched) return {label:"Fit explorer upgrades",run:()=>salvageUI.openCatalogue()};
    }
    if(works.phase==="complete") {
      const i=Works.lines.findIndex((l,n)=>!works.lines[n] && Math.hypot(player.x-l.x,player.y-l.y)<1.8);
      if(i>=0) return {label:"Cast off this line",run:()=>{ works.release(i); path=[]; }};
    }
    return null;
  }
  function useWorks() {
    const choice=worksChoice();
    if(!choice) return false;
    choice.run(); updateHud();
    return true;
  }
  // ---------------------------------------------------------------------------
  // The explorer's hull: armour from the catalogue, the marks she shows, a repair
  // in the berth, and what happens when she is lost.
  // What the hull reads now: during a repair it climbs plate by plate.
  function shownHull() {
    const great=voyage.great, r=works.repair;
    if(!r?.pose) return great.hull;
    const k=r.pose.phase==="tow" || r.pose.phase==="moor"?0:r.pose.seated/r.plates;
    return r.from+(r.to-r.from)*(r.pose.paint===1 || r.pose.phase==="back"?1:k*.92);
  }
  function stepExplorer(dt) {
    const great=voyage.great;
    great.armour=Market.value(salvage,"armour")/100;
    for(const site of Salvage.tick(salvage,dt)) if(salvage.found.has(site)) {
      Salvage.tell(salvage,"Fresh returns at "+site.name+": the swell has turned the sand over.");
      mapStamp=-Infinity;
    }
    if(works.repaired) {
      const done=works.repaired;
      works.repaired=null;
      Object.assign(great,Works.anchorage,{hull:done.to,repairing:false,shownHull:null,patches:null,angle:Math.PI/2,port:Sailing.greatPort,afloat:false,impact:0});
      hullBand=0; mapStamp=-Infinity;
      Salvage.tell(salvage,`Hull ${Math.round(done.to)}% · ${done.to>=100?"good as new":"patched"}. Board her from the gangway.`);
      queueProgress();
    }
    const r=works.repair;
    if(r?.pose) {
      const pose=r.pose, seated=pose.seated;
      Object.assign(great,{x:pose.ship.x,y:pose.ship.y,angle:Math.PI/2,repairing:true,afloat:false,moving:pose.phase==="tow" || pose.phase==="back"});
      great.shownHull=shownHull();
      const levels=Works.scarLevels(r.from).map((level,k)=>k<seated?0:level);
      great.scars=levels.some(Boolean)?levels:null;
      const sweep=pose.paint===null?-99:pose.paint*14-7;
      // Bare steel until the spray bar has passed a plate, then the hull's colour
      // (two states, so that her picture is redrawn twice a plate, not every frame).
      great.patches=pose.paint===1 && pose.phase!=="paint"?null:Array.from({length:seated},(_,k)=>({k,
        paint:sweep>Works.scarSpots[k][0]+.7?1:0}));
      if(great.patches && !great.patches.length) great.patches=null;
    } else if(great.launched && !great.sink) {
      const levels=Works.scarLevels(great.hull);
      great.scars=levels.some(Boolean)?levels:null;
    } else great.scars=null;
    // Lost with all her fittings. Škver can build another.
    if(great.launched && great.sink && !great.lostHandled) {
      great.lostHandled=true;
      salvage.upgrades={}; salvage.lost=(salvage.lost ?? 0)+1;
      if(salvage.phase!=="deck") Object.assign(salvage,{phase:"deck",site:null,dive:null,age:0});
      great.scars=null; great.patches=null; hullBand=0;
      Salvage.tell(salvage,`Your explorer is on the bottom, and her fittings with her. Škver will build another for €${MarketUI.num(Market.rebuildPrice)}.`);
      salvage.noticeTime=7;
      mapStamp=-Infinity; queueProgress();
    }
    // Warnings as the hull drops past each mark, aboard or not.
    if(great.launched && !great.sink && !great.repairing) {
      const band=great.hull<=hullCritical?2:great.hull<=hullWarn?1:0;
      if(band>hullBand) {
        Salvage.tell(salvage,band===2?`Hull ${Math.ceil(great.hull)}% · she is going down. Make for Škver now.`:
          `Hull ${Math.ceil(great.hull)}% · taking on water. Škver can repair her.`);
        if(ship===great && ship.afloat) shakeAt(great.x,great.y,4);
      }
      hullBand=band;
    }
  }
  function stepWorks(dt) {
    if(works.wreck && works.operating) leaveCrane();
    if(works.operating && (!onFoot() || battle.hp<=0 || Math.hypot(player.x-Works.booth.x,player.y-Works.booth.y)>3)) leaveCrane();
    // A replacement is built by the yard's own crew, hall or no hall.
    if(works.phase==="making" && !hallStands() && !works.autopilot) works.t=0;
    const held=new Set(craneHeld.values()), on=name=>held.has(name)?1:0;
    const bound=v=>Math.max(-1,Math.min(1,v));
    works.step(dt,{x:bound(on("east")-on("west")+craneStick.x),y:bound(on("south")-on("north")+craneStick.y)});
    if(stage.classList.contains("craning") && !works.operating) leaveCrane();
    const great=voyage.great;
    if(works.launched && !great.launched) {
      Object.assign(great,Works.anchorage,{launched:true,port:Sailing.greatPort,angle:Math.PI/2,design:works.design,outfit:works.outfit,
        hull:100,sink:0,scuttled:false,lostHandled:false,repairing:false,shownHull:null,scars:null,patches:null,impact:0,aground:null,attack:0,course:[],moving:false});
      mapStamp=-Infinity;
    }
    stepExplorer(dt);
  }
  // The gauge at the helm, and the warning plaque once she is holed: at 40% it
  // asks for the yard, at 15% it pulses red round the screen.
  function updateHullWarning() {
    const great=voyage.great, aboard=ship===great && great.afloat && !great.sink && area===Split && salvage.phase==="deck";
    const hull=Math.ceil(great.hull), level=hull<=hullCritical?"critical":hull<=hullWarn?"warn":"";
    if(helmHull.hidden===aboard) helmHull.hidden=!aboard;
    if(aboard) {
      if(helmHull.dataset.level!==level) helmHull.dataset.level=level;
      if(helmHull.style.getPropertyValue("--hull")!==hull+"%") helmHull.style.setProperty("--hull",hull+"%");
    }
    const show=aboard && Boolean(level) && !finished && !expandedMap && !flight;
    if(hullWarning.hidden===show) hullWarning.hidden=!show;
    const pulse=show && level==="critical";
    if(hullVignette.hidden===pulse) hullVignette.hidden=!pulse;
    if(!show) return;
    if(hullWarning.dataset.level!==level) hullWarning.dataset.level=level;
    const quote=Market.repairQuote(great.hull,salvage.euros);
    const yardText=quote?.free?"Škver will patch her for free.":quote?`Škver can mend her${quote.full?"":` to ${quote.to}%`} for €${MarketUI.num(quote.cost)}.`:"Škver mends hulls at €"+Market.repairRate+" a percent.";
    const title=level==="critical"?"Hull critical":"Hull damaged";
    const text=level==="critical"?`Hull ${hull}% · She is close to going down, and her fittings with her. ${yardText}`:
      `Hull ${hull}% · Taking on water. ${yardText}`;
    if(hullWarningTitle.textContent!==title) hullWarningTitle.textContent=title;
    if(hullWarningText.textContent!==text) hullWarningText.textContent=text;
    if(hullWarningFill.style.getPropertyValue("--hull")!==hull+"%") hullWarningFill.style.setProperty("--hull",hull+"%");
    const heading=great.course.length && Sailing.distance(great.course[great.course.length-1],Sailing.greatPort.water)<2;
    const noRoute=Boolean(heading) || Sailing.distance(great,Sailing.greatPort.water)<7;
    if(hullWarningRoute.hidden!==noRoute) hullWarningRoute.hidden=noRoute;
  }
  hullWarningRoute.addEventListener("click",()=>{ routeSalvage("yard"); canvas.focus({preventScroll:true}); });
  // Bring a damaged explorer in, or patch her for nothing if the captain is broke.
  function repairQuote() {
    const great=voyage.great;
    if(!great.launched || great.sink || great.repairing || great.hull>=100) return null;
    return Market.repairQuote(great.hull,salvage.euros);
  }
  function startRepair() {
    const great=voyage.great, quote=repairQuote();
    if(!quote || !explorerAtYard() || !onFoot()) return false;
    const plates=Math.max(1,Works.scarLevels(great.hull).filter(Boolean).length);
    if(!works.startRepair({plates,from:great.hull,to:quote.to,cost:quote.cost,calm:motionPreference.matches})) return false;
    salvage.euros-=quote.cost;
    path=[]; marker=null; battle.target=null; cancelGesture(); armThrow(false); armTeleport(false);
    Object.assign(great,{repairing:true,afloat:false,course:[],moving:false,speed:0});
    craneView.x=camera.x; craneView.y=camera.y;
    setCameraLocked(true);
    Salvage.tell(salvage,quote.free?`The foreman patches her to ${quote.to}% for nothing. Bring money next time.`:
      `€${MarketUI.num(quote.cost)} paid · repairing to ${quote.to}%`);
    queueProgress();
    return true;
  }
  // A new explorer for a lost one: her fittings are gone, the price is paid as
  // far as the wallet goes and the rest is owed to the yard.
  function rebuildExplorer(design,outfit) {
    const great=voyage.great;
    if(!onFoot() || !great.launched || !great.sink || !Works.designs[design] || !Works.designs[outfit]) return false;
    const quote=Market.rebuildQuote(salvage.euros);
    salvage.euros-=quote.paid; salvage.debt=(salvage.debt ?? 0)+quote.owed;
    leaveCrane();
    works.reset();
    works.order(design,outfit);
    works.autopilot=true;
    Object.assign(great,{launched:false,sink:0,scuttled:false,lostHandled:false,hull:100,repairing:false,shownHull:null,scars:null,patches:null,
      afloat:false,port:null,course:[],moving:false,speed:0,impact:0,aground:null,attack:0,design,outfit});
    Object.assign(great,Works.berth,{angle:Math.PI/2});
    yardView.reset();
    Salvage.tell(salvage,quote.owed?`€${MarketUI.num(quote.paid)} down, €${MarketUI.num(quote.owed)} owed from your next sales. The yard is building her.`:
      `€${MarketUI.num(quote.paid)} paid. The yard is building her.`);
    mapStamp=lastDraw=-Infinity;
    queueProgress();
    return true;
  }
  const put=(node,text)=>{ if(node.textContent!==text) node.textContent=text; };
  function updateYard(visible) {
    const nearPost=Math.hypot(player.x-Works.booth.x,player.y-Works.booth.y)<4;
    const near=works.phase==="quiet"?nearPost:inYard();
    const choice=visible && near?worksChoice():null;
    const great=voyage.great, r=works.repair, quote=!r && works.launched?repairQuote():null;
    const repairStep=r?.pose && ({tow:"Tugs bringing her in",moor:"Making fast",plates:`Plating · ${Math.min(r.plates,r.pose.seated+1)}/${r.plates}`,
      paint:"Painting",test:"Testing the hull",cast:"Casting off",back:"Tugs taking her out"})[r.pose.phase];
    const hint=r?`Repairs · ${repairStep} · hull ${Math.floor(shownHull())}%`:
      works.launched && great.sink?`Explorer lost · rebuy €${MarketUI.num(Market.rebuildPrice)}`:
      works.autopilot && !works.launched?`Building your replacement · ${Math.min(works.placed+1,Works.sections.length)}/${Works.sections.length}`:
      works.sink?"Hull sinking":works.wreck && !works.launched?"Crane damaged":
      !hallStands() && works.phase==="making"?"Hall damaged":
      works.phase==="complete"?`Cast off · ${Number(works.lines[0])+Number(works.lines[1])}/2`:
      works.phase==="launching"?"Launching…":
      quote && explorerAtYard()?`Hull ${Math.ceil(great.hull)}% · ${quote.free?`free patch to ${quote.to}%`:`repairs €${MarketUI.num(quote.cost)}`}`:
      works.launched && great.launched && great.hull<100 && !great.afloat?`Hull ${Math.ceil(great.hull)}% · moor her at the Škver berth for repairs`:
      works.launched && great.launched && great.hull<100 && Market.repairQuote(great.hull,salvage.euros)===null?`Hull ${Math.ceil(great.hull)}% · €${Market.repairRate} per percent`:"";
    const hideTask=!visible || !near || works.operating || !hint;
    if(yardTask.hidden!==hideTask) yardTask.hidden=hideTask;
    put(yardHint,hint);
    if(yardAction.hidden===Boolean(choice)) yardAction.hidden=!choice;
    if(choice) put(yardAction,choice.label);

    if(!works.operating) return;
    const count=Math.min(works.placed+1,Works.sections.length);
    const phase=works.auto.down?(works.load?"Lowering":"Hooking"):({
      making:"Making",rolling:"On cart",ready:"Pickup",carried:"Fit",setting:"Fitting",welding:"Welding"
    })[works.phase];
    put(craneStep,`${count}/${Works.sections.length} · ${phase ?? works.section.short}`);
    craneAlign.hidden=!works.load && works.phase!=="ready";
    put(craneAlign,works.load?"Align load":"Align hook");
  }
  yardAction.addEventListener("click",useWorks);
  const craneAlign=document.querySelector("#crane-align");
  craneAlign.addEventListener("click",()=>{
    const point=works.load?works.seat(works.load.i):works.waiting;
    if(works.operating && point) works.crane.target={x:point.x,y:point.y};
    canvas.focus({preventScroll:true});
  });
  function explorerAtYard() {
    const great=voyage.great;
    return great.launched && !great.sink && !great.afloat && !great.repairing && great.port===Sailing.greatPort;
  }
  function gangwayAt(x,y) {
    if(!explorerAtYard()) return false;
    const points=Works.gangwayRoute().map(p=>screenPoint(...p));
    return points.slice(1).some(([bx,by],i)=>{
      const [ax,ay]=points[i], dx=bx-ax, dy=by-ay;
      const t=Works.clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
      return Math.hypot(x-ax-t*dx,y-ay-t*dy)<Math.max(13,viewport.scale*unit);
    });
  }
  debugExplorer.addEventListener("click",()=>{
    if(!debugTools || salvage.phase!=="deck" || !(onFoot() || atExplorerHelm()) || rift || reveal) return;
    if(!atExplorerHelm()) {
      const {design,outfit}=works;
      leaveCrane();
      works.reset();
      Object.assign(works,{phase:"afloat",placed:Works.sections.length,launched:true,design,outfit,lines:[true,true]});
      Object.assign(works.crane,Works.parkedCrane);
      const great=voyage.great;
      Object.assign(great,Works.anchorage,{launched:true,port:Sailing.greatPort,angle:Math.PI/2,design,outfit,
        afloat:false,hull:100,sink:0,scuttled:false,aground:null,attack:0,impact:0,course:[],wake:[],moving:false,speed:0,
        repairing:false,lostHandled:false,shownHull:null,scars:null,patches:null});
      hullBand=0;
      Object.assign(player,Works.gangway);
      if(!voyage.board(player,great)) return;
      ship=voyage.active;
      boarding=false; sailAfterBoard=null; walkAfterLanding=null; path=[]; marker=null; battle.target=null;
      cancelGesture(); armThrow(false); armTeleport(false); setCameraLocked(true);
    }
    Object.assign(salvage,{deal:true,boarded:true,radar:true,radarOff:false});
    salvage.found.add(Salvage.practice);
    battle.items.salvageRadar=0;
    Salvage.tell(salvage,"Explorer ready · salvage radar online");
    mapStamp=lastDraw=-Infinity;
    canvas.focus({preventScroll:true});
  });
  const craneKeys={KeyW:"north",ArrowUp:"north",KeyS:"south",ArrowDown:"south",KeyA:"west",ArrowLeft:"west",KeyD:"east",ArrowRight:"east",
    };
  // Captured, so that the spell keys and walking never see them at the crane.
  window.addEventListener("keydown",event=>{
    if(!works.operating || event.ctrlKey || event.metaKey || event.altKey) return;
    const control=craneKeys[event.code];
    if(control) craneHeld.set(event.code,control);
    else if(event.code==="KeyF" || event.code==="Escape") { if(!event.repeat) { leaveCrane(); updateHud(); } }
    else return;
    event.preventDefault(); event.stopImmediatePropagation();
  },true);
  window.addEventListener("keyup",event=>{ craneHeld.delete(event.code); },true);
  window.addEventListener("blur",()=>craneHeld.clear());
  // A right-click or tap sends the trolley to the point under the pointer, taken at
  // the height the load has to come down to.
  canvas.addEventListener("pointerdown",event=>{
    if(!works.operating || !(event.button===2 || event.button===0 && ["touch","pen"].includes(event.pointerType))) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const bounds=canvas.getBoundingClientRect();
    const ground=unproject(event.clientX-bounds.left,event.clientY-bounds.top);
    const z=works.load?works.seat(works.load.i).z+Works.sections[works.load.i].height:works.phase==="ready"?works.section.height:0;
    works.crane.target={x:Math.max(Works.reach.x0,Math.min(Works.reach.x1,ground.x+axisY*z*rise/slope)),
      y:Math.max(Works.reach.y0,Math.min(Works.reach.y1,ground.y+axisX*z*rise/slope))};
  },true);
  function yardInView() {
    const b=viewBounds();
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for(const x of [20,62]) for(const y of [-145,-98]) for(const z of [0,16]) {
      const [u,v]=project(x,y,z);
      u0=Math.min(u0,u); u1=Math.max(u1,u); v0=Math.min(v0,v); v1=Math.max(v1,v);
    }
    return u1>b.u0 && u0<b.u1 && v1>b.v0 && v0<b.v1;
  }
  function yardLook(now) {
    const great=voyage.great, calm=motionPreference.matches;
    return {time:now,calm,area,hallStands:hallStands(),stamp:demolitionStats.repaints+"",
      // The crane towers over a wide stretch of water on screen.
      nearLand:great.launched && (great.x>2 && great.x<86 && great.y>-170 && great.y<-80 || [[14,0],[0,14],[10,10],[6,0],[0,6],[14,14],[0,22],[14,22],[-14,14]].some(([dx,dy])=>area.tile(Math.floor(great.x+dx),Math.floor(great.y+dy))!=="~"))};
  }

  const nearMate=()=>onFoot() && !works.operating && !battle.beam && Salvage.gap(mate,player)<=2.7;
  function talkToMate() {
    if(!nearMate()) return false;
    path=[]; battle.target=null; cancelGesture();
    salvageUI.talk();
    return true;
  }
  fishermanAction.addEventListener("click",talkToMate);
  // Baba Ana at Pazar and Mirko in the auction house take finds for euros.
  const nearDealer=()=>{
    if(finished || flight || expandedMap || ship.afloat || car.occupied || AirResponse.piloted || works.operating || battle.beam || salvage.phase!=="deck") return null;
    if(area===Split && Salvage.gap(ana,player)<=2.7) return ana;
    if(area===Auction && Salvage.gap(Auction.mirko,player)<=3.6) return Auction.mirko;
    return null;
  };
  function talkToDealer() {
    const dealer=nearDealer();
    if(!dealer) return false;
    path=[]; battle.target=null; cancelGesture();
    if(dealer.vendor==="mirko") salvage.mirko=true;
    marketUI.open(dealer.vendor);
    return true;
  }
  marketAction.addEventListener("click",talkToDealer);
  function tradeWithMate() {
    if(!onFoot() || Salvage.gap(mate,player)>2.7 || salvage.paid) return;
    if(!salvage.deal) {
      if(!voyage.great.launched || voyage.great.sink) return false;
      salvage.deal=true; battle.items.salvageRadar=1;
      Salvage.tell(salvage,"Mate’s radar received. Fit it aboard your explorer.");
      return;
    }
    const item=Salvage.recoverable(battle.items);
    if(!item) return;
    battle.items[item]--;
    salvage.paid=true;
    Salvage.tell(salvage,"Mate accepted the "+Items.name(item).toLowerCase()+".");
    return true;
  }
  function routeExplorer(point) {
    const ok=voyage.sailToLand(point);
    if(ok) { walkAfterLanding=point; mapStamp=-Infinity; }
    else Salvage.tell(salvage,"There is no clear berth on that course.");
    return ok;
  }
  function routeSalvage(route) {
    if(area!==Split || finished || flight || salvage.phase!=="deck" || works.operating) return;
    const great=voyage.great;
    if(expandedMap) setMapExpanded(false);
    setCameraLocked(true);
    canvas.focus({preventScroll:true});
    const site=typeof route==="object"?route:route==="key"?Salvage.sites.find(s=>s.loot.includes("palaceKey")):
      route==="search"?Salvage.nearest(salvage,great,false) ?? Salvage.sites.reduce((a,b)=>Salvage.gap(a,great)<Salvage.gap(b,great)?a:b):null;
    if(site) {
      walkAfterLanding=null;
      if(ship===great && ship.afloat) {
        if(!voyage.setCourse(site)) {
          Salvage.tell(salvage,"Clear the shoal before plotting a course.");
          return false;
        }
        mapStamp=-Infinity;
        return true;
      }
      if(!ship.afloat && great.port && localPort(player)===localPort(great.port.land)) return requestBoard(site,great);
      Salvage.tell(salvage,"Board your explorer to sail to that return.");
      return false;
    }
    if(route==="board") {
      if(!ship.afloat && great.port && localPort(player)===localPort(great.port.land)) requestBoard(null,great);
      else Salvage.tell(salvage,"Your explorer is marked on the Split map.");
      return;
    }
    const nextLine=Works.lines.find((_,i)=>!works.lines[i]);
    const point=route==="orbital"?launchPad.entry:route==="mate"?mate:route==="ana"?ana:route==="mirko"?{x:Auction.door.x,y:Auction.door.y+.2}:route==="palace"?{x:43.5,y:33.5}:
      route==="lines"?nextLine ?? Works.gangway:Works.booth;
    if(ship.afloat) {
      if(route==="orbital") return routeExplorer(point);
      if(ship===great && route!=="mate") {
        if(voyage.setCourse(Sailing.greatPort.water)) walkAfterLanding=point;
        else Salvage.tell(salvage,"Clear the shoal before setting a course for Škver.");
      } else routeExplorer(point);
    } else if(car.occupied) {
      moveTo(point);
    } else if(localPort(point)===localPort(player)) {
      if(!moveTo(point) && route==="palace") {
        const approach=area.standingPoint(point);
        if(approach) moveTo(approach);
      }
    } else {
      const vessel=great.port && localPort(great.port.land)===localPort(player)?great:ship;
      if(requestBoard(null,vessel)) walkAfterLanding=point;
    }
  }
  function launchSub(site) {
    if(ship!==voyage.great || !ship.afloat || ship.aground || ship.sink || Salvage.gap(ship,site)>2.7) return;
    if(!Salvage.launch(salvage,site)) return;
    Object.assign(ship,{course:[],moving:false,speed:0});
    walkAfterLanding=null; cancelGesture(); armThrow(false); armTeleport(false);
    setCameraLocked(true); setInventoryOpen(false);
  }
  function salvageSurface() {
    if(area!==Split || finished || flight || expandedMap || works.operating) return null;
    if(ship!==voyage.great || !ship.afloat || ship.sink || ship.attack) return null;
    const phase=salvage.phase;
    if(phase==="lowering" || phase==="hoisting")
      return {title:salvage.site.name,text:phase==="lowering"?"Crane lowering the submersible…":"Crane lifting the submersible aboard…"};
    if(phase==="floating")
      return {title:"Submersible afloat",text:"Dive when ready. Your oxygen timer starts at the seabed.",label:"Descend",
        run:()=>Salvage.action(salvage,battle.items),secondary:{label:"Recover to deck",run:()=>Salvage.surface(salvage)}};
    if(phase!=="deck") return null;
    if(salvage.deal && !salvage.radar) return {title:"Mate’s radar",text:"Mount the set on the explorer’s mast to scan the seabed.",
      label:"Fit salvage radar",run:()=>{
        salvage.radar=true; battle.items.salvageRadar=0; Salvage.tell(salvage,"Salvage radar online.");
      }};
    if(!salvage.radar && !salvage.orbital.scanned) return null;
    const site=Salvage.nearest(salvage,ship), distance=site?Salvage.gap(ship,site):Infinity;
    if(distance<=2.7 && !ship.aground)
      return {title:site.name,mode:"ping",text:`Strong return · ${site.depth} m · ${Salvage.remaining(salvage,site)} signals below`,
        label:"Launch submersible",run:()=>launchSub(site)};
    if(site && distance<=Salvage.reach(salvage))
      return {title:site.name,mode:salvage.radarOff?"":"ping",text:`Logged return · ${Math.ceil(distance)} tiles to the mark`,label:"Sail to return",run:()=>routeSalvage(site)};
    if(salvage.orbital.scanned && !Salvage.radarActive(salvage))
      return {title:"Resnik-1 orbital link",text:"Browse charted seabed returns or plot a course to the nearest mark.",
        ...(site?{label:"Sail to logged return",run:()=>routeSalvage(site)}:{})};
    return {title:"Salvage radar",text:salvage.radarOff?"Radar off. Logged returns remain on your map.":`Sweeping the seabed · ${Salvage.reach(salvage)}-tile range`,
      ...(site?{label:"Sail to logged return",run:()=>routeSalvage(site)}:{})};
  }
  function orbitalFraming() {
    if(!camera.locked || !onFoot() || rift || reveal || tntArmed) return 0;
    const distance=Salvage.gap(player,launchPad.entry);
    return Works.ease(Works.clamp((7-distance)/4));
  }
  function nearOrbitalPad() {
    return onFoot() && !works.operating && !battle.beam && !rift && !reveal && !hole.dead &&
      salvage.phase==="deck" && Salvage.gap(player,launchPad.entry)<2.75;
  }
  function openOrbitalChart() {
    if(salvage.orbital.scanned && salvageSurface()) {
      cancelGesture();
      orbitalUI.chart();
    }
  }
  const orbitalUI=OrbitalUI.mount({
    state:()=>salvage, area:Split, route:routeSalvage,
    canRoute:()=>atExplorerHelm() && salvage.phase==="deck",
    changed:()=>{ lastDraw=mapStamp=-Infinity; }
  });
  function useOrbitalPad() {
    if(!nearOrbitalPad()) return false;
    const phase=salvage.orbital.phase;
    if(phase==="unfunded") {
      Salvage.tell(salvage,"Fund Resnik-1 in the Upgrades tab at Škver to complete the pad.");
      return true;
    }
    if(phase!=="ready" && phase!=="orbit") return false;
    cancelGesture(); path=[]; marker=null; battle.target=null; armThrow(false); armTeleport(false);
    if(Orbital.startLaunch(salvage)) beginOrbitalSequence("launch");
    else orbitalUI.chart();
    return true;
  }
  orbitalAction.addEventListener("click",useOrbitalPad);
  resnikSign.addEventListener("click",()=>{ if(!useOrbitalPad()) routeSalvage("orbital"); });
  resnikRoute.addEventListener("click",()=>routeSalvage("orbital"));
  orbitalSkip.addEventListener("click",finishOrbitalSequence);

  function updateResnikSign() {
    const p=launchPad.entry;
    const show=area===Split && !orbitalSequence && !rift && !reveal && !flight && !finished && !expandedMap &&
      !ship.afloat && !AirResponse.piloted && Salvage.gap(player,p)<48;
    const [x,y]=show?screenPoint(p.x,p.y,1.75):[0,0];
    resnikSign.hidden=!show || x<85 || x>viewport.width-85 || y<66 || y>viewport.height-100;
    if(resnikSign.hidden) return;
    resnikSign.style.left=Math.round(x)+"px"; resnikSign.style.top=Math.round(y)+"px";
    const ready=salvage.orbital.phase;
    put(resnikSign.querySelector("small"),ready==="ready"?"Launch console":ready==="orbit"?"Orbital link":"Construction site");
    if(resnikSign.dataset.phase!==ready) resnikSign.dataset.phase=ready;
  }

  function beginOrbitalSequence(kind) {
    const from={x:camera.x,y:camera.y,z:viewRise,zoom:viewZoomNow()};
    orbitalSequence={kind,from,locked:camera.locked,calm:motionPreference.matches,age:0,t:0,last:-Infinity};
    cancelGesture(); clearDriveInput(); setInventoryOpen(false);
    path=[]; aim=null; hovered=null; marker=null; resnikRoute.hidden=true; resnikSign.hidden=true;
    canvas.inert=true; controls.inert=true; stage.classList.add("orbital-playing");
    orbitalHud.hidden=false; orbitalSkip.focus({preventScroll:true});
    put(orbitalTitle,kind==="build"?"Resnik Launch Complex":"Resnik-1 · Launch");
    put(orbitalDetail,kind==="build"?"Approaching Split Airport":"Ground control is ready");
  }
  function clearOrbitalSequence() {
    if(!orbitalSequence) return;
    orbitalSequence=null;
    stage.classList.remove("orbital-playing"); orbitalHud.hidden=true;
    canvas.inert=false; controls.inert=false;
  }
  function finishOrbitalSequence() {
    if(!orbitalSequence) return;
    const sequence=orbitalSequence;
    clearOrbitalSequence();
    camera.locked=sequence.locked;
    Object.assign(camera,{x:sequence.from.x,y:sequence.from.y});
    salvage.orbital.phase=sequence.kind==="build"?"ready":"orbit";
    lastDraw=mapStamp=-Infinity;
    updateHud();
    if(sequence.kind==="build") {
      Salvage.tell(salvage,"Resnik-1 is ready. Follow the launch marker to Split Airport.");
      resnikRoute.focus({preventScroll:true});
    } else {
      orbitalUI.survey();
    }
  }
  function stepOrbitalSequence(stamp,dt) {
    const seq=orbitalSequence, build=seq.kind==="build";
    if(seq.hold===undefined) seq.age+=dt; else seq.age=seq.hold;
    const end=build?Orbital.buildTime:Orbital.launchTime;
    const length=seq.calm?(build?5.5:7.4):end;
    if(seq.age>=length) { finishOrbitalSequence(); return; }
    if(!viewport || stamp-seq.last<31) return;
    seq.last=stamp;
    const t=seq.t=seq.calm?(build?(seq.age<1.2?1.7:seq.age<2.8?5.98:seq.age<4.1?11.15:13.45):
      (seq.age<1.4?1.2:seq.age<2.7?5.2:seq.age<4?8.4:seq.age<5.4?11.3:17.4)):seq.age;
    const {ramp}=Orbital;
    const fit=Math.min(viewport.width*.89/(viewport.base*13),viewport.height*.79/(viewport.base*15));
    if(build) {
      seq.build=Orbital.poses("build",t,launchPad);
      const settle=ramp(t,1,3.65), close=ramp(t,6.3,7.25)*(1-ramp(t,12.7,13.8));
      const pull=ramp(t,12.7,14.33), reveal=ramp(t,.45,1.45);
      seq.shot={x:launchPad.x+1.75*(1-settle)+close*.56-.8*pull,
        y:launchPad.y+2.65*(1-settle)+.25*close+1.1*pull,
        z:3.4+2.6*settle+(1.3+ramp(t,9.65,10.45))*close-.55*pull,
        zoom:fit*(.71+.3*settle+.31*close-.16*pull),fade:Math.max(1-reveal,ramp(t,14.07,14.94))};
      if(!seq.calm && t<.45) Object.assign(seq.shot,seq.from,{fade:ramp(t,0,.45)});
      put(orbitalDetail,t<2.6?"Hauling the foundation plates":t<6.55?"Crane setting the service tower":
        t<8.58?"Hoisting the first stage":t<10.25?"Mating the twin boosters":t<12.52?"Lowering Resnik-1 into place":"Pad and flight hardware ready");
      put(orbitalTelemetry,`Assembly ${Math.round(Math.min(1,t/13.2)*100)}%`);
    } else {
      Object.assign(launchVehicle,Orbital.poses("launch",t,launchPad));
      const v=launchVehicle, pull=ramp(t,2.7,3.6);
      // Standing on the pad the vehicle sorts just after it; climbing, it is drawn over everything.
      const low=v.z<9;
      v.sx=launchPad.x+(low?.35:60); v.sy=launchPad.y+(low?.35:60);
      seq.shot={x:v.x-.25*pull,y:v.y+1.4*(1-pull),z:v.z+4.8+pull*1.15,
        zoom:fit*(1.04-.2*pull),space:ramp(t,Orbital3D.T0,Orbital3D.T0+.75),fade:0};
      if(t>.2 && !Orbital3D.ready) Orbital3D.setup(Split,launchPad);
      const tel=Orbital3D.telemetry(t);
      put(orbitalTelemetry,t<2.7?`T−00:0${Math.max(0,Math.ceil(2.7-t))}`:
        `T+${String(Math.floor(tel.clock/60)).padStart(2,"0")}:${String(Math.floor(tel.clock%60)).padStart(2,"0")} · ALT ${tel.alt<10?tel.alt.toFixed(1):Math.round(tel.alt)} km · ${tel.speed.toFixed(1)} km/s`);
      const ev=Orbital3D.events;
      put(orbitalDetail,t<1.65?"Gantry retracting":t<2.7?"Engines igniting":t<4.4?"Liftoff over the Adriatic":
        t<ev.boosters?"Max-Q · Climbing through the cloud deck":t<ev.stage?"Booster separation":t<ev.fairing?"Stage separation · Upper stage ignition":
        t<ev.cutoff?"Fairing jettison · Upper stage burn":t<ev.deploy?"Main engine cutoff · Orbit reached":
        t<14.4?"Resnik-1 released · Solar arrays unfolding":t<16.2?"Dish deployed · Locking onto the Adriatic":"First orbital pass over the Adriatic");
    }
    // Freeze simulation during the shot. The meshes and terrain are the same
    // scene the player walks through, only the timeline and camera are driven.
    viewport.scale=viewport.base*Math.max(minimumZoom,Math.round(seq.shot.zoom*40)/40)/unit;
    follow(); paint();
  }
  function assemblySparks(t) {
    const build=orbitalSequence.build, load=build.load;
    const seam=build.parts.find(part=>t>=part.end && t<part.end+.47);
    if(!load && !seam && t>2.75) return;
    ctx.save();
    for(let i=0;i<24;i++) {
      const k=(t*3.1+noise(i,87))%1, spread=noise(i,39)-.5;
      const sparks=Boolean(seam);
      const [x,y,z]=seam?.to ?? [load?.dx ?? 1.75,load?.dy ?? 1.8,.4];
      const joint=sparks && seam.part==="payload"?7.8:z;
      ctx.globalAlpha=(1-k)*(sparks?.92:.25);
      ctx.fillStyle=sparks?(i%3===0?"#fff1a2":"#ff8f45"):"#e9cc9a";
      const [u,v]=project(launchPad.x+x+(noise(i,61)-.5)*k*2.7,launchPad.y+y+spread*k*1.9,
        joint+k*(sparks?1.8:2.4)-k*k*(sparks?2.4:1.1));
      const size=(sparks?1:1+2*k);
      ctx.fillRect(u,v,world.cellX*size,world.cellY*.55*size);
    }
    ctx.restore();
  }
  // A filled disc built from pixel rows, so smoke and flame keep the game's grain.
  function pixelDisc(x,y,radius,cell) {
    const r=Math.max(cell,radius);
    for(let dy=-r;dy<=r;dy+=cell) {
      const half=Math.sqrt(Math.max(0,r*r-dy*dy));
      if(half<cell*.5) continue;
      ctx.fillRect(Math.round((x-half)/cell)*cell,Math.round((y+dy)/cell)*cell,Math.max(cell,Math.round(half*2/cell)*cell),cell);
    }
  }
  function rocketTrail(v,t) {
    if(!v.thrust) return;
    const cell=Math.max(world.cellX,1/viewport.scale)*1.6;
    const ground=Works.clamp((t-1.9)*1.7)*(1-Orbital.ramp(t,3.6,4.3));
    ctx.save();
    // Scorched glow on the pad.
    if(ground>.03) {
      const [x,y]=project(launchPad.x,launchPad.y,1.12);
      const pool=ctx.createRadialGradient(x,y,1,x,y,unit*2.6);
      pool.addColorStop(0,"#ffba5cb0"); pool.addColorStop(.6,"#ff9a3c46"); pool.addColorStop(1,"#ffae6400");
      ctx.globalAlpha=ground; ctx.fillStyle=pool;
      ctx.beginPath(); ctx.ellipse(x,y,unit*2.6,unit*1.5,0,0,Math.PI*2); ctx.fill();
    }
    // Billows of exhaust roll out of the flame trench and climb: hot and orange at the root, then grey and white.
    if(ground>.03) {
      ctx.globalAlpha=1;
      for(let i=0;i<64;i++) {
        const k=(t*.55+noise(i,47))%1, a=noise(i,91)*Math.PI*2, reach=(1.2+k*(7+noise(i,8)*7))*(i%3?1:.7);
        const px=launchPad.x+Math.cos(a)*reach, py=launchPad.y+Math.sin(a)*reach*.8;
        const [x,y]=project(px,py,.5+k*(1.6+noise(i,12)*2.4));
        const alpha=(1-k)*Math.min(1,k*5)*ground;
        if(alpha<.04) continue;
        const heat=Math.max(0,1-k*3.2);
        ctx.globalAlpha=alpha*.86;
        ctx.fillStyle=heat>.55?"#f2a65c":heat>.2?"#d9ab7c":k<.55?"#b8b4a9":"#e3e3da";
        pixelDisc(x,y,(.34+k*1.45)*unit,cell);
        ctx.globalAlpha=alpha*.45; ctx.fillStyle="#8e9892";
        pixelDisc(x+unit*.18,y+unit*.12,(.26+k*1.1)*unit,cell);
      }
    }
    // The flame itself: rows of hot pixels, white at the nozzle and red at the tip.
    const [bx,by]=project(v.x,v.y,v.z+1.05);
    const len=4.8*v.thrust*(.92+.08*Math.sin(t*61)+.04*Math.sin(t*97)), rows=14, width=unit*.5*(.7+v.thrust*.3);
    const [tx,ty]=project(v.x-v.tilt*4,v.y,v.z+1.05-len);
    for(let i=0;i<rows;i++) {
      const f=i/rows, cx=bx+(tx-bx)*f, cy=by+(ty-by)*f, nextY=by+(ty-by)*(i+1)/rows;
      const half=width*Math.pow(1-f,.85)*(1+.12*Math.sin(t*70+i*1.7));
      ctx.globalAlpha=.9*(1-f*.35);
      ctx.fillStyle=f<.14?"#fff8de":f<.38?"#ffd27a":f<.68?"#f2872f":"#b8431f";
      ctx.fillRect(Math.round((cx-half)/cell)*cell,Math.round(cy/cell)*cell,Math.max(cell,Math.round(half*2/cell)*cell),Math.max(cell,nextY-cy+cell*.5));
      if(f<.5) { ctx.globalAlpha=.9; ctx.fillStyle="#fff6d8"; const inner=half*.38; ctx.fillRect(Math.round((cx-inner)/cell)*cell,Math.round(cy/cell)*cell,Math.max(cell,Math.round(inner*2/cell)*cell),Math.max(cell,nextY-cy+cell*.5)); }
    }
    ctx.restore();
  }
  function paintOrbitalOverlay() {
    const {width,height,dpr}=viewport, {shot,t}=orbitalSequence;
    ctx.save(); ctx.setTransform(dpr,0,0,dpr,0,0);
    if(shot.space) {
      ctx.globalAlpha=shot.space;
      Orbital3D.paint(ctx,width,height,t,Split,launchPad,orbitalSequence.calm);
      ctx.globalAlpha=1;
    }
    if(orbitalSequence.kind==="launch") {
      // A flash of exhaust hides the cut from the pad to the chase camera.
      const flash=Math.max(0,1-Math.abs(t-3.7)/.65);
      if(flash>.01) { ctx.globalAlpha=flash*.78; ctx.fillStyle="#ffe6b8"; ctx.fillRect(0,0,width,height); ctx.globalAlpha=1; }
    }
    if(shot.fade) {
      ctx.globalAlpha=shot.fade; ctx.fillStyle="#0d1d25"; ctx.fillRect(0,0,width,height);
    }
    ctx.restore();
  }
  const salvageUI=SalvageUI.mount({
    ascii:{raster,buffer,paintFigure},
    state:()=>salvage, works:()=>works, boat:()=>voyage.great, bag:()=>battle.items,
    realm:()=>Boolean(salvage.realmEntered), route:routeSalvage, surface:salvageSurface, trade:tradeWithMate,
    order:(design,outfit)=>{ if(onFoot() && works.order(design,outfit)) takeCrane(); },
    rebuild:(design,outfit)=>{ if(Salvage.gap(player,Works.booth)<3) rebuildExplorer(design,outfit); updateHud(); },
    collect:()=>Salvage.action(salvage,battle.items), ascend:()=>Salvage.surface(salvage),
    buyUpgrade:id=>onFoot() && Salvage.gap(player,Works.booth)<2.2 && Salvage.buy(salvage,id,voyage.great),
    buyOrbital:()=>{
      if(!onFoot() || Salvage.gap(player,Works.booth)>3 || !Orbital.purchase(salvage,voyage.great)) return;
      cancelGesture(); path=[]; marker=null; battle.target=null; armThrow(false); armTeleport(false);
      salvage.noticeTime=0;
      beginOrbitalSequence("build");
    },
    orbitalChart:openOrbitalChart,
    ping:()=>{
      if(!inventoryPanel.hidden || !Orbital.ping(salvage)) return;
      const count=salvage.dive.echoes.length;
      Salvage.tell(salvage,count?`X-ray locked onto ${count} ${count===1?"find":"finds"}.`:"No X-ray returns in range. Move closer to the wreck.");
    },
    inventory:()=>setInventoryOpen(inventoryPanel.hidden)
  });
  const marketUI=MarketUI.mount({state:()=>salvage,bag:()=>battle.items,
    sold:total=>{ Salvage.tell(salvage,"Sold for €"+total.toLocaleString("en-GB")); lastHud=""; }});

  function nearCementara() {
    return area===Split && !ship.afloat && !car.occupied && !flight && !finished && !expandedMap && Cementara.inYard(player);
  }
  function updateCementara() {
    cementTask.hidden=!nearCementara();
    if(cementTask.hidden) return;
    const standing=cementStanding(), job=standing && cement.task(player);
    const collecting=cement.collected<Cementara.parts.length;
    const hint=!standing?"The cement works have collapsed.":cement.startedAt!==null?
      "The works are running. Iron added to your bag.":collecting?
      `Find the replacement parts in the yard (${cement.collected}/${Cementara.parts.length}).`:
      `Fit the parts at the control bench (${cement.installed}/${Cementara.parts.length}).`;
    if(cementHint.textContent!==hint) cementHint.textContent=hint;
    cementAction.hidden=!job;
    if(!job) return;
    const part=job.part.name.toLowerCase();
    const label=collecting?(job.ready?"Pick up "+part:"Walk to "+part):
      job.ready?"Fit "+part:"Walk to control bench";
    if(cementAction.textContent!==label) cementAction.textContent=label;
    cementAction.title=job.ready?label+" (F)":label;
  }
  function useCementara(walk=false) {
    if(!nearCementara() || !cementStanding()) return false;
    const job=cement.task(player);
    if(!job) return false;
    if(!job.ready) return walk && moveTo(job.target);
    const result=cement.use(player,battle.items,time);
    if(result==="online") fight.effect("pickup",player,1.6,{item:"iron"});
    path=[];marker=null;
    updateHud();
    return true;
  }
  cementAction.addEventListener("click",()=>{
    if(useCementara(true)) canvas.focus({preventScroll:true});
  });
  boatAction.addEventListener("click",()=>operateVehicle());
  function moveTo(destination, chasing=false) {
    if (hole.dead || AirResponse.piloted) return false;
    if(car.occupied) {
      if(car.tank) return false;
      const ok=drive.driveTo(destination,false,parkedObstacles());
      if(ok) {marker={...car.route.at(-1) || destination,time};mapStamp=-Infinity;}
      return ok;
    }
    if(ship.afloat)return steer(destination);
    boarding=false;sailAfterBoard=null;walkAfterLanding=null;
    if(area===Split && destination && localPort(player)!==localPort(destination))return false;
    if (!destination) return false;
    destination=area.standingPoint(destination);
    if (!destination) return false;
    if (battle.beam) return false;
    const route=MapWaypoint.landRoute(area,player,destination);
    if(!route) return false;
    path=route;
    if (!chasing) battle.target=null;
    marker={...destination,time};
    hovered=null;
    lastDraw=-Infinity;
    return true;
  }

  // Each surviving glyph paints a one-cell outline. Prefer the frontmost
  // painted body, then the closest outline within a small pointer allowance.
  function enemyAt(event) {
    const rect=canvas.getBoundingClientRect();
    const px=(event.clientX-rect.left-viewport.dx)/viewport.scale;
    const py=(event.clientY-rect.top-viewport.dy)/viewport.scale;
    const padding=Math.min(10,(event.pointerType==="touch" ? 9 : 5)/viewport.scale);
    let bestDistance=Infinity, nearest=null;
    for (let i=paintedActors.length-1;i>=0;i--) {
      const {actor,ox,oy,grid,glyphs}=paintedActors[i];
      if (actor!==player && !actor.drivable && !actor.hp && !actor.salvageNpc) continue;
      const x=px-ox, y=py-oy;
      const firstCol=Math.max(0,Math.floor((x-padding)/grid.cellX)-1);
      const lastCol=Math.min(grid.columns-1,Math.floor((x+padding)/grid.cellX)+1);
      const firstRow=Math.max(0,Math.floor((y-padding)/grid.cellY)-1);
      const lastRow=Math.min(grid.rows-1,Math.floor((y+padding)/grid.cellY)+1);
      for (let row=firstRow;row<=lastRow;row++) {
        for (let col=firstCol;col<=lastCol;col++) {
          if (!glyphs[row*grid.columns+col]) continue;
          const dx=Math.max(0,(col-1)*grid.cellX-x,x-(col+2)*grid.cellX);
          const dy=Math.max(0,(row-1)*grid.cellY-y,y-(row+2)*grid.cellY);
          const distance=dx*dx+dy*dy;
          if (distance===0) return actor===player ? null : actor;
          if (actor!==player && distance<=padding*padding && distance<bestDistance) {
            nearest=actor;
            bestDistance=distance;
          }
        }
      }
    }
    // The monster has its own picture.
    const L=colossusLayer;
    if(!nearest && L && monsterHere() && !bout.proxy.inert) {
      const col=Math.floor((px-L.ox)/colossusCell.x), row=Math.floor((py-L.oy)/colossusCell.y);
      if(col>=0 && row>=0 && col<L.columns && row<L.rows && L.glyphs[row*L.columns+col]) return bout.proxy;
    }
    return nearest;
  }

  // Touch has no hover, so Rift Step is two taps: the button arms it, then a tap
  // on the street view or the map picks where to land, zoomed out or panned as
  // you like. The button again (or any other ability) cancels.
  let teleportArmed=false, tntArmed=false, lastButtonPointer="mouse";
  function armThrow(on) {
    if(on && teleportArmed) armTeleport(false);
    const changed=on!==tntArmed;
    tntArmed=on;
    for(const button of [skillButtons.tnt.button,driveTnt]) {
      button.classList.toggle("armed",on);
      button.setAttribute("aria-pressed",String(on));
    }
    canvas.style.cursor=on?"crosshair":"default";
    // Small screens clear the mini map and hint away from the circle.
    canvas.parentElement.classList.toggle("throwing",on);
    lastHud="";
    if(!changed || !viewport) return;
    // Centre on the thrower and show the new view at once, so the next tap
    // lands where it looks.
    if(on && !camera.locked && lastButtonPointer!=="key") setCameraLocked(true);
    viewport.scale=viewport.base*viewZoomNow()/unit;
    follow();
    lastDraw=-Infinity;
  }
  function armTeleport(on) {
    if(on && tntArmed) armThrow(false);
    teleportArmed=on;
    skillButtons.teleport.button.classList.toggle("armed",on);
    skillButtons.teleport.button.setAttribute("aria-pressed",String(on));
    canvas.style.cursor=on?"crosshair":"default";
    lastHud="";
  }
  // Land where the armed tap points. A spot that will not do leaves it armed.
  function riftTo(point) {
    // Rift Step crosses the water: it lands on any open ground, islands included.
    if(!fight.cast("teleport",point)) { marker={...point,time,blocked:true}; lastDraw=-Infinity; return; }
    armTeleport(false);
    path=[]; marker=null; battle.target=null; boarding=false;
    setMapExpanded(false);
    setCameraLocked(true);
    updateHud();
    canvas.focus({preventScroll:true});
  }
  function issuePointerOrder(event) {
    canvas.focus({ preventScroll: true });
    if(car.occupied && car.tank) {
      const bounds=canvas.getBoundingClientRect();
      aimMouse={x:event.clientX-bounds.left,y:event.clientY-bounds.top};
      const point=unproject(aimMouse.x,aimMouse.y);
      fireCannon(Math.atan2(point.y-car.y,point.x-car.x));
      return;
    }
    if (tntArmed) {
      const bounds=canvas.getBoundingClientRect();
      let point=aimAt(event.clientX-bounds.left,event.clientY-bounds.top);
      const from=thrower();
      // A mouse throws where the arc ends.
      if (event.pointerType==="mouse") {
        point=withinReach(point);
        if (throwCharge(point)) armThrow(false);
        return;
      }
      // Outside the circle nothing is thrown and it stays armed.
      if (Math.hypot(point.x-from.x,point.y-from.y)>throwRange+.25) {
        marker={...point,time,blocked:true};
        lastDraw=-Infinity;
        return;
      }
      armThrow(false);
      throwCharge(point);
      return;
    }
    if (teleportArmed) {
      const bounds=canvas.getBoundingClientRect();
      riftTo(groundHit(event.clientX-bounds.left,event.clientY-bounds.top));
      return;
    }
    if (expandedMap) setMapExpanded(false);
    if(car.occupied) {
      const destination=pointerTarget(event);
      if(!moveTo(destination) && destination) marker={...destination,time,blocked:true};
      return;
    }
    // A tap or click while the beam runs only steers it.
    if(battle.beam) {
      const bounds=canvas.getBoundingClientRect();
      fight.aimBeam(beamSpot(event.clientX-bounds.left,event.clientY-bounds.top));
      return;
    }
    if(!ship.afloat && !AirResponse.piloted) {
      const bounds=canvas.getBoundingClientRect();
      const x=event.clientX-bounds.left,y=event.clientY-bounds.top;
      const guide=interactionLights.findLast(p=>Math.hypot(x-p.x,y-p.y)<13);
      if(guide) {
        if(guide.act && Salvage.gap(player,guide.point)<3 && guide.act()) return;
        const destination=area.standingPoint(guide.point) ?? guide.point;
        if(moveTo(destination)) return;
      }
    }
    const enemy=enemyAt(event);
    if(enemy===mate && onFoot()) { if(!talkToMate()) moveTo(mate); return; }
    if(enemy?.vendor && !ship.afloat && !car.occupied) { if(!talkToDealer()) moveTo(enemy); return; }
    if(enemy?.drivable && !ship.afloat) {
      if(drive.nearby(player,enemy)) operateVehicle(enemy);
      else moveTo(drive.doors(roadObstacles(),enemy)[0]);
      return;
    }
    if(enemy===voyage.cruise && !ship.cruise && voyage.cruise.berth) {
      if(voyage.canTransfer()) operateVehicle();
      else if(ship.afloat) steer(voyage.cruise.berth.tender);
      else if(voyage.cruise.port) requestBoard(null,voyage.cruise);
      else requestBoard(voyage.cruise.berth.tender,voyage.boat);
      return;
    }
    if(ship.afloat){
      const bounds=canvas.getBoundingClientRect(), x=event.clientX-bounds.left, y=event.clientY-bounds.top;
      if(area===Split && liner.under(z=>unproject(x,y,z)) && voyage.setCourse({x:Liner.pontoon.x,y:Liner.pontoon.y+1})) { marker=null; mapStamp=-Infinity; }
      // Too big to nose in by hand: a click ashore sends her round to the berth there.
      else if(!berthExplorer(groundHit(x,y))) steer(pointerTarget(event));
      return;
    }
    if(enemy?.maritime){requestBoard(null,enemy);return;}
    // The great ship is painted by the yard view, so she is not among the clickable actors.
    if(area===Split && !car.occupied && voyage.great.launched && !voyage.great.sink) {
      const bounds=canvas.getBoundingClientRect(), u=event.clientX-bounds.left, v=event.clientY-bounds.top;
      const at=unproject(u,v);
      if(gangwayAt(u,v) || Sailing.distance(at,voyage.great)<8) { requestBoard(null,voyage.great); return; }
    }
    if (enemy?.dormant) { moveTo(enemy.approach); return; }
    if (enemy) {
      lastDraw=-Infinity;
      battle.target=enemy; chaseTimer=0; marker=null; aim=null;
      pursue(0);
      return;
    }
    const destination=pointerTarget(event);
    if (moveTo(destination)) aim=destination;
    else {
      const bounds=canvas.getBoundingClientRect();
      marker={...unproject(event.clientX-bounds.left,event.clientY-bounds.top),time,blocked:true};
      lastDraw=-Infinity;
    }
  }

  function cancelGesture() {
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    drag=null;
    edge={x:0,y:0};
    canvas.style.cursor="default";
  }

  canvas.addEventListener("pointerdown",event=>{
    if (!viewport || finished || drag || event.button>2 || salvage.phase!=="deck") return;
    event.preventDefault();
    if (event.button===1 || event.pointerType==="touch") {
      canvas.focus({preventScroll:true});
      const panning=event.button===1;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,panning};
      edge={x:0,y:0};
      // The beam swings towards a finger as soon as it lands.
      if (battle.beam && event.pointerType==="touch") {
        const bounds=canvas.getBoundingClientRect();
        fight.aimBeam(beamSpot(event.clientX-bounds.left,event.clientY-bounds.top));
      }
      canvas.setPointerCapture(event.pointerId);
      if (panning) { setCameraLocked(false); canvas.style.cursor="grabbing"; }
      return;
    }
    // An armed stick takes the left click too, instead of moving the camera.
    if(event.button===0 && event.pointerType!=="pen" && !tntArmed && !(car.occupied && car.tank)) {
      const bounds=canvas.getBoundingClientRect();
      const point=groundHit(event.clientX-bounds.left,event.clientY-bounds.top);
      if(onMap(point.x,point.y,area)) scoutPoint(point);
    } else issuePointerOrder(event);
  });

  canvas.addEventListener("pointerup",event=>{
    if (!drag || drag.id!==event.pointerId) return;
    const tap=!drag.panning && !finished;
    cancelGesture();
    if (tap) issuePointerOrder(event);
  });
  canvas.addEventListener("pointercancel",cancelGesture);
  canvas.addEventListener("lostpointercapture",event=>{
    if (drag?.id===event.pointerId) cancelGesture();
  });
  window.addEventListener("blur",cancelGesture);

  canvas.addEventListener("pointermove", event => {
    if (!viewport || finished || expandedMap) return;
    // A finger dragged during the beam steers it instead of panning.
    if (battle.beam && event.pointerType==="touch") {
      const bounds=canvas.getBoundingClientRect();
      fight.aimBeam(beamSpot(event.clientX-bounds.left,event.clientY-bounds.top));
      return;
    }
    if (drag && drag.id===event.pointerId) {
      const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
      if (!drag.panning && Math.hypot(dx,dy)<7) return;
      drag.panning=true;
      panCamera(-dx,-dy);
      drag.x=event.clientX; drag.y=event.clientY;
      canvas.style.cursor="grabbing";
      lastDraw=-Infinity;
      return;
    }
    if (event.pointerType === "touch") return;
    if (event.pointerType === "mouse") {
      const bounds=canvas.getBoundingClientRect();
      aimMouse={x:event.clientX-bounds.left,y:event.clientY-bounds.top};
      if (tntArmed) lastDraw=-Infinity;
    }
    aim=pointerTarget(event);
    hovered=aim;
    {
      const bounds=canvas.getBoundingClientRect();
      throwAim=groundHit(event.clientX-bounds.left,event.clientY-bounds.top);
    }
    canvas.style.cursor = tntArmed ? "crosshair" : enemyAt(event) ? "pointer" : aim ? "crosshair" : "default";
  });
  canvas.addEventListener("pointerleave", () => { hovered = null; aim=null; throwAim=null; aimMouse=null; });
  document.addEventListener("pointermove",event=>{
    if (!viewport || finished || expandedMap || wardrobe.open || drag || event.pointerType!=="mouse") return;
    const edgeWidth=20;
    const component=(p,length)=>p<edgeWidth ? -(1-p/edgeWidth) :
      p>length-edgeWidth ? 1-(length-p)/edgeWidth : 0;
    const ex=component(event.clientX,document.documentElement.clientWidth);
    const ey=component(event.clientY,document.documentElement.clientHeight);
    if (!ex && !ey) ignoreEdge=false;
    if (!ignoreEdge && (ex || ey) && camera.locked) setCameraLocked(false);
    edge=ignoreEdge ? {x:0,y:0} : {x:ex,y:ey};
  });
  document.documentElement.addEventListener("pointerleave",()=>{ edge={x:0,y:0}; });
  canvas.addEventListener("contextmenu", event => event.preventDefault());

  function updateCameraZoom() {
    const value=explorerView()?explorerCameraZoom():zoom;
    const percent=Math.round(value*100)+"%";
    zoomLabel.textContent="ZOOM "+percent;
    cameraZoomValue.value=percent;
    cameraZoomOut.disabled=value<=minimumZoom;
    cameraZoomIn.disabled=value>=maximumZoom;
  }

  function changeCameraZoom(step) {
    if (!viewport || finished || flight || rift || reveal || expandedMap || journey.holding()) return;
    if (area===RomanSplit && risen && vista>.05) {
      // Start from what is on screen, so the step never jumps.
      zoom=Math.max(minimumZoom,Math.min(maximumZoom,Math.round(viewZoomNow()*10)/10));
      vistaOn=false; vista=0; updateCameraZoom(); lastDraw=-Infinity;
    }
    const explorer=explorerView(), current=explorer?explorerCameraZoom():zoom;
    const next=Math.min(maximumZoom,Math.max(minimumZoom,Math.round((current+step*.1)*10)/10));
    if(next===current) return;
    if(explorer) explorerZoom=next;
    else zoom=next;
    mapStamp=-Infinity;
    hovered = null;
    updateCameraZoom();
    lastDraw = -Infinity;
  }

  cameraZoomOut.addEventListener("click",()=>changeCameraZoom(-1));
  cameraZoomIn.addEventListener("click",()=>changeCameraZoom(1));
  canvas.addEventListener("wheel", event => {
    if (!viewport || finished || event.ctrlKey || event.metaKey || event.deltaY === 0) return;
    event.preventDefault();
    changeCameraZoom(-Math.sign(event.deltaY));
  }, { passive: false });

  function sizeMap() {
    const width=minimap.parentElement.clientWidth;
    if(!width) return;
    const height=Math.round(expandedMap?Math.min(520,viewport.height*.57,width*.93):width*.70);
    if(minimap.width!==width) minimap.width=width;
    if(minimap.height!==height) minimap.height=height;
  }

  function updateMapHelp() {
    const hint=AirResponse.piloted?"Left-click to scout · Fly manually":
      car.occupied && car.tank?"Click to set a waypoint · WASD or arrows drive":
      phoneZoom.matches?"Drag to pan · Tap to set a waypoint":
      "Click to set a waypoint · Shift-click to scout · Right-click to travel";
    if(mapHelp.textContent!==hint) mapHelp.textContent=hint;
  }

  function changeMapZoom(step,anchor={x:minimap.width/2,y:minimap.height/2}) {
    const {left,top,size}=mapLayout();
    const fit=mapFitScale();
    const next=step>0?chartScales.find(scale=>scale>size+.001)
      :chartScales.findLast(scale=>scale<size-.001) ?? fit;
    if(next===undefined) return;
    mapScale=Math.max(fit,next);
    if(mapScale===size) return;
    mapCenter={x:(anchor.x-left)/size+(minimap.width/2-anchor.x)/mapScale,
      y:(anchor.y-top)/size+(minimap.height/2-anchor.y)/mapScale};
    drawMinimap();
  }

  mapZoomIn.addEventListener("click",()=>changeMapZoom(1));
  mapZoomOut.addEventListener("click",()=>changeMapZoom(-1));

  function setMapExpanded(open) {
    if(open && flight) return;
    const changed=expandedMap!==open;
    expandedMap=open;
    mapPanel.classList.toggle("expanded",open);
    if(changed) sizeMap();
    if(open && changed) {
      clearDriveInput();
      refreshChartDestinations();
      updateMapHelp();
    }
    drawMinimap();
    if(!open) endMapGesture();
    edge={x:0,y:0};
    updateMapHelp();
    updateMapAction();
    mapToggle.setAttribute("aria-expanded",String(open));
    mapToggle.setAttribute("aria-label",(open?"Close ":"Expand ")+area.mapName.toLowerCase());
  }

  for (const [id,{button}] of Object.entries(skillButtons)) {
    const ability=Combat.abilities[id];
    button.title=ability.name+" ("+ability.key+") · "+ability.description;
    button.addEventListener("pointerdown",event=>{ lastButtonPointer=event.pointerType; });
    button.addEventListener("click",() => {
      if (id==="teleport" && (lastButtonPointer==="touch" || lastButtonPointer==="pen" || teleportArmed)) {
        if (!teleportArmed && !button.disabled && !finished && !ship.afloat && !car.occupied) armTeleport(true);
        else armTeleport(false);
        canvas.focus({preventScroll:true});
        return;
      }
      if (teleportArmed) armTeleport(false);
      if (id==="tnt") {
        // The button arms a throw; the next tap or click picks where.
        armThrow(!tntArmed && canThrow() && !car.occupied);
        return;
      }
      if (tntArmed) armThrow(false);
      useAbility(id);
      if (!finished) canvas.focus({preventScroll:true});
    });
  }
  function updateMapAction(){
    const site=sites[destinations.selectedIndex];
    const submit=document.querySelector("#city-directions button");
    submit.disabled=!site;
    if(!site || AirResponse.piloted || car.occupied && car.tank || site.scoutOnly || site.vehicle?.wrecked ||
        car.occupied && (site.sea || site.berth || site.vessel)) {
      submit.textContent="Show on map";
      return;
    }
    if(car.occupied) {submit.textContent="Drive to road nearby";return;}
    const bySea=area===Split && (ship.afloat || site?.salvageSite || site?.sea || site?.berth || (site && localPort(siteTarget(site))!==localPort(player)));
    submit.textContent=bySea?(ship.afloat?"Sail here":"Board and sail"):site.vehicle?"Walk to vehicle":"Walk here";
  }
  destinations.addEventListener("change",()=>{
    updateMapAction();
    const site=sites[destinations.selectedIndex];
    if(!site) return;
    const point=sitePoint(site);
    if(!onMap(point.x,point.y,mapLayout())) mapCenter={x:point.x,y:point.y};
    drawMinimap();
  });
  document.querySelector("#city-directions").addEventListener("submit",event=>{
    event.preventDefault();
    if(finished || salvage.phase!=="deck") return;
    const site=sites[destinations.selectedIndex];
    if(!site) return;
    if(AirResponse.piloted || car.occupied && car.tank || site.scoutOnly || site.vehicle?.wrecked || car.occupied && (site.sea || site.berth || site.vessel)) {
      mapCenter={...sitePoint(site)};
      drawMinimap();
      return;
    }
    const point=siteTarget(site);
    setCameraLocked(true); setMapExpanded(false);
    if(area!==Split) {
      moveTo(point);
      canvas.focus({preventScroll:true});
      return;
    }
    if(site.marketDealer) { routeSalvage("ana"); return; }
    if(site.salvageSite || site.salvageMate) {
      routeSalvage(site.salvageMate?"mate":site.salvageSite);
      return;
    }
    if(ship===voyage.great && ship.afloat && site.port) { routeExplorer(site.port.land); return; }
    const berth=site.berth;
    const goal=berth?(ship.cruise?berth.water:berth.tender):site.sea?Sailing.wreck:site.port?.water;
    if(ship.cruise && site.port && (ship.afloat || localPort(player)!==site.port)) {
      walkAfterLanding=null;
      if(ship.afloat) voyage.sailToLand(site.port.land);
      else requestBoard(site.port.land);
      canvas.focus({preventScroll:true});return;
    }
    if(car.occupied) {
      if(drive.driveTo(point,true,parkedObstacles())) marker={...car.route.at(-1) || point,time};
      else marker={...point,time,blocked:true};
    }else if(goal && (ship.afloat || site.sea || site.berth || localPort(point)!==localPort(player))) {
      if (ship.afloat) { walkAfterLanding=null; voyage.setCourse(goal); }
      else requestBoard(goal);
    }else if(!ship.afloat && localPort(player)!==localPort(point)) {
      if(requestBoard())walkAfterLanding=point;
    }else if(ship.afloat) routeExplorer(point);
    else moveTo(point);
    canvas.focus({preventScroll:true});
  });
  cameraButton.addEventListener("click",()=>{
    cancelGesture();
    setCameraLocked(!camera.locked);
    setMapExpanded(false);
    canvas.focus({preventScroll:true});
  });
  function mapPixel(event) {
    const rect=minimap.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*minimap.width/rect.width,
      y:(event.clientY-rect.top)*minimap.height/rect.height};
  }

  function chooseMapPoint(pixel,scout,pin=false) {
    const layout=mapLayout();
    const {size,left,top}=layout;
    const worldX=(pixel.x-left)/size, worldY=(pixel.y-top)/size;
    if(!onMap(worldX,worldY,layout) || !onMap(worldX,worldY,area)) return;
    if (teleportArmed && !scout) { riftTo({x:worldX,y:worldY}); return; }
    const point={x:worldX,y:worldY};
    if(pin || car.occupied && car.tank && !scout) {
      waypoint={area,point};
      drawMinimap();
      return;
    }
    if(scout) {
      scoutPoint(point);
      return;
    } else {
      if(flight || AirResponse.piloted || works.operating || salvage.phase!=="deck") return;
      setMapExpanded(false);
      setCameraLocked(true);
      let ok=false;
      if(car.occupied) {
        ok=drive.driveTo(point,true,parkedObstacles());
        if(ok) marker={...car.route.at(-1) || point,time};
      } else if(area!==Split) ok=moveTo(point);
      else {
        const water=area.tile(Math.floor(point.x),Math.floor(point.y))==="~";
        if(ship.afloat) {
          const goal=ship===voyage.boat && Sailing.distance(point,voyage.cruise)<3?voyage.cruise.berth?.tender:point;
          if(water) {
            walkAfterLanding=null;
            ok=ship.aground?steer(goal):Boolean(goal && voyage.setCourse(goal));
          } else ok=routeExplorer(point);
        } else if(water) ok=requestBoard(point);
        else if(localPort(player)!==localPort(point)) {
          ok=requestBoard();
          if(ok) walkAfterLanding=point;
        } else ok=moveTo(point);
      }
      if(!ok) marker={...point,time,blocked:true};
      mapStamp=lastDraw=-Infinity;
    }
    canvas.focus({preventScroll:true});
  }

  function endMapGesture() {
    if(!mapGesture) return;
    const id=mapGesture.id;
    mapGesture=null;
    minimap.removeAttribute("data-dragging");
    if(minimap.hasPointerCapture(id)) minimap.releasePointerCapture(id);
  }

  minimap.addEventListener("contextmenu",event=>event.preventDefault());
  minimap.addEventListener("wheel",event=>{
    if(!event.deltaY || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    changeMapZoom(event.deltaY<0?1:-1,mapPixel(event));
  },{passive:false});
  mapToggle.addEventListener("click",()=>setMapExpanded(!expandedMap));
  document.querySelector("#waypoint-clear").addEventListener("click",()=>{
    waypoint=null;
    drawMinimap();
    mapToggle.focus();
  });
  minimap.addEventListener("pointerdown",event=>{
    if(finished || mapGesture || ![0,2].includes(event.button)) return;
    event.preventDefault();
    const pixel=mapPixel(event);
    if(event.button===2) { chooseMapPoint(pixel,false); return; }
    const touch=event.pointerType==="touch" || event.pointerType==="pen";
    const pin=expandedMap && !event.shiftKey && !teleportArmed && !AirResponse.piloted;
    const scout=!pin && (!touch || event.shiftKey || AirResponse.piloted);
    const {west,north,width,height,size}=mapLayout();
    mapGesture={id:event.pointerId,start:pixel,x:west+width/2,y:north+height/2,size,scout,pin,dragging:false};
    if(event.isTrusted) minimap.setPointerCapture(event.pointerId);
  });
  minimap.addEventListener("pointermove",event=>{
    if(mapGesture?.id!==event.pointerId) return;
    const pixel=mapPixel(event);
    const dx=pixel.x-mapGesture.start.x, dy=pixel.y-mapGesture.start.y;
    if(!mapGesture.dragging && Math.hypot(dx,dy)<5) return;
    mapGesture.dragging=true;
    if(!expandedMap) return;
    minimap.setAttribute("data-dragging","");
    mapCenter={x:mapGesture.x-dx/mapGesture.size,y:mapGesture.y-dy/mapGesture.size};
    drawMinimap();
  });
  minimap.addEventListener("pointerup",event=>{
    if(mapGesture?.id!==event.pointerId) return;
    const {dragging,scout,pin}=mapGesture;
    endMapGesture();
    if(!dragging) chooseMapPoint(mapPixel(event),scout,pin);
  });
  minimap.addEventListener("pointercancel",endMapGesture);
  minimap.addEventListener("lostpointercapture",endMapGesture);
  minimap.addEventListener("pointerleave",()=>{
    if(mapGesture && !minimap.hasPointerCapture(mapGesture.id)) endMapGesture();
  });

  const keyboardMoves = {
    ArrowUp: [[-1, -1], [0, -1], [-1, 0]],
    ArrowDown: [[1, 1], [0, 1], [1, 0]],
    ArrowLeft: [[-1, 1], [-1, 0], [0, 1]],
    ArrowRight: [[1, -1], [1, 0], [0, -1]]
  };
  const pilotKeys={ArrowUp:"forward",KeyW:"forward",ArrowDown:"back",KeyS:"back",
    ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",
    KeyR:"rise",PageUp:"rise",KeyC:"sink",PageDown:"sink"};
  document.addEventListener("keyup",event=>pilotInputs.delete(event.code));
  function clearPilotStick() {
    const id=touchPilot.id;
    Object.assign(touchPilot,{id:null,thrust:0,heading:null,lift:0});
    if(id!==null && heliTouch.hasPointerCapture(id)) heliTouch.releasePointerCapture(id);
    heliTouch.removeAttribute("data-lift");
    heliStick.style.removeProperty("--stick-x");
    heliStick.style.removeProperty("--stick-y");
  }

  function movePilotStick(event) {
    if(touchPilot.id!==event.pointerId) return;
    const rail=heliLift.getBoundingClientRect(), stick=heliStick.getBoundingClientRect();
    const overRail=event.clientX>=rail.left;
    const radius=Math.min(stick.width,stick.height)*.38;
    const dx=(event.clientX-stick.left-stick.width*.5)/radius;
    const dy=(event.clientY-stick.top-stick.height*.5)/radius;
    const length=Math.max(1,Math.hypot(dx,dy));
    const u=overRail?0:dx/length, v=overRail?0:dy/length;
    const strength=Math.max(0,Math.min(1,(Math.hypot(u,v)-.10)/.73));
    const x=u*axisX+v*axisY/slope, y=-u*axisY+v*axisX/slope;
    touchPilot.thrust=strength;
    touchPilot.heading=strength>0?Math.atan2(y,x):null;
    touchPilot.lift=overRail?(event.clientY<rail.top+rail.height*.5?1:-1):0;
    heliTouch.dataset.lift=String(touchPilot.lift);
    heliStick.style.setProperty("--stick-x",`${u*radius*.94}px`);
    heliStick.style.setProperty("--stick-y",`${v*radius*.94}px`);
  }
  heliTouch.addEventListener("pointerdown",event=>{
    if(touchPilot.id!==null || !AirResponse.piloted || finished || expandedMap) return;
    event.preventDefault();
    touchPilot.id=event.pointerId;
    heliTouch.setPointerCapture(event.pointerId);
    movePilotStick(event);
  });
  heliTouch.addEventListener("pointermove",movePilotStick);
  for(const type of ["pointerup","pointercancel","lostpointercapture"])
    heliTouch.addEventListener(type,event=>{ if(event.pointerId===touchPilot.id) clearPilotStick(); });
  for(const button of heliControls.querySelectorAll("[data-air-control]")) {
    const pointerKey=event=>"pointer"+event.pointerId;
    button.addEventListener("pointerdown",event=>{
      if(!AirResponse.piloted || finished || expandedMap) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pilotInputs.set(pointerKey(event),button.dataset.airControl);
    });
    for(const type of ["pointerup","pointercancel","lostpointercapture"])
      button.addEventListener(type,event=>pilotInputs.delete(pointerKey(event)));
  }

  const tankKeys={KeyW:"gas",KeyS:"reverse",KeyA:"left",KeyD:"right",ArrowUp:"gas",
    ArrowDown:"reverse",ArrowLeft:"left",ArrowRight:"right"};
  const drivingKeys={...tankKeys,ShiftLeft:"boost",ShiftRight:"boost"};
  document.addEventListener("keyup",event=>driveInputs.delete(event.code));
  function holdDriveInput(key,control) {
    if(driveInputs.get(key)===control) return;
    driveInputs.set(key,control);
    // Retain quick taps that start and end between simulation frames.
    pressedDriveInputs.set(key,control);
    lastDraw=-Infinity;
  }
  function stepDriving(dt) {
    const held=new Set(driveInputs.values()), pressed=new Set(pressedDriveInputs.values());
    const stick=driveStick.id!==null && (driveStick.throttle || driveStick.steer) ? driveStick : pressedDriveStick;
    const touch=driveStick.id!==null || Boolean(stick) ||
      [...driveInputs.keys(),...pressedDriveInputs.keys()].some(key=>key.startsWith("touch:"));
    const axis=(positive,negative)=>{
      const input=held.has(positive) || held.has(negative)?held:pressed;
      return Number(input.has(positive))-Number(input.has(negative));
    };
    const throttle=axis("gas","reverse") || stick?.throttle || 0;
    const steer=axis("right","left") || stick?.steer || 0;
    for(const button of driveButtons) button.classList.toggle("held",held.has(button.dataset.drive));
    if((throttle || steer) && car.route.length) {
      marker=null;
      mapStamp=-Infinity;
    }
    const before={x:car.x,y:car.y};
    drive.step(dt,player,throttle,steer,roadObstacles(),touch,held.has("boost") || pressed.has("boost"));
    const moved=Math.hypot(car.x-before.x,car.y-before.y);
    if(area===Split && moved>0 && moved<=.85) breakRoadProps(before);
    if(dt>0) {
      pressedDriveInputs.clear();
      pressedDriveStick=null;
    }
  }
  // The stick steers the car itself: up drives forward, down reverses, left
  // and right turn, and anywhere between does both.
  function readDriveStick(event) {
    const {originX,originY,radius}=driveStick;
    const dx=event.clientX-originX, dy=event.clientY-originY;
    const range=Math.max(radius,Math.hypot(dx,dy));
    const x=dx/range, y=dy/range;
    // Axis dead zones keep a slightly crooked thumb aimed straight.
    const axis=(v,dead,power)=>Math.sign(v)*(Math.max(0,(Math.abs(v)-dead)/(1-dead))**power);
    const steer=axis(x,.23,1.55), throttle=axis(-y,.17,1.2);
    driveStick.steer=steer;
    // A car cannot turn on the spot: pushed straight sideways it creeps round.
    driveStick.throttle=throttle<0?throttle:Math.max(throttle,Math.abs(steer)*.36);
    pressedDriveStick=driveStick.throttle || driveStick.steer?
      {throttle:driveStick.throttle,steer:driveStick.steer}:null;
    driveJoystick.style.setProperty("--stick-x",`${x*radius}px`);
    driveJoystick.style.setProperty("--stick-y",`${y*radius}px`);
  }
  function releaseDriveStick() {
    const id=driveStick.id;
    if(id===null) return;
    Object.assign(driveStick,{id:null,throttle:0,steer:0});
    driveJoystick.removeAttribute("data-active");
    driveJoystick.style.removeProperty("--stick-x");
    driveJoystick.style.removeProperty("--stick-y");
    if(driveJoystick.hasPointerCapture(id)) driveJoystick.releasePointerCapture(id);
  }
  function clearDriveInput() {
    pilotInputs.clear();
    clearPilotStick();
    driveInputs.clear();
    pressedDriveInputs.clear();
    pressedDriveStick=null;
    releaseDriveStick();
  }
  window.addEventListener("blur",clearDriveInput);
  driveJoystick.addEventListener("pointerdown",event=>{
    if(!car.occupied || car.tank || expandedMap || finished || event.button!==0 || driveStick.id!==null) return;
    event.preventDefault();
    driveJoystick.setPointerCapture(event.pointerId);
    Object.assign(driveStick,{id:event.pointerId,originX:event.clientX,originY:event.clientY,
      radius:Math.max(24,(driveJoystick.clientWidth-joystickKnob.offsetWidth)/2)});
    driveJoystick.setAttribute("data-active","");
    setCameraLocked(true);
    readDriveStick(event);
  });
  driveJoystick.addEventListener("pointermove",event=>{
    if(driveStick.id===event.pointerId) readDriveStick(event);
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"]) {
    driveJoystick.addEventListener(type,event=>{
      if(driveStick.id!==event.pointerId) return;
      if(type!=="pointerup") pressedDriveStick=null;
      releaseDriveStick();
    });
  }
  // The skill bar is hidden in the 4×4. A touch on its TNT button arms a throw
  // like the one on foot; a mouse click lobs a stick out behind.
  let driveTntPointer="mouse";
  driveTnt.addEventListener("pointerdown",event=>{ driveTntPointer=event.pointerType; });
  driveTnt.addEventListener("click",()=>{
    if(!car.occupied) return;
    if(car.tank) { fireCannon(); canvas.focus({preventScroll:true}); return; }
    if(tntArmed) armThrow(false);
    else if(driveTntPointer==="mouse") throwCharge(null);
    else armThrow(canThrow());
  });
  const pointerDriveKey=event=>event.pointerType+":"+event.pointerId;
  for (const pad of driveControls.querySelectorAll(".drive-pad,.drive-boost")) {
    function readPointer(event) {
      const button=document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-drive]");
      if (car.occupied && !expandedMap && !finished && button?.parentElement===pad) holdDriveInput(pointerDriveKey(event),button.dataset.drive);
      else driveInputs.delete(pointerDriveKey(event));
    }
    pad.addEventListener("pointerdown",event=>{
      if (!car.occupied || car.tank || expandedMap || finished || event.button!==0 || !event.target.closest("[data-drive]")) return;
      event.preventDefault();
      pad.setPointerCapture(event.pointerId);
      readPointer(event);
    });
    pad.addEventListener("pointermove",event=>{
      if (pad.hasPointerCapture(event.pointerId)) readPointer(event);
    });
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
      pad.addEventListener(type,event=>{
        const key=pointerDriveKey(event);
        if(type==="pointercancel") pressedDriveInputs.delete(key);
        driveInputs.delete(key);
      });
    }
  }
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) clearDriveInput();
  });
  document.addEventListener("keydown", event => {
    if(orbitalSequence) {
      if(event.key==="Escape" || event.key===" " && event.target!==orbitalSkip) {
        event.preventDefault();
        if(!event.repeat) finishOrbitalSequence();
      }
      return;
    }
    // While a boss card is up, only skipping it does anything.
    if (introEnemy) {
      if ([" ","Enter","Escape"].includes(event.key)) { event.preventDefault(); closeBossIntro(); }
      return;
    }
    if (reveal) {
      if ([" ","Enter","Escape"].includes(event.key)) { event.preventDefault(); endReveal(); }
      return;
    }
    if (journey.state.mode==="crossing" || journey.state.mode==="machine") {
      if ([" ","Enter","Escape"].includes(event.key)) { event.preventDefault(); if(!event.repeat) journey.skip(); }
      return;
    }
    if (wardrobe.open || garage.open || dealership.open || flight || rift) return;
    if (expandedMap && event.key === "Escape") {
      setMapExpanded(false);
      mapToggle.focus();
      return;
    }
    if (event.target===destinations) return;
    if(AirResponse.piloted && !finished && !expandedMap && !event.altKey && !event.ctrlKey && !event.metaKey) {
      if(event.code==="KeyF") { event.preventDefault(); if(!event.repeat) useHelicopter(); return; }
      const control=pilotKeys[event.code];
      if(control) { event.preventDefault(); pilotInputs.set(event.code,control); return; }
    }
    if (!finished && event.code==="Space" && !event.target.closest(".map-panel button,#edit-character,#departure-sign,#flight-action,#door-action,#challenge-action,#garage-action,#garage-entrance,#dealer-action,#recover-car,#orbital-action,#salvage-orbital") &&
      !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      cancelGesture();
      setCameraLocked(true);
      setMapExpanded(false);
      canvas.focus({preventScroll:true});
      return;
    }
    if (finished && event.key === "Tab") {
      event.preventDefault();
      replay.focus();
      return;
    }
    if (!finished && !expandedMap && !event.altKey && !event.ctrlKey && !event.metaKey) {
      if(car.occupied && event.code==="KeyR") {
        event.preventDefault();
        if(!event.repeat && !car.tank) recoverVehicle();
        return;
      }
      if(event.code==="KeyG" && inGarage()) {
        event.preventDefault();
        if(!event.repeat) openGarage();
        return;
      }
      if(car.occupied && car.tank && event.code==="KeyT") {
        event.preventDefault(); if(!event.repeat) fireCannon(); return;
      }
      if(car.occupied && drivingKeys[event.code]) {
        event.preventDefault();
        const control=(car.tank?tankKeys:drivingKeys)[event.code];
        if(control) holdDriveInput(event.code,control);
        return;
      }
      const id=Object.keys(Combat.abilities).find(k=>Combat.abilities[k].key===event.key.toUpperCase());
      if (id) {
        event.preventDefault();
        // T takes a stick out (or puts it back); a click then throws it.
        if (id==="tnt") {
          if (event.repeat) return;
          lastButtonPointer="key";
          armThrow(!tntArmed && !hole.dead && !flight && !AirResponse.piloted && battle.hp>0 && battle.items.tnt>0);
          return;
        }
        if (!event.repeat) useAbility(id);
        return;
      }
    }
    if(event.key.toLowerCase()==="f" && !event.repeat && !expandedMap && !finished) {
      event.preventDefault();
      if (battle.beam) return;
      if (useHelicopter()) return;
      if (useOrbitalPad()) return;
      if (useDoor()) return;
      if (openCarDealer()) return;
      if (talkToDealer()) return;
      if (useKeyhole()) return;
      if (journey.turnCrank()) return;
      if (useBunker()) return;
      if (!giveItem() && !useCementara()) {
        if (!useWorks()) operateVehicle();
      }
      return;
    }
    if(event.key.toLowerCase()==="i" && !event.repeat && !finished && !event.altKey && !event.ctrlKey && !event.metaKey &&
        (event.target===document.body || event.target===canvas || event.target===inventoryToggle)) {
      event.preventDefault(); setInventoryOpen(inventoryPanel.hidden); return;
    }
    if(event.key.toLowerCase()==="n" && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey &&
        (event.target===document.body || event.target===canvas || event.target.id==="news-toggle")) {
      event.preventDefault(); newsDesk.setOpen(true); return;
    }
    if(event.key==="Escape" && !inventoryPanel.hidden) { setInventoryOpen(false); return; }
    const options = keyboardMoves[event.key];
    if (!options || expandedMap || finished || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target !== document.body && event.target !== canvas)) return;
    event.preventDefault();
    aim=null;
    // The arrows swing the beam.
    if (battle.beam) {
      const [dx,dy]=options[0];
      fight.aimBeam({x:player.x+dx*6,y:player.y+dy*6});
      return;
    }
    const x = Math.floor(player.x), y = Math.floor(player.y);
    options.some(([dx, dy]) => {
      if(ship.afloat) {
        walkAfterLanding=null;
        const point={x:x+dx*2+.5,y:y+dy*2+.5};
        return voyage.helmTo(point);
      }
      if (dx && dy && (!area.walkable(x + dx, y) || !area.walkable(x, y + dy))) return false;
      return moveTo({x:x+dx+.5,y:y+dy+.5});
    });
  });

  fullscreen.setAttribute("aria-label", "Toggle fullscreen");
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      fullscreen.hidden = true;
    }
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreen.setAttribute("aria-pressed", String(Boolean(document.fullscreenElement)));
  });
  if(playtest) window.resetTestRun=reset;
  bossIntroSkip.addEventListener("click",closeBossIntro);
  bossIntro.addEventListener("keydown",event=>{
    if([" ","Enter","Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); closeBossIntro(); }
  });
  giveAction.addEventListener("click",giveItem);
  inventoryToggle.addEventListener("click",()=>setInventoryOpen(inventoryPanel.hidden));
  document.querySelector("#inventory-close").addEventListener("click",()=>setInventoryOpen(false));
  document.querySelector(".item-viewer-close").addEventListener("click",()=>itemViewer.close());
  itemViewer.addEventListener("click",event=>{if(event.target===itemViewer) itemViewer.close();});
  challengeAction.addEventListener("click",()=>{
    if(challengeAction.hidden || finished || flight || expandedMap) return;
    if(!fight.challenge(battle.enemies.find(fight.canChallenge))) return;
    path=[]; marker=null; aim=null;
    canvas.focus({preventScroll:true});
    updateHud();
  });
  replay.addEventListener("click", respawn);
  completeNews.addEventListener("click",()=>newsDesk.setOpen(true));
  const wardrobe=Wardrobe.mount(player,portrait,()=>{
    showIdentity();
    profileId ||= progressStore && PlayerSave.id();
    queueProgress();
  },()=>{
    if (finished || flight) return false;
    if (expandedMap) setMapExpanded(false);
    clearDriveInput(); cancelGesture(); ignoreEdge=true;
    return true;
  });
  // Test hooks for tests/demolition.py: read the damage state and drive TNT,
  // crashes and collapses without input.
  // Test hooks for the shipyard.
  window.armour={bunker,tank,shells,open:()=>{ Object.assign(player,{x:Bunker.console.x,y:Bunker.console.y+.8}); return useBunker(); },
    board:()=>{ if(tank.stowed) return false; Object.assign(player,{x:tank.x+2.4,y:tank.y}); operateVehicle(); return car===tank && tank.occupied; },
    fire:fireCannon,aim:(x,y)=>{ const [u,v]=screenPoint(x,y,0); aimMouse={x:u,y:v}; },
    kill:n=>tankKill(n), get kills() { return tankKills; }, get hp() { return battle.hp; },
    blastUnit:i=>{ const u=Emergency.units[i]; detonate({x:u.x+.4,y:u.y,source:"player"}); return {wrecked:u.wrecked,state:u.state}; }};
  window.works={state:works,take:takeCrane,leave:leaveCrane,
    hero:(x,y)=>{ Object.assign(player,{x,y}); path=[]; },
    blast:(x,y)=>detonate({x,y,id:0}),
    get great() { const g=voyage.great; return {x:g.x,y:g.y,angle:g.angle,launched:g.launched,afloat:g.afloat,hull:g.hull}; }};
  // Test hooks for the explorer's hull, her repairs and her replacement (tests/explorer.py).
  if(debugTools) window.explorer={
    get state() {
      const g=voyage.great, r=works.repair;
      return {hull:g.hull,shown:g.shownHull ?? null,sink:g.sink,launched:g.launched,afloat:g.afloat,repairing:Boolean(g.repairing),
        scars:g.scars ? [...g.scars] : null,patches:g.patches ? g.patches.map(p=>({...p})) : null,x:g.x,y:g.y,armour:g.armour,
        euros:salvage.euros,debt:salvage.debt,upgrades:{...salvage.upgrades},aboard:ship===g && g.afloat,
        repair:r && {t:r.t,length:r.length,plates:r.plates,phase:r.pose?.phase ?? null,seated:r.pose?.seated ?? 0},
        autopilot:works.autopilot,phase:works.phase,placed:works.placed,worksLaunched:works.launched,
        warning:!hullWarning.hidden,level:hullWarning.dataset.level,vignette:!hullVignette.hidden,helmHull:!helmHull.hidden,
        yardHint:yardTask.hidden?null:yardHint.textContent,yardAction:yardAction.hidden?null:yardAction.textContent,notice:salvage.notice};
    },
    hull(value) { voyage.great.hull=value; hullBand=0; updateHud(); },
    // Put the hero aboard her where she lies, or moor her at Škver.
    board() {
      const g=voyage.great;
      if(g.afloat) return true;
      Object.assign(player,g.port?.land ?? Works.gangway); path=[];
      if(!voyage.board(player,g)) return false;
      ship=voyage.active; setCameraLocked(true); updateHud(); return true;
    },
    moor() {
      const g=voyage.great;
      if(ship===g && g.afloat) { Object.assign(g,Works.anchorage); voyage.land(player,Works.gangway); ship=voyage.active; }
      Object.assign(g,Works.anchorage,{afloat:false,port:Sailing.greatPort,angle:Math.PI/2,course:[],moving:false});
      Object.assign(player,{x:Works.booth.x,y:Works.booth.y}); path=[]; setCameraLocked(true); updateHud();
    },
    sail(x,y) { const g=voyage.great; Object.assign(g,{x,y}); Object.assign(player,{x,y}); updateHud(); },
    blast(dx=0,dy=3) { const g=voyage.great; detonate({x:g.x+dx,y:g.y+dy,id:0}); updateHud(); },
    repair:()=>startRepair(),
    // Jump the running repair to `seconds` into its timeline.
    repairAt(seconds) { if(works.repair) { works.repair.t=Math.max(0,seconds-.001); stepWorks(.001); updateHud(); } },
    advance(seconds) { for(let left=seconds;left>0;left-=.04) stepWorks(.04); mapStamp=lastDraw=-Infinity; updateHud(); },
    rebuild:(design=1,outfit=design)=>rebuildExplorer(design,outfit),
    action() { useWorks(); updateHud(); },
    // Where a world point is drawn on the page, for close-up screenshots.
    screen(x,y,z=0) { const [u,v]=screenPoint(x,y,z), r=canvas.getBoundingClientRect(); return {x:r.left+u,y:r.top+v}; }
  };
  if(debugTools) window.salvageTest={
    get state() {
      const d=salvage.dive;
      return {phase:salvage.phase,deal:salvage.deal,paid:salvage.paid,radar:salvage.radar,
        found:[...salvage.found].map(s=>s.name),bag:{...battle.items},site:salvage.site?.name,
        dive:d && {x:d.x,y:d.y,air:d.air,snag:Boolean(d.snag),hazards:d.hazards,items:d.items},
        sailing:ship.course.length,player:{x:player.x,y:player.y}};
    },
    advance(seconds) {
      // Fast-forward physical work and voyages in browser tests using their normal simulation rules.
      for(let left=seconds;left>0;left-=.04) {
        if(salvage.phase!=="deck") Salvage.stepDive(salvage,.04,salvageUI.input(),motionPreference.matches);
        else if(ship.afloat && ship===voyage.great) {
          voyage.step(.04,player,sinkingBoatEffects);
          Salvage.scan(salvage,ship,.04);
        } else stepWorks(.04);
      }
      Salvage.rig(salvage,voyage.great,time,motionPreference.matches);
      mapStamp=lastDraw=-Infinity;
      updateHud(); salvageUI.update(time);
    },
    give(id,count=1) { battle.items[id]=(battle.items[id] || 0)+count; renderInventory(); },
    chart() { salvage.orbital.phase="orbit"; Orbital.survey(salvage); orbitalUI.chart(); },
    // Park the orbital cutscene on one frame (seconds into the timeline) for visual checks.
    orbital(kind,at,play) {
      if(!orbitalSequence) { salvage.orbital.phase=kind==="build"?"building":"launching"; Object.assign(player,{x:launchPad.entry.x,y:launchPad.entry.y}); beginOrbitalSequence(kind); }
      orbitalSequence.hold=play?undefined:at; orbitalSequence.age=at; orbitalSequence.last=-Infinity;
    },
    get salvage() { return salvage; },
    get ana() { return ana; },
    steerSub(x,y,seconds) {
      for(let left=seconds;left>0 && salvage.phase==="bottom";left-=.02) {
        Salvage.stepDive(salvage,.02,{x,y,turn:0,thrust:0},motionPreference.matches);
      }
    }
  };
  if(debugTools || playtest) window.rebuilding={
    hold(on=true) { simHeld=on; },
    // Run the town on by hand, in frame-sized steps, without painting.
    advance(seconds,dt=.05) {
      for(let left=seconds;left>1e-6;left-=dt) {
        const d=Math.min(dt,left);
        time+=d; stepDemolition(d); stepEmergency(d); stepConstruction(d);
        traffic.step(d,null,player,[...drive.vehicles,...Emergency.units,...Construction.vehicles],simulation);
      }
      updateHud();
    },
    view(x,y,z=zoom) { camera.locked=false; camera.x=x; camera.y=y; zoom=z; lastDraw=-Infinity; },
    paint() { viewport.scale=viewport.base*viewZoomNow()/unit; follow(); if(area.pieces) while(!scenery.warm(area,1000)); paint(); },
    // Bring an object all the way down at once, as a blast would.
    wreck(index,hit=null) {
      const s=Demolition.stateOf(Split), i=Demolition.infoOf(s,index);
      Demolition.statsOf(s,i);
      if(i.status!=="standing") return false;
      const bays=i.bays?i.bays.list.map((b,n)=>n):null;
      if(!i.bays) i.status="falling";
      const rect=beginCollapse({index,bays,from:hit,source:"player"});
      if(rect) repaintScene(rect);
      return i.kind;
    },
    kindOf(index) { const s=Demolition.stateOf(Split), i=Demolition.infoOf(s,index); return i.kind; },
    // What is left of an object in the picture, to check it came back whole.
    state(index) {
      const s=Demolition.stateOf(Split), i=Demolition.infoOf(s,index);
      return {status:i.status,
        pieces:scene.objectFaces(index).filter(f=>scene.pieces.has(f.index)).length,
        extras:scene.extras.filter(f=>f.site===index).length,
        site:Construction.sites.has(index)};
    },
    remains:index=>scene.extras.filter(f=>f.site===index).length,
    zs(index) { const h={}; for(const f of scene.objectFaces(index)) { const z=f.vertices.map(p=>p[2]), k=Math.min(...z).toFixed(1)+"-"+Math.max(...z).toFixed(1); h[k]=(h[k]||0)+1; } return Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,25); },
    // How much of the paint under an object is showing.
    // Put the small boat at a point, to look at her there.
    boatAt(x,y) { const b=voyage.boat; Object.assign(b,{x,y,angle:Math.PI/2+.25,afloat:false,course:[]}); mapStamp=lastDraw=-Infinity; return {x:b.x,y:b.y}; },
    // Where the explorer can be tied up: sample points on the water near Split.
    dockSurvey() {
      const g=voyage.great, was={x:g.x,y:g.y,angle:g.angle,afloat:g.afloat}, spots=[];
      g.afloat=true;
      for(let x=-60;x<=90;x+=3) for(let y=-150;y<=100;y+=3) {
        if(Split.tile(x,y)!=="~") continue;
        Object.assign(g,{x:x+.5,y:y+.5});
        const port=voyage.nearbyPort();
        if(port) spots.push([x,y,port.name]);
      }
      Object.assign(g,was);
      const names={}; for(const [,,n] of spots) names[n]=(names[n]||0)+1;
      return {active:voyage.active===g,spots:spots.length,names};
    },
    ground(index) {
      const flat=groundOf(index), extras=scene.extras.filter(f=>f.site===index && f.vertices.every(p=>p[2]<.2));
      return {faces:flat.size,hidden:[...flat].filter(i=>scene.pieces.get(i)?.length===0).length,replaced:[...flat].filter(i=>scene.pieces.get(i)?.length).length,flatExtras:extras.length};
    }
  };
  window.demolition={
    stats:demolitionStats,
    get area() { return area===Split?"Split":"Zagreb"; },
    goZagreb() { boarding=false; sailAfterBoard=null; walkAfterLanding=null; enterArea(Zagreb,Zagreb.squareEntrance); },
    find(type,nth=0) {
      const list=(area.objects ?? []).map((o,i)=>o.type===type?i:-1).filter(i=>i>=0);
      return list[nth] ?? -1;
    },
    object:index=>({...area.objects[index]}),
    info(index) {
      const s=Demolition.stateOf(area), i=Demolition.infoOf(s,index), st=Demolition.statsOf(s,i);
      return {kind:i.kind,damage:i.damage,level:i.level,status:i.status,hp:st.hp,height:st.H,
        bays:i.bays?.list.map(b=>b.fallen) ?? null};
    },
    place:(x,y)=>Boolean(Demolition.place(area,x,y)),
      drop:()=>dropCharge(),
    detonateAll() { for (const c of Demolition.charges) if (c.area===area) c.fuse=Math.min(c.fuse,.01); },
    blast(x,y) { detonate({x,y,id:0}); flushRepaints(); },
    crash(index,speed=8,at=null) {
      const o=area.objects[index], tiles=[];
      for (let y=o.y;y<o.y+o.d;y++) for (let x=o.x;x<o.x+o.w;x++) tiles.push([x,y]);
      handleCrash({speed,tiles,x:at?.x ?? o.x+o.w/2,y:at?.y ?? o.y+o.d});
    },
    // Redraw an object's whole rectangle (a windowed redraw must match it).
    redraw(index) { repaintScene(objectRect(index)); },
    collapse(index,bays,source="player") {
      const s=Demolition.stateOf(area), i=Demolition.infoOf(s,index);
      Demolition.statsOf(s,i);
      if (i.status!=="standing") return false;
      if (i.bays && !bays) bays=[Math.floor(i.bays.list.length/2)];
      if (!i.bays) i.status="falling";
      const rect=beginCollapse({index,bays,from:null,source});
      if (rect) repaintScene(rect);
      return true;
    },
    charges:()=>Demolition.charges.filter(c=>c.area===area).map(c=>({x:c.x,y:c.y,fuse:c.fuse})),
    collapsing:()=>Demolition.collapses.filter(c=>c.area===area).length,
    particles:()=>Demolition.particles.filter(p=>p.area===area).length,
    rubble:()=>area.rows.reduce((n,row)=>n+row.split("x").length-1,0),
    // A checksum of the baked scene: Restart must bring back the same picture.
    hash:()=>still.hash(),
    cell(x,y,z=0) {
      const [u,v]=project(x,y,z), c=Math.floor(u/world.cellX), r=Math.floor(v/world.cellY);
      ensureBaked(c,r,c,r);
      const word=still.ink(c,r);
      return {glyph:String.fromCharCode(word&255),color:word>>>8,depth:still.depthAt(c,r)};
    }
  };
  // Test hooks for the boat run-overs: put the boat to sea and steer it.
  window.runover={
    state:runOver.state,
    get boat() { return {x:ship.x,y:ship.y,afloat:ship.afloat,hull:ship.hull}; },
    people:()=>Split.objects.flatMap(o=>o.people ?? []).map(p=>({x:p.x,y:p.y})),
    launch(x,y) {
      Object.assign(ship,{x,y,afloat:true,port:null,course:[]});
      Object.assign(player,{x,y,path:[]});
      path=[];
    },
    course:(x,y)=>voyage.setCourse({x,y}),
    helm:(x,y)=>voyage.helmTo({x,y})
  };
  // Test hooks for the sea: throw a stick at a point, take a boat out (the
  // small boat, or the liner by way of her berth) and read the waves.
  window.water={
    toss(x,y) { battle.items.tnt=Math.max(1,battle.items.tnt); battle.cooldown.tnt=0; return throwCharge({x,y}); },
    sail(x,y) {
      Object.assign(ship,{x,y,afloat:true,port:null,course:[]});
      Object.assign(player,{x,y}); path=[];
    },
    cruise() {
      const at=voyage.cruise.berth.tender;
      Object.assign(ship,{x:at.x,y:at.y,afloat:true,port:null,course:[]});
      const ok=voyage.boardCruise(player);
      ship=voyage.active; path=[];
      return ok;
    },
    helm:(x,y)=>voyage.helmTo({x,y}),
    get ship() { return {x:ship.x,y:ship.y,afloat:ship.afloat,hull:ship.hull,sink:ship.sink,cruise:!!ship.cruise}; },
    vessels:()=>voyage.vessels().map(v=>({x:v.x,y:v.y,hull:v.hull,sink:v.sink,scuttled:v.scuttled,afloat:v.afloat})),
    player:()=>({x:player.x,y:player.y,hp:battle.hp}),
    waves:()=>({rings:Sailing.waves.rings.length,trails:Sailing.waves.trails.length,slicks:Sailing.waves.slicks.length}),
    moored:(x,y)=>area.mooredHulls?.has(y*area.width+x)
  };
  // Test hooks for tests/roman_split.py: read where the transition is.
  window.rift={
    get area() { return area===RomanSplit?"RomanSplit":area===Split?"Split":"other"; },
    get state() { return rift && {kind:rift.kind,phase:rift.phase,radius:Rift.radius(rift)}; },
    get returnPoint() { return riftReturn && {...riftReturn}; },
    get view() { return {camera:{x:camera.x,y:camera.y},zoom,scale:viewport.scale*unit,player:{x:player.x,y:player.y},items:{...battle.items}}; },
    takeKey:()=>{ battle.items.palaceKey=0; inventoryKey=""; lastHud=""; },
    giveKey:()=>{ battle.items.palaceKey=1; inventoryKey=""; lastHud=""; }
  };
  // Test hooks for tests/roman_reveal.py: read the entrance, hold it at a
  // moment, skip it, and see where the figures are.
  window.realm={
    duel,
    hold(on=true) { duelHeld=on; },
    get reveal() { return reveal && {t:reveal.t,hold:reveal.hold,cats:reveal.pack.filter(c=>c.start<=reveal.t).length}; },
    get risen() { return risen; },
    get cast() { return realmCast.map(s=>({name:s.name,x:s.x,y:s.y,dormant:s.dormant,leave:s.leave,grip:s.grip,paw:s.paw,head:s.head})); },
    get figure() {
      const L=colossusLayer;
      if(!L) return null;
      let top=Infinity,bottom=-Infinity,left=Infinity,right=-Infinity,count=0;
      for(let i=0;i<L.columns*L.rows;i++) if(L.glyphs[i]) {
        const x=i%L.columns, y=Math.floor(i/L.columns);
        left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y); count++;
      }
      const screen=(x,y)=>[(L.ox+x*colossusCell.x)*viewport.scale+viewport.dx,(L.oy+y*colossusCell.y)*viewport.scale+viewport.dy];
      return count ? {count,box:[...screen(left,top),...screen(right+1,bottom+1)],view:[viewport.width,viewport.height]} : null;
    },
    // Hold the entrance at `t` (moving there beat by beat), or let it run.
    seek(t,hold=true) {
      if(!reveal) return false;
      reveal.hold=true;
      if(t<reveal.t) { reveal.t=0; reveal.last=-1; Boss.art.clearGrit(); }
      while(reveal && reveal.t<t) { const step=Math.min(1/30,t-reveal.t); reveal.t+=step; stepReveal(0); stepVista(step); }
      if(reveal) reveal.hold=hold;
      colossusLayer=colossusNext=null; lastDraw=-Infinity;
      return true;
    },
    play() { if(reveal) reveal.hold=false; },
    skip:endReveal,
    // Destruction: what stands where, and a blow without waiting for a fuse.
    objects:()=>RomanSplit.objects.map((o,index)=>({index,type:o.type,x:o.x,y:o.y,w:o.w,d:o.d})),
    status:index=>{ const info=Demolition.infoOf(Demolition.stateOf(RomanSplit),index); return {status:info.status,level:info.level,kind:info.kind}; },
    open:(x,y)=>RomanSplit.walkable(x,y),
    route:(a,b)=>RomanSplit.route(a,Math.floor(b.x),Math.floor(b.y))?.length ?? null
  };
  // Test hooks for tests/blackhole.py: start the event, jump ahead in it and
  // read what it did.
  window.blackhole={
    state:hole,
    start() { BlackHole.start(hole); },
    // Run the event up to `t` seconds in, a twentieth of a second at a time.
    seek(t) { while (hole.started && hole.t<t) { stepBlackHole(.05); stepDemolition(.05); } },
    cell:(x,y,z=0)=>demolition.cell(x,y,z),
    zoom:()=>zoom
  };
  // Test hooks for tests/pula.py: the fight's state, a short cut to the move,
  // and the city.
  window.pula={
    get area() { return area===Pula?"Pula":area===RomanSplit?"RomanSplit":area===Split?"Split":"other"; },
    get fight() { return {...bout.state}; },
    get mode() { return journey.state.mode; },
    get time() { return journey.state.t; },
    get crossing() { return journey.crossing && {...journey.crossing.time,switched:journey.crossing.switched}; },
    get boss() { return {x:duel.state.x,y:duel.state.y,act:duel.state.act?.type ?? null,drawn:monsterHere() && Boolean(colossusLayer)}; },
    get hero() { return {x:player.x,y:player.y,hp:battle.hp,onScreen:screenPoint(player.x,player.y,.6),items:{...battle.items}}; },
    get view() { return {camera:{x:camera.x,y:camera.y},zoom:viewport.scale*unit/viewport.base,playerZoom:zoom,size:[viewport.width,viewport.height]}; },
    get door() { return Pula.mood.doorOpen; },
    // Deal damage as bolts and blasts do.
    strike(amount) { fight.hurtEnemy(bout.proxy,amount); },
    visit:(x,y)=>visitPula(x,y),
    place(x,y) { Object.assign(player,{x,y}); path=[]; marker=null; setCameraLocked(true); },
    walk:(x,y)=>moveTo({x,y}),
    open:(x,y)=>Pula.walkable(x,y),
    screen:(x,y,z=0)=>screenPoint(x,y,z),
    crank:()=>journey.turnCrank(),
    skip:()=>journey.skip(),
    hurt:amount=>fight.hurtPlayer(amount,"test"),
    // Draw everything in view now, so a screenshot is complete.
    settle() { hurry=true; if(area.pieces) while(!scenery.warm(area,1000)); terrainPages.clear(); forgetGround(); lastDraw=-Infinity; }
  };
  // Test hooks for the kept ground (tests/ground.py).
  window.keptGround={read:()=>ground.read(),repaint() { terrainPages.clear(); forgetGround(); lastDraw=-Infinity; }};

  const saveAreas={split:Split,zagreb:Zagreb,house:House,auction:Auction,roman:RomanSplit,pula:Pula};
  const areaIds=new Map(Object.entries(saveAreas).map(([id,place])=>[place,id]));
  const collapseHistory=new Map();
  const saveSites=[...Salvage.surveySites,Salvage.practice];
  const economyFields=["euros","debt","clock","lost","sold","mirko","deal","paid","radar","radarOff","dives","boarded","realmEntered"];
  const wreckFields=["x","y","angle","condition","wrecked","replaceAt"];
  const vehicleFields=[...wreckFields,"finish","stowed","tune"];
  const pickFields=(source,fields)=>Object.fromEntries(fields.map(key=>[key,source[key]]));
  const pointOf=({x,y,angle})=>({x:Math.round(x*100)/100,y:Math.round(y*100)/100,
    angle:Number.isFinite(angle)?Math.round(angle*100)/100:0});
  const validPoint=p=>Number.isFinite(p?.x) && Number.isFinite(p?.y);
  const walkable=(place,p)=>validPoint(p) && place.walkable(Math.floor(p.x),Math.floor(p.y));
  const objectId=o=>JSON.stringify([o.type,o.x,o.y,o.w,o.d,o.angle ?? 0,o.variant ?? 0]);
  let progressStore=null, profileId=null, checkpoint=null, ashore=null, checkpointDue=0, saveTimer=0, restoringProgress=false;

  function rememberCollapse({index,from,bays}) {
    if(!collapseHistory.has(area)) collapseHistory.set(area,[]);
    collapseHistory.get(area).push({id:objectId(area.objects[index]),index,bays:bays && [...bays],
      from:from && {x:from.x,y:from.y,airframe:Boolean(from.airframe)}});
    queueProgress();
  }

  function recordCheckpoint() {
    const id=areaIds.get(area);
    if(id && !finished && battle.hp>0 && !flight && !rift && !reveal && !orbitalSequence &&
        !AirResponse.piloted && (!journey.holding() || journey.state.mode==="fight") &&
        !hole.dead && (!hole.started || hole.phase==="after" || area!==Split)) {
      if(ship.afloat && !ship.sink && !ship.attack && !ship.aground) {
        checkpoint={area:id,point:pointOf(player),aboard:true};
      } else if(!ship.afloat) {
        const landing=car.occupied?drive.doors(parkedObstacles(),car)[0]:player;
        if(walkable(area,landing) && walkable(area,pointOf(landing))) ashore=checkpoint={area:id,point:pointOf(landing)};
      }
    }
  }

  function captureProgress() {
    recordCheckpoint();
    const economy={...pickFields(salvage,economyFields),upgrades:{...salvage.upgrades},restock:{...salvage.restock},
      found:[...salvage.found].map(site=>site.name),recovered:[...salvage.recovered],orbital:{...salvage.orbital}};
    if(economy.orbital.phase==="building") economy.orbital.phase="ready";
    if(economy.orbital.phase==="launching") economy.orbital.phase="orbit";
    const yard={...pickFields(works,["placed","phase","design","outfit","launched","craneHp","autopilot"]),
      lines:[...works.lines],ship:{...works.ship},wreck:works.wreck && {...works.wreck}};
    const boats=voyage.save();
    // A repair already paid for is saved as done: she lies at her anchorage mended.
    if(works.repair && boats.vessels.explorer)
      Object.assign(boats.vessels.explorer,{x:Works.anchorage.x,y:Works.anchorage.y,angle:Math.PI/2,hull:works.repair.to,port:Sailing.greatPort.name});
    const boss={hp:bout.state.hp,status:bout.state.status,stage:bout.state.stage,risen,
      point:pointOf({...duel.state,angle:duel.state.facing}),mode:journey.state.mode,back:riftReturn};
    const damage=Object.fromEntries([...collapseHistory].map(([place,orders])=>[areaIds.get(place),orders.slice()]));
    const cracks={};
    for(const [id,place] of Object.entries(saveAreas)) {
      const {cracked,info}=Demolition.stateOf(place);
      if(!cracked.size) continue;
      cracks[id]=Array.from(cracked.keys()).flatMap(index=>{
        const hit=info.get(index);
        if(!hit || hit.status==="ruined") return [];
        return [{id:objectId(hit.o),index,damage:hit.damage,level:hit.level,
          impacts:hit.impacts.map(impact=>({...impact})),hits:hit.hits,
          bays:hit.bays?.list.map(bay=>bay.damage)}];
      });
    }
    const bag={...battle.items,tnt:Math.min(Demolition.bagSize,battle.items.tnt+Demolition.charges.length)};
    return {checkpoint:checkpoint ?? {area:"split",point:pointOf(Split.start)},ashore,
      hp:battle.hp>0?Math.ceil(battle.hp):100,bag,economy,yard,boss,damage,cracks,cement:cement.save(),boats,
      vehicles:Object.fromEntries(drive.vehicles.map(v=>[v.saveKey ?? v.vehicle,pickFields(v,vehicleFields)])),
      roadWrecks:traffic.vehicles.filter(v=>v.wrecked).map(v=>({id:v.routeIndex,...pickFields(v,wreckFields)})),
      emergencyWrecks:Emergency.units.filter(v=>v.wrecked).map(v=>({id:v.id,...pickFields(v,wreckFields)})),
      crater:hole.phase==="after"?hole.seed:null,
      tip:Construction.tip.loads,
      ...savedWorks(),
      bunker:{...bunker},encounters:fight.save(areaIds),zoom};
  }

  // Each site is named by what stands there, in case the map is re-laid.
  function savedWorks() {
    const {sites,crews}=Construction.save(leftover);
    const name=index=>objectId(Split.objects[index]);
    return {sites:sites.map(record=>({...record,id:name(record.index)})),
      crews:crews.map(crew=>({...crew,ids:crew.sites.map(name)}))};
  }

  function saveProgress(leaving=false) {
    if(!progressStore || !profileId || restoringProgress) return;
    const progress=captureProgress();
    const profile={id:profileId,appearance:{...player.appearance}};
    if(leaving) progressStore.checkpoint(profile,progress);
    progressStore.write(profile,progress,result=>{
      progressNote.hidden=result==="saved";
      if(!progressNote.hidden) progressNote.textContent=result==="conflict"?"Progress is being saved in another tab":"Progress could not be saved";
    });
  }

  function queueProgress() {
    if(!progressStore || !profileId || restoringProgress || saveTimer) return;
    saveTimer=setTimeout(()=>{ saveTimer=0; saveProgress(); },150);
  }

  function restoreDamage(damage={},cracks={}) {
    for(const [id,place] of Object.entries(saveAreas)) {
      const orders=damage[id] ?? [], hits=cracks[id] ?? [];
      if(!orders.length && !hits.length) continue;
      const indices=new Map(place.objects.map((object,index)=>[objectId(object),index]));
      const indexOf=record=>{
        const match=place.objects[record.index];
        return match && objectId(match)===record.id?record.index:indices.get(record.id);
      };
      enterArea(place,place.start);
      for(const order of orders) {
        const index=indexOf(order);
        if(index!==undefined) queueRepaint(beginCollapse({...order,index,source:"save"}));
      }
      if(orders.length) collapseHistory.set(place,orders);
      const state=Demolition.stateOf(place);
      for(const hit of hits) {
        const index=indexOf(hit);
        if(index===undefined) continue;
        const info=Demolition.infoOf(state,index);
        Demolition.statsOf(state,info);
        Object.assign(info,pickFields(hit,["damage","level","impacts","hits"]));
        info.bays?.list.forEach((bay,i)=>{ if(Number.isFinite(hit.bays?.[i])) bay.damage=hit.bays[i]; });
        state.cracked.set(index,null);
        queueRepaint(objectRect(index));
      }
      flushRepaints();
    }
  }

  function restoreProgress(saved) {
    const {bag,economy,yard,boats,boss,damage,encounters,vehicles}=saved;
    for(const id of Object.keys(SolinMotors.catalog)) {
      if(validPoint(vehicles?.[SolinMotors.stockKey(id)])) drive.acquire(id);
    }
    restoreDamage(damage,saved.cracks);
    if(Number.isSafeInteger(saved.crater)) {
      enterArea(Split,Split.start);
      BlackHole.restoreCrater(hole,saved.crater);
      hideTargets();
      for(const target of hole.targets) consume(target);
      repaintCrater(true);
    }
    // After the crater: what the black hole swallowed has no builders.
    if(saved.sites?.length) {
      // By what stands there, in case the map has been re-laid since.
      let indices=null;
      const find=(index,id)=>{
        const match=Split.objects[index];
        if(match && objectId(match)===id) return index;
        indices??=new Map(Split.objects.map((object,i)=>[objectId(object),i]));
        return indices.get(id);
      };
      const moved=new Map(saved.sites.map(record=>[record.index,find(record.index,record.id)]));
      enterArea(Split,Split.start);
      Construction.resume(siteHooks,saved.sites,saved.crews ?? [],index=>moved.get(index));
    }
    if(Number.isSafeInteger(saved.tip)) Construction.tip.loads=saved.tip;
    for(const id of Items.ids) if(Number.isSafeInteger(bag?.[id]) && bag[id]>=0) battle.items[id]=bag[id];
    if(economy) {
      Object.assign(salvage,pickFields(economy,economyFields),{upgrades:economy.upgrades ?? {},restock:{...economy.restock}});
      // Saves from before the yard's credit and the sea's clock.
      for(const key of ["debt","clock","lost"]) if(!Number.isFinite(salvage[key])) salvage[key]=0;
      const found=new Set(economy.found ?? []);
      salvage.found=new Set(saveSites.filter(site=>found.has(site.name)));
      salvage.recovered=new Set(economy.recovered ?? []);
      Object.assign(salvage.orbital,economy.orbital);
      if(salvage.orbital.phase==="orbit" && !salvage.orbital.scanned) Orbital.survey(salvage);
    }
    if(yard && Works.designs[yard.design] && Works.designs[yard.outfit]) {
      const phase=yard.launched?"afloat":yard.phase==="launching"?"launching":
        yard.placed===Works.sections.length?"complete":yard.phase==="quiet"?"quiet":"making";
      Object.assign(works,yard,{phase,t:0});
      if(works.launched) Object.assign(works.crane,Works.parkedCrane);
    }
    cement.restore(saved.cement,time);
    Object.assign(bunker,saved.bunker);
    for(const v of drive.vehicles) {
      const data=vehicles?.[v.saveKey ?? v.vehicle];
      if(validPoint(data)) Object.assign(v,pickFields(data,vehicleFields));
    }
    for(const [fleet,wrecks] of [[traffic.vehicles,saved.roadWrecks],[Emergency.units,saved.emergencyWrecks]]) {
      for(const wreck of wrecks ?? []) {
        const vehicle=fleet[wreck.id];
        if(vehicle && validPoint(wreck) && wreck.wrecked) {
          Object.assign(vehicle,pickFields(wreck,wreckFields),{roadSpeed:0});
        }
      }
    }
    markCars();
    checkpoint=saved.checkpoint;
    ashore=saved.ashore;
    voyage.restore(boats,checkpoint.aboard && checkpoint.area==="split");
    ship=voyage.active;
    Object.assign(voyage.great,pickFields(works,["design","outfit"]));
    // A ship that was already lost when the game was saved is not lost again.
    voyage.great.lostHandled=voyage.great.sink>0;
    works.autopilot=Boolean(yard?.autopilot) && !works.launched;
    if(checkpoint.aboard && !ship.afloat) checkpoint=ashore ?? {area:"split",point:Split.start};
    let place=saveAreas[checkpoint.area];
    if(!areaIds.has(place)) place=Split;
    const arrival=checkpoint.aboard && ship.afloat?pointOf(ship):
      walkable(place,checkpoint.point)?checkpoint.point:place.start;
    enterArea(place,arrival);
    if(place===RomanSplit || place===Pula) restoreAncientCheckpoint(boss,place);
    fight.restore(encounters,saveAreas);
    battle.hp=Number.isFinite(saved.hp)?Math.max(1,Math.min(100,saved.hp)):100;
    if(Number.isFinite(saved.zoom)) zoom=Math.max(minimumZoom,Math.min(maximumZoom,saved.zoom));
    updateCameraZoom();
  }

  function restoreAncientCheckpoint(saved,place) {
    if(!saved) return;
    riftReturn=validPoint(saved.back)?saved.back:{x:43.4,y:33.2,angle:0};
    if(place===Pula) {
      bout.cross();
      journey.restore(saved.status==="won");
    }
    if(saved.risen && saved.status!=="won") {
      if(validPoint(saved.point)) duel.place(saved.point,saved.point.angle);
      standColossus();
      if(Number.isFinite(saved.hp)) bout.state.hp=Math.max(1,Math.min(bout.state.max,saved.hp));
    }
    if(saved.status==="won") { bout.state.hp=0; bout.win(); }
  }

  function startGame() {
    showIdentity();
    if(!viewport) enterArea(Split,Split.start);
    else updateHud();
    new ResizeObserver(resize).observe(canvas);
    phoneZoom.addEventListener("change",()=>{ clearPilotStick(); resize(); });
    requestAnimationFrame(tick);
  }

  async function startSavedGame() {
    let createCharacter=false;
    try {
      progressStore=await PlayerSave.open();
      const saved=progressStore.current;
      if(saved) {
        profileId=saved.profile.id;
        player.appearance=Wardrobe.appearance(saved.profile.appearance);
        restoringProgress=true;
        restoreProgress(saved.progress);
      } else if(Wardrobe.legacy()) {
        profileId=PlayerSave.id();
      } else createCharacter=true;
    } catch {
      progressStore=null;
      createCharacter=!Wardrobe.legacy();
      progressNote.textContent="Game saves are unavailable";
      progressNote.hidden=false;
    } finally {
      restoringProgress=false;
    }
    startGame();
    if(createCharacter) wardrobe.create();
    if(!progressStore) return;
    queueProgress();
    setInterval(saveProgress,3000);
    document.addEventListener("click",queueProgress);
    document.addEventListener("keydown",event=>{ if(!event.repeat) queueProgress(); });
    document.addEventListener("visibilitychange",()=>{ if(document.hidden) saveProgress(true); });
    window.addEventListener("pagehide",()=>saveProgress(true));
  }

  if(debugTools || playtest) startGame();
  else startSavedGame();
})();
