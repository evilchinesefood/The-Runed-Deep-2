// Local coordinates start at the floor beneath each landmark. The decorated
// faces look toward +x/+z, the open side of the fixed isometric camera.
const hard = { soft: 0.1 };
const rim = { soft: 0.1, bias: 0.016 };
const puddle = { layer: 0.84, soft: 0.15 };
const reflection = { layer: 0.87, soft: 0.18 };

function roomBrush(brush, x, z, helpers) {
  const { P, beam, timber, brushFace, feet, boxFaces, mix } = helpers;
  const pt = ([u, y, v]) => [x + u, y, z + v];
  const put = (...mark) => brush.splat(...mark);
  return {
    P,
    mix,
    face(color, outline, step = 0.058, bias = 0) {
      brushFace(outline.map(pt), color, put, { bias }, step);
    },
    bar(a, b, r, color, options = hard) {
      beam(brush, ...pt(a), ...pt(b), r, color, options);
    },
    wood(a, b, r) {
      timber(brush, pt(a), pt(b), r);
    },
    dab(u, y, v, rx, ry, rz, color, options = hard) {
      brush.splat(x + u, y, z + v, rx, ry, rz, color, options);
    },
    box(u, y, v, w, d, h, top, front, side) {
      boxFaces(brush, x + u, y, z + v, w, d, h, top, front, side);
    },
    shadow(u, v, w, d) {
      feet(brush, x + u, z + v, w, d);
    },
  };
}

// The ends of the logs are actual flat cut faces. Their heartwood remains
// visible where the stacked cylinders would otherwise merge into one roll.
function sawnLog(b, start, end, y, z, r, fresh) {
  const { P } = b;
  const section = [
    [0, 1],
    [0.7, 0.7],
    [1, 0],
    [0.7, -0.7],
    [0, -1],
    [-0.7, -0.7],
    [-1, 0],
    [-0.7, 0.7],
  ];
  const cap = (u, n) => [u, y + section[n][1] * r, z + section[n][0] * r];
  b.face(P.timberBlack, [cap(start, 2), cap(end, 2), cap(end, 4), cap(start, 4)]);
  b.face(P.timber, [cap(start, 1), cap(end, 1), cap(end, 3), cap(start, 3)]);
  b.face(b.mix(P.timber, P.woodLight, 0.43), [cap(start, 7), cap(end, 7), cap(end, 1), cap(start, 1)]);
  b.bar(
    [start + 0.07, y + r * 0.48, z + r * 0.83],
    [end - 0.06, y + r * 0.48, z + r * 0.83],
    0.014,
    b.mix(P.timber, P.timberBlack, 0.38),
    { ...rim, bias: 0.05 },
  );
  b.face(
    fresh ? P.cutWood : P.woodLight,
    section.map((_, n) => cap(end + 0.005, n)),
    0.043,
    0.009,
  );
  b.dab(end + 0.016, y - 0.008, z + 0.008, 0.012, r * 0.6, r * 0.55, b.mix(P.woodLight, P.timber, 0.44), rim);
  b.dab(end + 0.019, y - 0.008, z + 0.012, 0.012, r * 0.34, r * 0.36, fresh ? P.cutWood : P.woodLight, rim);
  if (fresh) b.bar([end + 0.021, y + 0.015, z + 0.014], [end + 0.022, y + 0.06, z + r * 0.7], 0.016, P.timber, rim);
}
function timberStore(b, variant) {
  const { P } = b;
  b.shadow(-0.03, -0.12, 0.87, 0.6);
  // Skids lift the pile out of the damp. The last upper log is shorter.
  for (const u of [-0.51, 0.33]) b.wood([u, 0.1, -0.61], [u, 0.1, 0.22], 0.09);
  const logEnd = 0.43 + (variant ? 0.06 : 0);
  sawnLog(b, -0.72, logEnd, 0.275, -0.38, 0.158, true);
  sawnLog(b, -0.69, logEnd + 0.1, 0.275, -0.105, 0.16, false);
  sawnLog(b, -0.7, logEnd - 0.02, 0.275, 0.17, 0.153, true);
  sawnLog(b, -0.65, logEnd + 0.02, 0.53, -0.245, 0.153, false);
  sawnLog(b, -0.72, logEnd + 0.12, 0.53, 0.03, 0.155, true);
  sawnLog(b, -0.65, logEnd - 0.05, 0.776, -0.115, 0.15, true);
  // An empty X-ended buck gives the timber store a second, open silhouette.
  for (const u of [-0.48, 0.28]) {
    b.wood([u, 0.04, 0.33], [u, 0.57, 0.74], 0.056);
    b.wood([u, 0.04, 0.76], [u, 0.57, 0.32], 0.06);
    b.dab(u + 0.017, 0.32, 0.55, 0.037, 0.037, 0.031, P.iron);
  }
  b.wood([-0.56, 0.29, 0.54], [0.36, 0.29, 0.54], 0.05);
}

