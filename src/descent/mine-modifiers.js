// One modifier belongs to an entire fresh descent, including its visited floors.
export const MINE_MODIFIERS = {
  none: {name:"None", description:"Ordinary enemies and the section’s usual drops."},
  elite: {name:"Elite Hunt", description:"One marked elite per floor has double Life, hits for +2 and drops an extra item."},
  blood: {name:"Blood Price", description:"Every enemy hits for +3. Gear favors Vampiric affixes and fitted Blood Runes."},
};

export function activeMineModifier(state) {
  return state.rift ? "none" : state.descent?.modifier ?? "none";
}
