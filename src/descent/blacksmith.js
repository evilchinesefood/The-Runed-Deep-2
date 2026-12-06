import { townDoors } from "./town-layout.js";
import { townServices } from "./town-services.js";
import { workbenchItem } from "./workbench.js";
import { buildStats, equipmentSlot, projectEquipment, protection, itemArmor, SLOT_LABELS, weaponDamage } from "./gear.js";
import { rollAffix, RUNES, SOCKET_RUNES } from "./loot-rules.js";
import { syncVitals } from "./hero-vitals.js";
import { roll } from "./random.js";

export const FORGE_TILE = townDoors.F;
const workshopCounters = {
  temper: "F", seal: "F",
  enchant: "A", choose: "A", keep: "A", reforge: "A", "accept-affix": "A",
  "keep-affix": "A", cleanse: "A", rune: "A",
  craft: "R", fuse: "R", socket: "R", "recover-rune": "R",
};
export { weaponDamage };
const runeCost = { gold: 12, parts: 2 };
const fail = (message) => ({ ok: false, message, events: [], stop: true });
const done = (message) => ({ ok: true, message, events: [], stop: true });

export function smithItem(state,slot) {
  if (slot === "bench") return workbenchItem(state);
  return Object.hasOwn(SLOT_LABELS,slot) ? state[slot] : null;
}

export function smithPreview(state, slot = "weapon") {
  const item = smithItem(state,slot);
  if (!item) return null;
  const weapon = slot === "bench" ? equipmentSlot(item) === "weapon" : slot === "weapon";
  // Older weapons gained exactly one bonus point per temper. Keep their paid ranks.
  const rank = weapon ? (item.temperRank ?? item.bonus ?? 0) : (item.armorBonus ?? 0);
  const gain = weapon ? Math.max(2, Math.ceil(item.base / 4)) : 1;
  const value = weapon ? weaponDamage(item) : itemArmor(item);
  return {
    stat: weapon ? "damage" : "armor",
    value,
    locked: Boolean(item.locked),
    temper: { gold: 6 + 4 * rank, after: value + gain, rank: rank + 1 },
    enchant: { gold: 8 + 2 * rank, current: item.enchantment ?? 0, offers: item.enchantOffers ?? null },
    reforge: { gold: 8 + 2 * rank, offer: item.affixOffer ?? null },
    rune: { ...runeCost, available: weapon && !item.effect && !item.locked },
    cleanse: { gold: 18, available: Boolean(item.cursed) },
    seal: { gold: 12 + 2 * rank, after: value + Math.max(1, Math.ceil((weapon ? value : protection(item)) / 6)) },
  };
}

// Project the same equipment swap and paid ranks used at the forge. No gold or
// gear is changed by inspection, including for older weapons with implicit ranks.
export function temperCrossover(state, item) {
  if (equipmentSlot(item) !== "weapon" || !(item.base > state.weapon?.base) || item.locked) return null;
  const projected = projectEquipment(state, {...item}, "weapon");
  const current = buildStats(state).damage;
  let damage = buildStats(projected).damage;
  if (damage > current) return null;
  let count = 0, gold = 0;
  while (damage <= current) {
    const quote = smithPreview(projected, "weapon");
    gold += quote.temper.gold;
    projected.weapon.bonus = (projected.weapon.bonus ?? 0) + quote.temper.after - quote.value;
    projected.weapon.temperRank = quote.temper.rank;
    count++;
    damage = buildStats(projected).damage;
  }
  return {count,gold,damage,current};
}

function pay(state, cost) {
  if (state.gold < cost.gold) return fail("Requires " + cost.gold + " gold.");
  if (cost.parts && state.ordinary < cost.parts) return fail("Requires " + cost.parts + " ordinary items.");
  state.gold -= cost.gold;
  if (cost.parts) state.ordinary -= cost.parts;
}

function socketRune(state, item, rune) {
  if (rune !== null && (!Object.hasOwn(SOCKET_RUNES, rune) || !(state.runes?.[rune] > 0)))
    return fail("Craft or remove that rune first.");
  if (rune === (item.rune ?? null)) return fail("Select a different rune.");
  const bag = state.runes ??= {};
  if (item.rune) bag[item.rune] = (bag[item.rune] ?? 0) + 1;
  if (rune) bag[rune]--;
  item.rune = rune;
  return done(rune ? SOCKET_RUNES[rune].name + " fitted to " + item.name + "." : "Rune returned to your pouch.");
}

