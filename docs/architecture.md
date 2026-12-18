# How pixDalmatia runs

The HTML loads classic scripts with relative paths. `world.js` supplies the projection axes, mesh primitives and walking rules, and `hero.js` adds the playable character. `dalmatia.js` draws the city architecture. `split.js`, `neighbourhoods.js` and `city-plan.js` build Split. `east-split.js` adds the east Split building types and their district planner, `solin.js` adds Solin, Salona, Klis and the hills north-east of the city, and `details.js` adds courts, car parks, planting, cats and gulls. A full description of every file is in the [codebase map](guide/codebase.md). `zagreb.js` supplies Kaptol. `grgur.js`, `sphinx.js` and `kerum.js` supply the encounters. `combat.js` handles combat, `wardrobe.js` handles the editor, and `game.js` starts the run at `Split.start`.

## Static city and moving figures

The walkable map and object placements always exist. The game builds the picture near the camera. [Measurements and checks](performance.md) describe the costs of startup, staying still, panning and local damage.

On first entry, `bakeWorld` asks the area for `build({stream:true})`. Split emits ground, unusual silhouettes and painted surfaces as faces. Most other objects contribute a bounding box and the original drawing function. The renderer checks any box that might set an outer edge against its actual vertices, so the projection starts at exactly the same pixel. `Scene.pack` keeps the fixed vertices at double precision, stores the recipes in drawing order and indexes both kinds of entry in screen space and sunlight space. It reuses up to 30,000 recently generated faces, with stable IDs for damage even when the vertices have been discarded.

`prepareGround` requests the visible cells and a margin from `Terrain`. An 80 × 64-cell tile covers four 40 × 32 glyph pages. Each occupied tile has one packed glyph and RGB word and one single-precision depth per cell. Empty water needs no pixel arrays. `rasterRegion` uses the original triangle arithmetic and depth order, then shades the winning face once. Panning spreads the next row and column over the frames before they enter the view. Idle callbacks fill one neighbouring tile at a time and stop after one ring. The cache retains 192 tiles by default (7.5 MiB of cell arrays when full), expanding for a larger view or an explicit read. Changing areas drops these tiles, expanded recipes, shadow blocks and screen pictures. The layout and edits survive the trip.

Call `ensureBaked(c0,r0,c1,r1)` immediately before reading a rectangle outside the view, including news photos and the rift. Use `still.ink(c,r)` for the packed word and `still.depthAt(c,r)` for occlusion. These reads never initiate work. The debug checksum reads strips of the map and is expensive.

`Dalmatia.sunShadows` caches up to 256 blocks of 64 × 64 sunlight samples with a one-sample border for interpolation. A collapse changes the scene's face replacements and rubble. `updateShadows` invalidates the affected blocks and looks up possible receivers in the sunlight index. `repaintScene` redraws the affected part of resident tiles. Unloaded tiles see the same edits on first draw. Restart clears edits and discards stale pictures. The original static geometry remains available throughout.

If frames on a high-density screen average over 22 ms, `watchFrameRate` lowers the canvas density in 0.25 steps, down to 1×. When a pan reveals new ground, it can draw a one-pixel-per-cell colour map immediately while assembling visible 40 × 32-cell pages. On an area switch it discards the visible page cache and chart bitmap. Open water is drawn underneath Split’s pages with a repeating field of ripples and glints, and only where some of it shows. Reduced-motion mode holds the glints still.

Each frame advances walking, combat and the camera. `World.avatar`, `Grgur.model` and `Sphinx.model` receive position, rotation and pose. Animated figures and airborne books use smaller depth buffers. The renderer sorts the hero, enemies and books by ground depth and compares each figure glyph against the baked scenery depth at its screen position. The hidden portions of the hero’s silhouette invert the scenery pixels along their edge. The original pose supplies the contour, including in gaps between palm fronds. The same surviving glyphs feed actor picking. The hero’s nameplate stays visible for navigation. The glyph painter assembles shaded letters into a small bitmap shared by the world and portrait rendering paths. Each sleeping statue reuses its rendered pose and picking mask until it wakes.

## Keeping frames cheap

The renderer uses Canvas 2D. Aim to keep game work comfortably inside the 16.7 ms interval of a 60 Hz display.

1. **Never leave the choice of memory to the browser.** Every context is made with `getContext("2d",{willReadFrequently:true})`; the content checker enforces it. Otherwise Firefox moves some canvases to the graphics card and copies them back and forth, which cost over 20 ms a frame on the test machine and does not show in a headless browser.
2. **Never rescale every frame.** Copying a screen-sized picture one pixel for one costs 1–2 ms; rescaling it costs about 7 ms, and a full-screen gradient about 5 ms. So anything kept ready is made at the screen’s own scale and set on whole pixels (`copyKept`), while the camera itself stays exact.
3. **Never repaint what has not changed.**
4. **Keep local work local.** Use a spatial index for a question about one place. The Canadair indexes 600 object footprints at a time, then measures heights along its route. The liner prepares its two sections in small batches as the camera approaches. Traffic checks queue spacing against vehicles on the same loop.
5. **Measure changes.** Use `tests/performance.py` for fresh starts, idle frames and a repeatable drag. Compare rendered pixels and terrain checksums with `tests/render_parity.py`. Compare tile and object rows before and after a layout change.

