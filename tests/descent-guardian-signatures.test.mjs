import assert from "node:assert/strict";
import test from "node:test";
import {attack,castSpell,createGame} from "../src/descent/game.js";
import {rollGuardianGear} from "../src/descent/gear-catalog.js";
import {GUARDIAN_SIGNATURES,UNIQUES} from "../src/descent/loot-rules.js";
import {roll} from "../src/descent/random.js";

function arena() {
  const s=createGame(919);
  s.area="mine";
  Object.assign(s.mine,{map:["##########",...Array(7).fill("#........#"),"##########"],traps:[],caches:[],drops:[],enemies:[]});
  Object.assign(s.hero,{x:3,y:3,hp:100,maxHp:100,mp:80,maxMp:80,attributes:{might:0,finesse:0},starterSpell:"magic-arrow"});
  return s;
}
function foe(s,id,x,y,hp=500) {
  const e={id,name:id,kind:"kobold",x,y,hp,maxHp:hp};
  s.mine.enemies.push(e);return e;
}
function wear(s,slot,unique) {s[slot]={id:unique,name:UNIQUES[unique].name,style:UNIQUES[unique].family,unique,base:8,bonus:0};}

test("third toll persists on the weapon, staggers adjacent enemies and interrupts their windups",()=>{
  let s=arena();wear(s,"weapon","bell-hammer");foe(s,"left",2,3);foe(s,"right",4,3);
  assert.equal(attack(s,"left").events.some(e=>e.type==="stagger"),false);
  assert.equal(attack(s,"left").events.some(e=>e.type==="stagger"),false);
  s=JSON.parse(JSON.stringify(s));foe(s,"outside",7,3);
  const turn=attack(s,"right");
  assert.deepEqual(turn.events.filter(e=>e.type==="stagger").map(e=>e.target),["left","right"]);
  assert.ok(s.mine.enemies.filter(e=>e.id!=="outside").every(e=>!e.intent));
  assert.equal(s.weapon.tollHits,0);
});

test("sluice pike pierces only the next two tiles, and doors block the current",()=>{
  for(const closed of [false,true]) {
    const s=arena();wear(s,"weapon","sluice-pike");const lead=foe(s,"lead",4,3);
    if(closed)s.mine.map[3]="#....+...#";else foe(s,"second",5,3);
    foe(s,"third",6,3);foe(s,"outside",7,3);foe(s,"aside",5,4);
    const hits=attack(s,lead.id).events.filter(e=>e.kind==="undertow");
    assert.deepEqual(hits.map(e=>e.target),closed?[]:["second","third"]);
    assert.ok(hits.every(e=>e.amount===4));
  }
});

test("cairn harvest pays once per kill and never overfills Life",()=>{
  const s=arena();wear(s,"cloak","cairn-mantle");s.hero.hp=99;foe(s,"weak",4,3,1);
  const turn=attack(s,"weak");
  assert.equal(turn.events.find(e=>e.type==="heal").amount,1);
  assert.equal(s.hero.hp,100);
});

test("cantor chime freezes an ordinary magic arrow target, then leaves the foe capable of attacking again",()=>{
  const s=arena();wear(s,"neck","cantor-chime");const target=foe(s,"target",4,3);
  assert.ok(castSpell(s,"magic-arrow",target).events.some(e=>e.type==="freeze"&&e.target===target.id));
  assert.equal(attack(s,target.id).events.some(e=>e.type==="freeze"),false);
});

test("each ordinary guardian favors its own signature across tiers alongside shared rare-or-better drops",()=>{
  for(const [guardian,unique] of Object.entries(GUARDIAN_SIGNATURES)) {
    for(const tier of [1,5]) {
      const s={floor:12,mine:{style:guardian},rift:{id:guardian,tier},kills:40,rng:341};
      let matching=0;
      for(let i=0;i<400;i++) {
        const item=rollGuardianGear(s,String(i),guardian,n=>roll(s,n));
        if(item.unique===unique)matching++;
        assert.ok(["rare","unique","set"].includes(item.rarity));
        const firstLevel = {cut:5,barrow:9,cloister:13,glassworks:17,stormroot:21}[guardian] ?? 4;
        assert.equal(item.level,firstLevel + 4 * (tier - 1));
      }
      assert.ok(matching>65 && matching<185,guardian+" "+matching);
    }
  }
});
