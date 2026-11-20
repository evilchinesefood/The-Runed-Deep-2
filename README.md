# The Runed Deep 2

A desktop browser dungeon crawler with a fixed isometric 3D camera and eight-direction, turn-based combat. Both **The Broken Lift** and **The Trapped Bell** leave from Ironvein Camp.

## Play on this Mac

Double-click **Play The Runed Deep 2.command**. It serves the built game on this Mac and opens http://127.0.0.1:4319/. Leave its terminal window open while playing. Using the same browser profile and address restores your gear, progression, and exact turn.

At Ironvein Camp, click the anvil or hearth to open the forge with your equipped weapon selected. Choose an expedition and one of its unlocked tiers in the camp footer. Click the timber entrance or **Enter the mine** to descend. Press **F** beside the supply cache, then click the recovered axe to compare it with your sword. Equip it to gain Rune Cleave.

**The Broken Lift.** Work through a timber store, flooded sump, ore face, loading bay, and collapsed shoring. Look for amber lanterns beside the winding drums. Engaging a winch opens its lantern shutter, seats the brake, and lights its matching lamp on the lift. Two bright lamps mean the cage is ready to raise.

**The Trapped Bell.** Trace the toll through the old foundry galleries. Watch the suspended chains and falling dust for the direction of the belfry. Ring the great bell to summon its Keeper. When he raises the clapper, step inside or outside the marked ring before his next turn. The Keeper can drop the **Cracked Clapper**, a legendary socketable hammer whose direct strikes send a shockwave through nearby enemies.

At close range, the Oathless Miner lifts its pick and chops in the same turn. A Hollow Archer holds its bow at full draw over a marked tile. The Chain Warden raises a weighted chain and marks a band across the floor. You have one action to move clear before a drawn bow or raised chain releases.

| Input                 | Action                                                               |
| --------------------- | -------------------------------------------------------------------- |
| Click a tile or enemy | Walk or bump-attack. Travel stops for nearby combat and discoveries. |
| Arrows or WASD        | Step in screen directions. Q, E, Z, C cover the diagonals.           |
| 1, then click         | Preview and use the equipped weapon skill.                           |
| F / H / Space         | Interact / drink a healing flask / wait one turn.                    |
| I / M / J             | Equipment and forge / explored map / field journal.                  |
| Scroll wheel / Esc    | Zoom / cancel targeting or open the expedition menu.                 |

## Progression

Each trip rolls a new layout. Each expedition has its own Tier I–V ladder. A victory unlocks the next tier on that route. Higher tiers increase health, damage, elite frequency, and loot quality. Level-ups raise your base stats. Gear stays with you after death or retreat. A win earns a boss drop.

Any hero can equip any item. Weapon families grant different active skills. At camp, socket or swap a weapon rune for free, salvage spare gear, and use four salvage to reroll a rolled bonus. Legendary signatures stay on their items. Try combining a frost strike with Stormglass Coil and the Lantern of Echoes.

Select an item in Equipment to try it on and inspect the stat changes. Use the arrows below the Wayfarer to see the outfit from eight directions, then choose **Equip item** to wear it. Loot appears above the cache or enemy that dropped it and goes straight into the pack. The victory screen identifies the boss reward.

Your pack, forge and stats carry across both expeditions.

## Develop

Install dependencies with `npm ci`. Use `npm run dev` for development, `npm test` for the simulation checks, and `npm run build` to produce the static site in `dist/`. The local launcher and development server use the same loopback address so switching between them preserves a browser save. Stop the running server before switching.

The simulation in `src/engine.js` owns turns, loot rolls and per-expedition progression. The scene in `src/splat-scene.js` consumes action events for visual timing. Add a future expedition under a new stable ID so its tiers progress independently.

All assets ship with the static build. Save data is stored in the player's local browser. Clearing site data removes its save.

## Artwork

The isometric mine is painted with authored Gaussian splats. `src/splat-brush.js` projects colored ellipsoids, sorts them by depth and composites them onto a small WebGL 2 canvas. The browser enlarges those pixels with nearest-neighbor sampling. `src/splat-mine.js` builds the cavern and machinery from seeded arrangements of these marks. The Wayfarer’s directional poses live in `src/splat-hero-art.js`. Combat and the equipment preview use the same drawings. `src/item-art.js` supplies the equipment icons and the matching splats for newly found loot.

Ironvein Camp uses the same splat brush, mine materials, and equipped Wayfarer. The forge and timber entrance have clickable silhouettes and keyboard-focusable signs. With WebGL disabled, the camp draws a still of the same clearing. The tactical map is available when WebGL is disabled. Cinzel and Barlow are bundled locally under the SIL Open Font License.
