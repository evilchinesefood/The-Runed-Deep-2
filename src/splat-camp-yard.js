import { mineRandom } from "./mine-rooms.js";

// u runs across the clearing and v runs down the slope towards the viewer.
export const campPoint = (u, v, y = 0) => [(u + v) * Math.SQRT1_2, y, (v - u) * Math.SQRT1_2];

export function paintCampYard(brush, { mix, brushFace, beam }) {
  const rng = mineRandom("ironvein-pithead"),
    put = (...m) => brush.splat(...m);
  const face = (points, col, layer = 2, step = 0.064) =>
    brushFace(
      points.map(([u, v, y]) => campPoint(u, v, y)),
      col,
      put,
      { layer },
      step,
    );
  const bar = (a, b, r, col, layer = 2) =>
    beam(brush, ...campPoint(...a), ...campPoint(...b), r, col, { layer, soft: 0.1 });
  const dab = (u, v, y, ru, rv, h, col, layer, more = {}) =>
    brush.splat(...campPoint(u, v, y), ru, h, rv, col, { angle: Math.PI / 4, layer, soft: 0.18, ...more });

  // Successive ridgelines make the short walk between hearth and tunnel feel
  // outdoors. Keep the more distant slopes quiet behind the two stations.
  for (let i = 0; i < 12; i++) {
    dab(0, -7, -1.4 + i * 0.48, 46, 0.12, 0.73, mix(0x454854, 0x182536, i / 11), -10, { soft: 0.76, diffuse: true });
  }
  function ridge(v, heights, base, col, far) {
    const step = 1.15;
    for (let i = 0; i < heights.length - 1; i++) {
      const u = (i - (heights.length - 1) / 2) * step,
        h = heights[i],
        next = heights[i + 1];
      face(
        [
          [u, v, base],
          [u + step, v, base],
          [u + step, v, next],
          [u, v, h],
        ],
        col,
        far,
        0.14,
      );
      if (h > next + 0.12)
        face(
          [
            [u, v, h],
            [u + step, v, next],
            [u + step * 0.67, v, next - 0.23],
            [u + step * 0.22, v, h - 0.32],
          ],
          mix(col, 0x81909b, 0.15),
          far + 0.04,
          0.1,
        );
    }
  }
  const ridgeline = (n, seed) =>
    Array.from(
      { length: n },
      (_, i) => 0.5 + 0.43 * Math.sin(i * 0.8 + seed) + 0.3 * Math.sin(i * 1.77 + seed) + rng() * 0.42,
    );
  ridge(-5.75, ridgeline(33, 1), -8, 0x414b5c, -8);
  ridge(
    -4.92,
    ridgeline(31, 4).map((h) => h - 0.32),
    -8,
    0x303e4e,
    -7,
  );
  function fir(u, v, height, colour, layer) {
    const radius = height * 0.24;
    bar([u, v, -0.41], [u, v, height * 0.94], height * 0.035, mix(colour, 0x111f2c, 0.33), layer);
    for (let j = 0; j < 4; j++) {
      const y = height * (0.09 + j * 0.2),
        w = radius * (1 - j * 0.2);
      const top = y + height * (0.48 - j * 0.025);
      face(
        [
          [u - w, v, y],
          [u - w * 0.47, v, y + 0.03 * height],
          [u - w * 0.62, v, y - 0.02 * height],
          [u + 0.04, v, top],
          [u + w * 0.84, v, y + 0.04 * height],
          [u + w * 0.44, v, y + 0.07 * height],
          [u + 0.13 * w, v, y],
        ],
        colour,
        layer,
        0.083,
      );
      face(
        [
          [u - 0.06 * w, v, top - 0.03],
          [u + 0.74 * w, v, y + 0.06 * height],
          [u + 0.29 * w, v, y + 0.08 * height],
          [u + 0.07 * w, v, y + 0.18 * height],
        ],
        mix(colour, 0x73848b, 0.1),
        layer + 0.01,
        0.085,
      );
    }
  }
  for (let i = 0; i < 34; i++)
    fir(-12 + i * 0.74 + rng() * 0.25, -4.4 + rng() * 0.68, 0.53 + rng() * 0.96, 0x253542, -6);
  for (const [u, v, h] of [
    [-6.8, -2.9, 2.55],
    [-5.9, -3.32, 1.7],
    [-5.38, -3.2, 1.27],
    [-1.78, -3.6, 1.55],
    [-0.95, -3.63, 0.98],
    [0.03, -3.8, 1.38],
    [5.2, -2.8, 2.36],
    [5.96, -2.22, 2.91],
    [7.09, -2.71, 1.94],
  ]) {
    fir(u, v, h, 0x202f38, -4);
  }

  // The pithead sits on a shoulder of the mountain. Forest floor and scree
  // continue past the short drop instead of ending at the edge of the clearing.
  const bank = (u, v, h) => {
    face(
      [
        [u - 6.8, v + 3, -2.3],
        [u - 5.9, v + 0.1, -0.82],
        [u - 3.5, v - 1.1, h * 0.36],
        [u - 0.7, v - 1.7, h],
        [u + 0.55, v - 1.5, h * 0.78],
        [u + 4.4, v - 0.4, -0.38],
        [u + 6.8, v + 1.3, -1.55],
      ],
      0x35444c,
      -3.5,
      0.1,
    );
  };
  bank(-10.0, 1.7, 0.28);
  bank(9.8, 0.8, 0.88);
  // A single shale shelf, with fractured edges thick enough to read through
  // the mist. Across its top, joints and long patches of moss follow the rock.
  const rim = [
    [-7.12, -1.3],
    [-6.77, -2.33],
    [-4.92, -3.11],
    [-3.56, -3.38],
    [-1.28, -3.04],
    [0.51, -3.65],
    [2.43, -3.61],
    [4.23, -3.08],
    [5.72, -2.48],
    [6.31, -0.93],
    [6.87, 0.11],
    [6.19, 1.06],
    [6.08, 1.98],
    [5.32, 2.54],
    [4.04, 2.69],
    [3.27, 3.49],
    [1.8, 3.52],
    [0.81, 4.19],
    [-0.24, 4.05],
    [-1.28, 4.22],
    [-2.23, 3.62],
    [-3.48, 3.51],
    [-4.32, 2.9],
    [-5.48, 2.85],
    [-5.79, 1.99],
    [-6.88, 1.71],
    [-7.15, 0.39],
  ];
  const shelfTop = rim.map(([u, v]) => [u, v, -0.02 + rng() * 0.05]);
  const ledge = rim.map(([u, v]) => [u * 0.985 + 0.04, v * 0.99 + 0.05, -0.28 - rng() * 0.17]);
  const foot = rim.map(([u, v]) => [u * 0.96, v * 0.98 + 0.08, -0.66 - rng() * 0.32]);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length,
      a = shelfTop[i],
      b = shelfTop[j];
    const directional = Math.max(0, Math.min(1, (b[1] - a[1]) * 0.26 + 0.45));
    face([a, b, ledge[j], ledge[i]], mix(0x394653, 0x566267, directional), -0.9);
    face([ledge[i], ledge[j], foot[j], foot[i]], mix(0x26323e, 0x3f4d59, directional * 0.9), -0.9);
    if (a[1] > 1 && b[1] > 1) {
      const vein = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.017, h];
      for (let k = 0; k < 2; k++) {
        const t = 0.1 + k * 0.41,
          h = -0.13 - 0.09 * k - 0.04 * Math.sin(i);
        bar(vein(t, h), vein(t + 0.33, h + 0.027), 0.014, 0x667071, -0.77);
        bar(vein(t + 0.32, h + 0.027), vein(t + 0.38, h - 0.045), 0.012, 0x35444d, -0.77);
      }
    }
    const center = [-0.2, -0.25, 0.004];
    face([a, b, center], mix(0x4c5758, 0x5c6160, (1 + Math.sin(i * 0.85)) * 0.34), -0.5, 0.092);
    if (i % 3 === 1) bar(a, [a[0] * 0.63 + b[0] * 0.37, a[1] * 0.63 + b[1] * 0.37, a[2]], 0.024, 0x78807b, -0.44);
  }
  const patch = (outline, c, layer) =>
    face(
      outline.map(([u, v]) => [u, v, 0.024]),
      c,
      layer,
      0.07,
    );
  patch(
    [
      [-5.95, -1.65],
      [-4.66, -2.32],
      [-3.02, -2.42],
      [-2.65, -1.85],
      [-3.9, -0.93],
      [-5.42, -0.65],
    ],
    0x4e5e58,
    -0.27,
  );
  patch(
    [
      [-6.06, 0.68],
      [-5.35, -0.05],
      [-4.1, 0.04],
      [-3.87, 0.56],
      [-4.94, 0.97],
      [-5.87, 1.1],
    ],
    0x465452,
    -0.22,
  );
  patch(
    [
      [1.61, 2.14],
      [2.62, 1.63],
      [4.87, 1.01],
      [5.71, 1.6],
      [5.26, 2.3],
      [3.62, 2.6],
      [2.74, 2.93],
    ],
    0x515e57,
    -0.24,
  );
  patch(
    [
      [-1.63, -2.2],
      [-0.55, -2.61],
      [0.66, -2.4],
      [0.95, -1.7],
      [-0.22, -1.23],
      [-1.73, -1.59],
    ],
    0x455650,
    -0.24,
  );
  // The path from the anvil crosses the hero's feet and bends up to the tracks.
  patch(
    [
      [-4.34, 0.52],
      [-3.41, 0.06],
      [-2.32, 0.32],
      [-1.39, 0.41],
      [-0.09, 0.67],
      [0.92, 0.42],
      [1.68, -0.08],
      [2.77, -0.45],
      [3.57, 0.07],
      [2.87, 0.58],
      [2.23, 1.15],
      [1.27, 1.39],
      [0.08, 1.82],
      [-1.01, 1.54],
      [-2.54, 1.26],
      [-3.73, 1.54],
    ],
    0x68655d,
    0.05,
  );
  patch(
    [
      [-1.17, 1.79],
      [-0.41, 1.45],
      [1.18, 0.98],
      [1.58, 1.09],
      [0.82, 1.46],
      [-0.15, 1.79],
      [-0.87, 2.07],
    ],
    0x5e615b,
    0.053,
  );

  function stone(u, v, size, tone) {
    const r = size,
      base = [
        [u - r, v - 0.12 * r, 0.014],
        [u - 0.55 * r, v - 0.69 * r, 0.014],
        [u + 0.44 * r, v - 0.62 * r, 0.014],
        [u + r, v + 0.03 * r, 0.014],
        [u + 0.49 * r, v + 0.52 * r, 0.014],
        [u - 0.61 * r, v + 0.5 * r, 0.014],
      ],
      top = [u - 0.19 * r, v - 0.14 * r, 0.45 * r + 0.016];
    for (let i = 0; i < base.length; i++)
      face(
        [base[i], base[(i + 1) % base.length], top],
        mix(tone, i === 1 || i === 2 ? 0x94a09d : 0x243544, i < 3 ? 0.27 : 0.33),
        1.2,
        0.061,
      );
  }
  for (const [u, v] of [
    [-6.1, -0.4],
    [-5.08, -2.3],
    [-1.53, -2.26],
    [1.12, -2.7],
    [5.1, -0.7],
    [5.52, 1.27],
    [3.88, 2.13],
    [0.72, 3.26],
    [-2.73, 2.64],
    [-5.15, 1.91],
  ]) {
    const s = 0.19 + rng() * 0.24;
    stone(u, v, s, 0x606c71);
    stone(u + s * 1.35, v + s * 0.28, s * 0.49, 0x5c6669);
    for (let i = 0; i < 10; i++) {
      const a = u + (rng() - 0.5) * 1.06,
        b = v + (rng() - 0.5) * 0.64;
      dab(a, b, 0.024, 0.074 + rng() * 0.14, 0.03 + rng() * 0.06, 0.018, i % 3 ? 0x636d59 : 0x798064, 0.14);
    }
    for (let i = 0; i < 4; i++) {
      const a = u + (rng() - 0.5) * 0.67,
        b = v + (rng() - 0.5) * 0.47;
      bar([a, b, 0.03], [a + 0.025 + rng() * 0.06, b, 0.1 + rng() * 0.13], 0.017, 0x82876b, 1.25);
    }
  }
  for (let i = 0; i < 40; i++) {
    const u = rng() * 8 - 3.9,
      v = 0.77 + 0.36 * Math.sin(u * 1.3) + (rng() - 0.5) * 1.1;
    dab(u, v, 0.034, 0.044 + rng() * 0.08, 0.029 + rng() * 0.04, 0.018, i % 4 === 0 ? 0x929084 : 0x585b57, 0.23);
  }

  // Worn shale slabs cross the path. The bright broken edges catch the
  // hearth on the left and cold light from the sky toward the mine.
  const flagstones = [
    [-2.04, 1.64, 0.36],
    [-1.52, 1.28, 0.4],
    [-0.91, 1.56, 0.33],
    [-0.31, 1.29, 0.31],
    [0.71, 1.24, 0.4],
    [1.27, 1.08, 0.34],
    [1.72, 0.82, 0.3],
    [-3.91, 1.47, 0.29],
    [-4.45, 1.06, 0.36],
    [-2.8, 1.87, 0.23],
    [-4.9, 2.26, 0.48],
    [-4.05, 2.46, 0.35],
    [-1.42, 3.08, 0.55],
    [0.22, 3.33, 0.34],
    [2.18, 2.97, 0.41],
  ];
  for (const [u, v, w] of flagstones) {
    const a = [u - w, v + 0.03, 0.037],
      b = [u - w * 0.23, v - 0.21, 0.045],
      c = [u + w * 0.79, v - 0.15, 0.051],
      d = [u + w, v + 0.058, 0.037],
      e = [u + w * 0.09, v + 0.15, 0.036],
      f = [u - w * 0.65, v + 0.13, 0.035];
    const worn = Math.min(1, Math.max(0, (u + 4) / 6));
    face([a, b, c, d, e, f], mix(0x716558, 0x626c71, worn), 0.29, 0.049);
    bar(a, f, 0.014, 0x454b4c, 0.32);
    bar(b, [u + w * 0.25, v - 0.187, 0.052], 0.012, mix(0x9d866b, 0x859295, worn), 0.33);
  }
  // The tent opens diagonally toward the path. Its two flaps and rolled
  // blanket stay lower in value than either of the work stations.
  const canvasU = -0.94,
    canvasV = -1.85;
  const cloth = (u, v, y) => [u + canvasU, v + canvasV, y];
  const panel = (points, c, layer = 2) =>
    face(
      points.map((p) => cloth(...p)),
      c,
      layer,
      0.041,
    );
  const back = [-0.71, -0.56, 1.12],
    front = [0.53, 0.1, 1.15],
    left = [0.14, 0.64, 0.07],
    right = [1.03, -0.26, 0.1],
    backLeft = [-1.19, -0.04, 0.09],
    backRight = [-0.36, -0.92, 0.1];
  dab(canvasU, canvasV + 0.04, 0.018, 1.04, 0.64, 0.018, 0x303a3a, 1.72, { soft: 0.56, opacity: 0.79 });
  panel([back, backRight, right, front], 0x495957);
  panel([back, front, left, backLeft], 0x6f7d72);
  panel(
    [
      [-0.59, -0.49, 1.09],
      [-0.41, -0.4, 1.1],
      [-0.82, 0.16, 0.082],
      [-0.98, 0.07, 0.085],
    ],
    0x616e65,
  );
  panel([front, right, left], 0x323b3a);
  panel([left, front, [0.45, 0.25, 0.55], [0.47, 0.4, 0.1]], 0x7d8577);
  panel([front, right, [0.88, -0.19, 0.1], [0.68, 0.015, 0.61]], 0x53625d);
  bar(cloth(...back), cloth(...front), 0.023, 0x969b87);
  bar(cloth(...left), cloth(0.42, 0.97, 0.027), 0.015, 0x9d9075);
  bar(cloth(0.42, 0.97, 0.025), cloth(0.395, 0.97, 0.128), 0.022, 0x645748);
  dab(canvasU + 0.64, canvasV + 0.4, 0.105, 0.28, 0.17, 0.1, 0x655a4d, 2.06);
  dab(canvasU + 0.82, canvasV + 0.4, 0.123, 0.084, 0.16, 0.075, 0x8b7c64, 2.07);
}
