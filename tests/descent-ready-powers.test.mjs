import test from "node:test";
import assert from "node:assert/strict";
import { readyPowers } from "../src/descent/power-readiness.js";

test("ready line follows equipped triggers, charge consumption and cast interval", () => {
  const hammer = {id:"hammer",style:"ember-maul",base:8,unique:"bell-hammer",tollHits:2};
  const state = {area:"mine",weapon:hammer,hero:{echoCasts:3,riposteCharge:8},
    hands:{style:"grip-gloves",affixes:[{id:"riposting",value:5}]},
    neck:{style:"amber-torque",affixes:[{id:"echoing",value:4}]}};
  assert.match(readyPowers(state),/Third Toll.*Riposte \+5.*Next attack spell: Echo/);
  assert.equal(readyPowers({...state,area:"town"}),"");
  hammer.tollHits = 0;
  state.hero.echoCasts = 0;
  delete state.hands;
  assert.equal(readyPowers(state),"");
});
