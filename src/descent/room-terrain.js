import { drawStormOrgan } from "./storm-organ.js";
import { drawGiantShackle } from "./giant-shackle.js";
import { drawBurialThrone } from "./burial-throne.js";
import { drawSluiceGate } from "./sluice-gate.js";
import { drawFoundryBell } from "./foundry-bell.js";
import { drawDiscovery } from "./discovery-art.js";
// Every outline comes from the simulation grid. The authored paintings supply small
// material swatches and freestanding mine equipment, sampled in native game pixels.
import { box, shape, stroke, noise, glow } from "./pixels.js";
import { lamp } from "./landmarks.js";

import { getMineTheme } from "./mine-themes.js";
import { mineSkins } from "./mine-skins.js";

const TILE = 32;
const atlases = new Map();
let revision = 0;
const art = new Map();

function surface(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function roomArtReady(style) {
  const id = getMineTheme(style).skin;
  return Boolean(art.get(id) && atlases.get(mineSkins[id].atlas.href));
}

export function roomArtRevision(style) {
  if (!style || typeof Image === "undefined") return revision;
  const id = getMineTheme(style).skin;
  if (art.has(id)) return revision;
  const source = mineSkins[id],
    img = new Image();
  art.set(id, null);
  img.onload = () => {
    art.set(id, {
      floor: swatch(img, source.floor, true),
      rock: swatch(img, source.rock),
      vein: swatch(img, source.vein),
      water: source.water ? swatch(img, source.water) : null,
    });
    revision++;
  };
  img.src = source.src.href;
  const path = source.atlas.href;
  if (!atlases.has(path)) {
    const atlas = new Image();
    atlases.set(path, null);
    atlas.onload = () => {
      atlases.set(path, atlas);
      revision++;
    };
    atlas.src = path;
  }
  return revision;
}

function drawSprite(c, skin, kind, x, y) {
  const rect = skin.sprites[kind],
    atlas = atlases.get(skin.atlas.href);
  if (rect && atlas) c.drawImage(atlas, ...rect, x, y, rect[2], rect[3]);
}

// Bake a signed distance to the generated rock and water edges on a 4px lattice.
// Interpolation at game-pixel resolution gives the cliff face a soft, irregular
// outside falloff. Tile centers retain the simulation's exact solid/open state.
function edgeField(map, wet) {
  const step = 4,
    n = map[0].length * 8 + 1,
    h = map.length * 8 + 1;
  const bits = new Uint8Array(n * h),
    d = new Float32Array(n * h);
  const type = wet ? (t) => t === "w" || t === "=" : (t) => t === "#";
  const tiles = map.map((row) => Array.from(row, (c) => Number(type(c))));
  const outside = wet ? 0 : 1;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < n; i++) {
      const dx =
        2.4 * Math.sin(j * 0.56 + i * 0.13) + 1.4 * Math.cos((j - i) * 0.97);
      const dy =
        2.5 * Math.sin(i * 0.63 - j * 0.21) + 1.4 * Math.cos((i + j) * 0.91);
      const u = (i * step + dx) / 32 - 0.5,
        v = (j * step + dy) / 32 - 0.5;
      const x = Math.floor(u),
        y = Math.floor(v),
        a = u - x,
        b = v - y;
      const p = tiles[y]?.[x] ?? outside,
        q = tiles[y]?.[x + 1] ?? outside;
      const r = tiles[y + 1]?.[x] ?? outside,
        s = tiles[y + 1]?.[x + 1] ?? outside;
      bits[j * n + i] =
        (1 - b) * (p + (q - p) * a) + b * (r + (s - r) * a) > 0.5 ? 1 : 0;
    }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        t = bits[k];
      const boundary =
        (i && t !== bits[k - 1]) ||
        (j && t !== bits[k - n]) ||
        (i < n - 1 && t !== bits[k + 1]) ||
        (j < h - 1 && t !== bits[k + n]);
      d[k] = boundary ? 2 : 64;
      if (i) d[k] = Math.min(d[k], d[k - 1] + 4);
      if (j) {
        d[k] = Math.min(d[k], d[k - n] + 4);
        if (i) d[k] = Math.min(d[k], d[k - n - 1] + 5.65);
        if (i < n - 1) d[k] = Math.min(d[k], d[k - n + 1] + 5.65);
      }
    }
  for (let j = h - 1; j >= 0; j--)
    for (let i = n - 1; i >= 0; i--) {
      const k = j * n + i;
      if (i < n - 1) d[k] = Math.min(d[k], d[k + 1] + 4);
      if (j < h - 1) {
        d[k] = Math.min(d[k], d[k + n] + 4);
        if (i < n - 1) d[k] = Math.min(d[k], d[k + n + 1] + 5.65);
        if (i) d[k] = Math.min(d[k], d[k + n - 1] + 5.65);
      }
    }
  for (let k = 0; k < d.length; k++) if (!bits[k]) d[k] = -d[k];
  return { n, d };
}

