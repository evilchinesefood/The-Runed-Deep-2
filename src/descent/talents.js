import { addPower } from "./loot-rules.js";
import { SPELL_PATHS } from "./spell-paths.js";

// Each entry adds its power to the previous ranks. The keys are saved on the hero.
export const TALENT_TREES = {
  breaker: { name: "Oathbreaker", ranks: [
    {stats:{damage:2}}, {stats:{might:1, armor:1}}, {stats:{damage:3}},
    {stats:{might:2, leech:1}}, {stats:{damage:3}, ability:"cleave"},
  ]},
  marksman: { name: "Hawk Eye", ranks: [
    {stats:{crit:4}}, {stats:{finesse:1, damage:1}}, {stats:{crit:6}},
    {stats:{finesse:2, damage:2}}, {stats:{crit:6}, ability:"chain"},
  ]},
  bastion: { name: "Stoneguard", ranks: [
    {stats:{armor:1, life:3}}, {stats:{block:5}}, {stats:{thorns:2}},
    {stats:{armor:2}}, {stats:{block:10, thorns:4}},
  ]},
  blood: { name: "Blood Drinker", ranks: [
    {stats:{leech:1}}, {stats:{life:6}}, {stats:{vitality:2}},
    {stats:{leech:2}}, {stats:{leech:3, life:6}},
  ]},
  delver: { name: "Deep Prospector", ranks: [
    {stats:{fortune:1}}, {stats:{armor:1}}, {stats:{fortune:1, life:3}},
    {stats:{fortune:2}}, {stats:{fortune:3, might:2}},
  ]},
  ...SPELL_PATHS,
};

export const TALENT_INTERVAL = 3;
const trees = Object.keys(TALENT_TREES);
export const TALENT_CAPACITY = trees.reduce((n, id) => n + TALENT_TREES[id].ranks.length, 0);

export function ensureTalents(state) {
  return state.hero.talents ??= {ranks:{}};
}

export function talentRank(state, id) {
  return state.hero?.talents?.ranks?.[id] ?? 0;
}

function ranksSpent(state) {
  return trees.reduce((total, id) => total + talentRank(state, id), 0);
}

export function availableTalents(state) {
  const earned = Math.floor((state.hero.progression?.level ?? 1) / TALENT_INTERVAL);
  return Math.max(0, Math.min(TALENT_CAPACITY, earned) - ranksSpent(state));
}

export function nextTalentLevel(state) {
  return (ranksSpent(state) + 1) * TALENT_INTERVAL;
}

const requiredSpirit = [0, 3, 6, 9, 12];

export function baseSpiritNeeded(id, rank) {
  return Object.hasOwn(SPELL_PATHS, id) ? requiredSpirit[rank - 1] : 0;
}

export function talentOffer(state) {
  if (!availableTalents(state)) return [];
  const baseSpirit = state.hero.attributes?.spirit ?? 0;
  return trees.filter(id => {
    const rank = talentRank(state, id);
    return rank < TALENT_TREES[id].ranks.length && baseSpirit >= baseSpiritNeeded(id, rank + 1);
  });
}

// A high-level hero may bank many picks while saving attribute points for
// advanced spells. Convert excess milestones only after every rank is learned.
export function grantMasteryPoints(state) {
  if (ranksSpent(state) < TALENT_CAPACITY) return 0;
  const talents = ensureTalents(state);
  const p = state.hero.progression;
  const surplus = Math.max(0, Math.floor(p.level / TALENT_INTERVAL) - TALENT_CAPACITY);
  const owed = Math.max(0, surplus - (talents.masteryPaid ?? 0));
  if (owed) {
    p.points += owed;
    talents.masteryPaid = surplus;
  }
  return owed;
}

export function addTalentPowers(state, stats, abilities) {
  if (!state.hero?.talents) return;
  for (const id of trees) {
    const rank = talentRank(state, id);
    for (let i = 0; i < rank; i++) addPower(stats, abilities, TALENT_TREES[id].ranks[i]);
  }
}
