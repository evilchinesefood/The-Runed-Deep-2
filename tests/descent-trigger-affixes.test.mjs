import test from "node:test";
import assert from "node:assert/strict";
import {createGame,heal,attack,castSpell} from "../src/descent/game.js";
import {equipmentComparison,buildStats} from "../src/descent/gear.js";
import {SPELLS} from "../src/descent/spells.js";
import {compareGear} from "../src/descent/pack.js";
import {AFFIXES,rollAffix,affixRollRange,affixRollText,perfectAffixes} from "../src/descent/loot-rules.js";

const affix=(id,value)=>({id,value});
const neck=value=>({id:"neck"+value,slot:"neck",style:"amber-torque",affixes:[affix("echoing",value)]});
function mine() {
  const s=createGame(25);
  s.area="mine";
  Object.assign(s.mine,{map:["#########",...Array(7).fill("#.......#"),"#########"],enemies:[],traps:[],caches:[],drops:[]});
  Object.assign(s.hero,{x:3,y:4,hp:50,maxHp:300,mp:100,maxMp:100,attributes:{}});
  s.weapon={id:"sword",style:"watch-sword",base:8};
  return s;
}
function foe(s,id,x=4,y=4,hp=100) {
  const e={id,kind:"kobold",name:id,x,y,hp,maxHp:hp,sleepUntil:999};s.mine.enemies.push(e);return e;
}
test("fixed affixes roll every allowed value, respect slot filters and crown the correct endpoint",()=>{
  for(const [id,def] of Object.entries(AFFIXES).filter(([,def])=>def.range)){
    const [lo,hi]=def.range, excluded=Object.keys(AFFIXES).filter(k=>k!==id);
    for(let n=lo;n<=hi;n++){
      const item={slot:def.slots[0],level:200};
      const a=rollAffix(item,item.level,count=>count===hi-lo+1 ? n-lo : 0,excluded);
      assert.equal(a.value,n);assert.equal(a.critical,false);assert.deepEqual(affixRollRange(item,a),{min:lo,max:hi});
      assert.equal(perfectAffixes({...item,affixes:[a]}).length,Number(n===(id==="echoing"?lo:hi)));
    }
    assert.equal(rollAffix({slot:"backpack"},12,()=>0,excluded),null);
  }
  assert.match(affixRollText({},affix("echoing",5)),/Every 5 damaging casts · 4–6, best 4/);
});
test("Echoing compares as off < six casts < four casts and only the fastest equipped interval applies",()=>{
  const s=mine(), slower=neck(6), faster=neck(4);
  assert.equal(equipmentComparison(s,slower).kind,"upgrade");
  s.neck=slower;assert.equal(equipmentComparison(s,faster).kind,"upgrade");
  assert.ok(compareGear(s,faster).some(([label,v])=>label==="Echo interval" && v==="6 casts → 4 casts"));
  s.neck=faster;assert.equal(equipmentComparison(s,slower).kind,"downgrade");
  s.cloak={slot:"cloak",affixes:[affix("echoing",5)]};
  assert.equal(buildStats(s).echoing,4);
});
test("a block primes the next valid weapon hit once and the charge survives reloading",()=>{
  const s=mine();s.offhand={style:"iron-buckler",affixes:[affix("riposting",7)]};
  const attacker=foe(s,"attacker");delete attacker.sleepUntil;
  s.rng=2000;assert.ok(heal(s).events.some(e=>e.type==="block"));assert.equal(s.hero.riposteCharge,7);
  assert.equal(attack(s,"missing").ok,false);
  const saved=JSON.parse(JSON.stringify(s)); saved.rng=0;
  const hits=attack(saved,"attacker").events;
  assert.equal(hits.find(e=>e.kind==="weapon").amount,15);assert.equal(saved.hero.riposteCharge,undefined);
  assert.equal(attack(saved,"attacker").events.find(e=>e.kind==="weapon").amount,8);
});
test("Kindling adds flat damage only to the two burn ticks",()=>{
  const s=mine();s.weapon.rune="tinder";s.weapon.affixes=[affix("kindling",3)];const e=foe(s,"foe");
  assert.equal(attack(s,e.id).events.find(h=>h.kind==="weapon").amount,8);
  for(let i=0;i<2;i++) assert.equal(heal(s).events.find(h=>h.kind==="burn").amount,5);
  assert.equal(e.burning,undefined);
});
test("Echoing repeats only original surviving targets with half damage, one cost and one turn",()=>{
  const s=mine();s.neck=neck(4);const e=foe(s,"target",5,4,200);
  for(let i=0;i<3;i++)assert.ok(!castSpell(s,"cold-bolt",e).events.some(e=>e.type==="echo"));
  heal(s);assert.equal(s.hero.echoCasts,3);
  const loaded=JSON.parse(JSON.stringify(s)), turn=loaded.turn, mana=loaded.hero.mp, out=castSpell(loaded,"cold-bolt",e);
  const hits=out.events.filter(h=>h.kind==="cold");
  assert.equal(hits.length,2);assert.deepEqual(hits.map(h=>h.target),[e.id,e.id]);assert.equal(hits[1].amount,Math.ceil(hits[0].amount/2));
  assert.equal(out.events.filter(e=>e.type==="echo").length,1);assert.equal(loaded.turn,turn+1);
  assert.equal(mana-loaded.hero.mp,SPELLS["cold-bolt"].cost);assert.equal(loaded.hero.echoCasts,0);
});
test("all kill sources feed Reaping, it caps after five kills and a surviving target resets it",()=>{
  const s=mine();s.weapon.affixes=[affix("reaping",3)];
  for(let i=0;i<6;i++){
    const victim=foe(s,"spell"+i,5,4,1);
    assert.ok(castSpell(s,"cold-bolt",victim).ok);
  }
  assert.equal(s.hero.reapingStreak,5);
  const big=foe(s,"big",4,4,80);
  assert.equal(attack(s,big.id).events.find(e=>e.kind==="weapon").amount,23);
  assert.equal(s.hero.reapingStreak,undefined);
  assert.equal(attack(s,big.id).events.find(e=>e.kind==="weapon").amount,8);
});
