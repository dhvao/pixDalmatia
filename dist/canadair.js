"use strict";

// Three Canadair CL-215 water bombers wait on the Split airport apron. When a
// fire out in the country (the mainland has fire engines) has been burning for a
// while, one takes off, skims a lane of open sea to fill its tanks, flies to the
// fire, opens its belly doors over it and drops the load, then repeats until the
// fire is out and lands again. A second and third aircraft go to other fires, or
// join a big one, so Čiovo and Kaštela are covered as well as Marjan.
const Canadair=(()=>{
  const {noise,surface}=World;
  const runway=Kastela.runway, rc=Math.cos(runway.angle), rs=Math.sin(runway.angle);
  const HALF=runway.length/2, GEAR=.26, K=.74;
  const LANE=40, WIDE=8;               // a scoop run: tiles of sea ahead, and clear to each side
  const CRUISE=21, SCOOP=17, DROP=15.5, TURN=1.4;
  const FALL=10, DRAG=1;               // water: gravity and air drag
  const onRunway=(s,v=0)=>({x:runway.x+rc*s-rs*v,y:runway.y+rs*s+rc*v});
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const ease=(from,to,k)=>from+(to-from)*Math.min(1,k);
  const lerp=(a,b,t)=>a+(b-a)*clamp(t,0,1);
  const smooth=t=>{t=clamp(t,0,1); return t*t*(3-2*t);};

  // The stands are on the apron beside the other aircraft (kastela.js); each
  // taxis out along the connector to the runway, like the Zagreb flight.
  // Coordinates here are the authored ones; Stretch.y moves them onto the map.
  const at_=(x,y)=>({x:x+Kastela.shift.x,y:Stretch.y(y+Kastela.shift.y)});
  const OUT=[at_(-44.5,-178.3),at_(-47,-178.5),at_(-48.6,-181),at_(-47.8,-185),at_(-46.4,-188.2),
    at_(-46.8,-190),at_(-49,-189.6),at_(-51.6,-186.6)];
  const BACK=[onRunway(HALF-19.6),at_(-47.2,-185.2),at_(-48.5,-181.3),at_(-46.8,-178.9),at_(-42.8,-177.3),
    at_(-41,-178.6),at_(-42.7,-180.2),at_(-44.5,-178.9)];
  const TRUNK=OUT.slice(2);                                   // the connector, shared by every stand
  const STANDS=[
    {out:OUT,back:BACK},
    {out:[at_(-41.5,-172),at_(-44.5,-172.4),at_(-48.6,-174.2),at_(-49.4,-177.4),...TRUNK],
     back:[BACK[0],BACK[1],BACK[2],at_(-49.2,-177),at_(-48.8,-173.8),at_(-46.6,-170.4),at_(-40.6,-169.6),
       at_(-38.8,-171.2),at_(-40,-172.6),at_(-41.5,-172)]},
    {out:[at_(-44.5,-165.2),at_(-47.4,-165.6),at_(-49.8,-168),at_(-50,-172.6),at_(-49.4,-177.4),...TRUNK],
     back:[BACK[0],BACK[1],BACK[2],at_(-49.2,-177),at_(-50,-172.8),at_(-49.4,-168.6),at_(-46.6,-163.4),
       at_(-42.2,-163),at_(-40.6,-164.4),at_(-42.4,-165.4),at_(-44.5,-165.2)]}];
  const HEAD=runway.angle-Math.PI;          // it takes off toward the west end, as the airliner does
  const STOP=HALF-19.6;                      // where the runway meets the connector
  const planes=[];
  let clock=0, lastLaunch=-99, lanes=[], scan=null;
  const heights=new Map(), hscan={i:0,done:false};

  // --- Keeping clear of buildings -------------------------------------------
  // Index footprints only. Most roofs are never under a flight path, so
  // measuring all their meshes while parked would defeat terrain streaming.
  const CELL=2, cellKey=(x,y)=>Math.floor(y/CELL)*4001+Math.floor(x/CELL);
  const roofs=new Map();
  let measureRoof;
  function scanHeights(area,heightOf) {
    const state=Demolition.stateOf(area), list=state.objects;
    measureRoof=heightOf ?? (i=>Demolition.statsOf(state,Demolition.infoOf(state,i)).H);
    for(let n=0;n<600 && hscan.i<list.length;n++,hscan.i++) {
      const o=list[hscan.i];
      for(let y=Math.floor(o.y/CELL);y<=Math.floor((o.y+o.d)/CELL);y++)
        for(let x=Math.floor(o.x/CELL);x<=Math.floor((o.x+o.w)/CELL);x++) {
          const key=y*4001+x;
          if(!roofs.has(key)) roofs.set(key,[]);
          roofs.get(key).push(hscan.i);
        }
    }
    if(hscan.i>=list.length) hscan.done=true;
  }
  function roof(key) {
    const list=roofs.get(key);
    if(!list) return 0;
    if(typeof list==="number") return list;
    let top=0;
    for(const index of list) {
      if(!heights.has(index)) heights.set(index,measureRoof(index));
      const h=heights.get(index);
      if(h>1.2 && h>top) top=h;
    }
    roofs.set(key,top);
    return top;
  }
  // The highest roof under a wing-wide strip from here, `look` tiles ahead.
  function roofAhead(x,y,angle,from,look) {
    let top=0;
    const c=Math.cos(angle), n=Math.sin(angle);
    for(let d=from;d<=look;d+=2) for(const w of [-3.4,0,3.4]) {
      const h=roof(cellKey(x+c*d-n*w,y+n*d+c*w));
      if(h>top) top=h;
    }
    return top;
  }
  const MARGIN=3.6;


  // --- Finding water --------------------------------------------------------
  // Straight lanes of open sea, found a row at a time so no frame stalls. A lane
  // must be wide and clear all along: no scooping in a harbour, a canal, a cove
  // or beside a beach, and room to come down before it and climb out after it.
  const LANE_FROM=-10, LANE_TO=LANE+14;
  function scanSome(area) {
    scan??={y:area.north+4,done:false};
    if(scan.done) return;
    const y=scan.y;
    scan.y+=8;
    if(y>=area.north+area.height-4) { scan.done=true; return; }
    for(let x=area.west+4;x<area.west+area.width-4;x+=8) {
      if(area.tile(x,y)!=="~") continue;
      for(let k=0;k<8;k++) {
        const a=k*Math.PI/4, c=Math.cos(a), s=Math.sin(a);
        let clear=true;
        for(let d=LANE_FROM;d<=LANE_TO && clear;d+=5) for(const w of [-WIDE,-WIDE/2,0,WIDE/2,WIDE]) {
          if(area.tile(Math.floor(x+.5+c*d-s*w),Math.floor(y+.5+s*d+c*w))!=="~") { clear=false; break; }
        }
        if(clear) lanes.push({x:x+.5,y:y+.5,a,ex:x+.5+c*LANE,ey:y+.5+s*LANE});
      }
    }
  }
  const segmentGap=(p,lane)=>{
    const dx=lane.ex-lane.x, dy=lane.ey-lane.y, t=clamp(((p.x-lane.x)*dx+(p.y-lane.y)*dy)/(dx*dx+dy*dy),0,1);
    return Math.hypot(p.x-(lane.x+dx*t),p.y-(lane.y+dy*t));
  };
  // The best lane for a fire: near it, leaving the water roughly toward it, and
  // reachable from where the aircraft is without turning back on itself.
  function pickLane(spot,avoid,from,taken) {
    let best=null, bestScore=Infinity;
    for(const lane of lanes) {
      const toFire=Math.atan2(spot.y-lane.ey,spot.x-lane.ex);
      const toLane=Math.atan2(lane.y-from.y,lane.x-from.x);
      const score=Math.hypot(spot.x-lane.ex,spot.y-lane.ey)+.35*Math.hypot(from.x-lane.x,from.y-lane.y)
        +34*Math.abs(wrap(lane.a-toFire))/Math.PI+50*Math.abs(wrap(lane.a-toLane))/Math.PI;
      if(score>=bestScore) continue;
      if(taken.some(o=>Math.hypot(o.x+o.ex-lane.x-lane.ex,o.y+o.ey-lane.y-lane.ey)<36)) continue;
      if(avoid.some(p=>segmentGap(p,lane)<12)) continue;
      best=lane; bestScore=score;
    }
    return best;
  }

  // --- Choosing a fire ------------------------------------------------------
  // Clusters of flames that have really taken hold, heaviest first.
  function clusters(area) {
    const airborne=f=>f.kind==="wildfire" || Sailing.portForLand(f)!==Sailing.ports[0];
    const live=Emergency.fires.filter(f=>f.area===area && f.delay<=0 && f.heat>.25 && airborne(f));
    if(!live.length) return [];
    const total=live.reduce((n,f)=>n+f.heat,0);
    if(!live.some(f=>f.age>6) || total<.9 && live.length<2) return [];
    const list=[];
    let pool=live;
    while(pool.length) {
      let best=pool[0], score=-1;
      for(const f of pool) {
        const s=pool.reduce((n,g)=>n+(Math.hypot(g.x-f.x,g.y-f.y)<5?g.heat:0),0);
        if(s>score) { score=s; best=f; }
      }
      const near=pool.filter(g=>Math.hypot(g.x-best.x,g.y-best.y)<5);
      const weight=near.reduce((n,g)=>n+g.heat,0);
      list.push({x:near.reduce((n,g)=>n+g.x*g.heat,0)/weight,y:near.reduce((n,g)=>n+g.y*g.heat,0)/weight,weight});
      pool=pool.filter(g=>Math.hypot(g.x-best.x,g.y-best.y)>=9);
    }
    return list;
  }
  // A fire another aircraft is already working is left to it unless it is a big one.
  function target(area,self) {
    const claims=planes.filter(p=>p!==self && p.mission?.spot && p.unit.state!=="parked").map(p=>p.mission.spot);
    let best=null, top=0;
    for(const c of clusters(area)) {
      const n=claims.filter(s=>Math.hypot(s.x-c.x,s.y-c.y)<10).length;
      const score=c.weight/(1+n*1.6);
      if(n && score<.75) continue;
      if(score>top) { best=c; top=score; }
    }
    return best;
  }
  const otherLanes=self=>planes.filter(p=>p!==self && p.mission?.lane && p.unit.state!=="parked").map(p=>p.mission.lane);
  const groundBusy=self=>planes.some(p=>p!==self &&
    (["taxi","takeoff","rollout","taxiin"].includes(p.unit.state) || p.unit.state==="fly" && p.unit.landing));

  // --- On the ground --------------------------------------------------------
  // A smooth curve through the taxi points, measured by distance.
  function curve(points) {
    const P=[points[0],...points,points[points.length-1]], dense=[];
    for(let i=1;i<P.length-2;i++) for(let k=0;k<10;k++) {
      const t=k/10, t2=t*t, t3=t2*t;
      const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
      dense.push({x:f(P[i-1].x,P[i].x,P[i+1].x,P[i+2].x),y:f(P[i-1].y,P[i].y,P[i+1].y,P[i+2].y)});
    }
    dense.push(points[points.length-1]);
    let length=0; const sum=[0];
    for(let i=1;i<dense.length;i++) { length+=Math.hypot(dense[i].x-dense[i-1].x,dense[i].y-dense[i-1].y); sum.push(length); }
    return {dense,sum,length};
  }
  function along(path,s) {
    const {dense,sum}=path;
    let i=1; while(i<sum.length-1 && sum[i]<s) i++;
    const t=clamp((s-sum[i-1])/Math.max(.001,sum[i]-sum[i-1]),0,1);
    const a=dense[i-1], b=dense[i], far=dense[Math.min(dense.length-1,i+2)];
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(far.y-a.y,far.x-a.x)};
  }

  // --- One aircraft ---------------------------------------------------------
  const point=(x,y,z,speed)=>({type:"point",x,y,z,speed});
  const glide=(s,s0,z0,s1,z1)=>lerp(z0,z1,(s-s0)/(s1-s0));
  const SKIM_END=34;

  function makePlane(slot) {
    const {out:OUTP,back:BACKP}=STANDS[slot];
    const STAND={...OUTP[0],angle:Math.atan2(OUTP[1].y-OUTP[0].y,OUTP[1].x-OUTP[0].x)};
    const unit={canadair:true,aircraft:true,slot,x:0,y:0,z:0,angle:runway.angle,bank:0,pitch:0,gear:1,speed:0,
      state:"parked",probe:0,doors:0,tank:0,scooping:false};
    const parcels=[], splashes=[], wakes=[];
    let route=[], mission=null, cooldown=8+slot*9, taxiPath=null, drip=0, wakeT=0;
    const plane={unit,parcels,splashes,wakes,get mission(){return mission;}};
    const cruise=()=>11+slot*1.3;

    function reset() {
      Object.assign(unit,STAND,{z:0,bank:0,pitch:0,gear:1,speed:0,landing:false,
        state:"parked",probe:0,doors:0,tank:0,scooping:false});
      parcels.length=0; splashes.length=0; wakes.length=0; route=[]; mission=null; cooldown=8+slot*9; taxiPath=null;
    }

    // --- The sortie ---------------------------------------------------------
    // Every run is a straight line to be joined from wherever the aircraft is,
    // so it comes round in one smooth turn and never has to chase a point.
    function planLane(lane,detour=false) {
      const c=Math.cos(lane.a), s=Math.sin(lane.a), cr=cruise();
      if(detour) route.push(point(lane.x-c*95,lane.y-s*95,cr,CRUISE));
      const leg={type:"line",ax:lane.x,ay:lane.y,a:lane.a,s1:LANE_TO+2,speed:SCOOP,scoop:true,lane,begun:false,turn:0,
        z:(d,lat)=>{
          if(!leg.begun && d>-44 && Math.abs(lat)>6) return cr;     // not lined up yet: stay high
          return d<-36?cr:d<0?lerp(cr,.1,smooth((d+36)/36)):d<=SKIM_END?.1:lerp(.1,9,smooth((d-SKIM_END)/20));
        },
        act:(d,dt,lat)=>{
          const skim=d>=1 && d<=SKIM_END && unit.z<.5 && Math.abs(lat)<7;
          unit.scooping=skim;
          if(skim) unit.tank=Math.min(1,unit.tank+dt*1.05);
        },
        done:()=>{ unit.scooping=false; planDrop(); }};
      route.push(leg);
    }

    function planDrop() {
      const spot=target(Split,plane);
      if(!spot || ++mission.sorties>mission.max+1) return planLand();
      mission.spot=spot;
      // Parcels leave the belly moving with the aircraft and slow in the air,
      // so the release point lies a little before the fire.
      const reach=DROP*.82*(1-Math.exp(-DRAG*Math.sqrt(2*7/FALL)))/DRAG;
      const gap=Math.hypot(spot.x-unit.x,spot.y-unit.y);
      let a=Math.atan2(spot.y-unit.y,spot.x-unit.x);
      if(gap<130) {
        // Close to the fire: pick the run that needs the least turning to join.
        let cost=Infinity;
        for(let k=0;k<16;k++) {
          const h=k*Math.PI/8, ex=spot.x-Math.cos(h)*(reach+55), ey=spot.y-Math.sin(h)*(reach+55);
          const toEntry=Math.atan2(ey-unit.y,ex-unit.x);
          const behind=Math.hypot(ex-unit.x,ey-unit.y)<2.2*DROP/TURN?3:0;
          const total=Math.abs(wrap(toEntry-unit.angle))+Math.abs(wrap(h-toEntry))+behind;
          if(total<cost) { cost=total; a=h; }
        }
      }
      const c=Math.cos(a), s=Math.sin(a), ax=spot.x-c*reach, ay=spot.y-s*reach, cr=cruise(), low=7.6+slot*.8;
      route.push({type:"line",ax,ay,a,s1:48,speed:DROP,turn:0,
        z:d=>d<-8?lerp(cr,low,smooth((d+44)/36)):d<=10?low:lerp(low,cr+2,smooth((d-10)/26)),
        act:(d,dt)=>openDoors(d,dt),
        done:()=>{ unit.doors=0; afterDrop(); }});
    }

    function afterDrop() {
      const spot=target(Split,plane);
      if(spot && mission.sorties<=mission.max) {
        const lane=pickLane(spot,mission.avoid(),unit,otherLanes(plane));
        if(lane) { mission.lane=lane; planLane(lane); return; }
      }
      planLand();
    }

    // Landing is one long straight final. If the aircraft is not already lined up
    // for it, it first flies out to a point beyond the runway's far end.
    function planLand(tries=0) {
      unit.landing=true;
      const ax=runway.x, ay=runway.y, c=Math.cos(HEAD), s=Math.sin(HEAD);
      const d0=(unit.x-ax)*c+(unit.y-ay)*s, lat0=-(unit.x-ax)*s+(unit.y-ay)*c;
      if(d0>-HALF-130 || Math.abs(lat0)>22) {
        const far=onRunway(HALF+240);
        route.push(point(far.x,far.y,cruise(),CRUISE));
      }
      const leg={type:"line",ax,ay,a:HEAD,s1:-HALF+2,speed:15,noClear:true,turn:0,begun:false,tries,
        z:(d,lat)=>{
          const want=d<-HALF-100?12:d<-HALF+.5?glide(d,-HALF-100,12,-HALF+.5,0):0;
          return !leg.begun && Math.abs(lat)>10?Math.max(want,6):want;
        },
        done:()=>{ unit.state="rollout"; unit.z=0; unit.landing=false; }};
      route.push(leg);
    }

    function openDoors(d,dt) {
      const open=d>-5.5 && d<5.5 && unit.tank>0;
      unit.doors=ease(unit.doors,open?1:0,dt*7);
      if(!open || unit.doors<.5) return;
      unit.tank=Math.max(0,unit.tank-dt/.75);
      drip-=dt;
      const c=Math.cos(unit.angle), s=Math.sin(unit.angle);
      for(;drip<=0;drip+=.028) {
        const sx=(Math.random()-.5)*.5, sa=(Math.random()-.3)*.6;
        parcels.push({x:unit.x+c*sa-s*sx,y:unit.y+s*sa+c*sx,z:unit.z+unit.gear*GEAR-.12,
          vx:c*unit.speed*.82+(Math.random()-.5)*1.1-s*sx*1.5,vy:s*unit.speed*.82+(Math.random()-.5)*1.1+c*sx*1.5,
          vz:-1.2,age:0,seed:Math.floor(Math.random()*997)});
      }
    }

    // Falling water: heavier at first, drawn out into a mist, then it lands, on
    // a roof or a treetop if there is one below it, not through it.
    function stepWater(dt,area,calm) {
      for(let i=parcels.length-1;i>=0;i--) {
        const p=parcels[i];
        p.age+=dt;
        const drag=Math.exp(-DRAG*dt);
        p.vx*=drag; p.vy*=drag; p.vz-=FALL*dt;
        p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
        const floor=Math.max(.3,roof(cellKey(p.x,p.y)));
        if(p.z>floor) continue;
        parcels.splice(i,1);
        Emergency.douse(area,p.x,p.y,2.1,.13,!calm);
        if(splashes.length<60) splashes.push({x:p.x,y:p.y,z:floor-.05,age:0,seed:p.seed});
      }
      for(let i=splashes.length-1;i>=0;i--) {
        splashes[i].age+=dt;
        if(splashes[i].age>.7) splashes.splice(i,1);
      }
      for(let i=wakes.length-1;i>=0;i--) {
        wakes[i].age+=dt;
        if(wakes[i].age>2.6) wakes.splice(i,1);
      }
      if(unit.scooping) {
        wakeT-=dt;
        for(;wakeT<=0;wakeT+=.05) wakes.push({x:unit.x,y:unit.y,a:unit.angle,age:0,seed:wakes.length*7+(clock*10|0)});
        if(wakes.length>70) wakes.splice(0,wakes.length-70);
      }
    }

    // --- Flying -------------------------------------------------------------
    function move(dt,tx,ty,zWant,speed) {
      unit.speed=ease(unit.speed,speed,dt*1.4);
      const err=wrap(Math.atan2(ty-unit.y,tx-unit.x)-unit.angle);
      const turn=clamp(err,-TURN*dt,TURN*dt);
      unit.angle+=turn;
      unit.bank=ease(unit.bank,clamp(-turn/Math.max(dt,.001)*.45,-.5,.5),dt*3.2);
      const climb=clamp((zWant-unit.z)*2.2,-5.2,6.2);
      unit.z=Math.max(0,unit.z+climb*dt);
      unit.pitch=ease(unit.pitch,clamp(Math.atan2(climb,Math.max(unit.speed,6))*.8,-.22,.26),dt*3);
      unit.x+=Math.cos(unit.angle)*unit.speed*dt;
      unit.y+=Math.sin(unit.angle)*unit.speed*dt;
      unit.gear=ease(unit.gear,unit.landing || unit.z<1.2 && unit.state!=="fly"?1:0,dt*(unit.gear>.5?1.1:.9));
      if(unit.z>2.6 && !unit.landing) unit.gear=Math.max(0,unit.gear-dt*1.1);
      unit.probe=ease(unit.probe,unit.scooping?1:0,dt*4);
      return Math.abs(turn);
    }

    function follow(dt) {
      if(!route.length) planLand();
      const leg=route[0];
      let tx,ty,z,d=0,finished=false;
      if(leg.type==="line") {
        const c=Math.cos(leg.a), s=Math.sin(leg.a);
        d=(unit.x-leg.ax)*c+(unit.y-leg.ay)*s;
        const lat=-(unit.x-leg.ax)*s+(unit.y-leg.ay)*c;
        // Join the line on a shallow angle: the further off it, the further ahead the aim.
        const lead=clamp(Math.abs(lat)*1.5,Math.max(10,unit.speed*.9),55);
        tx=leg.ax+c*(d+lead); ty=leg.ay+s*(d+lead);
        z=leg.z(d,lat);
        leg.act?.(d,dt,lat);
        if(leg.scoop && !leg.begun) {
          if(d>-2 && Math.abs(lat)<5) leg.begun=true;
          else if(d>6) {
            // Went past without lining up: come back round on a long approach, once.
            route.length=0; unit.scooping=false;
            planLane(leg.lane,true);
            return;
          }
        }
        if(leg.tries!==undefined && !leg.begun) {
          if(d>-HALF-70 && d<-HALF+10 && Math.abs(lat)<9) leg.begun=true;
          else if(d>-HALF-60 && leg.tries<3) {
            // Missed the approach: go round again, wider.
            route.length=0;
            planLand(leg.tries+1);
            route.unshift(point(onRunway(HALF+240).x,onRunway(HALF+240).y,cruise(),CRUISE));
            return;
          }
        }
        finished=d>=leg.s1;
      } else {
        tx=leg.x; ty=leg.y; z=leg.z;
        const gap=Math.hypot(tx-unit.x,ty-unit.y);
        const ahead=(tx-unit.x)*Math.cos(unit.angle)+(ty-unit.y)*Math.sin(unit.angle);
        finished=gap<Math.max(7,unit.speed/TURN) || ahead<0 && gap<40;
      }
      // Never fly through a roof: climb early enough for whatever lies ahead.
      // (Not while skimming the sea, nor on the final approach to the runway.)
      const skimming=leg.scoop && d>-4 && d<SKIM_END+2;
      if(!leg.noClear && !unit.scooping && !skimming) {
        const look=leg.type==="line" && d<0 ? Math.max(0,Math.min(44,-d-3)) : 44;
        const top=roofAhead(unit.x,unit.y,unit.angle,0,look);
        if(top>0) z=Math.max(z,top+MARGIN);
      }
      leg.turn=(leg.turn||0)+move(dt,tx,ty,z,leg.speed);
      // A leg that has turned the aircraft right round more than once is abandoned.
      if(!finished && leg.turn>(leg.type==="line"?3.4:2.4)*Math.PI) finished=true;
      if(finished) { route.shift(); leg.done?.(); }
    }

    // --- On the ground ------------------------------------------------------
    function taxi(dt,next) {
      const path=taxiPath, left=path.length-path.s;
      // Gentle on the throttle, slow for the bends and for the stop.
      const want=clamp(2+left*.9,0,Math.min(5.6,.9+path.s*1.6+1.6));
      unit.speed=ease(unit.speed,Math.max(next==="parked"?.8:2.6,want),dt*2.4);
      path.s=Math.min(path.length,path.s+unit.speed*dt);
      const pose=along(path,path.s);
      unit.x=pose.x; unit.y=pose.y;
      const err=wrap(pose.angle-unit.angle);
      unit.angle+=clamp(err,-2.6*dt,2.6*dt);
      unit.bank=0; unit.pitch=0; unit.z=0; unit.gear=1;
      if(path.s<path.length-.05) return;
      taxiPath=null;
      if(next==="parked") { reset(); cooldown=14; }
      else { unit.state=next; unit.travel=0; unit.speed=Math.max(2.4,Math.min(unit.speed,4)); }
    }

    // The roll toward the west end of the runway, as the airliner does it.
    function takeoff(dt) {
      unit.speed=Math.min(21,unit.speed+dt*8.5);
      const dx=Math.cos(HEAD), dy=Math.sin(HEAD);
      const along_=(unit.x-runway.x)*dx+(unit.y-runway.y)*dy;
      const lateral=-(unit.x-runway.x)*dy+(unit.y-runway.y)*dx;
      const nudge=ease(lateral,0,dt*1.5)-lateral;
      unit.x+=dx*unit.speed*dt-dy*nudge; unit.y+=dy*unit.speed*dt+dx*nudge;
      unit.angle+=clamp(wrap(HEAD-unit.angle),-2.2*dt,2.2*dt);
      unit.travel+=unit.speed*dt;
      const rotate=unit.speed>15.5 && unit.travel>13;
      unit.pitch=ease(unit.pitch,rotate?.2:0,dt*2.2);
      if(rotate && unit.pitch>.1) unit.z+=dt*unit.speed*.2;
      if(unit.z>2.2) unit.gear=Math.max(0,unit.gear-dt*1.1);
      if(unit.z>7 || along_<-HALF-6 && unit.z>2) {
        unit.state="fly";
        route=[];
        planLane(mission.lane);
      }
    }

    // The roll out after touchdown, stopping where the connector leaves the runway.
    function rollout(dt) {
      const dx=Math.cos(HEAD), dy=Math.sin(HEAD);
      const u=(unit.x-runway.x)*rc+(unit.y-runway.y)*rs, left=Math.max(.5,u-STOP);
      unit.speed=Math.max(0,unit.speed-dt*Math.max(2.2,unit.speed*unit.speed/(2*left)));
      const across=-(unit.x-runway.x)*rs+(unit.y-runway.y)*rc;
      const slip=ease(across,0,dt*2.5), s=u-unit.speed*dt, p=onRunway(s,slip);
      unit.x=p.x; unit.y=p.y; unit.angle+=clamp(wrap(HEAD-unit.angle),-3*dt,3*dt);
      unit.z=0; unit.pitch=ease(unit.pitch,0,dt*3); unit.bank=ease(unit.bank,0,dt*3);
      unit.gear=1; unit.probe=0;
      if(unit.speed<.35) {
        unit.state="taxiin"; unit.speed=0;
        taxiPath=Object.assign(curve([{x:unit.x,y:unit.y},...BACKP.slice(1)]),{s:0});
      }
    }

    function step(dt,area,{calm=false,avoid=()=>[],hold=false}={}) {
      stepWater(dt,area,calm);
      if(unit.state==="parked") {
        cooldown-=dt;
        if(cooldown>0 || hold || !scan?.done || !hscan.done) return;
        if(clock-lastLaunch<16 || groundBusy(plane)) return;
        const spot=target(area,plane);
        if(!spot) return;
        const takeOff=onRunway(-HALF-36);
        const lane=pickLane(spot,avoid(),{x:takeOff.x,y:takeOff.y,angle:HEAD},otherLanes(plane));
        if(!lane) { cooldown=25; return; }
        mission={sorties:0,max:3,lane,avoid,spot};
        lastLaunch=clock;
        unit.tank=0; unit.state="taxi"; unit.speed=0;
        taxiPath=Object.assign(curve(OUTP),{s:0});
      } else if(unit.state==="taxi") taxi(dt,"takeoff");
      else if(unit.state==="takeoff") takeoff(dt);
      else if(unit.state==="fly") follow(dt);
      else if(unit.state==="rollout") rollout(dt);
      else if(unit.state==="taxiin") taxi(dt,"parked");
    }

    return Object.assign(plane,{reset,step});
  }
  for(let slot=0;slot<STANDS.length;slot++) planes.push(makePlane(slot));
  const units=planes.map(p=>p.unit);

  function step(dt,area,options={}) {
    if(area!==Split) return;
    clock+=dt;
    if(!scan?.done) scanSome(area);
    if(!hscan.done) scanHeights(area,options.heightOf);
    for(const plane of planes) plane.step(dt,area,options);
  }
  function reset() {
    lastLaunch=-99;
    for(const plane of planes) plane.reset();
  }

  // --- Art ------------------------------------------------------------------
  const mat=color=>({color,texture:"fine",sculpture:true});
  const white=mat([250,204,32]), pure=mat([240,242,240]), red=mat([204,40,36]), dark=mat([34,40,48]), glass=mat([46,100,140]);
  const glint=mat([128,196,220]), steel=mat([150,158,164]), grey=mat([112,121,128]);
  const blade=mat([28,32,36]), tip=mat([238,196,58]), echo=mat([76,92,106]);
  const green=mat([110,238,150]), lamp=mat([255,96,84]), cream=mat([214,160,24]);
  const profile=[[0,0],[.7,.1],[1,.45],[.85,.9],[.35,1],[-.35,1],[-.85,.9],[-1,.45],[-.7,.1]];

  function frame({x,y,z,angle,bank=0,pitch=0}) {
    const c=Math.cos(angle), s=Math.sin(angle), r=Math.cos(bank), b=Math.sin(bank);
    const p=Math.cos(pitch), q=Math.sin(pitch), pivot=1;
    return (u,v,h)=>{
      const across=v*r-(h-pivot)*b, height=v*b+(h-pivot)*r;
      const along=u*p-height*q;
      return [x+c*along-s*across,y+s*along+c*across,z+pivot+u*q+height*p];
    };
  }

  // CL-215: 19.8 m long, 28.6 m across, 8.9 m high, two piston radials. At about
  // 3 m to the tile that is 6.6 × 9.5 × 3. The tail is conventional (no T-tail).
  function model(u,now,calm) {
    const mesh=[];
    const place=frame({x:u.x,y:u.y,z:u.z+u.gear*GEAR,angle:u.angle,bank:u.bank*(calm?.45:1),pitch:u.pitch*(calm?.6:1)});
    const at=(a,v,h)=>place(a*K,v*K,h*K);     // everything below is drawn at full CL-215 size
    const skin=(points,m)=>{
      const v=points.map(p=>at(...p));
      surface(mesh,v,m); surface(mesh,[...v].reverse(),m);
    };
    const slab=(outline,shift,top,under=top)=>{
      const low=outline.map(([a,b,c])=>[a+shift[0],b+shift[1],c+shift[2]]);
      skin(outline,top); skin(low,under);
      for(let i=0;i<outline.length;i++) {
        const j=(i+1)%outline.length;
        skin([outline[i],outline[j],low[j],low[i]],top);
      }
    };
    const loft=(sections,upper,lower=upper,v0=0,split=true)=>{
      const rings=sections.map(([a,w,lo,hi])=>profile.map(([f,t])=>[a,v0+w*f,lo+(hi-lo)*t]));
      for(let j=1;j<rings.length;j++) for(let i=0;i<profile.length;i++) {
        const k=(i+1)%profile.length, low=i<2 || i>6;
        skin([rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]],low && split?lower:upper);
      }
    };
    const box=(a,v,h,w,d,l,m)=>{
      const foot=[[a-w/2,v-d/2,h],[a+w/2,v-d/2,h],[a+w/2,v+d/2,h],[a-w/2,v+d/2,h]];
      const top=foot.map(([x,y,z])=>[x,y,z+l]);
      skin(top,m); skin(foot,m);
      for(let i=0;i<4;i++) skin([foot[i],foot[(i+1)%4],top[(i+1)%4],top[i]],m);
    };
    // Deep flying-boat hull: red below the waterline stripe, white above, tail swept up.
    loft([[3.05,.05,.46,.7],[2.85,.26,.3,.98],[2.4,.4,.12,1.16],[1.8,.46,.03,1.2],[.8,.48,0,1.1],
      [-.4,.48,0,1.06],[-1.4,.44,.06,1.0],[-2.4,.34,.28,.95],[-3.2,.2,.52,.9],[-3.7,.07,.65,.86]],white,red);
    // The raised flight deck with its big square windows.
    loft([[2.7,.16,.8,.98],[2.4,.34,.92,1.28],[1.95,.38,1.0,1.3],[1.5,.3,1.04,1.22]],glass,glass,0,false);
    for(const side of [-1,1]) {
      skin([[2.62,side*.3,1.0],[2.2,side*.4,1.06],[2.2,side*.4,1.24],[2.62,side*.3,1.1]],glint);
      skin([[2.1,side*.41,1.06],[1.7,side*.38,1.06],[1.7,side*.37,1.2],[2.1,side*.4,1.24]],glint);
      for(let i=0;i<3;i++) skin([[.9-i*.5,side*.485,.62],[.62-i*.5,side*.485,.62],[.62-i*.5,side*.485,.82],[.9-i*.5,side*.485,.82]],dark);
    }
    for(const side of [-1,1]) {
      const P=(a,v,h)=>[a,side*v,h];
      // Straight high wing, constant chord, red tips; floats on struts.
      slab([P(.8,.05,1.22),P(.8,4.75,1.22),P(-.4,4.75,1.22),P(-.4,.05,1.22)],[0,0,-.14],white,cream);
      slab([P(.8,4.0,1.224),P(.8,4.75,1.224),P(-.4,4.75,1.224),P(-.4,4.0,1.224)],[0,0,-.145],red,red);
      loft([[.5,.05,.5,.62],[.3,.11,.46,.78],[-.35,.11,.46,.78],[-.6,.05,.5,.64]],white,red,side*4.0);
      box(.15,side*4.0,.74,.05,.05,.35,steel); box(-.15,side*4.0,.74,.05,.05,.35,steel);
      skin([P(.1,4.78,1.12),P(-.1,4.78,1.12),P(-.1,4.78,1.26),P(.1,4.78,1.26)],side<0?lamp:green);
      // Radial engine in a round cowling, three-bladed propeller.
      loft([[1.5,.25,1.03,1.52],[1.1,.27,1.01,1.56],[.2,.24,1.04,1.5],[-.8,.17,1.1,1.38],[-1.35,.05,1.16,1.28]],white,white,side*1.45,false);
      loft([[1.66,.17,1.12,1.44],[1.55,.24,1.04,1.52],[1.2,.27,1.01,1.55]],red,red,side*1.45,false);
      const hub=[1.69,side*1.45,1.28];
      skin([[1.665,side*1.45-.16,1.28],[1.665,side*1.45-.11,1.39],[1.665,side*1.45+.11,1.39],[1.665,side*1.45+.16,1.28],
        [1.665,side*1.45+.11,1.17],[1.665,side*1.45-.11,1.17]],dark);
      box(1.74,side*1.45,1.22,.14,.14,.12,steel);
      for(const dy of [-.2,.2]) box(.35,side*1.45+dy*1.7,1.0,.1,.04,.12,dark);
      const spin=!calm && u.state!=="parked"?now*34:.5+(side<0?.4:0);
      for(let i=0;i<3;i++) {
        const a=spin+i*Math.PI*2/3, cs=Math.cos(a), sn=Math.sin(a);
        const w=(l,t)=>[1.78,side*1.45+l*cs-t*sn,1.28+l*sn+t*cs];
        skin([w(.07,-.04),w(.58,-.05),w(.6,.03),w(.08,.05)],blade);
        skin([w(.5,-.05),w(.58,-.05),w(.6,.03),w(.52,.035)],tip);
        if(!calm && u.state!=="parked") {
          const e=a-.5;
          skin([w(.3,0),[1.78,side*1.45+.57*Math.cos(e),1.28+.57*Math.sin(e)],[1.78,side*1.45+.58*Math.cos(e-.12),1.28+.58*Math.sin(e-.12)],w(.3,.03)],echo);
        }
      }
      // Tailplane on the fuselage, just above the hull.
      slab([P(-2.9,.07,1.32),P(-3.12,1.75,1.36),P(-3.6,1.75,1.36),P(-3.62,.07,1.32)],[0,0,-.07],white,cream);
      skin([P(-3.3,1.1,1.37),P(-3.6,1.1,1.37),P(-3.6,1.75,1.37),P(-3.3,1.75,1.37)],red);
    }
    // Tall fin with the Croatian chequered shield and a red cap.
    slab([[-2.2,0,.98],[-3.7,0,.93],[-3.5,0,2.96],[-2.78,0,2.96]],[0,-.09,0],white,white);
    slab([[-3.0,0,2.7],[-3.52,0,2.7],[-3.5,0,2.96],[-2.78,0,2.96]],[0,-.091,0],red,red);
    for(const side of [-1,1]) {
      const v=side*.047;
      for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
        const a0=-2.95-i*.1, h0=1.9+j*.1;
        skin([[a0,v,h0],[a0-.1,v,h0],[a0-.1,v,h0+.1],[a0,v,h0+.1]],(i+j)%2?pure:red);
      }
    }
    // Undercarriage, scoop probes and a beacon.
    if(u.gear>.02) {
      const g=u.gear, foot=-GEAR/K*g;
      box(2.1,0,foot+.1,.1,.1,GEAR/K*g+.2,steel); box(2.1,0,foot,.16,.3,.18,dark);
      for(const side of [-1,1]) {
        box(-.1,side*.56,foot+.1,.12,.1,GEAR/K*g+.2,steel); box(-.1,side*.6,foot,.36,.14,.2,dark);
      }
    }
    // Belly doors, hinged along the keel, swing open over the fire.
    if(u.doors>.03) {
      const th=u.doors*1.15;
      for(const side of [-1,1]) {
        const out=.17+.32*Math.sin(th), drop=.02-.32*Math.cos(th)+.32;
        skin([[.6,side*.17,.02],[-.3,side*.17,.02],[-.3,side*out,drop-.32+.02],[.6,side*out,drop-.32+.02]],red);
      }
    }
    if(u.probe>.05) for(const side of [-1,1]) box(.2,side*.26,-.34*u.probe,.1,.07,.34*u.probe,steel);
    if(Math.sin(now*9)>.2) box(-.6,0,1.0,.1,.1,.07,lamp);
    return mesh;
  }

  // --- Effects --------------------------------------------------------------
  function glyphs(area,now,{sign,onScreen,calm}) {
    if(area!==Split) return;
    for(const {unit,wakes,parcels,splashes} of planes) glyphsOf(unit,wakes,parcels,splashes,now,{sign,onScreen,calm});
  }
  function glyphsOf(unit,wakes,parcels,splashes,now,{sign,onScreen,calm}) {
    const wet=[0xe9f8ff,0xbfe6f8,0x8ccbec,0x5aa6de];
    for(const w of wakes) {
      if(!onScreen(w)) continue;
      const fade=1-w.age/2.6, c=Math.cos(w.a), s=Math.sin(w.a);
      const spread=.5+w.age*.95;
      for(let k=-1;k<=1;k++) {
        if(noise(k+3,w.seed,w.age*10|0)>fade+.1) continue;
        const v=k*spread;
        sign(w.x-c*w.age*.5-s*v,w.y-s*w.age*.5+c*v,.2,k?"'":":",fade>.5?wet[k?1:0]:wet[k?2:1]);
      }
    }
    if(unit.scooping && onScreen(unit)) {
      const c=Math.cos(unit.angle), s=Math.sin(unit.angle), tick=Math.floor(clock*22);
      const n=calm?6:26;
      for(let i=0;i<n;i++) {
        const back=.4+noise(i,tick,5)*3.2, side=(noise(i,tick,6)-.5)*2*(.7+back*.55);
        const high=noise(i,tick,7)*(.9-back*.16);
        sign(unit.x-c*back-s*side,unit.y-s*back+c*side,.22+Math.max(0,high),i%3?".":"*",wet[i%3]);
      }
      for(const side of [-1,1]) for(let i=0;i<6;i++) {
        const k=i/5, v=side*(.7+k*1.5);
        sign(unit.x+c*(1.6-k*2.4)-s*v,unit.y+s*(1.6-k*2.4)+c*v,.24+noise(i,tick,8)*.5*(1-k),k<.4?"*":"o",wet[k<.5?0:1]);
      }
    }
    for(const p of parcels) {
      if(!onScreen(p)) continue;
      const mist=Math.min(1,p.age*.9);
      sign(p.x,p.y,p.z,"@",0xf2fbff);
      for(let i=1;i<=3;i++) {
        const j=noise(p.seed,i,p.age*14|0)-.5;
        sign(p.x-p.vx*.02*i+j*mist,p.y-p.vy*.02*i+j*mist*.6,p.z+.32*i,i<3?"o":".",i<2?0xd6f0fc:0x9fd2ee);
      }
      if(mist>.25) sign(p.x+(noise(p.seed,3,7)-.5)*mist,p.y+(noise(p.seed,4,7)-.5)*mist,p.z+.1,":",0x8fc7e8);
    }
    for(const sp of splashes) {
      if(!onScreen(sp)) continue;
      const k=sp.age/.7;
      for(let i=0;i<9;i++) {
        const a=i*.7+noise(sp.seed,i,2)*1.6, r=.15+k*(.7+noise(sp.seed,i,3)*.5);
        sign(sp.x+Math.cos(a)*r,sp.y+Math.sin(a)*r,.25+(sp.z??.25)-.25+Math.sin(k*Math.PI)*.6,k<.4?"*":".",k<.5?0xf0faff:0x9bd0ec);
      }
    }
  }


  reset();
  return {units,unit:units[0],reset,step,model,glyphs,roofAt:(x,y)=>roof(cellKey(x,y)),
    get busy(){return units.some(u=>u.state!=="parked");}, get visible(){return true;}};
})();