function swatch(image, [x, y, w, h], quietFloor = false) {
  const cv = surface(w, h),
    c = cv.getContext("2d");
  c.drawImage(image, x, y, w, h, 0, 0, w, h);
  const bytes = c.getImageData(0, 0, w, h).data,
    pixels = new Uint32Array(bytes.buffer);
  const table = new Uint32Array(256 * 256);
  // Shift texture phase across the atlas. Nearby strata stay coherent, while
  // large rooms never acquire the glyph-like bilateral motifs of mirrored art.
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      const u =
        Math.floor(
          i + 6 * Math.sin(j * 0.037) + 4 * Math.sin((j + i) * 0.019),
        ) + 32;
      const v =
        Math.floor(
          j + 5 * Math.sin(i * 0.051) + 3 * Math.cos((j - i) * 0.037),
        ) + 32;
      if (quietFloor) {
        const a = Math.floor(noise(i >> 5, j >> 5, 39) * (w - 33)) + (i & 31);
        const b = Math.floor(noise(i >> 5, j >> 5, 19) * (h - 33)) + (j & 31);
        table[j * 256 + i] = pixels[b * w + a];
      } else table[j * 256 + i] = pixels[(v % h) * w + (u % w)];
    }
  return table;
}
const mix = (a, b, t) => Math.round(a + (b - a) * t);
function blendInk(a, b, t) {
  return (
    (255 << 24) |
    (mix((a >> 16) & 255, (b >> 16) & 255, t) << 16) |
    (mix((a >> 8) & 255, (b >> 8) & 255, t) << 8) |
    mix(a & 255, b & 255, t)
  );
}
function rasterFloor(c, map, skin, flooded, sample) {
  const { d, n } = edgeField(map, false),
    wet = flooded ? edgeField(map, true).d : null;
  const w = c.canvas.width,
    h = c.canvas.height,
    frame = c.createImageData(w, h),
    out = new Uint32Array(frame.data.buffer);
  const hex = parseInt(skin.depths.slice(1), 16);
  const voidInk =
    (255 << 24) | ((hex & 255) << 16) | (hex & 0xff00) | (hex >> 16);
  const waterInk = 0xff514419,
    floorInk = 0xff46423b,
    rockInk = 0xff504b48;
  const shifts = Array.from({ length: h }, (_, y) =>
    Math.round(5 * Math.sin(y * 0.026)),
  );
  // Ore follows diagonal strata across rock faces; its intensity tapers before
  // reaching a floor edge, so there are no square patches in the cliff wall.
  const strata = Float32Array.from({ length: 512 }, (_, x) =>
    Math.min(
      1,
      Math.max(
        0,
        (Math.sin((x * Math.PI) / 64) +
          0.65 * Math.sin((x * Math.PI) / 32) -
          0.85) *
          2.5,
      ),
    ),
  );
  for (let y = 0; y < h; y++) {
    const by = y >> 2,
      ty = (y & 3) * 0.25,
      row = y * w;
    let k = by * n;
    const sourceY = (y & 255) << 8,
      swatchY = ((y + shifts[y]) & 255) << 8;
    for (let x = 0; x < w; x += 4, k++) {
      const left = d[k] + (d[k + n] - d[k]) * ty;
      const right = d[k + 1] + (d[k + n + 1] - d[k + 1]) * ty;
      if (left >= 43 && right >= 43) {
        out.fill(voidInk, row + x, row + x + 4);
        continue;
      }
      const bank = wet ? wet[k] + (wet[k + n] - wet[k]) * ty : -64;
      const bankR = wet ? wet[k + 1] + (wet[k + n + 1] - wet[k + 1]) * ty : -64;
      const front = d[k + n] < d[k] - 1.2;
      const seam = strata[(x + (y >> 1) + shifts[y]) & 511];
      for (let ix = 0; ix < 4; ix++) {
        const px = x + ix,
          t = ix * 0.25,
          dep = left + (right - left) * t;
        const index = sourceY + (px & 255);
        let color;
        if (dep >= 0) {
          const ri = swatchY + ((px + shifts[y]) & 255);
          color = sample?.rock[ri] ?? rockInk;
          if (seam && sample && dep > 2 && dep < 23) {
            const taper = Math.min(1, (dep - 2) / 4, (23 - dep) / 6);
            color = blendInk(color, sample.vein[ri], seam * taper);
          }
          if (front && dep < 12)
            color = blendInk(color, 0xff221f1b, dep < 9 ? 0.3 : 0.06);
          const fade = Math.max(0, Math.min(1, (dep - 15) / 28));
          if (fade > 0) color = blendInk(color, voidInk, fade);
        } else {
          const water = bank + (bankR - bank) * t;
          if (water >= 0) {
            color = sample?.water?.[index] ?? waterInk;
            if (water < 3.3)
              color = blendInk(color, 0xff94a397, water < 1.3 ? 0.78 : 0.35);
          } else {
            color = sample?.floor[index] ?? floorInk;
            if (dep > -6)
              color = blendInk(color, voidInk, (1 + dep / 6) * 0.48);
          }
        }
        out[row + px] = color;
      }
    }
  }
  c.putImageData(frame, 0, 0);
}

