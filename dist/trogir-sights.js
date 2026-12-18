"use strict";

// The sights of Trogir: the cathedral of St Lawrence and its bell tower, Kamerlengo
// castle and St Mark's tower, the Land and Sea Gates, the Loggia, the clock tower,
// the town hall and the Duke's palace, the Dominican complex, St John's, the
// glorietta and the Batarija pitch. Each is drawn from its footprint; the
// ones with a door onto the street face south or east, the sides the camera sees.
const TrogirSights=(()=>{
  const {box,lathe,surface,noise}=World;
  const {mat,pick,chance,kit,palette:P}=TrogirArt;
  const {stone,stoneDark,stoneWarm,white,voidInk,wood,woodDark,iron,glassBlue,plaster,roofs,awnings,red,gold,lawn}=P;
  const slab=mat([204,196,178],"ashlar"), slate=mat([150,142,130],"ashlar"), lead=mat([138,150,146]);
  const limestone=mat([232,224,202],"ashlar"), cream=mat([228,214,176],"stucco"), rose=mat([214,150,120],"stucco");
  const lion=mat([236,230,210]), bronze=mat([112,96,62]), rosette=mat([180,60,52]);
  const gravel=mat([196,188,170],"pavers"), turf=[mat([66,122,64],"grass"),mat([72,128,70],"grass")];
  const line=mat([240,244,236]), net=mat([210,214,210]), blueSky=mat([96,160,196]);

  // An arch (round head) on a south or east face, `r` radius, built of ten wedges.
  function arch(K,u,n,z,r,m,facing,thick=.16,deep=.1) {
    const pt=(a,rr)=>facing?K.at(u+rr*Math.cos(a),n,z+r+rr*Math.sin(a)):K.at(u,n+rr*Math.cos(a),z+r+rr*Math.sin(a));
    for(let i=0;i<10;i++) { const a=i*Math.PI/10, b=(i+1)*Math.PI/10; K.both([pt(a,r),pt(a,r+thick),pt(b,r+thick),pt(b,r)],stone); }
    if(facing) { K.block(u,n,z,2*r,deep,r,m); K.block(u,n+.0,z+r*.98,2*r*.78,deep,r*.18,m); K.block(u,n,z+r*1.12,r*.8,deep,r*.1,m); }
    else { K.block(u,n,z,deep,2*r,r,m); K.block(u,n,z+r*.98,deep,2*r*.78,r*.18,m); K.block(u,n,z+r*1.12,deep,r*.8,r*.1,m); }
  }
  // A round tower on the footprint's middle: rings of masonry, a machicolated top.
  function round(K,u,n,z,r,h,m,{crown=true,roof=null,slits=true,merlon=slab,plinth=true}={}) {
    if(plinth) K.oval(u,n,z,[[0,r+.18],[.4,r+.12],[.5,r]],stoneDark,16);
    K.oval(u,n,z+.45,[[0,r],[h-.5,r*.97]],m,16);
    if(crown) {
      K.oval(u,n,z+h-.1,[[0,r*.97],[.14,r+.16],[.3,r+.16]],stone,16);          // corbelled gallery
      K.oval(u,n,z+h+.2,[[0,r+.1],[.12,r+.1]],slab,16);
      const count=Math.max(8,Math.round(r*7));
      for(let i=0;i<count;i++) { const a=i*Math.PI*2/count; K.block(u+Math.cos(a)*(r+.02),n+Math.sin(a)*(r+.02),z+h+.32,Math.min(.46,r*.5),.22,.34,merlon,a+Math.PI/2); }
    }
    if(roof) K.oval(u,n,z+h+.2,roof,mat([172,92,66],"pantile"),16);
    if(slits) for(const a of [.35,.9,1.5,2.1]) K.block(u+Math.cos(a)*(r+.02),n+Math.sin(a)*(r+.02),z+h*.45,.1,.1,.55,voidInk,a+Math.PI/2);
  }
  // a pointed Gothic light with a stone frame, on the south or east wall
  function gothic(K,u,n,z,wd,hgt,facing,filled=voidInk) {
    const f=facing?K.d/2:K.w/2;
    const b=(a,c,zz,l,s,h,m)=>facing?K.block(u+a,f+c,zz,l,s,h,m):K.block(f+c,n+a,zz,s,l,h,m);
    b(0,.02,z,wd,.07,hgt-.2,filled);
    b(0,.02,z+hgt-.2,wd*.7,.07,.14,filled); b(0,.02,z+hgt-.06,wd*.34,.07,.08,filled);
    b(-wd/2-.05,.03,z-.04,.1,.09,hgt-.1,stone); b(wd/2+.05,.03,z-.04,.1,.09,hgt-.1,stone);
    b(-wd*.22,.03,z+hgt-.2,.1,.09,.2,stone); b(wd*.22,.03,z+hgt-.2,.1,.09,.2,stone); b(0,.03,z+hgt+.02,.12,.09,.12,stone);
    b(0,.03,z-.06,wd+.24,.12,.07,stone);
  }
  const cross=(K,u,n,z)=>{ K.block(u,n,z,.07,.07,.5,iron); K.block(u,n,z+.28,.3,.06,.07,iron); };
  // An octagonal pyramid on a drum: spires and lanterns.
  function octagon(K,u,n,z,r,h,m,sides=8) {
    K.oval(u,n,z,[[0,r],[h,r*.96]],m,sides);
  }

  // ---------------------------------------------------------------------------------
  // Katedrala sv. Lovre: the front on the south, onto the square. Three-aisled,
  // a stone-slab roof, a tall gable with the rose window and the great portal of
  // Master Radovan with lions, Adam and Eve and the carved doorway.
  function cathedral(K) {
    const {w,d,v}=K, S=d/2, T=slab;
    const nave=3.9, aisle=(w-nave)/2-.15, hN=4.7, hA=2.7;
    // aisles and nave
    K.block(0,-.25,.05,w-.3,d-.7,.3,stoneDark);
    K.block(-(nave+aisle)/2-.02,-.25,.3,aisle,d-.9,hA-.3,limestone); K.block((nave+aisle)/2+.02,-.25,.3,aisle,d-.9,hA-.3,limestone);
    K.block(0,-.25,.3,nave,d-.9,hN-.3,limestone);
    // clerestory
    for(let i=0;i<5;i++) { const n=-S+1.7+i*1.75; gothic(K,0,n,hA+.55,.4,1.1,false); }
    // aisle windows on the east wall and its buttresses
    for(let i=0;i<5;i++) {
      const n=-S+1.7+i*1.75;
      K.block(w/2-.12,n,.3,.1,.5,1.4,limestone);
      K.block(w/2-.04,n+.85,.3,.28,.3,hA-.3,stone);
      K.block(w/2-.02,n,hA-.18,.14,.4,.18,stone);
    }
    // roofs: the nave ridge runs north-south; the aisles lean against it
    K.gable(0,-.25,hN,nave+.3,d-.7,1.35,slate,true,limestone);
    for(const s of [-1,1]) {
      const x0=s*(nave/2), x1=s*(w/2-.15);
      const a=K.at(x0,-S+.6,hA), b=K.at(x1+s*.12,-S+.6,hA-.25), c=K.at(x1+s*.12,S-.7,hA-.25), e=K.at(x0,S-.7,hA);
      if(s>0) K.both([b,a,e,c],T); else K.both([a,b,c,e],T);
    }
    // the apse and its cone at the north end
    K.oval(0,-S+.55,.3,[[0,1.7],[hN-.5,1.6],[hN-.3,1.7],[hN+.4,.2]],limestone,14);
    // the front: a gable wall with a stepped top, a rose window, blind arcading
    const fz=hN+1.35;
    K.block(0,S-.4,.3,w-.1,.45,hA,limestone);                    // aisle fronts
    K.block(0,S-.4,hA,nave+.3,.5,hN-hA+.3,limestone);
    for(let i=0;i<9;i++) { const k=i/8, hh=1.4*(1-Math.abs(k-.5)*2)+.04; K.block(-(nave+.3)/2+.2+ i*(nave+.1)/9,S-.4,hN+.05,(nave+.3)/9+.01,.45,hh+.05,limestone); }
    K.block(0,S-.15,hN+1.02,.14,.14,.4,limestone); cross(K,0,S-.17,hN+1.4);
    K.oval(0,S-.1,hN-.55,[[0,.62],[.04,.62],[.07,.5]],stone,14);
    K.oval(0,S-.13,hN-.52,[[0,.46],[.06,.46]],voidInk,14);
    for(let i=0;i<8;i++) { const a=i*Math.PI/4; K.block(Math.cos(a)*.33,S-.14,hN-.55+Math.sin(a)*.33*(1),.05,.05,.06,stone,a); }
    K.block(0,S-.13,hN-.58,.1,.05,.1,rosette);
    for(const sx of [-1,1]) {                                       // blind arcade in the gable
      for(let k=0;k<3;k++) { const u=sx*(.55+k*.4); K.block(u,S-.17,hN-1.1,.2,.06,.3,limestone); K.block(u,S-.17,hN-.8,.12,.07,.12,stone); }
    }
    // the portal: a deep porch on two columns with lions, Adam and Eve in niches
    const pz=.3, pw=2.2;
    K.block(0,S+.05,pz,pw,.34,2.9,stone);
    K.block(0,S+.28,pz,.9,.12,2.15,woodDark);                       // the doors
    for(let i=0;i<5;i++) { const rr=.72+i*.13; K.block(0,S+.24,pz+2.14+i*.14,rr*1.5,.1,.14,i%2?limestone:stone); }
    K.block(0,S+.3,pz+2.2,.7,.07,.5,white);                          // tympanum relief
    for(const sx of [-1,1]) {
      K.block(sx*1.18,S+.2,pz,.32,.36,2.7,stone);
      K.block(sx*1.18,S+.4,pz,.5,.5,.5,stoneDark);                  // lion plinth
      K.block(sx*1.18,S+.42,pz+.5,.46,.38,.3,lion); K.block(sx*1.18,S+.55,pz+.7,.3,.22,.3,lion);
      K.block(sx*1.18,S+.2,pz+.9,.28,.2,1.2,sx<0?lion:mat([214,200,176]));    // Adam and Eve
      K.oval(sx*1.18,S+.2,pz+2.1,[[0,.07],[.17,.12],[.3,.05]],sx<0?lion:mat([214,200,176]),8);
      K.block(sx*1.18,S+.18,pz+.82,.4,.1,1.6,stoneDark);
    }
    K.block(0,S+.22,pz+2.98,2.0,.4,.16,stone);                       // porch canopy
    K.gable(0,S+.22,pz+3.14,2.1,.52,.5,slab,false,limestone);
    // east door and a few steps in the aisle
    K.block(w/2+.05,-S+3.6,.25,.12,.7,1.0,woodDark);
    K.block(0,S+.65,.04,3.4,.7,.1,stoneDark); K.block(0,S+.95,.04,3.8,.4,.06,stoneDark);
  }

  // The bell tower: three tiers, each lighter than the one below, an octagonal top.
  function bellTower(K) {
    const {w,d,v}=K, s=Math.min(w,d)-.3, H=[3.6,3.3,3.2], base=.05;
    K.block(0,0,base,w-.05,d-.05,.4,stoneDark);
    let z=base+.4;
    // first tier: plain, narrow slits, a bare Romanesque stage
    K.block(0,0,z,s,s,H[0],limestone);
    for(const [a,b] of [[0,1],[1,0]]) K.block(b*(s/2+.02),a*(s/2+.02),z+1.2,a?.1:.07,a?.07:.1,.9,voidInk);
    K.block(0,s/2+.02,z+.3,.14,.07,.12,stone);
    z+=H[0]; K.block(0,0,z,s+.16,s+.16,.12,stone);
    // second tier: paired round-headed lights on every face
    z+=.12; K.block(0,0,z,s-.06,s-.06,H[1],limestone);
    for(const side of [0,1]) for(const o of [-.38,.38]) {
      const f=s/2-.03+.04;
      if(!side) { K.block(o,f,z+.8,.38,.07,1.55,voidInk); K.block(o,f,z+2.28,.28,.07,.12,voidInk); K.block(o,f+.02,z+.76,.5,.1,.07,stone); K.block(o,f+.02,z+2.4,.5,.09,.09,stone); }
      else { K.block(f,o,z+.8,.07,.38,1.55,voidInk); K.block(f,o,z+2.28,.07,.28,.12,voidInk); K.block(f+.02,o,z+.76,.1,.5,.07,stone); K.block(f+.02,o,z+2.4,.09,.5,.09,stone); }
    }
    K.block(0,s/2+.0,z+.8,.07,.09,1.55,stone); K.block(s/2+.0,0,z+.8,.09,.07,1.55,stone);   // colonnettes
    z+=H[1]; K.block(0,0,z,s+.2,s+.2,.14,stone);
    // third tier: Gothic triple lights with slender columns, corner shafts
    z+=.14; K.block(0,0,z,s-.14,s-.14,H[2],limestone);
    for(const [cx,cy] of [[-1,-1],[1,-1],[1,1],[-1,1]]) K.block(cx*(s/2-.1),cy*(s/2-.1),z,.18,.18,H[2],stone);
    for(const o of [-.45,0,.45]) {
      K.block(o,s/2-.07+.04,z+.5,.26,.08,1.7,voidInk); K.block(o,s/2-.07+.04,z+2.12,.18,.08,.14,voidInk); K.block(o,s/2-.07+.06,z+2.28,.08,.07,.1,stone);
      K.block(s/2-.07+.04,o,z+.5,.08,.26,1.7,voidInk); K.block(s/2-.07+.04,o,z+2.12,.08,.18,.14,voidInk); K.block(s/2-.07+.06,o,z+2.28,.07,.08,.1,stone);
    }
    for(const o of [-.22,.22]) { K.block(o,s/2-.04,z+.5,.05,.12,1.9,stone); K.block(s/2-.04,o,z+.5,.12,.05,1.9,stone); }
    z+=H[2]; K.block(0,0,z,s+.26,s+.26,.14,stone);
    // the terrace's balustrade and the octagonal lantern with its spire
    z+=.14;
    for(let i=0;i<9;i++) { const o=-s/2-.04+i*(s+.08)/8; K.block(o,s/2+.1,z,.07,.07,.34,limestone); K.block(s/2+.1,o,z,.07,.07,.34,limestone); }
    K.block(0,s/2+.1,z+.34,s+.3,.07,.05,stone); K.block(s/2+.1,0,z+.34,.07,s+.3,.05,stone);
    K.oval(0,0,z,[[0,s*.52],[1.2,s*.5]],limestone,8);
    for(let i=0;i<8;i++) { const a=i*Math.PI/4+Math.PI/8; K.block(Math.cos(a)*s*.5,Math.sin(a)*s*.5,z+.3,.2,.14,.6,voidInk,a); }
    K.oval(0,0,z+1.2,[[0,s*.56],[.08,s*.56],[.1,s*.5],[1.5,.08]],slab,8);
    cross(K,0,0,z+2.5);
    // the cathedral's bells show in the middle tier; a flagpole with the town banner
    K.block(0,0,z+3.0,.03,.03,.01,iron);
  }

  // ---------------------------------------------------------------------------------
  // Kamerlengo: curtain walls round a court, a tall round tower at the south-west
  // corner, a smaller one at the south-east, a square tower north-east, a gate.
  function kamerlengo(K) {
    const {w,d,v}=K, S=d/2, E=w/2, t=1.0, hw=2.6;
    // outer walls (north and west are hidden but cast the court's shape)
    K.block(0,-S+t/2,.05,w-.2,t,hw,slate);                               // north
    K.block(-E+t/2,0,.05,t,d-.2,hw,slate);                               // west
    K.block(E-t/2,0,.05,t,d-.2,hw,slate);                                // east
    // south wall with a gate arch between two halves
    const gate=1.5;
    for(const s of [-1,1]) K.block(s*((w-gate)/4+gate/4+.0)*1.0,S-t/2,.05,(w-gate)/2-.1,t,hw,slate);
    K.block(0,S-t/2,hw-.9,gate+.3,t,.9,slate);
    arch(K,0,S+.02,.05,gate/2-.0,woodDark,1,.16,.3);
    K.block(0,S-t/2,.05,gate+.3,.1,.05,stoneDark);
    // battlements on all four sides
    K.merlons(0,S-.14,hw+.05,w-1.2,slab,false,.4); K.merlons(0,-S+.14,hw+.05,w-1.2,slab,false,.4);
    K.merlons(E-.14,0,hw+.05,d-1.2,slab,true,.4); K.merlons(-E+.14,0,hw+.05,d-1.2,slab,true,.4);
    K.block(0,S-t/2,hw+.05,w-.3,t-.25,.06,stoneDark);
    // the towers
    round(K,-E+1.4,S-1.4,.05,1.95,hw+2.3,slate,{merlon:slab});                    // the great round tower
    round(K,E-.9,S-.9,.05,1.25,hw+1.0,slate,{merlon:slab});                         // smaller south-east tower
    K.block(E-1.3,-S+1.3,.05,2.4,2.4,hw+1.5,slate); K.merlons(E-1.3,-S+1.3+1.1,hw+1.5+.05,2.2,slab,false); K.merlons(E-1.3+1.1,-S+1.3,hw+1.55,2.2,slab,true);
    K.hip(E-1.3,-S+1.3,hw+1.5,2.3,2.3,.7,mat([170,92,66],"pantile"));
    // arrow loops and the lion of St Mark above the gate
    for(const u of [-w*.3,w*.3]) K.block(u,S+.02,1.3,.1,.07,.5,voidInk);
    K.block(0,S+.05,hw-.4,.5,.07,.4,lion); K.block(0,S+.07,hw-.1,.4,.06,.06,lion);
    // the court: a stage, a tree, a well
    K.block(0,-S+2.1,.05,w-2.2,.2,.08,gravel);
    K.block(-1.3,-.2,.05,2.4,1.5,.3,woodDark);                                      // stage
    K.block(-1.3,-.2,.35,2.5,.06,.06,iron);
    K.oval(1.8,.4,.05,[[0,.08],[.9,.09],[1.4,.07]],mat([110,84,60]),5); K.oval(1.8,.4,1.0,[[0,.2],[.4,.8],[.9,.7],[1.2,.1]],lawn[0],8);
    // flags: the three banners fly over the gate
    for(const [u,m] of [[-.9,red],[0,white],[.9,mat([36,66,140])]]) { K.block(u,S-.3,hw+.5,.05,.05,1.5,iron); K.block(u+.35,S-.3,hw+1.2,.7,.03,.4,m); }
  }

  // St Mark's: the round tower at the end of the quay, taller than its walls.
  function markTower(K) {
    const {w,d,v}=K;
    round(K,0,0,.05,Math.min(w,d)/2-.1,3.6,slate,{merlon:slab});
    K.block(0,d/2-.45,.5,.8,.06,1.4,woodDark);                       // a door
    K.block(0,d/2-.43,1.9,.6,.07,.5,lion);                            // the Lion of St Mark
    K.oval(0,0,3.9,[[0,1.5],[.06,1.5],[.08,1.1]],mat([170,92,66],"pantile"),16);
    K.block(0,0,3.96,.05,.05,1.5,iron); K.block(.4,0,5.0,.8,.03,.4,red);
  }

  // The town gates: an arch in a tower, curtain wall either side, and a niche
  // with the patron saint above. `variant` 1 is the Sea Gate with the Madonna.
  function gate(K) {
    const {w,d,v}=K, S=d/2, sea=v===1;
    const tw=sea?2.4:3.6, th=sea?3.6:4.4;
    K.block(0,0,.05,w-.1,d-.1,2.5,limestone);
    K.merlons(0,S-.18,2.55,w-.5,slab,false,.36);
    K.block(0,0,.05,tw,d-.1,th,limestone);
    K.block(0,S-.05,.05,tw+.3,.12,.3,stoneDark);
    arch(K,0,S+.02,.05,sea?.62:.72,woodDark,1,.18,.14);
    // above the arch: lion, saint's niche, clock face (Land Gate)
    K.block(0,S+.03,th*.52,.6,.08,.34,lion);
    K.block(0,S+.05,th*.52+.34,.2,.08,.12,lion);
    K.block(0,S+.01,th-1.2,.8,.12,.9,stone); K.block(0,S+.07,th-1.1,.5,.08,.7,limestone);
    K.block(0,S+.08,th-1.0,.22,.1,.55,sea?lion:bronze); K.oval(0,S+.08,th-.46,[[0,.06],[.14,.11],[.26,.05]],sea?lion:bronze,8);
    // the crown: a bell gable on the Land Gate, battlements on the Sea Gate
    if(!sea) {
      K.merlons(0,S-.16,th+.02,tw,slab,false,.4);
      K.block(0,0,th,tw+.2,d-.3,.1,stone);
      K.block(0,-.1,th+.1,1.4,.5,1.2,limestone); K.gable(0,-.1,th+1.3,1.6,.6,.6,slab,false,limestone);
      K.block(0,.05,th+.4,.5,.07,.6,voidInk); K.block(0,.05,th+.2,.05,.05,.01,iron);
    } else {
      K.merlons(0,S-.16,th+.02,tw,slab,false,.4);
      K.block(0,0,th,tw+.2,d-.3,.1,stone);
    }
    // wall walk and merlons on the east side as well
    for(const s of [-1,1]) K.block(s*(w/2-.03),0,2.5,.1,d-.2,.12,stone);
    // the portcullis shadow and iron studs
    K.block(0,S+.02,.05,.6,.05,1.4,iron);
  }

  // The Loggia: an open hall on the square, three arches to the south, a stone bench
  // and the relief of Justice, seen across a low flat roof.
  function loggia(K) {
    const {w,d,v}=K, S=d/2;
    K.block(0,-S+.35,.05,w-.1,.7,2.6,limestone);                       // back wall
    for(const s of [-1,1]) K.block(s*(w/2-.4),0,.05,.8,d-.1,2.6,limestone);
    K.block(0,0,.05,w-.1,d-.1,.25,stoneDark);
    K.block(0,0,2.6,w+.1,d+.1,.22,stone);
    K.merlons(0,S,2.8,w-.2,limestone,false,.18);
    const n=3, span=(w-1.4)/n;
    for(let i=0;i<=n;i++) { const u=-(w-1.4)/2+i*span; if(i>0 && i<n) { K.block(u,S-.15,.25,.24,.24,2.2,limestone); K.oval(u,S-.15,.1,[[0,.2],[.1,.22]],stone,6); } }
    for(let i=0;i<n;i++) { const u=-(w-1.4)/2+(i+.5)*span; for(let k=0;k<7;k++) { const a=k*Math.PI/7+.2; K.block(u+Math.cos(a)*span*.4,S-.15,2.0+Math.sin(a)*.4,.14,.2,.1,limestone,0); }
      K.block(u,S-.12,2.4,span*.8,.2,.12,stone); }
    K.block(0,-S+.72,.3,w-1.8,.3,.4,stone);                            // the bench
    K.block(0,-S+.72,1.0,1.1,.06,1.0,lion);                            // Justice relief
    K.block(0,-S+.76,2.0,.5,.05,.4,bronze);
    K.block(0,S+.0,.25,w-.5,.35,.1,stoneDark);
    K.block(0,S+.3,.05,w-.2,.3,.1,stoneDark);
  }

  // The clock tower of St Sebastian, drawn from the photograph on Wikimedia Commons
  // ("Clock tower in Trogir"): a squat tower of coursed ashlar, a big pale-blue dial
  // with Roman numerals and gold hands round a star on the south and east faces, a
  // round oculus with two crests and a standing statue below it, small slit
  // windows, a bulging four-sided dome of dark lead and, on top, a stone finial
  // carrying an iron bell cage with its bell and a cross vane.
  function clockTower(K) {
    const {w,d,v}=K, S=d/2, E=w/2, fS=S-.15+.03, fE=E-.15+.03;
    const ash=mat([208,200,182],"ashlar"), leadDark=mat([92,52,50]), leadWorn=mat([124,72,62]);
    const face=mat([166,192,214]), brass=mat([228,178,62]), ink=mat([44,44,48]);
    K.block(0,0,.05,w-.15,d-.15,.3,stoneDark);
    K.block(0,0,.3,w-.3,d-.3,6.4,ash);
    // a string course under the dial, the cornice over it
    K.block(0,0,3.25,w-.2,d-.2,.1,stone);
    K.block(0,0,6.7,w-.1,d-.1,.14,stone); K.block(0,0,6.84,w-.2,d-.2,.08,limestone);
    // a vertical disc on the south (sideS) or east face, centre at height cz
    const P=(sideS,lat,z)=>sideS?K.at(lat,fS,z):K.at(fE,lat,z);
    const ring=(sideS,cz,r0,r1,m,n=20)=>{
      for(let i=0;i<n;i++) { const t0=i*Math.PI*2/n, t1=(i+1)*Math.PI*2/n;
        K.both([P(sideS,Math.cos(t0)*r1,cz+Math.sin(t0)*r1),P(sideS,Math.cos(t1)*r1,cz+Math.sin(t1)*r1),P(sideS,Math.cos(t1)*r0,cz+Math.sin(t1)*r0),P(sideS,Math.cos(t0)*r0,cz+Math.sin(t0)*r0)],m); }
    };
    const fill=(sideS,cz,r,m,n=20)=>{
      for(let i=0;i<n;i++) { const t0=i*Math.PI*2/n, t1=(i+1)*Math.PI*2/n, c=P(sideS,0,cz);
        K.both([c,P(sideS,Math.cos(t0)*r,cz+Math.sin(t0)*r),P(sideS,Math.cos(t1)*r,cz+Math.sin(t1)*r),c],m); }
    };
    const hand=(sideS,cz,deg,len,tk,m)=>{      // degrees clockwise from twelve
      const a=deg*Math.PI/180, dx=Math.sin(a), dz=Math.cos(a), px=-dz*tk, pz=dx*tk;
      K.both([P(sideS,px,cz+pz),P(sideS,dx*len+px*.4,cz+dz*len+pz*.4),P(sideS,dx*len-px*.4,cz+dz*len-pz*.4),P(sideS,-px,cz-pz)],m);
    };
    const dial=sideS=>{
      const cz=4.55;
      ring(sideS,cz,.78,.9,stone); ring(sideS,cz,.72,.78,stoneDark); fill(sideS,cz,.72,face);
      for(let h=0;h<12;h++) { const a=h*Math.PI/6, lat=Math.sin(a)*.6, z=cz+Math.cos(a)*.6;
        if(sideS) K.block(lat,fS+.01,z-.045,.07,.03,.09,ink); else K.block(fE+.01,lat,z-.045,.03,.07,.09,ink); }
      hand(sideS,cz,305,.4,.045,brass); hand(sideS,cz,64,.62,.032,brass);
      const star=sideS?K.block:K.block; if(sideS) K.block(0,fS+.015,cz-.07,.14,.03,.14,brass); else K.block(fE+.015,0,cz-.07,.03,.14,.14,brass);
    };
    dial(true); dial(false);
    // south face: the oculus with its two crests, the statue above it
    ring(true,1.05,.26,.4,stone); fill(true,1.05,.26,ink,14);
    for(const sx of [-1,1]) { K.block(sx*.72,fS+.01,.78,.34,.05,.42,limestone); K.block(sx*.72,fS+.03,.9,.2,.04,.2,mat([150,120,86])); }
    K.block(-.15,fS+.04,1.56,.34,.2,.14,stone);
    K.block(-.15,fS+.04,1.7,.2,.13,.6,limestone);                                  // the standing figure
    K.oval(-.15,fS+.04,2.3,[[0,.07],[.1,.09],[.2,.05]],limestone,8);
    K.block(-.15+.1,fS+.07,1.95,.1,.06,.3,limestone);
    // slit windows
    K.block(.45,fS+.01,2.4,.1,.05,.44,ink); K.block(fE+.01,.55,4.05,.05,.2,.3,ink); K.block(fE+.01,-.5,2.2,.05,.1,.44,ink);
    // the dome: four-sided, bulging, dark lead with worn patches, a stone finial above
    const layers=[[w-.18,0,.22],[w-.12,.22,.22],[w-.2,.44,.2],[w-.5,.64,.18],[w-.95,.82,.16],[w-1.45,.98,.12]];
    for(const [sz,z0,hh] of layers) K.block(0,0,6.92+z0,sz,sz*(d/w),hh+.02,(Math.round(z0*10)+v)%3===0?leadWorn:leadDark);
    const top=6.92+1.12;
    K.block(0,0,top,.5,.5,.24,limestone); K.block(0,0,top+.24,.34,.34,.2,stone);
    for(const [a,b] of [[-.13,-.13],[.13,-.13],[.13,.13],[-.13,.13]]) K.block(a,b,top+.44,.03,.03,.5,iron);     // the bell cage
    K.block(0,0,top+.94,.34,.34,.03,iron);
    K.oval(0,0,top+.5,[[0,.13],[.1,.12],[.3,.06],[.4,.04]],bronze,10);                                            // the bell
    K.oval(0,0,top+.97,[[0,.06],[.1,.06],[.18,.02]],bronze,8);
    K.block(0,0,top+1.0,.03,.03,.4,iron); K.block(0,0,top+1.28,.28,.03,.03,iron);
    K.block(.18,0,top+1.0,.3,.02,.16,iron);                                                                       // the vane's banner
  }

  // Gradska vijećnica: a Renaissance block round a small court, arcaded to the
  // south, a gate arch, hip roofs on all four wings.
  function townHall(K) {
    const {w,d,v}=K, S=d/2, E=w/2, depth=2.0, h=4.1, wall=mat([236,222,190],"stucco"), roof=roofs[0];
    K.block(0,S-depth/2,.05,w-.1,depth,h,wall);                          // south range
    K.block(0,-S+depth/2,.05,w-.1,depth,h,wall);                         // north range
    K.block(E-depth/2,0,.05,depth,d-.1,h,wall);                          // east range
    K.block(-E+depth/2,0,.05,depth,d-.1,h,wall);                         // west range
    K.block(0,0,.05,w-.05,d-.05,.3,stoneDark);
    for(const z of [1.5,2.9]) K.block(0,0,z,w+.02,d+.02,.08,stone);
    K.block(0,0,h,w+.2,d+.2,.15,stone);
    // the ground floor loggia on the south front, an arcade of five
    const n=Math.max(3,Math.round((w-2)/1.3)), span=(w-1.2)/n;
    for(let i=0;i<n;i++) {
      const u=-(w-1.2)/2+(i+.5)*span;
      if(i===Math.floor(n/2)) { arch(K,u,S+.02,.05,.6,voidInk,1,.16,.12); }
      else { arch(K,u,S+.02,.2,.3,voidInk,1,.12,.06); }
      for(const f of [1,2]) K.winS(u,.1+f*1.4+.3,.9,.46,null,f===1?2:1,S);
    }
    for(let i=0;i<Math.max(2,Math.round((d-2)/1.4));i++) { const m=Math.max(2,Math.round((d-2)/1.4)); const nn=-(d-1.4)/2+(i+.5)*(d-1.4)/m; for(const f of [0,1,2]) K.winE(nn,.15+f*1.4+.3,.8,.44,f?null:null,f===1?2:1,E); }
    K.balconyS(0,.1+1.4+.02,2.2,.5);
    // the court: arcaded gallery, a well, paved
    for(const z of [.05]) K.block(0,0,z,w-depth*2,d-depth*2,.04,gravel);
    K.oval(0,0,.1,[[0,.4],[.4,.4],[.46,.44],[.5,.3]],stone,10);
    // hip roofs round the ring
    K.ridged(0,S-depth/2,h+.15,w+.35,depth+.3,.9,roof,false,wall);
    K.ridged(0,-S+depth/2,h+.15,w+.35,depth+.3,.9,roof,false,wall);
    K.ridged(E-depth/2,0,h+.15,depth+.3,d-depth*2+.4,.9,roof,true,wall);
    K.ridged(-E+depth/2,0,h+.15,depth+.3,d-depth*2+.4,.9,roof,true,wall);
    K.chimney(-w*.3,-S+depth/2,h+.4,.8);
    K.block(w*.32,S+.15,3.0,.06,.06,1.2,iron); K.block(w*.32+.5,S+.15,3.9,1.0,.04,.5,red); K.block(w*.32+.5,S+.15,3.6,1.0,.04,.3,white);
  }

  // The Duke's palace: a long Gothic front with arcaded ground floor and a double
  // row of biforas, a balcony and a coat of arms.
  function duke(K) {
    const {w,d,v}=K, S=d/2, h=4.0, wall=mat([232,214,170],"stucco");
    K.block(0,0,.05,w-.1,d-.1,h,wall);
    K.block(0,0,.05,w,d,.3,stoneDark);
    K.block(0,0,2.1,w+.04,d+.04,.1,stone); K.block(0,0,h,w+.2,d+.2,.15,stone);
    const n=Math.max(2,Math.round(w/1.5)), span=w/n;
    for(let i=0;i<n;i++) {
      const u=-w/2+(i+.5)*span;
      arch(K,u,S+.02,.05,.55,i===1?woodDark:voidInk,1,.16,.1);
      K.winS(u,2.5,1.15,.54,null,2,S);
    }
    for(let i=0;i<Math.max(2,Math.round(d/1.6));i++) { const m=Math.max(2,Math.round(d/1.6)); const nn=-d/2+(i+.5)*d/m; K.winE(nn,.5,.8,.46,null,1,w/2); K.winE(nn,2.5,1.1,.54,null,2,w/2); }
    K.balconyS(0,2.2,1.9,.55);
    K.block(w*.22,S+.03,3.15,.4,.06,.5,stone); K.block(w*.22,S+.07,3.3,.24,.05,.3,rosette);
    K.ridged(0,0,h+.15,w+.4,d+.4,1.1,roofs[2],false,wall);
    K.chimney(-w*.3,0,h+.4,.9); K.chimney(w*.3,0,h+.4,.8);
  }

  // St John the Baptist: a small baroque church with a curved gable and a belfry.
  function stJohn(K) {
    const {w,d,v}=K, S=d/2, h=2.9, wall=mat([234,226,204],"stucco");
    K.block(0,0,.05,w-.2,d-.2,h,wall);
    K.block(0,0,.05,w-.1,d-.1,.3,stoneDark);
    K.ridged(0,0,h+.05,w+.3,d+.3,1.0,roofs[3],w<d,wall);
    // curved baroque gable on the south front
    K.block(0,S-.1,h-.1,w-.3,.3,.7,wall);
    for(let i=0;i<7;i++) { const k=i/6, hh=.9*(1-Math.abs(k-.5)*2)+.1; K.block(-(w-.4)/2+i*(w-.4)/6,S-.1,h+.55,(w-.4)/6+.02,.3,hh,wall); }
    cross(K,0,S-.1,h+1.6);
    K.doorS(0,.05,.8,1.5,woodDark); K.winS(-w*.28,1.2,.9,.3,null,1); K.winS(w*.28,1.2,.9,.3,null,1);
    K.oval(0,S-.02,h-.3,[[0,.3],[.04,.3]],glassBlue,10);
    // belfry beside the nave
    const tu=w/2-.7, tn=-d/2+.9;
    K.block(tu,tn,.05,1.3,1.3,h+1.8,wall);
    K.block(tu,tn+.66,h+.6,.7,.07,.9,voidInk); K.block(tu+.66,tn,h+.6,.07,.7,.9,voidInk);
    K.block(tu,tn,h+1.85,1.45,1.45,.12,stone);
    K.hip(tu,tn,h+1.97,1.3,1.3,1.1,roofs[1]); cross(K,tu,tn,h+3.0);
    K.block(0,S+.4,.04,w*.6,.5,.12,stoneDark);
  }

  // The Dominican church and convent: a long Gothic nave to the east, the convent
  // range with its cloister to the west, a bell gable on the front.
  function dominican(K) {
    const {w,d,v}=K, S=d/2, E=w/2, nw=Math.round(w*.58), cw=w-nw;
    const wall=mat([232,222,196],"stucco"), roof=roofs[4];
    // church
    const cu=E-nw/2, h=3.6;
    K.block(cu,0,.05,nw-.2,d-.2,h,wall);
    K.block(cu,0,.05,nw-.1,d-.1,.3,stoneDark);
    K.ridged(cu,0,h+.05,nw+.3,d+.3,1.15,roof,false,wall);
    for(let i=0;i<3;i++) { const u=cu-nw/2+1.6+i*(nw-2.6)/2; gothic(K,u,0,1.5,.4,1.5,true); K.block(u,S+.1,.05,.1,.1,1.0,stone); }
    for(let i=0;i<2;i++) gothic(K,0,-S+1.6+i*2.4,1.5,.36,1.4,false);
    K.doorE(0,.05,.8,1.4,woodDark,E-0);
    K.oval(cu+nw*.2,S-.02,2.7,[[0,.3],[.04,.3]],glassBlue,10);
    if(typeof TrogirHeritage!=="undefined") TrogirHeritage.belfry(K,cu-nw/2+.95,S-.95,1.7,.05,6.6);       // the campanile at the south-west corner
    // bell gable on the east end
    K.block(E-.35,0,h+.1,.3,1.2,1.7,wall); K.block(E-.35,-.28,h+.8,.3,.24,.5,voidInk); K.block(E-.35,.28,h+.8,.3,.24,.5,voidInk); cross(K,E-.35,0,h+1.8);
    // convent: two floors, a gallery along the cloister, roofs and a garden
    const ch=2.6, ku=-E+cw/2;
    K.block(ku,0,.05,cw-.2,d-.2,ch,cream);
    for(let i=0;i<Math.max(2,Math.round(cw/1.3));i++) { const u=ku-cw/2+(i+.5)*cw/Math.max(2,Math.round(cw/1.3)); K.winS(u,.4,.7,.42,pick(P.shutters,v,i),0,S); K.winS(u,1.7,.7,.42,pick(P.shutters,v,i+3),0,S); }
    K.ridged(ku,0,ch+.05,cw+.3,d+.3,.8,roofs[1],false,cream);
    K.block(-E+.7,S+.5,.04,2.2,.8,.2,mat([90,130,80],"grass"));
    K.oval(-E+1.3,S+.6,.2,[[0,.06],[1.2,.07],[1.8,.05]],mat([84,64,46]),5); K.oval(-E+1.3,S+.6,1.2,[[0,.2],[.5,.6],[1.2,.5],[1.7,.1]],lawn[1],8);
  }

  // Marmont's glorietta: six slim columns, an entablature and a copper dome.
  function glorijet(K) {
    const {w,d}=K, r=Math.min(w,d)/2-.35;
    K.oval(0,0,.05,[[0,r+.3],[.25,r+.3],[.32,r+.2]],stoneDark,12);
    for(let i=0;i<6;i++) { const a=i*Math.PI/3+.3; K.oval(Math.cos(a)*r,Math.sin(a)*r,.35,[[0,.12],[.1,.1],[1.6,.08],[1.7,.12],[1.78,.12]],limestone,6); }
    K.oval(0,0,2.1,[[0,r+.16],[.14,r+.16],[.18,r+.08],[.5,r*.82],[.9,r*.4],[1.1,.04]],mat([86,134,116]),12);
    K.oval(0,0,3.2,[[0,.06],[.1,.1],[.2,.03]],gold,6);
    K.oval(0,0,.4,[[0,.3],[.5,.28],[.58,.34]],stone,8);                    // a seat
  }

  // The Batarija pitch: a football ground behind the walls, with fence, goals,
  // a small stand and floodlights.
  function pitch(K) {
    const {w,d,v}=K, hx=w/2-1.0, hy=d/2-1.0;
    K.block(0,0,.04,w-.2,d-.2,.03,turf[0]);
    // mown stripes
    for(let i=0;i<Math.floor((d-2)/2);i++) K.block(0,-hy+1+i*2,.07,w-2.4,1,.01,turf[1]);
    const ln=(u,n,l,s)=>K.block(u,n,.08,l,s,.012,line);
    ln(0,-hy,2*hx,.1); ln(0,hy,2*hx,.1); ln(-hx,0,.1,2*hy); ln(hx,0,.1,2*hy); ln(0,0,2*hx,.1);
    for(let i=0;i<16;i++) { const a=i*Math.PI/8; K.block(Math.cos(a)*2,Math.sin(a)*2,.08,.9,.1,.012,line,a+Math.PI/2); }
    for(const s of [-1,1]) {
      ln(0,s*(hy-2.4),5,.1); ln(-2.5,s*(hy-1.2),.1,2.4); ln(2.5,s*(hy-1.2),.1,2.4);
      ln(0,s*(hy-.9),1.8,.1);
      // goal
      K.block(-.85,s*(hy+.1),.04,.07,.07,.8,white); K.block(.85,s*(hy+.1),.04,.07,.07,.8,white); K.block(0,s*(hy+.1),.82,1.8,.07,.07,white);
      K.block(0,s*(hy+.35),.04,1.8,.04,.78,net);
    }
    // fence
    for(let i=0;i<=Math.floor(w-1);i+=1) { K.block(-w/2+.5+i,d/2-.4,.04,.04,.04,.9,iron); K.block(-w/2+.5+i,-d/2+.4,.04,.04,.04,.9,iron); }
    for(let i=0;i<=Math.floor(d-1);i+=1) { K.block(w/2-.4,-d/2+.5+i,.04,.04,.04,.9,iron); K.block(-w/2+.4,-d/2+.5+i,.04,.04,.04,.9,iron); }
    K.block(0,d/2-.4,.7,w-1,.03,.2,mat([110,130,150])); K.block(w/2-.4,0,.7,.03,d-1,.2,mat([110,130,150]));
    // a small concrete stand on the east side with blue and white seats
    K.block(w/2-1.05,0,.05,.9,d*.5,.9,mat([186,186,178],"stucco"));
    for(let i=0;i<4;i++) K.block(w/2-1.1-.15*i,0,.5+i*.28,.3,d*.46,.14,i%2?blueSky:white);
    // floodlights
    for(const [u,n] of [[-hx,-hy],[hx,hy],[hx,-hy],[-hx,hy]]) { K.block(u,n,.04,.1,.1,3.4,iron); K.block(u,n,3.4,.7,.2,.4,mat([230,230,220])); }
  }

  // Čipiko palace and similar showpieces draw as a palazzo with a tall tower window
  // built in; `variant` picks the colour. It is the one trogirPalazzo with a triple
  // light at the top.
  function cipiko(K) {
    const {w,d,v}=K, S=d/2, h=4.7, wall=mat([240,232,208],"stucco");
    K.block(0,0,.05,w-.1,d-.1,h,wall);
    K.block(0,0,.05,w,d,.35,stoneDark);
    K.block(0,0,h,w+.2,d+.2,.16,stone);
    K.block(0,0,2.5,w+.04,d+.04,.09,stone);
    K.doorS(-w*.2,.05,.9,1.5,woodDark,S); K.block(-w*.2,S+.12,1.6,1.5,.2,.15,stone);
    for(const u of [w*.22]) { K.winS(u,.55,1.2,.5,null,1,S); }
    // the great Gothic window of three lights, over a balcony
    K.balconyS(-w*.2,2.4,2.3,.5);
    K.block(-w*.05,S+.01,2.9,2.1,.09,1.7,voidInk);
    for(const o of [-.55,0,.55]) { K.block(-w*.05+o,S+.04,2.9,.12,.12,1.7,stone); K.block(-w*.05+o,S+.03,4.5,.55,.1,.2,stone); }
    K.block(-w*.05,S+.05,4.6,2.2,.12,.12,stone);
    for(let i=0;i<3;i++) { K.winS(-w*.35+i*w*.35,.55,.7,.44,pick(P.shutters,v,i),0,S); }
    for(let i=0;i<Math.max(2,Math.round(d/1.5));i++) { const m=Math.max(2,Math.round(d/1.5)); const nn=-d/2+(i+.5)*d/m; K.winE(nn,.5,.8,.44,pick(P.shutters,v,i),0,w/2); K.winE(nn,2.9,1.2,.5,null,2,w/2); }
    K.ridged(0,0,h+.16,w+.4,d+.4,1.2,roofs[0],false,wall);
    K.chimney(w*.3,-d*.15,h+.5,.9);
  }

  const types={ trogirCathedral:cathedral, trogirBellTower:bellTower, trogirKamerlengo:kamerlengo,
    trogirMarkTower:markTower, trogirGate:gate, trogirLoggia:loggia, trogirClockTower:clockTower,
    trogirTownHall:townHall, trogirDuke:duke, trogirStJohn:stJohn, trogirDominican:dominican,
    trogirGlorijet:glorijet, trogirPitch:pitch, trogirCipiko:cipiko };
  function draw(mesh,o) {
    const fn=types[o.type];
    if(!fn) return false;
    fn(kit(mesh,o));
    return true;
  }
  const kinds={
    shell:"trogirCathedral trogirKamerlengo trogirGate trogirLoggia trogirTownHall trogirDuke trogirStJohn trogirDominican trogirCipiko",
    topple:"trogirBellTower trogirMarkTower trogirClockTower trogirGlorijet",
    light:"trogirPitch"
  };
  return {draw,types:Object.keys(types),kinds,helpers:{arch,round,gothic,cross,octagon}};
})();
