# Terrain and the tile grid

The finished Split area is a grid of 1475 columns × 630 rows. `Split.west=-1210` and `Split.north=-360` give x −1210…264 and y −360…269 (the southwest holds Čiovo and the southern Split Channel). The authored map starts at y −300 before `Stretch` widens Kaštela Bay by 60 rows. Each tile character controls the ground rendering, movement and chart colour.

Objects (houses, trees, benches) are drawn separately from the tiles, but their footprint is also written into the grid so that collision and the map agree with the art.

## Tile codes

| Code | Ground | Walkable | Typical use |
| --- | --- | --- | --- |
| `p` | Grey-brown paving | yes | Old town alleys, lots |
| `s` | Pale stone street | yes | Roman streets, lanes made with `lane(...,"s")` |
| `q` | Light square paving | yes | Squares, forecourts, plazas, courts |
| `k` | Quay stone | yes | Harbour edges |
| `j` | Pier / jetty / footbridge | yes | Piers into the sea, bridges over the river |
| `g` | Grass | yes | Lawns, parks, hills, open land |
| `a` | Sand | yes | Sandy beaches |
| `e` | Pebbles / earth edge | yes | Pebble beaches and shore edges. Roads are **not** stamped over `e`. |
| `b` | Earth path | yes | Footpaths, worn ground at ruins |
| `o` | Red running track | yes | Poljud track |
| `r` | Asphalt carriageway | yes | Roads (stamped by the road builder only) |
| `v` | Pavement / verge | yes | Pavements beside roads, car parks |
| `u` | Runway | no | Airport runway |
| `f` | Apron | no | Airport apron |
| `i` | Grass, closed | no | Airport infield and sealed pockets |
| `d` | Paving | yes | Zagreb only |
| `~` | Sea or river | no | Water. Boats can sail here. |
| `h` | (keeps ground) | no | House or building footprint |
| `w` | (keeps ground) | no | Walls, ramparts |
| `c` | (keeps ground) | no | Monuments, landmarks, rock, posts |
| `m` | (keeps ground) | no | Furniture: benches, bins, stalls, parked cars |
| `t` | (keeps ground) | no | Tree trunks |

The walkable list lives in `split.js` (`walkable`), the ground list in `groundCodes`, the map colours in `mapColors`, and the ground materials in `paving` in `dalmatia.js`. A new ground code needs an entry in all of them.

## The helpers

All of these are passed into `build` functions as an object, for example `build({fill,place,tile,lane,terrace,clear})`.

| Helper | What it does | Notes |
| --- | --- | --- |
| `fill(x,y,w,d,code)` | Paints columns x…x+w−1 and rows y…y+d−1 | **w, d are width and depth, not end coordinates.** Overwrites everything, including roads. |
| `place(type,x,y,w,d,code,variant)` | Adds an object to draw at that footprint and paints the footprint with `code` | `code=null` keeps the tiles (for things you can walk under or over). |
| `tile(x,y)` | Reads the current code | Returns `undefined` outside the grid. |
| `lane(points,size,code)` | Paints a `size`×`size` brush along a polyline | Used for paths: `lane([[0,48],[-6,44]],2,"s")`. Also overwrites roads. |
| `terrace(x,y,length,depth,seed)` | A row of old-town `house` objects with varied widths | Old town and Varoš only. Gives terracotta roofs. |
| `clear(x,y,w,d)` | True if every tile is `p` or `g` and the rectangle overlaps no named site | From `neighbourhoods.js`. Use it before placing anything in the city. |
| `landscape(x,y,w,d,code)` | Like `fill` but only on open ground | Local helper in `city-plan.js`. |
| `fixtures(type,points,w,d,code)` | Places a prop at each point if the ground is open | Local helper in `city-plan.js`. |
| `pave(x,y,w,d,code)` | Like `fill` but skips `r` and `v` | Local helper in `solin.js`. Copy it when you paint near roads. |

## Looking at tiles

Before editing, print the area. In the browser console with the game open:

