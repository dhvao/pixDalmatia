"use strict";

// The inside of the test house: one room on its own small map. game.js swaps
// to it at the front door, so the city is not drawn while you are indoors.
// The camera looks from the south-east, so the north and west walls stand full
// height and the south and east walls are cut down to a low lip.
const House=(()=>{
  const width=15, height=12, west=0, north=0;
  // The street side: the door of the tan house beside the Koteks pitch.
  const door={x:82.75,y:-45.65};
  const start={x:2.5,y:9.5};
  const exit={x:2.5,y:9.7};
  const focus={x:6.7,y:5.2};
  // How much of the screen the room needs, in world units, to be seen whole.
  const span={u:19,v:13.5};
  const hearth={x:6,y:1.45};

  // Floor cells are x 1–12, y 1–9. Furniture is stamped solid.
  const grid=Array.from({length:height},(_,y)=>Array.from({length:width},
    (_,x)=>x>=1 && x<13 && y>=1 && y<10 ? "p" : x<=13 && y<=10 ? "w" : " "));
  const solid=[[5,1,2,1],[10,1,3,2],[1,1,1,2],[1,4,1,2],[6,5,2,2],[5,5,1,1],[8,6,1,1],[12,6,1,1],[12,9,1,1],
    [3,2,1,1],[1,7,1,1]];
  for(const [x,y,w,d] of solid) for(let row=y;row<y+d;row++) grid[row].fill("w",x,x+w);
  const rows=grid.map(row=>row.join(""));
  const tile=(x,y)=>rows[y]?.[x] ?? " ";
  const walkable=(x,y)=>tile(x,y)==="p";
  const {canTravel,standingPoint,route}=World.walking({width,walkable});

  const site={name:"Inside the house",title:"Inside the house",approach:[2,9],bounds:[0,0,width,height]};
  const sites=[site];

  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glow=color=>({color,texture:"fine",lit:true});
  const plaster=mat([226,210,178],"stucco"), stone=mat([166,152,128],"ashlar");
  const boards=[mat([156,112,72]),mat([142,100,63]),mat([167,122,80])];
  const timber=mat([104,70,45]), darkTimber=mat([70,48,34]);
  const linen=mat([232,226,212]), blanket=mat([150,58,60]), rug=mat([57,92,104]), trim=mat([206,166,96]);
  const iron=mat([62,62,66]), copper=mat([190,112,66]), tiles=mat([188,96,66],"pantile");
  const leaf=mat([76,130,72]), cat=mat([218,140,62]), sky=glow([150,205,232]);
  const flame=glow([255,150,50]), ember=glow([255,214,110]);
  sky.sky=true; // marks the window panes as sky

  function build() {
    const mesh=[];
    // A box given by its north-west corner, which reads easier for a room.
    // ox and oy move a whole piece of furniture.
    let ox=0, oy=0;
    const at=(x,y)=>{ox=x;oy=y;};
    const B=(x,y,z,w,d,h,m)=>World.box(mesh,x+ox+w/2,y+oy+d/2,z,w,d,h,m);
    const L=(x,y,z,...rest)=>World.lathe(mesh,x+ox,y+oy,z,...rest);

    // Floor boards, laid east to west in staggered lengths.
    for(let row=0;row<18;row++) {
      let x=1, i=0;
      while(x<13) {
        const length=Math.min(13-x,1.4+World.noise(row,i,7)*1.8);
        B(x,1+row*.5,-.2,length-.03,.47,.22,boards[(row+i)%3]);
        x+=length; i++;
      }
    }

    // Walls, skirting, and the low cut on the two near sides.
    B(.65,.65,-.2,12.65,.35,3.3,plaster);
    B(.65,1,-.2,.35,9.3,3.3,plaster);
    B(.65,.65,3.1,12.65,.35,.12,timber);
    B(.65,1,3.1,.35,9.3,.12,timber);
    B(1,1,.02,12,.06,.16,darkTimber);
    B(1,1,.02,.06,9,.16,darkTimber);
    B(13,.65,-.2,.3,9.65,.55,stone);
    B(1,10,-.2,.95,.3,.55,stone);
    B(3.05,10,-.2,9.95,.3,.55,stone);
    // The doorway: two posts and a mat.
    for(const x of [1.83,3.05]) B(x,10,-.2,.12,.3,2.6,darkTimber);
    B(1.83,10,2.4,1.34,.3,.16,darkTimber);
    B(2,9.3,.02,1,.6,.03,mat([128,104,66]));

    // Two windows with green shutters.
    B(2.35,1,1.2,1.2,.05,1.15,darkTimber);
    B(2.45,1.04,1.3,1,.05,.95,sky);
    B(2.92,1.08,1.3,.06,.04,.95,darkTimber);
    for(const x of [2.05,3.55]) B(x,1,1.2,.3,.1,1.15,mat([62,104,84]));
    B(1,3,1.2,.05,1.2,1.15,darkTimber);
    B(1.04,3.1,1.3,.05,1,.95,sky);
    B(1.08,3.57,1.3,.04,.06,.95,darkTimber);
    for(const y of [2.7,4.2]) B(1,y,1.2,.1,.3,1.15,mat([62,104,84]));

    at(1,0);
    // Stone fireplace with a mantel and a copper pot.
    B(4,1,0,.45,.75,1.25,stone);
    B(5.55,1,0,.45,.75,1.25,stone);
    B(4.45,1,0,1.1,.12,1.25,iron);
    B(3.9,1,1.25,2.2,.85,.18,darkTimber);
    B(4.4,1,1.43,1.2,.45,1.7,stone);
    B(4.4,1.1,0,1.2,.75,.09,tiles);
    for(const y of [1.25,1.5]) B(4.55,y,.09,.9,.15,.13,darkTimber);
    for(const [x,h,m] of [[4.65,.35,flame],[4.88,.6,ember],[5.13,.45,flame]]) B(x,1.35,.2,.22,.2,h,m);
    L(4.4,1.45,1.43,[[0,.1],[.1,.18],[.24,.11]],8,copper);
    B(5.45,1.3,1.43,.18,.18,.42,mat([212,196,150]));

    at(3,0);
    // Bed in the far corner, with a bedside table and lamp.
    B(7.1,1.05,0,2.8,1.85,.38,timber);
    B(7.2,1.12,.38,2.65,1.7,.2,linen);
    B(7.95,1.1,.56,1.92,1.75,.09,blanket);
    B(7.2,1.3,.58,.6,1.3,.2,linen);
    B(7.02,1.02,0,.18,1.92,1.15,darkTimber);
    B(9.85,1.02,0,.12,1.92,.72,darkTimber);

    at(0,0);
    // Bookshelf on the west wall.
    B(1.02,1.1,0,.55,1.8,2.3,darkTimber);
    const spines=[[158,62,54],[66,108,92],[196,160,84],[74,86,134]];
    for(let shelf=0;shelf<3;shelf++) {
      B(1.55,1.18,.42+shelf*.62,.05,1.64,.07,timber);
      for(let i=0;i<8;i++) {
        const tall=.32+World.noise(shelf,i,3)*.16;
        B(1.55,1.23+i*.19,.49+shelf*.62,.07,.14,tall,mat(spines[(shelf*3+i)%4]));
      }
    }

    // Kitchen counter with pots and a loaf.
    B(1.02,4.05,0,.85,1.9,.82,timber);
    B(1,4,.82,.95,2,.1,stone);
    for(const y of [4.4,4.95]) L(1.45,y,.92,[[0,.17],[.24,.2],[.3,.08]],8,y<4.6?copper:iron);
    B(1.25,5.4,.92,.45,.3,.17,mat([200,146,80]));
    B(1.02,4.2,1.7,.3,1.6,.09,timber);
    for(let i=0;i<4;i++) L(1.18,4.4+i*.38,1.79,[[0,.09],[.2,.11],[.26,.05]],7,i%2?linen:tiles);

    at(2,1);
    // Rug, table and two chairs.
    B(3,3.4,.025,4,3.1,.02,trim);
    B(3.15,3.55,.04,3.7,2.8,.02,rug);
    for(const x of [4.15,5.75]) for(const y of [4.15,5.75]) B(x,y,.05,.13,.13,.72,darkTimber);
    B(4,4,.77,2,2,.11,timber);
    L(5,5,.88,[[0,.28],[.08,.4]],10,linen);
    for(const [x,y] of [[4.9,4.9],[5.1,5.05],[4.98,5.12]]) L(x,y,.96,[[0,.07],[.08,.1],[.15,.05]],6,mat([222,128,48]));
    B(4.35,4.35,.88,.16,.16,.38,mat([100,50,70]));
    for(const [x,y,back] of [[3.2,4.2,3.2],[6.2,5.2,6.78]]) {
      for(const dx of [0,.48]) for(const dy of [0,.48]) B(x+dx,y+dy,.05,.1,.1,.45,darkTimber);
      B(x,y,.5,.6,.6,.09,timber);
      B(back,y,.59,.1,.6,.8,timber);
    }

    // A banded chest, a potted lemon and a cat by the fire.
    at(3,1);
    B(9.1,5.1,0,.8,.8,.55,timber);
    B(9.06,5.06,.55,.88,.88,.16,darkTimber);
    for(const x of [9.2,9.7]) B(x,5.04,0,.1,.92,.73,iron);
    at(3,2);
    L(9.5,7.5,0,[[0,.22],[.45,.33]],8,tiles);
    L(9.5,7.5,.45,[[0,.2],[.35,.5],[.75,.34],[1,.08]],8,leaf);
    for(const [dx,dy,z] of [[.36,.2,.9],[.1,.42,1.05],[.42,-.1,1.15]]) B(9.5+dx,7.5+dy,z,.13,.13,.14,mat([240,208,70]));
    at(1,.3);
    L(6.35,2.35,.03,[[0,.34],[.16,.31],[.26,.16]],9,cat,0,.7);
    L(6.02,2.5,.1,[[0,.15],[.14,.17],[.24,.08]],8,cat);
    for(const dx of [-.11,.07]) B(5.99+dx,2.48,.33,.07,.07,.1,cat);

    // A framed seascape beside the fireplace.
    at(2,0);
    B(6.3,1,1.45,1.2,.06,.85,trim);
    B(6.4,1.04,1.55,1,.05,.4,mat([48,108,148]));
    B(6.4,1.04,1.95,1,.05,.26,mat([226,190,150]));

    // An armchair by the fire and a wine barrel under the kitchen.
    at(0,0);
    B(3.05,2.05,.05,.9,.9,.42,rug);
    B(3.05,2.05,.47,.22,.9,.75,rug);
    for(const y of [2.02,2.8]) B(3.2,y,.47,.75,.18,.28,timber);
    L(1.5,7.5,0,[[0,.34],[.4,.44],[.8,.34]],10,timber);
    for(const z of [.18,.58]) L(1.5,7.5,z,[[0,.43],[.07,.43]],10,iron);
    return mesh;
  }

  const area={width,height,west,north,rows,objects:[],tile,walkable,canTravel,standingPoint,route,
    roomAt:()=>site,start,sites,build,door,exit,focus,span,hearth,indoor:true,
    setTiles() {}, restoreTiles() {},
    mapColors:{p:"#b9905f",w:"#5b4634"," ":"#120e0c"},
    projectileModel:shot=>Items.groundModel(shot),
    paperTone:Split.paperTone,background:"#120e0c",
    mapName:"House map",regionName:"SPLIT"};

  // The way in, listed on the Split chart so Walk here can find it.
  Split.sites.push({name:"Test house",title:"Test house · Go inside",approach:[82,-46],
    bounds:[82,-46,84,-45],activity:"travel"});
  return area;
})();
