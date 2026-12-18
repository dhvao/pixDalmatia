"use strict";

// The police station beside Bačvice (drawn from a photograph: a cream palazzo
// behind a stone wall, with shuttered windows under pediments, a columned
// portico with a balustraded balcony and a dark old tree beside it) and the
// three fire stations that cover the city, Kaštela and Solin.
//
// The camera sees south, east and top faces, so every front faces south.
// All coordinates here are finished-map tiles: split.js stamps the lots after
// the bay has been widened. emergency.js sends the vehicles out of the bays.
const Stations=(()=>{
  const {box,surface,lathe,noise}=World;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});

  const cream=mat([236,218,176],"stucco"), creamDark=mat([212,192,150],"stucco");
  const stone=mat([204,196,178],"ashlar"), rough=mat([176,168,150],"stone"), trim=mat([236,230,212],"stucco");
  const glass=mat([52,66,82]), shutter=mat([226,226,216]), wood=mat([104,66,42]), iron=mat([66,70,72]);
  const fence=mat([236,236,228]), tiles=mat([190,102,70],"pantile"), lead=mat([128,132,134],"stone");
  const blue=mat([34,74,160]), white=mat([244,244,238]), red=mat([188,46,40]), redDark=mat([142,34,32]);
  const yellow=mat([244,196,40]), ink=mat([40,42,46]), concrete=mat([186,182,170],"ashlar"), brass=mat([210,176,96]);
  const bark=mat([92,70,50]), leaf=[mat([44,86,52],"grass"),mat([54,100,58],"grass"),mat([36,72,46],"grass")];

  // Each lot is cleared, paved and then built on. `bays` are where the
  // vehicles stand: x, y and the way they face (π/2 is south).
  const south=Math.PI/2, north=-south, east=0;
  const stations=[
    // North-west of the beach, where the real II. policijska postaja stands
    // between Bačvice and the station, on the street up from the coast. Drawn at
    // three quarters of its first size (see `policeScale`), so the footprint is 9 × 6.
    {id:"policija",kind:"police",name:"Policijska postaja Bačvice",title:"Policija · Bačvice police station",
      lot:[161,28,176,35],building:[162,28,9,6],approach:[166,34],
      bays:[["police",172.6,30.2,north],["police",174.6,30.2,north],["police",172.6,33.0,north],["police",174.6,33.0,north]]},
    {id:"central",kind:"fire",name:"JVP Split",title:"Vatrogasci · Split fire brigade",
      lot:[150,-65,165,-54],building:[151,-65,13,5],approach:[164,-55],
      bays:[["fire",151.6,-57.2,south],["fire",153.9,-57.2,south],["fire",156.2,-57.2,south],["fire",158.5,-57.2,south],
      ["police",160.9,-57.8,south],["police",163,-57.8,south]]},
    {id:"kastela",kind:"fire",name:"DVD Kaštela",title:"Vatrogasci · Kaštela fire station",
      lot:[-3,-246,10,-234],building:[-2,-246,11,5],approach:[8,-236],
      bays:[["fire",-.4,-238.2,south],["fire",2.3,-238.2,south],["police",5,-238.6,south]]},
    {id:"solin",kind:"fire",name:"DVD Solin",title:"Vatrogasci · Solin fire station",
      lot:[163,-163,181,-150],building:[167,-163,13,5],approach:[178,-154],
      bays:[["fire",169,-155.2,south],["fire",171.7,-155.2,south],["police",174.4,-155.6,south]]},
    // Outside Trogir's Land Gate, beyond the road along the channel. Stamped
    // after the Trogir side of the map is laid out (`late`).
    {id:"trogir",kind:"fire",name:"DVD Trogir",title:"Vatrogasci · Trogir fire station",late:true,
      lot:[-901,-131,-885,-118],building:[-900,-131,11,5],approach:[-888,-120],
      bays:[["fire",-898.4,-123.2,south],["fire",-895.7,-123.2,south],["fire",-893,-123.2,south]]},
    // The ambulances wait in front of the hospital.
    {id:"hitna",kind:"hospital",name:"Hitna pomoć",bays:[["ambulance",187.5,44.5,east],["ambulance",194,44.5,east]]},
    // The Marjan crew stages on the shoulder of Marjanski put in fire season.
    {id:"marjan",kind:"reserve",name:"Marjan fire crew",bays:[["fire",-131.5,37.35,east]]}
  ];

  // Called by split.js: clear the ground, pave it and put the stations on it.
  function stamp({fill,place,tile,objects,sites,late=false}) {
    for(const s of stations) {
      if(!s.lot || Boolean(s.late)!==late) continue;
      const [x0,y0,x1,y1]=s.lot;
      for(let i=objects.length-1;i>=0;i--) {
        const o=objects[i];
        if(o.type!=="roadway" && o.x<x1 && o.x+o.w>x0 && o.y<y1 && o.y+o.d>y0) objects.splice(i,1);
      }
      for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) if(tile(x,y)!=="r") fill(x,y,1,1,"p");
      const [x,y,w,d]=s.building;
      place(s.kind==="police"?"policeStation":"fireStation",x,y,w,d,"h",s.id);
      // In front, so a station is named inside a wider quarter such as Firule.
      sites.unshift({name:s.name,title:s.title,approach:s.approach,bounds:[x0-2,y0-2,x1+2,y1+2]});
    }
  }

  const font={P:["110","101","110","100","100"],O:["111","101","101","101","111"],L:["100","100","100","100","111"],
    I:["111","010","010","010","111"],C:["111","100","100","100","111"],J:["001","001","001","101","111"],
    A:["010","101","111","101","101"],V:["101","101","101","101","010"],T:["111","010","010","010","010"],
    R:["110","101","110","110","101"],G:["111","100","101","101","111"],S:["111","100","111","001","111"],
    1:["010","110","010","010","111"],2:["111","001","111","100","111"],3:["111","001","111","001","111"],
    9:["111","101","111","001","111"]};
  // Pixel lettering on a south-facing plane at y, centred on x, bottom at z.
  function text(mesh,word,x,y,z,size,m) {
    const step=size*4, left=x-(word.length*step-size)/2;
    [...word].forEach((ch,n)=>font[ch]?.forEach((bits,j)=>[...bits].forEach((bit,k)=>{
      if(bit==="1") box(mesh,left+n*step+k*size+size/2,y,z+(4-j)*size,size*1.04,.05,size*1.04,m,1.15);
    })));
  }
  const both=(mesh,points,m,light)=>{surface(mesh,points,m,light);surface(mesh,[...points].reverse(),m,light);};
  // A hipped roof over a rectangle.
  function hip(mesh,x0,y0,x1,y1,z,h,m) {
    const w=x1-x0, d=y1-y0, inset=Math.min(w,d)/2, cx=(x0+x1)/2, cy=(y0+y1)/2;
    const a=[x0,y0,z], b=[x1,y0,z], c=[x1,y1,z], e=[x0,y1,z];
    const p=w>=d?[x0+inset,cy,z+h]:[cx,y0+inset,z+h], q=w>=d?[x1-inset,cy,z+h]:[cx,y1-inset,z+h];
    if(w>=d) { both(mesh,[e,c,q,p],m); both(mesh,[a,b,q,p],m); both(mesh,[b,c,q,q],m); both(mesh,[e,a,p,p],m); }
    else { both(mesh,[b,c,q,p],m); both(mesh,[a,e,p,q],m); both(mesh,[c,e,q,q],m); both(mesh,[a,b,p,p],m); }
  }
  function flag(mesh,x,y,z) {
    box(mesh,x,y,z,.06,.06,1.5,iron);
    for(const [k,m] of [[2,red],[1,white],[0,blue]]) box(mesh,x+.36,y,z+.9+k*.17,.66,.04,.17,m);
    box(mesh,x+.36,y+.03,z+1.07,.16,.02,.18,red);
  }

  // A window on the south face (axis "s") or the east face ("e"): stone
  // surround, glass, louvred shutters and, on the grand floor, a pediment.
  function window_(mesh,axis,u,at,z,width,height,{head="lintel",open=false,sill=true}={}) {
    const slab=(du,dz,w,h,m,out)=>axis==="s"
      ? box(mesh,u+du,at+out/2,z+dz,w,out,h,m)
      : box(mesh,at+out/2,u+du,z+dz,out,w,h,m);
    slab(0,-.06,width+.22,height+.14,trim,.05);
    if(open) {
      slab(0,0,width,height,glass,.09);
      slab(0,0,.05,height,trim,.11);
      for(const side of [-1,1]) slab(side*(width/2+.17),0,.24,height,shutter,.1);
    } else {
      slab(0,0,width,height,shutter,.09);
      for(let k=1;k<6;k++) slab(0,k*height/6,width-.08,.03,creamDark,.11);
      slab(0,0,.04,height,creamDark,.12);
    }
    if(sill) slab(0,-.14,width+.34,.08,stone,.16);
    if(head==="lintel") slab(0,height+.14,width+.34,.09,stone,.15);
    if(head==="pediment") {
      slab(0,height+.12,width+.42,.07,stone,.17);
      const half=width/2+.21, base=z+height+.19, top=base+.28, out=at+.14;
      both(mesh,axis==="s"?[[u-half,out,base],[u+half,out,base],[u,out,top],[u,out,top]]
        :[[out,u-half,base],[out,u+half,base],[out,u,top],[out,u,top]],stone);
    }
  }

  function darkTree(mesh,x,y,size,seed) {
    box(mesh,x,y,.02,.34*size,.34*size,2.2*size,bark);
    const crown=[[0,0,2.0,1.5],[-.5,.25,2.7,1.15],[.55,-.1,2.8,1.1],[0,.15,3.6,1.2],[-.15,-.2,4.4,.8],[.5,.35,2.0,.8],[-.65,-.1,1.8,.75]];
    for(const [i,[dx,dy,z,r]] of crown.entries()) {
      const k=r*size;
      lathe(mesh,x+dx*size,y+dy*size,z*size,[[0,k*.55],[k*.35,k*.9],[k*.75,k*.82],[k*1.15,k*.4],[k*1.3,.02]],9,leaf[(i+seed)%3]);
    }
    for(let i=0;i<70;i++) {
      const a=noise(i,seed,31)*Math.PI*2, h=noise(i,seed,32), r=(1.45-h*.9)*size*(.7+.35*noise(i,seed,33));
      box(mesh,x+Math.cos(a)*r,y+Math.sin(a)*r,(1.9+h*3.1)*size,.2*size,.2*size,.2*size,leaf[i%3],.9+noise(i,seed,34)*.35,a);
    }
  }

  // ------------------------------------------------------------ the police
  // The station is drawn at its first, larger size and then scaled down about its
  // north-west corner. A uniform scale keeps every face pointing the same way, so
  // culling and light are unchanged; each face gets its own vertex arrays because
  // box() shares corners between faces.
  const policeScale=.75;
  function policeStation(mesh,o) {
    const start=mesh.length;
    police(mesh,o);
    const k=policeScale, ox=o.x, oy=o.y;
    for(let i=start;i<mesh.length;i++)
      mesh[i].vertices=mesh[i].vertices.map(([x,y,z])=>[ox+(x-ox)*k,oy+(y-oy)*k,z*k]);
  }
  function police(mesh,o) {
    const x0=o.x+1.4, x1=o.x+10.6, y0=o.y+.2, y1=o.y+4.6, mid=(x0+x1)/2, w=x1-x0, d=y1-y0, cy=(y0+y1)/2;
    const ground=2.3, floor=1.72, top=ground+floor*3;
    // Rusticated ground floor, then three floors of cream stucco.
    box(mesh,mid,cy,.02,w+.16,d+.16,ground,stone);
    for(let z=.42;z<ground-.2;z+=.38) {
      box(mesh,mid,y1+.09,z,w+.18,.02,.04,rough);
      box(mesh,x1+.09,cy,z,.02,d+.18,.04,rough);
    }
    box(mesh,mid,cy,ground,w,d,top-ground,cream);
    for(const z of [ground,ground+floor]) {
      box(mesh,mid,cy,z,w+.22,d+.22,.1,trim);
    }
    // Quoins up the corners.
    for(let z=ground+.15,k=0;z<top-.2;z+=.3,k++) {
      const long=k%2?.46:.3;
      box(mesh,x1-long/2+.03,y1+.02,z,long,.05,.22,trim);
      box(mesh,x0+long/2-.03,y1+.02,z,long,.05,.22,trim);
      box(mesh,x1+.02,y1-long/2+.03,z,.05,long,.22,trim);
    }
    // The bracketed cornice and the roof behind it.
    box(mesh,mid,cy,top,w+.3,d+.3,.16,trim);
    for(let x=x0;x<=x1+.01;x+=.4) box(mesh,x,y1+.17,top-.14,.13,.18,.14,stone);
    for(let y=y0+.2;y<=y1;y+=.4) box(mesh,x1+.17,y,top-.14,.18,.13,.14,stone);
    box(mesh,mid,cy,top+.16,w+.7,d+.7,.14,creamDark);
    hip(mesh,x0-.2,y0-.2,x1+.2,y1+.2,top+.3,1.05,tiles);
    for(const [u,v] of [[1.6,1.3],[w-2,2.6],[w/2,1.1]]) box(mesh,x0+u,y0+v,top+.5,.36,.36,1.0,creamDark);
    box(mesh,x1-1.2,cy,top+1.1,.05,.05,1.9,iron);
    box(mesh,x1-1.2,cy,top+2.6,.5,.04,.04,iron); box(mesh,x1-1.2,cy,top+2.9,.34,.04,.04,iron);

    // Five bays of windows on the front, three on the east flank.
    const open=new Set(["0,1","2,2","4,1","3,0"]);
    for(let i=0;i<5;i++) {
      const u=x0+(i+.5)*w/5;
      window_(mesh,"s",u,y1,ground+.42,.62,.92,{head:"pediment",open:open.has(i+",0")});
      window_(mesh,"s",u,y1,ground+floor+.38,.58,.88,{head:"lintel",open:open.has(i+",1")});
      window_(mesh,"s",u,y1,ground+floor*2+.34,.52,.74,{head:"none",open:open.has(i+",2")});
    }
    for(let i=0;i<3;i++) {
      const u=y0+(i+.5)*d/3;
      for(let k=0;k<3;k++) window_(mesh,"e",u,x1,ground+floor*k+.38,.56,.86,{head:k===0?"pediment":"lintel",open:(i+k)%3===0});
      window_(mesh,"e",u,x1,.75,.56,.9,{head:"lintel"});
    }
    for(const u of [x0+.75,x1-.75]) window_(mesh,"s",u,y1+.1,.72,.62,.96,{head:"lintel",open:u>mid});

    // The portico: four banded stone columns under a balustraded balcony.
    const px0=x0+1.45, px1=x1-1.45, front=y1+1.35;
    box(mesh,mid,(y1+front)/2,.02,px1-px0+.4,front-y1+.2,.16,rough);
    for(let k=0;k<2;k++) box(mesh,mid,front+.28+k*.2,.02,2.2,.2,.12-k*.05,stone);
    for(let k=0;k<4;k++) {
      const cx=px0+.2+k*(px1-px0-.4)/3;
      box(mesh,cx,front-.2,.18,.5,.5,.18,stone);
      for(let z=.36,i=0;z<ground-.36;z+=.2,i++) box(mesh,cx,front-.2,z,i%2?.38:.45,i%2?.38:.45,.2,i%2?stone:rough);
      box(mesh,cx,front-.2,ground-.3,.54,.54,.14,trim);
    }
    // The arched door, its fanlight, lamps and the plaque.
    box(mesh,mid,y1+.12,.18,.9,.06,1.35,wood);
    box(mesh,mid,y1+.16,.18,.04,.02,1.35,ink);
    for(let i=0;i<10;i++) {
      const a=Math.PI*i/10, b=Math.PI*(i+1)/10, p=(t,r)=>[mid+Math.cos(t)*r,y1+.15,1.53+Math.sin(t)*r];
      both(mesh,[p(a,0),p(a,.45),p(b,.45),p(b,0)],glass);
      both(mesh,[p(a,.45),p(a,.62),p(b,.62),p(b,.45)],trim);
    }
    for(const side of [-1,1]) {
      box(mesh,mid+side*.85,y1+.18,1.15,.14,.14,.26,brass);
      box(mesh,mid+side*.85,y1+.18,1.4,.2,.2,.07,iron);
    }
    box(mesh,mid+1.25,y1+.13,.9,.38,.04,.3,ink);
    box(mesh,mid,(y1+front)/2+.05,ground-.16,px1-px0+.5,front-y1+.3,.24,trim);
    for(let x=px0-.1;x<=px1+.11;x+=.22) box(mesh,x,front+.06,ground+.08,.09,.09,.38,stone);
    for(let y=y1+.2;y<front;y+=.22) box(mesh,px1+.18,y,ground+.08,.09,.09,.38,stone);
    box(mesh,mid,front+.06,ground+.46,px1-px0+.5,.16,.09,trim);
    box(mesh,px1+.18,(y1+front)/2,ground+.46,.16,front-y1+.1,.09,trim);
    for(const x of [px0-.1,mid-1.1,mid+1.1,px1+.1]) {
      box(mesh,x,front+.06,ground+.08,.2,.2,.52,stone);
      lathe(mesh,x,front+.06,ground+.6,[[0,.05],[.08,.13],[.2,.1],[.26,.02]],8,rough);
    }
    // The blue sign, "POLICIJA", and the flag over the door.
    box(mesh,mid,front+.16,ground-.28,3.1,.08,.56,blue);
    text(mesh,"POLICIJA",mid,front+.22,ground-.18,.074,white);
    box(mesh,mid-1.0,front+.1,ground+.5,.05,.05,1.5,iron);
    for(const [k,m] of [[2,red],[1,white],[0,blue]]) box(mesh,mid-.82,front+.1,ground+1.35+k*.16,.34,.04,.16,m);

    // Plants behind the wall, then the stone wall with its white railing.
    for(const [u,v] of [[2.6,6.2],[3.9,6.3],[7.9,6.2],[9.2,6.0],[6.9,6.35]]) {
      lathe(mesh,o.x+u,o.y+v,.05,[[0,.16],[.28,.3],[.55,.22],[.68,.02]],8,leaf[(u*7|0)%3]);
    }
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      box(mesh,o.x+3.2+Math.cos(a)*.22,o.y+6.1+Math.sin(a)*.22,.62,.45,.09,.05,leaf[1],1.1,a);
    }
    const wallY=o.y+7.35;
    function railing(ax,ay,bx,by) {
      const length=Math.hypot(bx-ax,by-ay), turn=Math.atan2(by-ay,bx-ax), cx=(ax+bx)/2, cy=(ay+by)/2;
      box(mesh,cx,cy,.02,length,.28,.52,rough,1,turn);
      box(mesh,cx,cy,.54,length,.34,.1,stone,1,turn);
      for(let s=.14;s<length;s+=.19) box(mesh,ax+(bx-ax)*s/length,ay+(by-ay)*s/length,.64,.045,.045,.62,fence);
      for(const z of [.74,1.14]) box(mesh,cx,cy,z,length,.05,.05,fence,1,turn);
      for(let s=0;s<=length+.01;s+=length/Math.max(1,Math.round(length/1.7))) {
        const x=ax+(bx-ax)*s/length, y=ay+(by-ay)*s/length;
        box(mesh,x,y,.02,.34,.34,1.32,stone); box(mesh,x,y,1.34,.44,.44,.1,trim);
      }
    }
    // The gate stands open on the left, between two tall piers.
    railing(o.x+3.7,wallY,o.x+4.9,wallY);
    railing(o.x+7.1,wallY,o.x+10.8,wallY);
    railing(o.x+10.8,wallY,o.x+10.8,o.y+4.9);
    railing(o.x+.2,wallY,o.x+1.7,wallY);
    for(const x of [o.x+1.9,o.x+3.5]) {
      box(mesh,x,wallY,.02,.46,.46,1.9,stone);
      box(mesh,x,wallY,1.92,.6,.6,.14,trim);
      lathe(mesh,x,wallY,2.06,[[0,.06],[.1,.17],[.26,.12],[.34,.02]],8,rough);
    }
    for(let k=0;k<5;k++) box(mesh,o.x+3.28,wallY-.14-k*.2,.1,.05,.04,1.5,fence);
    darkTree(mesh,o.x+1.0,o.y+5.4,1.12,3);
    darkTree(mesh,o.x+.7,o.y+3.2,.8,7);
    // Street furniture: the one-way and no-parking signs, the "Policija 192"
    // board and bollards along the pavement.
    box(mesh,o.x+3.5,o.y+7.9,.02,.06,.06,1.6,iron);
    box(mesh,o.x+3.5,o.y+7.92,1.62,.36,.04,.36,blue); box(mesh,o.x+3.5,o.y+7.95,1.7,.07,.02,.22,white);
    lathe(mesh,o.x+3.5,o.y+7.9,1.2,[[0,.17],[.04,.17]],12,red);
    box(mesh,o.x+9.4,o.y+7.9,.02,.06,.06,1.3,iron);
    box(mesh,o.x+9.4,o.y+7.92,1.2,.9,.06,.52,white);
    text(mesh,"192",o.x+9.4,o.y+7.97,1.3,.062,blue);
    for(let u=.6;u<11;u+=1.15) if(Math.abs(u-2.7)>.9) {
      box(mesh,o.x+u,o.y+7.92,.02,.09,.09,.42,iron);
      box(mesh,o.x+u,o.y+7.92,.44,.13,.13,.08,lead);
    }
  }

  // ------------------------------------------------------- the fire stations
  function fireStation(mesh,o) {
    const x0=o.x+.15, x1=o.x+o.w-2.6, y0=o.y+.2, y1=o.y+o.d-.2, mid=(x0+x1)/2, w=x1-x0, cy=(y0+y1)/2, d=y1-y0;
    const tint=o.variant==="central"?mat([232,222,196],"stucco"):o.variant==="kastela"?mat([236,226,210],"stucco"):mat([224,218,200],"stucco");
    box(mesh,mid,cy,.02,w+.1,d+.1,.35,concrete);
    box(mesh,mid,cy,.1,w,d,3.5,tint);
    box(mesh,mid,cy,2.72,w+.18,d+.18,.12,red);
    box(mesh,mid,cy,3.6,w+.26,d+.26,.14,trim);
    box(mesh,mid,cy,3.74,w-.3,d-.3,.03,lead);
    for(const [px,py,pw,pd] of [[mid,y0+.1,w,.14],[mid,y1-.07,w,.14],[x0+.07,cy,.14,d],[x1-.07,cy,.14,d]]) box(mesh,px,py,3.74,pw,pd,.26,tint);
    // The engine doors: red sectional doors with a row of lights, one of
    // them rolled up over a dark bay.
    const doors=3, door=(w-.9)/doors;
    for(let i=0;i<doors;i++) {
      const u=x0+.45+door*(i+.5), width=door-.4, raised=i===1;
      box(mesh,u,y1+.04,.1,width+.28,.08,2.45,trim);
      if(raised) {
        box(mesh,u,y1+.1,.1,width,.04,2.3,ink);
        box(mesh,u,y1+.13,1.85,width,.05,.55,red);
        // The gear lockers glimpsed inside.
        for(let k=0;k<4;k++) box(mesh,u-width/2+.35+k*(width-.7)/3,y1+.13,.2,.3,.02,.9,k%2?yellow:redDark,.8);
      } else {
        box(mesh,u,y1+.11,.1,width,.05,2.35,red);
        for(let z=.55;z<2.3;z+=.46) box(mesh,u,y1+.15,z,width,.02,.035,redDark);
        for(let k=0;k<4;k++) box(mesh,u-width*.375+k*width*.25,y1+.16,1.6,width*.19,.02,.32,glass,1.2);
      }
      box(mesh,u,y1+.14,2.45,.16,.1,.12,yellow);
      // The painted bay on the apron in front of the door.
      for(const side of [-1,1]) box(mesh,u+side*width/2,y1+1.9,.02,.09,3.2,.012,yellow);
    }
    box(mesh,mid,y1+.06,2.92,Math.min(w-.8,5.4),.06,.64,white);
    text(mesh,"VATROGASCI",mid,y1+.11,3.02,.095,red);
    // East flank windows.
    for(let i=0;i<2;i++) for(const z of [.8,1.95]) window_(mesh,"e",y0+1.1+i*(d-2.2),x1,z,.6,.7,{head:"lintel",open:true});

    // The hose-drying tower with its lamp, siren and clock.
    const tx=o.x+o.w-1.35, ty=o.y+2.1;
    box(mesh,tx,ty,.1,2.0,2.2,6.6,tint);
    for(const z of [3.6,6.1]) box(mesh,tx,ty,z,2.16,2.36,.14,red);
    for(let z=.9;z<5.6;z+=1.25) { box(mesh,tx,ty+1.13,z,.5,.05,.7,glass); box(mesh,tx+1.03,ty,z,.05,.5,.7,glass); }
    lathe(mesh,tx,ty+1.12,4.62,[[0,.38],[.07,.38]],14,white);
    box(mesh,tx,ty+1.18,4.69,.04,.02,.3,ink); box(mesh,tx+.1,ty+1.18,4.66,.22,.02,.04,ink);
    box(mesh,tx,ty,6.7,2.3,2.5,.16,trim);
    for(const [dx,dy] of [[-.8,-.9],[.8,-.9],[.8,.9],[-.8,.9]]) box(mesh,tx+dx,ty+dy,6.86,.18,.18,.9,iron);
    hip(mesh,tx-1.15,ty-1.25,tx+1.15,ty+1.25,7.76,.9,tiles);
    lathe(mesh,tx,ty,7.0,[[0,.34],[.2,.4],[.42,.2],[.5,.02]],10,red);
    text(mesh,"193",tx,ty+1.14,2.72,.11,red);
    // A hydrant, a coiled hose and a ladder against the wall.
    const hx=o.x+o.w-.7, hy=o.y+o.d-.55;
    box(mesh,hx,hy,.02,.22,.22,.5,red); box(mesh,hx,hy,.52,.3,.3,.1,yellow); box(mesh,hx,hy,.28,.42,.12,.12,red);
    for(let r=.12;r<.5;r+=.12) lathe(mesh,hx-1.1,hy,.03+r*.1,[[0,r],[.07,r]],14,r%.24<.1?yellow:ink);
    for(const side of [-.17,.17]) box(mesh,x1+.2,y1-1.0+side,.1,.05,.05,2.6,iron);
    for(let z=.35;z<2.6;z+=.26) box(mesh,x1+.2,y1-1.0,z,.04,.38,.04,iron);
    flag(mesh,x0+.4,y0+.5,3.75);
    box(mesh,x1-.8,y0+.7,3.77,1.2,.8,.45,lead);
    box(mesh,x0+1.8,y0+1,3.77,.05,.05,1.4,iron); box(mesh,x0+1.8,y0+1,4.9,.4,.04,.04,iron);
  }

  function draw(mesh,o) {
    if(o.type==="policeStation") { policeStation(mesh,o); return true; }
    if(o.type==="fireStation") { fireStation(mesh,o); return true; }
    return false;
  }
  return {stations,stamp,draw};
})();
