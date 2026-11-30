import { townDoors } from "../src/descent/town-layout.js";
import test from "node:test";
import assert from "node:assert/strict";
import { rollAffix, perfectAffixes, affixRollText, affixRollRange, itemDetails } from "../src/descent/loot-rules.js";
import { createGame } from "../src/descent/game.js";
import { workGear, FORGE_TILE } from "../src/descent/blacksmith.js";

test("maximum normal and doubled rolls use separate ceilings, including percentage steps", () => {
  const item = {slot:"weapon",level:8};
  for (const [critical, high, expected] of [[false, true, 4],[true, true,8],[true,false,2]]) {
    const rolls = [0,critical ? 99 : 0,high ? 3 : 0];
    const affix = rollAffix(item,item.level,() => rolls.shift());
    assert.equal(affix.value,expected);
    assert.equal(perfectAffixes({...item,affixes:[affix]}).length,Number(high));
    assert.equal(affix.rollRange.max,critical ? 8 : 4);
  }
  const pct = {id:"keen", value:12};
  assert.equal(affixRollText(item,pct),"+12% of 12% crit chance");
  assert.deepEqual(perfectAffixes({...item,affixes:[pct]}),[pct]);
});

test("historic floors reconstruct legacy rolls while missing or impossible provenance stays unknown", () => {
  const old = {id:"mighty",value:8,critical:true};
  assert.deepEqual(perfectAffixes({level:8,affixes:[old]}),[old]);
  assert.deepEqual(perfectAffixes({affixes:[old]}),[]);
  assert.equal(affixRollRange({level:2},old),null);
  const frozen = {...old,rollRange:{min:2,max:8}};
  assert.deepEqual(perfectAffixes({level:100,affixes:[frozen]}),[frozen]);
  assert.deepEqual(itemDetails({level:8,affixes:[old]}).find(([label]) => label.includes("Doubled")),
    ["Mighty · ★ Doubled","+8 of 8 Might"]);
});

test("paying for an affix replacement preserves its ceiling through save, accept and temper", () => {
  const s = createGame(293);
  Object.assign(s.hero,townDoors.A);
  s.gold = 100;
  s.weapon.level = 8;
  s.weapon.affixes = [{id:"mighty",value:8,critical:true}];
  assert.ok(workGear(s,"weapon","reforge",0).ok);
  const saved = JSON.parse(JSON.stringify(s));
  const replacement = saved.weapon.affixOffer.replacement;
  assert.ok(replacement.rollRange.max >= replacement.value);
  assert.ok(workGear(saved,"weapon","accept-affix").ok);
  assert.deepEqual(saved.weapon.affixes[0],replacement);
  Object.assign(saved.hero,FORGE_TILE);
  assert.ok(workGear(saved,"weapon","temper").ok);
  assert.deepEqual(saved.weapon.affixes[0].rollRange,replacement.rollRange);
});
