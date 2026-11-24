import { enemyDefinition } from "./enemy-catalog.js";
import { createRiftRoom } from "./rift-rooms.js";

export const RIFT_DEPTH = 4;
export const RIFT_TIERS = [
  { tier:1, healthMultiplier:1, damageBonus:0, itemLevel:4 },
  { tier:2, healthMultiplier:1.5, damageBonus:2, itemLevel:8 },
  { tier:3, healthMultiplier:2.25, damageBonus:5, itemLevel:12 },
  { tier:4, healthMultiplier:3.25, damageBonus:9, itemLevel:16 },
  { tier:5, healthMultiplier:4.5, damageBonus:14, itemLevel:20 },
];

const oldTier = difficulty => difficulty === "hard" ? 2 : 1;
export function activeRiftTier(state) {
  return state.rift.tier ?? oldTier(state.rift.difficulty);
}

export function riftAccess(state) {
  if (state.riftProgress) return state.riftProgress;
  // The old save retained its latest haul and difficulty. An active run
  // overwrote that difficulty, so only its own victory identifies its tier.
  let cleared = 0;
  if (state.rift?.cleared) cleared = activeRiftTier(state);
  else if (state.lastHaul?.rift === "cleared")
    cleared = state.rift ? 1 : oldTier(state.riftDifficulty);
  const unlocked = Math.min(RIFT_TIERS.length, cleared + 1);
  return {unlocked, selected:Math.min(unlocked, oldTier(state.riftDifficulty))};
}

export function unlockNextRiftTier(state) {
  const progress = state.riftProgress ??= {...riftAccess(state)};
  const cleared = activeRiftTier(state);
  const next = Math.min(RIFT_TIERS.length, cleared + 1);
  // An in-flight legacy Hard run can earn its first recorded victory here.
  progress.selected = cleared;
  if (next > progress.unlocked) {
    progress.unlocked = next;
    state.rift.unlockedTier = next;
  }
}

// Earlier campaigns kept only the last clear on each tier and one haul recap.
export function restoreKeeperBests(state) {
  if (state.keeperBestTurnsByTier) return;
  const bests = {};
  for (const [tier, turns] of Object.entries(state.keeperTurnsByTier ?? {})) {
    if (Number.isInteger(turns) && turns > 0) bests[tier] = turns;
  }
  const haul = state.lastHaul;
  if (haul?.rift === "cleared" && Number.isInteger(haul.riftTier) && haul.keeperTurns > 0) {
    const tier = haul.riftTier;
    for (const turns of [haul.keeperTurns, haul.previousKeeperTurns]) {
      if (Number.isInteger(turns) && turns > 0) bests[tier] = Math.min(bests[tier] ?? turns, turns);
    }
    haul.bestKeeperTurns = bests[tier];
  }
  state.keeperBestTurnsByTier = bests;
}

const encounters = [
  {kind:"kobold-slinger", name:"Elite Winch Slinger"},
  {kind:"winch-bombardier", name:"Elite Powder Sapper"},
  {kind:"bell-keeper", name:"Bell Keeper"},
];

export function makeRiftMine(stage, tier) {
  const mine = createRiftRoom(stage);
  const {kind, name} = encounters[stage];
  const boss = stage === encounters.length - 1;
  const base = enemyDefinition(kind).hp + 3 * (RIFT_DEPTH - 1);
  const normalHp = boss ? base : Math.ceil(base * 1.75);
  const maxHp = Math.ceil(normalHp * RIFT_TIERS[tier - 1].healthMultiplier);
  mine.enemies = [{
    ...mine.spawn, kind, name, id:"rift-foe-" + stage, hp:maxHp, maxHp,
    riftRank:boss ? "boss" : "elite",
  }];
  return mine;
}
