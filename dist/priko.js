"use strict";

// Priko vode: the stretch of Solin between the head of the bay and the road to
// Klis, laid out on the rows the widened Kaštela Bay opened up. Drawn from
// photographs of Solin: rubble-stone houses under old tiles, a chapel with a
// bell-cote, the white parish church and its slim tower, the mills and trout
// channels on the Jadro, willows over paved riverside paths, vegetable plots,
// vine rows, a bowls court and a car the ivy has taken.
//
// build({fill,place,tile,objects,sites}) lays it out in map coordinates (rows
// -179 to -120). draw(mesh,o) returns true for the art types below.
const Priko=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const rubble=mat([196,184,160],"stone"), rubbleDark=mat([172,160,138],"stone"), quoin=mat([226,216,192],"ashlar");
  const white=mat([240,236,224],"stucco"), lime=mat([232,224,204],"ashlar"), concrete=mat([176,174,166],"stone");
  const tiles=[mat([196,104,68],"pantile"),mat([214,128,82],"pantile"),mat([170,88,62],"pantile"),mat([186,120,92],"pantile")];
  const slate=mat([150,142,128],"stone");
  const glass=mat([52,70,88]), ink=mat([46,44,42]), iron=mat([66,70,72]), frame=mat([242,238,228]);
  const timber=mat([116,78,48]), darkTimber=mat([86,58,40]);
  const shutters=[mat([52,106,86]),mat([66,96,128]),mat([128,76,52]),mat([138,56,56]),mat([188,180,160])];
  const renders=[[238,214,184],[232,196,160],[244,232,206],[222,186,150],[214,206,190],[246,222,160],[228,170,148],[202,214,208]]
    .map(c=>mat(c,"stucco"));
  const leaf=[mat([92,128,66],"grass"),mat([116,148,74],"grass"),mat([76,112,62],"grass"),mat([138,164,84],"grass")];
  const ivy=mat([70,108,56],"grass"), vine=mat([96,136,60],"grass"), grape=mat([96,60,110]);
  const soil=mat([128,98,70],"earth"), sand=mat([206,176,128],"earth"), water=mat([62,150,160],"adriatic");
  const flowers=[mat([206,72,84]),mat([232,190,70]),mat([196,96,170]),mat([240,240,236])];
  const rust=mat([168,108,66]), mustard=mat([214,184,96]), rubberTyre=mat([34,36,38]);
  const face=(mesh,a,b,c,d,m)=>{ surface(mesh,[a,b,c,d],m); surface(mesh,[d,c,b,a],m); };

  // A pitched roof over x0..x1, y0..y1. The ridge runs the long way; gable
  // ends are filled with the wall material.
  function gable(mesh,x0,y0,x1,y1,z,h,roof,wall) {
    const cx=(x0+x1)/2, cy=(y0+y1)/2;
    if(x1-x0>=y1-y0) {
      face(mesh,[x0,y1,z],[x1,y1,z],[x1,cy,z+h],[x0,cy,z+h],roof);
      face(mesh,[x0,y0,z],[x1,y0,z],[x1,cy,z+h],[x0,cy,z+h],roof);
      surface(mesh,[[x1,y1,z],[x1,y0,z],[x1,cy,z+h],[x1,cy,z+h]],wall);
      box(mesh,cx,cy,z+h-.04,x1-x0,.14,.09,roof);
    } else {
      face(mesh,[x1,y0,z],[x1,y1,z],[cx,y1,z+h],[cx,y0,z+h],roof);
      face(mesh,[x0,y0,z],[x0,y1,z],[cx,y1,z+h],[cx,y0,z+h],roof);
      surface(mesh,[[x0,y1,z],[x1,y1,z],[cx,y1,z+h],[cx,y1,z+h]],wall);
      box(mesh,cx,cy,z+h-.04,.14,y1-y0,.09,roof);
    }
  }
  function hip(mesh,x0,y0,x1,y1,z,h,roof) {
    const w=x1-x0, d=y1-y0, inset=Math.min(w,d)/2, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const a=[x0,y0,z], b=[x1,y0,z], c=[x1,y1,z], e=[x0,y1,z];
    const p=w>=d?[x0+inset,cy,z+h]:[cx,y0+inset,z+h], q=w>=d?[x1-inset,cy,z+h]:[cx,y1-inset,z+h];
    if(w>=d) { face(mesh,e,c,q,p,roof); face(mesh,a,b,q,p,roof); surface(mesh,[b,c,q,q],roof); surface(mesh,[e,a,p,p],roof); }
    else { face(mesh,b,c,q,p,roof); face(mesh,a,e,q,p,roof); surface(mesh,[c,e,q,q],roof); surface(mesh,[a,b,p,p],roof); }
  }
  // Windows and doors on the two walls the camera sees.
  const south=(mesh,x,at,z,w,h,m,out=.03)=>box(mesh,x,at+out-.03,z,w,.06,h,m);
  const east=(mesh,at,y,z,w,h,m,out=.03)=>box(mesh,at+out-.03,y,z,.06,w,h,m);
  function casement(mesh,side,u,at,z,shutter,surround=quoin) {
    const put=side==="s"?(du,dz,w,h,m,out)=>south(mesh,u+du,at,z+dz,w,h,m,out):(du,dz,w,h,m,out)=>east(mesh,at,u-du,z+dz,w,h,m,out);
    put(0,-.07,.56,.74,surround,.03);
    put(0,0,.4,.58,glass,.05);
    put(0,0,.04,.58,frame,.06);
    put(0,-.12,.64,.07,surround,.11);
    if(shutter) for(const s of [-1,1]) put(s*.33,0,.18,.6,shutter,.08);
  }
  function flowerBox(mesh,x,y,z,k) {
    box(mesh,x,y,z,.56,.13,.09,rust);
    for(let i=0;i<4;i++) box(mesh,x-.2+i*.13,y+.02,z+.09,.09,.09,.09,i%2?flowers[k%4]:leaf[1]);
  }
  function pot(mesh,x,y,k) {
    lathe(mesh,x,y,.05,[[0,.09],[.22,.15]],8,rust);
    lathe(mesh,x,y,.27,[[0,.17],[.16,.15],[.28,.04]],8,k%3?leaf[k%4]:flowers[k%4]);
  }

  // ------------------------------------------------------------------ houses
  // The old rubble-stone house: quoins, small shuttered windows, an outside
  // stair up to the living floor and the arched door of the konoba under it.
  function stoneHouse(mesh,o) {
    const {x,y,w,d,variant:v}=o, r=k=>noise(v,k,521);
    const x0=x+.3, x1=x+w-.35, y0=y+.3, y1=y+d-.55, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const floors=r(1)>.3?2:1, h=floors*1.12+.1, wall=r(2)>.4?rubble:rubbleDark, shutter=shutters[Math.floor(r(3)*4)];
    box(mesh,cx,cy,.05,x1-x0,y1-y0,h,wall);
    for(let i=0;i*0.34<h-.2;i++) {
      box(mesh,x1-.12-(i%2)*.07,y1,.1+i*.34,.3+(i%2)*.14,.05,.2,quoin);
      box(mesh,x1,y1-.14-(i%2)*.07,.1+i*.34,.05,.32+(i%2)*.1,.2,quoin);
    }
    // Stones picked out of the rubble.
    for(let i=0;i<16;i++) box(mesh,x0+.2+r(20+i)*(x1-x0-.4),y1,.12+r(40+i)*(h-.35),.2,.03,.12,i%3?quoin:rubbleDark);
    const stair=floors===2 && w>=4 && r(4)>.35;
    const count=Math.max(1,Math.floor((x1-x0)/1.3));
    for(let f=0;f<floors;f++) for(let i=0;i<count;i++) {
      const u=x0+(i+.5)*(x1-x0)/count, z=.05+f*1.12+.34;
      if(f===0 && i===0) {
        // Konoba door with a stone arch.
        south(mesh,u,y1,.05,.66,.88,quoin,.03); south(mesh,u,y1,.05,.5,.8,darkTimber,.05);
        south(mesh,u,y1,.85,.34,.12,darkTimber,.05);
        continue;
      }
      if(stair && f===1 && i===count-1) { south(mesh,u,y1,z-.3,.5,.98,quoin,.03); south(mesh,u,y1,z-.3,.36,.9,shutter,.05); continue; }
      casement(mesh,"s",u,y1,z,shutter);
      if(f===1 && r(30+i)>.6) flowerBox(mesh,u,y1+.12,z-.2,v+i);
    }
    for(let f=0;f<floors;f++) casement(mesh,"e",cy,x1,.05+f*1.12+.34,shutter);
    if(stair) {
      // Stone steps climbing the front to a landing.
      const top=x1-.45;
      for(let i=0;i<7;i++) box(mesh,top-2.0+i*.27,y1+.26,.05,.3,.46,.16+i*.158,i%2?quoin:rubble);
      box(mesh,top+.1,y1+.26,.05,.62,.48,1.18,rubble);
      box(mesh,top+.1,y1+.26,1.23,.66,.52,.07,quoin);
      box(mesh,top+.1,y1+.5,1.3,.62,.03,.36,iron);
    }
    const roof=tiles[Math.floor(r(5)*4)], rise=.5+.12*Math.min(x1-x0,y1-y0);
    box(mesh,cx,cy,h+.03,x1-x0+.14,y1-y0+.14,.09,quoin);
    gable(mesh,x0-.14,y0-.14,x1+.14,y1+.14,h+.1,rise,roof,wall);
    // Chimney with its own little roof.
    const kx=x0+(x1-x0)*(.2+r(6)*.5);
    box(mesh,kx,y0+.45,h+.2,.26,.26,rise+.2,wall); box(mesh,kx,y0+.45,h+rise+.4,.4,.4,.07,quoin);
    gable(mesh,kx-.2,y0+.25,kx+.2,y0+.65,h+rise+.47,.16,roof,wall);
    // A vine on a pergola, or pots by the door.
    if(!stair && r(7)>.45) {
      for(const px of [x0+.1,x1-.3]) box(mesh,px,y+d-.15,.05,.08,.08,1.28,timber);
      for(let i=0;i<=5;i++) box(mesh,x0+.1+i*(x1-x0-.4)/5,y1+.22,1.3,.07,.62,.06,timber);
      for(let i=0;i<14;i++) box(mesh,x0+.2+r(60+i)*(x1-x0-.6),y1+.05+r(80+i)*.42,1.34+r(90+i)*.07,.3,.26,.11,i%3?vine:leaf[2]);
      for(let i=0;i<5;i++) box(mesh,x0+.4+r(70+i)*(x1-x0-.9),y1+.35,1.2,.08,.08,.13,grape);
    } else for(let i=0;i<2;i++) pot(mesh,x0+.9+i*.34+r(8)*.6,y+d-.22,v+i);
  }

  // A family house of the last fifty years: render, balconies, a stair or a
  // garage, a hipped or gabled roof, often a wing built on later.
  function familyHome(mesh,o) {
    const {x,y,w,d,variant:v}=o, r=k=>noise(v,k,523);
    const wall=renders[v%renders.length], roof=tiles[Math.floor(r(2)*3)], shutter=shutters[Math.floor(r(3)*5)];
    const wing=w>=5 && r(4)>.5, floors=2+(r(5)>.72?1:0), fh=1.02, h=floors*fh+.08;
    const x0=x+.3, x1=x+w-.35, y0=y+.25, y1=y+d-.65, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const split=wing?x0+(x1-x0)*.62:x1;
    box(mesh,(x0+split)/2,cy,.05,split-x0,y1-y0,h,wall);
    box(mesh,(x0+split)/2,cy,.05,split-x0+.05,y1-y0+.05,.26,concrete);
    if(wing) {
      // The lower wing with a roof terrace.
      box(mesh,(split+x1)/2,cy+.12,.05,x1-split,y1-y0-.24,fh+.1,wall);
      box(mesh,(split+x1)/2,cy+.12,fh+.15,x1-split+.12,y1-y0-.12,.09,concrete);
      for(let i=0;i<=3;i++) box(mesh,split+.1+i*(x1-split-.2)/3,y1-.14,fh+.24,.05,.05,.38,iron);
      box(mesh,(split+x1)/2,y1-.14,fh+.6,x1-split,.05,.05,iron);
      pot(mesh,x1-.25,y0+.4,v);
      if(r(14)>.5) { box(mesh,(split+x1)/2,cy,fh+.3,.06,.06,.7,iron); lathe(mesh,(split+x1)/2,cy,fh+1,[[0,.46],[.14,.1]],8,flowers[v%4]); }
      // Garage door under it.
      south(mesh,(split+x1)/2,y1-.12,.05,Math.min(1.2,x1-split-.2),.86,r(15)>.5?darkTimber:concrete,.03);
      for(let i=1;i<4;i++) south(mesh,(split+x1)/2,y1-.12,.05+i*.22,Math.min(1.1,x1-split-.3),.03,ink,.04);
    }
    const front=split-x0, cols=Math.max(1,Math.floor(front/1.25));
    for(let f=0;f<floors;f++) for(let i=0;i<cols;i++) {
      const u=x0+(i+.5)*front/cols, z=.05+f*fh+.3;
      if(f===0 && i===(v%cols)) { south(mesh,u,y1,.05,.62,.92,frame,.03); south(mesh,u,y1,.05,.46,.84,darkTimber,.05);
        box(mesh,u,y1+.14,1.02,.8,.3,.06,roof); continue; }
      casement(mesh,"s",u,y1,z,r(6)>.3?shutter:null,frame);
    }
    for(let f=0;f<floors;f++) if(!(wing && f===0)) casement(mesh,"e",cy,wing?split:x1,.05+f*fh+.3,r(6)>.3?shutter:null,frame);
    // Balcony with an iron or masonry front.
    if(r(7)>.2) {
      const z=.05+fh, len=Math.max(1.2,front*(.5+r(8)*.45)), u=x0+len/2+(front-len)*r(9);
      box(mesh,u,y1+.28,z,len,.56,.1,concrete);
      if(r(10)>.55) box(mesh,u,y1+.52,z+.1,len,.07,.4,wall);
      else { for(let i=0;i<=Math.round(len/.25);i++) box(mesh,u-len/2+i*len/Math.round(len/.25),y1+.54,z+.1,.035,.035,.4,iron);
        box(mesh,u,y1+.54,z+.5,len,.07,.05,iron); }
      if(r(11)>.5) flowerBox(mesh,u,y1+.58,z+.44,v);
      if(r(12)>.65) box(mesh,u,y1+.3,z+.92,len,.54,.06,shutters[v%4]);
    }
    const sx1=split+(wing?.08:.18);
    if(r(13)>.45) hip(mesh,x0-.18,y0-.18,sx1,y1+.18,h+.05,.46+.09*Math.min(front,y1-y0),roof);
    else { box(mesh,(x0+split)/2,cy,h,front+.1,y1-y0+.1,.1,concrete);
      gable(mesh,x0-.16,y0-.16,sx1,y1+.16,h+.08,.5+.1*Math.min(front,y1-y0),roof,wall); }
    box(mesh,x0+.5,y0+.4,h,.24,.24,.95,wall); box(mesh,x0+.5,y0+.4,h+.95,.34,.34,.07,concrete);
    // Solar heater or a satellite dish.
    if(r(16)>.66) { box(mesh,split-.5,cy+.25,h+.5,.55,.4,.1,glass); box(mesh,split-.5,cy,h+.55,.55,.16,.16,frame); }
    else if(r(16)>.33) lathe(mesh,split-.3,y1+.05,h-.35,[[0,.04],[.05,.2],[.1,.19]],8,frame);
    if(r(17)>.5) pot(mesh,x0+.2,y+d-.3,v+1);
  }

  // A small block of flats with a shop on the ground floor.
  function shopBlock(mesh,o) {
    const {x,y,w,d,variant:v}=o, r=k=>noise(v,k,527);
    const wall=renders[(v+3)%renders.length], x0=x+.2, x1=x+w-.25, y0=y+.2, y1=y+d-.75, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const floors=3+(v%2), h=floors*.98+.1, sign=shutters[v%4];
    box(mesh,cx,cy,.05,x1-x0,y1-y0,h,wall);
    box(mesh,cx,cy,.05,x1-x0+.04,y1-y0+.04,1.02,quoin);
    const cols=Math.max(2,Math.floor((x1-x0)/1.25));
    for(let i=0;i<cols;i++) {
      const u=x0+(i+.5)*(x1-x0)/cols;
      south(mesh,u,y1,.1,(x1-x0)/cols-.22,.72,glass,.05);
      south(mesh,u,y1,.1,.05,.72,frame,.06);
      for(let k=0;k<4;k++) box(mesh,u-.36+k*.24,y1+.3,.9,.12,.52,.06,k%2?frame:sign);
      for(let f=1;f<floors;f++) {
        casement(mesh,"s",u,y1,.05+f*.98+.28,null,frame);
        if((i+f+v)%2===0) { box(mesh,u,y1+.2,.05+f*.98+.08,.9,.38,.08,concrete);
          box(mesh,u,y1+.38,.05+f*.98+.16,.9,.04,.34,iron);
          if(r(i*7+f)>.5) pot(mesh,u+.3,y1+.2,v+f); }
        if(r(40+i*5+f)>.7) box(mesh,u+.4,y1+.08,.05+f*.98+.7,.34,.16,.22,frame);
      }
    }
    south(mesh,cx,y1,.9,x1-x0-.3,.14,sign,.1);
    for(let f=1;f<floors;f++) casement(mesh,"e",cy,x1,.05+f*.98+.28,null,frame);
    hip(mesh,x0-.16,y0-.16,x1+.16,y1+.16,h+.05,.7,tiles[v%3]);
    for(let i=0;i<2;i++) { box(mesh,cx-.3+i*.9,y+d-.3,.05,.44,.44,.4,timber); box(mesh,cx-.3+i*.9,y+d-.3,.45,.52,.52,.05,quoin); }
  }

  // -------------------------------------------------------------- landmarks
  // A little stone chapel with a bell on its gable.
  function chapel(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, x0=x+.35, x1=x+w-.35, y0=y+.25, y1=y+d-.35;
    box(mesh,cx,(y0+y1)/2,.05,x1-x0,y1-y0,1.7,rubble);
    for(let i=0;i<18;i++) box(mesh,x0+.2+noise(i,5,533)*(x1-x0-.4),y1,.15+noise(i,6,533)*1.45,.24,.03,.14,i%2?quoin:rubbleDark);
    gable(mesh,x0-.08,y0-.08,x1+.08,y1+.08,1.75,.85,slate,rubble);
    south(mesh,cx,y1,.05,.74,1.1,quoin,.04); south(mesh,cx,y1,.05,.52,.98,timber,.07);
    south(mesh,cx,y1,1.28,.34,.34,quoin,.05); south(mesh,cx,y1,1.33,.2,.24,glass,.07);
    for(const s of [-1,1]) south(mesh,cx+s*.72,y1,.55,.16,.26,ink,.05);
    // The bell-cote.
    box(mesh,cx,y1-.12,2.3,.7,.24,.34,quoin);
    for(const s of [-1,1]) box(mesh,cx+s*.26,y1-.12,2.64,.14,.2,.55,quoin);
    box(mesh,cx,y1-.12,3.19,.74,.28,.1,quoin);
    gable(mesh,cx-.32,y1-.26,cx+.32,y1+.02,3.29,.24,quoin,quoin);
    lathe(mesh,cx,y1-.12,2.68,[[0,.14],[.14,.1],[.26,.04]],8,mat([120,100,60]));
    box(mesh,cx,y1-.12,3.5,.05,.05,.3,iron); box(mesh,cx,y1-.12,3.66,.2,.05,.05,iron);
  }
  // The white parish church: a long nave and a slim tower with a bell stage.
  function parishChurch(mesh,o) {
    const {x,y,w,d}=o, x1=x+w-3.1, x0=x+.3, y0=y+.5, y1=y+d-.8, cx=(x0+x1)/2, cy=(y0+y1)/2;
    box(mesh,cx,cy,.05,x1-x0,y1-y0,2.7,white);
    gable(mesh,x0-.2,y0-.2,x1+.2,y1+.2,2.75,1.35,tiles[0],white);
    for(let i=0;i<4;i++) { const u=x0+.8+i*(x1-x0-1.6)/3; south(mesh,u,y1,.9,.34,1.3,glass,.05);
      south(mesh,u,y1,2.2,.44,.1,lime,.08); box(mesh,u+.55,y1+.06,.05,.16,.14,2.2,lime); }
    // Porch and door in the east gable.
    east(mesh,x1,cy,.05,1.2,1.5,lime,.05); east(mesh,x1,cy,.05,.86,1.34,darkTimber,.08);
    box(mesh,x1+.5,cy,1.62,1.0,1.9,.12,white);
    for(const s of [-1,1]) box(mesh,x1+.9,cy+s*.82,.05,.14,.14,1.58,lime);
    east(mesh,x1,cy,2.2,.7,.7,lime,.05); east(mesh,x1,cy,2.32,.46,.46,glass,.08);
    for(const [dz,s] of [[0,1.9],[.1,1.5],[.2,1.1]]) box(mesh,x1+.5,cy,.02+dz,s,s*1.1,.1,lime);
    // The tower stands apart at the east end.
    const tx=x+w-1.25, ty=y+1.5;
    box(mesh,tx,ty,.05,1.25,1.25,6.2,white);
    for(const z of [1.6,3.2,4.8]) { box(mesh,tx,ty,z,1.38,1.38,.09,lime); south(mesh,tx,ty+.63,z+.5,.18,.5,ink,.04); }
    box(mesh,tx,ty,6.25,1.45,1.45,.14,lime);
    for(const sx of [-1,1]) for(const sy of [-1,1]) box(mesh,tx+sx*.5,ty+sy*.5,6.39,.22,.22,1.05,white);
    box(mesh,tx,ty,6.39,.5,.5,.55,mat([120,100,60]));
    box(mesh,tx,ty,7.44,1.35,1.35,.14,lime);
    lathe(mesh,tx,ty,7.58,[[0,.92],[1.05,.04]],4,slate,Math.PI/4);
    box(mesh,tx,ty,8.6,.07,.07,.6,iron); box(mesh,tx,ty,8.95,.36,.07,.07,iron);
  }
  // The white memorial stone in the park, with its figure in relief.
  function memorial(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2;
    box(mesh,cx,cy,.05,1.5,1.2,.2,lime);
    box(mesh,cx,cy,.25,.8,.55,1.9,white);
    south(mesh,cx+.12,cy+.275,.55,.26,.9,concrete,.05);
    south(mesh,cx+.12,cy+.275,1.45,.18,.2,concrete,.06);
    south(mesh,cx-.2,cy+.275,.7,.05,1.15,concrete,.05);
    for(let i=0;i<7;i++) box(mesh,cx-.6+i*.2,cy+.68,.05,.12,.12,.14,flowers[i%4]);
  }

  // The old Jadro mills: low stone houses in a row under stone-slab gables,
  // each with its race arch and a wheel.
  function mills(mesh,o) {
    const {x,y,w,d}=o, n=3, step=(d-.4)/n;
    for(let i=0;i<n;i++) {
      const y0=y+.2+i*step, y1=y0+step-.35, x0=x+.25, x1=x+w-.7, h=1.25+(i%2)*.22;
      box(mesh,(x0+x1)/2,(y0+y1)/2,.05,x1-x0,y1-y0,h,i%2?rubbleDark:rubble);
      gable(mesh,x0-.1,y0-.08,x1+.1,y1+.08,h+.05,.62,slate,rubble);
      east(mesh,x1,(y0+y1)/2,.05,.5,.52,ink,.04); east(mesh,x1,(y0+y1)/2,.55,.66,.12,quoin,.06);
      south(mesh,(x0+x1)/2,y1,.35,.34,.4,ink,.04);
      if(i<2) {
        const wx=x1+.3, wy=(y0+y1)/2;
        for(let k=0;k<10;k++) { const a=k*Math.PI/5;
          box(mesh,wx,wy+Math.cos(a)*.5,.62+Math.sin(a)*.5,.34,.2,.12,k%2?timber:darkTimber);
          box(mesh,wx,wy+Math.cos(a)*.25,.62+Math.sin(a)*.25,.08,.1,.1,darkTimber); }
        box(mesh,wx-.1,wy,.58,.6,.12,.12,iron);
      }
    }
  }
  // Trout channels: long concrete basins with clear water and plank walks.
  function troutFarm(mesh,o) {
    const {x,y,w,d}=o, runs=Math.max(2,Math.floor(w/1.25)), cy=y+d/2;
    box(mesh,x+w/2,cy,.02,w,d,.06,concrete);
    for(let i=0;i<runs;i++) {
      const cx=x+(i+.5)*w/runs, wide=w/runs-.34;
      box(mesh,cx,cy,.08,wide,d-.5,.05,water);
      for(const s of [-1,1]) box(mesh,cx+s*(wide/2+.08),cy,.08,.14,d-.3,.26,concrete);
      for(const s of [-1,1]) box(mesh,cx,cy+s*(d/2-.2),.08,wide+.3,.16,.26,concrete);
      for(let k=0;k<3;k++) box(mesh,cx+(noise(i,k,541)-.5)*wide*.6,y+.7+noise(i,k,543)*(d-1.4),.135,.07,.28,.01,ink);
    }
    box(mesh,x+w/2,cy+(d*.12),.34,w-.1,.4,.07,timber);
  }

  // ------------------------------------------------------------ props, green
  function willow(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, v=o.variant ?? 0;
    lathe(mesh,cx,cy,.05,[[0,.2],[.7,.14],[1.5,.1]],7,darkTimber);
    for(const [dx,dy,z,rad] of [[0,0,1.7,.95],[-.4,.15,1.45,.6],[.42,-.1,1.5,.62]])
      lathe(mesh,cx+dx,cy+dy,z,[[0,rad*.6],[.28,rad],[.6,rad*.8],[.84,rad*.25]],9,leaf[3],v);
    // Hanging fronds.
    for(let i=0;i<22;i++) {
      const a=i*Math.PI/11+v, r=.72+noise(i,v,547)*.34, len=.55+noise(i,v,549)*.8;
      box(mesh,cx+Math.cos(a)*r,cy+Math.sin(a)*r,1.85-len,.07,.07,len,i%3?leaf[3]:leaf[1],1,a);
    }
  }
  function poplar(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, v=o.variant ?? 0, h=3+noise(o.x,o.y,551)*1.4;
    lathe(mesh,cx,cy,.05,[[0,.14],[.9,.1]],7,darkTimber);
    lathe(mesh,cx,cy,.8,[[0,.2],[.5,.46],[h*.45,.4],[h*.75,.24],[h,.03]],8,leaf[v%3],v*.4);
  }
  // A bed of vegetables, or rows of vines on posts.
  function plot(mesh,o) {
    const {x,y,w,d,variant:v}=o, vines=o.type==="vineRows";
    box(mesh,x+w/2,y+d/2,.02,w-.15,d-.15,.04,soil);
    for(let j=0;j<d-.4;j+=vines?.85:.5) {
      const row=y+.35+j;
      if(vines) {
        for(let i=0;i<=w-.7;i+=1.1) box(mesh,x+.35+i,row,.05,.07,.07,.72,timber);
        box(mesh,x+w/2,row,.6,w-.6,.03,.03,iron);
        for(let i=0;i<w*3-2;i++) {
          const u=x+.35+i*.32, k=noise(i,j*7|0,553+v);
          if(k<.15) continue;
          box(mesh,u,row,.38+k*.22,.3,.24,.2+k*.1,k>.6?vine:leaf[2]);
          if(k>.75) box(mesh,u,row+.12,.3,.09,.09,.14,grape);
        }
      } else for(let i=0;i<w*2.4-1;i++) {
        const u=x+.35+i*.38, kind=(Math.floor(j*2)+v)%4, k=noise(i,j*9|0,557+v);
        if(u>x+w-.3 || k<.12) continue;
        if(kind===0) lathe(mesh,u,row,.06,[[0,.07],[.08,.16],[.18,.05]],7,leaf[1]);
        else if(kind===1) { box(mesh,u,row,.06,.03,.03,.42,timber); box(mesh,u,row,.18,.2,.2,.18,leaf[0]); if(k>.4) box(mesh,u+.08,row+.08,.24,.08,.08,.08,flowers[0]); }
        else if(kind===2) box(mesh,u,row,.06,.14,.14,.14+k*.16,leaf[3]);
        else lathe(mesh,u,row,.06,[[0,.13],[.1,.1],[.14,.02]],7,k>.6?mustard:leaf[2]);
      }
    }
  }
  // Drystone wall along the long side of its footprint.
  function drystone(mesh,o) {
    const {x,y,w,d,variant:v}=o, across=w>=d, n=Math.max(w,d)*3;
    for(let i=0;i<n;i++) {
      const t=(i+.5)/3, k=noise(v+i,o.x+o.y,561), h=.3+k*.16;
      const px=across?x+t:x+w/2, py=across?y+d/2:y+t;
      box(mesh,px,py,.04,across?.36:.3+k*.08,across?.3+k*.08:.36,h,k>.5?rubble:rubbleDark);
      if(noise(v+i,o.y,563)>.45) box(mesh,px,py,.04+h,.24,.22,.1,quoin);
    }
  }
  function bocce(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,.04,w-.3,d-.5,.03,sand);
    for(const s of [-1,1]) box(mesh,cx,cy+s*(d/2-.25),.04,w-.2,.12,.2,timber);
    for(const s of [-1,1]) box(mesh,cx+s*(w/2-.15),cy,.04,.12,d-.5,.2,timber);
    for(let i=0;i<9;i++) {
      const px=x+.8+noise(i,o.y,567)*(w-1.6), py=y+.55+noise(i,o.x,569)*(d-1.1);
      lathe(mesh,px,py,.07,[[0,.05],[.06,.1],[.13,.07],[.16,.02]],8,i===0?frame:i%2?flowers[0]:flowers[1]);
    }
    for(let i=0;i<2;i++) { box(mesh,x+1+i*2.2,y+.05,.05,1.2,.28,.24,timber); box(mesh,x+1+i*2.2,y-.06,.29,1.2,.07,.3,timber); }
  }
  // The car nobody came back for, with the ivy through its windows.
  function ivyCar(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2;
    box(mesh,cx,cy,.18,1.8,.86,.34,mustard);
    box(mesh,cx-.12,cy,.52,1.0,.8,.34,glass);
    for(const dx of [-.6,-.12,.38]) box(mesh,cx+dx,cy,.52,.08,.84,.34,mustard);
    box(mesh,cx-.12,cy,.86,1.02,.82,.07,mustard);
    for(const dx of [-.55,.55]) for(const dy of [-.42,.42]) box(mesh,cx+dx,cy+dy,.04,.34,.14,.26,rubberTyre);
    box(mesh,cx+.92,cy,.2,.06,.7,.1,concrete);
    for(const s of [-1,1]) box(mesh,cx+.9,cy+s*.26,.34,.05,.16,.12,frame);
    for(let i=0;i<26;i++) {
      const k=noise(i,3,571), u=-.95+noise(i,4,571)*1.35, v=(noise(i,5,571)-.5)*1.0;
      box(mesh,cx+u,cy+v,u<-.65?.2+k*.5:u<.35?.8+k*.18:.5,.26,.24,.09+k*.1,i%4?ivy:leaf[0]);
    }
    box(mesh,cx+.7,cy-.1,.52,.2,.2,.02,rust);
  }
  function well(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2;
    lathe(mesh,cx,cy,.04,[[0,.42],[.52,.38]],10,rubble);
    lathe(mesh,cx,cy,.56,[[0,.45],[.09,.45]],10,quoin);
    lathe(mesh,cx,cy,.64,[[0,.28],[.02,.28]],10,ink);
    for(const s of [-1,1]) box(mesh,cx+s*.36,cy,.64,.06,.06,.78,iron);
    box(mesh,cx,cy,1.4,.8,.06,.06,iron); box(mesh,cx,cy,1.14,.1,.1,.14,timber);
  }
  // Konoba tables under parasols.
  function terrace(mesh,o) {
    const {x,y,w,d,variant:v}=o;
    box(mesh,x+w/2,y+d/2,.02,w-.1,d-.1,.04,mat([190,150,110],"pavers"));
    for(let i=0;i<Math.floor(w/1.6);i++) for(let j=0;j<Math.floor(d/1.5);j++) {
      const px=x+.9+i*1.6, py=y+.8+j*1.5;
      box(mesh,px,py,.06,.08,.08,.46,iron); box(mesh,px,py,.5,.6,.6,.06,frame);
      for(const s of [-1,1]) { box(mesh,px+s*.52,py,.06,.26,.26,.28,timber); box(mesh,px+s*.66,py,.34,.05,.28,.32,timber); }
      if((i+j+v)%2===0) { box(mesh,px,py,.56,.05,.05,1.1,iron);
        lathe(mesh,px,py,1.6,[[0,.78],[.24,.12],[.3,.02]],8,(i+v)%2?flowers[0]:renders[5]); }
    }
  }

  const art={dalmaHouse:stoneHouse,solinHome:familyHome,solinFlats:shopBlock,solinChapel:chapel,solinChurch:parishChurch,
    solinMemorial:memorial,jadroMills:mills,troutFarm,willow,poplar,vineRows:plot,vegBeds:plot,drystone,bocceCourt:bocce,
    ivyCar,stoneWell:well,konobaTerrace:terrace};
  function draw(mesh,o) {
    const paint=art[o.type];
    if(!paint) return false;
    paint(mesh,o);
    return true;
  }

  // ----------------------------------------------------------------- layout
  const area={x0:125,x1:262,y0:-179,y1:-120};
  // [x, y, width, depth] taken by the fire station.
  const reserved=[162,-165,21,17];
  // Streets are three tiles of asphalt with a pavement; lanes are footpaths.
  const streets=[
    [[148,-172],[160,-172]],
    [[160,-146],[180,-146],[192,-144],[203,-145]],
    [[148,-134],[161,-134]],
    [[161,-134],[170,-130],[188,-129],[203,-131]],
    [[147,-157],[142,-157],[139,-154]],
    [[204,-164],[216,-166],[232,-162],[247,-164],[259,-169]],
    [[204,-133],[218,-135],[232,-139],[246,-134],[259,-135]],
    [[232,-178],[232,-162],[236,-150],[232,-139],[234,-121]],
    [[247,-164],[250,-149],[246,-134]]
  ];
  const link=[[196,-112.5],[188,-111],[178,-110.5],[173.5,-105],[173.5,-95],[177,-89.5],[182,-89]];
  const lanes=[
    [[135,-178],[133,-167],[137,-160],[139,-154],[134,-147],[135,-136],[131,-129],[134,-121]],
    [[128,-178],[127,-160],[128,-142],[127,-121]],
    [[127,-156],[134,-156],[139,-154]],
    [[128,-141],[135,-139],[146,-141]],
    [[150,-163],[157,-163]], [[150,-147],[157,-147]],
    [[184,-178],[184,-165],[192,-157],[200,-157]], [[164,-171],[174,-176],[184,-170],[196,-176],[200,-171]],
    [[175,-176],[176,-166],[184,-165]], [[192,-157],[190,-149]],
    [[172,-144],[172,-131]], [[188,-144],[187,-130]], [[163,-139],[200,-137]],
    [[205,-150],[218,-152],[229,-148],[236,-150]], [[220,-166],[221,-152],[219,-136]],
    [[236,-150],[249,-150],[260,-153]], [[213,-133],[212,-121]], [[256,-135],[257,-121]]
  ];

  // A yard or garden walled in on every side is closed off, not left bare.
  function seal(fill,tile) {
    const walk="pskqjgaborve", key=(x,y)=>x+","+y, seen=new Set(), stack=[];
    const x0=area.x0-8, x1=area.x1+8, y0=area.y0-8, y1=area.y1+8;
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++)
      if((x===x0 || y===y0 || x===x1-1 || y===y1-1 || tile(x,y)==="r") && walk.concat("r").includes(tile(x,y) ?? "~")) {
        seen.add(key(x,y)); stack.push([x,y]);
      }
    while(stack.length) {
      const [x,y]=stack.pop();
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx=x+dx, ny=y+dy;
        if(nx<x0 || ny<y0 || nx>=x1 || ny>=y1 || seen.has(key(nx,ny)) || !(walk+"r").includes(tile(nx,ny) ?? "~")) continue;
        seen.add(key(nx,ny)); stack.push([nx,ny]);
      }
    }
    for(let y=area.y0;y<area.y1;y++) for(let x=area.x0;x<area.x1;x++)
      if(!seen.has(key(x,y)) && walk.includes(tile(x,y))) fill(x,y,1,1,"i");
  }

  function build({fill,place,tile,objects,sites}) {
    const key=(x,y)=>x+","+y, taken=new Set();
    for(const o of objects) if(o.y+o.d>area.y0-14 && o.y<area.y1+1 && o.x+o.w>area.x0-4 && o.x<area.x1+1)
      for(let j=o.y;j<o.y+o.d;j++) for(let i=o.x;i<o.x+o.w;i++) taken.add(key(i,j));
    for(let j=reserved[1];j<reserved[1]+reserved[3];j++) for(let i=reserved[0];i<reserved[0]+reserved[2];i++) taken.add(key(i,j));
    // Start from clean ground: only roads, water and shore carry over from the
    // stretching, plus the pavement along those roads.
    const nearRoad=(x,y)=>[-2,-1,1,2].some(i=>tile(x+i,y)==="r");
    for(let y=area.y0;y<area.y1;y++) for(let x=area.x0;x<area.x1;x++) {
      const code=tile(x,y);
      if(taken.has(key(x,y)) || !"vpqgt".includes(code)) continue;
      // Between the two roads only the walk beside each stays paved.
      const park=x>150 && x<157;
      fill(x,y,1,1,code==="v" && nearRoad(x,y) && !park?"v":"g");
    }

    const run=(points,visit)=>{
      for(let i=1;i<points.length;i++) {
        const [ax,ay]=points[i-1],[bx,by]=points[i], dx=bx-ax, dy=by-ay, len=Math.hypot(dx,dy);
        for(let y=Math.floor(Math.min(ay,by))-3;y<=Math.max(ay,by)+3;y++)
          for(let x=Math.floor(Math.min(ax,bx))-3;x<=Math.max(ax,bx)+3;x++) {
            const t=Math.max(0,Math.min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/(len*len)));
            visit(x,y,Math.hypot(x+.5-ax-t*dx,y+.5-ay-t*dy));
          }
      }
    };
    // The mill stream, a branch of the Jadro led down between the two roads.
    run([[146,-190],[150,-182],[153.6,-176],[153.6,-150],[153.4,-130],[153.4,-125]],(x,y,gap)=>{
      if(y>=area.y1 || taken.has(key(x,y)) || !"gvp~".includes(tile(x,y))) return;
      if(gap<=1.05) fill(x,y,1,1,"~");
      else if(gap<=1.75 && tile(x,y)!=="~") fill(x,y,1,1,"k");
    });
    // The shore of the bay: a stone edge and a paved walk behind it.
    for(let y=area.y0;y<area.y1;y++) {
      let x=118;
      while(x<132 && !"gv".includes(tile(x,y))) x++;
      if(x<132) fill(x,y,1,1,"k");
    }

    const before=new Set();
    for(let y=area.y0-4;y<area.y1+4;y++) for(let x=area.x0-4;x<area.x1+4;x++) if(tile(x,y)==="r") before.add(key(x,y));
    for(const street of streets) run(street,(x,y,gap)=>{
      if(taken.has(key(x,y))) return;
      const code=tile(x,y);
      if(gap<=1.55 && "gvpqk~".includes(code)) fill(x,y,1,1,"r");
      else if(gap<=2.7 && code==="g") fill(x,y,1,1,"v");
    });
    for(const lane of lanes) run(lane,(x,y,gap)=>{
      if(taken.has(key(x,y)) || gap>.75) return;
      if(tile(x,y)==="g") fill(x,y,1,1,"p");
      else if(tile(x,y)==="~") fill(x,y,1,1,"j");
    });
    // No single tiles of asphalt sticking out of a kerb.
    for(let pass=0;pass<2;pass++) for(let y=area.y0;y<area.y1;y++) for(let x=area.x0;x<area.x1;x++)
      if(tile(x,y)==="r" && !before.has(key(x,y)) &&
        [[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>tile(x+a,y+b)==="r").length<2) fill(x,y,1,1,"v");
    // The three old roads run straight through these rows: give them their
    // centre lines back, leaving the junctions clear.
    for(const [from,to] of [[143,153],[156,167],[198,211]]) for(let y=area.y0+1;y<area.y1;y+=3) {
      const across=[];
      for(let x=from;x<to;x++) if(before.has(key(x,y))) across.push(x);
      const joined=across.length>6 || streets.some(s=>s.some(([sx,sy])=>Math.abs(sy-y)<3.5 && sx>=from-2 && sx<=to+2));
      if(across.length>=3 && !joined)
        place("roadDash",(across[0]+across[across.length-1])/2,y,1,1,null,Math.PI/2);
    }
    // The Klis road now runs on into the streets north of Gripe.
    const solid=new Set();
    for(const o of objects) if(o.x<202 && o.x+o.w>166 && o.y<-82 && o.y+o.d>-122 && !["roadDash","cat","gull"].includes(o.type))
      for(let j=o.y;j<o.y+o.d;j++) for(let i=o.x;i<o.x+o.w;i++) solid.add(key(i,j));
    run(link,(x,y,gap)=>{
      if(solid.has(key(x,y))) return;
      const code=tile(x,y);
      if(gap<=1.55 && "gvpq".includes(code)) fill(x,y,1,1,"r");
      else if(gap<=2.7 && code==="g") fill(x,y,1,1,"v");
    });
    for(let i=1;i<link.length;i++) {
      const [ax,ay]=link[i-1],[bx,by]=link[i], len=Math.hypot(bx-ax,by-ay);
      for(let t=1.5;t<len-.5;t+=3) {
        const x=ax+(bx-ax)*t/len, y=ay+(by-ay)*t/len;
        if(tile(Math.floor(x),Math.floor(y))==="r") place("roadDash",x-.5,y-.5,1,1,null,Math.atan2(by-ay,bx-ax));
      }
    }
    // Centre lines, kept off the junctions, and crossings at the main ones.
    const crossings=[[163.5,-146,0],[199,-144.8,0],[207.5,-163.8,0],[207.5,-133.2,0],[164,-133.3,0],[199,-130.8,0]];
    for(const [id,street] of streets.entries()) for(let i=1;i<street.length;i++) {
      const [ax,ay]=street[i-1],[bx,by]=street[i], dx=bx-ax, dy=by-ay, len=Math.hypot(dx,dy), angle=Math.atan2(dy,dx);
      for(let t=1.5;t<len-1;t+=3) {
        const x=ax+dx*t/len, y=ay+dy*t/len;
        if(tile(Math.floor(x),Math.floor(y))!=="r" || before.has(key(Math.floor(x),Math.floor(y)))) continue;
        if(crossings.some(c=>Math.hypot(x-c[0],y-c[1])<2.8)) continue;
        if(streets.some((other,k)=>k!==id && other.some(p=>Math.hypot(x-p[0],y-p[1])<2.4))) continue;
        place("roadDash",x-.5,y-.5,1,1,null,angle);
      }
    }
    for(const [x,y,angle] of crossings) if(tile(Math.floor(x),Math.floor(y))==="r") place("crossing",x,y,1,1,null,angle);
    // Bridge rails where a street runs over the stream.
    for(const y of [-172,-134]) for(const side of [-2,2]) if(tile(153,y+side)!=="~" || tile(153,y)==="r") {
      const row=y+side-(side<0?0:1);
      for(let x=152;x<156;x++) if(tile(x,row)!=="r") place("drystone",x,row,1,1,"m",9);
    }

    // ---- everything that stands on the ground
    const free=(x,y,w,d,codes="g")=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!codes.includes(tile(i,j)) || taken.has(key(i,j))) return false;
      return true;
    };
    const put=(type,x,y,w,d,code,variant=0,codes="g")=>{
      if(!free(x,y,w,d,codes)) return false;
      place(type,x,y,w,d,code,variant);
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) taken.add(key(i,j));
      return true;
    };
    // A building that does not quite fit its plot shifts to the nearest that does.
    const near=(type,x,y,w,d,code,variant=0,codes="g",reach=4)=>{
      const tries=[];
      for(let j=-reach;j<=reach;j++) for(let i=-reach;i<=reach;i++) tries.push([i,j]);
      tries.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
      return tries.some(([i,j])=>x+i>=area.x0 && x+i+w<=area.x1 && y+j>=area.y0 && y+j+d<=area.y1 &&
        put(type,x+i,y+j,w,d,code,variant,codes));
    };
    // Landmarks first.
    near("solinChurch",186,-176,11,6,"c",0,"gp");
    for(let y=-170;y<-165;y++) for(let x=186;x<200;x++) if(tile(x,y)==="g" && !taken.has(key(x,y))) fill(x,y,1,1,"q");
    near("solinMemorial",179,-171,2,2,"m",0,"gp");
    near("solinChapel",129,-166,4,4,"c",0,"gp");
    near("jadroMills",165,-173,4,11,"c",0,"gvp",8);
    near("jadroMills",141,-123,4,9,"c",0,"gvp",8);
    near("troutFarm",164,-127,8,6,"m",0,"gvp");
    near("bocceCourt",193,-155,8,3,"m",0,"gp");
    near("playground",185,-156,4,3,"m",3,"gp");
    near("konobaTerrace",137,-150,5,4,"m",1,"gp");
    near("konobaTerrace",178,-139,6,3,"m",0,"gp");
    near("stoneWell",136,-159,1,1,"m",0,"gp");
    near("ivyCar",226,-127,2,1,"m",0,"gp");
    put("parkingLot",189,-125,8,4,null,2,"gp") && [0,2,4,6].forEach(i=>{ fill(189+i,-125,1,2,"m"); place("parkedCar",189+i,-125,1,2,"m",i+3); });

    // Houses: [x, y, width, depth, variant]. Stone ones in the old hamlet.
    const old=[[129,-177,5,4,3],[137,-177,5,4,11],[129,-171,4,3,7],[138,-171,6,4,18],[129,-161,4,4,23],[140,-165,4,4,31],
      [129,-153,5,4,42],[129,-145,4,3,57],[137,-134,5,4,64],[129,-134,5,4,71],[138,-127,6,4,83],[129,-126,4,4,95],
      [140,-139,4,3,101],[164,-122,5,3,115],[222,-176,5,4,127],[242,-146,5,4,139],[252,-146,5,4,143],[216,-148,4,3,151]];
    const homes=[[164,-177,6,5,1],[172,-173,4,4,6],[165,-143,5,4,12],[174,-143,6,4,2],[182,-143,4,3,17],[191,-141,5,4,9],
      [197,-142,4,4,26],[165,-137,5,4,4],[175,-136,6,4,35],[182,-136,4,4,14],[190,-136,6,4,21],[197,-136,4,4,5],
      [177,-124,5,4,44],[199,-126,4,4,8],[207,-177,6,5,13],[215,-176,5,5,30],[237,-177,5,5,55],[245,-176,6,5,16],
      [253,-178,5,5,24],[206,-160,6,5,19],[213,-159,5,4,28],[223,-160,6,5,37],[238,-159,5,4,10],[253,-161,6,5,46],
      [207,-147,6,5,22],[223,-145,5,5,53],[225,-155,4,3,33],[238,-146,3,3,61],[253,-141,6,4,7],[206,-142,5,4,40],
      [206,-129,5,5,15],[214,-129,6,5,50],[222,-132,4,3,27],[237,-131,6,5,58],[245,-129,5,5,3],[236,-145,3,3,66],
      [214,-141,5,4,72],[224,-134,4,3,45],[244,-157,4,3,62],[259,-156,3,4,29]];
    for(const [x,y,w,d,v] of old) near("dalmaHouse",x,y,w,d,"h",v);
    for(const [x,y,w,d,v] of homes) near("solinHome",x,y,w,d,"h",v);
    for(const [x,y,w,d,v] of [[165,-175,6,4,0],[193,-164,7,4,1],[241,-121,8,4,2],[216,-122,7,3,3],[204,-176,3,5,4]])
      near("solinFlats",x,y,w,d,"h",v,"gp");

    // Gardens: a plot of vegetables, vines or olives wherever there is room.
    const green=[["vineRows",205,-171,10,4],["vineRows",239,-171,9,4],["vineRows",249,-157,8,4],["vegBeds",216,-171,4,4],
      ["vegBeds",249,-170,4,3],["vegBeds",212,-153,5,4],["vegBeds",229,-131,3,4],["vineRows",238,-141,7,4],
      ["vegBeds",137,-165,3,4],["vineRows",140,-146,5,4],["vegBeds",136,-121,6,2],["vegBeds",168,-178,4,2],
      ["vineRows",217,-126,6,4],["vegBeds",258,-129,4,4],["vegBeds",163,-131,5,3]];
    for(const [type,x,y,w,d] of green) near(type,x,y,w,d,"m",(x*3+y)&7,"g",3);
    // Drystone walls closing the yards.
    for(const [x,y,w,d] of [[129,-172,6,1],[137,-172,7,1],[129,-155,4,1],[129,-140,5,1],[137,-129,7,1],[129,-121,5,1],
      [142,-176,1,7],[144,-164,1,6],[143,-137,1,9],[206,-172,9,1],[239,-172,8,1],[212,-154,5,1],[238,-136,7,1],
      [249,-158,8,1],[205,-122,6,1],[222,-120,10,1],[163,-178,1,6],[202,-160,1,8],[258,-146,1,8],[223,-171,7,1]])
      put("drystone",x,y,w,d,"m",x&15);

    // Willows and poplars by the water, then the rest of the planting.
    const tree=(type,x,y,v=0,codes="g")=>put(type,x,y,1,1,"t",v,codes);
    for(let y=-176;y<-123;y+=5) { tree("willow",151,y,y&3,"gv"); tree("willow",156,y+2,y&5,"gv"); }
    for(let y=-177;y<-122;y+=4) { tree("poplar",156,y,y&3,"gv"); tree("poplar",151,y+2,y&1,"gv"); }
    for(const y of [-167,-153,-141,-128]) put("bench",151,y,1,1,"m",0,"gv");
    for(const y of [-170,-158,-137,-124]) tree("streetLamp",157,y,0,"gv");
    for(const [x,y] of [[166,-168],[170,-169],[163,-173],[182,-177],[182,-160],[196,-160],[199,-165],[178,-165],[186,-160],
      [172,-168],[196,-151],[183,-150],[201,-153],[201,-177]]) tree((x+y)&1?"willow":"streetTree",x,y,x&3);
    for(const [x,y] of [[132,-157],[134,-163],[127,-166],[128,-150],[135,-168]]) tree("cypress",x,y,x&1,"gp");
    for(let y=-176;y<-122;y+=7) { tree("tamarisk",126,y,y&3,"gkp"); put("bench",126,y+3,1,1,"m",0,"gkp"); tree("streetLamp",129,y+1,0,"gp"); }
    for(const [x,y] of [[181,-168],[188,-166],[196,-166],[170,-175],[198,-158],[155,-145],[155,-161]]) put("bench",x,y,1,1,"m",0,"gpq");
    for(const [x,y] of [[185,-168],[198,-168],[182,-155],[168,-170],[191,-160],[151,-169],[151,-141],[205,-155],[229,-143],[247,-168]])
      tree("streetLamp",x,y,0,"gpvq");
    const kinds=["olive","olive","pine","oleander","cypress","olive","tamarisk","agave"];
    for(let y=area.y0;y<area.y1;y+=3) for(let x=area.x0+2;x<area.x1;x+=3) {
      const n=noise(x,y,577), px=x+Math.floor(noise(x,y,579)*2), py=y+Math.floor(noise(x,y,581)*2);
      if(n<.5 || (x>148 && x<159) || !free(px-1,py-1,3,3,"gvpr")|| tile(px,py)!=="g") continue;
      const kind=kinds[Math.floor(noise(x,y,583)*kinds.length)];
      put(kind,px,py,1,1,kind==="agave"?"m":"t",Math.floor(n*97)%5);
    }
    // Pots, bins and cats by the doors.
    for(const [x,y,w,d,v] of homes) {
      if(noise(v,1,587)>.55) put("oleander",x+w,y+d-1,1,1,"t",v%5);
      if(noise(v,2,587)>.7) put("bins",x-2,y+d,2,1,"m",v);
      else if(noise(v,2,587)>.55) put("scooter",x-1,y+d-1,1,1,"m",v);
      if(noise(v,3,587)>.8 && tile(x+1,y+d)==="g") place("cat",x+1,y+d,1,1,null,v);
    }

    // Boats drawn up along the walk.
    for(const [y,v] of [[-170,0],[-155,2],[-139,1],[-124,3]]) if(tile(121,y)==="~" && tile(123,y)==="~") place("boat",121,y,3,1,null,v);

    seal(fill,tile);
    sites.push(
      {name:"Priko vode",title:"Priko vode · the old stone houses and chapel",approach:[134,-156],bounds:[125,-179,147,-120]},
      {name:"Mlinice na Jadru",title:"Mlinice · mills on the Jadro",approach:[156,-155],bounds:[147,-179,162,-120]},
      {name:"Park Solin",title:"Gradski park · parish church of Solin",approach:[184,-165],bounds:[163,-179,203,-148]});
  }

  // The streets and the road on to Gripe, as roadway.js draws them.
  const ribbons=()=>[...streets,link].map(points=>({points,half:1.5}));
  return {build,draw,types:Object.keys(art),ribbons};
})();
