import { townDoors } from "../src/descent/town-layout.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createGame,equipStored,salvageStored } from "../src/descent/game.js";
import { buildStats } from "../src/descent/gear.js";
import { FORGE_TILE,smithPreview,workGear } from "../src/descent/blacksmith.js";
import { previewSalvage,markSalvage,salvageMarked } from "../src/descent/marked-salvage.js";
import { workbenchItem,setWorkbench } from "../src/descent/workbench.js";
import { selectHero } from "../src/descent/lodge.js";

test("a carried weapon takes every workshop service without applying its powers before equipping",() => {
  const s=createGame(84);
  Object.assign(s.hero,FORGE_TILE);
  const item={id:"project",name:"Watch Sword",slot:"weapon",style:"watch-sword",level:8,base:9,
    cursed:true,curse:{stat:"might",value:-2},affixes:[{id:"mighty",value:1}]};
  s.pack.push(item);
  s.gold=600;s.ordinary=50;
  const worn=s.weapon, before=buildStats(s);
  setWorkbench(s,item.id);
  const work=(action,value)=>assert.ok(workGear(s,"bench",action,value).ok,action);
  work("temper");
  assert.equal(item.temperRank,1);
  Object.assign(s.hero,townDoors.A);
  work("enchant");work("choose",item.enchantOffers[1]);
  work("reforge",0);work("accept-affix");work("cleanse");work("rune");
  Object.assign(s.hero,townDoors.R);
  work("craft","ember");work("socket","ember");work("socket",null);
  work("craft","ember");work("fuse","ember");work("socket","ember-2");
  Object.assign(s.hero,FORGE_TILE);
  work("seal");
  assert.ok(smithPreview(s,"bench").locked);
  assert.equal(s.weapon,worn);
  assert.deepEqual(buildStats(s),before);
  assert.ok(equipStored(s,item.id).ok);
  assert.equal(s.weapon,item);
  assert.equal(s.hero.workbenchId,undefined);
  assert.ok(buildStats(s).damage>before.damage);
});

test("bench protection applies to a stale salvage confirmation and survives save and hero switches",() => {
  const s=createGame(85);Object.assign(s.hero,FORGE_TILE);
  s.pack=[{id:"shield",name:"Buckler",slot:"offhand",armor:4},{id:"spare",name:"Cap",slot:"head",armor:2}];
  markSalvage(s,"shield",true);
  const preview=previewSalvage(s);
  assert.ok(setWorkbench(s,"shield").ok);
  assert.equal(markSalvage(s,"shield",true).ok,false);
  assert.equal(salvageStored(s,"shield").ok,false);
  assert.equal(salvageMarked(s,preview).ok,false);
  assert.equal(smithPreview(s,"bench").stat,"armor");
  assert.ok(workbenchItem(JSON.parse(JSON.stringify(s))).id==="shield");
  selectHero(s,2,()=>createGame(86));
  assert.equal(workbenchItem(s),null);
  selectHero(s,1,()=>createGame(87));
  assert.equal(workbenchItem(s).id,"shield");
  setWorkbench(s,"spare");
  assert.equal(workbenchItem(s).id,"spare");
  assert.ok(salvageStored(s,"shield").ok);
});
