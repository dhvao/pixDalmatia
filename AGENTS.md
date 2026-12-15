# Working on pixDalmatia

The hand-edited game lives in `dist/`. Split is the starting world and Kaptol is the starter map for Zagreb. Reload the browser after an edit. Keep the same relative scripts working over HTTP and when opened directly from disk.

**Start with the [guide for AI models](docs/guide/README.md).** It has the ten rules that prevent most broken edits, a [map of every file](docs/guide/codebase.md), and step-by-step pages for [terrain and roads](docs/guide/terrain.md), [buildings and their placement](docs/guide/buildings.md), [game mechanics](docs/guide/mechanics.md) (walking, traffic, sailing, flight and clouds) and [tested recipes](docs/guide/recipes.md) with a troubleshooting table for every checker message.

| Task | Start here |
| --- | --- |
| More city | [First courtyard exercise and district brief](templates/split-block-brief.md), [terrain guide](templates/split-authoring.md), then `dist/split.js` |
| East Split (Visoka, Kampus surroundings, Split 3, Mertojak, Žnjan, Bol, Lokve and Blatine with their tall slabs, the white blocks north of Manuš) | `dist/east-split.js`: building types (`tallSlab`, `whiteBlock` and the rest) and the district planner, which packs Lokve with slabs first. [Buildings guide](docs/guide/buildings.md) |
| Solin, Salona, Vranjic, Klis, the Jadro and the hills north-east of Split | `dist/solin.js`. [Terrain guide](docs/guide/terrain.md#water-inland-the-jadro) |
| Bačvice, Ovčice, Firule and Zenta (beach, pavilion, red house, Hotel Park, people, the rocks between the coves, Tenis centar Firule, the Zenta marina) | `dist/bacvice.js` for the art; placed in `dist/neighbourhoods.js` (`bacvice`, Hotel Park) and `dist/city-plan.js` (pine wood, rocks, tennis centre, marina); the headland is filled in `dist/split.js` |
| Koteks, the Gripe sports hall and its terraces, the block with the Hajduk crest, the balconied block and the darker slab (east of Tvrđava Gripe, across the avenue) | `dist/koteks.js` for the art; placed in `dist/neighbourhoods.js` after the Gripe fortress |
| Joker mall, the Brodarica coloured blocks, Westgate and Dalmatia Tower | `dist/brodarica.js` for the art; placed in `dist/neighbourhoods.js` |
| HNK theatre and Trg Gaje Bulata (bastion, dormered house, corner house, Prima block, brown house, Marmontova 3) | `dist/gaje-bulata.js` for the art; placed in `dist/split.js` |
| Marmontova (house fronts, paving, lamps) and the villas and plane trees north of Đardin | `dist/marmontova.js` for the art; placed in `dist/split.js` and `dist/neighbourhoods.js` |
| Running swimmers over by boat, and the red water | `dist/runover.js` for the rules and painting, wired in `dist/game.js`; the swimmers are listed in `dist/bacvice.js` |
| The port: Dalmacijavino works and car park, port authority building, coach station | `dist/port.js` for the art; placed in `dist/split.js` and `dist/neighbourhoods.js` |
| Stadion Poljud (bowl, shells, pitch) and how it falls | `dist/poljud.js` for the art; the domino collapse is `planDomino` in `dist/demolition.js` |
| Police, fire brigade and ambulances: stations, call-outs, fires, water cannon | `dist/stations.js` (station art and lots), `dist/emergency.js` (dispatch, driving, fire, crews). [Mechanics](docs/guide/mechanics.md#police-fire-and-ambulance) |
| Priko vode, the Solin neighbourhood below the town: houses, chapel, church, mills, gardens, its streets | `dist/priko.js` |
| How loop traffic passes obstacles, yields to sirens and keeps its spacing | `step` in `dist/traffic.js` |
| Spray-can tags on buildings: which buildings, words, doodles, colours | `dist/graffiti.js` |
| The width of Kaštela Bay | `dist/stretch.js`. Rows north of y = −119 are moved 60 further when the map is built |
| Marina Spinut and its four boats | `dist/sailing.js` |
| Kaštela: the seven castle towns, the houses and farms behind them, Divulje, the airport and Vranjic | `dist/kastela.js` for the plan, `dist/kastela-art.js` for every building type (add a type there and list it in `kinds` so it can be destroyed) |
| Three Canadair CL-215 water bombers (`Canadair.units`): stands on the airport apron, taxi, takeoff, sea scoop, drop on island fires, landing | `dist/canadair.js` (`Canadair.step` from `stepEmergency` in `game.js`; `Emergency.douse` cools the fire) |
| Trogir and Čiovo, the bridge approaches, settlement placeholders, and the pine woods | `dist/ciovo.js` stamps the satellite-traced terrain after the bay stretch. `Split.cloudBanks` closes the western edge. `dist/hvar.js` holds the inactive southern-island terrain. |
| The rebuilt Trogir island town, its landmarks and boats, the mainland suburb and fields, the Čiovo villages, the Most hrvatskih branitelja bridge, and the extra houses around Klis | `dist/trogir-plan.js` (traced from satellite by `tools/trogir-trace.py`) and `dist/trogir.js` build the town; `dist/trogir-art.js`, `trogir-sights.js`, `trogir-heritage.js` (town walls and towers, belfries, St Peter, St Barbara, St Nicholas, Garagnin-Fanfogna, Mala Čipiko, tower-houses, Gothic houses; `ring()` in `trogir.js` places the walls), `trogir-sea.js`, `trogir-farm.js`, `ciovo-art.js` hold every building, boat and bridge type (each declares its demolition kind); `dist/trogir-land.js` the suburb and fields, `dist/ciovo-towns.js` the Čiovo villages, `dist/solin-more.js` the Klis foothills, `dist/trogir-life.js` the people, moving boats, gulls and flags. `Trogir.sweep` and `Trogir.seal` tidy the result in `split.js`. |
| The Resnik-1 launch cutscene after liftoff (3D chase camera, separations, satellite deployment) | `dist/orbital-3d.js` is a self-contained software renderer driven only by the timeline `t`; `dist/game.js` (`stepOrbitalSequence`, `paintOrbitalOverlay`) frames the pad stage and cross-fades to it at `Orbital3D.T0`; `salvageTest.orbital(kind,t)` parks the cutscene on one frame in `?debug`. |
| Cats, gulls, bins, courts, car parks, playgrounds, Mediterranean planting | `dist/details.js` |
| Leaping dolphins, shark fins and the cats that wander Split | `dist/split-life.js` (nothing to step: `actors(time)` says where each one is). The cat figure is the one in `dist/pula-life.js` |
| More Zagreb | [Kaptol exercise](templates/split-block-brief.md#first-kaptol-exercise) and [Zagreb terrain guide](templates/split-authoring.md#extending-zagreb), then `dist/zagreb.js` |
| Lučac, Pazar, the Dominican complex, Zagrebačka, Radunica, OŠ Lučac and the east end of the Riva | `dist/lucac.js` for the art, paving and lots. `dist/split.js` calls `Lucac.stamp` and adds its destinations. |
| Architecture or harbour art | `dist/dalmatia.js` contains the geometry kit. [Map and terrain notes](docs/maps.md) list the landmarks. |
| Marjan, the west coast, its marinas, beaches and churches | `dist/marjan.js` (ground and placing), `dist/marjan-art.js` (models), `dist/marjan-data.js` (traced OpenStreetMap coast, roads and woods). [Map notes](docs/maps.md#marjan-and-the-west-coast) |
| Sailing, islands and wreck | `dist/sailing.js` owns the ports, ship navigation, hull and octopus poses. `dist/dalmatia.js` draws the chapels and wreck. |
| Boarding, takeoff or clouds | `dist/aviation.js` owns the timeline. `dist/kastela.js` supplies the terminal gate and runway. `dist/game.js` switches areas. [Flight checks](docs/testing.md#flight-checks) cover both directions. |
| Roman Split, the Palace Key and the change between them | `dist/roman-split.js` (map and art), `dist/rift.js` (keyhole, timeline, effects), `dist/starting-kit.js` (starting grant). [Mechanics](docs/guide/mechanics.md#the-palace-key-and-roman-split) |
| The monster in Roman Split, its entrance and attacks, the waking statues and the breakable palace | `dist/boss.js` (the swappable slot), `dist/devourer-fight.js` (attack rules), `dist/devourer.js` (model, timeline, effects); input lock, camera and drawing in `dist/game.js`. [Mechanics](docs/guide/mechanics.md#the-monster-and-the-two-statues) |
| The move at 30% health, ancient Pula, its Arena and gate, and the star machine home | `dist/encounter.js` (health and stage), `dist/pula-stage.js` (travel, camera, gate, return), `dist/crossing.js`, `dist/star-machine.js`; geography in `dist/pula-plan.js`, shapes in `dist/pula-kit.js`, ground and walking in `dist/pula.js`, art in `dist/pula-arena.js`, `dist/pula-city.js` and `dist/pula-life.js`, the edge of the world in `dist/pula-clouds.js`. [Mechanics](docs/guide/mechanics.md#the-move-to-pula) |
| Selling salvage: Baba Ana at Pazar, Mirko's auction house in Vila Plevna, euro notes, explorer upgrades | `dist/market.js` (prices, dealers, upgrades, note art), `dist/market-ui.js` (the sale dialogue), `dist/market-art.js` (the two figures and portraits), `dist/auction.js` (the interior); upgrades are bought in the catalogue in `dist/salvage-ui.js` and read by `dist/salvage.js`. `tests/market.py` covers it |
| Encounters | `dist/grgur.js` animates the bishop, `dist/sphinx.js` the Peristil sphinx, and `dist/kerum.js` the seated character at Hotel Marjan. `dist/combat.js` owns hits, recovery and projectiles. |
| MS Jadranska Zvijezda, the liner at anchor south-east of the harbour: three-level deck plan, art, TNT damage and sinking | `dist/liner.js`; boarding, aiming and effects are wired in `dist/game.js`. `DOORS` marks where rooms can be added. |
| Brodosplit | `shipyard` in `dist/kastela.js` stamps the ground. `dist/works.js` has the rules and models of the hall, crane and ship; `dist/yard-view.js` draws what moves. |
| The flag on Marjan, the saucer, the black hole | `dist/blackhole.js` and the [mechanics page](docs/guide/mechanics.md#the-telegrin-flag-the-saucer-and-the-black-hole) |
| Playable character | `World.avatar`, `World.looks` and `World.presets` in `dist/hero.js`, then `dist/wardrobe.js`. [Character notes](docs/characters.md) |
| Messages, action buttons, the bottom bar, world labels | `dist/hud.css` and [messages and the HUD](docs/architecture.md#messages-and-the-hud) |
| Frame rate, or anything drawn on every frame | [keeping frames cheap](docs/architecture.md#keeping-frames-cheap), `dist/ground.js`, the paint path in `dist/game.js` |
| Mouse, keyboard, camera, picking or HUD | `dist/game.js` and [architecture](docs/architecture.md) |
| Verification | [Testing](docs/testing.md), `node tools/check-content.cjs` and `sh tools/check-templates.sh`. On Windows without Node, see [the guide](docs/guide/README.md#commands-on-windows). |

Draw paths and pave ground before placing buildings in the same area, and never paint over a road after the streets are stamped. Use integer indices for grid footprints and public map approaches. Add 0.5 when converting a tile to a walking target. Keep art, collision and the minimap in agreement. Inspect a new landmark at desktop and phone sizes. The working tree can contain untracked project files.

## Waterfront references

The Outer Mole exercises shoreline-based cruise docking. `tests/sailing.py` covers the round trip with independent vessel positions. Hotel Marjan pairs a baked tower and mast with a moving jib in `Dalmatia.craneJib`. The [waterfront checks](docs/testing.md#waterfront-checks) include the reduced-motion view.
