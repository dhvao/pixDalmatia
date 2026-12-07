# Testing Split

Run these commands from the project root. The browser suites use Python Playwright with Firefox installed. The game itself needs only a browser.

```sh
node tools/check-content.cjs
sh tools/check-templates.sh
python3 tests/browser_input.py
python3 tests/split_city.py
python3 tests/sailing.py
python3 tests/traffic.py
python3 tests/driving.py
python3 tests/wardrobe.py
```

The content checker flood-fills from the Pjaca and each island landing, validates every walkable tile, checks every named approach and the four palace gates, checks body clearance on routes to every landmark, tests a diagonal past a palm and a dash toward its trunk, builds the city and actor meshes, and simulates both monument encounters. The sphinx checks cover its first pounce, a sidestep, a return to its plinth, a stun, defeat and restart. The sailing checks trace island crossings, dock the cruise ship at Hvar and the Outer Mole, confirm the small boat stays at its mooring, and verify that only the small boat sinks at the wreck. The browser sailing suite switches vessels, docks at Hvar, returns to the waiting small boat, visits St Nicholas Island and Gull Islet, disembarks and reboards at an ordinary shore, and restarts after the sinking. The driving suite operates the 4×4 with street clicks, chart clicks, keys and pedals, then parks and re-enters it. The template checker applies each example to an isolated copy and repeats the content check.

The browser suites cover fractionally aimed clicks, routing, camera panning and follow, touch input, the 40% and 110% zoom limits, animated and reduced-motion sea highlights across the map edge, the reversed outline behind a warehouse and palm fronds, its disappearance in an open view, city navigation via the fish market, Prokurative and Voćni trg, selecting both statues and fighting them, and restart. The wardrobe suite checks saved and cancelled edits, keyboard entry, name validation, preview rotation, persistence across reloads, and unavailable or invalid browser storage. Desktop and narrow viewports are exercised.

For new scenery, walk the actual approach and try a click inside a solid footprint. Check the whole silhouette at 50% zoom and the street face at 100%. For a new attack, try standing still, stepping sideways and moving behind a wall before release.

To measure camera performance, close the other browser suites and run `python3 tests/camera_pan.py`. Each zoom level starts in a fresh 1280 × 800 Firefox page and drags the camera across the city for 180 frames. The output gives average FPS, the 95th percentile of time spent in the game frame, and the 95th percentile of the interval between frames. Pass a second copy’s `dist/index.html` as the script argument to compare builds on the same machine.

## Waterfront checks

| Check | Expected result |
| --- | --- |
| Run `python3 tests/sailing.py` | Board at Mandrač, transfer offshore, dock and reboard at Hvar, then return to the small boat at its original coordinates. The suite runs at desktop and phone sizes. |
| Run `node tools/check-content.cjs` | The liner docks at the Outer Mole, cannot land at Gull Islet’s narrow jetty and can wait over the wreck without an attack. The crane produces valid meshes at two different angles. |
| Visit **Hotel Marjan · Zapadna obala** at 50% zoom | The mast stays on its footing while the arm slews and the hook rises and falls. With the browser’s reduced-motion preference enabled, the moving assembly holds still. |
