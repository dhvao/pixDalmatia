"use strict";

// Kaštela Bay. The far shore (Kaštela, the airport, Solin and Klis) was drawn
// close under the Split peninsula, so the finished map is cut across the bay
// and everything north of the cut moves `by` tiles further away. Open sea fills
// the gap; round the head of the bay the land and its roads run longer.
//
// All art modules and street plans keep their original coordinates. split.js
// builds the world with them, then moves it with the helpers here; `y` turns an
// authored row into a map row and `back` does the reverse.
const Stretch=(()=>{
  const cut=-119, by=60;
  const y=v=>v<cut?v-by:v;
  const back=v=>v<cut-by?v+by:v<cut?cut:v;

  // A street or loop across the cut gets a straight length through it.
  // `points` are [x,y] or [x,y,radius]; `closed` for a loop.
  function line(points,closed=true) {
    const out=[], n=points.length;
    for(let i=0;i<n;i++) {
      const [ax,ay,radius]=points[i];
      out.push(radius===undefined?[ax,y(ay)]:[ax,y(ay),radius]);
      if(!closed && i===n-1) continue;
      const [bx,by_]=points[(i+1)%n];
      // A leg running straight north only gets longer.
      if((ay<cut)===(by_<cut) || ax===bx) continue;
      const x=ax+(bx-ax)*(cut-ay)/(by_-ay);
      const south=[x,cut,.4], north=[x,cut-by,.4];
      // An end that already sits on the cut needs no second point there.
      out.push(...(ay>by_?[south,north]:[north,south]).filter(p=>p[0]!==ax || p[1]!==y(ay)));
    }
    return out;
  }

  // Splice the new rows into the finished tile and ground grids, and move the
  // objects that stood north of the cut.
  function world({grids,objects,west,north}) {
    const seam=cut-north, [grid]=grids, columns=grid[0].length;
    const moved=objects.filter(o=>o.y+o.d/2<cut);
    // Footprint cells that lie across the cut from their owner.
    const strays=[];
    for(const o of objects) {
      const up=o.y+o.d/2<cut;
      for(let row=o.y;row<o.y+o.d;row++) if((row<cut)!==up)
        for(let x=o.x;x<o.x+o.w;x++) strays.push({x,row,up,codes:grids.map(g=>g[row-north]?.[x-west])});
    }
    const natural=code=>"gt".includes(code)?"g":"kea~".includes(code)?code:"v";
    for(const g of grids) {
      const above=g[seam-1], below=g[seam];
      const band=Array.from({length:columns},(_,i)=>{
        const a=above[i], b=below[i];
        if(a==="r" && b==="r") return "r";
        // Water on either side stays water.
        if(a==="~" || b==="~") return "~";
        return natural("kea".includes(a)?a:b);
      });
      g.splice(seam,0,...Array.from({length:by},()=>band.slice()));
    }
    // After the splice, rows north of the cut keep their index and the rest
    // move down by `by`.
    const index=(row,up)=>up?row-north:row-(north-by);
    for(const {x,row,up,codes} of strays) grids.forEach((g,k)=>{
      if(!codes[k]) return;
      g[index(row,up)][x-west]=codes[k];
      g[index(row,!up)][x-west]=natural(codes[k]==="r"?"r":"v");
    });
    for(const o of moved) o.y-=by;
  }

  // The far shore and the islands were drawn as far west as `edge`. Now that
  // the sea runs on beyond it, round off each stretch of land that reached it.
  // Marjan, between the two rows of sea, draws its own coast.
  function westCoast({grids,west,north,edge,reach=16}) {
    const [grid]=grids, at=edge-west;
    const landAt=i=>{ const y=i+north; return (y< -130 || y>130) && grid[i]?.[at]!=="~" && grid[i]?.[at-1]==="~"; };
    for(let i=0;i<grid.length;i++) {
      if(!landAt(i)) continue;
      let end=i;
      while(landAt(end)) end++;
      const length=end-i, most=Math.min(reach,Math.ceil(length*.6));
      for(let row=i;row<end;row++) {
        const t=2*(row-i+.5)/length-1;
        const out=Math.max(1,Math.round(most*Math.sqrt(1-t*t*t*t)+(World.noise(row,3,87)-.5)*2.4));
        // Ground nobody can reach, such as a wooded hill, stays that way.
        const open="pskqjgaborve".includes(grid[row][at]);
        for(const g of grids) {
          const code=g[row][at], ground=!open?g[row][at]:"geakqp".includes(code)?code:"g";
          for(let k=1;k<=out;k++) g[row][at-k]=open && (k>=out-1 || row===i || row===end-1)?"e":ground;
        }
      }
      i=end;
    }
  }

  return {cut,by,y,back,line,world,westCoast};
})();
