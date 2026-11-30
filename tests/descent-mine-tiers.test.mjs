import assert from "node:assert/strict";
import test from "node:test";
import { attack, createGame, enterEndless, enterFromTown, enterRift, mineHuntPreview, portal, upgradeMineLayout, useCurrentStairs } from "../src/descent/game.js";
import { rollGear } from "../src/descent/gear-catalog.js";
import { selectHero } from "../src/descent/lodge.js";
import { MINE_TIERS, mineAccess } from "../src/descent/mine-difficulty.js";
import { outfitterRack } from "../src/descent/outfitter.js";
import { townDoors } from "../src/descent/town-layout.js";

const reload = state => JSON.parse(JSON.stringify(state));
function entrance(state) {
  state.area = "town";
  Object.assign(state.hero, townDoors.E);
  return state;
}
function stairs(state, down = true) {
  Object.assign(state.hero, down ? state.mine.exit : state.mine.entry);
  assert.ok(useCurrentStairs(state).ok);
}
function defeat(state, foe) {
  for (const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const x = foe.x + dx, y = foe.y + dy;
    if (!".r=<>".includes(state.mine.map[y]?.[x] ?? "#")) continue;
    Object.assign(state.hero,{x,y});
    foe.hp = 1;
    const outcome = attack(state, foe.id);
    assert.ok(outcome.events.some(e => e.type === "kill" && e.target === foe.id));
    return outcome.events;
  }
  assert.fail("Could not stand beside the staged enemy");
}
function clearFloor(state) {
  state.mine.enemies = state.mine.enemies.slice(0,1);
  return defeat(state, state.mine.enemies[0]);
}

test("the final enemy unlocks the next mine tier once, leaving the choice to the hero", () => {
  const state = entrance(createGame(779));
  const original = reload(state);
  assert.equal(enterFromTown(state,"tier3").ok,false);
  assert.deepEqual(reload(state),original);
  assert.deepEqual(mineAccess(state,"winch"),{unlocked:2,selected:1});
  for (const rule of MINE_TIERS.slice(1)) {
    entrance(state);
    assert.ok(enterFromTown(state,rule.id).ok);
    const foes = state.mine.enemies.slice(0,2);
    state.mine.enemies = foes.slice();
    assert.ok(!defeat(state,foes[0]).some(e=>e.type==="mine-tier"));
    assert.equal(mineAccess(state,"winch").unlocked,rule.tier);
    const events = defeat(state,foes[1]).filter(e=>e.type==="mine-tier");
    const next = Math.min(5,rule.tier+1);
    assert.deepEqual(events,rule.tier < 5 ? [{type:"mine-tier",region:"winch",tier:next}] : []);
    assert.deepEqual(mineAccess(reload(state),"winch"),{unlocked:next,selected:rule.tier});
    assert.deepEqual(mineAccess(state,"cut"),{unlocked:2,selected:1});
    assert.equal(outfitterRack(state).difficulty,rule.id);
    assert.ok(outfitterRack(state).offers.every(o=>o.item.level===state.floor+rule.itemLevelBonus));
    assert.ok(portal(state).ok);
    entrance(state);
    assert.ok(enterFromTown(state,rule.id).ok);
    assert.ok(!clearFloor(state).some(e=>e.type==="mine-tier"));
  }
  entrance(state);
  assert.ok(enterFromTown(state,"normal").ok);
  clearFloor(state);
  assert.equal(outfitterRack(state).difficulty,"tier5");
  assert.deepEqual(mineAccess(state,"winch"),{unlocked:5,selected:1});
  entrance(state);
  assert.ok(selectHero(state,2,()=>createGame(14)));
  assert.deepEqual(mineAccess(state,"winch"),{unlocked:2,selected:1});
  assert.ok(selectHero(state,1));
  assert.deepEqual(mineAccess(state,"winch"),{unlocked:5,selected:1});
});

