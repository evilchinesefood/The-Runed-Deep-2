import { visibleAt, visibleEnemies } from "./game.js";

// Plain terrain streams into view as the hero walks. Interrupt for things the
// player can act on, even when a previously explored route brings them back into view.
export function travelSights(state) {
  const sights = new Map();
  if (state.area !== "mine") return sights;
  const { mine, hero } = state;
  function add(kind, point, label) {
    if (visibleAt(state, point.x, point.y))
      sights.set(kind + ":" + point.x + "," + point.y, label);
  }
  for (const drop of mine.drops ?? []) add("drop", drop, drop.item.name);
  for (const cache of mine.caches ?? []) {
    if (!cache.claimed) add("cache", cache, cache.kind === "strongbox" ? "Strongbox" : "Mine find");
  }
  for (const trap of mine.traps ?? []) {
    if (!trap.spent) add("trap", trap, "Trap");
  }
  for (let y = hero.y - 5; y <= hero.y + 5; y++) {
    for (let x = hero.x - 5; x <= hero.x + 5; x++) {
      const tile = mine.map[y]?.[x];
      if (tile === "+") add("door", {x, y}, "Closed door");
      if (tile === ">") add("stairs", {x, y}, "Downstairs");
      if (tile === "<") add("stairs", {x, y}, "Upstairs");
    }
  }
  return sights;
}

export function travelInterruption(state, before, destination) {
  const enemy = visibleEnemies(state)[0];
  if (enemy) return enemy.name + " in sight.";
  const sights = travelSights(state);
  for (const [key, label] of sights) {
    // A selected, surveyed destination coming back into view is expected.
    if (destination && key.endsWith(":" + destination.x + "," + destination.y) &&
        key.startsWith("stairs:")) continue;
    if (!before.has(key)) return label + " in sight.";
  }
  return "";
}
