import test from "node:test";
import assert from "node:assert/strict";
import { compendiumSections } from "../src/descent/compendium.js";
import { ABILITIES, AFFIXES, RUNES, SETS, UNIQUES } from "../src/descent/loot-rules.js";
import { SPELLS } from "../src/descent/spells.js";
import { TALENT_TREES } from "../src/descent/talents.js";
import { watchLabel } from "../src/descent/gear-watch.js";

test("the Compendium lists the live catalogs, acquisition paths and watchable effects", () => {
  const state = {hero:{starterSpell:"shield", talents:{ranks:{wayfinding:1}}}};
  const index = compendiumSections(state);
  for (const [section, catalog] of Object.entries({Spells:SPELLS, Affixes:AFFIXES, Runes:RUNES, Sets:SETS, Uniques:UNIQUES, Powers:ABILITIES, Talents:TALENT_TREES})) {
    assert.deepEqual(new Set(index[section].map(row => row.id)), new Set(Object.keys(catalog)));
  }
  for (const row of Object.values(index).flat()) {
    assert.ok(row.summary && !row.summary.includes("undefined"), row.name);
    for (const [key, text] of row.facts) assert.ok(key && text && !text.includes("undefined"), row.name);
    if (row.watch) assert.ok(watchLabel(row.watch), row.name);
  }
  const spell = id => Object.fromEntries(index.Spells.find(e => e.id === id).facts);
  assert.equal(spell("light")["This hero"],"Learned");
  assert.match(spell("time-stop").Learn,/Seidr rank 5.*12 base Spirit/);
  assert.equal(spell("time-stop")["This hero"],"Unlearned");
});

test("hunt sources distinguish a guardian's direct roll from ordinary weights", async () => {
  const {lootSources} = await import("../src/descent/loot-sources.js");
  const hammer = lootSources("Uniques","bell-hammer");
  assert.deepEqual(hammer.hunts[0],{id:"winch",kind:"rift",title:"Cinder Winch Rift"});
  assert.ok(hammer.notes.some(line=>line.includes("1-in-4 direct roll")));
  const vampiric = lootSources("Affixes","sanguine");
  assert.ok(vampiric.notes.some(line=>line.includes("weapon, neck, ring, hands")));
  assert.ok(vampiric.notes.some(line=>line.includes("6× selection weight")));
  assert.deepEqual(vampiric.hunts.map(h=>h.id),["barrow"]);
  assert.deepEqual(lootSources("Affixes","echoing").hunts.map(h=>h.id),["observatory"]);
  assert.deepEqual(lootSources("Affixes","fireward").hunts.map(h=>h.id),["glassworks"]);
  assert.deepEqual(lootSources("Affixes","coldward").hunts.map(h=>h.id),["cloister","saltwake"]);
});
