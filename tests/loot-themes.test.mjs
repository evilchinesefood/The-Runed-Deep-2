import assert from "node:assert/strict";
import test from "node:test";
import { GEAR_CATALOG, randomLootSlot, rollGear, rollStrongboxGear } from "../src/descent/gear-catalog.js";
import { AFFIXES, RUNES, SETS, UNIQUES } from "../src/descent/loot-rules.js";
import { MINE_THEMES } from "../src/descent/mine-themes.js";
import { roll } from "../src/descent/random.js";

test("theme preferences reference available content and keep every roll eligible", () => {
  const slots = new Set(Object.values(GEAR_CATALOG).map(f => f.slot));
  const data = {slots, families: GEAR_CATALOG, runes: RUNES, affixes: AFFIXES, uniques: UNIQUES};
  for (const {loot} of Object.values(MINE_THEMES)) {
    if (!loot) continue;
    assert.ok(loot.hint);
    for (const [group, catalog] of Object.entries(data)) {
      for (const [id, weight] of Object.entries(loot[group] ?? {})) {
        assert.ok(catalog instanceof Set ? catalog.has(id) : Object.hasOwn(catalog, id), id);
        assert.ok(Number.isSafeInteger(weight) && weight > 0, id);
      }
    }
  }
});

test("at equal depth, all themes still drop every family, while their specialties occur more often", () => {
  const trials = 9000;
  const samples = {};
  for (const style of Object.keys(MINE_THEMES)) {
    const state = {floor:12, mine:{style}, rng:20261124, kills:30};
    const random = n => roll(state,n);
    const seen = new Set(), runes = new Set(), named = new Set();
    const count = {heavy:0, gloves:0, bows:0, frost:0, curse:0, leech:0, rune:0, shards:0, fire:0, tideGear:0, keen:0, hooks:0, crushing:0};
    for (let i = 0; i < trials; i++) {
      const item = rollGear(state, String(i), randomLootSlot(state, random), random);
      seen.add(item.style);
      if (item.rune) runes.add(item.rune);
      if (["ember-maul","cinder-flail"].includes(item.style)) count.heavy++;
      if (["blast","tinder"].includes(item.rune) || item.style === "kiln-breaker" || item.unique === "glassblower") count.fire++;
      if (["tide-coat", "tide-glaive"].includes(item.style)) count.tideGear++;
      if (item.style === "chain-hook") count.hooks++;
      if (item.affixes.some(a => a.id === "crushing")) count.crushing++;
      if (item.affixes.some(a => a.id === "keen")) count.keen++;
      if (item.style === "grip-gloves") count.gloves++;
      if (item.style === "shaft-bow") count.bows++;
      if (item.rune === "rime" || item.unique === "winter") count.frost++;
      if (item.cursed) count.curse++;
      if (item.affixes.some(a => a.id === "sanguine")) count.leech++;
      if (item.rune) count.rune++;
      if (item.rune === "shard" || item.unique === "hailstone") count.shards++;

      const reward = rollStrongboxGear(state,"box",random);
      assert.ok(reward.affixes.length > 0);
      if (reward.unique || reward.set) named.add(reward.name);
    }
    assert.deepEqual(seen, new Set(Object.keys(GEAR_CATALOG)));
    assert.deepEqual(runes, new Set(Object.keys(RUNES)));
    const names = [...Object.values(UNIQUES).map(def => def.name), ...Object.values(SETS).flatMap(def => Object.values(def.pieces))];
    assert.deepEqual(named, new Set(names));
    samples[style] = count;
  }

  // Both smithing themes favor the hands slot equally. Neither should have
  // to beat the other on a finite sample when new unique items enter the pool.
  for (const style of ["winch", "glassworks"])
    for (const other of ["cut", "barrow", "cloister"])
      assert.ok(samples[style].gloves > samples[other].gloves, style + " should favor gloves over " + other);

  for (const [style, metric] of [
    ["winch","heavy"],["cut","bows"],["cut","frost"],
    ["barrow","curse"],["barrow","leech"],["cloister","shards"],["cloister","rune"],["glassworks","fire"],
    ["saltwake","tideGear"],["gloamvault","keen"],["chainworks","hooks"],["chainworks","crushing"],
  ]) {
    const favored = samples[style][metric];
    for (const [other, sample] of Object.entries(samples))
      if (other !== style) assert.ok(favored > sample[metric], style + " should favor " + metric + " over " + other);
  }
});
