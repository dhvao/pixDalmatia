"use strict";

// Trg Gaje Bulata: the Croatian National Theatre (HNK) and the buildings round
// its square, drawn from a photograph of the facade and aerial views. The
// theatre faces east across the square, with the battered Venetian bastion to
// its south and the long dormered house to its north. The ochre corner house
// stands over the square to the east, the grey Prima block with its round
// rooftop pavilion and the small brown house beyond it. The tall house of
// Marmontova 3 stands south of the theatre, toward Prokurative.
//
// draw(mesh,o) returns true when it drew one of the types below.
// The camera sees only south (+y), east (+x) and top faces.
const GajeBulata=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});

  const ochre=mat([255,222,122],"stucco"), ochreDeep=mat([236,198,104],"stucco");
  const white=mat([232,227,212],"ashlar"), chalk=mat([244,240,228],"ashlar"), weathered=mat([190,182,164],"ashlar");
  const statue=mat([226,224,214],"stucco"), timber=mat([66,45,38]), timberLit=mat([100,68,52]);
  const glass=mat([62,80,98]), pane=mat([128,156,168]), frame=mat([86,52,44]);
  const poster=mat([166,40,52]), ink=mat([238,214,190]), iron=mat([52,58,60]), lamp=mat([250,222,150]);
  const marblePink=mat([166,124,112],"stone");
  const tile=mat([196,104,70],"pantile"), tileDeep=mat([176,90,64],"pantile");
  const step=mat([214,208,194],"ashlar");
  const metalFrame=mat([208,208,204]);
  const flagRed=mat([200,52,52]), flagWhite=mat([240,240,236]), flagBlue=mat([42,68,140]);

  // Both windings are offered; culling keeps the one that faces the camera.
  const face=(mesh,a,b,c,d,m)=>{ surface(mesh,[a,b,c,d],m); surface(mesh,[d,c,b,a],m); };

  // A wall painter: u runs along the wall, z up, `out` stands proud of it.
  // "s" is a south wall at y=at, "e" an east wall at x=at.
  function wall(mesh,side,mid,at) {
    const point=(u,z,out=0)=>side==="s"?[mid+u,at+out,z]:[at+out,mid-u,z];
    const slab=(u,z,w,h,m,out=.04,thick=.06)=>side==="s"
      ? box(mesh,mid+u,at+out-thick/2,z,w,thick,h,m)
      : box(mesh,at+out-thick/2,mid-u,z,thick,w,h,m);
    const poly=(points,m,out)=>{
      const p=points.map(([u,z])=>point(u,z,out));
      face(mesh,p[0],p[1],p[2],p[3]||p[2],m);
    };
    // An elliptical ring (r0=0 gives a filled half disc) above `spring`.
    const fan=(u,spring,rx0,rz0,rx1,rz1,m,out,parts=10)=>{
      for(let i=0;i<parts;i++) {
        const a=Math.PI*i/parts, b=Math.PI*(i+1)/parts;
        const p=(t,rx,rz)=>[u+rx*Math.cos(t),spring+rz*Math.sin(t)];
        poly([p(a,rx0,rz0),p(a,rx1,rz1),p(b,rx1,rz1),p(b,rx0,rz0)],m,out);
      }
    };
    const stroke=(a,b,width,m,out)=>{
      const du=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(du,dz)||1;
      const nu=-dz/len*width/2, nz=du/len*width/2;
      poly([[a[0]+nu,a[1]+nz],[b[0]+nu,b[1]+nz],[b[0]-nu,b[1]-nz],[a[0]-nu,a[1]-nz]],m,out);
    };
    return {point,slab,poly,fan,stroke};
  }

  function hip(mesh,x0,y0,x1,y1,z,h,m) {
    const w=x1-x0, d=y1-y0, inset=Math.min(w,d)/2, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const a=[x0,y0,z], b=[x1,y0,z], c=[x1,y1,z], e=[x0,y1,z];
    const p=w>=d?[x0+inset,cy,z+h]:[cx,y0+inset,z+h];
    const q=w>=d?[x1-inset,cy,z+h]:[cx,y1-inset,z+h];
    if(w>=d) {
      face(mesh,e,c,q,p,m); face(mesh,a,b,q,p,m);
      surface(mesh,[b,c,q,q],m); surface(mesh,[e,a,p,p],m);
    } else {
      face(mesh,b,c,q,p,m); face(mesh,a,e,q,p,m);
      surface(mesh,[c,e,q,q],m); surface(mesh,[a,b,p,p],m);
    }
  }

  // A row of balusters between a base and a rail.
  function balustrade(w,u,z,length,height,out) {
    w.slab(u,z,length,.1,white,out+.03,.16);
    const n=Math.max(2,Math.round(length/.24));
    for(let i=0;i<n;i++) w.slab(u-length/2+(i+.5)*length/n,z+.1,.09,height-.2,chalk,out,.1);
    w.slab(u,z+height-.1,length+.08,.1,white,out+.05,.2);
  }

  // The theatre is designed on an 8 x 10 plot, then scaled down about the
  // middle of its east front to the size it takes on the map.
  const theatreScale=.8;
  function theatre(mesh,o) {
    const from=mesh.length, k=theatreScale;
    theatreDesign(mesh,{x:0,y:0,w:8,d:10});
    for(const f of mesh.slice(from)) f.vertices=f.vertices.map(([px,py,pz])=>
      [o.x+o.w+(px-8)*k,o.y+o.d/2+(py-5)*k,.05+(pz-.05)*k]);
  }
  function theatreDesign(mesh,o) {
    const {x,y,w,d}=o, cy=y+d/2, front=x+w-.55, west=x+.05;
    const half=d/2-.2, depth=2.5, back=front-depth, H=7.95;
    // A box u north of the middle of the facade, between x=x0 and x=x1.
    const B=(u,x0,x1,z,width,h,m)=>box(mesh,(x0+x1)/2,cy-u,z,x1-x0,width,h,m);
    const at=(u,v,z)=>[front+v,cy-u,z];

    // The auditorium runs back from the tall front house under a tiled roof.
    B(0,west+.1,back,.05,d-.7,5.5,ochre);
    B(0,west+.05,back,5.55,d-.55,.18,white);
    hip(mesh,west,y+.2,back+.05,y+d-.2,5.73,1.5,tile);
    B(0,west+.45,west+2.0,5.73,3.4,2.0,ochreDeep);
    hip(mesh,west+.35,cy-1.85,west+2.1,cy+1.85,7.73,.8,tileDeep);
    // Its long south side, three storeys of shuttered windows.
    const run=back-west;
    const flank=wall(mesh,"s",(west+back)/2,cy+(d-.7)/2);
    for(let i=0;i<Math.floor(run/.95);i++) {
      const u=-run/2+.6+i*.95;
      for(const [z,h] of [[.45,.95],[2.35,1.05],[4.15,.9]]) {
        flank.slab(u,z-.07,.56,h+.14,white,.03);
        flank.slab(u,z,.38,h,glass,.055);
      }
    }
    flank.slab(0,2.0,run,.12,white,.06,.1);

    // The front house, its plinth and the three great courses across it.
    B(0,back,front,.05,half*2,H,ochre);
    B(0,back-.06,front+.06,.05,half*2+.12,.26,weathered);
    for(const [z,h,grow] of [[2.62,.18,.16],[5.2,.16,.14],[H,.2,.34],[H+.2,.14,.22]])
      B(0,back-grow/2,front+grow/2,z,half*2+grow,h,white);
    const S=wall(mesh,"e",cy,front);
    // Rusticated joints on the ground storey, quoins up the corners.
    for(const z of [.62,1.02,1.42,1.82,2.22]) S.slab(0,z,half*2,.035,ochreDeep,.015);
    const E=wall(mesh,"s",(back+front)/2,cy+half);
    for(const z of [.62,1.02,1.42,1.82,2.22]) E.slab(0,z,depth,.035,ochreDeep,.015);
    for(const z of [.6,3.3,5.85]) for(const u of [-.55,.55]) {
      E.slab(u,z-.07,.6,1.24,white,.03); E.slab(u,z,.42,1.1,glass,.055);
    }

    // Three arched doors in dark timber under pale voussoirs.
    for(const u of [-1.78,0,1.78]) {
      S.slab(u,.12,1.12,1.35,timber,.05);
      S.fan(u,1.47,0,0,.56,.56,timber,.05,8);
      S.slab(u,.12,.05,1.35,timberLit,.065);
      for(const du of [-.28,.28]) {
        S.slab(u+du,.34,.3,.46,timberLit,.065); S.slab(u+du,.92,.3,.44,glass,.065);
      }
      S.fan(u,1.47,.56,.56,.72,.72,chalk,.075,8);
      S.slab(u,2.12,.17,.46,weathered,.12,.1);
      for(const du of [-.65,.65]) S.slab(u+du,.12,.17,1.35,white,.07);
    }
    // Red playbills between and beside the doors.
    for(const u of [-2.74,-.89,.89,2.74]) {
      S.slab(u,.36,.6,1.08,timber,.05);
      S.slab(u,.43,.48,.94,poster,.07);
      S.slab(u,1.08,.3,.09,ink,.08); S.slab(u,.9,.22,.05,ink,.08);
    }
    // Marble niches in the end bays, the memorial plaques above them.
    for(const u of [-3.96,3.96]) {
      S.slab(u,.32,.82,1.18,white,.05);
      S.slab(u,.44,.56,.94,marblePink,.07);
      S.slab(u,1.5,.96,.09,white,.12,.14);
      S.fan(u,1.59,.2,.2,.38,.38,white,.09,6);
      S.fan(u,1.59,0,0,.2,.2,ochreDeep,.07,6);
      S.slab(u,2.12,.62,.4,chalk,.06);
      for(const z of [2.22,2.36]) S.slab(u,z,.46,.04,weathered,.075);
    }

    // The three tall windows of the foyer, each with its own balcony.
    for(const u of [-1.76,0,1.76]) {
      S.slab(u,2.96,1.04,1.46,frame,.035);
      S.fan(u,4.42,0,0,.52,.52,frame,.035,8);
      for(const du of [-.26,.26]) {
        S.slab(u+du,3.08,.4,.74,glass,.055); S.slab(u+du,3.92,.4,.42,pane,.055);
      }
      S.fan(u,4.44,0,0,.4,.4,glass,.055,8);
      for(const a of [.25,.5,.75]) S.stroke([u,4.44],
        [u+.42*Math.cos(Math.PI*a),4.44+.42*Math.sin(Math.PI*a)],.04,frame,.065);
      S.fan(u,4.42,.52,.52,.68,.68,chalk,.075,8);
      S.slab(u,5.04,.16,.2,white,.12,.1);
      for(const du of [-.64,.64]) S.slab(u+du,4.3,.22,.14,white,.09);
      S.slab(u,2.8,1.46,.14,white,.42,.46);
      balustrade(S,u,2.94,1.36,.56,.36);
      for(const du of [-.55,.55]) S.slab(u+du,2.52,.16,.28,weathered,.22,.2);
    }
    // The flag at the middle balcony.
    box(mesh,front+.46,cy,3.5,.05,.05,1.25,iron);
    for(const [i,m] of [flagRed,flagWhite,flagBlue].entries())
      S.poly([[.03,4.7-i*.16],[.42,4.34-i*.16],[.42,4.18-i*.16],[.03,4.54-i*.16]],m,.47);

    // End bays: two white-framed windows, each under a little pediment.
    for(const u of [-3.96,3.96]) for(const [z,h] of [[3.18,1.36],[5.78,1.28]]) {
      S.slab(u,z-.1,.9,h+.22,white,.04);
      S.slab(u,z,.64,h,frame,.06);
      for(const du of [-.14,.14]) {
        S.slab(u+du,z+.08,.22,h*.52,glass,.075); S.slab(u+du,z+h*.68,.22,h*.24,pane,.075);
      }
      S.slab(u,z-.3,.98,.12,white,.14,.16);
      S.slab(u,z+h+.18,1.02,.09,white,.14,.16);
      S.poly([[u-.46,z+h+.27],[u+.46,z+h+.27],[u,z+h+.52]],chalk,.09);
    }
    // Fluted pilasters frame the centre.
    for(const u of [-2.76,2.76]) for(const [z,h] of [[2.8,2.4],[5.36,2.59]]) {
      S.slab(u,z,.56,h,ochreDeep,.08,.1);
      for(const du of [-.14,0,.14]) S.slab(u+du,z+.2,.05,h-.55,ochre,.095);
      S.slab(u,z,.66,.14,white,.13,.14);
      S.slab(u,z+h-.24,.68,.24,chalk,.13,.14);
    }

    // The great fan window with the muses seated in front of it.
    const base=5.38;
    S.fan(0,base,0,0,2.12,2.02,glass,.03,14);
    S.fan(0,base,1.34,1.28,1.41,1.35,frame,.05,14);
    for(let i=1;i<12;i++) {
      const a=Math.PI*i/12;
      S.stroke([0,base],[2.1*Math.cos(a),base+2.0*Math.sin(a)],.055,frame,.055);
    }
    S.fan(0,base,2.12,2.02,2.42,2.32,chalk,.09,14);
    S.slab(0,base+2.22,.24,.38,white,.15,.12);
    S.slab(0,base-.04,4.7,.16,white,.2,.24);
    S.poly([[-2.1,base+.1],[-.5,base+.1],[-.65,base+.62],[-1.3,base+.36]],statue,.12);
    S.poly([[.5,base+.1],[2.1,base+.1],[1.3,base+.36],[.65,base+.62]],statue,.12);
    const figure=(u,z,h)=>{
      const [px,py]=S.point(u,z,.2);
      lathe(mesh,px,py,z,[[0,h*.24],[h*.42,h*.16],[h*.7,h*.12],[h*.78,h*.06]],7,statue);
      lathe(mesh,px,py,z+h*.76,[[0,h*.07],[h*.1,h*.11],[h*.22,h*.04]],7,statue);
    };
    figure(-.7,base+.14,1.05); figure(.7,base+.14,1.05); figure(0,base+.14,1.62);
    S.stroke([0,base+1.25],[.34,base+1.86],.1,statue,.24);
    // Carved sprays in the spandrels.
    for(const u of [-2.3,2.3]) {
      S.slab(u,7.35,.3,.22,chalk,.05); S.slab(u*1.06,7.08,.12,.28,chalk,.05);
    }

    // Attic: balustrade, shell acroteria, two obelisks and the city arms.
    const top=H+.34;
    hip(mesh,back+.1,cy-half+.1,front-.6,cy+half-.1,top,.75,tile);
    B(0,front-.35,front+.02,top,half*2,.12,weathered);
    for(const u of [-1.36,1.36]) balustrade(S,u,top+.1,2.2,.72,-.14);
    const pedestal=(u,width,h)=>{
      B(u,front-.38,front-.02,top+.1,width,h,ochre);
      B(u,front-.44,front+.04,top+.1+h,width+.12,.1,white);
    };
    for(const u of [-2.74,0,2.74]) pedestal(u,.54,.72);
    S.slab(0,top+.24,.3,.42,ochreDeep,-.01);
    for(const u of [-2.74,2.74]) {
      lathe(mesh,front-.2,cy-u,top+.92,[[0,.27],[.16,.27],[.3,.17],[.42,.23],[1.12,.07],[1.28,.12],[1.46,0]],4,ochre,Math.PI/4);
      B(u,front-.38,front-.02,top+1.0,.46,.1,white);
    }
    for(const u of [-4.02,4.02]) {
      S.fan(u,top+.12,0,0,.76,.72,ochreDeep,-.2,9);
      S.fan(u,top+.12,.62,.58,.76,.72,white,-.18,9);
      for(const a of [.2,.35,.5,.65,.8]) S.stroke([u,top+.16],
        [u+.6*Math.cos(Math.PI*a),top+.16+.56*Math.sin(Math.PI*a)],.05,ochre,-.17);
      lathe(mesh,front-.2,cy-u,top+.8,[[0,.09],[.12,.13],[.3,0]],6,ochre);
    }
    S.fan(0,top+.92,0,0,.36,.52,statue,-.1,8);
    S.slab(0,top+.98,.28,.3,weathered,-.08);
    for(const side of [-1,1]) {
      S.poly([[side*.3,top+.92],[side*1.05,top+.92],[side*.7,top+1.18],[side*.38,top+1.4]],statue,-.14);
      S.poly([[side*.5,top+1.2],[side*.86,top+1.46],[side*.66,top+1.52],[side*.44,top+1.4]],weathered,-.12);
    }

    // Flag staffs on the facade, and the wide curved step before the doors.
    for(const u of [-3.15,3.15]) {
      S.slab(u,2.9,.045,2.2,iron,.14,.045);
      S.slab(u,2.45,.4,.06,iron,.18,.1);
    }
    for(const [z,rx,ry] of [[.05,4.0,.52],[.13,3.7,.36]]) {
      const n=12, arc=i=>[rx*Math.cos(Math.PI*i/n),ry*Math.sin(Math.PI*i/n)];
      for(let i=0;i<n;i++) {
        const [au,av]=arc(i), [bu,bv]=arc(i+1);
        face(mesh,at(au,0,z+.08),at(au,av,z+.08),at(bu,bv,z+.08),at(bu,0,z+.08),step);
        face(mesh,at(au,av,z),at(bu,bv,z),at(bu,bv,z+.08),at(au,av,z+.08),step);
      }
    }
  }

  // A window with a pale surround on a wall painter; shutters when given.
  function casement(w,u,z,width,height,surround=white,shutter) {
    w.slab(u,z-.08,width+.18,height+.16,surround,.035);
    w.slab(u,z,width,height,glass,.055);
    w.slab(u,z,.04,height,surround,.065);
    w.slab(u,z-.13,width+.26,.07,surround,.1,.12);
    if(shutter) for(const du of [-1,1]) w.slab(u+du*(width/2+.16),z,.17,height,shutter,.07);
  }
  const spread=(length,count,i)=>-length/2+(i+.5)*length/count;

  // The old Venetian bastion: a battered wall of rough stone with grass and
  // capers along its crown.
  function bastion(mesh,o) {
    const {x,y,w,d}=o, stone=mat([164,146,112],"stone"), dark=mat([138,122,94],"stone");
    const cap=mat([182,168,136],"ashlar"), scrub=mat([128,134,82],"grass");
    const h=3.5, lean=.95;
    const x0=x+.05, x1=x+w-.05, y0=y+.05, y1=y+d-.05;
    face(mesh,[x0,y1,.05],[x1,y1,.05],[x1-lean,y1-lean,h],[x0+.2,y1-lean,h],stone);
    face(mesh,[x1,y0,.05],[x1,y1,.05],[x1-lean,y1-lean,h],[x1-lean,y0+.2,h],dark);
    face(mesh,[x0+.2,y0+.2,h],[x1-lean,y0+.2,h],[x1-lean,y1-lean,h],[x0+.2,y1-lean,h],cap);
    box(mesh,(x0+x1-lean+.2)/2,(y0+y1-lean+.2)/2,h,x1-x0-lean-.2,y1-y0-lean-.2,.12,scrub);
    for(let i=0;i<34;i++) {
      const t=noise(i,3,611), z=.2+noise(i,7,613)*2.9, in_=lean*(z-.05)/(h-.05);
      const south=i%2===0, size=.14+noise(i,9,617)*.2;
      const px=south?x0+.2+t*(x1-x0-in_-.4):x1-in_;
      const py=south?y1-in_:y0+.3+t*(y1-y0-in_-.5);
      box(mesh,px,py,z,size,size,.1+size*.3,i%5===0?scrub:i%3?cap:dark);
    }
    for(let i=0;i<7;i++) box(mesh,x0+.4+noise(i,1,619)*(x1-x0-lean-.6),
      y0+.4+noise(i,2,619)*(y1-y0-lean-.6),h+.1,.36,.36,.22+noise(i,4,619)*.2,scrub);
  }

  // The long pale house east of the theatre: plain rows of windows and a red
  // roof full of dormers.
  function dormerHouse(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, bw=w-.4, bd=d-.4, H=4.9;
    const render=mat([232,222,208],"stucco"), plinth=mat([188,178,160],"ashlar");
    const rose=mat([196,128,108],"stucco");
    box(mesh,cx,cy,.05,bw,bd,H,render);
    box(mesh,cx,cy,.05,bw+.08,bd+.08,.5,plinth);
    box(mesh,cx,cy,H+.05,bw+.24,bd+.24,.16,white);
    hip(mesh,x+.1,y+.1,x+w-.1,y+d-.1,H+.21,1.5,tile);
    const S=wall(mesh,"s",cx,cy+bd/2), E=wall(mesh,"e",cy,cx+bw/2);
    for(const [W,length,count,door] of [[S,bw,5,2],[E,bd,6,4]]) {
      for(let i=0;i<count;i++) {
        const u=spread(length,count,i);
        for(const z of [1.9,3.35]) casement(W,u,z,.42,.82);
        if(i===door) { W.slab(u,.08,.74,1.35,white,.05); W.slab(u,.08,.52,1.18,timber,.07); }
        else casement(W,u,.72,.38,.62);
      }
      W.slab(0,H-.12,length,.1,white,.08,.12);
    }
    // Dormers stand on the two slopes the camera sees.
    for(let i=0;i<4;i++) {
      const v=y+1.0+i*(d-2)/3;
      box(mesh,x+w-.72,v,H+.4,.55,.55,.72,rose);
      box(mesh,x+w-.43,v,H+.54,.03,.3,.42,glass);
      hip(mesh,x+w-1.05,v-.36,x+w-.38,v+.36,H+1.12,.3,tileDeep);
    }
    for(let i=0;i<3;i++) {
      const u=x+1.3+i*(w-2.6)/2;
      box(mesh,u,y+d-.72,H+.4,.55,.55,.72,rose);
      box(mesh,u,y+d-.43,H+.54,.3,.03,.42,glass);
      hip(mesh,u-.36,y+d-1.05,u+.36,y+d-.38,H+1.12,.3,tileDeep);
    }
    for(const v of [y+1.8,y+d-2.2]) box(mesh,cx-.2,v,H+1.1,.32,.32,.85,rose);
  }

  // The brown house beyond the Prima block: arches below, two floors of
  // white-dressed windows, a heavy cornice and a pedimented centre.
  function brownHouse(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, bw=w-.55, bd=d-.55;
    const brown=mat([150,102,70],"stucco"), brownDeep=mat([114,76,52],"stucco");
    const ground=1.4, floor=1.16, H=ground+floor*2;
    box(mesh,cx,cy,.05,bw,bd,ground,mat([190,166,142],"ashlar"));
    box(mesh,cx,cy,ground+.05,bw,bd,floor*2,brown);
    for(const [z,h,grow] of [[ground,.2,.2],[ground+floor,.1,.1],[H,.16,.28],[H+.16,.22,.46]])
      box(mesh,cx,cy,z,bw+grow,bd+grow,h,white);
    box(mesh,cx,cy,H+.38,bw,bd,.42,brown);
    box(mesh,cx,cy,H+.8,bw+.12,bd+.12,.1,white);
    hip(mesh,x+.55,y+.55,x+w-.55,y+d-.55,H+.9,.75,mat([196,104,92],"pantile"));
    const S=wall(mesh,"s",cx,cy+bd/2), E=wall(mesh,"e",cy,cx+bw/2);
    for(const [W,length,count] of [[S,bw,5],[E,bd,3]]) {
      for(const z of [.55,.9,1.25]) W.slab(0,z,length,.04,weathered,.015);
      for(let i=0;i<count;i++) {
        const u=spread(length,count,i), middle=Math.abs(u)<length*.2;
        W.slab(u,.1,.66,.88,glass,.05);
        W.fan(u,.98,0,0,.33,.33,glass,.05,6);
        W.fan(u,.98,.33,.33,.45,.45,white,.07,6);
        for(let f=0;f<2;f++) {
          const z=ground+.24+f*floor;
          casement(W,u,z,.42,.72);
          if(f===0) W.poly([[u-.34,z+.82],[u+.34,z+.82],[u,z+1.0]],chalk,.08);
          else W.slab(u,z+.82,.66,.08,white,.1,.12);
          if(f===1 && middle) {
            W.slab(u,z-.2,.86,.1,white,.3,.34);
            W.slab(u,z+.16,.82,.05,iron,.28,.05);
            for(const du of [-.38,-.19,0,.19,.38]) W.slab(u+du,z-.1,.035,.28,iron,.27,.04);
          }
        }
      }
      // Pilaster strips at the corners and the centre bays.
      for(const u of [-length/2+.08,-length*.215,length*.215,length/2-.08])
        W.slab(u,ground+.2,.14,floor*2-.2,brownDeep,.05);
      W.poly([[-length*.22,H+.82],[length*.22,H+.82],[0,H+1.42]],brown,.05);
      W.stroke([-length*.23,H+.82],[0,H+1.45],.1,white,.07);
      W.stroke([0,H+1.45],[length*.23,H+.82],.1,white,.07);
      W.slab(0,H+.92,.26,.24,chalk,.08);
    }
    for(const [px,py] of [[x+1.2,cy],[x+w-1.4,cy-.4]])
      box(mesh,px,py,H+1.0,.34,.34,.9,brownDeep);
  }

  // Five by seven dot letters for the sign on the Prima block.
  const letters={P:"11110/10001/10001/11110/10000/10000/10000",R:"11110/10001/10001/11110/10100/10010/10001",
    I:"111/010/010/010/010/010/111",M:"10001/11011/10101/10101/10001/10001/10001",
    A:"01110/10001/10001/11111/10001/10001/10001"};
  function lettering(W,text,u,z,cell,m,out) {
    for(const letter of text) {
      const rows=letters[letter].split("/");
      rows.forEach((row,r)=>[...row].forEach((on,c)=>{
        if(on==="1") W.slab(u+c*cell,z+(6-r)*cell,cell,cell,m,out,.03);
      }));
      u+=(rows[0].length+1)*cell;
    }
  }

  // The grey Prima block: a stone-clad box with a long slot window, glazed shops
  // and a round pavilion under a broad white lid on its flat roof.
  function primaBlock(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, bw=w-.35, bd=d-.35;
    const cladding=mat([142,144,148],"stucco"), joint=mat([114,116,122],"stucco");
    const deck=mat([186,184,176],"stucco"), dark=mat([54,62,74]), metal=mat([156,162,166]);
    const lid=mat([226,222,208],"stucco"), shopGlass=mat([76,104,118]);
    const sill=1.5, H=4.5;
    box(mesh,cx,cy,.05,bw-.3,bd-.3,sill,shopGlass);
    box(mesh,cx,cy,sill,bw,bd,H-sill,cladding);
    box(mesh,cx,cy,H,bw+.08,bd+.08,.2,metal);
    box(mesh,cx,cy,H+.2,bw-.35,bd-.35,.04,deck);
    const S=wall(mesh,"s",cx,cy+bd/2), E=wall(mesh,"e",cy,cx+bw/2);
    const S0=wall(mesh,"s",cx,cy+(bd-.3)/2), E0=wall(mesh,"e",cy,cx+(bw-.3)/2);
    for(const [W,low,length] of [[S,S0,bw],[E,E0,bd]]) {
      for(const z of [2.2,2.9,3.6]) W.slab(0,z,length,.04,joint,.015);
      W.slab(-length*.08,2.42,length*.62,.4,dark,.03);
      W.slab(0,sill-.06,length+.1,.16,metal,.16,.2);
      for(let i=0;i<=Math.floor(length/1.1);i++) low.slab(-length/2+.2+i*1.1,.08,.09,sill-.1,metal,.05);
    }
    lettering(S,"PRIMA",bw/2-3.0,3.35,.1,chalk,.06);
    // The drum, its window band, the overhanging lid and the ringed top.
    const px=cx+.6, py=cy-.1, R=Math.min(bw,bd)/2-.4, z=H+.22;
    lathe(mesh,px,py,z,[[0,R-.35],[.25,R-.3]],24,joint);
    lathe(mesh,px,py,z+.25,[[0,R-.3],[.6,R-.3]],24,dark);
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12;
      box(mesh,px+Math.cos(a)*(R-.29),py+Math.sin(a)*(R-.29),z+.25,.07,.07,.6,metal);
    }
    lathe(mesh,px,py,z+.85,[[0,R+.12],[.22,R+.18],[.26,R]],28,lid);
    lathe(mesh,px,py,z+1.11,[[0,R*.62],[.03,R*.62]],28,joint);
    lathe(mesh,px,py,z+1.14,[[0,R*.56],[.03,R*.56]],28,lid);
    // Plant and vents round the pavilion.
    for(const [dx,dy,l,s,h] of [[-4,-2,1.0,.7,.5],[-3.8,.6,.55,.55,.38],[-3.4,2.1,1.3,.5,.3],[3.9,-2.1,.6,.9,.55],[4,1.6,.5,.5,.35]])
      box(mesh,cx+dx*bw/9.65,cy+dy*bd/6.65,H+.22,l,s,h,metal);
  }

  // The ochre corner house across the square: shuttered floors, white enclosed
  // balconies on the east front, a tall pink banner and a busy tile roof.
  function cornerHouse(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, bw=w-.45, bd=d-.45;
    const wallColour=mat([206,158,90],"stucco"), stoneBase=mat([196,182,156],"ashlar");
    const shutter=mat([92,118,104]), banner=mat([208,62,134]), skin=mat([244,226,214]);
    const ground=1.4, floor=1.12, H=ground+floor*3;
    box(mesh,cx,cy,.05,bw,bd,ground,stoneBase);
    box(mesh,cx,cy,ground+.05,bw,bd,floor*3,wallColour);
    for(const [z,h,grow] of [[ground,.14,.14],[H,.14,.2],[H+.14,.12,.34]])
      box(mesh,cx,cy,z,bw+grow,bd+grow,h,white);
    hip(mesh,x+.08,y+.08,x+w-.08,y+d-.08,H+.26,1.45,tile);
    const S=wall(mesh,"s",cx,cy+bd/2), E=wall(mesh,"e",cy,cx+bw/2);
    for(let i=0;i<4;i++) {
      const u=spread(bw,4,i);
      for(let f=0;f<3;f++) casement(S,u,ground+.26+f*floor,.4,.66,white,f===1?shutter:null);
      S.slab(u,.1,.68,1.0,glass,.05); S.slab(u,1.12,.8,.12,iron,.14,.16);
    }
    for(let i=0;i<5;i++) {
      const u=spread(bd,5,i);
      E.slab(u,.1,.62,1.0,i===2?timber:glass,.05);
    }
    S.slab(0,H-.1,bw,.06,white,.05);
    // Banner with a dancer's legs, high on the south front.
    S.slab(bw*.12,ground+.24,bw*.46,floor*3-.4,banner,.09);
    S.stroke([bw*.04,ground+.5],[bw*.1,ground+1.6],.13,skin,.105);
    S.stroke([bw*.1,ground+1.6],[bw*.18,ground+2.3],.18,skin,.106);
    S.stroke([bw*.22,ground+.9],[bw*.1,ground+1.6],.11,skin,.107);
    S.slab(bw*.12,ground+2.75,bw*.36,.12,chalk,.11);
    for(const u of [-bd*.24,-bd*.04,bd*.14]) for(let f=0;f<3;f++) casement(E,u,ground+.26+f*floor,.38,.66);
    // Enclosed balconies stacked toward the north end of the east front.
    for(let f=0;f<3;f++) {
      const z=ground+.1+f*floor, u=bd*.34;
      E.slab(u,z,bd*.26,.12,white,.4,.44);
      E.slab(u,z+.12,bd*.24,.34,chalk,.36,.4);
      E.slab(u,z+.46,bd*.23,.46,pane,.32,.36);
      for(const du of [-.1,0,.1]) E.slab(u+du*bd,z+.46,.04,.46,white,.34,.04);
      E.slab(u,z+.92,bd*.28,.08,weathered,.42,.46);
    }
    // Dormers and chimneys.
    for(const v of [y+1.4,y+d-1.5]) {
      box(mesh,x+w-.8,v,H+.45,.6,.7,.55,wallColour);
      box(mesh,x+w-.49,v,H+.55,.03,.38,.32,glass);
      hip(mesh,x+w-1.2,v-.45,x+w-.42,v+.45,H+1.0,.28,tileDeep);
    }
    box(mesh,cx,y+d-.78,H+.45,.9,.55,.55,wallColour);
    box(mesh,cx,y+d-.5,H+.55,.5,.03,.32,glass);
    hip(mesh,cx-.58,y+d-1.15,cx+.58,y+d-.42,H+1.0,.28,tileDeep);
    for(const [px,py] of [[cx-1,cy-1.2],[cx+.3,cy+.2],[cx-.7,cy+1.3]]) {
      box(mesh,px,py,H+.9,.26,.4,1.0,white); box(mesh,px,py,H+1.9,.34,.48,.08,tileDeep);
    }
  }

  // Marmontova 3: a rusticated ground floor, three storeys of beige-pink render
  // with hooded windows and carved pilasters, and a deep toothed cornice.
  function marmontHouse(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, bw=w-.55, bd=d-.55;
    const render=mat([216,180,152],"stucco"), trim=mat([226,202,178],"stucco");
    const rustic=mat([214,196,176],"ashlar"), carved=mat([178,146,122],"ashlar");
    const ground=1.75, floor=1.3, H=ground+floor*3;
    box(mesh,cx,cy,.05,bw,bd,ground,rustic);
    box(mesh,cx,cy,ground+.05,bw,bd,floor*3,render);
    for(const [z,h,grow] of [[ground,.18,.24],[ground+floor,.16,.3],[H-.16,.12,.1],[H+.08,.18,.5]])
      box(mesh,cx,cy,z,bw+grow,bd+grow,h,trim);
    box(mesh,cx,cy,H+.26,bw-.1,bd-.1,.3,render);
    hip(mesh,x+.4,y+.4,x+w-.4,y+d-.4,H+.56,.8,tileDeep);
    const S=wall(mesh,"s",cx,cy+bd/2), E=wall(mesh,"e",cy,cx+bw/2);
    for(const [W,length,count] of [[S,bw,4],[E,bd,Math.round(bd/1.15)]]) {
      for(const z of [.4,.7,1.0,1.3]) W.slab(0,z,length,.04,carved,.015);
      for(let i=0;i<Math.floor(length/.22);i++) W.slab(spread(length,Math.floor(length/.22),i),H-.04,.1,.12,carved,.2,.14);
      for(let i=0;i<count;i++) {
        const u=spread(length-.5,count,i);
        W.slab(u,.2,.78,1.2,white,.04); W.slab(u,.26,.64,1.08,glass,.06);
        W.slab(u,.26,.05,1.08,metalFrame,.07);
        for(let f=0;f<3;f++) {
          const z=ground+.34+f*floor;
          casement(W,u,z,.46,.7,trim);
          W.slab(u,z-.34,.64,.18,carved,.04);
          W.slab(u,z+.82,.76,.1,trim,.16,.18);
          if(f===0) W.slab(u,z+.92,.2,.12,carved,.09);
        }
      }
      for(const u of [-length/2+.14,length/2-.14]) {
        W.slab(u,ground+.2,.24,floor*3-.4,trim,.06,.08);
        for(const z of [ground+.7,ground+floor+.7]) {
          W.slab(u,z,.16,.34,carved,.09); W.slab(u,z+.34,.24,.1,carved,.1);
        }
      }
    }
    // The drain pipe beside the corner bay.
    E.slab(-bd*.2,.1,.07,H-.2,iron,.2,.07);
  }

  // The black cast lamps in front of the theatre doors.
  function squareLamp(mesh,o) {
    const x=o.x+.5, y=o.y+.5;
    lathe(mesh,x,y,.05,[[0,.2],[.14,.16],[.22,.08],[1.95,.045],[2.05,.09]],8,iron);
    lathe(mesh,x,y,2.1,[[0,.1],[.36,.2]],6,lamp);
    lathe(mesh,x,y,2.46,[[0,.26],[.14,.1],[.28,0]],6,iron);
  }

  // The round white tubs of dwarf palms that ring the square.
  // The platform of the little bus station: a kerb, a glazed canopy, benches,
  // the timetable and the blue stop sign. Bay lines are painted beside it.
  function busStation(mesh,o) {
    const {x,y,d}=o, cy=y+d/2;
    const paving=mat([206,200,188],"pavers"), kerb=mat([238,196,62]), post=mat([70,82,96]);
    const roof=mat([118,160,176]), blue=mat([34,96,172]), white=mat([240,240,236]), bus=mat([244,196,40]);
    box(mesh,x+.45,cy,.05,.9,d-.1,.1,paving);
    box(mesh,x+.94,cy,.05,.1,d-.1,.12,kerb);
    for(const v of [.9,3.5,6.1]) box(mesh,x+.14,y+v,.15,.09,.09,1.95,post);
    box(mesh,x+.45,cy,2.1,1.0,d-1.2,.1,roof);
    box(mesh,x+.96,cy,2.08,.08,d-1.2,.15,white);
    for(const v of [2.1,4.8]) {
      box(mesh,x+.3,y+v,.15,.3,1.3,.28,post);
      box(mesh,x+.3,y+v,.43,.34,1.4,.08,timberLit);
      box(mesh,x+.15,y+v,.55,.07,1.4,.34,timberLit);
    }
    box(mesh,x+.16,y+3.5,.8,.08,.7,.8,white);
    for(let i=0;i<5;i++) box(mesh,x+.21,y+3.5,.9+i*.13,.02,.5,.04,post);
    // The sign: a yellow bus on a blue plate.
    box(mesh,x+.6,y+d-.25,.15,.08,.08,2.5,post);
    box(mesh,x+.6,y+d-.25,2.65,.08,.62,.62,blue);
    box(mesh,x+.66,y+d-.25,2.82,.03,.4,.26,bus);
    box(mesh,x+.69,y+d-.25,2.94,.02,.32,.1,white);
    for(const v of [-.12,.12]) box(mesh,x+.68,y+d-.25+v,2.77,.03,.09,.09,post);
    // Painted bay lines along the kerb.
    for(const v of [.3,d-.3]) box(mesh,x+1.75,y+v,.055,1.5,.1,.008,kerb);
    for(let v=.5;v<d-.5;v+=.7) box(mesh,x+2.5,y+v,.055,.1,.4,.008,kerb);
  }

  function palmTub(mesh,o) {
    const x=o.x+.5, y=o.y+.5, leaf=mat([104,146,78]), dark=mat([78,120,66]);
    lathe(mesh,x,y,.05,[[0,.3],[.1,.4],[.4,.45],[.46,.42]],12,white);
    lathe(mesh,x,y,.51,[[0,.38],[.02,.38]],12,mat([112,88,66],"earth"));
    box(mesh,x,y,.5,.12,.12,.28,timber);
    for(let i=0;i<9;i++) {
      const a=i*Math.PI*2/9+o.variant, r=.46+noise(i,o.variant,631)*.14, z=.86+noise(i,o.variant,633)*.34;
      const side=[-Math.sin(a)*.1,Math.cos(a)*.1], tip=[x+Math.cos(a)*r,y+Math.sin(a)*r,z];
      face(mesh,[x,y,.74],[x+Math.cos(a)*r*.55+side[0],y+Math.sin(a)*r*.55+side[1],z+.14],tip,
        [x+Math.cos(a)*r*.55-side[0],y+Math.sin(a)*r*.55-side[1],z+.14],i%2?leaf:dark);
    }
  }

  const types={theatre,bulataBastion:bastion,bulataDormers:dormerHouse,bulataBrown:brownHouse,
    bulataPrima:primaBlock,bulataCorner:cornerHouse,bulataMarmont:marmontHouse,squareLamp,palmTub,busStation};
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  return {draw,types:Object.keys(types)};
})();
