"use strict";

// Every building and thing of ancient Pula that stands still. Moving parts are
// in pula-life.js; where each thing stands is pula-plan.js. Shapes come from
// pula-kit.js, so any of them can be turned and set on a terrace.
const PulaCity=(()=>{
  const {noise}=World;
  const {box,surface,lathe,sheet}=PulaKit;
  const {turn,right,prism}=PulaArena;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glow=color=>({color,texture:"fine",lit:true});
  const stone=mat([222,200,164],"ashlar"), pale=mat([240,224,192],"ashlar"), footing=mat([164,138,106],"ashlar");
  const marble=mat([250,242,224],"ashlar"), white=mat([255,248,232]), travertine=mat([206,182,146],"ashlar");
  const brickwork=mat([190,108,74],"ashlar"), brickDark=mat([152,82,58],"ashlar");
  const plaster=[mat([232,184,126],"stucco"),mat([218,146,104],"stucco"),mat([240,210,154],"stucco"),
    mat([198,112,84],"stucco"),mat([226,202,170],"stucco")];
  const tiles=[mat([196,94,54],"pantile"),mat([176,80,50],"pantile"),mat([212,112,62],"pantile")];
  const timber=mat([134,88,54]), timberDark=mat([88,56,38]), rope=mat([180,152,108]);
  const iron=mat([78,82,92]), bronze=mat([166,124,64]), gold=mat([242,194,88]);
  const dark=mat([58,46,46]), soot=mat([70,58,54],"earth");
  const red=mat([188,52,44]), blue=mat([42,92,164]), saffron=mat([236,176,46]), green=mat([58,130,92]),
    purple=mat([118,52,118]), cream=mat([238,228,202]);
  const dyes=[red,blue,saffron,green,purple];
  const water=mat([52,120,140],"adriatic"), deep=mat([38,92,120],"adriatic");
  const terracotta=mat([206,110,62]), clay=mat([166,104,74]);
  const leaves=[mat([74,112,66],"grass"),mat([96,134,74],"grass"),mat([58,94,62],"grass")];
  const ember=glow([255,124,36]), flame=glow([255,206,96]), windowLight=glow([255,190,96]);
  const flesh=mat([222,168,126]), statueStone=mat([238,232,218]), statueBronze=mat([104,128,112]);

  const soil=mat([142,104,72],"earth"), grape=mat([150,172,74]);
  // ---- pieces of building --------------------------------------------------------
  function column(mesh,x,y,z,h,r,shaft=marble) {
    box(mesh,x,y,z,r*2.9,r*2.9,h*.035,pale);
    lathe(mesh,x,y,z+h*.035,[[0,r*1.35],[h*.035,r*1.15],[h*.06,r]],8,white);
    lathe(mesh,x,y,z+h*.095,[[0,r],[h*.36,r*1.02],[h*.76,r*.86]],10,shaft,.15);
    // A leafy capital: two flaring rings under a square slab.
    lathe(mesh,x,y,z+h*.855,[[0,r*.95],[h*.04,r*1.3],[h*.05,r*1.05],[h*.09,r*1.55]],8,white);
    box(mesh,x,y,z+h*.945,r*3.2,r*3.2,h*.055,pale);
  }
  // A gabled roof over a rectangle, ridge along x or y, with filled gable ends.
  function gable(mesh,x0,y0,x1,y1,z,high,tile,end,along=x1-x0>=y1-y0?"x":"y") {
    const mx=(x0+x1)/2, my=(y0+y1)/2;
    if(along==="x") {
      surface(mesh,[[x0,y0,z],[x1,y0,z],[x1,my,z+high],[x0,my,z+high]],tile);
      surface(mesh,[[x0,my,z+high],[x1,my,z+high],[x1,y1,z],[x0,y1,z]],tile);
      surface(mesh,[[x1,y0,z],[x1,y1,z],[x1,my,z+high],[x1,my,z+high]],end);
      box(mesh,mx,my,z+high-.04,x1-x0+.04,.18,.1,tiles[1]);
    } else {
      surface(mesh,[[x0,y0,z],[mx,y0,z+high],[mx,y1,z+high],[x0,y1,z]],tile);
      surface(mesh,[[mx,y0,z+high],[x1,y0,z],[x1,y1,z],[mx,y1,z+high]],tile);
      surface(mesh,[[x1,y1,z],[x0,y1,z],[mx,y1,z+high],[mx,y1,z+high]],end);
      box(mesh,mx,my,z+high-.04,.18,y1-y0+.04,.1,tiles[1]);
    }
  }
  // A window or door on a face: "y" (south), "x" (east), "-y" or "-x". Faces
  // turned away from the camera drop out by themselves.
  function opening(mesh,face,at,u,z,w,h,lit=false,frame=pale) {
    if(face==="-y") {
      box(mesh,u,at-.015,z,w,.05,h,lit?windowLight:dark);
      box(mesh,u,at-.05,z+h,w+.18,.1,.1,frame);
    } else if(face==="-x") {
      box(mesh,at-.015,u,z,.05,w,h,lit?windowLight:dark);
      box(mesh,at-.05,u,z+h,.1,w+.18,.1,frame);
    } else if(face==="y") {
      box(mesh,u,at+.015,z,w,.05,h,lit?windowLight:dark);
      box(mesh,u,at+.05,z+h,w+.18,.1,.1,frame);
    } else {
      box(mesh,at+.015,u,z,.05,w,h,lit?windowLight:dark);
      box(mesh,at+.05,u,z+h,.1,w+.18,.1,frame);
    }
  }
  function amphora(mesh,x,y,z=.05,size=1,material=terracotta) {
    const s=size;
    lathe(mesh,x,y,z,[[0,.05*s],[.12*s,.14*s],[.36*s,.17*s],[.52*s,.1*s],[.6*s,.055*s],[.72*s,.075*s]],8,material);
    box(mesh,x-.1*s,y,z+.46*s,.04*s,.05*s,.22*s,material);
    box(mesh,x+.1*s,y,z+.46*s,.04*s,.05*s,.22*s,material);
  }
  function pot(mesh,x,y,z,size=1,material=terracotta) {
    lathe(mesh,x,y,z,[[0,.1*size],[.1*size,.18*size],[.22*size,.16*size],[.28*size,.11*size],[.32*size,.13*size]],8,material);
  }
  // A carved figure: statues of gods, emperors and worthies.
  function figure(mesh,x,y,z,size,material,pose=0) {
    const k=size;
    box(mesh,x,y,z,.3*k,.22*k,.62*k,material,1,turn);
    box(mesh,...right(x,y,-.1*k),z+.05*k,.16*k,.28*k,.62*k,material,1,turn);
    box(mesh,x,y,z+.6*k,.38*k,.24*k,.42*k,material,1,turn);
    for(const side of [-1,1]) {
      const up=pose===1 && side>0;
      box(mesh,...right(x,y,side*.25*k),z+(up?.92:.58)*k,.1*k,.11*k,(up?.56:.42)*k,material,1,turn);
    }
    box(mesh,x,y,z+1.02*k,.22*k,.2*k,.23*k,material,1,turn);
    if(pose===2) box(mesh,...right(x,y,.3*k),z,.07*k,.07*k,1.55*k,bronze,1,turn);
    if(pose===1) box(mesh,...right(x,y,.25*k),z+1.48*k,.14*k,.14*k,.1*k,gold,1,turn);
  }

  // ---- the Forum ---------------------------------------------------------------
  // The Temple of Augustus: a high podium, steps between cheek walls, six
  // Corinthian columns, a frieze and a pediment with a round shield.
  function temple(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, front=y+d, podium=1.25, high=3.3;
    box(mesh,cx,y+(d-2.6)/2,0,w-.3,d-2.6,podium,stone);
    box(mesh,cx,y+(d-2.6)/2,podium-.14,w-.06,d-2.36,.16,pale);
    box(mesh,cx,y+(d-2.6)/2,0,w-.06,d-2.36,.18,footing);
    for(const side of [-1,1]) {
      box(mesh,cx+side*(w/2-1.15),front-1.3,0,2,2.6,podium,stone);
      box(mesh,cx+side*(w/2-1.15),front-1.3,podium,2.16,2.76,.14,pale);
    }
    for(let k=0;k<7;k++) box(mesh,cx,front-2.6+(k+.5)*.36,0,w-4.5,.38,podium*(1-k/7),k%2?pale:marble);
    // The closed room of the god behind the porch.
    const back=y+.45, wall=y+d-5.2;
    box(mesh,cx,(back+wall)/2,podium,w-1.9,wall-back,high,stone);
    opening(mesh,"y",wall,cx,podium,1.3,2.35,false,gold);
    for(const side of [-1,1]) for(const k of [1,2]) {
      const px=cx+side*(w/2-1.3);
      column(mesh,px,wall+(front-2.9-wall)*k/2,podium,high,.23);
    }
    for(const k of [-1.5,-.5,.5,1.5]) column(mesh,cx+k*(w-2.6)/3,front-2.9,podium,high,.27);
    for(const k of [0,1,2]) column(mesh,x+w-1.3,back+.6+k*1.4,podium,high,.2);
    // Architrave, carved frieze and cornice.
    const top=podium+high, mid=(back+front-2.6)/2, deep=front-2.6-back;
    box(mesh,cx,mid,top,w-1.8,deep,.28,marble);
    box(mesh,cx,mid,top+.28,w-1.9,deep-.1,.4,travertine);
    for(let k=-10;k<=10;k++) box(mesh,cx+k*.36,front-2.62,top+.36,.18,.06,.24,k%2?gold:marble);
    box(mesh,cx,mid,top+.68,w-1.4,deep+.4,.2,white);
    const eave=top+.88;
    gable(mesh,x+.6,back-.3,x+w-.6,front-2.34,eave,1.55,tiles[variant],travertine,"y");
    // The raking cornice and the shield in the triangle.
    for(let k=0;k<14;k++) {
      const u=(k+.5)/14*2-1, px=cx+u*(w/2-.6);
      box(mesh,px,front-2.34,eave+1.55*(1-Math.abs(u))-.02,(w-1.2)/14+.03,.14,.14,white);
    }
    lathe(mesh,cx,front-2.3,eave+.34,[[0,.04],[.12,.3],[.32,.34],[.52,.28],[.62,.06]],10,gold,0,.3);
    for(const px of [x+.9,cx,x+w-.9]) figure(mesh,px,front-2.5,eave+(px===cx?1.6:.25),.75,statueBronze,px===cx?1:2);
    // An altar at the foot of the steps.
    box(mesh,x+1,front-.2,0,.9,.7,.8,marble);
    box(mesh,x+1,front-.2,.8,1.05,.85,.14,pale);
    box(mesh,x+1,front-.2,.94,.4,.3,.14,ember);
  }
  function forumFountain(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    lathe(mesh,cx,cy,0,[[0,2],[.22,2],[.24,1.9],[.62,1.9],[.64,1.66]],12,pale);
    lathe(mesh,cx,cy,.65,[[0,1.6],[.01,.4]],12,water);
    lathe(mesh,cx,cy,.55,[[0,.42],[.5,.22],[1.05,.2],[1.2,.75],[1.34,.8]],10,marble);
    lathe(mesh,cx,cy,1.9,[[0,.74],[.01,.12]],10,water);
    lathe(mesh,cx,cy,1.85,[[0,.14],[.55,.1],[.6,.34],[.7,.36]],8,marble);
    lathe(mesh,cx,cy,2.55,[[0,.3],[.01,.06]],8,water);
    lathe(mesh,cx,cy,2.55,[[0,.07],[.4,.12],[.55,.02]],6,gold);
  }
  function plinth(mesh,cx,cy,w,d,h) {
    box(mesh,cx,cy,0,w+.35,d+.35,.18,footing);
    box(mesh,cx,cy,.18,w,d,h-.3,marble);
    box(mesh,cx,cy,h-.12,w+.25,d+.25,.14,pale);
    box(mesh,cx,cy+d/2+.02,h*.42,w*.62,.04,h*.24,travertine);
  }
  function emperorStatue(mesh,{x,y,w,d}) {
    plinth(mesh,x+w/2,y+d/2,2.2,1.5,1.6);
    figure(mesh,x+w/2,y+d/2,1.6,1.7,statueStone,1);
    box(mesh,...right(x+w/2,y+d/2,-.34),1.95,.5,.2,1.35,travertine,1,turn);
  }
  function statue(mesh,{x,y,w,d,variant}) {
    plinth(mesh,x+w/2,y+d/2,1.1,1.1,1.05);
    figure(mesh,x+w/2,y+d/2,1.05,1.15,variant%3===0?statueBronze:statueStone,variant%3);
  }
  function equestrian(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    plinth(mesh,cx,cy,2.5,1.5,1.5);
    const bronze2=statueBronze, at=(u,v)=>right(cx,cy,u).map((n,i)=>n+(i?.78:.626)*v);
    for(const [u,v,lift] of [[-.7,-.2,0],[-.7,.2,0],[.6,-.2,0],[.75,.2,.34]])
      box(mesh,...at(u,v),1.5+lift,.14,.14,.85-lift,bronze2,1,turn);
    box(mesh,cx,cy,2.3,1.7,.55,.6,bronze2,1,turn);
    box(mesh,...at(.82,0),2.75,.34,.34,.65,bronze2,1,turn);
    box(mesh,...at(1.05,0),3.2,.62,.3,.34,bronze2,1,turn);
    box(mesh,...at(-.95,0),2.3,.24,.16,.55,bronze2,1,turn);
    figure(mesh,cx,cy,2.55,.95,statueBronze,1);
  }
  function rostra(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w,d,1,travertine);
    box(mesh,cx,cy,1,w+.2,d+.2,.14,pale);
    // The bronze beaks of captured ships.
    for(let i=1;i<w;i+=1.4) {
      box(mesh,x+i,y+d+.14,.4,.3,.3,.22,bronze);
      box(mesh,x+i,y+d+.34,.46,.12,.2,.1,bronze);
    }
    for(const px of [x+.4,x+w-.4]) column(mesh,px,y+.5,1.14,2,.18);
    for(let i=0;i<5;i++) box(mesh,x+1+i*1.5,y+.3,1.14,.7,.12,.55,i%2?red:cream);
  }
  function goods(mesh,x,y,z,variant,n) {
    if(variant%4===0) for(let i=0;i<9;i++)
      box(mesh,x+(i%3-1)*.2,y+(Math.floor(i/3)-1)*.16,z,.17,.14,.15,[red,saffron,green][(i+n)%3]);
    else if(variant%4===1) for(let i=0;i<5;i++) box(mesh,x+(i-2)*.22,y,z,.18,.4,.08,i%2?mat([170,190,200]):mat([140,166,180]));
    else if(variant%4===2) for(let i=0;i<4;i++) pot(mesh,x+(i-1.5)*.3,y,z,.8,i%2?terracotta:clay);
    else for(let i=0;i<4;i++) box(mesh,x+(i-1.5)*.28,y,z,.24,.42,.14+.05*(i%2),dyes[(i+n)%5]);
  }
  function forumStall(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w-.2,d-.5,.62,timber);
    box(mesh,cx,cy,.62,w,d-.3,.09,timberDark);
    for(let i=0;i<3;i++) goods(mesh,x+.55+i*.95,cy,.72,variant+i,i);
    for(const px of [x+.08,x+w-.08]) box(mesh,px,y+.15,0,.1,.1,2,timberDark);
  }
  // The Arch of the Sergii: one arch between paired columns on tall pedestals,
  // winged Victories over it, an inscription and three statue bases on top.
  function archSergii(mesh,{x,y,d}) {
    const front=y+d, cy=y+d/2;
    for(const [left,n] of [[x,0],[x+7,1]]) {
      box(mesh,left+1.5,cy,0,2.9,d-.1,5.7,pale);
      box(mesh,left+1.5,cy,0,3.1,d+.1,.3,footing);
      box(mesh,left+1.5,cy,3.7,3.04,d+.04,.18,marble);
      box(mesh,left+1.5,front+.2,0,2.7,.75,1.5,stone);
      box(mesh,left+1.5,front+.2,1.5,2.9,.95,.18,marble);
      for(const u of [.65,2.35]) column(mesh,left+u,front+.3,1.68,3.9,.24);
      // The face towards the east.
      if(n) { column(mesh,left+3.1,y+.7,1.6,3.9,.2); opening(mesh,"x",left+2.95,cy,1.9,.9,1.3); }
      // A carved panel between the columns.
      box(mesh,left+1.5,front-.02,2.1,.7,.08,1.4,travertine);
      figure(mesh,left+1.5,front+.06,2.2,.8,statueStone,n?2:0);
    }
    for(let k=0;k<14;k++) {
      const u=(k+.5)/14*2-1, from=3.6+1.9*Math.sqrt(1-u*u);
      box(mesh,x+3+(k+.5)*4/14,cy,from,4/14+.015,d-.1,5.72-from,k%2?pale:marble);
    }
    box(mesh,x+5,front+.02,5.42,.42,.16,.42,gold);
    // Victories flying in the corners over the arch.
    for(const side of [-1,1]) {
      const px=x+5+side*1.75;
      box(mesh,px,front,4.75,.34,.14,.55,gold);
      box(mesh,px+side*.3,front,5.05,.55,.1,.2,gold);
      box(mesh,px-side*.28,front,4.6,.4,.1,.14,gold);
      box(mesh,px,front,5.3,.18,.14,.18,gold);
    }
    box(mesh,x+5,cy+.1,5.72,10.3,d+.55,.22,marble);
    box(mesh,x+5,cy,5.94,10.1,d+.35,.34,travertine);
    for(let k=-20;k<=20;k++) if(k%5) box(mesh,x+5+k*.23,front+.2,6.02,.11,.05,.19,dark);
    box(mesh,x+5,cy+.1,6.28,10.4,d+.6,.2,white);
    // The attic with its three inscribed bases.
    box(mesh,x+5,cy,6.48,10,d,.55,stone);
    for(const [u,w] of [[1.7,2.4],[5,2.6],[8.3,2.4]]) {
      box(mesh,x+u,cy,7.03,w,d-.4,1,pale);
      box(mesh,x+u,cy,8.03,w+.2,d-.2,.14,marble);
      for(let row=0;row<2;row++) for(let k=-3;k<=3;k++)
        box(mesh,x+u+k*.25,y+d-.18,7.28+row*.36,.13,.05,.15,dark);
      figure(mesh,x+u,cy,8.17,1.05,statueBronze,u===5?1:2);
    }
  }

  // A working yard: a trodden floor patch, a low side wall and posts at the front.
  function yard(mesh,{x,y,w,d},patch,litter) {
    box(mesh,x+w/2,y+d*.45,.05,w*.78,d*.7,.012,patch);
    for(const px of [x+.16,x+w-.16]) {
      box(mesh,px,y+d*.34,0,.24,d*.55,.5,stone);
      box(mesh,px,y+d*.34,.5,.34,d*.55+.08,.09,pale);
      box(mesh,px,y+d-.35,0,.16,.16,1.55,timberDark);
      box(mesh,px,y+d-.35,1.55,.26,.26,.1,bronze);
    }
    for(let i=0;i<22;i++) {
      const px=x+.7+noise(i,x,61)*(w-1.4), py=y+2+noise(i,y,62)*(d-3);
      box(mesh,px,py,.06,.1+noise(i,3,63)*.14,.08+noise(i,4,63)*.1,.03,litter[i%litter.length]);
    }
  }
  const smithy=(mesh,o)=>{
    yard(mesh,o,soot,[iron,dark,bronze]);
    // A rack of finished tools against the side wall.
    for(let i=0;i<5;i++) {
      box(mesh,o.x+o.w-.4,o.y+1+i*.5,.55,.07,.12,.75,i%2?iron:timber);
      box(mesh,o.x+o.w-.4,o.y+1+i*.5,1.3,.1,.26,.14,iron);
    }
  };
  const pottery=(mesh,o)=>{
    yard(mesh,o,mat([176,112,76],"earth"),[terracotta,clay]);
    for(let i=0;i<14;i++) pot(mesh,o.x+1.2+i%7*.55,o.y+5.6+Math.floor(i/7)*.55,.06,.8+noise(i,1,71)*.3,i%3?terracotta:clay);
    for(let i=0;i<4;i++) amphora(mesh,o.x+o.w-1.1,o.y+1.4+i*.8,.05,1.15);
  };
  const bakery=(mesh,o)=>{
    yard(mesh,o,mat([210,188,152],"earth"),[cream,saffron]);
    for(let i=0;i<5;i++) {
      box(mesh,o.x+9.3+(i%2)*.55,o.y+1+Math.floor(i/2)*.6,.05,.5,.45,.55,cream);
      box(mesh,o.x+9.3+(i%2)*.55,o.y+1+Math.floor(i/2)*.6,.6,.2,.18,.14,rope);
    }
  };
  const glassworks=(mesh,o)=>{
    yard(mesh,o,soot,[blue,green,mat([150,220,220])]);
    for(let i=0;i<9;i++) pot(mesh,o.x+1+i*.5,o.y+6.2,.06,.7,[blue,green,saffron,mat([150,220,220])][i%4]);
  };
  const masonYard=(mesh,o)=>{
    yard(mesh,o,mat([196,182,160],"earth"),[marble,pale,travertine]);
    // A half-carved lion and a finished capital.
    box(mesh,o.x+17.5,o.y+7,0,1.6,.9,.5,travertine);
    box(mesh,o.x+17.5,o.y+7,.5,1.1,.6,.55,marble);
    box(mesh,o.x+18.2,o.y+7.1,.8,.55,.55,.62,marble);
    lathe(mesh,o.x+12,o.y+8,0,[[0,.3],[.25,.42],[.3,.3],[.62,.55]],8,white);
    box(mesh,o.x+12,o.y+8,.62,1.1,1.1,.14,marble);
  };
  const dyeWorks=(mesh,o)=>{
    yard(mesh,o,mat([158,118,108],"earth"),[red,blue,saffron,purple]);
    for(const [u,v,m] of [[2,6.4,red],[5.6,3,blue],[6.8,6.8,saffron]]) box(mesh,o.x+u,o.y+v,.064,.9,.6,.006,m);
  };
  const fullery=(mesh,o)=>{
    yard(mesh,o,mat([186,192,188],"earth"),[cream,marble]);
    for(let i=0;i<5;i++) box(mesh,o.x+9.4,o.y+2+i*.55,.05,.9,.5,.16+.1*(i%3),cream);
  };
  const winePress=(mesh,o)=>{
    yard(mesh,o,mat([150,108,104],"earth"),[purple,green]);
    for(let i=0;i<5;i++) {
      lathe(mesh,o.x+1+i*.62,o.y+7.6,.04,[[0,.2],[.22,.28],[.26,.29]],8,timber);
      box(mesh,o.x+1+i*.62,o.y+7.6,.3,.34,.34,.1,i%2?purple:green);
    }
  };
  function forge(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w-.3,d-.6,1,brickwork);
    box(mesh,cx,cy,1,w-.1,d-.4,.14,pale);
    box(mesh,cx-.3,cy,1.14,.9,.9,.12,ember);
    box(mesh,cx-.3,cy,1.26,.45,.45,.1,flame);
    // The hood and chimney.
    lathe(mesh,cx-.3,cy-.55,1.9,[[0,.95],[.8,.34],[2.1,.3],[2.3,.42]],6,brickDark);
    for(const px of [cx-1.1,cx+.5]) box(mesh,px,cy-.95,1.14,.16,.16,.9,iron);
    opening(mesh,"y",cy+d/2-.3,cx-.3,.18,.7,.5);
    box(mesh,cx-.3,cy+d/2-.26,.24,.4,.05,.24,ember);
    // Leather bellows.
    box(mesh,cx+1,cy+.1,.55,.6,.8,.3,timberDark);
    box(mesh,cx+1,cy+.1,.85,.68,.9,.1,timber);
  }
  function anvil(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5;
    box(mesh,cx,cy,0,.55,.55,.45,timberDark);
    box(mesh,cx,cy,.45,.3,.24,.2,iron);
    box(mesh,cx,cy,.65,.72,.32,.16,iron);
    box(mesh,cx+.46,cy,.69,.24,.16,.09,iron);
  }
  function quench(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w-.2,d-.3,.55,stone);
    box(mesh,cx,cy,.55,w-.45,d-.55,.02,water);
  }
  function kiln(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    lathe(mesh,cx,cy,0,[[0,1.45],[.6,1.45],[1.25,1.2],[1.8,.75],[2.05,.3],[2.06,.26]],12,brickwork);
    lathe(mesh,cx,cy,2.04,[[0,.3],[.45,.26],[.5,.32]],8,brickDark);
    box(mesh,cx,cy+1.4,0,.95,.2,.9,brickDark);
    box(mesh,cx,cy+1.5,.08,.6,.06,.55,ember);
    box(mesh,cx,cy+1.53,.08,.3,.05,.28,flame);
  }
  function potterWheel(mesh,{x,y}) {
    lathe(mesh,x+.5,y+.5,0,[[0,.34],[.14,.34],[.16,.1],[.6,.09]],10,timberDark);
  }
  function potShelf(mesh,{x,y,w,d}) {
    const cy=y+d/2;
    for(const px of [x+.12,x+w-.12]) box(mesh,px,cy,0,.14,.5,1.45,timberDark);
    for(const z of [.45,.95,1.45]) {
      box(mesh,x+w/2,cy,z,w-.1,.56,.08,timber);
      if(z<1.4) for(let i=.45;i<w-.2;i+=.55) pot(mesh,x+i,cy,z+.08,.75+noise(i*7,z*9,3)*.3,
        noise(i*11,z,4)>.6?clay:terracotta);
    }
  }
  function oven(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w-.2,d-.3,.7,stone);
    lathe(mesh,cx,cy-.1,.7,[[0,1.3],[.55,1.15],[.95,.75],[1.15,.2]],12,plaster[1]);
    box(mesh,cx,cy+1.14,.72,.85,.2,.6,brickDark);
    box(mesh,cx,cy+1.25,.74,.55,.05,.38,ember);
    box(mesh,cx-.5,cy-.6,1.55,.34,.34,1,brickDark);
  }
  // A Roman flour mill: an hourglass of grey stone on a round base.
  function millstone(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2, grey=mat([150,142,134],"ashlar");
    lathe(mesh,cx,cy,0,[[0,.85],[.45,.8],[.5,.66]],12,stone);
    lathe(mesh,cx,cy,.5,[[0,.56],[.55,.22],[.6,.2],[1.15,.55],[1.22,.55]],10,grey);
    lathe(mesh,cx,cy,1.72,[[0,.42],[.01,.1]],10,cream);
  }
  function breadTable(mesh,{x,y,w,d}) {
    box(mesh,x+w/2,y+d/2,0,w-.3,d-.4,.6,timber);
    box(mesh,x+w/2,y+d/2,.6,w-.1,d-.2,.1,cream);
    for(let i=0;i<10;i++) lathe(mesh,x+.45+(i%5)*.52,y+.35+Math.floor(i/5)*.34,.7,[[0,.17],[.07,.16],[.13,.07]],8,
      i%3?mat([214,150,76]):mat([190,122,62]));
  }
  function glassFurnace(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    lathe(mesh,cx,cy,0,[[0,1.35],[.95,1.3],[1.05,1.42],[1.2,1.42],[1.75,.9],[2.1,.28]],12,brickDark);
    for(const [u,v] of [[0,1.3],[1.05,.8],[-1.05,.8]]) {
      box(mesh,cx+u,cy+v,.45,.42,.18,.42,ember);
      box(mesh,cx+u,cy+v+.08,.55,.2,.06,.2,flame);
    }
    box(mesh,cx,cy,2.05,.3,.3,.6,iron);
  }
  function workTable(mesh,{x,y,w,d}) {
    box(mesh,x+w/2,y+d/2,0,w-.4,d-.4,.62,timberDark);
    box(mesh,x+w/2,y+d/2,.62,w-.15,d-.18,.08,timber);
    const glass=[blue,green,saffron,mat([160,226,226]),purple];
    for(let i=0;i<6;i++) lathe(mesh,x+.45+i*.42,y+.5,.7,[[0,.08],[.08,.14],[.2,.06],[.34,.09]],8,glass[i%5]);
  }
  // The stonemason's crane: a mast and jib. Its treadwheel and load move.
  function treadCrane(mesh,{x,y}) {
    const cx=x+1.5, cy=y+1.5;
    box(mesh,cx,cy,0,2.2,2,.24,timberDark);
    for(const dx of [-.62,.62]) box(mesh,cx+dx,cy-.45,.24,.2,.2,4.3,timber);
    box(mesh,cx,cy-.45,2.6,1.45,.14,.14,timberDark);
    box(mesh,cx,cy-.45,4.4,1.5,.3,.3,timberDark);
    for(let k=0;k<10;k++) box(mesh,cx+.28*k,cy-.45+.1*k,4.5+k*.1,.34,.18,.2,timber);
  }
  function stoneBlock(mesh,{x,y,w,d}) {
    box(mesh,x+w/2,y+d/2,0,w-.3,d-.3,.75,marble);
    box(mesh,x+w/2-.15,y+d/2,.75,w*.45,d*.45,.32,pale);
    box(mesh,x+w/2,y+d-.14,.34,w*.5,.03,.08,travertine);
  }
  function columnDrum(mesh,{x,y}) {
    lathe(mesh,x+.5,y+.5,0,[[0,.4],[.5,.4]],10,marble);
    box(mesh,x+.5,y+.5,.5,.16,.16,.03,travertine);
  }
  function dyeVat(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2;
    lathe(mesh,cx,cy,0,[[0,.82],[.6,.9],[.68,.8]],12,brickwork);
    lathe(mesh,cx,cy,.69,[[0,.7],[.01,.1]],12,[red,blue,saffron][variant]);
  }
  function clothLines(mesh,{x,y,w,d}) {
    for(const px of [x+.2,x+w-.2]) {
      box(mesh,px,y+d/2,0,.14,.14,2.15,timberDark);
      box(mesh,px,y+d/2,2.1,.3,.3,.08,bronze);
    }
    box(mesh,x+w/2,y+d/2,2.02,w-.3,.04,.04,rope);
  }
  function treadTub(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    lathe(mesh,cx,cy,0,[[0,.78],[.5,.86],[.56,.74]],12,stone);
    lathe(mesh,cx,cy,.57,[[0,.68],[.01,.1]],12,mat([186,212,214],"adriatic"));
  }
  function press(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w-.4,d-.8,.4,stone);
    lathe(mesh,cx-.3,cy,.4,[[0,.65],[.45,.65]],10,timber);
    for(const dy of [-.55,.55]) box(mesh,cx-.3,cy+dy,.4,.18,.18,1.9,timberDark);
    box(mesh,cx-.3,cy,2.2,.3,1.4,.24,timberDark);
    box(mesh,cx-.3,cy,.85,.22,.22,1.4,iron);
    box(mesh,cx+.5,cy,1.1,2,.24,.2,timber);
    box(mesh,cx+1.3,cy,.35,.55,.55,.55,travertine);
    box(mesh,cx+1.3,cy,.9,.04,.04,.25,rope);
  }
  function treadVat(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    for(const [u,v,a,b] of [[0,-1.2,w-.2,.25],[0,1.2,w-.2,.25],[-1.2,0,.25,d-.4],[1.2,0,.25,d-.4]])
      box(mesh,cx+u,cy+v,0,a,b,.62,stone);
    box(mesh,cx,cy,0,w-.5,d-.5,.38,mat([108,40,90]));
    for(let i=0;i<30;i++) box(mesh,cx-1+noise(i,1,81)*2,cy-1+noise(i,2,81)*2,.38,.2,.2,.1,i%4?purple:green);
  }
  function amphorae(mesh,{x,y,w,d}) {
    for(let i=0;i<w*2;i++) for(let j=0;j<d*2-1;j++) {
      const n=noise(x+i,y+j,91);
      amphora(mesh,x+.35+i*.46,y+.4+j*.46,0,.95+n*.25,n>.7?clay:terracotta);
    }
  }
  function fishStall(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy+.2,0,w-.3,d-.8,.58,stone);
    box(mesh,cx,cy+.2,.58,w-.1,d-.6,.08,marble);
    for(let i=0;i<2;i++) goods(mesh,x+.8+i*1.3,cy+.2,.68,i?variant+1:1,i);
    for(const px of [x+.12,x+w-.12]) box(mesh,px,y+.2,0,.12,.12,1.95,timberDark);
    for(let i=0;i<3;i++) {
      lathe(mesh,x+.6+i*.8,y+d-.1,0,[[0,.18],[.3,.26],[.34,.27]],8,rope);
      box(mesh,x+.6+i*.8,y+d-.1,.34,.32,.2,.07,i%2?mat([150,176,188]):red);
    }
  }
  // Long vaulted warehouses with wide doors to the quay.
  function horreum(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2, front=y+d, h=1.45;
    box(mesh,cx,cy,0,w-.1,d-.2,h,variant%2?brickwork:stone);
    box(mesh,cx,cy,h,w,d-.1,.12,pale);
    const thirds=3;
    for(let i=0;i<thirds;i++) {
      const x0=x+i*w/thirds, x1=x+(i+1)*w/thirds;
      gable(mesh,x0+.02,y,x1-.02,front,h+.12,.7,tiles[(i+variant)%3],variant%2?brickDark:travertine,"y");
      opening(mesh,"y",front-.1,(x0+x1)/2,0,1.5,1.05,false,timber);
      box(mesh,(x0+x1)/2,front-.07,.55,1.5,.05,.08,iron);
      box(mesh,x0+.1,front-.02,0,.3,.14,h,travertine);
    }
    opening(mesh,"x",x+w-.05,cy,.4,.8,.7);
  }
  // A hull on the stocks: keel, ribs and the first planks.
  function slipway(mesh,{x,y,w,d}) {
    const cx=x+w/2;
    for(let j=0;j<d;j+=1) box(mesh,cx,y+j+.5,0,w-1,.3,.14,timberDark);
    box(mesh,cx,y+d/2,.3,.3,d-.4,.3,timber);
    for(let j=0;j<7;j++) {
      const py=y+.6+j*.95, k=1-((j-3)/4)**2, half=1+1.7*k;
      for(const side of [-1,1]) {
        box(mesh,cx+side*half*.45,py,.5,half*.9,.16,.16,timber);
        box(mesh,cx+side*half*.92,py,.55,.18,.18,.55+.55*k,timber);
        box(mesh,cx+side*half,py,1+.55*k,.18,.18,.4,timber);
      }
    }
    for(const [z,in_] of [[.55,.55],[.82,.85]]) for(const side of [-1,1]) for(let j=0;j<6;j++) {
      const k=1-((j+.5-3)/4)**2;
      box(mesh,cx+side*(1+1.7*k)*in_,y+.6+j*.95+.48,z,.16,.98,.24,j%2?timber:mat([172,122,76]));
    }
    // The curled stern post.
    box(mesh,cx,y+.35,.3,.26,.26,2,timber);
    box(mesh,cx,y+.6,2.2,.24,.5,.22,timber);
    for(const px of [x+.3,x+w-.3]) for(const py of [y+1,y+4,y+6]) box(mesh,px,py,0,.14,.14,1.9,timberDark);
    for(const px of [x+.3,x+w-.3]) box(mesh,px,y+3.5,1.7,.3,5.2,.08,timber);
  }
  function timberStack(mesh,{x,y,w,d}) {
    for(let layer=0;layer<3;layer++) for(let i=0;i<4-layer;i++)
      box(mesh,x+w/2,y+.35+i*.4+layer*.2,layer*.24,w-.2,.34,.22,i%2?timber:mat([174,124,78]));
  }
  function cargo(mesh,{x,y,w,d}) {
    box(mesh,x+.55,y+.55,0,.85,.85,.75,timber);
    box(mesh,x+.55,y+.55,.75,.92,.92,.07,timberDark);
    lathe(mesh,x+1.5,y+.6,0,[[0,.3],[.4,.4],[.8,.3]],9,timberDark);
    box(mesh,x+.8,y+1.45,0,.75,.55,.42,cream);
    box(mesh,x+1.45,y+1.4,0,.55,.55,.55,timber);
    box(mesh,x+.55,y+.55,.82,.55,.55,.48,timberDark);
  }
  function portCrane(mesh,{x,y}) {
    const cx=x+1.5, cy=y+1.5;
    box(mesh,cx,cy,0,2,2,.3,stone);
    box(mesh,cx,cy,.3,.45,.45,3.3,timber);
    for(let k=0;k<12;k++) box(mesh,cx,cy+.25*k,3.3+k*.11,.3,.3,.3,k%2?timber:timberDark);
    box(mesh,cx,cy-.7,3,.7,.7,.5,travertine);
    for(let k=0;k<6;k++) box(mesh,cx,cy-.6+.22*k,3.45+k*.1,.08,.1,.08,rope);
  }
  function lighthouse(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,-.3,w+.4,d+.4,.75,footing);
    box(mesh,cx,cy,.45,w-.4,d-.4,2.9,pale);
    box(mesh,cx,cy,3.35,w-.2,d-.2,.22,marble);
    lathe(mesh,cx,cy,3.57,[[0,1.45],[2.5,1.2]],8,stone,Math.PI/8);
    lathe(mesh,cx,cy,6.07,[[0,1.45],[.2,1.45]],8,marble,Math.PI/8);
    lathe(mesh,cx,cy,6.27,[[0,.82],[1.5,.74]],10,brickwork);
    lathe(mesh,cx,cy,7.77,[[0,.95],[.18,.95]],10,marble);
    for(const a of [.3,1.2,2.1]) box(mesh,cx+Math.cos(a)*.66,cy+Math.sin(a)*.66,7.95,.14,.14,.9,iron);
    box(mesh,cx,cy,7.95,.75,.75,.2,ember);
    box(mesh,cx,cy,8.15,.4,.4,.4,flame);
    for(const a of [3.6,4.8,5.6]) box(mesh,cx+Math.cos(a)*.66,cy+Math.sin(a)*.66,7.95,.14,.14,.9,iron);
    lathe(mesh,cx,cy,8.85,[[0,.95],[.4,.6],[.75,.08]],10,bronze);
    opening(mesh,"y",y+d-.2,cx,.45,.8,1.3);
    for(const z of [1.9,4.4]) { opening(mesh,"y",cy+(z>3?1.26:1.8),cx,z,.34,.5,true); opening(mesh,"x",cx+(z>3?1.26:1.8),cy,z,.34,.5,true); }
  }

  function bathPool(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    for(const [u,v,a,b] of [[0,-d/2+.5,w,1],[0,d/2-.5,w,1],[-w/2+.5,0,1,d-2],[w/2-.5,0,1,d-2]]) {
      box(mesh,cx+u,cy+v,0,a,b,.32,marble);
    }
    box(mesh,cx,cy,.05,w-2,d-2,.09,mat([68,162,168],"adriatic"));
    for(let i=0;i<3;i++) box(mesh,x+1.2+i*.3,cy,.14,.3,2.4,.16-i*.05,pale);
    for(const [px,py] of [[x+1.2,y+1.2],[x+w-1.2,y+1.2]]) {
      box(mesh,px,py,.32,.5,.5,.3,marble);
      figure(mesh,px,py,.62,.6,statueStone,1);
    }
  }
  function ludus(mesh,{x,y,w,d}) {
    box(mesh,x+w/2,y+d/2,.05,w-2,d-2,.012,mat([206,170,118],"earth"));
    lathe(mesh,x+w/2+.5,y+d/2+.4,.064,[[0,3.6],[.004,3.5]],20,mat([160,116,80],"earth"));
    lathe(mesh,x+w/2+.5,y+d/2+.4,.07,[[0,3.3],[.004,3.2]],20,mat([206,170,118],"earth"));
    for(let i=2;i<w-1;i+=2.4) column(mesh,x+i,y+1.4,0,1.55,.16,mat([196,90,70]));
    box(mesh,x+w/2,y+1.2,1.55,w-.5,1.4,.16,tiles[0]);
  }
  function palus(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5;
    box(mesh,cx,cy,0,.3,.3,1.35,timber);
    box(mesh,cx,cy,.75,.42,.36,.4,rope);
    box(mesh,cx,cy,1.35,.38,.38,.1,timberDark);
  }
  function weaponRack(mesh,{x,y,w,d}) {
    const cy=y+d/2;
    for(const px of [x+.15,x+w-.15]) box(mesh,px,cy,0,.12,.4,1,timberDark);
    box(mesh,x+w/2,cy,.9,w,.14,.1,timber);
    for(let i=0;i<5;i++) {
      const px=x+.45+i*.5;
      if(i%2) { box(mesh,px,cy+.1,.1,.44,.08,.8,red); box(mesh,px,cy+.16,.42,.14,.05,.16,gold); }
      else { box(mesh,px,cy+.1,.1,.07,.07,1.35,timber); box(mesh,px,cy+.1,1.45,.1,.05,.24,iron); }
    }
  }
  function nymphaeum(mesh,{x,y,w,d}) {
    const cx=x+w/2, back=y+1;
    box(mesh,cx,back,0,w,1.4,3.3,stone);
    box(mesh,cx,back,3.3,w+.3,1.7,.24,marble);
    gable(mesh,cx-1.9,back-.7,cx+1.9,back+.9,3.54,.9,tiles[0],marble,"y");
    for(const u of [-2.6,0,2.6]) {
      opening(mesh,"y",back+.68,cx+u,.9,1.25,1.7,false,marble);
      figure(mesh,cx+u,back+.82,.9,u?.85:1.05,statueStone,u?0:1);
    }
    for(const u of [-3.7,-1.3,1.3,3.7]) column(mesh,cx+u,back+1,0,3.3,.2);
    // The basin.
    for(const [u,v,a,b] of [[0,d-.25,w,.5],[-w/2+.25,d/2+.75,.5,d-1.5],[w/2-.25,d/2+.75,.5,d-1.5]])
      box(mesh,x+w/2+u,y+v,0,a,b,.6,pale);
    box(mesh,cx,y+1.7+(d-2.2)/2,0,w-1,d-2.2,.42,water);
  }
  // The room behind a workshop: its front, with door and shutters, faces south.
  function workshopHouse(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, front=y+d, h=2.2;
    const wall=plaster[variant%plaster.length];
    box(mesh,cx,y+d/2,0,w-.1,d-.1,h,wall);
    box(mesh,cx,y+d/2,0,w,d,.2,footing);
    box(mesh,cx,y+d/2,h,w+.05,d+.05,.12,pale);
    gable(mesh,x-.05,y-.05,x+w+.05,front+.25,h+.12,.8,tiles[variant%3],wall,"x");
    for(let i=1.3;i<w-.5;i+=2.6) {
      opening(mesh,"y",front-.05,x+i,0,1,1.35,noise(x,i,9)>.45);
      opening(mesh,"y",front-.05,x+i,1.62,.5,.36);
    }
    // A painted sign over the middle door.
    box(mesh,cx,front+.04,1.42,1.5,.06,.34,timberDark);
    box(mesh,cx,front+.08,1.48,1.2,.04,.2,dyes[variant%5]);
    for(let k=0;k<3;k++) box(mesh,cx-.35+k*.35,front+.11,1.52,.18,.03,.12,gold);
    opening(mesh,"x",x+w-.05,y+d/2,.6,.7,.7);
  }
  // ---- walls and gates -------------------------------------------------------------
  // A short length of the town wall. Those towards the camera stand lower.
  function rampart(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2, h=variant?2.7:1.6;
    box(mesh,cx,cy,0,w,d,h,stone);
    box(mesh,cx,cy,0,w+.04,d+.22,.3,footing);
    box(mesh,cx,cy,h,w+.04,d+.18,.16,pale);
    for(let i=.45;i<w-.3;i+=1.05) for(const side of [-1,1])
      box(mesh,x+i+.2,cy+side*(d/2-.08),h+.16,.55,.3,.34,pale);
    if(noise(x*7,y*7,5)>.72) box(mesh,cx,y+d+.02,h*.35,.7,.1,h*.65,leaves[1]);
  }
  function wallTower(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2, h=variant?3.9:2.4;
    lathe(mesh,cx,cy,0,[[0,2.05],[.4,2.05],[.42,1.8],[h,1.8]],8,stone,Math.PI/8);
    lathe(mesh,cx,cy,h,[[0,1.98],[.2,1.98]],8,pale,Math.PI/8);
    lathe(mesh,cx,cy,h+.2,[[0,1.9],[.45,1.28],[1.15,.1]],8,tiles[0],Math.PI/8);
    lathe(mesh,cx,cy,h+1.35,[[0,.12],[.3,.16],[.55,.02]],6,bronze);
    opening(mesh,"y",cy+1.66,cx,h*.55,.3,.55);
    opening(mesh,"x",cx+1.66,cy,h*.55,.3,.55);
  }
  // The arch over a gate's way: voussoirs between x0 and x1.
  function vault(mesh,x0,x1,cy,d,spring,rise,top,first=pale,second=stone) {
    const slices=10, w=(x1-x0)/slices;
    for(let k=0;k<slices;k++) {
      const u=(k+.5)/slices*2-1, from=spring+rise*Math.sqrt(1-u*u);
      box(mesh,x0+(k+.5)*w,cy,from,w+.015,d,top-from,k%2?first:second);
    }
  }
  function gateArch(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    for(const px of [cx-2.8,cx+2.8]) {
      box(mesh,px,cy,0,1.3,d+.1,3.5,stone);
      box(mesh,px,cy,0,1.45,d+.25,.3,footing);
      column(mesh,px,y+d+.12,.3,2.9,.17);
      column(mesh,px,y-.12,.3,2.9,.17);
    }
    vault(mesh,cx-2.2,cx+2.2,cy,d,2.3,1.15,3.9);
    box(mesh,cx,cy,3.9,w+.2,d+.3,.2,marble);
    box(mesh,cx,cy,4.1,w-.4,d,.55,stone);
    for(let k=-6;k<=6;k++) box(mesh,cx+k*.34,y+d+.02,4.28,.18,.05,.2,dark);
    box(mesh,cx,cy,4.65,w,d+.2,.16,marble);
    for(const px of [cx-2.6,cx,cx+2.6]) {
      box(mesh,px,cy,4.81,.8,d*.6,.3,pale);
      figure(mesh,px,cy,5.11,px===cx?.85:.6,statueBronze,px===cx?2:0);
    }
  }
  // The Twin Gate: two arches in one front, facing out to the east.
  function portaGemina(mesh,{x,y,d}) {
    const front=y+d-.1;
    for(const [left,w] of [[x,1.2],[x+3,2],[x+6.8,1.2]]) {
      box(mesh,left+w/2,y+d/2,0,w,d,3.4,pale);
      column(mesh,left+w/2,front+.18,0,3.3,.2);
    }
    for(const left of [x+1.2,x+5]) vault(mesh,left,left+1.8,y+d/2,d,2.45,.8,3.4);
    box(mesh,x+4,y+d/2+.06,3.4,8.3,d+.3,.24,marble);
    box(mesh,x+4,y+d/2,3.64,8,d,.75,stone);
    for(let k=-9;k<=9;k++) box(mesh,x+4+k*.34,y+d+.02,3.9,.18,.05,.22,dark);
    box(mesh,x+4,y+d/2+.08,4.39,8.4,d+.36,.2,marble);
    for(const u of [.6,4,7.4]) lathe(mesh,x+u,y+d/2,4.59,[[0,.2],[.16,.28],[.4,.1],[.55,.16]],8,white);
  }
  // The Gate of Hercules, the plainest and oldest, with the hero's head and club.
  function portaHerculea(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    for(const px of [cx-2.8,cx+2.8]) {
      box(mesh,px,cy,0,1.3,d+.2,2.9,stone);
      box(mesh,px,cy,2.9,1.5,d+.4,.2,pale);
    }
    vault(mesh,cx-2.2,cx+2.2,cy,d,2.1,1.2,4.1,stone,travertine);
    box(mesh,cx,cy,4.1,w+.3,d+.2,.24,pale);
    // The head of Hercules on the keystone, and the club beside it.
    box(mesh,cx,y+d+.08,3.34,.6,.18,.6,travertine);
    for(const u of [-.13,.13]) box(mesh,cx+u,y+d+.18,3.66,.11,.05,.08,dark);
    box(mesh,cx,y+d+.19,3.42,.3,.05,.14,dark);
    box(mesh,cx+.62,y+d+.1,3.3,.16,.12,.72,footing);
    box(mesh,cx+.62,y+d+.12,3.86,.3,.16,.3,footing);
  }

  // ---- the Capitol -------------------------------------------------------------
  // The great temple on the summit: a high podium, a wide stair, six columns, a
  // gilded roof and bronze figures against the sky.
  function capitol(mesh,{x,y,w,d}) {
    const cx=x+w/2, front=y+d, podium=1.15, high=3.1;
    box(mesh,cx,y+(d-2.4)/2,0,w,d-2.4,podium,pale);
    box(mesh,cx,y+(d-2.4)/2,0,w+.24,d-2.16,.2,footing);
    box(mesh,cx,y+(d-2.4)/2,podium-.14,w+.2,d-2.2,.16,marble);
    for(const side of [-1,1]) {
      box(mesh,cx+side*(w/2-.75),front-1.2,0,1.5,2.4,podium,pale);
      box(mesh,cx+side*(w/2-.75),front-1.2,podium,1.66,2.56,.14,marble);
      lathe(mesh,cx+side*(w/2-.75),front-.7,podium+.14,[[0,.3],[.2,.18],[.5,.42],[.62,.44]],8,bronze);
      box(mesh,cx+side*(w/2-.75),front-.7,podium+.74,.34,.34,.14,ember);
    }
    for(let k=0;k<7;k++) box(mesh,cx,front-2.4+(k+.5)*.34,0,w-3,.36,podium*(1-k/7),k%2?pale:marble);
    const back=y+.5, wall=y+d-4.8;
    box(mesh,cx,(back+wall)/2,podium,w-1.6,wall-back,high,white);
    opening(mesh,"y",wall,cx,podium,1.6,2.4,false,gold);
    box(mesh,cx,wall+.04,podium,.08,.03,2.4,gold);
    for(const side of [-1,1]) {
      for(let k=0;k<4;k++) column(mesh,cx+side*(w/2-.6),back+.5+k*1.55,podium,high,.2);
      column(mesh,cx+side*(w/2-.6),front-4.2,podium,high,.24);
    }
    for(let k=0;k<6;k++) column(mesh,x+.6+k*(w-1.2)/5,front-2.75,podium,high,.26);
    const top=podium+high, mid=(back+front-2.4)/2, deep=front-2.4-back;
    box(mesh,cx,mid,top,w-.6,deep,.26,white);
    box(mesh,cx,mid,top+.26,w-.7,deep-.1,.34,travertine);
    for(let k=-11;k<=11;k++) box(mesh,cx+k*.34,front-2.42,top+.3,.17,.06,.24,k%2?gold:marble);
    box(mesh,cx,mid,top+.6,w-.2,deep+.4,.2,white);
    const eave=top+.8, rise_=1.4;
    gable(mesh,x-.05,back-.4,x+w+.05,front-2.1,eave,rise_,tiles[2],marble,"y");
    for(let k=0;k<16;k++) {
      const u=(k+.5)/16*2-1, px=cx+u*(w/2+.05);
      box(mesh,px,front-2.1,eave+rise_*(1-Math.abs(u))-.02,w/16+.05,.16,.15,gold);
    }
    lathe(mesh,cx,front-2.06,eave+.3,[[0,.05],[.12,.34],[.36,.4],[.58,.3],[.7,.07]],12,gold,0,.3);
    for(const px of [x+.3,x+w-.3]) figure(mesh,px,front-2.3,eave+.1,.8,statueBronze,1);
    // An eagle with spread wings on the ridge end.
    const top_=eave+rise_+.05;
    box(mesh,cx,front-2.2,top_,.3,.3,.45,gold);
    box(mesh,cx,front-2.2,top_+.45,.2,.2,.22,gold);
    for(const side of [-1,1]) {
      box(mesh,cx+side*.45,front-2.2,top_+.26,.62,.14,.16,gold);
      box(mesh,cx+side*.8,front-2.2,top_+.4,.3,.12,.16,gold);
    }
  }
  function altar(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w+.3,d+.3,.18,footing);
    box(mesh,cx,cy,.18,w-.4,d-.5,.75,marble);
    box(mesh,cx,cy,.93,w-.15,d-.25,.16,pale);
    box(mesh,cx,y+d-.22,.35,w-1,.05,.35,travertine);
    for(const side of [-1,1]) box(mesh,cx+side*(w/2-.28),cy,1.09,.3,d-.3,.2,marble);
    box(mesh,cx,cy,1.09,.7,.6,.14,ember);
    box(mesh,cx,cy,1.23,.36,.3,.12,flame);
  }
  // The long hall of the law courts along the south side of the Forum.
  function basilica(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2, h=1.75;
    box(mesh,cx,cy+.4,0,w,d-.8,h,plaster[4]);
    box(mesh,cx,cy+.4,0,w+.16,d-.66,.25,footing);
    box(mesh,cx,cy+.4,h,w+.2,d-.6,.14,marble);
    gable(mesh,x-.1,y+.5,x+w+.1,y+d+.1,h+.14,.85,tiles[1],plaster[4],"x");
    for(let i=1;i<w-.5;i+=1.75) {
      opening(mesh,"y",y+d,x+i,.55,.6,.75,noise(x+i,y,71)>.55);
      box(mesh,x+i+.87,y+d+.05,0,.24,.14,h,marble);
    }
    opening(mesh,"x",x+w,cy+.4,0,1.2,1.35,false,gold);
    // The colonnade on the Forum side.
    for(let i=.5;i<w;i+=1.75) column(mesh,x+i,y+.3,0,1.6,.15);
    box(mesh,cx,y+.35,1.6,w+.1,.7,.2,white);
  }
  // A round market: stalls in a ring of arches about a domed pavilion.
  function macellum(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2, r=w/2;
    lathe(mesh,cx,cy,0,[[0,r],[.1,r]],24,travertine);
    for(let i=0;i<20;i++) {
      const a=i*Math.PI/10, px=cx+Math.cos(a)*(r-.25), py=cy+Math.sin(a)*(r-.25);
      if(Math.abs(Math.sin(a)-.78)<.25 && Math.cos(a)>.3) continue;
      column(mesh,px,py,.1,1.35,.12);
      const b=a+Math.PI/20;
      box(mesh,cx+Math.cos(b)*(r-.25),cy+Math.sin(b)*(r-.25),1.45,.36,1.14,.2,pale,1,b);
    }
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3+.4, px=cx+Math.cos(a)*(r-1.1), py=cy+Math.sin(a)*(r-1.1);
      box(mesh,px,py,.1,.8,.55,.45,timber,1,a+Math.PI/2);
      for(let k=0;k<3;k++) box(mesh,px-.2+k*.2,py,.55,.17,.2,.14,dyes[(i+k)%5]);
    }
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4+.2;
      column(mesh,cx+Math.cos(a)*1.25,cy+Math.sin(a)*1.25,.1,2.15,.13);
    }
    lathe(mesh,cx,cy,2.25,[[0,1.55],[.22,1.55]],16,marble);
    lathe(mesh,cx,cy,2.47,[[0,1.5],[.3,1.35],[.62,.95],[.86,.4],[.95,.08]],16,tiles[0]);
    lathe(mesh,cx,cy,3.42,[[0,.08],[.2,.18],[.4,.02]],6,gold);
    lathe(mesh,cx,cy,.1,[[0,.55],[.45,.55],[.47,.4]],10,pale);
    lathe(mesh,cx,cy,.5,[[0,.4],[.01,.05]],10,water);
  }
  // A small round shrine.
  function tholos(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2, r=w/2;
    lathe(mesh,cx,cy,0,[[0,r],[.18,r],[.2,r-.25],[.38,r-.25],[.4,r-.5],[.58,r-.5]],20,pale);
    lathe(mesh,cx,cy,.58,[[0,.5],[.55,.45],[.65,.55]],10,marble);
    box(mesh,cx,cy,1.23,.3,.3,.14,ember);
    for(let i=0;i<9;i++) {
      const a=i*Math.PI*2/9+.35;
      column(mesh,cx+Math.cos(a)*(r-.78),cy+Math.sin(a)*(r-.78),.58,2.3,.15);
    }
    lathe(mesh,cx,cy,2.88,[[0,r-.45],[.24,r-.45]],20,marble);
    lathe(mesh,cx,cy,3.12,[[0,r-.35],[.45,r-.9],[.95,r*.3],[1.2,.1]],16,tiles[0]);
    lathe(mesh,cx,cy,4.32,[[0,.1],[.22,.2],[.42,.06],[.62,.1]],8,gold);
  }
  // A rich man's tomb: an eight-sided drum, a ring of columns and a pointed roof.
  function mausoleum(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2, o=Math.PI/8;
    lathe(mesh,cx,cy,0,[[0,2.55],[.25,2.55],[.27,2.25],[1.5,2.25],[1.55,2.45],[1.75,2.45]],8,stone,o);
    opening(mesh,"y",cy+2.08,cx,.25,.7,1.05,false,marble);
    lathe(mesh,cx,cy,1.75,[[0,1.05],[1.7,1.05]],8,pale,o);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      column(mesh,cx+Math.cos(a)*1.8,cy+Math.sin(a)*1.8,1.75,1.7,.13);
    }
    lathe(mesh,cx,cy,3.45,[[0,2.15],[.3,2.15]],8,marble,o);
    lathe(mesh,cx,cy,3.75,[[0,2],[.8,1.1],[1.9,.15]],8,tiles[1],o);
    lathe(mesh,cx,cy,5.65,[[0,.16],[.25,.3],[.5,.05]],8,gold);
  }
  function watchTower(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w,d,3.6,stone);
    box(mesh,cx,cy,0,w+.3,d+.3,.45,footing);
    box(mesh,cx,cy,3.6,w+.35,d+.35,.22,pale);
    for(const u of [-1,0,1]) for(const v of [-1,0,1]) if(u||v) box(mesh,cx+u*(w/2),cy+v*(d/2),3.82,.55,.55,.45,pale);
    opening(mesh,"y",y+d,cx,0,.7,1.1);
    opening(mesh,"y",y+d,cx,2.2,.35,.55);
    opening(mesh,"x",x+w,cy,2.2,.35,.55);
  }
  function boatShed(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    for(const px of [x+.15,cx,x+w-.15]) for(const py of [y+.15,y+d-.15]) box(mesh,px,py,0,.18,.18,1.35,timberDark);
    gable(mesh,x-.15,y-.15,x+w+.15,y+d+.15,1.35,.75,tiles[2],timber,"x");
    // An upturned skiff on trestles.
    for(let i=0;i<9;i++) {
      const u=(i+.5)/9*2-1, half=.6*Math.sqrt(1-u*u*.85);
      box(mesh,cx+u*(w/2-.6),cy,.28,(w-1.2)/9+.03,half*2,.34,i%2?timber:blue);
      box(mesh,cx+u*(w/2-.6),cy,.62,(w-1.2)/9+.03,half,.16,timberDark);
    }
  }
  // Istrian stone being cut: white steps in the hillside, blocks, wedges and a lever.
  function quarry(mesh,{x,y,w,d}) {
    for(let step=0;step<3;step++) {
      const h=1.5-step*.5, sy=y+step*1.6;
      for(let i=0;i<w-step*1.2;i+=1.35) {
        const n=noise(i*3,step,19);
        box(mesh,x+i+.65,sy+.8,0,1.34,1.6,h+n*.25,n>.55?white:marble);
        box(mesh,x+i+.65,sy+1.62,h*.55,1.34,.04,.04,footing);
      }
    }
    for(let i=0;i<9;i++) {
      const u=1+noise(i,1,23)*(w-2), v=5.4+noise(i,2,23)*(d-6.2), s=.55+noise(i,3,23)*.55;
      box(mesh,x+u,y+v,0,s*1.3,s,s*.7,i%3?white:pale,1,noise(i,4,23)*3);
    }
    for(let i=0;i<40;i++) box(mesh,x+noise(i,5,23)*w,y+4.8+noise(i,6,23)*(d-4.8),.05,.18,.14,.07,marble);
    for(const u of [w-1.4,w-2.4]) box(mesh,x+u,y+d-2,0,.2,.2,2.4,timber);
    box(mesh,x+w-1.9,y+d-2,2.3,1.6,.16,.16,timberDark);
    box(mesh,x+w-1.9,y+d-2,1.3,.05,.05,1,rope);
    box(mesh,x+w-1.9,y+d-2,.8,.8,.6,.5,marble);
  }

  // ---- homes -----------------------------------------------------------------
  // A townhouse: windows on every side that shows, a tiled roof, sometimes a
  // chimney, a creeper or pots by the door.
  function house(mesh,{x,y,w,d,variant,seed=0}) {
    const cx=x+w/2, cy=y+d/2, n=k=>noise(seed,k,57);
    const h=variant?1.6+n(1)*.85:.95+n(1)*.35;
    const wall=plaster[Math.floor(n(2)*plaster.length)];
    box(mesh,cx,cy,0,w-.1,d-.1,h,wall);
    box(mesh,cx,cy,0,w-.02,d-.02,.18,footing);
    gable(mesh,x-.06,y-.06,x+w+.06,y+d+.06,h,Math.min(w,d)*(.2+n(3)*.1),tiles[Math.floor(n(4)*3)],wall);
    const front=n(5)<.5;
    opening(mesh,front?"y":"-y",front?y+d-.05:y+.05,x+w*(.25+n(6)*.5),0,.46,Math.min(.72,h-.2));
    for(let i=.65;i<w-.35;i+=1.1) {
      if(h>1.25) {
        opening(mesh,"y",y+d-.05,x+i,h*.58,.3,.36,noise(seed,i*5,3)>.72);
        opening(mesh,"-y",y+.05,x+i,h*.58,.3,.36,noise(seed,i*7,4)>.72);
      }
    }
    for(let j=.7;j<d-.35;j+=1.1) if(h>1.25) {
      opening(mesh,"x",x+w-.05,y+j,h*.58,.3,.36,noise(seed,j*5,5)>.72);
      opening(mesh,"-x",x+.05,y+j,h*.58,.3,.36,noise(seed,j*7,6)>.72);
    }
    if(n(7)>.6) box(mesh,x+w*.22,cy-d*.18,h,.3,.3,.75,brickDark);
    if(n(8)>.62) {
      box(mesh,x+w-.04,y+d*.7,0,.14,.55,h*.85,leaves[0]);
      box(mesh,x+w-.3,y+d-.04,0,.55,.14,h*.5,leaves[1]);
    }
    if(n(9)>.5) for(let k=0;k<3;k++) {
      pot(mesh,x+.3+k*.34,y+d+.14,0,.6,terracotta);
      box(mesh,x+.3+k*.34,y+d+.14,.19,.18,.18,.13,[leaves[1],red,leaves[1]][k]);
    }
  }
  // A taller block of rented rooms, with balconies and washing.
  function insula(mesh,{x,y,w,d,variant,seed=0}) {
    const cx=x+w/2, cy=y+d/2, n=k=>noise(seed,k,59);
    const h=variant?3.1+n(1)*.5:1.9;
    const wall=plaster[Math.floor(n(2)*plaster.length)];
    box(mesh,cx,cy,0,w-.1,d-.1,h,wall);
    box(mesh,cx,cy,0,w-.02,d-.02,.22,footing);
    gable(mesh,x-.1,y-.1,x+w+.1,y+d+.1,h,.65,tiles[Math.floor(n(4)*3)],wall);
    for(let z=.3;z+.5<h;z+=1.05) {
      for(let i=.6;i<w-.3;i+=1) {
        opening(mesh,"y",y+d-.05,x+i,z,.32,.45,noise(seed,i*9+z,3)>.75);
        opening(mesh,"-y",y+.05,x+i,z,.32,.45,noise(seed,i*9+z,4)>.75);
      }
      opening(mesh,"x",x+w-.05,cy,z,.32,.45);
      opening(mesh,"-x",x+.05,cy,z,.32,.45);
      if(z>1) {
        box(mesh,cx,y+d+.18,z-.12,w-.5,.4,.09,timber);
        for(let i=.35;i<w-.2;i+=.42) box(mesh,x+i,y+d+.36,z-.05,.06,.05,.36,timberDark);
        box(mesh,cx,y+d+.36,z+.3,w-.5,.07,.06,timberDark);
      }
    }
  }
  function villa(mesh,{x,y,w,d}) {
    const h=1.9;
    box(mesh,x+w*.38,y+d*.36,0,w*.74,d*.68,h,plaster[2]);
    box(mesh,x+w*.38,y+d*.36,0,w*.74+.14,d*.68+.14,.22,footing);
    gable(mesh,x-.15,y-.15,x+w*.76+.1,y+d*.72,h,1,tiles[0],plaster[2],"x");
    box(mesh,x+w*.87,y+d*.5,0,w*.24,d*.96,1.5,plaster[0]);
    gable(mesh,x+w*.73,y-.05,x+w+.12,y+d+.05,1.5,.75,tiles[2],plaster[0],"y");
    for(let i=.8;i<w*.72;i+=1.3) {
      opening(mesh,"y",y+d*.7-.05,x+i,1.05,.36,.45,noise(i,x,7)>.6);
      column(mesh,x+i+.4,y+d*.9,0,1.15,.11);
    }
    box(mesh,x+w*.37,y+d*.82,1.15,w*.73,d*.3,.14,tiles[1]);
    opening(mesh,"y",y+d*.7-.05,x+w*.36,0,.75,1.05);
    opening(mesh,"x",x+w-.05,y+d*.5,0,.6,.95);
    for(let i=0;i<5;i++) amphora(mesh,x+.5+i*.45,y+d-.15,0,1,i%2?terracotta:clay);
  }
  // A wall of the great house: plaster with a painted lower band and a tiled cap.
  function houseWall(mesh,{x,y,w,d}) {
    const h=y>145?.7:1.7, cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w,d,h,plaster[4]);
    box(mesh,cx,cy,0,w+.06,d+.06,Math.min(.5,h*.45),mat([172,62,52],"stucco"));
    box(mesh,cx,cy,h,w+.14,d+.14,.12,tiles[1]);
  }
  // The garden court inside it.
  function domus(mesh,{x,y,w,d}) {
    for(let i=0;i<34;i++) {
      const px=x+1+noise(i,1,101)*(w-2), py=y+1+noise(i,2,101)*(d-2);
      if(Math.abs(px-73)<4 && Math.abs(py-144.5)<4) continue;
      box(mesh,px,py,.07,.24,.24,.22+noise(i,3,101)*.22,leaves[i%3]);
      if(i%3===0) box(mesh,px,py,.34,.14,.14,.1,[red,saffron,white,purple][i%4]);
    }
    for(const [px,py,m] of [[x+2,y+2,red],[x+w-2,y+2,blue]]) {
      box(mesh,px,py,.07,1.6,.7,.35,timber);
      box(mesh,px,py,.42,1.5,.6,.14,m);
    }
  }
  // The baths: vaulted halls, a dome over the hot room and a porch.
  function bathHouse(mesh,{x,y,w,d}) {
    const cx=x+w/2, front=y+d-2.2, h=1.9, cy=(y+front)/2;
    box(mesh,cx,cy,0,w-.2,front-y,h,brickwork);
    box(mesh,cx,cy,0,w,front-y+.2,.24,footing);
    box(mesh,cx,cy,h,w+.1,front-y+.3,.16,pale);
    for(let i=1.4;i<w-.8;i+=2.3) {
      opening(mesh,"y",front,x+i,.55,.9,.7,true);
      box(mesh,x+i,front+.05,1.3,.5,.08,.2,pale);
    }
    for(let j=1.4;j<front-y-.8;j+=2.3) opening(mesh,"x",x+w-.1,y+j,.55,.9,.7,true);
    const dome=mat([204,150,112],"ashlar");
    lathe(mesh,x+3.7,cy,h+.1,[[0,3.1],[.33,3.05],[1,2.5],[1.6,1.65],[1.95,.5]],18,dome);
    lathe(mesh,x+3.7,cy,h+2.04,[[0,.54],[.28,.48],[.34,.6],[.43,.1]],10,bronze);
    lathe(mesh,x+w-2.9,cy+.6,h+.1,[[0,2.3],[.28,2.25],[.82,1.85],[1.22,1.05],[1.4,.3]],14,mat([190,134,100],"ashlar"));
    for(let i=0;i<5;i++) column(mesh,x+1+i*(w-2)/4,front+1.35,0,1.9,.2);
    box(mesh,cx,front+1.1,1.9,w-.4,2,.2,marble);
    gable(mesh,x+.2,front-.1,x+w-.2,front+2.2,2.1,.5,tiles[1],travertine,"x");
    opening(mesh,"y",front,cx,0,1.6,1.45,true,gold);
  }

  // ---- the theatres ------------------------------------------------------------
  // Seats in curved rows. `from` and `sweep` are the angles they cover.
  // `i0` to `i1`: the stretch of the 44 steps round that this section holds.
  function cavea(mesh,cx,cy,inner,outer,from,sweep,rows,base,step,rim,i0,i1) {
    const at=(a,r)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r];
    const steps=44, depth=(outer-inner)/rows;
    for(let i=i0;i<i1;i++) {
      const a0=from+sweep*i/steps, a1=from+sweep*(i+1)/steps+.002;
      const aisle=i%11===5;
      for(let row=0;row<rows;row++) {
        const r0=inner+row*depth, r1=r0+depth+.02, z=base+row*step;
        prism(mesh,[at(a0,r0),at(a0,r1),at(a1,r1),at(a1,r0)],0,aisle?z-.16:z,aisle?pale:row%2?travertine:marble,stone);
      }
      prism(mesh,[at(a0,outer),at(a0,outer+.55),at(a1,outer+.55),at(a1,outer)],0,rim,pale,stone);
      if(i%4===2) column(mesh,...at((a0+a1)/2,outer+.27),rim,1.35,.15);
      if(i%4===2) box(mesh,...at((a0+a1)/2,outer+.27),rim+1.35,.55,.55,.16,marble);
    }
  }
  // The flat floors of the two theatres, which are ground and stay.
  function theatreFloors(mesh) {
    const small=PulaPlan.theatre, great=PulaPlan.great;
    for(const [t,from] of [[small,Math.PI/2],[great,Math.atan2(-.626,.78)-Math.PI]]) {
      const at=(a,r)=>[t.x+Math.cos(a)*r,t.y+Math.sin(a)*r];
      for(let i=0;i<24;i++) {
        const a0=from+Math.PI*i/24, a1=from+Math.PI*(i+1)/24+.004;
        for(const [r0,r1,m] of [[0,t.inner*.66,marble],[t.inner*.66,t.inner*.76,terracotta],[t.inner*.76,t.inner,pale]])
          prism(mesh,[at(a0,r0),at(a0,r1),at(a1,r1),at(a1,r0)],0,.1,m);
      }
    }
    for(let v=-small.half;v<small.half;v+=1) {
      box(mesh,small.x+.9,small.y+v+.5,0,1.7,1.02,.11,Math.floor(v+20)%2?pale:marble);
      box(mesh,small.x+2.9,small.y+v+.5,0,2.3,1.02,.16,Math.floor(v+20)%2?timber:mat([174,122,76]));
    }
    const centre=(u,v)=>[great.x+u*.78+v*.626,great.y-u*.626+v*.78];
    for(let u=-10;u<10;u+=1) prism(mesh,[centre(u,.3),centre(u+1,.3),centre(u+1,1.6),centre(u,1.6)],
      0,.11,u%2?pale:marble);
    for(let u=-10;u<10;u+=1) prism(mesh,[centre(u,1.6),centre(u+1,1.6),centre(u+1,4.2),centre(u,4.2)],
      0,.15,u%2?timber:mat([174,122,76]));
  }
  function theatreSeats(mesh,{site,i0,i1}) {
    if(site==="small") {
      const t=PulaPlan.theatre;
      cavea(mesh,t.x,t.y,t.inner,t.outer,Math.PI/2,Math.PI,6,.26,.42,2.45,i0,i1);
    } else {
      const t=PulaPlan.great;
      cavea(mesh,t.x,t.y,t.inner,t.outer,Math.atan2(-.626,.78)-Math.PI,Math.PI,6,.3,.4,2.7,i0,i1);
    }
  }
  // The stage walls: `from`…`to` is a stretch along each.
  function theatreStage(mesh,{site,from,to}) {
    const here=v=>v>=from && v<to;
    if(site==="great") {
      const t=PulaPlan.great;
      const centre=(u,v)=>[t.x+u*.78+v*.626,t.y-u*.626+v*.78];
      for(const u of [-9,-6,-3,3,6,9]) if(here(u)) {
        const [px,py]=centre(u,5);
        box(mesh,px,py,0,1,.7,.55,marble,1,turn);
        column(mesh,px,py,.55,1.15,.15);
      }
      for(const [u0,u1] of [[-9,-6],[6,9]]) if(here((u0+u1)/2)) {
        const [mx,my]=centre((u0+u1)/2,5);
        box(mesh,mx,my,1.7,3.5,.5,.18,marble,1,turn);
        box(mesh,mx,my,1.88,3.6,.56,.07,gold,1,turn);
        for(const [w,z] of [[2.6,1.95],[1.7,2.09],[.8,2.23]]) box(mesh,mx,my,z,w,.46,.14,pale,1,turn);
        figure(mesh,mx,my,2.37,.5,statueStone,1);
      }
      for(const u of [-11,11]) if(here(u)) {
        const [px,py]=centre(u,4.4);
        box(mesh,px,py,0,.8,.8,.7,marble,1,turn);
        figure(mesh,px,py,.7,.75,statueStone,u<0?2:3);
      }
      return;
    }
    // The stage wall with its three doors, and columns along the top.
    const t=PulaPlan.theatre, wx=t.x+t.stage-.45;
    for(let v=-t.half;v<t.half;v+=.7) {
      if(!here(v+.35)) continue;
      const py=t.y+v+.35, door=Math.abs(v+.35)<1.3 || Math.abs(Math.abs(v+.35)-6.4)<1.1;
      box(mesh,wx,py,door?1.45:0,.9,.72,door?.35:1.8,plaster[1]);
      box(mesh,wx,py,1.8,1.05,.72,.16,marble);
      box(mesh,wx,py,3.31,.7,.72,.2,white);
    }
    for(let v=-t.half+.4;v<t.half;v+=2.05) if(here(v)) {
      column(mesh,wx,t.y+v,1.96,1.35,.14);
      box(mesh,wx+.5,t.y+v,0,.14,.3,1.8,marble);
    }
    for(const v of [-t.half,-3.4,3.4,t.half]) if(here(v-.01*Math.sign(v))) figure(mesh,wx,t.y+v,3.51,.7,statueStone,v<0?2:1);
    for(const v of [-7.5,7.5]) if(here(v)) {
      // Masks on posts at either side of the stage.
      box(mesh,t.x+2,t.y+v,.16,.14,.14,1.1,timberDark);
      box(mesh,t.x+2,t.y+v,1.2,.14,.55,.6,v<0?saffron:red);
      for(const u of [-.13,.13]) box(mesh,t.x+1.92,t.y+v+u,1.5,.05,.11,.1,dark);
    }
  }

  // ---- water ---------------------------------------------------------------------
  // One span of the aqueduct, from its pier at the west end.
  function aqueductArch(mesh,{x,y,w,d,variant}) {
    const cy=y+d/2, high=3.6;
    box(mesh,x+.5,cy,0,1,1,high-.5,travertine);
    box(mesh,x+.5,cy,0,1.25,1.25,.3,footing);
    box(mesh,x+.5,cy,2.3,1.22,1.22,.16,pale);
    vault(mesh,x+1,x+w,cy,1,2.35,.85,high,travertine,stone);
    box(mesh,x+w/2,cy,high,w+.02,1.14,.24,stone);
    for(const dy of [-.45,.45]) box(mesh,x+w/2,cy+dy,high+.24,w+.02,.22,.3,pale);
    box(mesh,x+w/2,cy,high+.24,w+.02,.68,.13,water);
    if(noise(x*3,y,83)>.55) box(mesh,x+.5,cy+.6,1+noise(x,y,84),.6,.1,1.1,leaves[1]);
    if(variant) box(mesh,x+.1,cy,0,.3,.3,high,mat([150,200,220],"adriatic"));
  }
  const aqueductPier=()=>{};
  // Where the aqueduct begins: a spring in a stone house under a fig tree.
  function springHouse(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,y+1,0,w,2,3.3,stone);
    box(mesh,cx,y+1,3.3,w+.3,2.3,.2,marble);
    gable(mesh,x-.1,y-.1,x+w+.1,y+2.1,3.5,.9,tiles[0],stone,"x");
    opening(mesh,"y",y+2,cx,.5,1.2,1.9,false,marble);
    box(mesh,cx,y+2.08,.5,.5,.06,1.2,mat([150,200,220],"adriatic"));
    for(const [u,v,a,b] of [[0,w-.2,w,.4],[-w/2+.2,w/2+1,.4,d-2],[w/2-.2,w/2+1,.4,d-2]])
      box(mesh,cx+u,y+v,0,a,b,.55,pale);
    box(mesh,cx,y+2+(d-2)/2,0,w-.8,d-2.4,.4,water);
  }

  // ---- the school and the springs -----------------------------------------------
  function nymphaeumBasin() {}
  function tomb(mesh,{x,y,w,d,variant}) {
    const cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,0,w+.2,d+.2,.22,footing);
    if(variant===1) {
      lathe(mesh,cx,cy,.2,[[0,1.05],[.95,1.05],[1,1.2],[1.14,1.2],[1.9,.15]],10,stone);
      return;
    }
    box(mesh,cx,cy,.22,w-.2,d-.4,1,pale);
    box(mesh,cx,cy,1.22,w,d-.2,.14,marble);
    if(variant===0) gable(mesh,x-.02,y+.1,x+w+.02,y+d-.1,1.36,.55,stone,pale,"y");
    else { column(mesh,x+.4,cy,1.36,1.3,.14); column(mesh,x+w-.4,cy,1.36,1.3,.14); box(mesh,cx,cy,2.66,w,.8,.2,marble); }
    opening(mesh,"y",y+d-.2,cx,.4,.6,.6);
  }

  // ---- growing things and stones -----------------------------------------------
  const trunk=mat([112,80,58]), trunkPale=mat([146,116,88]);
  const oakLeaves=[mat([82,116,58],"grass"),mat([104,134,66],"grass"),mat([66,100,56],"grass")];
  const silver=[mat([136,158,118],"grass"),mat([112,140,104],"grass"),mat([160,176,136],"grass")];
  const stoneRock=mat([174,162,144],"rock"), stoneRockDark=mat([142,132,120],"rock");
  function cypress(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5, h=3+noise(x,y,41)*1.9;
    lathe(mesh,cx,cy,0,[[0,.12],[.5,.1]],6,timberDark);
    lathe(mesh,cx,cy,.4,[[0,.22],[h*.2,.5],[h*.55,.4],[h*.82,.22],[h,.03]],9,leaves[noise(x,y,42)>.5?2:0]);
  }
  // The stone pine: a bare leaning trunk and a flat parasol.
  function pine(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5, h=2.1+noise(x,y,43)*1.1;
    const lean=(noise(x,y,44)-.5)*.7, hx=cx+lean, hy=cy-lean*.5;
    for(let k=0;k<5;k++) box(mesh,cx+lean*k/5,cy-lean*.5*k/5,h*k/5,.24-k*.02,.24-k*.02,h/5+.03,trunkPale);
    const r=1.05+noise(x,y,45)*.45;
    lathe(mesh,hx,hy,h-.12,[[0,.3],[.14,r],[.46,r*.86],[.8,r*.46],[.94,.08]],11,leaves[0]);
    lathe(mesh,hx+r*.45,hy-r*.25,h-.45,[[0,.15],[.1,r*.5],[.34,r*.34],[.46,.05]],8,leaves[1]);
    lathe(mesh,hx-r*.4,hy+r*.2,h+.3,[[0,.1],[.1,r*.55],[.36,r*.36],[.5,.05]],8,leaves[2]);
  }
  // Holm oak: a short thick trunk under a heavy round crown.
  function oak(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5, s=.82+noise(x,y,47)*.4;
    lathe(mesh,cx,cy,0,[[0,.22],[.35,.16],[1,.18]],7,trunk);
    for(let i=0;i<4;i++) {
      const u=(noise(x+i,y,48)-.5)*1.1*s, v=(noise(x,y+i,49)-.5)*1.1*s, z=.7+noise(x+i,y+i,50)*.6*s;
      const r=(i?0.62:.95)*s;
      lathe(mesh,cx+(i?u:0),cy+(i?v:0),z,[[0,r*.4],[r*.3,r],[r*.8,r*.92],[r*1.2,r*.55],[r*1.38,.05]],9,oakLeaves[i%3]);
    }
  }
  // An old olive: a split trunk and silvery clumps.
  function olive(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5, k=noise(x,y,51);
    lathe(mesh,cx,cy,0,[[0,.24],[.2,.14],[.6,.12]],6,trunk);
    for(const side of [-1,1]) {
      for(let j=1;j<4;j++) box(mesh,cx+side*j*.11,cy-side*j*.05,.35+j*.18,.13,.13,.22,trunk);
      const r=.5+noise(x+side,y,52)*.18;
      lathe(mesh,cx+side*.42,cy-side*.2,.92+(side>0?k*.3:.12),[[0,r*.3],[r*.3,r],[r*.75,r*.8],[r,.05]],8,silver[side>0?0:1]);
    }
    lathe(mesh,cx,cy,1.28+k*.2,[[0,.2],[.18,.55],[.4,.42],[.55,.04]],8,silver[2]);
  }
  function shrub(mesh,{x,y,variant}) {
    const cx=x+.3+noise(x,y,53)*.4, cy=y+.3+noise(x,y,54)*.4, r=.3+noise(x,y,55)*.22;
    lathe(mesh,cx,cy,0,[[0,r*.7],[r*.5,r],[r*1.1,r*.75],[r*1.5,.05]],8,oakLeaves[variant%3]);
    if(variant%4===0) for(let i=0;i<5;i++) box(mesh,cx+(noise(i,x,5)-.5)*r*1.5,cy+(noise(i,y,6)-.5)*r*1.5,
      r*(.9+noise(i,3,7)*.6),.1,.1,.1,[red,white,saffron,purple][Math.floor(variant/4)%4]);
  }
  function flowers(mesh,{x,y,variant}) {
    const head=[red,saffron,white,purple,red][variant%5];
    for(let i=0;i<9;i++) {
      const u=x+noise(x+i,y,61), v=y+noise(x,y+i,62), h=.14+noise(i,variant,63)*.14;
      box(mesh,u,v,.02,.05,.05,h,leaves[1]);
      box(mesh,u,v,.02+h,.13,.13,.08,head);
    }
  }
  function tuft(mesh,{x,y}) {
    for(let i=0;i<7;i++) box(mesh,x+noise(x+i,y,64),y+noise(x,y+i,65),.03,.09,.09,.2+noise(i,x,66)*.25,
      i%2?mat([160,146,84],"grass"):mat([120,134,66],"grass"));
  }
  function rock(mesh,{x,y,variant}) {
    for(let i=0;i<3;i++) {
      const s=(i?.24:.45)+noise(x+i,y,67)*.2;
      lathe(mesh,x+.3+noise(x+i,y,68)*.4,y+.3+noise(x,y+i,69)*.4,0,[[0,s],[s*.5,s*.9],[s*.85,s*.45],[s,.04]],6,
        (variant+i)%3?stoneRock:stoneRockDark,i+variant);
    }
  }
  // Rocks at the water's edge.
  function boulder(mesh,{x,y,variant}) {
    const cx=x+.5, cy=y+.5;
    for(let i=0;i<1+variant%3;i++) {
      const s=.24+noise(variant,i,71)*(i?.25:.5);
      lathe(mesh,cx+(noise(variant,i,72)-.5)*.9,cy+(noise(variant,i,73)-.5)*.9,-.5,
        [[0,s],[.45+s*.3,s*.95],[.5+s*.75,s*.6],[.52+s,.04]],5+i,(variant+i)%3?stoneRock:stoneRockDark,variant+i);
    }
  }
  // A vine on its stake, heavy with grapes.
  function vine(mesh,{x,y,variant}) {
    const cx=x+.5, cy=y+.5, k=noise(x,y,57);
    box(mesh,cx,cy,.04,1.02,.42,.05,soil);
    box(mesh,cx+.42,cy,0,.09,.09,.9,timberDark);
    box(mesh,cx,cy,.68,1.02,.05,.04,rope);
    lathe(mesh,cx,cy,0,[[0,.07],[.42,.05]],5,timber);
    lathe(mesh,cx+(k-.5)*.2,cy,.36,[[0,.12],[.14,.44],[.34,.36],[.47,.08]],7,leaves[variant%3]);
    for(let g=0;g<3;g++) box(mesh,cx-.28+g*.27,cy+.32+noise(g,x,y)*.08,.36+noise(x,g,58)*.14,.13,.13,.17,
      k>.5?purple:grape);
  }
  function lampPost(mesh,{x,y}) {
    const cx=x+.5, cy=y+.5;
    lathe(mesh,cx,cy,0,[[0,.2],[.12,.14],[1.6,.06]],7,bronze);
    box(mesh,cx,cy,1.6,.3,.3,.1,bronze);
    box(mesh,cx,cy,1.7,.2,.2,.22,windowLight);
    box(mesh,cx,cy,1.92,.34,.34,.07,bronze);
  }
  function fountain(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2, r=w/2-.15;
    lathe(mesh,cx,cy,0,[[0,r],[.42,r],[.46,r-.18]],10,pale);
    lathe(mesh,cx,cy,.47,[[0,r-.22],[.01,.1]],10,water);
    lathe(mesh,cx,cy,.3,[[0,.2],[.75,.14],[.85,r*.45],[.95,r*.48]],8,marble);
    lathe(mesh,cx,cy,1.25,[[0,r*.42],[.01,.08]],8,water);
    lathe(mesh,cx,cy,1.2,[[0,.08],[.4,.12],[.52,.02]],6,bronze);
  }
  function bench(mesh,{x,y,w,d}) {
    const cy=y+d/2;
    for(const px of [x+.3,x+w-.3]) box(mesh,px,cy,0,.24,.55,.34,stone);
    box(mesh,x+w/2,cy,.34,w-.15,.66,.12,marble);
  }
  function bollard(mesh,{x,y,w,d}) {
    const cx=x+w/2, cy=y+d/2;
    lathe(mesh,cx,cy,0,[[0,.2],[.34,.16],[.36,.24],[.46,.22]],8,timberDark);
    lathe(mesh,cx,cy,.18,[[0,.22],[.09,.22]],8,rope);
  }
  // The machine's stone base; the rings and sphere are drawn by star-machine.js.
  function starMachine(mesh) {
    const {x,y}=PulaPlan.machine;
    lathe(mesh,x,y,.05,[[0,1.9],[.2,1.9],[.22,1.62],[.4,1.62],[.42,1.38],[.62,1.38]],8,marble,Math.PI/8);
    lathe(mesh,x,y,.67,[[0,.72],[.12,.5],[.62,.36],[.74,.55],[.86,.6]],8,bronze,Math.PI/8);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      box(mesh,x+Math.cos(a)*1.14,y+Math.sin(a)*1.14,.67,.16,.16,.04,gold);
    }
  }
  const pier=()=>{};
  const column_=(mesh,{x,y})=>column(mesh,x+.5,y+.5,0,2.2,.22);
  // Torches in brackets and fire bowls on posts.
  function sconce(mesh,{at}) {
    const out=[-Math.sin(at.angle||0),Math.cos(at.angle||0)];
    box(mesh,at.x-out[0]*.06,at.y-out[1]*.06,at.z-.55,.16,.16,.1,bronze);
    box(mesh,at.x,at.y,at.z-.5,.09,.09,.42,timberDark);
    box(mesh,at.x,at.y,at.z-.1,.26,.24,.09,bronze);
    box(mesh,at.x,at.y,at.z-.01,.18,.18,.04,ember);
  }
  function brazier(mesh,{at}) {
    const base=at.z-1.55;
    lathe(mesh,at.x,at.y,base,[[0,.24],[.12,.18],[.2,.08],[1.24,.07],[1.34,.14]],8,stone);
    lathe(mesh,at.x,at.y,base+1.34,[[0,.13],[.18,.28],[.23,.3]],9,bronze);
    box(mesh,at.x,at.y,base+1.55,.32,.32,.06,ember);
  }

  const art={rampart,wallTower,gateArch,portaGemina,portaHerculea,temple,forumFountain,emperorStatue,statue,equestrian,
    rostra,forumStall,archSergii,house,insula,villa,workshopHouse,smithy,pottery,bakery,glassworks,masonYard,dyeWorks,
    fullery,winePress,forge,anvil,quench,kiln,potterWheel,potShelf,oven,millstone,breadTable,glassFurnace,workTable,
    treadCrane,stoneBlock,columnDrum,dyeVat,clothLines,treadTub,press,treadVat,amphorae,fishStall,horreum,cargo,
    portCrane,lighthouse,starMachine,bathHouse,bathPool,theatreSeats,theatreStage,capitol,altar,basilica,macellum,
    tholos,mausoleum,watchTower,boatShed,quarry,houseWall,domus,ludus,palus,weaponRack,nymphaeum,aqueductArch,
    aqueductPier,springHouse,tomb,cypress,pine,oak,olive,shrub,flowers,tuft,rock,boulder,vine,lampPost,fountain,bench,
    bollard,pier,sconce,brazier,column:column_};

  return {draw:(mesh,o)=>art[o.type](mesh,o),theatreFloors,art,column,gable,figure,amphora,pot,materials:{stone,pale,marble,timber,timberDark,rope,
    iron,bronze,gold,dyes,water,cream,red,blue,saffron,green,purple,leaves,travertine,footing,ember,flame,soot,terracotta}};
})();
