# Creating and leveling a hero

Each preset spends the same 25 points. Choosing one also equips a starting kit and teaches one spell. You can change any part before entering town. Every hero also knows Heal Minor Wounds.

| Preset | Might / Finesse / Vitality / Spirit | Starting kit | Starting spell |
| --- | --- | --- | --- |
| Brute | 15 / 5 / 5 / 0 | Chipped Maul | Shield |
| Deadeye | 5 / 15 / 5 / 0 | Shortbow | Magic Arrow |
| Mystic | 3 / 2 / 5 / 15 | Knife & Buckler | Cold Bolt |

Every level gives an attribute point. At levels 3, 6, 9 and each third level thereafter, open **Pack → Choose talent** to pick any eligible tree. You can leave picks unspent across runs. Each pick buys the next rank in one tree. Gear, stats, spells and talents stay with the hero after death. Existing heroes receive any picks their level has earned and start with Cold Bolt and Heal Minor Wounds if they predate spell selection.

## Retraining at the Resting Stag

Walk onto the inn tile in town and tap **Retrain attributes**. Lower an attribute to free points, assign them elsewhere, then review the changes to damage, critical chance, Life and magic before confirming. Your first completed retraining is free. Later visits cost four gold per hero level. You can cancel the preview for free.

Retraining moves the points already invested in your base attributes. Banked level-up points remain in your pack. You retain earned talents and spells when Spirit drops below a previous rank requirement. Future spell ranks use your new base Spirit. Maximum Life and mana update immediately, and current Life or mana above the new limit is capped.

## Spell paths

Each spell path has five ranks. The base Spirit required for ranks 1 through 5 is **0, 3, 6, 9 and 12**. Points assigned at creation and on level-up count toward this requirement. Spirit from equipment contributes to spell damage, healing and maximum mana. Once learned, a spell stays available with any loadout. A hero can master a path as early as level 15.

| Rank | Storm and Cinder | Runic Wards | Deep Sight | Seidr |
| --- | --- | --- | --- | --- |
| 1 | Magic Arrow and Cold Bolt | Shield and +3 maximum Life | Light and Detect Objects | Detect Monsters |
| 2 | Fire Bolt | Heal Medium Wounds | Detect Traps | Slow Monster |
| 3 | Lightning Bolt and Cold Ball | Levitation | Phase Door | Sleep Monster |
| 4 | Fire Ball | Heal Major Wounds | Clairvoyance | Transmogrify Monster |
| 5 | Ball Lightning | Healing | Teleport | Time Stop |

Open **Spells** to see the mana cost, effect and damage of your learned spells. Tap a bolt and then a highlighted enemy, or aim a burst at visible ground. Self spells take effect on selection. Canceling or tapping an invalid target costs no mana or turn. A successful cast costs one turn. The **Heal** shortcut casts Heal Minor Wounds. Detection spells mark the explored map, including the last known positions of sensed monsters.

The five other trees use the same rank system. **Oathbreaker** adds weapon damage and ends in Cleave. **Hawk Eye** improves critical hits and ends in Chain Lightning. **Stoneguard** adds armor, blocking and thorns. **Blood Drinker** builds Life and life steal. **Deep Prospector** improves Fortune for loot rolls. Their ranks are open at any Spirit. After mastering all 45 ranks, each further third level awards an extra attribute point.

## Returning spells

The original game's catalog has 31 spells. The table above and Heal Minor Wounds account for the 24 brought into this version. Mana costs, durations and areas were tuned for RD2. Spell unlocks come from creation and talent choices.

| Original spell omitted | Reason |
| --- | --- |
| Neutralize Poison | The current mines have no poison status to cure. |
| Resist Cold, Resist Fire, Resist Lightning | Fireward and Coldward equipment provide persistent fire and cold defense. Lightning resistance has no gear or spell path. |
| Return | Portal already provides the town round trip and the return tile. |
| Remove Curse | The Enchanter cleanses equipment. |
| Warcry | Its floor-wide alert depended on enemy pursuit outside the hero’s sight. |

To extend progression, define a spell's stable ID, target, mana cost and effect in [the spell catalog](../src/descent/spells.js). Implement new turn behavior in [the simulation](../src/descent/game.js), then place the ID in a rank in [the spell paths](../src/descent/spell-paths.js). The talent picker and the hero's learned spells use those same ranks. Other permanent stat and ability rewards belong in [the talent trees](../src/descent/talents.js).
