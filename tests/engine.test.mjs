import assert from "node:assert/strict";
import test from "node:test";
import {
  BROKEN_LIFT_ID,
  getExpeditionProgress,
  act,
  activeAbility,
  describeItem,
  getObjective,
  getStats,
  newGame,
  pathTo,
  REROLL_COST,
  skillTiles,
  startRun,
  validateSave,
} from "../src/engine.js";

const gap = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function strongest(state) {
  for (const slot of ["weapon", "offhand", "armor", "charm"]) {
    const items = state.inventory.filter((item) => item.slot === slot);
    const score = (item) =>
      item.power + (item.affix?.value || 0) / 4 + (item.signature ? 2 : 0);
    const best = items.sort((a, b) => score(b) - score(a))[0];
    if (best) act(state, { type: "equip", id: best.id });
  }
}
function play(state) {
  const run = state.run;
  for (let step = 0; step < 700 && state.mode === "run"; step++) {
    const p = run.player;
    strongest(state);
    const foes = run.enemies
      .filter((foe) => gap(foe, p) <= 2)
      .sort((a, b) => gap(a, p) - gap(b, p) || a.hp - b.hp);
    const adjacent = foes.find(
      (foe) => gap(foe, p) === 1 && pathTo(state, foe.x, foe.y).length === 1,
    );
    const shot = foes.find((foe) =>
      skillTiles(state, foe.x, foe.y).some(
        (tile) => tile.x === foe.x && tile.y === foe.y,
      ),
    );
    let action;
    if (run.potions && p.hp < getStats(state).maxHp * 0.46)
      action = { type: "potion" };
    else if (shot && !run.cooldown)
      action = { type: "skill", x: shot.x, y: shot.y };
    else if (adjacent)
      action = {
        type: "move",
        dx: Math.sign(adjacent.x - p.x),
        dy: Math.sign(adjacent.y - p.y),
      };
    else {
      const objectives = run.devices.filter(
        (d) => !d.active && d.kind !== "chest",
      );
      const winches = objectives.filter((d) => d.kind === "winch");
      const supply = run.devices.find(
        (d) => d.id === "supply-cache" && !d.active,
      );
      const candidates = supply
        ? [supply]
        : winches.length
          ? winches
          : objectives.length
            ? objectives
            : run.enemies.filter((foe) => foe.kind === "warden");
      const routes = candidates
        .map((goal) => ({ goal, steps: pathTo(state, goal.x, goal.y) }))
        .sort((a, b) => a.steps.length - b.steps.length);
      const nearby = routes.find(
        ({ goal, steps }) =>
          goal.kind !== "warden" && (steps.length === 1 || gap(p, goal) === 0),
      );
      if (nearby)
        action = { type: "interact", x: nearby.goal.x, y: nearby.goal.y };
      else {
        let route = routes.find(({ steps }) => steps.length)?.steps;
        if (!route) {
          route = run.enemies
            .map((foe) => pathTo(state, foe.x, foe.y))
            .filter((path) => path.length)
            .sort((a, b) => a.length - b.length)[0];
        }
        assert.ok(route?.[0], "one reachable goal or enemy");
        action = { type: "move", dx: route[0].x - p.x, dy: route[0].y - p.y };
      }
    }
    assert.ok(
      act(state, action).length,
      "action spends a turn: " + JSON.stringify(action),
    );
  }
  return state.mode;
}

test("mines are seeded, connected, and vary their routes and devices", () => {
  const minerals = new Set();
  for (let seed = 0; seed < 20; seed++) {
    const first = newGame(),
      second = newGame();
    startRun(first, 1, seed);
    startRun(second, 1, seed);
    assert.deepEqual(first, second);
    const run = first.run;
    minerals.add(run.tiles.join(""));
    const cleared = structuredClone(first);
    cleared.run.enemies = [];
    for (const room of run.rooms) {
      if (gap(run.player, { x: room.cx, y: room.cy }) === 0) continue;
      assert.ok(pathTo(cleared, room.cx, room.cy).length);
    }
    assert.ok(run.explored.includes(run.player.x + "," + run.player.y));
    assert.ok(validateSave(JSON.parse(JSON.stringify(first))));
  }
  assert.equal(minerals.size, 20);
});

