"use strict";

// The historic fabric of Trogir that is not one of the big sights: the town walls
// and their towers, belfries, the smaller churches (St Peter, St Barbara, the
// Benedictine convent of St Nicholas), the Garagnin-Fanfogna palace, the Mala
// Čipiko palace, and the Romanesque tower-houses and Gothic houses that give the
// old town its skyline. Placement is in trogir.js (`wallRing` and the landmark
// list); this file only draws. Like the other Trogir art, everything is drawn from
// the footprint and a `variant`, and doors and windows face south and east.
const TrogirHeritage=(()=>{
  const {noise}=World;
  const {mat,pick,chance,kit,palette:P}=TrogirArt;
  const {arch,round,cross}=TrogirSights.helpers;
  const {stone,stoneDark,stoneWarm,white,voidInk,woodDark,iron,roofs,plaster,shutters,lawn,red,gold}=P;
  const slab=mat([204,196,178],"ashlar"), limestone=mat([232,224,202],"ashlar");
  const wallA=mat([200,190,168],"ashlar"), wallB=mat([172,162,142],"ashlar"), rough=mat([208,198,174],"ashlar");
  const cream=mat([234,220,186],"stucco"), lion=mat([236,230,210]), ivy=mat([84,122,70],"grass");
  const tiles=mat([172,92,66],"pantile"), gravel=mat([196,188,170],"pavers");
  const hut=roofs[3];

  // A round-headed doorway on the face at `n` (south) or `u` (east).
  function doorway(K,u,n,z,wd,hgt,m,facing=1) {
    if(facing) K.block(u,n,z,wd,.08,hgt-wd/2,m); else K.block(u,n,z,.08,wd,hgt-wd/2,m);
    arch(K,u,n,z+hgt-wd,wd/2,m,facing,.12,.08);
  }

  // A belfry tower of three stages and a tile pyramid: used on its own and added to
  // churches. `s` is the side, `z` the base, `H` the height to the cornice.
  function belfry(K,u,n,s,z,H,roof=tiles) {
    const h1=H*.46, h2=H*.2, h3=H*.34;
    K.block(u,n,z,s+.14,s+.14,.35,wallB);
    z+=.35;
    K.block(u,n,z,s,s,h1,limestone);
    K.block(u,n+s/2+.01,z+h1*.45,.1,.07,.55,voidInk); K.block(u+s/2+.01,n,z+h1*.45,.07,.1,.55,voidInk);
    z+=h1; K.block(u,n,z,s+.12,s+.12,.1,stone); z+=.1;
    K.block(u,n,z,s-.06,s-.06,h2,limestone);
    K.block(u,n+(s-.06)/2+.01,z+h2*.18,.26,.07,h2*.62,voidInk); K.block(u+(s-.06)/2+.01,n,z+h2*.18,.07,.26,h2*.62,voidInk);
    K.block(u,n+(s-.06)/2+.02,z+h2*.8,.34,.07,.08,stone); K.block(u+(s-.06)/2+.02,n,z+h2*.8,.07,.34,.08,stone);
    z+=h2; K.block(u,n,z,s+.1,s+.1,.1,stone); z+=.1;
    const bs=s-.1, f=bs/2;
    K.block(u,n,z,bs,bs,h3,limestone);
    for(const [cx,cy] of [[-1,-1],[1,-1],[1,1],[-1,1]]) K.block(u+cx*(f-.05),n+cy*(f-.05),z,.14,.14,h3,stone);
    for(const o of [-bs*.2,bs*.2]) {
      K.block(u+o,n+f+.01,z+h3*.12,bs*.2,.07,h3*.68,voidInk); K.block(u+o,n+f+.02,z+h3*.8,bs*.14,.07,.1,voidInk);
      K.block(u+f+.01,n+o,z+h3*.12,.07,bs*.2,h3*.68,voidInk); K.block(u+f+.02,n+o,z+h3*.8,.07,bs*.14,.1,voidInk);
    }
    K.block(u,n+f+.03,z+h3*.12,.07,.08,h3*.7,stone); K.block(u+f+.03,n,z+h3*.12,.08,.07,h3*.7,stone);
    z+=h3; K.block(u,n,z,s+.22,s+.22,.14,stone); z+=.14;
    K.hip(u,n,z,s+.14,s+.14,s*1.05,roof);
    cross(K,u,n,z+s*1.05-.04);
  }
  function campanile(K) {
    const s=Math.min(K.w,K.d)-.2, H=5.6+noise(K.v,5,34)*1.6;
    belfry(K,0,0,s,.04,H,K.v%2?tiles:slab);
    doorway(K,0,s/2+.0,.4,.5,1.0,woodDark);
  }

  // A run of the town wall, one tile thick. The long side is `w` or `d`.
  function townWall(K) {
    const {w,d,v}=K, turn=d>w, L=turn?d:w, tk=.84, o=K.o;
    const hh=2.45+noise(o.x,o.y,31)*.35, r=k=>noise(o.x*3+k,o.y*5,32);
    if(L<=1) {                                          // a single step in the line: a buttress pier
      K.block(0,0,.04,tk+.16,tk+.16,.55,wallB); K.block(0,0,.04,tk,tk,hh,wallA);
      K.block(0,0,hh,tk+.2,tk+.2,.14,stone);
      for(const [a,b] of [[-.28,-.28],[.28,-.28],[.28,.28],[-.28,.28]]) K.block(a,b,hh+.14,.26,.26,.4,slab);
      return;
    }
    if(turn) { K.block(0,0,.04,tk+.18,L,.55,wallB); K.block(0,0,.04,tk,L-.02,hh,r(1)<.5?wallA:rough); K.block(0,0,hh,tk+.2,L,.14,stone); }
    else { K.block(0,0,.04,L,tk+.18,.55,wallB); K.block(0,0,.04,L-.02,tk,hh,r(1)<.5?wallA:rough); K.block(0,0,hh,L,tk+.2,.14,stone); }
    for(const side of [-1,1]) K.merlons(turn?side*.28:0,turn?0:side*.28,hh+.14,L-.12,slab,turn,.42);
    const slits=Math.max(1,Math.floor(L/2.6));
    for(let i=0;i<slits;i++) {
      const off=-L/2+(i+.5)*L/slits;
      if(turn) K.block(tk/2+.02,off,hh*.5,.07,.1,.62,voidInk); else K.block(off,tk/2+.02,hh*.5,.1,.07,.62,voidInk);
      if(chance(v*7+o.x,i,.5)) { const p=off+(r(i+9)-.5)*1.2; if(turn) K.block(tk/2+.01,p,.55+r(i)*1.1,.03,.9,.5,wallB); else K.block(p,tk/2+.01,.55+r(i)*1.1,.9,.03,.5,wallB); }
    }
    if(chance(o.x+3,o.y,.12)) { const p=(r(4)-.5)*L*.6; if(turn) K.block(tk/2+.015,p,.5,.03,.8,1.1,ivy); else K.block(p,tk/2+.015,.5,.8,.03,1.1,ivy); }
  }

  // A tower on the wall: square with a tile roof or a battlement, or round with a cone.
  function wallTower(K) {
    const {w,d,v}=K, s=Math.min(w,d), H=3.9+noise(v,3,33)*1.0, st=v%3, a=s-.5;
    K.block(0,0,.04,s-.1,s-.1,.5,wallB);
    if(st===1) {
      const rr=s/2-.22;
      round(K,0,0,.04,rr,H,wallA,{crown:false,roof:[[0,rr+.3],[.1,rr+.3],[1.7,.05]],plinth:false});
      K.oval(0,0,H+.1,[[0,rr+.1],[.14,rr+.18],[.28,rr+.18]],stone,16);
      return;
    }
    K.block(0,0,.5,a,a,H-.5,wallA);
    K.block(0,0,H-.28,a+.34,a+.34,.28,stone);
    for(const k of [-1,0,1]) { K.block(k*a*.3,a/2+.14,H-.52,.14,.12,.26,stoneDark); K.block(a/2+.14,k*a*.3,H-.52,.12,.14,.26,stoneDark); }
    for(const z of [H*.3,H*.62]) { K.block(0,a/2+.02,z,.1,.07,.5,voidInk); K.block(a/2+.02,0,z,.07,.1,.5,voidInk); }
    if(st===0) {
      K.block(0,0,H,a+.3,a+.3,.1,stone);
      K.hip(0,0,H+.1,a+.5,a+.5,1.35,tiles);
    } else {
      for(const side of [-1,1]) { K.merlons(0,side*(a/2+.1),H,a+.3,slab,false,.4); K.merlons(side*(a/2+.1),0,H,a+.3,slab,true,.4); }
      K.block(0,0,H,a+.3,a+.3,.08,stoneDark);
      K.block(a*.14,-a*.14,H+.08,.9,.9,.8,wallA); K.hip(a*.14,-a*.14,H+.88,1.15,1.15,.6,tiles);
    }
    if(chance(v,6,.35)) { K.block(0,a/2+.03,H*.8-.15,.42,.05,.32,lion); }
    if(chance(v,7,.3)) doorway(K,-a*.2,a/2+.02,.5,.55,1.1,woodDark);
  }

  // St Barbara: the tiny pre-Romanesque church of rough stone with a bell wall.
  function stBarbara(K) {
    const {w,d}=K, nd=d-1.0, nw=w-1.0, n0=-.2, S=n0+nd/2;
    K.block(0,n0,.05,nw,nd,2.0,rough);
    K.block(0,n0,.05,nw+.1,nd+.1,.3,wallB);
    K.oval(0,n0-nd/2+.2,.05,[[0,nw*.46],[1.7,nw*.44],[2.0,.1]],rough,10);                  // the apse
    K.ridged(0,n0,2.05,nw+.3,nd+.3,1.0,slab,true,rough);
    doorway(K,0,S+.02,.05,.62,1.2,woodDark);
    K.block(-nw*.28,S+.02,1.1,.12,.07,.5,voidInk); K.block(nw*.28,S+.02,1.1,.12,.07,.5,voidInk);
    for(const nn of [n0-nd*.18,n0+nd*.2]) K.block(nw/2+.02,nn,1.0,.07,.12,.55,voidInk);
    // the bell wall: a tall pierced screen with two bells and a cross
    K.block(0,S-.05,1.9,1.3,.24,1.9,rough);
    for(const o of [-.28,.28]) { K.block(o,S+.08,2.45,.28,.1,.85,voidInk); arch(K,o,S+.09,3.0,.14,voidInk,1,.07,.05); K.block(o,S+.05,2.75,.14,.1,.2,gold); }
    K.block(0,S-.05,3.8,.9,.24,.3,rough); K.block(0,S-.05,4.1,.5,.24,.28,rough);
    cross(K,0,S-.05,4.38);
  }

  // St Peter: a baroque front with a curved gable and the walled court of the old
  // Benedictine convent, its well in the middle.
  function stPeter(K) {
    const {w,d}=K, cw=w-2.4, cd=d-2.4, n0=-1.0, S=n0+cd/2, h=2.5, wall=cream;
    K.block(0,n0,.05,cw,cd,h,wall); K.block(0,n0,.05,cw+.1,cd+.1,.3,stoneDark);
    K.ridged(0,n0,h+.05,cw+.3,cd+.3,1.05,roofs[2],true,wall);
    K.block(0,S-.1,h-.1,cw-.2,.3,.6,wall);
    for(let i=0;i<7;i++) { const k=i/6, hh=.8*(1-Math.abs(k-.5)*2)+.1; K.block(-(cw-.4)/2+i*(cw-.4)/6,S-.1,h+.5,(cw-.4)/6+.02,.3,hh,wall); }
    cross(K,0,S-.1,h+1.4);
    doorway(K,0,S+.04,.05,.74,1.5,woodDark);
    K.block(0,S+.2,1.7,1.0,.12,.1,stone);
    K.oval(0,S+.0,h-.4,[[0,.3],[.04,.3]],P.glassBlue,10);
    for(const o of [-cw*.3,cw*.3]) K.block(o,S+.02,.9,.3,.07,.9,voidInk);
    K.block(cw/2-.05,n0-.4,h+.3,.7,.7,1.7,wall); K.hip(cw/2-.05,n0-.4,h+2.0,.9,.9,.8,roofs[1]);   // the belfry
    // the court
    const cn=S+(d/2-S)/2+.1;
    K.block(0,d/2-.15,.05,w-.3,.3,.9,stone);
    K.block(0,d/2-.15,.95,w-.2,.34,.08,stoneDark);
    K.block(-w*.25,d/2-.1,.05,1.2,.3,1.4,stone); K.block(w*.25,d/2-.1,.05,1.2,.3,1.4,stone);       // gate piers
    arch(K,0,d/2-.1,.05,.55,woodDark,1,.14,.2);
    K.oval(0,cn-.25,.05,[[0,.34],[.5,.34],[.56,.4],[.6,.28]],stone,10);
    K.block(0,cn-.25,.6,.5,.07,.07,iron);
  }

  // The Benedictine convent of St Nicholas: the church with its campanile to the
  // east, the convent range with its cloister garth to the west.
  function stNicholas(K) {
    const {w,d}=K, S=d/2, E=w/2, nw=Math.round(w*.46), cw=w-nw-.2, h=3.3;
    const cu=E-nw/2;
    K.block(cu,0,.05,nw-.4,d-.3,h,cream); K.block(cu,0,.05,nw-.3,d-.2,.3,stoneDark);
    K.ridged(cu,0,h+.05,nw+.1,d+.1,1.2,roofs[0],true,cream);
    doorway(K,cu,S-.15+.02,.05,.8,1.8,woodDark);
    for(const o of [-1.0,1.0]) K.block(cu+o,S-.15+.02,1.4,.26,.07,1.0,voidInk);
    K.oval(cu,S-.13,h-.5,[[0,.34],[.04,.34]],P.glassBlue,10);
    for(let i=0;i<3;i++) K.block(E-.2,-S+1.6+i*2.2,1.2,.07,.28,1.0,voidInk);
    belfry(K,cu+nw/2-1.25,-S+1.1,1.6,.05,6.6,tiles);
    // convent range: two floors on three sides round a garth
    const ku=-E+cw/2, ch=2.9, gd=2.0;
    K.block(ku,S-gd/2,.05,cw-.2,gd,ch,cream);                                   // south range
    K.block(ku,-S+gd/2,.05,cw-.2,gd,ch,cream);                                  // north range
    K.block(-E+gd/2,0,.05,gd,d-.3,ch,cream);                                    // west range
    K.block(ku+gd/2-.1,0,.05,cw-gd-.2,d-gd*2,.06,lawn[0]);                      // the garth
    for(let i=0;i<Math.max(2,Math.round(cw/1.3));i++) {
      const u=-E+.7+i*(cw-1.2)/Math.max(1,Math.round(cw/1.3)-1);
      K.winS(u,.45,.75,.42,pick(shutters,K.v,i),0,S); K.winS(u,1.7,.75,.42,pick(shutters,K.v,i+2),1,S);
    }
    K.ridged(ku,S-gd/2,ch+.05,cw+.1,gd+.3,.8,roofs[1],false,cream);
    K.ridged(ku,-S+gd/2,ch+.05,cw+.1,gd+.3,.8,roofs[1],false,cream);
    K.ridged(-E+gd/2,0,ch+.05,gd+.3,d+.1,.8,roofs[1],true,cream);
    K.oval(ku+.8,.2,.05,[[0,.3],[.4,.3],[.48,.36],[.52,.24]],stone,10);
    K.oval(ku+.8,.2,.05,[[0,.05],[1.2,.06],[1.7,.05]],mat([84,64,46]),5); K.oval(ku+.8,.2,1.3,[[0,.2],[.4,.7],[.9,.6],[1.2,.1]],lawn[1],8);
  }

  // The Garagnin-Fanfogna palace, now the Town Museum: a three-storey range with
  // a ground-floor arcade and balconied piano nobile to the south, wings either
  // side of a garden court, and a wall with a gate to the east.
  function garagnin(K) {
    const {w,d,v}=K, S=d/2, E=w/2, md=4.4, h=4.4, wall=mat([238,226,196],"stucco"), roof=roofs[1];
    const wd=3.0, wn=-S+(d-md)/2;
    K.block(0,S-md/2,.05,w-.4,md,h,wall); K.block(0,S-md/2,.05,w-.3,md+.1,.35,stoneDark);
    for(const z of [1.5,2.9]) K.block(0,S-md/2,z,w-.35,md+.04,.08,stone);
    K.block(0,S-md/2,h,w-.1,md+.2,.16,stone);
    const n=5, span=(w-1.6)/n;
    for(let i=0;i<n;i++) {
      const u=-(w-1.6)/2+(i+.5)*span;
      if(i===2) doorway(K,u,S+.02,.05,.9,1.55,woodDark); else arch(K,u,S+.02,.05,.42,voidInk,1,.14,.1);
      K.winS(u,1.75,1.0,.5,null,2,S); K.winS(u,3.15,.8,.44,pick(shutters,v,i),i%2?1:0,S);
    }
    K.balconyS(0,1.65,2.4,.55);
    K.block(0,S+.01,3.95,.5,.06,.5,stone); K.block(0,S+.04,4.1,.28,.05,.3,red);                  // a coat of arms
    K.ridged(0,S-md/2,h+.16,w+.2,md+.5,1.3,roof,false,wall);
    K.chimney(-w*.28,S-md/2,h+.6,.9); K.chimney(w*.3,S-md/2,h+.6,.8);
    for(const sx of [-1,1]) {
      const u=sx*(E-wd/2-.1);
      K.block(u,wn,.05,wd,d-md,h-.4,wall); K.block(u,wn,h-.4,wd+.1,d-md+.1,.14,stone);
      K.ridged(u,wn,h-.26,wd+.3,d-md+.4,1.0,roof,true,wall);
    }
    for(let i=0;i<3;i++) { const nn=wn+(i-1)*1.1; K.winE(nn,.7,.9,.46,null,1,E-.1); K.winE(nn,2.2,1.0,.5,null,2,E-.1); }
    K.block(0,wn,.05,w-wd*2-.3,d-md-.3,.05,gravel);
    K.oval(0,wn,.1,[[0,.4],[.4,.4],[.46,.46],[.5,.3]],stone,10);
    for(const [a,b] of [[-1.6,.6],[1.6,-.5]]) { K.oval(a,wn+b,.05,[[0,.05],[1.0,.06],[1.4,.05]],mat([84,64,46]),5); K.oval(a,wn+b,.9,[[0,.2],[.4,.8],[.9,.7],[1.2,.1]],lawn[v%2],8); }
  }

  // The Mala Čipiko palace: Gothic, three floors, a four-light window over a
  // balcony, a small tower and a crest.
  function malaCipiko(K) {
    const {w,d,v}=K, S=d/2, h=4.3, wall=mat([240,230,204],"stucco");
    K.block(0,0,.05,w-.1,d-.1,h,wall); K.block(0,0,.05,w,d,.34,stoneDark);
    K.block(0,0,2.45,w+.04,d+.04,.09,stone); K.block(0,0,h,w+.2,d+.2,.15,stone);
    doorway(K,-w*.25,S+.02,.05,.8,1.5,woodDark); K.block(-w*.25,S+.14,1.65,1.3,.2,.12,stone);
    K.winS(w*.22,.6,1.0,.5,null,1,S);
    K.balconyS(0,2.5,2.2,.5);
    K.block(0,S+.01,2.95,1.9,.09,1.4,voidInk);
    for(const o of [-.6,-.2,.2,.6]) { K.block(o,S+.04,2.95,.1,.1,1.4,stone); K.block(o,S+.03,4.2,.3,.09,.16,stone); }
    K.block(0,S+.05,4.28,2.1,.1,.1,stone);
    K.winS(-w*.3,.7,.8,.44,pick(shutters,v,1),0,S); K.winS(w*.3,3.0,.9,.48,null,2,S);
    for(let i=0;i<Math.max(2,Math.round(d/1.5));i++) { const m=Math.max(2,Math.round(d/1.5)); const nn=-d/2+(i+.5)*d/m; K.winE(nn,.6,.8,.44,null,1,w/2); K.winE(nn,2.9,1.0,.5,null,2,w/2); }
    K.ridged(0,0,h+.16,w+.4,d+.4,1.1,roofs[0],false,wall);
    K.block(-w*.28,-d*.22,h+.16,1.15,1.15,1.3,wall); K.hip(-w*.28,-d*.22,h+1.46,1.4,1.4,.8,tiles);   // the torrino
    K.block(-w*.28,-d*.22+.58,h+.7,.3,.06,.5,voidInk);
    K.chimney(w*.3,-d*.1,h+.5,.8);
  }

  // A Romanesque tower-house: ashlar, narrow lights, a round door, a battlemented
  // top with a tiled lookout, the kind that stands out over the roofs.
  function towerHouse(K) {
    const {w,d,v}=K, S=d/2, floors=4+(noise(v,2,35)>.55?1:0), fh=1.3, h=floors*fh+.3, wall=mat([218,208,184],"ashlar");
    K.block(0,0,.04,w-.2,d-.2,h,wall); K.block(0,0,.04,w-.1,d-.1,.4,stoneDark);
    for(let f=1;f<floors;f++) K.block(0,0,.1+f*fh,w-.12,d-.12,.08,stone);
    doorway(K,-w*.2,S-.08,.05,.7,1.3,woodDark);
    for(let f=0;f<floors;f++) {
      const z=.4+f*fh+(f?.15:.4);
      if(f>0) { K.winS(w*.14,z,.7,.3,null,1,S-.1); if(w>=3.4) K.winS(-w*.28,z,.7,.3,null,1,S-.1); }
      K.winE(0,z,.7,.28,null,1,w/2-.1);
    }
    K.block(w*.2,S-.06,h*.55,.4,.05,.32,lion);
    K.block(0,0,h,w+.1,d+.1,.14,stone);
    for(const side of [-1,1]) { K.merlons(0,side*(d/2+.0),h+.14,w-.1,slab,false,.4); K.merlons(side*(w/2+.0),0,h+.14,d-.1,slab,true,.4); }
    K.block(-w*.12,-d*.12,h+.14,1.1,1.1,.9,wall); K.hip(-w*.12,-d*.12,h+1.04,1.4,1.4,.7,tiles);
    K.block(-w*.12,-d*.12+.56,h+.4,.3,.06,.5,voidInk);
  }

  // A Gothic house: a pointed-arch ground floor, bifora above, quoins and a steep roof.
  function gothicHouse(K) {
    const {w,d,v}=K, S=d/2, floors=3, fh=1.3, h=floors*fh+.3, wall=pick([plaster[0],plaster[3],plaster[7],stoneWarm,plaster[4]],v,1);
    K.block(0,0,.04,w-.06,d-.06,h,wall); K.block(0,0,.04,w,d,.3,stoneDark); K.block(0,0,h-.04,w+.16,d+.16,.14,stone);
    for(const z of [1.4,2.7]) K.block(0,0,z,w+.03,d+.03,.07,stone);
    for(const su of [-1,1]) for(let z=.4;z<h-.3;z+=.6) K.block(su*(w/2-.02),S-.02,z,.16,.06,.28,stone);
    const slots=Math.max(2,Math.round(w/1.3));
    for(let i=0;i<slots;i++) {
      const u=w*((i+.5)/slots-.5);
      if(i===Math.floor(slots/2)) doorway(K,u,S+.02,.05,.8,1.5,woodDark); else K.winS(u,.5,.8,.46,null,1,S);
      K.winS(u,1.62,1.0,.5,null,2,S); K.winS(u,2.95,.8,.44,pick(shutters,v,i),i%2?1:0,S);
    }
    for(let i=0;i<Math.max(2,Math.round(d/1.5));i++) { const m=Math.max(2,Math.round(d/1.5)); const nn=-d/2+(i+.5)*d/m; K.winE(nn,.5,.8,.44,null,1,w/2); K.winE(nn,1.7,1.0,.5,null,2,w/2); K.winE(nn,3.0,.8,.44,null,0,w/2); }
    K.balconyS(0,1.5,Math.min(2.0,w*.6),.45);
    K.ridged(0,0,h+.1,w+.4,d+.4,1.1+.06*Math.min(w,d),pick(roofs,v,2),w<d,wall);
    if(chance(v,3,.6)) K.chimney(w*.25,0,h+.4,.8);
  }

  const types={ trogirTownWall:townWall, trogirWallTower:wallTower, trogirCampanile:campanile, trogirStBarbara:stBarbara,
    trogirStPeter:stPeter, trogirStNicholas:stNicholas, trogirGaragnin:garagnin, trogirMalaCipiko:malaCipiko,
    trogirTowerHouse:towerHouse, trogirGothicHouse:gothicHouse };
  function draw(mesh,o) {
    const fn=types[o.type];
    if(!fn) return false;
    fn(kit(mesh,o));
    return true;
  }
  const kinds={
    sectional:"trogirTownWall",
    tower:"trogirWallTower",
    topple:"trogirCampanile",
    shell:"trogirStBarbara trogirStPeter trogirStNicholas trogirGaragnin trogirMalaCipiko",
    pancake:"trogirTowerHouse trogirGothicHouse"
  };
  return {draw,types:Object.keys(types),kinds,belfry};
})();