function sump(b, variant) {
  const { P } = b;
  b.dab(0.04, 0.018, 0.07, 0.84, 0.014, 0.72, b.mix(P.pool, P.crevice, 0.28), puddle);
  b.dab(0.17, 0.022, 0.19, 0.61, 0.011, 0.44, b.mix(P.pool, P.wet, 0.17), puddle);
  // Masonry at the wall carries a pitched, open flume. The cooler strip is
  // deliberately inside the channel, with a broken falling sheet at its lip.
  const x1 = -0.53,
    x2 = 0.16,
    z = -0.27,
    w = 0.15,
    y1 = 0.88,
    y2 = 0.47;
  b.shadow(-0.45, -0.31, 0.42, 0.37);
  b.box(-0.52, 0.025, -0.32, 0.23, 0.25, 0.87, P.shale, P.rock, P.crevice);
  b.face(P.ridge, [
    [-0.75, 0.72, -0.07],
    [-0.3, 0.7, -0.07],
    [-0.3, 0.89, -0.07],
    [-0.75, 0.93, -0.07],
  ]);
  b.bar([-0.7, 0.45, -0.062], [-0.4, 0.43, -0.062], 0.021, P.ink);
  b.box(-0.52, 0.88, -0.32, 0.26, 0.27, 0.08, P.ridge, P.shale, P.rock);
  b.dab(-0.275, 0.773, z, 0.035, 0.108, 0.145, P.ink, { ...rim, bias: 0.06 });
  b.bar([-0.29, 0.862, z - 0.13], [-0.29, 0.862, z + 0.13], 0.034, P.steel, rim);
  b.face(P.iron, [
    [x1, y1, z - w],
    [x2, y2, z - w],
    [x2, y2, z + w],
    [x1, y1, z + w],
  ]);
  b.face(b.mix(P.timber, P.iron, 0.36), [
    [x1, y1 + 0.095, z + w],
    [x2, y2 + 0.08, z + w],
    [x2, y2 - 0.065, z + w],
    [x1, y1 - 0.1, z + w],
  ]);
  b.bar([x1, y1 + 0.05, z - w], [x2, y2 + 0.045, z - w], 0.047, P.iron);
  b.bar([x1, y1 + 0.1, z + w], [x2, y2 + 0.085, z + w], 0.031, P.woodLight, rim);
  const water = { ...rim, bias: 0.07 };
  b.face(
    b.mix(P.pool, P.wet, 0.36),
    [
      [x1, y1 + 0.03, z - w * 0.63],
      [x2, y2 + 0.03, z - w * 0.63],
      [x2, y2 + 0.03, z + w * 0.63],
      [x1, y1 + 0.03, z + w * 0.63],
    ],
    0.033,
    0.075,
  );
  b.bar([x1 + 0.22, y1 - 0.07, z - 0.045], [x2 + 0.018, y2 + 0.044, z - 0.03], 0.023, P.wet, water);
  b.bar([x2 + 0.02, y2 + 0.01, z], [x2 + 0.12, 0.24, z + 0.015], 0.036, b.mix(P.wet, P.pool, 0.2));
  b.dab(x2 + 0.125, 0.166, z + 0.018, 0.033, 0.053, 0.026, P.wet);
  b.dab(x2 + 0.14, 0.055, z + 0.02, 0.17, 0.01, 0.076, b.mix(P.wet, P.pool, 0.29), reflection);
  b.dab(x2 + 0.135, 0.057, z + 0.02, 0.1, 0.012, 0.044, P.pool, reflection);
  // An iron drain plate sits flush with the sump, distinct from bridge planks.
  const gx = 0.31,
    gz = 0.36;
  b.box(gx, 0.005, gz, 0.34, 0.23, 0.046, P.ink, P.crevice, P.crevice);
  for (const u of [-0.29, -0.15, 0, 0.15, 0.29])
    b.bar([gx + u, 0.059, gz - 0.21], [gx + u, 0.059, gz + 0.21], 0.034, b.mix(P.steel, P.iron, 0.36));
  b.bar([gx - 0.37, 0.06, gz + 0.22], [gx + 0.37, 0.06, gz + 0.22], 0.035, P.iron);
  b.bar([gx - 0.37, 0.06, gz - 0.22], [gx + 0.37, 0.06, gz - 0.22], 0.034, P.steel);
  const off = variant ? -0.12 : 0;
  b.dab(-0.3 + off, 0.036, 0.39, 0.15, 0.012, 0.019, P.wet, reflection);
}

