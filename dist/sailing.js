"use strict";

const Sailing=(()=>{
  const ports=[
    {name:"Mandrač landing",land:{x:17.5,y:62.5},water:{x:17.5,y:65.5}},
    {name:"St Nicholas Island",land:{x:38.5,y:83.5},water:{x:38.5,y:80.5}},
    {name:"Gull Islet",land:{x:108.5,y:105.5},water:{x:108.5,y:102.5}},
    {name:"Hvar harbour",land:{x:-34.5,y:105.5},water:{x:-34.5,y:102.5}}
  ];
  const islands=[
    {x:38,y:92,rx:10,ry:7,port:ports[1]},
    {x:108,y:113,rx:7,ry:6,port:ports[2]},
    {x:-28,y:120,rx:34,ry:12,port:ports[3]}
  ];
  function portForLand(point) {
    const island=islands.find(i=>Math.abs(point.x-i.x)<=i.rx+3 &&
      point.y>=Math.min(i.port.land.y-.5,i.y-i.ry-2) && point.y<=i.y+i.ry+3);
    return island?.port || ports[0];
  }
  // Centres allow the liner to turn through any heading. The tender meets its seaward side.
  const berths=[
    {name:"Split cruise berth",port:ports[0],water:{x:21.5,y:74.5},tender:{x:21.5,y:70.5}},
    {name:"Hvar cruise berth",port:ports[3],water:{x:-34.5,y:98.5},tender:{x:-34.5,y:94.5}}
  ];
  const wreck={x:79.5,y:127.5,name:"Wreck of the Sirena"};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=t=>Math.max(0,Math.min(1,t));
  function stamp(fill,place) {
    for (const {x:cx,y:cy,rx,ry} of islands) {
      for(let y=cy-ry-1;y<=cy+ry+1;y++) for(let x=cx-rx-1;x<=cx+rx+1;x++) {
        const a=Math.atan2((y-cy)/ry,(x-cx)/rx);
        const coast=1+.085*Math.sin(3*a+.6)+.065*Math.cos(5*a);
        const r=Math.hypot((x-cx)/rx,(y-cy)/ry);
        if(r<coast) fill(x,y,1,1,r>coast-.17?"k":"g");
      }
    }
    fill(38,83,2,6,"j"); fill(38,89,2,5,"s"); fill(39,93,5,2,"q");
    place("islandChapel",40,89,4,4,"c");
    place("olive",32,91,2,2,"t"); place("olive",35,95,2,2,"t");
    place("house",34,88,3,2,"h",5); place("bench",41,94,2,1,"m");
    fill(108,105,2,5,"j"); fill(108,110,2,5,"p");
    place("islandChapel",105,112,3,3,"c",1);
    // Hvar's long limestone island, a paved waterfront and the lanes up to Fortica.
    fill(-42,105,15,6,"q"); fill(-41,110,15,7,"s");
    fill(-36,113,16,3,"q"); fill(-38,114,2,13,"p"); fill(-45,125,9,2,"p");
    place("loggia",-42,111,7,2,"h"); place("islandChapel",-24,110,4,4,"c");
    place("tower",-20,111,2,2,"c");
    for(const [x,y,v] of [[-46,114,4],[-33,117,2],[-27,117,5],[-18,115,1],[-46,119,3]])
      place("house",x,y,4,3,"h",v);
    for(const x of [-41,-29]) place("bollard",x,105,1,1,"m");
    for(const x of [-40,-31]) place("palm",x,108,1,1,"t");
    place("bastion",-46,122,6,3,"w"); place("rampart",-40,122,6,1,"w");
    place("guard",-35,122,2,2,"c");
    for(const [x,y] of [[-53,118],[-50,122],[-13,112],[-7,117],[-3,120],[-12,126]])
      place("pine",x,y,2,2,"t");
    for(const [x,y] of [[-21,122],[-16,123],[-11,119]]) place("lavender",x,y,4,2,"t");
    place("wreck",77,126,5,3,null);
  }
  function create(area) {
    // Reserve water on both sides of the keel, including the decorative moorings.
    const {west,north,width,height}=area;
    const index=(x,y)=>(y-north)*width+x-west;
    const water=(x,y)=>area.tile(x,y)==="~" && !area.mooredHulls.has(y*area.width+x);
    // A summed-area table gives both hulls a clearance mask, including room to turn.
    const stride=width+1, blocked=new Uint32Array(stride*(height+1));
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      const k=(y+1)*stride+x+1;
      blocked[k]=Number(!water(west+x,north+y))+blocked[k-1]+blocked[k-stride]-blocked[k-stride-1];
    }
    const tender={maritime:true,hp:1}, cruise={maritime:true,cruise:true,hp:1};
    let boat;
    let transferBerth;
    function clearance(x,y,r) {
      const col=x-west,row=y-north;
      if(col<r || row<r || col+r>=width || row+r>=height) return false;
      const lo=(row-r)*stride,hi=(row+r+1)*stride;
      return blocked[hi+col+r+1]-blocked[lo+col+r+1]-blocked[hi+col-r]+blocked[lo+col-r]===0;
    }
    function hullGap(point) {
      const dx=point.x-cruise.x,dy=point.y-cruise.y,c=Math.cos(cruise.angle),s=Math.sin(cruise.angle);
      return Math.hypot(Math.max(0,Math.abs(dx*c+dy*s)-1.5),Math.max(0,Math.abs(dy*c-dx*s)-5.2));
    }
    function open(x,y) {
      return clearance(x,y,boat===cruise?6:1) && (boat===cruise || hullGap({x:x+.5,y:y+.5})>1.65);
    }
    const pass=(a,b)=>{
      const n=Math.max(1,Math.ceil(distance(a,b)*5)); let px=Math.floor(a.x),py=Math.floor(a.y);
      for(let i=1;i<=n;i++) {
        const x=Math.floor(a.x+(b.x-a.x)*i/n),y=Math.floor(a.y+(b.y-a.y)*i/n);
        if(!open(x,y) || (px!==x && py!==y && (!open(x,py)||!open(px,y)))) return false;
        px=x;py=y;
      }
      return true;
    };
    function moorCruise(berth) {
      Object.assign(cruise,berth.dock || berth.water,{angle:berth.angle ?? Math.PI/2,berth,port:berth.land?berth:null,afloat:false,course:[],attack:0,moving:false});
    }
    function reset() {
      boat=tender;transferBerth=null;
      Object.assign(tender,ports[0].water,{angle:.74,afloat:false,port:ports[0],course:[],attack:0,moving:false});
      moorCruise(berths[0]);
    }
    function canTransfer() {
      if(boat!==tender || !tender.afloat || tender.attack) return false;
      return hullGap(tender)<=3.5;
    }
    function boardCruise(player) {
      if(!canTransfer()) return false;
      Object.assign(tender,{afloat:false,moving:false,course:[]});
      transferBerth=cruise.berth;
      Object.assign(cruise,cruise.berth.water,{berth:null,port:null,afloat:true});
      boat=cruise;
      Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
      return true;
    }
    reset();
    function setCourse(goal) {
      if(!boat.afloat || boat.attack || !open(Math.floor(goal.x),Math.floor(goal.y))) return false;
      if(pass(boat,goal)) boat.course=[goal];
      else {
        const route=World.routeOn({width:area.width,walkable:open},boat,Math.floor(goal.x),Math.floor(goal.y));
        if(!route) return false;
        let prev=boat; const course=[];
        // Only retain turns whose removal would cut across shallows.
        const points=[{x:Math.floor(boat.x)+.5,y:Math.floor(boat.y)+.5},...route,goal];
        for(let i=0;i<points.length;) {
          let j=i;
          while(j+1<points.length && pass(prev,points[j+1])) j++;
          if(!pass(prev,points[j])) return false;
          prev=points[j];course.push(prev);i=j+1;
        }
        boat.course=course;
      }
      return true;
    }
    const reach=3.8, beach=new Uint8Array(width*height), coast=[];
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;x++) {
      if(area.walkable(x,y) && [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>water(x+dx,y+dy))) {
        beach[index(x,y)]=1; coast.push({x:x+.5,y:y+.5});
      }
    }
    // Survey the shoreline for a hull-length frontage and a clear approach.
    // The outer mark has turning room. At the inner mark the hull lies parallel to shore.
    const quays=[];
    for(const land of coast) for(let heading=0;heading<8;heading++) {
      const nx=Math.cos(heading*Math.PI/4),ny=Math.sin(heading*Math.PI/4);
      const offset=(along,out)=>({x:land.x-ny*along+nx*out,y:land.y+nx*along+ny*out});
      const approach=offset(0,7*(Math.abs(nx)+Math.abs(ny)));
      if(!clearance(Math.floor(approach.x),Math.floor(approach.y),6)) continue;
      let fits=true;
      for(let along=-5.5;along<=5.5 && fits;along+=.5) {
        const inside=offset(along,-1.5);
        if(area.tile(Math.floor(inside.x),Math.floor(inside.y))==="~") fits=false;
        for(let out=1;out<=7 && fits;out+=.5) {
          const point=offset(along,out);
          fits=water(Math.floor(point.x),Math.floor(point.y));
        }
      }
      if(fits) quays.push({land,water:approach,dock:offset(0,2.65),tender:offset(0,6.5),
        angle:heading*Math.PI/4,port:portForLand(land),name:area.roomAt(land.x,land.y).name});
    }
    function nearestQuay(point,location,filter,limit=Infinity) {
      let best=null;
      for(const quay of quays) {
        const gap=distance(point,quay[location]);
        if(gap>=limit) continue;
        // Keep the stationary sailboat clear throughout the sideways docking manoeuvre.
        const dx=tender.x-quay.land.x,dy=tender.y-quay.land.y;
        const c=Math.cos(quay.angle),s=Math.sin(quay.angle),out=dx*c+dy*s;
        if(Math.abs(dy*c-dx*s)<7 && out>0 && out<distance(quay.land,quay.water)+3) continue;
        if(filter(quay)) {limit=gap;best=quay;}
      }
      return best;
    }
    // The short transfer from the hull meets open water and the target tile
    // only. A seawall, another boat or the far side of a spit blocks it.
    function clearTransfer(afloat,land) {
      const steps=Math.ceil(distance(afloat,land)*8), lx=Math.floor(land.x), ly=Math.floor(land.y);
      for(let i=0;i<steps;i++) {
        const x=Math.floor(afloat.x+(land.x-afloat.x)*i/steps), y=Math.floor(afloat.y+(land.y-afloat.y)*i/steps);
        if((x!==lx || y!==ly) && !water(x,y)) return false;
      }
      return true;
    }
    function nearbyPort(preferred=null) {
      if(!boat.afloat || boat.attack) return null;
      if(boat===cruise) {
        if(transferBerth && !transferBerth.land && distance(boat,transferBerth.water)<=1.5) return transferBerth;
        return nearestQuay(boat,"water",q=>(!preferred || portForLand(preferred)===q.port) && pass(boat,q.water),2.1);
      }
      const named=ports.find(p=>distance(boat,p.water)<2.2 && (!preferred || portForLand(preferred)===p));
      if(named) return named;
      let best=null,gap=reach;
      for(let y=Math.max(north,Math.floor(boat.y-reach));y<=Math.min(north+height-1,Math.floor(boat.y+reach));y++)
        for(let x=Math.max(west,Math.floor(boat.x-reach));x<=Math.min(west+width-1,Math.floor(boat.x+reach));x++) {
          if(!beach[index(x,y)]) continue;
          const land={x:x+.5,y:y+.5},d=distance(boat,land);
          if(d>gap || (preferred && portForLand(land)!==portForLand(preferred)) || !clearTransfer(boat,land)) continue;
          best=land; gap=d;
        }
      return best && {land:best,water:{x:boat.x,y:boat.y},name:area.roomAt(best.x,best.y).name};
    }
    function canBoard(player,vessel=boat) {
      const port=vessel.port;
      return !boat.afloat && !!port && portForLand(player)===portForLand(port.land) &&
        (distance(player,port.land)<=1.5 || (vessel===tender && distance(player,tender)<=reach && clearTransfer(tender,player)));
    }
    function board(player,vessel=boat) {
      if(!canBoard(player,vessel)) return false;
      boat=vessel;
      if(boat===cruise) Object.assign(cruise,cruise.berth.water,{berth:null});
      boat.afloat=true;boat.port=null;Object.assign(player,{x:boat.x,y:boat.y});return true;
    }
    function land(player,preferred=null) {
      const port=nearbyPort(preferred);
      if(!port) return false;
      if(boat===cruise) {
        moorCruise(port);
        if(!port.land) {
          boat=tender;tender.afloat=true;
          Object.assign(player,{x:tender.x,y:tender.y,angle:tender.angle});
          return true;
        }
      } else Object.assign(tender,port.water,{afloat:false,port,course:[],moving:false});
      Object.assign(player,port.land);return true;
    }
    function mooringNear(point,shore=null) {
      let best=null,gap=reach;
      for(let y=Math.floor(point.y-reach);y<=point.y+reach;y++) for(let x=Math.floor(point.x-reach);x<=point.x+reach;x++) {
        if(!open(x,y)) continue;
        const berth={x:x+.5,y:y+.5},d=distance(point,berth);
        if(d<gap && (!shore || clearTransfer(berth,shore))) {best=berth;gap=d;}
      }
      return best;
    }
    function sailToLand(destination) {
      const region=portForLand(destination);
      if(boat===cruise) {
        const quay=nearestQuay(destination,"land",q=>q.port===region);
        return !!quay && setCourse(quay.water);
      }
      if(distance(destination,region.land)<1) return setCourse(region.water);
      const closest=coast.filter(p=>portForLand(p)===region).sort((a,b)=>distance(a,destination)-distance(b,destination));
      for(const land of closest) {
        const water=mooringNear(land,land);
        if(water && setCourse(water)) return true;
      }
      return false;
    }
    function steerWater(point) {
      if(setCourse(point)) return true;
      if(area.tile(Math.floor(point.x),Math.floor(point.y))!=="~") return false;
      const berth=mooringNear(point);
      if(berth && setCourse(berth)) return true;
      const quay=boat===cruise && nearestQuay(point,"dock",()=>true,5);
      return !!quay && setCourse(quay.water);
    }
    function step(dt,player) {
      if(!boat.afloat) return false;
      if(boat.attack) {boat.attack+=dt;return boat.attack>=5.4;}
      let remaining=dt*(boat===cruise?6.8:8.4);
      boat.moving=boat.course.length>0;
      while(boat.course.length && remaining>0) {
        const next=boat.course[0],d=distance(boat,next);
        if(d<.001){boat.course.shift();continue;}
        const heading=Math.atan2(boat.x-next.x,next.y-boat.y),diff=heading-boat.angle;
        boat.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*6);
        const travel=Math.min(d,remaining);
        boat.x+=(next.x-boat.x)*travel/d;boat.y+=(next.y-boat.y)*travel/d;
        remaining-=travel;if(travel===d) boat.course.shift();
      }
      Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
      if(boat===tender && distance(boat,wreck)<6) {boat.attack=.001;boat.course=[];boat.moving=false;}
      return false;
    }
    return {boat:tender,cruise,get active(){return boat;},canTransfer,boardCruise,reset,board,canBoard,land,nearbyPort,setCourse,sailToLand,steerWater,step};
  }
  const mat=color=>({color,texture:"fine",sculpture:true});
  const hull=mat([39,105,106]), stripe=mat([239,192,108]), wood=mat([139,86,53]), deck=mat([204,151,89]);
  const linen={color:[247,229,186],texture:"fine",coastal:true}, ochre={color:[221,117,72],texture:"fine",coastal:true}, red=mat([200,56,46]), coral=mat([245,104,68]);
  const dark=mat([107,31,44]), sucker=mat([250,165,122]), amber=mat([255,202,70]), ink=mat([39,28,35]);
  function tube(mesh,a,b,r,s,m,n=8) {
    const v=b.map((p,i)=>p-a[i]),len=Math.hypot(...v);
    if(len<.001)return;
    const axis=v.map(p=>p/len),h=Math.hypot(axis[0],axis[1]);
    const side=h>.001?[-axis[1]/h,axis[0]/h,0]:[1,0,0];
    const up=[-axis[2]*side[1],axis[2]*side[0],axis[0]*side[1]-axis[1]*side[0]];
    function ring(p,r) {return Array.from({length:n},(_,i)=>p.map((q,j)=>q+r*(side[j]*Math.cos(i*2*Math.PI/n)+up[j]*Math.sin(i*2*Math.PI/n))));}
    const lo=ring(a,r),hi=ring(b,s);
    for(let i=0;i<n;i++){const j=(i+1)%n;World.surface(mesh,[lo[i],lo[j],hi[j],hi[i]],m);}
  }
  const enamel=mat([242,237,217]), navy=mat([30,61,82]), glass=mat([60,127,151]),
    teak=mat([203,162,110]), funnel=mat([209,83,53]), pool=mat([72,192,190]);
  function liner(ship,t) {
    const mesh=[], cs=Math.cos(ship.angle),sn=Math.sin(ship.angle),bob=.035*Math.sin(t*1.3);
    const at=(u,v,z)=>[ship.x+u*cs-v*sn,ship.y+u*sn+v*cs,z+bob];
    function block(u,v,z,w,d,h,m) {
      World.box(mesh,...at(u,v,z),w,d,h,m,1,ship.angle);
    }
    const outline=[[-1.30,-4.7],[-.9,-5],[.9,-5],[1.30,-4.7],[1.55,-3.6],
      [1.55,2.5],[1.28,3.65],[.63,4.72],[0,5.35],[-.63,4.72],[-1.28,3.65],[-1.55,2.5],[-1.55,-3.6]];
    for(let i=0;i<outline.length;i++) {
      const [u,v]=outline[i],[x,y]=outline[(i+1)%outline.length];
      let last=.79,base=.01;
      for(const [scale,z,m] of [[.95,.31,navy],[1,.53,funnel],[1,1.18,enamel]]) {
        World.surface(mesh,[at(u*last,v*last,base),at(x*last,y*last,base),at(x*scale,y*scale,z),at(u*scale,v*scale,z)],m);
        last=scale;base=z;
      }
      World.surface(mesh,[at(0,0,1.18),at(u,v,1.18),at(x,y,1.18),at(x,y,1.18)],teak);
    }
    for(let i=0;i<3;i++) {
      const z=1.18+i*.51, w=2.76-i*.22, d=7.30-i*.79;
      block(0,.12,z,w,d,.19,enamel);
      block(0,.12,z+.19,w-.14,d-.18,.25,glass);
      for(let v=-2;v<=2;v++) block(0,v,z+.19,w-.11,.09,.25,enamel);
      block(0,.12,z+.44,w,d,.07,enamel);
    }
    block(0,2.17,2.71,2.50,1.42,.37,glass);
    block(0,2.17,3.08,2.68,1.54,.12,enamel);
    block(0,-2.13,2.72,1.24,1.15,.07,enamel);
    block(0,-2.13,2.79,.99,.89,.04,pool);
    for(const side of [-1,1]) for(const v of [-1.95,-.58,.8])
      block(side*1.40,v,1.46,.32,.99,.29,stripe);
    World.lathe(mesh,...at(0,-.50,2.70),[[0,.55],[.93,.43],[1.02,.44]],12,funnel);
    World.lathe(mesh,...at(0,-.50,3.71),[[0,.44],[.16,.44],[.17,.33]],12,navy);
    World.lathe(mesh,...at(0,1.55,3.20),[[0,.19],[.16,.24],[.34,.08]],10,enamel);
    return mesh;
  }
  function vessel(b,t) {
    const mesh=[],cs=Math.cos(b.angle),sn=Math.sin(b.angle),a=b.attack;
    const sunk=clamp((a-2.4)/2.3),roll=.63*sunk+.034*Math.sin(t*2),rock=.065*Math.sin(t*2.6);
    const pos=(u,v,z)=>{
      // The mast breaks to leeward as the hull is pulled under.
      const snap=clamp((a-2.6)/1.25),upper=Math.max(0,z-1.0);
      u+=upper*.89*snap;z-=upper*.82*snap;
      const height=z*Math.cos(roll)+u*Math.sin(roll)-sunk*(2.6+.29*v)+rock;
      const side=u*Math.cos(roll)-z*Math.sin(roll);
      return [b.x+side*cs-v*sn,b.y+side*sn+v*cs,height];
    };
    function face(points,m,both=false) {
      // Clip submerged geometry to the waterline, including the lowering sail.
      const loop=[];
      for(let i=0;i<points.length;i++) {
        const p=points[i],q=points[(i+1)%points.length];
        if(p[2]>=0)loop.push(p);
        if((p[2]>=0)!==(q[2]>=0)){const k=p[2]/(p[2]-q[2]);loop.push(p.map((v,j)=>v+k*(q[j]-v)));}
      }
      for(let i=1;i+1<loop.length;i++){const tri=[loop[0],loop[i],loop[i+1],loop[0]];World.surface(mesh,tri,m);if(both)World.surface(mesh,[tri[2],tri[1],tri[0],tri[2]],m);}
    }
    const outline=[[0,-1.65],[.57,-1.36],[.77,-.49],[.71,.53],[.43,1.23],[0,1.86],[-.43,1.23],[-.71,.53],[-.77,-.49],[-.57,-1.36]];
    for(let i=0;i<outline.length;i++) {
      const [u,v]=outline[i],[x,y]=outline[(i+1)%outline.length];
      let last=.69,z0=-.16;
      for(const [scale,z,m] of [[.94,.38,hull],[1,.49,stripe],[1.015,.62,hull]]) {
        face([pos(u*last,v*last,z0),pos(x*last,y*last,z0),pos(x*scale,y*scale,z),pos(u*scale,v*scale,z)],m,true);last=scale;z0=z;
      }
      face([pos(0,0,.56),pos(u,v,.62),pos(x,y,.62)],deck,true);
    }
    function spar(a,b,r,m) {
      const lo=pos(...a),hi=pos(...b);
      if(lo[2]<0 && hi[2]<0)return;
      if(lo[2]*hi[2]<0){const k=lo[2]/(lo[2]-hi[2]),p=lo.map((v,i)=>v+k*(hi[i]-v));if(lo[2]<0)lo.splice(0,3,...p);else hi.splice(0,3,...p);}
      tube(mesh,lo,hi,r,r*.82,m,7);
    }
    spar([0,.12,.55],[0,.12,3.28],.082,wood);
    spar([-.94,-1.10,1.17],[.36,.91,3.18],.06,wood);
    const peak=[.36,.91,3.15],clew=[-.94,-1.10,1.17],tack=[.83,.65,.82];
    const panel=(p,q,k)=>p.map((v,j)=>v+(q[j]-v)*k);
    for(let i=0;i<6;i++){
      const l=panel(clew,peak,i/6),r=panel(clew,peak,(i+1)/6);
      const p=panel(clew,tack,i/6),q=panel(clew,tack,(i+1)/6);
      const belly=.24*Math.sin((i+.5)*Math.PI/6);
      p[0]+=belly;q[0]+=belly;
      face([pos(...l),pos(...r),pos(...q),pos(...p)],i===1||i===4?ochre:linen,true);
    }
    face([pos(0,.12,3.25),pos(.06,-.53,3.04),pos(0,.12,2.94)],ochre,true);
    for(const v of [-.94,-.52]) spar([-.59,v,.64],[.59,v,.64],.074,wood);
    if(b.afloat && sunk<.65) {
      const p=pos(.28,-.97,.62);
      World.lathe(mesh,...p,[[0,.14],[.36,.20],[.52,.12]],8,hull);
      World.lathe(mesh,p[0],p[1],p[2]+.49,[[0,.12],[.16,.16],[.26,.07]],8,linen);
    }
    if(a) {
      octopus(mesh,b,a);
      const drift=clamp((a-2.55)/1.85);
      if(drift) for(let i=0;i<5;i++) {
        const theta=i*2.39996+b.angle,r=(.85+i*.20)*drift;
        const x=b.x+r*Math.cos(theta),y=b.y+r*Math.sin(theta);
        World.box(mesh,x,y,.025+.025*Math.sin(i+a*4),(.28+.12*i)*drift,.13*drift,.065,deck,1,theta+a*.12);
      }
    }
    return mesh;
  }
  function octopus(mesh,b,a) {
    const breach=clamp(a/1.25),grab=clamp((a-.7)/1.65),sub=clamp((a-3.9)/1.5);
    const approach=clamp(a/1.7);
    const x=b.x+1.7*approach+(wreck.x-b.x)*.62*(1-approach);
    const y=b.y-1.42*approach+(wreck.y-b.y)*.62*(1-approach);
    const z=-2.35+2.49*breach-3.5*sub;
    function bulb(dx,dy,dz,r,h,m) {
      const rings=[[0,.18],[.17,.74],[.48,1],[.77,.87],[.94,.49],[1,.12]];
      const visible=rings.map(([v,w])=>[z+dz+h*v,w*r]);
      const clipped=[];
      for(let i=0;i<visible.length;i++){
        const [v,w]=visible[i];
        if(i && v>=0 && visible[i-1][0]<0){const [p,u]=visible[i-1];clipped.push([0,u+(w-u)*(-p)/(v-p)]);}
        if(v>=0)clipped.push([v,w]);
      }
      if(clipped.length>=2)World.lathe(mesh,x+dx,y+dy,0,clipped,14,m);
    }
    for(let arm=0;arm<8;arm++) {
      const theta=arm*Math.PI/4+.37,reach=3.4+.55*Math.cos(arm*3);
      const holding=arm===2 || arm===3 || arm===4 || arm===5;
      let prev;
      for(let j=0;j<=14;j++) {
        const f=j/14,curve=theta+.38*Math.sin(f*5+a*1.5+arm)+f*.85;
        let px=x+Math.cos(curve)*(.50+f*reach),py=y+Math.sin(curve)*(.50+f*reach);
        let height=.28+.68*Math.sin(f*Math.PI)+.52*f*f*Math.sin(arm+.9*a);
        if(holding) {
          const curl=grab*f*f;
          px+=curl*(b.x+.96*Math.cos(theta+f*3)-px);
          py+=curl*(b.y+.98*Math.sin(theta+f*3)-py);
          height+=grab*(1.28*Math.sin(Math.PI*f)+f*(.93+.56*Math.cos(arm*3)));
        }else height+=.49*grab*Math.sin(Math.PI*f*1.3)+.34*f;
        const p=[px,py,Math.max(.015,z+height)];
        const radius=(.39-.34*f)*breach*(1-sub);
        if(prev && radius>.013 && p[2]>.025) {
          tube(mesh,prev,p,radius+.022,radius,arm%3?red:coral);
          if(j%2===0 && radius>.10) World.lathe(mesh,px+.025,py+.04,p[2]+radius*.73,[[0,radius*.48],[.035,radius*.59],[.054,radius*.29]],7,sucker);
        }
        prev=p;
      }
    }
    bulb(.04,-.23,.52,1.13,2.67,red);bulb(0,.26,0,1.01,1.66,coral);
    for(const [u,v,h,r] of [[.95,.24,1.73,.13],[.63,.58,2.10,.13],[.23,.68,2.33,.10],[-.36,.60,2.13,.12]])
      bulb(u,v,h,r,.12,coral);
    for(const side of [-1,1]){
      bulb(side*.63,.82,.91,.36,.55,dark);bulb(side*.65,.94,.99,.29,.40,amber);
      bulb(side*.66,1.12,1.12,.197,.105,ink);
    }
  }
  return {ports,berths,wreck,stamp,create,vessel,liner,distance,portForLand};
})();
