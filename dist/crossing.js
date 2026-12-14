"use strict";

// The move from Roman Split to the Pula Arena, as it looks. pula-stage.js
// changes the areas over when `switched` turns true.
//
//   omen     the ground under the monster splits with light and bronze rings rise
//   shatter  the picture of Split breaks apart
//   passage  through the dark between the two, on the machine's three rings
//   arrival  an opening ring reveals the Arena; the monster falls into it
const Crossing=(()=>{
  const {noise}=World;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=v=>{ v=clamp(v); return v*v*(3-2*v); };
  const omen=1.8, shatter=1, passage=2.6, arrival=3.6, landing=1.15;
  const gold=a=>`rgba(255,206,110,${a})`, ivory=a=>`rgba(255,240,208,${a})`;

  function create({calm=false}={}) {
    let t=0, at=0, beatList=[], snapshot=null, shards=null;
    const api={switched:false,done:false,calm};

    function step(dt,ready=true) {
      beatList=[];
      const before=t, passed=x=>before<x && t>=x;
      if(calm) {
        // Reduced motion: a plain fade out, the change, and a fade in.
        t+=dt;
        if(!api.switched && t>=.5) api.switched=true;
        else if(api.switched && ready) {
          at+=dt;
          if(at>=1.7) api.done=true;
        }
        return;
      }
      if(passed(0) || before===0) beatList.push("stagger");
      if(!api.switched) {
        t+=dt;
        if(passed(omen)) beatList.push("break");
        if(t>=omen+shatter) api.switched=true;
        return;
      }
      // Hold in the passage until the far side is ready to be seen.
      if(t<omen+shatter+passage || !ready) { t+=dt; return; }
      t+=dt;
      const was=at;
      at+=dt;
      if(was<landing && at>=landing) beatList.push("land");
      if(at>=arrival) api.done=true;
    }
    // 0 while the view is still closing in, 1 once it has settled.
    api.settle=()=>calm?1:smooth(at/(arrival*.8));
    api.ignite=()=>calm?1:smooth((at-.5)/1.9);
    // How high above the sand the monster still is, in tiles; null when unseen.
    api.lift=()=>{
      if(calm) return 0;
      if(!api.switched) return 0;
      if(at<=.25) return null;
      const k=clamp((at-.25)/(landing-.25));
      return 17*(1-k*k);
    };
    // Its pose while it is torn loose.
    api.act=()=>{
      if(!api.switched) {
        const k=smooth(t/.5);
        return {lean:-.55*k,maw:k,spread:.75*k,pace:0};
      }
      if(at<landing) return {lean:-.3,maw:.8,spread:.9};
      const k=clamp((at-landing)/1.1);
      return {lean:.55*(1-k),maw:1-k*.8,spread:.7*(1-k),raise:Math.max(0,Math.sin(k*Math.PI))*.6};
    };
    api.shaking=()=>!calm && !api.switched ? clamp(t/omen)*9 : 0;

    // ---- on the ground round the monster (city coordinates) -----------------------
    function rays(ctx,view,x,y,grow,alpha) {
      const {project,unit}=view;
      ctx.lineCap="round";
      for(const [width,style] of [[.34,gold(.28*alpha)],[.12,gold(.85*alpha)],[.04,ivory(alpha)]]) {
        ctx.strokeStyle=style; ctx.lineWidth=unit*width;
        for(let i=0;i<14;i++) {
          let a=i*Math.PI/7+noise(i,1,51)*.3, px=x, py=y, d=0;
          const reach=(4+noise(i,2,51)*7)*grow;
          ctx.beginPath(); ctx.moveTo(...project(px,py,.08).slice(0,2));
          for(let k=0;d<reach;k++) {
            const leg=Math.min(.7,reach-d);
            px+=Math.cos(a)*leg; py+=Math.sin(a)*leg; d+=leg;
            a+=(noise(i,k,52)-.5)*.9;
            ctx.lineTo(...project(px,py,.08).slice(0,2));
          }
          ctx.stroke();
        }
      }
    }
    // Three bronze rings turning round it, as on the star machine.
    function rings(ctx,view,x,y,radius,z,spin,alpha) {
      const {project,unit}=view;
      for(let n=0;n<3;n++) {
        const tilt=[.35,1.15,-.8][n]+Math.sin(spin*(1+n*.3)+n)*.35, turn=spin*[1,-1.4,.8][n]+n*2.1;
        const r=radius*(1-n*.14), points=[];
        for(let i=0;i<=60;i++) {
          const a=i*Math.PI/30, u=Math.cos(a)*r, v=Math.sin(a)*r;
          const lx=u, ly=v*Math.cos(tilt), lz=v*Math.sin(tilt);
          points.push(project(x+lx*Math.cos(turn)-ly*Math.sin(turn),y+lx*Math.sin(turn)+ly*Math.cos(turn),z+lz));
        }
        for(const [width,style] of [[.55,gold(.2*alpha)],[.2,`rgba(150,100,44,${alpha})`],[.09,gold(alpha)],[.03,ivory(alpha)]]) {
          ctx.strokeStyle=style; ctx.lineWidth=unit*width;
          ctx.beginPath();
          points.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));
          ctx.stroke();
        }
        ctx.fillStyle=ivory(alpha);
        for(let i=0;i<12;i++) {
          const [u,v]=points[i*5];
          ctx.fillRect(u-unit*.07,v-unit*.07,unit*.14,unit*.14);
        }
      }
    }
    api.ground=(ctx,view,boss)=>{
      if(calm) return;
      ctx.save();
      ctx.globalCompositeOperation="lighter";
      if(!api.switched) {
        const k=clamp(t/omen);
        rays(ctx,view,boss.x,boss.y,smooth(t/1.3),k);
      } else if(at>landing && at<landing+1.2) {
        const k=(at-landing)/1.2;
        rays(ctx,view,boss.x,boss.y,.4+k*.8,1-k);
        for(const [r,width,alpha] of [[2+k*13,.5,(1-k)*.7],[1+k*9,.18,1-k]]) {
          ctx.strokeStyle=gold(alpha); ctx.lineWidth=view.unit*width;
          ctx.beginPath();
          for(let i=0;i<=56;i++) {
            const a=i*Math.PI/28, [u,v]=view.project(boss.x+Math.cos(a)*r,boss.y+Math.sin(a)*r,.1);
            if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    };
    api.air=(ctx,view,boss)=>{
      if(calm || api.switched) return;
      const k=smooth((t-.35)/1.2);
      if(k<=0) return;
      ctx.save();
      rings(ctx,view,boss.x,boss.y,9-3.2*k,1+5*k,t*(2+t*1.6),k);
      // A column of light climbs out of the split ground.
      ctx.globalCompositeOperation="lighter";
      const [u,v]=view.project(boss.x,boss.y,0), wide=view.unit*(1+3.4*smooth((t-1)/.9));
      const beam=ctx.createLinearGradient(u-wide,0,u+wide,0);
      beam.addColorStop(0,gold(0)); beam.addColorStop(.5,ivory(.6*smooth((t-.9)/.9))); beam.addColorStop(1,gold(0));
      ctx.fillStyle=beam;
      ctx.fillRect(u-wide,v-view.unit*40,wide*2,view.unit*40);
      ctx.restore();
    };

    // ---- over the whole screen ----------------------------------------------------
    // A burst of warm light. It is added to what is under it: blended over the
    // dark, a pale wash would only turn grey.
    function blaze(ctx,W,H,k) {
      const light=ctx.createRadialGradient(W/2,H*.46,0,W/2,H*.46,Math.hypot(W,H)*.62);
      light.addColorStop(0,`rgba(255,246,222,${k})`);
      light.addColorStop(.45,`rgba(255,206,128,${k*.92})`);
      light.addColorStop(1,`rgba(214,112,62,${k*.8})`);
      ctx.save();
      ctx.globalCompositeOperation="lighter";
      ctx.fillStyle=light; ctx.fillRect(0,0,W,H);
      ctx.restore();
    }
    function voidSky(ctx,W,H,time,figures) {
      const cx=W/2, cy=H*.46, far=Math.hypot(W,H)/2;
      const sky=ctx.createRadialGradient(cx,cy,0,cx,cy,far);
      sky.addColorStop(0,"#4a2a5e"); sky.addColorStop(.3,"#1d1442"); sky.addColorStop(1,"#05030d");
      ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
      // Stars rush outwards.
      ctx.lineCap="round";
      for(let i=0;i<220;i++) {
        const a=noise(i,1,61)*Math.PI*2, speed=.25+noise(i,2,61)*.8;
        const k=(noise(i,3,61)+time*speed*.55)%1, r=far*k*k*1.15+12;
        const tail=r-Math.min(r*.35,6+k*60);
        ctx.strokeStyle=i%5===0?gold(k):i%7===0?`rgba(150,230,220,${k})`:`rgba(236,232,255,${k*.9})`;
        ctx.lineWidth=.6+k*2;
        ctx.beginPath();
        ctx.moveTo(cx+Math.cos(a)*tail,cy+Math.sin(a)*tail);
        ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
        ctx.stroke();
      }
      // The three rings, graduated like a star machine.
      const size=Math.min(W,H)*.43;
      for(let n=0;n<3;n++) {
        const r=size*(1-n*.2), tilt=Math.abs(Math.sin(time*(.9+n*.35)+n*1.9))*.88+.1, turn=time*[.5,-.7,.9][n]+n*1.2;
        ctx.save();
        ctx.translate(cx,cy); ctx.rotate(turn);
        for(const [width,style] of [[16,gold(.14)],[7,"#8a5c26"],[3.4,"#e7b258"],[1.2,"#fff0c4"]]) {
          ctx.strokeStyle=style; ctx.lineWidth=width*size/300;
          ctx.beginPath(); ctx.ellipse(0,0,r,r*tilt,0,0,Math.PI*2); ctx.stroke();
        }
        ctx.strokeStyle="#ffe4a4"; ctx.lineWidth=1.4*size/300;
        for(let i=0;i<72;i++) {
          const a=i*Math.PI/36+time*.6, len=i%6?.035:.085;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r*tilt);
          ctx.lineTo(Math.cos(a)*r*(1-len),Math.sin(a)*r*tilt*(1-len));
          ctx.stroke();
        }
        ctx.restore();
      }
      // The hero and the monster fall through together.
      const spin=time*1.1;
      const draw=(figure,x,y,height,angle)=>{
        if(!figure) return;
        const scale=height/figure.h;
        ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
        ctx.drawImage(figure.canvas,-figure.w*scale/2,-figure.h*scale/2,figure.w*scale,figure.h*scale);
        ctx.restore();
      };
      draw(figures.boss,cx+Math.cos(spin)*size*.3,cy+Math.sin(spin)*size*.2,size*1.05,Math.sin(spin*.7)*.35);
      draw(figures.hero,cx-Math.cos(spin)*size*.52,cy-Math.sin(spin)*size*.36+size*.08,size*.3,spin*.9);
    }
    function makeShards(W,H,focus) {
      const cols=9, rows=6, points=[];
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
        const edge=i===0 || j===0 || i===cols || j===rows;
        points.push([W*i/cols+(edge?0:(noise(i,j,71)-.5)*W/cols*.8),H*j/rows+(edge?0:(noise(i,j,72)-.5)*H/rows*.8)]);
      }
      const list=[], id=(i,j)=>points[j*(cols+1)+i];
      for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
        const [a,b,c,d]=[id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1)];
        for(const tri of noise(i,j,73)>.5 ? [[a,b,c],[a,c,d]] : [[a,b,d],[b,c,d]]) {
          const mx=(tri[0][0]+tri[1][0]+tri[2][0])/3, my=(tri[0][1]+tri[1][1]+tri[2][1])/3;
          const dx=mx-focus[0], dy=my-focus[1], d=Math.hypot(dx,dy) || 1;
          const xs=tri.map(p=>p[0]), ys=tri.map(p=>p[1]);
          list.push({tri,mx,my,dx:dx/d,dy:dy/d,delay:d/Math.hypot(W,H)*.34,spin:(noise(i,j,74+list.length%3)-.5)*5,
            speed:.5+noise(i,j,75)*.8,box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});
        }
      }
      return list;
    }
    // Draws over the finished frame, in CSS pixels. `figures` are the hero and
    // the monster as pictures; `focus` is where the monster stands on screen.
    api.screen=(ctx,W,H,{focus,figures,density})=>{
      if(calm) {
        const cover=api.switched ? 1-clamp(at/.5) : clamp(t/.5);
        ctx.fillStyle=`rgba(8,5,16,${cover})`; ctx.fillRect(0,0,W,H);
        return;
      }
      if(!api.switched) {
        // A warm glare gathers before the break.
        if(t<omen) {
          const k=smooth((t-.7)/(omen-.7));
          const glare=ctx.createRadialGradient(focus[0],focus[1],0,focus[0],focus[1],Math.hypot(W,H)*.75);
          glare.addColorStop(0,ivory(.5*k*k)); glare.addColorStop(.35,gold(.16*k)); glare.addColorStop(1,"rgba(30,8,40,"+(.5*k)+")");
          ctx.fillStyle=glare; ctx.fillRect(0,0,W,H);
          return;
        }
        if(!snapshot || snapshot.width!==ctx.canvas.width || snapshot.height!==ctx.canvas.height) {
          snapshot=document.createElement("canvas");
          snapshot.width=ctx.canvas.width; snapshot.height=ctx.canvas.height;
          snapshot.getContext("2d",{willReadFrequently:true}).drawImage(ctx.canvas,0,0);
          shards=makeShards(W,H,focus);
        }
        const k=(t-omen)/shatter;
        voidSky(ctx,W,H,t,figures);
        for(const s of shards) {
          const p=clamp((k-s.delay)/(1-s.delay));
          const fly=p*p*s.speed*Math.max(W,H)*.9, shrink=1-p*.75, alpha=1-smooth((p-.6)/.4);
          if(alpha<=.01) continue;
          ctx.save();
          ctx.globalAlpha=alpha;
          ctx.translate(s.mx+s.dx*fly,s.my+s.dy*fly+p*p*H*.18);
          ctx.rotate(s.spin*p*p);
          ctx.scale(shrink,shrink*(1-Math.abs(Math.sin(p*s.spin))*.4));
          ctx.translate(-s.mx,-s.my);
          ctx.beginPath();
          s.tri.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
          ctx.closePath();
          ctx.save();
          ctx.clip();
          const [x0,y0,x1,y1]=s.box, w=x1-x0, h=y1-y0;
          if(w>0 && h>0) ctx.drawImage(snapshot,x0*density,y0*density,w*density,h*density,x0,y0,w,h);
          ctx.restore();
          ctx.strokeStyle=gold(Math.min(1,p*5)); ctx.lineWidth=2.4; ctx.stroke();
          ctx.restore();
        }
        if(k<.3) blaze(ctx,W,H,.85*(1-k/.3));
        return;
      }
      const along=t-omen-shatter;
      if(at<=0) {
        voidSky(ctx,W,H,t,figures);
        // A flash to step through.
        const flash=clamp((along-passage+.3)/.3);
        if(flash>0) blaze(ctx,W,H,flash);
        return;
      }
      // The ring opens on the Arena.
      const open=smooth(at/1.05), cx=focus[0], cy=focus[1], R=open*Math.hypot(W,H)*1.05;
      if(open<1) {
        ctx.save();
        const clip=new Path2D();
        clip.rect(0,0,W,H); clip.arc(cx,cy,R,0,Math.PI*2);
        ctx.clip(clip,"evenodd");
        voidSky(ctx,W,H,t,{});
        ctx.restore();
        for(const [width,style] of [[26,gold(.22)],[10,gold(.7)],[3,ivory(1)]]) {
          ctx.strokeStyle=style; ctx.lineWidth=width;
          ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.stroke();
        }
        ctx.strokeStyle=gold(.9); ctx.lineWidth=2;
        for(let i=0;i<48;i++) {
          const a=i*Math.PI/24+t*1.4;
          ctx.beginPath();
          ctx.moveTo(cx+Math.cos(a)*(R+8),cy+Math.sin(a)*(R+8));
          ctx.lineTo(cx+Math.cos(a)*(R+(i%4?16:28)),cy+Math.sin(a)*(R+(i%4?16:28)));
          ctx.stroke();
        }
      }
      const flash=1-clamp(at/.45);
      if(flash>0) blaze(ctx,W,H,flash);
    };
    // Whether the city underneath is wholly hidden.
    Object.defineProperty(api,"covered",{get:()=>api.switched && (calm ? at<=0 : at<=0)});
    Object.defineProperty(api,"time",{get:()=>({t,at})});
    api.step=step;
    api.beats=()=>beatList;
    return api;
  }
  return {create,omen,shatter,passage,arrival,landing};
})();