```js
{ const [west,north,width,depth]=[150,-140,30,12];
  for(let y=north;y<north+depth;y++) console.log(y, Split.rows[y-Split.north].slice(west-Split.west, west-Split.west+width)); }
```

Each printed line starts with its y. The first character is the tile at `west`.

## Shape of the land

- **The Split peninsula** is the land between two shore profiles in `neighbourhoods.js`: `upper` (north shore) and `lower` (south shore). Each is a list of `[x,y]` points from west to east; `shore(x,points)` interpolates between them. The loop at the top of `Neighbourhoods.build` fills every sea tile between them with `g`, `p` or `e` depending on the place.
- **Kaštela and the airport** come from `Kastela.terrain`: a coast line (`coast`, read with `coastY(x)`) from the western road join at x −704 to Solin, land from the north edge down to it. `Kastela.build` lays the towns (`town`), Divulje (`west`), the houses and fields behind them (`inland`), the beaches and neighbourhoods between them (`coastalNeighbourhoods`), and Marina Kaštela (`gomilicaMarina`) and the airport (`airport`, authored in its old frame and moved by `Kastela.shift`). Vranjic is built after the stretch by `Kastela.vranjic`. The airport road continues west through Resnik to Trogir.
- **North-east of Split** (Solin, Mravince, Klis, the Mosor foothills) comes from `Solin.terrain`: the inland strip runs from the northern grid edge down to y −80 for x 160…264. `Solin.build` stamps the extended Jadro, new districts, and solid ridges at Klis and in the Mosor foothills.
- **Trogir and Čiovo** use traced coastlines in `Ciovo.build` after the Kaštela Bay stretch. The roads and bridges connect Čiovo to the mainland.
- **Beyond the east edge** `Dalmatia.hinterland` draws hills (mesh only, no tiles) along every row whose last column is land.
- **Beyond the other edges** the sea continues, and `MapClouds` draws a cloud layer where the camera looks past the grid. `Split.cloudBanks` also feathers clouds over the closed approaches west of Trogir and behind Klis.

Holes in the ground are filled once the map is laid out (`split.js`, just before `Sailing.swimBoundaries`): a single tile of sea cut into a quay, pavement or road, or shut in by land all round, and a pocket of up to 30 tiles shut off from the open water with a pebble edge (as once between Škver and Brodarica). Each takes the ground beside it, in both `grid` and `surfaces` (`surfaces` decides what is drawn; a tile changed only in `grid` is walkable but still looks like water). Rivers crossed by roads, sandy lagoons, walled basins, hulls and bridge decks keep their water.

The shoreline is rounded automatically. Where a land tile of `e`, `g`, `a` or `b` meets water, `Dalmatia.ground` moves the shared corners towards the contour and adds a shallow rim. Paving (`k`, `q`, `p`) meets water as a straight quay edge.

## Roads

Roads are centre lines, not painted rectangles.

- Lists of centre lines: `Neighbourhoods.streets` (it also includes every traffic loop, `CityPlan.streets`, `Kastela.streets` and `Solin.streets`). Each line is `[[x,y],[x,y],...]`. Coordinates may be fractional.
- `roads()` in `neighbourhoods.js` stamps **asphalt `r` within 2 tiles** of the line and **pavement `v` from 2 to 3.7 tiles**. Solin’s local streets use 1.4 tiles of asphalt on either side of the centre line and pavement out to 2.6 tiles. It only stamps over `g s p v r q a`, and only where `y<0` or `x>=87` (the old town is never touched).
- Roads are stamped **early** in the build. Everything placed later must avoid `r` (and should avoid `v` for buildings).
- At the very end `finishRoads()` adds lane dashes, crossings at listed points, street lamps and street trees on the verges.
- The checker walks every street line and asserts the full authored carriageway is `r`. If you `fill`, `lane` or `place` over a road you get `Blocked carriageway at x,y`.
- Roads cannot cross `e`, `~` or solid tiles. To continue a road across a beach strip, change that strip to `g` before `roads()` runs (that is what `Solin.terrain` does).