function stone(b, x, z, w, d, h, vein = false) {
  const { P } = b;
  // Six outline points define the break across the top. The front plane is
  // shared with the mineral ribbon, so the exposed ore follows the stone.
  const a = [x - w * 0.92, 0.025, z + d * 0.84],
    c = [x + w * 0.78, 0.025, z + d * 0.86],
    e = [x + w, 0.025, z - d * 0.72];
  const A = [x - w * 0.69, h * 0.65, z + d * 0.57],
    C = [x + w * 0.53, h * 0.79, z + d * 0.43],
    E = [x + w * 0.91, h * 0.62, z - d * 0.64];
  const highLeft = [x - w * 0.49, h * 0.96, z - d * 0.35],
    highRight = [x + w * 0.29, h, z - d * 0.57],
    left = [x - w * 0.91, h * 0.79, z - d * 0.24];
  b.face(P.rock, [a, c, C, A]);
  b.face(b.mix(P.rock, P.violet, 0.42), [c, e, E, C]);
  b.face(b.mix(P.shale, P.ridge, 0.63), [A, C, highRight, highLeft, left]);
  b.face(b.mix(P.shale, P.violet, 0.36), [C, E, highRight]);
  if (!vein) return;
  const onFront = (u, v) => {
    const base = a.map((n, i) => n + (c[i] - n) * u),
      top = A.map((n, i) => n + (C[i] - n) * u);
    return base.map((n, i) => n + (top[i] - n) * v + (i === 2 ? 0.014 : 0));
  };
  const patina = b.mix(P.moss, P.turquoise, 0.32),
    dark = b.mix(P.rock, P.turquoise, 0.36),
    copper = b.mix(P.copper, P.oxide, 0.43);
  const seam = [
    [0.01, 0.19, 0.105],
    [0.24, 0.42, 0.13],
    [0.48, 0.39, 0.105],
    [0.75, 0.71, 0.14],
    [0.98, 0.85, 0.14],
  ];
  const exposed = { soft: 0.1, bias: 0.21 };
  for (let i = 1; i < seam.length; i++) {
    const [u, v, r] = seam[i - 1],
      [U, V, R] = seam[i];
    b.face(
      i === 2 ? copper : dark,
      [onFront(u, v - r), onFront(U, V - R), onFront(U, V + R), onFront(u, v + r)],
      0.036,
      0.21,
    );
    b.bar(
      onFront(u, v + r * 0.3),
      onFront(U, V + R * 0.4),
      i === 2 ? 0.026 : 0.031,
      i === 2 ? copper : patina,
      exposed,
    );
  }
  // The copper-bearing bed wraps around the broken corner into the cooler
  // side plane. This keeps the exposed face distinct from ordinary shale.
  const onSide = (u, v) => {
    const base = c.map((n, i) => n + (e[i] - n) * u),
      top = C.map((n, i) => n + (E[i] - n) * u);
    return base.map((n, i) => n + (top[i] - n) * v + (i === 0 ? 0.012 : 0));
  };
  b.face(
    b.mix(P.copper, P.oxide, 0.52),
    [onSide(0, 0.71), onSide(0.46, 0.5), onSide(0.81, 0.56), onSide(0.86, 0.66), onSide(0.48, 0.67), onSide(0, 0.91)],
    0.041,
    0.18,
  );
  b.bar(onSide(0.5, 0.61), onSide(0.82, 0.62), 0.021, patina, exposed);
  b.bar(onFront(0.48, 0.39), onFront(0.63, 0.2), 0.028, copper, exposed);
  b.bar(onFront(0.63, 0.2), onFront(0.7, 0.17), 0.018, patina, exposed);
  b.face(
    patina,
    [onFront(0.88, 0.99), C, [x + w * 0.43, h * 0.83, z + d * 0.19], [x + w * 0.34, h * 0.82, z + d * 0.17]],
    0.032,
    0.12,
  );
}
function oreFace(b, variant) {
  const { P } = b;
  b.shadow(0.005, -0.02, 0.8, 0.58);
  stone(b, -0.23, -0.17, 0.52, 0.36, 1.08, true);
  stone(b, 0.43, -0.31, 0.28, 0.29, 0.56 + variant * 0.09, true);
  stone(b, 0.2, 0.32, 0.32, 0.24, 0.28, false);
  stone(b, -0.32, 0.44, 0.16, 0.13, 0.16, false);
  b.dab(0.13, 0.248, 0.34, 0.097, 0.014, 0.053, b.mix(P.moss, P.turquoise, 0.21), rim);
}

