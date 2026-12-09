# Game mechanics

How the moving parts work and where to change them. File names are in `dist/`. Function names can be found with `grep -n "function name" dist/file.js`.

## The run and the frame

- `game.js` starts with `enterArea(Split,Split.start)` at the bottom of the file. New games and **Restart** (`reset()`) begin at the Pjaca (18.5, 24.5).
- `tick(stamp)` runs every animation frame: simulation (`move`, `pursue`, combat `step`, traffic, sailing, driving, flight), camera `follow()`, then `paint()` and the HUD.
- The expanded map and the character editor pause the simulation.
- Reduced motion (`prefers-reduced-motion`) holds sea glints, the Hotel Marjan crane and the flight camera still and shortens the flight transition.

## Areas

An **area** is an object like `Split` or `Zagreb` with: `width height west north rows tile walkable canTravel standingPoint route roomAt start sites mapColors build encounter sightGrid theme mapName regionName objective`. `enterArea(next,arrival)` swaps the area, moves the existing player, resets the camera, paths and combat effects, and rebakes the terrain. To add a third area, copy the shape of `zagreb.js` (it is self-contained) and give `game.js` a way to enter it (see how flights call `enterArea`).

## Camera and zoom

- `camera` in `game.js` follows the hero when locked; edge-scrolling, middle-drag or touch-drag unlock it. **Space** locks it again.
- `project(x,y,z)` turns world coordinates into screen coordinates; `unproject` does the reverse for clicks. The axes are `World.axisX`, `World.axisY`, `World.slope`, `World.rise`.
- Zoom: 40%–110% on desktop (mouse wheel), 20%–110% on phones (the − and + buttons). Limits are in `changeCameraZoom`.

## Walking and collision

- The hero's feet are a 0.48 × 0.48 square (`halfWidth=.24` in `World.walking`).
- `canTravel(from,to)` sweeps that square along a straight segment and fails if any tile it touches is not walkable. A one-tile lane is wide enough; a diagonal squeeze between two solid corners is not.
- `standingPoint(point)` nudges a click that lands near a wall so both boots fit.
- `route(from,x,y)` is the tile path finder (it uses the same clearance). Clicks, map orders (**Walk here**) and Veilstep use it.
- Solid tiles block walking; `sightGrid` in `split.js` lets statues see over low plinths.

## Combat and encounters

- Spells (`Combat.abilities` in `combat.js`): **Q Starbolt** (ranged, 1 s cooldown), **W Ember Nova** (area stun, 4.5 s), **E Veilstep** (dash and evade, 3.5 s).
- `Combat.create(player,area)` owns health, projectiles and hits. `cast(id,target)`, `step(dt)`, `enterArea(area,encounter)`.
- Each area provides `encounter.create(area,player,helpers)` returning enemies and a `stepEnemy`. Split combines Grgur (`grgur.js`), the sphinx (`sphinx.js`) and Kerum (`kerum.js`); Zagreb has Ban Jelačić (`jelacic.js`).
- `Combat.stationaryThrower` is the shared logic for a seated or standing figure that wakes, aims at where you were and throws (Grgur's book, Kerum's pršut). A new thrower can reuse it: give it a position, a sight check and a projectile mesh.
- An encounter figure's mesh comes from its `model(enemy,now)`; the static base (plinth, chair) is part of the city mesh.

There are no human crowds in the city. Statues, Kerum and the bosses are encounters; street life is animals (cats, gulls) and vehicles.

### Bosses: waking, the intro card and the chase

- **Every boss shows its name above its head**, all the time while it is alive and on screen. Awake bosses add a six-segment health bar and a warning tag (`!`, `Stomp`, `Charge`) while they wind up. This is `combatLabels` in `game.js`; the label height is the enemy's `labelHeight`.
- **Waking.** Grgur, Kerum and the sphinx wake when the hero comes within about 4 tiles in plain sight. Ban Jelačić wakes from the **Challenge** button (`enemy.challenge:true`, `approach`).
- **Intro card.** In `Combat.step`, the frame an enemy goes from `dormant` to awake it is marked `introduced` and stored in `state.intro`. `game.js` sees it, pauses the whole game (the same early return the character editor uses) and shows `#boss-intro`: a pixel portrait made from the boss's own mesh (`bossPortrait`), its name and its `kind.catchphrase`. **Space**, **Enter**, **Escape** or the button skip it and the fight starts. Reduced motion turns off the pop-in animation.
- **No giving up.** Once awake a boss never goes back to rest: it follows the hero until one of them dies. Only **Restart** (or a fresh visit after restart) puts it back. Grgur and Kerum use `Combat.stationaryThrower`: they step down from the plinth or chair to their `approach` tile (`e.leave` goes 0 → 1; the art uses it to drop Grgur off the plinth and stand Kerum up), then walk into range with the path finder (`kind.speed` tiles per second), wind up and throw at the spot the hero stood on. The sphinx and Ban Jelačić have their own hunt loops without the old leash.

