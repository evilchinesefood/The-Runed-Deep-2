// Sparse rows contain only the terrain the hero has seen. A colon is a
// footprint, so the player can distinguish a walked passage from a glimpse.
import { pathTo, visibleAt, visibleEnemies } from "./game.js";

export function surveyFloor(state) {
  if (state.area !== "mine") return;
  const { hero, mine } = state;
  mine.survey ??= {};
  for (let y = Math.max(0, hero.y - 5); y <= Math.min(mine.map.length - 1, hero.y + 5); y++) {
    const row = Array.from(mine.survey[y] ?? "");
    for (let x = Math.max(0, hero.x - 5); x <= Math.min(mine.map[y].length - 1, hero.x + 5); x++) {
      if (!visibleAt(state, x, y)) continue;
      const tile = mine.map[y][x];
      if (".r=".includes(tile) && (row[x] === ":" || (x === hero.x && y === hero.y))) {
        row[x] = ":";
      } else row[x] = tile;
    }
    if (row.length) mine.survey[y] = Array.from(row, (tile) => tile || " ").join("");
  }
}

export function rememberFind(state, drop) {
  if (state.area !== "mine" || drop.inspected || !state.mine.drops.includes(drop)) return false;
  drop.inspected = true;
  return true;
}

export function rememberedFinds(mine) {
  return (mine.drops ?? []).filter(drop => drop.inspected);
}

// Mask unknown ground before using the same pathfinder and corner rules as
// ordinary movement. A stair is a destination only; stop on its approach.
export function retraceRoute(state, x, y) {
  if (state.area !== "mine" || visibleEnemies(state).length) return null;
  const { mine, hero } = state;
  const survey = mine.survey ?? {};
  const tile = survey[y]?.[x];
  if (!tile || !".:r=/<>+".includes(tile)) return null;
  if (mine.traps?.some(t => !t.spent && t.x === x && t.y === y && (t.seen || visibleAt(state,x,y)))) return null;
  const map = mine.map.map((row, i) => Array.from(row, (_, j) => {
    const seen = survey[i]?.[j];
    return !seen || seen === " " ? "#" : seen === ":" ? "." : seen;
  }).join(""));
  const route = pathTo({...state, mine: {...mine, map}}, x, y);
  if (!route.length && (hero.x !== x || hero.y !== y)) return null;
  if (tile === "<" || tile === ">") route.pop();
  return route;
}

const inks = { "#": "#474b41", ".": "#928b72", r: "#a09378", "=": "#b29c76", w: "#48696e", ":": "#f4dfab", "+": "#a97744", "/": "#aa9979", "<": "#bedad3", ">": "#f4bf72" };

export function drawExploredMap(canvas, mine, position, selected) {
  const cells = [];
  for (const [row, tiles] of Object.entries(mine.survey ?? {})) {
    for (let x = 0; x < tiles.length; x++) {
      if (inks[tiles[x]]) cells.push({ x, y: Number(row), tile: tiles[x] });
    }
  }
  const xs = [position.x, ...cells.map(p => p.x)], ys = [position.y, ...cells.map(p => p.y)];
  const left = Math.min(...xs), top = Math.min(...ys);
  const columns = Math.max(...xs) - left + 1, rows = Math.max(...ys) - top + 1;
  const w = canvas.width = 760, h = canvas.height = 600;
  const size = Math.min(36, Math.floor(Math.min((w - 42) / columns, (h - 42) / rows)));
  const ox = (w - columns * size) / 2 - left * size;
  const oy = (h - rows * size) / 2 - top * size;
  const c = canvas.getContext("2d");
  c.fillStyle = "#141d1b";
  c.fillRect(0, 0, w, h);
  for (const {x, y, tile} of cells) {
    c.fillStyle = inks[tile];
    c.fillRect(Math.floor(ox+x*size), Math.floor(oy+y*size), size, size);
  }
  // Keep known stairs legible even after a whole floor has been surveyed.
  for (const {x, y, tile} of cells.filter(p => p.tile === "<" || p.tile === ">")) {
    const cx = ox+(x+.5)*size, cy = oy+(y+.5)*size;
    const d = tile === "<" ? -1 : 1, r = Math.max(8, size*.44);
    c.beginPath(); c.moveTo(cx,cy+d*r); c.lineTo(cx+r,cy-d*r); c.lineTo(cx-r,cy-d*r); c.closePath();
    c.fillStyle=inks[tile]; c.fill(); c.strokeStyle="#232c29"; c.lineWidth=2; c.stroke();
  }
  for (const find of rememberedFinds(mine)) {
    const cx = ox+(find.x+.5)*size, cy = oy+(find.y+.5)*size, r = Math.max(7,size*.34);
    c.beginPath(); c.moveTo(cx,cy-r); c.lineTo(cx+r,cy); c.lineTo(cx,cy+r); c.lineTo(cx-r,cy); c.closePath();
    c.fillStyle = "#f4ad76"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#452f28"; c.stroke();
  }
  if (selected) {
    c.strokeStyle = "#fff7bb"; c.lineWidth = 3;
    c.strokeRect(ox+selected.x*size, oy+selected.y*size, size, size);
  }
  c.beginPath();
  c.arc(ox+(position.x+.5)*size, oy+(position.y+.5)*size, Math.max(10,size*.31), 0, Math.PI*2);
  c.fillStyle = "#79e3e0";
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = "#153436";
  c.stroke();
  return (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(canvas.clientWidth / w, canvas.clientHeight / h);
    const px = (clientX - rect.left - (rect.width - w * scale) / 2) / scale;
    const py = (clientY - rect.top - (rect.height - h * scale) / 2) / scale;
    return {x: Math.floor((px-ox)/size), y: Math.floor((py-oy)/size)};
  };
}
