"use strict";

// Koteks, the Gripe sports and shopping centre, and the apartment slab with the
// Hajduk crest on its end wall, both north of Tvrđava Gripe. Built from
// photographs: a white hall under a folded concrete roof with a dark glazed
// gable, flagpoles and wide stone steps; a stepped commercial building with
// planter terraces, a KOTEKS sign and a stair down one end; a round white
// pavilion with its café; a football pitch with floodlights; and a tall pale
// slab whose south end wall carries the blue-ringed red and white crest with
// HAJDUK SPLIT, painted nearly as wide as the wall.
//
// draw(mesh,o) returns true when it drew one of the types below. Each uses the
// usual place() rectangle (x,y = north-west tile, w×d tiles, "h" footprint).
// The camera sees only south (+y), east (+x) and top faces, so the detail goes
// there. Bright parts (crest, white roofs, signs) pass a light factor so the
// sun shadow on the walls does not grey them out.
const Koteks=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  // Roof facets and concrete.
  const roofA=mat([250,249,244],"stucco"), roofB=mat([228,231,233],"stucco"), roofC=mat([205,210,216],"stucco");
  const fascia=mat([236,234,226],"stucco"), slab=mat([244,242,234],"stucco"), concrete=mat([200,196,186],"stucco");
  const ribs=mat([186,192,200],"stucco"), glass=mat([38,52,64]), glassBand=mat([110,134,150]), mullion=mat([26,30,34]), rail=mat([48,52,56]);
  const steps=mat([204,196,178],"ashlar"), riser=mat([172,166,150],"ashlar"), paving=mat([206,202,190],"pavers");
  const planter=mat([226,222,210],"stucco"), shrub=[mat([86,138,70]),mat([62,118,58]),mat([116,160,84])];
  const awning=mat([226,118,44]), awningRed=mat([208,56,44]), sign=mat([30,56,120]);
  const parasol=[mat([246,240,224]),mat([226,118,44]),mat([76,150,120]),mat([208,56,44])];
  const trunk=mat([110,80,56]), crown=[mat([74,128,66]),mat([92,146,76])];
  const flagRed=mat([200,32,40]), flagWhite=mat([248,246,240]), flagBlue=mat([30,70,160]), pole=mat([188,190,192]);
  // The pitch.
  const turfA=mat([70,150,66]), turfB=mat([86,166,78]), chalk=mat([250,250,246]), track=mat([196,98,70]);
  // The apartment slab.
  const wall=mat([238,236,228],"stucco"), wallLow=mat([204,200,190],"stucco"), band=mat([222,220,212],"stucco");
  const window=mat([70,88,104]), blueRing=mat([18,66,172]), crestRed=mat([214,30,46]), crestWhite=mat([255,255,252]), crestRedDark=mat([150,18,32]), navy=mat([10,36,110]);

  // Both winding orders: surface() keeps only the one facing the camera.
  function panel(mesh,points,m,light=1) { surface(mesh,points,m,light); surface(mesh,[...points].reverse(),m,light); }
  const blocks=(mesh,cx,cy)=>(dx,dy,z,w,d,h,m,light=1)=>box(mesh,cx+dx,cy+dy,z,w,d,h,m,light);

  // A 3×5 pixel font for the KOTEKS sign and the crest lettering.
  const letters={
    H:["101","101","111","101","101"], A:["010","101","111","101","101"], J:["001","001","001","101","010"],
    D:["110","101","101","101","110"], U:["101","101","101","101","111"], K:["101","101","110","101","101"],
    S:["011","100","010","001","110"], P:["110","101","110","100","100"], L:["100","100","100","100","111"],
    I:["111","010","010","010","111"], T:["111","010","010","010","010"], O:["111","101","101","101","111"],
    E:["111","100","110","100","111"], X:["101","101","010","101","101"]
  };
  // Pixel text on a south-facing wall (plane "south": letters run along x at
  // y=at) or an east-facing wall (letters run along y at x=at), bottom at z.
  function pixelText(mesh,cx,cy,word,{plane="south",at=0,mid=0,z=0,px=.12,m=crestWhite,light=2,depth=.08}={}) {
    const pitch=3*px+px*.8, total=word.length*pitch-px*.8;
    [...word].forEach((ch,k)=>{
      const glyph=letters[ch]; if(!glyph) return;
      const c0=mid-total/2+k*pitch;
      glyph.forEach((row,j)=>{
        for(let i=0;i<3;i++) if(row[i]==="1") {
          const h=c0+i*px+px/2, zz=z+(4-j)*px;
          if(plane==="south") box(mesh,cx+h,cy+at,zz,px,depth,px,m,light);
          else box(mesh,cx+at,cy+h,zz,depth,px,px,m,light);
        }
      });
    });
  }
  // A small round tree: trunk and a crown.
  function tree(mesh,x,y,s=1,v=0) {
    box(mesh,x,y,.1,.14*s,.14*s,.9*s,trunk);
    lathe(mesh,x,y,.7*s,[[0,.22*s],[.35*s,.55*s],[.8*s,.45*s],[1.05*s,.1*s]],8,crown[v%2]);
  }
  // A flagpole with a tricolour flying east.
  function flag(mesh,x,y,h=3.6) {
    box(mesh,x,y,.1,.06,.06,h,pole);
    for(let i=0;i<3;i++) {
      const z=h-.28*(i+1), m=[flagRed,flagWhite,flagBlue][i];
      panel(mesh,[[x,y,z],[x+.75,y+.1,z-.04],[x+.75,y+.1,z+.24],[x,y,z+.28]],m);
    }
  }

  // Stepped terraces: four tiers, tallest at the back, each with a white lip,
  // a dark glass ribbon, a planter trough with a hedge and trailing leaves,
  // a railing, and a KOTEKS sign over the entrance; a stair bank at the east
  // end, the pavilion on the roof, tables and parasols on the lowest terrace.
  function koteksTerraces(mesh,o) {
    const {x,y,w,d,variant:v=0}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy), r=k=>noise(v,k,311);
    const bw=w-1.4, north=-d/2+.35, depth=d-1.0, tiers=4, fh=1.12, setback=(depth-2.4)/(tiers-1), left=-bw/2;
    B(0,0,.02,w-.3,d-.3,.08,paving);
    for(let i=0;i<tiers;i++) {
      const run=depth-(tiers-1-i)*setback, top=.1+(i+1)*fh, edgeY=north+run;
      B(0,north+run/2,.1,bw,run,(i+1)*fh,i%2?wall:band);
      // The paved roof of the tier below shows as a light strip in front of this one.
      if(i<tiers-1) B(0,edgeY+setback/2+.1,.1+(i+1)*fh,bw-.2,setback-.2,.04,paving);
      // Dark glass ribbon with a lighter reflection and mullions, then the white lip and the planter.
      B(0,edgeY+.01,top-fh+.22,bw-.6,.06,.62,glass);
      B(0,edgeY+.02,top-fh+.58,bw-.6,.05,.1,glassBand);
      for(let k=0;k<=7;k++) B(-bw/2+.4+k*(bw-.8)/7,edgeY+.03,top-fh+.22,.07,.06,.62,mullion);
      B(0,edgeY+.16,top-.3,bw+.1,.34,.3,fascia,1.3);
      B(0,edgeY+.28,top,bw,.38,.28,planter,1.2);
      B(0,edgeY+.28,top+.28,bw-.15,.32,.2,shrub[(v+i)%3]);
      for(let k=0;k<9;k++) {
        const u=-bw/2+.3+k*(bw-.6)/8;
        if(r(10+i*9+k)>.35) B(u,edgeY+.46,top-.12,.34,.1,.34,shrub[(k+i)%3]);
        if(r(70+i*9+k)>.6) B(u,edgeY+.28,top+.46,.28,.28,.24,shrub[(k+i+1)%3]);
      }
      for(let k=0;k<7;k++) B(-bw/2+.4+k*(bw-.8)/6,edgeY+.46,top+.3,.06,.06,.45,rail);
      B(0,edgeY+.46,top+.72,bw-.2,.05,.05,rail);
      // The east end of each tier: glazing in the end wall.
      B(bw/2+.02,north+run/2,top-fh+.22,.06,run*.6,.62,glass);
    }
    const topZ=.1+tiers*fh;
    // The pavilion on the roof with its window, and a lift housing.
    B(left+2.8,north+1.7,topZ,4.6,2.8,1.9,slab,1.3);
    B(left+2.8,north+3.12,topZ+.6,1.9,.06,.9,glass);
    B(left+2.8,north+1.7,topZ+1.9,4.8,3.0,.12,fascia,1.3);
    B(left+7.2,north+1.4,topZ,1.6,1.6,1.1,concrete);
    for(let k=0;k<3;k++) box(mesh,cx+left+1.6+k*1.3,cy+north+.8,topZ+2.02,.05,.05,1.1,pole);
    // The KOTEKS sign on a dark plaque over the entrance of the lowest tier.
    const entranceX=bw*.2, lowY=north+depth;
    B(entranceX,lowY+.05,fh+.4,4.6,.12,1.05,sign,1.4);
    pixelText(mesh,cx,cy,"KOTEKS",{plane:"south",at:lowY+.16,mid:entranceX,z:fh+.72,px:.13,light:2.2});
    B(entranceX,lowY+.7,fh+.02,4.6,1.5,.12,awning,1.2);
    for(const u of [-2.0,2.0]) B(entranceX+u,lowY+1.35,.1,.08,.08,fh-.1,rail);
    // The stair bank down the east end, with a handrail on each side.
    for(let k=0;k<8;k++) B(bw/2+.7,lowY-.8-k*.9+.4,.1,1.3,.9,.18+k*.15,k%2?steps:riser);
    for(const s of [-.7,.7]) B(bw/2+.7+s,lowY-3.5,.4,.05,7,.05,rail);
    // Tables, parasols and small trees on the lowest terrace.
    for(let k=0;k<5;k++) {
      const px=-bw/2+1.2+k*(bw-2.2)/4, py=lowY+.55+(k%2)*.35;
      B(px,py,.1,.06,.06,.85,rail);
      lathe(mesh,cx+px,cy+py,.95,[[0,.46],[.1,.44],[.18,.05]],8,parasol[(v+k)%4]);
      B(px,py+.4,.1,.5,.4,.12,paving);
    }
    tree(mesh,cx+bw/2+2.3,cy+lowY-.4,1.2,1);
    tree(mesh,cx-bw/2-.8,cy+lowY+.3,1,0);
  }

  // The hall: a dark glazed body under a faceted white roof that folds up
  // from deep eaves to a ridge, a glazed east gable with its ribbed dark
  // strip, a lower foyer with a canopy and the Koteks flags, and wide stone
  // steps rising to it from the south.
  function koteksHall(mesh,o) {
    const {x,y,w,d,variant:v=0}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const west=cx-w/2+.5, east=cx+w/2-.5, north=cy-d/2+.4, stepsDepth=3.0, south=cy+d/2-stepsDepth;
    const bodyH=2.5, ridgeY=north+(south-north)*.3, mid=(north+south)/2;
    B(0,mid-cy,.02,w-.4,south-north+.4,.1,concrete);
    // Dark glazed body: bays of glass between white piers, a pale reflection band, a balcony rail.
    B(0,mid-cy,.12,w-1,south-north,bodyH,glass);
    for(let k=0;k<=6;k++) B(-(w-1.4)/2+k*(w-1.4)/6,south-cy+.04,.12,.45,.2,bodyH,slab,1.4);
    B(0,south-cy+.05,1.35,w-1,.07,.14,glassBand);
    B(0,south-cy+.07,2.0,w-.8,.22,.1,fascia,1.4);
    for(let k=0;k<22;k++) B(-(w-1.2)/2+k*(w-1.2)/21,south-cy+.3,2.1,.05,.05,.4,rail);
    B(0,south-cy+.3,2.5,w-1.2,.05,.05,rail);
    // The folded roof: three facets, each with its own pitch, tone and deep eaves.
    const eaveY=south+.9, zEave=bodyH+.3, span=east-west, ridgeZ=[5.4,4.7,4.0,3.5];
    const cuts=[west-.4,west+span*.38,west+span*.7,east+.6];
    for(let i=0;i<3;i++) {
      const x0=cuts[i], x1=cuts[i+1], set=i*.35, zi=zEave+.12*i;
      panel(mesh,[[x0,eaveY-set,zi],[x1,eaveY-set,zi-.08*(i>0)],[x1,ridgeY,ridgeZ[i+1]],[x0,ridgeY,ridgeZ[i]]],[roofA,roofB,roofC][i],1.25);
      // Fascia along the eave and a ridge cap on each facet; ribs run down the slope.
      box(mesh,(x0+x1)/2,eaveY-set+.05,zi-.12,x1-x0,.16,.2,fascia,1.4);
      box(mesh,(x0+x1)/2,ridgeY,(ridgeZ[i]+ridgeZ[i+1])/2-.06,x1-x0,.12,.12,fascia,1.4);
      const ribCount=Math.round((x1-x0)/1.4);
      for(let k=1;k<ribCount;k++) {
        const xr=x0+k*(x1-x0)/ribCount, zr=ridgeZ[i]+(ridgeZ[i+1]-ridgeZ[i])*k/ribCount;
        panel(mesh,[[xr-.03,eaveY-set,zi+.02],[xr+.03,eaveY-set,zi+.02],[xr+.03,ridgeY,zr+.02],[xr-.03,ridgeY,zr+.02]],ribs);
      }
    }
    // A long skylight in the middle facet.
    panel(mesh,[[cuts[1]+.6,eaveY-.35-1.0,zEave+.2],[cuts[2]-.6,eaveY-.35-1.0,zEave+.18],[cuts[2]-.6,ridgeY+.8,ridgeZ[2]-.4],[cuts[1]+.6,ridgeY+.8,ridgeZ[1]-.3]],glass,1.1);
    // The north slope closes the form (hidden from the camera).
    panel(mesh,[[west-.4,ridgeY,ridgeZ[0]],[east+.6,ridgeY,ridgeZ[3]],[east+.6,north-.2,zEave-.2],[west-.4,north-.2,zEave+.2]],roofC);
    // The glazed east gable: a dark trapezoid under the overhang with ribbed bands, framed in white.
    panel(mesh,[[east+.02,south,.12],[east+.02,north,.12],[east+.02,north,bodyH+.55],[east+.02,south,zEave+.05]],glass);
    for(let k=0;k<4;k++) panel(mesh,[[east+.04,south,.5+k*.55],[east+.04,north,.5+k*.55],[east+.04,north,.58+k*.55],[east+.04,south,.58+k*.55]],glassBand);
    B(east-cx+.04,mid-cy,bodyH+.5,.16,south-north,.18,fascia,1.4);
    for(const e of [south,north]) B(east-cx+.04,e-cy,.12,.16,.3,bodyH+.55,slab,1.4);
    // The tall plain core at the back and the roof plant, with dark vents on the east face.
    B(-w/2+1.7,north-cy+.9,.1,2.6,1.7,3.8,slab,1.3);
    for(const u of [-.9,.4,1.7]) B(east-cx+.06,mid-cy+u*1.1,zEave+.1,.12,.6,.5,mullion);
    // Foyer wing at the south-west with a canopy on slender columns, a sign strip and the flags.
    const fx=-w/2+3.4, fy=south-cy+.3;
    B(fx,fy,.12,6,2.4,1.8,slab,1.3);
    B(fx,fy+1.7,1.85,6.6,1.9,.24,fascia,1.45);
    B(fx,fy+1.75,1.4,3.6,.08,.5,sign,1.5);
    pixelText(mesh,cx,cy,"KOTEKS",{plane:"south",at:fy+1.82,mid:fx,z:1.46,px:.085,light:2.2});
    for(let k=0;k<4;k++) lathe(mesh,x+1.0+k*1.9,south+2.55,.12,[[0,.16],[1.55,.13],[1.7,.22]],8,slab);
    for(let k=0;k<3;k++) flag(mesh,x+1.2+k*.75,south+3.0,3.4);
    // Wide stone steps rising to the foyer and the glazed face; planter walls with trees beside them.
    for(let t=0;t<9;t++) {
      const sy=south+stepsDepth-.3-t*.33;
      B(w*.12,sy-cy,.02,w*.64,.36,.14+t*.17,t%2?steps:riser,1.15);
    }
    B(w/2-1.5,south-cy+1.5,.02,2.6,.55,.65,planter);
    B(w/2-1.5,south-cy+1.5,.67,2.0,.45,.4,shrub[v%3]);
    tree(mesh,x+w-1.2,south+stepsDepth-.8,1.3,0);
  }

  // The round pavilion: a white drum with a smooth curved wall grooved in
  // vertical panels, a tall glazed slot, a flat roof with a raised rim and
  // plant, and a low café wing under orange and red awnings with tables.
  function koteksPavilion(mesh,o) {
    const {x,y,w,d,variant:v=0}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const rx=Math.min(2.5,w/2-.6), ox=-w/2+rx+.3, oy=-d/2+rx*1.05+.3, H=2.9;
    B(0,0,.02,w-.2,d-.2,.06,paving);
    lathe(mesh,cx+ox,cy+oy,.06,[[0,rx*.97],[H,rx*.97],[H+.14,rx*1.04],[H+.32,rx*.92]],20,slab,0,1.05);
    lathe(mesh,cx+ox,cy+oy,H+.32,[[0,rx*.62],[.01,rx*.62]],14,roofB,0,1.05);
    // Vertical grooves round the curved wall, a band of glass and the roof plant.
    for(let k=0;k<14;k++) {
      const a=k*Math.PI*2/14, gx=ox+Math.cos(a)*rx*.99, gy=oy+Math.sin(a)*rx*1.04;
      if(Math.cos(a)>-.35 || Math.sin(a)>-.1) B(gx,gy,.3,.07,.07,H-.4,concrete);
    }
    B(ox+rx*.6,oy+rx*.66,.35,.1,1.0,2.0,glass);
    B(ox+rx*.6,oy+rx*.66,1.2,.12,1.1,.08,glassBand);
    B(ox-.4,oy-.2,H+.32,1.6,1.2,.7,slab,1.3);
    B(ox+.6,oy-.7,H+.32,.7,.7,1.0,concrete);
    // The café wing to the east: windows, awnings, tables and parasols.
    const wx=ox+rx+1.4, wy=oy+rx*.35;
    B(wx,wy,.06,2.8,2.6,1.6,wallLow);
    B(wx,wy+1.3+.02,.5,2.4,.06,.8,glass);
    B(wx,wy+1.7,1.05,3.2,1.1,.1,awningRed,1.3);
    B(wx+1.5,wy,1.05,1.0,2.4,.1,awning,1.3);
    B(wx,wy,1.66,3.0,2.8,.12,fascia,1.3);
    for(let k=0;k<3;k++) {
      const px=wx-1.0+k*1.0, py=wy+2.15;
      B(px,py,.06,.06,.06,.95,rail);
      lathe(mesh,cx+px,cy+py,1.0,[[0,.42],[.1,.4],[.17,.05]],8,parasol[(v+k)%4]);
    }
    tree(mesh,cx-w/2+.5,cy+d/2-.6,1,1);
  }

  // The football pitch with its floodlights: two tones of mown stripes, white
  // lines, centre circle, penalty boxes and goals, a bank and a bench.
  function koteksPitch(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const pw=w-1.2, pd=d-1.2;
    B(0,0,.02,w-.2,d-.2,.06,track);
    for(let k=0;k<8;k++) B(-pw/2+(k+.5)*pw/8,0,.08,pw/8,pd,.05,k%2?turfA:turfB);
    const line=(dx,dy,ww,dd)=>B(dx,dy,.13,ww,dd,.02,chalk,1.6);
    line(0,-pd/2+.05,pw,.08); line(0,pd/2-.05,pw,.08); line(-pw/2+.05,0,.08,pd); line(pw/2-.05,0,.08,pd); line(0,0,.08,pd);
    for(const s of [-1,1]) {
      line(s*(pw/2-1.1),0,.08,pd*.46); line(s*(pw/2-.55),-pd*.23,1.1,.08); line(s*(pw/2-.55),pd*.23,1.1,.08);
      B(s*(pw/2+.02),0,.1,.08,pd*.2,.7,chalk,1.6);
    }
    for(let k=0;k<16;k++) { const a=k*Math.PI/8; B(Math.cos(a)*pd*.18,Math.sin(a)*pd*.18,.13,.2,.08,.02,chalk,1.6); }
    for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      B(sx*(w/2-.1),sy*(d/2-.1),.1,.1,.1,3.8,pole);
      B(sx*(w/2-.1),sy*(d/2-.1),3.8,.5,.4,.25,mullion);
    }
    B(0,d/2-.1,.1,pw*.5,.35,.35,steps);
  }

  // The apartment slab: nine storeys, pale, with horizontal bands of window
  // and balcony on the long east face and, on the south end wall, the Hajduk
  // crest painted almost as wide as the wall: a blue ring lettered HAJDUK on
  // top and SPLIT underneath round a red and white chequerboard.
  function hajdukBlock(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, B=blocks(mesh,cx,cy);
    const floors=9, fh=1.05, bw=w-.5, bd=d-.5, h=floors*fh+.3, south=bd/2, east=bw/2;
    B(0,0,.05,bw,bd,h,wall);
    B(0,0,.05,bw+.06,bd+.06,fh*1.2,wallLow);
    B(0,0,h+.05,bw+.4,bd+.4,.2,fascia,1.3);
    // The long east face: a balcony band and a ribbon of windows on every storey, a stair-core strip.
    for(let f=0;f<floors;f++) {
      const z=.05+f*fh;
      if(f>0) B(east+.2,0,z,.45,bd-.3,.1,band,1.2);
      for(let k=0;k<7;k++) B(east+.02,-bd/2+.9+k*(bd-1.8)/6,z+.36,.05,.55,.5,window);
    }
    B(east+.03,south-.7,.05+fh,.06,.55,h-fh-.3,glassBand);
    // The south end wall: plain and bright, with shops at the foot.
    for(let k=0;k<3;k++) B(-bw/2+1.4+k*2.5,south+.02,.3,1.6,.05,.75,window);
    B(0,south+.2,fh*1.2,bw,.3,.08,fascia,1.4);
    // The crest, painted nearly as wide as the wall, on the south face, a hand's breadth proud.
    const R=Math.min(bw/2-.2,3.1), midZ=.05+h*.55, plane=south+.06;
    const disc=(rad,off,m)=>{
      const n=32;
      for(let i=0;i<n;i++) {
        const a=i*Math.PI*2/n, b=(i+1)*Math.PI*2/n;
        // A triangle has a repeated vertex, so reversing the list would collapse its normal:
        // give each winding explicitly.
        const c=[cx,cy+plane+off,midZ], A=[cx+Math.cos(a)*rad,cy+plane+off,midZ+Math.sin(a)*rad], Bp=[cx+Math.cos(b)*rad,cy+plane+off,midZ+Math.sin(b)*rad];
        surface(mesh,[c,A,Bp,Bp],m,2.1);
        surface(mesh,[c,Bp,A,A],m,2.1);
      }
    };
    // Layers from the outside in: a white edge so the crest stands off the wall, the blue ring, a thin navy
    // line, the white field and the red and white chequerboard.
    const inner=R*.72;
    disc(R*1.05,.01,crestWhite);
    disc(R,.03,blueRing);
    disc(inner*1.04,.06,navy);
    disc(inner,.08,crestWhite);
    // Chequerboard: 5×5 squares, the corner squares cut by the circle, each red square edged in a darker red.
    const sq=inner*2/5;
    for(let i=0;i<5;i++) for(let j=0;j<5;j++) {
      const dx=(i-2)*sq, dz=(j-2)*sq;
      if(Math.hypot(Math.abs(dx)+sq*.5,Math.abs(dz)+sq*.5)>inner*1.12 || (i+j)%2) continue;
      box(mesh,cx+dx,cy+plane+.17,midZ+dz-sq/2,sq*.98,.12,sq*.98,crestRedDark,2.0);
      box(mesh,cx+dx,cy+plane+.24,midZ+dz-sq/2+sq*.06,sq*.86,.06,sq*.86,crestRed,2.2);
    }
    // The ring carries stylised white marks round the top and bottom, not words, and a white diamond at
    // each side. Their size follows the width of the ring.
    const ringW=R-inner, ringMid=(R+inner)/2, mark=ringW*.36;
    for(const half of [1,-1]) for(let k=-5;k<=5;k++) {
      const ang=Math.PI/2+half*0+k*.17*half, ax=Math.cos(ang)*ringMid, az=half*Math.sin(Math.abs(ang))*ringMid;
      if(k%3===0 && Math.abs(k)<5) continue;
      box(mesh,cx+ax,cy+plane+.2,midZ+az-mark*.6,mark*.8,.12,mark*1.2,crestWhite,2.3);
    }
    for(const side of [-1,1]) for(const [dx,dz,k] of [[0,0,1],[.5,0,.6],[-.5,0,.6],[0,.5,.6],[0,-.5,.6]])
      box(mesh,cx+side*ringMid+dx*mark*k,cy+plane+.2,midZ+dz*mark*1.6-mark*.8*k,mark*k*1.6,.12,mark*k*1.6,crestWhite,2.3);
    // Roof: lift housing, antennas.
    B(-bw*.2,0,h+.25,2.0,1.8,1.0,concrete);
    B(bw*.25,-bd*.15,h+.25,1.0,1.0,1.6,wallLow);
    for(let k=0;k<3;k++) box(mesh,cx+bw*.1+k*.5,cy-bd*.3,h+.25,.04,.04,1.6+k*.3,pole);
  }

  const types={koteksTerraces,koteksHall,koteksPavilion,koteksPitch,hajdukBlock};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  return {draw,types};
})();
