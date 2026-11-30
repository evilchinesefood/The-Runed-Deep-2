import assert from "node:assert/strict";
import test from "node:test";
import {createRiftRoom} from "../src/descent/rift-rooms.js";
import {RIFTS} from "../src/descent/rift.js";

test("every Rift chamber connects its entry, elite and exit, with escape tiles beside the fight", () => {
  const plans = new Set();
  for (const id of Object.keys(RIFTS)) for (let stage = 0; stage < 3; stage++) {
    const room = createRiftRoom(stage,id);
    assert.equal(room.style,id);
    const {map,entry,spawn,exit} = room;
    plans.add(room.plan);
    assert.ok(map.every(row => row.length === map[0].length));
    assert.equal(map[entry.y][entry.x], "<");
    assert.equal(map[exit.y][exit.x], ">");
    const key = ({x,y}) => x + "," + y;
    const open = (x,y) => ".r=<>".includes(map[y]?.[x] ?? "#");
    const walk = [entry], seen = new Set([key(entry)]);
    for (const p of walk) {
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const q = {x:p.x+dx,y:p.y+dy};
        if (open(q.x,q.y) && !seen.has(key(q))) {
          seen.add(key(q));
          walk.push(q);
        }
      }
    }
    assert.ok(seen.has(key(spawn)) && seen.has(key(exit)));
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) assert.ok(open(spawn.x+dx,spawn.y+dy));
    for (const feature of room.features) {
      for (let y=feature.y-1;y<=feature.y;y++) for (let x=feature.x-1;x<=feature.x+1;x++) {
        assert.equal(map[y][x], "#", "wall artwork must stay off playable tiles");
      }
    }
    assert.ok(room.props.every(p => map[p.y][p.x] === "#"));
    assert.equal(map.flatMap(row => [...row]).filter(t => t === "@" || t === ">").length, 1);
  }
  assert.equal(plans.size,Object.keys(RIFTS).length * 3);
});

for (const id of ["barrow","cloister","glassworks","stormroot"]) test(id + " boss chamber leaves off-axis refuge at entry and along the approach", () => {
  const {map, spawn, entry} = createRiftRoom(2, id);
  for (const p of [entry, spawn]) {
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      assert.equal(map[p.y + dy][p.x + dx], ".");
    }
  }
  for (let y = spawn.y; y < entry.y; y++) {
    assert.equal(map[y][spawn.x], ".");
    assert.equal(map[y][spawn.x - 1], ".");
    assert.equal(map[y][spawn.x + 1], ".");
  }
});
