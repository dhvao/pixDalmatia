# Building another piece of Split

For a first edit, use the [one-file courtyard exercise](split-block-brief.md#first-exercise-for-a-local-model). It fits in a chat prompt and uses shipped art. For a district that needs more land or a new prop, use the [fillable brief](split-block-brief.md#brief-for-your-own-district) and the [Dyers’ Court patch](split-dyers-court.patch).

Run `node tools/check-content.cjs` from the project root before editing. Record the reachable-tile count. For a small context, give the model the filled brief, the plot’s rows, and the nearby `fill` and `place` calls from `dist/split.js`. Include a matching branch of `Dalmatia.draw` when the assignment needs a new silhouette.

To inspect a plot, open `dist/index.html` and paste this into the browser console. Set the first four numbers to your proposed footprint. Each printed line starts with its y coordinate. The leftmost character is the tile at `west`.

```js
{
  const [west, north, width, depth] = [111, -10, 6, 10];
  for (let y = north; y < north + depth; y++) {
    console.log(y, Split.rows[y-Split.north].slice(west-Split.west, west-Split.west+width));
  }
}
```

Use the tile key below to find an open approach. Also read nearby `place` calls for archways, balconies and other scenery above the walking surface. A chat-only model can return snippets and insertion points. An editor agent can apply them in a scratch copy and run the checker there.

## 1. Read the existing block in the game

New games begin on the Pjaca. Expand the city map and inspect the street nearest your proposed extension. Look at the route at 50% zoom and the façades at 100%. The current palace and waterfront are illustrated in the [map notes](../docs/maps.md).

| Question | Read this first |
| --- | --- |
| Where can the hero walk, and what is the neighbourhood called? | In `dist/split.js`, read `fill`, `place`, `terrace`, the calls that stamp the map, `walkable`, `sites` and `roomAt`. |
| How do stone, shuttered façades, roofs and the waterfront look? | In `dist/dalmatia.js`, read `house`, `roof`, `arch`, `column` and `draw`. Use a prop already visible in the same neighbourhood as a size reference. |
| How is an interactive figure different from a building? | For a fixed statue, compare the plinth in `split.js` with the bishop in `grgur.js`. For a moving statue, follow `Split.sphinx` and its clear landing tile into `sphinx.js`. The encounter owns health, windup and attack. The model supplies the visible pose. |
| What proves the whole city still connects? | In `tools/check-content.cjs`, find `cityTiles`. It checks every walkable tile, named approaches, palace openings, mesh values and the statue encounter. |

For island terrain, start with `Sailing.stamp` in `dist/sailing.js`. Keep a continuous footpath from the landing to the chapel. Put the mooring in open water with a full tile of water on each side. The checker reports island and mainland counts separately.

## 2. Draw the walking surface first

Use integer tile indices. +X goes east, +Y goes south to the harbour, and Z is height. The centre of tile (271,26) is (271.5,26.5). The player, camera and mesh use continuous world units. A map pin’s `approach` uses integer indices.

`fill(194,25,10,7,"q")` paints columns 194 through 203 and rows 25 through 31. The last two numbers before the code are **width and depth**. Later writes overwrite earlier ones. Lay down paving, then the solid footprints. Retain a walkable route back to the adjacent street.

| Codes | Current meaning |
| --- | --- |
| `p s q k j g` | Walkable alley paving, Roman street, square, quay edge, pier, park lawn |
| `a e b r v` | Beach sand, pebbles, earth paths, asphalt and pavement |
| `h w c` | Solid house, wall or architectural landmark |
| `m t ~` | Solid furniture/market prop, tree, sea |
| `null` as a placement code | Draw the object and preserve the tiles underneath, as with the compass rose or the roof of an arcade. |

For a new ground material, give its tile character a minimap colour in `Split.mapColors` and a material in the `paving` table in `dist/dalmatia.js`. Add the character to `walkable` if the hero can cross it. Existing tile codes already have these mappings.

Stamp the ground occupied by a trunk, wall or pier. Branches, eaves, balconies and high arches can extend over a walkable cell. Covered portions of the hero show a reversed-pixel outline. Movement reserves 0.24 tile on each side of the hero’s centre, so a one-tile lane still works. Never pad a solid footprint a second time to represent shoulder room.

For an eastward extension, increase `width` and extend the streets that should cross the boundary. East Split is filled by a planner (`EastSplit.plots` in `dist/east-split.js`); it leaves x 256–263, y 18–37 open (`eastSeam`) so an eastern district can join the street grid there, as the Dyers’ Court does. Author the new ground where it meets the existing coast in `dist/neighbourhoods.js`. For growth to the west or north, adjust the grid origin as well as its dimensions to preserve the palace coordinates. For changes to the shoreline, review the sea threshold, piers, boats and margins together. Water tiles expose the same animated sea that extends past the terrain.

## 3. Give the block a readable silhouette

For a real location, choose two or three relationships a player can follow on foot. Voćni trg brings the player from the Pjaca past the Milesi façade, across the square toward the octagonal tower and out to the Riva. The seaward wall uses older Roman arches below later dwellings. Keep the important turns and sightlines when you shorten distances. Record your reference and the public approach in the map notes.

Use `terrace(x,y,length,depth,seed)` for a row of houses. The seed controls house widths, setbacks and variants. Keep it fixed while checking navigation. Use a small number of separate `place` calls for the building or object that makes this district recognisable.

For a first block, reuse a shipped prop at its authored footprint. Some meshes use fixed dimensions internally.

| Prop to pass to `place` | Width × depth | Tile code | Ground to leave open |
| --- | --- | --- | --- |
| `bench` | 2 × 1 | `m` | An aisle along its long side |
| `olive` or `palm` | 2 × 2 or 1 × 1, respectively | `t` | A walking tile next to the planted footprint |
| `stall` | 3 × 2 | `m` | The lane in front of the counter |
| `fountain` | 2 × 2 | `c` | A path around the basin |
| `pergola` | 4 × 6 | `null` | The passage underneath. Stamp its four corner posts separately as 1 × 1 `c` tiles. |

The worked example uses `place("dyeVat",195,28,2,2,"m",0)`. This both registers a drawable object and stamps its 2 × 2 solid footprint. The matching branch in `Dalmatia.draw` gets its centre as `cx,cy`. The local `block` helper takes centre offsets, base elevation, width, depth, height and material. `lathe` takes a centre, base elevation and a series of [height, radius] pairs. Build the object from its base upward.

- **House or shop.** Start with the existing limestone or plaster, a pitched terracotta roof and a contrasting opening. Put the sign, counter, shutters or balcony on a visible +X or +Y façade. Keep awnings high enough to see the street.
- **Arcade or gate.** Draw overhead spans with a null code. Stamp each support separately. Walk down the centre, try a diagonal beside a pier, then dash toward the same pier.
- **Harbour detail.** Start from the quay or pier’s existing height. A boat can sit on water with a null footprint because the water already blocks walking. Test where the hero can stand at the edge.
- **Interactive character.** Give the figure a reachable approach with clear sight. Follow Grgur’s separation of static base, animated pose and encounter state. City encounters load with Split and share the existing combat interface. Check waking, aiming, hitting, missing and leaving the area when those behaviours apply.

Check the silhouette before adding small details. At a distance the dyeing frame rises clearly above a broad tub. Up close the contrasting liquid surface and hanging cloth explain its use. Walk behind the landmark and check that its nearest wall hides the hero. Walk back in front and check that the hero is visible. Choose a public approach where the landmark reads clearly.

![The playable Dyers’ Court example, showing two vats, cloth racks and the approach between them](dyers-court.jpg)

## 4. Name the destination and test it

For a rectangular district, put its public approach and naming rectangle together in `sites`. This entry is from the Dyers’ Court example.

```js
{name:"Dyers’ Court", approach:[271,26], bounds:[265,19,277,37], labelOffset:[0,11]},
```

`bounds` means `[west,north,east,south]`. This example covers x 265–276 and y 19–36. `roomAt` returns the first matching bounded site and uses the broader neighbourhood names elsewhere. If two bounds overlap, put the smaller intended district first and retest the older pin. The optional `title` supplies the longer name in the destination list. Adjust `labelOffset` in minimap pixels to move a label while keeping its walking target fixed.

The chart opens larger at the same zoom and position as the corner view. Selecting a destination outside the current view pans to its approach. Zoom out to fit the region and use the location button to return to the player.

Run from the project root:

```sh
node tools/check-content.cjs
sh tools/check-templates.sh
```

To play only the worked example, use a disposable folder:

```sh
project_dir="$PWD"
example_dir="$(mktemp -d)"
cp -R dist "$example_dir/"
(cd "$example_dir" && git apply --check "$project_dir/templates/split-dyers-court.patch" &&
 git apply "$project_dir/templates/split-dyers-court.patch")
node tools/check-content.cjs "$example_dir"
xdg-open "$example_dir/dist/index.html"
```

The example adds **12 columns** and **138 reachable tiles**, giving a total of **152,023** on the sample mainland. From the expanded city map, order travel to (271,26). Walk around both vats, try a click into a tub and return along the road to (263,24). Check the same approach on a narrow screen.

| Symptom | First check |
| --- | --- |
| A worked patch stops applying after the city grows | Recreate the example in a copy of the new city. Move its plot beyond the new boundary if needed, refresh the patch against that base, rerun the template checker, and update the coordinates and counts in its brief. |
| The roof appears but the hero walks through the house | Look at the final row characters after every `fill` and `place`. Compare the stamped footprint with the mesh dimensions. |
| The map pin lands inside a prop | Use an adjacent public tile and verify its `roomAt` result at the tile centre. |
| An open arch blocks the road | Check whether the overhead span stamped the entire rectangle. Mark just the supports. |
| A new area is empty or clipped at the edge | Compare the new bounds, paving runs, object coordinates and the margin geometry. |
| The tile count is correct but the destination looks wrong | Walk the actual approach. The checker validates connectivity and mesh data. A façade can still face away from the camera or hide the path. |

## Waterfront examples

For a liner destination, use Hvar harbour as the reference in `Sailing.stamp`. Leave a continuous walkable route from the quay into town, a long face along the water and enough open water for the liner to turn. Test both the approach and departure. Decorative moored hulls occupy water cells and can close an otherwise usable approach.

For a moving waterfront prop, follow the Hotel Marjan crane. Keep the base in the baked city mesh, give the moving assembly a pivot in world coordinates and draw it with the existing scenery depth check. Inspect it at low zoom with motion both enabled and reduced.

## Extending Zagreb

Start in `dist/zagreb.js`. The 47 × 52 map covers Kaptol, Dolac and Ban Jelačić Square. Coordinates begin at (0,0). Flight arrival and the return action use the centre of tile (35,22). The cathedral takes up x 30–39 and y 4–15. Its public approach is (35,17).

1. Describe one plot with integer west, north, width and depth, then choose a public tile connected to the existing paving. For a small model, provide `dist/zagreb.js` and the [first Kaptol exercise](split-block-brief.md#first-kaptol-exercise) as a format to follow.
2. Add a `sites` entry with its name, approach and, if desired, half-open `bounds`. The game uses this entry for walk orders and the location heading. Put specific names before larger overlapping bounds.
3. Place ground before props. `fill` paints both the visible surface and the walk grid. `place` leaves the surface underneath and marks the footprint. Walkable surfaces include `g`, `p`, `q`, `s` and `d` for open ground and paving, plus `f` and `r` for streets. Use `h`, `c`, `m` or `t` for solid props. Reuse `bench`, `olive`, `lanternPost` and other appropriately sized props in `Dalmatia.draw`.
4. To grow beyond the starter map, increase `width` or `height` and extend an existing walk into the added ground. Keep the origin and the two original approaches stable. A custom building can add its own mesh branch in `Zagreb.build()`.
5. Run `node tools/check-content.cjs`. Fly to Zagreb and walk from Kaptol to the new destination, then return. The check validates tile connectivity and mesh data. Inspect the new view at typical desktop and phone zooms to verify how the building reads in play.

When the assignment is a map extension, keep it entirely in `zagreb.js` if the existing art is sufficient. The area switch and the flight animation will pick up the new ground and destinations on the next reload.
