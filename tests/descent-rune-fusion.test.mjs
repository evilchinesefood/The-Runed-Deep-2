import { townDoors } from "../src/descent/town-layout.js";
import test from "node:test";
import assert from "node:assert/strict";
import { workGear } from "../src/descent/blacksmith.js";
import { createGame, equipStored, salvageStored } from "../src/descent/game.js";
import { equipmentComparison } from "../src/descent/gear.js";
import { itemDetails, RUNES, SOCKET_RUNES } from "../src/descent/loot-rules.js";

function campaign() {
  const s = createGame(260);
  Object.assign(s.hero, townDoors.R);
  s.gold = 12;
  s.ordinary = 2;
  return s;
}

test("fusion consumes exactly two loose matching rank I runes, uses no other supplies and survives reload", () => {
  let s = campaign();
  const locked = {id:"sealed",name:"Sealed Band",slot:"ring",locked:true,rune:"shard"};
  s.pack = [locked, {id:"found",name:"Found blade",base:5,rune:"shard"}];
  const work = (action, choice) => workGear(s, "weapon", action, choice);
  assert.ok(work("craft","shard").ok);
  assert.equal(work("fuse","shard").ok,false);
  assert.equal(work("recover-rune","sealed").ok,false);
  assert.ok(work("recover-rune","found").ok);
  assert.equal(work("recover-rune","found").ok,false);
  assert.deepEqual(s.runes,{shard:2});
  assert.ok(work("fuse","shard").ok);
  assert.equal(work("fuse","shard").ok,false);
  assert.equal(work("fuse","shard-2").ok,false);
  assert.equal(work("craft","shard-2").ok,false);
  assert.deepEqual(s.runes,{shard:0,"shard-2":1});
  assert.ok(work("socket","shard-2").ok);
  s = JSON.parse(JSON.stringify(s));
  const originalId = s.weapon.id;
  assert.ok(equipStored(s,"found").ok);
  assert.ok(work("recover-rune",originalId).ok);
  assert.ok(work("socket","shard-2").ok);
  assert.ok(equipStored(s,originalId).ok);
  assert.ok(salvageStored(s,"found").ok);
  assert.equal(s.runes["shard-2"],1);
  assert.deepEqual(s.pack.find(i => i.id === "sealed"),locked);
  assert.equal(s.gold,0);
  assert.equal(s.ordinary,2); // Only salvage changed the empty scrap supply.
});

test("every fused rune has a stronger effective loadout and reports its rank in item details", () => {
  for (const id of Object.keys(RUNES)) {
    const s = campaign();
    s.weapon.rune = id;
    s.runes = {[id]:2};
    assert.ok(workGear(s,"weapon","fuse",id).ok);
    assert.equal(s.runes[id],0);
    const candidate = {...s.weapon,id:"stronger",rune:id+"-2"};
    assert.equal(equipmentComparison(s,candidate).kind,"upgrade",id);
    assert.ok(itemDetails(candidate).find(([label,text]) => label === "Socket" && text.includes(SOCKET_RUNES[candidate.rune].name)));
    assert.deepEqual([s.gold,s.ordinary],[12,2]);
  }
});

test("a fully sealed loadout can fuse loose runes and its sockets stay sealed", () => {
  const s = campaign();
  s.weapon.locked = true;
  s.weapon.rune = "iron";
  s.torso.locked = true;
  s.runes = {iron:2};
  assert.ok(workGear(s,"weapon","fuse","iron").ok);
  assert.equal(workGear(s,"weapon","recover-rune",s.weapon.id).ok,false);
  assert.equal(workGear(s,"weapon","socket","iron-2").ok,false);
  assert.equal(workGear(s,"weapon","socket",null).ok,false);
  assert.equal(s.weapon.rune,"iron");
  assert.deepEqual(s.runes,{iron:0,"iron-2":1});
});