test("each first-floor gear preview matches the roll bounds and enemy scaling without using the dungeon seed", () => {
  const origin = entrance(createGame(779));
  origin.reachedThemes = ["winch","cut"];
  origin.mineTiers.cut = {unlocked:5,selected:1};
  let base;
  for (const rule of MINE_TIERS) {
    const state = structuredClone(origin);
    const preview = mineHuntPreview(state,"cut",rule.id);
    assert.deepEqual(state,origin);
    assert.ok(enterFromTown(state,rule.id,"cut").ok);
    assert.equal(preview.floor,state.floor);
    assert.equal(rollGear(state,"low","weapon",()=>0).base,preview.min);
    assert.equal(rollGear(state,"high","weapon",n=>n-1).base,preview.max);
    base ??= state;
    assert.deepEqual(state.mine.map,base.mine.map);
    assert.deepEqual(state.mine.enemies.map(e=>e.maxHp),base.mine.enemies.map(e=>Math.ceil(e.maxHp*rule.lifeMultiplier)));
  }
  // Same floor-1 rat, approach and hero armor measure incoming damage.
  origin.mineTiers.winch = {unlocked:5,selected:1};
  let normalHp;
  for (const rule of MINE_TIERS) {
    const state = structuredClone(origin);
    assert.ok(enterFromTown(state,rule.id).ok);
    const first = state.mine.enemies[0];
    Object.assign(state.hero,{x:first.x-1,y:first.y});
    assert.ok(attack(state,first.id).events.some(e=>e.target==="hero"));
    normalHp ??= state.hero.hp;
    assert.equal(state.hero.hp,normalHp-rule.damageBonus);
  }
});

test("neighboring regions cap the chosen hunt tier and retain it after an unlock, reload, or backtrack", () => {
  let state = entrance(createGame(30));
  state.mineTiers.winch = {unlocked:4,selected:2};
  assert.ok(enterFromTown(state,"tier4").ok);
  const boundary = state.descent.lengths[0];
  while (state.floor < boundary) stairs(state);
  const winchHp = state.mine.enemies[0].maxHp;
  stairs(state);
  assert.equal(state.mine.style,"cut");
  assert.equal(state.descent.difficulty,"hard");
  const cutChoice = mineAccess(state,"cut").selected;
  assert.ok(clearFloor(state).some(e=>e.type==="mine-tier" && e.region==="cut" && e.tier===3));
  assert.equal(mineAccess(state,"cut").selected,cutChoice);
  state = reload(state);
  upgradeMineLayout(state);
  stairs(state);
  assert.equal(state.descent.difficulty,"hard");
  stairs(state,false);
  assert.equal(state.mine.enemies.length,0);
  stairs(state,false);
  assert.equal(state.descent.difficulty,"tier4");
  assert.equal(state.mine.enemies[0].maxHp,winchHp);
  // Stock reconstruction must use each cleared floor's own frozen difficulty.
  state.mine.enemies = [];
  delete state.outfitter;
  assert.equal(outfitterRack(state).floor,boundary);
  assert.equal(outfitterRack(state).difficulty,"tier4");
  entrance(state);
  assert.ok(enterFromTown(state,"tier3","cut").ok);
  assert.equal(state.descent.difficulty,"tier3");
});

test("legacy saves credit proven Hard clears including the mine stored behind side trips", () => {
  for (const side of ["campaign","rift","endless"]) {
    const state = entrance(createGame(23));
    state.deepest = 12;
    delete state.mineTiers;
    state.descent.difficulty = "hard";
    state.descent.visited[6] = {style:"cut",enemies:[],traps:[],caches:[]};
    if (side === "rift") assert.ok(enterRift(state,1).ok);
    if (side === "endless") {
      state.riftsById = {binding:{completed:true}};
      assert.ok(enterEndless(state).ok);
    }
    const rng = state.rng;
    upgradeMineLayout(state);
    assert.equal(state.rng,rng);
    assert.deepEqual(mineAccess(state,"cut"),{unlocked:3,selected:2});
    assert.deepEqual(mineAccess(state,"winch"),{unlocked:2,selected:2});
    if (side !== "campaign") {
      const before = structuredClone(state.mineTiers);
      assert.ok(!clearFloor(state).some(e=>e.type==="mine-tier"));
      assert.deepEqual(state.mineTiers,before);
    }
  }
  // A Hard shop record can outlast its map. Floor 2 uniquely identifies
  // Cinder Winch. Floor 4 might have been Winch or Cut, so it credits neither.
  for (const [floor,unlocked] of [[2,3],[4,2]]) {
    const state = createGame(17);
    delete state.mineTiers;
    state.outfitter = {difficulty:"hard",floor};
    upgradeMineLayout(state);
    assert.deepEqual(mineAccess(state,"winch"),{unlocked,selected:1});
    assert.equal(mineAccess(state,"cut").unlocked,2);
  }
});
