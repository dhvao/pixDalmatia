"use strict";

// Bačvice and Ovčice, built from photographs taken across the bay: a crescent of
// sand with red parasols and shallow water full of bathers and picigin players, a
// stone quay on the west arm, the stepped bathing pavilion on the east one, and
// above the road a row of buildings among pines — the red house, a white balcony
// block, a glazed office block and old villas under tile roofs.
//
// draw(mesh,o) returns true when it drew one of the types below. Buildings use
// the usual place() rectangle. The people, the surf and the pebbles are scenery
// with no collision. The camera sees only south (+y), east (+x) and top faces.
const Bacvice=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const water=color=>({color,texture:"adriatic"});
  const white=mat([240,237,228],"stucco"), cream=mat([228,212,176],"stucco"), ochre=mat([212,164,100],"stucco");
  const tan=mat([190,162,128],"ashlar"), red=mat([190,70,50],"stucco"), redDark=mat([156,52,40],"stucco");
  const greyWall=mat([168,172,172],"stucco"), concrete=mat([206,200,186],"stucco");
  const stone=mat([196,184,158],"ashlar"), tile=[mat([190,98,64],"pantile"),mat([170,82,54],"pantile"),mat([204,116,76],"pantile")];
  const glass=mat([46,66,84]), glassLight=mat([112,142,160]), iron=mat([52,56,60]), shutter=mat([62,106,86]);
  const wood=mat([150,112,76]), trunk=mat([112,84,60]), pole=mat([222,222,216]);
  const feather=[mat([134,146,84]),mat([164,146,86]),mat([106,128,76]),mat([150,160,96])];
  const leaf=[mat([88,134,68]),mat([62,112,60])];
  const canopy=[mat([218,48,40]),mat([192,34,34])], lounger=mat([236,238,236]);
  const skin=[mat([222,168,126]),mat([196,138,98]),mat([164,108,76])], hair=[mat([58,42,32]),mat([122,86,48]),mat([196,164,104]),mat([40,40,44])];
  const cloth=[mat([210,48,46]),mat([36,96,178]),mat([244,206,64]),mat([34,150,130]),mat([238,240,236]),mat([38,40,50]),mat([226,112,150]),mat([232,130,44])];
  const foam=water([226,240,236]), shoal=[water([150,176,150]),water([104,170,158]),water([76,157,160])];
  const pebble=[mat([214,208,194]),mat([176,170,160]),mat([236,230,216]),mat([158,148,134])];

  // A triangle carries four corners and both windings, so one of them faces up.
  function tri(mesh,a,b,c,material) {
    surface(mesh,[a,b,c,c],material); surface(mesh,[a,c,b,b],material);
  }
  function quad(mesh,x,y,z,w,d,material) {
    surface(mesh,[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],material);
  }
  // Tiled hip roof with its ridge along the longer side.
  function hip(mesh,cx,cy,z,w,d,height,material) {
    const a=[cx-w/2,cy-d/2,z], b=[cx+w/2,cy-d/2,z], c=[cx+w/2,cy+d/2,z], e=[cx-w/2,cy+d/2,z];
    if(w>=d) {
      const l=[cx-(w-d)/2,cy,z+height], r=[cx+(w-d)/2,cy,z+height];
      surface(mesh,[e,l,r,c],material); surface(mesh,[b,r,l,a],tile[1]);
      tri(mesh,c,b,r,tile[2]); tri(mesh,a,e,l,material);
    } else {
      const n=[cx,cy-(d-w)/2,z+height], s=[cx,cy+(d-w)/2,z+height];
      surface(mesh,[c,s,n,b],tile[2]); surface(mesh,[a,n,s,e],tile[1]);
      tri(mesh,e,c,s,material); tri(mesh,b,a,n,material);
    }
  }
  // Framed windows on the two walls the camera sees.
  function windows(mesh,cx,cy,w,d,z,floors,step,frame,pane,shutters) {
    const south=cy+d/2, east=cx+w/2;
    const across=Math.max(2,Math.round(w/1.05)), along=Math.max(2,Math.round(d/1.15));
    for(let floor=0;floor<floors;floor++) {
      const h=z+floor*step;
      for(let i=0;i<across;i++) {
        const x=cx-w/2+(i+.5)*w/across;
        box(mesh,x,south+.02,h-.06,.56,.06,.78,frame);
        box(mesh,x,south+.05,h,.38,.06,.62,pane);
        box(mesh,x,south+.09,h,.045,.03,.62,frame);
        box(mesh,x,south+.08,h-.12,.64,.15,.07,frame);
        if(shutters) for(const side of [-1,1]) box(mesh,x+side*.32,south+.07,h,.14,.04,.62,shutter);
      }
      for(let i=0;i<along;i++) {
        const y=cy-d/2+(i+.5)*d/along;
        box(mesh,east+.02,y,h-.06,.06,.56,.78,frame);
        box(mesh,east+.05,y,h,.06,.38,.62,pane);
        box(mesh,east+.09,y,h,.03,.045,.62,frame);
        box(mesh,east+.08,y,h-.12,.15,.64,.07,frame);
      }
    }
  }
  function bacviceRedHouse(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, w=o.w-.4, d=o.d-.45, h=4.35;
    box(mesh,cx,cy,.05,w+.12,d+.12,1.18,cream);
    box(mesh,cx,cy,1.23,w,d,h-1.18,red);
    // Arched shop doors along the ground floor.
    for(let i=0;i<4;i++) {
      const x=cx-w/2+(i+.5)*w/4, y=cy+d/2+.09;
      box(mesh,x,y,.12,.62,.05,.74,glass); box(mesh,x,y,.86,.46,.05,.14,glass);
      box(mesh,x,y,1.0,.24,.05,.09,glass);
      box(mesh,x,y+.03,.12,.05,.03,.9,white);
    }
    for(let i=0;i<3;i++) box(mesh,cx+w/2+.08,cy-d/2+(i+.5)*d/3,.12,.05,.5,.86,glass);
    windows(mesh,cx,cy,w,d,1.62,3,.93,white,glass,false);
    for(const z of [1.23,2.3,h]) box(mesh,cx,cy,z,w+.2,d+.2,.1,white);
    for(const [u,v] of [[-1,1],[1,1],[1,-1]]) box(mesh,cx+u*w/2,cy+v*d/2,1.23,.16,.16,h-1.23,white);
    hip(mesh,cx,cy,h+.1,w+.34,d+.34,1.15,tile[0]);
    // A little pediment over the middle bays, and chimneys.
    box(mesh,cx,cy+d/2-.12,h+.1,1.3,.3,.62,red);
    box(mesh,cx,cy+d/2+.05,h+.2,.38,.04,.34,glass);
    box(mesh,cx,cy+d/2-.12,h+.72,1.46,.42,.1,white);
    for(const u of [-.28,.3]) box(mesh,cx+u*w,cy-d*.18,h+.5,.3,.3,.85,redDark);
  }
  function bacviceResidence(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, w=o.w-.7, d=o.d-.8, floor=.98, floors=6;
    box(mesh,cx,cy,.05,w,d,1.0,concrete);
    box(mesh,cx,cy+d/2+.03,.12,w-.4,.07,.76,glass);
    for(let i=1;i<floors;i++) {
      const z=.07+i*floor;
      box(mesh,cx,cy,z,w-.12,d-.12,floor-.12,glass);
      box(mesh,cx-w*.34,cy,z,w*.2,d,floor-.12,white);
      box(mesh,cx+.06,cy+.04,z+floor-.14,w+.5,d+.48,.14,white);
      // Glass balustrades with a pale rail.
      box(mesh,cx+w*.14,cy+d/2+.25,z,w*.68,.04,.3,glassLight);
      box(mesh,cx+w*.14,cy+d/2+.25,z+.3,w*.68,.06,.05,white);
      box(mesh,cx+w/2+.27,cy,z,.04,d*.9,.3,glassLight);
      box(mesh,cx+w/2+.27,cy,z+.3,.06,d*.9,.05,white);
      for(const u of [-.1,.17,.4]) box(mesh,cx+u*w,cy+d/2-.04,z,.06,.06,floor-.12,white);
    }
    const top=.07+floors*floor;
    box(mesh,cx-.2,cy-.25,top,w*.66,d*.64,.72,white);
    box(mesh,cx-.2,cy-.25+d*.32+.02,top+.08,w*.55,.05,.52,glass);
    box(mesh,cx-.2,cy-.25,top+.72,w*.76,d*.74,.1,white);
    box(mesh,cx-.7,cy-.5,top+.82,.7,.7,.35,greyWall);
    for(const u of [.3,.42]) box(mesh,cx+u*w,cy+d*.22,top,.36,.36,.34,leaf[0]);
  }
  function bacviceOffices(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, w=o.w-.4, d=o.d-.45, h=4.7;
    box(mesh,cx,cy,.05,w,d,.62,tan);
    box(mesh,cx,cy,.67,w-.16,d-.16,h-.67,glass);
    for(let z=.67;z<h;z+=1.0) box(mesh,cx,cy,z,w+.1,d+.1,.15,white);
    const across=Math.round(w/.78);
    for(let i=0;i<=across;i++) box(mesh,cx-w/2+i*w/across,cy+d/2-.04,.67,.11,.11,h-.67,i%3?greyWall:white);
    for(let i=0;i<=4;i++) box(mesh,cx+w/2-.04,cy-d/2+i*d/4,.67,.11,.11,h-.67,white);
    for(let i=0;i<across;i+=2) for(let f=0;f<4;f++) if(noise(o.x+i,f,41)>.55)
      box(mesh,cx-w/2+(i+.5)*w/across,cy+d/2-.05,.82+f,w/across-.14,.05,.84,glassLight);
    box(mesh,cx,cy,h+.1,w+.2,d+.2,.2,white);
    box(mesh,cx-w*.22,cy-.3,h+.3,w*.3,d*.45,.55,greyWall);
    for(const u of [.16,.28,.4]) box(mesh,cx+u*w,cy-.4,h+.3,.5,.55,.3,concrete);
  }
  function bacviceVilla(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, w=o.w-.5, d=o.d-.55, v=o.variant%4;
    const wall=[ochre,cream,tan,white][v], h=[3.05,3.5,3.4,2.75][v], floors=Math.floor((h-.35)/.95);
    box(mesh,cx,cy,.05,w+.1,d+.1,.4,stone);
    box(mesh,cx,cy,.45,w,d,h-.45,wall);
    windows(mesh,cx,cy,w,d,.68,floors,.95,white,glass,v!==3);
    box(mesh,cx,cy,h,w+.18,d+.18,.12,white);
    hip(mesh,cx,cy,h+.12,w+.36,d+.36,.95,tile[0]);
    box(mesh,cx+w*.24,cy-d*.14,h+.45,.28,.28,.8,wall);
    // A balcony over the door.
    box(mesh,cx,cy+d/2+.2,1.5,1.3,.42,.1,concrete);
    box(mesh,cx,cy+d/2+.4,1.6,1.3,.04,.36,iron);
  }
  function parasolAt(mesh,x,y,z,r,material,under) {
    box(mesh,x,y,z,.08,.08,1.45,pole);
    const rim=i=>[x+r*Math.cos(i*Math.PI/4),y+r*Math.sin(i*Math.PI/4),z+1.3];
    for(let i=0;i<8;i++) tri(mesh,[x,y,z+1.72],rim(i),rim(i+1),i%2?material:under||material);
  }
  function bacvicePavilion(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, w=o.w-.3, d=o.d-.3, north=cy-d/2, west=cx-w/2;
    // Three storeys, each stepped back from the sea to leave a café terrace.
    const levels=[[w,d,.05,1.25],[w-.7,d*.64,1.3,1.1],[w-1.5,d*.36,2.4,1.0]];
    levels.forEach(([width,depth,z,h],n)=>{
      const x=west+width/2, y=north+depth/2;
      box(mesh,x,y,z,width,depth,h-.2,glass);
      box(mesh,x,y,z+h-.2,width+.3,depth+.3,.2,white);
      for(let u=0;u<=width+.01;u+=width/4) box(mesh,west+u,north+depth+.04,z,.14,.14,h-.2,white);
      for(let v=depth/3;v<=depth+.01;v+=depth/3) box(mesh,west+width+.04,north+v,z,.14,.14,h-.2,white);
      box(mesh,x,north+depth+.14,z+h,width+.2,.05,.28,iron);
      box(mesh,west+width+.14,y,z+h,.05,depth+.2,.28,iron);
      if(n<2) {
        const front=north+depth, next=north+levels[n+1][1];
        for(const u of [.24,.7]) {
          const px=west+levels[n+1][0]*u, py=(front+next)/2+.08;
          box(mesh,px,py,z+h,.46,.46,.34,wood);
          parasolAt(mesh,px,py,z+h,.66,n?white:canopy[0],n?cloth[1]:canopy[1]);
        }
      }
    });
    box(mesh,west+1.1,north+.8,3.4,1.1,.8,.4,concrete);
    box(mesh,west+levels[0][0]/2,north+d+.08,.88,levels[0][0]*.7,.05,.22,cloth[1]);
  }
  function bacviceUmbrellas(mesh,o) {
    const x=o.x+.5, y=o.y+.5, v=o.variant;
    for(const side of [-.36,.36]) {
      box(mesh,x+side,y+.18,.11,.34,.78,.07,lounger);
      box(mesh,x+side,y-.18,.18,.34,.14,.2,lounger);
      if(noise(o.x,o.y,side>0?7:8)>.45) lying(mesh,x+side,y+.15,.18,v+(side>0?3:0));
    }
    parasolAt(mesh,x,y-.1,.05,.88,canopy[0],canopy[v%2]);
  }
  // A person on their back, feet towards the sea.
  function lying(mesh,x,y,z,n) {
    box(mesh,x,y+.2,z,.2,.36,.09,skin[n%3]);
    box(mesh,x,y-.03,z,.25,.14,.11,cloth[n%8]);
    box(mesh,x,y-.18,z,.25,.24,.11,skin[n%3]);
    box(mesh,x,y-.4,z,.17,.17,.15,hair[n%4]);
  }
  function towel(mesh,x,y,n) {
    box(mesh,x,y,.06,.6,1.05,.03,cloth[(n*3+1)%8]);
    box(mesh,x,y-.38,.09,.6,.09,.012,lounger);
    lying(mesh,x,y,.09,n);
  }
  function standing(mesh,x,y,z,n,reach) {
    for(const side of [-.09,.09]) box(mesh,x+side,y,z,.12,.14,.34,skin[n%3]);
    box(mesh,x,y,z+.34,.32,.18,.17,cloth[n%8]);
    box(mesh,x,y,z+.51,.34,.19,.3,skin[n%3]);
    for(const side of [-1,1]) {
      if(reach) box(mesh,x+side*.3,y,z+.66,.3,.1,.1,skin[n%3]);
      else box(mesh,x+side*.23,y,z+.45,.1,.1,.34,skin[n%3]);
    }
    box(mesh,x,y,z+.83,.21,.2,.22,skin[n%3]);
    box(mesh,x,y-.02,z+1.02,.23,.22,.08,hair[n%4]);
  }
  function ripple(mesh,x,y,r) {
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      box(mesh,x+r*Math.cos(a),y+r*Math.sin(a),-.005,.15,.07,.015,foam,1,a+Math.PI/2);
    }
  }
  // Waist-deep, swimming, or floating on a ring.
  function bather(mesh,x,y,n) {
    ripple(mesh,x,y,.34);
    const kind=n%3;
    if(kind===0) {
      box(mesh,x,y,0,.34,.2,.38,skin[n%3]); box(mesh,x,y,0,.34,.21,.1,cloth[n%8]);
      for(const side of [-1,1]) box(mesh,x+side*.25,y,.18,.18,.1,.09,skin[n%3]);
      box(mesh,x,y,.38,.21,.2,.2,skin[n%3]); box(mesh,x,y-.02,.57,.23,.22,.08,hair[n%4]);
      return;
    }
    if(kind===2 && n%2) lathe(mesh,x,y,0,[[0,.3],[.1,.34],[.18,.26]],8,cloth[n%8]);
    box(mesh,x,y,0,.34,.18,.1,skin[n%3]);
    box(mesh,x,y,.08,.2,.2,.18,skin[n%3]); box(mesh,x,y-.02,.25,.22,.21,.08,kind===1?cloth[n%8]:hair[n%4]);
  }
  // Each person in the water is listed with the faces that draw them, so a
  // boat can take them out one at a time (runover.js).
  function inWater(mesh,o,x,y,figure) {
    const from=mesh.length;
    figure();
    o.people.push({x,y,from,to:mesh.length});
  }
  function bacviceBathers(mesh,o) {
    o.people=[];
    for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++) {
      if(Split.tile(x,y)!=="~" || noise(x,y,57)<.78) continue;
      // The picigin players keep their patch of shallows to themselves.
      if(Split.objects.some(p=>p.type==="bacvicePicigin" && x>=p.x-1 && x<=p.x+p.w && y>=p.y-1 && y<=p.y+p.d)) continue;
      const px=x+.2+noise(x,y,58)*.6, py=y+.2+noise(x,y,59)*.6;
      inWater(mesh,o,px,py,()=>bather(mesh,px,py,Math.floor(noise(x,y,60)*97)));
    }
  }
  // Picigin: a ring of players diving in the shallows to keep the small ball up.
  function bacvicePicigin(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2;
    o.people=[];
    for(let i=0;i<5;i++) {
      const a=i*Math.PI*.4+.3, x=cx+Math.cos(a)*1.15, y=cy+Math.sin(a)*1.15;
      inWater(mesh,o,x,y,()=>{
        standing(mesh,x,y,-.14-(i%2)*.2,i+2,true);
        ripple(mesh,x,y,.38);
      });
    }
    lathe(mesh,cx+.2,cy-.1,1.75,[[0,.06],[.08,.14],[.17,.13],[.24,.04]],8,cloth[2]);
    for(let i=0;i<14;i++) box(mesh,cx+(noise(i,3,61)-.5)*2.4,cy+(noise(i,5,61)-.5)*2.4,
      .02+noise(i,7,61)*.35,.07,.07,.07,foam);
  }
  function bacviceSunbathers(mesh,o) {
    for(let i=0;i<o.w;i++) {
      if(noise(o.x+i,o.y,67)<.2) continue;
      towel(mesh,o.x+i+.5,o.y+.55+(noise(o.x+i,o.y,68)-.5)*.35,o.x+i*5+o.y);
    }
  }
  function bacviceWalkers(mesh,o) {
    for(let i=0;i<o.w;i+=2) standing(mesh,o.x+i+.3+noise(o.x+i,o.y,71),o.y+.2+noise(o.x+i,o.y,72)*.6,.05,o.x+i+o.y,false);
  }
  // Pale sandbanks, lines of foam and loose pebbles along whatever beach lies in
  // the rectangle. The sea itself is painted by the renderer.
  function bacviceShore(mesh,o) {
    const beach=(x,y)=>"ae".includes(Split.tile(x,y)), reach=4;
    for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++) {
      const code=Split.tile(x,y);
      if(code==="~") {
        for(let j=0;j<2;j++) for(let i=0;i<2;i++) {
          const px=x+i*.5+.25, py=y+j*.5+.25;
          let near=reach;
          for(let b=y-reach;b<=y+reach;b++) for(let a=x-reach;a<=x+reach;a++)
            if(beach(a,b)) near=Math.min(near,Math.hypot(Math.max(a-px,0,px-a-1),Math.max(b-py,0,py-b-1)));
          const wobble=near+(noise(x*2+i,y*2+j,31)-.5)*.5;
          const band=wobble<.8?0:wobble<1.7?1:wobble<2.8?2:-1;
          if(band>=0) quad(mesh,x+i*.5,y+j*.5,-.02,.5,.5,shoal[band]);
          // Two broken lines of small waves follow the shore.
          if((Math.abs(wobble-.7)<.2 && noise(x*2+i,y*2+j,32)>.45) ||
             (Math.abs(wobble-2.3)<.2 && noise(x*2+i,y*2+j,33)>.72))
            quad(mesh,px-.26,py-.05,-.008,.5,.11,foam);
        }
      } else if(code==="e") {
        for(let i=0;i<5;i++) {
          const size=.1+noise(x,y,40+i)*.16;
          box(mesh,x+noise(x,y,45+i),y+noise(x,y,50+i),.05,size,size*.8,size*.5,
            pebble[Math.floor(noise(x,y,55+i)*4)],1,noise(x,y,62+i)*3);
        }
      }
    }
  }
  // The low stone wall behind the sand, with a rail and trailing greenery.
  function bacviceWall(mesh,o) {
    const cx=o.x+o.w/2, y=o.y+.62;
    box(mesh,cx,y,.05,o.w,.5,.62,stone);
    box(mesh,cx,y,.67,o.w+.06,.62,.12,white);
    for(let x=o.x+.2;x<o.x+o.w;x+=.8) box(mesh,x,y-.1,.79,.06,.06,.42,iron);
    box(mesh,cx,y-.1,1.18,o.w,.07,.07,iron);
    for(let x=o.x+.3,i=0;x<o.x+o.w;x+=.55,i++) if(noise(i,o.x,73)>.45) {
      const drop=.15+noise(i,o.x,74)*.35;
      box(mesh,x,y+.27,.7-drop,.4,.08,drop+.1,leaf[i%2]);
    }
  }
  // A bench with its back to the west, so whoever sits there faces the sea.
  function bacviceBench(mesh,o) {
    const x=o.x+o.w/2, y=o.y+o.d/2;
    for(const side of [-.65,.65]) box(mesh,x,y+side,.05,.54,.22,.4,stone);
    box(mesh,x,y,.43,.51,1.78,.13,wood);
    for(const side of [-.7,.7]) box(mesh,x-.22,y+side,.5,.07,.07,.46,wood);
    box(mesh,x-.22,y,.74,.12,1.78,.22,wood);
  }
  // Feathery salt cedar: a leaning trunk under a ragged, flat-topped crown.
  function tamarisk(mesh,o) {
    const x=o.x+.5, y=o.y+.5, v=o.variant;
    lathe(mesh,x,y,.05,[[0,.17],[.7,.12],[1.25,.09]],6,trunk,v);
    box(mesh,x+.14,y+.06,1.0,.13,.13,.62,trunk);
    for(const [dx,dy,z,r] of [[-.46,-.12,1.35,.58],[.42,.18,1.45,.62],[.02,-.38,1.75,.55],[.05,.2,1.85,.6]]) {
      const tone=(v+Math.round(r*50))%4;
      lathe(mesh,x+dx,y+dy,z,[[0,r*.5],[.22,r],[.46,r*.72],[.62,r*.25]],7,feather[tone],v*.7+r);
    }
    for(let i=0;i<22;i++) {
      const a=noise(v,i,81)*Math.PI*2, reach=.55+noise(v,i,82)*.5;
      box(mesh,x+Math.cos(a)*reach,y+Math.sin(a)*reach,1.2+noise(v,i,83)*.9,.2,.2,.16,feather[(v+i)%4],1,a);
    }
  }
  // Coping, ladders and lamps along the quay's seaward edge.
  function bacviceQuay(mesh,o) {
    for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++) {
      if(Split.tile(x,y)==="~") continue;
      const east=Split.tile(x+1,y)==="~", south=Split.tile(x,y+1)==="~";
      if(east) box(mesh,x+.93,y+.5,.05,.2,1,.16,white);
      if(south) box(mesh,x+.5,y+.93,.05,1,.2,.16,white);
      if(east && y%5===0) for(const side of [-.2,.2]) box(mesh,x+1.06,y+.5+side,-.1,.07,.07,.6,iron);
    }
  }

  const types={bacviceRedHouse,bacviceResidence,bacviceOffices,bacviceVilla,bacvicePavilion,bacviceUmbrellas,
    bacviceBathers,bacvicePicigin,bacviceSunbathers,bacviceWalkers,bacviceShore,bacviceWall,bacviceQuay,bacviceBench,tamarisk};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  return {draw,types};
})();
