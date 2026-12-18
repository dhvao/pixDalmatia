"use strict";

// The granite sphinx of the Peristil: a lion lying with a king's head in a
// striped cloth, a cobra on the brow and human hands cupping an offering jar.
// Walk up to it and it rises off its dais and fights.
const Sphinx = (() => {
  const kind={name:"Peristil Sphinx",attack:"pounce",hp:300,
    catchphrase:"3,500 years on this plinth and you walk past without a selfie?"};
  // Square on its plinth, so the paws hang straight over the near edge.
  const restAngle=0;
  const wakeTime=.95, windTime=.72, leapTime=.52;
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  // What it does, in turn; below half health the sand joins in.
  const rounds=[["pounce","gaze","spikes"],["devils","pounce","gaze","spikes","pounce"]];
  const windups={pounce:windTime,gaze:.95,spikes:.85,devils:1};

  function create(area,player,{dist,point,direction,inSight,slide,hurtPlayer,effect},spawn=area.sphinx,cat={}) {
    const {x,y,approach,landing}=spawn;
    Object.assign(cat,{id:1,kind:"sphinx",large:true,labelHeight:3.3,hitRadius:.8,x,y,home:{x,y},angle:restAngle,approach,
      hp:kind.hp,maxHp:kind.hp,hurt:0,fall:0,stun:0,dormant:true,alert:false,
      phase:"rest",rise:0,gait:0,pace:0,flank:1,brake:0,prowl:0,recovery:0,wind:null,pounce:null,
      hazards:[],count:0,busy:0,enraged:false,glow:0,eyeHeight:2.6});
    let path=[],routeWait=0;
    const hurt=amount=>hurtPlayer(amount,"sphinx");
    const heading=dir=>Math.atan2(-dir.x,dir.y);
    function turn(dir,dt) {
      const delta=heading(dir)-cat.angle;
      cat.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*9);
    }
    function walkTo(goal,speed,dt) {
      let next=goal;
      if (!area.canTravel(cat,goal)) {
        if (routeWait<=0) {
          path=area.route(cat,Math.floor(goal.x),Math.floor(goal.y)) || [];
          // From a fractional start, go through the current centre before a tight corner.
          if (path.length && !area.canTravel(cat,path[0])) {
            path.unshift({x:Math.floor(cat.x)+.5,y:Math.floor(cat.y)+.5});
          }
          routeWait=.45;
        }
        while (path.length && dist(cat,path[0])<.04) path.shift();
        if (!path.length) return;
        next=path[0];
      } else { path=[]; routeWait=0; }
      const dir=direction(cat,next), step=Math.min(speed*dt,dist(cat,next));
      if (step<.001) return;
      turn(dir,dt);
      if (slide(cat,dir,step)) {
        cat.gait+=step*3.9;
        cat.pace=1;
      } else routeWait=0;
    }
    function crossDais(dt,outward) {
      cat.rise=Math.max(0,Math.min(1,cat.rise+(outward?dt:-dt)/wakeTime));
      const t=smooth(cat.rise);
      cat.x=mix(x,landing.x,t); cat.y=mix(y,landing.y,t);
      if (outward && cat.rise>=1) { cat.phase="hunt"; cat.recovery=.55; effect("quake",cat,.55,{radius:2.4}); }
      if (!outward && cat.rise<=0) {
        cat.phase="rest"; cat.dormant=true; cat.alert=false; cat.approach=approach;
        cat.angle=restAngle; cat.pace=0;
      }
    }
    function windup(attack) {
      const duration=windups[attack];
      cat.angle=heading(direction(cat,player));
      cat.wind={own:true,attack,aim:point(player),duration,left:duration,radius:1.35};
      cat.count++;
    }
    function release(wind) {
      const rest=cat.enraged?1.05:1.5;
      if (wind.attack==="pounce") {
        const aim=wind.aim;
        cat.pounce={dir:direction(cat,aim),distance:dist(cat,aim),age:0,duration:leapTime,hit:false};
        return;
      }
      const a=Math.atan2(wind.aim.y-cat.y,wind.aim.x-cat.x);
      cat.recovery=rest;
      if (wind.attack==="gaze") {
        const side=cat.count%2?1:-1;
        StatueFx.add(cat,{type:"gaze",x:cat.x,y:cat.y,from:a-.9*side,to:a+.9*side,delay:.15,sweep:1.25,length:7.5,damage:15});
        cat.busy=1.45;
      } else if (wind.attack==="spikes") {
        for (const fan of cat.enraged?[-.42,0,.42]:[0]) for (let i=0;i<7;i++) {
          const r=1.3+i*.95;
          StatueFx.add(cat,{type:"zone",style:"obelisk",x:cat.x+Math.cos(a+fan)*r,y:cat.y+Math.sin(a+fan)*r,
            r:.6,delay:.14+i*.11,life:.85,damage:13});
        }
        effect("quake",cat,.5,{radius:2});
        cat.busy=.6;
      } else {
        for (let i=0;i<3;i++) {
          const b=a+(i-1)*2.1;
          StatueFx.add(cat,{type:"devil",x:cat.x+Math.cos(b)*1.6,y:cat.y+Math.sin(b)*1.6,
            delay:.6,life:5.5,speed:1.7,damage:9,seed:i*2.3});
        }
        cat.busy=.5;
      }
    }
    function stepEnemy(e,dt) {
      if (!cat.hp) { cat.fall=Math.max(0,cat.fall-dt); cat.hazards=[]; return; }
      cat.glow+=dt;
      cat.hurt=Math.max(0,cat.hurt-dt);
      cat.pace=Math.max(0,cat.pace-dt*6);
      cat.brake=Math.max(0,cat.brake-dt);
      cat.prowl=Math.max(0,cat.prowl-dt*4);
      routeWait-=dt;
      if (!cat.enraged && cat.hp<=cat.maxHp/2) {
        cat.enraged=true; cat.count=0;
        effect("quake",cat,.7,{radius:3});
      }
      // A stagger shuts its eyes; what has already left it runs on.
      if (cat.stun>0) { cat.busy=0; cat.hazards=cat.hazards.filter(h=>h.type!=="gaze"); }
      StatueFx.step(cat,dt,player,{hurt,effect,sight:inSight});
      if (cat.dormant) {
        if (dist(cat,player)>4.1 || !inSight(cat,player)) return;
        cat.phase="rise"; cat.dormant=false; cat.alert=true; cat.approach=null;
      }
      if (cat.stun>0) { cat.stun=Math.max(0,cat.stun-dt); return; }
      if (cat.phase==="rise" || cat.phase==="settle") {
        crossDais(dt,cat.phase==="rise");
        return;
      }
      // Once awake the sphinx never returns to its plinth: it hunts until one of you falls.
      const gap=dist(cat,player);
      if (cat.phase==="return") {
        if (gap<4.1 && dist(spawn,player)<8 && inSight(cat,player)) {
          cat.phase="hunt"; cat.alert=true; cat.recovery=.6;
        } else if (dist(cat,landing)<.045) {
          cat.phase="settle"; cat.angle=restAngle;
        } else walkTo(landing,2.25,dt);
        return;
      }
      if (cat.wind) {
        cat.wind.left-=dt;
        if (cat.wind.left<=0) {
          const wind=cat.wind;
          cat.wind=null;
          release(wind);
        }
        return;
      }
      if (cat.pounce) {
        const leap=cat.pounce;
        const elapsed=Math.min(dt,leapTime-leap.age);
        const clear=slide(cat,leap.dir,leap.distance*elapsed/leapTime);
        leap.age+=elapsed;
        if (!leap.hit && leap.age>leapTime*.6 && dist(cat,player)<.95 && inSight(cat,player)) {
          hurtPlayer(14,"sphinx"); leap.hit=true;
        }
        if (!clear || leap.age>=leapTime) {
          if (!leap.hit && dist(cat,player)<1.35 && inSight(cat,player)) hurtPlayer(14,"sphinx");
          // The paving bursts where it lands: the blow is dealt above.
          StatueFx.add(cat,{type:"zone",style:"slam",x:cat.x,y:cat.y,r:1.35,delay:.001,life:.6,damage:0,hit:true});
          effect("impact",cat,.22);
          Object.assign(cat,{pounce:null,brake:.27,recovery:cat.enraged?1.05:1.5,flank:-cat.flank});
        }
        return;
      }
      if (cat.busy>0) {
        cat.busy=Math.max(0,cat.busy-dt);
        const beam=cat.hazards.find(h=>h.type==="gaze");
        if (beam) { const a=beam.angle ?? beam.from; cat.angle=heading({x:Math.cos(a),y:Math.sin(a)}); }
        return;
      }
      cat.recovery=Math.max(0,cat.recovery-dt);
      const dir=direction(cat,player);
      if(cat.brake>0) return;
      const round=rounds[cat.enraged?1:0], next=round[cat.count%round.length];
      const sight=inSight(cat,player);
      const ready=next==="pounce" ? gap<=3.4 && area.canTravel(cat,player) : gap<=7 && sight;
      if (!cat.recovery && ready) windup(next);
      else if (cat.recovery>0 && gap<3.8 && sight) {
        // Shoulder past the player after landing, then turn for another pass.
        const goal={x:cat.x+dir.y*cat.flank-dir.x*.26,y:cat.y-dir.x*cat.flank-dir.y*.26};
        if (area.canTravel(cat,goal)) {
          cat.prowl=1;
          walkTo(goal,1.45,dt);
        } else turn(dir,dt);
      } else walkTo(player,2.3,dt);
    }
    return {enemies:[cat],stepEnemy};
  }

  const stone=color=>({color,texture:"fine",sculpture:true});
  const granite=stone([70,73,82]), flank=stone([90,93,104]), edge=stone([132,134,144]);
  const basalt=stone([38,40,48]), pale=stone([168,164,160]), fleck=stone([128,98,96]);
  const eye=stone([255,214,110]), ember=stone([255,126,62]), ink=stone([18,18,24]);
  let sleepingMesh;

  function model(cat,now,calm=false) {
    // head: 0 resting, 1 raised. paw: the near paw slid out over the edge.
    const head01=cat.head ?? (cat.dormant?0:1), paw=cat.paw ?? 0;
    const still=cat.dormant && !head01 && !paw;
    if (still && sleepingMesh?.x===cat.x && sleepingMesh.y===cat.y) return sleepingMesh.mesh;
    const mesh=[], c=Math.cos(cat.angle), s=Math.sin(cat.angle);
    const stride=cat.gait, pace=cat.pace*(calm?.35:1), up=smooth(cat.rise);
    const move=cat.wind?.attack;
    const wound=cat.wind ? smooth(1-cat.wind.left/cat.wind.duration) : 0;
    const during=name=>move===name ? wound : 0;
    const gazing=Math.max(during("gaze"),cat.hazards?.some(h=>h.type==="gaze") ? 1 : 0);
    const rearing=during("spikes"), howl=during("devils"), crouch=during("pounce");
    const flight=cat.pounce ? cat.pounce.age/leapTime : 0;
    const leap=Math.sin(Math.PI*flight), impact=(cat.brake ?? 0)/.27;
    // It swells as it comes off the dais.
    const S=mix(1,1.28,up);
    const floor=.055+.39*(1-up), lift=1.35*leap;
    const pitch=(cat.pounce ? Math.sin(2*Math.PI*flight)*.3 : -.14*crouch-.16*impact+.36*rearing)*(calm?.45:1);
    const roll=(cat.prowl ?? 0)*(cat.flank ?? 1)*.11*pace;
    // Local frame: u to its left side, v forward, z above the ground it is on.
    const place=(cx,cy,a,base,size)=>{
      const ca=Math.cos(a), sa=Math.sin(a);
      return (u,v,z)=>[cx+size*(u*ca-v*sa),cy+size*(u*sa+v*ca),base+size*z];
    };
    const own=place(cat.x,cat.y,cat.angle,floor+lift,S);
    const pos=(u,v,z)=>own(u,v,z+(v+.7)*pitch+u*roll);
    const breath=cat.dormant || calm ? 0 : .025*Math.sin(3*now);
    function oval(u,v,z,w,d,h,m,n=10,at=pos,size=S,angle=cat.angle) {
      const r=w*size, t=h*size, p=at(u,v,z); p[2]-=t;
      World.lathe(mesh,...p,[[0,r*.18],[t*.27,r*.72],[t*.86,r],[t*1.38,r*.94],[t*1.78,r*.62],[t*2,r*.16]],n,m,angle,d/w);
    }
    function bone(a,b,r0,r1,m,at=pos,sides=8) {
      const d=b.map((v,i)=>v-a[i]), len=Math.hypot(...d);
      if (len<.001) return;
      const axis=d.map(v=>v/len), yz=Math.hypot(axis[1],axis[2]);
      const n=yz>.001?[0,-axis[2]/yz,axis[1]/yz]:[0,1,0];
      const t=[axis[1]*n[2]-axis[2]*n[1],axis[2]*n[0]-axis[0]*n[2],axis[0]*n[1]-axis[1]*n[0]];
      const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
        const g=i*2*Math.PI/sides, cs=Math.cos(g)*r, sn=Math.sin(g)*r;
        return at(...p.map((v,j)=>v+n[j]*cs+t[j]*sn));
      });
      const lo=ring(a,r0), hi=ring(b,r1);
      for(let i=0;i<sides;i++) {
        const j=(i+1)%sides;
        World.surface(mesh,[lo[i],lo[j],hi[j],hi[i]],m);
      }
    }
    const quad=(points,m,at=pos)=>World.surface(mesh,points.map(p=>at(...p)),m);

    // The offering jar stays on the dais when its keeper leaves.
    const home=cat.home ?? cat;
    const jarAt=up>.02 ? place(home.x,home.y,restAngle,.445,1) : pos;
    const jarSize=up>.02 ? 1 : S, jarAngle=up>.02 ? restAngle : cat.angle;
    const jar=(du,dv,z,w,h,m)=>oval(du,1.57+dv,z,w,w,h,m,12,jarAt,jarSize,jarAngle);
    jar(0,0,.20,.23,.17,granite); jar(0,0,.37,.12,.05,flank); jar(0,0,.43,.17,.035,edge);

    // ---- the lion's body ---------------------------------------------------
    const stand=mix(0,.62,up), crouched=.3*crouch+.18*impact;
    const bob=.05*Math.cos(stride*2)*pace;
    const hip=.46+stand-crouched+bob, shoulder=.52+stand+.06*up-crouched*.7+breath+.07*Math.sin(stride*2)*pace;
    oval(0,-.72,hip,.54,.62,.42,granite,16);
    oval(0,-.16,(hip+shoulder)/2-.03,.45,.72,.37,granite,14);
    oval(0,.40,shoulder+.02,.53,.56,.50,flank,16);
    // A spine ridge, and speckles of red in the granite.
    for (let i=0;i<9;i++) {
      const v=-1.05+i*.18, z=mix(hip,shoulder,i/8)+.40-.05*Math.sin(Math.PI*i/8);
      oval(0,v,z,.07,.11,.035,edge,6);
    }
    for (let i=0;i<26;i++) {
      const u=Math.sin(i*7.31)*.5, v=-1.1+((i*.618)%1)*1.7;
      const z=mix(hip,shoulder,(v+1.1)/1.7)+Math.sqrt(Math.max(0,1-(u/.56)**2))*.34;
      oval(u,v,z,.022,.028,.018,i%3?edge:fleck,5);
    }
    if (cat.enraged) for (const side of [-1,1]) for (const [v0,z0,v1,z1] of [[-.9,.1,-.6,-.12],[-.6,-.12,-.3,.14],[.2,.22,.45,-.1],[.45,-.1,.62,.08]]) {
      const zb=v0<0?hip:shoulder, w=v0<0?.55:.54;
      bone([side*w,v0,zb+z0],[side*w,v1,zb+z1],.024,.024,ember,pos,4);
    }

    // ---- hind legs: folded along the flanks at rest, striding when up ------
    for (const side of [-1,1]) {
      const phase=stride+(side<0?Math.PI:0)+2.45;
      const step=Math.sin(phase)*(.36+.16*(cat.prowl ?? 0))*pace*up;
      const raise=Math.max(0,Math.cos(phase))*.22*pace*up+leap*.3;
      oval(side*.44,-.78,hip-.02,.25,.46,.38,flank,12);
      const knee=[side*mix(.60,.46,up),mix(-.30,-.46,up)+step*.3,mix(.24,hip-.30,up)+raise*.5];
      const heel=[side*mix(.62,.45,up),mix(-.95,-1.16,up)+step*.7-leap*.5,mix(.14,.34,up)+raise];
      const foot=[side*mix(.63,.45,up),mix(-.28,-.86,up)+step-leap*.65,.11+raise];
      bone([side*.45,-.80,hip-.05],knee,.24,.15,flank);
      bone(knee,heel,.15,.10,granite);
      bone(heel,foot,.11,.12,granite);
      oval(foot[0],foot[1]+.08,foot[2],.17,.25,.11,flank,10);
      for (const toe of [-.09,0,.09]) oval(foot[0]+toe,foot[1]+.29,foot[2]-.02,.055,.085,.06,edge,6);
    }

    // ---- forelegs: stretched out before it, with human hands --------------
    for (const side of [-1,1]) {
      const phase=stride+(side<0?Math.PI:0);
      const step=Math.sin(phase)*(.34+.16*(cat.prowl ?? 0))*pace*up;
      const raise=Math.max(0,Math.cos(phase))*.22*pace*up+rearing*.35*up;
      const reach=cat.pounce ? .7*leap : 0;
      const slid=side>0 ? paw*.3*(1-up) : 0;
      const top=[side*.36,.55,shoulder-.06];
      const elbow=[side*mix(.40,.43,up),mix(.42,.42,up)+step*.3+reach*.4,mix(.20,shoulder-.42,up)+raise*.5];
      const wrist=[side*mix(.30,.40,up),mix(1.24,.74,up)+step+reach+slid,mix(.13,.16,up)+raise];
      oval(side*.37,.52,shoulder-.04,.23,.30,.36,flank,12);
      bone(top,elbow,.21,.15,flank);
      bone(elbow,wrist,.145,.105,granite);
      if (up<.5) {
        // Hands: a broad palm and four long fingers closed round the jar.
        const [u,v,z]=wrist;
        oval(u-side*.02,v+.09,z,.11,.13,.075,pale,8);
        for (let f=0;f<4;f++) {
          const h=z+.09-f*.048;
          bone([u,v+.14,h],[u-side*.07,v+.30,h],.026,.023,pale,pos,5);
          bone([u-side*.07,v+.30,h],[u-side*.17,v+.38,h],.023,.018,pale,pos,5);
        }
        bone([u-side*.05,v+.08,z+.07],[u-side*.15,v+.22,z+.14],.03,.022,pale,pos,5);
      } else {
        oval(wrist[0],wrist[1]+.09,wrist[2]-.03,.18,.25,.12,flank,10);
        for (const toe of [-.1,0,.1]) {
          oval(wrist[0]+toe,wrist[1]+.31,wrist[2]-.05,.058,.09,.065,edge,6);
          bone([wrist[0]+toe,wrist[1]+.37,wrist[2]-.06],[wrist[0]+toe,wrist[1]+.47,wrist[2]-.13],.022,.004,pale,pos,4);
        }
      }
    }

    // ---- the tail, curled round the haunch at rest, lashing when up -------
    const swish=cat.dormant?0:(calm?0:.18*Math.sin(now*3.1))+.22*pace*Math.sin(stride)+(cat.flank ?? 1)*.3*crouch+howl*.4*Math.sin(now*11);
    const coiled=[[0,-1.24,.34],[-.36,-1.40,.16],[-.66,-1.18,.10],[-.80,-.80,.09],[-.80,-.42,.09],[-.73,-.14,.12]];
    const raised=[[0,-1.22,hip+.1],[.08,-1.58,hip],[.14+swish*.4,-1.86,hip+.12],
      [.22+swish,-1.9,hip+.46],[.24+swish,-1.66,hip+.74],[.16+swish,-1.36,hip+.82]];
    const tail=coiled.map((p,i)=>p.map((v,j)=>mix(v,raised[i][j],up)));
    for(let i=1;i<tail.length;i++) bone(tail[i-1],tail[i],.12-i*.009,.11-i*.009,flank);
    oval(...tail[tail.length-1],.11,.17,.12,basalt,8);

    // ---- neck, collar and the cartouche on its breast ----------------------
    const droop=1-head01;
    const headZ=shoulder+.98-.14*droop+.16*gazing+.2*howl+.1*leap-.08*impact;
    const headV=.66+.1*crouch+.2*leap+.14*impact+.14*gazing-.18*howl;
    bone([0,.44,shoulder+.16],[0,headV-.06,headZ-.24],.31,.24,granite);
    for (const [drop,wide,m] of [[0,.30,pale],[.11,.38,basalt],[.21,.45,edge]]) {
      // The broad collar, in rows from throat to breast.
      const arc=Array.from({length:9},(_,i)=>{
        const a=(i/8-.5)*2.5;
        return [Math.sin(a)*wide,.62+Math.cos(a)*.30+drop*.45,shoulder+.40-drop-Math.cos(a)*.12];
      });
      for (let i=1;i<arc.length;i++) bone(arc[i-1],arc[i],.052,.052,m,pos,5);
    }
    const ring=Array.from({length:11},(_,i)=>{const a=i*Math.PI/5; return [Math.cos(a)*.13,.99,shoulder-.06+Math.sin(a)*.20];});
    for (let i=1;i<ring.length;i++) bone(ring[i-1],ring[i],.022,.022,pale,pos,4);
    for (const [w,z] of [[.07,.06],[.04,-.01],[.075,-.08],[.05,-.15]]) bone([-w,1.0,shoulder+z],[w,1.0,shoulder+z],.018,.018,pale,pos,4);

    // ---- the head in its striped cloth -------------------------------------
    const H=(u,v,z)=>[u,headV+v,headZ+z];
    const box=(u,v,z,w,d,h,m)=>{
      const x0=u-w/2, x1=u+w/2, y0=v-d/2, y1=v+d/2;
      quad([H(x0,y1,z),H(x1,y1,z),H(x1,y1,z+h),H(x0,y1,z+h)],m);
      quad([H(x0,y0,z+h),H(x0,y1,z+h),H(x1,y1,z+h),H(x1,y0,z+h)],m);
      for (const xx of [x0,x1]) quad([H(xx,y0,z),H(xx,y1,z),H(xx,y1,z+h),H(xx,y0,z+h)],m);
    };
    oval(...H(0,-.10,.20),.38,.34,.28,granite,16);
    // Stripes over the crown.
    for (let i=-2;i<=2;i++) {
      const u=i*.13, top=Math.sqrt(1-(u/.40)**2);
      const arc=[[u,.19,.20+.19*top],[u,-.02,.20+.29*top],[u,-.24,.20+.24*top],[u,-.40,.20+.08*top]];
      for (let k=1;k<arc.length;k++) bone(H(...arc[k-1]),H(...arc[k]),.033,.033,i%2?basalt:pale,pos,5);
    }
    // The wings of the cloth flare out past the ears, band by band.
    for (const side of [-1,1]) {
      const profile=[[.40,.30],[.28,.40],[.16,.47],[.04,.54],[-.08,.60],[-.20,.63],[-.32,.58]];
      for (let i=1;i<profile.length;i++) {
        const [z0,w0]=profile[i-1], [z1,w1]=profile[i], m=i%2?basalt:edge;
        quad([H(side*.26,.02,z0),H(side*w0,-.08,z0),H(side*w1,-.08,z1),H(side*.26,.02,z1)],m);
        quad([H(side*w0,-.08,z0),H(side*w0*.82,-.30,z0),H(side*w1*.82,-.30,z1),H(side*w1,-.08,z1)],m);
      }
      // Lappets falling onto the chest.
      for (let i=0;i<7;i++) box(side*(.30-i*.006),.14+i*.012,-.36-i*.085,.20-i*.004,.11,.072,i%2?edge:basalt);
      // Ears set out from the cloth.
      oval(...H(side*.33,.08,.08),.055,.05,.11,flank,8);
    }
    bone(H(0,-.38,.02),H(0,-.52,-.55),.12,.06,basalt);
    box(0,.215,.245,.60,.06,.065,pale);
    // The cobra reared on the brow.
    bone(H(0,.24,.30),H(0,.30,.44),.034,.04,edge);
    oval(...H(0,.31,.50),.075,.035,.085,cat.enraged?ember:pale,8);
    oval(...H(0,.35,.52),.03,.03,.03,cat.enraged?ember:basalt,6);
    // Face.
    oval(...H(0,.09,.0),.26,.21,.30,flank,16);
    for (const side of [-1,1]) {
      bone(H(side*.035,.30,.125),H(side*.20,.255,.11),.022,.014,basalt,pos,5);
      oval(...H(side*.105,.285,.055),.078,.03,.045,ink,8);
      if (cat.alert) oval(...H(side*.105,.31,.055),.046+.024*gazing,.025,.028+.018*gazing,cat.enraged||gazing?ember:eye,8);
      else oval(...H(side*.105,.305,.055),.045,.02,.014,edge,6);
      oval(...H(side*.13,.255,-.055),.075,.05,.065,flank,8);
    }
    bone(H(0,.295,.09),H(0,.345,-.06),.028,.045,edge,pos,6);
    box(0,.285,-.135,.17,.045,.028,edge);
    const gape=.09*Math.max(gazing,howl,leap);
    box(0,.28,-.17-gape,.13,.04,.02+gape,ink);
    box(0,.27,-.20-gape,.14,.05,.03,edge);
    oval(...H(0,.21,-.23-gape),.12,.09,.075,flank,10);
    // The plaited beard, squared off.
    for (let i=0;i<4;i++) box(0,.25,-.36-i*.065-gape,.10+i*.012,.09,.058,i%2?edge:granite);

    if (still) sleepingMesh={x:cat.x,y:cat.y,mesh};
    return mesh;
  }
  return {kind,create,model};
})();
