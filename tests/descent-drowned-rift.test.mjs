import assert from "node:assert/strict";
import test from "node:test";
import { attack, createGame, enterFromTown, enterRift, heal, leaveRift, portal, riftAvailable, useCurrentStairs } from "../src/descent/game.js";
import { activeRiftId, restoreKeeperBests, riftAccess, RIFT_TIERS } from "../src/descent/rift.js";
import { GEAR_CATALOG, rollGear } from "../src/descent/gear-catalog.js";

import { roll } from "../src/descent/random.js";

const entrance = state => Object.assign(state.hero, {x:10,y:4});
const tile = ({x,y}) => ({x,y});
const reload = state => JSON.parse(JSON.stringify(state));

function townFromCut() {
  const state = createGame(21);
  entrance(state);
  assert.equal(enterRift(state,1,"cut").ok,false);
  assert.ok(enterFromTown(state,"continue").ok);
  while (state.mine.style !== "cut") {
    assert.equal(riftAvailable(state,"cut"),false);
    Object.assign(state.hero,state.mine.exit);
    assert.ok(useCurrentStairs(state).ok);
  }
  state.mine.enemies = [];
  Object.assign(state.hero,state.mine.exit);
  assert.ok(portal(state).ok);
  entrance(state);
  return state;
}

function clear(state, id, tier, extraTurns = 0) {
  entrance(state);
  assert.ok(enterRift(state,tier,id).ok);
  for (const stage of [0,1,2]) {
    state = reload(state);
    assert.equal(activeRiftId(state),id);
    assert.equal(state.mine.style,id);
    const foe = state.mine.enemies[0];
    Object.assign(state.hero,{x:foe.x - 1,y:foe.y});
    if (id === "cut") assert.equal(foe.kind,["cut-lancer","cut-charger","sluice-warden"][stage]);
    if (stage === 2) {
      for (let n = 0; n < extraTurns; n++) {
        state.hero.hp = state.hero.maxHp - 4;
        state.hero.mp = state.hero.maxMp;
        assert.ok(heal(state).ok);
      }
    }
    foe.hp = 1;
    const kill = attack(state,foe.id);
    assert.ok(kill.events.some(event => event.type === "rift-reward" && event.riftId === id));
    const drop = state.mine.drops.find(drop => drop.id.startsWith("rift-loot-"));
    assert.ok(GEAR_CATALOG[drop.item.style]);
    assert.equal(drop.item.level,RIFT_TIERS[tier - 1].itemLevel);
    if (stage === 2) assert.ok(["rare","unique","set"].includes(drop.item.rarity));
    Object.assign(state.hero,state.mine.exit);
    assert.ok(useCurrentStairs(state).ok);
  }
  assert.equal(state.lastHaul.riftId,id);
  assert.equal(state.lastHaul.riftTier,tier);
  return state;
}

test("Drowned stairs unlock from a first visit and stay available after replacing a legacy descent", () => {
  const state = townFromCut();
  delete state.reachedThemes;
  assert.ok(riftAvailable(state,"cut"));
  assert.ok(enterFromTown(state,"normal","winch").ok);
  assert.equal(state.mine.style,"winch");
  assert.ok(riftAvailable(reload(state),"cut"));
});

test("Cut and Cinder tiers, last clears and bests stay independent across all five tiers and reloads", () => {
  let state = townFromCut();
  const mine = structuredClone(state.mine), returnTile = tile(state.returnTile);
  state = clear(state,"winch",1,1);
  assert.deepEqual(riftAccess(state,"cut"),{unlocked:1,selected:1});
  const cinder = structuredClone(riftAccess(state,"winch"));
  for (const {tier} of RIFT_TIERS) {
    entrance(state);
    assert.equal(enterRift(state,tier+1,"cut").ok,false);
    assert.equal(riftAccess(state,"cut").unlocked,tier);
    state = clear(state,"cut",tier);
    assert.equal(state.lastHaul.previousKeeperTurns,null);
    assert.equal(state.lastHaul.bestKeeperTurns,1);
    assert.deepEqual(riftAccess(state,"cut"),{unlocked:Math.min(tier+1,5),selected:tier});
    assert.deepEqual(riftAccess(state,"winch"),cinder);
  }
  state = clear(state,"cut",1,2);
  assert.equal(state.lastHaul.previousKeeperTurns,1);
  assert.equal(state.lastHaul.keeperTurns,3);
  assert.equal(state.lastHaul.bestKeeperTurns,1);
  state = clear(state,"winch",1,2);
  assert.equal(state.lastHaul.previousKeeperTurns,2);
  assert.equal(state.lastHaul.bestKeeperTurns,2);
  state = clear(state,"cut",2,1);
  assert.equal(state.lastHaul.previousKeeperTurns,1);
  assert.equal(state.lastHaul.bestKeeperTurns,1);
  assert.deepEqual(state.mine,mine);
  assert.ok(portal(state).ok);
  assert.deepEqual(tile(state.hero),returnTile);
});

test("Cut retreat preserves legacy Cinder records and Cut uses the existing Drowned gear weights", () => {
  let state = townFromCut();
  state.riftDifficulty = "hard";
  state.lastHaul = {rift:"cleared",riftTier:2,keeperTurns:6,previousKeeperTurns:5};
  state.keeperTurnsByTier = {2:6};
  restoreKeeperBests(state);
  const main = state.mine;
  assert.ok(enterRift(state,1,"cut").ok);
  // At the same level both the mine and Rift must consume the same weighted
  // choices. Sample varied rolls to exercise families, affixes and frost runes.
  const styles = new Set(), runes = new Set();
  const riftRandom = {rng:21}, mineRandom = {rng:21};
  for (let i = 0; i < 100; i++) {
    const item = rollGear(state,"test","weapon",n => roll(riftRandom,n));
    const normal = {...state, rift:undefined, mine:main};
    assert.deepEqual(item,rollGear(normal,"test","weapon",n => roll(mineRandom,n)));
    styles.add(item.style);
    runes.add(item.rune);
  }
  assert.ok(styles.has("shaft-bow") && runes.has("rime"));
  state = reload(state);
  assert.ok(leaveRift(state).ok);
  assert.deepEqual(riftAccess(state,"winch"),{unlocked:3,selected:2});
  assert.deepEqual(state.keeperBestTurnsByTier,{2:5});
  assert.deepEqual(riftAccess(state,"cut"),{unlocked:1,selected:1});
});
