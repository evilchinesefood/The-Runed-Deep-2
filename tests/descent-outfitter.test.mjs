import test from "node:test";
import assert from "node:assert/strict";
import { createGame, attack, portal, step, useCurrentStairs } from "../src/descent/game.js";
import { buyMysteryItem, buyOutfitterItem, outfitterRack } from "../src/descent/outfitter.js";
import { selectHero } from "../src/descent/lodge.js";
import { townDoors } from "../src/descent/town-layout.js";

function visit(state) {
  state.area = "town";
  Object.assign(state.hero,townDoors.O);
}

function mine(state, floor, difficulty, enemies) {
  state.area = "mine";
  state.floor = floor;
  state.descent.difficulty = difficulty;
  Object.assign(state.hero,{x:1,y:1});
  Object.assign(state.mine,{
    map:["######","#<..>#","#....#","######"],entry:{x:1,y:1},exit:{x:4,y:1},
    traps:[], caches:[], drops:[], enemies:enemies.map((id, i) =>
      ({id,kind:"rat",name:"Giant Rat",x:2,y:1+i,hp:1,maxHp:1})),
  });
}

test("an Outfitter purchase puts the inspected roll in the pack and debits the exact price once", () => {
  const state = createGame(51);
  const offer = outfitterRack(state).offers[0];
  const rng = state.rng;
  state.gold = offer.price;
  assert.equal(buyOutfitterItem(state,offer.item.id).ok,false);
  visit(state);
  state.gold--;
  assert.equal(buyOutfitterItem(state,offer.item.id).ok,false);
  assert.equal(offer.sold,false);
  state.gold++;
  assert.equal(buyOutfitterItem(state,offer.item.id).ok,true);
  assert.equal(state.gold,0);
  assert.deepEqual(state.pack.at(-1),offer.item);
  assert.equal(buyOutfitterItem(state,offer.item.id).ok,false);
  assert.equal(state.rng,rng);
});

test("the cheaper mystery roll supplies the chosen category and sells out across all three", () => {
  for (const [category,slots] of Object.entries({weapon:["weapon"],armor:["torso","offhand","head","hands","feet","cloak"],accessory:["ring","neck","backpack"]})) {
    const state = createGame(867);
    visit(state);
    const rack = outfitterRack(state);
    assert.ok(rack.offers.every(o => o.price > rack.mysteryPrice));
    state.gold = rack.mysteryPrice;
    assert.equal(buyMysteryItem(state,category,rack.serial-1).ok,false);
    assert.equal(buyMysteryItem(state,"other",rack.serial).ok,false);
    assert.equal(buyMysteryItem(state,category,rack.serial).ok,true);
    assert.ok(slots.includes(state.pack.at(-1).slot));
    assert.equal(state.gold,0);
    const saved = structuredClone(state);
    saved.gold = 100;
    assert.equal(buyMysteryItem(saved,"weapon",rack.serial).ok,false);
    assert.equal(saved.gold,100);
  }
});

test("last kill refreshes stock, portal trips and stairs through a live floor preserve exact offers", () => {
  const state = createGame(18);
  const initial = structuredClone(outfitterRack(state));
  mine(state,2,"hard",["rat","rat2"]);
  attack(state,"rat");
  assert.deepEqual(outfitterRack(state),initial);
  attack(state,"rat2");
  const cleared = structuredClone(outfitterRack(state));
  assert.equal(cleared.serial,initial.serial + 1);
  assert.equal(cleared.floor,2);
  assert.equal(cleared.difficulty,"hard");
  assert.ok(cleared.offers.every(o => o.item.level === 6));
  assert.equal(portal(state).ok,true);
  assert.equal(portal(state).ok,true);
  assert.deepEqual(outfitterRack(state),cleared);
  mine(state,2,"hard",["rat"]);
  Object.assign(state.hero,state.mine.exit);
  assert.equal(useCurrentStairs(state).ok,true);
  assert.deepEqual(outfitterRack(state),cleared);
  mine(state,4,"normal",["rat"]);
  attack(state,"rat");
  assert.equal(outfitterRack(state).serial,cleared.serial+1);
  assert.equal(outfitterRack(state).floor,2);
  assert.equal(outfitterRack(state).difficulty,"hard");
});

test("death refreshes without elevating stock to a floor the hero only reached; separate heroes keep their own offers", () => {
  const state = createGame(37);
  const original = structuredClone(outfitterRack(state));
  mine(state,8,"hard",["rat"]);
  state.hero.hp = 1;
  state.mine.traps.push({x:1,y:2,kind:"tripwire"});
  assert.ok(step(state,1,2).events.some(e => e.type === "death"));
  const refreshed = structuredClone(outfitterRack(state));
  assert.equal(refreshed.serial,original.serial+1);
  assert.equal(refreshed.floor,1);
  assert.equal(refreshed.difficulty,"normal");
  selectHero(state,2,()=>createGame(38));
  assert.equal(outfitterRack(state).serial,1);
  selectHero(state,1);
  assert.deepEqual(outfitterRack(state),refreshed);
});

test("old heroes recover proven mine clears without combining unrelated depth and difficulty records", () => {
  const state = createGame(19);
  delete state.outfitter;
  state.deepest = 19;
  state.floor = 5;
  state.descent.difficulty = "hard";
  state.descent.visited[3] = {...state.mine,enemies:[]};
  const rack = outfitterRack(state);
  assert.equal(rack.floor,3);
  assert.equal(rack.difficulty,"hard");
  assert.ok(rack.offers.every(o => o.item.level === 7));
});
