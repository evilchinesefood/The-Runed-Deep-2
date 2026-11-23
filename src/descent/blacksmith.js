import { protection } from "./gear.js";
import { roll } from "./random.js";

export const FORGE_TILE = { x: 15, y: 8 };
export const weaponDamage = (item) => item.base + (item.bonus ?? 0) + (item.enchantment ?? 0);

export function smithPreview(state, slot = "weapon") {
  if (slot !== "weapon" && slot !== "torso") return null;
  const item = state[slot];
  if (!item) return null;
  const weapon = slot === "weapon";
  const rank = weapon ? item.bonus ?? 0 : item.armorBonus ?? 0;
  const value = weapon ? weaponDamage(item) : protection(item);
  return {
    stat: weapon ? "damage" : "armor",
    value,
    locked: Boolean(item.locked),
    temper: { gold: 6 + 4 * rank, after: value + 1 },
    enchant: { gold: 8 + 2 * rank, current: item.enchantment ?? 0, offers: item.enchantOffers ?? null },
    rune: { gold: 12, parts: 2, available: weapon && !item.effect && !item.locked },
    seal: { gold: 12 + 2 * rank, after: value + Math.max(1, Math.ceil(value / 6)) },
  };
}

const fail = (message) => ({ ok: false, message, events: [], stop: true });
const done = (message) => ({ ok: true, message, events: [], stop: true });

export function workGear(state, slot, action, choice) {
  if (state.area !== "town" || state.hero.x !== FORGE_TILE.x || state.hero.y !== FORGE_TILE.y)
    return fail("Visit the blacksmith in town.");
  const preview = smithPreview(state, slot);
  if (!preview) return fail("Select an equipped weapon or coat.");
  if (preview.locked) return fail("This item is permanently sealed.");
  const item = state[slot];

  if (action === "choose" || action === "keep") {
    const offers = item.enchantOffers;
    if (!offers || (action === "choose" && !offers.includes(choice)))
      return fail("Select one of this item's rolled bonuses.");
    if (action === "choose") item.enchantment = choice;
    delete item.enchantOffers;
    return done(action === "keep" ? "Kept the current enchantment." : item.name + " gains +" + choice + " enchanted " + preview.stat + ".");
  }

  if (!["temper", "enchant", "rune", "seal"].includes(action))
    return fail("Select a workshop service.");
  if (action === "enchant" && item.enchantOffers)
    return fail("Choose a rolled bonus or keep the current enchantment.");
  if (action === "rune" && !preview.rune.available)
    return fail("Lightning runes fit weapons with an empty effect.");
  const cost = preview[action];
  if (state.gold < cost.gold) return fail("Requires " + cost.gold + " gold.");
  if (action === "rune" && state.ordinary < cost.parts)
    return fail("Requires " + cost.parts + " ordinary items.");

  state.gold -= cost.gold;
  if (action === "enchant") {
    const base = slot === "weapon" ? item.base : item.armor ?? 0;
    const range = Math.max(3, 2 + Math.floor(base / 3));
    const first = 1 + roll(state, range);
    const second = 1 + roll(state, range - 1);
    item.enchantOffers = [first, second >= first ? second + 1 : second].sort((a, b) => a - b);
    return done("Two enchantments rolled for " + item.name + ".");
  }
  if (action === "rune") {
    state.ordinary -= cost.parts;
    item.effect = "Chain Lightning";
    return done(item.name + " now triggers Chain Lightning on hit.");
  }
  const field = slot === "weapon" ? "bonus" : "armorBonus";
  item[field] = (item[field] ?? 0) + cost.after - preview.value;
  if (action === "seal") {
    item.locked = true;
    delete item.enchantOffers;
    return done(item.name + " is permanently sealed at " + cost.after + " " + preview.stat + ".");
  }
  return done(item.name + " now has " + cost.after + " " + preview.stat + ".");
}
