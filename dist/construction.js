"use strict";

// The rebuilding of Split, and Karepovac, the tip it works out of.
//
// Everything a blast brings down becomes a site once the fire is out and it has
// lain quiet for a minute or two, and each kind of thing goes back up its own way:
//
//   block, tower, stone, ring (Poljud)
//           built up again from their own faces, in stages (rebuild.js), behind a
//           fence, scaffolding and cranes (site-art.js), with sparkles at the end
//   mast    masts, chimneys, cranes: a mobile crane stands them up again
//   sink    ships: a barge crane raises them out of the water
//   plant   trees grow back from a planting pit
//   small   benches, lamps, kiosks, cars: they fly back together
//   repair  cracked but standing: scaffold and sheet only
//
// The first four leave rubble. Where there is room a crew clears it: an excavator
// working beside its own tipper truck, with a crane. There are two yards, one at
// Karepovac (which has the tip) and one outside Trogir (which has none).
//
// State, rules and models only (no DOM). game.js does the work on the baked
// scene through the hooks handed to `step`; emergency.js finds the roads.
const Construction=(()=>{
  const {box,surface,noise}=World;
  const {beam,swing,loads}=SiteArt;
  const mat=(color,texture="fine")=>({color,texture,sculpture:true});
  const yellow=mat([242,182,32]), deep=mat([204,142,22]), orange=mat([228,104,36]), rim=mat([200,204,206]);
  const tyre=mat([34,36,38]), dark=mat([58,62,66]), glass=mat([112,170,196]), lamp=mat([255,244,190]);
  const red=mat([214,52,40]), amber=mat([255,188,44]), dim=mat([150,104,30]), ink=mat([30,32,34]);
  const steel=mat([142,148,154]), chrome=mat([206,212,216]), white=mat([242,242,234]), whiteShade=mat([214,218,214]);
  const plank=mat([186,146,98]), timber=mat([174,132,86]), soil=mat([104,76,52],"earth"), water=mat([150,200,214]);
  const earth=[mat([142,122,96],"earth"),mat([160,142,112],"earth"),mat([122,108,90],"earth")];
  const rubble=[mat([182,174,160],"stone"),mat([188,108,74],"brick"),mat([124,120,114],"stone")];
  const stone=mat([214,204,178],"ashlar"), concrete=mat([188,184,172],"ashlar"), rust=mat([120,82,60]);

  // Nobody starts until a wreck has lain quiet for a minute or two (`wait`, in
  // seconds, for buildings and for small things).
  const TIMES={wait:[60,110],little:[45,75],give:240,travel:75,small:5};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=t=>t*t*(3-2*t);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const toward=(from,to)=>Math.atan2(to.y-from.y,to.x-from.x);

  // ------------------------------------------------------------- Karepovac
  const lot=[218,-119,246,-110];
  const dump={x:232.5,y:-115.5};
  const heap={x:240,y:-114.8};
  const bays=[-117.8,-115.5,-113.2,-110.9].map(y=>({excavator:[220.5,y],truck:[226,y]}));
  // A second yard outside Trogir serves Trogir, Čiovo and the coast that way.
  // There is no tip here: its trucks take their load home.
  const trogirLot=[-821,-123,-807,-111];
  const depots=[
    {id:"split",dump,bays},
    {id:"trogir",dump:null,bays:[-120.2,-115.8].map(y=>({excavator:[-818.2,y],truck:[-812.4,y]}))}
  ];
  // The nearer yard takes the job.
  const depotOf=s=>depots.reduce((a,b)=>dist(s,{x:b.bays[0].truck[0],y:b.bays[0].truck[1]})<dist(s,{x:a.bays[0].truck[0],y:a.bays[0].truck[1]})?b:a);
  // Called by split.js once the Trogir side of the map is laid out.
  function stampTrogir({fill,place,tile,objects}) {
    const [x0,y0,x1,y1]=trogirLot;
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      if(o.type!=="roadway" && o.x<x1 && o.x+o.w>x0 && o.y<y1 && o.y+o.d>y0) objects.splice(i,1);
    }
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) if(tile(x,y)!=="r") fill(x,y,1,1,"p");
    place("trogirShed",x1-4,y0,3,3,"h",2);
  }
  // Called by split.js: clear the lot, pave the yard and lay out the tip.
  function stamp({fill,place,tile,objects}) {
    const [x0,y0,x1,y1]=lot;
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      if(o.x<x1 && o.x+o.w>x0 && o.y<y1 && o.y+o.d>y0) objects.splice(i,1);
    }
    // Open ground to the south, as round the real tip: towers standing there
    // would hide the whole yard from view.
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      if(o.w*o.d<20 || o.x>=250 || o.x+o.w<=214 || o.y<y1-1 || o.y>=-97) continue;
      objects.splice(i,1);
      for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++) if(tile(x,y)!=="r") fill(x,y,1,1,"g");
    }
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) if(tile(x,y)!=="r") fill(x,y,1,1,x<235?"p":"g");
    place("karepovacMound",235,-119,11,9,"h");
    place("karepovacHut",229,-112,3,2,"h");
    place("karepovacFence",218,-110,17,1,"h");
  }
  // A terraced mound, each step rougher and darker than the one below.
  function mound(mesh,cx,cy,w,d,h,steps,seed) {
    for(let i=0;i<steps;i++) {
      const k=1-i/(steps+.6), z=h*i/steps;
      box(mesh,cx+(noise(i,seed,3)-.5)*.5,cy+(noise(i,seed,4)-.5)*.5,z,w*k,d*k,h/steps+.02,earth[(i+seed)%3]);
      for(let n=0;n<9;n++) box(mesh,cx+(noise(n,i,seed)-.5)*w*k*.9,cy+(noise(n,i,seed+1)-.5)*d*k*.9,z+h/steps,
        .25+noise(n,i,7)*.3,.2,.12,rubble[(n+i)%3],1,n*1.7);
    }
  }
  function draw(mesh,o) {
    if(o.type==="karepovacMound") mound(mesh,o.x+o.w/2,o.y+o.d/2,o.w,o.d,2.6,5,1);
    else if(o.type==="karepovacHut") {
      box(mesh,o.x+o.w/2,o.y+o.d/2,0,o.w-.3,o.d-.3,1.5,white);
      box(mesh,o.x+o.w/2,o.y+o.d/2,1.5,o.w,o.d,.16,rust);
      box(mesh,o.x+o.w/2,o.y+.12,.6,1.4,.08,.55,glass);
    } else if(o.type==="karepovacFence") {
      for(let x=o.x;x<=o.x+o.w;x+=1.4) box(mesh,x,o.y+.5,0,.1,.1,.95,steel);
      for(const z of [.45,.82]) box(mesh,o.x+o.w/2,o.y+.5,z,o.w,.05,.07,steel);
    } else return false;
    return true;
  }

  // ----------------------------------------------------------------- solids
  // A wheel lying across the direction `a`, as an eight-sided drum with a hub.
  function wheel(mesh,x,y,z,a,radius,width,turn=0) {
    const fx=Math.cos(a), fy=Math.sin(a), sx=-fy, sy=fx;
    const at=(k,side,r)=>{
      const t=turn+k*Math.PI/4;
      return [x+fx*Math.cos(t)*r+sx*side*width/2,y+fy*Math.cos(t)*r+sy*side*width/2,z+Math.sin(t)*r];
    };
    for(let k=0;k<8;k++) surface(mesh,[at(k,-1,radius),at(k+1,-1,radius),at(k+1,1,radius),at(k,1,radius)],tyre,k<4?.95:.7);
    for(const side of [-1,1]) for(let k=0;k<8;k+=2) {
      surface(mesh,[at(k,side,radius),at(k+1,side,radius),at(k+2,side,radius),at(k+1,side,0)],tyre,.85);
      surface(mesh,[at(k,side*1.06,radius*.52),at(k+1,side*1.06,radius*.52),at(k+2,side*1.06,radius*.52),at(k+1,side*1.06,0)],k%4?rim:chrome,1);
    }
  }

  // ----------------------------------------------------------------- state
  const sites=new Map(), vehicles=[], crews=[], bits=[], lifts=[];
  // What has been tipped on the mound, in truck loads.
  const tip={loads:0};

  const rest=()=>({yaw:0,r:2.1,h:.75,curl:3.5});
  const park=v=>Object.assign(v,{x:v.bay.x,y:v.bay.y,angle:0,state:"parked",path:null,legs:null,roadSpeed:0,speed:0,
    shift:0,stuck:0,wait:0,errand:null,load:0,pending:0,tip:0,bucket:0,script:[],arm:rest(),reversing:false,honk:0,held:0,line:null,track:0,keep:[]});
  // A third machine comes with every crew: a lorry with the crane in pieces.
  // It exists only while it is out, and starts from the excavator's bay once
  // that has pulled away.
  const ERECT=10;
  function callLorry(crew) {
    dropLorry(crew);
    const {x,y}=crew.excavator.bay;
    const v=crew.lorry=park({crew:crew.n,id:100+crew.n,vehicle:"lorry",works:true,build:true,extent:{r:5,h:5},bay:{x,y},length:3.8,width:1.35});
    v.cargo=true;
    vehicles.push(v);
    return v;
  }
  function dropLorry(crew) {
    const at=vehicles.indexOf(crew.lorry);
    if(at>=0) vehicles.splice(at,1);
    crew.lorry=null;
  }
  // Off the road and right up beside where the crane is to stand, on the side
  // the town is looked at from if there is room, so that the lifting is seen.
  // Returns the way there, or null if it cannot be done.
  function parkBy(env,job,crew,spot) {
    const lorry=crew.lorry, own={sites:job.sites,excavator:lorry};
    // Best off to one side on screen, so that it hides neither the crane nor
    // itself, and a shade nearer the viewer than further.
    const liked=a=>Math.abs(Math.sin(a-Math.PI/4))+.3*Math.cos(a-Math.PI/4);
    const sides=Array.from({length:16},(_,k)=>k*Math.PI/8).sort((a,b)=>liked(b)-liked(a));
    // Clear of the walls that are about to go up, its whole length of it.
    const walls=(p,a)=>job.sites.some(({o})=>[-1.9,0,1.9].some(k=>{
      const x=p.x+Math.cos(a)*k, y=p.y+Math.sin(a)*k;
      return x>o.x-.8 && x<o.x+o.w+.8 && y>o.y-.8 && y<o.y+o.d+.8;
    }));
    let tries=0;
    search: for(const r of [3.8,4.6,3.2,5.4,6.6,8]) for(const a of sides) {
      const p={x:spot.x+Math.cos(a)*r,y:spot.y+Math.sin(a)*r};
      if(walls(p,a) || !room(env,own,p) || taken(p,lorry)) continue;
      const way=walkWay(env,own,lorry,p);
      // Its tail to the crane when it stops.
      if(way) { lorry.facing=a; return way; }
      if(++tries>5) break search;
    }
    // Hemmed in all round: unload from where it stopped, if that will do.
    if(walls(lorry,lorry.angle) || dist(lorry,spot)>14) return null;
    lorry.facing=lorry.angle;
    return [];
  }
  const lengthAlong=(from,way)=>way.reduce((n,p,i)=>n+dist(p,i?way[i-1]:from),0);
  // Its work done, it drives off, and is gone once nobody is looking.
  function sendOff(env,crew) {
    const v=crew.lorry;
    if(!v || v.leaving) return;
    v.leaving=true; v.busy=false; v.cargo=false;
    if(v.state==="parked" || !send(env,v,"home",v.bay,0)) dropLorry(crew);
  }
  // What a saved game keeps of the rebuilding, so that a reload finds the town
  // as it was left: how long each wreck has lain, what rubble of a half-cleared
  // one is still there (`leftover`), how far up each building has got, and
  // where every crew and its machines had got to.
  function save(leftover=()=>null) {
    const records=[...sites.values()].map(site=>{
      const record={index:site.index,age:Math.round(site.age),calm:Math.round(Math.min(site.calm,site.wait)),
        wait:Math.round(site.wait),taken:site.taken,solo:Boolean(site.solo),
        t:site.taken && site.t>0?Math.round(site.t*10)/10:0};
      const left=site.begun?null:leftover(site.index);
      if(left) record.left=left;
      return record;
    });
    const at=v=>v.state==="parked"?null:[+v.x.toFixed(2),+v.y.toFixed(2),+v.angle.toFixed(2),v.state];
    const jobs=crews.filter(c=>c.job).map(c=>({n:c.n,phase:c.job.phase,sites:c.job.sites.map(s=>s.index),
      slot:c.job.team?c.job.slot:null,load:+(c.truck.load+c.truck.pending).toFixed(2),
      excavator:at(c.excavator),truck:at(c.truck)}));
    return {sites:records,crews:jobs};
  }
  const put=(v,saved)=>{
    if(!Array.isArray(saved) || !saved.slice(0,3).every(Number.isFinite)) return false;
    Object.assign(v,{x:saved[0],y:saved[1],angle:saved[2]});
    return true;
  };
  // Put it back after the wrecks themselves have been restored. `indexOf` maps a
  // saved object index to today's.
  function resume(env,records=[],jobs=[],indexOf=i=>i) {
    const saved=new Map();
    for(const record of records) {
      const site=sites.get(indexOf(record.index));
      if(!site) continue;
      for(const key of ["age","calm","wait"]) if(Number.isFinite(record[key])) site[key]=record[key];
      saved.set(site.index,record);
      if(record.left) env.trim(site.index,record.left);
    }
    // The crews first: their jobs own their sites.
    const teams=new Map();
    for(const data of jobs) {
      const crew=crews[data.n], list=data.sites.map(i=>sites.get(indexOf(i))).filter(Boolean);
      if(!crew || crew.job || !list.length) continue;
      const {excavator:ex,truck}=crew, first=list[0];
      const building=data.phase==="build", closing=["pack","leave","fence"].includes(data.phase);
      for(const site of list) { site.taken=true; env.hold(site.index); }
      const job=crew.job={sites:list,truck,excavator:ex,phase:data.phase,t:0,k:0,pits:null,delay:0,restored:true};
      if(Number.isInteger(data.slot)) {
        let team=teams.get(first.index);
        if(!team) teams.set(first.index,team={slots:[],spots:{},crews:0,lead:job});
        const hands=Math.max(1,jobs.filter(j=>j.sites[0]===data.sites[0]).length);
        const a=data.slot*Math.PI*2/Math.max(hands,4), {o}=first;
        team.slots.push(data.slot); team.crews++;
        team.spots[data.slot]={x:first.x+Math.cos(a)*(o.w/2+3),y:first.y+Math.sin(a)*(o.d/2+3)};
        Object.assign(job,{team,slot:data.slot,helper:team.lead!==job,lead:team.lead});
      }
      Object.assign(job,job.team?{target:job.team.spots[job.slot],near:0,reach:14}
        :{target:first,near:Math.min(first.o.w,first.o.d)/2+1,reach:first.r+6});
      const hasEx=put(ex,data.excavator), hasTruck=put(truck,data.truck);
      truck.load=clamp(data.load || 0,0,1);
      if(building) {
        for(const site of list) {
          const record=saved.get(site.index);
          Object.assign(site,{t:Math.min(record?.t || 0,lengthOf(site)-.5),tidied:true});
          env.close(site); env.unblock(site.index);
        }
        if(hasEx) goHome(env,ex);
        if(hasTruck) goHome(env,truck);
      } else if(closing) {
        // All but done: the rubble goes, the fences come next.
        job.phase="fence";
        for(const site of list) env.unblock(site.index);
        if(hasEx) goHome(env,ex);
        if(hasTruck) goHome(env,truck);
      } else if(data.phase==="travel" || !hasEx) {
        job.phase="travel";
      } else {
        // At work: straight back to it, on what rubble is left.
        ex.state="working";
        if(hasTruck) truck.state="working";
        job.gate={x:ex.x,y:ex.y};
        rise(env,first);
        job.built=true;
        job.pits=env.pits(job,ex);
        job.phase="setup";
      }
    }
    // Then whatever was going up without a crew.
    for(const [index,record] of saved) {
      const site=sites.get(index);
      if(!site || site.taken || !record.taken) continue;
      if(!record.solo && !(record.t>0)) { site.calm=site.wait; continue; }
      site.taken=true; env.hold(index);
      site.t=Math.min(record.t || 0,lengthOf(site)-.5);
      if(RUBBLE.includes(site.style)) {
        // Still being cleared behind its scaffolding if rubble was left.
        const clearing=!record.left || record.left.length>0;
        Object.assign(site,{solo:true,tidied:!clearing});
        if(clearing) site.t=Math.min(site.t,2.4);
        env.close(site);
        if(!clearing) env.unblock(index);
      } else if(site.style!=="repair") env.hide(site);
      lifts.push(site);
    }
  }

  function reset() {
    for(const crew of crews) crew.lorry=null;
    sites.clear(); vehicles.length=0; crews.length=0; bits.length=0; lifts.length=0; flourishes.length=0; tip.loads=0;
    for(const [n,{bay,depot}] of depots.flatMap(depot=>depot.bays.map(bay=>({bay,depot}))).entries()) {
      const crew={n,depot,job:null};
      for(const [kind,length,width,extent] of [["excavator",2.6,1.3,{r:4.6,h:4.8}],["truck",3.6,1.35,{r:3,h:3.4}]]) {
        const [x,y]=bay[kind];
        const v=park({crew:n,id:vehicles.length,vehicle:kind,works:true,build:true,extent,bay:{x,y},length,width});
        vehicles.push(v); crew[kind]=v;
      }
      crews.push(crew);
    }
  }

  // What has come down, and how it will go back up. `o` is its map object.
  const RUBBLE=["block","tower","stone","ring"];
  function styleFor(kind,o,height) {
    if(kind==="repair") return "repair";
    if(kind==="sink") return "sink";
    if(kind==="tree") return "plant";
    if(kind==="topple") return height<4?"small":o.w*o.d>=12?"tower":"mast";
    if(kind==="prop" || kind==="light" || o.w*o.d<6 || height<1.8) return "small";
    if(kind==="domino") return "ring";
    if(kind==="shell" || kind==="bastion" || kind==="landmark") return "stone";
    return kind==="tower" || height>=12?"tower":"block";
  }
  function add(index,o,height,kind) {
    const old=sites.get(index);
    if(old) {
      old.calm=0;
      // A cracked building that then falls needs the whole treatment.
      if(!(old.style==="repair" && kind!=="repair" && !old.taken)) return old;
      sites.delete(index);
    }
    const style=styleFor(kind,o,height);
    const site={index,o,style,H:Math.max(.5,height),x:o.x+o.w/2,y:o.y+o.d/2,r:Math.hypot(o.w,o.d)/2,
      calm:0,age:0,taken:false,t:0,p:0,u:0,shown:0};
    const [least,most]=["small","plant","mast"].includes(style)?TIMES.little:TIMES.wait;
    site.wait=least+noise(index,Math.floor(clock*7),91)*(most-least);
    sites.set(index,site);
    return site;
  }
  const gap=(a,b)=>Math.max(0,Math.max(a.o.x-b.o.x-b.o.w,b.o.x-a.o.x-a.o.w),Math.max(a.o.y-b.o.y-b.o.d,b.o.y-a.o.y-a.o.d));
  const lengthOf=site=>{
    const area=site.o.w*site.o.d;
    switch(site.style) {
      case "block": return 40+Math.min(24,area/5);
      case "tower": return 50+Math.min(45,site.H*2.2);
      case "stone": return 55+Math.min(55,area/8);
      case "ring": return 170;
      case "mast": return 18;
      case "sink": return 24;
      case "repair": return 45;
      case "plant": return 8;
      default: return TIMES.small;
    }
  };
  // The ones that are built up again from their own faces.
  const BUILT=["block","tower","stone","ring"];
  // How far through its run a building's own faces start and finish going up.
  const RISE={ring:[.05,.9],other:[.13,.9]};

  // ------------------------------------------------------------- the ground
  // Half the room an excavator needs about its middle.
  const CLEAR=1.3;
  const around=[[0,0],...Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)])];
  // Where the excavator's tracks can go: open ground, or the site itself.
  function footing(env,job,x,y) {
    return env.open(Math.floor(x),Math.floor(y)) || job.sites.some(({o})=>x>=o.x && x<o.x+o.w && y>=o.y && y<o.y+o.d);
  }
  const room=(env,job,p)=>around.every(([i,j])=>footing(env,job,p.x+i*CLEAR,p.y+j*CLEAR));
  // A walking way for the excavator, searched in a window round both ends.
  // The delivery lorry is gone again shortly: it is walked round where there
  // is room, and never leaves a crew with no way in.
  const walkWay=(env,job,from,to)=>pathTo(env,job,from,to,false) ?? pathTo(env,job,from,to,true);
  function pathTo(env,job,from,to,pastLorry) {
    const x0=Math.floor(Math.min(from.x,to.x))-14, y0=Math.floor(Math.min(from.y,to.y))-14;
    const W=Math.min(90,Math.ceil(Math.abs(to.x-from.x))+29), H=Math.min(90,Math.ceil(Math.abs(to.y-from.y))+29);
    // It goes round whatever else is standing about, not through it.
    const inWay=(p,v)=>v.vehicle!=="excavator"?hitsTruck(p,v,v.crew===job.excavator.crew?1.3:1.6):dist(p,v)<2.9;
    const self=job.excavator;
    const standing=vehicles.filter(v=>v!==self && !(pastLorry && v.vehicle==="lorry") && v.state!=="parked" && v.state!=="drive" && !inWay(from,v) && !inWay(to,v));
    const seen=job.seen ??= new Map();
    const fits=(x,y)=>{
      const key=Math.round(x*4)+","+Math.round(y*4);
      let v=seen.get(key);
      if(v===undefined) seen.set(key,v=room(env,job,{x,y}));
      return v;
    };
    const ok=(x,y)=>fits(x,y) && !standing.some(v=>inWay({x,y},v));
    const clear=(a,b)=>{
      const n=Math.ceil(dist(a,b)*3);
      for(let i=1;i<=n;i++) if(!ok(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)) return false;
      return true;
    };
    if(clear(from,to)) return [{x:to.x,y:to.y}];
    const id=(x,y)=>(y-y0)*W+x-x0, start=id(Math.floor(from.x),Math.floor(from.y));
    const goal=id(Math.floor(to.x),Math.floor(to.y));
    const parent=new Map([[start,-1]]), queue=[start];
    for(let i=0;i<queue.length && !parent.has(goal);i++) {
      const c=queue[i], cx=c%W+x0, cy=Math.floor(c/W)+y0;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const x=cx+dx, y=cy+dy, k=id(x,y);
        if(x<x0 || y<y0 || x>=x0+W || y>=y0+H || parent.has(k) || !ok(x+.5,y+.5)) continue;
        if(dx && dy && (!footing(env,job,cx+dx+.5,cy+.5) || !footing(env,job,cx+.5,cy+dy+.5))) continue;
        parent.set(k,c); queue.push(k);
      }
    }
    // Cut off: it clambers straight over.
    if(goal===start) return [{x:to.x,y:to.y}];
    if(!parent.has(goal)) return null;
    const cells=[];
    for(let c=goal;c!==start;c=parent.get(c)) cells.push({x:c%W+x0+.5,y:Math.floor(c/W)+y0+.5});
    cells.reverse();
    cells[cells.length-1]={x:to.x,y:to.y};
    // Pull the string tight.
    const out=[];
    let at=from, i=0;
    while(i<cells.length) {
      let j=cells.length-1;
      while(j>i && !clear(at,cells[j])) j--;
      out.push(cells[j]); at=cells[j]; i=j+1;
    }
    return out;
  }
  // The middle of the truck's bed.
  const bedOf=t=>({x:t.x-Math.cos(t.angle)*.62,y:t.y-Math.sin(t.angle)*.62});
  // Would an excavator at `p` be in another machine, standing there now or on
  // its way to stop there?
  const taken=(p,self,also=null)=>vehicles.some(v=>{
    if(v===self || v===also || v.state==="parked") return false;
    const at=v.state==="drive"?{...v,...Emergency.end(v)}:v;
    return v.vehicle!=="excavator"?hitsTruck(p,at,v.crew===self.crew?1.3:1.6):dist(p,at)<2.9;
  });
  // `pad` is the excavator's own reach about its middle: half its width beside
  // its own truck, which it works up against, more beside a stranger.
  const hitsTruck=(p,t,pad=1.3)=>{
    const c=Math.cos(t.angle), s=Math.sin(t.angle), dx=p.x-t.x, dy=p.y-t.y;
    return Math.abs(dx*c+dy*s)<t.length/2+pad && Math.abs(-dx*s+dy*c)<t.width/2+pad;
  };
  // Where to stand to reach `target` from `near` to `far` away, closest to `from`.
  function stand(env,job,truck,target,from,near,far,also=null) {
    let best=null, score=Infinity;
    for(const r of [near,(near+far)/2,far]) for(let k=0;k<20;k++) {
      const p={x:target.x+Math.cos(k*Math.PI/10)*r,y:target.y+Math.sin(k*Math.PI/10)*r};
      if(truck && hitsTruck(p,truck)) continue;
      // Nor on top of another crew.
      if(taken(p,job.excavator,truck)) continue;
      if(also) { const d=dist(p,also); if(d<2.3 || d>3.35) continue; }
      const s=dist(p,from)+(r-near)*.1;
      if(s<score && room(env,job,p)) { best=p; score=s; }
    }
    return best;
  }
  // A place nearer the rubble the truck can back straight into.
  function loadSpot(env,job,truck,first) {
    let best=null, score=dist(truck,first)-1;
    for(let r=first.r+2;r<first.r+6;r+=1) for(let k=0;k<24;k++) {
      const a=k*Math.PI/12, p={x:first.x+Math.cos(a)*r,y:first.y+Math.sin(a)*r};
      const run=dist(truck,p);
      if(run<2 || run>16) continue;
      const s=dist(p,first)+run*.15;
      if(s>=score) continue;
      // It backs in, so it faces the way it came from.
      const angle=toward(p,truck), steps=Math.ceil(run*2);
      let ok=true;
      for(let i=0;i<=steps && ok;i++) {
        const body={x:truck.x+(p.x-truck.x)*i/steps,y:truck.y+(p.y-truck.y)*i/steps,angle,length:truck.length,width:truck.width};
        ok=env.fits(body) && vehicles.every(v=>v===truck || v.state==="parked" || v.state==="drive" || !Traffic.overlap(body,v));
      }
      if(ok) { best=p; score=s; }
    }
    return best;
  }

  // ---------------------------------------------------------------- driving
  // Where the other vehicles are, or are going to stop.
  const others=v=>vehicles.filter(o=>o!==v && o.state!=="parked").map(o=>o.state==="drive"?Emergency.end(o):o);
  function send(env,v,errand,target,reach,near=0) {
    if(errand==="site") v.keep=others(v);
    let found=Emergency.haul(env.area,v,target,reach,near);
    // No road close by: stop wherever one comes nearest and walk the rest.
    if(!found && errand==="site" && v.vehicle==="excavator") found=Emergency.haul(env.area,v,target,reach+22,near);
    v.errand=errand; v.state=found?"drive":"idle"; v.wait=0; v.reversing=false;
    // Too far to wait for: join the road part of the way there, out of sight.
    if(found && errand==="site") Emergency.shorten(v,220,env.onScreen);
    return found;
  }
  // A vehicle that found no road never left the yard.
  const goHome=(env,v)=>{ if(!send(env,v,"home",v.bay,0)) park(v); };
  function arrived(env,v) {
    v.roadSpeed=0; v.path=null; v.legs=null;
    // Home is home: nothing still on its way into the bed, or the crew would
    // wait for ever for a truck that never empties.
    if(v.errand==="home") Object.assign(v,{state:"parked",errand:null,shift:0,stuck:0,load:0,pending:0,tip:0,arm:rest(),script:[]});
    else if(v.errand==="dump") { v.state="tipping"; v.t=0; }
    else v.state="working";
  }

  // --------------------------------------------------------------- the arm
  // The excavator works through a script of small steps, so every move starts
  // exactly where the last one ended.
  const pose=(dur,to)=>({op:"pose",dur,to});
  function scoop(env,crew,job) {
    const {excavator:ex,truck}=crew, pit=job.pits[job.k], bed=truck.state==="working"?bedOf(truck):null;
    const from={x:ex.x,y:ex.y};
    const both=bed && stand(env,job,truck,pit,from,1.9,3.3,bed);
    const dig=both || stand(env,job,bed?truck:null,pit,from,1.9,3.2) || from;
    // No truck to load: the skip beside the site, never the bare ground.
    const skip=bed?null:job.skips?.reduce((a,b)=>!a || dist(b,dig)<dist(a,dig)?b:a,null) ?? null;
    let unload=!bed?(skip && stand(env,job,null,skip,dig,2,3.1)) || dig:both || stand(env,job,truck,bed,dig,2.5,3.2) || dig;
    const s=ex.script;
    const way=dist(ex,dig)>.3?walkWay(env,job,from,dig):null;
    if(way) s.push({op:"walk",way});
    const at0=way || dist(ex,dig)<=.3?dig:from;
    let carry=dist(unload,at0)>.3?walkWay(env,job,at0,unload):null;
    if(!carry) unload=at0;
    const reach=clamp(dist(at0,pit),1.7,3.3), at=Math.max(.05,pit.z*.5);
    s.push(pose(.7,{face:pit,r:reach,h:at+1.3,curl:4.3}),
      pose(.45,{r:reach,h:at+.15,curl:4.35}),
      {op:"bite",k:job.k,pit},
      pose(.5,{r:reach-.55,h:at+.1,curl:3.15}),
      pose(.55,{r:reach-.55,h:2.55,curl:3.1}));
    if(carry) s.push(pose(.3,{r:2,h:2.55}),{op:"walk",way:carry,loaded:true});
    const into=skip && dist(unload,skip)<=3.4?skip:null;
    const to=bed || into || {x:unload.x+1,y:unload.y+2};
    s.push(pose(.85,{face:to,r:clamp(dist(unload,to),1.7,3.3),h:2.55,curl:3.1}),
      pose(.35,{curl:4.85}),
      {op:"drop",to,bed:Boolean(bed),skip:into},
      {op:"wait",dur:.45},
      pose(.25,{curl:3.6}));
  }
  function spill(from,to,count,spread) {
    for(let i=0;i<count;i++) {
      const fall=.34+noise(i,bits.length,4)*.14;
      bits.push({x:from.x+(noise(i,bits.length,1)-.5)*spread,y:from.y+(noise(i,bits.length,2)-.5)*spread,z:from.z,
        vx:(to.x-from.x)/fall*(.5+noise(i,2,3)*.6),vy:(to.y-from.y)/fall*(.5+noise(i,3,3)*.6),vz:.3,floor:to.z,
        m:rubble[i%3],size:.14+noise(i,bits.length,5)*.18,turn:i*1.9,wait:noise(i,bits.length,6)*.22});
    }
  }
  // A chunk of the wreck hopping from one spot to another.
  function toss(from,to) {
    if(bits.length>160) return;
    const i=bits.length, T=.4+noise(i,1,9)*.25;
    bits.push({x:from.x,y:from.y,z:from.z,vx:(to.x-from.x)/T,vy:(to.y-from.y)/T,vz:(to.z-from.z+6*T*T)/T,floor:0,life:T,
      m:rubble[i%3],size:.18+noise(i,2,9)*.24,turn:i*2.3,wait:0});
  }
  // Where the bucket is in the world.
  function mouth(v) {
    const a=v.angle+v.arm.yaw, c=Math.cos(a), s=Math.sin(a), u=v.arm.r+Math.cos(v.arm.curl)*.35, n=.28;
    return {x:v.x+u*c-n*s,y:v.y+u*s+n*c,z:v.arm.h-.15};
  }
  // Turn and roll toward a point; true once there.
  function walkTo(v,p,dt,speed) {
    const d=dist(v,p);
    if(d<.06) return true;
    const turn=wrap(toward(v,p)-v.angle);
    const step=clamp(turn,-2.6*dt,2.6*dt);
    // The house stays pointing where it was while the tracks swing under it.
    v.angle+=step; v.arm.yaw=wrap(v.arm.yaw-step);
    if(Math.abs(turn)<.5) {
      const go=Math.min(d,speed*dt);
      v.x+=(p.x-v.x)/d*go; v.y+=(p.y-v.y)/d*go;
      v.track+=go;
    } else v.track+=Math.abs(step)*.5;
    return false;
  }
  function stepArm(env,v,dt,job) {
    const op=v.script[0];
    if(!op) return;
    // Somebody too close to the swinging arm: sound the horn and hold still,
    // though not for ever.
    const near=env.eye && (dist(env.eye,v)<2.3 || (op.op!=="walk" && dist(env.eye,mouth(v))<1.4));
    if(near && v.held<7) { v.held+=dt; v.honk=.3; return; }
    if(!near) v.held=Math.max(0,v.held-dt);
    if(op.op==="walk") {
      // Folds the arm in while it travels.
      const a=v.arm, k=Math.min(1,dt*3);
      a.yaw+=wrap(0-a.yaw)*k*.6; a.r+=(2-a.r)*k; a.h+=((op.loaded?2.3:1.5)-a.h)*k;
      op.speed ??= clamp(op.way.reduce((n,p,i)=>n+dist(p,i?op.way[i-1]:v),0)/3.5,2.4,8);
      // Another machine across its path: it waits its turn, though not for ever.
      const ahead=vehicles.some(o=>o!==v && o.state!=="parked" && o.crew!==v.crew && dist(v,o)<2.5 &&
        Math.abs(wrap(toward(v,o)-toward(v,op.way[0])))<1.1);
      if(ahead && (v.waited=(v.waited ?? 0)+dt)<6) return;
      if(!ahead) v.waited=0;
      if(walkTo(v,op.way[0],dt,op.speed)) { op.way.shift(); if(!op.way.length) v.script.shift(); }
    } else if(op.op==="pose") {
      if(!op.from) {
        op.from={...v.arm};
        const end={...op.from,...op.to};
        if(op.to.face) end.yaw=op.from.yaw+wrap(toward(v,op.to.face)-v.angle-op.from.yaw);
        op.end=end; op.t=0;
      }
      op.t+=dt;
      const k=smooth(Math.min(1,op.t/op.dur));
      for(const key of ["yaw","r","h","curl"]) v.arm[key]=op.from[key]+(op.end[key]-op.from[key])*k;
      if(op.t>=op.dur) v.script.shift();
    } else if(op.op==="bite") {
      env.scoop(job,op.k);
      v.bucket=1;
      env.puff(op.pit.x,op.pit.y);
      v.script.shift();
    } else if(op.op==="drop") {
      spill(mouth(v),{x:op.to.x,y:op.to.y,z:op.bed?.95:op.skip?.62:.05},14,.45);
      v.bucket=0;
      if(op.bed) crews[v.crew].truck.pending+=1/job.pits.length;
      else if(op.skip) op.skip.load++;
      else env.puff(op.to.x,op.to.y);
      v.script.shift();
    } else if((op.dur-=dt)<=0) v.script.shift();
  }
  // Rolling straight back or forward, off the road graph.
  function stepLine(v,dt) {
    const {line}=v, d=dist(v,line.to);
    if(d<.05) { v.line=null; v.reversing=false; return true; }
    const go=Math.min(d,dt*Math.min(2.2,.5+d,.5+dist(v,line.from)));
    v.x+=(line.to.x-v.x)/d*go; v.y+=(line.to.y-v.y)/d*go;
    v.angle+=clamp(wrap(line.angle-v.angle),-2*dt,2*dt);
    v.track+=go*(line.back?-1:1);
    return false;
  }

  // ------------------------------------------------------------------- jobs
  const sizeOf=site=>site.o.w*site.o.d;
  const big=site=>site.style==="ring" || sizeOf(site)>=80 || (site.H>=12 && sizeOf(site)>=12);
  // The wrecks lying together with this one, itself first.
  function cluster(first) {
    const group=[first];
    for(let i=0;i<group.length;i++) for(const site of sites.values())
      if(group.length<6 && !group.includes(site) && !site.taken && !site.solo && RUBBLE.includes(site.style) &&
        gap(site,group[i])<=5) group.push(site);
    return group;
  }
  // Is this one for the excavators? A great building, or a whole run of them.
  function wantsCrew(site) {
    if(site.solo || !RUBBLE.includes(site.style)) return false;
    if(site.wants===undefined || clock>=site.asked) {
      const group=cluster(site);
      const wants=group.some(big) || (group.length>=4 && group.reduce((n,s)=>n+sizeOf(s),0)>=100);
      for(const s of group) { s.wants=wants; s.asked=clock+.5; }
      site.wants=wants; site.asked=clock+.5;
    }
    return site.wants;
  }
  let clock=0;
  // Somewhere round it for the tracks to stand.
  function hasRoom(env,site) {
    if(site.room===undefined) {
      const {o}=site, job={sites:[site]};
      let n=0;
      for(let x=o.x-2;x<=o.x+o.w+2;x+=2) for(const y of [o.y-2,o.y+o.d+2]) if(room(env,job,{x,y})) n++;
      for(let y=o.y;y<=o.y+o.d;y+=2) for(const x of [o.x-2,o.x+o.w+2]) if(room(env,job,{x,y})) n++;
      site.room=n>=6;
    }
    return site.room;
  }
  function start(env,crew,first) {
    const group=cluster(first).filter(s=>s.calm>=s.wait*.5).slice(0,4);
    for(const site of group) { site.taken=true; env.hold(site.index); }
    // Poljud, or anything like it, gets every crew that is free.
    const free=crews.filter(c=>!c.job && c.depot===crew.depot && c.truck.state!=="tipping" && !c.truck.load);
    const hands=first.style==="ring" || sizeOf(first)>=600?free:[crew];
    const team=hands.length>1?{slots:[],spots:{},crews:hands.length}:null;
    let lead=null;
    for(const [k,hand] of hands.entries()) {
      const job=hand.job={sites:group,truck:hand.truck,excavator:hand.excavator,phase:"travel",t:0,k:0,pits:null,delay:k*.6};
      if(team) {
        // Each to its own side of the wreck.
        const a=k*Math.PI*2/hands.length, {o}=first;
        team.slots.push(k);
        team.spots[k]={x:first.x+Math.cos(a)*(o.w/2+3),y:first.y+Math.sin(a)*(o.d/2+3)};
        Object.assign(job,{team,slot:k,target:team.spots[k],near:0,reach:14,helper:k>0,lead:lead ?? job});
        lead ??= job;
      } else Object.assign(job,{target:first,near:Math.min(first.o.w,first.o.d)/2+1,reach:first.r+6});
    }
  }
  // A crew that cannot get to work goes home; its job goes on without it.
  function quit(env,crew) {
    const {job,excavator:ex,truck}=crew;
    sendOff(env,crew);
    for(const v of [ex,truck]) { v.script.length=0; v.line=null; v.keep=[]; if(v.state!=="parked") goHome(env,v); }
    if(job.team) { job.team.slots=job.team.slots.filter(k=>k!==job.slot); job.team.crews--; }
    crew.job=null;
  }
  // Nobody can get an excavator in: up go the scaffolds instead.
  function leaveToScaffolders(env,crew) {
    for(const site of crew.job.sites) { site.solo=true; site.taken=false; }
    quit(env,crew);
  }
  const canDig=(env,job,ex)=>{
    const s=job.sites[0], spot=stand(env,job,null,{x:s.x,y:s.y},ex,1.5,Math.max(3.3,s.r+2));
    return Boolean(spot && walkWay(env,job,ex,spot));
  };
  function stepCrew(env,crew,dt) {
    const {job,excavator:ex,truck}=crew;
    // Each grab the crane swings over ends up in the truck.
    if(job.grabs) {
      job.dropped ??= 0;
      while(job.dropped<job.grabs.length && job.clock>job.grabs[job.dropped].t+1.6) {
        const {drop}=job.grabs[job.dropped++];
        if(drop?.skip) drop.skip.load++;
        else if(truck.state==="working") truck.pending+=.7/job.grabs.length;
      }
    }
    const next=phase=>{ job.phase=phase; job.t=0; };
    if(job.delay>0) { job.delay-=dt; return; }
    // The crawler crane goes together first; then the lorry is done.
    if(job.erecting) {
      const v=crew.lorry;
      if(!v) job.erecting=false;
      else if(!v.way) {
        if(!v.busy) Object.assign(v,{busy:true,cargo:false});
        job.from??=job.clock;
        if(job.clock-job.from>ERECT) { job.erecting=false; sendOff(env,crew); }
      }
    }
    job.t+=dt;
    const first=job.sites[0];
    if(job.phase==="travel") {
      // One route search a frame: the truck first, then the excavator.
      if(!job.sent) {
        job.sent=1;
        if(!send(env,truck,"site",job.target,job.reach,job.near) && job.helper) quit(env,crew);
        return;
      }
      if(job.sent===1) {
        job.sent=2;
        send(env,ex,"site",job.target,job.reach,job.near);
        return;
      }
      if(job.sent===2 && !job.helper) {
        if(ex.state==="drive" && dist(ex,ex.bay)<5 && job.t<8) return;
        job.sent=3;
        const lorry=callLorry(crew);
        if(!send(env,lorry,"site",job.target,job.reach+4,job.near)) dropLorry(crew);
        return;
      }
      const all=[ex,truck,crew.lorry].filter(Boolean);
      if(all.every(v=>v.state!=="drive") || job.t>TIMES.travel) {
        for(const v of all) if(v.state==="drive") arrived(env,v);
        if(ex.state!=="working" || !canDig(env,job,ex)) {
          if(job.helper) return quit(env,crew);
          if(first.style!=="ring") return leaveToScaffolders(env,crew);
          ex.state="idle";
        }
        job.gate={x:ex.x,y:ex.y};
        if(truck.state==="working") {
          const spot=loadSpot(env,job,truck,first);
          if(spot) {
            job.road={x:truck.x,y:truck.y,angle:truck.angle};
            truck.line={from:{x:truck.x,y:truck.y},to:spot,angle:toward(spot,truck),back:true};
            truck.reversing=true;
          }
        }
        rise(env,first);
        job.pits=env.pits(job,ex.state==="working"?ex:first);
        if(job.grabs && crew.lorry?.state==="working") {
          const way=parkBy(env,job,crew,job.crane);
          if(way) {
            job.erecting=job.built=true; crew.lorry.way=way;
            // Nothing is lifted until it has arrived and put the crane up.
            const wait=lengthAlong(crew.lorry,way)/4+2.5;
            for(const grab of job.grabs) grab.t+=wait;
            for(const e of job.loose ?? []) if(e.due<Infinity) e.due+=wait;
          } else sendOff(env,crew);
        }
        next("setup");
      }
    } else if(job.phase==="setup") {
      if(!truck.line) { env.retarget?.(job); next("load"); }
    } else if(job.phase==="load") {
      if(ex.state!=="working") {
        // No way in at all (an islet, a courtyard): it goes in clouds of dust.
        if(job.t>1.2) {
          job.t=0;
          if(job.k<job.pits.length) { env.puff(job.pits[job.k].x,job.pits[job.k].y); env.scoop(job,job.k++); }
          else next("pack");
        }
      } else if(!ex.script.length) {
        if(job.k<job.pits.length) { scoop(env,crew,job); job.k++; }
        // The truck stays under the crane until the last grab is in.
        else if(!env.craning?.(job)) next("pack");
      }
    } else if(job.phase==="pack") {
      if(!job.packed) {
        job.packed=true;
        env.sweep(job);
        if(ex.state==="working") ex.script.push({op:"walk",way:walkWay(env,job,ex,job.gate) ?? [{...job.gate}]},pose(.6,{yaw:0,r:2.1,h:.75,curl:3.5}));
        if(truck.state==="working" && job.road)
          truck.line={from:{x:truck.x,y:truck.y},to:job.road,angle:job.road.angle,back:false};
      } else if(!truck.line && job.t>1 && !env.peeling?.(job)) {
        if(truck.state==="working") {
          // Side by side on the tip, not on top of one another.
          const tipAt=crew.depot.dump;
          if(!tipAt) goHome(env,truck);
          else if(!send(env,truck,"dump",{x:tipAt.x,y:tipAt.y+(crew.n-1.5)*2.3},0)) { tip.loads++; goHome(env,truck); }
        } else if(truck.state==="idle") park(truck);
        next("leave");
      }
    } else if(job.phase==="leave") {
      if(!ex.script.length || job.t>25) {
        if(ex.state==="working") { ex.keep=[]; ex.script.length=0; goHome(env,ex); }
        else if(ex.state==="idle") park(ex);
        next("fence");
      }
    } else if(job.phase==="fence") {
      if(job.helper) { for(const s of job.skips ?? []) env.puff(s.x,s.y); job.team.crews--; crew.job=null; }
      // Nothing is closed off with somebody still standing in it, nor while
      // another crew is still digging.
      // Say what the hold-up is, or it looks as if the crew has stalled.
      else if((job.blocked=job.sites.some(env.occupied)) ) return;
      else if(!job.team || job.team.crews<=1) {
        for(const site of job.sites) { env.close(site); site.t=0; }
        // The skips go with the fence going up.
        for(const s of job.skips ?? []) env.puff(s.x,s.y);
        job.skips=null;
        next("build");
      }
    } else if(!job.sites.some(site=>sites.has(site.index))) { sendOff(env,crew); crew.job=null; }
    else deliverMast(env,crew,dt);
  }
  // No crawler was wanted: the lorry's pieces become the tower crane instead.
  function deliverMast(env,crew,dt) {
    const v=crew.lorry, site=crew.job.sites[0];
    if(!v || v.leaving || crew.job.erecting) return;
    if(site.erect===undefined) {
      if(!site.yard) return;
      if(!site.awaiting) {
        const way=site.yard.crane && v.state==="working" && site.p<.5 && parkBy(env,crew.job,crew,site.yard.crane);
        if(!way) return sendOff(env,crew);
        v.way=way; site.awaiting=true;
      }
      if(v.way) return;
      site.awaiting=false; site.erect=0; site.delivered=true; v.busy=true; v.cargo=false;
    }
    if((site.erect+=dt)>=ERECT) { delete site.erect; sendOff(env,crew); }
  }

  // The building (or raising) of one site, whoever is doing it.
  // How high a crane must stand here to be seen over the roofs about it.
  const rise=(env,site)=>{ site.sky ??= Math.min(site.H+9,Math.max(site.H,env.skyline?.(site) ?? 0)); };
  // Glints and confetti when something is whole again.
  const flourishes=[];
  function celebrate(site) {
    const {style,o}=site;
    if(style==="small" || style==="plant") return;
    const ring=style==="ring";
    flourishes.push({build:true,finale:ring?"fireworks":"sparkle",x:site.x,y:site.y,z0:o.z ?? 0,H:site.H,w:o.w,d:o.d,
      r:Math.min(14,site.r*.85),age:0,life:ring?12:3.4,extent:ring?{r:30,h:24}:{r:Math.min(20,site.r+5),h:Math.ceil(site.H+8)}});
  }
  function stepBuild(env,site,dt) {
    rise(env,site);
    const length=lengthOf(site);
    const {style}=site;
    if(BUILT.includes(style)) {
      if(!site.yard) {
        site.yard=SiteArt.layout(env.open,site.o);
        // Neighbouring sites share the sky: a second mast close by is a small derrick.
        const c=site.yard.crane;
        if(c && [...sites.values()].some(s=>s!==site && s.yard?.crane && dist(s.yard.crane,c)<11)) site.yard.crane=null;
      }
      const [from,to]=RISE[style==="ring"?"ring":"other"];
      // The fence goes up and the crane is put together while the last of the
      // wreck is taken away. Nothing is laid until the ground is clear.
      if(!site.begun) {
        if(site.t<from*length) site.t=Math.min(site.t+dt,from*length);
        site.p=site.t/length;
        if(site.t<from*length || !env.cleared(site)) return;
        site.begun=true;
        site.plan=env.begin(site);
      }
      site.t+=dt;
      site.p=Math.min(1,site.t/length);
      // The real thing comes back a course at a time.
      const u=clamp((site.p-from)/(to-from),0,1), stages=site.plan?.stages ?? 20;
      site.u=u;
      const shown=Math.floor(u*stages+1e-6);
      if(shown>site.shown) { site.shown=shown; env.reveal(site,shown/stages); }
    } else {
      site.t+=dt;
      site.p=Math.min(1,site.t/length);
      // Cracks are painted out behind the sheet, which then drops.
      if(style==="repair" && !site.done && site.t>=length-4) { site.done=true; env.finish(site); }
    }
    if(site.t>=length) {
      if(!site.done) { site.done=true; env.finish(site); }
      env.puff(site.x,site.y);
      celebrate(site);
      sites.delete(site.index);
    }
  }

  // `env`: {area, eye, onScreen, burning, busy, occupied, open, fits, hold,
  // close, pits, scoop, sweep, hide, reveal, finish, puff}.
  function step(dt,env) {
    clock+=dt;
    for(const v of vehicles) {
      v.honk=Math.max(0,v.honk-dt);
      // Rubble thrown from the bucket counts once it has landed.
      if(v.pending>0) { const d=Math.min(v.pending,dt*.35); v.load=Math.min(1,v.load+d); v.pending-=d; }
      if(v.state==="drive" && Emergency.roll(v,dt,env.area,env.eye)) arrived(env,v);
      else if(v.state==="tipping") {
        v.t+=dt;
        v.tip=smooth(clamp(Math.min(v.t/1.6,(5-v.t)/1.2),0,1));
        if(v.t>1.2 && v.load>0) {
          const back={x:v.x-Math.cos(v.angle)*2.1,y:v.y-Math.sin(v.angle)*2.1};
          if(Math.floor(v.t*8)!==Math.floor((v.t-dt)*8)) spill({...back,z:1.1},{x:back.x-Math.cos(v.angle)*.6,y:back.y-Math.sin(v.angle)*.6,z:.05},5,.7);
          v.load=Math.max(0,v.load-dt*.4);
          if(!v.load) { tip.loads++; env.puff(back.x,back.y); }
        }
        if(v.t>5) { v.tip=0; v.load=0; goHome(env,v); }
      }
      if(v.line) stepLine(v,dt);
      if(v.state==="working" && v.vehicle==="excavator" && crews[v.crew].job) stepArm(env,v,dt,crews[v.crew].job);
    }
    for(const crew of crews) {
      const v=crew.lorry;
      if(v?.leaving && (v.state!=="drive" || !env.onScreen(v))) dropLorry(crew);
      // The last few tiles, across open ground.
      else if(v?.way) {
        if(v.way.length) { if(walkTo(v,v.way[0],dt,4)) v.way.shift(); }
        else {
          const turn=wrap(v.facing-v.angle);
          v.angle+=clamp(turn,-2.6*dt,2.6*dt);
          if(Math.abs(turn)<.05) v.way=null;
        }
      }
    }
    for(let i=bits.length-1;i>=0;i--) {
      const p=bits[i];
      if(p.wait>0) { p.wait-=dt; continue; }
      p.vz-=12*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
      if(p.life===undefined?p.z<=p.floor:(p.life-=dt)<=0) bits.splice(i,1);
    }
    for(let i=flourishes.length-1;i>=0;i--) if((flourishes[i].age+=dt)>flourishes[i].life) flourishes.splice(i,1);
    for(const site of sites.values()) if(!site.taken) {
      site.age+=dt;
      const busy=env.busy(site.index);
      site.calm=busy || env.burning(site) ? 0 : site.calm+dt;
      // A fire that will not go out does not put the job off for ever.
      if(!busy && site.age>TIMES.give) site.calm=Math.max(site.calm,site.wait);
    }
    for(const crew of crews) {
      if(crew.job) {
        stepCrew(env,crew,dt);
        if(crew.job?.phase==="build") for(const site of crew.job.sites) if(sites.has(site.index)) stepBuild(env,site,dt);
        continue;
      }
      // A truck standing in its bay is empty, whatever was still landing in it.
      if(crew.truck.state==="parked") { crew.truck.load=0; crew.truck.pending=0; }
      // The truck tips its load before it sets out again.
      if(crew.truck.state==="tipping" || crew.truck.load>0) continue;
      // Ordinary jobs take one crew each, and never more than two at once from a yard.
      if(crews.filter(c=>c.depot===crew.depot && c.job && !c.job.team).length>=2) continue;
      const first=[...sites.values()].filter(s=>!s.taken && s.calm>=s.wait && wantsCrew(s) && depotOf(s)===crew.depot).sort((a,b)=>b.age-a.age)[0];
      if(!first) continue;
      if(first.style!=="ring" && !hasRoom(env,first)) first.solo=true;
      else start(env,crew,first);
    }
    // Everything that needs no excavator: a few at a time, each on its own.
    const sort=s=>s.style==="small" || s.style==="plant"?"little":s.style==="repair"?"repair":"other";
    const most={little:8,repair:3,other:4};
    for(const site of sites.values()) {
      if(site.taken || site.calm<site.wait || wantsCrew(site)) continue;
      const kind=sort(site);
      if(lifts.filter(s=>sort(s)===kind).length>=most[kind]) continue;
      site.taken=true; site.t=0; env.hold(site.index);
      if(RUBBLE.includes(site.style)) {
        // No excavator: the wreck is cleared as the site is set up.
        site.solo=true;
        env.close(site);
      } else if(site.style!=="repair") env.hide(site);
      lifts.push(site);
    }
    for(let i=lifts.length-1;i>=0;i--) {
      if(sites.get(lifts[i].index)!==lifts[i]) { lifts.splice(i,1); continue; }
      const site=lifts[i];
      if(site.solo && !site.tidied && site.t>2.5) { site.tidied=true; env.tidy(site); }
      stepBuild(env,site,dt);
    }
  }
  // The black hole has swallowed `gone` (object indices): those jobs are over.
  // Everything elsewhere in town carries on. `release` hands each held site back.
  function abort(release,gone) {
    const lost=index=>!gone || gone.has(index);
    for(const crew of crews) {
      const {job}=crew;
      if(!job?.sites.some(s=>lost(s.index))) continue;
      for(const site of job.sites) if(!lost(site.index) && sites.get(site.index)===site) {
        release(site.index);
        Object.assign(site,{taken:false,solo:false,begun:false,t:0,p:0,u:0,shown:0,yard:null,plan:null});
      }
      crew.job=null;
      for(const v of [crew.excavator,crew.truck]) park(v);
      dropLorry(crew);
    }
    for(const site of [...sites.values()]) if(lost(site.index)) {
      if(site.taken) release(site.index);
      sites.delete(site.index);
    }
    for(let i=lifts.length-1;i>=0;i--) if(sites.get(lifts[i].index)!==lifts[i]) lifts.splice(i,1);
    if(!gone) { bits.length=0; flourishes.length=0; for(const v of vehicles) park(v); for(const crew of crews) dropLorry(crew); }
  }

  // ------------------------------------------------------- vehicle models
  function frame(mesh,x,y,a) {
    const c=Math.cos(a), s=Math.sin(a);
    const P=(u,n,z)=>[x+u*c-n*s,y+u*s+n*c,z];
    return {P,
      at:(u,n,z,w,d,h,m,turn=0)=>box(mesh,x+u*c-n*s,y+u*s+n*c,z,w,d,h,m,1,a+turn),
      bar:(p,q,w,h,m)=>beam(mesh,P(...p),P(...q),w,h,m)};
  }
  const beaconOn=(v,now,calm)=>calm || Math.floor(now*5+v.id)%2===0;

  function truckModel(mesh,v,now,calm) {
    const {at,bar,P}=frame(mesh,v.x,v.y,v.angle), a=v.angle, live=v.state!=="parked";
    const spin=(v.state==="drive" && !calm?now*9:v.track*3.4);
    for(const u of [-1.3,-.6,1.25]) for(const n of [-.58,.58]) {
      const [x,y]=P(u,n,0);
      wheel(mesh,x,y,.33,a,.33,.27,spin);
      at(u,n*1.05,.7,.62,.22,.07,dark);
    }
    // Chassis, tank, bumpers and lights.
    for(const n of [-.28,.28]) at(-.05,n,.42,3.4,.14,.18,dark);
    at(.35,.52,.34,.62,.26,.3,chrome);
    at(.35,-.52,.36,.5,.22,.24,dark);
    at(1.82,0,.34,.16,1.36,.24,dark);
    for(const n of [-.48,.48]) at(1.91,n,.4,.04,.22,.13,lamp);
    at(-1.82,0,.5,.1,1.28,.16,dark);
    const braking=v.reversing && beaconOn(v,now*1.4,calm);
    for(const n of [-.5,.5]) { at(-1.88,n,.52,.03,.2,.11,red); at(-1.89,n*.62,.52,.02,.14,.1,braking?lamp:steel); }
    // Cab in two tiers, with glass all round.
    at(1.3,0,.62,1.04,1.32,.62,orange);
    at(1.82,0,.72,.04,.9,.34,dark);
    for(let i=0;i<4;i++) at(1.845,0,.76+i*.08,.02,.8,.025,chrome);
    at(1.22,0,1.24,.86,1.28,.5,glass);
    for(const n of [-.62,.62]) for(const u of [.82,1.62]) at(u,n,1.24,.08,.08,.52,orange);
    for(const n of [-.65,.65]) { at(1.22,n,1.24,.07,.03,.5,orange); at(1.72,n*1.16,1.2,.07,.1,.36,ink); bar([1.62,n,1.5],[1.72,n*1.14,1.5],.04,.04,ink); }
    at(1.2,0,1.74,.98,1.38,.13,orange);
    at(1.2,0,1.87,.6,.9,.05,white);
    at(1.42,0,1.9,.16,.5,.12,live && beaconOn(v,now,calm)?amber:dim);
    bar([.68,-.48,.6],[.68,-.48,2.05],.13,.13,chrome);
    // The tipper body swings up about a hinge at the tail.
    const tilt=v.tip*.82, ct=Math.cos(tilt), st=Math.sin(tilt), hinge=-1.78;
    const B=(u,n,z)=>[hinge+(u-hinge)*ct-(z-.72)*st,n,.72+(u-hinge)*st+(z-.72)*ct];
    const bed=(p,q,w,h,m)=>bar(B(...p),B(...q),w,h,m);
    bed([-1.76,0,.76],[.56,0,.76],1.34,.09,deep);
    for(const n of [-.66,.66]) {
      bed([-1.76,n,1.08],[.56,n,1.08],.09,.56,yellow);
      bed([-1.76,n,1.39],[.62,n,1.39],.13,.07,chrome);
      for(let u=-1.55;u<.45;u+=.48) bed([u,n*1.08,.82],[u,n*1.08,1.34],.07,.08,deep);
    }
    bed([.56,0,1.12],[.56,0,1.62],1.4,.11,yellow);
    bed([.56,0,1.62],[.86,0,1.62],1.3,.07,yellow);
    bed([-1.79-v.tip*.06,0,.8-v.tip*.12],[-1.79-v.tip*.2,0,1.36-v.tip*.05],1.34,.08,yellow);
    if(v.tip>0) bar([-.1,0,.6],B(.1,0,.74),.14,.14,chrome);
    const count=Math.ceil(v.load*42);
    for(let i=0;i<count;i++) {
      const u=clamp(-1.6+noise(i,v.id,1)*2-v.tip*.9,-1.75,.42), n=noise(i,v.id,2)*1.04-.52;
      const z=1+noise(i,v.id,3)*.24+Math.floor(i/14)*.3*(1-Math.abs(n));
      const size=.24+noise(i,v.id,4)*.24;
      bed([u,n,z],[u+size,n+(noise(i,v.id,5)-.5)*.2,z+.04],size,size*.7,rubble[i%3]);
    }
  }

  function excavatorModel(mesh,v,now,calm) {
    const low=frame(mesh,v.x,v.y,v.angle), a=v.arm, live=v.state!=="parked";
    const travel=v.state==="drive" && !calm?now*4:v.track;
    for(const n of [-.56,.56]) {
      low.at(0,n,.06,2.04,.36,.4,tyre);
      low.at(0,n,.46,1.9,.38,.06,dark);
      low.at(0,n*1.02,.17,1.7,.38,.17,dark);
      for(const u of [-1.02,1.02]) { const [x,y]=low.P(u,n,0); wheel(mesh,x,y,.29,v.angle,.29,.36,travel*3); }
      for(const u of [-.5,0,.5]) { const [x,y]=low.P(u,n*1.08,0); wheel(mesh,x,y,.2,v.angle,.13,.24,travel*5); }
      // Cleats that run round as it moves.
      for(let i=0;i<9;i++) {
        const u=((i*.26+travel)%2.34+2.34)%2.34-1.17;
        low.at(u,n,.52,.09,.42,.04,steel);
        low.at(-u,n,0,.09,.42,.05,steel);
      }
    }
    low.at(0,0,.22,1.2,.8,.3,dark);
    low.at(0,0,.52,.86,.86,.12,ink);
    const top=frame(mesh,v.x,v.y,v.angle+a.yaw), {at,bar}=top;
    // House: deck, engine bay, counterweight with hazard stripes.
    at(-.22,0,.64,1.5,1.36,.16,deep);
    at(-.55,.06,.8,.96,1.22,.56,yellow);
    at(-.55,.06,1.36,.8,1.02,.07,deep);
    at(-1.13,0,.7,.34,1.34,.62,deep);
    at(-1.3,0,.76,.12,1.1,.48,yellow);
    for(let i=0;i<5;i++) at(-1.37,-.44+i*.22,.8,.03,.11,.3,ink);
    for(let i=0;i<4;i++) at(-.82+i*.17,.68,.92,.09,.03,.34,ink);
    for(const n of [.64,-.14]) bar([-.95,n,1.64],[-.2,n,1.64],.035,.035,chrome);
    for(const u of [-.95,-.2]) bar([u,.64,1.36],[u,.64,1.66],.035,.035,chrome);
    bar([-.85,.34,1.36],[-.85,.34,1.98],.15,.15,dark);
    at(-.85,.34,1.98,.19,.19,.05,ink);
    if(live && !calm && (v.script.length || v.state==="drive")) for(let i=0;i<3;i++) {
      const k=(now*1.3+i/3)%1;
      at(-.85-k*.3,.34,2.05+k*.9,.1+k*.2,.1+k*.2,.08+k*.12,k<.5?dark:steel);
    }
    // Cab on the near side of the arm.
    at(.18,-.4,.8,.86,.58,.34,yellow);
    at(.18,-.4,1.14,.82,.54,.66,glass);
    for(const u of [-.22,.58]) for(const n of [-.66,-.14]) at(u,n,1.14,.08,.08,.68,yellow);
    at(.18,-.67,1.44,.78,.02,.05,yellow);
    at(.18,-.4,1.8,.96,.68,.11,yellow);
    at(.56,-.4,1.83,.07,.4,.07,live?lamp:steel);
    at(-.06,-.4,1.91,.17,.17,.13,(live || v.honk>0) && beaconOn(v,now*(v.honk>0?2.4:1),calm)?amber:dim);
    // Arm: solve the two joints so the bucket pin sits at (r, h).
    const n=.28, px=.32, pz=1.02, L1=2.05, L2=1.65;
    const reach=clamp(Math.hypot(a.r-px,a.h-pz),.75,L1+L2-.03);
    const aim=Math.atan2(a.h-pz,a.r-px), lift=Math.acos(clamp((L1*L1+reach*reach-L2*L2)/(2*L1*reach),-1,1));
    const ex=px+Math.cos(aim+lift)*L1, ez=pz+Math.sin(aim+lift)*L1;
    const wx=px+Math.cos(aim)*reach, wz=pz+Math.sin(aim)*reach;
    const bow=aim+lift+.3, mx=px+Math.cos(bow)*L1*.52, mz=pz+Math.sin(bow)*L1*.52;
    for(const side of [-.15,.15]) {
      bar([px,n+side*.7,pz-.1],[mx,n+side*.7,mz],.22,.4,yellow);
      bar([mx,n+side*.7,mz],[ex,n+side*.7,ez],.2,.36,yellow);
    }
    bar([px,n,pz-.1],[mx,n,mz],.13,.16,deep);
    bar([ex,n,ez],[wx,n,wz],.34,.34,yellow);
    for(const side of [-.26,.26]) {
      const bx=px+(mx-px)*.75, bz=pz+(mz-pz)*.75-.12, cx=px+.45, cz=.86;
      bar([cx,n+side,cz],[cx+(bx-cx)*.55,n+side,cz+(bz-cz)*.55],.11,.11,dark);
      bar([cx+(bx-cx)*.5,n+side,cz+(bz-cz)*.5],[bx,n+side,bz],.065,.065,chrome);
    }
    bar([mx,n,mz+.22],[ex+(wx-ex)*.12,n,ez+(wz-ez)*.12+.24],.09,.09,dark);
    bar([mx+(ex-mx)*.7,n,mz+(ez-mz)*.7+.24],[ex+(wx-ex)*.3,n,ez+(wz-ez)*.3+.14],.055,.055,chrome);
    for(const [jx,jz] of [[px,pz],[ex,ez],[wx,wz]]) at(jx,n,jz-.09,.18,.52,.18,dark);
    // Bucket: floor, back and cheeks, with teeth on the lip.
    const b=a.curl, lip=[wx+Math.cos(b)*.72,wz+Math.sin(b)*.72], heel=[wx+Math.cos(b+1.15)*.52,wz+Math.sin(b+1.15)*.52];
    bar([wx,n,wz],[heel[0],n,heel[1]],.72,.08,dark);
    bar([heel[0],n,heel[1]],[lip[0],n,lip[1]],.72,.08,dark);
    for(const side of [-.36,.36]) {
      surface(mesh,[top.P(wx,n+side,wz),top.P(heel[0],n+side,heel[1]),top.P(lip[0],n+side,lip[1]),
        top.P((wx+lip[0])/2,n+side,(wz+lip[1])/2)],deep,.9);
      bar([wx,n+side,wz],[heel[0],n+side,heel[1]],.05,.07,deep);
    }
    for(let i=-2;i<=2;i++) bar([lip[0],n+i*.15,lip[1]],[lip[0]+Math.cos(b)*.17,n+i*.15,lip[1]+Math.sin(b)*.17],.07,.06,chrome);
    if(v.bucket>0) for(let i=0;i<9;i++) {
      const s=.3+noise(i,v.id,11)*.5, t=noise(i,v.id,12);
      const u=wx+(heel[0]-wx)*(1-s)*.6+(lip[0]-wx)*s*.8, z=wz+(heel[1]-wz)*(1-s)*.6+(lip[1]-wz)*s*.8+.06+t*.14;
      at(u,n+noise(i,v.id,13)*.54-.27,z,.17+t*.14,.18,.15,rubble[i%3],i*1.3);
    }
  }

  function vehicleModel(mesh,v,now,calm) {
    if(v.vehicle==="lorry") {
      lorryModel(mesh,v,now,calm);
      // Loaded: the same pieces it will put up, stowed.
      if(v.cargo) erectModel(mesh,CARGO,v,0,now,calm,false);
    } else if(v.vehicle==="truck") truckModel(mesh,v,now,calm);
    else excavatorModel(mesh,v,now,calm);
  }
  function bitsModel(mesh,near,range) {
    for(const p of bits) if(p.wait<=0 && dist(p,near)<range)
      box(mesh,p.x,p.y,p.z,p.size,p.size*.8,p.size*.7,p.m,1,p.turn+p.z*3);
  }

  // ------------------------------------------------------------- delivery
  const cabBlue=mat([52,104,176]);
  function lorryModel(mesh,v,now,calm) {
    const {at,bar,P}=frame(mesh,v.x,v.y,v.angle), a=v.angle;
    const spin=v.state==="drive" && !calm?now*9:v.track*3.4;
    for(const u of [-1.45,-.72,1.42]) for(const n of [-.6,.6]) {
      const [x,y]=P(u,n,0);
      wheel(mesh,x,y,.33,a,.33,.28,spin);
      at(u,n*1.05,.7,.62,.22,.07,dark);
    }
    for(const n of [-.28,.28]) at(-.1,n,.42,3.7,.14,.18,dark);
    // The flat bed, its side rails and the headboard.
    at(-.55,0,.72,2.9,1.42,.12,steel);
    for(const n of [-.71,.71]) at(-.55,n,.84,2.9,.05,.09,yellow);
    at(.92,0,.84,.09,1.42,.62,yellow);
    // Cab, glass and beacon.
    at(1.5,0,.6,.9,1.34,.66,cabBlue);
    at(1.46,0,1.26,.78,1.3,.44,glass);
    for(const n of [-.63,.63]) for(const u of [1.1,1.82]) at(u,n,1.26,.08,.08,.46,cabBlue);
    at(1.44,0,1.7,.9,1.38,.12,white);
    at(1.6,0,1.82,.16,.5,.12,v.state!=="parked" && beaconOn(v,now,calm)?amber:dim);
    at(2,0,.34,.14,1.36,.24,dark);
    for(const n of [-.46,.46]) at(2.08,n,.4,.03,.22,.13,lamp);
    // Outriggers go down while it lifts.
    if(v.busy) for(const u of [-1.9,.7]) for(const n of [-1,1]) {
      bar([u,n*.6,.55],[u,n*1.35,.5],.14,.14,chrome);
      at(u,n*1.35,0,.14,.14,.5,dark);
      at(u,n*1.35,0,.36,.36,.07,ink);
    }
    // The loader's post behind the cab.
    at(.72,0,.84,.24,.24,.95,red);
  }
  // The pieces of a crane, each as a mesh where it will stand.
  // `spec`: {x,y,base,tall,reach,aim,crawler,heading,hook}.
  function craneParts(spec,now,calm) {
    const {x,y,base,tall,reach,hook,crawler}=spec, parts=[];
    const part=(kind,draw)=>{ const mesh=[]; draw(mesh); if(mesh.length) parts.push({kind,mesh}); };
    part("base",mesh=>{
      if(crawler) {
        const {at}=frame(mesh,x,y,spec.heading);
        for(const side of [-.62,.62]) {
          at(0,side,0,2,.36,.34,tyre);
          for(let n=0;n<7;n++) at(((n*.3)%2.1)-1,side,.34,.1,.4,.04,steel);
        }
      }
      box(mesh,x,y,base,1.25,1.25,.26,crawler?dark:concrete);
    });
    const sections=Math.max(3,Math.round(tall/1.6)), high=tall/sections;
    for(let k=0;k<sections;k++) part("mast",mesh=>{
      for(const i of [-.22,.22]) for(const j of [-.22,.22]) box(mesh,x+i,y+j,base+k*high,.09,.09,high,yellow);
      for(let q=.75;q<tall;q+=.75) if(q>=k*high && q<(k+1)*high) {
        box(mesh,x,y,base+q,.54,.54,.06,yellow);
        beam(mesh,[x-.22,y+.22,base+q-.7],[x+.22,y+.22,base+q],.05,.05,deep);
        beam(mesh,[x+.22,y+.22,base+q-.7],[x+.22,y-.22,base+q],.05,.05,deep);
      }
    });
    // The upper works, sorted out of the finished crane.
    const full=[];
    SiteArt.towerCrane(full,x,y,base,tall,reach,hook,1,now,calm,null,!crawler);
    const c=Math.cos(hook.aim), s=Math.sin(hook.aim), upper={head:[],counter:[],jib:[],hook:[]};
    for(const face of full) {
      let low=Infinity, u=0;
      for(const [px,py,pz] of face.vertices) { low=Math.min(low,pz); u+=(px-x)*c+(py-y)*s; }
      u/=face.vertices.length;
      if(u>.55) upper[low>=base+tall-.05?"jib":"hook"].push(face);
      else if(low>=base+tall-.05) upper[u<-.5?"counter":"head"].push(face);
    }
    for(const [kind,mesh] of Object.entries(upper)) if(mesh.length) parts.push({kind,mesh});
    return parts;
  }
  // Where each kind of piece rides on the bed: along, across, height.
  function stowed(kind,n) {
    if(kind==="base") return [-1.45,0,.98];
    if(kind==="mast") return [-.35,(n%3-1)*.44,1.08+Math.floor(n/3)*.4];
    if(kind==="head") return [.45,0,1.2];
    if(kind==="counter") return [-1.5,0,1.5];
    return [-.55,0,1.95];
  }
  // The assembly `t` seconds in: pieces already set, the one in the loader's
  // grip, and those still on the lorry.
  function erectModel(mesh,spec,lorry,t,now,calm,loader=true) {
    const parts=craneParts(spec,now,calm), {P}=frame(mesh,lorry.x,lorry.y,lorry.angle);
    const carried=parts.filter(p=>p.kind!=="hook").length;
    const lasts=2.2, step=(ERECT-lasts-.8)/Math.max(1,carried-1);
    let n=0, sections=0, held=null;
    for(const piece of parts) {
      const {kind}=piece;
      let cx=0, cy=0, cz=0, count=0;
      for(const f of piece.mesh) for(const [px,py,pz] of f.vertices) { cx+=px; cy+=py; cz+=pz; count++; }
      cx/=count; cy/=count; cz/=count;
      if(kind==="hook") {
        // Run down from the jib once that is on.
        const k=smooth(clamp((t-ERECT+1.2)/1.2,0,1));
        if(k<=0) continue;
        const top=spec.base+spec.tall+.3;
        for(const f of piece.mesh) mesh.push({...f,vertices:f.vertices.map(([px,py,pz])=>[px,py,top+(pz-top)*k])});
        continue;
      }
      const at=n++*step, raw=clamp((t-at)/lasts,0,1), k=smooth(raw);
      const from=P(...stowed(kind,kind==="mast"?sections++:0));
      const away=Math.hypot(cx-from[0],cy-from[1]);
      const x=from[0]+(cx-from[0])*k, y=from[1]+(cy-from[1])*k;
      const z=from[2]+(cz-from[2])*k+Math.sin(Math.PI*k)*(1.4+away*.12);
      // It rides lying along the bed, folded short, and turns upright on the way.
      const ride=kind==="jib"?.3:kind==="counter"?.55:kind==="base"?.7:1;
      const length=ride+(1-ride)*k;
      const yaw=(1-k)*(lorry.angle-(kind==="base"?spec.heading ?? 0:spec.aim));
      const lie=kind==="mast"?(1-k)*Math.PI/2:0;
      const la=Math.cos(lorry.angle), lb=Math.sin(lorry.angle), ya=Math.cos(yaw), yb=Math.sin(yaw);
      const lc=Math.cos(lie), ls=Math.sin(lie);
      for(const f of piece.mesh) mesh.push({...f,vertices:f.vertices.map(([px,py,pz])=>{
        let dx=(px-cx)*length, dy=(py-cy)*length, dz=(pz-cz)*(kind==="base"?length:1);
        [dx,dy]=[dx*ya-dy*yb,dx*yb+dy*ya];
        if(lie) {
          const along=dx*la+dy*lb, turned=along*lc+dz*ls;
          dz=dz*lc-along*ls; dx+=(turned-along)*la; dy+=(turned-along)*lb;
        }
        return [x+dx,y+dy,z+dz];
      })});
      if(raw>0 && raw<1) held={x,y,z};
      // A ring of glints as each piece locks home.
      const since=t-at-lasts;
      if(!calm && since>=0 && since<.35) for(let i=0;i<10;i++) {
        const q=i*Math.PI/5, r=.4+since*2.6, size=.14*(1-since/.35);
        box(mesh,cx+Math.cos(q)*r,cy+Math.sin(q)*r,cz,size,size,size,lamp,1.35);
      }
    }
    if(!loader) return;
    // The loader arm follows the piece as far as it can reach.
    const base=P(.72,0,1.79);
    let tip=held?[held.x,held.y,held.z+.9]:P(-.9,0,2.7);
    const dx=tip[0]-base[0], dy=tip[1]-base[1], far=Math.hypot(dx,dy);
    if(far>4.2) tip=[base[0]+dx*4.2/far,base[1]+dy*4.2/far,Math.max(tip[2],3.2)];
    const elbow=[(base[0]+tip[0])/2,(base[1]+tip[1])/2,Math.max(base[2],tip[2])+1];
    beam(mesh,base,elbow,.2,.2,red);
    beam(mesh,elbow,tip,.14,.14,red);
    if(held) beam(mesh,tip,[held.x,held.y,held.z],.04,.04,ink);
  }
  // A small crane's worth of pieces, for the load on the road.
  const CARGO={x:0,y:0,base:0,tall:5,reach:6,aim:0,heading:0,crawler:true,hook:{aim:0,run:4,z:2,laden:false}};

  // ----------------------------------------------------------- site models
  // A crane lorry with outriggers, for standing things up.
  function mobileCrane(mesh,x,y,tx,ty,tz,now,calm) {
    const a=Math.atan2(ty-y,tx-x), {at,bar,P}=frame(mesh,x,y,a);
    for(const u of [-.9,.9]) for(const n of [-.6,.6]) {
      const [wx,wy]=P(u,n,0);
      wheel(mesh,wx,wy,.32,a,.32,.25);
      at(u*1.25,n*1.9,0,.28,.28,.12,ink);
      bar([u*1.25,n*.9,.5],[u*1.25,n*1.9,.15],.14,.14,chrome);
    }
    at(0,0,.4,2.6,1.15,.32,yellow);
    at(.95,0,.72,.7,1.1,.62,yellow);
    at(1.31,0,.9,.03,.9,.34,glass);
    at(-.35,0,.72,1,.95,.34,deep);
    at(-.35,0,1.06,.2,.2,.14,calm || Math.floor(now*5)%2?amber:dim);
    const tipU=(tx-x)*Math.cos(a)+(ty-y)*Math.sin(a)-.2, top=tz+1.6;
    bar([-.7,0,1],[tipU*.55-.3,0,1+(top-1)*.55],.3,.3,yellow);
    bar([tipU*.55-.3,0,1+(top-1)*.55],[tipU,0,top],.2,.2,chrome);
    bar([0,0,.9],[tipU*.25,0,1+(top-1)*.3],.11,.11,chrome);
    bar([tipU,0,top],[tipU+.2,0,tz],.045,.045,ink);
    at(tipU+.2,0,tz-.1,.2,.2,.14,red);
  }
  // A scene object's own faces, moved: how small things, masts, trees and
  // ships come back as exactly what they were.
  function ghost(mesh,faces,move) {
    for(let i=0;i<faces.length;i++) {
      const vertices=move(faces[i].vertices,i);
      if(vertices) mesh.push({...faces[i],vertices});
    }
  }
  const span=(p,a,b)=>clamp((p-a)/(b-a),0,1);
  // A repeating swing of the hook: which one this is and how far through.
  const beat=(t,period,calm)=>calm?{n:0,k:.5}:{n:Math.floor(t/period),k:t/period-Math.floor(t/period)};
  const outlineOf=site=>{
    const {o,plan}=site, rect={x0:o.x,y0:o.y,x1:o.x+o.w,y1:o.y+o.d};
    return z=>(plan && Rebuild.outline(plan,z)) || rect;
  };
  const frontOf=site=>site.plan?Rebuild.front(site.plan,site.u):site.o.z ?? 0;
  const LOAD={block:loads.bricks,tower:loads.steel,stone:loads.block};

  // The ground works round a building: barrier, stacks, scaffold, the course
  // being laid and the welders.
  function yardModel(mesh,site,now,calm) {
    const {p,u,yard,style,o}=site, z0=o.z ?? 0;
    if(!yard) return;
    SiteArt.fence(mesh,yard.posts,Math.min(span(p,0,.1),1-span(p,.94,.995)));
    if(p>.05 && p<.95) for(const [i,s] of yard.stacks.entries()) {
      if(i===0) SiteArt.stack(mesh,s.x,s.y,style,1-u*.9,site.index%97);
      else if(i===1 && style!=="tower") SiteArt.mixer(mesh,s.x,s.y,now,calm || u>=1);
      else { SiteArt.trafficCone(mesh,s.x-.35,s.y-.2); SiteArt.trafficCone(mesh,s.x+.3,s.y+.25); SiteArt.stack(mesh,s.x,s.y-.05,"stone",(1-u)*.5,5); }
    }
    if(!site.plan || u<=0) return;
    const outline=outlineOf(site), front=frontOf(site);
    const top=Math.min(site.plan.H+.25,front-z0+.95)*(1-span(p,.9,.975));
    if(top>.3) SiteArt.scaffold(mesh,outline,z0,top,style==="stone"?mat([150,110,70]):steel,plank);
    const edge=outline(front);
    if(u<site.plan.walls && edge) SiteArt.course(mesh,edge,front,site.t,style,calm);
    if(p<.9 && edge && !calm && style!=="stone") SiteArt.sparks(mesh,edge,front,site.t,site.index%53);
  }

  // Where this site's crane stands: on open ground beside it, or failing that
  // on top of the work itself.
  function mastOf(site) {
    const {yard,o,plan}=site, z0=o.z ?? 0, front=frontOf(site);
    if(yard.crane) {
      const H=plan?.H ?? site.H;
      // It climbs with a tall building and clears the neighbours from the start.
      const tall=clamp(Math.max((site.sky ?? H)+2.6,front-z0+3.6),5,H+9);
      return {x:yard.crane.x,y:yard.crane.y,base:z0,tall,small:false};
    }
    const l=outlineOf(site)(front);
    return {x:l.x0+Math.min(.7,(l.x1-l.x0)/4),y:l.y0+Math.min(.7,(l.y1-l.y0)/4),base:front,tall:2.6,small:true};
  }
  function craneModel(mesh,site,now,calm,hands=0) {
    const {p,u,yard,style,o}=site, z0=o.z ?? 0;
    if(!yard) return;
    const mast=mastOf(site), outline=outlineOf(site), front=frontOf(site);
    const up=(site.delivered?1:span(p,.01,.14))*(1-span(p,.91,.98));
    if(up<=0) return;
    const ground=outline(z0+.2), stack=yard.stacks[0];
    const from=mast.small || !stack?{x:mast.x+.9,y:mast.y+.4,z:mast.base+.7}:{x:stack.x,y:stack.y,z:z0+.95};
    const reach=Math.max(...[[ground.x0,ground.y0],[ground.x1,ground.y0],[ground.x1,ground.y1],[ground.x0,ground.y1]]
      .map(([x,y])=>Math.hypot(x-mast.x,y-mast.y)),Math.hypot(from.x-mast.x,from.y-mast.y))+.5;
    const jib=Math.min(reach,JIB+2);
    const {n,k}=beat(site.t+hands*3.1,style==="stone"?7.5:6,calm);
    const laying=u<(site.plan?.walls ?? 1), edge=outline(front);
    let to;
    if(laying) {
      const [x,y]=SiteArt.round(edge,noise(n,site.index%101,7+hands)*2*(edge.x1-edge.x0+edge.y1-edge.y0));
      to={x,y,z:front+.45};
    } else to={x:edge.x0+(edge.x1-edge.x0)*(.2+noise(n,site.index%101,9)*.6),
      y:edge.y0+(edge.y1-edge.y0)*(.2+noise(n,site.index%101,11)*.6),z:z0+(site.plan?.H ?? site.H)+.45};
    const top=mast.base+mast.tall, busy=u>0 && p<.89;
    const hook=swing(mast,from,to,top-.55,busy?k:.55);
    if(!busy) hook.laden=false;
    const load=hook.laden?LOAD[style] ?? loads.bricks:null;
    if(mast.small) SiteArt.derrick(mesh,mast.x,mast.y,mast.base,hook,up,load);
    else if(style==="stone") SiteArt.treadwheel(mesh,mast.x,mast.y,mast.base,mast.tall,hook,up,load,calm?0:site.t*(k<.56?2.2:-1.4));
    else SiteArt.towerCrane(mesh,mast.x,mast.y,mast.base,mast.tall,jib,hook,up,now,calm,load);
  }

  // ------------------------------------------------------------- the stadium
  // Four cranes stand off the corners and serve the bays going up in their
  // quarter, then carry the roof panels out over them.
  const QUARTERS=[-2.36,-.79,.79,2.36];
  const ringSpot=(site,a,k)=>({x:site.x+Math.cos(a)*site.o.w/2*k,y:site.y+Math.sin(a)*site.o.d/2*k});
  function ringCrane(site,k) {
    const a=QUARTERS[k];
    return ringSpot(site,a,1.13);
  }
  // Which bays in quarter `k` are going up at `u`.
  function rising(site,k) {
    const out=[];
    for(let s=0;s<Rebuild.SECTORS;s++) {
      const a=(s+.5)/Rebuild.SECTORS*Math.PI*2-Math.PI;
      if(Math.abs(wrap(a-QUARTERS[k]))>Math.PI/4+.01) continue;
      const start=Rebuild.ringStart(s);
      if(site.u>start && site.u<start+.2) out.push({s,a,k:(site.u-start)/.2});
    }
    return out;
  }
  // The radius (1 is the outer wall) the shells have been laid back to.
  const roofFront=u=>1.01-span(u,.62,.99)*.42;
  function ringCraneModel(mesh,site,k,now,calm) {
    const z0=site.o.z ?? 0, at=ringCrane(site,k), {p,u}=site;
    const up=span(p,.005,.07)*(1-span(p,.93,.99));
    if(up<=0) return;
    const tall=12+k%2, bays=rising(site,k);
    const home=ringSpot(site,QUARTERS[k]+.2,1.04), from={x:home.x,y:home.y,z:z0+1};
    const {n,k:way}=beat(site.t+k*2.3,6.4,calm);
    let to=null, load=loads.slab;
    if(bays.length) {
      const bay=bays[n%bays.length];
      to={...ringSpot(site,bay.a,.8),z:z0+.6+bay.k*3.4};
    } else if(u>.6 && u<.995) {
      const a=QUARTERS[k]+(noise(n,k,13)-.5)*1.3, spot=ringSpot(site,a,roofFront(u));
      to={x:spot.x,y:spot.y,z:z0+6.2};
      load=loads.panel;
    }
    const idle={...ringSpot(site,QUARTERS[k],.9),z:z0+7};
    const hook=swing(at,from,to ?? idle,z0+tall-.6,to && p<.92?way:.55);
    if(!to) hook.laden=false;
    SiteArt.towerCrane(mesh,at.x,at.y,z0,tall,JIB+3,hook,up,now,calm,hook.laden?load:null);
  }
  // Scaffold towers and welders at whichever bays are rising.
  function ringBays(mesh,site,k,now,calm) {
    const z0=site.o.z ?? 0;
    for(const bay of rising(site,k)) {
      const half=Math.PI/Rebuild.SECTORS, high=Math.min(3.9,bay.k*4.4);
      for(const d of [-half,0,half]) for(const r of [1.06,.93]) {
        const q=ringSpot(site,bay.a+d,r);
        beam(mesh,[q.x,q.y,z0],[q.x,q.y,z0+high+.6],.09,.09,steel);
      }
      for(let z=1.25;z<=high+.3;z+=1.25) for(const r of [1.06,.93]) {
        const a=ringSpot(site,bay.a-half,r), b=ringSpot(site,bay.a+half,r);
        beam(mesh,[a.x,a.y,z0+z],[b.x,b.y,z0+z],.3,.07,plank);
      }
      // Seat rows being set, front to back.
      for(let i=0;i<5;i++) {
        const q=ringSpot(site,bay.a-half+((site.t*1.4+i*.2)%1)*2*half,.62+i*.07);
        box(mesh,q.x,q.y,z0+.2+Math.min(high,i*.75),.34,.34,.22,i%2?white:concrete);
      }
      if(!calm) SiteArt.sparks(mesh,(()=>{ const q=ringSpot(site,bay.a,1.0); return {x0:q.x-.8,y0:q.y-.8,x1:q.x+.8,y1:q.y+.8}; })(),z0+high+.4,site.t+bay.s*.37,bay.s+3);
    }
  }
  // The steel lattice of a shell going on just ahead of its panels, and the
  // panels flying down to meet it.
  function shellModel(mesh,site,side,now,calm) {
    const {u}=site;
    if(u<=.575 || u>=1) return;
    const centre=side*Math.PI, front=roofFront(u), at=(a,r,dz=0)=>{
      const q=Poljud.shellPoint(centre,a,r);
      return q && [site.x+q[0],site.y+q[1],(site.o.z ?? 0)+q[2]+dz];
    };
    const SPANS=16, half=Poljud.half, reveal=span(u,.575,.62);
    const lines=[front,front-.055,front-.11].filter(r=>r>.585);
    for(const [j,r] of lines.entries()) for(let i=0;i<Math.round(SPANS*reveal);i++) {
      const a=centre-half+2*half*i/SPANS, b=centre-half+2*half*(i+1)/SPANS, p=at(a,r,.1), q=at(b,r,.1);
      if(p && q) beam(mesh,p,q,.13,.13,j?steel:white);
      const next=at(a,r-.055,.1);
      if(p && next && r-.055>.585) { beam(mesh,p,next,.1,.1,steel); if(q) beam(mesh,q,next,.07,.07,dark); }
    }
    if(calm) return;
    for(let i=0;i<5;i++) {
      const beatAt=site.t*.8+i*.2+side*.1, n=Math.floor(beatAt), k=beatAt-n;
      const a=centre+(noise(n,i,21+side)-.5)*1.7*half, q=at(a,front,.15);
      if(!q) continue;
      const fall=(1-k*k)*3.4;
      box(mesh,q[0]-(q[0]-site.x)*(1-k)*.12,q[1],q[2]+fall,1.5,1.1,.09,white,1.1,a);
      if(k>.82) for(let s=0;s<6;s++) box(mesh,q[0]+Math.cos(s*1.05)*(k-.82)*7,q[1]+Math.sin(s*1.05)*(k-.82)*7,q[2]+.2,.12,.12,.1,mat([255,226,130]),1.3);
    }
  }

  // A clean-up crane: down on its patch at the moment that patch comes away,
  // up, round to its own truck, let go, and back for the next.
  // The crawler crane's jib, and where its mast is at this moment: it rolls
  // from one stand to the next while it swings its load back.
  const JIB=9;
  function craneAt(job) {
    const {grabs,clock:t}=job;
    let i=grabs.findIndex(g=>g.t>t);
    if(i<0) return grabs.at(-1).mast;
    const to=grabs[i].mast, from=i?grabs[i-1].mast:to;
    if(from===to) return to;
    // It rolls on only once the last grab has been let go over its truck or skip.
    const start=grabs[i-1].t, k=smooth(clamp(((t-start)/(grabs[i].t-start || 1)-.55)/.4,0,1));
    return {x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k,
      moving:k>0 && k<1,heading:Math.atan2(to.y-from.y,to.x-from.x)};
  }
  function clearingModel(actor,now,calm) {
    const mesh=[], {crew}=actor, {job}=crew;
    if(!job?.grabs?.length) return mesh;
    const {grabs}=job, mast=craneAt(job), truck=crew.truck;
    // While it is being put together it stands as it will a moment after.
    const t=job.erecting?(job.from ?? job.clock)+ERECT:job.clock;
    // Each grab is let go where it was planned to go: the truck's bed, or a
    // skip beside the crane. An old plan without that goes to the bed.
    const fallback=()=>{
      let bed=truck.state==="working"?bedOf(truck):null;
      if(!bed || dist(bed,mast)>JIB-.5) {
        const a=Math.atan2(truck.y-mast.y,truck.x-mast.x);
        bed={x:mast.x+Math.cos(a)*3,y:mast.y+Math.sin(a)*3};
      }
      return {x:bed.x,y:bed.y,z:1.9};
    };
    // A bed drop follows the truck as it actually stands, if the jib reaches it.
    const live=truck.state==="working"?bedOf(truck):null;
    const overOf=g=>!g?.drop?fallback():g.drop.skip?{x:g.drop.x,y:g.drop.y,z:1.5}
      :live && dist(live,mast)<=JIB-.5?{x:live.x,y:live.y,z:1.9}:{x:g.drop.x,y:g.drop.y,z:1.9};
    let i=grabs.findIndex(g=>g.t>t);
    if(i<0) i=grabs.length;
    const last=grabs[i-1], next=grabs[i], start=last?last.t:0, stop=next?next.t:start+4;
    const k=clamp((t-start)/(stop-start || 1),0,1);
    const patch=g=>({x:g.x,y:g.y,z:.75});
    let hook, laden=false;
    if(!last) hook=swing(mast,overOf(next),patch(next),8.5,calm?.5:.27+.45*smooth(k));
    else if(k<.55) {
      // From the patch up and over to the truck or the skip.
      hook=swing(mast,patch(last),overOf(last),8.5,.12+.6*(k/.55));
      laden=true;
    } else if(next) hook=swing(mast,overOf(last),patch(next),8.5,.14+.58*((k-.55)/.45));
    else hook=swing(mast,overOf(last),overOf(last),8.5,.5);
    const done=t-grabs[grabs.length-1].t;
    const up=Math.min(job.built?1:clamp(t/5,0,1),1-clamp((done-1)/2.5,0,1));
    if(up<=0) return mesh;
    // Tracks under it, pointing the way it last went.
    const heading=mast.heading ?? Math.atan2(truck.y-mast.y,truck.x-mast.x), {at}=frame(mesh,mast.x,mast.y,heading);
    if(job.erecting && crew.lorry) {
      lorryModel(mesh,crew.lorry,now,calm);
      erectModel(mesh,{x:mast.x,y:mast.y,base:.3,tall:8.2,reach:JIB,aim:hook.aim,heading,crawler:true,hook},crew.lorry,job.clock-(job.from ?? job.clock),now,calm);
      return mesh;
    }
    for(const side of [-.62,.62]) {
      at(0,side,0,2,.36,.34,tyre);
      for(let n=0;n<7;n++) at(((n*.3+(mast.moving?now*1.4:0))%2.1)-1,side,.34,.1,.4,.04,steel);
    }
    SiteArt.towerCrane(mesh,mast.x,mast.y,.3,8.2,JIB,hook,up,now,calm,laden?loads.rubble:loads.jaws,false);
    // Grit sifting from a full grab.
    if(laden && !calm) for(let n=0;n<7;n++) {
      const d=(now*1.8+n/7)%1, x=mast.x+Math.cos(hook.aim)*hook.run, y=mast.y+Math.sin(hook.aim)*hook.run;
      box(mesh,x+(noise(n,1,61)-.5)*.6,y+(noise(n,2,61)-.5)*.6,Math.max(.05,hook.z-.2-d*d*2.4),.1,.1,.1,rubble[n%3]);
    }
    return mesh;
  }

  function siteModel(actor,now,calm) {
    const {site}=actor, o=site.o, mesh=[], {p,H}=site, faces=site.faces ?? [];
    let {style}=site;
    if(actor.role==="yard") { yardModel(mesh,site,now,calm); return mesh; }
    if(actor.role==="crane") { craneModel(mesh,site,now,calm); return mesh; }
    if(actor.role==="ringCrane") { ringCraneModel(mesh,site,actor.part,now,calm); return mesh; }
    if(actor.role==="ringBays") { ringBays(mesh,site,actor.part,now,calm); return mesh; }
    if(actor.role==="shell") { shellModel(mesh,site,actor.part,now,calm); return mesh; }
    // Only something narrow can be stood up like a pole. An awning or a wide
    // crown would swing its whole spread through the air: it is put together.
    if(style==="mast" && faces.length) {
      site.broad ??= faces.some(f=>f.vertices.some(([x,y])=>Math.abs(x-site.x)>1.4 || Math.abs(y-site.y)>1.4));
      if(site.broad) style="small";
    }
    const z0=o.z ?? 0;
    if(style==="small") {
      // Each piece flies in from above and clicks into place.
      ghost(mesh,faces,(vs,i)=>{
        // A crane's footing is poured where it was; it does not fly in.
        if(site.broad && vs.every(q=>q[2]-z0<=.75)) return vs;
        const late=noise(i,site.index,1)*.45;
        if(p<late) return null;
        const k=smooth(clamp((p-late)/.55,0,1));
        const lift=(1-k)*(2+noise(i,site.index,2)*2), dx=(1-k)*(noise(i,site.index,3)-.5)*2;
        return vs.map(([x,y,z])=>[x+dx,y,z+lift]);
      });
      if(!calm) for(let i=0;i<6;i++) {
        const a=now*3+i*1.047;
        box(mesh,site.x+Math.cos(a)*(site.r+.3),site.y+Math.sin(a)*(site.r+.3),z0+p*H+i*.05,.09,.09,.09,i%2?lamp:white);
      }
    } else if(style==="plant") {
      const k=.12+.88*smooth(clamp((p-.2)/.8,0,1));
      box(mesh,site.x,site.y,z0,1.1,1.1,.1*(1-p)+.02,soil);
      beam(mesh,[site.x+.7,site.y,z0],[site.x+.95,site.y,z0+1.1],.07,.07,timber);
      box(mesh,site.x+.7,site.y,z0,.28,.18,.06,steel);
      // A watering can's worth on the new roots.
      if(p>.15 && p<.8 && !calm) for(let i=0;i<9;i++) {
        const d=(now*1.6+i/9)%1;
        box(mesh,site.x+.75-d*.7+(noise(i,1,5)-.5)*.2,site.y+(noise(i,2,5)-.5)*.5*d,z0+1.15-d*d,.07,.07,.1,water);
      }
      ghost(mesh,faces,vs=>vs.map(([x,y,z])=>[site.x+(x-site.x)*k,site.y+(y-site.y)*k,z0+(z-z0)*k]));
    } else if(style==="mast") {
      // It lies where it fell and is stood up about its foot.
      const k=smooth(clamp((p-.2)/.7,0,1)), tilt=(1-k)*1.5, c=Math.cos(tilt), s=Math.sin(tilt);
      // Its footing stays where it was poured; only what stands on it is tipped.
      ghost(mesh,faces,vs=>vs.every(q=>q[2]-z0<=.75)?vs:vs.map(([x,y,z])=>{
        const u=x-site.x, h=z-z0;
        return [site.x+u*c+h*s,y,z0+Math.max(.03,-u*s+h*c)];
      }));
      const mid=H*.72;
      mobileCrane(mesh,site.x+1.2,site.y+Math.max(3.4,o.d/2+2.4),site.x+mid*s,site.y,z0+Math.max(.6,mid*c),now,calm);
    } else if(style==="sink") {
      const k=smooth(clamp((p-.15)/.75,0,1)), depth=(1-k)*(H+.6), roll=(1-k)*.35;
      ghost(mesh,faces,vs=>{
        const moved=vs.map(([x,y,z])=>[x,y+(z-z0)*Math.sin(roll),z-depth]);
        return moved.every(v=>v[2]<0)?null:moved.map(([x,y,z])=>[x,y,Math.max(0,z)]);
      });
      // Foam round the waterline, and the barge alongside with its crane.
      if(p<.95 && !calm) for(let i=0;i<26;i++) {
        const a=i*.2417*6+now*3.6, r=.9+noise(i,Math.floor(now*6),3)*.25;
        box(mesh,site.x+Math.cos(a)*o.w/2*r,site.y+Math.sin(a)*o.d/2*r,.02,.22,.22,.09,i%3?water:white);
      }
      const by=site.y+o.d/2+2.2, mast={x:site.x-1.2,y:by};
      box(mesh,site.x,by,0,4.2,2.2,.45,rust); box(mesh,site.x,by,.45,4,2,.12,dark);
      box(mesh,site.x+1.5,by,.57,.8,1,.8,white);
      const tall=Math.max(5,(site.sky ?? H)+2);
      const hook={aim:Math.atan2(site.y-mast.y,site.x-mast.x),run:Math.hypot(site.x-mast.x,site.y-mast.y),z:Math.max(.5,H-depth+.3)};
      SiteArt.towerCrane(mesh,mast.x,mast.y,.57,tall,hook.run+1.2,hook,Math.min(1,p*8),now,calm,loads.steel);
    } else if(style==="repair") {
      // A painter's cradle works its way along the front, up and down.
      const along=calm?.5:(site.t*.07)%1, high=calm?.5:(1-Math.cos(site.t*1.1))/2;
      const x=o.x+.4+along*Math.max(0,o.w-.8), y=o.y+o.d+.24, z=z0+.4+high*Math.max(.2,H-1.2);
      for(const s of [-.42,.42]) {
        beam(mesh,[x+s,y,z+.1],[x+s,y,z0+H+.35],.035,.035,dark);
        beam(mesh,[x+s,y,z0+H+.35],[x+s,y-.6,z0+H+.35],.1,.1,yellow);
      }
      box(mesh,x,y+.04,z,1.15,.46,.08,plank);
      box(mesh,x,y+.27,z+.08,1.15,.04,.3,yellow);
      box(mesh,x+.3,y,z+.08,.24,.24,.26,white); box(mesh,x-.3,y,z+.08,.2,.2,.18,orange);
      if(!calm) for(let i=0;i<12;i++) {
        const d=(now*2.2+i/12)%1;
        box(mesh,x+(noise(i,3,9)-.5)*1.2*d,y-.1-d*.25,z+.35+(noise(i,4,9)-.5)*1.1*d,.09,.09,.09,i%3?white:mat([255,226,130]),1.3);
      }
      for(const [i,s] of [[0,-.45],[1,.45]]) {
        SiteArt.trafficCone(mesh,o.x+o.w/2+s*o.w,o.y+o.d+.8);
        if(i===0) SiteArt.stack(mesh,o.x+o.w/2,o.y+o.d+.9,"block",1-p,7);
      }
    }
    return mesh;
  }
  function mastModel(actor,now,calm) {
    const mesh=[], site=actor.mast, {lorry}=actor.crew;
    if(site.erect===undefined || !lorry) return mesh;
    const mast=mastOf(site), o=site.o;
    const aim=Math.atan2(o.y+o.d/2-mast.y,o.x+o.w/2-mast.x), reach=Math.min(Math.hypot(o.w,o.d)+2,JIB+2);
    lorryModel(mesh,lorry,now,calm);
    erectModel(mesh,{x:mast.x,y:mast.y,base:mast.base,tall:mast.tall,reach,aim,crawler:false,
      hook:{aim,run:reach*.6,z:mast.base+mast.tall*.55,laden:false}},lorry,site.erect,now,calm);
    return mesh;
  }
  function flourishModel(f,calm) {
    const mesh=[];
    if(calm) return mesh;
    if(f.finale==="fireworks") SiteArt.fireworks(mesh,f.x,f.y,f.z0,f.w,f.d,f.age);
    else SiteArt.sparkle(mesh,f.x,f.y,f.z0,f.H,f.r,f.age,f.life);
    return mesh;
  }
  // An open steel skip with sloped ends, filling as loads go in.
  function skipModel(s) {
    const mesh=[], a=s.angle ?? 0, c=Math.cos(a), n=Math.sin(a);
    const at=(u,v)=>[s.x+c*u-n*v,s.y+n*u+c*v];
    box(mesh,...at(0,0),0,1.62,1,.14,dark,1,a);
    for(const v of [-.46,.46]) box(mesh,...at(0,v),.14,1.62,.08,.5,orange,1,a);
    for(const u of [-.77,.77]) box(mesh,...at(u,0),.14,.08,1,.42,deep,1,a);
    // Lifting lugs and a rim.
    for(const u of [-.55,.55]) for(const v of [-.52,.52]) box(mesh,...at(u,v),.42,.1,.06,.12,steel,1,a);
    const fill=clamp(s.load/Math.max(1,s.cap ?? 6),0,1);
    if(fill>0) {
      box(mesh,...at(0,0),.14,1.44,.82,.06+.34*fill,rubble[0],1,a);
      for(let k=0;k<6;k++) box(mesh,...at((noise(k,1,71)-.5)*1.1,(noise(k,2,71)-.5)*.6),.2+.34*fill,.2,.18,.12,rubble[k%3],1,a+k);
    }
    return mesh;
  }
  // What has been tipped so far, heaped on top of the mound.
  function heapModel() {
    const mesh=[], n=Math.min(40,tip.loads);
    if(n) mound(mesh,heap.x,heap.y,Math.min(8,2.5+n*.2),Math.min(6,2+n*.15),2.4+Math.min(2.4,n*.12),
      Math.min(7,3+(n>>3)),2);
    return mesh;
  }
  const heapActor={build:true,x:heap.x,y:heap.y,extent:{r:6,h:6}};
  // One drawable per part of a site, kept so that its picture can be reused.
  function part(out,site,key,role,x,y,r,h,number=0) {
    const a=(site.parts ??= {})[key] ??= {build:true,site,role,part:number,x,y,extent:{r:0,h:0}};
    a.x=x; a.y=y; r=Math.ceil(r); h=Math.ceil(h);
    if(a.extent.r!==r || a.extent.h!==h) { a.extent={r,h}; a.grid=null; }
    out.push(a);
  }
  function ringActors(out,site) {
    const tall=(site.o.z ?? 0)+19;
    for(let k=0;k<4;k++) {
      const at=ringCrane(site,k), spot=ringSpot(site,QUARTERS[k],.95);
      // Bays behind the crane, the crane after them: it is off the corner.
      part(out,site,"bays"+k,"ringBays",spot.x,spot.y,14,9,k);
      part(out,site,"crane"+k,"ringCrane",at.x,at.y,JIB+7,tall,k);
    }
    if(site.u>.575) for(const side of [0,1]) part(out,site,"shell"+side,"shell",site.x+(side?-1:1)*site.o.w*.3,site.y,20,13,side);
  }
  function erectActor(out,crew,x,y,far,high) {
    const a=crew.crane ??= {build:true,clearing:true,crew,x:0,y:0,extent:{r:0,h:0}};
    const v=crew.lorry?.busy?crew.lorry:null, r=Math.ceil(far+(v?Math.hypot(v.x-x,v.y-y)/2+3:0));
    a.x=v?(x+v.x)/2:x; a.y=v?(y+v.y)/2:y; a.live=Boolean(v);
    if(a.extent.r!==r || a.extent.h!==high) { a.extent={r,h:high}; a.grid=null; }
    out.push(a);
    return a;
  }
  function siteActors(out,site) {
    if(BUILT.includes(site.style)) {
      if(site.style==="ring") { ringActors(out,site); return; }
      if(!site.yard) return;
      const reach=site.r+3.5, mast=mastOf(site);
      part(out,site,"yard","yard",site.x,site.y,reach+1.5,site.H+4);
      const far=Math.hypot(site.o.w,site.o.d)+3;
      if(site.erect===undefined && !site.awaiting) part(out,site,"crane","crane",mast.x,mast.y,far,mast.base+mast.tall+2.5);
    } else {
      const reach=site.style==="mast"?site.H+6:site.r+4;
      part(out,site,"whole","whole",site.x,site.y,reach,Math.max(10,(site.sky ?? site.H)+9));
    }
  }
  // Two crane barges off the near side of a ship being raised. game.js names
  // the spots while the lift is on.
  const barges=[];
  function salvage(spots) {
    if(!spots) barges.length=0;
    else if(!barges.length) for(const [k,{x,y}] of spots.entries()) barges.push({build:true,barge:k,x,y,extent:{r:11,h:18}});
  }
  function bargeModel(actor,now,calm) {
    const mesh=[], {x,y,barge:k}=actor;
    box(mesh,x,y,0,7,3.6,.6,rust); box(mesh,x,y,.6,6.6,3.2,.18,deep);
    box(mesh,x+2.2,y,.78,1.4,1.8,1.1,white); box(mesh,x+2.2,y+.92,1.25,1,.06,.45,glass);
    const swinging=calm?0:Math.sin(now*.16+k*9)*.4;
    SiteArt.towerCrane(mesh,x-1.4,y,.78,11,8.6,{aim:-Math.PI/2+swinging,run:7,z:2.5},1,now,calm,loads.steel);
    return mesh;
  }
  const rigs=new Map();
  function clusters() {
    const all=vehicles.filter(v=>!v.busy);
    const group=all.map((v,i)=>i), find=i=>group[i]===i?i:group[i]=find(group[i]);
    for(let i=0;i<all.length;i++) for(let j=i+1;j<all.length;j++) {
      const a=all[i], b=all[j];
      if(a.state!=="parked" && b.state!=="parked" && dist(a,b)<(a.crew===b.crew?6.5:4.8)) group[find(j)]=find(i);
    }
    const sets=new Map();
    for(const [i,v] of all.entries()) {
      const k=find(i);
      if(!sets.has(k)) sets.set(k,[]);
      sets.get(k).push(v);
    }
    return [...sets.values()].map(list=>{
      if(list.length===1) return list[0];
      const key=list.map(v=>v.id).join();
      let rig=rigs.get(key);
      if(!rig) rigs.set(key,rig={build:true,works:true,rig:list,x:0,y:0,extent:{r:0,h:5.2}});
      rig.x=list.reduce((n,v)=>n+v.x,0)/list.length; rig.y=list.reduce((n,v)=>n+v.y,0)/list.length;
      // Grown in whole steps, so that its canvas is not made again every frame.
      const r=Math.ceil((Math.max(...list.map(v=>dist(v,rig)))+4.5)/2)*2;
      if(rig.extent.r!==r) { rig.extent={r,h:5.2}; rig.grid=null; }
      return rig;
    });
  }
  // Everything that is drawn each frame.
  function actors() {
    const out=[];
    // Vehicles standing close are drawn as one, so that an arm and what falls
    // from it pass in front of and behind a truck correctly.
    // A lorry that is lifting is drawn with its load, not on its own.
    for(const rig of clusters()) out.push(rig);
    for(const crew of crews) {
      const {job}=crew;
      // Skips stand until the fence goes up.
      for(const s of job?.skips ?? []) out.push(s.actor ??= {build:true,skipBin:s,x:s.x,y:s.y,extent:{r:2,h:2}});
      // The crane folds away before it goes, even if the crew is already leaving.
      if(job?.grabs && (job.phase==="load" || job.phase==="pack" || job.phase==="leave" || job.erecting) && !(job.erecting && crew.lorry?.way)) {
        const at=craneAt(job);
        erectActor(out,crew,at.x,at.y,JIB+3,18).mast=null;
      } else if(job?.phase==="build" && job.sites[0].erect!==undefined && crew.lorry) {
        const site=job.sites[0], mast=mastOf(site);
        erectActor(out,crew,mast.x,mast.y,JIB+4,Math.ceil(mast.base+mast.tall+5)).mast=site;
      }
      if(job?.phase==="build") for(const site of job.sites) if(sites.has(site.index)) siteActors(out,site);
    }
    for(const site of lifts) siteActors(out,site);
    out.push(...barges,...flourishes);
    if(tip.loads) out.push(heapActor);
    return out;
  }
  function model(actor,now,calm=false) {
    if(actor.site) return siteModel(actor,now,calm);
    if(actor.clearing) return actor.mast?mastModel(actor,now,calm):clearingModel(actor,now,calm);
    if(actor.finale) return flourishModel(actor,calm);
    if(actor.barge!==undefined) return bargeModel(actor,now,calm);
    if(actor===heapActor) return heapModel();
    if(actor.skipBin) return skipModel(actor.skipBin);
    const mesh=[];
    if(actor.rig) {
      for(const v of actor.rig) vehicleModel(mesh,v,now,calm);
      bitsModel(mesh,actor,actor.extent.r+1);
    } else {
      vehicleModel(mesh,actor,now,calm);
      bitsModel(mesh,actor,3.8);
    }
    return mesh;
  }
  // What each job is doing, for the signs over it, and horns.
  function labels() {
    const out=[];
    const percent=list=>Math.round(list.reduce((n,s)=>n+s.p,0)/list.length*100);
    for(const {job,excavator:ex} of crews) {
      if(ex.honk>0) out.push({x:ex.x,y:ex.y,z:3.2,text:"BEEP BEEP! Stand clear"});
      if(!job || job.helper) continue;
      const s=job.sites[0];
      if(job.phase==="load") out.push({x:s.x,y:s.y,z:4.2,text:"Clearing the rubble"});
      else if(job.phase==="fence" && job.blocked) out.push({x:s.x,y:s.y,z:4.2,text:s.style==="ring"?"Leave the stadium so it can be rebuilt":"Stand clear to rebuild"});
      else if(job.phase==="build") {
        const left=job.sites.filter(q=>sites.has(q.index));
        if(left.length) out.push({x:s.x,y:s.y,z:s.H+1.2,text:"Rebuilding "+percent(left)+"%"});
      }
    }
    for(const site of lifts) if(site.style!=="small" && site.style!=="plant")
      out.push({x:site.x,y:site.y,z:site.H+1.2,
        text:(site.style==="sink"?"Raising ":site.style==="repair"?"Repairing ":site.style==="mast"?"Lifting ":"Rebuilding ")+Math.round(site.p*100)+"%"});
    return out;
  }

  return {JIB,salvage,toss,stamp,draw,reset,save,resume,add,step,abort,actors,model,labels,sites,vehicles,crews,lifts,flourishes,bits,tip,lot,dump,depots,trogirLot,stampTrogir,TIMES,lengthOf};
})();
Construction.reset();
