import test from "node:test";
import assert from "node:assert/strict";
import { buildStats, equipPlan, equipItem, projectEquipment } from "../src/descent/gear.js";
import { GEAR_CATALOG, randomLootSlot, rollGear, rollStrongboxGear } from "../src/descent/gear-catalog.js";
import { AFFIXES, SETS, UNIQUES } from "../src/descent/loot-rules.js";
import { roll } from "../src/descent/random.js";

test("seeded drops cover every slot, signature and set piece; rare critical affixes keep their values through reload", () => {
  const state = {floor:12, kills:80, rng:714};
  const random = n => roll(state,n);
  const slots = new Set(), uniques = new Set(), setPieces = new Set(), rarities = new Set();
  let critical = false, cursed = false;
  for (let i = 0; i < 15000; i++) {
    const slot = randomLootSlot(state,random);
    const item = rollGear(state, String(i), slot, random);
    slots.add(slot);
    rarities.add(item.rarity);
    if (item.unique) uniques.add(item.unique);
    if (item.set) setPieces.add(item.style);
    if (item.curse) cursed = true;
    const ids = item.affixes.map(a => a.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const affix of item.affixes) {
      assert.ok(!AFFIXES[affix.id].slots || AFFIXES[affix.id].slots.includes(slot));
      critical ||= affix.critical;
    }
    if (i % 200 === 0) assert.deepEqual(JSON.parse(JSON.stringify(item)), item);
  }
  assert.deepEqual(slots, new Set(Object.values(GEAR_CATALOG).map(f=>f.slot)));
  assert.deepEqual(uniques, new Set(Object.keys(UNIQUES)));
  assert.deepEqual(setPieces, new Set(Object.values(SETS).flatMap(s=>Object.keys(s.pieces))));
  assert.deepEqual(rarities, new Set(["common","enchanted","rare","set","unique"]));
  assert.ok(critical && cursed);
});

test("two ring positions and a two-handed bow preserve displaced equipment and preview the same loadout", () => {
  const state = {pack:[], weapon:{id:"knife",base:3}, offhand:{id:"shield",style:"iron-buckler",armor:2}};
  const bow = {id:"bow",style:"shaft-bow",base:9};
  const before = structuredClone(state);
  const preview = projectEquipment(state,bow);
  assert.deepEqual(state,before);
  equipItem(state,bow);
  assert.deepEqual(buildStats(state), buildStats(preview));
  assert.equal(buildStats(state).range,4);
  assert.deepEqual(state.pack.map(i=>i.id),["knife","shield"]);
  assert.ok(equipPlan(state,state.pack[1]).error);
  for (const id of ["one","two","three"]) {
    equipItem(state,{id,slot:"ring",style:"iron-band"},id === "three" ? "ring2" : undefined);
  }
  assert.equal(state.ring1.id,"one");
  assert.equal(state.ring2.id,"three");
  assert.equal(state.pack.at(-1).id,"two");
});

test("distinct set pieces, uniques, curses, and a socket can combine; duplicate set rings count once", () => {
  const ring = {style:"iron-band",set:"stormwatch",rune:"rime"};
  const state = {
    weapon:{id:"weapon",style:"ember-maul",base:8,unique:"breaker",rune:"storm"},
    ring1:{...ring,id:"left"}, ring2:{...ring,id:"right"},
    cloak:{id:"cloak",style:"shaft-cloak",set:"stormwatch",cursed:true,curse:{stat:"might",value:-3}},
    hero:{attributes:{might:1}},
  };
  const stats = buildStats(state);
  assert.deepEqual(stats.sets,[{id:"stormwatch",count:2}]);
  assert.deepEqual(new Set(stats.abilities),new Set(["cleave","frost","chain"]));
  assert.equal(stats.damage,10);
  assert.equal(stats.leech,2);
  state.cloak.cursed = false;
  assert.equal(buildStats(state).damage,13);
  assert.equal(buildStats(state).leech,2);
  assert.equal(buildStats(state).crit,16);
});

test("guarded strongboxes generate high bases and can directly award every eligible signature", () => {
  const state = {floor:Math.max(...Object.values(GEAR_CATALOG).map(family=>family.minFloor)),kills:0};
  const namedCount = Object.keys(UNIQUES).length +
    Object.values(SETS).reduce((n, set) => n + Object.keys(set.pieces).length, 0);
  const seen = new Set();
  for (let i = 0; i < namedCount; i++) {
    const rolls = [0,i]; // signature branch, then index in the family-eligible pool
    const item = rollStrongboxGear(state, "treasure", n => (rolls.shift() ?? 0) % n);
    assert.equal(item.slot,GEAR_CATALOG[item.style].slot);
    if (item.unique) assert.equal(item.style,UNIQUES[item.unique].family);
    if (item.set) assert.equal(item.name,SETS[item.set].pieces[item.style]);
    assert.equal(item.affixes.length,item.unique ? 3 : 2);
    seen.add(item.name);
  }
  assert.equal(seen.size,namedCount);
  const rolls = [1]; // ordinary reward branch still guarantees at least one affix
  assert.ok(rollStrongboxGear(state, "treasure", n => (rolls.shift() ?? 0) % n).affixes.length > 0);
});
