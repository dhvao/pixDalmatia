"use strict";

// The city port by the railway, drawn from photographs: the derelict
// Dalmacijavino works with its tall chimney and the barriered car park in front
// of it, the long white port authority building down the ferry quay, and the
// coach station beside them.
//
// draw(mesh,o) returns true when it drew one of the types below.
// The camera sees only south (+y), east (+x) and top faces.
const PortSplit=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const concrete=mat([196,188,170],"stucco"), stain=mat([160,150,132],"stucco"), panel=mat([212,204,186],"ashlar");
  const dark=mat([40,42,46]), pane=mat([96,116,126]), rust=mat([134,96,70]), iron=mat([80,82,84]);
  const white=mat([232,232,226],"stucco"), trim=mat([200,202,200]), glass=mat([62,86,108]), roofGrey=mat([172,174,170],"pavers");
  const orange=mat([232,98,36]), red=mat([196,48,40]), yellow=mat([238,196,52]), black=mat([36,36,38]);
  const face=(mesh,a,b,c,d,m)=>{ surface(mesh,[a,b,c,d],m); surface(mesh,[d,c,b,a],m); };

  // The works: three floors of slabs, loggias at the west end, a blank stone
  // face in the middle and broken ribbon windows to the east, under a set-back
  // top floor of steel frames.
  function dalmacijavino(mesh,o) {
    const {x,y,w,d}=o, x0=x+.2, x1=x+w-.2, y0=y+.2, front=y+d-.35;
    const cx=(x0+x1)/2, cy=(y0+front)/2, depth=front-y0, floor=1.25, H=floor*3+.1;
    box(mesh,cx,cy-.15,.05,x1-x0-.1,depth-.3,H,dark);
    box(mesh,x1-.2,cy,.05,.4,depth,H,concrete);
    for(let level=0;level<=3;level++) box(mesh,cx,cy+.05,level*floor+(level?0:.05),x1-x0,depth+.14,.18,concrete);
    const loggia=x0+(x1-x0)*.24, blank=x0+(x1-x0)*.6;
    for(let level=0;level<3;level++) {
      const z=level*floor+.2;
      // Open loggias with posts and thin rails.
      for(let px=x0+.1;px<=loggia;px+=1.15) box(mesh,px,front-.05,z,.14,.14,floor-.2,concrete);
      if(level) {
        box(mesh,(x0+loggia)/2,front+.06,z+.42,loggia-x0,.05,.05,iron);
        for(let px=x0+.2;px<loggia;px+=.3) box(mesh,px,front+.06,z,.04,.04,.44,iron);
      }
      // Ribbon windows, many of them smashed, some boarded or sprayed over.
      for(let px=blank+.35;px<x1-.5;px+=.72) {
        const n=noise(Math.floor(px*7),level,811);
        if(level===0) { box(mesh,px,front-.02,z,.14,.14,floor-.18,stain); continue; }
        box(mesh,px,front-.04,z+.22,.56,.07,floor-.46,n<.45?dark:n<.8?pane:rust);
        box(mesh,px-.34,front,z+.18,.08,.1,floor-.38,trim);
      }
      if(level) box(mesh,(blank+x1)/2,front+.03,z,x1-blank,.12,.2,stain);
      // The east end shows its floors as open bays.
      for(let py=y0+.5;py<front-.3;py+=1.1) box(mesh,x1+.02,py,z+.1,.05,.8,floor-.4,level===1?pane:dark);
    }
    // The blank stone face with its narrow joints and water stains.
    const mid=(loggia+blank)/2, span=blank-loggia;
    box(mesh,mid,front-.02,.2,span,.18,H-.2,panel);
    for(let px=loggia+.45;px<blank;px+=.45) box(mesh,px,front+.08,.2,.03,.02,H-.2,stain);
    for(let i=0;i<16;i++) {
      const px=loggia+.2+noise(i,1,813)*(span-.4), len=.5+noise(i,2,813)*1.9;
      box(mesh,px,front+.09,H-len,.08+noise(i,3,813)*.1,.02,len,i%3?stain:rust);
    }
    // Graffiti: blue and white scrawls low on the east wing and under the roof.
    const paint=[mat([58,108,176]),mat([236,238,236]),mat([36,40,52])];
    for(const [start,z,count] of [[blank+2.2,floor+.55,26],[blank+.7,H-.45,14],[x0+.8,.35,18]])
      for(let i=0;i<count;i++)
        box(mesh,start+i*.13,front+.12,z+noise(i,count,815)*.38,.17,.03,.1+noise(i,count,816)*.2,paint[i%3]);
    // The set-back top floor, its frames and the rusty roof rail.
    const tx0=x0+(x1-x0)*.2, tx1=x1-1.4;
    box(mesh,(tx0+tx1)/2,cy-.35,H+.1,tx1-tx0,depth-1.1,.8,dark);
    for(let px=tx0+.1;px<=tx1;px+=.5) box(mesh,px,front-.88,H+.1,.05,.05,.8,trim);
    box(mesh,(tx0+tx1)/2,cy-.3,H+.9,tx1-tx0+.2,depth-.8,.14,concrete);
    for(let px=x0+.1;px<x1;px+=.34) box(mesh,px,front+.05,H+.18,.04,.04,.46,rust);
    box(mesh,cx,front+.05,H+.62,x1-x0,.05,.05,rust);
    // Weeds have taken the roof and the foot of the wall.
    const weed=[mat([96,122,66]),mat([124,134,78]),mat([74,104,60])];
    for(let i=0;i<14;i++) {
      const px=x0+noise(i,5,817)*(x1-x0), top=i<6;
      lathe(mesh,px,top?front-.2:front+.2,top?H+.18:.05,[[0,.16],[.2,.3+noise(i,6,817)*.15],[.5,.06]],7,weed[i%3]);
    }
    // The old works chimney.
    const sx=x0+(x1-x0)*.72, sy=y0+.5;
    lathe(mesh,sx,sy,.05,[[0,.55],[10.6,.34]],10,mat([150,142,134],"stone"));
    for(const z of [9.4,10.3]) lathe(mesh,sx,sy,z,[[0,.42],[.2,.42]],10,dark);
    box(mesh,sx+.1,sy,10.65,.05,.05,.8,iron);
  }

  // The car park before it: bays, a row of cars and the orange barrier.
  function portCarPark(mesh,o) {
    const {x,y,w,d}=o;
    const line=mat([232,232,224]);
    box(mesh,x+w/2,y+d/2,.05,w-.05,d-.05,.012,mat([104,106,108],"pavers"));
    for(let i=0;i*1.5+1<w;i++) {
      const px=x+.7+i*1.5;
      box(mesh,px-.75,y+1.4,.064,.07,2.4,.008,line);
    }
    const gate=x+w*.55, edge=y+d-.5;
    box(mesh,gate,edge,.05,.34,.34,.95,orange);
    for(let i=0;i<9;i++) box(mesh,gate+.35+i*.32,edge,.78,.32,.09,.11,i%2?white:red);
    for(let px=x+.4;px<x+w;px+=1.4) {
      if(px>gate-.4 && px<gate+3.4) continue;
      for(let i=0;i<5;i++) box(mesh,px,edge,.05+i*.14,.13,.13,.14,i%2?black:yellow);
    }
  }

  const font={L:["100","100","100","100","111"],U:["101","101","101","101","111"],K:["101","110","100","110","101"],
    A:["010","101","111","101","101"],S:["111","100","111","001","111"],P:["111","101","111","100","100"],
    I:["111","010","010","010","111"],T:["111","010","010","010","010"]};
  function lettering(mesh,text,cx,y,z,cell,m) {
    const width=(text.length*4-1)*cell;
    [...text].forEach((letter,n)=>font[letter]?.forEach((row,r)=>[...row].forEach((on,c)=>{
      if(on==="1") box(mesh,cx-width/2+(n*4+c+.5)*cell,y,z+(4-r)*cell,cell,.03,cell,m);
    })));
  }

  // The long white port building: two ribbon-windowed floors under a flat roof
  // crowded with plant, a taller head at the sea end with the name on it.
  function portAuthority(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, bw=w-.5, front=y+d-.25, back=y+.25, east=cx+bw/2;
    const cy=(back+front)/2, long=front-back, H=2.5;
    box(mesh,cx,cy,.05,bw-.2,long-.2,.9,glass);
    box(mesh,cx,cy,.95,bw,long,H-.95,white);
    box(mesh,cx,cy,1.4,bw+.06,long+.06,.58,glass);
    box(mesh,cx,cy,H,bw+.35,long+.3,.16,trim);
    box(mesh,cx,cy,H+.16,bw-.25,long-.3,.03,roofGrey);
    for(let py=back+.3;py<front;py+=.8) {
      box(mesh,east+.04,py,.05,.09,.09,.95,white);
      box(mesh,east+.05,py,1.4,.03,.05,.58,white);
    }
    for(let px=cx-bw/2+.3;px<east;px+=.7) box(mesh,px,front+.04,1.4,.05,.03,.58,white);
    // Plant, vents and a long skylight down the roof.
    box(mesh,cx-.2,cy-1,H+.19,.7,long*.42,.22,glass);
    for(let i=0;i<9;i++)
      box(mesh,cx-bw*.3+noise(i,1,823)*bw*.6,back+1+noise(i,2,823)*(long-4),H+.19,.4+noise(i,3,823)*.5,.4,.18+noise(i,4,823)*.3,i%2?trim:white);
    // The head of the building.
    box(mesh,cx,front-1.5,H+.19,bw-.3,2.6,.85,white);
    box(mesh,cx,front-1.5,H+1.04,bw-.1,2.8,.12,trim);
    box(mesh,cx,front-.19,H+.45,bw-.7,.03,.36,glass);
    box(mesh,cx,front+.06,H-.66,bw-.1,.06,.58,white);
    lettering(mesh,"LUKA SPLIT",cx,front+.11,H-.62,.09,mat([32,66,128]));
  }

  // The coach station: bays and shelter. Parked vehicles have their own mesh.
  function coachStation(mesh,o) {
    const {x,y,w,d}=o;
    const line=mat([236,198,62]);
    box(mesh,x+w/2,y+d/2,.05,w-.05,d-.05,.012,mat([110,112,114],"pavers"));
    for(let i=0;i<3;i++) {
      const px=x+1.1+i*2.2;
      for(const dx of [-1.05,1.05]) box(mesh,px+dx,y+d/2+.4,.064,.07,d-3,.008,line);
    }
    // The shelter along the head of the bays and its blue sign.
    for(let px=x+.3;px<x+w;px+=1.6) box(mesh,px,y+.35,.05,.1,.1,1.75,iron);
    box(mesh,x+w/2,y+.45,1.8,w-.2,.9,.1,mat([96,140,168]));
    box(mesh,x+w/2,y+.92,1.72,w-.2,.06,.22,mat([34,96,172]));
    for(let i=0;i<12;i++) box(mesh,x+w/2-1.4+i*.25,y+.96,1.78,.12,.02,.1,white);
  }

  const carPaints=[[236,236,232],[70,76,86],[40,92,170],[176,44,40],[150,154,158],[36,36,40]].map(c=>mat(c));
  const coachPaints=[[112,176,60],[236,238,236],[40,104,182]].map(c=>mat(c));
  function portParkedCar(mesh,{x,y,w,d,variant:i}) {
    const px=x+w/2,py=y+d/2;
    const body=carPaints[Math.floor(noise(i,4,821)*carPaints.length)], length=2+noise(i,5,821)*.3;
    box(mesh,px,py,.18,.95,length,.38,body);
    box(mesh,px,py-.15,.56,.86,length*.52,.34,glass);
    box(mesh,px,py-.17,.9,.88,length*.44,.07,body);
    for(const wx of [-.46,.46]) for(const wy of [-length*.3,length*.3]) box(mesh,px+wx,py+wy,.07,.14,.38,.3,black);
  }
  function portParkedCoach(mesh,{x,y,w,d,variant:i}) {
    const px=x+w/2,py=y+d/2, body=coachPaints[i];
    box(mesh,px,py,.28,1.32,4.6,.42,body);
    box(mesh,px,py,.7,1.3,4.52,.55,glass);
    box(mesh,px,py,1.25,1.34,4.62,.3,body);
    box(mesh,px,py-.4,1.55,.8,1.9,.12,trim);
    for(let k=-2;k<=2;k++) box(mesh,px+.67,py+k*.86,.7,.03,.1,.55,body);
    box(mesh,px,py+2.32,.72,1.1,.03,.5,glass);
    box(mesh,px,py+2.33,1.28,.7,.03,.16,black);
    for(const dx of [-.42,.42]) box(mesh,px+dx,py+2.33,.4,.2,.03,.13,yellow);
    for(const wx of [-.64,.64]) for(const wy of [-1.5,1.4]) box(mesh,px+wx,py+wy,.07,.16,.55,.46,black);
  }
  function parking(place) {
    for(let i=0;i<3;i++) place("portParkedCoach",91+i*2,55+i%2,2,5,"m",i);
    for(let i=0;i*1.5+1<22;i++) if(noise(i,3,821)>=.2)
      place("portParkedCar",Math.floor(100.7+i*1.5),60,1,3,"m",i);
  }

  const types={dalmacijavino,portCarPark,portAuthority,coachStation,portParkedCar,portParkedCoach};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  return {draw,parking,types:Object.keys(types)};
})();