Catchphrases live on each boss's `kind`: `Grgur.kinds.grgur`, `Sphinx.kind`, `Kerum.kind`, `Jelacic.kind`.

### Friendly figures, items and the bag

- **Jure Trenerka** (`trenerka.js`) is in the Split encounter list so he gets a (green) nameplate and a speech line, but he is always `dormant` and `npc:true`, so spells, targeting and the minimap ignore him and he never fights. He `wants:"cigarette"`.
- **Items.** `Combat` keeps `state.items` (one count per id in `Items.catalog`, reset on Restart) and `state.pickups` (items lying in an area). An encounter drops one with `helpers.drop(id,{x,y})`; Split's encounter does this when Kerum dies. Walking within 0.75 tiles picks it up and shows a `+ Name` tag.
- **Giving.** `fight.canGive(enemy)` is true near a dormant, unfriendly figure whose `wants` item the hero carries. The **Give … (F)** button or **F** calls `fight.give`, which takes one item and calls the encounter's `receive(enemy,id)`. Jure turns `friendly`, lights the cigarette and thanks you.
- **Bag.** The **Bag** button in the toolbar (or **I**) opens `#inventory`, which lists every catalogued item with a count above zero, with its pixel icon and description. The badge on the button shows the total.

## Traffic and the 4×4

- Routes are in `traffic.js` (`routes`) plus `Kastela.traffic` (coach, minibus, flatbed). Each is a **closed loop** of points `line`, a `vehicle` name, `length`, `width`, `speed`, `start` (distance along the loop at load) and optionally `stop` (a bus stop distance).
- Every loop is also stamped as a street, so it gets asphalt automatically.
- Corners are rounded: the path leaves each point 2.6 tiles before it and rejoins 2.6 tiles after, so **every segment must be at least about 6 tiles long**. Vehicles drive 0.42 tiles right of the centre line.
- The checker drives every vehicle for 2,500 steps and asserts each corner of its body stays on `r`. It also asserts the exact fleet list (`bus, car, car, delivery, coach, minibus, flatbed`); adding a vehicle means updating that line in `tools/check-content.cjs`.
- Moving vehicles hit the player on foot (the run ends). Buses pause at `stop`.
- The parked 4×4 (`Traffic.driving(area)`) can drive on any walkable tile where its body fits, by click route or by keys (WASD/arrows) and the on-screen pedals. **F** gets in and out.

To add a vehicle: add a route object to `routes`, give it a `vehicle` that `Traffic.model` can draw (or add a model branch), check every corner fits, and update the fleet assertion.

## Demolition: TNT and crashes

`demolition.js` (global `Demolition`) holds the state and geometry; `game.js` owns the pixels and input.

