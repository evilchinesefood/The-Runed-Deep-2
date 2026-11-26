import { buildStats } from "./gear.js";

// Charges live on the hero or the equipped item. Reading them never spends a turn.
export function readyPowers(state) {
  if (state.area !== "mine") return "";
  const {hero, weapon, offhand} = state;
  const stats = buildStats(state);
  const hit = [];
  if (stats.abilities.includes("toll") && weapon?.tollHits === 2) hit.push("Third Toll");
  if (stats.abilities.includes("forked-string") && stats.range > 1 && offhand?.forkShots === 2) hit.push("Split arrow");
  const riposte = Math.min(hero.riposteCharge ?? 0, stats.riposting);
  if (riposte > 0) hit.push("Riposte +" + riposte);
  const thorn = Math.min(hero.thornCharge ?? 0, stats.thorns);
  if (stats.abilities.includes("thorn-charge") && thorn > 0) hit.push("Thorns +" + thorn);
  const reaping = stats.reaping * (hero.reapingStreak ?? 0);
  if (reaping > 0) hit.push("Reaping +" + reaping);
  const parts = hit.length ? ["Next hit: " + hit.join(" · ")] : [];
  if (stats.echoing && (hero.echoCasts ?? 0) >= stats.echoing - 1) parts.push("Next attack spell: Echo");
  return parts.join("   |   ");
}
