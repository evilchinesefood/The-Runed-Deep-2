// A survey records terrain separately from entities, so a detection marker
// cannot accidentally make an unexplored corridor available to auto-travel.
export function revealTerrain(mine, center, radius, canSee) {
  mine.survey ??= {};
  for (let y = Math.max(0, center.y - radius); y <= Math.min(mine.map.length - 1, center.y + radius); y++) {
    const row = Array.from(mine.survey[y] ?? "");
    for (let x = Math.max(0, center.x - radius); x <= Math.min(mine.map[y].length - 1, center.x + radius); x++) {
      if (canSee && !canSee(x, y)) continue;
      const tile = mine.map[y][x];
      const walked = ".r=".includes(tile) && (row[x] === ":" || (x === center.x && y === center.y));
      row[x] = walked ? ":" : tile;
    }
    if (row.length) mine.survey[y] = Array.from(row, tile => tile || " ").join("");
  }
}

export function scryFloor(state, spell) {
  const { mine, hero } = state;
  if (spell.id === "detect-monsters") {
    mine.sensedFoes = mine.enemies.map(({id, x, y}) => ({id, x, y}));
    return mine.sensedFoes.length + " enemy positions marked on the map.";
  }
  if (spell.id === "detect-objects") {
    const finds = [...mine.drops, ...(mine.caches ?? []).filter(cache => !cache.claimed)];
    for (const find of finds) find.detected = true;
    return finds.length + " finds marked on the map.";
  }
  const traps = (mine.traps ?? []).filter(trap => !trap.spent &&
    Math.max(Math.abs(trap.x - hero.x), Math.abs(trap.y - hero.y)) <= spell.range);
  for (const trap of traps) trap.seen = true;
  if (spell.id === "clairvoyance") {
    revealTerrain(mine, hero, spell.range);
    return "Nearby passages charted. " + traps.length + " traps marked.";
  }
  return traps.length + " traps marked on the map.";
}

export function mapSignals(mine) {
  return [
    ...(mine.sensedFoes ?? []).map(p => ({...p, kind:"foe"})),
    ...(mine.traps ?? []).filter(p => p.seen && !p.spent).map(p => ({...p, kind:"trap"})),
    ...(mine.caches ?? []).filter(p => (p.seen || p.detected) && !p.claimed).map(p => ({...p, kind:"cache"})),
  ];
}
