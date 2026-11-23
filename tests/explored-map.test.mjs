import test from "node:test";
import assert from "node:assert/strict";
import { surveyFloor } from "../src/descent/explored-map.js";
import { step } from "../src/descent/game.js";

test("a survey remembers footsteps, reveals a stair only after opening the door, and survives serialization", () => {
  const state = {
    area: "mine", floor: 1, turn: 0, hero: {x: 2, y: 1},
    mine: { style: "winch", enemies: [], map: ["###########", "#<..+...>.#", "###########"] },
  };
  surveyFloor(state);
  assert.equal(state.mine.survey[1][2], ":");
  assert.ok(!state.mine.survey[1].includes(">"));
  step(state, 3, 1);
  surveyFloor(state);
  assert.equal(state.mine.survey[1].slice(2,4), "::");
  step(state, 4, 1);
  surveyFloor(state);
  assert.equal(state.mine.survey[1][8], ">");
  const loaded = JSON.parse(JSON.stringify(state));
  loaded.area = "town";
  surveyFloor(loaded);
  assert.deepEqual(loaded.mine.survey, state.mine.survey);
});
