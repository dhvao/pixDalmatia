"use strict";

// Each route is also stamped into the street plan. Round the corners so the
// body follows the bend continuously, including when it crosses the loop seam.
const Traffic=(()=>{
  const routes=[
    {line:[[-13,-25],[10,-25],[20,-29],[34,-29],[34,-14],[18,-13],[-8,-13],[-13,-18]],
      vehicle:"bus",length:4.35,width:1.23,speed:3.55,start:2,stop:6.5},
    {line:[[42,-31],[72,-39],[105,-41],[104,-55],[76,-52],[49,-52],[47,-46],[45,-36]],
      vehicle:"car",length:2.12,width:.91,speed:4.25,start:36},
    {line:[[108,-41],[148,-41],[151,-24],[148,-8],[114,-11],[107,-16]],
      vehicle:"car",length:2.12,width:.91,speed:4.7,start:71},
    {line:[[202,-13],[211,-16],[230,-17],[229,13],[209,14],[202,11]],
      vehicle:"delivery",length:3.52,width:1.19,speed:3.55,start:32},
    ...Kastela.traffic
  ];
  const lines=routes.map(({line})=>line);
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
    for(const [i,p] of points.entries()) {
      const a=toward(p,points[(i+points.length-1)%points.length],2.6);
      const b=toward(p,points[(i+1)%points.length],2.6);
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
  const tracks=lines.map(track);
  // Compare the swept boot position with the oriented body in the vehicle's
  // moving frame. Substeps also cover the changing heading through a corner.
  function touches(actor,point) {
    const dx=point.x-actor.x,dy=point.y-actor.y,cs=Math.cos(actor.angle),sn=Math.sin(actor.angle);
    const u=Math.max(0,Math.abs(dx*cs+dy*sn)-actor.length/2);
    const v=Math.max(0,Math.abs(dy*cs-dx*sn)-actor.width/2);
    return u*u+v*v<=.24*.24;
  }
  // Project both rectangles onto their four edge normals. This keeps the
  // bumpers and corners clear even while turning between a kerb and traffic.
  function overlap(a,b) {
    const dx=b.x-a.x,dy=b.y-a.y;
    for(const angle of [a.angle,b.angle]) for(const axis of [angle,angle+Math.PI/2]) {
      const radius=v=>(Math.abs(Math.cos(v.angle-axis))*v.length+Math.abs(Math.sin(v.angle-axis))*v.width)/2;
      if(Math.abs(dx*Math.cos(axis)+dy*Math.sin(axis))>=radius(a)+radius(b)-1e-7) return false;
    }
    return true;
  }
  function driving(area) {
    const car={vehicle:"rover",length:2.72,width:1.25};
    const radius=Math.hypot(car.length,car.width)/2;
    const ground=area.walkable;
    function reset() {
      Object.assign(car,{x:27.5,y:-19.5,angle:0,speed:0,occupied:false,route:[],avoidWait:0,bump:null});
      turnCells?.clear();
    }
    function fits(p,traffic) {
      const radius=Math.hypot(p.length,p.width)/2;
      for(let y=Math.floor(p.y-radius);y<=Math.floor(p.y+radius);y++)
        for(let x=Math.floor(p.x-radius);x<=Math.floor(p.x+radius);x++)
          if(!ground(x,y) &&
              overlap(p,{x:x+.5,y:y+.5,length:1,width:1,angle:0})) return false;
      return !traffic.some(v=>overlap(p,v));
    }
    // The solid tiles under a body that does not fit: what the bumper hit.
    function blockedTiles(p) {
      const radius=Math.hypot(p.length,p.width)/2, tiles=[];
      for(let y=Math.floor(p.y-radius);y<=Math.floor(p.y+radius);y++)
        for(let x=Math.floor(p.x-radius);x<=Math.floor(p.x+radius);x++)
          if(!ground(x,y) && overlap(p,{x:x+.5,y:y+.5,length:1,width:1,angle:0})) tiles.push([x,y]);
      return tiles;
    }
    // A crash at speed is reported once in car.bump for game.js (demolition.js
    // cracks what was hit). Traffic is not scenery and is left out.
    function bump(next,speed) {
      const tiles=blockedTiles(next);
      if(!tiles.length) return;
      const ahead=Math.sign(speed)*car.length/2;
      car.bump={speed:Math.abs(speed),tiles,x:next.x+Math.cos(next.angle)*ahead,y:next.y+Math.sin(next.angle)*ahead};
    }
    function doors(traffic=[]) {
      const cs=Math.cos(car.angle),sn=Math.sin(car.angle);
      const points=[];
      for(const side of [-1,1]) for(const u of [.24,-.65]) {
        const offset=side*(car.width/2+.43);
        const p={x:car.x+cs*u-sn*offset,y:car.y+sn*u+cs*offset};
        if(area.canTravel(car,p) && !traffic.some(v=>touches(v,p))) points.push(p);
      }
      return points;
    }
    function canEnter(player) {
      return !car.occupied && Math.hypot(player.x-car.x,player.y-car.y)<2.35 && area.canTravel(player,car);
    }
    function enter(player) {
      if(!canEnter(player)) return false;
      car.occupied=true; Object.assign(player,{x:car.x,y:car.y}); return true;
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
      const speed=Math.min(9.5,Math.max(1.3,Math.sqrt(30*gap)),Math.max(0,car.speed)+17*dt);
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
          bump(next,car.speed);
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
    function step(dt,player,throttle,steer,traffic) {
      if(!car.occupied) return;
      if(throttle || steer) car.route=[];
      if(car.route.length) {
        followRoute(dt,traffic);
        Object.assign(player,{x:car.x,y:car.y,angle:car.angle-Math.PI/2});
        return;
      }
      const target=throttle>0?9.5:throttle<0?-4.5:0;
      const rate=car.speed*throttle<0?26:throttle?17:16;
      car.speed+=Math.sign(target-car.speed)*Math.min(Math.abs(target-car.speed),rate*dt);
      const travel=car.speed*dt, n=Math.max(1,Math.ceil(Math.abs(travel)/.13));
      for(let i=0;i<n;i++) {
        const length=travel/n, turn=length*steer*.64, heading=car.angle+turn/2;
        const next={...car,x:car.x+Math.cos(heading)*length,y:car.y+Math.sin(heading)*length,angle:car.angle+turn};
        if(!fits(next,traffic)) {bump(next,car.speed);car.speed=0;break;}
        Object.assign(car,next);
      }
      Object.assign(player,{x:car.x,y:car.y,angle:car.angle-Math.PI/2});
    }
    reset();
    // Rubble opened tiles (or Restart closed them): forget cached turn room.
    const forgetTiles=()=>turnCells.clear();
    return {car,reset,fits,doors,canEnter,enter,leave,driveTo,step,forgetTiles};
  }
  function create() {
    const vehicles=routes.map(({vehicle,length,width,speed},i)=>({vehicle,length,width,speed,paint:i}));
    function reset() {
      vehicles.forEach((v,i)=>{
        v.wait=0; v.distance=routes[i].start; Object.assign(v,tracks[i].pose(v.distance));
      });
    }
    function step(dt,from,to,obstacle=null) {
      let hit=null;
      vehicles.forEach((v,i)=>{
        const start=v.distance, paused=Math.min(dt,v.wait);
        v.wait-=paused;
        let travel=(dt-paused)*v.speed;
        const stop=routes[i].stop;
        if(stop!==undefined && start<stop && start+travel>=stop) {
          travel=stop-start; v.wait=2.5;
        }
        if(travel<=0) return;
        const steps=Math.max(1,Math.ceil((travel+(from?Math.hypot(to.x-from.x,to.y-from.y):0))/.12));
        let advanced=0;
        for(let n=1;n<=steps;n++) {
          const t=n/steps;
          const pose=tracks[i].pose(start+t*travel);
          if(obstacle) {
            // Yield enough space for a driver to turn out past the bumper.
            const buffer=obstacle.occupied?1.25:0;
            const occupied={...obstacle,length:obstacle.length+buffer,width:obstacle.width+buffer};
            if(overlap({...v,...pose},occupied) &&
              Math.hypot(pose.x-obstacle.x,pose.y-obstacle.y)<=Math.hypot(v.x-obstacle.x,v.y-obstacle.y)) break;
            if(overlap({...v,...pose},obstacle)) break;
          }
          advanced=t*travel; Object.assign(v,pose);
          if(from && touches(v,{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t})) hit=v.vehicle;
        }
        v.distance=(start+advanced)%tracks[i].length;
      });
      return hit;
    }
    reset();return {vehicles,step,reset};
  }

  const mat=color=>({color,texture:"fine",sculpture:true});
  const yellow=mat([249,197,45]), trim=mat([54,66,65]), glass=mat([77,126,140]), pale=mat([224,219,190]);
  const tyre=mat([36,41,43]), red=mat([184,75,62]), blue=mat([68,127,151]), lamp=mat([255,238,168]);
  const white=mat([236,230,207]), aqua=mat([86,161,155]), cargo=mat([181,144,96]);
  const letters={P:["110","101","110","100","100"],R:["110","101","110","101","101"],
    O:["010","101","101","101","010"],M:["101","111","111","101","101"],
    E:["111","100","110","100","111"],T:["111","010","010","010","010"]};
  function roverModel(v) {
    const mesh=[],cs=Math.cos(v.angle),sn=Math.sin(v.angle);
    const paint=mat([84,126,93]), roof=mat([236,228,199]), dark=mat([37,46,46]);
    const windows=mat([70,106,119]), chrome=mat([177,188,182]), led=mat([255,246,196]);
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
          for(const [outer,inner,m] of [[radius,.187,tyre],[.187,.14,chrome],[.14,.060,k%2?dark:chrome],[.060,0,chrome]])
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
    return mesh;
  }
  function model(v) {
    if(v.vehicle==="rover") return roverModel(v);
    const mesh=[],cs=Math.cos(v.angle),sn=Math.sin(v.angle);
    function block(u,n,z,l,w,h,m) {
      World.box(mesh,v.x+u*cs-n*sn,v.y+u*sn+n*cs,z,l,w,h,m,1,v.angle);
    }
    const bus=["bus","coach","minibus"].includes(v.vehicle);
    const truck=v.vehicle==="delivery" || v.vehicle==="flatbed";
    const tall=bus || truck;
    const body=v.vehicle==="bus"?yellow:v.vehicle==="coach"?white:v.vehicle==="minibus"?aqua:
      v.vehicle==="delivery"?aqua:v.vehicle==="flatbed"?red:v.paint===1?red:blue;
    const L=v.length,W=v.width;
    const axles=v.vehicle==="flatbed"?[-.36,-.22,.33]:[-.30,.31];
    for(const axle of axles) for(const side of [-1,1]) {
      const u=axle*L;
      block(u,side*(W/2-.06),.075,tall?.44:.34,.16,tall?.43:.31,tyre);
      block(u,side*W/2,.17,.16,.035,.14,pale);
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
      if(v.vehicle==="delivery") {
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
    } else {
      block(-.12,0,.62,1.25,W-.15,.35,glass);
      block(-.12,0,.95,1.13,W-.10,.09,body);block(-.10,0,.61,.09,W-.09,.36,body);
    }
    for(const s of [-1,1]) {
      block(L/2+.007,s*W*.33,.43,.035,.19,.12,lamp);
      block(-L/2-.007,s*W*.34,.47,.035,.16,.12,red);
    }
    return mesh;
  }
  return {lines,create,model,driving};
})();
