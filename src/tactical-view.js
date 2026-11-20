import { deviceMarks } from "./map.js";
import { bellGuide } from "./bell-route.js";
import { TRAPPED_BELL_ID } from "./engine.js";

// A tactical map keeps local progress playable if the browser disables hardware acceleration.
export function createTacticalView(container, { onTileClick, onTileHover }) {
  const canvas = document.createElement("canvas");
  canvas.className = "mine-canvas";
  canvas.setAttribute("aria-label", "Tactical mine map, WebGL unavailable");
  Object.assign(canvas.style, {
    width: "100%",
    height: "100%",
    display: "block",
  });
  container.append(canvas);
  const ctx = canvas.getContext("2d");
  let state = null,
    path = [],
    skill = [],
    w = 0,
    h = 0,
    unit = 1;
  const coords = (t) => (Array.isArray(t) ? { x: t[0], y: t[1] } : t);
  function screen(x, y, up = 0) {
    const p = state.run.player,
      dx = x - p.x,
      dy = y - p.y;
    return [w / 2 + (dx - dy) * unit, h * 0.47 + (dx + dy) * unit * 0.51 - up];
  }
  function tile(x, y, color) {
    const [px, py] = screen(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(px, py - unit * 0.51);
    ctx.lineTo(px + unit, py);
    ctx.lineTo(px, py + unit * 0.51);
    ctx.lineTo(px - unit, py);
    ctx.closePath();
    ctx.fill();
  }
  function label(x, y, glyph, color) {
    const [px, py] = screen(x, y);
    ctx.font = "bold " + Math.round(unit * 0.77) + "px Georgia";
    ctx.textAlign = "center";
    ctx.fillStyle = "#10191c";
    ctx.beginPath();
    ctx.arc(px, py - unit * 0.21, unit * 0.38, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(glyph, px, py + unit * 0.026);
  }
  function draw() {
    if (!state?.run || !w || !h) return;
    const run = state.run,
      known = new Set(run.explored);
    ctx.fillStyle = "#111a1b";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < run.tiles.length; y++)
      for (let x = 0; x < run.tiles[y].length; x++) {
        if (known.size && !known.has(x + "," + y)) continue;
        const type = run.tiles[y][x];
        tile(
          x,
          y,
          type === "#" ? "#202a2b" : (x + y) % 2 ? "#3a4443" : "#35403f",
        );
      }
    for (const enemy of run.enemies) {
      for (const marked of enemy.intent?.tiles || []) {
        if (known.has(marked.x + "," + marked.y))
          tile(
            marked.x,
            marked.y,
            enemy.intent.kind === "toll"
              ? "#b77b35"
              : enemy.intent.kind === "slam"
                ? "#ab663f"
                : "#9e4b3c",
          );
      }
    }
    for (const p of skill.map(coords)) tile(p.x, p.y, "#897247");
    for (const p of path.map(coords)) {
      const [x, y] = screen(p.x, p.y);
      ctx.fillStyle = "#f2c277";
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const d of run.devices)
      if (known.has(d.x + "," + d.y))
        label(
          d.x,
          d.y,
          deviceMarks[d.kind].glyph,
          d.active ? "#aaa18a" : deviceMarks[d.kind].color,
        );
    for (const e of run.enemies)
      if (e.hp > 0 && known.has(e.x + "," + e.y))
        label(
          e.x,
          e.y,
          { warden: "W", keeper: "K", archer: "A", draugr: "M" }[e.kind],
          "#e39578",
        );
    if (
      run.expeditionId === TRAPPED_BELL_ID &&
      run.devices.some((d) => d.kind === "bell" && !d.active)
    ) {
      const p = run.player,
        guide = bellGuide(run)(p.x, p.y);
      if (guide?.distance) {
        const [x, y] = screen(p.x, p.y),
          [nx, ny] = screen(p.x + guide.dx, p.y + guide.dy);
        const dx = nx - x,
          dy = ny - y;
        ctx.strokeStyle = "#ecc78a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + dx * 0.45, y + dy * 0.45);
        ctx.lineTo(x + dx * 0.85, y + dy * 0.85);
        ctx.lineTo(x + dx * 0.65 - dy * 0.15, y + dy * 0.65 + dx * 0.15);
        ctx.moveTo(x + dx * 0.85, y + dy * 0.85);
        ctx.lineTo(x + dx * 0.65 + dy * 0.15, y + dy * 0.65 - dx * 0.15);
        ctx.stroke();
      }
    }
    label(run.player.x, run.player.y, "ᛏ", "#e9e4c8");
    ctx.font = "12px system-ui";
    ctx.textAlign = "right";
    ctx.fillStyle = "#b8c1b4";
    ctx.fillText("Tactical view · WebGL unavailable", w - 14, h - 14);
  }
  function resize() {
    w = container.clientWidth;
    h = container.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    unit = Math.max(24, Math.min(54, h / 13));
    draw();
  }
  function target(e) {
    if (!state?.run) return null;
    const r = canvas.getBoundingClientRect(),
      a = (e.clientX - r.left - w / 2) / unit,
      b = (e.clientY - r.top - h * 0.47) / (unit * 0.51),
      p = state.run.player;
    return {
      x: Math.round((b + a) / 2) + p.x,
      y: Math.round((b - a) / 2) + p.y,
    };
  }
  function pointer(e) {
    const p = target(e);
    onTileHover(p?.x ?? null, p?.y ?? null);
  }
  function leave() {
    onTileHover(null, null);
  }
  function click(e) {
    const p = target(e);
    if (p) onTileClick(p.x, p.y);
  }
  canvas.addEventListener("pointermove", pointer);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("click", click);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  return {
    update(s) {
      state = s;
      draw();
    },
    preview(p = [], s = []) {
      path = p;
      skill = s;
      draw();
    },
    resize,
    dispose() {
      observer.disconnect();
      canvas.removeEventListener("pointermove", pointer);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", click);
      canvas.remove();
    },
  };
}
