import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  attack,
  equipDrop,
  equipStored,
  markers,
  takeDrop,
} from "../src/descent/game.js";
import {
  ensureEarlyGear,
  heroAppearance,
  protection,
  dropFigure,
} from "../src/descent/gear.js";

function equipFirstKit(state) {
  state.area = "mine";
  const rat = state.mine.enemies[0];
  Object.assign(state.hero, { x: rat.x - 1, y: rat.y });
  for (let turn = 0; turn < 3; turn++) assert.ok(attack(state, rat.id).ok);
  const kit = state.mine.drops.find((d) => dropFigure(d.item) === "copper-kit");
  assert.ok(kit);
  assert.ok(equipDrop(state, kit.id).ok);
  return kit.item;
}

test("early pick and mantle change their own slots, defensive stats and appearance", () => {
  const state = createGame(42);
  const knife = state.weapon;
  assert.ok(heroAppearance(state).knife);
  const kit = equipFirstKit(state);
  assert.equal(protection(kit), 1);
  assert.ok(heroAppearance(state).copperKit);
  assert.equal(heroAppearance(state).mantle, false);
  const mantle = state.mine.drops.find((d) => dropFigure(d.item) === "mantle");
  assert.equal(mantle.x, state.mine.gearSpot.x);
  assert.equal(mantle.y, state.mine.gearSpot.y);
  assert.ok(".r".includes(state.mine.map[mantle.y][mantle.x]));
  Object.assign(state.hero, { x: mantle.x, y: mantle.y });
  assert.deepEqual(markers(state, mantle.item), ["upgrade"]);
  assert.ok(takeDrop(state, mantle.id).ok);
  ensureEarlyGear(state); // an unequipped item in the pack must suppress another reward
  assert.equal(
    state.mine.drops.some((d) => d.id === mantle.id),
    false,
  );
  assert.ok(equipStored(state, mantle.id).ok);
  assert.equal(state.weapon, kit);
  assert.equal(protection(state.torso), 2);
  assert.ok(heroAppearance(state).mantle);
  assert.ok(equipStored(state, knife.id).ok);
  assert.ok(heroAppearance(state).knife);
  assert.ok(heroAppearance(state).mantle);
  assert.ok(equipStored(state, "trail-leathers").ok);
  assert.equal(heroAppearance(state).mantle, false);
  assert.equal(state.weapon, knife);
});

test("old saves receive available armor and preserve their forged first weapon", () => {
  const state = createGame(8);
  delete state.torso;
  state.mine.drops = [];
  state.weapon = {
    id: "loot-1",
    name: "Miner’s Axe",
    base: 5,
    bonus: 3,
    effect: null,
  };
  ensureEarlyGear(state);
  ensureEarlyGear(state);
  assert.equal(state.weapon.bonus, 3);
  assert.ok(heroAppearance(state).copperKit);
  assert.equal(heroAppearance(state).mantle, false);
  assert.equal(state.mine.drops.length, 1);
  assert.equal(state.mine.drops[0].item.slot, "torso");
});
