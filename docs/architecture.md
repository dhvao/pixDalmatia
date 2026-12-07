# How Split runs

The HTML loads classic scripts with relative paths. `world.js` supplies the projection axes, mesh primitives, avatar and pathfinding. `dalmatia.js` draws the city architecture. `grgur.js` and `sphinx.js` supply the two monument encounters and their actor meshes. `split.js` builds the city plan. `combat.js` handles combat, `wardrobe.js` handles the editor, and `game.js` starts the run at `Split.start`.

## Static city and moving figures

`Split.build()` emits the ground, city margins and the mesh for each placed object. At startup `bakeWorld` projects the terrain, samples directional shadows and writes depth, glyph and colour buffers. When a pan reveals new ground, the renderer can draw a one-pixel-per-cell colour map immediately. It spends about two milliseconds per frame assembling visible 40 × 32-cell pages from cached letter stamps. Recent pages stay in memory for the trip back. Restart reuses the static terrain. Open water is drawn underneath those pages with a repeating field of ripples and glints. Its position follows the world coordinates during panning and zooming. Reduced-motion mode holds the glints still.

Each frame advances walking, combat and the camera. `World.avatar`, `Grgur.model` and `Sphinx.model` receive position, rotation and pose. Animated figures and airborne books use smaller depth buffers. The renderer sorts the hero, enemies and books by ground depth and compares each figure glyph against the baked scenery depth at its screen position. The hidden portions of the hero’s silhouette invert the scenery pixels along their edge. The original pose supplies the contour, including in gaps between palm fronds. The same surviving glyphs feed actor picking. The hero’s nameplate stays visible for navigation. The glyph painter assembles shaded letters into a small bitmap shared by the world and portrait rendering paths. Each sleeping statue reuses its rendered pose and picking mask until it wakes.

## Map and controls

Integer cells govern collision. Continuous positions describe the hero and projectiles. World height is Z. Clicks unproject onto the ground and `floorNear` allows a small tolerance around walkable edges. The hero occupies a 0.48-tile square at the feet. `Split.standingPoint` adjusts edge clicks just enough to fit within the chosen cell. `Split.canTravel` sweeps that footprint along each proposed segment. Direct walking, connections to the pathfinder’s route, and Veilstep use this check. Adjacent tile centres from the pathfinder provide clearance even in a one-tile passage. Both low plinths block walking. The separate sight grid lets statues see across them and projectiles clear them. The expanded map offers public approach tiles from `Split.sites`.

The outer streets in `neighbourhoods.js` use the same three loops as the vehicles in `traffic.js`. Each vehicle follows rounded corners. Collision checks sample its oriented body against the player’s movement through the frame. The bus waits at its Spinut stop once per circuit.

The parked 4×4 shares the traffic renderer. Manual controls integrate acceleration and heading. Selected roads use the tile pathfinder with turning clearance and a test for clear shortcuts. Each driven step checks the oriented body against scenery and moving vehicles. The parked-car map pin resolves to a walkable door position.

The expanded map and character editor pause simulation. The editor keeps a separate draft and returns focus when closed. A saved appearance lives on the player and in browser storage. Restart resets the encounter and position while keeping the appearance.

## Sailing and the wreck

`Sailing.stamp` lays down the island shores, jetties and Hvar harbour before Split freezes its tile rows. Each port has a walking point on the pier and a mooring in clear water. `Sailing.create` builds a navigation grid with clearance around land and moored hulls. It first tries a straight passage, then uses the existing tile pathfinder to sail around obstacles.

A walkable shore tile facing clear water can serve as a temporary landing. The hull stays within boarding distance and the same transfer is available on return. Aboard, the player position follows the hull. The ship and the emerging octopus share a depth buffer so individual arms can pass in front of the sail and behind the stern. Red Shoal has a 17-tile weather radius. Taking the small sailboat within six tiles of the wreck starts the 5.4-second sinking sequence. The cruise ship uses a wider navigation clearance and checks the length of the frontage and the water alongside before docking. Both vessels retain their own moorings. Restart returns them to Split.

## Cruise docking and vessel transfers

`Sailing.create` keeps separate objects for the small boat and the liner. Boarding changes the active vessel and clears the small boat’s course. The renderer draws each visible hull at its own world position. Returning to the offshore transfer berth puts the hero back at the waiting sailboat’s coordinates.

The shoreline survey tries eight orientations at each walkable coastal tile. It samples an eleven-tile frontage, checks the water beside it and requires turning room at the outer approach. A successful docking moves the liner to the inner, shore-parallel position and the hero to the walking tile. Hvar’s quay and Split’s Outer Mole use this same geometry check.

## Hotel Marjan crane

`neighbourhoods.js` places the hotel on Zapadna obala. `Dalmatia.draw` builds the concrete frame and fixed mast. `Dalmatia.craneAt` locates the pivot and `Dalmatia.craneJib` builds the turning arm, counterweights and suspended hook for each rendered pose. The game supplies a fixed animation time when reduced motion is enabled.
