import assert from "node:assert/strict";
import test from "node:test";
import {createGame, enterFromTown, step, portal, takeDrop, attack} from "../src/descent/game.js";
import {rollGear} from "../src/descent/gear-catalog.js";

function atEntrance(seed) {
  const state = createGame(seed);
  Object.assign(state.hero, {x: 10, y: 5});
  assert.equal(step(state, 10, 4).interaction, "entrance");
  return state;
}

test("fresh Hard preserves owned progress and produces higher rolls on the same floor", () => {
  const hard=atEntrance(779);
  hard.deepest=hard.floor=4;
  hard.gold=41;
  hard.kills=7;
  const normal=structuredClone(hard);
  assert.ok(enterFromTown(normal,"normal").ok);
  assert.ok(enterFromTown(hard,"hard").ok);
  assert.deepEqual(hard.mine.map,normal.mine.map);
  assert.equal(hard.deepest,4);
  assert.equal(hard.floor,1);
  assert.equal(hard.kills,7);
  assert.equal(hard.gold,41);
  assert.equal(hard.mine.enemies[0].maxHp,Math.ceil(normal.mine.enemies[0].maxHp*1.5));
  for(const s of [normal,hard]){
    Object.assign(s.hero,{x:s.mine.enemies[0].x-1,y:s.mine.enemies[0].y});
    attack(s,s.mine.enemies[0].id);
  }
  assert.equal(hard.hero.hp,normal.hero.hp-2);
  for(const [slot,stat,delta] of [["torso","armor",2],["weapon","base",8]]) {
    const roll=s=>rollGear(s,"sample",slot,()=>0)[stat];
    assert.equal(roll(hard)-roll(normal),delta);
  }
});
test("a town haul stays reviewable while a new trip counts fresh gains", () => {
  const s=atEntrance(42);
  assert.ok(enterFromTown(s).ok);
  s.mine.enemies=[];
  const item={id:"haul-axe",slot:"weapon",name:"Axe",base:8,bonus:0};
  s.mine.drops.push({item,id:item.id,x:s.hero.x,y:s.hero.y});
  assert.ok(takeDrop(s,item.id).ok);
  const p={x:s.hero.x+1,y:s.hero.y};
  s.mine.caches=[{...p,kind:"salvage"}];
  assert.ok(step(s,p.x,p.y).ok);
  assert.ok(portal(s).events.some(e=>e.type==="haul"));
  assert.deepEqual(s.lastHaul.itemIds,[item.id]);
  assert.ok(s.lastHaul.ordinary>=2);
  const copy=JSON.parse(JSON.stringify(s));
  assert.ok(portal(copy).ok);
  assert.deepEqual(copy.haul.itemIds,[]);
  assert.deepEqual(copy.lastHaul,s.lastHaul);
});

test("hunt a previously visited theme in a fresh mine while unreached themes stay gated", () => {
  const s = atEntrance(148);
  const initial = structuredClone(s);
  assert.equal(enterFromTown(s, "hard", "cloister").ok, false);
  assert.deepEqual(s, initial);

  // Existing saves already store these floors even without an unlock list.
  s.descent.visited[6] = {style:"cut"};
  assert.ok(enterFromTown(s, "hard", "cut").ok);
  assert.equal(s.floor, 1 + s.descent.lengths[0]);
  assert.equal(s.mine.style, "cut");
  assert.equal(s.descent.difficulty, "hard");
  assert.ok(s.reachedThemes.includes("cut"));
  assert.deepEqual(s.descent.visited, {});
  const loaded = JSON.parse(JSON.stringify(s));
  loaded.area = "town";
  Object.assign(loaded.hero, {x:10, y:4});
  assert.ok(enterFromTown(loaded, "normal", "winch").ok);
  assert.ok(loaded.reachedThemes.includes("cut"));
});
