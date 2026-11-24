import { buildStats } from "./gear.js";

// Store natural limits separately so loading or swapping gear never reapplies
// a bonus. Raising a limit makes room for healing; equipping is not a heal.
export function syncVitals(state) {
  const { hero } = state;
  hero.naturalHp ??= hero.maxHp;
  hero.naturalMp ??= hero.maxMp;
  const stats = buildStats(state);
  hero.maxHp = Math.max(1, hero.naturalHp + stats.life);
  hero.maxMp = Math.max(0, hero.naturalMp + stats.mana);
  hero.hp = Math.min(hero.hp, hero.maxHp);
  hero.mp = Math.min(hero.mp, hero.maxMp);
}
