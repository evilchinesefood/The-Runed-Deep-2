import { GEAR_CATALOG } from "./gear-families.js";
import { addPower, AFFIXES, ATTRIBUTES, SOCKET_RUNES, SETS, STAT_LABELS, UNIQUES } from "./loot-rules.js";
import { addTalentPowers } from "./talents.js";

const copperKitName = "Copper Pick & Buckler";
export const cobaltMantleId = "cobalt-watch-mantle";

export const SLOT_LABELS = {
  weapon: "Weapon", offhand: "Off-hand", torso: "Body", head: "Head", hands: "Hands",
  feet: "Feet", cloak: "Cloak", backpack: "Pack", neck: "Neck", ring1: "Left ring", ring2: "Right ring",
};

export const equipmentSlot = item => item.slot ?? GEAR_CATALOG[item.style]?.slot ?? "weapon";

export function equipPosition(state, item, preferred) {
  const slot = equipmentSlot(item);
  if (slot !== "ring") return slot;
  if (preferred === "ring1" || preferred === "ring2") return preferred;
  for (const finger of ["ring1","ring2"]) {
    if (state[finger]?.id === item.id) return finger;
  }
  return !state.ring1 || state.ring2 ? "ring1" : "ring2";
}

export const equippedItem = (state, item, preferred) => state[equipPosition(state, item, preferred)];

function offhandFits(weapon, offhand) {
  const main = GEAR_CATALOG[weapon?.style];
  const type = GEAR_CATALOG[offhand?.style]?.type;
  if (type === "quiver") return main?.accepts === type;
  return main?.hands !== 2;
}

export function equipPlan(state, item, preferred) {
  const slot = equipPosition(state, item, preferred);
  const displaced = [];
  if (!Object.hasOwn(SLOT_LABELS, slot) || (preferred && preferred !== slot))
    return {slot, displaced, error:"That item does not fit this slot."};
  if (slot === "offhand" && !offhandFits(state.weapon,item) && GEAR_CATALOG[item.style]?.type === "quiver")
    return {slot, displaced, error:"Equip a bow before wearing a quiver."};
  if (slot === "offhand" && !offhandFits(state.weapon,item))
    return {slot, displaced, error:"Equip a one-handed weapon before wearing a shield."};

  if (state[slot] && state[slot].id !== item.id) displaced.push(state[slot]);
  if (slot === "weapon" && state.offhand && !offhandFits(item,state.offhand)) displaced.push(state.offhand);
  return {slot, displaced};
}

function wear(state, item, slot) {
  if (equipmentSlot(item) === "ring") {
    const other = slot === "ring1" ? "ring2" : "ring1";
    if (state[other]?.id === item.id) state[other] = null;
  }
  if (slot === "weapon" && state.offhand && !offhandFits(item,state.offhand)) state.offhand = null;
  state[slot] = item;
}

export function projectEquipment(state, item, preferred) {
  const plan = equipPlan(state, item, preferred);
  if (plan.error) return state;
  const projected = {...state};
  wear(projected, item, plan.slot);
  return projected;
}

// The caller removes the item from its source only after validating the plan.
// Displaced items, including the shield stowed for a bow, remain owned.
export function equipItem(state, item, preferred) {
  const plan = equipPlan(state, item, preferred);
  if (!plan.error) {
    wear(state, item, plan.slot);
    state.pack.push(...plan.displaced);
  }
  return plan;
}

export function buildStats(state) {
  const stats = Object.fromEntries(Object.keys(STAT_LABELS).map(stat => [stat, 0]));
  for (const stat of Object.keys(ATTRIBUTES)) stats[stat] = state.hero?.attributes?.[stat] ?? 0;
  const abilities = new Set();
  const setPieces = new Map();
  const weapon = state.weapon;
  stats.damage = weaponDamage(weapon);
  stats.range = GEAR_CATALOG[weapon?.style]?.range ?? 1;

  for (const slot of Object.keys(SLOT_LABELS)) {
    const item = state[slot];
    if (!item) continue;
    stats.armor += protection(item);
    addPower(stats, abilities, GEAR_CATALOG[item.style]);
    addPower(stats, abilities, UNIQUES[item.unique]);
    addPower(stats, abilities, SOCKET_RUNES[item.rune]);
    if (item.effect === "Chain Lightning") abilities.add("chain");
    for (const affix of item.affixes ?? []) {
      const def = AFFIXES[affix.id];
      if (!def) continue;
      if (def.lowerIsBetter) stats[def.stat] = Math.min(stats[def.stat] || Infinity, affix.value);
      else stats[def.stat] += affix.value;
    }
    if (item.curse) {
      stats.leech += 2;
      if (item.cursed) stats[item.curse.stat] += item.curse.value;
    }
    if (SETS[item.set]?.pieces[item.style]) {
      if (!setPieces.has(item.set)) setPieces.set(item.set, new Set());
      setPieces.get(item.set).add(item.style);
    }
  }

  stats.sets = [];
  for (const [id, pieces] of setPieces) {
    stats.sets.push({id, count:pieces.size});
    for (const bonus of SETS[id].bonuses) {
      if (pieces.size >= bonus.count) addPower(stats, abilities, bonus);
    }
  }
  addTalentPowers(state, stats, abilities);
  stats.damage = Math.max(1, stats.damage + stats.might);
  stats.crit = Math.max(0, Math.min(100, stats.crit + 2 * stats.finesse));
  stats.life += 3 * stats.vitality;
  stats.mana += stats.spirit;
  stats.heal += stats.spirit;
  stats.block = Math.min(75, stats.block);
  stats.fireResist = Math.min(75, stats.fireResist);
  stats.coldResist = Math.min(75, stats.coldResist);
  stats.abilities = [...abilities];
  return stats;
}

