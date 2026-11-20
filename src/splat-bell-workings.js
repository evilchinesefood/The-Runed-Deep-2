// The foundry uses copper-green slate and soot-stained floor beds. Small marks
// of polished yellow brass belong to sounding equipment the player can follow.
export const bellBeds = {
  "bell-entry": [0x353c42, 0x5c6257, 0x39504f, 0x65786c],
  "bell-junction": [0x34383d, 0x635e51, 0x4e4d49, 0x75746a],
  "bell-gallery": [0x293d42, 0x58625c, 0x34514f, 0x657c74],
  "bell-foundry": [0x393235, 0x675448, 0x514446, 0x806955],
  "bell-crossing": [0x2e3738, 0x5d5d51, 0x434c4b, 0x687870],
  "bell-vestry": [0x32363b, 0x565a50, 0x3b4c49, 0x6b796b],
  "bell-belfry": [0x283436, 0x58574d, 0x39494b, 0x66796a],
  tunnel: [0x303b3b, 0x495755, 0x374a49, 0x65736a],
};
const C = {
  soot: 0x202932,
  umber: 0x4f403b,
  green: 0x416457,
  moss: 0x638572,
  verdigris: 0x89a28b,
  bronze: 0xa8784e,
  brass: 0xd5a765,
  yellow: 0xf1ce88,
  iron: 0x37424a,
  steel: 0x758081,
  strap: 0x65483e,
  red: 0xbb7143,
  black: 0x283037,
  dust: 0xc9b98f,
};
const diagonal = Math.SQRT1_2;
const tau = Math.PI * 2;
const floor = { layer: 0.45, soft: 0.14 };
const trim = { bias: 0.052, soft: 0.12 };

function fixture(brush, x, z, tools) {
  const pos = ([u, y, v]) => [x + (u + v) * diagonal, y, z + (v - u) * diagonal];
  return {
    pos,
    face(points, c, opts = {}, step = 0.045) {
      tools.brushFace(points.map(pos), c, (...m) => brush.splat(...m), opts, step);
    },
    bar(a, b, r, c, opts) {
      tools.beam(brush, ...pos(a), ...pos(b), r, c, opts);
    },
    dab(p, ru, ry, rv, c, opts = {}) {
      brush.splat(...pos(p), ru, ry, rv, c, { angle: Math.PI * 0.25, soft: 0.13, ...opts });
    },
    timber(a, b, r) {
      tools.timber(brush, pos(a), pos(b), r);
    },
    plinth(u, y, v, w, h, d, top, front, side) {
      const a = [u - w, y + h, v - d],
        b = [u + w, y + h, v - d],
        c = [u + w, y + h, v + d],
        e = [u - w, y + h, v + d];
      this.face([e, c, [u + w, y, v + d], [u - w, y, v + d]], front);
      this.face([c, b, [u + w, y, v - d], [u + w, y, v + d]], side);
      this.face([a, b, c, e], top);
    },
  };
}
function shadow(f, u, v, ru, rv) {
  f.dab([u, 0.018, v], ru, 0.022, rv, C.soot, { layer: 0.92, soft: 0.65, opacity: 0.58 });
}
function arc(f, u, y, v, r, a, b, width, c, opts) {
  const n = Math.ceil((Math.abs(b - a) * r) / 0.18);
  for (let i = 0; i < n; i++) {
    const p = a + ((b - a) * i) / n,
      q = a + ((b - a) * (i + 1)) / n;
    f.bar([u + r * Math.cos(p), y, v + r * Math.sin(p)], [u + r * Math.cos(q), y, v + r * Math.sin(q)], width, c, opts);
  }
}
function chain(f, a, b, n, wide = 0.074, colour = C.steel) {
  const d = b.map((x, i) => x - a[i]),
    span = Math.hypot(...d);
  if (span < 0.001) return;
  const axis = d.map((k) => k / span);
  const sideSpan = Math.hypot(axis[0], axis[1]);
  const side = sideSpan > 0.05 ? [-axis[1] / sideSpan, axis[0] / sideSpan, 0] : [1, 0, 0];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      p = a.map((x, j) => x + d[j] * t),
      half = (span / n) * 0.59,
      w = wide * (i % 2 ? 0.39 : 0.79);
    const at = (l, r) => p.map((x, j) => x + axis[j] * half * l + side[j] * w * r);
    const ends = [at(-1, 0), at(-0.48, 1), at(0.47, 1), at(1, 0), at(0.49, -1), at(-0.48, -1)];
    for (let k = 0; k < 6; k++)
      f.bar(
        ends[k],
        ends[(k + 1) % 6],
        k === 0 || k === 1 ? wide * 0.32 : wide * 0.44,
        k === 0 || k === 1 ? colour : C.iron,
        { bias: 0.085, soft: 0.09 },
      );
  }
}

