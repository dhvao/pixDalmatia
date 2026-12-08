# Characters in Split

## The playable hero

Choose **Edit** on the HUD to name the hero and try a plumed helm, pilgrim hood or travel hat. The cloak dye colours the outer garment and coat. Lantern light colours the visor and staff crystal. Turn the preview to check the back and side. Save applies the look to the hero, portrait and nameplate. Cancel or Escape discards the draft.

The catalogs `World.headwear`, `World.cloaks` and `World.lights` provide the choices used by the editor. `World.avatar(player,time,moving,pose)` builds the mesh. Read the selected IDs from `player.appearance` and preserve the fallback body for callers without an appearance. Boots establish the ground contact, coat and mantle form the torso, and the crest reaches about 2.4 tile units. Keep the staff and hands together as cast progress changes.

The [Brass Courier patch](../templates/player-brass-courier.patch) adds a selectable rig with its own body. The common painter automatically supplies the preview, portrait and pick mask. Use the existing cloak and light selections on any new model. Check walking, turning, Starbolt, Veilstep, low zoom and both desktop and phone layouts.

## Grgur Ninski

`dist/grgur.js` owns the statue pose, awakening radius, aimed book and recovery. The body uses rings with changing centres and radii to model angled arms, cheekbones, the double edge of the brow, beard and twisting robe folds. Its larger glyph buffer is selected in `drawActor`. The stationary pose can reuse its mesh. Raised hands and the visible book use the same scale as the rest of the body.

During windup, record the target point once. Let the throw pass through that point even if the player has moved. Use the combat simulation for hits and `projectileModel` for the visible book. Check a stationary hit, a sidestep, the plinth’s collision, targeting the awake figure and restarting after defeat. [Photographic reference](https://milanhutera.com/portfolio-item/gregory-of-nin-statue-split-croatia/)

## Peristil sphinx

Choose **Peristil · Peristyle and Sphinx** on the city map. The statue wakes within 4.1 tiles when it can see the hero. Watch its shoulders drop and the amber ring appear on the paving. A sidestep after the crouch starts leaves the sphinx leaping at your old position. After landing it moves around you before aiming again.

`dist/sphinx.js` models the granite haunches, jointed legs, curling tail, striped headdress and carved face. Distance travelled drives the walking gait so the paws stop stepping when a wall blocks the body. The pose lowers during windup and stretches in the air. `Split.sphinx` sets the resting point, the tile where the hero approaches, and the clear floor where the sphinx lands when it steps down. Keep that floor reachable: the sphinx steps down onto it when it wakes. Once awake it hunts the hero until one of them falls; it no longer returns to the plinth.

![The Peristil sphinx resting on its plinth, crouching beside the hero and springing forward](peristil-sphinx.jpg)

## The character at sea

Boarding puts the hero at the active vessel and replaces the spell controls with the helm. Docking the liner puts the hero on the nearest eligible landing, ready to explore on foot. The small boat remains at the offshore transfer point until you return to it.

The wardrobe stores the saved name and appearance under `pixDalmatia.character.v1` in browser local storage. A new browser profile or a move from a local file to an HTTP address can start with the default Wayfarer. Choose **Edit** and **Save character** at the address you use to play.