To add a road, add a centre line to the right `streets` list. To give it traffic, see [Mechanics → Traffic](mechanics.md#traffic-and-the-44).

## Water inland: the Jadro

`Solin.build` shows how to put a river through existing ground:

1. A centre line `jadro` (east to west) and a half width per x (`halfWidth`).
2. For each tile within the half width: if it is `r` or `v`, keep it (that becomes a bridge deck) and remember it; otherwise `fill(...,"~")`.
3. For each bridge tile with water beside it, `place("bridgeRail",x,y,1,1,null,side)` draws a parapet on that side.
4. An island is land put back inside a wide part of the river (an ellipse of `g`), reached by footbridges: a column of `j` tiles across the channel and a `footbridge` object drawn over them.

Rules for rivers: the river must reach existing sea or end in a pool, keep at least one road or footbridge crossing so both banks stay connected, and do not cut a named site's approach off. Small boats can enter wide river water, so keep it narrow (≤3 tiles) unless you want that.

## Names: sites and districts

A **site** is `{name, title?, approach:[x,y], bounds?:[west,north,east,south], labelOffset?, mapOverview?}`.

- `approach` is the integer tile the hero walks to. It must be walkable, reachable and leave room for the boots.
- `bounds` are inclusive west/north and **exclusive** east/south.
- `roomAt(x,y)` returns the first site in the combined list whose bounds contain the point. The order is: `split.js` sites, `CityPlan.sites`, `EastSplit.sites`, `Neighbourhoods.sites`, `Solin.sites`, `Kastela.sites`, then ports, berths and the wreck. The checker asserts that every site's approach returns its own name, so an approach must not fall inside an earlier site's bounds.
- `mapOverview:true` shows the site on the zoomed-out chart.
- Outside every bounds, the name comes from `Solin.district`, then `Kastela.district`, then `Neighbourhoods.district`, then the old-town rules in `roomAt`.

Put a new site in the array of the module that builds the place. If the module is new, add its sites to `reservedSites` in `neighbourhoods.js` (so the planners do not build on it) and push them in `split.js`.

## Reachability and sealing

The checker flood-fills from the Pjaca (18,24) and from each island landing. Every walkable tile must be reached. Dense placement can enclose a patch of lawn, so `Details.seal` (called in `split.js` after `Neighbourhoods.build`) turns every unreachable walkable tile into `i`. That keeps the checker happy but it does not help a site whose approach is enclosed: open a gap instead.

## Growing the map

- **East:** increase `width` in `split.js`. Columns beyond the old edge start as sea. Fill the new ground in a build function, continue at least one street across the old edge, and keep `EastSplit.eastSeam` (x 256–263, y 18–37) free so the Dyers’ Court example still joins the grid. See `templates/split-dyers-court.patch`.
- **West or north:** change `west`/`north` **and** `width`/`height` together so existing coordinates stay where they are.
- After growing, update the map counts in the docs and the default-width assertion in `tools/check-content.cjs` if the default map changed.

## Mistakes that the checker reports

| Message | Usual cause | Fix |
| --- | --- | --- |
| `Blocked carriageway at x,y` | A `fill`, `lane` or `place` after `roads()` covered a road tile | Use a guarded fill (`pave`), move the prop, or shorten the street |
| `Isolated city floor at x,y` | A walkable pocket enclosed by solids, added after `Details.seal` ran | Open a gap or move the code before the seal |
| `No route to <site>` | The approach is enclosed or on water | Move the approach or open a path |
| `Body clips scenery on route to <site>` | A one-tile gap between solids on the route is too tight diagonally | Widen to two tiles or move the prop |
| `roomAt(...) !== <site>` (assert equal on names) | The approach lies in an earlier site's bounds, or outside its own | Move the approach or reorder/resize bounds |
| `<type> over asphalt at x,y` | The building mesh hangs over a road | Leave a lawn tile between footprint and verge, or shrink the mesh |
| `Unexpected Split landmark surface` | A fixed tile the checker expects changed | Do not change the old landmarks, or update the expectation if it was deliberate |
