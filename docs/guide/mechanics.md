# Game mechanics

How the moving parts work and where to change them. File names are in `dist/`. Function names can be found with `grep -n "function name" dist/file.js`.

## The run and the frame

- New profiles start at the Pjaca (18.5, 24.5). Returning profiles load their checkpoint, and **Respawn** restores health while the current world stays in play.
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
- `route(from,x,y)` is the tile path finder (it uses the same clearance). Clicks and map orders (**Walk here**) use it.
- Solid tiles block walking; `sightGrid` in `split.js` lets statues see over low plinths.

## Combat and encounters

- Spells (`Combat.abilities` in `combat.js`): **Q Attack** (a three-blow chain within 3 tiles: two slashes of 12 damage, then a slam of 30 all round that staggers; `chain` in `combat.js`. Waiting 0.7 s after a blow is ready starts it over), **W Teleport** (teleport instantly to the pointer anywhere in the area, including across the sea to the islands, 5 s; brief invulnerability and foes lose their wind-up), **E Beam** (15 s: the hero floats up, gathers a white ball for 0.85 s and fires for 2 s, 18 damage every 0.2 s to every foe on an 8-tile line, through walls, and 28 to each building, tree or prop it crosses (`battle.onBeam` in `game.js`, `Demolition.chip`), 14 to vehicles; the Arena is spared while the fight is on; the hero is shielded and rooted throughout and the beam follows the pointer, a finger (touch or drag anywhere on the street) or the arrows. Numbers are `beamRules` in `combat.js`, the light is `beam.js`, the arm pose is `pose.beam` in `World.avatar`).
- `Combat.create(player,area)` owns health, projectiles and hits. `cast(id,target)`, `step(dt)`, `enterArea(area,encounter)`.
- Each area provides `encounter.create(area,player,helpers)` returning enemies and a `stepEnemy`. Split combines Grgur (`grgur.js`), the sphinx (`sphinx.js`) and Kerum (`kerum.js`); Zagreb has Ban Jelačić (`jelacic.js`).
- Kinds listed in `Split.encounter.inert` (Grgur and the sphinx) are built and drawn but never wake, attack or show on the map as danger. Remove a kind from the set to bring its fight back; `tools/check-content.cjs` still tests both fights with the set cleared.
- `Combat.stationaryThrower` is the shared logic for a seated or standing figure that wakes, aims at where you were and throws (Grgur's book, Kerum's pršut). A new thrower can reuse it: give it a position, a sight check and a projectile mesh.
- An encounter figure's mesh comes from its `model(enemy,now)`; the static base (plinth, chair) is part of the city mesh.

There are no human crowds in the city. Statues, Kerum and the bosses are encounters; street life is animals (cats, gulls) and vehicles.

### Bosses: waking, the intro card and the chase

- **Every boss shows its name above its head**, all the time while it is alive and on screen. Awake bosses add a six-segment health bar and a warning tag (`!`, `Stomp`, `Charge`) while they wind up. This is `combatLabels` in `game.js`; the label height is the enemy's `labelHeight`.
- **Waking.** Grgur and the sphinx (when not inert) and Kerum wake when the hero comes within about 4 tiles in plain sight. Ban Jelačić wakes from the **Challenge** button (`enemy.challenge:true`, `approach`).
- **Intro card.** In `Combat.step`, the frame an enemy goes from `dormant` to awake it is marked `introduced` and stored in `state.intro`. `game.js` sees it, pauses the whole game (the same early return the character editor uses) and shows `#boss-intro`: a pixel portrait made from the boss's own mesh (`bossPortrait`), its name and its `kind.catchphrase`. **Space**, **Enter**, **Escape** or the button skip it and the fight starts. Reduced motion turns off the pop-in animation.
- **No giving up.** Once awake a boss never goes back to rest: it follows the hero until one of them dies. Grgur and Kerum use `Combat.stationaryThrower`: they step down from the plinth or chair to their `approach` tile (`e.leave` goes 0 → 1; the art uses it to drop Grgur off the plinth and stand Kerum up), then walk into range with the path finder (`kind.speed` tiles per second), wind up and throw at the spot the hero stood on. The sphinx and Ban Jelačić have their own hunt loops without the old leash.

Catchphrases live on each boss's `kind`: `Grgur.kinds.grgur`, `Sphinx.kind`, `Kerum.kind`, `Jelacic.kind`.

### Friendly figures, items and the bag

- **Jure** (`trenerka.js`) is in the Split encounter list so he gets a (green) nameplate and a speech line, but he is always `dormant` and `npc:true`, so spells, targeting and the minimap ignore him and he never fights. He `wants:"cigarette"`.
- **Items.** `Combat` keeps `state.items` (one count per id in `Items.catalog`) and `state.pickups` (items lying in an area). An encounter drops one with `helpers.drop(id,{x,y})`; Split's encounter does this when Kerum dies. Walking within 0.75 tiles picks it up and shows a `+ Name` tag.
- **Giving.** `fight.canGive(enemy)` is true near a dormant, unfriendly figure whose `wants` item the hero carries. The **Give … (F)** button or **F** calls `fight.give`, which takes one item and calls the encounter's `receive(enemy,id)`. Jure turns `friendly`, lights the cigarette and thanks you.
- **Bag.** The **Bag** button in the toolbar (or **I**) opens `#inventory`, which lists every catalogued item with a count above zero, with its pixel icon and description. The badge on the button shows the total.

## The Palace Key and Roman Split

