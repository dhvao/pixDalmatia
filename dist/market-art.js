"use strict";

// The two dealers: their figures in the world and their pixel portraits for the sale dialogue.
const MarketArt=(()=>{
  const {noise}=World, TAU=Math.PI*2;
  const shape=(g,color,points)=>{
    g.beginPath(); points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath();
    g.fillStyle=color; g.fill();
  };
  const fill=(g,x,y,w,h,color)=>{ g.fillStyle=color; g.fillRect(x,y,w,h); };
  const grain=(g,x,y,w,h,seed,colors,count)=>{
    for(let i=0;i<count;i++) fill(g,x+Math.floor(noise(i,seed)*w),y+Math.floor(noise(i,seed+7)*h),1+i%3,1,colors[i%colors.length]);
  };

  // ---- quest signs: a signpost with a hanging banner and a floating gold marker, one per dealer --------------
  // They stand where the people used to, so nobody has to be drawn in the street.
  const signs={
    ana:{cloth:[196,48,52],trim:[250,226,150],prop:"crate"},
    mate:{cloth:[44,104,152],trim:[240,240,226],prop:"table"},
    mirko:{cloth:[128,30,48],trim:[222,176,78],prop:"plinth"}
  };
  function sign(actor,time) {
    const m=[], {x,y}=actor, kind=actor.vendor ?? "mate", look=signs[kind];
    const box=(dx,dy,z,l,w,h,color,angle=0)=>World.box(m,x+dx,y+dy,z,l,w,h,Works.mat(color),1,angle);
    const wood=[112,76,46], woodDark=[74,50,32], iron=[58,60,64], gold=[246,206,84];
    // The post, its stone foot and a crossbar with a pointed cap.
    box(0,0,0,.52,.52,.12,[150,140,122]);
    box(0,0,.12,.14,.14,1.78,wood);
    box(0,0,1.9,.2,.2,.08,woodDark);
    box(0,0,1.62,.98,.1,.1,woodDark);
    // The banner hangs from the crossbar on two cords and sways a little.
    const sway=Math.sin(time*1.4)*.025;
    for(const dx of [-.34,.34]) box(dx,.02,1.28,.02,.02,.34,iron);
    box(sway,.04,.74,.82,.07,.58,look.trim);
    box(sway,.08,.78,.74,.05,.5,look.cloth);
    box(sway,.115,.98,.46,.03,.1,look.trim);
    box(sway,.115,.84,.34,.03,.07,look.trim);
    // A small prop at the foot says who it is: produce, an espresso table or an auction plinth.
    if(look.prop==="crate") {
      box(.52,.12,0,.5,.4,.26,[160,112,64]); box(.52,.12,.26,.44,.34,.04,[132,92,50]);
      for(const [dx,dy,c] of [[.4,.02,[212,52,38]],[.54,.02,[244,206,60]],[.42,.18,[244,206,60]],[.58,.2,[128,184,92]]]) box(dx,dy,.3,.13,.13,.13,c);
    } else if(look.prop==="table") {
      World.lathe(m,x+.55,y+.12,0,[[0,.04],[.5,.04],[.52,.26]],10,Works.mat(woodDark));
      box(.5,.07,.52,.1,.1,.08,[246,240,226]); box(.52,.09,.6,.06,.06,.02,[88,52,25]);
    } else {
      box(.5,.1,0,.34,.34,.5,[232,226,210]); box(.46,.06,.5,.42,.42,.05,gold);
      World.lathe(m,x+.67,y+.27,.55,[[0,.08],[.1,.12],[.2,.03]],8,Works.mat([200,154,72]));
    }
    // The gold quest marker, an octahedron, turning and bobbing above the post.
    const bob=Math.sin(time*2.2)*.07;
    World.lathe(m,x,y,2.15+bob,[[0,.001],[.15,.17],[.3,.001]],4,Works.mat(gold),time*1.3);
    World.lathe(m,x,y,2.15+bob+.03,[[0,.001],[.08,.09],[.16,.001]],4,Works.mat([255,246,200]),time*1.3);
    return m;
  }

  // ---- portraits ----------------------------------------------------------------------------------------
  const oval=(g,x,y,rx,ry,color)=>{ g.beginPath(); g.ellipse(x,y,rx,ry,0,0,TAU); g.fillStyle=color; g.fill(); };
  function portraitAna(canvas) {
    const g=canvas.getContext("2d",{willReadFrequently:true});
    // Pazar behind her: the old stone of the Silver Gate, and a gap of bright sky.
    fill(g,0,0,184,116,"#e8d3a0");
    fill(g,0,0,184,40,"#f1e4be");
    for(let r=0;r<6;r++) for(let c=0;c<9;c++) {
      const x=c*22+(r%2?-11:0), y=4+r*9;
      fill(g,x,y,21,8,(c+r)%3?"#d9c08a":"#cfb57d"); fill(g,x,y+8,21,1,"#b39a68"); fill(g,x+20,y,1,8,"#b39a68");
    }
    shape(g,"#3b4a54",[[0,70],[0,20],[8,8],[22,2],[38,6],[48,18],[50,70]]);
    shape(g,"#566a70",[[4,70],[4,22],[11,12],[22,7],[34,10],[43,20],[45,70]]);
    shape(g,"#8fb0b4",[[10,70],[10,26],[17,17],[24,14],[31,17],[37,26],[38,70]]);
    // Striped awning with a scalloped edge and its shadow.
    for(let i=0;i<14;i++) { fill(g,i*14,0,14,16,i%2?"#f7ecd3":"#c4443c"); fill(g,i*14,0,14,4,i%2?"#e4d6b6":"#a43631"); }
    for(let i=0;i<14;i++) { shape(g,i%2?"#f7ecd3":"#c4443c",[[i*14,16],[i*14+14,16],[i*14+7,24]]); shape(g,"#00000026",[[i*14,24],[i*14+14,24],[i*14+7,32]]); }
    // Shelf with jars of honey, peppers and olives; a brass scale hanging from the beam.
    fill(g,56,40,128,3,"#6e4a2c"); fill(g,56,43,128,2,"#4a2f1b");
    for(let i=0;i<9;i++) { const x=60+i*14, c=["#e2a233","#c0452e","#7e8a3a"][i%3];
      fill(g,x,28,9,12,c); fill(g,x+1,28,3,12,"#ffffff40"); fill(g,x,26,9,3,"#d8c79a"); }
    fill(g,150,0,2,36,"#5e4a2e"); fill(g,134,34,34,2,"#c9a24a"); shape(g,"#d9b45a",[[130,38],[146,38],[138,44]]); shape(g,"#d9b45a",[[156,38],[172,38],[164,44]]);
    // The plank counter and crates in front.
    shape(g,"#8a5e36",[[0,86],[184,82],[184,116],[0,116]]);
    for(let i=0;i<6;i++) fill(g,0,88+i*5,184,1,"#6a4626");
    fill(g,0,84,184,4,"#c79555"); fill(g,0,84,184,1,"#e6bb7c");
    const crate=(x,y,w,color,hi)=>{
      shape(g,"#a8763f",[[x,y],[x+w,y],[x+w+2,y+17],[x-2,y+17]]); fill(g,x-2,y+8,w+4,1,"#6e4a24"); fill(g,x,y,w,2,"#c99660");
      for(let k=0;k<4;k++) for(let j=0;j<2;j++) { oval(g,x+6+k*(w-10)/3,y-1-j*5,5,4.6,color); oval(g,x+4.5+k*(w-10)/3,y-2.6-j*5,1.7,1.3,hi); }
    };
    crate(4,76,40,"#d23a2b","#ff9c86");
    crate(56,78,30,"#f0c93a","#fff1a0");
    crate(138,76,40,"#6fb04c","#c8ee9c");
    // Baba Ana: olive cardigan, white apron, soft shoulders.
    shape(g,"#4d6f4c",[[44,116],[48,92],[64,78],[84,72],[108,74],[124,80],[136,96],[140,116]]);
    shape(g,"#6c9366",[[50,116],[54,94],[66,82],[84,77],[88,116]]);
    for(let i=0;i<46;i++) fill(g,52+Math.floor(noise(i,3)*80),80+Math.floor(noise(i,4)*36),2,1,"#3f5e3e");
    shape(g,"#fbf3dc",[[66,116],[68,96],[82,88],[102,88],[116,96],[118,116]]);
    shape(g,"#e6d7b4",[[68,116],[70,98],[78,92],[78,116]]);
    fill(g,66,112,52,4,"#e0953c");
    fill(g,82,84,18,6,"#d8a074");
    // Her head: scarf over silver hair, round warm face with smile lines.
    shape(g,"#b3363a",[[60,60],[62,38],[74,24],[92,18],[110,24],[120,38],[122,60],[116,70],[66,70]]);
    shape(g,"#d24a48",[[66,52],[68,36],[80,26],[94,22],[104,28],[96,36],[78,42],[70,56]]);
    shape(g,"#8e282e",[[108,32],[120,42],[122,60],[114,64],[116,44]]);
    for(let i=0;i<20;i++) { const x=66+Math.floor(noise(i,8)*52), y=24+Math.floor(noise(i,9)*40); fill(g,x,y,2,2,"#ffe9a4"); fill(g,x+1,y-1,1,1,"#ffe9a4"); fill(g,x+1,y+2,1,1,"#ffe9a4"); }
    shape(g,"#c5c0b6",[[70,44],[76,40],[78,50],[72,54]]); shape(g,"#c5c0b6",[[108,42],[114,46],[112,56],[106,50]]);
    shape(g,"#cf9468",[[70,46],[80,38],[98,36],[110,44],[112,60],[106,74],[94,82],[82,80],[72,68]]);
    shape(g,"#eab98a",[[75,48],[84,41],[98,40],[106,48],[107,62],[101,74],[92,78],[84,75],[77,64]]);
    shape(g,"#f6cf9f",[[82,46],[92,43],[100,48],[88,52]]);
    oval(g,80,64,5,4,"#e79a82"); oval(g,102,64,5,4,"#e79a82");
    // Eyes (kind, crinkled), brows, nose, smile and a gold earring.
    for(const x of [82,98]) {
      fill(g,x,56,8,3,"#fff8ea"); fill(g,x+2,56,4,3,"#5a3a2a"); fill(g,x+3,56,2,2,"#1e1410"); fill(g,x+1,56,1,1,"#ffffff");
      fill(g,x-1,53,10,1,"#7c6a60"); fill(g,x,52,8,1,"#9a8a7e"); fill(g,x-2,58,2,1,"#c28a68"); fill(g,x+8,58,2,1,"#c28a68");
    }
    fill(g,91,56,3,9,"#d49a72"); fill(g,90,65,5,2,"#c98a66"); fill(g,89,66,2,1,"#a8664c"); fill(g,93,66,2,1,"#a8664c");
    shape(g,"#b9474b",[[84,70],[91,73],[98,70],[96,74],[91,77],[86,74]]);
    shape(g,"#e0807a",[[86,71],[91,73],[96,71],[91,74]]);
    fill(g,82,68,2,3,"#c28a68"); fill(g,99,68,2,3,"#c28a68"); fill(g,81,66,1,2,"#c9966f"); fill(g,101,66,1,2,"#c9966f");
    fill(g,111,60,3,6,"#cf9468"); oval(g,113,68,2,2,"#f0c85c");
    fill(g,69,60,3,6,"#cf9468"); oval(g,70,68,2,2,"#f0c85c");
    // A lemon held out for you to smell, in a work-worn hand.
    shape(g,"#c88e64",[[128,98],[138,90],[150,92],[154,100],[146,108],[134,108]]);
    shape(g,"#e3ae82",[[132,98],[140,92],[148,94],[148,100],[140,104]]);
    for(let k=0;k<3;k++) fill(g,139+k*4,89,3,5,"#d79c72");
    oval(g,146,84,11,9,"#f3d03a"); oval(g,143,81,5,3,"#fff09a"); fill(g,155,84,4,3,"#d8b324"); fill(g,134,84,3,2,"#d8b324");
    shape(g,"#5a8f4a",[[145,74],[152,70],[154,76],[148,78]]);
    // Warm light from the left, and a soft dark vignette so she stands out.
    const warm=g.createLinearGradient(0,0,184,116);
    warm.addColorStop(0,"#ffe9a01c"); warm.addColorStop(1,"#3a1a0a30");
    g.fillStyle=warm; g.fillRect(0,0,184,116);
  }
  function portraitMirko(canvas) {
    const g=canvas.getContext("2d",{willReadFrequently:true});
    const poly=(color,points)=>shape(g,color,points);
    // The auction hall: wine-red wall, gilded frames, heavy curtains and a chandelier.
    fill(g,0,0,184,116,"#3a1020");
    const wall=g.createLinearGradient(0,0,0,116); wall.addColorStop(0,"#5e1a2c"); wall.addColorStop(1,"#2a0a16");
    g.fillStyle=wall; g.fillRect(0,0,184,116);
    for(let i=0;i<23;i++) fill(g,i*8,0,1,90,"#00000022");
    poly("#4a1626",[[50,8],[134,8],[134,96],[50,96]]);
    for(let i=0;i<5;i++) { fill(g,54+i*16,12,12,80,"#5a1c30"); fill(g,54+i*16,12,12,2,"#7a2a40"); fill(g,54+i*16,90,12,2,"#3a1020"); }
    fill(g,50,8,84,2,"#e2bd62");
    for(const x of [50,128]) { fill(g,x,32,6,3,"#d8b25e"); fill(g,x+2,22,2,10,"#d8b25e"); oval(g,x+3,19,3,4,"#fff0b0"); }
    // Heavy velvet curtains with gold tassels.
    poly("#7a1630",[[0,0],[40,0],[34,116],[0,116]]); poly("#a02242",[[0,0],[22,0],[18,116],[0,116]]);
    poly("#7a1630",[[184,0],[146,0],[152,116],[184,116]]); poly("#a02242",[[184,0],[164,0],[168,116],[184,116]]);
    for(let i=0;i<6;i++) { fill(g,4+i*6,0,1,116,"#00000030"); fill(g,150+i*6,0,1,116,"#00000030"); }
    fill(g,0,0,184,5,"#e2bd62"); fill(g,0,5,184,2,"#8a6a28");
    for(const x of [38,146]) { fill(g,x,38,2,22,"#d8b25e"); oval(g,x+1,63,3,4,"#e8c46c"); }
    // Chandelier glow and sparkle.
    const glow=g.createRadialGradient(92,8,2,92,8,80); glow.addColorStop(0,"#fff2b866"); glow.addColorStop(1,"#fff2b800");
    g.fillStyle=glow; g.fillRect(0,0,184,116);
    for(let i=0;i<14;i++) fill(g,40+Math.floor(noise(i,3)*104),Math.floor(noise(i,4)*34),1+i%2,1+i%2,"#fff4c8");
    // Bidders in silhouette, a few paddles raised.
    for(const [x,y,tone] of [[8,100,"#1a0912"],[26,106,"#240e1a"],[160,102,"#1a0912"],[176,108,"#240e1a"],[142,110,"#2a1020"]]) {
      oval(g,x,y-8,7,8,tone); poly(tone,[[x-13,y+16],[x-11,y+2],[x+11,y+2],[x+13,y+16]]);
    }
    poly("#f8f2de",[[154,70],[170,68],[171,84],[155,86]]); fill(g,162,86,2,14,"#6a4a2a"); fill(g,159,72,8,2,"#8d2a36"); fill(g,162,75,2,7,"#8d2a36");
    poly("#f8f2de",[[8,58],[22,60],[21,74],[7,72]]); fill(g,14,74,2,14,"#6a4a2a"); fill(g,12,62,6,2,"#8d2a36");
    // The lectern, in walnut and gilt.
    poly("#6a4026",[[48,116],[52,100],[140,98],[146,116]]); fill(g,50,98,92,3,"#e2bd62"); fill(g,50,101,92,1,"#8a6a28");
    for(let i=0;i<9;i++) fill(g,56+i*10,104,1,12,"#00000030");
    // ---- Mirko. Jacket and shoulders, navy with pinstripes.
    poly("#1a2548",[[34,116],[40,98],[58,88],[80,84],[92,96],[104,84],[126,88],[144,98],[150,116]]);
    poly("#27366a",[[40,98],[58,88],[70,86],[62,116],[34,116]]);
    for(let i=0;i<22;i++) fill(g,40+i*5,92+Math.floor(i%3),1,24,"#8aa0d822");
    // Burgundy waistcoat, shirt and gold tie.
    poly("#7a1a2e",[[78,94],[92,98],[106,94],[110,116],[74,116]]);
    for(const y of [100,106,112]) oval(g,92,y,1.4,1.4,"#f0cc6a");
    poly("#f6f2ea",[[80,84],[92,96],[104,84],[104,92],[92,100],[80,92]]);
    poly("#e8c05a",[[88,92],[96,92],[97,99],[87,99]]); poly("#c89a38",[[87,99],[97,99],[100,116],[84,116]]); fill(g,91,100,2,16,"#f6dc8a");
    poly("#1f2d5c",[[80,84],[90,96],[82,116],[66,116],[66,98],[72,88]]);
    poly("#1f2d5c",[[104,84],[94,96],[102,116],[118,116],[118,98],[112,88]]);
    fill(g,80,84,1,12,"#5a74c0"); fill(g,104,84,1,12,"#5a74c0");
    oval(g,75,103,3.4,3.4,"#d4283c"); oval(g,74,102,1.4,1.4,"#ff8a96"); fill(g,76,106,1,4,"#3e8a4a");
    poly("#fbf6ea",[[118,100],[128,97],[129,102],[120,104]]); poly("#e2d9bc",[[120,102],[128,99],[129,102]]);
    g.strokeStyle="#f0cc6a"; g.lineWidth=1; g.beginPath(); g.moveTo(92,102); g.quadraticCurveTo(80,112,70,108); g.stroke();
    oval(g,70,108,2.2,2.2,"#f0cc6a");
    // The raised gavel arm.
    poly("#1a2548",[[120,92],[132,84],[146,60],[138,54],[126,74],[116,84]]);
    poly("#27366a",[[134,82],[146,60],[142,58],[130,78]]);
    poly("#fbf6ea",[[138,56],[148,60],[146,66],[137,62]]); oval(g,142,62,1.2,1.2,"#f0cc6a");
    poly("#cf9468",[[138,44],[150,44],[152,56],[140,58]]); poly("#e6b588",[[140,46],[148,46],[149,54],[141,55]]);
    fill(g,148,48,5,3,"#cf9468"); fill(g,150,43,4,5,"#cf9468");
    fill(g,150,18,3,28,"#8a5a30"); fill(g,150,18,1,28,"#c08850");
    poly("#7a4a28",[[138,10],[166,14],[164,24],[136,20]]); poly("#a8703a",[[138,10],[166,14],[165,17],[137,13]]);
    fill(g,141,13,3,9,"#e8c46c"); fill(g,160,16,3,9,"#e8c46c");
    g.strokeStyle="#ffffff66"; g.lineWidth=1;
    for(const r of [10,15]) { g.beginPath(); g.arc(152,26,r,3.6,5.2); g.stroke(); }
    // Neck, face and ears: a strong jaw, warm skin, smoothly shaded.
    poly("#b27650",[[84,76],[100,76],[102,90],[82,90]]);
    poly("#c8895c",[[67,44],[70,42],[71,58],[68,60]]); poly("#c8895c",[[115,42],[118,44],[117,60],[114,58]]);
    poly("#dba577",[[71,40],[83,31],[101,31],[113,40],[115,56],[109,70],[99,79],[91,81],[81,78],[73,67]]);
    poly("#efc196",[[77,42],[86,34],[100,34],[109,42],[110,56],[104,68],[94,75],[86,73],[79,62]]);
    poly("#f8d7ae",[[84,40],[93,36],[102,40],[93,44]]);
    poly("#bd8559",[[108,44],[113,42],[115,56],[109,70],[101,78],[105,66],[109,54]]);
    poly("#c8895c",[[73,56],[77,62],[80,72],[75,66]]);
    oval(g,79,62,4,3,"#e8a07c66"); oval(g,105,62,4,3,"#e8a07c66");
    // Hair: swept back with glossy strands, silver only at the temples.
    poly("#1b1420",[[67,44],[68,28],[78,17],[96,13],[112,19],[119,32],[118,46],[113,38],[105,31],[93,29],[81,32],[73,41]]);
    poly("#3a2f48",[[76,25],[88,18],[104,18],[112,24],[100,22],[86,24]]);
    for(const [x0,x1] of [[78,96],[84,104],[90,110]]) { g.strokeStyle="#4e4260"; g.lineWidth=1; g.beginPath(); g.moveTo(x0,28); g.quadraticCurveTo((x0+x1)/2,16,x1,26); g.stroke(); }
    fill(g,68,40,2,8,"#b9bccb"); fill(g,70,38,1,6,"#d6d9e4"); fill(g,115,38,2,8,"#b9bccb"); fill(g,114,38,1,6,"#d6d9e4");
    // Brows, kind and a little amused. Thin round gold glasses.
    poly("#2a1c18",[[78,46],[90,43],[91,45],[79,48]]); poly("#2a1c18",[[95,43],[107,41],[108,44],[96,46]]);
    for(const [x,y] of [[84,52],[102,51]]) {
      oval(g,x,y,6.4,5.8,"#e6f4fa26");
      oval(g,x,y,3.2,2.2,"#fffaf0"); oval(g,x,y,1.8,1.8,"#3a281c"); fill(g,x-1,y-1,1,1,"#ffffff");
      g.strokeStyle="#e8c05a"; g.lineWidth=1; g.beginPath(); g.arc(x,y,6.4,0,TAU); g.stroke();
      fill(g,x-4,y-4,2,1,"#ffffffcc");
    }
    fill(g,90,51,6,1,"#e8c05a");
    // Nose, tidy moustache and a warm closed smile.
    poly("#d9a276",[[92,54],[95,54],[96,64],[90,64]]); fill(g,95,56,2,8,"#bd8559"); fill(g,90,64,6,2,"#a8704c"); fill(g,89,65,2,1,"#7a4a32"); fill(g,94,65,2,1,"#7a4a32");
    poly("#1f1618",[[81,67],[88,63],[93,65],[98,63],[105,67],[103,70],[97,67],[93,68],[89,67],[83,70]]);
    poly("#b0645e",[[86,72],[93,74],[100,72],[102,70],[98,75],[93,77],[88,75]]);
    fill(g,83,70,2,3,"#c48a62"); fill(g,101,70,2,3,"#c48a62"); fill(g,92,80,3,1,"#bd8559");
    // Rim light from the chandelier on his right side, gold edging on the suit.
    g.fillStyle="#fff0b055"; g.fillRect(114,40,2,28);
    g.fillStyle="#f6dc8a66"; g.fillRect(142,98,1,18);
    // Soft vignette to pull the eye to him.
    const vig=g.createRadialGradient(92,56,30,92,56,110); vig.addColorStop(0,"#00000000"); vig.addColorStop(1,"#00000044");
    g.fillStyle=vig; g.fillRect(0,0,184,116);
  }
  function portrait(canvas,id) { return id==="mirko"?portraitMirko(canvas):portraitAna(canvas); }
  return {sign,portrait};
})();
