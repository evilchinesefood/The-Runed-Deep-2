const d = Math.SQRT1_2;
const iron = 0x28333d;
const ember = 0xde5328;
const brick = 0x825447;
const sideBrick = 0x573e40;
const mortar = 0x4d3c3c;

// Each fixture has its own slight turn on the camp floor. Coordinates are
// right, up, and toward the camera, all in the same units as a mine tile.
function fixture(brush, x, z, tools, u, v, yaw) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  function pos(a, h, b) {
    const right = u + a * c - b * s,
      front = v + b * c + a * s;
    return [x + (right + front) * d, h, z + (front - right) * d];
  }
  const put = (...mark) => brush.splat(...mark);
  const face = (verts, color, bias = 0) =>
    tools.brushFace(
      verts.map((p) => pos(...p)),
      color,
      put,
      { bias },
      0.047,
    );
  const line = (a, b, r, color, bias = 0) =>
    tools.beam(brush, ...pos(...a), ...pos(...b), r, color, { soft: 0.12, bias });
  const mark = (a, h, b, rx, ry, rz, color, opts = {}) =>
    put(...pos(a, h, b), rx, ry, rz, color, { angle: Math.PI / 4 - yaw, soft: 0.13, ...opts });
  // Rectangular and tapered solid courses share the camera-facing three faces.
  function course(bottom, top, cap, front, right) {
    const ring = ([left, right, back, near, height]) => [
      [left, height, back],
      [right, height, back],
      [right, height, near],
      [left, height, near],
    ];
    const l = ring(bottom),
      h = ring(top);
    face([l[3], l[2], h[2], h[3]], front);
    face([l[2], l[1], h[1], h[2]], right);
    face(h, cap);
  }
  const box = (l, r, b, n, y, h, cap, front, side) => course([l, r, b, n, y], [l, r, b, n, h], cap, front, side);
  return { face, line, mark, course, box };
}

