import test from "node:test";
import assert from "node:assert/strict";
import {createGame, heal, step, castSpell} from "../src/descent/game.js";
import {createRiftRoom} from "../src/descent/rift-rooms.js";
import {enemyDefinition} from "../src/descent/enemy-catalog.js";
import {warningText,warningTiles} from "../src/descent/enemy-warnings.js";

function chamber() {
  const state=createGame(117);
  state.area="mine";
  const room=state.mine=createRiftRoom(0,"binding");
  const def=enemyDefinition("chaincutter");
  room.enemies=[{...room.spawn,kind:def.id,id:"sigrun",name:def.name,hp:def.hp,maxHp:def.hp}];
  Object.assign(state.hero,{x:7,y:7,hp:1,maxHp:500,mp:90,maxMp:90});
  return state;
}
const event=(out,type)=>out.events.find(e=>e.type===type);
test("the final chamber stages one fight under the giant's shackle on Barrow stone",()=>{
  const room=createRiftRoom(0,"binding");
  assert.equal(room.plan,"The Last Binding");
  assert.equal(room.style,"barrow");
  assert.equal(room.features[0].kind,"giant-shackle");
  assert.ok(room.map.every(row=>row.length===room.map[0].length));
  assert.equal(room.map[room.entry.y][room.entry.x],"<");
  assert.equal(room.map[room.exit.y][room.exit.x],">");
  assert.equal(room.map[room.spawn.y][room.spawn.x],".");
});
test("Sigrun drags a fixed chain, then closes the jaws; dodge forward, then sideways",()=>{
  const s=chamber(), boss=s.mine.enemies[0];
  const rake=event(heal(s),"windup");
  assert.equal(rake.attack,"chain-rake");
  assert.equal(rake.tiles.length,14);
  assert.ok(rake.tiles.every(t=>t.y===7 || t.y===8));
  assert.ok(warningTiles([boss],()=>true).every(t=>t.cutter==="chain-rake"));
  const loaded=JSON.parse(JSON.stringify(s));
  assert.equal(event(step(loaded,7,6),"release").hit,false);
  assert.match(warningText(loaded.mine.enemies,loaded.hero).title,/Recovering/);
  assert.equal(event(heal(loaded),"windup"),undefined);
  const jaws=event(heal(loaded),"windup");
  assert.equal(jaws.attack,"shearfall");
  assert.equal(jaws.tiles.length,17);
  assert.equal(event(step(loaded,8,6),"release").hit,false);
  assert.equal(event(heal(loaded),"windup"),undefined);
  assert.equal(event(heal(loaded),"windup").attack,"chain-rake");
});
test("Sigrun's chain can be interrupted, and only a release deals damage",()=>{
  const s=chamber(), boss=s.mine.enemies[0];s.hero.y=6;
  const wind=heal(s);
  assert.ok(event(wind,"windup"));assert.ok(!event(wind,"hit"));
  const held=castSpell(s,"cold-bolt",boss);
  assert.equal(event(held,"release"),undefined);
  assert.ok(!boss.intent);
  assert.equal(event(heal(s),"windup").attack,"chain-rake");
  assert.ok(event(heal(s),"hit").amount>0);
});
