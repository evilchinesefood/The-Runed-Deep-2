import test from "node:test";
import assert from "node:assert/strict";
import {createGame, heal, step, castSpell} from "../src/descent/game.js";
import {warningText, warningTiles} from "../src/descent/enemy-warnings.js";

function hall() {
  const s = createGame(41);
  const boss = {id:"rift-boss",kind:"sluice-warden",name:"Sluice Warden",x:3,y:3,hp:66,maxHp:66};
  s.area = "mine";
  Object.assign(s.mine,{map:["#########",...Array(7).fill("#.......#"),"#########"],
    enemies:[boss],traps:[],caches:[],drops:[]});
  Object.assign(s.hero,{x:4,y:3,hp:1,maxHp:500,mp:90,maxMp:90});
  return s;
}
const turnEvent = (out,type) => out.events.find(e=>e.type===type);
test("the Sluice Warden fixes a lane, recovers, then signals two lanes with a lateral escape", () => {
  const s = hall();
  const first = turnEvent(heal(s),"windup");
  assert.equal(first.attack,"flood-lane");
  assert.deepEqual(first.tiles,Array.from({length:7},(_,i)=>({x:4,y:i+1})));
  assert.equal(warningText(s.mine.enemies,s.hero).hint,"Step sideways off the arrows");
  assert.ok(warningTiles(s.mine.enemies,()=>true).every(tile=>tile.flood));
  const loaded = JSON.parse(JSON.stringify(s));
  const dodge = turnEvent(step(loaded,5,3),"release");
  assert.deepEqual(dodge.tiles,first.tiles);
  assert.equal(dodge.hit,false);
  assert.match(warningText(loaded.mine.enemies,loaded.hero).title,/Recovering/);
  assert.equal(turnEvent(heal(loaded),"windup"),undefined);
  const twin = turnEvent(heal(loaded),"windup");
  assert.equal(twin.attack,"twin-flood");
  assert.deepEqual(new Set(twin.tiles.map(t=>t.x)),new Set([4,5]));
  assert.equal(turnEvent(step(loaded,6,3),"release").hit,false);
});
test("a flood hits only on release; cover stops the channel and freezing cancels it", () => {
  const s=hall();
  s.mine.map[5]="#...#...#";
  const wind=heal(s);
  assert.equal(turnEvent(wind,"hit"),undefined);
  assert.equal(turnEvent(wind,"windup").tiles.length,4);
  assert.ok(turnEvent(heal(s),"hit").amount>0);
  heal(s);
  heal(s);
  const boss=s.mine.enemies[0];
  assert.ok(boss.intent);
  const freeze=castSpell(s,"cold-bolt",boss);
  assert.equal(turnEvent(freeze,"release"),undefined);
  assert.equal(boss.intent,undefined);
});
test("terrain shelters the downstream hero; the Warden warns before striking in cover", () => {
  const s=hall();
  s.mine.map[2]="#...#...#";
  const wind=heal(s);
  assert.equal(turnEvent(wind,"hit"),undefined);
  assert.deepEqual(turnEvent(wind,"windup").tiles,[{x:4,y:3}]);
  assert.equal(turnEvent(wind,"windup").label,"Valve Bash");
  assert.equal(turnEvent(step(s,4,4),"release").hit,false);
});