// Profiled horizontal courses give the waist a hollow flare under a rounded
// crown. The two darkest sectors are patinated, and the rim is burnished.
const courses = [
  [0.0, 1.0],
  [0.065, 1.035],
  [0.14, 0.99],
  [0.22, 0.91],
  [0.29, 0.88],
  [0.49, 0.74],
  [0.73, 0.65],
  [1.03, 0.59],
  [1.21, 0.53],
  [1.28, 0.46],
  [1.33, 0.32],
];
function bellShell(f, u, base, v, scale, cracked = false) {
  const n = 14;
  const point = (ang, y, r) => [
    u + scale * r * Math.cos(ang),
    base + scale * (y - 0.075 * r * Math.sin(ang)),
    v + scale * r * Math.sin(ang),
  ];
  const tints = [
    0x567469, 0x527163, 0x486255, 0x4e5848, 0x756449, 0xa68256, 0xb78e60, 0xa58358, 0x876b4a, 0x675d4c, 0x465849,
    0x40594e, 0x556e5c, 0x658071,
  ];
  for (let j = 0; j < courses.length - 1; j++) {
    const [h, r] = courses[j],
      [hh, rr] = courses[j + 1];
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        b = ((i + 1) * tau) / n,
        middle = (a + b) / 2;
      const colour =
        j === 0
          ? Math.sin(middle) > 0.15
            ? C.bronze
            : C.umber
          : j === 2 || j === 8
            ? Math.cos(middle) < -0.2
              ? C.brass
              : 0x7d8160
            : tints[i];
      f.face([point(a, h, r), point(b, h, r), point(b, hh, rr), point(a, hh, rr)], colour, {}, 0.046);
    }
  }
  f.dab([u, base + 1.329 * scale, v], 0.34 * scale, 0.043 * scale, 0.32 * scale, C.bronze);
  for (const [h, r, col] of [
    [0.06, 1.04, C.brass],
    [0.21, 0.927, C.bronze],
    [1.03, 0.604, C.bronze],
  ]) {
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / n,
        b = ((i + 1) * tau) / n;
      f.bar(point(a, h, r), point(b, h, r), scale * 0.022, i > 3 ? col : 0x81907a, trim);
    }
  }
  if (!cracked) return;
  // A black lightning-shaped split through the warm front of the lip.
  const crack = [
    [1.93, 0, 1.04],
    [1.87, 0.22, 0.93],
    [2.04, 0.41, 0.82],
    [1.84, 0.56, 0.72],
    [1.88, 0.77, 0.668],
  ];
  for (let i = 1; i < crack.length; i++) {
    const a = point(...crack[i - 1]),
      b = point(...crack[i]);
    f.bar(a, b, scale * (0.045 - i * 0.005), C.soot, { bias: 0.11 });
    f.bar([a[0] - 0.025, a[1], a[2]], [b[0] - 0.026, b[1], b[2]], 0.01 * scale, C.brass, { bias: 0.12 });
  }
  // Runes are stamped at four different points on the near waist.
  for (let i = 0; i < 4; i++) {
    const a = 0.39 + i * 0.69;
    f.bar(point(a, 0.79, 0.663), point(a, 0.945, 0.632), 0.013 * scale, C.brass, trim);
    f.bar(point(a, 0.84, 0.662), point(a + 0.13, 0.92, 0.634), 0.013 * scale, C.brass, trim);
  }
}
function mouldRing(f, u, y, v, r) {
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9,
      b = ((i + 1) * tau) / 9 - 0.025,
      surf = (a + b) / 2;
    const p = (t, k, h) => [u + r * k * Math.cos(t), y + h * r, v + r * k * Math.sin(t)];
    f.face([p(a, 1, 0), p(b, 1, 0), p(b, 0.85, 0.29), p(a, 0.85, 0.29)], i % 3 === 1 ? 0x796552 : 0x625b50);
    f.face([p(a, 0.85, 0.29), p(b, 0.85, 0.29), p(b, 0.57, 0.29), p(a, 0.57, 0.29)], i % 3 === 0 ? 0xafa081 : 0x95856c);
    if (Math.sin(surf) < 0) f.face([p(a, 0.57, 0.29), p(b, 0.57, 0.29), p(b, 0.54, 0), p(a, 0.54, 0)], 0x534a40);
  }
}
function castingKiln(f) {
  shadow(f, 0, 0, 1.05, 0.68);
  f.plinth(0, 0.03, -0.08, 0.65, 0.24, 0.44, 0x78695c, 0x453d3a, 0x3d3d40);
  const keystone = [
    [-0.68, 0.2, 0.3],
    [-0.63, 0.84, 0.3],
    [-0.43, 1.13, 0.3],
    [0.39, 1.16, 0.3],
    [0.65, 0.85, 0.3],
    [0.68, 0.2, 0.3],
  ];
  f.face(keystone, 0x765e4c);
  f.face(
    [
      [-0.59, 0.85, 0.27],
      [-0.42, 1.13, 0.27],
      [0.4, 1.16, 0.27],
      [0.62, 0.87, 0.27],
      [0.48, 1.19, -0.22],
      [-0.32, 1.22, -0.21],
    ],
    0x847361,
  );
  f.face(
    [
      [-0.46, 0.25, 0.327],
      [-0.44, 0.65, 0.327],
      [-0.28, 0.85, 0.327],
      [0.21, 0.85, 0.327],
      [0.39, 0.665, 0.327],
      [0.42, 0.25, 0.327],
    ],
    C.soot,
    trim,
  );
  f.face(
    [
      [-0.39, 0.26, 0.35],
      [-0.27, 0.44, 0.34],
      [-0.14, 0.39, 0.34],
      [-0.05, 0.51, 0.33],
      [0.06, 0.38, 0.35],
      [0.21, 0.43, 0.35],
      [0.34, 0.26, 0.35],
    ],
    0xb25a3d,
    trim,
  );
  for (const u of [-0.32, -0.16, 0.04, 0.23]) f.dab([u, 0.286, 0.36], 0.1, 0.033, 0.064, C.brass, trim);
  f.plinth(-0.12, 1.15, -0.11, 0.245, 0.44, 0.212, 0x897762, 0x625449, 0x544940);
  f.dab([-0.12, 1.596, -0.11], 0.202, 0.027, 0.17, C.soot);
  mouldRing(f, 0.65, 0.03, 0.4, 0.39);
}
function chimeRack(f, variant) {
  shadow(f, 0, -0.06, 1.05, 0.38);
  for (const u of [-0.77, 0.77]) {
    f.plinth(u, 0.018, -0.15, 0.16, 0.19, 0.17, 0x847d69, 0x544f4a, C.iron);
    f.timber([u, 0.18, -0.16], [u, 1.79, -0.16], 0.084);
    f.bar([u, 1.48, -0.16], [u * 0.53, 1.8, -0.16], 0.061, C.iron);
  }
  f.timber([-0.94, 1.81, -0.16], [0.94, 1.81, -0.16], 0.097);
  for (const [i, u] of [-0.47, -0.02, 0.43].entries()) {
    const bottom = 0.6 + i * 0.135 + (variant % 2) * 0.07;
    f.bar([u, 1.79, -0.14], [u, 1.5, -0.1], 0.02, C.steel);
    const w = 0.121 + i * 0.006,
      plaque = [
        [u - w * 0.6, 1.51, -0.09],
        [u + w * 0.55, 1.51, -0.09],
        [u + w, 1.38, -0.09],
        [u + w, bottom + 0.09, -0.08],
        [u + 0.02, bottom, -0.08],
        [u - w, bottom + 0.06, -0.08],
        [u - w, 1.38, -0.09],
      ];
    f.face(plaque, [C.verdigris, C.bronze, C.green][i]);
    f.bar([u - w, bottom + 0.1, -0.07], [u + 0.01, bottom + 0.043, -0.06], 0.021, C.brass, trim);
    f.dab([u, 1.43, -0.06], 0.035, 0.043, 0.023, C.soot, trim);
  }
  f.timber([0.65, 0.03, 0.24], [0.79, 0.6, -0.14], 0.075);
}
function vestry(f) {
  shadow(f, 0, 0, 0.86, 0.51);
  f.plinth(0, 0.03, 0, 0.72, 0.31, 0.36, 0x78786b, 0x4e5350, 0x414b49);
  f.plinth(0, 0.34, 0, 0.75, 0.07, 0.39, 0x92917b, 0x5b6056, C.green);
  f.face(
    [
      [-0.46, 0.41, -0.05],
      [-0.41, 1.31, -0.12],
      [-0.12, 1.55, -0.15],
      [0.3, 1.37, -0.13],
      [0.4, 0.41, -0.05],
    ],
    C.green,
  );
  f.bar([-0.29, 0.62, -0.03], [0.22, 1.29, -0.08], 0.022, C.brass, trim);
  f.bar([0.16, 0.72, -0.03], [-0.14, 1.19, -0.065], 0.018, C.verdigris, trim);
  for (const [u, h] of [
    [-0.43, 0.1],
    [-0.24, 0.17],
    [0.38, 0.26],
    [0.52, 0.09],
  ]) {
    f.dab([u, 0.41 + h * 0.5, 0.2], 0.051, h * 0.61, 0.052, 0xbeb093);
    f.dab([u, 0.436 + h, 0.2], 0.029, 0.056, 0.024, 0xffdb8b, trim);
  }
}
export function paintBellLandmark(brush, kind, x, z, tools, variant) {
  const f = fixture(brush, x, z, tools);
  if (kind === "bell-entry" || kind === "bell-junction") chimeRack(f, variant);
  else if (kind === "bell-foundry") castingKiln(f);
  else if (kind === "bell-vestry") vestry(f);
  else if (kind === "bell-gallery") {
    shadow(f, 0, 0, 0.97, 0.5);
    mouldRing(f, -0.19, 0.05, 0.08, 0.65);
    bellShell(f, 0.59, 0.05, -0.24, 0.41);
    f.bar([-0.86, 0.14, 0.43], [-0.51, 1.16, -0.15], 0.035, C.bronze);
  } else if (kind === "bell-crossing") {
    shadow(f, 0, 0, 0.8, 0.55);
    f.timber([-0.62, 0.14, -0.22], [0.62, 0.12, -0.16], 0.15);
    mouldRing(f, 0.13, 0.07, 0.12, 0.58);
    f.bar([-0.53, 0.08, 0.02], [-0.34, 0.93, -0.13], 0.07, C.iron);
    f.dab([-0.33, 0.95, -0.13], 0.14, 0.2, 0.12, C.bronze);
  }
}

