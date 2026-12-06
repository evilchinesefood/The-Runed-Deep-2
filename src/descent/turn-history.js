import { getMineTheme, MINE_TRAPS } from "./mine-themes.js";
import { riftDefinition } from "./rift.js";
import { SPELLS } from "./spells.js";
import { enemyDefinition } from "./enemy-catalog.js";

const hitLabels = {collision:"Hook collision dealt ","forked-arrow":"Forked arrow dealt ", "thorn-pierce":"Piercing spikes dealt ", undertow:"Undertow dealt ", thornburst:"Thornwake dealt ", burn:"Burn dealt ", blast:"Detonation dealt ", shard: "Ice shard dealt ", lightning: "Chain Lightning dealt ", thorns: "Thorns returned ", cleave: "Cleave dealt ", critical: "Critical hit dealt "};

export function recordTurn(state, previousTurn, result) {
  if (!result.ok || previousTurn === state.turn) return;
  const lines = [];
  for (const e of result.events ?? []) {
    if (e.type === "mine-tier") lines.push(getMineTheme(e.region).title + " Tier " + e.tier + " unlocked.");
    if (e.type === "elite-reward") lines.push("Elite Hunt reward: " + e.name + ".");
    if (e.type === "rift-reward") lines.push((e.rank === "boss" ? riftDefinition(e.riftId ?? "winch").bossName : "Elite") + " reward: " + e.name + ".");
    if (e.type === "pull") lines.push("Pulled " + e.name + " one tile closer.");
    if (e.type === "windup") lines.push(e.name + " prepares " + e.label + ".");
    if (e.type === "release") lines.push(e.name + " used " + e.label + (e.hit ? "." : " and missed."));
    if (e.type === "key") lines.push("Strongbox unlocked. It holds rare or better gear.");
    if (e.type === "spell") lines.push("Cast " + SPELLS[e.spellId].name + ".");
    if (e.type === "spell-hold") lines.push((e.name ?? enemyDefinition(e.kind)?.name ?? "Foe") + " lost a turn to " + (SPELLS[e.spellId]?.name ?? "magic") + ".");
    if (e.type === "ash-ember") lines.push("Ashwake left an ember.");
    if (e.type === "thorn-charge") lines.push("Thorn Charge added " + e.amount + " weapon damage.");
    if (e.type === "riposte") lines.push("Riposting added " + e.amount + " weapon damage.");
    if (e.type === "reaping") lines.push("Reaping added " + e.amount + " weapon damage.");
    if (e.type === "echo") lines.push("Echoing repeated " + SPELLS[e.spellId].name + " for half damage.");
    if (e.type === "heal") lines.push("Restored " + e.amount + " Life.");
    if (e.type === "hit") lines.push(e.target === "hero"
      ? (e.name ?? enemyDefinition(e.kind)?.name ?? "Enemy") + " hit you for " + e.amount + (e.element ? " " + e.element : "") + "."
      : (e.via === "shatter" && e.kind === "lightning" ? "Shard lightning dealt " : hitLabels[e.kind] ?? "You dealt ") + e.amount + " damage.");
    if (e.type === "trap") lines.push((MINE_TRAPS[e.kind]?.name ?? "Trap") + " dealt " + e.amount + (e.element ? " " + e.element : "") + " damage.");
    if (e.prevented > 0) lines.push("Your " + e.element + " resistance prevented " + e.prevented + " damage.");
    if (e.type === "barbed-guard") lines.push("Barbed Guard retaliated.");
    if (e.type === "thornwake") lines.push("Thornwake burst from the slain foe.");
    if (e.type === "block") lines.push("You blocked the hit.");
    if (e.type === "ignite") lines.push((e.name ?? "Foe") + " ignited for 2 turns.");
    if (e.type === "detonate") lines.push("Burning foe detonated.");
    if (e.type === "shatter") lines.push("Shatter burst from the frozen foe.");
    if (e.type === "chill" && e.via === "conduit") lines.push("Hoarfrost Conduit froze the arc target.");
    if (e.type === "stagger") lines.push("Third Toll staggered " + e.name + ".");
    if (e.type === "freeze") lines.push("Frost stopped an enemy turn.");
    if (e.type === "mana-current") lines.push("Mana Current restored 1 mana.");
    if (e.type === "siphon") lines.push("Siphon restored 1 mana.");
    if (e.type === "leech") lines.push("Drained " + e.amount + " life.");
    if (e.type === "kill") lines.push((e.name ?? enemyDefinition(e.kind)?.name ?? "Enemy") + " slain.");
    if (e.type === "xp") lines.push("Gained " + e.amount + " XP.");
    if (e.type === "level") lines.push("Level " + e.level + " reached. Attribute point earned." + (e.talent ? " Talent ready in Pack." : ""));
    if (e.type === "death") lines.push("You fell.");
  }
  // Multi-target bursts can repeat the same hit or freeze dozens of times.
  // Retain the first occurrence of each outcome and its count on the phone.
  let text = lines.join(" ");
  if (result.events?.some(event => event.type === "shatter" || event.type === "detonate" || event.type === "thornwake")) {
    const counts = new Map();
    for (const line of lines) counts.set(line, (counts.get(line) ?? 0) + 1);
    text = Array.from(counts, ([line, count]) => count === 1 ? line : line.slice(0, -1) + " ×" + count + ".").join(" ");
  }
  state.turnHistory ??= [];
  const events = result.events ?? [];
  const quietStep = !result.message && events.length === 1 &&
    events[0].type === "move" && events[0].target === "hero";
  const last = state.turnHistory.at(-1);
  if (quietStep && last?.firstTurn != null && last.turn === previousTurn) {
    last.turn = state.turn;
    last.text = "Walked " + (last.turn - last.firstTurn + 1) + " steps.";
    return;
  }
  state.turnHistory.push({ turn: state.turn, text: text || result.message || "Moved.",
    ...(quietStep ? {firstTurn:state.turn} : {}) });
  state.turnHistory = state.turnHistory.slice(-10);
}
