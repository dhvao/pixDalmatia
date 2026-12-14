"use strict";

// Brodarica beside the Joker mall, and the two Westgate towers on Domovinskog
// rata. Built from aerial views. The apartment blocks join into one: a sage
// green block with white windows, dark balcony stacks, a glass bay and round
// ground-floor windows; a block banded tan, blue, raspberry and sage; a
// blue-grey end block; and a rose and a slate wing closing a court behind.
// Then two dark glass towers ribbed with pale vertical fins: the lower a
// rounded wedge, the taller (home of AC Hotel Split) a rounded triangle
// under an open steel crown.
//
// draw(mesh,o) returns true when it drew one of the types below. Each uses the
// usual place() rectangle (x,y = north-west tile, w×d tiles, "h" footprint).
// For the apartment blocks `variant` says which sides join a neighbour, so
// their walls meet: 1 west, 2 east, 4 north, 8 south.
// The camera sees only south (+y), east (+x) and top faces.
const Brodarica=(()=>{
  const {box,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glass=mat([56,70,84]), shop=mat([70,98,112]), frame=mat([226,224,214],"stucco");
  const roof=mat([206,202,192],"stucco"), roofGrey=mat([164,164,162],"stucco"), plant=mat([170,174,176],"stucco"), metal=mat([92,98,102]);
  const plinth=mat([150,148,142],"stucco"), pane=mat([236,238,232]);
  const sage=mat([124,152,120],"stucco"), sageDark=mat([56,84,74],"stucco"), sageRail=mat([150,176,152],"stucco");
  const bay=mat([98,124,150]), capRed=mat([170,84,70],"stucco"), capGreen=mat([76,116,92],"stucco");
  const tan=mat([190,162,116],"stucco"), sky=mat([132,168,200],"stucco"), raspberry=mat([174,82,104],"stucco");
  const teal=mat([106,146,126],"stucco");
  const rose=mat([178,108,118],"stucco"), roseDark=mat([128,70,84],"stucco");
  const slate=mat([100,122,150],"stucco"), slateDark=mat([70,88,114],"stucco");
  const ash=mat([128,136,152],"stucco"), ashDark=mat([92,100,118],"stucco");
  const tint=mat([38,48,68]), fin=mat([204,212,222]), rim=mat([232,234,236],"stucco");
  const steel=mat([150,160,170]), cooler=mat([134,182,214]);

  const blocks=(mesh,cx,cy)=>(dx,dy,z,w,d,h,m,light=1)=>box(mesh,cx+dx,cy+dy,z,w,d,h,m,light);

  const floorHeight=.84, ground=1.15;
  // The shared body of the apartment blocks: plinth, shops, walls, flat roof
  // with its plant rooms. Walls reach the footprint edge on joined sides.
  // `face` then dresses each storey.
  function block(mesh,o,{floors,wall,face,top:cover=roof,shops=true}) {
    const {x,y,w,d,variant:v=0}=o, join=bit=>v&bit?0:.2;
    const x0=x+join(1), x1=x+w-join(2), y0=y+join(4), y1=y+d-join(8);
    const bw=x1-x0, bd=y1-y0, B=blocks(mesh,(x0+x1)/2,(y0+y1)/2);
    const r=k=>noise(x*7+y,k,419), top=ground+floors*floorHeight;
    const south=bd/2, east=bw/2, front=!(v&8), side=!(v&2);
    B(0,0,.05,bw,bd,ground,plinth);
    if(shops) {
      if(front) B(0,south+.02,.15,bw-.5,.05,.78,shop);
      if(side) B(east+.02,0,.15,.05,bd-.6,.78,shop);
    }
    B(0,0,ground,bw,bd,floors*floorHeight,wall);
    for(let f=0;f<floors;f++) face({B,f,z:ground+f*floorHeight,bw,bd,south,east,front,side});
    B(0,0,top,bw,bd,.16,frame,1.1);
    B(0,0,top+.16,bw-.3,bd-.3,.06,cover);
    B(-bw*.18,-bd*.1,top+.2,1.1,1.0,.75,frame);
    for(let i=0;i<4;i++) B(-bw*.05+i*bw*.12,-bd*.18+r(i)*bd*.4,top+.22,.45,.4,.24+r(i+9)*.2,plant);
    for(let i=0;i<2;i++) B(bw*.3+i*.35,-bd*.3,top+.2,.05,.05,.9+r(i+20)*.5,metal);
    return {B,bw,bd,south,east,top,front,side};
  }
  // A small white-framed window on the south (u along x) or east (u along y) wall.
  const southPane=({B,z,south},u)=>{ B(u,south+.02,z+.22,.42,.05,.44,pane,1.3); B(u,south+.045,z+.28,.24,.04,.3,glass); };
  const eastPane=({B,z,east},u)=>{ B(east+.02,u,z+.22,.05,.42,.44,pane,1.3); B(east+.045,u,z+.28,.04,.24,.3,glass); };
  // Evenly spaced windows over the free parts of the two visible walls.
  function windows(s,pitch,skip=()=>false) {
    const {bw,bd,front,side}=s;
    const cols=Math.max(1,Math.round(bw/pitch)), rows=Math.max(1,Math.round(bd/pitch));
    if(front) for(let k=0;k<cols;k++) { const u=-bw/2+(k+.5)*bw/cols; if(!skip(u)) southPane(s,u); }
    if(side) for(let k=0;k<rows;k++) eastPane(s,-bd/2+(k+.5)*bd/rows);
  }

  // Sage green: two groups of dark balcony stacks either side of a glass bay,
  // round windows along the ground floor and a taller west end.
  function brodaricaGreen(mesh,o) {
    const floors=10;
    const stacks=bw=>[[-bw*.34,.32],[-bw*.2,.78],[bw*.18,.78],[bw*.36,.32]];
    const g=block(mesh,o,{floors,wall:sage,top:roofGrey,shops:false,face(s) {
      const {B,z,bw,south,east,front,side,bd}=s;
      if(front) {
        for(const [u,width] of stacks(bw)) {
          B(u,south+.03,z,width+.1,.06,floorHeight,sageDark);
          if(width>.5) B(u,south+.14,z+.04,width,.22,.14,sageRail,1.2);
        }
        B(-bw*.01,south+.05,z,.86,.1,floorHeight-.06,bay,1.35);
        B(-bw*.01,south+.11,z,.06,.04,floorHeight,metal);
      }
      windows(s,.76,u=>Math.abs(u+bw*.01)<.7 || stacks(bw).some(([c,width])=>Math.abs(u-c)<width/2+.22));
      if(side) B(east+.03,bd*.24,z,.06,.6,floorHeight,sageDark);
    }});
    const {B,bw,south,top,front}=g;
    if(front) {
      for(let k=0;k<6;k++) {
        const u=-bw/2+.55+k*(bw-1.1)/5;
        B(u,south+.03,.36,.34,.06,.54,pane,1.3); B(u,south+.03,.46,.54,.06,.34,pane,1.3);
        B(u,south+.07,.48,.28,.04,.3,glass);
      }
      B(-.48,south-.2,top+.16,.55,.7,.24,capGreen); B(.1,south-.2,top+.16,.55,.7,.24,capRed);
    }
    // The west end rises a storey above the rest.
    B(-bw*.31,0,top+.2,bw*.34,g.bd-.2,.8,sage);
    B(-bw*.31,0,top+1.0,bw*.36,g.bd-.1,.14,frame,1.1);
  }
  // Banded from the top: tan, light blue, raspberry and sage, two storeys each,
  // with a dark ribbon under the roof and a glass canopy over the pilotis.
  function brodaricaStriped(mesh,o) {
    const floors=7, bands=[teal,teal,raspberry,raspberry,sky,sky,tan];
    const g=block(mesh,o,{floors,wall:frame,shops:false,face(s) {
      const {B,f,z,bw,bd,south,east,front,side}=s, band=bands[f];
      if(front) B(0,south+.02,z+.08,bw,.05,floorHeight-.1,band,1.2);
      if(side) B(east+.02,0,z+.08,.05,bd,floorHeight-.1,band,1.2);
      if(f===floors-1) {
        if(front) B(0,south+.05,z+.34,bw-.2,.05,.34,glass);
      } else windows(s,.8);
    }});
    const {B,bw,south,front}=g;
    if(front) {
      for(let k=0;k<4;k++) B(-bw/2+.45+k*(bw-.9)/3,south+.03,.1,.5,.05,.95,glass);
      B(0,south+.12,ground-.1,bw,.24,.08,bay,1.4);
    }
  }
  // Plain coloured blocks: a grid of white windows and one or two darker
  // balcony stacks.
  function plain(wall,dark,floors,stacks) {
    return (mesh,o)=>block(mesh,o,{floors,wall,face(s) {
      const {B,z,bw,bd,south,east,front,side}=s;
      if(front) for(const u of stacks) B(u*bw,south+.03,z,.7,.06,floorHeight,dark);
      if(side) B(east+.03,bd*.1,z,.06,.7,floorHeight,dark);
      const cols=Math.max(1,Math.round(bw/.82)), rows=Math.max(1,Math.round(bd/.82));
      if(front) for(let k=0;k<cols;k++) southPane(s,-bw/2+(k+.5)*bw/cols);
      if(side) for(let k=0;k<rows;k++) eastPane(s,-bd/2+(k+.5)*bd/rows);
    }});
  }

  // ---------------------------------------------------------------- Joker
  const mallGlass=mat([40,46,58]), mallMullion=mat([86,96,108]), mallShop=mat([96,142,162]);
  const cladding=mat([198,196,188],"stucco"), claddingDark=mat([96,98,104],"stucco"), mallStone=mat([214,210,200],"stucco");
  const ledge=mat([164,132,102],"stucco"), mallWhite=mat([236,232,222],"stucco"), mallRoof=mat([212,196,184],"stucco");
  const vault=mat([244,244,238],"stucco"), skylight=mat([92,132,182]), skyline=mat([200,214,228]), skypool=mat([128,184,214]);
  const turf=mat([88,138,76],"grass"), track=mat([142,66,68],"stucco"), chalk=mat([240,240,232]);
  const jokerRed=mat([206,38,40]), signBack=mat([52,50,56]), unit=mat([168,172,174],"stucco");
  const glyphs={J:["001","001","001","101","010"],O:["111","101","101","101","111"],
    K:["101","101","110","101","101"],E:["111","100","110","100","111"],R:["110","101","110","101","101"]};
  // JOKER in red on a south wall at y, centred on x, bottom at z.
  function jokerSign(mesh,x,y,z,px) {
    const pitch=px*3.8, width=pitch*5-px*.8;
    [..."JOKER"].forEach((letter,k)=>glyphs[letter].forEach((row,j)=>{
      for(let i=0;i<3;i++) if(row[i]==="1")
        box(mesh,x-width/2+k*pitch+(i+.5)*px,y,z+(4-j)*px,px,.07,px,jokerRed,1.9);
    }));
  }
  // A long skylight vault running east to west.
  function barrel(mesh,x0,x1,cy,z,r) {
    const n=8, at=(x,a)=>[x,cy+Math.cos(a)*r,z+Math.sin(a)*r*.8];
    for(let i=0;i<n;i++) {
      const a=Math.PI*i/n, b=Math.PI*(i+1)/n;
      surface(mesh,[at(x0,b),at(x1,b),at(x1,a),at(x0,a)],vault,1.15);
      surface(mesh,[[x1,cy,z],at(x1,a),at(x1,b),at(x1,b)],skylight);
    }
    for(let x=x0+.9;x<x1-.3;x+=.9) box(mesh,x,cy,z+r*.8-.02,.05,r*.7,.05,mallMullion);
  }
  // The mall from Velimira Terzića: a long dark glass front carrying pale
  // panels, a brown ledge, a set-back white top floor and a crowded roof with
  // its vaults, glass pyramid and rooftop pitch. A pale tower with the sign
  // stands on the east corner beside a dark glazed wedge.
  function jokerMall(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const bw=w-.4, bd=d-.4, south=bd/2, east=bw/2, deck=3.0, roofZ=4.6;
    B(0,0,.05,bw,bd,deck,mallGlass);
    for(let u=-bw/2+.45;u<bw/2;u+=.9) B(u,south+.02,.95,.07,.05,deck-.95,mallMullion);
    for(let u=-bd/2+.45;u<bd/2;u+=.9) B(east+.02,u,.95,.05,.07,deck-.95,mallMullion);
    // Shops, entrance and canopy at street level.
    B(0,south+.04,.12,bw-.6,.05,.7,mallShop);
    for(let u=-bw/2+.8;u<bw/2-.5;u+=1.15) B(u,south+.08,.12,.07,.04,.72,mallMullion);
    B(1.1,south+.2,.88,bw*.62,.34,.1,mallStone,1.2);
    // The big pale panels and the dark box between them.
    B(-1.35,south+.08,1.25,2.4,.1,1.5,cladding,1.15);
    B(.75,south+.18,1.05,1.7,.34,1.95,claddingDark);
    B(3.1,south+.08,1.25,2.6,.1,1.5,cladding,1.15);
    // West end: a stone pier with the sign on a dark board.
    B(-east+1.75,south+.06,.05,3.5,.12,deck,mallStone);
    B(-east+1.75,south+.13,1.56,3.4,.05,1.2,signBack);
    jokerSign(mesh,cx-east+1.75,cy+south+.18,1.71,.178);
    // The brown ledge, then the set-back top floor with its window ribbon.
    B(0,0,deck+.05,bw+.14,bd+.14,.24,ledge,1.1);
    const back=-.5, td=bd-1.1, face=back+td/2;
    B(-.3,back,deck+.29,bw-.8,td,roofZ-deck-.29,mallWhite);
    for(let u=-bw/2+.7;u<bw/2-1.4;u+=.58) B(u,face+.02,3.65,.3,.05,.42,mallGlass);
    B(-.3,back,roofZ,bw-.7,td+.1,.14,mallRoof,1.1);
    // Two white vaults along the front of the roof.
    barrel(mesh,cx-bw/2+1.2,cx-.2,cy+face-1.0,roofZ+.14,.62);
    barrel(mesh,cx+.2,cx+bw/2-2.4,cy+face-.8,roofZ+.14,.62);
    const top=roofZ+.14, north=-bd/2+.5;
    // The pitch on the back of the roof, with its dark red surround.
    B(-bw*.28,north+1.55,top,4.4,2.9,.07,track);
    B(-bw*.28,north+1.55,top+.07,3.7,2.2,.03,turf);
    for(const [du,dv,lw,ld] of [[0,0,.05,2.0],[0,1.0,3.5,.05],[0,-1.0,3.5,.05],[1.75,0,.05,2.0],[-1.75,0,.05,2.0]])
      B(-bw*.28+du,north+1.55+dv,top+.1,lw,ld,.02,chalk);
    // The glass pyramid.
    const px=cx+1.5, py=cy+north+1.6, h=1.5, s=1.5;
    const base=[[px-s,py-s],[px+s,py-s],[px+s,py+s],[px-s,py+s]];
    for(let i=0;i<4;i++) {
      const [ax,ay]=base[i], [bx,by]=base[(i+1)%4];
      surface(mesh,[[ax,ay,top],[bx,by,top],[px,py,top+h],[px,py,top+h]],skylight,1.15);
      for(const t of [.33,.66])
        surface(mesh,[[ax+(px-ax)*t,ay+(py-ay)*t,top+h*t+.02],[bx+(px-bx)*t,by+(py-by)*t,top+h*t+.02],
          [bx+(px-bx)*t,by+(py-by)*t,top+h*t+.08],[ax+(px-ax)*t,ay+(py-ay)*t,top+h*t+.08]],skyline,1.3);
    }
    // A long rooflight, plant rooms and cooling units.
    B(-.5,north+1.5,top,.9,2.4,.14,skypool,1.25);
    B(bw*.33,north+1.2,top,1.9,1.7,.75,mallWhite);
    for(let i=0;i<6;i++) B(-1.6+i*1.05,north+3.45+(i%2)*.25,top,.6,.5,.26+(i%3)*.1,unit);
    // The glazed wedge on the east side, and the sign tower on the corner.
    for(const [dy,hh] of [[-.2,3.9],[.9,4.35]]) {
      B(east-.8,dy,deck+.29,1.4,1.1,hh-deck,mallGlass);
      B(east-.8,dy,hh+.29,1.5,1.12,.08,mallMullion,1.2);
    }
    B(east-1.45,south-.85,.05,2.9,1.9,5.7,mallStone);
    B(east-1.45,south-.85,5.75,3.05,2.05,.18,mallWhite,1.2);
    B(east-1.45,south+.12,4.42,2.8,.05,1.08,signBack);
    jokerSign(mesh,cx+east-1.45,cy+south+.18,4.56,.148);
  }

  // A closed outline extruded from z up by h. Points run anticlockwise in
  // (x,y), so every wall faces outwards.
  function prism(mesh,points,z,h,wall,lid,light=1) {
    const n=points.length;
    const cx=points.reduce((s,p)=>s+p[0],0)/n, cy=points.reduce((s,p)=>s+p[1],0)/n;
    for(let i=0;i<n;i++) {
      const [ax,ay]=points[i], [bx,by]=points[(i+1)%n];
      surface(mesh,[[ax,ay,z],[bx,by,z],[bx,by,z+h],[ax,ay,z+h]],wall,light);
      if(lid) surface(mesh,[[cx,cy,z+h],[ax,ay,z+h],[bx,by,z+h],[bx,by,z+h]],lid,light);
    }
  }
  // Round every corner of a polygon with a short curve.
  function rounded(corners,radius,steps=4) {
    const out=[], n=corners.length;
    const toward=(a,b,d)=>{
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]), t=Math.min(.45,d/len);
      return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    };
    corners.forEach((p,i)=>{
      const a=toward(p,corners[(i+n-1)%n],radius), b=toward(p,corners[(i+1)%n],radius);
      for(let j=0;j<=steps;j++) {
        const t=j/steps, s=1-t;
        out.push([s*s*a[0]+2*s*t*p[0]+t*t*b[0],s*s*a[1]+2*s*t*p[1]+t*t*b[1]]);
      }
    });
    return out;
  }
  // Pale vertical fins at an even pitch round the walls the camera can see.
  function fins(mesh,points,z,h,pitch=.46) {
    let carry=0;
    for(let i=0;i<points.length;i++) {
      const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
      const len=Math.hypot(bx-ax,by-ay), ux=(bx-ax)/len, uy=(by-ay)/len, nx=uy, ny=-ux;
      for(;carry<len;carry+=pitch)
        if(nx*.62+ny*.78>-.05)
          box(mesh,ax+ux*carry+nx*.04,ay+uy*carry+ny*.04,z,.08,.1,h,fin,1.15,Math.atan2(uy,ux));
      carry-=len;
    }
  }
  const scaled=(points,cx,cy,k)=>points.map(([px,py])=>[cx+(px-cx)*k,cy+(py-cy)*k]);
  // Dark glass shaft: recessed lobby, unbroken glazing ribbed with thin pale
  // fins from the first floor to the roof, and a pale parapet.
  function shaft(mesh,outline,cx,cy,height) {
    const base=1.5;
    prism(mesh,scaled(outline,cx,cy,.94),.05,base,shop,null);
    prism(mesh,scaled(outline,cx,cy,1.02),base,.14,rim,rim);
    prism(mesh,outline,base+.14,height-base-.14,tint,null);
    fins(mesh,outline,base+.14,height-base-.14,.42);
    prism(mesh,scaled(outline,cx,cy,1.015),height,.3,rim,null,1.2);
    prism(mesh,outline,height,.08,rim,rim);
    prism(mesh,scaled(outline,cx,cy,.8),height+.08,.04,roof,roof);
  }
  const at=(cx,cy,points)=>points.map(([dx,dy])=>[cx+dx,cy+dy]);

  // The smaller tower: in plan a long rounded wedge, narrow at the south-west
  // tip and broad to the north-east, with its flat roof crowded with plant.
  function westgateTower(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy), height=13;
    const outline=rounded(at(cx,cy,[[-.7,-2.7],[3.65,-2.0],[3.65,-.2],[-2.1,2.75],[-3.7,2.2]]),1.5,5);
    shaft(mesh,outline,cx,cy,height);
    B(.2,-.9,height+.12,2.2,1.2,.6,frame);
    B(-1.1,.2,height+.12,1.0,.9,.4,plant);
    for(let i=0;i<4;i++) for(let j=0;j<2;j++) B(1.0+i*.5,-1.7+j*.55,height+.12,.38,.4,.3,steel);
    for(const [dx,dy] of [[-1.9,1.0],[-.4,-.1],[.5,.1],[2.3,-.4]]) B(dx,dy,height+.12,.5,.4,.26,plant);
  }
  // Dalmatia Tower: a rounded triangle in plan with one corner to the south,
  // more than twice the height, under an open steel crown.
  function dalmatiaTower(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy), height=32;
    const outline=rounded(at(cx,cy,[[-4.15,-2.3],[-2.4,-3.15],[2.5,-3.15],[4.15,-2.2],
      [3.0,.4],[.7,3.2],[-2.2,.9]]),1.25,5);
    shaft(mesh,outline,cx,cy,height);
    // Crown: a lattice of posts, braces and two rails following the parapet.
    const crown=scaled(outline,cx,cy,.99), lower=height+.3, upper=height+1.5;
    for(let i=0;i<crown.length;i+=2) {
      const [ax,ay]=crown[i], [bx,by]=crown[(i+2)%crown.length];
      box(mesh,ax,ay,lower,.08,.08,upper-lower,steel,1.2);
      const len=Math.hypot(bx-ax,by-ay);
      if(len>.05) for(const t of [.25,.5,.75])
        box(mesh,ax+(bx-ax)*t,ay+(by-ay)*t,lower+(upper-lower)*(t===.5?.4:.15),.07,.07,.55,steel,1.2);
    }
    for(const z of [upper-.55,upper]) for(let i=0;i<crown.length;i++) {
      const [ax,ay]=crown[i], [bx,by]=crown[(i+1)%crown.length];
      box(mesh,(ax+bx)/2,(ay+by)/2,z,Math.hypot(bx-ax,by-ay)+.04,.08,.09,rim,1.1,Math.atan2(by-ay,bx-ax));
    }
    // The framed plant deck on the roof, with the glazed lift head at its east end.
    B(0,-1.3,height+.12,4.6,2.0,.75,frame);
    B(0,-1.3,height+.87,4.2,1.7,.06,roof);
    for(let i=0;i<4;i++) B(-1.6+i*.8,-1.3+(i%2)*.35,height+.93,.55,.6,.35,plant);
    B(1.75,-1.3,height+.93,1.0,1.3,.8,cooler);
    for(const dx of [-2.3,-1.15,0,1.15,2.3]) for(const dy of [-2.35,-.25])
      box(mesh,cx+dx,cy+dy,height+.12,.08,.08,1.6,rim,1.2);
    for(const dy of [-2.35,-.25]) B(0,dy,height+1.72,4.68,.08,.08,rim,1.15);
  }

  const types={brodaricaGreen,brodaricaStriped,
    brodaricaRose:plain(rose,roseDark,12,[-.2,.22]), brodaricaSlate:plain(slate,slateDark,11,[.12]),
    brodaricaEnd:plain(ash,ashDark,8,[]),
    jokerMall,westgateTower,dalmatiaTower};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  return {draw,types:Object.keys(types)};
})();
