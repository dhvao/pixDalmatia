"use strict";

// The Telegrin flag on Marjan, the saucer that visits it and the black hole it
// leaves behind. Walk up to the flag and a saucer drops out of the sky, throws
// a glowing ball at the mast and flies off. Five seconds later the ball becomes
// a singularity that swallows Marjan in a widening circle, never past the
// shore. Get outside the circle before it stops growing and it collapses,
// leaving a blasted crater.
//
// This file is state, geometry and art only (no DOM, like demolition.js).
// game.js owns the clock: it steps the event, feeds it the player, turns its
// `orders` into collapses with the demolition code, repaints the crater and
// calls `glyphs`, `drawGround` and `drawSky` each frame with the drawing tools
// it has (`fx`, see the three draw functions).
//
//   idle      a violet beacon over the flag, waiting for the hero to come close
//   arrive    the saucer descends out of the sky
//   drop      it hovers, throws the ball and leaves
//   fuse      the ball charges for five seconds, a countdown hangs above it
//   grow      the singularity opens; the horizon spreads, objects are pulled in
//   hold      at full size it shakes, one last breath before it goes
//   collapse  the horizon pinches shut
//   after     the shockwave, the crater, smoke and embers; the event is over
const BlackHole=(()=>{
  const {surface,box,lathe,noise}=World;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  const TAU=Math.PI*2;

  // The mast stands on tile (-51,7). The ball lands just south-east of it,
  // where the camera sees it.
  const centre={x:-50.5,y:7.5};
  const orbSpot={x:centre.x+.9,y:centre.y+.9};
  const trigger=4.2;
  // The farthest the horizon reaches. The shore stops it north and south;
  // east and west it spreads over the ridge.
  const rMax=28;
  const bodyZ=5.6;
  // Where the saucer hangs while it throws: east of the flag and low enough
  // that the camera, which follows the hero on the platform, sees all of it.
  const hover={x:centre.x+4,y:centre.y-1,z:4.6};

  // Seconds from the moment the hero comes close.
  const time={arrive:1.3,leave:2.1,gone:3.3,release:1.7,land:2.3,fuse:5,grow:12,hold:1.2,collapse:1.0,shock:2.6};
  time.ignite=time.land+time.fuse;
  time.holdAt=time.ignite+time.grow;
  time.collapseAt=time.holdAt+time.hold;
  time.burst=time.collapseAt+time.collapse;
  time.done=time.burst+time.shock;

  const keyOf=(x,y)=>(y+1024)*4096+(x+1024);
  const tick=Math.floor;

  function phaseOf(started,t) {
    if (!started) return "idle";
    if (t<time.arrive) return "arrive";
    if (t<time.land) return "drop";
    if (t<time.ignite) return "fuse";
    if (t<time.holdAt) return "grow";
    if (t<time.collapseAt) return "hold";
    if (t<time.burst) return "collapse";
    return "after";
  }

  // The horizon radius `u` seconds after ignition. It starts slow and speeds
  // up, but never past 3 tiles a second: the hero walks 3.8.
  function radiusAt(u) {
    if (u<=0) return 0;
    if (u<time.grow) {
      const s=u/time.grow;
      // The small pulse makes the edge heave without changing its pace.
      return .7+(rMax-.7)*(.6*s+.4*Math.pow(s,1.5))+.12*Math.sin(u*5)*Math.min(1,s*4);
    }
    const h=u-time.grow;
    if (h<time.hold) {
      // One breath in before the end: the horizon draws back a little.
      const breath=smooth(time.hold-.7,time.hold,h);
      return rMax+.12*Math.sin(h*9)-rMax*.05*breath;
    }
    const c=(h-time.hold)/time.collapse;
    if (c>=1-1e-9) return 0;
    // The iris closes slowly at first, so the crater shows as it draws back.
    return rMax*.95*Math.pow(1-c,1.7);
  }

  // ---------------------------------------------------------------- objects
  // What stands inside the circle, nearest first. `order` of consumption is
  // the order the horizon reaches them.
  function targetsOf(area) {
    const list=[];
    (area.objects ?? []).forEach((o,index)=>{
      const dx=Math.max(o.x-centre.x,0,centre.x-(o.x+o.w)), dy=Math.max(o.y-centre.y,0,centre.y-(o.y+o.d));
      const d=Math.hypot(dx,dy);
      if (d>rMax+.5) return;
      list.push({index,type:o.type,kind:Demolition.kindOf(o),d,x:o.x+o.w/2,y:o.y+o.d/2,w:o.w,dd:o.d,taken:false});
    });
    return list.sort((a,b)=>a.d-b.d);
  }
  function fresh() {
    // `dead`: the hero was caught by the horizon and is being pulled in;
    // `absorbed`: they have reached the middle. They die only once the
    // whole event is over.
    return {started:false,t:0,phase:"idle",R:0,dead:false,absorbed:false,won:false,orders:[],particles:[],bolts:[],rings:[],
      cursor:0,craterOn:false,craterFull:false,blocks:[],blockIndex:0,embers:[],smokers:[],ship:null,orb:null,emit:0,bolt:0,
      seed:Math.floor(Math.random()*9999),shake:0};
  }
  // Rows of neighbouring tiles as runs {y,x0,x1} (x1 inclusive): a few
  // hundred rectangles instead of thousands, built once.
  function runsOf(tiles) {
    const rows=new Map();
    for (const t of tiles) { if (!rows.has(t.y)) rows.set(t.y,[]); rows.get(t.y).push(t.x); }
    const runs=[];
    for (const [y,xs] of rows) {
      xs.sort((a,b)=>a-b);
      let a=xs[0], b=a;
      for (let i=1;i<=xs.length;i++) {
        if (i<xs.length && xs[i]===b+1) { b=xs[i]; continue; }
        runs.push({y,x0:a,x1:b});
        a=b=xs[i];
      }
    }
    return runs;
  }
  const pathOf=runs=>{ const p=new Path2D(); for (const r of runs) p.rect(r.x0,r.y,r.x1-r.x0+1,1); return p; };
  function create(area) {
    const tiles=[], sea=[], reach=Math.ceil(rMax*1.5)+2;
    for (let y=Math.floor(centre.y-reach);y<=Math.ceil(centre.y+reach);y++)
      for (let x=Math.floor(centre.x-reach);x<=Math.ceil(centre.x+reach);x++) {
        const d=Math.hypot(x+.5-centre.x,y+.5-centre.y);
        if (d>reach) continue;
        // Water out as far as the last shockwave goes; land only to the edge of the crater.
        if (area.tile(x,y)==="~") { sea.push({x,y,d,key:keyOf(x,y)}); continue; }
        if (d<=rMax+3.5) tiles.push({x,y,d,key:keyOf(x,y)});
      }
    tiles.sort((a,b)=>a.d-b.d);
    // Land and sea inside the farthest reach, as runs for the chart and the clip paths.
    return {area,tiles,land:new Set(tiles.map(t=>t.key)),sea:new Set(sea.map(t=>t.key)),seaTiles:sea,
      landRuns:runsOf(tiles.filter(t=>t.d<=rMax+1.5)),seaRuns:runsOf(sea),landPath:null,seaPath:null,
      targets:targetsOf(area),...fresh()};
  }
  function reset(s) {
    Object.assign(s,fresh());
    for (const t of s.targets) t.taken=false;
  }
  const isLand=(s,x,y)=>s.land.has(keyOf(tick(x),tick(y)));
  const start=s=>{ if (!s.started) { s.started=true; s.t=0; s.phase="arrive"; } };
  const nearFlag=(x,y)=>Math.hypot(x-centre.x,y-centre.y)<trigger;
  const active=s=>s.phase==="grow" || s.phase==="hold" || s.phase==="collapse";

  // ------------------------------------------------------------ the saucer
  const start3={x:hover.x-14,y:hover.y-14,z:44};
  const away={x:hover.x+24,y:hover.y-24,z:38};
  function shipAt(t,into) {
    if (t<0 || t>=time.gone) return null;
    const out=into ?? {x:0,y:0,z:0,spin:0,beam:0,ufo:true,aircraft:true,angle:0};
    out.spin=t*1.7;
    out.beam=0;
    if (t<time.arrive) {
      const e=1-Math.pow(1-t/time.arrive,3);
      out.x=lerp(start3.x,hover.x,e)+Math.sin(t*2.4)*.5*(1-e);
      out.y=lerp(start3.y,hover.y,e)-Math.sin(t*2.4)*.5*(1-e);
      out.z=lerp(start3.z,hover.z,e)+Math.sin(t*5)*.12;
    } else if (t<time.leave) {
      out.x=hover.x; out.y=hover.y;
      out.z=hover.z+Math.sin((t-time.arrive)*3.3)*.2;
      out.beam=smooth(time.arrive,time.arrive+.4,t)*(1-smooth(time.release+.2,time.release+.6,t));
    } else {
      const s=(t-time.leave)/(time.gone-time.leave), e=Math.pow(s,2.4);
      out.x=lerp(hover.x,away.x,e); out.y=lerp(hover.y,away.y,e); out.z=lerp(hover.z,away.z,e)+s*2;
    }
    return out;
  }
  // The ball: thrown from the saucer's belly, it lands on the flag, bounces,
  // then floats up and shakes harder as the fuse burns.
  function orbAt(t,into) {
    if (t<time.release) return null;
    const out=into ?? {x:0,y:0,z:0,r:.34,charge:0,flying:true};
    if (t<time.land) {
      const s=(t-time.release)/(time.land-time.release), from=hover.z-.7;
      out.x=lerp(hover.x,orbSpot.x,s); out.y=lerp(hover.y,orbSpot.y,s);
      out.z=lerp(from,.62,s)+2.8*Math.sin(Math.PI*s);
      out.r=.3; out.charge=0; out.flying=true;
      return out;
    }
    const u=t-time.land, rise=smooth(.3,time.fuse,u);
    const bounce=u<.5?.85*Math.abs(Math.sin(u*Math.PI/.5))*Math.exp(-u*4.2):0;
    const jitter=u>.6?Math.min(1,(u-.6)/time.fuse)*.045:0;
    out.x=orbSpot.x+Math.sin(u*37)*jitter; out.y=orbSpot.y+Math.cos(u*41)*jitter;
    out.z=.62+bounce+rise*1.7+Math.sin(u*4.4)*.06;
    out.r=.34+.12*rise+.03*Math.sin(u*(9+u*3));
    out.charge=Math.min(1,u/time.fuse); out.flying=false;
    return out;
  }
  const mat=(color,lit=false)=>({color,texture:"fine",lit});
  const hullTop=mat([186,196,214]), hullMid=mat([128,140,168]), hullLow=mat([86,94,124]);
  const dome=mat([110,246,255],true), core=mat([220,150,255],true);
  const lamps=[mat([110,246,255],true),mat([255,120,215],true),mat([255,196,96],true),mat([245,255,255],true)];
  const dim=mat([54,60,84]);
  // A classic saucer: layered hull, rim lights that chase round, a glass dome
  // and three spikes. `actor.z` is the altitude of its belly.
  const S=.82;
  function shipModel(actor,now) {
    const mesh=[], {x,y,z}=actor, spin=actor.spin ?? 0;
    const rings=list=>list.map(([h,r])=>[h*S,r*S]);
    lathe(mesh,x,y,z,rings([[0,.85],[.14,1.5],[.34,2.25],[.52,2.78]]),20,hullLow,spin);
    lathe(mesh,x,y,z,rings([[.52,2.78],[.64,2.66],[.88,2.16],[1.14,1.46],[1.3,1.0]]),20,hullTop,spin);
    // Panel seams: dark ribs across the upper hull.
    for (let i=0;i<10;i++) {
      const a=spin+i*TAU/10;
      box(mesh,x+Math.cos(a)*1.78*S,y+Math.sin(a)*1.78*S,z+.86*S,1.7*S,.09,.07,hullMid,1,a);
    }
    // Rim lights chase round in turn.
    const n=20, lit=Math.floor(now*9);
    for (let i=0;i<n;i++) {
      const a=spin+i*TAU/n, on=(i+lit)%4;
      box(mesh,x+Math.cos(a)*2.74*S,y+Math.sin(a)*2.74*S,z+.4*S,.34*S,.34*S,.24*S,on===0?lamps[(i>>2)%4]:dim,1,a);
    }
    lathe(mesh,x,y,z,rings([[1.22,1.08],[1.52,1.0],[1.88,.75],[2.14,.42],[2.3,0]]),14,dome,spin);
    // The pilot's glow inside the dome and the emitter under the belly.
    box(mesh,x,y,z+1.3*S,.5*S,.5*S,.5*S,core,1,spin);
    box(mesh,x,y,z-.14*S,1.1*S,1.1*S,.16*S,core,1,spin);
    for (let i=0;i<3;i++) {
      const a=spin*.5+i*TAU/3;
      box(mesh,x+Math.cos(a)*.8*S,y+Math.sin(a)*.8*S,z+2.02*S,.07,.07,.9*S,hullMid,1,a);
      box(mesh,x+Math.cos(a)*.8*S,y+Math.sin(a)*.8*S,z+2.9*S,.16,.16,.16,lamps[(i+lit)%4],1,a);
    }
    return mesh;
  }
  // Where the camera looks while the saucer visits: part of the way from the
  // hero to the saucer's own spot on the screen (which sits higher up it than
  // the ground under it), then back as it leaves.
  function look(s) {
    if (!s.started || s.t>time.gone) return null;
    const t=s.t, k=.62*smooth(0,1.6,t)*(1-smooth(time.leave+.6,time.gone-.4,t));
    if (k<.002) return null;
    // Raising a point by z moves it up the screen exactly as much as moving
    // it back along the view's forward axis by z·rise/slope.
    const lift=(hover.z+1.4*S)*World.rise/World.slope;
    return {x:hover.x-World.axisY*lift,y:hover.y-World.axisX*lift,k};
  }

  // ------------------------------------------------------------- the events
  // One step of the event. Returns what just happened as a list of
  // {type,...} for game.js: thunder, release, land, tick (n), ignite, hold,
  // collapse, burst, smoke (x,y).
  function step(s,dt,player) {
    const out=[];
    if (!s.started) return out;
    const before=s.t, t=s.t+=dt, u=t-time.ignite;
    const cross=at=>before<at && t>=at;
    for (const at of [.5,1.6]) if (cross(at)) out.push({type:"thunder"});
    if (cross(time.release)) out.push({type:"release"});
    if (cross(time.land)) out.push({type:"land"});
    for (let n=Math.ceil(time.fuse);n>=1;n--) if (cross(time.ignite-n)) { s.rings.push({x:orbSpot.x,y:orbSpot.y,age:0,life:.9,r1:5.5-n*.5,kind:"tick",z:.1}); out.push({type:"tick",n}); }
    if (cross(time.ignite)) {
      s.rings.push({x:centre.x,y:centre.y,age:0,life:1.4,r1:14,kind:"ignite",z:.1});
      out.push({type:"ignite"});
    }
    if (cross(time.holdAt)) { s.craterFull=true; out.push({type:"hold"}); }
    if (cross(time.collapseAt)) out.push({type:"collapse"});
    if (cross(time.burst)) {
      s.rings.push({x:centre.x,y:centre.y,age:0,life:2.6,r1:rMax*1.45,kind:"blast",z:.12});
      s.rings.push({x:centre.x,y:centre.y,age:-.18,life:2.2,r1:rMax*1.1,kind:"blast2",z:.1});
      out.push({type:"burst"});
    }
    s.phase=phaseOf(true,t);
    s.ship=shipAt(t,s.ship ?? undefined);
    s.orb=t<time.ignite ? orbAt(t,s.orb ?? undefined) : null;
    s.R=radiusAt(u);
    // What the horizon reaches goes in, nearest first.
    if (s.phase==="grow" || s.phase==="hold") {
      while (s.cursor<s.targets.length && s.targets[s.cursor].d<=s.R+1.1) {
        const target=s.targets[s.cursor++];
        target.taken=true;
        s.orders.push(target);
      }
    }
    // The crater is painted under the void as the horizon passes (see startCrater).
    if (s.phase!=="arrive" && s.phase!=="drop" && s.phase!=="fuse" && !s.craterOn) startCrater(s);
    if (s.phase==="after" && !s.won && !s.dead) s.won=true;
    stepRings(s,dt);
    stepParticles(s,dt);
    stepBolts(s,dt);
    if (s.phase==="after") {
      for (const sm of s.smokers) {
        sm.clock-=dt;
        if (sm.clock<=0) { sm.clock=1.6+Math.random()*2.4; out.push({type:"smoke",x:sm.x,y:sm.y}); }
      }
    }
    s.shake=rumble(s);
    return out;
  }
  function rumble(s) {
    switch (s.phase) {
      case "arrive": return .8*smooth(0,time.arrive,s.t);
      case "drop": return s.t>time.land-.1 && s.t<time.land+.5?3:1.1;
      case "fuse": return .8+3.2*smooth(time.land,time.ignite,s.t);
      case "grow": return 2+4*s.R/rMax;
      case "hold": return 6.5;
      case "collapse": return 7+5*smooth(time.collapseAt,time.burst,s.t);
      case "after": return 9*Math.exp(-(s.t-time.burst)*1.6);
      default: return 0;
    }
  }
  function startCrater(s) {
    s.craterOn=true;
    const size=10, seen=new Map();
    for (const t of s.tiles) {
      if (t.d>rMax+1) break;
      const bx=Math.floor(t.x/size), by=Math.floor(t.y/size), k=by*4096+bx;
      if (seen.has(k)) continue;
      const x0=bx*size, y0=by*size;
      // `far` is the block's farthest corner: once the horizon is past it the
      // whole block is under the void and can be redrawn unseen.
      const far=Math.max(...[[x0,y0],[x0+size,y0],[x0,y0+size],[x0+size,y0+size]].map(([x,y])=>Math.hypot(x-centre.x,y-centre.y)));
      seen.set(k,{x0,y0,x1:x0+size,y1:y0+size,far});
    }
    s.blocks=[...seen.values()].sort((a,b)=>a.far-b.far);
    s.blockIndex=0;
    // Embers glow in the ash and smoke keeps rising from the ruins.
    for (const t of s.tiles) {
      if (t.d>rMax*.92) break;
      if (noise(t.x,t.y,7)>.93) s.embers.push({x:t.x+.2+noise(t.x,t.y,8)*.6,y:t.y+.2+noise(t.x,t.y,9)*.6,seed:t.x*131+t.y});
    }
    const pick=s.targets.filter(t=>t.kind!=="none" && t.kind!=="tree" && t.kind!=="prop");
    for (let i=0;i<Math.min(8,pick.length);i++) {
      const t=pick[Math.floor(noise(i,3,11)*pick.length)];
      s.smokers.push({x:t.x,y:t.y,clock:Math.random()*2});
    }
    for (let i=0;i<8;i++) {
      const a=noise(i,5,12)*TAU, r=Math.sqrt(noise(i,6,13))*rMax*.7;
      const x=centre.x+Math.cos(a)*r, y=centre.y+Math.sin(a)*r;
      if (isLand(s,x,y)) s.smokers.push({x,y,clock:Math.random()*2});
    }
  }

  // ---------------------------------------------------------------- debris
  const palettes={
    tree:[[88,128,62],[70,104,52],[112,84,52]],
    house:[[206,168,126],[184,96,70],[222,200,166]],
    stone:[[200,196,184],[160,156,146],[224,220,206]],
    ground:[[150,128,96],[118,104,80],[176,150,110]]
  };
  const paletteOf=type=>/pine|cypress|tree|olive|palm|oleander|agave/.test(type)?palettes.tree:
    /karst|ridge|rock|Rock|chapel|Chapel|parapet|wall|mast|Mast|waypost/.test(type)?palettes.stone:
    /illa|ouse|alle|flats|gallery|Gallery/.test(type)?palettes.house:palettes.ground;
  const maxParticles=620;
  function spawnBit(s,x,y,z,color,pull=1) {
    if (s.particles.length>=maxParticles) return;
    s.particles.push({x,y,z,z0:z,age:0,life:7,pull:(.75+Math.random()*.6)*pull,spin:.7+Math.random()*.9,
      seed:Math.floor(Math.random()*997),rgb:color,trail:[]});
  }
  // The bits of an object as it goes in.
  function burst(s,target,count=10) {
    const pal=paletteOf(target.type);
    for (let i=0;i<count;i++) {
      const c=pal[i%pal.length];
      spawnBit(s,target.x+(Math.random()-.5)*Math.max(1,target.w),target.y+(Math.random()-.5)*Math.max(1,target.dd),.3+Math.random()*(target.kind==="tree"?3.2:2),
        [c[0]+Math.random()*30|0,c[1]+Math.random()*24|0,c[2]+Math.random()*20|0],1.15);
    }
  }
  function stepParticles(s,dt) {
    if (s.phase==="grow" || s.phase==="hold") {
      s.emit+=dt*(10+38*s.R/rMax);
      while (s.emit>=1) {
        s.emit--;
        const a=Math.random()*TAU, r=s.R+Math.random()*1.8, x=centre.x+Math.cos(a)*r, y=centre.y+Math.sin(a)*r;
        if (!isLand(s,x,y)) continue;
        const pal=palettes.ground[Math.floor(Math.random()*3)];
        spawnBit(s,x,y,.12+Math.random()*.4,[pal[0]+Math.random()*26|0,pal[1]+Math.random()*20|0,pal[2]+Math.random()*16|0]);
      }
    }
    for (let i=s.particles.length-1;i>=0;i--) {
      const p=s.particles[i];
      p.age+=dt;
      if (p.age>.045*(p.trail.length+1)) { p.trail.push(p.x,p.y,p.z); if (p.trail.length>9) p.trail.splice(0,3); }
      const dx=p.x-centre.x, dy=p.y-centre.y, r=Math.hypot(dx,dy)||.001, a=Math.atan2(dy,dx);
      const r2=Math.max(0,r-p.pull*(1.2+20/(r+2.4))*dt), a2=a+p.spin*(5.2/(r+1.5))*dt;
      p.x=centre.x+Math.cos(a2)*r2; p.y=centre.y+Math.sin(a2)*r2;
      const lift=p.z0+2.2*Math.sin(Math.min(Math.PI/2,p.age*1.2));
      const zt=lerp(lift,bodyZ,smooth(8,.9,r2));
      p.z+=(zt-p.z)*Math.min(1,dt*5);
      if (r2<.9 || p.age>p.life) s.particles.splice(i,1);
    }
  }
  // Lightning from the singularity to the ground inside the horizon.
  function stepBolts(s,dt) {
    for (let i=s.bolts.length-1;i>=0;i--) if ((s.bolts[i].age+=dt)>s.bolts[i].life) s.bolts.splice(i,1);
    if (s.phase!=="grow" && s.phase!=="hold") return;
    s.bolt+=dt*(2.5+7*s.R/rMax);
    while (s.bolt>=1) {
      s.bolt--;
      const a=Math.random()*TAU, r=s.R*(.25+.75*Math.random());
      const ex=centre.x+Math.cos(a)*r, ey=centre.y+Math.sin(a)*r;
      if (!isLand(s,ex,ey)) continue;
      const pts=[[centre.x,centre.y,bodyZ]];
      for (let k=1;k<8;k++) {
        const f=k/8, j=(1-f)*1.4+.2;
        pts.push([lerp(centre.x,ex,f)+(Math.random()-.5)*j,lerp(centre.y,ey,f)+(Math.random()-.5)*j,lerp(bodyZ,.1,f*f)+(Math.random()-.5)*j*.6]);
      }
      pts.push([ex,ey,.1]);
      s.bolts.push({pts,age:0,life:.1+Math.random()*.12,hot:Math.random()<.3});
    }
  }
  function stepRings(s,dt) {
    for (let i=s.rings.length-1;i>=0;i--) if ((s.rings[i].age+=dt)>s.rings[i].life) s.rings.splice(i,1);
  }

  // ------------------------------------------------------------------ rules
  // Caught: the horizon has reached the hero, on land or on a boat out on the
  // water inside the circle.
  function swallows(s,x,y) {
    if (!active(s) || s.R<.6) return false;
    return Math.hypot(x-centre.x,y-centre.y)<s.R-.25;
  }
  // Gravity pulls the hero in. It is nothing nine tiles from the horizon and
  // 1.6 tiles a second at it: slower than the hero's 3.8, so anyone who
  // keeps running still gets away, but the front gains on anyone who dawdles.
  // Returns the step to take, or null.
  function pull(s,x,y,dt) {
    if ((s.phase!=="grow" && s.phase!=="hold") || s.R<1 || s.dead) return null;
    const dx=centre.x-x, dy=centre.y-y, d=Math.hypot(dx,dy)||1, k=smooth(9,0,d-s.R);
    if (k<.001) return null;
    const v=1.6*Math.pow(k,1.5)*dt;
    return {x:dx/d*v,y:dy/d*v};
  }
  // Too late: the hero spirals in to the middle, faster the closer they get.
  // Returns where they are now; `absorbed` is set when they are gone.
  function capture(s,p,dt) {
    const dx=p.x-centre.x, dy=p.y-centre.y, r=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
    const r2=Math.max(0,r-(1.5+16/(r+2.5))*dt), a2=a+(4.2/(r+1.2))*dt;
    if (r2<1.1) s.absorbed=true;
    return {x:centre.x+Math.cos(a2)*r2,y:centre.y+Math.sin(a2)*r2,angle:p.angle+dt*9};
  }
  // The hero dies when the explosion is over, not before.
  const doomed=s=>s.dead && s.phase==="after" && s.t>=time.burst+1.9;
  function note(s,x,y) {
    const d=Math.hypot(x-centre.x,y-centre.y), t=s.t;
    if (s.dead && s.phase!=="after") return s.absorbed?"There is nothing left of Marjan to see.":"Too late. It is pulling you in…";
    switch (s.phase) {
      case "idle": return "";  // the violet beacon over the flag is hint enough
      case "arrive": return "Something is coming down out of the sky.";
      case "drop": return t<time.release?"A saucer hangs over the ridge.":"It threw something at the flag.";
      case "fuse": return `Whatever it is goes off in ${Math.max(1,Math.ceil(time.ignite-t))}. Run!`;
      case "grow": {
        const edge=Math.max(0,Math.ceil(rMax+1.5-d));
        return d-s.R<9?"Gravity is pulling you in! Run!":`The ridge is being swallowed. ${edge} tiles to safety outside the red ring.`;
      }
      case "hold": return d>rMax+1?"It cannot grow any more. Stay clear.":"Run! It is still reaching!";
      case "collapse": return "It is collapsing!";
      case "after": return s.dead?"It is over.":t<time.done+9?"You got away. Marjan didn’t.":"";
      default: return "";
    }
  }

  // ------------------------------------------------------------ the crater
  // Wrap the demolition shader so everything inside the circle is ash,
  // glass-black rock at the middle and ripples of shockwave, cracks aglow.
  function shader(s,inner) {
    if (!s?.craterOn) return inner;
    return (packed,x,y,z,face)=>{
      if (inner) packed=inner(packed,x,y,z,face);
      return scar(s,packed,x,y,z,face);
    };
  }
  function scar(s,packed,x,y,z,face) {
    const dx=x-centre.x, dy=y-centre.y, d2=dx*dx+dy*dy;
    if (d2>(rMax+1)*(rMax+1) || z>2.4) return packed;
    const tex=face.material.texture;
    if (tex==="water" || tex==="adriatic") return packed;
    if (!s.land.has(keyOf(tick(x),tick(y)))) return packed;
    const d=Math.sqrt(d2), ang=Math.atan2(dy,dx);
    // While the hole is growing only what is already under it is scarred.
    if (!s.craterFull && d>s.R-1.2) return packed;
    const gx=tick(x*9), gy=tick(y*9);
    const edge=rMax*(.9+.05*Math.sin(ang*5+1)+.03*Math.sin(ang*11));
    const cover=1-smooth(edge-5.5,edge+.4,d+(noise(gx,gy,17)-.5)*3.6);
    if (cover<=.02) return packed;
    let ink=packed>>>8, glyph=packed&255;
    let r=ink>>16&255, g=ink>>8&255, b=ink&255;
    const lit=clamp((r+g+b)/430,.4,1.2);
    const n=noise(gx,gy,29), fused=1-smooth(2.5,rMax*.2,d);
    const ripple=Math.sin(d*1.35+noise(gx>>1,gy>>1,3)*2.4);
    let ar=70+26*n, ag=60+22*n, ab=62+22*n;
    if (ripple>.8) { ar+=28; ag+=24; ab+=24; }
    ar=lerp(ar,24,fused); ag=lerp(ag,17,fused); ab=lerp(ab,38,fused);
    let nr=ar*lit, ng=ag*lit, nb=ab*lit, ng2=glyph;
    if (face.upward) {
      ng2=fused>.5?"#%"[n>.5?1:0].charCodeAt(0):",.:'`;"[tick(n*6)%6].charCodeAt(0);
      // Radial cracks aglow with magma.
      const rays=15, phase=((ang/TAU)*rays+.4*Math.sin(d*.45)+noise(tick(d/2.6),0,5)*.5+rays)%1;
      if (Math.abs(phase-.5)<.04 && noise(tick(d*1.6),tick(ang*8),21)>.3 && d>1.5) {
        const heat=.55+.45*noise(gx,gy,22);
        nr=lerp(nr,235,heat); ng=lerp(ng,96,heat); nb=lerp(nb,32,heat); ng2="*+"[n>.6?0:1].charCodeAt(0);
      }
    } else {
      nr*=.62; ng*=.6; nb*=.64;
      if (n>.7) ng2=":;".charCodeAt(n>.85?0:1);
    }
    const k=cover*.94, q=v=>Math.min(255,Math.max(0,Math.round(v/6)*6));
    ink=q(lerp(r,nr,k))<<16|q(lerp(g,ng,k))<<8|q(lerp(b,nb,k));
    return (ink<<8)|(cover>.45?ng2:glyph);
  }

  // ------------------------------------------------------------------ digits
  const digits={
    "1":["00100","01100","00100","00100","00100","00100","01110"],
    "2":["01110","10001","00001","00010","00100","01000","11111"],
    "3":["11110","00001","00001","01110","00001","00001","11110"],
    "4":["00010","00110","01010","10010","11111","00010","00010"],
    "5":["11111","10000","11110","00001","00001","10001","01110"]
  };

  // --------------------------------------------------------------- the art
  // fx: {sign(x,y,z,glyph,rgb,ox,oy), blob(x,y,z,radius,seed,paint,billow),
  //      project(x,y,z), rgbOf(r,g,b), onScreen(x,y,margin), calm, unit}
  const warm=(k,a,b)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];

  // A ring of glyphs on the ground, only where there is land.
  function landRing(s,fx,x,y,r,z,rgb,glyph,n,phase=0) {
    for (let i=0;i<n;i++) {
      const a=phase+i*TAU/n, px=x+Math.cos(a)*r, py=y+Math.sin(a)*r;
      if (isLand(s,px,py)) fx.sign(px,py,z,glyph,rgb);
    }
  }
  function line(fx,a,b,rgb,step=.2) {
    const [u0,v0]=fx.project(a[0],a[1],a[2]), [u1,v1]=fx.project(b[0],b[1],b[2]);
    const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]), n=Math.max(1,Math.ceil(len/step));
    const slope=Math.atan2(v1-v0,(u1-u0)*1.3), s=Math.abs(Math.sin(slope)), c=Math.abs(Math.cos(slope));
    const glyph=s>.88?"|":c>.88?"-":(Math.sin(slope)*Math.cos(slope)>0?"\\":"/");
    for (let i=0;i<=n;i++) {
      const f=i/n;
      fx.sign(lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f),glyph,rgb);
    }
  }
  // The singularity's radius on screen, in tiles. Shared by the glyph sphere
  // in `glyphs` and the disk and lens in `drawSky`.
  const sphereScale=s=>clamp(.5+.085*s.R,.5,3.1)*(s.phase==="collapse"?.55+.45*s.R/rMax:1);
  function glyphs(s,now,fx) {
    const {sign,rgbOf}=fx, calm=fx.calm, t=s.t;
    // The sphere itself is glyphs, not a painted disc: dense and hot-edged,
    // a dark violet void with a few dim specks at its heart.
    if (active(s) && s.R>.5 && fx.blob) {
      // Brightness climbs from a near-black core to a hot rim, with grain and
      // a slow shimmer; the ramp turns it into text.
      const ramp=" .:-=+*#%@", flick=now*3;
      fx.blob(centre.x,centre.y,bodyZ,sphereScale(s),7,(d,n,du,dv)=>{
        const swirl=.5+.5*Math.sin(Math.atan2(dv,du)*3+d*9-flick*2);
        const v=clamp(.08+.5*d*d*d+.28*d*swirl+.3*(n-.5)*(.4+d)+.4*smooth(.82,1,d),0,1);
        const g=ramp[Math.min(9,Math.floor(v*10))], k=.35+.65*v;
        return [g,rgbOf((150+105*smooth(.8,1,d))*k+30,(60+130*smooth(.8,1,d))*k+8,(235-110*smooth(.8,1,d))*k+40)];
      });
    }
    // The beacon: a column of violet light up from the flag, a ring that
    // swells out to the trigger distance, motes that spiral up.
    if (s.phase==="idle" && fx.onScreen(centre.x,centre.y,7)) {
      for (let k=0;k<6;k++) {
        const z=5.1+k*.55, wave=(k*.16-now*2.6)%1, glow=.35+.65*Math.max(0,1-Math.abs(wave-.5)*2.2);
        const fade=1-k/8, c=glow*fade;
        if (c<.12) continue;
        sign(centre.x,centre.y,z,k%3?":":"|",rgbOf(150*c+40,70*c+20,255*c));
      }
      const swell=(now*1.1)%1;
      landRing(s,fx,centre.x,centre.y,.9+swell*(trigger-.9),.1,rgbOf(180-110*swell,110-60*swell,255-140*swell),swell<.5?"o":".",44);
      landRing(s,fx,centre.x,centre.y,trigger,.1,rgbOf(120,80,200),".",36,now*.4);
      for (let i=0;i<14;i++) {
        const k=(now*.45+i/14)%1, a=now*2.2+i*1.9, r=.55+.5*k;
        sign(centre.x+Math.cos(a)*r,centre.y+Math.sin(a)*r,.3+k*4,i%2?"*":"+",rgbOf(200-100*k,150-90*k,255-60*k));
      }
    }
    // The ship's scan beam, a cone of light down onto the flag.
    if (s.ship?.beam>.02) {
      const sh=s.ship, b=s.ship.beam;
      for (let ray=0;ray<9;ray++) {
        const a=ray*TAU/9+now*1.4;
        for (let k=1;k<=16;k++) {
          const f=k/16, r=.25+f*1.9, flick=noise(ray,k,Math.floor(now*14))>.3;
          if (!flick) continue;
          sign(lerp(sh.x,orbSpot.x-.4,f)+Math.cos(a)*r,lerp(sh.y,orbSpot.y-.4,f)+Math.sin(a)*r,lerp(sh.z-.2,.1,f),f>.7?":":".",
            rgbOf((90+120*f)*b,(240-60*f)*b,255*b));
        }
      }
    }
    // The ball: a dark core in a crackling shell, rings circling it.
    if (s.orb) {
      const o=s.orb, charge=o.charge, seed=s.seed;
      const fast=1+charge*3.4;
      fx.blob(o.x,o.y,o.z,o.r*2.6,seed,(d,n,du,dv,m)=>{
        if (d>.96-.08*n) return null;
        if (d<.55) return ["@",rgbOf(14+30*charge*m,6,34+40*m)];
        const swirl=(m+now*.9*fast+Math.atan2(dv,du)*.16)%1;
        if (d>.82) return [n>.5?"+":"*",rgbOf(110+120*m,170+60*m,255)];
        return swirl>.55?["#",rgbOf(200+50*charge,90+60*m,255)]:["%",rgbOf(120,70+50*m,230)];
      },Math.floor(now*(calm?0:16)));
      for (let k=0;k<3;k++) {
        const tilt=k*1.05+now*(1.2+k*.4)*fast;
        for (let i=0;i<12;i++) {
          const a=i*TAU/12+tilt, rr=o.r*(2.3+k*.55);
          sign(o.x+Math.cos(a)*rr,o.y+Math.sin(a)*rr*Math.cos(k+tilt*.2),o.z+Math.sin(a)*rr*.9,i%3?".":"o",rgbOf(210,150+40*k,255));
        }
      }
      if (!o.flying && !calm) {
        // Sparks arc off it, thicker as the fuse burns.
        const n=2+Math.floor(charge*6);
        for (let i=0;i<n;i++) {
          const a=noise(i,Math.floor(now*18),31)*TAU, h=noise(i,Math.floor(now*18),32);
          line(fx,[o.x,o.y,o.z],[o.x+Math.cos(a)*(.7+h*1.6),o.y+Math.sin(a)*(.7+h*1.6),Math.max(.1,o.z-.3-h*.4)],rgbOf(210,200,255),.18);
        }
      } else if (o.flying) {
        for (let i=1;i<=6;i++) {
          const back=orbAt(t-i*.045);
          if (back && back.flying) sign(back.x,back.y,back.z,i<3?"*":".",rgbOf(190-i*18,150-i*12,255));
        }
      }
      // The countdown hangs above the ball in glyphs.
      const left=time.ignite-t, n=Math.ceil(left);
      if (!o.flying && digits[n]) {
        const since=1-(left%1||1), pop=Math.exp(-since*7), red=n<=2;
        const ink=red?rgbOf(255,90+80*pop,70+60*pop):rgbOf(255,190+50*pop,120+110*pop);
        // Each lit pixel of the 5×7 digit is a 3×3 block of glyph cells,
        // placed as offsets from one anchor. The anchor sits high so the
        // digit is in front of the mast (depth follows height); the offsets
        // bring it back down to hang just above the ball.
        const want=o.z+1.2+.3*pop, anchor=want+8;
        const shift=Math.round((fx.project(o.x,o.y,want)[1]-fx.project(o.x,o.y,anchor)[1])/fx.cellY);
        digits[n].forEach((row,j)=>{
          for (let i=0;i<5;i++) if (row[i]==="1")
            for (let a=0;a<3;a++) for (let b=0;b<3;b++) sign(o.x,o.y,anchor,(i+a)%2?"@":"#",ink,i*3+a-8,j*3+b-21+shift);
        });
      }
    }
    // The danger ring: the farthest the horizon will reach, from the moment
    // the ball lands until it is over.
    if (s.phase==="fuse" || s.phase==="grow" || s.phase==="hold") {
      const k=Math.floor(now*5)%2, ink=k?rgbOf(255,86,70):rgbOf(200,52,52);
      landRing(s,fx,centre.x,centre.y,rMax+.4,.12,ink,"!",Math.round(rMax*8),now*.1);
      landRing(s,fx,centre.x,centre.y,rMax-.3,.1,rgbOf(150,40,50),".",Math.round(rMax*6),-now*.1);
    }
    // Rings that spread over the ground: ticks, ignition, the final blast.
    for (const ring of s.rings) {
      if (ring.age<0) continue;
      const p=ring.age/ring.life, e=1-Math.pow(1-p,3), r=ring.r1*e, fade=1-p;
      const ink=ring.kind==="tick"?rgbOf(255,170*fade+60,120):ring.kind==="ignite"?rgbOf(255,255*fade,255):rgbOf(255,220*fade+30,160*fade+40);
      landRing(s,fx,ring.x,ring.y,r,ring.z,ink,p<.5?"O":"o",Math.max(24,Math.round(r*10)));
      if (ring.kind==="blast" || ring.kind==="blast2") landRing(s,fx,ring.x,ring.y,r*.93,ring.z,rgbOf(180,90*fade+20,70*fade+20),".",Math.max(24,Math.round(r*8)),.3);
    }
    // Stars in the void, twinkling.
    if (active(s) && s.R>2) {
      const R=s.R, seed=Math.floor(now*3);
      for (let i=0;i<150;i++) {
        const r=Math.sqrt(noise(i,1,77))*(R-.4), a=noise(i,2,78)*TAU, x=centre.x+Math.cos(a)*r, y=centre.y+Math.sin(a)*r;
        if (!fx.onScreen(x,y,0) || noise(i,seed+i,79)<.4 || !isLand(s,x,y)) continue;
        const kind=noise(i,3,80);
        sign(x,y,.04,kind>.8?"*":kind>.45?"+":".",rgbOf(150+80*kind,170+70*kind,255));
      }
    }
    // Foam on the water, turning with the maelstrom.
    if (active(s) && s.R>2) {
      for (let i=0;i<110;i++) {
        const f=noise(i,11,81), r=Math.sqrt(noise(i,12,82))*(s.R-.4), a=noise(i,13,83)*TAU+now*(2.4/(r*.15+1))+3.1*Math.log(1+r*.7);
        const x=centre.x+Math.cos(a)*r, y=centre.y+Math.sin(a)*r;
        if (!fx.onScreen(x,y,0) || noise(i,Math.floor(now*4)+i,84)<.3 || !s.sea.has(keyOf(tick(x),tick(y)))) continue;
        sign(x,y,.03,f>.6?"~":f>.3?"-":".",rgbOf(165+60*f,210+30*f,255));
      }
    }
    // Everything on its way in.
    for (const p of s.particles) {
      if (!fx.onScreen(p.x,p.y,2)) continue;
      const r=Math.hypot(p.x-centre.x,p.y-centre.y), heat=smooth(9,1,r);
      const tr=p.rgb[0]+(255-p.rgb[0])*heat, tg=p.rgb[1]+(170-p.rgb[1]+heat*70)*heat, tb=p.rgb[2]+(90-p.rgb[2]+heat*140)*heat;
      for (let i=0;i<p.trail.length;i+=3) {
        const f=(i/3+1)/(p.trail.length/3+1)*.55;
        sign(p.trail[i],p.trail[i+1],p.trail[i+2],".",rgbOf(tr*f,tg*f,tb*f));
      }
      sign(p.x,p.y,p.z,"/-\\|"[(Math.floor(now*10)+p.seed)%4],rgbOf(tr,tg,tb));
    }
    // Lightning from the singularity to the ground.
    for (const bolt of s.bolts) {
      const fade=1-bolt.age/bolt.life, ink=bolt.hot?rgbOf(255,230*fade,170*fade):rgbOf(200*fade+40,170*fade+40,255);
      for (let i=1;i<bolt.pts.length;i++) if (fx.onScreen(bolt.pts[i][0],bolt.pts[i][1],4)) line(fx,bolt.pts[i-1],bolt.pts[i],ink,.22);
    }
    // After: embers glowing in the ash.
    if (s.phase==="collapse" || s.phase==="after") {
      const frame=Math.floor(now*3.2);
      for (const e of s.embers) {
        if (!fx.onScreen(e.x,e.y,0)) continue;
        const f=noise(e.seed,frame,41);
        if (f<.35) continue;
        sign(e.x,e.y,.06,f>.82?"*":f>.6?"+":".",rgbOf(210+40*f,80+70*f,30+20*f));
      }
    }
  }

  // The ground under it all: the saucer's shadow, a spotlight on the flag
  // while it scans, and the void spreading across Marjan. Drawn over the baked
  // terrain, under the glyphs. `ctx` carries the viewport transform.
  function groundMatrix(project) {
    const o=project(0,0,0), px=project(1,0,0), py=project(0,1,0), pz=project(0,0,1);
    return {a:px[0]-o[0],b:px[1]-o[1],c:py[0]-o[0],d:py[1]-o[1],e:o[0],f:o[1],zu:pz[0]-o[0],zv:pz[1]-o[1]};
  }
  function inGround(ctx,m,z,fn) {
    ctx.save();
    ctx.transform(m.a,m.b,m.c,m.d,m.e+m.zu*z,m.f+m.zv*z);
    fn();
    ctx.restore();
  }
  // Before anything happens: a column of violet light standing on the flag
  // with bright pulses climbing it, a halo at the top of the mast and rings
  // swelling over the ground to the distance that sets it off. It is meant
  // to be seen from far across the ridge.
  function drawBeacon(s,ctx,fx,m,now) {
    const [u,v]=fx.project(centre.x,centre.y,4.9), calm=fx.calm;
    const beat=calm?.85:.78+.22*Math.sin(now*4.2), height=110, w=9;
    ctx.save();
    // The body of the column keeps its violet on pale ground (plain blending);
    // the core, the pulses and the halo are added light.
    const col=ctx.createLinearGradient(0,v,0,v-height);
    col.addColorStop(0,`rgba(140,70,255,${.78*beat})`); col.addColorStop(.15,`rgba(130,70,255,${.5*beat})`); col.addColorStop(1,"rgba(110,60,255,0)");
    ctx.fillStyle=col; ctx.fillRect(u-w/2,v-height,w,height);
    ctx.globalCompositeOperation="lighter";
    const core=ctx.createLinearGradient(0,v,0,v-height*.7);
    core.addColorStop(0,`rgba(255,240,255,${.8*beat})`); core.addColorStop(1,"rgba(200,160,255,0)");
    ctx.fillStyle=core; ctx.fillRect(u-1.5,v-height*.7,3,height*.7);
    if (!calm) for (let i=0;i<3;i++) {
      const k=(now*.7+i/3)%1, y=v-k*height*.8, a=Math.sin(Math.PI*k);
      const g=ctx.createLinearGradient(0,y+34,0,y-34);
      g.addColorStop(0,"rgba(190,140,255,0)"); g.addColorStop(.5,`rgba(210,170,255,${.8*a})`); g.addColorStop(1,"rgba(190,140,255,0)");
      ctx.fillStyle=g; ctx.fillRect(u-w*.8,y-34,w*1.6,68);
    }
    const halo=ctx.createRadialGradient(u,v,0,u,v,52);
    halo.addColorStop(0,`rgba(200,140,255,${.75*beat})`); halo.addColorStop(.4,`rgba(140,80,255,${.32*beat})`); halo.addColorStop(1,"rgba(110,60,255,0)");
    ctx.fillStyle=halo; ctx.fillRect(u-52,v-52,104,104);
    ctx.restore();
    inGround(ctx,m,0,()=>{
      for (let i=0;i<3;i++) {
        const k=((calm?.4:now*.5)+i/3)%1;
        ctx.beginPath(); ctx.arc(centre.x,centre.y,.8+k*(trigger*1.5),0,TAU);
        ctx.lineWidth=.07+.07*(1-k); ctx.strokeStyle=`rgba(150,80,255,${.9*(1-k)})`; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(centre.x,centre.y,trigger,0,TAU);
      ctx.lineWidth=.09; ctx.setLineDash([.5,.7]); ctx.lineDashOffset=-now*1.5; ctx.strokeStyle="rgba(170,100,255,.8)"; ctx.stroke();
    });
  }
  function drawGround(s,ctx,fx,now) {
    const m=groundMatrix(fx.project);
    if (s.phase==="idle") { if (fx.onScreen(centre.x,centre.y,40)) drawBeacon(s,ctx,fx,m,now); return; }
    const ship=s.ship;
    if (ship) {
      // A violet glow round the hull, seen against the ground behind it.
      const [hu,hv]=fx.project(ship.x,ship.y,ship.z+.6), hr=230;
      ctx.save();
      ctx.globalCompositeOperation="lighter";
      const halo=ctx.createRadialGradient(hu,hv,0,hu,hv,hr);
      halo.addColorStop(0,"rgba(150,110,255,.34)"); halo.addColorStop(.5,"rgba(110,70,255,.14)"); halo.addColorStop(1,"rgba(90,50,255,0)");
      ctx.fillStyle=halo; ctx.fillRect(hu-hr,hv-hr,hr*2,hr*2);
      ctx.restore();
      inGround(ctx,m,0,()=>{
        const r=2.5+ship.z*.015, g=ctx.createRadialGradient(ship.x,ship.y,0,ship.x,ship.y,r);
        g.addColorStop(0,"rgba(6,0,18,.5)"); g.addColorStop(1,"rgba(6,0,18,0)");
        ctx.fillStyle=g; ctx.fillRect(ship.x-r,ship.y-r,r*2,r*2);
        if (ship.beam>.02) {
          const lr=2.9, l=ctx.createRadialGradient(orbSpot.x-.4,orbSpot.y-.4,0,orbSpot.x-.4,orbSpot.y-.4,lr);
          ctx.globalCompositeOperation="lighter";
          l.addColorStop(0,`rgba(150,230,255,${.55*ship.beam})`); l.addColorStop(.6,`rgba(120,110,255,${.25*ship.beam})`); l.addColorStop(1,"rgba(90,60,220,0)");
          ctx.fillStyle=l; ctx.fillRect(orbSpot.x-lr-.4,orbSpot.y-lr-.4,lr*2,lr*2);
        }
      });
    }
    if (s.orb && !s.orb.flying) {
      // The charging ball lights the ground around it and the glow tightens.
      inGround(ctx,m,0,()=>{
        const o=s.orb, r=3.4+o.charge*3.4-Math.sin(now*9)*.15*o.charge, g=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,r);
        ctx.globalCompositeOperation="lighter";
        g.addColorStop(0,`rgba(190,140,255,${.35+.25*o.charge})`); g.addColorStop(1,"rgba(110,60,255,0)");
        ctx.fillStyle=g; ctx.fillRect(o.x-r,o.y-r,r*2,r*2);
      });
    }
    // Inside the horizon the water is not swallowed but drawn in, and the
    // last shockwave runs out over it.
    if ((active(s) && s.R>.3) || s.rings.some(r=>r.kind==="blast" || r.kind==="blast2")) drawSea(s,ctx,m,now);
    if (!active(s) || s.R<.3) return;
    const R=s.R, cx=centre.x, cy=centre.y;
    s.landPath ||= pathOf(s.landRuns);
    inGround(ctx,m,0,()=>{
      ctx.clip(s.landPath);
      const g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);
      g.addColorStop(0,"rgba(0,0,0,1)"); g.addColorStop(.72,"rgba(3,1,9,.97)"); g.addColorStop(.94,"rgba(14,4,30,.94)");
      g.addColorStop(.992,"rgba(34,10,62,.82)"); g.addColorStop(1,"rgba(34,10,62,0)");
      ctx.fillStyle=g; ctx.fillRect(cx-R-1,cy-R-1,R*2+2,R*2+2);
      ctx.globalCompositeOperation="lighter";
      ctx.lineCap="round";
      // Spiral arms of light wheeling round the middle.
      for (let k=0;k<5;k++) {
        for (const [width,col] of [[.7+.5*R/rMax,"rgba(120,50,220,.16)"],[.14,"rgba(255,150,110,.34)"]]) {
          ctx.beginPath();
          for (let i=0;i<=46;i++) {
            const r=Math.pow(i/46,1.2)*R, a=k*TAU/5+2.7*Math.log(1+r*.9)-now*.6;
            ctx[i?"lineTo":"moveTo"](cx+Math.cos(a)*r,cy+Math.sin(a)*r);
          }
          ctx.lineWidth=width; ctx.strokeStyle=col; ctx.stroke();
        }
      }
      rim(ctx,cx,cy,R,now);
    });
  }
  // The glowing front: hot orange inside, violet haze, a white edge. It fades
  // out past the edge too, or the gradient's last colour would spread over
  // everything the clip allows. Drawn over land and over water alike.
  function rim(ctx,cx,cy,R,now) {
    const inner=Math.max(0,R-5), span=R+1.4-inner, glow=ctx.createRadialGradient(cx,cy,inner,cx,cy,R+1.4);
    glow.addColorStop(0,"rgba(255,120,60,0)"); glow.addColorStop(clamp((R-1.5-inner)/span,0,1),"rgba(255,110,70,.26)");
    glow.addColorStop(clamp((R-inner)/span,0,1),"rgba(255,200,150,.5)"); glow.addColorStop(1,"rgba(255,160,110,0)");
    ctx.fillStyle=glow; ctx.fillRect(cx-R-2,cy-R-2,R*2+4,R*2+4);
    for (const [w,col,dash] of [[2.6,"rgba(150,60,255,.14)",null],[1.2,"rgba(255,130,70,.34)",null],[.5,"rgba(255,232,190,.8)",null],[.22,"rgba(255,255,255,.9)",[.9,1.7]]]) {
      ctx.setLineDash(dash ?? []); ctx.lineDashOffset=-now*7;
      ctx.lineWidth=w; ctx.strokeStyle=col; ctx.beginPath(); ctx.arc(cx,cy,Math.max(.02,R-w*.35),0,TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  // The sea inside the horizon: the water goes dark and violet and drains
  // towards the middle in foaming spirals, ripples run inward, and the rim
  // carries on across it. When the hole collapses the shockwave runs out over
  // the water as white rings.
  function drawSea(s,ctx,m,now) {
    s.seaPath ||= pathOf(s.seaRuns);
    const cx=centre.x, cy=centre.y, R=s.R;
    inGround(ctx,m,0,()=>{
      ctx.clip(s.seaPath);
      ctx.lineCap="round";
      if (active(s) && R>.3) {
        const g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);
        g.addColorStop(0,"rgba(6,3,30,.8)"); g.addColorStop(.6,"rgba(14,10,58,.58)"); g.addColorStop(.95,"rgba(36,56,128,.34)"); g.addColorStop(1,"rgba(60,90,170,0)");
        ctx.fillStyle=g; ctx.fillRect(cx-R-1,cy-R-1,R*2+2,R*2+2);
        // Spiral currents: a dark trough and a line of foam running inward.
        for (let k=0;k<7;k++) {
          ctx.beginPath();
          for (let i=0;i<=44;i++) {
            const r=Math.pow(i/44,1.1)*R, a=k*TAU/7+3.1*Math.log(1+r*.7)+now*.45;
            ctx[i?"lineTo":"moveTo"](cx+Math.cos(a)*r,cy+Math.sin(a)*r);
          }
          ctx.setLineDash([]); ctx.lineWidth=.55; ctx.strokeStyle="rgba(8,12,60,.28)"; ctx.stroke();
          ctx.setLineDash([.5,.9]); ctx.lineDashOffset=now*5; ctx.lineWidth=.13; ctx.strokeStyle="rgba(205,235,255,.6)"; ctx.stroke();
        }
        // Ripples running in towards the middle, brighter near the edge.
        ctx.setLineDash([1.7,.9]);
        for (let k=0;k<8;k++) {
          const f=((k/8)+1-(now*.14)%1)%1, r=R*f;
          ctx.lineDashOffset=-now*3+k;
          ctx.lineWidth=.07+.1*f; ctx.strokeStyle=`rgba(190,225,255,${.12+.38*f})`;
          ctx.beginPath(); ctx.arc(cx,cy,Math.max(.05,r),0,TAU); ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalCompositeOperation="lighter";
        rim(ctx,cx,cy,R,now);
        ctx.globalCompositeOperation="source-over";
      }
      for (const ring of s.rings) {
        if (ring.age<0 || (ring.kind!=="blast" && ring.kind!=="blast2")) continue;
        const p=ring.age/ring.life, e=1-Math.pow(1-p,3), r=ring.r1*e, fade=1-p;
        ctx.globalCompositeOperation="lighter";
        ctx.lineWidth=2.4*fade+.2; ctx.strokeStyle=`rgba(90,150,255,${.3*fade})`;
        ctx.beginPath(); ctx.arc(cx,cy,Math.max(.05,r),0,TAU); ctx.stroke();
        ctx.lineWidth=.5*fade+.12; ctx.strokeStyle=`rgba(235,248,255,${.85*fade})`;
        ctx.beginPath(); ctx.arc(cx,cy,Math.max(.05,r),0,TAU); ctx.stroke();
      }
    });
  }

  // Over the whole scene: the singularity itself with its disk, arches and
  // jets, the lens round it, then the sky: tint, red pulse, lightning, flash.
  // `view` is {dpr,width,height,scale,dx,dy}; the context is in device pixels
  // on entry and on exit.
  function ambient(s,calm) {
    const t=s.t, u=t-time.ignite;
    let tint=[0,0,0,0], vig=[0,0,0,0], flash=[255,255,255,0];
    const dusk=[44,14,86];
    if (s.phase==="idle") return {tint,vig,flash};
    if (t<time.ignite) {
      const k=smooth(0,time.arrive,t);
      tint=[...dusk,.16*k+.05*smooth(time.land,time.ignite,t)];
      const since=1-((time.ignite-t)%1||1), pulse=t>time.land?Math.exp(-since*6):0, ramp=smooth(time.land,time.ignite,t);
      vig=[255,40,40,(.12+.3*pulse)*ramp];
      for (const [at,a] of [[.5,.55],[1.6,.42]]) if (t>at) flash[3]=Math.max(flash[3],a*Math.exp(-(t-at)*9));
    } else if (u<time.grow+time.hold+time.collapse) {
      const k=clamp(s.R/rMax,0,1);
      tint=[...dusk,.2+.26*k];
      vig=[120,20,170,.18+.3*k];
      flash[3]=Math.exp(-u*3.4);
      if (u>time.grow+time.hold) {
        const c=(u-time.grow-time.hold)/time.collapse;
        tint[3]=lerp(tint[3],.52,c);
        flash[3]=Math.max(flash[3],.5*Math.pow(c,5));
      }
    } else {
      const a=t-time.burst;
      flash=[255,244,226,Math.exp(-a*1.5)];
      tint=[96,68,58,.18*Math.exp(-a/16)];
      vig=[40,20,10,.16*Math.exp(-a/9)];
    }
    if (calm) { flash[3]*=.3; vig[3]*=.5; }
    return {tint,vig,flash};
  }
  function drawSky(s,ctx,fx,now,view) {
    const {dpr,width,height,scale,dx,dy}=view;
    if (s.phase==="idle") return;
    if (s.phase!=="idle" && active(s) && s.R>.5) {
      const m=groundMatrix(fx.project), [bx,by]=fx.project(centre.x,centre.y,bodyZ);
      const rs=sphereScale(s), U=fx.unit, px=rs*U;
      if (fx.onScreen(centre.x,centre.y,rs*2+10)) {
        ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*dx,dpr*dy);
        ctx.save();
        ctx.globalCompositeOperation="lighter";
        // Jets burst up out of the poles.
        for (const dir of [-1,1]) {
          const len=px*(5+2*s.R/rMax), g=ctx.createLinearGradient(bx,by,bx,by+dir*len);
          g.addColorStop(0,"rgba(200,170,255,.7)"); g.addColorStop(.35,"rgba(130,90,255,.28)"); g.addColorStop(1,"rgba(80,40,220,0)");
          ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(bx-px*.2,by); ctx.lineTo(bx+px*.2,by); ctx.lineTo(bx+px*.04,by+dir*len); ctx.lineTo(bx-px*.04,by+dir*len); ctx.fill();
        }
        // The disk, flat in the plane of the hill, hot on the inside.
        // `front`: true draws only the half of the disk nearer the camera
        // (south-east of the middle), null draws all of it.
        const disk=(front)=>inGround(ctx,m,bodyZ,()=>{
          const rings=[[1.18,1.55,"255,250,235",.9],[1.55,2.1,"255,196,110",.7],[2.1,2.9,"255,110,150",.5],[2.9,4.0,"150,70,255",.34]];
          for (const [a,b,col,al] of rings) {
            for (let i=0;i<24;i++) {
              const a0=i*TAU/24+now*(1.8/(a+.6)), dop=.55+.45*Math.cos(a0-.7), mid=(a+b)/2*rs;
              const mid0=a0+TAU/48;
              if (front===true && Math.cos(mid0)*World.axisY+Math.sin(mid0)*World.axisX<0) continue;
              ctx.beginPath(); ctx.arc(centre.x,centre.y,mid,a0,a0+TAU/24+.02);
              ctx.lineWidth=(b-a)*rs; ctx.strokeStyle=`rgba(${col},${al*dop*(.6+.4*noise(i,Math.floor(a*9),Math.floor(now*5)))})`; ctx.stroke();
            }
          }
        });
        disk(null);
        ctx.restore();
        // The sphere is glyphs (see `glyphs`); the near half of the disk across its face.
        ctx.save();
        ctx.globalCompositeOperation="lighter";
        disk(true);
        // The far side of the disk, bent over and under the sphere.
        for (const [r,al,w] of [[1.42,.8,.16],[1.7,.35,.34]]) for (const arch of [-1,1]) {
          ctx.beginPath(); ctx.arc(bx,by,px*r,arch<0?Math.PI*1.12:Math.PI*.12,arch<0?Math.PI*1.88:Math.PI*.88);
          ctx.lineWidth=px*w; ctx.strokeStyle=`rgba(255,${190+arch*30},120,${al})`; ctx.stroke();
        }
        // The photon ring.
        ctx.lineWidth=px*.07; ctx.strokeStyle="rgba(255,248,230,.95)"; ctx.beginPath(); ctx.arc(bx,by,px*1.04,0,TAU); ctx.stroke();
        ctx.lineWidth=px*.28; ctx.strokeStyle="rgba(190,120,255,.22)"; ctx.beginPath(); ctx.arc(bx,by,px*1.16,0,TAU); ctx.stroke();
        ctx.restore();
        // The lens: what lies near it is stretched out round the ring.
        const D={x:dpr*(scale*bx+dx),y:dpr*(scale*by+dy)}, Rd=px*scale*dpr;
        ctx.setTransform(1,0,0,1,0,0);
        for (const [outer,zoom] of [[2.9,1.7],[2.1,1.35]]) {
          ctx.save();
          ctx.beginPath(); ctx.arc(D.x,D.y,Rd*outer,0,TAU); ctx.arc(D.x,D.y,Rd*1.07,0,TAU,true); ctx.clip("evenodd");
          const half=Rd*outer/zoom;
          ctx.globalAlpha=.85;
          ctx.drawImage(ctx.canvas,D.x-half,D.y-half,half*2,half*2,D.x-Rd*outer,D.y-Rd*outer,Rd*outer*2,Rd*outer*2);
          ctx.restore();
        }
      }
    }
    // The sky over everything.
    const {tint,vig,flash}=ambient(s,fx.calm);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if (tint[3]>.005) { ctx.fillStyle=`rgba(${tint[0]},${tint[1]},${tint[2]},${tint[3]})`; ctx.fillRect(0,0,width,height); }
    if (vig[3]>.005) {
      const g=ctx.createRadialGradient(width/2,height/2,Math.min(width,height)*.28,width/2,height/2,Math.hypot(width,height)*.55);
      g.addColorStop(0,`rgba(${vig[0]},${vig[1]},${vig[2]},0)`); g.addColorStop(1,`rgba(${vig[0]},${vig[1]},${vig[2]},${vig[3]})`);
      ctx.fillStyle=g; ctx.fillRect(0,0,width,height);
    }
    if (flash[3]>.01) {
      ctx.save(); ctx.globalCompositeOperation="lighter";
      ctx.fillStyle=`rgba(${flash[0]},${flash[1]},${flash[2]},${Math.min(1,flash[3])})`; ctx.fillRect(0,0,width,height);
      ctx.restore();
    }
  }

  return {centre,orbSpot,trigger,rMax,bodyZ,hover,time,create,reset,start,step,burst,radiusAt,swallows,pull,capture,doomed,note,shader,
    shipModel,shipAt,orbAt,look,phaseOf,isLand,nearFlag,active,glyphs,drawGround,drawSky,ambient,digits,keyOf};
})();
