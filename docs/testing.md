# Testing pixDalmatia

Run these commands from the project root. The browser suites use Python Playwright with Firefox installed. The game itself needs only a browser.

```sh
node tools/check-content.cjs
node tests/terrain.cjs
sh tools/check-templates.sh
python3 tests/browser_input.py
python3 tests/split_city.py
python3 tests/sailing.py
python3 tests/traffic.py
python3 tests/driving.py
python3 tests/tank.py
python3 tests/solin_motors.py
python3 tests/crews.py
python3 tests/garage.py
python3 tests/flight.py
python3 tests/wardrobe.py
python3 tests/player_save.py
python3 tests/vehicle_replacement.py
python3 tests/demolition.py
python3 tests/blackhole.py
python3 tests/roman_split.py
python3 tests/roman_reveal.py
python3 tests/pula.py
python3 tests/ground.py
python3 tests/pula_demolition.py
python3 tests/split_life.py
python3 tests/rebuild.py
```

`tests/crews.py` wrecks big buildings around the map, leaves the parked 4×4 on one of the sites and the player watching, and runs the town on a second at a time: no crew may stand still for 30 seconds outside the building phase, every crane load must land in a working truck or a skip within the jib's reach, and every site must stand again. `--sites 8` checks more.

`tests/rebuild.py` brings down one object of every type and runs the town on until each is rebuilt, then checks that no broken piece or rubble is left. It is long; name some types, or use `--step 10`, for a quick check.

