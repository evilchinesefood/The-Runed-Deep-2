import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { mineSkins } from "../src/descent/mine-skins.js";
import { createGame, mineProgress, upgradeMineLayout, useCurrentStairs } from "../src/descent/game.js";
import { MINE_THEMES, MINE_SEQUENCE } from "../src/descent/mine-themes.js";

test("a new section can reuse one skin with a different network and its own floor range", (t) => {
  const existing = createGame(74);
  const id = "saltCrypt";
  MINE_THEMES[id] = {
    ...MINE_THEMES.cut,
    title: "The Salt Crypt",
    minFloors: 2,
    maxFloors: 2,
    layout: { network: "processional", caverns: 2, flooded: false, rail: false },
  };
  MINE_SEQUENCE.push(id);
  t.after(() => {
    MINE_SEQUENCE.pop();
    delete MINE_THEMES[id];
  });

  assert.ok(!existing.descent.styles.includes(id));
  const fresh = createGame(74);
  fresh.area = "mine";
  const total = mineProgress(fresh).totalFloors;
  while (fresh.floor < total - 1) {
    Object.assign(fresh.hero, fresh.mine.exit);
    useCurrentStairs(fresh);
  }
  assert.deepEqual(mineProgress(fresh), {
    style: id, sectionFloor: 1, sectionLength: 2, totalFloors: total,
  });
  assert.ok(fresh.mine.rooms.some((room) => room.shape === "hall"));
  assert.ok(fresh.mine.map.every((row) => !/[wr=]/.test(row)));
  assert.ok(fresh.mine.features.length > 0);
  assert.ok(fresh.mine.features.every((p) => MINE_THEMES.cut.setPieces.includes(p.kind)));
  assert.ok(fresh.mine.traps.length > 0);
  assert.ok(fresh.mine.traps.every((p) => p.kind === MINE_THEMES.cut.trap));
});

test("every registered theme has artwork for its landmarks, props and both interaction states", () => {
  for (const theme of Object.values(MINE_THEMES)) {
    const skin = mineSkins[theme.skin];
    assert.ok(skin, theme.title + " needs a terrain skin");
    const png = readFileSync(skin.atlas);
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
    for (const kind of [
      ...theme.setPieces, ...(skin.floorAccents ?? []), ...theme.props,
      theme.trap, theme.trap + ":spent", "cache", "cache:open",
    ]) {
      const rect = skin.sprites[kind];
      assert.ok(rect, theme.title + " needs artwork for " + kind);
      const [x, y, w, h] = rect;
      assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height, kind + " falls outside the atlas");
      const large = theme.setPieces.includes(kind) || skin.floorAccents?.includes(kind);
      assert.deepEqual([w, h], large ? [96, 64] : [32, 32], kind);
    }
  }
});

for (const [oldLast, newFirst] of [["observatory","saltwake"],["gloamvault","chainworks"]])
test("a saved " + oldLast + " floor gains " + newFirst + " without changing its layout or loot", () => {
  const state = createGame(751);
  const published = MINE_SEQUENCE.slice(0,MINE_SEQUENCE.indexOf(oldLast) + 1);
  state.descent.styles = published.slice();
  state.descent.lengths.length = state.descent.planOffsets.length = published.length;
  state.area = "mine";
  while (state.floor < mineProgress(state).totalFloors) {
    Object.assign(state.hero, state.mine.exit);
    assert.ok(useCurrentStairs(state).ok);
  }
  const oldFloor = structuredClone(state.mine);
  const lengths = [...state.descent.lengths];
  const offsets = [...state.descent.planOffsets];
  const rng = state.rng;
  assert.equal(state.mine.style, oldLast);
  assert.ok(upgradeMineLayout(state));
  assert.deepEqual(state.descent.styles, MINE_SEQUENCE);
  assert.deepEqual(state.descent.lengths.slice(0, published.length), lengths);
  assert.deepEqual(state.descent.planOffsets.slice(0, published.length), offsets);
  assert.deepEqual(state.mine, oldFloor);
  assert.equal(state.rng, rng);
  assert.equal(upgradeMineLayout(state), false);

  Object.assign(state.hero, state.mine.exit);
  assert.ok(useCurrentStairs(state).ok);
  assert.equal(state.mine.style, newFirst);
  Object.assign(state.hero, state.mine.entry);
  assert.ok(useCurrentStairs(state).ok);
  assert.deepEqual(state.mine, oldFloor);
});