export const comparisonLabels = {
  upgrade: "Straight upgrade", tradeoff: "Tradeoff", equal: "No stat change",
  downgrade: "Downgrade", blocked: "Slot blocked",
};

// Compare the hero after equipping, including displaced gear and active set powers.
// A higher untempered base and progress toward a future set bonus have their own cues.
export function equipmentComparison(state, item, position) {
  const before = buildStats(state);
  const projected = projectEquipment(state, item, position);
  if (projected === state) return {kind:"blocked", before, after:before};
  const after = buildStats(projected);
  let gain = after.abilities.some(id => !before.abilities.includes(id));
  let loss = before.abilities.some(id => !after.abilities.includes(id));
  for (const key of Object.keys(before)) {
    if (typeof before[key] !== "number") continue;
    // An absent echo has zero frequency; shorter positive intervals cast more often.
    const oldValue = key === "echoing" && before[key] ? 1/before[key] : before[key];
    const newValue = key === "echoing" && after[key] ? 1/after[key] : after[key];
    if (newValue > oldValue) gain = true;
    if (newValue < oldValue) loss = true;
  }
  const kind = gain ? (loss ? "tradeoff" : "upgrade") : (loss ? "downgrade" : "equal");
  return {kind, before, after};
}

// Some pre-mantle campaigns already own the original first weapon.
function isCopperKit(item) {
  return item?.style === "copper-kit" || item?.name === "Miner’s Axe";
}

export function weaponDamage(item) {
  return (item?.base ?? 0) + (item?.bonus ?? 0) + (item?.enchantment ?? 0);
}

export function protection(item) {
  const base = isCopperKit(item) ? 1 : item?.armor || 0;
  const enchantment = item && equipmentSlot(item) !== "weapon" ? item.enchantment || 0 : 0;
  return base + (item?.armorBonus || 0) + enchantment;
}

export function affixArmor(item) {
  return (item.affixes ?? []).reduce((total, affix) =>
    AFFIXES[affix.id]?.stat === "armor" ? total + affix.value : total, 0);
}

export function itemArmor(item) {
  return protection(item) + affixArmor(item);
}

export function copperKit(id) {
  return {
    id,
    name: copperKitName,
    base: 5,
    bonus: 0,
    effect: null,
    style: "copper-kit",
  };
}

export function dropFigure(item) {
  const visual = UNIQUES[item.unique]?.visual ?? SETS[item.set]?.visuals?.[item.style] ?? GEAR_CATALOG[item.style]?.visual;
  if (visual) return visual;
  if (equipmentSlot(item) === "torso") return "mantle";
  return isCopperKit(item) ? "copper-kit" : "axe";
}

export function heroAppearance(state) {
  return {
    gearStyles: Object.keys(SLOT_LABELS)
      .filter(slot => slot !== "weapon" && slot !== "torso" && state[slot])
      .map(slot => dropFigure(state[slot])),
    weaponRune: state.weapon.rune,
    weaponStyle: GEAR_CATALOG[state.weapon.style]?.visual,
    torsoStyle: GEAR_CATALOG[state.torso?.style]?.visual,
    knife: (state.weapon.originalLook ?? state.weapon.id) === "starting-knife",
    copperKit: isCopperKit(state.weapon),
    storm: buildStats(state).abilities.includes("chain"),
    forged: state.weapon.bonus > 0 || state.weapon.enchantment > 0,
    armorEtched: Boolean(state.torso?.enchantment || state.torso?.armorBonus),
    armorSealed: Boolean(state.torso?.locked),
    weaponSealed: Boolean(state.weapon.locked),
    mantle: (state.torso?.originalLook ?? state.torso?.id) === cobaltMantleId,
  };
}

export function ensureEarlyGear(state, migrating = false) {
  if (!state.torso) {
    state.torso = {
      id: "trail-leathers",
      name: "Trail Leathers",
      slot: "torso",
      armor: 0,
    };
  }
  // Pre-claim-flag saves can still identify the original mantle by its stable
  // ID in the hero's inventory or haul. A transferred mantle has a Stag ID.
  if (state.torso.id === cobaltMantleId || state.pack.some(item => item.id === cobaltMantleId) ||
      [state.haul, state.lastHaul].some(haul => haul?.itemIds?.includes(cobaltMantleId))) {
    state.claimedMantle = true;
  }
  const spot = state.mine.gearSpot;
  if (state.claimedMantle) {
    // Older builds could already have regenerated this drop. An active side
    // trip keeps the real mine in its checkpoint.
    const mineCampaign = state.rift?.checkpoint ?? state.endless?.checkpoint ?? state;
    for (const floor of [mineCampaign.mine, ...Object.values(mineCampaign.descent.visited)]) {
      if (floor.drops.some(drop => drop.id === cobaltMantleId))
        floor.drops = floor.drops.filter(drop => drop.id !== cobaltMantleId);
    }
    return;
  }
  if (!spot || (!migrating && state.floor !== state.descent.firstFloor) ||
      Object.values(state.descent.visited).some(floor => floor.drops.some(d => d.id === cobaltMantleId)) ||
      state.mine.drops.some(drop => drop.id === cobaltMantleId)) return;
  const item = {
    id: cobaltMantleId,
    name: "Cobalt Watch Mantle",
    slot: "torso",
    armor: 2,
  };
  state.mine.drops.push({ id: item.id, x: spot.x, y: spot.y, item });
}