function masonry(f, P) {
  // The slab projects in front of the brick cheeks. Its top is the exposed
  // firebed; there is open space all the way through to the back firebrick.
  f.box(-0.97, 0.97, -0.57, 0.53, 0.04, 0.59, 0x66554f, 0x654e49, 0x463f44);
  for (const h of [0.2, 0.39]) f.line([-0.95, h, 0.538], [0.96, h, 0.538], 0.018, 0x473f40, 0.015);
  for (const [u, h] of [
    [-0.56, 0.1],
    [0.22, 0.1],
    [0.69, 0.28],
    [-0.11, 0.28],
    [-0.68, 0.48],
    [0.36, 0.48],
  ])
    f.line([u, h - 0.07, 0.54], [u, h + 0.07, 0.54], 0.015, 0x483d3d, 0.022);
  f.box(-1.02, 1.02, -0.59, 0.58, 0.59, 0.76, 0x806b5b, 0x514741, 0x413c3f);
  f.line([-0.96, 0.756, 0.59], [0.93, 0.756, 0.59], 0.025, 0x9c8069, 0.035);
  f.box(-0.88, 0.88, -0.5, -0.33, 0.76, 1.55, sideBrick, 0x3b3035, 0x3d3336);
  f.box(-0.87, -0.64, -0.48, 0.27, 0.76, 1.52, 0x956451, brick, sideBrick);
  f.box(0.64, 0.87, -0.48, 0.27, 0.76, 1.52, 0x956451, brick, sideBrick);
  for (const u of [-0.756, 0.756]) {
    for (const h of [1.01, 1.27]) f.line([u - 0.108, h, 0.282], [u + 0.108, h, 0.282], 0.014, mortar, 0.022);
    f.line([u - 0.09, 0.81, 0.29], [u - 0.09, 0.96, 0.29], 0.017, 0xc37a50, 0.032);
  }
  for (const side of [-1, 1]) {
    const q = (u, h) => [u * side, h, 0.29];
    f.face([q(0.42, 1.48), q(0.66, 1.29), q(0.79, 1.36), q(0.54, 1.57)], 0x9a6652, 0.03);
  }
  f.course([-0.94, 0.94, -0.55, 0.32, 1.47], [-0.94, 0.94, -0.55, 0.32, 1.64], 0x8a6354, 0x775045, sideBrick);
  f.line([-0.92, 1.475, 0.325], [0.91, 1.475, 0.325], 0.028, mortar, 0.022);
  f.course([-0.93, 0.93, -0.55, 0.32, 1.64], [-0.36, 0.36, -0.49, -0.04, 2.18], 0x725751, brick, sideBrick);
  for (const [h, w, n, joint] of [
    [1.78, 0.77, 0.23, -0.36],
    [1.97, 0.57, 0.1, 0.11],
  ]) {
    f.line([-w, h, n], [w, h, n], 0.016, 0x61463f, 0.033);
    f.line([joint, h + 0.025, n - 0.006], [joint, h + 0.15, n - 0.1], 0.013, 0x67493f, 0.041);
  }
  f.face(
    [
      [-0.12, 1.49, 0.34],
      [0.07, 1.49, 0.34],
      [0.14, 1.66, 0.33],
      [-0.15, 1.66, 0.33],
    ],
    0xa47559,
    0.035,
  );
  f.box(-0.34, 0.34, -0.49, -0.035, 2.14, 2.62, 0x886454, 0x765448, 0x503e40);
  for (const h of [2.29, 2.46]) f.line([-0.32, h, -0.03], [0.32, h, -0.03], 0.014, mortar, 0.018);
  f.line([-0.05, 2.31, -0.031], [-0.05, 2.43, -0.031], 0.014, mortar, 0.025);
  f.box(-0.4, 0.4, -0.54, 0.01, 2.62, 2.76, 0x947c69, 0x66584f, 0x494345);
  f.face(
    [
      [-0.27, 2.765, -0.445],
      [0.27, 2.765, -0.445],
      [0.27, 2.765, -0.085],
      [-0.27, 2.765, -0.085],
    ],
    0x322f36,
    0.073,
  );
  // A hanging tong has two shanks and short opposing curved jaws.
  const t = (u, h) => [u, h, 0.603];
  f.line(t(-0.74, 0.69), t(-0.64, 0.35), 0.026, iron, 0.086);
  f.line(t(-0.56, 0.7), t(-0.67, 0.35), 0.026, iron, 0.086);
  f.line(t(-0.64, 0.36), t(-0.72, 0.235), 0.025, iron, 0.086);
  f.line(t(-0.72, 0.235), t(-0.67, 0.2), 0.022, iron, 0.088);
  f.line(t(-0.67, 0.35), t(-0.59, 0.235), 0.025, iron, 0.086);
  f.line(t(-0.59, 0.235), t(-0.64, 0.2), 0.022, iron, 0.088);
  f.mark(-0.65, 0.35, 0.616, 0.035, 0.032, 0.018, P.steel, { bias: 0.1 });
}

