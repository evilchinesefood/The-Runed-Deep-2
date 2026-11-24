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
