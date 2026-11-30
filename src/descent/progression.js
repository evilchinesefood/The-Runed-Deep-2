import { mineTier } from "./mine-difficulty.js";
import { enemyDefinition } from "./enemy-catalog.js";
import { syncVitals } from "./hero-vitals.js";
import { ATTRIBUTES } from "./loot-rules.js";
import { ensureTalents, grantMasteryPoints, nextTalentLevel, TALENT_INTERVAL, TALENT_TREES, talentOffer } from "./talents.js";
import { STARTER_KITS, STARTER_SPELLS, startingEquipment } from "./starting-kits.js";

const keys = Object.keys(ATTRIBUTES);
export const STARTING_BUDGET = keys.length * 5 + 5;

export function startingAttributes() {
  return Object.fromEntries(keys.map(key => [key, 5]));
}

// A missing record belongs to a campaign from before hero creation existed.
export function ensureProgression(state) {
  ensureTalents(state);
  return state.hero.progression ??= { level: 1, xp: 0, points: 0, creating: false };
}

export const xpNeeded = level => 12 + 8 * (level - 1);
const result = (ok, message) => ({ ok, message, events: [], stop: true });

export function confirmCreation(state, attributes, { kit = "buckler", starterSpell = "cold-bolt" } = {}) {
  const progress = ensureProgression(state);
  if (!progress.creating) return result(false, "Starting attributes are already set.");
  if (!attributes || Object.keys(attributes).length !== keys.length ||
      !keys.every(key => Object.hasOwn(attributes, key) && Number.isSafeInteger(attributes[key]) && attributes[key] >= 0) ||
      keys.reduce((total, key) => total + attributes[key], 0) !== STARTING_BUDGET)
    return result(false, "Assign all " + STARTING_BUDGET + " points to start.");
  if (!Object.hasOwn(STARTER_KITS, kit) || !STARTER_SPELLS.some(spell => spell.id === starterSpell))
    return result(false, "Choose a starting kit and spell.");
  Object.assign(state, startingEquipment(kit));
  state.hero.starterSpell = starterSpell;
  state.hero.attributes = { ...attributes };
  progress.creating = false;
  syncVitals(state);
  state.hero.hp = state.hero.maxHp;
  state.hero.mp = state.hero.maxMp;
  return result(true, "Your hero is ready.");
}

export function awardExperience(state, enemy, events, unlockedStrongbox = false) {
  const progress = ensureProgression(state);
  const role = enemyDefinition(enemy)?.role;
  const base = unlockedStrongbox || role === "keeper" ? 12 : role === "rat" || role === "skitter" ? 4 : 6;
  const tierBonus = 2 * (mineTier(state.descent?.difficulty).tier - 1);
  const amount = base + Math.max(0, state.floor - 1) + tierBonus;
  progress.xp += amount;
  events.push({ type: "xp", amount });
  while (progress.xp >= xpNeeded(progress.level)) {
    progress.xp -= xpNeeded(progress.level);
    progress.level++;
    progress.points++;
    const milestone = progress.level % TALENT_INTERVAL === 0;
    const masteryPoints = milestone ? grantMasteryPoints(state) : 0;
    events.push({ type: "level", level: progress.level, talent: milestone && !masteryPoints });
  }
}

export function chooseTalent(state, id, offeredLevel) {
  const progress = ensureProgression(state);
  if (progress.creating || offeredLevel !== nextTalentLevel(state) || !talentOffer(state).includes(id))
    return result(false, "Choose a talent from the current offer.");
  const ranks = state.hero.talents.ranks;
  ranks[id] = (ranks[id] ?? 0) + 1;
  syncVitals(state);
  const bonus = grantMasteryPoints(state);
  const message = TALENT_TREES[id].name + " reached rank " + ranks[id] + ".";
  return result(true, bonus ? message + " Mastery earned " + bonus + " extra attribute points." : message);
}

export function spendPoint(state, key) {
  const progress = ensureProgression(state);
  if (progress.creating || !Object.hasOwn(ATTRIBUTES, key) || progress.points < 1)
    return result(false, "Choose an available attribute point.");
  const attributes = state.hero.attributes ??= {};
  attributes[key] = (attributes[key] ?? 0) + 1;
  progress.points--;
  syncVitals(state);
  return result(true, ATTRIBUTES[key].name + " increased to " + attributes[key] + ".");
}
