import test from "node:test";
import assert from "node:assert/strict";
import { openSave } from "../src/descent/save.js";

function browser(t) {
  const data = new Map();
  const host = {revision: 7, state: {version: 1, turn: 10, gear: "knife"}};
  const statuses = [], notices = [];
  let override;
  const put = (update) => {
    if (update.revision !== host.revision) return Response.json({}, {status: 409});
    host.state = update.state;
    return Response.json({revision: ++host.revision});
  };
  const globals = {
    localStorage: {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
      removeItem: key => data.delete(key),
    },
    location: new URL("http://localhost/#pair=disposable"),
    history: {replaceState() { location.hash = ""; }},
    fetch: async (_path, {method, body}) => method === "GET" ? Response.json(host)
      : (override ?? put)(JSON.parse(body)),
  };
  for (const [key,value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true});
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  return {
    host, data, put, statuses, notices,
    setPut(fn) { override = fn; },
    open: () => openSave(() => ({version:1}), (...args) => notices.push(args), () => {}, text => statuses.push(text)),
  };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test("a failed PUT survives reload and preserves turns queued during the request", async t => {
  const b = browser(t);
  const session = await b.open();
  const gate = Promise.withResolvers();
  b.setPut(() => gate.promise);
  session.state.turn++;
  session.store();
  session.state.turn++;
  session.state.gear = "rift axe";
  session.store();
  gate.reject(Error("offline"));
  await tick();
  assert.equal(b.statuses.at(-1), "Sync paused");
  b.setPut(null);
  const recovered = await b.open();
  assert.equal(recovered.state.gear, "rift axe");
  assert.equal(b.host.state.turn, 12);
  assert.equal(b.host.revision, 8);
  assert.deepEqual((await b.open()).state, recovered.state);
});

for (const queueNext of [false, true]) {
  test("lost acknowledgment recovers " + (queueNext ? "with a queued turn" : "without duplicating the turn"), async t => {
    const b = browser(t);
    const session = await b.open();
    const gate = Promise.withResolvers();
    b.setPut(update => { b.put(update); return gate.promise; });
    session.state.turn++;
    session.store();
    if (queueNext) {
      session.state.turn++;
      session.store();
    }
    gate.reject(Error("reply lost"));
    await tick();
    b.setPut(null);
    const resumed = await b.open();
    assert.equal(resumed.state.turn, queueNext ? 12 : 11);
    assert.equal(b.host.revision, queueNext ? 9 : 8);
    assert.equal(resumed.state._pairedWrite, undefined);
  });
}

test("a real conflict resumes the winning device instead of replaying stale turns", async t => {
  const b = browser(t);
  const session = await b.open();
  b.put({revision:7, state:{version:1,turn:11,gear:"other hero's shield"}});
  session.state.turn++;
  session.store();
  await tick();
  const resumed = await b.open();
  assert.equal(resumed.state.gear, "other hero's shield");
  assert.equal(b.host.revision, 8);
});

test("an old paired cache still yields to the host and browser-only saves still load", async t => {
  const b = browser(t);
  const key = "runed-deep:first-descent:v1";
  b.data.set(key + ":paired:disposable", JSON.stringify({version:1,turn:3}));
  assert.equal((await b.open()).state.turn, 10);
  b.data.delete(key + ":link");
  b.data.set(key, JSON.stringify({version:1,turn:16}));
  const local = await b.open();
  assert.equal(local.shared, false);
  local.state.turn++;
  local.store();
  assert.equal((await b.open()).state.turn, 17);
  assert.equal(b.host.revision, 7);
});

test("full browser storage still pairs and saves directly to the host", async t => {
  const b = browser(t);
  localStorage.setItem = () => { throw Error("quota"); };
  const session = await b.open();
  assert.equal(session.shared, true);
  assert.ok(location.hash.includes("pair="));
  session.state.turn++;
  session.store();
  await tick();
  assert.equal(b.host.state.turn, 11);
  assert.equal(b.statuses.at(-1), "Saved to host");
});

test("a turn held only in memory can retry after the network recovers", async t => {
  const b = browser(t);
  const session = await b.open();
  localStorage.setItem = () => { throw Error("quota"); };
  b.setPut(() => { throw Error("offline"); });
  session.state.gear = "earned item";
  session.store();
  await tick();
  const [,lock,retry] = b.notices.at(-1);
  assert.equal(lock, true);
  b.setPut(null);
  assert.equal(await retry(), true);
  assert.equal(b.host.state.gear, "earned item");
  assert.equal(b.host.revision, 8);
});
