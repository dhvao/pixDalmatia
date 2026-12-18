"use strict";

// What the salvage is worth, who buys it, what the money buys, and how the euro notes are drawn.
// Baba Ana (Pazar) pays fair prices for everyday finds. Mirko (the auction house in Vila Plevna)
// is the only buyer for the fine pieces. Upgrades are bought from the explorer catalogue.
const Market=(()=>{
  const {noise}=World, TAU=Math.PI*2;
  const prices={salvageWasher:3,romanCoin:18,romanLamp:28,romanBrooch:120,romanGold:200,romanCameo:580,romanMask:800,
    amphoraSeal:42,seaGlassFlask:135,pilotCompass:165,coralComb:110,chapelBell:185,enamelReliquary:670,
    leadSounder:35,pearlEarring:530,shipLantern:150,glazedTile:46,silverCup:210,bronzeAstrolabe:750,
    ivoryGamePiece:155,rubySignet:640,glassBeads:60,boneHook:35,lionRing:150,bronzeMirror:170,inkwell:55,stiletto:190,jadeSeal:720,crystalCross:690,hourglass:160,majolicaBowl:48,doubloon:210,
    clayPipe:24,navyButton:38,cannonball:30,urchinFossil:32,messageBottle:45,issaDrachma:190,filigreeButton:145,spyglass:230,muranoFish:140,glagoliticTablet:260,
    spongeHelmet:560,illyrianHelmet:780,bronzeHand:860};
  const dealers={
    ana:{id:"ana",name:"Baba Ana",place:"Pazar",rate:{Common:1,Rare:.6,Mythic:0,Legendary:0},
      hello:"Come, come, sit by the cabbages. Put down what the sea gave you and I will tell you honestly what it is worth. Old coins, lamps, bits of iron. Anything fine, you take to Mirko.",
      none:"You have nothing in your bag for me today. The sea was stingy? Come back when it is generous.",
      refuse:"That is too fine for my table, child. Take it to Mirko at the auction house in Vila Plevna. He will pay what it deserves.",
      thanks:"There. Fresh notes, and do not spend them all on ice cream. Come again, and bring me a lamp."},
    mirko:{id:"mirko",name:"Mirko",place:"Vila Plevna",rate:{Common:.5,Rare:1.25,Mythic:1.4,Legendary:0},
      hello:"Welcome, welcome to Vila Plevna. Mirko, at your service. Baba Ana sends me the sea’s everyday leftovers. I deal in the pieces that make the room go quiet. Place your finds in the tray and I shall name a price.",
      none:"An empty tray, my friend. Come back when the sea has been kind. The paddles are ready.",
      refuse:"A key like that is not for sale, and I would not insult it with a number.",
      thanks:"Sold, with a flourish. A pleasure to do business. Do bring the next one here first."}
  };
  const noteValues=[200,100,50,20,10,5], coinValues=[2,1];
  const rate=(dealer,id,loupe=0)=>{
    const item=Items.catalog[id], base=prices[id] ?? 0;
    return Math.round(base*(dealers[dealer].rate[item?.rarity] ?? 0)*(1+loupe*.08));
  };
  const stock=(bag,upgrades)=>Items.ids.filter(id=>prices[id]>0 && bag[id]>0);
  // The fewest notes and coins that pay out an amount.
  function change(amount) {
    const out=[];
    for(const value of [...noteValues,...coinValues]) while(amount>=value) { out.push(value); amount-=value; }
    return out;
  }
  // Priced against what the sea pays. The finds at the sixteen sonar returns are
  // worth about €24,000 at the best counter (a typical wreck €1,000–2,000) and
  // the orbital chart €18,000 more; an everyday find fetches €20–60, a rare one
  // €110–260, a great piece €530–860. Everyday and rare pieces come back to a
  // cleared site (salvage.js), the great ones never. So the first tier of a
  // fitting costs part of a dive, the second a wreck or two, and the last
  // several. A full refit (€27,000 with the satellite) is most of what the sea
  // holds, which is what makes losing the explorer hurt. tools/check-content.cjs
  // keeps these proportions when prices change.
  const upgrades=[
    {id:"armour",name:"Reinforced hull",short:"Hull",effect:"Hull damage taken",unit:"%",values:[100,75,55,40],prices:[400,1400,3600],
      text:"Doubled frames and an ice belt along the waterline. Blasts, rocks and rammings do less harm."},
    {id:"sonar",name:"Deep sonar array",short:"Sonar",effect:"Radar reach",unit:" tiles",values:[24,30,38,48],prices:[180,650,1900],
      text:"A bigger transducer on the mast. Sonar returns come in from further out."},
    {id:"tanks",name:"Reserve air tanks",short:"Air",effect:"Air at the seabed",unit:"s",values:[95,115,140,170],prices:[150,550,1600],
      text:"Extra cylinders in the sub’s belly. More time on the bottom before the reserve fires."},
    {id:"thrusters",name:"Trim thrusters",short:"Thrust",effect:"Sub speed",unit:"%",values:[100,110,122,136],prices:[200,700,2000],
      text:"Ducted side thrusters. The sub turns sharper and cruises faster."},
    {id:"lamps",name:"Floodlight bar",short:"Lights",effect:"Beam reach",unit:"%",values:[100,120,145,175],prices:[120,450,1400],
      text:"A brass lamp bar over the nose. The beam carries further into dark water."},
    {id:"arm",name:"Recovery arm servos",short:"Arm",effect:"Recovery time",unit:"s",values:[1.5,1.15,.85,.6],prices:[160,600,1700],
      text:"Quicker hydraulics. The arm reaches, grips and stows in less time."},
    {id:"plating",name:"Skid plating",short:"Plating",effect:"Air lost to a stone fall",unit:"s",values:[3,2,1,0],prices:[170,620,1800],
      text:"Steel plates under the sub. A loose stone costs less air, and finally none."},
    {id:"loupe",name:"Appraiser’s loupe",short:"Loupe",effect:"Sale prices",unit:"%",values:[100,108,116,124],prices:[300,1000,2800],
      text:"A jeweller’s loupe and a price book. Every dealer pays a little more for what you bring."}
  ];
  const upgradeById=Object.fromEntries(upgrades.map(u=>[u.id,u]));
  const level=(state,id)=>state.upgrades?.[id] ?? 0;
  const value=(state,id)=>upgradeById[id].values[level(state,id)];
  const cost=(state,id)=>upgradeById[id].prices[level(state,id)] ?? null;

  // ---- the yard's bills ------------------------------------------------------------------------
  // Plating, welding and paint by the percent of hull, a little dearer than an
  // everyday find. A captain short of money gets what they can pay for, and one
  // with nothing gets the hull patched to `patch` on the house.
  const repairRate=4, patch=30, rebuildPrice=2000;
  function repairQuote(hull,euros) {
    const now=Math.ceil(hull), missing=100-now;
    if(missing<=0) return null;
    if(euros>=missing*repairRate) return {to:100,cost:missing*repairRate,full:true};
    const afford=Math.floor(euros/repairRate);
    if(afford>0 && now+afford>patch) return {to:now+afford,cost:afford*repairRate,full:false};
    return now<patch?{to:patch,cost:0,full:false,free:true}:null;
  }
  // A replacement explorer: paid in full if the wallet allows, the rest owed to
  // Škver and taken from the next sales.
  function rebuildQuote(euros) {
    const paid=Math.min(euros,rebuildPrice);
    return {price:rebuildPrice,paid,owed:rebuildPrice-paid};
  }
  // Money from a sale goes to the yard first while anything is owed.
  function credit(state,amount) {
    state.euros+=amount;
    const repaid=Math.min(state.debt ?? 0,state.euros);
    state.euros-=repaid; state.debt=(state.debt ?? 0)-repaid;
    return repaid;
  }

  // ---- euro notes and coins, drawn as small textured pictures -------------------------------------
  const notes={
    5:{base:[142,150,142],mid:[170,178,168],ink:[88,98,92],glow:[205,214,198],name:"five"},
    10:{base:[188,84,80],mid:[214,116,108],ink:[122,44,48],glow:[240,168,152],name:"ten"},
    20:{base:[72,128,186],mid:[108,160,212],ink:[36,72,124],glow:[170,208,238],name:"twenty"},
    50:{base:[218,132,56],mid:[240,168,88],ink:[150,80,30],glow:[255,208,140],name:"fifty"},
    100:{base:[92,152,92],mid:[128,184,118],ink:[48,96,56],glow:[190,228,166],name:"hundred"},
    200:{base:[206,176,72],mid:[232,204,106],ink:[130,106,34],glow:[252,236,164],name:"two hundred"}
  };
  const digits={0:["111","101","101","101","111"],1:["010","110","010","010","111"],2:["111","001","111","100","111"],
    3:["111","001","111","001","111"],4:["101","101","111","001","001"],5:["111","100","111","001","111"],
    6:["111","100","111","101","111"],7:["111","001","010","010","010"],8:["111","101","111","101","111"],9:["111","101","111","001","111"]};
  const rgb=(c,k=1)=>`rgb(${c.map(v=>Math.max(0,Math.min(255,Math.round(v*k)))).join(",")})`;
  function numeral(g,text,x,y,size,color) {
    g.fillStyle=color;
    [...String(text)].forEach((ch,n)=>digits[ch].forEach((row,r)=>[...row].forEach((on,c)=>{
      if(on==="1") g.fillRect(x+(n*4+c)*size,y+r*size,size,size);
    })));
  }
  // A note is 64 × 34 logical pixels. Scale it with CSS using image-rendering: pixelated.
  function drawNote(canvas,denomination,seed=0) {
    const p=notes[denomination] ?? notes[5], W=64, H=34, g=canvas.getContext("2d",{willReadFrequently:true});
    canvas.width=W; canvas.height=H;
    g.clearRect(0,0,W,H);
    // Paper: a wash from the base to the mid tone, grained with fibres.
    for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
      const t=(x/W*.6+y/H*.4), n=noise(x+seed*13,y,41), f=noise(x>>1,y+seed,42);
      g.fillStyle=rgb(t<.5?p.base:p.mid,.9+n*.18+(f>.86?.08:0));
      g.fillRect(x,y,1,1);
    }
    // Guilloche: crossing rosettes behind the artwork.
    g.lineWidth=.55; g.strokeStyle=rgb(p.glow)+"";
    g.globalAlpha=.32;
    for(const [cx,cy] of [[15,17],[49,17]]) for(let k=0;k<5;k++) {
      g.beginPath();
      for(let i=0;i<=48;i++) {
        const a=i/48*TAU, r=5+k*2.2+Math.sin(a*(5+k))*1.7;
        const x=cx+Math.cos(a)*r*1.35, y=cy+Math.sin(a)*r;
        i?g.lineTo(x,y):g.moveTo(x,y);
      }
      g.stroke();
    }
    g.globalAlpha=1;
    // Border, with a dotted inner rule.
    g.fillStyle=rgb(p.ink,1);
    g.fillRect(0,0,W,1); g.fillRect(0,H-1,W,1); g.fillRect(0,0,1,H); g.fillRect(W-1,0,1,H);
    g.fillStyle=rgb(p.glow,.95);
    for(let x=3;x<W-3;x+=2) { g.fillRect(x,2,1,1); g.fillRect(x,H-3,1,1); }
    for(let y=3;y<H-3;y+=2) { g.fillRect(2,y,1,1); g.fillRect(W-3,y,1,1); }
    // Window and arch: the architecture on every note.
    const ax=24, ay=22;
    g.fillStyle=rgb(p.ink,.9); g.fillRect(ax-9,ay-10,18,15);
    g.fillStyle=rgb(p.glow,.9);
    for(let i=0;i<3;i++) { g.fillRect(ax-7+i*5,ay-8,3,11); }
    g.fillStyle=rgb(p.ink,1);
    for(let i=0;i<3;i++) { g.fillRect(ax-6+i*5,ay-9,1,1); g.fillRect(ax-7+i*5,ay-8,3,1); }
    g.fillStyle=rgb(p.ink,1); g.fillRect(ax-11,ay+5,22,1); g.fillRect(ax-9,ay+3,18,1);
    // The bridge across the bottom.
    g.fillStyle=rgb(p.ink,.85);
    for(let i=0;i<4;i++) { g.fillRect(8+i*8,27,6,1); g.fillRect(9+i*8,28,4,1); g.fillRect(10+i*8,29,2,1); }
    // Denomination, large and small.
    const text=String(denomination), s=text.length>2?2:3, width=text.length*4*s-s, left=54-width;
    numeral(g,text,left+1,10,s,rgb(p.ink,.45));
    numeral(g,text,left,9,s,rgb(p.glow,1));
    numeral(g,text,5,4,1,rgb(p.ink,1)); numeral(g,text,50-text.length*4,H-8,1,rgb(p.ink,1));
    // Hologram strip and a seed-based serial.
    for(let y=3;y<H-3;y++) {
      const h=Math.sin(y*.55+seed)*.5+.5;
      g.fillStyle=`rgb(${Math.round(170+h*70)},${Math.round(200+(1-h)*50)},${Math.round(220+h*30)})`;
      g.fillRect(56,y,2,1);
    }
    g.fillStyle=rgb(p.ink,1);
    for(let i=0;i<8;i++) if(noise(i,seed,43)>.35) g.fillRect(38+i*2,H-7,1,2);
    // A pale foil highlight across the top corner.
    const shine=g.createLinearGradient(0,0,W*.7,H);
    shine.addColorStop(0,"#ffffff44"); shine.addColorStop(.25,"#ffffff00");
    g.fillStyle=shine; g.fillRect(1,1,W-2,H-2);
  }
  function drawCoin(canvas,value,seed=0) {
    const two=value===2, size=18, g=canvas.getContext("2d",{willReadFrequently:true});
    canvas.width=canvas.height=size; g.clearRect(0,0,size,size);
    const outer=two?[210,208,196]:[218,176,78], inner=two?[220,176,76]:[210,208,196];
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const dx=x-size/2+.5, dy=y-size/2+.5, r=Math.hypot(dx,dy);
      if(r>size/2) continue;
      const ring=r>size/2-3.4, base=ring===two?inner:outer, light=1.08-(dx+dy)/size*.22+(noise(x,y,seed+44)-.5)*.14;
      g.fillStyle=rgb(base,r>size/2-1.1?.62:light);
      g.fillRect(x,y,1,1);
    }
    numeral(g,value,size/2-2,size/2-3,1,rgb(two?[130,98,40]:[110,106,96],1));
    g.fillStyle="#ffffff88"; g.fillRect(4,4,3,1); g.fillRect(4,5,1,2);
  }
  // ---- small pixel pictures for each upgrade, built like the finds' icons (see items.js) ------------
  const upgradeTones={
    armour:{a:"#f2f5f6",b:"#c3ccd2",c:"#8d99a3",d:"#5d6a76",e:"#323c46",g:"#d8503e",o:"#0e141a"},
    sonar:{a:"#d8fff0",b:"#8fe0c4",c:"#4fae98",d:"#2c7068",e:"#16403f",g:"#ffd86c",o:"#0b1f22"},
    tanks:{a:"#e6f1f6",b:"#a9c4d4",c:"#6f93aa",d:"#46667d",e:"#27384a",g:"#e8b04a",o:"#0b1620"},
    thrusters:{a:"#f4f0e2",b:"#cfc7a8",c:"#9b9374",d:"#6a644e",e:"#38342a",g:"#7fd8f0",o:"#14120c"},
    lamps:{a:"#fff8d0",b:"#f6d56a",c:"#c99a3a",d:"#8a6424",e:"#4a3412",g:"#fff0a0",o:"#241808"},
    arm:{a:"#fff0c4",b:"#e8bc5c",c:"#c08a34",d:"#80561e",e:"#3e280e",g:"#f4f0e2",o:"#1e1206"},
    plating:{a:"#eef1f2",b:"#b9c3c8",c:"#8693a0",d:"#586674",e:"#323d4a",g:"#e8b04a",o:"#10171e"},
    loupe:{a:"#fff7d6",b:"#e6c36a",c:"#b98f3c",d:"#7c5a22",e:"#3e2a0e",g:"#9fe0f0",o:"#1c1206"}
  };
  const upgradeDrawers={
    armour(g,S) {
      // A hull in section: the red bottom, a doubled frame and the riveted ice belt.
      for(let y=2;y<15;y++) {
        const half=y<9?6:Math.max(2,6-Math.round((y-8)*.8));
        for(let x=8-half;x<8+half;x++) S.put(x,y,y>=11?"g":x<8-half+2?"b":x>=8+half-2?"d":"c");
      }
      S.rect(2,2,12,1,"a"); S.rect(1,5,14,2,"d"); S.rect(1,5,14,1,"b");
      for(const x of [2,5,8,11,14]) S.put(x,6,"a");
      S.line(8,3,8,13,"e"); S.rect(4,8,8,1,"e");
    },
    sonar(g,S) {
      S.rect(7,9,2,6,"c"); S.rect(7,9,1,6,"b"); S.rect(4,14,8,2,"d"); S.rect(4,14,8,1,"c");
      S.blob(7,6,5.8,3.4,"abbcd"); S.blob(7,6.6,4.2,2,"eeed");
      S.line(7,6,7,1,"c"); S.put(7,0,"g"); S.put(6,1,"g"); S.put(8,1,"g");
      for(const [x,y] of [[12,3],[13,2],[13,4],[14,1],[15,3],[14,5]]) S.put(x,y,"g");
    },
    tanks(g,S) {
      for(const x0 of [1,9]) {
        for(let x=0;x<6;x++) for(let y=4;y<15;y++) S.put(x0+x,y,"abbcdd"[x]);
        S.blob(x0+3,4.4,3,1.6,"abbc"); S.blob(x0+3,14.4,3,1.2,"dddd");
        S.rect(x0+2,1,2,3,"d"); S.put(x0+2,1,"c"); S.rect(x0+1,2,4,1,"e");
        for(const y of [7,11]) S.rect(x0,y,6,1,"e");
        S.rect(x0,9,6,1,"g");
      }
      S.line(5,2,9,2,"e");
    },
    thrusters(g,S) {
      S.blob(9,8,5.8,5.8,"abbcdd"); S.blob(9,8,3.7,3.7,"eeee");
      for(const [x,y] of [[9,5],[12,9],[7,11]]) S.line(9,8,x,y,"c");
      S.line(9,8,12,6,"c"); S.line(9,8,6,9,"c"); S.rect(8,7,2,2,"a");
      for(const [x,y,l] of [[0,5,4],[0,8,5],[1,11,3]]) S.line(x,y,x+l,y,"g");
    },
    lamps(g,S) {
      S.rect(1,2,14,3,"c"); S.rect(1,2,14,1,"b"); S.rect(1,4,14,1,"d");
      for(const x of [3,7,11]) { S.blob(x+1,5,1.9,1.4,"aab"); }
      for(let y=7;y<16;y++) { const half=Math.floor((y-6)*.8); for(const cx of [4,8,12]) for(let x=cx-half;x<=cx+half;x++) if((x+y)%2===0) S.put(x,y,y<11?"g":"a"); }
      S.put(0,3,"e"); S.put(15,3,"e");
    },
    arm(g,S) {
      S.rect(0,12,6,4,"d"); S.rect(0,12,6,1,"c"); S.rect(1,11,4,1,"e");
      for(let o=0;o<3;o++) S.line(3+o-1,11,7+o-1,5,o===1?"b":"c");
      S.blob(7,5,2.1,2.1,"aabc");
      for(let o=0;o<3;o++) S.line(8,4+o,12,7+o,o===1?"b":"c");
      S.blob(12,8,1.6,1.6,"abc");
      S.line(12,8,15,5,"b"); S.line(12,9,15,12,"b"); S.put(15,5,"g"); S.put(15,12,"g");
    },
    plating(g,S) {
      S.rect(1,2,14,12,"c"); S.rect(1,2,14,2,"a"); S.rect(1,2,2,12,"b"); S.rect(1,12,14,2,"d"); S.rect(13,2,2,12,"d");
      S.rect(3,4,10,8,"b"); S.rect(3,4,10,1,"a"); S.rect(3,11,10,1,"d");
      for(const [x,y] of [[2,3],[13,3],[2,12],[13,12]]) S.put(x,y,"e");
      for(const [x,y] of [[5,6],[10,6],[5,9],[10,9]]) { S.put(x,y,"a"); S.put(x+1,y+1,"e"); }
      S.line(4,8,11,8,"g");
    },
    loupe(g,S) {
      S.blob(6,6,5.2,5.2,"aabccdd"); S.blob(6,6,3.8,3.8,"gggg");
      S.put(4,4,"a"); S.put(5,4,"a"); S.put(4,5,"a");
      S.line(8,8,9,9,"g"); S.put(7,7,"a");
      for(let o=0;o<3;o++) S.line(10,10+o-1,14,14+o-1,o===1?"b":"d");
      S.rect(12,13,3,3,"e"); S.put(13,14,"c");
    }
  };
  function drawUpgradeIcon(canvas,id) {
    const grid=Array.from({length:16},()=>Array(16).fill("."));
    const S={
      put:(x,y,c)=>{ if(x>=0 && x<16 && y>=0 && y<16) grid[y][x]=c; },
      rect:(x,y,w,h,c)=>{ for(let j=0;j<h;j++) for(let i=0;i<w;i++) S.put(x+i,y+j,c); },
      line:(x0,y0,x1,y1,c)=>{ const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1; for(let i=0;i<=n;i++) S.put(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),c); },
      blob:(cx,cy,rx,ry,ramp)=>{
        for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
          const dx=(x+.5-cx)/rx, dy=(y+.5-cy)/ry, r=dx*dx+dy*dy;
          if(r>1) continue;
          S.put(x,y,ramp[Math.floor(Math.max(0,Math.min(.999,.5+(dx+dy)*.38+(r>.62?.1:-.04)))*ramp.length)]);
        }
      }
    };
    upgradeDrawers[id](grid,S);
    const tones=upgradeTones[id], g=canvas.getContext("2d",{willReadFrequently:true});
    canvas.width=canvas.height=16; g.clearRect(0,0,16,16);
    const filled=(x,y)=>(grid[y]?.[x] ?? ".")!==".";
    for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
      let c=grid[y][x];
      if(c===".") { if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>filled(x+dx,y+dy))) continue; c="o"; }
      g.fillStyle=tones[c] ?? "#fff"; g.fillRect(x,y,1,1);
    }
  }
  function draw(canvas,value,seed) { return value>=5?drawNote(canvas,value,seed):drawCoin(canvas,value,seed); }
  return {drawUpgradeIcon,prices,dealers,rate,stock,change,upgrades,upgradeById,level,value,cost,notes,drawNote,drawCoin,draw,noteValues,
    repairRate,patch,rebuildPrice,repairQuote,rebuildQuote,credit};
})();
