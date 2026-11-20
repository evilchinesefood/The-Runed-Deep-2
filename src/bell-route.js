// Two old haulage passages skirt a sealed shaft. Their junctions and mouths
// move within the cells of the working, with a blind side gallery on some runs.
const chambers = [
  ["entry", 0, 1],
  ["junction", 1, 1],
  ["gallery", 1, 0],
  ["foundry", 2, 0],
  ["crossing", 2, 1],
  ["vestry", 2, 2],
  ["belfry", 3, 1],
];

export const bellRoomRoles = chambers.map(([role]) => role);

export function carveBellRoute(run, roll) {
  const turn = roll(0, 3);
  const reflect = roll(0, 1);
  const cols = turn % 2 ? 3 : 4;
  const rows = turn % 2 ? 4 : 3;
  const target = Array.from({ length: rows * 12 + 2 }, () =>
    Array(cols * 12 + 2).fill("#"),
  );
  const longGallery = roll(0, 1);
  for (const [role, across, down] of chambers) {
    const u = across,
      v = reflect ? 2 - down : down;
    const xCell = [u, 2 - v, 3 - u, v][turn];
    const yCell = [v, u, 2 - v, 3 - u][turn];
    const hall = role === "gallery" || role === "vestry";
    const belfry = role === "belfry";
    const w = belfry ? 9 : hall && longGallery ? roll(8, 10) : roll(6, 8);
    const h = belfry ? 9 : hall && !longGallery ? roll(8, 10) : roll(6, 8);
    const x = xCell * 12 + roll(1, 12 - w);
    const y = yCell * 12 + roll(1, 12 - h);
    const room = { role, x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) };
    run.rooms.push(room);
    const bevel = belfry ? 3 : roll(1, 2);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (Math.min(i, w - i - 1) + Math.min(j, h - j - 1) >= bevel)
          target[y + j][x + i] = ".";
      }
    }
  }

  // Keep each tunnel mouth inside the broad part of the chamber. One fork
  // skirts the foundry, another reaches the vestry and its buried cache.
  function tunnel(from, to) {
    const a = run.rooms[from],
      b = run.rooms[to];
    let x = a.cx + roll(-1, 1),
      y = a.cy + roll(-1, 1);
    const ex = b.cx + roll(-1, 1),
      ey = b.cy + roll(-1, 1);
    const walkX = () => {
      while (x !== ex) {
        x += Math.sign(ex - x);
        target[y][x] = ".";
      }
    };
    const walkY = () => {
      while (y !== ey) {
        y += Math.sign(ey - y);
        target[y][x] = ".";
      }
    };
    if (roll(0, 1)) {
      walkX();
      walkY();
    } else {
      walkY();
      walkX();
    }
  }
  tunnel(0, 1);
  tunnel(1, 2);
  tunnel(2, 3);
  tunnel(3, 4);
  tunnel(4, 5);
  tunnel(4, 6);
  if (roll(0, 1)) tunnel(1, 5);
  else tunnel(1, 4);
  run.tiles = target.map((row) => row.join(""));
}

const cardinal = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const guides = new WeakMap();

// The toll follows the shafts. Dust, chains and sound use one distance field,
// built again from the saved floor on resume, without revealing it to the map.
export function bellGuide(run) {
  const cached = guides.get(run);
  if (cached) return cached;
  const bell = run.devices.find((d) => d.kind === "bell");
  const width = run.tiles[0].length;
  const field = new Map();
  if (bell) {
    const queue = [bell];
    field.set(bell.y * width + bell.x, { dx: 0, dy: 0, distance: 0 });
    for (let head = 0; head < queue.length; head++) {
      const p = queue[head];
      const distance = field.get(p.y * width + p.x).distance + 1;
      for (const [dx, dy] of cardinal) {
        const x = p.x + dx,
          y = p.y + dy,
          index = y * width + x;
        if (run.tiles[y]?.[x] !== "." || field.has(index)) continue;
        field.set(index, { dx: -dx, dy: -dy, distance });
        queue.push({ x, y });
      }
    }
  }
  const at = (x, y) =>
    run.tiles[y]?.[x] === "." ? (field.get(y * width + x) ?? null) : null;
  guides.set(run, at);
  return at;
}
