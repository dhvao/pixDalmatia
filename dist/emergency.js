"use strict";

// The fire brigade, the ambulances and the police. game.js reports what goes
// wrong (a crash, a blast, a wreck, a building coming down); this decides who
// is sent, drives them there over the road tiles, keeps the fires burning and
// the water on them, and brings everyone home.
//
//   level 1  a crash or a charge in the open: sometimes a fire and an engine
//   level 2  a wreck or a house: usually a fire engine
//   level 3  a tower, a great block or Poljud: fires for certain, a column of
//            engines and the ambulances
//
// The police answer no call-outs. Now and then a patrol car leaves its
// station, drives a round of the streets and comes home.
//
// Ground vehicles are solid, so they steer round other traffic or
// wait. Fires depend on what was hit: spilled fuel, a roof, a heap of rubble,
// dry grass. They are irregular, lean with the wind and creep into whatever
// will burn, never over a road or the sea.
//
// State, geometry and glyph effects only (no DOM). Smoke is handed to
// Demolition's clouds so it is drawn with the rest of the dust.
const Emergency=(()=>{
  const {box,lathe}=World;
  const noise=World.noise;
  const TOP={police:8.5,ambulance:8,fire:11,excavator:7,truck:8,lorry:7.5};
  const CANNON=7.5, LONG=22, MONITOR=48, maxFires=30;
  const maxWildfires=10;
  const WIND={x:.82,y:-.42};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  const units=[], incidents=[], fires=[], embers=[];
  // Every other vehicle on the map this step.
  let road=[], signals=[];
  let nextId=1, clock=0, burnWait=0, fitted=null, nextPatrol=0, patrols=0;

  let wood=null, nextWildfire=0;
  const woodTree=o=>o.x>=-312 && o.x<-65 && o.y>=-98 && o.y<112 &&
    ["forest","pine","cypress","olive"].includes(o.type);

  const parked=(bay)=>({...bay,...Traffic.healthy(),
    state:"parked",lights:false,speed:0,roadSpeed:0,path:null,s:0,shift:0,stuck:0,replan:0,
    incident:null,fire:null,goal:null,beat:null,timer:0,aim:bay.angle});

  function replace(unit,now,obstacles,player) {
    if(!Traffic.replacementDue(unit,now)) return false;
    const point=Traffic.nearbySpawn(unit,unit.bay,(x,y)=>open_(Split,x,y),obstacles,player);
    if(!point) return false;
    Object.assign(unit,parked(point));
    return true;
  }

  function reset() {
    nextWildfire=80+Math.random()*70;
    units.length=0; incidents.length=0; fires.length=0; embers.length=0; road=[]; clock=0;
    burnWait=0; fitted=null; nextPatrol=PATROL.first; patrols=0;
    for(const station of Stations.stations) for(const [vehicle,x,y,angle] of station.bays) {
      const size={police:{length:2.24,width:1},ambulance:{length:3.25,width:1.18},fire:{length:3.82,width:1.24}}[vehicle];
      const bay={x,y,angle};
      units.push({unit:true,id:units.length,vehicle,...size,station:station.id,bay,...parked(bay)});
    }
  }

  // ------------------------------------------------------------- the way there
  // What a tile costs to cross. The road is far the cheapest, so pavements,
  // yards and verges are used only where there is no road to be had.
  const cost={r:1,v:5,p:8,q:8,s:10,k:10,a:11,b:11,e:11,o:11,g:12,x:12,j:20,u:2.5,i:3,f:14};
  // A petrol station's forecourt is nobody's short cut.
  const COURT=40;
  function forecourt(area,x,y) {
    const lots=fitted.lots ??= (area.sites ?? []).filter(s=>s.bounds && /Petrol station/.test(s.title ?? "")).map(s=>s.bounds);
    return lots.some(([w,n,e,s])=>x>=w && x<e && y>=n && y<s) && area.tile(x,y)!=="r";
  }
  // Vehicles keep to the right: a road tile with more carriageway to the right
  // of it than to the left, heading `k`, is on the wrong side. Junctions and
  // open tarmac, where there are no sides to speak of, do not count.
  function wrongSide(area,x,y,k) {
    const table=fitted.sides ??= new Uint8Array(area.width*area.height*8);
    const i=((y-area.north)*area.width+x-area.west)*8+k;
    if(!table[i]) {
      const [sx,sy]=STEPS[k];
      const run=dir=>{ let n=0; while(n<9 && area.tile(x-sy*dir*(n+1),y+sx*dir*(n+1))==="r") n++; return n; };
      const right=run(1), left=run(-1);
      table[i]=right+left<=8 && right>left?2:1;
    }
    return table[i]===2;
  }
  // An engine may also cross the airfield, which is closed to people on foot.
  const open_=(area,x,y)=>Traffic.groundOpen(area,x,y) || "iuf".includes(area.tile(x,y) || "-");
  // Route searches read the ground through a table that is remembered until
  // the map changes: demolition counts its changes, and a new call-out or a
  // restart starts afresh. `ground` brings it up to date before a search.
  function ground(area) {
    const version=Demolition.stateOf(area).version;
    if(!fitted || fitted.area!==area || fitted.version!==version)
      fitted={area,version,open:new Uint8Array(area.width*area.height),kinds:{}};
  }
  function known(area,x,y) {
    if(!fitted || fitted.area!==area) ground(area);
    const cx=x-area.west, cy=y-area.north;
    if(cx<0 || cy<0 || cx>=area.width || cy>=area.height) return false;
    const i=cy*area.width+cx;
    if(!fitted.open[i]) fitted.open[i]=open_(area,x,y)?1:2;
    return fitted.open[i]===1;
  }
  // Which stretch of connected open ground a tile is on (0 for none), so a
  // fire on an island or in a sealed yard is not searched for at length.
  function zone(area,x,y) {
    if(!known(area,x,y)) return 0;
    const W=area.width, H=area.height;
    if(!fitted.zones) {
      const zones=fitted.zones=new Int32Array(W*H), queue=new Int32Array(W*H);
      let label=0;
      for(let i=0;i<W*H;i++) {
        if(zones[i] || !known(area,i%W+area.west,(i/W|0)+area.north)) continue;
        zones[i]=++label;
        let head=0, tail=0; queue[tail++]=i;
        while(head<tail) {
          const at=queue[head++], cx=at%W, cy=at/W|0;
          for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
            const nx=cx+dx, ny=cy+dy, next=ny*W+nx;
            if(nx<0 || ny<0 || nx>=W || ny>=H || zones[next] || !known(area,nx+area.west,ny+area.north)) continue;
            zones[next]=label; queue[tail++]=next;
          }
        }
      }
    }
    return fitted.zones[(y-area.north)*W+x-area.west];
  }
  // Walls and water on any side: an engine would scrape past there.
  function tight(area,x,y) {
    if(!known(area,x,y)) return true;
    const i=(y-area.north)*area.width+x-area.west, table=fitted.tight ??= new Uint8Array(area.width*area.height);
    if(!table[i]) {
      table[i]=1;
      for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++) if(!known(area,x+k,y+j)) table[i]=2;
    }
    return table[i]===2;
  }
  // Does the body, padded to the size it is drawn, fit on tile x,y facing one
  // of four ways (a rectangle is the same turned half round)?
  const PAD={length:.12,width:.3};
  function fits(area,unit,x,y,o) {
    const table=fitted.kinds[unit.vehicle] ??= new Uint8Array(area.width*area.height*4);
    const i=((y-area.north)*area.width+x-area.west)*4+o;
    if(table[i]) return table[i]===1;
    // Traffic.blockedBody's test, written out for a square tile: the body
    // touches a closed tile only if they overlap along all four edges.
    const c=Math.cos(o*Math.PI/4), s=Math.sin(o*Math.PI/4), ac=Math.abs(c), as=Math.abs(s);
    const half=(unit.length+PAD.length)/2, side=(unit.width+PAD.width)/2;
    const ex=ac*half+as*side, ey=as*half+ac*side, tile=(ac+as)/2;
    table[i]=1;
    for(let ty=Math.floor(y+.5-ey);ty<=Math.floor(y+.5+ey) && table[i]===1;ty++)
      for(let tx=Math.floor(x+.5-ex);tx<=Math.floor(x+.5+ex);tx++) {
        const dx=tx-x, dy=ty-y;
        if(known(area,tx,ty) || Math.abs(dx)>=ex+.5-1e-7 || Math.abs(dy)>=ey+.5-1e-7 ||
          Math.abs(dx*c+dy*s)>=half+tile-1e-7 || Math.abs(dy*c-dx*s)>=side+tile-1e-7) continue;
        table[i]=2; break;
      }
    return table[i]===1;
  }
  // The eight headings, as tile steps.
  const STEPS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const BACK=4;
  // A* over tile and heading from `from` to the first tile `done` accepts.
  // A vehicle moves a tile at a time forward or, dearer, in reverse, and
  // turns an eighth at most per tile, so wherever it is sent its whole body
  // fits on the way and it can back out of a lane it cannot turn in. The
  // guess is weighted a little: a route that is nearly the shortest is found
  // far sooner. The buffers are kept between searches.
  let scratch=null;
  function buffers(size) {
    if(!scratch || scratch.best.length!==size) scratch={best:new Float32Array(size),parent:new Int32Array(size),
      seen:new Uint8Array(size),ids:new Int32Array(1<<16),keys:new Float32Array(1<<16)};
    scratch.best.fill(Infinity); scratch.parent.fill(-1); scratch.seen.fill(0);
    return scratch;
  }
  // A route across town can take a fifth of a second to find, so units take
  // turns: after one search in a frame, the others wait for the next.
  let searched=0;
  function search(area,from,done,guess,limit=120000,avoid=null) {
    searched++;
    const W=area.width, H=area.height, west=area.west, north=area.north;
    const store=buffers(W*H*8), {best,parent,seen}=store;
    ground(area);
    let size=0, {ids,keys}=store;
    const push=(id,f)=>{
      if(size===ids.length) {
        const more=new Int32Array(size*2), heavier=new Float32Array(size*2);
        more.set(ids); heavier.set(keys); store.ids=ids=more; store.keys=keys=heavier;
      }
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
    // What will not move out of the way (a parked or working crew, a wreck,
    // an empty car) is as solid as a wall; whatever only stands for now is
    // dear (`avoid`).
    const still=solid(from).filter(v=>v.wrecked || ["parked","scene","packing"].includes(v.state) || (v.drivable && !v.occupied));
    const reach=Math.ceil(Math.hypot(from.length,from.width)/2+2.5), close=new Set();
    for(const v of still) for(let j=-reach;j<=reach;j++) for(let i=-reach;i<=reach;i++)
      close.add((Math.floor(v.y)+j-north)*W+Math.floor(v.x)+i-west);
    const clear=(x,y,o)=>!close.has((y-north)*W+x-west) ||
      !still.some(v=>Traffic.overlap({x:x+.5,y:y+.5,angle:o*Math.PI/4,length:from.length,width:from.width},v));
    // As `drive` will do it: swing round on the spot to face along the first
    // stretch, then roll down it to the next tile's middle.
    const free=(x,y,angle)=>{
      const body={x,y,angle,length:from.length,width:from.width};
      return onOpen(area,body) && !still.some(v=>Traffic.overlap(body,v));
    };
    const setsOff=(tx,ty,back)=>{
      const a=Math.atan2(ty-from.y,tx-from.x)+(back?Math.PI:0), d=Math.atan2(Math.sin(a-from.angle),Math.cos(a-from.angle));
      for(let k=1;k<=4;k++) if(!free(from.x,from.y,from.angle+d*k/4)) return false;
      return free((from.x+tx)/2,(from.y+ty)/2,a) && free(tx,ty,a);
    };
    const turn=((Math.round(from.angle/(Math.PI/4))%8)+8)%8;
    const start=((Math.floor(from.y)-north)*W+Math.floor(from.x)-west)*8+turn;
    best[start]=0; push(start,0);
    // Or, without turning at all, roll a few tiles straight ahead or back
    // first: the way out of a bay that does not sit square on the grid.
    const rolls=new Map();
    for(const back of [false,true]) for(let d=1;d<=3;d++) {
      const c=Math.cos(from.angle)*(back?-d:d), s=Math.sin(from.angle)*(back?-d:d);
      let ok=true;
      for(let k=1;k<=4 && ok;k++) ok=free(from.x+c*k/4,from.y+s*k/4,from.angle);
      if(!ok) break;
      const at={x:from.x+c,y:from.y+s}, next=((Math.floor(at.y)-north)*W+Math.floor(at.x)-west)*8+turn;
      const g=d*(cost[area.tile(Math.floor(at.x),Math.floor(at.y))] ?? 11)*(back?BACK:1);
      if(next===start || g>=best[next]) continue;
      best[next]=g; parent[next]=start; rolls.set(next,{...at,back});
      push(next,g+guess(at.x,at.y)*1.35);
    }
    let count=0;
    while(size && count<limit) {
      const id=pop();
      if(seen[id]) continue;
      seen[id]=1; count++;
      const tile=id>>3, h=id&7, cx=tile%W, cy=tile/W|0, x=cx+west, y=cy+north;
      if(done(x,y,h)) {
        // Each point says whether the step onto it was made in reverse.
        const path=[];
        for(let at=id;at>=0;at=parent[at]) {
          const before=parent[at], [dx,dy]=STEPS[at&7], t=at>>3, p={x:t%W+west+.5,y:(t/W|0)+north+.5,back:false};
          if(before>=0) p.back=(t%W)-(before>>3)%W===-dx && (t/W|0)-((before>>3)/W|0)===-dy;
          // A straight roll ends where it ends, not mid-tile.
          if(before===start && rolls.has(at)) Object.assign(p,rolls.get(at));
          path.push(p);
        }
        return path.reverse();
      }
      // The first step starts from where the vehicle really stands and the
      // way it really faces, off the tile grid: it may take any heading it
      // can swing round to there.
      const first=id===start;
      for(let t=first?-4:-1;t<=(first?3:1);t++) {
        const k=(h+t+8)%8, o=k&3, sx=STEPS[k][0], sy=STEPS[k][1];
        if(t && !first && (!fits(area,from,x,y,o) || !clear(x,y,o))) continue;
        for(let gear=0;gear<2;gear++) {
          const back=gear===1, dx=back?-sx:sx, dy=back?-sy:sy, nx=cx+dx, ny=cy+dy;
          if(nx<0 || ny<0 || nx>=W || ny>=H) continue;
          const next=(ny*W+nx)*8+k;
          if(seen[next] || !known(area,nx+west,ny+north)) continue;
          if(dx && dy && (!known(area,x+dx,y) || !known(area,x,y+dy))) continue;
          if(first?!setsOff(nx+west+.5,ny+north+.5,back):!fits(area,from,nx+west,ny+north,o) || !clear(nx+west,ny+north,o)) continue;
          const code=area.tile(nx+west,ny+north);
          const g=best[id]+(dx && dy?Math.SQRT2:1)*(cost[code] ?? 11)*(back?BACK:1)+(t?.6:0)+
            (tight(area,nx+west,ny+north)?3.5:0)+(avoid?.has(ny*W+nx)?14:0)+
            (code!=="r"?(forecourt(area,nx+west,ny+north)?COURT:0):!back && wrongSide(area,nx+west,ny+north,k)?1.6:0);
          if(g>=best[next]) continue;
          best[next]=g; parent[next]=id; if(first) rolls.delete(next);
          push(next,g+guess(nx+west+.5,ny+north+.5)*1.35);
        }
      }
    }
    return null;
  }
  // Cut a route where it changes between forward and reverse: one leg each.
  function legs(area,from,tiles,end) {
    const out=[];
    let leg=[{x:from.x,y:from.y}], back=tiles[1]?.back ?? false;
    for(let i=1;i<tiles.length;i++) {
      if(tiles[i].back!==back) {
        if(leg.length>1) { out.push(drivable(area,from,leg,back,out.length?1:2)); leg=[leg[leg.length-1]]; }
        back=tiles[i].back;
      }
      leg.push(tiles[i]);
    }
    if(end) leg.push({x:end.x,y:end.y});
    out.push(drivable(area,from,leg,back,out.length?1:2));
    return out;
  }
  // Round off the tile staircase and keep to the right on a wide road.
  function drivable(area,from,points,back=false,hold=1) {
    let line=points.map(p=>({x:p.x,y:p.y}));
    const fits=(p,a,b)=>onOpen(area,{...p,length:from.length+PAD.length,width:from.width+PAD.width,
      angle:Math.atan2(b.y-a.y,b.x-a.x)});
    const relax=times=>{
      for(let n=0;n<times;n++) for(let i=hold;i<line.length-1;i++) {
        const p={x:(line[i-1].x+2*line[i].x+line[i+1].x)/4,y:(line[i-1].y+2*line[i].y+line[i+1].y)/4};
        if(fits(p,line[i-1],line[i+1])) line[i]=p;
      }
    };
    relax(6);
    const road=(x,y)=>area.tile(Math.floor(x),Math.floor(y))==="r";
    line=line.map((p,i)=>{
      if(back || i<3 || i>line.length-4) return p;
      const a=line[i-2], b=line[i+2], l=Math.hypot(b.x-a.x,b.y-a.y) || 1;
      const rx=-(b.y-a.y)/l, ry=(b.x-a.x)/l;
      const side={x:p.x+rx*.8,y:p.y+ry*.8};
      return road(p.x+rx*1.5,p.y+ry*1.5) && fits(side,a,b)?side:p;
    });
    relax(4);
    const lengths=[0];
    for(let i=1;i<line.length;i++) lengths.push(lengths[i-1]+dist(line[i],line[i-1]));
    return {line,lengths,length:lengths[lengths.length-1],back};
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
  // Would the unit, `body`, sit in another if it were put there?
  const crowded=(unit,body)=>solid(unit).some(o=>Traffic.overlap(body,o));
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
  function approach(area,unit,target,reach,near,avoid,limit=120000,mainland=false,onRoad=false) {
    const taken=[...units.filter(u=>u!==unit && u.goal && u.state!=="return").map(u=>u.goal),...(unit.keep ?? [])];
    const parked=solid(unit).filter(standing);
    // On the carriageway from end to end, pointing the way it will stop.
    const paved=(x,y,h)=>{
      const c=Math.cos(h*Math.PI/4), s=Math.sin(h*Math.PI/4), a=unit.length/2-.2, b=unit.width/2-.15;
      for(const u of [-a,0,a]) for(const w of [-b,b])
        if(area.tile(Math.floor(x+.5+c*u-s*w),Math.floor(y+.5+s*u+c*w))!=="r") return false;
      return true;
    };
    const done=(x,y,h)=>{
      const p={x:x+.5,y:y+.5}, d=dist(p,target);
      return d<=reach && d>=near && !tight(area,x,y) && taken.every(q=>dist(p,q)>unit.length+.9) &&
        parked.every(v=>Traffic.bodyDistanceSquared(v,p)>1.7*1.7) &&
        (!onRoad || area.tile(x,y)==="r" && (h===undefined || paved(x,y,h)));
    };
    // Nowhere to stand within reach, or none on the ground the unit is on: do
    // not search the whole town for it.
    ground(area);
    const home=mainland?0:zone(area,Math.floor(unit.x),Math.floor(unit.y));
    let any=false;
    for(let y=Math.floor(target.y-reach);y<=target.y+reach && !any;y++)
      for(let x=Math.floor(target.x-reach);x<=target.x+reach && !any;x++)
        any=known(area,x,y) && (!home || zone(area,x,y)===home) && done(x,y);
    if(!any) return null;
    return search(area,unit,done,(x,y)=>Math.max(0,Math.hypot(x-target.x,y-target.y)-reach),limit,avoid);
  }
  function setOff(area,unit,found,state) {
    unit.legs=legs(area,unit,found,state==="return"?unit.bay:null);
    unit.path=unit.legs.shift();
    unit.goal=state==="alarm" || state==="drive"?found[found.length-1]:null;
    unit.s=0; unit.shift=0; unit.stuck=0; unit.far=0; unit.pick=0; unit.lean=0; unit.state=state;
  }
  function send(area,unit,incident,fire,blocker=null) {
    const target=fire ?? incident, kind=unit.vehicle;
    const reach=fire?Math.max(CANNON-1,fire.reach):incident.reach;
    // An engine leaves room for its jet; an ambulance stands well back from
    // the flames.
    const near=kind==="fire"?3.8:Math.max(5.2,reach-1);
    const avoid=occupied(area,unit,blocker);
    // A crew stops on the road wherever one is within reach of the jet; only
    // failing that does it pull onto open ground.
    const tarmac=incident.wildfire ? null :
      approach(area,unit,target,kind==="fire"?reach+1:Math.max(reach+3,near+3.5),near,avoid,30000,false,true) ??
      approach(area,unit,target,kind==="fire"?reach+16:reach+12,near,avoid,30000,false,true) ??
      (kind==="fire"?approach(area,unit,target,MONITOR-6,near,avoid,60000,false,true):null);
    const found=tarmac ?? (incident.wildfire
      ? approach(area,unit,target,reach,near,avoid,16000,true)
      : approach(area,unit,target,kind==="fire"?reach:Math.max(reach+3,near+3.5),near,avoid,40000) ??
        approach(area,unit,target,reach+12,3,avoid) ??
        // No road anywhere near, as in an old town: the long jet from the closest one.
        (kind==="fire"?approach(area,unit,target,MONITOR-6,3,avoid):null));
    if(!found) return false;
    if(unit.incident) unit.incident.units.delete(unit);
    const wait=blocker?0:unit.state==="parked"?.4+.4*units.filter(u=>u.station===unit.station && u.state==="alarm").length:.3;
    unit.incident=incident; unit.fire=fire; unit.lights=true; unit.wait=wait; unit.ghost=false; unit.idle=0;
    setOff(area,unit,found,blocker?"drive":"alarm");
    incident.units.add(unit);
    return true;
  }
  // Home facing the way the bay does (so as a rule backed in), or failing
  // that any way round.
  function homeRoute(area,unit,avoid) {
    const {bay}=unit, x0=Math.floor(bay.x), y0=Math.floor(bay.y), facing=((Math.round(bay.angle/(Math.PI/4))%8)+8)%8;
    const guess=(x,y)=>Math.hypot(x-bay.x,y-bay.y);
    // No road joins the two: do not comb the whole town to find that out.
    ground(area);
    const here=zone(area,Math.floor(unit.x),Math.floor(unit.y)), there=zone(area,x0,y0);
    if(here && there && here!==there) return null;
    // Failing the neat way in, any way round is tried on a later frame.
    if(!unit.anyway) {
      const neat=search(area,unit,(x,y,h)=>x===x0 && y===y0 && h===facing,guess,170000,avoid);
      unit.anyway=!neat;
      return neat;
    }
    unit.anyway=false;
    return search(area,unit,(x,y)=>x===x0 && y===y0,guess,170000,avoid);
  }
  function park(unit) {
    unit.ghost=false; unit.idle=0; unit.docking=0; unit.anyway=false;
    if(unit.beat) nextPatrol=clock+between(unit.id*7,...PATROL.gap);
    Object.assign(unit,{beat:null,state:"parked",path:null,legs:null,roadSpeed:0,shift:0,stuck:0,angle:unit.bay.angle,x:unit.bay.x,y:unit.bay.y,aim:unit.bay.angle});
  }
  function recall(area,unit,blocker=null) {
    const later=searched>0;
    const found=later?null:homeRoute(area,unit,occupied(area,unit,blocker));
    if(unit.incident) unit.incident.units.delete(unit);
    unit.incident=null; unit.fire=null; unit.goal=null; unit.lights=false;
    if(!found) {
      // No way just now is not asked again straight off.
      Object.assign(unit,{state:"return",path:null,legs:null,wait:later || unit.anyway?.05+unit.id%5*.03:6,roadSpeed:0});
      return;
    }
    unit.wait=blocker?0:.4;
    setOff(area,unit,found,"return");
  }

  // ----------------------------------------------------------------- patrols
  // One police car at a time drives a round of a few road tiles near its
  // station, without lights, then goes home. Cars and stations take turns.
  const PATROL={first:60,gap:[70,160],radius:[20,38],stops:3,speed:5.5};
  const between=(seed,a,b)=>a+noise(seed,patrols,51)*(b-a);
  // The nearest road tile to x,y with room on every side.
  function roadNear(area,x,y,on) {
    ground(area);
    for(let r=0;r<=8;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) {
      const tx=Math.floor(x)+i, ty=Math.floor(y)+j;
      if(Math.max(Math.abs(i),Math.abs(j))===r && area.tile(tx,ty)==="r" && !tight(area,tx,ty) && zone(area,tx,ty)===on) return {x:tx,y:ty};
    }
    return null;
  }
  function patrol(area) {
    const cars=units.filter(u=>u.vehicle==="police" && !u.wrecked);
    if(clock<nextPatrol || !cars.length || cars.some(u=>u.beat)) return;
    const n=patrols++, unit=cars[n%cars.length];
    nextPatrol=clock+20;
    if(unit.state!=="parked") return;
    const turn=noise(n,unit.id,52)*Math.PI*2, stops=[];
    for(let k=0;k<PATROL.stops;k++) {
      const a=turn+k*Math.PI*2/PATROL.stops, r=between(k+9,...PATROL.radius);
      const stop=roadNear(area,unit.bay.x+Math.cos(a)*r,unit.bay.y+Math.sin(a)*r,zone(area,Math.floor(unit.x),Math.floor(unit.y)));
      if(stop && !stops.some(q=>Math.hypot(q.x-stop.x,q.y-stop.y)<6)) stops.push(stop);
    }
    if(!stops.length) return;
    unit.beat={stops,at:0}; unit.lights=false;
    onward(area,unit);
  }
  // On to the next stop of the round, or home after the last.
  function onward(area,unit,blocker=null) {
    const beat=unit.beat;
    for(;beat.at<beat.stops.length;beat.at++) {
      const {x,y}=beat.stops[beat.at];
      const found=search(area,unit,(a,b)=>a===x && b===y,(a,b)=>Math.hypot(a-x-.5,b-y-.5),25000,occupied(area,unit,blocker));
      if(!found) continue;
      unit.wait=unit.state==="parked"?1.2:0;
      setOff(area,unit,found,"patrol");
      return;
    }
    // Boxed in at the station: stay, another car goes next time.
    if(unit.state==="parked") unit.beat=null;
    else recall(area,unit,blocker);
  }

  // --------------------------------------------------------------- incidents
  const wanting=(incident,kind)=>incident.wants[kind]-[...incident.units].filter(u=>u.vehicle===kind).length;

  // Roads, paving, rock and water do not burn. Rubble of whatever came down
  // does, and so does grass.
  function woodland(area) {
    if(wood) return wood;
    const trees=[], cells=new Set();
    area.objects.forEach((o,index)=>{
      if(!woodTree(o)) return;
      trees.push(index);
      for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++) cells.add(y*area.width+x);
    });
    return wood={trees,cells};
  }
  function igniteWoods(area,indices,origin) {
    const free=maxWildfires-fires.filter(f=>f.kind==="wildfire").length;
    if(free<=0) return null;
    const spots=[];
    for(const index of indices) {
      const o=area.objects[index];
      if(!woodTree(o)) continue;
      const seat={x:o.x+o.w/2,y:o.y+o.d/2};
      if(spots.some(f=>dist(f,seat)<1.7) || fires.some(f=>dist(f,seat)<1.7)) continue;
      spots.push({...seat,z:.2,heat:1.15+Math.random()*.4,kind:"wildfire",delay:Math.random()*1.4});
      if(spots.length>=Math.min(3,free)) break;
    }
    if(!spots.length) return null;
    return report(area,{...origin,level:2,wide:5,spots,engines:1,fire:false,wildfire:true});
  }
  function randomWildfire(area) {
    if(clock<nextWildfire) return;
    nextWildfire=clock+100+Math.random()*100;
    if(fires.some(f=>f.kind==="wildfire")) return;
    const {trees}=woodland(area), state=Demolition.stateOf(area);
    for(let i=0;i<12;i++) {
      const index=trees[Math.floor(Math.random()*trees.length)], o=area.objects[index];
      if(!o || o.type!=="forest" || Demolition.infoOf(state,index).status!=="standing") continue;
      if(igniteWoods(area,[index],{x:o.x+o.w/2,y:o.y+o.d/2})) return;
    }
  }
  function fuel(area,incident,x,y) {
    const code=area.tile(Math.floor(x),Math.floor(y));
    if(code==="~" || code==="r") return false;
    if(incident.wildfire) return woodland(area).cells.has(Math.floor(y)*area.width+Math.floor(x));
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
    // Reserve space for the crater aftermath even during a city-wide callout.
    if(fires.length>=maxFires+(kind==="crater"?5:0) || area.tile(Math.floor(x),Math.floor(y))==="~") return null;
    const old=incident.fires.find(f=>Math.hypot(f.x-x,f.y-y)<1.2);
    if(old) { old.max=Math.max(old.max,heat); old.heat=Math.max(old.heat,heat*.7); return old; }
    const seed=nextId++*37%1000;
    const fire={area,x,y,z,delay,heat:heat*.35,max:heat,age:0,reach,incident,seed,smoke:0,kind,generation,
      tongues:shape(heat,axis,seed,kind),creep:5+noise(seed,1,41)*7};
    fires.push(fire); incident.fires.push(fire); incident.hadFire=true;
    return fire;
  }
  // Fire creeps downwind into whatever will burn, a couple of times at most.
  function spread(area,fire) {
    fire.creep=fire.age+7+noise(fire.seed,fire.age|0,42)*9;
    const wildfire=fire.kind==="wildfire", reachable=fire.kind==="grass" || wildfire?3:2, incident=fire.incident;
    if(wildfire && fires.filter(f=>f.kind==="wildfire").length>=maxWildfires) return;
    // Only so much more catches: a share of what was alight to begin with.
    const budget=wildfire?5:fire.kind==="grass"?5:Math.max(2,Math.round((incident.fires.length-incident.crept)*.45));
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
  function report(area,{x,y,level=1,fire=null,spots=null,wide=0,engines=0,z,kind="rubble",axis=null,fuel:burnable=null,rand=Math.random,wildfire=false}) {
    if(area!==Split) return null;
    let incident=incidents.find(i=>i.wildfire===wildfire && Math.hypot(i.x-x,i.y-y)<Math.max(9,i.wide+3,wide+3));
    const fresh=!incident;
    if(fresh) {
      incident={id:nextId++,area,x,y,wildfire,level:0,wide:0,reach:4,wants:{fire:0,ambulance:0},fires:[],units:new Set(),age:0,calm:0,retry:0,misses:0,fuel:null,crept:0};
      incidents.push(incident);
    }
    // Something new at a scene that had gone quiet brings them back.
    incident.calm=0; incident.over=false; incident.retry=0; incident.misses=0; fitted=null;
    if(burnable) { const before=incident.fuel; incident.fuel=before?(a,b)=>before(a,b) || burnable(a,b):burnable; }
    if(wide>incident.wide) { incident.x=x; incident.y=y; incident.wide=wide; incident.reach=Math.max(4,wide+2.5); }
    const upgraded=level>incident.level;
    incident.level=Math.max(incident.level,level);
    const wants=incident.wants, want=(who,n)=>{ wants[who]=Math.max(wants[who],n); };
    // A charge or a crash on dry grass may set it alight.
    const grass=fire===null && level===1 && area.tile(Math.floor(x),Math.floor(y))==="g" && rand()<.6;
    const burns=grass || (fire ?? (level>=3 || (upgraded && rand()<(level===2?.6:.12))));
    if(spots?.length) {
      for(const spot of spots) ignite(area,incident,{heat:1.4,reach:CANNON,...spot});
      want("fire",Math.min(engines || Math.ceil(spots.length/2),level>=3?4:2));
    } else if(burns && ignite(area,incident,{x,y,z:grass?.08:z,axis,kind:grass?"grass":kind,heat:grass?.7:level>=2?1.15:.7})) {
      want("fire",level>=3?3:incident.wide>=4.5 || incident.fires.length>=4?2:1);
    }
    // The ambulance is only for the very big ones: a great building or a tower
    // brought down, the stadium, the black hole. Never for a house or a wreck.
    if(level>=3 && !wildfire) want("ambulance",spots?.length?2:1);
    return incident;
  }

  // ------------------------------------------------------------------- step
  // Where the unit would be `s` along its route, `shift` off it (right is +).
  // On a reverse leg the vehicle faces back along it.
  function posed(unit,s,shift) {
    const a=along(unit.path,s), h=heading(unit.path,s);
    return {x:a.x-Math.sin(h)*shift,y:a.y+Math.cos(h)*shift,angle:h+(unit.path.back?Math.PI:0),length:unit.length,width:unit.width};
  }
  function onOpen(area,body) {
    return !Traffic.blockedBody(body,(x,y)=>open_(area,x,y));
  }
  // Returns true once there.
  function drive(unit,dt,area,player) {
    const {path}=unit, reversing=path.back, facing=unit.angle+(reversing?Math.PI:0);
    if(unit.wait>0) { unit.wait-=dt; return false; }
    unit.held=null;
    const left=path.length-unit.s;
    const bend=Math.abs(Math.atan2(Math.sin(heading(path,unit.s+2.4)-facing),Math.cos(heading(path,unit.s+2.4)-facing)));
    let target=Math.min(reversing?2.4:unit.state==="patrol"?PATROL.speed:TOP[unit.vehicle],Math.sqrt(2*6*Math.max(0,left))+.6)*clamp(1-bend*.45,.42,1);
    // Nobody is run down on the way.
    if(player) {
      const dx=player.x-unit.x, dy=player.y-unit.y, c=Math.cos(facing), s=Math.sin(facing);
      const ahead=dx*c+dy*s, aside=-dx*s+dy*c;
      if(ahead>0 && ahead<unit.length/2+1.8 && Math.abs(aside)<unit.width/2+.35) target=0;
    }
    // Without a siren on, a red light is obeyed like by anyone else.
    if(!unit.lights && !reversing) for(const signal of signals) {
      if(signal.broken || signal.color==="green" || !signal.stop) continue;
      // Measured along the lane the light belongs to, not along the nose.
      const dx=signal.stop.x-unit.x, dy=signal.stop.y-unit.y, c=Math.cos(signal.angle), s=Math.sin(signal.angle);
      const ahead=dx*c+dy*s-unit.length/2, aside=-dx*s+dy*c;
      // Too close to pull up on amber: carry on through.
      if(ahead<-.2 || ahead>6 || Math.abs(aside)>2.4 || Math.cos(signal.angle-facing)<.7) continue;
      if(signal.color==="amber" && ahead<unit.roadSpeed*unit.roadSpeed/16) continue;
      target=Math.min(target,Math.sqrt(2*8*Math.max(0,ahead-.4)));
      unit.held="signal";
    }
    const near=solid(unit).filter(o=>Math.hypot(o.x-unit.x,o.y-unit.y)<12);
    const here={x:unit.x,y:unit.y,angle:unit.angle,length:unit.length,width:unit.width};
    // Hold the route if it is clear, or find the line past what is in the way.
    const room=shift=>{
      for(const a of [.4,1.1,2,3.1,4.4,5.8]) {
        const s=unit.s+a;
        if(s>path.length) break;
        const side=unit.shift+clamp(shift-unit.shift,-a*.8,a*.8), body=posed(unit,s,side);
        if(!unit.ghost && !onOpen(area,body)) return a;
        if(!unit.ghost && near.some(o=>Traffic.overlap(body,o))) return a;
      }
      return Infinity;
    };
    let want=0, free=-1;
    // The line it last chose is kept while it stays clear; going back to the
    // middle of the road waits until that has been clear for a moment, or it
    // swings to and fro.
    unit.settle=Math.max(0,(unit.settle ?? 0)-dt);
    for(const shift of unit.settle?[unit.pick ?? 0,0,unit.shift,-.8,-1.5,.8,-2.2,1.5]:[0,unit.pick ?? 0,unit.shift,-.8,-1.5,.8,-2.2,1.5]) {
      const clear=room(shift);
      if(clear>free) { free=clear; want=shift; }
      if(clear===Infinity) break;
    }
    if(want!==(unit.pick ?? 0)) { unit.pick=want; unit.settle=1.2; }
    if(free<Infinity) target=Math.min(target,Math.sqrt(2*8*Math.max(0,free-1.1)));
    unit.roadSpeed+=clamp(target-unit.roadSpeed,-18*dt,6*dt);
    const travel=Math.max(0,unit.roadSpeed)*dt, s=Math.min(path.length,unit.s+travel);
    const slide=Math.max(travel*.8,free<2?dt*.9:0), shift=unit.shift+clamp(want-unit.shift,-slide,slide);
    const next=posed(unit,s,shift);
    // The nose leans toward a change of line only while really rolling, and
    // comes to it gently; on the spot it swings slower still.
    const lean=reversing || travel<dt*.6?0:clamp(Math.atan2(shift-unit.shift,travel),-.35,.35);
    unit.lean=(unit.lean ?? 0)+clamp(lean-(unit.lean ?? 0),-1.4*dt,1.4*dt);
    next.angle=s<path.length-.2?turnToward(unit.angle,next.angle+unit.lean,(travel<dt*.6?2.6:4.2)*dt):unit.angle;
    // Never into another body; if two already touch, only apart.
    const bumps=body=>!unit.ghost && near.some(o=>Traffic.overlap(body,o) && !(Traffic.overlap(here,o) && dist(body,o)>dist(unit,o)+1e-4));
    if(!bumps(next) && (unit.ghost || onOpen(area,next))) Object.assign(unit,{x:next.x,y:next.y,angle:next.angle,s,shift});
    else unit.roadSpeed=0;
    // Only new ground counts: backing off and creeping up again is still stuck.
    if(unit.s>unit.far+.02) { unit.far=unit.s; unit.stuck=0; }
    else if(!(unit.held==="signal" && target<2)) unit.stuck+=dt;
    // Boxed in behind something: back off to get the room to steer.
    if(unit.stuck>.7 && free<1.6 && unit.s>.6) {
      const back=posed(unit,unit.s-1.4*dt,unit.shift);
      back.angle=unit.angle;
      if(!bumps(back) && onOpen(area,back)) Object.assign(unit,{x:back.x,y:back.y,s:unit.s-1.4*dt});
    }
    if(unit.s<path.length-.05) return false;
    // End of a leg: change gear and carry on.
    if(!unit.legs?.length) return true;
    Object.assign(unit,{path:unit.legs.shift(),s:0,shift:0,far:0,stuck:0,roadSpeed:0});
    return false;
  }
  // Held up: look for another way, make do with where we are, or, when the
  // hero cannot see it, get on past.
  function unstick(unit,area,eye) {
    const incident=unit.incident, scene=unit.fire ?? incident;
    if(unit.state==="return" && unit.stuck>5) unit.ghost=true;
    const unseen=!eye || Math.hypot(unit.x-eye.x,unit.y-eye.y)>28;
    if(unit.stuck>14 && unseen) {
      if(unit.state==="return") { park(unit); return; }
      const others=solid(unit);
      for(let s=unit.s+4;s<unit.path.length;s+=1) {
        const body=posed(unit,s,0);
        if(!onOpen(area,body) || others.some(o=>Traffic.overlap(body,o))) continue;
        Object.assign(unit,{x:body.x,y:body.y,angle:body.angle,s,shift:0,stuck:0});
        return;
      }
    }
    if(unit.stuck>4 && unit.state!=="return" && scene && dist(unit,scene)<=Math.max(CANNON,incident.reach)+5) {
      unit.path=null; arrive(unit); return;
    }
    if(unit.stuck>1.4 && clock>=unit.replan && !searched) {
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

  // A wrecked unit is out of the job: it lets go of its fire and stays put.
  function knockOut(unit) {
    Object.assign(unit,{state:"wrecked",lights:false,speed:0,roadSpeed:0,path:null,fire:null,goal:null,beat:null,incident:null});
  }
  function stepUnit(unit,dt,area,player,eye) {
    if(unit.wrecked) { if(unit.state!=="wrecked") knockOut(unit); unit.wreckAge+=dt; return; }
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
        const smouldering=embers.filter(e=>e.incident===incident && e.heat>0);
        if(!unit.fire || unit.fire.heat<=0 || !incident.fires.includes(unit.fire) && !smouldering.includes(unit.fire) ||
          unit.fire.ember && incident.fires.some(f=>f.heat>0)) {
          // The next fire within range; failing that, drive to one nobody has.
          const alive=incident.fires.filter(f=>f.heat>0);
          const near=alive.filter(f=>dist(f,unit)<=Math.max(CANNON,f.reach)+1).sort((a,b)=>dist(a,unit)-dist(b,unit))[0];
          const lonely=alive.find(f=>!units.some(u=>u!==unit && u.fire===f));
          unit.fire=near ?? null;
          if(!near && lonely && clock>=unit.replan) {
            unit.replan=clock+4+unit.id%3;
            // No way any closer: it stays put and reaches from here.
            if(send(area,unit,incident,lonely)) return;
          }
          // With the flames out, what still smokes is damped down.
          if(!near && !alive.length) unit.fire=smouldering.filter(e=>dist(e,unit)<=LONG)
            .sort((a,b)=>dist(a,unit)-dist(b,unit))[0] ?? null;
        }
        if(unit.fire) { unit.idle=0; unit.aim=turnToward(unit.aim,Math.atan2(unit.fire.y-unit.y,unit.fire.x-unit.x),2.4*dt); }
        else if(!incident.over) {
          unit.idle=(unit.idle ?? 0)+dt;
          if(unit.idle>3) {
            // Out of reach of the hose: the long jet of the roof monitor. No
            // engine goes home while something it can see is still alight.
            const far=incident.fires.filter(f=>f.heat>0 && f.delay<=0 && dist(f,unit)<=MONITOR).sort((a,b)=>dist(a,unit)-dist(b,unit))[0];
            if(far) unit.fire=far;
            else if(unit.idle>10 && !incident.fires.some(f=>f.delay>0)) {
              // Nothing this engine can do from anywhere it can stand.
              incident.wants.fire=Math.max(0,incident.wants.fire-1);
              recall(area,unit);
              return;
            }
          }
        }
      }
      if(incident.over && unit.timer>4) { unit.state="packing"; unit.timer=0; }
    } else if(unit.state==="packing") {
      unit.timer+=dt;
      if(!incident.over) arrive(unit);
      else if(unit.timer>1.3) recall(area,unit);
    } else if(unit.state==="patrol") {
      if(drive(unit,dt,area,player)) { unit.beat.at++; onward(area,unit); }
      else if(unit.stuck>1.4 && clock>=unit.replan) {
        // Held up: find another way, and after a while give the stop up.
        unit.replan=clock+2.5+unit.id%4*.4;
        const blocker=solid(unit).sort((a,b)=>dist(a,unit)-dist(b,unit))[0] ?? null, stuck=unit.stuck;
        if(stuck>9) unit.beat.at++;
        onward(area,unit,blocker);
        unit.stuck=stuck>9?0:stuck;
      }
    } else if(unit.state==="return") {
      if(!unit.path) {
        unit.wait-=dt;
        unit.stuck+=dt;
        if(unit.wait<=0) {
          if(unit.stuck>15 && (!eye || dist(unit,eye)>28) || unit.stuck>25) park(unit);
          else recall(area,unit);
        }
        return;
      }
      // Shunting about outside its own bay, or wedged for good: put it away.
      unit.docking=dist(unit,unit.bay)<5?(unit.docking ?? 0)+dt:0;
      if(drive(unit,dt,area,player) || unit.docking>8 || unit.stuck>25) park(unit);
      else unstick(unit,area,eye);
    }
  }

  const spraying=u=>u.state==="scene" && u.vehicle==="fire" && u.fire && u.fire.heat>0 && u.fire.delay<=0 && u.timer>.4;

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

  // Water from the air: cools every fire within reach of where it lands.
  function douse(area,x,y,radius,amount,steam=true) {
    let hit=false;
    for(const fire of fires) {
      if(fire.area!==area || fire.delay>0 || fire.heat<=0) continue;
      const d=Math.hypot(fire.x-x,fire.y-y);
      if(d>radius+.8) continue;
      fire.heat-=amount*(1-d/(radius+.8)*.55);
      hit=true;
    }
    if(hit && steam && Math.random()<.35) smoke(area,x,y,.6,.5,true);
    return hit;
  }

  // Returns the damage to the hero from standing in a fire this step.
  // `vehicles` is everything else on the road; `eye` is where the hero is, on
  // foot or not.
  function step(dt,area,player,calm=false,{vehicles=[],eye=player,wildfires=true,visible=()=>true,signals:lit=[]}={}) {
    if(area!==Split) return 0;
    road=vehicles; signals=lit;
    clock+=dt;
    searched=0;
    if(wildfires) randomWildfire(area);
    for(const incident of incidents) incident.age+=dt;
    // One route search a frame keeps a big call-out from stalling the game.
    dispatch: for(const incident of incidents) {
      incident.retry-=dt;
      if(searched) break;
      if(incident.over || incident.retry>0) continue;
      for(const kind of ["fire","ambulance"]) {
        if(wanting(incident,kind)<=0) continue;
        const target=kind==="fire"?incident.fires.find(f=>!units.some(u=>u.fire===f)) ?? incident.fires[0] ?? null:null;
        if(kind==="fire" && !target) continue;
        const available=units.filter(u=>u.vehicle===kind && (u.state==="parked" || u.state==="return"))
          .sort((a,b)=>dist(a,incident)-dist(b,incident));
        if(!available.length) continue;
        const free=available[incident.wildfire?incident.misses%available.length:0];
        // Nobody could get there: try again later, and less often each time.
        if(send(area,free,incident,target)) {
          incident.misses=0;
          if(incident.wildfire) incident.retry=2;
        } else incident.retry=Math.min(40,4*2**incident.misses++);
        break dispatch;
      }
    }
    patrol(area);
    for(const unit of units) {
      const {x,y,angle,roadSpeed}=unit;
      stepUnit(unit,dt,area,player,eye);
      const distance=(unit.x-x)*Math.cos(angle)+(unit.y-y)*Math.sin(angle);
      if(Math.abs(distance)<2) unit.wheelRoll=((unit.wheelRoll ?? 0)+distance/.23)%(Math.PI*2);
      unit.braking=unit.state!=="parked" && (unit.roadSpeed<.25 || unit.roadSpeed<roadSpeed-.08);
    }
    for(let i=fires.length-1;i>=0;i--) {
      const fire=fires[i];
      if(fire.delay>0) { fire.delay-=dt; continue; }
      fire.age+=dt;
      const water=units.reduce((n,u)=>n+(u.fire===fire && spraying(u)?1:0),0);
      if(water) fire.heat-=dt*.42*water;
      else if(fire.heat>0) {
        // It takes hold, then slowly burns itself out.
        if(fire.age<4) fire.heat=Math.min(fire.max,fire.heat+dt*fire.max*.22);
        else fire.heat-=dt*(fire.age>45?.02:fire.kind==="fuel" && fire.age>22?.03:fire.kind==="grass" && fire.age>14?.035:.004);
        if(fire.age>fire.creep) spread(area,fire);
      }
      fire.smoke-=dt;
      if(fire.smoke<=0 && fire.heat>0 && !calm) {
        fire.smoke=(fire.kind==="grass"?.8:.5)/(.5+fire.heat);
        if(visible(fire))
          smoke(area,fire.x,fire.y,fire.z+.5,fire.heat,water>0 && Math.random()<.55,fire.kind);
      }
      if(fire.heat<=0) {
        if(!calm && visible(fire))
          for(let n=0;n<3;n++) smoke(area,fire.x,fire.y,fire.z,.7,true);
        // What is left glows and steams for a while.
        embers.push({area,x:fire.x,y:fire.y,z:fire.z,seed:fire.seed,kind:fire.kind,tongues:fire.tongues,age:0,life:16+noise(fire.seed,2,46)*14,puff:1,
          incident:fire.incident,ember:true,heat:.3,delay:0,reach:fire.reach});
        fires.splice(i,1);
        const list=fire.incident.fires;
        list.splice(list.indexOf(fire),1);
        fire.heat=0;
      }
    }
    for(let i=embers.length-1;i>=0;i--) {
      const ember=embers[i];
      // Water on it puts it out several times as fast.
      const water=units.some(u=>u.fire===ember && spraying(u));
      ember.age+=water?dt*5:dt; ember.puff-=dt;
      if(ember.puff<=0 && ember.age<ember.life*.7 && !calm) {
        ember.puff=1.4;
        if(visible(ember)) smoke(area,ember.x,ember.y,ember.z,.25,true);
      }
      if(ember.age>ember.life) { ember.heat=0; embers.splice(i,1); }
    }
    for(let i=incidents.length-1;i>=0;i--) {
      const incident=incidents[i];
      const crews=[...incident.units];
      // A crew can be delayed en route even after the fire has burned out.
      // Not while anything an engine is standing by still smoulders.
      const damping=crews.some(u=>u.vehicle==="fire") && embers.some(e=>e.incident===incident && crews.some(u=>u.vehicle==="fire" && dist(u,e)<=LONG));
      if(!incident.fires.length && !damping && (incident.hadFire || incident.age>45 || crews.some(unit=>unit.state==="scene"))) incident.calm+=dt;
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

  function model(actor,now,calm=false) {
    const mesh=Traffic.model(actor,now,calm);
    if(actor.vehicle==="fire" && !actor.wrecked) {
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

  // ------------------------------------------------------------- haulage
  // The construction crews' vehicles use the same roads and driving. A target
  // with no `reach` is the very tile to stop on.
  function haul(area,unit,target,reach=0,near=0) {
    const avoid=occupied(area,unit);
    let found;
    if(reach) found=approach(area,unit,target,reach,near,avoid,60000);
    else {
      const tx=Math.floor(target.x), ty=Math.floor(target.y);
      found=search(area,unit,(x,y)=>x===tx && y===ty,(x,y)=>Math.hypot(x-tx,y-ty),170000,avoid);
    }
    if(!found) return false;
    unit.legs=legs(area,unit,found,null);
    unit.path=unit.legs.shift();
    Object.assign(unit,{s:0,shift:0,stuck:0,far:0,roadSpeed:0});
    return true;
  }
  // Start a long run `most` tiles from its end, if nobody would see the jump.
  function shorten(unit,most,onScreen) {
    let left=[unit.path,...unit.legs].reduce((n,p)=>n+p.length,0);
    if(left<=most || onScreen(unit)) return;
    while(unit.legs.length && left-unit.path.length>most) { left-=unit.path.length; unit.path=unit.legs.shift(); }
    // Not on top of whoever is already on that stretch.
    for(let back=0;back<=30;back+=3) {
      const s=Math.max(0,Math.min(unit.path.length,left-most-back));
      const at=posed(unit,s,0);
      if(onScreen(at) || crowded(unit,at)) continue;
      Object.assign(unit,{x:at.x,y:at.y,angle:at.angle,s,far:s});
      break;
    }
  }
  // True once there. A vehicle that stays boxed in gets past when unseen.
  function roll(unit,dt,area,eye) {
    if(drive(unit,dt,area,eye)) return true;
    if(unit.stuck>5 && (!eye || dist(unit,eye)>18 || unit.stuck>12)) {
      // Past whatever is in the way, but never down on top of it.
      for(let ahead=4;ahead<=14;ahead+=2) {
        const s=Math.min(unit.path.length,unit.s+ahead), at=posed(unit,s,0);
        if(crowded(unit,at) && s<unit.path.length) continue;
        Object.assign(unit,{x:at.x,y:at.y,angle:at.angle,s,far:s,shift:0,stuck:0});
        break;
      }
    }
    return false;
  }

  // Where the route in hand will leave the vehicle.
  const end=unit=>{ const path=unit.legs?.[unit.legs.length-1] ?? unit.path; return path.line[path.line.length-1]; };

  return {end,haul,shorten,roll,reset,report,step,replace,glyphs,model,units,incidents,fires,embers,spraying,douse,woodTree,igniteWoods};
})();
Emergency.reset();
