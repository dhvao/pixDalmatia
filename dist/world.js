"use strict";

const World = (() => {
  const axisX = .78;
  const axisY = Math.sqrt(1 - axisX * axisX);
  const slope = .61;
  const rise = Math.sqrt(1 - slope * slope);
  const directions = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

  function routeOn({width, walkable}, from, x, y) {
    const sx = Math.floor(from.x);
    const sy = Math.floor(from.y);
    if (!walkable(x, y)) return null;
    const goal = y * width + x;
    const origin = sy * width + sx;
    const open = [{ x: sx, y: sy, distance: 0, score: 0 }];
    const costs = new Map([[origin, 0]]);

    while (open.length) {
      open.sort((a, b) => b.score - a.score);
      const next = open.pop();
      const id = next.y * width + next.x;
      if (id === goal) {
        const path = [];
        for (let cell = next; cell.parent; cell = cell.parent) {
          path.push({ x: cell.x + .5, y: cell.y + .5 });
        }
        return path.reverse();
      }
      if (next.distance > costs.get(id)) continue;

      for (const [dx, dy] of directions) {
        const nx = next.x + dx;
        const ny = next.y + dy;
        if (!walkable(nx, ny)) continue;
        const diagonal = dx !== 0 && dy !== 0;
        if (diagonal && (!walkable(next.x + dx, next.y) || !walkable(next.x, next.y + dy))) continue;
        const distance = next.distance + (diagonal ? Math.SQRT2 : 1);
        const key = ny * width + nx;
        if (distance >= (costs.get(key) ?? Infinity)) continue;
        costs.set(key, distance);
        open.push({ x: nx, y: ny, parent: next, distance, score: distance + Math.hypot(x - nx, y - ny) });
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

  const dyed=color=>({color,texture:"fine",lit:true});
  const cloaks={
    harbour:{label:"Harbour",cloth:materials.mantle,coat:materials.armor},
    madder:{label:"Madder",cloth:dyed([155,49,66]),coat:dyed([221,111,105])},
    laurel:{label:"Laurel",cloth:dyed([55,114,74]),coat:dyed([132,182,106])},
    ochre:{label:"Ochre",cloth:dyed([168,100,39]),coat:dyed([227,166,82])},
    violet:{label:"Violet",cloth:dyed([107,70,154]),coat:dyed([180,143,211])}
  };
  const lights={
    tide:{label:"Sea glass",material:materials.beacon},
    honey:{label:"Honey",material:dyed([255,205,90])},
    rose:{label:"Rose",material:dyed([255,141,165])},
    iris:{label:"Iris",material:dyed([187,165,255])}
  };
  const headwear={plume:"Plumed helm",hood:"Pilgrim hood",brim:"Travel hat"};

  function avatar(player, time, moving, pose = {}) {
    const mesh = [];
    const angle = player.angle;
    const step = moving ? Math.sin(time * 14) * .23 : 0;
    const cast = pose.cast ?? 0;
    const dash = pose.dash ?? 0;
    const bob = (moving ? Math.abs(step)*.32 : Math.sin(time*2.2)*.028) - dash*.16;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const pos = (x,y) => [player.x+x*cos-y*sin, player.y+x*sin+y*cos];
    const part = (x,y,z,w,d,h,mat) => box(mesh,...pos(x,y),z+bob,w,d,h,mat,1,angle);
    const form = (x,y,z,rings,mat,stretch=1) =>
      lathe(mesh,...pos(x,y),z+bob,rings,8,mat,angle,stretch);
    const {cloth,coat}=cloaks[player.appearance?.cloak] || cloaks.harbour;
    const light=(lights[player.appearance?.light] || lights.tide).material;
    const hat=player.appearance?.hat;
    for (const side of [-1,1]) {
      const stride = side * step;
      part(side*.20,stride,.07+Math.max(0,stride)*.4,.25,.42,.46,"visor");
      part(side*.20,stride+.12,.23,.24,.22,.23,"silver");
    }
    form(0,-.17-Math.abs(step)*.35,.39,[[0,.59],[.12,.57],[.91,.35],[1.03,.39]],cloth,.68);
    form(0,.06,.53,[[0,.34],[.58,.43],[.83,.35]],coat,.80);
    form(0,.06,.77,[[0,.38],[.11,.39]],"brass",.85);
    part(0,-.48-Math.abs(step)*.35,.70,.10,.08,.62,"silver");
    part(0,-.49-Math.abs(step)*.35,1.04,.32,.09,.075,"brass");
    for (const side of [-1,1]) {
      const arm = side*step*.82 + (side>0 ? cast*.28 : -cast*.11);
      part(side*.46,arm,.77,.18,.24,.45,coat);
      form(side*.42,arm,1.17,[[0,.22],[.12,.24],[.25,.13]],"silver",.86);
    }
    if (hat==="hood") {
      form(0,-.04,1.32,[[0,.46],[.19,.49],[.48,.39],[.73,.27],[.84,.10]],cloth,.90);
      part(0,.287,1.49,.41,.12,.32,"visor");
      part(0,.36,1.66,.29,.025,.048,light);
      form(0,-.29,1.88,[[0,.21],[.18,.19],[.30,.045]],coat,.75);
      part(0,.33,1.28,.19,.10,.18,"brass");
    } else if (hat==="brim") {
      form(0,0,1.38,[[0,.25],[.16,.32],[.48,.28]],"silver",.90);
      part(0,.26,1.55,.47,.12,.17,"visor");
      part(0,.33,1.60,.31,.03,.046,light);
      form(0,-.015,1.78,[[0,.63],[.07,.66],[.11,.46]],cloth,.90);
      form(0,-.035,1.85,[[0,.39],[.22,.34],[.32,.24]],coat,.89);
      form(0,-.035,1.89,[[0,.392],[.07,.38]],"brass",.89);
    } else {
      form(0,0,1.39,[[0,.30],[.16,.37],[.45,.34],[.56,.20]],"silver",.91);
      part(0,.292,1.55,.52,.12,.21,"visor");
      part(0,.361,1.63,.42,.028,.067,light);
      form(0,-.06-step*.22-dash*.19,1.93,[[0,.16],[.16,.21],[.36,.09],[.48,.026]],light,.59);
    }
    const lift = cast*.44;
    const reach = .12+cast*.36-step*.5;
    part(.65,reach,.08+lift,.076,.08,1.62,"brass");
    part(.54,reach,.92+lift,.26,.16,.17,"silver");
    form(.65,reach,1.65+lift,[[0,.11],[.10,.20],[.20,.16]],"brass");
    form(.65,reach,1.82+lift,[[0,.09],[.18,.145],[.43,.015]],light);
    return mesh;
  }

  return {axisX,axisY,slope,rise,routeOn,walking,noise,materials,surface,box,lathe,ringSegment,arch,avatar,cloaks,lights,headwear};
})();
