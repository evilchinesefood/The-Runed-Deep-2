import assert from "node:assert/strict";
import test from "node:test";
import { attack, createGame, enterFromTown, enterRift, heal, leaveRift, portal, riftAvailable, useCurrentStairs } from "../src/descent/game.js";
import { activeRiftId, campaignSeals, restoreKeeperBests, riftAccess, RIFT_TIERS } from "../src/descent/rift.js";
import { GEAR_CATALOG, riftWeaponRange, rollGear, rollStrongboxGear } from "../src/descent/gear-catalog.js";

import { roll } from "../src/descent/random.js";

const entrance = state => Object.assign(state.hero, {x:10,y:4});
const tile = ({x,y}) => ({x,y});
const reload = state => JSON.parse(JSON.stringify(state));

function townFromSection(id = "cut") {
  const state = createGame(21);
  entrance(state);
  assert.equal(enterRift(state,1,id).ok,false);
  assert.ok(enterFromTown(state,"continue").ok);
  while (state.mine.style !== id) {
    assert.equal(riftAvailable(state,id),false);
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
    const kinds = {
      winch:["kobold-slinger","winch-bombardier","bell-keeper"],
      cut:["cut-lancer","cut-charger","sluice-warden"],
      barrow:["barrow-bombardier","barrow-chanter","cairn-king"],
      cloister:["cloister-slinger","cloister-charger","rime-cantor"],
      glassworks:["glassworks-lancer","glassworks-bombardier","kiln-regent"],
      stormroot:["stormroot-charger","stormroot-chanter","briar-matron"],
    };
    assert.equal(foe.kind,kinds[id][stage]);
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
    const firstTierLevel = {cut:5,barrow:9,cloister:13,glassworks:17,stormroot:21}[id] ?? 4;
    const expectedLevel = firstTierLevel + (tier - 1) * 4;
    assert.equal(drop.item.level,expectedLevel);
    assert.equal(riftWeaponRange(state,tier,id).min,3 + 2 * expectedLevel);
    if (stage === 2) assert.ok(["rare","unique","set"].includes(drop.item.rarity));
    Object.assign(state.hero,state.mine.exit);
    assert.ok(useCurrentStairs(state).ok);
  }
  assert.equal(state.lastHaul.riftId,id);
  assert.equal(state.lastHaul.riftTier,tier);
  return state;
}

test("Drowned stairs unlock from a first visit and stay available after replacing a legacy descent", () => {
  const state = townFromSection();
  delete state.reachedThemes;
  assert.ok(riftAvailable(state,"cut"));
  assert.ok(enterFromTown(state,"normal","winch").ok);
  assert.equal(state.mine.style,"winch");
  assert.ok(riftAvailable(reload(state),"cut"));
});

