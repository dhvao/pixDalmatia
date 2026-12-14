"use strict";

// The Golden Gate monument stays on its plinth. Only Split loads this encounter.
const Grgur = (() => {
  const kind={name:"Grgur Ninski",attack:"book",hp:110,windup:1.15,recovery:1.9,speed:1.45,turnSpeed:5.2,
    catchphrase:"Everyone rubs my toe for luck. Yours just ran out!"};
  const metal=color=>({color,texture:"fine",sculpture:true});
  // After Meštrović's monument: near-black bronze, and nothing gold on him but
  // the toe everyone rubs.
  const patina=metal([86,76,62]), fold=metal([52,46,39]), rim=metal([124,108,84]);
  const gold=metal([212,168,77]), leather={color:[139,55,37],texture:"fine"}, paper={color:[249,216,151],texture:"fine"};
  const scale=1.28;
  const skin=metal([120,100,76]), curl=metal([96,82,64]), recess=metal([34,28,24]);
  const polished=metal([255,208,80]), shine=metal([255,238,170]);
  const glow=metal([255,202,94]);
  function create(area,player,helpers,spawn=area.monument,statue={}) {
    const {x,y,approach,landing}=spawn;
    Object.assign(statue,{id:0,kind:"grgur",model:"grgur",x,y,approach,landing,large:true,angle:-.32,
      hp:kind.hp,maxHp:kind.hp,dormant:true,alert:false,hurt:0,fall:0,stun:0,
      wind:null,recovery:0,awakening:0,release:0,labelHeight:8.1});
    return Combat.stationaryThrower(statue,player,helpers,kind,e=>({
      x:e.x+scale*(.84*Math.cos(e.angle)-.58*Math.sin(e.angle)),
      y:e.y+scale*(.84*Math.sin(e.angle)+.58*Math.cos(e.angle))
    }));
  }

  function codex(mesh,x,y,z,angle,w,d,h) {
    const layer=(dz,width,depth,height,m)=>World.box(mesh,x,y,z+dz,width,depth,height,m,1,angle);
    layer(0,w,d,.05,leather);
    layer(.05,w-.06,d-.04,h,paper);
    layer(h+.05,w,d,.05,leather);
    layer(h+.105,w*.68,.064,.022,gold); layer(h+.106,.060,d*.56,.022,gold);
  }
  function projectile(shot) {
    const mesh=[],travel=7.4-shot.remaining;
    const f=Math.min(1,travel/Math.max(.5,shot.aimDistance));
    const z=(.05+3.1*scale)*(1-f)+1.12*f+.78*Math.sin(Math.PI*f);
    codex(mesh,shot.x,shot.y,z,Math.atan2(shot.dir.y,shot.dir.x)+travel*2.6,.72,.54,.12);
    return mesh;
  }
  let stillPose;
  // u is to his left, v ahead of him, z up, all before scaling.
  function model(e,now,calm=false) {
    // 0: long fingers laid loosely on the book. 1: closed hard round it.
    const grip=e.grip ?? (e.dormant?0:1);
    if (e.dormant && !grip && stillPose && stillPose.x===e.x && stillPose.y===e.y && stillPose.angle===e.angle) return stillPose.mesh;
    const mesh=[],angle=e.angle,c=Math.cos(angle),s=Math.sin(angle);
    // The stride shifts the weight of the robe between planted feet.
    const base=1.37-1.32*(e.leave||0), stride=(e.gait ?? 0)*Math.PI/.76;
    const pace=(e.pace ?? 0)*(calm?.35:1);
    const wind=e.wind ? 1-e.wind.left/e.wind.duration : 0;
    const draw=wind*wind*(3-2*wind), follow=Math.pow((e.release ?? 0)/.45,.8);
    const breath=e.dormant || calm?0:Math.sin(now*3)*.035;
    const lift=e.awakening>0?.20*Math.sin(Math.PI*e.awakening/.85):0;
    const sway=Math.sin(stride)*pace*.10, bob=Math.sin(stride)**2*pace*.075;
    const twist=draw*.31-follow*.36+Math.sin(stride)*pace*.09;
    const lean=.12*pace-.29*draw+.46*follow;
    const root=(u,v,z)=>[e.x+scale*(u*c-v*s),e.y+scale*(u*s+v*c),base+z*scale];
    const at=(u,v,z)=>{
      const shoulder=Math.min(1,z/2.8), yaw=twist*shoulder;
      const cs=Math.cos(yaw), sn=Math.sin(yaw);
      return root(u*cs-v*sn+sway*shoulder,u*sn+v*cs+lean*shoulder,z+bob*shoulder);
    };
    const mix=(a,b,t)=>a+(b-a)*t;
    function join(a,b,m) {
      for (let i=0;i<a.length;i++) {
        const j=(i+1)%a.length;
        World.surface(mesh,[a[i],a[j],b[j],b[i]],m);
      }
    }
    // Stacked elliptical sections: [z, u, v, half-width, half-depth].
    function loft(sections,m,sides=12,pleat=0,place=at) {
      let previous;
      for (const [z,u,v,rx,ry] of sections) {
        const loop=Array.from({length:sides},(_,i)=>{
          const a=i*2*Math.PI/sides, ripple=1+pleat*Math.cos(sides/3*a);
          return place(u+rx*ripple*Math.cos(a),v+ry*ripple*Math.sin(a),z);
        });
        if (previous) join(previous,loop,m);
        previous=loop;
      }
    }
    // A tapered length between two points, for arms, fingers and feet.
    function limb(a,b,r0,r1,m,place=at,sides=8) {
      const d=b.map((v,i)=>v-a[i]), len=Math.hypot(...d);
      if (len<.001) return;
      const axis=d.map(v=>v/len), yz=Math.hypot(axis[1],axis[2]);
      const n=yz>.001?[0,-axis[2]/yz,axis[1]/yz]:[0,1,0];
      const t=[axis[1]*n[2]-axis[2]*n[1],axis[2]*n[0]-axis[0]*n[2],axis[0]*n[1]-axis[1]*n[0]];
      const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
        const g=i*2*Math.PI/sides, cs=Math.cos(g)*r, sn=Math.sin(g)*r;
        return place(...p.map((v,j)=>v+n[j]*cs+t[j]*sn));
      });
      join(ring(a,r0),ring(b,r1),m);
    }
    const ball=(u,v,z,r,m,place=at)=>loft([[z-r,u,v,r*.2,r*.2],[z-r*.6,u,v,r*.82,r*.82],[z,u,v,r,r],
      [z+r*.6,u,v,r*.82,r*.82],[z+r,u,v,r*.2,r*.2]],m,8,0,place);

    // Match the planted foot's backward travel to the distance he walks.
    // The other foot clears the paving and returns to the front of the step.
    for(const side of [-1,1]) {
      const cycle=(stride/(Math.PI*2)+(side<0?.5:0))%1, planted=.58;
      const swing=Math.max(0,(cycle-planted)/(1-planted)), ease=swing*swing*(3-2*swing);
      const step=(cycle<planted?mix(.345,-.345,cycle/planted):mix(-.345,.345,ease))*pace;
      const lift=Math.sin(Math.PI*swing)*.19*pace;
      const u=side>0?.47:-.46, v=(side>0?.48:.13)+step;
      const foot=(x,y,z)=>root(u+x,v+y,z+lift);
      const ankle=[u,v-.17,.24+lift], knee=[u*.85,v*.54-.04,.55+lift*.38];
      limb([u*.63,-.08,.99],knee,.19,.145,patina,root);
      limb(knee,ankle,.145,.125,rim,root);
      loft([[.008,0,.02,.23,.34],[.064,0,.02,.265,.355],[.14,0,-.005,.255,.32],
        [.21,0,-.08,.206,.245],[.28,0,-.15,.131,.15],[.31,0,-.16,.055,.07]],rim,12,0,foot);
      for(let toe=0;toe<5;toe++) {
        const x=side*(-.165+toe*.094), y=.287+(4-toe)*.016;
        const big=side>0 && toe===0, width=toe===0?.094:.052-toe*.004;
        const depth=toe===0?.118:.086-toe*.005;
        loft([[.015,x,y,width*.82,depth*.83],[.056,x,y,width,depth],
          [.114,x,y-.006,width*.90,depth*.86],[.145,x,y-.01,width*.63,depth*.63],
          [.152,x,y-.01,.004,.004]],big?polished:rim,10,0,foot);
        if(big) loft([[.130,x,y+.025,.052,.044],[.153,x,y+.026,.047,.041],
          [.163,x,y+.025,.035,.034],[.165,x,y+.023,.004,.004]],shine,8,0,foot);
      }
    }

    // ---- the robe ----------------------------------------------------------
    // Cross sections of the cope, widest and swept back to his right at the hem.
    const body=[[.52,-.16,-.08,.90,.58],[1.05,-.11,-.06,.72,.50],[1.80,-.03,-.03,.55,.42],
      [2.50,0,-.02,.56,.40],[2.98,0,-.02,.70,.40],[3.20,0,0,.56,.34],[3.36,0,.03,.20,.19]];
    const across=z=>{
      let i=1; while (i<body.length-1 && body[i][0]<z) i++;
      const lo=body[i-1], hi=body[i], t=Math.max(0,Math.min(1,(z-lo[0])/(hi[0]-lo[0])));
      return lo.map((v,j)=>mix(v,hi[j],t));
    };
    // The tunic showing beneath, in short straight flutes down to the plinth.
    loft([[.03,-.14,-.08,.82,.52],[.34,-.13,-.08,.76,.50],[.80,-.09,-.05,.64,.44]],fold,36,.10);
    loft(body,patina,30,.025);
    // Deep pipe folds falling straight from the shoulders, their ends lifting
    // and spreading into the hem.
    [[-.80,.52,.105,rim],[-.56,.40,.075,fold],[-.30,.56,.090,rim],[-.05,.46,.070,fold],
      [.20,.60,.088,rim],[.47,.50,.075,fold],[.74,.66,.085,rim]].forEach(([spread,hem,r,m])=>{
      const run=[hem,1.15,1.95,2.55,2.94].map(z=>{
        const [,u,v,rx,ry]=across(z);
        return [u+rx*spread,v+ry*Math.sqrt(1-spread*spread)+.012,z];
      });
      for (let i=1;i<run.length;i++) limb(run[i-1],run[i],r*(i===1?1.25:1.05-i*.11),r*(1.05-(i+1)*.11),m,at,7);
      ball(run[0][0],run[0][1]-.01,run[0][2],r*1.2,m);
    });
    // The sail of the cope hanging from the raised arm, billowing behind him.
    loft([[.62,-.94,-.44,.20,.10],[1.05,-.82,-.42,.16,.09],[1.70,-.76,-.36,.19,.09],
      [2.35,-.88,-.28,.30,.11],[2.82,-.90,-.16,.32,.14],[3.00,-.80,-.08,.22,.12]],fold,12);
    limb([-1.02,-.30,2.30],[-.86,-.34,1.10],.055,.045,rim);
    limb([-1.10,-.22,2.70],[-1.02,-.30,2.30],.06,.055,rim);
    // The opened edges of the cope run from each shoulder.
    for (const side of [-1,1]) limb([side*.52,.22,3.05],[side*.34,.42,2.20],.085,.05,rim);

    // ---- right arm: elbow out, hand beside the mitre, forefinger raised ----
    const up=lift+breath*.5;
    const armSwing=Math.sin(stride)*pace*.24+.38*draw-.32*follow;
    const guard=(u,v,z)=>at(u,v+armSwing*Math.max(0,z-3.02),z-.19*follow*Math.max(0,z-3.02));
    const elbow=[-1.14,.08,3.02+up*.4];
    limb([-.50,-.02,3.04],elbow,.27,.25,patina,guard);
    limb(elbow,[-1.11,.18,3.66+up],.26,.14,patina,guard);
    limb([-1.11,.17,3.52+up],[-1.11,.18,3.72+up],.17,.23,rim,guard);
    limb([-1.11,.19,3.68+up],[-1.10,.22,3.92+up],.13,.17,skin,guard);
    limb([-1.10,.22,3.92+up],[-1.09,.24,4.16+up],.17,.13,skin,guard);
    const finger=(points,r,place=at)=>{
      for(let i=1;i<points.length;i++) limb(points[i-1],points[i],r-(i-1)*.008,r-i*.008,skin,place,6);
    };
    finger([[-1.15,.25,4.10+up],[-1.16,.27,4.46+up],[-1.11,.28,4.74+up],[-1.02,.28,4.84+up]],.066,guard);
    for (let i=0;i<3;i++) {
      const u=-1.05+i*.07, z=4.12-i*.09+up;
      finger([[u,.26,z],[u+.20,.32,z+.08],[u+.24,.33,z-.10]],.052,guard);
    }
    finger([[-1.04,.30,3.92+up],[-.86,.36,4.02+up],[-.80,.38,4.14+up]],.060,guard);

    // ---- left arm and the book, held up before the shoulder -----------------
    const back=draw*.57-follow*.83, rise=draw*.62-follow*.19+breath;
    const move=(u,v,z)=>[u,v-back,z+rise];
    const low=[.96,.02-back*.4,2.22+rise*.4], hand=move(1.14,.42,2.56);
    limb([.52,-.02,3.04],low,.25,.23,patina);
    limb(low,hand,.21,.13,patina);
    limb([1.04,.14-back*.6,2.32+rise*.6],[1.12,.36-back,2.50+rise],.17,.20,rim);
    if (!e.release) {
      const block=(u,v,z,w,d,h,m)=>{
        const [x,y,low]=at(u,v-back,z+rise);
        World.box(mesh,x,y,low,w*scale,d*scale,h*scale,m,1,angle+.10);
      };
      // A thick closed book, upright: two boards, the pages and the spine.
      block(.80,.54,2.48,.54,.15,.76,rim);
      for (const dv of [-.10,.10]) block(.80,.54+dv,2.45,.60,.06,.82,fold);
      block(.51,.54,2.45,.08,.26,.82,rim);
      block(.80,.67,2.55,.36,.02,.62,patina);
      // Long bony fingers across the cover. At rest they lie spread and a
      // little raised; as he wakes they close on it.
      limb(hand,move(1.16,.60,2.66),.13,.11,skin);
      for (let i=0;i<4;i++) {
        const z=2.58+i*.16, spread=(i-1.5)*mix(.08,0,grip);
        const root=move(1.14,.63,z), knuckle=move(mix(.98,.95,grip),mix(.85,.75,grip),z+.05+spread),
          tip=move(mix(.76,.60,grip),mix(.88,.69,grip),z+.02+spread*1.8);
        limb(root,knuckle,.058,.052,skin,at,6); limb(knuckle,tip,.052,.038,skin,at,6);
        ball(...knuckle,.058,skin);
      }
      finger([move(1.10,.61,2.54),move(.92,.74,2.44),move(.72,.70,2.46)],.062);
    } else {
      for (let i=0;i<4;i++) finger([move(.90,.56,2.76+i*.08),move(.82,.86,2.82+i*.14)],.055);
    }

    // ---- head, turned over the book ----------------------------------------
    const turn=(e.alert?.49:.78)-draw*.45+follow*.25, ct=Math.cos(turn), st=Math.sin(turn);
    const head=(u,v,z)=>at(u*ct+v*st,.08+v*ct-u*st,z+breath);
    loft([[3.26,0,.00,.14,.14],[3.44,0,.05,.20,.21],[3.64,0,.06,.23,.23],[3.84,0,.04,.24,.23],[4.00,0,0,.22,.21]],skin,14,0,head);
    for (const side of [-1,1]) {
      ball(side*.11,.245,3.72,.058,recess,head);
      if (e.alert) ball(side*.11,.305,3.72,.036,glow,head);
      limb([side*.03,.29,3.80],[side*.22,.20,3.82],.055,.045,rim,head);
      // Long curled hair to the shoulders.
      for (let k=0;k<6;k++) ball(side*(.24+(k%2)*.035),-.02-k*.018,3.86-k*.12,.092-k*.004,k%2?curl:patina,head);
      limb([0,.34,3.56],[side*.22,.27,3.42],.066,.040,curl,head);
    }
    limb([0,.27,3.78],[0,.43,3.58],.050,.078,rim,head);
    // The great beard: a mass of carved curls down onto the chest.
    loft([[2.74,0,.50,.04,.04],[2.96,0,.48,.14,.11],[3.20,0,.40,.22,.15],[3.42,0,.27,.24,.15],[3.54,0,.22,.19,.10]],curl,18,.07,head);
    for (const [u,v,z] of [[-.17,.38,3.38],[.17,.38,3.38],[0,.46,3.34],[-.11,.50,3.18],[.11,.50,3.18],
      [0,.57,3.06],[-.09,.53,2.94],[.06,.53,2.86],[0,.51,2.76]]) ball(u,v,z,.082,(u+z*7|0)%2?rim:curl,head);
    // The tall pointed cap with its turned brim, and the little budded cross.
    loft([[3.90,0,0,.31,.29],[3.99,0,0,.33,.31],[4.03,0,0,.25,.24]],rim,14,0,head);
    loft([[4.00,0,0,.26,.25],[4.22,0,-.01,.20,.19],[4.48,0,-.02,.11,.105],[4.72,0,-.03,.025,.025]],patina,14,0,head);
    limb([0,-.03,4.66],[0,-.03,4.98],.034,.034,rim,head);
    limb([-.12,-.03,4.87],[.12,-.03,4.87],.034,.034,rim,head);
    for (const [u,z] of [[-.13,4.87],[.13,4.87],[0,5.00]]) ball(u,-.03,z,.052,rim,head);

    if (e.dormant && !grip) stillPose={x:e.x,y:e.y,angle:e.angle,mesh};
    return mesh;
  }
  return {kinds:{grgur:kind},create,model,projectile};
})();
