const names = { rat: "Giant rat", kobold: "Kobold", tripwire: "Tripwire", "pressure-plate": "Pressure plate", "ice-thorns": "Ice thorns", "rune-seal": "Rune seal" };

export function recordTurn(state, previousTurn, result) {
  if (!result.ok || previousTurn === state.turn) return;
  const lines = [];
  for (const e of result.events ?? []) {
    if (e.type === "hit") lines.push(e.target === "hero"
      ? (names[e.kind] ?? "Enemy") + " hit you for " + e.amount + "."
      : (e.kind === "lightning" ? "Chain Lightning dealt " : "You dealt ") + e.amount + " damage.");
    if (e.type === "trap") lines.push((names[e.kind] ?? "Trap") + " dealt " + e.amount + " damage.");
    if (e.type === "kill") lines.push((names[e.kind] ?? "Enemy") + " slain.");
    if (e.type === "death") lines.push("You fell.");
  }
  state.turnHistory ??= [];
  state.turnHistory.push({ turn: state.turn, text: lines.join(" ") || result.message || "Moved." });
  state.turnHistory = state.turnHistory.slice(-10);
}
