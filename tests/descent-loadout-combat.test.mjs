import test from "node:test";
import assert from "node:assert/strict";
import {
  attack, canAttack, createGame, equipDrop, equipStored, salvageStored, unequipStored,
} from "../src/descent/game.js";
import { syncVitals } from "../src/descent/hero-vitals.js";

const bow = {id:"bow", name:"Shaft Bow", slot:"weapon", style:"shaft-bow", base:6};
const shield = {id:"shield", name:"Iron Buckler", slot:"offhand", style:"iron-buckler", armor:2};
function arena() {
  const state = createGame(90);
  state.area = "mine";
  Object.assign(state.hero, {x:1, y:2});
  Object.assign(state.mine, {
    map:["########", "#......#", "#......#", "#......#", "########"], enemies:[], drops:[],
  });
  return state;
}
function rat(state, id, x, y, hp=30) {
  const enemy = {id, x, y, name:"Giant Rat", kind:"rat", hp, maxHp:hp};
  state.mine.enemies.push(enemy);
  return enemy;
}

test("bow, socket and unique share one aimed turn; a closed door blocks the shot", () => {
  const s = arena();
  s.weapon = {...bow, unique:"winter", rune:"storm"};
  const a = rat(s, "a", 5, 2), b = rat(s, "b", 5, 3);
  s.mine.map[2] = "#..+...#";
  assert.equal(attack(s,a.id).ok,false);
  assert.equal(s.turn,0);
  s.mine.map[2] = "#......#";
  assert.ok(canAttack(s,a));
  const hit = attack(s,a.id);
  assert.ok(hit.events.some(e=>e.kind === "lightning" && e.target === b.id));
  assert.ok(hit.events.some(e=>e.type === "freeze" && e.target === a.id));
  assert.equal(a.x,5);
  assert.ok(a.hp < 30 && b.hp < 30);
  assert.equal(s.hero.x,1);
  assert.equal(s.turn,1);
});

test("equipping a bow stows the shield and rejected ground equip preserves the drop", () => {
  const s = arena();
  s.offhand = shield;
  s.pack = [bow];
  assert.ok(equipStored(s,bow.id).ok);
  assert.ok(!s.offhand);
  assert.ok(s.pack.includes(shield));
  const drop = {id:"drop",x:1,y:2,item:{...shield,id:"drop"}};
  s.mine.drops = [drop];
  assert.equal(equipDrop(s,drop.id).ok,false);
  assert.equal(s.mine.drops[0],drop);
  assert.equal(equipStored(s,shield.id).ok,false);
  assert.ok(s.pack.includes(shield));
});

test("gear capacity bonuses are idempotent through reload and cannot heal by swapping", () => {
  const s = arena();
  const ring = {id:"ring",name:"Hearty Band",slot:"ring",style:"iron-band",affixes:[{id:"hearty", value:3}]};
  s.pack.push(ring);
  s.hero.hp = 17;
  assert.ok(equipStored(s,"ring","ring2").ok);
  assert.equal(s.hero.maxHp,33);
  assert.equal(s.hero.hp,17);
  const copy = JSON.parse(JSON.stringify(s));
  syncVitals(copy);
  assert.equal(copy.hero.maxHp,33);
  assert.ok(unequipStored(copy,"ring2").ok);
  assert.equal(copy.hero.maxHp,24);
  assert.equal(copy.hero.hp,17);
});

test("salvage preserves favorites and sealed items, and recovers an unlocked rune once", () => {
  const s = arena();
  s.area = "town";
  s.pack = [{...bow,rune:"storm",favorite:true}];
  assert.equal(salvageStored(s,"bow").ok,false);
  s.pack[0].favorite = false;
  s.pack[0].locked = true;
  assert.equal(salvageStored(s,"bow").ok,false);
  s.pack[0].locked = false;
  assert.ok(salvageStored(s,"bow").ok);
  assert.equal(salvageStored(s,"bow").ok,false);
  assert.equal(s.runes.storm,1);
  assert.equal(s.ordinary,2);
});

