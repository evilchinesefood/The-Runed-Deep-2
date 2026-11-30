import { mineTier } from "./mine-difficulty.js";
import { effectiveMineFloor } from "./endless.js";
import { activeMineModifier } from "./mine-modifiers.js";
import { rollAffix, RUNES, SETS, UNIQUES, GUARDIAN_SIGNATURES } from "./loot-rules.js";
import { MINE_THEMES } from "./mine-themes.js";
import { GEAR_CATALOG } from "./gear-families.js";
import { activeRiftItemLevel, riftItemLevel } from "./rift.js";
export { GEAR_CATALOG };

const signatures = [
  ...Object.entries(UNIQUES).map(([id, def]) =>
    ({style:def.family, unique:id, name:def.name, rarity:"unique"})),
  ...Object.entries(SETS).flatMap(([id, def]) => Object.entries(def.pieces).map(
    ([style,name]) => ({style, set:id, name, rarity:"set"}))),
];

// Missing preferences give the usual one ticket, including for future gear.
function lootProfile(state) {
  const loot = MINE_THEMES[state.mine?.style]?.loot ?? {};
  if (activeMineModifier(state) !== "blood") return loot;
  return {...loot,
    affixes:{...loot.affixes, sanguine:4 * (loot.affixes?.sanguine ?? 1)},
    runes:{...loot.runes, gore:4 * (loot.runes?.gore ?? 1)},
  };
}

function pick(pool, random, weight) {
  if (pool.length === 1) return pool[0];
  const weights = pool.map(weight);
  let ticket = random(weights.reduce((sum, n) => sum + n, 0));
  for (let i = 0; i < pool.length; i++) {
    if (ticket < weights[i]) return pool[i];
    ticket -= weights[i];
  }
  throw new RangeError("Invalid loot weights or random roll");
}

function rollSignature(style, depth, random, loot) {
  const ticket = random(100);
  const eligible = signatures.filter(option => option.style === style);
  const uniques = eligible.filter(option => option.unique);
  if (uniques.length && ticket >= 99 - Math.min(5, Math.floor(depth / 3))) return pick(uniques, random, signature => loot.uniques?.[signature.unique] ?? 1);
  const sets = eligible.filter(option => option.set);
  if (sets.length && ticket >= 90 - Math.min(8, depth)) return sets[random(sets.length)];
  return null;
}

// Selecting a slot first keeps adding another weapon style from diluting armor loot.
export function randomLootSlot(state, random) {
  const slots = [...new Set(Object.values(GEAR_CATALOG)
    .filter(family => family.minFloor <= effectiveMineFloor(state)).map(family => family.slot))];
  const loot = lootProfile(state);
  return pick(slots, random, slot => loot.slots?.[slot] ?? 1);
}

function pickStyle(state, slot, random) {
  const available = Object.entries(GEAR_CATALOG).filter(
    ([, family]) => family.slot === slot && family.minFloor <= effectiveMineFloor(state),
  );
  if (!available.length) throw new RangeError("No eligible gear family for " + slot);
  const loot = lootProfile(state);
  const [style] = pick(available, random, ([id]) => loot.families?.[id] ?? 1);
  return style;
}

export function rollGear(state, id, slot, random, milestone = false) {
  return rollFamily(state, id, pickStyle(state, slot, random), random, {milestone});
}

export function rollGuardianGear(state, id, guardian, random) {
  const unique = GUARDIAN_SIGNATURES[guardian];
  if (unique && random(4) === 0) {
    const signature = signatures.find(option => option.unique === unique);
    return rollFamily(state, id, signature.style, random, {milestone:true, signature});
  }
  return rollStrongboxGear(state, id, random);
}

export function rollStrongboxGear(state, id, random) {
  if (random(3) === 0) {
    const pool = signatures.filter(s => GEAR_CATALOG[s.style].minFloor <= effectiveMineFloor(state));
    if (pool.length) {
      const loot = lootProfile(state);
      const signature = pick(pool, random, option => {
        const slot = GEAR_CATALOG[option.style].slot;
        return (loot.slots?.[slot] ?? 1) * (loot.families?.[option.style] ?? 1) * (loot.uniques?.[option.unique] ?? 1);
      });
      return rollFamily(state, id, signature.style, random, {milestone:true, signature});
    }
  }
  const style = pickStyle(state, randomLootSlot(state, random), random);
  return rollFamily(state, id, style, random, {milestone:true, guaranteedRare:true});
}

const veteranBonus = kills => Math.min(2, Math.floor(kills / 15));
const weaponBase = (depth, quality, veteran) => 3 + 2 * depth + quality + veteran;

export const topWeaponBase = depth => weaponBase(depth, 3, 0);
export const mineGearLevel = (floor, difficulty) => floor + mineTier(difficulty).itemLevelBonus;

export function ordinaryWeaponRange(floor, difficulty) {
  const depth = mineGearLevel(floor, difficulty);
  return {min:weaponBase(depth, 0, 0), max:topWeaponBase(depth)};
}

export function riftWeaponRange(state, tier, id = "winch") {
  const depth = riftItemLevel(id, tier);
  // The boss rolls after its kill counts. Glassworks can also vent one newt.
  const kills = (state.kills ?? 0) + (id === "glassworks" ? 4 : 3);
  return {min:weaponBase(depth, 0, 0), max:weaponBase(depth, 3, veteranBonus(kills))};
}

function rollFamily(state, id, style, random, {milestone, signature, guaranteedRare}) {
  const loot = lootProfile(state);
  const family = GEAR_CATALOG[style];
  const slot = family.slot;
  const item = { id, name: family.name, style, slot };
  const lootDepth = state.rift ? activeRiftItemLevel(state) : mineGearLevel(effectiveMineFloor(state), state.descent?.difficulty);
  // A milestone earns top quality even on a replayed floor. Depth remains
  // the main source of better bases as the hero outgrows the early mines.
  const veteran = milestone ? veteranBonus(state.kills ?? 0) : 0;
  if (slot !== "weapon") {
    const quality = milestone ? 1 : random(2);
    item.armor = slot === "torso" || slot === "offhand"
      ? 1 + Math.floor(lootDepth / 2) + quality + veteran
      : Math.floor(lootDepth / 4) + quality + veteran;
  } else {
    const quality = milestone ? 3 : random(4);
    item.base = weaponBase(lootDepth, quality, veteran);
    item.bonus = 0;
    item.effect = random(8) === 0 ? "Chain Lightning" : null;
  }
  item.level = lootDepth;
  const qualityRoll = random(100) + Math.min(24, lootDepth) + (milestone ? 8 : 0);
  item.rarity = guaranteedRare || qualityRoll >= 82 ? "rare" : qualityRoll >= 45 || milestone ? "enchanted" : "common";
  Object.assign(item, signature ?? rollSignature(style, lootDepth, random, loot));
  item.affixes = [];
  const count = {common:0, enchanted:1, rare:2, set:2, unique:3}[item.rarity];
  for (let i = 0; i < count; i++) {
    const affix = rollAffix(item, lootDepth, random, item.affixes.map(a => a.id), loot.affixes);
    if (affix) item.affixes.push(affix);
  }
  if (random(100) >= 100 - (loot.curseChance ?? 6)) {
    item.cursed = true;
    const stats = ["might", "spirit", "vitality", "finesse"];
    item.curse = {stat: stats[random(stats.length)], value: -2 - Math.floor(lootDepth / 5)};
  }
  if (random(100) >= 100 - (loot.runeChance ?? 6)) {
    item.rune = pick(Object.keys(RUNES), random, id => loot.runes?.[id] ?? 1);
  }
  return item;
}
