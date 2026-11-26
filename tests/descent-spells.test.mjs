import assert from "node:assert/strict";
import test from "node:test";
import { attack, castSpell, createGame, sightRadius, step, visibleAt } from "../src/descent/game.js";
import { surveyFloor } from "../src/descent/explored-map.js";
import { mapSignals } from "../src/descent/mine-survey.js";
import { SPELLS } from "../src/descent/spells.js";
import { SPELL_PATHS } from "../src/descent/spell-paths.js";

function arena(ranks = {}) {
  const s = createGame(153);
  s.area = "mine";
  Object.assign(s.hero, {x:2, y:2, hp:70, maxHp:80, mp:90, maxMp:90,
    starterSpell:"shield", talents:{seed:8, ranks}, attributes:{spirit:5}});
  Object.assign(s.mine, {map:["###############", "#.............#", "#.............#", "#.............#", "###############"],
    traps:[], caches:[], drops:[], enemies:[]});
  return s;
}

function spawn(s, id, x, y, hp = 90) {
  const enemy = {id, x, y, hp, maxHp:hp, kind:"kobold", name:"Kobold"};
  s.mine.enemies.push(enemy);
  return enemy;
}

test("all 24 retained original spells cast through the spell paths and commit exactly one action", () => {
  assert.equal(Object.keys(SPELLS).length, 24);
  for (const spell of Object.values(SPELLS)) {
    const s = arena(Object.fromEntries(Object.entries(SPELL_PATHS).map(([id, tree]) => [id, tree.ranks.length])));
    const enemy = spawn(s, "keeper", 5, 2);
    const target = spell.id === "phase-door" ? {x:4,y:3} : {x:enemy.x,y:enemy.y};
    const outcome = castSpell(s, spell.id, target);
    assert.equal(outcome.ok, true, spell.name + ": " + outcome.message);
    assert.equal(s.turn, 1, spell.name);
    assert.equal(s.hero.mp, 90 - spell.cost, spell.name);
    assert.equal(outcome.events[0].spellId, spell.id);
  }
});

test("earned elemental spells require a valid visible target and affordable mana; failed aiming is free", () => {
  const s = arena({elements:1});
  const distant = spawn(s, "hidden", 9, 2);
  const near = spawn(s, "near", 4, 2);
  for (const [id, tile] of [["lightning-bolt", near], ["magic-arrow", distant], ["cold-bolt", {x:4,y:1}], ["cold-bolt", {x:1.5,y:1}]]) {
    const before = structuredClone(s);
    assert.equal(castSpell(s,id,tile).ok,false);
    assert.deepEqual(s,before);
  }
  s.hero.mp = 1;
  assert.equal(castSpell(s,"cold-bolt",near).ok,false);
  assert.equal(s.turn,0);
  const outcome = castSpell(s,"magic-arrow",near);
  assert.ok(outcome.ok);
  assert.equal(near.hp,80);
  assert.equal(s.hero.mp,0);
  assert.equal(s.turn,1);
});

test("a spell can freeze and shatter a kill, award XP and loot, and leave nearby foes frozen", () => {
  const s = arena({elements:3});
  s.weapon = {...s.weapon, rune:"shard"};
  const direct = spawn(s,"direct",4,2,3);
  const splash = spawn(s,"splash",4,3);
  const outside = spawn(s,"outside",7,2);
  const {events} = castSpell(s,"cold-ball",direct);
  assert.equal(s.kills,1);
  for (const type of ["xp","drop","shatter","freeze"]) assert.ok(events.some(e => e.type === type),type);
  assert.ok(events.some(e => e.kind === "cold" && e.target === splash.id && e.amount === 9));
  assert.equal(splash.chilled,true);
  assert.equal(outside.hp,90);
});

test("lightning arcs once while an empty ground-targeted blast deals half damage around its center", () => {
  const s = arena({elements:4});
  const a = spawn(s,"a",5,2), b = spawn(s,"b",5,3), c = spawn(s,"c",6,3);
  const hits = castSpell(s,"lightning-bolt",a).events.filter(e => e.type === "hit");
  assert.deepEqual(hits.map(e => [e.target,e.amount]),[["a",16],["b",8]]);
  assert.equal(c.hp,90);
  const result = castSpell(s,"fire-ball",{x:3,y:3});
  assert.ok(result.events.some(e => e.target === a.id && e.amount === 14));
  assert.equal(b.hp,68);
});

