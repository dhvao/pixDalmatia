"use strict";

// Ancient Pula as an area of the game: tiles, walking, places on the map and the
// ground itself. The plan is pula-plan.js; the art is pula-arena.js,
// pula-city.js and pula-life.js. How the game gets here and back is
// pula-stage.js.
const Pula=(()=>{
  const {noise}=World;
  const {box,surface,lathe,within,sheet,skirt,ribbon,walk,soft,inside,lineDistance,lineNear,mat}=PulaKit;
  const P=PulaPlan;
  const {width,height,arena,machine,theatre,great,hill,coast,islets,elevation}=P;
  const west=0, north=0;
  const grid=Array.from({length:height},()=>Array(width).fill("~"));
  const inGrid=(x,y)=>x>=0 && x<width && y>=0 && y<height;
  const set=(x,y,code)=>{ if(inGrid(x,y)) grid[y][x]=code; };

  // Which way is "up the screen" from a point.
  const upScreen=(dx,dy)=>-dx*.626-dy*.78;

  // ---- tiles ---------------------------------------------------------------------
  const code=(x,y)=>{
    const px=x+.5, py=y+.5;
    let c="~";
    if(P.onLand(px,py)) {
      const whole=[[x,y],[x+1,y],[x,y+1],[x+1,y+1]].every(([u,v])=>P.onLand(u,v));
      c=whole ? P.inTown(px,py)?"y":"r" : "o";
    } else if(islets.some(i=>inside(i.points,px,py))) c="o";
    if(c==="r" || c==="y") {
      const street=P.roadAt(px,py);
      if(street) c=street.paved?"p":"y";
      if(P.squareAt(px,py)) c="q";
      const q=P.quay;
      if(px>q.x && px<q.x+q.w && py>q.y && py<q.y+q.d) c="k";
    }
    if(P.moles.some(m=>lineNear(m.points,px,py,m.width/2))) c="k";
    if(Math.hypot(px-machine.x,py-machine.y)<=machine.r) c="q";
    if(P.piers.some(([l,t,w,d])=>px>l && px<l+w && py>t && py<t+d) && (c==="~" || c==="o")) c="w";
    if(c==="~") return c;
    // The hill: stairs up its terraces, stone faces everywhere else.
    if(P.onStairs(px,py)) c="p";
    else if(P.retaining(px,py)) c="m";
    if(lineNear(P.wallLine,px,py,1.15,true,true) && !P.inGate(px,py,-.2)) c="m";
    // The Small Theatre.
    if(theatre.has(px,py)) {
      const dx=px-theatre.x, dy=py-theatre.y, d=Math.hypot(dx,dy);
      if(dx<=0) c=d>=theatre.inner-.1 && d<=theatre.outer+.8 ? "m" : d<theatre.inner ? "q" : c;
      else if(dx>theatre.stage-1.2) c=Math.abs(dy)<1.3 || Math.abs(Math.abs(dy)-6.4)<1.1 ? "q" : "c";
      else c="q";
    }
    // The Great Theatre.
    {
      const dx=px-great.x, dy=py-great.y, d=Math.hypot(dx,dy), up=upScreen(dx,dy);
      if(d>=great.inner-.1 && d<=great.outer+.9 && up>-.5) c="m";
      else if(d<great.inner && up>-.5 || Math.abs(dx*.78-dy*.626)<10.2 && up<=.3 && up>-4.4) c="q";
    }
    const out=arena.out(px,py);
    if(out<-.2) c="a";
    else if(out<arena.outer+.2) c=arena.gate.has(px,py) ? "j" : "m";
    // Nobody walks on into the cloud.
    if("pqyrdkw".includes(c) && P.veilAbove(px,py,2.5)) c="o";
    return c;
  };
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) grid[y][x]=code(x,y);
  for(const u of [-9,-7.5,-6,-3,3,6,7.5,9]) set(Math.floor(great.x+u*.78+5*.626),Math.floor(great.y-u*.626+5*.78),"c");

  // ---- things on the ground ------------------------------------------------------
  const props=[...PulaArena.objects];
  for(const o of P.decor) props.push({...o});
  for(const o of P.solid) {
    props.push({...o});
    const c=o.type==="houseWall" ? "m" : ["house","insula","workshopHouse","villa"].includes(o.type) ? "h" : "c";
    for(const [x,y] of P.footprint(o)) if(inGrid(x,y) && grid[y][x]!=="~") grid[y][x]=c;
  }

  // Whatever the barred gate and the walls leave unreachable is scenery only,
  // until something round it is brought down.
  const pockets=new Map();
  {
    const open=(x,y)=>inGrid(x,y) && "apqyrdkwj".includes(grid[y][x]);
    const seen=new Uint8Array(width*height);
    const queue=[[Math.floor(arena.heroStart.x),Math.floor(arena.heroStart.y)]];
    seen[queue[0][1]*width+queue[0][0]]=1;
    while(queue.length) {
      const [x,y]=queue.pop();
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx=x+dx, ny=y+dy;
        if(open(nx,ny) && !seen[ny*width+nx]) { seen[ny*width+nx]=1; queue.push([nx,ny]); }
      }
    }
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) if(open(x,y) && !seen[y*width+x]) {
      pockets.set(y*width+x,grid[y][x]);
      grid[y][x]="o";
    }
  }
  // Deep in the cloud there is nothing to see, and the map shows it so.
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) if(P.veilAbove(x+.5,y+.5,5)) set(x,y," ");
  const rows=grid.map(row=>row.join(""));
  const tile=(x,y)=>rows[y]?.[x] ?? " ";
  // As built, to put it all back.
  const whole=grid.map(row=>row.slice()), wholePockets=new Map(pockets);
  function setTiles(x,y,w,d,code) {
    for(let ty=y;ty<y+d;ty++) for(let tx=x;tx<x+w;tx++) {
      if(!inGrid(tx,ty) || !"mhc".includes(grid[ty][tx])) continue;
      set(tx,ty,code);
      // A pocket the rubble now leads into becomes ground again.
      const queue=[[tx,ty]], rowsChanged=new Set([ty]);
      while(queue.length) {
        const [ux,uy]=queue.pop();
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx=ux+dx, ny=uy+dy, key=ny*width+nx;
          if(!pockets.has(key)) continue;
          grid[ny][nx]=pockets.get(key); pockets.delete(key);
          rowsChanged.add(ny); queue.push([nx,ny]);
        }
      }
      for(const row of rowsChanged) rows[row]=grid[row].join("");
    }
  }
  function restoreTiles() {
    whole.forEach((row,y)=>{ grid[y]=row.slice(); rows[y]=row.join(""); });
    pockets.clear();
    for(const [key,c] of wholePockets) pockets.set(key,c);
    PulaLife.repair();
  }

  // ---- walking ----------------------------------------------------------------------
  // What can change: whether the gate is open, whether the fight holds the hero
  // to the sand, and the ground the monster stands on.
  const mood={doorOpen:1,locked:false,curtain:1,cheerUntil:0,time:0,ignite:1};
  const blocked=new Set();
  const block=cells=>{ blocked.clear(); for(const [x,y] of cells) blocked.add(y*1000+x); };
  // "x" is rubble: what is left where something was brought down.
  const open=(x,y)=>{
    const c=tile(x,y);
    if(mood.locked) return c==="a";
    return "apqyrdkwx".includes(c) || c==="j" && mood.doorOpen>.95;
  };
  const walkable=(x,y)=>open(x,y) && !blocked.has(y*1000+x);
  const {canTravel,standingPoint,route}=World.walking({width,walkable});

  // ---- places -------------------------------------------------------------------------
  // The nearest open tile to a point, for map travel.
  const near=(x,y)=>{
    for(let r=0;r<12;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++)
      if(Math.max(Math.abs(dx),Math.abs(dy))===r && "apqyrdkw".includes(tile(x+dx,y+dy))) return [x+dx,y+dy];
    return [x,y];
  };
  const place=(name,title,[x,y],bounds)=>({name,title,approach:near(x,y),bounds,mapOverview:true});
  const sites=[
    place("Pula Arena","Pula Arena · The sand",[132,54],[108,24,157,70]),
    place("Arena gate","Arena · Road to the city",[132,72],[122,66,144,75]),
    place("Capitol","Capitol · Summit of the hill",[104,121],[94,104,115,125]),
    place("Forum","Forum · Temple of Augustus",[68,117],[59,90,78,132]),
    place("Arch of the Sergii","Arch of the Sergii",[129,143],[123,139,142,153]),
    place("Twin Gate","Porta Gemina · Twin Gate",[140,104],[137,97,150,111]),
    place("Gate of Hercules","Porta Herculea · Gate of Hercules",[124,83],[117,75,132,87]),
    place("Small Theatre","Small Theatre · East slope",[132,113],[116,100,137,127]),
    place("House of the mosaic","House of the great mosaic",[73,145],[65,138,83,152]),
    place("Baths","Baths · Thermae",[104,150],[85,143,108,157]),
    place("Macellum","Macellum · Round market",[106,82],[99,72,111,85]),
    place("Gladiators’ school","Ludus · Gladiators’ school",[88,84],[79,74,98,87]),
    place("Nymphaeum","Nymphaeum · Spring of the city",[116,82],[111,74,121,86]),
    place("Great Theatre","Great Theatre · Monte Zaro",[92,175],[78,160,106,187]),
    place("Harbour","Harbour · Quay",[54,114],[49,90,58,145]),
    place("Star machine","Harbour · Star machine",[35,116],[27,107,40,121]),
    place("Lighthouse","Uljanik · Lighthouse",[39,64],[30,52,49,68]),
    place("Uljanik","Uljanik · Shipyard",[35,81],[19,58,47,98]),
    place("South headland","South shore · Headland and coves",[33,172],[10,146,54,192]),
    place("North shore","North shore · Across the bay",[66,18],[10,8,94,34]),
    place("Shrine","Wayside shrine · Eastern fields",[168,152],[162,146,180,160]),
    place("Quarry","Istrian stone quarry",[158,78],[150,62,170,82]),
    place("Farm","Olive farm and aqueduct",[155,119],[138,108,184,123]),
    place("Old tombs","Road to Nesactium · Old tombs",[162,105],[146,94,182,112]),
    place("South road","South road · Dyers and fullers",[117,176],[104,160,134,186])
  ];
  const city={name:"Pula"};
  const roomAt=(x,y)=>sites.find(({bounds:[l,t,r,b]})=>x>=l && x<r && y>=t && y<b) ?? city;

  // ---- ground ---------------------------------------------------------------------------
  const meadow=mat([130,142,82],"meadow"), garden=mat([108,138,82],"meadow"), dry=mat([168,148,92],"meadow");
  const earth=mat([186,156,116],"earth"), dirt=mat([170,134,94],"earth"), cobble=mat([190,170,140],"pavers");
  const street=mat([206,186,154],"pavers"), marble=mat([236,224,194],"pavers"), marbleDeep=mat([214,196,164],"pavers");
  const rose=mat([196,128,104],"pavers"), slate=mat([150,148,146],"pavers");
  const curb=mat([226,210,178],"ashlar"), stone=mat([204,182,148],"ashlar"), stoneDark=mat([170,148,120],"ashlar");
  const quayStone=mat([188,170,142],"ashlar"), rock=mat([162,146,126],"rock"), rockWarm=mat([180,156,124],"rock");
  const sand=mat([222,198,150],"earth"), wet=mat([178,160,124],"earth");
  const shallow=mat([44,112,128],"adriatic"), shoal=mat([62,142,146],"adriatic"), foam=mat([176,212,208]);
  const plank=[mat([142,102,68]),mat([124,86,58])], pile=mat([96,68,48]), bronze=mat([176,132,66]);
  const tuft=mat([104,128,62],"grass"), ivy=mat([78,112,62],"grass"), ivyDark=mat([56,88,54],"grass");
  const bloom=[mat([240,206,90]),mat([224,96,80]),mat([240,236,224]),mat([176,124,196])];

  // The sea's edge, laid in bands that share their corners, so that nothing gaps
  // at a bend: shallows, rock or beach, and one unbroken line of foam.
  const off=p=>p.x<-9 || p.y<-9 || p.x>width+9 || p.y>height+9;
  function shore(mesh,points,seed) {
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length];
      if(off(a) && off(b)) return;
      if(a.quay) {
        surface(mesh,[[a.x,a.y,-.9],[b.x,b.y,-.9],[b.x,b.y,.055],[a.x,a.y,.055]],curb);
        return;
      }
      const at=(p,out,z)=>[p.x+p.nx*out,p.y+p.ny*out,z];
      // A strip from `from` to `to` tiles out to sea, given for either end.
      const band=(from,za,to,zb,material)=>surface(mesh,[at(a,from(a),za),at(a,to(a),zb),at(b,to(b),zb),at(b,from(b),za)],material);
      const coastline=()=>0;
      band(coastline,-.372,p=>3.4+p.beach*2.2,-.372,shallow);
      band(coastline,-.362,p=>1.5+p.beach*2.4,-.362,shoal);
      surface(mesh,[[a.x,a.y,-.6],[b.x,b.y,-.6],[b.x,b.y,.04],[a.x,a.y,.04]],noise(Math.floor(i/3),1,seed)<.5?rock:rockWarm);
      if(a.beach>.02 || b.beach>.02) {
        band(p=>-1.5*p.beach,.047,coastline,.047,sand);
        band(coastline,.047,p=>1.3*p.beach,-.14,sand);
        band(p=>1.3*p.beach,-.14,p=>2.3*p.beach,-.345,wet);
      }
      band(p=>Math.max(.05,2.3*p.beach-.05),-.33,p=>Math.max(.05,2.3*p.beach-.05)+.4,-.345,foam);
    });
  }

  function quays(mesh) {
    const q=P.quay;
    sheet(mesh,[[q.x,q.y],[q.x+q.w,q.y],[q.x+q.w,q.y+q.d],[q.x,q.y+q.d]],.054,quayStone);
    box(mesh,q.x+.2,q.y+q.d/2,.02,.4,q.d,.1,curb);
    for(const {points,width:w} of P.moles) {
      const [[ax,ay],...rest]=points;
      let from=[ax,ay];
      for(const to of rest) {
        const dx=to[0]-from[0], dy=to[1]-from[1], l=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
        box(mesh,(from[0]+to[0])/2,(from[1]+to[1])/2,-.9,l+.4,w,.96,stoneDark,1,a);
        box(mesh,(from[0]+to[0])/2,(from[1]+to[1])/2,.04,l+.4,w-.5,.03,quayStone,1,a);
        for(const s of [-1,1]) box(mesh,(from[0]+to[0])/2-Math.sin(a)*s*(w/2-.14),(from[1]+to[1])/2+Math.cos(a)*s*(w/2-.14),
          .05,l+.4,.28,.13,curb,1,a);
        from=to;
      }
    }
    for(const [l,t,w,d] of P.piers) for(let x=l;x<l+w;x++) for(let y=t;y<t+d;y++) {
      box(mesh,x+.5,y+.5,-.09,1,.92,.15,plank[(y+x*3)&1]);
      if(x%3===0 && (y===t || y===t+d-1)) {
        box(mesh,x+.3,y===t?y+.1:y+.9,-.75,.24,.24,1.1,pile);
        box(mesh,x+.3,y===t?y+.1:y+.9,.35,.3,.3,.08,bronze);
      }
    }
    // The round landing of the star machine, ringed in bronze.
    const {x,y,r}=machine, turns=36;
    for(let i=0;i<turns;i++) {
      const a0=i*Math.PI*2/turns, a1=a0+Math.PI*2/turns+.001;
      const at=(a,o,z)=>[x+Math.cos(a)*o,y+Math.sin(a)*o,z];
      for(const [o0,o1,m,z] of [[0,2,marbleDeep,.075],[2,3.6,i%2?marble:marbleDeep,.075],[3.6,3.95,bronze,.09],
        [3.95,r,i%2?marbleDeep:marble,.075]])
        surface(mesh,[at(a0,o0,z),at(a0,o1,z),at(a1,o1,z),at(a1,o0,z)],m);
      surface(mesh,[at(a1,r,-.9),at(a1,r,.075),at(a0,r,.075),at(a0,r,-.9)].reverse(),curb);
      surface(mesh,[at(a0,r,-.9),at(a1,r,-.9),at(a1,r,.075),at(a0,r,.075)],curb);
    }
  }

  // Streets and roads, laid at the height of the ground they cross.
  function streets(mesh) {
    for(const {points,width:w,paved} of P.roads) {
      const steps=walk(points,1.4);
      const last=points[points.length-1];
      steps.push({x:last[0],y:last[1]});
      const town=P.inTown((points[0][0]+last[0])/2,(points[0][1]+last[1])/2);
      const material=paved ? town?street:cobble : dirt;
      let run=[], z=0;
      const lay=()=>{ if(run.length>1) ribbon(mesh,run,w,z+(paved?.058:.052),material); };
      for(const {x,y} of steps) {
        if(P.onStairs(x,y) || theatre.has(x,y) || !P.onLand(x,y)) { lay(); run=[]; continue; }
        const h=elevation(x,y);
        if(run.length && Math.abs(h-z)>.01) { lay(); run=[]; }
        z=h; run.push([x,y]);
      }
      lay();
    }
    // Cart ruts and kerb stones along the paved ways outside the walls.
    for(const {points,width:w,paved} of P.roads) {
      if(!paved) continue;
      for(const {x,y,angle} of walk(points,1.1)) {
        if(P.inTown(x,y) || !P.onLand(x,y)) continue;
        for(const s of [-1,1]) {
          box(mesh,x-Math.sin(angle)*s*(w/2-.05),y+Math.cos(angle)*s*(w/2-.05),.04,.85,.2,.1,curb,1,angle);
          if(noise(Math.floor(x*9),Math.floor(y*9),44+s)>.35)
            box(mesh,x-Math.sin(angle)*s*.55,y+Math.cos(angle)*s*.55,.059,1.1,.11,.006,dirt,1,angle);
        }
      }
    }
  }

  // The Forum: marble in two tones, a border and a star.
  function forum(mesh) {
    const [l,t,w,d]=P.squares[0];
    const flat=(x0,y0,x1,y1,z,m)=>surface(mesh,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],m);
    flat(l,t-.2,l+w,t+d,.064,marble);
    for(let y=t+1;y<t+d-2;y+=2) for(let x=l+1;x<l+w-2;x+=2) if(((x+y-l-t)/2)&1) flat(x,y,x+2,y+2,.066,marbleDeep);
    for(const [x0,y0,x1,y1] of [[l,t,l+w,t+.5],[l,t+d-.5,l+w,t+d],[l,t,l+.5,t+d],[l+w-.5,t,l+w,t+d]]) flat(x0,y0,x1,y1,.069,rose);
    const cx=68, cy=114;
    for(let k=0;k<8;k++) {
      const a=k*Math.PI/4;
      surface(mesh,[[cx+Math.cos(a)*6.4,cy+Math.sin(a)*6.4,.072],[cx+Math.cos(a+.45)*2.9,cy+Math.sin(a+.45)*2.9,.072],
        [cx,cy,.072],[cx+Math.cos(a-.45)*2.9,cy+Math.sin(a-.45)*2.9,.072]].reverse(),k%2?curb:rose);
    }
    const [sl,st,sw,sd]=P.squares[2];
    flat(sl,st,sl+sw,st+sd,.064,marbleDeep);
  }

  // The great mosaic and the floors of the rich house.
  function mosaic(mesh) {
    const flat=(x0,y0,x1,y1,z,m)=>surface(mesh,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],m);
    flat(66.4,139.9,80.6,149.6,.064,marbleDeep);
    for(const [r,m,z] of [[3.6,slate,.068],[3.2,marble,.07],[2.5,rose,.072],[2,marble,.074],[1.3,slate,.076],[.7,bronze,.078]])
      for(let k=0;k<24;k++) {
        const a=k*Math.PI/12, b=(k+1)*Math.PI/12;
        surface(mesh,[[73,144.5,z],[73+Math.cos(a)*r,144.5+Math.sin(a)*r,z],[73+Math.cos(b)*r,144.5+Math.sin(b)*r,z],[73,144.5,z]],m);
      }
    for(let x=67;x<80;x+=.5) for(const y of [140.4,148.9]) if((x*2)&1) flat(x,y,x+.5,y+.5,.07,slate);
  }

  // The terraces of the hill: stone faces, gardens on top and the stairs.
  function terraces(mesh) {
    const sectors=168, turn=Math.PI*2/sectors;
    for(let level=0;level<3;level++) {
      const z=(level+1)*hill.rise, z0=level*hill.rise;
      for(let i=0;i<sectors;i++) {
        const a0=i*turn, a1=a0+turn+.0004, a=a0+turn/2;
        const edge=b=>hill.edge(level,b);
        const probe=[hill.x+Math.cos(a)*edge(a),hill.y+Math.sin(a)*edge(a)];
        const stair=Boolean(hill.stairAt(level,probe[0],probe[1],-.2));
        const cut=stair?hill.run:0;
        const inner=level<2 ? Math.max(0,hill.edge(level+1,a)-2.6) : 0;
        const at=(b,r,h=z)=>[hill.x+Math.cos(b)*r,hill.y+Math.sin(b)*r,h];
        // The top, in short pieces so the theatre can be cut out of it.
        const r1a=edge(a0)-cut, r1b=edge(a1)-cut;
        const span=Math.max(1,Math.ceil((r1a-inner)/1.3));
        let faced=false;
        for(let k=0;k<span;k++) {
          const s0=k/span, s1=(k+1)/span;
          const p=[at(a0,inner+(r1a-inner)*s0),at(a0,inner+(r1a-inner)*s1),at(a1,inner+(r1b-inner)*s1),at(a1,inner+(r1b-inner)*s0)];
          const mx=(p[0][0]+p[2][0])/2, my=(p[0][1]+p[2][1])/2;
          if(theatre.has(mx,my,.2)) continue;
          surface(mesh,p,level===2 ? marbleDeep : soft(mx/4.5,my/4.5,91)>.46?garden:earth);
          if(k===span-1) faced=true;
        }
        if(!faced) continue;
        // The retaining wall and its coping.
        const p=at(a0,r1a,z0), q=at(a1,r1b,z0);
        surface(mesh,[p,q,[q[0],q[1],z],[p[0],p[1],z]],(i%11===4)?stoneDark:stone);
        if(stair) continue;
        const lip=[at(a0,r1a-.34,z+.14),at(a0,r1a+.1,z+.14),at(a1,r1b+.1,z+.14),at(a1,r1b-.34,z+.14)];
        surface(mesh,lip,curb);
        surface(mesh,[at(a0,r1a+.1,z-.04),at(a1,r1b+.1,z-.04),at(a1,r1b+.1,z+.14),at(a0,r1a+.1,z+.14)],curb);
        if(noise(i,level,93)>.83) {
          const drop=.3+noise(i,level,94)*.55;
          const [x,y]=at(a,edge(a)+.08);
          box(mesh,x,y,z-drop+.1,.55,.16,drop,noise(i,level,95)>.5?ivy:ivyDark,1,a+Math.PI/2);
          box(mesh,x+Math.cos(a)*.04,y+Math.sin(a)*.04,z-.02,.75,.3,.2,ivy,1,a+Math.PI/2);
        }
      }
      // Stairs: steps from the lower ground up through the face of the wall.
      for(const [at,half] of hill.stairs[level]) {
        const edge=hill.edge(level,at), steps=11, depth=hill.run*2/steps;
        const c=Math.cos(at), s=Math.sin(at);
        for(let k=0;k<steps;k++) {
          const r=edge+hill.run-(k+.5)*depth, x=hill.x+c*r, y=hill.y+s*r;
          box(mesh,x,y,z0-.02,depth+.03,half*2,.04+hill.rise*(k+1)/steps,k%2?curb:marble,1,at);
          for(const side of [-1,1])
            box(mesh,x-s*side*(half+.28),y+c*side*(half+.28),z0,depth+.03,.56,hill.rise*(k+1)/steps+.3,stoneDark,1,at);
        }
      }
    }
    // The precinct on the summit: a marble ring round the temple.
    for(let i=0;i<64;i++) {
      const a=i*Math.PI/32, b=a+Math.PI/32+.001, z=3*hill.rise+.012;
      for(const [r0,r1,m] of [[8.2,9,rose],[7.4,8.2,marble]])
        surface(mesh,[[hill.x+Math.cos(a)*r0,hill.y+Math.sin(a)*r0,z],[hill.x+Math.cos(a)*r1,hill.y+Math.sin(a)*r1,z],
          [hill.x+Math.cos(b)*r1,hill.y+Math.sin(b)*r1,z],[hill.x+Math.cos(b)*r0,hill.y+Math.sin(b)*r0,z]],m);
    }
  }

  function ground(mesh) {
    sheet(mesh,coast,.04,meadow);
    for(const islet of islets) sheet(mesh,islet.points,.04,meadow);
    P.shores.forEach((points,i)=>shore(mesh,points,5+i*12));
    sheet(mesh,P.wallLine,.046,earth);
    // Patches of dry summer grass and bare earth out in the country.
    for(let y=2;y<height-4;y+=5) for(let x=2;x<width-4;x+=5) {
      const n=noise(x,y,61);
      if(n<.64) continue;
      const cx=x+noise(x,y,62)*5, cy=y+noise(x,y,63)*5, r=1+noise(x,y,64)*2.6;
      if(P.inTown(cx,cy) || !P.onLand(cx,cy) || P.shoreDistance(cx,cy)<r+.6 || P.veil(cx,cy)>PulaClouds.full) continue;
      const points=Array.from({length:9},(_,i)=>{
        const a=i*Math.PI*2/9, k=r*(.55+noise(x+i,y,65)*.7);
        return [cx+Math.cos(a)*k,cy+Math.sin(a)*k*.8];
      });
      sheet(mesh,points,.043+(x%7)*.0001,n>.86?dirt:dry);
    }
    streets(mesh);
    forum(mesh);
    mosaic(mesh);
    terraces(mesh);
    quays(mesh);
    // Tufts and wild flowers.
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      if(tile(x,y)!=="r" || noise(x,y,31)<.84 || P.beachAt(x+.5,y+.5,1.9)) continue;
      const n=noise(x,y,32), z=elevation(x+.5,y+.5);
      box(mesh,x+.3+noise(x,y,33)*.4,y+.3+noise(x,y,34)*.4,z+.04,.3,.22,.1+n*.1,tuft);
      if(n>.55) for(let k=0;k<3;k++)
        box(mesh,x+.15+noise(x,y,35+k)*.7,y+.15+noise(x,y,38+k)*.7,z+.04,.11,.11,.13,bloom[Math.floor(n*397)%4]);
    }
  }

  function build() {
    const mesh=[];
    ground(mesh);
    PulaArena.build(mesh);
    PulaCity.theatreFloors(mesh);
    for(const prop of props) {
      const from=mesh.length;
      const draw=()=>PulaCity.draw(mesh,prop);
      // Arena and theatre sections give their shapes where they stand.
      if(prop.type.startsWith("arena")) PulaArena.draw(mesh,prop);
      else if(prop.type.startsWith("theatre")) draw();
      else if(prop.angle || prop.z) within(prop.x+prop.w/2,prop.y+prop.d/2,prop.angle||0,prop.z||0,draw);
      else draw();
      prop.faces=[from,mesh.length];
    }
    return mesh;
  }

  // Fire bowls on posts and torches on the arches, with the Arena's own.
  const flames=[...P.flames.filter(f=>f.wall || "apqyrdkm".includes(tile(Math.floor(f.x),Math.floor(f.y)))),
    ...PulaArena.flames];
  for(const f of flames) if(!f.arena) {
    f.owner={type:f.wall?"sconce":"brazier",x:Math.floor(f.x),y:Math.floor(f.y),w:1,d:1,variant:0,at:f};
    props.push(f.owner);
  }

  // ---- breaking it -----------------------------------------------------------------
  // Every standing thing is demolition.js's to bring down (kinds are listed
  // there). Here it is told the tiles each one holds; nothing takes more than a
  // couple of charges.
  {
    const section=o=>/^(arena|theatre)/.test(o.type), flat=new Set(["tuft","flowers"]);
    const taken=new Set();
    const hold=(o,x,y)=>{ o.cells.push([x,y]); taken.add(y*width+x); };
    for(const o of props) {
      o.maxHp??=190;
      // Piers and the aqueduct's feet are drawn by what stands over them.
      if(o.type==="pier" || o.type==="aqueductPier") o.helper=true;
      o.cells=[];
      if(o.helper || section(o)) continue;
      const cells=P.footprint(o).filter(([x,y])=>inGrid(x,y));
      if(!cells.length) cells.push([Math.floor(o.x+o.w/2),Math.floor(o.y+o.d/2)]);
      for(const [x,y] of cells) hold(o,x,y);
    }
    // The Arena's own blocked tiles, by sector.
    const [seats,walls]=["arenaSeats","arenaWall"].map(type=>PulaArena.objects.filter(o=>o.type===type));
    const gatehouse=PulaArena.objects.find(o=>o.type==="arenaGate");
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      if(grid[y][x]!=="m") continue;
      const px=x+.5, py=y+.5, out=arena.out(px,py);
      if(out<-.2 || out>arena.outer+1.4) continue;
      if(arena.gate.has(px,py,1.3)) hold(gatehouse,x,y);
      else {
        const k=PulaArena.sectorOf(arena.angle(px,py));
        hold(out<arena.walk ? seats[k] : walls[k],x,y);
      }
    }
    // Every other blocked tile goes to whatever stands nearest it. The faces of
    // the hill's terraces belong to nobody: they are the ground.
    const distance=(o,px,py)=>{
      const cx=o.x+o.w/2, cy=o.y+o.d/2, c=Math.cos(o.angle||0), sn=Math.sin(o.angle||0);
      const u=(px-cx)*c+(py-cy)*sn, v=-(px-cx)*sn+(py-cy)*c;
      return Math.hypot(Math.max(0,Math.abs(u)-o.w/2),Math.max(0,Math.abs(v)-o.d/2));
    };
    const owners=props.filter(o=>!o.helper && !flat.has(o.type) && !o.type.startsWith("arena"));
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      if(!"mhc".includes(grid[y][x]) || taken.has(y*width+x)) continue;
      const px=x+.5, py=y+.5;
      if(P.retaining(px,py) && !lineNear(P.wallLine,px,py,1.15,true,true)) continue;
      let best=null, d=2.4;
      for(const o of owners) {
        if(Math.abs(o.x+o.w/2-px)>22 || Math.abs(o.y+o.d/2-py)>22) continue;
        const gap=distance(o,px,py);
        if(gap<d) { d=gap; best=o; }
      }
      if(best) hold(best,x,y);
    }
  }
  const numbers=new Map(props.map((o,i)=>[o,i]));
  // True until it starts to fall.
  const standing=thing=>{
    const info=Demolition.stateOf(Pula).info.get(numbers.get(thing));
    return !info || info.status==="standing";
  };

  const mapColors={x:"#a8977c",a:"#e0bd80",p:"#d6bb8e",q:"#f0e2c0",y:"#bd996c",r:"#8d9a58",d:"#74924f",k:"#c4ab86",w:"#96704c",
    j:"#c9ad82",h:"#a8603f",m:"#d8cbae",c:"#6f7f4c",o:"#849057","~":"#2f6f86"," ":"#dfe4ee"};
  const state={cheering:()=>mood.time<mood.cheerUntil,doors:()=>mood.doorOpen,curtain:()=>mood.curtain,standing};
  let pieces=null;
  return {width,height,west,north,rows,props,objects:props,setTiles,restoreTiles,standing,
    // Where the hero can fill their bag with TNT: x, y, name.
    tntCrates:[[134.5,76.5,"Arena road"],[53.5,113.5,"Harbour"],[72.5,121.5,"Forum"]],
    tile,walkable,canTravel,standingPoint,route,roomAt,sites,build,block,mood,elevation,
    start:{x:arena.heroStart.x,y:arena.heroStart.y},
    sealed:true,mapOverview:true,drowns:true,
    // Bolts and sight lines pass through the ground the monster stands on.
    sightGrid:{walkable:(x,y)=>open(x,y)},
    bossFloor:(x,y)=>tile(x,y)==="a",
    // How far the scouting view may stray before it is nothing but cloud.
    panBounds:{x0:22,y0:22,x1:178,y1:180},
    // The fires still alight.
    get flames() { return flames.filter(f=>standing(f.owner)); },
    pieces:()=>pieces ??= [...PulaArena.pieces(state),...PulaLife.pieces(state)],
    actorModel:(actor,now)=>PulaLife.actorModel(actor,now),
    sunShadows:mesh=>Dalmatia.sunShadows(mesh,width,height,west,north),
    drawSea:(...a)=>Dalmatia.drawSea(...a),
    // Under the solid cloud there is no water to draw.
    seaHidden:(x,y)=>P.veil(x,y)>PulaClouds.full,
    projectileModel:shot=>Items.groundModel(shot),
    mapColors,paperTone:Split.paperTone,background:"#dfe4ee",
    mapName:"Pula map",regionName:"PULA · PIETAS IULIA"};
})();
