"use strict";

const MapWaypoint=(()=>{
  const center=(x,y)=>({x:Math.floor(x)+.5,y:Math.floor(y)+.5});
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const cardinal=[[1,0],[-1,0],[0,1],[0,-1]];

  function landRoute(area,from,to) {
    if(area.canTravel(from,to)) return [to];
    const route=area.route(from,Math.floor(to.x),Math.floor(to.y));
    if(!route) return null;
    if(!route.length || !area.canTravel(from,route[0])) route.unshift(center(from.x,from.y));
    if(area.canTravel(route.at(-2) ?? from,to)) route.pop();
    if(!route.length || gap(route.at(-1),to)>1e-6) route.push(to);
    return route;
  }

  function nearTiles(point,open,radius) {
    const tiles=[];
    const at=center(point.x,point.y);
    for(let dy=-radius;dy<=radius;dy++) for(let dx=-radius;dx<=radius;dx++) {
      const tile={x:at.x+dx,y:at.y+dy}, distance=gap(point,tile);
      if(distance<=radius && open(Math.floor(tile.x),Math.floor(tile.y))) tiles.push({tile,distance});
    }
    return tiles.sort((a,b)=>a.distance-b.distance).map(({tile})=>tile);
  }

  function walking(area,from,point) {
    const exact=area.standingPoint(point);
    const options=exact?[exact]:nearTiles(point,area.walkable,10).slice(0,6);
    for(const end of options) {
      const points=landRoute(area,from,end);
      if(points) return {points,end,near:!exact};
    }
    return null;
  }

  // Reach the first road through the forecourt or other open ground without
  // drawing a straight line through a building.
  function reachRoad(from,open,road,radius) {
    const start=center(from.x,from.y), queue=[start], seen=new Set([`${start.x},${start.y}`]);
    for(let i=0;i<queue.length;i++) {
      const tile=queue[i], x=Math.floor(tile.x), y=Math.floor(tile.y);
      if(road(x,y)) {
        const access=[];
        for(let p=tile;p;p=p.parent) access.push({x:p.x,y:p.y});
        return access.reverse();
      }
      for(const [dx,dy] of cardinal) {
        const nx=tile.x+dx,ny=tile.y+dy,key=`${nx},${ny}`;
        if(Math.hypot(nx-start.x,ny-start.y)>radius || seen.has(key) || !open(x+dx,y+dy)) continue;
        seen.add(key);
        queue.push({x:nx,y:ny,parent:tile});
      }
    }
    return null;
  }

  function connectedTarget(entry,options,road,width) {
    const key=(x,y)=>y*width+x;
    const start={x:Math.floor(entry.x),y:Math.floor(entry.y)};
    const ranks=new Map(options.map(({x,y},i)=>[key(Math.floor(x),Math.floor(y)),i]));
    const queue=[start], seen=new Set([key(start.x,start.y)]);
    let best=Infinity;
    for(let i=0;i<queue.length && best>1;i++) {
      const {x,y}=queue[i];
      best=Math.min(best,ranks.get(key(x,y)) ?? Infinity);
      for(const [dx,dy] of cardinal) {
        const nx=x+dx,ny=y+dy,id=key(nx,ny);
        if(seen.has(id) || !road(nx,ny)) continue;
        seen.add(id);
        queue.push({x:nx,y:ny});
      }
    }
    return options[best];
  }

  function driving(area,from,point) {
    const open=(x,y)=>area.walkable(x,y) && !Demolition.blocksVehicles(area,x,y);
    const road=(x,y)=>area.tile(x,y)==="r" && open(x,y);
    const access=reachRoad(from,open,road,24);
    if(!access) return null;
    const entry=access.at(-1), target=center(point.x,point.y);
    const exact=road(Math.floor(target.x),Math.floor(target.y));
    const options=exact?[target]:nearTiles(point,road,24);
    const pathTo=end=>end && World.routeOn({width:area.width,walkable:road},entry,Math.floor(end.x),Math.floor(end.y));
    let end=options[0], route=pathTo(end);
    if(!route && options.length>1) {
      end=connectedTarget(entry,options,road,area.width);
      route=pathTo(end);
    }
    return route?{points:[...access,...route],end,near:!exact}:null;
  }
  return {landRoute,walking,driving};
})();
