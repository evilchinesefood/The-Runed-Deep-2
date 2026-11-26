import test from "node:test";
import assert from "node:assert/strict";
import { attack, createGame, step } from "../src/descent/game.js";
import { buildStats } from "../src/descent/gear.js";
import { awardExperience, confirmCreation, ensureProgression, spendPoint, startingAttributes } from "../src/descent/progression.js";

test("creation reallocates all 25 permanent points, validates before mutation and commits once", () => {
  const s = createGame(4);
  const draft = startingAttributes();
  assert.deepEqual(Object.values(draft), [5,5,5,5]);
  for (const bad of [draft, {...draft,might:11,spirit:-1}, {...draft,might:10.5}])
    assert.equal(confirmCreation(s, bad).ok, false);
  assert.ok(ensureProgression(s).creating);
  assert.ok(confirmCreation(s, {...draft,might:15,spirit:0}).ok);
  assert.equal(s.hero.attributes.spirit,0);
  assert.equal(buildStats(s).damage,18);
  assert.equal(s.hero.maxHp,39);
  assert.equal(s.hero.hp,39);
  assert.equal(confirmCreation(s, {...draft,might:10}).ok,false);
});

test("a chain kill earns XP for each victim, survives death, and points spend once across reloads", () => {
  const s = createGame(37);
  confirmCreation(s, {...startingAttributes(),might:10});
  s.area = "mine";
  s.mine.map = ["######","#....#","#....#","######"];
  s.mine.caches = []; // These two ordinary targets do not guard a generated strongbox.
  Object.assign(s.hero,{x:1,y:1});
  s.weapon.effect = "Chain Lightning";
  s.mine.enemies = [2,3].map(x => ({id:"foe-"+x,name:"Kobold",kind:"kobold",x,y:1,hp:1,maxHp:1}));
  const { events } = attack(s,"foe-2");
  assert.equal(events.filter(e=>e.type === "xp").length,2);
  assert.deepEqual(ensureProgression(s), {creating:false,xp:0,level:2,points:1});
  s.hero.hp=1;
  s.mine.traps=[{x:2,y:1,kind:"tripwire",spent:false}];
  step(s,2,1);
  assert.equal(s.area,"town");
  const resumed = structuredClone(s);
  assert.equal(spendPoint(resumed,"typo").ok,false);
  assert.ok(spendPoint(resumed,"might").ok);
  assert.equal(buildStats(resumed).damage,14);
  assert.equal(spendPoint(resumed,"might").ok,false);
});

test("existing heroes keep prior stats and can bank multiple points with XP overflow", () => {
  const s=createGame(15);
  delete s.hero.progression;
  const before=buildStats(s);
  assert.equal(ensureProgression(s).creating,false);
  assert.deepEqual(buildStats(s),before);
  s.floor=40;
  awardExperience(s,{kind:"rat"},[]);
  assert.deepEqual(s.hero.progression,{creating:false,xp:11,level:3,points:2});
});
