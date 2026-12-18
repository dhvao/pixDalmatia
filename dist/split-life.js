"use strict";

// What stirs in and around Split: dolphins leaping far off the coast, now and then a
// shark's fin, and cats going about the old town. The sea creatures keep their own
// places and hours, so there is nothing to step: ask where they are at a time.
// All of them are drawn like any figure. Loads after `pula-life.js`, whose cats
// these are.
const SplitLife=(()=>{
  const {noise,box,axisX,axisY}=World;
  const TAU=Math.PI*2;
  const mat=color=>({color,texture:"fine",coastal:true});
  const back=mat([78,104,128]), belly=mat([196,208,214]), fin=mat([66,86,108]), eye=mat([24,28,34]);
  const shark=mat([70,80,90]), foam=mat([222,240,238]);

  // ---- where the sea is open -----------------------------------------------------
  const sea=(x,y)=>Split.tile(x,y)==="~";
  const open=(x,y,r)=>{
    for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++) if(!sea(x+dx,y+dy)) return false;
    return true;
  };
  // Whether land is within `reach` tiles, looking along eight bearings.
  const coast=(x,y,reach)=>{
    for(let r=6;r<=reach;r+=3) for(let k=0;k<8;k++) {
      const t=Split.tile(Math.round(x+Math.cos(k*TAU/8)*r),Math.round(y+Math.sin(k*TAU/8)*r));
      if(t!=="~" && t!==" ") return true;
    }
    return false;
  };
  // Places scattered over the open sea, at least `apart` from one another.
  function places(seed,apart,keep) {
    const found=[];
    for(let y=Split.north+8;y<Split.north+Split.height-8;y+=7) for(let x=Split.west+8;x<Split.west+Split.width-8;x+=7) {
      const px=x+Math.floor(noise(x,y,seed)*7), py=y+Math.floor(noise(x,y,seed+1)*7);
      if(!found.every(p=>Math.hypot(p.x-px,p.y-py)>=apart)) continue;
      if(open(px,py,4) && keep(px,py)) found.push({x:px+.5,y:py+.5});
    }
    return found;
  }

  // ---- where the sharks are --------------------------------------------------------
  // Only a few stretches of deep water have one, and it shows itself now and then.
  // Filled by `stock` on first use: the liner's pontoon is only then on the map.
  const haunts=[], pods=[], leapers=[], fins=[];
  const choose=()=>places(951,80,(x,y)=>open(x,y,7) && coast(x,y,40)).filter((p,n)=>noise(n,0,953)<.7).slice(0,7);
  // ---- dolphins ------------------------------------------------------------------
  // Out in open water: no land within `offshore` tiles of where a pod keeps, and
  // no shark's haunt within `shy`. A leap strays up to 8 tiles from that spot.
  const offshore=19, shy=48;
  const clear=(x,y)=>{
    for(let dy=-offshore;dy<=offshore;dy++) for(let dx=-offshore;dx<=offshore;dx++) {
      if(dx*dx+dy*dy>offshore*offshore) continue;
      const t=Split.tile(x+dx,y+dy);
      if(t!=="~" && t!==" ") return false;
    }
    return true;
  };
  // Mostly near enough to be made out from the coast, a few far out for sailors.
  const scatter=()=>places(901,22,(x,y)=>haunts.every(h=>Math.hypot(h.x-x,h.y-y)>=shy) &&
    (coast(x,y,30) || noise(x,y,905)<.3) && clear(x,y))
    .filter((p,n)=>noise(n,0,912)<.7).map((p,n)=>({...p,n,
    every:11+noise(n,1,911)*14,offset:noise(n,2,911)*60,count:2+Math.floor(noise(n,3,911)*2)}));
  const leapTime=1.5, leapRun=3.4, lag=.34;
  const leapersOf=pod=>Array.from({length:pod.count},(_,i)=>
    ({citizen:true,kind:"dolphin",pod,i,x:pod.x,y:pod.y,dir:[1,0],k:0,cycle:-1,fall:.46}));

  // Where one of a pod is `time` seconds in, or false while it is under water.
  function leap(d,time) {
    const {pod,i}=d, t=time+pod.offset, cycle=Math.floor(t/pod.every);
    // Each time up the pod leaps twice, from a slightly different place and heading.
    const into=t-cycle*pod.every-i*lag, hop=into<leapTime?0:1;
    const k=(into-hop*(leapTime+.7))/leapTime;
    if(k<0 || k>1) return false;
    // More or less across the screen, one way or the other: a leap seen head-on is
    // only a lump.
    const a=Math.atan2(-axisY,axisX)+(noise(pod.n,cycle,913)<.5?0:Math.PI)+(noise(pod.n,cycle,916)-.5)*1.1;
    const dx=Math.cos(a), dy=Math.sin(a);
    const along=(hop+k-1)*leapRun-i*.5, side=(i-(pod.count-1)/2)*.9;
    d.x=pod.x+(noise(pod.n,cycle,914)-.5)*4+dx*along-dy*side;
    d.y=pod.y+(noise(pod.n,cycle,915)-.5)*4+dy*along+dx*side;
    d.dir=[dx,dy]; d.k=k; d.cycle=cycle*2+hop;
    return sea(Math.floor(d.x),Math.floor(d.y));
  }

  // Boxes round a spine pitched by `tilt`, `cz` above the water. Whatever is
  // under the surface is cut away.
  function solid(mesh,x,y,[dx,dy],cz,tilt,parts,size=1) {
    const c=Math.cos(tilt), s=Math.sin(tilt), a=Math.atan2(dy,dx);
    for(const part of parts) {
      const [u,v,h,length,wide,tall]=part.slice(0,6).map(n=>n*size), m=part[6];
      const along=u*c-h*s, up=cz+u*s+h*c;
      if(up+tall<=0) continue;
      const z=Math.max(0,up);
      box(mesh,x+dx*along-dy*v,y+dy*along+dx*v,z,length,wide,up+tall-z,m,1,a);
    }
  }
  // Ten slices from the tail to the beak: [along, width, height].
  const body=[[-.72,.07,.08],[-.56,.12,.13],[-.4,.19,.2],[-.24,.25,.28],[-.08,.29,.33],
    [.08,.3,.34],[.24,.28,.31],[.4,.24,.26],[.56,.17,.19],[.72,.08,.08]];
  function dolphin(d) {
    const mesh=[], k=d.k;
    const cz=-.55+Math.sin(Math.PI*k)*1.55, tilt=Math.atan(Math.cos(Math.PI*k)*1.55*Math.PI/leapRun);
    const parts=[];
    for(const [u,w,h] of body) {
      parts.push([u,0,-h*.45,.17,w*.86,h*.42,belly],[u,0,-h*.03,.17,w,h*.58,back]);
    }
    // The beak, the curved dorsal fin, two flippers and the flat tail.
    parts.push([.86,0,-.05,.16,.06,.06,back],
      [.02,0,.17,.24,.06,.08,fin],[-.04,0,.25,.16,.05,.08,fin],[-.11,0,.33,.09,.04,.07,fin],
      [.18,.19,-.12,.2,.12,.05,fin],[.18,-.19,-.12,.2,.12,.05,fin],
      [-.86,0,-.02,.14,.34,.05,fin],[-.96,.17,-.02,.1,.1,.05,fin],[-.96,-.17,-.02,.1,.1,.05,fin],
      [.6,.1,0,.05,.03,.05,eye],[.6,-.1,0,.05,.03,.05,eye]);
    solid(mesh,d.x,d.y,d.dir,cz,tilt,parts,1.35);
    // White water where it leaves the sea and where it goes back in.
    if(k<.22 || k>.78) {
      const age=k<.22 ? k/.22 : (k-.78)/.22, at=k<.22 ? -.3 : .3;
      for(let i=0;i<7;i++) {
        const a=i*.9+d.pod.n, r=.12+age*.45+(i%3)*.07;
        const px=d.x+d.dir[0]*at+Math.cos(a)*r, py=d.y+d.dir[1]*at+Math.sin(a)*r;
        box(mesh,px,py,Math.sin(Math.PI*age)*(.16+(i%3)*.09),.08,.08,.07,foam);
      }
    }
    return mesh;
  }

  // ---- sharks ----------------------------------------------------------------------
  const finAt=(p,n)=>({citizen:true,kind:"shark",haunt:p,n,x:p.x,y:p.y,dir:[1,0],fall:.46,
    every:75+noise(n,1,955)*90,up:15,offset:noise(n,2,955)*160,depth:0});
  function stock() {
    if(haunts.length) return;
    haunts.push(...choose());
    pods.push(...scatter());
    // Keep half the dolphins distributed over the same waters.
    leapers.push(...pods.flatMap(leapersOf).filter((_,i)=>i%2===0));
    fins.push(...haunts.map(finAt));
  }
  function cruise(f,time) {
    const into=(time+f.offset)%f.every;
    if(into>f.up) return false;
    // It circles slowly, wide at first, then tighter.
    const turn=f.n%2?-1:1, a=turn*into*.34+f.n*2.1, r=3.2-into*.06;
    f.x=f.haunt.x+Math.cos(a)*r; f.y=f.haunt.y+Math.sin(a)*r;
    f.dir=[-Math.sin(a)*turn,Math.cos(a)*turn];
    f.depth=Math.max(0,1-into/1.6,1-(f.up-into)/1.6);
    return sea(Math.floor(f.x),Math.floor(f.y));
  }
  // The pointed, swept-back fin, the tip of the tail behind it, and the wake.
  function sharkFin(f,time) {
    const mesh=[], parts=[], rise=-f.depth*.85;
    for(let i=0;i<9;i++) {
      const k=i/9, front=.34-.66*k*k-.1*k, rear=-.3-.04*k-.06*Math.sin(Math.PI*k);
      parts.push([(front+rear)/2,0,i*.085,Math.max(.05,front-rear),.08,.09,shark]);
    }
    const sway=Math.sin(time*3+f.n)*.12;
    for(let i=0;i<4;i++) parts.push([-1-i*.05,sway,i*.08,.2-i*.045,.05,.085,shark]);
    solid(mesh,f.x,f.y,f.dir,rise,0,parts);
    if(f.depth<.6) {
      const [dx,dy]=f.dir, a=Math.atan2(dy,dx);
      for(const side of [-1,1]) for(let i=0;i<6;i++) {
        const u=.32-i*.27, v=side*(.07+i*.13);
        box(mesh,f.x+dx*u-dy*v,f.y+dy*u+dx*v,0,.2-i*.015,.06,.02,foam,1,a-side*.45);
      }
    }
    return mesh;
  }

  // ---- cats ------------------------------------------------------------------------
  // Each has two places in the old town, on the Riva or in the lanes behind.
  const paved=([x,y])=>"pqv".includes(Split.tile(x,y));
  function cats() {
    const found=[];
    const [west,north,east,south]=[-20,-10,156,66];
    for(let i=0;found.length<34 && i<900;i++) {
      const a=[west+Math.floor(noise(i,1,971)*(east-west)),north+Math.floor(noise(i,2,971)*(south-north))];
      const turn=noise(i,3,971)*TAU, far=5+noise(i,4,971)*8;
      const b=[Math.round(a[0]+Math.cos(turn)*far),Math.round(a[1]+Math.sin(turn)*far)];
      if(!paved(a) || !paved(b) || found.some(c=>Math.hypot(c.x-a[0],c.y-a[1])<9)) continue;
      const cat=PulaLife.beat(Split,[a[0]+.5,a[1]+.5],[b[0]+.5,b[1]+.5],found.length*7+5);
      if(cat && cat.length<22) found.push(cat);
    }
    return found;
  }
  const strays=cats();

  // Everything to be seen at `time`, ready to draw. `calm` leaves the sea still.
  let now=0;
  let catRoutes, seaRoutes;
  function actors(time,calm,view) {
    stock();
    now=calm?0:time;
    if(view && !catRoutes) {
      catRoutes=Simulation.routes(strays,cat=>
        Simulation.pathBounds([cat.legs[0].from,...cat.legs.map(leg=>leg.to)]));
      seaRoutes=Simulation.routes([...leapers,...fins],animal=>{
        const {x,y}=animal.pod ?? animal.haunt, radius=animal.pod ? 8 : 3.2;
        return [x-radius,y-radius,x+radius,y+radius];
      });
    }
    const out=PulaLife.stroll(view ? catRoutes(view) : strays.slice(),now);
    if(!calm) {
      for(const animal of view ? seaRoutes(view) : [...leapers,...fins]) {
        if(animal.pod ? leap(animal,time) : cruise(animal,time)) out.push(animal);
      }
    }
    return out;
  }
  const model=actor=>actor.kind==="dolphin" ? dolphin(actor) : actor.kind==="shark" ? sharkFin(actor,now) : PulaLife.actorModel(actor);
  // A blast close by sends the cats running.
  function startle(x,y,reach=8) {
    for(const w of PulaLife.stroll(strays,now)) if(Math.hypot(x-w.x,y-w.y)<reach) w.fled=now;
  }
  const settle=()=>{ for(const w of strays) w.fled=null; };
  Split.actorModel=model;

  return {actors,model,startle,settle,offshore,shy,pods,leapers,fins,get cats(){return PulaLife.stroll(strays,now);}};
})();
