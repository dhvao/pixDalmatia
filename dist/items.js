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
