"use strict";

// Travel, camera, gate and return for the fight's move to Pula. It asks the boss
// fight only where the monster is (`duel.state`) and whether it is beaten, so a
// new monster needs nothing changed here.
//
//   mode  idle      not part of a visit to Pula
//         crossing  the move from Roman Split (crossing.js draws it)
//         fight     on the sand: gate shut, view held on the Arena
//         victory   the monster falls, the gate swings open, the view lets go
//         free      walking the city
//         machine   the star machine carrying the hero home (star-machine.js)
const PulaStage=(()=>{
  const {arena,machine}=PulaPlan;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=v=>{ v=clamp(v); return v*v*(3-2*v); };
  const mix=(a,b,k)=>a+(b-a)*k;
  // What the held view must show, in screen tiles round the middle of the sand.
  const frameBox={left:-21,right:21,top:-17.4,bottom:10.5};
  const timing={fall:3.4,gate:[3.8,6.8],release:2.4};

  function create(env) {
    const {player,bout,duel,view}=env;
    const state={mode:"idle",t:0,released:0,visits:0};
    let crossing=null, travel=null, petals=[], souls=[], dust=[], gateSounded=0;

    function reset() {
      Object.assign(state,{mode:"idle",t:0,released:0});
      crossing=null; travel=null; petals=[]; souls=[]; dust=[];
      Object.assign(Pula.mood,{doorOpen:1,locked:false,curtain:1,cheerUntil:0,ignite:1});
      Pula.block([]);
      env.cinematic(false);
    }

    // ---- the move ----------------------------------------------------------------
    function startCrossing() {
      if(state.mode==="crossing") return;
      state.mode="crossing"; state.t=0;
      env.cancelOrders();
      env.cinematic(true);
      crossing=Crossing.create({calm:env.calm()});
      // It stops mid-blow and reels.
      duel.place({x:duel.state.x,y:duel.state.y},duel.state.facing);
      env.battle.shots=[]; env.battle.beam=null;
    }
    // The areas change over, behind the passage.
    function arrive() {
      bout.cross(); state.visits=1;
      Object.assign(Pula.mood,{locked:true,doorOpen:0,curtain:0,cheerUntil:0,ignite:env.calm()?1:0});
      Pula.block([]);
      env.enterPula({x:arena.heroStart.x,y:arena.heroStart.y});
      const spot=arena.bossStart;
      duel.place(spot,Math.atan2(-(player.x-spot.x),player.y-spot.y));
      env.standBoss();
      player.angle=Math.atan2(-(spot.x-player.x),spot.y-player.y);
      env.battle.shots=[]; env.battle.effects=[];
    }
    function fightOn() {
      state.mode="fight"; state.t=0; crossing=null;
      Pula.mood.ignite=1;
      env.cinematic(false);
    }
    function skip() {
      if(state.mode==="crossing") {
        if(!crossing.switched) arrive();
        Pula.mood.ignite=1;
        fightOn();
      } else if(state.mode==="machine") finishTravel();
    }

    // ---- victory -----------------------------------------------------------------
    function startVictory() {
      bout.win();
      state.mode="victory"; state.t=0; gateSounded=0;
      duel.place({x:duel.state.x,y:duel.state.y},duel.state.facing);
      Pula.mood.cheerUntil=Pula.mood.time+16;
      env.battle.shots=[]; env.battle.target=null; env.battle.beam=null;
      env.say("It is coming apart.",3);
      souls=[]; petals=[];
    }
    const gateOpen=t=>smooth((t-timing.gate[0])/(timing.gate[1]-timing.gate[0]));
    const mouth=arena.gate.at(arena.gate.door,0);
    function stepVictory(dt) {
      const before=state.t, t=state.t+=dt, {x,y}=duel.state;
      const passed=at=>before<at && t>=at;
      if(t<timing.fall) {
        // Souls tear out of it and rise.
        for(let i=0;i<(env.calm()?0:4);i++) if(souls.length<140) souls.push({x:x+(Math.random()-.5)*3,y:y+(Math.random()-.5)*3,
          z:1+Math.random()*8,vx:(Math.random()-.5)*2.4,vy:(Math.random()-.5)*2.4,vz:1.4+Math.random()*3.4,age:0,
          life:1.6+Math.random()*1.6,size:.14+Math.random()*.22});
        if(t<2.4) env.shake(x,y,3+t*3);
      }
      if(passed(.05)) env.shake(x,y,18);
      if(passed(2.6)) { env.shake(x,y,22); for(let i=0;i<60;i++) puff(x+(Math.random()-.5)*5,y+(Math.random()-.5)*5,.2,2.4); }
      if(passed(timing.fall)) { env.clearBoss(); env.say("The crowd of Pula rises to you.",4); }
      if(passed(timing.gate[0])) { env.say("The gate is opening. The city is yours.",5); env.shake(mouth.x,mouth.y,8); }
      Pula.mood.doorOpen=gateOpen(t);
      if(t>timing.gate[0] && t<timing.gate[1] && t-gateSounded>.12) {
        gateSounded=t;
        const open=gateOpen(t)*1.72;
        for(const side of [-1,1]) {
          const p=arena.gate.at(arena.gate.door+Math.sin(open)*2,side*arena.gate.half*(1-Math.cos(open)));
          puff(p.x,p.y,.1,.8);
        }
      }
      // Petals come down from the stands.
      if(!env.calm() && t>1.6 && t<10) for(let i=0;i<3;i++) if(petals.length<240) {
        const a=Math.random()*Math.PI*2, o=-10+Math.random()*16, p=arena.ring(a,o);
        petals.push({x:p.x,y:p.y,z:5+Math.random()*5,age:0,life:5+Math.random()*3,spin:Math.random()*6,
          tone:Math.floor(Math.random()*4)});
      }
      if(t>=timing.gate[1]) {
        Pula.mood.doorOpen=1;
        Pula.mood.locked=false;
        state.mode="free"; state.t=0; state.released=0;
      }
    }

    // ---- the way home --------------------------------------------------------------
    const nearCrank=()=>env.area()===Pula && state.mode==="free" && Math.hypot(player.x-machine.x,player.y-machine.y)<=3.7;
    function turnCrank() {
      if(!nearCrank()) return false;
      env.cancelOrders();
      env.cinematic(true);
      state.mode="machine"; state.t=0;
      // An unfinished fight is taken up again where it was left.
      travel={resume:bout.state.status==="fighting" && bout.state.stage==="realm",switched:false,calm:env.calm()};
      player.angle=Math.atan2(-(machine.x-player.x),machine.y-player.y);
      env.say("The rings begin to turn.",3);
      return true;
    }
    function goHome() {
      travel.switched=true;
      env.openWay();
      if(travel.resume) env.enterRealm(); else env.enterSplit();
    }
    function finishTravel() {
      if(!travel) return;
      if(!travel.switched) goHome();
      const resume=travel.resume;
      travel=null; StarMachine.rest();
      state.mode="idle"; state.t=0;
      env.cinematic(false);
      env.say(resume?"Roman Split. The fight is where you left it.":"The star machine sets you down in Split.",5);
    }
    function stepMachine(dt) {
      state.t+=dt;
      const marks=StarMachine.timing(travel.calm);
      StarMachine.turn(state.t,travel.calm);
      for(const at of marks.locks) if(state.t-dt<at && state.t>=at) env.shake(machine.x,machine.y,5);
      // Home is already there behind the glass when it starts to swell.
      if(!travel.switched && state.t>=marks.switch-marks.open) goHome();
      if(state.t>=marks.end) finishTravel();
    }

    function puff(x,y,z,size) {
      if(env.calm() || dust.length>260) return;
      const a=Math.random()*Math.PI*2;
      dust.push({x,y,z,vx:Math.cos(a)*1.6*Math.random(),vy:Math.sin(a)*1.6*Math.random(),vz:.3+Math.random(),
        age:0,life:.8+Math.random(),size:size*(.6+Math.random()*.8)});
    }
    function stepParticles(dt) {
      for(const list of [dust,souls,petals]) for(let i=list.length-1;i>=0;i--) {
        const q=list[i];
        q.age+=dt;
        if(q.age>q.life) list.splice(i,1);
      }
      for(const q of dust) { const drag=Math.exp(-dt*2.4); q.vx*=drag; q.vy*=drag; q.vz*=drag; q.x+=q.vx*dt; q.y+=q.vy*dt; q.z+=q.vz*dt; }
      for(const q of souls) { q.vz+=dt*1.4; q.x+=(q.vx+Math.sin(q.age*5+q.z))*dt*.7; q.y+=q.vy*dt*.7; q.z+=q.vz*dt; }
      for(const q of petals) {
        q.z=Math.max(.08,q.z-dt*1.5);
        if(q.z>.09) { q.x+=Math.sin(q.age*2.2+q.spin)*dt*.8; q.y+=Math.cos(q.age*1.7+q.spin)*dt*.6; }
      }
    }

    function step(dt) {
      Pula.mood.time+=dt;
      stepParticles(dt);
      if(state.mode==="crossing") {
        state.t+=dt;
        const before=crossing.switched;
        const ready=before ? env.prepare() : true;
        crossing.step(dt,ready);
        if(!before && crossing.switched) arrive();
        for(const beat of crossing.beats()) {
          if(beat==="stagger") env.shake(duel.state.x,duel.state.y,16);
          if(beat==="break") env.shake(duel.state.x,duel.state.y,22);
          if(beat==="land") {
            env.shake(duel.state.x,duel.state.y,26);
            Pula.mood.cheerUntil=Pula.mood.time+4.5;
            for(let i=0;i<80;i++) puff(duel.state.x+(Math.random()-.5)*6,duel.state.y+(Math.random()-.5)*6,.2,2.6);
          }
        }
        if(crossing.switched) Pula.mood.ignite=crossing.ignite();
        if(crossing.done) fightOn();
      } else if(state.mode==="victory") stepVictory(dt);
      else if(state.mode==="machine") stepMachine(dt);
      else state.t+=dt;
      if(state.mode==="free") state.released+=dt;
      // The near wall clears away while the hero is inside the ring.
      if(env.area()===Pula) {
        const held=state.mode==="fight" || state.mode==="victory" || state.mode==="crossing";
        const inside=arena.out(player.x,player.y)<arena.outer+.9;
        const want=held || inside ? 0 : 1;
        Pula.mood.curtain+=(want-Pula.mood.curtain)*Math.min(1,dt*(held?12:4));
      }
    }

    // ---- the camera ----------------------------------------------------------------
    // The view that holds the Arena, for this screen.
    function arenaView() {
      const v=env.viewport(), anchor=v.width<750?.61:.59;
      const {left,right,top,bottom}=frameBox;
      const fit=Math.min(v.width*.99/((right-left)*v.base),v.height*.98/((bottom-top)*v.base));
      // On a narrow screen it would be too small to play: go closer and follow.
      const zoom=Math.max(fit,v.width<750?.42:.4);
      const size=v.base*zoom;
      const halfW=v.width/2/size, halfH=v.height/2/size;
      const hu=(player.x-arena.x)*view.axisX-(player.y-arena.y)*view.axisY;
      const hv=((player.x-arena.x)*view.axisY+(player.y-arena.y)*view.axisX)*view.slope;
      let u=(left+right)/2, w=(top+bottom)/2;
      if(right-left>halfW*2+.5) u=clamp(hu,left+halfW,right-halfW);
      if(bottom-top>halfH*2+.5) w=clamp(hv-1,top+halfH,bottom-halfH);
      w+=(anchor-.5)*v.height/size;
      return {x:arena.x+u*view.axisX+w/view.slope*view.axisY,y:arena.y-u*view.axisY+w/view.slope*view.axisX,zoom};
    }
    // Where the camera goes, given the player's own zoom; null leaves it alone.
    function framing(zoom) {
      if(!env.viewport()) return null;
      if(env.area()===Pula) {
        if(state.mode==="crossing") {
          const held=arenaView();
          return {...held,zoom:held.zoom*(1+.35*(1-crossing.settle()))};
        }
        if(state.mode==="fight" || state.mode==="victory") return arenaView();
        if(state.mode==="free" && state.released<timing.release && state.visits) {
          const held=arenaView(), k=smooth(state.released/timing.release);
          return {x:mix(held.x,player.x,k),y:mix(held.y,player.y,k),zoom:mix(held.zoom,zoom,k)};
        }
        if(state.mode==="machine") {
          const k=StarMachine.gaze(state.t,travel.calm);
          return {x:mix(player.x,machine.x-1.3,k),y:mix(player.y,machine.y-1.3,k),zoom:mix(zoom,Math.max(zoom,1.05),k)};
        }
      }
      return null;
    }
    const holding=()=>state.mode==="fight" || state.mode==="victory" || state.mode==="crossing" || state.mode==="machine";

    // A visit that did not come through the fight (testing).
    function visit(where) {
      reset();
      state.mode="free"; state.released=timing.release; state.visits=0;
      env.enterPula(where);
    }

    function restore(won) {
      reset();
      Object.assign(state,{mode:won?"free":"fight",visits:1,released:won?1:0});
      Object.assign(Pula.mood,{locked:!won,doorOpen:won?1:0,curtain:won?1:0,ignite:1});
    }
    return {state,reset,restore,step,skip,startCrossing,startVictory,turnCrank,nearCrank,framing,holding,visit,
      get crossing() { return crossing; }, get travel() { return travel; },
      get dust() { return dust; }, get souls() { return souls; }, get petals() { return petals; },
      // 0 standing … 1 gone.
      get falling() { return state.mode==="victory" ? clamp((state.t-.3)/(timing.fall-.3)) : 0; },
      get gone() { return bout.state.status==="won" && !(state.mode==="victory" && state.t<timing.fall); },
      timing};
  }
  return {create,frameBox};
})();
