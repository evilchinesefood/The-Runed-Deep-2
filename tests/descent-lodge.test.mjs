import test from "node:test";
import assert from "node:assert/strict";
import {createGame} from "../src/descent/game.js";
import {lodgeOf,selectHero,replaceActiveHero,depositGear,withdrawGear,CHEST_CAPACITY} from "../src/descent/lodge.js";
import {ensureEarlyGear,heroAppearance} from "../src/descent/gear.js";

function atStag(s) {
  s.area="town";
  Object.assign(s.hero,{x:4,y:7});
}
const makeSecond = () => createGame(82);

test("switching preserves the legacy campaign, independent progression, and one flat shared chest on reload", () => {
  let s=createGame(9);
  s.riftsById={binding:{completed:true}};
  s.endlessProgress={unlocked:4,selected:2};
  s.gold=41; s.turn=83;
  const first=structuredClone(s);
  assert.ok(selectHero(s,2,makeSecond));
  assert.equal(s.riftsById,undefined);
  assert.equal(s.endlessProgress,undefined);
  s.gold=11;
  s=JSON.parse(JSON.stringify(s));
  assert.ok(selectHero(s,1,makeSecond));
  const {lodge,...old}=s;
  assert.deepEqual(old,first);
  assert.equal(lodge.resting.gold,11);
  assert.equal(lodge.resting.lodge,undefined);
  assert.equal(selectHero(s,1,makeSecond),false);
});

test("a stash transfer carries every roll once, even when both heroes have the same loot ID", () => {
  const s=createGame(3), bow={id:"loot-1",style:"shaft-bow",name:"Ice Bow",rune:"shard-2",base:8,locked:true,favorite:true};
  atStag(s);
  s.pack.push(structuredClone(bow));
  assert.ok(depositGear(s,bow.id).ok);
  assert.equal(depositGear(s,bow.id).ok,false);
  const key=lodgeOf(s).chest[0].key;
  selectHero(s,2,makeSecond);
  assert.equal(withdrawGear(s,key).ok,false);
  atStag(s);
  s.pack.push({id:"loot-1",name:"Other find"});
  assert.ok(withdrawGear(s,key).ok);
  assert.equal(withdrawGear(s,key).ok,false);
  assert.notEqual(s.pack[1].id,bow.id);
  assert.deepEqual({...s.pack[1],id:bow.id},bow);
  assert.equal(new Set(s.pack.map(i=>i.id)).size,2);
  selectHero(s,1,makeSecond);
  assert.deepEqual(s.pack,[]);
});

test("capacity and current-slot replacement preserve chest ownership and the other hero", () => {
  const s=createGame(5);
  selectHero(s,2,makeSecond); atStag(s);
  for(let i=0;i<=CHEST_CAPACITY;i++) s.pack.push({id:"test-"+i,name:"Test gear"});
  for(let i=0;i<CHEST_CAPACITY;i++) assert.ok(depositGear(s,"test-"+i).ok);
  assert.equal(depositGear(s,"test-"+CHEST_CAPACITY).ok,false);
  assert.equal(s.pack.length,1);
  const other=structuredClone(s.lodge.resting);
  replaceActiveHero(s,createGame(13)); atStag(s);
  assert.deepEqual(s.lodge.resting,other);
  assert.equal(s.lodge.chest.length,CHEST_CAPACITY);
  assert.ok(withdrawGear(s,s.lodge.chest[0].key).ok);
  assert.notEqual(s.pack[0].id,"test-0");
});

test("the original mantle keeps its appearance and cannot respawn when banked", () => {
  const s=createGame(17);
  atStag(s);
  const mantle=s.mine.drops.find(d=>d.id==="cobalt-watch-mantle");
  s.mine.drops=[];
  s.pack.push(mantle.item);
  assert.ok(depositGear(s,mantle.item.id).ok);
  ensureEarlyGear(s);
  assert.equal(s.mine.drops.length,0);
  selectHero(s,2,makeSecond); atStag(s);
  assert.ok(withdrawGear(s,s.lodge.chest[0].key).ok);
  s.torso=s.pack.pop();
  assert.ok(heroAppearance(s).mantle);
});
