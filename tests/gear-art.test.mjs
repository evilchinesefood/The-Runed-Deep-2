import assert from "node:assert/strict";
import test from "node:test";
import { newGame } from "../src/engine.js";
import { itemArtRows } from "../src/item-art.js";
import { actorArt } from "../src/splat-actor-art.js";
import { kitOf } from "../src/splat-actors.js";

test("trying on a relic updates the hero drawing without modifying the equipped items", () => {
  const state = newGame();
  const axe = {
    id: "test-axe",
    slot: "weapon",
    family: "axe",
    rarity: "legendary",
    signature: "rimewake",
    rune: "ember",
  };
  state.inventory.push(axe);
  const saved = structuredClone(state.equipped);
  const worn = kitOf(state);
  const trial = kitOf(state, { ...state.equipped, weapon: axe.id });
  assert.deepEqual(state.equipped, saved);
  assert.equal(trial.weapon, "axe");
  assert.equal(trial.rimewake, true);
  assert.equal(trial.rune, "ember");
  assert.equal(trial.armor, worn.armor);
  assert.notDeepEqual(
    actorArt("hero", "quarter", "idle", worn, false),
    actorArt("hero", "quarter", "idle", trial, false),
  );
});

test("resocketing a weapon and switching to a named relic refresh their loot artwork", () => {
  const base = {
    family: "axe",
    slot: "weapon",
    rarity: "rare",
    tier: 3,
    rune: "frost",
  };
  const ice = itemArtRows(base).rows;
  assert.ok(ice.length);
  assert.notDeepEqual(ice, itemArtRows({ ...base, rune: "storm" }).rows);
  assert.notDeepEqual(
    ice,
    itemArtRows({ ...base, signature: "rimewake" }).rows,
  );
  assert.deepEqual(ice, itemArtRows({ ...base, power: 99 }).rows);
});
