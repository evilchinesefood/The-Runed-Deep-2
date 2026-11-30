import test from "node:test";
import assert from "node:assert/strict";
import { createGame, mineProgress, useCurrentStairs } from "../src/descent/game.js";
import { ENEMIES, ENEMY_ROSTERS, enemyDefinition } from "../src/descent/enemy-catalog.js";
import { drawFigure } from "../src/descent/figures.js";
import { MINE_SEQUENCE } from "../src/descent/mine-themes.js";

test("generated descents introduce all ordinary roles in three floors and match each keeper to its own strongbox", () => {
  const seen = new Set();
  for (const seed of [157, 2191, 3119, 5923, 7019, 8111, 9899, 11299]) {
    const state = createGame(seed);
    state.area = "mine";
    for (const style of MINE_SEQUENCE) {
      const section = new Set();
      const length = mineProgress(state).sectionLength;
      for (let floor = 1; floor <= length; floor++) {
        const mine = state.mine;
        assert.equal(mine.style, style);
        const roles = mine.enemies.map(e => {
          const enemy = enemyDefinition(e);
          assert.equal(enemy.theme, style);
          assert.equal(e.name, enemy.name);
          seen.add(e.kind);
          section.add(enemy.role);
          return enemy.role;
        });
        assert.equal(roles[0], "rat");
        const keepers = mine.enemies.filter(e => enemyDefinition(e).role === "keeper");
        const boxes = mine.caches.filter(c => c.kind === "strongbox");
        assert.deepEqual(keepers.map(e => e.id).sort(), boxes.map(c => c.guardId).sort());
        if (floor === 1) {
          assert.ok(roles.includes("slinger"));
          assert.ok(roles.every(r => ["rat","raider","slinger","skitter","keeper"].includes(r)));
        }
        if (floor === 3) assert.equal([...section].filter(role => role !== "keeper").length, 9);
        Object.assign(state.hero, mine.exit);
        assert.ok(useCurrentStairs(state).ok);
      }
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(ENEMIES)));
  assert.equal(enemyDefinition({kind:"kobold", name:"Strongbox Keeper"}).role, "keeper");
  assert.equal(enemyDefinition({kind:"kobold", name:"Kobold"}).role, "raider");
});

function render(kind, intent) {
  const pixels = new Map();
  const c = {save(){}, restore(){}, translate(){}, scale(){}, globalAlpha:1,
    fillRect(x,y,w,h) {
      for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) pixels.set(i + "," + j, this.fillStyle);
    }};
  drawFigure(c,kind,0,0,0,{intent});
  return pixels;
}

test("the ten silhouettes per theme are distinct and windups visibly change each special attacker", () => {
  for (const roster of Object.values(ENEMY_ROSTERS)) {
    const contours = new Set();
    for (const def of Object.values(roster)) {
      const art = render(def.id);
      assert.ok(art.size > 100 && new Set(art.values()).size > 5, def.name);
      contours.add([...art.keys()].sort().join(" "));
      if (["slinger","keeper","lancer","bombardier","charger","chanter"].includes(def.role))
        assert.notDeepEqual(art, render(def.id, {attack:def.role}), def.name);
    }
    assert.equal(contours.size, 10);
  }
  assert.equal(Object.keys(ENEMIES).length, 10 * MINE_SEQUENCE.length);
});
