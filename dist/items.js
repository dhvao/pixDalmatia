"use strict";

// Every item the hero can carry. The bag in the HUD, ground pickups, the
// "give" action and the checker all read this one catalog.
//
// To add an item:
//   1. Add an entry below with a unique id (letters only), a name, a
//      description, a 16×16 `icon` and a `ground` model.
//   2. Put it in the world: an encounter calls helpers.drop("id",{x,y})
//      (see Kerum in split.js), or give the hero one at the start in
//      Combat.reset via Items.empty().
//   3. To let a figure ask for it, give that figure `wants:"id"` and a
//      `receive(enemy,item)` in its encounter (see trenerka.js).
// The bag lists every item with a count above zero, in catalog order.
const Items = (() => {
  const material=color=>({color,texture:"fine"});
  const catalog={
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
    }
  };
  const ids=Object.keys(catalog);
  // A fresh inventory: every known item at zero.
  const empty=()=>Object.fromEntries(ids.map(id=>[id,0]));
  function drawIcon(canvas,id) {
    const item=catalog[id], g=canvas.getContext("2d"), size=canvas.width/16;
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
