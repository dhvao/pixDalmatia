# Codebase map

Everything that runs is in `dist/`. Each file defines one global object. The list below is in load order (`dist/index.html`). A file may only use globals from files above it.

| Order | File | Global | Owns | Main exports |
| --- | --- | --- | --- | --- |
| 1 | `world.js` | `World` | Projection constants, mesh primitives, noise, walking and route finding | `axisX axisY slope rise`, `box lathe surface ringSegment arch`, `noise`, `walking`, `routeOn`, `materials` |
| 1c | `wanderer.js` | extends `World` | The Shadow and Veil Wanderer bodies (loaded after `hero.js`) | `wanderer`, `wandererPalette` |
| 1b | `hero.js` | extends `World` | The playable character: every choice the editor offers, the ready-made looks and the model (loaded straight after `world.js`) | `avatar`, `looks`, `presets`, `headTop`, `cloaks lights metals` |
| 1b | `items.js` | `Items` | **The item catalog**: every carryable item's name, description, pixel icon and ground model. The bag, pickups and the give action read it | `catalog`, `ids`, `empty`, `drawIcon`, `groundModel`, `name` |
| 1c | `starting-kit.js` | `StartingKit` | Optional starting items for new profiles | `items`, `grant` |
| 2 | `dalmatia.js` | `Dalmatia` | The architecture kit for the old town and most of Split: houses, palace, churches, Poljud, campus, Split 3, street furniture, ground texture and sea | `ground`, `hinterland`, `draw(mesh,o)`, `drawSea`, `sunShadows`, `craneAt`, `craneJib` |
| 3 | `grgur.js` | `Grgur` | Grgur Ninski statue encounter (book thrower) | `kinds`, `create`, `model`, `projectile` |
| 4 | `sphinx.js` | `Sphinx` | Peristil sphinx encounter (pouncing cat) | `kind`, `create`, `model` |
| 5 | `kerum.js` | `Kerum` | Seated thrower at Hotel Marjan | `kind`, `create`, `chair`, `model`, `projectile` |
| Archived | `hvar.js` | `Hvar` | Inactive terrain and art for Hvar (coast, hills, five ports, towns, landmarks such as the cathedral and campanile, Fortica, Tvrdalj, the Stari Grad windmill, the Sućuraj lighthouse), the Pakleni islands and Vis | `stamp`, `draw`, `ports`, `sites`, `contains`, `DY` |
| 5c | `canadair.js` | `Canadair` | The water bomber: its state machine, scoop lanes, drop physics, model and spray | `unit`, `step`, `model`, `glyphs`, `reset` |
| 6 | `sailing.js` | `Sailing` | Ports, cruise berths, wreck, boat navigation and docking, ship and octopus meshes, boats damaged or scuttled by TNT (`create` → `blast`, `abandon`, `drift`, `refresh`), and the transient waves on the sea (`waves`: rings, wakes, oil slicks) | `ports`, `berths`, `wreck`, `stamp`, `create`, `vessel`, `liner`, `distance`, `portForLand`, `waves` |
| 7 | `kastela.js` | `Kastela` | The whole north shore of the bay: the seven castle towns, contour streets of houses with gardens and cars, homesteads and fields, Divulje, the airport (moved west, `shift`), Vranjic half-island (`vranjic`, built on the finished map), Škver ground plan, Salona amphitheatre, coach/minibus routes | `villages`, `sites`, `streets`, `traffic`, `terrain`, `build`, `district`, `departures`, `runway`, `departureJet`, `brodosplit` |
| 7a | `kastela-art.js` | `KastelaArt` | Art for Kaštela: stone houses, villas, flats, churches, castles, towers, farm buildings, tractors, gardens, orchards, pylons and the airport's hangars, hotel, fire station, light aircraft | `draw(mesh,o)`, `types`, `kinds` (merged into the demolition tables) |
| 8 | `regional-art.js` | `RegionalArt` | Art for the airport, plane, Kaštela castles, shipyard cranes, kiosks, Salona arena; small touch-up props | `draw(mesh,o)` (returns true if handled), `touchups`, `plane` |
| 9 | `details.js` | `Details` | Street life: cats, gulls, bins, scooters, cypress, oleander, agave, courts, car parks, playgrounds, stone walls; pocket sealing | `draw`, `amenities`, `scatter`, `seal`, `types` |
| 10 | `east-split.js` | `EastSplit` | East Split building types (tall slabs and white blocks, towers, slabs, terraces, blocks, family houses, new builds, church, hospital, faculty), Tvrđava Gripe on its hill, and the district planner | `draw`, `plots`, `pack`, `sites`, `landmarks`, `zone`, `eastSeam`, `types` |
| 10c | `bacvice.js` | `Bacvice` | Bačvice to Zenta: the beach, bathers and picigin, bathers inside every other beach's buoy line (`shoreBathers`, placed by `placeShoreBathers` from `split.js`), the bathing pavilion, the red house and neighbouring buildings, Hotel Park and its pool, the rocks between the coves (`coastRocks`), Tenis centar Firule (`clayCourt`, `centreCourt`, `tennisClub`), tamarisks and shore detail; placed in `neighbourhoods.js` and `city-plan.js` | `draw`, `types`, `placeShoreBathers` |
| 10d | `brodarica.js` | `Brodarica` | The Joker mall, the coloured blocks beside it and the two Westgate towers; placed in `neighbourhoods.js` | `draw`, `types` |
| 10e | `gaje-bulata.js` | `GajeBulata` | The HNK theatre and the buildings round Trg Gaje Bulata and down to Marmontova 3; placed in `split.js` | `draw`, `types` |
| 10f | `marmontova.js` | `Marmontova` | The fronts, paving and lamps of Marmontova, the villas north of Đardin and Vila Plevna on Livanjska; placed in `split.js` and `neighbourhoods.js` | `draw`, `types` |
| 10g | `runover.js` | `RunOver` | Boats running swimmers over and the red water they leave; swimmers come from `bacvice.js` (Bačvice, Ovčice and every beach with a buoy line), drawing is wired in `game.js` | `create` |
| 10h | `port.js` | `PortSplit` | The Dalmacijavino ruin, port authority building and coach station; placed in `split.js` and `neighbourhoods.js` | `draw`, `types` |
| 1b | `stretch.js` | `Stretch` | Widens Kaštela Bay: moves everything north of the cut, in grid, objects and traffic loops | `cut`, `by`, `y`, `back`, `line`, `world` |
| 10i | `poljud.js` | `Poljud` | Stadion Poljud's art, ground zones and broken cross-section | `draw`, `zone`, `section`, `oval`, `rim`, `track` |
| 14a | `priko.js` | `Priko` | The Solin neighbourhood on the rows the wider bay opened: streets, lanes, mill stream, houses, church, chapel, mills, gardens and the link road | `build`, `draw`, `types` |
| 14c | `graffiti.js` | `Graffiti` | Spray-can names and doodles on some ordinary buildings, only where a wall is clear and in view | `paint`, `walls` |
| 14b | `stations.js` | `Stations` | The police station and four fire stations (one outside Trogir, stamped late): art, lots and parking bays | `stations`, `stamp`, `draw` |
| 14c | `roadway.js` | `Roadway` | Smooth carriageways, kerbs, verges, lane paint and dirt lanes; paints the road tiles under them | `lay`, `track`, `erase`, `finish` |
| 14c | `brodotrogir.js` | `Brodotrogir` | The shipyard on Čiovo's western tip: ground, sheds, hangars, cranes, slipways, moorings | `build`, `draw`, `kinds`, `sites` |
| 14c | `rebuild.js`, `site-art.js` | `Rebuild`, `SiteArt` | Which faces of a rebuilding show at each stage; fence, scaffold, cranes, material stacks and fireworks | `plan`, `showing`, `layout`, `towerCrane` |
| 14c | `trogir-plan.js`, `trogir.js`, `trogir-land.js` | `TrogirPlan`, `Trogir`, `TrogirLand` | The satellite-traced Trogir island town, canal, bridges, riva, shipyard, mainland suburb and fields | `build`, `sweep`, `seal`, `sights`, `sites` |
| 14d | `trogir-art.js`, `trogir-sights.js`, `trogir-heritage.js`, `trogir-sea.js`, `trogir-farm.js`, `ciovo-art.js` | `TrogirArt`, `TrogirSights`, `TrogirHeritage`, `TrogirSea`, `TrogirFarm`, `CiovoArt` | Art for Trogir houses, landmarks, boats, bridges, farms and Čiovo beach life | `draw`, `types`, `kinds` |
| 14e | `ciovo-towns.js`, `solin-more.js`, `trogir-life.js` | `CiovoTowns`, `SolinMore`, `TrogirLife` | Čiovo villages and marinas, the Klis foothill houses, and the moving people, boats, gulls and flags of Trogir | `build`, `actors` |
| 14f | `orbital-3d.js` | `Orbital3D` | The Resnik-1 flight after liftoff: a small software 3D renderer (perspective camera, z-buffered dithered triangles, outlines, sprites, a ray-cast planet that wears the Split map) and the timeline of the climb, separations and satellite deployment | `paint`, `render`, `setup`, `telemetry`, `events`, `T0` |
| 14c | `emergency.js` | `Emergency` | Call-outs: incidents, fires, routes over the roads, crews, water jets and flames | `report`, `step`, `glyphs`, `model`, `units`, `fires`, `reset` |
| 10b | `koteks.js` | `Koteks` | Koteks (the Gripe sports hall with its folded roof, the stepped commercial terraces with the KOTEKS sign, the round pavilion, the football pitch), the Hajduk-crest apartment slab, its darker twin and the balconied block, east of Tvrđava Gripe across the avenue; placed in `neighbourhoods.js` after Gripe | `draw`, `types` |
| 11b | `trenerka.js` | `Trenerka` | Jure, the friendly man in a tracksuit by the Gospin otok church who asks for a cigarette (not a boss) | `kind`, `lines`, `create`, `model` |
| 11c | `bunker.js` | `Bunker` | The blast-door bunker in the meadow below Kaštela, its opening sequence and the tank model (the tank drives through `traffic.js`) | `build`, `draw`, `sites`, `create`, `reset`, `step`, `open`, `model`, `lights`, `tankModel`, `spec`, `bay` |
| 11 | `solin.js` | `Solin` | Solin: land north-east of Split, the Jadro river and Gospin otok, Salona ruins, Vranjic, cement works, stadium, Jadro spring, aqueduct, Klis | `terrain`, `streets`, `build`, `draw`, `district`, `sites`, `types`, `jadro` |
| 12 | `traffic.js` | `Traffic` | Moving vehicles on looped routes, collisions with the player, the drivable 4×4 | `lines`, `create`, `model`, `driving` |
| 13 | `city-plan.js` | `CityPlan` | Old-town landmarks outside the palace, coast walk and beaches, Kampus, Split 3, Mertojak; calls the east planner | `sites`, `streets`, `build` |
| 14 | `neighbourhoods.js` | `Neighbourhoods` | Coastline of the peninsula, Marjan, Poljud, Spinut, Lovret, Brodarica, Kopilica, Bačvice; the road stamper; calls CityPlan, Kastela and Solin | `sites`, `streets`, `build`, `district` |
| 14d | `lucac.js` | Lučac, the Dominican church and cloister, Pazar, Zagrebačka, Radunica, OŠ Lučac, the Jadran tower and the Riva harbour buildings and pier | `stamp`, `draw`, `sites`, `types` |
| 14b | `ciovo.js` | `Ciovo` | Satellite-traced Trogir and Čiovo coast, bridges, roads, woodland and settlement sites | `build`, `district`, `sites` |
| 15 | `split.js` | `Split` | The Split area: grid, `fill`/`place`/`terrace`, the old town and palace, the build order, site list, `roomAt`, walkability, the mesh build | `width height west north rows tile walkable canTravel standingPoint route roomAt start sites mapColors build ...` |
| 16 | `jelacic.js` | `Jelacic` | Ban Jelačić mounted boss in Zagreb | `create`, `model`, ... |
| 17 | `zagreb.js` | `Zagreb` | The Zagreb area (Kaptol, Dolac, the square, trams) in one file | same shape as `Split` |
| 17b | `roman-split.js` | `RomanSplit` | Roman Split, the sealed palace realm on modern Split's tile coordinates: grid, courts and lanes, its own art, sites and perimeter. Loads after `house.js` | same shape as `Split`, plus `perimeter`, `braziers`, `sealed` |
| 17c | `market.js` | `Market` | What each find is worth, the two dealers and what they pay, the explorer upgrades and their prices, the yard's bills (repairs, a replacement explorer, money owed and paid back from sales), and the pixel euro notes and coins. |
| 17c1 | `works.js`, `yard-view.js` | `Works`, `YardView` | The Škver yard: the hall, crane and the explorer built section by section; the explorer's damage marks (`scars`), repair plates (`patches`) and the scripted repair (`repairPose`); the crew's autopilot that builds a replacement. `YardView` draws all of it, the tugs, and the smoke, fire and pumps of a damaged explorer at sea. |
| 17d | `market-art.js`, `market-ui.js` | `MarketArt`, `MarketUI` | Baba Ana's and Mirko's figures and portraits, and the sale dialogue they share (tray, offer, notes). |
| 17e | `auction.js` | `Auction` | The inside of Vila Plevna: Mirko's auction house, on its own small map like `House`. |
| 17c | `rift.js` | `Rift` | The keyhole (position and reach), the enter and unlock timelines and everything they paint: amber ring, light in the paving joints, silhouettes and haze, perimeter seal, brazier glow | `keyhole`, `near`, `enter`, `unlock`, `step`, `radius`, `ring`, `joints`, `silhouette`, `beyond`, `seal`, `warmth`, `frame` |
| 17d | `devourer.js` | `Devourer` | The monster now in the realm (a placeholder): a round, furry, ghost-shaped cat beast. Spot, entrance timeline, model and poses, the two waking statues, attack warnings and effects, grit | `spot`, `beats`, `pose`, `model`, `statues`, `stepStatues`, `ground`, `warnings`, `attacks` |
| 17e | `devourer-fight.js` | `DevourerFight` | Its walking and attacks: the telegraphed slam (with an opening when it misses), beam, soul rain and vortex. No drawing | `rules`, `create`, `footprint` |
| 17f | `boss.js` | `Boss` | **The swappable monster slot**: name, health, the share at which the fight moves to Pula, and which art and moves modules it uses | `name maxHp crossAt openingBonus hitRadius art moves` |
| 17g | `encounter.js` | `Encounter` | The fight's health and stage (`realm` → `arena`), the one-time 30% stop, and the single target `combat.js` hits. Knows nothing of the monster's looks or attacks | `create` |
| 17g1 | `pula-kit.js` | `PulaKit` | Geometry for Pula: shapes that can be turned and raised as a whole, and flat coasts, roads and sheets | `within box surface lathe sheet ribbon walk soft inside ragged` |
| 17h | `pula-plan.js` | `PulaPlan` | Ancient Pula's geography as data: coast and islets, the terraced hill, walls and gates, roads, harbour, every object, the Arena's ellipse and gate, the star machine | `coast hill elevation arena gates roads solid decor flames footprint` |
| 17h1 | `pula-clouds.js` | `PulaClouds` | The cloud bank that closes off the edge of Pula's world, over land and sea (`PulaPlan.veil`) | `distance`, `bank`, `wisps` |
| 17i | `pula-arena.js` | `PulaArena` | The Arena: sand, seats, the arched outer wall, the gate, and as moving layers the crowd, canopy, banners, gate doors and the near wall | `build`, `pieces`, `person`, `flames` |
| 17j | `pula-city.js` | `PulaCity` | Art for everything else that stands still (Capitol, temples, the Arch of the Sergii, walls and gates, houses, workshops, harbour, theatres, trees, rocks) | `draw`, `art`, `materials` |
| 17l | `pula.js` | `Pula` | The Pula area: tiles, walking (and the barred gate), places, terrain and mesh build | same shape as `Split`, plus `block`, `mood`, `pieces`, `bossFloor`, `elevation`, `panBounds` |
| 17k | `pula-life.js` | `PulaLife` | What moves, with nobody in the city: awnings, banners, boats, washing and cats (the only animals), plus flames, smoke, water and surf, and how the moving things break. Loads after `pula.js` | `pieces`, `walk`, `beat`, `stroll`, `actorModel`, `effects`, `blast` |
| 17l | `split-life.js` | `SplitLife` | What stirs round Split: dolphin pods leaping off the coast, a shark's fin now and then in a few deep places, and cats walking the old town. Dolphins keep well off land and sharks. Drawn as figures by `game.js`. Loads after `pula-life.js`; places the sea creatures on first use, once the liner’s pontoon is on the map | `actors`, `startle`, `settle` |
| 17m | `crossing.js` | `Crossing` | The transition from Roman Split to the Arena: its timeline and everything it paints | `create` |
| 17n | `star-machine.js` | `StarMachine` | The bronze machine at the harbour: rings, glass sphere, the picture of the Peristil and the way the view opens into it | `timing turn model peristil glass screen` |
| 17o | `pula-stage.js` | `PulaStage` | Travel, camera, gate and return: crossing → fight → victory → free → machine. Never looks at the monster beyond where it is | `create` → `{state, step, framing, startCrossing, startVictory, turnCrank, visit, skip}` |
| 17p | `scenery.js` | `Scenery` | Moving scenery rasterised ahead as short loops (crowds, awnings, boats), with depth for figures behind it | `create` → `{draw, warm, depthAt}` |
| 18 | `map-clouds.js` | `MapClouds` | The cloud layer drawn beyond the edge of the finite map | `draw` |
| 19 | `aviation.js` | `Aviation` | Flight timeline Split ↔ Zagreb, plane pose, transition clouds | `departures`, `pose`, `trip`, `cover`, `clouds`, `title` |
| 20 | `combat.js` | `Combat` | Spells, hits, projectiles, enemy stepping, the persistent chase of the throwing bosses, the bag (`state.items`), ground pickups, giving items, the intro trigger | `create` → `{state, cast, step, canBolt, canChallenge, challenge, canGive, give, enterArea, reset}`, `abilities`, `visible`, `stationaryThrower` |
| 20a | `beam.js` | `BeamArt` | The E attack\'s light: take-off, the charging ball and the beam. Painting only | `draw` |
| 20b | `demolition.js` | `Demolition` | **Destructible scenery**: how each object type collapses (`kinds`), damage and crack levels per object, scorch marks, TNT charges and their fuse, the collapse plan (stump, falling pieces, ruin mesh), the falling animation (`pose`), moored ships sinking (`planSink`, `posed` cuts them at the waterline), dust, bricks, fireball and sea-spray particles, floating charges, bubbles over wrecks, the crack/scorch shade modifier, TNT and crate models | `kinds`, `bagSize`, `plan`, `pose`, `posed`, `blast`, `crash`, `crush`, `shader`, `scorchBox`, `place`, `step`, `finish`, `flush`, `reset`, `glyphs`, `clouds`, `splash`, `sunkAt`, `wetAt`, `floatFuse`, `model`, `depots` |
| 20c | `blackhole.js` | `BlackHole` | **The Telegrin flag event**: the beacon over the flag on Marjan, the saucer, the thrown ball and its five-second fuse, the black hole (growth, pull, capture of the hero, collapse), the crater shader, and all of its art (`glyphs`, `drawGround`, `drawSky`) | `create`, `step`, `start`, `reset`, `radiusAt`, `swallows`, `pull`, `capture`, `doomed`, `note`, `shader`, `shipModel`, `look`, `glyphs`, `drawGround`, `drawSky` |
| 21 | `wardrobe.js` | `Wardrobe` | Character editor dialog and saved appearance | `read`, `mount` |
| | `player-save.js` | `PlayerSave` | Versioned solo save in browser storage with a stable character ID. `game.js` captures and restores gameplay progress. | `open`, `id` |
| 20d | `terrain.js` | `Terrain` | Bounded cache of terrain cells and spatial indices | `create`, `index`, `width`, `height` |
| 20d.1 | `scene.js` | `Scene` | Fixed geometry, deferred models, camera and sun queries, damage | `pack` → `objectFaces`, `visible`, `casters`, `receivers` |
| 20e | `ground.js` | `Ground` | The still ground kept at screen resolution and copied each frame; `game.js` says what goes into it | `create` → `{draw, reset, invalidate, read, margin}` |
| 22 | `game.js` | (none) | Rendering, camera, input, HUD, minimap and chart, flight, driving, sailing control, nameplates and speech, the boss intro card, the give button and the bag panel; starts the run | — |

