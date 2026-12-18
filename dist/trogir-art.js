"use strict";

// Trogir and Čiovo: the houses, shops, villas and small buildings. Every type is
// drawn from its footprint (x,y,w,d) and a `variant` number, so no two houses are
// alike. Doors, windows and balconies face south and east, the two walls the
// camera sees. The landmarks live in `trogir-sights.js` and the boats, piers and
// bridges in `trogir-sea.js`; both borrow the kit made here.
const TrogirArt=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  // Trogir's own limestone from Brač is nearly white; the plasters are chalky.
  const stone=mat([226,217,194],"ashlar"), stoneDark=mat([178,166,142],"ashlar"), stoneWarm=mat([208,190,158],"ashlar");
  const white=mat([240,237,226]), voidInk=mat([44,54,56]), glassBlue=mat([88,138,152]);
  const wood=mat([122,88,58]), woodDark=mat([84,60,42]), iron=mat([58,66,68]), zinc=mat([150,160,162]);
  const plaster=[mat([238,226,196],"stucco"),mat([230,198,148],"stucco"),mat([224,176,146],"stucco"),
    mat([236,232,220],"stucco"),mat([216,204,172],"stucco"),mat([232,190,118],"stucco"),
    mat([204,170,128],"stucco"),mat([214,206,188],"stucco"),mat([226,160,128],"stucco"),mat([196,198,172],"stucco")];
  const roofs=[mat([196,104,70],"pantile"),mat([184,100,76],"pantile"),mat([208,124,82],"pantile"),
    mat([170,90,64],"pantile"),mat([200,116,86],"pantile"),mat([158,86,62],"pantile")];
  const shutters=[mat([74,114,90]),mat([80,118,126]),mat([112,136,98]),mat([120,82,56]),mat([62,90,126]),mat([150,150,140]),mat([98,128,86])];
  const cloth=[mat([240,240,236]),mat([214,70,60]),mat([70,110,190]),mat([236,200,70]),mat([90,160,110]),mat([230,130,170]),mat([250,250,250])];
  const pots=[mat([196,96,62]),mat([84,138,84]),mat([200,70,96]),mat([232,200,70])];
  const awnings=[mat([196,60,52]),mat([46,96,150]),mat([226,186,64]),mat([70,130,90]),mat([236,236,228]),mat([222,120,52])];
  const concrete=mat([190,188,180],"stucco"), asphalt=mat([84,88,94],"earth");
  const water=mat([62,150,170],"adriatic");
  const red=mat([200,44,50]), blue=mat([44,70,150]), gold=mat([232,184,72]);
  const solar=mat([36,58,92]), tank=mat([226,226,222]);
  const lawn=[mat([90,134,80],"grass"),mat([72,118,70],"grass"),mat([104,142,84],"grass")];
  const pick=(list,v,k)=>list[Math.floor(noise(v,k,5)*list.length)%list.length];
  const chance=(v,k,p)=>noise(v,k,6)<p;

  // ---- the kit: everything is placed relative to the middle of the footprint ----------
  function kit(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2;
    const K={mesh,x,y,w,d,v,cx,cy,o,
      block:(u,n,z,l,s,h,m,rot=0)=>box(mesh,cx+u,cy+n,z,l,s,h,m,1,rot),
      oval:(u,n,z,rings,m,sides=12,stretch=1)=>lathe(mesh,cx+u,cy+n,z,rings,sides,m,0,stretch),
      at:(u,n,z)=>[cx+u,cy+n,z],
      both:(pts,m)=>{ surface(mesh,pts,m); surface(mesh,[...pts].reverse(),m); }
    };
    // A gable roof with its ridge along x (or along y with `turn`), plain gable ends.
    K.gable=(u,n,z,l,s,h,m,turn=false,end=stone)=>{
      const a=K.at(u-l/2,n-s/2,z),b=K.at(u+l/2,n-s/2,z),c=K.at(u+l/2,n+s/2,z),e=K.at(u-l/2,n+s/2,z);
      if(!turn) {
        const L=K.at(u-l/2,n,z+h),R=K.at(u+l/2,n,z+h);
        surface(mesh,[a,b,R,L],m); surface(mesh,[c,e,L,R],m);
        K.both([a,e,L,L],end); K.both([b,c,R,R],end);
      } else {
        const N=K.at(u,n-s/2,z+h),Sx=K.at(u,n+s/2,z+h);
        surface(mesh,[b,c,Sx,N],m); surface(mesh,[e,a,N,Sx],m);
        K.both([a,b,N,N],end); K.both([c,e,Sx,Sx],end);
      }
    };
    K.hip=(u,n,z,l,s,h,m)=>{
      const a=K.at(u-l/2,n-s/2,z),b=K.at(u+l/2,n-s/2,z),c=K.at(u+l/2,n+s/2,z),e=K.at(u-l/2,n+s/2,z), t=K.at(u,n,z+h);
      surface(mesh,[a,b,t,t],m); surface(mesh,[b,c,t,t],m); surface(mesh,[c,e,t,t],m); surface(mesh,[e,a,t,t],m);
    };
    // Roof with a lower ridge: two slopes meeting at a ridge `h` high, a short ridge
    // line of capping tiles along the top so it reads as a roof at a distance.
    K.ridged=(u,n,z,l,s,h,m,turn,end,cap=true)=>{
      K.gable(u,n,z,l,s,h,m,turn,end);
      if(cap) { if(turn) K.block(u,n,z+h-.02,.1,s+.02,.07,m); else K.block(u,n,z+h-.02,l+.02,.1,.07,m); }
    };
    // Windows. `kind` 0 plain with shutters, 1 stone framed with an arch, 2 a double
    // Gothic light (bifora) with a colonnette, 3 a tall shop window.
    K.winS=(u,z,hgt=.7,wd=.46,sh=shutters[0],kind=0,wall=d/2)=>{
      const f=wall+.02;
      if(kind===0) {
        K.block(u,f,z,wd,.07,hgt,voidInk);
        K.block(u,f+.03,z-.06,wd+.2,.12,.07,stone);
        if(sh) { K.block(u-wd/2-.1,f+.03,z,.17,.06,hgt,sh); K.block(u+wd/2+.1,f+.03,z,.17,.06,hgt,sh); }
      } else if(kind===1) {
        K.block(u,f,z,wd,.07,hgt-.1,voidInk);
        K.block(u,f,z+hgt-.1,wd*.74,.07,.07,voidInk); K.block(u,f,z+hgt-.04,wd*.4,.07,.05,voidInk);
        K.block(u-wd/2-.05,f+.02,z-.04,.1,.09,hgt+.06,stone); K.block(u+wd/2+.05,f+.02,z-.04,.1,.09,hgt+.06,stone);
        K.block(u,f+.02,z+hgt+.03,wd+.2,.09,.08,stone); K.block(u,f+.04,z-.07,wd+.22,.13,.08,stone);
      } else if(kind===2) {
        const half=wd*.5;
        for(const s of [-1,1]) { K.block(u+s*half*.56,f,z,half*.62,.07,hgt-.08,voidInk); K.block(u+s*half*.56,f,z+hgt-.08,half*.4,.07,.08,voidInk); }
        K.block(u,f+.03,z,.07,.08,hgt,stone); K.block(u,f+.02,z+hgt+.02,wd+.24,.09,.09,stone); K.block(u,f+.04,z-.07,wd+.26,.14,.08,stone);
        K.block(u-wd/2-.06,f+.02,z-.04,.1,.09,hgt+.06,stone); K.block(u+wd/2+.06,f+.02,z-.04,.1,.09,hgt+.06,stone);
      } else {
        K.block(u,f,z,wd,.07,hgt,glassBlue); K.block(u,f+.02,z,.05,.05,hgt,iron); K.block(u-wd/2-.04,f+.02,z,.08,.08,hgt,stone); K.block(u+wd/2+.04,f+.02,z,.08,.08,hgt,stone);
      }
    };
    K.winE=(n,z,hgt=.7,wd=.46,sh=shutters[0],kind=0,wall=w/2)=>{
      const f=wall+.02;
      if(kind===0) {
        K.block(f,n,z,.07,wd,hgt,voidInk);
        K.block(f+.03,n,z-.06,.12,wd+.2,.07,stone);
        if(sh) { K.block(f+.03,n-wd/2-.1,z,.06,.17,hgt,sh); K.block(f+.03,n+wd/2+.1,z,.06,.17,hgt,sh); }
      } else if(kind===1) {
        K.block(f,n,z,.07,wd,hgt-.1,voidInk);
        K.block(f,n,z+hgt-.1,.07,wd*.74,.07,voidInk); K.block(f,n,z+hgt-.04,.07,wd*.4,.05,voidInk);
        K.block(f+.02,n-wd/2-.05,z-.04,.09,.1,hgt+.06,stone); K.block(f+.02,n+wd/2+.05,z-.04,.09,.1,hgt+.06,stone);
        K.block(f+.02,n,z+hgt+.03,.09,wd+.2,.08,stone); K.block(f+.04,n,z-.07,.13,wd+.22,.08,stone);
      } else if(kind===2) {
        const half=wd*.5;
        for(const s of [-1,1]) { K.block(f,n+s*half*.56,z,.07,half*.62,hgt-.08,voidInk); K.block(f,n+s*half*.56,z+hgt-.08,.07,half*.4,.08,voidInk); }
        K.block(f+.03,n,z,.08,.07,hgt,stone); K.block(f+.02,n,z+hgt+.02,.09,wd+.24,.09,stone); K.block(f+.04,n,z-.07,.14,wd+.26,.08,stone);
        K.block(f+.02,n-wd/2-.06,z-.04,.09,.1,hgt+.06,stone); K.block(f+.02,n+wd/2+.06,z-.04,.09,.1,hgt+.06,stone);
      } else {
        K.block(f,n,z,.07,wd,hgt,glassBlue); K.block(f+.02,n,z,.05,.05,hgt,iron);
      }
    };
    // A round-headed door in a stone frame.
    K.doorS=(u,z=.05,wd=.58,hgt=1.0,m=wood,wall=d/2)=>{
      const f=wall+.02;
      K.block(u,f,z,wd,.08,hgt-.12,m);
      K.block(u,f,z+hgt-.12,wd*.76,.08,.06,m); K.block(u,f,z+hgt-.06,wd*.42,.08,.06,m);
      K.block(u-wd/2-.07,f+.02,z,.12,.1,hgt+.04,stone); K.block(u+wd/2+.07,f+.02,z,.12,.1,hgt+.04,stone);
      K.block(u,f+.02,z+hgt+.03,wd+.3,.1,.1,stone);
      K.block(u,f+.2,z-.03,wd+.2,.4,.06,stoneDark);
    };
    K.doorE=(n,z=.05,wd=.58,hgt=1.0,m=wood,wall=w/2)=>{
      const f=wall+.02;
      K.block(f,n,z,.08,wd,hgt-.12,m);
      K.block(f,n,z+hgt-.12,.08,wd*.76,.06,m); K.block(f,n,z+hgt-.06,.08,wd*.42,.06,m);
      K.block(f+.02,n-wd/2-.07,z,.1,.12,hgt+.04,stone); K.block(f+.02,n+wd/2+.07,z,.1,.12,hgt+.04,stone);
      K.block(f+.02,n,z+hgt+.03,.1,wd+.3,.1,stone);
      K.block(f+.2,n,z-.03,.4,wd+.2,.06,stoneDark);
    };
    // A small wrought iron balcony on a stone slab.
    K.balconyS=(u,z,wd=1.0,deep=.38,m=iron)=>{
      const f=d/2;
      K.block(u,f+deep/2,z,wd,deep,.07,stone);
      for(let i=0;i<=4;i++) K.block(u-wd/2+.04+i*(wd-.08)/4,f+deep-.02,z+.07,.03,.03,.36,m);
      K.block(u,f+deep-.02,z+.43,wd,.04,.04,m); K.block(u-wd/2+.02,f+deep/2,z+.43,.04,deep,.04,m); K.block(u+wd/2-.02,f+deep/2,z+.43,.04,deep,.04,m);
    };
    K.balconyE=(n,z,wd=1.0,deep=.38,m=iron)=>{
      const f=w/2;
      K.block(f+deep/2,n,z,deep,wd,.07,stone);
      for(let i=0;i<=4;i++) K.block(f+deep-.02,n-wd/2+.04+i*(wd-.08)/4,z+.07,.03,.03,.36,m);
      K.block(f+deep-.02,n,z+.43,.04,wd,.04,m); K.block(f+deep/2,n-wd/2+.02,z+.43,deep,.04,.04,m); K.block(f+deep/2,n+wd/2-.02,z+.43,deep,.04,.04,m);
    };
    K.awningS=(u,z,wd,m,deep=.52)=>{
      const f=d/2, a=K.at(u-wd/2,f+.02,z+.34), b=K.at(u+wd/2,f+.02,z+.34), c=K.at(u+wd/2,f+deep,z), e=K.at(u-wd/2,f+deep,z);
      surface(mesh,[a,b,c,e],m); surface(mesh,[e,c,b,a],m);
      K.block(u,f+deep,z-.01,wd,.03,.1,m);
    };
    K.awningE=(n,z,wd,m,deep=.52)=>{
      const f=w/2, a=K.at(f+.02,n-wd/2,z+.34), b=K.at(f+.02,n+wd/2,z+.34), c=K.at(f+deep,n+wd/2,z), e=K.at(f+deep,n-wd/2,z);
      surface(mesh,[a,b,c,e],m); surface(mesh,[e,c,b,a],m);
      K.block(f+deep,n,z-.01,.03,wd,.1,m);
    };
    K.chimney=(u,n,z,h=.7)=>{
      K.block(u,n,z,.3,.3,h,stoneWarm); K.block(u,n,z+h,.4,.4,.08,stone); K.block(u,n,z+h+.08,.18,.18,.14,iron);
    };
    K.pot=(u,n,z,m=pick(pots,v,Math.floor(u*17+n*9))) => { K.block(u,n,z,.16,.16,.12,m); K.block(u,n,z+.12,.2,.2,.14,lawn[0]); };
    K.ac=(u,n,z,south=true)=>{ if(south) K.block(u,d/2+.1,z,.4,.2,.26,white); else K.block(w/2+.1,n,z,.2,.4,.26,white); };
    K.dish=(u,n,z)=>{ K.block(u,n,z,.04,.04,.3,iron); K.oval(u,n,z+.28,[[0,.02],[.05,.17],[.1,.2],[.12,.17]],white,7); };
    // The merlons of a battlement on a roof, tower or wall top.
    K.merlons=(u,n,z,length,m,turn=false,h=.38)=>{
      const count=Math.max(1,Math.round(length/.9)), step=length/count, width=Math.min(.5,step*.55), depth=.3;
      for(let i=0;i<count;i++) {
        const off=(i+.5)*step-length/2;
        if(turn) K.block(u,n+off,z,depth,width,h,m); else K.block(u+off,n,z,width,depth,h,m);
      }
    };
    return K;
  }

  // The front of a plain house: a ground floor door and windows, upper windows in
  // rows, shutters in a few colours. Returns the floor height used.
  function facade(K,{floors,fh,sh,style,doorAt}) {
    const {w,d,v}=K, r=k=>noise(v,k,41);
    const slotsS=Math.max(1,Math.round(w/1.2)), slotsE=Math.max(1,Math.round(d/1.2));
    const ww=Math.min(.5,(w/slotsS)*.5);
    for(let f=0;f<floors;f++) {
      const z=.1+f*fh, kind=f===0?0:style;
      for(let i=0;i<slotsS;i++) {
        const u=w*((i+.5)/slotsS-.5);
        if(f===0 && i===doorAt) { K.doorS(u,.05,.56,.98,r(70)>.5?wood:woodDark); continue; }
        if(f===0 && chance(v,80+i,.35)) continue;
        const kk=kind===3?(f===floors-1?0:kind):kind;
        K.winS(u,z+.3,f===0?.58:.7,ww,sh,kk===3?0:kk);
      }
      for(let i=0;i<slotsE;i++) {
        const n=d*((i+.5)/slotsE-.5);
        if(f===0 && !K._eastDoor && i===slotsE-1 && chance(v,90,.4)) { K.doorE(n,.05,.54,.95); K._eastDoor=true; continue; }
        if(f===0 && chance(v,100+i,.4)) continue;
        K.winE(n,z+.3,f===0?.58:.7,Math.min(.5,(d/slotsE)*.5),sh,kind===3?0:kind);
      }
    }
  }

  // ---- the old town house: every one a little different -------------------------------
  function house(K) {
    const {w,d,v}=K, r=k=>noise(v,k,31);
    const wall=pick(plaster,v,1), roof=pick(roofs,v,2), sh=pick(shutters,v,3);
    const floors=Math.min(4,2+(r(4)>.42?1:0)+(r(5)>.86?1:0)+(w*d>=16 && r(6)>.5?1:0))-(w*d<=4 && r(7)>.4?1:0);
    const fh=1.2, h=floors*fh+.25;
    const exposed=r(8)>.8;                                  // bare stone front
    const front=exposed?stoneWarm:wall;
    K.block(0,0,.04,w-.06,d-.06,h,front);
    K.block(0,0,.04,w-.02,d-.02,.22,stoneDark);             // plinth
    K.block(0,0,h-.02,w+.1,d+.1,.1,stone);                  // cornice
    if(!exposed) {
      // fresh and faded render
      if(chance(v,9,.55)) K.block(w/2+.012,(r(10)-.5)*d*.4,.3+r(11)*h*.4,.02,d*(.3+.3*r(12)),.5+r(13)*.8,pick(plaster,v,14));
      if(chance(v,15,.5)) K.block((r(16)-.5)*w*.4,d/2+.012,.3+r(17)*h*.4,w*(.3+.3*r(18)),.02,.5+r(19)*.8,pick(plaster,v,20));
    }
    // quoins
    if(chance(v,21,.55)) for(const su of [-1,1]) for(let z=.3;z<h-.3;z+=.5) K.block(su*(w/2-.03),d/2-.02,z,.14,.06,.24,stone);
    const style=chance(v,22,.3)?1:chance(v,23,.12)?2:0;
    facade(K,{floors,fh,sh,style,doorAt:Math.floor(r(24)*Math.max(1,Math.round(w/1.2)))});
    // a balcony or two, geraniums, laundry
    if(floors>=2 && w>=2.4 && chance(v,25,.4)) K.balconyS((r(26)-.5)*w*.4,.1+fh+.05,Math.min(1.1,w*.45),.4);
    if(floors>=2 && d>=2.4 && chance(v,27,.25)) K.balconyE((r(28)-.5)*d*.4,.1+fh+.05,Math.min(1.1,d*.45),.4);
    if(chance(v,29,.45)) for(let i=0;i<2;i++) K.pot(-w*.25+i*w*.5,d/2+.12,.1+fh+.12,pick(pots,v,30+i));
    if(floors>=2 && chance(v,32,.4)) {
      const z=.1+(floors-1)*fh+.9, a=K.at(-w*.32,d/2+.16,z), b=K.at(w*.32,d/2+.16,z);
      K.block(0,d/2+.16,z+.02,w*.64,.02,.02,iron);
      for(let i=0;i<4;i++) K.block(-w*.28+i*w*.19,d/2+.17,z-.28,.2,.025,.3,pick(cloth,v,33+i));
    }
    if(chance(v,40,.3)) K.ac(w*(r(41)-.5)*.5,0,.1+fh+.3);
    // the roof
    const turn=w<d, pitch=.5+.09*Math.min(w,d), over=.18;
    if(Math.abs(w-d)<.5 && w*d>=6) K.hip(0,0,h+.07,w+.34,d+.34,pitch*.8,roof);
    else K.ridged(0,0,h+.07,w+over*2,d+over*2,pitch,roof,turn,front);
    if(chance(v,42,.6)) K.chimney(w*(r(43)-.5)*.5,turn?d*(r(44)-.5)*.3:-d*.12,h+.1+pitch*.3,.55+.4*r(45));
    if(chance(v,46,.14)) { K.block(w*.2,-d*.15,h+pitch*.55,.9,.7,.5,solar); }
    if(chance(v,47,.2)) K.dish(-w*.25,-d*.1,h+pitch*.65);
    if(chance(v,48,.12) && w>=3) K.block(w*.24,d*.1,h+pitch*.4,.5,.5,.55,tank);
  }

  // A tall palazzo: Venetian Gothic double windows on the piano nobile, a rusticated
  // portal, a balcony and a deep cornice. For the grander streets.
  function palazzo(K) {
    const {w,d,v}=K, r=k=>noise(v,k,51);
    const wall=pick([plaster[0],plaster[3],plaster[7],stoneWarm],v,1), roof=pick(roofs,v,2), sh=pick(shutters,v,3);
    const floors=3+(r(4)>.6?1:0), fh=1.32, h=floors*fh+.3;
    K.block(0,0,.04,w-.04,d-.04,h,wall);
    K.block(0,0,.04,w,d,.34,stoneDark);
    for(let z=1.1;z<h;z+=fh) K.block(0,0,z+.18,w+.04,d+.04,.07,stone);     // string courses
    K.block(0,0,h-.04,w+.2,d+.2,.14,stone);
    const slotsS=Math.max(2,Math.round(w/1.3)), slotsE=Math.max(2,Math.round(d/1.4));
    for(let f=0;f<floors;f++) {
      const z=.12+f*fh;
      for(let i=0;i<slotsS;i++) {
        const u=w*((i+.5)/slotsS-.5);
        if(f===0) { if(i===Math.floor(slotsS/2)) K.doorS(u,.05,.8,1.2,woodDark); else K.winS(u,z+.5,.55,.42,null,1); }
        else K.winS(u,z+.34,f===1?.92:.74,.5,f===1?null:sh,f===1?2:(chance(v,60+f,.5)?1:0));
      }
      for(let i=0;i<slotsE;i++) {
        const n=d*((i+.5)/slotsE-.5);
        if(f===0) K.winE(n,z+.5,.55,.42,null,1);
        else K.winE(n,z+.34,f===1?.92:.74,.5,f===1?null:sh,f===1?2:0);
      }
    }
    K.balconyS(0,.12+fh+.02,Math.min(2.2,w*.6),.5);
    K.block(0,d/2+.01,.12+fh*3-.1,.3,.05,.45,stone);                        // a coat of arms
    K.block(0,d/2+.03,.12+fh*3+.02,.18,.04,.2,mat([196,60,52]));
    if(chance(v,61,.7)) for(const u of [-w*.28,w*.28]) K.chimney(u,-d*.1,h+.3,.7);
    const turn=w<d;
    K.ridged(0,0,h+.14,w+.5,d+.5,.7+.07*Math.min(w,d),roof,turn,wall);
  }

  // Ground-floor café or shop below two floors of rooms: the Riva front.
  function shop(K) {
    const {w,d,v}=K, r=k=>noise(v,k,61);
    const wall=pick(plaster,v,1), roof=pick(roofs,v,2), sh=pick(shutters,v,3);
    const floors=2+(r(4)>.5?1:0), fh=1.2, h=floors*fh+.4;
    K.block(0,0,.04,w-.06,d-.06,h,wall);
    K.block(0,0,h-.02,w+.1,d+.1,.1,stone);
    const slotsS=Math.max(1,Math.round(w/1.3));
    for(let i=0;i<slotsS;i++) {
      const u=w*((i+.5)/slotsS-.5), aw=Math.min(w/slotsS-.1,1.4);
      K.winS(u,.2,.95,Math.min(.9,aw*.6),null,3);
      K.awningS(u,1.2,aw,pick(awnings,v,10+i));
      for(let f=1;f<floors;f++) K.winS(u,.1+f*fh+.3,.7,.46,sh,chance(v,20+f,.3)?1:0);
    }
    for(let i=0;i<Math.max(1,Math.round(d/1.4));i++) {
      const n=d*((i+.5)/Math.max(1,Math.round(d/1.4))-.5);
      for(let f=1;f<floors;f++) K.winE(n,.1+f*fh+.3,.7,.46,sh,0);
      if(i===0) K.winE(n,.3,.9,.5,null,3);
    }
    // sign board above the awnings
    K.block(0,d/2+.03,1.62,w*.75,.04,.22,pick([red,blue,gold,mat([40,40,44])],v,30));
    // terrace tables on the quay
    for(let i=0;i<Math.min(3,Math.round(w/1.2));i++) {
      const u=-w/2+.6+i*1.15;
      K.block(u,d/2+.95,.05,.4,.4,.38,wood); K.oval(u,d/2+.95,.43,[[0,.34],[.04,.34],[.06,.1]],pick(awnings,v,40+i),7);
      K.block(u,d/2+.95,.05,.05,.05,.52,iron);
    }
    K.ridged(0,0,h+.07,w+.3,d+.3,.6+.08*Math.min(w,d),roof,w<d,wall);
    if(chance(v,5,.5)) K.chimney(w*.2,0,h+.15,.6);
  }

  // Čiovo's modern villas: flat roofs, glass balustrades, a pool behind.
  function villa(K) {
    const {w,d,v}=K, r=k=>noise(v,k,71);
    const wall=pick([plaster[3],plaster[0],plaster[7],mat([232,232,226],"stucco")],v,1), accent=pick([stoneWarm,mat([120,100,82]),mat([84,96,100])],v,2);
    const floors=2+(r(3)>.6?1:0), fh=1.12, h=floors*fh+.15;
    const lot=w-.9;
    K.block(-.2,-.1,.04,lot,d-1.0,h,wall);
    K.block(-.2,-.1,h,lot+.2,d-.8,.12,white);                              // slab
    K.block(-.2,-.1,h+.12,lot+.2,.08,.28,white);
    // loggia on the first floor with glass rail and wide glazing
    for(let f=0;f<floors;f++) {
      const z=.1+f*fh;
      K.block(-.2,d/2-.6,z+.28,lot*.8,.06,.72,glassBlue);
      K.block(-.2,d/2-.5,z+.28,lot*.8,.04,.04,iron);
      if(f>0) { K.block(-.2,d/2-.35,z-.02,lot*.9,.7,.07,white); K.block(-.2,d/2+.0,z+.05,lot*.9,.03,.4,mat([170,210,214])); }
      K.block(lot/2-.2,-.1,z+.3,.06,d*.3,.6,glassBlue);
    }
    K.block(-.2+lot*.3,d/2-.6,.1,.7,.06,.95,accent);                       // door panel
    // accent wall and pergola
    K.block(-.2-lot*.38,-.1,.1,.5,d-1.0,h-.2,accent);
    if(chance(v,4,.6)) { for(const u of [-.2-lot*.1,-.2+lot*.42]) K.block(u,d/2-.1,.1,.08,.08,1.4,wood); K.block(-.2+lot*.16,d/2-.1,1.5,lot*.6,.9,.07,wood); }
    // roof terrace: solar heater, tank, parasol
    K.block(.5,-d*.15,h+.12,.9,.55,.12,solar); K.block(1.1,-d*.15,h+.12,.5,.5,.4,tank);
    if(chance(v,6,.5)) { K.block(-.6,0,h+.12,.04,.04,.9,iron); K.oval(-.6,0,h+.9,[[0,.05],[.12,.42],[.22,.3]],pick(awnings,v,7),8); }
    // the pool behind and a palm
    if(w>=6 && d>=5) { K.block(w/2-1.2,-d/2+1.2,.03,1.8,1.4,.05,stone); K.block(w/2-1.2,-d/2+1.2,.08,1.5,1.1,.03,water); }
    K.oval(-w/2+.45,d/2-.4,.05,[[0,.05],[1.1,.06],[1.6,.05]],mat([120,92,62]),5);
    for(let i=0;i<5;i++) { const a=i*1.26; K.block(-w/2+.45+Math.cos(a)*.4,d/2-.4+Math.sin(a)*.4,1.6,.7,.12,.06,lawn[1],a); }
    // low boundary wall
    K.block(0,d/2-.12,.04,w-.1,.16,.5,stone);
  }

  // A small modern block of flats: three or four floors of balconies and awnings.
  function flats(K) {
    const {w,d,v}=K, r=k=>noise(v,k,81);
    const wall=pick([plaster[3],plaster[0],plaster[4],plaster[9],plaster[7]],v,1), trim=pick([mat([200,94,64]),mat([70,110,130]),mat([220,186,90]),mat([96,120,98])],v,2);
    const floors=3+(r(3)>.5?1:0), fh=1.0, h=floors*fh+.3;
    K.block(0,0,.04,w-.5,d-.5,h,wall);
    K.block(0,0,.04,w-.4,d-.4,.2,stoneDark);
    const slots=Math.max(2,Math.round((w-.5)/1.3));
    for(let f=0;f<floors;f++) {
      const z=.28+f*fh;
      for(let i=0;i<slots;i++) {
        const u=(w-.5)*((i+.5)/slots-.5);
        if(f===0) { if(i===Math.floor(slots/2)) K.doorS(u,.05,.7,1.0,mat([70,84,92]),d/2-.25); else K.winS(u,z+.2,.6,.5,null,0,d/2-.25); }
        else {
          K.winS(u,z+.12,.65,.55,null,0,d/2-.25);
          K.block(u,d/2-.25+.3,z,(w-.5)/slots-.18,.55,.06,white);                     // balcony slab
          K.block(u,d/2-.25+.56,z+.06,(w-.5)/slots-.18,.03,.38,i%2?trim:glassBlue);    // rail
          if(chance(v,10+f*5+i,.3)) K.awningS(u,z+.6,(w-.5)/slots-.2,pick(awnings,v,11+f+i),.5);
        }
      }
      for(let i=0;i<Math.max(1,Math.round((d-.5)/1.4));i++) K.winE((d-.5)*((i+.5)/Math.max(1,Math.round((d-.5)/1.4))-.5),z+.14,.65,.5,null,0,w/2-.25);
    }
    K.block(0,0,h,w-.3,d-.3,.14,white);
    K.block(0,d/2-.35,h+.14,w-.3,.06,.26,white);
    K.block(-w*.25,-d*.1,h+.14,.9,.55,.1,solar); K.block(w*.2,-d*.1,h+.14,.6,.6,.5,tank);
    if(chance(v,5,.5)) K.dish(w*.3,d*.15,h+.14);
    K.block(0,0,h+.14,.8,.8,.5,stone);                      // stair head
    for(let i=0;i<2;i++) K.pot(-w/2+.4+i*(w-.8),d/2-.05,.05);
  }

  // A hotel by the water: five floors, a ground-floor terrace and a flag.
  function hotel(K) {
    const {w,d,v}=K;
    const wall=pick([plaster[0],plaster[3],plaster[1]],v,1), trim=pick([mat([196,76,62]),mat([46,96,150]),mat([60,120,90])],v,2);
    const floors=4+(noise(v,3,9)>.5?1:0), fh=1.02, h=floors*fh+.3;
    K.block(0,0,.04,w-.4,d-.4,h,wall);
    K.block(0,0,.04,w-.3,d-.3,.3,stoneDark);
    const slots=Math.max(3,Math.round((w-.4)/1.2));
    for(let f=0;f<floors;f++) {
      const z=.4+f*fh;
      for(let i=0;i<slots;i++) {
        const u=(w-.4)*((i+.5)/slots-.5);
        if(f===0) { K.winS(u,.4,.8,.6,null,3,d/2-.2); continue; }
        K.winS(u,z+.1,.7,.5,null,0,d/2-.2);
        K.block(u,d/2-.2+.28,z-.02,(w-.4)/slots-.2,.5,.06,white);
        K.block(u,d/2-.2+.52,z+.04,(w-.4)/slots-.2,.03,.36,iron);
        if(f%2===1) K.awningS(u,z+.56,(w-.4)/slots-.22,i%2?trim:white,.46);
      }
      for(let i=0;i<Math.max(2,Math.round((d-.4)/1.3));i++) K.winE((d-.4)*((i+.5)/Math.max(2,Math.round((d-.4)/1.3))-.5),z+.1,.7,.5,null,0,w/2-.2);
    }
    K.doorS(-w*.18,.05,1.0,1.1,mat([70,100,120]),d/2-.2);
    K.block(w*.1,d/2+.5,.05,w*.55,.9,.06,stone);                      // terrace
    for(let i=0;i<3;i++) { K.block(w*.02+i*1.0,d/2+.5,1.2,.04,.04,.9,iron); K.oval(w*.02+i*1.0,d/2+.5,2.0,[[0,.04],[.1,.55],[.25,.4]],pick(awnings,v,20+i),8); }
    K.block(0,0,h,w-.3,d-.3,.14,white);
    K.block(0,0,h+.14,w*.3,d*.35,.7,wall);
    K.block(-w*.4,d*.38,h+.14,.07,.07,2.4,iron); K.block(-w*.4+.45,d*.38,h+2.0,.9,.03,.5,red); K.block(-w*.4+.45,d*.38,h+1.8,.9,.03,.22,white);
    K.block(w*.38,-d*.2,h+.14,.9,.9,.5,tank);
  }

  // A shed with a pitched roof and a big door: boat shed, warehouse, workshop.
  function shed(K) {
    const {w,d,v}=K, wall=pick([mat([206,198,176],"stucco"),mat([180,186,182],"stucco"),mat([190,150,120],"stucco")],v,1);
    const h=2.3+noise(v,2,9)*.7;
    K.block(0,0,.04,w-.2,d-.2,h,wall);
    K.block(0,0,.04,w-.1,d-.1,.25,stoneDark);
    const roof=pick([mat([152,160,164]),mat([176,176,170]),roofs[0]],v,3);
    K.ridged(0,0,h+.04,w+.3,d+.3,.55+.05*Math.min(w,d),roof,w<d,wall);
    const doors=Math.max(1,Math.round(w/3));
    for(let i=0;i<doors;i++) {
      const u=w*((i+.5)/doors-.5);
      K.block(u,d/2-.07,.05,Math.min(2.2,w/doors-.4),.08,Math.min(2.0,h-.4),pick([mat([84,110,130]),mat([120,126,126]),mat([150,64,52])],v,10+i));
      K.block(u,d/2-.04,.05,.05,.05,Math.min(2.0,h-.4),iron);
    }
    for(let i=0;i<Math.max(1,Math.round(d/2));i++) K.block(w/2-.06,d*((i+.5)/Math.max(1,Math.round(d/2))-.5),1.3,.06,.5,.4,voidInk);
    K.block(w*.3,d/2+.1,.05,.5,.5,.5,mat([200,90,50]));            // barrels
    K.block(-w*.3,d/2+.2,.05,.8,.4,.2,woodDark);
  }

  // A small chapel with a bell gable, or a village church with a square tower.
  function chapel(K) {
    const {w,d,v}=K, wall=pick([plaster[3],plaster[0],stone],v,1), roof=pick(roofs,v,2);
    const h=2.0, big=w*d>=20;
    K.block(0,0,.04,w-.2,d-.2,h,wall);
    K.block(0,0,.04,w-.1,d-.1,.26,stoneDark);
    K.ridged(0,0,h+.04,w+.3,d+.3,.7+.07*Math.min(w,d),roof,w<d,wall);
    const door=w<d?"S":"S";
    K.doorS(0,.05,.7,1.1,woodDark);
    K.winS(-w*.28,.7,.7,.3,null,1); K.winS(w*.28,.7,.7,.3,null,1);
    K.block(0,d/2-.02,h-.45,.44,.05,.44,stoneDark);                                          // rose window
    // bell gable: a stone screen above the front with two bells, or a belfry
    if(!big) {
      K.block(0,d/2-.12,h+.2,.9,.26,1.3,wall); K.block(0,d/2-.12,h+1.5,.95,.3,.12,stone);
      K.block(-.18,d/2-.1,h+.8,.24,.28,.4,voidInk); K.block(.18,d/2-.1,h+.8,.24,.28,.4,voidInk);
      K.block(0,d/2-.12,h+1.62,.1,.1,.4,stone); K.block(0,d/2-.12,h+2.0,.3,.06,.06,stone); K.block(0,d/2-.12,h+1.82,.06,.06,.3,stone);
    } else {
      const tu=-w/2+.9, tn=d/2-.9;
      K.block(tu,tn,.04,1.5,1.5,h+2.4,wall);
      K.block(tu,tn,h+1.0,1.0,.1,1.0,voidInk); K.block(tu+.0,tn+.8,h+1.0,.8,.1,1.0,voidInk);
      K.block(tu,tn,h+2.4,1.7,1.7,.12,stone);
      K.hip(tu,tn,h+2.52,1.5,1.5,1.4,roof);
      K.block(tu,tn,h+3.9,.06,.06,.5,iron); K.block(tu,tn,h+4.2,.3,.05,.05,iron);
      for(const [a,b] of [[-.32,.76],[.32,.76]]) K.block(tu+a*2,tn+b,h+1.4,.3,.12,.5,voidInk);
    }
    K.block(0,d/2+.35,.04,1.2,.6,.12,stoneDark);
  }

  // Little street furniture and market things.
  function stall(K) {
    const {w,d,v}=K, m=pick(awnings,v,1);
    K.block(0,0,.05,w-.2,d-.3,.7,wood);
    for(const u of [-w/2+.14,w/2-.14]) K.block(u,d/2-.1,.05,.06,.06,1.5,iron);
    const a=K.at(-w/2+.05,-d/2+.1,1.55), b=K.at(w/2-.05,-d/2+.1,1.55), c=K.at(w/2-.05,d/2+.2,1.28), e=K.at(-w/2+.05,d/2+.2,1.28);
    surface(mesh_of(K),[a,b,c,e],m); surface(mesh_of(K),[e,c,b,a],m);
    for(let i=0;i<Math.max(2,Math.round(w/.55));i++) K.block(-w/2+.3+i*.5,0,.75,.3,.3,.22,pick([mat([226,80,52]),mat([224,196,64]),mat([96,150,70]),mat([200,60,120]),mat([240,170,60])],v,10+i));
  }
  const mesh_of=K=>K.mesh;

  // A sun umbrella with a few chairs: for café terraces.
  function parasolSet(K) {
    const {w,d,v}=K, m=pick(awnings,v,1);
    for(let i=0;i<Math.max(1,Math.floor(w/1.4));i++) {
      const u=-w/2+.7+i*1.4;
      K.block(u,0,.05,.06,.06,1.8,iron); K.oval(u,0,1.6,[[0,.05],[.1,.75],[.25,.62],[.34,.02]],i%2?white:m,10);
      K.block(u,0,.05,.55,.55,.04,woodDark); K.block(u,0,.09,.06,.06,.36,iron); K.block(u,0,.45,.5,.5,.05,wood);
      for(const [a,b] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]) K.block(u+a,b,.05,.22,.22,.3,wood);
    }
  }

  // Pot plants and a lemon tree in a tub: the greenery of every lane.
  function plantTub(K) {
    const {v}=K;
    K.block(0,0,.04,.5,.5,.32,pick(pots,v,1));
    if(v%3===0) { K.block(0,0,.36,.06,.06,.9,wood); K.oval(0,0,.9,[[0,.1],[.28,.5],[.6,.42],[.85,.12]],lawn[v%3],8); for(const [a,b] of [[.2,.1],[-.15,.2],[.05,-.22]]) K.block(a,b,1.05,.12,.12,.12,mat([236,206,64])); }
    else K.oval(0,0,.36,[[0,.1],[.2,.34],[.5,.3],[.7,.08]],pick(lawn,v,2),8);
  }

  // An old stone well or a cistern head in a court.
  function well(K) {
    const {v}=K;
    K.oval(0,0,.04,[[0,.42],[.5,.42],[.56,.48],[.62,.34]],stone,10);
    K.oval(0,0,.55,[[0,.3],[.04,.3]],mat([30,70,84]),10);
    K.block(-.38,0,.55,.07,.07,1.1,woodDark); K.block(.38,0,.55,.07,.07,1.1,woodDark); K.block(0,0,1.62,.9,.1,.07,woodDark);
    K.block(0,0,1.2,.04,.04,.4,iron);
  }

  // A town clock on a pole, a bollard, a lantern: street lighting in the old town.
  function lantern(K) {
    const {v}=K;
    K.block(0,0,.04,.14,.14,.14,iron); K.block(0,0,.18,.07,.07,2.2,iron);
    K.block(0,0,2.38,.36,.36,.06,iron); K.block(0,0,2.44,.28,.28,.34,mat([240,226,150])); K.block(0,0,2.78,.4,.4,.06,iron);
    K.oval(0,0,2.84,[[0,.24],[.1,.14],[.16,.02]],iron,6);
  }

  // A modest wall with a gate: garden walls on Čiovo.
  function gardenWall(K) {
    const {w,d,v}=K, turn=w<d, len=turn?d:w;
    K.block(0,0,.04,turn?.28:w,turn?d:.28,.9,pick([stone,stoneWarm,stoneDark],v,1));
    K.block(0,0,.94,turn?.4:w+.04,turn?d+.04:.4,.08,stone);
    if(len>=3) { const g=turn?[0,-len*.2]:[-len*.2,0]; K.block(g[0],g[1],.04,.5,.5,1.3,stone); }
  }

  // ---- registry ---------------------------------------------------------------------
  const types={ trogirHouse:house, trogirPalazzo:palazzo, trogirShop:shop, trogirVilla:villa, trogirFlats:flats,
    trogirHotel:hotel, trogirShed:shed, trogirChapel:chapel, trogirStall:stall, trogirParasols:parasolSet,
    trogirTub:plantTub, trogirWell:well, trogirLantern:lantern, trogirGardenWall:gardenWall };
  function draw(mesh,o) {
    const fn=types[o.type];
    if(!fn) return false;
    const K=kit(mesh,o);
    fn(K);
    return true;
  }
  const kinds={
    pancake:"trogirHouse trogirPalazzo trogirShop trogirVilla trogirFlats trogirHotel trogirShed",
    shell:"trogirChapel",
    light:"trogirStall trogirParasols",
    prop:"trogirTub trogirWell",
    topple:"trogirLantern",
    sectional:"trogirGardenWall"
  };
  return {draw,kit,types:Object.keys(types),kinds,mat,pick,chance,palette:{plaster,roofs,shutters,cloth,pots,awnings,stone,stoneDark,stoneWarm,white,voidInk,wood,woodDark,iron,zinc,glassBlue,lawn,water,red,blue,gold,tank,solar,concrete,asphalt}};
})();
