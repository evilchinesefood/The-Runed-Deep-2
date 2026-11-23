import assert from "node:assert/strict";
import test from "node:test";
import { attack, createGame, markers, step } from "../src/descent/game.js";
import { dropFigure, heroAppearance, protection } from "../src/descent/gear.js";
import { GEAR_CATALOG, rollGear } from "../src/descent/gear-catalog.js";

function fight(state) {
  state.area = "mine";
  Object.assign(state.hero, state.mine.entry);
  state.mine.enemies = [
    { id: "test-rat", x: state.hero.x + 1, y: state.hero.y, kind: "rat", hp: 1 },
  ];
  const hit = attack(state, "test-rat");
  assert.ok(hit.ok);
  return state.mine.drops.find((drop) => drop.id === "loot-" + state.kills);
}

test("kills bank saleable goods and milestones continue after a death and reload", () => {
  let state = createGame(37);
  for (let n = 1; n <= 5; n++) fight(state);
  const earned = state.mine.drops.filter((d) => d.earned);
  const ordinary = state.ordinary;
  assert.ok(ordinary >= 5);
  assert.equal(earned.find((d) => d.id === "loot-5").item.style, "ember-maul");
  const p = { x: state.hero.x + 1, y: state.hero.y };
  state.mine.traps = [{ ...p, kind: "tripwire", spent: false }];
  state.hero.hp = 1;
  assert.ok(step(state, p.x, p.y).ok);
  assert.equal(state.area, "town");
  assert.equal(state.ordinary, ordinary);
  assert.deepEqual(state.pack.map((i) => i.id).sort(), earned.map((d) => d.id).sort());
  assert.ok(!state.pack.some((i) => i.id === "cobalt-watch-mantle"));
  state = JSON.parse(JSON.stringify(state));
  while (state.kills < 10) fight(state);
  const item = state.mine.drops.find((d) => d.id === "loot-10").item;
  assert.equal(item.style, "ember-coat");
  assert.ok(markers(state, item).includes("upgrade"));
  const counts = new Set(state.pack.map((i) => i.id));
  assert.equal(counts.size, earned.length);
});

test("the fourth-floor reward pool reaches every visual family and scales above the early bases", () => {
  const seen = new Set();
  for (const slot of ["torso", "weapon"]) {
    for (let seed = 0; seed < 24; seed++) {
      const state = createGame(seed);
      const roll = (n) => seed % n;
      state.floor = 4;
      const item = rollGear(state, "test-find", slot, roll);
      const family = GEAR_CATALOG[item.style];
      seen.add(item.style);
      assert.equal(dropFigure(item), family.visual);
      state[slot] = item;
      assert.equal(heroAppearance(state)[slot === "torso" ? "torsoStyle" : "weaponStyle"], family.visual);
      const shallow = rollGear({...state, floor: 1}, "shallow", slot, roll);
      if (slot === "weapon") assert.ok(item.base > shallow.base);
      else assert.ok(protection(item) > protection(shallow));
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(GEAR_CATALOG)));
});
