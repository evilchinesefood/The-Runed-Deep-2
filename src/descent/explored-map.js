// Sparse rows contain only the terrain the hero has seen. A colon is a
// footprint, so the player can distinguish a walked passage from a glimpse.
import { pathTo, sightRadius, visibleAt, visibleEnemies } from "./game.js";

import { mapSignals, revealTerrain } from "./mine-survey.js";

export function surveyFloor(state) {
  if (state.area !== "mine") return;
  const { hero, mine } = state;
  revealTerrain(mine, hero, sightRadius(state), (x, y) => visibleAt(state, x, y));
  for (const feature of [...(mine.traps ?? []), ...(mine.caches ?? [])]) {
    if (!feature.seen && visibleAt(state, feature.x, feature.y)) feature.seen = true;
  }
  if (mine.sensedFoes) {
    // Keep the original signal in darkness. Clear it when the hero can see
    // the marked tile is empty, or update it when the foe is visible again.
    mine.sensedFoes = mine.sensedFoes.flatMap(signal => {
      const foe = mine.enemies.find(enemy => enemy.id === signal.id);
      if (!foe) return [];
      if (visibleAt(state, foe.x, foe.y)) return [{id:foe.id, x:foe.x, y:foe.y}];
      return visibleAt(state, signal.x, signal.y) ? [] : [signal];
    });
  }
}

export function rememberFind(state, drop) {
  if (state.area !== "mine" || drop.inspected || !state.mine.drops.includes(drop)) return false;
  drop.inspected = true;
  return true;
}

export function rememberedFinds(mine) {
  return (mine.drops ?? []).filter(drop => drop.inspected || drop.detected);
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

export function drawExploredMap(canvas, mine, position) {
  const cells = [];
  for (const [row, tiles] of Object.entries(mine.survey ?? {})) {
    for (let x = 0; x < tiles.length; x++) {
      if (inks[tiles[x]]) cells.push({ x, y: Number(row), tile: tiles[x] });
    }
  }
  const signals = mapSignals(mine);
  const bounds = [position, ...cells, ...signals, ...rememberedFinds(mine)];
  const xs = bounds.map(p => p.x), ys = bounds.map(p => p.y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const columns = Math.max(...xs) - left + 1, rows = Math.max(...ys) - top + 1;
  // Keep a tile finger-sized even on a fully explored floor. The viewport
  // scrolls the chart, so discovering distant rooms never shrinks the targets.
  const size = 24, margin = 12;
  const w = canvas.width = columns * size + margin * 2;
  const h = canvas.height = rows * size + margin * 2;
  const ox = margin - left * size, oy = margin - top * size;
  const c = canvas.getContext("2d");
  c.fillStyle = "#141d1b";
  c.fillRect(0, 0, w, h);
  for (const {x, y, tile} of cells) {
    c.fillStyle = inks[tile];
    c.fillRect(Math.floor(ox+x*size), Math.floor(oy+y*size), size - 1, size - 1);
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
  for (const signal of signals) {
    const cx = ox + (signal.x + .5) * size, cy = oy + (signal.y + .5) * size;
    const glyph = {foe:["!", "#ff8e87"], trap:["×", "#ffd281"], cache:["◆", "#f4ad76"]}[signal.kind];
    c.font = "bold 18px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.strokeStyle = "#251c19";
    c.fillStyle = glyph[1];
    c.lineWidth = 3;
    c.strokeText(glyph[0], cx, cy);
    c.fillText(glyph[0], cx, cy);
  }
  c.beginPath();
  c.arc(ox+(position.x+.5)*size, oy+(position.y+.5)*size, size*.32, 0, Math.PI*2);
  c.fillStyle = "#79e3e0";
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = "#153436";
  c.stroke();
  return {
    heroX: ox + (position.x + .5) * size,
    heroY: oy + (position.y + .5) * size,
    centerOf(point) {
      return {x: ox + (point.x + .5) * size, y: oy + (point.y + .5) * size};
    },
    tileAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const px = (clientX - rect.left) * w / rect.width;
      const py = (clientY - rect.top) * h / rect.height;
      return {x: Math.floor((px - ox) / size), y: Math.floor((py - oy) / size)};
    },
  };
}
