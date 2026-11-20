// Native 36-pixel equipment artwork. Inventory images and the mine's loot
// reveals read the same painted pixels, including transparent openings.
const size = 36;
const ink = {
  outline: 0x242438,
  deep: 0x373349,
  cold: 0x405265,
  iron: 0x586b7b,
  steel: 0x889ba4,
  rim: 0xb9c9c4,
  glint: 0xe1e8d9,
  pine: 0x465e61,
  plum: 0x694653,
  rust: 0x855653,
  brown: 0x65444b,
  hide: 0x946455,
  leather: 0xb87a58,
  seam: 0xd79b6c,
  copper: 0xba8156,
  brass: 0xd9a566,
  gold: 0xf2c682,
  pale: 0xffe8ab,
  warm: 0xe9944f,
  fire: 0xffc56c,
  red: 0xa44c47,
  teal: 0x477c83,
  aqua: 0x70b2b0,
};
const runes = {
  frost: { core: 0x97f4ee, light: 0xe3fffb, dark: 0x467e8a },
  ember: { core: 0xff9d66, light: 0xffe1a4, dark: 0x9c5147 },
  storm: { core: 0xc2b3fc, light: 0xf0e6ff, dark: 0x716089 },
};
function runeFor(item) {
  if (
    item?.family === "rune" ||
    item?.slot === "weapon" ||
    ["sword", "axe", "hammer"].includes(item?.family)
  ) {
    if (Object.hasOwn(runes, item.rune)) return item.rune;
    if (item.signature === "rimewake") return "frost";
  }
  return null;
}
export function itemRuneColor(item) {
  const rune = runeFor(item);
  return rune ? "#" + runes[rune].core.toString(16).padStart(6, "0") : null;
}

function painter() {
  const pixels = new Uint32Array(size * size);
  function dot(c, x, y) {
    if (x >= 0 && y >= 0 && x < size && y < size) pixels[y * size + x] = c;
  }
  function line(c, ...points) {
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2],
        y = points[i - 1],
        dx = points[i] - x,
        dy = points[i + 1] - y,
        n = Math.max(1, Math.abs(dx), Math.abs(dy));
      for (let j = 0; j <= n; j++) dot(c, Math.round(x + (j * dx) / n), Math.round(y + (j * dy) / n));
    }
  }
  function poly(c, ...points) {
    const ys = points.filter((_, i) => i % 2);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const hits = [];
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length,
          x1 = points[i],
          y1 = points[i + 1],
          x2 = points[j],
          y2 = points[j + 1];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) hits.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
      hits.sort((a, b) => a - b);
      for (let j = 0; j + 1 < hits.length; j += 2)
        for (let x = Math.ceil(hits[j]); x <= hits[j + 1]; x++) dot(c, x, y);
    }
    line(c, ...points, points[0], points[1]);
  }
  return {
    p: poly,
    l: line,
    d: dot,
    pixels,
    outline() {
      const source = pixels.slice();
      for (let y = 1; y < size - 1; y++)
        for (let x = 1; x < size - 1; x++) {
          const i = y * size + x;
          if (!source[i] && (source[i - 1] || source[i + 1] || source[i - size] || source[i + size]))
            pixels[i] = ink.outline;
        }
    },
  };
}
function finishFor(rare, tier) {
  return {
    trim: rare >= 2 ? ink.brass : rare === 1 ? ink.rim : ink.steel,
    bright: rare >= 2 ? ink.gold : rare === 1 ? ink.glint : ink.rim,
    inset: rare >= 2 ? ink.plum : rare === 1 ? ink.teal : ink.cold,
    rare: rare >= 2,
    forged: tier >= 3,
    master: tier >= 5,
  };
}

