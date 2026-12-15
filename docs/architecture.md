# How pixDalmatia runs

The HTML loads classic scripts with relative paths. `world.js` supplies the projection axes, mesh primitives and walking rules, and `hero.js` adds the playable character. `dalmatia.js` draws the city architecture. `split.js`, `neighbourhoods.js` and `city-plan.js` build Split. `east-split.js` adds the east Split building types and their district planner, `solin.js` adds Solin, Salona, Klis and the hills north-east of the city, and `details.js` adds courts, car parks, planting, cats and gulls. A full description of every file is in the [codebase map](guide/codebase.md). `zagreb.js` supplies Kaptol. `grgur.js`, `sphinx.js` and `kerum.js` supply the encounters. `combat.js` handles combat, `wardrobe.js` handles the editor, and `game.js` starts the run at `Split.start`.

## Static city and moving figures

Each area’s `build()` emits the ground and mesh for its placed objects. `bakeWorld` projects the terrain, samples directional shadows and writes depth, glyph and colour buffers. The renderer caches the baked terrain for each visited area.

Rasterising all of Split takes more than ten seconds, so the bake is progressive. `planBake` divides the buffer into chunks of 4 × 4 terrain pages and lists the faces that reach each one, from the cell boxes in the packed scene. The area's own face objects are not kept: a chunk is rasterised from the packed arrays (`bakeFace`), so the mesh is garbage as soon as `packScene` has read it. That halves the memory of a fresh start. `prepareGround` bakes the chunks in view, plus a page around them, before drawing. The remaining chunks are baked nearest-first, and only with time to spare. `bakeSpare` gives the bake what is left of a 16.7 ms frame after painting, less three milliseconds, never more than eight; idle callbacks add more, and a timed-out idle callback takes one millisecond. A frame that is already full bakes nothing. Each chunk is drawn by `rasterRegion`: it keeps the winning face and point for every cell and shades each cell once at the end, instead of shading cells that a later face covers. The depth test, the arithmetic and the single-precision depths are those of `triangle`, and the result is the same bit for bit as a single full raster.

Code that reads or rewrites cells outside the view bakes just the rectangle it needs with `ensureBaked(c0,r0,c1,r1)`. Do not call `finishBake` for this: on today's map it bakes about 2,000 chunks and takes ten to fifteen seconds. Repaints (`repaintScene`), blasts, news photos and the rift silhouette ask for their own rectangle. `updateShadows`, Restart and the collapse layers need no baking at all: a chunk baked later comes from the original faces and the current shadow field, which differ from the original only inside the cells a repaint already redraws. `repaintScene` finds its faces through the chunk lists (`facesReaching`) and not by scanning every face. `finishBake` is left for the test hooks that checksum the whole buffer. `tests/ground.py` and the blast checks in `tests/demolition.py` cover the repainted picture.

If frames on a high-density screen average over 22 ms, `watchFrameRate` lowers the canvas density in 0.25 steps, never below 1×; the bake no longer excuses slow frames, because it takes only what a frame has to spare. When a pan reveals new ground, it can draw a one-pixel-per-cell colour map immediately while assembling visible 40 × 32-cell pages. On an area switch it discards the visible page cache and chart bitmap. Open water is drawn underneath Split’s pages with a repeating field of ripples and glints, and only where some of it shows. Reduced-motion mode holds the glints still.

Each frame advances walking, combat and the camera. `World.avatar`, `Grgur.model` and `Sphinx.model` receive position, rotation and pose. Animated figures and airborne books use smaller depth buffers. The renderer sorts the hero, enemies and books by ground depth and compares each figure glyph against the baked scenery depth at its screen position. The hidden portions of the hero’s silhouette invert the scenery pixels along their edge. The original pose supplies the contour, including in gaps between palm fronds. The same surviving glyphs feed actor picking. The hero’s nameplate stays visible for navigation. The glyph painter assembles shaded letters into a small bitmap shared by the world and portrait rendering paths. Each sleeping statue reuses its rendered pose and picking mask until it wakes.

## Keeping frames cheap

The game draws on 2D canvases in main memory, on the processor. Three rules keep a frame inside its 16 ms, and new drawing should follow them.

