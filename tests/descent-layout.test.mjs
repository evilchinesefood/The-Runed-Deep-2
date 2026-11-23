import assert from "node:assert/strict";
import test from "node:test";
import { mineLayout } from "../src/descent/mine-layout.js";
import { getMineTheme, MINE_SEQUENCE } from "../src/descent/mine-themes.js";

const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
function seeded(seed) {
  return (count) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * count);
  };
}
function survey(map, start, avoid = new Set()) {
  const width = map[0].length,
    index = (x, y) => y * width + x;
  const distances = new Map([[index(start.x, start.y), 0]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const { x, y } = queue[i];
    for (const [dx, dy] of directions) {
      const tx = x + dx,
        ty = y + dy,
        k = index(tx, ty);
      if (!map[ty]?.[tx] || "#w".includes(map[ty][tx]) || distances.has(k) || avoid.has(k))
        continue;
      distances.set(k, distances.get(index(x, y)) + 1);
      queue.push({ x: tx, y: ty });
    }
  }
  return { distances, index };
}
// Count the one-way tail from a cache back to its first junction.
function shaftLength(map, cache) {
  let here = cache;
  let prior;
  let length = 0;
  while (true) {
    const onward = directions
      .map(([dx, dy]) => ({ x: here.x + dx, y: here.y + dy }))
      .filter(p => map[p.y]?.[p.x] && !"#w".includes(map[p.y][p.x]))
      .filter(p => !prior || prior.x !== p.x || prior.y !== p.y);
    if (onward.length !== 1) return length;
    length++;
    prior = here;
    here = onward[0];
  }
}

for (const style of MINE_SEQUENCE) {
  const theme = getMineTheme(style);
  test(
    style +
      " rolls connected irregular floors with separated stairs and usable doors",
    () => {
      const maps = new Set();
      let sawHazardousCrosscut = false;
      for (let i = 1; i <= 128; i++) {
        const seed = i * 8675309;
        const { map, entry, exit, rooms, features, props, traps, caches, spawns, gearSpot } =
          mineLayout(seeded(seed), style);
        const picture = map.join("\n");
        maps.add(picture);
        const { distances, index } = survey(map, entry);
        assert.equal(
          distances.size,
          map.join("").replace(/[#w]/g, "").length,
          "stranded floor at seed " + seed,
        );
        assert.ok(
          distances.get(index(exit.x, exit.y)) >= 20,
          "stairs too close at seed " + seed,
        );
        assert.equal(map[entry.y][entry.x], "<");
        assert.equal(map[exit.y][exit.x], ">");
        assert.ok(
          rooms.some((r) => r.shape === "room") &&
            rooms.some((r) => r.shape === "cavern"),
        );
        for (const room of rooms) {
          let rock = 0,
            open = 0;
          for (let y = room.y; y < room.y + room.h; y++)
            for (let x = room.x; x < room.x + room.w; x++) {
              if (map[y][x] === "#") rock++;
              else open++;
            }
          assert.ok(open >= 12);
          assert.ok(rock > 0, "rectangular room at seed " + seed);
        }
        if (theme.layout.network === "processional") {
          const hall = rooms.find((r) => r.shape === "hall");
          assert.ok(hall);
          assert.equal(map[hall.cy - 2][hall.x + 3], "#");
          assert.equal(map[hall.cy + 2][hall.x + hall.w - 4], "#");
        }
        const doors = [];
        for (let y = 0; y < map.length; y++)
          for (let x = 0; x < map[y].length; x++) {
            if (map[y][x] !== "+") continue;
            doors.push({ x, y });
            const ns = map[y - 1][x] === "#" && map[y + 1][x] === "#";
            const ew = map[y][x - 1] === "#" && map[y][x + 1] === "#";
            assert.ok(ns !== ew, "a door must span a single narrow cut");
          }
        assert.ok(doors.length >= 2);
        assert.ok(features.length >= 1);
        for (const f of features) {
          assert.ok(theme.setPieces.includes(f.kind));
          for (const dy of [-1, 0])
            assert.equal(map[f.y + dy].slice(f.x - 1, f.x + 2), "###");
          assert.ok(".r<>".includes(map[f.y + 1][f.x]));
        }
        assert.equal(new Set(features.map(f => f.kind)).size, features.length);
        assert.ok(props.length >= 1);
        for (const prop of props) {
          assert.ok(theme.props.includes(prop.kind));
          assert.equal(map[prop.y][prop.x], "#");
          assert.ok(".r".includes(map[prop.y + 1][prop.x]));
          for (const site of [...doors, ...features, entry, exit]) {
            assert.ok(Math.max(Math.abs(prop.x - site.x), Math.abs(prop.y - site.y)) > 2);
          }
        }
        assert.ok(caches.length >= 1 && caches.length <= 2);
        for (const cache of caches) {
          assert.equal(cache.claimed, false);
          assert.ok(shaftLength(map, cache) >= 3, "cache must reward an optional dead end at " + seed);
        }
        assert.ok(traps.length >= 1);
        for (const trap of traps) {
          assert.equal(trap.spent, false);
          assert.equal(trap.kind, theme.trap);
          assert.ok(".r".includes(map[trap.y][trap.x]));
          const { x, y } = trap;
          if ((map[y][x - 1] === "#" && map[y][x + 1] === "#") ||
              (map[y - 1][x] === "#" && map[y + 1][x] === "#")) {
            sawHazardousCrosscut = true;
          }
        }
        const hazards = new Set(traps.map(p => index(p.x, p.y)));
        const safe = survey(map, entry, hazards);
        assert.equal(safe.distances.size, distances.size - hazards.size, "forced trap at " + seed);
        hazards.add(index(exit.x, exit.y));
        const beforeDescent = survey(map, entry, hazards);
        for (const p of [...caches, gearSpot, ...spawns]) {
          assert.ok(beforeDescent.distances.has(index(p.x, p.y)), "stairs cut off a reward or fight at " + seed);
        }
        const sites = [entry, exit, gearSpot, ...features, ...props, ...traps, ...caches, ...spawns];
        assert.equal(new Set(sites.map(p => index(p.x, p.y))).size, sites.length);
        assert.equal(spawns[0].kind, "rat");
        assert.equal(spawns[0].y, entry.y);
        assert.equal(spawns[0].x - entry.x, 3);
        assert.ok(spawns.length >= 5);
        for (const p of [...spawns, gearSpot])
          assert.ok(".r".includes(map[p.y][p.x]));
        if (theme.layout.flooded) {
          assert.ok(picture.includes("w"));
          assert.ok(picture.includes("="));
        }
      }
      assert.equal(maps.size, 128);
      assert.ok(sawHazardousCrosscut, "a risky shortcut should sometimes link two workings");
      assert.deepEqual(
        mineLayout(seeded(42), style),
        mineLayout(seeded(42), style),
      );
    },
  );
}


test("neighboring prospects keep separate dead-end tails", () => {
  const { map, caches } = mineLayout(seeded(2255580340), "cut");
  assert.equal(caches.length, 2);
  assert.ok(caches.every(cache => shaftLength(map, cache) >= 3));
});

test("a central junction divides four ways, while the excavation galleries reconnect its arms", () => {
  for (const [variant, expectedReachable] of [[1, 1], [2, 2]]) {
    for (let i = 1; i <= 32; i++) {
      const { map, rooms } = mineLayout(seeded(i * 8101), "winch", variant);
      const hub = rooms[0], avoid = new Set();
      for (let y = hub.y - 1; y < hub.y + hub.h + 1; y++)
        for (let x = hub.x - 1; x < hub.x + hub.w + 1; x++)
          avoid.add(y * map[0].length + x);
      const arms = rooms.slice(1, 5);
      const { distances, index } = survey(map, { x: arms[0].cx, y: arms[0].cy }, avoid);
      assert.equal(arms.filter(r => distances.has(index(r.cx, r.cy))).length, expectedReachable);
    }
  }
});

test("each cloister plan has a sealed court with an uninterrupted way around it", () => {
  for (let i = 1; i <= 60; i++) {
    const { map, rooms } = mineLayout(seeded(i * 8101), "cloister", i % 3);
    const corners = rooms.filter((_, index) => [0, 2, 4, 6].includes(index));
    const midX = Math.round(corners.reduce((sum, r) => sum + r.cx, 0) / 4);
    const midY = Math.round(corners.reduce((sum, r) => sum + r.cy, 0) / 4);
    for (let dy = -2; dy <= 2; dy++) assert.equal(map[midY + dy].slice(midX - 2, midX + 3), "#####");
    const avoid = new Set(), closed = rooms[1];
    for (let y = closed.y - 1; y <= closed.y + closed.h; y++)
      for (let x = closed.x - 1; x <= closed.x + closed.w; x++)
        avoid.add(y * map[0].length + x);
    const { distances, index } = survey(map, { x: rooms[0].cx, y: rooms[0].cy }, avoid);
    for (const room of rooms.slice(2, 8)) assert.ok(distances.has(index(room.cx, room.cy)));
  }
});
