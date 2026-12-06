import { watchedEffects } from "./gear-watch.js";
import { weaponDamage } from "./blacksmith.js";
import { equipmentComparison, equipmentSlot, equippedItem, itemArmor, affixArmor, SLOT_LABELS } from "./gear.js";
import { ABILITIES, SETS, statUnit } from "./loot-rules.js";

export const statNames = {
  damage: "Damage", armor: "Total armor", range: "Attack range", crit: "Critical chance",
  fireResist:"Fire resistance", coldResist:"Cold resistance", crushing:"Hook collision damage",
  riposting:"Riposte bonus", kindling:"Burn tick bonus", echoing:"Echo interval", reaping:"Weapon bonus per kill",
  thorns: "Thorns", leech: "Life on hit", block: "Block chance", heal: "Healing bonus",
  life: "Bonus Life", mana: "Bonus Mana", fortune: "Bonus scrap per kill",
  might: "Might", finesse: "Finesse", vitality: "Vitality", spirit: "Spirit",
};

export const abilityName = id => ABILITIES[id]?.name ?? id;
export const wornPosition = (state, item) => Object.keys(SLOT_LABELS).find(slot => state[slot]?.id === item.id);

export function armorBreakdown(item) {
  const parts = [(item.armor ?? 0) + " base"];
  if (item.armorBonus) parts.push(item.armorBonus + " forge");
  if (item.enchantment) parts.push(item.enchantment + " enchant");
  const affix = affixArmor(item);
  if (affix) parts.push(affix + " affix");
  return parts.join(" + ");
}

export function itemStat(item) {
  if (equipmentSlot(item) === "weapon") return weaponDamage(item) + " damage";
  const total = itemArmor(item);
  return total + " armor" + (total !== (item.armor ?? 0) ? " · " + armorBreakdown(item) : "");
}

export function compareGear(state, item, position, comparison = equipmentComparison(state, item, position)) {
  const old = equippedItem(state, item, position);
  const {before, after} = comparison;
  const weapon = equipmentSlot(item) === "weapon";
  const rows = [];
  function change(label, from, to, unit = "") {
    const delta = to - from;
    rows.push([label, from + unit + " → " + to + unit + (delta ? " (" + (delta > 0 ? "+" : "−") + Math.abs(delta) + ")" : "")]);
  }
  for (const [key, label] of Object.entries(statNames)) {
    if (key === "echoing" && after[key] !== before[key]) {
      const interval = value => value ? value + " casts" : "Off";
      rows.push([label, interval(before[key]) + " → " + interval(after[key])]);
      continue;
    }
    if (after[key] !== before[key] || key === (weapon ? "damage" : "armor"))
      change(label, before[key], after[key], statUnit(key));
  }
  const base = weapon ? "base" : "armor";
  if (old && old[base] !== item[base] && (old.bonus || old.armorBonus || old.enchantment || item.bonus || item.armorBonus || item.enchantment))
    change(weapon ? "Base damage" : "Base armor", old[base] ?? 0, item[base] ?? 0);
  for (const id of before.abilities) {
    if (!after.abilities.includes(id)) rows.push(["Lose effect", abilityName(id)]);
  }
  for (const id of after.abilities) {
    if (!before.abilities.includes(id)) rows.push(["Gain effect", abilityName(id)]);
  }
  if (old?.effect && old.effect === item.effect) rows.push(["Keep effect", item.effect]);
  for (const id of new Set([...before.sets, ...after.sets].map(set => set.id))) {
    const count = sets => sets.find(set => set.id === id)?.count ?? 0;
    if (count(before.sets) !== count(after.sets)) change(SETS[id].name, count(before.sets), count(after.sets));
  }
  return rows;
}

export function nextLoot(kills) {
  if (!kills) return "1 kill to the Copper Pick & Buckler";
  const remaining = 5 - kills % 5;
  const slot = (kills + remaining) % 10 === 5 ? "weapon" : "armor";
  return remaining + (remaining === 1 ? " kill" : " kills") + " to guaranteed " + slot;
}

export function recentGearIds(state) {
  return (state.area === "mine" ? state.haul : state.lastHaul)?.itemIds ?? [];
}

export function packItems(state, view) {
  const recent = recentGearIds(state);
  const rank = new Map(recent.map((id, i) => [id, i]));
  return state.pack.filter(item => {
    if (view === "Since town") return rank.has(item.id);
    if (view === "Starred") return item.favorite;
    return true;
  }).sort((a, b) => Number(Boolean(watchedEffects(state,b).length)) - Number(Boolean(watchedEffects(state,a).length)) ||
    (rank.get(b.id) ?? -1) - (rank.get(a.id) ?? -1));
}
