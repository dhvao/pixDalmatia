# Recipes

Each recipe is a complete change you can make in one sitting. The code in recipes A, B and C was applied to a copy of the game and passed `node tools/check-content.cjs`. Coordinates are real; if the city changes, print the tiles first and pick a new spot.

Always start from a scratch copy for a first attempt:

```sh
trial="$(mktemp -d)"; cp -R dist tools templates "$trial/"; cd "$trial"
node tools/check-content.cjs        # note the reachable tile count
```

---

## A. Add a landmark building with a map pin (east Split)

Big one-off buildings in east Split are listed in `landmarks` in `dist/east-split.js`. The planner places them first, so the lot must be open ground **before** the planner runs (lawn or paving, no fixtures). Each landmark can carry a forecourt and a site.

1. Print the lot. Visoka has open lawn around (234,−58):

   ```js
   for(let y=-60;y<=-51;y++) console.log(y, Split.rows[y-Split.north].slice(232-Split.west, 246-Split.west));
   ```
2. Add an entry to `landmarks` (after the second `modernChurch` line):

   ```js
   {type:"faculty",x:234,y:-58,w:9,d:5,variant:3,forecourt:[235,-53,7,1],
     site:{name:"Example Hall",title:"Example Hall · Recipe test",approach:[238,-53],bounds:[233,-59,244,-52]}},
   ```

   - `type` is any type `EastSplit.draw` knows (`faculty`, `hospital`, `modernChurch`, `pointTower`, …).
   - `forecourt` is `[x,y,w,d]` painted as square paving `q` in front of the south wall.
   - `approach` is on the forecourt, inside `bounds`, and outside every earlier site's bounds.
3. Run the checker. If the lot was not open, it stops with `EastSplit landmark … was skipped`. Choose another lot.
4. In the game: **Split map** → **Example Hall** → **Walk here**.

## B. Add a road

1. Choose the list that belongs to the area: `Solin.streets` (`solin.js`), `Kastela.streets`, `CityPlan.streets` or `Neighbourhoods.streets`.
2. Add a centre line. This one continues the Majdan road east from its end at (204,−146):

   ```js
   [[204,-146],[212,-150],[222,-150]]
   ```
3. Run the checker. Two things can go wrong:
   - `Blocked carriageway at x,y`: something later in the build painted over the new road. Find what was placed at x,y (`grep -n "x,y" dist/*.js` with the numbers) and move it or guard it with `pave`.
   - The road does not appear on a beach strip (`e`) or water: roads are only stamped over open ground. Change that ground to `g` in a terrain function first.
4. Roads never get traffic by themselves. See recipe F.

## C. Add a small prop type and place it

Small props go in `dist/details.js`.

1. Add the art to the `types` object (inside `Details`):

   ```js
   kiosk:(m,o)=>{
     const cx=o.x+o.w/2, cy=o.y+o.d/2;
     box(m,cx,cy,.05,o.w-.3,o.d-.3,1.5,mat([226,192,74]));          // yellow body
     box(m,cx,cy+(o.d-.3)/2+.01,.6,o.w-.7,.05,.6,mat([79,116,128])); // south window
     box(m,cx,cy+(o.d-.3)/2+.25,1.3,o.w-.1,.5,.08,mat([214,104,62])); // canopy
     box(m,cx,cy,1.55,o.w-.2,o.d-.2,.1,metal);                         // roof
   }
   ```
   Because `types` is exported as `Details.types`, the checker now insists the kiosk is placed at least once.
2. Place it where the ground is open. In `Solin.build`, after the spring bench:

   ```js
   if(open(200,-152,2,2,"qgv")) place("kiosk",200,-152,2,2,"m",0);
   ```
3. Run the checker. `Art type never placed: kiosk` means `open(...)` was false: print the tiles and choose a spot that is `g`, `q` or `v`.

## D. Add a new building type to the east Split planner

