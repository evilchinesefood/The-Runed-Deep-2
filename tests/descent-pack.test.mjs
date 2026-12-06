import assert from "node:assert/strict";
import test from "node:test";
import { compareGear, itemStat, nextLoot, packItems } from "../src/descent/pack.js";

const pick = { id: "pick", style: "copper-kit", base: 5, effect: "Chain Lightning" };
const coat = { id: "coat", slot: "torso", armor: 1, armorBonus: 1 };
const maul = { id: "maul", base: 8 };
const state = { weapon: pick, torso: coat };

test("one comparison includes weapon damage, total armor and both effect directions", () => {
  assert.deepEqual(compareGear(state, maul), [
    ["Damage", "5 → 8 (+3)"], ["Total armor", "3 → 2 (−1)"], ["Lose effect", "Chain Lightning"],
  ]);
  assert.deepEqual(compareGear({ ...state, weapon: maul }, pick).at(-1), ["Gain effect", "Chain Lightning"]);
  assert.deepEqual(compareGear(state, {id:"plate",slot:"torso",armor:4})[0], ["Total armor", "3 → 5 (+2)"]);
});
test("pack views recognize the current outing and persist favorites after serialization", () => {
  const save = { pack: [maul,{...coat, favorite:true},pick], area:"mine", haul:{itemIds:["pick","maul"]}, lastHaul:{itemIds:["coat"]} };
  assert.deepEqual(packItems(save, "All").map(it=>it.id), ["maul","pick","coat"]);
  assert.deepEqual(packItems(save, "Since town"), [maul,pick]);
  const town = JSON.parse(JSON.stringify({...save,area:"town"}));
  assert.deepEqual(packItems(town, "Starred"), packItems(town, "Since town"));
});
test("the next guaranteed find rolls over from weapon to armor at five kills", () => {
  assert.match(nextLoot(0), /Copper/);
  assert.equal(nextLoot(4), "1 kill to guaranteed weapon");
  assert.equal(nextLoot(5), "5 kills to guaranteed armor");
  assert.equal(nextLoot(10), "5 kills to guaranteed weapon");
});

test("headline armor includes the Hardened affix and every paid upgrade exactly once", () => {
  const torc = {id:"torc",slot:"neck",style:"amber-torque",armor:6,affixes:[{id:"armored",value:5}]};
  assert.equal(itemStat(torc), "11 armor · 6 base + 5 affix");
  assert.deepEqual(compareGear({},torc).find(([label])=>label==="Total armor"),["Total armor","0 → 11 (+11)"]);
  assert.equal(itemStat({...torc,armorBonus:2,enchantment:3}), "16 armor · 6 base + 2 forge + 3 enchant + 5 affix");
  assert.equal(itemStat({...torc,affixes:[]}), "6 armor");
});