function bridgeDeck(c, x, y, at, tx, ty, skin) {
  // Extend shared deck tiles all the way through a bend. Only the outer wet
  // sides receive rails, keeping the landings and connecting spans open.
  const north = at(tx, ty - 1),
    east = at(tx + 1, ty),
    south = at(tx, ty + 1),
    west = at(tx - 1, ty);
  const vertical =
    (north === "=" || south === "=" || (west === "w" && east === "w")) &&
    !(west === "=" || east === "=");
  c.save();
  c.translate(x + 16, y + 16);
  box(c, -16, -16, 32, 32, "#443a32");
  c.save();
  if (vertical) c.rotate(Math.PI / 2);
  if (skin.bridgeSprite) drawSprite(c, skin, skin.bridgeSprite, -16, -16);
  else for (let i = -16; i < 16; i += 8) {
    box(c, i, -16, 7, 32, i === 0 || i === -16 ? "#a67b4e" : "#906943");
    box(c, i, -16, 1, 32, "#c39f72");
    box(c, i + 3, -7, 1, 11, "#795a3a");
  }
  c.restore();
  [north, east, south, west].forEach((tile, side) => {
    if (tile !== "w" && tile !== "#") return;
    c.save();
    c.rotate((side * Math.PI) / 2);
    box(c, -16, -16, 32, 3, "#755238");
    box(c, -16, -16, 32, 1, "#c39e6b");
    box(c, -14, -16, 3, 4, "#795637");
    box(c, -14, -16, 2, 2, "#d4b987");
    c.restore();
  });
  c.restore();
}

