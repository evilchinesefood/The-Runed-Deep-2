import test from "node:test";
import assert from "node:assert/strict";
import { combatCamera } from "../src/descent/combat-camera.js";

test("phone camera pans a lone fifth-tile enemy onto the board at normal tile size", () => {
  const hero = {x:37,y:7}, foe = {x:32,y:9};
  const view = combatCamera(hero,[foe],75,75,390,658,44);
  assert.equal(view.tile,44);
  for (const p of [hero,foe]) {
    assert.ok(view.left + p.x * view.tile >= 0);
    assert.ok(view.left + (p.x+1) * view.tile <= 390);
  }
  assert.deepEqual(view.indicators,[]);
});

test("opposing enemies fit at normal sight and get actionable markers at extended sight", () => {
  const hero = {x:15,y:15};
  function view(range) {
    return combatCamera(hero,[{x:15-range,y:15},{x:15+range,y:15}],40,40,390,658,44);
  }
  assert.deepEqual(view(5).indicators,[]);
  assert.equal(view(8).tile,32);
  assert.deepEqual(view(8).indicators.map(m=>[m.dx,m.dy,m.foe.x]),[[-1,0,7],[1,0,23]]);
});
