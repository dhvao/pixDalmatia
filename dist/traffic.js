"use strict";

// Each route is also stamped into the street plan. Round the corners so the
// body follows the bend continuously, including when it crosses the loop seam.
const Traffic=(()=>{
  const services={
    police:{name:"Police car",length:2.24,width:1,cruise:4.25},
    ambulance:{name:"Ambulance",length:3.25,width:1.18,cruise:4.7},
    fire:{name:"Fire engine",length:3.82,width:1.24,cruise:3.55}
  };
  const civilian={
    rover:{name:"4×4",length:2.72,width:1.25,cruise:3.65,paint:"olive"},
    hatch:{name:"Hatchback",length:1.98,width:.93,cruise:4.25,paint:"lagoon"},
    wagon:{name:"Estate",length:2.55,width:1.02,cruise:4.7,paint:"ivory"},
    pickup:{name:"Pickup",length:2.84,width:1.16,cruise:3.9,paint:"ochre"},
    coupe:{name:"Coupé",length:2.30,width:1.02,cruise:4.8,paint:"oxblood"}
  };
  const routes=[
    // The Spinut bus leaves the road for the station between the corner house
    // and Prima: down the west side, round, and back out. A third number on a
    // point is the radius of that corner.
    {line:[[-13,-45],[10,-45],[20,-49],[34,-49],[34,-14],[22,-12.2],[22,4.4,1.6],[25.6,4.4,1.6],
      [25.6,-12.2],[-8,-13],[-13,-18]],
      vehicle:"bus",length:4.35,width:1.23,speed:3.55,start:2,stops:[6.5,42,109,149]},
    {line:[[42,-31],[72,-39],[105,-41],[104,-55],[76,-52],[49,-52],[47,-46],[45,-36]],
      vehicle:"hatch",...civilian.hatch,speed:civilian.hatch.cruise,start:36},
    {line:[[108,-41],[148,-41],[151,-24],[148,-8],[114,-11],[107,-16]],
      vehicle:"wagon",...civilian.wagon,speed:civilian.wagon.cruise,start:71},
    {line:[[202,-13],[211,-16],[230,-17],[229,13],[209,14],[202,11]],
      vehicle:"delivery",length:3.52,width:1.19,speed:3.55,start:32},
    ...Kastela.traffic
  ];
  const lines=routes.map(({line})=>line);
  // Extra traffic shares the existing streets, staggered along each loop.
  for (const [vehicle,route,start] of [
    ["police",1,77],["wagon",2,22],["fire",3,86],
    ["pickup",6,65],["coupe",5,169],["rover",4,48]
  ]) {
    const {length,width,cruise:speed,paint}=services[vehicle] ?? civilian[vehicle];
    routes.push({vehicle,line:routes[route].line,length,width,speed,start,paint,lights:Boolean(services[vehicle])});
  }
  // The yellow Promet buses: more of them, round the same loops, each
  // pausing at the stops of its line. `busLines` is route index → stop
  // distances; neighbourhoods.js puts a shelter at each one.
  const busLines={0:[6.5,42,109,149],2:[20,90],3:[20,68]};
  for (const [route,start] of [[0,82],[2,6],[2,108],[3,52]]) {
    routes.push({...routes[0],line:routes[route].line,start,stops:busLines[route]});
  }
  function track(points) {
    const path=[], ends=[];
    function append(x,y) {
      const prev=path[path.length-1];
      ends.push(prev?ends[ends.length-1]+Math.hypot(x-prev.x,y-prev.y):0);
      path.push({x,y});
    }
    function toward(a,b,d) {
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      return [a[0]+d*(b[0]-a[0])/len,a[1]+d*(b[1]-a[1])/len];
    }
    // Two corners closer together than their radii would overrun one another,
    // and the route would double back on itself: they share the straight.
    const count=points.length, radii=points.map(p=>p[2] ?? 2.6);
    const limits=radii.slice();
    for(let i=0;i<count;i++) {
      const j=(i+1)%count, run=Math.hypot(points[j][0]-points[i][0],points[j][1]-points[i][1]);
      const share=Math.min(1,run*.98/(radii[i]+radii[j]));
      limits[i]=Math.min(limits[i],radii[i]*share);
      limits[j]=Math.min(limits[j],radii[j]*share);
    }
    for(const [i,p] of points.entries()) {
      const radius=limits[i];
      const a=toward(p,points[(i+points.length-1)%points.length],radius);
      const b=toward(p,points[(i+1)%points.length],radius);
      for(let j=0;j<=8;j++) {
        const t=j/8,s=1-t;
        append(s*s*a[0]+2*s*t*p[0]+t*t*b[0],s*s*a[1]+2*s*t*p[1]+t*t*b[1]);
      }
    }
    append(path[0].x,path[0].y);
    const length=ends[ends.length-1];
    function pose(distance) {
      const d=distance%length, i=ends.findIndex(end=>end>d);
      const a=path[i-1],b=path[i],span=ends[i]-ends[i-1],t=(d-ends[i-1])/span;
      const ux=(b.x-a.x)/span,uy=(b.y-a.y)/span;
      return {x:a.x+t*(b.x-a.x)-uy*.42,y:a.y+t*(b.y-a.y)+ux*.42,angle:Math.atan2(uy,ux)};
    }
    return {length,pose};
  }
  // The loops are planned on the original map and driven on the widened one,
  // so distances along them are carried over to the same spot on the ground.
  const planned=routes.map(({line})=>track(line));
  const streetTracks=new Map(lines.map(line=>[line,track(Stretch.line(line))]));
  const tracks=routes.map(({line})=>streetTracks.get(line));
  function carry(route,distance) {
    const from=planned[route].pose(distance), y=Stretch.y(from.y), to=tracks[route];
    let best=0, gap=Infinity;
    for(let d=0;d<to.length;d+=.05) {
      const p=to.pose(d), off=Math.hypot(p.x-from.x,p.y-y)+(Math.cos(p.angle-from.angle)<0?50:0);
      if(off<gap) { gap=off; best=d; }
    }
    return best;
  }
  for(const [i,route] of routes.entries()) {
    route.start=carry(i,route.start);
    if(route.stops) route.stops=route.stops.map(d=>carry(i,d));
  }
  // Route index, distance along the loop, and phase offset in seconds.
  const signalStops=[
    [0,81,13], // Spinut
    [1,27,0],
    [2,29,5],
    [3,40,10],
    [4,34,7],  // Split Airport
    [5,59,6], // Kastela
    [6,39,2]   // Solin
  ];
  for(const signal of signalStops) signal[1]=carry(signal[0],signal[1]);
  function bodyDistanceSquared(actor,point) {
    const dx=point.x-actor.x,dy=point.y-actor.y,cs=Math.cos(actor.angle),sn=Math.sin(actor.angle);
    const u=Math.max(0,Math.abs(dx*cs+dy*sn)-actor.length/2);
    const v=Math.max(0,Math.abs(dy*cs-dx*sn)-actor.width/2);
    return u*u+v*v;
  }
  // Compare the swept boot position with the oriented body in the vehicle's
  // moving frame. Substeps also cover the changing heading through a corner.
  function touches(actor,point) {
    return bodyDistanceSquared(actor,point)<=.24*.24;
  }
  // Project both rectangles onto their four edge normals. This keeps the
  // bumpers and corners clear even while turning between a kerb and traffic.
  // Separating-axis test for two oriented boxes. Called for every probe against
  // every vehicle each frame, so it allocates nothing and first rejects pairs
  // whose bounding circles are apart (such boxes always have a separating axis).
  function overlap(a,b) {
    const dx=b.x-a.x,dy=b.y-a.y;
    if(Math.hypot(dx,dy)>(Math.hypot(a.length,a.width)+Math.hypot(b.length,b.width))/2) return false;
    return !separates(a,b,dx,dy,a.angle) && !separates(a,b,dx,dy,a.angle+Math.PI/2) &&
      !separates(a,b,dx,dy,b.angle) && !separates(a,b,dx,dy,b.angle+Math.PI/2);
  }
  function separates(a,b,dx,dy,axis) {
    const ra=(Math.abs(Math.cos(a.angle-axis))*a.length+Math.abs(Math.sin(a.angle-axis))*a.width)/2;
    const rb=(Math.abs(Math.cos(b.angle-axis))*b.length+Math.abs(Math.sin(b.angle-axis))*b.width)/2;
    return Math.abs(dx*Math.cos(axis)+dy*Math.sin(axis))>=ra+rb-1e-7;
  }
  const groundOpen=(area,x,y)=>area.walkable(x,y) && !Demolition.blocksVehicles(area,x,y);
  function blockedBody(body,open,tiles=null) {
    const radius=Math.hypot(body.length,body.width)/2;
    for(let y=Math.floor(body.y-radius);y<=Math.floor(body.y+radius);y++)
      for(let x=Math.floor(body.x-radius);x<=Math.floor(body.x+radius);x++) {
        if(open(x,y) || !overlap(body,{x:x+.5,y:y+.5,length:1,width:1,angle:0})) continue;
        if(!tiles) return true;
        tiles.push([x,y]);
      }
    return Boolean(tiles?.length);
  }
  function driving(area) {
    const parking=[
      ["rover",24.5,-15.3],["hatch",71.5,-13.5],["wagon",112.5,-9.5],
      ["pickup",84.5,-85.5],["coupe",219.5,-43.8]
    ].map(([vehicle,x,y])=>({vehicle,...civilian[vehicle],x,y}));
    // The tank waits in the bunker (bunker.js) until its lift brings it up.
    parking.push({vehicle:"tank",...Bunker.spec,x:Bunker.bay.x,y:Bunker.bay.y,angle:Bunker.bay.angle,stowed:true});
    const vehicles=parking.map(spec=>({...spec,drivable:true}));
    let car=vehicles[0], radius;
    // A tank goes anywhere a person can walk, over rubble, and through trees,
    // lamp posts and small props, which it flattens (game.js).
    const ground=(x,y)=>car.tank ? area.walkable(x,y) || Demolition.crushable(area,x,y) : groundOpen(area,x,y);
    const ignores=v=>car.tank && (v.wrecked || v.stowed);
    function select(vehicle) {
      car=vehicle;
      radius=Math.hypot(car.length,car.width)/2;
      turnCells.clear();
    }
    function park(v,home,point=home,finish={paint:home.paint,wheels:"alloy",stripe:false,rack:false}) {
      Object.assign(v,home,point,healthy(),{
        angle:home.angle ?? 0,speed:0,occupied:false,route:[],avoidWait:0,bump:null,
        reload:0,recoil:0,flash:0,rockV:0,finish
      });
    }
    function reset() {
      vehicles.forEach((v,i)=>park(v,parking[i]));
      select(vehicles[0]);
    }
    function replace(v,now,obstacles,player) {
      if(!replacementDue(v,now)) return false;
      const home=parking[vehicles.indexOf(v)];
      if(v.tank) {
        park(v,home,home,v.finish);
        return true;
      }
      const point=nearbySpawn(v,home,(x,y)=>groundOpen(area,x,y),obstacles,player);
      if(!point) return false;
      park(v,home,point,v.finish);
      return true;
    }
    function fits(p,traffic) {
      if(blockedBody(p,ground)) return false;
      return !traffic.some(v=>v!==car && !ignores(v) && overlap(p,v));
    }
    // The solid tiles under a body that does not fit: what the bumper hit.
    function blockedTiles(p) {
      const tiles=[];
      blockedBody(p,ground,tiles);
      return tiles;
    }
    function bump(next,speed,traffic) {
      const other=traffic.find(v=>v!==car && !ignores(v) && overlap(next,v));
      const tiles=blockedTiles(next);
      if (!other && !tiles.length) return;
      const dir=Math.sign(speed), ahead=dir*car.length/2;
      const closing=other ? Math.max(0,Math.abs(speed)-(other.roadSpeed ?? other.speed ?? 0)*Math.cos(car.angle-other.angle)*dir) : Math.abs(speed);
      car.bump={vehicle:car,other,speed:closing,tiles,x:next.x+Math.cos(next.angle)*ahead,y:next.y+Math.sin(next.angle)*ahead};
    }
    function doors(traffic=[],vehicle=car) {
      const cs=Math.cos(vehicle.angle),sn=Math.sin(vehicle.angle);
      const points=[];
      for(const side of [-1,1]) for(const u of [.24,-.65]) {
        const offset=side*(vehicle.width/2+.43);
        const p={x:vehicle.x+cs*u-sn*offset,y:vehicle.y+sn*u+cs*offset};
        if(area.canTravel(vehicle,p) && !traffic.some(v=>v!==vehicle && touches(v,p))) points.push(p);
      }
      return points;
    }
    function nearby(player,preferred=null) {
      if (car.occupied || (preferred && !vehicles.includes(preferred))) return null;
      const candidates=preferred?[preferred]:vehicles;
      let nearest=null, distance=2.35;
      for (const vehicle of candidates) {
        const d=Math.hypot(player.x-vehicle.x,player.y-vehicle.y);
        if (!vehicle.wrecked && !vehicle.stowed && d<(vehicle.tank?3.2:distance) && area.canTravel(player,vehicle)) {
          nearest=vehicle;
          distance=d;
        }
      }
      return nearest;
    }
    function enter(player,preferred) {
      const vehicle=nearby(player,preferred);
      if (!vehicle) return false;
      select(vehicle);
      car.occupied=true;
      Object.assign(player,{x:car.x,y:car.y});
      return true;
    }
    function leave(player,traffic) {
      if(!car.occupied) return false;
      const door=doors(traffic)[0];
      if(!door) return false;
      car.speed=0; car.route=[]; car.occupied=false; Object.assign(player,door); return true;
    }
    // Reserve room at turns. Straight legs can use narrower ground if the
    // car's oriented footprint clears the whole way.
    const turnCells=new Map();
    function canTurnFreely(p) {
      for(let y=Math.floor(p.y-radius);y<=Math.floor(p.y+radius);y++)
        for(let x=Math.floor(p.x-radius);x<=Math.floor(p.x+radius);x++) {
          if(ground(x,y)) continue;
          const dx=Math.max(x-p.x,0,p.x-x-1),dy=Math.max(y-p.y,0,p.y-y-1);
          if(dx*dx+dy*dy<radius*radius) return false;
        }
      return true;
    }
    function turnCell(x,y) {
      if(!ground(x,y)) return false;
      const id=y*area.width+x;
      if(!turnCells.has(id)) turnCells.set(id,canTurnFreely({x:x+.5,y:y+.5}));
      return turnCells.get(id);
    }
    function nearestTurn(goal,reach,usable) {
      let best=null,nearest=reach;
      for(let y=Math.floor(goal.y-reach);y<=goal.y+reach;y++)
        for(let x=Math.floor(goal.x-reach);x<=goal.x+reach;x++) {
          const point={x:x+.5,y:y+.5};
          const gap=Math.hypot(point.x-goal.x,point.y-goal.y);
          if(gap<=nearest && turnCell(x,y) && usable(point)) {best=point;nearest=gap;}
        }
      return best;
    }
    function clearLeg(a,b,free,spacing=.25) {
      const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/spacing));
      for(let i=1;i<=steps;i++)
        if(!free({x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps})) return false;
      return true;
    }
    const headingError=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
    function clearStraight(from,to,obstacles,heading=from.angle) {
      if(Math.hypot(to.x-from.x,to.y-from.y)<.025) return true;
      const angle=Math.atan2(to.y-from.y,to.x-from.x);
      const delta=headingError(heading,angle);
      const steps=Math.max(1,Math.ceil(Math.abs(delta)*radius/.12));
      for(let i=1;i<=steps;i++) {
        if(!fits({...car,...from,angle:heading+i*delta/steps},obstacles)) return false;
      }
      return clearLeg(from,to,p=>fits({...car,...p,angle},obstacles),.12);
    }
    function driveTo(point,landmark=false,obstacles=[]) {
      if(!car.occupied || !point) return false;
      const open=ground(Math.floor(point.x),Math.floor(point.y));
      if(!open && !landmark) return false;
      if(open && clearStraight(car,point,obstacles)) {car.route=[point];return true;}
      const trafficFree=p=>obstacles.every(v=>{
        const dx=p.x-v.x,dy=p.y-v.y,cs=Math.cos(v.angle),sn=Math.sin(v.angle);
        const u=Math.max(0,Math.abs(dx*cs+dy*sn)-v.length/2);
        const n=Math.max(0,Math.abs(dy*cs-dx*sn)-v.width/2);
        return u*u+n*n>=radius*radius;
      });
      const free=p=>canTurnFreely(p) && trafficFree(p);
      const walkable=(x,y)=>turnCell(x,y) && trafficFree({x:x+.5,y:y+.5});
      const reach=landmark?12:2.6;
      const pointFree=free(point);
      const approach=open && !pointFree ? nearestTurn(point,reach,p=>
        trafficFree(p) && clearStraight(p,point,obstacles,Math.atan2(point.y-p.y,point.x-p.x))) : null;
      const goal=approach || (pointFree?point:nearestTurn(point,reach,trafficFree));
      if(!goal) return false;
      if(clearStraight(car,goal,obstacles)) {car.route=approach?[goal,point]:[goal];return true;}
      const start=nearestTurn(car,3,p=>trafficFree(p) && clearStraight(car,p,obstacles));
      const end=nearestTurn(goal,2,p=>trafficFree(p) && clearLeg(p,goal,free));
      if(!start || !end) return false;
      const route=World.routeOn({width:area.width,walkable},start,Math.floor(end.x),Math.floor(end.y));
      if(!route) return false;
      const points=[...route,goal], turns=[];
      if(Math.hypot(start.x-car.x,start.y-car.y)>.025) turns.push(start);
      let anchor=start;
      for(let i=0;i<points.length;) {
        let j=i;
        while(j+1<points.length && clearLeg(anchor,points[j+1],free)) j++;
        if(Math.hypot(points[j].x-anchor.x,points[j].y-anchor.y)>.025) turns.push(points[j]);
        anchor=points[j]; i=j+1;
      }
      if(approach) turns.push(point);
      car.route=turns; return true;
    }
    function followRoute(dt,traffic) {
      const target=car.route[0], dx=target.x-car.x,dy=target.y-car.y, gap=Math.hypot(dx,dy);
      if(gap<.025) {car.route.shift(); if(!car.route.length) car.speed=0;return;}
      const desired=Math.atan2(dy,dx), error=headingError(car.angle,desired);
      const turn=Math.max(-5.6*dt,Math.min(5.6*dt,error));
      const speed=Math.min(car.tank?5.2:9.5,Math.max(1.3,Math.sqrt(30*gap)),Math.max(0,car.speed)+(car.tank?7:17)*dt);
      const travel=Math.abs(error)>.001?0:Math.min(speed*dt,gap);
      car.avoidWait=Math.max(0,car.avoidWait-dt);
      // Look past the bumper while there is still room to turn around a
      // stopped bus or an oncoming car. Recheck if the traffic keeps moving.
      const look=Math.min(gap,1.75);
      const ahead={...car,x:car.x+dx/gap*look,y:car.y+dy/gap*look,angle:desired};
      if(!car.avoidWait && traffic.some(v=>overlap(ahead,v))) {
        car.avoidWait=.6;
        if(driveTo(car.route.at(-1),false,traffic)) return;
      }
      const n=Math.max(1,Math.ceil((travel+Math.abs(turn)*radius)/.12));
      for(let i=0;i<n;i++) {
        const next={...car,x:car.x+travel/n*dx/gap,y:car.y+travel/n*dy/gap,angle:car.angle+turn/n};
        if(!fits(next,traffic)) {
          bump(next,car.speed,traffic);
          car.speed=0;
          // Ease into the next clear part of the lane before swinging the
          // nose if a kerb or a passing vehicle catches the outside corner.
          const shift=Math.min(gap,2*dt);
          const centred={...car,x:car.x+dx/gap*shift,y:car.y+dy/gap*shift};
          if(fits(centred,traffic)) Object.assign(car,centred);
          else if(!car.avoidWait) {
            car.avoidWait=.6; driveTo(car.route.at(-1),false,traffic);
          }
          return;
        }
        Object.assign(car,next);
      }
      car.speed=travel?speed:0;
    }
    function step(dt,player,throttle,steer,traffic,touch=false) {
      if(!car.occupied || car.wrecked) return;
      if(throttle || steer) car.route=[];
      if(car.route.length) {
        followRoute(dt,traffic.filter(v=>v!==car));
        Object.assign(player,{x:car.x,y:car.y,angle:car.angle-Math.PI/2});
        return;
      }
      if(car.tank) { tankStep(dt,player,throttle,steer,traffic); return; }
      const forward=touch && steer ? 6 : 9.5;
      const target=throttle*(throttle>=0 ? forward : touch ? 3.6 : 4.5);
      const lowSpeed=Math.max(0,1-Math.abs(car.speed)/4);
      const rate=car.speed*throttle<0?46:throttle?(touch?22:17)+16*lowSpeed:touch?24:21;
      car.speed+=Math.sign(target-car.speed)*Math.min(Math.abs(target-car.speed),rate*dt);
      const travel=car.speed*dt, n=Math.max(1,Math.ceil(Math.abs(travel)/.13));
      for(let i=0;i<n;i++) {
        const length=travel/n, turn=length*steer*((touch?.87:.64)+.2*lowSpeed), heading=car.angle+turn/2;
        const next={...car,x:car.x+Math.cos(heading)*length,y:car.y+Math.sin(heading)*length,angle:car.angle+turn};
        if(!fits(next,traffic)) {bump(next,car.speed,traffic);car.speed=0;break;}
        Object.assign(car,next);
      }
      Object.assign(player,{x:car.x,y:car.y,angle:car.angle-Math.PI/2});
    }
    // Tracks: slower than a car, heavier to get going, and it turns on the spot.
    function tankStep(dt,player,throttle,steer,traffic) {
      const target=throttle*(throttle>=0?5.2:2.6), rate=car.speed*throttle<0?12:throttle?6.5:9;
      car.speed+=Math.sign(target-car.speed)*Math.min(Math.abs(target-car.speed),rate*dt);
      const back=car.speed<-.2?-1:1, spin=steer*dt*(Math.abs(car.speed)>.4?1.35:1.75)*back;
      const travel=car.speed*dt, n=Math.max(1,Math.ceil(Math.max(Math.abs(travel)/.12,Math.abs(spin)*radius/.12)));
      for(let i=0;i<n;i++) {
        const heading=car.angle+spin/n/2;
        const next={...car,x:car.x+Math.cos(heading)*travel/n,y:car.y+Math.sin(heading)*travel/n,angle:car.angle+spin/n};
        if(!fits(next,traffic)) {
          bump(next,car.speed || .5,traffic);
          // A blocked turn still lets the hull roll straight on, and the other way round.
          const straight={...car,x:next.x,y:next.y};
          const turned={...car,angle:next.angle};
          if(travel && fits(straight,traffic)) Object.assign(car,straight);
          else if(spin && fits(turned,traffic)) Object.assign(car,turned);
          else car.speed*=.3;
          break;
        }
        Object.assign(car,next);
      }
      Object.assign(player,{x:car.x,y:car.y,angle:car.angle-Math.PI/2});
    }
    reset();
    // Rubble opened tiles (or Restart closed them): forget cached turn room.
    const forgetTiles=()=>turnCells.clear();
    return {get car(){return car;},vehicles,reset,replace,fits,doors,nearby,canEnter:player=>Boolean(nearby(player)),enter,leave,driveTo,step,forgetTiles};
  }
  const replacementDelay=90_000;
  const healthy=()=>({condition:100,impactTime:0,impactSide:1,smokeClock:0,wreckAge:0,wrecked:false,replaceAt:null});
  function replacementDue(v,now) {
    if(!v.wrecked || v.occupied) return false;
    if(!Number.isFinite(v.replaceAt)) v.replaceAt=now+replacementDelay;
    return now>=v.replaceAt;
  }
  function clearSpawn(body,vehicle,obstacles,player) {
    return (!player || bodyDistanceSquared(body,player)>.75*.75) &&
      !obstacles.some(other=>other!==vehicle && !other.stowed && overlap(body,other));
  }
  function nearbySpawn(vehicle,home,open,obstacles,player) {
    const angle=home.angle ?? 0;
    for(const distance of [0,2,4,6,8]) {
      const offsets=distance?[[distance,0],[-distance,0],[0,distance],[0,-distance],
        [distance,distance],[-distance,distance],[-distance,-distance],[distance,-distance]]:[[0,0]];
      for(const [dx,dy] of offsets) {
        const point={x:home.x+dx,y:home.y+dy,angle};
        const body={...vehicle,...point};
        if(!blockedBody(body,open) && clearSpawn(body,vehicle,obstacles,player)) return point;
      }
    }
    return null;
  }
  function repair(v) {
    if (!v.drivable || v.wrecked || v.condition>=100) return false;
    Object.assign(v,healthy());
    return true;
  }
  function damage(v,amount,impactSide) {
    if (v.wrecked || !Number.isFinite(v.condition)) return false;
    // Armour: a tank feels a tenth of it, but always a little.
    if (v.armour) amount=Math.max(amount>0?1:0,Math.round(amount*v.armour));
    v.impactTime=.55;
    v.impactSide=impactSide;
    v.condition=Math.max(0,v.condition-amount);
    if (v.condition>0) return false;
    v.wrecked=true;
    v.replaceAt=Date.now()+replacementDelay;
    v.roadSpeed=0;
    v.wreckAge=0;
    if (v.drivable) { v.speed=0; v.route=[]; }
    return true;
  }

  function create(area=null) {
    let clock=0;
    const signals=signalStops.map(([route,distance,phase])=>{
      const {x,y,angle}=tracks[route].pose(distance);
      const offsets=[2.3,-2.7,3.1,-3.2,1.65];
      const offset=offsets.find(d=>area && "vpsqg".includes(area.tile(Math.floor(x-Math.sin(angle)*d),Math.floor(y+Math.cos(angle)*d)))) ?? 2.3;
      return {line:routes[route].line,distance,phase,signal:true,stop:{x,y},
        x:x-Math.sin(angle)*offset,y:y+Math.cos(angle)*offset,angle};
    });
    const routeSignals=routes.map(({line})=>signals.filter(signal=>signal.line===line));
    const vehicles=routes.map(({vehicle,length,width,speed,lights,paint},i)=>({vehicle,length,width,speed,lights,paint:paint ?? i,routeIndex:i}));
    // Queue spacing only depends on the other vehicles sharing this loop.
    const peers=tracks.map((track,i)=>vehicles.filter((v,j)=>j!==i && tracks[j]===track));
    const impacts=[];
    function restart(v,i,distance=routes[i].start) {
      Object.assign(v,healthy(),tracks[i].pose(distance),{
        wait:0,distance,roadSpeed:v.speed,shift:0,passing:false,stuck:0,held:null,tilt:0,yielding:0
      });
    }
    function replace(v,now,obstacles,player) {
      if(!replacementDue(v,now)) return false;
      const i=v.routeIndex, track=tracks[i];
      for(let offset=0;offset<track.length;offset+=4) {
        const distance=(routes[i].start+offset)%track.length;
        const body={...v,...track.pose(distance)};
        if(!onStreet(body) || !clearSpawn(body,v,obstacles,player)) continue;
        restart(v,i,distance);
        return true;
      }
      return false;
    }
    function reset() {
      impacts.length=0;
      for (const signal of signals) { signal.broken=false; signal.tilt=0; }
      clock=0;
      updateSignals();
      vehicles.forEach((v,i)=>restart(v,i));
    }
    function updateSignals() {
      for (const signal of signals) {
        const phase=(clock+signal.phase)%18;
        signal.color=phase<10?"green":phase<11?"amber":"red";
      }
    }
    // --- Getting round things ---------------------------------------------------
    // A vehicle keeps to its loop, `distance` along it, and may leave its lane
    // by `shift` (positive to the right): out to pass something that is not
    // going to move, in to the kerb to let a siren through.
    const PASS=-1.5, KERB=.75;
    const placed=(course,distance,shift)=>{
      const p=course.pose((distance%course.length+course.length)%course.length);
      return {x:p.x-Math.sin(p.angle)*shift,y:p.y+Math.cos(p.angle)*shift,angle:p.angle};
    };
    // Every corner on the road or the pavement beside it.
    function onStreet(body) {
      return !area || !blockedBody(body,(x,y)=>groundOpen(area,x,y));
    }
    // What the overlap and road tests read of a vehicle: its box, not the whole
    // record. These probes are made several times a frame for every vehicle.
    const probe=(v,pose)=>({x:pose.x,y:pose.y,angle:pose.angle,length:v.length,width:v.width});
    const pace=o=>Math.abs((o.drivable?o.speed:o.roadSpeed ?? o.speed) ?? 0);
    // Standing where it will stay for a while: a wreck, a parked car, an
    // engine at work, a bus at its stop, or something that has been stuck.
    const standing=o=>Boolean(o.wrecked || (o.drivable && pace(o)<.3) ||
      (o.unit && (o.state==="scene" || o.state==="packing" || o.stuck>3)) ||
      (!o.unit && !o.drivable && (o.wait>0 || (o.stuck>5 && o.held==="blocked"))));
    // Is there room to swing out round what is `ahead` tiles in front?
    function roomToPass(v,course,ahead,other,others) {
      const reach=ahead+other.length+v.length+1;
      for(let a=.5;a<=reach;a+=.8) {
        const shift=v.shift+(PASS-v.shift)*Math.min(1,a/2.6);
        const body=probe(v,placed(course,v.distance+a,shift));
        if(!onStreet(body)) return false;
        if(others.some(o=>overlap(body,o))) return false;
      }
      const far=placed(course,v.distance+reach,PASS);
      return !others.some(o=>o!==other && pace(o)>.3 && Math.cos(o.angle-v.angle)<-.4 &&
        Math.min(Math.hypot(o.x-far.x,o.y-far.y),Math.hypot(o.x-v.x,o.y-v.y))<9);
    }
    // Spacing round a loop: whoever has closed up on the one in front eases
    // off, so a queue left by a red light or a stop strings out again.
    function spacing(v,i) {
      const course=tracks[i];
      let count=1, gap=Infinity;
      for(const o of peers[i]) {
        if(o.wrecked) continue;
        count++;
        gap=Math.min(gap,(o.distance-v.distance+course.length)%course.length-(o.length+v.length)/2);
      }
      return count<2?1:Math.max(.55,Math.min(1,gap/(course.length/count*.75)));
    }
    // Stuck for good and out of sight: carry on from a clear stretch of the loop.
    function moveOn(v,i,others,eye) {
      const course=tracks[i];
      for(let d=course.length*.5;d<course.length*.95;d+=3) {
        const body={...v,...placed(course,v.distance+d,0),length:v.length+3};
        if(eye && Math.hypot(body.x-eye.x,body.y-eye.y)<30) continue;
        if(!onStreet({...v,...body,length:v.length}) || others.some(o=>overlap(body,o))) continue;
        Object.assign(v,placed(course,v.distance+d,0),{distance:(v.distance+d)%course.length,shift:0,passing:false,stuck:0,roadSpeed:0,held:null});
        return;
      }
    }
    function step(frame,from,to,obstacle=null,simulation=null) {
      let hit=null;
      clock+=frame;
      updateSignals();
      impacts.length=0;
      const external=(Array.isArray(obstacle)?obstacle:obstacle?[obstacle]:[]);
      const obstacles=[...vehicles,...external];
      const sirens=external.filter(u=>u.unit && u.lights && u.state==="drive" && !(u.stuck>2.5));
      vehicles.forEach((v,i)=>{
        if (v.wrecked) return;
        const course=tracks[i], start=v.distance;
        const blockedSince=v.held==="blocked"?v.stuck:0;
        // Every test below looks at most ~9 tiles ahead, so only neighbours matter;
        // a car that has to be moved on is placed against the whole list.
        const others=[];
        for(const o of obstacles) if(o!==v && Math.abs(o.x-v.x)<26 && Math.abs(o.y-v.y)<26) others.push(o);
        // Keep sirens and collisions responsive. Distant queues still brake
        // and follow signals, and every move below sweeps the same .12-tile steps.
        const interacting=others.some(o=>Math.abs(o.x-v.x)<14 && Math.abs(o.y-v.y)<14);
        const maximum=v.impactTime>0 || sirens.length ? 0 : interacting || v.passing ? .1 : .5;
        const dt=simulation ? simulation.elapsed(v,frame,i,maximum) : frame;
        if(!dt) return;
        const paused=Math.min(dt,v.wait);
        v.wait-=paused;
        const brake=8;
        let want=0, limit=v.speed*spacing(v,i);
        // A siren close by, running with or against us: in to the kerb. One
        // crossing our path is better cleared by driving on.
        // Judged by the way the lane runs, not by the nose, which tilts as it
        // pulls over, and held a moment, so that it does not dither.
        const lane=course.pose(start).angle;
        const heard=sirens.find(u=>Math.hypot(u.x-v.x,u.y-v.y)<12 && Math.abs(Math.cos(u.angle-lane))>.7);
        v.yielding=heard?1:Math.max(0,(v.yielding ?? 0)-dt);
        const siren=heard ?? (v.yielding?sirens.find(u=>Math.hypot(u.x-v.x,u.y-v.y)<14):null);
        if(siren) {
          if(onStreet(probe(v,placed(course,start+1.5,KERB)))) want=KERB;
          limit=Math.min(limit,Math.hypot(siren.x-v.x,siren.y-v.y)<7?1.1:v.speed*.4);
        }
        // Something standing in the lane ahead.
        let halt=Infinity;
        if(v.passing) {
          want=PASS;
          // Back in only once the lane is clear as far as it was judged blocked,
          // or it would swing out and in again every frame.
          const clear=[-.6,.4,.6,1.4,2.2,3,3.8,4.6,5.4,6.2,7].every(a=>{
            const body=probe(v,placed(course,start+a,0));
            return !others.some(o=>overlap(body,o));
          });
          if(clear) { v.passing=false; want=0; }
        } else if(others.length) {
          for(let a=.6;a<=7;a+=.8) {
            const body=probe(v,placed(course,start+a,0));
            const other=others.find(o=>overlap(body,o));
            if(!other) continue;
            if(standing(other) && Math.hypot(body.x-other.x,body.y-other.y)<Math.hypot(v.x-other.x,v.y-other.y)) {
              if(roomToPass(v,course,a,other,others)) { v.passing=true; want=PASS; }
              else halt=Math.max(0,a-2.4);
            }
            break;
          }
        }
        const look=Math.max(.22,v.roadSpeed*v.roadSpeed/(2*brake)+.42);
        const shiftAt=a=>v.shift+Math.max(-a*.7,Math.min(a*.7,want-v.shift));
        let blocker=null;
        others.some(o=>Math.hypot(v.x-o.x,v.y-o.y)<look+7 && [.5,1,2].some(f=>{
          // The last probe keeps a car's length of air behind moving traffic.
          const follow=f===2;
          if(follow && (Math.cos(o.angle-v.angle)<.7 || v.passing)) return false;
          const a=follow?look+.9:look*f, pose=placed(course,start+a,shiftAt(a));
          if(!overlap(probe(v,pose),o) || Math.hypot(pose.x-o.x,pose.y-o.y)>Math.hypot(v.x-o.x,v.y-o.y)) return false;
          blocker=o;
          return true;
        }));
        let stopAt=Infinity;
        for (const signal of routeSignals[i]) {
          if (signal.broken || signal.color==="green" || siren) continue;
          const position=(signal.distance-v.length/2-.5+course.length)%course.length;
          const nextStop=position<start-1e-6 ? position+course.length : position;
          stopAt=Math.min(stopAt,nextStop);
        }
        const red=stopAt-start<1.5;
        const held=halt<Infinity?start+halt:Infinity;
        const safeSpeed=Math.sqrt(2*brake*Math.max(0,Math.min(stopAt,held)-start));
        const target=blocker ? 0 : Math.min(limit,safeSpeed);
        v.roadSpeed+=Math.sign(target-v.roadSpeed)*Math.min(Math.abs(target-v.roadSpeed),brake*dt);
        let travel=(dt-paused)*v.roadSpeed;
        if (start+travel>=Math.min(stopAt,held)-1e-6) {
          travel=Math.max(0,Math.min(stopAt,held)-start);
          v.roadSpeed=0;
        }
        for(const stop of routes[i].stops ?? []) for(const at of [stop,stop+course.length]) {
          if(start<at && start+travel>=at) { travel=at-start; v.wait=2.5; }
        }
        // Why it is standing still, if it is.
        v.held=v.roadSpeed>.1?null:red?"signal":
          blocker && (blocker.held==="signal" || blocker.held==="queue")?"queue":blocker?"blocked":halt<Infinity?"queue":null;
        v.stuck=v.roadSpeed<.1 && v.held && v.held!=="signal"?(v.stuck ?? 0)+dt:0;
        if(v.stuck>14 && (!to || Math.hypot(v.x-to.x,v.y-to.y)>30)) { moveOn(v,i,obstacles.filter(o=>o!==v),to); return; }
        const sideways=Math.max(-travel*.7,Math.min(travel*.7,want-v.shift));
        const steps=Math.max(1,Math.ceil((travel+(from?Math.hypot(to.x-from.x,to.y-from.y):0))/.12));
        const shift=v.shift;
        let advanced=0;
        for(let n=1;n<=steps && travel>0;n++) {
          const t=n/steps;
          let side=shift+sideways*t, pose=placed(course,start+t*travel,side);
          let other=others.find(o=>overlap(probe(v,pose),o));
          if (other && sideways) {
            // Hold the line already taken before giving up.
            side=v.shift; pose=placed(course,start+t*travel,side);
            other=others.find(o=>overlap(probe(v,pose),o));
          }
          if (other) {
            const speed=Math.max(0,v.roadSpeed-pace(other)*Math.cos(v.angle-other.angle));
            // The crews' machines creep about their work: cars stop, unharmed.
            if (speed>=1.3 && !other.unit && !other.works) impacts.push({vehicle:v,other,speed,tiles:[],x:(pose.x+other.x)/2,y:(pose.y+other.y)/2});
            v.roadSpeed=0;
            break;
          }
          // The nose leans into a change of lane, and only so fast.
          const lean=Math.max(-.45,Math.min(.45,Math.atan2(side-shift,travel*t)));
          const tilt=(v.tilt ?? 0), most=1.6*dt*t;
          pose.angle+=tilt+Math.max(-most,Math.min(most,lean-tilt));
          if(!onStreet(probe(v,pose))) {
            v.roadSpeed=0; v.held="blocked"; v.stuck=blockedSince+dt;
            if(advanced===0 && v.stuck>14 && (!to || Math.hypot(v.x-to.x,v.y-to.y)>30)) {
              moveOn(v,i,obstacles.filter(o=>o!==v),to);
              return;
            }
            break;
          }
          advanced=t*travel; v.shift=side;
          const course0=course.pose(start+advanced).angle;
          Object.assign(v,pose);
          if(n===steps) v.tilt=Math.atan2(Math.sin(pose.angle-course0),Math.cos(pose.angle-course0));
          if(from && touches(v,{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t})) hit=v.vehicle;
        }
        v.distance=(start+advanced)%course.length;
        // Standing still, or stopped short: the lean it has is the lean it keeps.
        if(advanced<travel-1e-9 || travel<=0)
          v.tilt=Math.atan2(Math.sin(v.angle-course.pose(v.distance).angle),Math.cos(v.angle-course.pose(v.distance).angle));
        // Too close behind to steer out: back up, turning the nose out.
        if(v.passing && advanced<.001 && !red && v.stuck>.6) {
          const back=v.distance-1.1*dt;
          const pose=placed(course,back,v.shift-.7*dt);
          pose.angle+=v.tilt ?? 0;
          if(v.shift>PASS && onStreet(probe(v,pose)) && !others.some(o=>overlap(probe(v,pose),o))) {
            Object.assign(v,pose,{distance:(back+course.length)%course.length,shift:v.shift-.7*dt});
          }
        }
      });
      return hit;
    }
    reset();
    return {vehicles,signals,impacts,step,reset,replace};
  }

  const mat=color=>({color,texture:"fine",sculpture:true});
  const yellow=mat([249,197,45]), trim=mat([54,66,65]), glass=mat([77,126,140]), pale=mat([224,219,190]);
  const tyre=mat([36,41,43]), red=mat([184,75,62]), blue=mat([68,127,151]), lamp=mat([255,238,168]);
  const white=mat([236,230,207]), amber=mat([255,178,40]), aqua=mat([86,161,155]), cargo=mat([181,144,96]);
  const paints={
    olive:{name:"Olive",color:[84,126,93]}, lagoon:{name:"Lagoon",color:[64,145,157]},
    ivory:{name:"Ivory",color:[231,218,183]}, ochre:{name:"Ochre",color:[216,156,66]},
    oxblood:{name:"Oxblood",color:[168,62,59]}, violet:{name:"Aubergine",color:[117,79,131]},
    graphite:{name:"Graphite",color:[65,72,80]}, coral:{name:"Coral",color:[231,115,89]}
  };
  const wheels={
    alloy:{name:"Alloy",color:[177,188,182]}, steel:{name:"Black steel",color:[66,75,77]},
    bronze:{name:"Bronze",color:[189,139,79]}
  };
  const letters={P:["110","101","110","100","100"],R:["110","101","110","101","101"],
    O:["010","101","101","101","010"],M:["101","111","111","101","101"],
    E:["111","100","110","100","111"],T:["111","010","010","010","010"]};
  function roverModel(v) {
    const mesh=[],cs=Math.cos(v.angle),sn=Math.sin(v.angle);
    const paint=mat(paints[v.finish?.paint ?? v.paint]?.color ?? paints.olive.color);
    const roof=mat([236,228,199]), dark=mat([37,46,46]);
    const windows=mat([70,106,119]), chrome=mat([177,188,182]), led=mat([255,246,196]);
    const wheel=v.finish?.wheels ?? "alloy", rimColor=mat(wheels[wheel].color);
    const point=([u,n,z])=>[v.x+cs*u-sn*n,v.y+sn*u+cs*n,z];
    function panel(points,material) {World.surface(mesh,points.map(point),material);}
    function box(u,n,z,l,w,h,m) {
      const [x,y]=point([u,n,z]); World.box(mesh,x,y,z,l,w,h,m,1,v.angle);
    }
    // Successive outlines give the bonnet a leading lip and rake the windscreen
    // and rear glass inwards below the overhanging contrast roof.
    function shell(rings,materials) {
      const corners=([back,front,width,z])=>[[back,-width,z],[front,-width,z],[front,width,z],[back,width,z]];
      for(let j=1;j<rings.length;j++) {
        const low=corners(rings[j-1]), high=corners(rings[j]);
        for(let i=0;i<4;i++) {const k=(i+1)%4;panel([low[i],low[k],high[k],high[i]],materials[j-1]);}
      }
      panel(corners(rings[rings.length-1]),materials[materials.length-1]);
    }
    shell([[-1.29,1.28,.54,.26],[-1.35,1.34,.60,.38],[-1.34,1.35,.61,.49],
      [-1.32,1.34,.60,.75],[-1.29,1.27,.56,.81]],[dark,paint,paint,paint]);
    shell([[-1.28,.67,.55,.80],[-1.15,.34,.50,1.28]],[windows]);
    shell([[-1.18,.38,.53,1.26],[-1.17,.37,.54,1.31],[-1.11,.34,.50,1.37]],[dark,roof]);
    box(-.35,0,1.371,.86,.76,.015,dark);
    for(const side of [-1,1]) {
      for(const [bottom,top,width] of [[-1.25,-1.13,.12],[-.81,-.75,.065],[-.25,-.24,.075],[.61,.31,.085]]) {
        const pts=[[bottom,side*.555,.81],[bottom+width,side*.555,.81],[top+width,side*.51,1.27],[top,side*.51,1.27]];
        panel(side===-1?pts:pts.reverse(),dark);
      }
      box(-.07,side*.611,.72,2.38,.028,.024,chrome);
      for(const u of [-.65,.02]) box(u,side*.62,.675,.137,.04,.032,dark);
      box(.43,side*.675,.86,.19,.16,.102,paint);
      box(.44,side*.69,.86,.12,.17,.029,led);
      box(-.01,side*.605,.29,1.19,.09,.08,dark);
      for(const u of [-.87,.83]) {
        const radius=.31, z=.35, face=side*.653, rear=side*.476;
        for(let k=0;k<16;k++) {
          const a=k*Math.PI/8,b=(k+1)*Math.PI/8;
          const rim=(r,t,y)=>[u+r*Math.cos(t),y,z+r*Math.sin(t)];
          const oriented=(pts,m)=>panel(side>0?pts.reverse():pts,m);
          oriented([rim(radius,a,face),rim(radius,b,face),rim(radius,b,rear),rim(radius,a,rear)],tyre);
          const spoke=wheel==="steel" ? k%4===0 : k%2===0;
          for(const [outer,inner,m] of [[radius,.187,tyre],[.187,.14,rimColor],[.14,.060,spoke?rimColor:dark],[.060,0,rimColor]])
            oriented([rim(outer,a,face),rim(outer,b,face),rim(inner,b,face),rim(inner,a,face)],m);
          if(k<8) oriented([rim(.353,a,side*.664),rim(.353,b,side*.664),rim(.312,b,side*.664),rim(.312,a,side*.664)],dark);
        }
      }
      box(1.342,side*.41,.603,.035,.31,.089,led);
      box(1.338,side*.546,.544,.046,.045,.12,led);
      box(-1.331,side*.46,.61,.035,.20,.12,red);
    }
    box(1.35,0,.50,.035,.70,.165,dark);
    for(const z of [.52,.58,.64]) box(1.373,0,z,.024,.67,.016,chrome);
    box(1.32,0,.322,.09,.87,.071,chrome);
    box(-1.34,0,.49,.035,.34,.10,lamp);
    box(-1.31,0,.738,.055,1.04,.036,dark);
    addAccessories(box,v,1.37,-.39,1.52,.81,.96);
    return mesh;
  }
  function addAccessories(block,v,roofZ,roofCenter,roofLength,bodyZ,w) {
    if (v.finish?.stripe) {
      for(const n of [-.10,.10]) {
        block(v.length*.365,n,bodyZ,.22*v.length,.082,.012,white);
        block(roofCenter,n,roofZ,roofLength,.082,.012,blue);
      }
    }
    if (v.finish?.rack) {
      for (const n of [-w*.32,w*.32]) block(roofCenter,n,roofZ,roofLength*.84,.054,.14,trim);
      for (const u of [-.32,0,.32]) block(roofCenter+u*roofLength,0,roofZ+.105,.045,w*.70,.04,pale);
    }
  }
  const carCabins={
    hatch:{rear:-.42,front:.20,roofRear:-.35,roofFront:.11,rise:.40},
    wagon:{rear:-.44,front:.22,roofRear:-.39,roofFront:.12,rise:.38},
    pickup:{rear:-.13,front:.27,roofRear:-.10,roofFront:.16,rise:.53},
    coupe:{rear:-.36,front:.21,roofRear:-.16,roofFront:.08,rise:.28}
  };
  function civilianCabin(mesh,block,v,body) {
    const {rear,front,roofRear,roofFront,rise}=carCabins[v.vehicle];
    const {length:L,width:W,x,y,angle}=v, cs=Math.cos(angle), sn=Math.sin(angle);
    const base=.62, top=base+rise;
    const low=[[rear*L,-W*.43,base],[front*L,-W*.43,base],[front*L,W*.43,base],[rear*L,W*.43,base]];
    const high=[[roofRear*L,-W*.36,top],[roofFront*L,-W*.36,top],[roofFront*L,W*.36,top],[roofRear*L,W*.36,top]];
    const rotate=([u,n,z])=>[x+u*cs-n*sn,y+u*sn+n*cs,z];
    for(let i=0;i<4;i++) {
      const k=(i+1)%4;
      World.surface(mesh,[low[i],low[k],high[k],high[i]].map(rotate),glass);
    }
    const center=(roofFront+roofRear)*L/2, span=(roofFront-roofRear)*L;
    block(center,0,top,span+.055,W*.77,.065,body);
    for(const side of [-1,1]) {
      block(center,side*W*.397,base+.023,.07,.065,rise-.035,trim);
      block(L*.177,side*W*.509,base-.025,.12,.17,.068,body);
      block(-L*.10,side*W*.5,base-.11,.12,.03,.034,pale);
      block(0,side*W*.501,.35,L*.82,.035,.053,trim);
    }
    if(v.vehicle==="pickup") {
      block(-L*.30,0,base+.01,L*.33,W*.82,.025,trim);
      for(const side of [-1,1]) block(-L*.30,side*W*.43,base,L*.35,.11,.13,body);
      block(-L*.478,0,base,.12,W*.93,.13,body);
    } else if(v.vehicle==="coupe") {
      block(-L*.43,0,base+.05,.11,W*.84,.055,trim);
      block(-L*.43,0,base+.10,.15,W*.92,.066,body);
    }
    addAccessories(block,v,top+.065,center,span,base,W*.76);
  }
  function intactModel(v,now) {
    if(v.vehicle==="rover") return roverModel(v);
    const mesh=[],cs=Math.cos(v.angle),sn=Math.sin(v.angle);
    function block(u,n,z,l,w,h,m) {
      World.box(mesh,v.x+u*cs-n*sn,v.y+u*sn+n*cs,z,l,w,h,m,1,v.angle);
    }
    const service=services[v.vehicle];
    const bus=["bus","coach","minibus"].includes(v.vehicle);
    const truck=["delivery","flatbed","ambulance","fire"].includes(v.vehicle);
    const tall=bus || truck;
    const paint=paints[v.finish?.paint ?? v.paint];
    const body=paint?mat(paint.color):v.vehicle==="fire"?red:service?white:v.vehicle==="bus"?yellow:v.vehicle==="coach"?white:v.vehicle==="minibus"?aqua:
      v.vehicle==="delivery"?aqua:v.vehicle==="flatbed"?red:v.paint===1?red:blue;
    const L=v.length,W=v.width;
    const axles=v.vehicle==="flatbed"?[-.36,-.22,.33]:[-.30,.31];
    for(const axle of axles) for(const side of [-1,1]) {
      const u=axle*L;
      block(u,side*(W/2-.06),.075,tall?.44:.34,.16,tall?.43:.31,tyre);
      const wheel=v.finish?.wheels;
      block(u,side*W/2,.17,.16,.035,.14,wheel?mat(wheels[wheel].color):pale);
      if(wheel==="bronze") block(u,side*(W/2+.017),.21,.061,.019,.061,trim);
      if(wheel==="steel") block(u,side*(W/2+.017),.20,.077,.018,.076,steel);
    }
    block(0,0,.26,L,W,bus?.56:truck?.43:.36,body);
    if(bus) {
      const coach=v.vehicle==="coach", minibus=v.vehicle==="minibus", slots=minibus?4:6;
      block(0,0,.82,L-.04,W-.025,.80,trim);
      for(let i=0;i<slots;i++) for(const sign of [-1,1]) {
        const windowWidth=.89*L/slots;
        block(-L*.42+i*windowWidth,sign*(W/2-.008),.89,windowWidth-.075,.03,.56,glass);
      }
      for(const u of minibus?[L*.21]:[-L*.14,L*.338]) {
        block(u,W/2+.012,.34,.53,.034,1.19,trim);
        for(const k of [-.125,.125]) block(u+k,W/2+.04,.53,.18,.02,.78,glass);
      }
      block(L/2-.013,0,.89,.045,W-.16,.49,glass);
      block(L/2+.01,.05,1.45,.03,.70,.07,lamp);
      block(0,0,1.62,L+.01,W,.10,body);block(-.43,0,1.72,L*.36,.71,.17,pale);
      if(coach || minibus) for(const side of [-1,1]) {
        block(-L*.06,side*(W/2+.009),.58,L*.73,.025,.13,coach?blue:white);
        block(-L*.24,side*(W/2+.024),.44,L*.29,.021,.04,trim);
      }
      // Small painted PROMET wordmark on both flanks of the yellow body.
      if(v.vehicle==="bus") for(const side of [-1,1]) for(const [i,ch] of [...'PROMET'].entries()) {
        letters[ch].forEach((row,j)=>[...row].forEach((pixel,k)=>{
          if(pixel==='1') block((side<0?1:-1)*(-.53+i*.154+k*.036),side*(W/2+.006),.70-j*.042,.040,.022,.044,trim);
        }));
      }
    } else if(truck) {
      block(L*.33,0,.65,L*.31,W-.055,.77,body);
      block(L*.48,0,.88,.041,W-.23,.40,glass);
      block(L*.33,0,1.41,L*.31,W-.04,.12,body);
      for(const side of [-1,1]) {
        block(L*.353,side*(W/2-.012),.88,L*.22,.051,.39,glass);
        block(L*.43,side*(W/2+.07),1.01,.11,.16,.094,trim);
      }
      if (v.vehicle==="ambulance" || v.vehicle==="fire") {
        const ambulance=v.vehicle==="ambulance", stripe=ambulance?red:yellow;
        block(-L*.16,0,.66,L*.65,W-.02,1.16,body);
        for (const side of [-1,1]) {
          block(-L*.16,side*W*.5,.84,L*.64,.035,.15,stripe);
          if (ambulance) {
            block(-L*.18,side*(W/2+.02),1.30,.44,.026,.13,red);
            block(-L*.18,side*(W/2+.02),1.15,.13,.027,.43,red);
          } else {
            block(-L*.24,side*W*.5,.99,L*.36,.047,.60,pale);
            block(-L*.24,side*(W/2+.023),1.28,.21,.022,.045,trim);
          }
        }
        // The back of the body: shutter or doors, a step, and lamps that show
        // against the paint, so it reads as a vehicle from behind.
        const tail=-L*.485;
        block(tail-.012,0,.74,.03,W*.72,.94,ambulance?pale:steel);
        if (ambulance) {
          for(const side of [-1,1]) block(tail-.034,side*W*.17,1.26,.02,W*.24,.28,glass);
          block(tail-.034,0,.78,.02,.035,.82,trim);
          block(tail-.04,0,1.02,.02,W*.62,.14,red);
        } else {
          for(let k=0;k<5;k++) block(tail-.034,0,.84+k*.17,.016,W*.70,.028,trim);
          for(let i=-3;i<=3;i++) block(tail-.036,i*W*.13,.42,.022,W*.13,.22,i&1?yellow:white);
          for(const side of [-1,1]) block(-L*.16,side*(W/2+.004),.42,L*.62,.022,.07,pale);
        }
        for(const side of [-1,1]) {
          block(tail-.03,side*W*.43,1.52,.045,.14,.17,amber);
          block(tail-.03,side*W*.43,.72,.045,.14,.2,ambulance?red:white);
        }
        block(-L*.5-.04,0,.2,.16,W+.03,.12,trim);
        // And the front: a bumper and a grille under the windscreen.
        block(L*.5+.035,0,.24,.11,W+.02,.17,ambulance?trim:pale);
        block(L*.485+.012,0,.46,.03,W*.46,.24,trim);
        if (!ambulance) {
          for (const side of [-1,1]) block(-.53,side*.21,1.83,1.52,.07,.10,pale);
          for (let i=0;i<6;i++) block(-1.16+i*.24,0,1.86,.045,.43,.05,pale);
        }
      } else if(v.vehicle==="delivery") {
        block(-L*.165,0,.67,L*.63,W-.035,1.09,white);
        for(const side of [-1,1]) {
          block(-L*.165,side*W/2,.83,L*.58,.033,.11,aqua);
          for(const u of [-.33,.10]) block(u*L,side*W/2,1.16,.31,.032,.28,blue);
        }
        block(-L*.48,0,.82,.056,W-.14,.78,pale);
        for(const side of [-1,1]) block(-L*.49,side*.25,1.14,.035,.06,.26,trim);
      } else {
        block(-L*.17,0,.66,L*.61,W,.12,cargo);
        for(const side of [-1,1]) {
          block(-L*.17,side*(W/2-.035),.77,L*.63,.081,.27,red);
          for(let i=0;i<4;i++) block((i-2)*.48-L*.06,side*W/2,.64,.076,.044,.43,trim);
        }
        for(const u of [-.94,-.36]) {
          block(u,0,.77,.52,.69,.49,cargo);
          block(u,0,1.26,.17,.70,.041,aqua);
        }
      }
    } else if(carCabins[v.vehicle]) {
      civilianCabin(mesh,block,v,body);
    } else {
      block(-.12,0,.62,1.25,W-.15,.35,glass);
      block(-.12,0,.95,1.13,W-.10,.09,body);block(-.10,0,.61,.09,W-.09,.36,body);
    }
    if (service) {
      const patrol=v.vehicle==="police", z=patrol?1.04:v.vehicle==="ambulance"?1.82:1.54;
      const u=patrol?-.09:.32*L;
      if (patrol) for (const side of [-1,1]) block(0,side*W*.5,.41,L*.88,.024,.17,blue);
      block(u,0,z,.21,W*.64,.06,trim);
      for (const side of [-1,1]) {
        const flash=(v.lights || v.occupied) && Math.floor(now*7)%2===(side>0?1:0);
        block(u,side*W*.17,z+.05,.20,W*.27,.11,flash?beacon:blue);
      }
    }
    for(const s of [-1,1]) {
      block(L/2+.007,s*W*.33,.43,.035,.19,.12,lamp);
      block(-L/2-.007,s*W*.34,.47,.035,.16,.12,red);
    }
    return mesh;
  }
  const beacon=mat([97,217,255]), soot=mat([48,45,44]), steel=mat([97,85,77]);
  function model(v,now=0,calm=false) {
    if (v.tank) return Bunker.tankModel(v,now,calm);
    if (v.wrecked) {
      const mesh=[], c=Math.cos(v.angle), s=Math.sin(v.angle);
      function piece(x,y,z,w,d,h,material,turn=0) {
        World.box(mesh,v.x+x*c-y*s,v.y+x*s+y*c,z,w,d,h,material,1,v.angle+turn);
      }
      piece(0,0,.14,v.length*.98,v.width,.34,soot,.035);
      piece(-v.length*.14,0,.45,v.length*.52,v.width*.76,v.width*.34,steel,-.09);
      piece(v.length*.29,0,.43,v.length*.29,v.width*.72,.15,steel,.16);
      for (const x of [-.32,.33]) for (const side of [-1,1])
        piece(v.length*x,v.width*.41*side,.06,.37,.20,.27,tyre,side*.12);
      // Run over by the tank: squashed flat.
      if (v.crushed) return mesh.map(face=>({...face,vertices:face.vertices.map(([x,y,z])=>[x,y,.03+z*.28])}));
      return mesh;
    }
    const mesh=intactModel(v,calm?0:now);
    if (!Number.isFinite(v.condition) || v.condition===100) return mesh;
    const dent=(1-v.condition/100)*.24;
    const jolt=!calm && v.impactTime>0 ? Math.sin(v.impactTime*28)*v.impactTime*.24*v.impactSide : 0;
    const c=Math.cos(v.angle), s=Math.sin(v.angle);
    return mesh.map(face=>({...face,vertices:face.vertices.map(([x,y,z])=>{
      const dx=x-v.x,dy=y-v.y, u=dx*c+dy*s,n=-dx*s+dy*c;
      const crumple=Math.max(0,u/v.length+.12)*dent;
      return [x-c*crumple-s*z*jolt,y-s*crumple+c*z*jolt,Math.max(.035,z-crumple*.8-n*jolt)];
    })}));
  }
  function signalModel(signal) {
    const mesh=[],{x,y,angle}=signal,color=signal.broken ? null : signal.color;
    const place=(z,w,d,h,material)=>World.box(mesh,x,y,z,w,d,h,material,1,angle);
    place(.05,.31,.31,.12,steel);
    place(.17,.075,.075,1.77,steel);
    place(1.58,.28,.28,.68,trim);
    for (const [i,key] of ["green","amber","red"].entries()) {
      const material=color===key ? signalColors[key] : soot;
      place(1.68+i*.19,.295,.295,.10,material);
    }
    if (!signal.tilt) return mesh;
    // Felled: the whole post tips about its base, away from the car.
    const c=Math.cos(signal.tilt), s=Math.sin(signal.tilt);
    return mesh.map(face=>({...face,vertices:face.vertices.map(([vx,vy,vz])=>{
      const run=vz*s;
      return [x+(vx-x)+signal.fallX*run-0,y+(vy-y)+signal.fallY*run,Math.max(.04,vz*c)];
    })}));
  }
  const signalColors={green:mat([97,244,143]),amber:mat([255,201,58]),red:mat([250,74,66])};
  // Where the buses of each line stop: [{x,y,angle}] on the kerb lane.
  const busStops=()=>Object.entries(busLines).flatMap(([route,list])=>list.map(d=>planned[route].pose(d)));
  return {lines,busStops,create,model,driving,damage,repair,healthy,replacementDue,nearbySpawn,paints,wheels,bodyDistanceSquared,overlap,groundOpen,blockedBody,signalModel};
})();
