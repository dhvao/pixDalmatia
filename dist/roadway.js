// The roads of the Trogir side. Every road is a line with a width; all of them
// are drawn together from the distance to the nearest one, so kerbs run smooth,
// pavements never cross a carriageway and junctions join with rounded corners.
// The tiles keep deciding where people walk and cars drive; the ground under a
// road is painted as the land it runs through, so no tile steps show.
// Split's streets are stamped by their own plans and only drawn here (`town`).
const Roadway=(()=>{
  const PAVE=.95, KERB=.17, CHUNK=6, STEP=.5, BLEND=1.4, ROUND=7;
  const DASH=1.3, GAP=1.9;
  const roads=[], lanes=[];
  // Town streets waiting for `finish`, and the land to paint round them.
  const towns=[], around=new Map();
  // Tile -> the land a road was laid over.
  const under=new Map(), key=(x,y)=>y*8192+x;

  // Corners are rounded off; the two ends stay exactly where they were put.
  function ease(points,round=ROUND) {
    const out=[points[0]];
    for(let i=1;i<points.length-1;i++) {
      const p=points[i], a=points[i-1], b=points[i+1];
      const la=Math.hypot(a[0]-p[0],a[1]-p[1]), lb=Math.hypot(b[0]-p[0],b[1]-p[1]);
      if(!la || !lb) continue;
      const ka=Math.min(round,la/2)/la, kb=Math.min(round,lb/2)/lb;
      const s=[p[0]+(a[0]-p[0])*ka,p[1]+(a[1]-p[1])*ka], e=[p[0]+(b[0]-p[0])*kb,p[1]+(b[1]-p[1])*kb];
      for(let k=0;k<=6;k++) {
        const t=k/6, u=1-t;
        out.push([u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]]);
      }
    }
    out.push(points.at(-1));
    return out.filter((p,i)=>!i || Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1])>.01);
  }
  function segmentDistance(x,y,a,b) {
    const dx=b[0]-a[0], dy=b[1]-a[1], l=dx*dx+dy*dy;
    const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0;
    return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
  }

  // `points` are in map tiles; `half` is the asphalt either side of the line.
  // The tiles under it become road where their code is in `over`.
  // `quay` builds the road out on stone where its edge would hang over water;
  // `claim` takes over tiles an older road already paved, verges and all.
  function lay({fill,tile},points,half,{pavement=true,dash=true,over="gbevatm",quay=false,claim=false}={}) {
    if(points.length<2) return;
    const line=ease(points);
    roads.push({line,half,pavement,dash,claim});
    // Each tile's distance from the whole line, not from one length of it.
    const wide=half+(claim?3:quay?PAVE:0), near=new Map();
    for(let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i], dx=b[0]-a[0], dy=b[1]-a[1];
      for(let y=Math.floor(Math.min(a[1],b[1])-wide);y<=Math.max(a[1],b[1])+wide;y++)
        for(let x=Math.floor(Math.min(a[0],b[0])-wide);x<=Math.max(a[0],b[0])+wide;x++) {
          const d=segmentDistance(x+.5,y+.5,a,b);
          if(d>wide) continue;
          // Past either end an older road carries on.
          const along=((x+.5-a[0])*dx+(y+.5-a[1])*dy)/(dx*dx+dy*dy);
          const beyond=i===1 && along<0 || i===line.length-1 && along>1;
          const k=key(x,y), was=near.get(k);
          if(!was || d<was.d) near.set(k,{x,y,d,beyond});
        }
    }
    for(const [k,{x,y,d,beyond}] of near) {
      const code=tile(x,y);
      if(d<=half) {
        if(code==="~" && quay) { under.set(k,"k"); fill(x,y,1,1,"r"); }
        else if(code==="r") { if(claim && !under.has(k)) under.set(k,"g"); }
        else if(over.includes(code)) { under.set(k,code); fill(x,y,1,1,"r"); }
      } else {
        // The stone under the pavement, and the old kerbs out to grass.
        if(quay && code==="~") fill(x,y,1,1,"k");
        // Traffic keeps the whole old road; only its look goes.
        if(claim && !beyond && !under.has(k)) {
          if(code==="r") under.set(k,"g");
          else if(code==="v") fill(x,y,1,1,"g");
        }
      }
    }
  }

  // A street whose tiles another plan has already laid: drawn only, and only
  // where the ground under its line really is road. `round` 0 takes a line
  // that is a curve already.
  function town(points,half,{pave=PAVE,dash=true,round=4}={}) {
    towns.push({points,half,pave,dash,round});
  }
  // The stretches of a line that lie on road tiles.
  function onRoad(line,tile) {
    const pieces=[];
    let piece=[], off=[];
    const close=()=>{ if(piece.length>1) pieces.push(piece); piece=[]; off=[]; };
    for(let i=1;i<line.length;i++) {
      const [a,b]=line[i-1], [c,d]=line[i], count=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)*2));
      for(let k=(i===1?0:1);k<=count;k++) {
        const p=[a+(c-a)*k/count,b+(d-b)*k/count];
        if(tile(Math.floor(p[0]),Math.floor(p[1]))==="r") {
          piece.push(...off,p); off=[];
        } else if(piece.length) {
          // A gap of a tile or so (a stray verge) does not break the street.
          off.push(p);
          if(off.length>4) close();
        }
      }
    }
    close();
    // Points along a straight run add nothing but work.
    return pieces.map(list=>list.filter((p,i)=>{
      if(!i || i===list.length-1) return true;
      const a=list[i-1], b=list[i+1];
      return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-6;
    })).filter(l=>Math.hypot(l.at(-1)[0]-l[0][0],l.at(-1)[1]-l[0][1])>1 || l.length>2);
  }
  // Take in the town streets, and find the land to show round each one instead
  // of its stepped asphalt and verge tiles: whatever lies nearest beyond them.
  function settle(tile,ground,{west,north}) {
    const near=new Set();
    for(const street of towns) for(const line of onRoad(ease(street.points,street.round),tile)) {
      roads.push({line,half:street.half,pave:street.pave,pavement:true,dash:street.dash,claim:true});
      const wide=street.half+2.2;
      for(let i=1;i<line.length;i++) {
        const a=line[i-1], b=line[i];
        for(let y=Math.floor(Math.min(a[1],b[1])-wide);y<=Math.max(a[1],b[1])+wide;y++)
          for(let x=Math.floor(Math.min(a[0],b[0])-wide);x<=Math.max(a[0],b[0])+wide;x++)
            if(segmentDistance(x+.5,y+.5,a,b)<=wide && "rv".includes(ground(x,y) ?? "~") && !under.has(key(x,y))) near.add(key(x,y));
      }
    }
    towns.length=0;
    const at=k=>{ const y=Math.floor((k+4096)/8192); return [k-y*8192,y]; };
    const NEXT=[[1,0],[-1,0],[0,1],[0,-1]];
    let front=[];
    for(const k of near) {
      const [x,y]=at(k);
      // By the water it is a stone quay, never grass hanging over the sea.
      if([-1,0,1].some(j=>[-1,0,1].some(i=>ground(x+i,y+j)==="~"))) { around.set(k,"k"); front.push(k); continue; }
      for(const [i,j] of NEXT) {
        const code=ground(x+i,y+j);
        if(code===undefined || "rv~".includes(code) || near.has(key(x+i,y+j))) continue;
        around.set(k,"mt".includes(code)?"g":code); front.push(k); break;
      }
    }
    while(front.length) {
      const next=[];
      for(const k of front) {
        const [x,y]=at(k);
        for(const [i,j] of NEXT) {
          const n=key(x+i,y+j);
          if(near.has(n) && !around.has(n)) { around.set(n,around.get(k)); next.push(n); }
        }
      }
      front=next;
    }
  }

  // A dirt lane: the same smooth line in earth, still open ground underfoot.
  function track({fill,tile},points,half) {
    if(points.length<2) return;
    const line=ease(points);
    lanes.push({line,half});
    for(let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i];
      for(let y=Math.floor(Math.min(a[1],b[1])-half);y<=Math.max(a[1],b[1])+half;y++)
        for(let x=Math.floor(Math.min(a[0],b[0])-half);x<=Math.max(a[0],b[0])+half;x++) {
          if(segmentDistance(x+.5,y+.5,a,b)>half) continue;
          const code=tile(x,y);
          if(code!=="g" && code!=="e") continue;
          under.set(key(x,y),code);
          fill(x,y,1,1,"b");
        }
    }
  }

  // A later plan rewrites a rectangle: the roads laid there before go with it.
  function erase(x0,y0,x1,y1) {
    const inside=([x,y])=>x>x0 && x<x1 && y>y0 && y<y1;
    for(let n=roads.length-1;n>=0;n--) {
      const road=roads[n], pieces=[[]];
      const fine=[];
      for(let i=1;i<road.line.length;i++) {
        const [a,b]=road.line[i-1], [c,d]=road.line[i], count=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)));
        for(let k=(i===1?0:1);k<=count;k++) fine.push([a+(c-a)*k/count,b+(d-b)*k/count]);
      }
      for(const p of fine) {
        if(!inside(p)) pieces.at(-1).push(p);
        else if(pieces.at(-1).length) pieces.push([]);
      }
      // A few tiles left over beside the box would be a road from nowhere.
      roads.splice(n,1,...pieces.filter(l=>l.length>14 || pieces.length===1 && l.length>1).map(line=>({...road,line})));
    }
    for(let n=lanes.length-1;n>=0;n--) if(lanes[n].line.some(inside)) lanes.splice(n,1);
    for(const k of under.keys()) {
      const y=Math.floor((k+4096)/8192), x=k-y*8192;
      if(inside([x+.5,y+.5])) under.delete(k);
    }
  }

  // The ground code to draw beneath the roads.
  function beneath(surfaces,west,north) {
    const out=surfaces.slice(), copied=new Set();
    for(const [k,code] of under) {
      const y=Math.floor((k+4096)/8192), x=k-y*8192, row=y-north;
      if(!"rb".includes(surfaces[row]?.[x-west] ?? " ") || code==="~") continue;
      if(!copied.has(row)) { out[row]=out[row].slice(); copied.add(row); }
      out[row][x-west]=code==="v" || code==="t" || code==="m"?"g":code;
    }
    for(const [k,code] of around) {
      const y=Math.floor((k+4096)/8192), x=k-y*8192, row=y-north;
      if(!"rv".includes(surfaces[row]?.[x-west] ?? " ")) continue;
      if(!copied.has(row)) { out[row]=out[row].slice(); copied.add(row); }
      out[row][x-west]=code;
    }
    return out;
  }

  // The part of a chunk where `value` is below zero, as flat quads.
  function march(x0,y0,value,allow,kind,z,quads,painted=null) {
    const cells=CHUNK/STEP, grid=[];
    for(let j=0;j<=cells;j++) for(let i=0;i<=cells;i++) grid.push(value(x0+i*STEP,y0+j*STEP,i,j));
    const at=(i,j)=>grid[j*(cells+1)+i];
    const push=points=>{
      for(let k=1;k+1<points.length;k+=2) quads.push({kind,z,points:[points[0],points[k],points[k+1],points[k+2] ?? points[k+1]]});
    };
    for(let j=0;j<cells;j++) {
      let run=null;
      const flush=i=>{
        if(run===null) return;
        const a=x0+run*STEP, b=x0+i*STEP, c=y0+j*STEP;
        push([[a,c],[b,c],[b,c+STEP],[a,c+STEP]]);
        run=null;
      };
      for(let i=0;i<cells;i++) {
        const v=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];
        const x=x0+i*STEP, y=y0+j*STEP;
        const inside=v.filter(d=>d<0).length;
        if(!inside || !allow(Math.floor(x+.01),Math.floor(y+.01))) { flush(i); continue; }
        if(inside===4) {
          painted?.(Math.floor(x),Math.floor(y));
          run??=i;
          continue;
        }
        flush(i);
        const corners=[[x,y],[x+STEP,y],[x+STEP,y+STEP],[x,y+STEP]], shape=[];
        for(let k=0;k<4;k++) {
          const n=(k+1)%4;
          if(v[k]<0) shape.push(corners[k]);
          if((v[k]<0)!==(v[n]<0)) {
            const t=v[k]/(v[k]-v[n]);
            shape.push([corners[k][0]+(corners[n][0]-corners[k][0])*t,corners[k][1]+(corners[n][1]-corners[k][1])*t]);
          }
        }
        // Slivers thinner than a pixel only add faces.
        let area=0;
        for(let k=0;k<shape.length;k++) { const p=shape[k], q=shape[(k+1)%shape.length]; area+=p[0]*q[1]-q[0]*p[1]; }
        if(Math.abs(area)>.008) {
          painted?.(Math.floor(x),Math.floor(y));
          push(shape);
        }
      }
      flush(cells);
    }
  }

  // Draw every road, a chunk of ground at a time.
  function finish({place,tile,objects,ground=null,origin=null}) {
    if(ground) settle(tile,ground,origin);
    // The centre lines an older plan left on a road taken over.
    for(let n=objects.length-1;n>=0;n--) {
      const o=objects[n];
      if(o.type!=="roadDash") continue;
      const x=o.x+o.w/2, y=o.y+o.d/2;
      if(roads.some(r=>r.claim && r.line.some((b,i)=>i && segmentDistance(x,y,r.line[i-1],b)<r.half+1))) objects.splice(n,1);
    }
    const chunks=new Map();
    const chunk=(cx,cy)=>{
      const k=cx+":"+cy;
      if(!chunks.has(k)) chunks.set(k,{cx,cy,near:new Map(),quads:[]});
      return chunks.get(k);
    };
    const paveOf=road=>road.pave ?? PAVE;
    const reach=road=>road.half+PAVE+BLEND;
    roads.forEach((road,n)=>{
      for(let i=1;i<road.line.length;i++) {
        const a=road.line[i-1], b=road.line[i], r=reach(road);
        for(let cy=Math.floor((Math.min(a[1],b[1])-r)/CHUNK);cy<=Math.floor((Math.max(a[1],b[1])+r)/CHUNK);cy++)
          for(let cx=Math.floor((Math.min(a[0],b[0])-r)/CHUNK);cx<=Math.floor((Math.max(a[0],b[0])+r)/CHUNK);cx++) {
            const near=chunk(cx,cy).near;
            if(!near.has(n)) near.set(n,[]);
            near.get(n).push([a,b]);
          }
      }
    });
    // Two roads meeting blend into one another, which rounds the corner.
    const blend=(a,b)=>{ const h=Math.max(BLEND-Math.abs(a-b),0)/BLEND; return Math.min(a,b)-h*h*BLEND/4; };
    // Signed distance to the nearest carriageway edge, and to the nearest
    // outer edge of a pavement. Only roads that cross are blended: two plans
    // laid along one street must not swell it.
    function field(x,y,near) {
      let all=99, paved=99, outer=99;
      const seen=[];
      for(const [n,segments] of near) {
        const road=roads[n];
        let d=99, ux=0, uy=0;
        for(const [a,b] of segments) {
          const e=segmentDistance(x,y,a,b);
          if(e<d) { d=e; const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1; ux=(b[0]-a[0])/l; uy=(b[1]-a[1])/l; }
        }
        d-=road.half;
        const joins=seen.length && seen.some(([vx,vy])=>Math.abs(ux*vx+uy*vy)<.9);
        const join=joins?blend:Math.min;
        all=join(all,d);
        if(road.pavement) { paved=join(paved,d); outer=join(outer,d-paveOf(road)); }
        // A sliver of pavement left between two carriageways is only clutter.
        for(const e of seen) if(d<1.4 && e[2]<1.4 && d+e[2]<1.5) { all=Math.min(all,-.05); paved=Math.min(paved,-.05); }
        seen.push([ux,uy,d]);
      }
      return [all,paved,outer];
    }
    const codes=new Map();
    const code=(x,y)=>{
      const k=key(x,y);
      if(!codes.has(k)) codes.set(k,tile(x,y));
      return codes.get(k);
    };
    // Asphalt may lie on anything dry and open; a pavement keeps off other roads.
    const dry=(x,y)=>!["~","h","w","c"," ",undefined].includes(code(x,y)) || under.has(key(x,y)) && code(x,y)==="r";
    const soft=(x,y)=>dry(x,y) && (code(x,y)!=="r" || under.has(key(x,y)));

    const layers=[
      {kind:"pavement",z:.058,value:f=>f[2],allow:soft},
      {kind:"kerb",z:.061,value:f=>f[1]-KERB,allow:soft},
      {kind:"asphalt",z:.064,value:f=>f[0],allow:dry}
    ];
    const cells=CHUNK/STEP, pavedTiles=new Map();
    const record=(kind,x,y)=>{
      const k=key(x,y);
      if(kind==="asphalt" || !pavedTiles.has(k)) pavedTiles.set(k,{x,y,asphalt:kind==="asphalt"});
    };
    for(const part of chunks.values()) {
      const {cx,cy,near,quads}=part, x0=cx*CHUNK, y0=cy*CHUNK;
      const samples=[];
      for(let j=0;j<=cells;j++) for(let i=0;i<=cells;i++) samples.push(field(x0+i*STEP,y0+j*STEP,near));
      for(const {kind,z,value,allow} of layers)
        march(x0,y0,(x,y,i,j)=>value(samples[j*(cells+1)+i]),allow,kind,z,quads,(x,y)=>record(kind,x,y));
    }
    // Dirt lanes, a shade under the paving so a road always crosses over them.
    const dirt=new Map();
    for(const lane of lanes) for(let i=1;i<lane.line.length;i++) {
      const a=lane.line[i-1], b=lane.line[i], r=lane.half;
      for(let cy=Math.floor((Math.min(a[1],b[1])-r)/CHUNK);cy<=Math.floor((Math.max(a[1],b[1])+r)/CHUNK);cy++)
        for(let cx=Math.floor((Math.min(a[0],b[0])-r)/CHUNK);cx<=Math.floor((Math.max(a[0],b[0])+r)/CHUNK);cx++) {
          const k=cx+":"+cy;
          if(!dirt.has(k)) dirt.set(k,{cx,cy,segments:[]});
          dirt.get(k).segments.push([a,b,r]);
        }
    }
    const open=(x,y)=>!["~","h","w","c","r"," ",undefined].includes(code(x,y));
    for(const {cx,cy,segments} of dirt.values()) {
      const value=(x,y)=>{ let d=99; for(const [a,b,r] of segments) { const e=segmentDistance(x,y,a,b)-r; if(e<d) d=e; } return d; };
      march(cx*CHUNK,cy*CHUNK,value,open,"dirt",.055,chunk(cx,cy).quads);
    }
    // The broken centre line. At a junction the through road keeps its line
    // and the one joining stops short of it; where both run through, the wider
    // (or older) keeps it. Left off too where an earlier road already marks the
    // same street, and across a zebra crossing.
    const ends=(road,x,y,within)=>[road.line[0],road.line.at(-1)].some(([u,v])=>Math.hypot(x-u,y-v)<within);
    const yields=(road,n,other,m,x,y)=>{
      const stops=ends(road,x,y,other.half+1.5), stopped=ends(other,x,y,road.half+1.5);
      if(stops!==stopped) return stops;
      return other.half>road.half || other.half===road.half && m<n;
    };
    const zebras=objects.filter(o=>o.type==="crossing").map(o=>[o.x+o.w/2,o.y+o.d/2]);
    roads.forEach((road,n)=>{
      if(!road.dash) return;
      let travelled=0;
      for(let i=1;i<road.line.length;i++) {
        const [a,b]=road.line[i-1], [c,d]=road.line[i], length=Math.hypot(c-a,d-b);
        const ux=(c-a)/length, uy=(d-b)/length;
        for(let s=0;s<length;) {
          const phase=(travelled+s)%(DASH+GAP);
          const step=Math.min(length-s,phase<DASH?DASH-phase:DASH+GAP-phase);
          if(phase<DASH && step>.04) {
            const p=[a+ux*s,b+uy*s], q=[a+ux*(s+step),b+uy*(s+step)];
            const mx=(p[0]+q[0])/2, my=(p[1]+q[1])/2;
            const part=chunk(Math.floor(mx/CHUNK),Math.floor(my/CHUNK));
            let clear=dry(Math.floor(mx),Math.floor(my)) && !zebras.some(([x,y])=>Math.hypot(mx-x,my-y)<2.4);
            for(const [m,segments] of part.near) if(clear && m!==n) {
              const other=roads[m];
              // A road that only carries on from this one is not a junction.
              for(const [e,f] of segments) {
                const along=Math.abs((ux*(f[0]-e[0])+uy*(f[1]-e[1]))/(Math.hypot(f[0]-e[0],f[1]-e[1]) || 1));
                const off=segmentDistance(mx,my,e,f);
                if(along<.9?off<other.half+.25 && yields(road,n,other,m,mx,my):m<n && other.dash && off<other.half) { clear=false; break; }
              }
            }
            if(clear) {
              const w=.075, nx=-uy*w, ny=ux*w;
              part.quads.push({kind:"paint",z:.07,points:[[p[0]+nx,p[1]+ny],[q[0]+nx,q[1]+ny],[q[0]-nx,q[1]-ny],[p[0]-nx,p[1]-ny]]});
            }
          }
          s+=Math.max(step,1e-3);
        }
        travelled+=length;
      }
    });
    for(const {cx,cy,quads} of chunks.values()) if(quads.length) place("roadway",cx*CHUNK,cy*CHUNK,CHUNK,CHUNK,null,quads);
    return pavedTiles.values();
  }
  return {ease,lay,town,track,erase,beneath,finish,roads,lanes};
})();
