import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { mineSkins } from "../src/descent/mine-skins.js";
import { createGame, mineProgress, useCurrentStairs } from "../src/descent/game.js";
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
