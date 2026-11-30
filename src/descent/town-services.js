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
      ["Temper", "Spend gold to improve damage or armor. Select equipped gear or a carried workbench item to see the gain."],
      ["Final seal", "Preview the final stat increase. Sealing permanently locks the gear, its rolls, and its socket."],
      ["Salvage and sell", "Break down marked gear for scrap. Sell ordinary scrap for gold, or keep two pieces to craft a rune."],
    ],
  },
  A: {
    name: "Enchanter",
    options: [
      ["Reroll an enchantment", "Pay for two new bonuses. Choose one or keep your current bonus."],
      ["Reroll an affix", "Pick one affix to reroll. You can inspect the replacement and keep the original."],
      ["Cleanse", "Lift a cursed item's penalty and keep its blood pact."],
      ["Imprint", "Give a weapon with an empty intrinsic effect Chain Lightning. Its socket stays free."],
    ],
  },
  R: {
    name: "Rune Forge",
    options: [
      ["Craft", "Spend 12 gold and two scrap for a loose rank I rune."],
      ["Fit and recover", "Fit a loose rune to the selected item or return a fitted rune to your pouch. Sealing locks its socket."],
      ["Fuse", "Choose a rank II preview, then fuse two matching loose rank I runes into the stronger rune."],
    ],
  },
  O: {
    name: "Outfitter",
    options: [
      ["Gear rack", "Tap a piece to compare it with your gear before buying. Purchased items go into your pack."],
      ["Mystery roll", "Choose a weapon, armor, or accessory for a cheaper mystery item. One mystery purchase per rack."],
      ["Restock", "Clearing a mine floor or dying refreshes this hero’s rack. Portal trips preserve its stock. Quality follows the hardest floor and difficulty this hero has cleared."],
    ],
  },
  E: {
    name: "Mine entrance",
    options: [
      ["Continue", "Resume your current mine. If you left by portal, return to the same tile."],
      ["Fresh descent", "Choose a section you have reached, a difficulty, and a modifier. This generates a new mine. You keep your gear, gold, and deepest floor."],
      ["Mine tiers", "Normal and Hard start open. Clear every enemy on a floor on Hard or higher to unlock the next tier for that region. Choose when to move up."],
      ["Rifts", "Fight two elites and a guardian for extra loot. Clearing a tier unlocks the next for that Rift. Choose when to move up."],
      ["The Last Binding", "Collect a seal from each of the four Tier 1 Rift guardians to challenge Sigrun."],
      ["Endless Descent", "After Sigrun, choose a depth. Beat its Warden and take the stairs to unlock the next depth, or replay an earlier one."],
    ],
  },
};