export function paintBellFloor(plan, well, brush, rng, tools) {
  const { room, kind } = plan;
  const x = kind === "bell-belfry" ? well.x : room.cx,
    z = kind === "bell-belfry" ? well.z : room.cy;
  const f = fixture(brush, x, z, tools);
  if (kind === "bell-belfry") {
    // The binding dais is a worn permanent seal, well behind the combat floor.
    f.dab([0, 0.025, 0], 1.61, 0.021, 1.27, 0x333c3a, { layer: 0.28 });
    for (let i = 0; i < 12; i++)
      arc(
        f,
        0,
        0.038,
        0,
        1.33,
        (i * tau) / 12 + 0.02,
        ((i + 1) * tau) / 12 - 0.09,
        0.022,
        i % 3 === 0 ? C.bronze : 0x756f58,
        floor,
      );
    return;
  }
  // Long courses of hand-set brick cut across the old shale. Keep uneven
  // ends and missing stones so the setting doesn't expose the combat grid.
  const kiln = kind === "bell-foundry",
    brick = kiln ? 0x85614c : 0x737665;
  for (let row = 0; row < 4; row++) {
    const v = (row - 1.5) * 0.35;
    for (let i = 0; i < 4; i++) {
      if (rng() < 0.24) continue;
      const u = (i - 1.5) * 0.78 + (row % 2) * 0.33,
        w = 0.29 + rng() * 0.12;
      f.face(
        [
          [u - w, 0.025, v - 0.14],
          [u + w - 0.1, 0.025, v - 0.16],
          [u + w, 0.025, v - 0.05],
          [u + w - 0.03, 0.025, v + 0.13],
          [u - w + 0.07, 0.025, v + 0.15],
        ],
        tools.mix(brick, 0x353f41, rng() * 0.43),
        { layer: 0.25 },
        0.072,
      );
      if (i === row) f.bar([u - w + 0.11, 0.036, v - 0.13], [u + w * 0.42, 0.036, v - 0.14], 0.012, 0x818271, floor);
    }
  }
}

