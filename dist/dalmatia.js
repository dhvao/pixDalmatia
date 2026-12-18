"use strict";

// Architectural kit. Lengths and heights use the same tile units as the Wayfarer.
const Dalmatia = (() => {
  const {box,lathe,surface,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const marble=mat([241,222,186],"ashlar"), limestone=mat([210,193,155],"ashlar");
  const travertine=mat([189,163,128],"ashlar"), granite=mat([170,128,113],"ashlar");
  const chalk=mat([243,226,189]), shadow=mat([93,91,79]), voidInk=mat([48,59,58]);
  const palaceStone=mat([206,196,175],"ashlar"), palaceTrim=mat([228,216,191],"ashlar");
  const porphyry=mat([145,86,77],"stone"), patinaBronze=mat([63,105,87]);
  const oldBrick=mat([157,103,79],"brick"), brickRim=mat([182,128,100],"brick");
  const spireStone=mat([201,199,178],"ashlar");
  const bronze=mat([127,109,67]), iron=mat([70,84,81]), timber=mat([119,88,63]);
  const tealGlass=mat([86,132,142]);
  const plaster=[mat([233,204,166],"stucco"),mat([220,188,146],"stucco"),
    mat([225,204,178],"ashlar"),mat([217,165,142],"stucco"),mat([237,218,167],"stucco")];
  const roofs=[mat([199,108,72],"pantile"),mat([188,105,79],"pantile"),
    mat([206,127,83],"pantile"),mat([177,93,66],"pantile")];
  const shutters=[mat([79,117,94]),mat([81,120,129]),mat([111,134,99])];
  const kerbStone=mat([224,219,200],"pavers");
  const paving={p:mat([172,175,164],"pavers"),s:mat([207,199,181],"pavers"),
    e:mat([204,201,181],"earth"),r:mat([82,90,91],"earth"),v:mat([190,189,176],"pavers"),
    a:mat([228,204,153],"earth"),b:mat([182,160,126],"earth"),
    g:mat([120,151,99],"grass"),k:mat([164,155,130],"ashlar"),q:mat([224,216,197],"pavers"),j:mat([201,183,151],"ashlar"),
    d:mat([219,190,152],"pavers"),o:mat([171,75,56],"pavers"),
    u:mat([87,92,99],"earth"),f:mat([169,176,173],"pavers"),i:mat([117,145,98],"grass"),
    "~":mat([45,135,153],"adriatic")};
  const foliage=[mat([94,139,95]),mat([115,155,98]),mat([142,167,97])];
  const canvasCloth=[mat([205,107,83]),mat([225,181,94]),mat([108,156,147])];

  function ground(mesh,rows,west,north,{shoreline=true}={}) {
    const height=rows.length,width=rows[0].length;
    const wet=(x,y)=>(rows[y]?.[x]??"~")==="~";
    const coast=new Map(), stride=width+1, edgeCells=new Uint8Array(stride*(height+1));
    // Move shared corners on natural shores towards the local contour.
    // Each adjoining top and both ends of the tidal shelf use the same vertex.
    if(shoreline) for(let y=0;y<=height;y++) for(let x=0;x<=width;x++) {
      const a=rows[y-1]?.[x-1], b=rows[y-1]?.[x], c=rows[y]?.[x], d=rows[y]?.[x-1];
      const nw=Number(!a || a==="~"), ne=Number(!b || b==="~"), se=Number(!c || c==="~"), sw=Number(!d || d==="~");
      const dry=4-nw-ne-se-sw;
      if(!dry || dry===4) continue;
      if([a,b,c,d].some(code=>code && code!=="~" && !"egab".includes(code))) continue;
      // The east boundary continues into the mainland scenery.
      if(x===width) continue;
      const dx=ne+se-nw-sw,dy=se+sw-ne-nw,len=Math.hypot(dx,dy);
      if(!len) continue;
      const nx=dx/len,ny=dy/len;
      const inset=dry===1?-.37:dry===3?.37:0;
      const id=y*stride+x;
      edgeCells[id]=edgeCells[id-1]=edgeCells[id-stride]=edgeCells[id-stride-1]=1;
      coast.set(id,{x:west+x+nx*inset,y:north+y+ny*inset,nx,ny});
    }
    const rim=mat([179,182,153],"earth"), shallows=mat([82,163,164],"adriatic");
    function nodes(x,y) {
      const id=y*stride+x;
      return [coast.get(id),coast.get(id+1),coast.get(id+stride+1),coast.get(id+stride)];
    }
    for(let y=0;y<height;y++) for(let x=0;x<width;) {
      const code=rows[y][x];
      if(code==="~") {x++;continue;}
      if(!edgeCells[y*stride+x]) {
        let end=x+1;
        while(end<width && rows[y][end]===code && !edgeCells[y*stride+end]) end++;
        box(mesh,west+(end+x)/2,north+y+.5,-.32,end-x,1,.37,paving[code]);
        x=end; continue;
      }
      const corners=nodes(x,y), offsets=[[0,0],[1,0],[1,1],[0,1]];
      const top=corners.map((p,i)=>p?[p.x,p.y,.05]:[west+x+offsets[i][0],north+y+offsets[i][1],.05]);
      surface(mesh,top,paving[code]);
      const water=[wet(x,y-1),wet(x+1,y),wet(x,y+1),wet(x-1,y)];
      for(let i=0;i<4;i++) {
        if(!water[i] || (i===1 && x===width-1)) continue;
        const j=(i+1)%4;
        const edge=(k,w,z)=>[top[k][0]+(corners[k]?.nx??0)*w,top[k][1]+(corners[k]?.ny??0)*w,z];
        surface(mesh,[top[i],edge(i,.21,.024),edge(j,.21,.024),top[j]],rim);
        surface(mesh,[edge(i,.21,.024),edge(i,.53,.008),edge(j,.53,.008),edge(j,.21,.024)],shallows);
      }
      x++;
    }
    grassPaths(mesh,rows,west,north);
  }

  // Worn footpaths across lawns, decorative only. Each mid-sized lawn (a park or
  // courtyard garden, not a hillside) gets one trail between the two paved edges
  // that lie furthest apart, as a desire line people would actually walk; lawns
  // over ~150 tiles get a second one. The trail only runs over grass.
  function grassPaths(mesh,rows,west,north) {
    const height=rows.length, width=rows[0].length;
    const trail=mat([196,178,134],"earth"), edge=mat([162,160,112],"earth");
    const grass=(x,y)=>"gi".includes(rows[y]?.[x]||"~");
    const paved=(x,y)=>"pqsvkjdf".includes(rows[y]?.[x]||"~");
    const seen=new Uint8Array(width*height);
    const strip=(a,b,w,z,m)=>{
      const dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy)||1;
      const nx=-dy/len*w/2, ny=dx/len*w/2;
      let q=[[a[0]+nx,a[1]+ny,z],[b[0]+nx,b[1]+ny,z],[b[0]-nx,b[1]-ny,z],[a[0]-nx,a[1]-ny,z]];
      const cr=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);
      if(cr<0) q=q.reverse();
      surface(mesh,q,m);
    };
    const draw=(a,b,seed)=>{
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(2,Math.round(len/1.2));
      const nx=-(b[1]-a[1])/len, ny=(b[0]-a[0])/len;
      const pts=[];
      for(let i=0;i<=n;i++) {
        const t=i/n, bow=Math.sin(t*Math.PI)*(World.noise(seed,7,3)-.5)*1.6+(i%n?(World.noise(seed,i,5)-.5)*.35:0);
        pts.push([a[0]+(b[0]-a[0])*t+nx*bow,a[1]+(b[1]-a[1])*t+ny*bow]);
      }
      if(!pts.every(([x,y])=>grass(Math.floor(x),Math.floor(y)))) return false;
      for(let i=1;i<pts.length;i++) { strip(pts[i-1],pts[i],.3,.052,edge); strip(pts[i-1],pts[i],.19,.058,trail); }
      return true;
    };
    // Door paths: where a lawn touches the street-facing wall of a building (south
    // or east, the sides the camera sees), a short winding path leads from the
    // door across the grass to the nearest paving, with a pad at the doorstep.
    const claimed=new Set(), isBuilding=(x,y)=>(rows[y]?.[x]||"~")==="h";
    const directions=[[0,-1,0,1],[-1,0,1,0]];
    for(let y=1;y<height-1;y++) for(let x=1;x<width-1;x++) {
      if(!grass(x,y) || !(isBuilding(x-1,y) || isBuilding(x,y-1))) continue;
      for(const [bx,by,dx,dy] of directions) {
        if(!isBuilding(x+bx,y+by)) continue;
        if(World.noise(x,y,83)>.6) continue;
        let n=0, cx=x, cy=y;
        while(grass(cx,cy) && n<7) { cx+=dx; cy+=dy; n++; }
        if(!paved(cx,cy) || n<2) continue;
        const key=Math.floor(x/4)+","+Math.floor(y/4);
        if(claimed.has(key)) continue;
        // Enter the facade at the door, leave at the middle of the paving edge.
        const sway=(World.noise(x,y,89)-.5)*1.2;
        const a=[west+x+.5+(dy?0:-.45*dx)+0, north+y+.5+(dx?0:-.45*dy)];
        const b=[west+cx+.5-(dx?.5*dx:0)+(dy?sway:0), north+cy+.5-(dy?.5*dy:0)+(dx?sway:0)];
        const pts=[a];
        for(let i=1;i<=3;i++) {
          const t=i/3, wob=Math.sin(t*Math.PI)*sway;
          pts.push([a[0]+(b[0]-a[0])*t+(dy?wob:0),a[1]+(b[1]-a[1])*t+(dx?wob:0)]);
        }
        if(!pts.every(([px,py])=>grass(Math.floor(px-west),Math.floor(py-north))||paved(Math.floor(px-west),Math.floor(py-north)))) continue;
        for(let i=1;i<pts.length;i++) { strip(pts[i-1],pts[i],.4,.052,edge); strip(pts[i-1],pts[i],.27,.058,trail); }
        // Doorstep pad.
        strip([a[0]-.3*(dy||0)*1,a[1]-.3*(dx||0)],[a[0]+.3*(dy||0),a[1]+.3*(dx||0)],.5,.06,edge);
        claimed.add(key);
      }
    }
    // Visit large hillsides without allocating a pair of coordinates for
    // each tile. Only lawns of 400 tiles or fewer can have a path.
    const stack=[], neighbours=[[1,0],[-1,0],[0,1],[0,-1]];
    for(let y0=0;y0<height;y0++) for(let x0=0;x0<width;x0++) {
      const origin=y0*width+x0;
      if(seen[origin] || !grass(x0,y0)) continue;
      const tiles=[];
      stack.push(origin); seen[origin]=1;
      while(stack.length) {
        const id=stack.pop(), x=id%width, y=Math.floor(id/width);
        if(tiles.length<=400) tiles.push([x,y]);
        for(const [i,j] of neighbours) {
          const nx=x+i, ny=y+j, next=ny*width+nx;
          if(nx<0||ny<0||nx>=width||ny>=height||seen[next]||!grass(nx,ny)) continue;
          seen[next]=1; stack.push(next);
        }
      }
      if(tiles.length<16 || tiles.length>400) continue;
      const ends=tiles.filter(([x,y])=>paved(x+1,y)||paved(x-1,y)||paved(x,y+1)||paved(x,y-1))
        .map(([x,y])=>[west+x+.5,north+y+.5]);
      const pairs=[];
      for(let i=0;i<ends.length;i++) for(let j=i+1;j<ends.length;j++)
        pairs.push([Math.hypot(ends[i][0]-ends[j][0],ends[i][1]-ends[j][1]),ends[i],ends[j]]);
      pairs.sort((p,q)=>q[0]-p[0]);
      let made=0;
      const want=tiles.length>150?2:1, used=[];
      for(const [len,a,b] of pairs) {
        if(len<5 || made>=want) break;
        if(used.some(([c,d])=>Math.hypot(a[0]-c[0],a[1]-c[1])<4 || Math.hypot(b[0]-d[0],b[1]-d[1])<4)) continue;
        if(draw(a,b,Math.floor(a[0]*31+a[1]*17))) { made++; used.push([a,b]); }
      }
    }
  }

  // Continue the eastern edge into the mainland. Take every section directly
  // from the playable coast so the backdrop meets both beaches without gaps.
  function hinterland(mesh,rows,west,north) {
    const east=west+rows[0].length, last=rows[0].length-1;
    const top=rows.findIndex(row=>row[last]!=="~");
    if(top<0) return;
    let bottom=top;
    while(bottom+1<rows.length && rows[bottom+1][last]!=="~") bottom++;
    const inland=mat([137,151,112],"grass"), karst=mat([166,166,139],"earth");
    const bands=[0,4,10,20,34,52,78], coastY=(t,w)=>north+top+t*(bottom-top+1)+
      Math.sin(w*.105)*3*(1-t)+Math.sin(w*.14)*2*t;
    function point(w,t) {
      const y=coastY(t,w), rim=Math.min(1,t*8,(1-t)*8);
      const z=.05+rim*(1-Math.exp(-w*.07))*(1.4+.05*w+1.3*Math.sin(t*26+w*.11));
      return [east+w,y,z];
    }
    const sections=Math.ceil((bottom-top+1)/3);
    for(let i=0;i<sections;i++) for(let j=1;j<bands.length;j++) {
      const t=i/sections,u=(i+1)/sections,w=bands[j-1],v=bands[j];
      const quad=[point(w,t),point(v,t),point(v,u),point(w,u)];
      surface(mesh,quad,i===0 || i===sections-1?paving.e:j>3 && noise(i,j)>.65?karst:inland);
      if(i>1 && i<sections-2 && noise(i,j,73)>.65) {
        const [x,y,z]=point((w+v)/2,(t+u)/2);
        lathe(mesh,x,y,z,[[0,.18],[.63,.13],[1.05,.10]],6,timber);
        lathe(mesh,x,y,z+.65,[[0,.24],[.48,.69],[1.23,.44],[1.93,.05]],7,foliage[i%3]);
      }
    }
  }

  // Bake mid-afternoon shadows in sun space during the static terrain bake.
  // Each sample stores the highest surface along one sunlight ray.
  function sunShadows(casters,width,height,west,north) {
    const density=5,pad=9,cols=(width+pad*2)*density,rows=(height+pad*2)*density;
    const u=(x,z)=>(pad+x-west+.72*z)*density, v=(y,z)=>(pad+y-north-.36*z)*density;
    // One extra row and column supply the neighbours for bilinear sampling.
    // Keep all triangle arithmetic in the original, global sample coordinates.
    const size=64, stride=size+1, across=Math.ceil(cols/size);
    const blocks=new Map();
    let x0,y0,tops,current=-1;
    function triangle(a,b,c) {
      const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1];
      const det=dx*ey-dy*ex;
      if (Math.abs(det)<.001) return;
      const left=Math.max(x0,Math.ceil(Math.min(a[0],b[0],c[0])-.5));
      const right=Math.min(x0+size,Math.floor(Math.max(a[0],b[0],c[0])-.5));
      const top=Math.max(y0,Math.ceil(Math.min(a[1],b[1],c[1])-.5));
      const bottom=Math.min(y0+size,Math.floor(Math.max(a[1],b[1],c[1])-.5));
      for (let j=top;j<=bottom;j++) for (let i=left;i<=right;i++) {
        const px=i+.5-a[0],py=j+.5-a[1];
        const wb=(px*ey-py*ex)/det,wc=(dx*py-dy*px)/det;
        if (wb<0 || wc<0 || wb+wc>1) continue;
        const z=a[2]+wb*(b[2]-a[2])+wc*(c[2]-a[2]),index=(j-y0)*stride+i-x0;
        if (z>tops[index]) tops[index]=z;
      }
    }
    function load(bx,by,id) {
      current=id;
      tops=blocks.get(id);
      if(tops) {
        blocks.delete(id); blocks.set(id,tops);
        return;
      }
      x0=bx*size; y0=by*size;
      tops=new Float32Array(stride*stride).fill(-Infinity);
      const faces=casters(x0/density+west-pad,y0/density+north-pad,
        (x0+stride)/density+west-pad,(y0+stride)/density+north-pad);
      for(const {vertices} of faces) {
        if(vertices.every(p=>p[2]<.24)) continue;
        const [a,b,c,d]=vertices.map(([x,y,z])=>[u(x,z),v(y,z),z]);
        triangle(a,b,c); triangle(a,c,d);
      }
      blocks.set(id,tops);
      if(blocks.size>256) blocks.delete(blocks.keys().next().value);
    }
    const sample=(x,y,z)=>{
      const sx=u(x,z)-.5,sy=v(y,z)-.5,ix=Math.floor(sx),iy=Math.floor(sy);
      if(ix<0 || iy<0 || ix+1>=cols || iy+1>=rows) return 0;
      const bx=Math.floor(ix/size), by=Math.floor(iy/size), id=by*across+bx;
      if(id!==current) load(bx,by,id);
      const ax=sx-ix,ay=sy-iy,i=ix%size+iy%size*stride,h=z+.23;
      return (1-ay)*((1-ax)*(tops[i]>h)+ax*(tops[i+1]>h))+
        ay*((1-ax)*(tops[i+stride]>h)+ax*(tops[i+stride+1]>h));
    };
    sample.invalidate=(s0,t0,s1,t1)=>{
      const left=Math.max(0,Math.floor((u(s0,0)-1)/size)), right=Math.min(across-1,Math.floor(u(s1,0)/size));
      for(let by=Math.max(0,Math.floor((v(t0,0)-1)/size));by<=Math.floor(v(t1,0)/size);by++)
        for(let bx=left;bx<=right;bx++) blocks.delete(by*across+bx);
      current=-1;
    };
    sample.clear=()=>{ blocks.clear(); current=-1; tops=null; };
    return sample;
  }

  function twoSidedTriangle(mesh,a,b,c,material) {
    surface(mesh,[a,b,c,c],material); surface(mesh,[c,b,a,a],material);
  }

  function column(mesh,x,y,z,h,r,shaft=limestone) {
    lathe(mesh,x,y,z,[[0,r*1.43],[h*.055,r*1.43],[h*.09,r*1.12],[h*.14,r]],8,marble);
    lathe(mesh,x,y,z+h*.14,[[0,r],[h*.30,r*1.04],[h*.66,r*.84]],10,shaft,.12);
    lathe(mesh,x,y,z+h*.80,[[0,r*.93],[h*.045,r*1.12],[h*.09,r],[h*.16,r*1.47]],8,chalk);
    box(mesh,x,y,z+h*.96,r*3,r*3,h*.04,marble);
  }

  // Open semicircular arches use tapered stone blocks and a real intrados.
  // Orientation zero spans X, pi/2 spans Y.
  function arch(mesh,x,y,spring,r,thick,depth,angle=0,stone=limestone) {
    const cos=Math.cos(angle),sin=Math.sin(angle);
    function vertex(a,radius,v) {
      const u=radius*Math.cos(a);
      return [x+u*cos-v*sin,y+u*sin+v*cos,spring+radius*Math.sin(a)];
    }
    for (let i=0;i<11;i++) {
      const a=i*Math.PI/11+.005, b=(i+1)*Math.PI/11-.005;
      const outer=r+thick*(i===5?1.20:1);
      const af=vertex(a,outer,depth/2), bf=vertex(b,outer,depth/2);
      const ai=vertex(a,r,depth/2), bi=vertex(b,r,depth/2);
      const ab=vertex(a,outer,-depth/2), bb=vertex(b,outer,-depth/2);
      const ac=vertex(a,r,-depth/2), bc=vertex(b,r,-depth/2);
      const m=i===5?marble:stone;
      surface(mesh,[af,ai,bi,bf],m); surface(mesh,[bb,bc,ac,ab],m);
      surface(mesh,[ab,af,bf,bb],m); surface(mesh,[ac,bc,bi,ai],travertine);
      surface(mesh,[af,ab,ac,ai],m); surface(mesh,[bf,bi,bc,bb],m);
    }
  }

  // A flat-topped masonry bay with a through opening and a dressed arch rim.
  function archedBay(mesh,x,y,base,top,width,depth,spring,r,turn,stone=palaceStone) {
    const rim=.09+r*.12, outer=r+rim;
    const block=(u,z,w,h,m)=>box(mesh,x+(turn?0:u),y+(turn?u:0),z,w,depth,h,m,1,turn);
    const pier=(width-2*outer)/2;
    if (pier>0) for (const side of [-1,1]) block(side*(outer+pier/2),base,pier,top-base,stone);
    if (base<spring) for (const side of [-1,1]) block(side*(r+rim/2),base,rim,spring-base,palaceTrim);
    // Follow the outside of the ring with a continuous spandrel so the sky
    // reads through the passage, including when seen from above.
    const point=(a,offset)=>[x+Math.cos(a)*outer*Math.cos(turn)-offset*Math.sin(turn),
      y+Math.cos(a)*outer*Math.sin(turn)+offset*Math.cos(turn),spring+Math.sin(a)*outer];
    for (let i=0;i<12;i++) {
      const a=point(i*Math.PI/12,depth/2), b=point((i+1)*Math.PI/12,depth/2);
      const c=point(i*Math.PI/12,-depth/2), d=point((i+1)*Math.PI/12,-depth/2);
      const level=([px,py])=>[px,py,top];
      surface(mesh,[a,b,level(b),level(a)],stone);
      surface(mesh,[d,c,level(c),level(d)],stone);
      surface(mesh,[level(d),level(c),level(a),level(b)],stone);
    }
    arch(mesh,x,y,spring,r,rim,depth+.10,turn,palaceTrim);
  }

  function corinthian(mesh,x,y,z,h,r,shaft=porphyry) {
    column(mesh,x,y,z,h,r,shaft);
    for (let i=0;i<8;i++) {
      const a=(i+.5)*Math.PI/4, c=Math.cos(a), s=Math.sin(a);
      const leaf=(radius,offset,height)=>[x+c*radius-s*offset,y+s*radius+c*offset,z+h*height];
      surface(mesh,[leaf(r*.98,-r*.29,.82),leaf(r*.98,r*.29,.82),
        leaf(r*1.46,r*.24,.92),leaf(r*1.46,-r*.24,.92)],palaceTrim);
    }
  }

  function roof(mesh,x,y,z,w,d,h,material) {
    const a=[x-w/2,y-d/2,z], b=[x+w/2,y-d/2,z], c=[x+w/2,y+d/2,z], e=[x-w/2,y+d/2,z];
    const rx=Math.max(0,(w-d)/2), ry=Math.max(0,(d-w)/2);
    const l=[x-rx,y-ry,z+h], r=[x+rx,y+ry,z+h];
    if (w>=d) {
      surface(mesh,[a,b,r,l],material); surface(mesh,[b,c,r,r],material);
      surface(mesh,[c,e,l,r],material); surface(mesh,[e,a,l,l],material);
    } else {
      surface(mesh,[a,b,l,l],material); surface(mesh,[b,c,r,l],material);
      surface(mesh,[c,e,r,r],material); surface(mesh,[e,a,l,r],material);
    }
    box(mesh,x,y,z+h-.035,rx*2+.12,ry*2+.12,.10,material,1.13);
  }

  function house(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2,cy=y+d/2;
    const levels=2+(v%4===0?1:0), h=levels*1.38+.38, paint=plaster[v%plaster.length];
    box(mesh,cx,cy,.05,w-.05,d-.08,h,paint);
    box(mesh,cx,cy,.055,w+.01,d,.20,travertine);
    box(mesh,cx,cy,h-.07,w+.13,d+.11,.16,limestone);
    roof(mesh,cx,cy,h+.09,w+.25,d+.25,.66+.14*Math.min(w,d),roofs[v%4]);
    box(mesh,cx-.18*w,cy-.12*d,h+.64,.31,.32,.84,paint);
    box(mesh,cx-.18*w,cy-.12*d,h+1.46,.45,.45,.12,roofs[v%4]);
    function facade(axis, slots) {
      const face=(u,z,a,b,height,m,projection=.045)=>{
        if (axis==="south") box(mesh,cx+u,y+d+projection-.04,z,a,b,height,m);
        else box(mesh,x+w+projection-.025,cy+u,z,b,a,height,m);
      };
      const span=axis==="south"?w:d, green=shutters[v%3];
      for (let i=0;i<slots;i++) {
        const u=span*((i+.5)/slots-.5);
        for (let level=0;level<levels;level++) {
          const z=.49+level*1.38, door=level===0 && i===0 && axis==="south";
          face(u,door?.07:z,.55,.08,door?1.18:.71,voidInk);
          if (door) {
            face(u,.12,.41,.06,.98,timber,.09);
            face(u,1.23,.70,.14,.12,marble);
          } else {
            for (const sign of [-1,1]) face(u+sign*.38,z,.19,.07,.71,green);
            face(u,z-.07,.73,.16,.085,chalk);
            face(u,z+.7,.65,.10,.075,limestone);
            face(u,z,.045,.05,.70,timber,.10);
            if (level===1 && i===1 && v%3===0) {
              face(u,z-.13,.93,.65,.11,marble,.20);
              face(u,z+.26,.92,.06,.055,iron,.49);
              for (const du of [-.41,-.2,0,.2,.41]) face(u+du,z-.02,.042,.05,.30,iron,.49);
            }
          }
        }
      }
    }
    facade("south",Math.max(2,Math.floor(w/1.2)));
    facade("east",Math.max(2,Math.floor(d/1.4)));
    if (v%5===0) {
      for (let i=0;i<3;i++) box(mesh,cx+(i-1)*.42,y+d+.18,h-1.05+(i%2)*.1,.34,.06,.48,i===1?canvasCloth[0]:chalk);
    }
    if (v%4===2) {
      box(mesh,cx+.23*w,cy-.14*d,h+.55,.065,.062,1.32,iron);
      box(mesh,cx+.23*w,cy-.14*d,h+1.77,.70,.046,.058,iron);
      for (const du of [-.29,0,.29]) box(mesh,cx+.23*w+du,cy-.14*d,h+1.74,.035,.31,.051,iron);
    }
    if (v%3===1 && w>=4) {
      const flower=canvasCloth[(v+1)%3], u=cx+w*.17, z=1.71;
      box(mesh,u,y+d+.09,z,.77,.20,.14,roofs[1]);
      for (const dx of [-.28,0,.28]) {
        lathe(mesh,u+dx,y+d+.09,z+.13,[[0,.06],[.12,.11],[.19,.061]],6,foliage[1]);
        box(mesh,u+dx,y+d+.11,z+.31,.104,.093,.072,flower);
      }
    }
  }

  function wallHouse(mesh,o) {
    const {x,y,w,d,variant:v}=o, cx=x+w/2, front=y+d;
    // Keep the original Roman arcade visible below the inhabited upper storey.
    const base=3.53, eaves=base+1.31+.18*v, finish=plaster[[2,0,3][v]];
    const count=w===4?2:1, bay=(w-.04)/count;
    box(mesh,cx,y+.57,.05,w-.04,1.10,base,palaceStone);
    for (let i=0;i<count;i++) {
      const wx=x+.02+(i+.5)*bay;
      archedBay(mesh,wx,front-.40,.22,base,bay,.74,2.40,bay*.30,0);
      box(mesh,wx,front-.79,.26,bay*.61,.04,2.13,voidInk);
    }
    box(mesh,cx,y+d/2,base,w-.04,d-.06,eaves-base,finish);
    box(mesh,cx,y+d/2,eaves-.08,w+.12,d+.12,.13,limestone);
    roof(mesh,cx,y+d/2,eaves+.05,w+.19,d+.19,.76,roofs[v]);
    box(mesh,cx-.22*w,y+.92,eaves+.40,.28,.34,.67,finish);
    box(mesh,cx-.22*w,y+.92,eaves+1.06,.38,.44,.10,roofs[v]);
    for (let i=0;i<3;i++) {
      const wx=x+(i+.5)*w/3;
      box(mesh,wx,front,base+.24,.43,.07,.75,voidInk);
      for (const side of [-1,1])
        box(mesh,wx+side*.31,front+.025,base+.24,.15,.08,.75,shutters[v]);
      box(mesh,wx,front+.05,base+.18,.65,.16,.09,chalk);
    }
  }

  function fruitSquarePalace(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, front=y+d;
    box(mesh,cx,cy,.05,w,d,4.47,limestone);
    for (const [z,h,lip] of [[.05,.27,.05],[1.55,.12,.13],[3.04,.09,.08],[4.43,.18,.20]])
      box(mesh,cx,cy,z,w+lip,d+lip,h,marble);
    roof(mesh,cx,cy,4.61,w+.20,d+.20,1.02,roofs[1]);
    for (let i=-2;i<=2;i++) {
      const bay=cx+i*1.42;
      box(mesh,bay,front+.03,.06,.82,.10,.93,voidInk);
      arch(mesh,bay,front+.06,.96,.41,.13,.18);
      for (const level of [1.78,3.23]) {
        const tall=level<3, h=tall?.96:.76;
        box(mesh,bay,front+.02,level,.62,.09,h,voidInk);
        for (const side of [-1,1]) {
          box(mesh,bay+side*.37,front+.08,level-.05,.10,.15,h+.1,marble);
          box(mesh,bay+side*.53,front+.04,level,.19,.09,h,shutters[0]);
        }
        box(mesh,bay,front+.09,level-.10,.92,.22,.11,marble);
        box(mesh,bay,front+.09,level+h,.93,.22,.12,chalk);
        if (tall) {
          const a=[bay-.49,front+.15,level+h+.13], b=[bay+.49,a[1],a[2]];
          twoSidedTriangle(mesh,a,b,[bay,a[1],a[2]+.23],limestone);
        }
      }
    }
    for (const z of [.53,1.87,3.23]) for (const offset of [-.68,.68]) {
      box(mesh,x+w,cy+offset,z,.08,.55,.72,voidInk);
      box(mesh,x+w+.04,cy+offset,z-.08,.17,.72,.10,marble);
      for (const side of [-1,1]) box(mesh,x+w+.02,cy+offset+side*.36,z,.09,.14,.72,shutters[0]);
    }
    box(mesh,cx,front+.25,1.62,2.83,.64,.14,marble);
    box(mesh,cx,front+.51,2.08,2.81,.15,.11,chalk);
    for (let i=-5;i<=5;i++)
      lathe(mesh,cx+i*.25,front+.51,1.76,[[0,.085],[.06,.06],[.14,.08],[.27,.045],[.33,.07]],6,marble);
  }

  // The three red ranges of Prokurative face the court. Local u runs along
  // the arcade and v points out of its facade, including on the western wing.
  function arcadeWing(mesh,o) {
    const {x,y,w,d,variant}=o, cx=x+w/2, cy=y+d/2;
    const side=variant!==0, length=side?d:w, depth=side?w:d;
    const front=variant===2?-1:1;
    const point=(u,v)=>side?[cx+v*front,cy+u]:[cx+u,cy+v];
    function slab(u,v,z,a,b,h,m) {
      box(mesh,...point(u,v),z,side?b:a,side?a:b,h,m);
    }
    slab(0,0,.05,length,depth,4.12,mat([226,143,111],"stucco"));
    for (const z of [.1,1.85,3.93]) slab(0,0,z,length+.07,depth+.14,.14,marble);
    roof(mesh,cx,cy,4.17,w+.17,d+.17,.56,roofs[0]);
    const bays=Math.round(length/1.6), pitch=length/bays, face=depth/2+.03;
    for (let i=0;i<bays;i++) {
      const u=(i+.5)*pitch-length/2, r=pitch*.38;
      slab(u,face,.07,r*2,.08,1.03,voidInk);
      arch(mesh,...point(u,face),1.10,r,.12,.16,side?Math.PI/2:0);
      column(mesh,...point(u-pitch*.46,face),.06,1.08,.115);
      slab(u,face,2.32,.64,.08,.96,voidInk);
      arch(mesh,...point(u,face),3.28,.32,.10,.15,side?Math.PI/2:0);
      slab(u,face,2.23,.89,.18,.09,marble);
      if (variant===2) {
        for (const z of [.43,2.39]) {
          slab(u,-face,z,.63,.08,.94,voidInk);
          slab(u,-face,z-.09,.85,.18,.10,marble);
          for (const offset of [-.42,.42]) slab(u+offset,-face,z,.18,.13,.94,shutters[0]);
        }
      }
    }
  }

  function papalic(mesh,o) {
    const {x,y,w,d}=o, cx=x+w/2, cy=y+d/2, front=y+d;
    box(mesh,cx,cy,.05,w,d,3.76,limestone);
    roof(mesh,cx,cy,3.81,w+.2,d+.2,.97,roofs[2]);
    box(mesh,cx-2.2,front,.06,1.29,.13,1.22,timber);
    arch(mesh,cx-2.2,front+.04,1.28,.65,.16,.19);
    // Four narrow Gothic lights share a single carved sill facing the courtyard.
    box(mesh,cx+.7,front+.07,1.78,3.48,.25,.16,marble);
    for (let i=0;i<4;i++) {
      const px=cx-.5+i*.8;
      box(mesh,px,front+.03,1.94,.66,.10,.86,voidInk);
      twoSidedTriangle(mesh,[px-.33,front+.09,2.8],[px+.33,front+.09,2.8],[px,front+.09,3.2],voidInk);
      column(mesh,px-.39,front+.09,1.94,.89,.07);
    }
  }

  function venetianTower(mesh,cx,cy) {
    const angle=Math.PI/8;
    lathe(mesh,cx,cy,.05,[[0,2.09],[.28,2.09],[1.73,1.78],[5.02,1.78]],8,travertine,angle);
    lathe(mesh,cx,cy,1.71,[[0,1.82],[.12,1.84],[.18,1.78]],8,limestone,angle);
    lathe(mesh,cx,cy,5.05,[[0,1.78],[.16,1.91],[.31,1.93]],8,limestone,angle);
    // Thin parapet around a recessed lookout, cut with upright arrow slits.
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4, nx=Math.cos(a), ny=Math.sin(a);
      const face=(radius,z,length,thick,h,m)=>
        box(mesh,cx+nx*radius,cy+ny*radius,z,length,thick,h,m,1,a+Math.PI/2);
      face(1.72,5.36,1.46,.16,.37,limestone);
      face(1.72,5.72,1.50,.22,.09,marble);
      face(1.65,3.48,.15,.06,.61,voidInk);
    }
  }

  function marulic(mesh,x,y) {
    const patina=mat([68,93,82]), highlight=mat([89,107,89]);
    box(mesh,x,y,.05,.98,.97,.14,travertine);
    box(mesh,x,y,.19,.74,.72,.68,limestone);
    box(mesh,x,y,.87,.84,.82,.12,marble);
    lathe(mesh,x,y,.99,[[0,.34],[.17,.35],[.88,.23],[1.17,.28],[1.31,.18]],9,patina,.2,.76);
    lathe(mesh,x,y,2.27,[[0,.10],[.13,.155],[.28,.145],[.37,.075]],9,highlight);
    box(mesh,x+.17,y+.16,1.84,.24,.20,.30,patina,1,-.24);
    box(mesh,x+.10,y+.24,1.89,.28,.10,.20,highlight,1,-.22);
  }

  function cathedral(mesh,x,y) {
    const z=.50, angle=Math.PI/8;
    lathe(mesh,x,y,.05,[[0,3.44],[.17,3.44],[.18,3.28],[.45,3.28]],8,palaceStone,angle);
    lathe(mesh,x,y,z,[[0,2.43],[3.67,2.43],[3.75,2.51],[3.92,2.51]],8,palaceStone,angle);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4, c=Math.cos(a), s=Math.sin(a);
      for (const u of [-.61,0,.61])
        corinthian(mesh,x+2.80*c-u*s,y+2.80*s+u*c,z,2.38,.133,limestone);
      // Radial coordinates put the slit windows on the octagon's flat faces.
      if (i!==4) {
        box(mesh,x+2.25*c,y+2.25*s,3.38,.065,.34,.62,voidInk,1,a);
        box(mesh,x+2.30*c,y+2.30*s,3.32,.12,.49,.10,palaceTrim,1,a);
      }
    }
    lathe(mesh,x,y,2.86,[[0,3.26],[.11,3.26],[.19,3.15]],8,palaceTrim,angle);
    lathe(mesh,x,y,3.05,[[0,3.15],[.34,2.51]],8,roofs[2],angle);
    lathe(mesh,x,y,4.40,[[0,2.63],[.15,2.68],[.20,2.68]],8,palaceTrim,angle);
    lathe(mesh,x,y,4.60,[[0,2.66],[1.36,.12]],8,roofs[1],angle);
    box(mesh,x,y,5.94,.095,.095,.53,bronze);
    box(mesh,x,y,6.27,.37,.095,.07,bronze);
    // The carved wooden doors open west toward the bell tower.
    box(mesh,x-2.28,y,.52,.13,1.27,2.02,timber);
    for (const u of [-.67,.67]) box(mesh,x-2.35,y+u,.54,.25,.14,2.19,palaceTrim);
    box(mesh,x-2.35,y,2.68,.25,1.58,.18,palaceTrim);
    for (let i=0;i<3;i++)
      box(mesh,x-2.94+i*.13,y,.05+i*.15,.76,1.62,.15,palaceStone);
  }

  function campanile(mesh,x,y) {
    box(mesh,x,y,.05,3.05,3.05,.35,limestone);
    let z=.4;
    for (let level=0;level<5;level++) {
      const size=2.88-level*.155, bay=size/2-.22;
      const h=[2.65,2.23,2.09,1.91,1.76][level], spring=z+h-bay*.51-.17;
      const pier=level===0?.67:level===1?.50:.38;
      for (const dx of [-1,1]) for (const dy of [-1,1]) {
        box(mesh,x+dx*(size/2-pier/2),y+dy*(size/2-pier/2),z,pier,pier,h-.12,marble);
      }
      for (const side of [-1,1]) for (const alongX of [true,false]) {
        const offset=side*(size/2-.18);
        const px=x+(alongX?0:offset),py=y+(alongX?offset:0);
        if (level===0) {
          const groundSpring=z+1.48;
          archedBay(mesh,px,py,z,z+h-.15,size,.37,groundSpring,.81,alongX?0:Math.PI/2);
          for (const sign of [-1,1]) {
            const u=sign*.99;
            const lx=px+(alongX?u:side*.19), ly=py+(alongX?side*.19:u);
            lathe(mesh,lx,ly,z+.10,[[0,.25],[.08,.27],[.25,.20],[.38,.13]],8,palaceTrim);
          }
          continue;
        }
        const turn=alongX?0:Math.PI/2;
        column(mesh,px,py,z,spring-z,.12,level===1?granite:limestone);
        for (const sign of [-1,1]) column(mesh,px+(alongX?sign*bay:0),py+(alongX?0:sign*bay),
          z,spring-z,.095,palaceStone);
        for (const half of [-1,1]) {
          const delta=half*bay*.5;
          arch(mesh,px+(alongX?delta:0),py+(alongX?0:delta),spring,bay*.5-.045,.12,.25,turn);
        }
        if (level>=2) {
          const r=bay*.66;
          arch(mesh,px,py,spring+.17,r,.075,.10,turn,palaceTrim);
        }
      }
      if (level===3 || level===4) lathe(mesh,x,y,z+.3,[[0,.42],[.10,.39],[.20,.30],[.52,.21],[.57,.07]],8,bronze);
      box(mesh,x,y,z+h-.15,size+.15,size+.15,.16,chalk);
      box(mesh,x,y,z+h,size+.25,size+.25,.09,travertine);
      z+=h+.09;
    }
    lathe(mesh,x,y,z,[[0,1.11],[.24,1.12],[.30,1.02],[.87,.97]],8,marble,Math.PI/8);
    lathe(mesh,x,y,z+.85,[[0,1.14],[.13,1.12],[2.28,.055]],8,spireStone,Math.PI/8);
    lathe(mesh,x,y,z+3.12,[[0,.07],[.1,.13],[.21,.055],[.58,.04]],8,bronze);
    box(mesh,x,y,z+3.56,.48,.11,.10,bronze);
  }

  function wall(mesh,o) {
    const {x,y,w,d,variant:v}=o,cx=x+w/2,cy=y+d/2,h=v===2?3.36:3.16;
    box(mesh,cx,cy,.05,w,d,h,palaceStone);
    box(mesh,cx,cy,.05,w+.07,d+.07,.29,travertine);
    box(mesh,cx,cy,h-.16,w+.08,d+.08,.16,palaceTrim);
    box(mesh,cx,cy,h,w+.13,d+.14,.17,palaceStone);
    const len=Math.max(w,d),along=w>d;
    for (let i=1;i<len;i+=2) {
      const px=along?x+i:cx,py=along?cy:y+i;
      if (v===2) {
        box(mesh,px,y+d+.02,1.63,1.14,.06,1.03,voidInk);
        arch(mesh,px,y+d+.065,2.53,.56,.14,.13,0,marble);
        for (const dx of [-.62,.62]) column(mesh,px+dx,y+d+.10,1.49,1.02,.105);
      } else {
        const fx=px+(along?0:w*.5), fy=py+(along?d*.5:0);
        box(mesh,fx,fy,2.15,along?.16:.05,along?.05:.16,.55,voidInk);
        box(mesh,fx,fy,2.08,along?.27:.10,along?.10:.27,.08,palaceTrim);
        box(mesh,fx,fy,2.70,along?.25:.08,along?.08:.25,.09,palaceTrim);
      }
    }
  }

  function gateway(mesh,o) {
    const cx=o.x+o.w/2,cy=o.y+o.d/2,turn=o.w<o.d,span=turn?o.d:o.w;
    const r=span*.35,angle=turn?Math.PI/2:0;
    for (const side of [-1,1]) {
      const pos=side*(span*.5-.29);
      box(mesh,cx+(turn?0:pos),cy+(turn?pos:0),.05,turn?1:.65,turn?.65:1,2.7,marble);
    }
    arch(mesh,cx,cy,2.35,r,.36,.94,angle);
    const z=2.35+r+.34;
    box(mesh,cx,cy,z,turn?1.04:span,turn?span:1.04,.27,chalk);
    if (o.variant===0) for (let i=-2;i<=2;i++) {
      arch(mesh,cx+i*.84,cy-.18,z+.69,.32,.115,.3);
      column(mesh,cx+i*.84-.35,cy-.18,z+.26,.47,.09);
    }
  }

  function palaceGate(mesh,o) {
    const {x,y,w,d,variant}=o, cx=x+w/2, cy=y+d/2, turn=w<d?Math.PI/2:0;
    const span=Math.max(w,d), depth=Math.min(w,d);
    const north=variant===3, south=variant===4, east=variant===6;
    const baseTop=south?3.55:3.99, radius=south || north?1.93:1.48;
    const block=(u,v,z,width,depth,h,m)=>box(mesh,cx+(turn?-v:u),cy+(turn?u:v),
      z,width,depth,h,m,1,turn);
    archedBay(mesh,cx,cy,.05,baseTop,span,depth,south?1.21:1.66,radius,turn);
    if (south) return;
    block(0,0,baseTop,span,depth+.12,.15,palaceTrim);
    if (east || north) {
      const count=5, width=span/count, bayHeight=north?.82:.74;
      for (let i=0;i<(east?2:1);i++) {
        const sill=baseTop+.15+i*.85;
        for (let j=0;j<count;j++) {
          const u=(j-(count-1)/2)*width;
          archedBay(mesh,cx+(turn?0:u),cy+(turn?u:0),sill,sill+bayHeight,width,depth,
            sill+.33,north?.34:.27,turn);
        }
        block(0,0,sill+bayHeight,span,depth+.15,.11,palaceTrim);
      }
    } else {
      // The medieval bell cote marks the western gate.
      block(0,0,baseTop+.15,1.44,.96,.63,palaceStone);
      archedBay(mesh,cx,cy,baseTop+.78,baseTop+1.71,1.10,.48,baseTop+1.25,.30,turn);
      roof(mesh,cx,cy,baseTop+1.71,1.37,1.32,.47,roofs[1]);
    }
    if (north) for (const u of [-2.38,-1.19,0,1.19,2.38]) {
      for (const side of [-1,1])
        column(mesh,cx+u+.49,cy+side*.52,baseTop+.15,.79,.09,palaceTrim);
    }
  }

  function temple(mesh,x,y,modern) {
    // The surviving cella has a carved east portal reached from the Peristil.
    for (let i=0;i<4;i++)
      box(mesh,x-.14*i,y,.05+.15*i,4.84-.28*i,3.48-.12*i,.15,travertine);
    box(mesh,x-.51,y,.65,3.49,3.07,2.61,limestone);
    const door=x+1.25;
    box(mesh,door,y,.65,.11,1.24,1.82,modern?patinaBronze:voidInk);
    for (const side of [-1,1]) {
      box(mesh,door+.05,y+side*.72,.65,.24,.22,1.90,marble);
      box(mesh,door+.08,y+side*.73,2.43,.32,.35,.19,chalk);
    }
    box(mesh,door+.08,y,2.60,.31,1.85,.24,marble);
    box(mesh,x-.51,y,3.21,3.68,3.29,.20,marble);
    for (const end of [x-2.35,x+1.33])
      twoSidedTriangle(mesh,[end,y-1.66,3.41],[end,y+1.66,3.41],[end,y,4.23],limestone);
    for (const dy of [-1.66,1.66]) {
      const face=[[x-2.35,y+dy,3.41],[x+1.33,y+dy,3.41],[x+1.33,y,4.23],[x-2.35,y,4.23]];
      surface(mesh,dy<0?face:face.reverse(),roofs[2]);
    }
  }

  function baptisteryDetails(mesh,x,y) {
    const door=x+1.25;
    for (const u of [-.31,.31]) for (let i=0;i<4;i++) {
      box(mesh,door+.062,y+u,.79+i*.40,.022,.51,.32,iron);
      box(mesh,door+.083,y+u,.825+i*.40,.027,.43,.25,patinaBronze);
    }
    for (const u of [-.56,-.05,.05,.56])
      box(mesh,door+.099,y+u,.73,.027,.025,1.59,bronze);
    for (const u of [-.73,.73]) for (let i=0;i<8;i++)
      box(mesh,door+.191,y+u,.79+i*.213,.085,.12,.10,palaceTrim,1,Math.PI/4);
    for (let i=-5;i<=5;i++)
      box(mesh,door+.24,y+i*.15,2.65,.13,.096,.10,palaceTrim,1,Math.PI/4);
    box(mesh,door+.12,y,2.83,.46,1.98,.10,palaceTrim);

    // The headless granite sphinx rests beside the steps, facing the lane.
    const sx=x+1.75, sy=y+1.69, basalt=mat([68,65,62],"stone");
    box(mesh,sx,sy,.05,1.30,.66,.13,palaceStone);
    lathe(mesh,sx-.15,sy,.18,[[0,.28],[.10,.35],[.41,.27],[.48,.15]],10,basalt,0,1.72);
    lathe(mesh,sx+.10,sy,.22,[[0,.19],[.36,.19],[.43,.12]],8,basalt,.2);
    for (const side of [-1,1]) box(mesh,sx+.28,sy+side*.19,.19,.66,.15,.14,basalt);
    // Sarcophagus with a pitched lid along the cella wall.
    box(mesh,x-1.49,y+1.93,.05,1.38,.64,.12,palaceTrim);
    box(mesh,x-1.49,y+1.93,.17,1.26,.56,.37,palaceStone);
    roof(mesh,x-1.49,y+1.93,.54,1.40,.66,.19,palaceTrim);
  }

  function vestibule(mesh,x,y,imperial) {
    // The circular brick interior sits inside a squared mass of Roman stone.
    // Leave the oculus open and align both doorways with the axial walk.
    const n=32;
    const ring=(i,r,z)=>[x+r*Math.cos(i*2*Math.PI/n),y+.85*r*Math.sin(i*2*Math.PI/n),z];
    const square=(i,z)=>{
      const a=i*2*Math.PI/n, c=Math.cos(a), s=Math.sin(a), scale=1/Math.max(Math.abs(c),Math.abs(s));
      return [x+2.88*c*scale,y+2.38*s*scale,z];
    };
    const mosaic=[mat([51,94,120]),mat([171,114,51]),mat([223,178,75])];
    const dome=[[2.50,2.87],[2.41,3.28],[2.24,3.65],[1.98,4.02],[1.61,4.32],[1.28,4.51]];
    for (let i=0;i<n;i++) {
      const j=i+1, a=(i+.5)*2*Math.PI/n, opening=Math.abs(Math.cos(a))<.39;
      const base=opening?2.20:.05;
      surface(mesh,[square(i,base),square(j,base),square(j,3.05),square(i,3.05)],palaceStone);
      surface(mesh,[square(i,3.05),square(j,3.05),ring(j,2.50,2.87),ring(i,2.50,2.87)],palaceTrim);
      surface(mesh,[ring(j,2.50,base),ring(i,2.50,base),ring(i,2.50,2.87),ring(j,2.50,2.87)],palaceStone);
      if(imperial && !opening) {
        const inset=mat([133,81,69]);
        surface(mesh,[ring(j,2.48,2.56),ring(i,2.48,2.56),ring(i,2.48,2.76),ring(j,2.48,2.76)],inset);
      }
      for (let k=1;k<dome.length;k++) {
        const [r0,z0]=dome[k-1], [r1,z1]=dome[k];
        const brick=k%2?oldBrick:brickRim;
        surface(mesh,[ring(i,r0,z0),ring(j,r0,z0),ring(j,r1,z1),ring(i,r1,z1)],brick);
        surface(mesh,[ring(j,r0-.12,z0-.09),ring(i,r0-.12,z0-.09),
          ring(i,r1-.12,z1-.09),ring(j,r1-.12,z1-.09)],imperial?mosaic[(i+2*k)%8<5?0:k%2+1]:brick);
      }
      surface(mesh,[ring(i,1.28,4.51),ring(j,1.28,4.51),
        ring(j,1.16,4.42),ring(i,1.16,4.42)],brickRim);
    }
    for (const side of [-1,1]) {
      const front=y+side*2.39;
      arch(mesh,x,front,1.61,.66,.16,.18,0,palaceTrim);
      for (const dx of [-.75,.75]) box(mesh,x+dx,front,.05,.22,.22,1.56,palaceTrim);
    }
  }

  function palaceBuilding(mesh,{x,y,w,d,variant:v,type}) {
    const cx=x+w/2,cy=y+d/2;
    if(type==="tricliniumRemains") {
      for(const dx of [-1.1,1.1]) lathe(mesh,cx+dx,cy,.05,
        [[0,.87],[.16,.87],[.18,.72],[.33,.72]],12,palaceStone);
      for(const dx of [-1.67,0,1.63]) box(mesh,cx+dx,y+.25,.05,.69,.45,.65,oldBrick);
      for(let i=0;i<5;i++) box(mesh,x+.5+i,cy+.63,.05,.82,.45,.23,palaceTrim);
      return;
    }
    const museum=type==="ethnographicCourt";
    const levels=museum?2:3, high=levels*1.17;
    const stone=v?palaceTrim:palaceStone, face=x+w+.015;
    box(mesh,cx,cy,.05,w-.07,d-.07,high,stone);
    box(mesh,cx,cy,.05,w,d,.19,travertine);
    for(let level=1;level<levels;level++) {
      const z=level*1.17+.29;
      for(let dy=.53;dy<d-.20;dy+=1.04) {
        box(mesh,face,y+dy,z,.055,.48,.62,palaceTrim);
        box(mesh,face+.04,y+dy,z+.045,.046,.34,.52,shutters[1]);
        box(mesh,face+.06,y+dy,z-.04,.17,.51,.09,travertine);
      }
      box(mesh,cx,y+d+.02,z,.52,.055,.64,palaceTrim);
      box(mesh,cx,y+d+.05,z+.045,.36,.04,.52,shutters[1]);
    }
    for(let dy=.53;dy<d-.20;dy+=1.04) {
      box(mesh,face,y+dy,.10,.07,.52,.87,voidInk);
      arch(mesh,face,y+dy,.80,.27,.10,.10,Math.PI/2,palaceTrim);
    }
    box(mesh,cx,y+d+.02,.10,.63,.065,.94,voidInk);
    arch(mesh,cx,y+d+.02,.89,.33,.11,.14,0,palaceTrim);
    box(mesh,cx,cy,high+.05,w+.12,d+.13,.13,palaceTrim);
    roof(mesh,cx,cy,high+.18,w+.13,d+.18,.48,roofs[v?1:2]);
    if(museum) {
      box(mesh,cx,y+d+.10,1.22,1.25,.055,.25,patinaBronze);
      box(mesh,cx,y+d+.14,1.34,.84,.025,.036,chalk);
    }
  }

  function cellarSouvenirs(mesh,{x,y,variant:v}) {
    const cx=x+.5,cy=y+.5;
    for(const dx of [-.32,.32]) box(mesh,cx+dx,cy,.05,.08,.55,.78,timber);
    box(mesh,cx,cy,.81,.88,.74,.08,timber);
    box(mesh,cx,cy,.89,.83,.70,.04,v?canvasCloth[0]:canvasCloth[1]);
    for(const dx of [-.26,0,.26]) {
      lathe(mesh,cx+dx,cy+.18,.92,[[0,.072],[.09,.108],[.17,.077],[.22,.042],[.25,.058]],8,
        dx?oldBrick:patinaBronze);
      box(mesh,cx+dx,cy-.21,.93,.20,.15,.06,palaceTrim);
    }
  }

  function palm(mesh,x,y) {
    lathe(mesh,x,y,.05,[[0,.29],[.28,.23],[2.55,.19],[2.95,.25]],8,timber,.18);
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6+.23, high=i%2===0, reach=high?1.22:1.61;
      const point=(r,u,z)=>[x+Math.cos(a)*r-Math.sin(a)*u,y+Math.sin(a)*r+Math.cos(a)*u,z];
      const root=point(0,0,2.89),mid=point(.58,0,high?3.70:3.37),tip=point(reach,0,high?3.19:2.61);
      for (const side of [-1,1]) {
        const leaf=point(.73,side*.22,high?3.51:3.18);
        const verts=[root,mid,tip,leaf];
        surface(mesh,side===1?verts:verts.reverse(),foliage[i%3]);
      }
    }
  }

  function boat(mesh,o) {
    const x=o.x+o.w/2,y=o.y+o.d/2,w=o.w/2,d=o.d/2;
    const gunwale=mat([216,189,137]), hull=[shutters[1],chalk,canvasCloth[0],timber][o.variant];
    const outline=[[-1,0],[-.64,-.74],[.40,-.95],[.97,-.43],[.97,.42],[.40,.94],[-.64,.74]];
    const xy=(i,z,scale)=>[x+outline[i][0]*w*scale,y+outline[i][1]*d*scale,z];
    for (let i=0;i<outline.length;i++) {
      const j=(i+1)%outline.length;
      surface(mesh,[xy(i,-.17,.75),xy(j,-.17,.75),xy(j,.37,1),xy(i,.37,1)],hull);
      surface(mesh,[xy(i,.37,1),xy(j,.37,1),xy(j,.37,.86),xy(i,.37,.86)],gunwale);
      surface(mesh,[[x,y,.17],xy(i,.17,.85),xy(j,.17,.85),[x,y,.17]],timber);
    }
    for (const offset of [-.44,0,.42]) box(mesh,x+w*offset,y,.28,.16,d*1.51,.10,gunwale);
    if (!o.variant) return;
    const h=o.variant===3?4.75:3.40;
    box(mesh,x-.18,y,.22,.09,.09,h,timber);
    const peak=[x-.18,y,h+.13],foot=[x-.18,y,.91],clew=[x+w*.76,y+.15,1.17];
    const belly=[x+w*.24,y+.34,h*.54];
    const sail=o.variant===2?canvasCloth[1]:chalk;
    twoSidedTriangle(mesh,peak,foot,belly,sail);
    twoSidedTriangle(mesh,foot,clew,belly,sail);
    twoSidedTriangle(mesh,clew,peak,belly,sail);
  }

  function clockTower(mesh,x,y) {
    const w=2.04, dialY=y+w/2+.065, cz=3.84;
    box(mesh,x,y,.05,w,w,4.82,plaster[2]);
    for (const z of [.18,2.65,4.75]) box(mesh,x,y,z,w+.17,w+.17,.17,marble);
    // A 24-hour dial faces the square. The dark chapter ring separates the ticks.
    const point=(r,a,dy)=>[x+r*Math.sin(a),dialY+dy,cz+r*Math.cos(a)];
    for (let i=0;i<24;i++) {
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      surface(mesh,[point(.79,a,0),point(.79,b,0),point(.65,b,0),point(.65,a,0)],bronze);
      twoSidedTriangle(mesh,[x,dialY+.01,cz],point(.65,a,.01),point(.65,b,.01),chalk);
      surface(mesh,[point(.64,a,.025),point(.64,a+.06,.025),point(.52,a+.06,.025),point(.52,a,.025)],iron);
    }
    for (const [angle,r] of [[-.98,.52],[1.26,.39]]) {
      twoSidedTriangle(mesh,point(.08,angle-Math.PI/2,.05),point(r,angle,.05),point(.08,angle+Math.PI/2,.05),voidInk);
    }
    for (const dx of [-.60,.60]) box(mesh,x+dx,y,4.92,.24,.69,1.04,limestone);
    arch(mesh,x,y,5.87,.48,.19,.64);
    lathe(mesh,x,y,5.03,[[0,.32],[.09,.32],[.16,.23],[.53,.15]],8,bronze);
    roof(mesh,x,y,6.57,1.78,1.11,.46,roofs[0]);
  }

  function cafe(mesh,x,y,variant) {
    const stripe=canvasCloth[variant%3];
    box(mesh,x,y,.05,.12,.12,2.26,timber);
    lathe(mesh,x,y,.60,[[0,.56],[.10,.56]],12,marble);
    for (const direction of [-1,1]) {
      const px=x+direction*.84;
      for (const side of [-1,1]) box(mesh,px+side*.16,y,.05,.07,.40,.34,iron);
      box(mesh,px,y,.37,.44,.48,.09,timber);
      box(mesh,px+direction*.20,y,.44,.08,.45,.45,shutters[0]);
    }
    for (let i=0;i<10;i++) {
      const a=i*Math.PI/5,b=(i+1)*Math.PI/5, cloth=i%2?chalk:stripe;
      const rim=(ang,z)=>[x+1.23*Math.cos(ang),y+1.23*Math.sin(ang),z];
      twoSidedTriangle(mesh,rim(a,1.99),rim(b,1.99),[x,y,2.38],cloth);
      surface(mesh,[rim(a,1.85),rim(b,1.85),rim(b,1.99),rim(a,1.99)],cloth);
    }
  }

  function rosette(mesh,x,y,radius) {
    // Veined limestone triangles fill a dark compass rose set into the paving.
    const point=(r,a,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
    for (let i=0;i<16;i++) {
      const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
      surface(mesh,[point(radius,a,.073),point(radius,b,.073),point(radius-.10,b,.073),point(radius-.10,a,.073)],travertine);
      const end=point(i%2?radius*.55:radius*.90,a,.072);
      twoSidedTriangle(mesh,[x,y,.072],point(radius*.22,a-.28,.072),end,shutters[1]);
      twoSidedTriangle(mesh,[x,y,.072],end,point(radius*.22,a+.28,.072),granite);
    }
  }

  const yellow=mat([255,190,34]);
  function craneAt(hotel) {
    return {x:hotel.x+hotel.w/2-3.13,y:hotel.y+hotel.d/2,z:8.04};
  }
  function craneBrace(mesh,p,q,thick) {
    const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy);
    const ex=-dy/length*thick,ey=dx/length*thick;
    const face=[[p[0]+ex,p[1]+ey,p[2]],[q[0]+ex,q[1]+ey,q[2]],
      [q[0]-ex,q[1]-ey,q[2]+thick],[p[0]-ex,p[1]-ey,p[2]+thick]];
    surface(mesh,face,yellow);surface(mesh,[...face].reverse(),yellow);
  }
  function craneJib(pivot,time) {
    const mesh=[], angle=(pivot.heading ?? 0)+.18*Math.sin(time*.27),c=Math.cos(angle),s=Math.sin(angle),boom=pivot.z;
    const at=(u,v,z)=>[pivot.x+c*u-s*v,pivot.y+s*u+c*v,z];
    const block=(u,v,z,w,d,h,m)=>box(mesh,...at(u,v,z),w,d,h,m,1,angle);
    const brace=(ax,ay,az,bx,by,bz,r)=>craneBrace(mesh,at(ax,ay,az),at(bx,by,bz),r);
    block(.41,.34,boom-.66,.62,.66,.69,yellow);
    block(.42,.68,boom-.46,.50,.035,.34,shutters[1]);
    for(const dy of [-.24,.24]) block(1.94,dy,boom,8.45,.09,.11,yellow);
    block(1.94,0,boom+.56,8.45,.11,.11,yellow);
    for(let i=0;i<14;i++) {
      const start=-2.27+i*.60;
      for(const side of [-.24,.24]) {
        brace(start,side,boom,start+.30,0,boom+.56,.059);
        brace(start+.30,0,boom+.56,start+.60,side,boom,.059);
      }
    }
    for(let i=0;i<3;i++) block(-1.94+i*.25,0,boom-.43,.21,.61,.54,granite);
    const rope=1.46+.18*Math.sin(time*.37);
    block(5.27,0,boom-rope,.065,.07,rope,iron);
    block(5.34,0,boom-rope-.07,.24,.14,.12,yellow);
    return mesh;
  }

  function draw(mesh,o) {
    const {x,y,w,d,type,variant:v}=o, cx=x+w/2,cy=y+d/2;
    const block=(dx,dy,z,width,depth,h,material)=>box(mesh,cx+dx,cy+dy,z,width,depth,h,material);
    if(type==="hrtSplit") {
      const concrete=mat([187,189,181],"stucco"), rim=mat([208,208,199]);
      const glass=mat([73,107,126]), deepGlass=mat([43,60,71]), blue=mat([27,106,159]);
      const metal=mat([136,147,148]), white=mat([244,244,232]), red=mat([201,49,46]);
      const {dx,dy,z}=Neighbourhoods.hrt.pad;
      // The curved studio tower has a column of circular windows and an aerial.
      lathe(mesh,cx-2.6,cy-.45,.12,[[0,1.13],[4.96,1.13],[5.16,.94]],20,concrete);
      block(-1.95,-.86,.12,1.55,2.48,4.95,concrete);
      for(const height of [1.16,2.42,3.72]) {
        // The ring faces the forecourt, so make it out of vertical quadrants.
        for(let i=0;i<16;i++) {
          const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
          const point=(angle,r)=>[cx-2.64+Math.cos(angle)*r,cy+.701,height+Math.sin(angle)*r];
          surface(mesh,[point(b,.28),point(a,.28),point(a,.225),point(b,.225)],rim);
          surface(mesh,[point(b,.225),point(a,.225),point(a,0),point(b,0)],deepGlass);
        }
        block(-2.64,.72,height-.21,.03,.02,.42,metal);
      }
      block(-2.58,-.53,5.18,.065,.06,1.6,metal);
      for(const [height,span] of [[5.48,.70],[5.84,.95],[6.17,.56],[6.48,.34]])
        block(-2.58,-.53,height,span,.06,.048,metal);
      lathe(mesh,cx-2.58,cy-.53,5.92,[[0,.31],[.06,.31]],12,rim);
      // The darker equipment storey rises behind the low glazed wing.
      block(.82,-1.42,.13,2.6,2.48,4.89,concrete);
      block(.82,-1.42,4.95,2.65,2.53,.57,deepGlass);
      for(const u of [.11,1.48,1.89]) block(u,-1.58,5.52,.055,.055,.69,metal);
      block(.75,1.0,.05,5.85,3.55,.36,rim);
      block(.75,1.0,.41,5.66,3.4,1.03,concrete);
      block(.75,1.0,1.44,5.90,3.51,2.06,concrete);
      block(.75,1.0,3.5,6.02,3.62,.22,rim);
      for(let k=0;k<9;k++) {
        const u=-1.93+k*.65;
        for(let row=0;row<2;row++) block(u,2.77,1.68+row*.82,.59,.054,.72,(k+row)%4?glass:deepGlass);
      }
      for(let k=0;k<5;k++)
        block(3.71,-.39+k*.64,1.67,.045,.56,1.57,k%3?glass:deepGlass);
      block(1.82,2.72,.31,1.38,.08,.97,deepGlass);
      block(1.82,2.82,1.32,2.35,.34,.13,metal);
      // The HRT letters are built into the fascia, with the Radio Split blue bar below.
      const letters=["101/101/111/101/101","110/101/110/101/101","111/010/010/010/010"];
      block(-.68,2.79,.48,1.91,.09,.87,white);
      letters.forEach((letter,i)=>letter.split("/").forEach((row,j)=>[...row].forEach((pixel,k)=>{
        if(pixel==="1") block(-1.24+i*.48+k*.12,2.85,1.19-j*.118,.115,.025,.106,i===2?red:deepGlass);
      })));
      block(-.68,2.85,.54,1.91,.03,.14,blue);
      block(dx,dy,3.72,4.73,3.41,.065,deepGlass);
      for(const side of [-1,1]) {
        block(dx+side*2.2,dy,z-.015,.055,3.19,.016,white);
        block(dx,dy+side*1.57,z-.015,4.4,.055,.016,white);
        block(dx+side*.52,dy,z-.012,.15,1.46,.017,white);
      }
      block(dx,dy,z-.012,1.05,.16,.017,white);
      return;
    }
    if(type==="hrtBlueTree") {
      const blue=mat([23,106,176]), light=mat([54,146,208]), base=mat([174,174,158],"ashlar");
      block(0,0,.03,.84,.84,.23,base);
      lathe(mesh,cx,cy,.23,[[0,.11],[3.96,.079],[4.06,.045]],10,blue);
      // Bare blue steel limbs and forks, with the canopy narrowing near the top.
      const branch=(x1,y1,z1,x2,y2,z2,width,material)=>{
        const a=Math.atan2(y2-y1,x2-x1), dx=Math.sin(a)*width, dy=-Math.cos(a)*width;
        surface(mesh,[[x1-dx,y1-dy,z1-width],[x2-dx,y2-dy,z2-width],
          [x2-dx,y2-dy,z2+width],[x1-dx,y1-dy,z1+width]],material);
        surface(mesh,[[x1+dx,y1+dy,z1+width],[x2+dx,y2+dy,z2+width],
          [x2+dx,y2+dy,z2-width],[x1+dx,y1+dy,z1-width]],material);
        surface(mesh,[[x1-dx,y1-dy,z1+width],[x1+dx,y1+dy,z1+width],
          [x2+dx,y2+dy,z2+width],[x2-dx,y2-dy,z2+width]],material);
      };
      for(let i=0;i<18;i++) {
        const level=Math.floor(i/2), angle=i*2.4, z=1.55+level*.26;
        const reach=(1.37-level*.10)*(i%2?.83:1);
        const bx=cx+Math.cos(angle)*reach, by=cy+Math.sin(angle)*reach;
        branch(cx,cy,z,bx,by,z+.2,.057,blue);
        for(const side of [-1,1]) {
          const u=cx+(bx-cx)*.67, v=cy+(by-cy)*.67, a=angle+side*.56;
          branch(u,v,z+.13,u+Math.cos(a)*.34,v+Math.sin(a)*.34,z+.38,.033,light);
        }
      }
      return;
    }
    if(type==="nakicPalace") {
      const pink=mat([231,183,165],"stucco"), gilding=mat([211,162,81]), teal=shutters[0];
      block(-.13,-.08,.05,w-.38,d-.17,4.94,pink);
      lathe(mesh,x+w-.55,y+d-.43,.05,[[0,.53],[4.91,.53],[5.04,.58]],14,pink);
      block(-.05,d/2-.04,.09,w-.18,.15,1.06,teal);
      for (const u of [-1.72,-.63,.54,1.62]) {
        block(u,d/2+.05,.18,.72,.064,.83,voidInk);
        block(u,d/2+.09,1.07,.79,.16,.12,gilding);
        for (const z of [1.63,2.77,3.86]) {
          block(u,d/2,z,.72,.14,.82,marble);
          block(u,d/2+.09,z+.08,.43,.07,.66,teal);
          block(u,d/2+.14,z+.14,.28,.065,.49,voidInk);
          for (let i=-2;i<=2;i++) block(u+i*.13,d/2+.08,z+.85-Math.abs(i)*.04,.10,.09,.10,gilding);
        }
      }
      block(.06,d/2+.23,2.68,3.09,.51,.11,marble);
      for(let i=0;i<13;i++) block(-1.41+i*.244,d/2+.46,2.76,.043,.045,.36,iron);
      block(.06,d/2+.46,3.10,3.03,.05,.074,iron);
      for(const z of [1.23,4.86]) block(0,0,z,w+.12,d+.15,.15,marble);
      roof(mesh,cx,cy,5.01,w+.29,d+.27,1.04,roofs[2]);
      return;
    }
    if(type==="sulphurBaths") {
      const ivory=mat([234,219,176],"stucco"), relief=mat([225,202,150]);
      block(0,0,.05,w-.08,d-.10,3.66,ivory);
      block(0,d/2-.04,.17,1.37,.23,1.73,marble);
      block(0,d/2+.095,.21,.94,.07,1.34,shutters[0]);
      block(0,d/2+.10,1.52,.95,.061,.25,voidInk);
      for (const u of [-1.68,-.86,.86,1.68]) {
        block(u,d/2+.04,.56,.46,.08,.70,tealGlass);
        block(u,d/2+.045,2.03,.46,.10,.85,tealGlass);
        block(u,d/2+.095,2.02,.06,.04,.85,relief);
      }
      for (const u of [-.51,.51]) {
        lathe(mesh,cx+u,y+d+.07,1.94,[[0,.10],[.28,.18],[.50,.11],[.64,.10],[.68,.05]],10,relief,.18,.5);
      }
      block(0,d/2+.055,2.98,w-.81,.10,.36,marble);
      for(let i=0;i<15;i++)
        block((i-7)*.18,d/2+.13,3.08+(i%3)*.028,.078,.035,.10,bronze);
      block(0,0,3.59,w+.11,d+.15,.16,limestone);
      roof(mesh,cx,cy,3.75,w+.26,d+.25,.79,roofs[1]);
      return;
    }
    if(type==="bajamontiPalace") {
      const cream=mat([237,216,181],"stucco"), sage=shutters[0];
      block(0,0,.05,w-.09,d-.10,5.30,cream);
      block(0,0,.05,w+.07,d+.03,1.15,limestone);
      for(const z of [1.14,2.52,3.82,5.24]) block(0,0,z,w+.11,d+.12,.13,marble);
      for(const u of [-1.90,-.96,0,.96,1.90]) {
        block(u,d/2+.015,.13,.58,.067,.87,voidInk);
        arch(mesh,cx+u,y+d+.035,.88,.29,.079,.075,0,limestone);
        for(const z of [1.56,2.81,4.11]) {
          block(u,d/2+.04,z,.59,.08,.75,sage);
          block(u,d/2+.10,z+.07,.35,.05,.60,voidInk);
          block(u,d/2+.08,z-.065,.69,.16,.10,marble);
        }
      }
      block(0,d/2+.21,1.5,2.95,.56,.15,marble);
      for(let i=0;i<11;i++) block((i-5)*.265,d/2+.45,1.63,.042,.05,.40,iron);
      block(0,d/2+.45,2.02,2.82,.057,.075,iron);
      roof(mesh,cx,cy,5.37,w+.24,d+.28,.97,roofs[0]);
      return;
    }
    if(type==="synagogue") {
      block(0,0,.05,w-.08,d-.08,3.68,plaster[2]);
      block(0,d/2+.015,.15,.91,.08,1.58,shutters[1]);
      block(0,d/2+.055,1.79,1.16,.13,.15,marble);
      for (const u of [-.76,.76]) {
        block(u,d/2+.026,2.17,.46,.09,.87,voidInk);
        arch(mesh,cx+u,y+d+.055,2.96,.23,.077,.11,0,chalk);
      }
      block(0,d/2+.047,3.26,.53,.06,.17,bronze);
      roof(mesh,cx,cy,3.75,w+.20,d+.22,.70,roofs[1]);
      return;
    }
    if(type==="fineArtsMuseum" || type==="sculptureGallery") {
      const gallery=type==="sculptureGallery", h=gallery?3.17:3.86, entrance=y+d-.30;
      const stone=gallery?marble:plaster[2];
      block(0,-.32,.05,w-.11,d-.68,h,stone);
      block(0,d/2-.38,.06,gallery?4.11:3.52,.73,.24,travertine);
      for (const u of [-1.43,-.49,.49,1.43])
        column(mesh,cx+u,entrance,.27,gallery?1.79:1.40,.103,limestone);
      for (const u of [-.96,0,.96]) {
        block(u,d/2-.63,.30,.63,.06,1.31,shutters[1]);
        if(!gallery) arch(mesh,cx+u,entrance,1.51,.39,.10,.26,0,marble);
      }
      block(0,d/2-.31,gallery?2.08:2.00,gallery?3.55:3.39,.67,.23,marble);
      for(const u of [-2.80,-2.20,2.20,2.80]) for(const z of [.92,2.45]) {
        block(u,d/2-.56,z,.45,.085,.69,voidInk);
        block(u,d/2-.50,z-.06,.61,.14,.12,chalk);
      }
      block(0,-.32,h,w+.01,d-.49,.16,marble);
      if(gallery) {
        block(0,-.36,h+.16,3.29,d-.70,.30,limestone);
        roof(mesh,cx,cy-.39,h+.46,3.44,d-.59,.47,roofs[2]);
      } else roof(mesh,cx,cy-.32,h+.16,w+.15,d-.41,.87,roofs[1]);
      return;
    }
    if(type==="sustipanPavilion") {
      lathe(mesh,cx,cy,.05,[[0,1.33],[.16,1.33],[.26,1.19]],12,travertine);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        column(mesh,cx+.94*Math.cos(a),cy+.94*Math.sin(a),.25,1.60,.11,marble);
      }
      lathe(mesh,cx,cy,1.83,[[0,1.15],[.17,1.20],[.23,1.12],[.54,.65],[.69,.085]],16,chalk);
      return;
    }
    if(type==="campusLectureTerrace") {
      const step=mat([211,191,156],"ashlar"), brick=mat([150,103,80],"brick");
      block(0,0,.06,w-.12,d-.11,.29,step);
      block(0,d/2-1.03,.35,w-1.14,1.72,.13,brick);
      for(let row=0;row<5;row++) {
        const depth=d-2.18-row*.67;
        block(0,-d/2+.09+depth/2,.35+row*.30,w-.52,depth,.30,step);
        for(const side of [-1,1]) block(side*(w/2-.48),-d/2+.41+(4-row)*.67,.65+row*.30,.35,.70,.12,brick);
      }
      for(const u of [-.85,.85]) block(u,-d/2+.30,1.85,.16,.18,.79,iron);
      block(0,-d/2+.30,2.60,1.88,.10,.11,iron);
      return;
    }
    if(type==="campusGlasshouse") {
      const frame=mat([216,224,181]), glass=mat([101,161,143]), shaded=mat([54,114,102]);
      block(0,0,.055,w-.10,d-.14,.32,limestone);
      const span=(w-.30)/3;
      for(let bay=0;bay<3;bay++) {
        const u=(bay-1)*span;
        block(u,0,.37,span-.05,d-.29,2.19,shaded);
        const a=[cx+u-span/2,cy-d/2+.16,2.56], b=[cx+u+span/2,cy-d/2+.16,3.50];
        const c=[b[0],cy+d/2-.16,b[2]], e=[a[0],c[1],a[2]];
        surface(mesh,[a,b,c,e],glass);
        surface(mesh,[c,e,[e[0],e[1],2.52],[c[0],c[1],2.52]],shaded);
        for(const side of [-1,1]) block(u+side*(span/2-.06),0,2.56,.13,d-.21,side===1?.98:.17,frame);
        for(let j=0;j<5;j++) block(u+(j-2)*span*.22,d/2-.122,.42,.065,.09,2.15,frame);
      }
      for(let j=0;j<8;j++) block(w/2-.082,(j-3.5)*.73,.38,.10,.065,2.22,frame);
      block(0,d/2-.077,.38,.73,.10,1.61,voidInk);
      block(0,d/2-.071,1.99,1.21,.14,.13,frame);
      return;
    }
    if(type==="campusSundial") {
      const copper=mat([161,119,74]), water=mat([57,130,142]);
      const radius=Math.min(w,d)*.45;
      lathe(mesh,cx,cy,.06,[[0,radius],[.25,radius],[.39,radius-.13]],20,limestone);
      lathe(mesh,cx,cy,.445,[[0,radius-.26],[.028,radius-.26]],20,water);
      lathe(mesh,cx,cy,.48,[[0,1.12],[.12,1.12],[.19,1.03]],16,granite);
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        box(mesh,cx+.83*Math.cos(a),cy+.83*Math.sin(a),.68,.23,.09,.035,copper,1,a);
      }
      surface(mesh,[[cx-.47,cy+.30,.70],[cx+.48,cy-.30,.70],[cx+.30,cy-.19,2.01],[cx+.30,cy-.19,2.01]],copper);
      surface(mesh,[[cx+.30,cy-.19,2.01],[cx+.48,cy-.30,.70],[cx-.47,cy+.30,.70],[cx-.47,cy+.30,.70]],copper);
      return;
    }
    if(type==="campusLibrary") {
      const concrete=mat([228,231,220],"stucco"), glass=mat([62,116,142]), trim=mat([159,181,181]);
      block(0,-.20,.06,w-.30,d-.55,.25,concrete);
      block(0,-.55,.27,9.68,4.18,2.16,glass);
      for(const u of [-4.35,-2.08,2.08,4.35]) block(u,1.91,.27,.22,.24,2.16,trim);
      block(-2.94,-.25,2.43,5.68,5.25,3.58,glass);
      block(3.05,-.59,2.43,5.45,4.46,2.56,glass);
      for(const [u,n,l,span,top] of [[-2.94,-.25,5.68,5.25,6.01],[3.05,-.59,5.45,4.46,4.99]]) {
        block(u,n,top,l+.13,span+.09,.14,concrete);
        block(u,n,2.43,l+.13,span+.09,.19,concrete);
        for(let z=3.22;z<top;z+=.83) block(u,n,z,l+.03,span+.03,.075,trim);
        for(let i=1;i<10;i++) block(u+(i/10-.5)*l,n+span/2,2.63,.045,.06,top-2.63,trim);
        for(let i=1;i<7;i++) block(u+l/2,n+(i/7-.5)*span,2.63,.06,.045,top-2.63,trim);
      }
      // The white folded shell cuts diagonally across the darker glazing.
      const p=(u,n,z)=>[cx+u,cy+n,z];
      const fold=[p(-5.75,2.44,5.94),p(-.13,2.44,3.57),p(-.13,-2.87,3.57),p(-5.75,-2.87,5.94)];
      surface(mesh,[...fold].reverse(),concrete);
      surface(mesh,[fold[0],fold[1],p(-.13,2.44,2.61),p(-5.75,2.44,2.61)],concrete);
      block(.05,1.52,.29,2.18,.13,1.68,voidInk);
      block(.05,1.60,.31,.045,.08,1.64,trim);
      return;
    }
    if(type==="campusFaculties") {
      const facade=mat([193,206,201]), cool=mat([75,116,139]), warm=mat([177,97,70],"stucco");
      block(0,-.08,.05,w-.25,d-.23,3.88,cool);
      block(-2.13,-.12,.05,1.07,d-.20,4.84,warm);
      block(1.22,-.40,3.88,2.36,2.76,1.13,facade);
      for(const z of [1.19,2.45,3.91]) block(0,-.05,z,w-.11,d-.16,.15,facade);
      for(let i=0;i<12;i++) block(-2.66+i*.48,d/2-.081,1.34,.074,.22,2.57,facade);
      for(let i=0;i<8;i++) block(w/2-.112,-1.72+i*.52,.09,.22,.073,3.82,facade);
      block(.86,d/2-.13,.10,1.89,.20,1.04,voidInk);
      block(.86,d/2-.47,1.19,2.25,.90,.13,facade);
      return;
    }
    if(type==="campusFesb") {
      const concrete=mat([220,211,188],"stucco"), slate=mat([83,95,103]), blue=mat([95,149,170]);
      block(.33,-.67,.05,w-.90,d-1.53,4.40,concrete);
      block(-2.48,-.58,.06,.78,d-1.59,5.06,slate);
      block(.52,d/2-.68,.06,4.71,1.08,1.77,tealGlass);
      block(.49,d/2-.49,1.83,4.84,.80,.21,concrete);
      for(const z of [2.44,3.59]) {
        block(.35,d/2-1.39,z,4.86,.12,.62,blue);
        block(w/2-.12,-.72,z,.12,d-1.79,.62,blue);
        for(let i=0;i<9;i++) block(w/2-.04,-3.37+i*.65,z,.13,.053,.62,slate);
        for(let i=0;i<7;i++) block(-1.76+i*.68,d/2-1.30,z,.061,.07,.62,slate);
      }
      for(let i=0;i<3;i++) block(.2+i*.73,-1.02,4.46,.41,2.95,.13,blue);
      return;
    }
    if(type==="campusResidence") {
      const shell=mat([228,223,201],"stucco"), pineGreen=mat([82,132,119]), yellow=mat([218,165,83]);
      block(.14,-.23,.06,w-.50,d-.64,6.21,shell);
      block(-2.33,-.20,.06,1.13,d-.53,6.74,pineGreen);
      block(0,d/2-.23,.11,w-.75,.22,1.21,tealGlass);
      block(.14,d/2-.26,1.39,w-.49,.46,.15,pineGreen);
      for(let j=0;j<5;j++) {
        const z=1.75+j*.85;
        for(let i=0;i<6;i++) {
          block(-1.78+i*.82,d/2-.48,z,.49,.17,.50,tealGlass);
          block(-1.78+i*.82,d/2-.32,z+.48,.66,.27,.085,(i+j)%4===0?yellow:shell);
        }
        for(let i=0;i<7;i++) block(w/2-.085,-2.73+i*.86,z,.13,.48,.49,tealGlass);
      }
      block(.15,-.22,6.27,w-.34,d-.46,.16,shell);
      block(-2.33,d/2-.45,1.61,.50,.13,4.65,tealGlass);
      return;
    }
    if(type==="splitCruiser") {
      const concrete=mat([218,205,178],"stucco"), rib=mat([187,174,150]);
      for(let bay=0;bay<3;bay++) {
        const dy=-4+bay*4, floors=9-bay*2, setback=bay*.58, edge=w/2-.67-setback;
        block(-setback/2,dy,.06,w-1.26-setback,3.95,1.38+floors*.91,concrete);
        block(edge-.18,dy-1.36,.06,.81,.79,1.92+floors*.91,rib);
        block(edge+.205,dy-1.36,1.45,.062,.28,floors*.91-.27,tealGlass);
        block(-.81,dy+1.07,.063,4.46,1.36,1.13,iron);
        for(let j=0;j<floors;j++) {
          const z=1.43+j*.91;
          block(edge+.08,dy+.43,z+.19,.09,2.43,.59,voidInk);
          block(edge+.33,dy+.43,z,.71,2.63,.17,concrete);
          block(edge+.63,dy+.43,z+.17,.14,2.63,.25,rib);
          block(edge+.43,dy+.23,z+.42,.15,.62,.29,canvasCloth[(bay+j)%canvasCloth.length]);
          block(-1.37,dy+1.98,z+.29,1.32,.10,.56,tealGlass);
        }
      }
      return;
    }
    if(type==="splitLoggias") {
      const concrete=mat([207,181,156],"stucco"), beam=mat([227,209,177]);
      block(-.21,-.23,.057,w-.55,d-.50,4.16,concrete);
      block(-.52,-1.09,4.21,w-1.18,d-2.18,1.08,concrete);
      block(-1.06,-2.03,5.29,w-2.28,d-4.14,1.06,concrete);
      for(let j=0;j<5;j++) {
        const z=.87+j*1.05, inset=Math.max(0,j-2)*.86, front=d/2-.31-inset;
        block(-.39,front,z,w-.89-inset,.12,.7,voidInk);
        block(-.39,front+.16,z-.15,w-.71-inset,.56,.16,beam);
        for(let i=0;i<4;i++) {
          block(-2.39+i*(1.13-inset*.19),front+.24,z,.12,.29,.73,beam);
          block(-1.99+i*(1.13-inset*.19),front+.24,z+.36,.64-inset*.16,.08,.27,
            canvasCloth[(i+j)%canvasCloth.length]);
        }
        block(w/2-.44-inset*.66,-.58-inset/2,z,.12,d-1.54-inset,.65,tealGlass);
      }
      return;
    }
    if(type==="splitPrima") {
      const facade=mat([214,180,130],"stucco"), rust=mat([158,90,63]), glass=mat([77,114,119]);
      block(0,-.19,.06,w-.23,d-.55,2.58,facade);
      block(0,-.29,2.64,w-.15,d-.65,.28,rust);
      block(-.03,d/2-.32,.12,w-.44,.17,1.33,glass);
      block(0,d/2-.32,1.56,w-.11,.61,.17,rust);
      for(let i=0;i<7;i++) block((i-3)*1.21,d/2-.12,.08,.16,.14,1.47,facade);
      for(let i=0;i<15;i++) block((i-7)*.49,d/2-.34,1.81,.09,.18,.78,rust);
      block(w/2-.11,.23,.14,.15,1.24,1.24,glass);
      return;
    }
    if(type==="splitSlab") {
      const concrete=mat([192+v*10,187+v*8,165+v*7],"stucco"), floor=1.03, levels=6+v*2;
      const glass=mat([81,118,129]), blinds=[shutters[1],canvasCloth[1],chalk,canvasCloth[0]];
      const h=levels*floor+1.04;
      block(0,0,.05,w-.22,d-.25,h,concrete);
      block(0,d/2-.06,.15,w-.47,.14,1.00,glass);
      for(let j=0;j<levels;j++) {
        const z=1.17+j*floor;
        block(0,0,z-.15,w-.09,d-.12,.11,limestone);
        for(let i=1;i<d-1;i+=2) {
          const dy=i-d/2+.35, shade=blinds[(i+j+v)%blinds.length];
          block(w/2-.09,dy,z,.10,1.55,.69,glass);
          block(w/2+.12,dy,z-.13,.48,1.68,.12,concrete);
          block(w/2+.31,dy,z+.06,.08,1.54,.27,shade);
        }
        for(let i=1;i<w-1;i++) block(i-w/2+.25,d/2-.1,z,.58,.12,.69,glass);
      }
      block(w*.29,-d*.21,h,1.21,1.65,.70,limestone);
      return;
    }
    if(type==="sportCourt") {
      const colors=v?[[70,151,155],[220,135,113]]:[[201,124,91],[112,145,119]];
      const surfaceColor=mat(colors[0]), zone=mat(colors[1]);
      block(0,0,.067,w-.15,d-.14,.032,surfaceColor);
      block(0,0,.10,w*.41,d*.9,.009,zone);
      for(const u of [-1,1]) {
        block(u*(w/2-.30),0,.114,.061,d-.59,.013,chalk);
        block(0,u*(d/2-.29),.114,w-.56,.061,.013,chalk);
      }
      block(0,0,.114,.068,d-.54,.013,chalk);
      if(v) {
        for(const u of [-1,1]) {
          const end=u*(w/2-.48);
          block(end-u*.43,0,.114,1.16,d*.43,.016,zone);
          block(end,0,.13,.103,.103,1.85,iron);
          block(end-u*.085,0,1.63,.13,.66,.43,chalk);
          block(end-u*.25,0,1.67,.28,.29,.042,canvasCloth[0]);
        }
      } else {
        block(0,0,.71,.076,d*.65,.06,chalk);
        for(const dy of [-d*.32,d*.32]) block(0,dy,.10,.09,.09,.68,iron);
        for(let i=-7;i<=7;i++) block(0,i*d*.042,.16,.032,.026,.57,iron);
        for(const z of [.22,.38,.54]) block(0,0,z,.029,d*.63,.027,iron);
      }
      return;
    }
    if(type==="solarPavilion" || type==="beachCanopy") {
      const solar=type==="solarPavilion", steel=mat([113,137,137]), panel=mat([59,87,112]);
      if(solar) block(0,-.35,.05,w-.41,d-1.05,1.55,plaster[4]);
      for(const u of [-1,1]) for (const f of solar?[-.32,.32]:[-.34,0,.34])
        block(u*w*.43,f*d,.05,.13,.13,solar?2.18:2.06,steel);
      if(solar) {
        for(let i=0;i<8;i++) {
          block((i-3.5)*w*.117,0,2.18,w*.11,d-.20,.11,panel);
          for(const t of [-.27,0,.27]) block((i-3.5)*w*.117,t*d,2.29,w*.107,.037,.017,steel);
        }
      } else {
        for(let i=0;i<7;i++) {
          block((i-3)*w*.128,0,2.06,.072,d-.30,.10,steel);
          if(i%2===0) block((i-3)*w*.128,0,2.19,w*.123,d-.34,.045,i===0?canvasCloth[1]:canvasCloth[2]);
        }
      }
      return;
    }
    if(type==="flowerStand") {
      const bloom=[mat([221,100,114]),mat([255,200,90]),mat([184,139,201])];
      block(0,0,.09,.77,.48,.56,timber);
      block(0,0,.63,.88,.57,.085,endwood);
      for(let i=0;i<3;i++) {
        const px=cx+(i-1)*.24, py=cy+(i%2)*.10;
        lathe(mesh,px,py,.70,[[0,.08],[.17,.12],[.22,.10]],7,roofs[2]);
        box(mesh,px,py,.87,.056,.041,.31,foliage[0]);
        lathe(mesh,px,py,1.10+(i%2)*.085,[[0,.06],[.07,.16],[.14,.091]],8,bloom[(v+i)%3]);
      }
      return;
    }
    if(type==="stonePlanter") {
      block(0,0,.05,.83,.78,.26,limestone);
      block(0,0,.31,.71,.65,.039,timber);
      for(const u of [-.22,0,.22])
        lathe(mesh,cx+u,cy+u*.35,.30,[[0,.092],[.23,.17],[.43,.075]],7,foliage[1]);
      return;
    }
    if(type==="lanternPost" || type==="waypost") {
      const lantern=type==="lanternPost", h=lantern?1.76:1.15;
      lathe(mesh,cx,cy,.05,[[0,.13],[.19,.13],[.29,.059],[h,.039]],8,iron);
      if(lantern) {
        block(0,0,1.79,.25,.24,.28,canvasCloth[1]);
        for(const dx of [-.13,.13]) for(const dy of [-.12,.12]) block(dx,dy,1.79,.035,.035,.31,iron);
        roof(mesh,cx,cy,2.10,.33,.33,.21,iron);
      } else {
        for(const side of [-1,1]) {
          block(side*.22,0,1.10+side*.115,.54,.095,.17,canvasCloth[(v+(1+side)/2)%3]);
          block(side*.24,.052,1.16+side*.115,.29,.045,.040,chalk);
        }
      }
      return;
    }
    if(type==="shopCanopy") {
      for(let i=0;i<6;i++) {
        const a=x+i*.20-.10,b=a+.20,c=i%2?chalk:canvasCloth[v];
        twoSidedTriangle(mesh,[a,y-.045,2.56],[b,y-.045,2.56],[b,y+.72,2.27],c);
        twoSidedTriangle(mesh,[a,y-.045,2.56],[b,y+.72,2.27],[a,y+.72,2.27],c);
        box(mesh,(a+b)*.5,y+.72,2.15,.20,.045,.12,c);
      }
      return;
    }
    if(type==="gardenFigure") {
      block(0,0,.05,.54,.57,.53,marble);
      lathe(mesh,cx,cy,.57,[[0,.20],[.13,.23],[.33,.14],[.63,.17],[.78,.22],[1.01,.15],[1.23,.10]],
        12,v?bronze:limestone,.79,1.34);
      return;
    }
    if(type==="ridgeFace") {
      const face=mat([196,181,154],"ashlar"), pale=mat([221,207,176],"earth");
      const ledges=8, height=2.2+.24*v;
      for(let i=0;i<ledges;i++) {
        const section=k=>{
          const xx=x+w*k/ledges, n=noise(k,v,18);
          const front=y+d-.24-.25*n;
          return [[xx,front,.05],[xx,front-.18,height*(.37+.11*n)],
            [xx,front-.52,height*(.58+.11*n)],[xx,front-.44,height*(.66+.08*n)],
            [xx,front-.89,height*(.88+.13*n)],[xx,y+.15,height*(1.05+.13*n)]];
        };
        const a=section(i),b=section(i+1);
        for(let j=0;j<5;j++) surface(mesh,[b[j],a[j],a[j+1],b[j+1]],j===2?pale:j===4?paving.g:face);
        if(i===0 || i===ledges-1) {
          const edge=i===0?a:b, rear=[edge[0][0],y+.15,.05];
          for(let j=0;j<5;j++) twoSidedTriangle(mesh,rear,edge[j],edge[j+1],face);
        }
      }
      if(v===1) {
        block(0,d*.24,1.17,1.22,.76,1.12,limestone);
        block(0,d*.24+.39,1.17,.42,.055,.84,voidInk);
        roof(mesh,cx,cy+d*.24,2.29,1.48,.98,.36,roofs[1]);
      }
      return;
    }
    if(type==="washingtonBlock") {
      // Ulica Georgea Washingtona 4-7: a cream-rendered 1960s block, five floors under ONE
      // flat roof. A blank west end, a middle with recessed loggias, white railings and
      // perforated concrete screens, and an east end with loggias.
      const cream=mat([226,212,180],"stucco"), shade=mat([201,186,153],"stucco");
      const white=mat([244,241,232]), lattice=mat([214,210,198],"brick"), hole=mat([92,90,84]);
      const glass=mat([70,88,98]), blind=mat([186,132,74]), slab=mat([205,200,188]);
      const basement=mat([120,112,98],"stucco");
      const floor=.95, z0=.05, front=1.5, F=5, top=z0+.8+F*floor;
      const tints=[blind,canvasCloth[0],shutters[0]];
      // Dark half-sunk ground floor and a flat concrete canopy over the entrance steps.
      block(0,-.2,z0,5.9,3.2,.8,basement);
      block(-.9,1.62,.62,2.0,.5,.05,slab);
      // One body for the whole building, then the single roof slab and parapet on top.
      block(-2.2,-.2,z0+.8,1.6,3.0,F*floor,cream);
      block(0,-.3,z0+.8,2.8,2.5,F*floor,cream);
      block(2.2,.5,z0+.8,1.6,2.8,F*floor,cream);
      block(0,.15,top,5.95,3.3,.1,slab);
      block(0,1.75,top+.1,5.95,.05,.3,white);
      block(0,-1.5,top+.1,5.95,.05,.3,white);
      block(-2.95,.15,top+.1,.05,3.3,.3,white);
      block(2.95,.15,top+.1,.05,3.3,.3,white);
      // West end: blank wall with a stair slit.
      for(let f=0;f<F;f++) block(-1.4+.01,1.15,z0+.8+f*floor+.35,.05,.1,.55,glass);
      // Middle: a loggia on each floor behind a projecting slab.
      for(let f=0;f<F;f++) {
        const z=z0+.8+f*floor;
        block(0,.5,z,2.9,2.0,.09,slab);
        block(0,front-.05,z+.09,2.8,.05,.4,white);
        block(.62,front-.05,z+.09,.62,.07,.75,lattice);
        for(let r=0;r<3;r++) block(.62,front-.01,z+.2+r*.22,.5,.03,.06,hole);
        for(const u of [-.95,.2,1.15]) {
          block(u,.97,z+.14,.5,.04,.7,glass);
          if((f+Math.round(u*4))%2===0) block(u+.42,.96,z+.1,.32,.06,.62,tints[(f+Math.round(u*3)+9)%3]);
        }
        // East end loggias.
        block(2.2,1.0,z,1.7,.9,.09,slab);
        block(2.2,1.44,z+.09,1.6,.04,.4,white);
        block(2.2,1.04,z+.2,.55,.04,.6,glass);
        block(2.92,.5,z+.3,.05,.8,.5,glass);
      }
      // Low roof gear only: the roof stays one flat plane.
      block(2.2,-.2,top+.1,.5,.35,.12,mat([68,80,100]));
      block(-.5,.3,top+.1,.5,.45,.12,shade);
      block(-1.9,.4,top+.1,.3,.05,.2,white);
      block(.9,.2,top+.1,.35,.18,.2,white);
      return;
    }
    if(type==="osManus") {
      // OŠ Manuš, Vukovarska 11: a monumental stone school (built 1911-13 as the Martinis-Marchi
      // home), three storeys of ashlar, a pedimented centre, green shutters, a hipped tile roof
      // and the old chapel, now the gym, as a lower wing on the east.
      const stone=mat([214,198,160],"ashlar"), plinth=mat([170,152,120],"ashlar");
      const glass=mat([70,92,100]), green=shutters[0], pale=mat([236,226,198],"ashlar");
      const floor=1.1, z0=.05, bw=w-2.4, bd=d-.6, south=bd/2;
      const cxm=-1.2;
      block(cxm,0,z0,bw,bd,.55,plinth);
      block(cxm,0,z0+.55,bw-.1,bd-.1,3*floor,stone);
      // Rows of arched-looking windows with shutters on the south and east faces.
      const bays=Math.floor(bw/1.15);
      for(let f=0;f<3;f++) for(let k=0;k<bays;k++) {
        const u=cxm-bw/2+(k+.5)*bw/bays, z=z0+.55+f*floor+.28;
        if(Math.abs(u-cxm)<.7 && f===0) continue;
        block(u,south+.01,z,.46,.05,.66,glass);
        block(u-.32,south+.03,z,.14,.05,.66,green); block(u+.32,south+.03,z,.14,.05,.66,green);
        block(u,south+.03,z+.7,.58,.05,.08,pale);
      }
      for(let f=0;f<3;f++) block(cxm+bw/2,.3,z0+.55+f*floor+.28,.05,.46,.66,glass);
      // Pedimented central entrance block with steps and a double door.
      block(cxm,south+.2,z0,2.0,.5,3*floor+.55,pale);
      block(cxm,south+.46,z0+.55,.9,.06,1.0,iron);
      block(cxm,south+.5,z0,2.0,.5,.2,plinth);
      block(cxm,south+.2,z0+.55+3*floor,2.2,.6,.18,pale);
      roof(mesh,cx+cxm,cy+south+.2,z0+.55+3*floor+.18,2.2,.62,.45,roofs[3]);
      // Cornice and the hipped roof.
      block(cxm,0,z0+.55+3*floor,bw+.18,bd+.18,.16,pale);
      roof(mesh,cx+cxm,cy,z0+.55+3*floor+.16,bw+.3,bd+.3,1.15,roofs[0]);
      block(cxm+1.4,-.4,z0+.55+3*floor+.9,.35,.35,.9,stone);
      // The chapel wing: two storeys, a tall arched window and its own hipped roof.
      const wx=bw/2+cxm+1.0, wd=bd-.7, wh=2*floor+.6;
      block(wx+.3,.1,z0,2.2,wd,.55,plinth);
      block(wx+.3,.1,z0+.55,2.1,wd-.1,wh,stone);
      block(wx+.3,.1+wd/2+.01,z0+.9,.55,.05,1.5,glass);
      block(wx+.3,.1+wd/2+.03,z0+2.35,.7,.05,.1,pale);
      block(wx+.3+1.06,.1,z0+.9,.05,.55,1.4,glass);
      roof(mesh,cx+wx+.3,cy+.1,z0+.55+wh,2.4,wd+.2,.85,roofs[2]);
      // Flagpole at the gate.
      block(cxm-2.6,south+.9,z0,.06,.06,3.2,iron);
      block(cxm-2.4,south+.9,z0+2.75,.4,.04,.28,canvasCloth[0]);
      return;
    }
    if(type==="schoolBlock") {
      // Three-storey Split school or seminary behind a low stone wall, hedge and
      // palms, like the 1900s buildings on Zrinsko-Frankopanska. v: 0 Tehnička škola
      // (pale grey render, flag), 1 Nadbiskupsko sjemenište (peach, balcony, arched
      // timber door), 2 Industrijska škola (cream, plain).
      const k=v%3;
      const wall=[mat([222,223,212],"stucco"),mat([226,178,138],"stucco"),mat([234,218,174],"stucco")][k];
      const trim=mat([242,238,224],"stucco"), glass=mat([62,78,88]), ivy=mat([62,104,64]), stoneWall=mat([160,152,128],"ashlar");
      const slat=[shutters[0],shutters[2],shutters[1]][k];
      const bd=d-1, by=-d/2+bd/2, sy=-d/2+bd, floor=1.1, H=.3+3*floor;
      block(0,by,.05,w-.4,bd,H,wall);
      block(0,by+.03,.05,w-.34,bd+.06,.3,travertine);
      block(0,by+.09,H-.02,w-.2,bd+.18,.16,trim);
      roof(mesh,cx,cy+by+.15,H+.14,w-.1,bd+.3,.7,roofs[(v+1)%4]);
      block(w/2-1.6,by-.2,H+.2,.4,.4,.9,limestone);
      const cols=Math.max(3,Math.floor((w-1.2)/1.25)), gap=(w-1.2)/cols;
      for(let f=0;f<3;f++) for(let i=0;i<cols;i++) {
        const u=(i-(cols-1)/2)*gap, z=.52+f*floor, door=k===1 && f===0 && i===Math.floor(cols/2);
        if(door) continue;
        block(u,sy+.02,z,.52,.05,.62,glass);
        block(u,sy+.04,z+.62,.66,.08,.09,trim);
        block(u,sy+.05,z-.07,.64,.09,.06,trim);
        if(k===1) { block(u-.33,sy+.03,z,.15,.05,.62,slat); block(u+.33,sy+.03,z,.15,.05,.62,slat); }
      }
      if(k===1) {
        const u=((Math.floor(cols/2))-(cols-1)/2)*gap;
        block(u,sy+.03,.05,.82,.07,1.0,timber); block(u,sy+.05,1.0,1.0,.08,.12,trim);
        block(u-.55,sy+.05,.05,.1,.08,1.1,trim); block(u+.55,sy+.05,.05,.1,.08,1.1,trim);
        block(u,sy+.30,.05+floor+.4,1.9,.55,.09,limestone);
        for(let b=-4;b<=4;b++) block(u+b*.21,sy+.54,.05+floor+.5,.04,.04,.36,iron);
        block(u,sy+.54,.05+floor+.86,1.9,.05,.05,iron);
      } else {
        const u=0;
        block(u,sy+.04,.05,.9,.07,1.05,glass); block(u,sy+.07,1.05,1.2,.1,.1,trim);
        block(u-.55,sy+.08,.05,.1,.08,1.1,trim); block(u+.55,sy+.08,.05,.1,.08,1.1,trim);
      }
      // Yard wall with a gate gap, ivy hedge and two palms.
      const half=(w-.2-1.4)/2, wy=d/2-.15;
      for(const sgn of [-1,1]) {
        block(sgn*(.7+half/2),wy,.05,half,.22,.45,stoneWall);
        block(sgn*(.7+half/2),wy-.18,.46,half,.3,.5,ivy);
        block(sgn*.72,wy,.05,.2,.26,.85,trim);
        palm(mesh,cx+sgn*(w/2-1.9),cy+d/2-1.65);
      }
      if(k===0) {
        const px=-w/2+.5;
        block(px,wy-.3,.05,.06,.06,2.9,iron);
        [[210,52,52],[240,240,235],[44,70,150]].forEach((c,j)=>block(px+.22,wy-.3,2.5+(2-j)*.13,.4,.03,.13,mat(c)));
      }
      return;
    }
    if(type==="konzum") {
      const red=mat([189,46,52]), green=mat([70,127,73]), glass=mat([102,154,161]);
      const white=mat([242,237,216],"stucco"), front=d/2;
      block(0,0,.05,w,d,1.7,white);
      block(0,front+.018,.19,w-.54,.07,1.17,glass);
      for(let k=0;k<8;k++) block(k-3.5,front+.08,.18,.065,.06,1.24,iron);
      block(1.65,front+.10,.08,1.26,.07,1.31,iron);
      for(const dx of [1.36,1.93]) block(dx,front+.15,.12,.50,.035,1.18,glass);
      block(0,front+.24,1.46,w+.16,.66,.16,green);
      block(0,0,1.74,w+.22,d+.22,.18,white);
      block(0,front+.08,1.70,w+.06,.15,1.04,red);
      const sign=["101 111 1001 111 101 10001","110 101 1101 001 101 11011",
        "100 101 1011 010 101 10101","110 101 1001 100 101 10001","101 111 1001 111 111 10001"];
      sign.forEach((row,j)=>[...row].forEach((bit,k)=>{
        if(bit==="1") block((k-(row.length-1)/2)*.181,front+.171,2.49-j*.153,.174,.038,.153,white);
      }));
      block(-2.2,-.53,1.93,1.48,.77,.39,iron);
      for(let i=0;i<4;i++) block(-2.7+i*.33,-.53,2.32,.12,.61,.035,white);
      return;
    }
    if(type==="summitMast") {
      block(0,0,.05,.96,.94,.30,limestone);
      block(0,0,.35,.11,.11,4.6,iron);
      for(let i=0;i<3;i++) {
        const z=4.01+i*.24;
        surface(mesh,[[cx,cy,z],[cx+1.22,cy+.22,z-.12],[cx+1.22,cy+.22,z+.12],[cx,cy,z+.24]],
          [shutters[1],chalk,canvasCloth[0]][i]);
        surface(mesh,[[cx,cy,z+.24],[cx+1.22,cy+.22,z+.12],[cx+1.22,cy+.22,z-.12],[cx,cy,z]],
          [shutters[1],chalk,canvasCloth[0]][i]);
      }
      return;
    }
    if(type==="hotelMarjan") {
      const concrete=mat([169,168,155],"ashlar"), edge=mat([218,211,189]);
      const hoarding=mat([79,122,126]);
      // Open concrete floors and a stair core rise above the long waterfront podium.
      block(0,0,.04,w,d,.18,concrete);
      block(1.12,-.60,.22,1.05,1.14,6.61,concrete);
      for(let floor=0;floor<8;floor++) {
        const z=.23+floor*.82,span=floor<2?7.95:4.54,middle=floor<2?0:1.10;
        for(const dx of [-.45,0,.45]) for(const dy of [-1.32,1.30])
          block(middle+span*dx,dy,z,.21,.24,.68,concrete);
        block(middle,0,z+.66,span,3.27,.16,edge);
      }
      for(let i=0;i<8;i++) block(-.96+i*.58,1.22,6.79,.048,.05,.43,iron);
      block(0,d/2-.07,.22,w,.14,.71,hoarding);
      for(let i=0;i<4;i++) block(3.42-i*.23,1.87,.72,.13,.15,.14,yellow);
      // Yellow lattice mast, triangulated jib, counterweights and a suspended hook.
      const pivot=craneAt(o),mast=pivot.x-cx,rail=.56,boom=pivot.z;
      const brace=(ax,ay,az,bx,by,bz,r)=>craneBrace(mesh,[cx+ax,cy+ay,az],[cx+bx,cy+by,bz],r);
      block(mast,0,.22,1.22,1.22,.38,concrete);
      for(const dx of [-rail/2,rail/2]) for(const dy of [-rail/2,rail/2])
        block(mast+dx,dy,.60,.10,.10,boom-.60,yellow);
      for(let i=0;i<10;i++) {
        const z=.61+i*.74;
        block(mast,0,z,.66,.66,.075,yellow);
        brace(mast-.28,.28,z,mast+.28,.28,z+.74,.068);
        brace(mast+.28,-.28,z,mast+.28,.28,z+.74,.068);
      }
      return;
    }
    if(type==="drzicevaTower") {
      const cream=mat([223,205,152],"stucco"), white=mat([232,228,211]), glass=mat([100,130,144]);
      const z0=.74, storey=.80, floors=11, top=z0+floors*storey;
      block(0,0,.05,w,d,.69,plaster[2]);
      block(0,0,z0,w,d,top-z0,cream);
      for(let i=0;i<floors;i++) {
        const z=z0+i*storey, face=d/2;
        block(0,face+.015,z,w,.05,.065,white);
        for(let k=0;k<6;k++) {
          const u=((k+.5)/6-.5)*w, bay=w/6-.09;
          const shutter=noise(i,k,54), wide=(k+i)%4===0;
          block(u,face+.044,z+.13,bay*(wide?.96:.63),.05,.47,white);
          block(u,face+.081,z+.18,bay*(wide?.88:.53),.044,.36,shutter>.75?plaster[2]:glass);
          if(wide || shutter<.2) block(u,face+.11,z+.18,.043,.03,.35,white);
          if(wide) block(u,face+.11,z+.12,bay,.17,.14,white);
          if(shutter>.84) {
            block(u-bay*.30,face+.15,z+.10,.18,.17,.14,white);
            block(u-bay*.31,face+.24,z+.13,.09,.012,.07,iron);
          }
        }
        for(let k=0;k<3;k++) block(w/2+.016,(k-1)*d*.27,z+.17,.05,.45,.40,glass);
      }
      for(const u of [-w/2+.06,w/2-.06]) block(u,0,.74,.12,d+.06,top-.74+.70,white);
      block(0,0,top,w+.07,d+.07,.11,white);
      for(let i=0;i<=6;i++) {
        const u=-w/2+.06+i*(w-.12)/6;
        for(const side of [-1,1]) block(u,side*(d/2-.07),top+.1,.085,.12,.65,white);
        block(u,0,top+.74,.085,d,.075,white);
      }
      for(const side of [-1,1]) block(0,side*(d/2-.07),top+.74,w,.11,.09,white);
      return;
    }
    if(type==="drzicevaShops") {
      const rose=mat([209,177,163],"stucco"),lime=mat([190,196,126],"stucco"),glass=mat([82,120,124]);
      block(0,0,.05,w,d,1.03,v?lime:limestone);
      block(0,d/2+.022,.13,w-.3,.05,.78,glass);
      for(let i=0;i<w;i++) block(i+.5-w/2,d/2+.06,.10,.08,.05,.86,iron);
      block(0,.08,1.08,w+.12,d+.18,v?1.85:2.02,v?lime:rose);
      block(0,.08,v?2.93:3.10,w+.18,d+.20,.085,plaster[2]);
      for(const z of [1.28,2.12]) {
        if(!v) for(let i=0;i<w;i+=2) {
          block(i+.86-w/2,d/2+.19,z,.71,.055,.51,shutters[1]);
          block(i+.98-w/2,d/2+.23,z+.23,.47,.04,.30,plaster[2]);
          block(i+.31-w/2,d/2+.23,z+.02,.24,.19,.19,chalk);
        }
        for(const dy of [-.65,.54]) block(w/2+.09,dy,z,.06,.55,.50,glass);
      }
      return;
    }
    if(type==="produceHall") {
      const green=mat([85,122,91]), canopy=mat([229,200,134]), amber=mat([204,140,65]);
      block(0,0,.05,w,d,1.65,plaster[2]);
      block(0,d/2+.03,.16,w-.4,.07,1.17,shutters[1]);
      for(let i=0;i<w;i++) block(i+.5-w/2,d/2+.11,.14,.075,.10,1.25,timber);
      for(let i=0;i<w;i++) block(i+.5-w/2,d/2+.37,1.37,1,.84,.12,i%2?canopy:green);
      roof(mesh,cx,cy,1.70,w+.24,d+.22,.52,roofs[1]);
      for(let i=0;i<4;i++) {
        const u=-w/2+.8+i*.96;
        block(u,d/2+.38,.08,.78,.50,.32,timber);
        for(let k=0;k<3;k++) block(u+(k-1)*.20,d/2+.38,.40,.18,.33,.12,[amber,foliage[0],canvasCloth[0]][i%3]);
      }
      return;
    }
    if(type==="terraceFlats") {
      // Top storeys step back toward the hillside. The exposed decks carry
      // planted parapets and a timber shade frame above the penthouse.
      const glass=mat([93,141,144]), stucco=mat([235,221,189],"stucco");
      const levels=w>7?4:3, front=d/2, step=.54;
      for(let i=0;i<levels;i++) {
        const setback=i*step,z=.08+i*1.10,depth=d-setback,edge=front-setback;
        block(0,-setback/2,z,w,depth,1.10,stucco);
        for(let dx=-w/2+.9;dx<w/2-.3;dx+=1.55) {
          block(dx,edge+.015,z+.22,1.12,.04,.70,glass);
          block(dx+.28,edge+.048,z+.22,.07,.045,.70,chalk);
        }
        block(w/2+.02,-setback/2,z+.33,.05,depth*.52,.51,shutters[0]);
        block(0,-setback/2,z+1.04,w+.15,depth+.16,.10,chalk);
        if(i>0) {
          block(-.34,edge+.44,z,w-.85,.11,.28,stucco);
          block(-w*.27,edge+.31,z+.24,1.13,.31,.22,foliage[1]);
        }
      }
      const z=.13+levels*1.10;
      for(const dx of [-w*.31,0]) for(const dy of [-d*.31,-.11]) block(dx,dy,z,.09,.09,.78,timber);
      for(let k=0;k<6;k++) block(-w*.32+k*w*.068,-d*.16,z+.78,.10,d*.37,.09,timber);
      return;
    }
    if(type==="brickCourt") {
      // The short brick wing wraps a lower stone entrance court.
      const clay=mat([172,111,83],"brick"), glass=mat([102,137,140]), stone=plaster[2];
      const front=d/2, floors=w>6?4:3;
      block(0,0,.05,w,d,.52,stone);
      block(0,-d*.17,.57,w,d*.66,floors*.95,clay);
      block(-w*.31,d*.32,.57,w*.38,d*.36,(floors-1)*.95,clay);
      for(let i=0;i<floors;i++) {
        const z=.72+i*.95;
        for(let dx=-w*.04;dx<w*.47;dx+=1.08) {
          block(dx,d*.163,z,.66,.045,.68,voidInk);
          block(dx+.035,d*.174,z+.05,.51,.04,.56,glass);
        }
        for(let dy=-d*.38;dy<d*.14;dy+=1.03) block(w/2+.026,dy,z,.05,.55,.63,glass);
        if(i<floors-1) {
          block(-w*.31,front+.022,z,w*.28,.05,.63,glass);
          block(-w*.31,front+.13,z,w*.33,.27,.09,stone);
        }
      }
      block(0,-d*.17,.57+floors*.95,w+.13,d*.66+.12,.13,stone);
      block(-w*.31,d*.32,.57+(floors-1)*.95,w*.39,d*.38,.13,stone);
      block(w*.18,d*.30,.58,w*.45,d*.18,.10,stone);
      for(const dx of [0,w*.33]) block(dx,d*.35,.67,.11,.11,.61,iron);
      block(w*.17,d*.29,1.28,w*.41,d*.22,.12,iron);
      return;
    }
    if(type==="cornerFlats") {
      const pale=mat([228,224,202],"stucco"), glass=mat([97,150,155]);
      const radius=Math.min(1.22,w*.21), u=w/2-radius-.15, n=d/2-radius;
      const floors=w>=7?5:4;
      block(0,0,.05,w,d,.38,limestone);
      block(-.10,-.25,.43,w-.21,d-.50,floors*.91,pale);
      for(let i=0;i<floors;i++) {
        const z=.43+i*.91;
        block(-w*.18,d/2-.47,z+.21,w*.48,.06,.53,glass);
        block(w/2-.19,-d*.23,z+.16,.06,d*.40,.58,glass);
        lathe(mesh,cx+u,cy+n,z,[[0,radius],[.12,radius]],16,pale);
        lathe(mesh,cx+u,cy+n,z+.12,[[0,radius-.07],[.29,radius-.07]],16,glass);
        for(const a of [.15,.70,1.30]) {
          block(u+Math.cos(a)*(radius-.1),n+Math.sin(a)*(radius-.1),z+.12,.045,.045,.32,iron);
        }
      }
      const z=.43+floors*.91;
      block(-.10,-.25,z,w-.10,d-.40,.12,pale);
      lathe(mesh,cx+u,cy+n,z,[[0,radius],[.12,radius]],16,pale);
      block(-w*.21,-.27,z+.12,w*.32,d*.38,.51,shutters[1]);
      return;
    }
    if(type==="stairTowerFlats") {
      const lime=mat([212,205,181],"stucco"), glass=mat([90,124,132]), tile=mat([115,145,139]);
      const h=w>6?5.8:4.9;
      block(0,0,.05,w,d,.53,limestone);
      block(-w*.075,0,.58,w*.85,d,h,lime);
      block(w*.425,-d*.09,.58,w*.15,d*.82,h+.69,tile);
      for(let z=.76;z<h+.4;z+=.96) {
        block(w*.424,d*.32+.02,z,w*.091,.05,.69,glass);
        for(const dx of [-.31,-.07,.17]) {
          block(w*dx,d/2+.021,z,w*.16,.05,.66,voidInk);
          block(w*dx,d/2+.049,z,w*.16,.065,.17,lime);
          block(w*dx+w*.047,d/2+.074,z+.18,w*.05,.07,.47,timber);
        }
      }
      block(-w*.075,0,h+.58,w*.85+.16,d+.15,.14,lime);
      block(w*.425,-d*.09,h+1.28,w*.16,d*.84,.10,tile);
      return;
    }
    if(type==="northArena") {
      const steel=mat([152,169,174]), glass=mat([74,117,132]);
      block(0,0,.05,w,d,1.55,glass);
      for(let i=0;i<=12;i++) block((i/12-.5)*(w-.22),d/2+.05,.12,.13,.18,1.50,limestone);
      const crest=t=>1.60+.95*Math.sin(Math.PI*t);
      for(let i=0;i<12;i++) {
        const a=i/12,b=(i+1)/12, ay=y+a*d,by=y+b*d;
        surface(mesh,[[x-.26,ay,crest(a)],[x+w+.26,ay,crest(a)],[x+w+.26,by,crest(b)],[x-.26,by,crest(b)]],i%3===0?steel:chalk);
        surface(mesh,[[x+w+.25,ay,1.52],[x+w+.25,by,1.52],[x+w+.25,by,crest(b)],[x+w+.25,ay,crest(a)]],steel);
      }
      block(0,d/2+.4,1.14,w*.67,.99,.16,steel);
      return;
    }
    if(type==="platformHall") {
      block(0,-d*.2,.05,w-.28,d*.56,1.22,plaster[2]);
      for(let i=0;i<Math.floor(w);i+=2) {
        block(i+.55-w/2,.01,.30,.62,.20,.77,shutters[1]);
        block(i+.55-w/2,d*.39,.05,.09,.10,1.59,iron);
      }
      block(0,0,1.52,w+.12,d,.17,shutters[1]); return;
    }
    if(type==="railBed") {
      const along=w>d, len=Math.max(w,d);
      block(0,0,.05,w,d,.08,paving.b);
      for(let k=.25;k<len;k+=.58) block(along?k-len/2:0,along?0:k-len/2,.13,along?.18:1.54,along?1.54:.18,.07,timber);
      for(const u of [-.52,.52]) block(along?0:u,along?u:0,.20,along?len:.09,along?.09:len,.08,iron);
      return;
    }
    if(type==="ferry") {
      const blue=mat([65,110,138]), white=mat([234,232,209]);
      const bow=[[x,cy,.13],[x+1.4,y+.11,.13],[x+w-.38,y+.11,.13],[x+w,cy,.13],[x+w-.38,y+d-.11,.13],[x+1.4,y+d-.11,.13]];
      for(let i=0;i<bow.length;i++) {
        const a=bow[i],b=bow[(i+1)%bow.length],hi=p=>[p[0],p[1],.80];
        surface(mesh,[a,b,hi(b),hi(a)],blue);
        surface(mesh,[[cx,cy,.80],hi(a),hi(b),hi(b)],white);
      }
      block(.10,0,.80,w*.68,d*.77,1.12,white);
      for(let i=0;i<8;i++) block((i-3.5)*.70+.1,d*.39,1.24,.55,.06,.38,blue);
      block(-1.58,0,1.92,2.71,d*.72,.66,white); block(-1.58,d*.37,2.12,2.44,.07,.29,blue);
      block(.88,0,1.92,.62,.54,.80,canvasCloth[0]);
      return;
    }
    if(type==="kineskiZid") {
      const concrete=mat([203,201,183],"stucco"), reveal=mat([91,112,111]), glass=mat([122,151,151]);
      const front=d/2, floors=v===0?10:5, bays=v===0?14:10, rise=.76, base=1.40, top=base+floors*rise;
      block(0,-.10,.05,w-.35,d-.55,base,reveal);
      block(0,-.10,base,w,d-.46,top-base,concrete);
      block(0,front-.18,base+.08,w,.12,top-base-.10,reveal);
      // Paired bays mark each stair section. The shutters slide to
      // different positions, breaking up the deep grid across the south façade.
      for(let i=0;i<bays;i++) {
        const u=(i+.5)*w/bays-w/2, bay=w/bays;
        block(u-bay/2+.06,front-.08,.07,.12,.40,top-.07,concrete);
        if(i%2===0) {
          block(u+.14,front-.20,.08,.78,.08,1.07,glass);
          block(u+.14,front+.06,1.18,1.08,.55,.10,concrete);
        }
        for(let f=0;f<floors;f++) {
          const z=base+rise*f, n=World.noise(i,f,v);
          block(u,front-.095,z+.16,bay-.16,.07,rise-.22,glass);
          block(u+.08,front-.04,z+.17,.06,.09,rise-.23,concrete);
          block(u+(n-.5)*.9,front+.03,z+.26,.48,.09,.41,n>.78?plaster[1]:concrete);
          if(n>.84) block(u-.18,front+.11,z+.12,.50,.08,.27,canvasCloth[(i+f)%3]);
        }
      }
      for(let f=0;f<=floors;f++) {
        const z=base+f*rise;
        block(0,front-.03,z,w+.08,.47,f===0?.22:.14,concrete);
        block(w/2+.01,0,z+.22,.04,d*.64,.26,reveal);
      }
      block(0,0,top,w+.12,d+.12,.17,concrete);
      for(const fraction of [-.34,-.10,.19,.38]) block(w*fraction,-.17,top+.17,1.45,1.47,.52,concrete);
      block(-.9,-.17,top+.17,4.0,1.36,.83,plaster[2]);
      return;
    }
    if(type==="spinutTower") {
      const skin=mat([192,191,177],"stucco"), glazing=mat([83,109,119]), stories=12+v;
      const step=.73, top=stories*step+.82;
      block(0,0,.05,w-.65,d-.60,.83,glazing);
      block(0,0,.84,w-.16,d-.22,top-.84,skin);
      for(let i=0;i<stories;i++) {
        const z=.85+i*step;
        block(0,d/2-.05,z+.13,w-.36,.11,.43,glazing);
        block(w/2-.05,0,z+.15,.10,d-.49,.38,glazing);
        block(-.28,d/2-.01,z,w-.37,.30,.15,skin);
      }
      for(const dx of [-1.53,-.72,.24,1.51]) block(dx,d/2,.78,.14,.22,top-.78,skin);
      block(w/2+.02,-.27,.82,.23,.87,top+.21,skin);
      block(0,0,top,w+.15,d+.13,.18,skin);
      block(.38,-.12,top+.18,1.39,1.52,.74,skin);
      return;
    }
    // A road ribbon (roadway.js): flat strips a hair above the ground tiles.
    if(type==="roadway") {
      for(const {points,z,kind} of v) {
        let area=0;
        for(let i=0;i<4;i++) area+=points[i][0]*points[(i+1)%4][1]-points[(i+1)%4][0]*points[i][1];
        World.surface(mesh,(area<0?[...points].reverse():points).map(([px,py])=>[px,py,z]),
          kind==="asphalt"?paving.r:kind==="pavement"?paving.v:kind==="kerb"?kerbStone:kind==="dirt"?paving.b:chalk);
      }
      return;
    }
    if(type==="roadDash" || type==="crossing") {
      if(type==="roadDash") box(mesh,cx,cy,.066,1.16,.09,.009,chalk,1,v);
      else for(let i=-2;i<=2;i++) {
        const shift=i*.37;
        box(mesh,cx+shift*Math.cos(v),cy+shift*Math.sin(v),.066,.21,3.22,.009,chalk,1,v);
      }
      return;
    }
    if(type==="seaRock") {
      lathe(mesh,cx,cy,0,[[0,.57],[.25,.44],[.42,.21]],7,limestone,.31,.76);
      return;
    }
    if(type==="beachTowels") {
      const fabric=canvasCloth[Math.floor(noise(x,y)*3)];
      block(0,0,.057,1.44,.63,.035,fabric);
      for(const dx of [-.55,.55]) block(dx,0,.094,.09,.63,.015,chalk);
      return;
    }
    if(type==="netBasket") {
      for(const dx of [-.47,.40]) {
        lathe(mesh,cx+dx,cy,.05,[[0,.31],[.38,.42],[.48,.37]],10,timber,.3,.8);
        for(const z of [.22,.36]) lathe(mesh,cx+dx,cy,z,[[0,.39],[.035,.40]],10,endwood,.3,.8);
        lathe(mesh,cx+dx,cy,.50,[[0,.34],[.14,.26],[.2,.10]],8,shutters[0]);
      }
      return;
    }
    if(type==="streetTree") {
      block(0,0,.05,.96,.96,.085,travertine);
      block(0,0,.135,.78,.78,.04,paving.b);
      lathe(mesh,cx,cy,.17,[[0,.14],[1.2,.10],[1.78,.079]],8,timber);
      for(const [dx,dy,z,r] of [[-.27,-.14,1.55,.73],[.34,.13,1.81,.71],[-.08,.02,2.15,.68]]) {
        lathe(mesh,cx+dx,cy+dy,z,[[0,.32],[.33,r],[.70,r*.91],[.99,.30]],8,foliage[v%3],.27*v);
      }
      return;
    }
    if(type==="streetLamp") {
      block(0,0,.05,.35,.34,.19,limestone);
      block(0,0,.24,.10,.10,2.56,iron);
      block(.17,0,2.75,.43,.09,.10,iron); block(.39,0,2.69,.39,.20,.12,chalk);
      return;
    }
    if(type==="parkedCar") {
      const turn=d>w?Math.PI/2:0, paint=[canvasCloth[0],shutters[1],chalk,canvasCloth[1]][v%4];
      const part=(u,n,z,l,b,h,m)=>box(mesh,cx+u*Math.cos(turn)-n*Math.sin(turn),
        cy+u*Math.sin(turn)+n*Math.cos(turn),z,l,b,h,m,1,turn);
      for(const u of [-.58,.58]) for(const side of [-.40,.40]) part(u,side,.07,.30,.13,.27,voidInk);
      part(0,0,.23,1.89,.83,.35,paint); part(-.09,0,.58,1.13,.70,.33,shutters[1]);
      part(-.12,0,.88,1.06,.76,.10,paint);part(0,0,.57,.10,.75,.34,paint);
      for(const side of [-.27,.27]) part(.945,side,.37,.04,.19,.11,chalk);
      return;
    }
    if(type==="busShelter") {
      for(const dx of [-1.78,1.78]) block(dx,-.28,.05,.12,.14,1.80,iron);
      block(0,-.34,.47,3.53,.085,1.14,shutters[1]);
      block(0,-.28,1.71,3.77,.12,.14,iron);
      block(.9,-.28,.72,.66,.08,.81,chalk);
      for(let i=0;i<4;i++) block(.9,-.22,.85+i*.12,.45,.04,.035,iron);
      block(-.55,.13,.49,1.98,.38,.12,timber);block(-.55,.13,.06,.22,.27,.44,iron);
      block(0,0,1.83,3.99,1.09,.18,canvasCloth[2]); return;
    }
    if(type==="bikeRack") {
      for(const u of [-.68,-.05,.62]) {
        for(const side of [-.20,.20]) block(u,side,.05,.07,.07,.50,iron);
        block(u,0,.53,.07,.46,.07,iron);
      }
      for(const dx of [-.40,.36]) {
        for(let i=0;i<12;i++) {
          const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
          const p=(t,r)=>[cx+dx+r*Math.cos(t),cy+.27,.36+r*Math.sin(t)];
          const quad=[p(a,.30),p(b,.30),p(b,.245),p(a,.245)];
          surface(mesh,quad,voidInk);surface(mesh,[...quad].reverse(),voidInk);
        }
      }
      block(0,.27,.49,.77,.06,.07,canvasCloth[0]);block(.24,.27,.49,.08,.07,.39,iron);
      return;
    }
    if(type==="poljud") { Poljud.draw(mesh,cx,cy); return; }
    if(type==="karst" || type==="bastion") {
      const fort=type==="bastion", h=fort?2.13:1.64;
      const corners=fort?[[-.47,-.26],[-.15,-.49],[.39,-.38],[.49,.21],[.12,.49],[-.45,.37]]:
        [[-.48,-.24],[-.20,-.48],[.32,-.41],[.48,.12],[.25,.47],[-.41,.39]];
      for(let i=0;i<corners.length;i++) {
        const a=corners[i], b=corners[(i+1)%corners.length];
        const at=(p,r,z)=>[cx+p[0]*w*r,cy+p[1]*d*r,z];
        const top=p=>h+(fort?0:p[0]*.72+p[1]*.33);
        surface(mesh,[at(a,1,.05),at(b,1,.05),at(b,.84,top(b)),at(a,.84,top(a))],fort?limestone:travertine);
        surface(mesh,[at(a,.84,top(a)),at(b,.84,top(b)),[cx,cy,h],[cx,cy,h]],fort?paving.b:paving.g);
        if(fort) {
          const rim=[at(a,.88,h+.19),at(b,.88,h+.19),at(b,.74,h+.19),at(a,.74,h+.19)];
          surface(mesh,rim,marble);
          surface(mesh,[at(a,.88,h),at(b,.88,h),rim[1],rim[0]],travertine);
        }
      }
      return;
    }
    if(type==="lavender") {
      const flowers={color:[152,121,174],texture:"fine",coastal:true};
      for(const row of [-.49,.33]) for(let i=0;i<6;i++) {
        const px=x+.34+i*.65,py=cy+row+.07*Math.sin(i);
        lathe(mesh,px,py,.04,[[0,.22],[.19,.35],[.32,.25]],7,foliage[0]);
        lathe(mesh,px,py,.32,[[0,.25],[.12,.20],[.21,.06]],7,flowers);
      }
      return;
    }
    if(type==="pine") {
      const h=2.5+(v%7)*.19;
      lathe(mesh,cx,cy,.05,[[0,.19],[.38,.14],[h*.67,.105],[h*.81,.07]],7,timber);
      for(const [dx,dy,z,r] of [[-.36,-.18,.66,.75],[.38,.08,.79,.84],[-.04,.24,.93,.69]])
        lathe(mesh,cx+dx,cy+dy,h*z,[[0,r*.32],[.21,r],[.43,r*.92],[.65,r*.40],[.69,.06]],9,
          dx>0?shutters[0]:foliage[0],v*.31,.80);
      return;
    }
    if(type==="parapet" || type==="rampart") {
      const h=type==="parapet"?.71:1.78;
      block(0,0,.05,w,d,h,travertine);
      block(0,0,h,w+.12,d+.12,.17,limestone);
      for(let i=1;i<Math.max(w,d)-1;i+=3)
        block(w>d?i-w/2:0,w>d?0:i-d/2,.05,w>d?.36:1.10,w>d?1.10:.36,h+.23,marble);
      return;
    }
    if(type==="washline") {
      for(const dx of [-2,2]) block(dx,0,.05,.12,.13,1.88,timber);
      for(let i=0;i<8;i++) {
        const dx=-1.75+i*.5, z=1.76+.035*dx*dx;
        block(dx,0,z,.51,.045,.043,iron);
        if(i%3!==2) {
          const len=i%2?.57:.83;
          block(dx,.01,z-len,.46,.055,len,i%4===0?canvasCloth[2]:chalk);
        }
      }
      return;
    }
    if(type==="gardenBeds") {
      for(const dy of [-.46,.47]) {
        block(0,dy,.05,w-.08,.82,.17,timber);
        block(0,dy,.22,w-.22,.63,.055,paving.b);
        for(let i=0;i<6;i++) lathe(mesh,x+(i+.5)*w/6,cy+dy,.27,[[0,.16],[.20,.27],[.31,.10]],6,foliage[(i+v)%3]);
      }
      return;
    }
    if(type==="antiquity") {
      block(0,0,.05,w-.12,d-.08,.18,travertine);
      if(v) {
        for(const dx of [-.47,.47]) {
          lathe(mesh,cx+dx,cy,.23,[[0,.31],[.13,.33],[.19,.24],[dx<0?.52:1.1,.22]],10,marble);
        }
      } else {
        block(0,0,.23,1.66,.72,.56,limestone);
        roof(mesh,cx,cy,.79,1.82,.82,.22,marble);
        for(const dx of [-.47,0,.47]) block(dx,.37,.38,.27,.04,.22,granite);
      }
      return;
    }
    if(type==="anchor") {
      block(0,0,.05,2.84,1.74,.27,limestone);
      block(0,.08,.32,.17,.21,1.55,iron);
      block(0,.08,1.42,1.50,.24,.15,timber);
      lathe(mesh,cx,cy+.08,1.80,[[0,.13],[.10,.18],[.23,.09]],8,iron);
      for(const sign of [-1,1]) {
        for(let i=0;i<5;i++)
          block(sign*(.18+i*.18),.08,.37+i*i*.029,.26,.20,.18,iron);
        twoSidedTriangle(mesh,[cx+sign*.72,cy+.10,.85],[cx+sign*1.07,cy+.10,1.10],[cx+sign*.97,cy+.10,.70],iron);
      }
      return;
    }
    if(type==="lido") {
      block(0,0,.05,w,d,.33,limestone);
      for(let i=0;i<6;i++) {
        const u=i-2.5;
        block(u,-.38,.38,.98,1.85,1.62,i%2?chalk:canvasCloth[2]);
        block(u,.56,.39,.61,.07,1.33,shutters[1]);
        for(let j=0;j<3;j++) block(u,.60,1.38+j*.085,.49,.05,.035,limestone);
        block(u,.92,2.12,.98,1.17,.10,i%2?canvasCloth[2]:chalk);
      }
      for(const dx of [-2.8,0,2.8]) block(dx,1.39,.38,.11,.11,1.76,chalk);
      roof(mesh,cx,cy-.39,2.04,w+.22,2.11,.48,roofs[2]); return;
    }
    if(type==="parasol") {
      block(0,0,.05,.12,.12,1.53,timber);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
        twoSidedTriangle(mesh,[cx,cy,1.88],[cx+.87*Math.cos(a),cy+.87*Math.sin(a),1.48],
          [cx+.87*Math.cos(b),cy+.87*Math.sin(b),1.48],i%2?chalk:canvasCloth[v%3]);
      }
      return;
    }
    if (type==="islandChapel") {
      const h=v?1.76:2.30,half=w*.43,eave=h+.24,peak=eave+.99;
      const wall=v?limestone:chalk,tiles=v?travertine:roofs[0];
      const rear=cy-d/2,front=cy+d/2;
      block(0,0,.04,w+.12,d+.20,.20,travertine);
      block(0,0,.24,2*half,d,h,wall);
      for(const end of [rear,front]) twoSidedTriangle(mesh,[cx-half,end,eave],[cx+half,end,eave],[cx,end,peak],wall);
      for(const side of [-1,1]){
        const roofFace=[[cx,rear-.12,peak],[cx,front+.14,peak],[cx+side*(half+.16),front+.14,eave],[cx+side*(half+.16),rear-.12,eave]];
        surface(mesh,roofFace,tiles);surface(mesh,[...roofFace].reverse(),tiles);
        for(const dy of [-.87,.63]) {
          block(side*(half+.02),dy,h*.57,.055,.29,.61,voidInk);
          block(side*(half+.04),dy,h*.57-.045,.085,.43,.07,marble);
        }
      }
      block(0,0,peak-.05,.16,d+.31,.12,tiles);
      block(0,d/2+.05,.24,.78,.09,1.13,voidInk);
      arch(mesh,cx,front+.13,1.18,.42,.14,.18,0,marble);
      for(const dx of [-.47,.47]) block(dx,d/2+.10,.23,.13,.21,.99,marble);
      lathe(mesh,cx,front+.05,eave-.52,[[0,.19],[.20,.25],[.37,.16]],8,granite);
      const bz=peak-.14;
      for(const dx of [-.39,.39]) block(dx,d/2-.08,bz,.19,.47,.77,wall);
      arch(mesh,cx,front-.08,bz+.70,.39,.15,.46,0,wall);
      lathe(mesh,cx,front-.08,bz+.20,[[0,.22],[.13,.17],[.38,.11],[.47,.07]],9,bronze);
      block(0,d/2-.08,bz+1.20,.105,.11,.55,iron);
      block(0,d/2-.08,bz+1.50,.44,.11,.095,iron);
      return;
    }
    if (type==="wreck") {
      for(let i=0;i<7;i++) {
        const u=(i-3)*.62,wide=.48+.48*Math.sin(Math.PI*(i+1)/8);
        for(const side of [-1,1]) {
          const edge=cy+side*wide,h=.38+.48*noise(i,side,8);
          const rib=[[cx+u,cy,.01],[cx+u+.15,cy,.01],[cx+u+.29,edge,h],[cx+u+.11,edge,h+.08]];
          surface(mesh,rib,timber);surface(mesh,[...rib].reverse(),timber);
        }
        if(i<3 || i===5) box(mesh,cx+u,cy+wide,.15,.63,.15,.28,shutters[1],1,.16);
      }
      // The port rail survives above water. A gap exposes the ribs and flooded keel.
      box(mesh,cx+.31,cy,.035,4.69,.19,.14,timber,1,.045);
      for(const [u,len,z] of [[-1.57,1.24,.41],[-.36,.95,.31],[1.45,1.06,.19]]) {
        box(mesh,cx+u,cy-.70,z,len,.14,.23,timber,1,-.09);
        box(mesh,cx+u,cy-.70,z+.22,len,.12,.07,travertine,1,-.09);
      }
      for(let i=0;i<8;i++) box(mesh,cx-.45-i*.09,cy+i*.043,i*.27,.19,.18,.37,timber);
      const flag=[[cx-1.05,cy+.30,2.18],[cx-2.05,cy+.18,1.78],[cx-1.49,cy+.32,1.72],[cx-1.05,cy+.30,1.88]];
      surface(mesh,flag,canvasCloth[0]);surface(mesh,[...flag].reverse(),canvasCloth[0]);
      return;
    }
    if (type==="olive") {
      lathe(mesh,cx,cy,.05,[[0,.33],[.42,.27],[1.30,.18],[1.78,.12]],8,timber,.24,1.24);
      for (const [dx,dy,h,r] of [[-.49,0,1.18,.73],[.42,.19,1.48,.80],[0,-.32,1.74,.70]])
        lathe(mesh,cx+dx,cy+dy,h,[[0,.17],[.25,r],[.59,r*.88],[.81,r*.29]],9,foliage[dx>0?0:1],.32,.83);
      return;
    }
    if (type==="press") {
      block(0,0,.05,2.78,1.78,.28,travertine);
      lathe(mesh,cx,cy,.33,[[0,.54],[.31,.65],[.37,.53]],10,limestone);
      for (const dx of [-1,1]) block(dx,0,.33,.20,.27,1.61,timber);
      block(0,0,1.80,2.42,.3,.27,timber); block(0,0,.66,.18,.18,1.27,iron);
      block(.13,0,1.41,1.17,.11,.13,timber); return;
    }
    if (type==="pergola") {
      for (const dx of [-1.5,1.5]) {
        for (const dy of [-2.5,2.5]) column(mesh,cx+dx,cy+dy,.05,2.12,.18);
        block(dx,0,2.16,.23,5.91,.19,timber);
      }
      for (let j=0;j<6;j++) {
        block(0,j-2.5,2.35,3.92,.13,.12,timber);
        for (const dx of [-1.27,-.82,.94]) {
          lathe(mesh,cx+dx,cy+j-2.52,2.38,[[0,.44],[.22,.56],[.35,.29]],7,foliage[j%3],.3);
        }
      }
      return;
    }
    if (type==="loom" || type==="ropeRack") {
      const half=w*.39;
      for (const dx of [-half,half]) {
        block(dx,0,.05,.20,.71,.18,limestone); block(dx,0,.22,.13,.14,1.51,timber);
      }
      block(0,0,1.64,w-.22,.15,.16,timber);
      if (type==="loom") for (const dx of [-.65,-.15,.42]) block(dx,.03,.69,.42,.10,.98,canvasCloth[(v+Math.round(dx+1))%3]);
      else for (const z of [.65,.85,1.05]) block(0,.09,z,w-.54,.09,.08,bronze);
      return;
    }
    if (type==="slipway") {
      for (const dy of [-.67,.67]) block(0,dy,.05,5.87,.22,.21,timber);
      block(0,0,.24,5.36,.18,.24,timber);
      for (let i=-2;i<=2;i++) {
        const reach=.95-.12*Math.abs(i);
        for (const side of [-1,1]) for (let j=0;j<3;j++)
          block(i,side*reach*(j+1)/3,.35+j*.22,.17,.39,.31,timber);
      }
      return;
    }
    if (type==="harbourLight") {
      lathe(mesh,cx,cy,.05,[[0,1.43],[.31,1.43],[.40,1.14],[3.51,.74],[3.69,.89]],10,marble);
      lathe(mesh,cx,cy,3.75,[[0,.58],[.89,.58]],8,canvasCloth[1]);
      for (const dx of [-.46,.46]) for (const dy of [-.46,.46]) block(dx,dy,3.69,.10,.10,1.06,iron);
      lathe(mesh,cx,cy,4.72,[[0,.93],[.13,.91],[.57,.17]],8,roofs[0]); return;
    }
    if (type==="plinth") {
      for (const [z,width,h] of [[.05,1.78,.10],[.15,1.59,.19],[.34,1.66,.08]])
        block(0,0,z,width,width,h,travertine);
      return;
    }
    if (type==="arnir") {
      block(0,0,.05,w,d,.26,travertine);
      block(0,0,.31,w-.16,d-.13,2.18,limestone);
      const front=y+d;
      box(mesh,cx,front, .33,.94,.10,1.31,timber);
      arch(mesh,cx,front+.04,1.58,.48,.16,.17);
      for (const dx of [-.57,.57]) box(mesh,cx+dx,front,.32,.16,.20,1.25,marble);
      box(mesh,cx,front+.07,2.13,.44,.08,.24,voidInk);
      for (const dy of [-1.0,.45]) {
        box(mesh,x+w-.04,cy+dy,.98,.12,.43,.91,voidInk);
        arch(mesh,x+w-.03,cy+dy,1.89,.22,.10,.17,Math.PI/2);
      }
      roof(mesh,cx,cy,2.49,w+.15,d+.20,1.10,roofs[2]);
      block(0,0,3.52,.09,.10,.47,bronze); block(0,0,3.82,.34,.10,.07,bronze);
      return;
    }
    if (type==="arnirTower") {
      block(0,0,.05,w,d,3.82,limestone);
      for (const z of [.22,2.27,3.75]) block(0,0,z,w+.17,d+.17,.16,marble);
      for (const dx of [-.76,.76]) for (const dy of [-.76,.76]) block(dx,dy,3.91,.34,.34,1.57,marble);
      for (const side of [-.76,.76]) {
        arch(mesh,cx,cy+side,4.82,.60,.15,.27);
        arch(mesh,cx+side,cy,4.82,.60,.15,.27,Math.PI/2);
      }
      lathe(mesh,cx,cy,4.12,[[0,.37],[.10,.36],[.25,.24],[.62,.17]],10,bronze);
      block(0,0,5.54,w+.18,d+.18,.19,chalk);
      lathe(mesh,cx,cy,5.73,[[0,1.36],[.17,1.15],[1.56,.07]],4,spireStone,Math.PI/4);
      block(0,0,7.19,.09,.09,.43,bronze); block(0,0,7.47,.32,.08,.07,bronze);
      return;
    }
    if (type==="arcadeWing") { arcadeWing(mesh,o); return; }
    if (type==="papalic") { papalic(mesh,o); return; }
    if (type==="fishHall") {
      block(0,0,.05,w,d,2.52,plaster[2]);
      roof(mesh,cx,cy,2.57,w+.22,d+.20,1.04,roofs[1]);
      for (const dx of [-1.92,0,1.92]) {
        block(dx,d/2,.10,1.20,.10,1.24,voidInk);
        arch(mesh,cx+dx,y+d+.06,1.34,.60,.13,.18);
      }
      return;
    }
    if (type==="fishCounter") {
      block(0,0,.05,1.68,.64,.61,travertine);
      block(0,0,.66,1.94,.84,.12,marble);
      for (const dx of [-.62,-.23,.24,.65])
        lathe(mesh,cx+dx,cy,.78,[[0,.07],[.06,.14],[.10,.07]],6,spireStone,.3,2.05);
      return;
    }
    if (type==="courtWall") {
      block(0,0,.05,w,d,.75,travertine);
      block(0,0,.80,w+.10,d+.08,.13,limestone);
      return;
    }
    if (type==="cellarVault") {
      for (const dx of [-3.54,3.54]) block(dx,0,.05,.92,d,1.33,travertine);
      arch(mesh,cx,cy,1.34,2.97,.38,d,0,palaceStone);
      for (const dx of [-3.31,3.31]) {
        block(dx,0,.05,.29,d+.09,.29,palaceStone);
        block(dx,0,1.21,.31,d+.11,.13,palaceTrim);
      }
      return;
    }
    if (["peristilPalazzi","vestibulHouse","ethnographicCourt","tricliniumRemains"].includes(type)) { palaceBuilding(mesh,o); return; }
    if (type==="cellarSouvenirs") { cellarSouvenirs(mesh,o); return; }
    if (type==="wallHouse") { wallHouse(mesh,o); return; }
    if (type==="milesi") { fruitSquarePalace(mesh,o); return; }
    if (type==="venetianTower") { venetianTower(mesh,cx,cy); return; }
    if (type==="marulic") { marulic(mesh,cx,cy); return; }
    if (type==="clock") { clockTower(mesh,cx,cy); return; }
    if (type==="cafe") { cafe(mesh,cx,cy,v); return; }
    if (type==="rosette") {
      if (v===1) {
        // The Peristyle's worn rectangular paving slabs leave the keyhole on its own plinth.
        for (let row=0;row<8;row++) for (let i=0;i<5;i++) {
          const offset=row%2?.31:0;
          const left=Math.max(0,i*1.19-offset), right=Math.min(w,(i+1)*1.19-offset-.035);
          if (right>left) box(mesh,x+(left+right)/2,y+(row+.5)*d/8,.058,
            right-left,d/8-.032,.017,(row+i)%3?palaceStone:palaceTrim);
        }
      } else rosette(mesh,cx,cy,w*.46);
      return;
    }
    if (type==="bollard") {
      lathe(mesh,cx,cy,.05,[[0,.25],[.10,.26],[.16,.16],[.36,.17],[.40,.24],[.46,.24]],8,iron);
      return;
    }
    if (type==="house") { house(mesh,o); return; }
    if (type==="wall") { wall(mesh,o); return; }
    if (type==="gate") { (v>=3?palaceGate:gateway)(mesh,o); return; }
    if (type==="campanile") { campanile(mesh,cx,cy); return; }
    if (type==="cathedral") { cathedral(mesh,cx,cy); return; }
    if (type==="temple") {
      temple(mesh,cx,cy,v===1);
      if (v===1) baptisteryDetails(mesh,cx,cy);
      return;
    }
    if (type==="vestibule") { vestibule(mesh,cx,cy,v===1); return; }
    if (type==="boat") { boat(mesh,o); return; }
    if (type==="palm") { palm(mesh,cx,cy); return; }
    if (type==="tower" || type==="guard") {
      const h=type==="guard"?3.85:4.65;
      if (type==="guard") {
        lathe(mesh,cx,cy,.05,[[0,1.05],[.31,1.05],[.34,.96],[h-.28,.96],
          [h-.22,1.01],[h-.08,1.01],[h,.91]],8,palaceStone,Math.PI/8);
        box(mesh,cx+.90,cy,h-1.24,.055,.16,.66,voidInk);
        box(mesh,cx,cy+.90,h-1.24,.16,.055,.66,voidInk);
      } else {
        block(0,0,.05,w,d,h-.05,palaceStone);
        block(0,0,.05,w+.12,d+.12,.31,travertine);
        block(0,0,h-.18,w+.12,d+.12,.18,palaceTrim);
        block(0,0,h,w+.14,d+.14,.16,palaceStone);
        roof(mesh,cx,cy,h+.16,w+.19,d+.19,.71,roofs[2]);
        for (const u of [-.69,.69]) {
          block(u,d/2+.02,h-1.24,.18,.07,.67,voidInk);
          block(w/2+.02,u,h-1.24,.07,.18,.67,voidInk);
        }
      }
    } else if (type==="column") {
      box(mesh,cx,cy,.05,.94,.94,.20,palaceStone);
      if (v===1) corinthian(mesh,cx,cy,.25,2.60,.23);
      else column(mesh,cx,cy,.25,2.60,.22,granite);
    } else if (type==="colonnade") {
      for (let i=0;i<4;i++) arch(mesh,cx,y+1.5+i*2,2.85,.78,.25,.53,Math.PI/2,palaceStone);
      block(0,0,3.87,.55,d-.35,.18,palaceTrim);
      block(0,0,4.05,.71,d-.28,.13,palaceStone);
      // Low stone seating follows the paving on the courtyard side.
      const inward=x<44?.32:-.32;
      block(inward,0,.05,.35,d-.22,.10,palaceStone);
      block(inward*.54,0,.15,.30,d-.22,.10,palaceTrim);
    } else if (type==="protiron") {
      const facade=y+1.32;
      for (let i=0;i<3;i++)
        box(mesh,cx,facade-.55+i*.16,.05+i*.075,6.64,.23,.075,palaceStone);
      for (const dx of [-3,-1,1,3]) corinthian(mesh,cx+dx,facade,.28,2.65,.22);
      for (const dx of [-2,2]) box(mesh,cx+dx,facade,2.93,2.13,.58,.29,palaceTrim);
      archedBay(mesh,cx,facade,2.93,4.17,2.13,.57,2.93,.78,0);
      box(mesh,cx,facade,4.17,6.73,.69,.16,palaceTrim);
      for (const side of [-1,1]) {
        const front=facade+side*.35;
        twoSidedTriangle(mesh,[cx-3.32,front,4.33],[cx+3.32,front,4.33],[cx,front,5.58],palaceStone);
      }
      for (const side of [-1,1]) {
        const a=[cx+side*3.42,facade-.40,4.34], b=[cx+side*3.42,facade+.40,4.34];
        const c=[cx,facade+.40,5.63], d=[cx,facade-.40,5.63];
        surface(mesh,side===1?[d,a,b,c]:[a,d,c,b],palaceTrim);
        // Aedicules beneath the two side bays.
        const niche=cx+side*2.10;
        for (const face of [-1,1]) {
          const front=facade+face*.23;
          box(mesh,niche,front,.41,1.05,.19,.20,palaceStone);
          box(mesh,niche,front,.61,.68,.16,1.04,voidInk);
          for (const dx of [-.39,.39]) column(mesh,niche+dx,front,.61,1.16,.075,palaceTrim);
          box(mesh,niche,front,1.77,1.02,.26,.13,palaceTrim);
          twoSidedTriangle(mesh,[niche-.51,front+face*.14,1.90],[niche+.51,front+face*.14,1.90],
            [niche,front+face*.14,2.21],palaceTrim);
        }
      }
    } else if (type==="palaceKeyhole") {
      // A waist-high stele with a bronze plate and keyhole on its seaward face.
      const basalt=mat([92,90,96],"ashlar"), brass=mat([232,178,76]);
      block(0,0,.05,.96,.78,.16,travertine);
      block(0,0,.21,.74,.48,1.34,basalt);
      block(0,0,1.55,.88,.62,.13,marble);
      block(0,0,1.68,.54,.38,.15,basalt);
      block(0,.255,.55,.50,.03,.84,brass);
      block(0,.28,1.07,.22,.03,.21,voidInk);
      block(0,.28,.71,.10,.03,.36,voidInk);
      for (const z of [.55,.94,1.33]) block(.38,0,z,.02,.36,.08,brass);
    } else if (type==="bishopPlinth") {
      // Grgur's broad stone block under a dark bronze slab, tall enough that
      // the Golden Gate's wall never hides the toe.
      const slab=mat([66,62,54]), cut=mat([142,128,104]);
      block(0,0,.05,2.34,1.82,1.20,limestone);
      block(0,0,1.25,2.42,1.90,.12,slab);
      block(0,.915,.66,1.30,.02,.11,cut); block(0,.915,.46,.86,.02,.07,cut);
    } else if (type==="sphinxDais") {
      // A deep, dark block under an overhanging lip, so the edge reads from
      // above and the sphinx's paws are plainly over it. Larger than its tiles.
      const foot=mat([104,82,70],"ashlar"), lip=mat([164,132,108],"ashlar");
      if(v===1) {
        block(0,-.02,.03,1.65,2.04,.10,foot);
        block(0,-.02,.13,1.48,1.90,.21,voidInk);
        block(0,-.02,.34,1.74,2.12,.105,lip);
        return;
      }
      block(0,-.02,.03,2.16,2.64,.10,foot);
      block(0,-.02,.13,1.90,2.40,.21,voidInk);
      block(0,-.02,.34,2.22,2.70,.105,lip);
      for (const dy of [-.8,-.4,0,.4,.8]) block(.95,dy,.17,.025,.12,.13,lip);
    } else if (type==="loggia") {
      block(0,-.60,.05,w,.50,2.68,plaster[0]);
      for (let i=0;i<5;i++) column(mesh,x+.30+i*1.60,y+d-.28,.05,1.74,.17);
      for (let i=0;i<4;i++) arch(mesh,x+1.10+i*1.60,y+d-.28,1.79,.74,.17,.42);
      block(0,0,2.72,w+.14,d+.15,.16,marble);
      block(0,0,2.88,w,d,1.84,plaster[2]);
      // Paired lancets and a quatrefoil punctuate the upper hall on the Pjaca.
      for (const dx of [-2.28,0,2.28]) {
        for (const bay of [-.28,.28]) {
          block(dx+bay,d/2+.025,3.19,.47,.07,.82,voidInk);
          const p=[cx+dx+bay,y+d+.07,4.39];
          twoSidedTriangle(mesh,[p[0]-.23,p[1],4.01],[p[0]+.23,p[1],4.01],p,voidInk);
        }
        column(mesh,cx+dx,y+d+.10,3.16,.91,.065);
        block(dx,d/2+.10,3.08,1.42,.21,.12,chalk);
        for (const [du,dz] of [[0,.09],[0,-.09],[-.09,0],[.09,0]])
          block(dx+du,d/2+.05,4.34+dz,.115,.06,.115,voidInk);
      }
      block(0,0,4.69,w+.16,d+.17,.16,marble);
      roof(mesh,cx,cy,4.85,w+.30,d+.34,.81,roofs[1]);
    } else if (type==="fountain") {
      lathe(mesh,cx,cy,.05,[[0,1.0],[.25,.96],[.43,1.02]],12,limestone);
      lathe(mesh,cx,cy,.49,[[0,.86],[.015,.86]],12,paving["~"]);
      lathe(mesh,cx,cy,.51,[[0,.25],[.55,.15],[.72,.45],[.79,.48],[.84,.15],[1.1,.09]],8,marble);
    } else if (type==="bench") {
      for (const dx of [-.65,.65]) block(dx,0,.05,.22,.54,.4,limestone);
      block(0,0,.43,1.78,.51,.13,timber); block(0,-.20,.74,1.78,.12,.22,timber);
    } else if (type==="stall") {
      for (const dx of [-1.23,1.23]) for (const dy of [-.66,.66])
        block(dx,dy,.05,.09,.09,dy<0?1.83:1.53,timber);
      block(0,0,.32,2.60,1.35,.36,timber);
      for (let i=0;i<7;i++) {
        const ax=x+.10+i*.40,bx=ax+.40;
        surface(mesh,[[ax,y+.10,1.93],[bx,y+.10,1.93],[bx,y+1.86,1.61],[ax,y+1.86,1.61]],i%2?chalk:canvasCloth[v%3]);
        box(mesh,(ax+bx)/2,y+1.84,1.48,.40,.05,.14,i%2?chalk:canvasCloth[v%3]);
      }
      for (let i=0;i<5;i++) {
        block(-.94+i*.47,.53,.69,.43,.40,.10,endwood);
        for (let j=0;j<3;j++) lathe(mesh,cx-.98+i*.47+j*.095,cy+.55,.79,[[0,.075],[.1,.10],[.16,.06]],5,[canvasCloth[1],foliage[1],canvasCloth[0]][(i+v)%3]);
      }
    }
  }
  const endwood=mat([186,149,99]);

  // Water is a repeating surface underneath the islands, boats and piers.
  // Build each phase once. The world transform anchors the ripples during camera moves.
  const seaFrames=[];
  let seaBase, seaFitted={};
  function drawSea(ctx,x,y,width,height,time) {
    const phase=Math.floor(time*6)%12;
    if (!seaFrames[phase]) {
      if (!seaBase) {
        seaBase=document.createElement("canvas");
        seaBase.width=432; seaBase.height=288;
        const water=seaBase.getContext("2d",{willReadFrequently:true});
        const tones=["#286f83","#29778b","#2c7c8e","#2f8191","#338593","#398a98"];
        const turn=Math.PI*2;
        for (let row=0;row<72;row++) for (let col=0;col<72;col++) {
          const u=col/72*turn, v=row/72*turn;
          const swell=Math.sin(u*2+v*3+.9*Math.sin(v))*1.1+Math.cos(v*5-u)+.45*noise(col,row);
          const band=Math.max(0,Math.min(tones.length-1,Math.floor(swell+2.7)));
          water.fillStyle=tones[band];
          water.fillRect(col*6,row*4,6,4);
        }
        for (let i=0;i<400;i++) {
          water.fillStyle=i%3?"#70b4bb55":"#195e7466";
          water.fillRect(noise(i,1)*423,noise(i,2)*285,2+noise(i,3)*7,1);
        }
      }
      const tile=document.createElement("canvas");
      tile.width=seaBase.width; tile.height=seaBase.height;
      const g=tile.getContext("2d",{willReadFrequently:true});
      g.drawImage(seaBase,0,0);
      for (let i=0;i<85;i++) {
        const t=phase*Math.PI/6+noise(i,6)*Math.PI*2;
        const glint=(1+Math.cos(t))*.5;
        const px=Math.round(5+noise(i,4)*(tile.width-12)+1.5*Math.sin(t));
        const py=Math.round(3+noise(i,5)*(tile.height-7));
        g.fillStyle=glint>.89?"#d9f1df":"#88c9c8";
        g.globalAlpha=.12+.82*glint*glint;
        g.fillRect(px-2,py,2+Math.round(4*glint),1);
        if (glint>.91 && i%3===0) g.fillRect(px,py-2,1,5);
      }
      seaFrames[phase]=tile;
    }
    // The tile is scaled to the screen once per zoom, and then only copied.
    const m=ctx.getTransform(), k=m.a;
    if(seaFitted.k!==k) seaFitted={k,patterns:[]};
    let pattern=seaFitted.patterns[phase];
    if(!pattern) {
      const tile=document.createElement("canvas");
      tile.width=Math.max(1,Math.round(seaFrames[phase].width*k));
      tile.height=Math.max(1,Math.round(seaFrames[phase].height*k));
      tile.getContext("2d",{willReadFrequently:true}).drawImage(seaFrames[phase],0,0,tile.width,tile.height);
      pattern=seaFitted.patterns[phase]=ctx.createPattern(tile,"repeat");
    }
    ctx.save();
    ctx.setTransform(1,0,0,1,Math.round(m.e),Math.round(m.f));
    ctx.fillStyle=pattern;
    ctx.fillRect(x*k,y*k,width*k,height*k);
    ctx.restore();
  }
  return {ground,hinterland,draw,drawSea,sunShadows,craneAt,craneJib};
})();
