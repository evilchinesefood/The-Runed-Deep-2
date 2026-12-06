# The Runed Deep 2

A phone-first, turn-based dungeon crawler. Step out of the Resting Stag into ten regions of generated mines. Keep your gear when you die. Back in town, temper a weapon, reroll an affix, or fit a rune before your next descent.

**[Play The Runed Deep 2](https://dev.jdayers.com/rd2/)** in a desktop or phone browser. Tap a tile to walk or an enemy to attack. An unpaired browser saves on that device. If you have a private campaign link, open it once on each device to share progress.

**Install on iPhone or iPad.** Open the game in Safari. For shared progress, open your private campaign link first and wait for your hero to load. Tap Share → Add to Home Screen, enable Open as Web App if offered, then tap Add.

[Player guide](docs/player-guide.md) · [Mine gallery](https://dev.jdayers.com/rd2/mine-maps/) · [Gear gallery](https://dev.jdayers.com/rd2/gear-studies/)

## Run locally

Use Node 22.12 or later in the Node 22 line. From the repository root, run

```sh
npm ci
npm run dev
```

Open the [local game](http://127.0.0.1:4319/) or experiment with the [seeded floor preview](http://127.0.0.1:4319/tools/mine-preview.html). Run `npm run check` for the tests and standard production build.

For a shared campaign on your home Wi-Fi, open the [Mac launcher](Play%20The%20Runed%20Deep%202.command) and scan its QR code. The Mac hosts this session on port 4320. For independent HTTPS hosting, follow the [deployment guide](docs/deployment.md).

## Project guide

| Work | Start here |
| --- | --- |
| Turns, combat, stairs and portals | [Game simulation](src/descent/game.js) |
| Rooms, routes, traps and landmarks | [Floor generator](src/descent/mine-layout.js) · [Adding a theme](docs/adding-a-mine-theme.md) |
| Town buildings, services and shop stock | [Town layout](src/descent/town-layout.js) · [Service directory](src/descent/town-services.js) · [Outfitter](src/descent/outfitter.js) |
| Loot, worn artwork and smithing | [Loot and blacksmith guide](docs/loot-progression.md) · [Gear families](src/descent/gear-families.js) |
| Character creation, spells and talents | [Hero progression](docs/hero-progression.md) |
| Phone controls and canvas rendering | [Game entry point](src/descent/play.js) · [Terrain](src/descent/terrain.js) · [Figures](src/descent/figures.js) |
| Save compatibility and device pairing | [Browser save](src/descent/save.js) · [Mac host](scripts/shared-campaign.mjs) · [Web host](deploy/cloud-save.php) · [Tests](tests/) |

Bundled fonts, QR code generation, and the Vite runtime helper have [third-party notices](public/licenses/).

The `baseline/phone-first-v1` tag marks the first phone-first release. The earlier 3D expedition prototype is preserved at `archive/3d-prototype`.
