import assert from "node:assert/strict";
import test from "node:test";
import { createProjection } from "../src/splat-brush.js";

test("a click on a projected floor tile resolves to that tile after panning and zooming", () => {
  const camera = createProjection();
  camera.width = 701;
  camera.height = 368;
  for (const [x, z, height, scale] of [
    [7, 12, 0.7, 46],
    [4.25, 9.6, 0.7, 64],
    [2, 3, 1.2, 34],
  ]) {
    Object.assign(camera, { x, z, y: height, scale });
    for (const [tx, tz] of [
      [7, 11],
      [5, 9],
      [9, 13],
    ]) {
      const pixel = camera.screen(tx, 0, tz);
      const floor = camera.ground(pixel.x, pixel.y);
      assert.ok(Math.abs(floor.x - tx) < 1e-8);
      assert.ok(Math.abs(floor.z - tz) < 1e-8);
      assert.ok(camera.screen(tx, 1, tz).y < pixel.y);
    }
  }
});
