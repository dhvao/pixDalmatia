// Anubis, the great furball the palace cats pile into, the waking statues and
// the light of the seal.
const Devourer=(()=>{
  const {noise}=World;
  // Tiles. `mark` is where the hero is thrown back to, in the foreground.
  const spot={x:41.5,y:30.5}, mark={x:46.1,y:35.4}, facing=-.48;
  // The tiles it fills once it has formed.
  const footprint=[];
  for(let y=29;y<=31;y++) for(let x=40;x<=42;x++) if(x===41 || y===30) footprint.push([x,y]);
  // What the camera must hold: screen tiles round its foot (right +, down +).
  const frame={left:-2.3,right:2.3,top:-4.4,bottom:1};

  // ---- timeline, in seconds from the turn of the key -----------------------
  const beats={dark:.12,crack:.5,pour:1.1,gather:2.9,form:3.42,burst:4.08,eyes:4.15,
    command:4.38,grip:4.59,step:5.01,release:5.36,end:5.7};
  const calmEnd=1.8;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const smooth=k=>k*k*(3-2*k);
  const ramp=(t,from,to)=>smooth(clamp((t-from)/(to-from)));
  const mix=(a,b,k)=>a+(b-a)*k;
  const mix3=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));

  // Every moving channel of the entrance, as a pure function of `t`, so a replay
  // or a seek always shows the same picture. t ≥ beats.end is the formed monster.
  function pose(t) {
    return {t,
      // 0 → 1 as the cats merge into one body.
      form:ramp(t,beats.form,beats.burst),
      eyes:ramp(t,beats.eyes,beats.eyes+.21),
      flare:Math.sin(Math.PI*clamp((t-beats.eyes)/.9)),
      // Anubis calls the statues awake.
      maw:Math.sin(Math.PI*clamp((t-beats.command)/1.05)),
      // The square goes dark, then only half lifts again.
      gloom:.58*ramp(t,beats.dark,beats.crack+.6)-.34*ramp(t,beats.release,beats.end)};
  }

  // What the two statues are doing at `t`.
  function statuePose(t) {
    return {
      grip:ramp(t,beats.grip,beats.grip+.36),
      step:ramp(t,beats.step,beats.step+.43),
      paw:ramp(t,beats.grip+.06,beats.grip+.36),
      head:ramp(t,beats.step,beats.step+.49),
      alert:t>=beats.grip
    };
  }

  // ---- the two statues --------------------------------------------------------
  const grgurRest={x:37.5,y:34.5}, grgurGround={x:38.6,y:35.6}, sphinxRest={x:45.5,y:27};
  function statues() {
    return [
      {statue:"grgur",name:"Grgur Ninski",x:grgurRest.x,y:grgurRest.y,angle:-.38,large:true,fall:.46,labelHeight:8.1,
        dormant:true,alert:false,awakening:0,release:0,wind:null,leave:0,grip:0},
      {statue:"sphinx",name:"Peristil Sphinx",x:sphinxRest.x,y:sphinxRest.y,angle:0,large:true,fall:.46,labelHeight:3.1,
        dormant:true,alert:false,rise:0,gait:0,pace:0,head:0,paw:0,wind:null,pounce:null}
    ];
  }
  function stepStatues([grgur,sphinx],t) {
    const s=statuePose(t), still=t<beats.grip;
    Object.assign(grgur,{dormant:still,alert:s.alert,grip:s.grip,leave:s.step,
      x:mix(grgurRest.x,grgurGround.x,s.step),y:mix(grgurRest.y,grgurGround.y,s.step),
      awakening:s.step>0 && s.step<1 ? .85*(1-s.step) : 0});
    Object.assign(sphinx,{dormant:still,alert:s.head>.35,paw:s.paw,head:s.head});
  }

  const glowColor=[80,255,210];
  // Where each stray sits in the heap they pile into before the monster swells
  // out of it.
  function heap(i,count) {
    const angle=i*2.4, layer=i/count, radius=1.03*Math.sqrt(1-layer);
    return {dx:radius*Math.cos(angle),dy:radius*Math.sin(angle),height:layer*1.76};
  }
  // ---- the body -------------------------------------------------------------
  // One huge round furball in the shape of a ghost: a dome with ears, a belly,
  // and a ragged hem that hangs just over the paving. Local coordinates are
  // x to its left and right, y forward, z up.
  const TAU=Math.PI*2, deep=.88;
  // Height and half-width, from the hem to the crown.
  const profile=[[.16,1.6],[.45,1.46],[.85,1.32],[1.3,1.43],[1.8,1.54],[2.4,1.53],
    [2.95,1.39],[3.38,1.11],[3.68,.74],[3.85,.37],[3.91,0]];
  function girth(z) {
    let i=1;
    while(i<profile.length-1 && profile[i][0]<z) i++;
    const [z0,r0]=profile[i-1], [z1,r1]=profile[i];
    return mix(r0,r1,clamp((z-z0)/(z1-z0)));
  }
  // Fur: `strand` is the way the hair lies, which the painter draws.
  const fur=(color,strand)=>({color,texture:"fine",sculpture:true,fur:strand});
  const coat=color=>["\\","|","/"].map(strand=>fur(color,strand));
  const smoke=coat([112,100,122]), stripe=coat([66,54,76]), ginger=coat([232,138,58]),
    cream=coat([244,232,212]), rosy=coat([232,136,148]);
  const paint=(color,lit=false)=>({color,texture:"fine",sculpture:true,lit});
  const ink=paint([38,20,34]), throat=paint([98,26,56]), tongue=paint([224,92,118]),
    fang=paint([255,246,226],true), gold=paint([246,190,82]), whisker=paint([250,244,232],true),
    nose=paint([238,122,140]);
  const irises=[paint([58,100,96],true),paint([80,190,160],true),paint([168,255,226],true)];
  // The coats of the strays it is made of: orange patches, a cream bib, and
  // tabby stripes over the smoky back and crown.
  const patches=[[-.9,.5,2.95,.78],[1.3,.45,1.5,.66],[-1.25,-.2,.9,.6],[.55,-1,2.6,.85]];
  function hide(x,y,z) {
    const ragged=.09*Math.sin(x*9+z*4)+.07*Math.sin(z*11-y*7);
    if(y>0 && (x/.72)**2+((z-1.12)/.8)**2+ragged<1) return cream;
    for(const [px,py,pz,r] of patches)
      if(Math.hypot(x-px,y-py,z-pz)+ragged<r) return Math.sin(z*10+x*3)>.8 ? stripe : ginger;
    // The tabby's M on the brow, then bands down the back and flanks.
    if(z>2.9 && y>0 && Math.abs(x)<.62 && Math.abs(Math.abs(x)-.3-.16*Math.sin((z-2.9)*9))<.09) return stripe;
    if((y<.45 || Math.abs(x)>1.05) && Math.sin(z*7.5+Math.abs(x)*2.2)>.72) return stripe;
    return smoke;
  }

  function model(p,now,{calm=false,place={...spot,facing},act={},pack=SplitLife.cats}={}) {
    const mesh=[], glows=[];
    if(!p.form) return {mesh,glows,raised:null};
    const t=calm?0:now;
    const {pace=0,gait=0,swing=0,smash=0,spread=0,raise=0,lean=0}=act;
    const jaw=clamp(Math.max(p.maw,act.maw || 0),0,1.45);
    const c=Math.cos(place.facing), s=Math.sin(place.facing);
    function world(x,y,z) {
      const forward=y+lean*.16*Math.max(0,z-1.1);
      return [place.x+x*c-forward*s,place.y+x*s+forward*c,Math.max(0,z)];
    }
    // It swells out of the heap with a wobble, then breathes like jelly,
    // floats a little and squashes down behind a blow.
    const k=p.form;
    const grow=k<1 ? .3+.7*ramp(k,0,.8)+.09*Math.sin(Math.PI*clamp((k-.55)/.45)) : 1;
    const tall=1+.03*Math.sin(2.7*t)+.02*Math.sin(gait*6)*pace+.1*raise-.17*smash;
    const wide=1/Math.sqrt(tall);
    const float=.16+.09*Math.sin(1.9*t)-.16*smash;
    const put=([x,y,z])=>world(x*wide*grow,y*wide*grow,(z*tall+float)*grow);
    // A face laid on by hand, lit from the side it looks towards.
    const flat=(points,m,normal=[0,1,0],thin=false)=>{
      const [nx,ny,nz]=normal, d=Math.hypot(nx,ny,nz) || 1;
      const wx=(nx*c-ny*s)/d, wy=(nx*s+ny*c)/d, wz=nz/d;
      if(!thin && wx*World.axisY*World.rise+wy*World.axisX*World.rise+wz*World.slope<-.3) return;
      const vertices=points.map(put);
      if(vertices.length===3) vertices.push(vertices[2]);
      mesh.push({vertices,material:m,light:m.lit?1:clamp(.63-.26*wx+.46*wy+.45*wz,.3,1.25),upward:false,edge:"/"});
    };
    // Bristling: the fur stands on end when it rears, spreads or screams.
    const bristle=clamp(Math.max(raise,spread*.8,jaw*.5));
    // One lock of fur, lying down the body and standing a little off it.
    function lock(at,normal,m,length,width,seed,hang=.75) {
      const [nx,ny,nz]=normal, d=Math.hypot(nx,ny) || 1;
      const side=[-ny/d*width,nx/d*width,0];
      const sway=Math.sin(t*3.1+seed)*.035;
      const out=length*(.6+.55*bristle), down=length*hang*(1-.7*bristle);
      const tip=[at[0]+nx*out+side[0]*sway*6,at[1]+ny*out+side[1]*sway*6,at[2]+nz*out-down+sway];
      flat([[at[0]-side[0],at[1]-side[1],at[2]],[at[0]+side[0],at[1]+side[1],at[2]],tip],m,normal,true);
    }
    const strandOf=x=>x<-.3?0:x>.3?2:1;

    // ---- the dome and its hem ----
    const sides=48, rows=26;
    const hem=a=>.03+.66*Math.pow(.5-.5*Math.cos(a*8+Math.sin(a*2)*1.1+t*1.8),.6);
    function skin(i,j) {
      const a=(i%sides)*TAU/sides, h=j/rows, level=mix(.16,3.91,h);
      const flare=1+.06*Math.max(0,1-h*5)*(1+Math.sin(a*5-t*2.4));
      const r=girth(level)*flare*(1+.018*Math.sin(a*7+level*5)*(1-h));
      const low=Math.max(0,1-j/7);
      const drift=Math.sin(t*2.2+level*2.6)*.09*Math.max(0,1-level/1.8)*(1+pace);
      return [Math.cos(a)*r+drift,Math.sin(a)*r*deep,level+(hem(a)-.16)*low];
    }
    for(let j=0;j<rows;j++) for(let i=0;i<sides;i++) {
      const quad=[skin(i,j),skin(i+1,j),skin(i+1,j+1),skin(i,j+1)];
      const [x,y,z]=quad[0].map((v,n)=>(v+quad[2][n])/2);
      World.surface(mesh,quad.map(put),hide(x,y,z)[strandOf(x)]);
    }
    // ---- shaggy all over ----
    for(let n=0;n<420;n++) {
      const h=(n+.5)/420, z=.85+2.95*h, a=n*2.39996, r=girth(z);
      const at=[Math.cos(a)*r,Math.sin(a)*r*deep,z];
      // The face stays clear.
      if(at[1]>0 && (at[0]/1.04)**2+((z-2.05)/1.12)**2<1) continue;
      const slope=(girth(z-.12)-girth(z+.12))/.24;
      lock(at,[Math.cos(a),Math.sin(a)/deep,slope],hide(...at)[strandOf(at[0])],
        .17+.13*noise(n,3,71),.11+.05*noise(n,4,71),n);
    }
    // The long wisps of the hem, curling like a ghost's sheet.
    for(let n=0;n<26;n++) {
      const a=n*TAU/26+.1, z=hem(a)+.3, r=girth(z);
      const at=[Math.cos(a)*r,Math.sin(a)*r*deep,z];
      lock(at,[Math.cos(a),Math.sin(a),0],hide(...at)[strandOf(at[0])],.22+.2*noise(n,5,71),.17,n,1.35);
    }

    // ---- round things: cheeks, paws ----
    function puff([cx,cy,cz],rx,ry,rz,m,around=10,up=6) {
      const at=(i,j)=>{
        const a=i*TAU/around, b=-Math.PI/2+j*Math.PI/up, q=Math.cos(b);
        return [cx+Math.cos(a)*q*rx,cy+Math.sin(a)*q*ry,cz+Math.sin(b)*rz];
      };
      for(let j=0;j<up;j++) for(let i=0;i<around;i++)
        World.surface(mesh,(j===up-1 ? [at(i,j),at(i+1,j),at(i,j+1),at(i,j+1)] :
          j===0 ? [at(i,j+1),at(i,j),at(i+1,j+1),at(i+1,j+1)] :
          [at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]).map(put),m);
    }
    // A tapering furry limb along a curve from `a` over `b` to `end`.
    function limb(a,b,end,r0,r1,material,seed,shag=.13) {
      const steps=9, around=10;
      const point=q=>mix3(mix3(a,b,q),mix3(b,end,q),q);
      const rings=Array.from({length:steps+1},(_,j)=>{
        const q=j/steps, at=point(q), next=point(q+.02), prev=point(q-.02);
        const [dx,dy,dz]=next.map((v,n)=>v-prev[n]), d=Math.hypot(dx,dy,dz) || 1, flatness=Math.hypot(dx,dy);
        const u=flatness>.001 ? [dy/flatness,-dx/flatness,0] : [1,0,0];
        const v=[(u[1]*dz-u[2]*dy)/d,(u[2]*dx-u[0]*dz)/d,(u[0]*dy-u[1]*dx)/d];
        const r=mix(r0,r1,q);
        return Array.from({length:around},(_,i)=>{
          const angle=i*TAU/around, out=u.map((w,n)=>w*Math.cos(angle)-v[n]*Math.sin(angle));
          return {out,at:at.map((w,n)=>w+out[n]*r)};
        });
      });
      for(let j=0;j<steps;j++) for(let i=0;i<around;i++) {
        const quad=[rings[j][i],rings[j][(i+1)%around],rings[j+1][(i+1)%around],rings[j+1][i]];
        const m=material(j/steps,i)[strandOf(quad[0].at[0])];
        // Either winding, whichever way the limb turns: the depth test sorts them.
        flat(quad.map(v=>v.at),m,quad[0].out,true);
        if((i+j)%2===0) lock(quad[0].at,quad[0].out,m,shag,.09,seed+i*3+j,.5);
      }
    }

    // ---- the two paws ----
    for(const side of [-1,1]) {
      const step=side*pace*Math.sin(gait*3), up=Math.max(raise,swing);
      const shoulder=[side*1.18,.05,1.95];
      let paw=[side*(1.93+.1*Math.sin(t*2.1+side)),.6+.22*step,1.62+.09*Math.sin(t*2.7+side*2)];
      paw=mix3(paw,[side*2.15,.45,2.2],spread);
      paw=mix3(paw,[side*(1.62-.3*swing),.55,3.55],up);
      paw=mix3(paw,[side*.82,1.85,.5],smash);
      const elbow=mix3(shoulder,paw,.5);
      elbow[0]+=side*(.34+.3*up*(1-up)*4); elbow[2]-=.22*(1-up);
      limb(shoulder,elbow,paw,.4,.28,(q,i)=>q>.66 ? cream : i%5===0 ? stripe : side<0 ? ginger : smoke,side*40);
      puff(paw,.39,.37,.36,cream[1],12,8);
      // Three fat toes, a pink bean on each, and gilded claws.
      for(const toe of [-1,0,1]) {
        const at=[paw[0]+toe*.24,paw[1]+.27,paw[2]-.12+(toe?0:.04)];
        puff(at,.15,.16,.14,cream[1],8,5);
        puff([at[0],at[1]+.13,at[2]+.02],.072,.06,.064,rosy[1],6,4);
        const root=[at[0],at[1]+.09,at[2]-.08], tip=[at[0]+toe*.06,at[1]+.29,at[2]-.29];
        flat([[root[0]-.075,root[1],root[2]+.03],[root[0]+.075,root[1],root[2]+.03],tip],gold,[0,1,.5],true);
      }
      puff([paw[0],paw[1]+.35,paw[2]+.1],.14,.07,.11,rosy[1],8,5);
    }
    // ---- tails, curling out from behind ----
    for(const [side,high,phase] of [[-1,2.75,0],[1,1.9,2.4],[1,3.3,4.1]]) {
      const sway=Math.sin(t*1.7+phase)*.22, high2=side>0 && high>3;
      limb([side*(high2?.4:.9),-.9,high2?1.6:.55],[side*(2.35+sway),-1,high2?1.9:.2],
        [side*((high2?1.65:2.05)-sway),-.75+sway*.5,high],.27,.13,
        q=>q>.78 ? cream : Math.sin(q*22)>.55 ? stripe : phase ? smoke : ginger,side*90+phase*7,.17);
    }

    // ---- the ears ----
    for(const side of [-1,1]) {
      const twitch=.07*Math.max(0,Math.sin(t*1.3+side*2))**8;
      const tip=[side*(1.22+twitch+.1*bristle),.02,4.4-.3*smash];
      const inner=[side*.42,.3,3.68], outer=[side*1.2,.26,3.22];
      const backIn=[side*.46,-.3,3.62], backOut=[side*1.14,-.3,3.18];
      const m=side<0 ? ginger[0] : stripe[2];
      flat([inner,outer,tip],m,[side*.2,1,.2],true);
      flat([outer,backOut,tip],m,[side,0,.4],true);
      flat([backIn,inner,tip],m,[-side,0,.6],true);
      flat([backOut,backIn,tip],m,[0,-1,.3],true);
      const lift=q=>[q[0],q[1]+.07,q[2]];
      const hollow=[mix3(inner,outer,.22),mix3(inner,outer,.8),mix3(mix3(inner,outer,.55),tip,.76)];
      flat(hollow.map(lift),rosy[1],[side*.2,1,.2],true);
      for(const q of [.18,.36,.54]) lock(lift(mix3(hollow[0],hollow[1],q+.1)),[-side*.1,1,.1],cream[1],.14,.07,side+q*9,-1.9);
      lock(tip,[side*.6,0,1],m,.3,.07,side*11,-.2);
    }

    // ---- the face ----
    // Points on the front of the body: `x` across, `z` up, `out` proud of the fur.
    const front=(x,z,out=0)=>[x,deep*Math.sqrt(Math.max(.01,girth(z)**2-x*x))+out,z];
    const facingOut=(x,z)=>[x/girth(z),1,(z-1.75)*.3];
    // A patch laid over the body between two edges, both functions of x.
    function laid(x0,x1,low,high,out,m,columns=12,bands=4) {
      for(let i=0;i<columns;i++) for(let j=0;j<bands;j++) {
        const at=(u,v)=>{ const x=mix(x0,x1,u/columns); return front(x,mix(low(x),high(x),v/bands),out); };
        const x=mix(x0,x1,(i+.5)/columns);
        flat([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],m,facingOut(x,mix(low(x),high(x),(j+.5)/bands)));
      }
    }
    // Two slanted, glaring eyes with slit pupils.
    const open=clamp(p.eyes), glare=irises[Math.min(2,Math.floor(open*3))];
    for(const side of [-1,1]) {
      // u runs 0 beside the nose to 1 at the temple.
      const u=x=>clamp((side*x-.17)/.82), bow=x=>Math.sin(Math.PI*u(x));
      const top=x=>2.6+.34*u(x)+.17*bow(x)*open, under=x=>2.55+.1*u(x)-.21*bow(x)*open;
      const x0=side*.17, x1=side*.99;
      laid(x0,x1,x=>under(x)-.09,x=>top(x)+.09,.07,ink);
      if(open>.02) {
        laid(side*.22,side*.93,under,top,.11,glare);
        const slit=side*.55;
        laid(slit-.055,slit+.055,x=>under(x)+.02,x=>top(x)-.02,.15,ink,2,5);
        laid(side*.63-.045,side*.63+.045,x=>top(x)-.17,x=>top(x)-.07,.17,whisker,1,1);
        glows.push({at:put(front(side*.55,2.66,.2)),size:.72,strength:open*(.8+p.flare),eye:true});
      }
      // The brow comes down hard towards the middle.
      laid(side*.1,side*1.1,x=>top(x)+.07,x=>top(x)+.22+.06*u(x),.17,side<0 ? stripe[0] : stripe[2],10,2);
      for(let n=0;n<5;n++) {
        const x=side*(.28+n*.2);
        lock(front(x,top(x)+.2,.17),[side*.45,.8,.5],stripe[1],.18,.08,side*n+3,-.5);
      }
    }
    // The maw: a wide cat's mouth that drops open as it screams.
    const half=.84+.08*Math.min(1,jaw), lip=1.95, drop=.45+.55*jaw;
    const u=x=>clamp(x/half,-1,1);
    const upper=x=>lip-.2*u(x)**2-.07*Math.max(0,1-Math.abs(u(x))*3.4);
    const lower=x=>upper(x)-drop*Math.pow(1-u(x)**2,.62)-.02;
    laid(-half-.07,half+.07,x=>lower(x)-.08,x=>upper(x)+.07,.08,ink,18,4);
    laid(-half,half,lower,upper,.12,throat,18,4);
    laid(-.4,.4,x=>lower(x)+.02,x=>lower(x)+drop*.34*(1-(x/.4)**2)+.03,.16,tongue,8,2);
    // Four long fangs and a row of small teeth.
    for(const [x,w,long,fromTop] of [[-.43,.11,.34,true],[.43,.11,.34,true],[-.16,.07,.13,true],[.16,.07,.13,true],
      [-.64,.07,.12,true],[.64,.07,.12,true],[-.3,.09,.23,false],[.3,.09,.23,false],[0,.07,.11,false],
      [-.55,.06,.1,false],[.55,.06,.1,false]]) {
      const edge=fromTop?upper:lower, length=Math.min(long*(.75+.3*jaw),drop*.8)*(fromTop?-1:1);
      flat([front(x-w,edge(x-w),.2),front(x+w,edge(x+w),.2),front(x,edge(x)+length,.23)],fang,facingOut(x,lip));
    }
    // Muzzle puffs, a pink nose and long whiskers.
    for(const side of [-1,1]) puff(front(side*.25,2.2,.02),.29,.2,.19,cream[1],12,8);
    const snout=front(0,2.36,.26);
    puff(snout,.15,.1,.095,nose,8,5);
    for(const side of [-1,1]) for(const [from,to,lift] of [[2.26,2.55,.09],[2.12,1.95,-.06]]) {
      const a=front(side*.38,from,.22), quiver=Math.sin(t*4+side+lift*30)*.04;
      const mid=[side*1.1,a[1]+.14,from+lift+.04], end=[side*1.78,a[1]-.18,to+quiver];
      for(const [p0,p1,w] of [[a,mid,.028],[mid,end,.018]])
        flat([[p0[0],p0[1],p0[2]-w],[p1[0],p1[1],p1[2]-w],[p1[0],p1[1],p1[2]+w],[p0[0],p0[1],p0[2]+w]],whisker,[0,1,0],true);
    }

    // While it forms, the last of the strays dive into the growing ball.
    const sink=ramp(k,0,.8);
    if(sink<1) for(const [i,cat] of pack.entries()) {
      const start=cat.height===undefined?heap(i,pack.length):cat;
      const from=[place.x+start.dx,place.y+start.dy,start.height+.05];
      const at=mix3(from,[place.x,place.y,1.1],sink);
      at[2]+=.3*Math.sin(sink*Math.PI);
      const dx=place.x-from[0], dy=place.y-from[1], d=Math.hypot(dx,dy) || 1;
      PulaLife.cat(mesh,...at,[dx/d,dy/d],cat.n,{gait:t*16+i*2.4,moving:true,flick:t*3+i});
    }
    const mouth=lip-drop*.5;
    if(jaw>.1) glows.push({at:put(front(0,mouth,.2)),size:.5+.6*jaw,strength:clamp(jaw)*.8});
    return {mesh,glows,raised:put(front(0,mouth,.35))};
  }

  // ---- light on the screen ----------------------------------------------------
  // All of these paint over the finished scene with `project`.
  const soulInk=a=>`rgba(120,255,214,${a})`;
  // A flying soul: a bright head with a face, and the streak it leaves.
  function comet(ctx,project,unit,path,size,alpha,face=true) {
    if(alpha<=.01) return;
    const points=path.map(q=>project(...q));
    ctx.globalCompositeOperation="lighter";
    for(let i=points.length-1;i>0;i--) {
      const k=1-i/points.length;
      ctx.strokeStyle=soulInk(alpha*.55*k);
      ctx.lineWidth=unit*size*(.25+.95*k);
      ctx.beginPath(); ctx.moveTo(points[i][0],points[i][1]); ctx.lineTo(points[i-1][0],points[i-1][1]); ctx.stroke();
    }
    const [u,v]=points[0], r=unit*size*.6;
    ctx.fillStyle=`rgba(90,230,200,${alpha*.45})`;
    ctx.beginPath(); ctx.arc(u,v,r*1.9,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation="source-over";
    ctx.fillStyle=`rgba(214,255,240,${alpha})`;
    ctx.beginPath(); ctx.arc(u,v,r,0,Math.PI*2); ctx.fill();
    if(!face) return;
    ctx.fillStyle=`rgba(10,36,44,${alpha})`;
    for(const [x,y,w,h] of [[-.36,-.18,.20,.24],[.36,-.18,.20,.24],[0,.38,.20,.36]]) {
      ctx.beginPath(); ctx.ellipse(u+x*r,v+y*r,w*r,h*r,0,0,Math.PI*2); ctx.fill();
    }
  }

  // Bring the nearest strays straight over. The rest enter by the lanes
  // around the Peristil. Only the temporary routes move during the cutscene.
  function gatherCats() {
    const entries=[[38,26],[47,25],[43,35],[36,35],[46,29],[39,24],[42,37],[48,33],[44,24],[37,33]];
    const distance=c=>Math.hypot(c.x-spot.x,c.y-spot.y);
    const strays=SplitLife.cats.slice().sort((a,b)=>distance(a)-distance(b));
    const routes=entries.map(([x,y])=>PulaLife.beat(Split,[x+.5,y+.5],[spot.x,spot.y],0)).filter(Boolean);
    if(!routes.length) return [];
    return strays.map((cat,i)=>{
      const local=distance(cat)<7 && PulaLife.beat(Split,[cat.x,cat.y],[spot.x,spot.y],cat.n);
      const route=local || routes[i%routes.length];
      // Invert the arrival curve so the crowd grows exponentially.
      const start=2.15*Math.log(i+1)/Math.log(strays.length);
      const duration=1.05+.17*noise(i,3,32);
      return {...route,n:cat.n,summoned:true,offset:-start,go:6,speed:route.length/duration,
        start,duration,...heap(i,strays.length)};
    });
  }
  function runners(pack,t) {
    const visible=pack.filter(cat=>t>=cat.start && t<=beats.form);
    PulaLife.stroll(visible,t);
    for(const cat of visible) {
      const k=clamp((t-cat.start)/cat.duration);
      const leap=ramp(k,.72,1);
      cat.x=mix(cat.x,spot.x,leap)+cat.dx*leap;
      cat.y=mix(cat.y,spot.y,leap)+cat.dy*leap;
      cat.lift=cat.height*leap+.74*Math.sin(leap*Math.PI);
      cat.moving=k<1;
      cat.pause=Math.max(0,t-cat.start-cat.duration);
      cat.alpha=clamp(k*8);
      if(k===1) cat.dir=[World.axisY,World.axisX];
    }
    return visible;
  }
  function stream(ctx,{project,unit},p) {
    const t=p.t;
    if(t<beats.gather || t>beats.burst+.9) return;
    ctx.save();
    // They crush together, and burst.
    const squeeze=ramp(t,beats.gather,beats.burst)*(1-ramp(t,beats.burst,beats.burst+.5));
    const blast=clamp((t-beats.burst)/.9);
    ctx.globalCompositeOperation="lighter";
    const [u,v]=project(spot.x,spot.y,1.6);
    for(const [r,a] of [[2.6,.20],[1.5,.34],[.7,.6]]) {
      ctx.fillStyle=soulInk(a*squeeze*.38);
      ctx.beginPath(); ctx.arc(u,v,unit*r*(.17+squeeze*.18),0,Math.PI*2); ctx.fill();
    }
    if(blast>0 && blast<1) {
      for(const [z,width] of [[.1,.5],[.1,.16]]) {
        ctx.strokeStyle=soulInk((1-blast)*(width>.3?.45:.9)); ctx.lineWidth=unit*width;
        ctx.beginPath();
        for(let i=0;i<=40;i++) {
          const a=i*Math.PI/20, r=1+blast*11, q=project(spot.x+Math.cos(a)*r,spot.y+Math.sin(a)*r,z);
          if(i) ctx.lineTo(q[0],q[1]); else ctx.moveTo(q[0],q[1]);
        }
        ctx.stroke();
      }
      ctx.fillStyle=soulInk(.7*(1-blast)*(1-blast));
      ctx.beginPath(); ctx.arc(u,v,unit*(1.4+blast*2),0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  // Loose souls circling it once it has formed, still looking for a way out.
  function wisps(ctx,{project,unit},place,now,strength=1) {
    ctx.save(); ctx.lineCap="round";
    for(let i=0;i<3;i++) {
      const at=q=>{
        const a=i*2.4+q*(.7+noise(i,1,89)*.6)*(i%2?1:-1), r=2.65+noise(i,2,89)*1.3+Math.sin(q*.9+i)*.5;
        return [place.x+Math.cos(a)*r,place.y+Math.sin(a)*r,1+noise(i,3,89)*2.5+Math.sin(q*1.3+i*2)*.7];
      };
      const path=Array.from({length:9},(_,k)=>at(now-k*.09));
      comet(ctx,project,unit,path,.14+noise(i,4,89)*.08,.45*strength,true);
    }
    ctx.restore();
  }

  // Its main attack: the jaws unhinge and it vomits the souls it has swallowed,
  // a thrashing torrent that it drags across the square.
  // One soul in full flight: head first, arms clawing ahead, a rag of a body behind.
  function screamer(ctx,unit,[u,v],[dx,dy],size,alpha,phase) {
    if(alpha<=.02) return;
    const r=unit*size, wob=Math.sin(phase)*r*.7;
    ctx.save();
    ctx.translate(u,v); ctx.globalAlpha=Math.min(1,alpha);
    ctx.save();
    ctx.rotate(Math.atan2(dy,dx));
    ctx.fillStyle="rgba(96,226,198,.75)";
    ctx.beginPath();
    ctx.moveTo(0,-r*.8);
    ctx.quadraticCurveTo(-r*1.8,-r*.6+wob,-r*3.6,wob*1.3);
    ctx.quadraticCurveTo(-r*1.8,r*.7+wob,0,r*.8);
    ctx.fill();
    ctx.lineCap="round";
    for(const k of [-1,1]) {
      const flail=Math.sin(phase*1.7+k*2)*.45;
      const hand=[r*(1.45+flail*.4),k*r*(1.05+flail)];
      for(const [color,width] of [["rgba(10,44,56,.75)",.40],["rgba(160,244,218,1)",.22]]) {
        ctx.strokeStyle=color; ctx.lineWidth=r*width;
        ctx.beginPath();
        ctx.moveTo(-r*.7,k*r*.5); ctx.quadraticCurveTo(-r*.1,k*r*(1.8-flail),...hand);
        for(const f of [-.45,0,.45]) { ctx.moveTo(...hand); ctx.lineTo(hand[0]+r*.46*Math.cos(f),hand[1]+r*.46*Math.sin(f)); }
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle="rgba(178,250,226,1)"; ctx.strokeStyle="rgba(14,70,80,.8)"; ctx.lineWidth=r*.12;
    ctx.beginPath(); ctx.ellipse(0,0,r*.86,r,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle="rgba(8,30,40,1)";
    for(const [x,y,w,h] of [[-.34,-.24,.20,.25],[.34,-.24,.20,.25],[0,.38,.24,.42]]) {
      ctx.beginPath(); ctx.ellipse(x*r,y*r,w*r,h*r,x*.5,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
  function flame(ctx,[bu,bv],[tu,tv],width,heat,curl) {
    if(heat<=.02) return;
    const dx=tu-bu, dy=tv-bv, d=Math.hypot(dx,dy) || 1, nx=-dy/d*width, ny=dx/d*width;
    for(const [w,h,color] of [[1,1,`rgba(10,56,68,${.55*heat})`],[.66,.84,`rgba(52,206,176,${.82*heat})`],[.28,.56,`rgba(220,255,242,${.95*heat})`]]) {
      const tip=[bu+dx*h+nx/width*curl,bv+dy*h+ny/width*curl];
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.moveTo(bu+nx*w,bv+ny*w);
      ctx.bezierCurveTo(bu+nx*w*1.25+dx*.35,bv+ny*w*1.25+dy*.35,tip[0]-nx/width*curl*1.6,tip[1]-ny/width*curl*1.6,...tip);
      ctx.bezierCurveTo(bu+dx*.45-nx*w*.2,bv+dy*.45-ny*w*.2,bu-nx*w*1.4+dx*.2,bv-ny*w*1.4+dy*.2,bu-nx*w,bv-ny*w);
      ctx.quadraticCurveTo(bu-dx/d*width*.6*w,bv-dy/d*width*.6*w,bu+nx*w,bv+ny*w);
      ctx.fill();
    }
  }
  function torrent(ctx,{project,unit},beam,from,now) {
    const dx=Math.cos(beam.angle), dy=Math.sin(beam.angle);
    const land=3.6, turn=.34;
    // u runs 0 at the jaws to 1 at the far end: down to the ground, then along it.
    const spine=u=>{
      if(u>=turn) { const r=mix(land,beam.reach,(u-turn)/(1-turn)); return [beam.x+dx*r,beam.y+dy*r,.35]; }
      const k=u/turn, bend=[from[0]+dx*1.9,from[1]+dy*1.9,from[2]];
      return mix3(mix3(from,bend,k),mix3(bend,[beam.x+dx*land,beam.y+dy*land,.35],k),k);
    };
    const girth=u=>(u<turn ? mix(.24,.74,u/turn) : mix(.74,.98,(u-turn)/(1-turn)))*(1-.7*beam.fade);
    const at=(u,off,lift=0)=>{ const p=spine(u); return [p[0]-dy*off,p[1]+dx*off,Math.max(.1,p[2]+lift)]; };
    const head=clamp(beam.since/.2), tail=beam.fade*beam.fade;
    const trace=points=>{
      ctx.beginPath();
      points.forEach((q,i)=>{ const [u,v]=project(...q); if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v); });
    };
    ctx.save(); ctx.globalCompositeOperation="source-over"; ctx.lineCap="round"; ctx.lineJoin="round";

    // The ground it has already raked burns with soul fire, dying away behind.
    const swept=Math.abs(beam.angle-beam.start);
    const heatAt=back=>clamp(1-back/1.7)*(1-beam.fade);
    // A scorched, glowing band first, then ragged fire standing in it.
    for(let back=swept;back>0;back-=.1) {
      const a=beam.angle-beam.way*back, b=beam.angle-beam.way*Math.max(0,back-.11);
      const corner=(angle,r)=>[beam.x+Math.cos(angle)*r,beam.y+Math.sin(angle)*r,.08];
      trace([corner(a,land),corner(a,beam.reach),corner(b,beam.reach),corner(b,land)]);
      ctx.closePath(); ctx.fillStyle=`rgba(14,44,56,${.5*heatAt(back)})`; ctx.fill();
    }
    for(let n=Math.floor(swept/.085);n>=0;n--) for(let i=0;i<3;i++) {
      const seed=n*31+i*7, along=n*.085+(noise(seed,1,95)-.5)*.12;
      if(along>swept) continue;
      const a=beam.start+beam.way*along, heat=heatAt(swept-along);
      const r=land+(beam.reach-land)*(i+noise(seed,2,95)*1.7-.35)/3;
      const x=beam.x+Math.cos(a)*r, y=beam.y+Math.sin(a)*r;
      const flick=.65+.35*Math.sin(now*(13+noise(seed,3,95)*9)+seed);
      const big=noise(seed,4,95), tall=(.8+big*big*3.4)*(.35+.65*heat)*flick;
      const lean=Math.sin(now*6+seed)*.3+.35*beam.way;
      flame(ctx,project(x,y,.1),project(x-lean*dy,y+lean*dx,.1+tall),unit*(.18+noise(seed,5,95)*.24),Math.sqrt(heat),Math.sin(now*9+seed)*unit*.45);
    }
    if(head>tail) {
      const us=Array.from({length:30},(_,i)=>mix(tail,head,i/29));
      // The ragged body of the stream, dark at the edge so it holds on pale stone.
      for(const [scale,color] of [[1.4,"rgba(8,34,48,.62)"],[1.05,"rgba(30,150,142,.86)"],[.66,"rgba(92,236,202,.88)"],[.24,"rgba(232,255,248,.95)"]]) {
        const edge=side=>us.map(u=>at(u,side*girth(u)*scale*(1+.30*Math.sin(u*24-now*21+side*1.7)+.18*Math.sin(u*47-now*33+side))));
        trace([...edge(1),...edge(-1).reverse()]);
        ctx.closePath(); ctx.fillStyle=color; ctx.fill();
      }
      // Strands of it twisting round one another.
      for(let i=0;i<6;i++) {
        const twist=u=>u*15-now*15+i*Math.PI/3;
        trace(us.map(u=>at(u,girth(u)*1.35*Math.sin(twist(u)),girth(u)*.7*Math.cos(twist(u)))));
        ctx.strokeStyle=i%2?"rgba(12,58,70,.8)":"rgba(206,255,238,.85)";
        ctx.lineWidth=unit*(i%2?.13:.07); ctx.stroke();
      }
      // And the souls themselves, tumbling out mouth first.
      for(let i=0;i<17;i++) {
        const u=(now*(1.05+noise(i,1,96)*.55)+noise(i,2,96))%1;
        if(u<=tail+.04 || u>=head) continue;
        const off=(noise(i,3,96)-.5)*2.1*girth(u)+Math.sin(now*13+i)*.16;
        const lift=.15+noise(i,4,96)*.75+Math.sin(now*17+i*2)*.14;
        const here=project(...at(u,off,lift)), behind=project(...at(u-.035,off,lift));
        screamer(ctx,unit,here,[here[0]-behind[0],here[1]-behind[1]],.19+.24*u+noise(i,5,96)*.09,clamp(u*7)*(1-beam.fade),now*19+i);
      }
      // Where it meets the stone it bursts upward and outward.
      for(const [u,size] of [[turn,1],[head,1.35]]) {
        if(u>head) continue;
        const [x,y]=spine(u);
        for(let i=0;i<9;i++) {
          const a=i*Math.PI*2/9+now*5, flick=.6+.4*Math.sin(now*19+i*2.4), out=(.35+noise(i,3,97)*.8)*size;
          const tip=[x+Math.cos(a)*out,y+Math.sin(a)*out,.2+(.6+noise(i,4,97)*1.1)*size*flick];
          flame(ctx,project(x+Math.cos(a)*.25,y+Math.sin(a)*.25,.2),project(...tip),unit*.3*size,1-beam.fade,Math.sin(now*11+i)*unit*.3);
        }
      }
    }
    // Its jaws are wreathed in what comes out of them.
    const [mu,mv]=project(...from);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6+now*2.2, flick=.7+.3*Math.sin(now*23+i*1.9), r=unit*.75;
      const root=[mu+Math.cos(a)*r*.55,mv+Math.sin(a)*r*.55];
      flame(ctx,root,[mu+Math.cos(a+.5)*r*(1.5+flick*.5),mv+Math.sin(a+.5)*r*(1.5+flick*.5)],unit*.24,(1-beam.fade)*.85,unit*.25);
    }
    ctx.restore();
  }
  // Before it fires, it drags loose souls into its jaws and chews them into a knot.
  function inhale(ctx,{project,unit},beam,from,now) {
    const k=beam.progress, [mu,mv]=project(...from);
    ctx.save(); ctx.globalCompositeOperation="source-over"; ctx.lineCap="round";
    // Streaks spiralling inward.
    for(let i=0;i<9;i++) {
      const phase=1-((now*1.3+noise(i,2,99))%1), a=i*.7+(1-phase)*4;
      ctx.strokeStyle=`rgba(150,255,222,${k*clamp((1-phase)*3)*.9})`; ctx.lineWidth=unit*(.04+.09*(1-phase));
      ctx.beginPath();
      for(let j=0;j<=7;j++) {
        const r=unit*(.3+(phase+j*.11)*3.9), q=a-j*.085-.5/(1+r/unit);
        const u=mu+Math.cos(q)*r, v=mv+Math.sin(q)*r;
        if(j) ctx.lineTo(u,v); else ctx.moveTo(u,v);
      }
      ctx.stroke();
    }
    for(let i=0;i<20;i++) {
      const far=1-((now*1.15+noise(i,1,99))%1), a=i*2.4+(1-far)*3.6, r=far*5.6;
      const spot_=q=>[from[0]+Math.cos(a-q)*r*(1+q*.45),from[1]+Math.sin(a-q)*r*(1+q*.45),from[2]+Math.sin(i*1.7)*r*.55*(1+q*.3)];
      const here=project(...spot_(0)), behind=project(...spot_(.22));
      screamer(ctx,unit,here,[here[0]-behind[0],here[1]-behind[1]],.09+far*.2,k*clamp((1-far)*5),now*15+i);
    }
    // The knot: black at the heart, burning round the edge, spitting.
    const radius=unit*(.2+k*.72)*(1+.08*Math.sin(now*31));
    for(let i=0;i<13;i++) {
      const a=i*Math.PI*2/13+now*4, flick=.6+.4*Math.sin(now*21+i*2.3);
      flame(ctx,[mu+Math.cos(a)*radius*.7,mv+Math.sin(a)*radius*.7],
        [mu+Math.cos(a+.9)*radius*(1.7+flick),mv+Math.sin(a+.9)*radius*(1.7+flick)],radius*.46,k,radius*.5);
    }
    for(const [grow,color] of [[1.05,`rgba(24,110,110,${k})`],[.8,`rgba(8,24,40,${k})`]]) {
      ctx.fillStyle=color; ctx.beginPath();
      for(let i=0;i<=20;i++) {
        const a=i*Math.PI/10, r=radius*grow*(1+.16*Math.sin(a*5+now*14));
        if(i) ctx.lineTo(mu+Math.cos(a)*r,mv+Math.sin(a)*r); else ctx.moveTo(mu+Math.cos(a)*r,mv+Math.sin(a)*r);
      }
      ctx.fill();
    }
    const tick=Math.floor(now*18);
    ctx.strokeStyle=`rgba(224,255,244,${k})`; ctx.lineWidth=unit*.06;
    for(let i=0;i<5;i++) {
      const a=noise(i,tick,100)*Math.PI*2;
      ctx.beginPath(); ctx.moveTo(mu+Math.cos(a)*radius,mv+Math.sin(a)*radius);
      for(let j=1;j<=3;j++) {
        const bend=a+(noise(i*7+j,tick,101)-.5)*.9, d=radius*(1+j*.55*k);
        ctx.lineTo(mu+Math.cos(bend)*d,mv+Math.sin(bend)*d);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // What each attack looks like while it is under way. `from` is the jaws.
  function attacks(ctx,{project,unit},fight,from,now) {
    if(!fight || !from) return;
    const place=fight.place;
    ctx.save(); ctx.lineCap="round"; ctx.lineJoin="round";
    const line=(points,width,color)=>{
      ctx.strokeStyle=color; ctx.lineWidth=unit*width; ctx.beginPath();
      points.forEach((q,i)=>{ const [u,v]=project(...q); if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v); });
      ctx.stroke();
    };
    const orb=(q,r,a)=>{
      const [u,v]=project(...q);
      for(const [grow,k,color] of [[2.1,.35,soulInk],[1.2,.7,soulInk],[.55,1,x=>`rgba(240,255,250,${x})`]]) {
        ctx.fillStyle=color(a*k); ctx.beginPath(); ctx.arc(u,v,unit*r*grow,0,Math.PI*2); ctx.fill();
      }
    };
    if(fight.rush && fight.rush.t>=fight.rush.warn) {
      const r=fight.rush, d=(r.t-r.warn)/r.travel*r.reach;
      for(const {dx,dy} of r.lanes) {
        const at=q=>[r.x+dx*q,r.y+dy*q,.22];
        line([at(Math.max(0,d-2)),at(d)],.32,soulInk(.45));
      }
    }
    if(fight.seal && fight.seal.t>=fight.seal.warn) {
      const r=fight.seal, fade=(r.t-r.warn)/.65;
      ctx.globalCompositeOperation="lighter";
      for(let i=0;i<64;i++) {
        const a=i*Math.PI/32, d=mix(r.inner,r.outer,noise(i,2,77));
        const x=r.x+d*Math.cos(a),y=r.y+d*Math.sin(a);
        line([[x,y,0],[x,y,6*(1-fade)]],.24,"rgba(255,182,61,"+(1-fade)+")");
      }
      ctx.globalCompositeOperation="source-over";
    }
    if(fight.pack) {
      ctx.globalCompositeOperation="lighter";
      for(const cat of fight.pack.cats) {
        const [dx,dy]=cat.dir;
        const trail=d=>[cat.x-dx*d,cat.y-dy*d,cat.lift+.18];
        line([trail(.22),trail(.86)],.085,soulInk(.75));
        line([trail(.86),trail(1.3)],.045,soulInk(.35));
      }
      for(const mark of fight.pack.marks) {
        if(!(mark.after>=0 && mark.after<.4)) continue;
        const k=mark.after/.4;
        // A trio of claw marks flashes on the paving at each landing.
        for(const offset of [-.45,0,.45]) {
          const x=mark.x+offset, y=mark.y-offset;
          line([[x-.8,y-.65,.13],[x+.8,y+.65,.13]],.18*(1-k),soulInk(1-k));
        }
      }
      ctx.globalCompositeOperation="source-over";
    }
    const slam=fight.slam;
    if(slam && slam.struck && slam.since<.7) {
      const k=slam.since/.7, out=1-(1-k)*(1-k);
      const arcAt=(r,z)=>Array.from({length:21},(_,i)=>{
        const a=slam.aim-slam.half+2*slam.half*i/20;
        return [slam.x+Math.cos(a)*r,slam.y+Math.sin(a)*r,z];
      });
      ctx.globalCompositeOperation="lighter";
      line(arcAt(1.6+(slam.reach-1.6)*out,.1),.5*(1-k),soulInk(.55*(1-k)));
      line(arcAt(1.6+(slam.reach-1.6)*out,.1),.14,soulInk(1-k));
      line(arcAt(1.2+(slam.reach-2)*out*.7,.1),.1,`rgba(255,244,214,${1-k})`);
      for(let i=0;i<9;i++) {
        const a=slam.aim-slam.half+2*slam.half*(i+.5)/9, r=2.2+out*(slam.reach-2.4)*(.6+noise(i,3,19)*.4);
        line([[slam.x+Math.cos(a)*r,slam.y+Math.sin(a)*r,.05],
          [slam.x+Math.cos(a)*(r+.2),slam.y+Math.sin(a)*(r+.2),.05+(1-k)*(1.4+noise(i,4,19)*1.6)]],.12,soulInk(1-k));
      }
      ctx.globalCompositeOperation="source-over";
    }
    const beam=fight.beam;
    if(beam) {
      if(beam.charging) inhale(ctx,{project,unit},beam,from,now);
      else torrent(ctx,{project,unit},beam,from,now);
    }
    for(const m of fight.meteors) {
      const k=m.age/m.delay;
      if(k<1) {
        const at=q=>{ const fall=1-q*q; return [m.x-fall*3.5,m.y-fall*1.2,.4+fall*13]; };
        const lead=clamp((k-.25)/.75);
        if(lead>0) comet(ctx,project,unit,Array.from({length:8},(_,i)=>at(clamp(lead-i*.035))),.62,clamp(lead*4));
      } else {
        const burst=clamp((m.age-m.delay)/.45);
        ctx.globalCompositeOperation="lighter";
        orb([m.x,m.y,.4],m.radius*(1+burst*.7),.9*(1-burst));
        line(Array.from({length:25},(_,i)=>[m.x+Math.cos(i*Math.PI/12)*m.radius*(.5+burst*1.6),m.y+Math.sin(i*Math.PI/12)*m.radius*(.5+burst*1.6),.1]),.18,soulInk(1-burst));
        for(let i=0;i<6;i++) {
          const a=i*1.05+m.seed, r=burst*2.2;
          line([[m.x+Math.cos(a)*r*.4,m.y+Math.sin(a)*r*.4,.3+burst],[m.x+Math.cos(a)*r,m.y+Math.sin(a)*r,.4+burst*3]],.12,soulInk(1-burst));
        }
      }
    }
    const vortex=fight.vortex;
    if(vortex && vortex.pull>0) {
      ctx.globalCompositeOperation="lighter";
      const k=vortex.pull;
      for(let arm=0;arm<6;arm++) {
        const spiral=Array.from({length:18},(_,i)=>{
          const r=mix(1.6,vortex.range,i/17), a=arm*Math.PI/3+r*.42+now*3.2;
          return [vortex.x+Math.cos(a)*r,vortex.y+Math.sin(a)*r,.15+(1-i/17)*1.6];
        });
        line(spiral,.34,soulInk(.22*k)); line(spiral,.09,soulInk(.75*k));
      }
      for(let i=0;i<26;i++) {
        const phase=1-((now*.8+noise(i,1,94))%1), r=1.4+phase*(vortex.range-1.4), a=i*2.4+r*.42+now*3.2;
        const q=s=>[vortex.x+Math.cos(a-s*.12)*(r+s*.5),vortex.y+Math.sin(a-s*.12)*(r+s*.5),.6+(1-phase)*3.5];
        comet(ctx,project,unit,[q(0),q(1),q(2)],.2,k*clamp(phase*4),i%3===0);
        ctx.globalCompositeOperation="lighter";
      }
      orb(from,1.2+.2*Math.sin(now*18),k*.85);
    }
    ctx.restore();
  }

  // ---- what an attack is about to hit -----------------------------------------
  function warnings(ctx,{project},fight) {
    if(!fight) return;
    ctx.save();
    const mark=fight.rush || fight.seal;
    if(mark && mark.t<mark.warn) {
      const path=new Path2D();
      const at=(dx,dy)=>project(mark.x+dx,mark.y+dy,.1);
      if(fight.rush) for(const {dx,dy} of mark.lanes) {
        for(const [i,d,w] of [[0,0,-1],[1,mark.reach,-1],[2,mark.reach,1],[3,0,1]]) {
          const [u,v]=at(dx*d-dy*w*mark.width,dy*d+dx*w*mark.width);
          if(i) path.lineTo(u,v); else path.moveTo(u,v);
        }
        path.closePath();
      } else for(const r of [mark.inner,mark.outer]) {
        for(let i=0;i<80;i++) {
          const a=i*Math.PI/40, [u,v]=at(r*Math.cos(a),r*Math.sin(a));
          if(i) path.lineTo(u,v); else path.moveTo(u,v);
        }
        path.closePath();
      }
      ctx.fillStyle="rgba(255,72,30,"+(.15+.26*mark.t/mark.warn)+")";
      ctx.fill(path,fight.rush?"nonzero":"evenodd");
      ctx.strokeStyle="#ffdb80"; ctx.lineWidth=2;
      if(fight.rush) {
        // The strips overlap near his feet. Outline only their exposed edges.
        const start=mark.width/Math.tan(mark.spacing/2);
        ctx.beginPath();
        for(const [i,{dx,dy}] of mark.lanes.entries()) for(const w of [-1,1]) {
          const outer=i===0 && w<0 || i===mark.lanes.length-1 && w>0;
          const point=d=>at(dx*d-dy*w*mark.width,dy*d+dx*w*mark.width);
          const a=point(outer?0:start), b=point(mark.reach);
          ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
        }
        ctx.stroke();
      } else ctx.stroke(path);
    }
    const shape=(points,fill,stroke,width=2.5)=>{
      ctx.beginPath();
      points.forEach(([x,y],i)=>{ const [u,v]=project(x,y,.08); if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v); });
      ctx.closePath();
      if(fill) { ctx.fillStyle=fill; ctx.fill(); }
      if(stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
    };
    const ring=(x,y,r)=>Array.from({length:32},(_,i)=>[x+Math.cos(i*Math.PI/16)*r,y+Math.sin(i*Math.PI/16)*r]);
    if(fight.pack) for(const mark of fight.pack.marks) {
      const {x,y,progress}=mark;
      const ink="rgba(255,90,40,"+(.13+.29*progress)+")";
      if(mark.radius) {
        if(mark.after>0) continue;
        shape(ring(x,y,mark.radius),ink,"#ffdc86");
        shape(ring(x,y,mark.radius*(1-progress)),null,"#ff8856");
        const pad=(u,v,r)=>shape(ring(x+u,y+v,r),"#ffe7ad","#832e37",1);
        pad(.1,.1,.38);
        for(const [u,v] of [[-.7,.1],[-.65,-.4],[-.24,-.7],[.27,-.61]]) pad(u,v,.15);
      } else {
        // Only the lit pair is crossing. The other pair is still aiming.
        const {dx,dy,reach,width}=mark;
        const at=(d,w)=>[x+dx*d-dy*w,y+dy*d+dx*w];
        const active=mark.age>=0;
        shape([at(-reach,-width),at(reach,-width),at(reach,width),at(-reach,width)],
          active?"rgba(98,255,208,.27)":ink,active?"#bffff4":mark.wave?"#ffa767":"#ffe591",2);
        for(const side of [-1,1]) {
          const d=side*(active?mark.distance:reach*(1-progress*.78));
          shape([at(d-side*.43,0),at(d,side*.32),at(d,-side*.32)],active?"#c0ffee":"#fff0b5");
        }
      }
    }
    const slam=fight.slam;
    if(slam && !slam.struck) {
      const wedge=reach=>[[slam.x,slam.y],...Array.from({length:21},(_,i)=>{
        const a=slam.aim-slam.half+2*slam.half*i/20;
        return [slam.x+Math.cos(a)*reach,slam.y+Math.sin(a)*reach];
      })];
      shape(wedge(slam.reach),"rgba(205,30,48,.24)","rgba(255,238,214,.95)",3);
      // It fills from the monster outwards: full is the moment it lands.
      shape(wedge(slam.body+(slam.reach-slam.body)*slam.progress),
        `rgba(240,56,48,${.24+.34*slam.progress})`,slam.progress>.75?"rgba(255,220,120,1)":null,3);
    }
    const beam=fight.beam;
    if(beam && !beam.fade) {
      const fan=Array.from({length:25},(_,i)=>{
        const a=beam.aim-beam.half+2*beam.half*i/24;
        return [beam.x+Math.cos(a)*beam.reach,beam.y+Math.sin(a)*beam.reach];
      });
      shape([[beam.x,beam.y],...fan],`rgba(205,30,48,${beam.charging?.14+.20*beam.progress:.12})`,"rgba(255,238,214,.9)");
      // Where the sweep will start.
      if(beam.charging) shape([[beam.x,beam.y],[beam.x+Math.cos(beam.angle)*beam.reach,beam.y+Math.sin(beam.angle)*beam.reach]],null,"rgba(255,90,90,1)",6);
    }
    for(const m of fight.meteors) {
      if(m.age>=m.delay) continue;
      shape(ring(m.x,m.y,m.radius),"rgba(205,30,48,.22)","rgba(255,238,214,.95)");
      shape(ring(m.x,m.y,m.radius*m.age/m.delay),"rgba(235,48,48,.42)",null);
    }
    const vortex=fight.vortex;
    if(vortex) {
      shape(ring(vortex.x,vortex.y,vortex.range),null,"rgba(255,238,214,.75)");
      shape(ring(vortex.x,vortex.y,vortex.bite),"rgba(205,30,48,.36)","rgba(255,90,90,1)");
    }
    ctx.restore();
  }

  // ---- on the ground ------------------------------------------------------------
  // The cracks the souls came up through, and its shadow, over the baked paving.
  const cracks=(()=>{
    const list=[];
    for(let i=0;i<13;i++) {
      let a=i*Math.PI*2/13+noise(i,7,33)*.35, x=spot.x, y=spot.y, d=0;
      const reach=3.6+noise(i,8,33)*3.4;
      for(let k=0;d<reach;k++) {
        const step=.45+noise(i,k,34)*.35;
        const nx=x+Math.cos(a)*step, ny=y+Math.sin(a)*step;
        list.push({x,y,nx,ny,d,w:1-d/(reach+1)});
        if(noise(i,k,36)>.66) {
          const b=a+(noise(i,k,37)>.5?1:-1)*(.7+noise(i,k,38)*.5);
          list.push({x:nx,y:ny,nx:nx+Math.cos(b)*.6,ny:ny+Math.sin(b)*.6,d:d+step,w:.4*(1-d/(reach+1))});
        }
        x=nx; y=ny; d+=step; a+=(noise(i,k,35)-.5)*.9;
      }
    }
    // Broken rings join the rays, so the paving splits into slabs.
    for(const [ring,sides] of [[2.7,17],[4.1,23]]) {
      const corner=i=>{
        const a=i*Math.PI*2/sides, r=ring*(.86+noise(i%sides,sides,41)*.3);
        return [spot.x+Math.cos(a)*r,spot.y+Math.sin(a)*r];
      };
      for(let i=0;i<sides;i++) {
        if(noise(i,sides,42)<.3) continue;
        const [x,y]=corner(i), [nx,ny]=corner(i+1);
        list.push({x,y,nx,ny,d:ring,w:ring<3?.55:.25});
      }
    }
    return list;
  })();
  // The cracks in the floor. Once it has risen they never change again.
  function scars(ctx,{project,unit,open},p) {
    const t=p.t, spread=ramp(t,beats.crack,beats.pour+1)*7.5;
    if(spread<=0) return;
    ctx.save();
    ctx.lineCap="round";
    const hot=1-ramp(t,beats.burst,beats.end)*.55;
    for(const [width,color,mode,reach,off] of [[.05,"rgba(255,236,200,.4)","source-over",99,.06],
      [.085,"rgba(40,24,40,.9)","source-over",99,0],[.05,`rgba(80,255,205,${.65*hot})`,"lighter",5.5,0]]) {
      ctx.globalCompositeOperation=mode;
      ctx.strokeStyle=color;
      ctx.setTransform(ctx.getTransform().translate(0,off*unit));
      for(const s of cracks) {
        if(s.d>spread || s.d>reach || !open(Math.floor(s.nx),Math.floor(s.ny))) continue;
        ctx.lineWidth=unit*width*(.3+s.w);
        ctx.beginPath();
        ctx.moveTo(...project(s.x,s.y,.06).slice(0,2));
        ctx.lineTo(...project(s.nx,s.ny,.06).slice(0,2));
        ctx.stroke();
      }
      ctx.setTransform(ctx.getTransform().translate(0,-off*unit));
    }
    ctx.restore();
  }
  // Under its feet: the cracks, unless they are already in the kept ground, and its shadow.
  function ground(ctx,env,p,calm,place=spot,scarred=false) {
    const {project,unit}=env;
    if(ramp(p.t,beats.crack,beats.pour+1)<=0) return;
    if(!scarred) scars(ctx,env,p);
    ctx.save();
    // Its shadow, ringed with soul light.
    if(p.form>0) {
      const [u,v]=project(place.x,place.y,.07);
      ctx.translate(u,v); ctx.scale(1,.55);
      const r=unit*1.9*p.form, fade=ctx.createRadialGradient(0,0,r*.1,0,0,r);
      fade.addColorStop(0,"rgba(12,6,20,.78)"); fade.addColorStop(.6,"rgba(30,30,52,.5)");
      fade.addColorStop(.82,`rgba(80,255,205,${.22*p.form})`); fade.addColorStop(1,"rgba(80,255,205,0)");
      ctx.fillStyle=fade; ctx.fillRect(-r,-r,r*2,r*2);
    }
    ctx.restore();
  }

  // ---- the waking -------------------------------------------------------------
  // Forked soul light from its jaws to each statue as it screams them awake.
  function arcs(ctx,{project,unit},p,now,from,targets) {
    const k=ramp(p.t,beats.command+.14,beats.command+.26)*(1-ramp(p.t,beats.step+.06,beats.step+.49));
    if(!from || k<=0) return;
    const frame=Math.floor(now*14), start=project(...from);
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    ctx.lineJoin="round";
    targets.forEach((target,n)=>{
      const end=project(target.x,target.y,target.statue==="grgur"?4.6:1.6);
      const dx=end[0]-start[0], dy=end[1]-start[1], d=Math.hypot(dx,dy) || 1;
      const path=Array.from({length:12},(_,i)=>{
        const t=i/11, jag=(noise(frame,i,61+n)-.5)*unit*1.1*Math.sin(Math.PI*t);
        return [start[0]+dx*t-dy/d*jag,start[1]+dy*t+dx/d*jag];
      });
      for(const [width,color] of [[.30,`rgba(40,190,160,${.30*k})`],[.11,`rgba(110,255,214,${.75*k})`],[.035,`rgba(236,255,244,${k})`]]) {
        ctx.strokeStyle=color; ctx.lineWidth=unit*width;
        ctx.beginPath();
        path.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  // ---- dust and falling stone -----------------------------------------------------
  const grit=[];
  function scatter(x,y,z,count,{spread=1,up=1.5,out=1.4,dust=false,size=1}={}) {
    for(let i=0;i<count && grit.length<700;i++) {
      const a=Math.random()*Math.PI*2, r=Math.sqrt(Math.random())*spread;
      grit.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:z+Math.random()*.3,
        vx:Math.cos(a)*out*Math.random(),vy:Math.sin(a)*out*Math.random(),vz:up*(.3+Math.random()),
        age:0,life:dust?.9+Math.random()*1.1:1.2+Math.random()*.9,dust,size:size*(.6+Math.random()*.8),tone:Math.random()});
    }
  }
  function stepGrit(dt) {
    for(let i=grit.length-1;i>=0;i--) {
      const q=grit[i];
      q.age+=dt;
      if(q.age>q.life) { grit.splice(i,1); continue; }
      if(q.dust) {
        const drag=Math.exp(-dt*2.2);
        q.vx*=drag; q.vy*=drag; q.vz=q.vz*drag+dt*.25;
      } else q.vz-=dt*9;
      q.x+=q.vx*dt; q.y+=q.vy*dt; q.z+=q.vz*dt;
      if(q.z<.08) { q.z=.08; q.vx*=.4; q.vy*=.4; q.vz=0; }
    }
  }
  function drawGrit(ctx,{project,cell}) {
    ctx.save();
    for(const q of grit) {
      const [u,v]=project(q.x,q.y,q.z), k=q.age/q.life;
      const n=Math.max(1,Math.round(q.size*(q.dust?1+k*3:1)));
      ctx.fillStyle=q.dust ? `rgba(${q.tone>.5?"226,200,162":"196,170,140"},${.55*(1-k)*(1-k)})` :
        q.tone>.66?"#e4d2ac":q.tone>.33?"#a98d6c":"#5c4a44";
      ctx.fillRect(Math.floor(u/cell.x)*cell.x,Math.floor(v/cell.y)*cell.y,cell.x*n,cell.y*n*(q.dust?.75:1));
    }
    ctx.restore();
  }
  const clearGrit=()=>{ grit.length=0; };

  return {spot,mark,facing,footprint,frame,beats,calmEnd,glowColor,pose,statuePose,statues,stepStatues,model,
    ground,scars,warnings,attacks,gatherCats,runners,stream,wisps,arcs,scatter,stepGrit,drawGrit,clearGrit,get grit() { return grit.length; }};
})();
