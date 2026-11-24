import assert from "node:assert/strict";
import test from "node:test";
import { attack, castSpell, createGame, heal, step } from "../src/descent/game.js";
import { ENEMY_ROSTERS } from "../src/descent/enemy-catalog.js";
import { rollStrongboxGear } from "../src/descent/gear-catalog.js";
import { roll } from "../src/descent/random.js";

function arena(role, enemyX = 3, enemyY = 3) {
  const s = createGame(751);
  const def = ENEMY_ROSTERS.winch[role];
  const enemy = {id:"foe-2", kind:def.id, name:def.name, x:enemyX, y:enemyY, hp:60, maxHp:60};
  s.area = "mine";
  s.mine = {
    style:"winch", map:["###########", ...Array(6).fill("#.........#"), "###########"],
    enemies:[enemy], caches:[], traps:[], drops:[],
  };
  Object.assign(s.hero, {x:4, y:3, hp:100, maxHp:500, mp:100, maxMp:100});
  return s;
}
function warning(s) {
  const {events} = heal(s);
  const warning = events.find(e => e.type === "windup");
  assert.ok(warning);
  assert.ok(!events.some(e => e.type === "hit"));
  assert.deepEqual(warning.aim, {x:s.hero.x,y:s.hero.y});
  assert.deepEqual(warning.tiles, s.mine.enemies[0].intent.tiles);
  return warning;
}

test("six signatures show a full decision, resolve the saved cells, and can each be dodged", () => {
  const dodge = {slinger:[4,4], keeper:[3,4], lancer:[4,4], bombardier:[5,4], charger:[4,4], chanter:[4,4]};
  for (const [role, [x,y]] of Object.entries(dodge)) {
    const s = arena(role);
    const windup = warning(s);
    assert.equal(windup.attack,role);
    const loaded = JSON.parse(JSON.stringify(s));
    const {events} = step(loaded,x,y);
    const impact = events.find(e => e.type === "release");
    assert.equal(impact.hit,false,role);
    assert.deepEqual(impact.tiles,windup.tiles);
    assert.ok(!events.some(e => e.type === "hit"),role);
    if (role === "charger") assert.equal(loaded.mine.enemies[0].x,6);
    const stay = heal(s).events;
    assert.ok(stay.some(e => e.type === "release" && e.hit),role);
    assert.ok(stay.some(e => e.type === "hit" && e.amount === ENEMY_ROSTERS.winch[role].damage),role);
    if (["keeper","charger","bombardier"].includes(role)) {
      assert.ok(!heal(s).events.some(e => ["windup","hit","release","move"].includes(e.type)));
    }
  }
});

test("the committed target cannot follow the hero through fog or a doorway", () => {
  const s = arena("slinger",2,2);
  s.mine.map = ["#########", "#...#...#", "#.......#", "#...#...#", "#...#...#", "#########"];
  Object.assign(s.hero,{x:5,y:2});
  warning(s);
  const hidden = step(s,5,3);
  assert.ok(hidden.ok);
  assert.ok(!s.mine.enemies[0].intent);
  assert.ok(!hidden.events.some(e => e.type === "release" || e.type === "hit"));
  const exposed = step(s,5,2);
  assert.ok(exposed.events.some(e => e.type === "windup"));
  assert.ok(!exposed.events.some(e => e.type === "release" || e.type === "hit"));
});

test("control spells interrupt committed attacks and polymorph clears the old moveset", () => {
  for (const spell of ["cold-bolt", "sleep-monster", "time-stop", "transmogrify-monster"]) {
    const s = arena("slinger",2,3);
    s.hero.talents = {ranks:{elements:1,dominion:5}};
    warning(s);
    const enemy = s.mine.enemies[0];
    const outcome = castSpell(s,spell,enemy);
    assert.ok(outcome.ok);
    assert.ok(!outcome.events.some(e => e.type === "release" || e.type === "hit" && e.target === "hero"),spell);
    assert.equal(enemy.intent,undefined,spell);
    if (spell === "transmogrify-monster") assert.equal(enemy.kind,"rat");
  }
  const slowed = arena("keeper");
  slowed.hero.talents = {ranks:{dominion:2}};
  const promised = warning(slowed).tiles;
  assert.ok(castSpell(slowed,"slow-monster",slowed.mine.enemies[0]).ok);
  assert.deepEqual(slowed.mine.enemies[0].intent.tiles,promised);
  assert.ok(heal(slowed).events.some(e => e.type === "release"));
});

test("walls clip the thrust and a charge cannot move through another body", () => {
  const s = arena("lancer");
  s.mine.map[3] = "#....#....#";
  assert.deepEqual(warning(s).tiles,[{x:4,y:3}]);
  const c = arena("charger");
  warning(c);
  c.mine.enemies.push({id:"blocker",kind:"rat",name:"Rat",x:5,y:3,hp:20,maxHp:20});
  const action = step(c,4,4);
  assert.ok(action.events.some(e => e.type === "release" && !e.hit));
  assert.deepEqual([c.mine.enemies[0].x,c.mine.enemies[0].y],[4,3]);
});

test("a rush crosses a marked stair and can strike the hero on or beyond its landing", () => {
  for (const x of [4, 5]) {
    const s = arena("charger");
    s.mine.map[3] = "#...>.....#";
    s.hero.x = x;
    warning(s);
    const hit = heal(s);
    assert.ok(hit.events.some(e => e.type === "release" && e.hit));
    assert.notEqual(s.mine.enemies[0].x, 4);
  }
});

test("earning the key persists, pays once, and the claimed rare gear survives death", () => {
  const s = arena("keeper");
  const box = {kind:"strongbox", guardId:"foe-2", x:5,y:3, claimed:false};
  s.mine.caches.push(box);
  assert.equal(step(s,5,3).ok,false);
  s.mine.enemies[0].hp = 1;
  const kill = attack(s,"foe-2");
  assert.match(kill.message,/Strongbox unlocked/);
  assert.ok(kill.events.some(e => e.type === "key" && e.x === 5 && e.y === 3));
  assert.ok(kill.events.some(e => e.type === "xp" && e.amount === 12));
  const loaded = JSON.parse(JSON.stringify(s));
  assert.equal(loaded.mine.caches[0].unlocked,true);
  const open = step(loaded,5,3);
  assert.ok(open.events.some(e => e.type === "cache" && e.gold === 16));
  const item = loaded.mine.drops.find(d => d.id.startsWith("strongbox-")).item;
  step(loaded,4,3);
  step(loaded,5,3);
  assert.equal(loaded.gold,16);
  loaded.hero.hp = 1;
  loaded.mine.enemies.push({id:"ambush",name:"Rat",kind:"rat",x:4,y:3,hp:100,maxHp:100});
  assert.ok(attack(loaded,"ambush").events.some(e => e.type === "death"));
  assert.equal(loaded.area,"town");
  assert.equal(loaded.pack.filter(gear => gear.id === item.id).length,1);
});

test("both strongbox roll branches produce rare or named gear with distinct affixes", () => {
  const rng = {rng:17};
  const rarities = new Set();
  for (let i = 0; i < 200; i++) {
    const item = rollStrongboxGear({floor:1,mine:{style:"winch"}},"test",n => roll(rng,n));
    rarities.add(item.rarity);
    assert.ok(["rare","set","unique"].includes(item.rarity));
    assert.ok(new Set(item.affixes.map(a => a.id)).size >= 2);
  }
  assert.deepEqual(rarities,new Set(["rare","set","unique"]));
});