function door(c, x, y, acrossY, open, timber) {
  c.save();
  c.translate(x + 16, y + 16);
  if (acrossY) c.rotate(Math.PI / 2);
  box(c, -16, -5, 32, 12, open ? "rgba(29,28,30,.22)" : "#292b2b");
  box(c, -16, 5, 32, 2, open ? "#625b4e" : "#786b56");
  for (const px of [-16, 12]) {
    box(c, px, -11, 5, 17, "#383a32");
    box(c, px + 1, -10, 3, 14, "#85745b");
    box(c, px, -11, 5, 2, "#b1a387");
  }
  if (open) {
    shape(
      c,
      [
        [-12, 3],
        [-8, 1],
        [-3, -11],
        [-6, -13],
        [-12, -3],
      ],
      timber,
    );
    stroke(c, -11, 1, -5, -11, "#c09a68", 2);
  } else {
    box(c, -12, -11, 25, 15, "#3c302c");
    for (let i = -11; i < 13; i += 4) {
      box(c, i, -10, 3, 14, timber);
      box(c, i, -9, 1, 12, "#bc966a");
    }
    box(c, -12, -9, 25, 2, "#55585a");
    box(c, -12, 0, 25, 2, "#5a5857");
    stroke(c, -9, 1, 7, -8, "#513f31", 2);
    stroke(c, -9, 0, 7, -9, "#b18757");
    for (const end of [-10, 9]) {
      box(c, end, -9, 1, 1, "#c2beb0");
      box(c, end, 0, 1, 1, "#a3a39b");
    }
    box(c, 4, -5, 6, 4, "#493d30");
    box(c, 5, -5, 5, 2, "#edbf76");
  }
  c.restore();
}

function stairs(c, x, y, down, light) {
  c.save();
  c.translate(x, y);
  // The two cut stone cheeks frame a true dark shaft. The lit near lip is
  // deliberately broader than the brass door latch at the same zoom.
  shape(
    c,
    [
      [1, 25],
      [3, 7],
      [7, 3],
      [25, 3],
      [29, 6],
      [31, 25],
      [27, 29],
      [4, 29],
    ],
    "#222628",
  );
  shape(
    c,
    [
      [2, 24],
      [4, 8],
      [8, 5],
      [24, 5],
      [27, 7],
      [29, 23],
      [26, 26],
      [5, 27],
    ],
    "#343b3a",
  );
  for (let step = 0; step < 5; step++) {
    const depth = down ? 4 - step : step;
    const left = 5 + depth,
      width = 22 - depth * 2,
      row = 5 + step * 4;
    box(
      c,
      left,
      row,
      width,
      4,
      ["#817f70", "#74766b", "#60685f", "#4e5751", "#313b38"][depth],
    );
    box(c, left, row, width, 1, depth < 2 ? light : "#818777");
    box(c, left + 3 + (step % 3), row, 1, 2, depth < 2 ? "#7a7868" : "#505952");
    if (depth > 1) box(c, left + 1, row + 3, width - 2, 1, "#39423f");
  }
  for (const x of [2, 25]) {
    const top = x === 2 ? 6 : 24;
    stroke(c, x, 24, top, 6, "#484b43", 3);
    stroke(c, x, 22, top, 6, "#a1987c");
    box(c, x, 21, 5, 5, "#494b43");
    box(c, x, 20, 5, 2, light);
    box(c, x + 1, 23, 2, 1, "#707267");
  }
  // Direction is etched in a brass or verdigris plate on the landing.
  shape(
    c,
    [
      [20, 19],
      [28, 19],
      [31, 22],
      [30, 29],
      [22, 30],
      [19, 27],
    ],
    "#262c2a",
  );
  stroke(c, 21, 19, 28, 19, down ? "#aa854f" : "#799184");
  const ink = down ? "#ffd37a" : "#b4dcc6";
  for (let i = 0; i < 4; i++) {
    const row = down ? 22 + i : 25 - i;
    box(c, 22 + i, row, 1, 2, ink);
    box(c, 28 - i, row, 1, 2, ink);
  }
  c.restore();
}

