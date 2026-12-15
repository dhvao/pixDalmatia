"use strict";

// Draws the working Škver yard from works.js: the ship in its berth, the crane,
// the cart, the hall's doors, and the sparks, spray and fireworks.
// game.js supplies the renderer (`kit`).
const YardView=(()=>{
  const {box,lathe,surface,noise}=World;
  const CELL={cellX:2.6,cellY:3.5};
  const {mat,clamp,ease}=Works;
  const steel=mat([120,130,138]), dark=mat([48,54,60]), yellow=mat([240,184,40]), black=mat([32,34,38]);
  const red=mat([190,56,44]), teak=mat([176,128,82]), skin=mat([226,180,144]), vest=mat([244,128,32]);
  const trousers=mat([54,70,104]), helmet=mat([248,208,48]), shutter=mat([96,124,140]), lampWindow=mat([255,204,112]);

  function create(kit) {
    const {project,raster,buffer,paintFigure,sceneDepth,unit}=kit;
    const surfaces=new Map(), craneLayers=[];
    let kept=null; // the finished sections, painted once until they change
    let sailing=null; // the launched ship, painted once per heading
    const tracks={stern:[],funnel:[]}; // where the ship has been, for her foam and smoke

    // Rasterise a mesh into its own small buffer on a fine grid.
    function render(key,mesh,light,hidden) {
      let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
      for(const f of mesh) for(const [x,y,z] of f.vertices) {
        const [u,v]=project(x,y,z);
        if(u<u0)u0=u; if(u>u1)u1=u; if(v<v0)v0=v; if(v>v1)v1=v;
      }
      if(!(u1>u0)) return null;
      const ox=(Math.floor(u0/CELL.cellX)-1)*CELL.cellX, oy=(Math.floor(v0/CELL.cellY)-1)*CELL.cellY;
      // Sizes step in 24s so the canvases are not remade as a piece moves.
      const columns=Math.ceil(((u1-ox)/CELL.cellX+2)/24)*24, rows=Math.ceil(((v1-oy)/CELL.cellY+2)/24)*24;
      let held=surfaces.get(key);
      if(!held || held.grid.columns!==columns || held.grid.rows!==rows) {
        const grid={...CELL,columns,rows};
        held={grid,pixels:buffer(grid),surface:{}};
        surfaces.set(key,held);
      }
      const {grid,pixels}=held;
      pixels.depth.fill(-Infinity); pixels.glyphs.fill(0);
      const local=(x,y,z)=>{ const [u,v,d]=project(x,y,z); return [u-ox,v-oy,d]; };
      const windows=light ? mesh.filter(f=>f.material.window) : [];
      raster(pixels,windows.length?mesh.filter(f=>!f.material.window):mesh,grid,local);
      if(light) {
        for(let i=0;i<pixels.glyphs.length;i++) if(pixels.glyphs[i]) pixels.colors[i]=light(pixels.colors[i]);
        raster(pixels,windows.map(f=>({...f,material:lampWindow,light:1})),grid,local);
      }
      for(let i=0;i<pixels.glyphs.length;i++) {
        if(!pixels.glyphs[i]) continue;
        const u=ox+(i%columns+.5)*CELL.cellX, v=oy+(Math.floor(i/columns)+.5)*CELL.cellY;
        if(sceneDepth(Math.floor(u/kit.world.cellX),Math.floor(v/kit.world.cellY))>pixels.depth[i]+.14 ||
            hidden && hidden(u,v,pixels.depth[i])) pixels.glyphs[i]=0;
      }
      return {...held,ox,oy,width:columns*CELL.cellX,height:rows*CELL.cellY};
    }
    function draw(ctx,key,mesh,light,hidden,occluder=false) {
      const r=render(key,mesh,light,hidden);
      if(!r) return;
      paintFigure(ctx,r.grid,r.pixels,r.ox,r.oy,undefined,true,false,r.surface);
      if(occluder) craneLayers.push({...r,depth:r.pixels.depth,glyphs:r.pixels.glyphs});
    }
    // A picture lowered `depth` tiles into the water at x,y. Everything below
    // its own bottom edge as it floated (the waterline) is clipped away.
    function sunk(ctx,pic,x,y,depth,list,alpha,foot) {
      const [cx,cy]=project(x,y,0), [,dy]=project(x,y,-depth);
      // Only what is above the water inside the hull's own footprint shows:
      // the footprint at the waterline, carried straight up the screen.
      const [L,B,a]=foot, c=Math.cos(a), sn=Math.sin(a);
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>project(x+c*u*L/2-sn*v*B/2,y+sn*u*L/2+c*v*B/2,0));
      const pts=[...corners,...corners.map(([u,v])=>[u,v-unit*40])];
      // Convex hull of the column (gift wrapping; eight points).
      const hullPts=[]; let start=pts.reduce((m,p)=>p[0]<m[0]?p:m), cur=start;
      do { hullPts.push(cur); let next=pts[0];
        for(const p of pts) { const cr=(next[0]-cur[0])*(p[1]-cur[1])-(next[1]-cur[1])*(p[0]-cur[0]); if(next===cur || cr<0) next=p; }
        cur=next; } while(cur!==start && hullPts.length<9);
      ctx.save();
      ctx.beginPath(); hullPts.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v)); ctx.closePath(); ctx.clip();
      ctx.globalAlpha=Math.max(0,alpha);
      ctx.translate(cx,dy); ctx.rotate(list); ctx.translate(-cx,-cy);
      ctx.drawImage(pic.image,pic.ox,pic.oy,pic.width,pic.height);
      ctx.restore();
    }
    // ---- a hull riding in the water ----------------------------------------
    const DRAFT=.3;                       // tiles of hull below the waterline
    const FOOT=[16.8,7.1];                // the hull's footprint at the waterline
    function convex(pts) {
      const out=[]; const start=pts.reduce((m,p)=>p[0]<m[0]?p:m); let cur=start;
      do { out.push(cur); let next=pts[0];
        for(const p of pts) { const cr=(next[0]-cur[0])*(p[1]-cur[1])-(next[1]-cur[1])*(p[0]-cur[0]); if(next===cur || cr<0) next=p; }
        cur=next; } while(cur!==start && out.length<12);
      return out;
    }
    const area2=poly=>poly.reduce((t,p,i)=>{ const q=poly[(i+1)%poly.length]; return t+p[0]*q[1]-q[0]*p[1]; },0);
    // Draw with the picture lowered by `draft` and only the strip that would
    // be under the water hidden: masts, jibs and rails outside the footprint
    // stay whole, and nothing of the hull shows below the waterline.
    function lowered(ctx,x,y,draft,a,paint) {
      const [L,B]=FOOT, c=Math.cos(a), sn=Math.sin(a);
      const base=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>project(x+c*u*L/2-sn*v*B/2,y+sn*u*L/2+c*v*B/2,0));
      if(draft<.004) { paint(); return; }
      const dy=project(x,y,-draft)[1]-project(x,y,0)[1], drop=dy+unit*.08, tall=unit*40;
      const below=convex([...base,...base.map(([u,v])=>[u,v+drop])]);
      const above=convex([...base,...base.map(([u,v])=>[u,v-tall])]);
      const orient=(poly,sign)=>Math.sign(area2(poly))===sign ? poly : [...poly].reverse();
      const b=viewBox(ctx);
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);
      for(const [poly,sign] of [[below,-1],[above,1]]) orient(poly,sign).forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));
      // Close each subpath explicitly so the big rectangle keeps its own winding.
      ctx.clip();
      ctx.translate(0,dy);
      paint();
      ctx.restore();
    }
    function viewBox(ctx) {
      const t=ctx.getTransform(), k=t.a || 1;
      return {x0:-t.e/k-50,y0:-t.f/k-50,x1:(ctx.canvas.width-t.e)/k+50,y1:(ctx.canvas.height-t.f)/k+50};
    }
    // Foam and a little swell lapping the hull at the waterline.
    function foam(ctx,x,y,a,time,calm,power=1) {
      const [L,B]=FOOT, c=Math.cos(a), sn=Math.sin(a);
      ctx.save();
      ctx.lineCap="round"; ctx.strokeStyle="#eefaff";
      for(let ring=0;ring<3;ring++) {
        const grow=1+ring*.13+(calm?0:.03*Math.sin(time*2+ring*2)), n=44;
        ctx.beginPath();
        for(let i=0;i<=n;i++) {
          const t=i/n*Math.PI*2, cs=Math.cos(t), sx=Math.sin(t);
          const u=Math.sign(cs)*Math.pow(Math.abs(cs),.62)*L/2*grow, v=Math.sign(sx)*Math.pow(Math.abs(sx),.85)*B/2*grow;
          const [pu,pv]=project(x+c*u-sn*v,y+sn*u+c*v,.02);
          if(i) ctx.lineTo(pu,pv); else ctx.moveTo(pu,pv);
        }
        ctx.setLineDash(ring?[10,14]:[]); ctx.lineDashOffset=calm?0:-time*(14+ring*6)*(ring%2?-1:1);
        ctx.lineWidth=4-ring; ctx.globalAlpha=Math.min(1,(.5-ring*.15)*power);
        ctx.stroke();
      }
      ctx.restore();
    }
    // A falling section tips nose-down as it goes.
    function tipped(mesh,f) {
      const c=Math.cos(f.tilt), s=Math.sin(f.tilt), z0=f.z+1;
      return mesh.map(face=>({...face,vertices:face.vertices.map(([x,y,z])=>[x,y+(z-z0)*s*.3,z0+(z-z0)*c+(x-f.x)*s*.25])}));
    }
    function snapshot(key,mesh,light,scale=2,hidden) {
      const r=render(key,mesh,light,hidden);
      if(!r) return null;
      const image=document.createElement("canvas");
      image.width=Math.ceil(r.width*scale); image.height=Math.ceil(r.height*scale);
      const g=image.getContext("2d",{willReadFrequently:true});
      g.scale(scale,scale);
      paintFigure(g,r.grid,r.pixels,0,0,undefined,true,false,{});
      return {...r,image,depth:r.pixels.depth.slice(),glyphs:r.pixels.glyphs.slice()};
    }
    const cranePictures=new Map();
    function drawCranePart(ctx,id,pose,make,light) {
      const m=ctx.getTransform(), key=pose+"|"+m.a;
      let part=cranePictures.get(id);
      if(part?.key!==key) {
        part={key,...snapshot(id,make(),light,m.a)};
        cranePictures.set(id,part);
      }
      if(!part.image) return;
      craneLayers.push(part);
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(part.image,Math.round(m.e+part.ox*m.a),Math.round(m.f+part.oy*m.d));
      ctx.setTransform(m);
    }
    function depthIn(layer,u,v) {
      const c=Math.floor((u-layer.ox)/CELL.cellX), r=Math.floor((v-layer.oy)/CELL.cellY);
      if(c<0 || r<0 || c>=layer.grid.columns || r>=layer.grid.rows) return -Infinity;
      const i=r*layer.grid.columns+c;
      return layer.glyphs[i]?layer.depth[i]:-Infinity;
    }
    const behind=layer=>layer && ((u,v,depth)=>depthIn(layer,u,v)>depth+.05);
    function craneDepth(u,v) {
      let depth=-Infinity;
      for(const layer of craneLayers) depth=Math.max(depth,depthIn(layer,u,v));
      return depth;
    }

    // ---- little models ------------------------------------------------------
    function cart(mesh,x,y,roll) {
      box(mesh,x,y,.3,5.4,3.2,.22,dark);
      for(const dx of [-2,0,2]) for(const s of [-1,1]) {
        lathe(mesh,x+dx,y+s*1.5,.02,[[0,.22],[.34,.22]],8,black);
        box(mesh,x+dx+Math.cos(roll)*.16,y+s*1.76,.18+Math.sin(roll)*.12,.1,.04,.1,yellow);
      }
      for(const s of [-1,1]) box(mesh,x+s*2.6,y,.5,.14,3.2,.1,yellow);
    }
    const CART=.52;

    function bridge(from,to,y) {
      const mesh=[], z=Works.rails.height;
      for(const d of [-.5,.5]) {
        box(mesh,(from+to)/2,y+d,z+.2,to-from,.24,.26,yellow);
        box(mesh,(from+to)/2,y+d,z+1.15,to-from,.2,.18,yellow);
        for(let x=from+.4;x<to;x+=1.2) box(mesh,x,y+d,z+.45,.14,.14,.72,yellow);
      }
      return mesh;
    }

    // Everything standing on the ground or in the water.
    function ground(ctx,w,view) {
      const {time,calm,light,area}=view;
      const dim=(x,y)=>light && (rgb=>light(rgb,x,y));
      // The hall's door leaves slide apart while a section comes out.
      const open=w.phase==="rolling" ? clamp(w.t/1.1) : w.phase==="making" && w.t>Works.MAKE-1 ? w.t-(Works.MAKE-1) :
        w.phase==="ready" ? clamp(1-w.t/1.4) : 0;
      const doors=[], dx=Works.door.x-.4, dy=Works.door.y;
      for(const s of [-1,1]) {
        const width=3.1*(1-ease(clamp(open))*.92), at=dy+s*(3.15-width/2);
        if(width>.05) box(doors,dx,at,.06,.12,width,4.6,shutter);
        for(let z=.7;z<4.4;z+=.8) if(width>.05) box(doors,dx+.07,at,z,.03,width,.07,steel);
      }
      draw(ctx,"doors",doors,dim(dx,dy));

      // Nobody works here: the hall, the cart and the welders run themselves.
      if(w.phase==="rolling") {
        const k=ease(clamp((w.t-.9)/(Works.ROLL-.9)));
        const x=Works.door.x-1+(Works.pad.x-Works.door.x+1)*k;
        const a=w.placed===2?Math.PI/2:0;
        const mesh=[]; cart(mesh,x,dy,x*4); Works.posed(w.placed,x,dy,CART,a,mesh,Works.appearance(w.placed,w));
        draw(ctx,"cart",mesh,dim(x,dy));
      } else if(w.phase==="ready") {
        const s=w.waiting, mesh=[];
        Works.posed(w.placed,s.x,s.y,0,s.a,mesh,Works.appearance(w.placed,w));
        draw(ctx,"waiting",mesh,dim(s.x,s.y));
      }
    }

    // The ship in the berth, with whatever is being lowered onto it.
    function hull(ctx,w,view) {
      const {light}=view;
      const dim=(x,y)=>light && (rgb=>light(rgb,x,y));
      if(w.placed && !w.launched) {
        const key=[w.design,w.outfit,w.placed,view.stamp].join();
        if(!kept || kept.key!==key) kept={key,...snapshot("kept",Works.ship(w.placed,Works.berth.x,Works.berth.y,0,[],null,w.design,null,w.outfit),dim(Works.berth.x,Works.berth.y))};
        if(w.phase==="launching") {
          // She waits for the lines to go, slides off the ways, drops into the
          // water, dips and rolls back up: the picture is moved, not repainted.
          const s=w.t-1.6, bob=s<0?0:Math.max(0,1-Math.exp(-s*2.6)*Math.cos(s*7.5)), draft=DRAFT*bob;
          const {berth}=Works, [bu,bv]=project(berth.x,berth.y), [su,sv]=project(w.ship.x,w.ship.y);
          if(s>-.2) foam(ctx,w.ship.x,w.ship.y,0,view.time,view.calm,Math.min(1,(s+.2)*2));
          if(kept.image) {
            ctx.save(); ctx.translate(su-bu,sv-bv);
            lowered(ctx,berth.x,berth.y,draft,0,()=>ctx.drawImage(kept.image,kept.ox,kept.oy,kept.width,kept.height));
            ctx.restore();
          }
        } else if(w.sink) {
          // Straight down where she lies, listing a little: what goes below the
          // waterline is cut off, so she never slides over the quay.
          const k=clamp(w.sink.age/Works.SINKT);
          sunk(ctx,kept,w.sink.x,w.sink.y,ease(k)*Works.sections[0].height*3.2,ease(k)*.04,1-k*k*.6,[Works.sections[0].length+.6,Works.sections[0].beam+.4,0]);
        } else ctx.drawImage(kept.image,kept.ox,kept.oy,kept.width,kept.height);
      } else kept=null;
      // Sections dropped by the crane: falling, then sinking at the berth.
      for(const f of w.falling) {
        const mesh=Works.posed(f.i,f.x,f.y,Math.max(0,f.z),f.a,[],Works.appearance(f.i,w));
        if(f.landed==="water") {
          const r=snapshot("fallen",mesh,dim(f.x,f.y));
          if(r) sunk(ctx,r,f.x,f.y,ease(clamp(f.age/3))*Works.sections[f.i].height*1.6,.05*ease(clamp(f.age/3)),1-clamp(f.age/3),[Works.sections[f.i].length+.4,Works.sections[f.i].beam+.4,f.a]);
        } else draw(ctx,"falling",tipped(mesh,f),dim(f.x,f.y));
      }
      if(w.phase==="setting") {
        const {from,to,i}=w.settle, k=ease(clamp(w.t/Works.SET));
        const at=n=>from[n]+(to[n]-from[n])*k;
        draw(ctx,"setting",Works.posed(i,at("x"),at("y"),at("z"),from.a+Math.atan2(Math.sin(to.a-from.a),Math.cos(to.a-from.a))*k,[],Works.appearance(i,w)),
          dim(to.x,to.y),behind(kept));
      }
    }

    // The crane, high above the yard: drawn after the figures on the ground.
    // The runway girders and their columns stand as one picture until TNT
    // reaches them. Then they topple outward, lie where they land and burn.
    const railBase=[null,null];
    const railModel=side=>railBase[side>0?1:0] ??= Works.railMesh(side);
    function toppled(side,theta) {
      const x0=side<0?Works.rails.west:Works.rails.east, out=[], sin=Math.sin(theta), cos=Math.cos(theta);
      for(const f of railModel(side)) {
        const vertices=f.vertices.map(([x,y,z])=>{
          const dx=x-x0;
          return [x0+dx*cos+side*z*sin,y,Math.max(-.2,z*cos-side*dx*sin)];
        });
        World.surface(out,vertices,f.material,1);
      }
      return out;
    }
    function rails(ctx,w,view) {
      const {light}=view, dim=side=>{ const x=side<0?Works.rails.west:Works.rails.east; return light && (rgb=>light(rgb,x,-115)); };
      for(const side of [-1,1]) {
        const slot=side>0?1:0, age=w.wreck?w.wreck.age:0;
        if(!w.wreck || age<.15) {
          drawCranePart(ctx,"rails"+slot,"whole:"+view.stamp,()=>railModel(side),dim(side));
        } else if(age<2.4) {
          // Slow at first, then faster as it goes over.
          const theta=Math.min(1.52,age*age*.95);
          draw(ctx,"railfall"+slot,toppled(side,theta),dim(side),null,true);
        } else {
          drawCranePart(ctx,"rails"+slot,"down:"+view.stamp,()=>toppled(side,1.52),dim(side));
        }
      }
    }
    // Cut away when the columns go: the bridge and trolley drop into the sea.
    function lower(mesh,drop) { for(const f of mesh) for(const v of f.vertices) v[2]-=drop; return mesh; }
    function crane(ctx,w,view) {
      const {light,time}=view, c=w.crane, z=Works.rails.height;
      rails(ctx,w,view);
      if(w.wreck && w.wreck.age>3.2) return;
      const fall=w.wreck?Math.min(z+.4,w.wreck.age*w.wreck.age*6):0;
      if(w.wreck) {
        const left=Works.rails.west, span=Works.rails.east-left, dim=(x,y)=>light && (rgb=>light(rgb,x,y));
        ctx.save(); ctx.globalAlpha=clamp(3.2-w.wreck.age);
        for(let i=0;i<4;i++) draw(ctx,"bridge"+i,lower(bridge(left+span*i/4,left+span*(i+1)/4,c.y),fall),dim(left+span*(i+.5)/4,c.y),null,true);
        const trolley=[]; box(trolley,c.x,c.y,z+1.34,1.7,1.5,.5,red); box(trolley,c.x,c.y,z+1.84,.9,.9,.34,dark);
        draw(ctx,"trolley",lower(trolley,fall),dim(c.x,c.y),null,true);
        ctx.restore();
        return;
      }
      const h=w.hookAt();
      const dim=(x,y)=>light && (rgb=>light(rgb,x,y));
      const copyPart=(id,pose,make,x,y)=>{
        if(w.operating || w.load) draw(ctx,id,make(),dim(x,y),null,true);
        else drawCranePart(ctx,id,view.stamp+"|"+pose.map(n=>Math.round(n*48)).join(","),make,dim(x,y));
      };
      if(w.load) {
        const base=w.loadBase(), top=base+Works.sections[w.load.i].height;
        draw(ctx,"load",Works.posed(w.load.i,h.x,h.y,base,w.load.a,[],Works.appearance(w.load.i,w)),dim(h.x,h.y),
          h.y<Works.berth.y+1 ? behind(kept) : null);
        // Four slings from the hook to the corners.
        const s=Works.sections[w.load.i], cos=Math.cos(w.load.a), sin=Math.sin(w.load.a);
        for(const u of [-1,1]) for(const v of [-1,1]) {
          const x=u*s.length*.36, y=v*s.beam*.3;
          line(ctx,[h.x,h.y,h.z],[h.x+x*cos-y*sin,h.y+x*sin+y*cos,top],"#c4a870",2.2);
        }
      }
      // Two falls of cable from the trolley to the hook block.
      for(const s of [-.18,.18]) line(ctx,[c.x+s,c.y,z],[h.x+s,h.y,h.z+.5],"#23282e",2);
      copyPart("hook",[h.x,h.y,h.z],()=>{
        const under=[];
        box(under,h.x,h.y,h.z+.2,.8,.6,.55,yellow);
        box(under,h.x,h.y,h.z+.3,.84,.64,.12,black);
        box(under,h.x,h.y,h.z-.05,.16,.16,.3,dark);
        box(under,h.x+.14,h.y,h.z-.12,.34,.14,.12,dark);
        return under;
      },h.x,h.y);
      const left=Works.rails.west, span=Works.rails.east-left;
      for(let i=0;i<4;i++) copyPart("bridge"+i,[c.y],()=>bridge(left+span*i/4,left+span*(i+1)/4,c.y),left+span*(i+.5)/4,c.y);
      copyPart("trolley",[c.x,c.y],()=>{
        const trolley=[];
        box(trolley,c.x,c.y,z+1.34,1.7,1.5,.5,red);
        box(trolley,c.x,c.y,z+1.84,.9,.9,.34,dark);
        lathe(trolley,c.x+.55,c.y+.4,z+1.84,[[0,.16],[.2,.16],[.3,.07]],8,
          mat(w.operating && Math.floor(time*4)%2 ? [255,176,40] : [150,100,40]));
        for(const x of [left,Works.rails.east]) box(trolley,x,c.y,z+.12,.9,1.7,.4,dark);
        return trolley;
      },c.x,c.y);
    }

    function line(ctx,a,b,color,width,sag=0) {
      const [u,v]=project(...a), [x,y]=project(...b);
      ctx.strokeStyle=color; ctx.lineWidth=width; ctx.beginPath(); ctx.moveTo(u,v);
      ctx.quadraticCurveTo((u+x)/2,(v+y)/2+sag*unit,x,y); ctx.stroke();
    }
    function dot(ctx,x,y,z,r,color,alpha=1) {
      const [u,v]=project(x,y,z);
      ctx.globalAlpha=clamp(alpha); ctx.fillStyle=color;
      ctx.beginPath(); ctx.arc(u,v,r*unit,0,Math.PI*2); ctx.fill();
    }
    // The outline of a footprint at height z, turned by a.
    function outline(ctx,x,y,z,l,w,a) {
      const c=Math.cos(a), s=Math.sin(a);
      ctx.beginPath();
      [[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]].forEach(([u,v],i)=>{
        const p=project(x+u*c-v*s,y+u*s+v*c,z);
        if(i) ctx.lineTo(p[0],p[1]); else ctx.moveTo(p[0],p[1]);
      });
      ctx.closePath();
    }

    function effects(ctx,w,view) {
      const {time,calm,hallStands}=view;
      ctx.save();
      ctx.lineCap="round"; ctx.lineJoin="round";
      if(!calm) for(const [i,s] of w.sparks.entries()) {
        if(s.age<0) continue;
        const a=i*2.4, t=s.age, d=t*(1+noise(i,12)*3);
        const x=s.x+Math.cos(a)*d, y=s.y+Math.sin(a)*d, z=s.z+Math.max(0,t*(4-5*t));
        ctx.globalAlpha=1-t;
        line(ctx,[s.x,s.y,s.z],[x,y,z],"#ffc77a",1.2);
        dot(ctx,x,y,z,.14*(1-t),i%3?"#ffae40":"#d7ffff",1-t);
      }
      ctx.globalAlpha=1;
      // Where the load belongs, and where it is.
      if(w.load) {
        const i=w.load.i, s=Works.sections[i], goal=w.seat(i), fit=w.fit(), h=w.hookAt(), base=w.loadBase();
        const color=fit.ready?"#6dff9a":fit.near?"#ffe36d":"#8fd8ff";
        const pulse=calm?1:.75+.25*Math.sin(time*5);
        ctx.strokeStyle=color; ctx.fillStyle=color;
        ctx.globalAlpha=.16*pulse; outline(ctx,goal.x,goal.y,goal.z,s.length,s.beam,0); ctx.fill();
        ctx.globalAlpha=pulse; ctx.lineWidth=3; ctx.setLineDash([12,8]);
        ctx.lineDashOffset=calm?0:-time*22;
        ctx.stroke();
        outline(ctx,goal.x,goal.y,goal.z+s.height,s.length,s.beam,0); ctx.globalAlpha=.4*pulse; ctx.stroke();
        // The load's own footprint, dropped to the outline's height: where it
        // would land. Two rectangles in one plane can be matched by eye.
        {
          const c=Math.cos(w.load.a), sn=Math.sin(w.load.a), z=goal.z+.02;
          const corner=(u,v)=>project(h.x+c*u*s.length/2-sn*v*s.beam/2,h.y+sn*u*s.length/2+c*v*s.beam/2,z);
          const pts=[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)];
          ctx.setLineDash([]);
          ctx.beginPath(); pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath();
          ctx.globalAlpha=.32; ctx.fillStyle="#10202c"; ctx.fill();
          ctx.globalAlpha=.95; ctx.lineWidth=2.5; ctx.strokeStyle=color; ctx.stroke();
          // Plumb lines from the load's corners down to its footprint.
          ctx.globalAlpha=.55; ctx.lineWidth=1.5; ctx.setLineDash([4,5]);
          for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
            const x=h.x+c*u*s.length/2-sn*v*s.beam/2, y=h.y+sn*u*s.length/2+c*v*s.beam/2;
            const a=project(x,y,base), b=project(x,y,z);
            ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
          }
          ctx.strokeStyle=color; ctx.fillStyle=color;
        }
        // The same outline up where the load hangs, so that it can be matched by eye.
        if(base>goal.z+.3) {
          ctx.setLineDash([]); ctx.lineWidth=3; ctx.globalAlpha=.95;
          outline(ctx,goal.x,goal.y,base,s.length,s.beam,0); ctx.stroke();
          outline(ctx,goal.x,goal.y,base+s.height,s.length,s.beam,0); ctx.globalAlpha=.4; ctx.stroke();
          for(const u of [-1,1]) for(const v of [-1,1]) line(ctx,[goal.x+u*s.length/2,goal.y+v*s.beam/2,base],[goal.x+u*s.length/2,goal.y+v*s.beam/2,base+s.height],color,1.5);
          ctx.setLineDash([12,8]);
        }
        for(const u of [-1,1]) for(const v of [-1,1]) line(ctx,[goal.x+u*s.length/2,goal.y+v*s.beam/2,goal.z],
          [goal.x+u*s.length/2,goal.y+v*s.beam/2,goal.z+s.height],color,1.5);
        // The load's shadow on whatever is below, and its plumb line.
        ctx.setLineDash([]);
        const floor=fit.over?goal.z:0;
        ctx.globalAlpha=.3; ctx.fillStyle="#04101c"; outline(ctx,h.x,h.y,floor+.03,s.length,s.beam,w.load.a); ctx.fill();
        ctx.globalAlpha=.9; ctx.setLineDash([4,6]);
        line(ctx,[h.x,h.y,base],[h.x,h.y,floor],color,2);
        ctx.setLineDash([]);
        dot(ctx,h.x,h.y,floor,.1,color); dot(ctx,goal.x,goal.y,floor,.07,"#ffffff");
      } else if(w.phase==="ready") {
        const s=w.waiting, top=w.section.height, good=w.canHook();
        const bob=calm?0:Math.sin(time*4)*.15;
        line(ctx,[s.x,s.y,top+1.4+bob],[s.x,s.y,top+.35+bob],good?"#6dff9a":"#ffd23c",4);
        dot(ctx,s.x,s.y,top+.2+bob,.14,good?"#6dff9a":"#ffd23c");
        if(w.operating) { const h=w.hookAt(); ctx.setLineDash([4,6]); line(ctx,[h.x,h.y,h.z],[h.x,h.y,top],"#ffffff",1.5); ctx.setLineDash([]); }
      }
      ctx.globalAlpha=1;
      // Mooring lines.
      if(w.placed>=Works.sections.length && !w.launched) Works.lines.forEach((l,i)=>{
        const [bollard,deck]=Works.mooringEnds(w.ship,l);
        if(!w.lines[i] || w.phase==="complete")
          line(ctx,...(w.lines[i]?[deck,[deck[0],deck[1]-.85,2.66]]:[bollard,deck]),"#d8c088",3,.3);
        else if(w.phase==="launching" && w.t<3.5) line(ctx,deck,[deck[0],deck[1]+1.4,Math.max(0,2-w.t)],"#d8c088",3,.4);
      });
      // The hall at work: chimney smoke and the glare of welding in its windows.
      if(w.phase==="making" && hallStands) {
        const hx=Works.door.x-10.8;
        if(!calm) for(const dy of [-4.8,-2.8]) for(let i=0;i<7;i++) {
          const k=(time*.35+i/7+dy)%1, k2=(k+1)%1;
          dot(ctx,hx+k2*2.2+Math.sin(i*3+time)*.3,Works.door.y+dy-k2,9.6+k2*4,.28+k2*.6,"#c9c9c4",.5*(1-k2));
        }
        ctx.globalCompositeOperation="lighter";
        for(let i=0;i<4;i++) {
          const on=noise(Math.floor(time*11),i,5);
          if(on<.55) continue;
          const y=Works.door.y+(i%2?-1:1)*(4.5+i*.5);
          ctx.globalAlpha=(on-.5)*1.6;
          const [u,v]=project(Works.door.x-.4,y,2.2), r=unit*1.4;
          ctx.drawImage(Lamps.sprite([140,200,255]),u-r,v-r,r*2,r*2);
        }
        ctx.globalCompositeOperation="source-over";
      }
      // Welding along the seams of the newest section.
      if(w.phase==="welding" && !calm) {
        const i=w.placed-1, p=w.seat(i), s=Works.sections[i];
        for(let torch=0;torch<3;torch++) {
          const along=((w.t*.34+torch/3)%1-.5)*s.length;
          const x=torch<2 ? p.x+along : p.x+(i===2?1:-1)*s.length/2;
          const y=p.y+s.beam/2-(torch===2?(w.t*1.3%1)*s.beam*.5:0)+.05, z=p.z+(torch===1?s.height:.35);
          ctx.globalCompositeOperation="lighter"; ctx.globalAlpha=.65+.35*noise(Math.floor(time*30),torch,2);
          const [u,v]=project(x,y,z), r=unit*(1+noise(Math.floor(time*24),torch,9)*.7);
          ctx.drawImage(Lamps.sprite([150,205,255]),u-r,v-r,r*2,r*2);
          for(let n=0;n<14;n++) {
            const age=(time*2.6+n*.173+torch)%1, a=n*2.4+torch, speed=.6+noise(n,torch,4);
            const sx=x+Math.cos(a)*speed*age, sy=y+Math.abs(Math.sin(a))*speed*age;
            dot(ctx,sx,sy,Math.max(0,z+age*1.3-age*age*3),.05,age<.35?"#fff6c8":"#ff9a2c",1-age);
          }
          ctx.globalCompositeOperation="source-over";
        }
      }
      if(w.sink) {
        const k=w.sink.age;
        if(!calm) for(let n=0;n<40;n++) {
          const age=(k*1.6+n*.37)%1.5, x=w.sink.x+(noise(n,1,7)-.5)*17, y=w.sink.y+(noise(n,2,7)-.5)*5;
          dot(ctx,x,y,age*2.5,.12+noise(n,3,7)*.12,"#e8fbff",.8*(1-age/1.5));
        }
        for(let ring=0;ring<4;ring++) {
          const t=k-ring*.5; if(t<0) continue;
          ctx.globalAlpha=clamp(1-t/2)*.8; ctx.strokeStyle="#e6f8ff"; ctx.lineWidth=3;
          outline(ctx,w.sink.x,w.sink.y,.02,10+t*6,5+t*3,0); ctx.stroke();
        }
        ctx.globalAlpha=1;
      }
      // A section blown apart: chunks, a flash and a column of smoke.
      for(const d of w.debris) {
        const a=d.age;
        if(a<.25) { const [u,v]=project(d.x,d.y,d.z+1), r=unit*(3+a*14); ctx.save(); ctx.globalCompositeOperation="lighter"; ctx.globalAlpha=1-a/.25; ctx.drawImage(Lamps.sprite([255,170,70]),u-r,v-r,r*2,r*2); ctx.restore(); }
        if(calm) continue;
        for(let n=0;n<54;n++) {
          const ang=n*2.399, sp=2+noise(n,1,9)*5, up=3+noise(n,2,9)*5;
          const px=d.x+Math.cos(ang)*sp*a*(.4+.6*noise(n,3,9)*d.wide/6), py=d.y+Math.sin(ang)*sp*a*.8, pz=d.z+up*a-6*a*a;
          if(pz>0) dot(ctx,px,py,pz,.08+noise(n,4,9)*.12,["#e8e2d4","#8a8f96","#b88a55","#ff9a3a"][n%4],1-a/4);
        }
        for(let n=0;n<8;n++) dot(ctx,d.x+(noise(n,5,9)-.5)*4,d.y+(noise(n,6,9)-.5)*2,1+a*(1.2+noise(n,7,9)),.4+a*.5,"#4a4a48",.45*(1-a/4));
      }
      // The toppled rail crane smoulders.
      if(w.wreck && w.wreck.age>1.6 && !calm) for(const x of [Works.rails.west-4,Works.rails.east+4]) for(let n=0;n<6;n++) {
        const k=(time*.3+n/6)%1;
        dot(ctx,x+(noise(n,x,3)-.5)*2,-113+n*2.5-noise(n,1,3)*2,.5+k*7,.35+k*.8,"#3c3c3a",.5*(1-k)*Math.min(1,(w.wreck.age-1.6)));
      }
      // Spray and rings where the hull meets the water.
      for(const splash of w.splashes) {
        const a=splash.age;
        ctx.strokeStyle="#e6f8ff";
        for(let ring=0;ring<3;ring++) {
          const k=a-ring*.28;
          if(k<0) continue;
          ctx.globalAlpha=clamp(1-k/1.6)*.85; ctx.lineWidth=4-ring;
          const z=splash.size ?? 1;
          if(splash.size) {
            // A launch: round swells running out across the harbour.
            const r=2.5+k*5.5*z;
            ctx.beginPath();
            for(let i=0;i<=40;i++) {
              const t=i/40*Math.PI*2, [pu,pv]=project(splash.x+Math.cos(t)*r*1.5,splash.y+Math.sin(t)*r,.02);
              if(i) ctx.lineTo(pu,pv); else ctx.moveTo(pu,pv);
            }
            ctx.stroke();
          } else { outline(ctx,splash.x,splash.y,.02,(7.4+k*5)*z,(6.4+k*4)*z,0); ctx.stroke(); }
        }
        const big=splash.size ?? 1;
        if(!calm) for(let n=0;n<110*big;n++) {
          const side=n%2?1:-1, x=splash.x+(noise(n,1,6)-.5)*7.5*big, y=splash.y+side*(3*big+a*(1+noise(n,2,6)*2.5));
          const z=a*(3+noise(n,3,6)*6)-a*a*6;
          if(z>0) dot(ctx,x,y,z,.07+noise(n,4,6)*.08,n%3?"#dff4ff":"#ffffff",1-a/1.8);
        }
      }
      // Bunting, a bottle of prošek on the bow and the horn's note on launch.
      if(w.phase==="complete" || w.phase==="launching") {
        const x=w.ship.x, y=w.ship.y, masts=[[x-7.9,y,2.8],[x-6.6,y,4.8],[x-2.8,y,8.6],[x+1.2,y,7.6],[x+7.5,y,5.6],[x+8,y,2.8]];
        for(let i=1;i<masts.length;i++) {
          line(ctx,masts[i-1],masts[i],"#efe6cc",1.5);
          for(let k=1;k<7;k++) {
            const at=masts[i-1].map((v,j)=>v+(masts[i][j]-v)*k/7);
            const flap=calm?0:Math.sin(time*6+i+k)*.08;
            dot(ctx,at[0]+flap,at[1],at[2]-.2,.13,["#e5433a","#ffffff","#2f6fd0","#f2c230"][(i+k)%4]);
          }
        }
      }
      if(w.phase==="launching" && w.t<1.7) {
        const k=clamp(w.t/.55), bow=[w.ship.x-7.7,w.ship.y+1.3,1.9];
        if(k<1) {
          dot(ctx,bow[0]-1.5+1.5*k,bow[1]+1.6-1.6*k,4-2.2*k,.17,"#2f7a46");
          line(ctx,[bow[0]-1.5,bow[1]+1.6,6],[bow[0]-1.5+1.5*k,bow[1]+1.6-1.6*k,4.2-2.2*k],"#e8dcc0",1.5);
        } else if(!calm) for(let n=0;n<34;n++) {
          const a=n*2.4, age=w.t-.55, speed=1+noise(n,2,8)*2;
          dot(ctx,bow[0]+Math.cos(a)*speed*age,bow[1]+Math.abs(Math.sin(a))*speed*age,
            Math.max(0,bow[2]+age*(noise(n,5,8)*4-1)-age*age*4),.06,n%3?"#f6e7a0":"#5fbf7a",1-age/1.1);
        }
      }
      ctx.restore();
    }

    // The mooring lines to cast off, drawn over everything (the gantry crane
    // would otherwise hide them): a pulsing ring on each bollard, the line
    // picked out in bright dashes, and a label that says which key to press.
    function ropes(ctx,w,view) {
      if(w.phase!=="complete" || w.launched) return;
      const {time,calm,hero}=view;
      ctx.save();
      ctx.textAlign="center"; ctx.textBaseline="middle";
      Works.lines.forEach((l,i)=>{
        if(w.lines[i]) return;
        const [bollard,deck]=Works.mooringEnds(w.ship,l);
        const pulse=calm?1:.6+.4*Math.sin(time*5+i);
        const near=hero && Math.hypot(hero.x-l.x,hero.y-l.y)<1.8, close=hero && Math.hypot(hero.x-l.x,hero.y-l.y)<9;
        const color=near?"#6dff9a":"#ffd23c";
        // The line itself, outlined dark so it reads against sea and steel.
        ctx.setLineDash([]); ctx.globalAlpha=.85;
        line(ctx,bollard,deck,"#10202c",6,.5);
        ctx.setLineDash([9,7]); ctx.lineDashOffset=calm?0:-time*24; ctx.globalAlpha=pulse;
        line(ctx,bollard,deck,color,3.5,.5);
        ctx.setLineDash([]);
        const [u,v]=project(l.x,l.y-.15,.7);
        ctx.globalAlpha=pulse; ctx.strokeStyle=color; ctx.lineWidth=3;
        ctx.beginPath(); ctx.ellipse(u,v+unit*.15,unit*(.55+.12*pulse),unit*(.3+.07*pulse),0,0,Math.PI*2); ctx.stroke();
        ctx.globalAlpha=1;
        const label=near?"F · cast off":close?"Cast off":String(i+1);
        ctx.font=`600 ${Math.round(unit*.3)}px Spectral, Georgia, serif`;
        const wide=ctx.measureText(label).width+unit*.4, y=v-unit*1.5-(calm?0:Math.abs(Math.sin(time*3+i))*unit*.12);
        ctx.fillStyle="#12313af2"; ctx.beginPath(); ctx.roundRect(u-wide/2,y-unit*.24,wide,unit*.48,unit*.08); ctx.fill();
        ctx.strokeStyle=color; ctx.lineWidth=2; ctx.stroke();
        ctx.fillStyle=color; ctx.fillText(label,u,y+1);
        ctx.beginPath(); ctx.moveTo(u,y+unit*.24); ctx.lineTo(u,v-unit*.1); ctx.strokeStyle=color; ctx.stroke();
      });
      ctx.restore();
    }

    function gangway(ctx,calm,time) {
      const points=Works.gangwayRoute();
      ctx.save();
      for(let i=0;i<points.length-1;i++) {
        const a=points[i], b=points[i+1], dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy);
        const across=[-dy/length,dx/length];
        const at=(t,side=0,z=0)=>[a[0]+dx*t+across[0]*side,a[1]+dy*t+across[1]*side,a[2]+(b[2]-a[2])*t+z];
        const width=.86;
        const face=(vertices,color)=>{
          ctx.fillStyle=color; ctx.beginPath();
          vertices.forEach((p,n)=>{const pt=project(...p); if(n) ctx.lineTo(...pt); else ctx.moveTo(...pt);});
          ctx.closePath(); ctx.fill();
        };
        face([at(0,-width,-.22),at(1,-width,-.22),at(1,-width),at(0,-width)],"#24383d");
        const n=Math.ceil(length*3);
        for(let p=0;p<n;p++) face([at(p/n,-width),at(p/n,width),at((p+1)/n-.008,width),at((p+1)/n-.008,-width)],
          (i?["#a1a49a","#7b928e","#90a49e"]:["#a48155","#b39164","#98764e"])[p%3]);
        for(const side of [-width,width]) {
          line(ctx,at(0,side,.04),at(1,side,.04),"#354e50",3);
          for(let s=0;s<=4;s++) {
            const t=s/4;
            line(ctx,at(t,side),at(t,side,.82),"#d2d2ad",3);
            if(s===0 || s===4) dot(ctx,...at(t,side,.86),.075,"#ffe08a",calm?1:.82+.18*Math.sin(time*4+s));
          }
          ctx.globalAlpha=1;
          line(ctx,at(0,side,.82),at(1,side,.82),"#c4c7a4",3);
        }
      }
      ctx.restore();
    }

    function fireworks(ctx,w) {
      ctx.save();
      ctx.globalCompositeOperation="lighter";
      ctx.lineCap="round";
      const hues=[[255,90,80],[255,200,70],[90,200,255],[130,255,140],[230,130,255]];
      for(const f of w.fireworks) {
        const color=hues[f.hue], a=f.age;
        const at=(v,t)=>project(f.x+v[0]*(1-Math.exp(-t*2.2))*.8,f.y+v[1]*(1-Math.exp(-t*2.2))*.8,
          f.z+v[2]*(1-Math.exp(-t*2.2))*.8-t*t*.9);
        if(a<.3) {
          const [u,v]=project(f.x,f.y,f.z), r=unit*(2+a*8);
          ctx.globalAlpha=1-a/.3; ctx.drawImage(Lamps.sprite(color),u-r,v-r,r*2,r*2);
        }
        ctx.strokeStyle=`rgb(${color})`;
        for(const s of f.sparks) {
          const [u,v]=at(s,a), [x,y]=at(s,Math.max(0,a-.16));
          ctx.globalAlpha=clamp(1.5-a/1.2); ctx.lineWidth=4;
          ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
          ctx.globalAlpha=clamp(1.4-a/1.1); ctx.fillStyle="#fffdf0"; ctx.fillRect(u-1.5,v-1.5,3,3);
        }
      }
      ctx.restore();
    }

    // A whole ship is too much to raster every frame. Paint her once and slide
    // the picture. Where scenery can stand in front, repaint every half tile
    // so that she is cut around it where she is now.
    function moving(ctx,boat,view,cut,model,extra="",draft=0) {
      const {light,stamp}=view;
      const key=[boat.angle,stamp,extra,view.cranePose,cut?Math.round(boat.x*2)+","+Math.round(boat.y*2):""].join();
      if(!sailing || sailing.key!==key) {
        const dim=light && (rgb=>light(rgb,boat.x,boat.y));
        const [,v0,d0]=project(boat.x,boat.y), [,v1,d1]=project(boat.x,boat.y,-draft);
        const hidden=craneLayers.length?(u,v,d)=>craneDepth(u,v+v1-v0)>d+d1-d0+.1:undefined;
        sailing={key,x:boat.x,y:boat.y,...snapshot("sail",model(boat),dim,2,hidden)};
      }
      if(!sailing.image) return;
      const [u,v]=project(boat.x,boat.y), [x,y]=project(sailing.x,sailing.y);
      const paint=()=>ctx.drawImage(sailing.image,sailing.ox+u-x,sailing.oy+v-y,sailing.width,sailing.height);
      if(draft) lowered(ctx,boat.x,boat.y,draft,boat.angle-Math.PI/2,paint); else paint();
    }

    // Where a point `aft` of amidships has been, so that what trails from it
    // bends round a turn. Returns a lookup by distance back along that track:
    // the spot and the forward direction there. Past the oldest mark the trail
    // runs on straight.
    function follow(track,boat,aft) {
      const at=angle=>({fx:-Math.sin(angle),fy:Math.cos(angle)});
      const {fx,fy}=at(boat.angle), head={x:boat.x-fx*aft,y:boat.y-fy*aft,angle:boat.angle};
      const last=track[track.length-1], gap=last?Math.hypot(head.x-last.x,head.y-last.y):0;
      if(!boat.moving || gap>3) track.length=0;
      if(boat.moving && (!track.length || gap>.3)) track.push(head);
      if(track.length>80) track.shift();
      return back=>{
        let a=head;
        for(let i=track.length-1;i>=0;i--) {
          const b=track[i], d=Math.hypot(a.x-b.x,a.y-b.y);
          if(d>0 && d>=back) {
            const t=back/d;
            return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,fx:(a.x-b.x)/d,fy:(a.y-b.y)/d};
          }
          back-=d; a=b;
        }
        const end=at(a.angle);
        return {x:a.x-end.fx*back,y:a.y-end.fy*back,...end};
      };
    }

    // The launched ship under way: painted once per heading and moved as a
    // picture, with her wake and funnel smoke around it.
    function atSea(ctx,boat,view,model) {
      const {time,calm,light}=view;
      // Kept up to date even while stopped, which clears the old track.
      const stern=follow(tracks.stern,boat,9.5), funnel=follow(tracks.funnel,boat,4);
      if(boat.moving && !calm) {
        const fx=-Math.sin(boat.angle), fy=Math.cos(boat.angle), px=-fy, py=fx;
        ctx.save();
        for(let i=0;i<46;i++) {
          const k=((i/46+time*.35)%1), side=i%2?1:-1;
          const edge=stern(k*13), out=side*(1.2+k*5.5)+(noise(i,3,1)-.5)*1.2;
          dot(ctx,edge.x-edge.fy*out,edge.y+edge.fx*out,0,.12+k*.3,"#e4f6ff",.65*(1-k));
          const churn=stern(.3+k*8), across=(noise(i,7,1)-.5)*3;
          dot(ctx,churn.x-churn.fy*across,churn.y+churn.fx*across,0,.16,"#ffffff",.5*(1-k));
          if(i<20) dot(ctx,boat.x+fx*(10-k*3)+px*side*(.4+k*3.4),boat.y+fy*(10-k*3)+py*side*(.4+k*3.4),.1+Math.sin(k*3)*.4,.1,"#ffffff",.8*(1-k));
        }
        ctx.restore();
      }
      const turned=Math.round(boat.angle*40)/40;
      const shaken=boat.sink || boat.impact;
      if(boat.great) foam(ctx,boat.x,boat.y,turned-Math.PI/2,time,calm,.8);
      moving(ctx,{...boat,angle:turned},view,view.nearLand,model,[boat.design,boat.outfit,boat.salvage?.frame,shaken?time.toFixed(2):""].join(),boat.great?DRAFT:0);
      if(!boat.sink) {
        if(boat.salvage?.radar) {
          // The mast spins independently of the cached hull.
          const mesh=[], spin=calm?0:Math.floor(time*12)/12*2.8;
          kit.radarHead(mesh,boat.x,boat.y,turned-Math.PI/2,spin,DRAFT);
          draw(ctx,"radar",mesh);
        }
        ctx.save();
        if(!calm) for(let i=0;i<10;i++) {
          const k=(time*(boat.moving?.6:.25)+i/10)%1, drag=boat.moving?7:1.5;
          const puff=funnel(k*drag);
          dot(ctx,puff.x+Math.sin(i*4+time)*.2,puff.y,8.9+k*3,.3+k*.65,"#b9b9b4",.5*(1-k));
        }
        ctx.restore();
      }
    }

    return {ground,hull,crane,effects,fireworks,atSea,ropes,gangway,
      craneDepth, clearCraneDepth() { craneLayers.length=0; },
      reset() { craneLayers.length=0; kept=null; sailing=null; cranePictures.clear(); tracks.stern.length=tracks.funnel.length=0; }};
  }
  return {create};
})();
