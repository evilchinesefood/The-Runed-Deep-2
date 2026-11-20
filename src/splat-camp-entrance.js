// An old daylight adit. The local u axis runs across the door, v toward the
// campsite. The shored heading narrows and turns to the right underground.
const diagonal = Math.SQRT1_2;
const lampU = -1.4,
  lampY = 1.48,
  lampV = 0.46;
const timberPlane = (u) => 0.065 + u * 0.107;
const palette = {
  deep: 0x141b29,
  black: 0x101823,
  heading: 0x202c36,
  tunnelWall: 0x28343e,
  tunnelRoof: 0x1a2330,
  seam: 0x293849,
  slate: 0x3d5060,
  blade: 0x536775,
  rim: 0x71858b,
  oxide: 0x685c68,
  lichen: 0x84917e,
  metal: 0x38434a,
  nail: 0xa5a594,
  endGrain: 0x735345,
  oak: 0x90694f,
  worn: 0xbc9169,
  oakDark: 0x503d38,
};
function point(x, z, u, y, v) {
  return [x + (u + v) * diagonal, y, z + (v - u) * diagonal];
}
function toolsAt(brush, x, z, tools) {
  const w = (u, y, v) => point(x, z, u, y, v),
    put = (...m) => brush.splat(...m);
  return {
    ...tools,
    w,
    brush,
    plane(color, points, options = {}, step = 0.045) {
      tools.brushFace(
        points.map((q) => w(...q)),
        color,
        put,
        options,
        step,
      );
    },
    rod(color, a, b, r, options) {
      tools.beam(brush, ...w(...a), ...w(...b), r, color, options);
    },
    mark(color, u, y, v, rx, ry, rz, options = {}) {
      brush.splat(...w(u, y, v), rx, ry, rz, color, { angle: Math.PI / 4, ...options });
    },
  };
}
function jambRock(a, sign, levels) {
  const { P, mix } = a;
  let prev;
  for (let k = 0; k < levels.length; k++) {
    const [y, inner, outer, front, offset] = levels[k],
      span = outer - inner;
    const q = (u, h, v) => [u * sign, h, v];
    const row = [
      q(inner, y, front - 0.15),
      q(inner + span * 0.36, y - 0.045 + offset, front + 0.105),
      q(outer - 0.13, y + 0.055, front + 0.04),
      q(outer, y - 0.035, front - 0.24),
      q(outer - 0.12, y + 0.14, -0.72),
      q(inner + 0.16, y + 0.13, -0.82),
    ];
    if (prev) {
      const hues =
        k % 3 === 1
          ? [palette.seam, palette.slate, P.rock, palette.seam]
          : k % 3 === 2
            ? [P.rock, palette.blade, palette.slate, P.rock]
            : [P.crevice, P.rock, palette.seam, P.crevice];
      for (let i = 0; i < row.length; i++) {
        const j = (i + 1) % row.length,
          shade = hues[Math.min(i, 3)];
        a.plane(shade, [prev[i], prev[j], row[j], row[i]]);
      }
      // Only a few bedding planes catch the cold surface light.
      if (k === 2 || k === 4) {
        const left = row[0],
          mid = row[1],
          right = row[2];
        a.rod(
          mix(palette.rim, palette.oxide, 0.2),
          [left[0], left[1] + 0.01, left[2] + 0.015],
          [mid[0], mid[1] + 0.018, mid[2] + 0.012],
          0.022,
          { bias: 0.045 },
        );
        a.rod(palette.blade, mid, [right[0] - 0.1 * sign, right[1] - 0.01, right[2] + 0.012], 0.016, { bias: 0.04 });
      }
    }
    prev = row;
  }
  a.plane(palette.blade, prev);
}
function rearSpur(a) {
  // One low shoulder extends uphill toward the right edge of the shelf. The
  // cut at the entrance interrupts this bedding rather than ringing the door.
  const base = [
    [0.85, 0, -1.81],
    [1.46, 0, -1.9],
    [2.08, 0, -1.57],
    [2.63, 0, -1.17],
    [2.52, 0, -0.51],
    [2.2, 0, -0.05],
    [1.67, 0, 0.01],
  ];
  const ridge = [
    [0.86, 2.78, -0.96],
    [1.41, 2.64, -1.4],
    [1.96, 2.48, -1.22],
    [2.43, 2.02, -1.02],
    [2.33, 1.52, -0.53],
    [2.02, 1.6, -0.17],
    [1.68, 2.21, -0.26],
  ];
  const colors = [0x354955, 0x425462, 0x3c505e, 0x465a66, 0x384959, 0x455766];
  for (let j = 0; j < base.length - 1; j++) {
    const a0 = base[j],
      b0 = base[j + 1],
      a1 = ridge[j],
      b1 = ridge[j + 1];
    const ledge = (lo, hi, t, z) => [lo[0] + (hi[0] - lo[0]) * t, hi[1] * t, lo[2] + (hi[2] - lo[2]) * t + z];
    const la = ledge(a0, a1, 0.53, 0.067),
      lb = ledge(b0, b1, 0.53, 0.067),
      ha = ledge(a0, a1, 0.61, 0.016),
      hb = ledge(b0, b1, 0.61, 0.016);
    a.plane(j % 2 ? 0x354654 : 0x3c4d5d, [a0, b0, lb, la]);
    a.plane(0x293847, [la, lb, hb, ha]);
    a.plane(colors[j], [ha, hb, b1, a1]);
  }
  const crest = [1.35, 2.79, -1.21];
  for (let j = 0; j < ridge.length - 1; j++)
    a.plane(j === 2 ? 0x637880 : j === 3 ? 0x586c75 : 0x526873, [ridge[j], ridge[j + 1], crest]);
  a.rod(0x798784, [2.05, 2.39, -1.18], [2.28, 2.17, -1.05], 0.022, { bias: 0.04 });
}
function brow(a) {
  const { P, mix } = a;
  // The irregular contact with the lintel carries a continuous overburden.
  // Several bedding planes disappear into the wider ridge behind the portal.
  const slices = [
    [-1.87, 2.05, -0.18, 2.38, 2.47],
    [-1.45, 2.16, -0.065, 2.46, 2.7],
    [-0.91, 2.18, -0.13, 2.47, 2.69],
    [-0.43, 2.24, -0.07, 2.54, 2.82],
    [0.08, 2.17, -0.07, 2.48, 2.94],
    [0.61, 2.23, -0.12, 2.58, 3.02],
    [1.04, 2.17, -0.03, 2.54, 3.04],
    [1.51, 2.21, -0.1, 2.5, 2.88],
    [1.83, 2.04, -0.2, 2.23, 2.42],
  ];
  const rows = slices.map(([u, h, v, shoulder, peak]) => [
    [u, h, v],
    [u - 0.026, h + 0.09, v + 0.073],
    [u + 0.09, shoulder, v + 0.055],
    [u - 0.025, peak - 0.1, -0.48],
    [u + 0.07, peak, -0.79],
    [u + 0.1, peak - 0.16, -1.03],
  ]);
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1],
      r = rows[i];
    const colors = [
      P.ink,
      i % 3 === 1 ? 0x465565 : palette.slate,
      i === 6 ? mix(palette.blade, palette.oxide, 0.36) : palette.blade,
      i % 4 === 0 ? mix(palette.rim, palette.oxide, 0.4) : 0x647a82,
      palette.slate,
    ];
    for (let j = 0; j < colors.length; j++) a.plane(colors[j], [prev[j], r[j], r[j + 1], prev[j + 1]]);
    if (i === 2 || i === 6 || i === 7) {
      const [u, h, v] = r[2],
        [l, lh, lv] = prev[2];
      a.rod(
        mix(P.mineral, palette.rim, 0.52),
        [l + 0.08, lh + 0.015, lv - 0.01],
        [u - 0.055, h + 0.012, v + 0.025],
        0.019,
        { bias: 0.045 },
      );
    }
  }
  a.plane(palette.slate, rows[0]);
  a.plane(P.rock, rows[rows.length - 1]);
  a.rod(palette.seam, [-0.56, 2.83, -0.5], [-0.36, 2.78, -0.4], 0.02, { bias: 0.03 });
  a.rod(palette.seam, [-0.36, 2.78, -0.4], [-0.28, 2.6, -0.21], 0.017, { bias: 0.03 });
}
// An axe-hewn timber with a square, front-lit face, end grain and a narrow bevel.
function squareTimber(a, start, end, width, depth, front, side, top) {
  const [u, y, v] = start,
    [bu, by, bv] = end,
    du = bu - u,
    dy = by - y,
    len = Math.hypot(du, dy);
  const nu = (-dy / len) * width,
    ny = (du / len) * width;
  function corners(cx, cy, cz) {
    return [
      [cx + nu, cy + ny, cz + depth],
      [cx - nu, cy - ny, cz + depth],
      [cx - nu, cy - ny, cz - depth],
      [cx + nu, cy + ny, cz - depth],
    ];
  }
  const lo = corners(u, y, v),
    hi = corners(bu, by, bv);
  a.plane(side, [lo[1], lo[2], hi[2], hi[1]]);
  a.plane(top, [lo[3], lo[0], hi[0], hi[3]]);
  a.plane(front, [lo[0], lo[1], hi[1], hi[0]]);
  a.plane(top, hi);
  a.plane(side, lo);
}
function passage(a) {
  const { P } = a;
  // A turn below the low cap removes the far line of sight. Unlit rock fills
  // the tail of the passage while the first two frames still pick up daylight.
  const rearV = -0.99;
  a.plane(palette.black, [
    [-1.23, 0, rearV],
    [1.3, 0, rearV],
    [1.3, 1.69, rearV],
    [-1.23, 1.7, rearV],
  ]);
  a.plane(palette.tunnelRoof, [
    [-1.2, 2.11, -0.13],
    [1.2, 2.11, 0.02],
    [1.18, 1.38, rearV],
    [-0.77, 1.46, rearV],
  ]);
  a.plane(palette.heading, [
    [-1.31, -0.03, 0.11],
    [-0.61, -0.03, rearV],
    [-0.61, 1.51, rearV],
    [-1.26, 2.12, 0.11],
  ]);
  a.plane(palette.tunnelWall, [
    [1.28, -0.03, 0.18],
    [1.25, 2.19, 0.11],
    [1.02, 1.42, rearV],
    [1.05, -0.03, rearV],
  ]);
  a.plane(
    0x27323b,
    [
      [-1.24, 0.024, 0.19],
      [1.19, 0.024, 0.23],
      [1.13, 0.022, -0.53],
      [-0.86, 0.022, -0.5],
    ],
    { layer: 0.82 },
  );
  a.plane(
    0x1b2530,
    [
      [-0.86, 0.022, -0.5],
      [1.13, 0.022, -0.53],
      [0.87, 0.024, -1.01],
      [-0.52, 0.024, -1.01],
    ],
    { layer: 0.82 },
  );
  const frames = [
    { c: 0.32, h: 1.01, v: -0.86, w: 0.63, t: 0.04, wood: 0x2d3640, edge: 0x3a4247 },
    { c: 0.17, h: 1.4, v: -0.52, w: 0.84, t: 0.056, wood: 0x3b4040, edge: 0x4a4b45 },
  ];
  for (const f of frames) {
    for (const sign of [-1, 1]) {
      const u = f.c + sign * f.w;
      squareTimber(a, [u + sign * 0.035, 0.03, f.v], [u, f.h, f.v], f.t, 0.036, f.wood, palette.deep, f.edge);
    }
    squareTimber(
      a,
      [f.c - f.w - 0.06, f.h, f.v],
      [f.c + f.w + 0.06, f.h, f.v + 0.025],
      f.t,
      0.038,
      f.wood,
      palette.deep,
      f.edge,
    );
  }
  // Fine wall striae stop behind the jambs; the opening itself stays black.
  a.rod(0x3a444a, [1.064, 0.66, -0.73], [1.21, 0.82, -0.03], 0.022);
  a.rod(P.crevice, [-0.93, 0.84, -0.49], [-1.19, 0.96, 0.06], 0.018);
}
function portal(a) {
  const { P } = a;
  const oak = palette.oak,
    shadow = palette.oakDark,
    light = palette.worn;
  for (const s of [-1, 1]) {
    const u = 1.16 * s,
      v = timberPlane(u);
    squareTimber(a, [u + s * 0.067, 0.028, v + 0.08], [u, 2.012, v], 0.109, 0.122, oak, shadow, light);
    const collarY = s < 0 ? 0.28 : 0.38;
    squareTimber(
      a,
      [u + s * 0.049, collarY - 0.047, v + 0.066],
      [u + s * 0.046, collarY + 0.046, v + 0.066],
      0.12,
      0.129,
      palette.metal,
      P.ink,
      P.iron,
    );
    const at = v + 0.133;
    a.rod(palette.endGrain, [u - 0.027, 0.48, at + 0.046], [u + 0.019, 1.81, at], 0.018, { bias: 0.04 });
    a.rod(light, [u - 0.066, 0.79, at + 0.029], [u - 0.069, 1.27, at + 0.014], 0.011, { bias: 0.04 });
    // The gussets sit inside the jambs, leaving the railbed and portal unobstructed.
    const inner = s * 0.76;
    squareTimber(
      a,
      [u, 1.53, v - 0.03],
      [inner, 1.975, timberPlane(inner) - 0.044],
      0.062,
      0.069,
      shadow,
      0x46383b,
      oak,
    );
    a.mark(P.iron, u, 0.24, v + 0.2, 0.037, 0.029, 0.018, { bias: 0.032 });
  }
  const p1 = [-1.43, 2.042, timberPlane(-1.43)],
    p2 = [1.4, 2.065, timberPlane(1.4)];
  squareTimber(a, p1, p2, 0.143, 0.147, oak, shadow, light);
  a.rod(0xa9815d, [-1.36, 2.139, timberPlane(-1.36) + 0.153], [1.29, 2.159, timberPlane(1.29) + 0.153], 0.017, {
    bias: 0.035,
  });
  for (const u of [-1.08, 0.99]) {
    const v = timberPlane(u);
    squareTimber(a, [u - 0.066, 2.059, v - 0.004], [u + 0.066, 2.06, v + 0.005], 0.148, 0.15, P.iron, P.ink, P.steel);
    const plate = v + 0.164;
    a.plane(
      P.iron,
      [
        [u - 0.071, 1.93, plate],
        [u + 0.065, 1.932, plate + 0.009],
        [u + 0.07, 2.192, plate + 0.008],
        [u - 0.065, 2.191, plate],
      ],
      { bias: 0.088 },
      0.034,
    );
    a.rod(0x697473, [u - 0.058, 2.174, plate + 0.002], [u + 0.055, 2.177, plate + 0.01], 0.012, { bias: 0.099 });
    for (const y of [1.988, 2.108]) a.mark(palette.nail, u, y, plate + 0.014, 0.026, 0.024, 0.017, { bias: 0.105 });
  }
  a.rod(shadow, [-0.66, 2.035, timberPlane(-0.66) + 0.151], [-0.3, 2.076, timberPlane(-0.3) + 0.151], 0.017, {
    bias: 0.032,
  });
  a.rod(shadow, [-0.3, 2.076, timberPlane(-0.3) + 0.151], [-0.064, 2.048, timberPlane(-0.064) + 0.151], 0.012, {
    bias: 0.032,
  });
}
function rails(a) {
  const { P, mix } = a;
  // Sleepers, then the worn lips of the running rails. A bend outside the
  // portal leads the eye in; the last lengths disappear around the dark turn.
  const track = [
    [-0.55, 1.58, 0.315],
    [-0.31, 1.11, 0.307],
    [-0.18, 0.7, 0.302],
    [-0.1, 0.31, 0.286],
    [-0.036, 0.0, 0.27],
    [0.048, -0.32, 0.24],
    [0.14, -0.6, 0.207],
    [0.24, -0.84, 0.17],
  ];
  for (let i = 0; i < track.length - 1; i++) {
    const [u, v, g] = track[i],
      [nextU, nextV, nextG] = track[i + 1],
      shade = Math.min(1, 0.25 + (v + 0.5) * 0.5);
    const frontColor = mix(0x272728, P.timber, Math.max(0, shade - 0.12));
    a.plane(
      frontColor,
      [
        [u - g - 0.14, 0.027, v - 0.052],
        [u + g + 0.14, 0.029, v - 0.06],
        [u + g + 0.135, 0.029, v + 0.051],
        [u - g - 0.125, 0.028, v + 0.055],
      ],
      { layer: 1.0 },
      0.026,
    );
    for (const s of [-1, 1]) {
      const x = u + s * g,
        n = nextU + s * nextG;
      a.rod(mix(0x252b31, P.iron, shade), [x, 0.053, v + 0.015], [n, 0.053, nextV - 0.015], 0.04, {
        layer: 1.04,
        soft: 0.11,
      });
      a.rod(mix(0x2a353d, P.steel, shade), [x - 0.007, 0.07, v + 0.015], [n - 0.007, 0.07, nextV - 0.015], 0.021, {
        layer: 1.06,
        soft: 0.11,
      });
    }
  }
}
function lampHousing(a) {
  const { P } = a,
    u = lampU,
    y = lampY,
    v = lampV;
  a.rod(palette.metal, [-1.2, 1.7, timberPlane(-1.2) + 0.13], [-1.32, 1.79, v - 0.025], 0.037);
  a.rod(palette.metal, [-1.32, 1.79, v - 0.025], [u, 1.78, v], 0.03);
  a.rod(palette.metal, [u, 1.79, v], [u, 1.695, v], 0.016);
  const rim = (yy, w) => [
    [u - w, yy, v + 0.028],
    [u + w, yy, v + 0.028],
    [u + w * 0.75, yy, v - 0.047],
    [u - w * 0.75, yy, v - 0.047],
  ];
  a.plane(P.iron, rim(y + 0.112, 0.113));
  a.plane(0x986c49, [
    [u - 0.101, y + 0.104, v + 0.03],
    [u + 0.104, y + 0.104, v + 0.03],
    [u + 0.08, y + 0.142, v + 0.021],
    [u - 0.068, y + 0.145, v + 0.021],
  ]);
  a.mark(P.iron, u, y + 0.157, v, 0.079, 0.035, 0.059);
  a.plane(0xc18a54, [
    [u - 0.075, y - 0.094, v + 0.021],
    [u + 0.067, y - 0.094, v + 0.021],
    [u + 0.082, y + 0.093, v + 0.021],
    [u - 0.081, y + 0.093, v + 0.021],
  ]);
  a.plane(0x87583d, [
    [u + 0.067, y - 0.094, v + 0.021],
    [u + 0.087, y - 0.077, v - 0.04],
    [u + 0.09, y + 0.081, v - 0.04],
    [u + 0.082, y + 0.09, v + 0.021],
  ]);
  a.mark(0xe9b878, u + 0.012, y - 0.023, v + 0.036, 0.034, 0.054, 0.019, { bias: 0.03 });
  for (const s of [-1, 1])
    a.rod(P.iron, [u + s * 0.079, y - 0.109, v + 0.038], [u + s * 0.089, y + 0.099, v + 0.038], 0.016, { bias: 0.032 });
  a.mark(0x7e6048, u, y - 0.122, v + 0.006, 0.112, 0.038, 0.077);
}
function rubble(a) {
  const { P, mix } = a;
  // Three sheared blocks at the wall feet overlap the buttresses, leaving a
  // clear separation between the stone edge and the boarding at the entrance.
  for (const [u, v, w, h] of [
    [-1.7, 0.47, 0.35, 0.24],
    [1.42, 0.51, 0.25, 0.14],
    [1.89, 0.26, 0.42, 0.26],
  ]) {
    const base = [
      [u - w, 0.012, v - 0.09],
      [u - 0.62 * w, 0.012, v + 0.18],
      [u + 0.48 * w, 0.014, v + 0.17],
      [u + w, 0.018, v - 0.02],
      [u + 0.5 * w, 0.02, v - 0.17],
    ];
    const cap = [
      [u - w * 0.74, h * 0.63, v - 0.07],
      [u - 0.52 * w, h * 0.72, v + 0.13],
      [u + 0.26 * w, h, v + 0.1],
      [u + 0.7 * w, h * 0.79, v - 0.035],
      [u + 0.35 * w, h * 0.89, v - 0.12],
    ];
    for (let i = 0; i < 4; i++)
      a.plane(i % 2 === 0 ? P.rock : palette.seam, [base[i], base[i + 1], cap[i + 1], cap[i]]);
    a.plane(mix(P.shale, palette.rim, 0.25), cap);
  }
}
export function paintCampEntrance(brush, x, z, tools) {
  const a = toolsAt(brush, x, z, tools),
    { P } = tools;
  a.mark(0x222d36, -0.07, 0.013, 0.09, 1.62, 0.015, 0.81, { layer: 0.74, opacity: 0.79, soft: 0.7 });
  a.mark(0x2d3f46, -1.29, 0.018, 0.55, 0.59, 0.015, 0.2, { layer: 0.78, opacity: 0.65, soft: 0.59 });
  a.mark(0x8c775b, -1.32, 0.025, 0.627, 0.124, 0.009, 0.019, { layer: 0.81, opacity: 0.58, soft: 0.26 });
  a.mark(0x77715c, -1.16, 0.025, 0.707, 0.061, 0.008, 0.015, { layer: 0.81, opacity: 0.46, soft: 0.24 });
  passage(a);
  jambRock(a, -1, [
    [0.01, 1.31, 2.15, 0.32, 0],
    [0.46, 1.23, 2.25, 0.37, 0.07],
    [0.65, 1.3, 2.17, 0.26, 0.07],
    [1.33, 1.28, 2.14, 0.22, -0.07],
    [1.48, 1.34, 2.07, 0.08, -0.03],
    [1.94, 1.22, 1.96, -0.008, 0.07],
    [2.28, 1.08, 1.73, -0.11, 0],
  ]);
  jambRock(a, 1, [
    [0.015, 1.29, 2.2, 0.41, 0],
    [0.39, 1.31, 2.24, 0.4, -0.06],
    [0.58, 1.37, 2.18, 0.31, -0.055],
    [1.1, 1.37, 2.17, 0.22, 0.04],
    [1.23, 1.38, 2.1, 0.095, 0.016],
    [1.75, 1.26, 2.02, 0.026, -0.015],
    [2.3, 1.09, 1.72, -0.1, 0],
  ]);
  rearSpur(a);
  brow(a);
  rubble(a);
  rails(a);
  portal(a);
  lampHousing(a);
  // Pale cleavage on the right cheek is a mineral cut, with a dry, broken edge.
  a.rod(P.mineral, [1.43, 1.22, 0.012], [1.63, 1.205, 0.18], 0.017, { bias: 0.055 });
  a.rod(P.ridge, [1.64, 1.207, 0.18], [1.75, 1.218, 0.155], 0.012, { bias: 0.055 });
}
export function drawEntranceLamp(brush, x, z, time, tools) {
  const [wx, wy, wz] = point(x, z, lampU + 0.014, lampY - 0.018, lampV + 0.04);
  const t = Number.isFinite(time) ? time : 0,
    pulse = 0.9 + 0.055 * Math.sin(t * 3.9) + 0.028 * Math.sin(t * 7.1 + 0.4);
  brush.splat(wx, wy, wz, 0.195, 0.234, 0.162, 0xe8a859, { opacity: 0.19 * pulse, soft: 0.96, bias: 0.03 });
  brush.splat(wx, wy, wz, 0.026, 0.049, 0.021, 0xf7d29a, { opacity: pulse, soft: 0.19, bias: 0.05 });
}
