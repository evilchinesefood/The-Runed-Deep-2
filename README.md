# The Runed Deep 2

A phone-first, turn-based dungeon crawler. Walk out of the Resting Stag, find a weapon worth equipping, and bring your haul back to the blacksmith. Play in a phone or desktop browser at [The Runed Deep 2](https://dev.jdayers.com/rd2/). Open a private pairing link once on each device to share a server save. Opening the public URL in an unpaired browser starts a browser-local campaign.

## Optional Mac launcher

Open [Play The Runed Deep 2.command](Play%20The%20Runed%20Deep%202.command) on the Mac. Scan the pairing code with your phone on the same trusted Wi-Fi. You can reopen the code from **Menu → Pair phone on this Wi-Fi**. Keep the launcher running and play on one device at a time. Reload when switching back to an already-open tab.

The launcher serves port 4320. The Mac stores the shared campaign and private pairing key under `~/Library/Application Support/The Runed Deep 2/First Descent/`. The pairing link grants access to that campaign. Standalone browser play uses the browser’s local storage.

## Develop

Use Node 22.12 or newer in the Node 22 line (`nvm use` picks the project version). From the repo root:

```sh
npm ci
npm run dev
```

Open the [local game](http://127.0.0.1:4319/) or the [seeded floor preview](http://127.0.0.1:4319/tools/mine-preview.html). Development uses a browser-local campaign. Run `npm run check` to execute the test suite and build `dist/`. To serve the built game on loopback, run `node scripts/play.mjs`. GitHub runs the same test and build checks for pull requests and pushes to main.

See the [deployment plan](docs/deployment.md) for the paired Mac and phone rollout, save backup, rollback, and optional web release.

## Where to continue

| Work | Start here |
| --- | --- |
| Turns, combat, stairs and portals | [Game simulation](src/descent/game.js) |
| Rooms, routes, traps and landmarks | [Floor generator](src/descent/mine-layout.js) · [Adding a theme](docs/adding-a-mine-theme.md) |
| Loot, worn artwork and smithing | [Loot and blacksmith guide](docs/loot-progression.md) · [Gear families](src/descent/gear-families.js) |
| Character creation, spells and talents | [Hero progression](docs/hero-progression.md) · [Progression backlog](docs/todo.md) |
| Phone controls and canvas rendering | [Game entry point](src/descent/play.js) · [Terrain](src/descent/terrain.js) · [Figures](src/descent/figures.js) |
| Save compatibility and device pairing | [Browser save](src/descent/save.js) · [Host save](scripts/shared-campaign.mjs) · [Tests](tests/) |

The mine includes Cinder Winch, Drowned Cut, Barrow Breach, Frostbound Cloister and the Glassworks, each lasting three to five seeded floors. The explored map remembers your route. Gear changes the hero’s silhouette, and earned loot survives an early death. See the [map studies](public/mine-maps/index.html) and [equipment screenshots](public/gear-studies/index.html).

Continue development on `main`. The tag `baseline/phone-first-v1` marks this starting point. The tag `archive/3d-prototype` preserves the previous splat-based expedition game, including its artwork and tests.

## Create and level a hero

Might, Finesse, Vitality and Spirit each start at 5 on the creation screen, with 5 more points available. Spend all 25 in any combination before entering town. Lower any attribute to zero to free points for another. Spirit is the magic attribute. For example, a brute can start with 15 Might, 5 Finesse, 5 Vitality and 0 Spirit.

Kills grant XP, including kills from secondary gear effects. The first level takes 12 XP (three Floor 1 rats or two kobolds on Normal). Each level grants one permanent attribute point. Open the pack to preview and spend it when convenient. Death and fresh mine descents preserve your hero’s XP, attributes and unspent points.

Brute, Deadeye and Mystic each suggest stats, gear and a starting spell in one tap. Every third level earns a permanent talent pick. Choose from nine five-rank trees in the pack. Four spell paths teach attack, protection, exploration and control magic. [See all ranks and Spirit requirements](docs/hero-progression.md).

Open **Your heroes** at the Resting Stag or in **Menu** to start or resume a second build. Existing campaigns occupy Hero 1. Each slot keeps its own exact position, gear, gold, talents, boss records and Endless Depths. You resume the last active hero when you reopen the game. Starting one slot over requires confirmation and preserves the other hero and the chest.

At the Resting Stag, open **Shared chest**. Deposit an item from your pack, switch heroes, then take it into the other hero’s pack. The chest holds 12 pieces of gear. Its contents and both slots travel together in a paired save.

## Fighting in the mines

Each of the five sections has ten non-boss inhabitants. The first floor introduces the local slinger. Later rooms add thrusts, bombs, charges and rune attacks. A raised weapon and striped floor tiles give you a turn to act. The marks stay in place if you move. Freezing the attacker can interrupt its attack.

| Incoming attack | How to read it |
| --- | --- |
| Aimed Shot | The slinger marks your tile. Step aside and the shot lands where you stood. |
| Overhead Swing | The strongbox guard raises its hammer over a short arc. Leave the arc, then use its recovery turn. |
| Spear Thrust | The lancer threatens two tiles in a straight line. Move sideways. |
| Fuse Bomb | The bomb threatens the target and its four cardinal neighbors. A clear diagonal step can escape it. |
| Bull Rush | The beast marks a lane, then charges along it and takes a turn to recover. |
| Rune Cross | The caster marks four lines extending from itself. Step into a gap between the arms of the cross. |

After the Cloister, the Glassworks adds three to five floors of volcanic glass, furnaces and cooling channels. A Tinder Rune or Glassblower’s Grips can ignite foes. Strike a burning enemy in melee with a Kiln Breaker to detonate it. Other burning foes caught within two tiles explode in turn. Eligible loot can roll throughout the mine, and the Glassworks favors the combination.

A guard's chest contains double cache gold and a top-base item with at least two affixes, always rare or better. See the [strongbox reward rules](docs/loot-progression.md). Visit the Resting Stag to preview and retrain your attributes. The first change is free, then each visit costs four gold per hero level when you confirm a change.

## Mine rifts

Portal to town and visit the mine entrance to choose a rift. Each has three fights and its own five tiers. Choose when to move up. Clearing a tier opens the next one for that rift and the entrance remembers the last tier you entered there.

| Rift | Unlock | Encounters |
| --- | --- | --- |
| Cinder Winch | Reach mine floor 4 | Clear Chain Yard and Slag Crossing, then face the Bell Keeper in The Toll House. Escape its marked band and punish the clapper swing during recovery. |
| Drowned Cut | Reach the Drowned Cut in the mine | Fight an elite Eel Spearfisher in Reed Landing and an elite Breakwater Boar on Breakwater Bridge. In The Sluice Works, watch the Sluice Warden’s flood warning and step sideways into dry ground before the water hits. |
| Barrow Breach | Reach Barrow Breach in the mine | Fight the elite Ash Urn Bearer and Grave Cantor. In The Crown Vault, cross the Cairn King’s marked burial ring to reach safe ground. When the grave cross forms underfoot, step diagonally out of it. |
| Frostbound Cloister | Reach Frostbound Cloister below the mines | Face the elite Glass Slinger and Hoarfrost Ibex, then the Rime Cantor in The Storm Choir. Frost Chord marks crossing diagonals. Step sideways off Frost Chord, then diagonally into a gap in the lightning lattice when Storm Verse begins. Strike during the recovery turn. |

| Rift tier | Enemy Life multiplier | Extra enemy hit damage | Drop item level |
| --- | --- | --- | --- |
| 1 | 1× | 0 | 4 |
| 2 | 1.5× | 2 | 8 |
| 3 | 2.25× | 5 | 12 |
| 4 | 3.25× | 9 | 16 |
| 5 | 4.5× | 14 | 20 |

The entrance previews the base damage a weapon can drop with on your selected tier and the next tier. Blacksmith upgrades and your hero’s attributes apply separately.

Each elite opens the route forward and gives an extra gear roll. Each boss awards a rare-or-better item from its mine section’s existing pool. Drowned Cut favors bows and frostbound gear. Barrow Breach favors cursed gear, cleavers, burial armor, and Life on hit. Frostbound Cloister favors rings, torcs, and fitted Shard, Conduit, and Storm Runes.

After victory, tap **Claim**. The haul recap shows turns spent in the boss chamber through the killing blow, your previous clear, and your personal best for that rift and tier. Existing Bell Keeper records stay with Cinder Winch. Choose **Return to mine** to resume at your saved tile, or visit the blacksmith first. If you retreat or die, you keep earned gear and can resume the mine through the town portal.

## The Last Binding

Clear Tier 1 in Cinder Winch, Drowned Cut, Barrow Breach, and Frostbound Cloister to earn the four seals. The mine entrance shows which guardians still hold one. Existing tier unlocks count automatically. With all four seals, open **The Last Binding** to face Sigrun Chaincutter in a single chamber. Her first defeat ends the campaign and earns a level-16 rare-or-better reward. Claim it in town, return to your exact mine tile, or challenge her again for a faster clear.

## Endless Descent

After defeating Sigrun, visit the mine entrance and choose **Endless Descent**. Each depth has three short generated floors. Defeat the Depth Warden on the last floor and take the stairs to unlock one higher depth. Choose when to enter it or replay an unlocked depth. The mine portal holds your place while you hunt. Depth 1 awards level 18–20 gear. Each depth above it adds four item levels and increases enemy Life and damage.

## Between runs

Open **Menu → Compendium** to search affixes, spells, powers, runes, uniques, sets, talents, and stats. Watch an effect from its entry or from a piece of gear. Matching finds appear first in the pack and haul. Inspect a stronger weapon base to see what it would cost to overtake your current damage, and review marked salvage at the blacksmith. [Loot guide](docs/loot-progression.md)

The mine entrance offers **Continue** or a fresh hunt on Normal or Hard. Pick any section you have reached to begin at its first floor and hunt its favored gear. Hard grants enemies 50% more health and two extra points of damage before armor. Rolled weapon bases gain eight damage and rolled torso armor gains two protection. A fresh descent keeps your gear, purse and deepest record and replaces the previous floor layouts and portal.

For a fresh descent, choose one optional modifier before selecting Normal or Hard. **Elite Hunt** marks one foe per floor with a gold crown. It has double Life, hits for two additional damage before armor, and drops an extra item. **Blood Price** adds three damage to incoming enemy hits and gives Vampiric affixes and Blood Runes four times their usual selection weight on eligible gear. **None** uses the section’s ordinary rules. The choice stays with the mine through town visits, floor changes, death and reload. Rifts and the final chamber use their own rules.

At the blacksmith, open **Rune pouch** to fuse two matching loose runes into one Rank II rune. See the [rune effects and fusion rules](docs/loot-progression.md).

Review the latest haul from the pack. The pack groups finds by equipment type. Open **Equipped gear** for all 11 slots or **Character stats** to see how attributes, powers and sets combine. Tap a quiet corridor to follow its bends to the next junction or obstacle. On the explored map, drag to pan and tap explored ground to walk there. Once you discover the downstairs, **↓ Stairs** retraces an explored route to the landing. Travel pauses for enemies and newly visible doors, stairs, loot, traps, or caches. Tap the stairs themselves when you want to change floors. Tap the latest message for recent turns. On a paired campaign, let **Saving…** finish before switching devices. **Menu** shows the campaign save location and pairing options.
