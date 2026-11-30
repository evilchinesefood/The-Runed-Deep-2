import assert from "node:assert/strict";
import test from "node:test";
import {
  createGame,
  mineProgress,
  upgradeMineLayout,
  step,
  useCurrentStairs,
  visibleEnemies,
  pathTo,
  portal,
} from "../src/descent/game.js";

function takeStairs(state, down) {
  const target = down ? state.mine.exit : state.mine.entry;
  const map = state.mine.map;
  state.area = "mine";
  const other = [
    [-1, 0],
    [0, -1],
    [1, 0],
    [0, 1],
  ]
    .map(([dx, dy]) => ({ x: target.x + dx, y: target.y + dy }))
    .find((p) => ".r/=+".includes(map[p.y]?.[p.x]));
  assert.ok(other);
  Object.assign(state.hero, other);
  return step(state, target.x, target.y);
}

test("each saved expedition plays all seven consecutive 3–5-floor styles and comes home with its gear", () => {
  const configurations = new Set();
  for (const seed of [33, 525, 9342, 3498, 9942, 99991]) {
    const state = createGame(seed);
    const lengths = state.descent.lengths.slice(),
      seen = [],
      weapon = state.weapon,
      pack = state.pack;
    configurations.add(lengths.join());
    state.gold = 56;
    for (const [i, style] of ["winch", "cut", "barrow", "cloister", "glassworks", "stormroot", "observatory"].entries()) {
      assert.ok(lengths[i] >= 3 && lengths[i] <= 5);
      const plans = new Set();
      for (let n = 1; n <= lengths[i]; n++) {
        if (n <= 3) plans.add(state.mine.planId);
        assert.equal(state.mine.style, style);
        assert.equal(mineProgress(state).sectionFloor, n);
        assert.equal(mineProgress(state).sectionLength, lengths[i]);
        seen.push(state.mine.map.join("\n"));
        assert.ok(takeStairs(state, true).ok);
      }
      assert.equal(plans.size, 3);
    }
    assert.equal(state.area, "town");
    assert.equal(state.floor, 1);
    assert.equal(
      state.deepest,
      lengths.reduce((sum, n) => sum + n),
    );
    assert.equal(state.gold, 56);
    assert.equal(state.weapon, weapon);
    assert.equal(state.pack, pack);
    assert.equal(state.mine.style, "winch");
    assert.equal(new Set(seen).size, seen.length);
    assert.ok(!seen.includes(state.mine.map.join("\n")));
  }
  assert.ok(configurations.size > 1);
});

test("both stair directions persist the exact floor and return to the matching stair", () => {
  const state = createGame(18);
  takeStairs(state, true);
  state.mine.enemies.splice(0, 2);
  const expected = structuredClone(state.mine);
  takeStairs(state, false);
  assert.equal(state.floor, 1);
  assert.deepEqual({ x: state.hero.x, y: state.hero.y }, state.mine.exit);
  const resumed = JSON.parse(JSON.stringify(state));
  takeStairs(resumed, true);
  assert.deepEqual(resumed.mine, expected);
  assert.deepEqual({ x: resumed.hero.x, y: resumed.hero.y }, expected.entry);
  takeStairs(resumed, false);
  takeStairs(resumed, false);
  assert.equal(resumed.area, "town");
});

test("tapping the stair under the hero reverses direction with one turn", () => {
  const state = createGame(19);
  takeStairs(state, true);
  const turn = state.turn;
  assert.ok(useCurrentStairs(state).ok);
  assert.equal(state.floor, 1);
  assert.equal(state.turn, turn + 1);
  assert.deepEqual({ x: state.hero.x, y: state.hero.y }, state.mine.exit);
  assert.ok(useCurrentStairs(state).ok);
  assert.equal(state.floor, 2);
});
test("tapping a door takes one turn, opens the sight line and preserves the doorway across reload", () => {
  const state = createGame(6);
  state.area = "mine";
  state.mine.map = ["#######", "#..+..#", "#######"];
  Object.assign(state.hero, { x: 2, y: 1 });
  state.mine.enemies = [
    {
      id: "guard",
      kind: "kobold",
      name: "Kobold",
      x: 5,
      y: 1,
      hp: 10,
      maxHp: 10,
    },
  ];
  assert.deepEqual(visibleEnemies(state), []);
  assert.deepEqual(pathTo(state, 4, 1), [
    { x: 3, y: 1 },
    { x: 4, y: 1 },
  ]);
  const turn = state.turn,
    map = state.mine.map;
  const opened = step(state, 3, 1);
  assert.ok(opened.ok && opened.stop);
  assert.equal(state.turn, turn + 1);
  assert.equal(state.hero.x, 2);
  assert.equal(state.mine.map[1][3], "/");
  assert.equal(map[1][3], "+");
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(visibleEnemies(restored)[0].id, "guard");
  assert.ok(step(restored, 3, 1).ok);
  assert.equal(restored.hero.x, 3);
});

for (const format of ["roomless", "three paintings"]) {
  for (const area of ["mine", "town"]) {
    test(
      "migrates " +
        format +
        " " +
        area +
        " saves without replacing equipment, survivors, or drops",
      () => {
        const state = createGame(406);
        state.floor = 4;
        state.deepest = 7;
        state.gold = 15;
        state.kills = 9;
        delete state.descent;
        state.area = area;
        state.mine = {
          map: ["################", "#<............>#", "################"],
          entry: { x: 1, y: 1 },
          enemies: [
            { kind: "kobold", id: "foe-3", x: 12, y: 1, hp: 2, maxHp: 16 },
          ],
          drops: [
            {
              id: "old-drop",
              x: 7,
              y: 1,
              item: { name: "Bearded Axe", id: "old-drop", base: 7, bonus: 2 },
            },
          ],
        };
        if (format === "three paintings")
          state.mine.rooms = [{ kind: "winch", x: 0, y: 0, w: 11, h: 11 }];
        if (area === "mine") Object.assign(state.hero, { x: 7, y: 1 });
        else state.returnTile = { x: 7, y: 1 };
        const before = structuredClone(state),
          copy = structuredClone(state);
        assert.ok(upgradeMineLayout(state));
        assert.ok(upgradeMineLayout(copy));
        assert.deepEqual(state, copy);
        for (const k of [
          "weapon",
          "pack",
          "torso",
          "rng",
          "floor",
          "deepest",
          "gold",
          "kills",
        ])
          assert.deepEqual(state[k], before[k]);
        assert.equal(state.mine.enemies.length, 1);
        assert.equal(state.mine.enemies[0].hp, 2);
        assert.deepEqual(
          state.mine.drops.find((d) => d.id === "old-drop").item,
          before.mine.drops[0].item,
        );
        const tile = area === "town" ? state.returnTile : state.hero;
        assert.match(state.mine.map[tile.y][tile.x], /[.r=]/);
        if (area === "town") {
          assert.deepEqual(state.hero, before.hero);
          assert.ok(portal(state).ok);
          assert.equal(state.hero.x, tile.x);
          assert.equal(state.hero.y, tile.y);
        }
        assert.equal(upgradeMineLayout(state), false);
      },
    );
  }
}
