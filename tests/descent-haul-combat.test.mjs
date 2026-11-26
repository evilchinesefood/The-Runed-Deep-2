import test from "node:test";
import assert from "node:assert/strict";
import {attack,createGame,enterEndless,enterFinale,enterFromTown,enterRift,heal,leaveEndless,leaveRift,portal} from "../src/descent/game.js";
import {haulCombatSummary} from "../src/descent/haul-combat.js";
import {temperCrossover,workGear,FORGE_TILE} from "../src/descent/blacksmith.js";
import {buildStats,equipItem} from "../src/descent/gear.js";

test("higher-base temper quote matches the first actual paid rank beating current damage, including a lost shield and legacy ranks",()=>{
  const s=createGame(56);
  s.weapon={id:"sword",style:"watch-sword",base:8,bonus:10};
  s.offhand={id:"shield",style:"iron-buckler",affixes:[{id:"mighty",value:5}]};
  const bow={id:"bow",style:"shaft-bow",base:12,bonus:2,enchantment:1};
  const before=structuredClone(s);
  const quote=temperCrossover(s,bow);
  assert.deepEqual(s,before);
  assert.equal(quote.count,3);
  assert.equal(quote.gold,14+18+22);
  Object.assign(s.hero,FORGE_TILE);
  s.gold=100;equipItem(s,bow);
  for(let i=0;i<quote.count;i++) {
    assert.ok(buildStats(s).damage<=quote.current);
    assert.equal(workGear(s,"weapon","temper").ok,true);
  }
  assert.equal(buildStats(s).damage,quote.damage);
  assert.ok(quote.damage>quote.current);
  assert.equal(100-s.gold,quote.gold);
  for(const item of [{...bow,locked:true,base:20},{...bow,base:10},{style:"iron-buckler",base:22},{...bow,base:100}])
    assert.equal(temperCrossover(s,item),null);
});

function prepare(s) {
  Object.assign(s.mine,{map:["#########",...Array(6).fill("#.......#"),"#########"],enemies:[],drops:[],traps:[],caches:[]});
  Object.assign(s.hero,{x:3,y:3,attributes:{},hp:2,maxHp:200,mp:90,maxMp:90});
  s.weapon={id:"sword",style:"watch-sword",base:8};
}
function target(s,id,x,y,hp) {
  const e={kind:"kobold",name:id,id,x,y,hp,maxHp:hp};s.mine.enemies.push(e);return e;
}
test("old active hauls start counting in place and portal, Rift, finale and Endless close separate summaries",()=>{
  for(const mode of ["mine","rift","binding","endless"]) {
    let s=createGame(12);Object.assign(s.hero,{x:10,y:4});s.deepest=12;
    s.riftProgress={unlocked:2,selected:1};
    s.riftsById=Object.fromEntries(["cut","barrow","cloister"].map(id=>[id,{riftProgress:{unlocked:2,selected:1}}]));
    s.riftsById.binding={completed:true};
    const enter= {mine:enterFromTown,rift:enterRift,binding:enterFinale,endless:enterEndless}[mode];
    assert.equal(enter(s).ok,true,mode);prepare(s);
    s.haul={floor:1,ordinary:7,gold:0,itemIds:[]}; // Old save, no combat fields.
    s.offhand={id:"shield",style:"briar-buckler",unique:"thornwake"};s.rng=2000;
    target(s,"front",4,3,2);target(s,"behind",5,3,3);
    heal(s);
    s=JSON.parse(JSON.stringify(s));
    const finish={mine:portal,rift:leaveRift,binding:leaveRift,endless:leaveEndless}[mode];
    assert.equal(finish(s).ok,true,mode);
    assert.deepEqual(s.lastHaul.combat,{damage:{thorns:5},kills:2,thornsKills:2,longestChain:0},mode);
    assert.equal(haulCombatSummary(s.lastHaul.combat).standout,"2 thorns kills");
    portal(s);assert.equal(s.haul.combat,undefined);
  }
  assert.equal(haulCombatSummary(undefined),null);
});
test("detonation stats measure the largest single cascade, damage excludes overkill, and death saves the outing",()=>{
  const s=createGame(9);s.area="mine";prepare(s);
  s.weapon={id:"kiln",style:"kiln-breaker",base:8};
  for(const [id,x] of [["first",4],["second",5],["third",6]]) target(s,id,x,3,2).burning={turn:s.turn,remaining:2,damage:1};
  attack(s,"first");
  assert.equal(s.haul.combat.longestChain,3);assert.equal(s.haul.combat.kills,3);
  assert.equal(s.haul.combat.damage.weapon,2);assert.equal(s.haul.combat.damage.fire,4);
  target(s,"later",4,3,2).burning={turn:s.turn,remaining:2,damage:1};attack(s,"later");
  assert.equal(s.haul.combat.longestChain,3);
  s.hero.hp=1;target(s,"killer",4,3,999);
  attack(s,"killer");assert.equal(s.area,"town");
  assert.equal(haulCombatSummary(s.lastHaul.combat).standout,"3-foe detonation chain");
});