On Windows, if `node` is not installed, use the Node that ships with Python Playwright: see [the guide](guide/README.md#commands-on-windows). The browser suites launch Firefox; with only Chromium installed, run them from a copy in which `.firefox` is replaced by `.chromium`.

`node tests/terrain.cjs` checks the spatial index, cache limits during travel, eviction and idle work. If Git reports a line-ending mismatch in `split-dyers-court.patch`, run `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=apply.ignoreWhitespace GIT_CONFIG_VALUE_0=change sh tools/check-templates.sh` to tolerate whitespace in patch context for that run.

## Comparing builds

Run these separately from other browser tests. Set `previous` to a clean copy of the earlier project, containing its own `dist/`.

```sh
python3 tests/performance.py "$previous"
python3 tests/render_parity.py "$previous" --full
```

The first reports JSON per build and viewport. Install Python `psutil` for Firefox content-process resident memory on Linux. The second freezes time and randomness in two temporary copies, checks canvas PNGs, and verifies that damage survives travel and disappears on restart. The optional `--full` also checks every Split cell and the depth at each occupied cell. See [performance](performance.md) for the measurement protocol and limitations.

## Gameplay checks

The content checker flood-fills from the Pjaca, validates every walkable tile, checks every named approach and the four palace gates, checks body clearance on routes to every landmark, tests a diagonal past a palm and a dash toward its trunk, builds the city and actor meshes, and simulates Grgur, the sphinx and Kerum. For the east Split, Solin and detail modules it also requires every art type to be placed at least once with valid faces, keeps building meshes off the asphalt, checks that no path cuts through a building footprint, requires every east Split landmark to find its lot, and checks the Jadro, Gospin otok and the road to Klis. The sphinx checks cover its first pounce, a sidestep, following a retreating hero, a stun, defeat and restart. Grgur, Kerum and Ban Jelačić are checked the same way, together with the intro card trigger, Kerum's cigarette drop and pickup, and giving the cigarette to Jure, who never fights. The sailing checks dock the cruise ship at the Outer Mole, confirm the small boat stays at its mooring, and verify that only the small boat sinks at the wreck. The browser sailing suite switches vessels, docks at the Outer Mole, returns to the waiting small boat, disembarks and reboards there, and respawns after the sinking. The driving suite operates the 4×4 on roads and open paving with street clicks, chart clicks, keys and pedals, then parks and re-enters it. The template checker applies each example to an isolated copy and repeats the content check.

Run `python tests/market.py` to sell finds to Baba Ana and Mirko, walk through the Vila Plevna door and fit a sonar upgrade, at desktop and phone sizes.

Run `python tests/explorer.py` for the explorer's hull: charges against her side, the warning plaque at 40% and the red alarm at 15%, **Sail to Škver**, a part repair and a full one at the berth (checked at every stage of the tugs, plates, paint and horn), sinking with her fittings, and the replacement bought partly on credit and built by the yard's crew. The phone scenario checks the free patch. Pass a folder to save screenshots and `--headed` to watch.

Run `python tests/salvage.py` with Playwright Chromium for the explorer quest. Open the game with `?debug` and select **Debug: explorer + radar** to board a completed explorer at Škver with the radar fitted. Follow **Sail to return** to the practice site just north of the berth, where you can recover a bent iron washer. The suite checks this debug return and the 40% walking zoom, then builds and launches the ship, fits the radar from Mate at Rt Marjan, recovers the Palace Key and pays Mate with a separate artifact. Its touch scenario also checks net cutting, automatic recovery on reserve air and rotation to landscape. Pass a folder to save screenshots.

The browser suites cover fractionally aimed clicks, routing, camera panning and follow, touch input, the 40% desktop and 20% phone zoom limits, the 110% maximum, the phone zoom buttons, animated and reduced-motion sea highlights across the map edge, the reversed outline behind a warehouse and palm fronds, its disappearance in an open view, city navigation via the fish market, Prokurative and Voćni trg, selecting both sleeping statues, and restart. `tests/roman_split.py` covers the Palace Key: the hint without it, an empty bag after Restart, entry with the camera held, the wall against walking and Teleport, map travel inside the realm, the debug unlock back to the same spot, phone and narrow layouts, reduced motion and a resize mid-change. Pass it a folder to keep screenshots. `tests/roman_reveal.py` covers the monster: its beam, soul rain and pull, death and a fresh palace, the held input, each stage of the entrance, the statues waking in order, skip and replay, framing at desktop and phone sizes, reduced motion, TNT and bolts, a breach that shortens a route, and the fresh palace on the next visit. `realm.seek(t)` in the console holds the entrance at a moment. `tests/pula_demolition.py` breaks ancient Pula: every type of thing falls, rubble opens to walking, boats sink, the crowd and fires go with what held them, the hero stays on the sand during the fight, and Restart and a new fight restore the city. `tests/split_life.py` covers Split's wildlife: cats stay on open ground and run from a blast, dolphins and fins show only over the sea, and reduced motion leaves it still. `tests/pula.py` covers the whole route: the key, the debug short cut to 30%, the carried health and bag, the locked view and barred gate, victory, walking out and zooming, the star machine home, resuming an unfinished fight, death and Try again, and the phone and reduced-motion layouts. `window.pula` in the console reads and drives it. The demolition suite drops TNT with **T**, the footer button and the 4×4's own TNT button, times the fuse, checks the scorch, chaining and hero damage, cracks a house with a real crash, checks that crashes into a fortress redraw only bands of it and match a full redraw, brings down a house, a point tower, one bay of a gallery block and a café, walks onto the rubble, flies to Zagreb and back with the damage kept, checks that the bag never holds more than 30, and restores the exact original picture on Restart, also under reduced motion. The wardrobe suite checks saved and cancelled edits, keyboard entry, name validation, preview rotation, persistence across reloads, and unavailable or invalid browser storage. Desktop and narrow viewports are exercised.

The content checker also covers the Telegrin event (`dist/blackhole.js`): the timeline order and the five-second fuse, a hole that is over three seconds after the countdown, a horizon that never covers water, a walk out of the circle during the countdown, every object inside it handed over once and nearest first, the pull, the capture and the death only after the explosion, the saucer's meshes, and a crater that leaves the sea alone. `tests/blackhole.py` plays the event in the browser at desktop and phone sizes: the beacon, the saucer, the thrown ball, the fuse, dying inside the hole (caught, drawn in, killed after the blast), escaping, the collapse and the crater, Restart restoring the exact picture, and the same under reduced motion.

For new scenery, walk the actual approach and try a click inside a solid footprint. Check the whole silhouette at 50% zoom and the street face at 100%. For a new attack, try standing still, stepping sideways and moving behind a wall before release.

The garage suite drives into the bay from the chart, checks repair and preview rotation, cancels a paint draft, applies upgrades and enters a separate parked car. The content checker routes every parked car to the garage, rejects attempts to board emergency vehicles and verifies that a wrecked bus stays put until Restart.

To measure camera performance, close the other browser suites and run `python3 tests/camera_pan.py`. Each zoom level starts in a fresh 1280 × 800 Firefox page and drags the camera across the city for 180 frames. The output gives average FPS, the 95th percentile of time spent in the game frame, and the 95th percentile of the interval between frames. Pass a second copy’s `dist/index.html` as the script argument to compare builds on the same machine.

## Waterfront checks

| Check | Expected result |
| --- | --- |
| Run `python3 tests/canadair.py` | Light a woodland fire on Čiovo, watch the water bomber taxi, take off, scoop, drop on it and land again, and check the fire is cooled. |
| Run `python3 tests/sailing.py` | Board at Mandrač, transfer offshore, dock and reboard at the Outer Mole, then return to the small boat at its original coordinates. The suite runs at desktop and phone sizes. |
| Run `node tools/check-content.cjs` | The liner docks at the Outer Mole, cannot land in the open channel and can wait over the wreck without an attack. The crane produces valid meshes at two different angles. |
| Visit **Hotel Marjan · Zapadna obala** at 50% zoom | The mast stays on its footing while the arm slews and the hook rises and falls. With the browser’s reduced-motion preference enabled, the moving assembly holds still. |
| Visit **Brodosplit · Škver shipyard**, stand at the crane post, pick a design in the catalogue, and order it | The hall makes a section, a cart rolls it to the pad, and the crane moves, lowers, turns and hooks it. Seven sections build the ship; casting off both lines launches her with fireworks, and she can be boarded and sailed. The hall, crane columns and booth console block movement. |
| Visit **Hotel Marjan · Zapadna obala** from Matejuška | Kerum is seated until you approach his chair. The content check covers sightlines, throws, dodging, defeat and restart. |

## Flight checks

| Check | Expected result |
| --- | --- |
| `node tools/check-content.cjs` | Zagreb’s ground connects to Kaptol, the cathedral approach is walkable, and the church footprint is solid. The jet mesh follows its altitude and the handoff has full cloud cover. |
| `python3 tests/flight.py` | Follow the terminal’s **Zagreb departures** sign, board the jet, and walk to the cathedral on the Zagreb chart. Return to the same entrance and restart from an active flight. Runs at desktop and phone sizes. |
| Visit with reduced motion enabled | Boarding and arrival use a short cloud fade with the moving camera held still. The browser suite also boards using **F** in this mode. |
| Visit **Kampus West · Garden and lecture terrace** | The main garden walk stays open between the lecture terrace, glasshouse and sundial. Use the east crossing to continue to the university library. |

## State after the Trogir, Čiovo and Resnik-1 flight work (15 Dec 2026)

- `node tools/check-content.cjs` passes (about two minutes: it draws every Trogir and Čiovo type). A browser pass blew up one instance of each new building, boat and field type with no page errors; every one fell, apart from the bridges, which are indestructible by design.
- `tests/market.py`, `split_life.py`, `camera_pan.py`, `traffic.py`, `port_traffic.py`, `canadair.py` and `browser_input.py` pass.
- `tests/sailing.py` waits for **Dock cruise ship** and times out; it still times out with every Trogir and Čiovo module stubbed out, so it comes from earlier work. `tests/salvage.py` now finds **Kaštela Bay Cache** next to the practice wreck (`found` expects only the practice wreck). Past that, its first dive after Mate's radar is at **Saint George’s Cargo**, the nearest return from Rt Marjan, which has never held a Roman coin, so `recover(page, "romanCoin")` stops there. The earlier ground and demolition tests both failed here. The ground test now zooms over the canvas at both viewport sizes. `tests/split_city.py` and `tests/driving.py` import `chart_point` from `sailing.py`, which no longer exists.
- The launch cutscene can be parked on any frame in `?debug` with `salvageTest.orbital("launch", seconds)` (or `"build"`), and `salvageTest.chart()` opens the orbital chart.

## Still to run after the Kaštela extension (15 Dec 2026)

The longer suites have not been run on the new Kaštela, airport and Vranjic yet. Known state:

- `node tools/check-content.cjs` passes every map, road, site, route and traffic check up to `Works.designs.length`, which expects 3 but finds 8 (older salvage work). The checker's load list also lacks `market.js`, and a salvage check ("The legendary find is only recoverable once") fails. The checks after those were never reached.
- `tests/flight.py` expects a "Zagreb departures" button, but flights are locked (`Kastela.flights.open=false`).
- `tests/split_city.py` times out at the sphinx statue in the old town (before any Kaštela step).
- `tests/sailing.py` passes. `tests/traffic.py` was started and not read.
- Not yet checked: driving to the new airport (the test now allows 12000 frames), the Canadair from its shifted stand, and frame rate on the larger 1475 × 630 grid.