export function paintGreatBell(brush, well, released, tools) {
  const f = fixture(brush, well.x, well.z, tools);
  shadow(f, 0, 0.03, 1.46, 0.7);
  for (const s of [-1, 1]) {
    const u = s * 1.18;
    f.plinth(u, 0.025, -0.14, 0.24, 0.26, 0.29, 0x858675, 0x565c53, 0x3c4d49);
    f.plinth(u, 0.28, -0.16, 0.15, 0.15, 0.19, 0x6c7870, C.iron, C.soot);
    f.timber([u, 0.39, -0.18], [u * 0.91, 2.94, -0.18], 0.132);
    f.timber([u + s * 0.23, 0.22, 0.21], [u * 0.92, 2.26, -0.2], 0.077);
    f.bar([u * 0.98, 0.86, -0.12], [u * 0.96, 0.98, -0.12], 0.125, C.iron);
    f.bar([u * 0.92, 2.58, -0.13], [u * 0.92, 2.71, -0.13], 0.125, C.iron);
    f.timber([u * 0.9, 2.42, -0.17], [u * 0.58, 2.97, -0.16], 0.074);
    f.dab([u * 0.92, 2.64, -0.013], 0.036, 0.036, 0.022, C.brass, trim);
  }
  f.plinth(0, 2.88, -0.16, 1.45, 0.21, 0.17, 0x997756, 0x78604b, 0x4d483d);
  for (const u of [-1.11, 1.11, -0.41, 0.41]) {
    f.plinth(u, 2.872, -0.16, 0.061, 0.232, 0.18, 0x8e8a70, C.iron, C.soot);
    f.dab([u, 2.97, 0.036], 0.035, 0.035, 0.019, C.brass, trim);
  }
  chain(f, [-0.33, 2.89, -0.09], [-0.27, 2.33, -0.02], 4, 0.076);
  chain(f, [0.33, 2.89, -0.09], [0.27, 2.33, -0.02], 4, 0.076);
  // The clapper stays visible below the flared skirt, especially once freed.
  const swing = released * 0.25;
  f.bar([0.04, 0.86, 0.02], [swing, 0.19, 0.36], 0.058, C.iron);
  f.dab([swing, 0.18, 0.36], 0.15, 0.175, 0.14, C.bronze);
  f.dab([swing - 0.052, 0.19, 0.45], 0.044, 0.069, 0.029, C.brass, trim);
  bellShell(f, 0, 0.685, -0.1, 1.13, true);
  f.plinth(0, 2.18, -0.1, 0.43, 0.13, 0.18, C.brass, C.bronze, C.green);
  for (const s of [-1, 1]) {
    const a = [s * 1.14, 1.96, -0.09];
    if (released < 0.98) {
      const mid = [s * (0.67 + 0.39 * released), 1.57 - 0.67 * released, 0.62 - 0.31 * released];
      const lock = [s * (0.045 + 0.98 * released), 1.25 - 0.83 * released, 1.03 - 0.53 * released];
      const tip = [-s * (0.56 - 1.5 * released), 0.85 - 0.71 * released, 1.01 - 0.45 * released];
      chain(f, a, mid, 5, 0.075, C.verdigris);
      chain(f, mid, lock, 5, 0.075, C.verdigris);
      chain(f, lock, tip, 4, 0.075, C.verdigris);
    } else {
      chain(f, a, [s * 1.2, 1.16, 0.02], 6, 0.067);
      chain(f, [s * 1.07, 0.1, 0.31], [s * 0.69, 0.085, 0.66], 5, 0.06);
    }
  }
  if (released < 0.1) {
    f.dab([0.035, 1.23, 1.044], 0.113, 0.112, 0.055, C.umber, trim);
    f.dab([0.035, 1.239, 1.1], 0.07, 0.068, 0.032, C.brass, trim);
  }
}