function hopper(b, variant) {
  const { P } = b;
  const x = -0.14,
    z = -0.19,
    top = 1.19,
    base = 0.53,
    wx = 0.53,
    wz = 0.39;
  b.shadow(0, 0, 0.8, 0.61);
  for (const u of [-0.36, 0.36])
    for (const v of [-0.24, 0.24]) {
      b.wood([x + u * 1.18, 0.035, z + v * 1.22], [x + u, top - 0.1, z + v], 0.065);
    }
  b.bar([x - 0.38, 0.17, z + 0.27], [x + 0.36, 0.64, z + 0.26], 0.05, P.iron);
  b.bar([x + 0.37, 0.16, z + 0.26], [x + 0.36, 0.63, z - 0.24], 0.045, P.iron);
  const corner = (u, v) => [x + u * wx, top, z + v * wz];
  const bottom = (u, v) => [x + 0.095 + u * 0.16, base, z + 0.06 + v * 0.14];
  const a = corner(-1, -1),
    c = corner(1, -1),
    e = corner(1, 1),
    g = corner(-1, 1);
  // The sloped front cheeks and dark open throat make the silhouette read
  // above the receiving pan, even when no cart is parked here.
  b.face(P.iron, [g, e, bottom(1, 1), bottom(-1, 1)]);
  b.face(b.mix(P.iron, P.rust, 0.29), [e, c, bottom(1, -1), bottom(1, 1)]);
  const throat = (u, v) => [x + 0.06 + u * 0.17, top - 0.19, z + 0.05 + v * 0.13];
  b.face(P.crevice, [throat(-1, -1), throat(1, -1), throat(1, 1), throat(-1, 1)]);
  b.face(P.shale, [a, c, throat(1, -1), throat(-1, -1)]);
  b.face(P.rock, [a, g, throat(-1, 1), throat(-1, -1)]);
  b.face(P.ink, [c, e, throat(1, 1), throat(1, -1)]);
  b.face(P.crevice, [e, g, throat(-1, 1), throat(1, 1)]);
  for (const [lo, hi] of [
    [a, c],
    [c, e],
    [e, g],
    [g, a],
  ])
    b.bar(lo, hi, 0.054, P.steel, rim);
  b.bar(
    [g[0] + 0.12, g[1] - 0.04, g[2]],
    [bottom(-1, 1)[0] + 0.035, base + 0.02, bottom(-1, 1)[2]],
    0.035,
    P.rust,
    rim,
  );
  b.box(x + 0.095, 0.4, z + 0.057, 0.161, 0.149, 0.16, P.steel, P.iron, P.crevice);
  b.bar([x - 0.1, 0.47, z + 0.22], [x + 0.33, 0.47, z + 0.22], 0.034, P.rust);
  b.bar([x + 0.3, 0.57, z + 0.21], [x + 0.52, 0.72, z + 0.3], 0.028, P.steel, rim);
  b.bar([x + 0.49, 0.7, z + 0.27], [x + 0.58, 0.75, z + 0.34], 0.043, P.timber);
  b.dab(x + 0.49, 0.87, z + 0.34, 0.04, 0.04, 0.028, P.silver);
  b.dab(x - 0.41, 1.1, z + 0.37, 0.041, 0.041, 0.026, P.steel);
  // Empty skids frame a squat iron ore pan under the lower slide.
  const px = 0.35,
    pz = 0.38;
  b.shadow(px, pz, 0.46, 0.3);
  b.box(px, 0.055, pz, 0.31, 0.215, 0.115, P.ink, P.timber, P.timberBlack);
  b.bar([px - 0.33, 0.19, pz + 0.22], [px + 0.33, 0.19, pz + 0.22], 0.031, P.steel);
  b.bar([px + 0.32, 0.19, pz - 0.21], [px + 0.32, 0.19, pz + 0.22], 0.03, P.iron);
  stone(b, px + 0.01, pz, 0.19, 0.14, variant ? 0.32 : 0.26, false);
}
function crib(b, variant) {
  const { P } = b;
  b.shadow(-0.02, -0.02, 0.87, 0.6);
  // A still-braced stump and a broken cap strike opposing diagonals. Two
  // exposed pale splinters are the only clean timber in the blocked cut.
  b.wood([0.42, 0.03, -0.4], [0.33, 1.1, -0.35], 0.138);
  b.wood([0.66, 0.045, 0.15], [0.54, 0.32, -0.04], 0.092);
  b.bar([0.53, 0.32, -0.04], [0.47, 0.43, -0.08], 0.038, P.cutWood, rim);
  b.wood([-0.57, 0.03, -0.27], [-0.49, 0.4, -0.25], 0.122);
  b.wood([-0.68, 0.13, 0.29], [-0.35, 0.29, 0.12], 0.142);
  b.wood([-0.17, 0.47, 0.06], [0.33, 0.93, -0.32], 0.143);
  b.bar([-0.19, 0.47, 0.06], [-0.33, 0.37, 0.09], 0.056, P.cutWood, rim);
  b.bar([-0.19, 0.46, 0.1], [-0.27, 0.35, 0.15], 0.027, P.woodLight, rim);
  b.wood([-0.46, 0.08, 0.29], [0.24, 0.11, 0.5], 0.063);
  b.bar([0.32, 0.92, -0.32], [0.45, 1.015, -0.33], 0.044, P.cutWood, rim);
  b.bar([0.35, 1.08, -0.33], [0.33, 1.24, -0.35], 0.04, P.woodLight);
  b.bar([-0.55, 0.38, -0.23], [-0.53, 0.51, -0.25], 0.043, P.cutWood);
  b.bar([0.35, 0.67, -0.24], [0.46, 0.68, -0.29], 0.047, P.iron);
  stone(b, -0.37, 0.28, 0.34, 0.23, 0.32, false);
  stone(b, 0.12, 0.28, 0.22, 0.16, 0.22, false);
  stone(b, -0.64, 0.47, 0.14, 0.11, 0.13, false);
  if (variant) stone(b, 0.45, 0.48, 0.1, 0.08, 0.1, false);
}

