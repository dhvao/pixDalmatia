# pixDalmatia · Split

Explore Split in an isometric world drawn with coloured characters. New games and restarts begin on the Pjaca. The mainland and sea span **361 × 389 tiles**, with **59,288 walkable mainland tiles** and **1,439 on the islands**.

Follow the Riva west to the fishing boats at Matejuška. Turn inland through Veli Varoš and take Senjska to the pine-shaded terrace at Prva Vidilica. Paths through Marjan’s pines split for Bene on the north shore and the pebble beaches of Kašjuni and Kaštelet to the south. North of the old town, tree-lined roads lead between the Kineski zid apartment blocks and the Karamanova towers to Poljud’s south entrance. You can walk onto the pitch. A yellow Promet Split bus stops in Spinut, a delivery truck serves the eastern districts, and a flatbed, minibus and airport coach work the roads north of Split. Cross with care, as moving traffic can end your run.

The western trails continue to Telegrin, the cliff chapel at Šantine stine and the tip of Marjan. Beyond Poljud, the avenues reach Spaladium Arena, Brodarica’s Joker plaza and the platforms at Kopilica. In Manuš, the pale yellow tower on Ulica Marina Držića rises behind two low shopfronts. From Pazar, follow the waterfront lane to the passenger ferry and central railway station.

A green, ivory-roofed 4×4 is parked outside the red-fronted Konzum in Spinut. Select **Parked 4×4** on the chart to walk to the driver’s door. Choose **Drive 4×4** or press **F**. Click or tap a road in the street view or on the chart to drive there. **WASD**, the **arrow keys** and the on-screen pedals let you take over. **F** or **Park and get out** leaves the car where you stop. The chart pin follows it.

From the Pjaca, look for the wrought-iron balcony of Palača Nakić. Walk west to Peškarija, then pass the old sulphur baths on the way to the theatre square at Trg Gaje Bulata. The red arcades of Prokurative open south toward Bajamonti Palace, Sv. Frane and the Riva. Shoppers, residents and visitors walk between the squares, cafés and markets. Select **Old Town detail** on the expanded map for a closer street plan.

From the Pjaca, walk south through Voćni trg and past the Venetian tower to the Riva. Turn along the waterfront to see shuttered homes above the palace arches.

Head east through Diocletian’s Palace, past the Peristil and Sv. Duje, to the working neighbourhoods beyond the market. Olive Court has a stone press and olive trees. The weavers hang cloth beside their stalls. Follow the shaded cloister to the ropewalk, then head south to hulls under construction and the beacon at the end of the Outer Mole. In the Peristil, the granite sphinx steps off its plinth and stalks you. When it crouches, move clear of the amber landing ring. Outside the Golden Gate, Grgur Ninski comes alive and throws his book when you approach. [City map and landmark coordinates](docs/maps.md)

## Kaštela and Split Airport

Follow the northern roads beyond Poljud and Brodosplit to Solin and the ruins at Salona. The coast road turns west around Kaštela Bay and passes all seven Kaštela settlements. Look for the causeway to Kaštilac in Gomilica, the seaside Vitturi Castle in Lukšić, and the small churches in Lukšić and Novi.

Choose **Split Airport · SPU Departures** in the **Sea chart** and select **Walk here**, or choose **Drive nearby** while using the 4×4. The airport has a glass terminal, a coach station and parking across the footbridge, two aircraft on the apron, and a diagonal 05/23 runway. Select **Runway viewpoint · 05/23** for a view from the fence.

## Sailing from Split

Open the **Sea chart**, choose **Mandrač landing**, then **Walk here**. At the pier, choose **Board ship**. Click or tap open water to set a course, use the arrow keys to steer in short legs, or pick a destination on the chart. Along any reachable beach, quay or island shore, choose **Go ashore**. Your ship waits where you left it. **F** also boards and disembarks.

Choose **Split cruise berth** on the chart and sail alongside the liner. Press **F** or **Board cruise ship** to take the helm. Your small boat stays where you boarded. **Hvar harbour** leads to a long quay beside a stone square, a fortress and lavender fields. Choose **Dock cruise ship** to step ashore, then board again at the same spot. The liner can also dock at other shores with enough clear frontage, including Split’s Outer Mole. Return to **Split cruise berth** and choose **Return to small boat** to take its tiller again. The octopus leaves the cruise ship alone.

West of Matejuška, select **Hotel Marjan · Zapadna obala** to visit the construction site. A yellow tower crane swings slowly above the exposed concrete floors. Željko Kerum sits by the hoarding and throws pršut when you come close. Step out of the marked throw, then click or tap him to fight back.

Beyond the hotel, the sculpture garden at **Galerija Meštrović** and the pine paths at **Sustipan** overlook the western harbour. On the other side of town, a continuous seafront walk leads from **Bačvice** through **Ovčice**, **Firule**, **Zenta** and **Trstenik** to the courts and shaded pavilion at **Žnjan**. Head inland for the pedestrian street in **Split 3**, the university library at **Kampus**, and the residential park in **Mertojak**.

At Hvar harbour, look for the Arsenal and theatre beside the stone square. St Nicholas Island has a red-roofed chapel and an olive grove. Gull Islet has a solitary stone chapel. Beyond them, rain and dark water mark the wreck of the *Sirena*. You can turn back from the outer storm. The giant red octopus can sink the small sailboat near the broken mast.

![Hotel Marjan’s crane, the cruise ship off Split, and the Hvar waterfront in the game](docs/west-coast-and-hvar.jpg)

## Play

Open `dist/index.html` directly in Firefox or Chromium. From a Linux terminal:

```sh
xdg-open ~/projects/pixDalmatia/dist/index.html
```

The desktop launcher opens the same local file on each launch. For HTTP play, run the following from the project directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8000).

| Action | Control |
| --- | --- |
| Walk or attack | Click, right-click or tap the ground. Select either sleeping statue to walk closer. Select the awakened figure to attack. |
| Name and dress your character | Choose the portrait on the bottom bar. Pick headwear, cloak dye and lantern light, then **Save character**. Your name and appearance survive restart and reload in the same browser and address when local storage is available. |
| Board or dock | Press **F** or use the action shown alongside a vessel or a suitable quay. |
| Plan a walk | Expand the **Sea chart**, choose a destination and **Walk here**, or click a walkable tile. |
| Scout | Move the mouse to a window edge, middle-drag or touch-drag. Right-click the minimap to scout. Press **Space** to follow the hero again. |
| Step and zoom | Arrow keys step in screen-relative directions. The wheel zooms from 40% to 110%. |
| Cast | **Q** Starbolt, **W** Ember Nova, **E** Veilstep. The footer buttons also cast. |

Open the sea chart to see the name of the place in view. At the helm, the spell buttons give way to a compass and the distance to your mark. [HUD and postcard preview](docs/hud-postcard.jpg)

## Build more of Split

Start a local model with the [one-file courtyard exercise](templates/split-block-brief.md#first-exercise-for-a-local-model). For your own district, use the [fillable brief](templates/split-block-brief.md#brief-for-your-own-district) and [terrain guide](templates/split-authoring.md). The [Dyers’ Court patch](templates/split-dyers-court.patch) is a playable example of extending the eastern boundary. See the [template catalog](templates/README.md) for the optional character example and the [test guide](docs/testing.md) for verification.

For the route from the offshore transfer to Hvar’s quay, see the [waterfront chart notes](docs/maps.md#split-to-hvar).