1. **Never leave the choice of memory to the browser.** Every context is made with `getContext("2d",{willReadFrequently:true})`; the content checker enforces it. Otherwise Firefox moves some canvases to the graphics card and copies them back and forth, which cost over 20 ms a frame on the test machine and does not show in a headless browser.
2. **Never rescale every frame.** Copying a screen-sized picture one pixel for one costs 1–2 ms; rescaling it costs about 7 ms, and a full-screen gradient about 5 ms. So anything kept ready is made at the screen’s own scale and set on whole pixels (`copyKept`), while the camera itself stays exact.
3. **Never repaint what has not changed.**
4. **Never do work for the whole map in one frame, or one event.** The map is 1,475 × 630 tiles and its baked grid about 99 million cells. A loop over every object or every face belongs in a slice (see how `Canadair.scanHeights` reads heights from the packed mesh, 600 objects a frame, and does not measure each object's materials and cracks as `Demolition.statsOf` does), and a question about one place must use an index (the chunk lists, `occupancyOf`, `PulaKit.lineNear`), not a scan.
5. **Measure with a profile, not by feel.** In Chromium, `Profiler.start` over the Playwright CDP session shows the bake, long tasks and garbage collection plainly. Compare the baked buffer's checksum before and after any change to the raster, and the tile and object rows before and after any change to a plan.

What this looks like:

- **The ground** (`ground.js`). Terrain pages, Pula’s cloud bank, the darkening round the Arena, the palace’s warm tint and the monster’s finished cracks are painted once into a picture a margin wider than the screen. Each frame copies the part in view; travel paints only the newly reached strips. `groundChanged` repaints cells that were baked, broken or built. A change to the whole picture must be part of `view.key` in `drawGround`, and a new area must call `forgetGround`.
- **Sea and backdrop** are drawn only on pages with an uncovered cell (`seaPath`); `area.seaHidden` marks cells that something else covers.
- **The evening tint** over Pula is a CSS layer (`#dusk`), not canvas work.
- **Moving scenery** (`scenery.js`) is refitted to the screen once the zoom settles, leaving out empty stretches.
- **The monster** is rasterised on one frame and painted on the next, 14–20 times a second, and slides with the monster in between. Its cost therefore does not land on every frame, whatever model `boss.js` names. Waking statues are redrawn 12 times a second.

`tests/ground.py` checks that the kept ground matches one painted from scratch after travel, zooming and demolition. A headless run shows the script’s share of a frame but not the browser’s choice of memory, so measure frame rates in a visible window too.

## Messages and the HUD

The page has three places for words and buttons, styled in `hud.css`. New features should use them and not pin something of their own to a corner.

- **`.hud-top`** holds everything that is read: the boss health bar, one notice (`#objective-text`) and the job cards. `updateHud` in `game.js` picks the single notice from a list in priority order, and each entry carries a kind (`danger`, `warn`, `safe`, `hint`, `story`, `travel`, `aim`, `win`, `quest`) and a heading that set its colour and mark.
- **`.hud-actions`** holds everything that is pressed: boarding, doors, the key, the crank and so on. Buttons stack there, so two can be offered at once. Labels carry no key hint; `hud.css` draws the key cap and hides it on touch screens.
- **World labels** go through `plate()` in `combatLabels`. Plates are placed together, clear of each other and of the hero’s name plate. Signs that are page elements use `signFoot` to stay clear of the notices.

A button whose ability is recovering shows a sweep driven by the `--wait` property. The **News** button stays disabled until the first edition exists.

## Map and controls

Integer cells govern collision. Continuous positions describe the hero and projectiles. World height is Z. Clicks unproject onto the ground and `floorNear` allows a small tolerance around walkable edges. The hero occupies a 0.48-tile square at the feet. `World.walking` supplies each area’s `standingPoint` and `canTravel`. These adjust edge clicks and sweep the foot profile along each proposed segment. Direct walking, connections to the pathfinder’s route, and Veilstep use this check. Adjacent tile centres from the pathfinder provide clearance even in a one-tile passage. Both monument plinths block walking. The separate sight grid lets statues see across them and projectiles clear them. The expanded map offers public approach tiles from the current area’s `sites`. It uses a cached terrain chart and the same map transform to draw streets, pins and travel routes and to resolve taps.

The streets in `neighbourhoods.js` stamp the road loops used by `traffic.js`, including the coach, minibus and flatbed routes in `kastela.js`. Each vehicle follows rounded corners. Collision checks sample its oriented body against the player’s movement through the frame. Buses pause at their designated stops.

The parked 4×4 shares the traffic renderer. Manual controls integrate acceleration and heading. All flat walking surfaces can support the 4×4 where its body fits. Click routes check the oriented body along straight legs and look for clearance at turn points. Each driven step checks the same footprint against scenery and moving vehicles. The parked-car map pin resolves to a walkable door position.

The expanded map and character editor pause simulation. The editor keeps a separate draft and returns focus when closed. A saved appearance lives on the player and in browser storage. Restart resets the encounter and position while keeping the appearance.

## Sailing and the wreck

`Sailing.stamp` lays down the island shores, jetties and Hvar harbour before Split freezes its tile rows. Each port has a walking point on the pier and a mooring in clear water. `Sailing.create` builds a navigation grid with clearance around land and moored hulls. It first tries a straight passage, then uses the existing tile pathfinder to sail around obstacles.

A walkable shore tile facing clear water can serve as a temporary landing. The hull stays within boarding distance and the same transfer is available on return. Aboard, the player position follows the hull. The ship and the emerging octopus share a depth buffer so individual arms can pass in front of the sail and behind the stern. Red Shoal has a 17-tile weather radius. Taking the small sailboat within six tiles of the wreck starts the 5.4-second sinking sequence. The cruise ship uses a wider navigation clearance and checks the length of the frontage and the water alongside before docking. Both vessels retain their own moorings. Restart returns them to Split.

## Cruise docking and vessel transfers

`Sailing.create` keeps separate objects for the small boat and the liner. Boarding changes the active vessel and clears the small boat’s course. The renderer draws each visible hull at its own world position. Returning to the offshore transfer berth puts the hero back at the waiting sailboat’s coordinates.

The shoreline survey tries eight orientations at each walkable coastal tile. It samples an eleven-tile frontage, checks the water beside it and requires turning room at the outer approach. A successful docking moves the liner to the inner, shore-parallel position and the hero to the walking tile. Hvar’s quay and Split’s Outer Mole use this same geometry check.

## Hotel Marjan crane

`neighbourhoods.js` places the hotel on Zapadna obala. `Dalmatia.draw` builds the concrete frame and fixed mast. `Dalmatia.craneAt` locates the pivot and `Dalmatia.craneJib` builds the turning arm, counterweights and suspended hook for each rendered pose. The game supplies a fixed animation time when reduced motion is enabled.

`Kerum` shares the stationary thrower logic with Grgur. His chair footprint blocks movement and leaves a sightline to the public waterfront. `Split.projectileModel` dispatches the pršut and book projectiles to their own meshes.

## Brodosplit

`Kastela.shipyard` stamps the quay, the great hall, the crane columns and the entrance north of Poljud. `Works` (`works.js`) holds the yard's rules and models: the production cycle, the crane and its swinging load, the fit test, the mooring lines, the launch and its fireworks, and the seven ship sections. It touches no DOM, so `tools/check-content.cjs` builds the whole ship through the same inputs a player has. `YardView` (`yard-view.js`) draws everything that moves, culled against the baked scenery. `game.js` handles the keys, buttons, camera and prompts. The launched ship is the `great` vessel in `sailing.js`. The public chart point is (34,−98).

## Flight and changing areas

`Kastela.build` stamps the runway and apron as solid surfaces. `Kastela.departures` is the public terminal gate. The painted pad and the clickable **Zagreb departures** sign share that position with the boarding action. `Aviation.pose` moves the departing aircraft from the apron to the runway, then raises its Z position. `RegionalArt.plane` draws that aircraft and the static apron jet. `Aviation.trip` supplies the phase timings and `Aviation.clouds` paints screen-space clouds over the scene.

`beginFlight` pauses movement and blocks scene input until the transition clears. `stepFlight` calls `enterArea` under opaque cloud cover. The switch moves the existing player, reloads the chart and resets transient paths, camera and combat effects. Vehicles and sailing remain attached to Split. Appearance and health travel with the player. The return action at Kaptol uses the same cloud transition to reach the Split terminal. Reduced motion uses a short cloud fade in both directions. Restart cancels a flight and starts back at the Pjaca.

`Zagreb` defines the grid and cathedral geometry in one file. `ground` controls drawn surfaces and `grid` adds solid footprints on top. The map reads the final `rows`, and `World.walking` reads the same `tile` function for movement. The starter area has its own approach sites, room names and backdrop. [Zagreb authoring guide](../templates/split-authoring.md#extending-zagreb)
