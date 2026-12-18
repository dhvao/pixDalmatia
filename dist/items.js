"use strict";

// Every item the hero can carry. The bag in the HUD, ground pickups, the
// "give" action and the checker all read this one catalog.
//
// To add an item:
//   1. Add an entry below with a unique id (letters only), a name, a
//      description, an icon and a `ground` model.
//   2. Put it in the world: an encounter calls helpers.drop("id",{x,y})
//      (see Kerum in split.js), or give the hero one at the start in
//      Combat.reset via Items.empty().
//   3. To let a figure ask for it, give that figure `wants:"id"` and a
//      `receive(enemy,item)` in its encounter (see trenerka.js).
// The bag lists every item with a count above zero, in catalog order.
const Items = (() => {
  const material=color=>({color,texture:"fine"});
  const catalog={
    palaceKey:{
      rarity:"Legendary",
      name:"Palace Key",
      description:"Old bronze, stamped with an eagle. It fits the stone keyhole at the Peristil and turns Split back into the palace.",
      icon:[
        "................",
        "................",
        "..llm...........",
        ".lmmmm..........",
        "lm....md........",
        "lm....md........",
        "lm....mmllllllh.",
        "lm....mmmmmmmmd.",
        "lm....md..md.md.",
        ".mmmmmd...md.md.",
        "..mmdd....dd.dd.",
        "................",
        "................",
        "................",
        "................",
        "................"
      ],
      palette:{h:"#fff0c0",l:"#f2c66d",m:"#c8913f",d:"#86571f"},
      // Lying flat: a ring bow, a shank and two teeth.
      ground(mesh,x,y) {
        const bronze=material([214,162,78]);
        for (const [dx,dy] of [[-.24,-.09],[-.24,.09],[-.33,0],[-.15,0]]) World.box(mesh,x+dx,y+dy,.05,.11,.11,.07,bronze,1,.35);
        World.box(mesh,x+.09,y,.05,.42,.07,.07,bronze,1,.35);
        for (const dx of [.18,.29]) World.box(mesh,x+dx,y+.09,.05,.06,.13,.07,bronze,1,.35);
      }
    },
    salvageRadar:{
      name:"Mate’s salvage radar",
      description:"A second-hand seabed set from Mate. Fit it to the mast from the helm of your explorer.",
      icon:[
        "................",".......bb.......",".....bb..bb.....","....b..bb..b....",
        "...b..b..b..b...",".........b......",".......gg.......","..sssssggsssss..",
        ".sdddddddddddds.",".sdgggggddldlds.",".sdghhhgdddddds.",".sdgggggddlllds.",
        ".sdddddddddddds.","..ssssssssssss..","................","................"
      ],
      palette:{b:"#85dfc5",g:"#327976",s:"#639189",d:"#213d43",l:"#edb364",h:"#9de0b8"},
      ground(mesh,x,y) {
        World.box(mesh,x,y,.05,.54,.4,.21,material([54,95,98]),1,.32);
        World.box(mesh,x,y,.28,.34,.1,.08,material([132,223,191]),1,.32);
      }
    },
    cigarette:{
      name:"Cigarette",
      description:"From the pack Kerum dropped on Zapadna obala. Jure, by the church on Gospin otok in Solin, keeps asking for one.",
      // Icon rows, 16 characters each. Letters pick a colour from `palette`; "." is transparent.
      icon:[
        "................",
        "...........g....",
        "............g...",
        "...........g....",
        "............g...",
        "................",
        "................",
        "oooowwwwwwwwwwr.",
        "oooowwwwwwwwwwry",
        "oooowwwwwwwwwwr.",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................"
      ],
      palette:{o:"#d48a4e",w:"#f4f2ea",r:"#e2512f",y:"#ffcf6b",g:"#b9c1c4"},
      // A red pack on the ground at x,y.
      ground(mesh,x,y) {
        World.box(mesh,x,y,.12,.32,.12,.42,material([196,48,44]),1,.4);
        World.box(mesh,x,y,.54,.33,.13,.06,material([244,242,236]),1,.4);
        World.box(mesh,x+.06,y-.03,.58,.06,.06,.1,material([214,150,90]),1,.4);
      }
    },
    iron:{
      name:"Iron",
      description:"An iron ingot salvaged at the Sv. Kajo cement works. Keep it for future crafting.",
      icon:[
        "................",
        "................",
        "................",
        ".........hh.....",
        ".......hhllh....",
        ".....hhlllllh...",
        "...hhlllllllmh..",
        "..hlllllllmmmd..",
        ".hllllllmmdddd..",
        ".mmmmmmddddds...",
        "..ddddddddss....",
        "...dddddss......",
        "....ssss........",
        "................",
        "................",
        "................"
      ],
      palette:{h:"#e1e9e5",l:"#a3b5b6",m:"#758a8f",d:"#536970",s:"#344952"},
      ground(mesh,x,y) {
        World.box(mesh,x,y,.04,.58,.34,.14,material([87,106,111]),1,.36);
        World.box(mesh,x,y,.18,.51,.29,.041,material([171,187,187]),1,.36);
      }
    },
    tnt:{
      name:"TNT",
      description:"Thirty sticks of dynamite and a five-second fuse. Press T to drop one at your feet, then walk away. Refill at the crates in Brodosplit and the Sv. Kajo cement works.",
      icon:[
        "...........y....",
        "..........ywy...",
        "..........f.....",
        ".........f......",
        "........f.......",
        ".......f........",
        "...crdcrdcrd....",
        "...lrdlrdlrd....",
        "...lrdlrdlrd....",
        "..kkkkkkkkkkk...",
        "..kkkkkkkkkkk...",
        "...lrdlrdlrd....",
        "...lrdlrdlrd....",
        "...lrdlrdlrd....",
        "...ddddddddd....",
        "................"
      ],
      palette:{y:"#ffd25a",w:"#fff8d8",f:"#d8c39a",c:"#f2958a",l:"#e2483a",r:"#c22a22",d:"#8a1a16",k:"#2a2624"},
      // Three red sticks lying in a bundle with a black band and a fuse.
      ground(mesh,x,y) {
        for (const dy of [-.1,0,.1]) World.box(mesh,x,y+dy,.03,.46,.09,.09,material([198,44,36]),1,.35);
        World.box(mesh,x,y,.02,.09,.34,.13,material([40,38,36]),1,.35);
        World.box(mesh,x+.26,y+.09,.06,.14,.03,.03,material([216,198,152]),1,.35);
      }
    }
  };
  // ---- the salvage finds: 16 × 16 icons built from shaded shapes, outlined automatically -----------------
  // Letters are tones from light (a) to dark (e), o is the outline and g is each piece's accent colour.
  const canvas16=()=>Array.from({length:16},()=>Array(16).fill("."));
  const put=(g,x,y,c)=>{ if(x>=0 && x<16 && y>=0 && y<16) g[y][x]=c; };
  // An ellipse lit from the top left; `ramp` runs from the lit edge to the shadowed one.
  function blob(g,cx,cy,rx,ry,ramp,keep=()=>true) {
    for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
      const dx=(x+.5-cx)/rx, dy=(y+.5-cy)/ry, r=dx*dx+dy*dy;
      if(r>1 || !keep(x,y,dx,dy)) continue;
      const light=Math.max(0,Math.min(.999,.5+(dx+dy)*.38+(r>.62?.1:-.04)));
      g[y][x]=ramp[Math.floor(light*ramp.length)];
    }
  }
  const line=(g,x0,y0,x1,y1,c)=>{
    const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;
    for(let i=0;i<=n;i++) put(g,Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),c);
  };
  const rect=(g,x,y,w,h,c)=>{ for(let j=0;j<h;j++) for(let i=0;i<w;i++) put(g,x+i,y+j,c); };
  function outline(g) {
    const out=g.map(row=>row.slice());
    for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
      if(g[y][x]!==".") continue;
      if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>(g[y+dy]?.[x+dx] ?? ".")!==".")) out[y][x]="o";
    }
    return out.map(row=>row.join(""));
  }
  const speckle=(g,count,seed,c,test=ch=>ch!=="." )=>{
    for(let i=0;i<count;i++) { const x=Math.floor(World.noise(i,seed)*16), y=Math.floor(World.noise(i,seed+9)*16); if(test(g[y][x])) g[y][x]=c; }
  };
  const drawers={
    salvageWasher() {
      const g=canvas16();
      blob(g,8.2,8.4,6.6,5.9,"abbccd",(x,y,dx,dy)=>dx*dx*1.9+dy*dy*2.5>.42);
      speckle(g,16,3,"e"); speckle(g,10,5,"g"); line(g,4,10,5,11,"d");
      return g;
    },
    romanCoin() {
      const g=canvas16();
      blob(g,8,8,6.8,6.8,"aabbcde");
      blob(g,8,8,5.6,5.6,"cbbbcdd",(x,y,dx,dy)=>dx*dx+dy*dy>.72);
      blob(g,8,8,4.9,4.9,"bbccc");
      // A laureled head in profile, facing left.
      for(const [x,y] of [[6,5],[7,4],[8,4],[9,5],[10,6],[10,7],[9,8],[9,9],[8,10],[7,10],[6,9],[6,8],[5,7],[5,6],[7,8]]) put(g,x,y,"e");
      for(const [x,y] of [[7,5],[8,5],[9,6],[7,6],[8,7],[8,8],[7,9],[8,9]]) put(g,x,y,"d");
      for(const [x,y] of [[4,4],[11,4],[3,8],[12,8],[4,12],[11,12],[8,3],[8,13]]) put(g,x,y,"g");
      put(g,5,5,"a"); put(g,6,4,"a");
      return g;
    },
    romanLamp() {
      const g=canvas16();
      blob(g,8.4,10.4,5.6,3.7,"abbccdd");               // the bowl
      blob(g,8.4,9.1,3.1,1.5,"eeed");                    // the filling hole
      rect(g,0,8,5,3,"c"); rect(g,0,8,5,1,"b"); rect(g,0,10,5,1,"d");   // the long nozzle
      put(g,0,7,"e"); put(g,1,7,"e");
      blob(g,14.2,10.2,1.9,2.6,"bcd",(x,y,dx,dy)=>dx*dx+dy*dy>.3);       // the handle
      rect(g,2,12,9,1,"d"); rect(g,3,13,7,1,"e");       // the foot
      // Flame at the wick, and soot above it.
      put(g,1,6,"g"); put(g,1,5,"g"); put(g,1,4,"a"); put(g,2,6,"a");
      speckle(g,6,8,"e",ch=>ch==="b"||ch==="c");
      for(const [x,y] of [[5,9],[7,8],[11,9],[10,11]]) put(g,x,y,"a");
      return g;
    },
    romanBrooch() {
      const g=canvas16();
      // A silver dolphin leaping in an arc, with a blue glass eye and a pin along its belly.
      const path=[[3,11],[3,9],[4,7],[6,5],[8,4],[10,4],[12,5],[13,7],[13,9],[12,11]];
      for(let i=0;i<path.length-1;i++) for(const [k,c] of [[-2,"a"],[-1,"b"],[0,"b"],[1,"c"],[2,"d"]])
        line(g,path[i][0]+(k>0?k:0)*0,path[i][1]+k,path[i+1][0],path[i+1][1]+k,c);
      blob(g,3.6,11.6,2.3,2.1,"bbcd");                                  // the head
      line(g,0,13,2,12,"c"); line(g,0,14,2,13,"d");                     // the beak
      for(const [x,y] of [[7,2],[8,2],[8,3],[9,3],[7,3]]) put(g,x,y,"c");   // dorsal fin
      line(g,12,12,14,14,"c"); line(g,12,12,10,14,"c"); line(g,11,13,12,15,"d"); line(g,13,13,15,13,"d");   // the fluke
      put(g,4,10,"g"); put(g,3,10,"g");
      line(g,5,13,12,14,"e");                                           // the pin
      speckle(g,10,6,"a",ch=>ch==="b");
      return g;
    },
    romanGold() {
      const g=canvas16();
      // A slab of gold: lit top, broader front, darker end.
      for(let y=0;y<4;y++) for(let x=0;x<9;x++) put(g,6+x-y,4+y,y<1?"a":"b");
      for(let y=0;y<6;y++) for(let x=0;x<9;x++) put(g,3+x,8+y,y<1?"b":y<4?"c":"d");
      for(let i=0;i<3;i++) for(let y=0;y<6;y++) put(g,12+i,8+y-i,i===0?"d":"e");
      // The legion's stamp.
      for(const [x,y] of [[6,10],[6,11],[6,12],[8,10],[8,12],[9,11],[10,10],[10,12],[12,10],[12,11],[12,12]]) put(g,x,y,"e");
      speckle(g,8,2,"a",ch=>ch==="b"); put(g,5,5,"g"); put(g,6,4,"g");
      return g;
    },
    romanCameo() {
      const g=canvas16();
      blob(g,8,8,6.9,7.4,"gggg");                              // the gold bezel
      blob(g,8,8,5.7,6.2,"aaabcdde");                          // emerald glass
      for(let i=0;i<8;i++) put(g,8+Math.round(Math.cos(i*.785)*6.1),8+Math.round(Math.sin(i*.785)*6.7),"a");
      // A bearded sea god in white relief, with two small dolphins below.
      for(const [x,y] of [[7,4],[8,4],[9,4],[6,5],[7,5],[8,5],[9,5],[10,5],[6,6],[7,6],[8,6],[9,6],[7,7],[8,7],[9,7],[10,7],[7,8],[8,8],[9,8],[8,9]]) put(g,x,y,"a");
      for(const [x,y] of [[7,6],[10,5]]) put(g,x,y,"c");
      for(const [x,y] of [[5,10],[6,10],[7,11],[10,11],[11,10],[9,10]]) put(g,x,y,"a");
      put(g,5,9,"a"); put(g,11,9,"a"); put(g,6,11,"b"); put(g,10,12,"b");
      return g;
    },
    romanMask() {
      const g=canvas16();
      blob(g,8,8.4,5.7,7.2,"aabbccd");
      // Brows, hollow eyes, a long nose and a wide tragic mouth.
      for(const [x,y] of [[4,5],[5,4],[6,4],[9,4],[10,4],[11,5]]) put(g,x,y,"d");
      for(const [x,y] of [[5,6],[6,6],[5,7],[6,7],[9,6],[10,6],[9,7],[10,7]]) put(g,x,y,"e");
      for(const [x,y] of [[8,8],[8,9],[7,10]]) put(g,x,y,"d");
      for(const [x,y] of [[5,12],[6,13],[7,13],[8,13],[9,13],[10,13],[11,12],[6,12],[10,12]]) put(g,x,y,"g");
      for(const [x,y] of [[6,13],[7,14],[8,14],[9,14],[10,13]]) put(g,x,y,"e");
      for(const [x,y] of [[2,6],[13,6],[2,9],[13,9]]) put(g,x,y,"c");
      put(g,6,3,"a"); put(g,7,3,"a"); put(g,5,5,"a");
      speckle(g,8,12,"a",ch=>ch==="b");
      return g;
    }
  };
  // These silhouettes are also voxelized for the dive view and the item viewer.
  const salvageShapes={
    amphoraSeal(g) {
      blob(g,8,9,4.8,5.4,"aabbcde"); rect(g,6,2,4,4,"c"); rect(g,5,2,6,2,"b");
      for(const side of [-1,1]) line(g,7+side*2,5,7+side*5,9,"d");
      blob(g,7.5,8.5,2.5,2.55,"dggc"); line(g,6,9,8,7,"a");
    },
    seaGlassFlask(g) {
      blob(g,8,10,5.4,4.5,"abbccde"); rect(g,6,3,4,5,"b"); rect(g,5,2,6,2,"d");
      line(g,5,8,4,12,"a"); line(g,6,12,9,13,"g"); put(g,5,11,"g");
    },
    pilotCompass(g) {
      blob(g,8,8.5,6.2,5.8,"bbccdde"); rect(g,6,1,4,3,"d");
      blob(g,8,8,4.75,4.4,"caabc"); line(g,4,9,11,6,"e"); line(g,7,10,10,6,"g");
      for(const [x,y] of [[8,4],[8,12],[4,8],[12,8]]) put(g,x,y,"d");
    },
    coralComb(g) {
      rect(g,3,4,10,3,"b"); rect(g,4,3,8,1,"a");
      for(let x=3;x<=12;x+=2) line(g,x,7,x-1,12+(x%3),"c");
      line(g,4,5,11,5,"g"); put(g,7,4,"a");
    },
    chapelBell(g) {
      blob(g,8,8,4.4,5.3,"abbccd"); rect(g,6,1,4,3,"d");
      rect(g,3,10,10,3,"d"); rect(g,3,10,9,1,"a");
      blob(g,8,13,5.5,2.1,"cdeee"); put(g,8,14,"g"); line(g,6,6,5,9,"a");
    },
    enamelReliquary(g) {
      rect(g,3,4,10,9,"c"); rect(g,4,3,8,2,"a"); rect(g,5,5,6,6,"e");
      line(g,5,10,10,5,"g"); line(g,6,5,10,9,"g"); blob(g,8,8,2.2,2.1,"aabc");
      rect(g,4,12,8,1,"d");
    },
    leadSounder(g) {
      for(let y=4;y<14;y++) rect(g,5-(y>8?1:0),y,y>8?8:6,1,y%4?"c":"d");
      blob(g,8,3.1,2.5,2.6,"bcd",(x,y,dx,dy)=>dx*dx+dy*dy>.28);
      line(g,6,5,5,12,"a"); line(g,6,11,10,11,"g"); rect(g,5,13,6,1,"e");
    },
    pearlEarring(g) {
      blob(g,8,7,5.1,5.4,"abccd",(x,y,dx,dy)=>dx*dx+dy*dy>.43);
      blob(g,8,11,3.3,3.4,"aabggd"); put(g,6,9,"a");
    },
    shipLantern(g) {
      rect(g,4,5,8,8,"d"); rect(g,5,6,6,6,"g"); rect(g,7,6,2,5,"a");
      rect(g,5,4,6,2,"c"); blob(g,8,3,2.8,2.5,"bcde",(x,y,dx,dy)=>dx*dx+dy*dy>.3);
      rect(g,3,12,10,2,"c"); line(g,4,6,4,11,"b"); line(g,10,6,10,11,"e");
    },
    glazedTile(g) {
      rect(g,2,3,12,10,"d"); rect(g,3,4,10,8,"b"); rect(g,12,3,2,3,".");
      for(const [x,y] of [[7,5],[7,10],[4,8],[10,8]]) blob(g,x+.5,y+.5,1.7,1.55,"ccgge");
      blob(g,8,8,2.2,2.1,"gaabc"); line(g,4,4,10,4,"a");
    },
    silverCup(g) {
      blob(g,7.5,7,5,4.9,"aabccd"); rect(g,6,9,3,4,"d"); rect(g,4,13,7,2,"b");
      blob(g,11.5,7,3.1,3.15,"cdd",(x,y,dx,dy)=>dx*dx+dy*dy>.45 && x>10);
      blob(g,7.1,4.2,4.5,1.55,"bbdde"); line(g,5,7,6,10,"a"); put(g,6,7,"g");
    },
    bronzeAstrolabe(g) {
      blob(g,8,8.7,6.25,5.65,"abccde"); rect(g,6,1,4,3,"c");
      blob(g,8,8.5,4.85,4.6,"eeddcc");
      for(const [x,y] of [[5,5],[10,5],[12,8],[8,12],[4,9]]) put(g,x,y,"a");
      line(g,4,10,11,6,"g"); line(g,7,5,9,11,"b"); put(g,8,8,"a");
    },
    ivoryGamePiece(g) {
      blob(g,8,7,3.6,5.2,"aabbccd"); blob(g,8,11.4,5.5,2.8,"bbcde");
      line(g,6,8,10,8,"g"); rect(g,6,4,4,1,"d"); put(g,6,5,"a"); put(g,9,5,"a");
    },
    glassBeads(g) {
      for(const [x,y,c] of [[3,10,"b"],[5,12,"c"],[7,13,"b"],[9,12,"e"],[11,10,"b"],[12,7,"c"],[11,4,"b"],[9,3,"e"]])
        { blob(g,x+.5,y+.5,2.2,2.2,"abcd"); put(g,x,y,"a"); }
      line(g,3,10,5,12,"g"); line(g,5,12,9,12,"g"); line(g,9,12,12,7,"g");
    },
    boneHook(g) {
      line(g,8,1,8,10,"b"); line(g,7,1,7,10,"a"); line(g,9,3,9,10,"d");
      blob(g,8.5,11.5,3.4,3,"bbcd",(x,y,dx,dy)=>dx*dx+dy*dy>.3); line(g,11,10,12,7,"c"); put(g,12,6,"e"); rect(g,7,0,3,1,"c");
    },
    lionRing(g) {
      blob(g,8,9,5.6,5.6,"abccd",(x,y,dx,dy)=>dx*dx+dy*dy>.38);
      blob(g,8,4.5,3.6,2.8,"bbccd"); blob(g,8,4.5,2.4,1.7,"gaag"); line(g,7,4,9,4,"e"); put(g,8,5,"d");
    },
    bronzeMirror(g) {
      blob(g,8,6.5,5.6,5.6,"abccd"); blob(g,8,6.5,4.4,4.4,"gagcb"); line(g,5,4,8,8,"a");
      rect(g,7,11,2,4,"d"); rect(g,6,14,4,1,"c"); put(g,8,12,"b");
    },
    inkwell(g) {
      rect(g,4,7,8,6,"c"); rect(g,4,7,8,1,"a"); rect(g,5,5,6,2,"d"); rect(g,6,4,4,1,"b");
      rect(g,5,13,6,1,"e"); line(g,5,8,5,12,"b"); blob(g,8,9,2.2,1.4,"eee"); line(g,12,1,10,6,"g"); line(g,13,1,11,6,"a");
    },
    stiletto(g) {
      line(g,3,12,12,3,"a"); line(g,4,12,13,3,"b"); line(g,4,13,13,4,"c");
      line(g,3,9,7,13,"d"); line(g,2,13,4,15,"e"); put(g,3,12,"g");
    },
    jadeSeal(g) {
      rect(g,3,8,10,6,"c"); rect(g,3,8,10,1,"a"); rect(g,4,13,8,1,"e");
      blob(g,8,5.5,3.3,3.4,"abccd"); put(g,7,4,"e"); put(g,9,4,"e"); line(g,6,7,10,7,"d");
      for(const [x,y] of [[5,10],[7,10],[9,11],[11,10]]) put(g,x,y,"a");
    },
    crystalCross(g) {
      rect(g,7,1,2,13,"b"); rect(g,3,5,10,2,"b"); rect(g,7,1,1,13,"a"); rect(g,3,5,10,1,"a");
      line(g,8,13,8,14,"g"); for(const [x,y] of [[8,1],[3,5],[12,5],[8,13]]) put(g,x,y,"c"); put(g,8,6,"g");
    },
    hourglass(g) {
      rect(g,3,1,10,2,"d"); rect(g,3,13,10,2,"d"); rect(g,3,1,10,1,"c");
      blob(g,8,5,3.5,3,"bbaa"); blob(g,8,11,3.5,3,"bbaa"); rect(g,7,7,2,2,"b");
      blob(g,8,12,2.5,1.6,"ggc"); line(g,4,3,4,13,"c"); line(g,12,3,12,13,"c");
    },
    majolicaBowl(g) {
      blob(g,8,8,6.6,4.2,"abbcdd"); blob(g,8,6.4,5.4,2.1,"aaab"); rect(g,5,11,6,2,"d");
      for(const x of [5,8,11]) { put(g,x,6,"e"); put(g,x,8,"e"); } line(g,4,7,12,7,"g");
    },
    doubloon(g) {
      blob(g,8,8,6.4,6.4,"abccd"); blob(g,8,8,5,5,"bbcc");
      line(g,8,4,8,12,"e"); line(g,5,8,11,8,"e"); put(g,6,6,"a"); put(g,10,10,"a");
    },
    rubySignet(g) {
      blob(g,8,9,5.7,5.2,"abccde",(x,y,dx,dy)=>dx*dx+dy*dy>.49);
      blob(g,8,5,4.2,3.7,"bbccdd");
      blob(g,8,5,2.9,2.4,"aagggd");
      line(g,7,4,9,4,"a"); put(g,8,6,"e");
    },
    // ---- the second haul: everyday finds, curios and three great pieces ----
    clayPipe(g) {
      // A long white stem running up to a tar-stained bowl.
      line(g,1,5,10,10,"a"); line(g,1,6,10,11,"b"); line(g,1,7,9,11,"d");
      blob(g,12.2,10.4,2.9,3.6,"abbccd");
      blob(g,12.2,7.6,2,1.2,"eegg");
      put(g,0,5,"c"); put(g,0,6,"d"); put(g,11,9,"a");
    },
    navyButton(g) {
      blob(g,8,8,6.5,6.5,"abccde");
      blob(g,8,8,4.8,4.8,"bbbccd");
      // An anchor under a crown.
      line(g,8,5,8,12,"e"); line(g,6,6,10,6,"e");
      for(const [x,y] of [[5,10],[6,11],[7,12],[9,12],[10,11],[11,10],[4,9],[12,9]]) put(g,x,y,"e");
      for(const [x,y] of [[7,3],[8,3],[9,3],[7,4],[9,4]]) put(g,x,y,"g");
      put(g,5,5,"a"); put(g,6,4,"a");
    },
    cannonball(g) {
      blob(g,8,8.6,6.5,6.3,"abccdde");
      // A crust of shells and worm tubes on the shadowed side.
      speckle(g,16,21,"g",ch=>ch==="d" || ch==="e");
      for(const [x,y] of [[11,12],[12,11],[10,13],[13,9]]) put(g,x,y,"g");
      put(g,5,5,"a"); put(g,6,5,"a"); put(g,5,6,"a");
    },
    urchinFossil(g) {
      blob(g,8,9,6.3,5.3,"abbccd");
      // Five petals of pores, turned to stone.
      for(let k=0;k<5;k++) {
        const a=-Math.PI/2+k*Math.PI*2/5;
        for(let r=1;r<=4;r++) {
          const x=Math.round(8+Math.cos(a)*r*1.05), y=Math.round(8.6+Math.sin(a)*r*.9);
          put(g,x,y,r%2?"e":"d");
        }
      }
      put(g,8,9,"g"); put(g,5,6,"a"); put(g,4,7,"a");
    },
    messageBottle(g) {
      // A green bottle on its side, a rolled letter inside, the cork in the neck.
      rect(g,2,7,9,5,"c"); rect(g,2,7,9,1,"b"); rect(g,2,11,9,1,"e"); rect(g,1,8,1,3,"d");
      rect(g,11,8,3,3,"d"); rect(g,11,8,3,1,"c");
      rect(g,14,8,2,3,"e");
      rect(g,4,9,5,2,"g"); put(g,4,8,"g"); put(g,8,11,"g");
      line(g,3,8,9,8,"a");
    },
    issaDrachma(g) {
      blob(g,8,8,6.5,6.4,"abbccd");
      blob(g,8,8,5,5,"bbbcc");
      // The wine cup of Issa: a deep bowl, two high handles, a stem and foot,
      // with a vine leaf beside it.
      rect(g,6,5,5,1,"e"); rect(g,6,6,5,2,"d"); rect(g,7,8,3,1,"d");
      for(const [x,y] of [[5,4],[5,5],[5,6],[11,4],[11,5],[11,6],[4,4],[12,4]]) put(g,x,y,"e");
      rect(g,8,9,1,2,"e"); rect(g,6,11,5,1,"e");
      put(g,7,6,"a");
      for(const [x,y] of [[11,9],[12,9],[11,10],[12,10],[13,9]]) put(g,x,y,"g");
      put(g,5,3,"a");
    },
    filigreeButton(g) {
      blob(g,8,8.5,5.8,5.8,"abccd");
      // Rings of twisted silver wire round a coral bead.
      for(let i=0;i<12;i++) { const a=i*Math.PI/6; put(g,Math.round(8+Math.cos(a)*4.4),Math.round(8.5+Math.sin(a)*4.4),i%2?"e":"a"); }
      for(let i=0;i<8;i++) { const a=i*Math.PI/4+.4; put(g,Math.round(8+Math.cos(a)*2.6),Math.round(8.5+Math.sin(a)*2.6),"d"); }
      blob(g,8,8.5,2.2,2.2,"gggg",(x,y,dx,dy)=>dx*dx+dy*dy<.8);
      put(g,7,8,"a");
      rect(g,7,1,2,2,"d"); put(g,7,1,"c");
    },
    spyglass(g) {
      // Three brass draws, widest at the eyepiece end.
      for(const [k,c] of [[-1,"a"],[0,"b"],[1,"c"],[2,"d"]]) line(g,2+k,13,6+k,9,c);
      for(const [k,c] of [[0,"b"],[1,"c"],[2,"d"]]) line(g,6+k,9,10+k,5,c);
      for(const [k,c] of [[1,"b"],[2,"c"]]) line(g,10+k,5,13+k,2,c);
      for(const [x,y] of [[6,9],[7,9],[8,9],[10,5],[11,5],[12,5]]) put(g,x,y,"e");
      put(g,15,1,"g"); put(g,14,1,"g"); put(g,15,2,"g");
      put(g,1,14,"e"); put(g,2,14,"e");
    },
    muranoFish(g) {
      blob(g,7.4,8,5.6,3.7,"abbccd");
      // A forked tail, a little fin and the cobalt swirl.
      line(g,12,8,15,5,"c"); line(g,12,8,15,11,"c"); line(g,13,8,15,6,"d"); line(g,13,8,15,10,"d"); put(g,14,8,"e");
      put(g,7,4,"c"); put(g,8,4,"c"); put(g,9,4,"d");
      line(g,5,6,6,10,"g"); line(g,8,5,9,10,"g"); put(g,10,7,"g");
      put(g,3,7,"e"); put(g,4,6,"a");
    },
    glagoliticTablet(g) {
      rect(g,2,3,12,11,"c"); rect(g,2,3,12,1,"a"); rect(g,2,4,1,9,"b");
      rect(g,13,3,1,11,"d"); rect(g,2,13,12,1,"e");
      // A corner broken off, and lines of the old script.
      for(const [x,y] of [[11,3],[12,3],[13,3],[12,4],[13,4],[13,5]]) put(g,x,y,".");
      put(g,11,4,"d"); put(g,12,5,"d");
      for(const [x,y] of [[4,6],[5,6],[4,7],[4,8],[5,8],[7,6],[8,6],[8,7],[7,8],[8,8],[10,6],[10,7],[11,7],[10,8],
        [4,10],[5,10],[5,11],[7,10],[7,11],[8,11],[10,10],[11,10],[10,11],[11,11]]) put(g,x,y,"g");
      line(g,9,9,7,13,"d");
    },
    spongeHelmet(g) {
      blob(g,8,7.6,6.3,6.4,"abbccdd");
      // The front port, two side ports and the bolted collar.
      blob(g,8,8,3.4,3.4,"eeee"); blob(g,8,8,2.4,2.4,"ggga");
      blob(g,2.8,8,1.4,1.5,"egg"); blob(g,13.2,8,1.4,1.5,"egg");
      rect(g,3,13,10,2,"d"); rect(g,3,13,10,1,"c");
      for(const x of [4,7,10]) put(g,x,14,"a");
      put(g,5,3,"a"); put(g,6,2,"a");
    },
    illyrianHelmet(g) {
      blob(g,8,6.4,5.8,5.4,"abbccd");
      // The two ridges along the crown, the open face and the cheek guards.
      rect(g,6,1,1,5,"a"); rect(g,10,1,1,5,"d");
      rect(g,3,8,3,6,"c"); rect(g,10,8,3,6,"d"); rect(g,3,8,3,1,"b");
      rect(g,6,8,4,7,".");
      line(g,2,8,13,8,"e"); put(g,3,13,"e"); put(g,12,13,"e");
      speckle(g,10,33,"g",ch=>ch==="c" || ch==="d");
    },
    bronzeHand(g) {
      blob(g,8.6,10,4.2,4.2,"abccd");
      // Fingers curled round nothing, the thumb out to the side.
      rect(g,5,3,2,5,"b"); rect(g,8,2,2,6,"b"); rect(g,11,4,2,4,"c");
      put(g,5,3,"a"); put(g,8,2,"a"); put(g,11,4,"a");
      line(g,5,11,2,8,"c"); line(g,5,12,2,9,"d");
      rect(g,6,14,6,2,"d"); for(const x of [6,8,10]) put(g,x,15,"e");
      speckle(g,9,41,"g",ch=>ch==="c" || ch==="d" || ch==="b");
    }
  };
  const artifacts=[
    ["amphoraSeal","Stamped amphora","Common","The clay still bears a wine merchant’s seal.",["e8b48b","ca8c66","a85c45","783b32","3d2929","e2b46f","281b21"]],
    ["seaGlassFlask","Sea-green perfume flask","Rare","A trail of tiny air bubbles runs through this hand-blown glass.",["e5fff0","9be1c0","55af9f","3e7f7d","204c55","f2fff0","112b30"]],
    ["pilotCompass","Pilot’s pocket compass","Rare","The needle swings freely in its brass case.",["fff1c8","d2be80","a59357","7c6239","433523","b94e47","29241e"]],
    ["coralComb","Coral hair comb","Rare","Five carved teeth survive on this rose-colored comb.",["ffbba8","e98a79","c76b66","985052","593c45","ffe4c4","351f2b"]],
    ["chapelBell","Wreck chapel bell","Rare","A cross sits above the inscription on this small bronze bell.",["e0d596","c5b278","90925b","6a7855","414b3d","cbb17b","243238"]],
    ["enamelReliquary","Blue enamel reliquary","Mythic","A gold knot closes a casket lined in lapis enamel.",["fae6a9","cdb475","9c8459","73644b","234565","77c2d6","202837"]],
    ["leadSounder","Lead sounding weight","Common","The hollow base once held tallow to sample the seabed.",["c0cbd3","9ca9b4","72818d","53636d","36444b","b1d6c9","233137"]],
    ["pearlEarring","Adriatic pearl earring","Mythic","An iridescent pearl hangs from a worked gold loop.",["fff8dc","ead7ac","ceac6a","9e8455","635442","b7ced2","382e2e"]],
    ["shipLantern","Bullseye ship lantern","Rare","Salt has clouded its thick amber lens.",["fff0b5","d3b787","a18762","6c5a47","3c3531","d9a252","251e22"]],
    ["glazedTile","Cobalt rosette tile","Common","A chipped tile with a blue flower painted under its glaze.",["fff2db","e0d4ba","8bb3cc","9e826a","365f86","406d9f","35292e"]],
    ["silverCup","Engraved silver cup","Rare","A ring of vines circles the bowl and its curled handle.",["f5faf4","d9e3df","a9babc","778d91","455a60","9ae0cb","26383e"]],
    ["bronzeAstrolabe","Mariner’s astrolabe","Mythic","The openwork rete still turns against the engraved bronze plate.",["fff0b4","d9c181","b1a16a","847853","504d41","e4b66b","332d2a"]],
    ["ivoryGamePiece","Carved game piece","Rare","A tiny ivory figure with ink still caught in the cut lines.",["fff6db","e5d8b6","c1b491","8d876e","595746","996659","282b27"]],
    ["glassBeads","Venetian trade beads","Common","Cobalt and amber glass, still strung on a thread of rotted flax.",["d6eefc","7fb6e2","3f6fa8","2a4778","18253d","e8b04c","101a2a"]],
    ["boneHook","Carved bone fish hook","Common","A fisherman’s hook, polished smooth by two thousand tides.",["fffaf0","e6dcc0","bfb08c","8d7f63","54493a","caa978","2c261d"]],
    ["lionRing","Lion intaglio ring","Rare","A lion rears on the red stone of this signet ring.",["fff2c2","ecca72","c19a46","8a6a2c","513c1a","c24a4a","2b1d12"]],
    ["bronzeMirror","Bronze hand mirror","Rare","A green skin of verdigris covers the polished face.",["e2f5d6","b5d6a0","83a572","567553","33492f","d8b06a","1d2a1c"]],
    ["inkwell","Pewter inkwell","Common","A notary’s inkwell with a quill still jammed in the neck.",["e7eef2","bcc7cf","8c99a3","5f6b75","39424a","f4f0e6","1d2227"]],
    ["stiletto","Venetian stiletto","Rare","A slim blade in a rotted grip, ground for a gentleman’s quarrel.",["f3f6fa","c8d0d9","9aa6b3","6b7683","3f4852","b8863c","20252b"]],
    ["jadeSeal","Jade lion seal","Mythic","A trader’s seal carved from jade, a long way from where it was cut.",["e6ffef","9be0b0","57b080","347f5c","1b4934","e3c466","0f261c"]],
    ["crystalCross","Crystal pilgrim cross","Mythic","Clear rock crystal set with a single drop of gold.",["ffffff","d9f2fb","a6d4e6","6fa2bf","3f6580","f2cb62","1b2c3a"]],
    ["hourglass","Brass ship’s hourglass","Rare","Half a watch of sand still waits in the lower bulb.",["fff2c2","e6c777","b99a4c","85692c","4a3a1a","efe2b0","2b2112"]],
    ["majolicaBowl","Majolica bowl","Common","A tin-glazed bowl painted with a blue pomegranate.",["fffaf0","e9e1cf","9cc0dc","c9a37a","3e6a96","4f7fb0","26211d"]],
    ["doubloon","Gold ducat","Rare","A doge kneels before a saint on this thin gold coin.",["fffbd0","ffe27a","e0b43c","a67b20","5c3f10","fff2a8","2f2008"]],
    ["rubySignet","Ruby merchant’s signet","Mythic","A ship and a crescent are cut into its red seal stone.",["ffd5bf","deba77","b39357","796444","533c36","a63750","30212c"]],
    ["clayPipe","Clay tobacco pipe","Common","A fisherman’s white clay pipe, the bowl still black with tar.",["fff8ee","e8dcc8","c4b49a","8f7f66","5a4c3c","6b4a2a","2a2219"]],
    ["navyButton","Navy uniform button","Common","Brass, with the anchor and crown of the old Austro-Hungarian navy.",["fff3c4","f0c860","c99a36","8f6a22","4e3a12","2c3e66","2a1d08"]],
    ["cannonball","Iron cannonball","Common","A Venetian six-pounder, grown over with a crust of shells.",["cfd6d8","98a2a6","6c777c","4a5358","2c3236","e8d6b0","15191b"]],
    ["urchinFossil","Fossil sea urchin","Common","Five petals of a star, turned to stone long before Diocletian.",["fff6e0","e9d9b4","cdb88c","a68d62","6e5b3e","8fb0a0","2e261a"]],
    ["messageBottle","Message in a bottle","Common","A corked green bottle. The letter inside is in Italian and very sorry about something.",["e6fff0","9ad6a8","5fa877","3b7a52","1f4a31","f4ecd2","10261a"]],
    ["issaDrachma","Silver drachma of Issa","Rare","Struck on Vis by Greek settlers: a goat on one side, a vine on the other.",["ffffff","e4e9ec","b8c2c8","86929a","545e66","9cc070","22282c"]],
    ["filigreeButton","Silver filigree toke","Rare","A Dalmatian waistcoat button spun from silver wire like lace, with a coral bead.",["ffffff","eef2f6","c4ccd6","8e98a6","5a6270","d24a52","20242c"]],
    ["spyglass","Brass spyglass","Rare","It still pulls out to three lengths. The lens shows the sea a little greener.",["fff4c4","ecc864","c09a3c","86662a","4a3812","8fd0e8","2a1e0a"]],
    ["muranoFish","Murano glass fish","Rare","A swirl of orange and cobalt glass, blown in the shape of a little bream.",["fff2d8","ffbf6a","f08a3a","c05a2a","7a3218","3a6ed0","2a140a"]],
    ["glagoliticTablet","Glagolitic stone tablet","Rare","A broken slab carved in the old Croatian script. Someone will want to read it.",["f4efe4","d8d0bf","b3a993","857c68","51493b","3e5a7a","221e18"]],
    ["spongeHelmet","Sponge diver’s helmet","Mythic","Copper and brass, from the Krapanj sponge divers. The faceplate is still whole.",["ffe2c0","f0a868","c97a3c","8e4e22","4c2810","bfe8f0","26140a"]],
    ["illyrianHelmet","Illyrian bronze helmet","Mythic","A warrior’s helmet with its cheek guards, older than Rome’s claim to this coast.",["fff0c0","e0c070","b8964a","836a30","4c3c18","5fae8c","241a0a"]],
    ["bronzeHand","Bronze athlete’s hand","Mythic","Broken from a life-size Greek statue. Its fingers still curl round nothing.",["ffe8c0","dcae6e","b08046","7a5630","42301a","5fae8c","22160a"]]
  ];
  const finds=[
    ["salvageWasher","Bent iron washer","Common","Worth little more than the rust on it.",{a:"#d6cfc0",b:"#a9a69e",c:"#797772",d:"#a8643a",e:"#7a4a30",g:"#d9944f",o:"#1d1614"}],
    ["romanCoin","Bronze as","Common","A bronze coin bearing a worn laurel crown.",{a:"#fff0b8",b:"#e6bd62",c:"#bf8a3c",d:"#8d5f28",e:"#5e3d1d",g:"#6fae8b",o:"#2b1a0e"}],
    ["romanLamp","Terracotta lamp","Common","An oil lamp with soot still clinging to its wick hole.",{a:"#f7c79e",b:"#dd9168",c:"#b96a45",d:"#8a4a32",e:"#3a2018",g:"#ffd86c",o:"#2a140f"}],
    ["romanBrooch","Dolphin fibula","Rare","A silver cloak pin curved into a leaping dolphin.",{a:"#ffffff",b:"#dfe9f4",c:"#aebdce",d:"#7a8ba3",e:"#4c5a72",g:"#58b4e6",o:"#18212e"}],
    ["romanGold","Stamped gold ingot","Rare","A small gold ingot stamped with a legion's numeral.",{a:"#fff7c8",b:"#ffd95c",c:"#e3ab2c",d:"#b27a1c",e:"#6e470d",g:"#ffffff",o:"#3d2808"}],
    ["romanCameo","Emerald sea cameo","Mythic","Green stone carved with a sea god and two dolphins.",{a:"#d6ffe9",b:"#59d6a2",c:"#2ba474",d:"#16704f",e:"#0b412f",g:"#e5c36a",o:"#08241b"}],
    ["romanMask","Gilded theatre mask","Mythic","Gilded bronze, with the fierce expression of a Roman stage mask.",{a:"#fff4b8",b:"#f4cf58",c:"#cf9d34",d:"#946a22",e:"#2c1b0a",g:"#b03030",o:"#3a2410"}]
  ];
  function addFind(id,name,rarity,description,palette,rows) {
    const colors=Object.fromEntries(Object.entries(palette).map(([ink,value])=>[
      ink,material(value.match(/\w{2}/g).map(hex=>parseInt(hex,16)))
    ]));
    catalog[id]={name,rarity,description,icon:rows,palette,
      ground(mesh,x,y) {
        rows.forEach((row,b)=>[...row].forEach((pixel,a)=>{
          if(colors[pixel]) World.box(mesh,x+(a-7.5)*.028,y+(b-7.5)*.028,.04+(pixel==="a"?.02:0),.028,.028,.06,colors[pixel]);
        }));
      }};
  }
  for(const [id,name,rarity,description,palette] of finds)
    addFind(id,name,rarity,description,palette,outline(drawers[id]()));
  for(const [id,name,rarity,description,colors] of artifacts) {
    const palette=Object.fromEntries([..."abcdego"].map((key,i)=>[key,"#"+colors[i]]));
    const g=canvas16(); salvageShapes[id](g);
    addFind(id,name,rarity,description,palette,outline(g));
  }
  const ids=Object.keys(catalog);
  // A fresh inventory: every known item at zero.
  const empty=()=>Object.fromEntries(ids.map(id=>[id,0]));
  function drawIcon(canvas,id) {
    const item=catalog[id], g=canvas.getContext("2d",{willReadFrequently:true}), size=canvas.width/16;
    g.clearRect(0,0,canvas.width,canvas.height);
    item.icon.forEach((row,y)=>[...row].forEach((c,x)=>{
      if(c==="." || !item.palette[c]) return;
      g.fillStyle=item.palette[c];
      g.fillRect(Math.floor(x*size),Math.floor(y*size),Math.ceil(size),Math.ceil(size));
    }));
  }
  // The mesh for a pickup lying on the ground ({item,x,y}).
  function groundModel(pickup) {
    const mesh=[];
    catalog[pickup.item].ground(mesh,pickup.x,pickup.y);
    return mesh;
  }
  return {catalog,ids,empty,drawIcon,groundModel,name:id=>catalog[id]?.name ?? id};
})();
