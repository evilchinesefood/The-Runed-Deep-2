import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { sharedCampaign } from "../scripts/shared-campaign.mjs";
import { createGame, useCurrentStairs } from "../src/descent/game.js";

async function host(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "runed-deep-campaign-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return { dir, campaign: await sharedCampaign(dir) };
}

async function request(campaign, method, token, payload) {
  const req = Readable.from(
    payload ? [Buffer.from(JSON.stringify(payload))] : [],
  );
  req.method = method;
  req.headers = token ? { authorization: "Bearer " + token } : {};
  const res = {
    writeHead(code) {
      this.status = code;
    },
    end(text) {
      this.body = JSON.parse(text);
    },
  };
  await campaign.handle(req, res);
  return { status: res.status, body: res.body };
}

test("an unpaired request cannot read or replace a campaign", async (t) => {
  const { campaign } = await host(t);
  const token = campaign.token;
  const incorrect = token.slice(0, -1) + (token.endsWith("a") ? "b" : "a");
  for (const key of [null, incorrect]) {
    assert.equal((await request(campaign, "GET", key)).status, 403);
    assert.equal(
      (
        await request(campaign, "PUT", key, {
          revision: 0,
          state: createGame(1),
        })
      ).status,
      403,
    );
  }
  assert.deepEqual(await request(campaign, "GET", token), {
    status: 200,
    body: { revision: 0, state: null },
  });
});

test("another device can load and advance the same hero, including after a host restart", async (t) => {
  const { campaign, dir } = await host(t);
  const token = campaign.token;
  const state = createGame(18);
  const first = await request(campaign, "PUT", token, { revision: 0, state });
  assert.deepEqual(first, { status: 200, body: { revision: 1 } });
  const loaded = await request(campaign, "GET", token);
  assert.deepEqual(loaded.body, { revision: 1, state });
  loaded.body.state.gold += 6;
  const second = await request(campaign, "PUT", token, loaded.body);
  assert.deepEqual(second, { status: 200, body: { revision: 2 } });

  const restarted = await sharedCampaign(dir);
  assert.deepEqual(await request(restarted, "GET", token), {
    status: 200,
    body: { revision: 2, state: loaded.body.state },
  });
});

test("concurrent device saves with the same revision keep the winning snapshot", async (t) => {
  const { campaign } = await host(t);
  const states = [createGame(3), createGame(4)];
  states[1].gold = 11;
  const replies = await Promise.all(
    states.map((state) =>
      request(campaign, "PUT", campaign.token, { revision: 0, state }),
    ),
  );
  assert.deepEqual(replies.map((r) => r.status).sort(), [200, 409]);
  const winner = replies.findIndex((r) => r.status === 200);
  assert.equal(replies[1 - winner].body.revision, 1);
  const latest = await request(campaign, "GET", campaign.token);
  assert.deepEqual(latest.body, { revision: 1, state: states[winner] });
});

test("a paired save carries two fully explored heroes and their common chest in one revision", async (t) => {
  const {campaign} = await host(t);
  function explored(seed) {
    const state = createGame(seed);
    state.area = "mine";
    state.descent.lengths.fill(5);
    const lastFloor = 5 * state.descent.styles.length;
    while (true) {
      state.mine.survey = Object.fromEntries(state.mine.map.entries());
      if (state.floor === lastFloor) break;
      Object.assign(state.hero, state.mine.exit);
      assert.ok(useCurrentStairs(state).ok);
    }
    return state;
  }
  const active = explored(22);
  active.lodge = {active:2, resting:explored(32), serial:1, chest:[{
    key:1, from:1, item:{id:"loot-1", name:"Storm Bow", style:"shaft-bow", rune:"storm-2"}
  }]};
  assert.ok(Buffer.byteLength(JSON.stringify(active)) > 524288);
  assert.equal((await request(campaign,"PUT",campaign.token,{revision:0,state:active})).status,200);
  const {body} = await request(campaign,"GET",campaign.token);
  assert.equal(body.revision,1);
  assert.deepEqual(body.state,active);
});
