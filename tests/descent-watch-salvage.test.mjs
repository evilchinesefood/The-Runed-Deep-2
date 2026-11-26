import test from "node:test";
import assert from "node:assert/strict";
import { createGame, equipStored } from "../src/descent/game.js";
import { selectHero, depositGear } from "../src/descent/lodge.js";
import { FORGE_TILE } from "../src/descent/blacksmith.js";
import { itemEffectIds, setEffectWatch, watchedEffects, isEffectWatched, watchLabel } from "../src/descent/gear-watch.js";
import { markSalvage, previewSalvage, salvageMarked } from "../src/descent/marked-salvage.js";
import { packItems } from "../src/descent/pack.js";
import { buildStats } from "../src/descent/gear.js";

test("watches match affix, ability, rune and stat sources, and persist per hero",() => {
  const state = createGame(10);
  const item = {id:"shield",style:"briar-buckler",unique:"thornwake",rune:"shard-2",affixes:[{id:"barbed",value:2},{id:"riposting",value:3}]};
  for (const id of ["stat:thorns","barbed-guard","thornwake","shatter","paired-shards","affix:barbed","affix:riposting"])
    assert.ok(itemEffectIds(item).includes(id));
  assert.equal(watchLabel("stat:thorns"),"Thorns");
  setEffectWatch(state,"stat:thorns",true);
  setEffectWatch(state,"stat:thorns",true);
  assert.deepEqual(watchedEffects(state,item),["stat:thorns"]);
  const bow = {id:"bow",style:"shaft-bow",effect:"Chain Lightning"};
  state.pack = [bow,item];
  state.lastHaul = {itemIds:[bow.id]};
  assert.equal(packItems(state,"All")[0],item);
  assert.deepEqual(itemEffectIds(bow),["chain"]);
  assert.ok(selectHero(state,2,() => createGame(20)));
  assert.equal(isEffectWatched(state,"stat:thorns"),false);
  assert.ok(selectHero(state,1,() => createGame(30)));
  assert.ok(isEffectWatched(JSON.parse(JSON.stringify(state)),"stat:thorns"));
  setEffectWatch(state,"stat:thorns",false);
  assert.deepEqual(watchedEffects(state,item),[]);
});

test("salvage confirms only previewed, still eligible marked items, recovering exact rune ranks once",() => {
  const state = createGame(123);
  state.pack = ["one","two","star","seal","more","changed"].map(id => ({id,name:id,rune:"shard-2"}));
  for (const item of state.pack.filter(i => i.id !== "more")) assert.ok(markSalvage(state,item.id,true).ok);
  const preview = previewSalvage(state);
  assert.equal(preview.scrap,10);
  assert.deepEqual(preview.runes,{"shard-2":5});
  assert.equal(salvageMarked(state,preview).ok,false);
  Object.assign(state.hero,FORGE_TILE);
  state.pack.find(i => i.id === "star").favorite = true;
  state.pack.find(i => i.id === "seal").locked = true;
  state.pack.find(i => i.id === "changed").rune = "storm";
  state.offhand = state.pack.find(i => i.id === "two");
  markSalvage(state,"more",true);
  const before = state.ordinary;
  assert.ok(salvageMarked(state,preview).ok);
  assert.equal(state.ordinary,before + 2);
  assert.equal(state.runes["shard-2"],1);
  assert.equal(state.pack.length,5);
  assert.equal(salvageMarked(state,preview).ok,false);
});

test("equipping marked gear or sending it to the shared chest removes its old mark",() => {
  const s = createGame(221);
  s.pack = [{id:"spare",name:"Pick",base:4},{id:"pack",name:"Satchel",style:"ore-satchel",slot:"backpack"}];
  markSalvage(s,"spare",true);
  assert.ok(equipStored(s,"spare").ok);
  assert.equal(s.weapon.salvageMarked,undefined);
  markSalvage(s,"pack",true);
  Object.assign(s.hero,{x:4,y:7});
  assert.ok(depositGear(s,"pack").ok);
  assert.equal(s.lodge.chest[0].item.salvageMarked,undefined);
});

test("watching a set-only power highlights its pieces without activating the bonus early", () => {
  const state = createGame(218);
  const targe = {id:"targe",name:"Thornward Targe",style:"briar-buckler",set:"thornward"};
  const gloves = {id:"gloves",name:"Thornward Gauntlets",style:"grip-gloves",set:"thornward"};
  const ordinary = {id:"ordinary",name:"Briar Buckler",style:"briar-buckler"};
  state.pack = [ordinary,targe,gloves];
  state.lastHaul = {itemIds:[targe.id,gloves.id,ordinary.id]};

  assert.ok(setEffectWatch(state,"thorn-charge",true).ok);
  assert.deepEqual(watchedEffects(state,ordinary),[]);
  assert.deepEqual(watchedEffects(state,targe),["thorn-charge"]);
  assert.deepEqual(packItems(state,"Since town"),[gloves,targe,ordinary]);
  assert.ok(equipStored(state,targe.id).ok);
  assert.ok(!buildStats(state).abilities.includes("thorn-charge"));
  assert.ok(equipStored(state,gloves.id).ok);
  assert.ok(buildStats(state).abilities.includes("thorn-charge"));
});
