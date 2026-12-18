"use strict";

// HRT keeps one helicopter on the studio roof and sends it to major stories.
const AirResponse=(()=>{
  const {lathe,surface}=World;
  const {hrt}=Neighbourhoods;
  const home={x:hrt.x+hrt.w/2+hrt.pad.dx,y:hrt.y+hrt.d/2+hrt.pad.dy,z:hrt.pad.z,angle:hrt.pad.angle};
  const entrance=Neighbourhoods.sites.find(site=>site.name==="HRT Radio Split").approach;
  const stairs={x:entrance[0]+.5,y:entrance[1]+.5};
  const cruise=22, aircraft=[], stories=[], fragments=[], covered=new Set();
  let elapsed=0;

  function reset() {
    aircraft.splice(0,aircraft.length,{...home,home,aircraft:true,response:true,state:"parked",route:[],padLost:false,hp:100});
    stories.length=0;
    fragments.length=0;
    covered.clear();
    elapsed=0;
  }

  function story(index,x,y,z,delay=0) {
    if(covered.has(index) || aircraft[0].padLost || aircraft[0].state==="disabled") return;
    covered.add(index);
    stories.push({x,y,z,ready:elapsed+delay});
  }

  const leg=(point,z,speed)=>({x:point.x,y:point.y,z,speed});

  function returnHome(unit) {
    unit.state="return";
    unit.route=[leg(unit,cruise,8),leg(unit.home,cruise,19),{...unit.home,speed:5}];
  }

  function losePad(type) {
    if(type!=="hrtSplit") return;
    const unit=aircraft[0];
    unit.padLost=true;
    stories.length=0;
    if(unit.state==="return" || unit.state==="observe") {
      // An airborne crew diverts to the airfield if its roof has collapsed.
      unit.home={x:-70+Kastela.shift.x,y:Kastela.runway.y+5,z:0,angle:Math.PI/2};
      if(unit.state==="return") returnHome(unit);
    }
  }

  function launch(unit,target) {
    const height=Math.max(target.z+5,14);
    unit.state="observe";
    unit.route=[leg(unit,cruise,6),leg({x:target.x+8,y:target.y-6},height,19),
      leg({x:target.x+9,y:target.y+7},height,6),leg({x:target.x-6,y:target.y+9},height,6),
      leg({x:target.x-9,y:target.y-5},height,6),leg({x:target.x+6,y:target.y-8},height,6)];
  }

  function startFall(unit) {
    Object.assign(unit,{state:"falling",occupied:unit.state==="piloted",settled:false,vertical:0,access:null});
  }

  function step(dt,surface) {
    elapsed+=dt;
    for(let i=fragments.length-1;i>=0;i--) {
      const part=fragments[i];
      part.age+=dt;
      if(part.age>8) { fragments.splice(i,1); continue; }
      if(part.z<=.05 && part.vz<.1) continue;
      part.x+=part.vx*dt; part.y+=part.vy*dt;
      part.vz-=11*dt; part.z=Math.max(.05,part.z+part.vz*dt);
      part.angle+=part.spin*dt;
      part.bank=Math.sin(part.angle*1.2)*.82; part.pitch=Math.sin(part.angle*.85)*.64;
      if(part.z<=.05) { part.vz=Math.max(0,-part.vz*.19); part.vx*=.30; part.vy*=.30; part.spin*=.38; }
    }
    const unit=aircraft[0];
    const resting=unit.state==="grounded" || unit.state==="parked" && unit.padLost ||
      unit.state==="piloted" && unit.settled;
    if(surface && (resting || unit.state==="falling")) {
      const floor=surface(unit.x,unit.y).z;
      if(resting && unit.z>floor+.45) {
        startFall(unit);
      }
      if(unit.state==="falling") {
        unit.vertical-=15*dt;
        unit.z=Math.max(floor,unit.z+unit.vertical*dt);
        unit.bank=Math.min(.52,(unit.bank ?? 0)+dt*.5);
        unit.pitch=Math.max(-.4,(unit.pitch ?? 0)-dt*.32);
        if(unit.z>floor) return;
        const impact={x:unit.x,y:unit.y,z:unit.z,occupied:unit.occupied};
        destroy();
        return impact;
      }
    }
    if(["disabled","piloted","grounded"].includes(unit.state)) return;
    if(unit.state==="parked") {
      if(unit.padLost) return;
      const next=stories.findIndex(event=>event.ready<=elapsed);
      if(next>=0) launch(unit,stories.splice(next,1)[0]);
      return;
    }
    const goal=unit.route[0];
    const dx=goal.x-unit.x,dy=goal.y-unit.y,dz=goal.z-unit.z;
    const length=Math.hypot(dx,dy,dz);
    const t=length?Math.min(1,dt*goal.speed/length):1;
    const heading=Math.hypot(dx,dy)>.02?Math.atan2(dy,dx):goal.angle ?? unit.angle;
    const turn=Math.atan2(Math.sin(heading-unit.angle),Math.cos(heading-unit.angle));
    unit.angle+=Math.sign(turn)*Math.min(Math.abs(turn),dt*2.7);
    unit.bank=(unit.bank ?? 0)+(Math.max(-.28,Math.min(.28,-turn*.7))-(unit.bank ?? 0))*Math.min(1,dt*4);
    unit.pitch=(unit.pitch ?? 0)+(-Math.atan2(dz,Math.hypot(dx,dy)+5)*.14-(unit.pitch ?? 0))*Math.min(1,dt*3);
    unit.x+=dx*t; unit.y+=dy*t; unit.z+=dz*t;
    if(t===1) unit.route.shift();
    if(unit.route.length) return;
    if(unit.state==="observe") returnHome(unit);
    else Object.assign(unit,unit.home,{state:unit.padLost?"disabled":"parked",bank:0,pitch:0});
  }

  const current=()=>aircraft[0];
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const onPad=point=>!current().padLost && gap(point,home)<1.3;
  const nearby=player=>current().state==="parked" && gap(player,stairs)<1.7 ||
    current().state==="grounded" && gap(player,current().access || current())<1.8;
  function board(player) {
    if(!nearby(player)) return false;
    Object.assign(current(),{state:"piloted",speed:0,vertical:0,settled:true,bank:0,pitch:0});
    return true;
  }
  // `stepDown` says where the pilot can get to from where she has landed; on a
  // roof that is the ground below, and they board again from the same spot.
  function leave(stepDown=unit=>({x:unit.x,y:unit.y})) {
    const unit=current();
    if(unit.state!=="piloted" || !unit.settled) return null;
    if(onPad(unit) && unit.z>1) {
      Object.assign(unit,home,{state:"parked",access:null});
      return stairs;
    }
    const exit=stepDown(unit);
    if(!exit) return null;
    Object.assign(unit,{state:"grounded",access:exit});
    return exit;
  }
  const onGround=unit=>unit.state==="parked" || unit.state==="grounded" || unit.state==="piloted" && unit.settled;
  function blast(x,y,z,radius) {
    const unit=current();
    if(!onGround(unit)) return null;
    const distance=Math.max(0,Math.hypot(x-unit.x,y-unit.y,z-unit.z)-.85);
    if(distance>=radius) return null;
    unit.hp-=Math.round(100*(1-Math.pow(distance/radius,1.5)));
    if(unit.hp>0) return null;
    const impact={x:unit.x,y:unit.y,z:unit.z,occupied:unit.state==="piloted"};
    destroy();
    return impact;
  }
  // The helicopter is lost where it stands, for instance with a sinking ship.
  function destroy() {
    const unit=current(), {x,y}=unit, z=Math.max(unit.z,.2);
    if(unit.state==="disabled") return;
    for(let i=0;i<7;i++) {
      const a=unit.angle+Math.PI+(i-3)*.32, speed=1.7+i*.52;
      fragments.push({x,y,z,angle:a,aircraft:true,response:true,fragment:i+1,age:0,
        vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,vz:1+i*.47,spin:(i%2?1:-1)*(2+i*.85)});
    }
    Object.assign(unit,{state:"disabled",settled:false,occupied:false});
  }
  // What a landing would be on: `surface` comes from game.js and knows roofs
  // and decks; without it only open ground counts.
  function spotAt(area,surface,x,y) {
    if(onPad({x,y})) return {z:home.z,ok:true,pad:true};
    return surface?.(x,y) ?? {z:0,ok:area.walkable(Math.floor(x),Math.floor(y))};
  }
  function pilot(dt,area,{turn,thrust,lift,heading=null,assisted=false,surface=null}) {
    const unit=current();
    const below=spotAt(area,surface,unit.x,unit.y), height=unit.z-below.z;
    if(unit.settled && height>.45) { startFall(unit); return null; }
    const ease=(from,to,acceleration)=>from+Math.sign(to-from)*Math.min(Math.abs(to-from),acceleration*dt);
    const travelling=!unit.settled || lift>0;
    if(travelling && heading!==null) {
      const error=Math.atan2(Math.sin(heading-unit.angle),Math.cos(heading-unit.angle));
      unit.angle=ease(unit.angle,unit.angle+error,assisted?6.4:3.8);
      turn=Math.max(-1,Math.min(1,error*1.6));
      const alignment=Math.max(0,Math.cos(error));
      thrust*=assisted?alignment**2:alignment;
    } else if(travelling) unit.angle+=turn*dt*1.65;
    const speed=thrust>=0?(assisted?8:12):4;
    unit.speed=ease(unit.speed,travelling?thrust*speed:0,thrust?(assisted?15:8):assisted?30:11);
    unit.vertical=ease(unit.vertical,lift*(assisted?5.6:7.2),lift?12:assisted?27:18);
    unit.bank=ease(unit.bank,travelling?-turn*.32:0,1.5);
    unit.pitch=ease(unit.pitch,travelling?-unit.speed*.023:0,1.2);
    // Coming down over a level spot she flares and slows by herself.
    if(lift<0 && below.ok && height<4) {
      unit.vertical=Math.max(unit.vertical,-(1+Math.max(0,height)*1.5));
      if(height<2.5) unit.speed=ease(unit.speed,0,16);
    }
    const limit=(value,edge,size)=>Math.max(edge+.5,Math.min(edge+size-.5,value));
    const next={x:limit(unit.x+Math.cos(unit.angle)*unit.speed*dt,area.west,area.width),
      y:limit(unit.y+Math.sin(unit.angle)*unit.speed*dt,area.north,area.height),
      z:Math.max(0,Math.min(42,unit.z+unit.vertical*dt))};
    let spot=spotAt(area,surface,next.x,next.y);
    // A ship's side stops her rather than letting her through.
    if(spot.wall && unit.z<spot.z-.4) {
      next.x=unit.x; next.y=unit.y; next.z=Math.max(next.z,unit.z); unit.speed=0; spot=below;
    }
    let land=spot.ok && unit.vertical<=0 && next.z<=spot.z+.02 && unit.z>=spot.z-.45 && Math.abs(unit.speed)<4;
    if(land) next.z=spot.z;
    else if(!spot.ok || Math.abs(unit.speed)>=4) {
      // Over water, trees or a pitched roof the downwash holds her just clear.
      const floor=spot.z+(spot.ok?.3:.9);
      if(next.z<floor && unit.z>=spot.z-.45) {
        next.z=Math.min(floor,Math.max(next.z,unit.z+5*dt));
        unit.vertical=Math.max(0,unit.vertical);
      }
    }
    const settling=spot.ok && Math.abs(unit.speed)<3 && next.z>=spot.z-.05 && unit.z>=spot.z-.45;
    let contact=settling?null:Demolition.airContact(area,unit,next,spot.pad && unit.z>=spot.z-.05);
    // Only a hard knock breaks her: a gentle touch just stops her.
    if(contact && Math.abs(unit.speed)<3 && unit.vertical>-6) {
      Object.assign(next,{x:unit.x,y:unit.y,z:Math.max(unit.z,next.z)});
      unit.speed=0; unit.vertical=Math.max(0,unit.vertical); contact=null; land=false;
    }
    if(contact) {
      destroy();
      Object.assign(unit,next);
      return contact;
    }
    Object.assign(unit,next,{settled:land});
    if(land) { unit.speed=0; unit.vertical=0; unit.bank=0; unit.pitch=0; }
    return null;
  }

  const mat=color=>({color,texture:"fine",sculpture:true});
  const white=mat([238,242,241]), dark=mat([39,46,54]), glass=mat([69,137,173]);
  const blue=mat([30,98,169]), steel=mat([164,171,175]), red=mat([209,46,37]);
  const flash=mat([146,214,234]), ivory=mat([251,221,131]), shadow=mat([55,77,98]);
  const marking=["101/111/101","110/111/101","111/010/010"];

  function model(unit,now,calm) {
    const mesh=[], {x,y,z,angle}=unit, c=Math.cos(angle), s=Math.sin(angle);
    const roll=(unit.bank ?? 0)*(calm?.42:1), tilt=(unit.pitch ?? 0)*(calm?.55:1);
    const r=Math.cos(roll), b=Math.sin(roll), p=Math.cos(tilt), q=Math.sin(tilt), pivot=.8;
    const at=(u,v,h)=>{
      const across=v*r-(h-pivot)*b, height=v*b+(h-pivot)*r, along=u*p-height*q;
      return [x+c*along-s*across,y+s*along+c*across,z+pivot+u*q+height*p];
    };
    const skin=(points,m)=>{
      const quad=points.map(point=>at(...point));
      surface(mesh,quad,m); surface(mesh,[...quad].reverse(),m);
    };
    const B=(u,v,h,w,d,l,m,turn=0)=>{
      const c=Math.cos(turn),s=Math.sin(turn);
      const foot=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
        .map(([a,b])=>[u+a*c-b*s,v+a*s+b*c,h]);
      const top=foot.map(([x,y,z])=>[x,y,z+l]);
      skin(top,m); skin(foot,m);
      for(let i=0;i<4;i++) skin([foot[i],foot[(i+1)%4],top[(i+1)%4],top[i]],m);
    };
    const round=(u,v,h,rings,m)=>lathe(mesh,...at(u,v,h),rings,10,m,angle);
    if(unit.fragment) {
      const part=unit.fragment;
      if(part===1) {
        B(0,0,0,1.62,.24,.20,blue);
        B(-.6,0,.17,.38,.12,.34,white);
      } else if(part===2 || part===3) B(0,0,.01,1.2,.10,.08,part===2?dark:steel);
      else {
        B(0,0,0,.58+(part%2)*.14,.38,.15,part%2?blue:white);
        B(.13,.12,.08,.30,.15,.12,part===6?glass:dark);
      }
      return mesh;
    }
    const spinning=unit.state!=="parked" && unit.state!=="grounded" && unit.state!=="falling" && !calm;
    B(.14,0,.36,1.82,1.14,.81,white);
    B(-.40,0,1.11,1.32,.89,.27,white);
    B(-.04,0,.28,1.52,.80,.14,blue);
    skin([[.90,-.55,.55],[1.49,-.41,.54],[1.83,-.29,.66],[1.83,.29,.66]],white);
    skin([[1.83,-.29,.66],[1.83,.29,.66],[1.62,.40,.83],[1.62,-.40,.83]],blue);
    skin([[1.62,-.40,.83],[1.62,.40,.83],[1.09,.50,1.32],[1.09,-.50,1.32]],glass);
    skin([[1.46,-.43,.99],[1.28,-.46,1.16],[1.15,-.48,1.29],[1.40,-.47,1.09]],flash);
    B(-1.52,0,.83,1.65,.32,.24,blue);
    B(-2.42,0,.89,.80,.19,.17,blue);
    skin([[-2.69,0,.87],[-2.28,0,.96],[-2.51,0,1.52],[-2.8,0,1.47]],white);
    B(-2.25,0,.98,.54,.97,.068,blue);
    B(-.71,0,1.39,.40,.24,.09,dark);
    round(-.29,0,1.33,[[0,.22],[.29,.18],[.37,.08]],blue);
    const rotor=spinning?now*22:Math.PI/4;
    for(let i=0;i<4;i++) {
      const a=rotor+i*Math.PI/2, c=Math.cos(a),s=Math.sin(a);
      const blade=(l,w)=>[-.29+l*c-w*s,l*s+w*c,1.74];
      skin([blade(.09,-.07),blade(2.33,-.085),blade(2.42,.04),blade(.12,.08)],i%2?steel:dark);
      skin([blade(2.24,-.085),blade(2.34,-.085),blade(2.42,.04),blade(2.24,.049)],ivory);
      if(spinning) {
        const echo=a-.22;
        skin([[-.29+1.27*Math.cos(echo),1.27*Math.sin(echo),1.743],blade(2.34,-.085),
          [-.29+2.34*Math.cos(echo),2.34*Math.sin(echo),1.743],[-.29+2.26*Math.cos(echo-.08),2.26*Math.sin(echo-.08),1.743]],shadow);
      }
    }
    for(let i=0;i<3;i++) {
      const a=(spinning?now*31:.33)+i*2*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
      const blade=(l,w)=>[-2.63+l*c-w*s,.15,1.23+l*s+w*c];
      skin([blade(.025,-.033),blade(.36,-.037),blade(.37,.044),blade(.025,.035)],steel);
    }
    for(const side of [-1,1]) {
      skin([[.87,side*.59,.79],[1.62,side*.40,.83],[1.09,side*.50,1.32],[.87,side*.52,1.25]],glass);
      B(.12,side*.58,.65,1.86,.055,.23,blue);
      B(.46,side*.59,.94,.60,.033,.31,glass);
      B(-.35,side*.59,.98,.49,.029,.24,shadow);
      B(-.53,side*.61,.90,.20,.027,.04,steel);
      B(.09,side*.605,.90,.025,.028,.34,shadow);
      B(.25,side*.61,.06,2.35,.12,.11,steel);
      B(1.41,side*.61,.09,.22,.12,.16,steel);
      for(const u of [-.42,.89]) B(u,side*.56,.15,.105,.09,.24,shadow);
      marking.forEach((letter,i)=>letter.split("/").forEach((row,j)=>[...row].forEach((pixel,k)=>{
        if(pixel==="1") B(-.4+i*.23+k*.052,side*.616,.81-j*.051,.052,.024,.05,i===2?red:white);
      })));
      B(-2.22,side*.49,1.03,.10,.11,.085,side<0?red:flash);
    }
    round(1.42,0,.20,[[0,.15],[.11,.22],[.27,.21]],dark);
    B(1.64,0,.24,.075,.17,.13,glass);
    return mesh;
  }

  reset();
  return {aircraft,fragments,current,nearby,board,leave,destroy,blast,onGround,pilot,reset,story,losePad,step,model,
    get piloted(){return current().state==="piloted" || current().state==="falling" && current().occupied;}};
})();
