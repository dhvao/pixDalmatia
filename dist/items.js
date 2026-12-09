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
    tnt:{
      name:"TNT",
      description:"Three sticks of dynamite and a five-second fuse. Press T to drop one at your feet, then walk away. Refill at the crates in Brodosplit and the Sv. Kajo cement works.",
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
    },
    note50:{
      name:"50 kn",
      description:"",
      icon:[],
      ground(mesh,x,y) {
        World.box(mesh,x,y,.035,.62,.34,.04,material([28,29,37]),1,.08);
        World.box(mesh,x-.012,y,.055,.59,.32,.035,material([220,216,204]),1,.2);
        World.box(mesh,x,y,.078,.56,.29,.018,material([118,133,157]),1,.32);
        World.box(mesh,x-.15,y,.089,.14,.25,.006,material([219,219,219]),1,.34);
        World.box(mesh,x+.16,y,.089,.035,.25,.006,material([47,65,91]),1,.35);
        World.box(mesh,x-.17,y-.075,.09,.13,.025,.006,material([57,75,103]),1,.35);
        World.box(mesh,x+.055,y+.015,.09,.15,.16,.006,material([183,185,190]),1,.35);
        World.box(mesh,x+.055,y+.035,.094,.065,.012,.004,material([76,91,113]),1,.36);
      }
    },
    note100:{
      name:"100 kn",
      description:"",
      icon:[],
      ground(mesh,x,y) {
        World.box(mesh,x,y,.035,.62,.34,.04,material([34,29,31]),1,.08);
        World.box(mesh,x+.012,y,.055,.59,.32,.035,material([222,211,190]),1,.2);
        World.box(mesh,x,y,.078,.56,.29,.018,material([214,151,100]),1,.32);
        World.box(mesh,x-.15,y,.089,.14,.25,.006,material([235,222,198]),1,.34);
        World.box(mesh,x+.16,y,.089,.035,.25,.006,material([67,77,87]),1,.35);
        World.box(mesh,x-.17,y-.075,.09,.13,.025,.006,material([174,97,64]),1,.35);
        World.box(mesh,x+.055,y+.015,.09,.15,.16,.006,material([228,173,125]),1,.35);
        World.box(mesh,x+.055,y+.035,.094,.065,.012,.004,material([131,75,54]),1,.36);
      }
    }
  };
  const ids=Object.keys(catalog);
  const noteImages={};
  // A fresh inventory: every known item at zero.
  const empty=()=>Object.fromEntries(ids.map(id=>[id,0]));
  function drawIcon(canvas,id) {
    const item=catalog[id], g=canvas.getContext("2d"), size=canvas.width/16;
    g.clearRect(0,0,canvas.width,canvas.height);
    if(id==="note50" || id==="note100") {
      const image=noteImages[id] || (noteImages[id]=new Image());
      if(!image.src)image.src=id==="note50"?"note50.png":"note100.png";
      if(!image.complete || !image.naturalWidth) {
        image.addEventListener("load",()=>drawIcon(canvas,id),{once:true});
      } else {
        const scale=Math.min(canvas.width/image.naturalWidth,canvas.height/image.naturalHeight);
        const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
        g.imageSmoothingEnabled=false;
        g.filter=canvas.width<120?"blur(1px)":"none";
        g.drawImage(image,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
        g.filter="none";
        return;
      }
    }
    if(id==="note50" || id==="note100") {
      const blue=id==="note50", ink=blue?"#304a70":"#874d38", mid=blue?"#8798b2":"#dc995d";
      const pale=blue?"#d8d9df":"#f0ddbd", paper=blue?"#c4c9d5":"#e8c89a";
      const artScale=canvas.width>=120?2:1;
      const art=document.createElement("canvas");art.width=64*artScale;art.height=32*artScale;
      const p=art.getContext("2d");
      if(artScale===2)p.scale(2,2);
      const rect=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h);};
      const dot=(x,y,color)=>rect(x,y,1,1,color);
      const text=(value,x,y,color,scale=1)=>{
        const glyphs={
          "0":["111","101","101","101","111"],"1":["010","110","010","010","111"],"2":["111","001","111","100","111"],"3":["111","001","111","001","111"],"4":["101","101","111","001","001"],"5":["111","100","111","001","111"],"6":["111","100","111","101","111"],"7":["111","001","010","010","010"],"8":["111","101","111","101","111"],"9":["111","101","111","001","111"],
          A:["010","101","111","101","101"],B:["110","101","110","101","110"],C:["011","100","100","100","011"],D:["110","101","101","101","110"],E:["111","100","110","100","111"],F:["111","100","110","100","100"],G:["011","100","101","101","011"],H:["101","101","111","101","101"],I:["111","010","010","010","111"],J:["001","001","001","101","010"],K:["101","101","110","101","101"],L:["100","100","100","100","111"],M:["101","111","111","101","101"],N:["101","111","111","111","101"],O:["010","101","101","101","010"],P:["110","101","110","100","100"],R:["110","101","110","101","101"],S:["011","100","010","001","110"],T:["111","010","010","010","010"],U:["101","101","101","101","111"],V:["101","101","101","101","010"],Y:["101","101","010","010","010"]
        };
        let at=x;
        for(const ch of value){if(ch===" "){at+=2*scale;continue;}const shape=glyphs[ch];if(shape)shape.forEach((row,ry)=>[...row].forEach((bit,rx)=>{if(bit==="1")rect(at+rx*scale,y+ry*scale,scale,scale,color);}));at+=4*scale;}
      };
      const verticalText=(value,x,y,color)=>{
        const glyphs={H:["101","101","111","101","101"],R:["110","101","110","101","101"],V:["101","101","101","101","010"],A:["010","101","111","101","101"],T:["111","010","010","010","010"],S:["011","100","010","001","110"],K:["101","101","110","101","101"],N:["101","111","111","111","101"],O:["010","101","101","101","010"],D:["110","101","101","101","110"],B:["110","101","110","101","110"]};
        [...value].forEach((ch,index)=>{const shape=glyphs[ch];if(!shape)return;shape.forEach((row,ry)=>[...row].forEach((bit,rx)=>{if(bit==="1")dot(x+ry,y+index*3+2-rx,color);}));});
      };
      rect(1,2,62,28,"#777b86");rect(2,2,60,27,paper);rect(3,3,58,25,pale);
      rect(4,4,56,1,ink);rect(4,27,56,1,ink);rect(4,5,1,22,ink);rect(59,5,1,22,ink);
      rect(5,5,54,21,blue?"#c1c7d4":"#ecd2aa");
      for(let y=7;y<26;y+=2)for(let x=13;x<57;x+=3){dot(x+((y>>1)%3),y,((x+y)%4)?mid:pale);if(x+1<58)dot(x+1,y+1,ink);}
      rect(5,5,9,21,blue?"#e4e3e3":"#f2e5cb");
      verticalText("HRVATSKA",5,5,ink);
      verticalText("NARODNA",9,5,ink);
      for(let x=24;x<52;x+=3){dot(x,6,ink);dot(x+1,7,mid);dot(x,25,ink);dot(x+1,24,mid);}
      for(let y=8;y<24;y+=3){dot(23,y,mid);dot(24,y+1,ink);dot(51,y,ink);dot(52,y+1,mid);}
      p.save();p.translate(blue?3:5,0);
      if(blue){
        const hair="#596b89", shade="#71819a", face="#d7c9bc", shadow="#aeacae", coat="#65748e";
        [[34,7,12,2],[31,8,17,2],[30,10,19,2],[29,12,20,7],[30,19,19,4],[32,23,16,2]].forEach(([x,y,w,h])=>rect(x,y,w,h,hair));
        [[32,9,2,2],[30,12,2,3],[47,11,2,4],[46,17,3,4],[34,22,3,2],[40,7,3,1]].forEach(([x,y,w,h])=>rect(x,y,w,h,shade));
        rect(34,11,12,10,face);rect(33,13,2,5,face);rect(45,13,2,5,face);
        [[35,12,2,1],[39,12,2,1],[34,14,2,2],[38,14,2,2],[42,14,2,2],[36,17,5,1],[37,19,4,1]].forEach(([x,y,w,h])=>rect(x,y,w,h,shadow));
        rect(35,14,2,1,ink);rect(41,14,2,1,ink);rect(39,15,1,2,ink);rect(37,18,5,1,ink);
        rect(32,22,17,4,coat);rect(35,21,11,2,face);rect(38,22,2,4,"#e1d9cc");
        for(let y=23;y<26;y+=2)for(let x=33;x<49;x+=3)dot(x,y,mid);
        [[33,9],[37,8],[42,8],[46,10],[31,13],[48,14],[31,18],[47,20],[35,22],[43,23]].forEach(([x,y])=>{dot(x,y,pale);dot(x+1,y,hair);dot(x,y+1,hair);});
      } else {
        const hair="#6b534a", face="#d9aa88", shade="#ba8268", coat="#714d43";
        [[35,8,11,2],[33,9,15,2],[32,11,16,2],[33,13,15,2],[34,15,13,2],[34,17,13,2],[33,19,15,2],[32,21,17,2],[31,23,19,3]].forEach(([x,y,w,h])=>rect(x,y,w,h,face));
        rect(32,8,17,3,hair);rect(31,10,3,5,hair);rect(47,10,3,7,hair);rect(45,8,4,2,"#8a6a5d");
        rect(35,12,3,1,"#76534a");rect(42,12,3,1,"#76534a");rect(36,13,2,1,ink);rect(43,13,2,1,ink);
        rect(39,13,2,4,shade);rect(37,17,6,1,shade);
        rect(36,18,11,2,hair);rect(34,18,3,2,hair);rect(46,18,2,2,hair);rect(38,20,7,1,ink);
        rect(31,23,20,4,coat);rect(36,22,12,2,face);rect(39,23,2,4,"#e2c7a9");
        for(let y=24;y<27;y+=2)for(let x=33;x<50;x+=3)dot(x,y,mid);
      }
      p.restore();
      text(blue?"50":"100",14,15,ink,2);
      text(blue?"A4687705N":"B5569362G",27,25,ink);
      rect(54,4,3,24,blue?"#4e6384":"#526477");
      for(let y=5;y<28;y+=3){rect(54,y,3,1,"#e8e3d8");dot(55,y+1,mid);}
      rect(15,6,4,4,blue?"#ece7de":"#efe1c5");
      for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++)rect(15+xx*2,6+yy*2,2,2,(xx+yy)%2?"#b8423d":"#f2e7d5");
      rect(20,6,3,4,mid);dot(21,7,pale);dot(21,9,ink);
      if(artScale===2){
        p.save();p.setTransform(1,0,0,1,0,0);
        const fine=(x,y,color)=>{p.fillStyle=color;p.fillRect(x,y,1,1);};
        for(let x=28;x<112;x+=4){fine(x,13,ink);fine(x+2,15,pale);fine(x,50,ink);fine(x+2,48,pale);}
        if(blue){
          for(const [x,y] of [[69,18],[75,14],[82,13],[91,14],[99,17],[103,23],[66,28],[101,31],[65,37],[99,40],[72,45],[88,47],[94,45]]){fine(x,y,pale);fine(x+1,y+1,ink);}
          for(const [x,y] of [[77,27],[79,27],[91,27],[93,27],[84,31],[85,34],[80,38],[87,39],[90,38]])fine(x,y,ink);
          for(let y=42;y<50;y+=2)for(let x=69;x<102;x+=3)fine(x,y,mid);
        }else{
          for(const [x,y] of [[76,18],[82,17],[91,17],[99,19],[103,24],[76,29],[105,31],[77,36],[104,39],[82,45],[97,46]]){fine(x,y,pale);fine(x+1,y+1,ink);}
          for(const [x,y] of [[82,26],[84,26],[96,26],[98,26],[89,29],[90,34],[85,37],[93,38],[98,37],[84,41],[91,42],[97,41]])fine(x,y,ink);
          for(let y=44;y<52;y+=2)for(let x=77;x<108;x+=3)fine(x,y,mid);
        }
        for(let y=17;y<49;y+=4)for(let x=27+(y%3);x<57;x+=5)fine(x*2,y,"#e8e3d8");
        p.restore();
      }
      const drawScale=Math.min(canvas.width/art.width,canvas.height/art.height);
      const dw=64*drawScale*artScale,dh=32*drawScale*artScale;
      g.imageSmoothingEnabled=false;
      g.drawImage(art,(canvas.width-dw)/2,(canvas.height-dh)/2,dw,dh);
      return;
    }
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
