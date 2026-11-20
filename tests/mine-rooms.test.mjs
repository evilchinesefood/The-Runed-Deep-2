import assert from "node:assert/strict";
import test from "node:test";
import { newGame, startRun } from "../src/engine.js";
import { planMineRooms } from "../src/mine-rooms.js";
import {
  lanternLevel,
  winchMask,
  drawLanternLight,
} from "../src/splat-lanterns.js";

test("each mine has five distinct workings and a usable landing, including after a reload", () => {
  const signatures = new Set();
  for (let seed = 0; seed < 72; seed++) {
    const s = newGame();
    startRun(s, 1, seed);
    const run = s.run;
    const plan = planMineRooms(run);
    const open = (x, z) => run.tiles[z]?.[x] === ".";
    assert.equal(new Set(plan.rooms.map((r) => r.kind)).size, 9);
    for (const { room, anchor, lamp } of plan.rooms) {
      assert.ok(open(anchor.x, anchor.z));
      if (lamp) assert.ok(open(lamp.x, lamp.z));
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++)
          assert.ok(open(room.cx + dx, room.cy + dz));
    }
    assert.ok(open(plan.well.x, plan.well.z));
    assert.ok(open(plan.well.x, plan.well.z + 1));
    assert.ok(open(plan.bay.x, plan.bay.y));
    signatures.add(plan.rooms.map((r) => r.kind).join("/"));
    const saved = JSON.parse(JSON.stringify(run));
    saved.devices.forEach((d) => (d.active = true));
    saved.enemies = [];
    saved.player.x = saved.spawn.x + 1;
    const describe = (p) =>
      p.rooms.map(({ kind, anchor, lamp, variant }) => [
        kind,
        anchor,
        lamp,
        variant,
      ]);
    assert.deepEqual(describe(planMineRooms(saved)), describe(plan));
  }
  assert.ok(signatures.size > 30);
});

test("each lift lamp responds to its own winch, including when the second one is found first", () => {
  const a = { id: "counterweight-a", kind: "winch", active: false };
  const b = { id: "counterweight-b", kind: "winch", active: false };
  const lamps = [
    { lift: true, index: 0 },
    { lift: true, index: 1 },
  ];
  for (const [aOn, bOn, expected] of [
    [false, false, [2, 1]],
    [false, true, [2, 4]],
    [true, false, [4, 1]],
    [true, true, [4, 4]],
  ]) {
    a.active = aOn;
    b.active = bOn;
    const mask = winchMask([b, a]);
    assert.deepEqual(
      lamps.map((l) => lanternLevel(l, mask, false)),
      expected,
    );
    assert.deepEqual(
      lamps.map((l) => lanternLevel(l, mask, true)),
      [4, 4],
    );
  }
  assert.ok(
    lanternLevel({ lift: false }, 0, true) >
      lanternLevel({ lift: false }, 0, false),
  );
});

test("lamp reflections are emitted only on explored ground and disappear with a hidden fixture", () => {
  const marks = [],
    brush = {
      splat(...args) {
        marks.push(args);
      },
    };
  const floor = (x) => ({
    x,
    z: 0,
    key: x + ",0",
    rx: 0.5,
    rz: 0.4,
    color: 0xffaa56,
    opacity: 0.3,
    angle: 0,
  });
  const fixture = { x: 0, y: 1, z: 0, level: 4, patches: [floor(0), floor(1)] };
  const view = { contains: () => true, known: new Set(["0,0"]) };
  drawLanternLight(brush, fixture, view, 1);
  assert.equal(marks.filter((m) => m[1] < 0.05).length, 1);
  assert.equal(marks[0][0], 0);
  fixture.level = 0;
  marks.length = 0;
  drawLanternLight(brush, fixture, view, 1);
  assert.equal(marks.length, 0);
});
