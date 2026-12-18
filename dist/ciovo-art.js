"use strict";

// What fills the Čiovo villages: the pool villas and terraced hotels, the konoba
// taverns and beach bars, the Holy Cross monastery at Arbanija, sunbeds and
// volleyball on the beaches, fishing nets, sheep pens, kiosks, the lanes' washing.
// Same kit as the Trogir art; listed in `kinds` so each can be knocked down.
const CiovoArt=(()=>{
  const {mat,pick,chance,kit,palette:P}=TrogirArt;
  const {plaster,roofs,shutters,stone,stoneDark,stoneWarm,white,voidInk,wood,woodDark,iron,zinc,glassBlue,awnings,lawn,red,blue,gold,cloth}=P;
  const sand=mat([226,208,160],"earth"), thatch=mat([196,164,92]), poolBlue=mat([70,176,206],"water"), tile=mat([232,226,210],"pavers"), teak=mat([170,122,78]);
  const whites=[mat([244,240,230],"stucco"),mat([236,230,214],"stucco"),mat([240,232,216],"stucco")];
  const net=mat([60,98,92]), buoy=mat([232,110,50]), hay=mat([214,184,92]), fleece=mat([240,238,230]), kiosk=mat([232,88,110]);
  const cypressM=mat([44,86,56],"grass");

  // A villa with a flat terrace and a pool, one of the new white houses on the slope.
  function villa(K) {
    const {w,d,v}=K, S=d/2, E=w/2, h=2.6, wall=pick(whites,v,1), hw=Math.max(3,w*.62);
    K.block(0,0,.05,w-.2,d-.2,.3,stone);                                      // terrace wall
    K.block(-E+hw/2+.1,-S+(d*.55)/2+.1,.35,hw,d*.55,h-.3,wall);              // main block
    K.block(-E+hw/2+.1,-S+(d*.55)/2+.1,h+.03,hw+.2,d*.55+.2,.12,stone);
    K.block(-E+hw*.3,-S+d*.55+.1,.35,hw*.5,.5,.9,wall);                      // cantilevered second wing
    for(let i=0;i<Math.max(2,Math.floor(hw/1.1));i++) { const u=-E+.7+i*hw/Math.max(2,Math.floor(hw/1.1)); K.block(u,-S+d*.55+.14,.7,.6,.06,1.2,glassBlue); K.block(u,-S+d*.55+.14,1.9,.6,.06,.6,glassBlue); }
    K.block(-E+hw/2+.1,-S+d*.55+.4,h+.1,hw+.5,.9,.06,wood);                  // pergola
    // the pool and its deck
    const pw=Math.max(2,w-hw-1.1), pd=Math.min(d*.5,3.0);
    K.block(E-pw/2-.4,S-pd/2-.5,.32,pw+.4,pd+.4,.04,tile);
    K.block(E-pw/2-.4,S-pd/2-.5,.35,pw,pd,.02,poolBlue);
    for(const k of [-1,1]) K.block(E-pw/2-.4+k*pw*.25,S+.05,.36,.5,.9,.14,pick(awnings,v,k+2));   // two loungers
    K.oval(-E+.6,S-.5,.3,[[0,.1],[.5,.28],[1.4,.3],[2.2,.1],[2.5,.02]],cypressM,6);
    K.oval(E-.4,-S+.7,.3,[[0,.06],[.9,.08],[1.5,.05]],mat([110,84,60]),5); K.oval(E-.4,-S+.7,1.3,[[0,.2],[.4,.7],[.9,.55],[1.2,.1]],lawn[0],8);
    K.block(0,S-.08,.3,w-.2,.1,.5,mat([226,222,208],"ashlar"));
  }
  // A small hotel stepped down the slope: three white terraces, awnings, a pool at the bottom.
  function resort(K) {
    const {w,d,v}=K, S=d/2, E=w/2, wall=pick(whites,v,1);
    for(let i=0;i<3;i++) {
      const dd=d*(.42+i*.0), z=.05+i*1.45, n=-S+dd/2+i*d*.2, hh=1.35;
      K.block(0,n,z,w-.3-i*.4,dd,hh,wall);
      K.block(0,n,z+hh,w-.2-i*.4,dd+.2,.1,stone);
      for(let k=0;k<Math.max(3,Math.round(w/1.3));k++) {
        const m=Math.max(3,Math.round(w/1.3)), u=-w/2+(k+.5)*(w-.4)/m+.1;
        K.block(u,n+dd/2+.02,z+.35,.7,.06,.8,glassBlue);
        K.block(u,n+dd/2+.22,z+.1,.76,.4,.04,iron); K.block(u,n+dd/2+.4,z+.1,.76,.04,.4,iron);
        if(chance(v,k+i*9,.5)) K.block(u,n+dd/2+.1,z+1.0,.8,.5,.08,pick(awnings,v,k));
      }
    }
    K.block(0,S-.9,.05,w*.5,1.2,.1,tile); K.block(0,S-.9,.15,w*.5-.3,.9,.02,poolBlue);
    K.block(w/2-.7,S-.6,.05,.07,.07,2.6,zinc); K.block(w/2-.7+.35,S-.6,2.5,.7,.03,.4,red);
    K.block(-w/2+.5,-S+.5,3.5,.7,.5,.5,mat([160,164,160]));                    // rooftop plant
    K.block(-E+.9,S-.15,2.3,1.6,.1,.7,white); K.block(-E+.9,S-.1,2.5,1.4,.05,.3,blue);   // sign
  }
  // A konoba: a stone tavern with an arbour of vines, long tables, barrels, a grill.
  function konoba(K) {
    const {w,d,v}=K, S=d/2, h=2.1, wall=mat([204,194,168],"ashlar");
    K.block(0,-S/2+.2,.05,w-.4,d*.5,h,wall); K.ridged(0,-S/2+.2,h+.05,w+.1,d*.5+.3,.9,roofs[v%roofs.length],false,wall);
    K.doorS(-w*.2,.05,.7,1.4,woodDark,-S/2+.2+d*.25); K.winS(w*.15,.5,.7,.5,pick(shutters,v,1),0,-S/2+.2+d*.25);
    K.chimney(w*.25,-S/2,h+.5,.8);
    for(const [a,b] of [[-.42,.2],[.42,.2],[-.42,.85],[.42,.85]]) K.block(a*w,S*b,.05,.1,.1,1.8,woodDark);
    K.block(0,S*.5,1.85,w*.95,d*.42,.07,woodDark); K.block(0,S*.5,1.92,w*.9,d*.38,.06,mat([84,140,64],"grass"));
    for(const n of [.3,.75]) { K.block(0,S*n,.35,w*.6,.4,.06,teak); K.block(0,S*n-.35,.2,w*.6,.2,.2,teak); K.block(0,S*n+.35,.2,w*.6,.2,.2,teak); }
    K.oval(w/2-.35,S*.2,.05,[[0,.3],[.35,.36],[.6,.3],[.65,.04]],mat([130,92,60]),8);
    K.block(-w/2+.35,S*.85,.05,.8,.6,.8,stone); K.block(-w/2+.35,S*.85,.85,.7,.5,.05,iron);       // grill
    K.block(0,-S/2+.2+d*.25+.04,1.5,1.4,.05,.4,mat([46,90,60])); K.block(0,-S/2+.2+d*.25+.06,1.55,1.2,.04,.2,white);
  }
  // A beach bar: a thatched roof on poles, a deck, a counter and stools.
  function beachBar(K) {
    const {w,d,v}=K, S=d/2;
    K.block(0,0,.05,w-.1,d-.1,.12,teak);
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) K.block(a*(w/2-.4),b*(d/2-.4),.17,.1,.1,2.0,woodDark);
    K.hip(0,0,2.1,w+.4,d+.4,.9,thatch);
    K.block(0,-S+.7,.17,w-1.2,.5,.9,mat([96,160,160],"stucco")); K.block(0,-S+.7,1.07,w-1.0,.6,.06,teak);
    for(let i=0;i<Math.floor(w-1.5);i++) { K.oval(-w/2+.9+i*.9,-S+1.3,.17,[[0,.14],[.4,.1],[.55,.17]],iron,6); }
    for(const [a,b] of [[-.25,.2],[.25,.2],[0,.55]]) { K.block(a*w,b*d,.17,.7,.7,.04,teak); K.block(a*w,b*d,.2,.06,.06,.45,woodDark); }
    K.block(w/2-.5,S-.3,.17,.05,.05,1.8,woodDark); K.block(w/2-.5+.4,S-.3,1.5,.8,.04,.4,mat([232,70,60]));
  }
  // Sunbeds and umbrellas laid out on a patch of sand.
  function loungers(K) {
    const {w,d,v}=K;
    K.block(0,0,.02,w-.05,d-.05,.04,sand);
    const cols=Math.max(1,Math.floor(w/1.6)), rows=Math.max(1,Math.floor(d/2.2));
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const u=-w/2+(i+.5)*w/cols, n=-d/2+(j+.5)*d/rows, c=pick(awnings,v,i+j*3);
      K.block(u-.25,n+.2,.06,.4,.9,.14,white); K.block(u+.25,n+.2,.06,.4,.9,.14,white);
      K.block(u-.25,n+.15,.2,.34,.7,.04,c); K.block(u+.25,n+.15,.2,.34,.7,.04,c);
      K.block(u,n-.7,.06,.05,.05,1.9,woodDark);
      K.hip(u,n-.7,1.9,1.5,1.5,.3,c);
    }
  }
  function volley(K) {
    const {w,d}=K, line=mat([240,244,236]);
    K.block(0,0,.02,w-.05,d-.05,.04,sand);
    K.block(0,0,.07,w-1,d-1,.012,mat([234,218,170]));
    for(const [u,n,l,s] of [[0,-d/2+.5,w-1,.06],[0,d/2-.5,w-1,.06],[-w/2+.5,0,.06,d-1],[w/2-.5,0,.06,d-1]]) K.block(u,n,.08,l,s,.01,line);
    for(const s of [-1,1]) K.block(0,s*(d/2-.4),.06,.08,.08,1.9,iron);
    K.block(0,0,.06,.04,d-.8,.04,iron);
    K.block(0,0,1.05,.02,d-.8,.5,mat([236,236,230]));
    for(const n of [-d/2+.4,d/2-.4]) K.block(0,n,.06,.08,.08,1.9,iron);
  }
  // Nets hung on poles to dry and a pile of buoys and crates by a fishing boat's berth.
  function nets(K) {
    const {w,d,v}=K;
    for(let i=0;i<=Math.floor(w/1.4);i++) K.block(-w/2+.2+i*w/Math.max(1,Math.floor(w/1.4)),0,.05,.07,.07,1.5,woodDark);
    K.block(0,0,1.3,w-.2,.05,.05,woodDark);
    for(let i=0;i<Math.floor(w/.4);i++) K.block(-w/2+.3+i*.4,0,.5+(i%3)*.08,.4,.03,.8-(i%3)*.08,net);
    K.block(w/2-.4,d/2-.3,.05,.5,.4,.4,mat([188,140,86])); K.oval(-w/2+.5,d/2-.3,.05,[[0,.2],[.3,.2],[.4,.1]],buoy,6);
    K.oval(-w/2+1.1,d/2-.3,.05,[[0,.2],[.3,.2],[.4,.1]],white,6);
  }
  function sheepPen(K) {
    const {w,d,v}=K;
    K.block(0,0,.03,w-.1,d-.1,.04,mat([160,136,96],"earth"));
    for(const [u,n,l,s] of [[0,-d/2+.1,w,.18],[0,d/2-.1,w,.18],[-w/2+.1,0,.18,d],[w/2-.1,0,.18,d]]) K.block(u,n,.05,l,s,.55,mat([196,186,160],"ashlar"));
    K.block(-w/2+.8,-d/2+.6,.05,1.1,.8,.8,woodDark); K.gable(-w/2+.8,-d/2+.6,.85,1.3,1.0,.3,mat([150,70,56]),false,woodDark);
    for(let i=0;i<Math.max(3,Math.floor(w*d/2));i++) {
      const u=-w/2+1.2+((i*1.7)%(w-1.8)), n=-d/2+.9+((i*1.1)%(d-1.4));
      K.block(u,n,.1,.5,.28,.3,fleece); K.block(u+.3,n,.28,.2,.2,.18,mat([60,56,54])); K.block(u-.1,n,.05,.04,.04,.12,mat([60,56,54])); K.block(u+.1,n,.05,.04,.04,.12,mat([60,56,54]));
    }
    K.block(w/2-.5,d/2-.5,.05,.7,.5,.5,hay);
  }
  // An ice-cream or souvenir kiosk with an awning and a menu board.
  function stand(K) {
    const {w,d,v}=K, S=d/2, c=pick([kiosk,mat([70,150,200]),mat([236,200,70])],v,1);
    K.block(0,-.1,.05,w-.2,d-.4,1.7,c); K.block(0,S-.14,.7,w-.4,.06,.8,glassBlue); K.block(0,S-.08,.7,w-.2,.3,.06,white);
    K.hip(0,-.1,1.75,w+.2,d-.2,.4,pick(awnings,v,3));
    K.oval(w/2+.2,S-.2,.05,[[0,.05],[1.8,.05]],iron,4); K.block(w/2+.2,S-.2,1.7,.5,.04,.4,white);
    K.oval(-w/2-.2,S-.1,1.7,[[0,.06],[.18,.2],[.55,.14],[.62,.02]],mat([246,226,196]),8);   // the big cone on the roof
  }
  // The hill chapel: a whitewashed room, a cross, the flight of stone steps and a lone cypress.
  function hillChapel(K) {
    const {w,d,v}=K, S=d/2, h=1.9, wall=mat([244,240,228],"stucco");
    K.block(0,0,.05,w-.6,d-.8,h,wall); K.block(0,0,.05,w-.4,d-.6,.2,stone);
    K.ridged(0,0,h+.05,w,d-.5,.8,roofs[1],false,wall);
    K.block(0,S-.4,h-.1,.5,.2,.8,wall); K.block(0,S-.4,h+.65,.07,.07,.5,iron); K.block(0,S-.4,h+.88,.3,.06,.06,iron);
    K.doorS(0,.05,.6,1.1,woodDark,S-.4-.04); K.winS(-w*.25,.8,.5,.22,null,1,S-.4);
    for(let i=0;i<4;i++) K.block(0,S-.2+i*.3,.05,1.0,.3,.1+i*0,stoneDark);
    K.oval(w/2-.2,S-.3,.05,[[0,.1],[.3,.28],[1.3,.3],[2.0,.1],[2.5,.02]],cypressM,6);
  }
  // Holy Cross monastery (Arbanija): a church with a bell wall and a cloister court, a cypress walk.
  function monastery(K) {
    const {w,d,v}=K, S=d/2, E=w/2, wall=mat([240,228,200],"stucco");
    K.block(0,S/2,.05,w-.3,d/2-.2,2.9,wall); K.block(0,S/2,.05,w-.2,d/2-.1,.3,stoneDark);
    for(let i=0;i<Math.max(3,Math.floor(w/1.3));i++) { const m=Math.max(3,Math.floor(w/1.3)), u=-w/2+(i+.5)*w/m; K.winS(u,.6,.8,.46,pick(shutters,v,i),0,S-.2); K.winS(u,1.8,.8,.46,pick(shutters,v,i+4),0,S-.2); }
    K.ridged(0,S/2,2.95,w+.3,d/2+.2,1.1,roofs[2],false,wall);
    // the cloister range and the church on the north
    K.block(-E+1.4,-S/2+.2,.05,2.6,d/2-.5,3.6,wall); K.ridged(-E+1.4,-S/2+.2,3.65,2.9,d/2-.2,1.4,roofs[3],true,wall);
    K.block(1.0,-S/2+.2,.05,w-4.6,d/2-.5,2.2,wall); K.ridged(1.0,-S/2+.2,2.25,w-4.3,d/2-.2,.9,roofs[4],false,wall);
    K.block(-E+1.4,-S/2+.2+d/4-.1+.05,.05,1.0,.08,1.6,woodDark); K.oval(-E+1.4,-S/2+.2+d/4,2.3,[[0,.35],[.05,.35]],glassBlue,10);
    K.block(E-.9,-S/2+.2,3.05,.8,.8,2.1,wall); K.block(E-.9,-S/2+.2+.42,3.6,.5,.06,1.0,voidInk); K.hip(E-.9,-S/2+.2,5.15,.9,.9,.8,roofs[2]);
    K.block(E-.9,-S/2+.2,5.95,.07,.07,.5,iron);
    for(let i=0;i<Math.floor(w/1.8);i++) K.oval(-E+.8+i*1.8,S+.3,.05,[[0,.1],[.3,.28],[1.6,.3],[2.4,.1],[3.0,.02]],cypressM,6);
    K.block(0,S+.45,.04,w*.8,.6,.1,stoneDark);
  }
  // A short stone wharf for a village: bollards, a ring and steps down to the water.
  function wharf(K) {
    const {w,d,v}=K;
    K.block(0,0,.05,w,d,.3,mat([198,188,164],"ashlar"));
    for(let i=0;i<=Math.floor(w/3);i++) K.oval(-w/2+.8+i*3,d/2-.2,.35,[[0,.12],[.14,.1],[.2,.18]],iron,6);
    for(let i=0;i<3;i++) K.block(w/2-.8,d/2+.1+i*.2,.1-i*.1,.9,.2,.2,stone);
  }
  // Washing line between two walls: the small, lively detail of every lane.
  function laundry(K) {
    const {w,d,v}=K;
    K.block(-w/2+.1,0,.05,.06,.06,2.2,woodDark); K.block(w/2-.1,0,.05,.06,.06,2.2,woodDark);
    K.block(0,0,2.1,w-.2,.02,.02,iron);
    for(let i=0;i<Math.max(2,Math.floor(w*1.2));i++) { const u=-w/2+.4+i*(w-.8)/Math.max(2,Math.floor(w*1.2)); K.block(u,0,1.55,.34,.02,.55,pick(cloth,v,i)); }
  }

  const types={ ciovoVilla:villa, ciovoResort:resort, ciovoKonoba:konoba, ciovoBeachBar:beachBar, ciovoLoungers:loungers, ciovoVolley:volley,
    ciovoNets:nets, ciovoSheepPen:sheepPen, ciovoStand:stand, ciovoHillChapel:hillChapel, ciovoMonastery:monastery, ciovoWharf:wharf, ciovoLaundry:laundry };
  function draw(mesh,o) {
    const fn=types[o.type];
    if(!fn) return false;
    fn(kit(mesh,o));
    return true;
  }
  const kinds={
    pancake:"ciovoVilla ciovoResort ciovoKonoba ciovoStand",
    shell:"ciovoHillChapel ciovoMonastery",
    light:"ciovoBeachBar ciovoLoungers ciovoVolley ciovoNets ciovoLaundry",
    sectional:"ciovoSheepPen ciovoWharf"
  };
  return {draw,types:Object.keys(types),kinds};
})();
