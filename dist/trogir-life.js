"use strict";

// What moves in and around Trogir: people strolling the Riva, a klapa singing at the
// Loggia, a guide leading a group through the Land Gate, a painter at Kamerlengo,
// fishermen on the piers, boys kicking a ball on the Batarija pitch, a wedding on the
// cathedral steps, excursion boats and kayaks on the channel, gulls over the quay and
// banners over the gates. Like SplitLife nothing is stepped: ask where each one is at a
// time. Loads after split-life.js and chains onto its actor model.
const TrogirLife=(()=>{
  const {noise,box}=World;
  const TAU=Math.PI*2;
  const mat=(c,t="fine")=>({color:c,texture:t,coastal:true});
  const skins=[mat([238,200,166]),mat([214,168,128]),mat([176,126,92]),mat([246,214,182])];
  const hairs=[mat([52,38,28]),mat([96,64,36]),mat([204,170,96]),mat([34,32,34]),mat([150,150,154])];
  const shirts=[mat([198,60,52]),mat([60,104,176]),mat([232,214,96]),mat([64,140,98]),mat([238,238,232]),mat([214,120,168]),mat([240,150,60]),mat([120,88,168])];
  const pants=[mat([46,56,86]),mat([84,76,66]),mat([186,170,138]),mat([40,40,44]),mat([226,226,220])];
  const white=mat([248,246,240]), black=mat([30,32,36]), gold=mat([230,190,70]), red=mat([196,52,48]), blue=mat([44,86,160]);
  const sailor=mat([30,50,100]), cap=mat([226,226,220]), easel=mat([146,104,66]), canvas=mat([244,240,226]), ball=mat([240,240,236]);
  const foam=mat([232,244,242]), bird=mat([244,244,240]), birdWing=mat([160,168,172]), beak=mat([232,170,60]), pole=mat([200,200,196]);
  const guideFlag=mat([232,60,54]);

  // ---- the stage: where things stand, in map tiles -----------------------------------
  const X=u=>Trogir.wx(u)+.5, Y=v=>Trogir.wy(v)+.5;
  const dry=([x,y])=>"pqkjsvabegx".includes(Split.tile(Math.floor(x),Math.floor(y)));
  const wet=([x,y])=>Split.tile(Math.floor(x),Math.floor(y))==="~";
  const along=(pts,steps=40)=>{ const out=[]; for(let i=1;i<pts.length;i++) for(let k=0;k<steps;k++) out.push([pts[i-1][0]+(pts[i][0]-pts[i-1][0])*k/steps,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k/steps]); out.push(pts.at(-1)); return out; };
  const lengthOf=pts=>pts.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0);
  function at(pts,s) { // point and heading `s` tiles along a polyline
    for(let i=1;i<pts.length;i++) {
      const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
      if(s<=l || i===pts.length-1) { const k=Math.min(1,s/l); return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*k,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k,Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0])]; }
      s-=l;
    }
    return [...pts.at(-1),0];
  }
  // Back and forth along a way: the position, the facing and whether it is walking.
  function pingPong(route,time,speed,offset) {
    const L=lengthOf(route), s=((time*speed+offset)%(2*L)+2*L)%(2*L), back=s>L;
    const [x,y,a]=at(route,back?2*L-s:s);
    return [x,y,back?a+Math.PI:a];
  }

  // ---- people --------------------------------------------------------------------------
  const folks=[], scenes=[], boats=[], gulls=[], flags=[];
  let fled=0, now=0;
  // Trogir is left to its boats, gulls and flags: the people are switched off.
  const PEOPLE=false;
  function person(role,id,route,o={}) {
    if(!PEOPLE) return {offset:0,speed:1};
    const n=noise(id,role.length,1301);
    const a={citizen:true,kind:"trogirPerson",trogir:true,id,role,route,speed:o.speed??(.55+n*.35),offset:o.offset??n*200,x:route[0][0],y:route[0][1],dir:[1,0],
      look:{skin:skins[Math.floor(n*97)%skins.length],hair:hairs[Math.floor(n*53)%hairs.length],shirt:o.shirt??shirts[Math.floor(n*131)%shirts.length],pants:pants[Math.floor(n*71)%pants.length],hat:o.hat??null,dress:o.dress??false},
      fall:.46,pose:o.pose??"walk",still:!!o.still,face:o.face??0,extra:o.extra??null};
    folks.push(a); return a;
  }
  const clearRoute=route=>along(route,6).every(dry);

  function stage() {
    // Riva strollers: couples and singles, each on a stretch of the quay, in the afternoon crowd
    const rivaRow=u=>{ for(let v=44;v<66;v++) if(Split.tile(Trogir.wx(u),Trogir.wy(v)+1)==="~") return v-1; return null; };
    let id=0;
    for(let k=0;k<18;k++) {
      const u0=26+Math.floor(noise(k,1,1311)*60), len=10+Math.floor(noise(k,2,1311)*26), v=rivaRow(u0);
      if(v===null) continue;
      const route=[[X(u0),Y(v-1)],[X(Math.min(104,u0+len)),Y(v-1)]];
      if(!clearRoute(route)) continue;
      const a=person("stroll",id++,route,{});
      if(k%3===0) person("stroll",id++,route,{offset:a.offset+.9,speed:a.speed});           // a pair walks together
      if(k%5===0) person("stroll",id++,route,{offset:a.offset+1.8,speed:a.speed,pose:"walk"});
    }
    // Strollers in the lanes of the old town: slow and short.
    for(let k=0;k<16;k++) {
      const u=36+Math.floor(noise(k,3,1312)*80), v=16+Math.floor(noise(k,4,1312)*38);
      const route=[[X(u),Y(v)],[X(u),Y(v+4+Math.floor(noise(k,5,1312)*6))]];
      if(clearRoute(route)) person("stroll",id++,route,{speed:.4});
      else { const r2=[[X(u),Y(v)],[X(u+5+Math.floor(noise(k,6,1312)*5)),Y(v)]]; if(clearRoute(r2)) person("stroll",id++,r2,{speed:.4}); }
    }
    // The klapa in front of the Loggia: five men in a half-circle, singing.
    for(let i=0;i<5;i++) person("sing",id++,[[X(96.5+i*.8),Y(32.4+Math.abs(i-2)*.35)]],{pose:"sing",still:true,face:Math.PI/2+(i-2)*.2,shirt:i%2?white:mat([30,44,84]),hat:i===2?"cap":null});
    // The guide with the red flag and the tour that follows, up Gradska and back.
    const tour=[[X(101),Y(33)],[X(101),Y(50)]];
    if(clearRoute(tour)) {
      person("guide",id++,tour,{speed:.5,offset:0,pose:"guide",hat:"cap",shirt:red});
      for(let i=1;i<=7;i++) person("tourist",id++,tour,{speed:.5,offset:-i*.55,hat:i%3===0?"cap":i%4===1?"straw":null});
    }
    // A painter at Kamerlengo, and another at the canal.
    for(const [u,v,f] of [[11,57,Math.PI/2],[60,0,Math.PI/2]]) person("paint",id++,[[X(u),Y(v)]],{pose:"paint",still:true,face:f,hat:"straw"});
    // Fishermen on the piers
    for(const [u,v,f] of [[59,69.5,Math.PI/2],[56,68,Math.PI/2],[75,52.5,Math.PI/2],[40,5,-Math.PI/2],[112,70,Math.PI]]) if(dry([X(u),Y(v)])) person("fish",id++,[[X(u),Y(v)]],{pose:"fish",still:true,face:f,hat:"cap"});
    // Boys with a ball on the Batarija pitch
    const bx=X(12.5), by=Y(37.5);
    for(let i=0;i<4;i++) person("kick",id++,[[bx-4+i*2.2,by-3],[bx-1+i*2.5,by+4],[bx+4,by-2]],{speed:1.4,offset:i*17,pose:"run",shirt:i%2?blue:red});
    // The wedding on the cathedral steps: bride, groom and guests, photographer
    const wu=103.5, wv=26.2;
    person("bride",id++,[[X(wu),Y(wv)]],{pose:"stand",still:true,face:Math.PI/2,dress:true,shirt:white});
    person("groom",id++,[[X(wu+.8),Y(wv)]],{pose:"stand",still:true,face:Math.PI/2,shirt:black,hat:"top"});
    for(let i=0;i<6;i++) person("guest",id++,[[X(wu-2+i*1.1),Y(wv+1.6+(i%2)*.5)]],{pose:i%2?"wave":"stand",still:true,face:-Math.PI/2});
    person("photo",id++,[[X(wu+.2),Y(wv+4)]],{pose:"photo",still:true,face:-Math.PI/2,hat:"cap"});
    // Café life by the Sea Gate: people sitting with a drink
    for(let i=0;i<8;i++) { const u=102+i%4*1.6, v=57.2+Math.floor(i/4)*1.4; if(dry([X(u),Y(v)])) person("sit",id++,[[X(u),Y(v)]],{pose:"sit",still:true,face:i%2?0:Math.PI}); }
    // Cars park, children play: a few in the Čiovo lanes, strolling the marina
    for(let k=0;k<12;k++) {
      const u=54+Math.floor(noise(k,7,1313)*52), v=76+Math.floor(noise(k,8,1313)*4);
      const route=[[X(u),Y(v)],[X(u+6),Y(v)]];
      if(clearRoute(route)) person("stroll",id++,route,{speed:.5});
    }
    crowd(id);
  }


  // ---- the crowd ---------------------------------------------------------------------------
  // Everywhere there is pavement, people use it: pick a stretch of dry, open ground and let a
  // walker go back and forth along it. Old town, Riva, the suburb's verges, the Čiovo
  // villages and their beaches all get their share.
  function crowd(id) {
    const walkOK=([x,y])=>dry([x,y]) && Split.walkable(Math.floor(x),Math.floor(y));
    const regions=[
      {x0:Trogir.wx(36),y0:Trogir.wy(8),x1:Trogir.wx(122),y1:Trogir.wy(60),n:40,len:[5,14],speed:.45},        // the old town
      {x0:Trogir.wx(14),y0:Trogir.wy(44),x1:Trogir.wx(110),y1:Trogir.wy(62),n:14,len:[8,24],speed:.6},        // the Riva and quays
      {x0:Trogir.wx(34),y0:Trogir.wy(-14),x1:Trogir.wx(100),y1:Trogir.wy(8),n:8,len:[6,16],speed:.55},       // the north bank
      {x0:-1000,y0:-205,x1:-760,y1:-136,n:30,len:[6,18],speed:.55},                                          // the suburb
      ...CiovoTowns.TOWNS.map(t=>({x0:t.x-t.rx,y0:t.y-t.ry-6,x1:t.x+t.rx,y1:t.y+t.ry+6,n:t.has.includes("beach")||t.has.includes("marina")?12:7,len:[5,16],speed:.5}))
    ];
    let k=0;
    for(const r of regions) {
      let made=0;
      for(let tries=0;tries<r.n*30 && made<r.n;tries++) {
        k++;
        const x=r.x0+noise(k,1,1331)*(r.x1-r.x0), y=r.y0+noise(k,2,1331)*(r.y1-r.y0);
        if(!walkOK([x,y])) continue;
        const dir=Math.floor(noise(k,3,1331)*4), dx=[1,0,-1,0][dir], dy=[0,1,0,-1][dir];
        const want=r.len[0]+Math.floor(noise(k,4,1331)*(r.len[1]-r.len[0]));
        let n=0; while(n<want && walkOK([x+dx*(n+1),y+dy*(n+1)])) n++;
        if(n<r.len[0]-1) continue;
        const route=[[Math.floor(x)+.5,Math.floor(y)+.5],[Math.floor(x)+.5+dx*n,Math.floor(y)+.5+dy*n]];
        const a=person("stroll",id++,route,{speed:r.speed*(.7+noise(k,5,1331)*.7),offset:noise(k,6,1331)*300});
        made++;
        if(noise(k,7,1331)<.35 && made<r.n) { person("stroll",id++,route,{offset:a.offset+.9,speed:a.speed}); made++; }     // walking together
        if(noise(k,8,1331)>.9 && made<r.n) { person("kick",id++,route,{speed:1.1,offset:a.offset,pose:"run",shirt:blue}); made++; }   // a child running
      }
    }
    return id;
  }

  // ---- boats ------------------------------------------------------------------------------
  function boat(type,route,speed,w,d,style,o={}) {
    const pts=route.map(([u,v])=>[X(u),Y(v)]);
    if(!along(pts,10).every(wet)) return;
    boats.push({citizen:true,kind:"trogirBoat",trogir:true,type,route:pts,speed,w,d,style,offset:o.offset??0,x:pts[0][0],y:pts[0][1],dir:[1,0],fall:.46,heading:0,wake:o.wake??1});
  }
  function fleet() {
    // channel between the Riva and Čiovo
    const lane=v=>[[30,v],[106,v]];
    boat("trogirTourBoat",lane(70),.9,3,7,1,{offset:0});
    boat("trogirTourBoat",lane(73),.8,3,7,6,{offset:60});
    boat("trogirGulet",lane(71.5),.45,3,7,2,{offset:30});
    boat("trogirSuperyacht",[[16,66],[90,66]],.3,3,9,0,{offset:20});
    boat("trogirRunabout",lane(75),2.0,2,4,4,{offset:9});
    boat("trogirRunabout",lane(68),1.6,2,4,2,{offset:70});
    boat("trogirRib",lane(72),2.4,2,4,3,{offset:44});
    boat("trogirFisher",[[2,76],[2,52],[40,80]],.6,2,5,5,{offset:5});
    // kayaks in the canal, and a rowing boat
    boat("trogirKayak",[[40,6],[84,-5]],.7,2,3,1,{offset:0,wake:0});
    boat("trogirKayak",[[41,6.5],[85,-4.5]],.7,2,3,5,{offset:2,wake:0});
    boat("trogirGajeta",[[60,2],[88,-4]],.4,2,3,3,{offset:50,wake:0});
  }
  function drawBoat(mesh,b,time) {
    const {x,y}=b, h=b.h;
    const idx=((Math.round(h/(Math.PI/8))%16)+16)%16, bob=Math.sin(time*1.7+b.style)*.03;
    const o={x:x-b.w/2,y:y-b.d/2+0,w:b.w,d:b.d,variant:idx*10+b.style};
    // the type's own drawing, turned to the heading; a swaying roll is a small lift
    TrogirSea.draw(mesh,{...o,type:b.type,y:o.y});
    if(b.wake) {
      for(let i=0;i<7;i++) {
        const back2=.8+i*.55, side=(.28+i*.16)*(i%2?1:-1)*1.0;
        const px=x-Math.cos(h)*(Math.max(b.w,b.d)*.5+back2)-Math.sin(h)*side, py=y-Math.sin(h)*(Math.max(b.w,b.d)*.5+back2)+Math.cos(h)*side;
        box(mesh,px,py,.02+bob,.3-i*.02,.12,.04,foam,1,h);
      }
    }
  }

  // ---- gulls and banners ---------------------------------------------------------------------
  function sky() {
    const spots=[[56,62],[78,60],[100,58],[30,60],[60,-4],[110,40],[16,46],[88,-6],[70,66]];
    spots.forEach(([u,v],k)=>{ for(let i=0;i<2;i++) gulls.push({citizen:true,kind:"trogirGull",trogir:true,cx:X(u),cy:Y(v),r:3.5+noise(k,i,1321)*5,speed:.35+noise(k,i,1322)*.3,phase:noise(k,i,1323)*TAU,high:4.2+noise(k,i,1324)*2.5,x:X(u),y:Y(v),dir:[1,0],fall:.46}); });
    // banners: the Land Gate, the Sea Gate, the Town Hall, Kamerlengo, the Duke's palace, the cathedral's tower
    for(const [u,v,z,c] of [[98.5,5.8,5.4,red],[106,53.8,4.2,blue],[112.5,30.6,4.8,red],[20,50.5,4.0,white],[114,21.6,4.7,blue],[108.4,22.3,8.4,red]])
      flags.push({citizen:true,kind:"trogirFlag",trogir:true,x:X(u),y:Y(v),z,cloth:c,dir:[1,0],fall:.46,n:flags.length});
  }
  function drawGull(mesh,g,time) {
    const {x,y,h}=g;
    const z=g.high+Math.sin(time*.9+g.phase)*.3, flap=Math.sin(time*6+g.phase*3);
    box(mesh,x,y,z,.34,.12,.1,bird,1,h);
    box(mesh,x+Math.cos(h)*.2,y+Math.sin(h)*.2,z+.04,.1,.06,.06,bird,1,h);
    box(mesh,x+Math.cos(h)*.27,y+Math.sin(h)*.27,z+.05,.06,.03,.03,beak,1,h);
    for(const s of [-1,1]) box(mesh,x-Math.sin(h)*s*.32,y+Math.cos(h)*s*.32,z+flap*.18,.2,.55,.025,birdWing,1,h);
  }
  function drawFlag(mesh,f,time) {
    box(mesh,f.x,f.y,f.z-.6,.05,.05,1.6,pole);
    for(let i=0;i<5;i++) {
      const s=i*.2, wave=Math.sin(time*3.2-i*.9+f.n)*.1*(i/4+.2);
      box(mesh,f.x+s+.1,f.y+wave,f.z+.85-i*.01,.2,.03,.34,f.cloth);
    }
  }

  // ---- where each one is at a time (also what the screen test sees) -------------------------
  function locate(a,time) {
    if(a.kind==="trogirPerson") {
      if(a.still) { a.x=a.route[0][0]; a.y=a.route[0][1]; a.h=a.face; a.walking=false; }
      else {
        const rushing=fled && now-fled<3.5 ? 2.3 : 1;
        let [x,y,h]=pingPong(a.route,time*rushing,a.speed,a.offset);
        if(a.role==="kick") h+=Math.sin(time*.8+a.id)*.5;
        a.x=x; a.y=y; a.h=h; a.walking=true;
      }
    } else if(a.kind==="trogirBoat") {
      const L=lengthOf(a.route), s=((time*a.speed+a.offset)%(2*L)+2*L)%(2*L), back=s>L;
      const [x,y,ang]=at(a.route,back?2*L-s:s), h=back?ang+Math.PI:ang;
      a.x=x; a.y=y; a.h=h; a.heading=h;
    } else if(a.kind==="trogirGull") {
      const ang=a.phase+time*a.speed, h=ang+Math.PI/2;
      a.x=a.cx+Math.cos(ang)*a.r; a.y=a.cy+Math.sin(ang)*a.r*.8; a.h=h;
    }
    a.dir=[Math.cos(a.h??0),Math.sin(a.h??0)];
  }

  // ---- drawing a person ----------------------------------------------------------------------
  function drawPerson(mesh,p,time) {
    const L=p.look, x=p.x, y=p.y, h=p.h, walking=p.walking;
    const c=Math.cos(h), s=Math.sin(h);
    const SC=1.7, part=(u,v,z,l,w,hh,m)=>box(mesh,x+(c*u-s*v)*SC,y+(s*u+c*v)*SC,z*SC,l*SC,w*SC,hh*SC,m,1,h);
    const startled=fled && now-fled<3.5;
    const phase=time*(walking?(p.role==="kick"?9:startled?10:5.2*Math.max(.6,p.speed*1.2)):0)+p.id, sw=walking?Math.sin(phase):0;
    const sit=p.pose==="sit", z0=sit?.18:0;
    // legs
    if(sit) { for(const v of [-.07,.07]) { part(.05,v,.14,.2,.07,.07,L.pants); part(.17,v,.0,.07,.07,.2,L.pants); } }
    else if(L.dress) part(0,0,.04,.2,.22,.3,L.shirt);
    else for(const v of [-.07,.07]) part(sw*(v>0?1:-1)*.12,v,.02,.08,.07,.3,L.pants);
    // torso, arms, head
    part(0,0,z0+.32,.13,.24,.32,L.shirt);
    const armSwing=startled?1:sw*.7;
    for(const side of [-1,1]) {
      let au=-armSwing*side*.1, az=z0+.36, ah=.26;
      if(p.pose==="sing") au=.04+Math.sin(time*2+p.id+side)*.02;
      if(p.pose==="wave" && side>0) { az+=.2+Math.sin(time*6+p.id)*.06; au=.02; ah=.3; }
      if(p.pose==="guide" && side>0) { az+=.28; au=.03; ah=.28; }
      if(p.pose==="photo") { au=.12; az=z0+.52; ah=.12; }
      if(p.pose==="fish") { au=.12; az=z0+.46; ah=.14; }
      if(p.pose==="paint" && side>0) { au=.15+Math.sin(time*2.4+p.id)*.06; az=z0+.5; ah=.14; }
      if(startled) { az+=.32; ah=.26; }
      part(au,side*.15,az,.06,.06,ah,L.skin);
    }
    part(0,0,z0+.64,.14,.14,.16,L.skin);                               // head
    part(-.02,0,z0+.77,.15,.15,.05,L.hair);
    if(L.hat==="cap") part(.03,0,z0+.8,.17,.17,.05,cap), part(.11,0,z0+.8,.06,.14,.025,cap);
    if(L.hat==="straw") { part(0,0,z0+.8,.28,.28,.025,mat([226,196,120])); part(0,0,z0+.82,.14,.14,.06,mat([226,196,120])); }
    if(L.hat==="top") part(0,0,z0+.8,.12,.12,.15,black);
    if(sit) { part(0,-.2,.1,.3,.3,.04,mat([164,120,80])); }
    // what they are doing
    if(p.pose==="guide") { part(.04,-.15,.5,.04,.04,.9,pole); part(.04,-.15,1.3,.04,.34,.22,guideFlag); }
    if(p.pose==="paint") { part(.38,0,.0,.05,.4,.7,easel); part(.4,0,.5,.04,.4,.34,canvas); part(.41,-.1+Math.sin(time*1.1+p.id)*.05,.55,.02,.07,.05,red); }
    if(p.pose==="fish") { part(.45,.1,.52,.7,.02,.02,pole); part(.8,.1,.12,.01,.01,.44,mat([230,230,230])); }
    if(p.pose==="photo") { part(.18,0,.58,.1,.12,.08,black); }
    if(p.role==="sing") part(.14,0,z0+.66,.02,.05,.02,black);
    if(p.role==="bride") { part(-.1,0,.04,.3,.28,.05,white); part(-.2,0,.2,.04,.2,.5,white); }       // the veil and train
    if(p.role==="kick") { const k=time*1.3+p.id; box(mesh,x+Math.cos(k)*2,y+Math.sin(k*1.3)*2,.06+Math.abs(Math.sin(time*7+p.id))*.3,.12,.12,.12,ball); }
    if(startled) part(0,0,z0+.9,.02,.02,.02,white);
  }

  // ---- the world calls us -----------------------------------------------------------------------
  let ready=false;
  function init() {
    if(ready) return; ready=true;
    if(PEOPLE) stage();
    fleet(); sky();
  }
  let routes;
  function actors(time,calm,view) {
    init();
    now=calm?0:time;
    if(view && !routes) {
      routes=Simulation.routes([...folks,...boats,...gulls,...flags],a=>{
        if(a.route) return Simulation.pathBounds(a.route);
        if(a.kind==="trogirGull") return [a.cx-a.r,a.cy-a.r,a.cx+a.r,a.cy+a.r];
        return [a.x,a.y,a.x,a.y];
      });
    }
    const local=view ? routes(view) : [...folks,...boats,...gulls,...flags];
    for(const a of local) if(a.kind!=="trogirFlag") locate(a,now);
    return local;
  }
  const prior=Split.actorModel;
  function model(a) {
    if(!a.trogir) return prior(a);
    const mesh=[], t=now;
    if(a.kind==="trogirPerson") drawPerson(mesh,a,t);
    else if(a.kind==="trogirBoat") drawBoat(mesh,a,t);
    else if(a.kind==="trogirGull") drawGull(mesh,a,t);
    else drawFlag(mesh,a,t);
    return mesh;
  }
  function startle(x,y,reach=9) {
    init();
    for(const p of folks) {
      locate(p,now);
      if(Math.hypot(x-p.x,y-p.y)<reach) { fled=now; break; }
    }
  }
  const settle=()=>{ fled=0; };
  Split.actorModel=model;
  return {actors,model,startle,settle,folks,boats,gulls,flags};
})();
