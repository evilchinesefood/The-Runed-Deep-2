import assert from "node:assert/strict";
import test from "node:test";
import {
  createGame,
  enterFromTown,
  TOWN_MAP,
  pathTo,
  step,
  attack,
  portal,
  forge,
  sellOrdinary,
  damage,
  visibleEnemies,
  visibleAt,
  equipDrop,
  equipStored,
  markers,
  heal,
} from "../src/descent/game.js";

function walkTo(state, x, y) {
  let last;
  let path = pathTo(state, x, y);
  while (path.length) {
    const tile = path.shift();
    last = step(state, tile.x, tile.y);
    if (last.events?.some((e) => e.type === "door")) path = pathTo(state, x, y);
    else if (last.stop) break;
  }
  return last;
}
function enter(state) {
  assert.equal(walkTo(state, 10, 4).interaction, "entrance");
  assert.ok(enterFromTown(state).ok);
  assert.equal(state.area, "mine");
}
function firstFight(state) {
  const rat = state.mine.enemies[0];
  const tooFar = attack(state, rat.id);
  assert.equal(tooFar.ok, false);
  let actions = 0,
    blows = 0;
  while (state.mine.enemies.includes(rat) && actions++ < 20) {
    const hit = attack(state, rat.id);
    if (hit.ok) blows++;
    else {
      const next = pathTo(state, rat.x, rat.y)[0];
      assert.ok(next);
      assert.equal(step(state, next.x, next.y).stop, true);
    }
  }
  assert.equal(blows, 3);
  return state.mine.drops.find((drop) => drop.x === rat.x && drop.y === rat.y);
}
test("walk from the inn to the mine, fight, compare, sell, forge, and return to the exact tile", () => {
  const state = createGame(42);
  assert.equal(TOWN_MAP[state.hero.y][state.hero.x], ":");
  enter(state);
  assert.equal(visibleEnemies(state)[0].name, "Giant Rat");
  assert.equal(portal(state).ok, false);
  const drop = firstFight(state);
  assert.deepEqual(markers(state, drop.item), ["upgrade", "base"]);
  assert.equal(equipDrop(state, drop.id).ok, true);
  assert.equal(equipDrop(state, drop.id).ok, false);
  assert.equal(damage(state.weapon), 5);
  const returnTile = [state.hero.x, state.hero.y];
  const originalMine = JSON.stringify(state.mine);
  assert.equal(portal(state).ok, true);
  const haul = state.ordinary;
  assert.ok(haul > 0);
  assert.equal(sellOrdinary(state).ok, true);
  assert.equal(state.gold, haul * 6);
  assert.equal(sellOrdinary(state).ok, false);
  assert.equal(walkTo(state, 15, 8).interaction, "forge");
  assert.equal(forge(state).ok, true);
  assert.equal(damage(state.weapon), 7);
  assert.equal(portal(state).ok, true);
  assert.deepEqual([state.hero.x, state.hero.y], returnTile);
  assert.equal(JSON.stringify(state.mine), originalMine);
  assert.equal(equipStored(state, "starting-knife").ok, true);
  assert.equal(damage(state.pack[0]), 7);
});
test("weaker rare weapons and stronger unfinished bases have distinct markers", () => {
  const state = createGame(10);
  state.weapon.bonus = 5;
  assert.deepEqual(
    markers(state, { base: 4, bonus: 0, effect: "Chain Lightning" }),
    ["tradeoff", "base", "rare"],
  );
  assert.deepEqual(
    markers(state, { base: 2, bonus: 0, effect: "Chain Lightning" }),
    ["tradeoff", "rare"],
  );
});
test("a lethal enemy turn returns the hero to town with gear and deepest floor intact", () => {
  const state = createGame(42);
  enter(state);
  state.floor = state.deepest = 3;
  state.hero.hp = 1;
  const oldMine = state.mine;
  const oldWeapon = state.weapon;
  const rat = state.mine.enemies[0];
  state.hero.x = rat.x - 1;
  state.hero.y = rat.y;
  const r = attack(state, rat.id);
  assert.equal(r.events.at(-1).type, "death");
  assert.equal(state.area, "town");
  assert.equal(state.weapon, oldWeapon);
  assert.equal(state.deepest, 3);
  assert.equal(state.returnTile, null);
  assert.notEqual(state.mine, oldMine);
  enter(state);
  assert.deepEqual(
    [state.hero.x, state.hero.y],
    [state.mine.entry.x, state.mine.entry.y],
  );
});
test("seeded mine rooms and tracks connect from entry to stairs and support JSON save/restore", () => {
  const layouts = new Set();
  for (let seed = 100; seed < 132; seed++) {
    const state = createGame(seed * 149);
    enter(state);
    const map = state.mine.map;
    layouts.add(map.join(""));
    const y = map.findIndex((row) => row.includes(">")),
      x = map[y].indexOf(">");
    state.mine.enemies = [];
    assert.ok(pathTo(state, x, y).length > 10);
    // A newly spotted hazard pauses a tap-to-walk path for a fresh decision.
    const maxTaps = 1 + state.mine.traps.length + state.mine.caches.length;
    for (let tap = 0; tap < maxTaps && state.floor === 1; tap++)
      assert.ok(walkTo(state, x, y)?.ok);
    assert.equal(state.floor, 2);
    assert.equal(state.deepest, 2);
    assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
  }
  assert.ok(layouts.size > 3);
});
test("hero spell consumes one turn and nearby enemies respond", () => {
  const state = createGame(3);
  enter(state);
  const rat = state.mine.enemies[0];
  state.hero.x = rat.x - 1;
  state.hero.y = rat.y;
  state.hero.hp = 5;
  const turn = state.turn;
  const r = heal(state);
  assert.equal(r.ok, true);
  assert.deepEqual(
    r.events.map((e) => e.type),
    ["heal", "hit"],
  );
  assert.equal(state.turn, turn + 1);
  assert.equal(visibleAt(state, -1, -1), false);
});
