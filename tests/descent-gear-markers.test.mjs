import test from "node:test";
import assert from "node:assert/strict";
import { markers } from "../src/descent/game.js";
import { equipmentComparison } from "../src/descent/gear.js";

const sword = {id:"sword", style:"watch-sword", base:10};
const cloak = {id:"cloak", style:"shaft-cloak", armor:0};

test("only a real gain gets the green arrow, including a first fill with a useful stat or ability", () => {
  const state = {weapon:sword};
  assert.deepEqual(markers(state, cloak), []);
  assert.deepEqual(markers({...state, cloak}, {...cloak,id:"lookalike",name:"Red cloak"}), []);
  assert.deepEqual(markers(state, {...cloak, rune:"iron"}), ["upgrade","rare"]);
  assert.deepEqual(markers(state, {...cloak, rune:"rime"}), ["upgrade","rare"]);
  assert.deepEqual(markers({...state, weapon:{...sword, rune:"rime"}}, {...cloak, rune:"rime"}), ["rare"]);
  assert.deepEqual(markers(state, {...sword,id:"weaker",base:8}), []);
});

test("equipped range, shield, secondary attributes and lost powers can make a higher-base weapon a tradeoff", () => {
  const bow = {id:"bow", style:"shaft-bow", base:12};
  const shield = {id:"shield", style:"iron-buckler", armor:2};
  assert.deepEqual(markers({weapon:sword,offhand:shield}, bow), ["tradeoff","base"]);
  assert.deepEqual(markers({weapon:bow}, {...sword,base:14}), ["tradeoff","base"]);
  assert.equal(equipmentComparison({weapon:bow},shield).kind,"blocked");
  assert.deepEqual(markers({weapon:{...sword,rune:"rime"}}, {...sword,id:"plain",base:12}), ["tradeoff","base"]);
  assert.deepEqual(markers({weapon:sword,torso:{id:"coat",slot:"torso",armor:1,rune:"ember"}},
    {id:"plate",slot:"torso",armor:3}), ["tradeoff"]);
});

test("ring choice and set thresholds change the verdict for the projected loadout", () => {
  const ring = {id:"find",style:"iron-band",armor:2};
  const hero = {weapon:sword, ring1:{...ring,id:"one",armor:1},ring2:{...ring,id:"two",armor:1,rune:"gore"}};
  assert.equal(equipmentComparison(hero,ring,"ring1").kind,"upgrade");
  assert.equal(equipmentComparison(hero,ring,"ring2").kind,"tradeoff");
  const setCloak = {...cloak,set:"stormwatch"};
  assert.deepEqual(markers({weapon:sword},setCloak), ["rare"]);
  assert.deepEqual(markers({weapon:{...sword,set:"stormwatch"}},setCloak), ["upgrade","rare"]);
});

test("a weaker shield can earn a perfect-roll crown without getting an upgrade arrow", () => {
  const perfect = {id:"old-drop", style:"iron-buckler", armor:1, level:8,
    affixes:[{id:"barbed",value:8,critical:true}]};
  const state = {weapon:sword,offhand:{...perfect,id:"worn",armor:3}};
  assert.deepEqual(markers(state, perfect), ["rare","perfect"]);
  assert.deepEqual(markers(state, {...perfect,level:12}), ["rare"]);
});