`tools/check-content.cjs` loads most of these files into a Node VM in its own fixed order (see its first lines). **When you add a new file, add it to `dist/index.html` and to that list in the same position.**

## How a frame is made

1. `Split.build({stream:true})` emits ground, hills, fixed models and recipes for objects the camera or sunlight may need later. `drawObject` uses the first art module that accepts an object's type, with `Dalmatia.draw` as the fallback. The checker uses plain `Split.build()` to expand everything and verifies each deferred object's vertices against `Split.bounds`. Update the envelope when a model grows. Keep art that depends on changing tiles or the position of another face in the fixed mesh.
2. `bakeWorld` in `game.js` calls `Scene.pack` once per area. `item.faces=[from,to]` names a range of scene entries. Use `scene.objectFaces(index)` to get an object's original faces and stable IDs. The screen index supplies the faces in each terrain tile. The sunlight index supplies shadow casters and receivers. `prepareGround` loads the view, then assembles 40 × 32-cell glyph pages. Read off-screen cells only after calling `ensureBaked(c0,r0,c1,r1)`. A [collapse](mechanics.md#demolition-tnt-and-crashes) edits scene state and repaints just the affected cached cells. See [static city and moving figures](../architecture.md#static-city-and-moving-figures).
3. Each frame `tick()` moves the player, enemies, traffic, boats and the camera, copies the kept ground (see [keeping frames cheap](../architecture.md#keeping-frames-cheap)), then draws the moving figures (each with its own small mesh), then the HUD and minimap.

## How the Split grid is built (order matters)

`split.js` runs top to bottom when the script loads:

1. Old town paving, palace walls, squares, terraces of houses, the Riva (in `split.js`).
2. `Neighbourhoods.build(...)`:
   1. Fills the land between the north and south shore profiles (`upper`, `lower`).
   2. `Kastela.terrain` (Kaštela coast and hills) and `Solin.terrain` (hills north-east of Split).
   3. Marjan paths, chapels, Hotel Marjan, Matejuška.
   4. **`roads(...)` stamps every street centre line** (`Neighbourhoods.streets`, which includes the traffic loops, `CityPlan.streets`, `Kastela.streets` and `Solin.streets`). It returns `finishRoads`.
   5. Poljud, Manuš, Gripe, Spinut, Lovret, Brodarica, Kopilica, the ferry port, Bačvice.
   6. `CityPlan.build`: old-town landmarks, beaches, Kampus, Split 3, Mertojak, then `EastSplit.plots` (east Split buildings), `Details.amenities`, `Details.scatter`.
   7. `Kastela.build`: villages, castles, orchards, Salona amphitheatre, Solin square, airport, shipyard.
   8. `Solin.build`: the river, island, ruins, landmarks and Solin's houses.
   9. `finishRoads()`: lane dashes, crossings, street lamps and trees on the verges.
3. Back in `split.js`: cats and gulls in the old town, `Details.seal` (unreachable floor becomes `i`), the site list, `Sailing.stamp` (Spinut jetties and the wreck) and `RegionalArt.touchups`. After the bay stretch, `Ciovo.build` stamps Trogir and the island before the rows are frozen into strings.

Anything you add must go into this order at a point where the ground it needs already exists and before anything that depends on it.

## Where to look for…

| Thing | Search for |
| --- | --- |
| A named place | its name in `dist/*.js` (sites arrays) and in `docs/maps.md` |
| The art for a type | `type==="name"` in `dalmatia.js`, `case "name"` in `regional-art.js` and `solin.js`, the function of that name in `east-split.js` or `details.js` |
| Where a type is placed | `place("name"` |
| A road | the coordinates of one end in `streets` arrays (`neighbourhoods.js`, `city-plan.js`, `kastela.js`, `solin.js`) or `traffic.js` routes |
| Tile colours on the map | `mapColors` in `split.js` |
| Ground materials | `paving` in `dalmatia.js` |
| What a place is called where you stand | `roomAt` in `split.js`, then the `district` functions |
| The player and camera | `const player`, `const camera` in `game.js` |
| Zoom limits | `changeCameraZoom` in `game.js` |
| The flag on Marjan, the saucer, the black hole | `dist/blackhole.js` (rules, timeline and art), `stepBlackHole` and `consume` in `dist/game.js` (glue), [mechanics](mechanics.md#the-telegrin-flag-the-saucer-and-the-black-hole) |
| A test | `tests/*.py` (browser) and `tools/check-content.cjs` (logic) |
