"use strict";

// The Wanderers: a male and a female figure of fog and shadow. Each is a tall
// dark body whose edges come apart into smoke, with glowing eyes, a rune core
// and a trail of mist. hero.js calls World.wanderer from World.avatar when
// the look's `figure` is wandererM or wandererF.
//
// What the editor colours: Outfit colour is the cloth, Metal the plates and
// horns, Lantern light the eyes, runes and sparks. Hats, hair and outfits are
// not used: the Wanderer wears its own hood. Held items, back items and the
// aura still work.
(() => {
  const {materials}=World;
  const dye=(r,g,b)=>({color:[r,g,b],texture:"fine",lit:true});
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const tint=(m,toward,t)=>dye(...mix(m.color,toward,t));

  const kept=new Map();
  function palette(look) {
    const key=[look.cloak,look.metal,look.light,look.capeColor].join();
    let set=kept.get(key);
    if (set) return set;
    const {cloth,coat}=World.cloaks[look.cloak];
    const metal=World.metals[look.metal];
    const glow=World.lights[look.light].material;
    const capeCloth=World.cloaks[look.capeColor].cloth;
    set={
      body:tint(cloth,[84,92,124],.30),          // the main cloth, near black
      deep:tint(cloth,[0,0,6],.62),             // folds and the underside
      lining:tint(coat,[130,142,186],.22),         // edges and layered cloth
      mist:tint(coat,[214,224,242],.62),        // light fog
      haze:tint(cloth,[150,164,200],.52),       // dim fog
      void:dye(6,6,12),                         // the empty face
      plate:tint(metal.plate,[40,44,60],.30),   // dark worked metal
      edge:metal.trim,                          // bright metal edge
      glow,
      soft:tint(glow,[255,255,255],.55),        // the hot centre of a glow
      dim:tint(glow,[0,0,10],.50),              // a glow turned low
      ribbon:tint(World.cloaks[look.capeColor].coat,[10,12,22],.10)     // scarf and ribbons
    };
    kept.set(key,set);
    return set;
  }

  // ctx: part/form/free from World.avatar, the clock and the pose.
  function wanderer(ctx) {
    const {part,form,free,time:t,moving,step,cast,beam,thrust,look}=ctx;
    const female=look.figure==="wandererF";
    const P=palette(look);
    const {body,deep,lining,mist,haze,plate,edge,glow,soft,dim}=P;
    const gait=step/.23;                     // -1 … 1
    const breath=Math.sin(t*2.2)*.012;
    const lag=moving ? .20 : .035+Math.sin(t*1.3)*.012;   // how far cloth trails
    const fw=moving ? .07 : 0;               // the lean into a walk
    const beamOn=Boolean(beam);
    const blink=(t%4.3)<.11 ? .2 : 1;
    const flare=1+cast*.7;                   // eyes burn brighter in a cast
    const sx=female ? .37 : .51;             // shoulder line
    const wave=(speed,phase)=>Math.sin(t*speed+phase);

    // A tapering spike built from stacked boxes.
    const spike=(x,y,z,w,h,mat,n=3,lean=0)=>{
      for (let i=0;i<n;i++) {
        const k=1-i/n*.75;
        part(x+lean*i,y,z+i*h,w*k,w*k,h,mat);
      }
    };
    // A ribbon of boxes that streams behind and flutters.
    const ribbon=(x,y,z,run,len,width,mat,phase,drop=.30)=>{
      for (let i=0;i<len;i++) {
        const f=i/len;
        part(x+run*f*.20+wave(3.1,phase+f*3.2)*.06*f,
          y-(.07+lag*.55)*i+wave(2.4,phase+f*2)*.03*f,
          z-f*drop*len*.5+wave(3.6,phase+f*3)*.05*f,
          width*(1-f*.45),.10,.15,i>len-3 ? mist : mat);
      }
    };

    // ---- legs ------------------------------------------------------------
    for (const side of [-1,1]) {
      const stride=side*step;
      const tuck=side<0 ? beam*.2 : 0;
      const lift=Math.max(0,stride)*.4+tuck, back=stride-tuck*.6;
      if (female) {
        // Slender, with the shins coming apart into smoke.
        part(side*.12,back*.4,.46+tuck,.14,.19,.40,body);
        part(side*.12,back*.8,.12+lift*.8,.11,.14,.36,deep);
        part(side*.12,back+.05,.04+lift,.12,.27,.07,deep);
        part(side*.12,back+.17,.04+lift,.09,.08,.05,glow);
        part(side*.12,back*.8+.075,.30+lift*.8,.13,.025,.025,glow);
      } else {
        part(side*.18,back*.4,.58+tuck,.22,.25,.34,body);
        part(side*.18,back*.6+.05,.47+lift*.5+tuck*.6,.21,.22,.11,plate);
        part(side*.18,back*.8,.21+lift*.8,.17,.20,.28,deep);
        part(side*.18,back*.8+.11,.24+lift*.8,.13,.05,.22,plate);
        part(side*.18,back+.03,.05+lift,.22,.35,.14,plate);
        part(side*.18,back+.20,.05+lift,.16,.14,.07,edge);
        part(side*.18,back*.8,.40+lift*.5,.20,.22,.04,lining);
      }
    }

    // ---- skirt: torn cloth around the hips ---------------------------------
    if (female) {
      // Two rings of petals that swing out when she moves.
      for (const [ring,count,length,mat,spread] of [[0,10,.52,body,.40],[1,10,.44,lining,.30]]) {
        for (let i=0;i<count;i++) {
          const a=i*Math.PI*2/count+ring*.35, ca=Math.cos(a), sa=Math.sin(a);
          const torn=((i*7+ring*3)%4)*.07;
          const trail=sa<0 ? -sa*lag*.9 : 0;
          const swell=1+Math.abs(gait)*.14+wave(2.2,i)*.04;
          const r=spread*swell;
          part(ca*r,sa*r-trail+fw*.4,.74-length-torn+ring*.07,.21,.10,length+torn,mat,a+Math.PI/2);
          part(ca*(r+.07),sa*(r+.07)-trail*1.5+fw*.4,.74-length-torn-.14+ring*.07,.14,.08,.16,i%2 ? mist : haze,
            a+Math.PI/2);
        }
      }
    } else {
      // Tattered loin strips front and back, and side tassets.
      for (let i=-2;i<=2;i++) {
        const len=.40+((i*5+10)%3)*.07;
        part(i*.14,.22+fw*.3+wave(2.5,i)*.015,.78-len,.13,.08,len,i%2 ? lining : body);
        part(i*.15,-.22-lag*.7+wave(2.2,i+2)*.02,.78-len-.06,.14,.08,len+.06,i%2 ? body : deep);
      }
      for (const side of [-1,1]) part(side*.31,.02+side*gait*.05,.46,.10,.24,.34,plate);
    }

    // ---- cloak: ragged strips hung from the shoulders ------------------------
    const strips=female ? 9 : 7, reach=female ? .30 : .36;
    for (let j=0;j<strips;j++) {
      const u=(j/(strips-1)-.5)*2;
      const L=(female ? 1.15 : .95)*(1-Math.abs(u)*.28)+((j*5)%3)*.10;
      const pieces=5;
      for (let k=0;k<pieces;k++) {
        const f=k/pieces;
        const swing=wave(2.4,j*.8+f*2.2)*.04*f+(moving ? wave(9,j+f*2)*.03*f : 0);
        const z=1.46-L*f-.12;
        const wide=(female ? .13 : .17)*(1-f*.35);
        const mat=k===pieces-1 ? mist : k===pieces-2 ? haze : (j+k)%2 ? body : lining;
        part(u*reach*(1+f*.22)+swing,-.31-f*.12-lag*f*1.05-Math.abs(u)*.03+fw*.3,
          z,wide,.07,L/pieces+.02,mat);
      }
      if (j%3===1) {
        const c=(t*.4+j*.23)%1;
        free(u*reach,-.36-lag*1.0-c*.2,.5-c*.2,.07*(1-c),.07*(1-c),.07*(1-c),glow,t+j);
      }
    }

    // ---- torso -------------------------------------------------------------
    const bz=fw*.6;
    if (female) {
      form(0,fw*.3,.76,[[0,.20],[.24,.18],[.44,.28+breath*.6],[.60,.24],[.74,.15]],body,.80);
      form(0,fw*.3,.78,[[0,.235],[.06,.24]],edge,.82);                         // belt
      for (let i=0;i<6;i++) part(0,.205+fw*.3+(i>2 ? .015 : 0),.92+i*.085,.09,.03,.03,glow); // laces
      part(0,.25+fw*.5,1.28,.20,.05,.17,plate);                                // breastplate
      part(0,.28+fw*.5,1.34,.07,.03,.09,soft);
      for (const side of [-1,1]) {
        part(side*.30,.03,1.40,.28,.28,.07,plate);                             // slim spaulders
        part(side*.34,.03,1.46,.20,.22,.06,edge);
        spike(side*.40,0,1.46,.07,.07,plate,3,side*.01);
      }
      form(0,fw*.6-.03,1.46,[[0,.19],[.08,.23],[.26,.30],[.34,.22]],deep,.80); // flared high collar
      part(0,-.17+fw*.6,1.58,.50,.09,.30,deep);
      part(0,-.20+fw*.6,1.66,.60,.07,.24,lining);
      // A sash with two long ends.
      part(.0,.215+fw*.3,.82,.30,.04,.05,glow);
      ribbon(.14,-.14,.74,1,7,.11,P.ribbon,0.7,.55);
      ribbon(-.17,-.13,.74,-1,6,.11,P.ribbon,2.1,.55);
    } else {
      form(0,fw*.3,.78,[[0,.31],[.20,.30],[.36,.28]],body,.82);                // abdomen
      form(0,fw*.3,.80,[[0,.325],[.07,.33]],plate,.84);                        // belt
      part(0,.28+fw*.3,.80,.14,.05,.10,edge);                                  // buckle
      form(0,fw*.5,1.08,[[0,.26],[.16,.35+breath],[.36,.38+breath],[.50,.30]],body,.80);   // chest
      for (const z of [1.10,1.19,1.28]) part(0,.25+fw*.5,z,.38-(z-1.10)*.3,.07,.07,plate);  // ribs plate
      part(0,.30+fw*.5,1.14,.24,.05,.30,deep);
      // The rune core: a diamond built from stacked bars.
      for (const [w,z] of [[.06,1.42],[.14,1.36],[.22,1.30],[.14,1.24],[.06,1.18]])
        part(0,.325+fw*.5,z,w*(1+Math.sin(t*3)*.12),.05,.06,z===1.30 ? soft : glow);
      for (const side of [-1,1]) {
        // Layered pauldrons with a spike and a glowing seam.
        part(side*.47,.0,1.50,.26,.32,.08,plate);
        part(side*.51,.0,1.42,.26,.34,.08,edge);
        part(side*.47,.0,1.58,.20,.26,.07,plate);
        spike(side*.58,.0,1.58,.14,.13,plate,4,side*.03);
        part(side*.50,.18,1.50,.20,.04,.03,glow);
      }
      form(0,fw*.8-.03,1.44,[[0,.30],[.10,.36],[.26,.31],[.34,.24]],deep,.86);  // high collar
      part(0,-.17+fw*.8,1.54,.64,.10,.32,deep);
      // A torn scarf with two long tails.
      form(0,.01+fw*.8,1.46,[[0,.26],[.09,.28]],lining,.90);
      ribbon(.20,-.12,1.38,1,6,.12,P.ribbon,0.4,.55);
      ribbon(.09,-.14,1.38,1,4,.10,lining,1.9,.55);
    }

    // ---- arms --------------------------------------------------------------
    const armLift=Math.max(0,cast)*.20;
    for (const side of [-1,1]) {
      const swing=side*step*.82+(side>0 ? cast*.28 : -cast*.11);
      const arm=beamOn ? 0 : swing;
      const raise=side>0 ? armLift : 0;
      const w=female ? .12 : .17;
      if (beamOn) {
        // Both arms reach out to cup the ball.
        const out=.56+.34*thrust, high=1+.12*thrust;
        for (let i=1;i<=4;i++) {
          const f=i/4;
          part(side*(sx-.12-.2*f),out*f,1.04+(high-1.02)*f,w+.02,.22,.19,i%2 ? body : lining);
          if (i===3) part(side*(sx-.12-.2*f),out*f+.02,1.04+(high-1.02)*f+.15,w*.7,.1,.04,glow);
        }
        part(side*.17,out+.12,high-.02,.14,.17,.22,soft);
        for (let i=0;i<4;i++) part(side*(.17+(i-1.5)*.025),out+.25,high+.02,.03,.12,.03,glow);
        // Smoke drawn into the hands.
        for (let i=0;i<9;i++) {
          const c=(t*.9+i*.111)%1, a=i*2.4+t*2;
          free(Math.cos(a)*.9*(1-c)*side*.5,Math.sin(a)*.5*(1-c)+out*c,1.0+(high-1)*c+Math.sin(a)*.3*(1-c),
            .09*(1-c)+.03,.09*(1-c)+.03,.09*(1-c)+.03,i%2 ? mist : glow,a);
        }
      } else {
        // Shoulder → upper arm → forearm → hand, hanging sleeve for her.
        part(side*sx,arm*.5,1.10+raise*.6,w,.21,.36,body);
        part(side*(sx+.015),arm*.9+raise*.8,.82+raise*1.3,w-.01,.19,.30,deep);
        part(side*(sx+.015),arm*.9+.01+raise*.8,.86+raise*1.3,w+.03,.17,.10,plate);       // bracer
        part(side*(sx+.015),arm*.9+.10+raise*.8,.93+raise*1.3,.04,.03,.04,glow);
        if (female) {
          // An open bell sleeve that hangs and sways.
          part(side*(sx+.02),arm*.9-.02+wave(2.6,side)*.02,.64+raise*1.3,.20,.22,.20,lining);
          part(side*(sx+.02),arm*.9-.04-lag*.3+wave(2.6,side+1)*.03,.50+raise*1.3,.15,.17,.16,mist);
        }
        part(side*(sx+.02),arm+raise*1.1,.62+raise*1.6,.12,.15,.13,female ? deep : plate);  // hand
        if (!female) {
          for (let f=-1;f<=1;f++) part(side*(sx+.02)+f*.04,arm+.11+raise*1.1,.62+raise*1.6,.03,.11,.03,edge);
          part(side*(sx+.02),arm+.04+raise*1.1,.72+raise*1.6,.06,.1,.03,edge);
        } else {
          for (let f=-1;f<=1;f++) part(side*(sx+.02)+f*.03,arm+.10+raise*1.1,.60+raise*1.6,.02,.12,.02,soft);
        }
      }
    }
    // A cast throws sparks off the right hand.
    if (cast>.05 && !beamOn) for (let i=0;i<5;i++) {
      const a=i*1.26+t*9;
      free(sx+.15+Math.cos(a)*.18*cast,.35+cast*.3+Math.sin(a)*.14*cast,.85+cast*.35+Math.sin(a*1.7)*.12,
        .08,.08,.08,i%2 ? soft : glow,a);
    }

    // ---- head --------------------------------------------------------------
    const hy=fw*.9;
    part(0,hy,1.44,.18,.18,.10,deep);
    if (female) {
      // A tall, slim hood with a long trailing veil.
      form(0,hy-.03,1.48,[[0,.25],[.09,.30],[.36,.31],[.58,.25],[.80,.10],[.94,.02]],body,.92);
      part(0,hy+.32,1.62,.34,.07,.36,P.void);
      part(0,hy+.31,1.88,.20,.05,.07,P.void);
      for (const side of [-1,1]) part(side*.16,hy+.33,1.66,.06,.06,.32,lining);
      part(0,hy+.34,1.97,.30,.06,.06,lining);
      // Veil strips across the lower face.
      for (const dx of [-.07,0,.07]) part(dx+wave(2.3,dx*9)*.01,hy+.345,1.50+Math.abs(dx),.04,.03,.17-Math.abs(dx),mist);
      // Eyes, tilted up at the outer corner.
      for (const side of [-1,1]) {
        part(side*.08,hy+.345,1.735,.14*flare,.04,.065*blink,glow);
        part(side*.15,hy+.345,1.77,.08,.03,.05*blink,soft);
        part(side*.08,hy+.335,1.72,.22*flare,.02,.12*blink,dim);
      }
      // A crescent diadem.
      for (let i=-3;i<=3;i++) part(i*.05,hy+.35,1.97+i*i*.014,.06,.04,.045,i===0 ? soft : edge);
      part(0,hy+.355,1.90,.06,.04,.07,glow);
      // A tall moon crown floating over the hood, tips up.
      for (let i=-4;i<=4;i++) part(i*.075,hy+.02,2.16+i*i*.026+Math.sin(t*2)*.01,.09,.07,.08+(Math.abs(i)>2 ? .06 : 0),
        Math.abs(i)>3 ? soft : i===0 ? soft : glow);
      part(0,hy+.02,2.12,.05,.05,.05,soft);
      // Long hair of smoke drifting from under the hood.
      for (let h=0;h<5;h++) {
        const x=(h-2)*.09;
        for (let i=0;i<7;i++) {
          const f=i/7;
          part(x*(1+f*.6)+wave(2.1,h*1.3+f*3)*.05*f,-.30-f*.12-lag*f*1.25+wave(1.7,h+f*2)*.03*f,
            1.80-f*.82+wave(3,h+f*2)*.03*f,.12*(1-f*.4),.09,.14,i>3 ? mist : i%2 ? haze : lining);
        }
      }
      // Twin ribbons from the hood.
      ribbon(.20,-.10,1.80,1,8,.09,P.ribbon,3.2,.46);
      ribbon(-.20,-.10,1.80,-1,8,.09,P.ribbon,4.4,.46);
    } else {
      // A heavy, peaked hood with antler horns.
      form(0,hy-.04,1.46,[[0,.32],[.12,.40],[.40,.41],[.62,.31],[.80,.13],[.92,.02]],body,.95);
      part(0,hy+.375,1.62,.32,.08,.34,P.void);
      part(0,hy+.36,1.86,.24,.06,.07,P.void);
      for (const side of [-1,1]) part(side*.185,hy+.385,1.64,.07,.07,.38,lining);
      part(0,hy+.39,2.00,.37,.07,.07,lining);
      // A broken half-mask over the mouth, with glowing cracks.
      part(0,hy+.39,1.53,.26,.06,.14,plate);
      for (const dx of [-.07,0,.07]) part(dx,hy+.425,1.55,.025,.02,.10,glow);
      part(0,hy+.425,1.60,.20,.02,.025,edge);
      for (const side of [-1,1]) {
        part(side*.095,hy+.41,1.77,.17*flare,.04,.08*blink,glow);
        part(side*.095,hy+.425,1.785,.09,.03,.04*blink,soft);
        part(side*.095,hy+.40,1.75,.25*flare,.02,.14*blink,dim);
        // A streak behind each eye when running.
        if (moving) part(side*.085,hy+.30,1.775,.04,.18,.025,dim);
        // Antler horns: a main beam sweeping up and out, with three tines.
        for (let k=0;k<7;k++) {
          const wd=.14-k*.014;
          part(side*(.30+k*.075+k*k*.004),hy-.04-k*.025,1.84+k*.15,wd,wd,.17,k>5 ? glow : k>4 ? edge : plate);
          if (k===2 || k===4 || k===5)
            for (let n=0;n<3;n++) part(side*(.36+k*.075+n*.07),hy-.06-k*.025,2.00+k*.15+n*.11,.09-n*.018,.09-n*.018,.13,
              n===2 ? glow : plate);
        }
        part(side*.88,hy-.20,2.90,.08,.08,.10,soft);
      }
      // Hood tail falling behind.
      for (let i=0;i<4;i++) part(0,-.14-i*.07-lag*i*.4+wave(2.5,i)*.02,1.84-i*.14,.18-i*.025,.11,.20,i>2 ? mist : body);
    }

    // ---- fog around the feet and the dissolving edges ---------------------------
    const ringCount=8;
    for (let i=0;i<ringCount;i++) {
      const a=t*.45*(i%2 ? -1 : 1)+i*Math.PI*2/ringCount;
      const r=.46+(i%3)*.12+Math.sin(t*1.7+i)*.05;
      const s=.20+(i%3)*.05;
      free(Math.cos(a)*r,Math.sin(a)*r*.85-(moving ? .12 : 0),.02+Math.sin(t*2+i)*.02,s,s*.8,s*.34,i%2 ? mist : haze,a);
    }
    if (moving) for (let i=0;i<6;i++) {
      const c=(t*2.3+i*.17)%1;
      const s=.26*(1-c)+.05;
      free(wave(7,i)*.10,-.50-c*1.1,.04+c*.18,s,s,s*.5,i%2 ? haze : mist,i);
    }
    // Wisps rising off the shoulders, head and hem.
    for (let i=0;i<10;i++) {
      const c=(t*(.30+(i%3)*.06)+i*.173)%1;
      const fromHead=i%2;
      const x=(i%5-2)*(female ? .13 : .18)+Math.sin(t*1.3+i*2)*.12;
      const y=-.08+Math.cos(t*1.1+i)*.10;
      const z=(fromHead ? 1.75 : 1.30)+c*.95;
      const s=(fromHead ? .10 : .13)*(1-c)+.015;
      free(x,y,z,s,s,s,i%3===0 ? glow : i%2 ? mist : haze,t+i);
    }
    // Shards that circle the body.
    const orbit=female ? 5 : 3;
    for (let i=0;i<orbit;i++) {
      const a=t*(female ? 1.1 : .7)+i*Math.PI*2/orbit, r=female ? .78+Math.sin(t*1.5+i)*.06 : .86;
      const z=(female ? .90+Math.sin(t*1.8+i*1.7)*.30 : 1.05+Math.sin(t*1.2+i*2)*.12);
      if (female) {
        // Little crescents: two bars forming a curve.
        free(Math.cos(a)*r,Math.sin(a)*r,z,.18,.07,.07,soft,a);
        free(Math.cos(a)*r,Math.sin(a)*r,z+.07,.10,.07,.07,glow,a);
      } else {
        for (let k=0;k<3;k++) free(Math.cos(a)*r,Math.sin(a)*r,z+k*.09,.14-k*.04,.14-k*.04,.09,k===2 ? glow : plate,a);
      }
    }
  }

  World.wanderer=wanderer;
  World.wandererPalette=palette;
})();
