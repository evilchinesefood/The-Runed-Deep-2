import test from "node:test";
import assert from "node:assert/strict";
import {createGame,heal,attack} from "../src/descent/game.js";
import {buildStats,dropFigure,heroAppearance} from "../src/descent/gear.js";
import {itemDetails} from "../src/descent/loot-rules.js";
import {rollGear} from "../src/descent/gear-catalog.js";
import {roll} from "../src/descent/random.js";

function battle(shield,blocked=true) {
  const s=createGame(25);
  s.area="mine"; s.turn=1;
  Object.assign(s.mine,{map:["#########",...Array(7).fill("#.......#"),"#########"],enemies:[],traps:[],caches:[],drops:[]});
  Object.assign(s.hero,{x:3,y:4,hp:1,maxHp:200,mp:90,maxMp:90,attributes:{}});
  s.weapon={id:"sword",style:"watch-sword",base:10};
  s.offhand={id:"shield",slot:"offhand",...shield};
  s.rng=blocked ? 2000 : 0; // First block roll is 1 or 23.
  return s;
}
function foe(s,id,x,y,hp) {
  const e={kind:"kobold",name:id,id,x,y,hp,maxHp:hp};s.mine.enemies.push(e);return e;
}
test("the early buckler returns the full thorns stat on both blocks and ordinary hits",()=>{
  for (const blocked of [true,false]){
    const s=battle({style:"briar-buckler",affixes:[{id:"barbed",value:3}]},blocked);
    const e=foe(s,"source",4,4,20),out=heal(s);
    assert.equal(out.events.some(e=>e.type==="block"),blocked);
    assert.equal(out.events.some(e=>e.type==="hit"&&e.target==="hero"),!blocked);
    assert.equal(out.events.filter(e=>e.type==="hit"&&e.kind==="thorns").length,1);
    assert.equal(e.hp,15);
    assert.ok(itemDetails(s.offhand).some(([,value])=>value.includes("Barbed Guard")));
  }
  const s=battle({style:"iron-buckler",affixes:[{id:"barbed",value:3}]});
  const e=foe(s,"source",4,4,20);
  assert.ok(heal(s).events.some(e=>e.type==="block"));
  assert.equal(e.hp,20);
});
test("Thornwake carries retaliation from the slain enemy to its neighbors with one reward per kill",()=>{
  const s=battle({style:"briar-buckler",unique:"thornwake"});
  foe(s,"source",4,4,4);foe(s,"second",5,4,4);const survivor=foe(s,"third",6,4,30);
  const out=heal(s);
  assert.ok(out.events.some(e=>e.type==="block"));
  assert.deepEqual(out.events.filter(e=>e.type==="thornwake").map(e=>e.target),["source","second"]);
  assert.equal(out.events.filter(e=>e.type==="kill").length,2);
  assert.equal(out.events.filter(e=>e.type==="xp").length,2);
  assert.equal(survivor.hp,25);
  assert.equal(buildStats(s).thorns,5);
  assert.equal(dropFigure(s.offhand),"thornwake-shield");
  assert.ok(heroAppearance(s).gearStyles.includes("thornwake-shield"));
});
test("direct weapon kills do not trigger Thornwake; the shield and its rare signature can roll naturally",()=>{
  const s=battle({style:"briar-buckler",unique:"thornwake"});
  foe(s,"source",4,4,1);foe(s,"other",5,4,25);
  assert.ok(!attack(s,"source").events.some(e=>e.type==="thornwake"));
  const seen=new Set();
  for(let i=0;i<2000;i++){
    const item=rollGear(s,"find","offhand",n=>roll(s,n));
    if(item.style==="briar-buckler") seen.add(item.unique??"ordinary");
  }
  assert.ok(seen.has("ordinary") && seen.has("thornwake"));
});
