"use strict";

// Trogir and the water round it, laid out from satellite imagery. `TrogirPlan`
// (trogir-plan.js, made by tools/trogir-trace.py) says where the water, the
// terracotta roofs and the trees are, one character per tile; this file turns
// that into the finished map: the channel and its two banks, the island of the
// old town with its streets, walls, squares and landmarks, the Riva and the
// marina, and the Čiovo waterfront opposite. It runs after the Kaštela Bay
// stretch and the Čiovo coast have been stamped and rewrites a rectangle of
// them, so every coordinate below is a map tile: map x = X0+u, map y = Y0+v,
// with u east and v south in the plan's own frame.
const Trogir=(()=>{
  const {noise}=World;
  const X0=-953, Y0=-101;
  const plan=TrogirPlan, PU0=plan.u0, PV0=plan.v0, PW=plan.rows[0].length, PH=plan.rows.length;
  const wx=u=>X0+u, wy=v=>Y0+v;
  const ch=(u,v)=>plan.rows[v-PV0]?.[u-PU0] ?? "?";
  const sites=[], sights=[];
  const inRect=(u,v,[a,b,c,d])=>u>=a && u<a+c && v>=b && v<b+d;

  // The channel's middle line, island side to the mainland side: land north of it
  // is the mainland, land south of it is the island.
  const canalLine=[[-14,22],[-3,22],[10,19.5],[20,16],[30,12],[40,8],[50,3],[60,-3],[70,-7],[80,-7],[90,-7],[100,-6],[110,-5],[125,-2],[170,0]];
  function canalAt(u) {
    for(let i=1;i<canalLine.length;i++) if(u<=canalLine[i][0]) {
      const [a,b]=canalLine[i-1], [c,d]=canalLine[i];
      return b+(d-b)*(u-a)/(c-a);
    }
    return canalLine.at(-1)[1];
  }
  // 'island' | 'mainland' | 'ciovo' for a land tile of the plan.
  function zoneOf(u,v) {
    if(v>=64) return "ciovo";
    if(u>=126 && v>=40) return "ciovo";
    return v<canalAt(u)?"mainland":"island";
  }

  // The streets of the old town: [width, code, points]. Main ways are pale stone.
  const streets=[
    [2,"q",[[13,23],[26,18.5],[38,13],[50,7.5],[62,2],[76,1.5],[90,3.5],[98,7]]],          // Ul. Hrvatskih mučenika
    [2,"p",[[33,24],[33,40],[33,57]]],                                                      // west street beside the pitch
    [2,"q",[[98,8],[98,14],[97,22],[98,26],[101,27]]],                                             // Land Gate to the square
    [2,"q",[[102,27],[105,29],[107,34],[107,40],[107,46],[107,52]]],                                 // to the Sea Gate
    [2,"q",[[101,32],[101,38],[100,44],[99,50],[99,56]]],                                    // Gradska
    [1,"p",[[34,28],[44,28],[58,27],[70,26.5],[84,26],[98,27]]],                            // Matice hrvatske, Ivana Duknovića
    [1,"p",[[34,42],[50,42],[60,40],[72,40],[88,39],[100,38]]],                             // Vukovarska
    [1,"p",[[34,21],[48,21],[58,20],[72,19.5],[86,19],[98,18]]],                            // Sinjska, Šubićeva
    [1,"p",[[44,22],[44,34],[44,50]]],
    [1,"p",[[56,22],[56,34],[56,50]]],
    [1,"p",[[68,20],[68,36],[68,52]]],
    [1,"p",[[80,18],[80,34],[80,52]]],
    [1,"p",[[90,12],[90,28],[90,52]]],
    [2,"p",[[118,5],[121,14],[123,24],[123,34],[119,44]]]                                    // Ul. Jurjeva Trogiranina
  ];
  function stroke(points,width,code,paint) {
    for(let i=1;i<points.length;i++) {
      const [a,b]=points[i-1], [c,d]=points[i], len=Math.max(Math.abs(c-a),Math.abs(d-b));
      for(let s=0;s<=len*2;s++) {
        const t=s/Math.max(1,len*2), u=a+(c-a)*t, v=b+(d-b)*t;
        for(let j=0;j<width;j++) for(let k=0;k<width;k++) paint(Math.floor(u)+k-Math.floor((width-1)/2),Math.floor(v)+j-Math.floor((width-1)/2),code);
      }
    }
  }

  // Everything fixed in place: [name, type, u, v, w, d, code, title?]. Reserved
  // so the lots keep clear of them. The art is in trogir-sights.js.
  // type, u, v, w, d, code the footprint is painted with, variant, name, title.
  const landmarks=[
    {type:"trogirMarkTower",u:11,v:20,w:4,d:4,code:"w",name:"Kula sv. Marka",title:"Kula sv. Marka · St Mark’s tower"},
    {type:"trogirPitch",u:4,v:27,w:18,d:21,code:null,name:"Stadion Batarija",title:"HNK Slaven Trogir · Stadion Batarija"},
    {type:"trogirGlorijet",u:-1,v:36,w:3,d:3,code:"c",name:"Glorijet maršala Marmonta"},
    {type:"trogirKamerlengo",u:15,v:49,w:11,d:9,code:"w",name:"Kula Kamerlengo",title:"Kula Kamerlengo · Kamerlengo castle",gate:"south"},
    {type:"trogirDominican",u:47,v:44,w:14,d:7,code:"h",name:"Crkva sv. Dominika",title:"Crkva i samostan sv. Dominika"},
    {type:"trogirCathedral",u:100,v:13,w:7,d:12,code:"h",name:"Katedrala sv. Lovre",title:"Katedrala sv. Lovre · Cathedral of St Lawrence",mapOverview:true},
    {type:"trogirBellTower",u:107,v:22,w:3,d:3,code:"h",name:"Zvonik sv. Lovre"},
    {type:"trogirLoggia",u:96,v:27,w:5,d:4,code:"h",name:"Gradska loža",title:"Gradska loža · Town Loggia"},
    {type:"trogirClockTower",u:97,v:31,w:3,d:3,code:"h",name:"Gradski sat",title:"Toranj sa satom · Clock tower of St Sebastian"},
    {type:"trogirTownHall",u:109,v:30,w:8,d:7,code:"h",name:"Gradska vijećnica",title:"Gradska vijećnica · Town Hall",court:true},
    {type:"trogirDuke",u:111,v:21,w:6,d:5,code:"h",name:"Kneževa palača",title:"Kneževa palača · Duke’s palace"},
    {type:"trogirCipiko",u:92,v:18,w:6,d:5,code:"h",name:"Palača Čipiko",title:"Palača Čipiko · Čipiko palace"},
    {type:"trogirGate",u:94,v:5,w:9,d:3,code:"w",name:"Kopnena vrata",title:"Kopnena vrata · Land Gate",variant:0,pass:true,mapOverview:true},
    {type:"trogirGate",u:104,v:53,w:6,d:3,code:"w",name:"Morska vrata",title:"Morska vrata · Sea Gate",variant:1,pass:true},
    {type:"trogirStJohn",u:109,v:39,w:5,d:5,code:"h",name:"Crkva sv. Ivana Krstitelja",title:"Crkva sv. Ivana Krstitelja"},
    // Placed from real coordinates fitted to the plan (see docs/maps.md, Trogir): the
    // Garagnin-Fanfogna palace stands by the Land Gate, the small Čipiko palace beside
    // the great one, St Peter's west of the square, St Nicholas' convent (the Kairos
    // relief) south of it on the way to the Riva. St Barbara's is placed by street, not by survey.
    {type:"trogirGaragnin",u:85,v:8,w:10,d:9,code:"h",name:"Palača Garagnin-Fanfogna",title:"Palača Garagnin-Fanfogna · Town Museum"},
    {type:"trogirMalaCipiko",u:87,v:19,w:5,d:4,code:"h",name:"Mala palača Čipiko",title:"Mala palača Čipiko · Small Čipiko palace"},
    {type:"trogirStPeter",u:69,v:29,w:6,d:6,code:"h",name:"Crkva sv. Petra",title:"Crkva sv. Petra · St Peter’s church"},
    {type:"trogirStBarbara",u:62,v:33,w:4,d:5,code:"h",name:"Crkva sv. Barbare",title:"Crkva sv. Barbare · St Barbara’s church"},
    {type:"trogirStNicholas",u:84,v:41,w:9,d:8,code:"h",name:"Samostan sv. Nikole",title:"Benediktinski samostan sv. Nikole · St Nicholas’ convent"}
  ];

  // The town wall. Of the real ring the north wall (Land Gate to St Mark's tower) and
  // the stretches from Kamerlengo and to the Sea Gate along the Riva survive; the west
  // side was pulled down. So: a wall along the whole north shore and the east end, a
  // tower every dozen tiles and one either side of the Land Gate, and short stubs with
  // a tower at each end of the open Riva. Each wall tile is claimed from the houses
  // before the lots are cut. Returns what it built.
  function ring({U0,U1,V0,V1,at,isIsland,foot,reserved,roof,place,wx,wy,alleyCols}) {
    const grid=new Uint8Array(PW*PH), towers=[];
    // the road bridge deck and the footbridge's landing stay open: no wall there
    const gap=(u,v)=>(u>=93 && u<=102 && v<=4) || (u>=44 && u<=49 && v<=14);
    const free=(u,v)=>isIsland(u,v) && !foot[at(u,v)] && !gap(u,v);
    const put=(u,v)=>{ if(free(u,v)) grid[at(u,v)]=1; };
    const median=(a,i,r)=>{ const w=[]; for(let k=-r;k<=r;k++) if(a[i+k]!=null) w.push(a[i+k]); w.sort((x,y)=>x-y); return w[w.length>>1]; };
    const smooth=a=>{
      const m=a.map((x,i)=>x==null?null:median(a,i,3));
      return m.map((x,i)=>{ if(x==null) return null; let t=0,c=0; for(let k=-2;k<=2;k++) if(m[i+k]!=null) { t+=m[i+k]; c++; } return Math.round(t/c); });
    };
    // 1. the north shore: the first island tile below the canal in each column
    const nu=[], nv=[];
    for(let u=16;u<=132;u++) {
      let top=null;
      for(let v=Math.floor(canalAt(u))-3;v<canalAt(u)+34;v++) if(isIsland(u,v)) { top=v; break; }
      nu.push(u); nv.push(top);
    }
    const ns=smooth(nv), north=[];
    nu.forEach((u,i)=>{
      if(ns[i]==null) return;
      let v=ns[i]; while(v<ns[i]+3 && !isIsland(u,v)) v++;
      const prev=north.at(-1);
      if(prev && prev.u===u-1) for(let k=Math.min(prev.v,v);k<=Math.max(prev.v,v);k++) put(u,k);
      put(u,v); north.push({u,v});
    });
    // 2. the east end: the last island tile in each row
    const east=[];
    {
      const ev=[], er=[];
      for(let v=0;v<=50;v++) {
        let right=null;
        for(let u=132;u>=100;u--) if(isIsland(u,v)) { right=u; break; }
        ev.push(v); er.push(right);
      }
      const es=smooth(er);
      ev.forEach((v,i)=>{
        if(es[i]==null) return;
        let u=es[i]; while(u>es[i]-3 && !isIsland(u,v)) u--;
        const prev=east.at(-1);
        if(prev && prev.v===v-1) for(let k=Math.min(prev.u,u);k<=Math.max(prev.u,u);k++) put(k,v);
        put(u,v); east.push({u,v});
      });
    }
    // 3. stubs along the Riva, behind the quay, with a gap at every alley and the Gradska
    const bot=u=>{ for(let v=64;v>=40;v--) if(isIsland(u,v)) return v; return null; };
    const stubs=[];
    for(const [a,b] of [[28,40],[91,103]]) for(let u=a;u<=b;u++) {
      const b0=bot(u); if(b0==null) continue;
      if(alleyCols.includes(u) || (u>=98 && u<=102)) continue;
      put(u,b0-3);
    }
    // 4. towers
    const rect=(u0,v0,w,d)=>{ for(let j=0;j<d;j++) for(let i=0;i<w;i++) if(!free(u0+i,v0+j)) return false; return true; };
    const tower=(u0,v0)=>{
      if(!rect(u0,v0,3,3)) return false;
      if(towers.some(t=>Math.abs(t.u-u0)<5 && Math.abs(t.v-v0)<5)) return false;
      for(let j=0;j<3;j++) for(let i=0;i<3;i++) grid[at(u0+i,v0+j)]=0;
      towers.push({u:u0,v:v0}); return true;
    };
    const along=(list,spacing,make)=>{
      let last=null;
      for(const p of list) if(last===null || Math.hypot(p.u-last.u,p.v-last.v)>=spacing) { if(make(p)) last=p; }
    };
    const northCut=north.filter(p=>p.u>=22);
    along(northCut,13,p=>tower(p.u-1,p.v));
    if(northCut.length) { const e=northCut.at(-1); tower(e.u-2,e.v); }
    along(east.filter(p=>p.v>=10),13,p=>tower(p.u-2,p.v-1));
    if(east.length) { const e=east.at(-1); tower(e.u-2,e.v-2); }
    for(const u0 of [90,104]) {
      let v0=null; for(let v=-3;v<40;v++) if(isIsland(u0+1,v)) { v0=v; break; }
      if(v0!=null) tower(u0,v0);
    }
    for(const u0 of [41,89]) { const b0=bot(u0+1); if(b0!=null) tower(u0,b0-4); }
    // 5. merge wall tiles into runs and place everything
    const used=new Uint8Array(PW*PH), pieces=[];
    const on=(u,v)=>u>=U0&&u<U1&&v>=V0&&v<V1 && grid[at(u,v)] && !used[at(u,v)];
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) {
      if(!on(u,v)) continue;
      let w=1; while(on(u+w,v)) w++;
      if(w>=2) { for(let i=0;i<w;i++) used[at(u+i,v)]=1; pieces.push([u,v,w,1]); }
    }
    for(let u=U0;u<U1;u++) for(let v=V0;v<V1;v++) {
      if(!on(u,v)) continue;
      let d=1; while(on(u,v+d)) d++;
      for(let j=0;j<d;j++) used[at(u,v+j)]=1; pieces.push([u,v,1,d]);
    }
    for(const [u,v,w,d] of pieces) {
      for(let j=0;j<d;j++) for(let i=0;i<w;i++) { reserved[at(u+i,v+j)]=1; roof[at(u+i,v+j)]=0; }
      place("trogirTownWall",wx(u),wy(v),w,d,"w",Math.floor(noise(u,v,911)*997));
    }
    for(const t of towers) {
      for(let j=0;j<3;j++) for(let i=0;i<3;i++) { reserved[at(t.u+i,t.v+j)]=1; roof[at(t.u+i,t.v+j)]=0; }
      place("trogirWallTower",wx(t.u),wy(t.v),3,3,"w",Math.floor(noise(t.u,t.v,912)*997));
    }
    return {walls:pieces.length,towers:towers.length};
  }

  // Water under a bridge deck: the plan calls it land, but small boats may pass below.
  const spans=[];
  function build(api) {
    const {fill,place,tile,objects,north}=api;
    const span=(x,y,w,d)=>{ for(let j=y;j<y+d;j++) for(let i=x;i<x+w;i++) if(tile(i,j)==="~") spans.push([i,j]); };
    const west=-1210;
    // The rectangle we own, in map tiles.
    const U0=PU0, U1=PU0+PW, V0=PV0, V1=PV0+PH;
    const x0=wx(U0), x1=wx(U1), y0=wy(V0), y1=wy(V1);
    // Whatever Čiovo.build stamped here goes: roads dashes, trees, settlement.
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      if(o.x+o.w>x0-4 && o.x<x1+0 && o.y+o.d>y0-4 && o.y<y1) objects.splice(i,1);
    }
    Roadway.erase(x0-4,y0-4,x1,y1);
    const land=new Uint8Array(PW*PH), kind=new Uint8Array(PW*PH);
    const at=(u,v)=>(v-PV0)*PW+(u-PU0);
    // ---- 1. water and land, from the plan ------------------------------------------
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) {
      let c=ch(u,v);
      if(c==="?") c=v>=84 && u<40?"~":v<-10 && u>100?"p":"p";
      if(c!=="~") land[at(u,v)]=1;
    }
    // The two bridges cross open water; the plan sees their decks as land.
    const bridgeGaps=[[94,-9,8,13],[108,60,8,22]];
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) if(bridgeGaps.some(r=>inRect(u,v,r)) && (v<canalAt(u)+6 || v>=60) ) {
      // keep the deck for later, treat as water for the base
    }
    // ---- 2. blend the coast into what was there ------------------------------------
    // The old mainland shore ran about 45 rows nearer the south; take the new coast
    // gradually over the thirty columns west of the plan.
    for(let x=x0-34;x<x0;x++) {
      const u=x-X0, t=(u-(U0-34))/34;
      // old shore row: first water in the column below the old coast
      let old=null;
      for(let y=-120;y<-5;y++) if(tile(x,y)==="~") { old=y; break; }
      if(old===null) continue;
      // plan shore at the plan's own west edge
      let edge=null;
      for(let v=-12;v<60;v++) if(ch(U0+2,v)==="~") { edge=wy(v); break; }
      if(edge===null) continue;
      const shore=Math.round(old+(edge-old)*Math.pow(t,1.3));
      for(let y=shore;y<old;y++) fill(x,y,1,1,"~");
    }
    // ---- 3. paint the tiles --------------------------------------------------------
    const dist=new Uint8Array(PW*PH).fill(9);
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) if(!land[at(u,v)]) dist[at(u,v)]=0;
    for(let pass=1;pass<=4;pass++) for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) {
      if(dist[at(u,v)]!==9) continue;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const a=u+dx, b=v+dy;
        if(a<U0||a>=U1||b<V0||b>=V1) continue;
        if(dist[at(a,b)]===pass-1) { dist[at(u,v)]=pass; break; }
      }
    }
    const roof=new Uint8Array(PW*PH);
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) {
      const x=wx(u), y=wy(v), i=at(u,v);
      if(!land[i]) { fill(x,y,1,1,"~"); continue; }
      const zone=zoneOf(u,v), c=ch(u,v), d=dist[i];
      kind[i]=zone==="island"?1:zone==="mainland"?2:3;
      let code;
      if(zone==="island") {
        code=c==="g"?"g":"p";
        if(c==="R") roof[i]=1;
        if(d===1) code="k";
        else if(d<=3 && (v>=48 || u>=108) && c!=="g") code="q";
      } else if(zone==="mainland") {
        code=c==="g"?"g":c==="d"?"b":(c==="A"?"v":"g");
        if(c==="R") roof[i]=1;
        if(d===1) code="e";
      } else {
        code=c==="g"?"g":(c==="R"||c==="p"||c==="A")?"p":c==="d"?"b":"g";
        if(c==="R") roof[i]=1;
        if(d===1) code="k";
      }
      fill(x,y,1,1,code);
    }
    // ---- 4. the old town's streets --------------------------------------------------
    const isIsland=(u,v)=>u>=U0 && u<U1 && v>=V0 && v<V1 && land[at(u,v)] && kind[at(u,v)]===1;
    for(const [width,code,points] of streets) stroke(points,width,code,(u,v,c)=>{
      if(u<U0||u>=U1||v<V0||v>=V1||!isIsland(u,v)) return;
      roof[at(u,v)]=0; fill(wx(u),wy(v),1,1,c);
    });
    // The roof raster is patchy where shadows and shutters fall. Fill the old town's
    // blocks wherever roofs are thick on the ground, then cut alleys through them.
    const dense=new Uint8Array(PW*PH);
    for(let v=V0+2;v<V1-2;v++) for(let u=U0+2;u<U1-2;u++) {
      let n=0;
      for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) if(ch(u+i,v+j)==="R") n++;
      dense[at(u,v)]=n;
    }
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) {
      const i=at(u,v);
      if(!land[i] || roof[i]) continue;
      const c=ch(u,v);
      if(c==="g" || c==="d") continue;
      const zone=kind[i];
      if(dense[i]>=(zone===1?7:9)) roof[i]=1;
    }
    // alleys: a loose grid through every block, so no house is more than a lot deep
    const alleyCols=[];
    for(let k=0;k<22;k++) {
      const u=34+k*9+Math.floor(noise(k,3,901)*4); alleyCols.push(u);
      for(let v=V0;v<V1;v++) if(isIsland(u,v) && (v>=8 && v<=56)) { roof[at(u,v)]=0; fill(wx(u),wy(v),1,1,"p"); }
    }
    for(let k=0;k<7;k++) {
      const v=14+k*7+Math.floor(noise(k,4,902)*3);
      for(let u=U0;u<U1;u++) if(isIsland(u,v) && u>=34 && u<=121) { roof[at(u,v)]=0; fill(wx(u),wy(v),1,1,"p"); }
    }
    // squares: Trg Ivana Pavla II in front of the cathedral, the quay forecourts
    for(const [u,v,w,d] of [[100,26,10,6],[94,8,10,4],[102,53,8,4],[22,50,10,10],[10,56,20,4]])
      for(let j=0;j<d;j++) for(let i=0;i<w;i++) if(isIsland(u+i,v+j)) { roof[at(u+i,v+j)]=0; fill(wx(u+i),wy(v+j),1,1,"q"); }
    // ---- 4b. the town walls and their towers -----------------------------------------
    const reserved=new Uint8Array(PW*PH), foot=new Uint8Array(PW*PH);
    for(const l of landmarks) for(let v=l.v-1;v<l.v+l.d+1;v++) for(let u=l.u-1;u<l.u+l.w+1;u++)
      if(u>=U0&&u<U1&&v>=V0&&v<V1) { reserved[at(u,v)]=1; if(u>=l.u&&u<l.u+l.w&&v>=l.v&&v<l.v+l.d) foot[at(u,v)]=1; }
    const wallInfo=ring({U0,U1,V0,V1,at,isIsland,foot,reserved,roof,place,wx,wy,alleyCols});
    // ---- 5. house lots from the roof tiles ------------------------------------------
    // keep the promenades open: no house within two tiles of the water on the south
    // side, and none on a street
    const free=(u,v)=>u>=U0 && u<U1 && v>=V0 && v<V1 && roof[at(u,v)] && !reserved[at(u,v)] && dist[at(u,v)]>(kind[at(u,v)]===1 && v>=48?3:1);
    const taken=new Uint8Array(PW*PH);
    const lots=[];
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) {
      if(taken[at(u,v)] || !free(u,v)) continue;
      const wMax=2+Math.floor(noise(u,v,11)*3.4);
      let w=0;
      while(w<wMax && free(u+w,v) && !taken[at(u+w,v)]) w++;
      if(w<2) { taken[at(u,v)]=1; continue; }
      const dMax=2+Math.floor(noise(u,v,12)*3.6);
      let d=1;
      while(d<dMax) {
        let ok=true;
        for(let k=0;k<w;k++) if(!free(u+k,v+d) || taken[at(u+k,v+d)]) { ok=false; break; }
        if(!ok) break;
        d++;
      }
      if(d<2 && w<3) { taken[at(u,v)]=1; continue; }
      for(let j=0;j<d;j++) for(let i=0;i<w;i++) taken[at(u+i,v+j)]=1;
      lots.push({u,v,w,d});
    }
    const placed=[];
    for(const l of lots) {
      const x=wx(l.u), y=wy(l.v), zone=kind[at(l.u,l.v)];
      const variant=Math.floor(noise(x,y,17)*997);
      let type="trogirHouse";
      const toSquare=Math.hypot(l.u+l.w/2-104,l.v+l.d/2-29);
      const toWater=Math.min(...[0,1,2,3,4,5].map(k=>dist[at(Math.min(U1-1,Math.max(U0,l.u)),Math.min(V1-1,l.v+l.d+k))])) ;
      if(zone===1) {
        if(l.v+l.d>=48 && dist[at(l.u,Math.min(V1-1,l.v+l.d))]<=5 && l.w>=2) type=noise(x,y,18)<.7?"trogirShop":"trogirHouse";
        else if(l.w>=3 && l.d>=3 && l.w<=5 && l.d<=5 && noise(x,y,24)<.055) type="trogirTowerHouse";
        else if(l.w>=3 && l.d>=3 && (noise(x,y,19)<(toSquare<22?.34:.1))) type=noise(x,y,25)<.42?"trogirGothicHouse":"trogirPalazzo";
      } else if(zone===3) {
        const n=noise(x,y,20);
        type=l.v<92?(n<.8?"trogirHouse":"trogirShop"):(n<.30?"trogirHouse":n<.55?"trogirVilla":n<.8?"trogirFlats":"trogirHouse");
        if(l.w<3 || l.d<3) type="trogirHouse";
      } else type="trogirShed";
      place(type,x,y,l.w,l.d,"h",variant);
      placed.push({type,x,y,w:l.w,d:l.d});
    }
    // a few lots become a seafront hotel and small chapels, guaranteed at least once
    {
      const convert=(entry,type,variant)=>{ const o=objects.find(o=>o.x===entry.x && o.y===entry.y && o.type===entry.type); if(o) { o.type=type; o.variant=variant; entry.type=type; return true; } return false; };
      const cands=(zoneIds,minW,minD,maxW,maxD)=>placed.filter(e=>HOUSES0.has(e.type) && e.w>=minW && e.d>=minD && e.w<=maxW && e.d<=maxD && zoneIds.includes(kind[at(e.x-X0,e.y-Y0)]));
      const HOUSES0=new Set(["trogirHouse","trogirShop","trogirVilla","trogirFlats"]);
      const pickAt=(list,k)=>list.length?list[Math.floor(noise(k,7,861)*list.length)]:null;
      for(let k=0;k<3;k++) { const e=pickAt(cands([3],5,4,9,7),k*3); if(e) convert(e,"trogirHotel",k*37+5); }
      for(let k=0;k<3;k++) { const e=pickAt(cands([1],3,3,5,5),k*5+1); if(e) convert(e,"trogirChapel",k*41+3); }
    }
    // villas and some houses on the outskirts stand behind a garden wall
    for(const e of placed) {
      if(!(e.type==="trogirVilla" || (e.type==="trogirHouse" && noise(e.x,e.y,862)<.12 && kind[at(e.x-X0,e.y-Y0)]===3))) continue;
      let ok=e.w>=3;
      for(let i=0;i<e.w && ok;i++) if(!"gb".includes(tile(e.x+i,e.y+e.d))) ok=false;
      if(ok) place("trogirGardenWall",e.x,e.y+e.d,e.w,1,"m",e.x);
    }
    // ---- 6. the sights --------------------------------------------------------------
    for(const l of landmarks) {
      const x=wx(l.u), y=wy(l.v);
      for(let j=0;j<l.d;j++) for(let i=0;i<l.w;i++) fill(x+i,y+j,1,1,"q");
      place(l.type,x,y,l.w,l.d,l.code,l.variant??Math.floor(noise(x,y,23)*997));
      if(l.pass) fill(x+Math.floor(l.w/2),y,1,l.d,"q");
      if(l.gate==="south") { // Kamerlengo: a court inside the walls and a gate in the south wall
        fill(x+1,y+1,l.w-2,l.d-2,"q"); fill(x+Math.floor(l.w/2),y+l.d-1,1,1,"q");
        for(let j=1;j<l.d-1;j++) fill(x+l.w-2,y+j,1,1,"w");
      }
      if(l.court) { fill(x+2,y+2,l.w-4,l.d-4,"q"); fill(x+Math.floor(l.w/2),y+l.d-2,1,2,"q"); }
      if(l.type==="trogirPitch") {
        fill(x,y,l.w,l.d,"g");
        for(let i=0;i<l.w;i++) { fill(x+i,y,1,1,"w"); fill(x+i,y+l.d-1,1,1,"w"); }
        for(let j=0;j<l.d;j++) { fill(x,y+j,1,1,"w"); fill(x+l.w-1,y+j,1,1,"w"); }
        fill(x+l.w-1,y+Math.floor(l.d/2),1,2,"q");
      }
    }

    for(const l of landmarks) {
      const x=wx(l.u), y=wy(l.v);
      let best=null;
      for(let j=-1;j<=l.d;j++) for(let i=-1;i<=l.w;i++) {
        if(i>=0 && i<l.w && j>=0 && j<l.d) continue;
        const px=x+i, py=y+j;
        if(!"pqkj".includes(tile(px,py))) continue;
        const score=Math.abs(i-l.w/2)+Math.abs(j-l.d-1)*1.5;      // prefer the south side
        if(!best || score<best.score) best={score,px,py};
      }
      const [ax,ay]=best?[best.px,best.py]:[x+Math.floor(l.w/2),y+l.d];
      sights.push({name:l.name,title:l.title,approach:[ax,ay],bounds:[x-1,y-1,x+l.w+1,y+l.d+1],mapOverview:l.mapOverview});
    }
    // ---- 7. roads and bridges --------------------------------------------------------
    const T=(u,v)=>tile(wx(u),wy(v));
    const isWater=(u,v)=>T(u,v)==="~";
    const paintOn=(u,v,code,over)=>{ if(over.includes(T(u,v))) fill(wx(u),wy(v),1,1,code); };
    // A road: asphalt `half` tiles either side of the line, a verge outside it, dashes
    // down the middle. It never crosses water, paving or buildings.
    const HOUSES=new Set(["trogirHouse","trogirShop","trogirVilla","trogirFlats","trogirShed","trogirPalazzo","trogirGothicHouse","trogirTowerHouse"]);
    function road(points,half,{verge=true,dash=true,over="gbeav",clear=false,quay=false}={}) {
      const pts=[];
      for(let i=1;i<points.length;i++) {
        const [a,b]=points[i-1], [c,d]=points[i], n=Math.ceil(Math.hypot(c-a,d-b)*2);
        for(let k=0;k<=n;k++) pts.push([a+(c-a)*k/n,b+(d-b)*k/n]);
      }
      const near=(u,v)=>{ let m=9; for(const [x,y] of pts) { const e=Math.hypot(x-u-.5,y-v-.5); if(e<m) m=e; } return m; };
      if(clear) for(let i=objects.length-1;i>=0;i--) {
        const o=objects[i];
        if(!HOUSES.has(o.type)) continue;
        let hit=false;
        for(let j=0;j<o.d && !hit;j++) for(let k=0;k<o.w;k++) if(near(o.x+k-X0,o.y+j-Y0)<=half+1.2) { hit=true; break; }
        if(hit) { objects.splice(i,1); for(let j=0;j<o.d;j++) for(let k=0;k<o.w;k++) fill(o.x+k,o.y+j,1,1,"p"); }
      }
      Roadway.lay({fill,tile},points.map(([u,v])=>[wx(u),wy(v)]),half,{pavement:verge,dash,over:over+"vtm",quay});
    }
    // The trunk road comes in from the east to the roundabout in front of the Land
    // Gate, and runs on west along the north bank and away towards Seget. Every
    // road starts and ends on another one, or runs out of sight.
    const HUB=[98,-13], RING=4;
    road([[160,-6],[153,-1],[148,0],[140,-4],[128,-9],[114,-12],[98+RING,-13]],2);
    road([[98-RING,-13],[82,-13],[66,-13],[50,-12],[34,-12],[18,-12],[6,-11],[-6,-2],[-18,14],[-34,18],[-62,14],[-86,6]],2);
    // The roundabout: a ring road round a planted middle.
    for(let v=-18;v<=-8;v++) for(let u=93;u<=103;u++) if(Math.hypot(u+.5-HUB[0],v+.5-HUB[1])<RING-1) paintOn(u,v,"g","gbeav");
    road(Array.from({length:33},(_,i)=>[HUB[0]+RING*Math.cos(i*Math.PI/16),HUB[1]+RING*Math.sin(i*Math.PI/16)]),1.3,{dash:false,verge:false});
    road([[98,-13+RING],[98,-7]],2,{dash:false,over:"gbeavpqk"});
    place("palm",wx(97),wy(-14),1,1,"t",3);
    // The road bridge (Trogirski most): over the canal to the Land Gate. The plan sees
    // its deck as land, so the canal is re-cut first.
    {
      for(let v=-8;v<=4;v++) for(let u=94;u<=101;u++) if(!"hwcm".includes(T(u,v))) fill(wx(u),wy(v),1,1,"~");
      span(wx(96),wy(-9),4,14); place("trogirRoadBridge",wx(96),wy(-9),4,14,"r",1);
      road([[98,5],[98,9]],1.6,{dash:false,over:"gbeavpqk"});
      for(let v=-9;v<=4;v+=3) place("roadDash",wx(97),wy(v),1,1,null,Math.PI/2);
    }
    // Čiovski most: the lifting bridge from the Riva's east end to Čiovo.
    {
      let end=null; for(let v=58;v<96;v++) if(!isWater(114,v)) { end=v; break; }
      const top=56, bot=(end??78);
      for(let v=top+1;v<bot;v++) for(let u=108;u<=116;u++) if(!"hwcm".includes(T(u,v))) fill(wx(u),wy(v),1,1,"~");
      span(wx(111),wy(top),3,bot-top+1); place("trogirLiftBridge",wx(111),wy(top),3,bot-top+1,"j",0);
    }
    // Pješački most: a footbridge over the canal beside the market.
    {
      let top=null,bot=null;
      for(let v=-6;v<=24;v++) if(isWater(46,v)) { if(top===null) top=v; bot=v; }
      if(top!==null) { span(wx(46),wy(top-1),2,bot-top+3); place("trogirFootBridge",wx(46),wy(top-1),2,bot-top+3,"j",2); }
    }

    // ---- 7b. Most hrvatskih branitelja and the road along Čiovo's north shore ---------
    // (needs the boats' water: this runs before the berths are claimed)
    const shoreLow=u=>{ const r=(()=>{ for(let v=50;v<100;v++) if(isWater(u,v)) return v; return null; })(); if(r===null) return null; for(let v=r+8;v<95;v++) if(!isWater(u,v) && !isWater(u,v+1) && !isWater(u,v+2) && !isWater(u,v+3) && !isWater(u,v+4)) return v-1; return null; };
    {
      const col=143, FOOT=[144,89];
      let top=null,bot=null;
      for(let v=6;v<40;v++) if(isWater(col,v)) { top=v; break; }
      for(let v=96;v>40;v--) if(isWater(col,v)) { bot=v; break; }
      if(top!==null && bot!==null) {
        const x=wx(col-1), y=wy(top-1), d=bot-top+3;
        for(let v=top-1;v<=bot+1;v++) for(let u=col-3;u<=col+3;u++) if(!"hwcm".includes(T(u,v)) && v>=top && v<=bot) fill(wx(u),wy(v),1,1,"~");
        span(x,y,4,d); place("trogirNewBridge",x,y,4,d,"r",2);
        road([[148,0],[144,6],[144,top-1]],2,{over:"gbeavpkq",clear:true});
        // The bridge lands on one junction: the shore road both ways and the road inland.
        road([[144,bot+1],FOOT],2,{over:"gbeavpkq",clear:true});
        road([FOOT,[147,100.5]],2,{over:"gbeavpkq",clear:true});
        const mx=wx(col+4), my=wy(bot+3);
        if(["g","p","b","k","e","v"].includes(T(col+4,bot+3))) {
          place("trogirMemorial",mx,my,6,5,"q",1);
          sites.push({name:"Most hrvatskih branitelja",title:"Most hrvatskih branitelja · Bridge of the Croatian Defenders",approach:[wx(col),wy(bot+8)],bounds:[wx(col-3),wy(top-2),wx(col+9),wy(bot+9)],mapOverview:true});
        }
      }
      // It comes up from the western road, runs behind the quays to the bridge
      // and leaves east for Slatine.
      const pts=[[79,100.5]];
      for(let u=84;u<=136;u+=4) { const b=shoreLow(u); if(b!==null) pts.push([u,b+3]); }
      road([...pts,FOOT,[153,79]],2,{over:"gbeavpkq",clear:true,quay:true});
    }
    // ---- 8. the Riva, the marina and every boat ---------------------------------------
    const busy=new Set();
    const waterRect=(u,v,w,d,pad=0)=>{
      for(let j=-pad;j<d+pad;j++) for(let i=-pad;i<w+pad;i++) if(!isWater(u+i,v+j) || busy.has((v+j)*400+u+i)) return false;
      return true;
    };
    const claim=(u,v,w,d)=>{ for(let j=0;j<d;j++) for(let i=0;i<w;i++) busy.add((v+j)*400+u+i); };
    // `dir`: 0 east, 4 south, 8 west, 12 north in sixteenths of a turn
    const berth=(type,u,v,w,d,dir,style)=>{
      if(!waterRect(u,v,w,d)) return false;
      claim(u,v,w,d);
      place(type,wx(u),wy(v),w,d,null,dir*10+style);
      return true;
    };
    // the first water south of the Riva and the last before Čiovo, per column
    const rivaTop=u=>{ for(let v=50;v<100;v++) if(isWater(u,v)) return v; return null; };
    const ciovoTop=u=>{ const r=rivaTop(u); if(r===null) return null; for(let v=r+8;v<95;v++) if(!isWater(u,v) && !isWater(u,v+1) && !isWater(u,v+2) && !isWater(u,v+3)) return v-1; return null; };
    // quay furniture along the Riva: bollards, lamps, benches, palms
    for(let u=18;u<=108;u+=1) {
      const v=rivaTop(u); if(v===null) continue;
      const q=v-1;                               // the quay's edge row
      if(!"kqp".includes(T(u,q))) continue;
      if(u%9===0 && "kqp".includes(T(u,q-1)) ) { place("streetLamp",wx(u),wy(q-1),1,1,"m",0); }
      else if(u%9===4 && u>26 && "kqp".includes(T(u,q-2))) place("palm",wx(u),wy(q-2),1,1,"t",u%7);
      else if(u%9===6 && "kqp".includes(T(u,q-2)) && noise(u,v,801)<.6) place("bench",wx(u),wy(q-2),1,1,"m",1);
    }
    // moorings along the Riva, stern to the quay, bows to the south
    let u=22;
    while(u<108) {
      const v=rivaTop(u);
      if(v===null) { u++; continue; }
      if(u>=56 && u<=63) { u=64; continue; }          // the Municipal pier
      if(u>=100) break;
      const n=noise(u,v,811), s=Math.floor(noise(u,v,812)*10);
      let w=2,d=4,type;
      if(n<.09) { type="trogirSuperyacht"; w=3; d=9; }
      else if(n<.17) { type="trogirGulet"; w=3; d=7; }
      else if(n<.23) { type="trogirTourBoat"; w=3; d=7; }
      else if(n<.45) { type="trogirRunabout"; w=2; d=4; }
      else if(n<.60) { type="trogirFisher"; w=2; d=5; }
      else if(n<.78) { type="trogirGajeta"; w=2; d=3; }
      else { type="trogirSloop"; w=2; d=5; }
      if(berth(type,u,v,w,d,4,s)) u+=w+(w===3?1:0);
      else u++;
    }
    // a second row of small boats nosed in between the big ones
    for(let k=0;k<80;k++) {
      const uu=24+Math.floor(noise(k,1,821)*76), v=(rivaTop(uu)??60)+10+Math.floor(noise(k,2,822)*5);
      const t=["trogirGajeta","trogirRib","trogirKayak","trogirSloop"][Math.floor(noise(k,3,823)*4)];
      berth(t,uu,v,t==="trogirSloop"?2:2,t==="trogirSloop"?5:4,Math.floor(noise(k,4,824)*16),Math.floor(noise(k,5,825)*10));
    }
    // the Municipal pier with the excursion boats at it
    {
      const v0=rivaTop(59);
      if(v0!==null) {
        place("trogirPier",wx(59),wy(v0-1),2,13,"j",3); claim(58,v0,4,13);
        berth("trogirTourBoat",55,v0+1,3,8,4,1); berth("trogirTourBoat",62,v0+2,3,7,4,6);
        place("trogirBeacon",wx(59),wy(v0+12),1,1,"m",1);
      }
    }
    // the marina on Čiovo's north shore: floating piers with boats either side
    for(let pu=53;pu<=104;pu+=8) {
      const b=ciovoTop(pu); if(b===null) continue;
      const len=Math.min(12,b-rivaTop(pu)-10);
      if(len<5) continue;
      if(!waterRect(pu,b-len+1,2,len)) continue;
      place("trogirPier",wx(pu),wy(b-len+1),2,len,"j",pu); claim(pu,b-len+1,2,len);
      for(let k=0;k<len-3;k+=4) {
        const t=noise(pu,k,831);
        const mk=(side,x)=>{
          const type=t<.2?"trogirSloop":t<.5?"trogirRunabout":t<.7?"trogirRib":t<.88?"trogirFisher":"trogirGulet";
          const dd=type==="trogirSloop"||type==="trogirFisher"?5:type==="trogirGulet"?7:4, ww=type==="trogirGulet"?3:2;
          berth(type,x-(side<0?ww-0:0),b-len+1+k,ww,dd,12,Math.floor(noise(x,k,832)*10));
        };
        mk(-1,pu); mk(1,pu+2);
      }
    }


    // ---- 8b. bollards, walls, wells, tubs and lanterns ----------------------------------
    for(let uq=24;uq<=96;uq+=9) {
      const v=rivaTop(uq); if(v===null) continue;
      const q=v-1; let ok=true;
      for(let i=0;i<9;i++) if(T(uq+i,q)!=="k") ok=false;
      if(ok) place("trogirQuay",wx(uq),wy(q),9,1,null,uq);
    }
    for(const [u0,v0,w0,d0] of [[100,26,10,6],[94,8,10,4],[102,53,8,4],[22,50,10,10],[10,56,20,4]]) {      // the squares
      const sqs=[];
      for(let v=v0;v<v0+d0;v++) for(let u=u0;u<u0+w0;u++) if(T(u,v)==="q") sqs.push([u,v]);
      if(!sqs.length) continue;
      const [cu,cv]=sqs[Math.floor(sqs.length/2)];
      if(noise(u0,v0,871)<.55) place("trogirWell",wx(cu),wy(cv),1,1,"m",u0);
      for(const [u,v] of sqs) {
        const nbH=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>T(u+a,v+b)==="h");
        const n=noise(u,v,872);
        if(nbH && n<.16) place("trogirTub",wx(u),wy(v),1,1,"m",Math.floor(n*500));
        else if(nbH && n>.93) place("trogirLantern",wx(u),wy(v),1,1,"m",0);
      }
    }
    // alley corners: flower tubs beside doors, a lantern here and there
    for(let v=V0;v<V1;v++) for(let u=U0;u<U1;u++) {
      if(T(u,v)!=="p" || !isIsland(u,v)) continue;
      const n=noise(u,v,873);
      if(n>.12) continue;
      const nbH=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>T(u+a,v+b)==="h").length;
      const open4=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>"pqkj".includes(T(u+a,v+b))).length;
      if(nbH>=1 && open4>=3) place(n<.07?"trogirTub":"trogirLantern",wx(u),wy(v),1,1,"m",Math.floor(n*9000)%97);
    }
    // the bus station by the roundabout on the mainland side
    {
      let spot=null;
      for(let r=2;r<34 && !spot;r++) for(let a=0;a<24 && !spot;a++) {
        const u=Math.round(98+Math.cos(a/24*Math.PI*2)*r*1.5), v=Math.round(-13+Math.sin(a/24*Math.PI*2)*r);
        let ok=true;
        for(let j=-1;j<=4 && ok;j++) for(let i=-1;i<=8;i++) if(!"gv".includes(T(u+i,v+j)) && !(i<0||i>7||j<0||j>3) ) ok=false; else if(i>=0&&i<8&&j>=0&&j<4&&!"gv".includes(T(u+i,v+j))) ok=false;
        if(ok && !objects.some(o=>o.x<wx(u)+9 && o.x+o.w>wx(u)-1 && o.y<wy(v)+5 && o.y+o.d>wy(v)-1)) spot=[u,v];
      }
      if(spot) {
        const [u,v]=spot;
        place("trogirBusStation",wx(u),wy(v),8,4,"v",3);
        sites.push({name:"Autobusni kolodvor",title:"Autobusni kolodvor Trogir · Bus station",approach:[wx(u)+4,wy(v)+4],bounds:[wx(u),wy(v),wx(u)+8,wy(v)+4]});
      }
    }
    // ---- 9. planting, market stalls, car parks, small things --------------------------
    const free1=(u,v,codes="gp")=>codes.includes(T(u,v));
    // Park Fortin and the north bank: planes, pines and palms, with benches on the path
    for(let v=-12;v<=26;v++) for(let u=36;u<=84;u++) {
      if(T(u,v)!=="g" || v>=canalAt(u)-3 || zoneOf(u,v)!=="mainland") continue;
      const n=noise(u,v,841), n2=noise(u,v,842);
      if(n<.16 && [[1,0],[0,1],[-1,0],[0,-1]].every(([a,b])=>"gv".includes(T(u+a,v+b)))) {
        place(n2<.4?"planeTree":n2<.7?"palm":"pine",wx(u),wy(v),1,1,"t",Math.floor(n*97));
      }
    }
    // the bank promenade: a paved walk right on the canal, with benches and lamps
    for(let u=34;u<=100;u++) {
      const cv=canalAt(u);
      for(let v=Math.floor(cv)-8;v<cv;v++) if(isWater(u,v+1) && "gbev".includes(T(u,v))) {
        fill(wx(u),wy(v),1,1,"q");
        if(u%10===3 && "gbev".includes(T(u,v-1))) place("streetLamp",wx(u),wy(v-1),1,1,"m",0);
        else if(u%10===7 && "gbev".includes(T(u,v-1))) place("bench",wx(u),wy(v-1),1,1,"m",0);
        break;
      }
    }
    // the market: rows of stalls on the north bank
    {
      let n=0;
      for(let u=47;u<=56;u+=2) for(const dv of [-9,-6]) {
        const v=Math.floor(canalAt(u))+dv;
        if(["g","b","v","q"].every(c=>c) && "gbvq".includes(T(u,v)) && "gbvq".includes(T(u+1,v)) && "gbvq".includes(T(u,v+1))) {
          place(n%3===0?"trogirParasols":"trogirStall",wx(u),wy(v),2,1,"m",n); n++;
        }
      }
    }
    // old-town greenery: gardens inside the blocks and cypresses by the walls
    for(let v=0;v<=60;v++) for(let u=0;u<=125;u++) {
      if(zoneOf(u,v)!=="island" || T(u,v)!=="g" || reserved[at(u,v)]) continue;
      const n=noise(u,v,851);
      if(n<.22 && [[1,0],[0,1],[-1,0],[0,-1]].every(([a,b])=>"gpq".includes(T(u+a,v+b)))) {
        const k=noise(u,v,852);
        place(k<.35?"cypress":k<.6?"olive":k<.8?"palm":"oleander",wx(u),wy(v),1,1,"t",Math.floor(k*60));
      }
    }
    // parking: rectangles of paved ground on the mainland fill with parked cars
    {
      const seen=new Set();
      for(let v=-30;v<45;v++) for(let u=-12;u<150;u++) {
        if(seen.has(v*400+u)) continue;
        if(zoneOf(u,v)!=="mainland" || T(u,v)!=="v") continue;
        let w=0; while(T(u+w,v)==="v" && zoneOf(u+w,v)==="mainland" && !seen.has(v*400+u+w)) w++;
        if(w<6) continue;
        let d=0; while(d<4) { let ok=true; for(let i=0;i<w;i++) if(T(u+i,v+d)!=="v") ok=false; if(!ok) break; d++; }
        if(d<3) continue;
        for(let j=0;j<d;j++) for(let i=0;i<w;i++) seen.add((v+j)*400+u+i);
        place("parkingLot",wx(u),wy(v),w,d,null);
        for(let i=0;i<w;i+=2) if(noise(u+i,v,861)>.3) place("parkedCar",wx(u+i),wy(v),1,2,"m",Math.floor(noise(u+i,v,862)*20));
      }
    }
    // cars and scooters on the old town's streets, cats and gulls
    for(let v=0;v<=62;v++) for(let u=0;u<=126;u++) {
      const c=T(u,v), n=noise(u,v,871);
      if(zoneOf(u,v)!=="island") continue;
      if((c==="p"||c==="q") && n<.012) place(noise(u,v,872)<.5?"cat":"scooter",wx(u),wy(v),1,1,noise(u,v,872)<.5?null:"m",Math.floor(n*5000)%60);
      else if((c==="k"||c==="q") && n>.985) place("gull",wx(u),wy(v),1,1,null,Math.floor(n*9000)%90);
    }

    // ---- 11. Brodogradilište: the boat warehouse and yard on the north bank -----------
    {
      const yu0=6, yv0=-8, yw=40, yd=17;
      for(let i=objects.length-1;i>=0;i--) { const o=objects[i]; if(HOUSES.has(o.type) && o.x>=wx(yu0-2) && o.x<wx(yu0+yw) && o.y>=wy(yv0-2) && o.y<wy(yv0+yd)) { objects.splice(i,1); for(let j=0;j<o.d;j++) for(let k=0;k<o.w;k++) fill(o.x+k,o.y+j,1,1,"g"); } }
      for(let v=yv0;v<yv0+yd;v++) for(let u=yu0;u<yu0+yw;u++) if("gbev".includes(T(u,v)) && v<canalAt(u)-2) fill(wx(u),wy(v),1,1,"p");
      place("trogirShipyardHall",wx(9),wy(-7),14,7,"h",6);
      place("trogirShipyardHall",wx(25),wy(-7),9,6,"h",3);
      place("trogirShop",wx(36),wy(-7),4,3,"h",5);                              // the yard office
      // slipway with a hull on a cradle, a travel lift and boats up on stands
      const sv=Math.floor(canalAt(27))-6;
      for(let v=sv;v<sv+7;v++) for(let u=27;u<=29;u++) if(T(u,v)!=="h") fill(wx(u),wy(v),1,1,v>=sv+3?"j":"p");
      place("cradleBoat",wx(27),wy(sv-1),3,6,"m",2);
      place("travelLift",wx(33),wy(-1),4,4,"c",0);
      for(const [du,dv,ww,dd,i] of [[9,2,2,5,0],[12,2,2,5,1],[15,2,2,5,2],[18,3,3,2,3],[38,-2,2,5,4]]) place("cradleBoat",wx(du),wy(dv),ww,dd,"m",i);
      place("trogirGantry",wx(21),wy(2),6,4,null,1);
      for(let i=0;i<5;i++) place("trogirYard",wx(37+i*0),wy(1+i*2),3,2,null,i);
      for(let i=0;i<4;i++) place("parkedCar",wx(8+i*2),wy(-9),1,2,"m",i*5);
      // the launch: boats in the water in front of the slipway
      berth("trogirTourBoat",30,sv+8,3,7,4,3); berth("trogirRib",25,sv+8,2,4,4,5); berth("trogirFisher",33,sv+7,2,5,4,2);
      sites.push({name:"Brodogradilište",title:"Brodogradilište Trogir · Shipyard",approach:[wx(22),wy(1)],bounds:[wx(yu0),wy(yv0),wx(yu0+yw),wy(yv0+yd)],mapOverview:true});
    }
    sites.push({name:"Trogir",title:"Trogir · UNESCO old town",approach:[wx(101),wy(34)],bounds:[wx(3),wy(-3),wx(125),wy(62)],mapOverview:true});
    return {lots:placed.length};
  }

  // Planting, rocks and street furniture that the late roads ran over come away.
  const SWEEP=new Set(["shoreRocks","poplar","willow","agave","forest","karstWall","pine","olive","cypress","tamarisk","oleander","cat","gull","scooter","parkedCar","bench","palm","streetLamp","planeTree","trogirParasols","trogirStall"]);
  const ROADSIDE=new Set(["trogirRoadBridge","trogirLiftBridge","trogirFootBridge","trogirNewBridge","trogirStall","trogirParasols","trogirLantern","trogirBusStation","trogirPetrol","trogirSupermarket","trogirYard"]);
  const TREES=new Set(["pine","olive","cypress","tamarisk","oleander","agave","forest","palm","planeTree","poplar","willow","karstWall"]);
  function sweep(objects,tile,fill) {
    let n=0;
    // Our own buildings may not stand on a carriageway the later roads laid over them.
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      if(!/^(trogir(House|Villa|Flats|Shop|Palazzo|Shed|Farm|Barn|School|Health|Hotel)|ciovo(Villa|Resort))$/.test(o.type)) continue;
      const pad=/Shop|Farm|Barn|Villa/.test(o.type)?2:1;
      let hit=false;
      for(let j=-1;j<=o.d+pad-1 && !hit;j++) for(let k=-1;k<=o.w+pad-1;k++) if(tile(o.x+k,o.y+j)==="r") { hit=true; break; }
      if(!hit) continue;
      objects.splice(i,1); n++;
      if(fill) for(let j=0;j<o.d;j++) for(let k=0;k<o.w;k++) if("hwm".includes(tile(o.x+k,o.y+j))) fill(o.x+k,o.y+j,1,1,"g");
    }
    for(let i=objects.length-1;i>=0;i--) {
      const o=objects[i];
      if(!SWEEP.has(o.type)) continue;
      let hit=false;
      const pd=o.type==="agave"?1:0; for(let j=-pd;j<o.d+pd && !hit;j++) for(let k=-pd;k<o.w+pd;k++) { const c=tile(o.x+k,o.y+j); if(c==="r" || (c==="~" && TREES.has(o.type))) { hit=true; break; } }
      if(hit) { objects.splice(i,1); n++; }
    }
    return n;
  }
  // Walkable ground that nothing can reach (an islet of the traced plan, a yard shut in
  // by houses) is closed so the map never shows an unreachable lawn. Flooded from the
  // Land Gate, the bridges and the edges of the box we own.
  function seal({fill,tile}) {
    const X0b=wx(-14), X1b=wx(153), Y0b=wy(-30), Y1b=wy(101), W=X1b-X0b, H=Y1b-Y0b;
    const walk=(x,y)=>"pskqjgaborvexz".includes(tile(x,y));
    const seen=new Uint8Array(W*H), id=(x,y)=>(y-Y0b)*W+(x-X0b), stack=[];
    const seed=(x,y)=>{ if(x>=X0b && x<X1b && y>=Y0b && y<Y1b && walk(x,y) && !seen[id(x,y)]) { seen[id(x,y)]=1; stack.push([x,y]); } };
    seed(wx(98),wy(7)); seed(wx(98),wy(-12)); seed(wx(144),wy(78));
    for(let x=X0b;x<X1b;x++) { seed(x,Y0b); seed(x,Y1b-1); }
    for(let y=Y0b;y<Y1b;y++) { seed(X0b,y); seed(X1b-1,y); }
    while(stack.length) {
      const [x,y]=stack.pop();
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) seed(x+a,y+b);
    }
    let closed=0;
    for(let y=Y0b;y<Y1b;y++) for(let x=X0b;x<X1b;x++) {
      if(!walk(x,y) || seen[id(x,y)]) continue;
      let wet=0; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) if(tile(x+a,y+b)==="~") wet++;
      fill(x,y,1,1,wet>=3?"~":"i"); closed++;
    }
    return closed;
  }
  return {build,sweep,seal,spans,sites,sights,wx,wy,ch,X0,Y0,zoneOf,streets,landmarks};
})();