- **The key.** `Items.catalog.palaceKey` is the item. Recover the legendary key from Emperor’s Anchorage in the **What the Sea Kept** quest. Turning it does not use it up.
- **The keyhole.** A solid stone at tile (44, 32), placed in both `split.js` and `roman-split.js`; its position and reach are `Rift.keyhole` and `Rift.reach`. Move all three together.
- **Two maps, one footprint.** `RomanSplit` uses the same tile coordinates as `Split`, so `crossRift` in `game.js` swaps the area under the hero without moving hero or camera. Any spot within reach of the keyhole that is walkable in `Split` must be walkable in `RomanSplit`; the content checker asserts it.
- **The change.** `Rift.enter`: cats gather in modern Split and form Anubis. At the burst beat, the ring spreads from his feet. `game.js` keeps a picture of the old view and shows it outside the ring. Time stands still, the camera is held and controls are inert. `Rift.unlock` glides back to the keyhole and closes the ring, returning the hero to the exact spot they left. With reduced motion both are a short crossfade. A resized screen finishes the change at once.
- **Sealed.** Nothing outside the perimeter is walkable, so walking, Teleport and map travel cannot leave. `canFly`, doors, boats, vehicles and the other modern systems only work in their own areas. Besides the fight's move to Pula, `unlockRealm()` is the one way out, and only the `?debug` button calls it.
- **Beyond the wall.** `Rift.silhouette` cuts a dim copy of the baked modern city once, as the key turns; `Rift.beyond` paints it under the realm with drifting haze.
- **No sound yet.** The game has no audio, so the change and the entrance are visual only.

### The monster and the two statues

Anubis forms from the palace cats and opens with Nine Lives (`devourer.js`, `devourer-fight.js`). `game.js` owns the input lock, the camera and the drawing.

- **Swapping it.** `dist/boss.js` is the only place that names the art and moves modules. A replacement needs `art` (spot, facing, `pose`, `model`, `beats`, the statue helpers, `warnings`, `attacks`, `ground`, `wisps`, grit) and `moves` (`create` → `{state, reset, place, step, pose, threats, exposed}`, and `footprint`). The contract is written at the top of `boss.js`. Travel, camera, gate, Pula and the star machine need no change.
- **Health and targeting.** `encounter.js` holds one target, `bout.proxy`, that attacks and TNT hit. It reads the position from the moves every time. A missed slam doubles damage (`Boss.openingBonus`) until the opening closes.
- **Statues.** Grgur and the sphinx step out of the entrance cinematic into the Roman Split fight. Grgur pursues the hero and throws his book. The sphinx stalks, crouches and pounces. Either can be staggered or defeated through normal combat.
- **Reduced motion.** A short fade to the standing pose: no climb, shakes, camera glide or lightning.

### The move to Pula

At `Boss.crossAt` (30%) no blow carries further, and the fight moves once to the Arena with the same health, hero health and bag.

- **Crossing** (`crossing.js`): a warm glare, the view breaks into shards, the passage through the three rings, then a ring opens on the Arena and the monster drops into it. Skip, Space, Enter and Escape cut it short. With reduced motion it is a fade.
- **Fight.** The view is held on the sand (on a narrow screen it follows the hero within it), zoom is locked and the gate is barred (`Pula.mood.locked`).
- **Victory.** Souls leave it, the gate doors swing open, the view eases back to the player's own zoom and the city is free to walk. There is no flyover.
- **The star machine** (`star-machine.js`) stands on the mole. **F** or **Turn the crank** spins the rings until they align and the glass shows the Peristil. It returns to Roman Split if a fight is still open there, otherwise to modern Split beside the keyhole. Leaving the realm by the debug button ends its fight.
- **Falling** opens the death screen. **Respawn** returns the player to a checkpoint and keeps their progress.
- **Pula can be broken** (below). Boats cannot be sailed there, and vehicles and doors do not work.

### The city of Pula

- **One plan.** `pula-plan.js` holds the geography as data: coast, islets and beaches, the cloud line, the hill, wall and gates, roads, squares, harbour, every object and the Arena's ellipse. Tiles, art, animals and cloud are all read from it, so move a thing there and everything follows. North is −y (up on the map, up and right on screen).
- **Turned and raised things.** An object may carry `angle` (turned about its middle) and `z` (stood on a terrace). `PulaKit.within` applies both to the geometry drawn inside it, so draw Pula art with `PulaKit.box`, `surface` and `lathe`, not `World`'s. `PulaPlan.footprint` gives the tiles a turned object covers.
- **The hill.** `PulaPlan.elevation(x,y)` is the ground height: three terraces of 1.1, joined by the stairs in `hill.stairs`. It lifts figures, marks on the ground, the camera and pointer picking (`floorAt` in `game.js`). The terrace faces are wall tiles except at the stairs. Houses are placed only where the ground under them is level.
- **The camera** sees faces turned to +x and +y, and a wall running towards it (direction about (.63, .78)) is seen edge-on: do not put a gate in such a stretch. Anything up to about 11 tiles up-screen of the Arena wall is hidden behind it.
- **The edge of the world.** `PulaPlan.clearing` outlines the ground in clear air and `PulaPlan.veil(x,y)` says how many tiles into the cloud a point is, over land or sea. `pula-clouds.js` paints mist and billows from it, `pula.js` stops walking a little way in, and anything that moves (boats included) must stay at veil 0. Land carries on under the cloud, so roads and woods can run into it. `area.panBounds` stops the scouting view in the cloud.
- **The water's edge.** `PulaPlan.shores` holds every outline in even steps with an outward direction and a beach width (0 to 1) at each. Shallows, rock, sand and foam are bands between neighbouring points, so they cannot gap. Add a beach by adding `[x,y,radius]` to `beaches`; boulders, trees and tufts keep off it.
- **Boats** are two scenery pieces, a still hull and a stirring sail, that share a `shift(time)`: `scenery.js` glides the finished picture, so the swell is smooth at full frame rate.
- **No people in the city**; the crowd and host in the Arena are the only ones. The only animals are cats, which wander between two points along a path found with `Pula.route`.

### Breaking Pula

