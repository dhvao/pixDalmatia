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
      description:"A second-hand seabed set from Hvar. Fit it to the mast from the helm of your explorer.",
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
  const finds=[
    ["salvageWasher","Bent iron washer","Common","Worth little more than the rust on it.",{a:"#d6cfc0",b:"#a9a69e",c:"#797772",d:"#a8643a",e:"#7a4a30",g:"#d9944f",o:"#1d1614"}],
    ["romanCoin","Bronze as","Common","A bronze coin bearing a worn laurel crown.",{a:"#fff0b8",b:"#e6bd62",c:"#bf8a3c",d:"#8d5f28",e:"#5e3d1d",g:"#6fae8b",o:"#2b1a0e"}],
    ["romanLamp","Terracotta lamp","Common","An oil lamp with soot still clinging to its wick hole.",{a:"#f7c79e",b:"#dd9168",c:"#b96a45",d:"#8a4a32",e:"#3a2018",g:"#ffd86c",o:"#2a140f"}],
    ["romanBrooch","Dolphin fibula","Rare","A silver cloak pin curved into a leaping dolphin.",{a:"#ffffff",b:"#dfe9f4",c:"#aebdce",d:"#7a8ba3",e:"#4c5a72",g:"#58b4e6",o:"#18212e"}],
    ["romanGold","Stamped gold ingot","Rare","A small gold ingot stamped with a legion's numeral.",{a:"#fff7c8",b:"#ffd95c",c:"#e3ab2c",d:"#b27a1c",e:"#6e470d",g:"#ffffff",o:"#3d2808"}],
    ["romanCameo","Emerald sea cameo","Mythic","Green stone carved with a sea god and two dolphins.",{a:"#d6ffe9",b:"#59d6a2",c:"#2ba474",d:"#16704f",e:"#0b412f",g:"#e5c36a",o:"#08241b"}],
    ["romanMask","Gilded theatre mask","Mythic","Gilded bronze, with the fierce expression of a Roman stage mask.",{a:"#fff4b8",b:"#f4cf58",c:"#cf9d34",d:"#946a22",e:"#2c1b0a",g:"#b03030",o:"#3a2410"}]
  ];
  for(const [id,name,rarity,description,palette] of finds) {
    const rows=outline(drawers[id]());
    catalog[id]={name,rarity,description,icon:rows,palette,
      ground(mesh,x,y) {
        const rgb=value=>value.match(/\w{2}/g).map(hex=>parseInt(hex,16));
        rows.forEach((row,b)=>[...row].forEach((pixel,a)=>{
          if(pixel!=="." && palette[pixel]) World.box(mesh,x+(a-7.5)*.028,y+(b-7.5)*.028,.04+(pixel==="a"?.02:0),.028,.028,.06,
            material(rgb(palette[pixel])));
        }));
      }};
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
