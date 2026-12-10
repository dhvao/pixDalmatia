"use strict";

// The police, the fire brigade and the ambulances. game.js reports what goes
// wrong (a crash, a blast, a wreck, a building coming down); this decides who
// is sent, drives them there over the road tiles, keeps the fires burning and
// the water on them, and brings everyone home.
//
//   level 1  a crash or a charge in the open: a patrol car, sometimes a fire
//   level 2  a wreck or a house: police, usually a fire engine, an ambulance
//   level 3  a tower, a great block or Poljud: fires for certain, a column of
//            engines, several patrols and the ambulances
//
// Only vehicles come out; they are solid, so they steer round other traffic or
// wait. Fires depend on what was hit: spilled fuel, a roof, a heap of rubble,
// dry grass. They are irregular, lean with the wind and creep into whatever
// will burn, never over a road or the sea.
//
// State, geometry and glyph effects only (no DOM). Smoke is handed to
// Demolition's clouds so it is drawn with the rest of the dust.
const Emergency=(()=>{
  const {box,lathe}=World;
  const noise=World.noise;
  const TOP={police:8.5,ambulance:8,fire:7.2};
  const CANNON=7.5, maxFires=30;
  const WIND={x:.82,y:-.42};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  const units=[], incidents=[], fires=[], embers=[];
  // Every other vehicle on the map this step.
  let road=[];
  let nextId=1, clock=0, burnWait=0;

  function reset() {
    units.length=0; incidents.length=0; fires.length=0; embers.length=0; road=[]; clock=0;
    for(const station of Stations.stations) for(const [vehicle,x,y,angle] of station.bays) {
      const size={police:{length:2.24,width:1},ambulance:{length:3.25,width:1.18},fire:{length:3.82,width:1.24}}[vehicle];
      units.push({unit:true,id:units.length,vehicle,...size,station:station.id,bay:{x,y,angle},x,y,angle,
        state:"parked",lights:false,speed:0,roadSpeed:0,path:null,s:0,shift:0,stuck:0,replan:0,incident:null,fire:null,timer:0,aim:angle});
    }
  }

  // ------------------------------------------------------------- the way there
  const cost={r:1,v:1.7,p:2.2,q:2.2,s:2.6,k:2.6,a:3,b:3,e:3,o:3.2,g:3.6,x:3.6,j:7,u:1.4,i:1.6,w:3,f:4.5};
  // An engine may also cross the airfield, which is closed to people on foot.
  const open_=(area,x,y)=>area.walkable(x,y) || "iuwf".includes(area.tile(x,y));
  // Walls and water on any side: an engine would scrape past there.
  function tight(area,x,y) {
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) if(!open_(area,x+i,y+j)) return true;
    return false;
  }
  // A* from `from` to the first tile `done` accepts. The guess is weighted a
  // little: a route that is nearly the shortest is found far sooner. The
  // buffers are kept between searches.
  let scratch=null;
  function buffers(size) {
    if(!scratch || scratch.best.length!==size) scratch={best:new Float32Array(size),parent:new Int32Array(size),
      seen:new Uint8Array(size),ids:new Int32Array(size*4),keys:new Float32Array(size*4)};
    scratch.best.fill(Infinity); scratch.parent.fill(-1); scratch.seen.fill(0);
    return scratch;
  }
  function search(area,from,done,guess,limit=120000,avoid=null) {
    const W=area.width, H=area.height, west=area.west, north=area.north;
    const {best,parent,seen,ids,keys}=buffers(W*H);
    let size=0;
    const push=(id,f)=>{
      let i=size++;
      while(i) { const p=i-1>>1; if(keys[p]<=f) break; keys[i]=keys[p]; ids[i]=ids[p]; i=p; }
      keys[i]=f; ids[i]=id;
    };
    const pop=()=>{
      const top=ids[0], f=keys[--size], id=ids[size];
      let i=0;
      for(;;) {
        let c=i*2+1; if(c>=size) break;
        if(c+1<size && keys[c+1]<keys[c]) c++;
        if(keys[c]>=f) break;
        keys[i]=keys[c]; ids[i]=ids[c]; i=c;
      }
      keys[i]=f; ids[i]=id;
      return top;
    };
    const start=(Math.floor(from.y)-north)*W+Math.floor(from.x)-west;
    best[start]=0; push(start,0);
    let count=0;
    while(size && count<limit) {
      const id=pop();
      if(seen[id]) continue;
      seen[id]=1; count++;
      const cx=id%W, cy=id/W|0, x=cx+west, y=cy+north;
      if(done(x,y)) {
        const path=[];
        for(let at=id;at>=0;at=parent[at]) path.push({x:at%W+west+.5,y:(at/W|0)+north+.5});
        return path.reverse();
      }
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
        if(!dx && !dy) continue;
        const nx=cx+dx, ny=cy+dy;
        if(nx<0 || ny<0 || nx>=W || ny>=H) continue;
        const next=ny*W+nx;
        if(seen[next] || !open_(area,nx+west,ny+north)) continue;
        if(dx && dy && (!open_(area,x+dx,y) || !open_(area,x,y+dy))) continue;
        const code=area.tile(nx+west,ny+north);
        const g=best[id]+(dx && dy?Math.SQRT2:1)*(cost[code] ?? 3);
        if(g>=best[next]) continue;
        const total=g+(tight(area,nx+west,ny+north)?2.5:0)+(avoid?.has(next)?14:0);
        if(total>=best[next]) continue;
        best[next]=total; parent[next]=id;
        push(next,total+guess(nx+west+.5,ny+north+.5)*1.35);
      }
    }
    return null;
  }
  // Round off the tile staircase and keep to the right on a wide road.
  function drivable(area,from,tiles,end) {
    let line=[{x:from.x,y:from.y},...tiles.slice(1)];
    if(end) line.push({x:end.x,y:end.y});
    const relax=times=>{
      for(let n=0;n<times;n++) for(let i=1;i<line.length-1;i++) {
        const p={x:(line[i-1].x+2*line[i].x+line[i+1].x)/4,y:(line[i-1].y+2*line[i].y+line[i+1].y)/4};
        if(open_(area,Math.floor(p.x),Math.floor(p.y))) line[i]=p;
      }
    };
    relax(6);
    const road=(x,y)=>area.tile(Math.floor(x),Math.floor(y))==="r";
    line=line.map((p,i)=>{
      if(i<3 || i>line.length-4) return p;
      const a=line[i-2], b=line[i+2], l=Math.hypot(b.x-a.x,b.y-a.y) || 1;
      const rx=-(b.y-a.y)/l, ry=(b.x-a.x)/l;
      return road(p.x+rx*1.5,p.y+ry*1.5)?{x:p.x+rx*.8,y:p.y+ry*.8}:p;
    });
    relax(4);
    const lengths=[0];
    for(let i=1;i<line.length;i++) lengths.push(lengths[i-1]+dist(line[i],line[i-1]));
    return {line,lengths,length:lengths[lengths.length-1]};
  }
  function along(path,s) {
    const {line,lengths}=path;
    let lo=0, hi=line.length-1;
    while(hi-lo>1) { const mid=lo+hi>>1; if(lengths[mid]<=s) lo=mid; else hi=mid; }
    const a=line[lo], b=line[hi] ?? a, span=lengths[hi]-lengths[lo] || 1, t=clamp((s-lengths[lo])/span,0,1);
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  }
  const heading=(path,s)=>{
    const a=along(path,Math.max(0,s-.9)), b=along(path,Math.min(path.length,s+.9));
    return Math.atan2(b.y-a.y,b.x-a.x);
  };
  const turnToward=(from,to,step)=>{
    const d=Math.atan2(Math.sin(to-from),Math.cos(to-from));
    return Math.abs(d)<=step?to:from+Math.sign(d)*step;
  };

  const speedOf=v=>Math.abs((v.drivable?v.speed:v.roadSpeed ?? v.speed) ?? 0);
  const standing=v=>Boolean(v.wrecked || speedOf(v)<.2);
  const solid=unit=>[...road,...units].filter(o=>o!==unit);
  // The tiles under (and just round) whatever is standing still.
  function occupied(area,unit,extra=null) {
    const tiles=new Set();
    for(const v of solid(unit)) {
      if(!standing(v) && v!==extra) continue;
      const c=Math.cos(v.angle), n=Math.sin(v.angle), a=v.length/2+.5, b=v.width/2+.5;
      for(let u=-a;u<=a+.01;u+=a/3) for(let w=-b;w<=b+.01;w+=b/2)
        tiles.add((Math.floor(v.y+n*u+c*w)-area.north)*area.width+Math.floor(v.x+c*u-n*w)-area.west);
    }
    return tiles;
  }
  // A parking place within reach of `target`, clear of the other crews.
  function approach(area,unit,target,reach,near,avoid) {
    const taken=units.filter(u=>u!==unit && u.goal && u.state!=="return").map(u=>u.goal);
    const parked=solid(unit).filter(standing);
    return search(area,unit,(x,y)=>{
      const p={x:x+.5,y:y+.5}, d=dist(p,target);
      return d<=reach && d>=near && !tight(area,x,y) && taken.every(q=>dist(p,q)>3.6) &&
        parked.every(v=>Traffic.bodyDistanceSquared(v,p)>1.7*1.7);
    },(x,y)=>Math.max(0,Math.hypot(x-target.x,y-target.y)-reach),120000,avoid);
  }
  function setOff(area,unit,found,state) {
    unit.path=drivable(area,unit,found,state==="return"?unit.bay:null);
    unit.goal=state==="return"?null:found[found.length-1];
    unit.s=0; unit.shift=0; unit.stuck=0; unit.far=0; unit.state=state;
  }
  function send(area,unit,incident,fire,blocker=null) {
    const target=fire ?? incident, kind=unit.vehicle;
    const reach=fire?Math.max(CANNON-1,fire.reach):incident.reach;
    // An engine leaves room for its jet; police and ambulance stand well
    // back from the flames.
    const near=kind==="fire"?3.8:Math.max(5.2,reach-1);
    const avoid=occupied(area,unit,blocker);
    const found=approach(area,unit,target,kind==="fire"?reach:Math.max(reach+3,near+3.5),near,avoid) ??
      approach(area,unit,target,reach+12,3,avoid);
    if(!found) return false;
    if(unit.incident) unit.incident.units.delete(unit);
    const wait=blocker?0:unit.state==="parked"?1.1+.7*units.filter(u=>u.station===unit.station && u.state==="alarm").length:.3;
    unit.incident=incident; unit.fire=fire; unit.lights=true; unit.wait=wait;
    setOff(area,unit,found,blocker?"drive":"alarm");
    incident.units.add(unit);
    return true;
  }
  const homeRoute=(area,unit,avoid)=>search(area,unit,(x,y)=>x===Math.floor(unit.bay.x) && y===Math.floor(unit.bay.y),
    (x,y)=>Math.hypot(x-unit.bay.x,y-unit.bay.y),170000,avoid);
  function park(unit) {
    Object.assign(unit,{state:"parked",path:null,roadSpeed:0,shift:0,stuck:0,angle:unit.bay.angle,x:unit.bay.x,y:unit.bay.y,aim:unit.bay.angle});
  }
  function recall(area,unit,blocker=null) {
    const found=homeRoute(area,unit,occupied(area,unit,blocker));
    if(unit.incident) unit.incident.units.delete(unit);
    unit.incident=null; unit.fire=null; unit.goal=null; unit.lights=false;
    if(!found) { park(unit); return; }
    unit.wait=blocker?0:.4;
    setOff(area,unit,found,"return");
  }

  // --------------------------------------------------------------- incidents
  const wanting=(incident,kind)=>incident.wants[kind]-[...incident.units].filter(u=>u.vehicle===kind).length;

  // Roads, paving, rock and water do not burn. Rubble of whatever came down
  // does, and so does grass.
  function fuel(area,incident,x,y) {
    const code=area.tile(Math.floor(x),Math.floor(y));
    if(code==="~" || code==="r") return false;
    return code==="g" || Boolean(incident.fuel?.(x,y));
  }
  // An uneven bed of flame: a hot core and smaller tongues strung along one
  // side of it, never a neat circle.
  function shape(heat,axis,seed,kind) {
    const rnd=k=>noise(seed,k,31);
    const along_=axis ?? rnd(1)*Math.PI, c=Math.cos(along_), n=Math.sin(along_);
    const long=.35+heat*.55*(.7+rnd(2)*.8), short=long*(kind==="fuel"?.35:.45+rnd(3)*.3);
    const tongues=[{x:(rnd(4)-.5)*long*.5,y:(rnd(5)-.5)*short,s:kind==="grass"?.8:1.35,p:rnd(6)}];
    const count=Math.round(2+heat*4+rnd(7)*2);
    for(let i=0;i<count;i++) {
      const a=(noise(seed,i,33)-.5)*2*long*(1+noise(seed,i,35)*.4), b=(noise(seed,i,34)-.5)*2*short;
      tongues.push({x:c*a-n*b,y:n*a+c*b,s:(.35+noise(seed,i,36)*.75)*(kind==="grass"?.55:1),p:noise(seed,i,37)});
    }
    return tongues;
  }
  function ignite(area,incident,{x,y,z=.55,delay=0,heat=1,reach=0,axis=null,kind="rubble",generation=0}) {
    if(fires.length>=maxFires || area.tile(Math.floor(x),Math.floor(y))==="~") return null;
    const old=incident.fires.find(f=>Math.hypot(f.x-x,f.y-y)<1.2);
    if(old) { old.max=Math.max(old.max,heat); old.heat=Math.max(old.heat,heat*.7); return old; }
    const seed=nextId++*37%1000;
    const fire={area,x,y,z,delay,heat:heat*.35,max:heat,age:0,reach,incident,seed,smoke:0,kind,generation,
      tongues:shape(heat,axis,seed,kind),creep:5+noise(seed,1,41)*7};
    fires.push(fire); incident.fires.push(fire);
    return fire;
  }
  // Fire creeps downwind into whatever will burn, a couple of times at most.
  function spread(area,fire) {
    fire.creep=fire.age+7+noise(fire.seed,fire.age|0,42)*9;
    const reachable=fire.kind==="grass"?3:2, incident=fire.incident;
    // Only so much more catches: a share of what was alight to begin with.
    const budget=fire.kind==="grass"?5:Math.max(2,Math.round((incident.fires.length-incident.crept)*.45));
    if(fire.generation>=reachable || fire.heat<.55 || fire.kind==="roof" || incident.crept>=budget) return;
    const wind=Math.atan2(WIND.y,WIND.x);
    for(let i=0;i<7;i++) {
      const a=wind+(noise(fire.seed+i,fire.age|0,43)-.5)*(1.6+i*.5), d=1.3+noise(fire.seed+i,fire.age|0,44)*1.5;
      const x=fire.x+Math.cos(a)*d, y=fire.y+Math.sin(a)*d;
      if(!fuel(area,fire.incident,x,y) || fires.some(f=>Math.hypot(f.x-x,f.y-y)<1.25)) continue;
      if(ignite(area,incident,{x,y,z:fire.z,kind:fire.kind==="fuel"?"rubble":fire.kind,reach:fire.reach,
        heat:fire.max*(.5+noise(fire.seed+i,fire.age|0,45)*.35),generation:fire.generation+1})) incident.crept++;
      return;
    }
  }
  // Something happened at x,y. `level` 1..3; `fire` forces or forbids a fire;
  // `spots` places the fires of a great collapse; `wide` is its radius;
  // `kind`, `axis` say what is burning; `fuel(x,y)` where it can creep.
  function report(area,{x,y,level=1,fire=null,spots=null,wide=0,engines=0,z,kind="rubble",axis=null,fuel:burnable=null,rand=Math.random}) {
    if(area!==Split) return null;
    let incident=incidents.find(i=>Math.hypot(i.x-x,i.y-y)<Math.max(9,i.wide+3,wide+3));
    const fresh=!incident;
    if(fresh) {
      incident={id:nextId++,area,x,y,level:0,wide:0,reach:4,wants:{police:0,fire:0,ambulance:0},fires:[],units:new Set(),age:0,calm:0,retry:0,fuel:null,crept:0};
      incidents.push(incident);
    }
    // Something new at a scene that had gone quiet brings them back.
    incident.calm=0; incident.over=false;
    if(burnable) { const before=incident.fuel; incident.fuel=before?(a,b)=>before(a,b) || burnable(a,b):burnable; }
    if(wide>incident.wide) { incident.x=x; incident.y=y; incident.wide=wide; incident.reach=Math.max(4,wide+2.5); }
    const upgraded=level>incident.level;
    incident.level=Math.max(incident.level,level);
    const wants=incident.wants, want=(who,n)=>{ wants[who]=Math.max(wants[who],n); };
    want("police",level>=3?3:1);
    // A charge or a crash on dry grass may set it alight.
    const grass=fire===null && level===1 && area.tile(Math.floor(x),Math.floor(y))==="g" && rand()<.6;
    const burns=grass || (fire ?? (level>=3 || (upgraded && rand()<(level===2?.6:.12))));
    if(spots?.length) {
      for(const spot of spots) ignite(area,incident,{heat:1.4,reach:CANNON,...spot});
      want("fire",engines || Math.min(6,Math.max(2,spots.length)));
      want("ambulance",2);
    } else if(burns && ignite(area,incident,{x,y,z:grass?.08:z,axis,kind:grass?"grass":kind,heat:grass?.7:level>=2?1.15:.7})) {
      want("fire",level>=3?3:1);
    }
    if(level>=3) want("ambulance",1);
    else if(level===2 && upgraded && rand()<.35) want("ambulance",1);
    return incident;
  }

  // ------------------------------------------------------------------- step
  // Where the unit would be `s` along its route, `shift` off it (right is +).
  function posed(unit,s,shift) {
    const a=along(unit.path,s), h=heading(unit.path,s);
    return {x:a.x-Math.sin(h)*shift,y:a.y+Math.cos(h)*shift,angle:h,length:unit.length*.94,width:unit.width*.92};
  }
  function onOpen(area,body) {
    const c=Math.cos(body.angle), n=Math.sin(body.angle);
    for(const u of [-.5,.5]) for(const v of [-.5,.5])
      if(!open_(area,Math.floor(body.x+c*u*body.length-n*v*body.width),Math.floor(body.y+n*u*body.length+c*v*body.width))) return false;
    return true;
  }
  // Returns true once there.
  function drive(unit,dt,area,player) {
    const {path}=unit;
    if(unit.wait>0) { unit.wait-=dt; return false; }
    const left=path.length-unit.s;
    const bend=Math.abs(Math.atan2(Math.sin(heading(path,unit.s+2.4)-unit.angle),Math.cos(heading(path,unit.s+2.4)-unit.angle)));
    let target=Math.min(TOP[unit.vehicle],Math.sqrt(2*6*Math.max(0,left))+.6)*clamp(1-bend*.45,.42,1);
    // Nobody is run down on the way.
    if(player) {
      const dx=player.x-unit.x, dy=player.y-unit.y, c=Math.cos(unit.angle), s=Math.sin(unit.angle);
      const ahead=dx*c+dy*s, aside=-dx*s+dy*c;
      if(ahead>0 && ahead<unit.length/2+1.8 && Math.abs(aside)<unit.width/2+.35) target=0;
    }
    const near=solid(unit).filter(o=>Math.hypot(o.x-unit.x,o.y-unit.y)<12);
    const here={x:unit.x,y:unit.y,angle:unit.angle,length:unit.length*.94,width:unit.width*.92};
    // Hold the route if it is clear, or find the line past what is in the way.
    const room=shift=>{
      for(const a of [.4,1.1,2,3.1,4.4,5.8]) {
        const s=unit.s+a;
        if(s>path.length) break;
        const side=unit.shift+clamp(shift-unit.shift,-a*.8,a*.8), body=posed(unit,s,side);
        if(Math.abs(side)>.05 && !onOpen(area,body)) return a;
        if(near.some(o=>Traffic.overlap(body,o))) return a;
      }
      return Infinity;
    };
    let want=0, free=-1;
    for(const shift of [0,unit.shift,-.8,-1.5,.8,-2.2,1.5]) {
      const clear=room(shift);
      if(clear>free) { free=clear; want=shift; }
      if(clear===Infinity) break;
    }
    if(free<Infinity) target=Math.min(target,Math.sqrt(2*8*Math.max(0,free-1.1)));
    unit.roadSpeed+=clamp(target-unit.roadSpeed,-18*dt,6*dt);
    const travel=Math.max(0,unit.roadSpeed)*dt, s=Math.min(path.length,unit.s+travel);
    const slide=Math.max(travel*.8,free<2?dt*.9:0), shift=unit.shift+clamp(want-unit.shift,-slide,slide);
    const next=posed(unit,s,shift);
    next.angle=s<path.length-.2?turnToward(unit.angle,next.angle+clamp(Math.atan2(shift-unit.shift,travel || 1),-.4,.4),5*dt):unit.angle;
    // Never into another body; if two already touch, only apart.
    const bumps=body=>near.some(o=>Traffic.overlap(body,o) && !(Traffic.overlap(here,o) && dist(body,o)>dist(unit,o)+1e-4));
    if(!bumps(next)) Object.assign(unit,{x:next.x,y:next.y,angle:next.angle,s,shift});
    else unit.roadSpeed=0;
    // Only new ground counts: backing off and creeping up again is still stuck.
    if(unit.s>unit.far+.02) { unit.far=unit.s; unit.stuck=0; }
    else unit.stuck+=dt;
    // Boxed in behind something: back off to get the room to steer.
    if(unit.stuck>.7 && free<1.6 && unit.s>.6) {
      const back=posed(unit,unit.s-1.4*dt,unit.shift);
      back.angle=unit.angle;
      if(!bumps(back) && onOpen(area,back)) Object.assign(unit,{x:back.x,y:back.y,s:unit.s-1.4*dt});
    }
    return unit.s>=path.length-.05;
  }
  // Held up: look for another way, make do with where we are, or, when the
  // hero cannot see it, get on past.
  function unstick(unit,area,eye) {
    const incident=unit.incident, scene=unit.fire ?? incident;
    const unseen=!eye || Math.hypot(unit.x-eye.x,unit.y-eye.y)>28;
    if(unit.stuck>14 && unseen) {
      if(unit.state==="return") { park(unit); return; }
      const others=solid(unit);
      for(let s=unit.s+4;s<unit.path.length;s+=1) {
        const body=posed(unit,s,0);
        if(others.some(o=>Traffic.overlap(body,o))) continue;
        Object.assign(unit,{x:body.x,y:body.y,angle:body.angle,s,shift:0,stuck:0});
        return;
      }
    }
    if(unit.stuck>4 && unit.state!=="return" && scene && dist(unit,scene)<=Math.max(CANNON,incident.reach)+5) {
      unit.path=null; arrive(unit); return;
    }
    if(unit.stuck>1.4 && clock>=unit.replan) {
      unit.replan=clock+2.5+unit.id%4*.4;
      const blocker=solid(unit).sort((a,b)=>dist(a,unit)-dist(b,unit))[0] ?? null;
      const stuck=unit.stuck;
      if(unit.state==="return") recall(area,unit,blocker);
      else send(area,unit,incident,unit.fire,blocker);
      unit.stuck=stuck;
    }
  }
  function arrive(unit) {
    unit.state="scene"; unit.roadSpeed=0; unit.timer=0; unit.stuck=0;
    const scene=unit.fire ?? unit.incident;
    unit.aim=Math.atan2(scene.y-unit.y,scene.x-unit.x);
  }

  function stepUnit(unit,dt,area,player,eye) {
    const incident=unit.incident;
    if(unit.state==="alarm" || unit.state==="drive") {
      // Called off on the way.
      if(incident.over) { recall(area,unit); return; }
      const there=drive(unit,dt,area,player);
      if(unit.wait<=0) unit.state="drive";
      if(there) arrive(unit);
      else if(unit.state==="drive") unstick(unit,area,eye);
    } else if(unit.state==="scene") {
      unit.timer+=dt;
      if(unit.vehicle==="fire") {
        if(!unit.fire || unit.fire.heat<=0 || !incident.fires.includes(unit.fire)) {
          // The next fire within range; failing that, drive to one nobody has.
          const alive=incident.fires.filter(f=>f.heat>0);
          const near=alive.filter(f=>dist(f,unit)<=Math.max(CANNON,f.reach)+1).sort((a,b)=>dist(a,unit)-dist(b,unit))[0];
          const lonely=alive.find(f=>!units.some(u=>u!==unit && u.fire===f));
          unit.fire=near ?? null;
          if(!near && lonely) { send(area,unit,incident,lonely); return; }
        }
        if(unit.fire) unit.aim=turnToward(unit.aim,Math.atan2(unit.fire.y-unit.y,unit.fire.x-unit.x),2.4*dt);
      }
      if(incident.over && unit.timer>4) { unit.state="packing"; unit.timer=0; }
    } else if(unit.state==="packing") {
      unit.timer+=dt;
      if(unit.timer>1.3) recall(area,unit);
    } else if(unit.state==="return") {
      if(drive(unit,dt,area,player)) park(unit);
      else unstick(unit,area,eye);
    }
  }

  const spraying=u=>u.state==="scene" && u.vehicle==="fire" && u.fire && u.fire.heat>0 && u.fire.delay<=0 && u.timer>.9;

  // Smoke leans downwind: black and heavy off fuel, thin and pale off grass,
  // white where the water lands.
  function smoke(area,x,y,z,heat,steam,kind="rubble") {
    if(Demolition.clouds.length>110) return;
    const grass=kind==="grass", pale=steam || grass;
    const size=kind==="fuel"?1.15:grass?.65:1;
    Demolition.clouds.push({kind:pale?undefined:"smoke",area,x:x+(Math.random()-.5)*.7,y:y+(Math.random()-.5)*.7,z,
      vx:WIND.x*(.28+Math.random()*.2),vy:WIND.y*(.28+Math.random()*.2),r0:.18,r1:(.45+heat*.5)*size,rise:(1.4+heat*1.5)*(grass?.6:1),
      age:0,delay:0,life:steam?1.5:grass?2:2.6+heat*.9,seed:Math.floor(Math.random()*65536),
      tint:steam?[214,222,226]:[168,162,150],thin:heat<.6 || grass});
  }

  // Returns the damage to the hero from standing in a fire this step.
  // `vehicles` is everything else on the road; `eye` is where the hero is, on
  // foot or not.
  function step(dt,area,player,calm=false,{vehicles=[],eye=player}={}) {
    if(area!==Split) return 0;
    road=vehicles;
    clock+=dt;
    for(const incident of incidents) incident.age+=dt;
    // One route search a frame keeps a big call-out from stalling the game.
    dispatch: for(const incident of incidents) {
      incident.retry-=dt;
      if(incident.over || incident.retry>0) continue;
      for(const kind of ["fire","police","ambulance"]) {
        if(wanting(incident,kind)<=0) continue;
        const target=kind==="fire"?incident.fires.find(f=>!units.some(u=>u.fire===f)) ?? incident.fires[0] ?? null:null;
        if(kind==="fire" && !target) continue;
        const free=units.filter(u=>u.vehicle===kind && (u.state==="parked" || u.state==="return"))
          .sort((a,b)=>dist(a,incident)-dist(b,incident))[0];
        if(!free) continue;
        if(!send(area,free,incident,target)) incident.retry=4;
        break dispatch;
      }
    }
    for(const unit of units) stepUnit(unit,dt,area,player,eye);
    for(let i=fires.length-1;i>=0;i--) {
      const fire=fires[i];
      if(fire.delay>0) { fire.delay-=dt; continue; }
      fire.age+=dt;
      const water=units.reduce((n,u)=>n+(u.fire===fire && spraying(u)?1:0),0);
      if(water) fire.heat-=dt*.17*water;
      else {
        // It takes hold, then slowly burns itself out.
        if(fire.age<4) fire.heat=Math.min(fire.max,fire.heat+dt*fire.max*.22);
        else fire.heat-=dt*(fire.age>45?.02:fire.kind==="fuel" && fire.age>22?.03:fire.kind==="grass" && fire.age>14?.035:.004);
        if(fire.age>fire.creep) spread(area,fire);
      }
      fire.smoke-=dt;
      if(fire.smoke<=0 && fire.heat>0 && !calm) {
        fire.smoke=(fire.kind==="grass"?.8:.5)/(.5+fire.heat);
        smoke(area,fire.x,fire.y,fire.z+.5,fire.heat,water>0 && Math.random()<.55,fire.kind);
      }
      if(fire.heat<=0) {
        if(!calm) for(let n=0;n<3;n++) smoke(area,fire.x,fire.y,fire.z,.7,true);
        // What is left glows and steams for a while.
        embers.push({area,x:fire.x,y:fire.y,z:fire.z,seed:fire.seed,tongues:fire.tongues,age:0,life:16+noise(fire.seed,2,46)*14,puff:1});
        fires.splice(i,1);
        const list=fire.incident.fires;
        list.splice(list.indexOf(fire),1);
        fire.heat=0;
      }
    }
    for(let i=embers.length-1;i>=0;i--) {
      const ember=embers[i];
      ember.age+=dt; ember.puff-=dt;
      if(ember.puff<=0 && ember.age<ember.life*.7 && !calm) { ember.puff=1.4; smoke(area,ember.x,ember.y,ember.z,.25,true); }
      if(ember.age>ember.life) embers.splice(i,1);
    }
    for(let i=incidents.length-1;i>=0;i--) {
      const incident=incidents[i];
      const crews=[...incident.units];
      const arrived=crews.some(u=>u.state==="scene");
      // Quiet once nothing burns and someone has stood watch a while.
      if(!incident.fires.length && arrived) incident.calm+=dt;
      else incident.calm=0;
      if(incident.calm>(incident.level>=3?8:5)) incident.over=true;
      // Nobody could come, or everyone has left: forget it.
      if(!crews.length && !incident.fires.length && (incident.over || incident.age>90)) incidents.splice(i,1);
    }
    burnWait-=dt;
    if(player && burnWait<=0 && fires.some(f=>f.delay<=0 && f.heat>.2 && f.z<1.2 && dist(f,player)<.35+f.heat*.55)) {
      burnWait=.8;
      return 5;
    }
    return 0;
  }

  // ----------------------------------------------------------------- models
  const mat=(color,texture="fine")=>({color,texture,sculpture:true});
  const red=mat([196,52,44]), steel=mat([150,158,164]), brass=mat([198,160,82]), black=mat([40,42,44]);

  function model(actor,now) {
    const mesh=Traffic.model(actor,now);
    if(actor.vehicle==="fire") {
      // The water cannon on the cab roof, turned toward the fire.
      const c=Math.cos(actor.angle), s=Math.sin(actor.angle), u=actor.length*.33;
      const x=actor.x+c*u, y=actor.y+s*u, aim=actor.state==="scene"?actor.aim:actor.angle;
      box(mesh,x,y,1.53,.42,.42,.16,black,1,aim);
      box(mesh,x,y,1.69,.2,.2,.16,red,1,aim);
      box(mesh,x+Math.cos(aim)*.3,y+Math.sin(aim)*.3,1.76,.62,.13,.13,steel,1,aim);
      box(mesh,x+Math.cos(aim)*.62,y+Math.sin(aim)*.62,1.74,.12,.18,.18,brass,1,aim);
    }
    return mesh;
  }

  // ----------------------------------------------------------------- effects
  const rgb=(r,g,b)=>clamp(r|0,0,255)<<16|clamp(g|0,0,255)<<8|clamp(b|0,0,255);
  // A stream thrown from one point to another, with spray along it.
  function stream(fx,from,to,rise,now,drops,seed,wide=.12) {
    const at=t=>[from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,from.z+(to.z-from.z)*t+rise*4*t*(1-t)];
    const length=Math.hypot(to.x-from.x,to.y-from.y) || 1, px=-(to.y-from.y)/length, py=(to.x-from.x)/length;
    // A solid core that thickens as it flies, with foam running along it.
    for(let i=0;i<=drops*2;i++) {
      const t=i/(drops*2), [x,y,z]=at(t), w=wide*(.45+t*1.1);
      const foam=noise(Math.floor(i-(fx.calm?0:now*34)),seed,73);
      const ink=foam>.66?0xf4fcff:foam>.3?0xa9dcf6:0x5aa6de;
      for(const k of [-1,0,1]) fx.sign(x+px*w*k,y+py*w*k,z-Math.abs(k)*.03,k?"o":"@",k?(foam>.5?0x8cc9ee:0x4f98d2):ink);
    }
    // Loose spray breaking off it.
    for(let i=0;i<drops;i++) {
      const t=(i/drops+(fx.calm?0:now*.9))%1, [x,y,z]=at(t);
      const spread=.05+t*t*.42, a=noise(i,seed,71)*6.283+(fx.calm?0:now*3), white=noise(i,seed,72);
      fx.sign(x+Math.cos(a)*spread,y+Math.sin(a)*spread,z+Math.sin(a*1.7)*spread*.7,t<.6?":":".",white>.5?0xe4f6ff:0x8fcbee);
      if(i%2) fx.sign(x-Math.sin(a)*spread*.7,y+Math.cos(a)*spread*.7,z-spread*.5,"'",0xaedaf6);
    }
  }
  function splash(fx,to,now,seed) {
    for(let i=0;i<22;i++) {
      const k=((fx.calm?.5:now*1.8)+noise(i,seed,81))%1, a=noise(i,seed,82)*6.283, r=.15+k*1.0;
      fx.sign(to.x+Math.cos(a)*r,to.y+Math.sin(a)*r,to.z+.5*Math.sin(k*3.14),k<.4?"*":".",k<.4?0xf0faff:0x97cdea);
    }
  }
  // Screen-sideways on the ground, for giving a flame its width.
  const SIDE={x:.707,y:-.707};
  // The scorched ground under a bed, with embers breathing in it.
  function bed(fx,fire,now,glow) {
    for(const [n,t] of fire.tongues.entries()) for(let i=0;i<9;i++) {
      const a=noise(i,fire.seed+n,91)*6.283, r=noise(i,fire.seed+n,92)*(.22+t.s*.36);
      const hot=noise(i,fire.seed+n,93)<glow*(.35+.25*Math.sin((fx.calm?0:now*2.4)+i+n*2));
      fx.sign(fire.x+t.x+Math.cos(a)*r,fire.y+t.y+Math.sin(a)*r,fire.z-.06,hot?"*":i%2?":":".",
        hot?(i%3?0xff7a1e:0xffb347):i%2?0x2a2220:0x4a3a30);
    }
  }
  function flames(fx,fire,now) {
    const heat=fire.heat, frame=fx.calm?0:Math.floor(now*12), grass=fire.kind==="grass";
    const grow=Math.min(1,.35+heat/Math.max(.3,fire.max)*.65);
    bed(fx,fire,now,1);
    // The light it throws round about.
    for(let i=0;i<14+heat*12;i++) {
      const a=noise(i,fire.seed,94)*6.283, r=(.5+heat*.9)*(.6+noise(i,frame>>2,95));
      fx.sign(fire.x+Math.cos(a)*r,fire.y+Math.sin(a)*r,fire.z-.08,".",noise(i,frame>>1,96)>.5?0xe8883a:0xa8481c);
    }
    for(const [n,t] of fire.tongues.entries()) {
      const x=fire.x+t.x*grow, y=fire.y+t.y*grow;
      const beat=fx.calm?.8:.6+.25*Math.sin(now*(5+t.p*6)+t.p*17)+.35*noise(n,frame>>1,fire.seed+3);
      const high=(grass?.2+heat*.55:.3+heat*1.05)*t.s*beat, wide=(.1+heat*.17)*t.s*(fire.kind==="fuel"?1.25:1);
      const rows=Math.max(3,Math.round(high/.13));
      for(let j=0;j<rows;j++) {
        const u=j/(rows-1 || 1), half=wide*Math.pow(1-u,.75)*(.8+.35*Math.sin(u*5+t.p*9-(fx.calm?0:now*9)));
        const sway=(fx.calm?0:Math.sin(now*7+t.p*11+j*.8))*.09*u;
        const bx=x+WIND.x*u*u*high*.32+SIDE.x*sway, by=y+WIND.y*u*u*high*.32+SIDE.y*sway, bz=fire.z+u*high;
        const cols=Math.max(0,Math.round(half/.085));
        for(let k=-cols;k<=cols;k++) {
          const edge=Math.abs(k)/(cols+.6), grain=noise(k+n*7+j*31,frame,fire.seed+11);
          if(grain<edge*edge*.55+u*u*.35) continue;
          const hot=1-u*.9-edge*.5+(grain-.5)*.35-(grass?.1:0);
          fx.sign(bx+SIDE.x*k*.085,by+SIDE.y*k*.085,bz,hot>.72?"@":hot>.52?"#":hot>.32?"%":hot>.12?"*":"'",
            hot>.72?0xfff1b4:hot>.52?0xffc443:hot>.32?0xff8620:hot>.12?0xe2501a:0x93291a);
        }
      }
      // A lick torn off the top.
      if(!fx.calm) {
        const k=(now*(1.2+t.p)+t.p*5)%1;
        if(k<.6) fx.sign(x+WIND.x*k*.5,y+WIND.y*k*.5,fire.z+high*(1.05+k*.7),k<.3?"*":"'",k<.3?0xffa02c:0xc8421a);
      }
    }
    if(!fx.calm) for(let i=0;i<5+heat*8;i++) {
      const k=(now*(.35+noise(i,fire.seed,97)*.45)+noise(i,fire.seed,98))%1, a=noise(i,fire.seed,99)*6.283;
      const r=.25+heat*.3+Math.sin(now*3+i*2)*.12;
      fx.sign(fire.x+Math.cos(a)*r+WIND.x*k*k*2.2,fire.y+Math.sin(a)*r+WIND.y*k*k*2.2,fire.z+.4+k*(1.6+heat*1.4),k<.5?"'":".",rgb(255,210-k*140,80-k*60));
    }
  }
  function glyphs(area,now,fx) {
    for(const ember of embers) if(ember.area===area && fx.onScreen(ember)) bed(fx,ember,now,Math.max(0,1-ember.age/ember.life));
    for(const fire of fires) if(fire.area===area && fire.delay<=0 && fx.onScreen(fire)) flames(fx,fire,now);
    for(const unit of units) {
      if(!fx.onScreen(unit)) continue;
      const c=Math.cos(unit.angle), s=Math.sin(unit.angle);
      if(unit.lights && !fx.calm) {
        // Blue light swept across the street.
        const side=Math.floor(now*7)%2?1:-1;
        for(let i=0;i<20;i++) {
          const a=unit.angle+side*(1.57+(noise(i,unit.id,61)-.5)*1.5), r=.8+noise(i,Math.floor(now*7),62)*1.9;
          fx.sign(unit.x+Math.cos(a)*r,unit.y+Math.sin(a)*r,.07,i%3?".":":",i%2?0x3f8cff:0x9ccdff);
        }
      }
      if(spraying(unit)) {
        const fire=unit.fire, from={x:unit.x+c*unit.length*.33+Math.cos(unit.aim)*.7,y:unit.y+s*unit.length*.33+Math.sin(unit.aim)*.7,z:1.82};
        const to={x:fire.x,y:fire.y,z:fire.z+.25}, reach=dist(from,to);
        stream(fx,from,to,.5+reach*.17,now,Math.round(24+reach*7),unit.id);
        splash(fx,to,now,unit.id);
      }
    }
  }

  return {reset,report,step,glyphs,model,units,incidents,fires,embers,spraying};
})();
Emergency.reset();
