// Authored at the same coarse pixel scale as Splash One. Coordinates start
// between the boots. Each colored run becomes one camera-facing Gaussian.
export const palette = {
  ink: 0x25243b,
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
const size = 88,
  center = 43;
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

function boots(a, stride, heavy) {
  const { p, l } = a;
  const step = stride === 1 ? -2 : stride === 2 ? 2 : 0;
  // The rear boot is narrower and higher, so a planted stance has depth.
  a.at(-step, step === -2 ? 1 : 0, () => {
    p("soot", -5, 14, -1, 14, -2, 7, -3, 3, -2, 2, -2, 1, -7, 1, -7, 3, -5, 5);
    p("iron", -5, 10, -3, 10, -4, 6, -5, 5, -6, 6);
    l("leather", -6, 3, -4, 3);
  });
  a.at(step, step === 2 ? 1 : 0, () => {
    p("hide", 0, 14, 5, 15, 5, 8, 3, 5, 3, 2, 6, 1, 6, 0, 0, 0, 0, 4, 1, 8);
    p(heavy ? "steel" : "iron", 0, 9, 4, 10, 4, 8, 2, 5, 0, 6);
    l(heavy ? "rim" : "leather", 1, 9, 4, 10);
    l("strap", 1, 3, 3, 3);
  });
}

function helm(a, face, dead = false, elite = false) {
  const { p, l, d } = a;
  const n = face === "profile" ? 2 : 0,
    back = face === "back";
  a.at(n, 0, () => {
    p("soot", -3, 30, -1, 32, 2, 32, 4, 30, 4, 26, 2, 23, -2, 24, -3, 26);
    p("iron", -3, 29, -1, 32, 2, 32, 4, 30, 4, 29, 1, 28, -3, 28);
    p("steel", -2, 30, 0, 32, 2, 31, 3, 30);
    d("rim", 0, 32);
    if (back) {
      p("iron", -3, 28, 2, 29, 3, 26, 1, 25, -3, 25);
      l("steel", -2, 29, 2, 30);
      return;
    }
    l(elite ? "gold" : "rim", -2, 29, 3, 30);
    d("ink", 2, 28);
    p(dead ? "dead" : "shade", -2, 27, 1, 27, 4, 28, 4, 26, 2, 24, -1, 24);
    l(dead ? "skull" : "skin", 1, 26, 3, 27);
    d(dead ? "eye" : "bone", 3, 27);
    l("soot", -2, 26, 0, 23);
    l(dead ? "dead" : "hide", 0, 24, 2, 24);
    if (face !== "profile") {
      l("steel", 0, 28, 0, 26);
      d(dead ? "eye" : "ink", -1, 27);
    }
    if (!dead) d("rim", 0, 28);
  });
}

function warrior(a, face, pose, gear) {
  const { p, l, d } = a;
  const back = face === "back",
    profile = face === "profile",
    mail = gear.armor === "mail";
  const walk = pose === "left" ? 1 : pose === "right" ? 2 : 0,
    strike = pose === "strike",
    recover = pose === "lift";
  const capeEnd = walk === 1 ? -10 : walk === 2 ? -7 : -9;
  // Broad warm mantle behind the narrow cold armor.
  p("oxide", -5, 25, 1, 25, 2, 17, -1, 7, -5, 8, capeEnd, 6, -7, 15);
  p("scarlet", -6, 24, -2, 25, -3, 16, capeEnd, 8, -7, 16);
  l("cloak", -6, 22, capeEnd + 1, 12);
  boots(a, walk, mail);
  p("soot", -4, 17, 3, 18, 5, 13, 3, 10, -1, 11, -3, 9, -5, 11);
  p(mail ? "steel" : "hide", -3, 16, 1, 16, 2, 11, -1, 10, -2, 12);
  p("hide", -4, 24, 2, 25, 5, 22, 4, 16, 1, 14, -4, 16, -5, 21);
  p(mail ? "steel" : "iron", -3, 23, 2, 24, 4, 22, 2, 18, -2, 17, -4, 20);
  if (!back) {
    p(mail ? "rim" : "steel", -3, 23, 0, 24, 2, 23, -1, 22, -3, 22);
    if (mail) {
      l("iron", -3, 19, 2, 20);
      l("rim", 0, 21, 2, 22);
    }
    l("hide", -4, 23, 3, 17, 2);
    d("brass", 0, 20);
    l("leather", -4, 16, 3, 17, 2);
    d("gold", 1, 17);
  }
  p("oxide", -7, 24, -3, 26, 1, 26, 2, 25, -1, 22, -5, 21, -8, 18);
  p("cloak", -6, 24, -3, 26, 0, 25, -3, 24, -7, 22);
  if (back) {
    p("scarlet", -5, 25, 1, 26, 4, 23, 4, 17, 2, 10, -2, 8, -5, 10, capeEnd, 7, -6, 16);
    p("cloak", -4, 25, 1, 25, 2, 23, 0, 17, -3, 14, -1, 21);
    l("oxide", 1, 20, -2, 10);
    l("hem", -6, 11, -8, 8);
  }
  if (mail) {
    // Overlapping tassets and the flared pauldron change the mail silhouette.
    p("iron", 2, 17, 5, 18, 6, 15, 5, 10, 3, 9, 2, 12);
    l("steel", 3, 15, 5, 16);
    l("rim", 3, 12, 5, 13);
  }
  // Far gauntlet holds a compact shield or a wire-framed lamp.
  const farX = profile ? -4 : -6;
  p("soot", farX - 1, 21, farX + 2, 20, farX + 1, 16, farX - 1, 15, farX - 2, 16);
  if (gear.offhand === "shield") {
    a.at(farX - 1, 17, () => {
      p("soot", -3, 2, -1, 4, 2, 3, 3, 1, 2, -3, 0, -5, -3, -3, -4, 0);
      p("steel", -3, 1, -1, 3, 2, 2, 2, 0, 0, -3, -2, -2);
      p("iron", -2, 1, 0, 2, 1, 1, 0, -2, -2, -1);
      d("brass", 0, 0);
    });
  } else if (gear.offhand === "lantern") {
    l("brass", farX - 2, 16, farX - 3, 13);
    l("iron", farX - 3, 13, farX - 1, 13);
    p("soot", farX - 4, 12, farX, 12, farX, 8, farX - 2, 7, farX - 4, 8);
    l("brass", farX - 4, 12, farX, 12);
    l("gold", farX - 3, 9, farX - 2, 10);
    d("flame", farX - 2, 10);
  }
  helm(a, face);
  const wristX = strike ? 9 : recover ? 5 : 6,
    wristY = strike ? 19 : recover ? 24 : 16;
  p("soot", 1, 24, 4, 24, 6, 22, 5, 19, 3, 18, 1, 20);
  p(mail ? "rim" : "steel", 1, 23, 3, 25, 5, 24, 6, 22, 4, 22, 1, 21);
  if (mail) {
    p("steel", 2, 23, 3, 26, 5, 26, 7, 24, 7, 22, 5, 22);
    l("rim", 3, 25, 5, 26);
  }
  l(mail ? "silver" : "rim", 2, 24, 4, 24);
  l("hide", 4, 20, wristX - 1, wristY, 2);
  l("steel", wristX - 2, wristY + 1, wristX, wristY + 1, 2);
  weapon(a, gear.weapon, gear.rune, wristX, wristY, strike ? "strike" : recover ? "lift" : "idle");
  l("ink", wristX - 1, wristY, wristX, wristY);
  d("leather", wristX, wristY + 1);
}

function weapon(a, family, rune, x, y, pose) {
  const { p, l, d } = a;
  const angle = pose === "strike" ? -1.06 : pose === "lift" ? 0.54 : -0.27;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const pt = (u, v) => [Math.round(x + u * cos - v * sin), Math.round(y + u * sin + v * cos)];
  const ln = (c, u, v, endU, endV, width = 1) => l(c, ...pt(u, v), ...pt(endU, endV), width);
  const poly = (c, ...coords) => {
    const pts = [];
    for (let i = 0; i < coords.length; i += 2) pts.push(...pt(coords[i], coords[i + 1]));
    p(c, ...pts);
  };
  ln("soot", 0, -4, 0, 8, 2);
  ln("leather", 0, -4, 0, 8);
  ln("brass", 0, -4, 1, -4);
  if (family === "axe") {
    // The beard hooks down beneath the eye; the silver cutting edge stays visible without a rune.
    poly("iron", -2, 8, 0, 10, 2, 9, 4, 10, 6, 12, 6, 8, 5, 6, 3, 4, 2, 4, 3, 7, 1, 7, -1, 7);
    poly("steel", 0, 9, 2, 8, 5, 10, 5, 8, 3, 7, 2, 7, 0, 8);
    ln(rune || "silver", 3, 5, 5, 7);
    ln(rune || "rim", 5, 7, 6, 10);
    d("brass", ...pt(0, 8));
    if (rune) d(rune, ...pt(2, 8));
  } else if (family === "hammer") {
    poly("iron", -4, 7, -3, 10, 3, 10, 4, 9, 4, 6, 2, 6, 0, 7, -2, 6);
    ln("steel", -3, 9, 3, 9);
    ln(rune || "rim", 3, 7, 3, 9);
    d("brass", ...pt(0, 8));
  } else {
    poly("steel", -1, 3, 1, 3, 1, 11, 0, 14, -1, 11);
    ln(rune || "silver", 0, 4, 0, 12);
    ln("brass", -2, 2, 2, 2);
    d("gold", ...pt(0, 2));
  }
}

function deadMiner(a, face, pose, elite, bow) {
  const { p, l, d } = a;
  const walk = pose === "left" ? 1 : pose === "right" ? 2 : 0,
    strike = pose === "strike",
    aim = pose === "lift";
  boots(a, walk, false);
  p("hide", -3, 16, 2, 16, 4, 12, 2, 10, 0, 12, -2, 10, -4, 11);
  const jacket = bow ? "pine" : "oxide",
    lit = bow ? "moss" : "leather";
  p("soot", -5, 23, -2, 25, 2, 24, 4, 21, 3, 16, -1, 14, -4, 16);
  p(jacket, -5, 22, -2, 25, 2, 24, 2, 21, -2, 18, -4, 18);
  p(lit, -4, 23, -1, 24, 1, 24, -1, 22, -3, 21);
  l("leather", -4, 17, 3, 18);
  d("brass", 1, 18);
  if (bow) {
    l("hide", -5, 16, -3, 26, 2);
    l("brass", -4, 24, -3, 27);
    l("steel", -3, 27, -2, 29);
    l("skull", -4, 26, -4, 28);
  }
  if (face !== "back") {
    p("dead", -2, 23, 2, 23, 3, 21, 1, 17, -1, 18);
    l("soot", -2, 21, 1, 20);
    l("iron", -1, 19, 1, 18);
  }
  if (bow) {
    p("pine", -3, 26, -3, 30, 0, 32, 2, 31, 4, 29, 4, 27, 2, 25, -1, 24);
    p("moss", -3, 29, 0, 32, 2, 31, 3, 29, 0, 30);
    l("soot", -1, 25, -3, 23);
    if (face !== "back") {
      p("soot", 0, 29, 3, 29, 4, 27, 3, 25, 0, 26);
      l("dead", 1, 26, 3, 26);
      d("eye", 3, 28);
    }
  } else {
    helm(a, face, true, elite);
    l("hide", -4, 23, -6, 19, 2);
    d("brass", -5, 23);
  }
  if (elite) {
    p("brass", -6, 23, -4, 26, -1, 25, -1, 23, -5, 21);
    d("gold", -3, 25);
  }
  const gx = aim || strike ? 10 : 7,
    gy = aim || strike ? 21 : 16;
  // Exposed elbow and forearm separate the carried silhouette from the ribs.
  l("soot", 3, 22, 4, 18, 3);
  l("dead", 4, 20, 5, 17);
  l("hide", 4, 17, gx, gy, 2);
  d("skull", gx, gy);
  if (bow) {
    // Pale yew bends away from the pulled string at the centre. Both tips
    // extend beyond the shoulder, even in the relaxed, un-nocked stance.
    const bx = gx + 3,
      by = gy + 1;
    l("strap", bx - 5, by + 10, bx - 1, by + 7);
    l("leather", bx - 1, by + 7, bx + 2, by + 3, 2);
    l("leather", bx + 2, by + 3, bx + 2, by - 2, 2);
    l("strap", bx + 2, by - 2, bx + 1, by - 5);
    l("leather", bx + 1, by - 5, bx - 4, by - 10);
    l("steel", bx - 5, by + 9, bx - (aim ? 8 : 4), by);
    l("steel", bx - (aim ? 8 : 4), by, bx - 4, by - 9);
    l("brass", gx, gy, bx + 2, by);
    if (aim) {
      l("bone", bx - 8, by, bx + 4, by);
      d("rim", bx + 5, by);
    }
  } else {
    const ex = strike ? gx + 10 : gx + 6,
      ey = strike ? gy - 2 : gy + 8;
    l("hide", gx - 3, gy - 4, ex, ey, 2);
    l("strap", gx - 3, gy - 4, ex, ey);
    p(
      "steel",
      ex - 5,
      ey + 1,
      ex - 3,
      ey + 3,
      ex,
      ey + 3,
      ex + 3,
      ey + 2,
      ex + 6,
      ey - 1,
      ex + 3,
      ey,
      ex,
      ey + 1,
      ex - 3,
      ey + 1,
    );
    l("rim", ex - 3, ey + 3, ex, ey + 3);
    d("brass", ex, ey + 1);
    d("skull", gx, gy);
  }
}

function warden(a, face, pose) {
  const { p, l, d } = a,
    back = face === "back";
  const step = pose === "left" ? -1 : pose === "right" ? 1 : 0;
  a.at(-step, 0, () => {
    p("soot", -7, 16, -1, 16, -2, 9, -4, 5, -4, 2, -3, 1, -3, 0, -10, 0, -10, 2, -8, 4);
    p("iron", -8, 9, -4, 10, -4, 7, -6, 4, -8, 4);
    l("steel", -8, 8, -5, 9);
    l("hide", -9, 2, -6, 3);
  });
  a.at(step, 0, () => {
    p("soot", 0, 15, 7, 15, 9, 9, 7, 5, 6, 3, 9, 2, 10, 0, 2, 0, 2, 3, 3, 7);
    p("iron", 2, 10, 7, 11, 8, 8, 6, 5, 4, 5);
    l("steel", 3, 9, 7, 10);
    l("leather", 3, 3, 6, 4);
  });
  // A divided leather apron hangs past the knees of the battered iron harness.
  p("soot", -9, 23, -5, 28, 2, 28, 8, 24, 8, 18, 6, 15, 6, 10, 3, 9, 2, 13, 0, 7, -4, 5, -4, 9, -7, 8, -6, 15);
  p("oxide", -7, 18, 2, 18, 0, 13, -3, 9, -4, 7, -4, 11, -6, 10);
  p("plum", -4, 15, 0, 17, -1, 12, -4, 8);
  p("iron", 1, 17, 6, 18, 6, 14, 4, 10, 2, 11, 3, 14);
  l("leather", -7, 17, 5, 19, 2);
  l("brass", -1, 18, 1, 18);
  d("gold", 1, 19);
  p("iron", -8, 24, -4, 28, 2, 28, 7, 25, 7, 22, 4, 19, -1, 18, -7, 20);
  p("steel", -6, 25, -2, 27, 3, 26, 4, 25, 1, 24, -4, 23, -6, 22);
  p("soot", -5, 22, 0, 22, 6, 25, 7, 23, 3, 21, -3, 20);
  l("iron", -4, 21, 2, 23);
  if (back) p("soot", -7, 29, 1, 31, 7, 27, 7, 21, 4, 23, 3, 19, 1, 21, -1, 18, -3, 21, -6, 19);
  for (const side of [-1, 1]) {
    const [gx, gy] = chainHand(side, pose),
      sx = side < 0 ? -10 : 7;
    p("soot", sx - 3, 27, sx + 2, 26, gx + 2, gy + 3, gx, gy + 1, gx - 2, gy + 3, sx - 4, 23);
    l("iron", sx - 2, 24, gx - 2, gy + 3, 3);
    if (side > 0) {
      p("iron", 5, 25, 7, 28, 10, 27, 12, 24, 10, 22, 7, 22);
      l("steel", 6, 26, 9, 27);
      l("hide", 7, 23, 10, 24);
    }
    a.at(gx, gy, () => {
      p("soot", -2, 3, 1, 4, 3, 2, 3, 0, 1, -3, -1, -4, -3, -2, -3, 0);
      p("iron", -2, 1, 1, 2, 2, 1, 1, -2, -1, -3, -2, -1);
      l("brass", -3, 2, 1, 4, 2);
      d("gold", 1, 4);
      l("steel", -2, 0, 0, -1);
    });
  }
  // The lopsided shoulder is a stack of overlapping furnace door plates.
  // Its broken crown and long pelt counterbalance the low, forward-hung mask.
  p(
    "soot",
    -16,
    23,
    -14,
    28,
    -11,
    31,
    -9,
    33,
    -5,
    34,
    -1,
    33,
    1,
    30,
    -1,
    25,
    -4,
    24,
    -6,
    21,
    -8,
    22,
    -10,
    18,
    -11,
    21,
    -14,
    19,
    -13,
    22,
  );
  p("iron", -15, 25, -13, 28, -10, 31, -7, 33, -4, 34, 0, 32, -2, 28, -7, 25, -11, 24, -14, 22);
  p("steel", -13, 28, -10, 32, -7, 33, -4, 34, -1, 33, -4, 32, -9, 30, -12, 27);
  l("rim", -10, 32, -7, 33);
  p("iron", -16, 23, -14, 26, -10, 28, -4, 29, -4, 27, -8, 25, -12, 24, -15, 22);
  l("steel", -14, 26, -9, 28);
  d("brass", -11, 26);
  d("brass", -5, 28);
  const nx = face === "profile" ? 4 : 2;
  a.at(nx, -2, () => {
    p("soot", -4, 29, -3, 32, 0, 34, 3, 33, 5, 31, 5, 27, 4, 24, 2, 22, -1, 24, -3, 26);
    p("iron", -4, 29, -3, 32, 0, 34, 3, 33, 5, 31, 3, 30, -1, 29);
    p("steel", -2, 32, 0, 34, 3, 33, 1, 32, -2, 31);
    if (back) {
      p("iron", -3, 30, 3, 31, 4, 28, 2, 25, -1, 25, -3, 27);
      l("steel", -2, 29, 2, 30);
      return;
    }
    l("steel", -3, 29, 4, 31);
    l("ink", -2, 28, 3, 29, 2);
    if (face !== "profile") l("eye", -2, 28, -1, 28);
    l("frost", 2, 29, 4, 29);
    d("silver", 4, 29);
    p("steel", 0, 29, 1, 30, 2, 27, 0, 26);
    p("iron", -2, 26, 1, 25, 4, 27, 4, 25, 2, 23, 0, 24);
    l("steel", 2, 24, 3, 25);
    d("rim", 1, 27);
  });
}
export function chainHand(side, pose) {
  if (pose === "lift") return side < 0 ? [-13, 12] : [13, 23];
  if (pose === "strike") return side < 0 ? [-13, 13] : [16, 19];
  return side < 0 ? [-13, 13] : [9, 15];
}
export function actorArt(kind, face, pose, gear, elite) {
  const key = [kind, face, pose, gear.weapon, gear.armor, gear.offhand, gear.rune, elite].join("/");
  let rows = cache.get(key);
  if (!rows) {
    const a = painter();
    if (kind === "hero") warrior(a, face, pose, gear);
    else if (kind === "warden") warden(a, face, pose);
    else deadMiner(a, face, pose, elite, kind === "archer");
    rows = a.finish();
    cache.set(key, rows);
  }
  return rows;
}
