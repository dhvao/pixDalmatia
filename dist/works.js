"use strict";

// The Škver great berth: a warehouse that makes ship sections, a bridge crane
// the hero drives, and the ship that is stacked in the water section by
// section. This file holds the rules and the models; yard-view.js draws them
// and sailing.js sails the finished ship.
const Works=(()=>{
  const {noise}=World;
  // Sections are modelled once per eighth of a turn, with the faces that hide
  // from the camera dropped in the turned frame, so that a section that comes
  // out of the hall sideways shows its windows and its hull colours.
  let ROT=0;
  const rc=(u,v)=>[u*Math.cos(ROT)-v*Math.sin(ROT),u*Math.sin(ROT)+v*Math.cos(ROT)];
  const box=(m,u,v,z,l,w,h,k,light=1)=>{ const [x,y]=rc(u,v); World.box(m,x,y,z,l,w,h,k,light,ROT); };
  const surface=(m,q,k,light=1)=>World.surface(m,ROT?q.map(([u,v,z])=>[...rc(u,v),z]):q,k,light);
  const lathe=(m,u,v,z,rings,sides,k,rot=0,stretch=1)=>{ const [x,y]=rc(u,v); World.lathe(m,x,y,z,rings,sides,k,rot+ROT,stretch); };
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=t=>t*t*(3-2*t);
  const mat=(color,more)=>({color,texture:"fine",...more});
  const steel=mat([120,130,138]), dark=mat([52,58,66]), yellow=mat([240,184,40]), black=mat([34,36,40]);
  const white=mat([238,238,230]), cream=mat([226,220,200]), red=mat([186,52,44]), navy=mat([28,48,84]);
  const teak=mat([176,128,82]), glass=mat([66,104,132],{window:true}), orange=mat([232,116,40]), blue=mat([40,110,180]);
  const rope=mat([196,168,112]), rust=mat([150,92,64]), skin=mat([224,178,142]), plate=mat([96,116,130]);
  const designs=[
    {name:"Red Mullet",detail:"Vermilion hull · orange trim",outfit:"Survey · instrument racks",color:[186,52,44],trim:[232,116,40]},
    {name:"Blue Adriatic",detail:"Deep blue hull · turquoise trim",outfit:"Research · enclosed lockers",color:[46,93,156],trim:[75,174,190]},
    {name:"Olive Current",detail:"Olive hull · brass trim",outfit:"Salvage · open cargo rack",color:[91,125,74],trim:[232,178,70]},
    {name:"Pearl Gull",detail:"Pearl-white hull · sea-blue trim",outfit:"Expedition · stowed tenders",color:[222,224,214],trim:[56,128,170]},
    {name:"Midnight Fathom",detail:"Near-black hull · gold trim",outfit:"Deep · sealed dive lockers",color:[34,44,62],trim:[218,170,70]},
    {name:"Saffron Skiff",detail:"Saffron hull · charcoal trim",outfit:"Rescue · tow winches",color:[224,166,52],trim:[52,56,60]},
    {name:"Coral Reef",detail:"Coral hull · turquoise trim",outfit:"Survey · mast arrays",color:[214,104,92],trim:[70,184,176]},
    {name:"Slate Mariner",detail:"Slate-grey hull · crimson trim",outfit:"Archaeology · sorting tables",color:[96,108,122],trim:[196,56,60]}
  ];

  // ---- the yard ------------------------------------------------------------
  const berth={x:44,y:-124};                  // centre of the ship as it is built
  const pad={x:44,y:-107};                    // where the cart sets sections down
  const door={x:32.4,y:-107};                 // the hall's east door
  const booth={x:39.5,y:-100.5};              // the crane driver stands here
  const lines=[
    {x:37.5,y:-117.5,deck:[-4.4,2.62,2.6]},
    {x:51.5,y:-117.5,deck:[6.8,2.94,2.6]}
  ];
  const gangway={x:44.5,y:-117.5};
  // Where the launched ship lies: far enough out and along that neither the
  // gantry's high rails nor its posts cross her on screen.
  const anchorage={x:35,y:-142};
  // She leaves the berth straight out between the rails, and only then bears
  // away to the anchorage. `k` 0 at the anchorage, 1 in the berth.
  const fairway=[anchorage,{x:berth.x,y:-138},berth];
  function between(k) {
    const legs=fairway.slice(1).map((p,i)=>Math.hypot(p.x-fairway[i].x,p.y-fairway[i].y));
    let d=Math.max(0,Math.min(1,k))*legs.reduce((a,b)=>a+b), i=0;
    while(i<legs.length-1 && d>legs[i]) d-=legs[i++];
    const a=fairway[i], b=fairway[i+1], t=d/legs[i];
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  }
  const boardingGate=[3.05,3.13,2.6];
  function shipPoint(ship,[u,v,z]) {
    const c=Math.cos(ship.a), s=Math.sin(ship.a);
    return [ship.x+u*c-v*s,ship.y+u*s+v*c,z];
  }
  const mooringEnds=(ship,line)=>[[line.x,line.y-.15,.71],shipPoint(ship,[line.deck[0],line.deck[1],line.deck[2]+.27])];
  function gangwayRoute() {
    // A pontoon walk out from the quay, then the ramp up her side.
    return [[gangway.x,gangway.y-.2,.22],[44.5,-129,.3],[39.5,-136.2,.5],
      shipPoint({...anchorage,a:0},[boardingGate[0],boardingGate[1]-.07,boardingGate[2]-.3])];
  }
  const rails={west:32.5,east:55.5,north:-129.5,south:-101.5,height:12.4,posts:[-101.5,-112.5,-117.5,-129.5]};
  const reach={x0:35,x1:53,y0:-128.5,y1:-103};  // where the hook can go
  const parkedCrane={x:booth.x+8,y:reach.y1,z:10};
  const SLING=1.7;

  // ---- the sections ---------------------------------------------------------
  // Each is modelled about its own centre with its base at z=0: u runs from
  // bow (−) to stern (+), v across. `at` is its place on the ship (u, base z).
  // A loft: stations are [u, half beam]; bands are [z0, z1, scale0, scale1, material].
  function loft(m,stations,bands,deck,off=0,paintEnds=false) {
    const both=(q,k)=>{ q=q.map(([u,v,z])=>[u,v+off,z]); surface(m,q,k); surface(m,[q[3],q[2],q[1],q[0]],k); };
    for(let i=1;i<stations.length;i++) {
      const [u0,w0]=stations[i-1], [u1,w1]=stations[i];
      for(const [z0,z1,a,b,k] of bands) for(const side of [-1,1])
        both([[u0,side*w0*a,z0],[u1,side*w1*a,z0],[u1,side*w1*b,z1],[u0,side*w0*b,z1]],k);
      const top=bands[bands.length-1];
      both([[u0,-w0*top[3],top[1]],[u1,-w1*top[3],top[1]],[u1,w1*top[3],top[1]],[u0,w0*top[3],top[1]]],deck);
    }
    // Close the two ends, where a section meets its neighbour.
    for(const [u,w] of [stations[0],stations[stations.length-1]]) for(const [z0,z1,a,b,k] of bands) {
      if(w<.05) continue;
      both([[u,-w*a,z0],[u,w*a,z0],[u,w*b,z1],[u,-w*b,z1]],paintEnds?k:rust);
    }
  }
  const hullBands=[[0,.45,.8,.9,red],[.45,.62,.9,.93,white],[.62,2,.93,1,navy],[2,2.18,1.03,1.03,white]];
  const B=(m,u,v,z,l,w,h,k)=>box(m,u,v,z,l,w,h,k);
  // ---- the explorer's deck crane ---------------------------------------------
  // A knuckle-boom crane on the work deck, in ship coordinates (u aft, v across,
  // z up from the keel). Its pose is {slew, boom, knuckle, line}: slew turns it
  // (0 = pointing aft), boom and knuckle are the raise of the two arms and line
  // is how far the hook hangs below the tip. `craneTip` says where the hook is,
  // so a later job (fishing things out of the sea) only has to move the pose.
  const craneMount=[4.6,1.9,3.8], craneStowed={slew:Math.PI*.82,boom:.12,knuckle:-.55,line:.35};
  const ARM=[3.6,3.1];
  function craneJoints(pose) {
    const [u0,v0,z0]=craneMount, c=Math.cos(pose.slew), s=Math.sin(pose.slew);
    const elbow=[u0+c*ARM[0]*Math.cos(pose.boom),v0+s*ARM[0]*Math.cos(pose.boom),z0+ARM[0]*Math.sin(pose.boom)];
    const a2=pose.boom+pose.knuckle;
    const tip=[elbow[0]+c*ARM[1]*Math.cos(a2),elbow[1]+s*ARM[1]*Math.cos(a2),elbow[2]+ARM[1]*Math.sin(a2)];
    return {base:[u0,v0,z0],elbow,tip,hook:[tip[0],tip[1],tip[2]-pose.line]};
  }
  // A square bar from A to B, faces turned outwards.
  function strut(m,A,P,t,k) {
    const d=[P[0]-A[0],P[1]-A[1],P[2]-A[2]], len=Math.hypot(...d)||1, n=d.map(x=>x/len);
    let e=[-n[1],n[0],0]; const el=Math.hypot(...e); e=el<1e-3?[1,0,0]:e.map(x=>x/el);
    const f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];
    const at=(p,a,b)=>[p[0]+(e[0]*a+f[0]*b)*t,p[1]+(e[1]*a+f[1]*b)*t,p[2]+(e[2]*a+f[2]*b)*t];
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const face=(q,out)=>{
      const u=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]], w=[q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]];
      const c=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
      World.surface(m,c[0]*out[0]+c[1]*out[1]+c[2]*out[2]<0?q.slice().reverse():q,k);
    };
    for(let i=0;i<4;i++) {
      const [a,b]=ring[i],[a2,b2]=ring[(i+1)%4], mid=[(e[0]*(a+a2)+f[0]*(b+b2)),(e[1]*(a+a2)+f[1]*(b+b2)),(e[2]*(a+a2)+f[2]*(b+b2))];
      face([at(A,a,b),at(A,a2,b2),at(P,a2,b2),at(P,a,b)],mid);
    }
    face(ring.map(([a,b])=>at(P,a,b)),n); face(ring.map(([a,b])=>at(A,a,b)),n.map(x=>-x));
  }
  // The crane on the ship lying at x,y with heading a (bow along −u turned by a).
  function deckCrane(x,y,a,pose=craneStowed,out=[],baseZ=0) {
    const c=Math.cos(a), s=Math.sin(a), W=([u,v,z])=>[x+u*c-v*s,y+u*s+v*c,z+baseZ];
    const j=craneJoints(pose);
    const turret=[j.base[0],j.base[1],j.base[2]+.05];
    World.box(out,...W(turret).slice(0,2),turret[2]+baseZ,.8,.8,.55,yellow,1,a+pose.slew);
    strut(out,W([turret[0],turret[1],turret[2]+.45]),W(j.elbow),.17,yellow);
    strut(out,W(j.elbow),W(j.tip),.12,yellow);
    strut(out,W([turret[0]+.25*Math.cos(pose.slew),turret[1]+.25*Math.sin(pose.slew),turret[2]+.3]),
      W([(j.base[0]+j.elbow[0])/2,(j.base[1]+j.elbow[1])/2,(j.base[2]+j.elbow[2])/2]),.09,dark);
    strut(out,W(j.tip),W([j.hook[0],j.hook[1],j.hook[2]+.18]),.025,black);
    const [hx,hy,hz]=W(j.hook); World.box(out,hx,hy,hz,.26,.22,.2,orange,1,a+pose.slew);
    return out;
  }
  const cradle=[5.95,-.9,2.8];
  function submersible(m,u,v,z) {
    lathe(m,u,v,z,[[0,.25],[.23,.52],[.57,.53],[.86,.37],[.97,.06]],12,yellow,0,1.85);
    B(m,u-.64,v,z+.54,.48,.62,.21,glass);
    for(const side of [-1,1]) {
      B(m,u+.45,v+side*.48,z+.12,.55,.19,.36,dark);
      B(m,u-.48,v+side*.37,z+.33,.29,.16,.12,white);
    }
    B(m,u+.28,v,z+.81,.12,.1,.24,orange);
  }
  function subModel(out,x,y,z,heading,scale) {
    const mesh=[];
    ROT=heading+Math.PI;
    try { submersible(mesh,0,0,0); } finally { ROT=0; }
    for(const face of mesh) out.push({...face,vertices:face.vertices.map(([u,v,h])=>[x+u*scale,y+v*scale,z+h*scale])});
  }
  function rail(m,u0,u1,v,z) {
    B(m,(u0+u1)/2,v,z+.42,u1-u0,.07,.07,white);
    for(let u=u0+.1;u<u1;u+=.7) B(m,u,v,z,.06,.06,.45,white);
  }
  // A deckhouse: walls, a band of separate windows on every face and a roof.
  function house(m,u,v,z,l,w,h,pitch=.85) {
    B(m,u,v,z,l,w,h,white);
    for(let a=-l/2+.55;a<l/2-.3;a+=pitch) for(const side of [-1,1])
      B(m,u+a,v+side*(w/2+.02),z+h*.35,pitch*.55,.05,h*.42,glass);
    for(let b=-w/2+.55;b<w/2-.3;b+=pitch) for(const side of [-1,1])
      B(m,u+side*(l/2+.02),v+b,z+h*.35,.05,pitch*.55,h*.42,glass);
    B(m,u,v,z+h,l+.3,w+.3,.14,cream);
  }
  function boat(m,u,v,z) {
    loft(m,[[u-1,.05],[u-.55,.36],[u+.55,.36],[u+1,.05]],[[z,z+.35,.7,1,orange]],white,v);
    for(const a of [-.6,.6]) B(m,u+a,v,z-.35,.1,.1,.75,steel);
  }
  // The explorer's seven lifts fit from the hull up. The deck crane moves
  // separately from its pedestal, and the sub has its own cradle.
  const iceBands=color=>[[0,.55,.55,.82,black],[.55,.75,.82,.88,white],[.75,2.42,.88,1,mat(color)],[2.42,2.6,1.03,1.03,white]];
  const sections=[
    {name:"Ice-class hull and work deck",short:"hull",length:16,beam:6.4,height:2.6,at:[0,0],
      draw(m,design) {
        loft(m,[[-8,.02],[-6.6,1.3],[-4.4,2.8],[-1.2,3.2],[4.4,3.2],[6.9,3.05],[8,2.65]],iceBands(designs[design].color),plate,0,true);
        // An ice knife at the stem and a row of portholes along both sides.
        B(m,-7.85,0,.1,.55,.18,1.8,black);
        for(let u=-4.2;u<=4.2;u+=.9) for(const s of [-1,1]) B(m,u,s*(u<-3.2?2.95:3.22),1.5,.24,.06,.24,glass);
        for(const s of [-1,1]) { B(m,-5.7,s*2.1,1.85,.55,.12,.45,black); B(m,-5.7,s*2.16,1.95,.28,.1,.22,steel); }
        // Foredeck: teak, a windlass and the bow mast.
        B(m,-4.4,0,2.6,4,4.4,.05,teak);
        for(const v of [-.6,.6]) lathe(m,-5.3,v,2.65,[[0,.24],[.34,.17],[.42,.24]],8,dark);
        B(m,-6.6,0,2.6,.13,.13,2.1,white); B(m,-6.6,0,4.65,.2,.2,.18,yellow);
        // Work deck aft and foredeck fittings.
        for(const u of [1.8,3.4]) B(m,u,0,2.6,1.2,3,.08,dark);
        rail(m,1.2,7,-3.08,2.6);
        rail(m,1.2,2.19,3.08,2.6); rail(m,3.93,7,3.08,2.6);
        for(const line of lines) {
          const [u,v,z]=line.deck;
          B(m,u,v,z,.5,.32,.07,dark);
          for(const side of [-1,1]) B(m,u+side*.13,v,z+.07,.12,.14,.2,steel);
          B(m,u,v,z+.24,.49,.14,.09,steel);
        }
      }},
    {name:"Accommodation and laboratories",short:"lab block",length:8,beam:5.4,height:1.9,at:[-1.6,2.6],
      draw(m) {
        house(m,0,0,0,7.6,4.7,1.72,.75);
        B(m,0,0,0,7.9,5.1,.06,teak);
        for(const s of [-1,1]) {
          rail(m,-3.9,3.9,s*2.52,0);
          // Expedition boats: orange inflatables on their davits.
          for(const u of [-1.7,1.7]) {
            loft(m,[[u-.8,.08],[u-.5,.34],[u+.6,.34],[u+.85,.26]],[[0,.3,.9,1,orange]],dark,s*2.85);
            B(m,u,s*2.6,.95,.08,.5,.08,steel); B(m,u-.65,s*2.45,0,.08,.08,1.05,steel); B(m,u+.65,s*2.45,0,.08,.08,1.05,steel);
          }
        }
        // A short funnel in the expedition colours at the back of the roof.
        lathe(m,2.8,0,1.86,[[0,.68],[1,.62]],10,white,0,.8);
        lathe(m,2.8,0,2.86,[[0,.62],[.26,.61]],10,orange,0,.8);
        lathe(m,2.8,0,3.12,[[0,.61],[.2,.58]],10,black,0,.8);
        for(const u of [-2.5,-.8]) B(m,u,0,1.86,.75,.75,.12,steel);
      }},
    {name:"Bridge and navigation mast",short:"bridge",length:4.2,beam:6.6,height:4.4,at:[-3.4,4.5],
      draw(m) {
        B(m,.2,0,0,3.6,4.4,1,white);
        B(m,-.15,0,1,3.3,4.4,.76,glass);
        for(let v=-2.1;v<=2.11;v+=.42) B(m,-1.82,v,1,.05,.07,.76,white);
        for(let u=-1.7;u<=1.5;u+=.53) for(const s of [-1,1]) B(m,u,s*2.22,1,.07,.05,.76,white);
        B(m,0,0,1.76,4,4.9,.16,white);
        // Bridge wings to either side.
        for(const s of [-1,1]) { B(m,-.7,s*2.8,.9,1.1,1,.12,cream); B(m,-.7,s*3.25,1.02,1.1,.08,.47,white); }
        // The mast: two radar scanners, a satellite dome each side and the lights.
        B(m,.6,0,1.92,.2,.2,2.2,white);
        B(m,.6,0,2.85,.13,2.1,.13,dark); B(m,.6,0,3.72,.13,1.6,.1,dark);
        for(const v of [-1.1,1.1]) lathe(m,1.3,v,1.92,[[0,.15],[.38,.13],[.54,.37],[.86,.39],[1.12,.2],[1.18,.02]],10,white);
        B(m,.6,.8,4.1,.15,.15,.15,red); B(m,.6,-.8,4.1,.15,.15,.15,mat([60,200,110])); B(m,.6,0,4.12,.15,.15,.22,yellow);
      }},
    {name:"Hydraulic deck crane",short:"rescue crane",length:1.9,beam:1.65,height:1.2,at:[4.6,2.6,1.9],
      draw(m) {
        lathe(m,0,0,0,[[0,.54],[.25,.46],[1.05,.36]],10,yellow);
        B(m,0,0,1,.9,.9,.2,dark);
        B(m,-.65,-.43,0,.22,.22,.83,yellow); B(m,-.65,-.43,.83,.4,.33,.12,glass);
      }},
    {name:"Stern gantry and winch",short:"stern gantry",length:1.2,beam:5.65,height:3,at:[7.45,2.6],
      draw(m,design) {
        const trim=mat(designs[design].trim);
        for(const v of [-2.64,2.64]) {
          B(m,0,v,0,.33,.33,2.7,trim); B(m,0,v,0,.74,.53,.25,dark);
          B(m,0,v,1.78,.37,.37,.25,white);
        }
        B(m,0,0,2.7,.4,5.58,.27,trim); B(m,0,0,2.45,.65,.82,.3,dark);
        for(const v of [-.6,0,.6]) B(m,0,v,2.36,.16,.12,.16,yellow);
      }},
    {name:"Salvage and science equipment",short:"deck equipment",length:2.1,beam:2.15,height:1.42,at:[2.65,2.64,-.95],outfitting:true,
      draw(m,design) {
        const trim=mat(designs[design].trim);
        B(m,0,0,0,2,2,.15,steel);
        for(const v of [-.62,.62]) {
          if(design===0) {
            for(const u of [-.56,.46]) lathe(m,u,v,.18,[[0,.25],[.85,.25],[1.1,.09]],8,trim);
          } else if(design===1) {
            B(m,0,v,.15,1.85,.66,.85,trim); B(m,0,v,.96,1.95,.72,.12,white);
          } else {
            B(m,0,v,.15,1.85,.64,.43,teak);
            for(const u of [-.8,.8]) B(m,u,v,.18,.12,.7,1.2,trim);
          }
        }
      }},
    {name:"Two-seat submersible and cradle",short:"submersible",length:2.2,beam:1.45,height:1.26,at:[cradle[0],2.6,cradle[1]],
      draw(m) {
        B(m,0,0,0,1.85,1.35,.2,dark);
        submersible(m,0,0,.2);
      }}
  ];
  const appearance=(section,build)=>sections[section].outfitting?build.outfit ?? build.design:build.design;
  const TURNS=8, built=designs.map(()=>sections.map(()=>[]));
  function modelAt(i,q,design) {
    const turns=built[design][i];
    if(!turns[q]) { const m=[]; ROT=q*Math.PI*2/TURNS; try { sections[i].draw(m,design); } finally { ROT=0; } turns[q]=m; }
    return turns[q];
  }

  // Faces of section `i` set down at x,y,z and turned by `a`.
  function posed(i,x,y,z,a=0,out=[],design=0) {
    // The nearest eighth-turn model, turned by what is left over.
    const q=Math.round(a*TURNS/(Math.PI*2)), rest=a-q*Math.PI*2/TURNS, c=Math.cos(rest), s=Math.sin(rest);
    for(const f of modelAt(i,((q%TURNS)+TURNS)%TURNS,design)) {
      const vertices=f.vertices.map(([u,v,h])=>[x+u*c-v*s,y+u*s+v*c,z+h]);
      // Turning a face can turn its back to the camera, so light it afresh.
      surface(out,vertices,f.material,1);
    }
    return out;
  }
  const seat=i=>({x:berth.x+sections[i].at[0],y:berth.y+(sections[i].at[2] ?? 0),z:sections[i].at[1],a:0});
  const radarMount=[-2.9,0,8.95], radarInk=mat([93,246,202]);
  function radarHead(out,x,y,a,spin,draft=0) {
    const [u,v,z]=radarMount;
    World.box(out,x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a),
      z+.35-draft,1.32,.19,.16,radarInk,1,a+spin);
  }
  // The whole ship as it stands, centred on x,y and heading a (0 = bow west).
  function ship(count,x=berth.x,y=berth.y,a=0,out=[],crane=null,design=0,salvage=null,outfit=design) {
    const c=Math.cos(a), s=Math.sin(a);
    for(let i=0;i<count;i++) {
      const [u,z,v=0]=sections[i].at;
      if(i===sections.length-1 && salvage?.sub) {
        World.box(out,x+u*c-v*s,y+u*s+v*c,z,1.85,1.35,.2,dark,1,a);
      } else posed(i,x+u*c-v*s,y+u*s+v*c,z,a,out,appearance(i,{design,outfit}));
    }
    if(count>=4) deckCrane(x,y,a,crane ?? craneStowed,out);
    if(salvage?.sub) {
      const [u,v,z]=salvage.sub;
      ROT=a;
      try {
        const mesh=[];
        submersible(mesh,u,v,z);
        for(const face of mesh) World.surface(out,face.vertices.map(([dx,dy,h])=>[x+dx,y+dy,h]),face.material);
      } finally { ROT=0; }
    }
    if(salvage?.radar) {
      const [u,v,z]=radarMount;
      World.box(out,x+u*c-v*s,y+u*s+v*c,z,.23,.23,.38,steel,1,a);
    }
    return out;
  }

  // ---- damage and repair -----------------------------------------------------
  // Five places on each side of the hull where she shows what she has been
  // through, worst first. Each is [u along the hull, z up from the keel].
  const scarSpots=[[-2.4,1.05],[2.3,.95],[-.2,1.2],[5.3,.9],[-4.6,1.1]];
  const hullStations=[[-8,.02],[-6.6,1.3],[-4.4,2.8],[-1.2,3.2],[4.4,3.2],[6.9,3.05],[8,2.65]];
  // Half the hull's width at u and height z, from the same loft as the model.
  function halfBeamAt(u,z) {
    let w=hullStations[0][1];
    for(let i=1;i<hullStations.length;i++) {
      const [u0,w0]=hullStations[i-1], [u1,w1]=hullStations[i];
      if(u>=u0 && u<=u1) { w=w0+(w1-w0)*(u-u0)/(u1-u0); break; }
      if(u>u1) w=w1;
    }
    const k=z<.55?.55+.27*z/.55:z<.75?.82+.06*(z-.55)/.2:.88+.12*Math.min(1,(z-.75)/1.67);
    return w*k;
  }
  // How badly each spot is marked for a hull at `hull` percent: 0 clean, 1
  // soot and a dent, 2 rust running from it, 3 holed.
  function scarLevels(hull) {
    const d=100-Math.max(0,Math.min(100,hull));
    return scarSpots.map((_,k)=>d<=k*18+6?0:1+(d>k*18+30)+(d>k*18+55));
  }
  const soot=mat([38,34,32]), char=mat([22,20,20]), torn=mat([168,174,178]), rustStreak=mat([150,74,44]);
  // The marks on a ship lying at x,y with heading a (0 = bow west).
  function scars(out,x,y,a,levels,design=0) {
    if(!levels?.some(Boolean)) return out;
    const c=Math.cos(a), s=Math.sin(a), dent=mat(designs[design].color.map(v=>v*.55));
    const at=(u,v)=>[x+u*c-v*s,y+u*s+v*c];
    const piece=(u,v,z,l,w,h,k)=>{ const [px,py]=at(u,v); World.box(out,px,py,z,l,w,h,k,1,a); };
    levels.forEach((level,k)=>{
      if(!level) return;
      const [u,z]=scarSpots[k];
      for(const side of [-1,1]) {
        const v=side*(halfBeamAt(u,z)+.045), n=(i,j)=>noise(k*7+i,side+3,j+60);
        piece(u+.05,v,z-.28,.95,.05,.56,dent);
        for(let i=0;i<4;i++) piece(u+(n(i,1)-.5)*1.1,v+side*.012,z-.3+n(i,2)*.55,.18+n(i,3)*.42,.05,.08+n(i,4)*.22,i%2?soot:char);
        if(level>=2) for(let i=0;i<2;i++) {
          const du=(i-.5)*.42+(n(i,5)-.5)*.12, top=z-.12;
          piece(u+du,v+side*.02,.62,.07,.05,Math.max(.1,top-.62),rustStreak);
        }
        if(level>=3) {
          piece(u-.1,v+side*.03,z-.1,.48,.05,.32,char);
          for(const [du,dz,l,h] of [[-.34,.06,.08,.2],[.16,.22,.22,.07],[.18,-.1,.1,.14],[-.2,-.12,.2,.06]])
            piece(u-.1+du,v+side*.06,z-.1+dz,l,.06,h,torn);
          // Scorched deck above the hole.
          piece(u,side*(halfBeamAt(u,2.5)-.35),2.62,1.1,.7,.03,soot);
        }
      }
    });
    return out;
  }
  // Where a repair plate sits on the south side of the ship in the berth.
  function plateSeat(k) {
    const [u,z]=scarSpots[k];
    return {x:berth.x+u,y:berth.y+halfBeamAt(u,z)+.09,z:z-.45,u,length:1.5,height:.9};
  }
  const primer=[158,168,176], glowing=[255,156,64], rivet=mat([70,74,80]);
  // A new plate: bare grey steel, glowing orange just after welding, then the
  // hull's own colour once the painters have passed (`paint` 0 to 1).
  function plateColor(heat,paint,design) {
    const base=primer.map((v,i)=>v+(designs[design].color[i]-v)*paint);
    return base.map((v,i)=>Math.round(v+(glowing[i]-v)*heat*.85));
  }
  function plateMesh(out,x,y,z,a,length,height,color) {
    const c=Math.cos(a), s=Math.sin(a);
    World.box(out,x,y,z,length,.07,height,mat(color),1,a);
    for(const du of [-length/2+.1,length/2-.1]) for(const dz of [.1,height-.12])
      World.box(out,x+du*c-.045*s,y+du*s+.045*c,z+dz,.07,.03,.06,rivet,1,a);
    return out;
  }
  // Plates on the ship lying at x,y with heading a: [{k, heat, paint}].
  function patches(out,x,y,a,list,design=0) {
    const c=Math.cos(a), s=Math.sin(a);
    for(const {k,heat=0,paint=0} of list ?? []) {
      const [u,z]=scarSpots[k], v=halfBeamAt(u,z)+.09;
      plateMesh(out,x+u*c-v*s,y+u*s+v*c,z-.45,a,1.5,.9,plateColor(heat,paint,design));
    }
    return out;
  }

  // The repair, start to finish: tugs bring her in from the anchorage, the
  // lines go on, the hall sends out a plate for every mark and the crane hangs
  // each on the hull for the welders, the painters go over her, she sounds her
  // horn, and the tugs take her back out. Times in seconds.
  const REPAIR={tow:5.5,moor:1.4,plate:5.4,paint:2.8,test:2.4,cast:1.2,back:5};
  const repairLength=plates=>REPAIR.tow+REPAIR.moor+plates*REPAIR.plate+REPAIR.paint+REPAIR.test+REPAIR.cast+REPAIR.back;
  // Everything the view and the game need at time t of a repair.
  function repairPose(r) {
    let t=r.t;
    const pose={phase:"tow",ship:{x:anchorage.x,y:anchorage.y},seated:r.plates,hot:null,carry:null,cart:null,hook:null,
      paint:null,horn:null,lines:0,tugs:null,spray:null,welding:null};
    const lerp=(a,b,k)=>a+(b-a)*k;
    // Two harbour tugs, one off each end and outside the gantry's rails, on short lines.
    const tugsAt=(sx,sy,pull)=>[{x:sx-14.6,y:sy+.5,angle:.1*pull,pull,end:-8},{x:sx+14.4,y:sy-.4,angle:Math.PI-.08*pull,pull,end:8}];
    if(t<REPAIR.tow) {
      const k=ease(clamp(t/REPAIR.tow));
      pose.ship=between(k);
      pose.tugs=tugsAt(pose.ship.x,pose.ship.y,1-Math.abs(k-.5)*2);
      pose.seated=0; return pose;
    }
    t-=REPAIR.tow;
    pose.ship={x:berth.x,y:berth.y}; pose.tugs=tugsAt(berth.x,berth.y,0);
    if(t<REPAIR.moor) { pose.phase="moor"; pose.lines=clamp(t/REPAIR.moor); pose.seated=0; return pose; }
    t-=REPAIR.moor; pose.lines=1; pose.tugs=null;
    if(t<r.plates*REPAIR.plate) {
      const k=Math.floor(t/REPAIR.plate), p=t-k*REPAIR.plate, seat=plateSeat(k);
      pose.phase="plates"; pose.plate=k; pose.seated=k+(p>=4.4?1:0);
      // The cart brings the plate out of the hall to the pad.
      const cartX=lerp(door.x-1,pad.x,ease(clamp(p/1.6)));
      if(p<2.3) pose.cart={x:cartX,y:pad.y,plate:true};
      else if(p<3.6) pose.cart={x:lerp(pad.x,door.x-1,ease(clamp((p-2.3)/1.3))),y:pad.y,plate:false};
      const travel=9.6, onCart={x:pad.x,y:pad.y,z:.52+.3+seat.height+.95}, over={x:seat.x,y:seat.y+.9,z:travel};
      const prev=k?plateSeat(k-1):{x:parkedCrane.x,y:parkedCrane.y};
      if(p<1.6) pose.hook={x:lerp(prev.x,pad.x,ease(p/1.6)),y:lerp(prev.y+(k?.9:0),pad.y,ease(p/1.6)),z:travel};
      else if(p<2.2) pose.hook={x:pad.x,y:pad.y,z:lerp(travel,onCart.z,ease((p-1.6)/.6))};
      else if(p<2.6) pose.hook={x:pad.x,y:pad.y,z:lerp(onCart.z,travel,ease((p-2.2)/.4)*.35)};
      else if(p<3.9) { const q=ease((p-2.6)/1.3); pose.hook={x:lerp(pad.x,over.x,q),y:lerp(pad.y,over.y,q),z:lerp(lerp(onCart.z,travel,.35),travel,Math.min(1,q*2))}; }
      else if(p<4.4) { const q=ease((p-3.9)/.5); pose.hook={x:over.x,y:lerp(over.y,seat.y,q),z:lerp(travel,seat.z+seat.height+.95,q)}; }
      else pose.hook={x:seat.x,y:seat.y+.2*ease(clamp((p-4.4)/.6)),z:lerp(seat.z+seat.height+.95,travel,ease(clamp((p-4.6)/.8)))};
      if(p>=2.2 && p<4.4) pose.carry={x:pose.hook.x,y:pose.hook.y,z:pose.hook.z-.95-seat.height,k};
      if(p>=4.4) { pose.hot={k,heat:1-clamp((p-4.4)/1)}; pose.welding={x:seat.x,y:seat.y+.06,z:seat.z,length:seat.length,height:seat.height,t:p-4.4}; }
      return pose;
    }
    t-=r.plates*REPAIR.plate; pose.seated=r.plates;
    if(t<REPAIR.paint) {
      // A spray bar on the hook runs from bow to stern down the side.
      const k=t/REPAIR.paint, u=-7+k*14;
      pose.phase="paint"; pose.paint=k;
      pose.hook={x:berth.x+u,y:berth.y+halfBeamAt(u,1.4)+1.1,z:3.6+Math.sin(k*Math.PI*3)*.25};
      pose.spray={x:pose.hook.x,y:pose.hook.y-.7,z:1.3,u};
      return pose;
    }
    t-=REPAIR.paint; pose.paint=1;
    pose.hook={x:lerp(berth.x+7,parkedCrane.x,ease(clamp(t/1.6))),y:lerp(berth.y+4.3,parkedCrane.y,ease(clamp(t/1.6))),z:lerp(3.6,parkedCrane.z,ease(clamp(t/1.6)))};
    if(t<REPAIR.test) { pose.phase="test"; pose.horn=t/REPAIR.test; return pose; }
    t-=REPAIR.test; pose.hook=null;
    if(t<REPAIR.cast) { pose.phase="cast"; pose.lines=1-clamp(t/REPAIR.cast); pose.tugs=tugsAt(berth.x,berth.y,clamp(t/REPAIR.cast)); return pose; }
    t-=REPAIR.cast; pose.lines=0;
    const k=ease(clamp(t/REPAIR.back));
    pose.phase="back"; pose.ship=between(1-k);
    pose.tugs=tugsAt(pose.ship.x,pose.ship.y,1-Math.abs(k-.5)*2);
    return pose;
  }

  // ---- rules -----------------------------------------------------------------
  const SINKT=4, MAKE=1.8, ROLL=2.2, WELD=1.1, SET=.45, LAUNCH=7;
  function create() {
    const w={};
    function reset() {
      Object.assign(w,{
        placed:0, phase:"quiet", t:0, operating:false, design:0, outfit:0,
        crane:{x:booth.x+3,y:-112,z:8,vx:0,vy:0,swing:[0,0],spin:[0,0],target:null},
        sink:null, wreck:null, craneHp:100, debris:[], falling:[], load:null, auto:{dwell:0,down:false,hold:0}, lines:[false,false], note:"", noteAge:0,
        ship:{x:berth.x,y:berth.y,a:0}, fireworks:[], sparks:[], splashes:[], smoke:[], launched:false,
        repair:null, repaired:null, autopilot:false, autoCast:0
      });
    }
    // A repair for `plates` marks, bringing the hull from `from` to `to` percent.
    // With reduced motion it runs at double speed.
    function startRepair({plates,from,to,cost=0,calm=false}) {
      if(w.repair || !w.launched || w.operating) return false;
      plates=Math.max(1,Math.min(scarSpots.length,plates));
      w.repair={t:0,plates,from,to,cost,speed:calm?2:1,length:repairLength(plates),crane:!w.wreck,horned:false,flashes:[]};
      say(cost?`Repairs under way · €${cost}`:"The yard patches her up on the house.");
      return true;
    }
    function skipRepair() { if(w.repair) w.repair.t=w.repair.length; }
    function stepRepair(dt) {
      const r=w.repair;
      const before=repairPose(r);
      r.t=Math.min(r.length,r.t+dt*r.speed);
      const pose=repairPose(r);
      r.pose=pose;
      if(r.crane && !w.wreck && pose.hook) {
        // The crane follows the scripted hook; its swing settles on its own.
        Object.assign(w.crane,{x:pose.hook.x,y:pose.hook.y,z:pose.hook.z,vx:0,vy:0,target:null});
        for(let n=0;n<2;n++) { w.crane.swing[n]*=1-Math.min(1,dt*3); w.crane.spin[n]*=1-Math.min(1,dt*3); }
      }
      // A splash as she settles in the berth, sparks as each plate is struck on.
      if(before.phase==="tow" && pose.phase!=="tow") w.splashes.push({x:berth.x,y:berth.y,age:0});
      if(pose.seated>before.seated) {
        const s=plateSeat(pose.seated-1);
        for(let n=0;n<22;n++) w.sparks.push({x:s.x+(noise(n,pose.seated)-.5)*s.length,y:s.y+.05,z:s.z+noise(n,pose.seated,9)*s.height,age:-n*.02});
        say(`Plate ${pose.seated} of ${r.plates} welded on.`);
      }
      if(before.phase!=="paint" && pose.phase==="paint") say("Painters on. Mind the overspray.");
      if(pose.phase==="test" && !r.horned) {
        r.horned=true; say("She sounds her horn. Hull tight.");
        for(let n=0;n<3;n++) burst(berth.x-6+n*6,berth.y-1+n,10+n*1.2,(n*2+1)%5);
      }
      if(r.t>=r.length) { w.repaired={to:r.to,from:r.from,cost:r.cost}; w.repair=null; say("Repairs complete. Board her from the gangway."); }
    }
    // A replacement explorer builds itself: the crane picks each section off the
    // pad and sets it on its outline, and the lines are cast off at the end. Only
    // the input the driver would give is invented here; the rules are the same.
    function autoInput(dt) {
      const c=w.crane;
      if(w.load) { const s=seat(w.load.i); c.target={x:s.x,y:s.y}; }
      else if(w.phase==="ready" && w.waiting) c.target={x:w.waiting.x,y:w.waiting.y};
      else if(["making","rolling","welding","setting"].includes(w.phase)) c.target={x:pad.x,y:pad.y-2.2};
      if(w.phase==="complete") {
        w.autoCast+=dt;
        if(w.autoCast>1.2 && !w.lines[0]) release(0);
        if(w.autoCast>2.4 && !w.lines[1]) release(1);
      }
      return {x:0,y:0};
    }
    reset();
    const say=text=>{ w.note=text; w.noteAge=0; };
    // Whatever hangs on the hook drops when the hull or the crane goes: into
    // the water to sink, or onto the quay to break up.
    const wet=(x,y)=>typeof Split!=="undefined" && "~ ".includes(Split.tile(Math.floor(x),Math.floor(y)) || "~");
    function drop() {
      if(!w.load) return false;
      const h=hookAt();
      w.falling.push({i:w.load.i,x:h.x,y:h.y,z:h.z-SLING-sections[w.load.i].height,a:w.load.a,vz:0,spin:(Math.random()-.5)*.5,tilt:0,landed:null,age:0});
      w.load=null; w.waiting=null; w.settle=null; w.auto={dwell:0,down:false,hold:0};
      w.phase="making"; w.t=0;
      return true;
    }
    // TNT beside a half-built hull sends it to the bottom.
    function blast(x,y,r) {
      // Columns and the console take the blast too; two close charges bring the crane down.
      if(!w.wreck) {
        const reachOf=r+1.5;
        for(const [px,py] of [...[rails.west,rails.east].flatMap(px=>rails.posts.map(py=>[px,py])),[booth.x+1.2,booth.y]]) {
          const d=Math.hypot(px-x,py-y);
          if(d<reachOf) w.craneHp-=70*(1-d/reachOf);
        }
        if(w.craneHp<=0) smash();
      }
      // A section lying on the cart, on the pad or hanging from the hook is not safe either.
      {
        let at=null, len=0;
        if(w.phase==="carried" && w.load) { at=hookAt(); len=sections[w.load.i].length; }
        else if(w.phase==="ready" && w.waiting) { at=w.waiting; len=sections[w.placed].length; }
        else if(w.phase==="rolling") {
          const k=ease(clamp((w.t-.9)/(ROLL-.9)));
          at={x:door.x-1+(pad.x-door.x+1)*k,y:door.y,z:.5}; len=sections[w.placed].length;
        }
        if(at && Math.abs(x-at.x)<len/2+r && Math.abs(y-at.y)<sections[w.placed].beam/2+r) {
          w.debris.push({x:at.x,y:at.y,z:at.z??0,age:0,wide:len});
          w.load=null; w.waiting=null; w.settle=null; w.phase="making"; w.t=0; w.auto={dwell:0,down:false,hold:0};
          if(w.operating) w.crane.z=Math.max(w.crane.z,TRAVEL);
          say("The section was destroyed. The hall is making another.");
        }
      }
      if(!w.placed || w.launched || w.sink || ["launching","afloat"].includes(w.phase)) return false;
      for(let i=0;i<w.placed;i++) {
        const s=sections[i], p=seat(i);
        if(Math.abs(x-p.x)<s.length/2+r && Math.abs(y-p.y)<s.beam/2+r) {
          w.sink={age:0,x:berth.x,y:berth.y}; w.splashes.push({x:p.x,y:p.y,age:0});
          if(drop()) say("The hull is going down, and the crane has lost its load!");
          else
          say("The hull is going down!");
          return true;
        }
      }
      return false;
    }
    // The crane's columns or its console are gone: it cannot be driven again.
    function smash() {
      if(w.wreck) return;
      w.wreck={age:0,splashed:false}; w.operating=false; drop(); w.crane.target=null;
      if(w.phase==="carried") w.phase="ready";
      if(w.phase==="ready") w.waiting??={x:pad.x,y:pad.y,a:0};
      say("The crane has collapsed.");
    }
    // The hall starts work the first time anyone walks into the yard.
    function wake() { if(w.phase==="quiet") { w.phase="making"; w.t=0; } }
    function order(design,outfit=design) {
      if(w.phase!=="quiet" || !designs[design] || !designs[outfit]) return false;
      w.design=design; w.outfit=outfit; wake(); return true;
    }

    // Height of whatever lies under a footprint: finished sections, else the ground.
    function floorUnder(x,y,i,angle) {
      const s=sections[i], c=Math.abs(Math.cos(angle)), n=Math.abs(Math.sin(angle));
      const half=(c*s.length+n*s.beam)/2-.45, side=(n*s.length+c*s.beam)/2-.45;
      let floor=0;
      for(let k=0;k<w.placed;k++) {
        const o=sections[k], p=seat(k);
        if(Math.abs(x-p.x)<half+o.length/2-.45 && Math.abs(y-p.y)<side+o.beam/2-.45)
          floor=Math.max(floor,p.z+o.height);
      }
      // The target seat itself is never in the way.
      const goal=seat(i);
      if(Math.abs(x-goal.x)<.8 && Math.abs(y-goal.y)<.8) floor=Math.min(floor,goal.z);
      return floor;
    }
    const hookBottom=()=>w.crane.z;
    const loadBase=()=>w.crane.z-SLING-sections[w.load.i].height;
    const hookAt=()=>({x:w.crane.x+w.crane.swing[0],y:w.crane.y+w.crane.swing[1],z:w.crane.z});

    // How far the load is from where it belongs.
    function fit() {
      if(!w.load) return null;
      const goal=seat(w.load.i), h=hookAt();
      const turn=Math.atan2(Math.sin(w.load.a-goal.a),Math.cos(w.load.a-goal.a));
      const dx=goal.x-h.x, dy=goal.y-h.y, dz=loadBase()-goal.z;
      const sway=Math.hypot(...w.crane.swing);
      return {dx,dy,dz,turn,sway,near:overTarget(h,goal),over:Math.hypot(dx,dy)<.55,square:Math.abs(turn)<.09,
        low:dz<.2, ready:Math.hypot(dx,dy)<.55 && Math.abs(turn)<.09 && dz<.2};
    }
    // The section waiting on the pad, if the hook is touching its sling point.
    function canHook() {
      if(w.load || w.phase!=="ready") return false;
      const h=hookAt(), s=w.waiting;
      return Math.hypot(h.x-s.x,h.y-s.y)<1 && h.z<=sections[w.placed].height+SLING+.35;
    }
    function hook() {
      if(w.sink || w.wreck) return false;
      if(w.load) {
        const f=fit();
        if(f.ready) {
          const h=hookAt(), goal=seat(w.load.i);
          w.settle={from:{x:h.x,y:h.y,z:loadBase(),a:w.load.a},to:goal,i:w.load.i};
          w.load=null; w.phase="setting"; w.t=0; w.auto={dwell:0,down:false,hold:0};
          return true;
        }
        const h=hookAt();
        if(Math.hypot(h.x-pad.x,h.y-pad.y)<3.2 && loadBase()<.25) {
          w.waiting={x:h.x,y:h.y,a:w.load.a}; w.load=null; w.phase="ready";
          say("Set back down on the pad.");
          return true;
        }
        say(!f.over?"Not over the outline yet.":!f.square?"Turn it square with the outline (Q / E).":"Lower it further.");
        return false;
      }
      if(!canHook()) {
        say(w.phase!=="ready"?"Nothing on the pad yet.":"Bring the hook down onto the middle of the section.");
        return false;
      }
      w.load={i:w.placed,a:w.waiting.a};
      w.crane.z=sections[w.placed].height+SLING;
      w.phase="carried"; w.auto={dwell:0,down:false,hold:0};
      say("Lifted. Steer it over the glowing outline and hold still.");
      return true;
    }

    // `input`: {x,y} −1…1 along the rails. That is all the driver does: the hook
    // rises, turns, lowers, picks up and sets down by itself once it is lined up.
    const TRAVEL=9.6;
    // Is the hook over the waiting section (its middle half), or the load
    // mostly over its outline? Judged against the footprint, not one point.
    function overTarget(h,target,slack=0) {
      const i=w.load?w.load.i:w.placed, s=sections[i], turned=Math.abs(Math.sin(target.a ?? 0))>.7;
      // A load only has to be roughly there: the crane glides it the rest of the way.
      const L=turned?s.beam:s.length, Bm=turned?s.length:s.beam, k=w.load?[.6,.7]:[.3,.3], extra=w.load?1:0;
      return Math.abs(target.x-h.x)<L*k[0]+extra+slack && Math.abs(target.y-h.y)<Bm*k[1]+extra+slack;
    }
    function drive(dt,input) {
      const c=w.crane, auto=w.auto;
      let ix=input.x, iy=input.y;
      if(ix || iy) c.target=null;
      else if(c.target) {
        const dx=c.target.x-c.x, dy=c.target.y-c.y, d=Math.hypot(dx,dy);
        if(d<.08) c.target=null;
        else { const k=Math.min(1,d/1.6); ix=dx/d*k; iy=dy/d*k; }
      }
      // Heavy loads pick up speed slowly.
      const speed=(w.load?4.2:6)*(input.fine?.3:1), pull=Math.min(1,dt*(w.load?2.6:5));
      const ox=c.vx, oy=c.vy;
      c.vx+=(ix*speed-c.vx)*pull; c.vy+=(iy*speed-c.vy)*pull;
      const nx=clamp(c.x+c.vx*dt,reach.x0,reach.x1), ny=clamp(c.y+c.vy*dt,reach.y0,reach.y1);
      if(nx!==c.x+c.vx*dt) c.vx=0;
      if(ny!==c.y+c.vy*dt) c.vy=0;
      c.x=nx; c.y=ny;

      // Where is the thing the hook wants, and has the driver stopped over it?
      const h=hookAt(), stir=Math.hypot(c.vx,c.vy);
      let target=null, floor=0;
      if(w.load) {
        target=seat(w.load.i);
        floor=floorUnder(c.x,c.y,w.load.i,w.load.a)+SLING+sections[w.load.i].height;
        // The load turns itself square to the outline on the way.
        const turn=Math.atan2(Math.sin(target.a-w.load.a),Math.cos(target.a-w.load.a));
        w.load.a+=Math.sign(turn)*Math.min(Math.abs(turn),dt*1.5);
      } else if(w.phase==="ready") {
        target=w.waiting;
        floor=sections[w.placed].height+SLING;
      }
      const away=target?Math.hypot(target.x-h.x,target.y-h.y):Infinity;
      // Nothing is fetched or carried on its own: the driver steers the hook
      // over the section, or the load mostly over its outline, and holds still.
      const over=target && overTarget(h,target,auto.down?.6:0);
      if(over && stir<(auto.down?9:1.3)) auto.dwell+=dt; else auto.dwell=Math.max(0,auto.dwell-dt*2);
      if(auto.dwell>.45) auto.down=true;
      if(!over) { auto.down=false; auto.dwell=0; }
      // A load is carried only just above the height it will sit at, so that
      // where it looks to be on screen is where it is: hung high, a load over
      // the outline cannot be told from one a few tiles north of it.
      let goal=w.load?Math.max(floor,target.z+sections[w.load.i].height+SLING)+.45:TRAVEL;
      if(auto.down) {
        goal=w.load?target.z+sections[w.load.i].height+SLING:floor;
        // A gentle pull, so that the last few tenths settle into place.
        // The last stretch is a steady glide, quick when far and gentle when near.
        if(!ix && !iy && away>.01) {
          const move=Math.min(away,(.8+away*.7)*dt), k=move/away;
          c.x+=(target.x-h.x)*k; c.y+=(target.y-h.y)*k;
        }
        for(let n=0;n<2;n++) { c.swing[n]*=1-Math.min(1,dt*3); c.spin[n]*=1-Math.min(1,dt*3); }
      }
      goal=auto.down && w.load?goal:Math.max(goal,floor);
      const gap=goal-c.z, rate=Math.min(3.4,.5+Math.abs(gap)*2.2);
      c.z+=Math.sign(gap)*Math.min(Math.abs(gap),rate*dt);
      if(w.load && !auto.down && c.z<floor) c.z=floor;
      else if(!w.load && w.phase!=="ready") for(let k=0;k<w.placed;k++) {
        const o=sections[k], p=seat(k);
        if(Math.abs(c.x-p.x)<o.length/2 && Math.abs(c.y-p.y)<o.beam/2) c.z=Math.max(c.z,p.z+o.height+.5);
      }
      c.z=clamp(c.z,.5,rails.height-.9);
      // Down and in place: take hold, or let go.
      if(auto.down && !input.x && !input.y) {
        if(!w.load && canHook()) hook();
        else if(w.load && fit().ready) { auto.hold+=dt; if(auto.hold>.25) hook(); }
        else auto.hold=0;
      }
      // The load swings behind the trolley and settles.
      const length=Math.max(2,rails.height-c.z);
      for(let a=0;a<2;a++) {
        const push=a?c.vy-oy:c.vx-ox;
        c.spin[a]-=push*(w.load?.28:.16);
        c.spin[a]+=(-c.swing[a]*16/length-c.spin[a]*2.6)*dt;
        c.swing[a]=clamp(c.swing[a]+c.spin[a]*dt,-1.4,1.4);
      }
    }

    function release(i) {
      if(w.phase!=="complete" || w.lines[i]) return false;
      w.lines[i]=true;
      if(w.lines.every(Boolean)) {
        w.phase="launching"; w.t=0;
        say("She's away!");
      } else say("One line off. Now the other.");
      return true;
    }

    function burst(x,y,z,hue) {
      const sparks=[];
      for(let i=0;i<46;i++) {
        const a=i*2.399, e=Math.acos(1-2*(i+.5)/46), v=2.6+noise(i,hue,3)*1.5;
        sparks.push([Math.cos(a)*Math.sin(e)*v,Math.sin(a)*Math.sin(e)*v,Math.cos(e)*v]);
      }
      w.fireworks.push({x,y,z,hue,age:0,sparks});
    }

    function step(dt,input) {
      w.noteAge+=dt;
      if(w.phase!=="quiet") w.t+=dt;
      if(w.operating && !w.wreck) drive(dt,input);
      else if(w.autopilot && !w.wreck && !w.launched) drive(dt,autoInput(dt));
      if(w.repair) stepRepair(dt);
      if(w.wreck) {
        w.wreck.age+=dt;
        if(w.wreck.age>1.3 && !w.wreck.splashed) {
          w.wreck.splashed=true;
          for(const y of [-127,-123]) w.splashes.push({x:rails.east+5,y,age:0});
        }
      }
      for(const d of w.debris) d.age+=dt;
      // Falling sections: down under gravity, then a splash and under, or a crash on the quay.
      for(const f of w.falling) {
        f.age+=dt;
        if(!f.landed) {
          f.vz-=14*dt; f.z+=f.vz*dt; f.a+=f.spin*dt; f.tilt=Math.min(.5,f.tilt+dt*.35);
          if(f.z<=0) {
            f.z=0; f.landed=wet(f.x,f.y)?"water":"ground"; f.age=0;
            if(f.landed==="water") w.splashes.push({x:f.x,y:f.y,age:0},{x:f.x-2,y:f.y+.5,age:0},{x:f.x+2,y:f.y-.5,age:0});
            else w.debris.push({x:f.x,y:f.y,z:0,age:0,wide:sections[f.i].length});
          }
        }
      }
      w.falling=w.falling.filter(f=>!f.landed || (f.landed==="water" && f.age<3.2));
      w.debris=w.debris.filter(d=>d.age<4);
      if(w.sink) {
        w.sink.age+=dt;
        if(w.sink.age>=SINKT) {
          w.sink=null; w.placed=0; w.load=null; w.settle=null; w.lines=[false,false]; w.phase="making"; w.t=0;
          w.auto={dwell:0,down:false,hold:0}; w.crane.z=TRAVEL; w.waiting=null;
        }
      } else if(w.phase==="making" && w.t>=MAKE) { w.phase="rolling"; w.t=0; }
      else if(w.phase==="rolling" && w.t>=ROLL) {
        w.phase="ready"; w.t=0;
        // Sections arrive a little off square, for the crane driver to fix.
        w.waiting={x:pad.x,y:pad.y,a:w.placed===2?Math.PI/2:0};
        say("The "+sections[w.placed].short+" is on the pad.");
      } else if(w.phase==="setting" && w.t>=SET) {
        const i=w.settle.i;
        w.placed=i+1; w.phase="welding"; w.t=0;
        const p=seat(i);
        if(i===0) w.splashes.push({x:p.x,y:p.y,age:0});
        for(let n=0;n<18;n++) w.sparks.push({x:p.x+(noise(n,i)-.5)*sections[i].length,
          y:p.y+(noise(n,i,9)-.5)*sections[i].beam,z:p.z+.2,age:-n*.023});
        say(i===0?"Splash! The hull is afloat.":sections[i].short+" seated. The welders are on it.");
      } else if(w.phase==="welding" && w.t>=WELD) {
        if(w.placed===sections.length) {
          w.phase="complete"; w.t=0; w.operating=false;
          say("She is built! Cast off both mooring lines on the quay.");
        } else { w.phase="making"; w.t=0; }
      } else if(w.phase==="launching") {
        const k=ease(clamp((w.t-1.6)/(LAUNCH-2.4)));
        Object.assign(w.ship,between(1-k));
        // She leaves the ways and meets the water: a heave of spray and rings.
        if(w.t-dt<1.7 && w.t>=1.7) w.splashes.push({x:w.ship.x,y:w.ship.y,age:0,size:2.1},{x:w.ship.x-6,y:w.ship.y-1,age:-.25,size:1.5},{x:w.ship.x+6,y:w.ship.y-1,age:-.4,size:1.5});
        const before=Math.floor((w.t-dt)/.7), now=Math.floor(w.t/.7);
        if(now!==before && w.t<LAUNCH-1.5 && now>0)
          burst(w.ship.x-9+noise(now,5)*18,w.ship.y-3+noise(now,6)*6,9+noise(now,7)*4,now%5);
        if(w.t>=LAUNCH) { w.phase="afloat"; w.t=0; w.launched=true; w.autopilot=false; say("Board her from the gangway."); }
      }
      // Once she is built the crane rolls clear of the berth by itself.
      if(["complete","launching","afloat"].includes(w.phase) && !w.repair) {
        const c=w.crane, k=Math.min(1,dt*1.2);
        c.target=null;
        for(const axis of ["x","y","z"]) {
          const gap=parkedCrane[axis]-c[axis];
          c[axis]=Math.abs(gap)<.02?parkedCrane[axis]:c[axis]+gap*k;
        }
      }
      for(const spark of w.sparks) spark.age+=dt;
      w.sparks=w.sparks.filter(spark=>spark.age<.72);
      for(const f of w.fireworks) f.age+=dt;
      w.fireworks=w.fireworks.filter(f=>f.age<1.9);
      for(const s of w.splashes) s.age+=dt;
      w.splashes=w.splashes.filter(s=>s.age<2.2);
    }

    // The section being made, carried or waiting.
    Object.defineProperty(w,"section",{get:()=>sections[Math.min(w.placed,sections.length-1)]});
    return Object.assign(w,{reset,wake,order,step,hook,canHook,fit,release,hookAt,loadBase,say,seat,blast,smash,startRepair,skipRepair});
  }

  // ---- fixed scenery, baked with the city -----------------------------------
  function hall(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, east=x+w;
    const P=(a,b,z,l,s,h,k)=>box(mesh,a,b,z,l,s,h,k);
    const wall=mat([176,184,188],{texture:"stucco",coastal:true}), brick=mat([160,98,76],{texture:"brick",coastal:true});
    const roof=mat([74,96,122],{texture:"stucco",coastal:true}), frame=mat([66,74,84]);
    P(cx,cy,.04,w-.2,d-.2,5.6,wall);
    P(cx,cy,.04,w-.1,d-.1,1.1,brick);
    // Saw-tooth roof with a skylight in each tooth.
    for(let i=0;i<4;i++) {
      const u0=x+.1+i*(w-.2)/4, u1=u0+(w-.2)/4, n=y+.1, s=y+d-.1;
      surface(mesh,[[u0,n,5.64],[u1,n,7.3],[u1,s,7.3],[u0,s,5.64]],roof);
      surface(mesh,[[u1,s,5.64],[u1,n,5.64],[u1,n,7.3],[u1,s,7.3]],glass);
      surface(mesh,[[u0,s,5.64],[u1,s,5.64],[u1,s,7.3],[u1,s,7.3]],wall);
    }
    // Tall windows along the south and east walls.
    for(let u=x+.9;u<east-.8;u+=1.5) { P(u,y+d-.08,1.6,.9,.07,2.9,glass); P(u,y+d-.05,3,.95,.06,.1,frame); }
    for(let v=y+.9;v<y+d-.6;v+=1.5) if(Math.abs(v-door.y)>3.9) { P(east-.08,v,1.6,.07,.9,2.9,glass); P(east-.05,v,3,.06,.95,.1,frame); }
    // The great door in the east wall; the leaves themselves move (yard-view.js).
    P(east-.1,door.y,.05,.1,6.6,4.7,black);
    P(east-.02,door.y,4.75,.18,7,.35,yellow);
    for(const s of [-1,1]) {
      P(east-.02,door.y+s*3.45,.05,.18,.35,4.7,yellow);
      for(let z=.2;z<4.4;z+=.8) P(east+.09,door.y+s*3.45,z,.03,.36,.38,black);
    }
    // Chimneys, vents and the yard's name.
    for(const v of [y+2.2,y+4.2]) { lathe(mesh,x+1.6,v,5.6,[[0,.5],[3.6,.38]],10,brick); lathe(mesh,x+1.6,v,9.2,[[0,.46],[.25,.46]],10,black); }
    for(let i=0;i<3;i++) P(x+3.4+i*2,y+d-2,6.5,.8,.8,.7,steel);
    const letters=[["111","100","111","001","111"],["101","101","110","101","101"],["101","101","101","101","010"],
      ["111","100","110","100","111"],["110","101","110","101","101"]];
    P(cx,y+d-.04,4.75,5.6,.06,.85,navy);
    letters.forEach((shape,i)=>shape.forEach((row,j)=>[...row].forEach((bit,k)=>{
      if(bit==="1") P(cx+(i-2)*1.05+(k-1)*.24,y+d+.01,5.45-j*.14,.23,.05,.13,white);
    })));
  }
  // Rails, legs, the loading pad, the cart track, the driver's booth and quay gear.
  // The crane's two runway girders and their columns. Drawn on their own so that
  // they can come down (yard-view.js) when TNT reaches them.
  function railMesh(side) {
    const mesh=[], x=side<0?rails.west:rails.east, P=(a,b,z,l,s,h,k)=>box(mesh,a,b,z,l,s,h,k);
    P(x,(rails.north+rails.south)/2,rails.height-.55,.55,rails.south-rails.north+1,.55,yellow);
    P(x,(rails.north+rails.south)/2,rails.height,.18,rails.south-rails.north+1,.14,dark);
    for(const y of rails.posts) {
      for(const s of [-.28,.28]) P(x+s,y,.2,.18,.5,rails.height-.75,yellow);
      for(let z=1.4;z<rails.height-1.5;z+=1.9) P(x,y,z,.6,.12,.12,yellow);
      P(x,y,rails.height-.75,1,.8,.2,dark);
    }
    for(const y of [rails.north-.5,rails.south+.5]) P(x,y,rails.height+.14,.5,.25,.35,red);
    return mesh;
  }

  function yardFloor(mesh) {
    const P=(a,b,z,l,s,h,k)=>box(mesh,a,b,z,l,s,h,k);
    const concrete=mat([164,160,150],{texture:"pavers",coastal:true}), pile=mat([128,122,112],{texture:"ashlar",coastal:true});
    for(const x of [rails.west,rails.east]) for(const y of rails.posts) P(x,y,-.3,1.1,1.1,.5,pile);
    // Loading pad with hazard edges.
    for(let i=0;i<12;i++) for(const s of [-1,1]) {
      P(pad.x-4.4+i*.8,pad.y+s*3.6,.05,.4,.25,.02,i%2?yellow:black);
      if(i<9) P(pad.x+s*4.6,pad.y-3.2+i*.8,.05,.25,.4,.02,i%2?yellow:black);
    }
    for(const s of [-1,1]) {
      P((door.x+pad.x)/2,pad.y+s*1.5,.05,pad.x-door.x+1,.16,.04,steel);
      for(let x=door.x;x<pad.x+.6;x+=.7) P(x,pad.y+s*1.5,.03,.22,.6,.03,teak);
    }
    // Driver's booth: a post, a console with levers and a roof. It stands east
    // of the driver so that it never hides them.
    const bx=booth.x+1.2, by=booth.y;
    P(bx,by,.05,.75,1.1,.85,navy); P(bx-.1,by,.9,.65,1,.1,steel);
    for(const [v,k] of [[-.3,red],[0,black],[.3,black]]) { P(bx-.15,by+v,1,.07,.07,.42,dark); P(bx-.15,by+v,1.4,.15,.15,.13,k); }
    P(bx+.55,by,.05,.12,.12,2.7,yellow); P(bx+.1,by,2.7,1.5,1.6,.12,yellow); P(bx+.55,by,2.82,.2,.2,.2,orange);
    // Quay edge: bollards for the two lines, fenders and the gangway foot.
    for(const l of lines) { lathe(mesh,l.x,l.y-.15,.05,[[0,.34],[.18,.22],[.62,.2],[.74,.32],[.82,.1]],10,black); }
    for(let x=38;x<=51;x+=2.6) lathe(mesh,x,-118.05,-.2,[[0,.34],[.55,.34]],8,black);
    P(gangway.x,gangway.y-.2,.05,1.6,.5,.2,teak);
    for(const s of [-.75,.75]) { P(gangway.x+s,gangway.y-.1,.05,.1,.1,1,white); }
  }

  return {create,designs,appearance,sections,posed,ship,subModel,radarHead,seat,cradle,hall,yardFloor,railMesh,berth,pad,door,booth,lines,gangway,mooringEnds,gangwayRoute,anchorage,rails,reach,parkedCrane,
    SLING,SINKT,MAKE,ROLL,WELD,SET,LAUNCH,mat,clamp,ease,deckCrane,craneJoints,craneMount,craneStowed,
    scarSpots,scarLevels,scars,halfBeamAt,plateSeat,plateColor,plateMesh,patches,REPAIR,repairLength,repairPose};
})();
