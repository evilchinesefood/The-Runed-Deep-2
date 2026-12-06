# Add a mine theme

The mine and cloister sections use the same floor generator. A theme chooses the room network, materials, landmarks, wall props and trap. The generator places them. Opening a door, triggering a trap and collecting a cache work the same in every section.

## 1. Register the section

In [mine-themes.js](../src/descent/mine-themes.js), add an entry to `MINE_THEMES` and append its ID to `MINE_SEQUENCE`. This example uses existing Drowned Cut artwork and gives it a dry layout with a central hall and side rooms.

```js
saltCrypt: {
  title: "The Salt Crypt",
  minFloors: 3,
  maxFloors: 5,
  skin: "cut",
  layout: { network: "processional", caverns: 2, flooded: false, rail: false },
  setPieces: ["bucket-crane", "pump-wheel"],
  props: ["barrel", "mooring"],
  trap: "pressure-plate",
  trapName: "Pressure plate",
},
```

Choose `branch` for intersecting mine workings, `processional` for burial halls, `cloister` for a circuit around a sealed court, `stormroot` for branching root channels, `observatory` for connected observation galleries, `glassworks` for two linked furnace aisles, `saltwake` for tidal ledges and basins, `gloamvault` for mint sidings and press halls, or `chainworks` for hoist landings joined by grated service bridges. Each network defines three plans. The campaign chooses a starting plan and cycles through them across consecutive floors. `caverns` runs from 0 to 5 and controls how often flexible rooms become caverns. `flooded` adds water and bridges. `rail` lays track through passages. Each new expedition rolls the section length within its inclusive range and saves its theme order. Keep published IDs available for returning players.

### Set loot preferences

Add an optional `loot` block to the theme. Its short `hint` appears at the entrance and in the field guide. Use positive integer weights for slot, family, unique, affix or rune IDs. Unlisted entries have weight one. Weights apply within a selection step, so increasing the bow family weight affects which weapon rolls and increasing the weapon slot weight affects how often any weapon rolls.

```js
loot: {
  hint: "Bows and frostbound gear",
  slots: { weapon: 3 },
  families: { "shaft-bow": 5 },
  runes: { rime: 6 },
  runeChance: 16,
},
```

`runeChance` and `curseChance` are percentages per equipment roll. Test rates at the same floor and difficulty to distinguish the theme's effect from depth scaling. See the [loot guide](loot-progression.md) for the available powers and their interactions.

Set `enemyRoster` to an existing roster ID to reuse its inhabitants. For a new roster, add its creatures and favored roles to [the enemy catalog](../src/descent/enemy-catalog.js) and give it a palette in [the figure artwork](../src/descent/enemy-art.js). Keep enemy IDs stable because campaigns store them. Each published section has nine ordinary roles and a strongbox guardian. Creature health and damage are base values before floor and difficulty scaling.

## 2. Dress the floor

To reuse a skin, pick set-piece, prop and trap IDs that skin provides. To paint a new skin, copy a definition in [mine-skins.js](../src/descent/mine-skins.js) under a new key and point the theme’s `skin` at it. Use a painting for the floor, rock, vein and optional water swatches. Register transparent artwork in the skin’s `sprites` table as `[left, top, width, height]` on its PNG atlas. The existing [furnishings sheet](../src/descent/mine-art/furnishings.png) shows the native scale.

| Piece | Placement and drawing |
| --- | --- |
| Floor and rock | Use a floor swatch at least 33 × 33 pixels. Sample rock and vein separately. Keep floor texture quiet around a 32-pixel character. A flooded layout needs a readable bank, water and bridge. |
| Floor accents | Optional 96 × 64 frames in `floorAccents` add one patch to a clear chamber. `placeNear` can favor rail (`r`) or water and bridges (`w=`). Small `rubble` and `wear` frames dress the edges. |
| Set piece | Draw at 96 × 64 pixels, three wall tiles across and two high. The anchor is the bottom-center tile. Put the base against the walkable front edge. Use a different silhouette for each landmark. |
| Wall prop | Compose one 32 × 32 cluster inside a single rock tile facing dry floor. Leave the passages and doorway clear. |
| Trap | Draw an armed frame with a recognizable outline and a subdued spent frame. Use the trap ID and the same ID plus `:spent`. Both are 32 × 32 pixels. The player can walk around a marked trap or step directly onto it. Set `trapElement` to `fire` or `cold` for a trap affected by that resistance. Its `trapName` appears in Recent turns. |
| Cache | Use `cache` and `cache:open` for the two 32 × 32 frames. The generator places it at the end of an optional shaft. Each shaft rolls gold, a tool rack, salvage or a guarded strongbox. A skin can override a discovery using its kind and the same kind plus `:open`. |

## Saved descents and elemental attacks

Append new sections to the end of the published sequence. On load, a campaign with the previous sequence gains the missing sections, including when its mine is suspended behind a Rift or Endless Descent. Existing floor lengths, enemies, loot, and visited maps stay in place.

In the enemy catalog, a roster entry can tag specific attacks by supplying a fourth value, such as `{bombardier:"fire"}` or `{chanter:"cold"}`. The attack key must match the actual attack, or use `melee` for contact damage. The combat warning, resistance calculation, turn journal, and hunt preview use those tags. Weight `fireward` or `coldward` in the theme’s loot profile to favor matching protection.

## 3. Check a few seeds

Run `npm test`, then `npm run dev`. Open the [mine preview](http://127.0.0.1:4319/tools/mine-preview.html), choose a floor in the new section and roll a few expeditions. Copy the preview URL to share the exact seed and floor with another developer. The preview uses fresh, unsaved expeditions.

At phone size, check the landmark from its approach, spot an armed trap before crossing it, collect a cache and return to the junction. The [generated map studies](../public/mine-maps/index.html) pair full floors with portrait views for comparison.