test("Cut and Cinder tiers, last clears and bests stay independent across all five tiers and reloads", () => {
  let state = townFromSection();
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
  let state = townFromSection();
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

for (const id of ["barrow","cloister"]) test(id + " has five independent tiers, boss records and a return to the original floor", () => {
  let state = townFromSection(id);
  const home = tile(state.returnTile), originalMine = structuredClone(state.mine);
  state = clear(state,"winch",1,1);
  state = clear(state,"cut",1,2);
  if (id === "cloister") state = clear(state,"barrow",1,1);
  const otherRifts = structuredClone(state.riftsById);
  for (const {tier} of RIFT_TIERS) {
    entrance(state);
    assert.equal(enterRift(state,tier+1,id).ok,false);
    state = clear(state,id,tier);
    assert.equal(state.lastHaul.previousKeeperTurns,null);
    assert.deepEqual(riftAccess(state,id),{selected:tier,unlocked:Math.min(5,tier+1)});
  }
  state = clear(state,id,1,1);
  assert.equal(state.lastHaul.previousKeeperTurns,1);
  assert.equal(state.lastHaul.bestKeeperTurns,1);
  assert.equal(state.lastHaul.keeperTurns,2);
  for (const [other, history] of Object.entries(otherRifts)) assert.deepEqual(state.riftsById[other],history);
  assert.deepEqual(state.keeperBestTurnsByTier,{1:2});
  assert.deepEqual(riftAccess(state,"winch"),{selected:1,unlocked:2});
  assert.deepEqual(state.mine,originalMine);
  assert.ok(portal(state).ok);
  assert.deepEqual(tile(state.hero),home);
});

test("Barrow rift rewards use the ordinary Barrow families, curses and affixes at the tier item level", () => {
  const state = townFromSection("barrow");
  const burialFloor = state.mine;
  assert.ok(enterRift(state,1,"barrow").ok);
  const ordinary = {...state, mine:burialFloor, rift:undefined, floor:9};
  const inRift = {rng:103}, inMine = {rng:103}, samples = [];
  for (let i = 0; i < 200; i++) {
    const item = rollGear(state,"example","weapon",n => roll(inRift,n));
    assert.deepEqual(item,rollGear(ordinary,"example","weapon",n => roll(inMine,n)));
    samples.push(item);
  }
  assert.ok(samples.some(item => item.style === "barrow-cleaver"));
  assert.ok(samples.some(item => item.cursed));
  assert.ok(samples.some(item => item.affixes?.some(affix => affix.id === "sanguine")));
});

test("Cantor rewards use the same jewelry, rune and unique rolls as Cloister strongboxes", () => {
  const state = townFromSection("cloister");
  const home = state.mine;
  assert.ok(enterRift(state,1,"cloister").ok);
  const normal = {...state, mine:home, rift:undefined, floor:13};
  const inRift = {rng:91}, inMine = {rng:91};
  const uniques = new Set(), runes = new Set();
  for (let i = 0; i < 300; i++) {
    const item = rollStrongboxGear(state,"reward",n => roll(inRift,n));
    assert.deepEqual(item,rollStrongboxGear(normal,"reward",n => roll(inMine,n)));
    uniques.add(item.unique);
    runes.add(item.rune);
  }
  for (const id of ["hailstone","stormglass"]) assert.ok(uniques.has(id));
  for (const id of ["shard","conduit","storm"]) assert.ok(runes.has(id));
});

test("late Rift clears keep separate tier records, award no campaign seals and resume the same mine tile", () => {
  let state = townFromSection("stormroot");
  const home = tile(state.returnTile), mine = structuredClone(state.mine);
  for (const id of ["glassworks","stormroot"]) {
    for (const {tier} of RIFT_TIERS) {
      entrance(state);
      assert.equal(enterRift(state,tier+1,id).ok,false);
      state = clear(state,id,tier,0);
      assert.equal(state.lastHaul.previousKeeperTurns,null);
      assert.equal(state.lastHaul.bestKeeperTurns,1);
      assert.equal(state.lastHaul.sealEarned,undefined);
      assert.deepEqual(riftAccess(state,id),{selected:tier,unlocked:Math.min(5,tier+1)});
    }
    if (id === "glassworks") assert.deepEqual(riftAccess(state,"stormroot"),{selected:1,unlocked:1});
  }
  state = clear(state,"glassworks",1,1);
  assert.equal(state.lastHaul.keeperTurns,2);
  assert.equal(state.lastHaul.previousKeeperTurns,1);
  assert.equal(state.lastHaul.bestKeeperTurns,1);
  assert.deepEqual(riftAccess(state,"stormroot"),{selected:5,unlocked:5});
  assert.equal(state.riftsById.stormroot.keeperTurnsByTier[1],1);
  assert.deepEqual(campaignSeals(state),[]);
  assert.deepEqual(state.mine,mine);
  assert.ok(portal(state).ok);
  assert.deepEqual(tile(state.hero),home);
});

for (const [id, depth] of [["glassworks",17],["stormroot",21]]) {
  test(id + " rewards use ordinary regional loot weights at its own starting level", () => {
    const state = townFromSection(id);
    const mine = state.mine;
    assert.ok(enterRift(state,1,id).ok);
    assert.equal(state.floor,depth);
    const normal = {...state, mine, rift:undefined};
    const inRift = {rng:30}, inMine = {rng:30}, samples = [];
    for (let i=0;i<300;i++) {
      const item = rollStrongboxGear(state,"reward",n=>roll(inRift,n));
      assert.deepEqual(item,rollStrongboxGear(normal,"reward",n=>roll(inMine,n)));
      samples.push(item);
    }
    const families = id === "glassworks" ? ["kiln-breaker","grip-gloves"] : ["briar-buckler","iron-buckler"];
    for (const family of families) assert.ok(samples.some(item=>item.style === family));
    assert.ok(samples.some(item=>item.rune === (id === "glassworks" ? "tinder" : "iron")));
    state.kills = 11;
    assert.deepEqual(riftWeaponRange(state,1,id),{min:3+2*depth, max:6+2*depth+(id === "glassworks" ? 1 : 0)});
    assert.equal(riftWeaponRange(state,5,id).min,3+2*(depth+16));
  });
}

test("a saved pre-rebalance Cloister keeps its encounter and loot depth until the next entry", () => {
  const state = townFromSection("cloister");
  assert.ok(enterRift(state,1,"cloister").ok);
  // Previous releases stored every seal Rift at depth four. Resume just
  // after the second elite's death, with an unclaimed floor gate.
  state.rift.stage = 1;
  state.floor = state.descent.firstFloor = 4;
  state.mine.enemies = [];
  Object.assign(state.hero,state.mine.exit);
  const resumed = reload(state);
  assert.ok(useCurrentStairs(resumed).ok);
  const cantor = resumed.mine.enemies[0];
  assert.equal(cantor.maxHp,99);
  Object.assign(resumed.hero,{x:cantor.x-1,y:cantor.y});
  cantor.hp = 1;
  assert.ok(attack(resumed,cantor.id).ok);
  const reward = resumed.mine.drops.find(d=>d.id.startsWith("rift-loot-")).item;
  assert.equal(reward.level,4);
  assert.ok(leaveRift(resumed).ok);
  entrance(resumed);
  assert.ok(enterRift(resumed,1,"cloister").ok);
  assert.equal(resumed.floor,13);
  assert.equal(rollGear(resumed,"test","weapon",()=>0).level,13);
  assert.equal(resumed.pack.find(i=>i.id===reward.id).level,4);
});
