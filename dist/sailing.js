"use strict";

const Sailing=(()=>{
  const ports=[
    {name:"Mandrač landing",land:{x:17.5,y:62.5},water:{x:17.5,y:65.5}},
    {name:"St Nicholas Island",land:{x:38.5,y:83.5},water:{x:38.5,y:80.5}},
    {name:"Gull Islet",land:{x:108.5,y:105.5},water:{x:108.5,y:102.5}},
    {name:"Hvar harbour",land:{x:-34.5,y:105.5},water:{x:-34.5,y:102.5}}
  ];
  const islands=[
    {x:38,y:92,rx:10,ry:7,port:ports[1]},
    {x:108,y:113,rx:7,ry:6,port:ports[2]},
    {x:-28,y:120,rx:34,ry:12,port:ports[3]}
  ];
  function portForLand(point) {
    const island=islands.find(i=>Math.abs(point.x-i.x)<=i.rx+3 &&
      point.y>=Math.min(i.port.land.y-.5,i.y-i.ry-2) && point.y<=i.y+i.ry+3);
    return island?.port || ports[0];
  }
  // Centres allow the liner to turn through any heading. The tender meets its seaward side.
  const berths=[
    {name:"Split cruise berth",port:ports[0],water:{x:21.5,y:74.5},tender:{x:21.5,y:70.5}},
    {name:"Hvar cruise berth",port:ports[3],water:{x:-34.5,y:98.5},tender:{x:-34.5,y:94.5}}
  ];
  const shoals=[
    {x:4.5,y:-126.5,r:1.15}, {x:-8.5,y:-131.5,r:1.45},
    {x:54.5,y:74.5,r:1.35}, {x:67.5,y:100.5,r:1.55}, {x:-6.5,y:83.5,r:1.3}
  ].map((h,id)=>({...h,id,shoal:true}));
  const yardPort={name:"Brodosplit slip",land:{x:21.5,y:-102.5},water:{x:17.5,y:-102.5}};
  const stations=[
    {x:34.5,y:-98.5,name:"the foreman’s bench",action:"Lay the keel",hint:"Mark the frame and lower the hull onto the cradle.",duration:2.5},
    {x:32.5,y:-102.5,name:"the fitting crane",action:"Fit the cabin",hint:"Lower the cabin onto the deck and fit the wheelhouse.",duration:2.65},
    {...yardPort.land,name:"the launch winch",action:"Launch the pilot boat",hint:"Release the cradle and guide the boat down the slip.",duration:3.2}
  ];
  // Marina Spinut, in the curve of Poljud Bay: two timber jetties with four
  // boats the hero can take out. Rows are jetty tiles; `side` is the berth.
  const jetties=[-55,-45];
  const marina=[
    {kind:"catamaran",title:"Catamaran Bura",top:8.8,jetty:0,side:-1},
    {kind:"speedboat",title:"Speedboat Jugo",top:11,jetty:0,side:1},
    {kind:"yacht",title:"Yacht Maestral",top:8.4,jetty:1,side:-1},
    {kind:"gajeta",title:"Gajeta Tramuntana",top:6.8,jetty:1,side:1}
  ].map(spec=>{
    const row=jetties[spec.jetty], x=-22.5;
    const home={name:spec.title+" berth",land:{x,y:row+(spec.side<0?.5:1.5)},
      water:{x,y:row+(spec.side<0?-1.5:3.5)}};
    return {...spec,home};
  });
  const wreck={x:79.5,y:127.5,name:"Wreck of the Sirena"};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=t=>Math.max(0,Math.min(1,t));

  // ------------------------------------------------------------------ waves
  // Transient waves on the sea, never baked: rings of swell and foam that
  // spread from a ship going down or a blast in the water, and the wake a
  // boat leaves under way (a V of foam from the stern, churn behind the
  // screw, small ripples, a bow wave). game.js steps them each frame and
  // draws them after the sea and before the terrain pages, so land, quays and
  // moored hulls cover them. Counts are capped and nothing is allocated per
  // frame beyond the samples themselves.
  const waves=(()=>{
    const rings=[], trails=[], slicks=[], bows=new Map(), last=new WeakMap();
    const maxRings=36, maxTrail=150;
    function ring(area,x,y,{rx=0,ry=rx,speed=2.2,life=3,crests=3,gap=.6,foam=0,strength=1,delay=0}={}) {
      if(rings.length>=maxRings) rings.shift();
      rings.push({area,x,y,rx,ry,speed,life,crests,gap,foam,strength,delay,age:0,seed:(Math.floor(x*7)*131+Math.floor(y*7)*17)&1023});
    }
    // Called every step for a boat that may be under way. `length` is the
    // distance from the middle to the stern, `beam` the half width.
    function wake(area,b,dt,{length=1.6,beam=.7,big=false}={}) {
      const was=last.get(b);
      last.set(b,{x:b.x,y:b.y});
      if(!was || dt<=0) return;
      const moved=Math.hypot(b.x-was.x,b.y-was.y), speed=moved/dt;
      if(speed<.6 || moved>3) { bows.delete(b); return; }
      const fx=-Math.sin(b.angle), fy=Math.cos(b.angle);
      bows.set(b,{area,x:b.x,y:b.y,fx,fy,speed,beam,length,big,fresh:true});
      const state=b.wakeState ??= {carry:0,count:0};
      state.carry+=moved;
      const spacing=big?.42:.26;
      while(state.carry>=spacing) {
        state.carry-=spacing;
        const back=length+state.carry;
        if(trails.length>=maxTrail) trails.shift();
        trails.push({area,x:b.x-fx*back,y:b.y-fy*back,fx,fy,speed:Math.min(speed,9),beam,big,
          age:0,life:big?4.2:2.8,ripple:state.count++%4===0,seed:state.count*37&1023});
      }
    }
    // Fuel oil over a sunken hull: spreads for half a minute, then stays
    // until Restart.
    function slick(area,x,y,rx,ry,size=1) {
      if(slicks.length>=24) slicks.shift();
      slicks.push({area,x,y,rx,ry,size,age:0,seed:(Math.floor(x)*31+Math.floor(y)*7)&1023});
    }
    function step(dt) {
      for(const o of slicks) o.age+=dt;
      for(const r of rings) { if(r.delay>0) r.delay-=dt; else r.age+=dt; }
      for(let i=rings.length-1;i>=0;i--) if(rings[i].age>=rings[i].life) rings.splice(i,1);
      for(const s of trails) s.age+=dt;
      for(let i=trails.length-1;i>=0;i--) if(trails[i].age>=trails[i].life) trails.splice(i,1);
      for(const [b,bow] of bows) { if(!bow.fresh) bows.delete(b); else bow.fresh=false; }
    }
    function reset() { rings.length=0; trails.length=0; slicks.length=0; bows.clear(); }
    // Draw on the world canvas. project(x,y,z) gives canvas units; `seen`
    // culls by tile position and reach. Crests are short horizontal dashes
    // snapped to the 6×4 cells of the sea pattern (Dalmatia.drawSea), so
    // they read as the same pixels as the water.
    // Foam white, a lit wave face in a paler teal than the water, and the
    // shadowed trough under it (the water itself runs #286f83 to #398a98).
    const crest=["#e9fbf6","#bfe6e0","#8fcbc8"], trough="#185a70", face="#5fb2b6";
    function draw(ctx,area,project,seen,calm) {
      const dash=(x,y,w,h,color,alpha,dy=0)=>{
        if(alpha<=.02) return;
        const [u,v]=project(x,y,0), W=Math.max(6,Math.round(w/6)*6);
        ctx.globalAlpha=Math.min(1,alpha);
        ctx.fillStyle=color;
        ctx.fillRect(Math.round((u-W/2)/6)*6,Math.round(v/2)*2+dy,W,h);
      };
      // One piece of a wave: the lit face with its trough below, and a white
      // lip on some of them.
      const swell=(x,y,w,alpha,lip)=>{
        dash(x,y,w,4,trough,alpha*.55,4);
        dash(x,y,w,4,face,alpha*.8);
        if(lip) dash(x,y,w*.6,2,crest[0],alpha*.75);
      };
      ctx.save();
      // Oil: a dark film with iridescent streaks, under everything else.
      const sheen=["#43345a","#2f5b57","#7d6c2e","#5b3f5e","#356a78","#6b5a3c"];
      for(const o of slicks) {
        const spread=.55+.45*Math.min(1,o.age/30), rx=(o.rx+1.5)*spread*(1+o.size*.5), ry=(o.ry+1.5)*spread*(1+o.size*.5);
        if(o.area!==area || !seen(o.x,o.y,Math.max(rx,ry)+1)) continue;
        const film=Math.min(1,o.age/2);
        for(let i=0;i<Math.round(40+90*o.size);i++) {
          const a=World.noise(i,1,o.seed)*Math.PI*2, r=Math.sqrt(World.noise(i,2,o.seed));
          const x=o.x+Math.cos(a)*rx*r, y=o.y+Math.sin(a)*ry*r;
          const w=12+World.noise(i,3,o.seed)*18;
          dash(x,y,w,4,"#0f2a33",film*.38);
          if(i%2===0) dash(x+.15,y,w*.7,2,sheen[i%sheen.length],film*(.6+.3*(1-r)));
        }
      }
      for(const r of rings) {
        if(r.area!==area || r.delay>0 || !seen(r.x,r.y,r.rx+r.speed*r.life+1)) continue;
        const t=r.age/r.life, fade=r.strength*(1-t)*(1-t*.4);
        for(let k=0;k<r.crests;k++) {
          // Under reduced motion one still ring shows for the first half.
          if(calm && (k>0 || t>.5)) break;
          const grow=calm?1.2:r.speed*r.age-k*r.gap;
          if(grow<0 || r.rx+grow<.05) continue;
          const rx=r.rx+grow, ry=r.ry+grow, n=Math.min(150,Math.max(14,Math.round((rx+ry)*6)));
          const a=fade*(1-k*.22), foamy=r.foam>0 && k===0 && r.age<r.foam;
          for(let i=0;i<n;i++) {
            if(World.noise(i,k,r.seed)<.22+t*.3) continue;
            const angle=(i+World.noise(i,k+7,r.seed)*.5)/n*Math.PI*2;
            const x=r.x+Math.cos(angle)*rx, y=r.y+Math.sin(angle)*ry;
            const w=12+World.noise(i,k+3,r.seed)*20*(1-t*.5);
            if(foamy) {
              const f=1-r.age/r.foam;
              dash(x,y,w,4,trough,a*.45,4);
              dash(x,y,w+6,4,crest[0],a*(.55+.45*f));
              if(World.noise(i,k+5,r.seed)>.55) dash(x-Math.cos(angle)*.15,y-Math.sin(angle)*.15,w*.6,2,"#ffffff",a*f);
            } else swell(x,y,w,a,k===0 && World.noise(i,k+5,r.seed)>.5);
          }
        }
      }
      // The wake: each sample spreads sideways as it ages, so the line of
      // them opens into a V behind the boat.
      for(const s of trails) {
        if(s.area!==area || !seen(s.x,s.y,4)) continue;
        const t=s.age/s.life, fade=Math.pow(1-t,1.4), nx=-s.fy, ny=s.fx;
        const out=s.beam*.8+(calm?.4:s.age*s.speed*.34);
        for(const side of [-1,1]) {
          const x=s.x+nx*out*side, y=s.y+ny*out*side;
          const w=(s.big?18:12)+World.noise(s.seed,side+2,3)*10;
          if(t<.3) { dash(x,y,w,4,trough,fade*.45,4); dash(x,y,w,4,crest[0],fade*.9); }
          else swell(x,y,w,fade,t<.55);
          if(s.big && t<.6) swell(x-nx*side*.45,y-ny*side*.45,w*.7,fade*.7,false);
        }
        // Churn behind the screw: broken white water along the track.
        if(!calm && s.age<(s.big?1.6:.9)) {
          const k=1-s.age/(s.big?1.6:.9), count=s.big?4:2;
          for(let i=0;i<count;i++) {
            const across=(World.noise(s.seed,i,11)-.5)*s.beam*(1.1+s.age*.8);
            const along=(World.noise(s.seed,i,13)-.5)*.3;
            dash(s.x+nx*across+s.fx*along,s.y+ny*across+s.fy*along,6+World.noise(s.seed,i,17)*8,4,i%2?crest[0]:"#ffffff",k*.85);
          }
        }
        // Every few samples a small ripple rings out from the track.
        if(s.ripple && !calm && s.age<1.6) {
          const rr=.25+s.age*.7, a=(1-s.age/1.6)*.5;
          for(let i=0;i<10;i++) {
            const angle=i/10*Math.PI*2+s.seed;
            dash(s.x+Math.cos(angle)*rr,s.y+Math.sin(angle)*rr,6,2,crest[1],a);
          }
        }
      }
      // Bow wave: foam pushed out either side of the stem, longer with speed.
      for(const bow of bows.values()) {
        if(bow.area!==area || !seen(bow.x,bow.y,6)) continue;
        const nx=-bow.fy, ny=bow.fx, reach=bow.big?5.1:1.65, strength=Math.min(1,bow.speed/5);
        for(let i=0;i<(bow.big?6:3);i++) for(const side of [-1,1]) {
          const back=i*(bow.big?.45:.22), spread=bow.beam*(.25+i*.22);
          const x=bow.x+bow.fx*(reach-back)+nx*spread*side, y=bow.y+bow.fy*(reach-back)+ny*spread*side;
          dash(x,y,(bow.big?14:8)-i,i?2:4,i?crest[1]:crest[0],strength*(1-i/(bow.big?7:4))*.9);
        }
      }
      ctx.restore();
    }
    return {ring,wake,slick,step,reset,draw,rings,trails,slicks};
  })();
  function stamp(fill,place,tile) {
    // Jetties run out from the shore; a stone breakwater keeps the swell off.
    const onSea=(x,y,w,d,code)=>{
      for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)==="~") fill(i,j,1,1,code);
    };
    for(const row of jetties) {
      onSea(-27,row,18,2,"j");
      place("bollard",-27,row,1,1,"m");
    }
    onSea(-34,-63,2,23,"k"); onSea(-32,-63,24,2,"k");
    for (const {x:cx,y:cy,rx,ry} of islands) {
      for(let y=cy-ry-1;y<=cy+ry+1;y++) for(let x=cx-rx-1;x<=cx+rx+1;x++) {
        const a=Math.atan2((y-cy)/ry,(x-cx)/rx);
        const coast=1+.085*Math.sin(3*a+.6)+.065*Math.cos(5*a);
        const r=Math.hypot((x-cx)/rx,(y-cy)/ry);
        if(r<coast) fill(x,y,1,1,r>coast-.17?"k":"g");
      }
    }
    fill(38,83,2,6,"j"); fill(38,89,2,5,"s"); fill(39,93,5,2,"q");
    place("islandChapel",40,89,4,4,"c");
    place("olive",32,91,2,2,"t"); place("olive",35,95,2,2,"t");
    place("house",34,88,3,2,"h",5); place("bench",41,94,2,1,"m");
    fill(108,105,2,5,"j"); fill(108,110,2,5,"p");
    place("islandChapel",105,112,3,3,"c",1);
    // Hvar's long limestone island, a paved waterfront and the lanes up to Fortica.
    fill(-42,105,15,6,"q"); fill(-41,110,15,7,"s");
    fill(-36,113,16,3,"q"); fill(-38,114,2,13,"p"); fill(-45,125,9,2,"p");
    place("loggia",-42,111,7,2,"h"); place("islandChapel",-24,110,4,4,"c");
    place("tower",-20,111,2,2,"c");
    for(const [x,y,v] of [[-46,114,4],[-33,117,2],[-27,117,5],[-18,115,1],[-46,119,3]])
      place("house",x,y,4,3,"h",v);
    for(const x of [-41,-29]) place("bollard",x,105,1,1,"m");
    for(const x of [-40,-31]) place("palm",x,108,1,1,"t");
    place("bastion",-46,122,6,3,"w"); place("rampart",-40,122,6,1,"w");
    place("guard",-35,122,2,2,"c");
    for(const [x,y] of [[-53,118],[-50,122],[-13,112],[-7,117],[-3,120],[-12,126]])
      place("pine",x,y,2,2,"t");
    for(const [x,y] of [[-21,122],[-16,123],[-11,119]]) place("lavender",x,y,4,2,"t");
    place("wreck",77,126,5,3,null);
  }
  function create(area) {
    // Reserve water on both sides of the keel, including the decorative moorings.
    const {west,north,width,height}=area;
    const index=(x,y)=>(y-north)*width+x-west;
    const sea=(x,y)=>area.tile(x,y)==="~" && !area.mooredHulls.has(y*area.width+x);
    const reefs=shoals.filter(h=>sea(Math.floor(h.x),Math.floor(h.y)));
    const reefNear=(x,y,margin=0)=>reefs.some(h=>Math.hypot(x-h.x,y-h.y)<h.r+margin);
    const water=(x,y)=>sea(x,y) && !reefNear(x+.5,y+.5,.45);
    // A summed-area table gives both hulls a clearance mask, including room to turn.
    const stride=width+1, blocked=new Uint32Array(stride*(height+1));
    // Rebuilt when a moored hull goes down and frees its water (`refresh`).
    function survey() {
      for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
        const k=(y+1)*stride+x+1;
        blocked[k]=Number(!water(west+x,north+y))+blocked[k-1]+blocked[k-stride]-blocked[k-stride-1];
      }
    }
    survey();
    const tender={maritime:true,hp:1}, cruise={maritime:true,cruise:true,hp:1};
    const workboat={maritime:true,workboat:true,hp:1};
    const yard={stage:0,age:null,x:yardPort.land.x,y:yardPort.land.y,yard:true};
    const fleet=marina.map(spec=>({...spec,maritime:true,marina:true,hp:1}));
    let boat;
    let transferBerth;
    function clearance(x,y,r) {
      const col=x-west,row=y-north;
      if(col<r || row<r || col+r>=width || row+r>=height) return false;
      const lo=(row-r)*stride,hi=(row+r+1)*stride;
      return blocked[hi+col+r+1]-blocked[lo+col+r+1]-blocked[hi+col-r]+blocked[lo+col-r]===0;
    }
    function hullGap(point) {
      const dx=point.x-cruise.x,dy=point.y-cruise.y,c=Math.cos(cruise.angle),s=Math.sin(cruise.angle);
      return Math.hypot(Math.max(0,Math.abs(dx*c+dy*s)-1.5),Math.max(0,Math.abs(dy*c-dx*s)-5.2));
    }
    function open(x,y) {
      const point={x:x+.5,y:y+.5};
      return clearance(x,y,boat===cruise?6:1) && (boat===cruise || cruise.sink || hullGap(point)>1.65) &&
        (boat===workboat || !workboat.launched || workboat.sink || distance(point,workboat)>2) &&
        (boat!==workboat || distance(point,tender)>2) &&
        fleet.every(v=>v===boat || v.sink || distance(point,v)>2);
    }
    const pass=(a,b)=>{
      const n=Math.max(1,Math.ceil(distance(a,b)*5)); let px=Math.floor(a.x),py=Math.floor(a.y);
      for(let i=1;i<=n;i++) {
        const x=Math.floor(a.x+(b.x-a.x)*i/n),y=Math.floor(a.y+(b.y-a.y)*i/n);
        if(!open(x,y) || (px!==x && py!==y && (!open(x,py)||!open(px,y)))) return false;
        px=x;py=y;
      }
      return true;
    };
    const condition=()=>({hull:100,sink:0,speed:0,impact:0,impactSide:1,splash:null,direct:false,aground:null,wake:[],shoalAhead:false,scuttled:false,rung:false});
    // Water within two tiles of any shore is too shallow for the liner's keel.
    // The marina boats and the tender draw little enough to ignore it.
    const shallow=new Uint8Array(width*height);
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;x++) {
      if(area.tile(x,y)==="~") continue;
      for(let j=Math.max(north,y-2);j<=Math.min(north+height-1,y+2);j++)
        for(let i=Math.max(west,x-2);i<=Math.min(west+width-1,x+2);i++) if(area.tile(i,j)==="~") shallow[index(i,j)]=1;
    }
    const isShallow=(x,y)=>{
      const i=Math.floor(x),j=Math.floor(y);
      return i>=west && j>=north && i<west+width && j<north+height && !!shallow[index(i,j)];
    };
    // Where the keel and bilges of the liner would touch, heading along (ux,uy).
    function grounding(point,ux,uy,margin=0) {
      for(const along of [-5.2,-2.6,0,2.6,5.2]) for(const side of Math.abs(along)>5?[0]:[-1.2,0,1.2]) {
        const a=along+Math.sign(along)*margin, b=side+Math.sign(side)*margin;
        const x=point.x+ux*a-uy*b, y=point.y+uy*a+ux*b;
        if(isShallow(x,y)) return {x,y};
      }
      return null;
    }
    // Aground, she answers only an order that leads away from the shoal.
    function workFree(goal) {
      const {aground}=boat;
      const away=(goal.x-boat.x)*(boat.x-aground.x)+(goal.y-boat.y)*(boat.y-aground.y);
      if(away<=0) return aground.pulling;
      aground.pulling=true;
      return true;
    }
    function moorCruise(berth) {
      Object.assign(cruise,berth.dock || berth.water,{angle:berth.angle ?? Math.PI/2,berth,port:berth.land?berth:null,afloat:false,course:[],attack:0,moving:false});
    }
    function reset() {
      boat=tender;transferBerth=null;
      Object.assign(yard,{stage:0,age:null});
      Object.assign(workboat,condition(),yardPort.water,{angle:Math.PI/2,launched:false,port:null,afloat:false,course:[],attack:0,moving:false});
      Object.assign(cruise,condition());
      Object.assign(tender,condition());
      Object.assign(tender,ports[0].water,{angle:.74,afloat:false,port:ports[0],course:[],attack:0,moving:false});
      moorCruise(berths[0]);
      // Marina boats lie along their jetty, bows to the open water.
      for(const v of fleet) Object.assign(v,condition(),v.home.water,{angle:Math.PI/2,port:v.home,afloat:false,course:[],attack:0,moving:false});
    }
    function yardStep(dt) {
      if (yard.age===null) return;
      yard.age+=dt;
      if (yard.age<stations[yard.stage].duration) return;
      yard.stage++;
      yard.age=null;
      if (yard.stage===stations.length) Object.assign(workboat,{launched:true,port:yardPort});
    }
    function workAt(player) {
      const station=stations[yard.stage];
      if (!station || yard.age!==null || distance(player,station)>1.45) return false;
      yard.age=0;
      return true;
    }
    function canTransfer() {
      if(boat!==tender || !tender.afloat || tender.attack || tender.sink || cruise.sink) return false;
      return hullGap(tender)<=3.5;
    }
    function boardCruise(player) {
      if(!canTransfer()) return false;
      Object.assign(tender,{afloat:false,moving:false,course:[]});
      transferBerth=cruise.berth;
      Object.assign(cruise,cruise.berth.water,{berth:null,port:null,afloat:true});
      boat=cruise;
      Object.assign(cruise,{aground:null,wake:[]});
      Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
      return true;
    }
    reset();
    function setCourse(goal) {
      if(boat.aground) return !boat.sink && workFree(goal);
      if(!boat.afloat || boat.attack || boat.sink || !open(Math.floor(goal.x),Math.floor(goal.y))) return false;
      if(pass(boat,goal)) boat.course=[goal];
      else {
        const route=World.routeOn({width:area.width,walkable:open},boat,Math.floor(goal.x),Math.floor(goal.y));
        if(!route) return false;
        let prev=boat; const course=[];
        // Only retain turns whose removal would cut across shallows.
        const points=[{x:Math.floor(boat.x)+.5,y:Math.floor(boat.y)+.5},...route,goal];
        for(let i=0;i<points.length;) {
          let j=i;
          while(j+1<points.length && pass(prev,points[j+1])) j++;
          if(!pass(prev,points[j])) return false;
          prev=points[j];course.push(prev);i=j+1;
        }
        boat.course=course;
      }
      boat.direct=false;
      return true;
    }
    const reach=3.8, beach=new Uint8Array(width*height), coast=[];
    for(let y=north;y<north+height;y++) for(let x=west;x<west+width;x++) {
      if(area.walkable(x,y) && [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>water(x+dx,y+dy))) {
        beach[index(x,y)]=1; coast.push({x:x+.5,y:y+.5});
      }
    }
    // Survey the shoreline for a hull-length frontage and a clear approach.
    // The outer mark has turning room. At the inner mark the hull lies parallel to shore.
    const quays=[];
    for(const land of coast) for(let heading=0;heading<8;heading++) {
      const nx=Math.cos(heading*Math.PI/4),ny=Math.sin(heading*Math.PI/4);
      const offset=(along,out)=>({x:land.x-ny*along+nx*out,y:land.y+nx*along+ny*out});
      const approach=offset(0,7*(Math.abs(nx)+Math.abs(ny)));
      if(!clearance(Math.floor(approach.x),Math.floor(approach.y),6)) continue;
      let fits=true;
      for(let along=-5.5;along<=5.5 && fits;along+=.5) {
        const inside=offset(along,-1.5);
        if(area.tile(Math.floor(inside.x),Math.floor(inside.y))==="~") fits=false;
        for(let out=1;out<=7 && fits;out+=.5) {
          const point=offset(along,out);
          fits=water(Math.floor(point.x),Math.floor(point.y));
        }
      }
      if(fits) quays.push({land,water:approach,dock:offset(0,2.65),tender:offset(0,6.5),
        angle:heading*Math.PI/4,port:portForLand(land),name:area.roomAt(land.x,land.y).name});
    }
    function nearestQuay(point,location,filter,limit=Infinity) {
      let best=null;
      for(const quay of quays) {
        const gap=distance(point,quay[location]);
        if(gap>=limit) continue;
        // Keep the stationary sailboat clear throughout the sideways docking manoeuvre.
        const dx=tender.x-quay.land.x,dy=tender.y-quay.land.y;
        const c=Math.cos(quay.angle),s=Math.sin(quay.angle),out=dx*c+dy*s;
        if(Math.abs(dy*c-dx*s)<7 && out>0 && out<distance(quay.land,quay.water)+3) continue;
        if(filter(quay)) {limit=gap;best=quay;}
      }
      return best;
    }
    // The short transfer from the hull meets open water and the target tile
    // only. A seawall, another boat or the far side of a spit blocks it.
    function clearTransfer(afloat,land) {
      const steps=Math.ceil(distance(afloat,land)*8), lx=Math.floor(land.x), ly=Math.floor(land.y);
      for(let i=0;i<steps;i++) {
        const x=Math.floor(afloat.x+(land.x-afloat.x)*i/steps), y=Math.floor(afloat.y+(land.y-afloat.y)*i/steps);
        if((x!==lx || y!==ly) && !water(x,y)) return false;
      }
      return true;
    }
    function nearbyPort(preferred=null) {
      if(!boat.afloat || boat.attack || boat.sink || boat.aground) return null;
      if(boat===cruise) {
        if(transferBerth && !transferBerth.land && distance(boat,transferBerth.water)<=1.5) return transferBerth;
        return nearestQuay(boat,"water",q=>(!preferred || portForLand(preferred)===q.port) && pass(boat,q.water),2.1);
      }
      const named=[yardPort,...ports,...(boat.marina?[boat.home]:[])].find(p=>distance(boat,p.water)<2.2 && (!preferred || portForLand(preferred)===p));
      if(named) return named;
      let best=null,gap=reach;
      for(let y=Math.max(north,Math.floor(boat.y-reach));y<=Math.min(north+height-1,Math.floor(boat.y+reach));y++)
        for(let x=Math.max(west,Math.floor(boat.x-reach));x<=Math.min(west+width-1,Math.floor(boat.x+reach));x++) {
          if(!beach[index(x,y)]) continue;
          const land={x:x+.5,y:y+.5},d=distance(boat,land);
          if(d>gap || (preferred && portForLand(land)!==portForLand(preferred)) || !clearTransfer(boat,land)) continue;
          best=land; gap=d;
        }
      return best && {land:best,water:{x:boat.x,y:boat.y},name:area.roomAt(best.x,best.y).name};
    }
    function canBoard(player,vessel=boat) {
      const port=vessel.port;
      return !boat.afloat && !vessel.sink && !!port && portForLand(player)===portForLand(port.land) &&
        (distance(player,port.land)<=1.5 || (vessel===tender && distance(player,tender)<=reach && clearTransfer(tender,player)));
    }
    const boardable=player=>[boat,workboat,tender,cruise,...fleet].find(vessel=>canBoard(player,vessel));
    function board(player,vessel=boat) {
      if(!canBoard(player,vessel)) return false;
      boat=vessel;
      if(boat===cruise) Object.assign(cruise,cruise.berth.water,{berth:null});
      boat.afloat=true;boat.port=null;Object.assign(player,{x:boat.x,y:boat.y});return true;
    }
    function land(player,preferred=null) {
      const port=nearbyPort(preferred);
      if(!port) return false;
      if(boat===cruise) {
        moorCruise(port);
        if(!port.land) {
          boat=tender;tender.afloat=true;
          Object.assign(player,{x:tender.x,y:tender.y,angle:tender.angle});
          return true;
        }
      } else Object.assign(boat,port.water,{afloat:false,port,course:[],moving:false,speed:0});
      Object.assign(player,port.land);return true;
    }
    function mooringNear(point,shore=null) {
      let best=null,gap=reach;
      for(let y=Math.floor(point.y-reach);y<=point.y+reach;y++) for(let x=Math.floor(point.x-reach);x<=point.x+reach;x++) {
        if(!open(x,y)) continue;
        const berth={x:x+.5,y:y+.5},d=distance(point,berth);
        if(d<gap && (!shore || clearTransfer(berth,shore))) {best=berth;gap=d;}
      }
      return best;
    }
    function sailToLand(destination) {
      const region=portForLand(destination);
      if(boat===cruise) {
        const quay=nearestQuay(destination,"land",q=>q.port===region);
        return !!quay && setCourse(quay.water);
      }
      if(distance(destination,region.land)<1) return setCourse(region.water);
      const closest=coast.filter(p=>portForLand(p)===region).sort((a,b)=>distance(a,destination)-distance(b,destination));
      for(const land of closest) {
        const water=mooringNear(land,land);
        if(water && setCourse(water)) return true;
      }
      return false;
    }
    function helmTo(point) {
      if (!boat.afloat || boat.attack || boat.sink || distance(boat,point)<.08) return false;
      if (boat.aground) return workFree(point);
      boat.direct=true;
      boat.course=[point];
      return true;
    }
    function obstruction(point,ux,uy) {
      const reach=boat===cruise?5.25:boat.workboat?1.8:1.65;
      const width=boat===cruise?1.25:.46;
      const other=[tender,cruise,workboat,...fleet].filter(v=>v!==boat && !v.sink && (!v.workboat || v.launched));
      for (const f of [.35,.72,1]) for (const side of f===1?[0]:[-1,0,1]) {
        const x=point.x+ux*reach*f-uy*width*side,y=point.y+uy*reach*f+ux*width*side;
        if (!sea(Math.floor(x),Math.floor(y)) || reefNear(x,y,.13) ||
            other.some(v=>v.cruise?hullGap({x,y})<.22:distance(v,{x,y})<1.23)) return {x,y};
      }
      return null;
    }
    function step(dt,player) {
      if(!boat.afloat) return false;
      boat.impact=Math.max(0,boat.impact-dt);
      if (boat.sink) { boat.sink+=dt; return boat.sink>=3.6; }
      if(boat.attack) {boat.attack+=dt;return boat.attack>=5.4;}
      if(boat.aground) {
        // Engines full astern: she rocks for a while, then slides back along
        // the water she came in by.
        const stuck=boat.aground;
        boat.speed=0; boat.course=[]; boat.moving=stuck.pulling;
        if(stuck.pulling) stuck.work+=dt;
        if(stuck.work>=2.4) {
          let remaining=dt*1.6;
          while(remaining>0 && boat.wake.length) {
            const next=boat.wake[boat.wake.length-1], d=distance(boat,next), t=Math.min(1,remaining/Math.max(.001,d));
            boat.x+=(next.x-boat.x)*t; boat.y+=(next.y-boat.y)*t;
            boat.angle+=Math.atan2(Math.sin(next.angle-boat.angle),Math.cos(next.angle-boat.angle))*t;
            remaining-=d*t;
            if(t===1) boat.wake.pop();
          }
          if(!boat.wake.length || distance(boat,stuck.at)>2.4) {
            boat.aground=null; boat.moving=false;
          }
        }
        Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
        return false;
      }
      const top=boat.top ?? (boat===cruise?6.8:boat.workboat?9.2:8.4);
      boat.speed=boat.course.length?Math.min(top,boat.speed+dt*11):0;
      let remaining=dt*(boat.direct?boat.speed:top);
      boat.moving=boat.course.length>0;
      while(boat.course.length && remaining>0) {
        const next=boat.course[0],d=distance(boat,next);
        if(d<.001){boat.course.shift();continue;}
        const ux=(next.x-boat.x)/d,uy=(next.y-boat.y)/d;
        const heading=Math.atan2(-ux,uy),diff=heading-boat.angle;
        boat.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*6);
        const travel=Math.min(d,remaining);
        const candidate={x:boat.x+ux*travel,y:boat.y+uy*travel};
        const shoal=boat===cruise && boat.direct && grounding(candidate,ux,uy);
        if (shoal) {
          boat.aground={x:shoal.x,y:shoal.y,at:{x:boat.x,y:boat.y},work:0,pulling:false};
          boat.impact=.65; boat.impactSide=ux-uy>0?1:-1; boat.splash={x:shoal.x,y:shoal.y};
          boat.course=[]; boat.moving=false; boat.speed=0;
          break;
        }
        const contact=boat.direct && obstruction(candidate,ux,uy);
        if (contact) {
          if (boat.impact===0) {
            boat.hull=Math.max(0,boat.hull-Math.round(15+boat.speed*3.1));
            boat.impact=.65;
            boat.impactSide=ux-uy>0?1:-1;
            boat.splash={...contact};
            if (!boat.hull) boat.sink=.001;
          }
          boat.course=[]; boat.moving=false; boat.speed=0;
          break;
        }
        // Remember the way in, to back out by.
        const last=boat.wake[boat.wake.length-1];
        if(boat===cruise && (!last || distance(boat,last)>.4)) {
          boat.wake.push({x:boat.x,y:boat.y,angle:boat.angle});
          if(boat.wake.length>24) boat.wake.shift();
        }
        Object.assign(boat,candidate);
        remaining-=travel;if(travel===d) boat.course.shift();
      }
      if(boat===cruise) boat.shoalAhead=!!grounding(boat,-Math.sin(boat.angle),Math.cos(boat.angle),2.5);
      Object.assign(player,{x:boat.x,y:boat.y,angle:boat.angle});
      if(boat===tender && distance(boat,wreck)<6) {boat.attack=.001;boat.course=[];boat.moving=false;}
      return false;
    }
    // A blast at x,y (TNT in or by the water). Every vessel within reach of
    // its hull takes damage like a collision; one that loses its hull goes
    // down where it lies and stays down until Restart. The liner's hull is
    // twice as tough. If it is the boat the hero is sailing, the hit is
    // marked `aboard` and game.js calls `abandon`. Returns what was hit.
    const vessels=()=>[tender,cruise,workboat,...fleet].filter(v=>!v.workboat || v.launched);
    function blast(x,y,reach=3.5) {
      const hit=[];
      for(const v of vessels()) {
        if(v.sink || v.attack) continue;
        const gap=v.cruise?hullGap({x,y}):Math.max(0,distance(v,{x,y})-.8);
        if(gap>=reach) continue;
        const power=100*(1-Math.pow(gap/reach,1.5))*(v.cruise?.5:1);
        v.hull=Math.max(0,Math.round(v.hull-power));
        const c=Math.cos(v.angle),s=Math.sin(v.angle);
        v.impact=.65; v.impactSide=(x-v.x)*c+(y-v.y)*s>0?-1:1;
        const sunk=v.hull===0;
        const aboard=sunk && v===boat && boat.afloat;
        if(sunk) {
          v.sink=.001; v.course=[]; v.moving=false; v.speed=0;
          if(!aboard) scuttle(v);
        }
        hit.push({vessel:v,sunk,aboard});
      }
      return hit;
    }
    function scuttle(v) {
      v.scuttled=true; v.port=null;
      if(v===cruise && boat===cruise && !cruise.afloat) {
        // The hero left her at a quay: the small boat goes back to Mandrač.
        boat=tender;
        if(!tender.afloat) Object.assign(tender,ports[0].water,{angle:.74,port:ports[0],course:[],moving:false});
      }
    }
    // The boat under the hero is blown from under them: she goes down and the
    // hero is fished out onto the nearest mainland shore. Returns that spot.
    function abandon() {
      const v=boat;
      let best=null,gap=Infinity;
      for(const land of coast) {
        if(portForLand(land)!==ports[0]) continue;
        const d=distance(v,land);
        if(d<gap && area.walkable(Math.floor(land.x),Math.floor(land.y))) {gap=d;best=land;}
      }
      Object.assign(v,{afloat:false,course:[],moving:false,speed:0,aground:null});
      scuttle(v);
      if(v!==tender && !tender.sink) {
        boat=tender;
        if(tender.afloat) Object.assign(tender,ports[0].water,{angle:.74,afloat:false,port:ports[0],course:[],moving:false});
      }
      return best;
    }
    // Scuttled vessels settle; a hit boat rocks for a moment.
    function drift(dt) {
      for(const v of vessels()) {
        if(v===boat && boat.afloat) continue;
        v.impact=Math.max(0,v.impact-dt);
        if(v.scuttled) v.sink=Math.min(3.45,v.sink+dt);
      }
    }
    return {boat:tender,cruise,workboat,marina:fleet,reefs,yard,yardStep,workAt,boardable,get active(){return boat;},
      canTransfer,boardCruise,reset,board,canBoard,land,nearbyPort,setCourse,sailToLand,helmTo,step,
      shallow:isShallow,blast,abandon,drift,vessels,refresh:survey};
  }
  const mat=color=>({color,texture:"fine",sculpture:true});
  const hull=mat([39,105,106]), stripe=mat([239,192,108]), wood=mat([139,86,53]), deck=mat([204,151,89]);
  const linen={color:[247,229,186],texture:"fine",coastal:true}, ochre={color:[221,117,72],texture:"fine",coastal:true}, red=mat([200,56,46]), coral=mat([245,104,68]);
  const dark=mat([107,31,44]), sucker=mat([250,165,122]), amber=mat([255,202,70]), ink=mat([39,28,35]);
  function tube(mesh,a,b,r,s,m,n=8) {
    const v=b.map((p,i)=>p-a[i]),len=Math.hypot(...v);
    if(len<.001)return;
    const axis=v.map(p=>p/len),h=Math.hypot(axis[0],axis[1]);
    const side=h>.001?[-axis[1]/h,axis[0]/h,0]:[1,0,0];
    const up=[-axis[2]*side[1],axis[2]*side[0],axis[0]*side[1]-axis[1]*side[0]];
    function ring(p,r) {return Array.from({length:n},(_,i)=>p.map((q,j)=>q+r*(side[j]*Math.cos(i*2*Math.PI/n)+up[j]*Math.sin(i*2*Math.PI/n))));}
    const lo=ring(a,r),hi=ring(b,s);
    for(let i=0;i<n;i++){const j=(i+1)%n;World.surface(mesh,[lo[i],lo[j],hi[j],hi[i]],m);}
  }
  const enamel=mat([242,237,217]), navy=mat([30,61,82]), glass=mat([60,127,151]),
    teak=mat([203,162,110]), funnel=mat([209,83,53]), pool=mat([72,192,190]);
  function liner(ship,t) {
    const mesh=[], cs=Math.cos(ship.angle),sn=Math.sin(ship.angle),bob=.035*Math.sin(t*1.3);
    const at=(u,v,z)=>[ship.x+u*cs-v*sn,ship.y+u*sn+v*cs,z+bob];
    function block(u,v,z,w,d,h,m) {
      World.box(mesh,...at(u,v,z),w,d,h,m,1,ship.angle);
    }
    const outline=[[-1.30,-4.7],[-.9,-5],[.9,-5],[1.30,-4.7],[1.55,-3.6],
      [1.55,2.5],[1.28,3.65],[.63,4.72],[0,5.35],[-.63,4.72],[-1.28,3.65],[-1.55,2.5],[-1.55,-3.6]];
    for(let i=0;i<outline.length;i++) {
      const [u,v]=outline[i],[x,y]=outline[(i+1)%outline.length];
      let last=.79,base=.01;
      for(const [scale,z,m] of [[.95,.31,navy],[1,.53,funnel],[1,1.18,enamel]]) {
        World.surface(mesh,[at(u*last,v*last,base),at(x*last,y*last,base),at(x*scale,y*scale,z),at(u*scale,v*scale,z)],m);
        last=scale;base=z;
      }
      World.surface(mesh,[at(0,0,1.18),at(u,v,1.18),at(x,y,1.18),at(x,y,1.18)],teak);
    }
    for(let i=0;i<3;i++) {
      const z=1.18+i*.51, w=2.76-i*.22, d=7.30-i*.79;
      block(0,.12,z,w,d,.19,enamel);
      block(0,.12,z+.19,w-.14,d-.18,.25,glass);
      for(let v=-2;v<=2;v++) block(0,v,z+.19,w-.11,.09,.25,enamel);
      block(0,.12,z+.44,w,d,.07,enamel);
    }
    block(0,2.17,2.71,2.50,1.42,.37,glass);
    block(0,2.17,3.08,2.68,1.54,.12,enamel);
    block(0,-2.13,2.72,1.24,1.15,.07,enamel);
    block(0,-2.13,2.79,.99,.89,.04,pool);
    for(const side of [-1,1]) for(const v of [-1.95,-.58,.8])
      block(side*1.40,v,1.46,.32,.99,.29,stripe);
    World.lathe(mesh,...at(0,-.50,2.70),[[0,.55],[.93,.43],[1.02,.44]],12,funnel);
    World.lathe(mesh,...at(0,-.50,3.71),[[0,.44],[.16,.44],[.17,.33]],12,navy);
    World.lathe(mesh,...at(0,1.55,3.20),[[0,.19],[.16,.24],[.34,.08]],10,enamel);
    return mesh;
  }
  function vessel(b,t) {
    const mesh=[],cs=Math.cos(b.angle),sn=Math.sin(b.angle),a=b.attack;
    const sunk=clamp((a-2.4)/2.3),roll=.63*sunk+.034*Math.sin(t*2),rock=.065*Math.sin(t*2.6);
    const pos=(u,v,z)=>{
      // The mast breaks to leeward as the hull is pulled under.
      const snap=clamp((a-2.6)/1.25),upper=Math.max(0,z-1.0);
      u+=upper*.89*snap;z-=upper*.82*snap;
      const height=z*Math.cos(roll)+u*Math.sin(roll)-sunk*(2.6+.29*v)+rock;
      const side=u*Math.cos(roll)-z*Math.sin(roll);
      return [b.x+side*cs-v*sn,b.y+side*sn+v*cs,height];
    };
    function face(points,m,both=false) {
      // Clip submerged geometry to the waterline, including the lowering sail.
      const loop=[];
      for(let i=0;i<points.length;i++) {
        const p=points[i],q=points[(i+1)%points.length];
        if(p[2]>=0)loop.push(p);
        if((p[2]>=0)!==(q[2]>=0)){const k=p[2]/(p[2]-q[2]);loop.push(p.map((v,j)=>v+k*(q[j]-v)));}
      }
      for(let i=1;i+1<loop.length;i++){const tri=[loop[0],loop[i],loop[i+1],loop[0]];World.surface(mesh,tri,m);if(both)World.surface(mesh,[tri[2],tri[1],tri[0],tri[2]],m);}
    }
    const outline=[[0,-1.65],[.57,-1.36],[.77,-.49],[.71,.53],[.43,1.23],[0,1.86],[-.43,1.23],[-.71,.53],[-.77,-.49],[-.57,-1.36]];
    for(let i=0;i<outline.length;i++) {
      const [u,v]=outline[i],[x,y]=outline[(i+1)%outline.length];
      let last=.69,z0=-.16;
      for(const [scale,z,m] of [[.94,.38,hull],[1,.49,stripe],[1.015,.62,hull]]) {
        face([pos(u*last,v*last,z0),pos(x*last,y*last,z0),pos(x*scale,y*scale,z),pos(u*scale,v*scale,z)],m,true);last=scale;z0=z;
      }
      face([pos(0,0,.56),pos(u,v,.62),pos(x,y,.62)],deck,true);
    }
    function spar(a,b,r,m) {
      const lo=pos(...a),hi=pos(...b);
      if(lo[2]<0 && hi[2]<0)return;
      if(lo[2]*hi[2]<0){const k=lo[2]/(lo[2]-hi[2]),p=lo.map((v,i)=>v+k*(hi[i]-v));if(lo[2]<0)lo.splice(0,3,...p);else hi.splice(0,3,...p);}
      tube(mesh,lo,hi,r,r*.82,m,7);
    }
    spar([0,.12,.55],[0,.12,3.28],.082,wood);
    spar([-.94,-1.10,1.17],[.36,.91,3.18],.06,wood);
    const peak=[.36,.91,3.15],clew=[-.94,-1.10,1.17],tack=[.83,.65,.82];
    const panel=(p,q,k)=>p.map((v,j)=>v+(q[j]-v)*k);
    for(let i=0;i<6;i++){
      const l=panel(clew,peak,i/6),r=panel(clew,peak,(i+1)/6);
      const p=panel(clew,tack,i/6),q=panel(clew,tack,(i+1)/6);
      const belly=.24*Math.sin((i+.5)*Math.PI/6);
      p[0]+=belly;q[0]+=belly;
      face([pos(...l),pos(...r),pos(...q),pos(...p)],i===1||i===4?ochre:linen,true);
    }
    face([pos(0,.12,3.25),pos(.06,-.53,3.04),pos(0,.12,2.94)],ochre,true);
    for(const v of [-.94,-.52]) spar([-.59,v,.64],[.59,v,.64],.074,wood);
    if(b.afloat && sunk<.65) {
      const p=pos(.28,-.97,.62);
      World.lathe(mesh,...p,[[0,.14],[.36,.20],[.52,.12]],8,hull);
      World.lathe(mesh,p[0],p[1],p[2]+.49,[[0,.12],[.16,.16],[.26,.07]],8,linen);
    }
    if(a) {
      octopus(mesh,b,a);
      const drift=clamp((a-2.55)/1.85);
      if(drift) for(let i=0;i<5;i++) {
        const theta=i*2.39996+b.angle,r=(.85+i*.20)*drift;
        const x=b.x+r*Math.cos(theta),y=b.y+r*Math.sin(theta);
        World.box(mesh,x,y,.025+.025*Math.sin(i+a*4),(.28+.12*i)*drift,.13*drift,.065,deck,1,theta+a*.12);
      }
    }
    return mesh;
  }
  function pilotBoat(b,t,showHull=true,showCabin=true,hullLift=0,cabinLift=0) {
    const mesh=[],c=Math.cos(b.angle),s=Math.sin(b.angle);
    const at=(u,v,z)=>[b.x+u*c-v*s,b.y+u*s+v*c,z];
    const block=(u,v,z,w,d,h,m)=>World.box(mesh,...at(u,v,z),w,d,h,m,1,b.angle);
    const steel=navy, yellow=mat([240,179,76]);
    const bob=b.afloat?.035*Math.sin(t*2):0;
    if (showHull) {
      const outline=[[-.58,-1.45],[.58,-1.45],[.70,-.55],[.64,.83],[0,1.78],[-.64,.83],[-.70,-.55]];
      for (const [i,[u,v]] of outline.entries()) {
        const [x,y]=outline[(i+1)%outline.length];
        const z=hullLift+bob;
        World.surface(mesh,[at(u*.78,v*.94,.07+z),at(x*.78,y*.94,.07+z),at(x,y,.49+z),at(u,v,.49+z)],steel);
        World.surface(mesh,[at(u,v,.49+z),at(x,y,.49+z),at(x,y,.62+z),at(u,v,.62+z)],yellow);
        World.surface(mesh,[at(0,0,.62+z),at(u,v,.62+z),at(x,y,.62+z),at(x,y,.62+z)],teak);
      }
      block(0,-1.18,.64+(hullLift+bob),.75,.33,.21,steel);
    }
    if (showCabin) {
      const z=cabinLift+bob;
      block(0,.15,.60+z,1.06,1.32,.30,enamel);
      block(0,.20,.90+z,.98,1.18,.47,glass);
      block(0,.20,1.37+z,1.12,1.31,.13,enamel);
      for (const side of [-1,1]) block(side*.50,.19,.91+z,.035,.11,.45,yellow);
      block(.25,-.12,1.50+z,.065,.065,.61,steel);
      block(.25,-.12,2.04+z,.30,.16,.055,stripe);
      block(-.2,-.70,.62+z,.28,.37,.29,navy);
    }
    return mesh;
  }

  function yardModel(yard,t,calm) {
    const mesh=[],active=yard.age!==null, stage=yard.stage;
    const progress=active?clamp(yard.age/stations[stage].duration):0;
    const eased=progress*progress*(3-2*progress);
    const b={x:yard.x,y:yard.y,angle:Math.PI/2};
    if (stage<3) {
      World.box(mesh,yard.x+.84,yard.y-.95,.04,.35,.35,.23,navy);
      World.box(mesh,yard.x+.84,yard.y-.95,.24,.16,.16,5.12,navy);
      World.box(mesh,yard.x+.42,yard.y-.45,5.22,1.42,.18,.20,stripe,1,-.77);
    }
    if (stage<3) for (const side of [-1,1]) {
      World.box(mesh,yard.x-.42,yard.y+side*.52,.05,3.4,.09,.12,navy);
      World.box(mesh,yard.x+.70,yard.y+side*.52,.15,1.24,.20,.30,teak);
    }
    if (!active) {
      if (stage>0 && stage<3) mesh.push(...pilotBoat(b,t,true,stage>1,.32,.32));
      return mesh;
    }
    if (stage===2) {
      b.x+=(yardPort.water.x-b.x)*eased;
      mesh.push(...pilotBoat(b,t,true,true,.32*(1-eased),.32*(1-eased)));
      return mesh;
    }
    const lift=.32+3.2*(1-eased);
    mesh.push(...pilotBoat(b,t,stage===0,stage===1,lift,lift));
    if (stage===1) mesh.push(...pilotBoat(b,t,true,false,.32));
    if (lift>.47 && !calm) {
      const pick=stage===0?.63:1.5;
      World.box(mesh,b.x,b.y,pick+lift,.070,.070,Math.max(.1,5.23-(pick+lift)),teak);
    }
    return mesh;
  }

  function shoalModel(h) {
    const mesh=[];
    const grey=mat([122,137,129]), stone=mat([154,163,145]), marker=mat([246,188,75]);
    for (let i=0;i<4;i++) {
      const a=i*2.4+h.id, size=h.r*(i===0?.62:.39), offset=h.r*(i===0?0:.55);
      const x=h.x+Math.cos(a)*offset,y=h.y+Math.sin(a)*offset;
      World.lathe(mesh,x,y,-.08,[[0,size],[.20,size*.91],[.44+i*.05,size*.32],[.50+i*.05,.025]],7,i%2?grey:stone);
    }
    World.box(mesh,h.x,h.y,.15,.08,.08,.91,navy);
    World.box(mesh,h.x,h.y,.95,.27,.27,.20,marker,1,.78);
    return mesh;
  }

  // The four marina boats. `u` runs across the hull and `v` towards the bow.
  function marinaBoat(b,t) {
    const mesh=[],c=Math.cos(b.angle),s=Math.sin(b.angle);
    const rock=.03*Math.sin(t*1.9+b.home.land.y+b.home.water.y);
    const pos=(u,v,z)=>[b.x+u*c-v*s,b.y+u*s+v*c,z+rock];
    const block=(u,v,z,w,len,h,m)=>World.box(mesh,...pos(u,v,z),w,len,h,m,1,b.angle);
    function poly(points,m) {
      const [a,q,r,d=a]=points.map(p=>pos(...p));
      World.surface(mesh,[a,q,r,d],m); World.surface(mesh,[a,d,r,q],m);
    }
    // A lofted hull: each ring is [width scale, height, material of the band below it].
    function shell(outline,rings,deckMat,offset=0) {
      for(let i=0;i<outline.length;i++) {
        const [u,v]=outline[i],[x,y]=outline[(i+1)%outline.length];
        let [last,z0]=rings[0];
        for(const [scale,z,m] of rings.slice(1)) {
          poly([[offset+u*last,v,z0],[offset+x*last,y,z0],[offset+x*scale,y,z],[offset+u*scale,v,z]],m);
          last=scale; z0=z;
        }
        poly([[offset,0,z0],[offset+u*last,v,z0],[offset+x*last,y,z0]],deckMat);
      }
    }
    const white=mat([240,238,230]), navy=mat([34,64,112]), glass=mat([70,118,138]), teak=mat([176,128,82]);
    const black=mat([38,42,46]), grey=mat([150,160,166]), scarlet=mat([204,52,44]), azure=mat([44,122,170]);
    const net=mat([92,120,100]), brown=mat([118,76,48]), cream=mat([232,214,176]), canvas={color:[250,246,232],texture:"fine",coastal:true};
    function mast(u,v,z,h,r) { tube(mesh,pos(u,v,z),pos(u,v,z+h),r,r*.7,grey,6); }
    if(b.kind==="catamaran") {
      const side=[[0,2.05],[.22,1.35],[.24,-1.75],[-.24,-1.75],[-.22,1.35]];
      for(const u of [-.66,.66]) shell(side,[[.7,-.05],[1,.3,white],[1,.42,azure],[1,.56,white]],white,u);
      block(0,-.55,.46,1.5,2.0,.14,white);
      poly([[-.45,.45,.52],[.45,.45,.52],[.45,1.55,.52],[-.45,1.55,.52]],black);
      block(0,-.5,.6,1.34,1.45,.5,white);
      block(0,-.5,.74,1.37,1.3,.24,glass);
      block(0,.24,.74,1.1,.03,.24,glass);
      block(0,-.62,1.1,1.44,1.5,.09,white);
      block(0,-1.05,1.19,.8,.55,.2,cream);
      mast(0,.2,1.19,2.7,.05);
      poly([[0,.12,3.75],[0,.12,1.5],[0,-1.1,1.55]],canvas);
      for(const u of [-.66,.66]) block(u,-1.62,.56,.3,.18,.12,teak);
    } else if(b.kind==="speedboat") {
      const hull=[[0,1.95],[.5,1.05],[.68,0],[.64,-1.55],[-.64,-1.55],[-.68,0],[-.5,1.05]];
      shell(hull,[[.72,-.05],[.96,.26,scarlet],[1,.33,white],[1,.52,scarlet]],white);
      block(0,-.75,.52,1.0,1.25,.03,teak);
      poly([[-.5,.12,.54],[.5,.12,.54],[.4,-.12,.94],[-.4,-.12,.94]],glass);
      for(const u of [-.5,.5]) poly([[u,.12,.54],[u*.8,-.12,.94],[u,-.5,.54]],glass);
      for(const u of [-.28,.28]) { block(u,-.55,.55,.38,.34,.18,cream); block(u,-.74,.73,.38,.09,.24,cream); }
      block(0,-1.3,.55,.92,.3,.2,cream);
      block(0,-1.74,.3,.34,.3,.42,black);
      block(0,-1.74,.72,.38,.36,.1,grey);
      poly([[0,1.9,.55],[0,.45,.56],[.1,.45,.56],[.02,1.7,.55]],scarlet);
    } else if(b.kind==="yacht") {
      const hull=[[0,2.15],[.44,1.35],[.7,.15],[.66,-.95],[.44,-1.75],[-.44,-1.75],[-.66,-.95],[-.7,.15],[-.44,1.35]];
      shell(hull,[[.62,-.1],[.92,.22,navy],[1,.5,white],[1,.62,white],[1.01,.68,navy]],teak);
      block(0,-.05,.66,.82,1.45,.28,white);
      block(0,-.05,.74,.85,1.05,.1,glass);
      block(0,-1.18,.66,.7,.6,.07,brown);
      block(0,-1.5,.72,.06,.06,.42,grey);
      mast(0,.42,.9,3.9,.06);
      tube(mesh,pos(0,.42,1.35),pos(0,-1.35,1.35),.04,.04,grey,6);
      poly([[0,.36,4.72],[0,.36,1.42],[0,-1.28,1.42]],canvas);
      poly([[0,.52,4.3],[0,2.02,.74],[0,.62,.98]],canvas);
      poly([[0,.42,4.8],[0,.42,4.56],[0,-.05,4.68]],scarlet);
    } else {
      const hull=[[0,1.85],[.56,1.3],[.8,.3],[.78,-.7],[.5,-1.5],[0,-1.75],[-.5,-1.5],[-.78,-.7],[-.8,.3],[-.56,1.3]];
      shell(hull,[[.7,-.08],[.9,.18,scarlet],[1,.55,azure],[1.04,.66,white],[1,.72,brown]],teak);
      block(0,-.8,.68,.84,.76,.7,white);
      block(0,-.8,.98,.87,.55,.22,glass);
      block(0,-.42,.98,.6,.03,.22,glass);
      block(0,-.8,1.38,.98,.92,.1,azure);
      mast(0,.55,.7,2.1,.055);
      block(0,.55,2.75,.18,.18,.16,cream);
      for(const [u,v,w] of [[-.2,.95,.5],[.28,.15,.42],[.1,1.25,.34]]) block(u,v,.7,w,w,.18,net);
      block(.34,.62,.72,.16,.16,.22,scarlet);
      tube(mesh,pos(-.62,-.2,.8),pos(-.5,1.3,.8),.03,.03,cream,5);
    }
    return mesh;
  }
  function boatModel(b,t,calm) {
    let mesh=b.marina?marinaBoat(b,calm?0:t):b.cruise?Sailing.liner(b,t):b.workboat?pilotBoat(b,t):Sailing.vessel(b,t);
    if (!b.sink && !b.impact && !b.aground) return mesh;
    const progress=clamp(b.sink/3.45);
    // Aground she heels over, and rolls while the engines work her.
    const heel=b.aground ? .07+(calm || !b.aground.pulling ? 0 : Math.sin(b.aground.work*5)*.035) : 0;
    const list=b.impactSide*(progress*.7+heel+(calm?0:Math.sin(b.impact*23)*b.impact*.16));
    const sink=(b.cruise?6:4)*progress*progress, angle=b.angle;
    const c=Math.cos(angle),s=Math.sin(angle),roll=Math.sin(list),cos=Math.cos(list);
    const out=[];
    for (const face of mesh) {
      const polygon=face.vertices.map(([x,y,z])=>{
        const dx=x-b.x,dy=y-b.y,u=dx*c+dy*s,v=-dx*s+dy*c;
        const across=u*cos-z*roll,up=z*cos+u*roll-sink+v*progress*.17;
        return [b.x+across*c-v*s,b.y+across*s+v*c,up];
      });
      const clipped=[];
      for (let i=0;i<polygon.length;i++) {
        const a=polygon[i],q=polygon[(i+1)%polygon.length];
        if (a[2]>=.01) clipped.push(a);
        if ((a[2]>=.01)!==(q[2]>=.01)) {
          const f=(.01-a[2])/(q[2]-a[2]);
          clipped.push(a.map((v,j)=>v+f*(q[j]-v)));
        }
      }
      for (let i=1;i+1<clipped.length;i++) out.push({...face,vertices:[clipped[0],clipped[i],clipped[i+1],clipped[0]]});
    }
    return out;
  }


  function octopus(mesh,b,a) {
    const breach=clamp(a/1.25),grab=clamp((a-.7)/1.65),sub=clamp((a-3.9)/1.5);
    const approach=clamp(a/1.7);
    const x=b.x+1.7*approach+(wreck.x-b.x)*.62*(1-approach);
    const y=b.y-1.42*approach+(wreck.y-b.y)*.62*(1-approach);
    const z=-2.35+2.49*breach-3.5*sub;
    function bulb(dx,dy,dz,r,h,m) {
      const rings=[[0,.18],[.17,.74],[.48,1],[.77,.87],[.94,.49],[1,.12]];
      const visible=rings.map(([v,w])=>[z+dz+h*v,w*r]);
      const clipped=[];
      for(let i=0;i<visible.length;i++){
        const [v,w]=visible[i];
        if(i && v>=0 && visible[i-1][0]<0){const [p,u]=visible[i-1];clipped.push([0,u+(w-u)*(-p)/(v-p)]);}
        if(v>=0)clipped.push([v,w]);
      }
      if(clipped.length>=2)World.lathe(mesh,x+dx,y+dy,0,clipped,14,m);
    }
    for(let arm=0;arm<8;arm++) {
      const theta=arm*Math.PI/4+.37,reach=3.4+.55*Math.cos(arm*3);
      const holding=arm===2 || arm===3 || arm===4 || arm===5;
      let prev;
      for(let j=0;j<=14;j++) {
        const f=j/14,curve=theta+.38*Math.sin(f*5+a*1.5+arm)+f*.85;
        let px=x+Math.cos(curve)*(.50+f*reach),py=y+Math.sin(curve)*(.50+f*reach);
        let height=.28+.68*Math.sin(f*Math.PI)+.52*f*f*Math.sin(arm+.9*a);
        if(holding) {
          const curl=grab*f*f;
          px+=curl*(b.x+.96*Math.cos(theta+f*3)-px);
          py+=curl*(b.y+.98*Math.sin(theta+f*3)-py);
          height+=grab*(1.28*Math.sin(Math.PI*f)+f*(.93+.56*Math.cos(arm*3)));
        }else height+=.49*grab*Math.sin(Math.PI*f*1.3)+.34*f;
        const p=[px,py,Math.max(.015,z+height)];
        const radius=(.39-.34*f)*breach*(1-sub);
        if(prev && radius>.013 && p[2]>.025) {
          tube(mesh,prev,p,radius+.022,radius,arm%3?red:coral);
          if(j%2===0 && radius>.10) World.lathe(mesh,px+.025,py+.04,p[2]+radius*.73,[[0,radius*.48],[.035,radius*.59],[.054,radius*.29]],7,sucker);
        }
        prev=p;
      }
    }
    bulb(.04,-.23,.52,1.13,2.67,red);bulb(0,.26,0,1.01,1.66,coral);
    for(const [u,v,h,r] of [[.95,.24,1.73,.13],[.63,.58,2.10,.13],[.23,.68,2.33,.10],[-.36,.60,2.13,.12]])
      bulb(u,v,h,r,.12,coral);
    for(const side of [-1,1]){
      bulb(side*.63,.82,.91,.36,.55,dark);bulb(side*.65,.94,.99,.29,.40,amber);
      bulb(side*.66,1.12,1.12,.197,.105,ink);
    }
  }
  return {ports,berths,wreck,shoals,stations,stamp,create,vessel,liner,boatModel,yardModel,shoalModel,distance,portForLand,waves};
})();
