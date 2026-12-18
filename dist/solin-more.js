"use strict";

// More of Solin and the foot of Klis: the villages along the old road to the
// fortress fill with stone houses, farmsteads, vineyards, olive groves, dry walls,
// a church, a tavern and a cemetery, where the map had only meadow and wood.
// Runs after Solin and Čiovo are stamped, clears the lone trees where it builds.
const SolinMore=(()=>{
  const {noise}=World;
  const sites=[];
  const REGION=[96,-292,238,-203];
  function build({fill,place,tile,objects}) {
    const [x0,y0,x1,y1]=REGION, rnd=(x,y,s)=>noise(x,y,s), K=(x,y)=>y*4000+x;
    const natural=new Set(["pine","olive","cypress","tamarisk","forest","agave","poplar","willow","karstWall"]);
    const trees=new Map(), used=new Set(), gone=new Set();
    for(const o of objects) {
      if(o.x>=x1+4 || o.x+o.w<x0-4 || o.y>=y1+4 || o.y+o.d<y0-4) continue;
      for(let j=0;j<o.d;j++) for(let i=0;i<o.w;i++) {
        if(natural.has(o.type)) { const k=K(o.x+i,o.y+j); const a=trees.get(k)??[]; a.push(o); trees.set(k,a); }
        else used.add(K(o.x+i,o.y+j));
      }
    }
    const ok=(x,y)=>"gbpt".includes(tile(x,y)) && !used.has(K(x,y));
    const open=(x,y,w,d,pad=0)=>{ for(let j=-pad;j<d+pad;j++) for(let i=-pad;i<w+pad;i++) { if(!ok(x+i,y+j) && !(["r","~","h","w","c","i","m","k"].includes(tile(x+i,y+j))===false && pad && (i<0||j<0||i>=w||j>=d) && !used.has(K(x+i,y+j)))) return false; } return true; };
    const clear=(x,y,w,d)=>{
      for(let j=0;j<d;j++) for(let i=0;i<w;i++) {
        const a=trees.get(K(x+i,y+j)); if(a) for(const o of a) gone.add(o);
        if(tile(x+i,y+j)==="t") fill(x+i,y+j,1,1,"g");
      }
    };
    const put=(type,x,y,w,d,code,variant)=>{ clear(x,y,w,d); place(type,x,y,w,d,code,variant); for(let j=0;j<d;j++) for(let i=0;i<w;i++) used.add(K(x+i,y+j)); };
    // distance from the nearest road tile
    const W=x1-x0, H=y1-y0, dist=new Uint8Array(W*H).fill(99), id=(x,y)=>(y-y0)*W+(x-x0);
    const queue=[];
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) if(tile(x,y)==="r") { dist[id(x,y)]=0; queue.push([x,y]); }
    for(let qi=0;qi<queue.length;qi++) {
      const [x,y]=queue[qi], d=dist[id(x,y)]; if(d>=16) continue;
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx=x+a, ny=y+b; if(nx<x0||nx>=x1||ny<y0||ny>=y1) continue; if(dist[id(nx,ny)]>d+1) { dist[id(nx,ny)]=d+1; queue.push([nx,ny]); } }
    }
    let houses=0, farms=0;
    // frontage along the roads: houses at 3..7 tiles from the carriageway
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
      const d=dist[id(x,y)];
      if(d<3 || d>8 || rnd(x,y,1501)>.36) continue;
      const sz=rnd(x,y,1502), w=3+Math.floor(sz*3), dd=3+Math.floor(rnd(x,y,1503)*2);
      if(!open(x,y,w,dd,1)) continue;
      const k=rnd(x,y,1504);
      const type=k<.5?"trogirHouse":k<.72?"trogirFarm":k<.86?"trogirVilla":"trogirShop";
      put(type,x,y,w,dd,"h",Math.floor(sz*997)+x*3); houses++;
      if(rnd(x,y,1505)<.28 && open(x+w,y,2,1)) put("ciovoLaundry",x+w,y,2,1,null,Math.floor(rnd(x,y,1506)*60));
      if(rnd(x,y,1507)<.3 && open(x-1,y+dd,1,1)) put("cat",x-1,y+dd,1,1,null,Math.floor(rnd(x,y,1508)*60));
      if(rnd(x,y,1509)<.34 && open(x+w,y+dd,1,1)) { const t=rnd(x,y,1510); put(t<.5?"olive":t<.8?"cypress":"palm",x+w,y+dd,1,1,"t",Math.floor(t*60)); }
    }
    // farmsteads and fields further out
    for(let y=y0;y<y1;y+=14) for(let x=x0;x<x1;x+=20) {
      const jx=x+Math.floor(rnd(x,y,1520)*8), jy=y+Math.floor(rnd(x,y,1521)*6), d=dist[id(Math.min(x1-1,jx),Math.min(y1-1,jy))], k=rnd(jx,jy,1522);
      if(d<5 || d>16) continue;
      if(k<.30 && open(jx,jy,6,12)) put("trogirVineyard",jx,jy,6,12,null,Math.floor(k*900)), put("trogirVineyard",jx+7,jy,6,12,null,Math.floor(k*700)), farms++;
      else if(k<.5) { for(let j=0;j<12;j+=3) for(let i=0;i<14;i+=3) if(open(jx+i,jy+j,1,1) && rnd(jx+i,jy+j,1523)>.1) put("olive",jx+i,jy+j,1,1,"t",Math.floor(rnd(jx+i,jy+j,1524)*40)); farms++; }
      else if(k<.72 && open(jx,jy,5,4) ) { put("trogirFarm",jx,jy,5,4,"h",Math.floor(k*900)); if(open(jx+6,jy,5,4)) put("trogirBarn",jx+6,jy,5,4,"h",Math.floor(k*500)); if(open(jx+12,jy+1,4,3)) put("trogirYard",jx+12,jy+1,4,3,null,2); farms++; }
      else if(k<.82 && open(jx,jy,7,5)) put("ciovoSheepPen",jx,jy,7,5,"m",3);
      else if(k<.9 && open(jx,jy,8,6)) put("trogirHayfield",jx,jy,8,6,null,Math.floor(k*300));
    }
    // dry-stone walls along some of the lanes, with gaps
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
      const d=dist[id(x,y)];
      if(d===3 && rnd(x,y,1530)<.05 && open(x,y,4,1) && rnd(x,y,1531)>.3) put("stoneWall",x,y,4,1,"m",0);
    }
    // the church, the tavern and the cemetery of Klis Varoš
    const spot=(w,d,cx,cy,r,seed)=>{ for(let t=0;t<200;t++) { const x=cx+Math.floor((rnd(t,seed,1541)-.5)*2*r), y=cy+Math.floor((rnd(seed,t,1542)-.5)*2*r); if(dist[id(Math.max(x0,Math.min(x1-1,x)),Math.max(y0,Math.min(y1-1,y)))]<=8 && open(x,y,w,d,1)) return [x,y]; } return null; };
    const c=spot(6,7,212,-222,16,1); if(c) { put("trogirVillageChurch",c[0],c[1],6,7,"h",12); fill(c[0]-1,c[1]+7,8,2,"q"); sites.push({name:"Crkva sv. Ante, Klis",title:"Crkva sv. Ante · Parish church of Klis",approach:[c[0]+3,c[1]+9],bounds:[c[0]-1,c[1]-1,c[0]+7,c[1]+9]}); }
    const kb=spot(6,5,200,-226,14,2); if(kb) { put("ciovoKonoba",kb[0],kb[1],6,5,"h",7); sites.push({name:"Konoba Klis",title:"Konoba pod tvrđavom · Tavern below the fortress",approach:[kb[0]+3,kb[1]+6],bounds:[kb[0]-1,kb[1]-1,kb[0]+7,kb[1]+6]}); }
    const cm=spot(24,14,150,-262,18,3); if(cm) { put("trogirCemetery",cm[0],cm[1],24,14,"m",3); fill(cm[0]+11,cm[1]+13,3,1,"q"); sites.push({name:"Groblje Rupotina",title:"Groblje Rupotina · Cemetery",approach:[cm[0]+12,cm[1]+15],bounds:[cm[0],cm[1],cm[0]+24,cm[1]+14]}); }
    const ch=spot(5,5,170,-240,16,4); if(ch) { put("ciovoHillChapel",ch[0],ch[1],5,5,"h",9); }
    // the trees we displaced are gone; thin the rest of the wood so it reads as fields and orchards
    for(const o of gone) { const i=objects.indexOf(o); if(i>=0) objects.splice(i,1); }
    return {houses,farms};
  }
  return {build,sites,REGION};
})();