function entryRack(b, variant) {
  const { P } = b;
  b.shadow(-0.07, -0.13, 0.79, 0.43);
  for (const u of [-0.53, 0.34]) {
    b.wood([u, 0.03, -0.23], [u, 0.99, -0.23], 0.073);
    b.wood([u - 0.03, 0.04, 0.06], [u, 0.42, -0.22], 0.055);
  }
  b.wood([-0.68, 0.99, -0.24], [0.48, 1.02, -0.24], 0.083);
  b.wood([-0.55, 0.62, -0.23], [0.37, 0.62, -0.23], 0.054);
  // The rope hangs from a simple hook, free of any opaque backing where the
  // floor should be visible through its centre.
  const cx = -0.33,
    cy = 0.66;
  for (let n = 0; n < 3; n++) {
    const y = cy + n * 0.029,
      z = -0.15 + n * 0.022,
      rx = 0.176 - n * 0.017,
      ry = 0.257 - n * 0.017;
    for (let j = 0; j < 10; j++) {
      const first = (j * Math.PI) / 5,
        next = ((j + 1) * Math.PI) / 5;
      b.bar(
        [cx + Math.cos(first) * rx, y + Math.sin(first) * ry, z],
        [cx + Math.cos(next) * rx, y + Math.sin(next) * ry, z],
        0.034,
        n === 2 ? P.cutWood : n === 1 ? P.woodLight : P.timberBlack,
      );
    }
  }
  b.bar([cx, 0.93, -0.23], [cx, 0.93, -0.08], 0.041, P.iron);
  b.bar([cx + 0.14, 0.53, -0.1], [cx + 0.13, 0.24, -0.09], 0.029, P.woodLight);
  const lx = 0.06,
    lz = -0.1;
  b.bar([lx, 0.95, -0.22], [lx, 0.82, lz], 0.025, P.iron);
  b.dab(lx, 0.71, lz, 0.106, 0.135, 0.092, P.iron);
  b.dab(lx, 0.71, lz + 0.045, 0.059, 0.081, 0.05, b.mix(P.rust, P.amber, 0.32));
  b.dab(lx, 0.6, lz, 0.106, 0.042, 0.092, P.steel);
  // A steel spade at the end of the rack adds the tall, slender counter-shape.
  const zx = variant ? 0.13 : 0.08;
  b.bar([0.25, 0.21, 0.28], [0.47, 1.19, zx], 0.041, P.woodLight);
  b.face(
    P.steel,
    [
      [0.09, 0.31, 0.32],
      [0.39, 0.34, 0.3],
      [0.36, 0.13, 0.35],
      [0.24, 0.035, 0.38],
      [0.13, 0.12, 0.35],
    ],
    0.036,
    0.07,
  );
  b.bar([0.14, 0.29, 0.32], [0.34, 0.32, 0.31], 0.03, P.steel, rim);
  b.bar([0.24, 0.12, 0.36], [0.27, 0.25, 0.34], 0.018, P.steel, rim);
}

