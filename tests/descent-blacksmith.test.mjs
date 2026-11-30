import { townDoors } from "../src/descent/town-layout.js";
import test from "node:test";
import assert from "node:assert/strict";
import { attack, createGame, damage, equipStored, forge, forgeCost, sellOrdinary } from "../src/descent/game.js";
import { rollGear } from "../src/descent/gear-catalog.js";
import { protection } from "../src/descent/gear.js";
import { FORGE_TILE, smithPreview, workGear } from "../src/descent/blacksmith.js";

function atCounter(counter = "F") {
  const state = createGame(293);
  Object.assign(state.hero, townDoors[counter]);
  state.gold = 100;
  state.ordinary = 3;
  return state;
}

test("one ordinary sale's worth buys a persistent weapon temper; torso has an independent temper", () => {
  const state = atCounter();
  const price = forgeCost(state);
  assert.equal(price, 6);
  const before = damage(state.weapon);
  assert.ok(forge(state).ok);
  assert.equal(damage(state.weapon), before + 2);
  assert.equal(state.gold, 100 - price);
  assert.equal(forgeCost(state), price + 4);
  const armor = smithPreview(state, "torso");
  assert.equal(armor.temper.gold, 6);
  assert.ok(workGear(state, "torso", "temper").ok);
  assert.equal(protection(state.torso), armor.temper.after);
  assert.equal(damage(state.weapon), before + 2);
});

test("paid enchant choices stay with the item across inventory swaps and reloads", () => {
  const state = atCounter("A");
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
  const state = atCounter("A");
  assert.ok(workGear(state, "torso", "enchant").ok);
  const [offer] = state.torso.enchantOffers;
  assert.ok(workGear(state, "torso", "choose", offer).ok);
  assert.equal(protection(state.torso), offer);
  const quote = smithPreview(state, "torso");
  Object.assign(state.hero, FORGE_TILE);
  assert.ok(workGear(state, "torso", "seal").ok);
  assert.equal(protection(state.torso), quote.seal.after);
  const restored = JSON.parse(JSON.stringify(state));
  const snapshot = JSON.stringify(restored);
  for (const action of ["rune", "enchant", "choose", "keep", "temper", "seal"])
    assert.equal(workGear(restored, "torso", action).ok, false);
  assert.equal(JSON.stringify(restored), snapshot);
});

test("lightning rune charges ordinary items and gold once; sealed weapons reject the legacy forge", () => {
  const state = atCounter("A");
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
  Object.assign(state.hero, FORGE_TILE);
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
    const state = atCounter();
    setup(state);
    const before = JSON.stringify(state);
    for (const action of ["enchant", "temper", "rune", "seal"])
      assert.equal(workGear(state, "weapon", action).ok, false);
    assert.equal(JSON.stringify(state), before);
  }
});

test("selling surplus gear keeps two pieces and funds a lightning imprint at the Enchanter", () => {
  const state = atCounter();
  state.gold = 0;
  state.ordinary = 4;
  const { gold, parts } = smithPreview(state, "weapon").rune;
  assert.equal(sellOrdinary(state, -1).ok, false);
  assert.equal(state.ordinary, 4);
  assert.ok(sellOrdinary(state, parts).ok);
  assert.equal(sellOrdinary(state, parts).ok, false);
  assert.equal(state.gold, gold);
  assert.equal(state.ordinary, parts);
  Object.assign(state.hero, townDoors.A);
  assert.ok(workGear(state, "weapon", "rune").ok);
  assert.equal(state.gold, 0);
  assert.equal(state.ordinary, 0);
});

test("one temper on a first-floor milestone weapon turns a two-hit rat into a one-hit kill", () => {
  const state = atCounter();
  state.weapon = rollGear(state, "fifth-kill", "weapon", () => 0, true);
  const untempered = structuredClone(state.weapon);
  assert.equal(damage(untempered), 8);
  const quote = smithPreview(state).temper;
  assert.ok(forge(state).ok);
  assert.equal(damage(state.weapon), quote.after);
  assert.equal(quote.after, 10);

  function hitsToKill(weapon) {
    const fight = structuredClone(state);
    const rat = fight.mine.enemies.find(enemy => enemy.kind === "rat");
    fight.mine.enemies = [rat];
    fight.area = "mine";
    fight.weapon = weapon;
    fight.mine.map = ["#####", "#...#", "#####"];
    Object.assign(fight.hero, {x:1, y:1});
    Object.assign(rat, {x:2, y:1});
    let swings = 0;
    while (rat.hp > 0) {
      assert.ok(attack(fight, rat.id).ok);
      swings++;
    }
    return swings;
  }
  assert.equal(hitsToKill(untempered), 2);
  assert.equal(hitsToKill(state.weapon), 1);
});