- **Everything built or growing is an object** in `Pula.objects` with its own face range, classed by type in `demolition.js`. Only the star machine, the way home, is a landmark. Terraces, stairs, quays, piers and paving are ground and stay.
- **Sections.** The Arena is 16 sectors of seats and 16 of outer wall plus the gate (`PulaArena.objects`); each theatre is four stretches of seats and three of stage. Their floors are drawn with the ground.
- **Turned and raised things** (`angle`, `z`) are measured, cracked and collapsed in a frame of their own by `demolition.js`, then carried back into the world. A new object needs no work for this, only a `kind`.
- **Tiles.** `pula.js` gives each object its `cells`, the tiles that turn to rubble (`x`, walkable). `setTiles` only rewrites blocked tiles, and reopens a sealed pocket the rubble leads into. `restoreTiles` puts everything back.
- **Moving things** (boats, awnings, washing, banners, crane loads, sleeping cats) are not in the baked scene. `PulaLife.blast` breaks them and each may have an `owner` whose fall takes it along, as do crowd, torches, smoke and fountains (`Pula.standing`). A struck boat plays a sinking loop built only when first seen (`lazy` pieces in `scenery.js`). Cats are never hurt: they run.
- **In the fight** TNT breaks the Arena and its crowd goes with their stand, but the hero stays held to the sand. Bolts and the monster's blows do not wear the Arena down.
- **Lasting damage.** A new fight starts when the key is turned again. Roman Split and Pula retain their damaged buildings. `scenery.refresh` redraws the moving layers where a ruin lands. `area.drowns` drops wreckage that would lie on the sea, and `area.tntCrates` are the TNT refills.

### Breaking the palace

- `demolition.js` classes each Roman type by how it falls. `sealWall` is a landmark: it cracks and never falls. TNT uses the normal fuse; an attack that reaches a blocked tile calls `Demolition.chip` through `battle.onWall`.
- `RomanSplit.setTiles` refuses to write on or beyond the outer wall, or on water, so no breach can open the seal.
- `freshRealm()` in `game.js` runs on every entry: `Demolition.clear(RomanSplit)`, `restoreTiles` and a fresh bake. Damage is kept per area, so modern Split is never touched.

## Traffic and the 4×4

- Routes are in `traffic.js` (`routes`) plus `Kastela.traffic` (coach, minibus, flatbed). Each is a **closed loop** of points `line`, a `vehicle` name, `length`, `width`, `speed`, `start` (distance along the loop at load) and optionally `stop` (a bus stop distance).
- Every loop is also stamped as a street, so it gets asphalt automatically.
- Corners are rounded: the path leaves each point 2.6 tiles before it and rejoins 2.6 tiles after, so **every segment must be at least about 6 tiles long**. Vehicles drive 0.42 tiles right of the centre line.
- The checker drives every vehicle for 2,500 steps and asserts each corner of its body stays on `r`. Adding a vehicle means updating the fleet assertion in `tools/check-content.cjs`.
- Moving vehicles hit the player on foot (the run ends). Buses pause at each distance in `stops` (`busLines` in `traffic.js` lists them for the yellow Promet buses; `neighbourhoods.js` puts a shelter at every one). A car at 3 tiles/s or more snaps lamp posts and slender (1×1) trees, which fall away from it, and fells a traffic light, which then stays dark and is ignored by traffic.
- All seven road loops have traffic lights. Moving traffic brakes for red and amber, stops before the signal with clearance for the front bumper, and continues on green when the lane is clear.
- The parked 4×4 (`Traffic.driving(area)`) can drive on any walkable tile where its body fits, by click route or by keys (WASD/arrows) and the on-screen pedals. **F** gets in and out.
- Drag the phone's round stick from anywhere on its pad. Up accelerates, down brakes and then reverses, and the horizontal axis steers. Small horizontal offsets are ignored so the car holds its heading. A sideways drag creeps forward for parking. Release the stick to stop. Steering is gentler at speed, and a mint silhouette marks the occupied car where scenery hides it.
- **Solin Motors** is a service destination on the Split map. Thirteen civilian models are free, including the original five pickup cars, a camper, a delivery van and a flatbed. Dealer cars have individual parking bays and saved ownership. The original cars still wait at their usual pickup spots. Sport ECU, sport tyres, chassis reinforcement and nitrous are paid upgrades using the salvage wallet. Hold **Shift** or the **Boost** button while accelerating to use nitrous, and release it to recharge.
- Regional civilian loops cover Marjan, eastern Split, Solin, Klis, the Kaštela coast, Resnik, Trogir, Seget and Čiovo. Their lane lines and turnarounds are authored in finished-map coordinates so they follow the same roads the player sees.
- Parked civilian vehicles can be driven. Emergency vehicles stay in the traffic fleet. Wrecked land vehicles get a 90-second replacement timer. Replacements use a clear parking space, station bay or route position, and the old wreck disappears. The timer survives a reload. A lost tank returns to the bunker lift.
- Manual throttle and steering take over from click routes. A quick key or pedal press is held until the next simulation frame. Low-speed acceleration and braking into reverse respond more quickly than steady cruising.
- If a turn would clip an obstacle, the car can still roll straight. A car pinned in both directions looks for a pose with room to move. At a stop, **R** or **Recover car** moves it clear even if a tight gap prevents turning.
- Glancing off a corner scrubs some speed. Lamp posts and hydrants break without slowing the car. A broken hydrant sprays water without generating smoke or collision debris.
- **Kampus Garage** services civilian vehicles inside its marked bay. It repairs body damage and applies each car's chosen paint, wheels, stripes and roof rack. The preview uses the same mesh as the car in the world.

To add a vehicle: add a route object to `routes`, give it a `vehicle` that `Traffic.model` can draw (or add a model branch), check every corner fits, and update the fleet assertion.

## How traffic gets round things

Vehicles on loops (`traffic.js`) keep a `distance` along the loop and may leave their lane by `shift`. A wreck, a parked car, an engine at work, a bus at its stop or anything stuck for five seconds is passed on the left when the way is clear. A siren within twelve tiles sends them to the kerb. A vehicle that has closed up on the one ahead eases off, so queues string out again. One stuck for good, out of the hero's sight, is moved to a clear stretch of its loop.

## Sinking ships, TNT in the sea and waves

All four parts live in `demolition.js` (sinking, splash, floating charges), `sailing.js` (`Sailing.waves`, the boats you can take out) and their glue in `game.js` (`detonate`, `waterBlastEffect`, `waterColumn`, `stepWater`, `freeHull`, `abandonShip`).

