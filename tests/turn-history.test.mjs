import test from "node:test";
import assert from "node:assert/strict";
import { recordTurn } from "../src/descent/turn-history.js";

test("a lethal turn keeps damage in order and survives a reload", () => {
  const state = {turn: 30};
  recordTurn(state, 29, {ok:true, events:[{type:"trap",kind:"tripwire",amount:2},{type:"hit",kind:"kobold",target:"hero",amount:3},{type:"death"}]});
  assert.equal(JSON.parse(JSON.stringify(state)).turnHistory[0].text, "Tripwire dealt 2 damage. Kobold hit you for 3. You fell.");
  recordTurn(state, 30, {ok:true, message:"Packed."});
  assert.equal(state.turnHistory.length,1);
  for(let i=0;i<15;i++){state.turn++;recordTurn(state,state.turn-1,{ok:true,message:"Moved."});}
  assert.equal(state.turnHistory.length,10);
});

test("a Shatter kill records its ice shards, follow-up arc and Conduit freeze in order", () => {
  const state = {turn:3};
  recordTurn(state, 2, {ok:true, events:[
    {type:"shatter"}, {type:"hit", kind:"shard", target:"rat-b", amount:4},
    {type:"hit", kind:"lightning", via:"shatter", target:"rat-c", amount:2},
    {type:"chill", via:"conduit", target:"rat-c"},
    {type:"hit", kind:"shard", target:"rat-d", amount:4},
  ]});
  assert.equal(state.turnHistory[0].text, "Shatter burst from the frozen foe. Ice shard dealt 4 damage ×2. Shard lightning dealt 2 damage. Hoarfrost Conduit froze the arc target.");
});

test("each boss names its own reward in the turn log, including older Keeper rewards", () => {
  for (const [riftId, boss] of [[undefined, "Bell Keeper"], ["winch", "Bell Keeper"], ["cut", "Sluice Warden"]]) {
    const state = {turn: 2};
    recordTurn(state, 1, {ok:true, events:[{type:"rift-reward", rank:"boss", riftId, name:"Iron Bow"}]});
    assert.equal(state.turnHistory[0].text, boss + " reward: Iron Bow.");
  }
});

test("quiet corridor steps share a journal entry and preserve the discovery before them", () => {
  const state = {turn:1};
  recordTurn(state,0,{ok:true,message:"Tripwire ahead."});
  const move = {ok:true,events:[{type:"move",target:"hero"}]};
  for (let i=0; i<16; i++) {
    state.turn++;
    recordTurn(state,state.turn-1,move);
  }
  assert.deepEqual(state.turnHistory, [
    {turn:1,text:"Tripwire ahead."},
    {turn:17,firstTurn:2,text:"Walked 16 steps."},
  ]);
  state.turn++;
  recordTurn(state,17,{...move,message:"Giant Rat in sight."});
  assert.equal(state.turnHistory.at(-1).text,"Giant Rat in sight.");
});
