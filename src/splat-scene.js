import { createProjection, createSplatBrush } from "./splat-brush.js";
import { createSplatMine } from "./splat-mine.js";
import { drawTollWarning } from "./splat-bell-waves.js";
import { createSplatActors } from "./splat-actors.js";
import { createLootReveals } from "./splat-loot.js";
import { createTacticalView } from "./tactical-view.js";

const mark = { layer: 1.8, soft: 0.12 };
const enemyBounds = {
  draugr: [0.9, 1.31],
  archer: [0.69, 1.58],
  warden: [1.97, 2.32],
  keeper: [2.13, 2.48],
};
function tileCorners(brush, x, z, color, radius = 0.447) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const px = x + a * radius,
        pz = z + b * radius;
      brush.stroke(px, 0.035, pz, px - a * 0.16, 0.035, pz, 0.02, color, mark);
      brush.stroke(px, 0.035, pz, px, 0.035, pz - b * 0.16, 0.02, color, mark);
    }
}
function drawGuides(brush, state, view, path, skill, time) {
  for (const e of state.run.enemies) {
    if (e.hp <= 0 || !e.intent || !view.known.has(e.x + "," + e.y)) continue;
    if (e.intent.kind === "toll") {
      drawTollWarning(brush, e, view, time);
      continue;
    }
    for (const p of e.intent.tiles) {
      if (!view.contains(p.x, p.y) || !view.known.has(p.x + "," + p.y))
        continue;
      const slam = e.intent.kind === "slam";
      const warm = slam ? "#f6a760" : "#ed9d83";
      const center = e.intent.tiles[0];
      const dx = center.x - e.x,
        dz = center.y - e.y;
      const length = Math.hypot(dx, dz) || 1;
      const ux = dx / length,
        uz = dz / length;
      const r = 0.15 + 0.012 * Math.sin(time * 3.4);
      tileCorners(brush, p.x, p.y, warm);
      if (slam) {
        // Two short bars across the blow show the width of the chain sweep.
        for (const side of [-1, 1]) {
          const x = p.x + ux * r * side,
            z = p.y + uz * r * side;
          brush.stroke(
            x - uz * 0.29,
            0.045,
            z + ux * 0.29,
            x + uz * 0.29,
            0.045,
            z - ux * 0.29,
            0.036,
            warm,
            mark,
          );
        }
        continue;
      }
      // The arrowhead points along the shot, on the one tile the archer marked.
      const tipX = p.x + ux * r,
        tipZ = p.y + uz * r;
      for (const side of [-1, 1]) {
        brush.stroke(
          p.x - ux * r - uz * r * side,
          0.04,
          p.y - uz * r + ux * r * side,
          tipX,
          0.04,
          tipZ,
          0.029,
          warm,
          mark,
        );
      }
      brush.stroke(
        p.x - ux * r * 1.45,
        0.04,
        p.y - uz * r * 1.45,
        tipX,
        0.04,
        tipZ,
        0.02,
        warm,
        mark,
      );
    }
  }
  for (let i = 0; i < path.length; i++) {
    const p = path[i],
      x = p.x ?? p[0],
      z = p.y ?? p[1];
    if (i === path.length - 1) tileCorners(brush, x, z, "#a5ded7", 0.39);
    else brush.splat(x, 0.055, z, 0.073, 0.015, 0.073, "#a1ccc0", mark);
  }
  for (const p of skill) {
    const x = p.x ?? p[0],
      z = p.y ?? p[1];
    brush.splat(x, 0.025, z, 0.44, 0.01, 0.44, "#3da8ad", {
      layer: 1.7,
      soft: 0.55,
      opacity: 0.48,
    });
    tileCorners(brush, x, z, "#9ce4dc", 0.39);
  }
}

