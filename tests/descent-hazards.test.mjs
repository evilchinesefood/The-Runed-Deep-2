import assert from "node:assert/strict";
import test from "node:test";
import {
  createGame, mineProgress, pathTo, step, upgradeMineLayout, useCurrentStairs,
} from "../src/descent/game.js";
import { getMineTheme, MINE_SEQUENCE } from "../src/descent/mine-themes.js";

function passage() {
  const state = createGame(81);
  state.area = "mine";
  state.mine = {
    layoutVersion: 3, style: "winch",
    map: ["############", "#<........>#", "#..........#", "############"],
    entry: { x: 1, y: 1 }, exit: { x: 10, y: 1 },
    enemies: [], drops: [], traps: [], caches: [],
  };
  Object.assign(state.hero, state.mine.entry);
  return state;
}

function addTrap(state, x) {
  const trap = { x, y: 1, kind: getMineTheme(state.mine.style).trap, spent: false };
  state.mine.traps.push(trap);
  return trap;
}

test("a newly visible trap stops the walk, then tapping past it takes the safe route", () => {
  const state = passage(), trap = addTrap(state, 8);
  assert.equal(step(state, 2, 1).stop, false);
  const warning = step(state, 3, 1);
  assert.ok(warning.stop);
  assert.match(warning.message, /Tripwire ahead/);
  assert.equal(trap.spent, false);
  const path = pathTo(state, 9, 1);
  assert.deepEqual(path.at(-1), { x: 9, y: 1 });
  assert.ok(!path.some((p) => p.x === trap.x && p.y === trap.y));
  for (const { x, y } of path) assert.equal(step(state, x, y).stop, false);
  assert.equal(state.hero.hp, state.hero.maxHp);
  assert.equal(trap.spent, false);
});

test("tapping a trap can spend it, costs one turn, and only hurts once", () => {
  const state = passage(), trap = addTrap(state, 2);
  assert.deepEqual(pathTo(state, 2, 1), [{ x: 2, y: 1 }]);
  const trigger = step(state, 2, 1);
  assert.ok(trigger.stop);
  assert.equal(trap.spent, true);
  assert.equal(state.turn, 1);
  assert.equal(state.hero.hp, state.hero.maxHp - trigger.events.at(-1).amount);
  const restored = JSON.parse(JSON.stringify(state));
  step(restored, 3, 1);
  assert.equal(step(restored, 2, 1).stop, false);
  assert.equal(restored.hero.hp, state.hero.hp);
});

test("a lethal trap ends the turn immediately, rerolls this floor and retains progress", () => {
  const state = passage();
  addTrap(state, 2);
  state.mine.enemies.push({ x: 3, y: 1, kind: "rat", id: "rat", name: "Rat" });
  state.floor = state.deepest = 2;
  state.hero.hp = 1;
  state.gold = 30;
  const weapon = state.weapon, mine = state.mine;
  const action = step(state, 2, 1);
  assert.deepEqual(action.events.map((e) => e.type), ["move", "trap", "haul", "death"]);
  assert.equal(state.turn, 1);
  assert.equal(state.area, "town");
  assert.equal(state.hero.hp, state.hero.maxHp);
  assert.equal(state.returnTile, null);
  assert.equal(state.mine.style, mine.style);
  assert.notDeepEqual(state.mine.map, mine.map);
  assert.equal(state.floor, 2);
  assert.equal(state.deepest, 2);
  assert.equal(state.gold, 30);
  assert.equal(state.weapon, weapon);
});

test("a cache pays once across stairs and a save/reload", () => {
  const state = passage();
  state.mine.caches.push({ x: 9, y: 1, claimed: false });
  Object.assign(state.hero, { x: 8, y: 1 });
  const found = step(state, 9, 1);
  assert.ok(found.stop);
  assert.ok(state.gold >= 6);
  assert.equal(found.events.at(-1).gold, state.gold);
  assert.equal(state.turn, 1);
  step(state, 10, 1);
  const loaded = JSON.parse(JSON.stringify(state));
  useCurrentStairs(loaded);
  assert.equal(loaded.floor, 1);
  assert.equal(loaded.mine.caches[0].claimed, true);
  assert.equal(step(loaded, 9, 1).stop, false);
  assert.equal(loaded.gold, state.gold);
});

