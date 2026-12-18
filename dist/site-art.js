"use strict";

// What stands round a building while it goes back up (construction.js says
// when): the fence and the stacks, scaffolding that follows the walls, the
// cranes and what they carry, the course being laid, sparks, and the finale.
// Geometry only. Everything is a function of the site and its own clock, so
// nothing jumps when the picture is redrawn.
const SiteArt=(()=>{
  const {box,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,sculpture:true});
  const yellow=mat([242,182,32]), deep=mat([204,142,22]), steel=mat([142,148,154]), dark=mat([58,62,66]);
  const ink=mat([30,32,34]), red=mat([214,52,40]), white=mat([242,242,234]), amber=mat([255,188,44]), dim=mat([150,104,30]);
  const plank=mat([186,146,98]), timber=mat([150,110,70]), timberDark=mat([112,82,54]), rope=mat([86,70,52]);
  const concrete=mat([188,184,172],"ashlar"), stone=mat([214,204,178],"ashlar"), brick=mat([188,108,74],"brick");
  const sand=mat([214,190,142],"earth"), mortar=mat([226,222,208]), glass=mat([150,204,226]);
  const spark=mat([255,226,130]), hot=mat([255,150,52]), glow=mat([255,248,214]), cone=mat([238,112,32]);
  const bright=[mat([224,56,48]),mat([246,246,240]),mat([44,86,190]),mat([255,206,62])];

  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };
  const span=(p,a,b)=>clamp((p-a)/(b-a),0,1);
  const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;

  // A square-section bar from one point to another, at any tilt.
  function beam(mesh,p,q,w,h,material) {
    const dx=q[0]-p[0], dy=q[1]-p[1], dz=q[2]-p[2], length=Math.hypot(dx,dy,dz);
    if(length<1e-4) return;
    const flat=Math.hypot(dx,dy);
    const sx=flat>1e-5?-dy/flat:1, sy=flat>1e-5?dx/flat:0;
    const ux=(-dz*sy)/length, uy=(dz*sx)/length, uz=(dx*sy-dy*sx)/length;
    const corner=(c,a,b)=>[c[0]+sx*a*w/2+ux*b*h/2,c[1]+sy*a*w/2+uy*b*h/2,c[2]+uz*b*h/2];
    const P=[corner(p,-1,-1),corner(p,1,-1),corner(p,1,1),corner(p,-1,1)];
    const Q=[corner(q,-1,-1),corner(q,1,-1),corner(q,1,1),corner(q,-1,1)];
    surface(mesh,[P[2],P[3],Q[3],Q[2]],material,1);
    surface(mesh,[P[0],P[1],Q[1],Q[0]],material,.62);
    surface(mesh,[P[1],P[2],Q[2],Q[1]],material,.82);
    surface(mesh,[P[3],P[0],Q[0],Q[3]],material,.82);
    surface(mesh,[P[3],P[2],P[1],P[0]],material,.72);
    surface(mesh,Q,material,.9);
  }

  // ------------------------------------------------------------------ the yard
  // Where the fence, the stacks and the crane can stand round an object: only
  // on open ground, so nothing is put into a neighbour or into the sea.
  function layout(open,o) {
    const at=(x,y)=>open(Math.floor(x),Math.floor(y));
    const patch=(x,y,r)=>[[0,0],[r,r],[-r,r],[r,-r],[-r,-r]].every(([i,j])=>at(x+i,y+j));
    const x0=o.x-.55, y0=o.y-.55, x1=o.x+o.w+.55, y1=o.y+o.d+.55;
    const posts=[];
    const side=(ax,ay,bx,by)=>{
      const n=Math.max(1,Math.round(Math.hypot(bx-ax,by-ay)/(o.w+o.d>40?1.6:1.05)));
      for(let i=0;i<n;i++) {
        const x=ax+(bx-ax)*i/n, y=ay+(by-ay)*i/n;
        posts.push(at(x,y)?{x,y}:null);
      }
    };
    side(x0,y0,x1,y0); side(x1,y0,x1,y1); side(x1,y1,x0,y1); side(x0,y1,x0,y0);
    const cx=(x0+x1)/2, cy=(y0+y1)/2;
    // Behind the building first, so that the mast never hides it, then
    // further out, and only then in front.
    let crane=null;
    for(const [room,reach] of [[.5,0],[.34,0],[.34,1],[.34,2]]) {
      if(crane) break;
      const spots=[[x1+.7+reach,y0-.7-reach],[x0-.7-reach,y0-.7-reach],[cx,y0-1-reach],[x0-1-reach,cy],[x1+1+reach,cy],
        [x0-.7-reach,y1+.7+reach],[x1+.7+reach,y1+.7+reach],[cx,y1+1.2+reach]];
      crane=spots.map(([x,y])=>({x,y})).find(p=>patch(p.x,p.y,room)) ?? null;
    }
    const stacks=[];
    for(const [x,y] of [[x1+1,y1-.6],[x0+1,y1+1.1],[x1-1,y1+1.1],[x1+1.1,cy],[x0-1,y1-.8],[cx,y1+1.2],[x0+1,y0-1],[x1+1,y0+1]]) {
      if(stacks.length<3 && patch(x,y,.6) && (!crane || Math.hypot(x-crane.x,y-crane.y)>2) &&
        stacks.every(s=>Math.hypot(s.x-x,s.y-y)>1.7)) stacks.push({x,y});
    }
    return {posts,crane,stacks};
  }

  // Red and white barrier boards from post to post, set out one at a time.
  function fence(mesh,posts,shown) {
    const n=Math.floor(posts.length*clamp(shown,0,1)+.001);
    for(let i=0;i<n;i++) {
      const p=posts[i], q=posts[(i+1)%posts.length];
      if(!p) continue;
      box(mesh,p.x,p.y,0,.09,.09,.55,steel);
      box(mesh,p.x,p.y,0,.3,.3,.05,dark);
      if(!q || i+1>=n && n<posts.length) continue;
      // Every few lengths one is a gate, left as a chain.
      const mx=(p.x+q.x)/2, my=(p.y+q.y)/2;
      if(i%11===5) { beam(mesh,[p.x,p.y,.42],[mx,my,.3],.03,.03,dark); beam(mesh,[mx,my,.3],[q.x,q.y,.42],.03,.03,dark); continue; }
      for(const [a,b,m] of [[p,{x:mx,y:my},red],[{x:mx,y:my},q,white]]) beam(mesh,[a.x,a.y,.4],[b.x,b.y,.4],.06,.17,m);
    }
  }
  const trafficCone=(mesh,x,y)=>{
    box(mesh,x,y,0,.34,.34,.05,dark);
    box(mesh,x,y,.05,.22,.22,.16,cone);
    box(mesh,x,y,.21,.16,.16,.12,white);
    box(mesh,x,y,.33,.09,.09,.14,cone);
  };
  // The material waiting to be used: the pile goes down as the walls go up.
  function stack(mesh,x,y,kind,left,seed) {
    box(mesh,x,y,0,1.15,.95,.07,timber);
    const layers=Math.ceil(clamp(left,0,1)*4);
    for(let k=0;k<layers;k++) {
      const z=.07+k*.2;
      if(kind==="stone") for(let i=0;i<4;i++) box(mesh,x-.26+(i%2)*.52,y-.2+(i>>1)*.42,z,.46+noise(i,k,seed)*.04,.36,.19,i%3?stone:concrete);
      else if(kind==="tower") for(let i=0;i<4;i++) box(mesh,x,y-.33+i*.22,z+(k%2)*.02,1.2,.1,.1,i%2?steel:dark);
      else for(let i=0;i<6;i++) box(mesh,x-.34+(i%3)*.34,y-.19+(i/3|0)*.38,z,.3,.34,.18,(i+k)%4?brick:sand);
    }
  }
  function mixer(mesh,x,y,now,calm) {
    const a=calm?0:now*3.2;
    for(const s of [-.3,.3]) beam(mesh,[x+s,y,0],[x,y,.5],.08,.08,dark);
    box(mesh,x,y,0,.8,.45,.06,dark);
    box(mesh,x,y,.38,.62,.56,.34,amber);
    box(mesh,x+.06,y,.72,.44,.42,.18,amber);
    box(mesh,x+.14,y,.9,.26,.26,.05,ink);
    for(let i=0;i<4;i++) {
      const t=a+i*Math.PI/2;
      box(mesh,x+Math.cos(t)*.33,y+Math.sin(t)*.3,.5,.09,.09,.1,dark);
    }
    // A heap of sand with a shovel stuck in it.
    for(let k=0;k<3;k++) box(mesh,x-.95,y+.1,k*.11,.9-k*.26,.8-k*.23,.12,sand);
    beam(mesh,[x-.82,y+.2,.28],[x-.55,y+.36,.9],.05,.05,timber);
    box(mesh,x-.84,y+.19,.18,.2,.14,.16,steel);
  }

  // ------------------------------------------------------------------ scaffold
  // Poles, decks and braces round what stands so far, a lift at a time. `outline`
  // gives the footprint at a height, so a narrow belfry gets a narrow cage.
  function scaffold(mesh,outline,z0,top,pole,board) {
    const LIFT=1.25;
    for(let z=0;z<top-.02;z+=LIFT) {
      const l=outline(z0+Math.min(z+.3,top));
      if(!l) continue;
      const tall=Math.min(LIFT,top-z), x0=l.x0-.22, y0=l.y0-.22, x1=l.x1+.22, y1=l.y1+.22;
      const corners=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
      for(let s=0;s<4;s++) {
        const [ax,ay]=corners[s], [bx,by]=corners[(s+1)%4], length=Math.hypot(bx-ax,by-ay);
        const n=Math.max(1,Math.round(length/(length>12?2.6:1.7)));
        const front=s===1 || s===2;
        // The faces toward the camera are kept open, so the work shows.
        for(let i=0;i<n;i++) {
          if(front && i%2) continue;
          const x=ax+(bx-ax)*i/n, y=ay+(by-ay)*i/n;
          beam(mesh,[x,y,z0+z],[x,y,z0+z+tall+(z+LIFT>=top?.35:0)],.05,.05,pole);
          if(!front && tall>.9 && (i+Math.round(z/LIFT))%2===0)
            beam(mesh,[x,y,z0+z],[ax+(bx-ax)*(i+1)/n,ay+(by-ay)*(i+1)/n,z0+z+tall],.03,.03,pole);
        }
        if(tall>=LIFT-.01) beam(mesh,[ax,ay,z0+z+LIFT],[bx,by,z0+z+LIFT],front?.1:.26,.05,board);
      }
    }
    // The ladder up the near corner.
    const l=outline(z0+.1);
    if(l && top>.6) {
      const x=l.x1+.42, y=l.y1-.3;
      for(const s of [-.16,.16]) beam(mesh,[x,y+s,z0],[x,y+s,z0+top],.05,.05,timber);
      for(let z=.28;z<top;z+=.28) box(mesh,x,y,z0+z,.05,.34,.04,timber);
    }
  }

  // A point a distance `d` round the edge of a rectangle.
  function round(l,d) {
    const w=l.x1-l.x0, h=l.y1-l.y0, all=2*(w+h) || 1;
    let t=(d%all+all)%all;
    if(t<w) return [l.x0+t,l.y1];
    t-=w; if(t<h) return [l.x1,l.y1-t];
    t-=h; if(t<w) return [l.x1-t,l.y0];
    return [l.x0,l.y0+t-w];
  }
  // The course being laid: blocks drop into place one after another along the
  // top of the wall, each still wet with mortar.
  function course(mesh,l,z,t,style,calm) {
    const unit=style==="stone"?.62:.5, all=2*(l.x1-l.x0+l.y1-l.y0);
    const rate=Math.max(4,all/unit/3), head=calm?0:t*rate, m=style==="stone"?stone:style==="tower"?concrete:brick;
    for(let i=0;i<9;i++) {
      const n=Math.floor(head)-i;
      if(n<0) break;
      const [x,y]=round(l,n*unit), fall=i===0?(1-(head%1))**2*1.3:0;
      box(mesh,x,y,z+fall,unit*.82,unit*.82,.2,i%2?m:mortar,i<2?1.15:1);
    }
  }
  // Welders on the steelwork: bursts of sparks that arc and fall.
  function sparks(mesh,l,z,t,seed) {
    const all=2*(l.x1-l.x0+l.y1-l.y0);
    for(let k=0;k<2;k++) {
      const beat=t*1.1+k*.5, n=Math.floor(beat), age=beat-n;
      if(age>.62) continue;
      const [x,y]=round(l,noise(n,k,seed)*all);
      box(mesh,x,y,z+.1,.16,.16,.16,glow,1.3);
      for(let i=0;i<8;i++) {
        const a=noise(i,n,seed+1)*Math.PI*2, v=.5+noise(i,n,seed+2)*1.1, u=age*1.2;
        box(mesh,x+Math.cos(a)*v*u,y+Math.sin(a)*v*u,Math.max(.02,z+.15+1.6*u*noise(i,n,seed+3)-3.2*u*u),.08,.08,.08,i%3?spark:hot,1.3);
      }
    }
  }

  // ------------------------------------------------------------------- cranes
  // What the hook carries, by kind of work.
  const loads={
    bricks(mesh,x,y,z,a) {
      box(mesh,x,y,z,.9,.66,.09,plank,1,a);
      for(let i=-1;i<=1;i++) box(mesh,x+Math.cos(a)*i*.28,y+Math.sin(a)*i*.28,z+.09,.24,.54,.28,brick,1,a);
    },
    block(mesh,x,y,z,a) {
      box(mesh,x,y,z,1.05,.66,.5,stone,1,a);
      for(const i of [-.34,.34]) beam(mesh,[x+Math.cos(a)*i,y+Math.sin(a)*i,z+.5],[x,y,z+.92],.05,.05,ink);
    },
    steel(mesh,x,y,z,a) {
      for(let i=0;i<4;i++) box(mesh,x-Math.sin(a)*(i-1.5)*.15,y+Math.cos(a)*(i-1.5)*.15,z,1.4,.1,.1,i%2?red:steel,1,a);
      for(const i of [-.5,.5]) beam(mesh,[x+Math.cos(a)*i,y+Math.sin(a)*i,z+.1],[x,y,z+.7],.04,.04,ink);
    },
    slab(mesh,x,y,z,a) {
      box(mesh,x,y,z,1.9,1.15,.2,concrete,1,a);
      for(const i of [-.6,.6]) beam(mesh,[x+Math.cos(a)*i,y+Math.sin(a)*i,z+.2],[x,y,z+1],.05,.05,ink);
    },
    panel(mesh,x,y,z,a) {
      box(mesh,x,y,z,2.1,1.25,.09,white,1,a);
      box(mesh,x,y,z+.09,1.9,.08,.05,steel,1,a);
      for(const i of [-.7,.7]) beam(mesh,[x+Math.cos(a)*i,y+Math.sin(a)*i,z+.1],[x,y,z+.95],.05,.05,ink);
    },
    // An open clamshell, and a shut one with its bite of rubble.
    jaws(mesh,x,y,z,a) {
      for(const i of [-.42,.42]) beam(mesh,[x+Math.cos(a)*i,y+Math.sin(a)*i,z],[x,y,z+.7],.18,.18,dark);
      box(mesh,x,y,z+.68,.3,.3,.18,yellow);
    },
    rubble(mesh,x,y,z,a) {
      for(const i of [-.34,.34]) beam(mesh,[x+Math.cos(a)*i,y+Math.sin(a)*i,z+.1],[x,y,z+.75],.18,.18,dark);
      for(let i=0;i<9;i++) box(mesh,x+(noise(i,1,8)-.5)*.75,y+(noise(i,2,8)-.5)*.75,z-.06+noise(i,3,8)*.34,.34,.3,.24,[concrete,brick,dark][i%3],1,i);
      box(mesh,x,y,z+.68,.3,.3,.18,yellow);
    }
  };
  // One swing of the hook, `k` of the way through: down at the stack, up with
  // the load, round, down onto the work, up again and back. `from` and `to` are
  // {x,y,z}; returns where the trolley and hook are and whether it is laden.
  function swing(mast,from,to,safe,k) {
    const a0=Math.atan2(from.y-mast.y,from.x-mast.x), a1=Math.atan2(to.y-mast.y,to.x-mast.x);
    const r0=Math.hypot(from.x-mast.x,from.y-mast.y), r1=Math.hypot(to.x-mast.x,to.y-mast.y);
    const out=smooth(span(k,.27,.56))-smooth(span(k,.82,1));
    const z=k<.12?from.z
      : k<.27?from.z+(safe-from.z)*smooth(span(k,.12,.27))
      : k<.56?safe
      : k<.72?safe+(to.z-safe)*smooth(span(k,.56,.7))
      : k<.82?to.z+(safe-to.z)*smooth(span(k,.73,.82))
      : safe+(from.z-safe)*smooth(span(k,.9,1));
    return {aim:turn(a0,a1,out),run:r0+(r1-r0)*out,z,laden:k>=.11 && k<.71};
  }
  // A steel lattice tower crane. `up` 0..1 puts it together: the mast climbs
  // section by section, then the jib runs out.
  // `footing` false for a crawler, which stands on its own tracks.
  function towerCrane(mesh,x,y,base,tall,reach,hook,up,now,calm,load,footing=true) {
    const mast=tall*clamp(up/.7,0,1), jib=clamp((up-.7)/.3,0,1);
    box(mesh,x,y,base,1.25,1.25,.26,footing?concrete:dark);
    for(const i of [-.22,.22]) for(const j of [-.22,.22]) box(mesh,x+i,y+j,base,.09,.09,Math.max(.05,mast),yellow);
    for(let z=.75;z<mast;z+=.75) {
      box(mesh,x,y,base+z,.54,.54,.06,yellow);
      beam(mesh,[x-.22,y+.22,base+z-.7],[x+.22,y+.22,base+z],.05,.05,deep);
      beam(mesh,[x+.22,y+.22,base+z-.7],[x+.22,y-.22,base+z],.05,.05,deep);
    }
    if(jib<=0) { box(mesh,x,y,base+mast,.66,.66,.3,dark); return; }
    const top=base+tall+.45, aim=hook.aim, c=Math.cos(aim), s=Math.sin(aim);
    const P=(u,z)=>[x+c*u,y+s*u,z];
    box(mesh,x,y,base+tall,.72,.72,.55,yellow);
    box(mesh,x+c*.42,y+s*.42,base+tall+.05,.34,.34,.38,glass,1.1,aim);
    const length=Math.max(1.2,reach*jib);
    // The jib and counter-jib: two chords and a lacing, with the tie bars.
    beam(mesh,P(-2.2,top-.18),P(length,top-.18),.34,.14,yellow);
    beam(mesh,P(0,top+.28),P(length*.96,top+.02),.12,.12,yellow);
    for(let u=.4;u<length-.4;u+=.9) {
      beam(mesh,P(u,top-.14),P(u+.45,top+.26-u/length*.22),.06,.06,deep);
      beam(mesh,P(u+.45,top+.26-u/length*.22),P(u+.9,top-.14),.06,.06,deep);
    }
    beam(mesh,P(0,top),P(0,top+1.25),.24,.24,yellow);
    beam(mesh,P(0,top+1.2),P(length*.72,top+.12),.05,.05,steel);
    beam(mesh,P(0,top+1.2),P(-2,top),.05,.05,steel);
    beam(mesh,P(-2.35,top-.34),P(-1.45,top-.34),.72,.5,concrete);
    box(mesh,x,y,top+1.25,.18,.18,.14,calm || Math.floor(now*2)%2?red:dim,1.2);
    if(jib<1) return;
    const run=clamp(hook.run,.7,length-.15), hx=x+c*run, hy=y+s*run, hz=Math.min(top-.7,hook.z);
    box(mesh,hx,hy,top-.34,.44,.34,.16,dark,1,aim);
    for(const n of [-.07,.07]) beam(mesh,[hx-s*n,hy+c*n,top-.3],[hx-s*n,hy+c*n,hz+.66],.035,.035,ink);
    box(mesh,hx,hy,hz+.6,.2,.2,.18,red);
    if(load) load(mesh,hx,hy,hz-.25,aim);
  }
  // Where there is no room on the ground: a little pole derrick on the wall
  // head, with a winch.
  function derrick(mesh,x,y,base,hook,up,load) {
    const c=Math.cos(hook.aim), s=Math.sin(hook.aim), h=1.9*clamp(up*1.6,0,1);
    for(const [i,j] of [[-.45,-.3],[.3,.45],[.35,-.4]]) beam(mesh,[x+i,y+j,base],[x,y,base+h],.09,.09,timber);
    box(mesh,x,y,base,.4,.4,.3,dark);
    if(up<.6) return;
    const reach=clamp(hook.run,.5,2.6), end=base+h+.55, hx=x+c*reach, hy=y+s*reach;
    beam(mesh,[x,y,base+h*.7],[hx,hy,end],.13,.13,yellow);
    beam(mesh,[x,y,base+h],[hx,hy,end],.03,.03,ink);
    const hz=Math.min(end-.6,Math.max(base+.2,hook.z));
    beam(mesh,[hx,hy,end],[hx,hy,hz+.5],.03,.03,ink);
    if(load) load(mesh,hx,hy,hz-.25,hook.aim);
  }

  // The old way, for churches and walls: a timber mast and boom, worked by a
  // treadwheel that turns as the stone comes up.
  function treadwheel(mesh,x,y,base,tall,hook,up,load,turning) {
    const aim=hook.aim, c=Math.cos(aim), s=Math.sin(aim), side=[-s,c];
    const P=(u,n,z)=>[x+c*u+side[0]*n,y+s*u+side[1]*n,base+z];
    const h=Math.max(.6,tall*clamp(up/.7,0,1));
    beam(mesh,P(-.1,-.62,0),P(0,0,h),.18,.18,timber);
    beam(mesh,P(-.1,.62,0),P(0,0,h),.18,.18,timber);
    beam(mesh,P(-1.6,0,0),P(0,0,h*.92),.14,.14,timberDark);
    for(let z=.9;z<h-.4;z+=1.2) beam(mesh,P(-.1,-.62*(1-z/h),z),P(-.1,.62*(1-z/h),z),.1,.1,timberDark);
    // The wheel.
    const r=.85, spin=turning;
    for(const n of [-.28,.28]) for(let i=0;i<10;i++) {
      const a=spin+i*Math.PI/5, b=a+Math.PI/5;
      beam(mesh,P(-.75+Math.cos(a)*r,n,r+.05+Math.sin(a)*r),P(-.75+Math.cos(b)*r,n,r+.05+Math.sin(b)*r),.11,.11,timber);
      if(i%2===0) beam(mesh,P(-.75,n,r+.05),P(-.75+Math.cos(a)*r,n,r+.05+Math.sin(a)*r),.06,.06,timberDark);
    }
    for(let i=0;i<10;i++) { const a=spin+i*Math.PI/5; beam(mesh,P(-.75+Math.cos(a)*r,-.28,r+.05+Math.sin(a)*r),P(-.75+Math.cos(a)*r,.28,r+.05+Math.sin(a)*r),.07,.05,plank); }
    if(up<.7) return;
    const reach=Math.max(1.2,hook.run*clamp((up-.7)/.3,0,1)), end=h+.5;
    beam(mesh,P(0,0,h*.7),P(reach,0,end),.17,.17,timber);
    beam(mesh,P(0,0,h),P(reach,0,end),.045,.045,rope);
    box(mesh,...P(reach,0,0).slice(0,2),base+end-.12,.22,.22,.22,dark);
    if(up<1) return;
    const [hx,hy]=P(reach,0,0), hz=Math.min(base+end-.8,hook.z);
    beam(mesh,[hx,hy,base+end],[hx,hy,hz+.6],.045,.045,rope);
    if(load) load(mesh,hx,hy,hz-.25,aim);
  }

  // ------------------------------------------------------------------- finale
  // A ring of glints climbing the finished walls, then confetti.
  function sparkle(mesh,x,y,z0,H,r,age,life) {
    const k=age/life, z=z0+H*smooth(Math.min(1,k*1.6));
    if(k<.62) for(let i=0;i<22;i++) {
      const a=i/22*Math.PI*2+age*2.4, s=.08+noise(i,Math.floor(age*9),81)*.12;
      box(mesh,x+Math.cos(a)*r,y+Math.sin(a)*r,z+Math.sin(a*3+age*7)*.22,s,s,s,i%3?glow:spark,1.4);
    }
    if(k>.45) {
      const u=(k-.45)*life;
      for(let i=0;i<46;i++) {
        const a=noise(i,7,83)*Math.PI*2, v=.5+noise(i,8,83)*2.2, vz=2.2+noise(i,9,83)*2.8;
        const pz=z0+H+vz*u-3.1*u*u;
        if(pz<.05) continue;
        box(mesh,x+Math.cos(a)*v*u,y+Math.sin(a)*v*u,pz,.13,.09,.06,bright[i%4],1.2,a+age*6);
      }
    }
  }
  // Fireworks over a finished stadium, in the club's colours.
  function fireworks(mesh,x,y,z0,w,d,age) {
    for(let n=0;n<18;n++) {
      const t=age-n*.5-noise(n,1,87)*.4;
      if(t<0 || t>2.6) continue;
      const fx=x+(noise(n,2,87)-.5)*w*.8, fy=y+(noise(n,3,87)-.5)*d*.8, peak=z0+9+noise(n,4,87)*4, m=bright[n%4===3?1:n%4];
      if(t<.7) {
        const z=z0+1+(peak-z0-1)*smooth(t/.7);
        for(let i=0;i<4;i++) box(mesh,fx,fy,z-i*.5,.2-i*.03,.2-i*.03,.34,i?spark:glow,1.3);
        continue;
      }
      const u=t-.7, r=6*(1-Math.exp(-u*3)), s=.3*(1-u/1.9);
      if(s<=.02) continue;
      for(let i=0;i<48;i++) {
        const a=i*2.39996, h=1-(i+.5)/48*2, ring=Math.sqrt(1-h*h);
        for(const [trail,size] of [[1,s],[.82,s*.6]])
          box(mesh,fx+Math.cos(a)*ring*r*trail,fy+Math.sin(a)*ring*r*trail,peak+h*r*.8*trail-u*u*1.1,size,size,size,i%5?m:glow,1.35);
      }
    }
  }

  return {beam,layout,fence,trafficCone,stack,mixer,scaffold,course,sparks,swing,towerCrane,treadwheel,derrick,loads,sparkle,fireworks,round};
})();