1. In `dist/east-split.js`, write `function myType(mesh,o) {...}` next to the other types (see [Buildings](buildings.md#writing-a-building-type-step-by-step)).
2. Add it to `const types={...}`.
3. Add a footprint range to `sizes`: `myType:{w:[6,7],d:[5,6],margin:1},`.
4. Add it to one or more `mixes`, for example `coast:[["familyHouse",6],["newBuild",3],["myType",1]]`. If it is large (a tower or slab), add it to the `large` set inside `pack` so it is placed in the first pass.
5. Add it to `solidTypes` in `tools/check-content.cjs` if it is a building with an `h` footprint.
6. Run the checker; look at the district at 40% zoom to judge the mix.

## E. Change how a district looks

`EastSplit.zone(x,y)` decides which `mixes` entry applies at a position. To make Visoka taller, raise the tower weight: `visoka:[["pointTower",6],["galleryBlock",2],["familyHouse",2]]`. To make it sparser, lower `anchor` in the `pack` call in `plots`. To protect an area from building, add its rectangle to the `avoid` list (`campusCore`, `eastSeam`).

## F. Add a vehicle route

1. Pick a loop of existing or new streets. Every segment must be at least about 6 tiles long, because corners are rounded 2.6 tiles each side.
2. Add to `routes` in `dist/traffic.js` (or `traffic` in `kastela.js`):

   ```js
   {line:[[x1,y1],[x2,y2],[x3,y3],[x4,y4]], vehicle:"car", length:2.12, width:.91, speed:4.4, start:10},
   ```
   The loop closes itself from the last point back to the first and is stamped as a road automatically.
3. Update the fleet list asserted in `tools/check-content.cjs` (`["bus","car","car","delivery","coach","minibus","flatbed"]`) to include the new vehicle in the same order as the routes.
4. Run the checker. `<vehicle> left the road at x,y` means a corner or segment is too tight or something solid sits on the road.

## G. Add a park, square or path

```js
fill(x,y,w,d,"g");                              // lawn
lane([[x1,y1],[x2,y2],[x3,y3]],1,"b");          // earth path, 1 tile wide
place("bench",x,y,2,1,"m"); place("cypress",x,y,1,1,"t",3); place("oleander",x,y,1,1,"t",1);
```

Draw the paths **before** any building in the same area, so the planner builds around them instead of a path cutting through a house (the checker now reports `footprint is walkable` if that happens).

## H. Add water: a pond or a stream

Follow `Solin.build`: keep `r`/`v` tiles as bridges, fill the rest with `~`, and add `bridgeRail` on bridge tiles that touch water. A pond can be an ellipse filled with `~`. Make sure at least one crossing remains so the far side is reachable.

## I. Add an island with a port

In `dist/sailing.js`: add a port `{name, land:{x,y}, water:{x,y}}` to `ports`, an ellipse `{x,y,rx,ry,port}` to `islands`, and in `stamp` a jetty (`fill(...,"j")`) from the shore to the `land` point plus whatever you build on it. The `water` point needs open sea on every side. The checker counts island tiles separately and sails to every port.

## J. Change the flight clouds or the map-edge clouds

- Transition clouds: `Aviation.clouds` in `dist/aviation.js` (colours `#b7d2d9`, `#fffdf3`, `#e8f0ec`, the number of wisps `13`, the drift speed `.24`).
- Timing: `taxiEnd`, `liftOff`, `cloudsIn` and `handoff` in `aviation.js`. Keep `handoff > cloudsIn` so the area swap happens under full cover.
- Clouds beyond the map edge: `cloudPattern()` in `dist/map-clouds.js` (32 puffs on a 480 × 300 repeating tile).

Run `python3 tests/flight.py` after changing timing.

## K. Add a new JavaScript file

1. Create `dist/myfile.js` defining one global: `const MyThing=(()=>{ ... return {...}; })();`
2. Add `<script defer src="myfile.js"></script>` to `dist/index.html` **after** every file it uses and before every file that uses it.
3. Add `"myfile.js"` to the list at the top of `tools/check-content.cjs` in the same position.
4. If it draws types, add `&& !MyThing.draw(mesh,item)` to the dispatch in `Split.build` (`dist/split.js`) and to `artModules` in the checker.

## L. Add an item

1. Open `dist/items.js` and add an entry to `catalog`:

   ```js
   key:{
     name:"Old key",
     description:"Found in the cellars under the palace.",
     icon:[ /* 16 strings of 16 characters; "." is transparent */ ],
     palette:{k:"#c9a24a",d:"#7a5a22"},
     ground(mesh,x,y) { World.box(mesh,x,y,.05,.4,.15,.08,{color:[201,162,74],texture:"fine"}); }
   },
   ```
2. Put it in the world from an encounter's `stepEnemy` or `create` with `helpers.drop("key",{x,y})` on walkable ground (see the Kerum drop in `split.js`).
3. Nothing else is needed for the bag: it lists every catalogued item the hero carries. Run the checker; then walk over the item in the game and press **I**.

## M. Add a boss with an intro card

1. Give the boss's `kind` a `name` and a `catchphrase` (one short funny line).
2. Make sure its encounter turns `dormant` to `false` when it wakes. `Combat.step` then queues the card automatically and `game.js` draws the portrait from the boss's `model(enemy,now)`, so the model must work for a copy of the enemy at `x:0,y:0` (it should build everything relative to `e.x`, `e.y`).
3. Decide how it chases. A thrower can reuse `Combat.stationaryThrower` (give the kind `attack`, `windup`, `recovery` and `speed`, and the enemy an `approach` tile to step down to). A melee boss can copy the `walk` and `stepEnemy` pattern from `jelacic.js`. Do not add a leash that sends it home: bosses chase until one side dies.
4. Add its kind to the area's `encounter.kinds` and its type to `enemyTypes` in `split.js` (or the area file), and a death letter in `endRun` in `game.js` for its attack.
5. Add a checker block like Kerum's: it wakes, `visit.state.intro` is the boss, it throws, it follows a retreating hero, and it can be defeated.
6. In the browser tests, call `skip_intro(page,"Name")` from `tests/browser_input.py` after it wakes.

## N. Add someone who asks for an item

Copy `trenerka.js`: an always-`dormant` figure with `npc:true`, `wants:"itemId"`, a `speech` line set in `stepEnemy`, and a `receive(enemy,item)` in the returned encounter that sets `friendly`. Add it to `enemyTypes` and `kinds` in `split.js`, give its tile an `m` footprint, and open that tile in `sightGrid` so it can see the hero.

## Measure the mesh cost

```js
// Node, from the project root: count the faces of the whole Split mesh.
const fs=require("fs"),vm=require("vm"),ctx=vm.createContext({Math});
const html=fs.readFileSync("dist/index.html","utf8");
for(const f of [...html.matchAll(/src="([^"]+\.js)"/g)].map(m=>m[1]))
  if(!["game.js","combat.js","wardrobe.js","map-clouds.js","aviation.js","jelacic.js","zagreb.js"].includes(f))
    vm.runInContext(fs.readFileSync("dist/"+f,"utf8"),ctx);
console.log(vm.runInContext("Split.build().length",ctx));
```

The whole city should stay near 300,000 faces.

## Update the documented counts

When you add or remove walkable ground, the checker prints a new total. Update it in `README.md`, `docs/maps.md`, and, if the Dyers’ Court example still adds 138 tiles, the total quoted in `templates/split-authoring.md` (base + 138) and the expected count in `templates/split-block-brief.md` (base − 6).

## Troubleshooting

| Checker message | Meaning | What to do |
| --- | --- | --- |
| `Blocked carriageway at x,y` | A road tile was painted over | See [Terrain → Roads](terrain.md#roads); use `pave` or move the object |
| `Isolated city floor at x,y` | Walkable tile not reachable from the Pjaca | Open a gap; or make sure your code runs before `Details.seal` |
| `No route to <site>` | Approach unreachable | Move the approach or open a path |
| `Body clips scenery on route to <site>` | A diagonal squeeze on the way | Widen the gap to two tiles |
| `Expected values to be strictly equal` with two place names | `roomAt(approach)` returns another place | Approach inside an earlier site's bounds, or outside its own |
| `<type> over asphalt at x,y` | Mesh overhangs a road | Keep a lawn tile between the footprint and the verge |
| `<type> footprint is walkable at x,y` | A path or fill cut through a building | Draw paths before buildings, or move the path |
| `Art type never placed: <types>` | A type exists in `types` but no `place` call succeeded | Check the `open`/`clear` guard around its `place` |
| `EastSplit landmark … was skipped` | The landmark's lot was not open | Pick an open lot (print tiles first) |
| `<label> has no visible faces` | All faces culled | Faces point away from the camera: reverse the corner order or use `box` |
| `invalid vertex` | `NaN` in a coordinate | A variable is undefined, usually a misspelled name |
| `unknown texture` | Texture name not in the list | Use one of the textures in [Buildings → Materials](buildings.md#materials) |
| `<vehicle> left the road at x,y` | A route corner leaves the asphalt | Lengthen short segments, soften the angle, or clear the road |
| `Unexpected Split landmark surface at x,y` | A fixed historic tile changed | Undo the change near that tile |
| `patch does not apply` (template checker) | You edited lines a template patch depends on | Regenerate the patch as described in [split-authoring](../../templates/split-authoring.md) |
