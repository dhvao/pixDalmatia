# Buildings and props

Every building, tree and bench is a small piece of JavaScript that pushes faces into a mesh. This page explains the drawing tools, the scale, how to make a building look like a real Split building, and how to place buildings so they read as a believable neighbourhood.

## The camera and what you can see

The view is a fixed isometric view from the **south-east**, looking down. On screen, +x runs to the right and down, +y runs to the left and down, and +z is up.

`World.surface` drops any face that points away from the camera. In practice:

- **Visible:** the **south** wall (+y), the **east** wall (+x) and the **top**.
- **Never drawn:** the north wall, the west wall, the underside.

So doors, windows, shop signs, balconies, awnings, air conditioners and every other detail belong on the south and east faces. A detail on the north or west wall costs nothing but is never seen. A gable roof should run east–west so its slopes face south, or north–south so its gable end faces the street.

## Drawing tools

All from `World` (also re-exported locally in each art file):

| Call | Draws |
| --- | --- |
| `box(mesh, x, y, z, w, d, h, material, light=1, rotation=0)` | A box **centred** on x,y with its base at z. w along x, d along y, h up. `rotation` turns it about the vertical axis. |
| `lathe(mesh, x, y, z, rings, sides, material, rotation=0, stretch=1)` | A round solid. `rings` is a list of `[height, radius]` from the bottom up. Use it for towers, silos, tree crowns, domes, columns. `stretch` makes it oval. |
| `surface(mesh, [a,b,c,d], material)` | One four-cornered face from points `[x,y,z]`. Corner order decides which side is the front; a face drawn the wrong way round disappears. For roofs and slanted panels draw both orders if unsure (see `both` in `regional-art.js`). |

Inside an art function you normally define a helper that works from the footprint centre:

```js
const cx=x+w/2, cy=y+d/2;
const B=(dx,dy,z,width,depth,height,m)=>box(mesh,cx+dx,cy+dy,z,width,depth,height,m);
// south wall face is at dy = +depth/2, east wall face at dx = +width/2
```

A detail sits on a wall by placing a thin box just outside it: for a body of depth `bd`, a window on the south face is `B(u, bd/2+.01, z, .5, .05, .55, glass)`.

## Materials

```js
const mat=(color,texture="fine")=>({color,texture,coastal:true});
const render=mat([234,214,178],"stucco");
```

`color` is `[r,g,b]`. `texture` must be one of: `fine, stucco, ashlar, brick, pantile, pavers, earth, grass, stone, cliff, water, brook, adriatic` (the checker rejects anything else).

| Texture | Use for |
| --- | --- |
| `stucco` | Rendered walls, concrete |
| `ashlar` | Cut stone, quays, old walls |
| `brick` | Brick or bare concrete block |
| `pantile` | Terracotta roofs |
| `stone` | Natural rock, cliff faces |
| `fine` | Glass, metal, painted parts, cloth, leaves (flat colour) |

Shading is automatic: the same colour looks lighter on top and darker on the east wall. Very light colours on large surfaces read as white blocks; Split's limestone and concrete are warm greys and creams, not pure white.

## Scale

| Thing | Size in tile units |
| --- | --- |
| One tile | 1 × 1 (about 4–5 m of the real city, compressed) |
| The hero | about 2.4 tall to the top of the helmet |
| Old-town storey | 1.38 (`house`) |
| Modern storey | 0.84–1.0 (towers 0.84, slabs 0.9, blocks 0.98) |
| Door | 0.4–0.6 wide, 0.9–1.2 tall |
| Window | 0.45–0.6 wide, 0.5–0.7 tall |
| Balcony slab | 0.08–0.1 thick, projects 0.5–0.7 |
| Parapet / railing | 0.35–0.45 tall |
| Street tree | about 2.5 tall; pine up to 3.8; cypress 3.6–5 |
| Bench | 2 × 1 tiles |

Keep the footprint a little larger than the walls: the walls of a 6 × 5 block are typically 5.5 × 4.4, which leaves room for balconies and eaves inside the footprint.

## Writing a building type, step by step

