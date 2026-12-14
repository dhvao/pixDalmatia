"use strict";

// Everything that moves in ancient Pula. Nobody is left in the city: boats ride at
// their moorings and the cats, the only animals, have the streets. Looping things
// are `pieces` rasterised ahead by scenery.js; the cats that wander are drawn like
// any figure; fire, smoke and water are marks laid over the picture each frame.
const PulaLife=(()=>{
  const {noise}=World;
  const {box,surface,lathe}=PulaKit;
  const {turn,right,prism}=PulaArena;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glow=color=>({color,texture:"fine",lit:true});
  const timber=mat([134,88,54]), timberDark=mat([88,56,38]), iron=mat([88,92,102]), bronze=mat([176,132,66]);
  const marble=mat([246,236,214],"ashlar"), rope=mat([190,164,120]), straw=mat([222,190,110]);
  const red=mat([190,50,44]), blue=mat([44,94,166]), saffron=mat([236,178,46]), green=mat([58,132,94]),
    purple=mat([118,52,118]), cream=mat([242,232,206]), white=mat([252,248,238]), black=mat([46,42,46]);
  const dyes=[red,blue,saffron,green,purple];
  const TAU=Math.PI*2;
  const P=PulaPlan;
  const all=type=>P.solid.filter(o=>o.type===type);

  // A looping piece standing at (x,y) with room `reach` round it.
  const loop=(x,y,reach,height,frames,fps,build,more={})=>({bounds:{x0:x-reach,x1:x+reach,y0:y-reach,y1:y+reach,z0:-.6,z1:height},
    frames,fps,build,...more});

  // ---- cloth ------------------------------------------------------------------------
  // An awning sloping from a wall (y0, z0) out to (y1, z1), in two colours.
  function awning(x0,x1,y0,y1,z0,z1,first,second,n=0) {
    return {bounds:{x0:x0-.1,x1:x1+.1,y0:y0-.1,y1:y1+.3,z0:z1-.6,z1:z0+.3},frames:8,fps:5,phase:n,build:(i,count)=>{
      const mesh=[], phase=i/count*TAU, strips=Math.max(3,Math.round((x1-x0)/.55)), w=(x1-x0)/strips;
      for(let k=0;k<strips;k++) {
        const a=x0+k*w, b=a+w, cloth=k%2?second:first;
        const sag=u=>Math.sin(phase+u*1.7)*.085;
        const mid=(y0+y1)/2, zm=(z0+z1)/2-.08+sag(k+.5)*.5;
        surface(mesh,[[a,y0,z0],[b,y0,z0],[b,mid,zm],[a,mid,zm]],cloth);
        surface(mesh,[[a,mid,zm],[b,mid,zm],[b,y1,z1+sag(k+1)],[a,y1,z1+sag(k)]],cloth);
        // The scalloped valance along the front edge.
        box(mesh,a+w/2,y1,z1-.2+sag(k+.5),w*.86,.04,.22,cloth);
        box(mesh,a+w/2,y1,z1-.27+sag(k+.5),w*.42,.04,.09,cloth);
      }
      return mesh;
    }};
  }
  function hanging(x,y,z,width,drop,cloth,n) {
    return loop(x,y,width,z+.2,8,6,(i,count)=>{
      const mesh=[], sway=Math.sin(i/count*TAU+n);
      for(let k=0;k<5;k++) {
        const u=(k+.5)/5-.5;
        box(mesh,x+u*width,y+sway*.05*Math.sin(k*1.3+1),z-drop+Math.sin(i/count*TAU+k*1.1+n)*.05,width/5+.01,.05,drop,cloth);
      }
      box(mesh,x,y,z-.03,width+.04,.07,.06,rope);
      return mesh;
    },{phase:n});
  }
  function banner(x,y,z,cloth,n,drop=1.5) {
    return loop(x,y,.8,z+.3,8,6,(i,count)=>{
      const mesh=[];
      box(mesh,x-.45,y-.06,0,.11,.11,z+.3,timberDark);
      box(mesh,x-.45,y-.06,z+.3,.2,.2,.14,bronze);
      box(mesh,x,y,z,.82,.08,.08,bronze);
      for(let k=0;k<6;k++) {
        const wave=Math.sin(i/count*TAU-k*.8+n)*.07*(k/6);
        box(mesh,x,y+wave,z-(k+1)*drop/6,.66,.05,drop/6+.012,cloth);
        if(k===1 || k===3) box(mesh,x,y+wave+.025,z-(k+1)*drop/6+.05,.3,.04,.12,saffron);
      }
      return mesh;
    },{phase:n});
  }

  // ---- boats -------------------------------------------------------------------------
  // A hull lying along +x (angle turns it), riding a gentle swell.
  function hull(mesh,x,y,angle,length,beam,z,roll,paint,strake) {
    const c=Math.cos(angle), s=Math.sin(angle), rows=12;
    const at=(u,v,h)=>[x+c*u-s*v,y+s*u+c*v,z+h+v*roll];
    const half=u=>beam/2*Math.pow(Math.max(0,1-Math.pow(Math.abs(u)/(length/2),2.6)),.7)+.05;
    const sheer=u=>.55*Math.pow(Math.abs(u)/(length/2),3);
    for(let i=0;i<rows;i++) {
      const u0=-length/2+length*i/rows, u1=u0+length/rows, a=half(u0), b=half(u1), ha=.5+sheer(u0), hb=.5+sheer(u1);
      for(const side of [-1,1]) {
        const skinned=(p)=>side>0?p.slice().reverse():p;
        surface(mesh,skinned([at(u0,side*a*.62,-.28),at(u1,side*b*.62,-.28),at(u1,side*b,hb),at(u0,side*a,ha)]),paint);
        surface(mesh,skinned([at(u0,side*a*1.01,ha-.16),at(u1,side*b*1.01,hb-.16),at(u1,side*b*1.02,hb),at(u0,side*a*1.02,ha)]),strake);
        const [px,py,pz]=at((u0+u1)/2,side*(a+b)/2,(ha+hb)/2);
        box(mesh,px,py,pz,length/rows+.04,.12,.09,timber,1,angle);
      }
      surface(mesh,[at(u0,-a*.93,.3),at(u1,-b*.93,.3),at(u1,b*.93,.3),at(u0,a*.93,.3)],i%2?timber:mat([168,120,76]));
    }
    // The curling stem and stern posts, and a painted eye.
    for(const end of [-1,1]) {
      for(let k=0;k<5;k++) {
        const [px,py,pz]=at(end*(length/2+.05-k*k*.012),0,.3+k*.26);
        box(mesh,px,py,pz,.2,.2,.3,strake,1,angle);
      }
    }
    for(const side of [-1,1]) {
      const [px,py,pz]=at(length*.33,side*(half(length*.33)+.03),.2);
      box(mesh,px,py,pz,.3,.07,.2,white,1,angle);
      box(mesh,px+c*.05-s*side*.03,py+s*.05+c*side*.03,pz+.04,.11,.07,.12,iron,1,angle);
    }
    return at;
  }
  // A moored boat is two pictures that glide together: the hull and spars, drawn
  // once, and her sail and pennant, which stir.
  const moored=[];
  function boat(kind,x,y,angle,n) {
    const big=kind==="merchant", galley=kind==="galley";
    const length=big?8:galley?9:3.6, beam=big?3:galley?2.2:1.5;
    const z=-.18, reach=length/2+1.4, high=big?7.4:galley?5:2.6;
    const paint=big?mat([150,84,52]):galley?mat([168,56,44]):[blue,green,red,saffron][n%4];
    const strake=big||galley?saffron:white;
    // [along, height, width, sail, stripe] of the mast.
    const rig=big?[.4,5.4,3.6,cream,cream]:galley?[-.6,3.4,2.6,white,red]:n%2?null:[.2,2,1.4,cream,cream];
    const c=Math.cos(angle), s=Math.sin(angle);
    const place=(u,v,h)=>[x+c*u-s*v,y+s*u+c*v,z+h];
    function body() {
      const mesh=[];
      const at=hull(mesh,x,y,angle,length,beam,z,0,paint,strake);
      if(rig) {
        const [u,tall,wide]=rig;
        for(let k=0;k<tall;k+=.6) box(mesh,...at(u,0,.3+k),.16,.16,.62,timberDark,1,angle);
        box(mesh,...at(u,0,.3+tall-.25),.14,wide+.3,.14,timber,1,angle);
      }
      if(big) {
        box(mesh,...at(-2.7,0,.32),1.5,1.7,.8,timber,1,angle);
        box(mesh,...at(-2.7,0,1.12),1.8,2,.12,red,1,angle);
        for(const [u,v] of [[1.9,.5],[2.5,-.4],[1.5,-.6]]) lathe(mesh,...at(u,v,.3),[[0,.2],[.3,.3],[.6,.2]],8,mat([190,108,66]));
        for(let k=0;k<3;k++) box(mesh,...at(-.7-k*.5,.55-k*.5,.3),.5,.5,.38,[rope,straw,timber][k],1,angle);
      } else if(galley) {
        // The oars rest, blades just clear of the water.
        for(let k=-5;k<=5;k++) for(const side of [-1,1])
          for(let j=0;j<4;j++) box(mesh,...at(k*.55-j*.05,side*(beam/2+.18+j*.3),.2-j*.1),.11,.32,.07,timber,1,angle);
        for(let k=-4;k<=4;k+=2) for(const side of [-1,1])
          lathe(mesh,...at(k*.55,side*beam*.46,.55),[[0,.2],[.06,.2],[.07,.02]],8,k%4?saffron:red);
      } else {
        for(let k=-2;k<=2;k++) box(mesh,...at(k*.4,0,.3),.12,beam*.8,.08,timberDark,1,angle);
        if(n%2) {
          // A heap of net with its cork floats, and the catch in a basket.
          box(mesh,...at(.6,.1,.3),.7,.6,.2,rope,1,angle);
          for(let k=0;k<5;k++) box(mesh,...at(.35+k*.13,.1+(k%2)*.18,.5),.1,.1,.08,k%2?red:cream,1,angle);
          lathe(mesh,...at(-.6,0,.3),[[0,.2],[.24,.27]],8,straw);
          for(let k=0;k<3;k++) box(mesh,...at(-.68+k*.09,0,.54),.22,.07,.06,mat([160,184,196]),1,angle+k);
        }
      }
      return mesh;
    }
    function cloth(i,count) {
      const mesh=[];
      if(!rig) return mesh;
      const [u,tall,wide,sail,stripe]=rig, p=i/count*TAU;
      // The sail bellies and empties with the breeze.
      for(let row=0;row<6;row++) for(let col=0;col<6;col++) {
        const v=((col+.5)/6-.5)*wide, drop=(row+.5)/6*tall*.55;
        const belly=Math.sin((col+.5)/6*Math.PI)*Math.sin((row+.6)/6.4*Math.PI)*(.42+.16*Math.sin(p-row*.35));
        box(mesh,...place(u+belly,v,.3+tall-.35-drop),.09,wide/6+.02,tall*.55/6+.02,col%2?sail:stripe,1,angle);
      }
      // The pennant streams from the masthead.
      for(let k=0;k<6;k++)
        box(mesh,...place(u,.1+k*.16,.3+tall+.02+Math.sin(p*2-k*.9)*.07*(k/5)),.08,.17,.2-k*.022,red,1,angle);
      return mesh;
    }
    // Swell: she lifts and settles, and swings a little on her warps.
    const shift=time=>{
      const bob=Math.sin(time*1.55+n*2.1)*.11, surge=Math.sin(time*.83+n*1.3)*.09;
      return [c*surge,s*surge,bob];
    };
    const piece={...loop(x,y,reach,high,1,1,body),shift,sortAt:[x,y]};
    breakable(piece,x,y,{size:length,kind:"boat",
      wreck:sinking(x,y,angle,length,beam,big?7.5:galley?5:2.8,()=>[...body(),...cloth(0,24)])});
    moored.push({piece,x,y,length,beam,next:noise(n,6,3)*3});
    if(!rig) return [piece];
    const flying={...loop(x,y,reach,high,24,11,cloth,{phase:n*5}),shift,sortAt:[x+.02,y+.02],
      alpha:()=>piece.broken?0:1};
    return [piece,flying];
  }

  // ---- cats ---------------------------------------------------------------------
  // Four legs, a body and a head, facing `dir` on the ground.
  const coats=[[214,132,62],[88,84,88],[238,232,220],[52,46,48],[168,132,92]].map(c=>mat(c));
  const size={long:.42,wide:.17,leg:.09,body:.16,neck:.06,head:.18};
  const muzzle=mat([232,218,200]);
  function cat(mesh,x,y,z,dir,n,{gait=0,moving=false,lie=false,flick=0,eyes=black,blink=false}={}) {
    const s=size, coat=coats[n%coats.length], [dx,dy]=dir, face=Math.atan2(dy,dx);
    const on=(u,v,h,w,d,t,m)=>box(mesh,x+dx*u-dy*v,y+dy*u+dx*v,z+h,w,d,t,m,1,face);
    const leg=lie?0:s.leg;
    if(!lie) for(const [u,v,k] of [[-.38,-.34,0],[-.38,.34,1],[.38,-.34,1],[.38,.34,0]]) {
      const swing=moving?Math.sin(gait+k*Math.PI)*s.long*.09:0, lift=moving?Math.max(0,Math.cos(gait+k*Math.PI))*s.leg*.2:0;
      on(u*s.long+swing,v*s.wide,lift,.09,.09,s.leg-lift,coat);
    }
    on(0,0,leg,s.long,s.wide,s.body,coat);
    // A round head with a flat face, two tall ears and the eyes.
    const hu=s.long/2+s.head*.3, hz=Math.max(.02,leg+s.body*.5+s.neck);
    on(hu,0,hz,s.head*.8,s.head,s.head*.85,coat);
    on(hu+s.head*.42,0,hz,.04,s.head*.5,s.head*.3,muzzle);
    for(const v of [-1,1]) {
      on(hu-s.head*.1,v*s.head*.34,hz+s.head*.85,.06,.065,.07,coat);
      on(hu-s.head*.1,v*s.head*.38,hz+s.head*.85+.07,.035,.035,.055,coat);
      on(hu+s.head*.4,v*s.head*.25,hz+s.head*.48,.035,.045,blink ? .012 : .05,eyes);
    }
    // The tail stands straight up and curls over at the tip.
    const sway=Math.sin(gait*.5+flick)*.07;
    on(-s.long/2-.03,0,leg+s.body*.55,.08,.065,.07,coat);
    on(-s.long/2-.08,sway*.4,leg+s.body*.55,.06,.06,.26,coat);
    on(-s.long/2-.05,sway,leg+s.body*.55+.24,.11,.055,.06,coat);
  }

  // ---- breaking them ------------------------------------------------------------
  // The moving things that can be broken: {piece, x, y, size, wreck(blast)}. One
  // goes with the thing that holds it up (`owner`), or when a blast reaches it.
  const now=()=>Pula.mood.time;
  const fragile=[], wrecks=[];
  function breakable(piece,x,y,{owner=null,size=1,kind="cloth",wreck=null}={}) {
    piece.broken=null;
    piece.alpha=()=>piece.broken || owner && !Pula.standing(owner) ? 0 : 1;
    fragile.push({piece,x,y,size,kind});
    if(wreck) wrecks.push(...wreck(piece));
    return piece;
  }
  // A piece that plays once after `source` breaks: built only then.
  const once=(source,bounds,frames,fps,build)=>({bounds,frames,lazy:true,build,
    frame:(time,calm)=>calm || !source.broken ? frames-1 : Math.min(frames-1,Math.floor((now()-source.broken.at)*fps)),
    alpha:()=>source.broken && now()-source.broken.at<frames/fps ? 1 : 0});

  // A struck boat heels over and goes under, and leaves her timbers afloat.
  const sinking=(x,y,angle,length,beam,deep,whole)=>piece=>{
    const c=Math.cos(angle), s=Math.sin(angle), frames=18, fps=7, sea=-.36;
    const down=once(piece,{...piece.bounds,z0:-.6},frames,fps,(i,count)=>{
      const k=i/(count-1), roll=k*1.2, pitch=k*.34, drop=k*k*deep, mesh=[];
      const move=([px,py,pz])=>{
        const u=(px-x)*c+(py-y)*s, v=-(px-x)*s+(py-y)*c, h=pz+.18;
        const vv=v*Math.cos(roll)-h*Math.sin(roll), hh=v*Math.sin(roll)+h*Math.cos(roll);
        const uu=u*Math.cos(pitch)-hh*Math.sin(pitch), up=u*Math.sin(pitch)+hh*Math.cos(pitch);
        return [x+c*uu-s*vv,y+s*uu+c*vv,up-.18-drop];
      };
      for(const face of whole()) {
        const vertices=face.vertices.map(move);
        if(vertices.every(v=>v[2]<sea)) continue;
        for(const v of vertices) v[2]=Math.max(v[2],sea);
        mesh.push({...face,vertices});
      }
      // White water where the sea closes over her.
      for(let n=0;n<14;n++) {
        const u=(noise(n,i,31)-.5)*length, v=(noise(n,i,32)-.5)*(beam+1.4*k);
        box(mesh,x+c*u-s*v,y+s*u+c*v,sea,.3+noise(n,i,33)*.3,.3,.04+.14*Math.sin(Math.PI*k)*noise(n,i,34),white,1,angle);
      }
      return mesh;
    });
    const afloat={bounds:{...piece.bounds,z0:-.6,z1:.5},frames:8,fps:4,build:(i,count)=>{
      const mesh=[], p=i/count*TAU;
      for(let n=0;n<Math.round(length*1.6);n++) {
        const u=(noise(n,1,35)-.5)*length*1.1, v=(noise(n,2,35)-.5)*beam*1.8, bob=Math.sin(p+n)*.04;
        box(mesh,x+c*u-s*v,y+s*u+c*v,-.34+bob,.3+noise(n,3,35)*.8,.14,.09,n%3?timber:timberDark,1,angle+noise(n,4,35)*3);
        if(n%5===2) lathe(mesh,x+c*u-s*v+.3,y+s*u+c*v,-.4+bob,[[0,.2],[.3,.24],[.34,.05]],7,mat([190,108,66]));
      }
      return mesh;
    },alpha:()=>piece.broken && now()-piece.broken.at>1.6 ? 1 : 0,lazy:true};
    return [down,afloat];
  };
  // A cat blown off its perch lands running, away from the noise.
  const dashing=(x,y,z,n)=>piece=>[once(piece,{x0:x-7,x1:x+7,y0:y-7,y1:y+7,z0:0,z1:z+1.6},14,9,(i,count)=>{
    const mesh=[], from=piece.broken, k=i/(count-1);
    let dx=x-(from?.x ?? x-1), dy=y-(from?.y ?? y);
    const l=Math.hypot(dx,dy) || 1;
    dx/=l; dy/=l;
    const ground=Pula.elevation(x+dx*k*5,y+dy*k*5)+.07;
    cat(mesh,x+dx*k*5,y+dy*k*5,Math.max(ground,z*(1-k*3))+Math.abs(Math.sin(k*11))*.28,[dx,dy],n,{gait:i*2.2,moving:true});
    return mesh;
  })];
  // Breaks what a blast at x,y reaches. Returns what went: {x,y,kind,size}.
  function blast(x,y,reach=3.2) {
    const broken=[];
    for(const thing of fragile) {
      if(thing.piece.broken || Math.hypot(x-thing.x,y-thing.y)>reach+thing.size*.5) continue;
      thing.piece.broken={at:now(),x,y};
      broken.push(thing);
    }
    // The cats about take to their heels.
    for(const w of walkers) if(Math.hypot(x-w.x,y-w.y)<reach+5) w.fled ??= now();
    return broken;
  }
  function repair() {
    for(const thing of fragile) thing.piece.broken=null;
    for(const w of walkers) w.fled=null;
  }

  // ---- what stays put and stirs -----------------------------------------------------
  const work=[];
  // Cats asleep on the benches and by the stalls, a tail twitching.
  all("bench").forEach((b,n)=>{
    if(n%2) return;
    const x=b.x+b.w/2, y=b.y+b.d/2, z=P.elevation(x,y)+.46;
    work.push(breakable(loop(x,y,1,z+.6,8,3,i=>{
      const mesh=[];
      cat(mesh,x,y,z,[1,0],n+1,{lie:true,flick:i<3?i*1.8:0});
      return mesh;
    },{phase:n}),x,y,{owner:b,kind:"cat",wreck:dashing(x,y,z,n+1)}));
  });
  // Loads left swinging from the cranes.
  const load=(x,y,top,low,n,cargo,owner)=>work.push(breakable(loop(x,y,1.4,top+.5,16,5,(i,count)=>{
    const mesh=[], sway=Math.sin(i/count*TAU+n)*.18, z=low+Math.sin(i/count*TAU*2+n)*.05;
    for(let q=z+.65;q<top;q+=.22) box(mesh,x+sway*(top-q)/(top-z),y,q,.07,.07,.23,rope);
    box(mesh,x+sway,y,z,.8,.65,.55,cargo);
    box(mesh,x+sway,y,z+.55,.3,.3,.1,rope);
    return mesh;
  },{phase:n}),x,y,{owner,kind:"timber"}));
  all("treadCrane").forEach((c,n)=>load(c.x+1.5+2.5,c.y+1.5+.45,5.4,1.6,n,marble,c));
  all("portCrane").forEach((c,n)=>load(c.x+1.5,c.y+1.5+2.6,4.5,1.3,n*3+1,straw,c));
  // Washing and dyed cloth on the lines.
  const line=(x0,x1,y,colors,n)=>{
    work.push(breakable(loop((x0+x1)/2,y,(x1-x0)/2+.4,2.4,1,1,()=>{
      const mesh=[];
      for(const x of [x0,x1]) box(mesh,x,y,0,.13,.13,2.12,timberDark);
      box(mesh,(x0+x1)/2,y,2.02,x1-x0,.04,.04,rope);
      return mesh;
    }),(x0+x1)/2,y,{size:x1-x0,kind:"timber"}));
    const w=(x1-x0-.3)/colors.length;
    colors.forEach((cloth,i)=>work.push(breakable(hanging(x0+.15+w*(i+.5),y+.02,2.02,w*.86,1.05+(i%3)*.08,cloth,n+i),
      x0+.15+w*(i+.5),y,{size:x1-x0})));
  };
  line(113.4,117.8,174.4,[red,saffron,blue,purple],3);
  line(108.4,113,176.6,[green,red,saffron],9);
  line(122.5,128.5,169.6,[white,cream,white,white,cream],5);
  line(61.5,65.5,168.6,[blue,white,red],7);
  // ---- cloth over the empty stalls and doors, and banners ------------------------
  const cloths=[];
  all("workshopHouse").forEach((o,n)=>{
    const front=o.y+o.d, right=o.x+Math.min(4,o.w*.45);
    cloths.push(breakable(awning(o.x+.4,right,front-.05,front+1.3,2.05,1.68,dyes[n%5],cream,n),(o.x+.4+right)/2,front+.6,{owner:o}));
  });
  for(const [type,colors,high] of [["fishStall",[blue,red],2],["forumStall",[red,saffron,blue],2.05]])
    all(type).forEach((o,n)=>cloths.push(breakable(awning(o.x-.15,o.x+o.w+.15,o.y,o.y+o.d+.15,high,high-.3,colors[n%colors.length],cream,n+4),
      o.x+o.w/2,o.y+o.d/2,{owner:o})));
  [[61,106.4,4,0],[75.6,106.4,4,0],[61,126,4,1],[75.6,126,4,1],[99,121.5,4.2,0],[109.8,121.5,4.2,0],
    [128,73.4,4,1],[136.6,73.4,4,1],[51.4,104,3.4,2],[51.4,130,3.4,2]]
    .forEach(([x,y,z,k],n)=>{
      const rise=P.elevation(x,y);
      const flag=banner(x,y,z+rise,[red,purple,blue][k],n);
      flag.bounds.z0=rise;
      cloths.push(breakable(flag,x,y,{kind:"timber"}));
    });

  // ---- boats ---------------------------------------------------------------------
  const boats=[
    // In the harbour, off the quay.
    boat("merchant",40,105.6,0,1),boat("galley",38,122.2,.02,2),boat("fishing",44,101,.1,0),boat("fishing",45,103.6,-.1,3),
    boat("fishing",43,131.8,-.08,5),boat("fishing",45.5,142.4,.35,7),boat("merchant",33,134,.35,6),
    // Riding at anchor across the bay.
    boat("galley",74,48,.5,4),boat("merchant",61,41,-.3,8),boat("fishing",85,52,.9,9),boat("fishing",62,66,-.7,11),
    boat("fishing",44,44,.4,13),boat("fishing",24,112,1.2,15),boat("fishing",45,156,-.2,17),boat("merchant",22,62,1.1,10)
  ].flat();
  // A waterwheel lifts water by the spring house.
  const wheel=(()=>{
    const cx=176.4, cy=122;
    const piece=loop(cx,cy,2.6,3.2,16,7,(i,count)=>{
      const mesh=[], a=i/count*TAU/8, cz=1.35;
      const at=(k,r,d)=>[cx+Math.cos(k)*r*.78+.626*d,cy-Math.cos(k)*r*.626+.78*d,cz+Math.sin(k)*r];
      for(let k=0;k<28;k++) box(mesh,...at(k*TAU/28+a,1.3,0),.2,.36,.16,timber,1,turn);
      for(let k=0;k<8;k++) {
        for(let j=1;j<5;j++) box(mesh,...at(k*TAU/8+a,j*.26,0),.12,.12,.12,timberDark,1,turn);
        box(mesh,...at(k*TAU/8+a+.2,1.42,0),.3,.4,.24,iron,1,turn);
      }
      box(mesh,...at(0,0,.1),.3,.5,.3,iron,1,turn);
      for(const d of [-.4,.4]) box(mesh,cx+.626*d,cy+.78*d,0,.16,.16,1.35,timberDark,1,turn);
      return mesh;
    });
    return piece;
  })();

  breakable(wheel,176.4,122,{size:2.6,kind:"timber"});
  const list=[...cloths,...boats,...work,...wrecks,wheel];
  const pieces=()=>list;

  // ---- cats that wander ------------------------------------------------------
  // Each goes to and fro between two places, and stops now and then. The way
  // between them is found once, the same way the hero's is, so that no animal
  // walks through a wall.
  const ground=(x,y)=>"pqyrdk".includes(Pula.tile(x,y));
  const settle=([x,y])=>{
    const cx=Math.floor(x), cy=Math.floor(y);
    for(let r=0;r<8;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++)
      if(Math.max(Math.abs(dx),Math.abs(dy))===r && ground(cx+dx,cy+dy) && P.arena.out(cx+dx+.5,cy+dy+.5)>P.arena.outer+1)
        return [cx+dx+.5,cy+dy+.5];
    return null;
  };
  const ways=[
    [P.hill.point(31.7,2.7),P.hill.point(31.7,3.5)],[P.hill.point(24.4,1.2),P.hill.point(24.4,2.1)],
    [P.hill.point(15.1,-1.2),P.hill.point(15.1,-.2)],[P.hill.point(31.7,-1.6),P.hill.point(31.7,-.9)],
    [[63,119],[73,111]],[[55,104],[55,123]],[P.hill.point(24.4,-2.6),P.hill.point(24.4,-1.9)]
  ];

  // A cat going to and fro between the tiles `a` and `b` of `area`, the way found
  // once. Null where there is no way. Split's cats use this too (split-life.js).
  function beat(area,a,b,n) {
    const found=a && b && area.route({x:a[0],y:a[1]},Math.floor(b[0]),Math.floor(b[1]));
    if(!found?.length) return null;
    const points=[a,...found.map(p=>[p.x,p.y])];
    // Only the corners of the way are kept.
    const corners=points.filter(([x,y],i)=>{
      if(i===0 || i===points.length-1) return true;
      const [px,py]=points[i-1], [qx,qy]=points[i+1];
      return Math.abs((x-px)*(qy-y)-(y-py)*(qx-x))>.001;
    });
    const legs=corners.slice(1).map((p,i)=>({from:corners[i],to:p,length:Math.hypot(p[0]-corners[i][0],p[1]-corners[i][1])}));
    return {citizen:true,kind:"cat",n,legs,length:legs.reduce((s,l)=>s+l.length,0),speed:.85,offset:noise(n,2,77)*200,
      // Seconds walking, then seconds standing still.
      go:3+noise(n,3,77)*5,rest:2+noise(n,4,77)*6,x:a[0],y:a[1],fall:.46,dir:[1,0],gait:0,moving:false,pause:0};
  }
  // Moves `cats` to where they are at `time`. `clock` times the fright of a blast.
  function stroll(cats,time,clock=time) {
    for(const w of cats) {
      const cycle=w.go+w.rest, t=time+w.offset, done=Math.floor(t/cycle), into=t-done*cycle;
      w.moving=into<w.go && time>0;
      w.pause=w.moving?0:Math.max(0,into-w.go);
      const total=w.length*2;
      // Startled: three seconds of flat-out running.
      const fled=w.fled===null || w.fled===undefined ? 0 : Math.min(3,clock-w.fled);
      if(fled>0 && fled<3) { w.moving=true; w.pause=0; }
      let along=((done*w.go+Math.min(into,w.go))*w.speed+fled*3)%total;
      const back=along>w.length;
      if(back) along=total-along;
      let leg=w.legs[0];
      for(const next of w.legs) { leg=next; if(along<=next.length) break; along-=next.length; }
      const k=Math.min(1,along/leg.length);
      w.x=leg.from[0]+(leg.to[0]-leg.from[0])*k; w.y=leg.from[1]+(leg.to[1]-leg.from[1])*k;
      const sign=back?-1:1;
      w.dir=[(leg.to[0]-leg.from[0])/leg.length*sign,(leg.to[1]-leg.from[1])/leg.length*sign];
      w.gait=((done*w.go+Math.min(into,w.go))*w.speed+fled*3)*11;
    }
    return cats;
  }
  const walkers=ways.flatMap(([from,to],n)=>beat(Pula,settle(from),settle(to),n*7+3) ?? []);
  const walk=time=>stroll(walkers,time,Pula.mood.time);
  function actorModel(w) {
    const mesh=[];
    cat(mesh,w.x,w.y,.05,w.dir,w.n,{gait:w.gait,moving:w.moving,flick:w.pause*3});
    return mesh;
  }

  // ---- fire, smoke and water -----------------------------------------------------
  // tools: {sign(x,y,z,glyph,rgb), onScreen(x,y,margin)}
  // What a smoke or a fountain belongs to: the building on that spot.
  const holder=(x,y)=>Pula.props.find(o=>!o.helper && !["tuft","flowers","rampart"].includes(o.type) &&
    x>=o.x && x<o.x+o.w && y>=o.y && y<o.y+o.d) ?? null;
  const smokes=[];
  const middle=o=>[o.x+o.w/2,o.y+o.d/2];
  for(const [type,dx,dy,z] of [["oven",-.5,-.6,2.6],["kiln",0,0,2.6],["forge",-.3,-.55,4.3],["glassFurnace",0,0,2.7],
    ["altar",0,0,1.4],["lighthouse",0,0,9.4]])
    for(const o of all(type)) { const [x,y]=middle(o); smokes.push([x+dx,y+dy,z+o.z,o]); }
  for(const o of all("bathHouse")) smokes.push([o.x+3.7,o.y+3.9,4.4,o],[o.x+o.w-2.9,o.y+4.5,3.6,o]);
  // Kitchen fires still burning in some of the houses.
  all("house").forEach(o=>{
    if(noise(o.seed,7,57)<=.6 || o.seed%4) return;
    const [x,y]=middle(o), u=-o.w*.28, v=-o.d*.18, c=Math.cos(o.angle), s=Math.sin(o.angle);
    smokes.push([x+u*c-v*s,y+u*s+v*c,o.z+(o.variant?2.8:1.9),o]);
  });
  const spouts=[[68,114,2.62,1.5],[73,144.5,1.75,.9],[142.5,117.5,1.75,.9],[106.5,77.1,.62,.5]];
  const surf=[];
  P.shores.forEach((list,k)=>list.forEach((p,i)=>{
    if(i%2 || p.quay || P.veil(p.x,p.y)>PulaClouds.clear) return;
    const out=Math.max(.05,2.3*p.beach-.05)+.5;
    surf.push([p.x+p.nx*out,p.y+p.ny*out,noise(i,k+1,88)*TAU]);
  }));
  function effects({sign,onScreen},time,calm,{ignite=1,flames}) {
    const t=calm?0:time;
    let lit=0;
    const arena=flames.filter(f=>f.arena).length;
    flames.forEach((f,i)=>{
      // In the Arena the torches take light one after another.
      if(f.arena && lit++>=Math.round(ignite*arena)) return;
      if(!onScreen(f.x,f.y,3)) return;
      for(let n=0;n<7;n++) {
        const k=calm?n/7:(t*1.25+n*.163+i*.37)%1;
        sign(f.x+Math.sin(n*2.4+t*3+i)*.18*(1-k),f.y+.03,f.z+k*.78,k<.45?"*":k<.75?"+":".",
          k<.3?0xfff0a0:k<.65?0xffa83c:0xd8542c);
      }
    });
    // Rings slip out from under the hulls as they rise and fall.
    if(!calm) for(const b of moored) {
      if(b.piece.broken || time<b.next && b.next-time<6 || !onScreen(b.x,b.y,8)) continue;
      b.next=time+3.4+noise(Math.floor(time),Math.floor(b.x),5);
      Sailing.waves.ring(Pula,b.x,b.y,{rx:b.length*.46,ry:b.beam*.6,speed:.55,life:3.2,crests:1,strength:.55});
    }
    const gone=thing=>thing && !Pula.standing(thing);
    smokes.forEach(([x,y,z,owner],i)=>{
      if(gone(owner) || !onScreen(x,y,8)) return;
      for(let n=0;n<9;n++) {
        const k=calm?n/9:(t*.16+n/9+i*.31)%1;
        sign(x+k*k*1.7+Math.sin(n*1.7+t*.8+i)*.24*k,y-k*.8,z+k*2.9,k<.3?"o":k<.65?"0":".",
          k<.35?0xcfc2b4:k<.7?0xa9a2a6:0x817e8e);
      }
    });
    for(const [x,y,z,reach] of spouts) {
      if(gone(holder(x,y)) || !onScreen(x,y,4)) continue;
      for(let jet=0;jet<7;jet++) {
        const a=jet*TAU/7+.3;
        for(let n=0;n<5;n++) {
          const k=calm?(n+.5)/5:(t*.9+n/5+jet*.13)%1;
          sign(x+Math.cos(a)*reach*k,y+Math.sin(a)*reach*k,z+k*(.55-k*1.45),k<.5?"'":k<.85?".":"~",n%2?0xdff6ff:0x9fd4e6);
        }
      }
    }
    // Water pouring at the nymphaeum and from the spring into the aqueduct.
    for(const [x,y,z,drop] of [[113.4,77.7,2,1.4],[116,77.7,2,1.4],[118.6,77.7,2,1.4],[180,118.2,1.8,1.3],[177.6,117.6,3.6,.9]]) {
      if(gone(holder(x,y)) || !onScreen(x,y,4)) continue;
      for(let n=0;n<8;n++) {
        const k=calm?n/8:(t*1.4+n*.173)%1;
        sign(x+noise(n,1,3)*.25,y+noise(n,2,3)*.2,z-k*drop,k<.7?"|":"~",n%3?0x9fd4e6:0xe6fbff);
      }
    }
    // Steam off the warm pool.
    if(!gone(holder(103,151)) && onScreen(103,151,9)) for(let n=0;n<22;n++) {
      const k=calm?n/22:(t*.14+n*.137)%1;
      sign(100+noise(n,4,9)*6+Math.sin(t*.7+n)*.4,148+noise(n,5,9)*6,.25+k*2,k<.5?"~":".",k<.4?0xe4f2f2:0xb8c4cc);
    }
    // The surf breathing in and out. (The sea has its own glints.)
    for(const [x,y,n] of surf) {
      if(!onScreen(x,y,1)) continue;
      const k=calm?.5:Math.sin(t*1.3+n);
      if(k>.1) sign(x,y,-.3,k>.75?"=":k>.45?"~":"-",k>.75?0xf2fcf8:0xb4dcd8);
    }
  }

  return {pieces,walk,walkers,beat,stroll,actorModel,cat,effects,blast,repair,fragile};
})();
