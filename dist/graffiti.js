// Spray-can tags on some of the town's ordinary buildings: nicknames, a few
// words and doodles. Each one is painted on a clear stretch of that building's
// own front or side wall, so it cracks and falls with it.
const Graffiti=(()=>{
  const {noise,surface}=World;
  // Homes, blocks and sheds. Landmarks, churches, shop fronts that carry their
  // own signs and the Hajduk block are left alone.
  const walls=new Set(("house wallHouse familyHouse bolBlock cornerFlats stairTowerFlats terraceFlats brickCourt newBuild "+
    "campusResidence schoolBlock cubeBlock bacviceRedHouse bacviceResidence washingtonBlock wharfStore stoneMill springHouse "+
    "balconyBlock bulataBrown bulataCorner brodaricaGreen brodaricaStriped brodaricaRose brodaricaSlate brodaricaEnd "+
    "pointTower spinutTower galleryBlock splitSlab kineskiZid splitLoggias steppedSlab skverHall "+
    "dalmaHouse solinHome solinFlats jadroMills").split(" "));
  const inks=[[238,240,236],[24,26,32],[236,72,142],[58,196,214],[142,214,66],[244,138,40],[150,92,204],[246,208,52],[214,52,48],[56,104,204]]
    .map(color=>({color,texture:"fine",coastal:true}));
  const outline={color:[22,22,28],texture:"fine",coastal:true};
  // 3×5 letters, top row first.
  const font={
    A:"010101111101101",B:"110101110101110",C:"011100100100011",D:"110101101101110",E:"111100110100111",
    F:"111100110100100",I:"111010010010111",J:"001001001101010",K:"101101110101101",L:"100100100100111",
    M:"101111111101101",N:"110101101101101",O:"010101101101010",P:"110101110100100",R:"110101110101101",
    S:"011100010001110",T:"111010010010010",U:"101101101101111",V:"101101101101010",Z:"111001010100111",
    0:"111101101101111",1:"010110010010111",2:"110001010100111","+":"000010111010000","!":"010010010000010"
  };
  const doodles={
    heart:["0110110","1111111","1111111","0111110","0011100","0001000"],
    smile:["0111110","1010101","1000001","1011101","1000001","0111110"],
    star:["0001000","0001000","1111111","0011100","0110110","1100011"],
    crown:["1001001","1101011","1111111","1111111","0000000","1111111"]
  };
  const words=["MIA","NIK","ZOKI","KIKO","LANA","DINO","BRKO","ROKI","TIN","ENA","LUKA","MATE","BOKI","SARA","RIO","NERA",
    "FJAKA","POMALO","CAO","ADIO","ZIVILI","ST 021","IVA+JURE","SPLIT!","JB","MK","DK","AJ","LP","TO","NV","BE"];

  // Every clear stretch, for paint, of a building's camera-facing walls:
  // axis 1 is a south wall (constant y), axis 0 an east wall (constant x).
  function clearRuns(faces,low,high,least) {
    const runs=[];
    for(const axis of [1,0]) {
      const along=1-axis;
      for(const face of faces) {
        const v=face.vertices, at=v[0][axis];
        if(v.some(p=>Math.abs(p[axis]-at)>.004)) continue;
        const us=v.map(p=>p[along]), hs=v.map(p=>p[2]);
        const left=Math.min(...us), right=Math.max(...us);
        if(right-left<least || Math.min(...hs)>low || Math.max(...hs)<high) continue;
        // Anything standing proud of the wall (doors, windows, balconies) is in the way.
        const taken=[];
        for(const other of faces) {
          const q=other.vertices;
          if(Math.max(...q.map(p=>p[axis]))<=at+.004) continue;
          const zs=q.map(p=>p[2]);
          if(Math.min(...zs)>=high || Math.max(...zs)<=low) continue;
          const xs=q.map(p=>p[along]);
          taken.push([Math.min(...xs)-.07,Math.max(...xs)+.07]);
        }
        taken.sort((p,q)=>p[0]-q[0]);
        let start=left+.12;
        for(const [from,to] of [...taken,[right-.12,Infinity]]) {
          const width=Math.min(from,right-.12)-start;
          if(width>=least) runs.push({axis,at,start,width});
          start=Math.max(start,to);
        }
      }
    }
    return runs.sort((a,b)=>b.width-a.width);
  }

  // Does a line from this spot to the camera get there? The camera looks from
  // the south-east and above.
  const toward=[World.axisY,World.axisX,World.slope/World.rise];
  const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function hits(from,a,b,c) {
    const e=minus(b,a), f=minus(c,a), p=cross(toward,f), det=dot(e,p);
    if(Math.abs(det)<1e-9) return false;
    const t=minus(from,a), u=dot(t,p)/det;
    if(u<0 || u>1) return false;
    const q=cross(t,e), v=dot(toward,q)/det;
    return v>=0 && u+v<=1 && dot(f,q)/det>.05;
  }
  const seen=(point,blockers)=>!blockers.some(({vertices:[a,b,c,d]})=>hits(point,a,b,c) || (d && hits(point,a,c,d)));

  // Spray dots are about one glyph cell each, so five rows stay readable.
  const px=.14, pz=.17, low=.14, high=1.02;
  const wide=text=>(text.length*4-1)*px;

  // The faces to add for one building, or none. `nearby` is everything that
  // might stand between it and the camera.
  function tag(item,faces,nearby) {
    const seed=k=>noise(item.x,item.y,903+k);
    const names=Object.keys(doodles);
    let run=null, word=null, rows=null, size=0, left=0;
    let blockers=null;
    for(const candidate of clearRuns(faces,low,high,7*px).slice(0,12)) {
      // Initials are for the walls too narrow for a name.
      let fitting=words.filter(w=>wide(w)<=candidate.width);
      if(fitting.some(w=>w.length>2)) fitting=fitting.filter(w=>w.length>2);
      word=fitting.length && seed(1)<.82 ? fitting[Math.floor(seed(2)*fitting.length)%fitting.length] : null;
      rows=word ? null : doodles[names[Math.floor(seed(3)*names.length)%names.length]];
      size=word ? wide(word) : 7*px;
      left=candidate.start+(candidate.width-size)*seed(4);
      blockers??=nearby();
      let visible=0;
      for(const u of [.05,.35,.65,.95]) for(const z of [.3,.8]) {
        const along=left+size*u, off=candidate.at+.03;
        if(seen(candidate.axis ? [along,off,z] : [off,along,z],blockers)) visible++;
      }
      if(visible>=7) { run=candidate; break; }
    }
    if(!run) return null;
    const ink=inks[Math.floor(seed(0)*inks.length)%inks.length];
    const mesh=[];
    // u runs rightwards as seen: eastwards on the south wall, northwards on the east.
    const point=(u,z,lift)=>run.axis ? [left+u,run.at+lift,z] : [run.at+lift,left+size-u,z];
    const spray=(u,z,w,h,m,lift)=>{
      const quad=[point(u,z,lift),point(u+w,z,lift),point(u+w,z+h,lift),point(u,z+h,lift)];
      surface(mesh,quad,m,1.5);
      surface(mesh,quad.reverse(),m,1.5);
    };
    const lean=(seed(5)-.35)*.03, base=.17;
    const dots=[];
    if(word) [...word].forEach((ch,n)=>{
      const bits=font[ch];
      if(!bits) return;
      for(let j=0;j<5;j++) for(let i=0;i<3;i++)
        if(bits[j*3+i]==="1") dots.push([(n*4+i)*px+(4-j)*lean,base+(4-j)*pz]);
    });
    else rows.forEach((row,j)=>[...row].forEach((bit,i)=>{
      if(bit==="1") dots.push([i*px,base+(rows.length-1-j)*.14]);
    }));
    const high0=word ? pz : .14;
    // A dark drop shadow behind the brighter colours, then the paint itself.
    if(ink!==inks[1]) for(const [u,z] of dots) spray(u+.05,z-.06,px,high0,outline,.014);
    for(const [u,z] of dots) spray(u,z,px,high0,ink,.022);
    if(seed(8)<.4) for(let i=0;i<8;i++)
      spray(i*size/8,.07+Math.sin(i*.9)*.025,size/8+.01,.05,ink,.022);
    item.tag=word || "doodle";
    const [tx,ty]=point(size/2,.6,.03);
    item.tagAt={x:tx,y:ty};
    return mesh;
  }

  // Tag some of the ordinary buildings: those with a clear wall in view. The new faces go into each
  // building's own slice of the mesh, so they come down with it.
  function paint(mesh,objects) {
    const added=new Map();
    const slice=o=>mesh[o.faces[0]]?.build && o.faces[0]<o.faces[1]
      ? mesh[o.faces[0]].build() : mesh.slice(o.faces[0],o.faces[1]);
    for(const item of objects) {
      if(!walls.has(item.type) || noise(item.x,item.y,901)>.8) continue;
      const nearby=()=>objects.filter(o=>o.x<item.x+item.w+9 && o.x+o.w>item.x-1 &&
        o.y<item.y+item.d+11 && o.y+o.d>item.y-1).flatMap(slice);
      const faces=tag(item,slice(item),nearby);
      if(faces) added.set(item,faces);
    }
    if(!added.size) return;
    const old=mesh.slice();
    mesh.length=objects[0].faces[0];
    for(const item of objects) {
      const from=mesh.length;
      for(let i=item.faces[0];i<item.faces[1];i++) mesh.push(old[i]);
      for(const face of added.get(item) ?? []) mesh.push(face);
      // The added faces shift the swimmers behind earlier tagged buildings.
      const offset=from-item.faces[0];
      for(const person of item.people ?? []) { person.from+=offset; person.to+=offset; }
      item.faces=[from,mesh.length];
    }
  }
  return {paint,walls};
})();