- **Moored hulls sink.** Every `portLiner`, `portCatamaran`, `ferry` and `boat` whose middle is on water is the `sink` kind (a hull on a slipway or beach is `none`). Hit points come from `toughness.sink`: a small boat or ferry goes with one charge close by, a liner with two at her side. A thrown stick strikes a moored hull (`hullTops` in `game.js`) instead of flying through it and bursts at deck height.
- **How she goes down.** `planSink` hides the whole object and moves it as one rigid body (`sinkFrame`, `sinkMove`): a jolt, a list towards the side the blast came from, a slow settle by the damaged end, a dive, then rest on the bottom. Keys are in `sinkKeys` (time, roll, pitch, share of the final depth); small hulls roll further and go faster. `posed` cuts every face at the waterline (`aboveWater`), so nothing under the sea is ever drawn; `buildLayers` uses it for every collapse. While she sinks there are fires and black smoke on deck that ride the hull down and hiss to steam when the sea takes them (`deckFire`), spray where the water cuts the hull (`sinkSpray`) and three wave rings (`beginSink`).
- **Afterwards.** The ruin is the last frame above the water (a big ship leaves her funnel and mast tips, a small boat nothing), floating debris and lifebelts. `sunkAt` records the spot: bubbles boil up and thin out over a minute (`glyphs`) and an oil slick spreads (`Sailing.waves.slick`). `freeHull` takes the hull's tiles out of `area.mooredHulls`, except under the stub, and rebuilds the boat clearance table (`voyage.refresh`), so boats sail over the wreck.
- **Boats you can take out** (the small boat at Mandrač, the explorer ship built at Škver, the Spinut marina boats and the cruise liner at her berth) take damage from any blast in reach of their hull (`voyage.blast`; the liner's hull counts half, the explorer's far less, see below). One that loses its hull is scuttled where it lies (`scuttle`, `drift`; the existing sinking pose in `boatModel`) and stays sunk after a respawn. If it is the boat under the hero, `abandonShip` puts the hero on the nearest mainland shore (15 damage) and the boat goes down; if the liner sinks while the hero has left her at a quay, the small boat goes back to Mandrač.
- **Local boats** fish, cruise and visit berths at ACI Marina and Zenta. Up to five are underway at once. A hard collision while steering the player’s boat can sink a small vessel and damage the player’s hull.
- **TNT in the sea.** A stick can be thrown onto open water, and also from a boat (**T**, or the TNT button, which stays usable at the helm). It floats, rocking, with its fuse fizzing for `floatFuse` (2 s) and rings spreading round it, then goes off: a pale flash under the surface, a shock ring, a white column of spray that climbs and falls back (`waterColumn`), droplets (`splash`, particle kind `spray`, gone when they land), and foam and swell rings. It damages hulls and boats in reach like any blast but leaves no scorch mark, paints no tiles and calls no police.
- **Waves** (`Sailing.waves`) are never baked: `step` ages them and `draw` paints them on the sea after `Dalmatia.drawSea` and before the terrain pages, so land, quays and moored hulls cover them. They are dashes snapped to the 6×4 cells of the sea pattern: a lit wave face over a dark trough, white for foam. `ring` (swell and foam rings, elliptical for a long hull), `wake` (called each step for the boat at the helm: a V of samples that spread sideways, churn behind the screw, small ripples, a bow wave), `slick`. Counts are capped (36 rings, 150 wake samples, 24 slicks); drawing them costs well under a millisecond a frame.
- **Reduced motion:** a docked ship is replaced by her wreck at once, a sea blast shows a still ring and puff, wave rings show one still ring briefly, and the wake does not spread or churn.

## The explorer's hull, repairs and a replacement

The explorer is built at Škver (`works.js`, drawn by `yard-view.js`) and sailed by `sailing.js` as `voyage.great`. Her hull is a percentage kept to a tenth (`great.hull`).

- **Tough.** She takes a fraction of what sinks a small boat (`greatHarm` in `sailing.js`: blasts 0.12, running onto rocks or a quay 0.15, ramming 0.3), times `great.armour`. Armour is the **Reinforced hull** fitting in the catalogue (`Market.upgrades`, id `armour`: 100%, 75%, 55%, 40% of the damage); `stepExplorer` in `game.js` sets it every frame. Bare, about nine charges against her side sink her; fully armoured, more than twice that. While she is in for repairs (`great.repairing`) nothing touches her and nobody can board her.
- **Marks.** `Works.scarLevels(hull)` gives five spots on each side (`Works.scarSpots`) a level from 0 to 3: soot and a dent, then rust running from it, then a hole with torn steel and a scorched deck above. `Works.scars` draws them on the model (`Sailing.boatModel` adds them for `great.scars`). At sea `YardView` reads the same levels for grey smoke over a torn spot, black smoke and flames over a hole, the bilge pumps throwing water out of the near side once the marks add up, a red strobe at the masthead when the two worst spots are holed, and a lower draft below 40% (`atSea`, `damage`).
- **Berthing.** A right-click or tap on water steers her straight there. One ashore sends her by a safe route to the Škver berth or a quay near that spot (`berthExplorer` in `game.js`, `berthNear` in `sailing.js`); with no route she stays put and says so.
- **Warnings.** Below 40% a plaque (`#hull-warning`) asks for the yard and offers **Sail to Škver**; below 15% it turns red and the screen's edge pulses (`#hull-vignette`). A gauge under the compass (`#helm-hull`) shows the hull at the helm. A notice and a small shake mark each step down (`hullBand`).
- **Repairs.** Moor her at the Škver berth, walk to the crane post and press **F**. `Market.repairQuote` prices it at €4 a percent; a short wallet buys part of it, and a captain with nothing gets a free patch to 30%. `works.startRepair` runs a scripted sequence whose every frame comes from `Works.repairPose(t)`: two tugs tow her from the anchorage into the berth, the mooring lines go on, then for every marked spot the hall sends a plate out on the cart, the crane lifts it, hangs it on the hull and the welders strike it on (bare steel, glowing as it cools), the painters run a spray bar down her side, she sounds her horn with fireworks, and the tugs take her back out. The hull reading climbs plate by plate (`shownHull`). **F** at the post again hurries it to the end. Reduced motion runs it at double speed. While she is under the gantry the ship is drawn before the crane, as a hull being built is.
- **Lost.** If she sinks with the hero aboard, the crew get the hero ashore (`abandonShip`) and she goes down. Every fitting goes with her (`salvage.upgrades` is cleared); the radar and the satellite are kept. At the crane post **Rebuy the explorer** opens the catalogue's hull tab again (`openCatalogue("rebuild")`) for €2,000 (`Market.rebuildPrice`). What the wallet cannot pay is owed (`salvage.debt`) and taken from the next sales (`Market.credit`). The yard's crew then build her by themselves: `works.autopilot` gives the crane the input a driver would, and casts off the lines at the end. The hero may take the crane meanwhile; the crew carry on when they leave it. A destroyed crane is rebuilt with her.

