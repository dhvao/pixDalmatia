"use strict";

// Small things that make a street look lived in: Mediterranean planting, bins,
// scooters, parked cars in courtyard lots, basketball courts, a five-a-side cage,
// playgrounds, cats and gulls. There are no people.
//
//   draw(mesh,o)          returns true for the prop types listed in `types`.
//   amenities(api,plots)  adds courts, lots, playgrounds and planting around the
//                         buildings EastSplit.plots placed.
//   scatter(api,area)     sprinkles cats, gulls, bins and plants over an area.
//   seal(api,start)       turns any walkable pocket that cannot be reached from
//                         the start into unwalkable grass ("i"). Run it last.
const Details=(()=>{
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const ink=mat([45,54,56]), metal=mat([84,90,90]), white=mat([238,236,226]), timber=mat([128,92,62]);
  const cypressGreen=mat([52,90,66]), leaf=[mat([88,134,88]),mat([110,150,92]),mat([72,118,84])];
  const blossom=[mat([232,120,160]),mat([244,236,236]),mat([214,64,82]),mat([236,170,190])];
  const agaveBlue=mat([118,150,136]), asphalt=mat([86,92,94],"earth"), lines=mat([232,230,214]);
  const binColours=[mat([62,122,76]),mat([58,96,150]),mat([226,180,52]),mat([120,124,126])];
  const catColours=[mat([214,132,62]),mat([40,40,44]),mat([150,146,138]),mat([236,232,222]),mat([120,96,74])];
  const gullWhite=mat([238,238,232]), gullGrey=mat([160,168,172]), beak=mat([232,186,64]);
  const scooterColours=[mat([170,206,198]),mat([200,60,54]),mat([236,226,196]),mat([60,80,110])];
  const courtColours=[[mat([196,104,70]),mat([84,128,110])],[mat([70,110,140]),mat([196,104,70])],[mat([88,134,96]),mat([214,206,180])]];

  function cat(mesh,cx,cy,z,v) {
    const c=catColours[v%catColours.length], a=(v%4)*Math.PI/2+.4, s=Math.sin(a), k=Math.cos(a);
    const at=(u,n)=>[cx+u*k-n*s,cy+u*s+n*k];
    const part=(u,n,h,l,w,t,m=c)=>{ const [px,py]=at(u,n); box(mesh,px,py,z+h,l,w,t,m,1,a); };
    if(v%3===0) {
      // Sitting upright.
      part(0,0,0,.2,.16,.22); part(.04,0,.22,.13,.13,.12);
      part(.06,-.04,.34,.03,.03,.05); part(.06,.04,.34,.03,.03,.05);
      part(-.12,.06,0,.16,.03,.03);
    } else {
      // Curled or stretched out on the warm stone.
      part(0,0,0,.34,.15,.12); part(.2,0,.04,.12,.12,.12);
      part(.24,-.04,.16,.03,.03,.05); part(.24,.04,.16,.03,.03,.05);
      part(-.24,.03,.02,.18,.03,.03);
    }
  }
  function gull(mesh,cx,cy,z,v) {
    const a=(v%5)*1.2, s=Math.sin(a), k=Math.cos(a);
    const part=(u,n,h,l,w,t,m)=>box(mesh,cx+u*k-n*s,cy+u*s+n*k,z+h,l,w,t,m,1,a);
    part(0,0,.12,.36,.16,.16,gullWhite); part(-.06,0,.2,.26,.18,.07,gullGrey);
    part(.2,0,.24,.11,.1,.11,gullWhite); part(.28,0,.26,.08,.03,.03,beak);
    part(-.22,0,.18,.12,.08,.04,ink);
    for(const n of [-.04,.04]) part(0,n,0,.02,.02,.12,beak);
  }
  function oleander(mesh,cx,cy,v) {
    lathe(mesh,cx,cy,.05,[[0,.18],[.4,.46],[1.0,.5],[1.4,.26],[1.5,.05]],8,leaf[v%3]);
    for(let i=0;i<7;i++) {
      const a=i*.9+v, r=.3+.15*noise(v,i,2);
      box(mesh,cx+Math.cos(a)*r,cy+Math.sin(a)*r,.75+noise(v,i,3)*.6,.12,.12,.1,blossom[v%blossom.length]);
    }
  }
  function cypress(mesh,cx,cy,v) {
    const h=3.6+(v%5)*.35;
    lathe(mesh,cx,cy,.05,[[0,.1],[.4,.08]],6,timber);
    lathe(mesh,cx,cy,.35,[[0,.2],[h*.2,.36],[h*.55,.32],[h*.85,.16],[h,.03]],8,cypressGreen);
  }
  function agave(mesh,cx,cy,v) {
    for(let i=0;i<9;i++) {
      const a=i*Math.PI*2/9+v, lean=.18+.1*(i%3);
      const p=(r,z)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r,z];
      const q=(r,z,o)=>[cx+Math.cos(a+o)*r,cy+Math.sin(a+o)*r,z];
      surface(mesh,[q(.05,.08,-.25),q(.05,.08,.25),p(lean+.3,.55),p(lean+.3,.55)],agaveBlue);
      surface(mesh,[q(.05,.08,.25),q(.05,.08,-.25),p(lean+.3,.55),p(lean+.3,.55)],agaveBlue);
    }
    lathe(mesh,cx,cy,.03,[[0,.28],[.08,.28]],8,mat([180,150,110],"earth"));
  }
  function bins(mesh,x,y,w,v) {
    for(let i=0;i<w;i++) {
      const c=binColours[(i+v)%binColours.length], bx=x+.5+i, by=y+.5;
      box(mesh,bx,by,.05,.82,.72,.82,c);
      box(mesh,bx,by-.04,.87,.86,.72,.08,c,1.1);
      for(const s of [-.3,.3]) box(mesh,bx+s,by+.3,.02,.1,.1,.08,ink);
    }
  }
  function scooter(mesh,cx,cy,v) {
    const c=scooterColours[v%scooterColours.length], a=v%2?.5:-.6;
    const part=(u,h,l,w,t,m)=>box(mesh,cx+u*Math.cos(a),cy+u*Math.sin(a),h,l,w,t,m,1,a);
    for(const u of [-.32,.3]) part(u,.05,.2,.08,.2,ink);
    part(-.12,.17,.42,.24,.28,c); part(-.18,.45,.3,.2,.08,ink);
    part(.26,.18,.1,.22,.5,c); part(.27,.66,.04,.4,.04,metal);
  }
  function basketCourt(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, [ground,zone]=courtColours[v%courtColours.length];
    box(mesh,cx,cy,.05,w-.2,d-.2,.04,ground);
    box(mesh,cx,cy,.09,.06,d-.6,.008,lines);
    for(const s of [-1,1]) {
      box(mesh,cx+s*(w/2-1.1),cy,.09,1.5,1.4,.008,zone);
      box(mesh,cx+s*(w/2-.45),cy,.05,.16,.16,2.5,metal);
      box(mesh,cx+s*(w/2-.65),cy,2.25,.05,.9,.6,white);
      box(mesh,cx+s*(w/2-.85),cy,2.15,.3,.3,.03,mat([216,96,50]));
    }
    lathe(mesh,cx,cy,.09,[[0,.75],[.008,.75]],14,lines);
  }
  function footCage(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, turf=mat([74,140,84],"grass");
    box(mesh,cx,cy,.05,w-.2,d-.2,.04,turf);
    box(mesh,cx,cy,.09,.06,d-.6,.008,lines);
    for(const s of [-1,1]) {
      box(mesh,cx+s*(w/2-.4),cy,.09,.05,1.6,.9,white);
      box(mesh,cx+s*(w/2-.4),cy-.8,.09,.3,.05,.9,white);
    }
    for(const [u,n] of [[-1,-1],[1,-1],[-1,1],[1,1]]) box(mesh,cx+u*(w/2-.15),cy+n*(d/2-.15),.05,.1,.1,2.6,metal);
    box(mesh,cx,cy-d/2+.15,2.6,w-.3,.05,.05,metal);
    box(mesh,cx,cy+d/2-.15,2.6,w-.3,.05,.05,metal);
    box(mesh,cx-w/2+.15,cy,2.6,.05,d-.3,.05,metal);
    box(mesh,cx+w/2-.15,cy,2.6,.05,d-.3,.05,metal);
    box(mesh,cx,cy+d/2-.15,.05,w-.3,.04,.9,mat([90,110,100]));
  }
  function playground(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2, red=mat([206,74,58]), yellow=mat([232,190,64]);
    box(mesh,cx,cy,.05,w-.2,d-.2,.03,mat([214,190,140],"earth"));
    // Swings.
    for(const u of [-1.1,.3]) box(mesh,cx+u,cy-.3,.05,.08,.08,1.6,metal);
    box(mesh,cx-.4,cy-.3,1.6,1.6,.08,.08,metal);
    for(const u of [-.8,0]) { box(mesh,cx+u,cy-.3,.9,.02,.02,.7,metal); box(mesh,cx+u,cy-.3,.45,.3,.14,.05,red); }
    // Slide.
    box(mesh,cx+1.0,cy+.2,.05,.6,.6,1.0,yellow);
    box(mesh,cx+1.0,cy+.2,1.05,.7,.7,.08,red);
    const p=(u,n,z)=>[cx+u,cy+n,z];
    surface(mesh,[p(.7,.5,1.05),p(1.3,.5,1.05),p(1.3,1.4,.15),p(.7,1.4,.15)],mat([90,150,190]));
    box(mesh,cx-1.0,cy+.5,.05,.9,.6,.18,timber);
  }
  function parkingLot(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2;
    box(mesh,cx,cy,.05,w-.1,d-.1,.035,asphalt);
    for(let i=0;i<=w;i+=2) box(mesh,x+i+.05,cy-d/2+.9,.087,.06,1.6,.006,lines);
    if(d>3) for(let i=0;i<=w;i+=2) box(mesh,x+i+.05,cy+d/2-.9,.087,.06,1.6,.006,lines);
  }
  function stoneWall(mesh,o) {
    const {x,y,w,d}=o, horizontal=w>=d, n=Math.max(w,d)*2;
    for(let i=0;i<n;i++) {
      const u=(i+.5)/2, h=.45+noise(x+i,y,9)*.25;
      if(horizontal) box(mesh,x+u,y+.5,.05,.5,.42,h,mat([196,186,160],"ashlar"));
      else box(mesh,x+.5,y+u,.05,.42,.5,h,mat([196,186,160],"ashlar"));
    }
  }

  const types={
    cat:(m,o)=>cat(m,o.x+.5,o.y+.5,.05+(o.variant>=100?.9:0),o.variant%100),
    gull:(m,o)=>gull(m,o.x+.5,o.y+.5,.05+(o.variant>=100?.9:0),o.variant%100),
    oleander:(m,o)=>oleander(m,o.x+.5,o.y+.5,o.variant),
    cypress:(m,o)=>cypress(m,o.x+.5,o.y+.5,o.variant),
    agave:(m,o)=>agave(m,o.x+.5,o.y+.5,o.variant),
    bins:(m,o)=>bins(m,o.x,o.y,o.w,o.variant),
    fireHydrant:(m,o)=>{
      const [dx,dy]=[[1,0],[-1,0],[0,1],[0,-1]][o.variant];
      const x=o.x+.5+dx*.20, y=o.y+.5+dy*.20;
      const red=mat([191,41,31]), cap=mat([237,130,46]);
      lathe(m,x,y,.02,[[0,.18],[.10,.18],[.12,.12],[.53,.12],[.56,.16],[.62,.16],[.70,.07]],8,red);
      box(m,x,y,.29,.46,.15,.16,red);
      box(m,x+.21,y,.31,.07,.13,.12,cap);
      box(m,x-.21,y,.31,.07,.13,.12,cap);
      box(m,x,y,.7,.12,.12,.06,cap);
    },
    scooter:(m,o)=>scooter(m,o.x+.5,o.y+.5,o.variant),
    basketCourt, footCage, playground, parkingLot, stoneWall
  };
  function draw(mesh,o) {
    const art=types[o.type];
    if(!art) return false;
    art(mesh,o);
    return true;
  }

  // Footprints are integers, and every solid prop leaves the tiles around it open.
  function open(tile,x,y,w,d,codes="pg") {
    for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!codes.includes(tile(i,j))) return false;
    return true;
  }
  // Courtyards between the new blocks: each building gets something in front
  // of it, chosen by what the district has room for.
  const outside=(x,y,avoid)=>!avoid.some(([l,t,r,b])=>x>=l-10 && x<r && y>=t-8 && y<b);
  function amenities({fill,place,tile},plots,avoid=[]) {
    for(const [index,b] of plots.entries()) {
      if(!outside(b.x,b.y+b.d,avoid) || !outside(b.x+b.w,b.y,avoid)) continue;
      const n=noise(b.x,b.y,501), front=b.y+b.d+1, left=b.x;
      const big=b.type==="galleryBlock" || b.type==="pointTower" || b.type==="steppedSlab";
      if(big && n<.22 && open(tile,left,front,8,6)) {
        place("basketCourt",left+1,front+1,7,4,null,index);
        fill(left+1,front+2,1,2,"m"); fill(left+7,front+2,1,2,"m");
      } else if(big && n<.32 && open(tile,left,front,9,7)) {
        place("footCage",left+1,front+1,8,5,null,index);
        for(const [u,k] of [[1,1],[8,1],[1,5],[8,5]]) fill(left+u,front+k,1,1,"m");
      } else if(big && n<.55 && open(tile,left,front,b.w,5)) {
        // A courtyard car park with a row of bays.
        const w=Math.min(b.w-1,10)-((Math.min(b.w-1,10))%2);
        place("parkingLot",left+1,front+1,w,3,null);
        for(let i=0;i<w;i+=2) if(noise(left+i,front,511)>.35)
          place("parkedCar",left+1+i,front+1,1,2,"m",Math.floor(noise(left+i,front,513)*20));
      } else if(big && n<.7 && open(tile,left,front,5,4)) {
        place("playground",left+1,front+1,4,3,"m",index);
      } else if(open(tile,left,front,3,2)) {
        if(n<.85) place("bins",left+1,front,2,1,"m",index);
        else place("scooter",left+1,front,1,1,"m",index);
      }
      // Planting at the building's east corner.
      const ex=b.x+b.w+1, ey=b.y+Math.floor(b.d/2);
      if(open(tile,ex-1,ey-1,3,3)) {
        const k=noise(ex,ey,521);
        if(k<.3) place("cypress",ex,ey,1,1,"t",index);
        else if(k<.6) place("oleander",ex,ey,1,1,"t",index);
        else if(k<.75) place("agave",ex,ey,1,1,"m",index);
        else if(k<.9) place("pine",ex,ey,1,1,"t",index%7);
      }
      if(noise(b.x,b.y,531)>.7 && open(tile,b.x-1,b.y+b.d,1,1,"pgvq")) place("cat",b.x-1,b.y+b.d,1,1,null,index%60);
    }
  }
  // Light planting and animals over open ground. `area` = [west,north,east,south).
  function scatter({place,tile},[west,north,east,south],seed=0,density=1,avoid=[]) {
    for(let y=north;y<south;y+=2) for(let x=west;x<east;x+=2) {
      const n=noise(x,y,600+seed);
      if(n>.04*density || avoid.some(([l,t,r,b])=>x>=l-2 && x<r && y>=t-2 && y<b)) continue;
      const px=x+Math.floor(noise(y,x,601)*2), py=y+Math.floor(noise(x,y,602)*2), k=noise(px,py,603);
      const t=tile(px,py);
      if(t==="g" && open(tile,px-1,py-1,3,3,"gpvb")) place(k<.4?"cypress":k<.8?"oleander":"agave",px,py,1,1,k<.8?"t":"m",Math.floor(k*50));
      else if((t==="p" || t==="q" || t==="v") && k<.5) place("cat",px,py,1,1,null,Math.floor(k*97));
      else if((t==="k" || t==="j" || t==="e" || t==="a") && k<.8) place("gull",px,py,1,1,null,Math.floor(k*97));
    }
  }
  function groves({tile,place},[west,north,east,south],spacing,seed,eligible) {
    for(let y=north;y<south;y+=spacing) for(let x=west;x<east;x+=spacing) {
      const u=x+Math.floor(World.noise(x,y,seed)*spacing);
      const v=y+Math.floor(World.noise(x,y,seed+1)*spacing);
      const cover=World.noise(Math.floor(u/24),Math.floor(v/18),seed+2);
      const chance=World.noise(u,v,seed+3);
      if(chance>.31+cover*.52 || !eligible(u,v) || !open(tile,u-1,v-1,3,3,"g")) continue;
      const type=chance<.30?"pine":chance<.50?"olive":chance<.65?"cypress":"tamarisk";
      place(type,u,v,1,1,"t",Math.floor(cover*23));
    }
  }
  // Remove walkable pockets that the flood fill from `start` never reaches, so
  // a packed block can never leave an unreachable lawn behind.
  function seal({fill,tile},{west,north,width,height},start,walkable="pskqjgaborve") {
    const seen=new Uint8Array(width*height), stack=[[start.x,start.y]];
    const id=(x,y)=>(y-north)*width+(x-west);
    seen[id(start.x,start.y)]=1;
    while(stack.length) {
      const [x,y]=stack.pop();
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx=x+dx, ny=y+dy;
        if(nx<west || ny<north || nx>=west+width || ny>=north+height) continue;
        if(seen[id(nx,ny)] || !walkable.includes(tile(nx,ny))) continue;
        seen[id(nx,ny)]=1; stack.push([nx,ny]);
      }
    }
    let sealed=0;
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;x++)
      if(!seen[id(x,y)] && walkable.includes(tile(x,y))) { fill(x,y,1,1,"i"); sealed++; }
    return sealed;
  }
  return {draw,amenities,scatter,groves,seal,types:Object.keys(types)};
})();
