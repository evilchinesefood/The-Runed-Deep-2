import { SPELLS } from "./spells.js";

// Presets fill the same 25 editable points a custom hero receives.
export const HERO_PRESETS = {
  brute: { name: "Brute", kit: "maul", spell: "shield", attributes: { might: 15, finesse: 5, vitality: 5, spirit: 0 } },
  deadeye: { name: "Deadeye", kit: "bow", spell: "magic-arrow", attributes: { might: 5, finesse: 15, vitality: 5, spirit: 0 } },
  mystic: { name: "Mystic", kit: "buckler", spell: "cold-bolt", attributes: { might: 3, finesse: 2, vitality: 5, spirit: 15 } },
};

export const STARTER_KITS = {
  maul: {
    name: "Chipped Maul",
    weapon: { id: "starting-maul", name: "Chipped Maul", style: "ember-maul", base: 4 },
  },
  bow: {
    name: "Shortbow",
    weapon: { id: "starting-bow", name: "Shortbow", style: "shaft-bow", base: 2 },
  },
  buckler: {
    name: "Knife & Buckler",
    weapon: { id: "starting-knife", name: "Iron Knife", base: 3 },
    offhand: { id: "starting-buckler", name: "Worn Buckler", style: "iron-buckler", slot: "offhand", armor: 1 },
  },
};

export const STARTER_SPELLS = ["cold-bolt", "magic-arrow", "shield"].map(id => SPELLS[id]);

export function startingEquipment(kitId) {
  const kit = STARTER_KITS[kitId];
  return {
    weapon: { ...kit.weapon, bonus: 0, effect: null },
    offhand: kit.offhand ? { ...kit.offhand } : null,
  };
}