// A chamfer catches a different light from the broad end of the casting. A
// narrow air gap between separate slabs preserves the break at gameplay zoom.
function weightSlab(b, x, y, z, w, d, h, top, front, side) {
  const corner = Math.min(w * 0.27, d * 0.42);
  const base = [
    [x - w, y, z + d],
    [x + w - corner, y, z + d],
    [x + w, y, z + d - corner],
    [x + w, y, z - d],
    [x - w, y, z - d],
  ];
  const lid = base.map(([u, v, t]) => [u, v + h, t]);
  b.face(front, [base[0], base[1], lid[1], lid[0]], 0.046);
  b.face(b.mix(front, side, 0.52), [base[1], base[2], lid[2], lid[1]], 0.046);
  b.face(side, [base[2], base[3], lid[3], lid[2]], 0.046);
  b.face(top, lid, 0.046);
}

function driveTerminal(b, variant) {
  const { P } = b;
  b.shadow(-0.03, -0.04, 0.83, 0.56);
  // The rear strut props the bearing. The near side is open from the load
  // to the floor, so the block clearly hangs above its shadow.
  b.wood([-0.67, 0.03, -0.37], [-0.43, 1.28, -0.22], 0.092);
  b.wood([0.58, 0.03, -0.39], [0.36, 1.29, -0.22], 0.09);
  b.wood([0.65, 0.04, 0.29], [0.38, 0.92, -0.19], 0.078);
  b.wood([-0.56, 1.27, -0.22], [0.5, 1.27, -0.22], 0.106);
  b.bar([-0.54, 0.85, -0.23], [-0.25, 1.27, -0.23], 0.055, P.iron);
  const cx = -0.08,
    cy = 1.18,
    cz = -0.075,
    r = 0.257;
  b.bar([cx, cy, -0.32], [cx, cy, 0.025], 0.066, P.iron);
  const at = (t, z = cz) => [cx + r * Math.cos(t), cy + r * Math.sin(t), z];
  for (let i = 0; i < 14; i++) {
    const t = (i * Math.PI) / 7,
      next = ((i + 1) * Math.PI) / 7;
    b.bar(at(t), at(next), 0.048, P.ink);
    b.bar(at(t, cz + 0.028), at(next, cz + 0.028), 0.027, i < 7 ? P.steel : b.mix(P.iron, P.steel, 0.42), rim);
  }
  for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3])
    b.bar(at(a, cz + 0.012), at(a + Math.PI, cz + 0.012), 0.031, P.iron);
  b.dab(cx, cy, cz + 0.05, 0.065, 0.065, 0.037, P.steel, rim);
  // One strand leads to a fairlead at the floor; the other splits into the
  // two lifting bands around the pig iron.
  b.bar([cx + r, cy, cz], [0.38, 0.16, 0.24], 0.028, P.ink);
  b.bar([0.38, 0.16, 0.24], [0.54, 0.095, 0.47], 0.028, P.iron);
  b.bar([cx - r, cy, cz], [-0.32, 0.85, 0.06], 0.031, P.ink);
  const x = -0.3,
    z = 0.12,
    base = 0.24 + (variant ? 0.045 : 0);
  b.shadow(x, z, 0.41, 0.26);
  for (let i = 0; i < 2; i++)
    weightSlab(
      b,
      x,
      base + i * 0.17,
      z,
      0.29 - i * 0.017,
      0.18,
      0.145,
      b.mix(P.iron, P.rust, i ? 0.21 : 0.12),
      b.mix(P.iron, P.timberBlack, 0.5),
      P.crevice,
    );
  for (const side of [-1, 1]) {
    const u = x + side * 0.17;
    b.bar([u, base + 0.013, z + 0.187], [u, base + 0.32, z + 0.176], 0.037, P.steel, rim);
    b.bar([u, base + 0.32, z + 0.176], [u, base + 0.32, z - 0.15], 0.034, P.iron);
    b.bar([u, base + 0.33, z + 0.025], [-0.32, 0.85, 0.06], 0.027, P.iron);
  }
}

