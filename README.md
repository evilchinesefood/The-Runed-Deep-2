# Rune Deep

A desktop browser dungeon crawler with a fixed isometric 3D camera and eight-direction, turn-based combat. The first playable expedition is **The Broken Lift**, set in Ironvein Mine.

## Play on this Mac

Double-click **Play Rune Deep.command**. It serves the built game on this Mac and opens http://127.0.0.1:4319/. Leave its terminal window open while playing. Using the same browser profile and address restores your gear, progression, and exact turn.

Click **Enter the mine**, press **F** beside the supply cache, then click the recovered axe to compare it with your sword. Equip it to gain Rune Cleave. Find both chain winches, raise the lower lift, and defeat the Chain Warden.

| Input                 | Action                                                               |
| --------------------- | -------------------------------------------------------------------- |
| Click a tile or enemy | Walk or bump-attack. Travel stops for nearby combat and discoveries. |
| Arrows or WASD        | Step in screen directions. Q, E, Z, C cover the diagonals.           |
| 1, then click         | Preview and use the equipped weapon skill.                           |
| F / H / Space         | Interact / drink a healing flask / wait one turn.                    |
| I / M / J             | Equipment and forge / explored map / field journal.                  |
| Scroll wheel / Esc    | Zoom / cancel targeting or open the expedition menu.                 |

## Progression

Each trip rolls a new layout. A Tier I victory unlocks Tier II for The Broken Lift, up to Tier V. Higher tiers increase health, damage, elite frequency, and loot quality. Level-ups raise your base stats. Gear stays with you after death or retreat. A win earns a boss drop.

Any hero can equip any item. Weapon families grant different active skills. At camp, socket or swap a weapon rune for free, salvage spare gear, and use four salvage to reroll a rolled bonus. Legendary signatures stay on their items. Try combining a frost strike with Stormglass Coil and the Lantern of Echoes.

The camp and its recovered equipment are the entire hub in this build. The other campaign destinations remain future work.

## Develop

Install dependencies with `npm ci`. Use `npm run dev` for development, `npm test` for the simulation checks, and `npm run build` to produce the static site in `dist/`. The local launcher and development server use the same loopback address so switching between them preserves a browser save. Stop the running server before switching.

The simulation in `src/engine.js` owns turns, loot rolls and per-expedition progression. The scene consumes action events for visual timing. Character figures, actors, mine terrain and materials live in their own renderer modules. Add a future expedition under a new stable ID so its tiers progress independently.

All assets ship with the static build. Save data is stored in the player's local browser. Clearing site data removes its save.

## Artwork

The Wayfarer and Chain Warden use original directional character art on animated, depth-tested relief meshes. Their poses turn with the fight, while equipped weapons, shields, lanterns and the Warden’s chains are separate 3D models. Socketed blades cast colored light on the mine floor. The lift, tracks and lanterns are modeled in 3D, and the cavern uses scanned rock, slate and timber. See the [material credits](src/materials/CREDITS.md) for sources.

The character artwork, mine standard, camp illustration and inventory atlas were created with ImageGen. Cinzel and Barlow are bundled locally under the SIL Open Font License.
