import assert from "node:assert/strict";
import test from "node:test";
import { attack, createGame, enterRift, heal, leaveRift, useCurrentStairs } from "../src/descent/game.js";
import { restoreKeeperBests } from "../src/descent/rift.js";
import { createTownUI } from "../src/descent/town-qol-ui.js";

const reload = state => JSON.parse(JSON.stringify(state));

function enterBoss(state, tier) {
  state.deepest = 4;
  Object.assign(state.hero, {x:10, y:4});
  assert.ok(enterRift(state,tier).ok);
  for (let stage = 0; stage < 2; stage++) {
    const foe = state.mine.enemies[0];
    foe.hp = 1;
    Object.assign(state.hero, {x:foe.x - 1, y:foe.y});
    assert.ok(attack(state,foe.id).ok);
    Object.assign(state.hero,state.mine.exit);
    assert.ok(useCurrentStairs(state).ok);
  }
  assert.equal(state.rift.keeperEntryTurn,state.turn);
}

function fight(state, extraActions) {
  const foe = state.mine.enemies[0];
  Object.assign(state.hero, {x:foe.x - 1, y:foe.y, mp:20});
  for (let n = 0; n < extraActions; n++) {
    state.hero.hp = state.hero.maxHp - 4;
    assert.ok(heal(state).ok);
  }
  assert.equal(attack(state,"missing foe").ok,false);
  state = reload(state);
  state.mine.enemies[0].hp = 1;
  assert.ok(attack(state,foe.id).ok);
  state.hero.hp = state.hero.maxHp - 3;
  assert.ok(heal(state).ok); // A valid action taken after the kill.
  assert.ok(leaveRift(state).ok);
  assert.equal(leaveRift(state).ok,false);
  return state;
}

test("only measured kills replace the previous clear for that tier", () => {
  let state = createGame(347);
  for (const [tier, actions, previous] of [[1,2,null],[2,0,null],[1,0,3],[1,0,1]]) {
    enterBoss(state,tier);
    state = fight(state,actions);
    assert.equal(state.lastHaul.keeperTurns,actions+1);
    assert.equal(state.lastHaul.previousKeeperTurns,previous);
    assert.equal(state.keeperTurnsByTier[tier],actions+1);
  }
  const history = structuredClone(state.keeperTurnsByTier);
  enterBoss(state,1);
  assert.ok(leaveRift(state).ok);
  assert.equal(state.lastHaul.keeperTurns,undefined);
  assert.deepEqual(state.keeperTurnsByTier,history);
  enterBoss(state,1);
  const boss = state.mine.enemies[0];
  Object.assign(state.hero,{x:boss.x-1,y:boss.y,hp:1});
  const target = {x:state.hero.x,y:state.hero.y};
  boss.intent = {attack:"clapper-swing",label:"Clapper Swing",target,tiles:[target]};
  assert.ok(attack(state,boss.id).events.some(e => e.type === "death"));
  assert.equal(state.lastHaul.keeperTurns,undefined);
  assert.deepEqual(state.keeperTurnsByTier,history);
  enterBoss(state,1);
  delete state.rift.keeperEntryTurn; // An older mid-fight save has no start timestamp.
  state = fight(state,1);
  assert.equal(state.lastHaul.keeperTurns,undefined);
  assert.deepEqual(state.keeperTurnsByTier,history);
});

test("haul shows first, faster, slower and equal Keeper clears with unlock feedback", () => {
  for (const [previous,turns,expected] of [[null,2,"First recorded clear on Tier 1."],[5,1,"5 turns · 4 fewer this time"],[1,3,"1 turn · 2 more this time"],[2,2,"2 turns · Same pace"]]) {
    const s = createGame(9), lines = [];
    s.lastHaul = {rift:"cleared",riftTier:1,keeperTurns:turns,previousKeeperTurns:previous,unlockedRiftTier:2,itemIds:[],recovered:[],ordinary:0};
    const ui = createTownUI({state:s,show:(tag,title,body)=>{lines.push(tag,title);body();},
      stat:(title,value)=>lines.push(title,value),para:line=>lines.push(line),choice:()=>{}});
    ui.recap();
    assert.ok(lines.includes(expected));
    assert.ok(lines.includes("Cinder Winch Rift · Tier 1"));
    assert.ok(lines.includes("Tier 2 unlocked at the mine entrance."));
  }
});

test("a personal best survives slower clears and reloads independently on each tier", () => {
  let s = createGame(491);
  for (const [tier, actions, expected] of [[1,1,2],[2,2,3],[1,2,2],[1,0,1],[2,2,3]]) {
    enterBoss(s,tier);
    s = fight(s,actions);
    assert.equal(s.keeperBestTurnsByTier[tier],expected);
    assert.equal(s.lastHaul.bestKeeperTurns,expected);
    const rows = [];
    const recap = {...s, lastHaul:{...s.lastHaul,itemIds:[]}};
    createTownUI({state:recap,show:(tag,title,body)=>body(),stat:(k,v)=>rows.push([k,v]),
      para:()=>{},choice:()=>{},detailRows:()=>{}}).recap();
    assert.ok(rows.some(([k,v]) => k === "Keeper fight" && v.endsWith(" · Best " + expected)));
  }
});

test("older saves seed bests only from available same-tier clear times", () => {
  const state = {keeperTurnsByTier:{1:7,2:4},lastHaul:{rift:"cleared",riftTier:1,keeperTurns:7,previousKeeperTurns:6}};
  restoreKeeperBests(state);
  assert.deepEqual(state.keeperBestTurnsByTier,{1:6,2:4});
  assert.equal(state.lastHaul.bestKeeperTurns,6);
  state.lastHaul = {rift:"defeated",riftTier:2};
  restoreKeeperBests(state);
  assert.deepEqual(state.keeperBestTurnsByTier,{1:6,2:4});
  const untimed = {lastHaul:{rift:"cleared"}};
  restoreKeeperBests(untimed);
  assert.deepEqual(untimed.keeperBestTurnsByTier,{});
});
