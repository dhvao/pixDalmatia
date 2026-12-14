"use strict";

// Marmontova, the pedestrian street from the theatre square down to the Riva,
// and the villas on the tree-lined street along the north side of Đardin.
// Drawn from photographs: pale polished paving, tall grey lamps with flat dish
// heads, historic fronts with shutters, awnings and iron balconies, the
// Secession front of the sulphur baths with its dark figures, and honey stone
// villas behind low walls and iron railings.
//
// draw(mesh,o) returns true when it drew one of the types below.
// The camera sees only south (+y), east (+x) and top faces, so the street
// fronts are the east faces of the buildings on its west side.
const Marmontova=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glass=mat([58,76,96]), frame=mat([240,236,224]), iron=mat([62,66,68]), whiteIron=mat([232,232,226]);
  const stone=mat([214,204,184],"ashlar"), trim=mat([238,230,212],"stucco"), shade=mat([180,168,148],"ashlar");
  const tile=mat([198,104,70],"pantile"), shutter=mat([46,108,92]), maroon=mat([146,62,70]);
  const bronze=mat([84,92,96]), canvas=mat([236,224,196]), ink=mat([60,52,44]), timber=mat([92,62,44]);
  const face=(mesh,a,b,c,d,m)=>{ surface(mesh,[a,b,c,d],m); surface(mesh,[d,c,b,a],m); };

  // A wall painter: u along the wall, z up, `out` proud of it.
  // "s" is a south wall at y=at, "e" an east wall at x=at (u runs north).
  function wall(mesh,side,mid,at) {
    const point=(u,z,out=0)=>side==="s"?[mid+u,at+out,z]:[at+out,mid-u,z];
    const slab=(u,z,w,h,m,out=.04,thick=.06)=>side==="s"
      ? box(mesh,mid+u,at+out-thick/2,z,w,thick,h,m)
      : box(mesh,at+out-thick/2,mid-u,z,thick,w,h,m);
    const head=(u,spring,r,m,out)=>{
      for(let i=0;i<8;i++) {
        const a=Math.PI*i/8, b=Math.PI*(i+1)/8;
        face(mesh,point(u,spring,out),point(u+r*Math.cos(a),spring+r*Math.sin(a),out),
          point(u+r*Math.cos(b),spring+r*Math.sin(b),out),point(u,spring,out),m);
      }
    };
    // A moulded ring round an arched head.
    const ring=(u,spring,r,thick,m,out)=>{
      const p=(t,radius)=>point(u+radius*Math.cos(t),spring+radius*Math.sin(t),out);
      for(let i=0;i<8;i++) {
        const a=Math.PI*i/8, b=Math.PI*(i+1)/8;
        face(mesh,p(a,r),p(a,r+thick),p(b,r+thick),p(b,r),m);
      }
    };
    return {point,slab,head,ring};
  }
  const spread=(length,count,i)=>-length/2+(i+.5)*length/count;

  function hip(mesh,x0,y0,x1,y1,z,h,m) {
    const w=x1-x0, d=y1-y0, inset=Math.min(w,d)/2, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const a=[x0,y0,z], b=[x1,y0,z], c=[x1,y1,z], e=[x0,y1,z];
    const p=w>=d?[x0+inset,cy,z+h]:[cx,y0+inset,z+h];
    const q=w>=d?[x1-inset,cy,z+h]:[cx,y1-inset,z+h];
    if(w>=d) {
      face(mesh,e,c,q,p,m); face(mesh,a,b,q,p,m); surface(mesh,[b,c,q,q],m); surface(mesh,[e,a,p,p],m);
    } else {
      face(mesh,b,c,q,p,m); face(mesh,a,e,q,p,m); surface(mesh,[c,e,q,q],m); surface(mesh,[a,b,p,p],m);
    }
  }
  // A window with a pale surround, optionally with open shutters at its sides.
  function casement(W,u,z,width,height,surround=frame,blinds) {
    W.slab(u,z-.07,width+.16,height+.14,surround,.035);
    W.slab(u,z,width,height,glass,.055);
    W.slab(u,z,.04,height,surround,.065);
    W.slab(u,z-.12,width+.24,.07,surround,.1,.12);
    if(blinds) for(const du of [-1,1]) W.slab(u+du*(width/2+.14),z,.15,height,blinds,.07);
  }
  // A sloping awning over a shop window, with its name as a dark line.
  function awning(mesh,W,u,z,width,m) {
    const a=W.point(u-width/2,z+.42,.03), b=W.point(u+width/2,z+.42,.03);
    const c=W.point(u+width/2,z+.06,.5), d=W.point(u-width/2,z+.06,.5);
    face(mesh,a,b,c,d,m);
    face(mesh,d,c,W.point(u+width/2,z-.08,.5),W.point(u-width/2,z-.08,.5),m);
    for(let i=0;i<Math.floor(width/.22)-1;i++) W.slab(u-width/2+.25+i*.22,z-.04,.12,.05,ink,.52,.02);
  }

  // One house front on Marmontova. variant: 0 sulphur baths, 1 white with green
  // shutters, 2 beige with an iron balcony and a flag, 3 cream with awnings.
  function marmontFront(mesh,o) {
    const {x,y,w,d,variant:v=0}=o, cx=x+w/2, cy=y+d/2, bw=w-.3, bd=d-.12;
    const renders=[[238,214,188],[242,238,226],[226,200,166],[240,222,176]];
    const render=mat(renders[v%4],"stucco");
    const ground=1.6, floor=1.18, floors=3, H=ground+floor*floors+(v===0?.12:v===1?-.1:v===2?.22:0);
    box(mesh,cx,cy,.05,bw,bd,ground,v===1?trim:stone);
    box(mesh,cx,cy,ground+.05,bw,bd,H-ground,render);
    for(const [z,h,grow] of [[ground,.14,.18],[H,.14,.2],[H+.14,.12,.34]])
      box(mesh,cx,cy,z,bw+grow*.6,bd+grow*.3,h,trim);
    hip(mesh,x+.1,y+.04,x+w-.1,y+d-.04,H+.26,w>3?1.15:.6,tile);
    const E=wall(mesh,"e",cy,cx+bw/2), S=wall(mesh,"s",cx,cy+bd/2);
    const bays=Math.max(2,Math.round(bd/1.3)), pitch=bd/bays;
    for(let i=0;i<Math.floor(bw/1.2);i++) for(let f=0;f<floors;f++)
      casement(S,spread(bw,Math.floor(bw/1.2),i),ground+.28+f*floor,.4,.66,trim);
    if(v!==0) for(const z of [.5,.85,1.2]) E.slab(0,z,bd,.035,shade,.012);
    for(let i=0;i<bays;i++) {
      const u=spread(bd,bays,i);
      // Shop windows under arches.
      E.slab(u,.1,pitch*.62,.98,glass,.05); E.head(u,1.08,pitch*.31,glass,.05);
      E.ring(u,1.08,pitch*.31,.09,trim,.07);
      E.slab(u,.1,.04,.98,frame,.065);
      for(let f=0;f<floors;f++) {
        const z=ground+.28+f*floor;
        if(v===1 && f===2) {
          E.slab(u,z-.06,.56,.76,trim,.035); E.head(u,z+.7,.28,trim,.035);
          E.slab(u,z,.44,.7,shutter,.06); E.head(u,z+.7,.22,shutter,.06);
          E.slab(u,z,.04,.88,ink,.07);
        } else if(v===1) casement(E,u,z,.34,.7,trim,shutter);
        else {
          casement(E,u,z,.44,.72,frame);
          E.slab(u,z+.84,.68,.08,trim,.12,.14);
          if(v===0 && (f<2) && (i+f)%3!==2) {
            // The maroon roller blinds of the baths, pushed out from the sill.
            face(mesh,E.point(u-.24,z+.7,.07),E.point(u+.24,z+.7,.07),E.point(u+.24,z+.28,.3),E.point(u-.24,z+.28,.3),maroon);
          }
          if(v===0 && f===2) E.slab(u,z+.4,.44,.32,maroon,.075);
          if(v===2 || v===3) E.slab(u,z-.3,.5,.16,shade,.04);
        }
      }
    }
    if(v===0) {
      // Dark bronze figures stand on the piers, masks and ribbons above them.
      for(let i=0;i<=bays;i++) {
        const u=-bd/2+i*pitch+(i===0?.12:i===bays?-.12:0), base=ground+floor*.55;
        E.slab(u,base,.1,.5,trim,.08);
        E.slab(u,base+.42,.34,.16,bronze,.17,.18);
        E.slab(u,base+.58,.18,.46,bronze,.15,.14);
        E.slab(u,base+.98,.4,.1,bronze,.13,.1);
        E.slab(u,base+1.08,.17,.18,bronze,.17,.14);
        E.slab(u,H-.34,.22,.2,bronze,.1,.1);
        for(let k=0;k<4;k++) E.slab(u+(k%2?.05:-.05),H-.52-k*.17,.09,.17,bronze,.08,.06);
      }
      // The gilt name over the first floor.
      E.slab(0,ground+floor+.02,bd*.5,.2,canvas,.06);
      for(let i=0;i<14;i++) E.slab(-bd*.22+i*bd*.034,ground+floor+.06,.06,.1+(i%3)*.02,ink,.09);
    }
    if(v===1) awning(mesh,E,pitch*.5,1.28,pitch*1.5,canvas);
    if(v===2 || v===3) {
      const z=ground+floor+.12, u=v===2?pitch*.45:-pitch*.5, length=pitch*(v===2?1.9:1.15);
      E.slab(u,z-.02,length,.13,trim,.42,.46);
      for(const du of [-length/2+.14,length/2-.14]) E.slab(u+du,z-.38,.14,.36,shade,.22,.24);
      E.slab(u,z+.54,length,.05,whiteIron,.42,.05);
      for(let k=0;k<=Math.floor(length/.18);k++) E.slab(u-length/2+.03+k*(length-.06)/Math.floor(length/.18),z+.11,.035,.43,whiteIron,.41,.04);
      awning(mesh,E,v===2?-pitch*.5:pitch*.45,1.22,pitch*1.55,canvas);
    }
    if(v===2) {
      // The flag leans out from the second floor.
      const z=ground+floor*2+.2, tip=E.point(-.1,z+.7,.7);
      face(mesh,E.point(-.1,z,.02),E.point(-.06,z,.02),tip,tip,iron);
      for(const [i,c] of [[200,52,52],[240,240,236],[42,68,140]].entries())
        face(mesh,E.point(-.1,z+.7-i*.14,.68),E.point(.34,z+.5-i*.14,.5),E.point(.34,z+.36-i*.14,.5),E.point(-.1,z+.56-i*.14,.68),mat(c));
    }
    E.slab(-bd/2+.08,.1,.06,H-.2,iron,.12,.05);
  }

  // The polished pale paving: a light field, two dark borders along the street
  // and rose bands across it.
  function marmontPaving(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2;
    const field=mat([232,226,214],"pavers"), band=mat([208,184,170],"pavers"), border=mat([176,170,162],"pavers");
    for(let j=0;j<d;j++) {
      box(mesh,cx,y+j+.5,.05,w-.02,1,.012,j%2?field:mat([224,218,208],"pavers"));
      if(j%3===0) box(mesh,cx,y+j+.5,.064,w-.5,.22,.008,band);
      else if(j%3===2) box(mesh,cx,y+j+.5,.064,.42,.42,.008,band,1,Math.PI/4);
    }
    for(const dx of [-w/2+.2,w/2-.2]) box(mesh,cx+dx,y+d/2,.066,.14,d,.008,border);
  }

  // The street's lamps: a slim grey post carrying a shallow upturned dish.
  function marmontLamp(mesh,o) {
    const x=o.x+.5, y=o.y+.5, post=mat([138,142,144]), dish=mat([170,172,170]), light=mat([250,242,214]);
    lathe(mesh,x,y,.05,[[0,.13],[.08,.08],[2.35,.065]],8,post);
    lathe(mesh,x,y,2.4,[[0,.09],[.2,.36],[.25,.38]],12,light);
    lathe(mesh,x,y,2.65,[[0,.4],[.07,.38],[.12,.06]],12,dish);
  }

  // A honey stone villa behind its garden wall: arched windows between slender
  // columns, long balustraded balconies and a heavy bracketed cornice.
  function parkVilla(mesh,o) {
    const {x,y,w,d,variant:v=0}=o, cx=x+w/2;
    const render=mat(v%2?[232,204,160]:[224,192,146],"ashlar"), base=mat(v%2?[208,184,148]:[198,170,132],"ashlar");
    const pale=mat([242,222,184],"stucco"), rail=mat([46,50,52]), wallStone=mat([206,200,186],"stone");
    const x0=x+.3, x1=x+w-.45, y0=y+.2, y1=y+d-2.1, bw=x1-x0, bd=y1-y0, mx=(x0+x1)/2, my=(y0+y1)/2;
    const ground=1.55, floor=1.38, H=ground+floor*2;
    box(mesh,mx,my,.05,bw,bd,ground,base);
    box(mesh,mx,my,ground+.05,bw,bd,floor*2,render);
    for(const [z,h,grow] of [[ground,.16,.18],[ground+floor,.12,.12],[H,.16,.22],[H+.16,.14,.5]])
      box(mesh,mx,my,z,bw+grow,bd+grow,h,pale);
    box(mesh,mx,my,H+.3,bw-.1,bd-.1,.06,mat([188,150,120],"pavers"));
    const S=wall(mesh,"s",mx,y1), E=wall(mesh,"e",my,x1);
    for(const [W,length,count] of [[S,bw,4],[E,bd,3]]) {
      for(const z of [.45,.8,1.15]) W.slab(0,z,length,.035,shade,.012);
      for(let i=0;i<Math.floor(length/.3);i++) W.slab(spread(length,Math.floor(length/.3),i),H+.02,.12,.15,base,.2,.14);
      for(let i=0;i<count;i++) {
        const u=spread(length,count,i), door=W===S && i===1;
        W.slab(u,.1,.5,door?1.05:.82,door?timber:glass,.05); W.head(u,door?1.15:.92,.25,door?timber:glass,.05);
        for(let f=0;f<2;f++) {
          const z=ground+.28+f*floor;
          W.slab(u,z,.42,.66,glass,.05); W.head(u,z+.66,.21,glass,.05);
          W.slab(u,z,.035,.84,pale,.065);
          W.ring(u,z+.66,.21,.08,pale,.07);
          for(const du of [-.3,.3]) { W.slab(u+du,z,.09,.72,pale,.09,.09); W.slab(u+du,z+.68,.14,.08,pale,.11,.12); }
        }
      }
      // Balconies: one long one on the first floor, a short one above.
      for(const [z,span] of [[ground+.02,W===S?length*.74:length*.4],[ground+floor+.02,W===S?length*.26:0]]) {
        if(!span) continue;
        W.slab(0,z,span,.13,pale,.4,.44);
        for(let k=0;k<=Math.floor(span/.2);k++) W.slab(-span/2+.05+k*(span-.1)/Math.floor(span/.2),z+.13,.07,.26,pale,.38,.07);
        W.slab(0,z+.39,span,.07,pale,.41,.12);
        for(const du of [-span/2+.18,span/2-.18]) W.slab(du,z-.26,.12,.26,base,.24,.28);
      }
    }
    // The roof railing and a chimney.
    for(let k=0;k<=10;k++) box(mesh,x0+k*bw/10,y1+.02,H+.3,.05,.05,.32,rail);
    for(let k=0;k<=8;k++) box(mesh,x1+.02,y0+k*bd/8,H+.3,.05,.05,.32,rail);
    box(mesh,mx,y1+.02,H+.62,bw,.05,.05,rail); box(mesh,x1+.02,my,H+.62,.05,bd,.05,rail);
    box(mesh,x0+.6,y0+.6,H+.3,.34,.34,.6,base);
    // The garden: a cypress, a palm and shrubs behind a low wall with railings.
    const leaf=mat([84,128,70]), dark=mat([54,92,62]), yard=y+d-.35;
    box(mesh,mx,(y1+yard)/2,.05,bw,yard-y1,.05,mat([140,150,104],"grass"));
    lathe(mesh,x0+.3,y1+.75,.1,[[0,.1],[.35,.3],[1.6,.24],[2.7,.02]],8,dark);
    box(mesh,x1-.55,y1+.9,.1,.12,.12,1.0,timber);
    for(let i=0;i<7;i++) {
      const a=i*Math.PI*2/7, px=x1-.55+Math.cos(a)*.6, py=y1+.9+Math.sin(a)*.6;
      const side=[-Math.sin(a)*.12,Math.cos(a)*.12], mid=[(x1-.55+px)/2,(y1+.9+py)/2,1.38];
      face(mesh,[x1-.55,y1+.9,1.1],[mid[0]+side[0],mid[1]+side[1],mid[2]],[px,py,1.05],[mid[0]-side[0],mid[1]-side[1],mid[2]],leaf);
    }
    for(let i=0;i<5;i++) box(mesh,x0+.8+i*(bw-1.6)/4,yard-.4,.1,.4,.32,.22+noise(i,v,739)*.24,i%2?leaf:dark);
    const gate=x0+bw*.375, edge=x+w-.2;
    for(const [from,to] of [[x+.1,gate-.35],[gate+.35,edge]]) {
      box(mesh,(from+to)/2,yard,.05,to-from,.24,.55,wallStone);
      for(let k=0;k<=Math.floor((to-from)/.2);k++) box(mesh,from+.04+k*.2,yard,.6,.04,.04,.55,rail);
      box(mesh,(from+to)/2,yard,1.02,to-from,.04,.05,rail);
    }
    for(const px of [x+.12,gate-.4,gate+.4,edge]) { box(mesh,px,yard,.05,.2,.3,1.2,wallStone); box(mesh,px,yard,1.25,.28,.36,.08,pale); }
    box(mesh,edge,(y1+yard)/2,.05,.16,yard-y1,.55,wallStone);
  }

  // The broad plane trees that shade the street.
  function planeTree(mesh,o) {
    const x=o.x+.5, y=o.y+.5, bark=mat([150,134,104]), leaves=[mat([106,146,76]),mat([128,160,80]),mat([86,128,72])];
    lathe(mesh,x,y,.05,[[0,.2],[.2,.14],[2.0,.11]],7,bark);
    const clumps=[[0,0,2.0,.82],[-.55,.15,1.85,.55],[.55,-.1,2.15,.55],[.1,.4,2.35,.5]];
    clumps.forEach(([dx,dy,z,r],i)=>lathe(mesh,x+dx,y+dy,z,[[0,r*.5],[r*.35,r],[r*.9,r*.82],[r*1.3,r*.2]],9,leaves[(i+o.variant)%3]));
  }

  // Vila Plevna on Livanjska, from a photograph of its street corner: a yellow
  // Secession villa with white corner pilasters and bands. A square tower of
  // three storeys stands at the corner under a steep grey slate pyramid edged in
  // red, on wide flared eaves; the two-storey house behind it has a slate roof
  // and brick chimneys; a one-storey wing to the west carries a balustraded
  // terrace with flowerpots; a little timber porch roof on the east; white
  // stone window frames; and a low rubble stone wall along the pavement. The
  // real villa is about 10 × 12 m, so three tiles by three.
  const yellow=mat([226,196,96],"stucco"), yellowShade=mat([210,178,84],"stucco"), white=mat([240,236,222],"stucco");
  const slate=mat([112,116,122]), slateDark=mat([92,96,102]), ridgeRed=mat([170,72,52]), brick=mat([150,84,62],"brick");
  const rubble=mat([196,190,176],"stone"), baluster=mat([218,212,198],"ashlar"), leafDark=mat([48,82,56]), pot=mat([182,92,58]);
  function pyramid(mesh,cx,cy,z,half,h,m,edge) {
    const a=[cx-half,cy-half,z], b=[cx+half,cy-half,z], c=[cx+half,cy+half,z], d=[cx-half,cy+half,z], t=[cx,cy,z+h];
    for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) face(mesh,p,q,t,t,m);
    for(const p of [b,c,d]) box(mesh,(p[0]+cx)/2,(p[1]+cy)/2,z+h/2-.06,.06,.06,.12,edge);
    box(mesh,cx,cy,z+h-.05,.05,.05,.35,iron);
  }
  function framedWindow(mesh,side,u,at,z,w,h) {
    if(side==="s") {
      box(mesh,u,at+.02,z-.08,w+.16,.05,h+.16,white,1.1);
      box(mesh,u,at+.05,z,w,.05,h,glass);
    } else {
      box(mesh,at+.02,u,z-.08,.05,w+.16,h+.16,white,1.1);
      box(mesh,at+.05,u,z,.05,w,h,glass);
    }
  }
  function vilaPlevna(mesh,o) {
    const x0=o.x+.15, y0=o.y+.15, x1=o.x+o.w-.15, y1=o.y+o.d-.15, fh=1.25;
    // The house behind: two storeys, slate roof, chimneys.
    const hx0=x0+.1, hx1=x1-.5, hy0=y0+.1, hy1=y1-1.2, hz=2*fh+.2;
    box(mesh,(hx0+hx1)/2,(hy0+hy1)/2,.05,hx1-hx0,hy1-hy0,hz,yellowShade);
    for(let f=0;f<2;f++) for(const u of [hx0+.45,hx0+1.2]) framedWindow(mesh,"s",u,hy1,.5+f*fh,.28,.55);
    box(mesh,(hx0+hx1)/2,(hy0+hy1)/2,hz,hx1-hx0+.3,hy1-hy0+.3,.08,white);
    hip(mesh,hx0-.15,hy0-.15,hx1+.15,hy1+.15,hz+.08,.75,slate);
    for(const [u,v] of [[hx0+.6,hy0+.5],[hx1-.6,hy0+.4]]) {
      box(mesh,u,v,hz+.3,.28,.28,1.0,brick); box(mesh,u,v,hz+1.3,.34,.34,.08,slateDark);
    }
    // The west wing with the balustraded terrace on its roof.
    const wx0=x0, wx1=x0+1.3, wy0=y1-1.4, wy1=y1-.35, wz=1.3;
    box(mesh,(wx0+wx1)/2,(wy0+wy1)/2,.05,wx1-wx0,wy1-wy0,wz,yellow);
    framedWindow(mesh,"s",(wx0+wx1)/2,wy1,.45,.4,.35);
    box(mesh,(wx0+wx1)/2,(wy0+wy1)/2,wz,wx1-wx0+.1,wy1-wy0+.1,.1,baluster);
    for(let u=wx0+.1;u<wx1;u+=.16) box(mesh,u,wy1-.02,wz+.1,.06,.06,.3,baluster);
    for(let v=wy0+.1;v<wy1;v+=.16) box(mesh,wx0+.04,v,wz+.1,.06,.06,.3,baluster);
    box(mesh,(wx0+wx1)/2,wy1-.02,wz+.4,wx1-wx0,.1,.07,baluster);
    for(const u of [wx0+.25,wx0+.8]) {
      box(mesh,u,wy1-.25,wz+.1,.18,.18,.16,pot);
      lathe(mesh,u,wy1-.25,wz+.26,[[0,.12],[.12,.18],[.25,.04]],6,leafDark);
    }
    // The tower at the corner: three storeys, white pilasters and bands, the
    // ground storey lined out in blocks, and the flared slate pyramid.
    const tw=1.45, tx=x1-tw/2-.35, ty=y1-tw/2-.1, tz=3*fh+.25;
    box(mesh,tx,ty,.05,tw,tw,tz,yellow);
    for(const z of [.05+fh,.05+2*fh]) box(mesh,tx,ty,z,tw+.06,tw+.06,.1,white,1.1);
    for(const [dx,dy] of [[-1,1],[1,1],[1,-1]]) box(mesh,tx+dx*(tw/2-.07),ty+dy*(tw/2-.07),.05,.17,.17,tz,white,1.1);
    for(let z=.3;z<fh;z+=.3) { box(mesh,tx,ty+tw/2+.005,z,tw,.02,.025,yellowShade); box(mesh,tx+tw/2+.005,ty,z,.02,tw,.025,yellowShade); }
    for(let f=0;f<3;f++) {
      framedWindow(mesh,"s",tx,ty+tw/2,.4+f*fh,.28,.62);
      framedWindow(mesh,"e",ty,tx+tw/2,.4+f*fh,.28,.62);
    }
    // The stepped frieze under the eaves.
    box(mesh,tx,ty+tw/2+.02,tz-.45,tw-.4,.04,.22,white,1.1);
    box(mesh,tx+tw/2+.02,ty,tz-.45,.04,tw-.4,.22,white,1.1);
    box(mesh,tx,ty,tz,tw+.75,tw+.75,.08,slateDark);
    box(mesh,tx,ty+(tw+.75)/2,tz-.02,tw+.75,.04,.1,ridgeRed);
    box(mesh,tx+(tw+.75)/2,ty,tz-.02,.04,tw+.75,.1,ridgeRed);
    pyramid(mesh,tx,ty,tz+.08,tw/2+.2,1.9,slate,ridgeRed);
    // The timber porch roof on the east side, and the street sign.
    box(mesh,x1-.25,ty-tw/2-.55,1.4,.5,.9,.06,slateDark);
    for(const v of [ty-tw/2-.95,ty-tw/2-.2]) box(mesh,x1-.05,v,.05,.06,.06,1.35,mat([52,74,58]));
    box(mesh,tx+.25,ty+tw/2+.06,1.2,.3,.03,.18,mat([40,60,120]));
    // The low rubble wall along the street, with a gate pier at the east end.
    for(const [ax,ay,bx,by] of [[o.x+.05,o.y+o.d-.1,o.x+o.w-.05,o.y+o.d-.1],[o.x+o.w-.1,o.y+.05,o.x+o.w-.1,o.y+o.d-.05]]) {
      const len=Math.hypot(bx-ax,by-ay), cx=(ax+bx)/2, cy=(ay+by)/2, along=ax===bx;
      box(mesh,cx,cy,.02,along?.18:len,along?len:.18,.55,rubble);
      for(let s=.2;s<len;s+=.33) box(mesh,along?ax+.09:ax+s,along?ay+s:ay+.09,.1+(s*7%3)*.12,along?.02:.2,along?.2:.02,.03,shade);
    }
    box(mesh,o.x+o.w-.12,o.y+.15,.02,.3,.3,1.0,rubble);
  }

  const types={marmontFront,marmontPaving,marmontLamp,parkVilla,planeTree,vilaPlevna};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  return {draw,types:Object.keys(types)};
})();
