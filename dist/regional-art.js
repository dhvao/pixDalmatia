"use strict";

const RegionalArt=(()=>{
  const {box,lathe,surface}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const white=mat([237,234,217]), limestone=mat([205,188,155],"ashlar");
  const pale=mat([230,217,186],"ashlar"), stucco=mat([219,207,179],"stucco");
  const terracotta=mat([186,104,74],"pantile"), roofRed=mat([207,113,81],"pantile");
  const navy=mat([46,75,98]), glass=mat([84,150,163]), glint=mat([154,200,199]);
  const asphalt=mat([79,85,94],"earth"), zinc=mat([134,153,156]), apron=mat([173,180,178],"pavers");
  const iron=mat([68,80,81]), wood=mat([132,96,62]), shutter=mat([75,111,92]);
  const gold=mat([249,193,69]), coral=mat([190,78,64]), azure=mat([71,143,163]), emerald=mat([80,140,108]);
  const safety=mat([238,122,40]), concrete=mat([178,176,170],"ashlar"), sandHeap=mat([214,184,126],"earth");
  const paintDigits={0:["111","101","101","101","111"],5:["111","100","111","001","111"],
    2:["111","001","111","100","111"],3:["111","001","111","001","111"],
    S:["111","100","111","001","111"],P:["110","101","110","100","100"],U:["101","101","101","101","111"]};
  const signLetters={
    S:["111","100","111","001","111"],
    A:["010","101","111","101","101"], E:["111","100","110","100","111"],
    F:["111","100","110","100","100"], I:["111","010","010","010","111"],
    M:["101","111","111","101","101"], N:["101","111","111","111","101"],
    O:["111","101","101","101","111"], R:["110","101","110","101","101"]
  };

  const portSites=[
    {name:"Gat sv. Duje",title:"Gat sv. Duje · Ferry pier",approach:[110,71],bounds:[104,66,118,73],mapOverview:true},
    {name:"Lukobran lighthouse",approach:[120,78],bounds:[119,75,122,82]},
    {name:"Vanjski gat",title:"Vanjski gat · Cruise terminal",approach:[128,80],bounds:[122,75,140,82],mapOverview:true}
  ];
  const portLiners=[
    {name:"Dalmatian Horizon",x:94,y:74,w:24,d:6},
    {name:"Adriatic Star",x:88,y:83,w:7,d:20,heading:-Math.PI/2}
  ];
  function cityPort({fill,place,tile}) {
    fill(104,69,14,4,"k");
    fill(105,69,11,1,"p");
    place("portCanopy",105,67,8,2,null);
    for(const x of [105,112]) fill(x,67,1,1,"m");
    place("portRamp",107,71,5,2,null);
    place("portLane",105,69,11,1,null,1);
    place("portQuayEdge",104,72,14,1,null);
    place("portCatamaran",90,69,9,3,null);

    // The terminal replaces the west arm of the Outer Mole beside Adriatic Star.
    fill(119,75,21,7,"k");
    fill(122,79,17,2,"p");
    place("portTerminal",122,75,11,4,"h");
    place("portCanopy",133,76,7,2,null,1);
    for(const x of [133,139]) fill(x,76,1,1,"m");
    place("portLane",122,79,17,2,null);
    place("portQuayEdge",119,81,21,1,null);
    place("portBeacon",119,79,2,2,"c");
    place("bench",135,78,2,1,"m");

    for(const [variant,{x,y,w,d}] of portLiners.entries()) place("portLiner",x,y,w,d,null,variant);
    for(const [x,y] of [[105,72],[114,72],[125,81],[131,81],[138,81]]) {
      if("kj".includes(tile(x,y))) place("bollard",x,y,1,1,"m");
    }
    for(const [x,y] of [[106,66],[115,68],[121,77],[133,78],[138,78]]) {
      if("kj".includes(tile(x,y))) place("lanternPost",x,y,1,1,"m");
    }
    place("waypost",116,70,1,1,"m",1);
  }

  function touchups({place,tile}) {
    const props=[
      ["marketKiosk",7,-6,2,2,"h",1],["marketKiosk",72,-75,2,2,"h",0],
      ["coachShelter",119,-95,5,2,null,0],["wharfStore",88,65,4,2,"h",0],
      ["wharfStore",123,62,4,2,"h",0],["netBasket",116,64,2,1,"m",0],
      ["stonePlanter",48,52,1,1,"m",0],["netBasket",-8,50,2,1,"m",0],
      ["cafe",183,61,3,2,"m",2],["marketKiosk",256,66,2,2,"h",1],
      ["gardenBeds",33,93,3,2,"m",0],["netBasket",39,90,2,1,"m",0],
      ["bench",109,111,2,1,"m",0],["netBasket",106,111,2,1,"m",0],
      ["wharfStore",-19,119,4,3,"h",0]
    ];
    for(const prop of props) {
      const [,x,y,w,d]=prop;
      let free=true;
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++)
        if(!"pqsvgkbj".includes(tile(i,j))) free=false;
      if(free) place(...prop);
    }
  }

  function both(mesh,pts,material) {
    surface(mesh,pts,material);
    surface(mesh,[...pts].reverse(),material);
  }
  function beam(mesh,a,b,r,material) {
    const dx=b[0]-a[0],dy=b[1]-a[1],size=Math.hypot(dx,dy);
    const side=size>.001?[-dy*r/size,dx*r/size,0]:[r,0,0];
    const face=offset=>[a.map((v,i)=>v-offset[i]),b.map((v,i)=>v-offset[i]),
      b.map((v,i)=>v+offset[i]),a.map((v,i)=>v+offset[i])];
    both(mesh,face(side),material);
    both(mesh,face(size>.001?[0,0,r]:[0,r,0]),material);
  }
  function draw(mesh,{type,x,y,w,d,variant:v}) {
    if(type==="portLiner") { portLiner(mesh,x+w/2,y+d/2,w,d,v); return true; }
    const cx=x+w/2,cy=y+d/2;
    const block=(u,n,z,l,s,h,m)=>box(mesh,cx+u,cy+n,z,l,s,h,m);
    const oval=(u,n,z,rings,m,sides=12,stretch=1)=>lathe(mesh,cx+u,cy+n,z,rings,sides,m,0,stretch);
    const at=(u,n,z)=>[cx+u,cy+n,z];
    // Squeeze what a case drew since `start` north to south about the footprint's
    // centre, so art designed for a deeper lot fits a shallower one. Faces keep
    // their facing, so culling is unchanged.
    const squash=(start,designD)=>{
      if(d>=designD) return;
      const k=d/designD;
      for(let i=start;i<mesh.length;i++) mesh[i].vertices=mesh[i].vertices.map(([px,py,pz])=>[px,cy+(py-cy)*k,pz]);
    };
    const sign=(word,step,paint)=>{
      for(const [i,letter] of [...word].entries()) signLetters[letter].forEach((row,j)=>{
        for(const [k,pixel] of [...row].entries())
          if(pixel==="1") paint((4*i+k-2*(word.length-1)-1)*step,(4-j)*step);
      });
    };
    const ridge=(u,n,z,l,s,h,m=terracotta)=>{
      const a=at(u-l/2,n-s/2,z), b=at(u+l/2,n-s/2,z), c=at(u+l/2,n+s/2,z), e=at(u-l/2,n+s/2,z);
      const left=at(u-l/2,n,z+h),right=at(u+l/2,n,z+h);
      surface(mesh,[a,b,right,left],m); surface(mesh,[c,e,left,right],m);
      both(mesh,[a,e,left,left],pale); both(mesh,[b,c,right,right],pale);
    };
    // The terminal half built: one wing glazed behind scaffolding and netting,
    // the other still a bare frame, a tower crane over it and a hoarding by the
    // doors.
    const terminalWorks=()=>{
      const front=d/2, back=-d/2+.14, split=w*.12, left=-w/2+.2, right=w/2-.2;
      const done=split-left, mid=(left+split)/2;
      block(0,-.10,.05,w-.32,d-.22,.31,concrete);
      // The finished wing, under a roof with no canopy yet.
      block(mid,-.5,.35,done,d-1.3,3.10,glass);
      for(const z of [.47,1.91,3.31]) block(mid,front-1.12,z,done,.09,.075,zinc);
      for(let u=left+.4;u<split;u+=.9) block(u,front-1.11,.39,.06,.09,2.93,zinc);
      block(mid,-.6,3.45,done+.5,d-.8,.22,white);
      // The bare frame: columns, two floors of beams, slabs only partly laid.
      for(let u=split+1.4;u<=right;u+=2.3) for(const n of [back+.2,-.6,front-1.2]) {
        block(u,n,.36,.22,.22,3.5,iron);
        block(u,n,3.86,.06,.06,.42,coral);
      }
      for(const z of [1.95,3.5]) for(const n of [back+.2,-.6,front-1.2]) block((split+right)/2,n,z,right-split,.14,.18,coral);
      block(split+2.4,-.9,2.12,4.6,d-1.9,.14,concrete);
      // Scaffolding and netting along the front.
      for(let u=left;u<=right;u+=1.55) for(const n of [front-.75,front-.15]) block(u,n,.05,.09,.09,4.05,zinc);
      for(const z of [1.32,2.72]) {
        block(0,front-.45,z,w-.4,.66,.09,wood);
        block(0,front-.13,z+.55,w-.4,.05,.06,gold);
      }
      for(let u=left,i=0;u<right-1.5;u+=1.55,i++) if(i%3===0) beam(mesh,at(u,front-.14,.1),at(u+1.55,front-.14,2.72),.04,zinc);
      for(const [a,b,z0,z1] of [[left,left+3.1,1.41,2.72],[left+6.2,left+9.3,2.81,4.1],[right-6.2,right-3.1,.3,1.32],[right-3.1,right,2.81,4.1]])
        for(let u=a;u<b-.1;u+=.31) block(u+.15,front-.08,z0,.24,.04,z1-z0,safety);
      // The airport's name, still up.
      block(-7.4,front-.98,3.68,3.6,.12,1.06,navy);
      for(const [i,ch] of [..."SPU"].entries()) paintDigits[ch].forEach((row,j)=>[...row].forEach((pixel,k)=>{
        if(pixel==="1") block(-8.66+i*.98+k*.18,front-.88,4.46-j*.16,.19,.05,.17,white);
      }));
      // The hoarding beside the doors.
      const board=-3.6;
      for(const u of [-2.1,2.1]) block(board+u,front+.02,.05,.14,.14,3.3,iron);
      block(board,front+.06,1.3,5.0,.09,2.0,gold);
      for(const z of [1.3,3.22]) for(let i=0;i<12;i++) block(board-2.3+i*.42,front+.12,z,.22,.03,.14,iron);
      sign("SOON",.28,(u,z)=>block(board+u,front+.13,1.62+z,.29,.05,.29,navy));
      // The tower crane, its jib over the works.
      const mast=w*.4;
      block(mast,-1,.05,1.3,1.3,.35,concrete);
      for(const u of [-.3,.3]) for(const n of [-.3,.3]) block(mast+u,-1+n,.4,.1,.1,8.2,gold);
      for(let z=.5;z<8.3;z+=.8) {
        beam(mesh,at(mast-.3,-.7,z),at(mast+.3,-.7,z+.8),.05,gold);
        block(mast,-.7,z,.6,.06,.06,gold);
      }
      block(mast,-1,8.6,.9,.9,.7,glass);
      block(mast,-1,9.3,1.0,1.0,.1,gold);
      for(const z of [9.4,9.85]) block(mast-4.4,-1,z,11.6,.16,.1,gold);
      for(let u=mast-10;u<mast+1;u+=.9) beam(mesh,at(u,-1,9.45),at(u+.45,-1,9.9),.045,gold);
      block(mast+2.1,-1,9.3,1.4,.9,.75,iron);
      block(mast,-1,9.4,.16,.16,1.5,gold);
      beam(mesh,at(mast,-1,10.9),at(mast-6.5,-1,9.95),.035,iron);
      beam(mesh,at(mast,-1,10.9),at(mast+2.4,-1,10.05),.035,iron);
      block(mast-7.6,-1,5.6,.05,.05,3.8,iron);
      block(mast-7.6,-1,5.0,2.2,.3,.2,coral);
    };
    const portal=(u,n,z,r,m=wood)=>{
      block(u,n,z,2*r,.09,r,m);
      for(let i=0;i<14;i++) {
        const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
        const p=(rr,t)=>at(u+rr*Math.cos(t),n,z+r+rr*Math.sin(t));
        both(mesh,[at(u,n,z+r),p(r,a),p(r,b),at(u,n,z+r)],m);
        both(mesh,[p(r,a),p(r+.15,a),p(r+.15,b),p(r,b)],pale);
      }
    };
    switch(type) {
      case "zvoncacIsland": {
        oval(0,0,.04,[[0,2.01],[.16,1.94]],pale,32);
        oval(0,0,.18,[[0,1.76],[.14,1.67]],emerald,26);
        for(let i=0;i<7;i++) {
          const a=i*Math.PI*2/7;
          oval(Math.cos(a)*1.32,Math.sin(a)*1.32,.31,[[0,.23],[.22,.25],[.36,.10]],shutter,8);
          oval(Math.cos(a)*1.01,Math.sin(a)*1.01,.31,[[0,.077],[.10,.084]],i%2?coral:gold,6);
        }
        oval(0,0,.31,[[0,.70],[.12,.62],[.35,.45]],limestone,12);
        for(const u of [-.21,.09,.29]) {
          block(u,0,.59,.075,.075,.49,wood);
          oval(u,0,1.03,[[0,.21],[.27,.44],[.53,.22],[.60,.04]],emerald,9);
        }
        return true;
      }
      case "banovina": {
        const stone=mat([199,185,155],"ashlar"), front=d/2-.24, side=w/2-.21;
        block(0,0,.045,w-.42,d-.45,4.27,stone);
        block(0,0,4.31,w-.27,d-.30,.16,pale);
        block(-.68,-.76,4.47,w-2.48,1.24,.56,stone);
        block(0,front-.15,.105,w-.61,.68,1.02,glass);
        for(let i=0;i<8;i++) {
          const u=(i-3.5)*.86;
          block(u,front+.10,.08,.21,.23,1.08,pale);
          for(const z of [1.36,2.27,3.18]) {
            block(u,front+.02,z,.44,.061,.56,navy);
            block(u-.17,front+.062,z+.045,.11,.036,.45,shutter);
            block(u,front+.061,z-.035,.55,.11,.072,white);
          }
        }
        for(const n of [-1.65,-.55,.55,1.65]) for(const z of [1.36,2.27,3.18])
          block(side+.032,n,z,.066,.45,.55,navy);
        for(const u of [-.57,0,.57]) {
          block(u,front+.12,1.03,.045,.048,1.44,iron);
          const flag=u<0?coral:u>0?azure:navy;
          block(u+.18,front+.13,2.12,.36,.045,.26,flag);
          if(u<0) block(u+.18,front+.157,2.20,.36,.024,.075,white);
        }
        return true;
      }
      case "pomorskaPrivreda": {
        const front=d/2-.30, bay=(w-.28)/6;
        block(0,-.20,.05,w-.32,d-.76,2.96,stucco);
        block(0,front-.12,.12,w-.54,.08,.76,glass);
        for(let i=0;i<6;i++) {
          const u=(i-2.5)*bay;
          block(u,front+.12,.06,.12,.16,.95,pale);
          for(const z of [1.12,2.01]) {
            block(u,front-.04,z,bay-.08,.22,.57,navy);
            block(u,front+.085,z+.08,bay-.17,.035,.37,glass);
            block(u,front+.095,z+.43,bay-.08,.44,.09,i%3?white:shutter);
          }
        }
        for(const z of [1,1.86,2.75]) block(0,front,z,w-.19,.49,.13,white);
        block(0,-.18,2.97,w-.16,d-.22,.16,limestone);
        block(-1.39,-.99,3.13,.89,.82,.38,zinc);
        return true;
      }
      case "branimirFrontage": {
        // Radić's horizontal apartment bands beside the narrower Čorak frontage.
        const front=d/2-.19;
        block(-.55,0,.05,2.75,d-.36,4.08,stucco);
        for(const z of [.86,1.65,2.44,3.23]) {
          block(-.55,front,z,2.70,.25,.12,white);
          for(const u of [-1.45,-.85,-.25,.35]) {
            block(u,front-.003,z+.14,.52,.08,.49,navy);
            block(u,front+.14,z+.30,.54,.043,.18,glint);
          }
        }
        block(-.55,0,4.08,2.83,d-.20,.15,pale);
        block(1.43,0,.05,1.00,d-.28,3.44,limestone);
        for(const z of [.39,1.40,2.41]) block(1.43,front,z,.57,.12,.62,shutter);
        ridge(1.43,0,3.47,1.07,d-.16,.66,roofRed);
        return true;
      }
      case "ambasador": {
        // As rebuilt: white stone, tall narrow windows between deep piers, a
        // high block behind stepping down to a pool deck over the sea.
        const stone=mat([239,236,224],"ashlar"), dark=mat([66,94,110]), pool=mat([72,178,196]);
        const deck=mat([190,158,118]), shade=mat([233,220,190]);
        const wing=(u,n,l,s,floors)=>{
          const step=.72, h=floors*step;
          block(u,n,.05,l-.16,s-.16,h,dark);
          const bays=(length,put)=>{ const count=Math.round(length/.42); for(let i=0;i<=count;i++) put(-length/2+i*length/count); };
          bays(l-.14,a=>block(u+a,n+s/2-.07,.05,.14,.14,h,stone));
          bays(s-.14,b=>block(u+l/2-.07,n+b,.05,.14,.14,h,stone));
          for(let f=2;f<floors;f+=2) block(u,n,.05+f*step-.06,l,s,.12,stone);
          block(u,n,.05+h,l,s,.2,stone);
        };
        wing(-.95,-.85,2.9,2.9,8);
        block(-1.2,-1.15,6.01,2,1.9,.5,dark); block(-1.2,-1.15,6.51,2.2,2.1,.12,stone);
        block(-1.5,-1.4,6.63,.8,.7,.3,zinc);
        wing(-1.05,1.15,2.7,1.1,4);
        wing(1.4,-.6,1.8,3.4,2);
        // Pool, glass rail, loungers and cream umbrellas on the low roof.
        block(1.4,-.6,1.69,1.66,3.26,.03,deck);
        block(1.65,-.95,1.72,.82,1.9,.05,pool);
        block(2.24,-.6,1.72,.05,3.3,.26,glint); block(1.4,1.04,1.72,1.7,.05,.26,glint);
        for(const n of [.45,.85]) block(1.15,n,1.72,.5,.2,.12,white);
        for(const n of [-1.9,.65]) { block(.85,n,1.72,.06,.06,.62,iron); block(.85,n,2.34,.62,.62,.09,shade); }
        // The pergolas of the terrace restaurant, along the water.
        block(.3,1.9,.05,4,1,.05,deck);
        for(const u of [-1.6,-.6,.4,1.4,2.2]) for(const n of [1.55,2.3]) block(u,n,.05,.06,.06,.72,wood);
        for(let i=0;i<12;i++) block(-1.6+i*.345,1.92,.77,.16,.9,.05,shade);
        for(const u of [-1.1,-.1,.9,1.8]) block(u,1.95,.1,.34,.34,.3,wood);
        return true;
      }
      case "mejeVilla": {
        const wall=[pale,mat([225,192,155],"stucco"),white][v];
        const front=d/2-.47, height=v===1?2.96:2.68;
        block(0,-.20,.05,w-.52,d-.68,.29,limestone);
        block(0,-.21,.33,w-.84,d-.83,height-.33,wall);
        block(0,front+.15,.07,2.54,.58,.23,pale);
        block(0,front+.32,.045,2.35,.31,.10,pale);
        for(const u of [-1.53,0,1.53]) {
          if(v===0) portal(u,front+.07,.47,.34,wood);
          else block(u,front+.07,.41,.65,.087,.84,glass);
          block(u,front+.04,1.59,.59,.11,.67,shutter);
          block(u,front+.115,1.60,.30,.037,.61,navy);
          block(u,front+.11,1.53,.71,.22,.073,white);
        }
        for(const n of [-.90,.34])
          block(w/2-.38,n,1.59,.08,.61,.62,shutter);
        block(0,front+.12,1.38,2.68,.53,.10,white);
        for(let i=0;i<11;i++)
          block((i-5)*.25,front+.35,1.48,.045,.047,.27,v===2?zinc:iron);
        block(0,front+.35,1.75,2.54,.051,.054,iron);
        for(const u of [-1.68,1.68]) {
          block(u,front+.19,.19,.42,.42,.25,limestone);
          oval(u,front+.19,.42,[[0,.19],[.18,.25],[.33,.12]],shutter,9);
        }
        if(v===2) {
          block(0,-.18,height,w-.47,d-.50,.19,white);
          block(.64,-.67,height+.19,1.75,.96,.55,wall);
          block(-1.23,.16,height+.20,1.24,.79,.09,glass);
        } else {
          ridge(0,-.21,height,w-.66,d-.67,.91,v===1?roofRed:terracotta);
          block(-1.06,-.54,height+.35,.34,.37,.71,wall);
        }
        return true;
      }
      case "fermai": {
        const start=mesh.length;
        const stone=mat([188,191,182],"ashlar"), trim=mat([226,219,199]);
        const glazing=mat([54,70,77]), front=d/2-.18, east=w/2-.21, eaves=5.55, peak=7.02;
        block(0,0,.05,w-.48,d-.40,eaves-.05,stone);
        block(0,0,.05,w-.31,d-.28,.36,trim);
        for(const z of [1.35,5.31]) block(0,0,z,w-.27,d-.22,.15,trim);
        for(const u of [-3.66,-2.39,-1.16,0,1.16,2.39,3.66]) {
          for(const z of [1.76,3.00,4.24]) {
            block(u,front,z,.76,.11,.81,trim);
            block(u,front+.066,z+.07,.54,.037,.66,glazing);
            block(u,front+.09,z+.07,.044,.03,.66,trim);
            block(u,front+.07,z-.04,.86,.23,.094,trim);
            block(u,front+.10,z+.79,.79,.15,.085,trim);
          }
          if(Math.abs(u)>1)
            block(u,front,.42,.57,.10,.66,glazing);
        }
        for(const n of [-1.63,-.56,.56,1.63]) {
          for(const z of [1.76,3.00,4.24]) {
            block(east,n,z,.104,.68,.83,trim);
            block(east+.063,n,z+.08,.043,.48,.65,glazing);
            block(east+.09,n,z+.08,.04,.044,.65,trim);
          }
        }
        block(east,0,.24,.08,1.03,1.14,trim);
        block(east+.06,0,.28,.045,.74,.87,navy);
        block(east+.07,0,1.40,.068,1.63,.39,navy);
        sign("FERMAI",.064,(u,z)=>block(east+.11,-u,1.44+z,.022,.059,.059,white));
        block(0,front,.27,1.66,.13,1.11,trim);
        block(0,front+.09,.30,1.22,.05,.87,navy);
        for(const z of [1.62,2.86,4.10]) {
          block(0,front+.18,z,2.65,.46,.105,trim);
          for(const u of [-1.18,-.84,-.50,-.17,.17,.50,.84,1.18])
            block(u,front+.40,z+.10,.038,.041,.23,iron);
          block(0,front+.40,z+.32,2.43,.045,.055,iron);
        }
        const left=at(-2.46,0,peak), right=at(2.46,0,peak);
        const a=at(-4.43,-2.44,eaves), b=at(4.43,-2.44,eaves);
        const c=at(4.43,2.44,eaves), e=at(-4.43,2.44,eaves);
        surface(mesh,[a,b,right,left],terracotta);
        surface(mesh,[c,e,left,right],roofRed);
        surface(mesh,[b,c,right,right],terracotta);
        surface(mesh,[e,a,left,left],terracotta);
        for(const u of [-2.85,2.85]) {
          block(u,1.16,6.06,.86,.58,.48,stone);
          block(u,1.46,6.11,.44,.043,.28,glazing);
          ridge(u,1.17,6.53,.94,.69,.30);
        }
        block(-1.46,-.38,6.52,.35,.38,.75,trim);
        squash(start,5);
        return true;
      }
      case "lavcevic": {
        const start=mesh.length;
        const concrete=mat([174,179,176],"fine"), roof=mat([194,194,180],"pavers");
        const windows=[mat([45,63,78]),mat([61,83,96]),mat([74,96,106])];
        // A semicircular corner closes the straight wings along the streets.
        const curve=Array.from({length:11},(_,i)=>{
          const angle=i*Math.PI/10;
          return [Math.cos(angle)*3.77,.30+Math.sin(angle)*2.44];
        });
        const outline=[[-3.77,-2.78],[3.77,-2.78],...curve];
        function band(z,height,finish) {
          for(let i=0;i<outline.length;i++) {
            const [u,n]=outline[i], [nextU,nextN]=outline[(i+1)%outline.length];
            const panes=i<2 || i===outline.length-1?6:1;
            for(let j=0; j<panes; j++) {
              const p=j/panes, q=(j+1)/panes;
              const a=at(u+(nextU-u)*p,n+(nextN-n)*p,z);
              const b=at(u+(nextU-u)*q,n+(nextN-n)*q,z);
              const material=finish || windows[(i+j+Math.round(z*2))%windows.length];
              surface(mesh,[a,b,[b[0],b[1],z+height],[a[0],a[1],z+height]],material);
              if(!finish) block(a[0]-cx,a[1]-cy,z,.055,.055,height,iron);
            }
          }
        }
        band(.05,.22,concrete);
        for(let level=0;level<4;level++) {
          const z=.27+level*.97;
          band(z,.67,null);
          band(z+.67,.30,concrete);
        }
        for(let i=0;i<outline.length;i++)
          surface(mesh,[at(0,0,4.15),at(...outline[i],4.15),at(...outline[(i+1)%outline.length],4.15),at(0,0,4.15)],roof);
        block(-1.59,-1.62,4.15,1.36,.98,.33,concrete);
        block(.22,.24,4.15,1.65,2.27,.16,iron);
        ridge(.22,.24,4.31,1.54,2.17,.37,windows[2]);
        for(const n of [-.50,0,.50,1.0])
          block(.22,n,4.50,1.25,.052,.06,zinc);
        for(const u of [-.69,.69]) block(u,2.53,.13,.10,.11,1.19,iron);
        block(0,2.57,1.32,2.22,.78,.14,stucco);
        block(0,2.87,1.35,1.54,.14,.47,navy);
        sign("NOIR",.079,(u,z)=>block(u,2.95,1.39+z,.073,.027,.073,white));
        squash(start,6);
        return true;
      }
      case "cubeBlock": {
        // Flat-roofed boxes of three heights pushed together, on a glazed ground floor.
        const white=mat([222,218,206],"stucco"), ochre=mat([204,166,112],"stucco"), slate=mat([142,158,168],"stucco");
        const lip=mat([236,232,222]), windows=mat([52,70,86]), green=mat([88,134,72]);
        function volume(u,n,width,depth,height,finish) {
          block(u,n,.05,width,depth,height,finish);
          block(u,n,height+.05,width+.1,depth+.1,.14,lip);
          for(let z=1.35;z+.55<height;z+=.95) {
            for(let k=0;k<Math.floor(width/.8);k++)
              block(u-width/2+.5+k*.8,n+depth/2+.02,z,.46,.06,.55,windows);
            for(let k=0;k<Math.floor(depth/.8);k++)
              block(u+width/2+.02,n-depth/2+.5+k*.8,z,.06,.46,.55,windows);
          }
          block(u,n+depth/2+.03,.2,width-.3,.07,.8,windows);
          block(u+width/2+.03,n,.2,.07,depth-.3,.8,windows);
        }
        volume(0,-1.65,4.4,3.0,5.2,white);
        volume(-1.0,1.45,2.4,3.2,3.8,ochre);
        volume(1.2,1.15,2.0,2.6,2.6,slate);
        // Roof plant on the tall box and a planted terrace on the low one.
        block(-.7,-1.9,5.39,1.4,1.1,.5,slate);
        block(1.1,-1.1,5.39,.8,.8,.3,windows);
        for(const [u,n] of [[.65,.45],[1.75,.5],[1.2,1.9]]) block(u,n,2.79,.45,.45,.4,green);
        return true;
      }
      case "lavcevicAnnex": {
        const plaster=mat([200,196,181],"stucco"), brick=mat([148,106,94],"brick");
        const windows=mat([61,78,86]), side=w/2-.16, front=d/2-.16;
        block(0,0,.05,w-.34,d-.34,5.24,plaster);
        for(let level=0;level<5;level++) {
          const z=.32+level*.97;
          block(0,front,z,w-.34,.11,.22,brick);
          block(side,0,z,.11,d-.34,.22,brick);
          for(const u of [-3,-1.8,-.6,.6,1.8,3]) {
            block(u,front+.027,z+.25,.84,.06,.49,windows);
            block(u,front+.065,z+.25,.041,.025,.49,plaster);
          }
          const bay=(d-.34)/4.66;
          for(const n of [-1.65,-.55,.55,1.65])
            block(side+.036,n*bay,z+.25,.051,.78*bay,.49,windows);
        }
        block(0,0,5.26,w-.15,d-.16,.16,zinc);
        block(-1.72,-.69,5.42,1.68,1.27,.41,plaster);
        block(1.66,-.54,5.42,1.04,.71,.26,iron);
        return true;
      }
      case "smallMallFrame": {
        const concrete=mat([176,171,153],"pavers"), slab=mat([204,195,174],"ashlar");
        block(0,0,.05,w-.20,d-.16,.19,concrete);
        block(-2.14,-.72,.24,1.16,1.12,4.48,concrete);
        for(let level=0;level<3;level++) {
          const z=.24+level*1.34, full=level<2, span=full?9.64:6.50;
          const middle=full?0:-1.56;
          const deck=[middle-span/2,middle+span/2];
          for(const u of [deck[0]+.29,middle-1.55,middle+1.55,deck[1]-.29])
            for(const n of [-1.55,0,1.55]) block(u,n,z,.32,.33,1.19,concrete);
          block(middle,0,z+1.12,span,3.65,.22,slab);
          const rail=z+1.34;
          for(const u of [deck[0]+.18,middle-1.18,middle+1.18,deck[1]-.18])
            block(u,1.72,rail,.071,.073,.44,iron);
          block(middle,1.72,rail+.29,span-.26,.055,.073,gold);
        }
        for(const u of [-4.38,-3.15,-1.24,.42]) {
          block(u,-1.55,4.26,.26,.24,.61,concrete);
          for(const offset of [-.075,.075])
            block(u+offset,-1.55,4.86,.043,.037,.38,iron);
        }
        for(const n of [-.50,-.24,.02,.28])
          block(3.26,n,2.94,2.55,.16,.12,wood);
        return true;
      }
      case "mallCrane": {
        const craneYellow=mat([255,190,34]), height=v?8.17:9.35, rail=.29;
        block(0,0,.05,.96,.96,.32,limestone);
        for(const u of [-rail,rail]) for(const n of [-rail,rail])
          block(u,n,.37,.10,.10,height-.37,craneYellow);
        for(let z=.40; z+.74<height; z+=.74) {
          block(0,0,z,.66,.66,.07,craneYellow);
          beam(mesh,at(-rail,rail,z),at(rail,rail,z+.74),.068,craneYellow);
          beam(mesh,at(rail,-rail,z),at(rail,rail,z+.74),.068,craneYellow);
        }
        mesh.push(...Dalmatia.craneJib({x:cx,y:cy,z:height,heading:v?Math.PI+.41:-.27},0));
        return true;
      }
      case "mallHoarding": {
        const vertical=d>w, span=vertical?d:w;
        const panel=(u,z,l,h,material)=>block(vertical?0:u,vertical?u:0,z,
          vertical?.12:l,vertical?l:.12,h,material);
        for(let i=0;i<span;i++) {
          const u=i+.5-span/2;
          panel(u,.10,.99,.88,i%3?zinc:navy);
          panel(u-.44,.075,.085,1.02,iron);
          panel(u,.74,.90,.065,white);
        }
        return true;
      }
      case "mallMaterials": {
        for(const u of [-.46,.46]) block(u,0,.05,.25,.72,.12,wood);
        for(let i=0;i<4;i++)
          block(0,(i-1.5)*.19,.16,w-.35,.15,v?.24:.15,v?wood:terracotta);
        if(v) block(0,0,.40,.24,.76,.14,iron);
        return true;
      }
      case "portTerminal": {
        block(0,0,.05,w-.18,d-.20,.35,limestone);
        block(0,-.04,.40,w-.35,d-.39,1.78,white);
        block(0,d/2-.18,.56,w-.67,.095,1.26,glass);
        block(w/2-.146,0,.56,.082,d-.73,1.26,glass);
        for(let i=0;i<12;i++) block(-w/2+.52+i*(w-.95)/11,d/2-.102,.49,.088,.05,1.39,zinc);
        for(const u of [-2.73,2.73]) {
          block(u,d/2-.095,.48,1.52,.081,1.31,navy);
          block(u,d/2-.052,.60,1.25,.03,1.01,glass);
          block(u,d/2+.006,1.65,1.65,.094,.14,gold);
        }
        block(0,0,2.18,w-.05,d-.12,.18,navy);
        block(0,0,2.36,w-.32,d-.36,.13,pale);
        for(const u of [-w/2+.24,w/2-.24]) block(u,0,2.49,.082,d-.53,.40,glass);
        for(const n of [-d/2+.24,d/2-.24]) block(0,n,2.49,w-.46,.082,.40,glass);
        for(const u of [-3.6,0,3.6]) {
          block(u,.67,2.49,1.2,.31,.22,wood);
          block(u,-.55,2.49,.65,.63,.23,white);
          for(const n of [-.72,-.40]) oval(u,n,2.71,[[0,.18],[.20,.22],[.27,.04]],emerald,8);
        }
        for(const u of [-1.65,1.65]) {
          block(u,-.50,2.94,.075,.07,.49,iron);
          block(u,-.51,3.40,1.1,1.05,.09,azure);
        }
        return true;
      }
      case "portCanopy":
        for(const u of [-w/2+.24,w/2-.24]) for(const n of [-d/2+.19,d/2-.19])
          block(u,n,.08,.16,.17,1.94,navy);
        block(0,0,2.02,w-.10,d-.11,.11,v?zinc:navy);
        ridge(0,0,2.13,w-.07,d-.07,.26,v?white:zinc);
        block(0,d/2-.055,1.73,w*.92,.076,.29,v?azure:navy);
        for(let i=0;i<w;i++) block(-w/2+.45+i,d/2-.007,1.80,.55,.026,.13,i%3?white:gold);
        return true;
      case "portLane":
        for(const n of [-d*.30,d*.30]) for(let i=0;i<w-1;i+=2)
          block(i+.72-w/2,n,.055,1.18,.064,.013,v?white:gold);
        for(let i=0;i<5;i++) block(w/2-3.8+i*.25,0,.057,.11,d*.80,.015,white);
        return true;
      case "portRamp":
        both(mesh,[at(-w*.46,-d*.42,.30),at(w*.46,-d*.42,.30),at(w*.46,d*.45,.087),at(-w*.46,d*.45,.087)],zinc);
        for(const u of [-w*.44,w*.44]) {
          beam(mesh,at(u,-d*.45,.33),at(u,d*.45,.12),.075,gold);
          for(const n of [-.7,.07,.71]) block(u,n,.14,.10,.12,.45,iron);
        }
        return true;
      case "portQuayEdge":
        block(0,d*.33,.067,w-.10,.15,.15,limestone);
        for(let i=0;i<w-1;i+=2) {
          block(i+.62-w/2,d*.40,.21,.82,.19,.07,i%4?iron:gold);
          block(i+.61-w/2,d*.49,.028,.45,.092,.31,iron);
        }
        return true;
      case "portBeacon":
        block(0,0,.06,1.68,1.68,.21,limestone);
        block(0,0,.27,1.34,1.34,.18,white);
        oval(0,0,.45,[[0,.49],[.26,.51],[2.08,.37],[2.31,.37]],emerald);
        block(0,d*.19,.49,.25,.084,.83,navy);
        oval(0,0,2.70,[[0,.50],[.10,.50],[.12,.40]],emerald);
        oval(0,0,2.82,[[0,.28],[.45,.28]],glint);
        oval(0,0,3.27,[[0,.40],[.16,.29],[.28,.035]],emerald);
        return true;
      case "portCatamaran":
        for(const side of [-1,1]) {
          const n=side*d*.29;
          block(-w*.048,n,.08,w*.86,d*.29,.40,navy);
          both(mesh,[at(w*.38,n-d*.15,.46),at(w*.50,n,.54),at(w*.38,n+d*.15,.46),at(w*.29,n,.46)],azure);
          block(-w*.04,n,.49,w*.76,d*.29,.32,white);
        }
        block(-w*.07,0,.72,w*.72,d*.76,.39,white);
        block(-w*.10,0,1.11,w*.66,d*.68,.50,glass);
        block(-w*.09,0,1.61,w*.71,d*.72,.15,white);
        for(const side of [-1,1]) for(let i=0;i<10;i++)
          block(-w*.42+i*w*.07,side*d*.34,1.11,.09,.045,.47,white);
        block(w*.23,0,1.14,.12,d*.53,.46,navy);
        block(w*.12,0,1.77,.09,.09,.82,zinc);
        block(w*.12,0,2.51,.73,.12,.084,white);
        return true;
      case "runway": {
        const c=Math.cos(v),s=Math.sin(v), rotated=(u,n,z,l,span,h,m)=>
          box(mesh,cx+u*c-n*s,cy+u*s+n*c,z,l,span,h,m,1,v);
        rotated(0,0,.048,w,d,.047,asphalt);
        rotated(w*.451,0,.097,w*.095,d-.12,.012,asphalt);
        for(const side of [-1,1]) rotated(0,side*(d*.5-.16),.114,w-.21,.17,.012,white);
        for(let u=-w/2+10;u<w/2-10;u+=2.8) rotated(u,0,.115,1.48,.13,.012,white);
        for(const side of [-1,1]) {
          for(let i=-3;i<=3;i++) if(i!==0) rotated(side*(w/2-1.72),i*.43,.118,1.31,.21,.011,white);
          for(const [i,digit] of [...(side<0?"05":"23")].entries())
            paintDigits[digit].forEach((row,j)=>[...row].forEach((value,k)=>{
              if(value==="1") rotated(side*(w/2-3.48-j*.19),side*(.69-i*.83-k*.18),.123,.191,.182,.010,white);
            }));
          for(const n of [-1.67,1.67]) rotated(side*(w/2-8.25),n,.124,1.18,.29,.011,white);
        }
        return true;
      }
      case "runwayLight":
        block(0,0,.073,.115,.13,.10,v?gold:white);
        return true;
      case "apronGuides":
        for(let z=0;z<3;z++) {
          const a=-w/2+5.5+11*z;
          block(a,0,.062,.065,d-.71,.018,gold);
          block(a,-d*.19,.063,4.4,.06,.014,gold);
          block(a,d*.39,.064,6.0,.058,.014,white);
          block(a-2.95,d*.29,.064,.059,2.5,.014,white);
          block(a+2.95,d*.29,.064,.059,2.5,.014,white);
        }
        return true;
      case "boardingMark":
        if(!Kastela.flights.open) {
          // Hazard stripes, a barrier across the doors and cones at the corners.
          block(0,0,.055,2.45,2.42,.013,iron);
          for(let i=0;i<6;i++) block(-1.02+i*.41,0,.069,.2,2.3,.008,gold);
          for(const u of [-1.1,0,1.1]) {
            for(const k of [-.42,.42]) block(u+k,-1.2,.05,.09,.16,.72,iron);
            for(let i=0;i<5;i++) block(u-.4+i*.2,-1.2,.55,.2,.11,.24,i%2?white:coral);
          }
          for(const u of [-1.6,1.6]) for(const n of [-.5,1.2]) {
            block(u,n,.05,.36,.36,.06,iron);
            oval(u,n,.11,[[0,.14],[.2,.1],[.42,.035]],safety,8);
            oval(u,n,.3,[[0,.108],[.08,.092]],white,8);
          }
          return true;
        }
        block(0,0,.055,2.45,2.42,.013,navy);
        for(const side of [-1,1]) {
          block(side*1.17,0,.070,.10,2.42,.009,gold);
          block(0,side*1.16,.070,2.41,.10,.009,gold);
        }
        block(0,0,.071,.19,1.53,.012,white);
        block(0,-.09,.073,1.60,.20,.012,white);
        block(0,.59,.073,.70,.15,.012,white);
        return true;
      case "airportTerminal": {
        if(!Kastela.flights.open) { terminalWorks(); return true; }
        const front=d/2, back=-d/2+.14;
        block(0,-.10,.05,w-.32,d-.22,.31,limestone);
        block(0,-.16,.35,w-.40,d-.43,3.10,glass);
        for(const z of [.47,1.91,3.31]) block(0,front-.319,z,w-.63,.09,.075,zinc);
        for(let i=0;i<25;i++) {
          const u=-w/2+.53+i*(w-1.03)/24;
          block(u,front-.324,.39,.06,.091,2.93,zinc);
          if(i%4===1) block(u+.42,front-.327,.64,.66,.038,2.53,glint);
        }
        for(const u of [-6.9,.8,7.2]) {
          block(u,front-.25,.30,2.51,.11,1.83,navy);
          for(const dx of [-.71,0,.71]) block(u+dx,front-.168,.34,.65,.072,1.53,glass);
          block(u,front-.128,1.96,2.54,.13,.18,white);
        }
        const sections=[[-w/2-.5,front+1.15,3.81],[-w*.27,front+2.06,4.11],
          [w*.14,front+2.66,4.38],[w/2+.7,front+1.65,4.09]];
        for(let i=1;i<sections.length;i++) {
          const [a,an,z]=sections[i-1],[b,bn,k]=sections[i];
          both(mesh,[at(a,back-.85,z+.36),at(b,back-.85,k+.36),at(b,bn,k),at(a,an,z)],white);
          both(mesh,[at(a,an,z-.22),at(a,an,z),at(b,bn,k),at(b,bn,k-.22)],white);
          for(let f=.10;f<1;f+=.14) {
            const u=a+(b-a)*f, n=an+(bn-an)*f, z0=z+(k-z)*f-.13;
            beam(mesh,at(u,front-.33,z0+.08),at(u,n,z0),.035,zinc);
          }
        }
        for(const u of [-9.8,-3.2,3.4,9.8]) {
          oval(u,front+1.23,.11,[[0,.215],[.27,.185],[1.99,.115]],zinc,10);
          for(const side of [-1,1]) beam(mesh,at(u,front+1.23,1.89),at(u+side*.66,front+1.60,3.94),.105,zinc);
        }
        block(-7.4,front-.10,2.40,3.29,.106,.64,navy);
        for(const [i,ch] of [..."SPU"].entries()) paintDigits[ch].forEach((row,j)=>[...row].forEach((pixel,k)=>{
          if(pixel==="1") block(-8.40+i*.78+k*.125,front-.03,2.86-j*.093,.129,.045,.098,white);
        }));
        return true;
      }
      case "airportFootbridge":
        block(0,0,2.34,w,d,.18,zinc);
        block(0,0,2.52,w-.06,d-.12,1.14,glass);
        for(const side of [-1,1]) for(let i=0;i<d;i++) block(side*(w/2-.03),i-d/2+.5,2.50,.09,.095,1.21,zinc);
        block(0,0,3.66,w+.35,d+.31,.16,white);
        for(const u of [-.9,.9]) for(const n of [-d/2+.36,d/2-.75]) block(u,n,.05,.19,.23,2.34,zinc);
        block(0,d/2-.61,.06,w-.44,1.09,2.29,glass);
        block(0,d/2-.05,.09,1.28,.11,1.43,navy);
        block(0,d/2+.02,1.57,1.52,.14,.105,white);
        return true;
      case "coachShelter":
        for(const u of [-w*.43,0,w*.43]) block(u,-.37,.06,.12,.12,1.93,iron);
        block(0,0,1.93,w,d,.12,navy);
        block(0,d*.47,1.81,w,.08,.12,gold);
        block(-.04,-.32,.62,w-.64,.072,.93,glass);
        return true;
      case "parkingBays":
        for(const u of [-.28,.25]) {
          block(u*w,0,.060,.056,d-.31,.015,white);
          for(const n of [-2,-1,0,1,2])
            block(u*w+1.16,n*.94,.064,2.31,.052,.014,white);
        }
        return true;
      case "greatHall": Works.hall(mesh,{x,y,w,d}); return true;
      case "yardWorks": Works.yardFloor(mesh); return true;
      case "skverJib": {
        const green=mat([67,143,101]), rail=mat([136,172,139]);
        block(0,0,.05,2.25,2.25,.38,limestone);
        block(0,0,.43,1.56,1.55,.74,iron);
        for(const side of [-1,1]) {
          for(const n of [-.78,.78]) beam(mesh,at(side*.89,n,1.13),at(side*.53,n*.73,8.47),.15,green);
          for(let z=1.18;z<6.82;z+=1.84) {
            beam(mesh,at(side*.83,-.74,z),at(side*.75,.67,z+1.84),.075,rail);
            beam(mesh,at(side*.83,.74,z),at(side*.75,-.67,z+1.84),.075,rail);
          }
          beam(mesh,at(side*.58,.73,8.50),at(side*.19,-7.18,13.55),.17,green);
          beam(mesh,at(side*.46,-.48,10.03),at(side*.19,-7.18,13.55),.12,green);
          for(let i=1;i<5;i++) {
            const u=i/5;
            beam(mesh,at(side*(.58-.39*u),.73-7.91*u,8.50+5.05*u),
              at(side*(.46-.27*(u-.19)),-.48-6.70*(u-.19),10.03+3.52*(u-.19)),.061,rail);
          }
        }
        block(0,0,8.43,1.59,1.69,.54,green);
        block(.66,.06,8.98,.94,1.32,1.02,glass);
        block(.66,.06,10.00,1.05,1.43,.13,white);
        block(0,1.44,9.05,1.08,1.85,.71,green);
        block(0,2.20,9.04,1.29,.71,1.04,iron);
        block(0,-7.16,5.37,.055,.054,8.18,iron);
        block(0,-7.16,5.20,.35,.24,.23,gold);
        return true;
      }
      case "portCrane": {
        // A shipyard tower crane with a luffing lattice jib, as along the Brodosplit quays.
        const pick=World.noise(x,y,31), kind=pick<.34?0:pick<.67?1:2, dir=Math.floor(World.noise(y,x,5)*3);
        const frame=[mat([66,140,100]),mat([232,236,236]),mat([180,60,48])][kind];
        const paint=[mat([236,240,238]),mat([186,198,204]),mat([226,226,220])][kind];
        const rail=mat([150,176,160]), dark=mat([58,64,70]), tip=[16.5,19.5,22][dir];
        const R=dir===1?(u,n)=>[-n,u]:dir===2?(u,n)=>[n,-u]:(u,n)=>[u,n];
        const P=(u,n,z)=>{ const [a,b]=R(u,n); return at(a,b,z); };
        const B=(u,n,z,l,s,h,m)=>{ const [a,b]=R(u,n), sw=dir===1||dir===2; block(a,b,z,sw?s:l,sw?l:s,h,m); };
        block(0,0,.05,2.7,2.7,.5,limestone);
        block(0,0,.55,1.9,1.9,.5,iron);
        const top=15.6;
        for(const sx of [-1,1]) for(const sy of [-1,1]) beam(mesh,at(sx*.92,sy*.92,.95),at(sx*.5,sy*.5,top),.15,frame);
        for(let z=1.2;z<top-2.3;z+=2.35) {
          const k0=.92-.42*(z-.95)/(top-.95), k1=.92-.42*(z+2.35-.95)/(top-.95);
          for(const [a,b] of [[1,0],[0,1]]) for(const side of [-1,1]) {
            const p=(u,v,zz)=>a?at(u,side*v,zz):at(side*v,u,zz);
            beam(mesh,p(-k0,k0,z),p(k1,k1,z+2.35),.065,rail);
            beam(mesh,p(k0,k0,z),p(-k1,k1,z+2.35),.065,rail);
          }
        }
        for(let z=3.4;z<top-.4;z+=4.7) block(0,0,z,1.2+.0*z,1.2,.11,paint);
        // Slewing deck, cab and counterweight.
        block(0,0,top,1.7,1.7,.5,paint);
        B(.55,-.2,top+.5,.85,1.15,.9,frame);
        B(.55,-.78,top+.62,.06,.9,.6,glass);
        B(0,1.35,top+.1,1.45,1.3,1.15,dark);
        // A-frame, the jib and the line to its head.
        for(const side of [-.42,.42]) beam(mesh,P(side,.5,top+.5),P(side*.25,.9,top+5.2),.11,frame);
        const H=[9.5,12.5,15][dir], L=6.4, z0=top+.6, head=P(0,-L,z0+H);
        for(const side of [-.36,.36]) beam(mesh,P(side,-.5,z0),P(side*.3,-L,z0+H),.15,paint);
        for(let i=0;i<7;i++) {
          const u=i/7, v=(i+1)/7, k=i%2?1:-1, w0=.36*(1-.17*u), w1=.36*(1-.17*v);
          beam(mesh,P(-k*w0,-.5-(L-.5)*u,z0+H*u),P(k*w1,-.5-(L-.5)*v,z0+H*v),.05,rail);
          }
        beam(mesh,P(0,.9,top+5.2),head,.045,dark);
        beam(mesh,P(0,.9,top+5.2),P(0,.5,top+.5),.07,dark);
        const [hu,hn]=R(0,-L);
        block(hu,hn,z0+H-8.6,.05,.05,8.6,dark);
        block(hu,hn,z0+H-9.1,.3,.24,.5,gold);
        return true;
      }
      case "skverSteel":
        for(const u of [-w*.31,w*.31]) block(u,0,.055,.24,d-.09,.21,wood);
        for(let i=0;i<4;i++) block(i*.06,-i*.048,.26+i*.106,w-.31-i*.19,d-.29,.093,i%2?iron:zinc);
        return true;
      case "airportTower":
        block(0,0,.06,w-.66,d-.66,3.85,limestone);
        block(0,0,3.92,w-.32,d-.38,.24,white);
        block(0,0,4.16,w-.20,d-.20,.87,glass);
        for(const side of [-1,1]) for(const u of [-1.30,-.45,.45,1.30]) {
          block(u,side*1.39,4.16,.065,.07,.89,navy);
          block(side*1.39,u,4.16,.07,.063,.89,navy);
        }
        block(0,0,5.04,w+.08,d+.08,.16,white);
        block(.63,-.36,5.22,.055,.057,1.05,iron);
        block(.63,-.36,6.26,.095,.096,.105,coral);
        return true;
      case "resnikField": {
        const cut=mat([138,151,104],"grass"), grass=mat([124,144,96],"grass");
        for(let row=0;row<d;row+=2) block(0,-d/2+row+.48,.034,w-.19,.91,.014,cut);
        for(let i=0;i<6;i++) {
          const u=(World.noise(i,x,y)-.5)*(w-2), n=(World.noise(x,i,y+2)-.5)*(d-2);
          oval(u,n,.061,[[0,.15],[.16,.21],[.28,.04]],grass,7);
        }
        return true;
      }
      case "resnikDepot": {
        block(0,0,.05,w-.28,d-.20,2.13,stucco);
        block(0,0,2.18,w-.12,d-.12,.12,iron);
        block(0,-.21,2.31,w-.37,d-.49,.13,zinc);
        for(const u of [-2.65,-.72,1.20]) {
          block(u,d/2-.074,.14,1.54,.14,1.76,navy);
          for(let row=0;row<7;row++) block(u,d/2+.007,.23+row*.229,1.48,.023,.041,glint);
          block(u,d/2-.005,1.87,1.68,.092,.12,gold);
        }
        block(w/2-.84,d/2-.048,.12,.68,.11,1.42,iron);
        block(w/2-.84,d/2+.017,.81,.47,.043,.48,glass);
        block(0,d/2-.21,1.96,w-.32,.40,.065,zinc);
        for(const u of [-2.45,0,2.45]) {
          block(u,-.47,2.45,1.97,1.35,.077,navy);
          for(let i=0;i<5;i++) block(u-.78+i*.39,-.47,2.527,.021,1.22,.013,glint);
          block(u,-.47,2.529,1.88,.022,.015,glint);
        }
        block(w/2-.74,-d/2+.53,2.45,.57,.61,.38,zinc);
        for(let n=0;n<4;n++) block(w/2-.74,-d/2+.31+n*.14,2.83,.48,.038,.041,iron);
        return true;
      }
      case "resnikLookout":
        block(0,0,.05,w-.12,d-.11,.11,apron);
        for(const u of [-w/2+.20,w/2-.20]) for(const n of [-d/2+.23,d/2-.23])
          block(u,n,.15,.17,.17,2.02,emerald);
        block(0,0,2.16,w-.11,d-.08,.10,wood);
        for(let i=0;i<w*4;i++) block(-w/2+.15+i*.24,0,2.26,.105,d-.11,.08,i%3?navy:azure);
        for(const u of [-1.41,1.31]) {
          block(u,-.49,.18,1.26,.45,.19,limestone);
          block(u,-.49,.37,1.36,.46,.09,wood);
          block(u,-.70,.47,1.36,.086,.33,wood);
        }
        block(0,d/2-.25,.17,.16,.16,.92,iron);
        block(0,d/2-.25,1.05,.52,.27,.18,azure);
        for(const u of [-.17,.17]) block(u,d/2-.10,1.12,.12,.13,.10,glass);
        return true;
      case "kastelaVines": {
        const leaves=[emerald,shutter,mat([106,142,69])];
        for(let n=-d/2+1.5;n<d/2-.69;n+=2) {
          block(0,n,.048,w-1.23,.72,.064,mat([150,111,78],"earth"));
          block(0,n,.86,w-1.28,.047,.044,iron);
          for(let i=0;i<w-1;i++) {
            const u=1-w/2+i, variation=World.noise(i,x,v);
            block(u,n,.086,.073,.081,.92,wood);
            oval(u+.08,n,.49,[[0,.22],[.25,.43],[.40,.32],[.47,.06]],leaves[(i+v)%3],7);
            for(const side of [-1,1]) block(u+.15,side*.21+n,.53+variation*.10,.12,.105,.16,v===1?gold:mat([100,68,106]));
          }
        }
        return true;
      }
      case "pottedCitrus":
        oval(0,0,.07,[[0,.21],[.31,.31],[.37,.31]],terracotta);
        block(0,0,.33,.1,.11,.54,wood);
        oval(0,0,.63,[[0,.17],[.23,.39],[.47,.28],[.55,.03]],v===1?shutter:emerald,8);
        for(const [u,n,z] of [[.21,.12,.84],[-.19,.17,.94],[.20,-.15,1.03],[-.19,-.11,.91]])
          block(u,n,z,.10,.11,.10,gold);
        return true;
      case "kastelaYard": {
        const back=-d/2+.42;
        block(0,back,.052,w-.16,.64,.10,pale);
        if(v==="oliveCourt") {
          oval(-w*.23,back,.15,[[0,.44],[.56,.44],[.62,.49],[.70,.47]],limestone);
          oval(-w*.23,back,.85,[[0,.36],[.035,.36]],iron);
          for(let i=0;i<3;i++) oval(w*.23+i*.34-.32,back,.17,[[0,.14],[.21,.24],[.37,.21],[.43,.12]],terracotta,10);
        } else if(v==="marketCourt" || v==="vinePergola") {
          for(const u of [-w/2+.16,w/2-.16]) for(const n of [back-.25,back+.37]) block(u,n,.12,.09,.09,1.86,wood);
          for(let i=0;i<w*4;i++) block(.16-w/2+i*.24,back+.07,1.95,.23,.81,.08,
            v==="marketCourt"?(i%2?white:coral):(i%3?emerald:shutter));
          block(0,back,.15,w*.8,.51,.66,wood);
          for(let i=0;i<w*2-1;i++) block(.39-w/2+i*.44,back,.81,.33,.36,.09+(i%3)*.05,i%2?gold:emerald);
        } else {
          for(const u of [-w*.33,w*.13]) {
            block(u,back,.15,.78,.60,.42,wood);
            for(const z of [.23,.34,.45]) block(u,back+.30,z,.71,.055,.033,limestone);
          }
          for(const u of [.64,1.13]) oval(u,back,.16,[[0,.13],[.26,.19],[.39,.14]],v==="boatYard"?coral:azure,8);
          block(.74,back+.10,.55,w*.23,.34,.06,v==="boatYard"?navy:iron);
        }
        return true;
      }
      case "airportHangar":
        block(0,0,.07,w-.10,d-.10,2.20,stucco);
        block(0,d/2-.005,.16,w-.78,.13,1.66,v?coral:navy);
        for(let i=0;i<w-.7;i++) block(i-w/2+.5,d/2+.068,.17,.058,.051,1.56,zinc);
        ridge(0,0,2.27,w+.16,d+.16,.62,zinc);
        return true;
      case "divuljeQuayEdge": {
        block(0,.32,.035,1,.2,.19,limestone);
        if(v) {
          block(0,.27,.22,.13,.13,.44,iron);
          block(0,.27,.65,.28,.2,.08,iron);
        }
        return true;
      }
      case "divuljeSign": {
        for(const u of [-.76,.76]) block(u,0,.04,.075,.08,1.62,iron);
        block(0,0,.93,1.94,.14,.68,navy);
        Koteks.pixelText(mesh,cx,cy,"DIVULJE",{at:.088,z:1.09,px:.061,m:white,depth:.023,light:1.25});
        return true;
      }
      case "divuljeRamp": {
        // Rails laid into the concrete launch ramp, from the quay into the bay.
        const z=n=>.32-(n+d/2)*.067;
        const a=-d/2, b=d/2;
        const ramp=[at(-w/2,a,z(a)),at(w/2,a,z(a)),at(w/2,b,z(b)),at(-w/2,b,z(b))];
        both(mesh,ramp,concrete);
        for(const u of [-w/2,w/2])
          both(mesh,[at(u,a,.02),at(u,b,-.15),at(u,b,z(b)),at(u,a,z(a))],limestone);
        for(let n=a+.45;n<b;n+=.5)
          both(mesh,[at(-1.62,n,z(n)+.009),at(1.62,n,z(n)+.009),
            at(1.62,n+.10,z(n+.10)+.009),at(-1.62,n+.10,z(n+.10)+.009)],apron);
        return true;
      }
      case "divuljeRails": {
        const z=n=>.32-(n+d/2)*.067;
        const a=-d/2, b=d/2;
        for(const u of [-.88,.88]) {
          beam(mesh,at(u,a+.11,z(a)+.065),at(u,b-.25,z(b)+.08),.035,iron);
          block(u,a+.27,z(a),.18,.25,.17,iron);
        }
        return true;
      }
      case "taxiEdgeLight":
        oval(0,0,.035,[[0,.085],[.06,.085],[.10,.039],[.19,.039]],iron,7);
        block(0,0,.208,.115,.115,.072,{...azure,bulb:true});
        return true;
      case "airportBusBays": {
        for(let u=-w/2+.5;u<w/2;u+=5.7) {
          block(u,0,.071,.06,d-.32,.017,white);
          for(const n of [-1,1]) block(u+2.12,n*1.30,.071,3.76,.06,.017,white);
          block(u+2.10,-.84,.072,1.16,.16,.018,gold);
        }
        return true;
      }
      case "resnikMobilities":
        block(0,0,.05,w-.26,d-.22,1.87,stucco);
        block(0,d/2-.11,.16,w-.68,.16,1.44,glass);
        for(let i=1;i<w;i++) block(i-w/2,d/2-.015,.16,.055,.089,1.45,navy);
        block(0,0,1.92,w-.14,d-.12,.16,zinc);
        block(0,d/2-.14,1.70,w-.18,.28,.14,navy);
        for(const u of [-2,0,2]) block(u,d/2+.014,1.74,1.16,.033,.058,white);
        block(1.92,-.71,2.08,1.44,.71,.36,iron);
        for(const u of [-2.60,-1.32,-.04,1.24]) {
          block(u,-.38,2.10,1.16,1.19,.065,navy);
          for(let k=0;k<4;k++) block(u-.44+k*.29,-.38,2.164,.021,1.12,.014,glint);
        }
        return true;
      case "airportGroundServices":
        block(0,0,.06,w-.24,d-.26,2.07,stucco);
        ridge(0,0,2.13,w-.13,d-.15,.47,zinc);
        for(const u of [-1.17,1.13]) {
          block(u,d/2-.108,.17,1.68,.15,1.69,emerald);
          for(let row=0;row<7;row++) block(u,d/2-.026,.25+row*.219,1.55,.023,.035,iron);
          block(u,d/2-.007,1.79,1.71,.038,.13,white);
        }
        block(w/2-.111,-.53,1.12,.082,1.35,.56,glass);
        block(0,d/2-.06,1.96,w-.32,.17,.09,gold);
        return true;
      case "airportServiceTrack":
        box(mesh,cx,cy,.043,w,d*1.42,.028,concrete,1,v);
        return true;
      case "airportFence": {
        const cos=Math.cos(v), sin=Math.sin(v);
        const post=(u,z)=>at(u*cos,u*sin,z);
        for(let i=0;i<w;i++) {
          const u=i-w/2+.5;
          box(mesh,...post(u,.056),.071,.076,.94,zinc);
          if(i<w-1) beam(mesh,post(u,.22),post(u+1,.87),.016,zinc);
        }
        for(const z of [.23,.51,.86]) box(mesh,...at(0,0,z),w,.036,.036,iron,1,v);
        return true;
      }
      case "parkedJet":
        if(Kastela.flights.open) { plane(mesh,cx,cy,v); return true; }
        // The stand is a materials yard: girders, pallets, sand and a digger.
        for(let row=0;row<3;row++) for(let i=0;i<4-row;i++) {
          block(-2.6,-1.7+i*.52+row*.26,.06+row*.24,4.2,.3,.1,coral);
          block(-2.6,-1.7+i*.52+row*.26,.16+row*.24,4.2,.09,.14,coral);
        }
        for(const [u,n,high] of [[-3.9,1.4,3],[-2.6,1.6,2],[-1.3,1.3,1]]) for(let i=0;i<high;i++) {
          block(u,n,.06+i*.46,1.02,.9,.09,wood);
          block(u,n,.15+i*.46,.92,.8,.37,limestone);
        }
        oval(1.2,1.4,.04,[[0,1.35],[.45,.82],[.9,.12]],sandHeap,14);
        oval(3.2,1.9,.04,[[0,.9],[.34,.5],[.6,.08]],sandHeap,12);
        for(const n of [-1.75,-.55]) block(2.6,n,.06,2.3,.42,.42,iron);
        block(2.5,-1.15,.48,1.8,1.2,.55,gold);
        block(2.0,-1.15,1.03,.8,.9,.85,glass);
        block(2.0,-1.15,1.88,.9,1.0,.1,gold);
        beam(mesh,at(3.1,-1.15,.95),at(4.5,-1.15,2.35),.16,gold);
        beam(mesh,at(4.5,-1.15,2.35),at(5.2,-1.15,.75),.13,gold);
        block(5.25,-1.15,.34,.55,.8,.45,iron);
        return true;
      case "baggageTrain":
        block(-1.31,0,.12,.80,.74,.26,gold);
        block(-1.30,0,.39,.68,.64,.48,glass);
        block(-1.30,0,.87,.73,.70,.077,gold);
        for(const u of [-1.46,-1.06,-.04,1.06]) for(const side of [-1,1])
          block(u,side*.31,.07,.20,.15,.16,iron);
        for(const u of [-.04,1.06]) {
          block(u,0,.16,.95,.72,.18,zinc);
          block(u,0,.33,.83,.66,.49,u<0?azure:stucco);
        }
        block(.11,0,.16,2.55,.065,.05,iron);
        return true;
      case "stoneParish":
        block(.16,0,.06,w-.52,d-.10,2.31,limestone);
        ridge(.16,0,2.39,w-.32,d+.13,.81,v?roofRed:terracotta);
        portal(.18,d/2+.012,.11,.48,shutter);
        block(.19,d/2+.026,1.74,.32,.071,.29,navy);
        block(-w*.34,-.31,.06,.94,.91,3.40,limestone);
        portal(-w*.34,.19,2.59,.26,navy);
        ridge(-w*.34,-.31,3.45,1.07,1.03,.50,terracotta);
        block(-w*.34,-.31,3.90,.063,.061,.33,iron);
        block(-w*.34,-.31,4.07,.25,.065,.058,iron);
        return true;
      case "kastilac":
        for(const u of [-w/2+.23,w/2-.23]) block(u,0,.04,.45,d,1.96,limestone);
        block(0,d/2-.25,.04,w,.49,1.84,limestone);
        for(const u of [-2.48,2.14]) block(u,-d/2+.19,.04,2.61,.40,2.15,limestone);
        block(-w*.34,1.41,.05,.99,.89,2.88,pale);
        ridge(-w*.34,1.41,2.93,1.23,1.13,.55,terracotta);
        for(const u of [-3.65,-1.9,1.9,3.65]) block(u,d/2+.027,1.10,.18,.07,.39,navy);
        return true;
      case "vitturi":
        block(0,0,.06,w-.24,d-.18,3.20,limestone);
        for(const u of [-w*.34,w*.34]) {
          block(u,d*.24,.07,1.33,1.42,3.77,pale);
          ridge(u,d*.24,3.85,1.49,1.54,.48,terracotta);
        }
        portal(0,d/2-.06,.09,.54,wood);
        for(const u of [-1.63,-.70,.70,1.63]) {
          block(u,d/2+.04,1.96,.42,.075,.72,shutter);
          block(u,d/2+.065,1.93,.56,.16,.10,pale);
        }
        ridge(0,-.26,3.29,w-.41,d-.52,.77,roofRed);
        return true;
      case "cambiTower":
        oval(0,0,.05,[[0,.92],[.19,.96],[2.34,.79],[2.54,.91]],limestone);
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4;
          block(.77*Math.cos(a),.77*Math.sin(a),2.54,.27,.28,.24,pale);
        }
        return true;
      case "salonaArena":
        for(let i=0;i<36;i++) {
          const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
          if(i>=6 && i<=10) continue;
          const p=(r,t,z)=>at(Math.cos(t)*(w/2-.38)*r,Math.sin(t)*(d/2-.24)*r,z);
          const h=.46+.50*World.noise(i,11);
          both(mesh,[p(1,a,.075),p(1,b,.075),p(1,b,h),p(1,a,h)],limestone);
          both(mesh,[p(1,a,h),p(1,b,h),p(.78,b,h),p(.78,a,h)],pale);
          both(mesh,[p(.78,a,.075),p(.78,b,.075),p(.78,b,h),p(.78,a,h)],pale);
        }
        return true;
      case "dryStoneWall":
        for(let i=0;i<w*2;i++) block(i*.48-w/2+.26,0,.06,.47,.36,.43+World.noise(i,w)*.29,limestone);
        return true;
      case "marketKiosk":
        block(0,0,.056,w-.19,d-.14,1.44,v?stucco:emerald);
        block(0,d/2-.065,.68,w-.63,.077,.54,navy);
        block(0,d/2+.048,.62,w-.51,.22,.09,wood);
        for(let i=0;i<6;i++) block((i-2.5)*w*.155,d/2+.21,1.32,w*.153,.53,.065,i%2?white:coral);
        block(0,-.10,1.44,w+.10,d-.16,.11,zinc);
        return true;
      case "wharfStore":
      case "hvarArsenal":
        block(0,0,.06,w-.18,d-.13,type==="hvarArsenal"?3.06:2.12,limestone);
        portal(0,d/2-.01,.10,type==="hvarArsenal"?.86:.63,wood);
        if(type==="hvarArsenal") for(const u of [-1.55,0,1.55])
          block(u,d/2+.015,2.25,.48,.093,.58,shutter);
        for(const u of [-w*.32,w*.32]) block(u,d/2+.036,.44,.27,.07,.53,navy);
        ridge(0,0,type==="hvarArsenal"?3.15:2.21,w+.12,d+.13,.84,terracotta);
        return true;
      default: return false;
    }
  }

  function plane(mesh,x,y,angle,altitude=0,pitch=0) {
    const c=Math.cos(angle),s=Math.sin(angle), cp=Math.cos(pitch), sp=Math.sin(pitch);
    // Nose-up pitch turns the whole airframe about its middle.
    const at=([u,n,z])=>{ const h=z-1.2, along=u*cp-h*sp; return [x+along*c-n*s,y+along*s+n*c,1.2+u*sp+h*cp+altitude]; };
    const panel=(points,m)=>both(mesh,points.map(at),m);
    const block=(u,n,z,l,d,h,m)=>box(mesh,...at([u,n,z]),l,d,h,m,1,angle);
    function body(rings,n,center,material) {
      const ring=([u,r],i)=>{
        const a=i*Math.PI/6;
        return [u,n+r*Math.cos(a),center+r*Math.sin(a)];
      };
      for(let j=1;j<rings.length;j++) for(let i=0;i<12;i++)
        panel([ring(rings[j-1],i),ring(rings[j],i),ring(rings[j],i+1),ring(rings[j-1],i+1)],material);
    }
    body([[-4.75,.075],[-3.95,.27],[-2.90,.59],[2.76,.61],[3.72,.46],[4.49,.058]],0,1.18,white);
    for(const side of [-1,1]) {
      panel([[1.09,side*.47,1.30],[-1.19,side*.47,1.29],[-2.34,side*3.20,1.14],[-1.79,side*3.31,1.14]],zinc);
      panel([[-1.79,side*3.31,1.14],[-2.34,side*3.20,1.14],[-2.46,side*3.24,1.70],[-2.03,side*3.34,1.77]],azure);
      panel([[-3.00,side*.26,1.47],[-4.29,side*.26,1.44],[-4.59,side*1.41,1.43],[-4.03,side*1.39,1.44]],white);
      body([[-.77,.25],[-.57,.34],[.38,.34],[.61,.22]],side*1.49,.92,azure);
      body([[.60,.225],[.64,.195]],side*1.49,.92,navy);
      for(let i=0;i<13;i++) block(-2.45+i*.435,side*.587,1.27,.135,.045,.12,navy);
      block(3.38,side*.468,1.37,.41,.077,.18,navy);
      block(-.76,side*.45,.09,.41,.25,.39,iron);
    }
    panel([[-4.57,0,1.27],[-2.52,0,1.61],[-3.62,0,3.14],[-4.28,0,3.24]],azure);
    panel([[-3.55,.006,2.21],[-3.83,.006,2.67],[-4.50,.006,2.47],[-4.47,.006,2.13]],coral);
    block(3.02,0,.09,.22,.21,.51,iron);
  }
  function portLiner(mesh,cx,cy,w,d,variant) {
    const heading=portLiners[variant].heading ?? 0;
    const [length,beamWidth]=heading?[d,w]:[w,d];
    const livery=variant?emerald:navy, safety=mat([234,122,61]), timber=mat([193,158,114],"pavers");
    const window=mat([69,119,137]), water=mat([63,175,177]), cream=mat([235,230,212]);
    const c=Math.cos(heading), s=Math.sin(heading);
    const at=(u,n,z)=>[cx+u*c-n*s,cy+u*s+n*c,z];
    const B=(u,n,z,w,d,h,m)=>box(mesh,...at(u,n,z),w,d,h,m,1,heading);
    const outline=[[-.49,-.24],[-.44,-.43],[-.30,-.485],[.27,-.485],[.37,-.413],
      [.45,-.248],[.493,0],[.45,.248],[.37,.413],[.27,.485],[-.30,.485],[-.44,.43],[-.49,.24]];
    const hullHeight=variant?1.88:1.66;
    for(let i=0;i<outline.length;i++) {
      const [u,n]=outline[i],[v,m]=outline[(i+1)%outline.length];
      let last=.86,z0=.021;
      for(const [scale,z,material] of [[.94,.32,coral],[.982,.56,livery],[1,hullHeight,cream]]) {
        surface(mesh,[at(u*length*last,n*beamWidth*last,z0),at(v*length*last,m*beamWidth*last,z0),
          at(v*length*scale,m*beamWidth*scale,z),at(u*length*scale,n*beamWidth*scale,z)],material);
        last=scale;z0=z;
      }
      const start=at(u*length,n*beamWidth,hullHeight), end=at(v*length,m*beamWidth,hullHeight);
      surface(mesh,[at(0,0,hullHeight),start,end,end],timber);
      beam(mesh,[start[0],start[1],start[2]+.16],[end[0],end[1],end[2]+.16],.026,cream);
    }
    for(const side of [-1,1]) for(let i=0;i<19;i++)
      B(-length*.28+i*length*.030,side*beamWidth*.483,.96,.14,.025,.15,livery);
    const decks=variant?5:4, rise=.59;
    for(let i=0;i<decks;i++) {
      const z=hullHeight+i*rise, w=length*(.71-i*.028), d=beamWidth*(.86-i*.043);
      const u=-length*(.032+i*.012);
      B(u,0,z,w,d,.115,cream);
      B(u,0,z+.113,w-.13,d-.12,.34,window);
      B(u,0,z+.46,w,d,.13,cream);
      for(const side of [-1,1]) {
        const edge=side*(d/2+.012);
        B(u,edge,z+.17,w-.20,.041,.071,i===0?livery:glint);
        for(let x=u-w/2+.25;x<u+w/2-.13;x+=.64)
          B(x,edge,z+.14,.052,.049,.33,cream);
      }
    }
    for(const side of [-1,1]) for(let i=0;i<6;i++) {
      const u=length*(-.256+i*.086), n=side*beamWidth*.459;
      B(u,n,hullHeight+.90,length*.052,.52,.24,safety);
      B(u,n,hullHeight+1.14,length*.046,.40,.09,white);
      for(const t of [-.18,.18]) B(u+t,n,hullHeight+1.23,.062,.43,.06,iron);
    }
    const top=hullHeight+decks*rise;
    B(-length*.07,0,top,length*.53,beamWidth*.71,.071,timber);
    B(length*.213,0,top,length*.157,beamWidth*.67,.44,navy);
    B(length*.219,0,top+.44,length*.17,beamWidth*.73,.096,cream);
    for(const side of [-1,1]) for(const offset of [-.21,.21])
      lathe(mesh,...at(length*.22+offset,side*beamWidth*.21,top+.54),
        [[0,.19],[.17,.22],[.34,.14],[.40,.035]],12,white);
    B(-length*.025,0,top+.075,length*.164,beamWidth*.40,.09,white);
    B(-length*.025,0,top+.168,length*.144,beamWidth*.31,.035,water);
    for(const side of [-1,1]) for(let i=0;i<8;i++)
      B(length*(-.105+i*.022),side*beamWidth*.284,top+.08,.26,.13,.064,i%2?white:azure);
    B(-length*.238,0,top+.09,length*.113,beamWidth*.26,.44,livery);
    B(-length*.241,0,top+.53,length*.111,beamWidth*.25,.29,safety);
    B(-length*.251,0,top+.821,length*.09,beamWidth*.25,.16,iron);
    for(const side of [-1,1]) B(-length*.254,side*beamWidth*.092,top+.98,.23,.23,.18,navy);
    B(length*.235,0,top+.54,.09,.09,.73,zinc);
    B(length*.235,0,top+1.18,.60,.11,.052,white);
    if(variant) {
      const aft=-length*.318;
      B(aft,0,top+.09,length*.109,beamWidth*.482,.055,emerald);
      B(aft,0,top+.147,.053,beamWidth*.464,.014,white);
      for(const side of [-1,1]) {
        B(aft,side*beamWidth*.23,top+.147,length*.106,.048,.019,white);
        B(aft-length*.053,side*beamWidth*.107,top+.14,.047,beamWidth*.22,.018,white);
      }
    } else {
      B(-length*.35,0,hullHeight+1.01,length*.15,beamWidth*.58,.088,timber);
      for(const side of [-1,1]) for(let i=0;i<3;i++)
        B(-length*.37+i*.68,side*beamWidth*.22,hullHeight+1.18,.33,.36,.051,i%2?white:gold);
    }
    if(heading) {
      const stern=-length/2;
      for(const side of [-1,1]) beam(mesh,at(stern+.38,side*1.20,hullHeight+.02),
        at(stern-1.1,side*2.4,.24),.026,wood);
      const gangway=[at(stern-1.0,-3.33,.14),at(stern-1.0,-2.53,.14),
        at(stern+.52,-.98,hullHeight-.06),at(stern+.52,-1.78,hullHeight-.06)];
      both(mesh,gangway,zinc);
      for(const [a,b] of [[0,3],[1,2]]) {
        beam(mesh,[...gangway[a].slice(0,2),gangway[a][2]+.36],
          [...gangway[b].slice(0,2),gangway[b][2]+.36],.035,navy);
      }
      return;
    }
    for(const end of [-1,1]) for(const offset of [0,.52]) {
      beam(mesh,at(end*length*.37,-beamWidth*.35,hullHeight+.02),
        at(end*length*.39+offset,-beamWidth/2-1.38,.24),.026,wood);
    }
    const quay=-beamWidth/2-1.26, door=-beamWidth*.456;
    both(mesh,[at(-.41,quay,.14),at(.41,quay,.14),
      at(.41,door,hullHeight-.06),at(-.41,door,hullHeight-.06)],zinc);
    for(const side of [-1,1]) beam(mesh,at(side*.41,quay,.53),
      at(side*.41,door,hullHeight+.32),.035,navy);
  }
  return {draw,touchups,plane,cityPort,portSites,portLiners};
})();
