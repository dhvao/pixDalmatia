"use strict";

const RegionalArt=(()=>{
  const {box,lathe,surface}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const white=mat([237,234,217]), limestone=mat([205,188,155],"ashlar");
  const pale=mat([230,217,186],"ashlar"), stucco=mat([219,207,179],"stucco");
  const terracotta=mat([186,104,74],"pantile"), roofRed=mat([207,113,81],"pantile");
  const navy=mat([46,75,98]), glass=mat([84,150,163]), glint=mat([154,200,199]);
  const asphalt=mat([79,85,94],"earth"), zinc=mat([134,153,156]), apron=mat([173,180,178],"pavers");
  const iron=mat([68,80,81]), wood=mat([132,96,62]), shutter=mat([75,111,92]);
  const gold=mat([249,193,69]), coral=mat([190,78,64]), azure=mat([71,143,163]), emerald=mat([80,140,108]);
  const paintDigits={0:["111","101","101","101","111"],5:["111","100","111","001","111"],
    2:["111","001","111","100","111"],3:["111","001","111","001","111"],
    S:["111","100","111","001","111"],P:["110","101","110","100","100"],U:["101","101","101","101","111"]};

  function touchups({fill,place,tile}) {
    fill(29,-103,12,6,"k");
    fill(31,-107,3,5,"j");
    place("yardGantry",33,-103,7,4,null);
    for(const px of [33,39]) {
      fill(px,-103,1,1,"c");
      fill(px,-100,1,1,"c");
    }
    place("airportHangar",36,-98,6,3,"h",1);
    place("ferry",34,-107,9,3,null);
    place("bollard",32,-105,1,1,"m");
    const props=[
      ["marketKiosk",7,-6,2,2,"h",1],["marketKiosk",72,-75,2,2,"h",0],
      ["coachShelter",119,-95,5,2,null,0],["wharfStore",88,65,4,2,"h",0],
      ["wharfStore",109,62,4,2,"h",0],["netBasket",116,64,2,1,"m",0],
      ["stonePlanter",48,52,1,1,"m",0],["netBasket",-8,50,2,1,"m",0],
      ["cafe",183,61,3,2,"m",2],["marketKiosk",256,66,2,2,"h",1],
      ["gardenBeds",33,93,3,2,"m",0],["netBasket",39,90,2,1,"m",0],
      ["bench",109,111,2,1,"m",0],["netBasket",106,111,2,1,"m",0],
      ["hvarArsenal",-30,108,6,2,"h",0],["fountain",-32,112,2,2,"c",0],
      ["cafe",-41,108,3,2,"m",2],["flowerStand",-28,111,1,1,"m",0],
      ["wharfStore",-19,119,4,3,"h",0],["lanternPost",-36,124,1,1,"m",0]
    ];
    for(const prop of props) {
      const [,x,y,w,d]=prop;
      let free=true;
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++)
        if(!"pqsvgkbj".includes(tile(i,j))) free=false;
      if(free) place(...prop);
    }
  }

  function both(mesh,pts,material) {
    surface(mesh,pts,material);
    surface(mesh,[...pts].reverse(),material);
  }
  function beam(mesh,a,b,r,material) {
    const dx=b[0]-a[0],dy=b[1]-a[1],size=Math.hypot(dx,dy);
    const side=size>.001?[-dy*r/size,dx*r/size,0]:[r,0,0];
    const face=offset=>[a.map((v,i)=>v-offset[i]),b.map((v,i)=>v-offset[i]),
      b.map((v,i)=>v+offset[i]),a.map((v,i)=>v+offset[i])];
    both(mesh,face(side),material);
    both(mesh,face(size>.001?[0,0,r]:[0,r,0]),material);
  }
  function draw(mesh,{type,x,y,w,d,variant:v}) {
    const cx=x+w/2,cy=y+d/2;
    const block=(u,n,z,l,s,h,m)=>box(mesh,cx+u,cy+n,z,l,s,h,m);
    const oval=(u,n,z,rings,m,sides=12,stretch=1)=>lathe(mesh,cx+u,cy+n,z,rings,sides,m,0,stretch);
    const at=(u,n,z)=>[cx+u,cy+n,z];
    const ridge=(u,n,z,l,s,h,m=terracotta)=>{
      const a=at(u-l/2,n-s/2,z), b=at(u+l/2,n-s/2,z), c=at(u+l/2,n+s/2,z), e=at(u-l/2,n+s/2,z);
      const left=at(u-l/2,n,z+h),right=at(u+l/2,n,z+h);
      surface(mesh,[a,b,right,left],m); surface(mesh,[c,e,left,right],m);
      both(mesh,[a,e,left,left],pale); both(mesh,[b,c,right,right],pale);
    };
    const portal=(u,n,z,r,m=wood)=>{
      block(u,n,z,2*r,.09,r,m);
      for(let i=0;i<14;i++) {
        const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
        const p=(rr,t)=>at(u+rr*Math.cos(t),n,z+r+rr*Math.sin(t));
        both(mesh,[at(u,n,z+r),p(r,a),p(r,b),at(u,n,z+r)],m);
        both(mesh,[p(r,a),p(r+.15,a),p(r+.15,b),p(r,b)],pale);
      }
    };
    switch(type) {
      case "runway": {
        const c=Math.cos(v),s=Math.sin(v), rotated=(u,n,z,l,span,h,m)=>
          box(mesh,cx+u*c-n*s,cy+u*s+n*c,z,l,span,h,m,1,v);
        rotated(0,0,.048,w,d,.047,asphalt);
        rotated(w*.451,0,.097,w*.095,d-.12,.012,apron);
        for(const side of [-1,1]) rotated(0,side*(d*.5-.16),.114,w-.21,.17,.012,white);
        for(let u=-w/2+10;u<w/2-10;u+=2.8) rotated(u,0,.115,1.48,.13,.012,white);
        for(const side of [-1,1]) {
          for(let i=-3;i<=3;i++) if(i!==0) rotated(side*(w/2-1.72),i*.43,.118,1.31,.21,.011,white);
          for(const [i,digit] of [...(side<0?"05":"23")].entries())
            paintDigits[digit].forEach((row,j)=>[...row].forEach((value,k)=>{
              if(value==="1") rotated(side*(w/2-3.48-j*.19),side*(.69-i*.83-k*.18),.123,.191,.182,.010,white);
            }));
          for(let u=5;u<w/2-2;u+=4) rotated(side*u,side*(d*.5+.28),.073,.095,.12,.063,side<0?white:gold);
          for(const n of [-1.67,1.67]) rotated(side*(w/2-8.25),n,.124,1.18,.29,.011,white);
          for(let i=1;i<5;i++) rotated(side*(w/2+i*.74),0,.074,.12,.25,.09,gold);
        }
        return true;
      }
      case "apronGuides":
        for(let z=0;z<3;z++) {
          const a=-w/2+5.5+11*z;
          block(a,0,.062,.065,d-.71,.018,gold);
          block(a,-d*.19,.063,4.4,.06,.014,gold);
          block(a,d*.39,.064,6.0,.058,.014,white);
          block(a-2.95,d*.29,.064,.059,2.5,.014,white);
          block(a+2.95,d*.29,.064,.059,2.5,.014,white);
        }
        return true;
      case "airportTerminal": {
        const front=d/2, back=-d/2+.14;
        block(0,-.10,.05,w-.32,d-.22,.31,limestone);
        block(0,-.16,.35,w-.40,d-.43,3.10,glass);
        for(const z of [.47,1.91,3.31]) block(0,front-.319,z,w-.63,.09,.075,zinc);
        for(let i=0;i<25;i++) {
          const u=-w/2+.53+i*(w-1.03)/24;
          block(u,front-.324,.39,.06,.091,2.93,zinc);
          if(i%4===1) block(u+.42,front-.327,.64,.66,.038,2.53,glint);
        }
        for(const u of [-6.9,.8,7.2]) {
          block(u,front-.25,.30,2.51,.11,1.83,navy);
          for(const dx of [-.71,0,.71]) block(u+dx,front-.168,.34,.65,.072,1.53,glass);
          block(u,front-.128,1.96,2.54,.13,.18,white);
        }
        const sections=[[-w/2-.5,front+1.15,3.81],[-w*.27,front+2.06,4.11],
          [w*.14,front+2.66,4.38],[w/2+.7,front+1.65,4.09]];
        for(let i=1;i<sections.length;i++) {
          const [a,an,z]=sections[i-1],[b,bn,k]=sections[i];
          both(mesh,[at(a,back-.85,z+.36),at(b,back-.85,k+.36),at(b,bn,k),at(a,an,z)],white);
          both(mesh,[at(a,an,z-.22),at(a,an,z),at(b,bn,k),at(b,bn,k-.22)],white);
          for(let f=.10;f<1;f+=.14) {
            const u=a+(b-a)*f, n=an+(bn-an)*f, z0=z+(k-z)*f-.13;
            beam(mesh,at(u,front-.33,z0+.08),at(u,n,z0),.035,zinc);
          }
        }
        for(const u of [-9.8,-3.2,3.4,9.8]) {
          oval(u,front+1.23,.11,[[0,.215],[.27,.185],[1.99,.115]],zinc,10);
          for(const side of [-1,1]) beam(mesh,at(u,front+1.23,1.89),at(u+side*.66,front+1.60,3.94),.105,zinc);
        }
        block(-7.4,front-.10,2.40,3.29,.106,.64,navy);
        for(const [i,ch] of [..."SPU"].entries()) paintDigits[ch].forEach((row,j)=>[...row].forEach((pixel,k)=>{
          if(pixel==="1") block(-8.40+i*.78+k*.125,front-.03,2.86-j*.093,.129,.045,.098,white);
        }));
        return true;
      }
      case "airportFootbridge":
        block(0,0,2.34,w,d,.18,zinc);
        block(0,0,2.52,w-.06,d-.12,1.14,glass);
        for(const side of [-1,1]) for(let i=0;i<d;i++) block(side*(w/2-.03),i-d/2+.5,2.50,.09,.095,1.21,zinc);
        block(0,0,3.66,w+.35,d+.31,.16,white);
        for(const u of [-.9,.9]) for(const n of [-d/2+.36,d/2-.75]) block(u,n,.05,.19,.23,2.34,zinc);
        block(0,d/2-.61,.06,w-.44,1.09,2.29,glass);
        block(0,d/2-.05,.09,1.28,.11,1.43,navy);
        block(0,d/2+.02,1.57,1.52,.14,.105,white);
        return true;
      case "coachShelter":
        for(const u of [-w*.43,0,w*.43]) block(u,-.37,.06,.12,.12,1.93,iron);
        block(0,0,1.93,w,d,.12,navy);
        block(0,d*.47,1.81,w,.08,.12,gold);
        block(-.04,-.32,.62,w-.64,.072,.93,glass);
        return true;
      case "parkingBays":
        for(const u of [-.28,.25]) {
          block(u*w,0,.060,.056,d-.31,.015,white);
          for(const n of [-2,-1,0,1,2])
            block(u*w+1.16,n*.94,.064,2.31,.052,.014,white);
        }
        return true;
      case "yardGantry": {
        const orange=mat([218,140,60]);
        for(const side of [-1,1]) for(const rail of [-1,1]) {
          const u=side*(w/2-.5), n=rail*(d/2-.5);
          block(u,n,.05,.49,.53,.31,iron);
          beam(mesh,at(u,n,.32),at(u-side*.80,rail*.95,5.18),.145,orange);
          beam(mesh,at(u,n,.97),at(u-side*.69,-rail*.92,4.56),.065,orange);
        }
        block(0,0,5.15,w+.52,1.05,.58,orange);
        block(0,.17,5.72,w-.30,.25,.13,iron);
        block(.72,.47,4.69,.95,.76,.51,navy);
        block(.72,.29,1.99,.047,.049,2.71,iron);
        block(.72,.29,1.92,.34,.18,.16,orange);
        return true;
      }
      case "airportTower":
        block(0,0,.06,w-.66,d-.66,3.85,limestone);
        block(0,0,3.92,w-.32,d-.38,.24,white);
        block(0,0,4.16,w-.20,d-.20,.87,glass);
        for(const side of [-1,1]) for(const u of [-1.30,-.45,.45,1.30]) {
          block(u,side*1.39,4.16,.065,.07,.89,navy);
          block(side*1.39,u,4.16,.07,.063,.89,navy);
        }
        block(0,0,5.04,w+.08,d+.08,.16,white);
        block(.63,-.36,5.22,.055,.057,1.05,iron);
        block(.63,-.36,6.26,.095,.096,.105,coral);
        return true;
      case "airportHangar":
        block(0,0,.07,w-.10,d-.10,2.20,stucco);
        block(0,d/2-.005,.16,w-.78,.13,1.66,v?coral:navy);
        for(let i=0;i<w-.7;i++) block(i-w/2+.5,d/2+.068,.17,.058,.051,1.56,zinc);
        ridge(0,0,2.27,w+.16,d+.16,.62,zinc);
        return true;
      case "airportFence":
        for(let i=0;i<w;i++) {
          block(i-w/2+.5,0,.056,.071,.076,.94,zinc);
          if(i<w-1) beam(mesh,at(i-w/2+.5,0,.22),at(i-w/2+1.5,0,.87),.016,zinc);
        }
        for(const z of [.23,.51,.86]) block(0,0,z,w-.91,.036,.036,iron);
        return true;
      case "parkedJet":
        plane(mesh,cx,cy,v);
        return true;
      case "baggageTrain":
        block(-1.31,0,.12,.80,.74,.26,gold);
        block(-1.30,0,.39,.68,.64,.48,glass);
        block(-1.30,0,.87,.73,.70,.077,gold);
        for(const u of [-1.46,-1.06,-.04,1.06]) for(const side of [-1,1])
          block(u,side*.31,.07,.20,.15,.16,iron);
        for(const u of [-.04,1.06]) {
          block(u,0,.16,.95,.72,.18,zinc);
          block(u,0,.33,.83,.66,.49,u<0?azure:stucco);
        }
        block(.11,0,.16,2.55,.065,.05,iron);
        return true;
      case "stoneParish":
        block(.16,0,.06,w-.52,d-.10,2.31,limestone);
        ridge(.16,0,2.39,w-.32,d+.13,.81,v?roofRed:terracotta);
        portal(.18,d/2+.012,.11,.48,shutter);
        block(.19,d/2+.026,1.74,.32,.071,.29,navy);
        block(-w*.34,-.31,.06,.94,.91,3.40,limestone);
        portal(-w*.34,.19,2.59,.26,navy);
        ridge(-w*.34,-.31,3.45,1.07,1.03,.50,terracotta);
        block(-w*.34,-.31,3.90,.063,.061,.33,iron);
        block(-w*.34,-.31,4.07,.25,.065,.058,iron);
        return true;
      case "kastilac":
        for(const u of [-w/2+.23,w/2-.23]) block(u,0,.04,.45,d,1.96,limestone);
        block(0,d/2-.25,.04,w,.49,1.84,limestone);
        for(const u of [-2.48,2.14]) block(u,-d/2+.19,.04,2.61,.40,2.15,limestone);
        block(-w*.34,1.41,.05,.99,.89,2.88,pale);
        ridge(-w*.34,1.41,2.93,1.23,1.13,.55,terracotta);
        for(const u of [-3.65,-1.9,1.9,3.65]) block(u,d/2+.027,1.10,.18,.07,.39,navy);
        return true;
      case "vitturi":
        block(0,0,.06,w-.24,d-.18,3.20,limestone);
        for(const u of [-w*.34,w*.34]) {
          block(u,d*.24,.07,1.33,1.42,3.77,pale);
          ridge(u,d*.24,3.85,1.49,1.54,.48,terracotta);
        }
        portal(0,d/2-.06,.09,.54,wood);
        for(const u of [-1.63,-.70,.70,1.63]) {
          block(u,d/2+.04,1.96,.42,.075,.72,shutter);
          block(u,d/2+.065,1.93,.56,.16,.10,pale);
        }
        ridge(0,-.26,3.29,w-.41,d-.52,.77,roofRed);
        return true;
      case "cambiTower":
        oval(0,0,.05,[[0,.92],[.19,.96],[2.34,.79],[2.54,.91]],limestone);
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4;
          block(.77*Math.cos(a),.77*Math.sin(a),2.54,.27,.28,.24,pale);
        }
        return true;
      case "salonaArena":
        for(let i=0;i<36;i++) {
          const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
          if(i>=6 && i<=10) continue;
          const p=(r,t,z)=>at(Math.cos(t)*(w/2-.38)*r,Math.sin(t)*(d/2-.24)*r,z);
          const h=.46+.50*World.noise(i,11);
          both(mesh,[p(1,a,.075),p(1,b,.075),p(1,b,h),p(1,a,h)],limestone);
          both(mesh,[p(1,a,h),p(1,b,h),p(.78,b,h),p(.78,a,h)],pale);
          both(mesh,[p(.78,a,.075),p(.78,b,.075),p(.78,b,h),p(.78,a,h)],pale);
        }
        return true;
      case "dryStoneWall":
        for(let i=0;i<w*2;i++) block(i*.48-w/2+.26,0,.06,.47,.36,.43+World.noise(i,w)*.29,limestone);
        return true;
      case "marketKiosk":
        block(0,0,.056,w-.19,d-.14,1.44,v?stucco:emerald);
        block(0,d/2-.065,.68,w-.63,.077,.54,navy);
        block(0,d/2+.048,.62,w-.51,.22,.09,wood);
        for(let i=0;i<6;i++) block((i-2.5)*w*.155,d/2+.21,1.32,w*.153,.53,.065,i%2?white:coral);
        block(0,-.10,1.44,w+.10,d-.16,.11,zinc);
        return true;
      case "wharfStore":
      case "hvarArsenal":
        block(0,0,.06,w-.18,d-.13,type==="hvarArsenal"?3.06:2.12,limestone);
        portal(0,d/2-.01,.10,type==="hvarArsenal"?.86:.63,wood);
        if(type==="hvarArsenal") for(const u of [-1.55,0,1.55])
          block(u,d/2+.015,2.25,.48,.093,.58,shutter);
        for(const u of [-w*.32,w*.32]) block(u,d/2+.036,.44,.27,.07,.53,navy);
        ridge(0,0,type==="hvarArsenal"?3.15:2.21,w+.12,d+.13,.84,terracotta);
        return true;
      default: return false;
    }
  }

  function plane(mesh,x,y,angle) {
    const c=Math.cos(angle),s=Math.sin(angle), at=([u,n,z])=>[x+u*c-n*s,y+u*s+n*c,z];
    const panel=(points,m)=>both(mesh,points.map(at),m);
    const block=(u,n,z,l,d,h,m)=>box(mesh,...at([u,n,z]),l,d,h,m,1,angle);
    function body(rings,n,center,material) {
      const ring=([u,r],i)=>{
        const a=i*Math.PI/6;
        return [u,n+r*Math.cos(a),center+r*Math.sin(a)];
      };
      for(let j=1;j<rings.length;j++) for(let i=0;i<12;i++)
        panel([ring(rings[j-1],i),ring(rings[j],i),ring(rings[j],i+1),ring(rings[j-1],i+1)],material);
    }
    body([[-4.75,.075],[-3.95,.27],[-2.90,.59],[2.76,.61],[3.72,.46],[4.49,.058]],0,1.18,white);
    for(const side of [-1,1]) {
      panel([[1.09,side*.47,1.30],[-1.19,side*.47,1.29],[-2.34,side*3.20,1.14],[-1.79,side*3.31,1.14]],zinc);
      panel([[-1.79,side*3.31,1.14],[-2.34,side*3.20,1.14],[-2.46,side*3.24,1.70],[-2.03,side*3.34,1.77]],azure);
      panel([[-3.00,side*.26,1.47],[-4.29,side*.26,1.44],[-4.59,side*1.41,1.43],[-4.03,side*1.39,1.44]],white);
      body([[-.77,.25],[-.57,.34],[.38,.34],[.61,.22]],side*1.49,.92,azure);
      body([[.60,.225],[.64,.195]],side*1.49,.92,navy);
      for(let i=0;i<13;i++) block(-2.45+i*.435,side*.587,1.27,.135,.045,.12,navy);
      block(3.38,side*.468,1.37,.41,.077,.18,navy);
      block(-.76,side*.45,.09,.41,.25,.39,iron);
    }
    panel([[-4.57,0,1.27],[-2.52,0,1.61],[-3.62,0,3.14],[-4.28,0,3.24]],azure);
    panel([[-3.55,.006,2.21],[-3.83,.006,2.67],[-4.50,.006,2.47],[-4.47,.006,2.13]],coral);
    block(3.02,0,.09,.22,.21,.51,iron);
  }
  return {draw,touchups};
})();
