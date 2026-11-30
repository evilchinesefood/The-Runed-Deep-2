import test from "node:test";
import assert from "node:assert/strict";
import { createGame, step } from "../src/descent/game.js";
import { buildStats } from "../src/descent/gear.js";
import { compareGear } from "../src/descent/pack.js";
import { recordTurn } from "../src/descent/turn-history.js";
import { warningText } from "../src/descent/enemy-warnings.js";
import { AFFIXES, affixRollText, rollAffix } from "../src/descent/loot-rules.js";

const ring = (affix, value) => ({slot:"ring", style:"iron-band", name:"Ward Ring",
  id:affix + value, affixes:[{id:affix,value}]});

function chamber() {
  const state = createGame(31);
  Object.assign(state, {area:"mine", floor:17, torso:null, offhand:null});
  Object.assign(state.hero, {x:2,y:3,hp:80,maxHp:80});
  Object.assign(state.mine, {map:["########",...Array(5).fill("#......#"),"########"],
    enemies:[], drops:[], traps:[], caches:[]});
  return state;
}

test("ward rolls use eligible slots and display both sides of an elemental tradeoff", () => {
  const state = chamber(), old = ring("coldward",25), found = ring("fireward",20);
  state.ring1 = old;
  const changes = compareGear(state,found,"ring1");
  assert.ok(changes.some(([key,value]) => key === "Fire resistance" && value === "0% → 20% (+20)"));
  assert.ok(changes.some(([key,value]) => key === "Cold resistance" && value === "25% → 0% (−25)"));
  assert.match(affixRollText(found,found.affixes[0]),/20% fire resistance.*10–25%/);
  const excluded = Object.keys(AFFIXES).filter(id=>id !== "fireward");
  assert.equal(rollAffix(found,17,n=>n-1,excluded).value,25);
  assert.equal(rollAffix({slot:"weapon"},17,()=>0,excluded),null);
});

test("telegraphed fire and cold hits respect only matching equipped wards, including on reload", () => {
  for (const [element,kind,attack] of [["fire","glassworks-bombardier","bombardier"],["cold","cloister-lancer","lancer"]]) {
    function receive(ward) {
      const state = chamber();
      const target = {x:3,y:3};
      state.ring1 = ring(ward,25);
      state.mine.enemies = [{id:"foe",kind,name:"Test foe",x:5,y:3,hp:15,
        intent:{attack,label:"Marked strike",target,tiles:[target]}}];
      assert.match(warningText(state.mine.enemies,state.hero).title,new RegExp(element));
      const restored = JSON.parse(JSON.stringify(state));
      const turn = step(restored,target.x,target.y);
      const hit = turn.events.find(e=>e.type==="hit" && e.target==="hero");
      recordTurn(restored,0,turn);
      assert.equal(restored.hero.hp,80-hit.amount);
      return {hit,log:restored.turnHistory.at(-1).text};
    }
    const matching = receive(element+"ward");
    const other = receive(element==="fire"?"coldward":"fireward");
    assert.equal(matching.hit.element,element);
    assert.equal(matching.hit.prevented,Math.round(other.hit.amount/4));
    assert.equal(matching.hit.amount,other.hit.amount-matching.hit.prevented);
    assert.equal(other.hit.prevented,0);
    assert.match(matching.log,new RegExp(element+" resistance prevented "+matching.hit.prevented+" damage"));
  }
});

test("fire and ice traps share the resistance cap and keep physical traps and minimum hits intact", () => {
  function cross(kind,armor) {
    const s=chamber();
    for(const slot of ["ring1","ring2","neck","cloak"]) s[slot] = ring("fireward",25);
    s.torso = {armor,slot:"torso"};
    assert.equal(buildStats(s).fireResist,75);
    s.mine.traps = [{kind,x:3,y:3}];
    return step(s,3,3).events.find(e=>e.type==="trap");
  }
  assert.equal(cross("flash-vent",0).prevented,9);
  assert.equal(cross("ice-thorns",0).amount,12);
  assert.equal(cross("tripwire",0).amount,12);
  assert.equal(cross("flash-vent",100).amount,1);
});
