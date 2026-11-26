import test from "node:test";
import assert from "node:assert/strict";
import {createGame,attack,heal} from "../src/descent/game.js";
import {itemDetails} from "../src/descent/loot-rules.js";
import {rollGear} from "../src/descent/gear-catalog.js";
import {roll} from "../src/descent/random.js";
import {dropFigure,equipmentComparison} from "../src/descent/gear.js";
import {recordTurn} from "../src/descent/turn-history.js";

function kiln() {
  const s=createGame(19);
  s.area="mine";
  Object.assign(s.mine,{map:["###########",...Array(8).fill("#.........#"),"###########"],enemies:[],traps:[],caches:[],drops:[]});
  Object.assign(s.hero,{x:4,y:4,hp:1,maxHp:500,mp:90,maxMp:90,attributes:{might:0,finesse:0}});
  s.weapon={id:"hammer",name:"Furnace Heart",style:"kiln-breaker",unique:"furnace-heart",base:8,bonus:0};
  return s;
}
function foe(s,id,x,y,hp=100) {
  const e={id,kind:"strongbox-keeper",name:id,x,y,hp,maxHp:hp,sleepUntil:999};s.mine.enemies.push(e);return e;
}
test("Ignite gives two future quarter-damage ticks, survives reload and expires",()=>{
  const s=kiln(), foe1=foe(s,"one",5,4);
  const lit=attack(s,foe1.id);assert.equal(lit.events.filter(e=>e.type==="ignite").length,1);
  assert.equal(foe1.hp,92);assert.equal(foe1.burning.remaining,2);
  const loaded=JSON.parse(JSON.stringify(s)), def=loaded.mine.enemies[0];
  const tick=heal(loaded);assert.ok(tick.events.some(e=>e.kind==="burn"&&e.amount===2));assert.equal(def.burning.remaining,1);
  heal(loaded);assert.equal(def.burning,undefined);assert.equal(def.hp,88);
});
test("a melee detonation chains through a burning neighbor once per foe and reaches beyond its first blast",()=>{
  const s=kiln(), primary=foe(s,"one",5,4), second=foe(s,"two",6,4), outer=foe(s,"outer",8,4);
  attack(s,primary.id);
  second.burning={turn:s.turn,remaining:2,damage:2};
  const old=s.turn,out=attack(s,primary.id);
  assert.deepEqual(out.events.filter(e=>e.type==="detonate").map(e=>e.target),["one","two"]);
  assert.equal(primary.burning,undefined);assert.equal(second.burning,undefined);
  assert.equal(outer.hp,92);assert.equal(out.events.filter(e=>e.type==="kill").length,0);
  recordTurn(s,old,out);assert.match(s.turnHistory.at(-1).text,/detonated/);
});
test("ranged hits can ignite but do not detonate; the weapon's innate and unique powers are inspectable",()=>{
  const s=kiln(), target=foe(s,"one",5,4);
  const item=s.weapon;
  assert.ok(itemDetails(item).some(([,value])=>value.includes("Detonate")));
  assert.ok(itemDetails(item).some(([,value])=>value.includes("Ignite")));
  s.weapon={id:"bow",style:"shaft-bow",base:8,rune:"tinder"};s.head={style:"lamp-helm",rune:"blast"};
  attack(s,target.id);assert.ok(target.burning);
  assert.ok(!attack(s,target.id).events.some(e=>e.type==="detonate"));
  delete s.head;s.weapon={id:"plain",style:"ember-maul",base:8};
  assert.equal(equipmentComparison(s,item).kind,"upgrade");
});

test("Glassworks favors the Kiln Breaker and fire sockets while both still roll in older themes",()=>{
  function sample(style) {
    const state={floor:16,mine:{style},rng:901,kills:40};
    let hammers=0,sockets=0;
    for(let i=0;i<1500;i++) {
      const item=rollGear(state,String(i),"weapon",n=>roll(state,n));
      if(item.style==="kiln-breaker") hammers++;
      if(["tinder","blast"].includes(item.rune)) sockets++;
    }
    return {hammers,sockets};
  }
  const common=sample("barrow"), works=sample("glassworks");
  assert.ok(common.hammers>0 && common.sockets>0);
  assert.ok(works.hammers>2*common.hammers && works.sockets>2*common.sockets);
  assert.equal(dropFigure({style:"grip-gloves",unique:"glassblower"}),"kiln-mitts");
});
