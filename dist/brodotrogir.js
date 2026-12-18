// Brodotrogir: the shipyard on the western tip of Čiovo, across the water from
// Trogir's old town. Long sheds with tin roofs, white tent hangars, cranes, a
// travel-lift dock at the point, slipways and laid-up boats on the south side,
// jetties on the north and big yachts along the south quay. Laid out from a
// satellite view; map tiles, x east and y south. Runs after Čiovo and Trogir.
const Brodotrogir=(()=>{
  const {mat,kit,palette:P}=TrogirArt;
  const {white,stone,stoneDark,iron,woodDark,glassBlue,voidInk,red,blue}=P;
  const roofs=[mat([168,98,70]),mat([188,142,96]),mat([150,156,158]),mat([136,84,66])];
  const walls=[mat([214,208,192],"stucco"),mat([188,192,190],"stucco"),mat([204,180,150],"stucco")];
  const rib=mat([120,126,128]), canvas=mat([238,238,230]), canvasShade=mat([206,210,208]);
  const yellow=mat([236,190,40]), rail=mat([92,86,80]), concrete=mat([182,178,166],"ashlar");

  // A long shed: corrugated walls, a low ridged tin roof with rust patches and
  // skylights, tall sliding doors on the near sides.
  function shed(K) {
    const {w,d,v}=K, S=d/2, E=w/2, h=3.1, wall=walls[v%3], roof=roofs[v%4], other=roofs[(v+1)%4];
    K.block(0,0,.05,w-.3,d-.3,h,wall);
    K.block(0,0,.05,w-.2,d-.2,.4,stoneDark);
    for(let u=-E+.6;u<E-.4;u+=1.1) K.block(u,S-.13,.45,.08,.05,h-.5,rib);
    for(let n=-S+.6;n<S-.4;n+=1.1) K.block(E-.13,n,.45,.05,.08,h-.5,rib);
    K.ridged(0,0,h+.05,w+.2,d+.2,1.15,roof,w<d,wall);
    // patched sheets and rows of skylights along the ridge
    for(let u=-E+1.6,i=0;u<E-1;u+=2.6,i++) {
      K.block(u,0,h+1.02,1.1,Math.min(1.6,d*.3),.24,i%3===v%3?other:glassBlue);
      K.block(u,0,h+1.26,1.2,.16,.08,rib);
    }
    const door=Math.min(3.6,w*.35);
    K.block(-w*.16,S-.12,.05,door,.07,2.4,voidInk);
    K.block(-w*.16-door*.34,S-.07,.05,door*.3,.05,2.4,rib); K.block(-w*.16+door*.34,S-.07,.05,door*.3,.05,2.4,rib);
    K.block(-w*.16,S-.08,2.45,door+.4,.09,.16,iron);
    K.block(E-.12,0,.05,.07,Math.min(2.6,d*.4),2.3,voidInk);
    for(let u=w*.12;u<E-.6;u+=1.2) K.block(u,S-.11,1.9,.6,.05,.55,glassBlue);
    for(let n=-S+1;n<S-.6;n+=2) if(Math.abs(n)>1.6) K.block(E-.11,n,1.9,.05,.6,.55,glassBlue);
    // gutters, a vent stack and pallets by the door
    K.block(0,S+.06,h,w+.25,.14,.1,rib); K.block(E+.06,0,h,.14,d+.25,.1,rib);
    K.block(-E+1,-S+1,h+.4,.45,.45,.9,iron);
    K.block(E-1.2,S+.25,.05,.9,.6,.35,woodDark); K.block(E-1.2,S+.25,.4,.8,.55,.3,mat([188,140,86]));
  }
  // A tent hangar: white sheeting over hoops.
  function tent(K) {
    const {w,d}=K, long=d>=w, L=long?d:w, W=long?w:d, R=W/2-.15, steps=8;
    const at=(a,along,r=R)=>{
      const across=-Math.cos(a)*r, z=1.1+Math.sin(a)*r*.62;
      return long?K.at(across,along,z):K.at(along,across,z);
    };
    for(const s of [-1,1]) K.block(long?s*R:0,long?0:s*R,.05,long?.14:L-.2,long?L-.2:.14,1.1,canvas);
    for(let k=0;k<steps;k++) {
      const a=k*Math.PI/steps, b=(k+1)*Math.PI/steps;
      for(let i=0;i<Math.ceil(L/2);i++) {
        const from=-L/2+.1+i*(L-.2)/Math.ceil(L/2), to=from+(L-.2)/Math.ceil(L/2);
        K.both([at(a,from),at(b,from),at(b,to),at(a,to)],i%2?canvas:canvasShade);
      }
      // the near gable, with the opening left dark
      K.both([at(a,L/2-.1),at(b,L/2-.1),at(b,L/2-.1,R*.55),at(a,L/2-.1,R*.55)],canvasShade);
    }
    K.block(long?0:L/2-.3,long?L/2-.3:0,.05,long?R*.9:.1,long?.1:R*.9,1.6,voidInk);
  }
  // A slewing quay crane on a portal.
  function crane(K) {
    const {v}=K;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) K.block(a*1.1,b*1.1,.05,.3,.3,3.2,yellow);
    K.block(0,0,3.2,2.7,2.7,.25,yellow);
    K.block(0,0,3.45,.5,.5,3.0,yellow);
    for(let z=3.8;z<6.4;z+=.6) K.block(0,0,z,.62,.62,.06,iron);
    K.block(0,0,6.45,1.3,1.1,.8,white); K.block(.3,.57,6.7,.5,.05,.4,glassBlue);
    const dir=v%2?1:-1;
    for(let i=0;i<10;i++) K.block(dir*(.6+i*.27),0,7.2+i*.14,.34,.28,.28,i%2?yellow:iron);
    K.block(dir*-1.1,0,7.0,.8,.8,.5,stoneDark);
    K.block(dir*3.1,0,4.4,.06,.06,4.0,iron); K.block(dir*3.1,0,4.0,.3,.3,.4,red);
  }
  // Rails running down into the sea, with a cradle waiting on them.
  function slip(K) {
    const {w,d}=K;
    for(let i=0;i<d*2;i++) {
      const n=-d/2+.25+i*.5, z=.14-i*.012;
      K.block(0,n,z-.14,w-.4,.42,.08,concrete);
      for(const s of [-1,1]) K.block(s*(w/2-.9),n,z-.06,.14,.5,.08,rail);
      if(i%3===0) K.block(0,n,z-.06,w-1.4,.14,.06,woodDark);
    }
    K.block(0,-d/2+1.4,.12,w-1,1.6,.28,blue);
    for(const s of [-1,1]) for(const e of [-.6,.6]) K.block(s*(w/2-.9),-d/2+1.4+e,.4,.16,.16,.5,iron);
  }
  const types={brodoShed:shed,brodoTent:tent,brodoCrane:crane,brodoSlip:slip};
  function draw(mesh,o) {
    const fn=types[o.type];
    if(!fn) return false;
    fn(kit(mesh,o));
    return true;
  }
  const kinds={pancake:"brodoShed brodoTent",tower:"brodoCrane",none:"brodoSlip"};

  // ---- the ground ------------------------------------------------------------
  const shore=[[-977,31],[-971,23],[-956,19],[-935,17],[-906,16],[-884,13],[-868,7],[-850,8],[-848,46],[-870,49],[-899,52],[-929,51],[-955,48],[-972,41]];
  const inside=(x,y)=>{
    let yes=false;
    for(let i=0,j=shore.length-1;i<shore.length;j=i++) {
      const [a,b]=shore[i], [c,d]=shore[j];
      if((b>y)!==(d>y) && x<a+(c-a)*(y-b)/(d-b)) yes=!yes;
    }
    return yes;
  };
  const sites=[{name:"Brodotrogir",title:"Brodotrogir · shipyard on Čiovo",approach:[-920,33],bounds:[-978,6,-850,60],mapOverview:true}];

  function build({fill,place,tile,objects}) {
    const gone=new Set(["forest","olive","pine","cypress","agave","oleander","tamarisk","palm","karstWall","shoreRocks","kerbLamp","gull","cat"]);
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      // Nothing stays moored, or growing, where the yard now stands.
      const afloat=/^trogir(Sloop|Rib|Runabout|Fisher|Gajeta|Gulet|Superyacht|Kayak|TourBoat|Pier|Beacon)$/.test(o.type);
      if(!gone.has(o.type) && !afloat) continue;
      const corners=[[o.x+o.w/2,o.y+o.d/2],[o.x,o.y],[o.x+o.w,o.y],[o.x,o.y+o.d],[o.x+o.w,o.y+o.d]];
      if(corners.some(([a,b])=>inside(a,b))) objects.splice(i,1);
    }
    const added=[];
    for(let y=5;y<54;y++) for(let x=-980;x<-846;x++) {
      if(!inside(x+.5,y+.5)) continue;
      const was=tile(x,y);
      // New quay where there was sea; yard paving over the old fields.
      if(was==="~") { fill(x,y,1,1,"p"); added.push([x,y]); }
      else if("gbve".includes(was)) fill(x,y,1,1,"p");
    }
    for(const [x,y] of added) if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>tile(x+a,y+b)==="~")) fill(x,y,1,1,"e");

    // Put brodograditelja: the yard road, from the coast road to the point.
    const road=[[-860,32],[-878,32],[-900,32],[-930,32],[-957,32]];
    Roadway.lay({fill,tile},road,2,{pavement:false,over:"pegbv"});

    const solid=(type,x,y,w,d,variant)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)==="r" || tile(i,j)==="~") return;
      for(let i=objects.length-1;i>=0;i--) {
        const o=objects[i];
        if(o.type!=="roadway" && o.x<x+w && o.x+o.w>x && o.y<y+d && o.y+o.d>y) objects.splice(i,1);
      }
      place(type,x,y,w,d,"h",variant);
    };
    // the big halls either side of the road
    for(const [x,y,w,d,v] of [[-951,21,13,7,0],[-935,19,16,9,1],[-916,19,12,9,3],[-901,18,15,10,2],
      [-951,36,11,8,3],[-937,36,17,10,0],[-917,36,14,11,1],[-900,36,16,10,2],[-881,18,11,10,6]]) solid("brodoShed",x,y,w,d,v);
    solid("brodoTent",-880,36,7,10,0); solid("brodoTent",-871,36,7,10,1); solid("brodoTent",-882,8,12,7,2);
    // cranes on the south quay, and the travel lift over its dock at the point
    solid("brodoCrane",-920,47,3,3,0); solid("brodoCrane",-885,45,3,3,1);
    for(let y=30;y<35;y++) for(let x=-977;x<-967;x++) if(tile(x,y)!=="r") fill(x,y,1,1,"~");
    place("trogirGantry",-974,28,6,9,null,0);
    // boats hauled out, stacked timber and the slipways
    for(const [x,y,i] of [[-966,25,0],[-962,24,1],[-966,37,2],[-962,38,4],[-865,18,3],[-860,18,1],[-865,38,5]]) solid("cradleBoat",x,y,3,5,i);
    for(const [x,y] of [[-956,25],[-884,30-4],[-855,26],[-958,37]]) solid("trogirYard",x,y,4,3,(x*7+y)&7);
    for(const x of [-948,-938]) {
      for(let y=49;y<58;y++) if(tile(x+1,y)==="~") break;
      place("brodoSlip",x,47,4,9,null,0);
    }
    for(const [x,y,i] of [[-872,26,0],[-868,26,1],[-864,26,2],[-872,12,3],[-858,26,4]]) solid("parkedCar",x,y,2,3,i);
    for(let x=-952;x<-862;x+=13) if("pe".includes(tile(x,29))) place("streetLamp",x,29,1,1,null,0);

    const water=(x,y,w,d)=>{ for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)!=="~") return false; return true; };
    const moor=(type,x,y,w,d,v)=>{ if(water(x,y,w,d)) place(type,x,y,w,d,null,v); };
    // north: three jetties with yachts either side
    for(const [k,x] of [-947,-929,-911].entries()) {
      let y=16; while(y>8 && tile(x,y-1)!=="~") y++;
      let end=18; while(end>8 && tile(x,end-1)!=="~") end--;
      moor("trogirPier",x,end-9,2,9,x);
      for(let j=0;j<2;j++) {
        moor(j?"trogirSloop":"trogirRunabout",x-2,end-9+j*4,2,j?5:4,k*3+j);
        moor(j?"trogirRib":"trogirSloop",x+2,end-9+j*4,2,j?4:5,k*3+j+1);
      }
    }
    // south: the big yachts waiting for their refit, along the quay
    for(const [x,y,v] of [[-930,54,1],[-908,54,2],[-886,52,3]]) moor("trogirSuperyacht",x,y,16,5,v);
  }
  return {build,draw,kinds,sites,types:Object.keys(types)};
})();
