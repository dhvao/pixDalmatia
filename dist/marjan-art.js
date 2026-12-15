"use strict";

// Art for Marjan and the western shore (placed by marjan.js): the pine wood,
// the villas of Meje, the stone houses and churches of Veli Varoš, the
// landmarks and the boats. The landmarks follow photographs; only the south,
// east and top faces are ever seen.
const MarjanArt=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const white=mat([240,237,226],"stucco"), cream=mat([232,219,188],"stucco"), stone=mat([214,200,170],"ashlar");
  const paleStone=mat([233,224,201],"ashlar"), greyStone=mat([178,170,152],"brick"), darkStone=mat([148,138,122],"brick");
  const marble=mat([244,238,220],"ashlar"), rock=mat([205,204,192],"rock"), rockShade=mat([168,168,158],"rock");
  const tile=[mat([200,106,70],"pantile"),mat([188,98,68],"pantile"),mat([212,122,82],"pantile"),mat([172,92,72],"pantile")];
  const slate=mat([138,134,124],"pantile");
  const glass=mat([74,128,150]), glint=mat([160,204,206]), dark=mat([44,56,62]), navy=mat([34,62,104]);
  const wood=mat([140,100,66]), teak=mat([184,136,86]), iron=mat([76,86,86]), steel=mat([178,188,190]);
  const shutter=[mat([72,116,92]),mat([66,108,130]),mat([150,86,62]),mat([232,230,218])];
  const bronze=mat([96,128,112]), gold=mat([232,184,82]), red=mat([190,64,52]), teal=mat([66,152,158]);
  const water=mat([72,184,206],"adriatic"), deepWater=mat([48,150,184],"adriatic"), lane=mat([236,244,244]);
  const pineTone=[mat([66,112,74]),mat([82,128,80]),mat([96,140,86]),mat([58,100,70]),mat([108,148,88])];
  const trunk=mat([118,88,62]), cypressTone=mat([52,92,68]), lawn=mat([120,151,99],"grass");
  const hullColors=[white,white,navy,white,mat([176,58,52]),mat([232,226,206])];
  const cloth=[mat([214,96,76]),mat([240,196,86]),mat([86,156,170]),mat([238,232,214])];

  // ------------------------------------------------------------- shapes
  const twoSided=(mesh,points,m)=>{ surface(mesh,points,m); surface(mesh,[...points].reverse(),m); };
  // A hipped roof over a rectangle.
  function hip(mesh,x,y,z,w,d,h,m) {
    const a=[x-w/2,y-d/2,z], b=[x+w/2,y-d/2,z], c=[x+w/2,y+d/2,z], e=[x-w/2,y+d/2,z];
    const rx=Math.max(0,(w-d)/2), ry=Math.max(0,(d-w)/2);
    const l=[x-rx,y-ry,z+h], r=[x+rx,y+ry,z+h];
    if(w>=d) {
      surface(mesh,[a,b,r,l],m); surface(mesh,[b,c,r,r],m); surface(mesh,[c,e,l,r],m); surface(mesh,[e,a,l,l],m);
    } else {
      surface(mesh,[a,b,l,l],m); surface(mesh,[b,c,r,l],m); surface(mesh,[c,e,r,r],m); surface(mesh,[e,a,l,r],m);
    }
    box(mesh,x,y,z+h-.04,rx*2+.12,ry*2+.12,.09,m,1.14);
  }
  // A gabled roof; `along` says which way the ridge runs.
  function gable(mesh,x,y,z,w,d,h,m,wall,along="x") {
    const a=[x-w/2,y-d/2,z], b=[x+w/2,y-d/2,z], c=[x+w/2,y+d/2,z], e=[x-w/2,y+d/2,z];
    if(along==="x") {
      const l=[x-w/2,y,z+h], r=[x+w/2,y,z+h];
      surface(mesh,[a,b,r,l],m); surface(mesh,[c,e,l,r],m);
      twoSided(mesh,[b,c,r,r],wall);
    } else {
      const n=[x,y-d/2,z+h], s=[x,y+d/2,z+h];
      surface(mesh,[b,c,s,n],m); surface(mesh,[e,a,n,s],m);
      twoSided(mesh,[e,c,s,s],wall);
    }
  }
  const south=(mesh,x,y,z,w,h,m,out=.04)=>box(mesh,x,y+out/2,z,w,out,h,m);
  const east=(mesh,x,y,z,w,h,m,out=.04)=>box(mesh,x+out/2,y,z,out,w,h,m);
  // Rows of windows on the two walls the camera sees.
  function windows(mesh,o,{levels=2,z=.45,step=1.25,fh=1.15,pane=glass,frame=paleStone,shut=null,w=.44,h=.62,pitch=1.15,faces="se",door=false}={}) {
    const {x0,x1,y0,y1}=o;
    const row=(from,to,draw)=>{
      const n=Math.max(1,Math.floor((to-from-.3)/pitch)), gap=(to-from)/n;
      for(let i=0;i<n;i++) draw(from+gap*(i+.5),i);
    };
    for(let l=0;l<levels;l++) {
      const zz=z+l*fh;
      if(faces.includes("s")) row(x0,x1,(u,i)=>{
        const isDoor=door && l===0 && i===0;
        south(mesh,u,y1,isDoor?.07:zz,w,isDoor?h+zz:h,isDoor?wood:pane);
        if(!isDoor) south(mesh,u,y1,zz-.07,w+.16,.07,frame,.09);
        if(shut && !isDoor) for(const s of [-1,1]) south(mesh,u+s*(w/2+.09),y1,zz,.14,h,shut,.07);
      });
      if(faces.includes("e")) row(y0,y1,u=>{
        east(mesh,x1,u,zz,w,h,pane);
        east(mesh,x1,u,zz-.07,w+.16,.07,frame,.09);
        if(shut) for(const s of [-1,1]) east(mesh,x1,u+s*(w/2+.09),zz,.14,h,shut,.07);
      });
    }
    return step;
  }
  // A plain mass with a cornice.
  function mass(mesh,x0,y0,x1,y1,z,h,m,cap=paleStone) {
    box(mesh,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,h,m);
    box(mesh,(x0+x1)/2,(y0+y1)/2,z+h-.02,x1-x0+.12,y1-y0+.12,.13,cap);
  }
  function column(mesh,x,y,z,h,r=.12,m=marble) {
    box(mesh,x,y,z,r*3,r*3,.1,m);
    lathe(mesh,x,y,z+.1,[[0,r],[h-.24,r*.85]],7,m);
    box(mesh,x,y,z+h-.14,r*3,r*3,.14,m);
  }
  function arch(mesh,x,y,z,r,h,m=dark,face="s") {
    const put=face==="s"?(u,zz,w,hh)=>south(mesh,x+u,y,zz,w,hh,m):(u,zz,w,hh)=>east(mesh,x,y+u,zz,w,hh,m);
    put(0,z,r*2,h-r*.7);
    put(0,z+h-r*.7,r*1.66,r*.36);
    put(0,z+h-r*.34,r*1.06,r*.32);
  }
  function cypress(mesh,x,y,h) {
    lathe(mesh,x,y,.05,[[0,.1],[.5,.3],[h*.45,.38],[h*.75,.26],[h,.03]],6,cypressTone);
  }
  function crown(mesh,x,y,z,r,m,turn=0) {
    lathe(mesh,x,y,z,[[0,r*.45],[r*.34,r],[r*.7,r*.62],[r*.98,r*.12]],6,m,turn);
  }
  function smallPalm(mesh,x,y,h=2.5) {
    lathe(mesh,x,y,.05,[[0,.16],[h,.12]],6,trunk);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4+.2;
      const p=(r,u,z)=>[x+Math.cos(a)*r-Math.sin(a)*u,y+Math.sin(a)*r+Math.cos(a)*u,z];
      twoSided(mesh,[p(0,0,h+.1),p(.6,-.18,h+.45),p(1.15,0,h-.05),p(.6,.18,h+.45)],pineTone[2+i%2]);
    }
  }
  const edges=o=>({x0:o.x,y0:o.y,x1:o.x+o.w,y1:o.y+o.d,cx:o.x+o.w/2,cy:o.y+o.d/2});

  // ------------------------------------------------------------- nature
  // A stand of Aleppo pines: three crowns over two bare trunks, spilling a
  // little past their two tiles so neighbouring stands close into one wood.
  function forest(mesh,o) {
    const {cx,cy}=edges(o), v=o.variant, spread=1+(o.w-2)*.32;
    const at=(i,k)=>(noise(v,i,k)-.5)*1.7;
    const n=v%5===0?2:3;
    for(let i=0;i<n;i++) {
      const x=cx+([-.55,.6,.02][i]+at(i,1)*.45)*spread;
      const y=cy+([-.3,.05,.62][i]+at(i,2)*.45)*spread;
      const h=1.35+noise(v,i,3)*1.05, r=(.92+noise(v,i,4)*.38)*spread;
      if(i<2) box(mesh,x,y,.05,.15,.15,h+.2,trunk);
      crown(mesh,x,y,h,r,pineTone[(v+i)%5],v+i);
    }
  }
  // Loose white karst along a rocky shore.
  function shoreRocks(mesh,o) {
    const {cx,cy}=edges(o), v=o.variant;
    for(let i=0;i<3;i++) {
      const x=cx+(noise(v,i,11)-.5)*.9, y=cy+(noise(v,i,12)-.5)*.9, r=.18+noise(v,i,13)*.3;
      lathe(mesh,x,y,.02,[[0,r],[r*.55,r*.72],[r*.9,r*.18]],5,i?rock:rockShade,v+i*1.3);
    }
  }
  // The white limestone band under the ridge: a broken wall of rock faces.
  function karstWall(mesh,o) {
    const {x0,y0,x1,y1}=edges(o), v=o.variant;
    for(let i=0;i<4;i++) {
      const x=x0+(x1-x0)*(.15+.7*noise(v,i,21)), y=y0+(y1-y0)*(.15+.7*noise(v,i,22));
      const h=.9+noise(v,i,23)*1.9, r=.55+noise(v,i,24)*.55;
      lathe(mesh,x,y,.03,[[0,r],[h*.45,r*.86],[h*.82,r*.6],[h,r*.14]],5,i%3?rock:rockShade,v+i*2.1,.75);
    }
    if(v%3===0) crown(mesh,x0+.6,y0+.6,.9,.55,pineTone[v%5]);
  }

  // ------------------------------------------------------------- houses
  // Old Veli Varoš: rubble stone, steep tile roofs, green shutters, an outside
  // stair or a vine pergola.
  function stoneHouse(mesh,o) {
    const e=edges(o), v=o.variant, two=v%3!==0;
    const x0=e.x0+.12, x1=e.x1-.14, y0=e.y0+.12, y1=e.y1-.34, h=two?2.35:1.6;
    const wall=[greyStone,stone,darkStone,mat([222,196,160],"brick"),greyStone][v%5];
    box(mesh,(x0+x1)/2,(y0+y1)/2,.05,x1-x0,y1-y0,h,wall);
    windows(mesh,{x0,x1,y0,y1},{levels:two?2:1,z:.55,fh:1.05,pitch:.95,w:.3,h:.46,shut:shutter[v%3],door:true});
    const m=v%7===3?slate:tile[v%4];
    gable(mesh,(x0+x1)/2,(y0+y1)/2,h+.05,x1-x0+.18,y1-y0+.2,.62+(v%2)*.2,m,wall,v%4===1?"y":"x");
    box(mesh,x0+.45,y0+.5,h+.3,.24,.24,.72,wall);
    box(mesh,x0+.45,y0+.5,h+1.02,.34,.34,.09,m);
    if(v%4===2 && two) for(let i=0;i<5;i++) box(mesh,x1-.35-i*.24,y1+.17,.05,.24,.34,1.15-i*.22,stone);
    else if(v%4===0) {
      box(mesh,x1-.5,y1+.2,1.18,1.0,.36,.09,pineTone[2]);
      box(mesh,x1-.95,y1+.33,.05,.06,.06,1.15,wood);
      box(mesh,x1-.08,y1+.33,.05,.06,.06,1.15,wood);
    } else if(v%5===1) for(let i=0;i<3;i++) box(mesh,x0+.4+i*.42,y1+.12,1.45,.3,.04,.34,cloth[(v+i)%4]);
  }
  // Meje's villas, four ways: a white modern house with glass and a flat roof, a
  // Mediterranean villa with an arched loggia, a stone house with a tower and a
  // rose-coloured Secession villa. `variant` picks the style and the details.
  function villa(mesh,o) {
    const e=edges(o), v=o.variant, style=v%4;
    const x0=e.x0+.2, x1=e.x1-.25, y0=e.y0+.2, y1=e.y1-.5, cx=(x0+x1)/2, cy=(y0+y1)/2, w=x1-x0, d=y1-y0;
    box(mesh,e.cx,y1+.22,.05,e.x1-e.x0-.3,.44,.09,paleStone);
    if(style===0) {
      mass(mesh,x0,y0,x1,y1,.05,1.28,white,white);
      for(let i=0;i<Math.floor(w/1.05);i++) south(mesh,x0+.55+i*1.05,y1,.14,.86,1.0,glass);
      east(mesh,x1,cy,.3,d*.62,.82,glass);
      const ux1=x1-.95;
      mass(mesh,x0+.1,y0,ux1,y1-.55,1.4,1.15,v%8<4?white:cream,white);
      south(mesh,(x0+ux1)/2,y1-.55,1.55,ux1-x0-.5,.82,glass);
      east(mesh,ux1,cy-.3,1.6,d*.4,.7,glass);
      box(mesh,cx,y1-.04,1.42,w,.08,.34,glint);
      box(mesh,x1-.45,y1-.35,1.42,.5,.5,.07,teak);
      box(mesh,x0+.6,y0+.5,2.55,.62,.5,.22,steel);
    } else if(style===1) {
      const wall=[cream,mat([238,206,164],"stucco"),white,mat([226,170,132],"stucco")][(v>>2)%4];
      mass(mesh,x0,y0,x1,y1,.05,2.3,wall,paleStone);
      const n=Math.max(2,Math.floor(w/1.05));
      for(let i=0;i<n;i++) arch(mesh,x0+w*(i+.5)/n,y1,.1,w/n*.33,1.02,dark);
      windows(mesh,{x0,x1,y0,y1},{levels:1,z:1.42,pitch:1.05,w:.4,h:.62,shut:shutter[v%3],faces:"s"});
      windows(mesh,{x0,x1,y0,y1},{levels:2,z:.42,fh:1.0,pitch:1.2,w:.36,h:.56,shut:shutter[v%3],faces:"e"});
      box(mesh,cx,y1+.13,1.22,w-.3,.3,.09,marble);
      box(mesh,cx,y1+.27,1.55,w-.3,.04,.05,iron);
      hip(mesh,cx,cy,2.45,w+.32,d+.32,.85,tile[v%4]);
      box(mesh,x0+.6,y0+.6,2.8,.3,.3,.7,wall);
    } else if(style===2) {
      const tower=Math.min(1.5,w*.34);
      mass(mesh,x0,y0+.15,x1-tower,y1,.05,1.95,stone,paleStone);
      windows(mesh,{x0,x1:x1-tower,y0:y0+.15,y1},{levels:2,z:.36,fh:.9,pitch:1.0,w:.36,h:.5,shut:shutter[(v+1)%3],faces:"s"});
      hip(mesh,(x0+x1-tower)/2,(y0+y1)/2+.07,2.1,x1-tower-x0+.2,d+.1,.7,tile[(v+1)%4]);
      mass(mesh,x1-tower,y0,x1,y0+tower+.2,.05,3.15,paleStone,marble);
      windows(mesh,{x0:x1-tower,x1,y0,y1:y0+tower+.2},{levels:3,z:.45,fh:.95,pitch:.7,w:.3,h:.52});
      hip(mesh,x1-tower/2,y0+tower/2+.1,3.3,tower+.24,tower+.44,.72,tile[v%4]);
      box(mesh,x1-tower/2,(y0+tower+.2+y1)/2,.05,tower-.2,y1-y0-tower-.3,.6,stone);
    } else {
      const rose=mat([222,158,140],"stucco");
      mass(mesh,x0,y0,x1,y1,.05,2.45,rose,white);
      windows(mesh,{x0,x1,y0,y1},{levels:2,z:.42,fh:1.12,pitch:1.0,w:.4,h:.7,frame:white,shut:shutter[3]});
      box(mesh,cx,y1+.16,1.34,1.5,.42,.1,white);
      for(let i=0;i<5;i++) box(mesh,cx-.66+i*.33,y1+.35,1.44,.05,.05,.3,white);
      box(mesh,cx,y1+.35,1.74,1.42,.07,.07,white);
      hip(mesh,cx,cy,2.6,w+.28,d+.28,1.05,v%8<4?slate:tile[2]);
      mass(mesh,cx-.55,y1-.7,cx+.55,y1-.05,2.5,.65,rose,white);
      south(mesh,cx,y1-.05,2.62,.42,.42,glass);
      gable(mesh,cx,y1-.38,3.24,1.26,.76,.45,tile[2],rose,"y");
    }
    // A garden wall, a gate and something growing at the corner.
    box(mesh,e.x0+.9,e.y1-.07,.05,1.55,.1,.32,greyStone);
    box(mesh,e.x1-.9,e.y1-.07,.05,1.55,.1,.32,greyStone);
    if(v%3===0) cypress(mesh,e.x1-.14,e.y1-.4,2.2);
    else if(v%3===1) smallPalm(mesh,e.x0+.3,e.y1-.35,1.7);
    else crown(mesh,e.x1-.2,e.y1-.35,.3,.44,pineTone[4]);
  }
  function villaPool(mesh,o) {
    const e=edges(o), v=o.variant;
    box(mesh,e.cx,e.cy,.045,o.w-.14,o.d-.14,.07,paleStone);
    box(mesh,e.cx-.08,e.cy-.06,.1,o.w-.62,o.d-.72,.035,v%2?water:deepWater,1.15);
    for(const u of [-.42,.08]) {
      box(mesh,e.cx+u,e.y1-.3,.1,.34,.16,.1,white);
      box(mesh,e.cx+u,e.y1-.36,.18,.34,.06,.14,cloth[v%4]);
    }
    box(mesh,e.x1-.3,e.y0+.28,.1,.05,.05,.95,wood);
    lathe(mesh,e.x1-.3,e.y0+.28,1.0,[[0,.48],[.14,.3],[.22,.04]],8,cloth[(v+1)%4]);
  }
  // The stepped apartment rows behind the western waterfront.
  function obalaRow(mesh,o) {
    const e=edges(o), v=o.variant, n=Math.max(2,Math.round(o.w/2.1));
    const span=(o.w-.3)/n;
    for(let i=0;i<n;i++) {
      const x0=e.x0+.15+i*span, x1=x0+span-.04, back=e.y0+.2+(i%2)*.2, front=e.y1-.45-(i%2)*.12;
      const h=2.7+((v+i)%3)*.28;
      mass(mesh,x0,back,x1,front,.05,h,[white,cream,white,mat([236,226,206],"stucco")][(v+i)%4],white);
      for(let l=0;l<3;l++) {
        south(mesh,(x0+x1)/2,front,.3+l*.9,span-.5,.52,dark);
        box(mesh,(x0+x1)/2,front+.16,.3+l*.9,span-.28,.3,.08,white);
        box(mesh,(x0+x1)/2,front+.3,.38+l*.9,span-.28,.03,.24,glint);
      }
      if(i===n-1) windows(mesh,{x0,x1,y0:back,y1:front},{levels:3,z:.42,fh:.9,pitch:1.0,faces:"e",w:.34,h:.48});
      hip(mesh,(x0+x1)/2,(back+front)/2,h+.14,x1-x0+.14,front-back+.16,.6,tile[(v+i)%4]);
    }
  }
  // The long white office block on the waterfront: ribbon windows and fins.
  function officeSlab(mesh,o) {
    const e=edges(o), x0=e.x0+.25, x1=e.x1-.25, y0=e.y0+.4, y1=e.y1-.55, h=3.9;
    mass(mesh,x0,y0,x1,y1,.05,h,white,marble);
    south(mesh,(x0+x1)/2,y1,.12,x1-x0-.4,.78,glass);
    for(let l=1;l<4;l++) {
      south(mesh,(x0+x1)/2,y1,.2+l*.92,x1-x0-.3,.52,navy);
      east(mesh,x1,(y0+y1)/2,.2+l*.92,y1-y0-.4,.52,navy);
    }
    for(let u=x0+.3;u<x1;u+=.78) box(mesh,u,y1+.09,1.0,.09,.14,h-.95,white);
    box(mesh,(x0+x1)/2,y1+.35,.92,x1-x0-.6,.62,.11,marble);
    box(mesh,x0+1.2,(y0+y1)/2,h+.14,1.5,1.1,.45,stone);
  }
  // Split's city hall (the 1930s Banovina): four pale wings round a garden court.
  function cityHall(mesh,o) {
    const e=edges(o), x0=e.x0+.3, x1=e.x1-.3, y0=e.y0+.3, y1=e.y1-.55, t=2.1, h=3.2;
    const wing=(a,b,c,d2,faces)=>{
      mass(mesh,a,b,c,d2,.05,h,paleStone,marble);
      windows(mesh,{x0:a,x1:c,y0:b,y1:d2},{levels:3,z:.55,fh:.9,pitch:.78,w:.32,h:.56,frame:marble,pane:navy,faces});
      hip(mesh,(a+c)/2,(b+d2)/2,h+.16,c-a+.1,d2-b+.1,.32,tile[1]);
    };
    box(mesh,(x0+x1)/2,(y0+y1)/2,.05,x1-x0-2*t,y1-y0-2*t,.07,lawn);
    wing(x0,y0,x1,y0+t,"s");
    wing(x0,y0+t,x0+t,y1-t,"e");
    cypress(mesh,(x0+x1)/2-.7,(y0+y1)/2,2.6);
    cypress(mesh,(x0+x1)/2+.7,(y0+y1)/2,2.6);
    wing(x1-t,y0+t,x1,y1-t,"e");
    wing(x0,y1-t,x1,y1,"se");
    const cx=(x0+x1)/2;
    box(mesh,cx,y1+.18,.05,3.1,.4,.16,marble);
    for(const u of [-1.2,-.4,.4,1.2]) column(mesh,cx+u,y1+.22,.2,1.55,.11);
    box(mesh,cx,y1+.18,1.72,3.0,.44,.2,marble);
    box(mesh,cx-.6,y1+.2,1.92,.04,.04,.9,iron);
    for(const [i,m] of [red,white,navy].entries()) box(mesh,cx-.33,y1+.2,2.62-i*.11,.52,.03,.11,m);
  }

  // ------------------------------------------------------------- churches
  // A small clock face on a south wall.
  function clock(mesh,x,y,z,r) {
    for(const [w,dz,h] of [[.62,-1,.3],[.9,-.7,.3],[1,-.4,.8],[.9,.4,.3],[.62,.7,.3]])
      south(mesh,x,y,z+dz*r,w*r*2,h*r,white,.07);
    south(mesh,x,y,z,.035,r*.7,dark,.1);
    south(mesh,x+r*.22,y,z,r*.5,.035,dark,.1);
  }
  // A moulding that steps out on all sides of a tower.
  const band=(mesh,x,y,z,w,d,m=marble,h=.13)=>box(mesh,x,y,z,w,d,h,m);
  // A bell opening with its bell, on the south or east face.
  function belfry(mesh,x,y,z,half,r,h,face="s") {
    const fx=face==="s"?x:x+half, fy=face==="s"?y+half:y;
    arch(mesh,fx,fy,z,r+.06,h+.07,marble,face);
    arch(mesh,face==="s"?fx:fx+.03,face==="s"?fy+.03:fy,z,r,h,dark,face);
    lathe(mesh,face==="s"?fx:fx+.05,face==="s"?fy+.05:fy,z+h*.34,[[0,r*.62],[.07,r*.5],[.24,r*.3],[.3,r*.08]],7,bronze);
  }
  // Sv. Križ, the parish church of Veli Varoš, from its photograph: white Brač
  // stone; the gabled nave front with a little bell gable on its ridge; the
  // tall tiered tower with a round window, balustraded bell openings and a
  // domed cap; and the lower side wing with its three arched windows. An iron
  // fence on stone piers closes the forecourt.
  function varosChurch(mesh,o) {
    const e=edges(o), x0=e.x0+.25, x1=e.x1-.25, y0=e.y0+.25, front=e.y1-1.15;
    const white0=mat([236,230,214],"ashlar"), trim=mat([246,242,230],"ashlar");
    const naveEast=x0+3.0, towerEast=naveEast+1.8, ncx=(x0+naveEast)/2, depth=front-y0, cy=(y0+front)/2;
    // The nave and its front.
    box(mesh,ncx,cy,.05,naveEast-x0,depth,3.25,white0);
    gable(mesh,ncx,cy,3.3,naveEast-x0+.14,depth+.04,1.25,tile[1],white0,"y");
    for(let i=0;i<7;i++) {
      const t=(i+.5)/7, u=(naveEast-x0)/2*(1-t);
      for(const s of [-1,1]) south(mesh,ncx+s*u,front,3.26+t*1.22,.3,.14,trim,.1);
    }
    box(mesh,ncx,front-.14,4.3,.66,.3,.72,trim);
    gable(mesh,ncx,front-.14,5.02,.8,.4,.26,trim,trim,"y");
    south(mesh,ncx,front+.01,4.48,.24,.34,dark);
    box(mesh,ncx,front-.14,5.24,.06,.06,.46,iron);
    box(mesh,ncx,front-.14,5.52,.26,.06,.06,iron);
    // Porch, door, two tall windows and the small round one.
    arch(mesh,ncx,front,.1,.46,1.5,trim);
    arch(mesh,ncx,front+.05,.1,.33,1.3,wood);
    for(const s of [-1,1]) box(mesh,ncx+s*.52,front+.14,.05,.12,.2,1.5,trim);
    gable(mesh,ncx,front+.14,1.62,1.34,.34,.36,trim,trim,"y");
    for(const s of [-.85,.85]) { arch(mesh,ncx+s,front,1.55,.2,1.05,trim); arch(mesh,ncx+s,front+.04,1.6,.13,.92,navy); }
    for(const [w,z] of [[.2,2.55],[.34,2.64],[.2,2.82]]) south(mesh,ncx,front,z,w,.1,navy,.06);
    // The side wing.
    const wcx=(towerEast+x1)/2, wfront=front-.3;
    box(mesh,wcx,(y0+.35+wfront)/2,.05,x1-towerEast,wfront-y0-.35,2.6,white0);
    band(mesh,wcx,(y0+.35+wfront)/2,2.63,x1-towerEast+.18,wfront-y0-.17,trim,.16);
    hip(mesh,wcx,(y0+.35+wfront)/2,2.79,x1-towerEast+.1,wfront-y0-.25,.5,tile[0]);
    for(let i=0;i<3;i++) {
      const u=towerEast+(x1-towerEast)*(i+.5)/3;
      arch(mesh,u,wfront,1.3,.22,.9,trim); arch(mesh,u,wfront+.04,1.35,.15,.76,wood);
    }
    arch(mesh,x1-.45,wfront,.08,.24,.95,trim); arch(mesh,x1-.45,wfront+.04,.08,.17,.82,wood);
    for(const v of [1.1,2.3,3.5]) if(y0+.35+v<wfront-.4) arch(mesh,x1,y0+.35+v,1.3,.15,.8,navy,"e");
    // The tower, standing a little proud of the front.
    const tw=1.8, tx=naveEast+tw/2, ty=front-tw/2+.32, face=ty+tw/2;
    band(mesh,tx,ty,.05,tw+.22,tw+.22,trim,.5);
    box(mesh,tx,ty,.05,tw,tw,3.95,white0);
    for(const z of [1.0,2.25]) { south(mesh,tx,face,z,.2,.42,dark); east(mesh,tx+tw/2,ty,z,.2,.42,dark); }
    for(const [w,z] of [[.3,3.3],[.46,3.4],[.3,3.64]]) { south(mesh,tx,face,z,w,.13,dark,.07); east(mesh,tx+tw/2,ty,z,w,.13,dark,.07); }
    band(mesh,tx,ty,3.98,tw+.34,tw+.34,trim,.2);
    box(mesh,tx,ty,4.18,tw-.18,tw-.18,1.75,white0);
    for(const s of ["s","e"]) belfry(mesh,tx,ty,4.3,(tw-.18)/2,.34,1.28,s);
    for(let i=0;i<5;i++) {
      box(mesh,tx-.32+i*.16,ty+(tw-.18)/2+.07,4.3,.06,.06,.24,trim);
      box(mesh,tx+(tw-.18)/2+.07,ty-.32+i*.16,4.3,.06,.06,.24,trim);
    }
    for(const s of [-1,1]) {
      box(mesh,tx+s*(tw-.3)/2,ty+(tw-.18)/2,4.18,.2,.14,1.75,trim);
      box(mesh,tx+(tw-.18)/2,ty+s*(tw-.3)/2,4.18,.14,.2,1.75,trim);
    }
    band(mesh,tx,ty,5.93,tw+.28,tw+.28,trim,.18);
    gable(mesh,tx,ty,6.11,tw+.12,tw+.12,.34,trim,trim,"y");
    lathe(mesh,tx,ty,6.11,[[0,.72],[.55,.72],[.62,.8],[.72,.62]],8,white0,Math.PI/8);
    for(const [dx,dy] of [[0,.7],[.7,0]]) box(mesh,tx+dx,ty+dy,6.34,.2,.2,.24,dark);
    lathe(mesh,tx,ty,6.83,[[0,.66],[.3,.6],[.56,.4],[.72,.14],[.78,.04]],8,mat([184,108,92],"pantile"),Math.PI/8);
    box(mesh,tx,ty,7.6,.07,.07,.62,iron);
    for(const z of [7.9,8.08]) box(mesh,tx,ty,z,z<8?.4:.22,.06,.06,iron);
    // The railed forecourt.
    box(mesh,(x0+x1)/2,front+.55,.05,x1-x0,1.0,.05,mat([214,208,190],"pavers"));
    for(let u=towerEast+.15;u<=x1;u+=(x1-towerEast-.15)/3) box(mesh,u,e.y1-.1,.05,.22,.22,.85,greyStone);
    for(let u=towerEast+.35;u<x1;u+=.2) box(mesh,u,e.y1-.1,.05,.04,.04,.68,iron);
    box(mesh,(towerEast+x1)/2+.08,e.y1-.1,.66,x1-towerEast-.15,.05,.05,iron);
  }
  // The church and monastery of Sv. Frane at the west end of the Riva, from
  // its photograph: the three-storey monastery with white shutters, arched
  // hoods over the first floor, a corbel frieze, a parapet over the middle and
  // a cloister court behind; beside it the church front of honey stone with its
  // porch, rose window and pinnacled gable, and the clock tower rising out of
  // the middle of it to a triple belfry, a lantern and a green spire.
  function franeChurch(mesh,o) {
    const e=edges(o), x0=e.x0+.2, x1=e.x1-.2, y0=e.y0+.25, front=e.y1-.55;
    const render=mat([222,213,192],"stucco"), trim=mat([242,236,220],"ashlar"), honey=mat([222,198,154],"ashlar");
    const spire=mat([104,136,120]), roseBlue=mat([74,92,170]);
    const mx1=x1-3.6, mcx=(x0+mx1)/2, wingFront=front-2.6, h=3.5;
    // The monastery: a front range and two more round the cloister.
    mass(mesh,x0,wingFront,mx1,front,.05,h,render,trim);
    mass(mesh,x0,y0,x0+1.6,wingFront,.05,h-.5,render,trim);
    mass(mesh,x0+1.6,y0,mx1,y0+1.3,.05,h-.5,render,trim);
    box(mesh,(x0+1.6+mx1)/2,(y0+1.3+wingFront)/2,.05,mx1-x0-1.6,wingFront-y0-1.3,.07,mat([190,182,160],"pavers"));
    for(let u=x0+2.0;u<mx1-.2;u+=.62) column(mesh,u,y0+1.55,.1,1.3,.08);
    hip(mesh,(x0+1.6+mx1)/2,y0+1.5,1.42,mx1-x0-1.6,.66,.3,tile[1]);
    lathe(mesh,(x0+1.6+mx1)/2+.4,(y0+1.3+wingFront)/2+.2,.1,[[0,.32],[.36,.32],[.42,.2]],8,trim);
    hip(mesh,x0+.8,(y0+wingFront)/2,h-.36,1.8,wingFront-y0+.2,.6,tile[0]);
    hip(mesh,(x0+1.6+mx1)/2,y0+.65,h-.36,mx1-x0-1.4,1.5,.6,tile[0]);
    hip(mesh,mcx,(wingFront+front)/2,h+.14,mx1-x0+.14,front-wingFront+.16,.66,tile[1]);
    const bays=7, step=(mx1-x0)/bays;
    for(let i=0;i<bays;i++) {
      const u=x0+step*(i+.5);
      // Ground floor: arched doors and windows in rusticated stone.
      arch(mesh,u,front,.1,.27,.98,trim); arch(mesh,u,front+.04,i%2?.1:.34,.19,i%2?.86:.6,wood);
      for(const [z,hood] of [[1.5,true],[2.5,false]]) {
        arch(mesh,u,front,z,.24,.8,trim);
        south(mesh,u,front+.04,z+.04,.34,.58,white,.04);
        south(mesh,u,front+.06,z+.04,.03,.58,greyStone,.04);
        south(mesh,u,front,z-.08,.56,.07,trim,.11);
        if(hood) arch(mesh,u,front-.02,z+.7,.3,.26,trim);
      }
      south(mesh,u,front,h-.16,.14,.14,trim,.09);
      south(mesh,u+step/2,front,h-.16,.14,.14,trim,.09);
    }
    south(mesh,mcx,front,1.26,mx1-x0,.1,trim,.1);
    for(const u of [x0+step*2,x0+step*5]) south(mesh,u,front,.1,.09,h-.1,trim,.12);
    box(mesh,mcx,front-.12,h+.1,step*3+.1,.3,.56,trim);
    for(let i=0;i<9;i++) south(mesh,mcx-step*1.4+i*step*.35,front+.04,h+.28,.15,.17,dark,.02);
    box(mesh,mcx-.55,front+.12,1.6,.04,.04,1.6,iron);
    for(const [i,m] of [red,white,navy].entries()) box(mesh,mcx-.36,front+.12,3.04-i*.12,.34,.03,.12,m);
    // The church: nave behind the front, then the front itself.
    const cx0=mx1, cw=x1-cx0, ccx=cx0+cw/2;
    box(mesh,ccx,(y0+.4+front)/2,.05,cw-.14,front-y0-.4,3.2,honey);
    gable(mesh,ccx,(y0+.4+front)/2,3.25,cw,front-y0-.36,.95,tile[2],honey,"y");
    box(mesh,ccx,front-.08,.05,cw,.34,3.4,honey);
    for(let i=0;i<8;i++) {
      const t=i/8, half=(cw/2-.12)*(1-t)+.55*t;
      for(const s of [-1,1]) {
        box(mesh,ccx+s*half,front-.08,3.42+t*1.05,.34,.34,.18,honey);
        south(mesh,ccx+s*half,front+.09,3.56+t*1.05,.4,.08,trim,.08);
        south(mesh,ccx+s*half,front+.09,3.3+t*1.05,.1,.16,trim,.05);
      }
    }
    for(const u of [cx0+.16,x1-.16]) {
      box(mesh,u,front,.05,.3,.46,3.85,honey);
      band(mesh,u,front,3.9,.4,.56,trim,.12);
      lathe(mesh,u,front,4.02,[[0,.17],[.2,.1],[.42,.02]],4,trim,Math.PI/4);
    }
    const face=front+.09;
    for(let i=0;i<3;i++) box(mesh,ccx,face+.34-i*.1,.05,1.5-i*.12,.5-i*.1,.09+i*.09,trim);
    arch(mesh,ccx,face,.3,.55,1.45,trim); arch(mesh,ccx,face+.05,.3,.38,1.24,dark); south(mesh,ccx,face+.08,.3,.6,.86,wood);
    gable(mesh,ccx,face+.06,1.74,1.34,.3,.42,trim,honey,"y");
    for(const s of [-1.16,1.16]) { arch(mesh,ccx+s,face,1.25,.19,1.12,trim); arch(mesh,ccx+s,face+.04,1.31,.12,.98,navy); }
    for(const [w,z] of [[.36,2.22],[.6,2.33],[.72,2.48],[.6,2.72],[.36,2.83]]) south(mesh,ccx,face,z,w,.15,trim,.06);
    for(const [w,z] of [[.2,2.36],[.4,2.46],[.48,2.58],[.4,2.68],[.2,2.76]]) south(mesh,ccx,face+.05,z,w,.1,roseBlue,.04);
    // The tower, its foot the middle of the front.
    const tw=1.3, ty=front-tw/2+.14, s=ty+tw/2;
    box(mesh,ccx,ty,3.2,tw,tw,2.6,honey);
    for(const u of [-.15,.15]) { arch(mesh,ccx+u,s,3.35,.14,.62,trim); arch(mesh,ccx+u,s+.04,3.38,.09,.53,dark); }
    clock(mesh,ccx,s,4.55,.34);
    for(let i=0;i<5;i++) south(mesh,ccx-.48+i*.24,s,5.55,.13,.16,trim,.07);
    band(mesh,ccx,ty,5.8,tw+.3,tw+.3,trim,.18);
    box(mesh,ccx,ty,5.98,tw-.1,tw-.1,1.45,honey);
    for(const u of [-.33,0,.33]) {
      arch(mesh,ccx+u,ty+(tw-.1)/2,6.3,.11,u?.82:.94,dark);
      arch(mesh,ccx+(tw-.1)/2,ty+u,6.3,.11,u?.82:.94,dark,"e");
    }
    south(mesh,ccx,ty+(tw-.1)/2,6.3,tw-.2,.07,trim,.09);
    band(mesh,ccx,ty,7.43,tw+.24,tw+.24,trim,.15);
    for(let i=0;i<6;i++) {
      box(mesh,ccx-.6+i*.24,s+.04,7.58,.07,.07,.3,trim);
      box(mesh,ccx+tw/2+.04,ty-.6+i*.24,7.58,.07,.07,.3,trim);
    }
    south(mesh,ccx,s+.04,7.86,tw+.1,.07,trim,.06);
    for(const [dx,dy] of [[-1,1],[1,1],[1,-1]]) lathe(mesh,ccx+dx*.62,ty+dy*.62,7.9,[[0,.09],[.28,.02]],4,trim);
    lathe(mesh,ccx,ty,7.58,[[0,.46],[1.0,.46],[1.04,.56],[1.12,.52]],8,honey,Math.PI/8);
    for(const [dx,dy] of [[0,.44],[.44,0],[.31,.31]]) box(mesh,ccx+dx,ty+dy,7.92,.11,.11,.56,dark);
    lathe(mesh,ccx,ty,8.7,[[0,.54],[.16,.42],[.75,.16],[1.35,.02]],8,spire,Math.PI/8);
    box(mesh,ccx,ty,10.0,.05,.05,.5,iron);
    box(mesh,ccx,ty,10.3,.24,.05,.05,iron);
  }
  // A little pre-Romanesque church with a squat tower and stone roof, as Sv.
  // Mikula and Sv. Nikola have.
  function smallChurch(mesh,o) {
    const e=edges(o), v=o.variant, x0=e.x0+.25, x1=e.x1-.25, y0=e.y0+.25, y1=e.y1-.35, cx=(x0+x1)/2, cy=(y0+y1)/2;
    box(mesh,cx,cy,.05,x1-x0,y1-y0,1.8,greyStone);
    gable(mesh,cx,cy,1.85,x1-x0+.16,y1-y0+.16,.62,slate,greyStone,v%2?"x":"y");
    arch(mesh,cx,y1,.08,.28,1.15,wood);
    for(const u of [-1,1]) south(mesh,cx+u*(x1-x0)*.34,y1,.9,.13,.4,dark);
    box(mesh,cx-.1,y0+(y1-y0)*.36,1.8,.82,.82,1.45,greyStone);
    south(mesh,cx-.1,y0+(y1-y0)*.36+.41,2.55,.2,.42,dark);
    east(mesh,cx+.31,y0+(y1-y0)*.36,2.55,.2,.42,dark);
    lathe(mesh,cx-.1,y0+(y1-y0)*.36,3.25,[[0,.66],[.5,.05]],4,slate,Math.PI/4);
    box(mesh,cx-.1,y0+(y1-y0)*.36,3.68,.05,.05,.35,iron);
    box(mesh,cx-.1,y0+(y1-y0)*.36,3.88,.18,.05,.05,iron);
  }
  // Sv. Jeronim: a chapel and hermit's cells built into the Marjan cliff.
  function cliffChapel(mesh,o) {
    const e=edges(o);
    for(let i=0;i<6;i++) {
      const x=e.x0+.3+i*(o.w-.6)/5, h=2.8+noise(i,o.x,31)*1.6;
      lathe(mesh,x,e.y0+.55,.03,[[0,.75],[h*.6,.66],[h,.16]],5,i%2?rock:rockShade,i*1.7,.8);
    }
    const x0=e.x0+.65, x1=e.x1-.55, y0=e.y0+.9, y1=e.y1-.35, cx=(x0+x1)/2;
    box(mesh,cx,(y0+y1)/2,.05,x1-x0,y1-y0,1.6,stone);
    gable(mesh,cx,(y0+y1)/2,1.65,x1-x0+.14,y1-y0+.14,.55,tile[3],stone,"x");
    arch(mesh,cx,y1,.08,.27,1.05,wood);
    south(mesh,x0+.35,y1,.7,.2,.36,dark);
    arch(mesh,e.x1-.5,e.y0+1.5,1.3,.22,.75,dark);
    box(mesh,cx,y0+.3,2.2,.34,.2,.62,stone);
    south(mesh,cx,y0+.4,2.35,.14,.3,dark);
  }
  // Meštrović's Crikvine (the Kaštelet): a stone court with a colonnade of
  // white columns under tiles, a well in the middle and the chapel behind.
  function crikvine(mesh,o) {
    const e=edges(o), x0=e.x0+.25, x1=e.x1-.25, y0=e.y0+.25, y1=e.y1-.4;
    const cx=(x0+x1)/2, chapelFront=y0+2.3;
    box(mesh,cx,(y0+y1)/2,.05,x1-x0,y1-y0,.06,mat([200,193,172],"pavers"));
    // The chapel across the north side.
    box(mesh,cx,y0+1.05,.05,x1-x0-.2,2.1,3.1,mat([206,186,152],"brick"));
    gable(mesh,cx,y0+1.05,3.2,x1-x0,2.35,.8,tile[1],stone,"x");
    for(let u=x0+1;u<x1-.6;u+=1.3) south(mesh,u,y0+2.1,2.05,.3,.55,dark);
    box(mesh,x1-.9,y0+.7,3.2,.9,.9,1.3,stone);
    hip(mesh,x1-.9,y0+.7,4.5,1.06,1.06,.4,tile[0]);
    // The three cloister walks.
    const walk=(a,b,c,d2)=>hip(mesh,(a+c)/2,(b+d2)/2,1.72,c-a+.12,d2-b+.12,.34,tile[0]);
    box(mesh,x0+.12,(chapelFront+y1)/2,.05,.24,y1-chapelFront,1.7,mat([190,170,138],"brick"));
    for(let y=chapelFront+.35;y<y1-.3;y+=1.05) column(mesh,x0+1.15,y,.1,1.62,.13);
    walk(x0,chapelFront,x0+1.35,y1);
    for(let y=chapelFront+.35;y<y1-.3;y+=1.05) column(mesh,x1-1.15,y,.1,1.62,.13);
    box(mesh,x1-.12,(chapelFront+y1)/2,.05,.24,y1-chapelFront,1.7,mat([190,170,138],"brick"));
    walk(x1-1.35,chapelFront,x1,y1);
    for(let u=x0+1.15;u<x1-1;u+=1.05) column(mesh,u,chapelFront+.3,.1,1.62,.13);
    walk(x0+1.2,chapelFront-.1,x1-1.2,chapelFront+.55);
    // The south wall with its gate, low enough to see the court over.
    box(mesh,(x0+cx-.7)/2,y1,.05,cx-.7-x0,.24,1.0,mat([206,186,152],"brick"));
    box(mesh,(cx+.7+x1)/2,y1,.05,x1-cx-.7,.24,1.0,mat([206,186,152],"brick"));
    for(const u of [-.82,.82]) box(mesh,cx+u,y1,.05,.3,.42,1.5,paleStone);
    box(mesh,cx,y1,1.45,1.9,.36,.2,paleStone);
    const wy=(chapelFront+y1)/2+.2;
    lathe(mesh,cx,wy,.1,[[0,.55],[.1,.55],[.16,.34],[.6,.4],[.68,.4]],8,marble);
    box(mesh,cx+1.3,chapelFront+.95,.1,.5,.4,.35,stone);
    lathe(mesh,cx+1.3,chapelFront+.95,.45,[[0,.24],[.5,.2],[.9,.28],[1.2,.1]],6,marble);
    cypress(mesh,e.x1-.2,e.y1-.25,3.4);
    cypress(mesh,e.x0+.2,e.y1-.25,3.1);
  }

  // ------------------------------------------------------------- Meje
  // The Meštrović Gallery: two three-storey wings of pale Brač stone with white
  // shutters, the colonnade between them and the broad stair down to the garden.
  function mestrovicPalace(mesh,o) {
    const e=edges(o), x0=e.x0+.2, x1=e.x1-.2, cx=(x0+x1)/2, back=e.y0+.3, front=e.y1-2.3;
    const wing=(x1-x0)*.3, h=3.55;
    for(const [a,b] of [[x0,x0+wing],[x1-wing,x1]]) {
      mass(mesh,a,back,b,front,.05,h,paleStone,marble);
      windows(mesh,{x0:a,x1:b,y0:back,y1:front},{levels:3,z:.55,fh:1.02,pitch:.92,w:.34,h:.6,frame:marble,pane:dark,shut:shutter[3]});
      box(mesh,(a+b)/2,(back+front)/2,h+.18,b-a-.2,front-back-.2,.22,stone);
    }
    const a=x0+wing, b=x1-wing, porch=front-.7;
    mass(mesh,a,back+.3,b,porch-.45,.05,2.7,stone,marble);
    for(let u=a+.5;u<b-.2;u+=.95) south(mesh,u,porch-.45,.75,.4,1.1,dark);
    box(mesh,cx,porch-.1,.05,b-a,.95,.6,marble);
    const n=Math.max(6,Math.round((b-a)/.85));
    for(let i=0;i<n;i++) column(mesh,a+(b-a)*(i+.5)/n,porch+.16,.64,1.95,.13);
    box(mesh,cx,porch-.1,2.56,b-a+.06,1.1,.36,marble);
    box(mesh,cx,porch-.1,2.92,b-a-.1,.9,.14,stone);
    for(let i=0;i<6;i++) box(mesh,cx,front-.12+i*.34,.05,b-a-.3+i*.22,.34,.6-i*.095,marble);
    for(const u of [a-.35,b+.35]) {
      box(mesh,u,e.y1-.9,.05,.7,.7,.45,stone);
      lathe(mesh,u,e.y1-.9,.5,[[0,.2],[.3,.34],[.46,.3]],7,paleStone);
    }
    for(const u of [x0+.5,x1-.5]) cypress(mesh,u,e.y1-.7,3.0);
  }
  // A bronze figure on a stone block, as they stand in Meštrović's garden.
  function bronzeStatue(mesh,o) {
    const x=o.x+.5, y=o.y+.5, v=o.variant;
    box(mesh,x,y,.05,.62,.62,.5,paleStone);
    box(mesh,x,y,.55,.5,.5,.09,marble);
    if(v%3===0) {          // Persephone, both arms raised
      lathe(mesh,x,y,.64,[[0,.15],[.45,.09],[.75,.17],[.98,.13],[1.06,.05]],7,bronze);
      lathe(mesh,x,y,1.68,[[0,.05],[.1,.11],[.22,.03]],7,bronze);
      for(const s of [-1,1]) { box(mesh,x+s*.14,y,1.55,.07,.07,.34,bronze); box(mesh,x+s*.22,y,1.85,.07,.07,.36,bronze); }
    } else if(v%3===1) {   // a crouching figure
      lathe(mesh,x,y,.64,[[0,.26],[.24,.2],[.5,.16],[.6,.07]],7,bronze);
      lathe(mesh,x+.1,y+.08,1.2,[[0,.05],[.12,.13],[.26,.04]],7,bronze);
      box(mesh,x-.16,y+.14,.66,.14,.2,.34,bronze);
    } else {               // a seated woman
      box(mesh,x,y,.64,.46,.36,.18,bronze);
      lathe(mesh,x,y-.04,.82,[[0,.18],[.36,.11],[.62,.15],[.76,.06]],7,bronze);
      lathe(mesh,x,y-.04,1.58,[[0,.04],[.11,.12],[.24,.03]],7,bronze);
    }
  }
  // Muzej hrvatskih arheoloških spomenika: the low modern museum of pale stone
  // with bronze-framed window bands round a court.
  function mhas(mesh,o) {
    const e=edges(o), x0=e.x0+.25, x1=e.x1-.25, y0=e.y0+.25, y1=e.y1-.5;
    const bronzeFrame=mat([108,78,62]);
    mass(mesh,x0,y0,x1,y0+2.6,.05,3.0,white,marble);
    windows(mesh,{x0,x1,y0,y1:y0+2.6},{levels:2,z:1.0,fh:.92,pitch:.66,w:.42,h:.62,pane:dark,frame:bronzeFrame,faces:"e"});
    for(let l=0;l<2;l++) for(let u=x0+.4;u<x1-.2;u+=.66) {
      south(mesh,u,y0+2.6,.9+l*.95,.5,.7,bronzeFrame);
      south(mesh,u,y0+2.6,.97+l*.95,.36,.56,glass,.07);
    }
    mass(mesh,x1-3.4,y0+2.7,x1,y1,.05,2.0,white,marble);
    for(let u=x1-3.0;u<x1-.3;u+=.7) south(mesh,u,y1,.35,.46,1.25,dark);
    for(let u=y0+3.2;u<y1-.3;u+=.9) east(mesh,x1,u,.45,.6,1.05,glass);
    mass(mesh,x0,y0+2.7,x0+2.4,y1-.8,.05,1.5,stone,marble);
    south(mesh,x0+1.2,y1-.8,.1,1.5,1.05,glass);
    box(mesh,x0+1.2,y1-.45,1.25,2.2,.75,.12,marble);
    box(mesh,(x0+2.4+x1-3.4)/2,(y0+2.7+y1)/2,.05,x1-x0-5.9,y1-y0-2.8,.07,mat([196,190,170],"pavers"));
    box(mesh,x0+4,y0+3.6,.1,.9,.55,.42,paleStone);
  }
  // Stećci, the carved medieval tombstones set out on the museum lawn.
  function stecci(mesh,o) {
    const e=edges(o);
    for(let i=0;i<o.w;i+=1) {
      const x=e.x0+i+.5, y=e.cy+(noise(o.x,i,41)-.5)*.7, v=(o.variant+i)%3;
      if(v===0) { box(mesh,x,y,.05,.7,.4,.3,stone); gable(mesh,x,y,.35,.72,.42,.24,stone,stone,"x"); }
      else if(v===1) box(mesh,x,y,.05,.72,.44,.17,paleStone);
      else { box(mesh,x,y,.05,.32,.2,.75,stone); box(mesh,x,y,.55,.56,.18,.18,stone); }
    }
  }
  // Vila Dalmacija, the white state villa above its own cove: a long front with
  // a columned terrace, red tile roofs and cypresses.
  function vilaDalmacija(mesh,o) {
    const e=edges(o), x0=e.x0+.3, x1=e.x1-.3, y0=e.y0+.3, y1=e.y1-1.3, cx=(x0+x1)/2;
    mass(mesh,x0,y0,x1,y1,.05,2.7,white,marble);
    windows(mesh,{x0,x1,y0,y1},{levels:2,z:.6,fh:1.12,pitch:.95,w:.38,h:.7,frame:marble,shut:shutter[0]});
    hip(mesh,cx,(y0+y1)/2,2.86,x1-x0+.3,y1-y0+.3,.95,tile[0]);
    mass(mesh,cx-1.4,y1-.3,cx+1.4,y1+.35,.05,3.0,cream,marble);
    for(const u of [-.8,0,.8]) { arch(mesh,cx+u,y1+.35,.1,.27,1.15,dark); south(mesh,cx+u,y1+.35,1.75,.4,.75,glass); }
    gable(mesh,cx,y1,3.14,3.0,.95,.62,tile[0],cream,"y");
    box(mesh,cx,e.y1-.62,.05,x1-x0-.6,1.05,.32,paleStone);
    for(let u=x0+.5;u<x1-.3;u+=.55) box(mesh,u,e.y1-.15,.36,.09,.09,.34,marble);
    box(mesh,cx,e.y1-.15,.7,x1-x0-.6,.16,.08,marble);
    for(const u of [x0+.15,x1-.15]) cypress(mesh,u,e.y1-.55,3.3);
    smallPalm(mesh,x0+1.2,e.y1-.65,2.3);
    smallPalm(mesh,x1-1.2,e.y1-.65,2.3);
  }
  // The institute (MedILS) beside Vila Dalmacija: four tiled wings round a yard.
  function medils(mesh,o) {
    const e=edges(o), x0=e.x0+.3, x1=e.x1-.3, y0=e.y0+.3, y1=e.y1-.45, t=1.8;
    const wall=mat([224,196,162],"stucco");
    const wing=(a,b,c,d2,faces)=>{
      mass(mesh,a,b,c,d2,.05,2.0,wall,paleStone);
      windows(mesh,{x0:a,x1:c,y0:b,y1:d2},{levels:2,z:.42,fh:.86,pitch:.82,w:.32,h:.5,faces});
      hip(mesh,(a+c)/2,(b+d2)/2,2.14,c-a+.22,d2-b+.22,.62,tile[1]);
    };
    wing(x0,y0,x1,y0+t,"s");
    wing(x0,y0+t,x0+t,y1-t,"e");
    crown(mesh,(x0+x1)/2,(y0+y1)/2,.5,.7,pineTone[1]);
    wing(x1-t,y0+t,x1,y1-t,"e");
    wing(x0,y1-t,x1,y1,"se");
  }

  // ------------------------------------------------------------- the point
  // Institut za oceanografiju i ribarstvo at Rt Marjan: the white palazzo with
  // an arcaded ground floor, loggias above, a red tile roof and palms in front.
  function institute(mesh,o) {
    const e=edges(o), x0=e.x0+.3, x1=e.x1-.3, y0=e.y0+.3, y1=e.y1-1.5, cx=(x0+x1)/2, h=3.6;
    mass(mesh,x0,y0,x1,y1,.05,h,white,marble);
    box(mesh,cx,(y0+y1)/2,1.32,x1-x0+.14,y1-y0+.14,.13,marble);
    const bays=Math.floor((x1-x0)/1.05);
    for(let i=0;i<bays;i++) {
      const u=x0+(x1-x0)*(i+.5)/bays;
      arch(mesh,u,y1,.1,.31,1.14,dark);
      if(i>=2 && i<bays-2) { arch(mesh,u,y1,1.52,.3,.9,dark); }
      else south(mesh,u,y1,1.58,.36,.68,glass);
      arch(mesh,u,y1,2.66,.2,.66,navy);
    }
    const side=Math.floor((y1-y0)/1.05);
    for(let i=0;i<side;i++) {
      const u=y0+(y1-y0)*(i+.5)/side;
      arch(mesh,x1,u,.1,.31,1.14,dark,"e");
      arch(mesh,x1,u,1.52,.28,.9,dark,"e");
      arch(mesh,x1,u,2.66,.2,.66,navy,"e");
    }
    hip(mesh,cx,(y0+y1)/2,h+.14,x1-x0+.34,y1-y0+.34,.85,tile[0]);
    box(mesh,cx,y1-1.4,h+.6,1.3,1.1,.55,white);
    hip(mesh,cx,y1-1.4,h+1.15,1.5,1.3,.32,tile[0]);
    box(mesh,cx,e.y1-.8,.05,x1-x0,1.3,.07,lawn);
    box(mesh,cx,e.y1-.8,.11,.6,1.3,.02,paleStone);
    for(let u=x0+.6;u<x1;u+=1.75) smallPalm(mesh,u,e.y1-.75,2.7+noise(o.x,Math.floor(u),51)*.6);
    box(mesh,x0+.35,y0+.4,h+.6,.06,.06,1.5,steel);
    lathe(mesh,x0+.35,y0+.4,h+2.0,[[0,.06],[.12,.24],[.18,.22]],8,white);
  }

  // ------------------------------------------------------------- bathing
  // Bazen Jadran: the fifty-metre pool on the point of Zvončac, with its lanes,
  // the deep diving end, the stands and the changing block.
  function jadranPool(mesh,o) {
    const e=edges(o), x0=e.x0+.2, x1=e.x1-.2, y0=e.y0+.2, y1=e.y1-.2;
    box(mesh,(x0+x1)/2,(y0+y1)/2,.05,x1-x0,y1-y0,.12,paleStone);
    // Changing rooms along the north, the stand along the east.
    mass(mesh,x0+.2,y0+.15,x1-1.6,y0+1.25,.15,1.1,white,teal);
    for(let u=x0+.7;u<x1-1.9;u+=.75) south(mesh,u,y0+1.25,.25,.3,.7,navy);
    const px0=x0+.55, px1=x1-1.85, py0=y0+1.75, py1=y1-.45;
    box(mesh,(px0+px1)/2,(py0+py1)/2,.16,px1-px0+.3,py1-py0+.3,.06,marble);
    box(mesh,(px0+px1)/2,(py0+py1)/2,.21,px1-px0,py1-py0,.03,water,1.2);
    const lanes=Math.round((py1-py0)/.55);
    for(let i=1;i<lanes;i++) {
      const y=py0+(py1-py0)*i/lanes;
      box(mesh,(px0+px1)/2,y,.235,px1-px0-.3,.06,.015,lane);
      for(let u=px0+.6;u<px1-.3;u+=1.2) box(mesh,u,y,.245,.28,.08,.02,i%2?red:gold);
    }
    for(let i=0;i<lanes;i++) box(mesh,px0-.2,py0+(py1-py0)*(i+.5)/lanes,.16,.24,.24,.2,white);
    for(let row=0;row<4;row++) box(mesh,x1-1.3+row*.34,(y0+y1)/2,.15,.34,y1-y0-.5,.22+row*.24,row%2?white:paleStone);
    box(mesh,x1-.18,(y0+y1)/2,1.1,.06,y1-y0-.5,.3,teal);
    for(const z of [.9,1.7]) {
      box(mesh,px1-.2,py0+.5,z,.95,.5,.07,white);
      box(mesh,px1-.02,py0+.5,.15,.1,.1,z,steel);
    }
    for(const y of [y0+.3,y1-.25]) {
      box(mesh,x0+.25,y,.15,.06,.06,1.9,iron);
      box(mesh,x0+.25,y,1.95,.26,.14,.14,white);
    }
  }
  // Jadran Beach Bar: a deck over the water, a reed-roofed bar, parasols,
  // tables and a palm.
  function beachBar(mesh,o) {
    const e=edges(o), v=o.variant;
    const reed=mat([196,164,100],"pantile");
    box(mesh,e.cx,e.cy,.05,o.w-.2,o.d-.2,.1,teak);
    for(let u=e.x0+.55;u<e.x1-.3;u+=.55) box(mesh,u,e.cy,.15,.03,o.d-.24,.012,wood);
    const bx=e.x0+1.4, by=e.y0+.95;
    box(mesh,bx,by,.15,2.0,1.1,.85,v%2?teal:navy);
    box(mesh,bx,by+.6,.95,2.2,.3,.1,teak);
    for(const u of [-.8,-.2,.4]) box(mesh,bx+u,by+.62,1.05,.1,.1,.24,[gold,red,glint][(v+Math.round(u*5)+9)%3]);
    for(const u of [-1,1]) box(mesh,bx+u*1.02,by+.55,.15,.08,.08,1.65,wood);
    hip(mesh,bx,by,1.8,2.6,1.75,.55,reed);
    for(const u of [-.6,0,.6]) lathe(mesh,bx+u,by+1.05,.15,[[0,.06],[.45,.04],[.5,.16]],6,wood);
    const tables=[[e.x1-1.0,e.y0+1.1],[e.x0+1.0,e.y1-.85],[e.x1-1.3,e.y1-.95]];
    for(const [i,[x,y]] of tables.entries()) {
      lathe(mesh,x,y,.15,[[0,.07],[.42,.07],[.46,.3]],8,white);
      box(mesh,x,y,.15,.05,.05,1.25,iron);
      lathe(mesh,x,y,1.38,[[0,.82],[.16,.54],[.34,.05]],8,cloth[(v+i)%4]);
      for(const s of [-.45,.45]) box(mesh,x+s,y,.15,.24,.26,.28,cloth[(v+i+2)%4]);
    }
    smallPalm(mesh,e.x1-.45,e.y0+.4,2.2);
    for(let u=e.x0+.4;u<e.x1-.2;u+=.7) box(mesh,u,e.y1-.14,.15,.07,.07,.55,white);
    box(mesh,e.cx,e.y1-.14,.68,o.w-.5,.05,.05,white);
  }
  // Jadran's own look, from photographs of the deck: white metal palms on blue
  // posts, rows of turquoise loungers with their parasols, and white café sets.
  const aqua=mat([34,170,204]), aquaDeep=mat([22,132,176]), postBlue=mat([36,82,178]), bright=mat([250,250,246]), buoyOrange=mat([236,120,38]);
  function jadranPalm(mesh,o) {
    const {cx,cy}=edges(o), top=3.05;
    box(mesh,cx,cy,.05,.34,.34,.08,steel);
    lathe(mesh,cx,cy,.1,[[0,.11],[top-.1,.09]],8,postBlue);
    lathe(mesh,cx,cy,top-.05,[[0,.1],[.1,.17],[.24,.05]],8,bright);
    // Seven curved blades: up and out from the head, then drooping at the tip.
    for(let i=0;i<7;i++) {
      const a=i*Math.PI*2/7+.35, ca=Math.cos(a), sa=Math.sin(a), long=i%2?1.12:1.3;
      const p=(r,u,z)=>[cx+ca*r*long-sa*u,cy+sa*r*long+ca*u,top+z];
      const spine=[[.04,.06,.1],[.34,.19,.56],[.74,.2,.62],[1.05,.01,.26]];
      for(let k=0;k<spine.length-1;k++) {
        const [r0,w0,z0]=spine[k], [r1,w1,z1]=spine[k+1];
        twoSided(mesh,[p(r0,-w0,z0),p(r1,-w1,z1),p(r1,w1,z1),p(r0,w0,z0)],bright);
      }
    }
    lathe(mesh,cx,cy,top+.2,[[0,.09],[.55,.06],[.82,.01]],6,bright);
  }
  // Two loungers facing the sea with a parasol between them, open or furled.
  function jadranLoungers(mesh,o) {
    const e=edges(o), v=o.variant;
    for(const x of [e.x0+.45,e.x1-.45]) {
      for(const y of [e.y0+.45,e.y1-.35]) for(const s of [-.27,.27]) box(mesh,x+s,y,.05,.07,.07,.3,bright);
      box(mesh,x,e.cy+.05,.32,.66,1.5,.09,bright);
      box(mesh,x,e.cy+.26,.41,.42,.98,.09,aqua);
      const low=e.cy-.24, high=e.cy-.7;
      twoSided(mesh,[[x-.21,low,.49],[x+.21,low,.49],[x+.21,high,.82],[x-.21,high,.82]],aqua);
      for(const s of [-.27,.27]) twoSided(mesh,[[x+s-.06,low,.43],[x+s+.06,low,.43],[x+s+.06,high-.06,.84],[x+s-.06,high-.06,.84]],bright);
    }
    box(mesh,e.cx,e.cy+.3,.05,.3,.3,.34,bright);
    box(mesh,e.cx,e.cy-.45,.05,.07,.07,2.1,steel);
    if(v%3===1) lathe(mesh,e.cx,e.cy-.45,1.78,[[0,.82],[.18,.52],[.4,.05]],8,aqua,v);
    else {
      lathe(mesh,e.cx,e.cy-.45,1.05,[[0,.07],[.14,.21],[1.05,.06],[1.18,.01]],8,aqua);
      box(mesh,e.cx,e.cy-.45,1.6,.17,.17,.07,bright);
    }
  }
  function jadranCafe(mesh,o) {
    const e=edges(o);
    lathe(mesh,e.cx,e.cy,.05,[[0,.2],[.08,.06],[.72,.06],[.76,.46],[.82,.46]],8,bright);
    for(const [dx,dy] of [[-.68,0],[.68,0],[0,-.68],[0,.68]]) {
      const x=e.cx+dx, y=e.cy+dy;
      box(mesh,x,y,.05,.08,.08,.36,steel);
      box(mesh,x,y,.4,.38,.38,.08,aqua);
      box(mesh,x+dx*.24,y+dy*.24,.48,dx?.08:.38,dy?.08:.38,.5,bright);
    }
  }
  // The white bar at the back of the deck, under a turquoise awning.
  function jadranBar(mesh,o) {
    const e=edges(o), x0=e.x0+.15, x1=e.x1-.15;
    mass(mesh,x0,e.y0+.1,x1,e.y0+.8,.05,1.9,bright,aqua);
    for(let u=x0+.4;u<x1-.3;u+=.62) south(mesh,u,e.y0+.8,1.0,.34,.55,navy);
    box(mesh,e.cx,e.y1-.55,.05,x1-x0-.3,.5,.95,bright);
    south(mesh,e.cx,e.y1-.3,.3,x1-x0-.5,.4,postBlue,.05);
    for(let u=x0+.75;u<x1-.6;u+=.38) south(mesh,u,e.y1-.25,.4,.2,.2,bright,.04);
    box(mesh,e.cx,e.y1-.55,1.0,x1-x0-.2,.66,.09,teak);
    for(let u=x0+.45,i=0;u<x1-.3;u+=.45,i++) box(mesh,u,e.y1-.55,1.09,.09,.09,.26,[gold,red,glint,aqua][i%4]);
    for(const u of [x0+.08,x1-.08]) box(mesh,u,e.y1-.1,.05,.08,.08,2.2,bright);
    box(mesh,e.cx,e.cy+.1,2.22,x1-x0+.3,o.d-.25,.14,aqua);
    for(let u=x0;u<x1;u+=.5) south(mesh,u+.25,e.y1-.02,2.02,.3,.22,bright,.05);
    const letters={J:["111","001","001","101","111"],A:["111","101","111","101","101"],D:["110","101","101","101","110"],
      R:["111","101","110","101","101"],N:["101","111","111","111","101"]};
    const px=.19, word="JADRAN", left=e.cx-(word.length*4-1)*px/2;
    box(mesh,e.cx,e.y1-.2,2.36,(word.length*4+1)*px,.08,7*px,bright);
    [...word].forEach((c,i)=>letters[c].forEach((row,j)=>[...row].forEach((bit,k)=>{
      if(bit==="1") south(mesh,left+(i*4+k+.5)*px,e.y1-.16,2.36+px+(4-j)*px,px,px,navy,.03);
    })));
  }
  function jadranLadder(mesh,o) {
    const {cx,y1}=edges(o);
    for(const x of [cx-.28,cx+.28]) {
      box(mesh,x,y1-.45,.05,.07,.07,.95,steel);
      box(mesh,x,y1-.14,.95,.07,.7,.07,steel);
      box(mesh,x,y1+.16,-.35,.07,.07,1.35,steel);
    }
    for(const z of [-.1,.2,.5]) box(mesh,cx,y1+.16,z,.56,.07,.05,steel);
  }
  // The floating line that closes off the swimming water.
  function swimLine(mesh,o) {
    if(o.course) {
      for(const [i,[x,y]] of o.course.entries()) {
        lathe(mesh,x,y,-.095,[[0,.06],[.06,.15],[.16,.18],[.25,.12],[.29,.035]],7,i%3===0?bright:buoyOrange);
        if(i===0) continue;
        const [px,py]=o.course[i-1];
        box(mesh,(x+px)/2,(y+py)/2,.005,Math.hypot(x-px,y-py),.035,.035,bright,1,Math.atan2(y-py,x-px));
      }
      return;
    }
    const e=edges(o);
    box(mesh,e.cx,e.cy,0,o.w,.04,.04,bright);
    for(let u=e.x0+.5;u<e.x1;u+=1) lathe(mesh,u,e.cy,-.05,[[0,.08],[.1,.18],[.26,.05]],7,u%3<1?buoyOrange:bright);
  }
  // Bene: concrete bathing shelves stepping to the water, with ladders.
  function beachTerrace(mesh,o) {
    const e=edges(o), v=o.variant;
    for(let i=0;i<3;i++) box(mesh,e.cx,e.y0+o.d*(i+.5)/3,.05,o.w-.12,o.d/3-.05,.34-i*.11,i%2?paleStone:stone);
    for(let u=e.x0+1;u<e.x1-.4;u+=2.3) for(const s of [-.16,.16]) box(mesh,u+s,e.y0+.14,-.1,.05,.05,.8,steel);
    for(let i=0;i<Math.floor(o.w/1.6);i++) {
      const u=e.x0+.9+i*1.6;
      box(mesh,u,e.cy+.2,.3,.5,.85,.04,cloth[(v+i)%4]);
    }
  }
  function cabins(mesh,o) {
    const e=edges(o);
    for(let i=0;i<o.w;i++) {
      const u=e.x0+i+.5;
      box(mesh,u,e.cy,.05,.88,1.0,1.25,(i+o.variant)%2?white:teal);
      south(mesh,u,e.cy+.5,.08,.46,.95,navy);
      gable(mesh,u,e.cy,1.3,.94,1.1,.3,tile[i%4],white,"y");
    }
  }
  // Teraca Vidilica: the café terrace at the first viewpoint.
  function teraca(mesh,o) {
    const e=edges(o);
    mass(mesh,e.x0+.25,e.y0+.25,e.x1-.3,e.y0+1.5,.05,1.5,stone,paleStone);
    for(let u=e.x0+.8;u<e.x1-.6;u+=.9) south(mesh,u,e.y0+1.5,.15,.56,1.05,glass);
    hip(mesh,e.cx,e.y0+.87,1.62,o.w-.3,1.5,.4,tile[2]);
    box(mesh,e.cx,(e.y0+1.55+e.y1)/2,.05,o.w-.3,e.y1-e.y0-1.7,.09,paleStone);
    for(let i=0;i<3;i++) {
      const x=e.x0+.9+i*(o.w-1.8)/2, y=e.y1-.9;
      box(mesh,x,y,.1,.05,.05,1.3,iron);
      lathe(mesh,x,y,1.36,[[0,.66],[.14,.42],[.26,.05]],8,cloth[(i+o.variant)%4]);
      lathe(mesh,x,y,.14,[[0,.06],[.36,.06],[.4,.28]],7,white);
    }
    box(mesh,e.cx,e.y1-.12,.55,o.w-.3,.07,.07,iron);
    for(let u=e.x0+.2;u<e.x1;u+=.7) box(mesh,u,e.y1-.12,.1,.06,.06,.5,iron);
  }
  // The weather station on the ridge: a low white block, a screen and masts.
  function weatherStation(mesh,o) {
    const e=edges(o), x1=e.x0+o.w*.62;
    mass(mesh,e.x0+.3,e.y0+.3,x1,e.y1-.6,.05,1.7,white,marble);
    windows(mesh,{x0:e.x0+.3,x1,y0:e.y0+.3,y1:e.y1-.6},{levels:1,z:.6,pitch:.9,w:.4,h:.6,door:true});
    hip(mesh,(e.x0+.3+x1)/2,(e.y0+e.y1-.3)/2,1.82,x1-e.x0,e.y1-e.y0-.6,.55,tile[3]);
    box(mesh,e.x1-.9,e.cy,.05,.06,.06,3.4,steel);
    for(const z of [2.4,3.0]) box(mesh,e.x1-.9,e.cy,z,.9,.05,.05,steel);
    for(const s of [-.45,.45]) lathe(mesh,e.x1-.9+s,e.cy,3.05,[[0,.05],[.14,.13]],6,white);
    box(mesh,e.x1-1.0,e.y1-.7,.65,.55,.5,.45,white);
    for(const s of [-.2,.2]) box(mesh,e.x1-1.0+s,e.y1-.7,.05,.05,.05,.62,white);
  }
  // The old Marjan zoo: empty iron cages among the trees.
  function zooCages(mesh,o) {
    const e=edges(o);
    box(mesh,e.cx,e.cy,.05,o.w-.2,o.d-.2,.07,mat([176,164,138],"earth"));
    for(let c=0;c<2;c++) {
      const x0=e.x0+.3+c*(o.w-.4)/2, x1=x0+(o.w-.9)/2, y0=e.y0+.3, y1=e.y1-.35;
      for(let u=x0;u<=x1;u+=.36) box(mesh,u,y1,.1,.05,.05,1.3,iron);
      for(let u=y0;u<=y1;u+=.36) box(mesh,x1,u,.1,.05,.05,1.3,iron);
      box(mesh,(x0+x1)/2,y1,1.38,x1-x0+.1,.09,.09,iron);
      box(mesh,x1,(y0+y1)/2,1.38,.09,y1-y0+.1,.09,iron);
      box(mesh,(x0+x1)/2,y0+.35,.1,x1-x0,.6,.95,greyStone);
      hip(mesh,(x0+x1)/2,y0+.35,1.05,x1-x0+.2,.85,.32,tile[3]);
    }
  }
  // The stone cross on the summit.
  function marjanCross(mesh,o) {
    const x=o.x+o.w/2, y=o.y+o.d/2;
    for(let i=0;i<3;i++) box(mesh,x,y,.05+i*.2,1.6-i*.4,1.6-i*.4,.22,i%2?marble:paleStone);
    box(mesh,x,y,.62,.34,.34,3.3,marble);
    box(mesh,x,y,2.85,1.6,.32,.34,marble);
  }
  // Arheološki muzej, Zrinsko-Frankopanska 25: the long two-storey museum with
  // a tall central entrance, and the lapidarium arcade along its garden.
  function archMuseum(mesh,o) {
    const e=edges(o), x0=e.x0+.2, x1=e.x1-.2, y0=e.y0+.2, y1=e.y0+3.4, cx=(x0+x1)/2;
    const render=mat([230,208,168],"stucco");
    mass(mesh,x0,y0,x1,y1,.05,3.0,render,paleStone);
    box(mesh,cx,(y0+y1)/2,1.5,x1-x0+.12,y1-y0+.12,.1,marble);
    windows(mesh,{x0,x1,y0,y1},{levels:2,z:.5,fh:1.42,pitch:.92,w:.36,h:.74,frame:marble,pane:navy});
    hip(mesh,cx,(y0+y1)/2,3.14,x1-x0+.24,y1-y0+.24,.62,tile[1]);
    mass(mesh,cx-1.5,y1-.6,cx+1.5,y1+.3,.05,3.45,paleStone,marble);
    arch(mesh,cx,y1+.3,.08,.48,1.7,wood);
    for(const u of [-1.05,1.05]) column(mesh,cx+u,y1+.42,.05,2.05,.13);
    box(mesh,cx,y1+.38,2.1,2.6,.36,.2,marble);
    for(const u of [-.75,0,.75]) arch(mesh,cx+u,y1+.3,2.36,.2,.82,navy);
    gable(mesh,cx,y1-.15,3.56,3.15,1.0,.66,tile[1],paleStone,"y");
  }
  // The garden arcade of the lapidarium: columns under a tiled lean-to.
  function lapidarium(mesh,o) {
    const e=edges(o), v=o.variant;
    box(mesh,e.cx,e.y0+.14,.05,o.w-.1,.22,1.5,stone);
    for(let u=e.x0+.45;u<e.x1-.2;u+=1.15) column(mesh,u,e.y1-.25,.05,1.45,.1,paleStone);
    hip(mesh,e.cx,e.cy,1.5,o.w+.05,o.d+.05,.38,tile[2]);
    for(let i=0;i<o.w-1;i+=2) box(mesh,e.x0+1+i,e.cy,.05,.9,.55,.42+(noise(v,i,61)*.2),paleStone);
  }

  // ------------------------------------------------------------- boats
  // A hull lofted round a pointed outline, in a frame turned by `angle`
  // (0 means the bow points along +x).
  function hull(mesh,x,y,angle,length,beam,deck,bands) {
    const c=Math.cos(angle), s=Math.sin(angle);
    const pos=(u,v,z)=>[x+u*c-v*s,y+u*s+v*c,z];
    const outline=[[.5,0],[.34,.34],[.05,.5],[-.42,.46],[-.5,.34],[-.5,-.34],[-.42,-.46],[.05,-.5],[.34,-.34]];
    for(let i=0;i<outline.length;i++) {
      const [u,v]=outline[i], [p,q]=outline[(i+1)%outline.length];
      let [z0,k0]=[bands[0][0],bands[0][1]];
      for(const [z1,k1,m] of bands.slice(1)) {
        twoSided(mesh,[pos(u*length*k0,v*beam*k0,z0),pos(p*length*k0,q*beam*k0,z0),
          pos(p*length*k1,q*beam*k1,z1),pos(u*length*k1,v*beam*k1,z1)],m);
        z0=z1; k0=k1;
      }
      surface(mesh,[pos(0,0,z0),pos(u*length*k0,v*beam*k0,z0),pos(p*length*k0,q*beam*k0,z0),pos(0,0,z0)],deck);
    }
    const block=(u,v,z,w,d,h,m)=>box(mesh,x+u*c-v*s,y+u*s+v*c,z,w,d,h,m,1,angle);
    return {pos,block};
  }
  // A boat on a pontoon: a sailing yacht, a motor cruiser or a catamaran,
  // lying across its two tiles.
  function mooredBoat(mesh,o) {
    const e=edges(o), v=o.variant, along=o.w>=o.d;
    const length=(along?o.w:o.d)*.94, angle=o.heading ?? (along?0:Math.PI/2)+(v%2?Math.PI:0);
    const paint=hullColors[(v>>2)%hullColors.length], kind=v%7;
    if(kind===3) {
      const c=Math.cos(angle), s=Math.sin(angle);
      for(const side of [-.26,.26]) hull(mesh,e.cx-side*s,e.cy+side*c,angle,length,.3,white,[[-.05,.8],[.32,1,white]]);
      box(mesh,e.cx,e.cy,.28,length*.55,.72,.12,white,1,angle);
      box(mesh,e.cx,e.cy,.4,length*.36,.54,.26,glass,1,angle);
      box(mesh,e.cx,e.cy,.66,length*.4,.6,.06,white,1,angle);
      box(mesh,e.cx,e.cy,.7,.05,.05,1.7,steel);
      return;
    }
    const sail=kind<3;
    const h=hull(mesh,e.cx,e.cy,angle,length,.72,sail?teak:white,[[-.05,.72],[.14,.9,navy],[.36,1,paint]]);
    if(sail) {
      h.block(-length*.06,0,.36,length*.36,.4,.18,white);
      h.block(length*.04,0,.44,length*.14,.42,.07,dark);
      h.block(length*.06,0,.36,.05,.05,2.2+(v%5)*.22,steel);
      h.block(-length*.16,0,.86,length*.42,.09,.09,v%3?cloth[(v>>1)%4]:white);
    } else {
      h.block(-length*.05,0,.36,length*.46,.5,.26,white);
      h.block(-length*.02,0,.44,length*.4,.53,.1,glass);
      h.block(-length*.14,0,.62,length*.24,.42,.14,white);
      h.block(-length*.45,0,.36,length*.08,.5,.06,teak);
    }
  }
  // The big yachts stern to the western waterfront and in the marinas.
  // `variant` is style + 10 × heading in sixteenths of a turn.
  function yacht(mesh,o) {
    const e=edges(o), style=o.variant%10, angle=Math.floor(o.variant/10)*Math.PI/8;
    if(style===3 || style===4) {          // a tall two-master and a sloop
      const two=style===3, length=two?8.4:6.2;
      const h=hull(mesh,e.cx,e.cy,angle,length,two?1.8:1.5,teak,[[-.1,.7],[.2,.92,two?navy:white],[.72,1,two?navy:white],[.82,1.01,white]]);
      h.block(-length*.1,0,.82,length*.34,.8,.34,two?wood:white);
      h.block(-length*.1,0,.92,length*.3,.84,.12,glass);
      for(const [u,top] of two?[[.14,6.2],[-.24,5.2]]:[[.06,5.6]]) {
        h.block(length*u,0,.8,.11,.11,top,two?wood:steel);
        h.block(length*u-length*.13,0,1.7,length*.28,.14,.14,cream);
        h.block(length*u,0,top*.72,.05,.9,.05,steel);
        twoSided(mesh,[h.pos(length*u,0,top+.6),h.pos(length*u,0,2.0),h.pos(length*u-length*.015,0,2.0),h.pos(length*u,0,top+.6)],white);
      }
      h.block(length*.54,0,.82,length*.14,.08,.08,wood);
      return;
    }
    const big=style===0, length=big?10.5:style===1?7.6:6.4, beam=big?2.5:style===1?2.0:1.7;
    const paint=[white,navy,white,white,white,mat([38,44,54])][style%6];
    const h=hull(mesh,e.cx,e.cy,angle,length,beam,big?teak:white,
      [[-.12,.72],[.24,.93,navy],[big?1.0:.7,1,paint],[big?1.12:.8,1.01,white]]);
    let z=big?1.12:.8, len=length*.58, wide=beam*.74, at=-length*.08;
    const decks=big?3:style===1?2:1;
    for(let i=0;i<decks;i++) {
      h.block(at,0,z,len,wide,.46,white);
      h.block(at+len*.03,0,z+.13,len*.96,wide+.04,.19,dark);
      h.block(at-len*.06,0,z+.46,len*1.06,wide+.14,.08,white);
      z+=.54; len*=.68; wide*=.82; at-=length*.035;
    }
    h.block(at-len*.1,0,z,.14,wide*.7,.46,white);
    h.block(at-len*.1,0,z+.46,.07,.07,.8,steel);
    lathe(mesh,...h.pos(at+len*.2,0,z),[[0,.2],[.14,.2],[.24,.06]],7,white);
    h.block(-length*.47,0,.3,length*.08,beam*.66,.08,teak);
    if(big) {
      h.block(length*.33,0,1.12,1.1,1.1,.04,mat([92,110,120]));
      h.block(length*.33,0,1.17,.5,.14,.02,white);
      h.block(-length*.38,0,1.14,.9,1.2,.08,water);
    }
  }
  // A hull out of the water on its cradle in the boat yard.
  function cradleBoat(mesh,o) {
    const e=edges(o), v=o.variant, angle=o.w>=o.d?0:Math.PI/2, length=Math.max(o.w,o.d)*.92;
    for(const s of [-.28,.28]) box(mesh,e.cx+Math.cos(angle)*length*s,e.cy+Math.sin(angle)*length*s,.05,.16,.8,.46,iron,1,angle);
    const h=hull(mesh,e.cx,e.cy,angle,length,.8,white,[[.35,.35],[.62,.82,v%2?red:navy],[1.0,1,white]]);
    h.block(-length*.08,0,1.0,length*.4,.5,.28,white);
    h.block(-length*.06,0,1.08,length*.34,.52,.1,glass);
    h.block(0,0,.05,length*.22,.08,.34,dark);
  }
  // The boat hoist: a blue frame on four wheels with slings.
  function travelLift(mesh,o) {
    const e=edges(o), blue=mat([44,104,172]);
    for(const x of [e.x0+.4,e.x1-.4]) {
      for(const y of [e.y0+.4,e.y1-.4]) {
        box(mesh,x,y,.3,.22,.22,2.7,blue);
        lathe(mesh,x,y,.05,[[0,.24],[.3,.24]],8,dark);
      }
      box(mesh,x,e.cy,2.85,.24,o.d-.6,.28,blue);
    }
    box(mesh,e.cx,e.y0+.4,2.85,o.w-.6,.24,.28,blue);
    for(const y of [e.cy-.45,e.cy+.45]) for(const x of [e.x0+.65,e.x1-.65]) box(mesh,x,y,1.1,.05,.05,1.8,cream);
    box(mesh,e.cx,e.cy,1.0,o.w-1.3,1.1,.07,cream);
  }
  // A marina reception block with its flags.
  function harbourOffice(mesh,o) {
    const e=edges(o), v=o.variant, x0=e.x0+.25, x1=e.x1-.3, y0=e.y0+.25, y1=e.y1-.55;
    mass(mesh,x0,y0,x1,y1,.05,2.1,white,v%2?teal:navy);
    for(let l=0;l<2;l++) {
      south(mesh,(x0+x1)/2,y1,.3+l*1.0,x1-x0-.6,.6,glass);
      east(mesh,x1,(y0+y1)/2,.3+l*1.0,y1-y0-.6,.6,glass);
    }
    for(let u=x0+.5;u<x1-.2;u+=.8) south(mesh,u,y1,.28,.07,1.66,white,.07);
    box(mesh,(x0+x1)/2,y1+.22,1.08,x1-x0+.1,.45,.09,white);
    for(const [i,m] of [red,navy,gold].entries()) {
      const u=e.x0+.5+i*.55;
      box(mesh,u,e.y1-.2,.05,.05,.05,2.4,steel);
      box(mesh,u+.2,e.y1-.2,2.08,.36,.03,.32,m);
    }
  }
  // The crescent clubhouse of the west marina under its curved red roof.
  function marinaClub(mesh,o) {
    const e=edges(o), n=7, wall=white;
    for(let i=0;i<n;i++) {
      const t=i/(n-1)-.5, x=e.x0+o.w*(i+.5)/n, bow=(t*t*4-1)*1.1;
      const y1=e.y1-.5+bow, y0=y1-2.3, w=o.w/n;
      box(mesh,x,(y0+y1)/2,.05,w+.02,y1-y0,1.6,wall);
      south(mesh,x,y1,.2,w-.3,1.1,glass);
      box(mesh,x,(y0+y1)/2+.1,1.65,w+.1,y1-y0+.45,.18,mat([168,66,54],"pantile"));
      box(mesh,x,y1+.32,.05,.07,.07,1.6,steel);
    }
  }
  // Mooring buoys and the floating platform off the north shore of the point.
  function buoys(mesh,o) {
    const e=edges(o);
    for(let i=.5;i<o.d;i+=2) {
      box(mesh,e.cx,e.y0+i,-.05,.55,.55,.2,white);
      box(mesh,e.cx,e.y0+i,.15,.07,.07,.45,red);
    }
  }
  // The institute's research boat: white over a blue hull, with a gantry.
  function researchShip(mesh,o) {
    const e=edges(o), angle=o.w>=o.d?0:Math.PI/2, length=Math.max(o.w,o.d)*.98;
    const h=hull(mesh,e.cx,e.cy,angle+Math.PI,length,1.5,steel,[[-.1,.75],[.2,.95,red],[.75,1,navy],[.84,1,white]]);
    h.block(length*.1,0,.84,length*.32,1.05,.8,white);
    h.block(length*.11,0,1.16,length*.3,1.09,.22,dark);
    h.block(length*.14,0,1.64,length*.2,.8,.45,white);
    h.block(length*.16,0,1.74,length*.18,.84,.16,dark);
    h.block(length*.08,0,1.64,.09,.09,1.7,steel);
    for(const v of [-.5,.5]) h.block(-length*.34,v,.84,.1,.1,1.2,gold);
    h.block(-length*.34,0,2.0,.1,1.1,.1,gold);
    h.block(-length*.2,0,.84,length*.14,.7,.24,red);
  }

  const types={forest,shoreRocks,karstWall,stoneHouse,villa,villaPool,obalaRow,officeSlab,cityHall,
    varosChurch,franeChurch,smallChurch,cliffChapel,crikvine,mestrovicPalace,bronzeStatue,mhas,stecci,vilaDalmacija,medils,
    institute,jadranPool,jadranPalm,jadranLoungers,jadranCafe,jadranBar,jadranLadder,swimLine,beachBar,beachTerrace,cabins,teraca,weatherStation,zooCages,marjanCross,
    archMuseum,lapidarium,mooredBoat,yacht,cradleBoat,travelLift,harbourOffice,marinaClub,buoys,researchShip};
  function draw(mesh,o) {
    if(!Object.hasOwn(types,o.type)) return false;
    types[o.type](mesh,o);
    return true;
  }
  return {draw,types:Object.keys(types)};
})();
