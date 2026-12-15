# Split block template

## First exercise for a local model

This exercise adds a small courtyard in the shipped 1475 × 630 city using two props already in the game. Give the model the prompt below. A chat-only model can return four JavaScript insertions. An editor agent can apply them in a scratch copy of the project.

From the pixDalmatia directory, make a scratch project and use it as the editor’s working directory. The checker gives you the starting tile count.

```sh
trial_dir="$(mktemp -d)"
cp -R dist tools templates "$trial_dir/"
cd "$trial_dir"
pwd
node tools/check-content.cjs
```

```text
This is a plain-chat JavaScript exercise. Your entire input is below.
Return exactly two fenced JavaScript snippets for me to paste. All values
and function signatures needed for the answer are here.

Design a courtyard named "Net Menders’ Rest" just south of a road.
The rectangle includes columns 112 through 116 and rows −7 through −1.
The walking destination is tile (114,-4).

Snippet 1 is one object literal with a trailing comma for the sites array:
{name:"...", approach:[tileX,tileY], bounds:[west,north,east,south]},
West and north are inclusive. East and south are exclusive.

Snippet 2 is three JavaScript calls in drawing order:
- Pave the entire rectangle with fill(x,y,width,depth,"q").
- Add the olive tree with place("olive",x,y,width,depth,"t").
  It occupies two columns and two rows starting at (112,-3).
- Add the bench with place("bench",x,y,width,depth,"m").
  It occupies two columns and one row starting at (115,-6).
Keep column 114 open from the road at (114,-10) to the destination.
```

In `dist/split.js`, insert the site entry on its own line immediately before the site named `Voćni trg`. Paste the three calls immediately before `const rows=grid.map(r=>r.join(""))`. If your model has an editor, give it these insertion points and ask it to make the edit in the scratch project.

Run `node tools/check-content.cjs` again and open the scratch copy’s `dist/index.html`. To check the exact plot, paste this into the browser console. It prints columns 111–116 of each row, including one tile immediately west of the courtyard.

```js
for (let y = -10; y <= 0; y++) console.log(y, Split.rows[y-Split.north].slice(111-Split.west, 117-Split.west));
```

Before the exercise, rows −7 through −1 read `pppppp`. Afterward, row −6 should read `pqqqmm`, rows −3 and −2 should read `pttqqq`, and the remaining courtyard rows should read `pqqqqq`.

In the scratch game, expand **Split map**, select **Net Menders’ Rest**, and choose **Walk here**. At (114,-4) the location heading should show the new name. The olive should fill (112,-3) through (113,-2), the bench should fill (115,-6) and (116,-6), and you should be able to walk straight back to (114,-10). The two props occupy six walkable tiles, so subtract six from the starting mainland count. A passing connectivity check alone cannot confirm you placed both props on the requested tiles.

## First Kaptol exercise

Give a smaller model the prompt below and `dist/zagreb.js`. The whole change fits in a site and three placement calls. Try it in a scratch copy before applying it to your game.

```text
Add a named court called Olive Seat to the Kaptol map in dist/zagreb.js.
Edit only that file. The court covers x=2–4 and y=7–12 on the west lawn.
Add one entry to sites with approach [3,10] and bounds [2,7,5,13].
Immediately before const rows, pave the court with fill(2,7,3,6,"q"),
place a 2×2 olive at (2,7) using code t, and place a 2×1 bench at
(2,12) using code m. Leave x=4 and the approach tile open.
Keep the cathedral and arrival point where they are.
```

Run `node tools/check-content.cjs` from the project root. In the game, fly from Split to Zagreb, open **Zagreb map**, and select **Olive Seat**. Walking there should display the court name. For columns 2–4, rows 7 and 8 should read `ttq`, rows 9–11 should read `qqq`, and row 12 should read `mmq`. Walk back to **Kaptol · Return to Split** and check that the return action still appears. [Kaptol terrain guide](split-authoring.md#extending-zagreb)

## Brief for your own district

Fill the brackets with values from the current map. For a historic location, include one real street or landmark relationship to preserve. For a custom prop, describe its silhouette, what it looks like from the approach, and which tiles its supports occupy. The [authoring guide](split-authoring.md) explains the map helpers and the [Dyers’ Court patch](split-dyers-court.patch) shows how to extend the boundary and draw a new prop.

```text
Build [district name] in pixDalmatia. From [existing street and tile],
the player should walk past [recognisable feature] to [approach x,y].

Plot: [west, north, width, depth]. City size after the edit: [width × height].
Ground: [surface code and rectangle]. Keep [existing walking route] open.
Props: [type, x, y, width, depth, tile code for each solid object].
Map entry: [name, approach, bounds]. Use integer tile coordinates.

Work in dist/split.js. Pave first, place the props, then check the final
rows. If the brief calls for new art, add its mesh in dist/dalmatia.js.
Check that [tile] is open, [tile] is blocked, and the hero can return
to [street]. Run node tools/check-content.cjs and report the result.
In the browser, use Split map → Walk here and check the arrival view.
```

## Filled example

| Decision | Dyers’ Court |
| --- | --- |
| Arrival | Walk east through (263,24) to the public approach (271,26). |
| Bounds | Extend the finished 1475 × 630 map to 1487 × 630. |
| Ground | The limestone court spans x 266–275 and y 25–31. The main road crosses the new strip at y 23–25. |
| Silhouette | Two stone dye vats carry wooden drying rails. Roof terraces enclose the north and south ends. |
| Close detail | Lower the coloured surface slightly inside each pale rim. Hang three strips of fabric from the rail. |
| Collision | Block (267,28) and (273,28). Leave the approach and the lane between vats open. |
| Result | Dyers’ Court appears on the expanded map. Both the outward and return journey use the existing walking controls. |

## Waterfront briefs

For a shoreline extension, name the vessel that should reach it and give separate tiles for the sea approach and the public landing. For a moving landmark, identify the fixed footprint, the part that moves and the viewpoint where its motion should be visible. The Outer Mole and Hotel Marjan provide working examples. [Waterfront authoring notes](split-authoring.md#waterfront-examples)
