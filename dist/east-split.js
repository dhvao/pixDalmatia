"use strict";

// East Split: the post-war housing districts beyond the old town.
// Visoka and Smrdečac are known for their point towers, Split 3 and Mertojak for
// long slabs with coloured roller awnings and stepped terraces, Bol and Lokve for
// older four-storey blocks under tiled roofs, and the coast at Žnjan, Pazdigrad
// and Trstenik for family houses with walled yards, roof terraces, solar water
// heaters and the unfinished top floors that are typical of the city's edge.
//
// This file has two halves:
//   draw(mesh,o)  returns true when it draws one of the building types below.
//   plots(api)    places the buildings district by district (called from CityPlan.build).
// Every type uses the usual place() rectangle: x,y = north-west tile, w×d tiles,
// "h" footprint, and a variant number that picks colours and details.
const EastSplit=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});

  // Shared colours. Keep them muted so the district reads as one city.
  const concrete=mat([207,202,186],"stucco"), concreteWarm=mat([214,198,170],"stucco");
  const concreteGrey=mat([178,176,166],"stucco"), bareBlock=mat([150,148,140],"brick");
  const frameConcrete=mat([186,183,172],"ashlar"), rebar=mat([96,70,58]);
  const glass=mat([79,116,128]), paleGlass=mat([140,178,182]), ink=mat([45,54,56]);
  const metal=mat([84,90,90]), steel=mat([150,160,160]), white=mat([240,238,229],"stucco");
  const acWhite=mat([226,228,222]), timber=mat([128,92,62]), darkTimber=mat([92,68,52]);
  const leaf=[mat([88,134,88]),mat([110,150,92]),mat([72,118,84])];
  const tile=[mat([194,106,74],"pantile"),mat([178,98,72],"pantile"),mat([206,126,86],"pantile")];
  const stoneBase=mat([196,182,152],"ashlar"), gravel=mat([170,164,150],"earth");
  const renders=[mat([234,214,178],"stucco"),mat([226,192,160],"stucco"),mat([240,231,210],"stucco"),
    mat([216,198,162],"stucco"),mat([224,178,142],"stucco"),mat([206,214,196],"stucco"),
    mat([236,206,150],"stucco"),mat([222,210,200],"stucco")];
  const awnings=[mat([214,104,62]),mat([228,166,74]),mat([86,138,116]),mat([184,72,58]),
    mat([70,120,150]),mat([234,214,160]),mat([150,90,60])];
  const shutterColours=[mat([78,118,92]),mat([120,86,58]),mat([232,232,222]),mat([90,112,124])];
  // Panel schemes for the towers: [wall, balcony panel, trim].
  const towerSchemes=[
    [concrete,mat([206,128,70]),white],            // white tower, orange balconies
    [concreteWarm,mat([142,92,64]),concrete],      // sand tower, brown panels
    [concreteGrey,mat([196,72,56]),white],         // grey tower, red panels
    [white,mat([82,124,146]),concreteGrey],        // white tower, blue panels
    [concrete,mat([224,184,84]),concreteGrey]      // ochre accents
  ];
  const slabSchemes=[
    [concrete,[mat([214,150,80]),white]],
    [concreteWarm,[mat([140,96,70]),concreteWarm]],
    [white,[mat([96,140,120]),white]],
    [concreteGrey,[mat([200,94,66]),concrete]],
    [concrete,[mat([86,118,142]),concrete]]
  ];

  // Helpers -----------------------------------------------------------------
  // block(dx,dy,z,w,d,h,material): a box centred dx,dy from the footprint centre.
  function blocks(mesh,cx,cy) { return (dx,dy,z,w,d,h,m)=>box(mesh,cx+dx,cy+dy,z,w,d,h,m); }
  function hipRoof(mesh,cx,cy,z,w,d,h,m) {
    const a=[cx-w/2,cy-d/2,z],b=[cx+w/2,cy-d/2,z],c=[cx+w/2,cy+d/2,z],e=[cx-w/2,cy+d/2,z];
    const rx=Math.max(0,(w-d)/2),ry=Math.max(0,(d-w)/2);
    const l=[cx-rx,cy-ry,z+h],r=[cx+rx,cy+ry,z+h];
    if(w>=d) {
      surface(mesh,[a,b,r,l],m); surface(mesh,[b,c,r,r],m);
      surface(mesh,[c,e,l,r],m); surface(mesh,[e,a,l,l],m);
    } else {
      surface(mesh,[a,b,l,l],m); surface(mesh,[b,c,r,l],m);
      surface(mesh,[c,e,r,r],m); surface(mesh,[e,a,l,r],m);
    }
  }
  // Gable roof with the ridge running east–west. The east gable is a visible wall.
  function gableRoof(mesh,cx,cy,z,w,d,h,m,gable) {
    const a=[cx-w/2,cy-d/2,z],b=[cx+w/2,cy-d/2,z],c=[cx+w/2,cy+d/2,z],e=[cx-w/2,cy+d/2,z];
    const l=[cx-w/2,cy,z+h],r=[cx+w/2,cy,z+h];
    surface(mesh,[a,b,r,l],m); surface(mesh,[c,e,l,r],m);
    surface(mesh,[b,c,r,r],gable); surface(mesh,[e,a,l,l],gable);
  }
  // A small split air conditioner on a south (+y) or east (+x) wall.
  function acUnit(B,dx,dy,z,east) {
    if(east) { B(dx+.08,dy,z,.16,.36,.26,acWhite); B(dx+.165,dy,z+.07,.02,.17,.13,ink); }
    else { B(dx,dy+.08,z,.36,.16,.26,acWhite); B(dx,dy+.165,z+.07,.17,.02,.13,ink); }
  }
  function dish(B,dx,dy,z) {
    B(dx,dy,z,.05,.05,.32,metal);
    B(dx+.06,dy+.06,z+.3,.34,.06,.34,acWhite);
  }
  function antennas(B,dx,dy,z,count,seed) {
    for(let i=0;i<count;i++) {
      const u=dx+(noise(seed,i,3)-.5)*1.4, n=dy+(noise(seed,i,4)-.5)*1.2, h=.9+noise(seed,i,5)*.8;
      B(u,n,z,.04,.04,h,metal);
      B(u,n,z+h-.12,.5,.03,.03,metal);
      B(u,n,z+h-.3,.36,.03,.03,metal);
    }
  }
  // Solar water heater: a tilted collector with a white tank along its top edge.
  function solarHeater(mesh,x,y,z) {
    const p=(u,n,h)=>[x+u,y+n,z+h];
    surface(mesh,[p(-.55,.42,.08),p(.55,.42,.08),p(.55,-.32,.62),p(-.55,-.32,.62)],glass);
    surface(mesh,[p(.55,.42,.08),p(.55,.42,0),p(.55,-.32,0),p(.55,-.32,.62)],metal);
    lathe(mesh,x,y-.42,z+.66,[[0,.17],[.02,.19]],8,acWhite,0,1);
    box(mesh,x,y-.42,z+.5,1.16,.36,.34,acWhite);
  }
  function waterTank(mesh,x,y,z,m=metal) {
    lathe(mesh,x,y,z,[[0,.32],[.62,.32],[.7,.2]],10,m);
  }
  function laundry(B,dx,dy,z,width,seed) {
    B(dx,dy,z+.45,width,.02,.02,metal);
    for(let i=0;i<4;i++) if(noise(seed,i,8)>.3)
      B(dx-width/2+.15+i*(width-.3)/3,dy+.02,z+.2,.18,.03,.25,awnings[(seed+i)%awnings.length]);
  }
  function plantPot(mesh,x,y,z,seed) {
    lathe(mesh,x,y,z,[[0,.11],[.18,.15]],7,mat([176,98,70]));
    lathe(mesh,x,y,z+.17,[[0,.14],[.18,.25],[.36,.08]],7,leaf[seed%3]);
  }

  // Building types ---------------------------------------------------------

  // Visoka, Lokve and Smrdečac point towers: 11–16 floors, corner balconies
  // with coloured panels, a shop or lobby at the foot and a crowded roof.
  function pointTower(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const r=k=>noise(v,k,71), [wall,panel,trim]=towerSchemes[v%towerSchemes.length];
    const floors=11+Math.floor(r(1)*6), fh=.84, base=1.2, top=base+floors*fh;
    const bw=w-.95, bd=d-.95, south=bd/2, east=bw/2, wrap=r(2)<.55;
    B(0,0,.05,bw,bd,top,wall);
    // Ground floor: glazed lobby, a shop fascia and a canopy.
    B(-bw*.12,south+.01,.1,bw*.7,.05,base-.3,glass);
    B(-bw*.12,south+.04,base-.48,bw*.72,.05,.2,awnings[(v+2)%awnings.length]);
    B(0,south+.3,base-.2,bw+.2,.6,.1,trim);
    B(east+.01,bd*.18,.1,.05,bd*.4,base-.35,glass);
    for(let f=0;f<floors;f++) {
      const z=base+f*fh;
      B(-.05,south+.01,z+.17,bw-.35,.05,.5,glass);
      B(east+.01,-.05,z+.17,.05,bd-.35,.5,glass);
      if(wrap) {
        // Balconies wrap the south-east corner; the panels shift colour every few floors.
        const lw=bw*.58, m=(f%4===3)?trim:panel;
        B(east-lw/2+.2,south+.31,z,lw+.4,.62,.09,trim);
        B(east-lw/2+.2,south+.6,z+.09,lw+.4,.05,.42,m);
        B(east+.31,south-lw/2+.2,z,.62,lw,.09,trim);
        B(east+.6,south-lw/2+.2,z+.09,.05,lw,.42,m);
        B(-bw*.3,south+.05,z+.1,.12,.12,.55,trim);
      } else {
        // Full-width loggia band on the south side, half balconies on the east.
        B(0,south+.3,z,bw+.15,.6,.09,trim);
        for(const side of [-1,1]) B(side*bw/4,south+.58,z+.09,bw/2-.08,.05,.42,(f+side)%3===0?trim:panel);
        B(east+.25,bd*.2,z,.5,bd*.45,.09,trim);
        B(east+.48,bd*.2,z+.09,.05,bd*.45,.38,panel);
      }
      if(r(10+f)>.74) B(east-bw*.25,south+.52,z+.6,bw*.38,.32,.08,awnings[(v+f)%awnings.length]);
      if(r(30+f)>.62) acUnit(B,east,-bd*.32,z+.12,true);
      if(r(50+f)>.86) laundry(B,east-bw*.3,south+.66,z+.08,1.0,v+f);
      if(r(70+f)>.9) dish(B,-bw*.38,south+.5,z+.15);
    }
    // Roof: parapet, lift room, water tank and a thicket of aerials.
    B(0,0,top,bw+.12,bd+.12,.18,trim);
    B(-bw*.18,-bd*.15,top+.18,bw*.42,bd*.38,.85,wall);
    waterTank(mesh,cx+bw*.22,cy-bd*.2,top+.18);
    antennas(B,0,0,top+.18,2+Math.floor(r(9)*3),v);
    if(r(8)>.6) B(bw*.18,bd*.2,top+.18,.9,.6,.32,acWhite);
  }

  // Split 3 and Mertojak slabs: long south-facing balconies with roller awnings
  // (tende) dropped to different heights, privacy screens and open pilotis.
  function galleryBlock(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const r=k=>noise(v,k,83), [wall,parapets]=slabSchemes[v%slabSchemes.length];
    const floors=5+Math.floor(r(1)*4), fh=.9, base=1.05, top=base+floors*fh;
    const bw=w-.8, bd=d-1.05, south=bd/2-.1, east=bw/2;
    const bays=Math.max(3,Math.round(bw/2.2)), bay=bw/bays;
    // Pilotis: a dark recess behind a row of columns, with shops at one end.
    B(0,-.25,.05,bw-.3,bd-.5,base,ink);
    for(let i=0;i<=bays;i++) B(-east+i*bay,south-.12,.05,.2,.2,base,frameConcrete);
    B(-east+bay*.5+.05,south-.05,.1,bay*1.6,.05,base-.25,glass);
    B(-east+bay*.5+.05,south-.02,base-.38,bay*1.6,.05,.22,awnings[v%awnings.length]);
    B(0,-.1,base,bw,bd,top-base,wall);
    for(let f=0;f<floors;f++) {
      const z=base+f*fh;
      B(0,south+.01,z+.16,bw-.2,.05,.58,glass);
      B(0,south+.3,z,bw+.1,.58,.08,frameConcrete);
      for(let i=0;i<bays;i++) {
        const u=-east+(i+.5)*bay, section=Math.floor(i/2);
        B(u,south+.56,z+.08,bay-.06,.05,.4,parapets[(section+f*(v%2))%2]);
        B(u-bay/2+.03,south+.3,z+.08,.06,.56,.7,frameConcrete);
        const n=r(100+f*17+i);
        if(n>.52) {
          // Roller awning: a hood under the slab above and a drop of cloth.
          const drop=.18+(n-.52)*.9, cloth=awnings[Math.floor(r(200+f*13+i)*awnings.length)];
          B(u,south+.5,z+fh-.16,bay-.3,.22,.12,cloth);
          B(u,south+.6,z+fh-.16-drop,bay-.3,.04,drop,cloth);
        }
        if(r(300+f*11+i)>.9) laundry(B,u,south+.62,z+.08,bay-.4,v+f+i);
        if(r(400+f*7+i)>.82) acUnit(B,u+bay*.3,south+.55,z+.5,false);
      }
    }
    // East gable: blank concrete with a column of stair windows.
    B(east+.01,-.1,base+.3,.05,.45,top-base-.6,glass);
    B(east+.01,-.1,top-.4,.05,bd*.8,.12,parapets[0]);
    B(0,-.1,top,bw+.12,bd+.12,.16,frameConcrete);
    for(let i=0;i<Math.max(1,Math.floor(bays/3));i++) B(-east+bay*(1+i*3),-.4,top+.16,1.0,.9,.7,wall);
    antennas(B,0,-.2,top+.16,1+Math.floor(r(5)*3),v);
    if(r(6)>.5) waterTank(mesh,cx+east-.8,cy-.4,top+.16);
  }

  // Stepped terraces of Pujanke and Mertojak: each floor steps back to the
  // north, leaving a planted deck with a pergola or an awning.
  function steppedSlab(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const r=k=>noise(v,k,97), wall=[concreteWarm,concrete,white][v%3];
    const levels=4+Math.floor(r(1)*3), fh=.95, step=(d-1.6)/levels, bw=w-.6;
    for(let i=0;i<levels;i++) {
      const z=.05+i*fh, depth=d-.5-i*step, dy=-(i*step)/2, edge=dy+depth/2;
      B(0,dy,z,bw,depth,fh,wall);
      B(-.1,edge+.01,z+.18,bw-.6,.05,.58,glass);
      B(bw/2+.01,dy,z+.2,.05,depth*.55,.5,glass);
      // Planter along each terrace edge, with greenery spilling over.
      B(0,edge+.18,z+fh,bw,.32,.28,frameConcrete);
      B(0,edge+.18,z+fh+.28,bw-.15,.26,.14,leaf[(v+i)%3]);
      for(let k=0;k<3;k++) if(r(10+i*5+k)>.55)
        B(-bw/2+.6+k*(bw-1.2)/2,edge+.24,z+fh-.18,.5,.12,.18,leaf[(k+i)%3]);
      if(r(20+i)>.5) {
        B(bw*.22,edge-.25,z+fh+.4,bw*.38,.5,.06,awnings[(v+i)%awnings.length]);
      } else {
        for(const u of [-bw*.3,-bw*.05]) B(u,edge-.1,z+fh,.07,.07,.75,timber);
        for(let k=0;k<4;k++) B(-bw*.18,edge-.3+k*.1,z+fh+.75,bw*.33,.05,.05,timber);
      }
      if(r(40+i)>.7) acUnit(B,bw/2,dy-depth*.3,z+.15,true);
    }
    const z=.05+levels*fh;
    B(0,-(levels-1)*step/2-step/2,z,bw*.5,1.2,.7,wall);
    antennas(B,0,-d*.3,z,2,v);
  }

  // Bol and Lokve: older four- and five-storey blocks with hipped tile roofs,
  // shuttered windows, small iron balconies and a shop on the ground floor.
  function bolBlock(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const r=k=>noise(v,k,59), render=renders[v%renders.length];
    const shutter=shutterColours[Math.floor(r(1)*shutterColours.length)];
    const floors=4+(r(2)>.55?1:0), fh=.98, h=floors*fh+.3, bw=w-.5, bd=d-.6;
    const south=bd/2, east=bw/2, shop=r(3)>.35;
    B(0,0,.05,bw,bd,h,render);
    B(0,0,.05,bw+.04,bd+.04,.4,stoneBase);
    B(0,0,h,bw+.2,bd+.2,.12,frameConcrete);
    hipRoof(mesh,cx,cy,h+.12,bw+.3,bd+.3,.55+.12*Math.min(bw,bd),tile[v%tile.length]);
    // Chimneys and an aerial on the tiles.
    B(-bw*.2,-bd*.12,h+.4,.3,.3,.9,render); B(bw*.22,bd*.05,h+.35,.26,.26,.8,render);
    antennas(B,0,-bd*.1,h+.6,1,v);
    const cols=Math.max(2,Math.floor(bw/1.15)), rows=Math.max(2,Math.floor(bd/1.2));
    for(let f=0;f<floors;f++) {
      const z=.3+f*fh;
      if(f===0 && shop) {
        B(-bw*.1,south+.01,.12,bw*.68,.05,.72,glass);
        B(-bw*.1,south+.04,.84,bw*.7,.06,.2,awnings[(v+3)%awnings.length]);
        B(-bw*.1,south+.3,.95,bw*.7,.55,.05,awnings[(v+1)%awnings.length]);
        continue;
      }
      for(let i=0;i<cols;i++) {
        const u=-east+(i+.5)*bw/cols;
        B(u,south+.01,z+.25,.5,.05,.56,ink);
        // One leaf of the shutter folded back, the other closed or half open.
        B(u-.34,south+.03,z+.25,.18,.05,.56,shutter);
        if(r(10+f*9+i)>.5) B(u+.13,south+.04,z+.25,.24,.05,.56,shutter);
        B(u,south+.06,z+.2,.64,.12,.06,frameConcrete);
        if(f>0 && i===Math.floor(cols/2) && (f+v)%2===0) {
          B(u,south+.32,z+.14,1.1,.58,.07,frameConcrete);
          B(u,south+.6,z+.21,1.1,.03,.38,metal);
          if(r(20+f)>.6) plantPot(mesh,cx+u+.35,cy+south+.35,z+.21,v+f);
        }
        if(r(40+f*5+i)>.86) acUnit(B,u+.42,south+.04,z+.62,false);
      }
      for(let j=0;j<rows;j++) {
        const n=-south+(j+.5)*bd/rows;
        B(east+.01,n,z+.25,.05,.5,.56,ink);
        B(east+.03,n-.34,z+.25,.05,.18,.56,shutter);
        B(east+.06,n,z+.2,.12,.64,.06,frameConcrete);
      }
    }
    if(!shop) {
      B(bw*.2,south+.02,.1,.6,.05,.95,timber);
      B(bw*.2,south+.2,1.05,.9,.4,.06,frameConcrete);
    }
  }

  // Family houses of the coastal suburbs. Each sits in a walled yard. The
  // variant picks the number of floors, the render, the shutters, the roof
  // (terrace, tiles or an unfinished floor with rebar) and the extras.
  function familyHouse(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2;
    const r=k=>noise(v,k,113);
    const bw=w-.7, bd=d-.85, bx=-.25, by=-.3, B=blocks(mesh,cx+bx,cy+by), Y=blocks(mesh,cx,cy);
    const floors=2+(r(1)>.62?1:0), fh=1.02, style=Math.floor(r(2)*5);
    const render=renders[Math.floor(r(3)*renders.length)], shutter=shutterColours[Math.floor(r(4)*shutterColours.length)];
    const south=bd/2, east=bw/2, h=floors*fh;
    const bare=style===3;
    B(0,0,.05,bw,bd,h-(bare?fh:0),render);
    if(bare) B(0,0,h-fh,bw,bd,fh,bareBlock);
    B(0,0,.05,bw+.04,bd+.04,.22,stoneBase);
    for(let f=0;f<floors;f++) {
      const z=.05+f*fh, cols=bw>2.6?2:1;
      for(let i=0;i<cols;i++) {
        const u=cols===1?-.15:(i-.5)*bw*.5;
        if(f===0 && i===0 && cols===2) {
          B(u,south+.01,z+.08,.5,.05,.85,darkTimber);
          B(u,south+.12,z+.98,.75,.25,.06,frameConcrete);
          continue;
        }
        B(u,south+.01,z+.3,.48,.05,.52,ink);
        if(shutter===shutterColours[2]) B(u,south+.04,z+.74,.56,.08,.12,acWhite);
        else for(const s of [-1,1]) B(u+s*.33,south+.03,z+.3,.17,.05,.52,shutter);
        B(u,south+.06,z+.25,.6,.1,.05,frameConcrete);
      }
      if(f===0 && r(5)>.45) {
        B(east+.01,south-bd*.35,z+.08,.05,Math.min(1.1,bd*.5),.82,metal);
      } else {
        B(east+.01,-bd*.1,z+.3,.05,.46,.52,ink);
        B(east+.03,-bd*.1-.32,z+.3,.05,.16,.52,shutter);
      }
      if(r(10+f)>.6) acUnit(B,east,south-bd*.75,z+.55,true);
    }
    // Balcony over the yard on the first floor, with concrete balusters or a rail.
    if(floors>1 && r(6)>.3) {
      const z=.05+fh, lw=Math.min(bw-.3,2.4);
      B(.1,south+.3,z,lw,.62,.1,frameConcrete);
      if(r(7)>.5) for(let i=0;i<Math.floor(lw/.22);i++) B(.1-lw/2+.12+i*.22,south+.58,z+.1,.08,.08,.36,white);
      else B(.1,south+.6,z+.1,lw,.03,.4,metal);
      B(.1,south+.58,z+.46,lw,.08,.05,frameConcrete);
      if(r(8)>.5) B(.1,south+.4,z+.92,lw,.5,.06,awnings[Math.floor(r(9)*awnings.length)]);
    }
    // Roof styles.
    if(style===1 || style===4) {
      hipRoof(mesh,cx+bx,cy+by,h+.05,bw+.35,bd+.35,.55+.1*Math.min(bw,bd),tile[Math.floor(r(11)*3)]);
      if(style===4) {
        // Covered side terrace on posts.
        B(east+.0,south+.25,h-fh+.05,.55,.55,.06,frameConcrete);
      }
      if(r(12)>.5) dish(B,east-.3,south-.4,h+.2);
    } else if(style===2) {
      // An unfinished storey: slab, corner columns, rebar and a half-built wall.
      B(0,0,h,bw+.1,bd+.1,.12,frameConcrete);
      for(const sx of [-1,1]) for(const sy of [-1,1]) {
        B(sx*(east-.12),sy*(south-.12),h+.12,.2,.2,.9,frameConcrete);
        for(const k of [-.05,.05]) B(sx*(east-.12)+k,sy*(south-.12),h+1.02,.03,.03,.45,rebar);
      }
      B(-east*.3,-south+.12,h+.12,bw*.6,.2,.45,bareBlock);
      for(let i=0;i<4;i++) B(-east+.4+i*(bw-.8)/3,0,h+.12,.03,.03,.5,rebar);
      if(r(13)>.4) B(east*.3,south*.1,h+.12,.7,.4,.35,mat([120,140,160]));
    } else {
      // Flat roof terrace with a railing, plants, a solar heater and a tank.
      B(0,0,h,bw+.1,bd+.1,.12,frameConcrete);
      B(0,south,h+.12,bw,.05,.4,style===3?bareBlock:render);
      B(east,0,h+.12,.05,bd,.4,style===3?bareBlock:render);
      solarHeater(mesh,cx+bx-bw*.18,cy+by-bd*.12,h+.12);
      if(r(14)>.4) waterTank(mesh,cx+bx+bw*.25,cy+by-bd*.25,h+.12,acWhite);
      if(r(15)>.5) plantPot(mesh,cx+bx+east-.3,cy+by+south-.3,h+.12,v);
      if(style===3) for(const sx of [-1,1]) for(const k of [-.04,.04]) B(sx*(east-.1)+k,south-.1,h+.52,.03,.03,.4,rebar);
      if(r(16)>.55) B(-bw*.2,south-.35,h+.9,bw*.5,.7,.05,awnings[Math.floor(r(17)*awnings.length)]);
    }
    // Yard: a low rendered wall along the street sides with a metal gate.
    const wallMat=r(18)>.5?render:stoneBase, gate=r(19)>.5?metal:mat([60,96,84]);
    const gx=-w*.18;
    Y(-w/4+gx/2-.2,d/2-.12,.05,w/2+gx-.6,.18,.62,wallMat);
    Y(w/4+gx/2+.35,d/2-.12,.05,w/2-gx-.5,.18,.62,wallMat);
    Y(gx,d/2-.1,.05,.85,.08,.78,gate);
    Y(w/2-.12,.2,.05,.18,d-.7,.62,wallMat);
    // A tree in the yard: palm, citrus or olive.
    const tx=cx+w/2-.45, ty=cy+d/2-.5, kind=Math.floor(r(20)*3);
    if(kind===0) {
      lathe(mesh,tx,ty,.05,[[0,.09],[1.7,.07]],6,timber);
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        box(mesh,tx+Math.cos(a)*.35,ty+Math.sin(a)*.35,1.62,.7,.18,.06,leaf[i%3],1,a);
      }
    } else {
      lathe(mesh,tx,ty,.05,[[0,.07],[.55,.06]],6,timber);
      lathe(mesh,tx,ty,.5,[[0,.2],[.25,.42],[.62,.36],[.85,.1]],8,leaf[kind]);
      if(kind===1) for(let i=0;i<4;i++) box(mesh,tx+Math.cos(i*1.7)*.32,ty+Math.sin(i*1.7)*.32,.78,.08,.08,.08,mat([236,160,52]));
    }
  }

  // Recent apartment buildings at Žnjan and Trstenik: white render, glass
  // balustrades, timber slats and a penthouse under a pergola.
  function newBuild(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const r=k=>noise(v,k,131), floors=3+Math.floor(r(1)*2), fh=.95, base=.9;
    const bw=w-.7, bd=d-1.0, south=bd/2-.1, east=bw/2;
    const accent=[timber,mat([66,70,74]),mat([170,150,120])][v%3];
    B(0,-.2,.05,bw-.2,bd-.4,base,ink);
    for(const u of [-east+.15,0,east-.15]) B(u,south-.1,.05,.22,.22,base,white);
    B(east*.5,south-.05,.1,bw*.35,.05,.6,mat([110,112,110]));
    B(0,-.1,base,bw,bd,floors*fh,white);
    for(let f=0;f<floors;f++) {
      const z=base+f*fh;
      B(0,south+.01,z+.08,bw-.3,.05,.78,glass);
      for(let i=0;i<Math.floor(bw/1.2);i++) B(-east+.6+i*1.2,south+.04,z+.08,.06,.06,.78,mat([60,64,66]));
      B(0,south+.35,z,bw+.2,.7,.1,white);
      B(0,south+.68,z+.1,bw+.1,.04,.48,paleGlass);
      B(east+.01,-.1,z+.2,.05,bd*.55,.6,glass);
      B(east+.35,south-.3,z,.7,.9,.1,white);
      B(east+.68,south-.3,z+.1,.04,.85,.48,paleGlass);
      if(r(10+f)>.7) acUnit(B,-east+.5,south+.6,z+.12,false);
    }
    // Vertical slats screen the stair on the east end.
    for(let i=0;i<6;i++) B(east+.03,-bd/2+.3+i*.12,base,.05,.05,floors*fh,accent);
    const top=base+floors*fh;
    B(0,-.1,top,bw+.1,bd+.1,.12,white);
    B(-bw*.15,-.45,top+.12,bw*.6,bd*.55,.85,white);
    B(-bw*.15,south-bd*.25,top+.2,bw*.6,.05,.8,glass);
    for(let i=0;i<5;i++) B(bw*.05+(i-2)*.32,south-.1,top+1.0,.06,bd*.5,.05,accent);
    for(const u of [-bw*.15,bw*.38]) B(u,south+.1,top+.12,.07,.07,.9,accent);
    B(bw*.25,south-.05,top+.12,bw*.35,.04,.4,paleGlass);
    if(r(3)>.5) for(let i=0;i<3;i++) B(-east+.6+i*.9,-bd*.35,top+.12,.8,.5,.05,glass);
  }

  // A post-war parish church: steep concrete A-frame nave, a glass strip on
  // the façade and a slender campanile with an open belfry.
  function modernChurch(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const nw=w-2.0, nd=d-.8, nx=-.9, ridge=5.2, m=v%2?concrete:white, roof=mat([108,116,116]);
    const p=(u,n,z)=>[cx+nx+u,cy+n,z];
    // Emit both corner orders: World.surface keeps whichever one faces the camera.
    const both=(pts,material)=>{ surface(mesh,pts,material); surface(mesh,[...pts].reverse(),material); };
    // Low side walls under a steep roof. The ridge runs north–south so the
    // tall gable, with its window strip, door and cross, faces the street.
    const eaves=1.25, over=.22;
    B(nx,0,.05,nw,nd,eaves,m);
    both([p(-nw/2-over,-nd/2,eaves-.1),p(-nw/2-over,nd/2+over,eaves-.1),p(0,nd/2+over,ridge),p(0,-nd/2,ridge)],roof);
    both([p(nw/2+over,-nd/2,eaves-.1),p(nw/2+over,nd/2+over,eaves-.1),p(0,nd/2+over,ridge),p(0,-nd/2,ridge)],roof);
    both([p(-nw/2,nd/2,eaves),p(nw/2,nd/2,eaves),p(0,nd/2,ridge-.15),p(0,nd/2,ridge-.15)],m);
    both([p(-nw/2,-nd/2,eaves),p(nw/2,-nd/2,eaves),p(0,-nd/2,ridge-.15),p(0,-nd/2,ridge-.15)],m);
    B(nx,nd/2+.03,.1,.5,.04,ridge-1.6,mat([214,170,82]));
    B(nx,nd/2+.04,.1,1.1,.05,1.25,darkTimber);
    B(nx,nd/2+.06,1.35,1.3,.3,.08,m);
    B(nx,nd/2+.24,ridge-.15,.12,.05,.8,metal); B(nx,nd/2+.24,ridge+.35,.46,.05,.1,metal);
    for(const s of [-1,1]) B(nx+s*nw*.3,nd/2+.03,.45,.18,.04,.55,mat([214,170,82]));
    B(nx,nd/2+.6,.05,nw*.8,1.0,.08,stoneBase);
    // Campanile.
    const tx=w/2-.75, ty=d/2-1.0, th=8.2;
    B(tx,ty,.05,.85,.85,th-1.4,m);
    for(const s of [-1,1]) { B(tx+s*.32,ty,th-1.35,.2,.85,1.2,m); }
    B(tx,ty,th-.95,.3,.3,.4,mat([150,120,70]));
    B(tx,ty,th-.15,1.0,1.0,.14,m);
    B(tx,ty,th,.06,.06,.9,metal); B(tx,ty,th+.55,.4,.06,.06,metal);
  }

  // KBC Split at Firule: a long white hospital with ribbon windows, a ward
  // slab over the podium, a helipad, a red cross and the emergency canopy.
  function hospital(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const blue=mat([86,128,160]), red=mat([200,52,48]), podiumH=2.3;
    B(0,0,.05,w-.4,d-.4,podiumH,white);
    for(const z of [.35,1.35]) {
      B(0,d/2-.19,z,w-.9,.05,.6,glass);
      B(w/2-.19,0,z,.05,d-.9,.6,glass);
    }
    B(0,0,podiumH,w-.2,d-.2,.14,concreteGrey);
    const sx=-w*.12, sw=w*.62, sd=d*.42, sy=-d*.18, floors=9, fh=.82, top=podiumH+floors*fh;
    B(sx,sy,podiumH,sw,sd,floors*fh,white);
    for(let f=0;f<floors;f++) {
      const z=podiumH+.18+f*fh;
      B(sx,sy+sd/2+.01,z,sw-.3,.05,.48,glass);
      B(sx,sy+sd/2+.02,z+.5,sw-.3,.05,.12,blue);
      B(sx+sw/2+.01,sy,z,.05,sd-.3,.48,glass);
    }
    B(sx,sy,top,sw+.1,sd+.1,.12,concreteGrey);
    // Helipad.
    B(sx+sw*.2,sy,top+.12,sd*.85,sd*.85,.06,mat([92,100,104]));
    lathe(mesh,cx+sx+sw*.2,cy+sy,top+.18,[[0,sd*.34],[.01,sd*.34]],16,mat([232,200,72]));
    lathe(mesh,cx+sx+sw*.2,cy+sy,top+.19,[[0,sd*.3],[.01,sd*.3]],16,mat([92,100,104]));
    for(const u of [-.4,.4]) B(sx+sw*.2+u,sy,top+.2,.14,1.0,.02,white);
    B(sx+sw*.2,sy,top+.2,.8,.14,.02,white);
    B(sx-sw*.3,sy-.2,top+.12,sw*.25,sd*.5,.9,concreteGrey);
    // East wing.
    const ex=w*.3, ew=w*.3, ed=d*.36, ey=-d*.1;
    B(ex,ey,podiumH,ew,ed,4*fh,white);
    for(let f=0;f<4;f++) B(ex,ey+ed/2+.01,podiumH+.18+f*fh,ew-.3,.05,.48,glass);
    for(let f=0;f<4;f++) B(ex+ew/2+.01,ey,podiumH+.18+f*fh,.05,ed-.3,.48,glass);
    // Red cross on the slab.
    B(sx+sw/2+.03,sy,top-1.6,.05,.3,1.0,red); B(sx+sw/2+.03,sy,top-1.25,.05,1.0,.3,red);
    // Emergency canopy and an ambulance.
    B(w*.25,d/2+.2,1.6,w*.32,1.2,.14,white);
    for(const u of [w*.1,w*.4]) B(u,d/2+.7,.05,.14,.14,1.6,metal);
    B(w*.25,d/2+.55,1.74,w*.32,.06,.18,red);
    B(-w*.2,d/2-.1,.1,w*.25,.05,1.6,glass);
    B(-w*.2,d/2+.4,1.75,w*.3,.9,.1,white);
  }

  // Ekonomski fakultet: a four-storey teaching block with white fins over its
  // glazing and a brick stair tower.
  function faculty(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const brick=mat([170,104,78],"brick"), floors=4, fh=1.0, bw=w-.6, bd=d-.8;
    B(0,0,.05,bw,bd,floors*fh+.3,concrete);
    B(0,bd/2+.01,.15,bw-.4,.05,floors*fh,glass);
    for(let i=0;i<Math.floor(bw/.55);i++) B(-bw/2+.3+i*.55,bd/2+.18,.3,.06,.36,floors*fh,white);
    for(let f=1;f<floors;f++) B(0,bd/2+.12,.2+f*fh,bw,.28,.07,white);
    B(bw/2-.7,-.2,.05,1.2,bd-.2,floors*fh+1.0,brick);
    B(bw/2+.01,-.2,.6,.05,.4,floors*fh-.4,glass);
    B(-bw*.2,bd/2+.6,1.0,bw*.4,1.2,.12,white);
    for(const u of [-bw*.38,-bw*.02]) B(u,bd/2+1.1,.05,.12,.12,.95,metal);
    B(0,0,floors*fh+.35,bw+.1,bd+.1,.12,concreteGrey);
    antennas(B,-bw*.2,-bd*.2,floors*fh+.47,1,v);
  }


  // Tvrđava Gripe's trace, clockwise from the north-west, as [east,south] of the centre.
  const gripeTrace=[[-7.2,-7.9],[-5.7,-9.6],[5.9,-8.1],[10.9,-11.1],[10,-3.3],[8.6,-2.8],[8.6,3.2],
    [11.9,8],[12.1,9.6],[7,8.2],[-3.2,8.4],[-9.2,11.2],[-7.7,4.3],[-6.5,3.5],[-8.2,2],
    [-11.9,-1.4],[-9,-3.9],[-7.4,-4.2]];

  // Tvrđava Gripe, the Venetian star fort (1647–1682) that houses the Croatian
  // Maritime Museum. It stands straight on the ground: dark battered limestone
  // walls with a rounded cordon, dry grass and white railings on the ramparts,
  // two long barracks ranges, the little stone church and the bow of the
  // steamship Bakar inside, and two cannons beside the south gate. The trace
  // follows the aerial plan. The walking grid has no height, so the fort is one
  // solid footprint and the public viewpoint is in front of the gate.
  function gripeFortress(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const at=(u,n,z)=>[cx+u,cy+n,z];
    const both=(pts,m)=>{ surface(mesh,pts,m); surface(mesh,[...pts].reverse(),m); };
    const stones=[mat([122,118,106],"ashlar"),mat([108,105,95],"ashlar"),mat([134,128,113],"ashlar")];
    const block=[mat([96,94,86],"stone"),mat([146,141,126],"stone"),mat([112,106,92],"stone")];
    const cordon=mat([156,151,135],"ashlar"), turf=mat([128,134,82],"grass"), dryGrass=mat([172,154,98],"grass");
    const court=mat([196,190,174],"pavers"), pale=mat([188,181,162],"ashlar"), pink=mat([176,150,128],"ashlar");
    const gun=mat([40,44,46]), hull=mat([236,236,228],"stucco"), boot=mat([66,132,96]);
    const pineBark=mat([98,76,58]), pines=[mat([56,92,64]),mat([68,104,70]),mat([48,80,60])];

    const trace=gripeTrace;
    const H=2.6, top=([u,n])=>[u*.955,n*.955];
    const cap=trace.map(top);
    for(let i=0;i<trace.length;i++) {
      const p=trace[i], q=trace[(i+1)%trace.length], tp=cap[i], tq=cap[(i+1)%trace.length];
      both([at(p[0],p[1],.05),at(q[0],q[1],.05),at(tq[0],tq[1],H),at(tp[0],tp[1],H)],stones[i%3]);
      const dx=tq[0]-tp[0], dy=tq[1]-tp[1], len=Math.hypot(dx,dy), ang=Math.atan2(dy,dx);
      const nx=dy/len, ny=-dx/len; // outward
      // Single weathered blocks, then capers and creepers rooted in the joints.
      for(let k=0;k<Math.floor(len*2.4);k++) {
        const t=.04+noise(i,k,881)*.92, s=.08+noise(i,k,883)*.82, green=noise(i,k,887)>.9;
        const u=(p[0]+(q[0]-p[0])*t)*(1-s)+(tp[0]+dx*t)*s, n=(p[1]+(q[1]-p[1])*t)*(1-s)+(tp[1]+dy*t)*s;
        box(mesh,cx+u+nx*.02,cy+n+ny*.02,.05+(H-.05)*s,green?.22:.34,green?.12:.04,green?.18:.17,
          green?leaf[k%3]:block[k%3],1,ang);
      }
      // The round cordon, the parapet above it and the rough grass on top.
      const mx=(tp[0]+tq[0])/2, my=(tp[1]+tq[1])/2;
      box(mesh,cx+mx+nx*.07,cy+my+ny*.07,H-.04,len+.16,.24,.2,cordon,1,ang);
      box(mesh,cx+mx-nx*.12,cy+my-ny*.12,H+.16,len,.28,.34,stones[(i+1)%3],1,ang);
      box(mesh,cx+mx-nx*.45,cy+my-ny*.45,H+.16,len*.86,.46,.38,i%2?dryGrass:turf,1,ang);
      for(let k=0;k<Math.floor(len*2);k++) {
        const t=noise(i,k,891), u=tp[0]+dx*t-nx*.3, n=tp[1]+dy*t-ny*.3;
        box(mesh,cx+u,cy+n,H+.5,.16,.16,.08+noise(i,k,893)*.2,dryGrass);
      }
      // White iron railing on the faces towards the town.
      if(nx>.3 || ny>.3) {
        for(let k=0;k<=Math.floor(len/.45);k++) {
          const t=k/Math.max(1,Math.floor(len/.45));
          box(mesh,cx+tp[0]+dx*t-nx*.62,cy+tp[1]+dy*t-ny*.62,H+.5,.05,.05,.55,white);
        }
        box(mesh,cx+mx-nx*.62,cy+my-ny*.62,H+1.02,len,.05,.05,white,1,ang);
      }
    }
    // Pale dressed quoins on the salients.
    for(const i of [3,8,11,15]) for(let k=0;k<7;k++) {
      const s=(k+.5)/7, u=trace[i][0]*(1-s)+cap[i][0]*s, n=trace[i][1]*(1-s)+cap[i][1]*s;
      B(u,n,.05+k*(H-.1)/7,k%2?.3:.42,k%2?.42:.3,(H-.1)/7-.03,cordon);
    }
    // The filled ground inside the walls (the outline cut into triangles).
    const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const left=[...cap];
    while(left.length>2) {
      const m=left.length;
      let i=left.findIndex((b,j)=>{
        const a=left[(j+m-1)%m], c=left[(j+1)%m];
        return turn(a,b,c)>0 && !left.some(p=>p!==a && p!==b && p!==c &&
          turn(a,b,p)>=0 && turn(b,c,p)>=0 && turn(c,a,p)>=0);
      });
      if(i<0) i=0;
      const a=left[(i+m-1)%m], b=left[i], c=left[(i+1)%m];
      both([at(a[0],a[1],H),at(b[0],b[1],H),at(c[0],c[1],H),at(a[0],a[1],H)],turf);
      left.splice(i,1);
    }
    const z=H+.08;
    B(.4,-.4,H,12.6,10.4,.08,court);

    // Pantile roof with a stone gable at each end; the ridge runs east-west or
    // north-south.
    const roof=(u,n,zz,l,s,h,alongX,m,wall)=>{
      const p=(a,b,c)=>alongX?at(u+a,n+b,zz+c):at(u+b,n+a,zz+c), a=l/2, b=s/2;
      both([p(-a,-b,0),p(a,-b,0),p(a,0,h),p(-a,0,h)],m);
      both([p(-a,b,0),p(a,b,0),p(a,0,h),p(-a,0,h)],m);
      for(const e of [-a+.12,a-.12]) both([p(e,-b+.14,0),p(e,b-.14,0),p(e,0,h-.07),p(e,0,h-.07)],wall);
    };
    // The two long barracks that hold the museum and the archive.
    const range=(u,n,l,s,floors)=>{
      const h=floors*1.05+.2;
      B(u,n,z,l,s,h,pale);
      for(let f=0;f<floors;f++) for(let i=0;i<Math.floor(l/.95);i++) {
        const uu=u-l/2+(i+.5)*l/Math.floor(l/.95), zz=z+.4+f*1.05;
        B(uu,n+s/2+.01,zz-.06,.52,.04,.72,cordon);
        B(uu,n+s/2+.03,zz,.36,.04,.58,ink);
      }
      for(let f=0;f<floors;f++) for(let i=0;i<2;i++) B(u+l/2+.02,n-s/4+i*s/2,z+.4+f*1.05,.04,.36,.58,ink);
      roof(u,n,z+h,l+.25,s+.35,.85,true,tile[1],pale);
      for(let i=0;i<3;i++) B(u-l/3+i*l/3,n-.2,z+h+.55,.22,.22,.55,pale);
    };
    range(0,-6,11.6,2.9,2);
    range(-1.6,3.7,8.8,2.5,1);

    // The little church of rough stone: orange roof, door in the south gable,
    // a bellcote with its bell and a cross.
    const ch=[2.7,-.7], rough=mat([172,164,142],"stone"), orange=tile[2];
    B(ch[0],ch[1],z,2,2.8,1.5,rough);
    roof(ch[0],ch[1],z+1.5,3,2.3,.9,false,orange,rough);
    B(ch[0],ch[1]+1.42,z,.66,.04,1.1,cordon); B(ch[0],ch[1]+1.45,z,.46,.04,.96,darkTimber);
    B(ch[0],ch[1]+1.45,z+1.3,.24,.04,.24,ink);
    for(const k of [-.7,.5]) B(ch[0]+1.02,ch[1]+k,z+.65,.04,.2,.46,ink);
    for(const s of [-.27,.27]) B(ch[0]+s,ch[1]+1.28,z+2.15,.16,.24,.95,pale);
    B(ch[0],ch[1]+1.28,z+2.5,.18,.16,.24,mat([128,104,60]));
    B(ch[0],ch[1]+1.28,z+3.1,.74,.26,.16,pale); B(ch[0],ch[1]+1.28,z+3.26,.36,.22,.18,pale);
    B(ch[0],ch[1]+1.28,z+3.44,.07,.07,.42,metal); B(ch[0],ch[1]+1.28,z+3.68,.28,.07,.07,metal);

    // The bow of the Bakar on dry land, stem to the south: white hull, green
    // boot topping, portholes, anchors, her name, a rail and the foremast.
    const su=5.5, stern=-2.4, deck=2.3;
    const lines=[[stern,1.15],[1.4,1.15],[2.7,.9],[3.8,.5],[4.5,.05]];
    for(let i=0;i<lines.length-1;i++) {
      const [n0,w0]=lines[i], [n1,w1]=lines[i+1];
      for(const side of [-1,1]) for(const [z0,z1,f0,f1,m] of [[0,.35,.82,.86,boot],[.35,deck,.86,1,hull]]) {
        const rise=n=>n>2.6?(n-2.6)*.2:0;
        both([at(su+side*w0*f0,n0,z+z0),at(su+side*w1*f0,n1,z+z0),
          at(su+side*w1*f1,n1+(z1>1?rise(n1):0),z+z1+(z1>1?rise(n1):0)),
          at(su+side*w0*f1,n0+(z1>1?rise(n0):0),z+z1+(z1>1?rise(n0):0))],m);
      }
      both([at(su-w0,n0,z+deck),at(su+w0,n0,z+deck),at(su+w1,n1,z+deck),at(su-w1,n1,z+deck)],timber);
    }
    both([at(su-1.15,stern,z),at(su+1.15,stern,z),at(su+1.15,stern,z+deck),at(su-1.15,stern,z+deck)],hull);
    for(let i=0;i<7;i++) B(su+1.15,-1.8+i*.5,z+1.15,.05,.17,.17,ink);
    for(const side of [-1,1]) {
      B(su+side*.62,3.35,z+1.15,.18,.14,.6,gun);
      B(su+side*.64,3.37,z+1.08,.2,.44,.14,gun);
    }
    // BAKAR along the starboard side, in a 3x5 pixel alphabet.
    const glyphs={B:"110101110101110",A:"010101111101101",K:"101101110101101",R:"110101110101101"};
    [..."BAKAR"].forEach((c,i)=>{
      for(let k=0;k<15;k++) if(glyphs[c][k]==="1")
        B(su+1.17,1.3-i*.46-(k%3)*.12,z+deck-.42-Math.floor(k/3)*.11,.04,.12,.11,ink);
    });
    for(const [n,half] of [[-2.2,1.1],[-1.4,1.1],[-.6,1.1],[.2,1.1],[1,1.1],[1.8,1.05],[2.7,.88],[3.7,.52],[4.55,.07]])
      for(const side of [-1,1]) {
        B(su+side*half,n,z+deck,.05,.05,.55,metal);
      }
    for(const side of [-1,1]) {
      B(su+side*1.1,-.2,z+deck+.52,.05,4,.05,white);
      for(let k=0;k<8;k++) B(su+side*(1.05-k*.14),1.9+k*.35,z+deck+.52,.07,.38,.05,white);
    }
    B(su,.6,z+deck,.1,.1,2.6,metal); B(su,.6,z+deck+1.9,1.3,.07,.07,metal);
    for(let k=1;k<12;k++) B(su,.6+k*.32,z+deck+2.5-k*.19,.04,.04,.04,ink);
    B(su,-1.5,z+deck,1.6,1.5,.85,hull); B(su,-1.5,z+deck+.85,1.8,1.7,.1,cordon);
    for(let k=0;k<3;k++) B(su+.81,-2+k*.5,z+deck+.3,.04,.3,.3,ink);

    // Courtyard exhibits: the old gajeta Perina on its cradle and an anchor.
    for(const [k,wide] of [[-.9,.35],[-.45,.75],[0,.9],[.45,.75],[.9,.35]]) {
      B(-3.4+k,-.6,z+.3,.46,wide,.36,timber); B(-3.4+k,-.6,z+.66,.46,wide+.08,.08,white);
    }
    B(-3.4,-.6,z,.2,.8,.3,darkTimber); B(-3.3,-.6,z+.7,.06,.06,1.5,darkTimber);
    B(-.6,.8,z,.9,.5,.14,pale); B(-.6,.8,z+.14,.12,.12,1,gun);
    B(-.6,.8,z+.24,.8,.12,.12,gun); B(-.6,.8,z+.95,.5,.1,.1,gun);

    // Pines on the bastions and along the ramparts.
    for(const [u,n,s] of [[-9.6,-1.4,1.15],[-8.6,.4,.9],[-7.8,-2.6,1],[-8,7.4,1.1],[-7,5.4,.85],
      [8.8,-8.8,1.1],[7.8,-6.8,.95],[9.2,-5.2,.85],[-6.4,-8,.9],[9.6,7.4,.75],[8.2,6.4,.65],[-6.2,1.4,.8]]) {
      lathe(mesh,cx+u,cy+n,H,[[0,.15*s],[1.7*s,.1*s]],6,pineBark);
      lathe(mesh,cx+u,cy+n,H+1.4*s,[[0,.3*s],[.35*s,1.15*s],[.8*s,.95*s],[1.25*s,.3*s]],9,pines[Math.floor(s*20)%3],0,.8);
    }
    // A fig has rooted in the south-east face, and bushes grow at the foot.
    for(const [u,n,zz,r] of [[10.7,7.2,1.3,.55],[10.4,7,1.8,.45],[11,7.5,.9,.4]])
      lathe(mesh,cx+u,cy+n,zz,[[0,r*.4],[r*.5,r],[r,r*.3]],7,leaf[1]);
    for(const [u,n,r] of [[-11,6,.7],[-10.6,-7,.8],[11.2,1,.65],[11.4,3,.5],[3,-11,.7],[-1,-11.2,.55],[-11.5,3.6,.6]])
      lathe(mesh,cx+u,cy+n,.05,[[0,r*.5],[r*.6,r],[r*1.3,r*.2]],7,leaf[Math.floor(r*10)%3]);

    // The gate in the south curtain: dressed stone around an arched doorway,
    // with the lion's plaque over it, and the paved way out.
    const gate=-.6, gs=8.15;
    B(gate,gs,.05,2.5,.5,3.3,pale);
    B(gate,gs+.27,.05,1.25,.05,1.55,ink);
    for(const [wide,zz] of [[1.1,1.6],[.85,1.74],[.45,1.88]]) B(gate,gs+.27,zz,wide,.05,.15,ink);
    for(const s of [-.78,.78]) B(gate+s,gs+.3,.05,.26,.12,2.1,cordon);
    B(gate,gs+.3,2.12,1.9,.14,.18,cordon); B(gate,gs+.28,2.45,.8,.08,.55,cordon);
    B(gate,gs+.33,2.55,.45,.04,.34,block[2]); B(gate,gs+.28,3.35,2.75,.62,.18,cordon);
    B(gate,(gs+12)/2+.2,.05,1.7,12-gs-.4,.05,court);

    // Two cannons on wooden carriages beside the gate, a curved drum of pinkish
    // stone to the west, and the low white kerb with posts and chains.
    const barrel=(u,n,zz)=>{
      const rings=[[-.85,.14],[-.72,.36],[.1,.29],[1.35,.2],[1.48,.28],[1.65,.27]], sides=8;
      const point=([l,r],k)=>{ const a=k*Math.PI*2/sides; return at(u+Math.cos(a)*r,n+l,zz+l*.07+Math.sin(a)*r); };
      for(let i=0;i<rings.length-1;i++) for(let k=0;k<sides;k++)
        both([point(rings[i],k),point(rings[i],k+1),point(rings[i+1],k+1),point(rings[i+1],k)],gun);
      for(let k=0;k<sides;k++) both([at(u,n+1.65,zz+.116),point([1.65,.27],k),point([1.65,.27],k+1),at(u,n+1.65,zz+.116)],stones[1]);
      B(u,n+1.67,zz+.01,.22,.02,.22,ink);
    };
    for(const u of [1.8,4]) {
      for(const side of [-.36,.36]) {
        B(u+side,9.25,.3,.12,1.3,.3,timber); B(u+side,8.95,.6,.12,.7,.22,timber);
        for(const k of [-.45,.45]) B(u+side*1.3,9.25+k,.05,.12,.34,.34,darkTimber);
      }
      barrel(u,9.3,1.02);
    }
    lathe(mesh,cx-3.3,cy+8.7,.05,[[0,.95],[1.7,.9]],12,pink);
    lathe(mesh,cx-3.3,cy+8.7,1.75,[[0,1],[.18,1],[.19,.1]],12,cordon);
    B(-3.3,9.63,.8,.1,.06,.55,ink);
    B(2.8,10.8,.05,3.8,.28,.26,white);
    for(let k=0;k<5;k++) B(.95+k*.92,11.25,.05,.12,.12,.65,metal);
    for(let k=0;k<4;k++) for(let j=1;j<6;j++) B(.95+k*.92+j*.153,11.25,.62-Math.sin(j*Math.PI/6)*.17,.1,.04,.04,gun);
  }

  function campusGarage(mesh,{x,y,w,d}) {
    const B=(u,v,z,l,s,h,m)=>box(mesh,x+u,y+v,z,l,s,h,m);
    const blue=mat([44,88,107]), amber=mat([235,167,62]), rubber=mat([43,49,49]), toolbox=mat([176,60,47]);
    const cement=mat([165,168,161],"stucco"), light=mat([255,242,188]), shutter=mat([69,103,111]);
    B(w/2,d/2,.025,w-.12,d-.12,.04,cement);
    B(w/2,.49,.06,w-.10,.84,2.74,concrete);
    B(.45,d/2,.06,.80,d-.16,2.10,concreteGrey);
    // The near wall stays low so the bay and lift are visible from the street.
    B(w-.45,d/2,.06,.80,d-.16,.71,concreteGrey);
    B(w-.45,1.0,.76,.65,1.4,1.96,concrete);
    B(w/2,1.04,2.76,w-.10,1.96,.16,blue);
    B(w/2,.98,2.92,w-.47,1.65,.11,metal);
    B(w/2,1.96,2.43,w-.34,.13,.32,blue);
    B(4.5,2.059,2.29,3.25,.11,.58,ink);
    for(let i=0;i<15;i++) B(.49+i*.57,.92,3.02,.042,1.64,.055,steel);
    B(6.87,1.9,3.03,1.05,.11,.10,metal);
    B(6.87,1.89,3.13,.28,.14,.15,amber);

    const letters=["111100101101111","010101111101101","110101110101101","010101111101101","111100101101111","111100110100111"];
    letters.forEach((letter,i)=>[...letter].forEach((pixel,k)=>{
      if(pixel==="1") B(3.20+i*.48+(k%3)*.12,2.123,2.75-Math.floor(k/3)*.095,.106,.025,.078,light);
    }));
    for (const side of [-1,1]) {
      const u=w/2+side*1.66;
      B(u,2.78,.066,.50,.65,.09,ink);
      B(u,2.78,.15,.25,.42,1.92,shutter);
      B(u,2.78,2.067,.29,.45,.10,amber);
      B(u-side*.38,2.92,.16,.71,.17,.12,amber);
      B(u,4.96,.069,.10,1.65,.015,amber);
      B(u,5.82,.069,.52,.10,.015,amber);
      B(side<0?.52:w-.53,d-.42,.08,.30,.34,.88,blue);
      for (let i=0;i<4;i++) B(side<0?.52:w-.53,d-.24,.22+i*.145,.32,.034,.073,amber);
    }
    for (const u of [4.09,4.91]) {
      B(u,3.99,.068,.18,2.82,.017,metal);
      for(let i=0;i<7;i++) B(u,2.85+i*.37,.085,.14,.045,.009,steel);
    }
    B(2.06,1.16,.08,1.78,.66,.62,toolbox);
    B(2.06,1.16,.70,1.86,.68,.076,timber);
    for(let i=0;i<3;i++) B(2.06,1.503,.19+i*.153,1.41,.05,.043,steel);
    for(let i=0;i<4;i++) B(1.47+i*.26,1.11,.77,.13,.16,.13+i*.035,i%2?amber:blue);
    B(2.06,.991,1.06,1.55,.055,.64,metal);
    for(let i=0;i<6;i++) B(1.45+i*.235,1.028,1.13+(i%2)*.12,.051,.039,.31,steel);
    for(let i=0;i<3;i++) lathe(mesh,x+7.25,y+1.20,.10+i*.19,[[0,.31],[.14,.31],[.19,.27]],12,rubber);
    B(7.52,2.08,.08,.63,.39,.49,blue);
    B(7.52,2.08,.57,.38,.27,.12,metal);
    for(const u of [2.25,6.75]) {
      B(u,1.9,2.34,1.05,.26,.082,light);
      B(u,1.92,2.42,1.12,.30,.043,metal);
    }
  }

  // The white apartment blocks north of Manuš, between Gripe and Joker. Each
  // variant is its own building, as on a real street where every block was
  // built by someone else: its height (three to seven floors), its white (cool,
  // warm, chalky, cream), its shutters (green grilje, grey rollers, blue, white),
  // its balconies (alternate bays, continuous bands, deep loggias, corner
  // balconies or none), its ground floor (shops under awnings, a plain entrance
  // or open pilotis) and its roof (flat with a parapet, a tiled hip, a roof
  // terrace with a pergola, or a set-back top floor).
  function whiteBlock(mesh,o) {
    const {x,y,w,d,variant:v=0}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy), r=k=>noise(v,k,613);
    const kind=v%7;
    const floors=[4,6,5,3,7,5,4][kind], fh=[.95,.9,.98,1.05,.88,.95,1.0][kind];
    const walls=[mat([242,240,233],"stucco"),mat([244,238,224],"stucco"),mat([236,236,232],"stucco"),mat([240,232,214],"stucco")];
    const wall=walls[[0,1,2,3,0,2,1][kind]];
    const shutter=[mat([78,118,92]),mat([150,158,162]),mat([96,130,170]),mat([226,226,220]),mat([150,158,162]),mat([78,118,92]),mat([96,130,170])][kind];
    const balconyStyle=["alternate","bands","loggia","none","bands","corner","alternate"][kind];
    const groundStyle=["shops","entrance","pilotis","entrance","shops","entrance","pilotis"][kind];
    const roofStyle=["parapet","terrace","hip","hip","setback","parapet","terrace"][kind];
    const bw=w-.7, bd=d-.8, base=groundStyle==="pilotis"?1.2:.5, h=base+floors*fh, south=bd/2, east=bw/2;
    // Ground floor.
    if(groundStyle==="pilotis") {
      B(0,-bd*.15,.05,bw-.6,bd*.6,base,concreteGrey);
      for(let i=0;i<=3;i++) for(const v2 of [-bd/2+.3,bd/2-.3]) B(-bw/2+.3+i*(bw-.6)/3,v2,.05,.25,.25,base,white);
      B(0,-bd*.15+bd*.3+.01,.3,bw*.4,.05,.8,glass);
    } else {
      B(0,0,.05,bw+.06,bd+.06,base,concreteGrey);
      if(groundStyle==="shops") {
        B(0,south+.04,.05,bw-.4,.05,.42,glass);
        const aw=[awnings[(v+2)%awnings.length],awnings[(v+5)%awnings.length]];
        for(let i=0;i<2;i++) B(-bw/4+i*bw/2,south+.4,.5,bw/2-.3,.7,.06,aw[i]);
      }
    }
    B(0,0,base,bw,bd,h-base,wall);
    // Windows, floor by floor, then balconies.
    const across=Math.max(3,Math.round(bw/(kind===3?.9:1.05))), along=Math.max(2,Math.round(bd/1.2));
    for(let f=0;f<floors;f++) {
      const z=base+f*fh+.2, top=roofStyle==="setback" && f===floors-1;
      for(let i=0;i<across;i++) {
        const u=-bw/2+(i+.5)*bw/across;
        if(top && (i===0 || i===across-1)) continue;
        if(balconyStyle==="loggia" && i%3!==1) {
          B(u,south-.1,z-.12,bw/across-.08,.25,fh-.1,mat([92,96,96]));      // the dark recess
          B(u,south+.02,z-.15,bw/across-.05,.06,.42,wall);                    // its parapet
          continue;
        }
        B(u,south+.02,z,.5,.05,fh*.6,glass);
        if(kind===3 || kind===5) for(const side of [-1,1]) B(u+side*.33,south+.04,z,.14,.04,fh*.6,shutter);
        else B(u,south+.04,z+fh*.6,.56,.08,.1,shutter);
      }
      for(let i=0;i<along;i++) {
        const u=-bd/2+(i+.5)*bd/along;
        B(east+.02,u,z,.05,.5,fh*.6,glass);
        B(east+.04,u,z+fh*.6,.08,.56,.1,shutter);
      }
      if(f===0) continue;
      const slabZ=z-.22;
      if(balconyStyle==="alternate") for(let i=(v+f)%2;i<across;i+=2) {
        const u=-bw/2+(i+.5)*bw/across;
        B(u,south+.3,slabZ,.9,.6,.08,white);
        B(u,south+.58,slabZ+.08,.9,.05,.42,white);
        if(r(20+f*7+i)>.75) B(u-.25,south+.25,slabZ+.08,.3,.22,.25,acWhite);
        if(r(40+f*7+i)>.7) B(u+.25,south+.4,slabZ+.08,.2,.2,.24,leaf[(i+f)%3]);
      } else if(balconyStyle==="bands") {
        B(0,south+.32,slabZ,bw+.1,.64,.08,white);
        B(0,south+.62,slabZ+.08,bw+.1,.05,.38,kind===4?glassRailing:white);
        B(east+.32,0,slabZ,.64,bd*.5,.08,white);
        for(let i=0;i<across;i+=2) if(r(60+f*5+i)>.6) B(-bw/2+(i+.5)*bw/across,south+.5,slabZ+.48,.7,.06,.5,awnings[(v+i+f)%awnings.length]);
      } else if(balconyStyle==="corner") {
        B(east-.7,south+.3,slabZ,1.5,.6,.08,white); B(east+.3,south-.4,slabZ,.6,1.5,.08,white);
        B(east-.7,south+.58,slabZ+.08,1.5,.05,.4,shutter); B(east+.58,south-.4,slabZ+.08,.05,1.5,.4,shutter);
        if(r(80+f)>.5) B(east+.2,south+.2,slabZ+.08,.3,.3,.3,leaf[f%3]);
      }
    }
    // A glazed stair strip on the wider blocks.
    if(bw>6.5) B(-bw*.15,south+.03,base,.6,.05,h-base,paleGlass);
    // The door.
    B(bw*.2,south+.4,1.05+(groundStyle==="pilotis"?.4:0),1.2,.8,.08,white);
    // The roof.
    if(roofStyle==="hip") {
      B(0,0,h,bw+.2,bd+.2,.12,white);
      hipRoof(mesh,cx,cy,h+.12,bw+.5,bd+.5,1.0,tile[v%3]);
      B(bw*.25,-bd*.1,h+.4,.3,.3,.8,wall);
    } else {
      const rw=roofStyle==="setback"?bw-1.9:bw;
      if(roofStyle==="setback") {
        B(0,0,h-fh,bw+.12,bd+.12,.12,white);
        B(0,south+.3-.15,h-fh+.12,bw-.2,.05,.4,glassRailing);
      }
      B(0,0,h,rw+.12,bd+.12,.3,white);
      B(0,0,h+.04,rw-.3,bd-.3,.06,gravel);
      if(roofStyle==="terrace") {
        B(rw*.15,0,h+.1,rw*.5,bd*.6,.04,timber);
        for(const [a,b2] of [[-1,-1],[1,-1],[-1,1],[1,1]]) B(rw*.15+a*rw*.24,b2*bd*.28,h+.1,.08,.08,1.0,timber);
        for(let k=0;k<5;k++) B(rw*.15,-bd*.28+k*bd*.14,h+1.08,rw*.5,.06,.06,timber);
        for(let k=0;k<3;k++) B(-rw*.3+k*.35,bd*.3,h+.1,.3,.3,.3,leaf[k%3]);
      } else {
        B(-rw*.25,-bd*.1,h+.1,1.0,1.0,.75,concreteGrey);
        if(r(3)>.4) for(let k=0;k<2;k++) B(rw*.2+k*.8,bd*.15,h+.1,.7,.45,.4,steel);
      }
      box(mesh,cx+rw*.3,cy-bd*.25,h+.1,.04,.04,1.3,metal);
    }
  }
  const glassRailing=mat([168,198,204]);

  // Lokve and Blatine, east of Koteks: tall pale residential slabs of eight to
  // thirteen floors packed close together, the kind of block the Hajduk crest is
  // painted on, without the crest. Every one differs by variant: its long side
  // runs east-west or north-south with the footprint; its render (white, grey,
  // cream, sand, pale ochre); its balconies (long bands with coloured parapets,
  // deep loggias, ribbon windows only, or balconies that change side floor by
  // floor); a ground floor of shops or open pilotis; a lift tower and aerials on
  // the roof, sometimes a stepped top or a coloured stripe up the stair core.
  function tallSlab(mesh,o) {
    const {x,y,w,d,variant:v=0}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy), r=k=>noise(v,k,727);
    const floors=8+Math.floor(r(1)*6), fh=.86+r(2)*.14, base=.9+r(3)*.5;
    const renderSet=[mat([238,236,228],"stucco"),mat([214,212,204],"stucco"),mat([234,222,196],"stucco"),
      mat([222,208,180],"stucco"),mat([228,214,170],"stucco"),mat([200,200,194],"stucco")];
    const wall=renderSet[Math.floor(r(4)*renderSet.length)], low=concreteGrey;
    const panels=[mat([206,128,70]),mat([142,92,64]),mat([82,124,146]),mat([96,140,120]),mat([196,72,56]),mat([232,232,224]),mat([224,184,84])];
    const panel=panels[Math.floor(r(5)*panels.length)], second=panels[Math.floor(r(6)*panels.length)];
    const style=["bands","loggias","ribbons","swap"][Math.floor(r(7)*4)];
    const bw=w-.6, bd=d-.6, h=base+floors*fh, south=bd/2, east=bw/2, longSouth=bw>=bd;
    // Ground floor: shops behind glass, or pilotis under the slab.
    if(r(8)>.5) {
      B(0,0,.05,bw,bd,base,low);
      B(0,south+.02,.15,bw-.5,.05,base-.35,glass); B(east+.02,0,.15,.05,bd-.5,base-.35,glass);
      B(0,south+.35,base-.25,bw,.7,.08,awnings[v%awnings.length]);
    } else {
      B(-bw*.15,-bd*.15,.05,bw*.55,bd*.55,base,low);
      for(const a of [-1,1]) for(const b of [-1,1]) B(a*(bw/2-.25),b*(bd/2-.25),.05,.3,.3,base,white);
    }
    B(0,0,base,bw,bd,h-base,wall);
    // Every floor: windows on both sunny faces, then the balcony style.
    const nS=Math.max(3,Math.round(bw/1.0)), nE=Math.max(3,Math.round(bd/1.0));
    for(let f=0;f<floors;f++) {
      const z=base+f*fh, wz=z+.25, wh=fh*.5;
      if(style==="ribbons") {
        B(0,south+.02,wz,bw-.3,.05,wh,glass); B(east+.02,0,wz,.05,bd-.3,wh,glass);
        B(0,south+.03,wz+wh,bw,.05,.08,white); B(east+.03,0,wz+wh,.05,bd,.08,white);
        continue;
      }
      for(let i=0;i<nS;i++) B(-bw/2+(i+.5)*bw/nS,south+.02,wz,.42,.05,wh,glass);
      for(let i=0;i<nE;i++) B(east+.02,-bd/2+(i+.5)*bd/nE,wz,.05,.42,wh,glass);
      if(f===0) continue;
      if(style==="bands") {
        // Long balconies on the long face, with coloured parapets.
        if(longSouth) { B(0,south+.3,z,bw,.6,.08,white); B(0,south+.58,z+.08,bw,.05,.4,f%2?panel:second); }
        else { B(east+.3,0,z,.6,bd,.08,white); B(east+.58,0,z+.08,.05,bd,.4,f%2?panel:second); }
      } else if(style==="loggias") {
        // Deep recesses on the long face, alternate bays, with solid fronts.
        const n=longSouth?nS:nE;
        for(let i=(f+v)%2;i<n;i+=2) {
          const u=(longSouth?-bw/2:-bd/2)+(i+.5)*(longSouth?bw:bd)/n;
          if(longSouth) B(u,south+.04,z+.05,.85,.06,.42,panel); else B(east+.04,u,z+.05,.06,.85,.42,panel);
        }
      } else {
        // Balconies that change side from floor to floor.
        const left=f%2===0, u=left?-bw/4:bw/4;
        B(u,south+.3,z,bw/2-.2,.6,.08,white); B(u,south+.58,z+.08,bw/2-.2,.05,.38,panel);
        if(r(30+f)>.6) B(u+.3,south+.35,z+.08,.28,.22,.26,acWhite);
      }
    }
    // A coloured stripe up the stair core on some, and the roof.
    if(r(9)>.55) B(longSouth?bw*.1:east,longSouth?south+.03:bd*.1,base,longSouth?.5:.06,longSouth?.06:.5,h-base,second);
    B(0,0,h,bw+.2,bd+.2,.2,white);
    if(r(10)>.6) B(-bw*.2,-bd*.2,h+.2,bw*.5,bd*.5,fh,wall);
    B(bw*.2,-bd*.15,h+.2,1.2,1.1,.9,low);
    for(let k=0;k<2+Math.floor(r(11)*3);k++) box(mesh,cx-bw*.3+k*.45,cy+bd*.2,h+.2,.04,.04,1.0+k*.25,metal);
    if(r(12)>.5) for(let k=0;k<2;k++) B(-bw*.3+k*.8,bd*.25,h+.2,.7,.45,.35,steel);
  }

  const types={pointTower,galleryBlock,steppedSlab,bolBlock,familyHouse,newBuild,modernChurch,hospital,faculty,gripeFortress,campusGarage,whiteBlock,tallSlab};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  // Placement ---------------------------------------------------------------
  // Each district has a weighted mix of building types. A type also sets its
  // footprint range and the open margin it keeps from its neighbours.
  const sizes={
    pointTower:{w:[5,6],d:[5,6],margin:2},
    galleryBlock:{w:[10,15],d:[4,5],margin:1},
    steppedSlab:{w:[7,9],d:[5,6],margin:1},
    bolBlock:{w:[6,7],d:[5,6],margin:1},
    familyHouse:{w:[4,5],d:[4,5],margin:1},
    newBuild:{w:[6,7],d:[5,6],margin:1},
    tallSlab:{w:[5,8],d:[5,7],margin:1}
  };
  const mixes={
    visoka:[["pointTower",4],["galleryBlock",3],["familyHouse",3]],
    kopilica:[["bolBlock",3],["galleryBlock",2],["familyHouse",3],["pointTower",1]],
    smrdecac:[["galleryBlock",3],["pointTower",3],["steppedSlab",3],["familyHouse",2]],
    // Lokve and Blatine are packed with tall slabs, a few towers and older tiled blocks between them.
    lokve:[["tallSlab",7],["pointTower",2],["bolBlock",2],["familyHouse",1]],
    lokveSlabs:[["tallSlab",1]],
    split3:[["galleryBlock",5],["steppedSlab",3],["pointTower",2],["newBuild",1]],
    coast:[["familyHouse",6],["newBuild",3],["bolBlock",1]],
    solin:[["familyHouse",6],["bolBlock",3],["galleryBlock",1],["newBuild",1]],
    solinNorth:[["familyHouse",8],["bolBlock",1],["newBuild",1]],
    village:[["familyHouse",1]]
  };
  function zone(x,y) {
    if(y>=44) return "coast";
    if(y>=14) return x<200?"lokve":"split3";
    if(y>=-38) return x>=230?"smrdecac":"lokve";
    return x>=193?"visoka":"kopilica";
  }
  function pick(mix,n) {
    const total=mix.reduce((s,[,k])=>s+k,0);
    let t=n*total;
    for(const [type,k] of mix) { if(t<k) return type; t-=k; }
    return mix[mix.length-1][0];
  }
  // Where the planner works: the east of the city outside the old town, the
  // campus core and Split 3's named landmarks. Coordinates are [west,north,east,south).
  // South of Gripe, west of the x = 156 road, is Lučac (lucac.js).
  const regions=[[156,-101,263,59],[150,-101,156,0],[118,-62,150,-4]];
  const campusCore=[203,-38,227,46];
  // Keep a strip open to the east edge of the map. templates/split-dyers-court.patch
  // (and any future eastward district) joins the street grid through it.
  const eastSeam=[256,18,264,38];
  // The block west of the campus is laid out by hand in city-plan.js.
  const westCourt=[155,-38,196,9];

  // The landmarks this district always has.
  const landmarks=[
    // Hotel Park stands west of it, across the lane at x 187.
    {type:"hospital",x:189,y:35,w:14,d:8,forecourt:[189,43,13,1],
      site:{name:"KBC Firule",title:"KBC Firule · Clinical hospital",approach:[192,43],bounds:[188,35,204,44]}},
    {type:"faculty",x:209,y:-58,w:9,d:5,forecourt:[210,-53,7,2],
      site:{name:"Ekonomski fakultet",title:"Ekonomski fakultet · Faculty of Economics",approach:[213,-52],bounds:[207,-60,220,-50]}},
    {type:"modernChurch",x:236,y:2,w:6,d:8,variant:0},
    // Lokve's co-cathedral of St Peter, north-east of Koteks and the Gripe hall.
    {type:"modernChurch",x:155,y:-31,w:6,d:8,variant:1}
  ];
  const sites=landmarks.filter(l=>l.site).map(l=>l.site);

  // Pack buildings into open ground. For each anchor tile (a sparse, noise-chosen
  // subset) pick a type from the district mix, size it, and place it only when
  // the footprint plus its margin is open lawn or paving outside every named site.
  //   regions  [[west,north,east,south),...]   zoneOf(x,y) -> key of `mixes`
  //   avoid    rectangles to leave empty        anchor  share of tiles tried
  function pack({place,clear},regions,zoneOf,{avoid=[],anchor=.34,passes=[0,1]}={}) {
    const inside=(x,y,w,d,[l,t,r,b])=>x<r && x+w>l && y<b && y+d>t;
    const placed=[], large=new Set(["pointTower","galleryBlock","steppedSlab","newBuild","tallSlab"]);
    // Pass 0 places only the large buildings, so the small houses of pass 1
    // fill the gaps instead of taking every block corner first.
    for(const pass of passes) for(const [west,north,east,south] of regions) {
      for(let y=north;y<south;y++) for(let x=west;x<east;x++) {
        if(noise(x,y,401+pass)>anchor) continue;
        const kind=zoneOf(x,y), mix=mixes[kind];
        if(!mix) continue;
        const first=pick(mix,noise(x,y,409+pass));
        if(pass===0 && !large.has(first)) continue;
        // Lokve packs its gaps with more slabs before it falls back to small blocks.
        const fallbacks=kind==="lokve"?[first,"tallSlab","bolBlock"]:[first,"bolBlock","familyHouse"];
        for(const type of pass===0?[first]:fallbacks) {
          if(!mix.some(([t])=>t===type) && type!=="familyHouse") continue;
          const s=sizes[type];
          const w=s.w[0]+Math.floor(noise(x,y,419)*(s.w[1]-s.w[0]+1));
          const d=s.d[0]+Math.floor(noise(x,y,421)*(s.d[1]-s.d[0]+1));
          const m=s.margin;
          if(x+w>east || y+d>south) continue;
          if(avoid.some(rect=>inside(x-m,y-m,w+2*m,d+2*m,rect))) continue;
          if(!clear(x-m,y-m,w+2*m,d+2*m)) continue;
          place(type,x,y,w,d,"h",Math.floor(noise(x,y,431)*997));
          placed.push({type,x,y,w,d,kind});
          break;
        }
      }
    }
    return placed;
  }

  function plots({fill,place,tile,clear}) {
    // Between the blocks the ground is lawn, not the old town's paving.
    for(const [west,north,east,south] of regions) for(let y=north;y<Math.min(south,44);y++)
      for(let x=west;x<east;x++) {
        if(x>=campusCore[0] && x<campusCore[2] && y>=campusCore[1] && y<campusCore[3]) continue;
        if(tile(x,y)==="p") fill(x,y,1,1,"g");
      }
    const lot="pgqkbe";
    for(const l of landmarks) {
      // A landmark claims its lot. It must not sit on a road or another building.
      let ok=true;
      for(let j=l.y;j<l.y+l.d;j++) for(let i=l.x;i<l.x+l.w;i++) if(!lot.includes(tile(i,j))) ok=false;
      if(!ok) continue; // The checker reports any landmark left out here.
      place(l.type,l.x,l.y,l.w,l.d,"h",l.variant||0);
      l.placed=true;
      if(l.forecourt) fill(...l.forecourt,"q");
    }
    // Towers and slabs first, then courts, car parks and playgrounds, then the
    // smaller blocks and houses in whatever space is left.
    // Lokve and Blatine first: tall slabs packed close on every open lawn, as in
    // the real neighbourhood east of Koteks; the rest of the planner fills what is left.
    const lokve=(x,y)=>zone(x,y)==="lokve"?"lokveSlabs":null;
    const placed=pack({place,clear},[[146,-40,204,34]],lokve,{avoid:[campusCore,eastSeam,westCourt],passes:[0],anchor:.5});
    placed.push(...pack({place,clear},regions,zone,{avoid:[campusCore,eastSeam,westCourt],passes:[0],anchor:.16}));
    for(const [west,north,east,south] of regions) for(let y=north;y<south-5;y+=2) for(let x=west;x<east;x+=2) {
      const n=noise(x,y,451);
      if(n>.07) continue;
      const k=noise(y,x,452);
      if([eastSeam,westCourt].some(([l,t,r,b])=>x+10>l && x<r && y+7>t && y<b)) continue;
      if(k<.3 && clear(x,y,7,4)) {
        fill(x,y,7,4,"q"); place("basketCourt",x,y,7,4,null,Math.floor(k*30)); fill(x,y+1,1,2,"m"); fill(x+6,y+1,1,2,"m");
      } else if(k<.5 && clear(x,y,8,5)) {
        fill(x,y,8,5,"q"); place("footCage",x,y,8,5,null); for(const [u,j] of [[0,0],[7,0],[0,4],[7,4]]) fill(x+u,y+j,1,1,"m");
      } else if(k<.8 && clear(x-1,y-1,10,5)) {
        fill(x,y,8,3,"v"); place("parkingLot",x,y,8,3,null);
        for(let i=0;i<8;i+=2) if(noise(x+i,y,453)>.3) place("parkedCar",x+i,y,1,2,"m",Math.floor(noise(x+i,y,454)*40));
      } else if(clear(x-1,y-1,6,5)) place("playground",x,y,4,3,"m",Math.floor(k*20));
    }
    placed.push(...pack({place,clear},regions,zone,{avoid:[campusCore,eastSeam,westCourt],passes:[1]}));
    return placed;
  }
  return {draw,plots,pack,sites,landmarks,zone,eastSeam,westCourt,gripeTrace,types:Object.keys(types)};
})();