1. **Pick the module.** East Split types go in `east-split.js`, Solin and the hills in `solin.js`, small street props in `details.js`, old-town and Split landmarks in `dalmatia.js`. Each has a `draw` that dispatches by `o.type`.
2. **Write the function** from the ground up: plinth, body, then floor by floor (window band, balcony, parapet, awning), then the roof and things on it.

   ```js
   function kiosk(mesh,o) {
     const {x,y,w,d,variant:v}=o, cx=x+w/2, cy=y+d/2;
     const B=(dx,dy,z,l,s,h,m)=>box(mesh,cx+dx,cy+dy,z,l,s,h,m);
     const body=w-.3, depth=d-.3;
     B(0,0,.05,body,depth,1.5,mat([226,192,74]));          // body
     B(0,depth/2+.01,.6,body-.4,.05,.6,glass);              // south window
     B(0,depth/2+.25,1.3,body+.2,.5,.08,awnings[v%awnings.length]); // canopy
     B(0,0,1.55,body+.1,depth+.1,.1,metal);                 // roof
   }
   ```
3. **Register it** in the module's dispatch (`types` object in `east-split.js` and `details.js`, a `case` in `solin.js`, an `if(type===...)` in `dalmatia.js`) and in the module's exported `types` list. The checker uses that list to insist every type is placed at least once and draws valid faces.
4. **Place it** with `place("kiosk",x,y,2,2,"h",variant)` at a spot that `clear(...)` approves.
5. **Check:** run the checker, then look at it in the game at 50% and 100% zoom from the south-east. Walk behind it: its south wall should hide the hero.

### Variety without randomness

Never use `Math.random()`. The city must be the same on every load (the tests depend on it). Use the `variant` number and `World.noise(a,b,c)` (returns 0…1, the same every time for the same numbers):

```js
const r=k=>noise(v,k,71);          // a different stable number for each k
const floors=11+Math.floor(r(1)*6); // 11–16 floors
if(r(30+f)>.62) acUnit(...);       // an AC unit on about 38% of floors
```

Give each placed copy a different variant (the planners use `noise(x,y,…)*997`).

### Performance

