import test from "node:test";
import assert from "node:assert/strict";
import { createGame, step } from "../src/descent/game.js";
import { confirmCreation } from "../src/descent/progression.js";
import { retrainAttributes, retrainingQuote } from "../src/descent/retraining.js";
import { knownSpellIds } from "../src/descent/spell-learning.js";
import { talentOffer } from "../src/descent/talents.js";

function guest() {
  const s = createGame(41);
  assert.ok(confirmCreation(s, {might:3, finesse:3, vitality:7, spirit:12}).ok);
  Object.assign(s.hero, {x:4, y:8});
  assert.equal(step(s, 4, 7).interaction, "inn");
  Object.assign(s.hero.progression, {level:12, points:3, xp:7});
  return s;
}

test("Stag preview and invalid or unchanged allocations preserve the free visit and the whole save", () => {
  const s = guest();
  const before = structuredClone(s);
  const q = retrainingQuote(s);
  for (const draft of [q.attributes, { ...q.attributes, spirit:-1 }, { ...q.attributes, luck:4 },
                       { ...q.attributes, finesse:3.5, might:2.5 }, { ...q.attributes, might:7 }, {}]) {
    assert.equal(retrainAttributes(s, draft, q).ok, false);
  }
  assert.deepEqual(s, before);
  const draft = {...q.attributes, spirit:7, vitality:12};
  for (const spot of [{area:"mine",x:4,y:7}, {area:"town",x:4,y:8}]) {
    s.area = spot.area;
    Object.assign(s.hero, {x:spot.x, y:spot.y});
    const untouched = structuredClone(s);
    assert.equal(retrainAttributes(s,draft,q).ok,false);
    assert.deepEqual(s,untouched);
  }
});

test("retraining moves permanent attributes, retains known spells, and checks future ranks against new Spirit", () => {
  const s = guest();
  s.hero.talents.ranks.elements = 2;
  const spells = knownSpellIds(s);
  assert.ok(talentOffer(s).includes("elements"));
  const q = retrainingQuote(s);
  const draft = {...q.attributes, might:17, vitality:5, spirit:0};
  const before = structuredClone(s);
  assert.ok(retrainAttributes(s,draft,q).ok);
  assert.equal(s.gold, before.gold);
  assert.equal(s.hero.progression.retrains,1);
  assert.equal(s.hero.progression.points,3);
  assert.equal(s.hero.progression.xp,7);
  assert.deepEqual(s.hero.talents,before.hero.talents);
  assert.deepEqual(knownSpellIds(s),spells);
  assert.equal(talentOffer(s).includes("elements"),false);
  assert.deepEqual(s.weapon,before.weapon);
  assert.equal(s.hero.mp,s.hero.maxMp);
  assert.ok(s.hero.maxMp < before.hero.maxMp);
  assert.equal(s.hero.hp,s.hero.maxHp);
  assert.ok(s.hero.maxHp < before.hero.maxHp);
  const after = structuredClone(s);
  assert.equal(retrainAttributes(s,before.hero.attributes,q).ok,false);
  assert.deepEqual(s,after);
  s.gold = 4*s.hero.progression.level;
  const repeat = retrainingQuote(s);
  assert.equal(repeat.gold,48);
  s.hero.progression.level++;
  assert.equal(retrainAttributes(s,before.hero.attributes,repeat).ok,false);
  const higher = retrainingQuote(s);
  assert.equal(higher.gold,52);
  assert.equal(retrainAttributes(s,before.hero.attributes,higher).ok,false);
  s.gold = higher.gold;
  const life = s.hero.hp, mana = s.hero.mp;
  assert.ok(retrainAttributes(s,before.hero.attributes,higher).ok);
  assert.equal(s.gold,0);
  assert.equal(s.hero.hp,life);
  assert.equal(s.hero.mp,mana);
  assert.equal(s.hero.progression.retrains,2);
  assert.deepEqual(retrainingQuote(JSON.parse(JSON.stringify(s))),retrainingQuote(s));
});

test("legacy heroes can redistribute their own invested points and keep banked points through death and reload", () => {
  const s=guest();
  s.hero.attributes = {vitality:3};
  const q = retrainingQuote(s);
  assert.equal(q.budget,3);
  const draft = {...q.attributes, vitality:1, might:2};
  assert.ok(retrainAttributes(s,draft,q).ok);
  s.area = "mine";
  Object.assign(s.hero,{x:1,y:1,hp:1});
  s.mine.map=["####","#..#","####"]; s.mine.enemies=[];
  s.mine.traps=[{x:2,y:1,kind:"tripwire",spent:false}];
  step(s,2,1);
  assert.equal(s.area,"town");
  const resumed=JSON.parse(JSON.stringify(s));
  assert.deepEqual(resumed.hero.attributes,draft);
  assert.equal(resumed.hero.progression.points,3);
  assert.equal(retrainingQuote(resumed).gold,48);
});
