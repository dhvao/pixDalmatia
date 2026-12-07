"use strict";

// The Golden Gate monument stays on its plinth. Only Split loads this encounter.
const Grgur = (() => {
  const kind={name:"Grgur Ninski",attack:"book",hp:110,windup:1.15,recovery:1.9};
  const metal=color=>({color,texture:"fine",sculpture:true});
  const patina=metal([111,130,105]), fold=metal([57,77,69]), rim=metal([167,162,117]);
  const gold=metal([212,168,77]), leather={color:[139,55,37],texture:"fine"}, paper={color:[249,216,151],texture:"fine"};
  const scale=1.23;
  const cheek=metal([164,151,112]), beard=metal([83,96,81]), recess=metal([48,57,49]);
  const glow=metal([255,202,94]);
  function create(area,player,{dist,point,inSight,launch}) {
    const {x,y,approach}=area.monument;
    const statue={id:0,kind:"grgur",model:"grgur",x,y,approach,large:true,angle:-.32,
      hp:kind.hp,maxHp:kind.hp,dormant:true,alert:false,hurt:0,fall:0,stun:0,
      wind:null,recovery:0,awakening:0,release:0};
    function stepEnemy(e,dt) {
      if (!e.hp) { e.fall=Math.max(0,e.fall-dt); return; }
      const distance=dist(e,player);
      e.hurt=Math.max(0,e.hurt-dt);
      e.release=Math.max(0,e.release-dt);
      if (e.dormant) {
        if (distance>4.25 || !inSight(e,player)) return;
        e.dormant=false; e.alert=true; e.awakening=.85;
      }
      if (distance>8) {
        e.dormant=true; e.alert=false; e.wind=null; e.recovery=0;
        e.angle=-.32; e.stun=0; e.release=0; e.awakening=0;
        return;
      }
      if (e.awakening>0) { e.awakening=Math.max(0,e.awakening-dt); return; }
      if (e.stun>0) { e.stun=Math.max(0,e.stun-dt); return; }
      if (e.wind) {
        e.wind.left-=dt;
        if (e.wind.left<=0) {
          const hand={x:e.x+scale*(.74*Math.cos(e.angle)-.52*Math.sin(e.angle)),
            y:e.y+scale*(.74*Math.sin(e.angle)+.52*Math.cos(e.angle))};
          launch(hand,e.wind.aim,true,"book");
          e.release=.45; e.wind=null; e.recovery=kind.recovery;
        }
        return;
      }
      e.recovery=Math.max(0,e.recovery-dt);
      if (!e.recovery && distance<=6.5 && inSight(e,player)) {
        e.angle=Math.atan2(e.x-player.x,player.y-e.y);
        e.wind={left:kind.windup,duration:kind.windup,aim:point(player)};
      }
    }
    return {enemies:[statue],stepEnemy};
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
    const z=(.42+2.55*scale)*(1-f)+1.12*f+.78*Math.sin(Math.PI*f);
    codex(mesh,shot.x,shot.y,z,Math.atan2(shot.dir.y,shot.dir.x)+travel*2.6,.72,.54,.12);
    return mesh;
  }
  let stillPose;
  function model(e,now) {
    if (e.dormant && stillPose && stillPose.x===e.x && stillPose.y===e.y && stillPose.angle===e.angle) return stillPose.mesh;
    const mesh=[],angle=e.angle,c=Math.cos(angle),s=Math.sin(angle);
    const pos=(u,v)=>[e.x+scale*(u*c-v*s),e.y+scale*(u*s+v*c)];
    const base=.42;
    const part=(u,v,z,w,d,h,m)=>World.box(mesh,...pos(u,v),z*scale+base,w*scale,d*scale,h*scale,m,1,angle);
    const ring=(u,v,z,rings,m,stretch=1,n=12)=>World.lathe(mesh,...pos(u,v),z*scale+base,rings.map(([h,r])=>[h*scale,r*scale]),n,m,angle,stretch);
    const wind=e.wind ? 1-e.wind.left/e.wind.duration : 0;
    const breath=e.dormant?0:Math.sin(now*3)*.048;
    const lift=e.awakening>0?.20*Math.sin(Math.PI*e.awakening/.85):0;
    // Moving the centre of each section sculpts sloping limbs, cheeks and drapery.
    function loft(sections,material,sides=12,pleat=0) {
      let previous;
      for (const [z,u,v,rx,ry] of sections) {
        const loop=Array.from({length:sides},(_,i)=>{
          const a=i*2*Math.PI/sides;
          const ripple=1+pleat*Math.cos(9*a+z*.65);
          return [...pos(u+rx*ripple*Math.cos(a),v+ry*ripple*Math.sin(a)),base+z*scale];
        });
        if (previous) for (let i=0;i<sides;i++) {
          const j=(i+1)%sides;
          World.surface(mesh,[previous[i],previous[j],loop[j],loop[i]],material);
        }
        previous=loop;
      }
    }
    // Weight on the back leg, with a worn, projecting right foot.
    for (const [x,y] of [[-.31,.10],[.30,.45]]) {
      ring(x,y,.01,[[0,.23],[.07,.28],[.17,.22]],fold,1.63);
      ring(x,y+.14,.08,[[0,.23],[.13,.22],[.20,.13]],patina,1.35);
    }
    for (let i=0;i<4;i++) ring(.22+i*.085,.76-i*.045,.06,[[0,.078],[.07,.087],[.12,.04]],i===0?gold:rim,1.18);
    loft([[.19,.03,-.09,.89,.60],[.38,.03,-.10,.90,.63],[1,.06,-.08,.72,.53],
      [1.66,-.03,0,.57,.44],[2.18,-.06,-.02,.73,.50],[2.49,-.06,-.03,.79,.45],[2.69,0,0,.34,.31]],patina,54,.085);
    // The cope slopes from the shoulders and gathers around the arms.
    loft([[1.45,-.13,-.08,.68,.46],[1.84,-.15,-.08,.78,.51],[2.24,-.10,-.04,.87,.53],
      [2.49,-.04,-.03,.82,.46],[2.70,.02,.02,.37,.32]],fold,36,.055);
    for (const side of [-1,1]) {
      loft([[.52,side*.23,.50,.10,.045],[1.27,side*.19,.49,.105,.05],[1.91,side*.17,.48,.092,.05],
        [2.36,side*.23,.48,.12,.055],[2.65,side*.20,.25,.10,.046]],rim,8);
      part(side*.23,.55,.66,.16,.04,.038,gold);
    }
    // Cheekbones, brow, recessed eyes and moustache project from the face.
    const z=breath;
    loft([[2.65+z,0,.07,.19,.21],[2.86+z,0,.09,.29,.28],[3.04+z,0,.085,.35,.31],
      [3.29+z,-.018,.06,.37,.31],[3.47+z,-.025,.02,.31,.28]],cheek,16);
    for (const side of [-1,1]) {
      ring(side*.33,.04,2.99+z,[[0,.069],[.10,.10],[.21,.058]],patina,.79);
      loft([[2.91+z,side*.17,.30,.09,.05],[3.02+z,side*.20,.32,.14,.075],[3.11+z,side*.20,.29,.12,.06]],rim,8);
      part(side*.15,.369,3.14+z,.15,.034,.054,e.alert?glow:recess);
      loft([[3.19+z,side*.15,.35,.13,.055],[3.26+z,side*.18,.31,.15,.089],[3.30+z,side*.20,.25,.06,.045]],patina,8);
    }
    loft([[2.98+z,0,.43,.091,.075],[3.04+z,0,.46,.096,.095],[3.12+z,0,.40,.065,.07],[3.25+z,0,.34,.063,.045]],rim,8);
    loft([[2.31+z,.025,.28,.04,.06],[2.62+z,.015,.33,.26,.15],[2.84+z,0,.31,.31,.16],[3.0+z,0,.26,.30,.12]],beard,28,.075);
    for (const side of [-1,1]) {
      loft([[2.82+z,side*.23,.40,.045,.045],[2.94+z,side*.15,.45,.11,.08],[3.00+z,side*.07,.41,.066,.05]],patina,9);
      for (let j=0;j<3;j++) {
        const u=side*(.045+j*.076);
        loft([[2.39+z+j*.086,u*.56,.36,.018,.028],[2.63+z+j*.045,u,.43,.045,.048],[2.86+z,u,.43,.052,.05]],j===1?rim:patina,7);
      }
    }
    loft([[3.36+z,-.018,0,.38,.29],[3.48+z,-.022,0,.41,.31],[3.78+z,-.036,-.03,.31,.21],
      [4.00+z,-.063,-.04,.15,.095],[4.15+z,-.08,-.06,.018,.018]],patina,12);
    ring(-.02,.01,3.39+z,[[0,.405],[.075,.408]],rim,.77);
    // Bent elbow, individual knuckles, thumb and an extended index finger.
    loft([[1.99,-.63,.04,.23,.23],[2.20,-.94,.15,.26,.24],[2.44,-1.09,.20,.27,.23],
      [2.71+lift,-1.02,.22,.20,.19],[2.86+lift,-1.00,.23,.18,.16]],patina,14,.055);
    loft([[2.82+lift,-1.01,.22,.13,.11],[3.06+lift,-1.03,.24,.16,.12],[3.22+lift,-1.02,.22,.135,.10]],cheek,10);
    for (let i=0;i<3;i++) ring(-1.10+i*.084,.29,3.13+lift,[[0,.046],[.10,.054],[.17-i*.023,.032]],rim,.87);
    loft([[3.15+lift,-1.105,.23,.060,.069],[3.36+lift,-1.14,.24,.052,.054],[3.59+lift,-1.18,.20,.031,.035],[3.62+lift,-1.18,.20,.012,.015]],rim,9);
    loft([[2.99+lift,-.92,.29,.058,.060],[3.14+lift,-.87,.34,.065,.070],[3.21+lift,-.88,.34,.035,.04]],cheek,8);
    const handZ=2.07+.58*wind+.22*e.release/.45+breath,handY=.32-.30*wind+.37*e.release/.45;
    ring(.67,.02,1.86,[[0,.22],[.32,.34],[.65,.24]],patina);
    ring(.78,handY,handZ-.26,[[0,.17],[.25,.23],[.35,.19]],rim);
    if (!e.release) {
      // Upright folio against his shoulder, with a raised spine, clasps and cover cross.
      const bx=.76, by=handY+.24, bottom=handZ-.12;
      part(bx,by,bottom,.86,.22,.98,e.dormant?rim:paper);
      for (const side of [-1,1])
        part(bx,by+side*.135,bottom-.035,.94,.056,1.06,e.dormant?fold:leather);
      part(bx-.44,by,bottom-.035,.12,.30,1.06,e.dormant?rim:leather);
      for (const dz of [.10,.80]) part(bx+.34,by+.17,bottom+dz,.18,.04,.10,gold);
      part(bx,by+.175,bottom+.22,.07,.045,.58,gold);
      part(bx,by+.176,bottom+.56,.38,.045,.07,gold);
      part(bx,by+.19,bottom-.06,.28,.11,.10,rim);
    }
    if (e.dormant) stillPose={x:e.x,y:e.y,angle:e.angle,mesh};
    return mesh;
  }
  return {kinds:{grgur:kind},create,model,projectile};
})();