test("frozen kills from a weapon unleash shards, arc lightning, and pay out once per enemy", () => {
  const s = arena();
  s.weapon = {...bow, base:8, rune:"rime", effect:"Chain Lightning"};
  s.ring1 = {id:"ring", slot:"ring", unique:"hailstone"};
  s.neck = {id:"torc", slot:"neck", unique:"stormglass"};
  const source = rat(s, "source", 2, 2, 2);
  rat(s, "shard-target", 3, 2, 4);
  rat(s, "arc-target", 5, 2, 2);
  s.mine.map = s.mine.map.map(row => row.slice(0,-1) + row.at(-2) + "#");
  const far = rat(s, "out-of-view", 7, 2, 40);
  const {events} = attack(s,source.id);
  assert.equal(s.turn,1);
  assert.equal(s.kills,3);
  assert.deepEqual(events.filter(e=>e.type === "kill").map(e=>e.target), ["source","shard-target","arc-target"]);
  assert.deepEqual(events.filter(e=>e.type === "shatter").map(e=>e.target), ["source","arc-target"]);
  assert.deepEqual(events.filter(e=>e.type === "hit").map(e=>[e.kind,e.amount,e.via]), [
    ["weapon",8,undefined],["shard",4,undefined],["lightning",2,"shatter"],
  ]);
  assert.ok(events.some(e=>e.type === "chill" && e.via === "conduit" && e.target === "arc-target"));
  assert.equal(far.hp,40);
  assert.deepEqual(s.mine.enemies,[far]);
});

test("ice remains shatterable after a skipped action, persists on reload and expires after the next action", () => {
  const s = arena();
  s.weapon = {...bow, rune:"rime"};
  s.ring1 = {id:"ring",slot:"ring", rune:"shard"};
  const source = rat(s,"source",3,2,11);
  attack(s,source.id);
  assert.equal(source.chilled,true);
  assert.ok(!source.frozen);
  const loaded = JSON.parse(JSON.stringify(s));
  delete loaded.weapon.rune;
  const thawed = structuredClone(loaded);
  const next = attack(loaded,source.id);
  assert.ok(next.events.some(e=>e.type === "shatter"));
  rat(thawed,"decoy",4,2,99);
  attack(thawed,"decoy");
  assert.ok(!thawed.mine.enemies[0].chilled);
  assert.ok(!attack(thawed,source.id).events.some(e=>e.type === "shatter"));
});

test("Conduit needs a lightning hit; Shatter needs a frozen victim and never arcs without Chain Lightning", () => {
  const s = arena();
  s.weapon = {...bow, base:8};
  s.neck = {id:"stormglass", slot:"neck", unique:"stormglass"};
  s.ring1 = {id:"hail", slot:"ring", rune:"shard"};
  const victim = rat(s,"warm",2,2,1);
  const bystander = rat(s,"other",3,2,25);
  const first = attack(s,victim.id);
  assert.ok(!first.events.some(e=>["shatter","chill"].includes(e.type)));
  assert.equal(bystander.hp,25);
  s.weapon.rune = "rime";
  const cold = rat(s,"cold",2,3,1);
  const second = attack(s,cold.id);
  assert.ok(second.events.some(e=>e.kind === "shard" && e.target === "other"));
  assert.ok(!second.events.some(e=>e.kind === "lightning"));
});

test("two Shard II hits independently arc, Storm II raises both arcs and Conduit II restores mana", () => {
  function volley(upgraded) {
    const s = arena();
    const rank = upgraded ? "-2" : "";
    s.weapon = {...bow, base:8, unique:"winter", rune:"shard" + rank};
    s.ring1 = {id:"storm", slot:"ring", rune:"storm" + rank};
    s.neck = {id:"conduit", slot:"neck", rune:"conduit" + rank};
    s.hero.mp = 0;
    rat(s,"source",2,2,2);
    rat(s,"near",3,2,60);
    rat(s,"far",5,2,60);
    const {events} = attack(s,"source");
    return {
      shards:events.filter(e => e.kind === "shard").map(e => e.amount),
      arcs:events.filter(e => e.via === "shatter").map(e => e.amount),
      primaryArc:events.find(e => e.kind === "lightning" && !e.via).amount,
      mana:s.hero.mp, kills:s.kills,
    };
  }
  assert.deepEqual(volley(false), {shards:[4], arcs:[2], primaryArc:4, mana:0, kills:1});
  assert.deepEqual(volley(true), {shards:[4,4], arcs:[3,3], primaryArc:6, mana:3, kills:1});
});
