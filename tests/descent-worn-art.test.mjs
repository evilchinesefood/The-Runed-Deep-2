import assert from "node:assert/strict";
import test from "node:test";
import { drawFigure } from "../src/descent/figures.js";
import { GEAR_CATALOG } from "../src/descent/gear-catalog.js";
import { hasGearArt } from "../src/descent/worn-gear-art.js";

// Record the native game pixels. Coordinates here omit camera translation,
// since both the comparison portrait and dungeon call this same renderer.
function render(kind, options = {}) {
  const pixels = new Map();
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {},
    globalAlpha: 1,
    fillRect(x, y, w, h) {
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) pixels.set(i + "," + j, this.fillStyle);
    },
  };
  drawFigure(ctx, kind, 0, 0, 360, options);
  return pixels;
}

test("each loot catalog visual draws its own ground silhouette and worn appearance", () => {
  const ground = new Set();
  for (const visual of new Set(Object.values(GEAR_CATALOG).map(item => item.visual))) {
    assert.ok(hasGearArt(visual), "Missing artwork for " + visual);
    const drop = render(visual);
    assert.ok(new Set(drop.values()).size > 4, visual + " needs colored artwork");
    ground.add([...drop.keys()].sort().join(";"));
  }
  assert.equal(ground.size, new Set(Object.values(GEAR_CATALOG).map(i => i.visual)).size);
  const artFor = slot => [...new Set(Object.values(GEAR_CATALOG).filter(i => i.slot === slot).map(i => i.visual))];
  const weapons = artFor("weapon");
  const armor = artFor("torso");
  const worn = new Set();
  for (const weapon of weapons) {
    for (const coat of armor) {
      const appearance = { weaponStyle: weapon, torsoStyle: coat };
      worn.add(JSON.stringify([...render("hero", appearance)]));
      assert.notDeepEqual(render("hero",appearance), render("hero",{...appearance, swing:0.6}));
      assert.notDeepEqual(render("hero",appearance), render("hero",{...appearance, storm:true}));
    }
  }
  assert.equal(worn.size, weapons.length * armor.length);
});

test("each accessory changes the worn figure, including a shield over a satchel", () => {
  const accessories = new Set(Object.values(GEAR_CATALOG).filter(item => !["weapon","torso"].includes(item.slot)).map(item => item.visual));
  const bare = render("hero");
  for (const style of accessories) assert.notDeepEqual(render("hero", {gearStyles:[style]}), bare, style);
  assert.notDeepEqual(render("hero", {gearStyles:["satchel","shield"]}), render("hero", {gearStyles:["satchel"]}));
});