const stumpRing = [
  [-0.37, -0.21],
  [-0.19, -0.36],
  [0.21, -0.34],
  [0.4, -0.13],
  [0.36, 0.2],
  [0.16, 0.35],
  [-0.23, 0.34],
  [-0.41, 0.11],
];
function anvil(f, P) {
  const colors = [0x654739, 0x67493b, 0x73513c, 0x70533f, 0x855e42, 0x946949, 0x77513e, 0x654938];
  const ring = (q, y, r = 1) => [q[0] * r, y, q[1] * r];
  stumpRing.forEach((a, i) => {
    const b = stumpRing[(i + 1) % stumpRing.length];
    f.face([ring(a, 0.02, 1.1), ring(b, 0.02, 1.1), ring(b, 0.59), ring(a, 0.59)], colors[i]);
    if (i >= 3 && i <= 6) {
      for (const h of [0.13, 0.42])
        f.face(
          [ring(a, h, 1.09), ring(b, h, 1.09), ring(b, h + 0.057, 1.085), ring(a, h + 0.057, 1.085)],
          0x454547,
          0.026,
        );
    }
  });
  f.face(
    stumpRing.map((q) => ring(q, 0.59)),
    0xaa8358,
  );
  f.line([-0.26, 0.6, 0.2], [-0.1, 0.6, 0.025], 0.017, 0x604635, 0.04);
  f.line([-0.25, 0.17, 0.34], [-0.27, 0.38, 0.32], 0.018, 0x593e35, 0.054);
  f.mark(-0.07, 0.447, 0.377, 0.022, 0.024, 0.017, P.steel, { bias: 0.07 });
  // The steel body narrows through the waist and flares under its heel.
  f.course([-0.33, 0.31, -0.24, 0.24, 0.6], [-0.27, 0.26, -0.19, 0.19, 0.7], 0x727d80, 0x45525a, iron);
  f.course([-0.26, 0.25, -0.17, 0.17, 0.69], [-0.12, 0.14, -0.105, 0.105, 0.86], 0x65717b, 0x445560, 0x354451);
  f.course([-0.12, 0.14, -0.105, 0.105, 0.86], [-0.28, 0.25, -0.17, 0.17, 1.03], 0x667782, 0x556977, 0x3f515d);
  f.box(-0.53, 0.27, -0.19, 0.19, 1.01, 1.16, 0x9daaa9, 0x647887, 0x536775);
  f.line([-0.5, 1.153, 0.194], [0.254, 1.153, 0.194], 0.017, 0xaebbbd, 0.075);
  f.face(
    [
      [-0.431, 1.167, -0.065],
      [-0.338, 1.167, -0.065],
      [-0.338, 1.167, 0.026],
      [-0.431, 1.167, 0.026],
    ],
    iron,
    0.093,
  );
  // The horn drops below the plane of the working face at the shoulder.
  // Three long facets share a single tip to keep the taper sharp in silhouette.
  const rootTop = [0.26, 1.105, -0.035],
    lip = [0.26, 1.025, 0.164],
    bottom = [0.26, 0.905, 0.065],
    tip = [0.94, 1.13, -0.008];
  f.face([rootTop, [0.26, 1.042, -0.15], tip], 0x9caaae);
  f.face([lip, tip, rootTop], 0x91a4ad, 0.02);
  f.face([bottom, tip, lip], 0x5b7482, 0.04);
  // A smith's cross-peen leans against the block, head seated on its apron.
  f.line([-0.2, 0.065, 0.56], [0.105, 0.54, 0.37], 0.039, 0x513c33, 0.045);
  f.line([-0.19, 0.075, 0.563], [0.09, 0.524, 0.38], 0.025, P.woodLight, 0.075);
  const hammerTop = [
    [-0.03, 0.548, 0.382],
    [0.051, 0.606, 0.382],
    [0.26, 0.49, 0.382],
    [0.231, 0.433, 0.382],
  ];
  f.face(hammerTop, 0x859294, 0.091);
  f.face([hammerTop[0], hammerTop[3], [0.227, 0.375, 0.382], [-0.054, 0.492, 0.382]], 0x394955, 0.097);
}

