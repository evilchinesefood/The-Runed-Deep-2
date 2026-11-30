import assert from "node:assert/strict";
import test from "node:test";
import { attack, createGame, enterEndless, enterRift, leaveEndless, portal, upgradeMineLayout, useCurrentStairs } from "../src/descent/game.js";
import { endlessItemLevel, endlessProgress } from "../src/descent/endless.js";
import { selectHero } from "../src/descent/lodge.js";
import { rollGear } from "../src/descent/gear-catalog.js";
import { createTownUI } from "../src/descent/town-qol-ui.js";

const reload = state => JSON.parse(JSON.stringify(state));
const position = ({x,y}) => ({x,y});
function campaign(seed=33) {
  const s = createGame(seed);
  s.riftsById = {binding:{completed:true},cut:{riftProgress:{selected:1,unlocked:2}}};
  s.deepest = 12;
  s.returnTile = position(s.mine.exit);
  s.descent.modifier = "blood";
  Object.assign(s.hero,{x:10,y:4});
  return s;
}
function stairs(s) {
  Object.assign(s.hero,s.mine.exit);
  return useCurrentStairs(s);
}
function beside(s,foe) {
  for (const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1]]) {
    const x = foe.x + dx, y = foe.y + dy;
    if (".=r".includes(s.mine.map[y]?.[x] ?? "#")) {
      Object.assign(s.hero,{x,y});
      return;
    }
  }
  assert.fail("No accessible tile by enemy");
}

test("only Sigrun's victor can choose an unlocked endless depth at the entrance", () => {
  const s = campaign();
  s.riftsById.binding.completed = false;
  const closed = reload(s);
  assert.equal(enterEndless(s,1).ok,false);
  assert.deepEqual(s,closed);
  s.riftsById.binding.completed = true;
  for (const depth of [2,0,-1,NaN,1.5,"1",Infinity]) assert.equal(enterEndless(s,depth).ok,false);
  Object.assign(s.hero,{x:6,y:8});
  assert.equal(enterEndless(s,1).ok,false);
});

test("depths have three generated compact floors, scaled enemies and loot, and a mandatory last guard", () => {
  let s = campaign();
  const original = reload(s), maps = new Set();
  for (const depth of [1,1,2]) {
    const {unlocked} = endlessProgress(s);
    Object.assign(s.hero,{x:10,y:4});
    assert.ok(enterEndless(s,depth).ok);
    assert.equal(enterRift(s,1).ok,false);
    maps.add(s.mine.map.join(""));
    for (const floor of [1,2,3]) {
      assert.equal(s.mine.rooms.length,3);
      assert.equal(s.floor,floor);
      assert.equal(s.deepest,original.deepest);
      assert.equal(s.descent.modifier,undefined);
      assert.equal(s.mine.gearSpot,undefined);
      assert.equal(rollGear(s,"weapon","weapon",()=>0).level,endlessItemLevel(depth,floor));
      s = reload(s);
      upgradeMineLayout(s);
      if (floor === 3) {
        const before = s.turn;
        assert.equal(stairs(s).ok,false);
        assert.equal(s.turn,before);
        const guard = s.mine.enemies.find(e=>e.endlessGuard);
        const hp = guard.maxHp;
        beside(s,guard);
        guard.hp = 1;
        const {events} = attack(s,guard.id);
        assert.ok(events.some(e=>e.type === "depth-warden"));
        assert.equal(events.find(e=>e.type === "kill" && e.target === guard.id).name, "Depth Warden");
        assert.ok(hp>=150);
      }
      assert.ok(stairs(s).ok);
    }
    assert.equal(s.lastHaul.endless.outcome,"cleared");
    assert.equal(s.lastHaul.endless.depth,depth);
    assert.equal(s.lastHaul.endless.unlocked,depth === unlocked ? depth+1 : undefined);
    assert.deepEqual(endlessProgress(s),{selected:depth,unlocked:Math.max(unlocked,depth+1)});
    assert.deepEqual(s.mine,original.mine);
    assert.deepEqual(s.descent,original.descent);
    assert.deepEqual(s.returnTile,original.returnTile);
    assert.deepEqual(s.riftsById,original.riftsById);
    assert.equal(s.deepest,original.deepest);
    assert.ok(s.pack.some(i=>i.id.startsWith("warden-loot-") && i.level===endlessItemLevel(depth,3)));
  }
  assert.equal(maps.size,3);
  assert.ok(portal(s).ok);
  assert.deepEqual(position(s.hero),original.returnTile);
});

