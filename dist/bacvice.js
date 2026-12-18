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
  // The other beaches inside a buoy line (Firule, Žnjan and Trstenik, Kašjuni
  // and the Marjan coves) get the same bathers, on the water close to the shore
  // and on the beach's side of the line. `o.course` is the line's buoys.
  function shoreBathers(mesh,o) {
    o.people=[];
    const water=(x,y)=>Split.tile(x,y)==="~" && !Split.mooredHulls?.has(y*Split.width+x);
    const land=t=>t && t!=="~" && t!==" ";
    const inBox=(x,y)=>x>=o.x && y>=o.y && x<o.x+o.w && y<o.y+o.d, key=(x,y)=>(y-o.y)*o.w+x-o.x;
    // The buoy line is a wall the swimming area stops at.
    const wall=new Set();
    for(let i=1;i<o.course.length;i++) {
      const [ax,ay]=o.course[i-1], [bx,by]=o.course[i], n=Math.ceil(Math.hypot(bx-ax,by-ay)/.15);
      for(let k=0;k<=n;k++) { const x=Math.floor(ax+(bx-ax)*k/n), y=Math.floor(ay+(by-ay)*k/n); if(inBox(x,y)) wall.add(key(x,y)); }
    }
    // The middle of the beach says which side of the line is the shore side.
    let cx=0, cy=0, n=0;
    for(const codes of ["ae",null]) {
      for(let y=o.y;y<o.y+o.d;y++) for(let x=o.x;x<o.x+o.w;x++) {
        const t=Split.tile(x,y);
        if(codes?codes.includes(t):land(t) && !"jk".includes(t)) { cx+=x+.5; cy+=y+.5; n++; }
      }
      if(n) break;
    }
    if(!n) return;
    cx/=n; cy/=n;
    // Fill the water from just inside each stretch of line, a few tiles deep.
    const depth=new Map(), queue=[];
    for(let i=1;i<o.course.length;i++) {
      const [ax,ay]=o.course[i-1], [bx,by]=o.course[i], mx=(ax+bx)/2, my=(ay+by)/2, len=Math.hypot(bx-ax,by-ay) || 1;
      let nx=-(by-ay)/len, ny=(bx-ax)/len;
      if((cx-mx)*nx+(cy-my)*ny<0) { nx=-nx; ny=-ny; }
      const x=Math.floor(mx+nx*1.2), y=Math.floor(my+ny*1.2);
      if(inBox(x,y) && water(x,y) && !wall.has(key(x,y)) && !depth.has(key(x,y))) { depth.set(key(x,y),0); queue.push([x,y]); }
    }
    for(let q=0;q<queue.length;q++) {
      const [x,y]=queue[q], d=depth.get(key(x,y));
      if(d>=7) continue;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx=x+dx, ny=y+dy, k=key(nx,ny);
        if(!inBox(nx,ny) || depth.has(k) || wall.has(k) || !water(nx,ny)) continue;
        depth.set(k,d+1); queue.push([nx,ny]);
      }
    }
    for(const [x,y] of queue) {
      if(noise(x,y,57)<.6) continue;
      // Near the shore, but not under a jetty or against a quay.
      let shore=9, pier=false;
      for(let j=-3;j<=3;j++) for(let i=-3;i<=3;i++) {
        const t=Split.tile(x+i,y+j);
        if(Math.abs(i)<=1 && Math.abs(j)<=1 && "jk".includes(t)) pier=true;
        if(land(t)) shore=Math.min(shore,Math.hypot(i,j));
      }
      if(pier || shore>4.6) continue;
      const px=x+.2+noise(x,y,58)*.6, py=y+.2+noise(x,y,59)*.6;
      // Clear of the buoys themselves.
      if(o.course.some(p=>Math.hypot(p[0]-px,p[1]-py)<.7)) continue;
      inWater(mesh,o,px,py,()=>bather(mesh,px,py,Math.floor(noise(x,y,60)*97)));
    }
  }
  // One shoreBathers object for every buoy line that has nobody in it yet.
  function placeShoreBathers(objects) {
    const crowded=objects.filter(p=>p.type==="bacviceBathers");
    for(const line of objects.filter(p=>p.type==="swimLine" && p.course?.length>1)) {
      if(crowded.some(p=>line.x<p.x+p.w && p.x<line.x+line.w && line.y<p.y+p.d && p.y<line.y+line.d)) continue;
      const pad=6;
      objects.push({type:"shoreBathers",x:line.x-pad,y:line.y-pad,w:line.w+pad*2,d:line.d+pad*2,variant:0,course:line.course.map(p=>[...p])});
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
      towel(mesh,o.x+i+.5,o.y+.55+(noise(o.x+i,o.y,68)-.5)*.35,Math.abs(o.x+i*5+o.y));
    }
  }
  function bacviceWalkers(mesh,o) {
    for(let i=0;i<o.w;i+=2) standing(mesh,o.x+i+.3+noise(o.x+i,o.y,71),o.y+.2+noise(o.x+i,o.y,72)*.6,.05,Math.abs(o.x+i+o.y),false);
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

  // ------------------------------------------------------------ Hotel Park
  // Hotel Park (1921, Hatzeov perivoj 3) at the north-east corner of the bay,
  // drawn from a photograph of its front: a symmetrical block whose three middle
  // floors are pale rusticated limestone and whose top floor is smooth white
  // render under a bracketed cornice and a low tile roof; blue shutters; a
  // slightly projecting centre bay with HOTEL PARK in dark letters over an
  // arched window; a glazed restaurant on the ground floor behind a raised
  // terrace with a glass balustrade, tall Canary palms and a light timber
  // pergola; a white wall with railings along the street; and, to the west,
  // the taller plain white annex of the 2015 rebuilding with blue-framed windows
  // and a dark glazed joint. The real block is about 44 × 19 m, so ten by four tiles.
  const limestone=mat([230,225,210],"ashlar"), limestoneDark=mat([204,198,182],"ashlar"), render=mat([244,242,236],"stucco");
  const blueShutter=mat([108,150,196]), blueFrame=mat([70,112,168]), timberLight=mat([206,170,120]), vine=[mat([96,146,70]),mat([70,124,58])];
  const glassRail=mat([170,204,210]), dark=mat([34,40,46]), palmTrunk=mat([150,120,86],"brick"), frond=[mat([84,132,58]),mat([104,150,66]),mat([70,116,52])];
  const letterFont={H:["101","101","111","101","101"],O:["111","101","101","101","111"],T:["111","010","010","010","010"],
    E:["111","100","110","100","111"],L:["100","100","100","100","111"],P:["110","101","110","100","100"],
    A:["010","101","111","101","101"],R:["110","101","110","101","101"],K:["101","101","110","101","101"]};
  // Letters standing proud of a south wall at y, centred on x, bottom at z.
  function lettering(mesh,word,x,y,z,px,m) {
    const pitch=px*4, left=x-(word.length*pitch-px)/2;
    [...word].forEach((ch,n)=>letterFont[ch]?.forEach((row,j)=>[...row].forEach((bit,k)=>{
      if(bit==="1") box(mesh,left+n*pitch+k*px+px/2,y,z+(4-j)*px,px*1.02,.06,px*1.02,m,1.1);
    })));
  }
  // A Canary Island date palm: a thick, scaly trunk and a wide crown of long fronds.
  function canaryPalm(mesh,x,y,z,height,seed) {
    lathe(mesh,x,y,z,[[0,.3],[.3,.26],[height*.6,.24],[height,.3]],8,palmTrunk,seed);
    lathe(mesh,x,y,z+height-.05,[[0,.32],[.25,.42],[.4,.2]],8,frond[2],seed);
    for(let i=0;i<14;i++) {
      const a=i*Math.PI*2/14+seed, high=i%2===0, reach=high?1.5:1.95;
      const point=(r,u,zz)=>[x+Math.cos(a)*r-Math.sin(a)*u,y+Math.sin(a)*r+Math.cos(a)*u,zz];
      const top=z+height+.2, root=point(0,0,top), mid=point(.75,0,top+(high?.55:.3)), tip=point(reach,0,top-(high?.25:.8));
      for(const side of [-1,1]) {
        const leafPoint=point(.9,side*.26,top+(high?.32:.08)), verts=[root,mid,tip,leafPoint];
        surface(mesh,side===1?verts:verts.reverse(),frond[i%3]);
      }
    }
  }
  function hotelPark(mesh,o) {
    const x0=o.x+.2, x1=o.x+o.w-.2, back=o.y+.3, front=o.y+4.6, annexEast=o.x+3.1;
    const ground=1.4, fh=1.12, stoneTop=ground+3*fh, top=stoneTop+1.1, roofZ=top+.22;
    const mx0=annexEast, mx1=x1, mw=mx1-mx0, mcx=(mx0+mx1)/2, depth=front-back, cy=(back+front)/2;
    const bay=3.1, wing=(mw-bay)/2;
    // The annex: six plain white floors, blue-framed windows, a dark glazed joint
    // against the old block and a flat roof with its plant.
    const annexTop=6*1.06+.35, ax=(x0+annexEast)/2, aw=annexEast-x0;
    box(mesh,ax,cy-.15,.05,aw,depth-.3,annexTop,render,1.05);
    box(mesh,annexEast-.25,cy,.05,.4,depth+.02,annexTop-.2,dark);
    for(let f=0;f<6;f++) {
      const z=.45+f*1.06;
      for(const u of [x0+.55,x0+1.5]) {
        box(mesh,u,front-.13,z,.5,.05,.7,blueFrame); box(mesh,u,front-.11,z+.06,.38,.05,.58,glass);
      }
      for(let k=0;k<3;k++) box(mesh,annexEast-.03,back+.8+k*1.2,z,.05,.45,.66,blueFrame);
    }
    box(mesh,ax,cy-.15,annexTop,aw+.1,depth-.2,.12,white);
    box(mesh,ax-.2,cy-.6,annexTop+.12,1.2,1.4,.5,greyWall);
    // The old block: a dark glazed restaurant behind white piers on the ground floor.
    box(mesh,mcx,cy-.2,.05,mw,depth-.4,ground,limestoneDark);
    box(mesh,mcx,front-.45,.05,mw-.2,.06,ground-.15,glass);
    for(let i=0;i<=8;i++) box(mesh,mx0+.15+i*(mw-.3)/8,front-.4,.05,.18,.12,ground-.1,render,1.1);
    box(mesh,mcx,front-.3,ground-.12,mw,.3,.12,render,1.1);
    // Three floors of rusticated limestone: coursed blocks with sunk joints.
    box(mesh,mcx,cy,ground,mw,depth,stoneTop-ground,limestone);
    for(let z=ground+.37;z<stoneTop-.05;z+=.37) {
      box(mesh,mcx,front+.005,z,mw,.02,.035,limestoneDark);
      box(mesh,mx1+.005,cy,z,.02,depth,.035,limestoneDark);
    }
    // The centre bay stands a hand's breadth proud and rises to the cornice.
    box(mesh,mcx,front+.06,ground,bay,.12,top-ground,limestone);
    for(let z=ground;z<top;z+=.3) for(const side of [-1,1])
      box(mesh,mcx+side*(bay/2-.12),front+.13,z,(z*10|0)%2?.26:.38,.04,.24,limestoneDark);
    // The top floor: smooth white render, then the bracketed cornice and the low roof.
    box(mesh,mcx,cy,stoneTop,mw,depth,top-stoneTop,render,1.08);
    box(mesh,mcx,cy,stoneTop-.04,mw+.06,depth+.06,.1,limestoneDark);
    box(mesh,mcx,cy,top,mw+.3,depth+.3,.2,white,1.08);
    for(let u=mx0+.15;u<mx1;u+=.36) box(mesh,u,front+.12,top-.12,.1,.14,.12,limestoneDark);
    hip(mesh,mcx,cy,roofZ,mw+.2,depth+.2,.3,tile[0]);
    // Quoins at the outer corners.
    for(let z=ground+.1,k=0;z<top-.2;z+=.3,k++) {
      box(mesh,mx1-(k%2?.22:.15),front+.03,z,k%2?.44:.3,.04,.24,limestoneDark);
      box(mesh,mx1+.02,front-(k%2?.22:.15),z,.04,k%2?.44:.3,.24,limestoneDark);
    }
    // Windows with blue shutters folded back: three in each wing and four in the
    // centre bay on every floor; the arched one at the centre of the first floor.
    const columns=[];
    for(let i=0;i<3;i++) columns.push([mx0+wing*(i+.5)/3,front]);
    for(let i=0;i<4;i++) columns.push([mcx-bay/2+bay*(i+.5)/4,front+.12]);
    for(let i=0;i<3;i++) columns.push([mx1-wing+wing*(i+.5)/3,front]);
    for(let f=0;f<4;f++) {
      const z=ground+.3+f*fh, h=f===3?.52:.58;
      columns.forEach(([u,face],n)=>{
        const middle=f===0 && (n===4 || n===5);
        box(mesh,u,face+.02,z-.05,.36,.05,h+.1,render,1.1);
        box(mesh,u,face+.05,z,.26,.05,h,glass);
        if(middle) return;
        for(const side of [-1,1]) box(mesh,u+side*.19,face+.06,z,.08,.04,h,blueShutter,1.1);
      });
      for(let k=0;k<4;k++) {
        const v=back+.6+k*(depth-1.1)/3;
        box(mesh,mx1+.02,v,z-.05,.05,.36,h+.1,render,1.1);
        box(mesh,mx1+.05,v,z,.05,.26,h,glass);
        for(const side of [-1,1]) box(mesh,mx1+.06,v+side*.19,z,.04,.08,h,blueShutter,1.1);
      }
    }
    // The arched window over the door and the lettering above it.
    const archZ=ground+.28, ay=front+.19;
    box(mesh,mcx,ay,archZ,1.1,.05,.75,glass);
    for(let i=0;i<8;i++) {
      const a=Math.PI*i/8, b=Math.PI*(i+1)/8, p=(t,r)=>[mcx+Math.cos(t)*r,ay+.01,archZ+.75+Math.sin(t)*r];
      surface(mesh,[p(a,0),p(a,.55),p(b,.55),p(b,0)],glass);
      surface(mesh,[p(a,.55),p(a,.68),p(b,.68),p(b,.55)],white,1.1);
    }
    lettering(mesh,"HOTEL",mcx-.78,front+.2,ground+fh*2-.11,.075,dark);
    lettering(mesh,"PARK",mcx+.85,front+.2,ground+fh*2-.11,.075,dark);
    // The raised front terrace: a stone platform, a glass balustrade, palms rising
    // through a timber pergola, and white parasols on the annex terrace.
    const tFront=o.y+o.d-.15, tz=.42, tcy=(front+tFront)/2;
    box(mesh,(x0+x1)/2,tcy,.02,x1-x0,tFront-front,tz,white,1.05);
    box(mesh,(x0+x1)/2,tFront-.02,tz,x1-x0,.04,.4,glassRail);
    box(mesh,x1-.02,tcy,tz,.04,tFront-front,.4,glassRail);
    const stairs=mcx;
    for(let k=0;k<3;k++) box(mesh,stairs,tFront-.35+k*.14,.02,1.5,.16,tz-k*.14,limestone);
    for(let u=mx0+.2;u<=mx1-.1;u+=1.3) {
      for(const v of [front+.25,tFront-.25]) box(mesh,u,v,tz,.12,.12,1.8,timberLight);
      box(mesh,u,tcy,tz+1.78,.1,tFront-front-.3,.1,timberLight);
      if(noise(u,o.y,61)>.3) box(mesh,u+.08,tFront-.2,tz,.07,.07,1.5,vine[0]);
    }
    for(const v of [front+.25,tFront-.25]) box(mesh,(mx0+mx1)/2,v,tz+1.85,mw-.2,.1,.1,timberLight);
    for(let k=0;k<4;k++) box(mesh,(mx0+mx1)/2,front+.45+k*(tFront-front-.9)/3,tz+1.95,mw-.3,.05,.05,timberLight);
    // Palms before the wings; the centre bay, its arch and its lettering stay clear.
    [mx0+.55,mx0+1.75,mx1-1.75,mx1-.55].forEach((u,i)=>canaryPalm(mesh,u,tcy+.05,tz,2.7+noise(i,o.x,62)*.5,i*.9));
    for(const u of [x0+.7,x0+2.1]) parasolAt(mesh,u,tcy,tz,.75,white,lounger);
    for(let u=x0+.4;u<x1;u+=1.1) if(Math.abs(u-stairs)>1) box(mesh,u,tFront-.45,tz,.5,.35,.3,leaf[(u*3|0)%2]);
  }
  // The hotel's outdoor pool in the garden, with white loungers along it.
  function hotelParkPool(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, w=o.w-.3, d=o.d-.35;
    box(mesh,cx,cy,.02,w+.1,d+.1,.18,white,1.05);
    box(mesh,cx,cy,.18,w-.3,d-.3,.03,mat([86,188,204]),1.1);
    box(mesh,cx,cy,.19,w-.6,d-.6,.02,mat([120,206,216]),1.1);
    for(const side of [-.12,.12]) box(mesh,cx+w/2-.35+side,cy+d/2-.2,.18,.04,.04,.45,mat([200,204,206]));
    for(let i=0;i<3;i++) {
      const u=cx-w/2+.5+i*(w-1)/2;
      box(mesh,u,cy+d/2+.32,.05,.5,.9,.16,lounger);
      box(mesh,u,cy+d/2-.05,.21,.5,.2,.22,lounger);
    }
  }

  // ------------------------------------------------------------ Firule
  // Tenis centar Firule (Put Firula 18) behind the sandy cove: rows of red clay
  // courts and a hard court, a centre court with stands, and the club house with
  // its bar terrace looking over the beach. Courts run north to south.
  const clay=mat([196,104,68],"earth"), clayDark=mat([172,88,58],"earth"), hard=mat([66,118,120]), hardOut=mat([92,142,104]);
  const chalkLine=mat([246,244,236]), netCord=mat([40,46,48]), windscreen=mat([40,96,70]), seat=[mat([54,96,150]),mat([226,228,222])];
  function court(mesh,cx,cy,len,wid,surfaceM,surround) {
    box(mesh,cx,cy,.02,wid+1.2,len+1.7,.04,surround);
    box(mesh,cx,cy,.06,wid,len,.01,surfaceM);
    for(const s of [-1,1]) {
      box(mesh,cx,cy+s*len/2,.07,wid,.06,.01,chalkLine,1.2);
      box(mesh,cx+s*wid/2,cy,.07,.05,len,.01,chalkLine,1.2);
      box(mesh,cx+s*wid*.38,cy,.07,.04,len,.01,chalkLine,1.2);
      box(mesh,cx,cy+s*len*.27,.07,wid*.76,.05,.01,chalkLine,1.2);
    }
    box(mesh,cx,cy,.07,.04,len*.54,.01,chalkLine,1.2);
    box(mesh,cx,cy,.06,wid+.5,.04,.42,netCord);
    box(mesh,cx,cy,.46,wid+.5,.05,.05,chalkLine,1.2);
    for(const s of [-1,1]) box(mesh,cx+s*(wid/2+.27),cy,.04,.07,.07,.5,netCord);
  }
  function clayCourt(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, hardCourt=o.variant===1;
    court(mesh,cx,cy,o.d-1.9,o.w-1.5,hardCourt?hard:clay,hardCourt?hardOut:clayDark);
    // Posts and rails all round; a green windscreen on the north fence only,
    // so the court stays open to the camera.
    const w=o.w-.15, d=o.d-.15;
    for(let u=0;u<=w+.01;u+=w/4) for(const v of [-d/2,d/2]) box(mesh,cx-w/2+u,cy+v,.02,.06,.06,1.5,netCord);
    for(let v=0;v<=d+.01;v+=d/6) box(mesh,cx+w/2,cy-d/2+v,.02,.06,.06,1.5,netCord);
    for(const v of [-d/2,d/2]) box(mesh,cx,cy+v,1.48,w,.04,.04,netCord);
    box(mesh,cx+w/2,cy,1.48,.04,d,.04,netCord);
    box(mesh,cx,cy-d/2+.03,.05,w,.03,1.25,windscreen);
  }
  // The centre court: a court open to the south and east, a covered stand along
  // its north side and an open stand along its west side.
  function centreCourt(mesh,o) {
    const standD=2.2, standW=2.2, rows=5;
    const courtX=o.x+standW+(o.w-standW)/2, courtY=o.y+standD+(o.d-standD)/2;
    court(mesh,courtX,courtY,o.d-standD-1.6,o.w-standW-2.4,clay,clayDark);
    const north=o.y+.1, west=o.x+.1;
    for(let r=0;r<rows;r++) {
      const step=standD/rows, z=.05+r*.32, y=north+standD-(r+.5)*step;
      box(mesh,o.x+standW+(o.w-standW)/2,y,.02,o.w-standW-.2,step,z+.32,concreteStand);
      for(let u=o.x+standW+.3;u<o.x+o.w-.3;u+=.42) box(mesh,u,y+step*.15,z+.32,.3,.24,.16,seat[(u*7+r|0)%5===0?1:0]);
      const sx=west+standW-(r+.5)*(standW/rows);
      box(mesh,sx,o.y+standD+(o.d-standD)/2,.02,standW/rows,o.d-standD-.3,z+.32,concreteStand);
      for(let v=o.y+standD+.3;v<o.y+o.d-.3;v+=.42) box(mesh,sx+.06,v,z+.32,.24,.3,.16,seat[(v*5+r|0)%6===0?1:0]);
    }
    // A light roof over the north stand on thin columns.
    const roofY=north+standD/2, span=o.w-standW-.2, rx=o.x+standW+span/2+.1;
    for(let u=o.x+standW+.3;u<o.x+o.w-.2;u+=span/4) box(mesh,u,north+.15,.02,.12,.12,2.8,steelPole);
    box(mesh,rx,roofY,2.8,span,standD+.4,.1,white,1.05);
    box(mesh,rx,north+standD+.2,2.6,span,.06,.28,seat[0]);
    // The umpire's chair and the scoreboard.
    box(mesh,courtX+(o.w-standW-2.4)/2+.55,courtY,.04,.3,.3,1.1,white);
    box(mesh,o.x+o.w-.6,o.y+.6,.04,.1,.1,1.6,netCord);
    box(mesh,o.x+o.w-.6,o.y+.65,1.6,1.2,.1,.7,dark);
  }
  const concreteStand=mat([202,198,188],"stucco"), steelPole=mat([180,186,188]);
  // The club house: a white single storey with a glazed front, a green awning and
  // a roof terrace with parasols facing the beach.
  function tennisClub(mesh,o) {
    const cx=o.x+o.w/2, cy=o.y+o.d/2, w=o.w-.4, d=o.d-.5, h=1.6;
    box(mesh,cx,cy,.05,w,d,h,white,1.05);
    box(mesh,cx,cy+d/2+.01,.25,w-.6,.05,1.0,glass);
    for(let i=0;i<=5;i++) box(mesh,cx-w/2+.3+i*(w-.6)/5,cy+d/2+.03,.25,.08,.05,1.0,white,1.1);
    box(mesh,cx,cy+d/2+.35,1.35,w,.7,.06,windscreen);
    box(mesh,cx+w/2+.01,cy,.25,.05,d-.5,1.0,glass);
    box(mesh,cx,cy,h,w+.1,d+.1,.12,white,1.05);
    box(mesh,cx,cy+d/2,h+.12,w,.05,.45,glassRail);
    box(mesh,cx+w/2,cy,h+.12,.05,d,.45,glassRail);
    for(const u of [-w*.3,0,w*.3]) parasolAt(mesh,cx+u,cy+.1,h+.1,.6,u?white:windscreen,lounger);
  }
  // The rocks between the coves: pale limestone slabs at the water's edge, tilted
  // and stepped where people lie in the sun, with boulders and a few dark
  // weathered lumps in the splash zone. Scenery: they block nobody.
  const rockTones=[mat([222,216,202],"stone"),mat([206,200,186],"stone"),mat([188,182,168],"stone"),mat([160,154,142],"stone")];
  function coastRocks(mesh,o) {
    const v=o.variant||0, wet=(x,y)=>Split.tile(x,y)==="~";
    for(let j=0;j<o.d;j++) for(let i=0;i<o.w;i++) {
      const tx=o.x+i, ty=o.y+j, here=wet(tx,ty);
      const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>wet(tx+a,ty+b)!==here && Split.tile(tx+a,ty+b)!==undefined);
      const near=!here && [[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,1],[1,-1],[-1,-1]].some(([a,b])=>wet(tx+a,ty+b));
      // Land on the waterline, a second, thinner row behind it, and a few rocks
      // in the shallows just off it.
      const n=noise(tx,ty,v*7+91);
      if(!(edge || near) || n<(here?.45:edge?.05:.3)) continue;
      const x=o.x+i+.5+(noise(i,j,v+93)-.5)*.4, y=o.y+j+.5+(noise(j,i,v+94)-.5)*.4;
      const r=.42+n*.5, h=.2+noise(i,j,v+95)*.75, a=noise(i,j,v+96)*3;
      lathe(mesh,x,y,-.12,[[0,r],[h*.6,r*.86],[h,r*.45],[h+.05,.02]],6,rockTones[Math.floor(noise(j,i,v+97)*3)],a,.7+noise(i,j,v+98)*.5);
      if(n>.72) box(mesh,x+.25,y+.1,-.05,r*1.4,r*.9,.16,rockTones[3],1,a);
    }
  }

  const types={bacviceRedHouse,bacviceResidence,bacviceOffices,bacviceVilla,bacvicePavilion,bacviceUmbrellas,
    bacviceBathers,bacvicePicigin,shoreBathers,bacviceSunbathers,bacviceWalkers,bacviceShore,bacviceWall,bacviceQuay,bacviceBench,tamarisk,
    hotelPark,hotelParkPool,clayCourt,centreCourt,tennisClub,coastRocks};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  return {draw,types,placeShoreBathers};
})();