function wallMounts(mine) {
  const occupied = new Set();
  for (const { x, y } of mine.features ?? []) {
    for (let offset = -2; offset <= 2; offset++)
      occupied.add(`${x + offset},${y}`);
  }
  for (const { x, y } of mine.props ?? []) occupied.add(`${x},${y}`);
  return occupied;
}

// Only a chamber can hold a large floor marking. All six cells beneath its art
// must be plain floor, and traps, rewards and enemy starts keep their own space.
function dressChambers(c, mine, skin, at) {
  if (!skin.floorAccents?.length) return;
  const reserved = new Set(
    [
      ...(mine.traps ?? []),
      ...(mine.caches ?? []),
      ...(mine.spawns ?? []),
      mine.gearSpot,
    ]
      .filter(Boolean)
      .map((p) => `${p.x},${p.y}`),
  );
  for (const room of mine.rooms ?? []) {
    const left = room.x ?? room.cx - Math.floor(room.w / 2);
    const top = room.y ?? room.cy - Math.floor(room.h / 2);
    let best,
      bestScore = -Infinity;
    for (let y = top; y < top + room.h - 1; y++) {
      for (let x = left; x < left + room.w - 2; x++) {
        let clear = true;
        for (let yy = y; yy < y + 2 && clear; yy++)
          for (let xx = x; xx < x + 3; xx++)
            if (at(xx, yy) !== "." || reserved.has(`${xx},${yy}`)) {
              clear = false;
              break;
            }
        if (!clear) continue;
        const working =
          skin.placeNear &&
          [
            at(x - 1, y),
            at(x + 3, y + 1),
            at(x + 1, y - 1),
            at(x + 1, y + 2),
          ].some((tile) => skin.placeNear.includes(tile));
        const score =
          (working ? 4 : 0) +
          noise(x, y, 177) * 1.6 -
          Math.hypot(x + 1 - room.cx, y + 0.5 - room.cy) * 0.45;
        if (score > bestScore) {
          bestScore = score;
          best = { x, y };
        }
      }
    }
    if (!best) continue;
    const index = Math.floor(
      noise(best.x, best.y, 73) * skin.floorAccents.length,
    );
    drawSprite(c, skin, skin.floorAccents[index], best.x * TILE, best.y * TILE);
  }
}

