import test from "node:test";
import assert from "node:assert/strict";
import { createGame, enterFromTown, portal, attack, useCurrentStairs } from "../src/descent/game.js";
import { rollGear } from "../src/descent/gear-catalog.js";
import { roll } from "../src/descent/random.js";

function town(seed=71) {
  const state = createGame(seed);
  Object.assign(state.hero,{x:10,y:4});
  return state;
}
function fresh(modifier,mode="normal") {
  const state = town();
  assert.ok(enterFromTown(state,mode,"winch",modifier).ok);
  return state;
}

test("Elite Hunt marks one stronger enemy per generated floor; its guaranteed extra item is earned", () => {
  let state = fresh("elite","hard");
  const ordinary = fresh("none","hard");
  const elites = state.mine.enemies.filter(enemy => enemy.mineElite);
  assert.equal(elites.length,1);
  const [elite] = elites;
  const counterpart = ordinary.mine.enemies.find(enemy => enemy.id === elite.id);
  assert.equal(elite.maxHp,2*counterpart.maxHp);
  const open = [-1,1].map(dx=>({x:elite.x+dx,y:elite.y})).find(p=>".r=:".includes(state.mine.map[p.y]?.[p.x] ?? "#"));
  Object.assign(state.hero,open);
  elite.hp=1;
  assert.ok(attack(state,elite.id).ok);
  const drop=state.mine.drops.find(d=>d.id.startsWith("elite-loot-"));
  assert.ok(drop?.earned);
  Object.assign(state.hero,state.mine.exit);
  assert.ok(useCurrentStairs(state).ok);
  assert.equal(state.mine.enemies.filter(e=>e.mineElite).length,1);
  state.mine.enemies=[];
  assert.ok(portal(state).ok);
  state=JSON.parse(JSON.stringify(state));
  Object.assign(state.hero,{x:10,y:4});
  assert.ok(enterFromTown(state,"continue").ok);
  assert.equal(state.descent.modifier,"elite");
});

test("Blood Price stacks with difficulty and favors Life-on-hit gear only in the mine", () => {
  for (const mode of ["hard","normal"]) {
    const normal = fresh("none",mode), blood = fresh("blood",mode);
    for (const s of [normal,blood]) {
      const foe=s.mine.enemies[0];
      Object.assign(s.hero,{x:foe.x-1,y:foe.y});
      attack(s,foe.id);
    }
    assert.equal(normal.hero.hp-blood.hero.hp,3);
  }
  function samples(state) {
    const rng={rng:237};
    return Array.from({length:600},(_,i)=>rollGear(state,String(i),"weapon",n=>roll(rng,n)));
  }
  const normal=fresh("none"), blood=fresh("blood");
  const leech = items => items.filter(i=>i.rune==="gore" || i.affixes.some(a=>a.id==="sanguine")).length;
  assert.ok(leech(samples(blood)) > leech(samples(normal))*1.5);
  for(const s of [normal,blood]) s.rift={id:"winch",tier:1};
  assert.deepEqual(samples(blood),samples(normal));
});

test("an unknown modifier cannot replace a descent; an ordinary fresh hunt clears a prior modifier", () => {
  const s=town();
  const start=structuredClone(s);
  assert.equal(enterFromTown(s,"normal","winch","unknown").ok,false);
  assert.deepEqual(start,s);
  s.descent.modifier="blood";
  assert.ok(enterFromTown(s,"normal","winch").ok);
  assert.equal(s.descent.modifier,"none");
});
