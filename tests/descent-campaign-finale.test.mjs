import test from "node:test";
import assert from "node:assert/strict";
import { attack, createGame, enterRift, enterFinale, heal, leaveRift, portal, upgradeMineLayout, useCurrentStairs } from "../src/descent/game.js";
import { campaignSeals, campaignComplete, SEAL_RIFTS, riftAccess, riftDefinition } from "../src/descent/rift.js";

const ids = ["winch","cut","barrow","cloister"];
const reload = state => JSON.parse(JSON.stringify(state));
const entrance = state => Object.assign(state.hero,{x:10,y:4});
const point = ({x,y}) => ({x,y});

function oldCampaign() {
  const state = createGame(912);
  state.deepest = 16;
  state.reachedThemes = ids.slice();
  state.riftProgress = {unlocked:4,selected:3};
  state.riftsById = {
    cut:{riftProgress:{unlocked:3,selected:1},keeperBestTurnsByTier:{1:7}},
    barrow:{riftProgress:{unlocked:2,selected:1},keeperTurnsByTier:{1:6}},
  };
  const row = state.mine.map.findIndex(row => row.includes("."));
  state.returnTile = {x:state.mine.map[row].indexOf("."),y:row};
  entrance(state);
  return state;
}

function standByBoss(s) {
  const foe = s.mine.enemies[0];
  for (const [dx,dy] of [[-1,0],[1,0],[0,1],[0,-1]]) {
    const x = foe.x + dx, y = foe.y + dy;
    if (".=r".includes(s.mine.map[y]?.[x] ?? "#")) {
      Object.assign(s.hero,{x,y});
      return foe;
    }
  }
  assert.fail("No adjacent tile for combat");
}

function kill(s) {
  const foe = standByBoss(s);
  foe.hp = 1;
  assert.ok(attack(s,foe.id).ok);
  assert.equal(s.mine.enemies.length,0);
}

function clearCloister(s) {
  entrance(s);
  assert.ok(enterRift(s,1,"cloister").ok);
  for (let i=0;i<3;i++) {
    kill(s);
    Object.assign(s.hero,s.mine.exit);
    assert.ok(useCurrentStairs(s).ok);
  }
}

test("the last binding needs four distinct seals, including earlier tier clears", () => {
  const fresh = createGame(311);
  fresh.deepest = 25;
  fresh.reachedThemes = ids.slice();
  fresh.riftDifficulty = "hard";
  entrance(fresh);
  assert.deepEqual(campaignSeals(fresh),[]);
  assert.deepEqual(SEAL_RIFTS,ids);
  assert.equal(riftDefinition("binding").encounters.length,1);
  for (const begin of [() => enterFinale(fresh), () => enterRift(fresh,1,"binding")]) {
    const before = reload(fresh);
    assert.equal(begin().ok,false);
    assert.deepEqual(fresh,before);
  }
  const s = oldCampaign();
  assert.deepEqual(campaignSeals(s),ids.slice(0,3));
  assert.equal(enterFinale(s).ok,false);
  clearCloister(s);
  assert.equal(s.lastHaul.sealEarned,"cloister");
  assert.deepEqual(campaignSeals(reload(s)),ids);
  clearCloister(s);
  assert.equal(s.lastHaul.sealEarned,undefined);
  assert.deepEqual(campaignSeals(s),ids);
  assert.equal(enterFinale(s).ok,false); // At the Stag, away from the entrance.
  entrance(s);
  assert.ok(enterFinale(s).ok);
  assert.equal(s.rift.id,"binding");
  assert.equal(s.rift.stage,0);
  assert.equal(s.rift.keeperEntryTurn,s.turn);
  assert.equal(s.mine.enemies[0].kind,"chaincutter");
  assert.equal(s.mine.enemies[0].riftRank,"boss");
  assert.equal(campaignComplete(s),false);
});

test("pre-tier Cinder victory persists as a seal after the old haul is replaced", () => {
  const s = createGame(91);
  s.lastHaul = {rift:"cleared"};
  upgradeMineLayout(s);
  s.lastHaul = null;
  assert.deepEqual(campaignSeals(reload(s)),["winch"]);
});

test("a binding retreat, death, first kill and rematch preserve the mine and Rift records", () => {
  let s = oldCampaign();
  s.riftsById.cloister = {riftProgress:{unlocked:2,selected:1},keeperTurnsByTier:{1:9}};
  const home = point(s.returnTile), mine = reload(s.mine), descent = reload(s.descent);
  const ladders = ids.map(id => reload(riftAccess(s,id)));
  for (const mode of ["retreat","death","first","rematch"]) {
    entrance(s);
    assert.ok(enterFinale(s).ok);
    s = reload(s);
    Object.assign(s.hero,s.mine.exit);
    assert.equal(useCurrentStairs(s).ok,false);
    if (mode === "retreat") {
      assert.equal(portal(s).interaction,"rift-retreat");
      assert.ok(leaveRift(s).ok);
      assert.equal(s.lastHaul.rift,"retreated");
    } else if (mode === "death") {
      const foe = standByBoss(s);
      s.hero.hp = 1;
      const target = point(s.hero);
      foe.intent = {attack:"chain-rake",label:"Chain Rake",target,tiles:[target]};
      assert.ok(attack(s,foe.id).events.some(e => e.type === "death"));
      assert.equal(s.lastHaul.rift,"defeated");
    } else {
      standByBoss(s);
      if (mode === "rematch") {
        s.hero.hp = s.hero.maxHp - 5;
        assert.ok(heal(s).ok);
      }
      kill(s);
      assert.ok(campaignComplete(reload(s))); // Victory survives quitting before claiming.
      s = reload(s);
      assert.ok(leaveRift(s).ok);
      assert.equal(s.lastHaul.rift,"cleared");
      assert.equal(s.lastHaul.campaignCompleted,mode === "first" ? true : undefined);
      assert.equal(s.lastHaul.keeperTurns,mode === "first" ? 1 : 2);
      assert.equal(s.lastHaul.previousKeeperTurns,mode === "first" ? null : 1);
      assert.equal(s.lastHaul.bestKeeperTurns,1);
      const reward = s.pack.find(i => i.id.startsWith("rift-loot-") && s.lastHaul.itemIds.includes(i.id));
      assert.equal(reward.level,16);
      assert.ok(["rare","set","unique"].includes(reward.rarity));
    }
    assert.equal(s.area,"town");
    assert.equal(s.lastHaul.riftId,"binding");
    assert.equal(s.lastHaul.riftTier,undefined);
    assert.equal(s.lastHaul.unlockedRiftTier,undefined);
    assert.equal(s.riftsById.binding?.riftProgress,undefined);
    assert.deepEqual(ids.map(id => riftAccess(s,id)),ladders);
    assert.deepEqual(s.riftsById.cut.keeperBestTurnsByTier,{1:7});
    assert.equal(campaignComplete(s),["first","rematch"].includes(mode));
    assert.deepEqual(s.mine,mine);
    assert.deepEqual(s.descent,descent);
    assert.deepEqual(s.returnTile,home);
  }
  assert.ok(portal(s).ok);
  assert.deepEqual(point(s.hero),home);
});
