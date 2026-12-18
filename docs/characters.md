# Characters in Split

## The playable hero: the Wanderers

The hero is a **Shadow Wanderer** (male: antlered hood, half-mask, spiked pauldrons, rune core) or a **Veil Wanderer** (female: moon crown, veil, smoke hair, flowing petal skirt). The old costumed characters (Wayfarer, sailor, legionary and the rest) are gone.

Choose the portrait on the bottom bar to open the editor. **Looks** picks the figure and puts on a ready-made Wanderer. **Colours** sets cloth, metal, glow, scarf and ribbon colour, and build. **Gear** sets what is held and carried; **Flair** sets an aura. **Surprise me** rolls everything, **Walk** sets the preview walking, and dragging it turns the character. Save applies the look to the hero, portrait and name plate. Cancel or Escape discards the draft.

`dist/hero.js` owns the choices: `World.looks` maps each field to its label and options, `World.looksDefaults` is the Shadow Wanderer, `World.presets` the ready-made looks, and `World.avatar(player,time,moving,pose)` builds the mesh from `player.appearance`. A missing or unknown value falls back to the default, so older saved characters (and any that used the removed costume fields) still load as a Wanderer. `dist/wanderer.js` draws both bodies: legs, skirt or loin cloth, cloak strips, torso, arms, hood and head, mist rings, rising wisps and orbiting shards, with the walk, cast and beam poses. `dist/wardrobe.js` is the editor.

The renderer shows only features larger than about 0.07 of a tile, so use bold shapes and large glows. Each Wanderer is about five times the faces of the old figure; watch frame time before adding more. Held items are put away during the beam, and the aura is left out of head portraits (`pose.bare`). `World.headTop` places the name plate above the antlers or moon crown. `node tools/check-content.cjs` builds every option from four sides.

## Grgur Ninski

`dist/grgur.js` owns the statue pose, awakening radius, aimed book and recovery. The body uses rings with changing centres and radii to model angled arms, cheekbones, the double edge of the brow, beard and twisting robe folds. Its larger glyph buffer is selected in `drawActor`. The stationary pose can reuse its mesh. Raised hands and the visible book use the same scale as the rest of the body.

During windup, record the target point once. Let the throw pass through that point even if the player has moved. Use the combat simulation for hits and `projectileModel` for the visible book. Check a stationary hit, a sidestep, the plinth’s collision, targeting the awake figure and restarting after defeat. [Photographic reference](https://milanhutera.com/portfolio-item/gregory-of-nin-statue-split-croatia/)

## Peristil sphinx

Choose **Peristil · Peristyle and Sphinx** on the city map. The statue wakes within 4.1 tiles when it can see the hero. Watch its shoulders drop and the amber ring appear on the paving. A sidestep after the crouch starts leaves the sphinx leaping at your old position. After landing it moves around you before aiming again.

`dist/sphinx.js` models the granite haunches, jointed legs, curling tail, striped headdress and carved face. Distance travelled drives the walking gait so the paws stop stepping when a wall blocks the body. The pose lowers during windup and stretches in the air. `Split.sphinx` sets the resting point, the tile where the hero approaches, and the clear floor where the sphinx lands when it steps down. Keep that floor reachable: the sphinx steps down onto it when it wakes. Once awake it hunts the hero until one of them falls; it no longer returns to the plinth.

![The Peristil sphinx resting on its plinth, crouching beside the hero and springing forward](peristil-sphinx.jpg)

## The character at sea

Boarding puts the hero at the active vessel and replaces the spell controls with the helm. Docking the liner puts the hero on the nearest eligible landing, ready to explore on foot. The small boat remains at the offshore transfer point until you return to it.

The wardrobe opens automatically for new players. The save includes the character's name, appearance and permanent profile ID. Existing names and looks from `pixDalmatia.character.v1` are carried into the new save. Open the wardrobe from the portrait to edit your character. Browser profiles and game addresses have their own saves.