test("sleep breaks on a hit, slow alternates and Time Stop survives reload and expires on schedule", () => {
  const s = arena({dominion:5});
  const foe = spawn(s,"enemy",3,2);
  assert.ok(castSpell(s,"sleep-monster",foe).events.some(e => e.type === "spell-hold"));
  assert.ok(attack(s,foe.id).events.some(e => e.type === "hit" && e.target === "hero"));
  const slow = castSpell(s,"slow-monster",foe);
  assert.ok(slow.events.some(e => e.spellId === "slow-monster" && e.type === "spell-hold"));
  assert.ok(attack(s,foe.id).events.some(e => e.type === "hit" && e.target === "hero"));
  const stopped = castSpell(s,"time-stop");
  assert.ok(stopped.events.some(e => e.type === "spell-hold" && e.spellId === "time-stop"));
  const loaded = JSON.parse(JSON.stringify(s));
  const hp = loaded.hero.hp;
  for (let i = 0; i < 2; i++) {
    assert.ok(attack(loaded,foe.id).events.some(e => e.type === "spell-hold" && e.spellId === "time-stop"));
    assert.equal(loaded.hero.hp,hp);
  }
  assert.ok(attack(loaded,foe.id).events.some(e => e.type === "hit" && e.target === "hero"));
});

test("shield reduces blows, levitation leaves traps armed, and healing caps at missing Life", () => {
  const s = arena({warding:5});
  spawn(s,"enemy",3,2);
  assert.ok(castSpell(s,"shield").events.some(e => e.type === "hit" && e.amount === 1));
  s.mine.enemies = [];
  const trap = {x:3,y:2,kind:"tripwire",spent:false};
  s.mine.traps.push(trap);
  assert.ok(castSpell(s,"levitation").ok);
  const hp = s.hero.hp;
  assert.ok(step(s,3,2).ok);
  assert.equal(s.hero.hp,hp);
  assert.equal(trap.spent,false);
  assert.ok(castSpell(s,"healing").ok);
  assert.equal(s.hero.hp, s.hero.maxHp);
  const turn = s.turn;
  assert.equal(castSpell(s,"heal-major-wounds").ok,false);
  assert.equal(s.turn,turn);
});

test("divination charts through walls, marks distant objects, obstacles and last known foes without exposing routes", () => {
  const s = arena({wayfinding:5,dominion:1});
  s.mine.map[2] = "#..+..........#";
  const foe = spawn(s,"guard",11,2);
  const trap = {x:6,y:2,kind:"tripwire",spent:false};
  s.mine.traps = [trap];
  s.mine.drops = [{id:"axe", x:8, y:3, item:{name:"Axe"}}];
  s.mine.caches = [{id:"c1", x:12, y:2, kind:"strongbox"}];
  assert.ok(castSpell(s,"detect-monsters").ok);
  assert.ok(castSpell(s,"detect-objects").ok);
  assert.ok(castSpell(s,"detect-traps").ok);
  assert.equal(s.mine.drops[0].detected,true);
  assert.equal(trap.seen,true);
  assert.deepEqual(mapSignals(s.mine).map(m => m.kind),["foe","trap","cache"]);
  assert.equal(s.mine.survey,undefined);
  assert.equal(visibleAt(s,4,2),false);
  castSpell(s,"clairvoyance");
  assert.equal(s.mine.survey[2][4],".");
  assert.equal(s.mine.survey[2][11],undefined);
  foe.x = 12;
  surveyFloor(s);
  assert.equal(s.mine.sensedFoes[0].x,11);
});

test("light reveals distant tiles and remains valid when aiming on its last turn; blinks use clear landings", () => {
  const s = arena({wayfinding:5,elements:3});
  const enemy = spawn(s,"far",10,2);
  const second = spawn(s,"arc-target",10,3);
  assert.equal(visibleAt(s,enemy.x,enemy.y),false);
  castSpell(s,"light");
  assert.equal(sightRadius(s),8);
  surveyFloor(s);
  assert.equal(s.mine.survey[2][10],".");
  s.turn = s.hero.spellEffects.light - 1;
  enemy.x = 10;
  const {events} = castSpell(s,"lightning-bolt",enemy);
  assert.deepEqual(events.filter(e => e.type === "hit").map(e => e.target), [enemy.id, second.id]);
  assert.equal(sightRadius(s),5);
  s.mine.traps.push({x:4,y:2});
  const turn = s.turn;
  assert.equal(castSpell(s,"phase-door",{x:4,y:2}).ok,false);
  assert.equal(s.turn,turn);
  assert.ok(castSpell(s,"phase-door",{x:4,y:3}).ok);
  assert.deepEqual([s.hero.x,s.hero.y],[4,3]);
  assert.ok(castSpell(s,"teleport").ok);
  assert.notDeepEqual([s.hero.x,s.hero.y],[4,3]);
});