The whole Split mesh is about 290,000 faces and bakes in under a second. Budget per building: a family house ~170 faces, a block ~400, a tower ~450, a big landmark up to ~400. Prefer one long box for a window band over many small windows; use small boxes only on the faces that read up close. Measure with the stats loop in [Recipes](recipes.md#measure-the-mesh-cost).

## What makes it look like Split

Real places, not generic towns. Before you design, decide which part of the city the building belongs to and copy that area's features.

| Area | Real character | In this game |
| --- | --- | --- |
| Old town, Varoš, Lučac | Stone and rendered houses, terracotta roofs, green shutters (grilje), narrow lanes, palms on the Riva | `house`, `terrace`, `wallHouse` in `dalmatia.js` |
| Bol, Lokve, Gripe | 1950s–60s four- and five-storey blocks with hipped tile roofs, ochre/cream render, iron balconies, shutters, ground-floor shops | `bolBlock` |
| Lokve, Blatine | Tall pale residential slabs of eight to thirteen floors packed close together, the block the Hajduk crest is painted on: long balcony bands with coloured parapets, loggias or ribbon windows, shops or pilotis below, lift towers and aerials above; every one different | `tallSlab` (the planner packs these first in the `lokve` zone) |
| North of Manuš (where Koteks stood) | Plain white apartment blocks, each its own building: three to seven floors, different whites, shutters, balconies, roofs and ground floors | `whiteBlock` |
| Visoka, Smrdečac, Lokve towers | 1970s–80s point towers, 11–16 storeys, corner balconies with coloured panels (orange, brown, red, blue), crowded roofs with lift rooms and aerials | `pointTower` |
| Split 3, Mertojak | Long slabs with deep loggias, roller awnings (tende) dropped at different heights in orange, green, blue, privacy screens between flats, pilotis; stepped terraces with planters | `galleryBlock`, `steppedSlab`, and the named `splitCruiser`, `splitSlab`, `splitLoggias` |
| Žnjan, Pazdigrad, Trstenik, Kila | Two- and three-storey family houses in walled yards; flat roof terraces with solar water heaters and tanks; unfinished top floors with rebar; garages; palms and citrus in the yard; recent white apartment blocks with glass balconies | `familyHouse`, `newBuild` |
| Kampus | Angled white library, glass faculty buildings, student residence | `campusLibrary`, `campusFaculties`, `campusFesb`, `campusResidence`, `faculty` |
| Firule | KBC Split hospital: long white wards, ribbon windows, helipad; behind the sandy cove the clay courts of Tenis centar Firule; Hotel Park (1921) at the corner of Bačvice: pale rusticated stone, blue shutters, palm terrace | `hospital`, `clayCourt`, `centreCourt`, `tennisClub`, `hotelPark` |
| Solin | River town: family houses and small blocks, Gospin otok church, mills | `familyHouse`, `bolBlock`, `gospaOtok`, `stoneMill` |
| Salona | Low broken Roman walls with square towers, the octagonal towers of the Porta Caesarea, basilica foundations, sarcophagi | `salonaWall`, `salonaTower`, `portaCaesarea`, `basilicaRuin`, `antiquity` |
| Hills (Kozjak, Mosor, Klis) | Grey karst, pines, olive terraces with dry-stone walls, small villages; Klis fortress stepped up a rock | `karst`, `pine`, `olive`, `stoneWall`, `ridgeFace`, `klisFortress` |

Details that make a modern Split building believable (use several, not all, and vary them by variant): roller awnings in faded colours, air conditioners on balconies, satellite dishes, laundry on a line, plant pots, aerials and water tanks on the roof, shop fascias with a canopy at street level, a car or scooter outside, bins at the kerb.

## Landmarks on a hill

The walking grid has no ground height: the hero always stands at z 0. A landmark that sits higher than the street (Klis) is therefore drawn on a hill made of mesh, and its **whole footprint, hill included, is solid**. The public approach is at the foot of a stair or road, outside the footprint. See `klisFortress`:

1. Four sloping `surface` faces from the footprint edge (z 0) up to a plateau (z 2–3), plus a flat top. Emit both corner orders so the visible ones survive culling.
2. Draw the building on the plateau, adding the plateau height to every z.
3. Put pines, rocks and dry patches on the south and east slopes, at the height of the slope where they stand, and keep them clear of the stair.
4. A stair of stepped boxes from the street up the south slope to the gate, with low side walls.
5. `place(type,x,y,w,d,"c")`, then a paved forecourt and the site approach just south of the footprint.

Real colours matter more than detail: Klis is pale grey-white limestone, while the walls of Tvrđava Gripe are dark weathered grey (about `[122,118,106]`) with a lighter rounded cordon and dry grass above. Avoid tan or yellow stone for them. Gripe stands on level ground; its outline is `gripeTrace` in `east-split.js`, shared with its ruin.

## Placing buildings

### One building

```js
if(clear(x-1,y-1,w+2,d+2)) place("bolBlock",x,y,w,d,"h",variant);
```

Checking a one-tile ring around the footprint keeps eaves off the pavement and leaves a path round the building.

### A whole district: the planner

`EastSplit.pack({place,clear}, regions, zoneOf, {avoid, anchor, passes})` fills open ground with buildings chosen by district:

- `regions`: rectangles `[west,north,east,south)` to fill.
- `zoneOf(x,y)`: returns a key of `mixes` (for example `"visoka"`, `"coast"`, `"solin"`, `"village"`).
- `mixes[key]`: weighted list of building types, e.g. `[["pointTower",4],["galleryBlock",3],["familyHouse",3]]`.
- `sizes[type]`: footprint range and the open margin to keep around it.
- `avoid`: rectangles to leave empty. `anchor`: the share of tiles tried (lower = sparser).
- `passes`: `[0]` places only large types (towers, slabs, terraces, new builds), `[1]` places everything with smaller fallbacks. `EastSplit.plots` runs pass 0, then courts and car parks, then pass 1, so the big buildings get space first and houses fill the gaps.

To add a district style: add a key to `mixes`, return it from your `zoneOf`, and call `pack` from your build. To add a building type to the planner: add it to `types`, `sizes` and a mix.

### Around the buildings

- `Details.amenities(api, placed)` adds something in front of each building (court, car park, playground, bins or a scooter) and planting at its east corner.
- `Details.scatter(api, area, seed, density)` sprinkles cypress, oleander and agave on lawns, cats on paving and gulls on quays and beaches. Cats and gulls have no collision.

### Rules of thumb for a real-looking district

- Towers and slabs need space around them; houses sit closer together.
- Put the biggest buildings on the main roads and the houses behind.
- Leave some blocks open for a court, a car park or a playground.
- Use one dominant type per district plus two or three minor ones. A district where every type is equally common looks random.
- Change colours by variant, not by type: twenty towers in five schemes look like a real estate, twenty identical ones look copied.
