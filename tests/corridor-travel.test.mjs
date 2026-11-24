import test from "node:test";
import assert from "node:assert/strict";
import { corridorNext, isCorridorTile } from "../src/descent/corridor-travel.js";

const point = (x, y) => ({ x, y });
function fixture(map, hero = point(2, 1)) {
  return { area: "mine", hero, mine: { map } };
}

test("a quiet run follows a bend and ends at the first junction", () => {
  const state = fixture([
    "#########", "#rrr#####", "###r#####",
    "###rrrrr#", "#####r###", "#########",
  ]);
  let previous = point(1, 1);
  for (const expected of [[3, 1], [3, 2], [3, 3], [4, 3], [5, 3]]) {
    const next = corridorNext(state, previous);
    assert.deepEqual(next, point(...expected));
    previous = state.hero;
    state.hero = next;
  }
  assert.equal(corridorNext(state, previous), null);
});

test("diagonal entry into a corridor has a direction, open rooms do not", () => {
  const state = fixture(["#.#####", "#..rrr#", "#######"]);
  assert.deepEqual(corridorNext(state, point(1, 0)), point(3, 1));
  state.mine.map = ["#.....#", "#.....#", "#.....#"];
  assert.equal(corridorNext(state, point(1, 1)), null);
});

test("a corridor stops before a door, stair, trap, cache, or drop", () => {
  const previous = point(1, 1);
  for (const tile of ["+", "<", ">"]) {
    assert.equal(corridorNext(fixture(["######", "#.." + tile + ".#", "######"]), previous), null);
  }
  for (const field of ["traps", "caches", "drops"]) {
    const state = fixture(["######", "#....#", "######"]);
    state.mine[field] = [point(3, 1)];
    assert.equal(corridorNext(state, previous), null);
    if (field === "drops") continue;
    Object.assign(state.mine[field][0], { spent: true, claimed: true });
    assert.deepEqual(corridorNext(state, previous), point(3, 1));
  }
});

test("a room corner with two exits is not a corridor bend", () => {
  const state = fixture(["######", "#....#", "#....#", "######"], point(1, 1));
  assert.equal(isCorridorTile(state, state.hero), false);
  assert.equal(corridorNext(state, point(2, 1)), null);
  state.mine.map = ["######", "#....#", "#.####", "######"];
  assert.equal(isCorridorTile(state, state.hero), true);
  assert.deepEqual(corridorNext(state, point(2, 1)), point(1, 2));
});
