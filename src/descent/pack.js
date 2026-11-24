import { weaponDamage } from "./blacksmith.js";
import { equipmentSlot, equippedItem, protection } from "./gear.js";

export function compareGear(state, item) {
  const old = equippedItem(state, item);
  const weapon = equipmentSlot(item) === "weapon";
  const armor = protection(state.torso) + protection(state.weapon);
  const rows = [];
  function change(label, from, to) {
    const delta = to - from;
    rows.push([label, from + " → " + to + (delta ? " (" + (delta > 0 ? "+" : "−") + Math.abs(delta) + ")" : "")]);
  }
  if (weapon) change("Damage", weaponDamage(old), weaponDamage(item));
  if (!weapon || protection(old) !== protection(item)) {
    change("Total armor", armor, armor - protection(old) + protection(item));
  }
  if (old.effect && old.effect !== item.effect) rows.push(["Lose effect", old.effect]);
  if (item.effect) rows.push([old.effect === item.effect ? "Keep effect" : "Gain effect", item.effect]);
  const base = weapon ? "base" : "armor";
  if (old[base] !== item[base] && (old.bonus || old.armorBonus || old.enchantment || item.bonus || item.armorBonus || item.enchantment))
    change(weapon ? "Base damage" : "Base armor", old[base] ?? 0, item[base] ?? 0);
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
  }).sort((a, b) => (rank.get(b.id) ?? -1) - (rank.get(a.id) ?? -1));
}
