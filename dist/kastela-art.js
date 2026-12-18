"use strict";

// Buildings of the Kaštela coast, Divulje and the airport. Every type here is
// drawn from its footprint (x,y,w,d) and a `variant` number that changes colours and
// details, so no two houses are alike. Doors, windows and balconies face south and
// east, the two walls the camera sees.
const KastelaArt=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const stone=mat([205,190,157],"ashlar"), pale=mat([228,216,188],"ashlar"), dark=mat([150,138,113],"ashlar");
  const rubble=mat([176,162,134],"stone"), white=mat([239,236,224]), voidInk=mat([48,59,58]);
  const wood=mat([126,92,62]), iron=mat([66,78,80]), zinc=mat([142,155,158]), glass=mat([92,152,164]);
  const flat=mat([186,184,176],"earth"), foliage=[mat([66,110,70],"grass"),mat([84,124,76],"grass"),mat([52,92,64],"grass")];
  const plaster=[mat([236,208,160],"stucco"),mat([228,196,150],"stucco"),mat([238,226,198],"stucco"),
    mat([222,176,148],"stucco"),mat([240,236,224],"stucco"),mat([214,200,170],"stucco"),mat([232,190,120],"stucco"),
    mat([206,214,196],"stucco"),mat([226,168,130],"stucco")];
  const roofs=[mat([199,108,72],"pantile"),mat([188,105,79],"pantile"),mat([206,127,83],"pantile"),mat([172,92,66],"pantile")];
  const shutters=[mat([79,117,94]),mat([81,120,129]),mat([111,134,99]),mat([122,84,58]),mat([64,92,128])];
  const red=mat([200,44,50]), blue=mat([44,70,150]), navy=mat([40,64,92]), gold=mat([232,184,72]);
  const olive=mat([86,92,70]), khaki=mat([128,134,104]), concrete=mat([178,176,170],"ashlar");
  const water=mat([62,150,170],"adriatic"), pantileDark=mat([150,80,58],"pantile");

  const pick=(list,v,k)=>list[Math.floor(noise(v,k,5)*list.length)%list.length];
  const chance=(v,k,p)=>noise(v,k,6)<p;

  function draw(mesh,{type,x,y,w,d,variant:v}) {
    const fn=types[type];
    if(!fn) return false;
    const cx=x+w/2, cy=y+d/2;
    const K={
      mesh,x,y,w,d,v,cx,cy,
      block:(u,n,z,l,s,h,m)=>box(mesh,cx+u,cy+n,z,l,s,h,m),
      oval:(u,n,z,rings,m,sides=12,stretch=1)=>lathe(mesh,cx+u,cy+n,z,rings,sides,m,0,stretch),
      at:(u,n,z)=>[cx+u,cy+n,z],
      both:(pts,m)=>{ surface(mesh,pts,m); surface(mesh,[...pts].reverse(),m); }
    };
    // Gable roof, ridge along x (or along y when `turn`), with plain gable ends.
    K.gable=(u,n,z,l,s,h,m,turn=false,end=pale)=>{
      if(!turn) {
        const a=K.at(u-l/2,n-s/2,z),b=K.at(u+l/2,n-s/2,z),c=K.at(u+l/2,n+s/2,z),e=K.at(u-l/2,n+s/2,z);
        const L=K.at(u-l/2,n,z+h),R=K.at(u+l/2,n,z+h);
        surface(mesh,[a,b,R,L],m); surface(mesh,[c,e,L,R],m);
        K.both([a,e,L,L],end); K.both([b,c,R,R],end);
      } else {
        const a=K.at(u-l/2,n-s/2,z),b=K.at(u+l/2,n-s/2,z),c=K.at(u+l/2,n+s/2,z),e=K.at(u-l/2,n+s/2,z);
        const N=K.at(u,n-s/2,z+h),Sx=K.at(u,n+s/2,z+h);
        surface(mesh,[b,c,Sx,N],m); surface(mesh,[e,a,N,Sx],m);
        K.both([a,b,N,N],end); K.both([c,e,Sx,Sx],end);
      }
    };
    K.hip=(u,n,z,l,s,h,m)=>{
      const a=K.at(u-l/2,n-s/2,z),b=K.at(u+l/2,n-s/2,z),c=K.at(u+l/2,n+s/2,z),e=K.at(u-l/2,n+s/2,z);
      const t=K.at(u,n,z+h);
      surface(mesh,[a,b,t,t],m); surface(mesh,[b,c,t,t],m); surface(mesh,[c,e,t,t],m); surface(mesh,[e,a,t,t],m);
    };
    // A window with sill and shutters on the south wall.
    K.winS=(u,z,hgt=.72,wd=.5,sh=shutters[0],wall=d/2)=>{
      K.block(u,wall+.02,z,wd,.07,hgt,voidInk);
      K.block(u,wall+.045,z-.06,wd+.18,.12,.07,pale);
      K.block(u-wd/2-.1,wall+.04,z,.17,.06,hgt,sh); K.block(u+wd/2+.1,wall+.04,z,.17,.06,hgt,sh);
    };
    K.winE=(n,z,hgt=.72,wd=.5,sh=shutters[0],wall=w/2)=>{
      K.block(wall+.02,n,z,.07,wd,hgt,voidInk);
      K.block(wall+.045,n,z-.06,.12,wd+.18,.07,pale);
      K.block(wall+.04,n-wd/2-.1,z,.06,.17,hgt,sh); K.block(wall+.04,n+wd/2+.1,z,.06,.17,hgt,sh);
    };
    K.arch=(u,n,z,r,m,facing=1)=>{       // a round arch on the south wall (facing 1) or east wall (0)
      const pt=(a,rr)=>facing?K.at(u+rr*Math.cos(a),n,z+r+rr*Math.sin(a)):K.at(u,n+rr*Math.cos(a),z+r+rr*Math.sin(a));
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
        K.both([pt(a,r),pt(a,r+.14),pt(b,r+.14),pt(b,r)],pale);
      }
      if(facing) K.block(u,n,z,2*r,.09,r,m); else K.block(u,n,z,.09,2*r,r,m);
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
        K.both([K.at(u,n,z+r),pt(a,r),pt(b,r),K.at(u,n,z+r)],m);
      }
    };
    // Center the merlons on each span. Narrow wall runs use just one row,
    // while tower platforms have a single, non-overlapping ring of merlons.
    K.merlons=(u,n,z,length,m,turn=false)=>{
      const count=Math.max(1,Math.round(length/1.05)), step=length/count;
      const width=Math.min(.52,step*.55), depth=.29;
      for(let i=0;i<count;i++) {
        const offset=(i+.5)*step-length/2;
        if(turn) K.block(u,n+offset,z,depth,width,.38,m);
        else K.block(u+offset,n,z,width,depth,.38,m);
      }
    };
    K.battlements=(u,n,z,l,s,m)=>{
      const inset=.19;
      for(const side of [-1,1]) {
        K.merlons(u,n+side*(s/2-inset),z,l-.12,m);
        K.merlons(u+side*(l/2-inset),n,z,s-.75,m,true);
      }
    };
    fn(K);
    return true;
  }

  const types={
    orbitalWorksite(K) {
      for(const dx of [-4.9,4.9]) {
        for(let dy=-4.7;dy<=3.5;dy+=2) {
          K.block(dx,dy,0,.12,.12,.87,iron);
          K.block(dx,dy,.76,.23,.23,.07,gold);
        }
        for(const z of [.26,.65]) K.block(dx,-.6,z,.06,8.2,.065,zinc);
      }
      K.block(-3.5,4.2,0,2.12,1.35,.82,iron);
      K.block(-3.5,4.2,.82,2.3,1.49,.15,khaki);
      for(let i=0;i<5;i++) K.block(-4.29+i*.4,4.9,.36,.23,.08,.25,i%2?white:gold);
      K.block(3.45,4.14,0,1.86,1.33,.98,navy);
      K.block(3.45,4.83,.51,1.43,.078,.33,glass);
      K.block(3.45,4.14,.98,1.99,1.43,.12,white);
      K.block(3.92,3.93,1.10,.08,.08,.5,zinc);
      K.block(3.92,3.93,1.6,.16,.16,.12,red);
      for(const dx of [-4.2,4.2]) {
        K.block(dx,-4.65,0,.54,.54,.31,concrete);
        K.block(dx,-4.65,.31,.11,.11,2.45,zinc);
        K.block(dx,-4.47,2.76,.59,.42,.20,iron);
        K.block(dx,-4.23,2.8,.49,.07,.12,white);
      }
    },
    // ---- a stone house of the old town: every one is a little different ----------------------
    kastelaHouse(K) {
      const {w,d,v}=K, wall=pick(plaster,v,1), roof=pick(roofs,v,2), sh=pick(shutters,v,3);
      const floors=1+(noise(v,4,5)>.5?1:0)+(noise(v,5,5)>.88?1:0), h=floors*1.22+.28;
      K.block(0,0,.05,w-.06,d-.08,h,wall);
      K.block(0,0,.05,w,d,.2,dark);                                  // stone plinth
      K.block(0,0,h-.04,w+.2,d+.16,.12,pale);                         // eaves course
      const turn=w<d || chance(v,6,.2);
      K.gable(0,0,h+.08,w+.3,d+.3,.45+.1*Math.min(w,d),roof,turn,wall);
      // corner quoins
      if(chance(v,7,.5)) for(const su of [-1,1]) for(let z=.3;z<h-.3;z+=.55) K.block(su*(w/2-.04),d/2-.03,z,.14,.07,.26,pale);
      // front: door and windows
      const slots=Math.max(2,Math.floor(w/1.15)), doorAt=Math.floor(noise(v,8,5)*slots);
      for(let i=0;i<slots;i++) {
        const u=w*((i+.5)/slots-.5);
        for(let f=0;f<floors;f++) {
          if(f===0 && i===doorAt) {
            K.block(u,d/2+.02,.05,.58,.08,1.0,voidInk); K.block(u,d/2+.05,.05,.46,.07,.92,wood);
            K.block(u,d/2+.05,1.04,.8,.1,.1,pale);
          } else K.winS(u,.55+f*1.22,.66,.46,sh);
        }
      }
      const eSlots=Math.max(1,Math.floor(d/1.5));
      for(let i=0;i<eSlots;i++) for(let f=0;f<floors;f++) if(!(f===0 && chance(v,9+i,.4))) K.winE(d*((i+.5)/eSlots-.5),.55+f*1.22,.66,.46,sh);
      // chimney, and sometimes a dish, solar panel or laundry
      K.block(-w*.28,-d*.2,h+.3,.3,.3,.8,stone); K.block(-w*.28,-d*.2,h+1.08,.42,.42,.08,dark);
      if(chance(v,10,.25)) { K.block(w*.2,-d*.1,h+.55,.5,.4,.05,navy); }
      if(chance(v,11,.3)) K.oval(w*.24,-d*.05,h+.6,[[0,.02],[.1,.2],[.14,.01]],white,8);
      // an outside stair to the upper floor, or a balcony
      if(floors>1 && chance(v,12,.5)) {
        for(let s=0;s<5;s++) K.block(w/2+.28,d/2-.4-s*.28,.05+s*.2,.5,.3,.2,pale);
        K.block(w/2+.3,d/2-1.8,1.2,.7,.8,.1,pale);
      } else if(floors>1) {
        K.block(0,d/2+.16,1.3,Math.min(w-.6,1.9),.3,.09,stone);
        for(let i=-3;i<=3;i++) K.block(i*.28,d/2+.3,1.39,.04,.04,.4,iron);
        K.block(0,d/2+.3,1.78,Math.min(w-.6,1.9),.04,.04,iron);
      }
      // a vine pergola, or potted plants
      if(chance(v,13,.35)) {
        for(const su of [-1,1]) K.block(su*(w/2-.3),d/2+.5,.05,.09,.09,1.4,wood);
        K.block(0,d/2+.5,1.45,w-.5,.5,.06,wood);
        K.oval(0,d/2+.5,1.5,[[0,.4],[.12,.46],[.2,.2]],foliage[1],8,.9);
      } else K.oval(-w*.35,d/2+.28,.05,[[0,.1],[.15,.12],[.3,.06]],mat([196,100,72]),6);
    },

    // ---- a modern villa with a terrace and a pool ------------------------------------------------
    kastelaVilla(K) {
      const {w,d,v}=K, wall=pick(plaster,v,1), roof=pick(roofs,v,2), flatRoof=chance(v,3,.5), body=d-2;
      const by=-d/2+body/2, hgt=2.6;
      K.block(0,by,.05,w-.2,body,hgt,wall);
      K.block(0,by,hgt+.05,w+.1,body+.1,.12,pale);
      if(flatRoof) {
        K.block(0,by,hgt+.17,w-.1,body-.1,.07,flat);
        for(let i=-4;i<=4;i++) { K.block(i*(w-.3)/8,by+body/2-.15,hgt+.24,.04,.04,.34,iron); }
        K.block(0,by+body/2-.15,hgt+.56,w-.3,.04,.04,iron);
        K.block(w*.22,by-.4,hgt+.25,1.0,.7,.08,navy);                 // solar panels
        K.block(-w*.28,by-.5,hgt+.25,.7,.7,.6,white);                  // roof tank
      } else K.hip(0,by,hgt+.16,w+.35,body+.35,.85,roof);
      // glazed doors, balcony on the upper floor
      K.block(-w*.2,by+body/2+.02,.1,1.5,.07,1.9,glass); K.block(w*.2,by+body/2+.02,.1,1.2,.07,1.9,glass);
      for(let i=0;i<3;i++) K.winS(-w*.34+i*w*.34,1.55,.8,.7,shutters[Math.floor(noise(v,i,7)*5)]);
      K.block(0,by+body/2+.45,1.45,w*.6,.9,.1,pale);
      for(let i=-4;i<=4;i++) K.block(i*w*.07,by+body/2+.88,1.55,.03,.03,.45,iron);
      K.winE(by,1.4,.9,.8,shutters[1],w/2);
      // garage
      if(chance(v,4,.5)) K.block(w/2-.9,by+body/2+.03,.05,1.5,.06,1.3,zinc);
      // terrace and pool
      K.block(0,d/2-.9,.05,w-.4,1.5,.06,stone);
      K.block(-w*.1,d/2-.85,.07,Math.min(w*.55,3.4),.8,.03,water);
      K.block(-w*.1,d/2-.85,.075,Math.min(w*.55,3.4)-.2,.62,.02,mat([110,196,208],"adriatic"));
      for(const [u,k] of [[w*.34,0],[w*.4,1]]) K.oval(u,d/2-.9,.05,[[0,.08],[.4,.1],[.8,.06]],foliage[k],6);
      K.block(w*.3,d/2-1.2,.1,.5,.5,.05,mat([218,198,140]));          // sun lounger
    },

    // ---- a block of flats: four floors, balconies, a stair core --------------------------------
    kastelaFlats(K) {
      const {w,d,v}=K, wall=pick(plaster,v,1), floors=3+(noise(v,2,5)>.5?1:0), h=floors*1.2+.3;
      K.block(0,0,.05,w-.1,d-.1,h,wall);
      K.block(0,0,h+.05,w+.1,d+.1,.14,pale);
      K.block(0,0,h+.19,w-.2,d-.2,.07,flat);
      K.block(w*.3,-d*.15,h+.2,1.2,1.0,.8,wall);                       // lift housing
      K.block(-w*.3,-d*.1,h+.26,.8,.8,.5,white);
      const bays=Math.max(3,Math.floor(w/1.6));
      for(let f=0;f<floors;f++) for(let i=0;i<bays;i++) {
        const u=w*((i+.5)/bays-.5), z=.6+f*1.2;
        K.block(u,d/2+.02,z,.6,.07,.8,glass);
        K.block(u,d/2+.3,z-.12,.95,.55,.08,concrete);
        K.block(u,d/2+.56,z,.95,.04,.42,(i+f)%3?pale:mat([190,100,80]));
        if(chance(v,i*7+f,.25)) K.block(u,d/2+.3,z+.7,.95,.5,.06,pick([red,gold,mat([84,150,160])],v+i,f));
      }
      K.block(0,d/2+.5,.05,1.8,1.0,.08,stone); K.block(0,d/2+.07,.12,1.1,.06,1.3,glass);
      K.block(0,d/2+.55,1.4,2.0,1.1,.07,concrete);
      for(let i=0;i<Math.floor(d/1.6);i++) K.winE(-d/2+.8+i*1.6,1.6+(i%2)*1.2,.7,.5,shutters[1],w/2);
    },

    // ---- parish church with its campanile ------------------------------------------------------
    kastelaChurch(K) {
      const {w,d,v}=K, wall=v%3===0?plaster[2]:v%3===1?stone:plaster[4], roof=roofs[v%4], side=v%2?1:-1;
      const nave=w-2.6, ny=-d/2+(d-2.2)/2, nd=d-2.2, nh=3.4;
      // nave and apse
      K.block(side*-1.1,ny,.05,nave,nd,nh,wall);
      K.block(side*-1.1,ny,.05,nave+.1,nd+.1,.25,dark);
      K.gable(side*-1.1,ny,nh+.05,nave+.45,nd+.4,1.15,roof,true,wall);
      K.oval(side*-1.1,-d/2+.5,.05,[[0,nave*.4],[nh,nave*.38]],wall,12);
      K.oval(side*-1.1,-d/2+.5,nh,[[0,nave*.4],[.7,nave*.3],[1.1,.05]],roof,12);
      // facade with a pediment, a portal, a rose window
      const fy=ny+nd/2;
      K.block(side*-1.1,fy+.04,.05,nave+.25,.18,nh+.5,wall);
      K.both([K.at(side*-1.1-nave/2-.12,fy+.14,nh+.55),K.at(side*-1.1+nave/2+.12,fy+.14,nh+.55),K.at(side*-1.1,fy+.14,nh+1.4),K.at(side*-1.1,fy+.14,nh+1.4)],wall);
      K.arch(side*-1.1,fy+.12,.05,.62,wood);
      K.block(side*-1.1,fy+.15,1.9,.7,.05,.7,navy);
      K.oval(side*-1.1,fy+.16,2.0,[[0,.02]],white,6);
      for(const u of [-1,1]) K.block(side*-1.1+u*nave*.3,fy+.14,.9,.34,.06,.9,voidInk);
      for(let i=0;i<3;i++) K.block(side*-1.1+nave/2+.02,ny-nd/2+1.6+i*2.4,.9,.07,.4,.9,voidInk);
      K.block(side*-1.1,fy+.2,nh+1.4,.07,.07,.5,iron); K.block(side*-1.1,fy+.2,nh+1.75,.4,.07,.07,iron);
      // the campanile
      const tx=side*(w/2-.85), ty=d/2-.95, th=7.2+noise(v,3,5)*1.6;
      K.block(tx,ty,.05,1.5,1.5,th,stone);
      K.block(tx,ty,.05,1.62,1.62,.25,dark);
      for(let z=1.4;z<th-1.2;z+=1.6) K.block(tx,ty+.78,z,.2,.06,.55,voidInk);
      K.block(tx,ty,th,1.7,1.7,.12,pale);
      for(const [a,b] of [[0,.78],[0,-.78],[.78,0],[-.78,0]]) { if(b>0||a>0) { K.arch(tx+(a?0:0),ty+(b>0?.78:0),th+.12,.3,voidInk,b>0?1:0); } }
      for(const [a,b] of [[-.65,-.65],[.65,-.65],[.65,.65],[-.65,.65]]) K.block(tx+a,ty+b,th+.12,.2,.2,.75,stone);
      if(v%3===0) K.hip(tx,ty,th+.9,1.9,1.9,1.5,roofs[0]);
      else { K.oval(tx,ty,th+.88,[[0,.95],[.1,.95],[.14,.7],[1.9,.06]],mat([140,150,140],"fine"),8); }
      K.block(tx,ty,th+2.3,.05,.05,.55,iron);
      K.block(tx+(side>0?-.2:.2),ty+.8,th*.7,.5,.07,.5,white);       // clock
      // sacristy and a few steps
      K.block(-side*(w/2-.5),-d/2+3.4,.05,1.2,2.0,1.4,wall);
      K.gable(-side*(w/2-.5),-d/2+3.4,1.45,1.4,2.2,.45,roof,false,wall);
      for(let s=0;s<3;s++) K.block(side*-1.1,fy+.4+s*.2,.03+(2-s)*.07,2.4+s*.2,.2,.07,pale);
    },

    // ---- a roadside chapel with a bell gable --------------------------------------------------
    kastelaChapel(K) {
      const {w,d,v}=K, wall=pick(plaster,v,1);
      K.block(0,0,.05,w-.3,d-.3,1.8,wall);
      K.gable(0,0,1.85,w,d,.6,roofs[v%4],true,wall);
      K.block(0,d/2-.15,1.9,.8,.18,1.1,wall);                          // bell gable
      K.arch(0,d/2-.04,2.2,.22,voidInk);
      K.block(0,d/2-.1,3.35,.07,.07,.32,iron); K.block(0,d/2-.1,3.52,.24,.07,.07,iron);
      K.arch(0,d/2-.1,.05,.38,wood);
      K.winE(0,.9,.5,.4,shutters[2],w/2-.1);
    },

    // ---- fortified manors: the castles that gave the coast its name ----------------------------
    // 0 Štafilić (square towers), 1 Ćipiko (round corner towers), 2 Koriolan (great round tower),
    // 3 Kambelovac (village walls), 4 Sućurac (manor behind a wall), 5 a round-towered fort.
    kastelaCastle(K) {
      const {w,d,v}=K, wallH=2.9, round=v===1||v===2||v===5, wm=v===5?dark:stone;
      // Each wall joins the corner towers. The south wall has a single gate.
      const gate=1.75, flank=w/2-gate/2, wallZ=.05+wallH;
      K.block(0,-d/2+.5,.05,w-1.5,.84,wallH,wm);
      K.merlons(0,-d/2+.38,wallZ,w-2.2,pale);
      for(const side of [-1,1]) {
        K.block(side*(w/2-.5),0,.05,.84,d-1.5,wallH,wm);
        K.merlons(side*(w/2-.38),0,wallZ,d-2.2,pale,true);
        const u=side*(w+gate)/4;
        K.block(u-side*.25,d/2-.5,.05,flank-.5,.84,wallH,wm);
        K.merlons(u-side*.38,d/2-.38,wallZ,flank-.76,pale);
      }
      K.block(0,d/2-.5,.05,gate,.84,wallH,wm);
      K.arch(0,d/2-.05,.05,.65,wood);
      K.block(0,d/2+.43,.04,1.65,1.0,.1,pale);
      // slit windows and a few openings
      for(let i=0;i<4;i++) K.block(-w/2+2.2+i*(w-4.4)/3,d/2+.02,1.4,.14,.06,.5,voidInk);
      for(let i=0;i<3;i++) K.block(w/2+.02,-d/2+2.2+i*(d-4)/2.2,1.5,.06,.14,.5,voidInk);
      // corner towers
      const tower=(u,n,r,hh,roofed)=>{
        if(round) {
          K.oval(u,n,.05,[[0,r],[hh,r],[hh+.1,r+.22],[hh+.4,r+.22]],wm,14);
          for(let a=0;a<14;a+=2) K.block(u+Math.cos(a*Math.PI/7)*(r+.03),n+Math.sin(a*Math.PI/7)*(r+.03),hh+.45,.36,.36,.38,pale);
          if(roofed) K.oval(u,n,hh+.4,[[0,r-.16],[.15,r-.16],[1.5,.05]],roofs[v%4],14);
          K.block(u,n+r+.02,1.5,.12,.06,.5,voidInk);
        } else {
          K.block(u,n,.05,2*r,2*r,hh+.2,wm);
          K.block(u,n,hh+.2,2*r+.3,2*r+.3,.2,dark);
          K.battlements(u,n,hh+.4,2*r+.3,2*r+.3,pale);
          if(roofed) K.hip(u,n,hh+.47,2*r-.38,2*r-.38,1.1,roofs[v%4]);
          K.block(u,n+r+.02,1.5,.14,.06,.55,voidInk);
        }
      };
      const r=v===0||v===4?1.05:1.25;
      tower(-w/2+r-.15,-d/2+r-.15,r,wallH+1.4,false);
      tower(w/2-r+.15,-d/2+r-.15,r,wallH+1.2,false);
      tower(-w/2+r-.15,d/2-r+.15,r,wallH+1.1,v===1);
      tower(w/2-r+.15,d/2-r+.15,v===2||v===5?1.9:r,v===2||v===5?wallH+4.2:wallH+1.2,v!==0);
      // the inner house, and in some a keep
      K.block(0,-d/2+2.6,.05,w-3.4,2.8,2.4,pick(plaster,v,2));
      K.gable(0,-d/2+2.6,2.45,w-3.1,3.2,.9,roofs[v%4],false,pale);
      for(let i=0;i<4;i++) K.winS(-w/2+2.4+i*(w-4.8)/3,1.2,.6,.4,shutters[1],-d/2+4.0);
      if(v!==2&&v!==5) { K.block(-w/4,-d/2+2.2,.05,1.8,1.8,4.4,stone); K.battlements(-w/4,-d/2+2.2,4.45,1.8,1.8,stone); }
      if(v===5) { K.block(0,0,.04,w-2,d-2.4,.06,mat([200,196,180],"pavers")); K.block(w/2-1.3,d/2-1.3,wallH+4.6,.05,.05,1.5,iron);
        K.block(w/2-.6,d/2-1.3,wallH+5.4,.9,.04,.5,red); }
      if(v===3||v===4) K.block(w/4,-d/2+2.2,.05,1.6,1.6,wallH+.8,rubble);
    },

    // a free-standing tower: Glavica at Sućurac, and unfinished Nehaj at Štafilić (v=1)
    kastelaTower(K) {
      const {w,d,v}=K, hh=v===1?5.0:6.8;
      K.block(0,0,.05,w-.3,d-.3,hh,v===1?rubble:stone);
      K.block(0,0,.05,w-.1,d-.1,.4,dark);
      for(const z of [2,3.4,4.8]) if(z<hh-.4) K.block(0,d/2-.12,z,.16,.07,.6,voidInk);
      for(const z of [2.4,4]) if(z<hh-.4) K.block(w/2-.12,0,z,.07,.16,.6,voidInk);
      K.block(0,d/2-.15,.9,.9,.08,1.3,wood);
      if(v===0) {
        K.block(0,0,hh+.05,w+.4,d+.4,.23,dark);
        K.battlements(0,0,hh+.28,w+.4,d+.4,stone);
        K.block(0,0,hh,w-.4,d-.4,.9,stone);
        K.hip(0,0,hh+.9,w-.1,d-.1,1.4,roofs[0]);
      } else {
        // ragged top and scaffolding
        for(const [u,n,z] of [[-.9,-.9,.7],[.9,-.9,.2],[.9,.9,.5],[-.9,.9,0],[0,.9,.9]]) K.block(u,n,hh,1.0,1.0,z+.1,rubble);
        for(const [u,n] of [[-1.2,1.2],[1.2,1.2],[1.2,-1.2]]) K.block(u,n,.05,.1,.1,hh+1.4,wood);
        for(const z of [1.8,3.4,5.0]) { K.block(0,1.2,z,2.5,.1,.1,wood); K.block(1.2,0,z,.1,2.5,.1,wood); }
        K.block(0,1.2,3.5,2.4,.9,.07,wood);
      }
    },

    // Rosani castle on its sea reef at Lukšić
    kastelaRosani(K) {
      const {w,d}=K;
      K.oval(0,0,-.2,[[0,w*.58],[.25,w*.56],[.5,w*.5]],mat([150,150,128],"rock"),12,.8);
      K.block(0,.2,.05,w-2,d-2,2.4,stone);
      K.battlements(0,.2,2.45,w-2,d-2,stone);
      K.block(-1.2,-.6,.05,1.6,1.6,4.2,stone); K.battlements(-1.2,-.6,4.25,1.6,1.6,stone);
      K.block(0,d/2-.85,.7,.14,.06,.6,voidInk); K.block(1.0,d/2-.85,.7,.14,.06,.6,voidInk);
      K.arch(-.4,d/2-.8,.05,.4,wood);
    },

    // a town loggia: three round arches under a balustrade
    kastelaPortico(K) {
      const {w,d,v}=K;
      K.block(0,-d/2+.5,.05,w,1.0,3.0,pick(plaster,v,1));
      for(let i=0;i<4;i++) K.block(-w/2+.4+i*(w-.8)/3,d/2-.6,.05,.5,.5,2.4,stone);
      K.block(0,d/2-.6,2.45,w,.8,.25,pale);
      for(let i=0;i<w;i++) K.block(-w/2+.5+i,d/2-.6,2.7,.12,.12,.45,pale);
      K.block(0,d/2-.6,3.15,w,.14,.1,pale);
      K.hip(0,-d/2+.5,3.05,w+.3,1.4,.7,roofs[v%4]);
      K.block(0,-d/2+1.01,.4,w-1.2,.04,1.7,voidInk);
      K.block(0,d/2+.28,.05,w-.6,.5,.12,stone);
      K.block(w/2-1.2,d/2-.6,3.2,.4,.4,.7,stone);
    },

    // the Benedictine convent in Gomilica: two floors round a cloister, with a bell gable
    kastelaConvent(K) {
      const {w,d,v}=K;
      for(const [u,n,l,s] of [[0,-d/2+1.3,w,2.6],[-w/2+1.3,0,2.6,d],[w/2-1.3,0,2.6,d]]) K.block(u,n,.05,l,s,3.2,pick(plaster,v,1));
      K.block(0,d/2-.6,.05,w,1.2,1.3,stone);
      K.gable(0,-d/2+1.3,3.25,w+.3,3,.85,roofs[1],false,stone);
      for(let i=0;i<5;i++) { K.winS(-w/2+1+i*(w-2)/4,2.0,.7,.45,shutters[2],-d/2+2.6); K.winS(-w/2+1+i*(w-2)/4,.9,.7,.45,shutters[2],-d/2+2.6); }
      for(let i=0;i<5;i++) K.block(-w/2+.8+i*(w-1.6)/4,d/2-.04,.05,.35,.12,.9,voidInk);
      K.block(0,d/2-.2,1.35,.9,.3,1.7,stone); K.arch(0,d/2-.04,1.9,.25,voidInk);
      K.oval(0,0,.05,[[0,.7],[.5,.6],[1.3,.5]],stone,8); K.oval(0,0,1.3,[[0,.55],[.1,.2]],water,8);
      for(const [u,n] of [[-1.6,.6],[1.6,.6],[-1.2,-.4],[1.2,-.4]]) K.oval(u,n,.05,[[0,.1],[1.0,.12],[1.8,.05]],foliage[0],6);
    },

    kastelaStation(K) {
      const {w,d,v}=K;
      K.block(0,-.4,.05,w-1,d-1.2,1.8,pick(plaster,v,1));
      K.gable(0,-.4,1.85,w-.4,d-.8,.6,roofs[0],false,pale);
      K.block(0,d/2-.4,2.0,w,.9,.1,zinc);
      for(const u of [-w/2+.6,w/2-.6]) K.block(u,d/2-.1,.05,.1,.1,1.95,iron);
      for(let i=0;i<4;i++) K.winS(-w/2+1.2+i*(w-2.4)/3,.8,.7,.45,shutters[3],-.4+(d-1.2)/2);
      K.block(0,-.4+(d-1.2)/2+.1,1.5,.5,.06,.5,white);                  // the station clock
      K.block(0,d/2+.6,.05,w+1,.5,.14,concrete);
      K.block(-w*.3,d/2+.3,.15,1.0,.25,.45,wood);
    },

    petrolStation(K) {
      const {w,d,v}=K, brand=[red,mat([46,128,70]),mat([224,170,40])][v%3];
      K.block(0,-d/2+1.3,.05,w*.45,2.6,2.0,white); K.block(0,-d/2+1.3,2.05,w*.45+.3,2.9,.14,brand);
      K.block(-w*.2,-d/2+2.62,.12,w*.3,.06,1.0,glass);
      K.block(0,d*.12,2.4,w-1,d*.5,.18,white); K.block(0,d*.12,2.58,w-1,d*.5,.12,brand);
      for(const [u,n] of [[-w/2+1,d*.12-d*.2],[-w/2+1,d*.12+d*.2],[w/2-1,d*.12-d*.2],[w/2-1,d*.12+d*.2]]) K.block(u,n,.05,.2,.2,2.4,iron);
      for(const u of [-w*.22,w*.22]) { K.block(u,d*.12,.05,.5,.9,1.1,brand); K.block(u,d*.12+.5,.7,.3,.04,.3,glass); }
      K.block(w/2-.3,d/2-.4,.05,.2,.2,4.0,iron); K.block(w/2-.3,d/2-.4,3.5,1.2,.2,1.0,brand);
      K.block(w/2-.3,d/2-.3,3.7,.8,.05,.2,white);
    },

    // The two quay buildings use the stonework, shutters and tiled roofs of the coast.
    kastelaBarracks(K) {
      const {w,d,v}=K;
      if(v===1 || v===3) {
        const office=v===1, h=office?2.32:2.1, face=office?pale:mat([217,191,154],"stucco"), roof=office?roofs[1]:roofs[3];
        K.block(0,0,.02,w-.12,d-.14,h,face);
        K.block(0,0,.04,w-.035,d-.04,.38,dark);
        K.block(0,0,h-.06,w+.09,d+.08,.13,stone);
        K.gable(0,0,h+.04,w+.24,d+.22,office?1.03:.91,roof,false,face);
        const yardDoor=office?-w*.31:w*.24;
        const shutter=office?shutters[0]:shutters[2];
        const spacing=office?1.53:1.4, windows=Math.floor((w-1)/spacing);
        for(let i=0;i<windows;i++) {
          const u=(i-(windows-1)/2)*spacing;
          if(Math.abs(u-yardDoor)<1.25) continue;
          K.winS(u,.91,.72,.52,shutter,d/2-.065);
        }
        K.winE(-d*.18,.91,.72,.52,shutter,w/2-.055);
        K.winE(d*.18,.91,.72,.52,shutter,w/2-.055);
        K.arch(yardDoor,d/2-.045,0,office?.52:.73,wood);
        K.block(yardDoor,d/2+.08,.18,office?.88:1.15,.08,.91,office?shutter:wood);
        K.block(yardDoor,d/2+.13,.72,office?.08:1.08,.04,.06,iron);
        K.block(w*.31,-.4,h+.64,.46,.42,.61,stone);
        K.block(w*.31,-.4,h+1.22,.61,.55,.11,roof);
        if(office) {
          K.block(yardDoor,d/2+.09,1.67,.92,.065,.28,mat([57,91,93]));
          for(let i=0;i<4;i++) K.block(yardDoor-.28+i*.18,d/2+.13,1.77,.085,.035,.04,white);
        } else {
          for(const side of [-1,1]) K.block(yardDoor+side*.86,d/2+.08,1.33,.13,.13,.23,gold);
        }
        return;
      }
      K.block(0,0,.05,w-.1,d-.1,2.7,pick(plaster,v,1));
      K.block(0,0,2.75,w+.2,d+.2,.14,concrete);
      K.block(0,0,2.89,w-.2,d-.2,.05,mat([120,126,112],"earth"));
      K.block(0,d/2+.006,.24,w-.18,.09,.18,stone);
      for(let i=0;i<Math.floor(w/1.5);i++) for(let f=0;f<2;f++) {
        const u=-w/2+1+i*1.5, z=.52+f*1.24;
        if(i===0 && !f) continue;
        K.block(u,d/2+.023,z-.04,.76,.08,.78,zinc);
        K.block(u,d/2+.07,z,.62,.034,.65,glass);
        K.block(u,d/2+.092,z,.052,.031,.65,white);
        K.block(u,d/2+.06,z-.07,.82,.16,.075,concrete);
      }
      K.block(-w/2+1,d/2+.05,.05,1.05,.1,1.67,olive);
      K.block(-w/2+1,d/2+.13,1.66,1.6,.62,.12,zinc);
      K.block(-w/2+1,d/2+.22,.06,1.35,.45,.11,concrete);
      K.block(w/2-1.2,-d*.2,2.9,.3,.3,.7,concrete);
    },
    kastelaHangar(K) {
      const {w,d}=K;
      K.block(0,0,.05,w-.2,d-.2,2.2,concrete);
      // arched roof of five facets
      const prof=[[-1,2.2],[-.78,3.1],[-.38,3.6],[.38,3.6],[.78,3.1],[1,2.2]];
      for(let i=1;i<prof.length;i++) {
        const [a,za]=prof[i-1],[b,zb]=prof[i];
        surface(mesh2(K),[K.at(a*w/2,-d/2+.05,za+.05),K.at(b*w/2,-d/2+.05,zb+.05),K.at(b*w/2,d/2-.05,zb+.05),K.at(a*w/2,d/2-.05,za+.05)],zinc);
      }
      K.block(0,d/2-.03,.05,w*.7,.08,2.4,mat([96,108,100]));
      for(let i=1;i<4;i++) K.block(-w*.35+i*w*.175,d/2+.02,.1,.04,.05,2.2,iron);
      K.block(w/2-.5,d/2-.5,.05,.7,.7,1.2,olive);
    },

    // a dry-stone hut (kažun) in the fields
    kazun(K) {
      K.oval(0,0,.05,[[0,.95],[.35,.9],[.7,.74],[1.0,.55],[1.3,.34],[1.55,.12],[1.7,.02]],rubble,10);
      K.block(0,.84,.05,.5,.1,.7,voidInk); K.block(0,.86,.72,.7,.14,.1,stone);
      for(let i=0;i<5;i++) K.block(Math.cos(i*1.26)*.7,Math.sin(i*1.26)*.7,.06,.3,.2,.2,dark);
    },

    // ---- the working land behind the coast ---------------------------------------------------
    // A small tractor, in a different make and colour every time; v%2 adds a trailer.
    tractor(K) {
      const {v,w}=K, body=[mat([196,40,40]),mat([44,112,60]),mat([40,90,170]),mat([220,150,30]),mat([180,184,188])][v%5];
      const tx=v%2?-.55:.35;
      K.block(tx,0,.4,1.5,.8,.45,body);                                  // bonnet
      K.block(tx+.65,0,.85,.7,.7,.9,glass); K.block(tx+.65,0,1.7,.85,.8,.07,body);   // cab
      for(const [u,n,r] of [[tx-.5,.5,.3],[tx-.5,-.5,.3],[tx+.7,.45,.5],[tx+.7,-.45,.5]]) {
        K.block(u,n,.05,r*1.2,.2,r*1.6,iron);
        K.block(u,n+(n>0?.12:-.12),.05+r*.2,r*1.0,.12,r*1.2,mat([40,40,42]));
      }
      K.block(tx+1.0,0,1.0,.1,.1,.5,iron);
      if(v%2) {                                                          // a hay or crate trailer
        K.block(-1.1,0,.55,1.8,1.1,.12,wood);
        for(const n of [-.5,.5]) K.block(-1.1,n,.67,1.8,.08,.5,wood);
        K.block(-1.8,0,.67,.08,1.1,.5,wood);
        for(const [u,n] of [[-1.6,.0],[-.8,.0]]) K.oval(u,n,.67,[[0,.4],[.3,.42],[.6,.3]],mat([214,188,100],"earth"),8);
        for(const n of [-.62,.62]) K.block(-1.3,n,.1,.5,.1,.5,mat([40,40,42]));
      }
    },
    // A stone barn with a hay loft, a big door and a tiled roof.
    kastelaBarn(K) {
      const {w,d,v}=K;
      K.block(0,0,.05,w-.2,d-.2,2.2,pick([rubble,stone,pick(plaster,v,1)],v,1));
      K.gable(0,0,2.25,w+.3,d+.3,.9,roofs[v%4],true,stone);
      K.block(-w*.18,d/2-.08,.05,1.9,.1,1.9,wood);
      for(const u of [-.5,0,.5]) K.block(-w*.18+u,d/2-.02,.1,.04,.05,1.8,mat([96,70,46]));
      K.block(w*.28,d/2-.08,1.7,.7,.1,.6,voidInk);
      for(let i=0;i<4;i++) K.block(-w/2+.6+i*(w-1.2)/3,d/2-.1,1.2+(i%2)*.6,.1,.1,.35,voidInk);
      K.oval(w/2-.6,d/2+.5,.05,[[0,.5],[.35,.54],[.7,.4]],mat([214,188,100],"earth"),8);
    },
    // A polytunnel with tomatoes or lettuce inside.
    greenhouse(K) {
      const {w,d,v}=K, plastic=mat([216,230,224]);
      for(let i=0;i<w;i++) {
        const u=-w/2+i+.5;
        K.block(u,-d/2+.3,.05,.06,.06,.9,iron); K.block(u,d/2-.3,.05,.06,.06,.9,iron);
        K.block(u,0,.9,.06,d-.4,.06,iron);
      }
      K.block(0,d/2-.3,.1,w-.2,.04,.85,plastic); K.block(0,0,.98,w-.2,d-.4,.05,plastic);
      K.block(0,-d/2+.3,.1,w-.2,.04,.85,plastic);
      for(let r=0;r<3;r++) K.block(0,-d/2+.9+r*(d-1.8)/2,.08,w-.5,.25,.5+(v%2)*.2,foliage[(r+v)%3]);
      K.block(w/2-.4,d/2+.05,.1,.8,.06,.9,mat([180,200,196]));
    },
    // A kitchen garden: beds of different crops, canes, a barrel and a scarecrow. No two alike.
    kastelaGarden(K) {
      const {w,d,v}=K, soil=mat([120,88,62],"earth");
      K.block(0,0,.04,w,d,.05,soil);
      const crops=[foliage[0],foliage[1],mat([188,60,52]),mat([222,176,60]),mat([112,150,70]),mat([150,90,150]),foliage[2]];
      const rows=Math.max(2,Math.floor(d/.9));
      for(let r=0;r<rows;r++) {
        const n=-d/2+.55+r*(d-1)/Math.max(1,rows-1), crop=crops[Math.floor(noise(v,r,8)*crops.length)];
        K.block(0,n,.07,w-1.0,.4,.22+noise(v,r,9)*.2,crop);
        if(noise(v,r,10)>.55) for(let i=0;i<w-1;i+=1.4) { K.block(-w/2+.8+i,n,.05,.05,.05,1.0,wood); K.block(-w/2+.8+i,n,1.0,.3,.04,.04,wood); }
      }
      K.block(w/2-.4,d/2-.35,.05,.5,.5,.6,mat([64,100,140]));                       // rain barrel
      if(v%3===0) { K.block(-w/2+.3,-d/2+.3,.05,.06,.06,1.5,wood); K.block(-w/2+.3,-d/2+.3,1.1,.9,.05,.05,wood);
        K.oval(-w/2+.3,-d/2+.3,1.45,[[0,.2],[.2,.2],[.35,.03]],mat([214,190,120]),6); }   // scarecrow
      if(v%2) K.block(-w/2+.7,d/2-.4,.05,.9,.7,.9,pick(plaster,v,3));              // tool shed
    },
    // Rows of fruit trees; fig, peach, plum, lemon; each orchard its own.
    kastelaOrchard(K) {
      const {w,d,v}=K, leaf=[mat([86,130,72],"grass"),mat([104,142,70],"grass"),mat([58,104,64],"grass")][v%3];
      const fruit=[mat([210,120,50]),mat([200,60,70]),mat([226,200,70]),mat([120,70,110])][v%4];
      for(let j=0;j<Math.floor(d/2);j++) for(let i=0;i<Math.floor(w/2);i++) {
        const u=-w/2+1+i*2, n=-d/2+1+j*2;
        K.block(u,n,.05,.1,.1,.7,wood);
        K.oval(u,n,.55,[[0,.15],[.25,.5],[.65,.52],[1.0,.25],[1.15,.03]],leaf,8);
        if(noise(i,j,v)>.5) K.block(u+.3,n+.3,.8,.12,.12,.12,fruit);
      }
    },
    haybale(K) {
      const {v}=K, straw=mat([218,190,100],"earth");
      for(const [u,n] of [[-.5,-.4],[.5,-.4],[0,.5]].slice(0,2+v%2)) K.oval(u,n,.05,[[0,.5],[.35,.53],[.7,.5],[.72,.02]],straw,10);
      if(v%2) K.block(.1,.15,.05,.8,.6,.5,mat([212,184,96],"earth"));
    },
    henhouse(K) {
      const {w,d,v}=K;
      K.block(0,-.2,.35,w-.4,d-.8,.9,wood); K.gable(0,-.2,1.25,w-.1,d-.6,.4,mat([140,110,80]),false,wood);
      for(const u of [-w/2+.3,w/2-.3]) K.block(u,-.2,.05,.1,.1,.3,wood);
      K.block(0,d/2-.45,.1,.4,.06,.25,voidInk);
      for(let i=0;i<4;i++) { const u=-w/2+.4+i*.55; K.block(u,d/2-.1,.05,.18,.12,.14,pick([white,mat([150,80,50]),mat([60,50,46])],v+i,3)); K.block(u+.07,d/2-.1,.12,.05,.05,.09,red); }
      for(let u=-w/2+.2;u<w/2;u+=.5) K.block(u,d/2-.02,.05,.04,.04,.45,wood);
    },
    sheepPen(K) {
      const {w,d,v}=K;
      for(const [u,n,l,s] of [[0,-d/2+.05,w,.08],[0,d/2-.05,w,.08],[-w/2+.05,0,.08,d],[w/2-.05,0,.08,d]]) { K.block(u,n,.35,l,s,.06,wood); K.block(u,n,.7,l,s,.06,wood); }
      for(let i=0;i<w;i++) K.block(-w/2+.3+i*(w-.6)/Math.max(1,w-1),d/2-.05,.05,.07,.07,.9,wood);
      for(let i=0;i<4+v%3;i++) {
        const u=-w/2+.9+noise(v,i,1)*(w-1.8), n=-d/2+.9+noise(v,i,2)*(d-1.8), c=i%5===4?mat([70,60,56]):mat([238,232,218]);
        K.block(u,n,.12,.5,.3,.3,c); K.block(u+.3,n,.3,.2,.2,.22,mat([60,56,54])); for(const a of [-.15,.15]) for(const b of [-.1,.1]) K.block(u+a,n+b,.04,.05,.05,.12,mat([60,56,54]));
      }
      K.block(-w/2+.8,-d/2+.7,.05,.8,.5,.5,wood);                                   // shelter
    },
    beehives(K) {
      const {v}=K, cols=[mat([226,200,90]),mat([90,130,180]),mat([220,110,90]),mat([240,236,224])];
      for(let i=0;i<3;i++) { const u=-.6+i*.6; K.block(u,0,.25,.45,.5,.5,cols[(v+i)%4]); K.block(u,0,.75,.5,.55,.06,zinc); K.block(u,0,.05,.35,.4,.2,wood); }
    },
    farmWell(K) {
      const {v}=K;
      K.oval(0,0,.05,[[0,.62],[.6,.6],[.7,.52],[.72,.0]],stone,10);
      K.oval(0,0,.68,[[0,.5],[.04,.0]],mat([40,96,110],"adriatic"),8);
      for(const u of [-.55,.55]) K.block(u,0,.7,.08,.08,1.3,wood);
      K.block(0,0,1.95,1.3,.1,.1,wood);
      K.gable(0,0,2.0,1.5,.9,.4,roofs[v%4],false,wood);
    },
    shed(K) {
      const {w,d,v}=K;
      K.block(0,0,.05,w-.2,d-.2,1.5,pick([wood,mat([150,128,96]),pick(plaster,v,1)],v,2));
      K.block(0,0,1.55,w+.2,d+.2,.1,pick([zinc,roofs[0],mat([120,104,88])],v,3));
      K.block(-w*.2,d/2-.08,.05,.8,.1,1.3,mat([92,70,48]));
      for(let i=0;i<5;i++) K.block(w/2-.5,d/2+.02+i*0,.1+i*.2,.8,.1,.15,mat([166,126,80]));   // logs stacked
    },
    pylon(K) {
      for(const [u,n] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]) K.block(u*.8,n*.8,.05,.1,.1,5.5,iron);
      for(let z=.8;z<5.5;z+=1.2) { K.block(0,.4,z,1.1-z*.1,.05,.05,iron); K.block(.4,0,z,.05,1.1-z*.1,.05,iron); }
      for(const z of [5.0,6.4]) K.block(0,0,z,z>6?1.2:2.6,.12,.12,iron);
      for(const u of [-1.3,1.3]) K.block(u,0,4.9,.06,.06,.25,mat([220,220,210]));
      K.block(0,0,5.9,.08,.08,1.2,iron);
    },
    // ---- the airport's own buildings ------------------------------------------------------------
    airportFire(K) {
      const {w,d}=K;
      K.block(0,0,.05,w-.2,d-.2,2.6,mat([226,222,208]));
      K.block(0,0,2.65,w+.2,d+.2,.12,concrete);
      for(let i=0;i<3;i++) { const u=-w/3+i*w/3; K.block(u,d/2-.04,.05,w/3-.6,.08,2.1,red); for(const z of [.8,1.2,1.6]) K.block(u,d/2,z,w/3-.7,.04,.04,white); }
      K.block(w/2-.9,-d*.15,2.7,.8,.8,2.4,mat([226,222,208]));
      K.block(w/2-.9,-d*.15,5.15,1.1,1.1,.1,concrete);
    },
    airportHotel(K) {
      const {w,d,v}=K, wall=pick(plaster,v,1);
      K.block(0,0,.05,w-.2,d-.2,5.6,wall); K.block(0,0,5.65,w+.2,d+.2,.14,concrete);
      for(let f=0;f<4;f++) for(let i=0;i<Math.floor(w/1.4);i++) { const u=-w/2+1+i*1.4; K.block(u,d/2+.02,.9+f*1.25,.7,.07,.8,glass); if(f>0) K.block(u,d/2+.3,.8+f*1.25,1.1,.5,.07,concrete); }
      K.block(0,d/2+.9,.05,3.4,1.8,.1,stone);
      K.block(0,d/2+.9,2.3,3.6,1.9,.12,navy);
      for(const u of [-1.5,1.5]) K.block(u,d/2+1.7,.05,.14,.14,2.3,iron);
      K.block(w/2-1.4,-d/2+.8,5.8,1.5,1.2,.6,wall);
      K.block(-w/4,d/2+.05,4.9,3.5,.06,.55,navy);
    },
    carParkDeck(K) {
      const {w,d,v}=K;
      for(let f=0;f<3;f++) { K.block(0,0,.1+f*1.4,w,d,.14,concrete); K.block(0,d/2-.05,.24+f*1.4,w,.1,.5,mat([150,150,142],"ashlar")); }
      for(const u of [-w/2+.4,0,w/2-.4]) K.block(u,-d/2+.4,.1,.35,.35,4.2,concrete);
      for(let f=0;f<3;f++) for(let i=0;i<Math.floor(w/1.8);i++) if(noise(v+f,i,3)>.3)
        K.block(-w/2+1+i*1.8,d*.05,.28+f*1.4,.9,.5,.4,pick([white,mat([60,70,90]),red,mat([100,100,104]),mat([40,40,44]),mat([36,90,64])],v+i,f));
      K.block(w/2-.7,d/2-.35,4.35,.5,.5,.5,white);
    },
    // a small high-wing aircraft, parked; v picks the colours and the heading
    lightPlane(K) {
      const {v}=K, body=pick([white,mat([240,220,120]),mat([160,190,220]),mat([220,230,230])],v,1), stripe=pick([red,blue,mat([40,130,70])],v,2);
      K.block(0,0,.5,2.2,.4,.4,body); K.block(.85,0,.55,.7,.38,.34,body); K.block(1.25,0,.7,.1,.08,.1,iron);
      K.block(-1.15,0,.85,.45,.06,.5,body); K.block(-1.1,0,.8,.2,.8,.06,body); K.block(-1.12,0,1.2,.05,.05,.25,stripe);
      K.block(.1,0,1.0,.5,2.9,.06,body); K.block(.1,0,.98,.5,2.9,.02,stripe);
      K.block(.2,0,.9,.06,.06,.3,iron);
      K.block(.5,0,.85,.45,.34,.12,glass);
      for(const n of [-.5,.5]) K.block(.35,n,.05,.12,.12,.45,iron);
      K.block(-1.0,0,.05,.12,.1,.42,iron);
    },
    parkedHeli(K) {
      const {v}=K, c=v%2?mat([60,70,60]):mat([236,236,228]);
      K.oval(0,0,.3,[[0,.5],[.4,.55],[.9,.4],[1.1,.05]],c,10,.8);
      K.block(-1.2,0,.55,1.9,.14,.14,c); K.block(-2.1,0,.5,.06,.5,.5,c);
      K.block(.5,0,.7,.3,.5,.3,glass);
      K.block(0,0,1.4,.1,.1,.4,iron); K.block(0,0,1.8,3.8,.08,.03,iron); K.block(0,0,1.8,.08,3.8,.03,iron);
      for(const n of [-.5,.5]) K.block(0,n,.08,1.4,.06,.06,iron);
    },
    radarDome(K) {
      K.block(0,0,.05,.9,.9,3.2,concrete);
      K.oval(0,0,3.2,[[0,.5],[.2,1.1],[.7,1.3],[1.3,.9],[1.7,.0]],white,12);
      K.block(0,.5,.5,.5,.06,.7,voidInk);
    },
    fuelTank(K) {
      const {w,v}=K;
      for(let i=0;i<Math.max(1,Math.floor(w/2.6));i++) { const u=-w/2+1.3+i*2.6; K.oval(u,0,.05,[[0,1.1],[1.8,1.1],[2.0,.9],[2.15,.0]],pick([white,mat([220,224,226]),mat([200,60,50])],v,i),14);
        K.block(u+1.05,0,.05,.12,.12,2.2,iron); }
      K.block(0,K.d/2-.4,.05,w-.4,.2,.06,mat([90,90,86]));
    },
    ilsMast(K) {
      for(let i=0;i<6;i++) { const n=-1.8+i*.72; K.block(0,n,.05,.07,.07,.9+(i%2)*.3,iron); K.block(0,n,.95+(i%2)*.3,.5,.05,.05,white); }
    },
    windsock(K) {
      K.block(0,0,.05,.08,.08,3.2,iron);
      for(let i=0;i<5;i++) K.block(.25+i*.28,0,3.1-i*.05,.28,.2-i*.025,.2-i*.025,i%2?white:mat([232,110,40]));
    },
    flagpole(K) {
      K.block(0,0,.05,.12,.12,5.0,iron);
      for(const [z,m] of [[4.4,red],[4.1,white],[3.8,blue]]) K.block(.5,0,z,1.0,.04,.3,m);
    }
  };
  // the hangar's roof facets are written straight to the mesh
  function mesh2(K) { return K.mesh; }

  // Everything this module draws, for the demolition tables and the checker.
  const kinds={
    pancake:"kastelaHouse kastelaVilla kastelaFlats kastelaConvent kastelaBarracks petrolStation kastelaStation kastelaBarn airportFire airportHotel carParkDeck",
    shell:"kastelaChurch kastelaChapel kastelaCastle kastelaPortico kastelaRosani kastelaHangar",
    topple:"kastelaTower flagpole pylon windsock radarDome ilsMast",
    prop:"kazun tractor haybale henhouse sheepPen beehives farmWell shed lightPlane parkedHeli fuelTank",
    light:"greenhouse kastelaGarden kastelaOrchard"
  };
  return {draw,types:Object.keys(types),kinds};
})();
