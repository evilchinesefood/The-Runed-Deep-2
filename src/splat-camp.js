import { createProjection, createSplatBrush } from "./splat-brush.js";
import { createStillBrush } from "./splat-still.js";
import { painted, minePaint } from "./splat-mine.js";
import { paintCampForge, drawForgeFire } from "./splat-camp-forge.js";
import { paintCampEntrance, drawEntranceLamp } from "./splat-camp-entrance.js";
import { campPoint, paintCampYard } from "./splat-camp-yard.js";
import { drawCampWayfarer, kitOf } from "./splat-actors.js";

const forge = campPoint(-3.1, 0.16),
  entrance = campPoint(2.78, -0.68),
  wayfarer = campPoint(-0.14, 1.46);

export function createCampScene(container, controls) {
  const camera = createProjection();
  camera.y = 0.65;
  const landmarks = painted((brush) => {
    paintCampYard(brush, minePaint);
    paintCampForge(brush, forge[0], forge[2], minePaint);
    paintCampEntrance(brush, entrance[0], entrance[2], minePaint);
  });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let canvas,
    brush,
    gpu = false,
    active = false,
    paused = false,
    kit,
    previousKit = "",
    dirty = true,
    frame = 0,
    lastDraw = 0;

  function setup(fallback = false) {
    canvas = document.createElement("canvas");
    container.replaceChildren(canvas);
    if (!fallback) {
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false });
      if (gl) {
        try {
          brush = createSplatBrush(gl, camera);
          gpu = true;
          canvas.addEventListener(
            "webglcontextlost",
            () => {
              gpu = false;
              setup(true);
              dirty = true;
              refresh();
            },
            { once: true },
          );
          return;
        } catch {
          setup(true);
          return;
        }
      }
    }
    gpu = false;
    const ctx = canvas.getContext("2d", { alpha: false });
    brush = ctx ? createStillBrush(ctx, camera) : null;
  }
  setup();

  function place(cmd, anchor, left, right, top, bottom) {
    const p = camera.screen(...anchor),
      s = camera.scale,
      b = controls.querySelector('[data-cmd="' + cmd + '"]');
    b.style.left = ((p.x + left * s) / camera.width) * 100 + "%";
    b.style.top = ((p.y - top * s) / camera.height) * 100 + "%";
    b.style.width = (((right - left) * s) / camera.width) * 100 + "%";
    b.style.height = (((top + bottom) * s) / camera.height) * 100 + "%";
  }
  function layout() {
    const w = container.clientWidth,
      h = container.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(1, (gpu ? 400 : 310) / h, (gpu ? 990 : 780) / w);
    const width = Math.max(1, Math.round(w * ratio)),
      height = Math.max(1, Math.round(h * ratio));
    if (canvas.width !== width || canvas.height !== height || camera.width !== width) {
      camera.width = canvas.width = width;
      camera.height = canvas.height = height;
      camera.scale = Math.min(width / 14.2, height / 7.0);
      place("forge", forge, -1.72, 1.72, 2.65, 0.76);
      place("enter", entrance, -2.2, 2.2, 3.06, 0.99);
      dirty = true;
    }
  }
  function draw(t) {
    if (!brush || !kit) return;
    brush.begin();
    for (const mark of landmarks) brush.splat(...mark);
    drawForgeFire(brush, forge[0], forge[2], t, minePaint);
    drawEntranceLamp(brush, entrance[0], entrance[2], t, minePaint);
    drawCampWayfarer(brush, kit, wayfarer[0], wayfarer[2]);
    brush.flush();
    dirty = false;
  }
  function animate(now) {
    frame = 0;
    if (!active || document.hidden || paused) return;
    if (dirty || now - lastDraw >= 1000 / 24) {
      draw(now / 1000);
      lastDraw = now;
    }
    if (gpu && !motion.matches) frame = requestAnimationFrame(animate);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!active || document.hidden) return;
    layout();
    if (dirty) draw(motion.matches || !gpu ? 0 : performance.now() / 1000);
    if (!paused && gpu && !motion.matches) frame = requestAnimationFrame(animate);
  }
  new ResizeObserver(refresh).observe(container);
  motion.addEventListener("change", () => {
    dirty = true;
    refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  return {
    update(state, dialogOpen) {
      active = state.mode === "camp";
      paused = dialogOpen;
      if (active) {
        kit = kitOf(state);
        const key = JSON.stringify(kit);
        if (key !== previousKit) {
          dirty = true;
          previousKit = key;
        }
      }
      refresh();
    },
    setPaused(value) {
      paused = value;
      refresh();
    },
  };
}
