"use strict";

// Stadion Poljud: a white seating bowl sunk around the athletics track, two
// crescent shells of steel lattice over the long sides, and low open ends.
// The long axis runs north to south. All coordinates below are relative to the
// centre of the pitch.
const Poljud=(()=>{
  const {box,surface,lathe}=World;
  // The ground footprint, the outer wall and the track.
  const size={w:36,d:44}, rim={x:17.2,y:21.2};
  const track={inner:7.6,outer:9.8,straight:5.6};
  const pitch={w:13.2,d:19.2};
  // Shells reach `half` radians either side of due east and due west.
  const half=1.17;

  // What lies on the ground at an offset from the centre. The tile layout and
  // the art share this.
  function zone(dx,dy) {
    const run=Math.hypot(dx,Math.max(0,Math.abs(dy)-track.straight));
    if(run<=track.inner) return "g";
    if(run<=track.outer) return "o";
    if(dy>0 && Math.abs(dx)<1.6 && Math.hypot(dx/rim.x,dy/rim.y)<=1.06) return "s";
    const r=Math.hypot(dx/rim.x,dy/rim.y);
    return r<=1 ? "c" : "v";
  }

  const mat=(color,texture="fine")=>({color,texture,coastal:true});
  const turf=mat([62,134,66],"grass"), mown=mat([84,156,76],"grass");
  const tartan=mat([166,72,60],"pavers"), tartanDark=mat([142,62,54],"pavers");
  const chalk=mat([244,238,222]), white=mat([236,238,234]);
  const concrete=mat([190,188,176],"ashlar"), pale=mat([212,209,196],"ashlar");
  const shade=mat([150,148,138],"stone"), ink=mat([38,46,50]), iron=mat([88,100,104]);
  const seats=[mat([232,234,230]),mat([214,220,220])];
  const bench=[mat([176,196,208]),mat([158,180,194])];
  const riser=mat([150,162,170],"stone"), stair=mat([172,170,160],"stone");
  const roofTop=[mat([218,214,200]),mat([196,192,178])];
  const roofUnder=[mat([178,163,140]),mat([158,144,124])];
  const rib=mat([124,120,108]), ribUnder=mat([108,98,86]);
  const truss=mat([244,244,238]), trussShade=mat([164,176,176]);
  const hajdukRed=mat([196,50,52]), hajdukBlue=mat([36,70,140]);
  const sand=mat([218,196,148],"earth"), net=mat([206,214,216]);

  const oval=(a,r=1)=>[rim.x*r*Math.cos(a),rim.y*r*Math.sin(a)];
  // The rows of seats morph from the shape of the track at the front into the
  // oval of the outer wall at the back.
  function front(a,gap=.35) {
    const [x,y]=oval(a), length=Math.hypot(x,y), ux=x/length, uy=Math.abs(y/length);
    const R=track.outer+gap, L=track.straight;
    let t=R/Math.max(1e-6,Math.abs(ux));
    if(uy*t>L) t=uy*L+Math.sqrt(Math.max(0,uy*uy*L*L-L*L+R*R));
    return [ux*t,y/length*t];
  }
  const rows=13, lower=8;
  function edge(a,k) {
    const [ax,ay]=front(a),[bx,by]=oval(a,.965),f=k/rows;
    return [ax+(bx-ax)*f,ay+(by-ay)*f];
  }
  const rise=k=>k<lower?.16+k*.21:1.92+(k-lower)*.34;
  // Distance in angle to the nearest shell centre.
  const off=a=>Math.abs(Math.atan2(Math.sin(a),Math.abs(Math.cos(a))));
  const covered=a=>off(a)<half-.06;
  const wallTop=a=>covered(a)?3.55:2.05;

  // A cut through the stand at angle `a`: what shows when a section breaks
  // away from its neighbour. Concrete under the terraces, the dark rooms in
  // it, and the pale edge of every row.
  const broken=mat([138,134,124],"stone"), hollow=mat([54,52,50]), lip=mat([226,224,214]), steel=mat([142,84,54]);
  function section(mesh,cx,cy,a) {
    const wall=(p,q,z0,z1,m)=>{
      const quad=[[cx+p[0],cy+p[1],z0],[cx+q[0],cy+q[1],z0],[cx+q[0],cy+q[1],z1],[cx+p[0],cy+p[1],z1]];
      surface(mesh,quad,m); surface(mesh,[...quad].reverse(),m);
    };
    const top=covered(a)?rows:lower;
    for(let k=0;k<top;k++) {
      const p=edge(a,k),q=edge(a,k+1),z=rise(k);
      wall(p,q,.06,z,broken);
      wall(p,q,z-.11,z+.03,lip);
      if(k>=3 && k%4!==2) wall(edge(a,k+.14),edge(a,k+.86),.2,Math.min(1.25,z-.28),hollow);
      if(k>=lower+1) wall(edge(a,k+.18),edge(a,k+.82),1.6,z-.3,hollow);
      if(k%3===1) wall(edge(a,k+.45),edge(a,k+.55),z,z+.5,steel);
    }
    if(!covered(a)) wall(edge(a,lower),oval(a,.985),.06,rise(lower-1),broken);
  }

  // A point on the shell centred on angle `centre`, at angle `a`, where it is
  // `r` of the way out to the wall (offsets from the pitch centre).
  function shellPoint(centre,a,r) {
    const l=Math.pow(Math.max(0,Math.cos((a-centre)/half*Math.PI/2)),.72), inner=.985-.385*l;
    const u=(r-inner)/(1.005-inner);
    if(u<0 || u>1) return null;
    const edgeZ=3.62+3.55*l;
    return [...oval(a,r),edgeZ+(3.62-edgeZ)*u+1.75*l*Math.sin(Math.PI*u)];
  }

  function draw(mesh,cx,cy) {
    const put=(x,y,z,w,d,h,m,turn=0)=>box(mesh,cx+x,cy+y,z,w,d,h,m,1,turn);
    const at=([x,y,z])=>[cx+x,cy+y,z];
    // A face seen from either side, wound upward for `top`.
    function sheet(points,top,under=top) {
      const [a,b,c]=points;
      const up=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0;
      const quad=(up?points:[...points].reverse()).map(at);
      surface(mesh,quad,top);
      surface(mesh,[...quad].reverse(),under);
    }
    const flat=(points,z,m)=>sheet(points.map(([x,y])=>[x,y,z]),m);
    // A thin strut between two points, drawn as a ribbon with some depth.
    function strut(a,b,width,m,drop=width*.8) {
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      const ex=length>1e-3?-dy/length*width/2:width/2, ey=length>1e-3?dx/length*width/2:0;
      sheet([[a[0]+ex,a[1]+ey,a[2]],[a[0]-ex,a[1]-ey,a[2]],[b[0]-ex,b[1]-ey,b[2]],[b[0]+ex,b[1]+ey,b[2]]],m);
      sheet([[a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],b[1],b[2]-drop],[a[0],a[1],a[2]-drop]],m);
    }
    const oval=(a,r=1)=>[rim.x*r*Math.cos(a),rim.y*r*Math.sin(a)];

    // --- The seating bowl ---------------------------------------------------
    const bays=144;
    for(let i=0;i<bays;i++) {
      const a=i*2*Math.PI/bays, b=(i+1)*2*Math.PI/bays, mid=(a+b)/2;
      const gate=Math.sin(mid)>0 && Math.abs(rim.x*.8*Math.cos(mid))<1.7;
      const aisle=i%9===0;
      for(let k=0;k<rows && !gate;k++) {
        const upper=k>=lower;
        if(upper && !covered(mid)) break;
        const p=edge(a,k),q=edge(b,k),r=edge(b,k+1),s=edge(a,k+1),z=rise(k);
        const entrance=k===3 && i%12===6;
        const seat=aisle?stair:entrance?ink:(k===5||k===lower+2?bench:seats)[(i+k)%2];
        sheet([[...p,z],[...q,z],[...r,z],[...s,z]],seat,shade);
        const foot=k===0?.07:k===lower?rise(k-1):rise(k-1);
        sheet([[...p,foot],[...q,foot],[...q,z],[...p,z]],k===lower?ink:aisle?concrete:riser);
        if(aisle) strut([...p,z+.14],[...s,z+.14],.07,iron,.05);
      }
      // The ends are open concourses with a rail, no upper tier.
      if(!covered(mid) && !gate) {
        const p=edge(a,lower),q=edge(b,lower),r=oval(b,.985),s=oval(a,.985),z=rise(lower-1);
        sheet([[...p,z],[...q,z],[...r,z],[...s,z]],i%6<3?pale:concrete,shade);
        strut([...p,z+.34],[...q,z+.34],.07,iron,.05);
        if(i%3===0) put(p[0],p[1],z,.07,.07,.34,iron);
      }
      // The outer wall, its parapet and the shadowed bays between buttresses.
      if(!gate) {
        const p=oval(a,.985),q=oval(b,.985),h=wallTop(mid);
        sheet([[...p,.08],[...q,.08],[...q,h],[...p,h]],concrete);
        sheet([[...oval(a,.965),h],[...oval(b,.965),h],[...oval(b,1),h],[...oval(a,1),h]],white);
        sheet([[...oval(a,1),h-.22],[...oval(b,1),h-.22],[...oval(b,1),h],[...oval(a,1),h]],white);
        const p2=oval(a,.992),q2=oval(b,.992);
        if(i%6===2 || i%6===3) sheet([[...p2,.1],[...q2,.1],[...q2,Math.min(1.35,h-.5)],[...p2,Math.min(1.35,h-.5)]],ink);
        if(covered(mid) && i%2===0) sheet([[...p2,2.15],[...q2,2.15],[...q2,2.75],[...p2,2.75]],ink);
      }
      if(i%6===0 && !gate) {
        // A raking concrete buttress.
        const top=wallTop(a)-.3, foot=oval(a,1.03), head=oval(a,.99);
        strut([...foot,.1],[...head,top],.42,pale,.55);
        put(foot[0],foot[1],.06,.55,.55,.3,shade);
      }
    }

    // --- The two shells ------------------------------------------------------
    const spans=44, depth=7;
    for(const centre of [0,Math.PI]) {
      const lift=a=>Math.pow(Math.max(0,Math.cos((a-centre)/half*Math.PI/2)),.72);
      // u runs from the arched inner edge (0) to the outer wall (1).
      function shell(a,u,dz=0) {
        const l=lift(a), inner=.985-.385*l, r=inner+(1.005-inner)*u;
        const edgeZ=3.62+3.55*l, z=edgeZ+(3.62-edgeZ)*u+1.75*l*Math.sin(Math.PI*u);
        return [...oval(a,r),z+dz];
      }
      for(let i=0;i<spans;i++) {
        const a=centre-half+2*half*i/spans, b=centre-half+2*half*(i+1)/spans, mid=(a+b)/2;
        for(let j=0;j<depth;j++) {
          const u=j/depth, v=(j+1)/depth;
          sheet([shell(a,u),shell(a,v),shell(b,v),shell(b,u)],roofTop[i%2],roofUnder[i%2]);
          // Ribs run from edge to edge, with purlins across them.
          strut(shell(a,u,.07),shell(a,v,.07),.11,rib,.05);
          strut(shell(a,u,-.10),shell(a,v,-.10),.09,ribUnder,.06);
          if(j===2 || j===5) {
            strut(shell(a,u,.08),shell(b,u,.08),.09,rib,.04);
            strut(shell(a,u,-.12),shell(b,u,-.12),.09,ribUnder,.05);
          }
        }
        // The outer lip on the wall.
        sheet([shell(a,.93,.1),shell(a,1,.1),shell(b,1,.1),shell(b,.93,.1)],white);
        sheet([shell(a,1,-.3),shell(b,1,-.3),shell(b,1,.1),shell(a,1,.1)],white);
        // The inner arch is a deep two-chord truss.
        const deep=.28+.62*lift(mid);
        strut(shell(a,0,.14),shell(b,0,.14),.30,truss,.2);
        strut(shell(a,0,-deep),shell(b,0,-deep),.16,trussShade,.14);
        strut(shell(a,0,.1),shell(mid,0,-deep),.08,truss,.08);
        strut(shell(mid,0,-deep),shell(b,0,.1),.08,truss,.08);
        if(i%3===1) {
          const [x,y,z]=shell(mid,.035,-deep-.18);
          put(x,y,z,.34,.52,.18,iron);
          put(x-.1*Math.sign(Math.cos(centre)),y,z+.03,.22,.4,.12,chalk);
        }
      }
      // Concrete abutments take the arch down to the ground at both tips.
      for(const end of [-half,half]) {
        const a=centre+end, [x,y]=oval(a,.975);
        put(x,y,.07,1.5,1.5,2.2,concrete,a);
        put(x,y,2.27,1.15,1.15,1.15,pale,a);
        put(x,y,3.42,1.45,1.45,.24,white,a);
        strut([...oval(a,1.03),.1],[x,y,3.1],.55,pale,.7);
      }
    }

    // --- Track and pitch -----------------------------------------------------
    const {straight:L}=track;
    // Points round a stadium-shaped loop of radius r, in `n` steps per bend.
    function loop(r,n=28) {
      const out=[];
      for(const side of [1,-1]) for(let i=0;i<=n;i++) {
        const a=Math.PI*i/n;
        out.push([Math.cos(a)*r*side,side*(L+Math.sin(a)*r)]);
      }
      return out;
    }
    function band(r0,r1,z,m) {
      const p=loop(r0),q=loop(r1);
      for(let i=0;i<p.length;i++) {
        const j=(i+1)%p.length;
        flat([p[i],q[i],q[j],p[j]],z,m);
      }
    }
    for(let i=0;i<10;i++) put(0,-pitch.d/2-1.2+(i+.5)*(pitch.d+2.4)/10,.07,pitch.w+1.6,(pitch.d+2.4)/10,.012,i%2?turf:mown);
    for(const end of [-1,1]) for(let i=0;i<16;i++) {
      // The grass inside each bend.
      const a=Math.PI*i/16,b=Math.PI*(i+1)/16,r=track.inner;
      const p=[Math.cos(a)*r,end*(L+Math.sin(a)*r)],q=[Math.cos(b)*r,end*(L+Math.sin(b)*r)];
      flat([[0,end*L],p,q,[0,end*L]],.075,i%2?turf:mown);
    }
    for(const side of [-1,1]) put(side*(track.inner+pitch.w/2+.9)/2,0,.07,track.inner-pitch.w/2-.8,2*L,.012,turf);
    band(track.inner,track.outer,.092,tartan);
    for(let lane=0;lane<=8;lane++) {
      const r=track.inner+lane*(track.outer-track.inner)/8;
      band(r-.022,r+.022,.098,chalk);
    }
    band(track.outer,track.outer+.3,.1,tartanDark);
    // Start and finish lines across the eastern straight.
    for(const y of [-L,L*.55]) put((track.inner+track.outer)/2,y,.1,track.outer-track.inner,.09,.006,chalk);

    const mark=(x,y,w,d)=>put(x,y,.104,w,d,.008,chalk);
    const hw=pitch.w/2, hd=pitch.d/2, line=.11;
    for(const sign of [-1,1]) {
      mark(sign*hw,0,line,pitch.d+line);
      mark(0,sign*hd,pitch.w,line);
      for(const [w,deep] of [[7.8,3.0],[3.6,1.05]]) {
        mark(0,sign*(hd-deep),w+line,line);
        for(const side of [-1,1]) mark(side*w/2,sign*(hd-deep/2),line,deep);
      }
      mark(0,sign*(hd-2.0),.18,.18);
      // The arc outside the box, then the goal and its net.
      for(let i=0;i<10;i++) {
        const t=-.93+1.86*(i+.5)/10;
        put(Math.sin(t)*1.75,sign*(hd-2.0-Math.cos(t)*1.75),.104,.34,line,.008,chalk,-sign*t);
      }
      for(const dx of [-.72,.72]) {
        put(dx,sign*hd,.1,.11,.11,.72,chalk);
        put(dx,sign*(hd+.5),.1,.05,.05,.34,iron);
        strut([dx,sign*hd,.8],[dx,sign*(hd+.5),.42],.05,net,.03);
      }
      put(0,sign*hd,.78,1.55,.11,.09,chalk);
      for(let i=0;i<=8;i++) strut([-.72+i*.18,sign*hd,.8],[-.72+i*.18,sign*(hd+.5),.4],.022,net,.015);
      for(let i=1;i<4;i++) put(0,sign*(hd+.5),.1+i*.1,1.46,.025,.02,net);
      for(const side of [-1,1]) {
        put(side*hw,sign*hd,.1,.05,.05,.6,chalk);
        put(side*hw-.11,sign*hd,.53,.2,.04,.15,hajdukRed);
      }
    }
    mark(0,0,pitch.w,line);
    mark(0,0,.2,.2);
    for(let i=0;i<44;i++) {
      const a=2*Math.PI*i/44,b=2*Math.PI*(i+1)/44,p=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r];
      flat([p(a,1.72),p(a,1.84),p(b,1.84),p(b,1.72)],.112,chalk);
    }
    // Boards round the pitch, dugouts on the west touchline.
    const boards=[hajdukBlue,white,hajdukRed,white];
    for(let i=0;i<16;i++) {
      const y=-hd+.6+i*(pitch.d-1.2)/15;
      put(-hw-.55,y,.09,.08,1.1,.3,boards[i%4]);
      put(hw+.55,y,.09,.08,1.1,.3,boards[(i+2)%4]);
    }
    for(const y of [-2.6,2.6]) {
      put(-hw-1.12,y,.09,.7,2.1,.16,iron);
      put(-hw-1.4,y,.25,.1,2.1,.7,hajdukBlue);
      put(-hw-1.15,y,.95,.74,2.15,.08,white);
      for(let i=-2;i<=2;i++) put(-hw-1.12,y+i*.38,.25,.22,.2,.26,seats[0]);
    }
    // Athletics: long-jump pit in the south bend, throwing circle and the high
    // jump mat in the north one.
    put(-2.4,L+5.4,.1,4.6,.5,.012,tartan);
    put(.9,L+5.4,.1,2.0,1.0,.016,sand);
    put(2.6,-L-4.2,.1,1.9,1.3,.34,hajdukBlue);
    for(const dx of [-1.1,1.1]) put(2.6+dx,-L-3.3,.1,.08,.08,.9,iron);
    put(2.6,-L-3.3,.9,2.2,.04,.04,hajdukRed);
    lathe(mesh,cx-2.6,cy-L-4.6,.095,[[0,.9],[.012,.9]],16,concrete);

    // --- The south gate, scoreboard, flags and lettering --------------------
    for(const side of [-1,1]) {
      put(side*2.05,rim.y-1.0,.08,.7,2.2,2.0,concrete);
      put(side*2.05,rim.y-1.0,2.08,.85,2.35,.2,white);
    }
    // A round-headed portal over the tunnel.
    const portal=(i,r)=>{const t=Math.PI*i/12;return [-Math.cos(t)*r,rim.y-.1,.9+Math.sin(t)*r];};
    for(let i=0;i<12;i++) {
      sheet([portal(i,1.45),portal(i+1,1.45),portal(i+1,1.9),portal(i,1.9)],white);
      sheet([[-Math.cos(Math.PI*i/12)*1.9,rim.y-.1,.9+Math.sin(Math.PI*i/12)*1.9],[-Math.cos(Math.PI*(i+1)/12)*1.9,rim.y-.1,.9+Math.sin(Math.PI*(i+1)/12)*1.9],
        [-Math.cos(Math.PI*(i+1)/12)*1.9,rim.y-.8,.9+Math.sin(Math.PI*(i+1)/12)*1.9],[-Math.cos(Math.PI*i/12)*1.9,rim.y-.8,.9+Math.sin(Math.PI*i/12)*1.9]],pale);
    }
    for(const side of [-1,1]) put(side*1.68,rim.y-.4,.08,.45,.7,.85,white);
    put(0,rim.y-.35,2.1,4.2,.5,.5,hajdukBlue);

    // The scoreboard stands on the north concourse and faces the pitch.
    const board=-rim.y+1.75;
    for(const x of [-3.3,3.3]) {
      put(x,board-.1,1.6,.3,.3,3.2,iron);
      strut([x,board-1.0,1.6],[x,board-.1,3.9],.16,iron,.12);
    }
    put(0,board,3.5,8.6,.4,3.0,ink);
    put(0,board+.02,6.5,8.9,.5,.18,white);
    put(0,board+.02,3.34,8.9,.5,.16,white);
    const letters={H:["101","101","111","101","101"],A:["010","101","111","101","101"],
      J:["001","001","001","101","010"],D:["110","101","101","101","110"],
      U:["101","101","101","101","111"],K:["101","101","110","101","101"]};
    [..."HAJDUK"].forEach((letter,n)=>letters[letter].forEach((bits,j)=>[...bits].forEach((bit,k)=>{
      if(bit==="1") put(-3.55+n*1.24+k*.3,board+.23,5.78-j*.34,.31,.05,.35,chalk);
    })));
    for(let i=0;i<12;i++) for(let j=0;j<2;j++)
      put(-1.65+i*.3,board+.23,3.62+j*.2,.3,.05,.2,(i+j)%2?hajdukRed:white);

    for(const a of [-2.2,-1.85,-1.29,-.94,.94,1.29,1.85,2.2]) {
      const [x,y]=oval(a,.99), h=wallTop(a);
      put(x,y,h,.07,.07,1.9,iron);
      put(x+.36,y,h+1.45,.66,.04,.2,hajdukRed);
      put(x+.36,y,h+1.25,.66,.04,.2,white);
      put(x+.36,y,h+1.05,.66,.04,.2,hajdukBlue);
    }
  }
  return {size,rim,track,zone,draw,section,oval,covered,half,shellPoint};
})();