const char = [
  [-0.53, 0.15, 0.11],
  [-0.39, 0.31, 0.096],
  [-0.27, 0.06, 0.105],
  [-0.06, 0.31, 0.082],
  [0.09, 0.08, 0.115],
  [0.29, 0.28, 0.101],
  [0.44, 0.04, 0.095],
  [0.48, 0.34, 0.076],
];
const hearth = (brush, x, z, tools) => fixture(brush, x, z, tools, -0.51, -0.37, 0.22);
export function paintCampForge(brush, x, z, tools) {
  const { P } = tools;
  const f = hearth(brush, x, z, tools),
    a = fixture(brush, x, z, tools, 0.67, 0.71, 0.22);
  f.mark(0, 0.017, 0.15, 1.14, 0.02, 0.81, P.crevice, { layer: 0.96, soft: 0.6, opacity: 0.64 });
  a.mark(0, 0.019, 0.04, 0.56, 0.018, 0.5, P.crevice, { layer: 0.99, soft: 0.55, opacity: 0.62 });
  f.mark(0, 0.022, 0.85, 1.4, 0.022, 0.94, 0xe58947, { layer: 1.1, soft: 0.89, opacity: 0.32 });
  masonry(f, P);
  f.mark(0, 0.794, 0.19, 0.66, 0.067, 0.28, 0x8e3929);
  f.mark(0, 0.811, 0.2, 0.6, 0.051, 0.24, ember, { bias: 0.035 });
  for (const [u, v, r] of char) {
    f.mark(u, 0.839, v, r, 0.074, r * 0.73, 0x392f34, { bias: 0.045 });
    f.mark(u - 0.014, 0.874, v - 0.008, r * 0.71, 0.042, r * 0.54, 0x554046, { bias: 0.053 });
  }
  // The iron blank on the hearth changes color along its length as the far end heats.
  f.line([-0.89, 0.8, 0.54], [-0.36, 0.858, 0.235], 0.039, 0x41424a, 0.105);
  f.line([-0.505, 0.842, 0.318], [-0.28, 0.878, 0.191], 0.041, 0xc36a39, 0.106);
  f.line([-0.353, 0.862, 0.23], [-0.224, 0.891, 0.162], 0.044, 0xffc578, 0.109);
  anvil(a, P);
}

export function drawForgeFire(brush, x, z, time, tools) {
  const f = hearth(brush, x, z, tools),
    { mix, P } = tools;
  const glow = (Math.sin(time * 2.25) + 0.5 * Math.sin(time * 4.7) + 1.5) / 3;
  f.mark(0, 0.98, -0.28, 0.61, 0.33, 0.055, ember, { soft: 0.94, opacity: 0.36 + 0.12 * glow, bias: 0.055 });
  for (const [i, [u, width, fuel]] of [
    [-0.37, 0.1, 0.6],
    [-0.13, 0.16, 1.04],
    [0.015, 0.093, 0.49],
    [0.32, 0.145, 0.83],
  ].entries()) {
    const beat = 0.5 + 0.5 * Math.sin(time * (3.4 + i * 0.37) + i * 3.19);
    const h = 0.075 + (0.07 + beat * 0.22) * fuel;
    const z = 0.12 + (0.5 + 0.5 * Math.cos(i * 3.7)) * 0.09;
    const lean = 0.034 + 0.078 * Math.sin(i * 5.2 + time * 2.03);
    f.mark(u, 0.871, z, 0.112, 0.076, 0.064, mix(ember, P.amber, 0.38 + beat * 0.26), { bias: 0.073 });
    f.face(
      [
        [u - width, 0.864, z],
        [u + width * 0.88, 0.864, z],
        [u + 0.04, 0.86 + h * 0.64, z],
        [u + lean, 0.86 + h, z],
        [u - width * 0.66, 0.86 + h * 0.43, z],
      ],
      mix(0xe36829, 0xffaf4d, beat),
      0.079,
    );
    f.face(
      [
        [u - 0.042, 0.869, z + 0.014],
        [u + 0.045, 0.869, z + 0.014],
        [u + lean * 0.45, 0.878 + h * 0.55, z + 0.014],
      ],
      0xffca6d,
      0.105,
    );
  }
  for (let i = 0; i < 2; i++) {
    const progress = (time * (0.43 - i * 0.09) + i * 0.48) % 1;
    if (progress > 0.7) continue;
    f.mark(
      -0.22 + i * 0.41 + 0.065 * Math.sin(progress * 8 + i),
      1.06 + progress * 0.53,
      0.12,
      0.018,
      0.032,
      0.015,
      P.amber,
      { bias: 0.1, opacity: Math.sin((progress / 0.7) * Math.PI) * 0.88 },
    );
  }
}
