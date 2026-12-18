# Rendering performance and handoff

## Decision

Keep JavaScript, Canvas 2D and the existing art. Stream the terrain, geometry and shadows around the camera. The original renderer can draw the game near 60 Hz at normal zoom once it stops working through the entire map. A new engine or language would still need a strategy for limiting the amount of data built and retained. Preserving the projection, draw order, depth comparisons, shading and glyphs makes it possible to compare the pictures directly.

The previous version is commit `953c9ecd2c8768626a5c5c57761728a945246204`. A verified copy of the project was made before editing. On the development machine the backup is `~/projects/pixDalmatia-backup-953c9ec.OcJt6Y` and the measurement logs and reference pictures are in `~/projects/pixDalmatia-measurements-953c9ec.pZuewD`. Either project opens directly via `dist/index.html`.

## Paired measurements

One fresh Firefox 157 headless launch per row, local files on the same Linux desktop. The small view has touch enabled and a device pixel ratio of 2. Both views use the desktop CPU. See [the test](../tests/performance.py).

| View and build | First frame | Idle median / p95 | Pan median / p95 | Idle / pan paints per second | Peak content RSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1280 × 800 original | 9.22 s | 17.16 / 23.68 ms | 17.76 / 25.70 ms | 46.3 / 44.9 | 2,281 MiB |
| 1280 × 800 streamed | 4.76 s | 6.80 / 16.68 ms | 7.79 / 18.56 ms | 58.7 / 59.3 | 714 MiB |
| 390 × 844 original | 9.35 s | 17.61 / 23.28 ms | 17.07 / 28.44 ms | 48.1 / 44.4 | 2,346 MiB |
| 390 × 844 streamed | 4.93 s | 10.40 / 17.84 ms | 10.03 / 21.12 ms | 58.4 / 58.0 | 720 MiB |

First frame runs from navigation start through the first game callback that paints the main canvas. Each timing series measures 180 game callbacks, first at rest after 31 callbacks, then while dragging 9 pixels horizontally and 4 vertically per callback. Paint counts exclude skipped draws. Headless measurements omit physical display presentation. The worst small-view drag callback fell from 305 to 31 ms. Individual runs vary.

The memory sample is the largest resident Firefox content process over 35 seconds, sampled every 100 ms. It includes browser, canvas, native allocations and JavaScript. The user's earlier 600 MB reading uses an unknown method and cannot be compared directly with RSS.

### Wide zoom still needs work

The separate `camera_pan.py` test starts a fresh page for each zoom and counts animation callbacks. These runs were made during development, with other checks running during the original sample, so small differences are inconclusive. The widest view clearly remains below 60 Hz.

| Zoom | Original callbacks/s | Streamed callbacks/s | Original / streamed p95 work |
| --- | ---: | ---: | ---: |
| 100% | 43.1 | 56.2 | 25 / 19 ms |
| 40% | 35.2 | 44.9 | 36 / 33 ms |
| 20% | 26.1 | 26.8 | 53 / 53 ms |

### Scouting in Dalmatia

With the camera unlocked at 40% zoom or wider, the main canvas uses at most one backing pixel per CSS pixel. Zooming in or following the player restores the usual adaptive resolution. The viewport, input coordinates and HUD keep their size. Small ambient figures and moving civilian traffic use a shaded pixel per glyph cell. Traffic can reuse a pose for up to 1/12 second while moving straight. Positions, depth tests and camera movement still update on every paint.

Run `python tests/simulation.py` to check the camera and density transitions. For a high-density drag comparison, use a 1600 × 1000 viewport at device scale factor 2 and count painted frames with the probe in `tests/performance.py`. Include the first drag frame, which can rebuild the ground buffer. The original table above used a different setup.

## What the profile showed

