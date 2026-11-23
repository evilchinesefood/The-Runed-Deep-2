import { GEAR_CATALOG } from "./gear-catalog.js";

const copperKitName = "Copper Pick & Buckler";
const cobaltMantleId = "cobalt-watch-mantle";

export const equipmentSlot = (item) => item.slot || "weapon";
export const equippedItem = (state, item) => state[equipmentSlot(item)];

// Some pre-mantle campaigns already own the original first weapon.
function isCopperKit(item) {
  return item?.style === "copper-kit" || item?.name === "Miner’s Axe";
}

export function protection(item) {
  const base = isCopperKit(item) ? 1 : item?.armor || 0;
  const enchantment = item?.slot === "torso" ? item.enchantment || 0 : 0;
  return base + (item?.armorBonus || 0) + enchantment;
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
  const visual = GEAR_CATALOG[item.style]?.visual;
  if (visual) return visual;
  if (equipmentSlot(item) === "torso") return "mantle";
  return isCopperKit(item) ? "copper-kit" : "axe";
}

export function heroAppearance(state) {
  return {
    weaponStyle: GEAR_CATALOG[state.weapon.style]?.visual,
    torsoStyle: GEAR_CATALOG[state.torso?.style]?.visual,
    knife: state.weapon.id === "starting-knife",
    copperKit: isCopperKit(state.weapon),
    storm: state.weapon.effect === "Chain Lightning",
    forged: state.weapon.bonus > 0 || state.weapon.enchantment > 0,
    armorEtched: Boolean(state.torso?.enchantment || state.torso?.armorBonus),
    armorSealed: Boolean(state.torso?.locked),
    weaponSealed: Boolean(state.weapon.locked),
    mantle: state.torso?.id === cobaltMantleId,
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
  const spot = state.mine.gearSpot;
  if (
    !spot ||
    (!migrating && state.floor !== state.descent.firstFloor) ||
    Object.values(state.descent.visited).some((floor) =>
      floor.drops.some((d) => d.id === cobaltMantleId),
    ) ||
    state.torso.id === cobaltMantleId ||
    state.pack.some((item) => item.id === cobaltMantleId) ||
    state.mine.drops.some((drop) => drop.id === cobaltMantleId)
  )
    return;
  const item = {
    id: cobaltMantleId,
    name: "Cobalt Watch Mantle",
    slot: "torso",
    armor: 2,
  };
  state.mine.drops.push({ id: item.id, x: spot.x, y: spot.y, item });
}
