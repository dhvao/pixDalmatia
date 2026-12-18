"use strict";

// The inside of Vila Plevna: Mirko's auction house, one hall on its own small map. game.js swaps to it at
// the front door, exactly as it does for House. The camera looks from the south-east, so the north and
// west walls stand full height and the south and east walls are cut down to a low lip.
const Auction=(()=>{
  const width=30, height=24, west=0, north=0;
  // The street side: Vila Plevna's front door on Livanjska.
  const door={x:38.5,y:-11.55};
  const start={x:14.5,y:20.2};
  const exit={x:14.5,y:20.55};
  const focus={x:14.5,y:11.5};
  const span={u:40,v:28};
  // Mirko stands on the dais, with nothing between him and the room.
  const mirko={x:14.2,y:3.9,name:"Mirko · auctioneer",salvageNpc:true,vendor:"mirko",lift:.52,citizen:true,fall:.46};

  // Floor cells are x 1–26, y 1–21. Furniture is stamped solid.
  const grid=Array.from({length:height},(_,y)=>Array.from({length:width},
    (_,x)=>x>=1 && x<27 && y>=1 && y<22 ? "p" : x<=27 && y<=22 ? "w" : " "));
  const solid=[
    [10,2,9,4],                                  // the dais and its steps
    [1,2,2,3],[1,7,2,3],[1,12,2,3],[1,17,2,3],   // glass cases on the west wall
    [24,2,3,6],                                  // the refreshment bar
    [5,11,6,1],[5,13,6,1],[5,15,6,1],            // chairs, west block
    [19,11,6,1],[19,13,6,1],[19,15,6,1],         // chairs, east block
    [6,8,1,1],[22,8,1,1],[6,18,1,1],[22,18,1,1], // columns
    [4,7,1,1],[24,9,1,1],                        // pedestals
    [19,20,6,1],                                 // reception desk
    [3,20,1,1],[25,20,1,1]                       // palms
  ];
  for(const [x,y,w,d] of solid) for(let row=y;row<y+d;row++) grid[row].fill("w",x,x+w);
  const rows=grid.map(row=>row.join(""));
  const tile=(x,y)=>rows[y]?.[x] ?? " ";
  const walkable=(x,y)=>tile(x,y)==="p";
  const {canTravel,standingPoint,route}=World.walking({width,walkable});

  const site={name:"Inside Vila Plevna",title:"Inside Vila Plevna",approach:[14,20],bounds:[0,0,width,height]};
  const sites=[site];

  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glow=color=>({color,texture:"fine",lit:true});
  const plaster=mat([226,206,168],"stucco"), stone=mat([166,152,128],"ashlar");
  const parquet=[mat([122,78,46]),mat([106,66,40]),mat([136,90,52]),mat([112,72,44])];
  const walnut=mat([78,48,32]), walnutLight=mat([112,72,44]), gilt=mat([218,174,76]), giltDark=mat([160,122,48]);
  const velvet=mat([132,30,46]), velvetDark=mat([94,20,36]), marble=mat([232,228,214]), graphite=mat([70,74,80]);
  const glass=glow([176,220,226]), brass=mat([200,154,72]), cream=mat([244,236,214]);
  const sky=glow([158,208,234]), lamp=glow([255,228,150]), sconce=glow([255,214,120]);
  sky.sky=true;
  const green=mat([68,122,72]), terracotta=mat([176,108,68]), navy=mat([34,48,84]);

  function build() {
    const mesh=[];
    let ox=0, oy=0;
    const at=(x,y)=>{ox=x;oy=y;};
    const B=(x,y,z,w,d,h,m)=>World.box(mesh,x+ox+w/2,y+oy+d/2,z,w,d,h,m);
    const L=(x,y,z,...rest)=>World.lathe(mesh,x+ox,y+oy,z,...rest);

    // ---- floor: parquet border, a marble chequer through the hall, a red carpet aisle and a mosaic.
    for(let row=0;row<42;row++) {
      let x=1, i=0;
      while(x<27) {
        const length=Math.min(27-x,1.2+World.noise(row,i,9)*1.5);
        B(x,1+row*.5,-.2,length-.03,.47,.22,parquet[(row+i)%4]);
        x+=length; i++;
      }
    }
    for(let cy=0;cy<13;cy++) for(let cx=0;cx<22;cx++) B(3+cx,8+cy,-.18,.98,.98,.22,(cx+cy)%2?marble:graphite);
    B(2.9,7.9,.04,22.2,.1,.02,gilt); B(2.9,21,.04,22.2,.1,.02,gilt);
    B(2.9,7.9,.04,.1,13.2,.02,gilt); B(25,7.9,.04,.1,13.2,.02,gilt);
    // The carpet runs from the door to the dais steps, with a gilt edge and stars along it.
    B(12.4,6,.06,4.2,15.5,.03,gilt);
    B(12.55,6.1,.08,3.9,15.3,.03,velvet);
    for(let y=7;y<21;y+=1.5) { B(13.7,y,.11,1.6,.12,.02,gilt); B(14.2,y-.3,.11,.6,.06,.02,giltDark); }
    // A tumbled-tesserae dolphin mosaic in front of the dais, in the colours of the Roman finds.
    const tesserae=[[190,150,84],[78,132,136],[196,188,150],[150,96,70]];
    for(let r=0;r<5;r++) for(let c=0;c<7;c++) B(11.4+c*.5,6.3+r*.2,.05,.46,.17,.02,mat(tesserae[(c*3+r*2+Math.floor(World.noise(c,r,4)*3))%4]));

    // ---- walls, wainscot, cornice and the low cut on the near sides.
    B(.65,.65,-.2,26.7,.35,4.4,plaster);
    B(.65,1,-.2,.35,21.2,4.4,plaster);
    B(.65,.65,4.2,26.7,.35,.2,gilt); B(.65,1,4.2,.35,21.2,.2,gilt);
    B(1,1,.02,26,.08,1.3,walnut); B(1,1,.02,.08,21,1.3,walnut);
    B(1,1,1.3,26,.1,.1,gilt); B(1,1,1.3,.1,21,.1,gilt);
    B(27,.65,-.2,.3,21.65,.55,stone);
    B(1,22,-.2,12.6,.3,.55,stone); B(16.2,22,-.2,11,.3,.55,stone);
    // The doorway, a pair of gilt-capped posts and a transom.
    for(const x of [13.7,16.1]) { B(x,22,-.2,.16,.3,3.2,walnut); B(x-.05,22,3,.26,.3,.14,gilt); }
    B(13.7,22,3.1,2.56,.3,.22,gilt);
    B(13.9,21,.04,2.2,.9,.03,velvetDark);

    // ---- the stage: dais, steps, backdrop of velvet, gilt proscenium and a great painting above.
    B(10,2,0,9,4,.3,walnut); B(10,2,.3,9,4,.04,gilt);
    B(11,2,.3,7,3.4,.2,walnut); B(11,2,.5,7,3.4,.04,velvet);
    B(10.4,5.7,0,8.2,.5,.15,walnutLight); B(10.7,5.2,.15,7.6,.5,.15,walnutLight);
    B(10.6,1,0,7.8,.2,4,velvet);
    for(let i=0;i<9;i++) B(10.6+i*.88,1.2,0,.1,.08,4,velvetDark);
    for(const x of [10.2,18.2]) { B(x,1.1,0,.6,.5,4,walnut); B(x-.1,1.05,3.6,.8,.6,.3,gilt); B(x-.1,1.05,0,.8,.6,.25,giltDark); }
    B(10,1.05,4,9,.5,.3,gilt);
    B(11.4,1,2.5,6.4,.06,1.4,gilt); B(11.55,1.05,2.62,6.1,.06,1.16,mat([34,86,118]));
    B(11.55,1.07,3.1,6.1,.06,.68,mat([226,196,150]));
    B(14.9,1.09,2.9,.6,.04,.4,mat([210,70,50]));
    // A pool of warm light on the dais, so the auctioneer stands out against the velvet.
    L(14.2,3.9,.545,[[0,1.15],[.03,1.15]],18,glow([255,236,170]));
    L(14.2,3.9,.555,[[0,.8],[.03,.8]],18,glow([255,246,208]));
    // The lectern stands off to his right, so the auctioneer is never hidden behind it.
    B(16.9,3.7,.52,.9,.7,1.05,walnut); B(16.8,3.6,1.57,1.1,.9,.1,gilt);
    L(17.35,4,1.67,[[0,.07],[.3,.05],[.55,.14]],8,brass);
    B(17.2,4.2,1.64,.3,.3,.03,marble);
    // His gavel block, a bell and a ledger on a small table on the left.
    B(11.6,3.7,.52,.9,.7,.78,walnut); B(11.5,3.6,1.3,1.1,.9,.08,marble);
    B(11.9,3.9,1.38,.5,.3,.04,mat([60,70,110])); L(12.35,4.25,1.38,[[0,.06],[.1,.12],[.2,.03]],8,brass);

    // ---- columns, a pair either side of the hall, with gilded capitals and plinths.
    for(const [x,y] of [[6.5,8.5],[22.5,8.5],[6.5,18.5],[22.5,18.5]]) {
      L(x,y,-.2,[[0,.55],[.25,.5],[.4,.4]],10,marble);
      L(x,y,.2,[[0,.36],[3.4,.3]],12,marble);
      for(let k=0;k<8;k++) { const a=k*.785; B(x+Math.cos(a)*.33-.04,y+Math.sin(a)*.33-.04,.4,.08,.08,3,mat([214,210,196])); }
      L(x,y,3.4,[[0,.34],[.2,.5],[.4,.56]],10,gilt);
      B(x-.6,y-.6,3.8,1.2,1.2,.2,gilt);
    }

    // ---- paintings and mirrors in gilt frames, with picture lights, all along the north wall and the west wall.
    const canvases=[[[48,108,148],[226,190,150]],[[96,58,54],[212,164,96]],[[40,86,70],[190,206,150]],[[70,60,98],[222,196,168]]];
    for(const [i,x] of [2.2,5.2,20,23.4].entries()) {
      const [a,b]=canvases[i%4];
      B(x,1,1.8,2.2,.08,1.5,gilt); B(x+.12,1.05,1.92,1.96,.05,1.26,mat(a)); B(x+.12,1.05,2.35,1.96,.05,.83,mat(b));
      B(x+.9,1.1,3.4,.4,.1,.1,brass); B(x+1,1.1,3.25,.2,.2,.1,lamp);
    }
    // Tall arched windows on the west wall, each with long drapes.
    for(const y of [3.6,9.6,15.6]) {
      B(1,y,.8,.08,1.8,3,walnut); B(1.04,y+.1,.9,.05,1.6,2.8,sky);
      B(1.06,y+.86,.9,.04,.08,2.8,walnut);
      for(const dy of [-.5,1.9]) B(1.04,y+dy,.1,.3,.45,3.9,velvet);
      B(1,y-.55,3.8,.34,2.9,.18,gilt);
    }
    // Wall sconces.
    for(const y of [2.5,7.5,13.5,19.5]) { B(1.05,y,2.3,.14,.14,.4,sconce); B(1.02,y+.02,2.1,.2,.1,.16,brass); }
    for(const x of [9,19.5]) { B(x,1.05,2.7,.14,.14,.4,sconce); B(x-.02,1.02,2.5,.1,.2,.16,brass); }

    // ---- glass cases of Roman finds along the west wall: lamps, coins, a brooch and a mask on velvet.
    for(const y of [2,7,12,17]) {
      B(1.1,y,0,1.8,3,.9,walnut); B(1.2,y+.1,.9,1.6,2.8,1.15,glass); B(1.1,y,2.05,1.8,3,.1,gilt);
      B(1.3,y+.2,.92,1.4,2.6,.05,velvetDark);
      for(const [dy,r] of [[.5,.2],[1.2,.16],[2.1,.19]]) L(2,y+dy,.97,[[0,r*.6],[r*.7,r],[r*1.6,r*.4]],8,terracotta);
      for(let i=0;i<4;i++) L(1.6,y+2.4,.97+i*.04,[[0,.12],[.03,.12]],10,i%2?brass:mat([184,142,76]));
    }
    // The refreshment bar: a long counter, a brass rail and rows of bottles on a shelf.
    B(24.2,2,0,2.6,6,1.05,walnut); B(24,1.9,1.05,3,6.2,.12,marble);
    B(24.1,2,.3,.1,6,.1,brass);
    for(let i=0;i<8;i++) L(26.3,2.6+i*.7,1.17,[[0,.1],[.5,.12],[.7,.06],[.95,.05]],6,i%3===0?mat([60,110,70]):i%3===1?mat([150,40,40]):mat([196,150,60]));
    B(26.5,2,1.3,.4,6,.1,walnut);
    for(let i=0;i<8;i++) L(26.7,2.5+i*.7,1.4,[[0,.1],[.4,.12],[.6,.05]],6,i%2?glass:mat([226,190,90]));
    for(const y of [3,5,7]) { L(24.7,y,1.1,[[0,.18],[.12,.2],[.5,.04]],8,glass); }

    // ---- pedestals with an amphora and a marble bust, flanking the dais.
    for(const [x,y,kind] of [[4.5,7.5,"amphora"],[24.5,9.5,"bust"]]) {
      B(x-.4,y-.4,0,.8,.8,1,marble); B(x-.46,y-.46,1,.92,.92,.08,gilt);
      if(kind==="amphora") {
        L(x,y,1.08,[[0,.14],[.18,.3],[.55,.34],[.9,.16],[1.2,.1]],10,terracotta);
        for(const dx of [-.36,.36]) B(x+dx-.04,y-.04,1.6,.08,.08,.45,mat([160,98,60]));
      } else {
        L(x,y,1.08,[[0,.28],[.32,.32],[.66,.18]],8,marble);
        L(x,y,1.74,[[0,.17],[.22,.24],[.48,.12]],8,marble);
      }
    }

    // ---- three blocks of gilt chairs with a numbered paddle on each seat, and a brass rail beside the aisle.
    for(const ry of [11,13,15]) for(const rx of [5,19]) {
      for(let i=0;i<6;i++) {
        const x=rx+i;
        B(x+.1,ry+.1,.05,.1,.1,.45,gilt); B(x+.8,ry+.1,.05,.1,.1,.45,gilt);
        B(x+.1,ry+.7,.05,.1,.1,.45,gilt); B(x+.8,ry+.7,.05,.1,.1,.45,gilt);
        B(x+.05,ry+.05,.5,.9,.9,.1,velvet);
        B(x+.05,ry+.85,.58,.9,.1,.75,velvet);
        B(x+.38,ry+.3,.62,.26,.04,.17,cream);
      }
    }
    // ---- reception desk by the door, with a ledger, a brass bell and a green banker's lamp.
    B(19,20,0,6,1,1.05,walnut); B(18.9,19.9,1.05,6.2,1.2,.1,marble); B(19,20,.3,6,.1,.12,gilt);
    B(19.6,20.3,1.15,.6,.45,.05,mat([60,70,110])); L(21.4,20.6,1.15,[[0,.08],[.1,.14],[.2,.04]],8,brass);
    B(23.2,20.3,1.15,.4,.4,.05,brass); B(23.34,20.44,1.2,.12,.12,.5,brass); B(23.1,20.2,1.7,.6,.5,.12,green);

    // ---- three chandeliers hung from the dark, with rings of lamps and crystal drops.
    for(const [cx,cy] of [[14.4,10],[14.4,14.5],[14.4,19]]) {
      L(cx,cy,4.1,[[0,.08],[.7,.07]],6,brass);
      L(cx,cy,3.3,[[0,.22],[.2,.18],[.5,.08]],10,brass);
      for(let a=0;a<8;a++) {
        const x=cx+Math.cos(a*.785)*1.4, y=cy+Math.sin(a*.785)*1.4;
        B(x-.04,y-.04,3.2,.08,.08,.35,brass); B(x-.1,y-.1,3.5,.2,.2,.24,lamp);
        B(x-.02,y-.02,2.9,.04,.04,.3,glass);
      }
      B(cx-.05,cy-.05,2.7,.1,.1,.55,glass);
    }
    // ---- potted palms, a bench under each window and a grandfather clock by the door.
    for(const [x,y] of [[3.5,20.5],[25.5,20.5],[11.1,2.4],[18.0,2.4]]) {
      L(x,y,0,[[0,.34],[.6,.46]],8,terracotta);
      L(x,y,.6,[[0,.22],[.8,.55],[1.6,.5],[2.4,.14]],8,green);
      for(const a of [0,2.1,4.2]) B(x+Math.cos(a)*.5-.04,y+Math.sin(a)*.5-.04,1.6,.1,.1,.6,green);
    }
    B(8.2,1.1,0,.9,.6,3.1,walnut); B(8.3,1.15,2.3,.7,.5,.7,cream); B(8.5,1.12,2.45,.3,.05,.4,brass);
    return mesh;
  }

  const area={width,height,west,north,rows,objects:[],tile,walkable,canTravel,standingPoint,route,
    roomAt:()=>site,start,sites,build,door,exit,focus,span,indoor:true,mirko,
    setTiles() {}, restoreTiles() {},
    mapColors:{p:"#b9905f",w:"#5b4634"," ":"#120e0c"},
    projectileModel:shot=>Items.groundModel(shot),
    paperTone:Split.paperTone,background:"#120e0c",
    mapName:"Auction house map",regionName:"SPLIT"};

  // The way in, listed on the Split chart so Walk here can find it.
  Split.sites.push({name:"Vila Plevna auction house",title:"Vila Plevna · Mirko’s auction house",approach:[38,-12],
    bounds:[38,-12,39,-11],activity:"service"});
  return area;
})();
