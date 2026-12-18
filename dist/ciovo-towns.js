"use strict";

// The villages of Čiovo: Mastrinka, Arbanija, Žedno, Slatine, Okrug Gornji, Okrug
// Donji and Prizidnica. The island is pine wood on the map; each village clears its
// own patch, lays lanes up the slope from the coast road, packs it with houses that
// thin out towards the edge, and then gets what it is known for — marinas, beaches,
// the monastery, taverns, sheep pens, nets, kiosks, washing lines, parked cars and cats.
const CiovoTowns=(()=>{
  const {noise}=World;
  const sites=[];
  const TOWNS=[
    // name, centre x, y, rx, ry, what it has
    {name:"Mastrinka",x:-763,y:-4,rx:34,ry:14,has:["beach","hotel","marina","kiosk"],title:"Mastrinka · beach resort"},
    {name:"Arbanija",x:-689,y:-5,rx:30,ry:14,has:["monastery","harbour","nets","konoba"],title:"Arbanija · fishing village"},
    {name:"Mavarštica",x:-624,y:14,rx:44,ry:16,has:["beach","kiosk","konoba","chapel","marina"],title:"Mavarštica · bay"},
    {name:"Žedno",x:-741,y:27,rx:20,ry:14,has:["chapel","sheep","konoba","orchard"],title:"Žedno · hamlet above the bay"},
    {name:"Slatine",x:-558,y:58,rx:40,ry:20,has:["marina","hotel","beach","harbour","kiosk","konoba","chapel"],title:"Slatine · marina and resort"},
    {name:"Okrug Gornji",x:-847,y:72,rx:28,ry:38,has:["beach","hotel","marina","konoba","kiosk","chapel","volley"],title:"Okrug Gornji · Copacabana"},
    {name:"Okrug Donji",x:-1018,y:74,rx:28,ry:12,has:["harbour","nets","konoba","chapel","sheep"],title:"Okrug Donji · old harbour"},
    {name:"Prizidnica",x:-418,y:143,rx:15,ry:8,has:["harbour","nets","chapel"],title:"Prizidnica · cove"}
  ];

  function build({fill,place,tile,objects}) {
    const used=new Set(), K=(x,y)=>y*4000+x;
    const mark=(x,y,w,d)=>{ for(let j=0;j<d;j++) for(let i=0;i<w;i++) used.add(K(x+i,y+j)); };
    const rnd=(x,y,s)=>noise(x,y,s);
    const stats={};
    const isW=(x,y)=>tile(x,y)==="~";
    const open=(x,y,w,d,codes="gb",pad=0)=>{
      for(let j=-pad;j<d+pad;j++) for(let i=-pad;i<w+pad;i++) {
        if(used.has(K(x+i,y+j))) return false;
        const inner=i>=0 && j>=0 && i<w && j<d;
        if(inner && !codes.includes(tile(x+i,y+j))) return false;
        if(!inner && ["~","h","r","w","c"].includes(tile(x+i,y+j))) return false;
      }
      return true;
    };
    const nearRoad=(x,y,r)=>{ for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) if("rv".includes(tile(x+i,y+j))) return true; return false; };
    const put=(type,x,y,w,d,code,variant)=>{ place(type,x,y,w,d,code,variant); mark(x,y,w,d); };
    const natural=new Set(["forest","pine","agave","karstWall","olive","cypress","tamarisk","shoreRocks"]);

    for(const T of TOWNS) {
      const inside=(x,y,k=1)=>{ const u=(x-T.x)/(T.rx*k), v=(y-T.y)/(T.ry*k); return u*u+v*v<=1; };
      // clear the wood
      for(let i=objects.length-1;i>=0;i--) {
        const o=objects[i];
        if(!natural.has(o.type)) continue;
        if(inside(o.x+o.w/2,o.y+o.d/2,1.05)) { objects.splice(i,1); for(let j=0;j<o.d;j++) for(let k=0;k<o.w;k++) if("tm".includes(tile(o.x+k,o.y+j))) fill(o.x+k,o.y+j,1,1,"g"); }
      }
      // ground: earth under the settled part, grass at the margin; paths from the road
      const coast=[], roadTiles=[];
      for(let y=Math.floor(T.y-T.ry-10);y<=T.y+T.ry+10;y++) for(let x=Math.floor(T.x-T.rx-2);x<=T.x+T.rx+2;x++) {
        const c=tile(x,y);
        if(c==="r" && inside(x,y,1.2)) roadTiles.push([x,y]);
        if(!"gbepa".includes(c)) continue;
        // the shore may lie just outside the ellipse (the road runs between it and the houses)
        if(!inside(x,y) && !(Math.abs(x-T.x)<=T.rx && Math.abs(y-T.y)<=T.ry+8)) continue;
        if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>isW(x+a,y+b))) coast.push([x,y]);
      }
      // lanes: every ~9 tiles inland from the road, one tile wide, earth
      const lanes=[];
      for(const [rx,ry] of roadTiles) {
        if(rnd(rx,ry,1001)<.07 && (rx*7+ry*3)%3===0) {
          // head away from the water: pick the direction whose far end is farthest from the sea
          let best=null;
          for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]) {
            let n=0; while(n<10 && "gbp".includes(tile(rx+dx*(n+2),ry+dy*(n+2)))) n++;
            if(n>5 && (!best || n>best.n)) best={dx,dy,n};
          }
          if(best) lanes.push([rx,ry,best]);
        }
      }
      for(const [rx,ry,b] of lanes) for(let n=2;n<2+b.n;n++) { const x=rx+b.dx*n, y=ry+b.dy*n; if("gb".includes(tile(x,y)) && inside(x,y,1.1)) { fill(x,y,1,1,"p"); used.add(K(x,y)); } }
      for(const [x,y] of roadTiles) used.add(K(x,y));

      // monastery, chapel, taverns, sheep, kiosks, nets: inland points of interest
      const spot=(w,d,seed,codes="gbp")=>{
        for(let tries=0;tries<500;tries++) {
          const x=Math.floor(T.x-T.rx*.8+rnd(tries,seed,1041)*T.rx*1.6), y=Math.floor(T.y-T.ry*.8+rnd(seed,tries,1042)*T.ry*1.6);
          if(inside(x,y,.95) && open(x,y,w,d,codes,tries<250?1:0) && !nearRoad(x,y,0) && !nearRoad(x+w-1,y+d-1,0)) return [x,y];
        }
        return null;
      };
      const siteList0=[];
      if(has(T,"monastery")) { const s=spot(10,7,1); if(s) { put("ciovoMonastery",s[0],s[1],10,7,"h",3); siteList0.push(["Samostan sv. Križa","Franjevački samostan sv. Križa · Holy Cross monastery",[s[0]+5,s[1]+8],[s[0]-1,s[1]-1,s[0]+11,s[1]+9]]); } }
      if(has(T,"chapel")) { const s=spot(5,5,2); if(s) { put("ciovoHillChapel",s[0],s[1],5,5,"h",4); siteList0.push([T.name+" – kapelica",T.name+" · chapel",[s[0]+2,s[1]+6],[s[0]-1,s[1]-1,s[0]+6,s[1]+6]]); } }
      if(has(T,"konoba")) { const s=spot(6,5,3); if(s) { put("ciovoKonoba",s[0],s[1],6,5,"h",5); siteList0.push(["Konoba "+T.name,"Konoba · tavern",[s[0]+3,s[1]+6],[s[0]-1,s[1]-1,s[0]+7,s[1]+6]]); } }
      if(has(T,"sheep")) { const s=spot(7,5,4); if(s) put("ciovoSheepPen",s[0],s[1],7,5,"m",7); }
      for(const [,,,bounds] of siteList0) mark(bounds[0]+1,bounds[1]+1,bounds[2]-bounds[0]-2,bounds[3]-bounds[1]-2);
      // houses: jittered grid, probability falling off with distance from the centre
      let n=0;
      for(let py=Math.floor(T.y-T.ry);py<=T.y+T.ry;py++) for(let px=Math.floor(T.x-T.rx);px<=T.x+T.rx;px++) {
        if(!inside(px,py,.98)) continue;
        const u=(px-T.x)/T.rx, v=(py-T.y)/T.ry, r2=u*u+v*v, p=.55-r2*.3;
        if(rnd(px,py,1004)>p) continue;
        const sz=rnd(px,py,1005);
        let w=0,d=0;
        for(const [tw,td] of [[5+Math.floor(sz*2),4],[4,4],[4,3],[3,3]]) if(open(px,py,tw,td,"gbp",1) && !nearRoad(px,py,1) && !nearRoad(px+tw-1,py+td-1,1)) { w=tw; d=td; break; }
        if(!w) continue;
        const k=rnd(px,py,1007), seaward=[[0,d],[w,0],[-1,0],[0,-1]].some(([a,b])=>isW(px+a+1,py+b+1));
        let type="trogirHouse";
        if(has(T,"hotel") && r2<.4 && k<.14 && w>=4 && d>=4) type="ciovoResort";
        else if(k<.34) type="ciovoVilla";
        else if(k<.46 && w>=4) type="trogirFlats";
        else if(k<.52 && r2<.5) type="trogirShop";
        if(type==="ciovoResort" && !open(px,py,6,5,"gbp",1)) type="trogirHouse";
        const ww=type==="ciovoResort"?6:type==="ciovoVilla"?Math.max(5,w+1):w, dd=type==="ciovoResort"?5:type==="ciovoVilla"?Math.max(4,d):d;
        if(!open(px,py,ww,dd,"gbp",1)) continue;
        put(type,px,py,ww,dd,"h",Math.floor(sz*997)+px*3);
        n++;
        // a tub or a laundry line at the corner, a cat on the step
        if(rnd(px,py,1008)<.18 && open(px+ww,py,2,1,"gbp")) put("ciovoLaundry",px+ww,py,2,1,null,Math.floor(rnd(px,py,1009)*60));
        if(rnd(px,py,1010)<.22 && open(px-1,py+dd,1,1,"gbp")) put("cat",px-1,py+dd,1,1,null,Math.floor(rnd(px,py,1011)*60));
        if(rnd(px,py,1012)<.16 && open(px+1,py+dd,1,1,"gbp")) put("parkedCar",px+1,py+dd,1,2,"m",Math.floor(rnd(px,py,1013)*20));
        if(rnd(px,py,1014)<.3 && open(px+ww,py+dd-1,1,1,"gbp")) { const t=rnd(px,py,1015); put(t<.4?"olive":t<.7?"cypress":"palm",px+ww,py+dd-1,1,1,"t",Math.floor(t*60)); }
      }
      stats[T.name]=n;
      // coast furniture: lamps and benches on the shore road, palms on the front
      const pave=coast.filter(([x,y])=>"gbpae".includes(tile(x,y)));
      // marina or harbour: piers into the water with boats on both sides
      const water=(x,y,w,d)=>{ for(let j=0;j<d;j++) for(let i=0;i<w;i++) if(!isW(x+i,y+j) || used.has(K(x+i,y+j))) return false; return true; };
      const boat=(type,x,y,w,d,dir,style)=>{ if(!water(x,y,w,d)) return false; mark(x,y,w,d); place(type,x,y,w,d,null,dir*10+style); return true; };
      const piers=[];
      if(has(T,"marina") || has(T,"harbour")) {
        // coastal tiles where the sea lies to the north: piers run north; to the south: piers run south
        let last=-1e9;
        for(const [x,y] of pave.sort((a,b)=>a[0]-b[0])) {
          if(x-last<7) continue;
          for(const dir of [-1,1]) {
            const len=has(T,"marina")?9:6;
            if(!isW(x,y+dir)) continue;
            const x0=x, y0=dir<0?y-len:y+1;
            if(!water(x0,dir<0?y0:y0,2,len-(dir<0?1:0))) continue;
            place("trogirPier",x0,y0,2,len,"j",x0); mark(x0,y0,2,len);
            for(let k=0;k+3<len;k+=4) {
              const kind=rnd(x0,k,1021), type=kind<.25?"trogirSloop":kind<.5?"trogirRunabout":kind<.7?"trogirRib":kind<.9?"trogirFisher":"trogirGulet";
              const dd=type==="trogirSloop"||type==="trogirFisher"?5:type==="trogirGulet"?7:4, ww=type==="trogirGulet"?3:2;
              const yy=dir<0?y0+k:y0+k;
              boat(type,x0-ww-(ww>2?0:0)+0,yy,ww,Math.min(dd,len-k),dir<0?12:4,Math.floor(rnd(x0,k,1022)*10));
              boat(type,x0+2,yy,ww,Math.min(dd,len-k),dir<0?12:4,Math.floor(rnd(x0,k,1023)*10));
            }
            piers.push([x0,y0]); last=x; break;
          }
        }
        // an office and a fuel pump on the quay
        if(piers.length && has(T,"marina")) {
          const [px,py]=piers[0];
          for(const [ox,oy] of [[-6,-3],[-6,2],[4,-3],[4,2],[-5,-6],[4,-6]]) if(open(px+ox,py+oy,4,3,"gbp") && !nearRoad(px+ox,py+oy,0)) { put("harbourOffice",px+ox,py+oy,4,3,"h",1); break; }
        }
        // a few boats at anchor off the shore
        for(let i=0;i<14;i++) {
          const bx=Math.floor(T.x-T.rx+rnd(i,T.x,1024)*T.rx*2), by=Math.floor(T.y+(rnd(i,T.y,1025)<.5?-1:1)*(T.ry+3+rnd(i,T.x,1026)*6));
          const type=["trogirGajeta","trogirSloop","trogirRunabout","trogirFisher"][i%4];
          boat(type,bx,by,2,type==="trogirSloop"||type==="trogirFisher"?5:3,Math.floor(rnd(i,by,1027)*16),i%10);
        }
      }
      if(has(T,"harbour") && pave.length) {
        // a stone wharf, fishing boats along it, nets and a konoba
        const [wxx,wyy]=pave[Math.floor(pave.length/2)];
        for(let k=0;k<4;k++) {
          const [cx,cy]=pave[Math.floor(rnd(k,T.x,1031)*pave.length)];
          const south=isW(cx,cy+1);
          if(!south) continue;
          if(open(cx-2,cy,4,1,"gbpe")) place("ciovoWharf",cx-2,cy,4,1,"k",k), mark(cx-2,cy,4,1);
          boat("trogirFisher",cx-1,cy+2,2,5,4,k+1); boat("trogirGajeta",cx+2,cy+2,2,3,4,k+4);
        }
      }
      // beach: sand and loungers, volleyball, a beach bar
      if(has(T,"beach")) {
        let placed=0;
        for(const [x,y] of pave.filter((_,i)=>i%3===0)) {
          if(placed>7) break;
          for(let j=-1;j<=3;j++) for(let i=-3;i<=3;i++) if("gbp".includes(tile(x+i,y+j)) && !used.has(K(x+i,y+j)) && Math.abs(i)+Math.abs(j)<5 && !nearRoad(x+i,y+j,0)) fill(x+i,y+j,1,1,"a");
          const wdir=[[0,1],[0,-1],[1,0],[-1,0]].find(([a,b])=>isW(x+a,y+b));
          if(!wdir) continue;
          const [ix,iy]=[-wdir[0],-wdir[1]];                                   // inland
          const order=[["ciovoLoungers",4,3],["ciovoBeachBar",5,3],["ciovoVolley",5,5],["ciovoLoungers",4,3]];
          for(let t=0;t<order.length;t++) {
            const [type,tw0,td0]=order[(placed+t)%order.length];
            if(type==="ciovoVolley" && !has(T,"volley")) continue;
            const tw=ix?td0:tw0, td=ix?tw0:td0;                               // turn it to face the sea
            const bx=ix>0?x:ix<0?x-tw+1:x-Math.floor(tw/2), by=iy>0?y:iy<0?y-td+1:y-Math.floor(td/2);
            if(open(bx,by,tw,td,"abgpe")) { put(type,bx,by,tw,td,type==="ciovoBeachBar"?"m":null,placed); placed++; break; }
          }
        }
      }
      const siteList=siteList0;
      if(has(T,"volley")) {                      // a volleyball court on the sand, wherever it fits
        search2: for(const [x,y] of pave) for(let r=0;r<=10;r++) for(const [a,b] of [[0,r],[0,-r],[r,0],[-r,0]]) if(open(x+a,y+b,5,5,"abgpe")) { put("ciovoVolley",x+a,y+b,5,5,null,3); break search2; }
      }
      if(has(T,"kiosk")) for(let i=0;i<2;i++) { const s=spot(2,2,10+i); if(s) put("ciovoStand",s[0],s[1],2,2,"m",i+3); }
      if(has(T,"nets")) for(let i=0;i<3;i++) { const s=spot(4,2,20+i,"gbpa"); if(s) put("ciovoNets",s[0],s[1],4,2,null,i); }
      if(has(T,"orchard")) for(let i=0;i<40;i++) { const x=Math.floor(T.x-T.rx+rnd(i,T.x,1051)*T.rx*2), y=Math.floor(T.y-T.ry+rnd(T.x,i,1052)*T.ry*2); if(inside(x,y,.9) && open(x,y,1,1,"g",1) && !nearRoad(x,y,1)) put(i%5?"olive":"cypress",x,y,1,1,"t",i); }
      // scattered life: gulls on the shore, trees in the yards, a few more cats, scooters
      for(let i=0;i<pave.length;i+=5) { const [x,y]=pave[i]; if(!used.has(K(x,y)) && rnd(x,y,1061)<.5) put("gull",x,y,1,1,null,Math.floor(rnd(x,y,1062)*90)); }
      for(let y=T.y-T.ry;y<=T.y+T.ry;y++) for(let x=T.x-T.rx;x<=T.x+T.rx;x++) {
        const c=rnd(x,y,1071);
        if(c<.06 && inside(x,y,1.05) && open(x,y,1,1,"gb",1) && !nearRoad(x,y,1)) { const t=rnd(x,y,1072); put(t<.35?"olive":t<.6?"cypress":t<.8?"palm":"oleander",x,y,1,1,t<.8?"t":"m",Math.floor(t*60)); }
        else if(c>.992 && open(x,y,1,1,"gbp")) put(rnd(x,y,1073)<.5?"scooter":"cat",x,y,1,1,null,Math.floor(c*5000)%60);
      }
      // street lamps along the road where it passes the village
      for(let i=0;i<roadTiles.length;i+=9) {
        const [x,y]=roadTiles[i];
        for(const [dx,dy] of [[0,2],[0,-2],[2,0],[-2,0]]) if("gbvp".includes(tile(x+dx,y+dy)) && !used.has(K(x+dx,y+dy))) { put("streetLamp",x+dx,y+dy,1,1,"m",0); break; }
      }
      let ap=[Math.round(T.x),Math.round(T.y)];
      search: for(const codes of ["rpv","bgk"]) for(let r=0;r<24;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) if(Math.max(Math.abs(i),Math.abs(j))===r && codes.includes(tile(ap[0]+i,ap[1]+j)) && !used.has(K(ap[0]+i,ap[1]+j))) { ap=[ap[0]+i,ap[1]+j]; break search; }
      for(const [name,title,approach,bounds] of siteList) sites.push({name,title,approach,bounds});
      sites.push({name:T.name,title:T.title,approach:ap,bounds:[Math.round(T.x-T.rx),Math.round(T.y-T.ry),Math.round(T.x+T.rx),Math.round(T.y+T.ry)],mapOverview:true});
    }
    return stats;
  }
  const has=(T,k)=>T.has.includes(k);
  return {build,sites,TOWNS};
})();
