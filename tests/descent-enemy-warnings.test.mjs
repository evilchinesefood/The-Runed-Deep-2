import test from "node:test";
import assert from "node:assert/strict";
import { warningText, warningTiles } from "../src/descent/enemy-warnings.js";
import { recordTurn } from "../src/descent/turn-history.js";

test("overlapping attacks show visible tiles once and prioritize the attack under the hero", () => {
  const hero = {x:3, y:2};
  const a = {name:"Kobold Slinger", intent:{label:"Aimed Shot", tiles:[{x:2,y:1}]}};
  const b = {name:"Strongbox Keeper", intent:{label:"Overhead Swing", tiles:[hero,{x:2,y:1},{x:2,y:3}]}};
  assert.deepEqual(warningTiles([a,b], (x,y) => y < 3), [{x:2,y:1},hero]);
  assert.match(warningText([a,b], hero).title, /Strongbox Keeper.*Overhead Swing/);
  assert.match(warningText([a,b], hero).hint, /Move off.*2 attacks/);
  assert.match(warningText([a], hero).hint, /Keep clear/);
  assert.equal(warningText([{name:"Rat"}], hero), null);
});

test("the journal identifies who attacked, a dodged strike, and the strongbox reward", () => {
  const state = {turn:7};
  recordTurn(state, 6, {ok:true, events:[
    {type:"release",name:"Strongbox Keeper",label:"Overhead Swing",hit:false},
    {type:"windup",name:"Kobold Slinger",label:"Aimed Shot"},
    {type:"hit",target:"hero",kind:"winch-skitter",amount:3},
    {type:"key"},
  ]});
  const text = state.turnHistory[0].text;
  for (const note of ["Strongbox Keeper used Overhead Swing and missed", "Kobold Slinger prepares Aimed Shot", "Coal Mite hit you for 3", "Strongbox unlocked"]) {
    assert.ok(text.includes(note),note);
  }
});
