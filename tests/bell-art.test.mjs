import assert from "node:assert/strict";
import test from "node:test";
import { actorArt } from "../src/splat-actor-art.js";
import { itemArtRows } from "../src/item-art.js";
import { beginEnemyAttack, enemyFrame } from "../src/enemy-motion.js";
import { drawTollWarning } from "../src/splat-bell-waves.js";

test("the Keeper warning paints each visible marked tile and leaves the center clear", () => {
  const foe = {
    x: 9,
    y: 8,
    intent: {
      kind: "toll",
      tiles: [
        { x: 8, y: 8 },
        { x: 9, y: 7 },
        { x: 10, y: 8 },
        { x: 9, y: 9 },
      ],
    },
  };
  const view = {
    known: new Set(["9,8", "8,8", "9,7", "9,9"]),
    contains: (x, z) => z !== 9,
  };
  const expected = ["8,8", "9,7"];
  for (const t of [0, 310]) {
    const actual = new Set();
    const record = (x, z) => actual.add(Math.round(x) + "," + Math.round(z));
    drawTollWarning(
      {
        splat: (x, y, z) => record(x, z),
        stroke: (x, y, z, u, h, v) => {
          record(x, z);
          record(u, v);
        },
      },
      foe,
      view,
      t,
    );
    assert.deepEqual([...actual].sort(), expected);
  }
});

test("the clapper stays raised until release, then strikes at impact", () => {
  const intent = { kind: "toll" };
  const held = enemyFrame(null, intent, -Infinity, 86400).pose;
  const motion = beginEnemyAttack(
    {
      kind: "toll",
      from: { x: 6, y: 6 },
      target: { x: 7, y: 7 },
      tiles: [{ x: 7, y: 7 }],
      hitTile: { x: 7, y: 7 },
    },
    86400,
  );
  assert.equal(held, "ready");
  assert.ok(
    Number.isFinite(motion.impactAt) && motion.impactAt > motion.releaseAt,
  );
  assert.equal(enemyFrame(motion, null, 0, motion.impactAt).pose, "strike");
  const top = (pose) =>
    Math.max(
      ...actorArt("keeper", "quarter", pose, {}, false).map(([, y]) => y),
    );
  assert.ok(top(held) > top("strike") + 8);
});

test("the recovered clapper keeps its shape on the Wayfarer and uses the socket color on the dropped item", () => {
  const item = {
    family: "hammer",
    slot: "weapon",
    rarity: "legendary",
    tier: 1,
  };
  const relic = { ...item, signature: "clapper" };
  assert.notDeepEqual(itemArtRows(relic).rows, itemArtRows(item).rows);
  assert.notDeepEqual(
    itemArtRows(relic).rows,
    itemArtRows({ ...relic, rune: "storm" }).rows,
  );
  const kit = {
    weapon: "hammer",
    armor: "mail",
    offhand: "shield",
    weaponRarity: "legendary",
  };
  assert.notDeepEqual(
    actorArt("hero", "quarter", "idle", kit, false),
    actorArt("hero", "quarter", "idle", { ...kit, clapper: true }, false),
  );
});
