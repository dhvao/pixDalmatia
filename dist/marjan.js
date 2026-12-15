"use strict";

// Marjan and the western shore, at one scale of about 12 m to a tile (see
// marjan-data.js for the projection). This module owns everything west of
// x = -16: the coast, Marjan's paths and pine woods, Veli Varoš, Zapadna
// obala, Zvončac, Sustipan, Meje, the beaches, the two western marinas and the
// landmarks. neighbourhoods.js lays the streets it shares with the old town.
//
// build order (called from neighbourhoods.js):
//   terrain()  the land and its shores,
//   paths()    lanes and trails, before the town streets are stamped,
//   build()    harbours, landmarks, houses, rocks and woods.
const Marjan=(()=>{
  const {noise}=World;
  const WEST=-340, EDGE=-16, NORTH=-102, SOUTH=118;
  // The flag on Telegrin, where the saucer comes (blackhole.js).
  const summit={x:-111,y:40};
  // The Hotel Marjan block; Kerum's chair stands before it (split.js).
  const hotel={x:-43,y:54};
  const sites=[];
  const pairs=flat=>{ const out=[]; for(let i=0;i<flat.length;i+=2) out.push([flat[i],flat[i+1]]); return out; };
  const coast=pairs(MarjanData.coast);
  const woods=MarjanData.woods.map(pairs);
  // How many tiles of land lie between a cell and the sea (1 = on the water).
  const depth=new Map();
  const key=(x,y)=>x+","+y;

  function within(polygon,x,y) {
    let c=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
      const [xi,yi]=polygon[i], [xj,yj]=polygon[j];
      if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi) c=!c;
    }
    return c;
  }
  function gap(px,py,line) {
    let best=Infinity;
    for(let i=1;i<line.length;i++) {
      const [ax,ay]=line[i-1], [bx,by]=line[i], dx=bx-ax, dy=by-ay;
      const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy || 1)));
      best=Math.min(best,Math.hypot(px-ax-t*dx,py-ay-t*dy));
    }
    return best;
  }
  const inBox=(x,y,[x0,y0,x1,y1])=>x>=x0 && x<x1 && y>=y0 && y<y1;

  // The paved waterfront from Matejuška to the point of Sustipan.
  const promenade=[[-12,50],[-17,56],[-22,61],[-31,69],[-40,78],[-45,86],[-50,94]];
  // Shores that are not bare rock: [box, ground, how deep, edge].
  const shores=[
    [[-242,58,-228,81],"a",5],            // Kašjuni's pebbles
    [[-191,76,-172,92],"a",3],            // the cove under Vila Dalmacija
    [[-142,82,-131,99],"a",3],            // Obojena svjetlost
    [[-131,80,-116,95],"a",4],            // Ježinac
    [[-116,83,-96,100],"a",4],            // the Zvončac coves
    [[-232,-32,-199,-12],"q",4],          // Kupalište Bene's concrete shelves
    [[-146,-24,-66,-12],"q",4,"k"],       // the Spinut quay
    [[-322,36,-304,54],"q",3,"k"],        // the institute's harbour
    [[-96,92,-44,118],"q",3,"k"]          // Zvončac, Jadran and Sustipan
  ];

  function terrain(fill) {
    depth.clear();
    for(let y=NORTH;y<SOUTH;y++) {
      const cy=y+.5, xs=[];
      for(let i=0,j=coast.length-1;i<coast.length;j=i++) {
        const [xi,yi]=coast[i], [xj,yj]=coast[j];
        if((yi>cy)!==(yj>cy)) xs.push((xj-xi)*(cy-yi)/(yj-yi)+xi);
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i+1<xs.length;i+=2)
        for(let x=Math.ceil(xs[i]-.5);x+.5<xs[i+1] && x<EDGE;x++) depth.set(key(x,y),99);
    }
    // Distance from the water, counted in steps over the land.
    let ring=[];
    for(const k of depth.keys()) {
      const [x,y]=k.split(",").map(Number);
      if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>x+dx<EDGE && !depth.has(key(x+dx,y+dy)))) {
        depth.set(k,1); ring.push([x,y]);
      }
    }
    for(let step=2;step<=10;step++) {
      const next=[];
      for(const [x,y] of ring) for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const k=key(x+dx,y+dy);
        if(depth.get(k)===99) { depth.set(k,step); next.push([x+dx,y+dy]); }
      }
      ring=next;
    }
    for(const [k,d] of depth) {
      const [x,y]=k.split(",").map(Number);
      let code="g";
      const shore=shores.find(([box])=>inBox(x,y,box));
      const quay=d<=8 && gap(x+.5,y+.5,promenade)<8;
      if(quay) code=d===1?"k":d<=6?"q":"g";
      else if(shore && d<=shore[2]) code=d===1 && shore[3]?shore[3]:shore[1];
      else if(d<=1+(noise(x,y,501)>.55?1:0)) code="e";
      fill(x,y,1,1,code);
    }
  }

  // ------------------------------------------------------------ ways
  // Half widths in tiles of the waterfront road (3), a town street (2) and a
  // narrow villa road (1).
  const WIDTH={3:{road:2.05,kerb:3.6},2:{road:1.05,kerb:1.65},1:{road:.75,kerb:1.1}};
  const beds=new Map(), ways=[];
  // The Spinut approach joins the city grid north-west of HNK. Its final
  // section shares the city's asphalt and kerbs at the junction.
  const cityJunction=(x,y)=>x>=-18 && x<0 && y>=-16 && y<0;
  // The same line with each bend turned into a curve, in steps under a tile long.
  function rounded(points,reach=4) {
    const out=[points[0]];
    const to=(a,b,d)=>{ const t=d/(Math.hypot(b[0]-a[0],b[1]-a[1])||1); return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; };
    const line=b=>{
      const a=out.at(-1), n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.9);
      for(let i=1;i<=n;i++) out.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
    };
    for(let i=1;i<points.length-1;i++) {
      const [a,p,b]=[points[i-1],points[i],points[i+1]];
      const d=Math.min(reach,Math.hypot(p[0]-a[0],p[1]-a[1])/2,Math.hypot(b[0]-p[0],b[1]-p[1])/2);
      const from=to(p,a,d), next=to(p,b,d);
      line(from);
      for(let t=.125;t<1.01;t+=.125)
        line([0,1].map(k=>from[k]*(1-t)*(1-t)+2*p[k]*t*(1-t)+next[k]*t*t));
    }
    line(points.at(-1));
    return out;
  }
  // neighbourhoods.js paints the waterfront road's tiles; it is drawn here too.
  const keep=(x,y,code)=>{ const k=key(x,y); if(!beds.has(k)) beds.set(k,code); };
  const pave=points=>ways.push({kind:3,run:rounded(points)});
  // The ground as it is drawn: under a street, what was there before it.
  function underRoads(surfaces,west,north,tile) {
    const out=surfaces.slice(), copied=new Set();
    for(const [k,code] of beds) {
      const [x,y]=k.split(",").map(Number), row=y-north;
      if(cityJunction(x+.5,y+.5) || !"rv".includes(tile(x,y))) continue;
      if(!copied.has(row)) { out[row]=out[row].slice(); copied.add(row); }
      out[row][x-west]=code;
    }
    return out;
  }
  // The streets themselves: smooth pavement, asphalt over it, then the centre line.
  function streets(mesh,tile) {
    const paving={color:[190,189,176],texture:"pavers",coastal:true}, asphalt={color:[82,90,91],texture:"earth",coastal:true},
      paint={color:[243,226,189],texture:"fine",coastal:true};
    const flat=(points,z,m)=>{
      const [a,b,c]=points;
      const up=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const list=points.map(([x,y])=>[x,y,z]);
      World.surface(mesh,up<0?list.reverse():list,m);
    };
    const on=([x,y])=>"rv".includes(tile(Math.floor(x),Math.floor(y))||"~");
    for(const {kind,run} of ways) {
      const side=run.map((p,i)=>{
        const a=run[i-1]||p, b=run[i+1]||p, len=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
        return [-(b[1]-a[1])/len,(b[0]-a[0])/len];
      });
      const at=(i,off)=>[run[i][0]+side[i][0]*off,run[i][1]+side[i][1]*off];
      const {road,kerb}=WIDTH[kind];
      // How far out from a point the ground is still dry: no paving over the sea.
      const dry=([x,y],dx,dy,far)=>{
        while(far>0 && (tile(Math.floor(x+dx*far),Math.floor(y+dy*far))||"~")==="~") far-=.25;
        return Math.max(0,far);
      };
      for(const [half,z,m] of [[kerb,.054,paving],[road,.06,asphalt]]) {
        for(let i=0;i<run.length-1;i++) {
          const mid=[(run[i][0]+run[i+1][0])/2,(run[i][1]+run[i+1][1])/2];
          const reach=(j,s)=>s*dry(run[j],side[j][0]*s,side[j][1]*s,half);
          if(!cityJunction(...mid) && on(mid)) flat([at(i,reach(i,1)),at(i+1,reach(i+1,1)),at(i+1,reach(i+1,-1)),at(i,reach(i,-1))],z,m);
        }
        // Rounded ends, so that one street runs into the next without a notch.
        for(const [x,y] of [run[0],run.at(-1)]) {
          if(cityJunction(x,y) || !on([x,y])) continue;
          const rim=k=>{
            const dx=Math.cos(k*Math.PI/5), dy=Math.sin(k*Math.PI/5), far=dry([x,y],dx,dy,half);
            return [x+dx*far,y+dy*far];
          };
          for(let k=0;k<10;k++) flat([[x,y],rim(k),rim(k+1),[x,y]],z,m);
        }
      }
      if(kind===2) for(let i=1;i<run.length-2;i+=3)
        if(!cityJunction(...run[i]) && on(run[i])) flat([at(i,.07),at(i+1,.07),at(i+1,-.07),at(i,-.07)],.066,paint);
    }
  }
  // Stamp a line `width` tiles wide on land that is still open.
  function stripe(fill,tile,points,half,code,over="gqeabp") {
    for(let i=1;i<points.length;i++) {
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      for(let y=Math.floor(Math.min(ay,by)-half-1);y<=Math.ceil(Math.max(ay,by)+half);y++)
        for(let x=Math.floor(Math.min(ax,bx)-half-1);x<=Math.ceil(Math.max(ax,bx)+half);x++) {
          if(x>=(code==="r"?-4:EDGE) || !over.includes(tile(x,y) || " ")) continue;
          if(gap(x+.5,y+.5,[points[i-1],points[i]])<=half) fill(x,y,1,1,code);
        }
    }
  }
  const varos=[-37,4,-1,47];
  // The streets, laid out by hand along the real ones. A street is its class
  // followed by its points; where two meet they share a point exactly, and each
  // end runs into another street, the town's own, a lane or a forecourt.
  const STREETS=[
    // Šetalište Ivana Meštrovića, from the Meje road to the tip of the peninsula.
    [2,[-84,85],[-96,82.5],[-120,82],[-139,81],[-152,80],[-163,74],[-172,71]],
    [2,[-172,71],[-190,70],[-204,68.5],[-214,68],[-226,63],[-226,56],[-224,49],[-229,44.5],[-242,42],[-262,40.5],[-284,43]],
    [2,[-284,43],[-293,43]],
    // Mihanovićeva, the inner road of Meje.
    [1,[-71,68.5],[-88,65],[-110,63.5],[-130,65],[-150,67],[-164,68],[-172,71]],
    // Marjanski put along the hill, from the top of Veli Varoš.
    [1,[-36,27],[-50,22],[-68,25],[-86,31],[-105,30],[-122,34],[-150,37],[-180,33],[-208,36],[-232,30],[-262,35],[-284,43]],
    // Round the north shore: the institute, Bene, then past the marina.
    [1,[-284,43],[-287,36],[-288,31],[-266,14],[-246,3],[-231,-4],[-217,-5],[-204,-7],[-190,-12],[-165,-15.5],[-145,-15.5],[-127,-13],[-112,-9],[-89,-5]],
    // Spinut, joined to the city streets.
    [2,[-89,-5],[-74,-9],[-55,-8]],
    [2,[-55,-8],[-38,-3],[-24,-5],[-11,-9]],
    [2,[-55,-8],[-46,-24],[-40,-38],[-30,-45.5],[-13,-45.5]],
    // Trumbićeva obala: behind the Ambasador, round Matejuška's park and along
    // the north quay to the square.
    [2,[-28,57],[-27,52],[-23,50.5],[-19,50.3],[-17.3,49],[-17,46.5]],
    [2,[-17,46.5],[-17,40]],
    [2,[-17,46.5],[-11,46.5],[-5,46.5]]
  ];
  // Veli Varoš's crooked lanes, each two tiles of stone.
  const lanes=[
    [[-11,44],[-13,36],[-18,29],[-19,23],[-28,24],[-36,28],[-42,36],[-45,41]],
    [[-17,40],[-17,30],[-17,22],[-17,14],[-15,6],[-16,1]],
    [[-28,42],[-27,33],[-28,24],[-27,15],[-32,8],[-40,6]],
    [[-37,14],[-27,15],[-17,14],[-8,11],[1,9]],
    [[-36,37],[-27,33],[-16,34],[-8,35],[0,31]],
    [[-1,20],[-9,19],[-17,21]]
  ];
  // The footpath from Prva Vidilica along the ridge to the summit.
  const ridge=[[-45,41],[-54,39],[-62,44],[-73,37],[-84,42],[-96,36],[-104,41],[-110,42]];
  function paths(fill,tile) {
    // Footways only in the open: the towns have their own lanes and gardens.
    const built=([x,y])=>x>-64 || y>50 && x>-182;
    for(const flat of MarjanData.trails) {
      let run=[];
      for(const point of [...pairs(flat),null]) {
        if(point && !built(point)) { run.push(point); continue; }
        if(run.length>1) stripe(fill,tile,run,.85,"b","g");
        run=[];
      }
    }
    // Streets, rounded at their bends. All the asphalt goes down before any
    // pavement, so that no kerb cuts across a junction.
    beds.clear(); ways.length=0;
    const bed=(x,y,w,d,code)=>{ const k=key(x,y); if(!beds.has(k)) beds.set(k,tile(x,y)); fill(x,y,w,d,code); };
    for(const [kind,...points] of STREETS) ways.push({kind,run:rounded(points,9)});
    for(const {kind,run} of ways) stripe(bed,tile,run,WIDTH[kind].road,"r","gbqev");
    for(const {kind,run} of ways) stripe(bed,tile,run,WIDTH[kind].kerb,"v","g");
    for(const points of lanes) stripe(fill,tile,points,1.1,"s","gpqbv");
    stripe(fill,tile,ridge,1.2,"s","gbq");
    // Stairs and paths tying the landmarks to the roads.
    for(const points of [
      [[-64,50],[-60,44],[-54,39]], [[-96,73],[-98,66],[-104,58],[-104,41]],
      [[-182,71],[-190,62],[-192,44]], [[-214,-14],[-208,6],[-196,22],[-192,44]],
      [[-227,44],[-222,40],[-214,39]], [[-95,40],[-104,41]], [[-69,26],[-73,37]],
      [[-93,28],[-96,36]], [[-62,101],[-62,111],[-70,112]]
    ]) stripe(fill,tile,points,.85,"b","g");
  }

  // ------------------------------------------------------------ placing
  function build({fill,place,tile}) {
    sites.length=0;
    const at=(x,y)=>tile(x,y) || "~";
    const all=(x,y,w,d,codes)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(!codes.includes(at(i,j))) return false;
      return true;
    };
    // Change only the listed ground.
    const paint=(x,y,w,d,code,over="gqeabp")=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(over.includes(at(i,j))) fill(i,j,1,1,code);
    };
    // The free footprint nearest the wanted corner.
    const offsets=[];
    for(let dy=-14;dy<=14;dy++) for(let dx=-14;dx<=14;dx++) offsets.push([dx,dy]);
    offsets.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
    // Forecourts stay open: nothing else is built in front of a landmark's door.
    const reserved=new Set();
    const spoken=(x,y,w,d)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(reserved.has(key(i,j))) return true;
      return false;
    };
    function lot(name,x,y,w,d,codes="gqeabpsv",door=0) {
      // Eaves and palm fronds reach a little past a footprint: keep off asphalt.
      const clearOfRoads=(left,top)=>{
        for(let j=top-1;j<=top+d;j++) for(let i=left-1;i<=left+w;i++) if(at(i,j)==="r") return false;
        return true;
      };
      const found=offsets.find(([dx,dy])=>all(x+dx,y+dy,w,d,codes) && !spoken(x+dx,y+dy,w,d) && clearOfRoads(x+dx,y+dy) &&
        (!door || all(x+dx,y+dy+d,w,door,"gqeabpsrv")));
      if(!found) { console.log("Marjan: no room for "+name,x,y,w,d); return [x,y]; }
      return [x+found[0],y+found[1]];
    }
    const prop=(type,x,y,w=1,d=1,code="m",v=0,codes="gqpbaeks")=>{
      if(all(x,y,w,d,codes)) { place(type,x,y,w,d,code,v); return true; }
      return false;
    };
    // A fixture that matters: put it on the nearest open ground.
    const set=(type,x,y,w,d,code,v=0,codes="gqpbaeks")=>{
      const [fx,fy]=lot(type,x,y,w,d,codes);
      place(type,fx,fy,w,d,code,v);
    };
    // A named place: a paved forecourt south of it and its map destination.
    function site(name,title,x0,y0,x1,y1,ax,ay,extra={}) {
      sites.push({name,title,approach:[ax,ay],bounds:[x0,y0,x1,y1],...extra});
    }
    function landmark(type,name,title,x,y,w,d,{code="c",v=0,court="q",front=3,codes}={}) {
      [x,y]=lot(name || type,x,y,w,d,codes,Math.min(front,3));
      paint(x-1,y-1,w+2,d+1,court,"gebap");
      paint(x-1,y+d,w+2,front,court,"gebap");
      place(type,x,y,w,d,code,v);
      for(let j=y+d;j<y+d+front;j++) for(let i=x-1;i<=x+w;i++) reserved.add(key(i,j));
      if(name) {
        const ax=x+Math.floor(w/2), ay=y+d+1;
        paint(ax,y+d,1,2,"q","gebapt");
        site(name,title,x-2,y-2,x+w+2,y+d+4,ax,ay);
      }
      return [x,y];
    }
    // Where the water begins, looking from the north or from the south.
    const shoreFrom=(x,y,step)=>{ for(let i=0;i<60;i++,y+=step) if(at(x,y)!=="~") return y; return null; };
    const pier=(x,y,w,d,code="j")=>paint(x,y,w,d,code,"~");
    const boat=(x,y,w,d,v)=>{ if(all(x,y,w,d,"~")) place("mooredBoat",x,y,w,d,null,v); };
    const yacht=(cx,cy,size,style,turn)=>{
      const x=Math.round(cx-size/2), y=Math.round(cy-size/2);
      place("yacht",x,y,size,size,null,style+10*((turn%16+16)%16));
    };

    // ------------------------------------------------ Marina Spinut
    // Sportska lučica Marjan: the west quay, the long breakwater, pontoons full
    // of small boats and the boat yard. sailing.js lays the two jetties north
    // of the breakwater, where the boats that can be taken out are moored.
    pier(-140,-34,5,22,"k");
    pier(-140,-34,37,3,"k");
    for(let x=-129,n=0;x<=-75;x+=6,n++) {
      const land=shoreFrom(x,x<-92?-27:-44,1);
      if(land===null) continue;
      const top=x<-104?Math.max(land-9,-28):land-9;
      pier(x,top,1,land-top);
      for(let y=top;y<land-1;y+=2) {
        boat(x-2,y,2,1,n*11+y*3+200);
        if(noise(x,y,811)>.12) boat(x+1,y,2,1,n*7+y*5+301);
      }
    }
    yacht(-118,-37,4,1,0); yacht(-101,-36,4,2,0);
    for(let x=-137;x<=-106;x+=5) prop("bollard",x,-34);
    for(const x of [-134,-120,-108]) prop("lanternPost",x,-33);
    landmark("harbourOffice","Marina Spinut","Marina Spinut · Sportska lučica Marjan",-106,-18,6,4,{code:"h",v:0});
    landmark("harbourOffice",null,null,-96,-19,4,3,{code:"h",v:1,front:2});
    const [lx,ly]=lot("boat hoist",-88,-20,4,4);
    paint(lx-2,ly-2,18,9,"v","gqe");
    place("travelLift",lx,ly,4,4,"c",0);
    for(const [i,dx] of [6,9,12].entries()) prop("cradleBoat",lx+dx,ly,2,4,"m",i,"v");
    for(const [i,dx] of [0,4,8].entries()) prop("cradleBoat",lx+dx,ly+5,3,2,"m",i+3,"v");
    for(let i=0;i<9;i++) prop("parkedCar",-126+i*3,-16,2,1,"m",i*5+2,"gqv");

    // ------------------------------------------------ Zapadna obala
    // ACI Marina: the sea wall is joined to Sustipan at the south. Its
    // north end leaves an entrance beside the fairway east of the pontoons.
    for(let y=95;y<=111;y++) for(let x=-48;x<=-22;x++) {
      if(at(x,y)==="~" && gap(x+.5,y+.5,[[-46,109],[-26,109],[-24,106],[-24,95]])<=1.15)
        fill(x,y,1,1,"k");
    }
    pier(-38,92,3,18,"k");
    for(const y of [96,102]) {
      pier(-35,y,5,1);
      pier(-43,y,5,1);
      prop("bollard",-37,y);
    }
    const [ax,ay]=lot("ACI clubhouse",-59,97,9,5);
    paint(ax-1,ay-1,11,8,"q","geab");
    place("marinaClub",ax,ay,9,5,"h",0);
    site("ACI Marina","ACI Marina · West harbour",ax-2,ay-2,ax+11,ay+8,ax+4,ay+6);
    paint(ax+4,ay+5,1,2,"q","geabpt");

    // Yachts moored as they are along the Riva: stern to the quay, side by side,
    // bows out. Hulls run well past their footprint (marjan-art.js has the
    // lengths), so the berths are spaced by hull, a beam and more of water apart.
    const HULL=[10.5,7.6,6.4,8.4,6.2,6.4], OUT=Math.SQRT1_2;
    for(const [i,style] of [2,1,4,0,5,3,2,1].entries()) {
      const y=58+i*3.2, row=Math.floor(y);
      let edge=-14;
      while(edge>-70 && !(at(edge,row)==="k" && at(edge+1,row)==="~")) edge--;
      if(edge===-70) continue;
      const reach=HULL[style]/2+.8;
      yacht(edge+1+reach*OUT,y+reach*OUT,Math.round(HULL[style]*.6),style,2);
    }

    // Hotels, palaces and offices on the inland side of the street.
    const {x:hx,y:hy}=hotel;
    paint(hx,hy,9,7,"q","gebapv");
    place("hotelMarjan",hx,hy,9,4,"h");
    site("Hotel Marjan","Hotel Marjan · Zapadna obala",hx,hy,hx+9,hy+5,hx+5,hy+4);
    paint(hx+5,hy+4,1,3,"q","gebapvt");
    // It stands right on the water, so its door is off the promenade to the east.
    paint(-26,53,7,7,"q","gebapv");
    place("ambasador",-25,54,5,5,"h");
    for(const y of [55,56]) reserved.add(key(-20,y));
    site("Hotel Ambasador","Hotel Ambasador · Trumbićeva obala",-27,52,-18,61,-20,55);
    landmark("cityHall","Banovina","Banovina · City Hall",-63,69,9,9,{code:"h",front:2});
    landmark("officeSlab","Pomorska privreda","Pomorska privreda · Zapadna obala",-60,55,9,5,{code:"h",front:2});
    landmark("villa",null,null,-34,50,5,4,{code:"h",v:3,front:1});
    landmark("officeSlab",null,null,-50,60,8,4,{code:"h",v:1,front:1});
    for(const [i,[x,y]] of [[-57,75],[-52,67],[-45,48],[-51,54],[-58,59],[-66,62]].entries())
      landmark("obalaRow",null,null,x,y,7,4,{code:"h",v:i*7+1,front:1});
    // Life on the promenade, measured in from the quay edge row by row: bollards
    // at the water, benches looking at the boats, palms and lamps along the
    // street side and café parasols between them.
    for(let y=54,n=0;y<=92;y+=2,n++) {
      let edge=-14;
      while(edge>-70 && !(at(edge,y)==="k" && at(edge+1,y)==="~")) edge--;
      if(edge===-70) continue;
      const put=(type,back,w=1,d=1,v=0)=>prop(type,edge-back,y,w,d,type==="palm"?"t":"m",v,"qk");
      put("bollard",1);
      if(n%2===0) put("palm",5); else put("lanternPost",5);
      if(n%3===1) put("bench",2,1,2,0);
      if(n%4===2) put("cafe",4,2,2,n);
    }
    site("Zapadna obala","Zapadna obala · West waterfront",-33,58,-19,76,...lot("promenade",-28,63,1,1,"q"),{mapOverview:true});

    // ------------------------------------------------ Sustipan and Jadran
    landmark("sustipanPavilion","Sustipan","Sustipan · Gloriette and old cemetery park",-68,105,3,3,{front:3});
    landmark("smallChurch",null,null,-62,110,4,4,{v:2,front:2});
    for(const [i,[x,y]] of [[-65,103],[-62,104],[-65,108],[-60,106],[-57,110],[-55,107],[-54,104],[-52,111],[-59,112]].entries())
      prop("cypress",x,y,1,1,"t",i,"g");
    for(const [x,y] of [[-69,111],[-62,110],[-55,107]]) prop("bench",x,y,2,1,"m",0,"gqb");
    // The pool on the point and the beach bar on its deck beside it.
    const [px,py]=lot("Bazen Jadran",-83,99,8,7,"gqeab~");
    place("jadranPool",px,py,8,7,"c");
    paint(px-1,py+7,10,2,"q","geab");
    paint(px-1,py+7,10,2,"j","~");
    site("Bazen Jadran","Bazen Jadran · Fifty-metre pool at Zvončac",px-1,py-1,px+9,py+9,px+4,py+7);
    // Jadran Beach Bar: a broad pale deck out over the water, the white palms
    // along the sea, loungers in rows, the bar at the back against the pool.
    const jx=px-6, jy=py+9;
    paint(jx,jy,15,8,"q","~gbaekqv");
    place("jadranBar",jx+10,jy,5,2,"c");
    for(const [i,[dx,dy]] of [[1,1],[4,1],[7,1],[1,4],[4,4],[7,4]].entries()) prop("jadranLoungers",jx+dx,jy+dy,2,2,"m",i+1,"q");
    for(const [dx,dy] of [[11,3],[11,6]]) prop("jadranCafe",jx+dx,jy+dy-1,2,2,"m",0,"q");
    for(const [dx,dy] of [[0,7],[3,7],[6,7],[9,7],[14,7],[0,3],[14,3]]) prop("jadranPalm",jx+dx,jy+dy,1,1,"m",0,"q");
    for(const dx of [2,8,12]) place("jadranLadder",jx+dx,jy+7,1,1,null);
    if(all(jx-1,jy+10,17,1,"~")) place("swimLine",jx-1,jy+10,17,1,null);
    site("Jadran Beach Bar","Jadran Beach Bar · Deck over the sea",jx-1,jy,jx+16,jy+9,jx+9,jy+2);
    for(const [i,y] of [98,103].entries()) {
      pier(-96,y,16,1);
      for(let x=-88,n=0;x>=-95;x-=2,n++) { boat(x,y-2,1,2,i*7+n*9+11); boat(x,y+1,1,2,i*3+n*13+2); }
    }

    // ------------------------------------------------ Meje
    landmark("mhas","Muzej hrvatskih arheoloških spomenika","Muzej hrvatskih arheoloških spomenika · Croatian monuments museum",-100,71,11,8,{code:"h",front:3});
    for(const [x,y,n] of [[-101,81,0],[-95,81,1],[-89,81,2]]) set("stecci",x,y,4,1,"m",n);
    const [gx,gy]=landmark("mestrovicPalace","Galerija Meštrović","Galerija Meštrović · Sculpture museum and gardens",-134,70,14,8,{code:"h",court:"q",front:2});
    for(const [i,dx] of [-1,2,4,9,11,14].entries()) set("bronzeStatue",gx+dx,gy+9+(i%2),1,1,"c",i);
    for(const dx of [-2,15]) for(const dy of [2,6]) prop("cypress",gx+dx,gy+dy,1,1,"t",dx,"gq");
    landmark("crikvine","Kaštelet","Kaštelet · Meštrović’s Crikvine",-152,84,10,7,{code:"c",front:2});
    landmark("vilaDalmacija","Vila Dalmacija","Vila Dalmacija · State villa and its cove",-184,75,11,7,{code:"h",front:2});
    pier(-181,shoreFrom(-181,100,-1)+1,2,5);
    landmark("medils",null,null,-203,73,9,8,{code:"h",front:1});
    // The T-shaped moles of the Meje coves and the parasols on the pebbles.
    for(const [x,w] of [[-137,5],[-112,4]]) {
      const end=shoreFrom(x,120,-1);
      pier(x,end+1,1,6,"k"); pier(x-Math.floor(w/2),end+6,w,2,"k");
    }
    function beach([x0,y0,x1,y1],seed) {
      for(let y=y0;y<y1;y+=2) for(let x=x0;x<x1;x+=3) {
        const n=noise(x,y,seed);
        if(at(x,y)!=="a") continue;
        if(n>.72) prop("parasol",x,y,1,1,"m",Math.floor(n*40),"a");
        else if(n>.48) prop("beachTowels",x,y,2,1,null,0,"a");
        else if(n>.4) prop("bacviceSunbathers",x,y,3,1,null,0,"a");
      }
    }
    for(const [i,[box]] of shores.slice(0,5).entries()) beach(box,601+i);
    site("Ježinac","Ježinac · Pebble coves of Meje",-129,82,-117,95,...lot("Ježinac beach",-124,87,1,1,"a"));

    // ------------------------------------------------ Kašjuni
    const [kx,ky]=lot("Joe's beach bar",-232,66,7,4,"gqeab");
    place("beachBar",kx,ky,7,4,"c",1);
    site("Kašjuni","Kašjuni · Pebble bay under the cliffs",-244,62,-226,80,...lot("Kašjuni beach",-233,73,1,1,"a"));
    pier(-245,73,9,1);
    for(const [x,y] of [[-237,70],[-236,76],[-233,68]]) prop("palm",x,y,1,1,"t",0,"a");

    // ------------------------------------------------ Kupalište Bene
    for(let x=-228,n=0;x<=-204;x+=7,n++) {
      const y=shoreFrom(x+2,-40,1);
      if(y!==null) prop("beachTerrace",x,y+1,5,2,null,n,"qek");
      if(y!==null) for(let i=0;i<5;i+=2) prop("parasol",x+i,y+3,1,1,"m",n+i,"qg");
    }
    const [bx,by]=landmark("beachBar","Bene","Bene · Kupalište under the pines",-220,-15,8,5,{code:"c",v:3,front:3});
    set("cabins",bx-10,by+1,5,2,"c",0);
    prop("playground",bx+10,by,4,3,"m",2,"gqpb");
    const [tx,ty]=lot("Bene courts",-214,-6,13,8,"gb");
    paint(tx-1,ty-1,15,10,"q","gb");
    for(let i=0;i<3;i++) place("clayCourt",tx+i*4,ty,4,7,null,i);
    paint(tx-10,ty,7,5,"v","g");
    for(let i=0;i<3;i++) prop("parkedCar",tx-9+i*2,ty+1,1,2,"m",i*9+1,"v");
    landmark("smallChurch",null,null,-226,-2,4,4,{v:3,front:2});

    // ------------------------------------------------ Rt Marjan
    const [ix,iy]=landmark("institute","Institut za oceanografiju i ribarstvo",
      "Institut za oceanografiju i ribarstvo · Rt Marjan",-307,38,11,8,{code:"h",front:2});
    pier(-321,40,8,2,"k"); pier(-321,40,2,12,"k"); pier(-321,50,13,2,"k");
    paint(-314,40,6,2,"k","ge");
    place("researchShip",-319,53,9,3,null,0);
    boat(-318,44,3,2,9); boat(-318,47,3,2,23);
    for(let x=-318;x<=-309;x+=3) prop("bollard",x,50);
    place("buoys",-299,18,1,9,null,0);
    landmark("smallChurch",null,null,ix+2,iy-7,4,4,{v:1,front:2});
    landmark("villa",null,null,ix+11,iy,5,4,{code:"h",v:6,front:1});
    site("Rt Marjan","Rt Marjan · The western point",-304,24,-288,37,...lot("Rt Marjan lookout",-296,32,1,1,"gbqs"));

    // ------------------------------------------------ Marjan
    // The summit: the flag, the stone cross and the terrace round them.
    paint(summit.x-4,summit.y-3,9,8,"q","gbsv");
    place("summitMast",summit.x,summit.y,1,1,"m");
    prop("marjanCross",summit.x-4,summit.y-2,2,2,"c",0,"qg");
    for(const x of [-113,-108]) prop("bench",x,summit.y+4,2,1,"m",0,"qg");
    place("parapet",summit.x-2,summit.y-3,5,1,"w");
    site("Telegrin","Telegrin · Marjan summit",summit.x-5,summit.y-4,summit.x+6,summit.y+6,summit.x+3,summit.y+2);
    landmark("teraca","Prva Vidilica","Prva Vidilica · Teraca Vidilica above Varoš",-47,37,7,4,{code:"h",front:2});
    landmark("smallChurch","Sv. Nikola na Marjanu","Sv. Nikola na Marjanu · Hill chapel",-62,47,4,4,{v:0});
    landmark("weatherStation",null,null,-70,41,6,4,{code:"h",front:2});
    landmark("zooCages",null,null,-66,31,9,5,{code:"c",front:2,court:"b"});
    // The botanical garden's beds.
    for(const [i,[x,y]] of [[-98,45],[-92,45],[-86,45],[-98,49],[-92,49],[-86,49]].entries())
      prop(i%2?"lavender":"gardenBeds",x,y,4,2,"m",i,"g");
    // Lookouts with a low wall and benches, and the saddle's picnic ground.
    for(const [x,y] of [[-96,26],[-72,24],[-194,42]]) {
      paint(x,y,6,4,"q","gb");
      prop("parapet",x,y,5,1,"w",0,"q");
      prop("bench",x+1,y+2,2,1,"m",0,"q");
    }
    landmark("cliffChapel","Šantine stine","Šantine stine · Cliffs and St Jerome’s hermitage",-231,31,7,5,{code:"c",front:2,court:"b"});
    landmark("smallChurch",null,null,-208,33,4,4,{v:5,front:2,court:"b"});
    landmark("smallChurch",null,null,-221,46,4,4,{v:7,front:2,court:"b"});

    // ------------------------------------------------ Veli Varoš
    // The parish church and its little square, then old stone houses packed
    // where the real ones stand, with a tile of lane round each.
    const [cx,cy]=landmark("varosChurch","Sv. Križ","Sv. Križ · Parish church of Veli Varoš",-15,23,8,6,{code:"h",front:4});
    for(const dx of [-1,8]) prop("stonePlanter",cx+dx,cy+8,1,1,"m",0,"q");
    prop("bench",cx+2,cy+8,2,1,"m",0,"q");
    prop("washline",cx+1,cy+15,5,1,null,0,"gp");
    landmark("smallChurch",null,null,-21,33,4,4,{v:4,front:1});
    const points=[];
    for(let i=0;i<MarjanData.houses.length;i+=4) points.push(MarjanData.houses.slice(i,i+4));
    // A footprint is open if it and the ring round it hold no other building.
    const roomFor=(x,y,w,d,open,near)=>all(x,y,w,d,open) && !spoken(x,y,w,d) && all(x-1,y-1,w+2,d+2,near);
    const inRow=(x,y,w,d)=>all(x,y,w,d,"gp") && !spoken(x,y,w,d) && all(x,y-1,w,1,"gpsqbvr") && all(x,y+d,w,1,"gpsqbvr");
    let n=0;
    const nudges=[[0,0],[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[2,0],[0,2],[-2,0],[0,-2]];
    function houses(filter,type,sizes,open,near,limit) {
      let count=0;
      for(const [px,py] of points) {
        if(count>=limit || !filter(px,py)) continue;
        const [w,d]=sizes[(n*7+count)%sizes.length];
        const spot=nudges.find(([dx,dy])=>near?roomFor(px-1+dx,py-1+dy,w,d,open,near):inRow(px-1+dx,py-1+dy,w,d));
        if(!spot) continue;
        const x=px-1+spot[0], y=py-1+spot[1];
        place(type,x,y,w,d,"h",n*37+Math.abs(x*3+y)%37);
        n++; count++;
      }
    }
    // Šperun, the little square where Veli Varoš meets the waterfront street.
    for(let y=42;y<46;y++) for(let x=-17;x<-13;x++) reserved.add(key(x,y));
    paint(-16,42,3,4,"q","gbevp");
    houses((x,y)=>inBox(x,y,varos),"stoneHouse",[[3,3],[4,3],[3,3],[2,3],[4,3]],"gp",null,200);
    // Fill the gaps the survey points leave in the old quarter.
    for(let y=varos[1]+1;y<varos[3]-3;y++) for(let x=varos[0];x<varos[2]-2;x++) {
      const w=2+Math.floor(noise(x,y,77)*2.6);
      if(noise(x,y,78)>.12 && inRow(x,y,w,3)) place("stoneHouse",x,y,w,3,"h",Math.abs(x*11+y*5)%97);
    }
    // Villas of Meje, Spinut and the slopes, each in a garden.
    const town=(x,y)=>!inBox(x,y,varos) && x<EDGE-4;
    houses((x,y)=>town(x,y) && y>52,"villa",[[5,4],[4,4],[6,4],[5,4],[5,5]],"g","gbvqs",170);
    houses((x,y)=>town(x,y) && y<=52 && x>-75,"villa",[[4,4],[5,4],[4,4]],"g","gbvqs",60);
    // Pools behind some of the villas and trees in the gardens.
    for(let y=-30;y<104;y+=3) for(let x=-205;x<EDGE-2;x+=4) {
      const m=noise(x,y,139);
      if(y<52 && x<-75) continue;
      if(m>.86 && roomFor(x,y,3,2,"g","gbvqe")) place("villaPool",x,y,3,2,"m",Math.floor(m*50));
    }

    // ------------------------------------------------ rock and pine
    // The white cliffs: the surveyed faces and the band under the western ridge.
    const cliffs=[...MarjanData.cliffs.map(pairs),[[-262,31],[-240,29],[-228,28],[-204,30],[-186,29],[-166,34],[-150,36]]];
    for(const line of cliffs) for(let i=1;i<line.length;i++) {
      const [ax2,ay2]=line[i-1], [qx,qy]=line[i], len=Math.hypot(qx-ax2,qy-ay2);
      for(let s=0;s<len;s+=3) {
        const x=Math.round(ax2+(qx-ax2)*s/len)-1, y=Math.round(ay2+(qy-ay2)*s/len)-1;
        if(all(x,y,3,2,"g") && all(x-1,y-1,5,4,"gbe")) place("karstWall",x,y,3,2,"c",Math.abs(x*7+y*3)%89);
      }
    }
    // Loose rock along the wild shores.
    for(const [k,d] of depth) {
      if(d!==1) continue;
      const [x,y]=k.split(",").map(Number);
      if(at(x,y)==="e" && noise(x,y,211)>.66 && ![-1,0,1].some(j=>[-1,0,1].some(i=>at(x+i,y+j)==="r"))) place("shoreRocks",x,y,1,1,null,Math.abs(x*13+y*7)%83);
    }
    // The olive terraces and vegetable plots under the western cliffs.
    for(let y=52;y<70;y+=3) for(let x=-224;x<-160;x+=4) {
      const m=noise(x,y,57);
      if(m>.45 && all(x-1,y-1,4,4,"g")) place("olive",x,y,2,2,"t");
    }
    // The woods: stands of pine packed edge to edge over the open hill, thickest
    // inside the surveyed woodland. Only some stands block a tile, never two
    // next to each other, so the wood stays open to walk through.
    const bare=[varos,[-64,-102,-16,6],[-314,30,-288,52],[-120,32,-102,50]];
    const planted=new Set();
    // A tree stands in front of whatever is north-west of it: keep landmarks in view.
    const hides=(x,y,reach,codes)=>{
      for(let j=y-reach;j<=y+1;j++) for(let i=x-reach;i<=x+1;i++) if(codes.includes(at(i,j))) return true;
      return false;
    };
    for(let y=-98;y<112;y+=2) for(let x=-312;x<-38;x+=2) {
      const px=x+(y>>1&1), py=y;
      const inWood=woods.some(w=>within(w,px+1,py+1));
      const town=(py>52 && px>-190) || px>-64;
      if(bare.some(box=>inBox(px,py,box)) || noise(x,y,33)>(inWood?.99:town?.8:.86)) continue;
      const offRoad=()=>{
        for(let j=py-2;j<py+4;j++) for(let i=px-2;i<px+4;i++) if(at(i,j)==="r") return false;
        return true;
      };
      if(!all(px,py,2,2,"g") || !all(px-1,py-1,4,4,town?"gebwtvsqp":"gebwtv") || !offRoad() || spoken(px,py,2,2) || hides(px,py,4,"c")) continue;
      place("forest",px,py,2,2,null,Math.abs(px*17+py*29)%101);
      for(let j=py;j<py+2;j++) for(let i=px;i<px+2;i++) planted.add(key(i,j));
      if(noise(x,y,35)>.45 && all(px-1,py-1,3,3,"gebw")) fill(px,py,1,1,"t");
    }
    // Single pines, cypresses and shrubs where a stand would not fit: along the
    // paths, in the gardens and at the edges of the town.
    for(let y=-98;y<112;y+=2) for(let x=-312;x<EDGE-1;x+=2) {
      const px=x+Math.floor(noise(x,y,41)*2), py=y+Math.floor(noise(x,y,42)*2), m=noise(x,y,43);
      if(inBox(px,py,[-116,36,-106,46]) || at(px,py)!=="g" || planted.has(key(px,py)) || spoken(px,py,1,1) ||
        !all(px-1,py-1,3,3,(py>52 && px>-190) || px>-64?"gebvsqpt":"gebvt") || hides(px,py,3,"c")) continue;
      const garden=(py>52 && px>-190) || px>-64;
      if(m<(garden?.22:.45)) continue;
      const type=m>.91?"cypress":garden?(m>.8?"oleander":m>.66?"palm":m>.44?"pine":m>.33?"olive":"cypress"):m>.85?"agave":"pine";
      // Trees may stand in clumps, but only one of a clump blocks its tile.
      const alone=!["t","m"].some(c=>[-1,0,1].some(j=>[-1,0,1].some(i=>at(px+i,py+j)===c)));
      place(type,px,py,1,1,alone?(type==="agave"?"m":"t"):null,Math.floor(m*97)%9);
    }

    site("Veli Varoš","Veli Varoš · The old stone quarter",-37,4,-1,47,...lot("Varoš lane",-10,33,1,1,"s"));
    site("Meje","Meje · Villas and gardens",-88,60,-74,90,...lot("Meje street",-82,83,1,1,"rv"));
    site("Zvončac","Zvončac · Waterfront roundabout",-72,84,-52,99,...lot("Zvončac pavement",-68,89,1,1,"rvq"));
  }

  // Names for the ground outside every destination.
  function district(x,y) {
    if(x>=EDGE || y<NORTH || y>SOUTH) return null;
    if(inBox(x,y,varos)) return "Veli Varoš";
    if(x>=-72 && y>=99) return "Sustipan";
    if(x>=-66 && y>=44 && gap(x,y,promenade)<22) return "Zapadna obala";
    if(x>=-200 && y>=56) return "Meje";
    if(x<-288 && y>=20) return "Rt Marjan";
    if(x>=-70 && y< -4) return "Spinut";
    return "Marjan";
  }
  return {summit,hotel,sites,promenade,terrain,paths,build,district,underRoads,streets,keep,pave};
})();
