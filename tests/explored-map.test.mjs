import test from "node:test";
import assert from "node:assert/strict";
import { mapSignals } from "../src/descent/mine-survey.js";
import { drawExploredMap, rememberFind, rememberedFinds, retraceRoute, surveyFloor } from "../src/descent/explored-map.js";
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

test("map travel respects unexplored ground, visible danger and stair landings", () => {
  const map = ["#########", "#<....>.#", "#.......#", "#########"];
  const state = { area: "mine", hero: { x: 1, y: 1 }, mine: {
    map, survey: {1: "#<   .>.#", 2: "#:::::::#"}, enemies: [], traps: []
  }};
  const route = retraceRoute(state, 6, 1);
  assert.ok(route.length);
  assert.ok(route.every(p => [":", "."].includes(state.mine.survey[p.y][p.x])));
  assert.equal(Math.max(Math.abs(route.at(-1).x - 6), Math.abs(route.at(-1).y - 1)), 1);
  assert.equal(retraceRoute(state, 3, 1), null);
  state.mine.traps.push({x:4, y:2, seen:true, spent:false});
  assert.equal(retraceRoute(state, 6, 1), null);
  state.mine.traps = [];
  state.mine.enemies.push({id:"foe", x:2, y:2});
  assert.equal(retraceRoute(state,6,1), null);
});

test("an inspected floor drop stays marked until collected and survives save/load", () => {
  const drop = {id:"rack-1", x:4, y:5, item:{name:"Glaive"}};
  const state = {area:"mine", mine:{drops:[drop]}};
  assert.deepEqual(rememberedFinds(state.mine), []);
  assert.equal(rememberFind(state,drop),true);
  assert.equal(rememberFind(state,drop),false);
  const loaded = JSON.parse(JSON.stringify(state));
  assert.equal(rememberedFinds(loaded.mine)[0].item.name, "Glaive");
  loaded.mine.drops.pop();
  assert.deepEqual(rememberedFinds(loaded.mine), []);
});

test("a scrolled phone chart maps touches to the same explored tiles as a fresh chart", () => {
  const position = {x: 21, y: 3};
  let left = 10;
  const canvas = {
    getContext: () => ({
      fillRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
    }),
    getBoundingClientRect: () => ({left, top: 50, width: canvas.width, height: canvas.height}),
  };
  const mine = { survey: {3: " ".repeat(20) + ":".repeat(52)} };
  const chart = drawExploredMap(canvas, mine, position);
  assert.deepEqual(chart.tileAt(left + chart.heroX, 50 + chart.heroY), position);
  left -= 300;
  assert.deepEqual(chart.tileAt(left + chart.heroX + 24 * 16, 50 + chart.heroY), {x: 37, y: 3});
});

test("a wall hides untouched traps and caches until they enter line of sight", () => {
  const mine = {map:["#######","#..+..#","#######"],enemies:[],traps:[{x:4,y:1}],caches:[{x:5,y:1}]};
  const state = {area:"mine",hero:{x:2,y:1},mine};
  surveyFloor(state);
  assert.ok(!mine.traps[0].seen && !mine.caches[0].seen);
  assert.deepEqual(mapSignals(mine), []);
  mine.map[1] = "#../..#";
  surveyFloor(state);
  assert.ok(mine.traps[0].seen && mine.caches[0].seen);
  assert.deepEqual(mapSignals(mine).map(mark => mark.kind), ["trap", "cache"]);
  mine.caches[0].claimed = true;
  assert.deepEqual(mapSignals(mine).map(mark => mark.kind), ["trap"]);
});
