import test from "node:test";
import assert from "node:assert/strict";
import {createGame, heal, step, castSpell} from "../src/descent/game.js";
import {warningText, warningTiles} from "../src/descent/enemy-warnings.js";

function cloister() {
  const state = createGame(41);
  const boss = {id:"cantor",kind:"rime-cantor",name:"Rime Cantor",x:4,y:3,hp:90,maxHp:90};
  state.area = "mine";
  Object.assign(state.mine,{map:["###########",...Array(9).fill("#.........#"),"###########"],
    enemies:[boss],traps:[],caches:[],drops:[]});
  Object.assign(state.hero,{x:5,y:5,hp:1,maxHp:500,mp:90,maxMp:90});
  return state;
}
const event = (out,type) => out.events.find(e=>e.type===type);

test("the Cantor aims frozen diagonals and a lightning lattice with a recovery after each",()=>{
  const s = cloister(), frost = event(heal(s),"windup");
  assert.equal(frost.attack,"frost-chord");
  assert.equal(frost.tiles.length,13);
  assert.ok(frost.tiles.every(t=>Math.abs(t.x-5)===Math.abs(t.y-5)));
  assert.ok(warningTiles(s.mine.enemies,()=>true).every(t=>t.chant==="frost-chord"));
  assert.match(warningText(s.mine.enemies,s.hero).hint,/left or right/);
  const loaded = JSON.parse(JSON.stringify(s));
  const dodge = event(step(loaded,6,5),"release");
  assert.equal(dodge.hit,false);
  assert.deepEqual(dodge.tiles,frost.tiles);
  assert.match(warningText(loaded.mine.enemies,loaded.hero).title,/Recovering/);
  assert.equal(event(heal(loaded),"windup"),undefined);
  const storm = event(heal(loaded),"windup");
  assert.equal(storm.attack,"storm-verse");
  assert.equal(storm.tiles.length,21);
  assert.ok(storm.tiles.every(t=>((t.x-6)%2===0 || (t.y-5)%2===0) && Math.max(Math.abs(t.x-6),Math.abs(t.y-5))<=2));
  assert.ok(warningTiles(loaded.mine.enemies,()=>true).every(t=>t.chant==="storm-verse"));
  assert.equal(event(step(loaded,7,6),"release").hit,false);
  assert.equal(event(heal(loaded),"windup"),undefined);
  assert.equal(event(heal(loaded),"windup").attack,"frost-chord");
});

test("blocked frost rays respect cover and an interrupted verse leaves no delayed damage",()=>{
  const s=cloister(), boss=s.mine.enemies[0];
  s.mine.map[6]="#.....#...#";
  const frost=event(heal(s),"windup");
  assert.ok(!frost.tiles.some(t=>t.x>=6 && t.x===t.y));
  assert.equal(event(castSpell(s,"cold-bolt",boss),"release"),undefined);
  assert.equal(boss.intent,undefined);
  assert.equal(event(heal(s),"windup").attack,"frost-chord");
  assert.ok(event(heal(s),"hit").amount>0);
});

test("a confined hero gets no undodgeable attack, including beside blocked stairs",()=>{
  const s=cloister(), boss=s.mine.enemies[0];
  Object.assign(boss,{x:4,y:5});
  s.mine.map[5]="#.....>...#";
  s.mine.map[4]="#...###...#";
  s.mine.map[6]="#...###...#";
  for (const next of ["frost-chord","storm-verse"]) {
    boss.nextCantorAttack=next;
    const wait=heal(s);
    assert.equal(event(wait,"windup"),undefined);
    assert.equal(event(wait,"hit"),undefined);
  }
});

test("the Cantor switches verse when walls leave only cardinal or diagonal escapes",()=>{
  const s=cloister(), boss=s.mine.enemies[0];
  Object.assign(boss,{x:4,y:5,nextCantorAttack:"storm-verse"});
  s.mine.map[4]="#...#.#...#";
  s.mine.map[6]="#...#.#...#";
  assert.equal(event(heal(s),"windup").attack,"frost-chord");
  assert.equal(event(step(s,5,6),"release").hit,false);
  const corner=cloister();
  Object.assign(corner.mine.enemies[0],{x:4,y:5});
  corner.mine.map[4]="#....#....#";
  corner.mine.map[5]="#.....>...#";
  corner.mine.map[6]="#....#....#";
  assert.equal(event(heal(corner),"windup").attack,"storm-verse");
  assert.equal(event(step(corner,4,6),"release").hit,false);
});
