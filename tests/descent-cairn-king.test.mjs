import test from "node:test";
import assert from "node:assert/strict";
import {createGame, heal, step, castSpell} from "../src/descent/game.js";
import {warningText, warningTiles} from "../src/descent/enemy-warnings.js";

function crypt() {
  const s=createGame(41);
  const boss={id:"king",kind:"cairn-king",name:"Cairn King",x:4,y:4,hp:78,maxHp:78};
  s.area="mine";
  Object.assign(s.mine,{map:["#########",...Array(7).fill("#.......#"),"#########"],
    enemies:[boss],traps:[],caches:[],drops:[]});
  Object.assign(s.hero,{x:4,y:6,hp:1,maxHp:500,mp:90,maxMp:90});
  return s;
}
const event=(out,type)=>out.events.find(e=>e.type===type);

test("King marks a square perimeter around himself, then a grave cross with a diagonal escape",()=>{
  const s=crypt();
  const wind=heal(s);
  const ring=event(wind,"windup");
  assert.equal(ring.attack,"burial-ring");
  assert.equal(ring.tiles.length,16);
  assert.ok(ring.tiles.every(t=>Math.max(Math.abs(t.x-4),Math.abs(t.y-4))===2));
  assert.ok(warningTiles(s.mine.enemies,()=>true).every(t=>t.rune==="burial-ring"));
  assert.match(warningText(s.mine.enemies,s.hero).hint,/inside or outside/);
  const loaded=JSON.parse(JSON.stringify(s));
  const release=event(step(loaded,4,5),"release");
  assert.equal(release.hit,false);
  assert.deepEqual(release.tiles,ring.tiles);
  assert.match(warningText(loaded.mine.enemies,loaded.hero).title,/Recovering/);
  assert.equal(event(heal(loaded),"windup"),undefined);
  const cross=event(heal(loaded),"windup");
  assert.equal(cross.attack,"grave-cross");
  assert.equal(cross.tiles.length,5);
  assert.ok(cross.tiles.every(t=>Math.abs(t.x-4)+Math.abs(t.y-5)<=1));
  assert.match(warningText(loaded.mine.enemies,loaded.hero).hint,/diagonally/);
  assert.equal(event(step(loaded,5,6),"release").hit,false);
  assert.equal(event(heal(loaded),"windup"),undefined);
  assert.equal(event(heal(loaded),"windup").attack,"burial-ring");
});

test("a barrow wall shelters a tile and a frozen King loses his aimed runes",()=>{
  const s=crypt(), king=s.mine.enemies[0];
  s.mine.map[2]="#.#.....#";
  const ring=event(heal(s),"windup");
  assert.ok(!ring.tiles.some(t=>t.x===2 && t.y===2));
  const held=castSpell(s,"cold-bolt",king);
  assert.equal(event(held,"release"),undefined);
  assert.equal(king.intent,undefined);
  const wind=event(heal(s),"windup");
  assert.equal(wind.attack,"burial-ring");
  const release=heal(s);
  assert.equal(event(release,"release").hit,true);
  assert.ok(event(release,"hit").amount>0);
});

test("a cross yields to the ring when corners and stairs leave only a cardinal escape",()=>{
  const s=crypt(), king=s.mine.enemies[0];
  Object.assign(king,{x:4,y:4,nextCairnAttack:"grave-cross"});
  Object.assign(s.hero,{x:4,y:5});
  s.mine.map[4]="#..#.#..#";
  s.mine.map[6]="#..#.<..#";
  const ring=event(heal(s),"windup");
  assert.equal(ring.attack,"burial-ring");
  assert.equal(event(step(s,4,6),"release").hit,false);
});
