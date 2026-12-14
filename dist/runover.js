"use strict";

// Running swimmers down with a boat. Whoever a moving hull passes over is gone
// and the sea turns red there; for a few seconds afterwards the wake drags the
// colour along behind the boat. State and painting only: game.js hides the
// swimmer's faces in the baked scene and calls step and paint.
//
// People are listed by their art module as `o.people=[{x,y,from,to}]` on the
// scene object, `from` and `to` being the faces of the mesh that are theirs.
const RunOver=(()=>{
  const size=.25;  // tiles per painted cell
  const spreadTime=2.2, trailTime=3, maxStains=900;
  // A hull as a stretch of its keel, bow ahead, and half its beam.
  const hulls={tender:{stern:1.3,bow:1.65,beam:.7},workboat:{stern:1.4,bow:1.8,beam:.75},cruise:{stern:5,bow:5.3,beam:1.6}};
  const paints=["#c8404a73","#ac1c24b0","#850d16d6"];

  function create(sea) {
    const state={down:new Set(),cells:new Map(),stains:[],splashes:[],bloody:0,last:null,time:0};
    const key=(i,j)=>(j+4000)*10000+i+4000;
    function paintStain({x,y,seed},r) {
      for(let j=Math.floor((y-r)/size);j<=Math.floor((y+r)/size);j++)
        for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++) {
          const cx=(i+.5)*size, cy=(j+.5)*size;
          if(!sea(Math.floor(cx),Math.floor(cy))) continue;
          // A ragged edge, thinning from a dark middle.
          const d=Math.hypot(cx-x,cy-y)/r+(World.noise(i,j,seed)-.5)*.45;
          if(d>1) continue;
          const level=d<.4?2:d<.72?1:0, k=key(i,j);
          if(!(state.cells.get(k)?.level>=level)) state.cells.set(k,{x:i*size,y:j*size,level});
        }
    }
    function stain(x,y,from,to) {
      const s={x,y,from,to,age:0,seed:101+state.stains.length%97};
      if(state.stains.length>=maxStains) return;
      state.stains.push(s);
      paintStain(s,from);
    }
    // Returns the swimmers the hull has just reached.
    function step(dt,boat,people) {
      state.time+=dt;
      for(const s of state.stains) {
        if(s.age>=spreadTime) continue;
        s.age+=dt;
        paintStain(s,s.from+(s.to-s.from)*Math.min(1,s.age/spreadTime));
      }
      for(const s of state.splashes) s.age+=dt;
      state.splashes=state.splashes.filter(s=>s.age<.7);
      state.bloody=Math.max(0,state.bloody-dt);
      if(!boat.afloat || !boat.moving || boat.sink || boat.attack) { state.last=null; return []; }
      const hull=hulls[boat.cruise?"cruise":boat.workboat?"workboat":"tender"];
      const fx=-Math.sin(boat.angle), fy=Math.cos(boat.angle);
      const hit=[];
      for(const person of people) {
        if(state.down.has(person)) continue;
        const dx=person.x-boat.x, dy=person.y-boat.y;
        const along=dx*fx+dy*fy, aside=Math.abs(dx*fy-dy*fx);
        if(along<-hull.stern || along>hull.bow || aside>hull.beam) continue;
        state.down.add(person); hit.push(person);
        stain(person.x,person.y,.55,1.7);
        state.splashes.push({x:person.x,y:person.y,age:0});
        state.bloody=trailTime;
      }
      if(state.bloody>0) {
        const wake={x:boat.x-fx*hull.stern,y:boat.y-fy*hull.stern};
        if(!state.last || Math.hypot(wake.x-state.last.x,wake.y-state.last.y)>=.3) {
          const strength=state.bloody/trailTime;
          stain(wake.x,wake.y,.2+.35*strength,.35+.6*strength);
          state.last=wake;
        }
      } else state.last=null;
      return hit;
    }
    // `project` maps tiles to the canvas; `covered(x,y)` is true where scenery
    // stands above the water and must not be tinted.
    function paint(ctx,project,covered) {
      if(!state.cells.size) return;
      const origin=project(0,0), east=project(size,0), south=project(0,size);
      const ex=east[0]-origin[0], ey=east[1]-origin[1], sx=south[0]-origin[0], sy=south[1]-origin[1];
      ctx.save();
      for(let level=0;level<paints.length;level++) {
        ctx.beginPath();
        for(const cell of state.cells.values()) {
          if(cell.level!==level || covered(cell.x+size/2,cell.y+size/2)) continue;
          const [px,py]=project(cell.x,cell.y);
          ctx.moveTo(px,py); ctx.lineTo(px+ex,py+ey); ctx.lineTo(px+ex+sx,py+ey+sy); ctx.lineTo(px+sx,py+sy);
          ctx.closePath();
        }
        ctx.fillStyle=paints[level]; ctx.fill();
      }
      ctx.restore();
    }
    function reset() {
      state.down.clear(); state.cells.clear(); state.stains.length=0; state.splashes.length=0;
      state.bloody=0; state.last=null;
    }
    return {state,step,paint,reset};
  }

  return {create};
})();
