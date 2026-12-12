# Codebase map

Everything that runs is in `dist/`. Each file defines one global object. The list below is in load order (`dist/index.html`). A file may only use globals from files above it.

| Order | File | Global | Owns | Main exports |
| --- | --- | --- | --- | --- |
| 1 | `world.js` | `World` | Projection constants, mesh primitives, noise, walking and route finding, the playable avatar and its appearance catalogs | `axisX axisY slope rise`, `box lathe surface ringSegment arch`, `noise`, `walking`, `routeOn`, `avatar`, `cloaks lights headwear`, `materials` |
| 1b | `items.js` | `Items` | **The item catalog**: every carryable item's name, description, pixel icon and ground model. The bag, pickups and the give action read it | `catalog`, `ids`, `empty`, `drawIcon`, `groundModel`, `name` |
| 2 | `dalmatia.js` | `Dalmatia` | The architecture kit for the old town and most of Split: houses, palace, churches, Poljud, campus, Split 3, street furniture, ground texture and sea | `ground`, `hinterland`, `draw(mesh,o)`, `drawSea`, `sunShadows`, `craneAt`, `craneJib` |
| 3 | `grgur.js` | `Grgur` | Grgur Ninski statue encounter (book thrower) | `kinds`, `create`, `model`, `projectile` |
| 4 | `sphinx.js` | `Sphinx` | Peristil sphinx encounter (pouncing cat) | `kind`, `create`, `model` |
| 5 | `kerum.js` | `Kerum` | Seated thrower at Hotel Marjan | `kind`, `create`, `chair`, `model`, `projectile` |
| 5b | `hvar.js` | `Hvar` | The island of Hvar (coast, hills, five ports, towns, landmarks such as the cathedral and campanile, Fortica, Tvrdalj, the Stari Grad windmill, the Sućuraj lighthouse), the Pakleni islands and Vis | `stamp`, `draw`, `ports`, `sites`, `contains`, `DY` |
| 5c | `canadair.js` | `Canadair` | The water bomber: its state machine, scoop lanes, drop physics, model and spray | `unit`, `step`, `model`, `glyphs`, `reset` |
| 6 | `sailing.js` | `Sailing` | Islands, Hvar, ports, cruise berths, wreck, boat navigation and docking, ship and octopus meshes, boats damaged or scuttled by TNT (`create` → `blast`, `abandon`, `drift`, `refresh`), and the transient waves on the sea (`waves`: rings, wakes, oil slicks) | `ports`, `berths`, `wreck`, `stamp`, `create`, `vessel`, `liner`, `distance`, `portForLand`, `waves` |
| 7 | `kastela.js` | `Kastela` | Kaštela villages, castles, orchards, the airport, Škver ground plan, Salona amphitheatre, coach/minibus/flatbed routes | `villages`, `sites`, `streets`, `traffic`, `terrain`, `build`, `district`, `departures`, `runway`, `departureJet`, `brodosplit` |
| 8 | `regional-art.js` | `RegionalArt` | Art for the airport, plane, Kaštela castles, shipyard cranes, kiosks, Salona arena; small touch-up props | `draw(mesh,o)` (returns true if handled), `touchups`, `plane` |
| 9 | `details.js` | `Details` | Street life: cats, gulls, bins, scooters, cypress, oleander, agave, courts, car parks, playgrounds, stone walls; pocket sealing | `draw`, `amenities`, `scatter`, `seal`, `types` |
| 10 | `east-split.js` | `EastSplit` | East Split building types (tall slabs and white blocks, towers, slabs, terraces, blocks, family houses, new builds, church, hospital, faculty), Tvrđava Gripe on its hill, and the district planner | `draw`, `plots`, `pack`, `sites`, `landmarks`, `zone`, `eastSeam`, `types` |
| 10c | `bacvice.js` | `Bacvice` | Bačvice to Zenta: the beach, bathers and picigin, the bathing pavilion, the red house and neighbouring buildings, Hotel Park and its pool, the rocks between the coves (`coastRocks`), Tenis centar Firule (`clayCourt`, `centreCourt`, `tennisClub`), tamarisks and shore detail; placed in `neighbourhoods.js` and `city-plan.js` | `draw`, `types` |
| 10d | `brodarica.js` | `Brodarica` | The Joker mall, the coloured blocks beside it and the two Westgate towers; placed in `neighbourhoods.js` | `draw`, `types` |
| 10e | `gaje-bulata.js` | `GajeBulata` | The HNK theatre and the buildings round Trg Gaje Bulata and down to Marmontova 3; placed in `split.js` | `draw`, `types` |
| 10f | `marmontova.js` | `Marmontova` | The fronts, paving and lamps of Marmontova, the villas north of Đardin and Vila Plevna on Livanjska; placed in `split.js` and `neighbourhoods.js` | `draw`, `types` |
| 10g | `runover.js` | `RunOver` | Boats running swimmers over and the red water they leave; swimmers come from `bacvice.js`, drawing is wired in `game.js` | `create` |
| 10h | `port.js` | `PortSplit` | The Dalmacijavino ruin, port authority building and coach station; placed in `split.js` and `neighbourhoods.js` | `draw`, `types` |
| 1b | `stretch.js` | `Stretch` | Widens Kaštela Bay: moves everything north of the cut, in grid, objects and traffic loops | `cut`, `by`, `y`, `back`, `line`, `world` |
| 10i | `poljud.js` | `Poljud` | Stadion Poljud's art, ground zones and broken cross-section | `draw`, `zone`, `section`, `oval`, `rim`, `track` |
| 14a | `priko.js` | `Priko` | The Solin neighbourhood on the rows the wider bay opened: streets, lanes, mill stream, houses, church, chapel, mills, gardens and the link road | `build`, `draw`, `types` |
| 14c | `graffiti.js` | `Graffiti` | Spray-can names and doodles on some ordinary buildings, only where a wall is clear and in view | `paint`, `walls` |
| 14b | `stations.js` | `Stations` | The police station and three fire stations: art, lots and parking bays | `stations`, `stamp`, `draw` |
| 14c | `emergency.js` | `Emergency` | Call-outs: incidents, fires, routes over the roads, crews, water jets and flames | `report`, `step`, `glyphs`, `model`, `units`, `fires`, `reset` |
| 10b | `koteks.js` | `Koteks` | Koteks (the Gripe sports hall with its folded roof, the stepped commercial terraces with the KOTEKS sign, the round pavilion, the football pitch), the Hajduk-crest apartment slab, its darker twin and the balconied block, east of Tvrđava Gripe across the avenue; placed in `neighbourhoods.js` after Gripe | `draw`, `types` |
| 11b | `trenerka.js` | `Trenerka` | Jure, the friendly man in a tracksuit by the Gospin otok church who asks for a cigarette (not a boss) | `kind`, `lines`, `create`, `model` |
| 11c | `bunker.js` | `Bunker` | The blast-door bunker in the meadow below Kaštela, its opening sequence and the tank model (the tank drives through `traffic.js`) | `build`, `draw`, `sites`, `create`, `reset`, `step`, `open`, `model`, `lights`, `tankModel`, `spec`, `bay` |
| 11 | `solin.js` | `Solin` | Solin: land north-east of Split, the Jadro river and Gospin otok, Salona ruins, Vranjic, cement works, stadium, Jadro spring, aqueduct, Klis | `terrain`, `streets`, `build`, `draw`, `district`, `sites`, `types`, `jadro` |
| 12 | `traffic.js` | `Traffic` | Moving vehicles on looped routes, collisions with the player, the drivable 4×4 | `lines`, `create`, `model`, `driving` |
| 13 | `city-plan.js` | `CityPlan` | Old-town landmarks outside the palace, coast walk and beaches, Kampus, Split 3, Mertojak; calls the east planner | `sites`, `streets`, `build` |
| 14 | `neighbourhoods.js` | `Neighbourhoods` | Coastline of the peninsula, Marjan, Poljud, Spinut, Lovret, Brodarica, Kopilica, Bačvice; the road stamper; calls CityPlan, Kastela and Solin | `sites`, `streets`, `build`, `district` |
| 15 | `split.js` | `Split` | The Split area: grid, `fill`/`place`/`terrace`, the old town and palace, the build order, site list, `roomAt`, walkability, the mesh build | `width height west north rows tile walkable canTravel standingPoint route roomAt start sites mapColors build ...` |
| 16 | `jelacic.js` | `Jelacic` | Ban Jelačić mounted boss in Zagreb | `create`, `model`, ... |
| 17 | `zagreb.js` | `Zagreb` | The Zagreb area (Kaptol, Dolac, the square, trams) in one file | same shape as `Split` |
| 18 | `map-clouds.js` | `MapClouds` | The cloud layer drawn beyond the edge of the finite map | `draw` |
| 19 | `aviation.js` | `Aviation` | Flight timeline Split ↔ Zagreb, plane pose, transition clouds | `departures`, `pose`, `trip`, `cover`, `clouds`, `title` |
| 20 | `combat.js` | `Combat` | Spells, hits, projectiles, enemy stepping, the persistent chase of the throwing bosses, the bag (`state.items`), ground pickups, giving items, the intro trigger | `create` → `{state, cast, step, canBolt, canChallenge, challenge, canGive, give, enterArea, reset}`, `abilities`, `visible`, `stationaryThrower` |
| 20b | `demolition.js` | `Demolition` | **Destructible scenery**: how each object type collapses (`kinds`), damage and crack levels per object, scorch marks, TNT charges and their fuse, the collapse plan (stump, falling pieces, ruin mesh), the falling animation (`pose`), moored ships sinking (`planSink`, `posed` cuts them at the waterline), dust, bricks, fireball and sea-spray particles, floating charges, bubbles over wrecks, the crack/scorch shade modifier, TNT and crate models | `kinds`, `bagSize`, `plan`, `pose`, `posed`, `blast`, `crash`, `crush`, `shader`, `scorchBox`, `place`, `step`, `finish`, `flush`, `reset`, `glyphs`, `clouds`, `splash`, `sunkAt`, `wetAt`, `floatFuse`, `model`, `depots` |
| 20c | `blackhole.js` | `BlackHole` | **The Telegrin flag event**: the beacon over the flag on Marjan, the saucer, the thrown ball and its five-second fuse, the black hole (growth, pull, capture of the hero, collapse), the crater shader, and all of its art (`glyphs`, `drawGround`, `drawSky`) | `create`, `step`, `start`, `reset`, `radiusAt`, `swallows`, `pull`, `capture`, `doomed`, `note`, `shader`, `shipModel`, `look`, `glyphs`, `drawGround`, `drawSky` |
| 21 | `wardrobe.js` | `Wardrobe` | Character editor dialog and saved appearance | `read`, `mount` |
| 22 | `game.js` | (none) | Rendering, camera, input, HUD, minimap and chart, flight, driving, sailing control, nameplates and speech, the boss intro card, the give button and the bag panel; starts the run | — |

