import { paintWayfarer } from "./splat-hero-art.js";
import { paintMiner, paintArcher } from "./splat-mine-foes.js";
import { paintBellKeeper } from "./splat-bell-keeper.js";
import { paintWarden } from "./splat-chain-warden.js";

// Authored at the same coarse pixel scale as Splash One. Coordinates start
// between the boots. Each colored run becomes one camera-facing Gaussian.
export const palette = {
  ink: 0x25243b,
  wine: 0x713c48,
  cinder: 0xe16e51,
  honey: 0xf5b887,
  beard: 0x754c45,
  linen: 0xd1b68e,
  wax: 0x594951,
  amberGlass: 0xd98b42,
  wisp: 0xaae6ec,
  soot: 0x383448,
  plum: 0x514053,
  iron: 0x465369,
  steel: 0x728694,
  rim: 0xbfcec9,
  silver: 0xe2e8d6,
  oxide: 0x67414b,
  scarlet: 0x9d4448,
  cloak: 0xc95b50,
  hem: 0xf19167,
  hide: 0x704b45,
  leather: 0x9d6850,
  strap: 0xc18a62,
  bone: 0xe5c197,
  skin: 0xba8868,
  shade: 0x85605a,
  brass: 0xbe8b53,
  gold: 0xf1bd73,
  flame: 0xffda93,
  dead: 0x8b9292,
  skull: 0xc3c3ad,
  eye: 0x91f4df,
  teal: 0x3e7181,
  pine: 0x44616a,
  moss: 0x70887e,
  frost: 0x97f4ee,
  ember: 0xff9d66,
  storm: 0xc2b3fc,
};
const inks = Object.keys(palette);
const values = Object.values(palette);
const codes = Object.fromEntries(inks.map((name, i) => [name, i + 1]));
export const runeColor = {
  frost: palette.frost,
  ember: palette.ember,
  storm: palette.storm,
};
const size = 104,
  center = 51;
const cache = new Map();

function painter() {
  const pixels = new Uint8Array(size * size);
  let tx = 0,
    ty = 0;
  const put = (c, x, y) => {
    pixels[(center + Math.round(y + ty)) * size + center + Math.round(x + tx)] = codes[c];
  };
  const line = (c, x1, y1, x2, y2, width = 1) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++) {
      const x = x1 + ((x2 - x1) * i) / steps,
        y = y1 + ((y2 - y1) * i) / steps;
      for (let dy = 0; dy < width; dy++) for (let dx = 0; dx < width; dx++) put(c, x + dx, y + dy);
    }
  };
  const polygon = (color, ...xy) => {
    const count = xy.length / 2;
    const heights = xy.filter((_, i) => i % 2);
    const bottom = Math.min(...heights),
      top = Math.max(...heights);
    for (let y = bottom; y <= top; y++) {
      const hits = [];
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count,
          ax = xy[2 * j],
          ay = xy[2 * j + 1],
          bx = xy[2 * k],
          by = xy[2 * k + 1];
        if ((ay <= y && by > y) || (by <= y && ay > y)) hits.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
      hits.sort((a, b) => a - b);
      for (let j = 0; j + 1 < hits.length; j += 2)
        for (let x = Math.ceil(hits[j]); x <= hits[j + 1]; x++) put(color, x, y);
    }
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      line(color, xy[j * 2], xy[j * 2 + 1], xy[k * 2], xy[k * 2 + 1]);
    }
  };
  return {
    p: polygon,
    l: line,
    d: put,
    at: (x, y, fn) => {
      tx += x;
      ty += y;
      fn();
      tx -= x;
      ty -= y;
    },
    finish() {
      const solid = pixels.slice();
      for (let i = size + 1; i < solid.length - size - 1; i++) {
        if (!solid[i] && (solid[i - 1] || solid[i + 1] || solid[i - size] || solid[i + size])) pixels[i] = codes.ink;
      }
      const rows = [];
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size;) {
          const color = pixels[y * size + x];
          if (!color) {
            x++;
            continue;
          }
          let end = x + 1;
          while (end < size && pixels[y * size + end] === color) end++;
          rows.push([(x + end - 1) / 2 - center, y - center, end - x, values[color - 1]]);
          x = end;
        }
      return rows;
    },
  };
}

export function actorArt(kind, face, pose, gear, elite) {
  const key = [
    kind,
    face,
    pose,
    gear.weapon,
    gear.armor,
    gear.offhand,
    gear.rune,
    gear.weaponRarity,
    gear.offhandRarity,
    gear.armorRarity,
    gear.rimewake,
    gear.echo,
    gear.clapper,
    elite,
  ].join("/");
  let rows = cache.get(key);
  if (!rows) {
    const a = painter();
    if (kind === "hero") paintWayfarer(a, face, pose, gear);
    else if (kind === "warden") paintWarden(a, face, pose, elite);
    else if (kind === "keeper") paintBellKeeper(a, face, pose);
    else if (kind === "archer") paintArcher(a, face, pose, elite);
    else paintMiner(a, face, pose, elite);
    rows = a.finish();
    if (kind === "hero" && face.endsWith("Left")) for (const row of rows) row[0] = -row[0];
    cache.set(key, rows);
  }
  return rows;
}
