"use strict";

const Sphinx = (() => {
  const kind={name:"Peristil Sphinx",attack:"pounce",hp:88,
    catchphrase:"3,500 years on this plinth and you walk past without a selfie?"};
  const restAngle=.42;
  const wakeTime=.95, windTime=.72, leapTime=.43;
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);

  function create(area,player,{dist,point,direction,inSight,slide,hurtPlayer,effect}) {
    const {x,y,approach,landing}=area.sphinx;
    const cat={id:1,kind:"sphinx",large:true,labelHeight:3.24,hitRadius:.67,x,y,angle:restAngle,approach,
      hp:kind.hp,maxHp:kind.hp,hurt:0,fall:0,stun:0,dormant:true,alert:false,
      phase:"rest",rise:0,gait:0,pace:0,flank:1,recovery:0,wind:null,pounce:null};
    let path=[],routeWait=0;
    function turn(dir,dt) {
      const angle=Math.atan2(-dir.x,dir.y), delta=angle-cat.angle;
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
      if (outward && cat.rise>=1) { cat.phase="hunt"; cat.recovery=.55; }
      if (!outward && cat.rise<=0) {
        cat.phase="rest"; cat.dormant=true; cat.alert=false; cat.approach=approach;
        cat.angle=restAngle; cat.pace=0;
      }
    }
    function stepEnemy(e,dt) {
      if (!cat.hp) { cat.fall=Math.max(0,cat.fall-dt); return; }
      cat.hurt=Math.max(0,cat.hurt-dt);
      cat.pace=Math.max(0,cat.pace-dt*6);
      routeWait-=dt;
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
        if (gap<4.1 && dist(area.sphinx,player)<8 && inSight(cat,player)) {
          cat.phase="hunt"; cat.alert=true; cat.recovery=.6;
        } else if (dist(cat,landing)<.045) {
          cat.phase="settle"; cat.angle=restAngle;
        } else walkTo(landing,2.25,dt);
        return;
      }
      if (cat.wind) {
        cat.wind.left-=dt;
        if (cat.wind.left<=0) {
          const aim=cat.wind.aim;
          cat.pounce={dir:direction(cat,aim),distance:dist(cat,aim),age:0,duration:leapTime,hit:false};
          cat.wind=null;
        }
        return;
      }
      if (cat.pounce) {
        const leap=cat.pounce;
        const elapsed=Math.min(dt,leapTime-leap.age);
        const clear=slide(cat,leap.dir,leap.distance*elapsed/leapTime);
        leap.age+=elapsed;
        if (!leap.hit && dist(cat,player)<.85 && inSight(cat,player)) {
          hurtPlayer(14,"sphinx"); leap.hit=true;
        }
        if (!clear || leap.age>=leapTime) {
          effect("impact",cat,.18); cat.pounce=null; cat.recovery=1.6; cat.flank*=-1;
        }
        return;
      }
      cat.recovery=Math.max(0,cat.recovery-dt);
      const dir=direction(cat,player);
      if (!cat.recovery && gap<=3.15 && area.canTravel(cat,player)) {
        cat.angle=Math.atan2(-dir.x,dir.y);
        cat.wind={aim:point(player),duration:windTime,left:windTime};
      } else if (cat.recovery>0 && gap<3.8 && inSight(cat,player)) {
        // Shoulder past the player after landing, then turn for another pass.
        const goal={x:cat.x+dir.y*cat.flank-dir.x*.26,y:cat.y-dir.x*cat.flank-dir.y*.26};
        if (area.canTravel(cat,goal)) walkTo(goal,1.25,dt);
        else turn(dir,dt);
      } else walkTo(player,2.2,dt);
    }
    return {enemies:[cat],stepEnemy};
  }

  const stone=color=>({color,texture:"fine",sculpture:true});
  const granite=stone([88,102,104]), flank=stone([106,119,116]), edge=stone([132,143,132]);
  const basalt=stone([46,60,64]), ochre=stone([177,147,88]), gold=stone([224,190,113]);
  const eye=stone([251,218,129]);
  let sleepingMesh;

  function model(cat,now) {
    if (cat.dormant && sleepingMesh?.x===cat.x && sleepingMesh.y===cat.y) return sleepingMesh.mesh;
    const mesh=[], c=Math.cos(cat.angle), s=Math.sin(cat.angle);
    const pos=(u,v,z)=>[cat.x+u*c-v*s,cat.y+u*s+v*c,z];
    const stride=cat.gait, pace=cat.pace, up=smooth(cat.rise);
    const wind=cat.wind ? 1-cat.wind.left/cat.wind.duration : 0;
    const leap=cat.pounce ? Math.sin(Math.PI*cat.pounce.age/leapTime) : 0;
    const floor=.055+.39*(1-up), lift=.63*leap;
    const breath=cat.dormant ? 0 : .023*Math.sin(3*now);
    const hip=floor+mix(.42,.85,up)+lift-.30*wind+.05*Math.cos(stride*2)*pace;
    const shoulder=hip+.15+.08*Math.sin(stride*2)*pace+breath-.20*wind;
    function oval(u,v,z,w,d,h,m,n=10) {
      World.lathe(mesh,...pos(u,v,z-h),[[0,w*.15],[h*.27,w*.72],[h*.86,w],
        [h*1.38,w*.94],[h*1.78,w*.61],[h*2,w*.15]],n,m,cat.angle,d/w);
    }
    function block(u,v,z,w,d,h,m) {
      World.box(mesh,...pos(u,v,z),w,d,h,m,1,cat.angle);
    }
    // Tapered stone between joints. The cross section follows the limb axis.
    function bone(a,b,r0,r1,m) {
      const d=b.map((v,i)=>v-a[i]), len=Math.hypot(...d);
      if (len<.001) return;
      const axis=d.map(v=>v/len), yz=Math.hypot(axis[1],axis[2]);
      const n=yz>.001?[0,-axis[2]/yz,axis[1]/yz]:[0,1,0];
      const t=[axis[1]*n[2]-axis[2]*n[1],axis[2]*n[0]-axis[0]*n[2],axis[0]*n[1]-axis[1]*n[0]];
      const ring=(p,r)=>Array.from({length:8},(_,i)=>{
        const ang=i*Math.PI/4, cs=Math.cos(ang)*r, sn=Math.sin(ang)*r;
        return pos(...p.map((v,j)=>v+n[j]*cs+t[j]*sn));
      });
      const lo=ring(a,r0),hi=ring(b,r1);
      for(let i=0;i<8;i++) {
        const j=(i+1)%8;
        World.surface(mesh,[lo[i],lo[j],hi[j],hi[i]],m);
      }
    }

    oval(0,-.30,hip,.48,1.02,.39,granite,14);
    oval(0,.37,shoulder,.51,.71,.52,flank,14);
    for (const side of [-1,1]) for (const front of [false,true]) {
      const v=front?.60:-.85, phase=stride+(side<0?Math.PI:0)+(front?0:2.45);
      const step=Math.sin(phase)*.34*pace;
      const foot=floor+.12+.22*Math.max(0,Math.cos(phase))*pace+lift;
      const reach=v+mix(front?.68:.38,front?.05:.09,up)+step+(front?.52:-.44)*leap;
      const legTop=front?shoulder:hip;
      oval(side*.34,v,legTop+.03,.25,front?.36:.48,front?.41:.43,flank);
      const joint=[side*.38,v+(front?-.10:.31)-step*.31,legTop-.22];
      const heel=[side*.39,reach-(front?.12:.23),foot+.12];
      bone([side*.34,v,legTop],joint,.205,.16,flank);
      bone(joint,heel,.16,.115,granite);
      oval(side*.39,reach,foot,.17,front?.32:.24,.12,edge);
      for (const toe of [-.09,0,.09]) oval(side*.39+toe,reach+(front?.21:.15),foot-.025,.063,.108,.072,flank,6);
    }
    // The carved oval and strokes on each shoulder catch the light in profile.
    for (const side of [-1,1]) {
      oval(side*.493,.37,shoulder+.08,.042,.175,.175,ochre,10);
      oval(side*.526,.37,shoulder+.08,.025,.127,.126,basalt,8);
      for (const stroke of [-.045,.045])
        block(side*.547,.37+stroke,shoulder+.015,.028,.035,.12,edge);
    }
    // The tip curls over the haunch at rest, lifts during the stalk and extends on takeoff.
    const swish=cat.dormant?0:.15*Math.sin(now*3.1)+.14*pace*Math.sin(stride);
    const tail=[[.09,-1.02,hip+.12],[.22,-1.34,hip+.02],
      [.40,-1.48-.15*up,hip-.04],[.57+swish,-1.51-.39*up,hip+.05+.19*up],
      [.70+swish,-1.37-.60*up-.14*leap,hip+.18+.41*up],
      [.73+swish,-1.16-.68*up-.28*leap,hip+.24+.56*up],
      [.62+swish,-.99-.59*up-.43*leap,hip+.27+.51*up]];
    for(let i=1;i<tail.length;i++) bone(tail[i-1],tail[i],.116-i*.008,.108-i*.008,flank);
    oval(...tail[tail.length-1],.103,.14,.155,basalt,8);

    const head=shoulder+.93, v=.71+.15*wind+.12*leap;
    oval(0,v-.08,shoulder+.39,.37,.38,.57,granite);
    // Nemes crown, layered side lappets and a separate carved human face.
    oval(0,v-.10,head+.02,.48,.36,.44,basalt,14);
    for (const [z,r] of [[.12,.455],[.24,.410]]) {
      World.lathe(mesh,...pos(0,v-.10,head+z),[[0,r],[.043,r-.012]],14,ochre,cat.angle,.77);
    }
    oval(0,v+.14,head,.32,.255,.365,edge,14);
    for (const side of [-1,1]) {
      bone([side*.34,v-.06,head+.18],[side*.45,v+.035,head-.48],.19,.15,granite);
      for(let k=0;k<4;k++) {
        const z=head+.04-k*.13;
        block(side*(.36+k*.019),v+.17,z,.21,.075,.052,k%2?ochre:edge);
        block(side*(.504+k*.010),v+.03,z,.045,.26,.051,k%2?ochre:edge);
      }
      oval(side*.14,v+.353,head+.08,.132,.059,.069,basalt,8);
      oval(side*.14,v+.390,head+.08,.077,.037,.040,cat.alert?eye:gold,8);
      block(side*.14,v+.361,head+.145,.20,.034,.035,granite);
      oval(side*.17,v+.29,head-.045,.105,.062,.085,flank,8);
    }
    oval(0,v+.399,head+.005,.083,.104,.142,edge,8);
    bone([0,v+.31,head-.20],[0,v+.37,head-.43],.115,.069,ochre);
    block(0,v+.375,head-.16,.16,.035,.031,basalt);
    block(0,v+.337,head+.25,.49,.056,.060,ochre);
    oval(0,v+.31,head+.35,.068,.068,.13,gold,8);
    for (const side of [-1,1])
      bone([side*.38,v+.10,shoulder+.25],[side*.10,v+.37,shoulder+.01],.061,.048,ochre);
    for (const side of [-1,1])
      bone([side*.40,v+.045,shoulder+.15],[side*.11,v+.36,shoulder-.09],.050,.046,edge);
    oval(0,v+.37,shoulder+.04,.105,.054,.13,gold,8);

    if (cat.dormant) sleepingMesh={x:cat.x,y:cat.y,mesh};
    return mesh;
  }
  return {kind,create,model};
})();
