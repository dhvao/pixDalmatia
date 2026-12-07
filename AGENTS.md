# Working on pixDalmatia

The hand-edited game lives in `dist/`. Split is the playable world. Reload the browser after an edit. Keep the same relative scripts working over HTTP and when opened directly from disk.

| Task | Start here |
| --- | --- |
| More city | [First courtyard exercise and district brief](templates/split-block-brief.md), [terrain guide](templates/split-authoring.md), then `dist/split.js` |
| Architecture or harbour art | `dist/dalmatia.js` contains the geometry kit. [Map and terrain notes](docs/maps.md) list the landmarks. |
| Sailing, islands and wreck | `dist/sailing.js` owns the ports, ship navigation, hull and octopus poses. `dist/dalmatia.js` draws the chapels and wreck. |
| Statues and combat | `dist/grgur.js` animates the bishop and `dist/sphinx.js` the Peristil sphinx. `dist/combat.js` owns hits, recovery and projectiles. |
| Playable character | `World.avatar` and the appearance catalogs in `dist/world.js`, then `dist/wardrobe.js`. [Character notes](docs/characters.md) |
| Mouse, keyboard, camera, picking or HUD | `dist/game.js` and [architecture](docs/architecture.md) |
| Verification | [Testing](docs/testing.md), `node tools/check-content.cjs` and `sh tools/check-templates.sh` |

Use integer indices for grid footprints and public map approaches. Add 0.5 when converting a tile to a walking target. Keep art, collision and the minimap in agreement. Inspect a new landmark at desktop and phone sizes. The working tree can contain untracked project files.

## Waterfront references

Hvar harbour and the Outer Mole exercise shoreline-based cruise docking. `tests/sailing.py` covers the round trip with independent vessel positions. Hotel Marjan pairs a baked tower and mast with a moving jib in `Dalmatia.craneJib`. The [waterfront checks](docs/testing.md#waterfront-checks) include the reduced-motion view.