### What finds are worth and what the yard charges

The finds at the sixteen sonar returns are worth about €24,000 at the best counter, the six orbital returns €18,000 more. An everyday find fetches €20–60, a rare one €110–260, a great piece €530–860. A cleared site fills again after five minutes of play with its everyday and rare pieces (`Salvage.tick`, `restockAfter`); the great pieces and the key never come back. Fittings cost from €120 to €3,600 a tier, the satellite €2,800, a full refit about €27,000, so losing the explorer costs most of what the sea holds. `tools/check-content.cjs` keeps these proportions when a price changes.

## Demolition: TNT and crashes

`demolition.js` (global `Demolition`) holds the state and geometry; `game.js` owns the pixels and input.

- **TNT.** `Items.catalog.tnt` is the bag item; `Combat.abilities.tnt` gives it the **T** key and the footer button. A stick is thrown (`throwCharge` in game.js, `Demolition.toss`): **T** or the button arms a throw and draws the flight arc to the mouse pointer (`throwArc`); a click throws there and **T** again cancels. The button arms a throw: a circle shows the 11-tile reach, and a click or tap inside it picks the spot. A tap outside throws nothing and stays armed; the button again cancels. On phones and other touch screens the view steps back while armed so the circle fits (`viewZoomNow`). It flies in an arc and goes off on whatever it strikes (`chargeStrikes`: walls, trees, vehicles, enemies) or where it lands. In the 4×4 a touch on the TNT button arms the same way; a mouse click lobs a stick out behind. The hero starts with 12 (`Demolition.bagSize`). `Demolition.place` still sets down a charge with a five-second fuse; the tests and chaining use it.
- **A blast** (`detonate` in game.js) flashes, shakes the camera by distance, draws a fireball (`blob`; charges going off together grow one fireball instead of stacking), a shock ring, embers, grit in the colour of the ground it went off on and a column of smoke puffs (`Demolition.clouds` with `kind:"smoke"`), hurts the hero (about 50 at the charge, so one charge never kills from full health) and awake bosses, and calls `Demolition.blast`, which adds a permanent scorch mark and damages every object within reach, falling off with the distance to its footprint. A charge where a mark already is deepens and widens that mark instead of adding another, so shading cost stays bounded.
- **Crashes.** `Traffic.driving` reports a bump into solid tiles in `car.bump`. Above 2.5 tiles/s `Demolition.crash` adds damage to the objects on those tiles. Crash damage stops at 80% of an object's hit points, so a crash cracks but never collapses. Hits close together merge into one deeper hit.
- **Cracks and scorch** are drawn by `Demolition.shader(area)`, a modifier on `shade()` applied while game.js re-rasterises a damaged rectangle. Crack levels 1–4 add cracks radiating from each hit (`/ \ | -` glyphs, a lit lip above the main ones from level 3), stress cracks, chipped corners, glass shards in broken windows and, within a tile of a hit, brick courses under knocked-off render or fresh breaks in stone. Each hit has its own random stream, so a new hit that does not change the crack level redraws only the band of the facade its cracks reach (`blast`/`crash` return `windows` as well as `cracked`). On a landmark or a facade more than 9 tiles across, everything a new crack level adds stays within `nearHit` (2.4 tiles) of a hit, so even a level change redraws bands, not a whole fortress; game.js queues each band as its own repaint. Scorch marks are soot in three dithered bands with radial streaks, a ring of light grit past the rim and a crater on the ground; they also darken the foot of walls.
- **Collapse kinds** (`Demolition.kinds`): `pancake` (storeys drop, stepped wall stumps, a heap with the real roof broken into tilted plates on top), `topple` (rotates about the base edge away from the blast and lies where it fell, broken into segments, with a heap at its base; it turns up to about 35° to miss a taller building in its way, flattens lower ones it falls across, is stopped by a taller one it cannot miss and crumples against it, and comes straight down when hemmed in), `sectional` (long blocks and walls fall bay by bay; the standing neighbour shows a torn edge with floor plates and rebar), `tower` (Westgate and Dalmatia Tower: charges ripple up the facade, the top third tips and the shaft sinks into its own dust, leaving the crown on the heap), `shell` (roof caves in, walls stay at broken height round a heap and roof plates), `light` (splinters; the biggest pieces of canopy land whole), `tree` (falls flat across the screen, charred stump and root plate), `prop` (thrown; cars burn out to a charred shell with a bare cabin frame and smoulder), `landmark` (cracks only), `sink` (ships and boats moored in the water; see below) and `none` (scorch only). A tall belfry or stair core on a `pancake` or `shell` building topples on its own. Boss plinths and the airport gate are always `landmark`. An unlisted type gets a kind from its size; add new types to `kinds`.
- **How a collapse is drawn.** `Demolition.plan` clips the object's faces at a cut height: the stump stays baked in, the rest falls, a moment after the blast, and is drawn each frame from `pose` into a small buffer on the world grid (`buildLayers`), depth-tested against the scene. Dust clouds and bricks breaking off round the edge of the building go on top. When it lands, the ruin is baked in: new geometry from the building's main materials (glass and window colours never go into rubble), the falling faces marked `bake` at `pose(collapse,1)` (roof plates, a toppled tower or tree) and the bricks that settled near it, affected sunlight blocks are invalidated (`sample.invalidate` in `Dalmatia.sunShadows`), and the footprint's solid tiles become rubble `x`, which is walkable, drivable and drawn on the map (`area.setTiles`). Debris outside the footprint is visual only; roads, water and tiles still covered by another standing object never change.
- **Glass towers.** The Jadran Business Tower, Dalmatia Tower and Westgate collapse using the façades from their standing models. As the shaft bends, the visible edges come from those faces, and the crown and façade fragments settle into the debris.
- **Persistence.** The scene keeps face replacements, rubble and demolition state. Changes to walkable tiles live in `area.rows`. When you leave, active collapses finish and unexploded charges return to the bag. Travelling to Zagreb drops Split’s terrain pictures. Returning rebuilds them from the saved scene. Respawning keeps the scene, including rubble and damaged buildings.
- **Reduced motion:** no camera shake or flying debris, a short static puff instead of the fireball's motion, and the ruin replaces a building at once. The fuse still runs.
- **Tvrđava Gripe.** `place` in `neighbourhoods.js` keeps only the tiles inside `EastSplit.gripeTrace` solid, plus the two cannons. `Demolition.strikeTop` gives the height a thrown stick clears over each point of the fort: the rampart, a building, a breach or a fallen half. Each wall section and fort item carries `half` (0 west, 1 east of the centre). `planBreach` turns a half whose walls are all down into a mound, and earlier spill and heaps there are tagged `torn` with that half so they are cleared. The mound sinks from the rampart (`slump`), the spill pours out of the wall foot (`spill`), and `Demolition.ruinShape` draws both. The walking grid is flat, so `Demolition.groundHeight` gives the height of the mound or spill, and `drawActor` stands the hero, enemies and pickups on it. A barracks cut in two by a fall gets a cross wall at the cut (`barracks` in `demolition.js`, matching the ranges in `east-split.js`).
- **Lučac and the port.** Damage at any frontage counts toward the whole building at Lučka kapetanija, Turistička palača, OŠ Lučac’s main block, the Dominican church and cloister, Dalmacijavino, the port authority and the passenger terminal. When a building collapses, its footprint opens to walking wherever rubble is clear of other standing objects.
- **Tests.** `tests/demolition.py` (desktop and phone) uses `window.demolition` hooks: `find`, `info`, `place`, `detonateAll`, `blast`, `crash` (optionally at a point), `redraw` (repaint an object's whole rectangle, to compare with a band redraw), `collapse`, `charges`, `collapsing`, `particles`, `rubble`, `cell`, `hash` and `stats` (repaint timings). The checker tests the fuse, chaining, crash caps, a house collapse into rubble, that landmarks never fall, that Tvrđava Gripe (`bastion`) is breached one wall section at a time on any side (two charges each), with what stood behind sliding into the hole and breaking on one more charge, that three breaches in one half bring that whole half down into a mound (then the other half), and that Poljud falls from the blast round both sides.

## Rebuilding crews

Wrecked buildings are put back by up to four excavator-and-truck crews (`construction.js`, hooks in `game.js` `siteHooks`). On a site too big to dig from one stand, a crawler crane lifts the far wreckage in grabs (`grabPlan`). Every grab is planned with somewhere to let it go: the crane picks stands that reach both the patch and the bed of the truck, and rolls on only after the drop. Where no stand reaches both, or no truck got to the site, a skip is set down on open ground beside the crane (`skipNear`) and fills as loads go in; an excavator with no truck loads a skip too. Skips go when the fence goes up. Before the fence, only the player standing on the site holds the crew up ("Stand clear to rebuild"); a parked car left there is towed clear in a puff of dust (`towClear`). A truck back in its bay is always empty, so a crew can always be sent out again. `tests/crews.py` checks all of this.

## Poljud falls like dominoes

Poljud is the one `domino` kind. A charge counts by its distance from the stand, not from the middle of the footprint; two or three close to it bring the whole ring down. `planDomino` cuts the bowl into forty slabs by angle. The slab nearest the blast tips about the radial line at its leading edge, strikes the next, and the wave runs both ways until the two chains meet. `Poljud.section` gives each slab a broken concrete face. The pitch, track, goals and dugouts stay, and the stands become walkable rubble.

## The bunker and the tank

`bunker.js` (global `Bunker`) puts a pair of blast doors in the grass of the meadow below the Kaštela ridge, with a console and two beacons beside them. Press **F** at the console (or **Pull the bunker lever**): the lever drops, the bolts slide back, the doors swing up on their rams and a lift brings the tank up the shaft (`Bunker.step`, phases `sealed`, `unlock`, `opening`, `rising`, `ready`). Once the tank has driven more than 5.5 tiles away the lift goes down and the doors shut for good (`lowering`, `closing`, `spent`). While the doors are open the shaft is drawn by the actor `bunkerSite`, and cells of baked ground over the opening (`overHole`) do not hide it.

The tank is a drive vehicle (`traffic.js`, `tank:true`) that stays `stowed` until the lift is up. It turns on the spot, tops out at 5.2 tiles a second, and takes a tenth of any damage (`armour`). It goes anywhere a person can walk, and also over trees, lamp posts and small props (`Demolition.crushable`), which fall as the hull rolls over them (`stepTank`). Running into a building rams it down (`Demolition.crash` with `ram`): everything except landmarks and fortress walls falls, and a long wall loses the bays nearest the hull. A car it hits is wrecked, and the tank takes no damage. While the hero is inside, blasts and wrecks do not hurt them.

**WASD** and the **arrow keys** drive and turn the tank. The turret follows the pointer, and left-click or right-click aims and fires. **T** and the **Fire** button fire along the current aim. A dashed line and a ring show the landing point, and each shot takes 1.2 seconds to reload.

Every five vehicles or buildings destroyed from the tank (by ramming or by its gun; trees, lamps and small props do not count) scramble the fighter jets (`tankKill`, `AirPatrol.dispatch(area,true)`): three strike runs at the tank, each marked with a circle 3.6 s ahead. A hit is fatal, armour or not (`lethal`), so keep driving.

## Police, fire and ambulance

`emergency.js` (global `Emergency`) holds the state; `game.js` reports events to it and draws it. Only Split has stations.

| What happened | Level | Who comes |
| --- | --- | --- |
| A hard crash, or a charge that brings nothing down | 1 | nobody, unless a small fire starts: then an engine |
| A wrecked vehicle, a cracked roof, a house coming down | 2 | usually a fire and an engine, sometimes an ambulance |
| A tower, a great block or Poljud | 3 | fires for certain, several engines and the ambulances |

Events close together join one incident. The police answer no call-outs: instead, from the first minute and then every one to three minutes, one police car (cars and stations take turns) leaves its bay without lights, drives to three road tiles 20 to 38 tiles from its station and comes home (`PATROL`, `patrol`, `onward`). A car boxed in by the one in front stays and the next car goes.

Routes are found by `search`, an A* over tile *and heading* (eight headings). A vehicle moves one tile at a time, forward or in reverse (reverse costs `BACK` times more), and turns at most an eighth per tile. Every step checks the whole body, padded to the size it is drawn (`PAD`), against the tiles (`fits`, remembered until `Demolition` changes the map) and against vehicles that will not move (parked or working crews, wrecks, empty cars); traffic that is only standing is dear, not forbidden. So a long engine that cannot turn in a lane backs out of it, or backs into its bay. The route is cut into legs where the gear changes; `drive` follows each leg, facing backwards on a reverse leg. Ground units prefer the roads and keep to the right. They steer around traffic or wait, and replan from where they stand when held up. An engine parks within reach of a fire and uses its roof cannon.

`air-response.js` flies the HRT helicopter from the studios beside OŠ Manuš to film a high-rise collapse, the Poljud collapse, or severe structural damage at Spaladium Arena or Stadion pokraj Jadra. Ground engines respond to fires.

At the HRT entrance, press **F** or select **Take HRT helicopter** while it is on the roof. Use **WASD** or the arrows to fly and turn, **R** to climb, and **C** to descend. On mobile, hold **Climb** to lift off, then slide the same finger onto the stick and drag toward where you want to fly. Slide to **Descend** to land or release to hover. Land on open ground or on the HRT pad, then use **Get out of helicopter** or press **F**. A crash can damage the facade where the cabin hit. Tall buildings fracture around that level, then the upper floors tilt and the shaft buckles toward the ground.

### The water bomber

Three Canadair CL-215s wait on the airport apron. One taxis out when an island fire or a wildfire has taken hold; a second or third goes to another fire, or joins a big one. Each scoops water from a wide, clear stretch of open sea (never a harbour, canal or cove), flies over the fire, opens its belly doors and drops water to cool nearby flames. An aircraft makes up to three runs before returning to its stand. It waits while a Zagreb flight is underway.

TNT can ignite damaged trees on Marjan, and wildfires can also start on their own. Fire spreads through nearby woodland, with at most ten wildfire patches active at once. The Marjan fire engine tackles patches within reach of roads and open ground.

### Wrecked crews

Emergency vehicles carry the same `condition` as traffic, so a charge, a crash or a tank shell can wreck them, at the station or on a job. A wrecked unit (`knockOut`) drops its incident and its fire, turns its lights off and stays where it is as a smoking wreck; dispatch picks only parked or returning units, so another crew is sent if one is free.

### Fires

What burns depends on what was hit. A wreck spills fuel along its body (low flames, black smoke, soon spent). A cracked building catches at the roof. A collapse starts at the side the charge was on and breaks out unevenly in the wreckage; Poljud burns hardest at the seat of the blast with ragged pockets round the ring. A charge on grass can start a grass fire. Each fire is an irregular bed of tongues that lean with `WIND`. Left alone, rubble and grass fires creep downwind into more of the same, a limited number of times, and never over a road or water. A doused fire leaves glowing, steaming embers for a while. Fire smoke goes into `Demolition.clouds`; flames and jets are glyphs from `Emergency.glyphs`.

## The Telegrin flag, the saucer and the black hole

Walk within 4.2 tiles of the tricolour on the summit mast at Telegrin (tile −51,7 on the Marjan ridge) and an event runs once per game. `dist/blackhole.js` (global `BlackHole`) owns the clock, the rules and all the art; `game.js` is only glue: `stepBlackHole` steps it, `consume` hands it swallowed objects to the demolition code, and the draw calls sit in `paint()`.

| Seconds | Phase | What happens |
| --- | --- | --- |
| waiting | `idle` | A violet beacon over the flag (short light column, rings swelling to the trigger distance), a ping on the chart and a line of text. |
| 0–2 | `arrive` | A saucer drops out of the sky; thunder and the view drifts up towards it (`look`). |
| 2–3.4 | `drop` | It hangs east of the flag, scans it, throws a ball at the mast and flies off (gone at 5.4 s). |
| 3.4–8.4 | `fuse` | The ball lands, floats up and shakes. A glyph countdown hangs above it; the danger ring shows the farthest reach. |
| 8.4–10.2 | `grow` | The singularity opens. The horizon grows to 16 tiles, far faster than the hero walks, so the escape is the countdown. |
| 10.2–10.5 | `hold` | Full size, shaking. |
| 10.5–10.9 | `collapse` | The horizon pinches shut. |
| 10.9 on | `after` | A short shockwave (over by 11.4 s), then a crater of ash, magma cracks, rubble, embers and scattered fires. |

- **The hero.** Within nine tiles of the horizon gravity pulls them in (`pull`, up to 1.6 tiles a second, so running still works). A hero the horizon reaches is caught: they spiral to the middle (`capture`), are hidden when they arrive, the whole event plays out, and they die when the blast is over, 3 s after the countdown (`doomed`). A hero outside at the end got away. No orders are accepted once caught.
- **Objects.** `targets` lists every object inside the circle by distance. At ignition `hideTargets` takes them all out of the baked scene at once, with one shadow update; they stay on screen until the crater blocks are redrawn under the void. `step` hands them over as `orders` and `consume` throws a few bits and turns the footprint to rubble (rock and landmarks stay solid). Nothing topples: animating a hundred collapses made the event stutter.
- **Land and water.** The black void is clipped to land runs built once (`runsOf`, `pathOf`). Water inside the horizon is drawn as a maelstrom (`drawSea`: dark violet, spiral foam, ripples running in, the rim carried across it) and the last shockwave runs out over it.
- **The crater.** `shader` wraps the demolition shader. Blocks of 10×10 tiles are redrawn (`repaintCrater`) once the horizon is well past them, so it happens unseen under the void; the rest is redrawn a few blocks a frame from `hold` on.
- **Tuning** lives at the top of the file: `rMax`, `trigger`, `time`, `hover`. The checker requires the hole to be over 3 s after the countdown and the walk out of the circle to take less than `fuse − 0.5` seconds.
- **Reduced motion** holds the view still, drops the shake and strobing flashes, and keeps the same timeline.

## News and fighter patrols

Open **News** beside **Bag**, or press **N**, to read the latest newspaper and browse earlier editions. The game pauses while the paper is open. Front pages use photographs of the baked game scene, including the saucer and crater for the Telegrin edition. A special edition covers the loss of Poljud or a high-rise. Every five player-destroyed buildings also make the news. A special edition covers the milestone when the two stories land together.

Player-caused editions bring a two-plane fighter patrol. Each plane makes two passes. Every pass marks one fixed point on the ground and gives the player 3.6 seconds to leave before impact. Impacts can damage buildings and leave a crater. Alien events and patrol damage have their own coverage and do not trigger patrols.

## Sailing

All in `sailing.js`.

- `ports`: `{name, land:{x,y}, water:{x,y}}` — where you stand to board and where the boat waits.
- `islands`: ellipses `{x,y,rx,ry,port}` stamped by `Sailing.stamp` with a wavy coast. Island tiles are not reachable from the Pjaca; the checker flood-fills them from their port instead.
- `berths`: where the cruise liner waits and where the small boat (`tender`) meets it.
- `wreck`: the storm at Red Shoal. Inside 6 tiles the octopus sinks the small boat. The liner is safe.
- `Sailing.create(area)` builds the navigation grid from sea tiles (`~`) minus moored hulls (`boat`, `ferry`, `seaRock` objects), with a clearance mask so hulls do not scrape land. Courses try a straight line first, then the tile path finder.
- Any walkable shore tile beside clear water can be a temporary landing (**Go ashore**). The liner docks only where it finds an 11-tile frontage and turning room (`Dock cruise ship`), as at Split's Outer Mole.

To add a sailing destination: add an island ellipse and a port with a jetty (`j`) whose `water` point has open water on every side, then run the checker (it reports island and mainland tile counts separately). Rivers count as water too; keep them narrow so boats do not wander inland.

## Flight and clouds

- `Kastela.departures` is the boarding point at Split Airport; `Zagreb` has the return point at Kaptol.
- `beginFlight()` in `game.js` pauses walking. `Aviation.trip(outbound,reduced)` returns the timeline: taxi until 2.67 s, lift-off at 4.25 s, clouds start at 4.51 s, area swap (`handoff`) at 5.62 s. `Aviation.pose(time)` gives the jet's position, heading and height; `RegionalArt.plane` draws it.
- `stepFlight(dt)` calls `enterArea` while the screen is fully covered (`Aviation.cover` returns 1). The return trip and reduced motion use a short fade.
- `Aviation.clouds(ctx,width,height,flight)` paints the screen-space clouds of the transition: a pale fill plus 13 soft radial wisps that drift sideways.
- `MapClouds.draw` is different: it paints a drifting cloud layer **outside the edge of the map** so the world does not end in a hard line. A cached mask curves the corners and varies how far the cloud spills across each edge. An area can set the inward feather with `cloudFeather` and push the whole cloudy boundary outward with `cloudMargin`, as a number for every edge or `{west,north,east,south}` for individual edges. Zagreb uses a north margin and draws grass beyond the map edge there, so the cloud fade falls behind the Kaptol frontage.

To change the look of the transition clouds, edit the colours and wisp count in `Aviation.clouds`. For the map-edge texture, edit `cloudPattern()`. For the shape of the cloud front, edit `makeMask()` in `map-clouds.js`. To change timing, edit the constants at the top of `aviation.js` and keep `handoff` after `cloudsIn` so the swap is hidden.

## Map, chart and HUD

- The corner chart follows the player until you pan or select a distant destination. Opening **Split map** enlarges the chart and exposes zoom controls and the destination list. The chart keeps its center and zoom when resized and uses a terrain cache built from `mapColors`.
- The destination list comes from the current area's `sites`. Choosing one and **Walk here** routes to its `approach`.
- The heading shows `roomAt(camera.x,camera.y).name` and the tile coordinates.
- Clicking or tapping the expanded map drops a waypoint (`waypointRoute`, `MapWaypoint` in `map-waypoint.js`). It is a coral pin with a slow pulse; on the corner chart a coral arrow on the edge points to it when it is out of view. The route is drawn from where you are now, the panel shows the tiles left, and the pin clears itself with a notice once you arrive (2 tiles on foot, 3 in a car).

## Character and wardrobe

- `World.avatar(player,time,moving,pose)` in `hero.js` builds the hero mesh. `World.looks` lists every choice (field, label, options) and `World.presets` the ready-made looks. The editor builds its buttons from these lists, so a new option needs only its entry and its shapes.
- `Wardrobe.mount` runs the editor; the appearance is saved under the browser storage key `pixDalmatia.character.v1`.
- See [Character notes](../characters.md). A new body goes in `dist/wanderer.js` and its option in `World.looks` (`figure`).

## Moving scenery

The Hotel Marjan crane shows the pattern for animated buildings: the static part is in the baked city mesh (`hotelMarjan`), `Dalmatia.craneAt` finds the pivot, and `Dalmatia.craneJib(pivot,time)` builds the moving arm each frame, depth-tested against the city. Reduced motion passes a fixed time.
