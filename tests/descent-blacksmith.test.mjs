import test from "node:test";
import assert from "node:assert/strict";
import { createGame, damage, equipStored, forge, forgeCost, sellOrdinary } from "../src/descent/game.js";
import { protection } from "../src/descent/gear.js";
import { FORGE_TILE, smithPreview, workGear } from "../src/descent/blacksmith.js";

function atSmith() {
  const state = createGame(293);
  Object.assign(state.hero, FORGE_TILE);
  state.gold = 100;
  state.ordinary = 3;
  return state;
}

test("one ordinary sale's worth buys a persistent weapon temper; torso has an independent temper", () => {
  const state = atSmith();
  const price = forgeCost(state);
  assert.equal(price, 6);
  const before = damage(state.weapon);
  assert.ok(forge(state).ok);
  assert.equal(damage(state.weapon), before + 1);
  assert.equal(state.gold, 100 - price);
  assert.equal(forgeCost(state), price + 4);
  const armor = smithPreview(state, "torso");
  assert.equal(armor.temper.gold, 6);
  assert.ok(workGear(state, "torso", "temper").ok);
  assert.equal(protection(state.torso), armor.temper.after);
  assert.equal(damage(state.weapon), before + 1);
});

test("paid enchant choices stay with the item across inventory swaps and reloads", () => {
  const state = atSmith();
  state.pack.push({id: "spare", name: "Spare", base: 5, bonus: 0});
  const original = state.weapon.id;
  const base = damage(state.weapon);
  assert.ok(workGear(state, "weapon", "enchant").ok);
  const offers = state.weapon.enchantOffers.slice();
  assert.equal(new Set(offers).size, 2);
  assert.equal(state.gold, 92);
  assert.equal(damage(state.weapon), base);
  assert.equal(workGear(state, "weapon", "enchant").ok, false);
  assert.equal(state.gold, 92);
  assert.ok(equipStored(state, "spare").ok);
  assert.equal(smithPreview(state, "weapon").enchant.offers, null);
  assert.equal(workGear(state, "weapon", "choose", offers[0]).ok, false);
  const restored = JSON.parse(JSON.stringify(state));
  assert.ok(equipStored(restored, original).ok);
  assert.deepEqual(smithPreview(restored, "weapon").enchant.offers, offers);
  assert.equal(workGear(restored, "weapon", "choose", 99).ok, false);
  assert.ok(workGear(restored, "weapon", "choose", offers[1]).ok);
  assert.equal(damage(restored.weapon), base + offers[1]);
  assert.equal(smithPreview(restored, "weapon").enchant.offers, null);
  assert.ok(workGear(restored, "weapon", "enchant").ok);
  assert.ok(workGear(restored, "weapon", "keep").ok);
  assert.equal(restored.gold, 84);
  assert.equal(damage(restored.weapon), base + offers[1]);
});

test("torso enchant adds real protection; seal preview matches the permanently locked value", () => {
  const state = atSmith();
  assert.ok(workGear(state, "torso", "enchant").ok);
  const [offer] = state.torso.enchantOffers;
  assert.ok(workGear(state, "torso", "choose", offer).ok);
  assert.equal(protection(state.torso), offer);
  const quote = smithPreview(state, "torso");
  assert.ok(workGear(state, "torso", "seal").ok);
  assert.equal(protection(state.torso), quote.seal.after);
  const restored = JSON.parse(JSON.stringify(state));
  const snapshot = JSON.stringify(restored);
  for (const action of ["rune", "enchant", "choose", "keep", "temper", "seal"])
    assert.equal(workGear(restored, "torso", action).ok, false);
  assert.equal(JSON.stringify(restored), snapshot);
});

test("lightning rune charges ordinary items and gold once; sealed weapons reject the legacy forge", () => {
  const state = atSmith();
  const q = smithPreview(state, "weapon").rune;
  state.ordinary = 1;
  assert.equal(workGear(state, "weapon", "rune").ok, false);
  assert.equal(state.gold, 100);
  state.ordinary = q.parts;
  assert.ok(workGear(state, "weapon", "rune").ok);
  assert.equal(state.gold, 100 - q.gold);
  assert.equal(state.ordinary, 0);
  assert.equal(state.weapon.effect, "Chain Lightning");
  assert.equal(workGear(state, "weapon", "rune").ok, false);
  const after = smithPreview(state, "weapon").seal.after;
  assert.ok(workGear(state, "weapon", "seal").ok);
  assert.equal(damage(state.weapon), after);
  assert.equal(forge(state).ok, false);
});

test("invalid, unaffordable and out-of-shop work never consumes resources or advances the roll", () => {
  for (const setup of [
    state => { state.gold = 0; },
    state => { state.area = "mine"; },
    state => { state.hero.x--; },
  ]) {
    const state = atSmith();
    setup(state);
    const before = JSON.stringify(state);
    for (const action of ["enchant", "temper", "rune", "seal"])
      assert.equal(workGear(state, "weapon", action).ok, false);
    assert.equal(JSON.stringify(state), before);
  }
});

test("selling surplus gear keeps two pieces and funds the lightning rune in one visit", () => {
  const state = atSmith();
  state.gold = 0;
  state.ordinary = 4;
  const { gold, parts } = smithPreview(state, "weapon").rune;
  assert.equal(sellOrdinary(state, -1).ok, false);
  assert.equal(state.ordinary, 4);
  assert.ok(sellOrdinary(state, parts).ok);
  assert.equal(sellOrdinary(state, parts).ok, false);
  assert.equal(state.gold, gold);
  assert.equal(state.ordinary, parts);
  assert.ok(workGear(state, "weapon", "rune").ok);
  assert.equal(state.gold, 0);
  assert.equal(state.ordinary, 0);
});
