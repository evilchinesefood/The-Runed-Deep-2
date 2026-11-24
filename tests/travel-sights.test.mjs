import test from "node:test";
import assert from "node:assert/strict";
import { travelInterruption, travelSights } from "../src/descent/travel-sights.js";

function floor() {
  return {area: "mine", hero: {x: 1, y: 1}, mine: {
    map: ["###########", "#........>#", "###########"], enemies: []
  }};
}

test("plain floor stays quiet, but a find or danger entering sight interrupts travel", () => {
  for (const [field, object, expected] of [
    ["drops", { item: {name: "Copper Pick"} }, "Copper Pick"],
    ["traps", {}, "Trap"],
    ["caches", {kind: "strongbox"}, "Strongbox"],
    ["enemies", {name: "Giant Rat"}, "Giant Rat"]
  ]) {
    const state = floor();
    state.mine[field] = [{x: 8, y: 1, ...object}];
    const before = travelSights(state);
    state.hero.x++;
    assert.equal(travelInterruption(state, before), "");
    state.hero.x++;
    assert.equal(travelInterruption(state, before), expected + " in sight.");
  }
});

test("finding stairs interrupts exploration, returning to those selected stairs continues", () => {
  const state = floor();
  const before = travelSights(state);
  state.hero.x = 4;
  assert.equal(travelInterruption(state, before), "Downstairs in sight.");
  assert.equal(travelInterruption(state, before, {x:9, y:1}), "");
});

test("opening a door checks newly visible objects on the same turn", () => {
  const state = floor();
  state.mine.map[1] = "#..+.....>#";
  state.mine.drops = [{x:5, y:1, item:{name:"Iron Axe"}}];
  const before = travelSights(state);
  state.mine.map[1] = "#../.....>#";
  assert.equal(travelInterruption(state, before), "Iron Axe in sight.");
});