test("endless retreat and death restore the ordinary mine and bank earned gear from visited floors once", () => {
  for (const fate of ["retreated","defeated"]) {
    const s = campaign(52), original = reload(s);
    assert.ok(enterEndless(s).ok);
    const item = rollGear(s,"earned","weapon",()=>0);
    s.mine.drops.push({item,earned:true,...s.mine.entry});
    assert.ok(stairs(s).ok);
    Object.assign(s.hero,s.mine.entry);
    assert.ok(useCurrentStairs(s).ok);
    assert.ok(stairs(s).ok);
    assert.equal(portal(s).interaction,"endless-retreat");
    if (fate === "retreated") {
      assert.ok(leaveEndless(s).ok);
      assert.equal(leaveEndless(s).ok,false);
    } else {
      const foe=s.mine.enemies[0];
      beside(s,foe);
      s.hero.hp=1;
      foe.intent={attack:"slinger",label:"Aimed Shot",target:position(s.hero),tiles:[position(s.hero)]};
      assert.ok(attack(s,foe.id).events.some(e=>e.type==="death"));
      assert.equal(s.hero.hp,s.hero.maxHp);
    }
    assert.equal(s.lastHaul.endless.outcome,fate);
    assert.deepEqual(endlessProgress(s),{unlocked:1,selected:1});
    assert.deepEqual(s.mine,original.mine);
    assert.deepEqual(s.descent,original.descent);
    assert.deepEqual(s.returnTile,original.returnTile);
    assert.equal(s.pack.filter(i=>i.id==="earned").length,1);
  }
});

test("the endless recap reports the deepest floor reached after climbing back to retreat", () => {
  let s = campaign();
  assert.ok(enterEndless(s).ok);
  assert.ok(stairs(s).ok);
  assert.ok(stairs(s).ok);
  for (const floor of [2, 1]) {
    Object.assign(s.hero, s.mine.entry);
    assert.ok(useCurrentStairs(s).ok);
    assert.equal(s.floor, floor);
  }
  assert.equal(portal(s).interaction, "endless-retreat");
  assert.ok(leaveEndless(s).ok);
  s = reload(s);
  const stats = new Map();
  createTownUI({
    state: s,
    show: (_title, _summary, render) => render(),
    stat: (label, value) => stats.set(label, value),
    choice: () => {},
  }).recap();
  assert.equal(stats.get("Floors reached"), "3 / 3");
});

test("depth raises matching foes' life and actual incoming hits on an identical generated layout", () => {
  function sample(depth) {
    const s=campaign(81);
    s.endlessProgress={unlocked:2,selected:1};
    assert.ok(enterEndless(s,depth).ok);
    const foe=s.mine.enemies[0];
    beside(s,foe);
    foe.intent={attack:"slinger",label:"Aimed Shot",target:position(s.hero),tiles:[position(s.hero)]};
    const hit=attack(s,foe.id).events.find(e=>e.type==="hit"&&e.target==="hero");
    return [foe.maxHp,hit.amount,rollGear(s,"base","weapon",()=>0).base];
  }
  const a=sample(1),b=sample(2);
  assert.ok(b.every((n,i)=>n>a[i]));
});

test("a resting hero keeps their underway endless run while a second hero has their own campaign gate", () => {
  let s=campaign();
  assert.ok(enterEndless(s,1).ok);
  assert.ok(stairs(s).ok);
  const floor=reload(s.mine), checkpoint=reload(s.endless.checkpoint);
  assert.ok(selectHero(s,2,()=>createGame(13)));
  assert.equal(s.endless,undefined);
  assert.equal(s.endlessProgress,undefined);
  Object.assign(s.hero,{x:10,y:4});
  assert.equal(enterEndless(s,1).ok,false);
  s=reload(s);
  assert.ok(selectHero(s,1,()=>createGame(13)));
  assert.equal(s.floor,2);
  assert.deepEqual(s.mine,floor);
  assert.deepEqual(s.endless.checkpoint,checkpoint);
  assert.ok(leaveEndless(s).ok);
  Object.assign(s.hero,{x:10,y:4});
  assert.ok(enterRift(s,1).ok);
  assert.equal(s.endless,undefined);
  assert.equal(rollGear(s,"rift","weapon",()=>0).level,4);
});
