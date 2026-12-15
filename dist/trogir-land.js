"use strict";

// The land behind Trogir: the mainland suburb along the road north from the
// roundabout, then vineyards, olive groves, farmsteads, hamlets and a cemetery
// out to the road for Divulje and the airport. It runs after Trogir.build and
// writes into the empty meadow of the Kaštela hinterland; everything it places
// is a plain object, so each can be knocked down.
const TrogirLand=(()=>{
  const {noise}=World;
  const sites=[];
  const X_WEST=-1010, X_EAST=-700, Y_NORTH=-298, Y_SOUTH=-134;
  const AVENUE=-855, STEP=18;

  function build({fill,place,tile,objects}) {
    // The old scatter of lone trees goes: the fields below plant their own.
    const lone=new Set(["pine","olive","cypress","tamarisk","oleander","agave","forest","poplar","willow"]);
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      if(lone.has(o.type) && o.x<-722 && o.x>X_WEST-30 && o.y<Y_SOUTH+6 && o.y>Y_NORTH) { objects.splice(i,1); for(let j=0;j<o.d;j++) for(let k=0;k<o.w;k++) if("tm".includes(tile(o.x+k,o.y+j))) fill(o.x+k,o.y+j,1,1,"g"); }
    }
    const used=new Set(), K=(x,y)=>y*4000+x;
    const mark=(x,y,w,d)=>{ for(let j=0;j<d;j++) for(let i=0;i<w;i++) used.add(K(x+i,y+j)); };
    for(const o of objects) if(o.x<X_EAST && o.x+o.w>X_WEST && o.y<Y_SOUTH+2 && o.y+o.d>Y_NORTH) mark(o.x,o.y,o.w,o.d);
    const edge=new Map();
    for(let y=Y_NORTH-8;y<=Y_SOUTH+4;y++) { let e=-694; for(let x=-900;x<-690;x++) if(!"gbevt".includes(tile(x,y))) { e=x-4; break; } edge.set(y,e); }
    const eastLimit=y=>edge.get(y) ?? -694;
    const open=(x,y,w,d,codes="g",pad=0)=>{
      for(let j=-pad;j<d+pad;j++) for(let i=-pad;i<w+pad;i++) if(!codes.includes(tile(x+i,y+j)) || used.has(K(x+i,y+j))) return false;
      return true;
    };
    const put=(type,x,y,w,d,code,variant)=>{ place(type,x,y,w,d,code,variant); mark(x,y,w,d); };
    const rnd=(x,y,s)=>noise(x,y,s);
    const stats={houses:0,fields:0,farms:0};

    // ---- streets -------------------------------------------------------------------
    // An organic network: streets of uneven spacing that wander as they go, some stopping
    // short as cul-de-sacs, a few diagonals between them. Houses then line whatever street
    // is nearest, so there are no blocks at all, only frontages.
    const xs=[]; for(let k=-8;k<=5;k++) xs.push(AVENUE+k*STEP);              // nominal columns (fields and hamlets key off these)
    const ys=[]; for(let k=0;k<5;k++) ys.push(Y_SOUTH-k*STEP);
    const road=(x,y,w,d)=>{ for(let j=0;j<d;j++) for(let i=0;i<w;i++) { const c=tile(x+i,y+j); if("gbev".includes(c)) { fill(x+i,y+j,1,1,"r"); used.add(K(x+i,y+j)); } } };
    const verge=(x,y,w,d)=>{ for(let j=0;j<d;j++) for(let i=0;i<w;i++) if("gb".includes(tile(x+i,y+j))) { fill(x+i,y+j,1,1,"v"); used.add(K(x+i,y+j)); } };
    const smooth=t=>t*t*(3-2*t);
    const wander=(seed,t,scale=14)=>{ const a=Math.floor(t/scale), f=smooth(t/scale-a); return (rnd(a,seed,950)*(1-f)+rnd(a+1,seed,950)*f-.5)*2; };
    const lines=[];                                                    // polylines of [x,y]
    const hLimit=y=>Math.min(eastLimit(y)-2,AVENUE+5*STEP);
    // streets running east-west: five or six of them, unevenly spaced
    let yy=Y_SOUTH-8;
    for(let j=0;yy>Y_SOUTH-100 && j<7;j++) {
      const A=5+rnd(j,1,951)*3, x0=X_WEST+8+(j>1 && rnd(j,2,952)<.5?Math.floor(rnd(j,3,953)*70):0);
      const pts=[];
      for(let x=x0;x<=hLimit(yy);x+=3) { const y=Math.round(yy+A*wander(10+j,x,17)); if(x>hLimit(y)) break; pts.push([x,y]); }
      if(pts.length>4) lines.push({pts,main:j<2});
      yy-=17+Math.floor(rnd(j,4,954)*16);
    }
    // streets running north-south at uneven gaps either side of the avenue
    const colX=[AVENUE];
    for(let x=AVENUE-14-Math.floor(rnd(1,1,955)*9);x>X_WEST+8;x-=14+Math.floor(rnd(x,1,955)*11)) colX.push(x);
    for(let x=AVENUE+15+Math.floor(rnd(2,1,956)*9);x<AVENUE+5*STEP;x+=14+Math.floor(rnd(x,2,956)*11)) colX.push(x);
    colX.forEach((x0,k)=>{
      if(x0===AVENUE) return;
      const topY=Y_SOUTH-30-Math.floor(rnd(k,5,957)*66), pts=[];
      for(let y=Y_SOUTH-2;y>=topY;y-=3) { const x=Math.round(x0+5*wander(30+k,y,16)); if(x>eastLimit(y)-2) break; pts.push([x,y]); }
      if(pts.length>4) lines.push({pts,main:false});
    });
    // diagonals: slanting cut-throughs and a couple of lanes that bend
    const diag=(x0,y0,x1,y1,bend)=>{
      const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))/3, pts=[];
      for(let i=0;i<=n;i++) { const t=i/n; pts.push([Math.round(x0+(x1-x0)*t+bend*Math.sin(t*Math.PI)),Math.round(y0+(y1-y0)*t)]); }
      lines.push({pts,main:false});
    };
    diag(AVENUE-110,Y_SOUTH-12,AVENUE-70,Y_SOUTH-70,6);
    diag(AVENUE-52,Y_SOUTH-20,AVENUE-20,Y_SOUTH-62,-5);
    diag(AVENUE+18,Y_SOUTH-14,AVENUE+60,Y_SOUTH-72,7);
    diag(AVENUE+66,Y_SOUTH-20,AVENUE+34,Y_SOUTH-58,-4);
    // lay them: verges first so a road never gets a kerb across it
    const stroke=(pts,r,fn)=>{
      for(let i=1;i<pts.length;i++) {
        const [a,b]=pts[i-1], [c,d]=pts[i], n=Math.max(1,Math.max(Math.abs(c-a),Math.abs(d-b)));
        for(let t=0;t<=n;t++) {
          const px=a+(c-a)*t/n, py=b+(d-b)*t/n;
          for(let j=-Math.ceil(r);j<=Math.ceil(r);j++) for(let i2=-Math.ceil(r);i2<=Math.ceil(r);i2++) {
            const x=Math.floor(px)+i2, y=Math.floor(py)+j;
            if(Math.hypot(x+.5-px,y+.5-py)<=r) fn(x,y);
          }
        }
      }
    };
    for(const l of lines) stroke(l.pts,l.main?2.5:2.1,(x,y)=>verge(x,y,1,1));
    for(const l of lines) stroke(l.pts,l.main?1.35:1.05,(x,y)=>road(x,y,1,1));
    for(const l of lines) for(let i=3;i<l.pts.length-3;i+=2) {
      const [x,y]=l.pts[i], [x2,y2]=l.pts[i+1];
      if(i%2===1 && tile(x,y)==="r" && l.main) place("roadDash",x,y,1,1,null,Math.atan2(y2-y,x2-x));
    }
    // how far every tile is from a street
    const dist=new Map(), queue=[];
    for(let y=Y_NORTH;y<=Y_SOUTH+4;y++) for(let x=X_WEST;x<=X_EAST;x++) if(tile(x,y)==="r") { dist.set(K(x,y),0); queue.push([x,y]); }
    for(let qi=0;qi<queue.length;qi++) {
      const [x,y]=queue[qi], d=dist.get(K(x,y)); if(d>=16) continue;
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if(!dist.has(K(x+a,y+b))) { dist.set(K(x+a,y+b),d+1); queue.push([x+a,y+b]); }
    }
    const dAt=(x,y)=>dist.get(K(x,y))??99;
    // free ground for a plot: grass inside, nothing used, no road tile in the margin
    const fits=(x,y,w,d,pad=1)=>{
      for(let j=-pad;j<d+pad;j++) for(let i=-pad;i<w+pad;i++) {
        const c=tile(x+i,y+j);
        if(used.has(K(x+i,y+j)) || c==="r") return false;
        if(i>=0 && j>=0 && i<w && j<d && c!=="g") return false;
        if((i<0 || j<0 || i>=w || j>=d) && !"gvbe".includes(c)) return false;
      }
      return true;
    };
    // civic plots go where they used to: find the nearest free ground fronting a street
    const spot=(w,d,cx,cy)=>{
      for(let r=0;r<40;r++) for(let a=0;a<Math.max(1,r*6);a++) {
        const t=a/Math.max(1,r*6)*Math.PI*2, x=Math.round(cx+Math.cos(t)*r*1.4-w/2), y=Math.round(cy+Math.sin(t)*r-d/2);
        let near=99; for(let i=0;i<w;i+=3) for(const j of [0,d-1]) near=Math.min(near,dAt(x+i,y+j));
        for(let j=0;j<d;j+=3) for(const i of [0,w-1]) near=Math.min(near,dAt(x+i,y+j));
        if(near<=4 && near>=2 && fits(x,y,w,d,1) && x+w<eastLimit(y)-1 && x+w<eastLimit(y+d)-1) return {x,y,w,d};
      }
      return null;
    };
    const centre=(k,m)=>[xs[k]+STEP/2,ys[m]-STEP/2];
    const civic=[["health",7,0,12,13],["market",8,0,14,13],["school",5,1,12,12],["church",9,1,13,12],["park",6,0,12,12],["park",10,2,12,12],["camp",2,0,15,13],["petrol",10,0,13,11]];
    const special=[];
    for(const [name,k,m,w,d] of civic) {
      const [cx,cy]=centre(k,m), b=spot(w,d,cx,cy);
      if(b) { b.name=name; b.k=k; b.m=m; special.push(b); mark(b.x-1,b.y-1,b.w+2,b.d+2); }
    }
    // ground kept back for the cemetery and a hay meadow before houses and groves take it
    const anywhere=(w,d,cx,cy,R=70)=>{
      for(let r=0;r<R;r+=2) for(let a=0;a<Math.max(1,r*3);a++) {
        const t=a/Math.max(1,r*3)*Math.PI*2, x=Math.round(cx+Math.cos(t)*r*1.4-w/2), y=Math.round(cy+Math.sin(t)*r-d/2);
        if(fits(x,y,w,d,1) && x+w<eastLimit(y)-2 && x+w<eastLimit(y+d)-2 && y>Y_NORTH+8) return {x,y};
      }
      return null;
    };
    const cemSpot=anywhere(26,16,AVENUE+55,-232);
    if(cemSpot) mark(cemSpot.x-1,cemSpot.y-1,28,18);
    const hayTargets=[[-790,-236,16,10],[-930,-236,16,10],[-880,-262,16,10]];
    const haySpots=[];
    for(const [hx,hy,hw,hd] of hayTargets) { const sp=anywhere(hw,hd,hx,hy,50); if(sp) { haySpots.push({...sp,w:hw,d:hd}); mark(sp.x-1,sp.y-1,hw+2,hd+2); } }
    const houseType=(x,y,w,d,n,flatsOk)=>{
      if(flatsOk && w>=5 && n<.5) return "trogirFlats";
      if(w>=4 && d>=4 && n<.28) return "trogirVilla";
      if(n<.82) return "trogirHouse";
      return "trogirShop";
    };
    for(const b of special) {
      const kind=b.name;
      for(let j=0;j<b.d;j++) for(let i=0;i<b.w;i++) if(!"rv".includes(tile(b.x+i,b.y+j))) fill(b.x+i,b.y+j,1,1,"g");
      used.delete(0);
      for(let j=0;j<b.d;j++) for(let i=0;i<b.w;i++) used.delete(K(b.x+i,b.y+j));
      if(kind==="health") {
        put("trogirHealth",b.x+1,b.y+2,9,6,"h",3); sites.push({name:"Dom zdravlja",title:"Dom zdravlja Trogir · Health centre",approach:[b.x+5,b.y+9],bounds:[b.x,b.y,b.x+b.w,b.y+b.d]});
        fill(b.x,b.y+9,b.w,3,"v"); for(let i=0;i<b.w;i+=2) place("parkedCar",b.x+i,b.y+9,1,2,"m",(i*3)%20);
      } else if(kind==="market") {
        fill(b.x,b.y+b.d-5,b.w,5,"v"); place("parkingLot",b.x,b.y+b.d-5,b.w,5,null);
        put("trogirSupermarket",b.x+1,b.y+1,11,6,"h",8);
        for(let i=0;i<b.w;i+=2) if(rnd(b.x+i,b.y,903)>.35) place("parkedCar",b.x+i,b.y+b.d-4,1,2,"m",Math.floor(rnd(b.x+i,b.y,904)*20));
        sites.push({name:"Studenac",title:"Studenac · Supermarket",approach:[b.x+6,b.y+b.d-5],bounds:[b.x,b.y,b.x+b.w,b.y+b.d]});
      } else if(kind==="school") {
        put("trogirSchool",b.x+1,b.y+1,10,4,"h",5);
        fill(b.x+1,b.y+6,b.w-2,b.d-6,"p"); place("basketCourt",b.x+2,b.y+7,7,4,null,1); fill(b.x+3,b.y+8,1,2,"m");
        sites.push({name:"Osnovna škola",title:"Osnovna škola Trogir",approach:[b.x+5,b.y+5],bounds:[b.x,b.y,b.x+b.w,b.y+b.d]});
      } else if(kind==="church") {
        fill(b.x,b.y,b.w,b.d,"q"); put("trogirVillageChurch",b.x+3,b.y+2,6,7,"h",9);
        place("cypress",b.x+1,b.y+1,1,1,"t",2); place("cypress",b.x+10,b.y+1,1,1,"t",5);
        place("streetLamp",b.x+1,b.y+b.d-2,1,1,"m",0); place("bench",b.x+10,b.y+b.d-2,1,1,"m",1);
        sites.push({name:"Crkva sv. Križa",title:"Crkva sv. Križa · Church of the Holy Cross",approach:[b.x+6,b.y+10],bounds:[b.x,b.y,b.x+b.w,b.y+b.d]});
      } else if(kind==="park") {
        for(let j=0;j<b.d;j++) for(let i=0;i<b.w;i++) {
          const p=rnd(b.x+i,b.y+j,905);
          if(i===Math.floor(b.w/2) || j===Math.floor(b.d/2)) fill(b.x+i,b.y+j,1,1,"q");
          else if(p<.09) place(p<.04?"planeTree":p<.07?"pine":"palm",b.x+i,b.y+j,1,1,"t",Math.floor(p*900));
          else if(p>.97) place("bench",b.x+i,b.y+j,1,1,"m",Math.floor(p*10));
        }
        place("playground",b.x+2,b.y+2,4,3,"m",b.k);
      } else if(kind==="camp") {
        put("trogirCamp",b.x,b.y,b.w,b.d,null,4);
        sites.push({name:"Kamp Rožac",title:"Autocamp · Camp ground",approach:[b.x+6,b.y+b.d],bounds:[b.x,b.y,b.x+b.w,b.y+b.d]});
      } else if(kind==="petrol") {
        fill(b.x,b.y,b.w,b.d,"v"); put("trogirPetrol",b.x+1,b.y+2,11,8,null,2);
      }
      mark(b.x,b.y,b.w,b.d);
    }
    // ordinary housing: plots of every size along the frontage, deeper plots behind them,
    // then a yard of trees round each
    const mid=x=>Math.abs(x-AVENUE)<64;
    for(let y=Y_NORTH+60;y<=Y_SOUTH;y++) for(let x=X_WEST+4;x<eastLimit(y)-6;x++) {
      const d0=dAt(x,y);
      if(d0<3 || d0>13) continue;
      const front=d0<=6, p=front?.72:.34;
      if(rnd(x,y,960)>p) continue;
      const n=rnd(x,y,961), flatsOk=mid(x) && y>Y_SOUTH-70;
      const wanted=[[5+Math.floor(n*2),4],[4,4],[4,3],[3,3]];
      if(flatsOk && n<.3) wanted.unshift([6,5]);
      for(const [w,d] of wanted) {
        if(!fits(x,y,w,d,1)) continue;
        const type=houseType(x,y,w,d,rnd(x,y,962),flatsOk);
        const ww=type==="trogirFlats"?Math.max(w,5):w;
        if(!fits(x,y,ww,d,1)) continue;
        put(type,x,y,ww,d,"h",Math.floor(n*997)+x*3); stats.houses++;
        for(let g=0;g<3;g++) { const gx=x+Math.floor(rnd(x,g,963)*(ww+2))-1, gy=y+d+Math.floor(rnd(g,y,964)*3); if(rnd(gx,gy,965)<.5 && fits(gx,gy,1,1,0)) { const t=rnd(gx,gy,966); place(t<.4?"olive":t<.6?"cypress":t<.8?"palm":"oleander",gx,gy,1,1,t<.8?"t":"m",Math.floor(t*900)); mark(gx,gy,1,1); } }
        break;
      }
    }

    // olive groves and allotments fill the ground the street frontage leaves empty
    for(let y=Y_NORTH+60;y<=Y_SOUTH;y++) for(let x=X_WEST+4;x<eastLimit(y)-4;x++) {
      if(dAt(x,y)<6 || used.has(K(x,y)) || tile(x,y)!=="g") continue;
      const patch=noise(Math.floor(x/9),Math.floor(y/7),970);
      if(patch<.45) continue;
      const jx=(x*7+y*3)%3, jy=(x*5+y*11)%3;
      if(jx!==0 || jy!==0 || rnd(x,y,971)<.22) continue;
      const t=rnd(x,y,972);
      place(t<.8?"olive":t<.9?"cypress":"agave",x,y,1,1,t<.9?"t":"m",Math.floor(t*900)); mark(x,y,1,1);
    }

    // ---- the country north of the suburb -------------------------------------------
    // tracks: dirt lanes through the fields
    const track=(points)=>{
      for(let i=1;i<points.length;i++) {
        const [a,b]=points[i-1], [c,d]=points[i], n=Math.max(Math.abs(c-a),Math.abs(d-b)), horiz=Math.abs(c-a)>=Math.abs(d-b);
        const amp=n>14?1.8:0, ph=rnd(a,b,990)*6;
        for(let s=0;s<=n;s++) {
          const w=Math.round(amp*Math.sin(s/6+ph)*Math.sin(Math.PI*s/n));              // a lane wanders, but meets its ends
          const x=Math.round(a+(c-a)*s/n)+(horiz?0:w), y=Math.round(b+(d-b)*s/n)+(horiz?w:0);
          if("gb".includes(tile(x,y))) { fill(x,y,1,1,"b"); used.add(K(x,y)); }
        }
      }
    };
    // the avenue carries on north, a road east to Divulje and one west to Seget
    const trunkY=ys.at(-1);
    {
      // the avenue and the two country roads bend gently instead of running ruler-straight
      const ramp=(t,n)=>Math.min(1,t/n);
      for(let y=trunkY;y>Y_NORTH+4;y--) {
        const ax=AVENUE+Math.round(4*wander(520,trunkY-y,22)*ramp(trunkY-y,24)*ramp(y-Y_NORTH,30));
        road(ax,y,2,1); verge(ax-1,y,1,1); verge(ax+2,y,1,1);
        if((trunkY-y)%6===0 && tile(ax,y)==="r") place("roadDash",ax,y,1,1,null,Math.PI/2);
      }
      const bendE=x=>Math.round(4*wander(530,x-AVENUE,20)*ramp(x-AVENUE,30)*ramp(X_EAST-x,40));
      const roadY=-250;
      for(let x=AVENUE;x<X_EAST;x++) { const ry=roadY+bendE(x); if(tile(x,ry)==="r" && x>AVENUE+4) break; road(x,ry,1,2); verge(x,ry-1,1,1); verge(x,ry+2,1,1); if(x>AVENUE+4 && x%2===0) { road(x,ry-1,1,1); road(x,ry+1,1,1); } if((x-AVENUE)%6===0) place("roadDash",x,ry,1,1,null,0); }
      const bendW=x=>Math.round(4*wander(540,AVENUE-x,20)*ramp(AVENUE-x,30)*ramp(x-X_WEST,30));
      for(let x=AVENUE;x>X_WEST+6;x--) { const ry=-206+bendW(x); road(x,ry,1,2); verge(x,ry-1,1,1); verge(x,ry+2,1,1); if((x-AVENUE)%6===0) place("roadDash",x,ry,1,1,null,0); }
    }
    // field cells: 24 wide, 16 deep, up the slopes behind the suburb
    const cells=[];
    for(let y=Y_NORTH+6;y<trunkY-6;y+=18) for(let x=X_WEST+8;x<X_EAST-20;x+=26) {
      const jx=x+Math.floor(rnd(x,y,920)*14)-4, jy=y+Math.floor(rnd(x,y,921)*9)-3;
      if(jx>eastLimit(jy)-26) continue;
      if(Math.abs(jx-AVENUE)<5 || Math.abs(jy+250)<4 || Math.abs(jy+206)<4) continue;
      cells.push({x:jx,y:jy,w:17+Math.floor(rnd(x,y,922)*9),d:10+Math.floor(rnd(x,y,923)*8)});
    }
    const wallRun=(x,y,w,d,gapSeed)=>{
      // dry-stone walls on the field edge with gaps for a gate
      for(const [wx,wy,ww,wd] of [[x,y,w,1],[x,y+d-1,w,1],[x,y,1,d],[x+w-1,y,1,d]]) {
        const horiz=ww>=wd, len=horiz?ww:wd;
        for(let s=0;s<len;s+=4) {
          const l=Math.min(4,len-s), g=rnd(wx+s,wy,gapSeed);
          if(g<.3 || l<2) continue;
          const px=horiz?wx+s:wx, py=horiz?wy:wy+s;
          if(open(px,py,horiz?l:1,horiz?1:l,"gb")) { place("stoneWall",px,py,horiz?l:1,horiz?1:l,"m",0); mark(px,py,horiz?l:1,horiz?1:l); }
        }
      }
    };
    let ci=0;
    for(const c of cells) {
      const kind=(rnd(c.x,c.y,925)*.35+(ci++)*.6180339)%1;   // spread evenly so every kind of field turns up
      if(!open(c.x,c.y,c.w,c.d,"gb",1)) continue;
      const near=Math.abs(c.x-AVENUE)<110;
      if(kind<.34) { // vineyard strips
        for(let i=0;i<c.w-2;i+=6+Math.floor(rnd(c.x+i,c.y,926)*3)) { const oy=Math.floor(rnd(c.x+i,c.y,980)*3), dd=c.d-2-oy-Math.floor(rnd(c.x+i,c.y,981)*4), ww=5+Math.floor(rnd(c.x+i,c.y,982)*3); if(dd>=5 && open(c.x+i,c.y+1+oy,ww,dd)) put("trogirVineyard",c.x+i,c.y+1+oy,ww,dd,null,Math.floor(rnd(c.x+i,c.y,927)*500)); }
        wallRun(c.x,c.y,c.w,c.d,928); stats.fields++;
      } else if(kind<.52) { // olive rows
        for(let j=2;j<c.d-1;j+=3) for(let i=2;i<c.w-1;i+=3) { const ox=c.x+i+Math.round(rnd(c.x+i,c.y+j,983)*2-1), oy=c.y+j+Math.round(rnd(c.x+i,c.y+j,984)*2-1); if(open(ox,oy,1,1,"gb") && rnd(ox,oy,929)>.2) { place("olive",ox,oy,1,1,"t",Math.floor(rnd(ox,oy,930)*40)); mark(ox,oy,1,1); } }
        wallRun(c.x,c.y,c.w,c.d,931); stats.fields++;
      } else if(kind<.62) { // hay meadow with a hut
        put("trogirHayfield",c.x+1,c.y+1,c.w-2,c.d-2,null,Math.floor(kind*400)); wallRun(c.x,c.y,c.w,c.d,932); stats.fields++;
      } else if(kind<.70 && near) { // greenhouses
        for(let i=0;i<c.w-6;i+=8) if(open(c.x+i,c.y+2,7,c.d-4)) put("trogirGreenhouse",c.x+i,c.y+2,7,c.d-4,null,i);
        stats.fields++;
      } else if(kind<.86) { // farmstead: house, barn, orchard, yard
        const fx=c.x+3, fy=c.y+3;
        if(open(fx,fy,5,4)) {
          put("trogirFarm",fx,fy,5,4,"h",Math.floor(kind*900)); if(open(fx+7,fy,5,4)) put("trogirBarn",fx+7,fy,5,4,"h",Math.floor(kind*500));
          if(open(fx+13,fy+1,4,3)) put("trogirYard",fx+13,fy+1,4,3,null,2);
          track([[fx+2,fy+4],[fx+2,fy+9],[AVENUE+1,fy+9]]);
          for(let i=0;i<8;i++) { const tx=c.x+1+Math.floor(rnd(c.x+i,c.y,933)*c.w), ty=c.y+7+Math.floor(rnd(c.x,c.y+i,934)*(c.d-7)); if(open(tx,ty,1,1,"gb")) { place(rnd(tx,ty,935)<.7?"olive":"cypress",tx,ty,1,1,"t",i); mark(tx,ty,1,1); } }
          stats.farms++;
        }
      } else { // rough pasture: stone heaps, scrub and a lone tree
        for(let i=0;i<10;i++) { const tx=c.x+Math.floor(rnd(c.x+i,c.y,936)*c.w), ty=c.y+Math.floor(rnd(c.x,c.y+i,937)*c.d); if(open(tx,ty,1,1,"g",1)) { place(i%3?"agave":"olive",tx,ty,1,1,i%3?"m":"t",i); mark(tx,ty,1,1); } }
      }
    }
    // the cemetery on the rise north of the town
    if(cemSpot) {
      const cx=cemSpot.x, cy=cemSpot.y;
      for(let j=-1;j<17;j++) for(let i=-1;i<27;i++) used.delete(K(cx+i,cy+j));
      put("trogirCemetery",cx,cy,26,16,"m",7);
      for(let i=cx+11;i<cx+15;i++) fill(i,cy+15,1,1,"q");
      track([[cx+12,cy+16],[cx+12,cy+24]]);
      sites.push({name:"Groblje",title:"Gradsko groblje Trogir · Town cemetery",approach:[cx+12,cy+17],bounds:[cx,cy,cx+26,cy+16]});
    }
    for(const h of haySpots) {
      for(let j=-1;j<h.d+1;j++) for(let i=-1;i<h.w+1;i++) used.delete(K(h.x+i,h.y+j));
      put("trogirHayfield",h.x,h.y,h.w,h.d,null,h.x);
      wallRun(h.x-1,h.y-1,h.w+2,h.d+2,932); stats.fields++;
    }
    // hamlets: a lane with a handful of stone houses and a chapel
    for(const [hx,hy,hn] of [[-955,-276,"Plano"],[-790,-282,"Rudine"],[-925,-232,"Mitrovac"]]) {
      let n=0;
      for(let i=0;i<8;i++) {
        const x=hx+i*7+Math.floor(rnd(hx+i,hy,940)*2), y=hy+(i%2?5:-1);
        if(open(x,y,4,4,"gb",1)) { put(i%4===3?"trogirBarn":"trogirFarm",x,y,4,4,"h",hx+i*17); n++; }
      }
      if(open(hx+27,hy+7,6,6,"gb",1)) put("trogirVillageChurch",hx+27,hy+7,5,6,"h",hx);
      track([[hx-4,hy+3],[hx+60,hy+3]]);
      if(n>2) sites.push({name:hn,title:hn+" · hamlet",approach:[hx+20,hy+3],bounds:[hx-2,hy-3,hx+62,hy+14]});
    }
    // what is left of the meadow gets scattered trees again, in clumps, so the
    // fields read as fields and the rest as woodland edge
    for(let y=Y_NORTH;y<Y_SOUTH-2;y+=3) for(let x=X_WEST;x<X_EAST;x+=3) {
      const px=x+Math.floor(rnd(x,y,950)*3), py=y+Math.floor(rnd(y,x,951)*3), cover=rnd(Math.floor(px/20),Math.floor(py/16),952), c=rnd(px,py,953);
      if(c>.12+cover*.5 || px>eastLimit(py)) continue;
      if(!open(px,py,1,1,"g",1)) continue;
      place(c<.07?"pine":c<.2?"olive":c<.3?"cypress":"tamarisk",px,py,1,1,"t",Math.floor(cover*23)); mark(px,py,1,1);
    }
    return stats;
  }
  // Petrol stations beside the main roads: each looks for a free plot (13 by 11, grass, no
  // buildings) with a road within two tiles, near its target, and clears any trees on it.
  const stationSites=[];
  const STATIONS=[
    {name:"INA Okrug",x:-858,y:44},{name:"Tifon Slatine",x:-585,y:28},{name:"Petrol Seget",x:-905,y:-72},
    {name:"INA Divulje",x:-650,y:-218},{name:"Crodux Štafilić",x:-545,y:-205},{name:"INA Kaštel Novi",x:-470,y:-215},{name:"Petrol Kaštel Stari",x:-405,y:-222},{name:"Tifon Lukšić",x:-335,y:-215},{name:"INA Kambelovac",x:-270,y:-210},{name:"INA Solin",x:128,y:-150},
    {name:"Petrol Žnjan",x:208,y:-40}
  ];
  function stations({fill,place,tile,objects,sites}) {
    const taken=sites.filter(s=>s.bounds).map(s=>s.bounds);
    const natural=new Set(["pine","olive","cypress","tamarisk","forest","agave","poplar","willow","karstWall","oleander","shoreRocks"]);
    const solid=new Map(), K=(x,y)=>y*4000+x;
    for(const o of objects) if(!natural.has(o.type)) for(let j=0;j<o.d;j++) for(let i=0;i<o.w;i++) solid.set(K(o.x+i,o.y+j),1);
    const free=(x,y,w,d,nearby)=>{
      for(const t of nearby) if(x-4<t[2] && x+w+4>t[0] && y-4<t[3] && y+d+4>t[1]) return false;
      for(let j=-1;j<d+1;j++) for(let i=-1;i<w+1;i++) {
        const c=tile(x+i,y+j), inner=i>=0 && j>=0 && i<w && j<d;
        if(solid.has(K(x+i,y+j))) return false;
        if(inner && !"gbtvae".includes(c)) return false;
        if(!inner && ["~","h","w","c","m"].includes(c)) return false;
      }
      return true;
    };
    const roadNear=(x,y,w,d)=>{
      for(let k=1;k<=3;k++) for(let i=-k;i<w+k;i+=2) for(const py of [y-k,y+d-1+k]) if(tile(x+i,py)==="r") return [x+i,py<y?y:y+d-1,x+i,py];
      for(let k=1;k<=3;k++) for(let j=-k;j<d+k;j+=2) for(const px of [x-k,x+w-1+k]) if(tile(px,y+j)==="r") return [px<x?x:x+w-1,y+j,px,y+j];
      return null;
    };
    let placed=0;
    const radius=110, pad=radius+13+4;
    for(const st of STATIONS) {
      const nearby=taken.filter(([l,t,r,b])=>l<st.x+pad && r>st.x-pad && t<st.y+pad && b>st.y-pad);
      let found=null;
      for(let r=0;r<radius && !found;r+=2) for(let a=0;a<Math.max(1,r*3) && !found;a++) {
        const t=a/Math.max(1,r*3)*Math.PI*2, x=Math.round(st.x+Math.cos(t)*r), y=Math.round(st.y+Math.sin(t)*r*.7);
        if(free(x,y,13,11,nearby)) { const rd=roadNear(x,y,13,11); if(rd) found={x,y,rd}; }
      }
      if(!found) continue;
      const {x,y,rd}=found;
      for(let i=objects.length-1;i>=0;i--) { const o=objects[i]; if(natural.has(o.type) && o.x<x+13 && o.x+o.w>x && o.y<y+11 && o.y+o.d>y) objects.splice(i,1); }
      for(let j=0;j<11;j++) for(let i=0;i<13;i++) fill(x+i,y+j,1,1,"v");
      place("trogirPetrol",x+1,y+2,11,8,null,2);
      {                                              // a drive from the forecourt out to the road, two tiles wide
        const [bx,by,rx,ry]=rd, dx=Math.sign(rx-bx), dy=Math.sign(ry-by);
        for(let cx=bx,cy=by,n=0;(cx!==rx || cy!==ry) && n<6;cx+=dx,cy+=dy,n++) for(let o=0;o<2;o++) if("gbtae".includes(tile(cx+(dy?o:0),cy+(dx?o:0)))) fill(cx+(dy?o:0),cy+(dx?o:0),1,1,"v");
      }
      taken.push([x-1,y-1,x+14,y+12]);
      stationSites.push({name:st.name,title:st.name+" · Petrol station",approach:[rd[0],rd[1]],bounds:[x-1,y-1,x+14,y+12]});
      placed++;
    }
    return placed;
  }
  return {build,stations,stationSites,sites};
})();