test("a fresh cache immediately improves attack; camp forging preserves signatures and costs real salvage", () => {
  const s = newGame();
  startRun(s, 1, 44);
  const before = getStats(s).attack;
  const received = act(s, { type: "interact" }).find(
    (event) => event.type === "loot",
  );
  assert.ok(received);
  act(s, { type: "equip", id: received.item.id });
  assert.ok(getStats(s).attack > before);
  assert.equal(activeAbility(s).id, "cleave");
  assert.equal(
    act(s, { type: "rune", id: received.item.id, rune: "frost" }).length,
    0,
  );
  act(s, { type: "camp" });
  act(s, { type: "rune", id: received.item.id, rune: "frost" });
  assert.equal(received.item.rune, "frost");
  const balance = s.salvage;
  assert.equal(act(s, { type: "reroll", id: received.item.id }).length, 0);
  assert.equal(s.salvage, balance);
  const old = s.inventory.find((gear) => gear.family === "sword");
  act(s, { type: "salvage", id: old.id });
  const funded = s.salvage;
  const previous = received.item.affix.stat;
  assert.ok(act(s, { type: "reroll", id: received.item.id }).length);
  assert.equal(s.salvage, funded - REROLL_COST);
  assert.notEqual(received.item.affix.stat, previous);
  assert.equal(received.item.rune, "frost");
  assert.equal(act(s, { type: "salvage", id: received.item.id }).length, 0);
});

test("real runs can be cleared, replayed and resume deterministically; five tiers unlock in sequence", () => {
  const state = newGame();
  for (let tier = 1; tier <= 5; tier++) {
    assert.equal(startRun(state, tier + 1, 876).length, 0);
    startRun(state, tier, 971 + tier);
    const saved = validateSave(JSON.parse(JSON.stringify(state)));
    assert.deepEqual(
      act(state, { type: "wait" }),
      act(saved, { type: "wait" }),
    );
    assert.deepEqual(state, saved);
    assert.equal(play(state), "victory", "cleared tier " + tier);
    assert.equal(state.highestClearedTier, tier);
    assert.equal(state.unlockedTier, Math.min(tier + 1, 5));
    assert.equal(
      state.run.devices.filter((d) => d.kind === "winch" && d.active).length,
      2,
    );
    assert.ok(state.run.devices.find((d) => d.kind === "lift").active);
    assert.match(getObjective(state).title, /lift/);
    const victory = validateSave(JSON.parse(JSON.stringify(state)));
    assert.ok(victory);
    assert.ok(
      victory.inventory.some((gear) => gear.id === victory.run.bossLootId),
    );
    act(state, { type: "camp" });
    strongest(state);
    act(state, { type: "rune", id: state.equipped.weapon, rune: "frost" });
    assert.ok(validateSave(state));
  }
  assert.equal(state.clears, 5);
  assert.ok(state.inventory.length > 10);
  assert.ok(getStats(state).attack > 45);
});

test("death retains drops and closes a run without a clear or tier reward", () => {
  const state = newGame();
  startRun(state, 1, 123);
  act(state, { type: "interact" });
  const gear = structuredClone(state.inventory);
  const foe = state.run.enemies[0];
  Object.assign(foe, {
    kind: "draugr",
    x: state.run.player.x + 1,
    y: state.run.player.y,
    damage: 999,
  });
  act(state, { type: "wait" });
  assert.equal(state.mode, "defeat");
  assert.equal(state.unlockedTier, 1);
  assert.equal(state.clears, 0);
  assert.deepEqual(state.inventory, gear);
  assert.equal(act(state, { type: "potion" }).length, 0);
  act(state, { type: "camp" });
  startRun(state, 1, 234);
  assert.equal(state.run.player.hp, getStats(state).maxHp);
  assert.deepEqual(state.inventory, gear);
});