export function paintMine(c, map, mine, lights, tracks) {
  const theme = getMineTheme(mine.style),
    skin = mineSkins[theme.skin];
  const doors = [],
    pools = [],
    mounts = wallMounts(mine);
  const at = (x, y) => map[y]?.[x] ?? "#";
  c.imageSmoothingEnabled = false;
  rasterFloor(c, map, skin, theme.layout.flooded, art.get(theme.skin));
  for (const room of mine.rooms ?? []) {
    const px = room.cx * TILE + 16,
      py = room.cy * TILE + 16;
    const size = Math.max(room.w, room.h) * TILE * 0.6;
    const dust = c.createRadialGradient(px, py, 0, px, py, size);
    dust.addColorStop(0, skin.dust + "34");
    dust.addColorStop(1, skin.dust + "00");
    c.fillStyle = dust;
    c.fillRect(px - size, py - size, size * 2, size * 2);
  }
  dressChambers(c, mine, skin, at);
  // A working has one focal light. Keep the passages between workings dimmer.
  for (const [i, feature] of (mine.features ?? []).entries()) {
    const px = (feature.x - 1) * TILE,
      py = (feature.y - 1) * TILE;
    // Earlier floors saved the theme ID in place of an individual scenery ID.
    const kind = skin.sprites[feature.kind]
      ? feature.kind
      : theme.setPieces[i % theme.setPieces.length];
    if (feature.kind === "giant-shackle") drawGiantShackle(c, px, py);
    else if (feature.kind === "storm-organ") drawStormOrgan(c, px, py);
    else if (feature.kind === "burial-throne") drawBurialThrone(c, px, py);
    else if (feature.kind === "sluice-gate") drawSluiceGate(c, px, py);
    else if (feature.kind === "foundry-bell") drawFoundryBell(c, px, py);
    else drawSprite(c, skin, kind, px, py);
    const source = skin.featureLights?.[kind];
    if (source) lights.push([px + source[0], py + source[1], source[2]]);
    else {
      lamp(c, px + 4, py + 55);
      lights.push([px + 4, py + 42, 65]);
    }
  }
  for (const prop of mine.props ?? []) {
    drawSprite(c, skin, prop.kind, prop.x * TILE, prop.y * TILE);
  }
  for (let y = 0; y < map.length; y++)
    for (let x = 0; x < map[y].length; x++) {
      const cell = map[y][x],
        px = x * TILE,
        py = y * TILE;
      if (cell === ".") {
        const ledge = at(x, y - 1) === "#";
        const wear = noise(x, y, 48);
        if (ledge && wear > 0.59) drawSprite(c, skin, "rubble", px, py);
        else if (wear < 0.055) drawSprite(c, skin, "wear", px, py);
      }
      if (cell === "r") tracks(c, px, py, x, y, at);
      if (cell === "=") bridgeDeck(c, px, py, at, x, y, skin);
      if (cell === "w" && noise(x, y, 4) > 0.84) pools.push([px + 12, py + 17]);
      if (cell === "<" || cell === ">")
        stairs(c, px, py, cell === ">", skin.nosing);
      if (cell === "+" || cell === "/")
        doors.push({
          x,
          y,
          acrossY: at(x - 1, y) !== "#" && at(x + 1, y) !== "#",
        });
      if (
        cell !== "#" ||
        ![".", "r"].includes(at(x, y + 1)) ||
        mounts.has(`${x},${y}`)
      )
        continue;
      const nearGate = [at(x - 1, y + 1), at(x + 1, y + 1)].some(
        (tile) => tile === "+" || tile === "/",
      );
      if (!nearGate && noise(x, y, 65) < 0.88) continue;
      if (
        lights.some(([lx, ly]) => Math.hypot(lx - px - 16, ly - py - 13) < 106)
      )
        continue;
      lamp(c, px + 16, py + 24);
      lights.push([px + 16, py + 11, nearGate ? 52 : 43]);
    }
  for (const [x, y, r] of lights) glow(c, x, y, r, "rgba(245,167,73,.33)");
  return { pools, doors, skin };
}

export function drawMineDetails(c, map, scenery, time, mine, surveyedOnly = false) {
  const skin = scenery.skin;
  for (const [x, y] of scenery.pools) {
    const phase = (time * 0.00045 + noise(x, y, 0)) % 1;
    box(
      c,
      x + Math.floor(phase * 5),
      y,
      3 + Math.floor(phase * 5),
      1,
      `rgba(109,174,173,${Math.sin(phase * Math.PI) * 0.42})`,
    );
  }
  for (const d of scenery.doors)
    door(
      c,
      d.x * TILE,
      d.y * TILE,
      d.acrossY,
      map[d.y][d.x] === "/",
      skin.door,
    );
  for (const trap of mine.traps ?? []) {
    if (surveyedOnly && !trap.seen && !trap.spent) continue;
    drawSprite(
      c,
      skin,
      trap.spent ? `${trap.kind}:spent` : trap.kind,
      trap.x * TILE,
      trap.y * TILE,
    );
  }
  for (const cache of mine.caches ?? []) {
    if (surveyedOnly && !cache.seen && !cache.detected && !cache.claimed) continue;
    const kind = cache.claimed ? cache.kind + ":open" : cache.kind;
    if (kind && skin.sprites[kind]) {
      drawSprite(c, skin, kind, cache.x * TILE, cache.y * TILE);
      continue;
    }
    if (drawDiscovery(c, cache)) continue;
    drawSprite(
      c,
      skin,
      cache.claimed ? "cache:open" : "cache",
      cache.x * TILE,
      cache.y * TILE,
    );
  }
}
