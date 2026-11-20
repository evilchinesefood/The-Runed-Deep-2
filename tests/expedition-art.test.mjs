import assert from "node:assert/strict";
import test from "node:test";
import { BROKEN_LIFT_ID, TRAPPED_BELL_ID, newGame, startRun } from "../src/engine.js";
import { createSplatMine } from "../src/splat-mine.js";
import { planMineRooms } from "../src/mine-rooms.js";
import { planBellGuides } from "../src/splat-bell-guides.js";
import { bellGuide } from "../src/bell-route.js";

test("the mine painter draws the entrance and the operated device on both expedition maps", () => {
  for (const expedition of [BROKEN_LIFT_ID, TRAPPED_BELL_ID]) {
    for (const seed of [102, 972]) {
      const state = newGame();
      startRun(state, 1, seed, expedition);
      const run = state.run,
        mine = createSplatMine(run);
      const site = run.devices.find((d) => d.kind === "lift" || d.kind === "bell");
      assert.equal(mine.liftPick.deviceId, site.id);
      const view = { hero: run.player, known: new Set(run.explored), contains: () => true };
      let marks = 0;
      const brush = {
        splat(...args) {
          if (!args.slice(0, 7).every(Number.isFinite))
            assert.fail("Invalid world mark at " + expedition + " " + seed);
          marks++;
        },
      };
      mine.draw(brush, state, view, 0);
      assert.ok(marks > 0);
      marks = 0;
      view.known = new Set([site.x + "," + site.y, mine.liftPick.x + "," + mine.liftPick.z]);
      site.active = true;
      mine.draw(brush, state, view, 1);
      assert.ok(marks > 0);
    }
  }
});

test("hanging guides point towards a reachable step closer to the bell", () => {
  for (const seed of [17, 102, 972]) {
    const state = newGame();
    startRun(state, 1, seed, TRAPPED_BELL_ID);
    const run = state.run,
      at = bellGuide(run);
    const cues = planBellGuides(run, planMineRooms(run).rooms);
    assert.ok(cues.some((cue) => Math.hypot(run.spawn.x - cue.x, run.spawn.y - cue.z) < 4));
    for (const cue of cues)
      assert.equal(at(cue.x + cue.dx, cue.z + cue.dz).distance, cue.distance - 1);
  }
});

test("the released bell gives the hero or Keeper a clear silhouette when their projected bounds overlap", () => {
  const state = newGame();
  startRun(state, 1, 102, TRAPPED_BELL_ID);
  const run = state.run,
    plan = planMineRooms(run);
  plan.site.active = true;
  const mine = createSplatMine(run),
    { x, z } = plan.well;
  const known = new Set([x + "," + z, plan.site.x + "," + plan.site.y]);
  const depth = (hero, warden) => {
    const values = [];
    mine.draw(
      {
        splat(_x, _y, _z, _rx, _ry, _rz, pigment, ink) {
          if (pigment === 0x997756) values.push(ink?.layer ?? 2); // the overhead yoke
        },
      },
      state,
      { known, contains: () => true, hero, warden },
      1,
    );
    assert.ok(values.length);
    return Math.max(...values);
  };
  assert.equal(depth(null, null), 2);
  for (const position of [
    { x, y: z },
    { x: x - 1, y: z - 1 },
    { x: x + 1, y: z - 1 },
  ]) {
    assert.ok(depth(position, null) < 2);
    assert.ok(depth(null, position) < 2);
  }
  assert.equal(depth({ x: x + 4, y: z - 4 }, null), 2);
});
