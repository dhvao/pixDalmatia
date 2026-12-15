"use strict";

const World = (() => {
  const axisX = .78;
  const axisY = Math.sqrt(1 - axisX * axisX);
  const slope = .61;
  const rise = Math.sqrt(1 - slope * slope);
  const directions = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

  function routeOn({width, walkable, sea=false, canStep, weight=1}, from, x, y) {
    const sx = Math.floor(from.x), sy = Math.floor(from.y);
    if (!walkable(x, y)) return null;
    const goal = y * width + x, origin = sy * width + sx;
    const open = [], costs = new Map([[origin, 0]]);
    let order=0;
    // Keep the cheapest frontier cell at the root. Equal-cost sea routes
    // favor the point closer to their destination across large open bays.
    const before=(a,b)=>{
      const delta=a.score-b.score;
      if(!sea) return delta<0 || delta===0 && a.order<b.order;
      return Math.abs(delta)>1e-9?delta<0:a.distance>b.distance || a.distance===b.distance && a.order<b.order;
    };
    function push(entry) {
      let i=open.length;
      open.push(entry);
      while(i>0) {
        const parent=(i-1)>>1;
        if(!before(entry,open[parent])) break;
        open[i]=open[parent]; i=parent;
      }
      open[i]=entry;
    }
    function pop() {
      const first=open[0], last=open.pop();
      if(!open.length) return first;
      let i=0;
      while(i*2+1<open.length) {
        let child=i*2+1;
        if(child+1<open.length && before(open[child+1],open[child])) child++;
        if(!before(open[child],last)) break;
        open[i]=open[child]; i=child;
      }
      open[i]=last;
      return first;
    }
    function estimate(nx,ny) {
      const dx=Math.abs(x-nx), dy=Math.abs(y-ny);
      return sea ? Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy) : Math.hypot(dx,dy);
    }
    push({x:sx,y:sy,distance:0,score:estimate(sx,sy),order:order++});
    while (open.length) {
      const next = pop();
      const id = next.y * width + next.x;
      if (next.distance > costs.get(id)) continue;
      if (id === goal) {
        const path = [];
        for (let cell = next; cell.parent; cell = cell.parent) {
          path.push({ x: cell.x + .5, y: cell.y + .5 });
        }
        return path.reverse();
      }

      for (const [dx, dy] of directions) {
        const nx = next.x + dx, ny = next.y + dy;
        const diagonal = dx !== 0 && dy !== 0;
        const distance = next.distance + (diagonal ? Math.SQRT2 : 1);
        const key = ny * width + nx;
        if (distance >= (costs.get(key) ?? Infinity)-(sea?1e-9:0) || !walkable(nx, ny)) continue;
        if (canStep ? !canStep(next.x,next.y,nx,ny) :
          diagonal && (!walkable(nx,next.y) || !walkable(next.x,ny))) continue;
        costs.set(key, distance);
        push({x:nx,y:ny,parent:next,distance,score:distance+estimate(nx,ny)*weight,order:order++});
      }
    }
    return null;
  }

  function walking({width,walkable}) {
    // Sweep the hero's boot footprint along the segment. Within each tile row,
    // only the interval where the boots overlap that row can touch its walls.
    const halfWidth=.24;
    function canTravel(from,to) {
      const pad=halfWidth-1e-8, dx=to.x-from.x, dy=to.y-from.y;
      const firstRow=Math.floor(Math.min(from.y,to.y)-pad);
      const lastRow=Math.floor(Math.max(from.y,to.y)+pad);
      for (let y=firstRow;y<=lastRow;y++) {
        let enter=0, leave=1;
        if (dy!==0) {
          const a=(y-pad-from.y)/dy, b=(y+1+pad-from.y)/dy;
          enter=Math.max(0,Math.min(a,b)); leave=Math.min(1,Math.max(a,b));
        }
        const x1=from.x+enter*dx, x2=from.x+leave*dx;
        const right=Math.floor(Math.max(x1,x2)+pad);
        for (let x=Math.floor(Math.min(x1,x2)-pad);x<=right;x++) {
          if (!walkable(x,y)) return false;
        }
      }
      return true;
    }

    // Preserve fractional clicks on open paving. At a solid edge slide the
    // landing spot just far enough into its own tile for both boots to fit.
    function standingPoint(point) {
      const x=Math.floor(point.x), y=Math.floor(point.y);
      if (!walkable(x,y)) return null;
      if (canTravel(point,point)) return point;
      const insetX=Math.max(x+halfWidth,Math.min(x+1-halfWidth,point.x));
      const insetY=Math.max(y+halfWidth,Math.min(y+1-halfWidth,point.y));
      const options=[{x:insetX,y:point.y},{x:point.x,y:insetY}];
      options.sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y));
      return options.find(p=>canTravel(p,p)) || {x:insetX,y:insetY};
    }
    const route=(from,x,y)=>routeOn({width,walkable},from,x,y);
    return {canTravel,standingPoint,route};
  }

  const materials = {
    wall: { color: [170, 149, 116], texture: "brick" },
    cut: { color: [121, 108, 87], texture: "brick" },
    stone: { color: [113, 101, 82], texture: "brick" },
    trim: { color: [195, 153, 101], texture: "brick" },
    metal: { color: [191, 139, 79], texture: "fine" },
    ember: { color: [255, 158, 62], texture: "fine", lit: true },
    armor: { color: [73, 169, 214], texture: "fine", lit: true },
    mantle: { color: [30, 104, 181], texture: "fine", lit: true },
    silver: { color: [221, 247, 246], texture: "fine", lit: true },
    visor: { color: [22, 48, 73], texture: "fine", lit: true },
    beacon: { color: [94, 255, 245], texture: "fine", lit: true },
    brass: { color: [253, 195, 102], texture: "fine", lit: true }
  };

  function noise(x, y, z = 0) {
    let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function surface(mesh, vertices, material, light = 1) {
    const [a, b, c] = vertices;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * axisY * rise + ny * axisX * rise + nz * slope <= 0) return;
    const length = Math.hypot(nx, ny, nz);
    const faceLight = material.sculpture
      ? .63 + (-.26*nx+.46*ny+.45*nz)/length
      : .56 + (nx * -.035 + ny * .20 + nz * .51) / length;
    const upward = nz / length > .7;
    const edge = Math.abs(nx) > Math.abs(ny) ? "\\" : "/";
    mesh.push({ vertices, material: typeof material === "string" ? materials[material] : material, light: light * faceLight, upward, edge });
  }

  function box(mesh, x, y, z, width, depth, height, material, light = 1, rotation = 0) {
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    const vertex = (dx, dy, dz) => [x + dx * cos - dy * sin, y + dx * sin + dy * cos, z + dz];
    const a = vertex(-width / 2, -depth / 2, 0);
    const b = vertex(width / 2, -depth / 2, 0);
    const c = vertex(width / 2, depth / 2, 0);
    const d = vertex(-width / 2, depth / 2, 0);
    const e = vertex(-width / 2, -depth / 2, height);
    const f = vertex(width / 2, -depth / 2, height);
    const g = vertex(width / 2, depth / 2, height);
    const h = vertex(-width / 2, depth / 2, height);
    surface(mesh, [e, f, g, h], material, light);
    surface(mesh, [b, c, g, f], material, light);
    surface(mesh, [c, d, h, g], material, light);
    surface(mesh, [d, a, e, h], material, light);
    surface(mesh, [a, b, f, e], material, light);
  }

  function ringSegment(mesh, x, y, z, radius, thickness, start, end) {
    const point = (angle, r, dy) => [x + Math.cos(angle) * r, y + dy, z + Math.sin(angle) * r];
    const a = point(start, radius, -.17), b = point(end, radius, -.17);
    const c = point(end, radius - thickness, -.17), d = point(start, radius - thickness, -.17);
    const e = point(start, radius, .17), f = point(end, radius, .17);
    const g = point(end, radius - thickness, .17), h = point(start, radius - thickness, .17);
    surface(mesh, [e, h, g, f], "trim", 1.05);
    surface(mesh, [a, e, f, b], "wall", 1.16);
    surface(mesh, [d, c, g, h], "metal");
    surface(mesh, [d, h, e, a], "cut");
    surface(mesh, [b, f, g, c], "cut");
  }

  function arch(mesh, {x,y}) {
    const back = y - .26;
    for (const sign of [-1, 1]) {
      const side = x + sign * 1.00;
      box(mesh, side, back, .035, .65, .65, .19, "trim");
      box(mesh, side, back, .22, .48, .54, .17, "stone");
      for (let level = 0; level < 5; level++) {
        const band = level % 2 === 0;
        box(mesh, side, back, .39 + level * .255, band ? .43 : .39, band ? .50 : .44,
          .234, band ? "trim" : "wall");
      }
      box(mesh, side, back, 1.65, .49, .53, .13, "metal");
      box(mesh, side - sign * .24, back + .02, .30, .054, .29, 1.43, "ember", .68);
    }
    for (let i = 0; i < 11; i++) {
      ringSegment(mesh, x, back, 1.77, 1.24, .38, Math.PI * i / 11 + .012, Math.PI * (i + 1) / 11 - .012);
    }
    box(mesh, x, back + .025, 2.86, .33, .54, .28, "trim");
    box(mesh, x, back + .31, 2.88, .17, .075, .17, "ember", 1.05, Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      box(mesh, x, y + i * .32 - .14, .02, 2.34 - i * .09, .30, .16 - i * .031, "trim", .99 - i * .07);
    }
  }

  function lathe(mesh, x, y, z, rings, sides, material, rotation = 0, stretch = 1) {
    const vertex = ([height, radius], i) => {
      const a = i * Math.PI * 2 / sides;
      const u = Math.cos(a) * radius, v = Math.sin(a) * radius * stretch;
      return [x + u * Math.cos(rotation) - v * Math.sin(rotation),
        y + u * Math.sin(rotation) + v * Math.cos(rotation), z + height];
    };
    for (let n = 1; n < rings.length; n++) {
      for (let i = 0; i < sides; i++) {
        surface(mesh, [vertex(rings[n-1], i), vertex(rings[n-1], i+1),
          vertex(rings[n], i+1), vertex(rings[n], i)], material);
      }
    }
    const top = rings[rings.length-1];
    for (let i = 0; i < sides; i++) {
      const middle = [x, y, z + top[0]];
      surface(mesh, [middle, vertex(top,i), vertex(top,i+1), middle], material);
    }
  }

  return {axisX,axisY,slope,rise,routeOn,walking,noise,materials,surface,box,lathe,ringSegment,arch};
  // hero.js adds the playable character: avatar, looks, presets and colours.
})();
