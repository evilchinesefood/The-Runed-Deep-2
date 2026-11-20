import assert from "node:assert/strict";
import test from "node:test";
import { act, newGame, startRun, validateSave } from "../src/engine.js";
import {
  beginEnemyAttack,
  enemyFrame,
  slamContact,
} from "../src/enemy-motion.js";

function encounter(kind) {
  const state = newGame();
  startRun(state, 1, 47);
  const p = state.run.player;
  const foe = state.run.enemies[0];
  Object.assign(foe, {
    kind,
    x: p.x + 1,
    y: p.y,
    hp: 100,
    maxHp: 100,
    alert: true,
  });
  state.run.enemies = [foe];
  return state;
}
const wait = (state) => act(state, { type: "wait" });
const releases = (events) => events.filter((e) => e.type === "enemyAttack");

test("a miner raises, strikes and recovers within one adjacent damage turn", () => {
  const s = encounter("draugr");
  const hp = s.run.player.hp;
  const events = wait(s);
  assert.equal(s.run.turn, 1);
  assert.equal(s.run.enemies[0].intent, null);
  assert.equal(releases(events).length, 1);
  const motion = beginEnemyAttack(releases(events)[0], 0);
  assert.equal(motion.kind, "melee");
  assert.equal(
    hp - s.run.player.hp,
    events.find((e) => e.type === "hit").amount,
  );
  const poses = [0, 0.19, motion.impactAt, 0.54, 1].map(
    (t) => enemyFrame(motion, null, 0, t).pose,
  );
  assert.deepEqual(poses, ["windup", "ready", "strike", "recover", "idle"]);
});

test("a prepared Warden holds across a freeze and a save, then hits the marked wing", () => {
  const s = encounter("warden");
  const foe = s.run.enemies[0];
  assert.deepEqual(releases(wait(s)), []);
  const tiles = structuredClone(foe.intent.tiles);
  assert.equal(tiles.length, 3);
  foe.frozen = true;
  assert.deepEqual(releases(wait(s)), []);
  assert.deepEqual(foe.intent.tiles, tiles);
  const restored = validateSave(JSON.parse(JSON.stringify(s)));
  assert.ok(restored);
  const p = restored.run.player;
  const [attack] = releases(
    act(restored, { type: "move", dx: tiles[2].x - p.x, dy: tiles[2].y - p.y }),
  );
  assert.deepEqual(attack.target, tiles[0]);
  assert.deepEqual(attack.hitTile, tiles[2]);
  assert.deepEqual(attack.tiles, tiles);
  const motion = beginEnemyAttack(attack, 0);
  assert.equal(motion.impactAt, motion.beat.duration * slamContact[2]);
  assert.equal(restored.run.enemies[0].intent, null);
});

test("killing a drawn archer before its reply produces no shot", () => {
  const s = encounter("archer");
  wait(s);
  const archer = s.run.enemies[0];
  assert.equal(archer.intent.kind, "shot");
  archer.hp = 1;
  const hp = s.run.player.hp;
  const events = act(s, { type: "move", dx: 1, dy: 0 });
  assert.ok(events.some((e) => e.type === "kill" && e.targetId === archer.id));
  assert.deepEqual(releases(events), []);
  assert.equal(s.run.player.hp, hp);
});

test("real time alone cannot release a held attack and restored warnings are ready immediately", () => {
  for (const kind of ["shot", "slam"]) {
    const intent = { kind };
    assert.equal(enemyFrame(null, intent, 2, 2).pose, "windup");
    assert.equal(enemyFrame(null, intent, 2, 600).pose, "ready");
    assert.equal(enemyFrame(null, intent, -Infinity, 0).pose, "ready");
  }
});