test("new descents store their theme order and old saves retain their original floors", () => {
  const fresh = createGame(81);
  assert.deepEqual(fresh.descent.styles, MINE_SEQUENCE);
  assert.notEqual(fresh.descent.styles, MINE_SEQUENCE);
  [fresh.descent.styles[0], fresh.descent.styles[1]] = [fresh.descent.styles[1], fresh.descent.styles[0]];
  assert.equal(mineProgress(fresh).style, "cut");

  const state = passage();
  state.descent.lengths = [3, 4, 5];
  delete state.descent.styles;
  delete state.mine.traps;
  delete state.mine.caches;
  state.descent.visited[2] = structuredClone(state.mine);
  const map = [...state.mine.map], rng = state.rng;
  assert.ok(upgradeMineLayout(state));
  assert.deepEqual(state.descent.styles, MINE_SEQUENCE);
  assert.deepEqual(state.descent.lengths.slice(0, 3), [3, 4, 5]);
  assert.deepEqual(state.mine.map, map);
  assert.equal(state.rng, rng);
  assert.deepEqual(state.mine.traps, []);
  assert.deepEqual(state.descent.visited[2].caches, []);
  assert.equal(upgradeMineLayout(state), false);
});

test("approaching an enemy beside a stair keeps the hero on this floor", () => {
  const state = passage();
  state.mine.map[1] = "#<.>.......#";
  Object.assign(state.hero, { x: 2, y: 1 });
  state.mine.enemies.push({ x: 4, y: 1, kind: "rat", id: "foe" });
  const path = pathTo(state, 4, 1);
  assert.ok(path.length > 0);
  assert.ok(path.every(({ x, y }) => state.mine.map[y][x] !== ">"));
});

test("a four-section mine behind a suspended Rift gains the remaining themes exactly once", () => {
  const s = createGame(409);
  const original = s.descent;
  original.styles.length = 4;
  original.lengths.length = 4;
  original.planOffsets.length = 4;
  original.visited[2] = structuredClone(s.mine);
  const visited = structuredClone(original.visited);
  const oldLengths = [...original.lengths], rng = s.rng;
  s.rift = {id:"winch",stage:0,checkpoint:{descent:original,mine:s.mine}};
  s.descent = {styles:["winch"],lengths:[3],firstFloor:4,visited:{}};
  assert.ok(upgradeMineLayout(s));
  assert.deepEqual(original.styles,MINE_SEQUENCE);
  assert.deepEqual(original.lengths.slice(0,4),oldLengths);
  assert.ok(original.lengths[4] >= 3 && original.lengths[4] <= 5);
  assert.deepEqual(s.descent.styles,["winch"]);
  assert.deepEqual(original.visited,visited);
  assert.equal(s.rng,rng);
  assert.equal(upgradeMineLayout(s),false);
});

test("a five-section campaign extends beyond Glassworks without rerolling its final floor", () => {
  const state = createGame(485);
  state.descent.styles.length = state.descent.lengths.length = state.descent.planOffsets.length = 5;
  state.area = "mine";
  const oldEnd = mineProgress(state).totalFloors;
  while (state.floor < oldEnd) {
    Object.assign(state.hero,state.mine.exit);
    useCurrentStairs(state);
  }
  const original = structuredClone(state.mine);
  const originalRng = state.rng;
  assert.ok(upgradeMineLayout(state));
  assert.deepEqual(state.mine, original);
  assert.equal(state.rng, originalRng);
  assert.equal(upgradeMineLayout(state), false);
  Object.assign(state.hero,state.mine.exit);
  useCurrentStairs(state);
  assert.equal(state.mine.style,"stormroot");
  Object.assign(state.hero,state.mine.entry);
  useCurrentStairs(state);
  assert.deepEqual(state.mine,original);
});
