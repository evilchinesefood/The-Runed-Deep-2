const discoveryKinds = ["gold", "tool-rack", "salvage", "strongbox"];
const adjacent = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function dressDiscoveries(caches, spawns, grid, random, entry) {
  const kinds = discoveryKinds.slice();
  for (const cache of caches) {
    const index = random(kinds.length);
    cache.kind = kinds.splice(index, 1)[0];
    if (cache.kind !== "strongbox") continue;
    // The reserved tail of a prospect has a single dry approach tile. Borrow
    // the nearest existing kobold so the optional encounter adds no enemies.
    const approach = adjacent
      .map(([dx, dy]) => ({ x: cache.x + dx, y: cache.y + dy }))
      .find(({ x, y }) => grid[y]?.[x] === ".");
    let guard = -1, distance = Infinity;
    if (approach && Math.max(Math.abs(approach.x - entry.x), Math.abs(approach.y - entry.y)) >= 8) {
      spawns.forEach((spawn, i) => {
        const d = Math.abs(spawn.x - cache.x) + Math.abs(spawn.y - cache.y);
        if (spawn.kind === "kobold" && d < distance) {
          distance = d;
          guard = i;
        }
      });
    }
    if (guard < 0) {
      // A shaft beside the arrival chamber takes one of the remaining peaceful finds.
      cache.kind = kinds.splice(random(kinds.length), 1)[0];
      continue;
    }
    Object.assign(spawns[guard], approach);
    cache.guardId = "foe-" + guard;
  }
}
