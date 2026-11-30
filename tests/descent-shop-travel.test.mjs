import assert from "node:assert/strict";
import test from "node:test";
import {createGame, pathTo, step} from "../src/descent/game.js";
import {townDoors, townBuildingAt} from "../src/descent/town-layout.js";

test("tapping a shop roof or door targets the same counter and each counter is walkable from every other one", () => {
  const interactions = {I:"inn", F:"forge", E:"entrance", A:"A", R:"R", O:"O"};
  const state = createGame(270);
  for (const [service, door] of Object.entries(townDoors)) {
    assert.equal(townBuildingAt(door.x, door.y), service);
    assert.equal(townBuildingAt(door.x, door.y - 2), service);
    for (const start of Object.values(townDoors)) {
      if (start === door) continue;
      Object.assign(state.hero, start);
      const route = pathTo(state, door.x, door.y);
      assert.deepEqual(route.at(-1), door);
      for (const point of route) {
        const arrival = step(state, point.x, point.y);
        assert.ok(arrival.ok);
        assert.equal(arrival.interaction, point === route.at(-1) ? interactions[service] : undefined);
      }
    }
  }
});