- Split spans 15,454 × 6,438 projected cells. Only 26,968,471 of 99,492,852 were occupied. The previous depth, glyph and colour planes reserved 854 MiB, before shadows or geometry. The new terrain cache normally holds at most 7.5 MiB of cell arrays, growing for wide views and large explicit reads. The sunlight cache holds up to 4.13 MiB of sample arrays. Other caches, canvas surfaces and the layout still take memory.
- In a separately instrumented startup, building Split took 4.06 s before and 1.08 s after. Fixed geometry and 17,669 deferred object recipes occupy 265,351 scene entries, down from 1,659,504 individual faces. The packed typed arrays fell from 231 to 37 MiB, excluding indices and generated objects. Planning Split still took 1.73 s.
- During 181 early callbacks the old background bake took 7.18 ms per callback inside the frame, plus more in idle callbacks. Painting took 6.92 ms. Traffic took 0.42 ms for 18 vehicles. The game keeps their movements and collisions continuous, with queue checks limited to vehicles on the same route.
- Repainting already used a camera index. The expensive part was two full face scans to refresh sunlight. In 15 repeated updates of the first house, shadow work and repaint together averaged 33.5 ms before and 22.3 ms after. The combined time includes rebuilding invalidated sunlight when the tile is drawn.
- Approaching the liner used to build both hull images at once. The renderer now prepares the hull in batches. Wide panning also spreads the next row and column of terrain over the approach. See [the architecture](architecture.md#static-city-and-moving-figures) for cache lifetimes and damage handling.

## Checks and next work

All 18 canvas PNGs matched the backup byte for byte, including the eastern and western clouds. All 4,947 region hashes and the travel and restart checks matched. The ground tests passed at both viewport sizes. The content checker, cache test, traffic, port traffic, Split life, browser input and Canadair checks passed. The template checker passed with the Git whitespace setting in [testing](testing.md), needed for a line-ending mismatch also present in the backup.

The comparison freezes motion, seeds randomness and compares main-canvas PNGs, including demolition, the liner, Trogir, the airport, the bay, Pula, Roman Split and Zagreb. The full check hashes glyphs, colours and occupied Float32 depths across 4,947 regions of Split. It also collapses a deferred house, travels to Zagreb, returns and restarts. The matching initial terrain digest is `cd5d04970d0adf2828ceac36f3b359b6808fb6cabb0f085fbb915530cb6cdb93`. These checks cover selected frames in the same browser. Different fonts, browser engines and every animation frame remain outside that guarantee.

Run from the project root, keeping performance runs separate from other tests.

```sh
previous="$HOME/projects/pixDalmatia-backup-953c9ec.OcJt6Y"
node tests/terrain.cjs
node tools/check-content.cjs
python3 tests/render_parity.py "$previous" --full
python3 tests/ground.py
python3 tests/performance.py "$previous" --runs 3
python3 tests/camera_pan.py "$previous/dist/index.html"
python3 tests/camera_pan.py
```

The Playwright tests use Firefox. Python `psutil` enables the Linux memory sample. Use `--headed` on the performance test for a visible desktop run. [Testing](testing.md) covers the template check and other suites.

1. **Verify the crash on physical phones first.** On the lowest-memory iPhone and Android devices available, cold-start, zoom to 20%, cross the harbour, jump to Trogir, cause a collapse, travel to another area and return. Repeat for ten minutes. Record reloads, memory peaks and long frames. A desktop viewport cannot reproduce mobile memory pressure or thermal limits.
2. **Focus next on cold jumps and wide views.** The first view after a large zoom or teleport must produce all visible cells synchronously. At 20% zoom, profile `prepareGround`, `drawActor`, `MapClouds.draw` and canvas memory on those devices. Spread work for known destinations across the existing transition, preserving the final pixels. Recheck peak memory and pixel parity before increasing any cache.
3. **Reduce remaining startup work.** Measure Split planning and ground construction separately. Move deterministic layout work out of startup first, retaining the current file-based entry point and validating tile, object and image equality against the backup.
