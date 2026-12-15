"use strict";

// The water side of Trogir and Čiovo: bridges, piers, quays and every kind of boat,
// from a rowing boat in the canal to a superyacht at the Riva. Boats lie in water
// tiles; their `variant` picks the style, the colours and (as sixteenths of a turn
// in the tens) the heading. They are destructible like the rest: a hit sinks them.
const TrogirSea=(()=>{
  const {box,lathe,surface,noise}=World;
  const {mat,pick,chance,kit,palette:P}=TrogirArt;
  const {stone,stoneDark,stoneWarm,white,voidInk,wood,woodDark,iron,zinc,glassBlue,awnings,red,blue,gold}=P;
  const teak=mat([176,128,82]), teakDark=mat([120,84,52]), navy=mat([34,64,112]), cream=mat([234,220,184]), black=mat([36,40,44]);
  const hullPaints=[mat([34,64,112]),mat([188,52,46]),mat([46,110,80]),mat([228,196,70]),mat([40,40,46]),mat([86,140,184]),mat([200,110,50]),mat([236,236,230])];
  const sailCloth=[mat([248,246,236]),mat([232,226,206]),mat([244,214,176]),mat([206,230,236])];
  const water=mat([62,150,170],"adriatic"), foam=mat([232,244,242]);
  const deckGrey=mat([150,156,158],"stone"), concrete=mat([188,186,178],"stucco");
  const rail=mat([204,208,206]), asphalt=mat([84,88,94],"earth"), kerb=mat([200,196,184],"ashlar");

  // ---- boats -------------------------------------------------------------------------
  // A lofted hull along `length`, `layers` as [height, width scale, material]. The
  // boat points along +u in its own frame, then is turned to `heading`.
  function boat(K,{heading=0,length,beam,layers,deck=teak,bow=.34,stern=.78,cx=K.cx,cy=K.cy,slices=9}) {
    const c=Math.cos(heading), s=Math.sin(heading);
    const to=(u,n)=>[cx+u*c-n*s, cy+u*s+n*c];
    const profile=t=>{ // t from stern (0) to bow (1)
      if(t<.18) return stern+(1-stern)*(t/.18);
      if(t<.62) return 1;
      return Math.max(.05,1-Math.pow((t-.62)/.38,1.7)*.95);
    };
    for(let i=0;i<slices;i++) {
      const t=(i+.5)/slices, u=(t-.5)*length, wdt=beam*profile(t);
      let z=-.04;
      for(const [h,sc,m] of layers) { const [x,y]=to(u,0); box(K.mesh,x,y,z,length/slices*1.08,wdt*sc,h-z,m,1,heading); z=h; }
      // the deck
      const [x,y]=to(u,0); box(K.mesh,x,y,z-.02,length/slices*1.08,wdt*.92,.05,deck,1,heading);
    }
    const pos=(u,n,z)=>{ const [x,y]=to(u,n); return [x,y,z]; };
    const blk=(u,n,z,l,wd,h,m)=>{ const [x,y]=to(u,n); box(K.mesh,x,y,z,l,wd,h,m,1,heading); };
    return {pos,blk,to,c,s};
  }
  // a sail: a triangle drawn both ways
  const sail=(K,a,b,c2,m)=>{ surface(K.mesh,[a,b,c2,c2],m); surface(K.mesh,[c2,b,a,a],m); };

  // A small open wooden boat (gajeta): dark hull, a coloured stripe, thwarts, an oar.
  function gajeta(K) {
    const v=K.v, heading=(K.w>=K.d?0:Math.PI/2)+(v%2?Math.PI:0), L=Math.max(K.w,K.d)*.9;
    const paint=pick(hullPaints,v,1), stripe=pick(hullPaints,v,2);
    const B=boat(K,{heading,length:L,beam:Math.min(K.w,K.d)*.62,layers:[[.18,.82,paint],[.34,1,stripe],[.4,1,woodDark]],deck:teakDark,slices:6});
    for(const u of [-L*.12,L*.12]) B.blk(u,0,.28,.1,Math.min(K.w,K.d)*.55,.05,teak);
    if(chance(v,3,.5)) B.blk(-L*.38,0,.3,.22,.18,.28,black);                       // outboard
    if(chance(v,4,.4)) B.blk(0,0,.34,L*.5,.04,.04,woodDark);                       // oar
    if(chance(v,5,.4)) B.blk(L*.1,.15,.32,.3,.3,.12,pick(hullPaints,v,6));           // a fish crate
  }
  // A plastic runabout / small motor boat with a canopy.
  function runabout(K) {
    const v=K.v, heading=(K.w>=K.d?0:Math.PI/2)+(v%2?Math.PI:0), L=Math.max(K.w,K.d)*.92;
    const paint=pick(hullPaints,v,1);
    const B=boat(K,{heading,length:L,beam:Math.min(K.w,K.d)*.74,layers:[[.2,.84,white],[.4,1,paint],[.46,1,white]],deck:cream,slices:7});
    B.blk(-L*.06,0,.42,L*.3,Math.min(K.w,K.d)*.5,.36,glassBlue);
    B.blk(-L*.06,0,.78,L*.34,Math.min(K.w,K.d)*.58,.06,pick(awnings,v,7));
    B.blk(-L*.44,0,.4,.16,.2,.26,black);
    B.blk(L*.2,0,.45,L*.3,Math.min(K.w,K.d)*.4,.04,teak);
  }
  // A dinghy or small sailing boat with its sail furled over the boom.
  function sloop(K) {
    const v=K.v, heading=(K.w>=K.d?0:Math.PI/2)+(v%2?Math.PI:0), L=Math.max(K.w,K.d)*.94;
    const B=boat(K,{heading,length:L,beam:Math.min(K.w,K.d)*.66,layers:[[.2,.8,white],[.38,1,pick(hullPaints,v,1)],[.44,1,white]],deck:teak,slices:7});
    B.blk(-L*.02,0,.44,L*.3,Math.min(K.w,K.d)*.4,.2,white);
    B.blk(L*.04,0,.44,.06,.06,2.6+noise(v,2,3)*.7,zinc);
    B.blk(-L*.14,0,.9,L*.4,.07,.07,pick(sailCloth,v,3));
    B.blk(-L*.14,0,.96,L*.38,.1,.18,pick(sailCloth,v,4));
  }
  // A rigid inflatable (RIB) with a grey tube and a steering console.
  function rib(K) {
    const v=K.v, heading=(K.w>=K.d?0:Math.PI/2)+(v%2?Math.PI:0), L=Math.max(K.w,K.d)*.92, bm=Math.min(K.w,K.d)*.84;
    boat(K,{heading,length:L,beam:bm,layers:[[.3,1,mat([60,66,72])]],deck:mat([180,180,176]),stern:.9,slices:6});
    const B=boat(K,{heading,length:L*.8,beam:bm*.52,layers:[[.2,1,white]],deck:white,stern:.9,slices:4});
    B.blk(-L*.04,0,.3,.36,.4,.4,white); B.blk(-L*.04,0,.68,.34,.05,.3,glassBlue);
    B.blk(-L*.46,0,.3,.14,.2,.34,black);
  }
  // A fishing boat: broad, a small wheelhouse aft, a mast with a lamp and nets.
  function fisher(K) {
    const v=K.v, heading=(K.w>=K.d?0:Math.PI/2)+(v%2?Math.PI:0), L=Math.max(K.w,K.d)*.94, bm=Math.min(K.w,K.d)*.78;
    const B=boat(K,{heading,length:L,beam:bm,layers:[[.26,.84,pick(hullPaints,v,1)],[.5,1,pick(hullPaints,v,2)],[.62,1,white]],deck:teakDark,slices:8});
    B.blk(-L*.22,0,.62,L*.22,bm*.62,.78,white); B.blk(-L*.22,.0,.98,L*.24,bm*.7,.06,pick(awnings,v,3));
    B.blk(-L*.12,0,.8,.05,bm*.5,.3,glassBlue);
    B.blk(L*.12,0,.62,.06,.06,1.7,iron); B.blk(L*.12,0,2.2,.3,.06,.06,iron);
    B.blk(L*.28,0,.62,.5,bm*.4,.3,mat([88,120,100]));                        // the net
  }
  // A traditional gulet: a two-masted wooden schooner, deckhouse, awnings, furled sails.
  function gulet(K) {
    const v=K.v, heading=((K.v/10|0)%16)*Math.PI/8, L=Math.max(K.w,K.d)*.95, bm=Math.min(K.w,K.d)*.62;
    const B=boat(K,{heading,length:L,beam:bm,layers:[[.4,.86,white],[.86,1,teakDark],[.98,1,white]],deck:teak,stern:.82,slices:11});
    B.blk(-L*.18,0,.98,L*.3,bm*.7,.7,cream); B.blk(-L*.18,0,1.68,L*.34,bm*.76,.07,pick(awnings,v,2));
    B.blk(-L*.18,0,1.0,L*.28,bm*.72,.4,glassBlue);
    B.blk(L*.2,0,.98,L*.2,bm*.5,.1,mat([220,190,140]));
    for(const [u,h] of [[L*.22,5.8],[-L*.34,5.0]]) { B.blk(u,0,.98,.1,.1,h,teakDark); B.blk(u-.1,0,1.7,L*.25,.1,.1,teakDark); B.blk(u-L*.1,0,1.9,L*.22,.08,.4,pick(sailCloth,v,3)); }
    B.blk(L*.46,0,.98,.5,.05,.05,teakDark);                                   // bowsprit
    B.blk(-L*.46,0,1.0,.3,bm*.64,.1,teak);
  }
  // A motor yacht of three decks, flybridge, radar and a tender on the stern.
  function superyacht(K) {
    const v=K.v, heading=((K.v/10|0)%16)*Math.PI/8, L=Math.max(K.w,K.d)*.97, bm=Math.min(K.w,K.d)*.5;
    const paint=pick([mat([34,38,48]),white,mat([220,214,196])],v,1);
    const B=boat(K,{heading,length:L,beam:bm,layers:[[.55,.86,paint],[1.25,1,paint],[1.4,1,white]],deck:teak,stern:.9,bow:.2,slices:14});
    let z=1.4, len=L*.62, wd=bm*.8, at=-L*.08;
    for(let i=0;i<3;i++) {
      B.blk(at,0,z,len,wd,.58,white); B.blk(at+len*.04,0,z+.18,len*.9,wd*1.02,.2,black);
      B.blk(at,0,z+.58,len*1.04,wd*1.1,.08,i===2?teak:white);
      z+=.66; len*=.68; wd*=.84; at-=L*.04;
    }
    B.blk(at-len*.1,0,z,len*.36,wd*.5,.4,white); B.blk(at-len*.1,0,z+.4,.07,.07,1.2,zinc);
    B.blk(at-len*.1,0,z+1.0,.4,.08,.08,zinc);
    B.blk(-L*.46,0,1.45,L*.1,bm*.5,.1,teak);
    B.blk(-L*.4,bm*.15,1.55,L*.1,bm*.18,.3,white);                              // the tender
    B.blk(L*.32,0,1.4,L*.18,bm*.5,.1,mat([160,166,170]));                       // helipad marking
    B.blk(L*.32,0,1.5,.5,.5,.02,mat([220,60,50]));
  }
  // A two-deck excursion boat with a long awning, for the Riva piers.
  function tourBoat(K) {
    const v=K.v, heading=((K.v/10|0)%16)*Math.PI/8, L=Math.max(K.w,K.d)*.96, bm=Math.min(K.w,K.d)*.66;
    const paint=pick([mat([196,56,50]),mat([36,84,132]),mat([46,120,98])],v,1);
    const B=boat(K,{heading,length:L,beam:bm,layers:[[.3,.88,paint],[.78,1,white],[.9,1,paint]],deck:teak,stern:.86,slices:12});
    B.blk(-L*.04,0,.9,L*.62,bm*.82,.5,white); B.blk(-L*.04,0,1.0,L*.6,bm*.86,.24,glassBlue);
    B.blk(-L*.04,0,1.4,L*.66,bm*.88,.07,white);
    for(let i=0;i<6;i++) B.blk(-L*.3+i*L*.1,bm*.4,1.47,.05,.05,.5,iron);
    B.blk(-L*.04,0,2.0,L*.5,bm*.9,.06,pick(awnings,v,2));
    B.blk(L*.1,0,1.4,L*.18,bm*.5,.5,white); B.blk(L*.1,0,1.9,L*.2,bm*.55,.05,paint);
    B.blk(L*.16,0,1.95,.06,.06,.7,zinc);
    B.blk(-L*.26,0,1.95,.4,.4,.5,white);                                         // funnel
  }
  // A kayak: two thin tubes with a paddler's seat; canoes line the canal.
  function kayak(K) {
    const v=K.v, heading=(K.w>=K.d?0:Math.PI/2)+(v%2?Math.PI:0), L=Math.max(K.w,K.d)*.9, bm=Math.min(K.w,K.d)*.4;
    const B=boat(K,{heading,length:L,beam:bm,layers:[[.16,.85,pick(hullPaints,v,1)],[.24,1,pick(hullPaints,v,2)]],deck:white,stern:.5,slices:6});
    B.blk(0,0,.26,.34,bm*.6,.06,black);
  }

  // ---- bridges and piers ------------------------------------------------------------
  // Čiovski most: the old crossing from the Sea Gate to Čiovo. Stone piers, a stone
  // parapet, a movable steel span in the middle with two winch towers.
  function liftBridge(K) {
    const {w,d,v}=K, long=d>=w, L=long?d:w, W=long?w:d;
    const B=(u,n,z,l,s,h,m)=>long?K.block(n,u,z,s,l,h,m):K.block(u,n,z,l,s,h,m);   // u along, n across
    B(0,0,.14,L,W,.26,kerb);
    B(0,0,.08,L-.2,W-.2,.08,stoneDark);
    for(let i=0;i<=Math.floor(L/4);i++) { const u=-L/2+.8+i*(L-1.6)/Math.max(1,Math.floor(L/4)); B(u,0,-.55,.9,W+.1,.7,stoneDark); }
    // parapets
    const span=[-L*.14,L*.14];
    for(const s of [-1,1]) {
      B(0,s*(W/2-.1),.4,L,.16,.34,stone);
      B(0,s*(W/2-.1),.74,L,.22,.07,stoneWarm);
      for(let i=0;i<=Math.floor(L/2.5);i++) { const u=-L/2+i*L/Math.floor(L/2.5); B(u,s*(W/2-.1),.74,.28,.28,.14,stone); }
      B((span[0]+span[1])/2,s*(W/2-.1),.74,span[1]-span[0],.06,.55,rail);                // steel rail on the movable span
      B((span[0]+span[1])/2,s*(W/2-.1),1.28,span[1]-span[0],.08,.06,rail);
    }
    // the movable span and the winch towers
    B((span[0]+span[1])/2,0,.4,span[1]-span[0],W-.3,.06,mat([112,122,126]));
    for(const u of span) for(const s of [-1,1]) { B(u,s*(W/2-.1),.4,.34,.34,1.9,mat([96,108,112])); B(u,s*(W/2-.1),2.3,.5,.5,.12,iron); }
    for(const u of span) B(u,0,2.1,.12,W-.1,.1,iron);
    B(0,0,2.1,span[1]-span[0],.04,.04,iron);
    // lanterns at the ends
    for(const u of [-L/2+.5,L/2-.5]) for(const s of [-1,1]) { B(u,s*(W/2-.1),.8,.08,.08,1.4,iron); B(u,s*(W/2-.1),2.2,.2,.2,.2,mat([240,226,160])); }
  }
  // Trogirski most: a short road bridge with kerbs, parapets and lamps.
  function roadBridge(K) {
    const {w,d}=K, long=d>=w, L=long?d:w, W=long?w:d;
    const B=(u,n,z,l,s,h,m)=>long?K.block(n,u,z,s,l,h,m):K.block(u,n,z,l,s,h,m);
    B(0,0,.12,L,W,.14,concrete);
    for(let i=0;i<4;i++) B(-L/2+1+i*(L-2)/3,0,-.4,1.2,W+.1,.6,stoneDark);
    for(const s of [-1,1]) {
      B(0,s*(W/2-.1),.26,L,.24,.5,stone); B(0,s*(W/2-.1),.76,L,.34,.07,kerb);
      for(let i=0;i<=Math.floor(L/3);i++) { const u=-L/2+.5+i*(L-1)/Math.floor(L/3); B(u,s*(W/2-.1),.83,.1,.1,2.0,iron); B(u,s*(W/2-.1),2.8,.22,.22,.2,mat([242,230,160])); }
    }
  }
  // Pješački most: a pedestrian bridge over the canal, a steel deck and thin rails.
  function footBridge(K) {
    const {w,d}=K, long=d>=w, L=long?d:w, W=long?w:d;
    const B=(u,n,z,l,s,h,m)=>long?K.block(n,u,z,s,l,h,m):K.block(u,n,z,l,s,h,m);
    B(0,0,.16,L,W,.1,mat([112,118,120]));
    B(0,0,.26,L-.1,W-.2,.04,mat([172,158,130],"pavers"));
    for(const s of [-1,1]) { B(0,s*(W/2-.05),.3,L,.06,.5,rail); B(0,s*(W/2-.05),.8,L,.08,.06,iron); for(let i=0;i<=Math.floor(L/1.5);i++) B(-L/2+i*L/Math.floor(L/1.5),s*(W/2-.05),.3,.06,.06,.6,iron); }
    for(const u of [-L/2+.4,L/2-.4]) B(u,0,-.4,.5,W+.2,.6,stoneDark);
  }
  // A wooden or concrete pier: planks, bollards, a lamp and a ladder.
  function pier(K) {
    const {w,d,v}=K, long=d>=w, L=long?d:w, W=long?w:d;
    const B=(u,n,z,l,s,h,m)=>long?K.block(n,u,z,s,l,h,m):K.block(u,n,z,l,s,h,m);
    const m=v%3===0?concrete:mat([156,120,84],"earth");
    B(0,0,.08,L,W,.1,m);
    for(let i=0;i*1.1<L;i++) B(-L/2+.55+i*1.1,0,.18,.04,W-.1,.01,woodDark);
    for(const s of [-1,1]) for(let i=0;i<=Math.floor(L/3);i++) { const u=-L/2+.5+i*(L-1)/Math.max(1,Math.floor(L/3)); B(u,s*(W/2-.12),.18,.14,.14,.22,iron); }
    for(let i=0;i<L;i+=2) for(const s of [-1,1]) B(-L/2+.5+i,s*(W/2-.02),-.45,.14,.14,.6,woodDark);
    if(L>5) { B(L/2-.8,W/2-.2,.18,.07,.07,1.5,iron); B(L/2-.8,W/2-.2,1.66,.2,.2,.2,mat([240,226,160])); }
  }
  // A harbour jetty light or a lighthouse beacon.
  function beacon(K) {
    const {v}=K;
    K.block(0,0,.08,.5,.5,.5,stone); K.oval(0,0,.58,[[0,.2],[1.3,.16]],v%2?red:mat([60,150,90]),8);
    K.oval(0,0,1.9,[[0,.26],[.1,.26]],iron,8); K.oval(0,0,2.0,[[0,.18],[.3,.18],[.4,.02]],mat([240,236,200]),8);
  }
  // Quay railings and bollards for the Riva edge.
  function quayLine(K) {
    const {w,d}=K, long=w>=d, L=long?w:d;
    for(let i=0;i<L;i+=3) { const u=-L/2+.5+i; if(long) K.block(u,0,.05,.18,.18,.28,iron); else K.block(0,u,.05,.18,.18,.28,iron); }
    for(let i=0;i<L;i+=9) { const u=-L/2+.5+i; if(long) K.oval(u,0,.05,[[0,.22],[.18,.2],[.2,.12],[.3,.08]],mat([62,70,74]),6); else K.oval(0,u,.05,[[0,.22],[.18,.2],[.2,.12],[.3,.08]],mat([62,70,74]),6); }
  }
  // A town wall with a wall walk and battlements: the remains along the north bank.
  function wall(K) {
    const {w,d,v}=K, long=w>=d, L=long?w:d, h=2.4;
    const B=(u,n,z,l,s,hh,m)=>long?K.block(u,n,z,l,s,hh,m):K.block(n,u,z,s,l,hh,m);
    const wd=Math.min(w,d)-.25;
    B(0,0,.05,L,wd,h,mat([200,190,168],"ashlar"));
    B(0,0,h+.05,L+.04,wd+.1,.12,stone);
    for(const s of [-1,1]) for(let i=0;i<Math.max(1,Math.round(L/.95));i++) { const u=-L/2+(i+.5)*L/Math.max(1,Math.round(L/.95)); B(u,s*(wd/2-.1),h+.17,Math.min(.5,L/Math.round(L/.95)*.55),.2,.36,stone); }
    for(let i=0;i<Math.floor(L/3);i++) B(-L/2+1.5+i*3,0,.7+(i%2)*.3,.12,wd+.02,.3,stoneDark);
  }


  // Most hrvatskih branitelja: the new road bridge between the mainland and Čiovo.
  // A long low deck on concrete piers, lamps down both sides and a steel arch over
  // the movable span in the middle, with a tricolour at each end.
  function newBridge(K) {
    const {w,d,v}=K, long=d>=w, L=long?d:w, W=long?w:d;
    const B=(u,n,z,l,s,h,m)=>long?K.block(n,u,z,s,l,h,m):K.block(u,n,z,l,s,h,m);
    const steel=mat([86,106,126]), steelLight=mat([172,184,194]), roadMat=mat([70,74,82],"earth"), paint=mat([238,238,228]);
    const mid=0, spanL=Math.min(14,L*.22);
    B(0,0,.14,L,W,.16,roadMat);
    for(const s of [-1,1]) { B(0,s*(W/2-.3),.3,L,.6,.1,kerb); B(0,s*(W/2-.04),.3,L,.1,.34,concrete); }
    for(let i=0;i<L;i+=2.4) B(-L/2+1+i,0,.31,1.0,.08,.012,paint);          // centre dashes
    for(let u=-L/2+3;u<L/2-2;u+=7) {                                          // piers
      const gap=Math.abs(u)<spanL/2+1;
      B(u,0,-.9,gap?1.0:.9,W-.5,1.0,concrete); B(u,0,.02,1.2,W+.1,.14,stoneDark);
    }
    for(const s of [-1,1]) {
      for(let u=-L/2+.5;u<L/2;u+=1.6) B(u,s*(W/2-.04),.64,.06,.06,.7,rail);
      B(0,s*(W/2-.04),1.3,L,.06,.06,rail); B(0,s*(W/2-.04),.95,L,.04,.04,rail);
      for(let u=-L/2+3;u<L/2-2;u+=7) { B(u,s*(W/2-.04),.64,.1,.1,2.3,iron); B(u,s*(W/2-.04)-s*.3,2.8,.08,.7,.08,iron); B(u,s*(W/2-.04)-s*.6,2.76,.4,.2,.1,mat([244,232,170])); }
    }
    // the movable span: a darker plate and a steel arch over it
    B(0,0,.3,spanL,W-1.0,.04,steel);
    for(const e of [-1,1]) for(const s of [-1,1]) { B(e*spanL/2,s*(W/2-.2),.3,.3,.3,3.5,steel); }
    for(const s of [-1,1]) { B(0,s*(W/2-.2),3.8,spanL+.4,.3,.3,steel); }
    for(const e of [-1,1]) B(e*spanL/2,0,3.8,.3,W-.1,.3,steel);
    for(const s of [-1,1]) for(const k of [-1,0,1]) {
      const a=K.at(long?s*(W/2-.2):k*spanL/3,long?k*spanL/3:s*(W/2-.2),.3), b=K.at(long?s*(W/2-.2):(k+1)*spanL/3,long?(k+1)*spanL/3:s*(W/2-.2),3.8);
      K.both([a,b,[b[0]+.06,b[1]+.06,b[2]],[a[0]+.06,a[1]+.06,a[2]]],steelLight);
    }
    for(const u of [-spanL/2,spanL/2]) B(u,0,.3,.3,W-.4,.03,iron);                // the gap line
    // flags at the ends
    for(const e of [-1,1]) for(const s of [-1,1]) {
      const u=e*(L/2-.8), n=s*(W/2+.05);
      B(u,n,.3,.08,.08,3.6,zinc);
      const base=K.at(long?n:u,long?u:n,3.2);
      for(const [k,m] of [[0,red],[1,white],[2,blue]]) {
        const z=3.4-k*.2, a=[base[0],base[1],z], b=long?[base[0]+.9,base[1],z]:[base[0],base[1]+.9,z];
        K.both([a,b,[b[0],b[1],z-.2],[a[0],a[1],z-.2]],m);
      }
    }
  }
  // The memorial to the defenders at the foot of the bridge: a stone wall with the
  // plaque and the coat of arms, an eternal flame, three flagpoles, a wreath.
  function memorial(K) {
    const {w,d,v}=K, S=d/2;
    K.block(0,0,.04,w-.1,d-.1,.12,mat([188,184,170],"pavers"));
    K.block(0,-S+.5,.16,w-.8,.6,1.4,mat([204,198,184],"ashlar"));
    K.block(0,-S+.5,1.56,w-.7,.7,.1,stone);
    K.block(0,-S+.82,.5,w*.55,.08,.7,mat([46,52,58]));                      // black plaque
    for(let i=0;i<5;i++) K.block(-w*.2+i*w*.1,-S+.87,.6+((i*7)%3)*.14,w*.07,.03,.04,white);
    K.block(0,-S+.82,1.25,.4,.07,.34,red); K.block(-.1,-S+.84,1.28,.1,.07,.12,white); K.block(.1,-S+.84,1.28,.1,.07,.12,white);
    K.oval(0,0,.16,[[0,.38],[.3,.34],[.42,.42],[.5,.4]],stoneDark,8);        // flame bowl
    K.oval(0,0,.66,[[0,.14],[.18,.2],[.38,.1],[.55,.02]],mat([244,150,40]),6);
    K.oval(0,0,.7,[[0,.08],[.14,.12],[.3,.04]],mat([250,220,100]),6);
    for(const [k,u] of [[0,-1.2],[1,0],[2,1.2]]) {
      K.block(u,-S+.2,.16,.07,.07,4.0,zinc);
      const base=K.at(u+.04,-S+.24,3.9), m=[red,white,blue];
      for(let i=0;i<3;i++) { const z=3.85-i*.18; K.both([[base[0],base[1],z],[base[0]+.8,base[1],z],[base[0]+.8,base[1],z-.18],[base[0],base[1],z-.18]],m[i]); }
    }
    K.oval(.8,.8,.16,[[0,.3],[.04,.3],[.08,.2],[.12,.05]],mat([60,110,56]),10);   // a wreath on the ground
    K.block(-1.0,.7,.16,.9,.3,.28,wood);
  }

  const types={ trogirNewBridge:newBridge, trogirMemorial:memorial, trogirGajeta:gajeta, trogirRunabout:runabout, trogirSloop:sloop, trogirRib:rib, trogirFisher:fisher, trogirGulet:gulet,
    trogirSuperyacht:superyacht, trogirTourBoat:tourBoat, trogirKayak:kayak, trogirLiftBridge:liftBridge, trogirRoadBridge:roadBridge,
    trogirFootBridge:footBridge, trogirPier:pier, trogirBeacon:beacon, trogirQuay:quayLine, trogirWall:wall };
  function draw(mesh,o) {
    const fn=types[o.type];
    if(!fn) return false;
    fn(kit(mesh,o));
    return true;
  }
  const kinds={
    sink:"trogirGajeta trogirRunabout trogirSloop trogirRib trogirFisher trogirGulet trogirSuperyacht trogirTourBoat trogirKayak",
    landmark:"trogirLiftBridge trogirRoadBridge trogirFootBridge trogirNewBridge",
    sectional:"trogirMemorial trogirWall",
    prop:"trogirBeacon trogirPier",
    none:"trogirQuay",
  };
  const hulls="trogirGajeta trogirRunabout trogirSloop trogirRib trogirFisher trogirGulet trogirSuperyacht trogirTourBoat trogirKayak".split(" ");
  return {draw,types:Object.keys(types),kinds,hullPaints,hulls};
})();
