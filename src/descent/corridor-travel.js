// Generated passages use cardinal spines, including around bends. Counting
// diagonal shortcuts as branches would turn each elbow into a false junction.
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const traversable = new Set([".", "r", "=", "/", "+", "<", ">"]);

export function decisionAt(mine, x, y) {
  const tile = mine.map[y]?.[x];
  if (tile === "+" || tile === "<" || tile === ">") return true;
  const here = entity => entity.x === x && entity.y === y;
  return mine.drops?.some(here) ||
    mine.traps?.some(trap => !trap.spent && here(trap)) ||
    mine.caches?.some(cache => !cache.claimed && here(cache));
}

function corridorExits(state, { x, y }) {
  if (state.area !== "mine") return [];
  const { mine } = state;
  if (!traversable.has(mine.map[y]?.[x]) || decisionAt(mine, x, y)) return [];
  const exits = directions
    .map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
    .filter(p => traversable.has(mine.map[p.y]?.[p.x]));
  if (exits.length !== 2) return [];
  // A convex corner of a room also has two exits. A floor tile across
  // the diagonal completes a 2x2 square and distinguishes it from an elbow.
  const [a, b] = exits;
  const isBend = a.x !== b.x && a.y !== b.y;
  if (isBend && traversable.has(mine.map[a.y + b.y - y]?.[a.x + b.x - x])) return [];
  return exits;
}

export function isCorridorTile(state, point) {
  return corridorExits(state, point).length === 2;
}

export function corridorNext(state, previous) {
  if (!previous) return null;
  const { mine, hero: { x, y } } = state;
  const exits = corridorExits(state, state.hero);
  if (!exits.length) return null;

  // A normal tapped path may enter diagonally from a room or cut a corner.
  // Continue only if exactly one exit leads back toward the previous tile.
  const fromX = previous.x - x, fromY = previous.y - y;
  if (Math.max(Math.abs(fromX), Math.abs(fromY)) !== 1) return null;
  const onward = exits.filter(p => (p.x - x) * fromX + (p.y - y) * fromY <= 0);
  if (onward.length !== 1) return null;
  const next = onward[0];
  return decisionAt(mine, next.x, next.y) ? null : next;
}