export function createScene(
  container,
  { onTileClick = () => {}, onTileHover = () => {} } = {},
) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl) return createTacticalView(container, { onTileClick, onTileHover });
  const camera = createProjection();
  let brush = createSplatBrush(gl, camera);
  const actors = createSplatActors();
  const loot = createLootReveals();
  canvas.className = "mine-canvas";
  canvas.setAttribute("aria-label", "Isometric view of the mine");
  canvas.style.imageRendering = "pixelated";
  container.append(canvas);
  let mine = null,
    state = null,
    seedKey = null,
    raf = 0,
    lastTime = 0,
    zoom = 1,
    snap = true,
    lost = false;
  let path = [],
    skill = [],
    hoverKey = null;
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const view = {
    get reducedMotion() {
      return motionPreference.matches;
    },
    hero: null,
    warden: null,
    known: new Set(),
    contains(x, z, margin = 1) {
      const p = camera.screen(x, 0, z),
        pad = margin * camera.scale;
      return (
        p.x >= -pad &&
        p.x <= camera.width + pad &&
        p.y >= -pad &&
        p.y <= camera.height + pad
      );
    },
  };
  function resize() {
    const w = container.clientWidth,
      h = container.clientHeight;
    if (!w || !h) return;
    // The world is drawn directly on a small pixel grid, including its actors
    // and lighting. DOM text keeps the display's native resolution.
    const ratio = Math.min(1, 368 / h, 930 / w);
    const bw = Math.max(1, Math.round(w * ratio)),
      bh = Math.max(1, Math.round(h * ratio));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    camera.width = bw;
    camera.height = bh;
    camera.scale = (bh * zoom) / 7.9;
  }
  function aimCamera(dt) {
    const p = view.hero,
      b = view.warden;
    let x = p.x,
      z = p.y;
    if (b) {
      const distance = Math.hypot(b.x - x, b.y - z);
      const weight = 0.36 * Math.max(0, Math.min(1, (6 - distance) / 3));
      x += (b.x - x) * weight;
      z += (b.y - z) * weight;
    }
    const follow = snap ? 1 : 1 - Math.exp(-14 * dt);
    camera.x += (x - camera.x) * follow;
    camera.z += (z - camera.z) * follow;
    camera.y = 0.7;
    snap = false;
  }
  function visible() {
    return (
      !lost &&
      !document.hidden &&
      !!state?.run &&
      state.mode !== "camp" &&
      container.clientWidth > 0 &&
      container.clientHeight > 0
    );
  }
  function tick(ms) {
    raf = 0;
    if (!visible()) return;
    const t = ms * 0.001,
      dt = Math.max(0, Math.min(0.15, t - (lastTime || t)));
    lastTime = t;
    aimCamera(dt);
    brush.begin();
    mine.draw(brush, state, view, t);
    drawGuides(brush, state, view, path, skill, t);
    actors.draw(brush, state, view, t);
    loot.draw(brush, view, t);
    brush.flush();
    raf = requestAnimationFrame(tick);
  }
  function resume() {
    if (!raf && visible()) {
      lastTime = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  function update(next, events = []) {
    state = next;
    if (!state.run || state.mode === "camp") {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      seedKey = null;
      path = [];
      skill = [];
      hoverKey = null;
      return;
    }
    const run = state.run,
      key = [run.expeditionId, run.seed, run.tier].join("|"),
      changed = key !== seedKey;
    view.known = new Set(run.explored);
    view.hero = run.player;
    view.warden = run.enemies.find(
      (e) =>
        (e.kind === "warden" || e.kind === "keeper") &&
        e.hp > 0 &&
        view.known.has(e.x + "," + e.y),
    );
    if (changed) {
      mine = createSplatMine(run);
      seedKey = key;
      snap = true;
      path = [];
      skill = [];
      hoverKey = null;
      resize();
      aimCamera(0);
    }
    const now = performance.now() * 0.001;
    const defeatDelay = actors.update(state, events, changed, now);
    loot.update(events, changed, now);
    resume();
    return defeatDelay;
  }
  function target(e) {
    if (!state?.run || !mine) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((e.clientX - rect.left) * camera.width) / rect.width;
    const y = ((e.clientY - rect.top) * camera.height) / rect.height;
    let best = null,
      front = -Infinity;
    function hit(obj, wx, wz, width, height, taper = false, bottom = -0.09) {
      const base = camera.screen(wx, 0, wz),
        side = (x - base.x) / camera.scale,
        up = (base.y - y) / camera.scale;
      if (up < bottom || up > height || Math.abs(side) > width * 0.5) return;
      // Taper the upper hit area to the head; keep the adjacent floor clickable.
      if (taper && up > height * 0.8 && Math.abs(side) > width * 0.32) return;
      const depth = wx + wz;
      if (depth > front) {
        best = obj;
        front = depth;
      }
    }
    for (const en of state.run.enemies) {
      if (en.hp <= 0 || !view.known.has(en.x + "," + en.y)) continue;
      hit(en, en.x, en.y, ...enemyBounds[en.kind], true);
    }
    if (best) return { x: best.x, y: best.y };
    for (const d of state.run.devices) {
      if (!view.known.has(d.x + "," + d.y)) continue;
      const lift = mine.liftPick;
      if (lift?.deviceId === d.id && view.known.has(lift.x + "," + lift.z))
        hit(d, lift.x, lift.z, lift.width, lift.height);
      if (d.kind === "winch") {
        hit(d, d.x, d.y, 1.12, 0.88);
        const lamp = mine.lanterns.find((f) => f.id === d.id);
        if (lamp) hit(d, lamp.x, lamp.z, 0.35, 1.17, false, 0.55);
        continue;
      }
      hit(
        d,
        d.x,
        d.y,
        d.kind === "chest" ? 0.78 : 0.68,
        d.kind === "chest" ? 0.56 : 0.88,
      );
    }
    if (best) return { x: best.x, y: best.y };
    const p = camera.ground(x, y),
      tx = Math.round(p.x),
      tz = Math.round(p.z);
    return state.run.tiles[tz]?.[tx] === "." ? { x: tx, y: tz } : null;
  }
  function move(e) {
    const p = target(e),
      key = p ? p.x + "," + p.y : null;
    if (key !== hoverKey) {
      hoverKey = key;
      onTileHover(p?.x ?? null, p?.y ?? null);
    }
  }
  function leave() {
    hoverKey = null;
    onTileHover(null, null);
  }
  function click(e) {
    if (e.button === 0) {
      const p = target(e);
      if (p) onTileClick(p.x, p.y);
    }
  }
  function wheel(e) {
    if (!state?.run) return;
    e.preventDefault();
    zoom = Math.min(1.43, Math.max(0.78, zoom - e.deltaY * 0.001));
    resize();
    move(e);
  }
  function contextLost(e) {
    e.preventDefault();
    lost = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function contextRestored() {
    brush = createSplatBrush(gl, camera);
    lost = false;
    resize();
    resume();
  }
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("click", click);
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);
  document.addEventListener("visibilitychange", resume);
  const observer = new ResizeObserver(() => {
    resize();
    resume();
  });
  observer.observe(container);
  resize();
  return {
    update,
    resize,
    preview(route = [], tiles = []) {
      path = route;
      skill = tiles;
    },
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", resume);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", click);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      brush.dispose();
      canvas.remove();
    },
  };
}
