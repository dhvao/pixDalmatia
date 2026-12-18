"use strict";

// The player can stay in Split while the camera scouts Trogir. Protect both
// neighbourhoods, including the edges of a wide or elevated camera view.
const Simulation=(()=>{
  const sector=32;
  function create(player,camera,onScreenAt) {
    let clocks=new WeakMap();
    function interval(actor) {
      const dx=actor.x-player.x, dy=actor.y-player.y, distance=dx*dx+dy*dy;
      if(distance<=40*40 || onScreenAt(actor.x,actor.y,10)) return 0;
      const cx=actor.x-camera.x, cy=actor.y-camera.y;
      return distance<=100*100 || cx*cx+cy*cy<=100*100 ? .1 : .5;
    }

    // Account for elapsed game time once, even on a sudden camera jump.
    // Stagger work so a whole fleet does not wake on the same frame.
    function elapsed(actor,dt,id,maximum=.5) {
      const period=Math.min(maximum,interval(actor));
      let clock=clocks.get(actor);
      if(!period && !clock) return dt;
      if(!clock) {
        clock={pending:0,remaining:period*((id+1)*.618033989%1)};
        clocks.set(actor,clock);
      }
      clock.pending+=dt;
      clock.remaining-=dt;
      if(clock.remaining>1e-9 && clock.pending+1e-9<period) return 0;
      const step=clock.pending;
      if(period) {
        clock.pending=0;
        clock.remaining=period;
      } else clocks.delete(actor);
      return step;
    }

    // Keep positions smooth while reusing a few frames of a distant pose.
    function poseRate(actor,zoom) {
      if(zoom>.7 || !actor.citizen || actor.summoned) return 0;
      const distance=Math.min(Math.hypot(actor.x-player.x,actor.y-player.y),
        Math.hypot(actor.x-camera.x,actor.y-camera.y));
      if(distance<10) return 0;
      if(zoom<=.25 && distance>30) return 10;
      return zoom<=.45 ? 15 : 25;
    }
    return {elapsed,poseRate,reset(){clocks=new WeakMap();}};
  }

  // A route belongs to every sector it can reach. Positions are analytical,
  // so jumping across the map costs one sample at the current game time.
  function routes(actors,bounds) {
    const query=Terrain.index(actors.flatMap(bounds),sector,sector);
    return view=>{
      const ids=[];
      query(view.x0,view.y0,view.x1,view.y1,i=>ids.push(i));
      // Keep the original tie order for actors at the same depth.
      ids.sort((a,b)=>a-b);
      return ids.map(i=>actors[i]);
    };
  }

  function pathBounds(points) {
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const [x,y] of points) {
      x0=Math.min(x0,x); y0=Math.min(y0,y);
      x1=Math.max(x1,x); y1=Math.max(y1,y);
    }
    return [x0,y0,x1,y1];
  }
  function view({width,height,scale},unit,unproject) {
    const m=3*unit*scale;
    const corners=[unproject(-m,-m,0),unproject(width+m,-m,0),
      unproject(-m,height+m,0),unproject(width+m,height+m,0)];
    const [x0,y0,x1,y1]=pathBounds(corners.map(p=>[p.x,p.y]));
    return {x0,y0,x1,y1};
  }
  return {create,routes,pathBounds,view};
})();