test("better weapon bases temper harder while old work retains its price and damage", () => {
  const state = atCounter();
  state.weapon = {id:"old", name:"Old Glaive", base:17, bonus:3, enchantment:2};
  assert.equal(damage(state.weapon), 22);
  const quote = smithPreview(state).temper;
  assert.equal(quote.gold, 18);
  assert.equal(quote.after, 27);
  assert.ok(forge(state).ok);
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(damage(restored.weapon), 27);
  assert.equal(forgeCost(restored), 22);
  assert.equal(smithPreview(restored).temper.after, 32);
});

test("the rune pouch moves one crafted rune between slots and leaves permanent powers intact", () => {
  const state = atCounter("R");
  state.weapon.effect = "Chain Lightning";
  state.backpack = {id:"ore-pack", slot:"backpack", armor:0, style:"ore-satchel"};
  assert.equal(workGear(state, "backpack", "socket", "rime").ok, false);
  assert.ok(workGear(state, "backpack", "craft", "rime").ok);
  assert.equal(state.runes.rime, 1);
  assert.equal(state.gold, 88);
  assert.equal(state.ordinary, 1);
  assert.ok(workGear(state, "backpack", "socket", "rime").ok);
  const restored = JSON.parse(JSON.stringify(state));
  restored.pack.push(restored.backpack);
  delete restored.backpack;
  assert.equal(restored.runes.rime, 0);
  assert.ok(workGear(restored, "weapon", "recover-rune", "ore-pack").ok);
  assert.ok(workGear(restored, "weapon", "socket", "rime").ok);
  assert.equal(restored.pack.at(-1).rune, null);
  assert.equal(restored.weapon.rune, "rime");
  assert.equal(restored.weapon.effect, "Chain Lightning");
  assert.equal(restored.gold, 88);
  Object.assign(restored.hero, FORGE_TILE);
  assert.ok(workGear(restored, "weapon", "seal").ok);
  Object.assign(restored.hero, townDoors.R);
  assert.equal(workGear(restored, "torso", "recover-rune", restored.weapon.id).ok, false);
  assert.equal(workGear(restored, "weapon", "socket", null).ok, false);
});

test("one selected affix gets a persistent paid offer and cleansing keeps the item's blood pact", () => {
  const state = atCounter("A");
  state.ring2 = {
    id:"bane", name:"Bane", slot:"ring", level:8, armor:1, cursed:true,
    curse:{stat:"vitality",value:-2},
    affixes:[{id:"mighty", value:2}, {id:"inspired", value:1}],
  };
  const item = state.ring2;
  const original = structuredClone(item.affixes);
  assert.equal(workGear(state, "ring2","reforge",22).ok,false);
  assert.equal(state.gold,100);
  assert.ok(workGear(state,"ring2","reforge",1).ok);
  assert.deepEqual(item.affixes,original);
  assert.equal(state.gold,92);
  assert.equal(workGear(state,"ring2","reforge",0).ok,false);
  assert.ok(workGear(state,"ring2","keep-affix").ok);
  assert.deepEqual(item.affixes,original);
  assert.ok(workGear(state,"ring2","reforge",1).ok);
  const expected = structuredClone(item.affixOffer.replacement);
  assert.notEqual(expected.id,"mighty");
  const restored = JSON.parse(JSON.stringify(state));
  assert.ok(workGear(restored,"ring2","accept-affix").ok);
  assert.deepEqual(restored.ring2.affixes, [original[0],expected]);
  assert.ok(workGear(restored,"ring2","cleanse").ok);
  assert.equal(restored.ring2.cursed,false);
  assert.deepEqual(restored.ring2.curse,item.curse);
  assert.deepEqual(restored.ring2.affixes, [original[0],expected]);
  assert.equal(workGear(restored,"ring2","cleanse").ok,false);
  assert.equal(restored.gold,66);
});

test("each workshop rejects work belonging to the other counters without spending resources", () => {
  const actions = { F: "temper", A: "enchant", R: "craft" };
  for (const counter of ["F", "A", "R", "O", "I"]) {
    const state = atCounter(counter);
    const snapshot = structuredClone(state);
    for (const [owner, action] of Object.entries(actions)) {
      if (owner === counter) continue;
      assert.equal(workGear(state, "weapon", action, "iron").ok, false);
    }
    assert.deepEqual(state, snapshot);
  }
});
