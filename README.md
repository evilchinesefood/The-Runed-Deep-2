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
| Phone controls and canvas rendering | [Game entry point](src/descent/play.js) · [Terrain](src/descent/terrain.js) · [Figures](src/descent/figures.js) |
| Save compatibility and device pairing | [Browser save](src/descent/save.js) · [Host save](scripts/shared-campaign.mjs) · [Tests](tests/) |

The baseline includes Cinder Winch, Drowned Cut, Barrow Breach and Frostbound Cloister, each lasting three to five seeded floors. The explored map remembers your route. Gear changes the hero’s silhouette, and earned loot survives an early death. See the [map studies](public/mine-maps/index.html) and [equipment screenshots](public/gear-studies/index.html).

Continue development on `main`. The tag `baseline/phone-first-v1` marks this starting point. The tag `archive/3d-prototype` preserves the previous splat-based expedition game, including its artwork and tests.

## Between runs

The mine entrance offers **Continue** or a fresh hunt on Normal or Hard. Pick any section you have reached to begin at its first floor and hunt its favored gear. Hard grants enemies 50% more health and two extra points of damage before armor. Rolled weapon bases gain eight damage and rolled torso armor gains two protection. A fresh descent keeps your gear, purse and deepest record and replaces the previous floor layouts and portal.

Review the latest haul from the pack. The pack groups finds by equipment type. Open **Equipped gear** for all 11 slots or **Character stats** to see how attributes, powers and sets combine. Tap a quiet corridor to follow its bends to the next junction or obstacle. On the explored map, drag to pan and tap explored ground to walk there. Once you discover the downstairs, **↓ Stairs** retraces an explored route to the landing. Travel pauses for enemies and newly visible doors, stairs, loot, traps, or caches. Tap the stairs themselves when you want to change floors. Tap the latest message for recent turns. When using a paired campaign, wait for **Saved to host** before switching devices.