- **TNT.** `Items.catalog.tnt` is the bag item; `Combat.abilities.tnt` gives it the **T** key and the footer button (game.js `placeCharge` handles it, `Combat.cast` does not). The hero starts with 12 (`Demolition.bagSize`), and the bag never holds more. A charge (`Demolition.place`) burns for `fuseTime` (5 s) with sparks and a countdown; a charge inside another blast's `radius` (3.5 tiles) follows it a moment later. In the 4×4 the skill bar is hidden, so the drive controls carry their own TNT button (`#drive-tnt`), which drops the charge behind the car like **T**. The crates from `Demolition.depots(area)` (Brodosplit and the Sv. Kajo cement works) refill the bag to 12.
- **A blast** (`detonate` in game.js) flashes, shakes the camera by distance, draws a fireball (`blob`; charges going off together grow one fireball instead of stacking), a shock ring, embers, grit in the colour of the ground it went off on and a column of smoke puffs (`Demolition.clouds` with `kind:"smoke"`), hurts the hero (about 50 at the charge, so one charge never kills from full health) and awake bosses, and calls `Demolition.blast`, which adds a permanent scorch mark and damages every object within reach, falling off with the distance to its footprint. A charge where a mark already is deepens and widens that mark instead of adding another, so shading cost stays bounded.
- **Crashes.** `Traffic.driving` reports a bump into solid tiles in `car.bump`. Above 2.5 tiles/s `Demolition.crash` adds damage to the objects on those tiles. Crash damage stops at 80% of an object's hit points, so a crash cracks but never collapses. Hits close together merge into one deeper hit.
- **Cracks and scorch** are drawn by `Demolition.shader(area)`, a modifier on `shade()` applied while game.js re-rasterises a damaged rectangle. Crack levels 1–4 add cracks radiating from each hit (`/ \ | -` glyphs, a lit lip above the main ones from level 3), stress cracks, chipped corners, glass shards in broken windows and, within a tile of a hit, brick courses under knocked-off render or fresh breaks in stone. Each hit has its own random stream, so a new hit that does not change the crack level redraws only the band of the facade its cracks reach (`blast`/`crash` return `windows` as well as `cracked`). On a landmark or a facade more than 9 tiles across, everything a new crack level adds stays within `nearHit` (2.4 tiles) of a hit, so even a level change redraws bands, not a whole fortress; game.js queues each band as its own repaint. Scorch marks are soot in three dithered bands with radial streaks, a ring of light grit past the rim and a crater on the ground; they also darken the foot of walls.
- **Collapse kinds** (`Demolition.kinds`): `pancake` (storeys drop, stepped wall stumps, a heap with the real roof broken into tilted plates on top), `topple` (rotates about the base edge away from the blast and lies where it fell, broken into segments, with a heap at its base; it turns up to about 35° to miss a taller building in its way, flattens lower ones it falls across, is stopped by a taller one it cannot miss and crumples against it, and comes straight down when hemmed in), `sectional` (long blocks and walls fall bay by bay; the standing neighbour shows a torn edge with floor plates and rebar), `shell` (roof caves in, walls stay at broken height round a heap and roof plates), `light` (splinters; the biggest pieces of canopy land whole), `tree` (falls flat across the screen, charred stump and root plate), `prop` (thrown; cars burn out to a charred shell with a bare cabin frame and smoulder), `landmark` (cracks only) and `none` (scorch only). A tall belfry or stair core on a `pancake` or `shell` building topples on its own. Boss plinths and the airport gate are always `landmark`. An unlisted type gets a kind from its size; add new types to `kinds`.
- **How a collapse is drawn.** `Demolition.plan` clips the object's faces at a cut height: the stump stays baked in, the rest falls, a moment after the blast, and is drawn each frame from `pose` into a small buffer on the world grid (`buildLayers`), depth-tested against the scene. Dust clouds and bricks breaking off round the edge of the building go on top. When it lands, the ruin is baked in: new geometry from the building's main materials (glass and window colours never go into rubble), the falling faces marked `bake` at `pose(collapse,1)` (roof plates, a toppled tower or tree) and the bricks that settled near it, its sun shadow is recomputed (`sample.redo` in `Dalmatia.sunShadows`), and the footprint's solid tiles become rubble `x`, which is walkable, drivable and drawn on the map (`area.setTiles`). Debris outside the footprint is visual only; roads, water and tiles still covered by another standing object never change.
- **Persistence.** Damage lives in the cached bake and in `area.rows`, so it survives flying to Zagreb and back (collapses in progress finish at once and unexploded charges return to the bag when you leave). **Restart** calls `area.restoreTiles()`, `Demolition.reset()` and redraws every damaged rectangle from the original mesh, so the scene matches the first bake exactly.
- **Reduced motion:** no camera shake or flying debris, a short static puff instead of the fireball's motion, and the ruin replaces a building at once. The fuse still runs.
- **Tests.** `tests/demolition.py` (desktop and phone) uses `window.demolition` hooks: `find`, `info`, `place`, `detonateAll`, `blast`, `crash` (optionally at a point), `redraw` (repaint an object's whole rectangle, to compare with a band redraw), `collapse`, `charges`, `collapsing`, `particles`, `rubble`, `cell`, `hash` and `stats` (repaint timings). The checker tests the fuse, chaining, crash caps, a house collapse into rubble and that landmarks never fall.

## Sailing

All in `sailing.js`.

- `ports`: `{name, land:{x,y}, water:{x,y}}` — where you stand to board and where the boat waits.
- `islands`: ellipses `{x,y,rx,ry,port}` stamped by `Sailing.stamp` with a wavy coast. Island tiles are not reachable from the Pjaca; the checker flood-fills them from their port instead.
- `berths`: where the cruise liner waits and where the small boat (`tender`) meets it.
- `wreck`: the storm at Red Shoal. Inside 6 tiles the octopus sinks the small boat. The liner is safe.
- `Sailing.create(area)` builds the navigation grid from sea tiles (`~`) minus moored hulls (`boat`, `ferry`, `seaRock` objects), with a clearance mask so hulls do not scrape land. Courses try a straight line first, then the tile path finder.
- Any walkable shore tile beside clear water can be a temporary landing (**Go ashore**). The liner docks only where it finds an 11-tile frontage and turning room (`Dock cruise ship`), for example Hvar quay and Split's Outer Mole.

To add a sailing destination: add an island ellipse and a port with a jetty (`j`) whose `water` point has open water on every side, then run the checker (it reports island and mainland tile counts separately). Rivers count as water too; keep them narrow so boats do not wander inland.

## Flight and clouds

- `Kastela.departures` is the boarding point at Split Airport; `Zagreb` has the return point at Kaptol.
- `beginFlight()` in `game.js` pauses walking. `Aviation.trip(outbound,reduced)` returns the timeline: taxi until 2.67 s, lift-off at 4.25 s, clouds start at 4.51 s, area swap (`handoff`) at 5.62 s. `Aviation.pose(time)` gives the jet's position, heading and height; `RegionalArt.plane` draws it.
- `stepFlight(dt)` calls `enterArea` while the screen is fully covered (`Aviation.cover` returns 1). The return trip and reduced motion use a short fade.
- `Aviation.clouds(ctx,width,height,flight)` paints the screen-space clouds of the transition: a pale fill plus 13 soft radial wisps that drift sideways.
- `MapClouds.draw` is different: it paints a drifting cloud layer **outside the edge of the map** so the world does not end in a hard line. It cuts the finite ground out of the layer with a feathered mask (`feather` 4 tiles on Split). An area can override the inward feather with `cloudFeather` and push the whole cloudy boundary outward with `cloudMargin`, as a number for every edge or `{west,north,east,south}` for individual edges. Zagreb uses a north margin and draws grass beyond the map edge there, so the cloud fade falls behind the Kaptol frontage.

To change the look of the transition clouds, edit the colours and wisp count in `Aviation.clouds`. To change the map-edge clouds, edit `cloudPattern()` in `map-clouds.js`. To change timing, edit the constants at the top of `aviation.js` and keep `handoff` after `cloudsIn` so the swap is hidden.

## Map, chart and HUD

- The small minimap and the expanded **Split map** (`drawMinimap`) draw one pixel per tile from `mapColors`, then pins for sites. `chartScales` are the zoom steps of the expanded chart.
- The destination list comes from the current area's `sites`. Choosing one and **Walk here** routes to its `approach`.
- The heading shows `roomAt(camera.x,camera.y).name` and the tile coordinates.
- **Old Town detail** covers x 0–83, y 0–57.

## Character and wardrobe

- `World.avatar(player,time,moving,pose)` builds the hero mesh; catalogs `World.headwear`, `World.cloaks`, `World.lights`.
- `Wardrobe.mount` runs the editor; the appearance is saved under the browser storage key `pixDalmatia.character.v1`.
- See [Character notes](../characters.md) and `templates/player-brass-courier.patch` for adding a selectable body.

## Moving scenery

The Hotel Marjan crane shows the pattern for animated buildings: the static part is in the baked city mesh (`hotelMarjan`), `Dalmatia.craneAt` finds the pivot, and `Dalmatia.craneJib(pivot,time)` builds the moving arm each frame, depth-tested against the city. Reduced motion passes a fixed time.
