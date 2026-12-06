import test from "node:test";
import assert from "node:assert/strict";
import {createGame,step,heal,attack} from "../src/descent/game.js";
import {buildStats,dropFigure,equipPlan,equipItem,projectEquipment} from "../src/descent/gear.js";
function mine() {
  const s=createGame(67);s.area="mine";
  Object.assign(s.mine,{map:["##########",...Array(7).fill("#........#"),"##########"],enemies:[],traps:[],caches:[],drops:[]});
  Object.assign(s.hero,{x:3,y:4,hp:60,maxHp:100,mp:80,maxMp:80,attributes:{}});
  s.weapon={id:"sword",slot:"weapon",style:"watch-sword",base:8};
  return s;
}
function foe(s,id,x,y,hp=60,asleep=true){
  const f={id,kind:"kobold",name:id,x,y,hp,maxHp:hp};
  if(asleep) f.sleepUntil=999;
  s.mine.enemies.push(f);return f;
}
const item=(style,props={})=>({id:style,style,...props});
const bow=item("shaft-bow",{base:8});
const quiver=item("shaft-quiver",{unique:"forked-string"});

test("quivers fit bows in both equip orders and stow when swapping to a melee weapon",()=>{
  const s=mine(),shield=item("iron-buckler");
  s.offhand=shield;
  assert.match(equipPlan(s,quiver).error,/bow/);
  assert.ok(equipItem(s,bow).displaced.includes(shield));
  equipItem(s,quiver);
  const bow2={...bow,id:"second"};
  assert.equal(projectEquipment(s,bow2).offhand.id,quiver.id);equipItem(s,bow2);
  assert.match(equipPlan(s,shield).error,/one-handed/);
  const sword=item("watch-sword");
  const projected=projectEquipment(s,sword);
  assert.equal(projected.offhand,null);
  equipItem(s,sword);
  assert.ok(s.pack.some(i=>i.id===quiver.id));
  assert.deepEqual(s.offhand,projected.offhand);
});

test("Ashwake lights only the first pursuer and the ember expires after one decision",()=>{
  const s=mine();s.cloak=item("shaft-cloak",{unique:"ashwake"});
  s.mine.map=s.mine.map.map((r,i)=>i===4?r:"#".repeat(r.length));
  const f=foe(s,"pursuer",4,4,60,false);
  const moved=step(s,2,4);
  assert.equal(moved.events.filter(e=>e.type==="ash-ember").length,1);
  assert.equal(moved.events.filter(e=>e.via==="ashwake").length,1);
  assert.equal(s.mine.ashEmber,undefined);
  assert.equal(f.burning.remaining,2);assert.equal(f.hp,60);
  const paused=mine();paused.cloak=s.cloak;foe(paused,"sleeping",4,4);
  step(paused,2,4);assert.equal(paused.mine.ashEmber.x,3);
  const loaded=JSON.parse(JSON.stringify(paused));heal(loaded);
  assert.equal(loaded.mine.ashEmber,undefined);
  const quiet=mine();quiet.cloak=s.cloak;step(quiet,2,4);
  assert.equal(quiet.mine.ashEmber,undefined);
});

test("the third arrow forks forward to two visible foes, survives reload and never hits the hero's flank",()=>{
  const s=mine();s.weapon=bow;s.offhand={...quiver};s.hero.x=2;
  const primary=foe(s,"primary",4,4,200);
  foe(s,"above",5,3);foe(s,"below",5,5);foe(s,"flank",3,3);
  for(let i=0;i<2;i++) {
    primary.sleepUntil=999;
    assert.ok(!attack(s,primary.id).events.some(e=>e.kind==="forked-arrow"));
    Object.assign(primary,{x:4,y:4});
  }
  assert.equal(s.offhand.forkShots,2);
  const loaded=JSON.parse(JSON.stringify(s));
  const arrows=attack(loaded,primary.id).events.filter(e=>e.kind==="forked-arrow");
  assert.deepEqual(arrows.map(e=>e.target),["above","below"]);
  assert.ok(arrows.every(e=>e.amount===4));assert.equal(loaded.offhand.forkShots,0);
});

test("two Thornward pieces prime one strike; three pierce on retaliation and on spending the charge",()=>{
  for(const pieces of [2,3]){
    const s=mine();s.rng=2000;s.offhand=item("briar-buckler",{set:"thornward"});s.hands=item("grip-gloves",{set:"thornward"});
    if(pieces===3)s.cloak=item("shaft-cloak",{set:"thornward"});
    const lead=foe(s,"source",4,4,100,false),back=foe(s,"behind",5,4);
    back.staggered = true;
    const blocked=heal(s);const thorns=buildStats(s).thorns;
    assert.ok(blocked.events.some(e=>e.type==="block"));assert.equal(s.hero.thornCharge,thorns);
    const pierce = pieces === 3 ? thorns : 0;
    assert.equal(back.hp,60-pierce);
    lead.recovering = back.recovering = true;
    s.rng=0;
    const strike=attack(s,lead.id);
    assert.equal(strike.events.find(e=>e.kind==="weapon").amount,8+thorns);
    assert.equal(strike.events.filter(e=>e.kind==="thorn-pierce").length,pieces===3?1:0);
    assert.equal(back.hp,60-2*pierce);
    assert.equal(s.hero.thornCharge,undefined);
    // An uncharged hit alone never pierces; the ensuing enemy retaliation does.
    const next = attack(s,lead.id);
    assert(!next.events.some(e => e.type === "thorn-charge"));
    const incoming = next.events.findIndex(e => e.type === "hit" && e.target === "hero");
    assert(incoming >= 0);
    assert(!next.events.slice(0,incoming).some(e => e.kind === "thorn-pierce"));
    assert.equal(next.events.slice(incoming).filter(e => e.kind === "thorn-pierce").length,pieces === 3 ? 1 : 0);
    assert.equal(dropFigure(s.hands),"thornward-gauntlets");
  }
});

test("a hook pulls a surviving target across a free tile and Crushing hits both foes on collision",()=>{
  const s=mine();
  s.weapon=item("chain-hook",{base:12});
  const target=foe(s,"far",6,4,100);
  const pull=attack(s,target.id);
  assert.equal(pull.events.find(e=>e.type==="move" && e.target==="far").x,5);
  assert.equal(pull.events.some(e=>e.type==="arrow"),false);
  assert.ok(pull.events.some(e=>e.type==="hook"));
  // The surviving foe can pursue during its own turn. Reset the formation
  // to exercise the occupied landing tile on the next two strikes.
  target.x=5;target.y=4;
  const blocker=foe(s,"blocker",4,4,100);
  assert.equal(attack(s,target.id).events.some(e=>e.kind==="collision"),false);
  target.x=5;target.y=4;
  s.hands=item("grip-gloves",{affixes:[{id:"crushing",value:50}]});
  const collision=attack(s,target.id).events.filter(e=>e.type==="hit" && e.kind==="collision");
  assert.deepEqual(collision.map(e=>[e.target,e.amount]),[["far",6],["blocker",6]]);
  assert.equal(blocker.hp,94);
});

test("a hook cannot pull through a stair, past its reach, or into the hero",()=>{
  const s=mine();s.weapon=item("chain-hook",{base:8});
  const target=foe(s,"far",7,4);
  assert.equal(attack(s,target.id).ok,false);
  target.x=6;s.mine.map[4]="#....>...#";
  assert.equal(attack(s,target.id).events.some(e=>e.type==="pull"),false);
  target.x=4;
  assert.equal(attack(s,target.id).events.some(e=>e.type==="pull"),false);
});
