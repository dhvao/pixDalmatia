"use strict";

const Cementara=(()=>{
  const works={x:112,y:-133,w:10,d:7};
  const cx=works.x+works.w/2, cy=works.y+works.d/2;
  const bench={x:123.5,y:-128.5}, controls={x:bench.x-1,y:bench.y};
  const parts=[
    {id:"gear",name:"Kiln gear",x:110.5,y:-131.5,cementPart:true},
    {id:"belt",name:"Drive belt",x:118.5,y:-133.5,cementPart:true},
    {id:"coupling",name:"Motor coupling",x:116.5,y:-125.5,cementPart:true}
  ];
  const machine={x:cx,y:cy,z:3.5,cementMachine:true};
  const stack={x:cx+3.8,y:cy-2.4,z:13.55};
  const vent={x:cx+2.45,y:cy+2.10,z:4.23};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const reach=1.35;
  const inYard=({x,y})=>x>=108 && x<127 && y>=works.y-3 && y<works.y+10;

  function create() {
    const collected=new Set();
    let installed=0, startedAt=null;
    function reset() {
      collected.clear();
      installed=0;
      startedAt=null;
    }
    const looseParts=()=>parts.filter(part=>!collected.has(part.id));
    function task(player) {
      if (!inYard(player) || startedAt!==null) return null;
      const loose=looseParts().sort((a,b)=>distance(player,a)-distance(player,b));
      const part=loose[0];
      if (part) return {target:part,part,ready:distance(player,part)<=reach};
      return {target:bench,part:parts[installed],ready:distance(player,bench)<=reach};
    }
    function use(player,inventory,now) {
      const job=task(player);
      if (!job?.ready) return false;
      if (job.target!==bench) {
        collected.add(job.part.id);
        return "collected";
      }
      installed++;
      if (installed<parts.length) return "installed";
      startedAt=now;
      inventory.iron++;
      return "online";
    }
    function restore(saved,now) {
      if(!saved || !Array.isArray(saved.parts)) return;
      for(const part of parts) if(saved.parts.includes(part.id)) collected.add(part.id);
      installed=collected.size===parts.length && Number.isInteger(saved.installed)?
        Math.max(0,Math.min(parts.length,saved.installed)):0;
      startedAt=installed===parts.length?now:null;
    }
    const save=()=>({parts:[...collected],installed});
    return {reset,task,use,looseParts,save,restore,get collected(){return collected.size;},
      get installed(){return installed;},get startedAt(){return startedAt;}};
  }

  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const iron=mat([61,72,75]), zinc=mat([142,158,160]), stone=mat([173,164,141],"ashlar");
  const brass=mat([205,164,85]), rubber=mat([53,55,51]), blue=mat([65,121,132]);
  const amber=mat([255,166,63]), hot=mat([255,213,111]), green=mat([138,228,121]);

  function partModel(part) {
    const mesh=[], {x,y}=part;
    if (part.id==="gear") {
      lathe(mesh,x,y,.12,[[0,.36],[.12,.36],[.15,.29]],12,zinc);
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5;
        box(mesh,x+Math.cos(a)*.345,y+Math.sin(a)*.345,.125,.16,.11,.11,zinc,1,a);
      }
      lathe(mesh,x,y,.267,[[0,.12],[.016,.10]],8,iron);
    } else if (part.id==="belt") {
      for(let i=0;i<16;i++) {
        const a=i*Math.PI/8;
        box(mesh,x+.30*Math.cos(a),y+.22*Math.sin(a),.15,.105,.152,.10,rubber,1,a);
      }
      box(mesh,x+.27,y,.24,.095,.075,.029,brass);
    } else {
      box(mesh,x,y,.11,.68,.37,.29,blue);
      for(const u of [-.24,.24]) box(mesh,x+u,y,.14,.13,.46,.34,zinc);
      box(mesh,x,y,.42,.31,.21,.064,iron);
    }
    return mesh;
  }

  // The centre of the works where it stands now: split.js moves `works` north
  // with the rest of the far shore when Kaštela Bay is widened, so anything
  // drawn from the centre must read it live, not from the load-time cx, cy
  // (which left the conveyor standing in the sea off Vranjic).
  const centre=()=>[works.x+works.w/2,works.y+works.d/2];
  // The conveyor connects the shell to the head of the loading jetty.
  const beltPoint=f=>{ const [cx,cy]=centre(); return [cx-1.05-f*1.65,cy+2.95+f*3.74,4.02-2.55*f]; };
  function fixtures(mesh) {
    const offset=(f,u,h)=>{
      const [x,y,z]=beltPoint(f);
      return [x+u,y+.44*u,z+h];
    };
    surface(mesh,[offset(1,-.33,0),offset(0,-.33,0),offset(0,.33,0),offset(1,.33,0)],iron);
    for (const side of [-.38,.38]) {
      const rail=[offset(0,side,-.12),offset(1,side,-.12),offset(1,side,.15),offset(0,side,.15)];
      surface(mesh,rail,zinc);
      surface(mesh,[...rail].reverse(),zinc);
    }
    for(const f of [.30,.57,.84,1]) {
      const [x,y,z]=beltPoint(f);
      for(const u of [-.32,.32]) box(mesh,x+u,y,.05,.097,.098,z-.1,zinc);
    }
    lathe(mesh,vent.x,vent.y,vent.z-.62,[[0,.18],[.62,.18]],10,iron);
  }

  function benchModel(mesh,x,y) {
    box(mesh,x,y,.05,.63,.70,.29,stone);
    box(mesh,x,y,.34,.50,.49,.63,iron);
    box(mesh,x,y,.97,.66,.60,.17,zinc);
    for(let i=0;i<parts.length;i++) box(mesh,x+.336,y+(i-1)*.17,.98,.025,.112,.076,brass);
    box(mesh,x-.11,y,1.14,.13,.13,.14,rubber);
  }

  function machineModel(installed,elapsed) {
    const mesh=[], [cx,cy]=centre();
    for(let i=0;i<installed;i++)
      box(mesh,controls.x+.355,controls.y+(i-1)*.17,.98,.025,.108,.076,green);
    if (elapsed===null) return mesh;
    const turn=elapsed*3.4;
    const point=(a,r)=>[cx+4.62,cy+.9+Math.cos(a)*r,1.0+Math.sin(a)*r];
    for(let i=0;i<12;i++) {
      const a=turn+i*Math.PI/6, b=a+Math.PI/6;
      surface(mesh,[point(a,.40),point(a,.55),point(b,.55),point(b,.40)],i%3?zinc:brass);
      surface(mesh,[point(a,.11),point(a,.40),point(a+.18,.40),point(a+.36,.11)],i%3?iron:amber);
    }
    box(mesh,cx+4.64,cy+.9,.87,.10,.26,.26,brass);
    for(let i=0;i<7;i++) {
      const f=(elapsed*.43+i/7)%1, [x,y,z]=beltPoint(f);
      box(mesh,x,y,z+.027,.51,.16,.054,zinc,1,.42);
      if(i%2===0) box(mesh,x,y,z+.07,.23,.20,.13,stone,1,.42);
    }
    for(let i=0;i<4;i++) {
      const pulse=Math.floor(elapsed*4)%4===i;
      box(mesh,cx+1.61,cy-1.5,.99+i*1.98,.055,.16,.13,pulse?hot:amber);
    }
    return mesh;
  }

  function plumes(elapsed) {
    const clouds=[];
    for(const [outlet,count,interval,life,scale,offset] of [[stack,13,.47,6.0,1,0],[vent,6,.38,2.2,.43,300]]) {
      const latest=Math.floor(elapsed/interval);
      for(let i=count-1;i>=0;i--) {
        const emission=latest-i, age=elapsed-emission*interval;
        if(emission<0 || age>=life) continue;
        const seed=offset+emission, t=age/life, sway=noise(seed,18)-.5;
        clouds.push({x:outlet.x+scale*(age*.56+age*sway*.37),
          y:outlet.y+scale*(age*.18+Math.sin(age*1.5+seed)*.14*age),
          z:outlet.z+scale*(age*1.04-age*age*.065),
          radius:scale*(.24+2.1*t)*(1+.25*sway),t,seed});
      }
    }
    return clouds;
  }
  return {works,bench,controls,inYard,parts,machine,stack,vent,create,partModel,fixtures,benchModel,machineModel,plumes};
})();