### What the renderer keeps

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

The expanded map and character editor pause movement. The editor keeps a separate draft and returns focus when closed. On both the scene and map, left-click moves the camera and right-click sends a travel order. Touch still uses taps and drags.

`player-save.js` stores the character and a versioned gameplay checkpoint in IndexedDB. A browser-storage recovery record covers interrupted writes during reload. Respawn restores health and moves the player to a safe checkpoint while keeping their inventory, quest flags and world damage. Land vehicle wrecks have a saved wall-clock replacement deadline, so reopening the game does not restart their 90-second timer.

## Sailing and the wreck

`Sailing.stamp` adds sailing geometry before Split freezes its tile rows. Each port has a walking point on the pier and a mooring in clear water. `Sailing.create` builds a navigation grid with clearance around land and moored hulls. It first tries a straight passage, then uses the existing tile pathfinder to sail around obstacles.

A walkable shore tile facing clear water can serve as a temporary landing. The hull stays within boarding distance and the same transfer is available on return. Aboard, the player position follows the hull. The ship and the emerging octopus share a depth buffer so individual arms can pass in front of the sail and behind the stern. Red Shoal has a 17-tile weather radius. Taking the small sailboat within six tiles of the wreck starts the 5.4-second sinking sequence. The cruise ship uses a wider navigation clearance and checks the length of the frontage and the water alongside before docking. Both vessels retain their own moorings.

## Cruise docking and vessel transfers

`Sailing.create` keeps separate objects for the small boat and the liner. Boarding changes the active vessel and clears the small boat’s course. The renderer draws each visible hull at its own world position. Returning to the offshore transfer berth puts the hero back at the waiting sailboat’s coordinates.

The shoreline survey tries eight orientations at each walkable coastal tile. It samples an eleven-tile frontage, checks the water beside it and requires turning room at the outer approach. A successful docking moves the liner to the inner, shore-parallel position and the hero to the walking tile. Split’s Outer Mole and the berths along Marjan use this same geometry check.

## Hotel Marjan crane

`neighbourhoods.js` places the hotel on Zapadna obala. `Dalmatia.draw` builds the concrete frame and fixed mast. `Dalmatia.craneAt` locates the pivot and `Dalmatia.craneJib` builds the turning arm, counterweights and suspended hook for each rendered pose. The game supplies a fixed animation time when reduced motion is enabled.

`Kerum` shares the stationary thrower logic with Grgur. His chair footprint blocks movement and leaves a sightline to the public waterfront. `Split.projectileModel` dispatches the pršut and book projectiles to their own meshes.

## Brodosplit

`Kastela.shipyard` stamps the quay, the great hall, the crane columns and the entrance north of Poljud. `Works` (`works.js`) holds the yard's rules and models: the production cycle, the crane and its swinging load, the fit test, the mooring lines, the launch and its fireworks, and the seven ship sections. It touches no DOM, so `tools/check-content.cjs` builds the whole ship through the same inputs a player has. `YardView` (`yard-view.js`) draws everything that moves, culled against the baked scenery. `game.js` handles the keys, buttons, camera and prompts. The launched ship is the `great` vessel in `sailing.js`. The public chart point is (34,−98).

## Flight and changing areas

`Kastela.build` stamps the runway and apron as solid surfaces. `Kastela.departures` is the public terminal gate. The painted pad and the clickable **Zagreb departures** sign share that position with the boarding action. `Aviation.pose` moves the departing aircraft from the apron to the runway, then raises its Z position. `RegionalArt.plane` draws that aircraft and the static apron jet. `Aviation.trip` supplies the phase timings and `Aviation.clouds` paints screen-space clouds over the scene.

`beginFlight` pauses movement and blocks scene input until the transition clears. `stepFlight` calls `enterArea` under opaque cloud cover. The switch moves the existing player, reloads the chart and resets transient paths, camera and combat effects. Vehicles and sailing remain attached to Split. Appearance and health travel with the player. The return action at Kaptol uses the same cloud transition to reach the Split terminal. Reduced motion uses a short cloud fade in both directions. Restart cancels a flight and starts back at the Pjaca.

`Zagreb` defines the grid and cathedral geometry in one file. `ground` controls drawn surfaces and `grid` adds solid footprints on top. The map reads the final `rows`, and `World.walking` reads the same `tile` function for movement. The starter area has its own approach sites, room names and backdrop. [Zagreb authoring guide](../templates/split-authoring.md#extending-zagreb)
