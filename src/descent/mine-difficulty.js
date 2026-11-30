import { MINE_SEQUENCE, MINE_THEMES } from "./mine-themes.js";

// Ordinary mines have a separate ladder on each hero for each region.
export const MINE_TIERS = [
  {tier:1, id:"normal", label:"Normal", lifeMultiplier:1, damageBonus:0, itemLevelBonus:0},
  {tier:2, id:"hard", label:"Hard", lifeMultiplier:1.5, damageBonus:2, itemLevelBonus:4},
  {tier:3, id:"tier3", label:"Tier 3", lifeMultiplier:2.25, damageBonus:5, itemLevelBonus:8},
  {tier:4, id:"tier4", label:"Tier 4", lifeMultiplier:3.25, damageBonus:9, itemLevelBonus:12},
  {tier:5, id:"tier5", label:"Tier 5", lifeMultiplier:4.5, damageBonus:14, itemLevelBonus:16},
];

export const mineTier = id => MINE_TIERS.find(t => t.id === id) ?? MINE_TIERS[0];

function legacyMineTiers(state) {
  const records = {};
  const campaign = (state.rift ?? state.endless) ? (state.rift ?? state.endless).checkpoint : state;
  // The old shop kept the best cleared floor and difficulty, without a theme.
  // Credit it only where all possible section lengths identify the same theme.
  if (state.outfitter?.difficulty === "hard") {
    const number = state.outfitter.floor;
    let earliest = 1, latest = 0;
    const candidates = MINE_SEQUENCE.filter(id => {
      const {minFloors, maxFloors} = MINE_THEMES[id];
      latest += maxFloors;
      const possible = earliest <= number && number <= latest;
      earliest += minFloors;
      return possible;
    });
    if (candidates.length === 1) records[candidates[0]] = {unlocked:3, selected:1};
  }
  if (campaign?.descent?.difficulty === "hard") {
    for (const floor of [...Object.values(campaign.descent.visited ?? {}), campaign.mine]) {
      if (floor?.style && floor.enemies?.length === 0)
        records[floor.style] = {unlocked:3, selected:2};
    }
    const active = campaign.mine?.style;
    if (active) records[active] = {unlocked:records[active]?.unlocked ?? 2, selected:2};
  }
  return records;
}

export function restoreMineTiers(state) {
  return state.mineTiers ??= legacyMineTiers(state);
}

export function mineAccess(state, region) {
  return (state.mineTiers ?? legacyMineTiers(state))[region] ?? {unlocked:2, selected:1};
}

export function clearMineTier(state) {
  const region = state.mine.style;
  const records = restoreMineTiers(state);
  const access = mineAccess(state, region);
  const cleared = mineTier(state.descent.difficulty).tier;
  if (!region || cleared !== access.unlocked || cleared >= MINE_TIERS.length) return;
  records[region] = {...access, unlocked:cleared + 1};
  return {type:"mine-tier", region, tier:cleared + 1};
}
