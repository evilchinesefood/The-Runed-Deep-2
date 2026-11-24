import assert from "node:assert/strict";
import test from "node:test";
import {
  attack, castSpell, createGame, enterRift, heal, leaveRift, portal, step,
  takeDrop, upgradeMineLayout, useCurrentStairs,
} from "../src/descent/game.js";
import { GEAR_CATALOG } from "../src/descent/gear-families.js";

const reload = state => JSON.parse(JSON.stringify(state));
const position = ({x, y}) => ({x, y});
function townWithCheckpoint() {
  const state = createGame(61);
  state.area = "mine";
  for (let floor = 1; floor < 4; floor++) {
    Object.assign(state.hero, state.mine.exit);
    assert.ok(useCurrentStairs(state).ok);
  }
  state.mine.enemies = [];
  const tile = state.mine.map.flatMap((row,y) => Array.from(row,(c,x) => c === "." ? {x,y} : null).filter(Boolean))[0];
  Object.assign(state.hero,tile);
  state.mine.survey = { [tile.y]:"  ." };
  assert.ok(portal(state).ok);
  Object.assign(state.hero, {x:10,y:4});
  return state;
}
function byEnemy(state) {
  const enemy = state.mine.enemies[0];
  const row = state.mine.map[enemy.y];
  const dx = row[enemy.x - 1] === "#" ? 1 : -1;
  Object.assign(state.hero, {x:enemy.x + dx,y:enemy.y});
  return enemy;
}

test("town entrance gates the Rift and a replay remembers its own difficulty", () => {
  const early = createGame(9);
  Object.assign(early.hero, {x:10,y:4});
  const before = reload(early);
  assert.equal(enterRift(early).ok,false);
  assert.deepEqual(early,before);
  const state = townWithCheckpoint();
  assert.equal(enterRift(state,"other").ok,false);
  assert.ok(enterRift(state,"hard").ok);
  const hp = state.mine.enemies[0].hp;
  assert.equal(enterRift(state).ok,false);
  assert.ok(leaveRift(state).ok);
  assert.equal(state.descent.difficulty,"normal");
  Object.assign(state.hero, {x:10,y:4});
  assert.ok(enterRift(state).ok);
  assert.equal(state.rift.difficulty,"hard");
  assert.equal(state.mine.enemies[0].hp,hp);
  assert.ok(leaveRift(state).ok);
  Object.assign(state.hero, {x:10,y:4});
  assert.ok(enterRift(state,"normal").ok);
  assert.ok(state.mine.enemies[0].hp<hp);
});

test("locked gates and retreat previews are free; retreat restores the exact portal", () => {
  const state = townWithCheckpoint();
  const before = reload(state);
  assert.ok(enterRift(state).ok);
  assert.equal(portal(state).interaction,"rift-retreat");
  assert.equal(useCurrentStairs(state).interaction,"rift-retreat");
  const exit = state.mine.exit;
  Object.assign(state.hero, {x:exit.x, y:exit.y+1});
  const turn = state.turn;
  const where = position(state.hero);
  assert.equal(step(state, exit.x, exit.y).ok,false);
  assert.equal(state.turn,turn);
  assert.deepEqual(position(state.hero),where);
  const resumed = reload(state);
  assert.equal(upgradeMineLayout(resumed),false);
  assert.ok(leaveRift(resumed).ok);
  assert.equal(leaveRift(resumed).ok,false);
  assert.equal(resumed.lastHaul.rift,"retreated");
  assert.deepEqual(resumed.mine,before.mine);
  assert.deepEqual(resumed.descent,before.descent);
  assert.ok(portal(resumed).ok);
  assert.deepEqual(position(resumed.hero),before.returnTile);
});

test("three ordered fights pay once from existing Cinder loot, including polymorphed boss", () => {
  let state = townWithCheckpoint();
  const before = reload(state);
  assert.ok(enterRift(state,"hard").ok);
  const earned = [];
  for (let stage = 0; stage < 3; stage++) {
    state = reload(state);
    assert.equal(state.rift.stage,stage);
    const foe = byEnemy(state);
    if (stage === 2) {
      state.hero.talents = {ranks:{dominion:4}};
      state.hero.mp = 8;
      assert.ok(castSpell(state,"transmogrify-monster",foe).ok);
      assert.equal(foe.kind,"rat");
    }
    foe.hp = 1;
    const result = attack(state, foe.id);
    assert.ok(result.ok);
    const rewards = result.events.filter(e => e.type === "rift-reward");
    assert.equal(rewards.length,1);
    const drop = state.mine.drops.find(d=>d.id.startsWith("rift-loot-"));
    earned.push(drop.id);
    assert.ok(GEAR_CATALOG[drop.item.style]);
    assert.equal(drop.item.level,8);
    if (stage === 2) assert.ok(["rare","set","unique"].includes(drop.item.rarity));
    if (stage === 0) assert.ok(takeDrop(state,drop.id).ok);
    assert.equal(attack(state,foe.id).ok,false);
    Object.assign(state.hero,state.mine.exit);
    assert.ok(useCurrentStairs(state).ok);
  }
  assert.equal(state.lastHaul.rift,"cleared");
  for (const id of earned) {
    assert.equal(state.pack.filter(item=>item.id===id).length,1);
    assert.equal(state.lastHaul.itemIds.filter(itemId=>itemId===id).length,1);
  }
  assert.equal(state.area,"town");
  assert.equal(state.floor,before.floor);
  assert.deepEqual(state.descent,before.descent);
  assert.deepEqual(state.mine,before.mine);
  assert.equal(state.deepest,before.deepest);
  assert.ok(portal(state).ok);
  assert.deepEqual(position(state.hero),before.returnTile);
});

test("a Rift death keeps prior elite loot and the main floor, even after a reload", () => {
  let state = townWithCheckpoint();
  const before = reload(state);
  assert.ok(enterRift(state).ok);
  const first = byEnemy(state);
  first.hp = 1;
  assert.ok(attack(state,first.id).ok);
  Object.assign(state.hero,state.mine.exit);
  assert.ok(useCurrentStairs(state).ok);
  state = reload(state);
  const next = byEnemy(state);
  next.intent = {attack:"bombardier",label:"Fuse Bomb",target:position(state.hero),tiles:[position(state.hero)]};
  state.hero.hp = 1;
  const dead = attack(state,next.id);
  assert.ok(dead.events.some(e=>e.type==="death"));
  assert.equal(state.lastHaul.rift,"defeated");
  assert.equal(state.hero.hp,state.hero.maxHp);
  assert.equal(state.hero.mp,state.hero.maxMp);
  assert.deepEqual(state.mine,before.mine);
  assert.deepEqual(state.returnTile,before.returnTile);
  assert.equal(state.pack.filter(i=>i.id.startsWith("rift-loot-")).length,1);
});

test("retaliation can clear the gate and abandoning banks its reward once", () => {
  const state = townWithCheckpoint();
  assert.ok(enterRift(state).ok);
  const foe = byEnemy(state);
  foe.hp = 1;
  foe.intent = {attack:"slinger",label:"Aimed Shot",target:position(state.hero),tiles:[position(state.hero)]};
  state.torso.affixes = [{id:"barbed", value:3}];
  state.hero.hp -= 3;
  const outcome = heal(state);
  assert.ok(outcome.events.some(e=>e.type==="rift-reward"));
  assert.equal(state.mine.enemies.length,0);
  assert.ok(leaveRift(state).ok);
  assert.equal(state.pack.filter(i=>i.id.startsWith("rift-loot-")).length,1);
  assert.equal(leaveRift(state).ok,false);
});