test("relics and runes combine on one turn without a boss damage cap", () => {
  const state = newGame();
  startRun(state, 1, 5);
  act(state, { type: "interact" });
  const axe = state.inventory.at(-1);
  act(state, { type: "equip", id: axe.id });
  axe.rune = "frost";
  const charm = {
    id: "coil",
    name: "Stormglass Coil",
    slot: "charm",
    family: "ring",
    rarity: "legendary",
    signature: "stormglass",
    power: 3,
    rune: null,
    affix: null,
  };
  const lantern = state.inventory.find((i) => i.family === "lantern");
  lantern.signature = "echo";
  state.inventory.push(charm);
  act(state, { type: "equip", id: charm.id });
  const run = state.run,
    p = run.player,
    foe = run.enemies[0];
  Object.assign(foe, {
    kind: "warden",
    x: p.x + 1,
    y: p.y,
    hp: 100,
    maxHp: 100,
  });
  run.enemies = [foe];
  const events = act(state, { type: "skill", x: foe.x, y: foe.y });
  assert.ok(events.some((e) => e.type === "hit" && e.element === "frost"));
  assert.ok(events.some((e) => e.type === "hit" && e.element === "storm"));
  assert.ok(events.some((e) => e.type === "victory"));
  assert.equal(state.mode, "victory");
  assert.ok(describeItem(charm).includes("triple attack"));
});

test("damaged or unsupported saves fail cleanly", () => {
  assert.equal(validateSave({}), null);
  const s = newGame();
  startRun(s, 1, 2);
  assert.ok(validateSave(s));
  s.run.tiles = [];
  assert.equal(validateSave(s), null);
});

test("aiming and equipment previews spend no turns; a marked archer shot can be sidestepped", () => {
  const state = newGame();
  startRun(state, 1, 47);
  const run = state.run,
    p = run.player;
  const archer = run.enemies.find((e) => e.kind === "archer");
  assert.ok(archer);
  const [dx, dy] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].find(
    ([x, y]) =>
      run.tiles[p.y + 2 * y]?.[p.x + 2 * x] === "." &&
      skillTiles(state, p.x + 2 * x, p.y + 2 * y).length,
  );
  Object.assign(archer, { x: p.x + 2 * dx, y: p.y + 2 * dy, alert: true });
  run.enemies = [archer];
  const hp = p.hp;
  assert.ok(skillTiles(state, archer.x, archer.y).length);
  assert.equal(run.turn, 0);
  const nock = act(state, { type: "wait" });
  const marked = { x: p.x, y: p.y };
  assert.deepEqual(archer.intent.tiles, [marked]);
  assert.ok(nock.some((e) => e.type === "intent"));
  assert.ok(!nock.some((e) => e.type === "enemyAttack"));
  assert.equal(p.hp, hp);
  const dodge = act(state, { type: "move", dx: -dy, dy: dx });
  const shot = dodge.find((e) => e.type === "enemyAttack");
  assert.equal(shot.kind, "shot");
  assert.equal(shot.hit, false);
  assert.deepEqual(shot.target, marked);
  assert.deepEqual(shot.tiles, [marked]);
  assert.equal(p.hp, hp);
  assert.equal(archer.intent, null);
  act(state, { type: "wait" });
  const hit = act(state, { type: "wait" }).find(
    (e) => e.type === "enemyAttack",
  );
  assert.deepEqual(hit.hitTile, { x: p.x, y: p.y });
  assert.ok(p.hp < hp);
});

test("loot and foe stats scale with tier; room objectives and enemy action patterns stay familiar", () => {
  const low = newGame(),
    high = newGame();
  high.unlockedTier = 5;
  startRun(low, 1, 800);
  startRun(high, 5, 800);
  assert.deepEqual(low.run.tiles, high.run.tiles);
  assert.deepEqual(low.run.devices, high.run.devices);
  assert.equal(low.run.enemies.length, high.run.enemies.length);
  for (let i = 0; i < low.run.enemies.length; i++) {
    const a = low.run.enemies[i],
      b = high.run.enemies[i];
    assert.equal(a.kind, b.kind);
    assert.ok(b.maxHp > a.maxHp);
    assert.ok(b.damage > a.damage);
  }
  assert.ok(
    act(high, { type: "interact" }).find((e) => e.type === "loot").item.power >
      act(low, { type: "interact" }).find((e) => e.type === "loot").item.power,
  );
});

