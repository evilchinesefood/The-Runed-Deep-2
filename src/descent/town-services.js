export const townServices = {
  I: {
    name: "Resting Stag",
    options: [
      ["Rest", "Walking into the inn refills Life and Mana for free."],
      ["Shared chest", "Deposit gear from your pack, then take it out with either hero. The chest holds 12 pieces."],
      ["Your heroes", "Create or switch to a second hero. Each keeps their own location, gear, gold, and progression."],
      ["Retrain attributes", "Move points between your attributes and review the changes before paying. Your first retraining is free."],
    ],
  },
  F: {
    name: "Blacksmith",
    options: [
      ["Temper", "Select an equipped item and spend gold to raise its damage or armor. The workshop shows the exact increase."],
      ["Enchant and reforge", "Reroll the enchantment or a chosen affix. Compare the new roll and keep whichever you prefer."],
      ["Rune pouch", "Craft runes with gold and scrap, fit them to gear, or recover them from unsealed gear. Fuse two matching loose rank I runes into one rank II rune."],
      ["Cleanse and imprint", "Eligible items can have a curse removed or gain Chain Lightning. Check Enchant & finish for the options on your item."],
      ["Final seal", "Preview one last stat increase. Confirming permanently locks the item and its socket."],
      ["Sell scrap", "Trade ordinary gear for gold. Sell surplus to keep enough scrap for crafting a rune."],
    ],
  },
  E: {
    name: "Mine entrance",
    options: [
      ["Continue", "Resume your current mine. If you left by portal, return to the same tile."],
      ["Fresh descent", "Choose a section you have reached, a difficulty, and a modifier. This generates a new mine. You keep your gear, gold, and deepest floor."],
      ["Rifts", "Fight two elites and a guardian for extra loot. Clearing a tier unlocks the next for that Rift. Choose when to move up."],
      ["The Last Binding", "Collect a seal from each of the four Tier 1 Rift guardians to challenge Sigrun."],
      ["Endless Descent", "After Sigrun, choose a depth. Beat its Warden and take the stairs to unlock the next depth, or replay an earlier one."],
    ],
  },
};
