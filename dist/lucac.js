"use strict";

// Lučac, east of the palace, laid out from the map and satellite views of the
// real quarter: the Dominican church and cloister outside the Silver Gate, the
// Pazar market, Zagrebačka with its bakeries, the stone houses of Radunica, the
// Jadran Business Tower above the police station, and the Harbour Master's
// domed building on the quay at the end of the Riva.
//
// The camera sees south, east and top faces, so every front faces south or east.
// All coordinates are authored tiles (x east, y south); 1 tile is about 4.5 m.
const Lucac=(()=>{
  const {box,surface,lathe,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});

  const stone=mat([196,188,168],"brick"), stoneDark=mat([168,160,142],"brick"), ashlar=mat([214,204,180],"ashlar");
  const pale=mat([232,224,202],"ashlar"), trim=mat([242,236,218],"stucco"), cream=mat([236,214,170],"stucco");
  const ochre=mat([222,186,132],"stucco"), white=mat([238,236,228],"stucco"), grey=mat([168,170,166],"stucco");
  const tiles=[mat([196,106,72],"pantile"),mat([184,98,70],"pantile"),mat([206,122,80],"pantile")];
  const glass=mat([60,78,90]), ink=mat([40,46,48]), iron=mat([66,70,70]), wood=mat([120,86,58]);
  const shutter=[mat([64,108,86]),mat([58,96,112]),mat([96,120,92])];
  const awningRed=mat([190,62,52]), awningGreen=mat([60,128,92]), canvas=mat([240,234,216]), blue=mat([44,84,140]);
  const crate=mat([168,128,80]), leaf=mat([78,128,74]), leafDark=mat([54,98,62]), trunk=mat([110,86,62]);
  const produce=[mat([196,52,44]),mat([110,156,62]),mat([232,148,46]),mat([140,36,58]),mat([232,204,80]),mat([92,58,110]),mat([222,214,196])];
  const bread=[mat([214,160,88]),mat([190,132,66])];
  const copper=mat([96,152,130]), copperDark=mat([72,122,108]), brass=mat([214,178,96]);

  const both=(mesh,p,m)=>{ surface(mesh,p,m); surface(mesh,[...p].reverse(),m); };
  const edges=o=>({x0:o.x,y0:o.y,x1:o.x+o.w,y1:o.y+o.d,cx:o.x+o.w/2,cy:o.y+o.d/2});
  // A box between two corners.
  const block=(mesh,x0,y0,x1,y1,z,h,m,light)=>box(mesh,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,h,m,light);
  // A thin slab on a south face (y) or an east face (x).
  const south=(mesh,u,y,z,w,h,m,out=.04)=>box(mesh,u,y+out/2,z,w,out,h,m);
  const east=(mesh,x,u,z,w,h,m,out=.04)=>box(mesh,x+out/2,u,z,out,w,h,m);

  function gable(mesh,x0,y0,x1,y1,z,h,m,wall,along="x") {
    const a=[x0,y0,z], b=[x1,y0,z], c=[x1,y1,z], e=[x0,y1,z];
    if(along==="x") {
      const l=[x0,(y0+y1)/2,z+h], r=[x1,(y0+y1)/2,z+h];
      surface(mesh,[a,b,r,l],m); surface(mesh,[c,e,l,r],m); both(mesh,[b,c,r,r],wall);
      box(mesh,(x0+x1)/2,(y0+y1)/2,z+h-.04,x1-x0+.04,.14,.09,m,1.14);
    } else {
      const n=[(x0+x1)/2,y0,z+h], s=[(x0+x1)/2,y1,z+h];
      surface(mesh,[b,c,s,n],m); surface(mesh,[e,a,n,s],m); both(mesh,[e,c,s,s],wall);
      box(mesh,(x0+x1)/2,(y0+y1)/2,z+h-.04,.14,y1-y0+.04,.09,m,1.14);
    }
  }
  function hip(mesh,x0,y0,x1,y1,z,h,m) {
    const w=x1-x0, d=y1-y0, i=Math.min(w,d)/2, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const a=[x0,y0,z], b=[x1,y0,z], c=[x1,y1,z], e=[x0,y1,z];
    const p=w>=d?[x0+i,cy,z+h]:[cx,y0+i,z+h], q=w>=d?[x1-i,cy,z+h]:[cx,y1-i,z+h];
    if(w>=d) {
      surface(mesh,[a,b,q,p],m); surface(mesh,[b,c,q,q],m); surface(mesh,[c,e,p,q],m); surface(mesh,[e,a,p,p],m);
    } else {
      surface(mesh,[a,b,p,p],m); surface(mesh,[b,c,q,p],m); surface(mesh,[c,e,q,q],m); surface(mesh,[e,a,p,q],m);
    }
  }
  // A round-headed opening drawn flat on a south or east face.
  function archway(mesh,face,at,u,z,w,h,m,frame) {
    const put=(du,dz,ww,hh,mm,out)=>face==="s" ? south(mesh,u+du,at,z+dz,ww,hh,mm,out) : east(mesh,at,u+du,z+dz,ww,hh,mm,out);
    if(frame) { put(0,0,w+.18,h-w*.3,frame,.035); put(0,h-w*.3,w*.92,w*.22,frame,.035); put(0,h-w*.1,w*.6,w*.18,frame,.035); }
    put(0,0,w,h-w*.34,m,.06); put(0,h-w*.34,w*.82,w*.2,m,.06); put(0,h-w*.15,w*.48,w*.15,m,.06);
  }
  // A shuttered window on a south or east face.
  function pane(mesh,face,at,u,z,w,h,green,open) {
    const put=(du,dz,ww,hh,mm,out)=>face==="s" ? south(mesh,u+du,at,z+dz,ww,hh,mm,out) : east(mesh,at,u+du,z+dz,ww,hh,mm,out);
    put(0,-.05,w+.12,h+.12,trim,.03);
    put(0,0,w,h,open?glass:green,.05);
    if(open) for(const s of [-1,1]) put(s*(w/2+.11),0,.17,h,green,.06);
    else put(0,0,.035,h,ink,.06);
    put(0,-.1,w+.24,.06,ashlar,.1);
  }

  // Pixel lettering on a south-facing plane, centred on x, bottom at z.
  const font={A:["010","101","111","101","101"],B:["110","101","110","101","110"],C:["111","100","100","100","111"],
    D:["110","101","101","101","110"],E:["111","100","110","100","111"],I:["111","010","010","010","111"],
    J:["001","001","001","101","111"],K:["101","101","110","101","101"],N:["101","111","111","111","101"],
    O:["111","101","101","101","111"],P:["110","101","110","100","100"],R:["110","101","110","101","101"],
    L:["100","100","100","100","111"],U:["101","101","101","101","111"],
    S:["111","100","111","001","111"],T:["111","010","010","010","010"],Z:["111","001","010","100","111"]};
  function text(mesh,word,x,y,z,size,m) {
    const step=size*4, left=x-(word.length*step-size)/2;
    [...word].forEach((ch,n)=>font[ch]?.forEach((bits,j)=>{
      // Runs of lit pixels are one long box, which keeps signs cheap.
      for(let k=0;k<3;k++) {
        if(bits[k]!=="1") continue;
        let run=1; while(bits[k+run]==="1") run++;
        box(mesh,left+n*step+(k+run/2)*size,y,z+(4-j)*size,size*run*1.03,.04,size*1.03,m,1.15);
        k+=run;
      }
    }));
  }

  // ------------------------------------------------------- the church
  // Sv. Katarina of the Dominicans, just outside the Silver Gate: a long pale
  // stone nave, tall round windows, a door and rose in the east front and a
  // square bell tower behind it.
  function dominicanChurch(mesh,o) {
    const e=edges(o), x0=e.x0+.15, x1=e.x1-.15, y0=e.y0+.15, y1=e.y1-.2, h=3.1, cy=(y0+y1)/2;
    block(mesh,x0,y0,x1,y1,.05,.3,ashlar);
    block(mesh,x0,y0,x1,y1,.35,h-.3,pale);
    block(mesh,x0-.06,y0-.06,x1+.06,y1+.06,h,.14,trim);
    gable(mesh,x0-.08,y0-.08,x1+.08,y1+.08,h+.14,1.15,tiles[1],pale,"x");
    for(let u=x0+.85;u<x1-.6;u+=1.45) {
      archway(mesh,"s",y1,u,1.2,.52,1.45,glass,trim);
      south(mesh,u+.72,y1,.35,.22,h-.35,ashlar,.1);
    }
    // East front.
    archway(mesh,"e",x1,cy,.06,.9,1.6,wood,trim);
    east(mesh,x1,cy,1.82,1.3,.09,ashlar,.14);
    for(const [dz,w] of [[0,.34],[.12,.6],[.24,.72],[.36,.6],[.48,.34]]) east(mesh,x1,cy,2.15+dz,w,.12,glass,.06);
    box(mesh,x1-.1,cy,h+1.26,.1,.1,.5,iron); box(mesh,x1-.1,cy,h+1.56,.1,.34,.09,iron);
    // The bell tower.
    const tx=x1-2.2, ty=y0+.75;
    box(mesh,tx,ty,.05,1.35,1.35,5.1,pale);
    for(const z of [3.5,5.1]) box(mesh,tx,ty,z,1.55,1.55,.13,trim);
    box(mesh,tx,ty,5.23,1.25,1.25,1.15,pale);
    for(const du of [-.27,.27]) { archway(mesh,"s",ty+.625,tx+du,5.35,.3,.82,ink); archway(mesh,"e",tx+.625,ty+du,5.35,.3,.82,ink); }
    box(mesh,tx,ty,6.38,1.5,1.5,.12,trim);
    lathe(mesh,tx,ty,6.5,[[0,.98],[1.15,.04]],4,tiles[0],Math.PI/4);
    box(mesh,tx,ty,7.6,.08,.08,.45,iron); box(mesh,tx,ty,7.86,.3,.07,.07,iron);
  }
  // The convent south of the church: three red-roofed wings round a court with
  // a well, a lawn and two cypresses, open towards the church.
  function dominicanCloister(mesh,o) {
    const e=edges(o), x0=e.x0+.15, x1=e.x1-.15, y0=e.y0+.1, y1=e.y1-.2, wing=2.1, h=2.45;
    const wings=[[x0,y0,x0+wing,y1,"y"],[x1-wing,y0,x1,y1,"y"],[x0+wing,y1-wing,x1-wing,y1,"x"]];
    for(const [a,b,c,d,along] of wings) {
      block(mesh,a,b,c,d,.05,h,cream);
      block(mesh,a-.05,b-.05,c+.05,d+.05,h-.02,.11,ashlar);
      gable(mesh,a-.1,b-.1,c+.1,d+.1,h+.09,.72,tiles[0],cream,along);
    }
    for(let u=x0+.55;u<x1-.3;u+=.95) for(const z of [.45,1.5]) pane(mesh,"s",y1,u,z,.36,.6,shutter[0],false);
    for(let u=y0+.55;u<y1-.3;u+=.95) for(const z of [.45,1.5]) pane(mesh,"e",x1,u,z,.36,.6,shutter[0],false);
    for(let u=y0+.55;u<y1-wing-.3;u+=.9) archway(mesh,"e",x0+wing,u,.06,.56,1.15,ink,ashlar);
    for(let u=x0+wing+.5;u<x1-wing-.3;u+=.9) pane(mesh,"s",y0+.02,u,.6,.3,.5,shutter[0],false);
    const cx=(x0+x1)/2, cy=(y0+y1-wing)/2;
    block(mesh,x0+wing,y0,x1-wing,y1-wing,.04,.04,mat([134,158,108],"grass"));
    lathe(mesh,cx,cy,.06,[[0,.5],[.45,.48],[.5,.56],[.58,.56]],8,ashlar);
    box(mesh,cx-.4,cy,.55,.06,.06,.8,iron); box(mesh,cx+.4,cy,.55,.06,.06,.8,iron); box(mesh,cx,cy,1.33,.86,.06,.06,iron);
    for(const u of [-1.15,1.15]) lathe(mesh,cx+u,cy-.5,.05,[[0,.08],[.5,.24],[1.4,.28],[2.6,.03]],6,leafDark);
  }

  // ------------------------------------------------------- the market
  // A produce stall with no one behind it: a cloth-covered table, crates heaped
  // with fruit and vegetables, price cards, and a striped awning or a parasol.
  function pazarStall(mesh,o) {
    const e=edges(o), v=o.variant, x0=e.x0+.2, x1=e.x1-.25, y0=e.y0+.35, y1=e.y1-.3;
    const cloth=[mat([214,190,120]),mat([150,178,190]),mat([226,224,210]),mat([188,120,104])][v%4];
    block(mesh,x0,y0,x1,y1,.05,.55,cloth);
    block(mesh,x0-.03,y0-.03,x1+.03,y1+.03,.58,.07,wood);
    const cols=Math.max(2,Math.round((x1-x0)/.55));
    for(let i=0;i<cols;i++) for(let j=0;j<2;j++) {
      const u=x0+(x1-x0)*(i+.5)/cols, n=y0+(y1-y0)*(j+.5)/2, m=produce[(v+i*3+j*5)%produce.length];
      box(mesh,u,n,.65,.44,.36,.13,crate);
      box(mesh,u,n,.76,.36,.29,.09,m);
      box(mesh,u+.04,n,.84,.22,.17,.07,m,1.12);
    }
    for(let i=0;i<cols;i+=2) south(mesh,x0+(x1-x0)*(i+.5)/cols,y1,.42,.2,.15,white,.09);
    // Crates waiting on the ground.
    box(mesh,x0+.2,y1+.16,.05,.34,.26,.2,crate); box(mesh,x0+.2,y1+.16,.24,.28,.2,.07,produce[(v+2)%7]);
    const mx=(x0+x1)/2, my=(y0+y1)/2;
    if(v%3===0) {
      for(const u of [x0+.05,x1-.05]) { box(mesh,u,y0,.05,.06,.06,1.75,iron); box(mesh,u,y1+.15,.05,.06,.06,1.4,iron); }
      const n=Math.max(4,Math.round((x1-x0+.2)/.3)), w=(x1-x0+.2)/n;
      for(let i=0;i<n;i++) {
        const a=x0-.1+i*w, m=i%2?canvas:(v%2?awningRed:awningGreen);
        both(mesh,[[a,y0-.15,1.86],[a+w,y0-.15,1.86],[a+w,y1+.25,1.45],[a,y1+.25,1.45]],m);
      }
    } else {
      box(mesh,mx,my,.62,.07,.07,1.35,iron);
      const m=v%3===1?awningRed:v%2?mat([46,124,122]):awningGreen;
      lathe(mesh,mx,my,1.88,[[0,1.12],[.08,1.08],[.42,.05]],8,m,v);
    }
  }
  // The row of little shops along the road side of the Pazar: flat roofs,
  // striped awnings over the aisle and roller shutters at the ends.
  function pazarKiosk(mesh,o) {
    const e=edges(o), v=o.variant, x0=e.x0+.55, x1=e.x1-.12, y0=e.y0+.08, y1=e.y1-.22, h=1.55;
    const wall=[white,grey,cream,white][v%4];
    block(mesh,x0,y0,x1,y1,.05,h,wall);
    block(mesh,x0-.05,y0-.05,x1+.07,y1+.07,h+.03,.11,v%3?grey:mat([140,110,92],"stucco"));
    box(mesh,(x0+x1)/2+.2,y0+.7,h+.14,.6,.5,.18,grey);
    const n=Math.max(4,Math.round((y1-y0)/.32)), w=(y1-y0)/n;
    for(let i=0;i<n;i++) {
      const a=y0+i*w, m=i%2?canvas:(v%2?awningRed:awningGreen);
      both(mesh,[[x0,a,1.5],[x0,a+w,1.5],[x0-.52,a+w,1.18],[x0-.52,a,1.18]],m);
      south(mesh,x0-.26,a+w/2,.62,.4,.06,crate,.04);
    }
    for(let i=0;i<3;i++) box(mesh,x0-.22,y0+.5+i*(y1-y0-1)/2,.05,.4,.5,.42,crate);
    for(let i=0;i<3;i++) box(mesh,x0-.22,y0+.5+i*(y1-y0-1)/2,.47,.32,.42,.09,produce[(v+i*2)%7]);
    // The south end: a shutter with painted figures, or an open counter.
    const cx=(x0+x1)/2;
    south(mesh,cx,y1,.08,x1-x0-.16,1.18,v%2?ink:mat([214,216,214]),.03);
    for(let z=.2;z<1.2;z+=.16) south(mesh,cx,y1,z,x1-x0-.2,.025,grey,.05);
    if(v%2) for(let i=0;i<5;i++) box(mesh,x0+.25+i*(x1-x0-.5)/4,y1+.03,.45+(i%2)*.14,.2,.05,.26,produce[(v+i)%7]);
    else for(const [u,m] of [[-.3,awningRed],[0,ink],[.3,mat([222,140,60])]]) {
      south(mesh,cx+u,y1,.38,.16,.42,m,.06); south(mesh,cx+u,y1,.83,.11,.12,ink,.06);
    }
    south(mesh,cx,y1,1.3,x1-x0,.24,v%2?awningRed:canvas,.08);
  }
  // The white peaked canopies of the café terrace at the foot of the market.
  function pazarTents(mesh,o) {
    const e=edges(o), n=Math.max(1,Math.floor(o.w/2)), span=o.w/n;
    for(let i=0;i<n;i++) {
      const x0=e.x0+i*span+.1, x1=x0+span-.2, y0=e.y0+.1, y1=e.y1-.2, cx=(x0+x1)/2, cy=(y0+y1)/2;
      for(const u of [x0+.05,x1-.05]) for(const n2 of [y0+.05,y1-.05]) box(mesh,u,n2,.05,.07,.07,1.55,iron);
      block(mesh,x0,y0,x1,y1,1.55,.09,canvas);
      hip(mesh,x0,y0,x1,y1,1.64,.68,white);
      box(mesh,cx,cy,.05,.06,.06,.55,iron); box(mesh,cx,cy,.6,.55,.55,.05,wood);
      for(const u of [-.48,.48]) { box(mesh,cx+u,cy,.05,.26,.26,.3,wood); box(mesh,cx+u*1.22,cy,.35,.05,.26,.32,wood); }
    }
  }
  // Plane trees of the market and the convent garden.
  function pazarPlane(mesh,o) {
    const e=edges(o), v=o.variant, cx=e.cx, cy=e.cy;
    lathe(mesh,cx,cy,.05,[[0,.2],[1.5,.13]],6,trunk);
    for(const [i,[dx,dy,z,r]] of [[0,0,1.5,1.05],[-.5,.3,2.0,.72],[.55,-.15,2.05,.75],[.05,.1,2.6,.66]].entries())
      lathe(mesh,cx+dx,cy+dy,z+noise(v,i,3)*.2,[[0,r*.5],[r*.35,r],[r*.72,r*.7],[r,r*.12]],7,i%2?leaf:leafDark,v+i);
  }

  // ------------------------------------------------------- the bakeries
  const shops=[
    {name:"PRERADA",board:mat([150,44,40]),letters:mat([250,228,160]),wall:stone,awning:awningRed},
    {name:"BOBIS",board:mat([40,84,132]),letters:mat([246,244,236]),wall:ochre,awning:blue},
    {name:"PEKARNA",board:mat([104,70,44]),letters:mat([244,222,170]),wall:cream,awning:mat([176,124,70])}
  ];
  // A street house on Zagrebačka with its bakery below: a lit window full of
  // loaves, the name over the door, a striped awning and a sign over the road.
  function bakery(mesh,o) {
    const e=edges(o), shop=shops[o.variant%shops.length], x0=e.x0+.6, x1=e.x1-.12, y0=e.y0+.12, y1=e.y1-.6;
    const upper=o.d>=5?2:1, ground=1.75, h=ground+upper*1.12+.1, w=x1-x0, cx=(x0+x1)/2;
    block(mesh,x0,y0,x1,y1,.05,h,shop.wall);
    block(mesh,x0-.03,y0-.03,x1+.03,y1+.03,.05,.2,stoneDark);
    block(mesh,x0-.07,y0-.07,x1+.07,y1+.07,h,.14,ashlar);
    hip(mesh,x0-.15,y0-.15,x1+.15,y1+.15,h+.14,.85,tiles[o.variant%3]);
    box(mesh,x0+.6,y0+.55,h+.4,.3,.3,.75,shop.wall);
    for(let l=0;l<upper;l++) {
      const z=ground+.28+l*1.12;
      for(let u=x0+.6;u<x1-.35;u+=1.05) pane(mesh,"s",y1,u,z,.38,.62,shutter[o.variant%3],(Math.floor(u*3)+l)%3===0);
      for(let u=y0+.65;u<y1-.35;u+=1.05) pane(mesh,"e",x1,u,z,.38,.62,shutter[o.variant%3],false);
    }
    // The shop window with shelves of bread, and the door.
    const win=w-1.25, wx=x0+.18+win/2;
    south(mesh,wx,y1,.3,win+.14,.82,trim,.03);
    south(mesh,wx,y1,.36,win,.7,mat([250,232,180]),.05);
    for(const z of [.4,.72]) {
      south(mesh,wx,y1,z-.04,win,.04,wood,.13);
      for(let u=wx-win/2+.16,i=0;u<wx+win/2-.08;u+=.27,i++) box(mesh,u,y1+.09,z,.19,.11,.11+(i%3)*.035,bread[i%2]);
    }
    south(mesh,x1-.55,y1,.06,.62,1.06,trim,.03);
    south(mesh,x1-.55,y1,.08,.5,.98,glass,.06);
    box(mesh,x1-.38,y1+.08,.55,.05,.05,.16,brass);
    // Awning, then the name board above it where it reads from the street.
    const n=Math.round(w/.34), step=w/n;
    for(let i=0;i<n;i++) {
      const a=x0+i*step;
      both(mesh,[[a,y1,1.36],[a+step,y1,1.36],[a+step,y1+.5,1.12],[a,y1+.5,1.12]],i%2?canvas:shop.awning);
      // The same awning over the pavement of Zagrebačka, along the west wall.
    }
    const m=Math.round((y1-y0)/.34), dy=(y1-y0)/m;
    for(let i=0;i<m;i++) {
      const a=y0+i*dy;
      both(mesh,[[x0,a,1.5],[x0,a+dy,1.5],[x0-.55,a+dy,1.16],[x0-.55,a,1.16]],i%2?canvas:shop.awning);
    }
    const size=Math.min(.14,(w-.2)/(shop.name.length*4));
    south(mesh,cx,y1,1.46,shop.name.length*size*4+.2,size*5+.14,shop.board,.1);
    text(mesh,shop.name,cx,y1+.12,1.53,size,shop.letters);
    // A round loaf on a bracket over the pavement.
    box(mesh,x0-.28,y1-.2,2.28,.56,.05,.05,iron);
    box(mesh,x0-.4,y1-.2,1.78,.42,.09,.42,shop.board);
    box(mesh,x0-.4,y1-.14,1.88,.3,.03,.22,bread[0]);
    // A rack of loaves and a sandwich board by the door.
    box(mesh,x0+.35,y1+.45,.05,.4,.05,.55,wood); box(mesh,x0+.35,y1+.49,.2,.3,.02,.26,shop.board);
    box(mesh,x1-.2,y1+.3,.05,.3,.3,.3,crate); for(const du of [-.07,.07]) box(mesh,x1-.2+du,y1+.3,.34,.1,.24,.14,bread[1]);
  }

  // ------------------------------------------------------- Radunica
  // Radunica's houses are the rough stone houses of Veli Varoš, with what the
  // lane itself shows: iron lanterns on brackets, downpipes, air conditioners,
  // flower pots by the doors.
  function lantern(mesh,x,y,z) {
    box(mesh,x+.16,y,z+.28,.34,.04,.04,iron);
    box(mesh,x+.3,y,z,.15,.15,.22,mat([250,214,130]));
    box(mesh,x+.3,y,z+.22,.22,.22,.06,iron); box(mesh,x+.3,y,z-.05,.11,.11,.05,iron);
  }
  function lived(mesh,x0,x1,y1,top,v) {
    if(v%4===0) lantern(mesh,x1,y1-.25,1.45);
    if(v%3===1) box(mesh,x1+.03,y1-.08,.05,.07,.07,top,iron);
    if(v%5===2) { south(mesh,x1-.45,y1,top*.62,.42,.3,white,.2); south(mesh,x1-.45,y1+.19,top*.62+.05,.28,.2,ink,.03); }
    if(v%4<2) for(const [i,u] of [x0+.2,x1-.2].entries()) {
      if((v>>i)&1) continue;
      box(mesh,u,y1+.16,.05,.2,.2,.18,mat([186,108,72]));
      lathe(mesh,u,y1+.16,.22,[[0,.11],[.13,.17],[.3,.05]],6,i?leaf:leafDark);
    }
    if(v%6===1) lathe(mesh,x0+.45,y1-.7,top+.55,[[0,.04],[.08,.22],[.12,.2]],8,white);
  }
  function radunicaHouse(mesh,o) {
    MarjanArt.draw(mesh,{...o,type:"stoneHouse"});
    const e=edges(o), v=o.variant;
    lived(mesh,e.x0+.12,e.x1-.14,e.y1-.34,v%3!==0?2.35:1.6,v);
  }
  // The taller three-floor neighbours in the same stone.
  function radunicaTall(mesh,o) {
    const e=edges(o), v=o.variant, x0=e.x0+.12, x1=e.x1-.14, y0=e.y0+.12, y1=e.y1-.34, h=3.35;
    const wall=[stone,stoneDark,mat([202,194,172],"brick"),ashlar][v%4], green=shutter[v%3];
    block(mesh,x0,y0,x1,y1,.05,h,wall);
    block(mesh,x0-.06,y0-.06,x1+.06,y1+.06,h,.1,ashlar);
    if(v%3===0) hip(mesh,x0-.12,y0-.12,x1+.12,y1+.12,h+.1,.75,tiles[v%3]);
    else gable(mesh,x0-.1,y0-.1,x1+.1,y1+.1,h+.1,.7,tiles[(v+1)%3],wall,v%3===1?"x":"y");
    box(mesh,x0+.45,y0+.5,h+.35,.24,.24,.75,wall); box(mesh,x0+.45,y0+.5,h+1.1,.34,.34,.08,tiles[v%3]);
    const n=Math.max(2,Math.floor((x1-x0)/.95)), gap=(x1-x0)/n;
    for(let l=0;l<3;l++) for(let i=0;i<n;i++) {
      const u=x0+gap*(i+.5);
      if(l===0 && i===0) { south(mesh,u,y1,.06,.5,1.02,trim,.03); south(mesh,u,y1,.08,.38,.94,wood,.06); continue; }
      pane(mesh,"s",y1,u,.45+l*1.05,.3,.5,green,(v+l+i)%4===0);
    }
    const m=Math.max(1,Math.floor((y1-y0)/1.05)), dy=(y1-y0)/m;
    for(let l=0;l<3;l++) for(let i=0;i<m;i++) pane(mesh,"e",x1,y0+dy*(i+.5),.45+l*1.05,.3,.5,green,false);
    lived(mesh,x0,x1,y1,h,v);
  }

  // ------------------------------------------------------- the tower
  // Jadran Business Tower: thirteen floors of dark blue glass with pale floor
  // lines, standing on a low white base, seen from all over Lučac.
  function jadranTower(mesh,o) {
    const e=edges(o), dark=mat([44,72,106]), mid=mat([58,94,132]), sheen=mat([108,152,182]), frame=mat([198,208,214]);
    const bx0=e.x0+.25, bx1=e.x1-.25, by0=e.y0+.25, by1=e.y1-.5;
    // The base: two floors, ribbon windows and a flat roof with plant on it.
    block(mesh,bx0,by0,bx1,by1,.05,1.9,white);
    block(mesh,bx0-.08,by0-.08,bx1+.08,by1+.08,1.92,.14,grey);
    for(const z of [.4,1.25]) {
      south(mesh,(bx0+bx1)/2,by1,z,bx1-bx0-.4,.46,glass,.04);
      east(mesh,bx1,(by0+by1)/2,z,by1-by0-.4,.46,glass,.04);
      for(let u=bx0+.6;u<bx1-.3;u+=.7) south(mesh,u,by1,z,.05,.46,white,.06);
    }
    south(mesh,(bx0+bx1)/2,by1,.06,1.5,.95,ink,.07);
    south(mesh,(bx0+bx1)/2,by1,1.06,2.1,.12,grey,.7);
    for(let i=0;i<4;i++) box(mesh,bx1-.6-i*.55,by1-.55,2.06,.4,.55,.24,grey);
    const x0=e.x0+.9, x1=x0+5.0, y0=e.y0+.75, y1=y0+4.0, base=2.06, floor=.92, floors=12;
    block(mesh,x0,y0,x1,y1,base,floors*floor,dark);
    for(let l=0;l<floors;l++) {
      const z=base+l*floor;
      south(mesh,(x0+x1)/2,y1,z+.3,x1-x0,.56,l%3===1?sheen:mid,.02);
      east(mesh,x1,(y0+y1)/2,z+.3,y1-y0,.56,l%3===1?mid:dark,.02);
      block(mesh,x0-.05,y0-.05,x1+.05,y1+.05,z+floor-.11,.11,frame);
    }
    for(let u=x0+.62;u<x1-.3;u+=.62) south(mesh,u,y1+.02,base,.045,floors*floor,frame,.03);
    for(let u=y0+.66;u<y1-.3;u+=.66) east(mesh,x1+.02,u,base,.045,floors*floor,frame,.03);
    // A diagonal gleam across the glass.
    for(let l=0;l<floors;l++) south(mesh,x0+.5+l*.33,y1+.01,base+l*floor+.34,.5,.48,mat([156,196,216]),.02);
    const top=base+floors*floor;
    block(mesh,x0-.1,y0-.1,x1+.1,y1+.1,top,.45,white);
    block(mesh,x0+.08,y0+.08,x1-.08,y1-.08,top+.4,.1,grey);
    south(mesh,(x0+x1)/2,y1+.1,top+.04,2.6,.38,blue,.04);
    text(mesh,"JADRAN",(x0+x1)/2,y1+.16,top+.08,.06,white);
    block(mesh,x0+.6,y0+.6,x0+2.4,y0+2.2,top+.45,.75,grey);
    for(const [u,n,h] of [[x1-.7,y0+.8,1.9],[x1-1.4,y0+.6,1.2],[x0+1.2,y0+1.2,1.5]]) {
      box(mesh,u,n,top+.45,.06,.06,h,iron); box(mesh,u,n,top+.45+h*.8,.34,.06,.05,iron);
    }
  }

  // ------------------------------------------------------- the quay
  // The Harbour Master's building at the end of the Riva: a rusticated ground
  // floor, four cream floors with pedimented windows, a red roof and, on the
  // harbour corner, a round bay under a green copper dome.
  function kapetanija(mesh,o) {
    const e=edges(o), wall=mat([232,212,176],"stucco"), rust=mat([206,196,172],"ashlar");
    const x0=e.x0+.2, x1=e.x1-.2, y1=e.y1-.35, yn=y1-4.3, y0=e.y0+.15, nx=x0+5.2;
    const ground=1.55, floor=1.02, h=ground+floor*4+.12;
    for(const [a,b,c,d] of [[x0,yn,x1,y1],[x0,y0,nx,yn]]) {
      block(mesh,a,b,c,d,.05,ground,rust);
      block(mesh,a,b,c,d,ground+.05,h-ground,wall);
      for(const z of [ground+.02,ground+floor+.02,h-.05]) block(mesh,a-.07,b-.07,c+.07,d+.07,z,.12,trim);
      block(mesh,a-.14,b-.14,c+.14,d+.14,h+.07,.14,trim);
    }
    hip(mesh,x0-.16,yn-.16,x1+.16,y1+.16,h+.21,1.25,tiles[1]);
    hip(mesh,x0-.16,y0-.16,nx+.16,yn+1.4,h+.215,1.15,tiles[0]);
    for(const u of [x0+3.2,x0+6.4,x0+9.2]) if(u<x1-.6) box(mesh,u,yn+1.1,h+.7,.3,.3,.8,wall);
    const face=(dir,at,from,to)=>{
      const count=Math.max(1,Math.floor((to-from)/1.02)), gap=(to-from)/count;
      for(let i=0;i<count;i++) {
        const u=from+gap*(i+.5), put=(z,w,hh,m,out)=>dir==="s"?south(mesh,u,at,z,w,hh,m,out):east(mesh,at,u,z,w,hh,m,out);
        for(const z of [.42,.8,1.16]) put(z,gap,.04,stoneDark,.02);
        archway(mesh,dir,at,u,.3,.46,1.02,glass,trim);
        for(let l=0;l<4;l++) {
          const z=ground+.24+l*floor;
          put(z-.06,.54,.74,trim,.035); put(z,.4,.62,glass,.06); put(z,.035,.62,trim,.08);
          if(l===1) { put(z+.7,.64,.07,rust,.14); put(z+.77,.4,.07,rust,.1); }
          else put(z+.66,.56,.07,rust,.1);
          if(l===0 && i%2===0) put(z-.14,.6,.07,rust,.16);
        }
      }
    };
    face("s",y1,x0+2.0,x1-.1);
    face("e",x1,yn+.15,y1-.1);
    face("e",nx,y0+.15,yn-.1);
    // The entrance and the long balcony over it.
    const mid=(x0+2+x1)/2;
    archway(mesh,"s",y1+.04,mid,.06,.9,1.35,wood,trim);
    south(mesh,mid,y1+.05,1.36,2.9,.2,white,.06);
    text(mesh,"KAPETANIJA",mid,y1+.13,1.38,.032,blue);
    south(mesh,mid,y1,ground+floor+.04,3.4,.12,rust,.5);
    south(mesh,mid,y1+.44,ground+floor+.5,3.4,.06,trim,.08);
    for(let u=mid-1.6;u<=mid+1.61;u+=.27) south(mesh,u,y1+.46,ground+floor+.14,.07,.38,trim,.06);
    for(const [u,m] of [[mid-1.2,awningRed],[mid+1.2,blue]]) {
      box(mesh,u,y1+.52,ground+floor+.5,.05,.05,.95,iron); box(mesh,u+.24,y1+.52,ground+floor+1.16,.42,.03,.27,m);
    }
    // The rounded corner and its dome.
    const cx=x0+1.05, cy=y1-1.0, r=1.22;
    lathe(mesh,cx,cy,.05,[[0,r],[ground,r]],16,rust);
    lathe(mesh,cx,cy,ground+.05,[[0,r*.98],[h-ground+.35,r*.98]],16,wall);
    for(const z of [ground+.02,ground+floor+.02,h-.05,h+.36]) lathe(mesh,cx,cy,z,[[0,r+.09],[.12,r+.09]],16,trim);
    for(let l=0;l<4;l++) for(const a of [.42,1.02,1.62,2.22,2.82]) {
      const z=ground+.24+l*floor, u=cx+Math.cos(a)*r, n=cy+Math.sin(a)*r;
      box(mesh,u,n,z-.05,.08,.5,.72,trim,1,a); box(mesh,u+Math.cos(a)*.03,n+Math.sin(a)*.03,z,.08,.34,.6,glass,1,a);
    }
    lathe(mesh,cx,cy,h+.48,[[0,1.0],[.78,.98]],8,wall,Math.PI/8);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      box(mesh,cx+Math.cos(a)*.93,cy+Math.sin(a)*.93,h+.62,.08,.28,.5,glass,1,a);
    }
    lathe(mesh,cx,cy,h+1.26,[[0,1.14],[.12,1.14]],8,trim,Math.PI/8);
    lathe(mesh,cx,cy,h+1.38,[[0,1.05],[.35,.99],[.72,.78],[1.02,.46],[1.14,.3]],8,copper,Math.PI/8);
    lathe(mesh,cx,cy,h+2.52,[[0,.3],[.4,.28]],8,copperDark,Math.PI/8);
    lathe(mesh,cx,cy,h+2.92,[[0,.38],[.18,.3],[.4,.05]],8,copper);
    box(mesh,cx,cy,h+3.3,.05,.05,.7,brass);
  }
  // Turistička palača beside it: a low stone block with arched shop fronts.
  function turistPalace(mesh,o) {
    const e=edges(o), x0=e.x0+.2, x1=e.x1-.2, y0=e.y0+.2, y1=e.y1-.45;
    block(mesh,x0,y0,x1,y1,.05,2.45,pale);
    block(mesh,x0-.08,y0-.08,x1+.08,y1+.08,2.45,.16,trim);
    block(mesh,x0+.1,y0+.1,x1-.1,y1-.1,2.58,.08,grey);
    for(let u=x0+.65;u<x1-.3;u+=1.05) { archway(mesh,"s",y1,u,.08,.62,1.2,glass,ashlar); pane(mesh,"s",y1,u,1.6,.34,.56,shutter[1],true); }
    for(let u=y0+.6;u<y1-.3;u+=1.0) { archway(mesh,"e",x1,u,.08,.55,1.2,glass,ashlar); pane(mesh,"e",x1,u,1.6,.34,.56,shutter[1],false); }
    south(mesh,(x0+x1)/2,y1,1.37,x1-x0,.14,ashlar,.14);
    for(let i=0;i<3;i++) box(mesh,x0+.9+i*1.5,y0+.8,2.66,.6,.5,.16,white);
  }
  // What is left of the old quarantine houses (the lazareti): broken stone walls
  // with a few arches, grass between them.
  function lazaretRuin(mesh,o) {
    const e=edges(o), v=o.variant;
    for(const [i,u] of [.3,1.2,2.1,3.0,3.9].entries()) {
      if(u>o.w-.4) break;
      const h=.45+noise(v,i,7)*.95;
      box(mesh,e.x0+u,e.y0+.4,.05,.62,.34,h,i%2?stone:stoneDark);
      box(mesh,e.x0+u,e.y1-.6,.05,.62,.34,.3+noise(v,i,8)*.6,i%2?stoneDark:stone);
    }
    for(const n of [1.2,2.1]) if(n<o.d-.5) box(mesh,e.x0+.3,e.y0+n,.05,.34,.6,.5+noise(v,n,9)*.5,stone);
    archway(mesh,"s",e.y0+.57,e.x0+1.65,.06,.6,.9,ink,ashlar);
    lathe(mesh,e.x1-.8,e.cy,.04,[[0,.45],[.16,.3],[.26,.05]],7,leaf);
  }

  // ------------------------------------------------------- the donkey
  // Spomenik tovaru on Radunica, after the bronze itself: sat back on its
  // haunches, forelegs braced, neck stretched and head thrown up to bray, its
  // long ears swept back. Behind it the stone steps with the red and blue rail.
  function donkeyStatue(mesh,o) {
    const e=edges(o), bronze=mat([150,112,72]), gleam=mat([190,150,98]), shade=mat([106,82,60]);
    const cx=e.x0+1.25, cy=e.y1-.95;
    block(mesh,cx-.95,cy-.5,cx+1.0,cy+.55,.05,.1,mat([190,186,172],"ashlar"));
    // Steps climbing behind, with the handrail.
    for(let i=0;i<4;i++) block(mesh,e.x0+.3+i*.55,e.y0+.15,e.x0+.85+i*.55,e.y0+1.0,.05,.62-i*.15,ashlar);
    for(let i=0;i<9;i++) {
      const u=e.x0+.35+i*.25, z=1.45-i*.075, m=i<4?blue:awningRed;
      box(mesh,u,e.y0+1.06,z,.27,.09,.09,m);
      if(i===0 || i===4 || i===8) box(mesh,u,e.y0+1.06,.05,.09,.09,z,m);
    }
    const figure=mesh.length;
    const E=(dx,dy,z,w,d,h,m,turn=0)=>box(mesh,cx+dx,cy+dy,z,w,d,h,m,1,turn);
    const ball=(dx,dy,z,r,h,m,stretch=1)=>lathe(mesh,cx+dx,cy+dy,z,[[0,r*.45],[h*.22,r*.9],[h*.55,r],[h*.82,r*.8],[h,r*.3]],9,m,0,stretch);
    // Haunches on the ground, hocks and hooves folded forward, the tail round.
    ball(-.52,0,.17,.38,.66,bronze);
    for(const n of [-.27,.27]) { E(-.34,n,.13,.62,.19,.17,shade); E(-.02,n,.13,.24,.22,.14,bronze); }
    E(-.86,.12,.2,.18,.14,.42,shade,.6); E(-.74,.34,.12,.34,.13,.13,shade,.5);
    // The barrel rising to the shoulders.
    for(const [dx,z,r] of [[-.24,.4,.3],[0,.52,.29],[.22,.68,.3]]) ball(dx,0,z,r,.5,bronze);
    // Braced forelegs.
    for(const n of [-.2,.2]) {
      E(.42,n,.15,.17,.17,.74,bronze); E(.45,n,.13,.29,.23,.17,shade); E(.34,n,.74,.22,.19,.26,bronze);
    }
    // Neck stretched upward, then the head thrown back with an open mouth.
    for(const [dx,z,r] of [[.3,1.0,.21],[.34,1.2,.18],[.37,1.4,.16],[.4,1.57,.15]]) ball(dx,0,z,r,.3,gleam);
    E(.24,0,1.02,.09,.11,.66,shade);
    ball(.45,0,1.72,.19,.3,bronze,1.15);
    for(const [dx,z] of [[.58,1.93],[.64,2.04],[.7,2.14]]) E(dx,0,z,.2,.2,.13,gleam);
    E(.63,0,1.8,.24,.17,.08,shade); E(.77,0,2.24,.08,.19,.07,shade);
    for(const n of [-.11,.11]) E(.52,n,1.95,.06,.05,.06,ink);
    // The long ears, laid back.
    for(const n of [-.14,.14]) for(const [dx,z] of [[.3,1.93],[.17,1.97],[.04,2.0],[-.09,2.0]])
      E(dx,n*(1+(.3-dx)),z,.17,.09,.075,dx<0?shade:bronze);
    // Drawn larger about its own feet.
    for(let i=figure;i<mesh.length;i++) {
      const f=mesh[i];
      mesh[i]={...f,vertices:f.vertices.map(([x,y,z])=>[cx+(x-cx)*1.3,cy+(y-cy)*1.3,z*1.35])};
    }
    // The plaque on its stone.
    block(mesh,cx+.55,cy+.62,cx+1.15,cy+.9,.05,.08,trim);
    for(let i=0;i<3;i++) box(mesh,cx+.85,cy+.69+i*.07,.13,.4,.025,.012,iron);
    lathe(mesh,e.x1-.4,e.y0+.55,.05,[[0,.14],[2.0,.1]],7,trunk);
    for(const [dx,dy,z,r] of [[0,0,1.9,.6],[-.35,.1,2.3,.45],[.2,-.1,2.55,.4]])
      lathe(mesh,e.x1-.4+dx,e.y0+.55+dy,z,[[0,r*.5],[r*.4,r],[r*.8,r*.6],[r*1.05,r*.1]],7,dx?leaf:leafDark);
  }

  // ------------------------------------------------------- OŠ Lučac
  // The primary school on Omiška, from its photographs: three storeys of
  // window ribbons over pale yellow bands, pale blue uprights between the
  // bays, thin sunshades and a flat roof with a metal frame at the eave. It
  // stands above a yard wall painted end to end, with a railing on top. A
  // wing goes north at the east end, the hall stands apart to the west.
  const render=mat([232,224,200]), renderDark=mat([188,178,156]), roofFlat=mat([224,224,218]), plant=mat([150,156,160]);
  const yellow=mat([236,222,140]), pillar=mat([126,166,214]), frameWhite=mat([238,240,238]), curtain=mat([172,206,232]);
  const pane5=mat([74,122,172]), eave=mat([138,146,154]), muralBase=mat([196,198,196]), muralBlue=mat([52,92,170]);
  function classrooms(mesh,x0,y0,x1,y1,floors,base) {
    const floor=.92, h=base+floors*floor+.1, bay=1.45;
    block(mesh,x0,y0,x1,y1,.05,h,render);
    const bays=Math.max(2,Math.round((x1-x0)/bay)), bw=(x1-x0)/bays;
    const ends=Math.max(1,Math.round((y1-y0)/bay)), ew=(y1-y0)/ends;
    for(let l=0;l<floors;l++) {
      const z=base+l*floor;
      south(mesh,(x0+x1)/2,y1,z,x1-x0,.3,yellow,.04);
      east(mesh,x1,(y0+y1)/2,z,y1-y0,.3,yellow,.04);
      for(let i=0;i<bays;i++) {
        const u=x0+(i+.5)*bw;
        south(mesh,u,y1,z+.3,bw-.06,.57,frameWhite,.035);
        for(const n of [-1,0,1]) south(mesh,u+n*(bw-.2)/3,y1,z+.34,(bw-.32)/3,.34,(i+l+n)%3?curtain:pane5,.055);
        south(mesh,u,y1,z+.72,bw-.18,.11,pane5,.055);
      }
      for(let i=0;i<ends;i++) {
        const u=y0+(i+.5)*ew;
        east(mesh,x1,u,z+.3,ew-.06,.57,frameWhite,.035);
        east(mesh,x1,u,z+.34,ew-.34,.48,pane5,.055);
      }
      // The sunshade over the lower two ribbons.
      if(l<floors-1) box(mesh,(x0+x1)/2,y1+.17,z+floor-.04,x1-x0,.34,.05,eave);
    }
    for(let i=0;i<=bays;i++) box(mesh,x0+i*bw,y1+.06,base,.14,.14,floors*floor+.12,pillar);
    for(let i=1;i<=ends;i++) box(mesh,x1+.06,y0+(i-.5)*ew+ew/2,base,.14,.14,floors*floor+.12,pillar);
    block(mesh,x0+.04,y0+.04,x1-.04,y1-.04,h,.06,roofFlat);
    box(mesh,(x0+x1)/2,y1+.22,h+.06,x1-x0+.3,.46,.07,eave);
    box(mesh,(x0+x1)/2,y1+.43,h+.13,x1-x0+.3,.05,.14,eave);
    for(let i=0;i<=bays;i++) box(mesh,x0+i*bw,y1+.25,h-.08,.06,.45,.16,iron);
    for(let u=x0+1.6;u<x1-1.4;u+=3.4) box(mesh,u,(y0+y1)/2,h+.06,.9,.7,.2,plant);
    return h;
  }
  // The yard wall: stripes in the club's blue and red, lettering and a portrait.
  function mural(mesh,x0,x1,y) {
    const h=1.0;
    block(mesh,x0,y-.22,x1,y,.05,h,muralBase);
    south(mesh,(x0+x1)/2,y,.28,x1-x0,.16,muralBlue,.02);
    south(mesh,(x0+x1)/2,y,.62,x1-x0,.13,awningRed,.02);
    // Big black letters with white edges.
    for(let u=x0+.35,i=0;u<x1-.6;u+=.52,i++) {
      if(i%9>6) continue;
      south(mesh,u,y,.2+(i%3)*.05,.34,.6,canvas,.035);
      south(mesh,u,y,.24+(i%3)*.05,.24,.5,ink,.05);
      south(mesh,u+.04*(i%2?1:-1),y,.4+(i%4)*.06,.1,.1,canvas,.065);
    }
    const face=x0+(x1-x0)*.8;
    south(mesh,face,y,.08,.95,.95,frameWhite,.07);
    south(mesh,face,y,.54,.66,.46,ink,.09); south(mesh,face,y,.3,.42,.46,mat([206,160,128]),.11);
    south(mesh,face,y,.54,.4,.09,ink,.13); south(mesh,face,y,.1,.7,.2,muralBlue,.11);
    block(mesh,x0,y-.26,x1,y+.04,h+.05,.07,renderDark);
    for(let u=x0+.15;u<x1;u+=.3) box(mesh,u,y-.11,h+.12,.04,.04,.42,iron);
    block(mesh,x0,y-.14,x1,y-.08,h+.52,.05,iron);
  }
  function school(mesh,o) {
    const e=edges(o), x0=e.x0+.1, x1=e.x1-.1, y1=e.y1-.75, way=e.x1-2.4;
    const h=classrooms(mesh,x0,e.y0+.1,x1,y1,3,.95);
    block(mesh,x0,e.y0+.1,x1,y1+.02,.05,.9,stone);
    mural(mesh,x0,way-.85,e.y1-.05); mural(mesh,way+.85,x1,e.y1-.05);
    // Steps up through the gap in the wall to the doors, and the name.
    for(let i=0;i<4;i++) block(mesh,way-.85,y1+.1,way+.85,e.y1-.05-i*.15,.05+i*.22,.22,i%2?ashlar:stoneDark);
    south(mesh,way,y1,.95,1.4,.92,trim,.09); south(mesh,way,y1,.97,1.22,.84,glass,.12);
    south(mesh,way,y1,.97,.07,.84,trim,.15);
    box(mesh,way,y1+.36,1.9,2.2,.62,.1,renderDark);
    const size=.14, name="OŠ LUČAC", step=size*4, sx=way-3.4, left=sx-(name.length*step-size)/2;
    south(mesh,sx,y1,h-.06,name.length*step+.3,size*5+.5,blue,.55);
    text(mesh,"OS LUCAC",sx,y1+.57,h+.05,size,canvas);
    for(const n of [1,5]) for(const [dx,dz] of [[0,1],[1,0],[2,1]])
      box(mesh,left+n*step+(dx+.5)*size,y1+.57,h+.05+5*size+.04+dz*size*.6,size,.04,size*.6,canvas,1.15);
  }
  function schoolWing(mesh,o) {
    const e=edges(o);
    classrooms(mesh,e.x0+.1,e.y0+.1,e.x1-.1,e.y1,2,.95);
    block(mesh,e.x0+.1,e.y0+.1,e.x1-.1,e.y1,.05,.9,stone);
  }
  function schoolGym(mesh,o) {
    const e=edges(o), x0=e.x0+.15, x1=e.x1-.2, y0=e.y0+.15, y1=e.y1-.2;
    block(mesh,x0,y0,x1,y1,.05,2.5,render);
    block(mesh,x0-.04,y0-.04,x1+.04,y1+.04,.05,.3,stoneDark);
    block(mesh,x0-.09,y0-.09,x1+.09,y1+.09,2.55,.14,renderDark);
    block(mesh,x0+.1,y0+.1,x1-.1,y1-.1,2.69,.05,roofFlat);
    for(let u=x0+.7;u<x1-.5;u+=1.1) { south(mesh,u,y1,1.6,.82,.62,trim,.03); south(mesh,u,y1,1.64,.72,.54,glass,.05); }
    for(let u=y0+.7;u<y1-.5;u+=1.1) { east(mesh,x1,u,1.6,.82,.62,trim,.03); east(mesh,x1,u,1.64,.72,.54,glass,.05); }
    south(mesh,x0+1.0,y1,.06,.95,1.0,trim,.03); south(mesh,x0+1.0,y1,.08,.8,.92,wood,.06);
  }
  // The blue-grey house on Vrzov dolac, beside the Lučac school.
  function vrzovHouse(mesh,o) {
    const {x0,y0,x1,y1,cx,cy}=edges(o);
    const left=x0+.92, right=x1-.24, back=y0+.19, front=y1-.66, eaves=2.83;
    const wall=mat([181,198,207],"stucco"), sill=mat([231,224,211],"ashlar");
    const slate=mat([57,83,103]), roofTile=mat([198,100,76],"pantile");
    block(mesh,left,back,right,front,.05,.25,ashlar);
    block(mesh,left,back,right,front,.30,eaves-.30,wall);
    block(mesh,left-.09,back-.09,right+.09,front+.09,eaves,.09,sill);
    hip(mesh,left-.15,back-.13,right+.15,front+.14,eaves+.09,1.04,roofTile);

    const gap=(right-left)/7;
    for (let i=0;i<7;i++) {
      const u=left+gap*(i+.5);
      const balcony=i===1 || i===5;
      pane(mesh,"s",front,u,.54,.32,.62,slate,i===0 || i===6);
      if (balcony) {
        south(mesh,u,front,1.34,.48,1.0,sill,.044);
        south(mesh,u,front,1.37,.35,.93,slate,.077);
        box(mesh,u,front+.25,1.28,1.13,.59,.11,sill);
        box(mesh,u,front+.50,1.65,1.07,.042,.05,iron);
        for (const dx of [-.51,-.26,0,.26,.51])
          box(mesh,u+dx,front+.50,1.39,.035,.045,.27,iron);
        for (const dx of [-.51,.51])
          box(mesh,u+dx,front+.27,1.65,.041,.48,.05,iron);

        const dormerY=front-.57, z=3.24, half=.49;
        block(mesh,u-half,dormerY-.52,u+half,dormerY,z-.14,.53,wall);
        pane(mesh,"s",dormerY,u-.19,z,.23,.22,slate,false);
        pane(mesh,"s",dormerY,u+.19,z,.23,.22,slate,false);
        hip(mesh,u-half-.06,dormerY-.62,u+half+.06,dormerY+.09,z+.39,.43,roofTile);
      } else {
        pane(mesh,"s",front,u,1.70,.35,.65,slate,false);
      }
    }
    for (const u of [back+.54,cy,front-.52]) {
      pane(mesh,"e",right,u,.55,.34,.59,slate,false);
      pane(mesh,"e",right,u,1.69,.34,.66,slate,false);
    }
    for (const u of [left+.15,right-.14])
      south(mesh,u,front,.28,.055,2.54,slate,.10);

    // Inset skylights follow the roof pitch between the dormers.
    for (const u of [left+.72,cx-.17,cx+.75,right-.70]) {
      const a=front-.38,b=front-.71;
      const z=2.96, slope=2.08/(front-back+.27);
      surface(mesh,[[u-.11,b,z+(front+.14-b)*slope],[u+.11,b,z+(front+.14-b)*slope],
        [u+.11,a,z+(front+.14-a)*slope],[u-.11,a,z+(front+.14-a)*slope]],glass);
    }
    box(mesh,cx+.18,cy,3.76,.28,.31,.53,ashlar);
    box(mesh,cx+.18,cy,4.28,.35,.38,.075,sill);
    block(mesh,x0+.11,front-1.21,left,front+.09,.05,.65,wall);
    block(mesh,x0+.06,front-1.29,left+.02,front+.19,.7,.095,sill);
  }

  const arts={school,schoolWing,schoolGym,vrzovHouse,donkeyStatue,dominicanChurch,dominicanCloister,pazarStall,pazarKiosk,pazarTents,pazarPlane,splitBakery:bakery,radunicaHouse,radunicaTall,
    jadranTower,kapetanija,turistPalace,lazaretRuin};
  function draw(mesh,o) {
    if(!Object.hasOwn(arts,o.type)) return false;
    arts[o.type](mesh,o);
    return true;
  }

  // ------------------------------------------------------------ the ground
  const sites=[
    {name:"OŠ Lučac",title:"OŠ Lučac · Primary school",approach:[124,1],bounds:[108,-7,136,3],mapOverview:true},
    {name:"Spomenik tovaru",title:"Spomenik tovaru · The donkey of Radunica",approach:[120,19],bounds:[119,14,126,20],mapOverview:true},
    {name:"Radunica",title:"Radunica · The stone lane of Lučac",approach:[123,20],bounds:[105,13,141,24]},
    {name:"Zagrebačka",title:"Zagrebačka · The bakeries: Prerada, Bobis",approach:[96,22],bounds:[96,17,104,36]},
    {name:"Jadran Business Tower",title:"Jadran Business Tower · Above the police station",approach:[142,29],bounds:[141,24,153,35],mapOverview:true},
    {name:"Lučka kapetanija",title:"Lučka kapetanija · The domed Harbour Office",approach:[61,61],bounds:[50,53,75,66],mapOverview:true},
    {name:"Gat sv. Nikole",title:"Gat sv. Nikole · The old pier",approach:[42,63],bounds:[36,60,50,66]}
  ];

  // Radunica leaves Zagrebačka north of the bakeries, dips south and runs east.
  const radunica=[[95,15],[103,15],[106,17],[108,19],[118,20],[126,21],[134,21],[140,19],[153,19]];
  // The narrow ways between Radunica and Zvonimira, and up to the northern lanes.
  const alleys=[[[111,19],[111,35]],[[125,21],[125,35]],[[139,20],[139,35]],[[118,1],[118,20]],[[133,1],[133,21]],
    [[96,8],[106,8],[118,7],[153,7]]];

  function stamp({fill,place,tile,lane}) {
    const paint=(x,y,w,d,code)=>fill(x,y,w,d,code);
    // Old paving over the whole quarter, then the stone lanes.
    paint(67,0,87,46,"q");
    for(const path of [radunica,...alleys]) lane(path,2,"s");

    // The donkey in its little square off the north side of the lane.
    paint(119,14,9,6,"s");
    place("donkeyStatue",121,16,3,3,"m",0);

    // --- Outside the Silver Gate: the church, the convent and its garden.
    paint(67,0,2,46,"s");
    place("dominicanChurch",70,27,9,4,"h",0);
    place("dominicanCloister",70,31,9,8,"h",0);
    paint(69,39,11,7,"g");
    paint(69,42,11,1,"b");
    for(const [i,[x,y]] of [[69,39],[72,40],[75,39],[78,40],[69,43],[73,44],[77,43]].entries()) place("pazarPlane",x,y,2,2,"t",i+3);
    place("bench",71,45,2,1,"m"); place("bench",75,45,2,1,"m");

    // --- The Pazar. Stall aisles north of the gate and along the convent wall;
    // the Decumanus stays open from the Silver Gate to the far side.
    for(const [i,[x,y]] of [[70,9],[74,9],[78,9],[70,14],[74,14],[78,14],[70,19],[74,19],[78,19],
      [81,27],[81,31],[81,35],[81,39],[81,9],[81,14],[81,19]].entries()) place("pazarStall",x,y,3,2,"m",i);
    for(const [i,y] of [9,14,20,27,33,39].entries()) place("pazarKiosk",85,y,3,4+(i<2?0:1),"h",i);
    for(const [i,[x,y]] of [[73,3],[84,4],[72,22]].slice(0,2).entries()) place("pazarPlane",x,y,2,2,"t",i);
    for(const [x,y] of [[84,25],[80,23],[84,45]]) place("pazarPlane",x,y,1,1,"t",x);
    place("pazarTents",70,3,6,3,"m"); place("pazarTents",80,45,6,2,"m");
    for(const [x,y] of [[79,3],[81,4],[77,5]]) place("netBasket",x,y,2,1,"m",x);
    place("splitBakery",70,1,4,3,"h",2);
    for(const [i,[x,y]] of [[77,0],[81,0],[85,0]].entries()) place("radunicaHouse",x,y,3,3,"h",i*5+1);

    // --- Zagrebačka's east side: the bakeries, each a house of its own with a
    // passage beside it so that its shop front and sign face the walker.
    place("house",104,1,6,5,"h",4101); place("radunicaTall",111,2,4,4,"h",2);
    place("radunicaHouse",97,9,4,4,"h",7); place("radunicaTall",101,9,4,3,"h",5);
    place("splitBakery",97,18,6,4,"h",0);
    place("splitBakery",97,25,6,4,"h",1);
    place("radunicaHouse",97,32,5,3,"h",3);
    paint(97,22,9,3,"s"); paint(97,29,9,3,"s"); paint(103,18,3,17,"s");
    place("cafe",103,22,3,2,"m",1); place("cafe",103,29,3,2,"m",2);
    for(const [x,y] of [[96,23],[96,30],[105,19]]) place("bollard",x,y,1,1,"m");

    // --- The Jadran tower and its forecourt.
    place("jadranTower",143,24,8,9,"h",0);
    for(let x=143;x<151;x+=2) place("parkedCar",x,33,1,2,"m",x);
    for(const [x,y] of [[141,24],[141,32],[151,24],[151,33]]) place("streetTree",x,y,1,1,"t",x+y);

    paint(141,23,2,12,"s");

    // --- OŠ Lučac, in the open ground under Zvonimirova: the long block, its
    // north wing, the hall to the west and the yard to the south.
    paint(108,-4,35,5,"q");
    place("school",117,-4,19,4,"h",0);
    place("schoolWing",128,-6,7,2,"h",0);
    place("schoolGym",110,-4,4,4,"h",0);
    place("vrzovHouse",137,-4,7,4,"h");
    paint(118,0,17,8,"s");
    // Below the forecourt, old stone houses with lanes between them.
    for(const [x,w,v] of [[118,4,31],[123,3,77],[127,4,154],[132,3,206]]) place("radunicaHouse",x,3,w,3,"h",v);
    for(const [x,y] of [[115,-3],[115,0]]) place("streetTree",x,y,1,1,"t",x+y);
    for(const x of [122,126,129]) place("bench",x,7,2,1,"m");

    // --- Stone houses, packed in rows along the lanes. A house goes where the
    // paving is free and nothing has been put; gaps open between every few.
    let n=0;
    const free=(x,y,w,d)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)!=="q") return false;
      return true;
    };
    for(const [from,to,rows] of [[106,141,[2,9,13,24,28,32]],[143,152,[2,9,13]],[97,106,[13]],[134,141,[16]]]) {
      for(const y of rows) for(let x=from;x<to;) {
        const r=noise(x,y,501), w=Math.min([3,4,3,2][Math.floor(r*4)],to-x);
        if(w<2) break;
        // A house may stand a tile back or forward, as the lane allows.
        const spot=[0,-1,1].map(dy=>y+dy).find(yy=>yy>0 && free(x,yy,w,4));
        const short=spot===undefined ? [0,1].map(dy=>y+dy).find(yy=>free(x,yy,w,3)) : undefined;
        if(spot===undefined && short===undefined) { x++; continue; }
        const at=spot??short, d=spot===undefined?3:noise(x,at,503)>.45?4:3, v=Math.floor(noise(x,at,502)*977);
        place(noise(x,at,504)>.66?"radunicaTall":"radunicaHouse",x,at,w,d,"h",v);
        x+=w+(++n%3===0?1:0);
      }
    }
    // What gaps are left take a small old house each, but only where a lane can
    // run right round it, and that lane is paved in polished stone. West of 97
    // (107 above y 9) is left for Zagrebačka, stamped after this.
    const lanes=(x,y,w,d)=>{
      for(let j=y-1;j<=y+d;j++) for(let i=x-1;i<=x+w;i++) {
        const inside=i>=x && i<x+w && j>=y && j<y+d, t=tile(i,j);
        if(inside ? t!=="q" : t!=="q" && t!=="s" && t!=="p") return false;
      }
      return true;
    };
    for(const [w,d] of [[4,3],[3,3],[3,2],[2,3],[2,2]]) for(let y=-3;y<=34-d;y++) for(let x=y<9?107:97;x<=152-w;x++) {
      if(!lanes(x,y,w,d)) continue;
      place(d>2 && noise(x,y,707)>.7?"radunicaTall":"radunicaHouse",x,y,w,d,"h",Math.floor(noise(x,y,708)*977));
      for(let j=y-1;j<=y+d;j++) for(let i=x-1;i<=x+w;i++) if(tile(i,j)==="q") paint(i,j,1,1,"s");
    }

    // Little courts get a pot of oleander, a fig or a bench.
    for(let y=2;y<35;y+=3) for(let x=97;x<153;x+=4) {
      const m=noise(x,y,611);
      if(m<.55 || !free(x-1,y-1,3,3)) continue;
      place(m>.86?"olive":m>.72?"oleander":"stonePlanter",x,y,1,1,m>.72?"t":"m",Math.floor(m*90));
    }
    // South of Zvonimira: the houses of Sv. Petar above the port.
    for(let x=97;x<151;) {
      const r=noise(x,43,505), w=[4,3,4,5][Math.floor(r*4)];
      if(x+w>151) break;
      place(r>.6?"radunicaTall":"radunicaHouse",x,43,w,3,"h",Math.floor(noise(x,43,506)*977));
      x+=w+(r>.45?1:0);
    }

    // --- The quay at the end of the Riva: the Harbour Office, the tourist
    // palace, the remains of the lazareti, the parking strip and the old pier.
    paint(52,53,31,13,"k");
    paint(36,60,16,6,"k");
    paint(50,62,33,2,"r");
    paint(50,53,2,7,"q");
    place("kapetanija",52,53,13,8,"h",0);
    place("turistPalace",66,53,8,4,"h",0);
    place("lazaretRuin",75,53,5,4,"m",2);
    place("pazarTents",66,57,6,3,"m",1);
    place("cafe",73,58,3,2,"m",1);
    for(const [x,y] of [[77,58],[80,55],[81,58]]) place("pazarPlane",x,y,2,2,"t",x);
    for(let x=53;x<82;x+=2) if(x!==61 && noise(x,61,9)>.18) place("parkedCar",x,60,1,2,"m",x);
    for(const x of [54,60,66,72,78]) place("bollard",x,65,1,1,"m");
    for(const x of [38,42,46,49]) place("pine",x,61,1,1,"t",x);
    for(const x of [40,45]) place("bench",x,64,2,1,"m");
    place("marketKiosk",48,60,2,2,"h",2);
    place("lanternPost",36,64,1,1,"m");
    place("yacht",56,66,10,3,null,1);
  }

  return {draw,stamp,sites,types:Object.keys(arts),radunica};
})();