function workshopAction(state, slot, action, choice) {
  if (!Object.hasOwn(workshopCounters, action)) return fail("Select a workshop service.");
  const counter = workshopCounters[action], tile = townDoors[counter];
  if (state.area !== "town" || state.hero.x !== tile.x || state.hero.y !== tile.y)
    return fail("Visit the " + townServices[counter].name + " in town.");
  const p = smithPreview(state, slot);
  if (!p) return fail("Select equipped gear.");
  if (action === "recover-rune") {
    const owned = [...state.pack, ...Object.keys(SLOT_LABELS).map(key => state[key])];
    const source = owned.find(gear => gear && gear.id === choice);
    if (!source?.rune || source.locked) return fail("Select an unsealed item with a fitted rune.");
    return socketRune(state, source, null);
  }
  if (action === "fuse") {
    if (!Object.hasOwn(RUNES, choice)) return fail("Select a rank I rune.");
    const count = state.runes?.[choice] ?? 0;
    if (!Number.isInteger(count) || count < 2) return fail("Requires two matching rank I runes in your pouch.");
    const upgraded = choice + "-2";
    state.runes[choice] -= 2;
    state.runes[upgraded] = (state.runes[upgraded] ?? 0) + 1;
    return done(SOCKET_RUNES[upgraded].name + " forged and added to your pouch.");
  }
  if (action === "craft") {
    if (!Object.hasOwn(RUNES, choice)) return fail("Select a rune recipe.");
    const problem = pay(state, runeCost);
    if (problem) return problem;
    const bag = state.runes ??= {};
    bag[choice] = (bag[choice] ?? 0) + 1;
    return done(RUNES[choice].name + " crafted and added to your rune pouch.");
  }

  if (p.locked) return fail("This item is permanently sealed.");
  const item = smithItem(state,slot);

  if (action === "choose" || action === "keep") {
    const offers = item.enchantOffers;
    if (!offers || (action === "choose" && !offers.includes(choice)))
      return fail("Select one of this item's rolled bonuses.");
    if (action === "choose") item.enchantment = choice;
    delete item.enchantOffers;
    return done(action === "keep" ? "Kept the current enchantment." : item.name + " gains +" + choice + " enchanted " + p.stat + ".");
  }
  if (action === "accept-affix" || action === "keep-affix") {
    const offer = item.affixOffer;
    if (!offer || !item.affixes?.[offer.index]) return fail("Roll a replacement first.");
    if (action === "accept-affix") item.affixes[offer.index] = offer.replacement;
    delete item.affixOffer;
    return done(action === "accept-affix" ? "Replacement affix applied." : "Kept the original affix.");
  }
  if (item.enchantOffers || item.affixOffer)
    return fail("Accept or keep the pending workshop roll first.");
  if (action === "socket") return socketRune(state, item, choice);
  if (action === "reforge" && (!Number.isInteger(choice) || !item.affixes?.[choice]))
    return fail("Select an affix on this item.");
  if (action === "cleanse" && !p.cleanse.available) return fail("This item has no curse.");
  if (action === "rune" && !p.rune.available)
    return fail("Lightning imprints fit weapons with an empty intrinsic effect.");

  const cost = p[action];
  const problem = pay(state, cost);
  if (problem) return problem;
  if (action === "reforge") {
    const excluded = item.affixes.filter((_, index) => index !== choice).map(affix => affix.id);
    item.affixOffer = {
      index: choice,
      replacement: rollAffix(item, item.level ?? 1, n => roll(state, n), excluded),
    };
    return done("Replacement rolled. Choose which affix to keep.");
  }
  if (action === "enchant") {
    const base = p.stat === "damage" ? item.base : item.armor ?? 0;
    const range = Math.max(3, 2 + Math.floor(base / 3));
    const first = 1 + roll(state, range);
    const second = 1 + roll(state, range - 1);
    item.enchantOffers = [first, second >= first ? second + 1 : second].sort((a, b) => a - b);
    return done("Two enchantments rolled for " + item.name + ".");
  }
  if (action === "rune") {
    item.effect = "Chain Lightning";
    return done(item.name + " now triggers Chain Lightning on hit.");
  }
  if (action === "cleanse") {
    item.cursed = false;
    return done("Curse lifted from " + item.name + ".");
  }
  const field = p.stat === "damage" ? "bonus" : "armorBonus";
  item[field] = (item[field] ?? 0) + cost.after - p.value;
  if (action === "seal") {
    item.locked = true;
    return done(item.name + " is permanently sealed at " + cost.after + " " + p.stat + ".");
  }
  if (p.stat === "damage") item.temperRank = cost.rank;
  return done(item.name + " tempered · " + p.value + " → " + cost.after + " " + p.stat + ".");
}

export function workGear(state, slot, action, choice) {
  const result = workshopAction(state, slot, action, choice);
  if (result.ok) syncVitals(state);
  return result;
}
