// Style identifies an item family in the save. Visual IDs can be shared by
// different families and are used for the held, worn, and dropped artwork.
export const GEAR_CATALOG = {
  "ember-maul": { name: "Ember Maul", slot: "weapon", minFloor: 1, visual: "ember-maul" },
  "ember-coat": { name: "Cinderhide Coat", slot: "torso", minFloor: 1, visual: "ember-coat" },
  "tide-glaive": { name: "Tideglass Glaive", slot: "weapon", minFloor: 2, visual: "tide-glaive" },
  "tide-coat": { name: "Tidewarden Coat", slot: "torso", minFloor: 2, visual: "tide-coat" },
  "barrow-cleaver": { name: "Barrow Cleaver", slot: "weapon", minFloor: 3, visual: "barrow-cleaver" },
  "barrow-plate": { name: "Barrow Plate", slot: "torso", minFloor: 3, visual: "barrow-plate" },
};

export function rollGear(state, id, slot, random, milestone = false) {
  const available = Object.entries(GEAR_CATALOG).filter(
    ([, family]) => family.slot === slot && family.minFloor <= state.floor,
  );
  const [style, family] = available[random(available.length)];
  const item = { id, name: family.name, style, slot };
  const lootDepth = state.floor + (state.descent?.difficulty === "hard" ? 4 : 0);
  // A milestone earns top quality even on a replayed floor. Depth remains
  // the main source of better bases as the hero outgrows the early mines.
  const veteran = milestone ? Math.min(2, Math.floor(state.kills / 15)) : 0;
  if (slot === "torso") {
    const quality = milestone ? 1 : random(2);
    item.armor = 1 + Math.floor(lootDepth / 2) + quality + veteran;
  } else {
    const quality = milestone ? 3 : random(4);
    item.base = 3 + 2 * lootDepth + quality + veteran;
    item.bonus = 0;
    item.effect = random(8) === 0 ? "Chain Lightning" : null;
  }
  return item;
}
