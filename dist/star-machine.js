"use strict";

// The bronze star machine at the end of Pula's mole. Turn the crank, its three
// rings spin until they fall into line, and the glass sphere shows the Peristil
// in Split; then it takes the hero there. pula-stage.js runs the sequence and
// game.js draws it (its stone base is part of the baked city).
const StarMachine=(()=>{
  const {box,surface,lathe,noise}=World;
  const {machine}=PulaPlan;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const bronze=mat([188,136,62]), brass=mat([246,198,92]), dark=mat([118,82,44]), ivory=mat([250,240,214]);
  const clamp=v=>Math.max(0,Math.min(1,v)), smooth=v=>{ v=clamp(v); return v*v*(3-2*v); };
  const gentle=v=>{ v=clamp(v); return v*v*v*(v*(v*6-15)+10); };
  const centre=[machine.x,machine.y,3.2], sphere=.8;
  const turnedToUs=Math.atan2(-.626,.78);
  // Toward the camera, and the two directions of a plane square to it.
  const rise=.792, toward=[.626*rise,.78*rise,.61];
  const across=[.78,-.626,0];
  const upward=(()=>{
    const [a,b,c]=toward, [x,y,z]=across;
    const up=[b*z-c*y,c*x-a*z,a*y-b*x];
    const length=Math.hypot(...up), sign=up[2]<0?-1:1;
    return up.map(v=>v*sign/length);
  })();
  const axes=[across,upward,across.map((v,i)=>(v+upward[i])/Math.SQRT2)];
  const rings=[[1.62,brass],[1.34,bronze],[1.08,brass]];
  const rest=[1.2,-.95,2.1], drift=[.13,-.17,.21], turns=[3,-3,4];

  // `switch`: the way is wide open. It starts to swell `open` seconds before.
  const timing=calm=>calm ? {locks:[.3,.4,.5],open:.6,switch:1.3,end:1.9} :
    {locks:[3.1,3.9,4.7],open:1.6,switch:7.4,end:8.5};
  let running=null;
  // Set the sequence to a moment t seconds after the crank is first turned.
  function turn(t,calm) {
    running ??= {t:0,calm,from:angles(performance.now()/1000).map(a=>Math.atan2(Math.sin(a),Math.cos(a)))};
    running.t=t; running.calm=calm;
  }
  const unused=()=>{ running=null; };
  function angles(time) {
    if(!running) return rest.map((a,i)=>a+time*drift[i]);
    const {locks}=timing(running.calm);
    return running.from.map((from,i)=>{
      const goal=Math.PI*2*turns[i];
      return goal-(goal-from)*(1-gentle(running.t/locks[i]));
    });
  }
  const crankAngle=time=>running ? (running.calm?0:gentle(running.t/4.7)*Math.PI*14) : .7;
  // How clearly the sphere shows Split (0 is mist), and how far the view leans in.
  const clarity=()=>running ? smooth((running.t-(running.calm?.3:4.1))/(running.calm?.5:1.3)) : 0;
  const gaze=(t,calm)=>calm?0:smooth((t-4.4)/1.9);
  const locked=()=>running ? timing(running.calm).locks.filter(at=>running.t>=at).length : 0;

  // Rotate v round a unit axis (Rodrigues).
  function rotate(v,axis,angle) {
    const c=Math.cos(angle), s=Math.sin(angle);
    const dot=v[0]*axis[0]+v[1]*axis[1]+v[2]*axis[2];
    const cross=[axis[1]*v[2]-axis[2]*v[1],axis[2]*v[0]-axis[0]*v[2],axis[0]*v[1]-axis[1]*v[0]];
    return v.map((n,i)=>n*c+cross[i]*s+axis[i]*dot*(1-c));
  }
  // Both windings, so whichever side faces the camera is drawn.
  const panel=(mesh,p,material)=>{ surface(mesh,p,material); surface(mesh,[p[0],p[3],p[2],p[1]],material); };

  // The rings and crank, split into what lies behind the sphere and in front.
  function model(time) {
    const back=[], front=[], theta=angles(time);
    rings.forEach(([radius,metal],n)=>{
      const u=rotate(across,axes[n],theta[n]), w=rotate(upward,axes[n],theta[n]);
      const normal=rotate(toward,axes[n],theta[n]), count=44;
      const point=(k,r,depth)=>{
        const a=k*Math.PI*2/count, c=Math.cos(a)*r, s=Math.sin(a)*r;
        return centre.map((v,i)=>v+u[i]*c+w[i]*s+normal[i]*depth);
      };
      for(let k=0;k<count;k++) {
        const outer=radius+.1, inner=radius-.06, d=.07;
        const middle=point(k+.5,radius,0);
        const behind=middle.reduce((sum,v,i)=>sum+(v-centre[i])*toward[i],0)<-.03;
        const mesh=behind?back:front, material=k%11===0?ivory:k%2?metal:dark;
        panel(mesh,[point(k,inner,d),point(k,outer,d),point(k+1.04,outer,d),point(k+1.04,inner,d)],k%2?metal:brass);
        panel(mesh,[point(k,outer,d),point(k,outer,-d),point(k+1.04,outer,-d),point(k+1.04,outer,d)],material);
        panel(mesh,[point(k,inner,d),point(k,inner,-d),point(k+1.04,inner,-d),point(k+1.04,inner,d)],dark);
      }
      // A star on each ring: they line up one above another when it is set.
      const star=point(count/4,radius,.1);
      const mesh=star.reduce((sum,v,i)=>sum+(v-centre[i])*toward[i],0)<-.03?back:front;
      box(mesh,star[0],star[1],star[2]-.09,.2,.2,.2,ivory,1,turnedToUs);
    });
    // The crank on the near side of the pedestal.
    const a=crankAngle(time), cx=machine.x+.78*.25+.626*1.5, cy=machine.y-.626*.25+.78*1.5, cz=1.05;
    for(let k=0;k<20;k++) {
      const b=k*Math.PI/10+a;
      box(front,cx+.78*Math.cos(b)*.46,cy-.626*Math.cos(b)*.46,cz+Math.sin(b)*.46-.06,.13,.13,.13,k%5?bronze:brass,1,turnedToUs);
    }
    for(let k=1;k<4;k++) {
      const b=a;
      box(front,cx+.78*Math.cos(b)*.13*k,cy-.626*Math.cos(b)*.13*k,cz+Math.sin(b)*.13*k-.05,.12,.12,.1,dark,1,turnedToUs);
    }
    box(front,cx+.78*Math.cos(a)*.52+.626*.12,cy-.626*Math.cos(a)*.52+.78*.12,cz+Math.sin(a)*.52-.09,.18,.18,.2,ivory,1,turnedToUs);
    box(front,cx-.626*.2,cy-.78*.2,cz-.1,.24,.4,.2,dark,1,turnedToUs);
    return {back,front};
  }

  // The glass sphere. As it clears, the mist parts into evening light.
  function glass(ctx,u,v,r,time,clear) {
    const halo=ctx.createRadialGradient(u,v,r*.8,u,v,r*(1.9+clear*.7));
    halo.addColorStop(0,`rgba(255,214,130,${.26+.34*clear})`); halo.addColorStop(1,"rgba(255,214,130,0)");
    ctx.fillStyle=halo; ctx.fillRect(u-r*3,v-r*3,r*6,r*6);
    ctx.save();
    ctx.beginPath(); ctx.arc(u,v,r,0,Math.PI*2); ctx.clip();
    const deep=ctx.createRadialGradient(u-r*.3,v-r*.35,0,u,v,r*1.15);
    deep.addColorStop(0,"#9fd6e6"); deep.addColorStop(.55,"#2d5c8c"); deep.addColorStop(1,"#14183a");
    ctx.fillStyle=deep; ctx.fillRect(u-r,v-r,r*2,r*2);
    // Mist turning inside, with a few stars.
    ctx.lineCap="round";
    for(let i=0;i<5;i++) {
      const a=time*(.5+i*.13)*(i%2?1:-1)+i*1.7;
      ctx.strokeStyle=`rgba(222,246,255,${(.3-i*.03)*(1-clear)})`; ctx.lineWidth=r*(.2-i*.022);
      ctx.beginPath(); ctx.ellipse(u,v+Math.sin(a*.7)*r*.18,r*(.34+i*.13),r*(.17+i*.07),a*.4,a,a+3.3); ctx.stroke();
    }
    for(let i=0;i<14;i++) {
      ctx.fillStyle=`rgba(255,244,205,${(.35+.5*Math.abs(Math.sin(time*2+i*2.4)))*(1-clear*.8)})`;
      ctx.fillRect(u+(noise(i,1,83)-.5)*r*1.7,v+(noise(i,2,83)-.5)*r*1.7,r*.05,r*.05);
    }
    if(clear>.01) {
      const sky=ctx.createLinearGradient(u,v-r,u,v+r);
      sky.addColorStop(0,"#8fa4d8"); sky.addColorStop(.6,"#ffd7a0"); sky.addColorStop(1,"#e79a74");
      ctx.globalAlpha=clear;
      ctx.fillStyle=sky; ctx.fillRect(u-r,v-r,r*2,r*2);
      ctx.globalAlpha=1;
    }
    ctx.restore();
    // Rim and the shine on the glass.
    ctx.strokeStyle="rgba(255,236,190,.9)"; ctx.lineWidth=r*.055;
    ctx.beginPath(); ctx.arc(u,v,r,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle="rgba(255,255,255,.75)"; ctx.lineWidth=r*.09;
    ctx.beginPath(); ctx.arc(u,v,r*.78,3.55,4.55); ctx.stroke();
    ctx.fillStyle="rgba(255,255,255,.85)";
    ctx.beginPath(); ctx.arc(u+r*.42,v+r*.5,r*.055,0,Math.PI*2); ctx.fill();
  }

  // Over the whole screen: the way opens. Home is seen through the glass as it
  // swells past every edge; `before` is the picture of Pula it pushes aside.
  function screen(ctx,W,H,{t,calm,at,radius,before}) {
    const marks=timing(calm), start=marks.switch-marks.open;
    if(t<start || !before) return;
    const k=smooth((t-start)/marks.open);
    if(k>=1) return;
    ctx.save();
    if(calm) {
      ctx.globalAlpha=1-k; ctx.drawImage(before,0,0,W,H); ctx.restore();
      return;
    }
    const r=radius+(Math.hypot(W,H)*1.05-radius)*k*k;
    const cx=at[0]+(W/2-at[0])*k, cy=at[1]+(H/2-at[1])*k;
    const outside=new Path2D();
    outside.rect(0,0,W,H); outside.arc(cx,cy,r,0,Math.PI*2);
    ctx.save(); ctx.clip(outside,"evenodd"); ctx.drawImage(before,0,0,W,H); ctx.restore();
    // The curve of the glass, clearing as it grows, and its burning rim.
    const tint=ctx.createRadialGradient(cx,cy,r*.45,cx,cy,r);
    tint.addColorStop(0,`rgba(255,226,170,${.35*(1-k)*(1-k)})`); tint.addColorStop(1,`rgba(255,196,110,${.55*(1-k)})`);
    ctx.fillStyle=tint;
    ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
    ctx.globalCompositeOperation="lighter";
    for(const [width,alpha] of [[26+k*60,.14],[9+k*18,.4],[2+k*4,.95]]) {
      ctx.strokeStyle=`rgba(255,224,150,${alpha*(1-k*.6)})`; ctx.lineWidth=width;
      ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke();
    }
    ctx.restore();
  }

  return {centre,sphere,timing,turn,rest:unused,model,glass,screen,clarity,gaze,locked,
    get running() { return running && {t:running.t,calm:running.calm}; }};
})();
