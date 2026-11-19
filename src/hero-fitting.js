import { actorArt } from "./splat-actor-art.js";
import { kitOf } from "./splat-actors.js";

// One step turns the fitting-room figure through 45 degrees.
const views = [
  ["front", "Front"],
  ["quarter", "Front right"],
  ["profile", "Right"],
  ["away", "Back right"],
  ["back", "Back"],
  ["awayLeft", "Back left"],
  ["profileLeft", "Left"],
  ["quarterLeft", "Front left"],
];

function paintRows(ctx, rows, x, feet) {
  for (const [cx, y, length, color] of rows) {
    ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
    ctx.fillRect(Math.round(x + cx - (length - 1) / 2), feet - y, length, 1);
  }
}

export function drawHeroBust(canvas, state) {
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const rows = actorArt("hero", "quarter", "idle", kitOf(state), false);
  paintRows(ctx, rows, 9, 40);
}

export function drawFitting(panel, state, heading) {
  const canvas = panel?.querySelector(".fitting-canvas");
  if (!canvas) return;
  const selected = state.inventory.find(
    (item) => item.id === canvas.dataset.item,
  );
  if (!selected) return;
  const [face, label] = views[heading];
  panel.querySelector("[data-view-name]").textContent = label;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const equipped = { ...state.equipped, [selected.slot]: selected.id };
  const rows = actorArt("hero", face, "idle", kitOf(state, equipped), false);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const x = canvas.width / 2,
    feet = canvas.height - 8;
  // A low slate slab grounds the same pixel drawing used by the combat renderer.
  ctx.fillStyle = "#263844";
  ctx.fillRect(x - 14, feet, 28, 2);
  ctx.fillRect(x - 11, feet + 2, 22, 2);
  ctx.fillStyle = "#526565";
  ctx.fillRect(x - 11, feet - 1, 21, 1);
  ctx.fillStyle = "#18242e";
  ctx.fillRect(x - 7, feet, 14, 2);
  paintRows(ctx, rows, x, feet);
}
