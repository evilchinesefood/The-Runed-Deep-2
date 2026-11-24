# The Runed Deep 2

A phone-first, turn-based dungeon crawler. Walk out of the Resting Stag, find a weapon worth equipping, and bring your haul back to the blacksmith. The desktop browser and phone can share a campaign hosted on your Mac.

## Play on your Mac and phone

Open [Play The Runed Deep 2.command](Play%20The%20Runed%20Deep%202.command) on the Mac. Scan the pairing code with your phone on the same trusted Wi-Fi. You can reopen the code from **Menu → Pair phone on this Wi-Fi**. Keep the launcher running and play on one device at a time. Reload when switching back to an already-open tab.

The launcher serves port 4320. The Mac stores the shared campaign and private pairing key under `~/Library/Application Support/The Runed Deep 2/First Descent/`. The pairing link grants access to that campaign. Standalone browser play uses the browser’s local storage.

## Develop

Use Node 22.12 or newer in the Node 22 line (`nvm use` picks the project version). From the repo root:

```sh
npm ci
npm run dev
```

Open the [local game](http://127.0.0.1:4319/) or the [seeded floor preview](http://127.0.0.1:4319/tools/mine-preview.html). Development uses a browser-local campaign. Run `npm run check` to execute the test suite and build `dist/`. To serve the built game on loopback, run `node scripts/play.mjs`. GitHub runs the same test and build checks for pull requests and pushes to main.

## Where to continue

| Work | Start here |
| --- | --- |
| Turns, combat, stairs and portals | [Game simulation](src/descent/game.js) |
| Rooms, routes, traps and landmarks | [Floor generator](src/descent/mine-layout.js) · [Adding a theme](docs/adding-a-mine-theme.md) |
| Loot, worn artwork and smithing | [Loot and blacksmith guide](docs/loot-progression.md) · [Gear families](src/descent/gear-families.js) |
| Character creation, spells and talents | [Hero progression](docs/hero-progression.md) · [Progression backlog](docs/todo.md) |
| Phone controls and canvas rendering | [Game entry point](src/descent/play.js) · [Terrain](src/descent/terrain.js) · [Figures](src/descent/figures.js) |
| Save compatibility and device pairing | [Browser save](src/descent/save.js) · [Host save](scripts/shared-campaign.mjs) · [Tests](tests/) |

The baseline includes Cinder Winch, Drowned Cut, Barrow Breach and Frostbound Cloister, each lasting three to five seeded floors. The explored map remembers your route. Gear changes the hero’s silhouette, and earned loot survives an early death. See the [map studies](public/mine-maps/index.html) and [equipment screenshots](public/gear-studies/index.html).

Continue development on `main`. The tag `baseline/phone-first-v1` marks this starting point. The tag `archive/3d-prototype` preserves the previous splat-based expedition game, including its artwork and tests.

## Create and level a hero

Might, Finesse, Vitality and Spirit each start at 5 on the creation screen, with 5 more points available. Spend all 25 in any combination before entering town. Lower any attribute to zero to free points for another. Spirit is the magic attribute. For example, a brute can start with 15 Might, 5 Finesse, 5 Vitality and 0 Spirit.

Kills grant XP, including kills from secondary gear effects. The first level takes 12 XP (three Floor 1 rats or two kobolds on Normal). Each level grants one permanent attribute point. Open the pack to preview and spend it when convenient. Death and fresh mine descents preserve your hero’s XP, attributes and unspent points.

Brute, Deadeye and Mystic each suggest stats, gear and a starting spell in one tap. Every third level earns a permanent talent pick. Choose from nine five-rank trees in the pack. Four spell paths teach attack, protection, exploration and control magic. [See all ranks and Spirit requirements](docs/hero-progression.md).

Existing heroes keep their stats and start earning XP. To create a replacement, choose **New hero** in the field guide and confirm. In a paired campaign this replaces the shared hero for both devices.

## Fighting in the mines

Each of the four sections has ten non-boss inhabitants. The first floor introduces the local slinger. Later rooms add thrusts, bombs, charges and rune attacks. A raised weapon and striped floor tiles give you a turn to act. The marks stay in place if you move. Freezing the attacker can interrupt its attack.

| Incoming attack | How to read it |
| --- | --- |
| Aimed Shot | The slinger marks your tile. Step aside and the shot lands where you stood. |
| Overhead Swing | The strongbox guard raises its hammer over a short arc. Leave the arc, then use its recovery turn. |
| Spear Thrust | The lancer threatens two tiles in a straight line. Move sideways. |
| Fuse Bomb | The bomb threatens the target and its four cardinal neighbors. A clear diagonal step can escape it. |
| Bull Rush | The beast marks a lane, then charges along it and takes a turn to recover. |
| Rune Cross | The caster marks four lines extending from itself. Step into a gap between the arms of the cross. |

A guard's chest contains double cache gold and a top-base item with at least two affixes, always rare or better. See the [strongbox reward rules](docs/loot-progression.md). Visit the Resting Stag to preview and retrain your attributes. The first change is free, then each visit costs four gold per hero level when you confirm a change.

## Cinder Winch Rift

Reach mine floor 4, take a portal to town, and choose **Cinder Winch Rift** at the mine entrance. Start on Tier 1. Defeating the Bell Keeper unlocks the next tier, up to Tier 5. Pick an unlocked tier at the entrance. Reopening the entrance selects the tier you last entered. You can farm it for as long as you like.

| Rift tier | Enemy Life multiplier | Extra enemy hit damage | Drop item level |
| --- | --- | --- | --- |
| 1 | 1× | 0 | 4 |
| 2 | 1.5× | 2 | 8 |
| 3 | 2.25× | 5 | 12 |
| 4 | 3.25× | 9 | 16 |
| 5 | 4.5× | 14 | 20 |

The entrance previews the base damage a weapon can drop with on your selected tier and the next tier. Blacksmith upgrades and your hero’s attributes apply separately.

Defeat the two elites in **Chain Yard** and **Slag Crossing** to open each room’s downstairs. In **The Toll House**, step off the Bell Keeper’s marked band when it rings. Dodge the clapper swing and use its recovery turn to attack. The elites give extra gear rolls and the Keeper awards a rare-or-better item from the existing Cinder Winch loot pool.

After victory, tap **Claim** to bring your haul back to town. The recap compares the turns you spent in the Keeper’s chamber through the killing blow with your previous clear on that same tier. The recap also shows your fewest recorded turns on that tier. Older campaigns use the fastest clear still present in their saved records. Visit the blacksmith or choose **Return to mine** in the recap to resume at your saved tile. Leaving early or dying also returns you to town with the gear you earned. Your mine checkpoint stays available through the town portal.

## Between runs

The mine entrance offers **Continue** or a fresh hunt on Normal or Hard. Pick any section you have reached to begin at its first floor and hunt its favored gear. Hard grants enemies 50% more health and two extra points of damage before armor. Rolled weapon bases gain eight damage and rolled torso armor gains two protection. A fresh descent keeps your gear, purse and deepest record and replaces the previous floor layouts and portal.

Review the latest haul from the pack. The pack groups finds by equipment type. Open **Equipped gear** for all 11 slots or **Character stats** to see how attributes, powers and sets combine. Tap a quiet corridor to follow its bends to the next junction or obstacle. On the explored map, drag to pan and tap explored ground to walk there. Once you discover the downstairs, **↓ Stairs** retraces an explored route to the landing. Travel pauses for enemies and newly visible doors, stairs, loot, traps, or caches. Tap the stairs themselves when you want to change floors. Tap the latest message for recent turns. When using a paired campaign, wait for **Saved to host** before switching devices.
