import assert from "node:assert/strict";
import test from "node:test";
import { attack, createGame, equipDrop, sellOrdinary, step } from "../src/descent/game.js";
import { dressDiscoveries } from "../src/descent/discoveries.js";

function findRoom(kind) {
  const s = createGame(520);
  s.area = "mine";
  s.mine = {
    style: "winch", map: ["########", "#.....>#", "#.....##", "########"],
    enemies: [], drops: [], traps: [], caches: [{ kind, x: 3, y: 1, claimed: false }],
  };
  Object.assign(s.hero, { x: 2, y: 1 });
  return s;
}

test("a rack drops one inspectable weapon, retained after saving and equipping", () => {
  const s = findRoom("tool-rack");
  const found = step(s, 3, 1);
  assert.match(found.message, /tool rack/);
  const dropped = s.mine.drops[0];
  assert.equal(found.events.at(-1).id, dropped.id);
  assert.ok(dropped.item.base >= 4);
  assert.deepEqual([dropped.x, dropped.y], [2, 1]);
  const loaded = JSON.parse(JSON.stringify(s));
  const old = loaded.weapon;
  assert.ok(equipDrop(loaded, dropped.id).ok);
  assert.equal(loaded.weapon.id, dropped.id);
  assert.deepEqual(loaded.pack, [old]);
  step(loaded, 2, 1);
  step(loaded, 3, 1);
  assert.equal(loaded.mine.drops.length, 0);
});

test("salvage is ordinary gear sold in one action back in town", () => {
  const s = findRoom("salvage");
  const result = step(s, 3, 1);
  assert.match(result.message, /salvage/);
  const haul = s.ordinary;
  assert.ok([2, 3].includes(haul));
  step(s, 2, 1);
  step(s, 3, 1);
  assert.equal(s.ordinary, haul);
  s.area = "town";
  assert.ok(sellOrdinary(s).ok);
  assert.equal(s.gold, 6 * haul);
  assert.equal(s.ordinary, 0);
});

test("the kobold's key gates double gold until the guard dies", () => {
  const s = findRoom("strongbox");
  s.mine.caches[0].guardId = "foe-2";
  s.mine.enemies.push({ id: "foe-2", name: "Kobold", kind: "kobold", hp: 1, maxHp: 1, x: 2, y: 2 });
  assert.equal(step(s, 3, 1).ok, false);
  assert.equal(s.hero.x, 2);
  assert.equal(s.turn, 0);
  assert.ok(!s.mine.caches[0].claimed);
  assert.ok(attack(s, "foe-2").ok);
  const loaded = JSON.parse(JSON.stringify(s));
  const result = step(loaded, 3, 1);
  assert.match(result.message, /Unlocked the strongbox/);
  assert.equal(loaded.gold, 16);
  const reward = loaded.mine.drops.find(d => d.id.startsWith("strongbox-"));
  assert.ok(reward.earned && reward.item.affixes.length >= 1);
  step(loaded, 2, 1);
  step(loaded, 3, 1);
  assert.equal(loaded.gold, 16);
  assert.equal(loaded.mine.drops.filter(d => d.id.startsWith("strongbox-")).length, 1);
});

test("a box borrows an existing kobold and occupies a different tile to its guard", () => {
  const caches = [{ x: 11, y: 1 }, { x: 3, y: 1 }];
  const spawns = [{ x: 2, y: 1, kind: "rat" }, { x: 5, y: 1, kind: "kobold" }];
  const grid = ["#############", "#...........#", "#############"];
  dressDiscoveries(caches, spawns, grid, n => n - 1, { x: 1, y: 1 });
  assert.equal(caches[0].kind, "strongbox");
  assert.equal(caches[0].guardId, "foe-1");
  assert.deepEqual(spawns, [{ x: 2, y: 1, kind: "rat" }, { x: 10, y: 1, kind: "kobold" }]);
  assert.notEqual(caches[0].kind, caches[1].kind);
});

test("all four finds can appear on floor one and guards fit their reserved shafts", () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 64; seed++) {
    const { mine } = createGame(seed * 7919);
    assert.equal(new Set(mine.caches.map((c) => c.kind)).size, mine.caches.length);
    for (const discovery of mine.caches) {
      kinds.add(discovery.kind);
      if (discovery.kind !== "strongbox") continue;
      const guard = mine.enemies.find((e) => e.id === discovery.guardId);
      assert.equal(guard.kind, "strongbox-keeper");
      assert.equal(Math.abs(guard.x - discovery.x) + Math.abs(guard.y - discovery.y), 1);
      const reserved = [mine.gearSpot, mine.entry, mine.exit, ...mine.traps, ...mine.caches, ...mine.enemies.filter((e) => e !== guard)];
      assert.ok(reserved.every((p) => p.x !== guard.x || p.y !== guard.y));
    }
  }
  assert.deepEqual(kinds, new Set(["gold", "tool-rack", "salvage", "strongbox"]));
});