test("a clear advances only the tier ladder of the expedition being played", () => {
  const state = newGame();
  const otherId = "another-expedition";
  state.expeditions[otherId] = {
    discovered: true,
    unlockedTier: 1,
    highestClearedTier: 0,
    clears: 0,
  };
  assert.equal(getExpeditionProgress(state, "unknown"), null);
  assert.equal(startRun(state, 1, 22, "unknown").length, 0);
  startRun(state, 1, 22, BROKEN_LIFT_ID);
  assert.equal(state.run.expeditionId, BROKEN_LIFT_ID);
  assert.equal(play(state), "victory");
  const lift = getExpeditionProgress(state, BROKEN_LIFT_ID);
  const other = getExpeditionProgress(state, otherId);
  assert.deepEqual(
    [lift.unlockedTier, lift.highestClearedTier, lift.clears],
    [2, 1, 1],
  );
  assert.deepEqual(
    [other.unlockedTier, other.highestClearedTier, other.clears],
    [1, 0, 0],
  );
  assert.equal(state.unlockedTier, lift.unlockedTier);

  // A future generator can produce a run carrying its own stable ID.
  act(state, { type: "camp" });
  startRun(state, 1, 71);
  state.run.expeditionId = otherId;
  assert.equal(play(state), "victory");
  assert.deepEqual(
    [lift.unlockedTier, lift.highestClearedTier, lift.clears],
    [2, 1, 1],
  );
  assert.deepEqual(
    [other.unlockedTier, other.highestClearedTier, other.clears],
    [2, 1, 1],
  );
  assert.equal(state.clears, 1);
});

test("original saves migrate into the Broken Lift record without changing its tier or current turn", () => {
  const s = newGame();
  startRun(s, 1, 19);
  assert.equal(play(s), "victory");
  act(s, { type: "camp" });
  const oldCamp = JSON.parse(JSON.stringify(s));
  delete oldCamp.expeditions;
  const camp = validateSave(oldCamp);
  assert.deepEqual(getExpeditionProgress(camp), {
    discovered: true,
    unlockedTier: 2,
    highestClearedTier: 1,
    clears: 1,
  });
  startRun(camp, 2, 56);
  act(camp, { type: "interact" });
  const oldRun = JSON.parse(JSON.stringify(camp));
  delete oldRun.expeditions;
  delete oldRun.run.expeditionId;
  const restored = validateSave(oldRun);
  assert.deepEqual(restored, camp);
  assert.deepEqual(
    act(restored, { type: "wait" }),
    act(camp, { type: "wait" }),
  );
  assert.deepEqual(restored, camp);
  const restoredAgain = validateSave(JSON.parse(JSON.stringify(restored)));
  assert.deepEqual(restoredAgain, restored);
  assert.equal(startRun(restoredAgain, 3, 56).length, 0);
});

test("a thrust cannot spend a turn on a tile outside its actual footprint or behind a rock wall", () => {
  const state = newGame();
  startRun(state, 1, 19);
  const r = state.run;
  r.tiles = ["#######", "#.....#", "#.....#", "#.....#", "#.....#", "#######"];
  Object.assign(r.player, { x: 2, y: 2 });
  r.enemies = [];
  assert.deepEqual(skillTiles(state, 4, 3), []);
  assert.deepEqual(act(state, { type: "skill", x: 4, y: 3 }), []);
  assert.equal(r.turn, 0);
  assert.deepEqual(skillTiles(state, 4, 2), [
    { x: 3, y: 2 },
    { x: 4, y: 2 },
  ]);
  r.tiles[2] = "#..#..#";
  assert.deepEqual(skillTiles(state, 4, 2), []);
  assert.deepEqual(act(state, { type: "skill", x: 4, y: 2 }), []);
  assert.equal(r.cooldown, 0);
});