`tools/check-content.cjs` loads most of these files into a Node VM in its own fixed order (see its first lines). **When you add a new file, add it to `dist/index.html` and to that list in the same position.**

## How a frame is made

1. `Split.build()` (in `split.js`) returns one big mesh: ground from `Dalmatia.ground`, hills beyond the edge from `Dalmatia.hinterland`, then every placed object. Each object goes to the first art module that accepts its `type`:

   ```js
   if(!RegionalArt.draw(mesh,item) && !EastSplit.draw(mesh,item) &&
      !Solin.draw(mesh,item) && !Details.draw(mesh,item)) Dalmatia.draw(mesh,item);
   ```

   A module's `draw` returns `true` when it drew the type. `Dalmatia.draw` is the fallback and draws nothing for unknown types.
2. `game.js` `bakeWorld()` projects that mesh, adds sun shadows and writes depth, glyph and colour buffers. This is slow and happens once per area. The bake is progressive: the chunks in view are rasterised first and the rest in the background (`planBake`, `bakeChunk`). Anything that reads `still` outside the view must call `finishBake()` first. The result is cached in 40 × 32-cell pages. The mesh is then kept in packed form (`packScene`) with each face's owning object (the area build records `item.faces=[from,to]`), so a crash, a blast or a collapse can re-rasterise just the rectangle it touched (`repaintScene`). See [demolition](mechanics.md#demolition-tnt-and-crashes).
3. Each frame `tick()` moves the player, enemies, traffic, boats and the camera, draws the cached terrain pages, then the moving figures (each with its own small mesh), then the HUD and minimap.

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
3. Back in `split.js`: cats and gulls in the old town, `Details.seal` (unreachable floor becomes `i`), the site list, `Sailing.stamp` (islands, Hvar), `RegionalArt.touchups`, then the rows are frozen into strings.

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
