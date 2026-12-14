# Guide for AI models working on pixDalmatia

This folder is written for language models, including small local ones, that edit this game. It tells you where things are, how the pieces fit, and exactly how to make common changes without breaking the city. Read this page first, then the page for your task.

| Your task | Read |
| --- | --- |
| Find which file does what | [Codebase map](codebase.md) |
| Change land, coast, roads, rivers, paths or add a district | [Terrain and the tile grid](terrain.md) |
| Draw a new building or prop, or place buildings realistically | [Buildings and props](buildings.md) |
| Walking, combat, traffic, driving, sailing, flight, clouds, map, character | [Game mechanics](mechanics.md) |
| A step-by-step change with code you can copy | [Recipes](recipes.md) |
| A checker error you do not understand | [Recipes → Troubleshooting](recipes.md#troubleshooting) |

The older guides still apply: [architecture](../architecture.md), [map notes and landmark table](../maps.md), [testing](../testing.md), [authoring guide](../../templates/split-authoring.md) and the [exercises for small models](../../templates/split-block-brief.md).

## Ten rules that prevent most mistakes

1. **The game is plain JavaScript in `dist/`.** There is no build step, bundler or npm install. Every file is a classic script that defines one global (`const Split=(()=>{...})()`). Load order is the `<script>` order in `dist/index.html`. A module can only use globals defined by files loaded before it.
2. **One tile = one integer cell.** `x` grows east, `y` grows south. Negative coordinates are normal (Poljud is around y −40, Solin around y −130). Height is `z`. A tile's centre is `x+.5, y+.5`.
3. **Ground first, then solid things.** `fill(x,y,w,d,code)` paints tiles. `place(type,x,y,w,d,code,variant)` registers something to draw and also paints its footprint with `code` (use `null` to leave the ground as it is). Later calls overwrite earlier ones.
4. **Never paint over a road.** Roads (`r`) are stamped early from centre lines. A later `fill` or `place` over them breaks the "Blocked carriageway" check. Use a guarded fill that skips `r` and `v` (see `pave` in `dist/solin.js`).
5. **Every walkable tile must be reachable from the Pjaca.** Enclosing a lawn with buildings creates an "Isolated city floor". `Details.seal` turns such pockets into unwalkable grass automatically, but a named destination inside a pocket will still fail.
6. **Every named site needs an approach tile that is walkable, reachable, and inside its own bounds**, and not inside the bounds of a site listed earlier.
7. **Only south (+y), east (+x) and top faces are seen.** The camera looks from the south-east. Put doors, signs, balconies and detail on the south and east walls. North and west faces are culled and never drawn.
8. **Keep buildings off the asphalt.** The mesh of a building, including balconies and canopies, must not overhang a road tile. Keep at least one tile of lawn or paving between a building footprint and a verge.
9. **Run the checker after every change:** `node tools/check-content.cjs`. It must end with `... passed.` Then run `sh tools/check-templates.sh`.
10. **Change one thing at a time.** Make the smallest edit, run the checker, look at it in the browser, then continue.

## The working loop

1. Find the code with a search, not by guessing: `grep -n "Kopilica" dist/*.js`.
2. Print the tiles of the area before you edit (see [Terrain → Looking at tiles](terrain.md#looking-at-tiles)).
3. Make the edit.
4. `node tools/check-content.cjs` from the project root.
5. Open `dist/index.html` in a browser. Open **Split map**, pick the place, **Walk here**, and look at it at 50% and 100% zoom.
6. If the change added walkable tiles, update the tile counts quoted in `README.md`, `docs/maps.md` and the templates.

### Commands on Windows

`node` may not be on the PATH. Python Playwright ships its own Node, which works:

```sh
PW=$(python -c "import playwright,os;print(os.path.dirname(playwright.__file__))")/driver
"$PW/node.exe" tools/check-content.cjs
PATH="$PATH:$PW" sh tools/check-templates.sh
```

The browser suites in `tests/` launch Firefox. If only Chromium is installed (`python -m playwright install chromium`), run them from a copy in which `.firefox` is replaced by `.chromium`.

## Words used in this guide

| Word | Meaning |
| --- | --- |
| Area | A playable map with its own grid: `Split` (the whole region including Kaštela, Solin and the islands) or `Zagreb`. |
| Tile, cell | One grid square. Its character code decides the ground and whether you can walk on it. |
| Footprint | The rectangle of tiles an object occupies, `x,y,w,d`. |
| Site | A named destination with an `approach` tile and optional `bounds`. Sites fill the map's destination list and name the place you stand in. |
| District | A fallback place name for tiles outside every site's bounds (`Neighbourhoods.district`, `Solin.district`, `Kastela.district`). |
| Mesh | The list of four-cornered faces that the renderer bakes into the scene. |
| Variant | A number passed to `place` that an art function uses to vary colours and details. Use a different variant for each copy of a building. |
| Planner, packer | `EastSplit.pack`: places many buildings by district rules instead of one `place` call each. |
