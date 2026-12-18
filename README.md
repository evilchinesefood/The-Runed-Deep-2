# The Runed Deep 2

**[Play in your browser](https://dev.jdayers.com/rd2/)** · [Player guide](docs/player-guide.md) · [Mine gallery](https://dev.jdayers.com/rd2/mine-maps/) · [Gear gallery](https://dev.jdayers.com/rd2/gear-studies/)

A turn-based dungeon crawler for phones and desktops. Leave the Resting Stag, follow the rails into Cinder Winch, and hunt for gear across ten mine regions. If you fall, you wake up in town with your gear and experience intact. The floor that beat you has a new layout.

<p align="center">
  <img src="public/mine-maps/01-cinder-winch-phone.webp" width="30%" alt="A hero at a rail crossing in Cinder Winch">
  <img src="public/mine-maps/02-drowned-cut-phone.webp" width="30%" alt="Wooden bridges cross the flooded workings of the Drowned Cut">
  <img src="public/gear-studies/03-barrow-pack.webp" width="30%" alt="The pack shows a hero wearing Barrow Plate and carrying a Barrow Cleaver">
</p>

## Your first descent

1. **Choose a hero.** Start with the Brute’s maul, the Deadeye’s bow, or the Mystic’s Cold Bolt. You can also pick your own attributes, gear, and spell.
2. **Head for the mine entrance.** Tap or click a tile to walk, an enemy to attack, or a drop to compare it with your gear.
3. **Watch the floor.** When a slinger marks your tile, step aside. The shot lands where you were standing. Other enemies mark whole lanes or arcs.
4. **Take a portal back to town.** Temper a weapon at the Blacksmith or fit a rune at the Rune Forge. The portal takes you back to the tile you left.

Reach floor 4 to unlock the first Rift. Return to the mine entrance to challenge the Bell Keeper. Collect four guardian seals to open **The Last Binding**, then finish the campaign to unlock **Endless Descent**.

For a second build, visit **Your heroes** at the Resting Stag. The two heroes progress independently and can trade equipment through a shared chest.

## Saving and playing on another device

By default, the game saves in the browser you’re using. Return with the same browser profile on the same device. Clearing site data removes local progress.

If you have a private campaign link, open it once on each device. Wait for **Saving…** to finish before switching devices. Keep the link and pairing QR code private. Anyone with either can access that campaign.

On iPhone or iPad, open the game in Safari and choose **Share → Add to Home Screen**. Enable **Open as Web App** if offered, then tap **Add**. For a paired campaign, open the private link and wait for your hero to load before adding the shortcut.

## Run locally

Use Node.js 22.12 or newer in the 22.x series. From the repository root, run

```sh
npm ci
npm run dev
```

Open the [local game](http://127.0.0.1:4319/) or the [seeded floor preview](http://127.0.0.1:4319/tools/mine-preview.html). Local play needs no account or save server.

- `npm run check` runs the tests and builds the game into `dist/`.
- On a Mac, open the [campaign launcher](Play%20The%20Runed%20Deep%202.command) to host a campaign on port 4320. Scan its QR code from a phone on the same trusted Wi-Fi network.
- For self-hosted saves over HTTPS, follow the [deployment guide](docs/deployment.md).

## Explore the code

The game starts in [index.html](index.html). The [simulation](src/descent/game.js) resolves turns and updates the campaign. The [browser client](src/descent/play.js) handles input and draws the result.

| Area | Start here |
| --- | --- |
| Mine layouts and artwork | [Floor generator](src/descent/mine-layout.js) · [Adding a theme](docs/adding-a-mine-theme.md) |
| Heroes, spells, and equipment | [Hero progression](docs/hero-progression.md) · [Loot and crafting](docs/loot-progression.md) · [Gear families](src/descent/gear-families.js) |
| Town and shops | [Town layout](src/descent/town-layout.js) · [Services](src/descent/town-services.js) · [Outfitter](src/descent/outfitter.js) |
| Rendering | [Terrain](src/descent/terrain.js) · [Figures](src/descent/figures.js) |
| Saves and pairing | [Browser storage](src/descent/save.js) · [Mac host](scripts/shared-campaign.mjs) · [Web host](deploy/cloud-save.php) |
| Game rules and compatibility | [Automated tests](tests/) |

The `baseline/phone-first-v1` tag marks the first phone-first release. The earlier 3D prototype is preserved at `archive/3d-prototype`.

[Third-party notices](public/licenses/) cover the Barlow and Cinzel fonts, QR code generator, and Vite runtime helper.