// The three engravings retain distinct shapes at icon and HUD size: forked
// ice, a squared flame, and a broken diagonal lightning stroke.
const glyphs = {
  frost: ["..#..", "#.#.#", ".###.", "..#..", ".###.", "#.#.#", "..#.."],
  ember: ["...#.", "..##.", "..#.#", ".#..#", "#.#.#", "#.###", ".###."],
  storm: ["...##", "..##.", ".##..", "####.", "..##.", ".##..", ".#..."],
};
function engrave(a, rune, x, y, scale = 1) {
  if (!rune) return;
  const tone = runes[rune],
    glyph = glyphs[rune];
  for (const [shadow, color] of [
    [true, tone.dark],
    [false, tone.core],
  ]) {
    for (let j = 0; j < glyph.length; j++)
      for (let i = 0; i < glyph[j].length; i++)
        if (glyph[j][i] === "#") {
          for (let dy = 0; dy < scale; dy++)
            for (let dx = 0; dx < scale; dx++)
              a.d(color, x + i * scale + dx + (shadow ? 1 : 0), y + j * scale + dy + (shadow ? 1 : 0));
        }
  }
  const top = glyph[0].indexOf("#");
  a.d(tone.light, x + top * scale, y);
}
function sword(a, f, rune) {
  const { p, l, d } = a;
  p(ink.brown, 4, 29, 11, 21, 14, 23, 8, 32, 5, 32);
  l(ink.leather, 6, 29, 11, 23);
  l(ink.seam, 7, 30, 9, 30);
  l(ink.seam, 9, 27, 11, 27);
  p(ink.cold, 11, 21, 15, 16, 17, 15, 25, 5, 31, 2, 30, 10, 25, 15, 23, 16, 17, 23, 14, 25);
  p(ink.steel, 12, 21, 18, 15, 25, 6, 30, 3, 27, 10, 21, 16, 16, 22, 14, 24);
  p(ink.rim, 12, 20, 19, 13, 25, 6, 30, 3, 25, 10, 16, 20);
  l(ink.glint, 19, 13, 24, 7, 29, 4);
  l(ink.iron, 16, 21, 22, 15, 28, 8);
  if (f.forged) {
    l(f.trim, 19, 21, 22, 18, 22, 16);
    l(f.bright, 25, 13, 27, 11);
  }
  p(ink.cold, 7, 18, 10, 18, 13, 20, 15, 23, 19, 24, 20, 27, 17, 27, 12, 24, 8, 21);
  l(f.trim, 7, 18, 10, 19, 13, 22, 16, 24, 19, 25);
  l(f.bright, 8, 18, 10, 19);
  if (f.rare || f.master) {
    p(f.trim, 6, 16, 8, 17, 10, 20, 8, 20, 6, 18);
    p(f.trim, 17, 24, 20, 23, 22, 24, 20, 26, 18, 26);
  }
  p(f.trim, 3, 29, 5, 29, 8, 32, 7, 33, 4, 33, 2, 32);
  d(f.bright, 4, 30);
  d(f.inset, 6, 32);
  if (f.master) {
    l(f.trim, 16, 18, 18, 17, 20, 14);
    d(f.bright, 5, 31);
    d(ink.aqua, 6, 31);
  }
  if (rune) {
    engrave(a, rune, 21, 9);
    l(runes[rune].core, 15, 21, 18, 18);
  }
}
function axe(a, f, rune, rime) {
  const { p, l, d } = a;
  p(ink.brown, 14, 5, 17, 4, 29, 28, 31, 30, 30, 33, 27, 32, 24, 27, 19, 17);
  l(ink.leather, 16, 6, 19, 13, 23, 22, 28, 30);
  l(ink.seam, 23, 22, 25, 26);
  p(ink.deep, 21, 21, 23, 20, 28, 27, 27, 29, 24, 27);
  l(f.trim, 23, 21, 24, 21);
  l(f.trim, 24, 24, 26, 23);
  l(f.bright, 26, 27, 28, 26);
  p(f.trim, 27, 30, 29, 29, 31, 31, 30, 33, 28, 33);
  d(f.bright, 28, 30);
  if (rime) {
    // A split glacier edge and the long lower fang remain ice-blue with any socket.
    p(
      ink.cold,
      3,
      6,
      9,
      8,
      14,
      7,
      18,
      9,
      22,
      9,
      22,
      13,
      18,
      15,
      17,
      18,
      15,
      17,
      12,
      23,
      11,
      18,
      7,
      21,
      8,
      16,
      5,
      15,
      4,
      11,
    );
    p(0x6698a3, 3, 6, 9, 9, 13, 8, 16, 9, 15, 14, 12, 16, 10, 18, 10, 15, 7, 15, 5, 11);
    p(0x8fc8c8, 4, 8, 7, 10, 9, 14, 8, 17, 6, 14);
    p(0x96ddd9, 9, 14, 12, 15, 11, 18, 8, 20);
    p(0xaedbd4, 12, 16, 15, 14, 14, 19, 12, 22);
    l(0xddf6e9, 4, 8, 5, 12, 7, 15);
    l(0xe3fffb, 8, 20, 10, 17);
    p(ink.iron, 16, 5, 19, 6, 19, 8, 23, 9, 24, 12, 21, 13, 17, 10);
    l(f.trim, 17, 6, 19, 8, 22, 9);
    d(f.bright, 22, 10);
    l(0x77a9b1, 10, 11, 14, 10);
    engrave(a, rune, 11, 9);
  } else {
    p(
      ink.cold,
      4,
      7,
      9,
      9,
      14,
      8,
      17,
      6,
      22,
      8,
      23,
      11,
      20,
      13,
      17,
      13,
      16,
      16,
      11,
      21,
      6,
      22,
      7,
      18,
      4,
      15,
      3,
      11,
    );
    p(ink.iron, 4, 8, 9, 10, 14, 9, 17, 7, 19, 9, 17, 12, 15, 15, 11, 19, 7, 20, 8, 17, 6, 14);
    p(ink.steel, 4, 9, 7, 12, 8, 16, 10, 17, 13, 15, 14, 16, 10, 20, 6, 22, 7, 18, 4, 15);
    l(ink.glint, 4, 10, 5, 14, 7, 17, 6, 21);
    l(ink.rim, 7, 21, 10, 19, 12, 17);
    p(ink.deep, 15, 8, 18, 6, 22, 8, 21, 12, 18, 12, 16, 11);
    l(f.trim, 16, 8, 18, 7, 21, 8);
    d(f.bright, 18, 9);
    if (f.forged) {
      l(f.trim, 9, 12, 11, 12, 13, 10);
      l(f.trim, 10, 14, 12, 14, 14, 12);
    }
    if (f.master) {
      d(f.bright, 7, 11);
      d(f.bright, 13, 16);
    }
    engrave(a, rune, 9, 10);
  }
}
function clapper(a, f, rune) {
  const { p, l, d } = a;
  // A salvaged suspension eye, a leather-wrapped stem and a chipped bronze
  // pear with one bright, interrupted arc across its striking face.
  p(ink.iron, 3, 27, 7, 24, 10, 24, 12, 27, 10, 30, 7, 33, 4, 32, 2, 30);
  p(0, 5, 28, 8, 26, 10, 27, 7, 30, 5, 30);
  l(f.trim, 3, 28, 6, 25, 8, 25);
  l(ink.steel, 4, 31, 6, 32, 8, 31);
  p(ink.deep, 8, 25, 14, 16, 19, 11, 23, 14, 20, 20, 12, 28, 9, 28);
  p(ink.hide, 9, 24, 16, 16, 19, 17, 17, 20, 11, 27, 9, 26);
  l(ink.seam, 10, 23, 12, 24);
  l(ink.leather, 12, 20, 15, 22);
  p(ink.brass, 14, 16, 17, 13, 21, 16, 19, 20, 17, 20);
  l(ink.gold, 15, 16, 17, 14);
  p(ink.iron, 26, 3, 28, 1, 30, 1, 33, 4, 32, 7, 29, 7);
  l(ink.rim, 29, 2, 31, 4);
  p(ink.rust, 17, 14, 17, 10, 19, 6, 24, 3, 28, 3, 32, 6, 33, 10, 32, 14, 29, 18, 24, 20, 20, 18);
  p(ink.copper, 18, 13, 19, 9, 23, 5, 28, 4, 30, 6, 30, 10, 28, 14, 23, 17, 20, 16);
  p(ink.brass, 19, 11, 21, 7, 25, 4, 28, 4, 29, 7, 26, 10, 23, 14, 20, 15);
  l(ink.gold, 20, 10, 22, 7, 25, 5, 27, 5);
  l(ink.teal, 24, 18, 28, 16, 30, 13);
  l(ink.aqua, 28, 16, 30, 14);
  l(ink.deep, 25, 4, 24, 7, 26, 8, 23, 11, 24, 12, 21, 15);
  l(rune ? runes[rune].core : ink.rust, 25, 7, 27, 8, 24, 11);
  if (rune) {
    d(runes[rune].light, 25, 8);
    d(runes[rune].core, 23, 12);
  }
  if (f.forged) {
    l(ink.gold, 12, 22, 13, 23);
    l(ink.brass, 13, 20, 15, 22);
  }
  if (f.master) l(ink.pale, 19, 10, 20, 8);
}
function hammer(a, f, rune) {
  const { p, l, d } = a;
  p(ink.brown, 18, 12, 22, 13, 16, 27, 12, 33, 9, 32, 10, 28, 14, 22);
  l(ink.leather, 19, 15, 15, 24, 11, 30);
  p(ink.cold, 13, 24, 15, 25, 13, 30, 11, 31, 10, 30);
  l(f.trim, 12, 27, 14, 27);
  l(f.trim, 10, 30, 12, 30);
  l(f.bright, 10, 32, 12, 32);
  p(ink.cold, 9, 4, 14, 3, 21, 5, 22, 6, 27, 6, 31, 9, 29, 16, 26, 19, 21, 17, 19, 15, 13, 14, 8, 13, 6, 10);
  p(ink.iron, 9, 5, 13, 4, 24, 8, 29, 8, 28, 12, 24, 16, 17, 13, 9, 12, 7, 10);
  p(ink.steel, 9, 5, 15, 4, 26, 7, 29, 9, 25, 11, 18, 9, 12, 8, 8, 7);
  p(ink.rim, 9, 5, 14, 4, 22, 6, 20, 7, 13, 6);
  l(ink.glint, 10, 5, 13, 4);
  p(ink.deep, 23, 10, 27, 8, 30, 9, 31, 12, 29, 16, 26, 18, 22, 17);
  p(ink.iron, 24, 11, 28, 9, 30, 10, 30, 12, 28, 16, 25, 17, 23, 16);
  l(ink.steel, 25, 12, 27, 10, 29, 10);
  l(f.trim, 10, 6, 8, 10, 9, 12);
  l(f.trim, 21, 8, 20, 10, 19, 14);
  d(f.bright, 10, 8);
  d(f.bright, 20, 9);
  if (f.forged) {
    l(f.trim, 26, 13, 27, 12, 29, 12);
    l(f.trim, 24, 16, 27, 15);
  }
  if (f.master) {
    p(f.trim, 8, 3, 10, 3, 11, 4, 9, 5, 7, 5);
    p(f.trim, 29, 16, 31, 15, 32, 16, 30, 18, 28, 19);
  }
  engrave(a, rune, 13, 6);
}
function shield(a, f) {
  const { p, l, d } = a;
  p(ink.cold, 5, 8, 11, 6, 17, 3, 22, 5, 29, 6, 30, 14, 28, 21, 23, 27, 16, 33, 10, 29, 6, 23, 4, 16);
  p(f.trim, 6, 8, 11, 7, 17, 4, 22, 6, 28, 7, 29, 14, 27, 20, 22, 26, 16, 31, 11, 28, 7, 22, 5, 15);
  p(ink.deep, 8, 10, 13, 8, 17, 6, 23, 8, 26, 9, 27, 14, 25, 20, 21, 25, 16, 28, 12, 25, 9, 21, 7, 15);
  p(ink.iron, 8, 10, 13, 8, 17, 6, 18, 12, 16, 26, 12, 24, 9, 20, 7, 15);
  p(f.inset, 18, 7, 23, 9, 26, 10, 26, 14, 24, 19, 20, 24, 17, 27, 17, 15);
  l(ink.steel, 10, 11, 13, 9, 15, 9);
  l(f.bright, 6, 9, 10, 8, 16, 5);
  l(ink.cold, 10, 14, 12, 21);
  l(ink.deep, 22, 10, 22, 15, 19, 21);
  p(ink.deep, 13, 13, 17, 11, 21, 13, 22, 16, 19, 20, 15, 21, 12, 18, 12, 15);
  p(f.trim, 14, 14, 17, 12, 20, 14, 20, 16, 18, 19, 15, 19, 13, 17);
  p(ink.steel, 15, 14, 17, 13, 19, 14, 17, 17, 14, 17);
  l(f.bright, 14, 15, 16, 13, 17, 13);
  d(ink.glint, 15, 14);
  for (const [x, y] of [
    [9, 10],
    [24, 9],
    [8, 17],
    [25, 16],
    [12, 25],
    [20, 25],
    [16, 29],
  ])
    d(f.bright, x, y);
  if (f.forged) {
    l(f.trim, 11, 18, 12, 21, 15, 24);
    l(f.trim, 23, 17, 21, 20, 19, 21);
  }
  if (f.master) {
    l(f.bright, 11, 12, 12, 11, 13, 11);
    l(f.bright, 21, 11, 23, 12);
  }
}
function lantern(a, f, echo) {
  const { p, l, d } = a;
  // The loop and open spaces between the cage ribs stay transparent.
  l(ink.deep, 12, 11, 12, 6, 15, 3, 19, 2, 23, 4, 24, 8, 21, 11);
  l(f.trim, 13, 10, 13, 6, 16, 3, 20, 3, 23, 5, 23, 8, 21, 10);
  l(f.bright, 14, 6, 16, 4, 19, 4);
  l(ink.iron, 21, 4, 22, 6);
  if (echo) {
    p(
      ink.deep,
      8,
      11,
      12,
      9,
      17,
      8,
      19,
      9,
      23,
      8,
      27,
      10,
      30,
      14,
      26,
      15,
      24,
      13,
      20,
      14,
      17,
      12,
      14,
      15,
      9,
      16,
      6,
      15,
    );
    p(ink.cold, 8, 12, 12, 10, 17, 9, 18, 11, 14, 13, 10, 15, 7, 15);
    p(ink.teal, 18, 10, 22, 9, 26, 10, 29, 13, 26, 14, 23, 12, 20, 13);
    l(f.trim, 7, 14, 11, 12, 15, 11);
    l(f.bright, 21, 10, 25, 11, 27, 12);
    p(ink.cold, 10, 16, 13, 14, 16, 14, 15, 24, 13, 27, 9, 25, 8, 23);
    p(0x45818a, 10, 17, 13, 15, 15, 15, 14, 23, 12, 25, 10, 24);
    p(0x75d5cf, 10, 22, 12, 18, 13, 17, 13, 22, 12, 24, 10, 23);
    d(0xd4fff0, 12, 21);
    p(ink.cold, 18, 15, 21, 14, 24, 13, 27, 15, 27, 24, 24, 28, 20, 27, 17, 24);
    p(0x558e9b, 19, 16, 22, 14, 25, 15, 25, 23, 23, 26, 20, 25, 18, 23);
    p(0x74d5d2, 20, 22, 22, 19, 23, 16, 24, 19, 23, 23, 21, 25, 20, 24);
    l(0xd4fff0, 21, 23, 22, 21, 23, 21);
    l(f.trim, 8, 14, 9, 22, 11, 26, 14, 28);
    l(f.trim, 16, 14, 16, 22, 18, 26);
    l(f.bright, 27, 15, 27, 23, 24, 27);
    p(ink.deep, 10, 26, 15, 26, 18, 28, 22, 26, 26, 26, 26, 29, 22, 29, 19, 31, 17, 30, 14, 31, 9, 28);
    l(f.trim, 10, 26, 14, 27, 17, 29);
    l(f.bright, 20, 28, 25, 27);
    p(f.trim, 16, 30, 18, 29, 20, 30, 18, 33);
  } else {
    p(ink.deep, 8, 12, 12, 10, 15, 8, 20, 8, 23, 11, 27, 12, 28, 15, 8, 16, 6, 15);
    p(ink.iron, 8, 13, 13, 11, 16, 9, 19, 9, 21, 11, 25, 12, 26, 14, 17, 13, 9, 15);
    l(f.trim, 9, 13, 15, 11, 19, 11);
    d(f.bright, 16, 10);
    l(ink.deep, 11, 15, 25, 15);
    p(ink.brown, 9, 16, 25, 15, 24, 25, 21, 29, 14, 29, 10, 25);
    p(ink.warm, 12, 16, 23, 16, 22, 23, 20, 26, 15, 27, 12, 23);
    p(ink.fire, 14, 22, 17, 19, 18, 16, 20, 21, 20, 24, 18, 26, 15, 25);
    p(ink.pale, 16, 23, 18, 20, 19, 23, 17, 25);
    l(ink.iron, 9, 15, 11, 24, 14, 28);
    l(f.trim, 10, 16, 12, 24, 14, 26);
    l(ink.deep, 17, 15, 16, 27);
    l(ink.iron, 25, 15, 24, 24, 21, 28);
    l(f.bright, 24, 16, 23, 22);
    p(ink.deep, 12, 26, 16, 28, 21, 27, 24, 25, 25, 28, 22, 30, 12, 31, 9, 29);
    l(f.trim, 10, 28, 14, 29, 20, 28, 23, 27);
    l(f.bright, 12, 29, 16, 29);
    if (f.forged) {
      l(f.trim, 12, 17, 16, 20, 23, 17);
      d(f.bright, 16, 20);
    }
    if (f.master) {
      l(f.bright, 13, 26, 16, 24, 20, 25);
    }
  }
}
function coat(a, f) {
  const { p, l, d } = a;
  p(
    ink.plum,
    10,
    7,
    15,
    6,
    15,
    4,
    21,
    4,
    23,
    6,
    27,
    8,
    29,
    13,
    32,
    20,
    29,
    22,
    25,
    19,
    26,
    26,
    28,
    30,
    24,
    32,
    19,
    30,
    16,
    32,
    12,
    30,
    8,
    32,
    6,
    29,
    9,
    23,
    10,
    18,
    6,
    22,
    3,
    20,
    5,
    15,
    7,
    10,
  );
  p(
    ink.hide,
    10,
    8,
    14,
    7,
    18,
    9,
    24,
    8,
    27,
    10,
    29,
    16,
    31,
    20,
    28,
    21,
    25,
    17,
    23,
    13,
    23,
    22,
    26,
    29,
    24,
    30,
    21,
    29,
    18,
    26,
    17,
    30,
    13,
    29,
    11,
    31,
    8,
    30,
    10,
    23,
    12,
    16,
    10,
    16,
    6,
    20,
    4,
    20,
    6,
    15,
  );
  p(ink.rust, 4, 18, 7, 12, 11, 9, 12, 12, 9, 16, 7, 19, 5, 21);
  p(ink.leather, 7, 15, 8, 12, 12, 9, 15, 8, 16, 10, 12, 12, 11, 14);
  p(
    ink.brown,
    19,
    10,
    23,
    8,
    26,
    9,
    27,
    12,
    23,
    12,
    22,
    19,
    20,
    21,
    23,
    28,
    21,
    28,
    18,
    24,
    17,
    24,
    16,
    29,
    13,
    28,
    15,
    18,
  );
  p(ink.leather, 11, 22, 15, 21, 14, 25, 12, 28, 9, 28);
  l(ink.seam, 10, 25, 9, 28);
  p(ink.deep, 14, 5, 16, 4, 21, 4, 23, 6, 20, 10, 17, 12, 13, 8);
  p(f.rare ? ink.copper : ink.hide, 13, 5, 15, 5, 18, 8, 17, 11, 14, 9, 11, 8);
  p(f.rare ? ink.brass : ink.seam, 21, 5, 23, 6, 21, 9, 18, 11, 19, 8);
  p(ink.brown, 12, 15, 23, 14, 23, 17, 12, 19);
  l(ink.leather, 13, 16, 21, 15);
  p(f.trim, 17, 15, 20, 15, 20, 18, 16, 18, 16, 16);
  d(ink.deep, 18, 17);
  l(ink.seam, 8, 19, 10, 17);
  l(ink.rust, 26, 17, 28, 20);
  l(f.trim, 22, 22, 24, 24);
  if (f.forged) {
    p(f.inset, 23, 7, 26, 8, 29, 12, 26, 13, 23, 11);
    l(f.trim, 24, 8, 27, 10);
    l(f.trim, 13, 26, 12, 29);
  }
  if (f.master) {
    l(f.bright, 6, 18, 8, 17);
    l(f.bright, 22, 27, 24, 29);
  }
}
function mail(a, f) {
  const { p, l, d } = a;
  p(
    ink.deep,
    9,
    8,
    14,
    6,
    14,
    4,
    21,
    4,
    23,
    6,
    27,
    8,
    32,
    14,
    30,
    20,
    26,
    20,
    23,
    17,
    24,
    26,
    26,
    29,
    22,
    31,
    18,
    29,
    15,
    31,
    9,
    30,
    10,
    24,
    11,
    17,
    8,
    20,
    4,
    18,
    4,
    14,
  );
  p(
    ink.iron,
    9,
    9,
    14,
    7,
    18,
    10,
    23,
    7,
    27,
    9,
    30,
    14,
    29,
    18,
    26,
    18,
    23,
    15,
    22,
    21,
    24,
    28,
    21,
    29,
    17,
    28,
    14,
    30,
    10,
    29,
    12,
    21,
    12,
    15,
    8,
    18,
    5,
    17,
    6,
    13,
  );
  p(ink.cold, 19, 10, 23, 8, 24, 10, 23, 14, 22, 21, 23, 27, 20, 29, 18, 27, 19, 22);
  for (const [x, y, w] of [
    [8, 12, 4],
    [6, 15, 4],
    [12, 12, 9],
    [12, 15, 9],
    [12, 18, 10],
    [12, 24, 10],
    [11, 27, 12],
    [25, 12, 4],
    [26, 15, 4],
  ]) {
    for (let j = 0; j < w; j += 3) {
      d(ink.steel, x + j, y);
      d(ink.cold, x + j + 1, y + 1);
      if ((j + y) % 3 === 0) d(ink.rim, x + j + 1, y);
    }
  }
  p(ink.deep, 13, 5, 15, 4, 21, 4, 23, 6, 21, 9, 18, 11, 15, 9);
  l(f.trim, 14, 6, 17, 9, 19, 9, 22, 6);
  l(f.bright, 14, 5, 16, 5);
  p(ink.steel, 6, 11, 10, 8, 13, 7, 15, 9, 13, 11, 8, 13, 5, 14);
  l(f.bright, 7, 10, 10, 8, 13, 8);
  p(ink.cold, 23, 7, 26, 8, 30, 12, 30, 14, 26, 12, 23, 11);
  l(f.trim, 24, 8, 27, 9, 29, 11);
  p(ink.brown, 11, 20, 17, 21, 23, 19, 23, 22, 17, 23, 11, 23);
  l(ink.leather, 12, 21, 16, 22);
  p(f.trim, 16, 21, 19, 20, 19, 22, 17, 23);
  d(ink.deep, 18, 22);
  if (f.forged) {
    p(ink.steel, 14, 10, 17, 11, 21, 9, 21, 12, 18, 15, 15, 13);
    l(f.trim, 14, 10, 17, 12, 21, 10);
  }
  if (f.master) {
    l(f.bright, 7, 15, 8, 15);
    l(f.trim, 12, 28, 15, 29, 18, 27, 22, 28);
  }
}
function ring(a, f, coil) {
  const { p, l, d } = a;
  if (coil) {
    // An open, double-wound silver coil clasps an actual piece of stormglass.
    p(
      ink.cold,
      7,
      13,
      11,
      7,
      17,
      4,
      22,
      4,
      23,
      6,
      17,
      8,
      13,
      11,
      10,
      16,
      10,
      21,
      14,
      25,
      19,
      25,
      20,
      28,
      15,
      30,
      10,
      28,
      6,
      24,
      5,
      18,
    );
    p(
      ink.steel,
      6,
      16,
      8,
      12,
      12,
      8,
      17,
      5,
      21,
      5,
      16,
      7,
      11,
      11,
      8,
      16,
      8,
      22,
      12,
      26,
      16,
      28,
      13,
      28,
      8,
      25,
      6,
      21,
    );
    l(ink.glint, 8, 13, 12, 9, 16, 7);
    p(
      ink.cold,
      12,
      17,
      17,
      10,
      22,
      8,
      26,
      9,
      29,
      13,
      30,
      19,
      28,
      25,
      24,
      29,
      19,
      31,
      15,
      31,
      13,
      29,
      17,
      27,
      21,
      26,
      25,
      22,
      26,
      18,
      25,
      15,
      23,
      14,
      19,
      15,
      15,
      19,
    );
    p(ink.steel, 15, 16, 18, 12, 22, 10, 26, 10, 28, 13, 28, 17, 26, 15, 23, 12, 20, 13, 17, 16);
    l(ink.rim, 17, 14, 20, 11, 23, 10);
    p(0x655879, 13, 18, 17, 11, 22, 8, 26, 10, 24, 16, 19, 22, 15, 23);
    p(0x9788bc, 14, 18, 17, 13, 22, 9, 24, 10, 21, 15, 17, 19, 15, 21);
    p(0xbdb3e7, 14, 18, 17, 13, 21, 10, 19, 14, 17, 17);
    l(0xece1ff, 17, 14, 19, 12, 21, 11);
    l(0xf3dbff, 22, 11, 19, 15, 21, 15, 17, 19);
    l(f.trim, 14, 19, 14, 22, 17, 22);
    d(f.bright, 15, 22);
    p(ink.steel, 21, 22, 25, 19, 28, 19, 30, 21, 29, 25, 25, 28, 21, 29, 18, 28, 17, 26);
    l(ink.rim, 18, 26, 22, 23, 26, 21, 28, 21);
    l(ink.iron, 19, 28, 23, 27, 27, 24);
    l(f.trim, 20, 27, 22, 26);
    d(f.bright, 26, 22);
    d(0xd7ccff, 20, 5);
  } else {
    p(
      ink.cold,
      5,
      16,
      8,
      10,
      13,
      6,
      20,
      5,
      25,
      7,
      29,
      11,
      31,
      16,
      30,
      22,
      27,
      27,
      21,
      30,
      15,
      31,
      10,
      29,
      6,
      25,
      4,
      20,
    );
    p(
      f.trim,
      6,
      16,
      9,
      11,
      14,
      7,
      20,
      6,
      25,
      8,
      28,
      12,
      29,
      16,
      28,
      22,
      25,
      26,
      20,
      29,
      15,
      29,
      10,
      27,
      7,
      24,
      5,
      20,
    );
    p(
      f.rare ? ink.copper : ink.iron,
      8,
      17,
      11,
      12,
      16,
      9,
      21,
      9,
      25,
      12,
      27,
      15,
      27,
      20,
      24,
      25,
      19,
      28,
      15,
      28,
      10,
      25,
      7,
      21,
    );
    p(0, 10, 17, 13, 13, 17, 11, 21, 11, 24, 13, 25, 16, 24, 21, 21, 24, 17, 26, 13, 25, 10, 22, 9, 20);
    l(f.bright, 6, 18, 8, 13, 11, 10, 14, 8);
    l(f.bright, 20, 28, 25, 25, 27, 22);
    p(ink.deep, 12, 8, 14, 5, 19, 3, 23, 4, 25, 7, 23, 12, 17, 14, 13, 12);
    p(f.trim, 13, 8, 15, 5, 19, 4, 22, 5, 24, 7, 22, 11, 17, 13, 14, 11);
    p(f.rare ? ink.teal : f.inset, 15, 8, 17, 6, 21, 5, 22, 7, 21, 10, 17, 11, 15, 10);
    l(f.rare ? ink.aqua : ink.steel, 16, 8, 18, 6, 21, 6);
    d(f.bright, 14, 9);
    d(f.bright, 22, 9);
    if (f.forged) {
      l(f.trim, 10, 10, 11, 13, 12, 13);
      l(f.bright, 25, 12, 25, 14);
    }
    if (f.master) {
      d(ink.glint, 12, 15);
      d(ink.glint, 25, 16);
    }
  }
}
function runeStone(a, rune) {
  if (!rune) return;
  const { p, l } = a,
    t = runes[rune];
  p(ink.cold, 9, 10, 17, 4, 23, 4, 28, 9, 29, 19, 25, 27, 19, 32, 13, 31, 8, 26, 6, 18);
  p(t.dark, 9, 12, 17, 6, 22, 6, 26, 10, 27, 18, 24, 25, 18, 30, 13, 29, 9, 25, 8, 17);
  p(ink.deep, 12, 12, 17, 8, 22, 8, 25, 12, 24, 19, 21, 25, 17, 28, 13, 26, 10, 20);
  l(t.core, 9, 13, 11, 10, 16, 7);
  l(t.dark, 14, 28, 17, 29, 21, 26);
  engrave(a, rune, 13, 11, 2);
}
const families = { sword, axe, hammer, shield, lantern, coat, mail, ring };
const grades = { common: 0, magic: 1, rare: 2, legendary: 3 };
const cache = new Map();
function artwork(item) {
  const family = item?.family ?? "",
    grade = grades[item?.rarity] ?? 0;
  const tier = item?.tier >= 5 ? 5 : item?.tier >= 3 ? 3 : 1;
  const rune = runeFor(item),
    sig = item?.signature ?? "";
  const key = [family, grade, tier, rune, sig].join("/");
  if (cache.has(key)) return cache.get(key);
  const a = painter(),
    f = finishFor(grade, tier);
  if (family === "hammer" && sig === "clapper") clapper(a, f, rune);
  else if (family === "axe") axe(a, f, rune, sig === "rimewake");
  else if (family === "ring") ring(a, f, sig === "stormglass");
  else if (family === "lantern") lantern(a, f, sig === "echo");
  else if (family === "rune") runeStone(a, rune);
  else if (Object.hasOwn(families, family)) families[family](a, f, rune);
  if (f.forged && sig === "rimewake") {
    a.l(ink.brass, 19, 16, 21, 15);
    a.l(ink.brass, 20, 18, 22, 17);
    if (f.master) a.l(runes.frost.core, 16, 17, 15, 21);
  }
  if (f.forged && sig === "echo") {
    a.l(ink.brass, 10, 17, 13, 18, 15, 16);
    a.l(ink.brass, 19, 18, 22, 19, 25, 16);
    if (f.master) a.d(ink.pale, 18, 31);
  }
  if (f.forged && sig === "stormglass") {
    a.l(ink.brass, 8, 22, 10, 23);
    a.l(ink.brass, 10, 25, 12, 25);
    if (f.master) a.l(runes.storm.core, 25, 24, 27, 23);
  }
  a.outline();
  const rows = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; ) {
      const color = a.pixels[y * size + x];
      if (!color) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < size && a.pixels[y * size + end] === color) end++;
      rows.push([(x + end - size) / 2, size - 1 - y, end - x, color]);
      x = end;
    }
  const result = { pixels: a.pixels, shape: { width: size, height: size, rows }, url: null };
  cache.set(key, result);
  return result;
}
// A run is [center x, y above the bottom pixel, pixel length, numeric RGB].
// Adjacent pixels are exactly one unit apart in both axes.
export function itemArtRows(item) {
  return artwork(item).shape;
}

// DOM views consume a cached native PNG; the world renderer and offline study
// tools use itemArtRows directly and can run without a document.
export function itemArtUrl(item) {
  if (typeof document === "undefined") return "";
  const art = artwork(item);
  if (art.url) return art.url;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < art.pixels.length; i++) {
    const rgb = art.pixels[i];
    if (!rgb) continue;
    const k = i * 4;
    image.data[k] = (rgb >>> 16) & 255;
    image.data[k + 1] = (rgb >>> 8) & 255;
    image.data[k + 2] = rgb & 255;
    image.data[k + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  art.url = canvas.toDataURL("image/png");
  return art.url;
}
