"use strict";

// The Pula Arena: white Istrian limestone, a full ring of arches with four
// towers, stepped seats full of people and a timber gate on the side of the
// city. The plan is pula-plan.js. The near half of the outer ring is a separate
// layer (`curtain`) so it can stand whole from the city and clear away once the
// hero is inside it.
const PulaArena=(()=>{
  const {noise}=World;
  const {box,surface,within}=PulaKit;
  const {arena}=PulaPlan;
  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const glow=color=>({color,texture:"fine",lit:true});

  const sand=mat([214,176,118],"earth"), sandWorn=mat([196,156,104],"earth"), sandRing=mat([170,126,86],"earth");
  const limestone=mat([232,216,184],"ashlar"), bright=mat([250,236,206],"ashlar"), shaded=mat([184,164,134],"ashlar");
  const rustic=mat([196,174,140],"ashlar"), dark=mat([66,54,52]);
  const seat=mat([214,196,162],"pavers"), riser=mat([166,146,118],"ashlar"), seatWorn=mat([198,180,148],"pavers");
  const timber=mat([122,78,48]), timberDark=mat([82,52,36]), iron=mat([72,76,84]), bronze=mat([176,132,66]);
  const gold=mat([240,192,88]), purple=mat([112,48,112]), crimson=mat([184,42,46]), marble=mat([244,234,214],"ashlar");
  const ember=glow([255,128,40]);
  // The people, in the colours of the swimmers on Bačvice.
  const skin=[[222,168,126],[196,138,98],[164,108,76]].map(c=>mat(c));
  const hair=[[58,42,32],[122,86,48],[196,164,104],[40,40,44]].map(c=>mat(c));
  const cloth=[[210,48,46],[36,96,178],[244,206,64],[34,150,130],[238,240,236],[38,40,50],[226,112,150],[232,130,44],
    [236,226,200],[236,226,200],[150,70,150]].map(c=>mat(c));
  // Boxes turned to face the camera squarely.
  const turn=Math.atan2(-.626,.78);
  const right=(x,y,d)=>[x+.78*d,y-.626*d];

  // A four-sided block from z0 to z1. `points` run anticlockwise seen from above.
  function prism(mesh,points,z0,z1,top,side=top) {
    surface(mesh,points.map(([x,y])=>[x,y,z1]),top);
    for(let i=0;i<4;i++) {
      const a=points[i], b=points[(i+1)%4];
      surface(mesh,[[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1]],side);
    }
  }
  const at=(a,o)=>{ const p=arena.ring(a,o); return [p.x,p.y]; };
  // A block of the ring between two angles and two distances from the sand.
  const ringBlock=(mesh,a0,a1,o0,o1,z0,z1,top,side)=>
    prism(mesh,[at(a0,o0),at(a0,o1),at(a1,o1),at(a1,o0)],z0,z1,top,side);

  const clamp=v=>Math.max(0,Math.min(1,v)), smooth=v=>{ v=clamp(v); return v*v*(3-2*v); };
  // 1 on the far side of the ring, 0 on the side nearest the camera.
  const farness=a=>smooth((.35-Math.sin(a))/.95);
  // The near half, where the tall wall would hide the sand.
  const near=a=>Math.sin(a)>.46;
  // Inside the gate passage (which runs south out of the sand, to the city).
  const inPassage=(x,y,pad=0)=>arena.gate.has(x,y,pad);
  const passageBlock=(a0,a1,o0,o1)=>[at(a0,o0),at(a0,o1),at(a1,o1),at(a1,o0),at((a0+a1)/2,(o0+o1)/2)]
    .some(([x,y])=>inPassage(x,y,.05));
  const segments=154, step=Math.PI*2/segments;
  // The ring is built, and comes down, in sectors: the crowd is grouped the same way.
  const sectors=16, sectorOf=a=>Math.floor((a%(Math.PI*2)+Math.PI*2)%(Math.PI*2)/(Math.PI*2)*sectors)%sectors;

  // ---- seats -----------------------------------------------------------------
  const tierStart=i=>arena.podium+i*arena.tier;
  // Height of the top of tier i at angle a; far seats climb steeply.
  const tierTop=(a,i)=>{
    const f=farness(a);
    return (.34+.5*f)+i*(.17+.4*f);
  };

  function floor(mesh) {
    for(let i=0;i<96;i++) {
      const a0=i*Math.PI/48, a1=a0+Math.PI/48;
      for(const [o0,o1,material] of [[-13,-11,sand],[-11,-8,sandWorn],[-8,-7.4,sandRing],[-7.4,-4.4,sand],[-4.4,-1.7,sandWorn],
        [-1.7,-1.25,sandRing],[-1.25,.3,sand]]) {
        const p=[at(a0,o0),at(a0,o1),at(a1,o1),at(a1,o0)];
        surface(mesh,p.map(([x,y])=>[x,y,.05]),material);
      }
    }
    // Two timber trapdoors over the passages under the sand, in stone frames.
    for(const s of [-8.6,8.6]) {
      const c=arena.at(s,-1.6);
      box(mesh,c.x,c.y,.04,3.1,2,.03,rustic,1,turn);
      for(let k=0;k<6;k++) {
        const [x,y]=right(c.x,c.y,(k-2.5)*.42);
        box(mesh,x,y,.07,.4,1.56,.025,k%2?timber:timberDark,1,turn);
      }
      for(const d of [-.48,.48]) box(mesh,c.x+.626*d,c.y+.78*d,.095,2.5,.16,.02,iron,1,turn);
      box(mesh,c.x,c.y,.11,.34,.34,.03,bronze,1,turn);
    }
  }

  function seats(mesh,k) {
    for(let i=0;i<segments;i++) {
      const a0=i*step-.0006, a1=(i+1)*step+.0006, a=(i+.5)*step;
      if(sectorOf(a)!==k) continue;
      if(passageBlock(a0,a1,0,arena.wall)) continue;
      const f=farness(a);
      // The wall round the sand, with a pale coping.
      const podium=.3+.42*f;
      ringBlock(mesh,a0,a1,.06,arena.podium,0,podium,bright,i%8<4?rustic:shaded);
      ringBlock(mesh,a0,a1,0,.24,podium,podium+.09,bright,limestone);
      // Aisles cut the seats into wedges.
      const aisle=i%11===5;
      for(let t=0;t<arena.tiers;t++) {
        const z=tierTop(a,t), o=tierStart(t);
        ringBlock(mesh,a0,a1,o,o+arena.tier+.02,0,aisle?z-.14:z,aisle?bright:(t+i)%7?seat:seatWorn,riser);
        if(aisle) ringBlock(mesh,a0,a1,o+.5,o+arena.tier+.02,z-.14,z,bright,riser);
      }
      const top=tierTop(a,arena.tiers-1);
      ringBlock(mesh,a0,a1,tierStart(arena.tiers),arena.walk+.05,0,top+.12,seatWorn,riser);
      // Dark mouths of the stairs under the seats.
      if(i%11===0 && f>.5) {
        const [x,y]=at(a,arena.podium-.06);
        box(mesh,x,y,.06,.7,.08,podium-.14,dark,1,turn);
      }
    }
  }

  // ---- the outer ring ----------------------------------------------------------
  const bays=58, bay=Math.PI*2/bays;
  // Storeys: [from, to, kind].
  const storeys=[[0,3.3,"arch"],[3.3,6.3,"arch"],[6.3,8.55,"window"]];
  const towerBays=new Set();
  for(const a of [-.92,-2.22,.06,3.08]) {
    const i=Math.round(((a+Math.PI*2)%(Math.PI*2))/bay);
    towerBays.add(i%bays);
  }

  // One bay of one storey: a pier and then an opening built up in slices.
  function opening(mesh,a0,a1,z0,z1,kind,low,pale) {
    const o0=arena.wall-1, o1=arena.wall;
    const pier=a0+(a1-a0)*.3;
    const clip=(from,to)=>[Math.max(from,low),to];
    const block=(b0,b1,from,to,material,side)=>{
      const [f,t]=clip(from,to);
      if(t>f+.02) ringBlock(mesh,b0,b1,o0,o1,f,t,material,side);
    };
    block(a0,pier,z0,z1,pale,limestone);
    const slices=6, width=(a1-pier)/slices, high=z1-z0;
    for(let k=0;k<slices;k++) {
      const b0=pier+k*width, b1=b0+width+.0005, u=(k+.5)/slices*2-1;
      if(kind==="arch") {
        const spring=z0+high*.46, r=high*.36;
        block(b0,b1,spring+r*Math.sqrt(1-u*u),z1,pale,shaded);
        if(z0>.1) block(b0,b1,z0,z0+.34,limestone,shaded);
      } else if(Math.abs(u)>.45) block(b0,b1,z0,z1,pale,shaded);
      else { block(b0,b1,z0,z0+.55,limestone,shaded); block(b0,b1,z0+1.5,z1,pale,shaded); }
    }
  }
  function cornice(mesh,a0,a1,z,low) {
    if(z>=low-.01) ringBlock(mesh,a0,a1,arena.wall-1.14,arena.wall+.14,z,z+.2,bright,limestone);
  }
  function wallBay(mesh,i,low=0) {
    const a0=i*bay, a1=a0+bay+.0008;
    for(const [z0,z1,kind] of storeys) {
      if(z1<=low) continue;
      opening(mesh,a0,a1,z0,z1,kind,low,(i%3)?limestone:bright);
      cornice(mesh,a0,a1,z1,low);
    }
    ringBlock(mesh,a0,a1,arena.wall-1.02,arena.wall+.02,8.75,9.02,limestone,rustic);
  }
  function tower(mesh,i,low=0) {
    const a0=i*bay+.01, a1=a0+bay-.02;
    const o0=arena.wall-.05, o1=arena.wall+1.25, z0=Math.max(low,0);
    ringBlock(mesh,a0,a1,o0,o1,z0,9.7,limestone,limestone);
    for(const z of [3.3,6.3,8.55,9.7]) if(z>=z0) ringBlock(mesh,a0-.006,a1+.006,o0-.08,o1+.12,z,z+.2,bright,limestone);
    // Two arched openings near the top, on the face we see.
    for(const k of [.3,.7]) {
      const a=a0+(a1-a0)*k;
      const face=Math.sin(a)>-.15 ? o1+.03 : o0-.03;
      const [x,y]=at(a,face);
      if(6.9>=z0) { box(mesh,x,y,6.9,.5,.08,1.15,dark,1,turn); box(mesh,x,y,8.05,.34,.08,.18,dark,1,turn); }
    }
  }
  // The half of the ring that is always standing.
  function outerWall(mesh,k) {
    for(let i=0;i<bays;i++) {
      const a=(i+.5)*bay;
      if(sectorOf(a)!==k) continue;
      if(near(a)) {
        // Only the foot of the wall on the near side; the rest is the curtain.
        const pieces=4;
        for(let n=0;n<pieces;n++) {
          const b0=i*bay+n*bay/pieces, b1=b0+bay/pieces+.0008;
          if(!passageBlock(b0,b1,arena.wall-1,arena.wall)) ringBlock(mesh,b0,b1,arena.wall-1,arena.wall,0,1.05,bright,rustic);
        }
        continue;
      }
      wallBay(mesh,i);
      if(towerBays.has(i)) tower(mesh,i);
    }
  }
  // The near half of the ring, from the parapet up.
  function curtainMesh(k) {
    const mesh=[];
    for(let i=0;i<bays;i++) {
      const a=(i+.5)*bay;
      if(!near(a) || sectorOf(a)!==k) continue;
      const gated=passageBlock(i*bay,(i+1)*bay,arena.wall-1,arena.wall);
      wallBay(mesh,i,gated?6.3:1.05);
      if(towerBays.has(i) && !gated) tower(mesh,i,1.05);
    }
    return mesh;
  }

  // ---- the gate -------------------------------------------------------------------
  // The gate is drawn as if it opened towards +x, then turned a quarter round the
  // middle of the sand so that it opens south. `near`/`far` are its two sides.
  const {gate}=arena;
  const half=gate.half, outward=arena.x+gate.door, across0=arena.y-half, across1=arena.y+half;
  const turned=draw=>within(arena.x,arena.y,Math.PI/2,0,draw);
  function passageFloor(mesh) {
    turned(()=>{
      for(let x=arena.x+gate.u0;x<arena.x+gate.u1;x++) for(let y=across0;y<across1;y++)
        box(mesh,x+.5,y+.5,-.28,1.02,1.02,.32,(Math.floor(x+y))%2?seatWorn:seat);
    });
  }
  function passage(mesh) {
    turned(()=>{
      const from=arena.x+gate.u0;
      // The side walls of the passage, stepping up with the seats.
      for(let x=from+.4;x<outward-1;x+=1.2) {
        const z=Math.min(2.3,.8+(x-from)*.3);
        box(mesh,x+.6,across0-.35,0,1.22,.7,z*.62,limestone);
        box(mesh,x+.6,across1+.35,0,1.22,.7,z,limestone);
        box(mesh,x+.6,across0-.35,z*.62,1.24,.84,.12,bright);
        box(mesh,x+.6,across1+.35,z,1.24,.84,.12,bright);
      }
    });
  }
  function gateway(mesh) {
    turned(()=>{
      const x=outward, span=half*2, cy=arena.y;
      for(const [y,south] of [[across0-.6,false],[across1+.6,true]]) {
        box(mesh,x,y,0,1.35,1.3,.45,rustic);
        box(mesh,x,y,.45,1.2,1.14,3.6,limestone);
        // A half column on the face towards the city.
        box(mesh,x+.66,y,.45,.2,.5,3.3,marble);
        box(mesh,x+.68,y,3.75,.3,.72,.24,bright);
        box(mesh,x,y,4.05,1.4,1.34,.24,bright);
        box(mesh,x+.05,y,4.29,.7,.7,.3,limestone);
        // A bronze fire bowl on top.
        box(mesh,x+.05,y,4.59,.55,.55,.16,bronze);
        box(mesh,x+.05,y,4.75,.34,.34,.08,ember);
        box(mesh,x+.74,south?y-.05:y+.05,1.9,.08,.3,.9,crimson);
      }
      // The arch over the doors, then a plain frieze.
      const slices=12;
      for(let k=0;k<slices;k++) {
        const y0=across0+span*k/slices, u=(k+.5)/slices*2-1, from=3.05+.85*Math.sqrt(1-u*u);
        box(mesh,x,y0+span/slices/2,from,1,span/slices+.02,4.4-from,k%2?limestone:bright);
      }
      box(mesh,x+.04,cy,4.4,1.2,span+2.5,.22,bright);
      box(mesh,x,cy,4.62,.8,span-.3,.55,limestone);
      for(let k=-4;k<=4;k++) box(mesh,x+.42,cy+k*.33,4.8,.05,.17,.18,dark);
      box(mesh,x,cy,5.17,1,span+.1,.16,bright);
      box(mesh,x,cy,5.33,.4,.9,.45,gold);
    });
  }
  // One frame of the doors: `open` from 0 (shut) to 1.
  function doorsMesh(open) {
    const mesh=[], x=outward+.12, leaf=half;
    turned(()=>{
      for(const [hinge,sign] of [[across0,1],[across1,-1]]) {
        const a=open*1.72, dx=Math.sin(a), dy=Math.cos(a)*sign;
        const slab=(from,to,z0,z1,thick,material)=>{
          const nx=Math.cos(a)*thick, ny=-Math.sin(a)*sign*thick;
          const p=[[x+dx*from-nx,hinge+dy*from-ny],[x+dx*from+nx,hinge+dy*from+ny],
            [x+dx*to+nx,hinge+dy*to+ny],[x+dx*to-nx,hinge+dy*to-ny]];
          prism(mesh,sign>0?p:p.slice().reverse(),z0,z1,material);
        };
        // Planks, iron bands and studs; the arch above the doors stays open.
        for(let k=0;k<5;k++) slab(k*leaf/5,(k+1)*leaf/5-.03,.06,3.05+.7*Math.sqrt(Math.max(0,1-((leaf-(k+.5)*leaf/5)/leaf)**2)),
          .1,k%2?timber:timberDark);
        for(const z of [.5,1.6,2.7]) slab(.04,leaf-.08,z,z+.14,.14,iron);
        slab(leaf-.42,leaf-.2,1.25,1.55,.17,bronze);
      }
    });
    return mesh;
  }

  // ---- the box of honour ----------------------------------------------------------
  const boxAngle=-Math.PI/2;
  function honourBox(mesh) {
    const z=tierTop(boxAngle,1)+.05, a0=boxAngle-.13, a1=boxAngle+.13;
    ringBlock(mesh,a0,a1,1.6,4.7,0,z,marble,limestone);
    ringBlock(mesh,a0,a1,1.5,1.85,z,z+.42,bright,marble);
    for(const a of [a0+.012,a1-.012]) for(const o of [1.8,4.4]) {
      const [x,y]=at(a,o);
      box(mesh,x,y,z,.26,.26,2.3,marble,1,turn);
      box(mesh,x,y,z+2.3,.42,.42,.16,gold,1,turn);
    }
    const [x,y]=at(boxAngle,1.55);
    box(mesh,x,y,z-.75,1.9,.08,.8,purple,1,turn);
    box(mesh,x,y,z-.3,.5,.12,.34,gold,1,turn);
  }

  // ---- people ---------------------------------------------------------------------
  // A seated spectator. pose: 0 sitting, 1 one arm up, 2 both arms up, 3 standing.
  function person(mesh,x,y,z,n,pose=0) {
    const tunic=cloth[n%cloth.length], flesh=skin[(n>>3)%3];
    const stand=pose===3?.26:0;
    box(mesh,x,y,z,.34,.26,.16+stand,tunic,1,turn);
    z+=.16+stand;
    box(mesh,x,y,z,.34,.2,.36,tunic,1,turn);
    if(n%5===0) box(mesh,...right(x,y,-.05),z+.02,.1,.23,.34,cloth[8],1,turn);
    for(const side of [-1,1]) {
      const up=pose>=2 || pose===1 && side>0;
      if(up) box(mesh,...right(x,y,side*.26),z+.24,.1,.1,.46,flesh,1,turn);
      else box(mesh,...right(x,y,side*.22),z+.02,.09,.12,.3,flesh,1,turn);
    }
    box(mesh,x,y,z+.36,.21,.2,.21,flesh,1,turn);
    box(mesh,x,y,z+.55,.23,.22,.08,hair[(n>>5)%4],1,turn);
  }

  // Who sits where, grouped by sector so each group is its own small picture.
  const crowd=Array.from({length:sectors},()=>[]);
  {
    let n=0;
    for(let t=0;t<arena.tiers;t++) {
      const o=tierStart(t)+.58;
      const length=Math.PI*(arena.a+arena.b+2*o), count=Math.floor(length/.66);
      for(let k=0;k<count;k++) {
        const a=(k+(t%2)*.5)/count*Math.PI*2+(noise(k,t,71)-.5)*.012;
        n++;
        // The near seats below the parapet stay empty, so nobody stands in the way.
        if(Math.sin(a)>.55 && t<3) continue;
        if(Math.sin(a)>.2 && t===0) continue;
        if(noise(k,t,73)<.13) continue;
        if(Math.floor(a/step)%11===5) continue;
        const [x,y]=at(a,o);
        if(inPassage(x,y,.7)) continue;
        if(Math.abs(Math.atan2(Math.sin(a-boxAngle),Math.cos(a-boxAngle)))<.16 && t<4) continue;
        const group=Math.floor(((a+Math.PI*2)%(Math.PI*2))/(Math.PI*2)*sectors)%sectors;
        crowd[group].push({x,y,z:tierTop(a,t),n:Math.floor(noise(k,t,79)*100000)});
      }
    }
  }
  // Frames 0–3 watching, 4–7 cheering.
  function crowdFrame(group,i) {
    const mesh=[], cheering=i>=4, f=i%4;
    for(const p of crowd[group]) {
      const mood=p.n%17, beat=(p.n>>4)%4;
      let pose=0, hop=0;
      if(cheering) {
        pose=mood<8?2:mood<11?3:mood<14?1:0;
        hop=pose && (f+beat)%2 ? .11 : 0;
        if(pose===2 && (f+beat)%4===3) pose=1;
      } else {
        if(mood===0) pose=(f+beat)%4<2?1:0;
        else if(mood===1) pose=(f+beat)%4===1?3:0;
        hop=(f+beat)%4===0 && mood<9 ? .035 : 0;
      }
      person(mesh,p.x,p.y,p.z+hop,p.n,pose);
    }
    return mesh;
  }
  // The magistrate in purple and two attendants, in the box.
  function hostFrame(i) {
    const mesh=[], z=tierTop(boxAngle,1)+.05, f=i%4;
    const [x,y]=at(boxAngle,2.5);
    box(mesh,x,y,z,.62,.5,.28,gold,1,turn);
    box(mesh,x,y,z+.28,.46,.28,.62,purple,1,turn);
    box(mesh,...right(x,y,-.08),z+.3,.14,.32,.6,gold,1,turn);
    const raise=i>=4 || f===2 ? .42 : 0;
    box(mesh,...right(x,y,.36),z+.52+raise,.13,.13,.38,skin[0],1,turn);
    box(mesh,...right(x,y,-.33),z+.34,.12,.14,.4,skin[0],1,turn);
    box(mesh,x,y,z+.9,.28,.26,.28,skin[0],1,turn);
    box(mesh,x,y,z+1.15,.32,.3,.08,gold,1,turn);
    for(const side of [-1,1]) {
      const [px,py]=at(boxAngle+side*.085,2.9);
      person(mesh,px,py,z,side>0?4:9,i>=4?2:3);
    }
    return mesh;
  }
  // Purple cloth over the box, stirring.
  function canopyFrame(i,count) {
    const mesh=[], z=tierTop(boxAngle,1)+2.62, a0=boxAngle-.14, a1=boxAngle+.14, strips=8;
    for(let k=0;k<strips;k++) {
      const b0=a0+(a1-a0)*k/strips, b1=a0+(a1-a0)*(k+1)/strips+.001;
      const lift=Math.sin(i/count*Math.PI*2+k*.9)*.07;
      ringBlock(mesh,b0,b1,1.45,4.6,z+lift,z+.12+lift,k%2?purple:crimson,k%2?purple:crimson);
      ringBlock(mesh,b0,b1,1.4,1.52,z-.22+lift*1.8,z+lift,gold,gold);
    }
    return mesh;
  }

  // Banners on masts above the far wall.
  const masts=[];
  for(let i=0;i<bays;i++) {
    const a=(i+.5)*bay;
    if(Math.sin(a)<.1 && i%3===1 && !towerBays.has(i)) masts.push({a,n:i});
  }
  function bannerFrame(mast,i,count) {
    const mesh=[], [x,y]=at(mast.a,arena.wall-.5);
    box(mesh,x,y,9,.1,.1,2.3,timberDark,1,turn);
    box(mesh,x,y,11.3,.2,.2,.14,gold,1,turn);
    const red=mast.n%2?crimson:purple;
    for(let k=0;k<6;k++) {
      const wave=Math.sin(i/count*Math.PI*2-k*.9+mast.n)*.13*(k+1)/6;
      const [px,py]=right(x,y,.14+k*.19);
      box(mesh,px,py,10.35+wave,.2,.06,.86-k*.05,red,1,turn);
      if(k<5) box(mesh,px,py,10.72+wave,.2,.075,.11,gold,1,turn);
    }
    return mesh;
  }

  // Torches round the sand and on the gate.
  const flames=[];
  for(let i=0;i<22;i++) {
    const a=(i+.5)/22*Math.PI*2;
    const [x,y]=at(a,.62);
    if(!inPassage(x,y,.6) && Math.sin(a)<.6) flames.push({x,y,z:.3+.42*farness(a)+.95,post:.3+.42*farness(a)+.09,arena:true,n:i});
  }
  for(const v of [-half-.6,half+.6]) flames.push({...gate.at(gate.door+.05,v),z:4.86,arena:true,n:40+Math.round(v*9)});

  function torches(mesh,owner) {
    for(const f of flames) if(f.post!==undefined && f.owner===owner) {
      box(mesh,f.x,f.y,f.post,.13,.13,.62,timberDark,1,turn);
      box(mesh,f.x,f.y,f.post+.62,.36,.36,.14,bronze,1,turn);
      box(mesh,f.x,f.y,f.post+.76,.24,.24,.06,ember,1,turn);
    }
  }

  // The things the Arena is made of, as demolition.js knows them: each sector's
  // seats and its stretch of outer wall, and the gate. A sector's rectangle is
  // turned along the ring; pula.js gives each the tiles it holds.
  const span=Math.PI*2/sectors;
  function sector(type,k,from,to,extra) {
    const o=(from+to)/2, a=at(k*span,to-.6), b=at((k+1)*span,to-.6), m=at((k+.5)*span,o);
    const w=Math.hypot(b[0]-a[0],b[1]-a[1])+.6, d=to-from;
    return {type,sector:k,x:m[0]-w/2,y:m[1]-d/2,w,d,angle:Math.atan2(b[1]-a[1],b[0]-a[0]),maxHp:170,variant:0,...extra};
  }
  const objects=[], seatsOf=[], wallOf=[];
  for(let k=0;k<sectors;k++) {
    seatsOf.push(sector("arenaSeats",k,.2,arena.wall-1.1));
    wallOf.push(sector("arenaWall",k,arena.wall-1.2,arena.wall+1.4));
  }
  const gatehouse={type:"arenaGate",x:arena.x-gate.half-1.4,y:arena.y+gate.u0+.4,w:gate.half*2+2.8,d:gate.u1-gate.u0-.4,maxHp:150,variant:0};
  objects.push(...seatsOf,...wallOf,gatehouse);
  // The torches stand on the seats; the two at the gate on the gate.
  for(const f of flames) {
    f.owner=f.post===undefined ? gatehouse : seatsOf[sectorOf(Math.atan2((arena.local(f.x,f.y).t)/arena.b,arena.local(f.x,f.y).s/arena.a))];
  }
  function draw(mesh,o) {
    if(o.type==="arenaGate") {
      passage(mesh);
      gateway(mesh);
      torches(mesh,o);
    } else if(o.type==="arenaSeats") {
      seats(mesh,o.sector);
      if(sectorOf(boxAngle)===o.sector) honourBox(mesh);
      torches(mesh,o);
    } else outerWall(mesh,o.sector);
  }
  // The ground of it, which nothing breaks.
  function build(mesh) {
    floor(mesh);
    passageFloor(mesh);
  }

  // Bounds of a ring sector, for the moving layers.
  function bounds(a0,a1,o0,o1,z0,z1) {
    const points=[];
    for(let k=0;k<=6;k++) { const a=a0+(a1-a0)*k/6; points.push(at(a,o0),at(a,o1)); }
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    return {x0:Math.min(...xs)-.6,x1:Math.max(...xs)+.6,y0:Math.min(...ys)-.6,y1:Math.max(...ys)+.6,z0,z1};
  }

  // state: {cheering(), doors() 0…1, curtain() alpha, standing(thing)}
  function pieces(state) {
    const list=[];
    const on=thing=>()=>state.standing(thing)?1:0;
    for(let g=0;g<sectors;g++) {
      if(!crowd[g].length) continue;
      const xs=crowd[g].map(p=>p.x), ys=crowd[g].map(p=>p.y);
      list.push({bounds:{x0:Math.min(...xs)-.6,x1:Math.max(...xs)+.6,y0:Math.min(...ys)-.6,y1:Math.max(...ys)+.6,z0:0,z1:4.6},
        frames:8,phase:g*.7,build:i=>crowdFrame(g,i),alpha:on(seatsOf[g]),
        frame:(time,calm)=>calm ? (state.cheering()?4:0) :
          state.cheering() ? 4+Math.floor(time*7+g)%4 : Math.floor(time*2.6+g*.7)%4});
    }
    const box=seatsOf[sectorOf(boxAngle)];
    list.push({bounds:bounds(boxAngle-.14,boxAngle+.14,1.4,4.6,1,3.6),frames:8,build:hostFrame,alpha:on(box),
      frame:(time,calm)=>calm?0:state.cheering() ? 4+Math.floor(time*6)%4 : Math.floor(time*1.5)%4});
    list.push({bounds:bounds(boxAngle-.15,boxAngle+.15,1.4,4.7,3,5),frames:8,fps:5,build:canopyFrame,alpha:on(box)});
    for(const mast of masts) {
      const [x,y]=at(mast.a,arena.wall-.5);
      list.push({bounds:{x0:x-.4,x1:x+1.5,y0:y-1.4,y1:y+.4,z0:9,z1:11.6},frames:8,fps:7,phase:mast.n,
        build:(i,count)=>bannerFrame(mast,i,count),alpha:on(wallOf[sectorOf(mast.a)])});
    }
    // The doors: closed to wide open.
    list.push({bounds:{x0:arena.x-half-.3,x1:arena.x+half+.3,y0:arena.y+gate.door-.4,y1:arena.y+gate.door+2.4,z0:0,z1:4},frames:17,
      build:(i,count)=>doorsMesh(i/(count-1)),frame:()=>Math.round(state.doors()*16),alpha:on(gatehouse)});
    // The near wall, sector by sector, each in front of everyone behind it.
    for(const wall of wallOf) {
      const bayList=Array.from({length:bays},(_,i)=>i).filter(i=>near((i+.5)*bay) && sectorOf((i+.5)*bay)===wall.sector);
      if(!bayList.length) continue;
      const a0=bayList[0]*bay, a1=(bayList.at(-1)+1)*bay;
      list.push({bounds:bounds(a0,a1,arena.wall-1.2,arena.wall+1.4,1,9.9),frames:1,build:()=>curtainMesh(wall.sector),
        alpha:()=>state.standing(wall)?state.curtain():0,sortAt:Array.from({length:12},(_,i)=>at(a0+(a1-a0)*i/11,arena.outer))
          .reduce((best,p)=>p[0]*.626+p[1]*.78>best[0]*.626+best[1]*.78?p:best)});
      // While it shows, it falls with its stretch of wall.
      wall.extraFaces=()=>state.curtain()>.5 ? curtainMesh(wall.sector) : [];
    }
    return list;
  }

  return {build,draw,objects,sectorOf,pieces,person,flames,crowd,farness,tierTop,prism,turn,right,
    get seated() { return crowd.reduce((n,group)=>n+group.length,0); }};
})();
