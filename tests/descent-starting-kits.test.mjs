import test from "node:test";
import assert from "node:assert/strict";
import { castSpell, createGame } from "../src/descent/game.js";
import { buildStats, heroAppearance } from "../src/descent/gear.js";
import { confirmCreation, STARTING_BUDGET } from "../src/descent/progression.js";
import { HERO_PRESETS } from "../src/descent/starting-kits.js";
import { knownSpellIds } from "../src/descent/spell-learning.js";

test("every preset can take each starting kit and keep an independent starting spell", () => {
  for (const {attributes} of Object.values(HERO_PRESETS)) {
    assert.equal(Object.values(attributes).reduce((sum, n) => sum + n, 0), STARTING_BUDGET);
    for (const [kit, starterSpell, visual] of [["bow", "shield", "bow"], ["maul", "magic-arrow", "ember-maul"], ["buckler", "cold-bolt", undefined]]) {
      const state = createGame(34);
      assert.equal(confirmCreation(state, attributes, {kit, starterSpell}).ok, true);
      assert.equal(state.hero.starterSpell, starterSpell);
      assert.deepEqual(knownSpellIds(state), ["heal-minor-wounds", starterSpell]);
      const stats = buildStats(state);
      const appearance = heroAppearance(state);
      assert.equal(appearance.weaponStyle, visual);
      assert.equal(appearance.knife, kit === "buckler");
      assert.equal(appearance.gearStyles.includes("shield"), kit === "buckler");
      assert.equal(stats.range, kit === "bow" ? 4 : 1);
      assert.equal(stats.block, kit === "buckler" ? 8 : 0);
      assert.equal(stats.damage, attributes.might + {bow:2, maul:4, buckler:3}[kit]);
      assert.equal(state.hero.hp, state.hero.maxHp);
    }
  }
});

test("a zero-Spirit Brute can use the Shield granted at creation", () => {
  const state = createGame(34);
  const {attributes, kit, spell} = HERO_PRESETS.brute;
  assert.equal(confirmCreation(state, attributes, {kit, starterSpell:spell}).ok, true);
  state.area = "mine";
  Object.assign(state.hero, state.mine.entry);
  state.mine.enemies = [];
  const mana = state.hero.mp;
  assert.equal(castSpell(state, "shield").ok, true);
  assert.equal(state.hero.mp, mana - 2);
  assert.ok(state.hero.spellEffects.shield > state.turn);
});

test("invalid starting kit or spell leaves hero, gear and creation state untouched", () => {
  const state = createGame(35);
  const previous = structuredClone(state);
  for (const options of [{kit:"typo"}, {starterSpell:"typo"}, {kit:"constructor"}]) {
    assert.equal(confirmCreation(state,HERO_PRESETS.brute.attributes,options).ok, false);
    assert.deepEqual(state, previous);
  }
});