// The Keeper can walk behind the bell from any side. Compare the projected
// actor and yoke before lowering the yoke's paint layer for that frame.
export function bellOverlapsActor(well, actor, halfWidth, height) {
  if (!actor) return false;
  const dx = actor.x - well.x,
    dz = (actor.z ?? actor.y) - well.z;
  const across = (dx - dz) * diagonal,
    foot = -(dx + dz) * diagonal * 0.559193;
  return Math.abs(across) < 1.53 + halfWidth && foot < 2.77 && foot + height > -0.44;
}

export function bellBrazier(well) {
  return { x: well.x - 1.03 * diagonal + 0.42 * diagonal, z: well.z + 1.03 * diagonal + 0.42 * diagonal, y: 0.61 };
}
export function paintBellPull(brush, device, well, tools) {
  const f = fixture(brush, device.x, device.y, tools);
  shadow(f, -0.1, -0.04, 0.34, 0.25);
  f.plinth(-0.16, 0.02, -0.14, 0.21, 0.19, 0.18, 0x837e6b, C.umber, C.soot);
  f.bar([-0.14, 0.19, -0.15], [-0.1, 0.86, -0.14], 0.035, C.iron);
  f.bar([-0.27, 0.84, -0.15], [0.06, 0.84, -0.14], 0.034, C.steel);
  chain(f, [0.028, 0.81, -0.14], [0.08, 0.47, 0.02], 3, 0.063);
  f.dab([0.073, 0.42, 0.035], 0.083, 0.1, 0.052, device.active ? C.green : C.brass, trim);
  if (!well) return;
  const lamp = bellBrazier(well),
    ix = lamp.x,
    iz = lamp.z;
  brush.splat(ix, 0.28, iz, 0.17, 0.26, 0.16, C.iron, { soft: 0.13 });
  brush.splat(ix, 0.5, iz, 0.205, 0.09, 0.18, C.bronze, { soft: 0.13 });
  brush.splat(ix, 0.59, iz, 0.12, 0.095, 0.105, 0xde9f52, { soft: 0.15 });
  brush.splat(ix + 0.015, 0.63, iz, 0.067, 0.092, 0.061, 0xffdb88, { soft: 0.22 });
}
