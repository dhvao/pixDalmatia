const DevourerFight=(()=>{
  const names={pounce:"Pounce Patrol",cradle:"Cat’s Cradle",rush:"Nine Lives",seal:"Judgment of the Sun",beam:"Breath of Duat",
    meteor:"Falling Stars",vortex:"Soul Harvest",slam:"Gilded Claws"};
  const rules={
    pounce:{warn:1.05,gap:.59,returnTime:.63,radius:1.37,damage:13,range:18,cooldown:12},
    cradle:{warn:1.6,gap:1.04,dash:.84,returnTime:.7,reach:5.4,width:.64,damage:17,range:14,cooldown:15},
    rush:{warn:1.45,travel:1.25,reach:14,spacing:.34,width:.65,damage:18,cooldown:13},
    seal:{warn:1.8,inner:3.6,outer:8.2,damage:24,cooldown:12},
    speed:1.15, keep:4.4,           // tiles per second, and how close it comes
    grace:2.2,                      // seconds between the entrance and the first blow
    beam:{charge:1.5, sweep:1.5, recover:.8, reach:11, half:1.05, width:.75, damage:28, cooldown:6},
    meteor:{cast:2.4, count:7, gap:.2, delay:1.35, radius:1.3, damage:14, range:20, cooldown:9},
    vortex:{open:1.1, pull:3.2, recover:.9, range:11, speed:2.4, bite:3.1, damage:35, throw:7, cooldown:15},
    // The close blow: a wedge `range` long and `half` radians to either side,
    // marked for `windup` seconds. A miss leaves the fists stuck for `opening`.
    slam:{windup:1.2, hit:.8, opening:2.4, range:6, near:5.2, half:.9, damage:26, cooldown:4.5},
    body:.86                        // the radius of the ground it takes up
  };
  const bounds={left:16,right:72,top:5,bottom:50};
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // The game's facing: 0 looks down the +y axis.
  const face=(from,to)=>Math.atan2(from.x-to.x,to.y-from.y);
  const random=n=>{ const v=Math.sin(n*127.1+311.7)*43758.5453; return v-Math.floor(v); };

  // The tiles under it, closed to walking while it hangs over them.
  function footprint({x,y}) {
    const cells=[];
    for(let cy=Math.floor(y)-2;cy<=Math.floor(y)+2;cy++) for(let cx=Math.floor(x)-2;cx<=Math.floor(x)+2;cx++)
      if(Math.hypot(cx+.5-x,cy+.5-y)<rules.body+.25) cells.push([cx,cy]);
    return cells;
  }

  // The same lanes drive the warning, the cats and collision.
  function cradleLanes(act) {
    const r=rules.cradle;
    return Array.from({length:8},(_,i)=>{
      const angle=act.angle+i*Math.PI/4, wave=i%2;
      const start=r.warn+wave*r.gap, age=act.t-start;
      return {wave,start,age,dx:Math.cos(angle),dy:Math.sin(angle),
        distance:r.reach*(1-2*clamp(age/r.dash))};
    });
  }

  function armHome(place,side,j) {
    const k=j/3, u=side*(1.18+.75*k+.17*Math.sin(Math.PI*k)), v=.05+.55*k;
    const c=Math.cos(place.facing),s=Math.sin(place.facing);
    return {x:place.x+u*c-v*s,y:place.y+u*s+v*c,z:1.95-.33*k};
  }

  function create(spot,facing) {
    let state;
    function reset() {
      state={x:spot.x,y:spot.y,facing,pace:0,gait:0,act:null,rest:rules.grace,
        cooldown:{pounce:4,cradle:9,rush:0,seal:6,slam:3,beam:.5,meteor:4,vortex:9},meteors:[],serial:0,heading:{x:0,y:0},last:null};
    }
    reset();
    // Set down somewhere else (the Pula Arena), with a breath before it starts.
    function place(where,turned) {
      Object.assign(state,{x:where.x,y:where.y,facing:turned,act:null,rest:rules.grace,pace:0,
        meteors:[],heading:{x:0,y:0},last:null});
      state.cooldown={pounce:5,cradle:0,rush:8,seal:0,slam:0,beam:2.5,meteor:6,vortex:11};
    }

    // It goes where the ground, not its own footprint, will have it.
    const floor=(area,x,y)=>area.bossFloor ? area.bossFloor(x,y) : "pqsx".includes(area.tile(x,y));
    function fits(area,x,y,statues) {
      if(!area.bossFloor && (x<bounds.left || x>bounds.right || y<bounds.top || y>bounds.bottom)) return false;
      for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])
        if(!floor(area,Math.floor(x+dx*.9),Math.floor(y+dy*.9))) return false;
      return statues.every(s=>Math.hypot(s.x-x,s.y-y)>2.6);
    }

    function choose(env) {
      const d=gap(state,env.player), c=state.cooldown;
      if(c.cradle<=0 && d<=rules.cradle.range) return "cradle";
      if(c.pounce<=0 && d<=rules.pounce.range) return "pounce";
      if(c.rush<=0 && d<rules.rush.reach) return "rush";
      if(c.seal<=0 && d<rules.seal.outer) return "seal";
      if(c.slam<=0 && d<=rules.slam.near) return "slam";
      if(c.vortex<=0 && d<=rules.vortex.range && d>rules.vortex.bite+.5) return "vortex";
      if(c.beam<=0 && d<=rules.beam.reach-1) return "beam";
      if(c.meteor<=0 && d<=rules.meteor.range) return "meteor";
      return null;
    }
    function begin(type,env) {
      const {player}=env;
      state.facing=face(state,player);
      const act={type,t:0,x:state.x,y:state.y};
      if(type==="pounce") act.targets=[];
      if(type==="cradle") {
        act.center={x:player.x,y:player.y};
        act.angle=Math.atan2(player.y-act.y,player.x-act.x);
        act.hits=[false,false];
      }
      if(type==="slam") {
        // Aimed once, here: step out of the wedge and it cannot follow.
        act.aim=Math.atan2(player.y-state.y,player.x-state.x);
        act.struck=false; act.missed=false;
      }
      if(type==="beam") {
        // It swings from one side of the hero to the other, turn and turn about.
        act.aim=Math.atan2(player.y-state.y,player.x-state.x);
        act.way=++state.serial%2 ? 1 : -1;
        act.angle=act.aim-act.way*rules.beam.half;
        act.burnt=act.angle; act.hit=false;
      }
      if(type==="rush") {
        const aim=Math.atan2(player.y-state.y,player.x-state.x);
        act.lanes=Array.from({length:9},(_,i)=>{
          const a=aim+(i-4)*rules.rush.spacing;
          return {dx:Math.cos(a),dy:Math.sin(a)};
        });
      }
      state.act=act;
      state.cooldown[type]=rules[type].cooldown;
      env.event(type,act);
    }

    function stepSlam(act,env) {
      const m=rules.slam;
      if(act.struck || act.t<m.windup) return;
      act.struck=true;
      const {player}=env, d=gap(player,act);
      const off=Math.abs(wrap(Math.atan2(player.y-act.y,player.x-act.x)-act.aim));
      const caught=d<=m.range && (off<=m.half || d<=rules.body+.4);
      act.missed=!(caught && env.hurt(m.damage,"soulSlam"));
      env.event("slam",act);
    }
    function stepBeam(act,env) {
      const b=rules.beam, since=act.t-b.charge;
      if(since<0) return;
      if(!act.fired) { act.fired=true; env.event("fire",act); }
      act.angle=act.aim+act.way*b.half*(2*clamp(since/b.sweep)-1);
      state.facing=Math.atan2(-Math.cos(act.angle),Math.sin(act.angle));
      if(since>b.sweep) return;
      const {player}=env, d=gap(player,act);
      const off=Math.abs(wrap(Math.atan2(player.y-act.y,player.x-act.x)-act.angle));
      if(!act.hit && d<=b.reach && off<Math.PI/2 && Math.sin(off)*d<=b.width) act.hit=env.hurt(b.damage,"soulBeam");
      // Walls give way along the line it has just crossed.
      while(Math.abs(act.angle-act.burnt)>=.17) { act.burnt+=act.way*.17; env.burn(act,act.burnt,b.reach); }
    }
    function throwBack(env) {
      const {player,area}=env, v=rules.vortex;
      const out=Math.atan2(player.y-state.y,player.x-state.x);
      for(let r=v.throw;r>=v.bite;r-=.5) for(let k=0;k<12;k++) {
        const a=out+(k%2?1:-1)*Math.ceil(k/2)*.35, spot={x:state.x+Math.cos(a)*r,y:state.y+Math.sin(a)*r};
        if(area.canTravel(spot,spot)) { player.x=spot.x; player.y=spot.y; return; }
      }
    }
    function stepVortex(act,dt,env) {
      const v=rules.vortex;
      if(act.t<v.open || act.t>v.open+v.pull) return;
      const {player,area}=env, d=gap(player,state);
      if(d>v.range) return;
      if(d<=v.bite) {
        // Swallowed, chewed and spat out.
        if(env.hurt(v.damage,"devoured")) { env.event("bite",state); throwBack(env); act.t=v.open+v.pull; }
        return;
      }
      const step=Math.min(v.speed*dt,d), dx=(state.x-player.x)/d*step, dy=(state.y-player.y)/d*step;
      // A wall in the way shelters the hero.
      for(const [mx,my] of [[dx,dy],[dx,0],[0,dy]]) {
        const to={x:player.x+mx,y:player.y+my};
        if((mx || my) && area.canTravel(player,to)) { player.x=to.x; player.y=to.y; env.event("dragged",player); break; }
      }
    }

    function drop(env,i) {
      const m=rules.meteor, {player}=env, n=++state.serial;
      let x=player.x, y=player.y;
      if(i%3===1) { x+=state.heading.x*m.delay; y+=state.heading.y*m.delay; }
      else if(i) { const a=random(n)*Math.PI*2, r=1.6+random(n+.5)*2.8; x+=Math.cos(a)*r; y+=Math.sin(a)*r; }
      state.meteors.push({x,y,age:0,delay:m.delay,radius:m.radius,seed:n,struck:false});
    }
    function stepMeteors(dt,env) {
      const m=rules.meteor;
      for(const rock of state.meteors) {
        rock.age+=dt;
        if(rock.age<rock.delay || rock.struck) continue;
        rock.struck=true;
        env.event("meteor",rock);
        if(gap(env.player,rock)<=rock.radius) env.hurt(m.damage,"soulRain");
      }
      state.meteors=state.meteors.filter(rock=>rock.age<rock.delay+.45);
    }

    // A pair leaves the arms on each beat. Once a paw print appears the
    // target stays fixed, even if the hero teleports or turns around.
    function stepPounce(act,last,env) {
      const r=rules.pounce;
      for(let i=0;i<3;i++) {
        const start=i*r.gap;
        if(act.t<start) break;
        const target=act.targets[i] ??= {x:env.player.x,y:env.player.y};
        if(last<start+r.warn && act.t>=start+r.warn) {
          if(gap(env.player,target)<=r.radius) env.hurt(r.damage,"pounce");
          env.event("pounce",target);
        }
      }
      return act.t>=2*r.gap+r.warn+r.returnTime;
    }

    // Two perpendicular runs, followed by the same pattern turned 45 degrees.
    // Sweep the whole distance since the last frame, and hit once per wave.
    function stepCradle(act,last,env) {
      const r=rules.cradle;
      const x=env.player.x-act.center.x, y=env.player.y-act.center.y;
      for(const lane of cradleLanes(act)) {
        if(act.hits[lane.wave] || lane.age<0 || last>lane.start+r.dash) continue;
        const from=r.reach*(1-2*clamp((last-lane.start)/r.dash));
        const along=clamp(x*lane.dx+y*lane.dy,lane.distance,from);
        if(Math.hypot(x-along*lane.dx,y-along*lane.dy)<=r.width)
          act.hits[lane.wave]=env.hurt(r.damage,"cradle");
      }
      return act.t>=r.warn+r.gap+r.dash+r.returnTime;
    }

    function stepAct(dt,env) {
      const act=state.act, last=act.t;
      act.t+=dt;
      if(act.type==="pounce") return stepPounce(act,last,env);
      if(act.type==="cradle") return stepCradle(act,last,env);
      if(act.type==="rush") {
        const r=rules.rush;
        // Sweep each cat's full step so a slow frame cannot skip a hit.
        const start=r.reach*clamp((last-r.warn)/r.travel);
        const end=r.reach*clamp((act.t-r.warn)/r.travel);
        const x=env.player.x-act.x,y=env.player.y-act.y;
        if(end>start && !act.hit) for(const {dx,dy} of act.lanes) {
          const along=clamp(x*dx+y*dy,start,end);
          if(Math.hypot(x-along*dx,y-along*dy)<=r.width) {
            act.hit=env.hurt(r.damage,"nineLives");
            break;
          }
        }
        return act.t>=r.warn+r.travel;
      }
      if(act.type==="seal") {
        const r=rules.seal;
        if(last<r.warn && act.t>=r.warn) {
          const d=gap(env.player,act);
          if(d>=r.inner && d<=r.outer) env.hurt(r.damage,"judgment");
          env.event("fire",act);
        }
        return act.t>=r.warn+.65;
      }
      if(act.type==="slam") {
        stepSlam(act,env);
        return act.t>=rules.slam.windup+(act.missed?rules.slam.opening:rules.slam.hit);
      }
      if(act.type==="beam") {
        stepBeam(act,env);
        return act.t>=rules.beam.charge+rules.beam.sweep+rules.beam.recover;
      }
      if(act.type==="vortex") {
        stepVortex(act,dt,env);
        return act.t>=rules.vortex.open+rules.vortex.pull+rules.vortex.recover;
      }
      const m=rules.meteor;
      for(let i=0;i<m.count;i++) { const at=m.cast*.3+i*m.gap; if(last<at && act.t>=at) drop(env,i); }
      return act.t>=m.cast;
    }

    // Once a frame once it has formed. env: player, area, statues, hurt(amount,cause)
    // → whether it landed, burn(act,angle,reach) and event(name,what).
    function step(dt,env) {
      for(const id of Object.keys(state.cooldown)) state.cooldown[id]=Math.max(0,state.cooldown[id]-dt);
      // Which way the hero is heading, to drop souls where they are going.
      const here={x:env.player.x,y:env.player.y};
      if(state.last && dt>0) {
        const vx=(here.x-state.last.x)/dt, vy=(here.y-state.last.y)/dt, speed=Math.hypot(vx,vy);
        const trim=speed>5 ? 0 : 1, k=Math.min(1,dt*6);
        state.heading.x+=(vx*trim-state.heading.x)*k; state.heading.y+=(vy*trim-state.heading.y)*k;
      }
      state.last=here;
      stepMeteors(dt,env);
      state.pace=Math.max(0,state.pace-dt*3);
      if(state.rest>0) state.rest=Math.max(0,state.rest-dt);
      if(state.act) {
        if(stepAct(dt,env)) { state.act=null; state.rest=.6; }
        return;
      }
      const d=gap(state,env.player);
      // It turns to the hero slowly.
      const turn=wrap(face(state,env.player)-state.facing);
      state.facing=wrap(state.facing+clamp(turn,-1.8*dt,1.8*dt));
      if(state.rest<=0) {
        const next=choose(env);
        if(next) { begin(next,env); return; }
      }
      if(d>rules.keep) {
        const stride=Math.min(rules.speed*dt,d-rules.keep);
        const dx=(env.player.x-state.x)/d*stride, dy=(env.player.y-state.y)/d*stride;
        // Straight on, else along whichever axis is open.
        for(const [mx,my] of [[dx,dy],[dx,0],[0,dy]]) {
          if(Math.hypot(mx,my)<stride*.25 || !fits(env.area,state.x+mx,state.y+my,env.statues)) continue;
          state.x+=mx; state.y+=my;
          state.pace=1;
          state.gait+=Math.hypot(mx,my);
          break;
        }
      }
    }

    // Send the actual cats that form each arm, then arc them back to
    // their own perches. Heights are in world tiles above the paving.
    function packAttack(act) {
      const cats=[], marks=[];
      const send=(side,j,x,y,k,height,back)=>{
        const id=15+(side===1?4:0)+j;
        const home=armHome(state,side,j);
        const dx=x-home.x,dy=y-home.y;
        const angle=Math.atan2(dy,dx)+(back?Math.PI:0);
        cats.push({id,x:home.x+dx*k,y:home.y+dy*k,lift:home.z*(1-k)+.08*k+height,
          dir:[Math.cos(angle),Math.sin(angle)],gait:act.t*25+id});
      };
      if(act.type==="pounce") {
        const r=rules.pounce;
        act.targets.forEach((target,i)=>{
          const age=act.t-i*r.gap, after=age-r.warn;
          if(after>=r.returnTime) return;
          const back=after>0, k=back?1-after/r.returnTime:age/r.warn;
          marks.push({...target,radius:r.radius,progress:clamp(age/r.warn),after});
          for(const side of [-1,1]) {
            const apart=side*(.21+.85*Math.sin(Math.PI*k));
            send(side,3-i,target.x+apart*Math.cos(state.facing),target.y+apart*Math.sin(state.facing),
              k,Math.sin(Math.PI*k)*(back?1.6:3.2),back);
          }
        });
      } else {
        const r=rules.cradle;
        for(const [i,lane] of cradleLanes(act).entries()) {
          const after=lane.age-r.dash;
          if(after>=r.returnTime) continue;
          const back=after>0;
          const k=back?1-after/r.returnTime:clamp(act.t/.73);
          const {x,y}=act.center;
          send(i<4?-1:1,i%4,x+lane.dx*lane.distance,y+lane.dy*lane.distance,
            k,Math.sin(Math.PI*k)*2.1,back);
          if(i<4 && !back && lane.age>=-r.warn) marks.push({...lane,x,y,reach:r.reach,width:r.width,
            progress:clamp(1+lane.age/r.warn)});
        }
      }
      return {cats,marks};
    }

    // How the model holds itself for what it is doing.
    function pose() {
      const act=state.act, out={pace:state.pace,gait:state.gait};
      if(!act) return out;
      if(act.type==="pounce" || act.type==="cradle") {
        out.away=new Set(packAttack(act).cats.map(cat=>cat.id));
        return out;
      }
      if(act.type==="rush" || act.type==="seal") {
        const r=rules[act.type], after=act.t-r.warn;
        out.raise=clamp(act.t/r.warn)*clamp(-after/.18);
        out.spread=clamp(1+after/.18)*clamp(1-after/(r.travel || .65));
        out.maw=out.spread;
        return out;
      }
      if(act.type==="slam") {
        const m=rules.slam, after=act.t-m.windup;
        if(after<0) {
          // Up over its head, slowly, and held there a moment.
          out.swing=clamp(act.t/(m.windup*.75));
          out.lean=-.5*out.swing;
          out.maw=.5*out.swing;
        } else {
          const down=clamp(after/.12), back=clamp((act.t-m.windup-(act.missed?m.opening:m.hit)+.5)/.5);
          out.smash=down*(1-back);
          out.swing=(1-down)*(1-back);
          out.lean=.85*down*(1-back);
          if(act.missed) { out.maw=.35*(1-back); out.stuck=out.smash; }
        }
      } else if(act.type==="beam") {
        const b=rules.beam, over=act.t-b.charge-b.sweep;
        const open=over>0 ? 1-clamp(over/b.recover) : clamp(act.t/b.charge);
        const firing=act.t>=b.charge;
        // Rears back to draw breath, then pitches forward behind it, arms braced.
        out.maw=firing ? 1.45*open : open;
        out.lean=firing ? .95*open : -.95*open;
        out.spread=(firing ? .6 : .3)*open;
      } else if(act.type==="vortex") {
        const v=rules.vortex, over=act.t-v.open-v.pull;
        out.maw=out.spread=over>0 ? 1-clamp(over/v.recover) : clamp(act.t/v.open);
        out.lean=.5*out.spread;
      } else out.raise=clamp(act.t/.7)*clamp((rules.meteor.cast-act.t)/.5);
      return out;
    }
    // What is about to land or is landing, for the ground and the light.
    function threats() {
      const act=state.act, b=rules.beam, v=rules.vortex, m=rules.slam;
      const out={place:{x:state.x,y:state.y},meteors:state.meteors,beam:null,vortex:null,slam:null};
      if(act?.type==="pounce" || act?.type==="cradle") out.pack=packAttack(act);
      if(act?.type==="rush" || act?.type==="seal") out[act.type]={...act,...rules[act.type]};
      if(act?.type==="slam") out.slam={x:act.x,y:act.y,aim:act.aim,half:m.half,reach:m.range,body:rules.body,
        progress:clamp(act.t/m.windup),since:Math.max(0,act.t-m.windup),struck:act.struck,missed:act.missed,
        left:clamp((m.windup+m.opening-act.t)/m.opening)};
      // Its fire lingers a moment after the sweep has finished.
      if(act?.type==="beam") out.beam={x:act.x,y:act.y,aim:act.aim,half:b.half,reach:b.reach,way:act.way,
        start:act.aim-act.way*b.half,angle:act.angle,charging:act.t<b.charge,progress:clamp(act.t/b.charge),
        since:Math.max(0,act.t-b.charge),fade:clamp((act.t-b.charge-b.sweep)/b.recover)};
      if(act?.type==="vortex" && act.t<v.open+v.pull) out.vortex={x:state.x,y:state.y,range:v.range,bite:v.bite,
        pull:act.t<v.open ? 0 : clamp((act.t-v.open)/.4)*clamp((v.open+v.pull-act.t)/.3)};
      return out;
    }
    return {reset,place,step,pose,threats,
      // A missed close blow leaves it open to double damage.
      get exposed() { return Boolean(state.act?.type==="slam" && state.act.missed && state.act.t<rules.slam.windup+rules.slam.opening-.3); },
      get state() { return state; }};
  }
  return {rules,names,create,footprint};
})();
