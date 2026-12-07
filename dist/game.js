"use strict";

(() => {
  const canvas = document.querySelector("#dungeon");
  const ctx = canvas.getContext("2d");
  const minimap = document.querySelector("#minimap");
  const mapPanel = document.querySelector(".map-panel");
  const mapToggle = document.querySelector("#map-toggle");
  const mapDetail=document.querySelector("#map-detail");
  let expandedMap = false;
  let oldTownDetail=false;
  const oldTown={west:0,north:0,width:84,height:58};
  const destinations=document.querySelector("#city-destination");
  const mapContext = minimap.getContext("2d");
  const objective = document.querySelector("#objective-text");
  const status = document.querySelector("#character-status");
  const coordinates = document.querySelector("#coordinates");
  const zoomLabel = document.querySelector("#zoom-value");
  const fullscreen = document.querySelector("#fullscreen");
  const complete = document.querySelector("#complete");
  const stage=canvas.closest("main"), controls=document.querySelector("#controls");
  const replay = document.querySelector("#replay");

  const {axisX,axisY,slope,rise,noise}=World;
  const area=Split;
  const cityLife=CityLife.create(area);
  const terrainPages = new Map();
  const pageColumns=40, pageRows=32;
  let terrainOverview;
  const cameraButton = document.querySelector("#camera-lock");
  const mapHelp = document.querySelector("#map-help");
  const camera = { locked:true, x:area.start.x, y:area.start.y };
  let drag = null;
  let edge = {x:0,y:0};
  let ignoreEdge = false;
  let mapCache = null;
  let mapStamp = -Infinity;
  const roomName = document.querySelector("#room-name");
  const playerLabel = document.querySelector("#player-label");
  const player = { ...area.start, angle: -.25, appearance:Wardrobe.read() };
  const voyage=Sailing.create(area);
  let ship=voyage.active;
  const traffic=Traffic.create(), drive=Traffic.driving(area), car=drive.car;
  const carSite={name:"Parked 4×4",approach:[]};
  const sites=[...area.sites,carSite];
  const driveInputs=new Map();
  const driveControls=document.querySelector("#drive-controls");
  function markCar() {
    const point=drive.doors()[0] || car;
    carSite.approach=[Math.floor(point.x),Math.floor(point.y)];
  }
  markCar();
  const trafficGrid={columns:106,rows:92,cellX:2.35,cellY:2.5};
  const boatAction=document.querySelector("#boat-action");
  const helm=document.querySelector("#helm"), skillbar=document.querySelector(".skillbar");
  const needle=helm.querySelector("i"), helmHeading=document.querySelector("#helm-heading"), helmCourse=document.querySelector("#helm-course");
  const compassPoints=["N","NE","E","SE","S","SW","W","NW"];
  let boarding=false, sailAfterBoard=null, walkAfterLanding=null;
  const shipGrid={columns:84,rows:77,cellX:2.65,cellY:3.25};
  const cruiseGrid={columns:148,rows:108,cellX:4,cellY:4.2};
  const octopusGrid={columns:175,rows:110,cellX:3.9,cellY:3.9};
  const fight = Combat.create(player,area);
  const battle = fight.state;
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

    fine: ".:-+=*#%@"
  };

  let viewport;
  let still;
  let path = [];
  let pendingMove = null;
  const paintedActors = [];
  let marker = null;
  let hovered = null;
  let zoom = 1;
  let finished = false;
  let time = 0;
  let lastTime = 0;
  const frameInterval=1000/60;
  let lastDraw = -Infinity;
  let lastHud = "";
  const unit = 48;
  const world = { cellX: 4.5, cellY: 6.0 };
  const overlay=new Map();
  const hero = { columns: 52, rows: 52, cellX: 2.35, cellY: 3.25 };
  const actorBuffers=new Map();
  const monumentGrid={...hero,columns:104,rows:136,cellX:1.8,cellY:2.45};
  let restingFigures=new WeakMap();
  let left, top;

  function project(x,y,z=0) {
    const forward = x*axisY + y*axisX;
    return [(x*axisX-y*axisY)*unit-left, (forward*slope-z*rise)*unit-top, forward*rise+z*slope];
  }

  function screenPoint(x,y,z=0) {
    const [u,v] = project(x,y,z);
    return [u*viewport.scale + viewport.dx, v*viewport.scale + viewport.dy];
  }

  function unproject(screenX, screenY) {
    const u = ((screenX-viewport.dx)/viewport.scale+left)/unit;
    const v = (((screenY-viewport.dy)/viewport.scale+top)/unit+.05*rise)/slope;
    return { x: u*axisX+v*axisY, y: -u*axisY+v*axisX };
  }

  function buffer(grid) {
    const size = grid.columns * grid.rows;
    return { depth: new Float32Array(size).fill(-Infinity), glyphs: new Uint8Array(size), colors: new Uint32Array(size) };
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
    if (still.glyphs[index]) {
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
    const [red, green, blue] = material.color;
    let lighting = faceLight * variation;
    const texture = material.texture;
    const ramp = textures[texture];
    const density = Math.min(ramp.length - 1, Math.floor((grain * .61 + Math.min(.37, lighting * .24 + r / 400)) * ramp.length));
    let glyph = ramp[density];
    if (material.sculpture) {
      lighting=faceLight*(.965+grain*.07);
      glyph=".,:-=+"[Math.min(5,Math.floor((.35*grain+.62*Math.max(0,faceLight))*5))];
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
    if (texture==="grass" || texture==="brook") {
      const wave=Math.sin(x*2.8+y*1.6)+.55*Math.cos(y*3.3-x*.78);
      lighting*=1+wave*(texture==="grass"?.095:.12);
      if (texture==="brook" && wave>1.18) glyph="~";
    } else if (texture === "stone" && upward) {
      const localX = x - Math.round(x), localY = y - Math.round(y);
      if (Math.abs(localX) < .13 && Math.abs(localY) < .13) glyph = "+";
      else if (Math.abs(localX) < .092) glyph = "/";
      else if (Math.abs(localY) < .092) glyph = "\\";
      if ("/\\+".includes(glyph)) lighting *= localX > .04 || localY > .04 ? 1.19 : .68;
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
    const quantize = value => Math.round(value / 6) * 6;
    const ink = color(quantize(red * lighting + r), quantize(green * lighting + g), quantize(blue * lighting + b));
    return (ink << 8) | glyph.charCodeAt(0);
  }

  function triangle(target, a, b, c, va, vb, vc, face, grid) {
    const dxB = b[0] - a[0], dyB = b[1] - a[1];
    const dxC = c[0] - a[0], dyC = c[1] - a[1];
    const determinant = dxB * dyC - dyB * dxC;
    if (Math.abs(determinant) < .0001) return;
    const { cellX, cellY, columns, rows } = grid;
    const minX = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) / cellX - .5));
    const maxX = Math.min(columns - 1, Math.floor(Math.max(a[0], b[0], c[0]) / cellX - .5));
    const minY = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) / cellY - .5));
    const maxY = Math.min(rows - 1, Math.floor(Math.max(a[1], b[1], c[1]) / cellY - .5));
    for (let row = minY; row <= maxY; row++) {
      const y = (row + .5) * cellY - a[1];
      for (let col = minX; col <= maxX; col++) {
        const x = (col + .5) * cellX - a[0];
        const wb = (x * dyC - y * dxC) / determinant;
        const wc = (y * dxB - x * dyB) / determinant;
        const wa = 1 - wb - wc;
        if (Math.min(wa, wb, wc) < -.00001) continue;
        const depth = a[2] * wa + b[2] * wb + c[2] * wc;
        const index = row * columns + col;
        if (depth <= target.depth[index]) continue;
        const packed = shade(va[0] * wa + vb[0] * wb + vc[0] * wc,
          va[1] * wa + vb[1] * wb + vc[1] * wc, va[2] * wa + vb[2] * wb + vc[2] * wc,
          face);
        target.depth[index] = depth;
        target.glyphs[index] = packed & 255;
        target.colors[index] = packed >>> 8;
      }
    }
  }

  function raster(target, mesh, grid = world, projection = project) {
    for (const face of mesh) {
      const [va, vb, vc, vd] = face.vertices;
      const a = projection(...va), b = projection(...vb), c = projection(...vc), d = projection(...vd);
      triangle(target, a, b, c, va, vb, vc, face, grid);
      triangle(target, a, c, d, va, vc, vd, face, grid);
    }
  }

  function textStyle(target, size) {
    target.font = `${size}px "DejaVu Sans Mono", Consolas, monospace`;
    target.textAlign = "center";
    target.textBaseline = "middle";
  }

  function bakeWorld() {
    const geometry=area.build();
    left=Infinity; top=Infinity;
    let right=-Infinity, bottom=-Infinity;
    for (const face of geometry) {
      for (const [x,y,z] of face.vertices) {
        const u = (x*axisX - y*axisY)*unit;
        const v = ((x*axisY + y*axisX)*slope - z*rise)*unit;
        left = Math.min(u,left); right = Math.max(u,right);
        top = Math.min(v,top); bottom = Math.max(v,bottom);
      }
    }
    left -= unit; top -= unit;
    world.columns = Math.ceil((right+unit-left)/world.cellX);
    world.rows = Math.ceil((bottom+unit-top)/world.cellY);
    still=buffer(world);
    sampleSunShadow=area.sunShadows?.(geometry);
    raster(still,geometry);
    sampleSunShadow=null;
    overlay.clear();
    restingFigures=new WeakMap();
    terrainOverview=document.createElement("canvas");
    terrainOverview.width=world.columns; terrainOverview.height=world.rows;
    const brush=terrainOverview.getContext("2d");
    const image=brush.createImageData(world.columns,world.rows);
    const tone=area.paperTone;
    for (let i=0;i<still.glyphs.length;i++) {
      if (!still.glyphs[i]) continue;
      const ink=still.colors[i], j=i*4;
      image.data[j]=(ink>>16)*tone[0]+tone[3];
      image.data[j+1]=(ink>>8&255)*tone[1]+tone[4];
      image.data[j+2]=(ink&255)*tone[2]+tone[5];
      image.data[j+3]=255;
    }
    brush.putImageData(image,0,0);
    paintedActors.length=0;
    terrainPages.clear();
  }

  function terrainPage(col0,row0,cols,rows) {
    const page=document.createElement("canvas");
    page.width=cols*stampW; page.height=rows*stampH;
    const g=page.getContext("2d"), image=g.createImageData(page.width,page.height);
    const rgba=new Uint32Array(image.data.buffer);
    for (let row=0;row<rows;row++) for (let col=0;col<cols;col++) {
      const i=(row0+row)*world.columns+col0+col;
      if (!still.glyphs[i]) continue;
      const stamp=glyphStamp(still.glyphs[i],still.colors[i],"terrain");
      copyStamp(rgba,row*stampH*page.width+col*stampW,page.width,stamp);
    }
    g.putImageData(image,0,0);
    return page;
  }

  function drawTerrain() {
    const w=pageColumns*world.cellX, h=pageRows*world.cellY;
    const pagesAcross=Math.ceil(world.columns/pageColumns);
    const x0=Math.max(0,Math.floor(-viewport.dx/viewport.scale/w));
    const y0=Math.max(0,Math.floor(-viewport.dy/viewport.scale/h));
    const x1=Math.min(pagesAcross,Math.ceil((viewport.width-viewport.dx)/viewport.scale/w));
    const y1=Math.min(Math.ceil(world.rows/pageRows),Math.ceil((viewport.height-viewport.dy)/viewport.scale/h));
    // A rapid drag or map jump can expose dozens of pages in a single frame.
    const deadline=performance.now()+2;
    // Adjacent cached pages must meet on the same device-pixel boundary,
    // including at fractional zoom levels and while the camera is moving.
    const align=(value,offset)=>(Math.round((value*viewport.scale+offset)*viewport.dpr)/viewport.dpr-offset)/viewport.scale;
    for (let py=y0;py<y1;py++) for (let px=x0;px<x1;px++) {
      const key=py*pagesAcross+px, col=px*pageColumns, row=py*pageRows;
      const cols=Math.min(pageColumns,world.columns-col), rows=Math.min(pageRows,world.rows-row);
      const x=align(px*w,viewport.dx), y=align(py*h,viewport.dy);
      const dw=align(px*w+cols*world.cellX,viewport.dx)-x;
      const dh=align(py*h+rows*world.cellY,viewport.dy)-y;
      let page=terrainPages.get(key);
      if (page) terrainPages.delete(key);
      else if (performance.now()<deadline) page=terrainPage(col,row,cols,rows);
      else {
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(terrainOverview,col,row,cols,rows,x,y,dw,dh);
        ctx.imageSmoothingEnabled=true;
        continue;
      }
      terrainPages.set(key,page);
      ctx.drawImage(page,x,y,dw,dh);
    }
    const limit=Math.max(120,(x1-x0+2)*(y1-y0+2));
    while (terrainPages.size>limit) terrainPages.delete(terrainPages.keys().next().value);
  }

  function setCameraLocked(locked) {
    camera.locked=locked;
    edge={x:0,y:0};
    ignoreEdge=locked;
    if (locked) { camera.x=player.x; camera.y=player.y; }
    cameraButton.textContent=locked ? "Following you" : "Find me";
    cameraButton.setAttribute("aria-pressed",String(locked));
    cameraButton.title=locked ? "Unlock camera for scouting" : "Lock camera to your character (Space)";
    mapHelp.textContent=locked && car.occupied ? "Click a road to drive there." : locked ? "Pick a landing or a street to travel there." : "Pick a spot to look around. Choose Find me to return.";
    lastDraw=-Infinity;
    mapStamp=-Infinity;
  }

  function panCamera(dx,dy) {
    if (camera.locked) setCameraLocked(false);
    const u=dx/(viewport.scale*unit), v=dy/(viewport.scale*unit*slope);
    camera.x=Math.max(area.west+.5,Math.min(area.west+area.width-.5,camera.x+u*axisX+v*axisY));
    camera.y=Math.max(area.north+.5,Math.min(area.north+area.height-.5,camera.y-u*axisY+v*axisX));
    hovered=null;
  }

  function follow() {
    if (camera.locked) {
      const focus=ship.attack ? .24*Math.min(1,ship.attack) : 0;
      camera.x=player.x+(Sailing.wreck.x-player.x)*focus;
      camera.y=player.y+(Sailing.wreck.y-player.y)*focus;
    }
    const [u,v] = project(camera.x,camera.y);
    viewport.dx = viewport.width*.5 - u*viewport.scale;
    viewport.dy = viewport.height*(viewport.width<750 ? .61 : .59) - v*viewport.scale;
    const [px,py] = screenPoint(player.x,player.y,2.56);
    playerLabel.hidden=!!ship.attack || px<12 || px>viewport.width-12 || py<18 || py>viewport.height;
    playerLabel.style.left = `${px}px`;
    playerLabel.style.top = `${py-6}px`;
  }

  function resize() {
    const { width,height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1,2);
    const base = Math.min(76, Math.max(31, Math.min(width/(width<750 ? 9.6 : 18),height/10.9)));
    viewport = {width,height,dpr,base,scale:base*zoom/unit};
    mapStamp=-Infinity;
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    follow();
    lastDraw = -Infinity;
  }

  function sign(x, y, z, glyph, rgb, offsetX = 0, offsetY = 0) {
    const [px, py, depth] = project(x, y, z);
    const col = Math.floor(px / world.cellX) + offsetX;
    const row = Math.floor(py / world.cellY) + offsetY;
    if (col < 0 || col >= world.columns || row < 0 || row >= world.rows) return;
    const index = row * world.columns + col;
    if (Math.max(overlay.get(index)?.depth ?? -Infinity,still.depth[index]) > depth+.035) return;
    overlay.set(index,{depth,glyph:glyph.charCodeAt(0),rgb});
  }

  function circle(x, y, radius, tint, glyph = ".", phase = 0) {
    for (let i = 0; i < 18; i++) {
      const angle = i * Math.PI / 9 + phase;
      sign(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, .09, glyph, tint);
    }
  }

  // Compare fine actor glyphs with scenery at the same projected position.
  function drawActor(actor, now) {
    const isPlayer = actor === player;
    const isProjectile = Boolean(actor.type);
    const crane=actor===area.crane;
    const grid=crane || actor.cruise ? cruiseGrid : actor.vehicle ? trafficGrid :
      actor.maritime ? (actor.attack?octopusGrid:shipGrid) : actor.large ? monumentGrid : hero;
    if(!actorBuffers.has(grid)) actorBuffers.set(grid,buffer(grid));
    const pixels=actorBuffers.get(grid);
    const [footX,footY] = project(actor.x,actor.y,crane?actor.z:0);
    const anchorX = grid.columns*grid.cellX/2, anchorY = grid.rows*grid.cellY*(crane || actor.maritime || actor.vehicle ? .56 : .82);
    function localProject(x,y,z) {
      const [px,py,depth] = project(x,y,z);
      const collapse=crane || isPlayer || isProjectile || actor.vehicle || actor.pedestrian || actor.hp ? 0 : 1-actor.fall/.46;
      return [px-footX+anchorX+(footY-py)*collapse*.24,
        (py-footY)*(1-collapse*.92)+anchorY,depth];
    }
    const pose = {cast:Math.sin(Math.PI*battle.castTime/.38),dash:battle.dash ? 1 : 0};
    const model = crane ? Dalmatia.craneJib(actor,now) : actor.vehicle ? Traffic.model(actor) : actor.cruise ? Sailing.liner(actor,now) : actor.maritime ? Sailing.vessel(actor,now) : isPlayer ? World.avatar(player,now,path.length>0,pose) :
      isProjectile ? area.projectileModel(actor) : actor.pedestrian ? CityLife.model(actor) : area.enemyModel(actor,now);
    const ox = footX-anchorX, oy = footY-anchorY;
    // A resting monument has a fixed pose, position and scenery depth.
    const resting=actor.dormant && restingFigures.get(model);
    if (resting) {
      paintedActors.push({actor,ox,oy,grid,glyphs:resting.glyphs});
      ctx.drawImage(resting.image,ox,oy,grid.columns*grid.cellX,grid.rows*grid.cellY);
      return;
    }
    pixels.depth.fill(-Infinity);
    pixels.glyphs.fill(0);
    raster(pixels,model,grid,localProject);
    let hiddenEdge=null;
    for (let i=0;i<pixels.glyphs.length;i++) {
      if (!pixels.glyphs[i]) continue;
      const col=Math.floor((ox+(i%grid.columns+.5)*grid.cellX)/world.cellX);
      const row=Math.floor((oy+(Math.floor(i/grid.columns)+.5)*grid.cellY)/world.cellY);
      const sceneryDepth=still.depth[row*world.columns+col] ?? -Infinity;
      if (sceneryDepth<=pixels.depth[i]+.14) continue;
      pixels.glyphs[i]=0;
      if (!isPlayer) continue;
      // Depth retains the complete pose after hidden glyphs leave the pick mask.
      const x=i%grid.columns, y=Math.floor(i/grid.columns);
      if (x===0 || x===grid.columns-1 || y===0 || y===grid.rows-1 ||
          pixels.depth[i-1]===-Infinity || pixels.depth[i+1]===-Infinity ||
          pixels.depth[i-grid.columns]===-Infinity || pixels.depth[i+grid.columns]===-Infinity) {
        hiddenEdge ??= new Path2D();
        hiddenEdge.rect(ox+x*grid.cellX,oy+y*grid.cellY,grid.cellX,grid.cellY);
      }
    }
    if (hiddenEdge) {
      ctx.save();
      ctx.globalCompositeOperation="difference";
      ctx.fillStyle="#fff";
      ctx.fill(hiddenEdge);
      ctx.restore();
    }
    if (!crane && !isProjectile && !actor.vehicle && !actor.pedestrian) {
      const glyphs=pixels.glyphs.slice();
      paintedActors.push({actor,ox,oy,grid,glyphs});
      if (actor.dormant) {
        const image=document.createElement("canvas");
        const w=grid.columns*grid.cellX, h=grid.rows*grid.cellY;
        image.width=Math.ceil(w*2); image.height=Math.ceil(h*2);
        const g=image.getContext("2d");
        g.scale(image.width/w,image.height/h);
        paintFigure(g,grid,pixels,0,0,undefined,true);
        restingFigures.set(model,{glyphs,image});
        ctx.drawImage(image,ox,oy,w,h);
        return;
      }
    }
    const flash=isPlayer ? battle.hurt : actor.hurt;
    const flashInk=flash>.12 && !motionPreference.matches ? (isPlayer ? 0xe29a89 : 0xffdfbd) : undefined;
    const crowdFade=actor.pedestrian && Math.hypot(actor.x-player.x,actor.y-player.y)<.84;
    if (crowdFade) ctx.globalAlpha=.46;
    paintFigure(ctx,grid,pixels,ox,oy,flashInk,crane || actor.large || actor.maritime || actor.vehicle,!crane);
    if (crowdFade) ctx.globalAlpha=1;
  }

  // Compose the fine ASCII body into one small bitmap per actor. Letters are
  // rasterized once and their shaded cells are reused across poses.
  const stampW=6, stampH=8;
  const letterCanvas=document.createElement("canvas");
  letterCanvas.width=stampW; letterCanvas.height=stampH;
  const letterBrush=letterCanvas.getContext("2d",{willReadFrequently:true});
  textStyle(letterBrush,stampW*1.59);
  const letters=new Map(), stamps={figure:new Map(),sculpture:new Map(),terrain:new Map()};
  const figureLayers=new WeakMap();

  function glyphStamp(glyph,ink,kind) {
    const key=ink*256+glyph, cache=stamps[kind];
    let stamp=cache.get(key);
    if (stamp) return stamp;
    let mask=letters.get(glyph);
    if (!mask) {
      letterBrush.clearRect(0,0,stampW,stampH);
      letterBrush.fillText(String.fromCharCode(glyph),stampW/2,stampH/2,stampW);
      mask=letterBrush.getImageData(0,0,stampW,stampH).data;
      letters.set(glyph,mask);
    }
    const terrain=kind==="terrain", sculpture=kind==="sculpture";
    const paper=sculpture?.86:.66, letter=sculpture?1.20:1.40;
    const rgba=new Uint8ClampedArray(mask.length);
    for (let channel=0;channel<3;channel++) {
      const value=ink>>(16-channel*8)&255;
      const dark=terrain ? value*area.paperTone[channel]+area.paperTone[channel+3] : value*paper;
      const bright=terrain ? value : Math.min(255,value*letter+12);
      for (let i=0;i<rgba.length;i+=4) rgba[i+channel]=dark+(bright-dark)*mask[i+3]/255;
    }
    for (let i=3;i<rgba.length;i+=4) rgba[i]=255;
    stamp=new Uint32Array(rgba.buffer);
    if (cache.size>=8192) cache.clear();
    cache.set(key,stamp);
    return stamp;
  }

  function copyStamp(rgba,dest,stride,stamp) {
    for (let sy=0;sy<stampH;sy++,dest+=stride) {
      for (let sx=0;sx<stampW;sx++) rgba[dest+sx]=stamp[sy*stampW+sx];
    }
  }

  function paintFigure(target,grid,pixels,ox,oy,flashInk,sculpture=false,outline=true) {
    let layer=figureLayers.get(grid);
    if (!layer) {
      const sheet=document.createElement("canvas");
      sheet.width=grid.columns*stampW; sheet.height=grid.rows*stampH;
      const brush=sheet.getContext("2d");
      const image=brush.createImageData(sheet.width,sheet.height);
      layer={sheet,brush,image,rgba:new Uint32Array(image.data.buffer)};
      figureLayers.set(grid,layer);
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
            if(outline) target.fillRect(ox+(runStart-1)*grid.cellX,oy+(row-1)*grid.cellY,
              (col-runStart+2)*grid.cellX,3*grid.cellY);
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
    const w=right-left, h=bottom-top;
    brush.putImageData(image,0,0,left*stampW,top*stampH,w*stampW,h*stampH);
    target.drawImage(sheet,left*stampW,top*stampH,w*stampW,h*stampH,
      ox+left*grid.cellX,oy+top*grid.cellY,w*grid.cellX,h*grid.cellY);
  }

  function portrait(canvas,appearance,angle) {
    const target=canvas.getContext("2d"),pixels=buffer(hero);
    const anchorX=hero.columns*hero.cellX/2,anchorY=hero.rows*hero.cellY*.82;
    const model=World.avatar({x:0,y:0,angle,appearance},0,false);
    function studioProject(x,y,z) {
      const forward=x*axisY+y*axisX;
      return [anchorX+(x*axisX-y*axisY)*unit,anchorY+(forward*slope-z*rise)*unit,forward*rise+z*slope];
    }
    raster(pixels,model,hero,studioProject);
    target.clearRect(0,0,canvas.width,canvas.height);
    const scale=Math.min(canvas.width/100,canvas.height/118);
    target.save();
    target.translate(canvas.width*.5,canvas.height*.88);
    target.scale(scale,scale);
    paintFigure(target,hero,pixels,-anchorX,-anchorY);
    target.restore();
  }

  function showIdentity() {
    const name=player.appearance.name;
    const hudName=document.querySelector("#hero-name");
    hudName.textContent=name; hudName.title=name;
    playerLabel.textContent=name;
    document.querySelector("#end-label").textContent="For "+name;
    portrait(document.querySelector("#hud-portrait"),player.appearance,-.48);
    lastHud=""; lastDraw=-Infinity;
  }

  function onScreen(entity) {
    const [x,y]=screenPoint(entity.x,entity.y,entity===area.crane?entity.z:0);
    const margin=unit*viewport.scale*(entity.cruise || entity===area.crane?7:3);
    return x>-margin && y>-margin && x<viewport.width+margin && y<viewport.height+margin;
  }

  function arc(x,y,r,z,ink,glyph,n=48,phase=0) {
    for (let i=0;i<n;i++) {
      const angle=phase+i*2*Math.PI/n;
      sign(x+Math.cos(angle)*r,y+Math.sin(angle)*r,z,glyph,ink);
    }
  }

  function combatGlyphs(now) {
    for (const e of battle.enemies) {
      if (!e.hp || !onScreen(e)) continue;
      if (e===battle.target) circle(e.x,e.y,.73,0xffa177,"+");
      if (e.stun>0) sign(e.x,e.y,2.05,"*",0xffce7e);
      if (!e.wind) continue;
      const progress=1-e.wind.left/e.wind.duration;
      const attack=area.encounter.kinds[e.kind].attack;
      if (attack==="slam") {
        arc(e.x,e.y,2.15,.16,0xff734d,"!",56);
        arc(e.x,e.y,.20+1.95*progress,.16,0xf7ae66,".");
      } else if (attack==="pounce") {
        const dx=e.wind.aim.x-e.x,dy=e.wind.aim.y-e.y;
        for (let i=1;i<=7;i++) {
          const t=i/8;
          sign(e.x+t*dx,e.y+t*dy,.15,i<progress*8?"*":"·",0xeeba61);
        }
        arc(e.wind.aim.x,e.wind.aim.y,.76,.16,0xffc77a,"+",24);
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
      if (fx.type==="nova" || fx.type==="slam") {
        const nova=fx.type==="nova";
        const r=Math.max(.15,(nova?3.2:2.15)*t);
        arc(fx.x,fx.y,r,.24,nova?0xffda82:0xfe7357,"*",56);
        arc(fx.x,fx.y,r*.82,.13,nova?0xdf974f:0xd65f4e,"+",28);
      } else if (fx.type==="pickup") {
        for (let i=0;i<12;i++) {
          const a=i*Math.PI/6+t;
          sign(fx.x+Math.cos(a)*(1-t)*.65,fx.y+Math.sin(a)*(1-t)*.65,.22+2*t,
            i%2?"*":"+",0xffd38a);
        }
      } else if (fx.type==="echo") {
        for (let i=0;i<8;i++) sign(fx.x,fx.y,.20+i*.20,i%2?":":"/",0x75bbcf);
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

  function combatLabels() {
    textStyle(ctx,9/Math.min(1,viewport.scale));
    for (const e of battle.enemies) {
      if (!e.hp || !onScreen(e)) continue;
      const inspecting=e.dormant && (e.kind==="sphinx" || e.kind==="kerum") && Math.hypot(player.x-e.x,player.y-e.y)<7;
      if (!inspecting && !e.alert && e!==battle.target) continue;
      const lift=e.pounce ? .63*Math.sin(Math.PI*e.pounce.age/e.pounce.duration) : 0;
      const [x,y]=project(e.x,e.y,lift+(e.labelHeight ?? (e.large?5.86:e.model==="hound"?1.52:2.26)));
      if (inspecting) {
        const name=area.encounter.kinds[e.kind].name, w=ctx.measureText(name).width;
        const h=11/Math.min(1,viewport.scale);
        ctx.fillStyle="#21201c"; ctx.fillRect(x-w/2-3,y-h*.5,w+6,h);
        ctx.fillStyle="#ffe4aa"; ctx.fillText(name,x,y);
        continue;
      }
      const fill=Math.ceil(e.hp/e.maxHp*6);
      const label=e.wind?"!":(e===battle.target || e.phase==="rise")?area.encounter.kinds[e.kind].name:"";
      ctx.fillStyle="#190f16";
      ctx.fillRect(x-21,y-5,42,10);
      ctx.fillStyle=e.wind?"#ffd595":"#f4a193";
      ctx.fillText("["+"|".repeat(fill)+".".repeat(6-fill)+"]",x,y);
      if (label) {
        const w=ctx.measureText(label).width+6;
        ctx.fillStyle="#241a1a"; ctx.fillRect(x-w/2,y-17,w,10);
        ctx.fillStyle="#ffe4aa"; ctx.fillText(label,x,y-12);
      }
    }
    for (const fx of battle.effects) {
      if (fx.type!=="damage" || !onScreen(fx)) continue;
      const height=2.08+(motionPreference.matches?0:fx.age*.95);
      const [x,y]=project(fx.x,fx.y,height);
      ctx.fillStyle=fx.hostile?"#ff9689":"#fff1b9";
      ctx.fillText("-"+fx.amount,x+12,y);
    }
  }

  function paint() {
    paintedActors.length = 0;
    overlay.clear();
    const animationTime = motionPreference.matches ? 0 : time;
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
    combatGlyphs(animationTime);
    if(!ship.afloat && !car.occupied) circle(player.x,player.y,.78,0x81fff0,"+");

    const {dpr,scale,dx,dy,width,height} = viewport;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*dx,dpr*dy);
    area.drawSea(ctx,-dx/scale,-dy/scale,width/scale,height/scale,animationTime);
    seaSurface(animationTime);
    drawTerrain();
    textStyle(ctx,world.cellX*1.50);
    for (const [i,{glyph,rgb}] of overlay) {
      const x = i%world.columns*world.cellX, y=Math.floor(i/world.columns)*world.cellY;
      ctx.fillStyle="#121511";
      ctx.fillRect(x,y,world.cellX,world.cellY);
      output(ctx,i,glyph,rgb);
    }
    const actors=battle.enemies.filter(e=>(e.hp>0 || e.fall>0) && onScreen(e));
    for (const person of cityLife.at(animationTime)) if (onScreen(person)) actors.push(person);
    for (const shot of battle.shots) if (shot.type && onScreen(shot)) actors.push(shot);
    for(const vehicle of traffic.vehicles) if(onScreen(vehicle)) actors.push(vehicle);
    if(onScreen(area.crane)) actors.push(area.crane);
    if(onScreen(voyage.cruise)) actors.push(voyage.cruise);
    if(onScreen(voyage.boat)) actors.push(voyage.boat);
    if(onScreen(car)) actors.push(car);
    if (!ship.afloat && !car.occupied && onScreen(player)) actors.push(player);
    actors.sort((a,b)=>(a.x-b.x)*axisY+(a.y-b.y)*axisX);
    for (const actor of actors) drawActor(actor,animationTime);
    combatLabels();
    if (marker?.blocked && time-marker.time<.45) {
      const [x,y]=project(marker.x,marker.y,.08);
      textStyle(ctx,15);
      ctx.fillStyle="#f3947b";
      ctx.fillText("x",x,y);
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
  function mapLayout() {
    const {west,north,width,height}=expandedMap && oldTownDetail ? oldTown : area;
    const size=Math.min((minimap.width-20)/width,(minimap.height-18)/height);
    return {west,north,width,height,size,left:(minimap.width-width*size)/2-west*size,
      top:(minimap.height-height*size)/2-north*size};
  }

  function drawMinimap() {
    const small = mapContext;
    const layout=mapLayout();
    const {size,left,top,west,north,width,height}=layout;
    if (!mapCache) {
      mapCache=document.createElement("canvas");
      mapCache.width=minimap.width; mapCache.height=minimap.height;
      const g=mapCache.getContext("2d");
      g.fillStyle="#e4d7b8";
      g.fillRect(0,0,minimap.width,minimap.height);
      area.rows.forEach((row, j) => Array.from(row).forEach((tile, i) => {
        const x=area.west+i, y=area.north+j;
        if (tile === " " || !onMap(x,y,layout)) return;
        g.fillStyle = area.mapColors ? area.mapColors[tile] : tile === "#" ? "#3d3932" : tile === "~" ? "#38656a" : "+-".includes(tile) ? "#ae865a" : "#867c69";
        g.fillRect(left+x*size,top+y*size,size+.3,size+.3);
      }));
    }
    small.clearRect(0,0,minimap.width,minimap.height);
    small.drawImage(mapCache,0,0);
    if(onMap(Sailing.wreck.x,Sailing.wreck.y,layout)) {
      small.beginPath();
      small.arc(left+Sailing.wreck.x*size,top+Sailing.wreck.y*size,17*size,0,2*Math.PI);
      small.fillStyle="#40253870";small.fill();
      small.strokeStyle="#e09e8166";small.lineWidth=1;small.stroke();
    }
    if (viewport) {
      small.save();
      small.beginPath();
      small.rect(left+west*size,top+north*size,width*size,height*size);
      small.clip();
      small.beginPath();
      const corners=[[0,0],[viewport.width,0],[viewport.width,viewport.height],[0,viewport.height]];
      corners.forEach(([sx,sy],i)=>{
        const pos=unproject(sx,sy);
        if (!i) small.moveTo(left+pos.x*size,top+pos.y*size);
        else small.lineTo(left+pos.x*size,top+pos.y*size);
      });
      small.closePath();
      small.strokeStyle=camera.locked?"#c0d4b3":"#ffcf80";
      small.lineWidth=1.4;
      small.stroke();
      small.restore();
    }
    const diamond = (point, fill, radius) => {
      if (!onMap(point.x,point.y,layout)) return;
      const x = left + point.x * size, y = top + point.y * size;
      small.beginPath();
      small.moveTo(x, y - radius);
      small.lineTo(x + radius, y);
      small.lineTo(x, y + radius);
      small.lineTo(x - radius, y);
      small.closePath();
      small.fillStyle = fill;
      small.fill();
    };
    if (expandedMap) for (const enemy of battle.enemies) {
      if (enemy.hp && !enemy.dormant) diamond(enemy,"#db746c",2.7);
    }
    if (expandedMap) {
      small.save();
      small.font="bold 8px monospace";
      small.textBaseline="bottom";
      small.textAlign="center";
      const labels=sites.map((site,index)=>{
        const [tx,ty]=site.approach, px=left+(tx+.5)*size, py=top+(ty+.5)*size;
        const [dx,dy]=site.labelOffset || [0,0];
        const w=small.measureText(site.name).width+5;
        const x=Math.max(w/2,Math.min(minimap.width-w/2,px+dx));
        return {site,px,py,x,y:py-4+dy,w,selected:index===destinations.selectedIndex};
      }).filter(({site})=>(site!==carSite || !car.occupied) && onMap(...site.approach,layout));
      // Keep every pin visible. On the regional chart give the selected name
      // first choice of space, then fit nearby names above or below their pins.
      const shown=[];
      for (const label of [...labels].sort((a,b)=>Number(b.selected)-Number(a.selected))) {
        const shifts=oldTownDetail?[0]:[0,11,-11,22,-22];
        for (const dy of shifts) {
          const y=Math.max(10,Math.min(minimap.height-2,label.y+dy));
          if (!oldTownDetail && shown.some(r=>Math.abs(r.x-label.x)<(r.w+label.w)/2+2 && Math.abs(r.y-y)<11)) continue;
          shown.push({...label,y}); break;
        }
      }
      for (const {px,py,x,y,w,selected} of shown) {
        small.beginPath();
        small.moveTo(px,py);
        small.lineTo(Math.max(x-w/2,Math.min(px,x+w/2)),Math.max(y-8,Math.min(py,y+1)));
        small.strokeStyle=selected?"#fff6ad":"#483a26";
        small.lineWidth=selected?1.5:1;
        small.stroke();
      }
      for (const {site,selected} of labels) {
        const [tx,ty]=site.approach;
        diamond({x:tx+.5,y:ty+.5},selected?"#fff6ad":"#efd69e",selected?3.5:2.5);
      }
      for (const {site,x,y,w,selected} of shown) {
        small.fillStyle=selected?"#ffe5a3":"#192920f5";
        small.fillRect(x-w/2,y-8,w,9);
        small.fillStyle=selected?"#302b20":"#fff0c5";
        small.fillText(site.name,x,y+1);
      }
      small.restore();
    }
    diamond(voyage.cruise,"#fff2ce",5);
    diamond(voyage.boat,"#f4bb6e",4);
    if(car.occupied && car.route.length) diamond(car.route.at(-1),"#f8d892",3);
    if(ship.afloat && ship.course.length) diamond(ship.course[ship.course.length-1],"#fff4bc",3);
    diamond(player, "#88ebd6", 5.5);
  }

  function updateHud() {
    const x = Math.floor(player.x), y = Math.floor(player.y);
    const hp=Math.ceil(battle.hp);
    const nearby=ship.afloat?voyage.nearbyPort():ship.port;
    const transfer=voyage.canTransfer();
    const riding=ship.afloat || car.occupied;
    driveControls.hidden=!car.occupied;
    if(skillbar.hidden!==riding) {
      skillbar.hidden=riding;
      helm.hidden=!riding;
      canvas.title=car.occupied?"Click a road or drive with WASD or arrows. Press F to park.":ship.afloat?"Select open water to set a course":"Select the ground to walk or a foe to attack";
      if(car.occupied) canvas.setAttribute("aria-label",canvas.title);
      else if(ship.afloat) canvas.setAttribute("aria-label","Sail the Adriatic. Select open water to set a course. Press F to board, dock or go ashore when an action appears.");
      else canvas.setAttribute("aria-label","Walk through Split. Select the ground to move or a foe to attack. Q casts Starbolt, W casts Ember Nova, and E casts Veilstep.");
    }
    if(ship.afloat) {
      // The boat model faces south at zero rotation. The compass face has north at the top.
      const degrees=Math.round(ship.angle*180/Math.PI+180);
      const heading=compassPoints[((Math.round(degrees/45)%8)+8)%8];
      const title=ship.attack?"Taking on water":"Heading "+heading;
      const goal=ship.course[ship.course.length-1];
      const hint=ship.attack?"Rudder unresponsive":goal?Math.ceil(Sailing.distance(ship,goal))+" tiles to your mark":
        ship.cruise?(nearby?"Berth within reach":"Select a shore to find a berth"):
        transfer?"Cruise ship alongside":nearby?"Shore within reach":"Pick open water to set a course";
      if(helmHeading.textContent!==title) helmHeading.textContent=title;
      if(helmCourse.textContent!==hint) helmCourse.textContent=hint;
      const rotation="rotate("+degrees+"deg)";
      if(needle.style.transform!==rotation) needle.style.transform=rotation;
    }
    if(car.occupied) {
      helmHeading.textContent="At the wheel";
      helmCourse.textContent="Click a road · WASD or arrows";
      needle.style.transform="rotate("+(car.angle*180/Math.PI+90)+"deg)";
    }
    const enterable=!ship.afloat && drive.canEnter(player);
    const boardable=!car.occupied && (voyage.canBoard(player) || voyage.canBoard(player,voyage.cruise));
    const hideBoatAction=finished || expandedMap || !!ship.attack || !(ship.afloat?(nearby || transfer):boardable || enterable || car.occupied);
    if(boatAction.hidden!==hideBoatAction) boatAction.hidden=hideBoatAction;
    const action=car.occupied?"Park and get out":enterable?"Drive 4×4":
      ship.afloat && ship.cruise?(nearby && !nearby.land?"Return to small boat":"Dock cruise ship"):(transfer || voyage.canBoard(player,voyage.cruise))?"Board cruise ship":ship.afloat?"Go ashore":"Board ship";
    if(boatAction.textContent!==action)boatAction.textContent=action;
    boatAction.title=action+" (F)";
    const storm=ship.afloat && !ship.cruise && Sailing.distance(ship,Sailing.wreck)<17;
    const character = battle.hp<=0 ? "Fallen" : car.occupied ? "Driving" : ship.attack?"Ship sinking" : ship.afloat && ship.cruise?"Cruise helm":ship.afloat?(storm?"Storm waters":"Under sail") : battle.dash ? "Veilstepping" :
      battle.target?.hp ? area.encounter.kinds[battle.target.kind].name : path.length ? "Walking" : "On foot";
    if (hpBar.value!==hp) {
      hpBar.value=hp;
      hpText.textContent=hp+" / 100";
    }
    for (const [id,{button,timer}] of Object.entries(skillButtons)) {
      const wait=battle.cooldown[id];
      const text=wait>0 ? Math.ceil(wait*10)/10+"s" : Combat.abilities[id].role;
      if (timer.textContent!==text) timer.textContent=text;
      const disabled=riding || finished || wait>0 || Boolean(battle.dash) || expandedMap;
      if (button.disabled!==disabled) button.disabled=disabled;
    }
    const room=area.roomAt(camera.x,camera.y)?.name ?? "Split";
    const chartPosition=Math.floor(camera.x)+", "+Math.floor(camera.y);
    const key = `${x},${y},${character},${room},${chartPosition},${nearby?.name},${boardable}`;
    if (key === lastHud) return;
    lastHud = key;
    roomName.textContent = room;
    if (status.textContent !== character) status.textContent = character;
    coordinates.textContent=chartPosition;
    const note = ship.attack ? "Something’s got hold of the keel." : storm ? "Broken mast ahead. Give the wreck a wide berth." : "";
    if (note!==objective.textContent) objective.textContent=note;
    objective.hidden=!note || finished;
    drawMinimap();
  }

  function reset() {
    driveInputs.clear(); drive.reset(); markCar();
    traffic.reset();
    voyage.reset();ship=voyage.active;boarding=false;sailAfterBoard=null;walkAfterLanding=null;
    fight.reset();
    finished=false;
    complete.hidden=true;
    stage.inert=false; controls.inert=false;
    player.angle=-.25;
    zoom=1;
    zoomLabel.textContent="ZOOM 100%";
    startInSplit();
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
  }

  function startInSplit() {
    fight.enterArea(area,area.encounter);
    cancelGesture();
    pendingMove=null;
    path=[];
    aim=null;
    hovered=null;
    marker=null;
    chaseTimer=0;
    Object.assign(player,area.start);
    setCameraLocked(true);
    if (!still) bakeWorld();
    mapCache=null;
    lastHud="";
    resize();
    setMapExpanded(false);
    updateHud();
    canvas.focus({preventScroll:true});
  }

  function endRun() {
    finished=true;
    pendingMove=null;
    path=[];
    battle.target=null;
    setMapExpanded(false);
    stage.inert=true; controls.inert=true;
    const cause=ship.attack?"octopus":battle.fatalHit;
    const letters={
      bus:["The bus to Spinut.", "Your lantern is at the terminus. The driver left it on the bench by the timetable.", "The dispatcher at Promet Split", "Struck by a Promet Split bus"],
      car:["At the crossing.", "We found your lantern beside the kerb. I left it with the shopkeeper on the corner.", "A neighbour in Split", "Struck by a car"],
      delivery:["A missed delivery.", "Your lantern was by the van’s loading door. It’s on the counter now.", "The shopkeeper", "Struck by a delivery truck"],
      coach:["The airport coach.", "Your lantern is in the coach bay. Ask at the stop before crossing the forecourt.", "The coach dispatcher at Resnik", "Struck by an airport coach"],
      minibus:["Along the bay.", "I put your lantern on the stone seat by the waterfront stop.", "A passenger in Kaštela", "Struck by the Kaštela minibus"],
      flatbed:["A roadside stop.", "The driver left your lantern at the kiosk in Solin.", "The kiosk keeper", "Struck by a flatbed truck"],
      octopus:["One boat short.", "An oar came up in my sardine net this morning. I’ve put it by the steps. You can ask the octopus for the rest.", "Tonći, down at Mandrač", "Lost at sea · Red Shoal"],
      book:["A very heavy book.", "We heard it hit the paving from the flower stall. By the time I looked up, Grgur was back on his plinth, looking innocent.", "The flower seller at the Golden Gate", "Struck by Grgur’s book"],
      prsut:["Pršut on the promenade.", "I picked up your lantern by the hoarding. Next time, duck when he lifts his arm.", "A passerby on Zapadna obala", "Struck by Kerum’s pršut"],
      sphinx:["About your sandal.", "The sphinx is back on its plinth. Your sandal’s still under one paw. I thought I’d leave it there.", "The sacristan at the Peristil", "Caught by the sphinx"],
      street:["I kept your place.", "Someone brought your lantern back to the square. I’ve hung it by the door so you can find us again.", "The innkeeper on the Pjaca", "Fallen in Split"]
    };
    const [heading,note,sender,place]=letters[cause] || letters.street;
    complete.dataset.cause=cause || "street";
    document.querySelector("#complete-title").textContent=heading;
    document.querySelector("#end-summary").textContent=note;
    document.querySelector("#end-witness").textContent="— "+sender;
    document.querySelector("#end-place").textContent=place;
    complete.hidden=false;
    replay.focus();
  }

  function useAbility(id) {
    if (finished || expandedMap || ship.afloat || car.occupied) return;
    const destination=id==="dash" ? aim || path[0] : aim;
    if (!fight.cast(id,destination)) return;
    if (id==="dash") {
      path=[]; marker=null; battle.target=null;
    }
    updateHud();
  }

  function pursue(dt) {
    const target=battle.target;
    if (target?.dormant) battle.target=null;
    if (!battle.target?.hp || battle.dash) return;
    if (fight.canBolt(target)) {
      path=[];
      if (battle.cooldown.bolt===0) fight.cast("bolt",target);
      return;
    }
    chaseTimer-=dt;
    if (chaseTimer<=0) {
      chaseTimer=.55;
      if (!moveTo(target.approach || {x:target.x,y:target.y},true)) battle.target=null;
    }
  }

  function tick(stamp) {
    const dt = lastTime ? Math.min(.05, (stamp - lastTime) / 1000) : 0;
    lastTime = stamp;
    if (wardrobe.open) { requestAnimationFrame(tick); return; }
    time += dt;
    if (marker && time - marker.time > (marker.blocked ? .45 : 2.4)) marker = null;
    if (!finished && !expandedMap) {
      const walkingFrom=ship.afloat || car.occupied?null:{x:player.x,y:player.y};
      if(ship.afloat) {
        const wasAttacking=ship.attack>0;
        if(voyage.step(dt,player)) battle.hp=0;
        if(ship.attack && !wasAttacking) setCameraLocked(true);
        if(walkAfterLanding && !ship.course.length && goAshore(walkAfterLanding)) {
          const next=walkAfterLanding;walkAfterLanding=null;moveTo(next);
        }
      } else if(car.occupied) {
        const held=new Set(driveInputs.values());
        drive.step(dt,player,Number(held.has("gas"))-Number(held.has("reverse")),
          Number(held.has("right"))-Number(held.has("left")),traffic.vehicles);
      } else pursue(dt);
      fight.step(dt);
      if (battle.hp<=0) endRun();
      else {
        if (pendingMove && !battle.dash) {
          const destination=pendingMove;
          pendingMove=null;
          moveTo(destination);
        }
        if(!ship.afloat && !car.occupied) move(dt);
        const hit=traffic.step(dt,walkingFrom,player,car);
        if(hit) {
          battle.hp=0; battle.fatalHit=hit; endRun();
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
    updateHud();
    if (viewport && !finished && !expandedMap && (edge.x || edge.y)) {
      panCamera(edge.x*dt*760,edge.y*dt*760);
    }
    const redraw=lastDraw===-Infinity;
    const intervals=Math.floor((stamp-lastDraw+.5)/frameInterval);
    if (viewport && (redraw || (!expandedMap && !finished && intervals>=1))) {
      viewport.scale=viewport.base*zoom/unit;
      follow();
      paint();
      if (mapStamp===-Infinity || (!camera.locked && stamp-mapStamp>=100)) { drawMinimap(); mapStamp=stamp; }
      lastDraw=redraw ? stamp : lastDraw+intervals*frameInterval;
    }
    requestAnimationFrame(tick);
  }

  function pointerTarget(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
    if(ship.afloat || car.occupied)return unproject(x,y);
    return floorNear(unproject(x,y),event.pointerType==="touch" ? .28 : .14);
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
    if(!destination || ship.attack) return false;
    walkAfterLanding=null;
    if(area.walkable(Math.floor(destination.x),Math.floor(destination.y))) {
      if(!voyage.sailToLand(destination))return false;
      walkAfterLanding=destination;
    }else if(!voyage.steerWater(destination))return false;
    marker=null;mapStamp=-Infinity;return true;
  }
  function goAshore(preferred=null) {
    if(!voyage.land(player,preferred)) return false;
    ship=voyage.active;
    return true;
  }
  function operateVehicle() {
    if(finished || expandedMap || ship.attack)return;
    if(car.occupied) {
      if(!drive.leave(player,traffic.vehicles)) return;
      driveInputs.clear(); markCar();
    } else if(!ship.afloat && drive.enter(player)) {
      driveInputs.clear();
    } else if(voyage.boardCruise(player)) {
      ship=voyage.active;walkAfterLanding=null;
    } else if(ship.afloat){if(!goAshore())return;walkAfterLanding=null;}
    else {
      const vessel=voyage.canBoard(player,voyage.cruise)?voyage.cruise:ship;
      if(!voyage.board(player,vessel)) return;
      ship=voyage.active;
    }
    boarding=false;sailAfterBoard=null;path=[];marker=null;pendingMove=null;battle.target=null;battle.dash=null;
    setCameraLocked(true);mapStamp=-Infinity;canvas.focus({preventScroll:true});
  }
  boatAction.addEventListener("click",operateVehicle);
  function moveTo(destination, chasing=false) {
    if(car.occupied) {
      const ok=drive.driveTo(destination);
      if(ok) {marker={...car.route.at(-1) || destination,time};mapStamp=-Infinity;}
      return ok;
    }
    if(ship.afloat)return steer(destination);
    boarding=false;sailAfterBoard=null;walkAfterLanding=null;
    if(destination && localPort(player)!==localPort(destination))return false;
    if (!destination) return false;
    destination=area.standingPoint(destination);
    if (!destination) return false;
    const tx=Math.floor(destination.x), ty=Math.floor(destination.y);
    if (battle.dash) {
      // Replan from the landing position after collision has resolved.
      pendingMove=destination;
    } else if (area.canTravel(player,destination)) {
      path=[destination];
    } else {
      const route=area.route(player,tx,ty);
      if (!route) return false;
      if (!route.length || !area.canTravel(player,route[0])) {
        route.unshift({x:Math.floor(player.x)+.5,y:Math.floor(player.y)+.5});
      }
      // Keep the last safe tile center when the requested point lies around a corner.
      const approach=route.length>1 ? route[route.length-2] : player;
      if (route.length && area.canTravel(approach,destination)) route.pop();
      const last=route[route.length-1];
      if (!last || last.x!==destination.x || last.y!==destination.y) route.push(destination);
      path=route;
    }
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
      if (actor!==player && actor!==car && !actor.hp) continue;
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
    return nearest;
  }

  function issuePointerOrder(event) {
    canvas.focus({ preventScroll: true });
    if (expandedMap) setMapExpanded(false);
    if(car.occupied) {
      const destination=pointerTarget(event);
      if(!moveTo(destination) && destination) marker={...destination,time,blocked:true};
      return;
    }
    const enemy=enemyAt(event);
    if(enemy===car && !ship.afloat) {
      if(drive.canEnter(player)) operateVehicle();
      else moveTo(drive.doors()[0]);
      return;
    }
    if(enemy===voyage.cruise && !ship.cruise) {
      if(voyage.canTransfer()) operateVehicle();
      else if(ship.afloat) steer(voyage.cruise.berth.tender);
      else if(voyage.cruise.port) requestBoard(null,voyage.cruise);
      else requestBoard(voyage.cruise.berth.tender,voyage.boat);
      return;
    }
    if(ship.afloat){steer(pointerTarget(event));return;}
    if(enemy?.maritime){requestBoard(null,enemy);return;}
    if (enemy?.dormant) { moveTo(enemy.approach); return; }
    if (enemy) {
      pendingMove=null; lastDraw=-Infinity;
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
    if (!viewport || finished || drag || event.button>2) return;
    event.preventDefault();
    if (event.button===1 || event.pointerType==="touch") {
      canvas.focus({preventScroll:true});
      const panning=event.button===1;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,panning};
      edge={x:0,y:0};
      canvas.setPointerCapture(event.pointerId);
      if (panning) { setCameraLocked(false); canvas.style.cursor="grabbing"; }
      return;
    }
    issuePointerOrder(event);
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
    aim=pointerTarget(event);
    hovered=aim;
    canvas.style.cursor = enemyAt(event) ? "pointer" : aim ? "crosshair" : "default";
  });
  canvas.addEventListener("pointerleave", () => { hovered = null; aim=null; });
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

  canvas.addEventListener("wheel", event => {
    if (!viewport || finished || event.ctrlKey || event.metaKey || event.deltaY === 0) return;
    event.preventDefault();
    const next = Math.min(1.1, Math.max(.4, Math.round((zoom - Math.sign(event.deltaY) * .10) * 10) / 10));
    if (next === zoom) return;
    zoom = next;
    mapStamp=-Infinity;
    hovered = null;
    zoomLabel.textContent = `ZOOM ${Math.round(zoom * 100)}%`;
    lastDraw = -Infinity;
  }, { passive: false });

  function sizeMap(open) {
    minimap.width=open && !oldTownDetail?520:300;
    minimap.height=open?(oldTownDetail?210:Math.round(500*area.height/area.width)+18):186;
    mapCache=null;
  }

  function setDetail(enabled) {
    oldTownDetail=enabled;
    const [x,y]=sites[destinations.selectedIndex].approach;
    if (enabled && !onMap(x,y,oldTown)) destinations.selectedIndex=0;
    mapDetail.setAttribute("aria-pressed",String(enabled));
    updateMapAction();
    sizeMap(expandedMap);
    drawMinimap();
  }
  mapDetail.addEventListener("click",()=>setDetail(!oldTownDetail));

  function setMapExpanded(open) {
    if (expandedMap!==open) sizeMap(open);
    expandedMap = open;
    if(open) driveInputs.clear();
    edge={x:0,y:0};
    mapPanel.classList.toggle("expanded",open);
    updateMapAction();
    drawMinimap();
    mapToggle.setAttribute("aria-expanded",String(open));
    mapToggle.setAttribute("aria-label",(open ? "Collapse " : "Expand ")+(area.mapName).toLowerCase());
  }

  for (const [id,{button}] of Object.entries(skillButtons)) {
    const ability=Combat.abilities[id];
    button.title=ability.name+" ("+ability.key+") · "+ability.description;
    button.addEventListener("click",() => {
      useAbility(id);
      if (!finished) canvas.focus({preventScroll:true});
    });
  }
  function updateMapAction(){
    const site=sites[destinations.selectedIndex];
    const submit=document.querySelector("#city-directions button");
    submit.disabled=!!(car.occupied && (site?.sea || site?.port || site===carSite));
    if(car.occupied) {submit.textContent="Drive nearby";return;}
    const bySea=ship.afloat || site?.sea || (site && localPort({x:site.approach[0],y:site.approach[1]})!==localPort(player));
    submit.textContent=bySea?"Sail here":"Walk here";
  }
  destinations.addEventListener("change",()=>{
    updateMapAction();
    const [x,y]=sites[destinations.selectedIndex].approach;
    if (oldTownDetail && !onMap(x,y,oldTown)) setDetail(false);
    else drawMinimap();
  });
  for (const [index,site] of sites.entries()) destinations.add(new Option(site.title || site.name,String(index)));
  document.querySelector("#city-directions").addEventListener("submit",event=>{
    event.preventDefault();
    if (finished) return;
    const site=sites[destinations.selectedIndex], [x,y]=site.approach;
    setCameraLocked(true); setMapExpanded(false);
    const berth=site.berth;
    const goal=berth?(ship.cruise?berth.water:berth.tender):site.sea?Sailing.wreck:site.port?.water;
    if(ship.cruise && site.port && (ship.afloat || localPort(player)!==site.port)) {
      walkAfterLanding=null;
      if(ship.afloat) voyage.sailToLand(site.port.land);
      else requestBoard(site.port.land);
      canvas.focus({preventScroll:true});return;
    }
    if(car.occupied) {
      const point={x:x+.5,y:y+.5};
      if(drive.driveTo(point,true)) marker={...car.route.at(-1) || point,time};
      else marker={...point,time,blocked:true};
    }else if(goal && (ship.afloat || site.sea || localPort({x,y})!==localPort(player))) {
      if(ship.afloat)steer(goal);else requestBoard(goal);
    }else if(!ship.afloat && localPort(player)!==localPort({x,y})) {
      if(requestBoard())walkAfterLanding={x:x+.5,y:y+.5};
    }else moveTo({x:x+.5,y:y+.5});
    canvas.focus({preventScroll:true});
  });
  cameraButton.addEventListener("click",()=>{
    cancelGesture();
    setCameraLocked(!camera.locked);
    setMapExpanded(false);
    canvas.focus({preventScroll:true});
  });
  minimap.addEventListener("contextmenu",event=>event.preventDefault());
  mapToggle.addEventListener("click",() => setMapExpanded(!expandedMap));
  minimap.addEventListener("pointerdown",event => {
    if (finished || ![0,2].includes(event.button)) return;
    event.preventDefault();
    const rect = minimap.getBoundingClientRect();
    const layout=mapLayout();
    const {size,left,top}=layout;
    const x = Math.floor(((event.clientX-rect.left)*minimap.width/rect.width-left)/size);
    const y = Math.floor(((event.clientY-rect.top)*minimap.height/rect.height-top)/size);
    if (!onMap(x,y,layout)) return;
    if (!camera.locked || event.button===2 || event.shiftKey) {
      setCameraLocked(false);
      camera.x=x+.5; camera.y=y+.5;
      setMapExpanded(false);
      canvas.focus({preventScroll:true});
    } else if (ship===voyage.boat && ship.afloat && Sailing.distance({x:x+.5,y:y+.5},voyage.cruise)<3) {
      steer(voyage.cruise.berth.tender);setMapExpanded(false);
    } else if (moveTo({x:x+.5,y:y+.5})) {
      setMapExpanded(false);
      canvas.focus({preventScroll:true});
    }
  });

  const keyboardMoves = {
    ArrowUp: [[-1, -1], [0, -1], [-1, 0]],
    ArrowDown: [[1, 1], [0, 1], [1, 0]],
    ArrowLeft: [[-1, 1], [-1, 0], [0, 1]],
    ArrowRight: [[1, -1], [1, 0], [0, -1]]
  };
  const drivingKeys={ArrowUp:"gas",KeyW:"gas",ArrowDown:"reverse",KeyS:"reverse",
    ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right"};
  document.addEventListener("keyup",event=>driveInputs.delete(event.code));
  window.addEventListener("blur",()=>driveInputs.clear());
  for(const button of driveControls.querySelectorAll("button")) {
    button.addEventListener("pointerdown",event=>{
      if(!car.occupied || expandedMap || finished) return;
      event.preventDefault(); button.setPointerCapture(event.pointerId);
      driveInputs.set(event.pointerId,button.dataset.drive);
    });
    button.addEventListener("lostpointercapture",event=>driveInputs.delete(event.pointerId));
    button.addEventListener("pointerup",event=>driveInputs.delete(event.pointerId));
  }
  document.addEventListener("keydown", event => {
    if (wardrobe.open || event.target===destinations || (event.target.id==="edit-character" && event.code==="Space")) return;
    if (!finished && event.code==="Space" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      cancelGesture();
      setCameraLocked(true);
      setMapExpanded(false);
      canvas.focus({preventScroll:true});
      return;
    }
    if (expandedMap && event.key === "Escape") {
      setMapExpanded(false);
      mapToggle.focus();
      return;
    }
    if (finished && event.key === "Tab") {
      event.preventDefault();
      replay.focus();
      return;
    }
    if (!finished && !expandedMap && !event.altKey && !event.ctrlKey && !event.metaKey) {
      if(car.occupied && drivingKeys[event.code]) {
        event.preventDefault(); driveInputs.set(event.code,drivingKeys[event.code]); return;
      }
      const id=Object.keys(Combat.abilities).find(k=>Combat.abilities[k].key===event.key.toUpperCase());
      if (id) {
        event.preventDefault();
        if (!event.repeat) useAbility(id);
        return;
      }
    }
    if(event.key.toLowerCase()==="f" && !event.repeat && !expandedMap && !finished) {event.preventDefault();operateVehicle();return;}
    const options = keyboardMoves[event.key];
    if (!options || expandedMap || finished || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target !== document.body && event.target !== canvas)) return;
    event.preventDefault();
    aim=null;
    const x = Math.floor(player.x), y = Math.floor(player.y);
    options.some(([dx, dy]) => {
      if(ship.afloat) {
        walkAfterLanding=null;
        return voyage.setCourse({x:x+dx*2+.5,y:y+dy*2+.5});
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
  document.querySelector("#reset").addEventListener("click", reset);
  replay.addEventListener("click", reset);
  const wardrobe=Wardrobe.mount(player,portrait,showIdentity,()=>{
    if (finished) return false;
    if (expandedMap) setMapExpanded(false);
    driveInputs.clear(); cancelGesture(); ignoreEdge=true;
    return true;
  });
  showIdentity();
  startInSplit();
  new ResizeObserver(resize).observe(canvas);
  requestAnimationFrame(tick);
})();
