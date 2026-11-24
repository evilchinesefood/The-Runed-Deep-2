import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/descent/game.js";
import { buildStats } from "../src/descent/gear.js";
import { awardExperience, chooseTalent, ensureProgression, xpNeeded } from "../src/descent/progression.js";
import { availableTalents, nextTalentLevel, TALENT_CAPACITY, TALENT_TREES, talentOffer, talentRank } from "../src/descent/talents.js";
import { knownSpellIds } from "../src/descent/spell-learning.js";

function hero(seed, level) {
  const state = createGame(seed);
  Object.assign(state.hero.progression, {creating:false, level});
  return state;
}

test("the third level banks a draft without consuming a normal attribute point", () => {
  const s = hero(2, 2);
  s.hero.progression.xp = xpNeeded(2) - 4;
  assert.equal(availableTalents(s), 0);
  const events = [];
  awardExperience(s, {kind:"rat"}, events);
  assert.ok(events.some(e => e.type === "level" && e.level === 3 && e.talent));
  assert.equal(s.hero.progression.points, 1);
  assert.equal(availableTalents(s), 1);
  const cards = talentOffer(s);
  assert.deepEqual(cards, Object.keys(TALENT_TREES));
  s.rng = 0;
  assert.deepEqual(talentOffer(JSON.parse(JSON.stringify(s))), cards);
  assert.equal(s.rng, 0);
});

test("old saves receive missed picks; repeated taps cannot spend the next banked choice", () => {
  const s = hero(28, 7);
  delete s.hero.talents;
  ensureProgression(s);
  assert.equal(availableTalents(s), 2);
  const cards = talentOffer(s);
  assert.equal(chooseTalent(s, "unknown-tree", 3).ok, false);
  assert.equal(chooseTalent(s, cards[0], 3).ok, true);
  assert.equal(talentRank(s, cards[0]), 1);
  assert.equal(availableTalents(s), 1);
  assert.equal(chooseTalent(s, cards[0], 3).ok, false);
  const reloaded = JSON.parse(JSON.stringify(s));
  assert.deepEqual(talentOffer(reloaded), talentOffer(s));
  assert.equal(chooseTalent(reloaded, talentOffer(reloaded)[0], 6).ok, true);
  assert.equal(availableTalents(reloaded), 0);
  assert.equal(nextTalentLevel(reloaded), 9);
});

test("advancing a spell tree learns its spells and uses permanent Spirit for the next rank", () => {
  const s = hero(8, 9);
  s.hero.attributes = { spirit:2 };
  s.ring1 = {id:"ring", style:"iron-band", affixes:[{id:"inspired", value:20}]};
  assert.ok(chooseTalent(s, "wayfinding", 3).ok);
  assert.ok(knownSpellIds(s).includes("light"));
  assert.ok(knownSpellIds(s).includes("detect-objects"));
  assert.ok(buildStats(s).spirit >= 3);
  assert.ok(!talentOffer(s).includes("wayfinding"));
  assert.equal(chooseTalent(s, "wayfinding", 6).ok, false);
  assert.equal(availableTalents(s), 2);
  s.hero.attributes.spirit = 3;
  assert.ok(talentOffer(s).includes("wayfinding"));
  assert.ok(chooseTalent(s, "wayfinding", 6).ok);
  assert.ok(knownSpellIds(s).includes("detect-traps"));
  assert.ok(!knownSpellIds(s).includes("phase-door"));
  assert.ok(!talentOffer(s).includes("wayfinding"));
});

test("picks bank even if every remaining tree requires more base Spirit", () => {
  const s = hero(1, TALENT_CAPACITY * 3 + 6);
  s.hero.attributes = {spirit:0};
  for (const id of Object.keys(TALENT_TREES)) s.hero.talents.ranks[id] = 5;
  s.hero.talents.ranks.warding = 4;
  assert.deepEqual(talentOffer(s), []);
  assert.equal(availableTalents(s), 1);
  assert.equal(s.hero.progression.points, 0);
  s.hero.attributes.spirit = 12;
  assert.deepEqual(talentOffer(s), ["warding"]);
  assert.ok(chooseTalent(s, "warding", TALENT_CAPACITY * 3).ok);
  assert.equal(s.hero.progression.points, 2);
  assert.equal(chooseTalent(s, "warding", TALENT_CAPACITY * 3).ok, false);
  assert.equal(s.hero.progression.points, 2);
});

test("a completed tree applies permanent powers alongside gear and mastery gives a final reward", () => {
  const s = hero(96, TALENT_CAPACITY * 3);
  s.hero.attributes = {spirit:12};
  const before = buildStats(s);
  while (availableTalents(s)) {
    const cards = talentOffer(s);
    assert.equal(new Set(cards).size, cards.length);
    assert.ok(chooseTalent(s, cards[0], nextTalentLevel(s)).ok);
  }
  for (const id of Object.keys(TALENT_TREES)) assert.equal(talentRank(s,id), 5);
  const after = buildStats(s);
  for (const ability of ["cleave","chain"]) assert.ok(after.abilities.includes(ability));
  for (const key of ["damage","life","block","leech","fortune"]) assert.ok(after[key] > before[key]);
  assert.equal(s.hero.maxHp, s.hero.naturalHp + after.life);
  assert.deepEqual(talentOffer(s), []);
  const beforeMilestone = TALENT_CAPACITY * 3 + 2;
  Object.assign(s.hero.progression, {level:beforeMilestone, xp:xpNeeded(beforeMilestone) - 4});
  awardExperience(s,{kind:"rat"},[]);
  assert.equal(s.hero.progression.points, 2);
});
