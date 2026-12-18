"use strict";

// The country and the edge of town round Trogir: farmhouses and barns, vineyards,
// greenhouses, a cemetery, the supermarket, the petrol station, the health centre,
// the school, the bus station and the shipyard. Each type is drawn from its
// footprint like the old-town houses in trogir-art.js, and listed in `kinds` so
// it can be knocked down.
const TrogirFarm=(()=>{
  const {mat,pick,chance,kit,palette:P}=TrogirArt;
  const {plaster,roofs,shutters,stone,stoneDark,stoneWarm,white,voidInk,wood,woodDark,iron,zinc,glassBlue,awnings,lawn,red,blue,gold}=P;
  const hay=mat([214,184,92]), straw=mat([224,198,120]), tin=mat([150,156,158]), tinRed=mat([150,70,56]), tinBlue=mat([74,104,140]);
  const soil=mat([128,98,70],"earth"), vine=mat([84,136,64],"grass"), vineDark=mat([62,108,52],"grass"), grape=mat([108,56,112]), grapeG=mat([164,190,96]);
  const poly=mat([236,240,236]), crate=mat([188,140,86]), tomb=mat([226,222,212],"ashlar"), tombDark=mat([88,92,96]);
  const asphalt=mat([84,88,94],"earth"), line=mat([240,244,236]), konzum=mat([200,40,44]), orange=mat([226,126,36]);
  const walls=[mat([236,226,202],"stucco"),mat([222,206,170],"stucco"),mat([232,214,190],"stucco"),mat([204,196,184],"stucco")];
  const stoneFarm=mat([206,196,170],"ashlar");

  // ---- the farm -----------------------------------------------------------------------
  function farmhouse(K) {
    const {w,d,v}=K, S=d/2, E=w/2, h=2.6, wall=chance(v,1,.6)?stoneFarm:pick(walls,v,2);
    K.block(0,0,.05,w-.3,d-.3,h,wall); K.block(0,0,.05,w-.2,d-.2,.28,stoneDark);
    K.ridged(0,0,h+.05,w+.3,d+.3,1.1,pick(roofs,v,3),w<d,wall);
    K.chimney(w*.22,0,h+.6,.9);
    K.doorS(-w*.2,.05,.7,1.4,woodDark,S-.15); K.winS(w*.15,.55,.8,.46,pick(shutters,v,4),0,S-.15); K.winS(-w*.2,1.5,.8,.46,pick(shutters,v,5),0,S-.15); K.winS(w*.2,1.5,.8,.46,pick(shutters,v,6),0,S-.15);
    K.winE(0,.6,.8,.46,pick(shutters,v,4),0,E-.15); K.winE(0,1.5,.8,.46,pick(shutters,v,7),0,E-.15);
    // outside stair to the upper door, a vine pergola over the terrace, a well, a bread oven
    K.block(E-.3,S-1.0,.05,.5,1.3,.9,stone); K.block(E-.3,S-1.0,.95,.7,.7,.08,stone);
    for(const [a,b] of [[-.9,.2],[.9,.2],[-.9,1.0],[.9,1.0]]) K.block(-w*.2+a,S+b,.05,.08,.08,1.8,woodDark);
    K.block(-w*.2,S+.6,1.85,2.1,1.0,.07,vine); K.block(-w*.2,S+.6,1.8,1.9,.9,.05,woodDark);
    K.oval(-E+.3,S+.9,.05,[[0,.3],[.5,.28],[.6,.34]],stone,8); K.block(-E+.3,S+.9,.6,.7,.06,.06,woodDark);
    K.oval(E+.25,0,.05,[[0,.34],[.5,.3],[.62,.04]],mat([188,168,140]),8);
    // washing line and a stack of firewood
    K.block(0,S+.25,1.1,w*.5,.02,.02,iron); for(const u of [-.4,0,.4]) K.block(u*w*.35,S+.25,.7,.22,.02,.4,pick(P.cloth,v,u*9+9));
    K.block(E+.3,-S+.5,.05,.4,1.2,.5,woodDark);
  }
  function barn(K) {
    const {w,d,v}=K, S=d/2, h=2.5, wood2=mat([156,112,70]);
    K.block(0,0,.05,w-.2,d-.2,h,wood2);
    for(let i=0;i<w*2-1;i++) K.block(-w/2+.4+i*.5,S-.08,.05,.03,.04,h,woodDark);
    K.block(0,S-.08,.05,1.4,.06,1.9,woodDark); K.block(0,S-.04,.05,.06,.06,1.9,iron);
    K.ridged(0,0,h+.05,w+.3,d+.3,1.2,tinRed,false,wood2);
    K.block(0,S-.1,h+.2,.7,.07,.6,voidInk);                                 // hayloft hatch
    K.block(-w*.3,S+.35,.05,1.2,.7,.7,hay); K.block(-w*.3,S+.35,.75,1.0,.6,.55,hay);   // bales at the door
    // a tractor
    K.block(w*.3,S+.55,.15,.9,.5,.4,mat([46,130,70])); K.block(w*.3-.45,S+.55,.5,.4,.4,.55,mat([46,130,70])); K.block(w*.3-.45,S+.55,1.05,.5,.5,.06,iron);
    for(const [a,b] of [[-.3,-.3],[-.3,.3],[.4,-.28],[.4,.28]]) K.block(w*.3+a,S+.55+b,.04,.34,.1,.34,mat([40,40,44]));
  }
  // ---- fields -------------------------------------------------------------------------
  function vineyard(K) {
    const {w,d,v}=K, rows=Math.floor((d-.4)/.8), ripe=chance(v,1,.5);
    K.block(0,0,.02,w-.1,d-.1,.04,soil);
    for(let i=0;i<rows;i++) {
      const n=-d/2+.5+i*(d-1)/Math.max(1,rows-1);
      K.block(0,n,.05,w-.5,.4,.44,i%2?vine:vineDark);
      K.block(0,n,.3,w-.5,.45,.12,i%2?vineDark:vine);
      if(ripe) for(let k=0;k<Math.floor(w*1.3);k++) K.block(-w/2+.4+k*.78,n+.22,.24,.14,.1,.14,chance(v,k+i*5,.5)?grape:grapeG);
      for(const u of [-w/2+.3,w/2-.3,0]) K.block(u,n,.05,.05,.05,.8,woodDark);
      K.block(0,n,.8,w-.5,.02,.02,iron);
    }
    if(w>=5 && d>=4) { K.block(w/2-.7,-d/2+.6,.05,.9,.8,.9,stoneFarm); K.ridged(w/2-.7,-d/2+.6,.95,1.1,1.0,.4,roofs[0],false,stoneFarm); K.block(w/2-.7,-d/2+1.02,.05,.3,.04,.6,woodDark); }
  }
  function greenhouse(K) {
    const {w,d,v}=K, tunnels=Math.max(1,Math.floor(d/1.3));
    for(let i=0;i<tunnels;i++) {
      const n=-d/2+.65+i*d/tunnels;
      for(let k=0;k<=w*2;k++) { const u=-w/2+.3+k*(w-.6)/(w*2); K.block(u,n,.05,.05,1.0,.06,iron); }
      K.block(0,n,.05,w-.4,1.0,.5,poly); K.block(0,n,.5,w-.4,.8,.3,poly); K.block(0,n,.8,w-.4,.5,.14,poly);
      K.block(0,n,.1,w-.6,.7,.14,mat([84,150,70]));
    }
    K.block(w/2-.4,-d/2+.2,.05,.7,.7,.8,crate);
  }
  function hayfield(K) {
    const {w,d,v}=K;
    K.block(0,0,.02,w-.1,d-.1,.04,straw);
    for(let i=0;i<Math.floor(w*d/4);i++) {
      const u=-w/2+.8+((i*2.1)%(w-1.6)), n=-d/2+.8+(Math.floor(i*2.1/(w-1.6))*1.7)%(d-1.6);
      K.oval(u,n,.05,[[0,.5],[.35,.5],[.85,.36],[1.0,.04]],hay,6);
    }
  }
  // ---- the cemetery: a walled yard, a gate, rows of tombs, cypresses and a chapel -----
  function cemetery(K) {
    const {w,d,v}=K, S=d/2;
    K.block(0,0,.02,w-.1,d-.1,.04,mat([168,164,140],"pavers"));
    for(const [u,n,l,s] of [[0,-S+.15,w,.3],[-w/2+.15,0,.3,d],[w/2-.15,0,.3,d]]) K.block(u,n,.05,l,s,1.2,mat([226,218,196],"stucco"));
    for(const s of [-1,1]) K.block(s*(w/2-1.7),S-.15,.05,3.4,.3,1.2,mat([226,218,196],"stucco"));
    K.block(0,S-.15,1.5,2.4,.3,.12,stone); for(const s of [-1,1]) K.block(s*1.0,S-.15,.05,.3,.3,1.6,stone);
    K.block(0,S-.15,.1,1.6,.04,1.3,iron);
    // rows of tombs, each with a cross or a little roof, flowers and a candle
    for(let j=0;j<Math.floor((d-3.5)/1.3);j++) for(let i=0;i<Math.floor((w-2)/1.1);i++) {
      if((i+j*3)%7===5) continue;
      const u=-w/2+1.3+i*1.1, n=-S+1.0+j*1.3, big=chance(v,i*7+j,.3);
      K.block(u,n,.05,.7,.9,big?.3:.18,big?tomb:tombDark);
      K.block(u,n-.4,.05,.5,.1,big?.9:.55,tomb);
      if(big) K.block(u,n,.35,.7,.9,.06,stone);
      K.block(u,n+.1,.2,.2,.3,.06,pick([red,gold,white,mat([200,100,140])],v,i+j));
      K.block(u+.25,n+.4,.05,.06,.06,.2,mat([232,70,50]));
    }
    // the chapel in the north-east corner and cypress trees along the wall
    K.block(w/2-1.4,-S+1.2,.05,2.0,1.7,1.7,mat([234,226,204],"stucco")); K.ridged(w/2-1.4,-S+1.2,1.75,2.3,2.0,.8,roofs[2],false,mat([234,226,204],"stucco"));
    K.block(w/2-1.4,-S+2.08,.05,.5,.05,1.1,woodDark);
    K.block(w/2-1.4,-S+.9,2.6,.06,.06,.5,iron); K.block(w/2-1.4,-S+.9,2.85,.3,.06,.06,iron);
    for(let i=0;i<Math.floor(w/2.5);i++) K.oval(-w/2+1.0+i*2.5,S-.9,.05,[[0,.1],[.3,.28],[1.3,.3],[2.0,.1],[2.5,.02]],mat([44,86,56],"grass"),6);
  }
  // ---- town edge ----------------------------------------------------------------------
  function supermarket(K) {
    const {w,d,v}=K, S=d/2, E=w/2;
    K.block(0,0,.05,w-.2,d-.2,2.2,mat([226,222,210],"stucco"));
    K.block(0,0,2.25,w,d,.2,mat([180,182,180]));
    K.block(0,S-.09,1.1,w-.8,.06,1.0,glassBlue); K.block(0,S-.06,.1,w-.8,.06,.14,iron);
    K.block(-w*.2,S-.07,1.6,w*.5,.1,.5,v%2?konzum:orange);                       // the sign band
    K.block(-w*.2,S-.02,1.7,w*.42,.04,.28,white);
    K.block(w*.32,S-.07,.1,.9,.06,1.0,iron); K.block(w*.32,S-.1,.1,.8,.04,.9,glassBlue);
    for(let i=0;i<3;i++) K.block(-w*.38+i*.5,S+.35,.1,.4,.5,.55,zinc);            // trolleys
    K.block(0,-S+.3,2.45,w-.8,.5,.4,tin);                                         // rooftop plant
    K.block(E-.5,-S+.9,2.45,.6,.6,.5,tin);
    K.block(0,S+.4,.04,w-.2,.8,.03,asphalt);
    K.oval(w/2+.4,S+.2,.05,[[0,.04],[2.6,.04],[2.6,.3]],iron,4); K.block(w/2+.4,S+.2,2.6,.7,.08,.4,konzum);   // flag pole sign
  }
  function petrol(K) {
    const {w,d,v}=K, S=d/2;
    K.block(0,0,.03,w,d,.032,asphalt);
    K.block(-w*.2,-S+.8,.05,w*.35,1.2,1.6,mat([232,228,216],"stucco")); K.block(-w*.2,-S+.8,1.65,w*.4,1.4,.1,iron);
    K.block(-w*.2,-S+1.42,.5,w*.28,.04,.7,glassBlue);
    K.block(w*.15,.4,2.5,w*.55,d*.5,.14,white); K.block(w*.15,.4,2.64,w*.55,d*.5,.06,konzum); K.block(w*.15,.4+d*.25,2.1,w*.55,.05,.4,konzum);
    for(const [a,b] of [[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]]) K.block(w*.15+a*w*.5,.4+b*d*.8,.05,.18,.18,2.5,white);
    for(const a of [-.2,.2]) for(const b of [-.12,.12]) { K.block(w*.15+a*w,.4+b*d,.05,.3,.5,1.0,konzum); K.block(w*.15+a*w,.4+b*d-.05,.7,.2,.05,.2,glassBlue); }
    K.oval(w/2-.4,S-.4,.05,[[0,.04],[3.4,.04],[3.45,.3]],iron,4); K.block(w/2-.4,S-.4,3.4,.9,.1,.6,konzum); K.block(w/2-.4,S-.4,3.0,.9,.1,.34,white);
  }
  function health(K) {
    const {w,d,v}=K, S=d/2, h=4.2, wall=mat([240,238,228],"stucco");
    K.block(0,0,.05,w-.2,d-.2,h,wall); K.block(0,0,h+.05,w,d,.2,tin);
    for(let f=0;f<3;f++) for(let i=0;i<Math.max(3,Math.round(w/1.4));i++) { const m=Math.max(3,Math.round(w/1.4)), u=-w/2+(i+.5)*w/m; K.winS(u,.55+f*1.3,.8,.55,white,0,S-.1); }
    for(let f=0;f<3;f++) for(let i=0;i<Math.max(2,Math.round(d/1.4));i++) { const m=Math.max(2,Math.round(d/1.4)), n=-d/2+(i+.5)*d/m; K.winE(n,.55+f*1.3,.8,.55,white,0,w/2-.1); }
    K.block(0,S+.4,.05,2.4,.9,.1,concreteLight()); K.block(0,S+.4,2.3,2.6,1.0,.14,white); K.block(-1.1,S+.8,.05,.1,.1,2.3,white); K.block(1.1,S+.8,.05,.1,.1,2.3,white);
    K.doorS(0,.05,1.2,1.5,glassBlue,S-.1);
    // the red cross on the upper wall and the ambulance bay
    K.block(w*.28,S-.07,2.8,.9,.05,.28,red); K.block(w*.28,S-.07,2.5,.28,.05,.9,red);
    K.block(-w*.35,S+.7,.05,2.0,1.2,1.0,white); K.block(-w*.35,S+.7,.7,2.0,1.1,.5,mat([220,50,46])); K.block(-w*.35,S+.7,1.1,1.0,.1,.1,blue);
    K.block(w/2-1.0,-d/2+1.0,h+.25,1.4,1.4,.6,tin);
  }
  const concreteLight=()=>mat([198,196,188],"stucco");
  function school(K) {
    const {w,d,v}=K, S=d/2, h=2.7, wall=mat([240,226,188],"stucco"), bw=w-3, cx=-1.5;   // the yard and goal stay inside the footprint
    K.block(cx,0,.05,bw-.2,d-.2,h,wall); K.block(cx,0,h+.05,bw,d,.18,mat([170,92,70],"pantile"));
    for(let f=0;f<2;f++) for(let i=0;i<Math.max(3,Math.round(bw/1.2));i++) { const m=Math.max(3,Math.round(bw/1.2)), u=cx-bw/2+(i+.5)*bw/m; K.winS(u,.5+f*1.3,.85,.6,null,0,S-.1); }
    K.block(cx,S-.1,.05,1.6,.1,1.2,woodDark); K.block(cx,S-.05,1.3,2.0,.1,.7,blue); K.block(cx,S-.02,1.45,1.5,.05,.3,white);
    K.block(w/2-1.4,0,.04,2,d,.03,mat([170,120,96])); K.block(w/2-1.4,0,.07,1.9,.05,.01,white);   // yard with a hopscotch line
    K.block(w/2-.5,.4,.05,.07,.07,2.8,iron); K.block(w/2-.5,.4,2.8,.6,.04,.04,iron);          // goal
  }
  function busStation(K) {
    const {w,d,v}=K, S=d/2;
    K.block(0,0,.03,w,d,.04,mat([160,162,158],"stucco"));
    K.block(0,-S+.7,.05,w-.4,.5,2.2,mat([200,200,196],"stucco")); K.block(0,-S+.7,2.25,w,1.4,.12,tin);
    for(let i=0;i<Math.floor(w/1.4);i++) K.block(-w/2+.8+i*1.4,-S+1.2,.05,.9,.08,.4,blue);
    for(let i=0;i<2;i++) {
      const u=-w*.22+i*w*.45, c=i?mat([46,110,170]):mat([232,230,222]);
      K.block(u,S-1.0,.18,w*.35,1.0,1.4,c); K.block(u,S-1.0,.62,w*.34,1.02,.46,glassBlue); K.block(u,S-1.0,1.6,w*.35,.9,.06,white);
      for(const a of [-.3,.3]) K.oval(u+a*w*.3,S-.5,.04,[[0,.2],[.1,.2]],iron,6);
    }
  }
  // ---- the shipyard: a long hall with a gantry crane and a slipway --------------------
  function shipyardHall(K) {
    const {w,d,v}=K, S=d/2, h=4.0, blue2=mat([62,100,140]);
    K.block(0,0,.05,w-.2,d-.2,h,blue2);
    for(let i=0;i<w*2;i++) K.block(-w/2+.3+i*.5,S-.08,.05,.03,.03,h,tinBlue);
    K.block(0,S-.1,.05,3.0,.08,3.4,woodDark);                                     // the great door
    for(let i=0;i<5;i++) K.block(-1.2+i*.6,S-.05,.05,.04,.04,3.4,iron);
    K.gable(0,0,h+.05,w+.3,d+.3,1.4,tin,false,blue2);
    for(let i=0;i<Math.floor(w/2.4);i++) K.block(-w/2+1.2+i*2.4,0,h+1.05,1.0,d*.5,.3,glassBlue);
    K.block(w*.3,S-.08,2.0,.8,.07,.9,white); K.block(w*.3,S-.04,2.2,.6,.05,.3,blue2);   // office window and sign
    K.block(-w*.3,S+.5,.05,1.2,1.0,.8,crate);
  }
  function gantry(K) {
    const {w,d,v}=K, yellow=mat([236,190,40]);
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) K.block(a*(w/2-.3),b*(d/2-.3),.05,.4,.4,5.0,yellow);
    K.block(0,-d/2+.3,5.0,w,.4,.4,yellow); K.block(0,d/2-.3,5.0,w,.4,.4,yellow);
    K.block(0,0,5.1,.5,d,.3,yellow);
    K.block(.3,0,4.5,.12,.12,.8,iron); K.block(.3,0,4.2,.4,.3,.3,red);
    K.block(0,0,.05,w-.6,.2,.15,iron);
  }
  // ---- camp ground: tents, caravans, a washhouse -----------------------------------
  function camp(K) {
    const {w,d,v}=K, S=d/2;
    K.block(0,0,.03,w-.1,d-.1,.032,mat([142,176,110],"grass"));
    for(let j=0;j<Math.floor(d/2.4);j++) for(let i=0;i<Math.floor(w/2.4);i++) {
      const u=-w/2+1.3+i*2.4, n=-S+1.3+j*2.4, k=(i*5+j*3+v)%4;
      if(k===0) { K.gable(u,n,.05,1.5,1.2,.9,pick([mat([226,98,58]),mat([60,120,170]),mat([236,200,60])],v,i+j),false,white); }
      else if(k===1) { K.block(u,n,.12,1.8,.9,.9,white); K.block(u,n,1.0,1.8,.92,.1,mat([200,204,200])); K.block(u,n+.46,.5,.8,.04,.34,glassBlue); K.block(u-.2,n+.5,.05,.9,.04,.04,iron); }
      else if(k===2) { K.block(u,n,.05,1.1,.9,.45,mat([40,120,70])); K.block(u,n+.2,.5,.9,.04,.5,white); }
      else K.block(u,n,.05,.9,.9,.5,crate);
    }
    K.block(w/2-1.0,-S+.9,.05,1.8,1.4,1.5,mat([232,226,208],"stucco")); K.block(w/2-1.0,-S+.9,1.55,2.0,1.6,.12,tinRed);
  }
  // ---- a village church: nave, apse, a bell wall and a cypress -----------------------
  function villageChurch(K) {
    const {w,d,v}=K, S=d/2, h=2.6, wall=mat([240,234,214],"stucco");
    K.block(0,0,.05,w-.4,d-.4,h,wall); K.block(0,0,.05,w-.3,d-.3,.26,stoneDark);
    K.ridged(0,0,h+.05,w+.1,d+.1,1.0,roofs[3],w<d,wall);
    K.block(0,S-.2,h,w-.3,.2,.5,wall); K.block(0,S-.2,h+.5,w*.5,.2,.4,wall);
    K.block(0,S-.18,h+.9,.7,.18,.5,wall); K.block(0,S-.1,h+.95,.4,.2,.4,voidInk); K.block(0,S-.1,h+1.35,.5,.1,.06,wall);
    K.block(0,S-.1,h+1.4,.07,.07,.5,iron); K.block(0,S-.1,h+1.6,.3,.06,.07,iron);
    K.doorS(0,.05,.8,1.5,woodDark,S-.2); K.winS(-w*.28,1.0,1.0,.3,null,1,S-.2); K.winS(w*.28,1.0,1.0,.3,null,1,S-.2);
    K.oval(0,S-.2,h-.5,[[0,.25],[.05,.25]],glassBlue,10);
    K.oval(w/2+.1,S-.6,.05,[[0,.1],[.3,.28],[1.4,.3],[2.4,.1],[2.9,.02]],mat([44,86,56],"grass"),6);
    K.block(0,S+.5,.04,w*.5,.6,.1,stoneDark);
  }
  // ---- a stack of crates / pallets and a parked tractor: the tidy clutter of the yards -
  function yardClutter(K) {
    const {w,d,v}=K;
    for(let i=0;i<Math.max(2,Math.floor(w*d/2));i++) { const u=-w/2+.5+((i*1.3)%(w-1)), n=-d/2+.5+((i*.9)%(d-1)); K.block(u,n,.05,.7,.6,.4+(i%3)*.3,i%2?crate:woodDark); }
  }

  const types={ trogirFarm:farmhouse, trogirBarn:barn, trogirVineyard:vineyard, trogirGreenhouse:greenhouse, trogirHayfield:hayfield,
    trogirCemetery:cemetery, trogirSupermarket:supermarket, trogirPetrol:petrol, trogirHealth:health, trogirSchool:school,
    trogirBusStation:busStation, trogirShipyardHall:shipyardHall, trogirGantry:gantry, trogirCamp:camp, trogirVillageChurch:villageChurch,
    trogirYard:yardClutter };
  function draw(mesh,o) {
    const fn=types[o.type];
    if(!fn) return false;
    fn(kit(mesh,o));
    return true;
  }
  const kinds={
    pancake:"trogirFarm trogirBarn trogirSupermarket trogirHealth trogirSchool trogirShipyardHall",
    shell:"trogirVillageChurch",
    light:"trogirVineyard trogirGreenhouse trogirHayfield trogirPetrol trogirBusStation trogirCamp trogirYard",
    sectional:"trogirCemetery",
    tower:"trogirGantry"
  };
  return {draw,types:Object.keys(types),kinds};
})();
