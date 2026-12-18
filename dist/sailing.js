"use strict";

const Sailing=(()=>{
  const ports=[
    {name:"Mandrač landing",land:{x:17.5,y:52.5},water:{x:17.5,y:55.5}}
  ];
  const portForLand=()=>ports[0];
  // Centres allow the liner to turn through any heading. The tender meets its seaward side.
  const berths=[
    {name:"Split cruise berth",port:ports[0],water:{x:21.5,y:74.5},tender:{x:21.5,y:70.5}}
  ];
  const shoals=[
    {x:4.5,y:-126.5,r:1.15}, {x:-8.5,y:-131.5,r:1.45},
    {x:54.5,y:74.5,r:1.35}, {x:67.5,y:100.5,r:1.55}, {x:-6.5,y:83.5,r:1.3}
  ].map((h,id)=>({...h,id,shoal:true}));
  // The great ship built at Škver: boarded from the quay, moored off it.
  const greatPort={name:"Škver great berth",land:{...Works.gangway},water:{...Works.anchorage}};
  // Marina Spinut, under the north side of Marjan: two timber jetties running
  // north from the breakwater with four boats the hero can take out. `jetties`
  // are their western columns; `side` is the berth, west or east.
  const jetties=[-126,-112];
  const marina=[
    {kind:"catamaran",title:"Catamaran Bura",top:8.8,jetty:0,side:-1},
    {kind:"speedboat",title:"Speedboat Jugo",top:11,jetty:0,side:1},
    {kind:"yacht",title:"Yacht Maestral",top:8.4,jetty:1,side:-1},
    {kind:"gajeta",title:"Gajeta Tramuntana",top:6.8,jetty:1,side:1}
  ].map(spec=>{
    const column=jetties[spec.jetty], y=-40.5;
    const home={name:spec.title+" berth",land:{x:column+(spec.side<0?.5:1.5),y},
      water:{x:column+(spec.side<0?-1.5:3.5),y}};
    return {...spec,home};
  });
  const wreck={x:79.5,y:127.5,name:"Wreck of the Sirena"};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=t=>Math.max(0,Math.min(1,t));
  // Workboats and day boats sit between the old skiffs and the boats at Spinut.
  const localDesigns=[
    {kind:"gajeta",length:3.17,width:1.41,scale:.87,paint:[50,116,108],trim:[232,190,90],speed:4.7},
    {kind:"speedboat",length:3.13,width:1.21,scale:.87,paint:[218,107,44],trim:[244,229,187],speed:6.2},
    {kind:"yacht",length:3.21,width:1.18,scale:.82,paint:[56,78,131],trim:[211,234,227],speed:5.2},
    {kind:"catamaran",length:3.31,width:1.57,scale:.87,paint:[126,73,124],trim:[233,216,237],speed:5.5}
  ];

  // The outer edge of the bathing water, tucked in beside each beach.
  function swimBoundaries(objects,water) {
    const paths=[
      [[155,69],[157,75],[173,78],[178,74]],
      [[179,72],[182,76],[190,77],[193,74]],
      [[193,73],[196,76],[201,75],[204,73]],
      [[240,83],[245,87],[258,88],[264,85]],
      [[-248,75],[-245,81],[-237,83],[-229,82]],
      [[-225,-29],[-220,-33],[-207,-33],[-203,-29]],
      [[-131,96],[-124,99],[-117,99],[-111,98]],
      [[-190,89],[-187,95],[-178,98],[-172,95]]
    ];
    const afloat=(x,y)=>water(Math.floor(x),Math.floor(y));
    for(const path of paths) {
      let course=[];
      const stamp=()=>{
        if(course.length>=2) {
          const xs=course.map(([x])=>x), ys=course.map(([,y])=>y);
          const x=Math.floor(Math.min(...xs)), y=Math.floor(Math.min(...ys));
          objects.push({type:"swimLine",x,y,w:Math.ceil(Math.max(...xs))-x+1,d:Math.ceil(Math.max(...ys))-y+1,variant:0,course});
        }
        course=[];
      };
      for(let i=1;i<path.length;i++) {
        const [x,y]=path[i-1], [nx,ny]=path[i], length=Math.hypot(nx-x,ny-y);
        for(let d=0;d<length;d+=.25) {
          const px=x+(nx-x)*d/length, py=y+(ny-y)*d/length;
          if(!afloat(px,py)) { stamp(); continue; }
          const last=course.at(-1);
          if(!last || Math.hypot(last[0]-px,last[1]-py)>=1.3) course.push([px,py]);
        }
      }
      stamp();
    }
  }

  // ------------------------------------------------------------------ waves
  // Transient waves on the sea, never baked: rings of swell and foam that
  // spread from a ship going down or a blast in the water, and the wake a
  // boat leaves under way (a V of foam from the stern, churn behind the
  // screw, small ripples, a bow wave). game.js steps them each frame and
  // draws them after the sea and before the terrain pages, so land, quays and
  // moored hulls cover them. Counts are capped and nothing is allocated per
  // frame beyond the samples themselves.
  const waves=(()=>{
    const rings=[], trails=[], slicks=[], bows=new Map(), last=new WeakMap();
    const maxRings=36, maxTrail=150;
    function ring(area,x,y,{rx=0,ry=rx,speed=2.2,life=3,crests=3,gap=.6,foam=0,strength=1,delay=0}={}) {
      if(rings.length>=maxRings) rings.shift();
      rings.push({area,x,y,rx,ry,speed,life,crests,gap,foam,strength,delay,age:0,seed:(Math.floor(x*7)*131+Math.floor(y*7)*17)&1023});
    }
    // Called every step for a boat that may be under way. `length` is the
    // distance from the middle to the stern, `beam` the half width.
    function wake(area,b,dt,{length=1.6,beam=.7,big=false}={}) {
      const was=last.get(b);
      last.set(b,{x:b.x,y:b.y});
      if(!was || dt<=0) return;
      const moved=Math.hypot(b.x-was.x,b.y-was.y), speed=moved/dt;
      if(speed<.6 || moved>3) { bows.delete(b); return; }
      const fx=b.local?(b.x-was.x)/moved:-Math.sin(b.angle);
      const fy=b.local?(b.y-was.y)/moved:Math.cos(b.angle);
      bows.set(b,{area,x:b.x,y:b.y,fx,fy,speed,beam,length,big,fresh:true});
      const state=b.wakeState ??= {carry:0,count:0};
      state.carry+=moved;
      const spacing=big?.42:.26;
      while(state.carry>=spacing) {
        state.carry-=spacing;
        const back=length+state.carry;
        if(trails.length>=maxTrail) trails.shift();
        trails.push({area,x:b.x-fx*back,y:b.y-fy*back,fx,fy,speed:Math.min(speed,9),beam,big,
          age:0,life:big?4.2:2.8,ripple:state.count++%4===0,seed:state.count*37&1023});
      }
    }
    // Fuel oil over a sunken hull: spreads for half a minute, then stays
    // until Restart.
    function slick(area,x,y,rx,ry,size=1) {
      if(slicks.length>=24) slicks.shift();
      slicks.push({area,x,y,rx,ry,size,age:0,seed:(Math.floor(x)*31+Math.floor(y)*7)&1023});
    }
    function step(dt) {
      for(const o of slicks) o.age+=dt;
      for(const r of rings) { if(r.delay>0) r.delay-=dt; else r.age+=dt; }
      for(let i=rings.length-1;i>=0;i--) if(rings[i].age>=rings[i].life) rings.splice(i,1);
      for(const s of trails) s.age+=dt;
      for(let i=trails.length-1;i>=0;i--) if(trails[i].age>=trails[i].life) trails.splice(i,1);
      for(const [b,bow] of bows) { if(!bow.fresh) bows.delete(b); else bow.fresh=false; }
    }
    function reset() { rings.length=0; trails.length=0; slicks.length=0; bows.clear(); }
    // Draw on the world canvas. project(x,y,z) gives canvas units; `seen`
    // culls by tile position and reach. Crests are short horizontal dashes
    // snapped to the 6×4 cells of the sea pattern (Dalmatia.drawSea), so
    // they read as the same pixels as the water.
    // Foam white, a lit wave face in a paler teal than the water, and the
    // shadowed trough under it (the water itself runs #286f83 to #398a98).
    const crest=["#e9fbf6","#bfe6e0","#8fcbc8"], trough="#185a70", face="#5fb2b6";
    function draw(ctx,area,project,seen,calm) {
      const dash=(x,y,w,h,color,alpha,dy=0)=>{
        if(alpha<=.02) return;
        const [u,v]=project(x,y,0), W=Math.max(6,Math.round(w/6)*6);
        ctx.globalAlpha=Math.min(1,alpha);
        ctx.fillStyle=color;
        ctx.fillRect(Math.round((u-W/2)/6)*6,Math.round(v/2)*2+dy,W,h);
      };
      // One piece of a wave: the lit face with its trough below, and a white
      // lip on some of them.
      const swell=(x,y,w,alpha,lip)=>{
        dash(x,y,w,4,trough,alpha*.55,4);
        dash(x,y,w,4,face,alpha*.8);
        if(lip) dash(x,y,w*.6,2,crest[0],alpha*.75);
      };
      ctx.save();
      // Oil: a dark film with iridescent streaks, under everything else.
      const sheen=["#43345a","#2f5b57","#7d6c2e","#5b3f5e","#356a78","#6b5a3c"];
      for(const o of slicks) {
        const spread=.55+.45*Math.min(1,o.age/30), rx=(o.rx+1.5)*spread*(1+o.size*.5), ry=(o.ry+1.5)*spread*(1+o.size*.5);
        if(o.area!==area || !seen(o.x,o.y,Math.max(rx,ry)+1)) continue;
        const film=Math.min(1,o.age/2);
        for(let i=0;i<Math.round(40+90*o.size);i++) {
          const a=World.noise(i,1,o.seed)*Math.PI*2, r=Math.sqrt(World.noise(i,2,o.seed));
          const x=o.x+Math.cos(a)*rx*r, y=o.y+Math.sin(a)*ry*r;
          const w=12+World.noise(i,3,o.seed)*18;
          dash(x,y,w,4,"#0f2a33",film*.38);
          if(i%2===0) dash(x+.15,y,w*.7,2,sheen[i%sheen.length],film*(.6+.3*(1-r)));
        }
      }
      for(const r of rings) {
        if(r.area!==area || r.delay>0 || !seen(r.x,r.y,r.rx+r.speed*r.life+1)) continue;
        const t=r.age/r.life, fade=r.strength*(1-t)*(1-t*.4);
        for(let k=0;k<r.crests;k++) {
          // Under reduced motion one still ring shows for the first half.
          if(calm && (k>0 || t>.5)) break;
          const grow=calm?1.2:r.speed*r.age-k*r.gap;
          if(grow<0 || r.rx+grow<.05) continue;
          const rx=r.rx+grow, ry=r.ry+grow, n=Math.min(150,Math.max(14,Math.round((rx+ry)*6)));
          const a=fade*(1-k*.22), foamy=r.foam>0 && k===0 && r.age<r.foam;
          for(let i=0;i<n;i++) {
            if(World.noise(i,k,r.seed)<.22+t*.3) continue;
            const angle=(i+World.noise(i,k+7,r.seed)*.5)/n*Math.PI*2;
            const x=r.x+Math.cos(angle)*rx, y=r.y+Math.sin(angle)*ry;
            const w=12+World.noise(i,k+3,r.seed)*20*(1-t*.5);
            if(foamy) {
              const f=1-r.age/r.foam;
              dash(x,y,w,4,trough,a*.45,4);
              dash(x,y,w+6,4,crest[0],a*(.55+.45*f));
              if(World.noise(i,k+5,r.seed)>.55) dash(x-Math.cos(angle)*.15,y-Math.sin(angle)*.15,w*.6,2,"#ffffff",a*f);
            } else swell(x,y,w,a,k===0 && World.noise(i,k+5,r.seed)>.5);
          }
        }
      }
      // The wake: each sample spreads sideways as it ages, so the line of
      // them opens into a V behind the boat.
      for(const s of trails) {
        if(s.area!==area || !seen(s.x,s.y,4)) continue;
        const t=s.age/s.life, fade=Math.pow(1-t,1.4), nx=-s.fy, ny=s.fx;
        const out=s.beam*.8+(calm?.4:s.age*s.speed*.34);
        for(const side of [-1,1]) {
          const x=s.x+nx*out*side, y=s.y+ny*out*side;
          const w=(s.big?18:12)+World.noise(s.seed,side+2,3)*10;
          if(t<.3) { dash(x,y,w,4,trough,fade*.45,4); dash(x,y,w,4,crest[0],fade*.9); }
          else swell(x,y,w,fade,t<.55);
          if(s.big && t<.6) swell(x-nx*side*.45,y-ny*side*.45,w*.7,fade*.7,false);
        }
        // Churn behind the screw: broken white water along the track.
        if(!calm && s.age<(s.big?1.6:.9)) {
          const k=1-s.age/(s.big?1.6:.9), count=s.big?4:2;
          for(let i=0;i<count;i++) {
            const across=(World.noise(s.seed,i,11)-.5)*s.beam*(1.1+s.age*.8);
            const along=(World.noise(s.seed,i,13)-.5)*.3;
            dash(s.x+nx*across+s.fx*along,s.y+ny*across+s.fy*along,6+World.noise(s.seed,i,17)*8,4,i%2?crest[0]:"#ffffff",k*.85);
          }
        }
        // Every few samples a small ripple rings out from the track.
        if(s.ripple && !calm && s.age<1.6) {
          const rr=.25+s.age*.7, a=(1-s.age/1.6)*.5;
          for(let i=0;i<10;i++) {
            const angle=i/10*Math.PI*2+s.seed;
            dash(s.x+Math.cos(angle)*rr,s.y+Math.sin(angle)*rr,6,2,crest[1],a);
          }
        }
      }
      // Bow wave: foam pushed out either side of the stem, longer with speed.
      for(const bow of bows.values()) {
        if(bow.area!==area || !seen(bow.x,bow.y,6)) continue;
        const nx=-bow.fy, ny=bow.fx, reach=bow.big?5.1:1.65, strength=Math.min(1,bow.speed/5);
        for(let i=0;i<(bow.big?6:3);i++) for(const side of [-1,1]) {
          const back=i*(bow.big?.45:.22), spread=bow.beam*(.25+i*.22);
          const x=bow.x+bow.fx*(reach-back)+nx*spread*side, y=bow.y+bow.fy*(reach-back)+ny*spread*side;
          dash(x,y,(bow.big?14:8)-i,i?2:4,i?crest[1]:crest[0],strength*(1-i/(bow.big?7:4))*.9);
        }
      }
      ctx.restore();
    }
    return {ring,wake,slick,step,reset,draw,rings,trails,slicks};
  })();
  function stamp(fill,place,tile) {
    // Jetties run out from the shore; a stone breakwater keeps the swell off.
    const onSea=(x,y,w,d,code)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)==="~") fill(i,j,1,1,code);
    };
    for(const column of jetties) {
      onSea(column,-44,2,10,"j");
      place("bollard",column,-44,1,1,"m");
    }
    place("wreck",77,126,5,3,null);
  }
  // Short berth approaches open onto a shared set of offshore routes.
  function coastalTraffic(area,water,otherVessels,rand) {
    const point=([x,y])=>({x,y});
    const coastalPorts=[
      {mouth:[-16,107], slips:[
        [[-41.4,93.5],[-44.5,93.5],[-44.5,90],[-28.5,90],[-20.5,92.5]],
        [[-41.4,99.3],[-44.5,99.3],[-44.5,90],[-28.5,90],[-20.5,92.5]],
        [[-34.5,93.2],[-28.5,93.2],[-20.5,92.5]],
        [[-31.5,104.3],[-28.4,104.3],[-28.4,91.5],[-20.5,92.5]],
        [[-31.7,87.7],[-27,87.7],[-20.5,92.5]]
      ]},
      {mouth:[208,94], slips:[212.5,217,224.8,231.3].map(x=>
        [[x,72.5],[x,77.5],[212.5,77.5],[212.5,80.4],[208,83.5]])}
    ];
    const offshore=[[-15,129],[21,146],[86,145],[128,126],[176,108]].map(p=>({...point(p),atSea:true}));
    const harborEntries=[0,4];
    const berths=coastalPorts.flatMap((harbor,port)=>harbor.slips.map(slip=>{
      const inward=[...slip,harbor.mouth]
        .filter(([x,y],i,points)=>i===0 || x!==points[i-1][0] || y!==points[i-1][1]).map(point);
      const home=inward.shift();
      return {home,out:inward,port,angle:Math.atan2(home.y-inward[0].y,home.x-inward[0].x)};
    }));
    const random=items=>items[Math.floor(rand()*items.length)];
    function hullInWater(x,y,angle,{length,width}) {
      const c=Math.cos(angle),s=Math.sin(angle);
      for(const [u,v] of [[0,0],[-.48,0],[.48,0],[-.34,-.46],[-.34,.46],[.34,-.46],[.34,.46]]) {
        if(!water(Math.floor(x+u*length*c-v*width*s),Math.floor(y+u*length*s+v*width*c))) return false;
      }
      return true;
    }
    const widest=localDesigns.at(-1);
    function channelClear(a,b) {
      const len=distance(a,b),steps=Math.max(1,Math.ceil(len*2)),angle=Math.atan2(b.y-a.y,b.x-a.x);
      for(let i=0;i<=steps;i++) {
        const t=i/steps;
        if(!hullInWater(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,angle,widest)) return false;
      }
      return true;
    }

    const connected=berths.filter(berth=>{
      const points=[berth.home,...berth.out,offshore[harborEntries[berth.port]]];
      return points.slice(1).every((p,i)=>channelClear(points[i],p));
    });
    const fleet=[];
    for(const home of connected) {
      if(home===connected.findLast(b=>b.port===home.port)) continue;
      // Keep turning space around the occupied berths.
      if(fleet.some(b=>distance(b.home.home,home.home)<3.6)) continue;
      const id=fleet.length, design=localDesigns[id%localDesigns.length];
      fleet.push({id,home,design,kind:design.kind,local:true,maritime:true,hp:1});
    }
    const locks=new Map();
    let dispatch=0;
    function reset() {
      dispatch=.5;
      locks.clear();
      for(const berth of connected) berth.owner=null;
      for(const b of fleet) {
        Object.assign(b,b.home.home,{angle:b.home.angle,berth:b.home,state:"moored",course:[],speed:0,delay:0,
          hull:100,sink:0,scuttled:false,impact:0,impactSide:1,wakeState:null});
        b.berth.owner=b;
      }
    }

    const leg=(a,p)=>{
      const d=distance(a,p), offset=Math.min(4,d/7);
      if(!offset) return [p];
      const mid={x:(a.x+p.x)/2-(p.y-a.y)*offset/d,y:(a.y+p.y)/2+(p.x-a.x)*offset/d,atSea:true};
      return channelClear(a,mid) && channelClear(mid,p)?[mid,p]:[p];
    };
    function offshoreRoute(from,to) {
      const route=[];
      if(from===5 && to!==5) { route.push(...leg(offshore[5],offshore[0])); from=0; }
      const end=to===5?0:to, direction=end>=from?1:-1;
      for(let i=from;i!==end;i+=direction) route.push(...leg(offshore[i],offshore[i+direction]));
      if(to===5 && from!==5) route.push(...leg(offshore[0],offshore[5]));
      return route;
    }
    // Inbound boats wait off the outbound line until the corresponding port is free.
    function holdingPoint(entry,berth) {
      const i=harborEntries.indexOf(entry), mark=offshore[entry], mouth=point(coastalPorts[i].mouth);
      const len=distance(mark,mouth), shift=4.5+connected.filter(b=>b.port===i).indexOf(berth)*3.8;
      return {x:mark.x+(mouth.y-mark.y)*shift/len,y:mark.y-(mouth.x-mark.x)*shift/len};
    }
    function depart(b) {
      const {berth}=b, start=harborEntries[berth.port];
      const vacant=connected.filter(d=>!d.owner && d.port!==berth.port);
      const visiting=vacant.length && rand()<.45;
      const goal=visiting?random(vacant):berth;
      const fish=!visiting && rand()<(b.kind==="gajeta"?.86:.49);
      const via=visiting?harborEntries[goal.port]:random(start===4?[2,3]:[1,2]);
      const previous=berth.out.at(-1);
      const sailing=[...leg(previous,offshore[start]),...offshoreRoute(start,via)];
      const returning=visiting?[]:offshoreRoute(via,start);
      if(visiting) sailing.push(holdingPoint(via,goal));
      else returning.push(holdingPoint(start,goal));
      if(fish) {
        const bearing=b.id*2.4, range=3+rand()*5, mark=offshore[via];
        const spot={x:mark.x+Math.cos(bearing)*range,y:mark.y+Math.sin(bearing)*range};
        if(channelClear(mark,spot)) { sailing.push(spot); returning.unshift(mark); }
      }
      goal.owner=b;
      locks.set(berth.port,b);
      Object.assign(b,{state:"departing",course:berth.out.slice(),sailing,returning,goal,fish,
        cruiseSpeed:b.design.speed+rand()*.8,delay:0});
    }
    function arrive(b) {
      const {goal}=b;
      if(locks.has(goal.port)) return;
      locks.set(goal.port,b);
      b.course=[...goal.out].reverse().concat(goal.home);
      b.state="docking";
    }
    function nextLeg(b) {
      if(b.state==="departing") {
        locks.delete(b.berth.port);
        if(b.berth!==b.goal) b.berth.owner=null;
        b.berth=null;
        b.course=b.sailing;
        b.state="sailing";
      } else if(b.state==="sailing" && b.fish) {
        b.state="fishing";
        b.delay=14+rand()*21;
      } else if(b.state==="sailing" && b.returning.length) {
        b.course=b.returning;
        b.state="returning";
      } else if(b.state==="sailing" || b.state==="returning") {
        b.state="waiting";
      } else if(b.state==="docking") {
        locks.delete(b.goal.port);
        Object.assign(b,{state:"moored",angle:b.goal.angle,berth:b.goal,goal:null,delay:17+rand()*25});
      }
    }

    function hullGap(o,x,y) {
      const dx=x-o.x,dy=y-o.y;
      if(!o.cruise && !o.great && !o.marina && !o.local) return Math.hypot(dx,dy);
      const c=Math.cos(o.angle),s=Math.sin(o.angle);
      const length=o.great?8.6:o.cruise?5.2:o.local?o.design.length/2:1.8;
      const beam=o.great?3:o.cruise?1.5:o.local?o.design.width/2:.75;
      const along=dx*c+dy*s, across=dy*c-dx*s;
      return o.local?Math.hypot(Math.max(0,Math.abs(along)-length),Math.max(0,Math.abs(across)-beam)):
        Math.hypot(Math.max(0,Math.abs(along)-beam),Math.max(0,Math.abs(across)-length));
    }
    function step(frame,visible,simulation=null) {
      dispatch-=frame;
      if(dispatch<=0) {
        dispatch=3+rand()*3;
        const ready=fleet.filter(b=>!b.sink && b.state==="moored" && b.delay<=0 && !locks.has(b.berth.port));
        const underway=fleet.filter(b=>!b.sink && b.state!=="moored").length;
        if(underway<5 && ready.length) depart(random(ready));
      }
      const occupied=otherVessels(), atSea=[...occupied,...fleet];
      for(const b of fleet) {
        if(b.sink) {
          if(b.berth?.owner===b) b.berth.owner=null;
          if(b.goal?.owner===b) b.goal.owner=null;
          for(const [port,boat] of locks) if(boat===b) locks.delete(port);
          continue;
        }
        b.delay-=frame;
        if(b.state==="waiting") arrive(b);
        if(b.state==="fishing" && b.delay<=0) {
          b.course=b.returning;
          b.state="returning";
        }
        const goal=b.course[0];
        if(!goal) { b.speed=0; continue; }
        const gap=distance(b,goal);
        const harbor=b.state==="departing" || b.state==="docking";
        const nearby=atSea.filter(o=>o!==b && !o.sink &&
          Math.abs(o.x-b.x)<(o.great?15:10) && Math.abs(o.y-b.y)<(o.great?15:10));
        // Full steering at docks, turns and encounters. Only sample a long
        // open-water leg in batches if the entire swept channel is clear.
        const maximum=harbor || nearby.length || gap<5 || b.impact ? 0 : .5;
        const dt=simulation ? simulation.elapsed(b,frame,b.id,maximum) : frame;
        if(!dt) continue;
        if(gap<.045) {
          b.course.shift();
          if(!b.course.length) nextLeg(b);
          continue;
        }
        const heading=Math.atan2(goal.y-b.y,goal.x-b.x);
        // Track the meeting lanes closely and slow down at refuge and harbour marks.
        if(goal.atSea && gap<.7) {
          b.course.shift();
          if(!b.course.length) nextLeg(b);
          continue;
        }
        const backing=b.state==="departing" && goal===b.berth.out[0], reverse=backing?Math.PI:0;
        const moving=nearby.some(o=>hullGap(o,b.x,b.y)<4);
        const speed=harbor?Math.min(2.1,1.1+gap):Math.min(b.cruiseSpeed,(moving?2.25:3.4)+gap*.6);
        const travel=Math.min(gap,speed*dt);
        let courseAngle=heading, advanced=false;
        for(const offset of harbor?[0]:[0,-.42,-.83,.52,1.05,-1.4,1.62]) {
          const angle=heading+offset, c=Math.cos(angle),s=Math.sin(angle);
          const nextX=b.x+c*travel,nextY=b.y+s*travel;
          const turnTo=angle+reverse-b.angle;
          const turn=Math.atan2(Math.sin(turnTo),Math.cos(turnTo));
          const nextAngle=b.angle+Math.sign(turn)*Math.min(Math.abs(turn),dt*(harbor?3:2.15));
          const safe=hullInWater(nextX,nextY,nextAngle,b.design);
          if(travel>.5 && !channelClear(b,{x:nextX,y:nextY})) continue;
          if(!safe || Math.abs(turn)>1.05) {
            if(!offset && hullInWater(b.x,b.y,nextAngle,b.design)) b.angle=nextAngle;
            continue;
          }
          const look=Math.min(gap,harbor?.6:1.55);
          if(!harbor && !hullInWater(b.x+c*look,b.y+s*look,angle,b.design)) continue;
          const hull={x:nextX,y:nextY,angle:nextAngle,...b.design};
          if(nearby.some(o=>{
            const length=o.local?o.design.length:o.great?17.2:o.cruise?10.4:o.marina?3.7:3.5;
            const width=o.local?o.design.width:o.great?6:o.cruise?3:o.marina?1.55:1.4;
            const target={x:o.x,y:o.y,length,width,angle:o.angle+(o.local?0:Math.PI/2)};
            if(Traffic.overlap(hull,target) && !Traffic.overlap({...hull,x:b.x,y:b.y,angle:b.angle},target)) return true;
            const now=hullGap(o,b.x,b.y), ahead=hullGap(o,b.x+c*look,b.y+s*look);
            return !harbor && ahead<1.65 && ahead<now-.01;
          })) continue;
          courseAngle=angle;
          Object.assign(b,{x:nextX,y:nextY,angle:nextAngle});
          advanced=true;
          break;
        }
        if(!advanced) { b.speed=0; continue; }
        b.speed=speed;
        if(travel===gap && courseAngle===heading) {
          b.course.shift();
          if(!b.course.length) nextLeg(b);
        }
        if(visible(b)) waves.wake(area,b,frame,{length:b.design.length*.45,beam:b.design.width*.43});
      }
    }
    reset();
    return {fleet,reset,step};
  }

  function create(area,{rand=Math.random}={}) {
    // Reserve water on both sides of the keel, including the decorative moorings.
    const {west,north,width,height}=area;
    const index=(x,y)=>(y-north)*width+x-west;
    const underBridge=(x,y)=>area.bridgeSpans?.has(y*area.width+x);
    const sea=(x,y)=>(area.tile(x,y)==="~" || underBridge(x,y)) && !area.mooredHulls.has(y*area.width+x);
    const reefs=shoals.filter(h=>sea(Math.floor(h.x),Math.floor(h.y)));
    const reefNear=(x,y,margin=0)=>reefs.some(h=>Math.hypot(x-h.x,y-h.y)<h.r+margin);
    const water=(x,y)=>sea(x,y) && !reefNear(x+.5,y+.5,.45);
    // A summed-area table gives both hulls a clearance mask, including room to turn.
    const stride=width+1, blocked=new Uint32Array(stride*(height+1));
    // A prefix sum can only change south-east of the edited cells. The
    // liner starts near that corner, so stamping it needs only a small patch.
    function survey(x0=west,y0=north) {
      for(let y=y0-north;y<height;y++) for(let x=x0-west;x<width;x++) {
        const k=(y+1)*stride+x+1;
        blocked[k]=Number(!water(west+x,north+y))+blocked[k-1]+blocked[k-stride]-blocked[k-stride-1];
      }
    }
    survey();
    const tender={maritime:true,hp:1}, cruise={maritime:true,cruise:true,hp:1};
    // The explorer is an ice-class hull: it shrugs off what sinks a small boat.
    // `armour` (1 to .4) is the Reinforced hull fitting, set by game.js. Her hull
    // is kept to a tenth of a percent so that every glancing blow still counts.
    const great={maritime:true,great:true,hp:1,armour:1};
    const greatHarm={blast:.12,shore:.15,ram:.3};
    const harm=(v,amount)=>v.great?Math.round(amount*(v.armour ?? 1)*10)/10:Math.round(amount);
    const fleet=marina.map(spec=>({...spec,maritime:true,marina:true,hp:1}));
    let boat;
    let transferBerth;
    const locals=coastalTraffic(area,water,()=>[tender,cruise,...fleet,...(great.launched?[great]:[])],rand);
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
    function greatGap(point) {
      const dx=point.x-great.x,dy=point.y-great.y,c=Math.cos(great.angle),s=Math.sin(great.angle);
      return Math.hypot(Math.max(0,Math.abs(dx*c+dy*s)-3),Math.max(0,Math.abs(dy*c-dx*s)-8.6));
    }
    function open(x,y) {
      const large=boat===great, margin=large?8:2;
      if(!clearance(x,y,boat===cruise?6:large?5:1)) return false;
      // Under a bridge only the small craft fit.
      if((large || boat===cruise) && area.bridgeSpans?.size) for(let j=-7;j<=7;j++) for(let i=-7;i<=7;i++) if(underBridge(x+i,y+j)) return false;
      const cx=x+.5, cy=y+.5;
      const close=(v,r)=>Math.abs(cx-v.x)<=r && Math.abs(cy-v.y)<=r;
      const roundClear=v=>{
        const dx=cx-v.x, dy=cy-v.y;
        return Math.abs(dx)>margin || Math.abs(dy)>margin || dx*dx+dy*dy>margin*margin;
      };
      if(boat!==cruise && !cruise.sink && close(cruise,11) && hullGap({x:cx,y:cy})<=(large?5:1.65)) return false;
      if(!large && great.launched && !great.sink && close(great,12) && greatGap({x:cx,y:cy})<=1.65) return false;
      if(large && !roundClear(tender)) return false;
      return fleet.every(v=>v===boat || v.sink || roundClear(v));
    }
    const pass=(a,b,free=open)=>{
      let x=Math.floor(a.x), y=Math.floor(a.y);
      const endX=Math.floor(b.x), endY=Math.floor(b.y);
      const dx=b.x-a.x, dy=b.y-a.y, sx=Math.sign(dx), sy=Math.sign(dy);
      const stepX=sx?Math.abs(1/dx):Infinity, stepY=sy?Math.abs(1/dy):Infinity;
      let nextX=sx?(x+(sx>0?1:0)-a.x)/dx:Infinity;
      let nextY=sy?(y+(sy>0?1:0)-a.y)/dy:Infinity;
      while(x!==endX || y!==endY) {
        const tx=x===endX?Infinity:nextX, ty=y===endY?Infinity:nextY;
        if(Math.abs(tx-ty)<1e-10) {
          if(!free(x+sx,y) || !free(x,y+sy)) return false;
          x+=sx; y+=sy; nextX+=stepX; nextY+=stepY;
        } else if(tx<ty) {
          x+=sx; nextX+=stepX;
        } else {
          y+=sy; nextY+=stepY;
        }
        if(!free(x,y)) return false;
      }
      return free(endX,endY);
    };
    const condition=()=>({hull:100,sink:0,speed:0,impact:0,impactSide:1,splash:null,direct:false,aground:null,wake:[],shoalAhead:false,scuttled:false,rung:false});
    // Aground, she answers only an order that leads away from the shoal.
    function workFree(goal) {
      const {aground}=boat;
      const away=(goal.x-boat.x)*(boat.x-aground.x)+(goal.y-boat.y)*(boat.y-aground.y);
      if(away<=0) return aground.pulling;
      aground.pulling=true;
      return true;
    }
    function moorCruise(berth) {
      Object.assign(cruise,berth.dock || berth.water,{angle:berth.angle ?? Math.PI/2,berth,port:berth.land?berth:null,afloat:false,course:[],attack:0,moving:false});
    }
    function reset() {
      locals.reset();
      boat=tender;transferBerth=null;
      Object.assign(great,condition(),Works.berth,{crane:{...Works.craneStowed},design:0,outfit:0,salvage:null,angle:Math.PI/2,launched:false,port:null,afloat:false,course:[],attack:0,moving:false,repairing:false,scars:null,patches:null,shownHull:null,lostHandled:false});
      Object.assign(cruise,condition());
      Object.assign(tender,condition());
      Object.assign(tender,ports[0].water,{angle:.74,afloat:false,port:ports[0],course:[],attack:0,moving:false});
      moorCruise(berths[0]);
      // Marina boats lie along their jetty, bows to the open water.
      for(const v of fleet) Object.assign(v,condition(),v.home.water,{angle:Math.PI,port:v.home,afloat:false,course:[],attack:0,moving:false});
    }
    function canTransfer() {
      if(boat!==tender || !tender.afloat || tender.attack || tender.sink || cruise.sink) return false;
      return hullGap(tender)<=3.5;
    }
    function boardCruise(player) {
      if(!canTransfer()) return false;
      Object.assign(tender,{afloat:false,moving:false,course:[]});
      transferBerth=cruise.berth;
      Object.assign(cruise,cruise.berth.water,{berth:null,port:null,afloat:true});
      boat=cruise;
      Object.assign(cruise,{aground:null,wake:[]});
      Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
      return true;
    }
    reset();
    function offshoreCourse(from,goal,free) {
      const spacing=8;
      const point=(x,y)=>({x:x*spacing+.5,y:y*spacing+.5});
      const openNode=(x,y)=>free(x*spacing,y*spacing);
      function access(mark) {
        const x=Math.round((mark.x-.5)/spacing), y=Math.round((mark.y-.5)/spacing), links=[];
        for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
          const node=point(x+dx,y+dy);
          if(openNode(x+dx,y+dy) && pass(mark,node,free)) links.push({x:x+dx,y:y+dy,gap:distance(mark,node)});
        }
        return links.sort((a,b)=>a.gap-b.gap)[0];
      }
      const departure=access(from), arrival=access(goal);
      if(!departure || !arrival) return null;
      // Search the open sea on a wider grid, but validate every channel
      // crossing with the same full-resolution hull clearance as a short leg.
      const route=World.routeOn({width:Math.ceil(width/spacing)+2,walkable:openNode,sea:true,weight:1.26,
        canStep:(x,y,nx,ny)=>pass(point(x,y),point(nx,ny),free)},departure,arrival.x,arrival.y);
      return route && [point(departure.x,departure.y),...route.map(p=>point(Math.floor(p.x),Math.floor(p.y))),goal];
    }
    function setCourse(goal) {
      if(boat.aground) return !boat.sink && workFree(goal);
      if(!boat.afloat || boat.attack || boat.sink || !open(Math.floor(goal.x),Math.floor(goal.y))) return false;
      if(pass(boat,goal)) boat.course=[goal];
      else {
        const checked=new Map();
        const free=(x,y)=>{
          // Reject out-of-bounds separately so their indices cannot alias a valid tile.
          if(x<west || y<north || x>=west+width || y>=north+height) return false;
          const id=index(x,y);
          let value=checked.get(id);
          if(value===undefined) { value=open(x,y); checked.set(id,value); }
          return value;
        };
        let points=distance(boat,goal)>48?offshoreCourse(boat,goal,free):null;
        if(!points) {
          const route=World.routeOn({width,walkable:free,sea:true},boat,Math.floor(goal.x),Math.floor(goal.y));
          if(!route) return false;
          points=[{x:Math.floor(boat.x)+.5,y:Math.floor(boat.y)+.5},...route,goal];
        }
        let prev=boat;
        const course=[];
        for(let i=0;i<points.length;) {
          if(!pass(prev,points[i],free)) return false;
          // Probe increasingly distant waypoints, then narrow the first
          // blocked interval. Every leg that survives still has full clearance.
          let clear=i, blocked=points.length;
          for(let step=1;clear<points.length-1;step*=2) {
            const candidate=Math.min(i+step,points.length-1);
            if(!pass(prev,points[candidate],free)) { blocked=candidate; break; }
            clear=candidate;
          }
          while(blocked-clear>1) {
            const candidate=(clear+blocked)>>1;
            if(pass(prev,points[candidate],free)) clear=candidate;
            else blocked=candidate;
          }
          prev=points[clear]; course.push(prev); i=clear+1;
        }
        boat.course=course;
      }
      boat.direct=false;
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
      if(!boat.afloat || boat.attack || boat.sink || boat.aground) return null;
      if(boat===cruise) {
        if(transferBerth && !transferBerth.land && distance(boat,transferBerth.water)<=1.5) return transferBerth;
        return nearestQuay(boat,"water",q=>(!preferred || portForLand(preferred)===q.port) && pass(boat,q.water),2.1);
      }
      if(boat===great) {
        // Seventeen tiles of ship turn slowly, so the crew take lines from a long
        // way out: off the mark of a quay, or simply brought up close to one.
        if(distance(boat,greatPort.water)<13) return greatPort;
        const here=q=>!preferred || portForLand(preferred)===q.port;
        return nearestQuay(boat,"water",q=>here(q) && clearTransfer(boat,q.water),11) ??
          nearestQuay(boat,"land",q=>here(q) && greatGap(q.land)<5,18);
      }
      const named=[...ports,...(boat.marina?[boat.home]:[])].find(p=>distance(boat,p.water)<2.2 && (!preferred || portForLand(preferred)===p));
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
      return !boat.afloat && !vessel.sink && !vessel.repairing && !!port && portForLand(player)===portForLand(port.land) &&
        (distance(player,port.land)<=1.5 || (vessel===tender && distance(player,tender)<=reach && clearTransfer(tender,player)));
    }
    const boardable=player=>[boat,great,tender,cruise,...fleet].find(vessel=>canBoard(player,vessel));
    function board(player,vessel=boat) {
      if(!canBoard(player,vessel)) return false;
      boat=vessel;
      if(boat===cruise) Object.assign(cruise,cruise.berth.water,{berth:null});
      if(vessel===great) Object.assign(great, great.port.water);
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
      } else Object.assign(boat,boat===great && port.dock?port.dock:port.water,{afloat:false,port,course:[],moving:false,speed:0},boat===great?{angle:port.angle ?? Math.PI/2}:null);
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
      if(boat===great) {
        if(region===ports[0] && distance(destination,greatPort.land)<12) return setCourse(greatPort.water);
        const quay=nearestQuay(destination,"land",q=>q.port===region && open(Math.floor(q.water.x),Math.floor(q.water.y)));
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
    // The explorer, sent to a click ashore: to the Škver berth or whichever
    // quay near that spot she can find a way to. False if there is none.
    function berthNear(destination,reach=45) {
      if(boat!==great) return false;
      if(distance(destination,greatPort.land)<12 && setCourse(greatPort.water)) return true;
      // Quays stand a tile apart, so each further try is well along the shore.
      const tried=[];
      for(let i=0;i<8;i++) {
        const quay=nearestQuay(destination,"land",q=>tried.every(t=>distance(t.water,q.water)>6) && open(Math.floor(q.water.x),Math.floor(q.water.y)),reach);
        if(!quay) return false;
        if(setCourse(quay.water)) return true;
        tried.push(quay);
      }
      return false;
    }
    function helmTo(point) {
      if (!boat.afloat || boat.attack || boat.sink || distance(boat,point)<.08) return false;
      if (boat.aground) return workFree(point);
      boat.direct=true;
      boat.course=[point];
      return true;
    }
    function obstruction(point,ux,uy) {
      const reach=boat===cruise?5.25:boat===great?8.8:1.65;
      const width=boat===cruise?1.25:boat===great?3.1:.46;
      const other=[cruise,great].filter(v=>v!==boat && !v.sink && (!v.great || v.launched));
      for (const f of boat===great?[.2,.45,.7,.9,1]:[.35,.72,1]) for (const side of f===1?[0]:[-1,0,1]) {
        const x=point.x+ux*reach*f-uy*width*side,y=point.y+uy*reach*f+ux*width*side;
        if (!sea(Math.floor(x),Math.floor(y)) || reefNear(x,y,.13) ||
            other.some(v=>v.cruise?hullGap({x,y})<.22:v.great?greatGap({x,y})<.3:distance(v,{x,y})<1.23)) return {x,y};
      }
      return null;
    }
      const smallBoats=[tender,...fleet,...locals.fleet];
    function smallBoatContact(point) {
      const hull={...point,length:boat.great?17.2:boat.cruise?10.4:boat.marina?3.7:3,
        width:boat.great?6:boat.cruise?3:boat.marina?1.45:1.05,angle:boat.angle+Math.PI/2};
      for(const v of smallBoats) {
        if(v===boat || v.sink || v.attack || Math.abs(hull.x-v.x)>11 || Math.abs(hull.y-v.y)>11) continue;
        const target=v.local?{x:v.x,y:v.y,angle:v.angle,length:v.design.length,width:v.design.width}:{x:v.x,y:v.y,length:v.marina?3.7:3,
          width:v.marina?1.45:1.05,angle:v.angle+Math.PI/2};
        if(!Traffic.overlap(hull,target)) continue;
        // A boat left alongside can move away freely even if the hulls touch.
        if(distance(point,v)>=distance(boat,v)) continue;
        return v;
      }
      return null;
    }
    function step(dt,player,onSink=()=>{}) {
      if(!boat.afloat) return false;
      boat.impact=Math.max(0,boat.impact-dt);
      if (boat.sink) { boat.sink+=dt; return boat.sink>=3.6; }
      if(boat.attack) {boat.attack+=dt;return boat.attack>=5.4;}
      if(boat.aground) {
        // Engines full astern: she rocks for a while, then slides back along
        // the water she came in by.
        const stuck=boat.aground;
        boat.speed=0; boat.course=[]; boat.moving=stuck.pulling;
        if(stuck.pulling) stuck.work+=dt;
        if(stuck.work>=2.4) {
          let remaining=dt*1.6;
          while(remaining>0 && boat.wake.length) {
            const next=boat.wake[boat.wake.length-1], d=distance(boat,next), t=Math.min(1,remaining/Math.max(.001,d));
            boat.x+=(next.x-boat.x)*t; boat.y+=(next.y-boat.y)*t;
            boat.angle+=Math.atan2(Math.sin(next.angle-boat.angle),Math.cos(next.angle-boat.angle))*t;
            remaining-=d*t;
            if(t===1) boat.wake.pop();
          }
          if(!boat.wake.length || distance(boat,stuck.at)>2.4) {
            boat.aground=null; boat.moving=false;
          }
        }
        Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
        return false;
      }
      const top=boat.top ?? (boat===cruise?6.8:boat===great?6.4:8.4);
      boat.speed=boat.course.length?Math.min(top,boat.speed+dt*11):0;
      // The bow swings round at a steady rate, so a half turn is a visible
      // turn and never a jump. A hull barely makes way until it has come round.
      if(boat.course.length) {
        const to=boat.course[0], gap=distance(boat,to);
        if(gap>.001) {
          const rate=boat===great?1.1:boat===cruise?.8:2.6;
          const error=Math.atan2(Math.sin(Math.atan2(-(to.x-boat.x)/gap,(to.y-boat.y)/gap)-boat.angle),
            Math.cos(Math.atan2(-(to.x-boat.x)/gap,(to.y-boat.y)/gap)-boat.angle));
          boat.angle+=Math.max(-rate*dt,Math.min(rate*dt,error));
        }
      }
      let remaining=dt*(boat.direct?boat.speed:top);
      boat.moving=boat.course.length>0;
      while(boat.course.length && remaining>0) {
        const next=boat.course[0],d=distance(boat,next);
        if(d<.001){boat.course.shift();continue;}
        const ux=(next.x-boat.x)/d,uy=(next.y-boat.y)/d;
        const heading=Math.atan2(-ux,uy);
        const off=Math.atan2(Math.sin(heading-boat.angle),Math.cos(heading-boat.angle));
        const ease=Math.max(boat===great?.12:.14,Math.min(1,Math.cos(off))), travel=Math.min(d,remaining*ease);
        const candidate={x:boat.x+ux*travel,y:boat.y+uy*travel};
        const contact=boat.direct && obstruction(candidate,ux,uy);
        const rammed=boat.direct && !contact && smallBoatContact(candidate);
        if(rammed) {
          const speed=(boat.direct?boat.speed:top)*ease;
          const side=(boat.x-rammed.x)*uy-(boat.y-rammed.y)*ux<0?-1:1;
          boat.impact=rammed.impact=.65;
          boat.impactSide=-side;
          rammed.impactSide=side;
          boat.splash={x:(boat.x+rammed.x)/2,y:(boat.y+rammed.y)/2};
          if(speed>=2.1) {
            boat.hull=Math.max(0,boat.hull-harm(boat,speed*(boat.great?greatHarm.ram:1.8)));
            if(!boat.hull) sinkVessel(boat,true);
            sinkVessel(rammed);
            onSink(rammed);
          }
          boat.course=[]; boat.moving=false; boat.speed=0;
          break;
        }
        if (contact) {
          // Nosing into a quay she can tie up at does her no harm.
          if (boat.impact===0 && !(boat===great && !reefNear(contact.x,contact.y,.2) && nearbyPort())) {
            boat.hull=Math.max(0,boat.hull-harm(boat,(15+boat.speed*3.1)*(boat===great?greatHarm.shore:1)));
            boat.impact=.65;
            boat.impactSide=ux-uy>0?1:-1;
            boat.splash={...contact};
            if (!boat.hull) boat.sink=.001;
          }
          boat.course=[]; boat.moving=false; boat.speed=0;
          break;
        }
        // Remember the way in, to back out by.
        const last=boat.wake[boat.wake.length-1];
        if(boat===cruise && (!last || distance(boat,last)>.4)) {
          boat.wake.push({x:boat.x,y:boat.y,angle:boat.angle});
          if(boat.wake.length>24) boat.wake.shift();
        }
        Object.assign(boat,candidate);
        remaining-=travel/ease;if(travel===d) boat.course.shift();
      }
      Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
      if(boat===tender && distance(boat,wreck)<6) {boat.attack=.001;boat.course=[];boat.moving=false;}
      return false;
    }
    // A blast at x,y (TNT in or by the water). Every vessel within reach of
    // its hull takes damage like a collision; one that loses its hull goes
    // down where it lies and stays down until Restart. The liner's hull is
    // twice as tough. If it is the boat the hero is sailing, the hit is
    // marked `aboard` and game.js calls `abandon`. Returns what was hit.
    const vessels=()=>[tender,cruise,great,...fleet,...locals.fleet].filter(v=>!v.great || v.launched);
    function blast(x,y,reach=3.5) {
      const hit=[];
      for(const v of vessels()) {
        if(v.sink || v.attack) continue;
        const gap=v.great?greatGap({x,y}):v.cruise?hullGap({x,y}):Math.max(0,distance(v,{x,y})-.8);
        if(gap>=reach) continue;
        const power=100*(1-Math.pow(gap/reach,1.5))*(v.great?greatHarm.blast:v.cruise?.5:1);
        if(v.repairing) continue;
        v.hull=Math.max(0,Math.round((v.hull-harm(v,power))*10)/10);
        const c=Math.cos(v.angle),s=Math.sin(v.angle);
        v.impact=.65; v.impactSide=(x-v.x)*c+(y-v.y)*s>0?-1:1;
        const sunk=v.hull===0;
        const aboard=sunk && v===boat && boat.afloat;
        if(sunk) sinkVessel(v,aboard);
        hit.push({vessel:v,sunk,aboard});
      }
      return hit;
    }
    function sinkVessel(v,aboard=false) {
      Object.assign(v,{hull:0,sink:.001,course:[],moving:false,speed:0});
      if(!aboard) scuttle(v);
    }
    function scuttle(v) {
      v.scuttled=true; v.port=null;
      if(v===cruise && boat===cruise && !cruise.afloat) {
        // The hero left her at a quay: the small boat goes back to Mandrač.
        boat=tender;
        if(!tender.afloat) Object.assign(tender,ports[0].water,{angle:.74,port:ports[0],course:[],moving:false});
      }
    }
    // The boat under the hero is blown from under them: she goes down and the
    // hero is fished out onto the nearest mainland shore. Returns that spot.
    function abandon() {
      const v=boat;
      let best=null,gap=Infinity;
      for(const land of coast) {
        if(portForLand(land)!==ports[0]) continue;
        const d=distance(v,land);
        if(d<gap && area.walkable(Math.floor(land.x),Math.floor(land.y))) {gap=d;best=land;}
      }
      Object.assign(v,{afloat:false,course:[],moving:false,speed:0,aground:null});
      scuttle(v);
      if(v!==tender && !tender.sink) {
        boat=tender;
        if(tender.afloat) Object.assign(tender,ports[0].water,{angle:.74,afloat:false,port:ports[0],course:[],moving:false});
      }
      return best;
    }
    // Leave the boat where she floats and step off onto something at sea.
    function park() {
      Object.assign(boat,{afloat:false,port:null,course:[],moving:false,speed:0});
    }
    function unpark(player) {
      if(boat.sink || boat.scuttled) return false;
      boat.afloat=true;
      Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
      return true;
    }
    // Scuttled vessels settle; a hit boat rocks for a moment.
    function drift(dt) {
      for(const v of vessels()) {
        if(v===boat && boat.afloat) continue;
        v.impact=Math.max(0,v.impact-dt);
        if(v.scuttled) v.sink=Math.min(3.45,v.sink+dt);
      }
    }
    const saveVessels=[["tender",tender],["cruise",cruise],["explorer",great],
      ...fleet.map(v=>[v.kind,v])];
    const savePorts=[...new Set([...ports,...berths,greatPort,...fleet.map(v=>v.home)])];
    const savePort=port=>{
      if(!port) return null;
      if(savePorts.includes(port)) return port.name;
      return {name:port.name,water:port.water,land:port.land,dock:port.dock,tender:port.tender,angle:port.angle};
    };
    function save() {
      const vessels=Object.fromEntries(saveVessels.map(([id,v])=>[id,{
        x:v.x,y:v.y,angle:v.angle,hull:v.hull,sink:v.sink,scuttled:v.scuttled,
        launched:v.launched,port:savePort(v.port),berth:savePort(v.berth)
      }]));
      return {vessels,active:saveVessels.find(([,v])=>v===boat)?.[0],transfer:savePort(transferBerth)};
    }
    function restore(saved,aboard) {
      if(!saved) return;
      const port=value=>{
        if(typeof value==="string") return savePorts.find(p=>p.name===value) ?? null;
        if(value?.land && Number.isFinite(value.water?.x) && Number.isFinite(value.water?.y)) {
          return {...value,port:portForLand(value.land)};
        }
        return null;
      };
      for(const [id,v] of saveVessels) {
        const s=saved.vessels?.[id];
        if(![s?.x,s?.y,s?.angle,s?.hull,s?.sink].every(Number.isFinite)) continue;
        Object.assign(v,{x:s.x,y:s.y,angle:s.angle,hull:s.hull,sink:s.sink,scuttled:s.scuttled===true,
          port:port(s.port),berth:port(s.berth),afloat:false});
        if(v===great) v.launched=s.launched===true;
      }
      // Tied up at the yard, she lies where the yard now moors her.
      if(great.port===greatPort) Object.assign(great,greatPort.water);
      boat=saveVessels.find(([id])=>id===saved.active)?.[1] ?? tender;
      transferBerth=port(saved.transfer);
      if(aboard && !boat.sink && boat.hull>0) boat.afloat=true;
    }
    return {boat:tender,cruise,great,marina:fleet,locals,reefs,boardable,save,restore,get active(){return boat;},
      canTransfer,boardCruise,reset,board,canBoard,land,nearbyPort,setCourse,sailToLand,berthNear,helmTo,step,
      blast,abandon,drift,vessels,park,unpark,refresh:survey};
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

  function shoalModel(h) {
    const mesh=[];
    const grey=mat([122,137,129]), stone=mat([154,163,145]), marker=mat([246,188,75]);
    for (let i=0;i<4;i++) {
      const a=i*2.4+h.id, size=h.r*(i===0?.62:.39), offset=h.r*(i===0?0:.55);
      const x=h.x+Math.cos(a)*offset,y=h.y+Math.sin(a)*offset;
      World.lathe(mesh,x,y,-.08,[[0,size],[.20,size*.91],[.44+i*.05,size*.32],[.50+i*.05,.025]],7,i%2?grey:stone);
    }
    World.box(mesh,h.x,h.y,.15,.08,.08,.91,navy);
    World.box(mesh,h.x,h.y,.95,.27,.27,.20,marker,1,.78);
    return mesh;
  }

  // The four marina boats. `u` runs across the hull and `v` towards the bow.
  function marinaBoat(b,t) {
    const angle=b.local?b.angle-Math.PI/2:b.angle, scale=b.design?.scale ?? 1;
    const mesh=[],c=Math.cos(angle),s=Math.sin(angle);
    const phase=b.local?b.id:b.home.land.y+b.home.water.y;
    const rock=.03*Math.sin(t*1.9+phase);
    const pos=(u,v,z)=>[b.x+(u*c-v*s)*scale,b.y+(u*s+v*c)*scale,z*scale+rock];
    const block=(u,v,z,w,len,h,m)=>World.box(mesh,...pos(u,v,z),w*scale,len*scale,h*scale,m,1,angle);
    function poly(points,m) {
      const [a,q,r,d=a]=points.map(p=>pos(...p));
      World.surface(mesh,[a,q,r,d],m); World.surface(mesh,[a,d,r,q],m);
    }
    // A lofted hull: each ring is [width scale, height, material of the band below it].
    function shell(outline,rings,deckMat,offset=0) {
      for(let i=0;i<outline.length;i++) {
        const [u,v]=outline[i],[x,y]=outline[(i+1)%outline.length];
        let [last,z0]=rings[0];
        for(const [scale,z,m] of rings.slice(1)) {
          poly([[offset+u*last,v,z0],[offset+x*last,y,z0],[offset+x*scale,y,z],[offset+u*scale,v,z]],m);
          last=scale; z0=z;
        }
        poly([[offset,0,z0],[offset+u*last,v,z0],[offset+x*last,y,z0]],deckMat);
      }
    }
    const white=mat(b.design?.trim ?? [240,238,230]), navy=mat(b.design?.paint ?? [34,64,112]), glass=mat([70,118,138]), teak=mat([176,128,82]);
    const black=mat([38,42,46]), grey=mat([150,160,166]), scarlet=mat(b.kind==="speedboat" && b.local?b.design.paint:[204,52,44]), azure=mat(b.design?.paint ?? [44,122,170]);
    const net=mat([92,120,100]), brown=mat([118,76,48]), cream=mat([232,214,176]), canvas={color:[250,246,232],texture:"fine",coastal:true};
    function mast(u,v,z,h,r) { tube(mesh,pos(u,v,z),pos(u,v,z+h),r,r*.7,grey,6); }
    if(b.kind==="catamaran") {
      const side=[[0,2.05],[.22,1.35],[.24,-1.75],[-.24,-1.75],[-.22,1.35]];
      for(const u of [-.66,.66]) shell(side,[[.7,-.05],[1,.3,white],[1,.42,azure],[1,.56,white]],white,u);
      block(0,-.55,.46,1.5,2.0,.14,white);
      poly([[-.45,.45,.52],[.45,.45,.52],[.45,1.55,.52],[-.45,1.55,.52]],black);
      block(0,-.5,.6,1.34,1.45,.5,white);
      block(0,-.5,.74,1.37,1.3,.24,glass);
      block(0,.24,.74,1.1,.03,.24,glass);
      block(0,-.62,1.1,1.44,1.5,.09,white);
      block(0,-1.05,1.19,.8,.55,.2,cream);
      if(b.local) {
        block(0,-.54,1.2,1.52,1.64,.11,navy);
        mast(.32,-.82,1.30,.64,.03);
        block(.32,-.82,1.92,.18,.18,.10,scarlet);
      } else {
        mast(0,.2,1.19,2.7,.05);
        poly([[0,.12,3.75],[0,.12,1.5],[0,-1.1,1.55]],canvas);
      }
      for(const u of [-.66,.66]) block(u,-1.62,.56,.3,.18,.12,teak);
    } else if(b.kind==="speedboat") {
      const hull=[[0,1.95],[.5,1.05],[.68,0],[.64,-1.55],[-.64,-1.55],[-.68,0],[-.5,1.05]];
      shell(hull,[[.72,-.05],[.96,.26,scarlet],[1,.33,white],[1,.52,scarlet]],white);
      block(0,-.75,.52,1.0,1.25,.03,teak);
      poly([[-.5,.12,.54],[.5,.12,.54],[.4,-.12,.94],[-.4,-.12,.94]],glass);
      for(const u of [-.5,.5]) poly([[u,.12,.54],[u*.8,-.12,.94],[u,-.5,.54]],glass);
      for(const u of [-.28,.28]) { block(u,-.55,.55,.38,.34,.18,cream); block(u,-.74,.73,.38,.09,.24,cream); }
      block(0,-1.3,.55,.92,.3,.2,cream);
      block(0,-1.74,.3,.34,.3,.42,black);
      block(0,-1.74,.72,.38,.36,.1,grey);
      poly([[0,1.9,.55],[0,.45,.56],[.1,.45,.56],[.02,1.7,.55]],scarlet);
    } else if(b.kind==="yacht") {
      const hull=[[0,2.15],[.44,1.35],[.7,.15],[.66,-.95],[.44,-1.75],[-.44,-1.75],[-.66,-.95],[-.7,.15],[-.44,1.35]];
      shell(hull,[[.62,-.1],[.92,.22,navy],[1,.5,white],[1,.62,white],[1.01,.68,navy]],teak);
      block(0,-.05,.66,.82,1.45,.28,white);
      block(0,-.05,.74,.85,1.05,.1,glass);
      block(0,-1.18,.66,.7,.6,.07,brown);
      block(0,-1.5,.72,.06,.06,.42,grey);
      mast(0,.42,.9,3.9,.06);
      tube(mesh,pos(0,.42,1.35),pos(0,-1.35,1.35),.04,.04,grey,6);
      poly([[0,.36,4.72],[0,.36,1.42],[0,-1.28,1.42]],canvas);
      if(b.local) poly([[0,.364,2.14],[0,-.923,2.14],[0,-.723,2.54],[0,.364,2.54]],navy);
      poly([[0,.52,4.3],[0,2.02,.74],[0,.62,.98]],canvas);
      poly([[0,.42,4.8],[0,.42,4.56],[0,-.05,4.68]],scarlet);
    } else {
      const hull=[[0,1.85],[.56,1.3],[.8,.3],[.78,-.7],[.5,-1.5],[0,-1.75],[-.5,-1.5],[-.78,-.7],[-.8,.3],[-.56,1.3]];
      shell(hull,[[.7,-.08],[.9,.18,scarlet],[1,.55,azure],[1.04,.66,white],[1,.72,brown]],teak);
      block(0,-.8,.68,.84,.76,.7,white);
      block(0,-.8,.98,.87,.55,.22,glass);
      block(0,-.42,.98,.6,.03,.22,glass);
      block(0,-.8,1.38,.98,.92,.1,azure);
      mast(0,.55,.7,2.1,.055);
      block(0,.55,2.75,.18,.18,.16,cream);
      for(const [u,v,w] of [[-.2,.95,.5],[.28,.15,.42],[.1,1.25,.34]]) block(u,v,.7,w,w,.18,net);
      block(.34,.62,.72,.16,.16,.22,scarlet);
      tube(mesh,pos(-.62,-.2,.8),pos(-.5,1.3,.8),.03,.03,cream,5);
    }
    return mesh;
  }
  // A boat passing under a bridge: whatever of her is inside a deck's footprint
  // is out of sight. The decks lie almost at water level, so cabins and masts
  // would otherwise be drawn standing on the roadway.
  function underDecks(mesh,b,decks) {
    const near=decks.filter(r=>b.x>r.x-10 && b.x<r.x+r.w+10 && b.y>r.y-10 && b.y<r.y+r.d+10);
    if(!near.length) return mesh;
    // The part of a polygon on one side of an axis line.
    const cut=(poly,axis,at,side)=>{
      const out=[];
      for(let i=0;i<poly.length;i++) {
        const p=poly[i], q=poly[(i+1)%poly.length], a=(p[axis]-at)*side, c=(q[axis]-at)*side;
        if(a>0) out.push(p);
        if(a*c<0) { const k=a/(a-c); out.push([p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k]); }
      }
      return out;
    };
    // The renderer takes quads: fan a clipped piece back into them.
    const push=(out,face,p)=>{ for(let i=1;i<p.length-1;i+=2) out.push({...face,vertices:[p[0],p[i],p[i+1],p[i+2] ?? p[i+1]]}); };
    let faces=mesh;
    for(const r of near) {
      const out=[];
      for(const face of faces) {
        let rest=face.vertices;
        const clear=rest.every(p=>p[0]<=r.x) || rest.every(p=>p[0]>=r.x+r.w) || rest.every(p=>p[1]<=r.y) || rest.every(p=>p[1]>=r.y+r.d);
        if(clear) { out.push(face); continue; }
        // Peel off what sticks out beyond each edge; what is left is under the deck.
        for(const [axis,at,side] of [[0,r.x,-1],[0,r.x+r.w,1],[1,r.y,-1],[1,r.y+r.d,1]]) {
          const piece=cut(rest,axis,at,side);
          if(piece.length>2) push(out,face,piece);
          rest=cut(rest,axis,at,-side);
          if(rest.length<3) break;
        }
      }
      faces=out;
    }
    return faces;
  }
  function boatModel(b,t,calm) {
    const mesh=b.local || b.marina ? marinaBoat(b,calm?0:t) :
      b.cruise?Sailing.liner(b,t):b.great?Works.ship(Works.sections.length,b.x,b.y,b.angle-Math.PI/2,[],b.crane,b.design,b.salvage,b.outfit):Sailing.vessel(b,t);
    // Soot, dents, rust and holes where the explorer has been hit (works.js).
    if(b.great && b.scars) Works.scars(mesh,b.x,b.y,b.angle-Math.PI/2,b.scars,b.design);
    if(b.great && b.patches) Works.patches(mesh,b.x,b.y,b.angle-Math.PI/2,b.patches,b.design);
    if(b.local && b.state==="fishing") {
      const c=Math.cos(b.angle),s=Math.sin(b.angle);
      World.lathe(mesh,b.x-1.15*s,b.y+1.15*c,-.03,[[0,.05],[.09,.06],[.15,.02]],5,coral);
    }
    if (!b.sink && !b.impact && !b.aground) return mesh;
    const progress=clamp(b.sink/3.45);
    // Aground she heels over, and rolls while the engines work her.
    const heel=b.aground ? .07+(calm || !b.aground.pulling ? 0 : Math.sin(b.aground.work*5)*.035) : 0;
    const list=b.impactSide*(progress*.7+heel+(calm?0:Math.sin(b.impact*23)*b.impact*.16));
    const sink=(b.cruise?6:4)*progress*progress;
    const angle=b.local?b.angle-Math.PI/2:b.angle;
    const c=Math.cos(angle),s=Math.sin(angle),roll=Math.sin(list),cos=Math.cos(list);
    const out=[];
    for (const face of mesh) {
      const polygon=face.vertices.map(([x,y,z])=>{
        const dx=x-b.x,dy=y-b.y,u=dx*c+dy*s,v=-dx*s+dy*c;
        const across=u*cos-z*roll,up=z*cos+u*roll-sink+v*progress*.17;
        return [b.x+across*c-v*s,b.y+across*s+v*c,up];
      });
      const clipped=[];
      for (let i=0;i<polygon.length;i++) {
        const a=polygon[i],q=polygon[(i+1)%polygon.length];
        if (a[2]>=.01) clipped.push(a);
        if ((a[2]>=.01)!==(q[2]>=.01)) {
          const f=(.01-a[2])/(q[2]-a[2]);
          clipped.push(a.map((v,j)=>v+f*(q[j]-v)));
        }
      }
      for (let i=1;i+1<clipped.length;i++) out.push({...face,vertices:[clipped[0],clipped[i],clipped[i+1],clipped[0]]});
    }
    return out;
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
  return {swimBoundaries,ports,berths,wreck,shoals,greatPort,stamp,create,vessel,liner,boatModel,underDecks,shoalModel,distance,portForLand,waves};
})();