function brakeTerminal(b, variant) {
  const { P } = b;
  b.shadow(-0.01, -0.01, 0.86, 0.5);
  // Paired stacks sit on a low sleeper. The taller rear stack and the
  // shorter front stack leave both suspension eyes visible.
  b.wood([-0.72, 0.07, -0.18], [0.61, 0.07, 0.16], 0.084);
  const stacks = [
    [-0.37, -0.16, 0.31, 0.24, 3],
    [0.39, 0.13, 0.27, 0.22, 2],
  ];
  for (const [x, z, w, d, count] of stacks) {
    for (let i = 0; i < count; i++) {
      const recess = i * 0.008,
        base = 0.105 + i * 0.177;
      weightSlab(
        b,
        x,
        base,
        z,
        w - recess,
        d - recess,
        0.159,
        b.mix(P.shale, P.lip, i === count - 1 ? 0.46 : 0.2),
        b.mix(P.rock, P.ridge, i % 2 ? 0.39 : 0.23),
        b.mix(P.shale, P.violet, 0.47),
      );
    }
    const top = 0.105 + (count - 1) * 0.177 + 0.159;
    // A wrought-iron saddle crosses the stone, with a raised eye for the cable.
    const u = x + (count === 3 ? -0.06 : 0.05);
    b.bar([u, 0.15, z + d + 0.008], [u, top, z + d - 0.01], 0.038, P.iron, rim);
    b.bar([u, top + 0.009, z + d - 0.015], [u, top + 0.009, z - d + 0.02], 0.038, P.iron, rim);
    b.bar([u - 0.065, top + 0.01, z], [u - 0.062, top + 0.13, z], 0.032, P.iron);
    b.bar([u - 0.062, top + 0.13, z], [u + 0.062, top + 0.13, z], 0.034, P.steel);
    b.bar([u + 0.062, top + 0.13, z], [u + 0.065, top + 0.01, z], 0.032, P.iron);
  }
  // Two fixed cheek plates hold the guide roller. The cable crests it and
  // returns to the lighter stack without forming a second winch drum.
  const x = 0.39,
    z = -0.44,
    h = 1.03 + (variant ? 0.035 : 0);
  for (const u of [x - 0.13, x + 0.12]) {
    b.bar([u, 0.07, z - 0.02], [u, h, z], 0.052, P.iron);
    b.dab(u, h, z, 0.064, 0.062, 0.049, P.steel);
  }
  b.bar([x - 0.12, h - 0.04, z], [x + 0.12, h - 0.04, z], 0.078, P.iron);
  b.bar([-0.43, 0.75, -0.15], [x - 0.055, h - 0.015, z], 0.025, P.ink);
  b.bar([x + 0.033, h - 0.018, z], [0.44, 0.62, 0.13], 0.027, P.ink);
  b.bar([0.44, 0.62, 0.13], [0.59, 0.107, 0.4], 0.022, P.iron);
}

const rooms = {
  timber: timberStore,
  sump,
  ore: oreFace,
  loading: hopper,
  crib,
  entry: entryRack,
  drive: driveTerminal,
  brake: brakeTerminal,
};

export function paintRoomLandmark(brush, kind, x, z, helpers, variant = 0) {
  const paint = rooms[kind];
  if (paint) paint(roomBrush(brush, x, z, helpers), (variant >>> 0) % 2);
}
