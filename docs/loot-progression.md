# Loot and the blacksmith

**A short run still pays.** The first kill gives the Copper Pick & Buckler. Every kill banks one or two ordinary pieces, worth six gold each. The fifth lifetime kill guarantees a high-base weapon, the tenth guarantees armor, and the pattern repeats across deaths. Other kills have a one-in-three chance to roll equipment. New looks, upgrades and useful weapon effects stay on the ground for inspection. Lesser repeats join the ordinary haul.

Deeper floors roll stronger bases. High-base milestone items gain another point after 15 lifetime kills and a second after 30. Enemy equipment and weapons from searched racks that are still on your death floor go into your pack when it rerolls. The cobalt mantle remains a discovery on the first floor.

| First eligible floor | Weapon | Torso |
| --- | --- | --- |
| 1 | Ember Maul, broad brass hammerhead | Cinderhide Coat, pale fur shoulders and russet leather |
| 2 | Tideglass Glaive, long blue blade | Tidewarden Coat, teal hood and split tails |
| 3 | Barrow Cleaver, hooked violet blade | Barrow Plate, closed helm and broad pauldrons |

Families remain in the pool on deeper floors. Any weapon can pair with any torso. A rolled catalog weapon has a one-in-eight chance of Chain Lightning.

## At the blacksmith

- **Temper** adds one damage or armor. The first temper costs six gold, with later work on that item costing more.
- **Enchant** rolls two replacement bonuses. See the resulting stat, select one or keep the current bonus. You pay for the roll and can return to the same offers after reloading.
- **Imprint** adds Chain Lightning to a weapon with an empty effect. It costs 12 gold and two ordinary items. Selling two pieces from a four-piece haul funds the gold and leaves the materials.
- **Seal** previews the final damage or armor and requires confirmation. A sealed item gets the displayed increase and stays wearable and swappable. Its stats and effect are permanent.

## Add gear

Add a stable item-family key in [gear-catalog.js](../src/descent/gear-catalog.js) with its name, slot, first eligible floor, and visual ID. Reuse a visual ID for pieces with the same appearance. For original artwork, register an armor silhouette and palette or a weapon outline relative to the hand in [worn-gear-art.js](../src/descent/worn-gear-art.js). The renderer uses the same artwork for the equipped hero, inventory comparisons, and ground drops. Run `npm test` to check drop progression, workshop persistence, and native-pixel rendering.
