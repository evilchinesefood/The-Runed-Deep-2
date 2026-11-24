import test from "node:test";
import assert from "node:assert/strict";
import {createGame, heal, step, castSpell, attack} from "../src/descent/game.js";
import {enemyDefinition} from "../src/descent/enemy-catalog.js";

function hall() {
  const state = createGame(41);
  const boss = {id:"rift-boss", kind:"bell-keeper", name:"Bell Keeper", x:3, y:3, hp:60, maxHp:60};
  state.area = "mine";
  Object.assign(state.mine,{map:["#########", ...Array(7).fill("#.......#"), "#########"],
    enemies:[boss], traps:[], caches:[], drops:[]});
  Object.assign(state.hero,{x:4,y:3,hp:1,maxHp:500,mp:90,maxMp:90});
  return state;
}
function event(outcome,type) {
  const found = outcome.events.find(e=>e.type===type);
  assert.ok(found,type);
  return found;
}
test("the Bell Keeper winds up a fixed band, then a heavy arc, then gives a recovery turn", () => {
  const s = hall();
  const toll = event(heal(s),"windup");
  assert.equal(toll.label,"Bell Toll");
  assert.deepEqual(toll.tiles.map(p=>p.x),Array(5).fill(4));
  const loaded = JSON.parse(JSON.stringify(s));
  assert.equal(event(step(loaded,3,4),"release").hit,false);
  const swing = event(heal(loaded),"windup");
  assert.equal(swing.label,"Clapper Swing");
  assert.deepEqual(swing.tiles,[{x:4,y:4},{x:3,y:4},{x:2,y:4}]);
  assert.equal(event(step(loaded,4,3),"release").hit,false);
  const opening = attack(loaded,"rift-boss");
  assert.ok(opening.ok && !opening.events.some(e=>["release","windup","move"].includes(e.type)));
  assert.equal(event(heal(loaded),"windup").label,"Bell Toll");
});
test("a bell stripe stops at walls; staying in it deals damage only on release", () => {
  const s=hall();
  s.mine.map[2]="#...#...#";
  const wave=heal(s);
  assert.ok(!wave.events.some(e=>e.type==="hit"));
  assert.deepEqual(event(wave,"windup").tiles,[{x:4,y:3},{x:4,y:4},{x:4,y:5}]);
  assert.equal(event(heal(s),"hit").amount,enemyDefinition("bell-keeper").damage);
});
test("an earned freeze can interrupt the Keeper's toll and a powerful hero can kill it before release", () => {
  const s=hall();
  const boss=s.mine.enemies[0];
  event(heal(s),"windup");
  const freeze=castSpell(s,"cold-bolt",boss);
  assert.ok(freeze.ok && !boss.intent && !freeze.events.some(e=>e.type==="release"));
  event(heal(s),"windup");
  s.hero.attributes={might:200};
  const kill=attack(s,boss.id);
  assert.ok(kill.events.some(e=>e.type==="kill"));
  assert.ok(!kill.events.some(e=>e.type==="release"));
});
