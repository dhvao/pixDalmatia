"use strict";

const SalvageView=(()=>{
  const {width:worldWidth,height:worldHeight}=Salvage.bounds;
  const {noise}=World, TAU=Math.PI*2;
  const {axisX,axisY,slope,rise}=World;
  function diveDirection(x,y) {
    const strength=Math.hypot(x,y);
    const u=x*axisX+y*axisY/slope, v=-x*axisY+y*axisX/slope, length=Math.hypot(u,v)||1;
    return [u/length*strength,v/length*strength];
  }
  function path(g,points,fill,stroke,line=1) {
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if(fill) { g.closePath(); g.fillStyle=fill; g.fill(); }
    if(stroke) { g.strokeStyle=stroke; g.lineWidth=line; g.stroke(); }
  }
  function oval(g,x,y,rx,ry,fill,stroke=null,line=1) {
    g.beginPath(); g.ellipse(x,y,rx,ry,0,0,TAU);
    if(fill) { g.fillStyle=fill; g.fill(); }
    if(stroke) { g.strokeStyle=stroke; g.lineWidth=line; g.stroke(); }
  }
  function radar(g,project,state,boat,time,calm) {
    const radius=Salvage.reach(state), at=(r,a)=>project(boat.x+Math.cos(a)*r,boat.y+Math.sin(a)*r,.12);
    const angle=calm?-.8:time*1.4%TAU;
    g.save();
    const ring=(r,steps=64)=>Array.from({length:steps+1},(_,i)=>at(r,i/steps*TAU));
    path(g,ring(radius),"#39e8bc14","#85ffd0ac",2.5);
    g.setLineDash([5,9]);
    path(g,ring(radius*2/3),null,"#62edba79",1.2);
    path(g,ring(radius/3),null,"#62edba79",1.2);
    g.setLineDash([]);
    const center=at(0,0);
    for(let i=0;i<22;i++) {
      const a=angle-i*.048;
      g.globalAlpha=(1-i/22)*.28;
      path(g,[center,at(radius,a),at(radius,a-.051)],"#5fffd8");
    }
    g.globalAlpha=1;
    path(g,[center,at(radius,angle)],null,"#aeffdf",2.5);
    if(!calm) {
      const pulse=time*.51%1;
      g.globalAlpha=(1-pulse)*.7;
      path(g,ring(radius*pulse),null,"#a1ffd2",3);
    }
    g.globalAlpha=1;
    for(const site of state.found) {
      if(!Salvage.remaining(state,site) || Salvage.gap(site,boat)>radius) continue;
      const [x,y]=project(site.x,site.y,.16), pulse=calm?0:time%1;
      oval(g,x,y,9+17*pulse,5+8*pulse,null,`rgba(255,212,129,${.8*(1-pulse)})`,2);
      path(g,[[x,y-13],[x+10,y],[x,y+13],[x-10,y],[x,y-13]],"#153831","#ffe1a3",2.5);
      oval(g,x,y,2.4,2.4,"#fff1c1");
    }
    g.restore();
  }
  function scope(canvas,state,boat,time,calm) {
    const g=canvas.getContext("2d",{willReadFrequently:true}), c=canvas.width/2, radius=c-4;
    const angle=calm?-.8:(time*1.4)%TAU;
    g.clearRect(0,0,c*2,c*2);
    oval(g,c,c,radius,radius,"#103c3f","#69b199",2);
    oval(g,c,c,radius*.66,radius*.66,null,"#61ab9266",1.6);
    oval(g,c,c,radius*.33,radius*.33,null,"#61ab9266",1.6);
    for(let i=0;i<16;i++) {
      const a=angle-i*.062;
      g.globalAlpha=(1-i/16)*.32;
      path(g,[[c,c],[c+Math.cos(a)*radius,c+Math.sin(a)*radius],
        [c+Math.cos(a-.067)*radius,c+Math.sin(a-.067)*radius]],"#9dffcf");
    }
    g.globalAlpha=1;
    for(const site of state.found) {
      const r=Salvage.gap(site,boat);
      if(r>Salvage.reach(state) || !Salvage.remaining(state,site)) continue;
      const x=c+(site.x-boat.x)*radius/Salvage.reach(state),y=c+(site.y-boat.y)*radius/Salvage.reach(state);
      oval(g,x,y,4,4,"#f9ca7a");
    }
    const a=boat.angle+Math.PI/2;
    g.save(); g.translate(c,c); g.rotate(a);
    path(g,[[7,0],[-5,-4],[-3,0],[-5,4]],"#eefbf2","#14343b",1);
    g.restore();
  }
  function splash(g,project,boat,time,calm) {
    const rig=boat.salvage;
    if(!rig?.sub || rig.splash<.67) return;
    const [u,v]=rig.sub, a=boat.angle-Math.PI/2;
    const x=boat.x+u*Math.cos(a)-v*Math.sin(a), y=boat.y+u*Math.sin(a)+v*Math.cos(a);
    g.save();
    for(let i=0;i<3;i++) {
      const k=calm?.55:(time*1.7+i/3)%1;
      const pts=Array.from({length:33},(_,n)=>project(x+Math.cos(n/32*TAU)*k*3,y+Math.sin(n/32*TAU)*k*3,.06));
      g.globalAlpha=(1-k)*.82;
      path(g,pts,null,"#b1f6ff",2.2);
    }
    if(!calm) for(let i=0;i<18;i++) {
      const k=(time*2.5+i/18)%1, a=i*2.39996;
      const [sx,sy]=project(x+Math.cos(a)*k*2,y+Math.sin(a)*k*2,Math.sin(k*Math.PI)*.75);
      g.globalAlpha=1-k;
      oval(g,sx,sy,1.8,1.8,"#e0fcff");
    }
    g.restore();
  }
  function matePortrait(canvas,radar,sipping) {
    const g=canvas.getContext("2d",{willReadFrequently:true});
    const fill=(x,y,w,h,color)=>{ g.fillStyle=color; g.fillRect(x,y,w,h); };
    const shape=(color,coordinates)=>path(g,coordinates,color);
    fill(0,0,184,116,"#e4cc99");
    fill(0,25,184,48,"#4d7e83");
    for(let i=0;i<85;i++) {
      const x=Math.floor(noise(i,2)*181), y=26+Math.floor(noise(i,3)*50);
      fill(x,y,2+i%7,1,i%4===0?"#b2c7aa":"#76a09a");
    }
    const houses=[
      [1,14,21,37,"#d1bb87"],[20,19,19,32,"#c8af7b"],[38,12,24,39,"#d9c79a"],[59,20,15,31,"#d2bb90"],
      [111,18,21,32,"#d7c08d"],[130,14,17,37,"#b6a17c"],[146,20,17,31,"#d9c699"],[162,12,24,39,"#d4ba88"]
    ];
    for(const [x,y,w,h,color] of houses) {
      fill(x,y,w,h,color);
      shape("#a85d46",[[x-1,y+1],[x+w/2,y-6],[x+w+1,y+1]]);
      fill(x,y+2,w,2,"#5e5540");
      for(let a=x+4;a<x+w-1;a+=8) for(let b=y+8;b<46;b+=13) {
        fill(a,b,3,5,"#536357"); fill(a+3,b,1,5,"#e9d3a0");
      }
    }
    fill(0,50,184,3,"#9c9877");
    shape("#a8aba0",[[5,66],[46,66],[41,71],[12,71]]);
    fill(17,57,2,10,"#5b6357"); fill(18,58,16,2,"#ddd29d");
    shape("#d9d2a5",[[146,57],[176,57],[169,64],[150,64]]);
    fill(152,50,2,8,"#615c49"); fill(154,50,13,2,"#ccc3a1");
    shape("#8e795c",[[0,78],[75,73],[184,71],[184,116],[0,116]]);
    for(let i=0;i<83;i++) {
      const x=Math.floor(noise(i,11)*181),y=77+Math.floor(noise(i,18)*39);
      fill(x,y,2+i%8,1,i%3===0?"#b4a17b":"#736950");
    }
    fill(9,12,4,82,"#574a37");
    shape("#84604a",[[0,0],[184,0],[184,10],[147,14],[107,3],[72,13],[34,7],[0,17]]);
    for(let i=0;i<5;i++) fill(i*40,3,23,3,i%2?"#a47b55":"#70513d");
    // The same cap, striped jumper and espresso as the quay figure.
    fill(42,64,5,44,"#4b3b2b"); fill(45,66,39,6,"#725033"); fill(74,88,6,26,"#453c30");
    shape("#263b46",[[51,64],[58,57],[81,54],[99,62],[108,75],[99,93],[46,91],[44,75]]);
    shape("#4b6670",[[51,67],[63,59],[76,58],[80,77],[59,87],[49,81]]);
    shape("#66818a",[[76,59],[88,61],[101,71],[100,77],[91,76],[82,66]]);
    for(let i=0;i<3;i++) shape("#b0ab87",[[49,69+i*6],[81,74+i*6],[98,69+i*6],[98,71+i*6],[81,77+i*6],[49,72+i*6]]);
    shape("#554a40",[[50,86],[96,83],[96,89],[101,94],[102,106],[91,107],[88,99],[75,99],[73,114],[59,114],[59,96],[48,94]]);
    shape("#a9704d",[[60,29],[66,22],[84,20],[94,26],[96,37],[101,45],[95,48],[90,59],[72,60],[64,53],[60,43]]);
    shape("#d39e6b",[[66,30],[75,24],[88,25],[92,31],[91,36],[97,43],[92,45],[85,44],[84,49],[72,51],[65,43]]);
    fill(62,37,5,7,"#bb8759"); fill(63,39,2,3,"#995e49");
    shape("#bdbaa3",[[69,43],[75,49],[83,47],[89,45],[96,49],[91,56],[85,61],[74,59],[68,52]]);
    shape("#e5dec0",[[73,49],[80,51],[86,47],[93,50],[90,55],[82,58],[75,56]]);
    fill(85,51,6,1,"#51463a"); fill(82,34,8,2,"#70503b"); fill(86,37,2,2,"#273634");
    fill(85,36,3,1,"#e4b886"); fill(91,42,4,1,"#e6aa76");
    shape("#283b44",[[60,23],[63,17],[73,13],[90,16],[95,23],[105,25],[104,28],[79,27],[62,30]]);
    shape("#50636a",[[63,22],[71,16],[85,16],[92,21],[76,20],[68,25]]);
    fill(63,26,21,2,"#364850");
    const cupY=sipping?56:76;
    shape("#38505a",[[48,72],[56,71],[68,82],[91,cupY+7],[97,cupY+10],[76,91],[65,92],[53,85]]);
    shape("#ce9564",[[89,cupY+6],[100,cupY+2],[104,cupY+5],[100,cupY+9],[95,cupY+10]]);
    fill(97,cupY,10,8,"#e4daba"); fill(100,cupY,7,2,"#67432e"); fill(107,cupY+2,3,4,"#c5b796");
    fill(109,cupY+3,2,2,"#627067");
    for(const [dx,dy] of [[1,-3],[0,-5],[3,-7],[4,-9]]) fill(101+dx,cupY+dy,2,1,"#d7dac19a");
    shape("#6c4e33",[[103,93],[113,83],[166,81],[179,91],[176,98],[104,100]]);
    shape("#ac7848",[[103,91],[113,83],[166,81],[179,91],[161,95],[113,95]]);
    fill(114,97,3,19,"#573e2b"); fill(162,94,4,22,"#573e2b");
    fill(116,88,15,2,"#dcd0a9"); fill(118,87,12,2,"#9d9780");
    if(radar) {
      shape("#333b35",[[128,82],[127,53],[158,49],[169,55],[170,81],[160,86]]);
      shape("#707367",[[128,53],[160,49],[167,54],[157,57],[129,58]]);
      shape("#3d4c43",[[129,58],[157,56],[157,83],[130,81]]);
      fill(132,61,20,16,"#1a3a35"); fill(134,62,16,13,"#2a5b46");
      fill(141,63,1,11,"#699e67"); fill(134,68,15,1,"#699e67");
      shape("#56965d",[[141,68],[145,64],[150,65],[146,67]]);
      fill(146,65,2,2,"#d1ed9d"); fill(138,71,2,1,"#c0d187");
      fill(161,61,4,3,"#d4bf80"); fill(162,74,4,3,"#a96440");
      fill(137,53,2,5,"#252e27"); fill(141,47,17,2,"#454c40"); fill(144,46,8,1,"#9a987a");
    }
  }
  function limestone(g,x,y,scale=1,broken=false) {
    g.save(); g.translate(x,y); g.scale(scale,scale);
    oval(g,0,11,29,11,"#172e31a0");
    path(g,[[-27,5],[-20,-6],[-22,-15],[17,-15],[20,-6],[27,5],[20,12],[-20,12]],"#786f56","#a2926c",2);
    if(broken) {
      for(let i=0;i<7;i++) {
        const x=(noise(i,4)-.5)*57,y=(noise(i,9)-.17)*33;
        path(g,[[x-6,y+4],[x-4,y-5],[x+5,y-6],[x+8,y+4]],i%2?"#8a8166":"#575e51","#a6a17e");
      }
    } else {
      path(g,[[-14,0],[-15,-59],[-21,-67],[21,-67],[15,-59],[14,0]],"#b7ab84","#ddd1a0",1.2);
      for(let x=-10;x<=10;x+=5) path(g,[[x,-55],[x*.9,-5]],null,x%2?"#d3c297":"#8e886b",2);
      path(g,[[-23,-65],[-25,-77],[-13,-81],[20,-81],[27,-70],[21,-65]],"#aba181","#d2c49a",2);
      path(g,[[15,-78],[6,-70],[10,-65],[1,-52]],null,"#656957",1.6);
      oval(g,-16,-23,7,4,"#53776b"); oval(g,15,-39,5,7,"#51776b");
    }
    g.restore();
  }
  function pottery(g,x,y,angle,size) {
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(size,size);
    oval(g,0,4,11,7,"#213836aa");
    oval(g,0,0,7,13,"#a5775a","#c5a080",1.1);
    oval(g,0,-10,5,3,"#4c4840","#c9946f",2);
    oval(g,-6,-6,3,4,null,"#bb8c68",2);
    oval(g,6,-6,3,4,null,"#bb8c68",2);
    path(g,[[-4,-1],[-3,4],[-2,7]],null,"#ddab7d",1);
    g.restore();
  }
  const apron=480;
  const bottomPalette={
    reef:["#557e74","#49786e","#25565c","#bea980"],
    wreck:["#536f70","#3d6265","#234650","#a79877"],
    temple:["#637a71","#4b6d68","#31545e","#b9ae85"],
    cistern:["#3f7370","#326462","#153e50","#91a487"],
    yard:["#69776e","#4f6861","#354f56","#a8a28b"]
  };
  function picture(w,h,draw) {
    const image=document.createElement("canvas");
    image.width=w; image.height=h;
    draw(image.getContext("2d",{willReadFrequently:true}));
    return image;
  }
  function seabedLife(g,d,x,y,n) {
    const reef=d.site.theme==="reef", deep=d.site.theme==="cistern";
    if(n<.25) {
      // Five irregular arms, with a few pale ossicles down each arm.
      const arms=Array.from({length:10},(_,i)=>{
        const a=i*TAU/10+n*25,r=i%2?2.6:7+noise(x+i,y)*5;
        return [x+Math.cos(a)*r,y+Math.sin(a)*r*.74];
      });
      oval(g,x+1,y+2,8,5,"#233e4470");
      path(g,arms,deep?"#ac7a8e":"#c48062","#dfaa87",.8);
      g.fillStyle="#edc098";
      for(let i=0;i<10;i+=2) g.fillRect((arms[i][0]+x)*.5,(arms[i][1]+y)*.5,1,1);
    } else if(n<.57) {
      for(let i=0;i<5;i++) {
        const a=i*2.4,u=x+Math.cos(a)*i*2.2,v=y+Math.sin(a)*i*1.75,r=3+noise(x,y+i)*4;
        oval(g,u,v+2,r+1,r*.69,"#233e44a0");
        oval(g,u,v,r,r*.72,reef?"#b58a70":deep?"#776886":"#8f7969");
        oval(g,u-1,v-1,r*.57,r*.39,"#465255",reef?"#d8aa87":"#ae9386",.85);
      }
    } else {
      for(let i=0;i<7;i++) {
        const a=i*2.4,u=x+Math.cos(a)*(5+i*2),v=y+Math.sin(a)*(3+i*1.4);
        path(g,[[u-4,v+1],[u-2,v-2],[u+1,v-3],[u+4,v-1],[u+3,v+2]],
          i%3?"#384f59":"#7d9890","#9dbbb0",.7);
        path(g,[[u-2,v],[u+2,v-1]],null,"#54767a",1);
      }
    }
  }
  function ripple(g,x,y,len,n,pale) {
    // A long wave of sand with a lit crest and a shadowed trough.
    const pts=Array.from({length:9},(_,i)=>[x+i/8*len,y+Math.sin(i*.9+n*9)*len*.045+(i/8-.5)*len*.12*Math.sin(n*5)]);
    path(g,pts.map(([a,b])=>[a,b+2.5]),null,"#12353d55",3.2);
    path(g,pts,null,pale+"3c",2);
    path(g,pts.map(([a,b])=>[a,b-1.2]),null,pale+"58",.9);
  }
  function scallop(g,x,y,n) {
    const r=2.4+n*2.8, a=n*6;
    g.save(); g.translate(x,y); g.rotate(a);
    oval(g,.8,1.6,r+1,r*.78,"#17353c80");
    g.beginPath(); g.moveTo(0,r*.55);
    g.arc(0,0,r,Math.PI*1.08,Math.PI*1.92); g.closePath();
    g.fillStyle=n>.5?"#d6b79a":"#c4a784"; g.fill();
    g.strokeStyle=n>.5?"#f1dcc0":"#e4c9a6"; g.lineWidth=.55;
    for(let i=-2;i<=2;i++) { g.beginPath(); g.moveTo(0,r*.5); g.lineTo(i*r*.38,-r*.92); g.stroke(); }
    g.restore();
  }
  function urchin(g,x,y,n,deep) {
    oval(g,x+1,y+2.2,6.5,3.6,"#14323980");
    g.strokeStyle=deep?"#4c3b62":"#2c2a40"; g.lineWidth=.9;
    for(let i=0;i<17;i++) {
      const a=i/17*TAU+n*5, l=5.2+noise(i,n*91)*2.6;
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l*.72-1); g.stroke();
    }
    oval(g,x,y-.5,3,2.2,deep?"#5d4a78":"#3a3856");
    oval(g,x-.8,y-1.2,1.1,.8,"#8e8bb4");
  }
  function sponge(g,x,y,n,reef) {
    const tones=reef?["#d98e4d","#c9627a","#e4c35d"]:["#b98a53","#8c6b92","#c6a55e"];
    const base=tones[Math.floor(n*3)%3];
    oval(g,x+1,y+2,9,4,"#14323980");
    for(let i=0;i<5;i++) {
      const u=x+(i-2)*3.6+noise(i,n*70)*2, h=6+noise(i,n*33)*11, w=1.7+noise(i,n*12)*1.3;
      path(g,[[u-w,y],[u-w*.7,y-h],[u+w*.7,y-h],[u+w,y]],base,"#1e3a3f",.6);
      oval(g,u,y-h,w*.7,w*.38,"#10272d");
      path(g,[[u-w*.4,y-1],[u-w*.3,y-h+1]],null,"#ffffff44",.8);
    }
  }
  function coral(g,x,y,n) {
    const tone=["#d4745c","#c9628a","#e0a94f","#a96fc0"][Math.floor(n*4)%4];
    oval(g,x+2,y+3,16,6,"#12333b8a");
    const branch=(bx,by,a,len,depth)=>{
      const ex=bx+Math.cos(a)*len, ey=by+Math.sin(a)*len;
      g.strokeStyle=tone; g.lineWidth=depth*.9+.7; g.lineCap="round";
      g.beginPath(); g.moveTo(bx,by); g.lineTo(ex,ey); g.stroke();
      if(depth>0) {
        branch(ex,ey,a-.5-noise(depth,x)*.4,len*.7,depth-1);
        branch(ex,ey,a+.5+noise(depth,y)*.4,len*.7,depth-1);
      } else { g.fillStyle="#ffe0b0"; g.fillRect(ex-.8,ey-.8,1.6,1.6); }
    };
    for(let i=0;i<3;i++) branch(x+(i-1)*5,y,-Math.PI/2+(i-1)*.45,9+n*5,2);
  }
  function seabedDetail(g,d) {
    const reef=d.site.theme==="reef", deep=d.site.theme==="cistern", pale=bottomPalette[d.site.theme][3];
    const spread=(i,a,b,m)=>[-m+noise(i,a)*(worldWidth+2*m),-m+noise(i,b)*(worldHeight+2*m)];
    for(let i=0;i<95;i++) { const [x,y]=spread(i,600,601,330); ripple(g,x,y,70+noise(i,602)*170,noise(i,603),pale); }
    for(let i=0;i<150;i++) { const [x,y]=spread(i,610,611,300); scallop(g,x,y,noise(i,612)); }
    for(let i=0;i<70;i++) { const [x,y]=spread(i,620,621,300); urchin(g,x,y,noise(i,622),deep); }
    for(let i=0;i<46;i++) { const [x,y]=spread(i,630,631,290); sponge(g,x,y,noise(i,632),reef); }
    if(reef) for(let i=0;i<55;i++) { const [x,y]=spread(i,640,641,260); coral(g,x,y,noise(i,642)); }
  }
  function* seabed(d) {
    const floor=document.createElement("canvas");
    floor.width=worldWidth+2*apron; floor.height=worldHeight+2*apron;
    const g=floor.getContext("2d",{willReadFrequently:true}), reef=d.site.theme==="reef";
    const [shallow,mid,deep,pale]=bottomPalette[d.site.theme];
    g.translate(apron,apron);
    const sand=g.createLinearGradient(0,0,worldWidth,worldHeight);
    sand.addColorStop(0,shallow); sand.addColorStop(.63,mid); sand.addColorStop(1,deep);
    g.fillStyle=sand; g.fillRect(-apron,-apron,floor.width,floor.height);
    // Sand channels separate the darker rock and grass beds.
    for(let i=0;i<16;i++) {
      const x=-150+noise(i,291)*(worldWidth+300), y=-100+noise(i,448)*(worldHeight+200);
      const r=60+noise(i,832)*150;
      const wash=g.createRadialGradient(x,y,3,x,y,r);
      wash.addColorStop(0,i%3===0?pale+"95":"#193c4d85");
      wash.addColorStop(1,i%3===0?pale+"00":"#193c4d00");
      oval(g,x,y,r,r*(.47+noise(i,93)*.46),wash);
    }
    for(let y=-apron;y<worldHeight+apron;y+=14) {
      for(let x=-apron;x<worldWidth+apron;x+=26) {
        const n=noise(x,y,1), sx=x+(n-.5)*24, sy=y+(noise(x,y,9)-.5)*10;
        const ridge=2+Math.sin(x*.016+y*.027)*3;
        path(g,[[sx-10,sy+ridge],[sx-3,sy],[sx+8+n*7,sy-ridge]],null,n>.46?pale+"52":"#183c475d",n*1.55+.4);
      }
      if((y+apron)%168===0) yield;
    }
    for(const [color,from,to] of [["#163f465b",.38,.7],["#bdd0a967",.84,1]]) {
      g.fillStyle=color;
      for(let y=-apron;y<worldHeight+apron;y+=6) {
        for(let x=-apron;x<worldWidth+apron;x+=7) {
          const n=noise(x,y,8);
          if(n>=from && n<to) g.fillRect(x+Math.floor(n*5),y,n>.94?3:1,1);
        }
        if((y+apron)%300===0) yield;
      }
    }
    for(let i=0;i<340;i++) {
      const x=-330+noise(i,350)*(worldWidth+660), y=-330+noise(i,731)*(worldHeight+660);
      seabedLife(g,d,x,y,noise(i,742));
    }
    yield;
    seabedDetail(g,d);
    const [rx,ry]=d.scene.ruins;
    g.save(); g.translate(rx,ry); g.rotate(d.site.theme==="temple"?-.14:.17);
    for(let i=0;i<6;i++) {
      const y=-105+i*28;
      path(g,[[-91,y], [110,y-7],[115,y+20],[-91,y+29]],i%2?"#6b8172":"#718574","#425951",1.4);
      for(let x=-70+(i%2)*16;x<106;x+=31) path(g,[[x,y],[x+2,y+23]],null,"#435c51",1.1);
    }
    path(g,[[-102,-72],[-100,-131],[-64,-158],[39,-162],[84,-133],[92,-85],[66,-87],[65,-120],
      [33,-137],[-57,-135],[-78,-111],[-78,-75]],"#a39b77","#b9ae85",2);
    for(let x=-86;x<86;x+=17) oval(g,x,-148+noise(x,12)*9,6,3,"#476f61");
    if(d.site.theme==="temple") {
      // Tumbled tesserae still trace a dolphin around the inner sanctuary.
      for(let i=0;i<90;i++) {
        const a=i/90*TAU, r=46+(i%3)*2;
        const x=Math.cos(a)*r,y=Math.sin(a)*r-41;
        g.fillStyle=i%5===0?"#bb965f":"#bbc4a0";
        if(noise(i,17)>.18) g.fillRect(x,y,3,3);
      }
      path(g,[[-35,-36],[-18,-57],[3,-62],[19,-47],[30,-43],[18,-39],[5,-46],[-7,-46],[-26,-32],
        [-29,-23],[-37,-25],[-32,-30],[-44,-32]],"#486e70","#a7b5a1",1.5);
      for(const [x,y] of [[-65,52],[63,45],[14,-108]]) {
        limestone(g,x,y,.69,true); oval(g,x+8,y-13,4.5,4,"#d1c39f");
      }
    } else if(d.site.theme==="cistern") {
      for(const [x,y] of [[-76,47],[-12,58],[52,57]]) {
        oval(g,x,y,29,21,"#494d45","#8b926d",5);
        oval(g,x,y-2,20,13,"#142f38");
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4;
          path(g,[[x+20*Math.cos(a),y+13*Math.sin(a)],[x+28*Math.cos(a),y+20*Math.sin(a)]],null,"#b1a577",2);
        }
      }
      for(let i=0;i<8;i++) {
        const x=48+i*12;
        path(g,[[x,-68],[x-7,-54],[x-6,-37],[x+4,-40],[x+7,-55]],"#8c966e","#b2ab7c",1);
      }
    } else if(reef) {
      for(let i=0;i<26;i++) {
        const a=i*2.4,r=23+Math.sqrt(i)*26,x=-30+Math.cos(a)*r,y=70+Math.sin(a)*r*.65;
        oval(g,x,y,9,4,"#254c44");
        g.strokeStyle=i%3?"#aa8c7f":"#ba815f"; g.lineWidth=2;
        for(let n=0;n<4;n++) {
          g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+(n-1.5)*8,y-5,x+(n-1.5)*5,y-12-noise(i,n)*11); g.stroke();
        }
      }
    }
    g.restore();
    oval(g,d.scene.wreck[0],d.scene.wreck[1],149,52,"#294f4a60");
    for(let i=0;i<54;i++) {
      const x=38+noise(i,8,12)*(worldWidth-76), y=32+noise(i,15,54)*(worldHeight-64);
      const n=noise(i,16), shape=n>.7?9:4;
      oval(g,x,y+3,shape+4,4,"#2548479c");
      path(g,[[x-shape,y],[x-shape*.4,y-5-n*7],[x+shape*.6,y-7],[x+shape,y+2],[x,y+4]],
        n>.6?"#6d8270":"#5e7569","#8c987b");
      if(i%4===0) pottery(g,x+15,y+10,n*5,.5+n*.4);
    }
    for(let i=0;i<17;i++) {
      const a=i*2.4, r=15+Math.sqrt(i)*15;
      pottery(g,d.scene.wreck[0]+Math.cos(a)*r+55,d.scene.wreck[1]+Math.sin(a)*r+85,a,.45+noise(i,81)*.65);
    }
    const tether=g.createRadialGradient(250,658,2,250,658,90);
    tether.addColorStop(0,"#a5ffcb33"); tether.addColorStop(1,"#7ff8ac00");
    oval(g,250,658,90,90,tether);
    oval(g,250,658,42,31,null,"#91d2af6b",2);
    g.setLineDash([8,6]); oval(g,250,658,49,36,null,"#a9ecc484",1.5); g.setLineDash([]);
    return floor;
  }
  // A trawl net draped over the sand: diamond mesh with knots, a laid rope edge, cork floats, lead weights,
  // a torn hole and whatever it caught. It billows slowly, and shudders when the propeller is fouled in it.
  function netOutline(r,t,caught,seed) {
    return Array.from({length:14},(_,i)=>{
      const a=i/14*TAU, bulge=1+noise(i,seed)*.28+Math.sin(t*1.6+i*1.3)*(caught?.07:.035);
      return [Math.cos(a)*r*1.08*bulge,Math.sin(a)*r*.86*bulge];
    });
  }
  function trawl(g,prop,t,caught) {
    const r=prop.r*.98, shape=netOutline(r,t,caught,31);
    // Shadow on the sand, then the body, a little see-through.
    g.save(); g.translate(3,6);
    path(g,shape,"#102f357a"); g.restore();
    path(g,shape,"#8d7a4a30");
    g.save();
    g.beginPath(); shape.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); g.clip();
    const step=7.4, sag=caught?1.9:1.1;
    for(const sign of [-1,1]) {
      for(let k=-12;k<=12;k++) {
        const pts=[];
        for(let j=-12;j<=12;j++) {
          const u=j*step*.62, v=k*step*.62*sign;
          pts.push([u,v+sign*u*.58+Math.sin(u*.11+t*1.3+k*.7)*sag]);
        }
        path(g,pts,null,sign>0?"#cdb98a96":"#bda97a82",1);
      }
    }
    // Knots where the twine crosses.
    g.fillStyle="#e6d4a2";
    for(let k=-9;k<=9;k++) for(let j=-9;j<=9;j++) {
      const x=j*step*.62*1.62+((k&1)?step*.5:0), y=k*step*.62*.8;
      if((x*x)/(r*r*1.1)+(y*y)/(r*r*.7)<1) g.fillRect(Math.round(x),Math.round(y+Math.sin(x*.11+t*1.3)*sag),1.4,1.4);
    }
    // Ragged tear, with strands hanging from it.
    const hx=-r*.28, hy=r*.12;
    oval(g,hx,hy,r*.2,r*.14,"#173b43d0","#e0cc9c",1.2);
    for(let i=0;i<6;i++) {
      const a=i*1.05+.3;
      path(g,[[hx+Math.cos(a)*r*.18,hy+Math.sin(a)*r*.12],[hx+Math.cos(a)*r*.31+Math.sin(t*2+i)*1.4,hy+Math.sin(a)*r*.22+3]],null,"#d9c691",.9);
    }
    // Weed and silt caught in the twine.
    for(let i=0;i<7;i++) oval(g,Math.cos(i*2.3)*r*.7,Math.sin(i*1.7)*r*.5,3+noise(i,7)*3,1.8,"#3f6a4a90");
    g.restore();
    // The laid rope along the edge, twisted.
    path(g,[...shape,shape[0]],null,"#7b6638",3.4);
    g.setLineDash([3,2.2]); path(g,[...shape,shape[0]],null,"#c6ad74",2.1); g.setLineDash([]);
    // Cork floats on the near edge, lead weights on the far one.
    for(let i=0;i<7;i++) {
      const [x,y]=shape[(i*2)%14];
      oval(g,x*1.02,y*1.02,3.4,2.5,"#e9d6a2","#7d5a33",.8);
      oval(g,x*1.02-.9,y*1.02-.8,1.2,.8,"#fff6d8");
    }
    for(let i=0;i<5;i++) {
      const [x,y]=shape[(i*3+1)%14];
      oval(g,x,y+2,2.4,1.7,"#49535a","#1e262b",.6);
    }
    // Hauling ropes trailing off across the sand.
    path(g,[shape[0],[shape[0][0]+r*.7,shape[0][1]+8],[shape[0][0]+r*1.3,shape[0][1]-4+Math.sin(t)*1.5]],null,"#8a7442",2.2);
    path(g,[shape[7],[shape[7][0]-r*.6,shape[7][1]-6],[shape[7][0]-r*1.1,shape[7][1]+3]],null,"#8a7442",2.2);
    // A rib of something old trapped inside.
    path(g,[[r*.2,-r*.25],[r*.38,-r*.12],[r*.32,r*.1]],null,"#e8e0c8",2);
    path(g,[[r*.28,-r*.3],[r*.48,-r*.17],[r*.42,r*.06]],null,"#cfc7ae",1.6);
  }
  // Lost fishing line: loops of near-invisible monofilament, hooks, a lead weight and a faded float.
  function snarl(g,prop,t,caught) {
    const r=prop.r;
    oval(g,2,5,r*.9,r*.5,"#102f3540");
    for(let i=0;i<9;i++) {
      const a=i*.7, rr=r*(.35+noise(i,5)*.55);
      g.beginPath();
      for(let k=0;k<=24;k++) {
        const q=k/24*TAU*(1.1+noise(i,6)*.6)+a, w=rr*(1+Math.sin(q*3+t*1.4+i)*.1);
        const x=Math.cos(q)*w, y=Math.sin(q)*w*.74;
        k?g.lineTo(x,y):g.moveTo(x,y);
      }
      g.strokeStyle=i%3?"#dbeaf0a0":"#9fe0c8a0"; g.lineWidth=.9; g.stroke();
    }
    for(let i=0;i<4;i++) {
      const a=i*1.7+.4, x=Math.cos(a)*r*.62, y=Math.sin(a)*r*.46;
      path(g,[[x,y],[x+2,y+4],[x+5,y+3],[x+5.5,y-1]],null,"#d6dde2",1.3);
      path(g,[[x+5.5,y-1],[x+3.5,y-1.8]],null,"#d6dde2",1.1);
      oval(g,x,y,1.3,1.3,"#f2f6f8");
    }
    oval(g,-r*.5,r*.25,4,3,"#59636b","#1c2429",.8);
    oval(g,r*.55,-r*.3,4.2,3.2,"#d95a4e","#6b2520",.8); oval(g,r*.55,-r*.3,4.2,1.4,"#f1ece0");
    if(caught) oval(g,0,0,r*1.05,r*.8,null,"#ff7a6a66",1.2);
  }
  function net(g,prop,t,caught=false) {
    g.save(); g.translate(prop.x,prop.y); g.rotate(.32);
    if(prop.broken) {
      // Cut: the severed twine lies slack with a few floats scattered where it was.
      for(let i=0;i<5;i++) path(g,[[-26+i*11,-8+i*3],[-18+i*11,2+(i%2)*5],[-6+i*11,5]],null,i%2?"#c8ae79":"#a8925f",1.5);
      oval(g,-6,6,12,5,"#8d7a4a30","#c8ae7960",.8);
      for(const [x,y] of [[-24,-9],[15,13],[28,-2]]) { oval(g,x,y,3.2,2.4,"#e9d6a2","#7d5a33",.7); }
      g.restore(); return;
    }
    (prop.style==="line"?snarl:trawl)(g,prop,t,caught);
    g.restore();
  }
  // The net wound round the propeller: strands pulled taut from the net to the submersible.
  function tangle(g,d,project,scale,t) {
    const prop=d.snag; if(!prop) return;
    const pulse=.5+.5*Math.sin(t*9), [sx,sy]=project(d.x,d.y,9), c=Math.cos(.32), n=Math.sin(.32);
    g.save();
    for(let i=0;i<9;i++) {
      const a=i/9*TAU+.4, lx=Math.cos(a)*prop.r*.85, ly=Math.sin(a)*prop.r*.7;
      const [nx,ny]=project(prop.x+lx*c-ly*n,prop.y+lx*n+ly*c,2);
      const mx=(sx+nx)/2+Math.sin(t*30+i)*1.4*scale, my=(sy+ny)/2+8*scale;
      g.beginPath(); g.moveTo(nx,ny); g.quadraticCurveTo(mx,my,sx,sy);
      g.strokeStyle=prop.style==="line"?"#dceaf0":"#d8c58f"; g.lineWidth=1.3*scale; g.stroke();
    }
    // Twine wrapped about the hull.
    for(let i=0;i<3;i++) oval(g,sx,sy+(i-1)*4*scale,(24+i*2)*scale,(11+i)*scale,null,"#e0cf9aa6",1.4*scale);
    oval(g,sx,sy,(36+pulse*6)*scale,(18+pulse*3)*scale,null,`rgba(255,106,90,${.35+pulse*.5})`,2.2*scale);
    g.restore();
  }
  const grassColors=[
    ["#28564f","#498975","#8aae81"],["#325a50","#6f9568","#b8ae7b"],["#2a5158","#4c7a76","#8fae8d"]
  ];
  const grassCycle=24;
  const grassFrames=new Map(), grassBeds=new WeakMap();
  function grassSprite(style,frame) {
    const key=style*grassCycle+frame;
    if(!grassFrames.has(key)) grassFrames.set(key,picture(52,55,g=>{
      oval(g,26,50,18,4,"#163f4875");
      const sway=Math.sin(frame/grassCycle*TAU);
      for(let i=0;i<9;i++) {
        const root=17+i*2.25, h=14+noise(i,style,4)*30, tip=root+(i-4)*3+sway*(4+h*.18);
        g.beginPath(); g.moveTo(root-1,50);
        g.quadraticCurveTo(root-4,50-h*.65,tip,50-h);
        g.quadraticCurveTo(root+3,51-h*.53,root+1.2,50);
        g.fillStyle=grassColors[style][i%3]; g.fill();
      }
    }));
    return grassFrames.get(key);
  }
  function seagrass(g,t,d,project,scale,w,h) {
    let plants=grassBeds.get(d.site);
    if(!plants) {
      const reef=d.site.theme==="reef";
      plants=Array.from({length:reef?250:200},(_,i)=>{
        const patch=Math.floor(i/9), a=i*2.39996, r=12+noise(i,112)*75;
        const x=-210+noise(patch,93)*1520+Math.cos(a)*r;
        const y=-170+noise(patch,115)*1160+Math.sin(a)*r*.69;
        return [x,y,i%3,.44+noise(i,267)*.54,patch];
      }).sort((a,b)=>(a[0]-b[0])*axisY+(a[1]-b[1])*axisX);
      grassBeds.set(d.site,plants);
    }
    for(const [x,y,style,size,patch] of plants) {
      const [px,py]=project(x,y);
      const k=scale*size;
      if(px<-26*k || px>w+26*k || py<-5*k || py>h+50*k) continue;
      const frame=(Math.floor(t*16)+patch*10)%grassCycle;
      // Plants thin out into the murk with the seabed they grow on.
      const out=Math.max(-x,x-worldWidth,-y,y-worldHeight,0);
      g.globalAlpha=1-Math.min(1,out/300)*.97;
      g.drawImage(grassSprite(style,frame),px-26*k,py-50*k,52*k,55*k);
    }
    g.globalAlpha=1;
  }
  let caustic, mist, subShadow;
  function caustics(g,t,project,scale,w,h,theme) {
    caustic ??= picture(136,60,brush=>{
      brush.translate(68,30);
      const fade=brush.createRadialGradient(0,0,4,0,0,67);
      fade.addColorStop(0,"#bbf6ca94"); fade.addColorStop(.62,"#a1eacf4d"); fade.addColorStop(1,"#8cd8d900");
      const veins=[
        [[-65,-7],[-40,-4],[-26,-13],[-9,-9],[1,1],[17,3],[34,-6],[64,-2]],
        [[-42,24],[-32,13],[-13,10],[1,1],[1,-8],[14,-17],[39,-25]],
        [[-26,-13],[-23,-20],[-41,-26]],[[17,3],[25,13],[42,20],[62,18]],
        [[-13,10],[-2,17],[16,20],[25,13]],[[34,-6],[49,-13],[64,-14]]
      ];
      brush.lineJoin="round"; brush.lineCap="round";
      for(const vein of veins) path(brush,vein,null,"#6bd5b621",5);
      for(const vein of veins) path(brush,vein,null,fade,1.45);
      brush.globalCompositeOperation="destination-in";
      brush.scale(1,.46);
      const mask=brush.createRadialGradient(0,0,12,0,0,68);
      mask.addColorStop(0,"#fff"); mask.addColorStop(1,"#fff0");
      oval(brush,0,0,68,68,mask);
    });
    const width=136*scale, height=60*scale;
    for(let y=-18;y<=worldHeight+40;y+=101) for(let x=-22;x<=worldWidth+70;x+=129) {
      const phase=t*.78+noise(x,y)*TAU;
      const [px,py]=project(x+Math.sin(phase)*29,y+Math.cos(phase*.87)*21);
      if(px+width*.5<0 || px-width*.5>w || py+height*.5<0 || py-height*.5>h) continue;
      g.globalAlpha=(theme==="cistern"?.45:.80)*(.68+Math.sin(phase)*.27);
      g.drawImage(caustic,px-width*.5,py-height*.5,width,height);
    }
    g.globalAlpha=1;
  }
  function fauna(g,t,d,project,scale,w,h) {
    const theme=d.site.theme;
    for(let school=0;school<3;school++) for(let i=0;i<9;i++) {
      const side=school===1?-1:1,a=t*(.53+school*.16)+school*2.2-i*.052;
      const x=220+school*284+Math.cos(a)*(116+i*5), y=275+school*106+Math.sin(a*side)*(64+i*4);
      const z=33+school*13+Math.sin(t*2.8+i)*5;
      const [px,py]=project(x,y,z);
      if(px<-18 || px>w+18 || py<-14 || py>h+14) continue;
      const [nx,ny]=project(x-Math.sin(a)*20,y+Math.cos(a*side)*side*13,z);
      g.save(); g.translate(px,py); g.rotate(Math.atan2(ny-py,nx-px)); g.scale(scale,scale);
      const kick=Math.sin(t*11+i)*2.4, gold=school===0;
      path(g,[[-4,0],[-10,-3+kick],[-8,kick],[-10,3+kick]],gold?"#bd9d6f":"#638d95");
      path(g,[[-6,0],[-1,-3.4],[4,-2.6],[7,-.2],[3,2.1],[-1,2.8]],gold?"#c8ad79":"#8bb5b1");
      path(g,[[-3,-.5],[2,-1.7],[5,-.8]],null,gold?"#f5ce93":"#c5e6cc",.9);
      g.fillStyle="#234657"; g.fillRect(4,-1,1,1);
      g.restore();
    }
    if(theme==="cistern") {
      for(let i=0;i<3;i++) {
        const a=t*.57+i*2.05, x=405+Math.cos(a)*111,y=392+Math.sin(a)*62;
        const dx=Math.sin(a),dy=-Math.cos(a);
        const spine=Array.from({length:13},(_,n)=>{
          const sway=Math.sin(n*.62-a*4)*5;
          return project(x+dx*n*5-dy*sway,y+dy*n*5+dx*sway,8+n*.46);
        });
        path(g,spine,null,"#273f56",6*scale);
        path(g,spine,null,"#90b293",2.8*scale);
        const [px,py]=spine[0]; oval(g,px,py,2.9*scale,2*scale,"#eac68d");
      }
    } else if(theme==="reef") {
      const a=t*.31, x=432+Math.cos(a)*225,y=470+Math.sin(a)*123;
      const [px,py]=project(x,y,31), [nx,ny]=project(x-Math.sin(a)*20,y+Math.cos(a)*12,31);
      const wing=Math.sin(t*3.6)*6;
      g.save(); g.translate(px,py); g.rotate(Math.atan2(ny-py,nx-px)); g.scale(scale,scale);
      path(g,[[-12,0],[-21,1],[-28,4],[-37,3]],null,"#60868a",1.5);
      path(g,[[14,0],[5,-7],[-3,-20+wing],[-11,-13],[-14,0],[-11,13],[-3,20+wing],[5,7]],"#668c89","#a1bfa8",1);
      path(g,[[11,0],[1,-2],[-8,0],[1,4]],"#94a596");
      g.restore();
    } else {
      for(let i=0;i<5;i++) {
        const a=t*.78+i, x=570+i*60+Math.sin(a)*26,y=318+i*47+Math.cos(a*.7)*19;
        const [px,py]=project(x,y,44+Math.sin(a)*13);
        if(px<-20 || px>w+20 || py<-28 || py>h+20) continue;
        const r=(6+Math.cos(a*2)*1.6)*scale;
        g.beginPath(); g.ellipse(px,py,r,r*.74,0,Math.PI,TAU);
        g.fillStyle="#c9b4dc83"; g.fill();
        path(g,[[px-r,py],[px,py+2*scale],[px+r,py]],null,"#e6caeaab");
        for(let j=-1;j<=1;j++) {
          const u=px+j*r*.54;
          path(g,[[u,py+1],[u+Math.sin(a+j)*3*scale,py+6*scale],[u-j*scale,py+11*scale]],null,"#cba7d18a");
        }
      }
    }
  }
  // Creatures on and just above the sand: crabs, a ray, an octopus, a turtle and bubbling vents.
  function crab(g,x,y,face,t,i,scale) {
    g.save(); g.translate(x,y); g.scale(scale,scale);
    const run=Math.sin(t*9+i*2)*1.3;
    oval(g,0,4,8,3,"#12333b70");
    g.strokeStyle="#9a4a38"; g.lineWidth=1.1;
    for(const side of [-1,1]) for(let k=0;k<3;k++) {
      g.beginPath(); g.moveTo(side*3,1+k*1.2); g.lineTo(side*(7+k*.6),2+k*1.3+run*(k%2?-1:1)); g.lineTo(side*(8.5+k*.5),4.6+k); g.stroke();
    }
    for(const side of [-1,1]) {
      const wave=Math.sin(t*3+i+side)*1.6;
      path(g,[[side*4,-1],[side*8,-5+wave],[side*10,-4+wave]],null,"#b9573f",1.5);
      path(g,[[side*8,-5+wave],[side*11,-6.5+wave],[side*11.5,-3.5+wave],[side*9.5,-3+wave]],"#d9694c","#8f3d2e",.7);
    }
    oval(g,0,0,5.6,3.6,"#c25b44","#8f3d2e",.8); oval(g,-1,-1,3,1.6,"#e08266");
    g.fillStyle="#201815"; g.fillRect(-3,-4.6,1.2,2); g.fillRect(2,-4.6,1.2,2);
    g.restore();
  }
  function stingray(g,t,project,scale,w,h) {
    const a=t*.23+1, x=560+Math.cos(a)*330, y=420+Math.sin(a)*190;
    const [px,py]=project(x,y,16), [nx,ny]=project(x-Math.sin(a)*14,y+Math.cos(a)*14,16);
    if(px<-60 || px>w+60 || py<-50 || py>h+50) return;
    const flap=Math.sin(t*2.6)*5;
    g.save(); g.translate(px,py); g.rotate(Math.atan2(ny-py,nx-px)); g.scale(scale,scale);
    oval(g,2,18,22,9,"#10303766");
    path(g,[[-22,0],[-26,2],[-40,1+Math.sin(t*3)*3]],null,"#58666a",1.5);
    path(g,[[20,0],[10,-10-flap],[-6,-24-flap*1.4],[-14,-14],[-18,0],[-14,14],[-6,24+flap*1.4],[10,10+flap]],"#6d7f7b","#9db0a4",.9);
    path(g,[[18,0],[6,-5],[-10,0],[6,5]],"#8da39a");
    g.fillStyle="#1d2b30"; g.fillRect(12,-3,1.5,1.5); g.fillRect(12,2,1.5,1.5);
    g.restore();
  }
  function octopus(g,t,project,scale,x,y,tone) {
    const [px,py]=project(x,y,3);
    g.save(); g.translate(px,py); g.scale(scale,scale);
    oval(g,1,6,12,5,"#12333b80");
    for(let i=0;i<8;i++) {
      const a=Math.PI*.1+i*Math.PI*.8/7+Math.PI, curl=Math.sin(t*1.4+i*.9)*3.5;
      const sx=Math.cos(a)*5, sy=Math.sin(a)*2.2+3;
      g.beginPath(); g.moveTo(sx,sy);
      g.bezierCurveTo(sx*2+curl,sy+4,sx*2.7-curl,sy+9,sx*3.1+Math.cos(t+i)*2,sy+10+(i%2)*2);
      g.strokeStyle=tone; g.lineWidth=2.2; g.lineCap="round"; g.stroke();
    }
    oval(g,0,-2,7,6.2,tone,"#5c3a4a",.8); oval(g,-2,-4,2.6,1.7,"#ffffff40");
    g.fillStyle="#f0e0b0"; g.fillRect(-3.4,-1.6,2,2); g.fillRect(1.6,-1.6,2,2);
    g.fillStyle="#201512"; g.fillRect(-2.6,-1,1,1.2); g.fillRect(2.4,-1,1,1.2);
    g.restore();
  }
  function turtle(g,t,project,scale,w,h) {
    const a=-t*.19+.6, x=520+Math.cos(a)*280, y=380+Math.sin(a)*150;
    const [px,py]=project(x,y,26), [nx,ny]=project(x+Math.sin(a)*14,y-Math.cos(a)*14,26);
    if(px<-50 || px>w+50 || py<-50 || py>h+50) return;
    const paddle=Math.sin(t*2.1)*5;
    g.save(); g.translate(px,py); g.rotate(Math.atan2(ny-py,nx-px)); g.scale(scale,scale);
    oval(g,2,14,13,7,"#10303760");
    for(const side of [-1,1]) {
      path(g,[[4,side*4],[10,side*(11+paddle)],[3,side*(13+paddle)],[-2,side*5]],"#6c8a5a","#a1bb83",.7);
      path(g,[[-7,side*4],[-12,side*(8-paddle*.4)],[-8,side*(9-paddle*.4)]],"#6c8a5a");
    }
    oval(g,0,0,10,7,"#7e6b3d","#c3a96a",1); oval(g,-1,-1,6,4,"#9b8650");
    path(g,[[-8,0],[8,0]],null,"#5b4c2b",.8); path(g,[[0,-6],[0,6]],null,"#5b4c2b",.8);
    oval(g,12,0,3.6,3,"#7fa069"); g.fillStyle="#1d2b24"; g.fillRect(13,-1.8,1.2,1.2);
    g.restore();
  }
  function vents(g,t,d,project,scale,w,h) {
    const [wx,wy]=d.scene.wreck;
    for(let v=0;v<3;v++) {
      const vx=wx-120+v*130+noise(v,5)*40, vy=wy+120+noise(v,6)*70;
      const [bx,by]=project(vx,vy,0);
      if(bx<-20 || bx>w+20 || by<-120 || by>h+30) continue;
      oval(g,bx,by,7*scale,3*scale,"#0f2b31a0","#6c8c84",1);
      for(let i=0;i<9;i++) {
        const k=(t*.32+i/9+v*.3)%1, z=k*70, [px,py]=project(vx+Math.sin(k*9+i)*3,vy,z);
        const r=(1+k*2.3+(i%3)*.4)*scale;
        g.globalAlpha=(1-k)*.8;
        oval(g,px,py,r,r,"#cfeeea30","#e7fbf5",.9);
        g.fillStyle="#fff"; g.fillRect(px-r*.45,py-r*.5,Math.max(1,r*.4),Math.max(1,r*.4));
      }
      g.globalAlpha=1;
    }
  }
  function extras(g,t,d,project,scale,w,h) {
    const theme=d.site.theme;
    for(let i=0;i<7;i++) {
      const phase=t*.22+i*1.7, bx=130+noise(i,901)*(worldWidth-260), by=120+noise(i,902)*(worldHeight-240);
      const x=bx+Math.sin(phase)*45*(i%2?-1:1), y=by+Math.cos(phase*.7)*16;
      const [px,py]=project(x,y,0);
      if(px<-20 || px>w+20 || py<-20 || py>h+20) continue;
      crab(g,px,py,Math.cos(phase),t,i,scale*(.8+noise(i,903)*.35));
    }
    vents(g,t,d,project,scale,w,h);
    if(theme==="wreck" || theme==="temple") stingray(g,t,project,scale,w,h);
    if(theme==="reef" || theme==="temple") turtle(g,t,project,scale,w,h);
    if(theme==="reef") octopus(g,t,project,scale,700,620,"#b8606c");
    else if(theme==="cistern") octopus(g,t,project,scale,300,430,"#8d6fa3");
    else if(theme==="wreck") octopus(g,t,project,scale,870,470,"#c07a54");
  }
  // Each find is rasterised once into a small picture and drawn live, so recovering one never rebakes the seabed.
  const findSprites=new Map();
  function findSprite(id,scale,flat,ascii) {
    const key=id+"@"+scale;
    let sprite=findSprites.get(key);
    if(sprite) return sprite;
    const columns=Math.ceil(110*scale/cellX)+2, rows=Math.ceil(110*scale/cellY)+2;
    const grid={cellX,cellY,columns,rows}, pixels=ascii.buffer(grid);
    const cx=columns*cellX/2, cy=rows*cellY*.66;
    const mesh=Items.groundModel({item:id,x:0,y:0}).map(face=>({...face,
      vertices:face.vertices.map(([x,y,z])=>[x*37,y*37,z*37])}));
    ascii.raster(pixels,mesh,grid,(x,y,z)=>{ const [px,py,depth]=flat(x,y,z); return [cx+px,cy+py,depth]; });
    const image=picture(columns*cellX,rows*cellY,brush=>ascii.paintFigure(brush,grid,pixels,0,0,undefined,true,false));
    sprite={image,cx,cy};
    findSprites.set(key,sprite);
    return sprite;
  }
  const smooth=k=>k*k*(3-2*k);
  function loot(g,state,d,t,project,scale,flat,ascii) {
    const grab=d.grab, lift=13+Math.sin(t*2.4)*2.7;
    const ux=Math.cos(d.angle), uy=Math.sin(d.angle);
    for(const item of d.items) {
      if(state.recovered.has(d.site.name+item.i)) continue;
      const mine=grab?.item===item, a=mine?grab.age/grab.len:0;
      const {id}=item, color=Salvage.tiers[Items.catalog[id].rarity], k=(t+iSeed(item.i))%1;
      // Reach out, lift the find clear of the sand, then draw it into the hold under the sub.
      const reach=smooth(Works.clamp(a/.3)), raise=smooth(Works.clamp((a-.3)/.3)), carry=smooth(Works.clamp((a-.62)/.38));
      const wx=item.x+(d.x+ux*5-item.x)*carry, wy=item.y+(d.y+uy*5-item.y)*carry;
      const z=4+raise*15+(lift+2-19)*carry+(mine?0:Math.sin(t*2.1+item.i)*2);
      const [x,y]=project(wx,wy,z), [gx,gy]=project(item.x,item.y,0);
      const fade=mine?1-carry*.6:1, grow=mine?1-carry*.55:1;
      g.save(); g.globalAlpha=fade;
      const glow=g.createRadialGradient(x,y,1,x,y,23*scale*grow);
      glow.addColorStop(0,color+(mine?"96":"59")); glow.addColorStop(1,color+"00");
      oval(g,x,y,23*scale*grow,23*scale*grow,glow);
      if(mine) oval(g,gx,gy,(10+raise*7)*scale,(5+raise*3.4)*scale,"#0e2a3076");
      else oval(g,x,y+(14+k*2)*scale*.2,(12+k*9)*scale,(6+k*5)*scale,null,color+"8c",1.1);
      const sprite=findSprite(id,scale,flat,ascii), s=grow;
      g.drawImage(sprite.image,x-sprite.cx*s,y-sprite.cy*s,sprite.image.width*s,sprite.image.height*s);
      if(!mine) {
        const b=Math.sin(t*2.1+item.i)*3;
        path(g,[[x,y-26*scale+b],[x+3,y-30*scale+b],[x,y-34*scale+b],[x-3,y-30*scale+b]],color);
      }
      g.restore();
    }
  }
  function xray(g,state,d,project,scale,w,h,calm) {
    const age=d.elapsed-d.pulseAt;
    if(age>=Orbital.pulseDuration) return;
    const color="#9fffe1", sweep=.93, phase=Works.clamp(age/sweep);
    g.save();
    if(!calm && phase<1) {
      const r=Orbital.pulseRange*phase;
      const ring=Array.from({length:65},(_,i)=>{
        const a=i*Math.PI/32;
        return project(d.pulseOrigin.x+Math.cos(a)*r,d.pulseOrigin.y+Math.sin(a)*r,1);
      });
      g.globalAlpha=(1-phase)*.83;
      path(g,ring,"#74efd31c",color,1.8);
    }
    const alpha=Math.min(.92,(Orbital.pulseDuration-age)*.85);
    for(const {item,distance} of d.echoes) {
      if(state.recovered.has(d.site.name+item.i) || (!calm && phase<distance/Orbital.pulseRange)) continue;
      const [x,y]=project(item.x,item.y,5);
      const px=Works.clamp(x,18,w-18), py=Works.clamp(y,126,h-104);
      const fade=calm?alpha:alpha*(.88+Math.sin(age*8+item.i)*.12);
      g.globalAlpha=fade;
      if(px!==x || py!==y) {
        g.save(); g.translate(px,py); g.rotate(Math.atan2(y-py,x-px));
        path(g,[[9,0],[-5,-6],[-1,0],[-5,6]],"#1d5d61",color,1.4);
        g.restore(); continue;
      }
      const r=Works.clamp(16*scale,12,25);
      g.setLineDash([3,4]);
      oval(g,x,y,r*1.2,r*.78,"#227a842d",color,1.35);
      g.setLineDash([]);
      for(const side of [-1,1]) {
        path(g,[[x+r*side,y-5],[x+r*side,y-12],[x+r*.63*side,y-12]],null,color,1.4);
        path(g,[[x+r*side,y+5],[x+r*side,y+12],[x+r*.63*side,y+12]],null,color,1.4);
      }
      if(x>54 && x<w-54 && y>146 && y<h-110) {
        const label=Items.name(item.id);
        g.font="bold 10px monospace"; g.textAlign="center"; g.textBaseline="middle";
        const width=g.measureText(label).width+10;
        g.fillStyle="#123c47"; g.fillRect(x-width/2,y-32,width,15);
        g.fillStyle=color; g.fillText(label,x,y-24);
      }
    }
    g.restore();
  }
  // The recovery arm: shoulder on the bow, an elbow, and a two-finger claw that closes on the find.
  function arm(g,d,project,scale,t) {
    const grab=d.grab;
    if(!grab) return;
    const a=grab.age/grab.len, it=grab.item;
    const reach=smooth(Works.clamp(a/.3)), carry=smooth(Works.clamp((a-.62)/.38)), raise=smooth(Works.clamp((a-.3)/.3));
    const ux=Math.cos(d.angle), uy=Math.sin(d.angle), lift=13+Math.sin(t*2.4)*2.7;
    const shoulder=[d.x+ux*20,d.y+uy*20,lift+6];
    const wx=it.x+(d.x+ux*5-it.x)*carry, wy=it.y+(d.y+uy*5-it.y)*carry;
    const hand=[shoulder[0]+(wx-shoulder[0])*reach,shoulder[1]+(wy-shoulder[1])*reach,
      shoulder[2]+((4+raise*15+(lift-17)*carry)+3-shoulder[2])*reach];
    const elbow=[(shoulder[0]+hand[0])/2,(shoulder[1]+hand[1])/2,Math.max(shoulder[2],hand[2])+10*reach*(1-carry*.7)];
    const pts=[shoulder,elbow,hand].map(([x,y,z])=>project(x,y,z));
    g.save(); g.lineCap="round"; g.lineJoin="round";
    path(g,pts,null,"#122c33",6*scale);
    path(g,pts,null,"#c9a45e",3.6*scale);
    path(g,pts,null,"#f0d48f",1.2*scale);
    const [hx,hy]=pts[2], open=(1-smooth(Works.clamp((a-.24)/.1)))*5+1.5;
    const ang=Math.atan2(pts[2][1]-pts[1][1],pts[2][0]-pts[1][0]);
    for(const side of [-1,1]) {
      const fx=hx+Math.cos(ang+side*.7)*open*scale*1.8, fy=hy+Math.sin(ang+side*.7)*open*scale*1.8+scale*3;
      path(g,[[hx,hy],[fx,fy]],null,"#e5c47e",2.2*scale);
    }
    oval(g,pts[0][0],pts[0][1],3.4*scale,2.6*scale,"#e5c47e","#122c33",1);
    oval(g,hx,hy,2.3*scale,2.3*scale,"#fff1c1");
    g.restore();
  }
  const iSeed=i=>i*.27;
  const bottomStone=Works.mat([116,127,109]), capstone=Works.mat([146,149,117]);
  const rockKinds=[Works.mat([68,92,91]),Works.mat([116,127,109]),Works.mat([74,112,84]),Works.mat([150,128,96]),Works.mat([104,84,72]),Works.mat([88,104,112])];
  const basalt=Works.mat([68,92,91]), timber=Works.mat([103,82,62]), ochreWood=Works.mat([140,112,75]);
  const lamp=Works.mat([166,232,182]), dark=Works.mat([31,61,61]);
  function column(out,x,y,s,broken=false) {
    World.box(out,x,y,0,39*s,37*s,8*s,bottomStone);
    if(broken) {
      for(let i=0;i<5;i++) World.box(out,x+(noise(i,x)-.5)*49*s,y+(noise(i,y)-.5)*43*s,2*s,
        (5+i%3*4)*s,(7+i%4*3)*s,(4+i%3*4)*s,capstone,1,i*.9);
      return;
    }
    World.lathe(out,x,y,7*s,[[0,12*s],[6*s,12*s],[10*s,9*s],[51*s,7*s],[55*s,9*s]],10,capstone);
    World.box(out,x,y,60*s,27*s,25*s,6*s,bottomStone,.98);
    World.box(out,x,y,66*s,24*s,22*s,2*s,capstone);
  }
  function shipwreck(out,[x,y,a]) {
    const co=Math.cos(a), si=Math.sin(a);
    const at=(u,v,z)=>[x+u*co-v*si,y+u*si+v*co,z];
    const board=(u,v,z,l,w,h,k,angle=0)=>World.box(out,...at(u,v,z),l,w,h,k,1,a+angle);
    const plank=(verts,material)=>{
      const points=verts.map(p=>at(...p));
      World.surface(out,points,material); World.surface(out,points.slice().reverse(),material);
    };
    board(2,0,1,243,7,7,timber);
    for(let i=0;i<14;i++) {
      const u=-136+i*19, span=13+34*Math.sin((i+.5)/14*Math.PI), tips=12+noise(i,44)*18;
      if([4,7,11].includes(i)) continue;
      for(const side of [-1,1]) {
        plank([[u-3,side*6,2],[u+3,side*6,2],[u+3,side*span*.67,12],[u-3,side*span*.67,12]],ochreWood);
        plank([[u-3,side*span*.67,12],[u+3,side*span*.67,12],[u+3,side*span,tips],[u-3,side*span,tips]],ochreWood);
        board(u,side*span,tips-4,5,7,7,timber);
        if(noise(i,side)>.38) plank([[u-9,side*(span-4),tips*.65],[u+9,side*(span-4),tips*.65],
          [u+10,side*(span-8),5],[u-8,side*(span-8),5]],timber);
      }
    }
    for(const [u,v,angle] of [[-34,35,.44],[-44,38,-.7],[90,-32,.14],[103,21,.3],[19,-44,-.5]])
      board(u,v,5,70,5,5,timber,angle);
    board(-72,-3,7,26,18,5,ochreWood);
    board(71,2,8,30,21,5,ochreWood);
  }
  function terrainMesh(d) {
    const m=[], [rx,ry]=d.scene.ruins;
    shipwreck(m,d.scene.wreck);
    const anchors=d.site.theme==="cistern"?[[-75,-88],[12,-106],[92,-89]]:
      [[-92,-74],[-65,-122],[48,-122],[96,-70]];
    for(const [x,y] of anchors) column(m,rx+x,ry+y,.85);
    for(let i=0;i<6;i++) World.box(m,rx-80+i*27,ry-125,60,25,22,12,i%2?capstone:bottomStone,1,.06);
    for(const i of [-1,1]) World.box(m,rx+i*108,ry-13,1,36,66,14,basalt,1,i*.13);
    // Boulders are scattered well past the playable bounds, so there is no wall to mark where the seabed stops.
    const clear=[[250,658,85],...d.items.map(item=>[item.x,item.y,46]),...d.hazards.map(p=>[p.x,p.y,p.r+26]),
      [d.scene.wreck[0],d.scene.wreck[1],120],[rx,ry,150]];
    for(let i=0;i<230;i++) {
      const x=-340+noise(i,82)*(worldWidth+680), y=-340+noise(i,84)*(worldHeight+680);
      if(clear.some(([cx,cy,cr])=>Math.hypot(x-cx,y-cy)<cr)) continue;
      const outside=x<0 || y<0 || x>worldWidth || y>worldHeight;
      const r=(outside?9:4)+noise(i,8)**1.7*(outside?36:21), kind=rockKinds[Math.floor(noise(i,19)*rockKinds.length)];
      const lean=noise(i,7)*6, squat=.55+noise(i,23)*.5;
      World.lathe(m,x,y,.2,[[0,r*.7],[r*.3,r],[r*.72,r*.62*squat+r*.18],[r*1.05,r*.28*squat]],5+i%3,kind,lean);
      if(r>15) for(let j=0;j<3;j++) {
        const a=j*2.1+i, q=r*(.9+noise(i,j+40)*.5), pr=2+noise(i,j+50)*4.5;
        World.lathe(m,x+Math.cos(a)*q,y+Math.sin(a)*q,.2,[[0,pr*.7],[pr*.3,pr],[pr*.8,pr*.4]],5,kind,j);
      }
    }
    for(let i=0;i<11;i++) {
      const a=i*2.4,x=d.scene.wreck[0]+Math.cos(a)*(45+i*3)+55,y=d.scene.wreck[1]+Math.sin(a)*(38+i*4)+65;
      World.lathe(m,x,y,.2,[[0,5],[3,8],[11,9],[16,4],[19,5]],8,Works.mat(i%2?[149,104,73]:[162,123,83]));
    }
    return m;
  }
  const cellX=3, cellY=4;
  let bottomCache=null, bottomJob=null, subRaster=null;
  function readyBottom(d,state,scale,w,h,project,ascii,preparing) {
    // Finds are drawn live (see loot), so only a broken stone or rib changes the baked seabed.
    const changes=d.hazards.filter(p=>p.kind!=="net").map(p=>Number(p.broken)).join("");
    const kept=bottomCache;
    const usable=kept && kept.site===d.site && kept.scale===scale && kept.w===w && kept.h===h;
    if(usable && kept.changes===changes) return kept;
    if(bottomJob?.site!==d.site || bottomJob.scale!==scale || bottomJob.w!==w || bottomJob.h!==h || bottomJob.changes!==changes) {
      bottomJob={site:d.site,scale,w,h,changes,work:bakeBottom(d,state,scale,w,h,project,ascii,changes)};
    }
    // Never stall a frame: keep showing the last bake while the new one is built in small slices.
    const deadline=performance.now()+(preparing?5:3);
    do {
      const step=bottomJob.work.next();
      if(step.done) {
        bottomJob=null;
        return bottomCache=step.value;
      }
    } while(performance.now()<deadline);
    return usable?kept:null;
  }
  function* bakeBottom(d,state,scale,w,h,project,ascii,changes) {
    const ground=bottomCache?.site===d.site?bottomCache.ground:yield* seabed(d);

    // Bake at screen scale with enough room for the camera to travel end to end.
    // The depth grid covers the scenery only. Water outside it needs no depth.
    const [left]=project(0,worldHeight);
    const [right]=project(worldWidth,0), [,far]=project(worldWidth,worldHeight);
    const x0=Math.floor((left-145*scale)/cellX)*cellX, y0=Math.floor(-130*scale/cellY)*cellY;
    const columns=Math.ceil((right+145*scale-x0)/cellX), rows=Math.ceil((far+105*scale-y0)/cellY);
    const grid={cellX,cellY,columns,rows}, pixels=ascii.buffer(grid);
    const local=(x,y,z)=>{
      const [px,py,depth]=project(x,y,z);
      return [px-x0,py-y0,depth];
    };
    const mesh=terrainMesh(d);
    for(const prop of d.hazards) {
      if(prop.kind==="column") column(mesh,prop.x,prop.y,.8,prop.broken);
      else if(prop.kind==="rib") {
        if(prop.broken) {
          for(let j=0;j<5;j++) World.box(mesh,prop.x-19+j*8,prop.y+(noise(j,7)-.5)*23,1,13,3,2,timber,1,j*.73);
        } else {
          World.box(mesh,prop.x,prop.y,16,61,5,6,ochreWood,1,d.scene.wreck[2]+.45);
          for(const side of [-1,1]) World.box(mesh,prop.x+side*25,prop.y+side*11,1,7,6,20,timber,1,.4);
        }
      }
    }
    for(let i=0;i<mesh.length;i+=160) {
      ascii.raster(pixels,mesh.slice(i,i+160),grid,local);
      yield;
    }
    const x=Math.floor(Math.min(x0,left-w*.55)), y=Math.floor(Math.min(y0,-h*.60));
    const width=Math.ceil(Math.max(x0+columns*cellX,right+w*.57)-x);
    const height=Math.ceil(Math.max(y0+rows*cellY,far+h*.45)-y);
    const image=picture(width,height,g=>{
      g.fillStyle=bottomPalette[d.site.theme][2]; g.fillRect(0,0,width,height);
      g.save(); g.setTransform(axisX*scale,axisY*slope*scale,-axisY*scale,axisX*slope*scale,-x,-y);
      g.drawImage(ground,-apron,-apron); g.restore();
    });
    yield;
    const brush=image.getContext("2d",{willReadFrequently:true});
    brush.imageSmoothingEnabled=false;
    // Upload bands through the shared glyph painter to bound its scratch sheet.
    const band={cellX,cellY,columns,rows:32};
    for(let r=0;r<rows;r+=band.rows) {
      const start=r*columns, end=Math.min(rows,r+band.rows)*columns;
      ascii.paintFigure(brush,band,{glyphs:pixels.glyphs.subarray(start,end),colors:pixels.colors.subarray(start,end)},
        x0-x,y0-y+r*cellY,undefined,true,false);
      yield;
    }
    murk(brush,d,scale,x,y);
    return {site:d.site,scale,w,h,changes,ground,image,x,y,x0,y0,grid,depth:pixels.depth};
  }
  // Past the playable water, visibility closes in: the seabed sinks into deep colour on every side, so no edge shows.
  function murk(g,d,scale,x,y) {
    const deep=bottomPalette[d.site.theme][2], far=3000, near=-70, full=300;
    const [r,gr,b]=[1,3,5].map(i=>parseInt(deep.slice(i,i+2),16)).map(v=>Math.round(v*.42));
    const rgb=`rgb(${r},${gr},${b})`, clear=`rgba(${r},${gr},${b},0)`, solid=`rgba(${r},${gr},${b},.97)`;
    g.save();
    g.setTransform(axisX*scale,axisY*slope*scale,-axisY*scale,axisX*slope*scale,-x,-y);
    const fade=(x0,y0,x1,y1,rx,ry,rw,rh)=>{
      const f=g.createLinearGradient(x0,y0,x1,y1);
      f.addColorStop(0,clear); f.addColorStop(full/(full-near),solid); f.addColorStop(1,solid);
      g.fillStyle=f; g.fillRect(rx,ry,rw,rh);
    };
    const W=worldWidth,H=worldHeight;
    fade(0,0,-(full-near),0,-far,-far,far,H+2*far);                  // west
    fade(W,0,W+(full-near),0,W,-far,far,H+2*far);                    // east
    fade(0,0,0,-(full-near),-far,-far,W+2*far,far);                  // north
    fade(0,H,0,H+(full-near),-far,H,W+2*far,far);                    // south
    g.restore();
  }
  function drawSub(g,scene,project,ox,oy,d,t,ascii) {
    const mesh=[];
    const lift=13+Math.sin(t*2.4)*2.7;
    Works.subModel(mesh,d.x,d.y,lift,d.angle,31);
    const ux=Math.cos(d.angle),uy=Math.sin(d.angle);
    for(const s of [-1,1]) {
      const x=d.x+ux*25-uy*s*10, y=d.y+uy*25+ux*s*10;
      World.box(mesh,x,y,lift+9,4,4,2,lamp,1,d.angle);
      const bx=d.x-ux*23-uy*s*14, by=d.y-uy*23+ux*s*14;
      World.box(mesh,bx,by,lift+6,6,6,5,dark,1,d.angle);
      World.box(mesh,bx,by,lift+7,1,7+Math.abs(Math.sin(t*19))*4,1,capstone,1,d.angle);
    }
    const scale=scene.scale, [px,py]=project(d.x,d.y);
    const c0=Math.floor((px-68*scale-scene.x0)/cellX), r0=Math.floor((py-85*scale-scene.y0)/cellY);
    const x=scene.x0+c0*cellX,y=scene.y0+r0*cellY;
    if(!subRaster || subRaster.scale!==scale) {
      const grid={cellX,cellY,columns:Math.ceil(136*scale/cellX)+2,rows:Math.ceil(129*scale/cellY)+2};
      subRaster={scale,grid,pixels:ascii.buffer(grid)};
    }
    const {grid,pixels}=subRaster, source=scene.grid;
    pixels.depth.fill(-Infinity); pixels.glyphs.fill(0);
    const from=Math.max(0,c0), to=Math.min(source.columns,c0+grid.columns);
    if(from<to) for(let r=Math.max(0,r0);r<Math.min(source.rows,r0+grid.rows);r++) {
      const begin=r*source.columns;
      pixels.depth.set(scene.depth.subarray(begin+from,begin+to),(r-r0)*grid.columns+from-c0);
    }
    ascii.raster(pixels,mesh,grid,(u,v,z)=>{
      const [sx,sy,depth]=project(u,v,z);
      return [sx-x,sy-y,depth];
    });
    ascii.paintFigure(g,grid,pixels,ox+x,oy+y,undefined,true,false);
  }
  function bubbles(g,w,h,k,t,calm) {
    const mask=Math.sin(k*Math.PI), fill=g.createLinearGradient(0,0,0,h);
    fill.addColorStop(0,"#19434a"); fill.addColorStop(.51,"#173b43"); fill.addColorStop(1,"#09252e");
    g.save(); g.globalAlpha=Math.min(1,mask*1.33);
    g.fillStyle=fill; g.fillRect(0,0,w,h);
    if(!calm) {
      mist ??= picture(128,128,brush=>{
        const glow=brush.createRadialGradient(64,64,1,64,64,64);
        glow.addColorStop(0,"#b4e1c354"); glow.addColorStop(1,"#b4e1c300");
        brush.fillStyle=glow; brush.fillRect(0,0,128,128);
      });
      for(let j=0;j<5;j++) {
        const x=w*(.07+j*.22)+Math.sin(k*5+j)*w*.065, y=h*(1.1-k*1.07);
        const r=Math.min(w*.33,h*.64);
        g.drawImage(mist,x-r,y-r,2*r,2*r);
      }
      for(let i=0;i<230;i++) {
        const stream=i%7, y=((noise(i,84)-k*(1+stream*.23)+5)%1)*h;
        const size=.35+noise(i,23)**3*Math.min(12,w*.021);
        const x=w*(.05+stream*.145)+(noise(i,72)-.5)*(23+y*.14)+Math.sin(i+t*4+y*.018)*10;
        const shine=(1-y/h)*.46+.12;
        g.fillStyle=`rgba(183,233,218,${shine*.45})`;
        g.fillRect(Math.floor(x),Math.floor(y),Math.max(1,size*.56),Math.max(1,size*1.45));
        g.fillStyle=`rgba(220,246,225,${shine})`;
        g.fillRect(Math.floor(x),Math.floor(y)-1,Math.max(1,size*.33),1);
        if(size>2) {
          g.strokeStyle=`rgba(215,246,220,${shine})`; g.lineWidth=.8;
          g.beginPath(); g.moveTo(x-size*.43,y+size*.8);
          g.quadraticCurveTo(x-size*.9,y-size*.67,x+size*.24,y-size*.64); g.stroke();
        }
      }
    }
    g.restore();
  }
  function dive(canvas,state,time,calm,ascii) {
    const g=canvas.getContext("2d",{willReadFrequently:true}), cssW=canvas.clientWidth,cssH=canvas.clientHeight;
    if(!cssW || !cssH) return;
    // The exposed glyphs and water detail read at CSS-pixel resolution.
    const density=Math.min(1,1280/cssW,800/cssH);
    const w=Math.round(cssW*density),h=Math.round(cssH*density);
    if(canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    const d=state.dive, t=calm?0:d.elapsed;
    const transition=state.phase!=="bottom", k=transition?Works.clamp(state.age/(Salvage.duration[state.phase]*(calm?.52:1))):1;
    const visible=state.phase==="bottom" || state.phase==="descending" && k>.4 || state.phase==="rising" && k<.60;
    const scale=w<h?Math.max(.73*density,h/752):Math.max(w/1000,h/530);
    const su=axisX*scale, sv=axisY*scale, sy=slope*scale;
    const flat=(x,y,z=0)=>[x*su-y*sv,(x*axisY+y*axisX)*sy-z*rise*scale,(x*axisY+y*axisX)*rise+z*slope];
    const descending=state.phase==="descending";
    const scene=visible || descending?readyBottom(d,state,scale,w,h,flat,ascii,descending):null;
    if(visible && scene) {
      const [cx,cy]=flat(d.x,d.y);
      const ox=Math.round(w*(w<h?.44:.49)-cx),oy=Math.round(h*.58-cy);
      const project=(x,y,z=0)=>{
        const [px,py,depth]=flat(x,y,z);
        return [ox+px,oy+py,depth];
      };
      g.drawImage(scene.image,-scene.x-ox,-scene.y-oy,w,h,0,0,w,h);
      caustics(g,t,project,scale,w,h,d.site.theme);
      seagrass(g,t,d,project,scale,w,h);
      fauna(g,t,d,project,scale,w,h);
      extras(g,t,d,project,scale,w,h);
      g.save(); g.transform(su,axisY*sy,-sv,axisX*sy,ox,oy);
      for(const p of d.hazards) if(p.kind==="net") net(g,p,t,d.snag===p);
      subShadow ??= picture(94,78,brush=>{
        brush.translate(47,39); brush.scale(1,39/47);
        const shade=brush.createRadialGradient(0,0,6,0,0,47);
        shade.addColorStop(0,"#123336b0"); shade.addColorStop(1,"#12333600");
        oval(brush,0,0,47,47,shade);
      });
      g.drawImage(subShadow,d.x-38,d.y-33);
      if(d.sediment>0) for(let i=0;i<17;i++) {
        const a=i*2.4,r=(1-d.sediment)*65, x=d.x+Math.cos(a)*r,y=d.y+Math.sin(a)*r;
        oval(g,x,y,6+noise(i,30)*12,4+noise(i,31)*6,`rgba(172,151,102,${d.sediment*.27})`);
      }
      g.restore();
      drawSub(g,scene,flat,ox,oy,d,t,ascii);
      tangle(g,d,project,scale,t);
      const ux=Math.cos(d.angle),uy=Math.sin(d.angle);
      const head=project(d.x+ux*24,d.y+uy*24,22), lamps=Market.value(state,"lamps")/100, far=project(d.x+ux*205*lamps,d.y+uy*205*lamps);
      const beam=g.createLinearGradient(head[0],head[1],far[0],far[1]);
      beam.addColorStop(0,"#e9f4b74e"); beam.addColorStop(.40,"#d6f5b42b"); beam.addColorStop(1,"#a7dcad00");
      const edge=side=>project(d.x+ux*206*lamps-uy*side*56*Math.sqrt(lamps),d.y+uy*206*lamps+ux*side*56*Math.sqrt(lamps));
      g.globalCompositeOperation="screen";
      path(g,[head,edge(-1),far,edge(1)],beam);
      g.globalCompositeOperation="source-over";
      if(!calm) for(let i=0;i<42;i++) {
        const k=(t*(.14+i%5*.035)+noise(i,8))%1, near=i<13;
        const x=near?d.x-ux*(31+k*54)+uy*(noise(i,32)-.5)*27:noise(i,67)*worldWidth;
        const y=near?d.y-uy*(31+k*54)-ux*(noise(i,32)-.5)*27:noise(i,81)*worldHeight;
        const [px,py]=project(x+Math.sin(t+i)*4,y,near?12+k*45:7+k*45);
        g.fillStyle=near?`rgba(205,237,204,${.65*(1-k)})`:"#c3d8c231";
        g.fillRect(Math.floor(px),Math.floor(py),i%4===0?2:1,near?2:1);
      }
      loot(g,state,d,t,project,scale,flat,ascii);
      arm(g,d,project,scale,t);
      if(d.stowed>0) {
        const [sx,sy]=project(d.x,d.y,16), r=(1-d.stowed)*34+12;
        g.save(); g.globalAlpha=d.stowed*.8;
        oval(g,sx,sy,r*scale*1.3,r*scale*.8,null,"#ffe4a6",2);
        g.restore();
      }
      const next=d.items.filter(item=>!state.recovered.has(d.site.name+item.i))
        .sort((a,b)=>Salvage.gap(a,d)-Salvage.gap(b,d))[0];
      if(next && (!d.echoes.length || d.elapsed-d.pulseAt>=Orbital.pulseDuration)) {
        const [x,y]=project(next.x,next.y,4);
        const clippedX=Works.clamp(x,15,w-15),clippedY=Works.clamp(y,118,h-95);
        if(x!==clippedX || y!==clippedY) {
          const a=Math.atan2(y-clippedY,x-clippedX), color=Salvage.tiers[Items.catalog[next.id].rarity];
          g.save(); g.translate(clippedX,clippedY); g.rotate(a);
          path(g,[[8,0],[-6,-5],[-3,0],[-6,5],[8,0]],color,"#082f36",1.3);
          g.restore();
        }
      }
      if(state.phase==="bottom") xray(g,state,d,project,scale,w,h,calm);
    } else {
      g.fillStyle=state.phase==="descending"?"#18454d":"#235867"; g.fillRect(0,0,w,h);
    }
    if(transition) bubbles(g,w,h,k,time,calm);
  }
  function preview(canvas,design,angle,outfit) {
    const g=canvas.getContext("2d",{willReadFrequently:true}),w=canvas.width,h=canvas.height;
    g.clearRect(0,0,w,h);
    const horizon=g.createLinearGradient(0,0,0,h);
    horizon.addColorStop(0,"#102c33"); horizon.addColorStop(1,"#194b50");
    g.fillStyle=horizon; g.fillRect(0,0,w,h);
    const scale=Math.min(w/26,h/16), p=(x,y,z)=>[w/2+(x-y)*scale*.71,h*.71+(x+y)*scale*.31-z*scale*.83];
    for(let i=-16;i<17;i+=2) {
      path(g,[p(i,-16,0),p(i,16,0)],null,"#8fd7bb22");
      path(g,[p(-16,i,0),p(16,i,0)],null,"#8fd7bb22");
    }
    const mesh=Works.ship(Works.sections.length,0,0,angle,[],null,design,null,outfit);
    mesh.sort((a,b)=>a.vertices.reduce((sum,[x,y,z])=>sum+x+y+.66*z,0)-b.vertices.reduce((sum,[x,y,z])=>sum+x+y+.66*z,0));
    for(const f of mesh) {
      const light=.4+.6*f.light;
      const rgb=f.material.color.map(c=>Math.min(255,Math.round(c*light)));
      path(g,f.vertices.map(v=>p(...v)),`rgb(${rgb.join(",")})`);
    }
  }
  return {radar,scope,splash,dive,diveDirection,preview,matePortrait};
})();
