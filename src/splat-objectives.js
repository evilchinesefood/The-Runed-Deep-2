// The glass centers are shared with the mine's light and reflection pass.
function winchLamp(d) {
  return { x: d.x - 0.46, y: 1.04, z: d.y + 0.24, power: 1 };
}
function liftLamps(well) {
  return [
    { x: well.x - 0.8, y: 1.48, z: well.z + 0.2, power: 1 },
    { x: well.x + 0.85, y: 1.66, z: well.z - 0.05, power: 1 },
  ];
}
export function objectiveLights(d, well) {
  if (d?.kind === "winch") return [winchLamp(d)];
  if (d?.kind === "lift" && well) return liftLamps(well);
  return [];
}

const ironDab = { soft: 0.1 };
const fine = { soft: 0.09, bias: 0.028 };
const tau = Math.PI * 2;

// A chimney, bail, vented roof, and wire cage make the small flame legible
// against both the machinery and the actor. The halo is a separate light pass.
function oilLamp(brush, lamp, heat, helpers, shutter) {
  const { P, beam, boxFaces, brushFace, mix } = helpers,
    { x, y, z } = lamp;
  const brass = mix(P.rust, P.brass, 0.35 + heat * 0.35);
  const shade = mix(0x743b32, 0xdd9348, heat),
    glass = mix(0x9c4b34, 0xffbf65, heat);
  const wick = mix(0xd27043, shutter === undefined ? 0xffedb3 : 0xffffdb, heat);
  beam(brush, x, y + 0.19, z, x, y + 0.3, z, 0.02, P.iron);
  // The bowed handle remains visibly open between its two ends.
  beam(brush, x - 0.085, y + 0.14, z, x - 0.075, y + 0.22, z, 0.019, P.iron);
  beam(brush, x - 0.075, y + 0.22, z, x + 0.008, y + 0.25, z, 0.018, brass);
  beam(brush, x + 0.008, y + 0.25, z, x + 0.083, y + 0.19, z, 0.018, P.iron);
  boxFaces(brush, x, y - 0.164, z, 0.119, 0.09, 0.051, brass, P.iron, P.ink);
  boxFaces(brush, x, y - 0.104, z, 0.086, 0.07, 0.204, glass, glass, shade);
  const opening = shutter ?? 0;
  brush.splat(x + 0.025, y - 0.017, z + 0.07, 0.042 + opening * 0.026, 0.07 + opening * 0.026, 0.021, wick, {
    soft: 0.1,
    bias: 0.048,
  });
  brush.splat(x + 0.044, y - 0.044, z + 0.07, 0.023, 0.042, 0.017, mix(wick, 0xffefbc, 0.31), fine);
  // The winch linkage rolls the copper shutter up. A pilot light remains
  // visible below its lip even when the ratchet has not yet caught.
  if (shutter !== undefined && shutter < 1) {
    const bottom = y + 0.087 - 0.126 * (1 - shutter),
      top = y + 0.094,
      w = 0.087,
      h = 0.074;
    const put = (...mark) => brush.splat(...mark),
      overlay = { bias: 0.095 };
    brushFace(
      [
        [x - w, bottom, z + h],
        [x + w, bottom, z + h],
        [x + w, top, z + h],
        [x - w, top, z + h],
      ],
      0x87533c,
      put,
      overlay,
      0.021,
    );
    brushFace(
      [
        [x + w, bottom, z + h],
        [x + w, bottom, z - h],
        [x + w, top, z - h],
        [x + w, top, z + h],
      ],
      0x633f37,
      put,
      overlay,
      0.021,
    );
    beam(brush, x - w, bottom, z + h, x + w, bottom, z + h, 0.014, P.copper, overlay);
  }
  for (const side of [-1, 1]) {
    beam(brush, x + side * 0.102, y - 0.113, z + 0.064, x + side * 0.095, y + 0.095, z + 0.064, 0.012, P.iron, fine);
  }
  boxFaces(brush, x, y + 0.092, z, 0.122, 0.097, 0.044, P.iron, brass, P.ink);
  brush.splat(x, y + 0.145, z, 0.096, 0.048, 0.076, P.iron, ironDab);
  brush.splat(x, y + 0.166, z, 0.048, 0.033, 0.047, brass, ironDab);
}

// The brake wheel's outside edge is an open polygon; the rim and spokes share
// the axle so activating the lever turns the teeth, winding drum and handle.
function brakeWheel(brush, x, y, z, r, turn, helpers) {
  const { P, beam, mix } = helpers;
  const at = (part, rad = r, offset = 0) => [x + offset, y + Math.sin(part) * rad, z + Math.cos(part) * rad];
  const n = 10,
    step = tau / n;
  for (let i = 0; i < n; i++) {
    const a = turn + i * step,
      b = a + step;
    beam(brush, ...at(a), ...at(b), 0.047, P.ink);
    beam(brush, ...at(a, r, 0.018), ...at(b, r, 0.018), 0.031, Math.sin(a) > 0 ? P.steel : P.iron);
    beam(brush, ...at(a, r - 0.007, 0.012), ...at(a, r + 0.064, 0.012), 0.043, mix(P.iron, P.rust, 0.28));
    if (i % 2 === 0) {
      beam(brush, ...at(a, 0.057, 0.017), ...at(a + 0.09, r - 0.01, 0.017), 0.028, P.iron);
      beam(brush, ...at(a, 0.082, 0.036), ...at(a + 0.09, r - 0.031, 0.036), 0.012, P.steel, fine);
    }
  }
  brush.splat(x + 0.026, y, z, 0.077, 0.095, 0.096, P.ink, ironDab);
  brush.splat(x + 0.079, y, z, 0.052, 0.068, 0.067, P.brass, fine);
}
export function paintWinch(brush, d, progress, helpers) {
  const { P, beam, timber, feet, boxFaces, mix } = helpers;
  const x = d.x,
    z = d.y,
    p = Math.max(0, Math.min(1, progress));
  feet(brush, x, z, 0.73, 0.46);
  // Two low sled runners and splayed bearing supports carry a cable-wrapped barrel.
  for (const side of [-1, 1]) {
    boxFaces(brush, x + side * 0.29, 0.025, z, 0.089, 0.39, 0.083, P.timber, P.timberBlack, P.iron);
    timber(brush, [x + side * 0.31, 0.1, z + 0.27], [x + side * 0.29, 0.69, z - 0.014], 0.081);
    timber(brush, [x + side * 0.31, 0.1, z - 0.28], [x + side * 0.29, 0.69, z - 0.014], 0.075);
    beam(brush, x + side * 0.29, 0.55, z + 0.07, x + side * 0.29, 0.66, z - 0.05, 0.092, P.iron);
  }
  const h = 0.65;
  brush.splat(x - 0.013, h, z, 0.412, 0.21, 0.202, P.ink, ironDab);
  brush.splat(x - 0.02, h + 0.012, z, 0.352, 0.18, 0.177, P.timber, ironDab);
  for (let i = 0; i < 6; i++) {
    const ax = x - 0.244 + i * 0.079;
    brush.splat(ax, h + 0.007, z, 0.033, 0.177, 0.176, i % 2 ? P.rust : P.woodLight, ironDab);
    beam(brush, ax, h + 0.148, z + 0.088, ax + 0.035, h + 0.089, z + 0.15, 0.015, P.cutWood, fine);
  }
  for (const s of [-1, 1]) brush.splat(x + s * 0.296, h + 0.009, z, 0.042, 0.219, 0.215, P.iron, ironDab);
  const turn = 0.66 + p * 2.83;
  brakeWheel(brush, x + 0.385, h, z, 0.315, turn, helpers);
  // The catch folds over the near edge of the wheel. Its painted face is
  // hidden under the steel bearing until the wheel passes the last tooth.
  const seat = Math.min(1, Math.max(0, (p - 0.46) / 0.54));
  const tabX = x + 0.446,
    pivotY = h + 0.273,
    pivotZ = z + 0.19;
  const tipY = pivotY + 0.07 - 0.153 * seat,
    tipZ = pivotZ - 0.062 - 0.17 * seat;
  beam(brush, tabX, pivotY, pivotZ, tabX + 0.008, tipY, tipZ, 0.045, P.brass, { bias: 0.048 });
  brush.splat(tabX + 0.019, pivotY, pivotZ, 0.027, 0.04, 0.039, P.steel, fine);
  if (seat > 0.1) {
    const side = tabX + 0.027,
      span = 0.188 * seat;
    const put = (...mark) => brush.splat(...mark);
    helpers.brushFace(
      [
        [side, tipY + 0.03, tipZ],
        [side, tipY + 0.069, tipZ + span],
        [side, tipY - 0.027, tipZ + span],
        [side, tipY - 0.087, tipZ + 0.042 * seat],
      ],
      P.turquoise,
      put,
      { bias: 0.11 },
      0.02,
    );
    beam(brush, side, tipY + 0.03, tipZ, side, tipY + 0.069, tipZ + span, 0.012, 0xb6e1c9, { bias: 0.12 });
  }
  // A broad dogleg crank settles against the lower brake shoe when engaged.
  const a = 0.64 + 2.99 * p,
    ry = h + Math.sin(a) * 0.375,
    rz = z + Math.cos(a) * 0.375;
  beam(brush, x + 0.458, h, z, x + 0.5, ry, rz, 0.044, P.ink);
  beam(brush, x + 0.475, h + 0.012, z, x + 0.512, ry + 0.01, rz, 0.03, P.copper);
  beam(brush, x + 0.487, ry, rz, x + 0.65, ry, rz, 0.043, P.timberBlack);
  beam(brush, x + 0.53, ry + 0.004, rz, x + 0.649, ry + 0.004, rz, 0.031, p > 0.7 ? P.brass : P.cutWood);
  // The running cable leaves the drum and passes through a low fixed fairlead.
  beam(brush, x - 0.06, 0.56, z - 0.13, x - 0.14, 0.15, z - 0.43, 0.026, P.iron);
  brush.splat(x - 0.14, 0.13, z - 0.43, 0.105, 0.076, 0.062, P.iron, ironDab);
  const lamp = winchLamp(d);
  timber(brush, [x - 0.41, 0.06, z + 0.095], [x - 0.41, 1.33, z + 0.095], 0.051);
  beam(brush, x - 0.41, 1.32, z + 0.095, lamp.x, lamp.y + 0.29, lamp.z, 0.034, P.iron);
  beam(brush, x - 0.39, 0.71, z + 0.13, x - 0.37, 0.75, z + 0.08, 0.037, mix(P.woodLight, P.amber, 0.28), fine);
  oilLamp(brush, lamp, 0.29 + 0.71 * p, helpers, p);
}

// The covered cage has three-quarter depth and open tall bars. Its broken stay
// leaves the unpowered car slightly askew; the haul cable levels it on the rise.
function liftCar(brush, x, z, p, helpers) {
  const { P, beam, brushFace, mix } = helpers;
  const y = 0.065 + 0.49 * p,
    tilt = (1 - p) * 0.105;
  const at = (u, v, h) => [x + u, y + h + tilt * u, z + v];
  const put = (...mark) => brush.splat(...mark);
  const face = (color, ...coords) =>
    brushFace(
      coords.map((c) => at(...c)),
      color,
      put,
      {},
      0.037,
    );
  const line = (a, b, r, color) => beam(brush, ...at(...a), ...at(...b), r, color);
  face(P.timberBlack, [-0.53, 0.33, 0.05], [0.53, 0.33, 0.05], [0.53, 0.33, -0.055], [-0.53, 0.33, -0.055]);
  face(P.iron, [0.53, -0.35, 0.05], [0.53, 0.33, 0.05], [0.53, 0.33, -0.05], [0.53, -0.35, -0.05]);
  face(P.woodLight, [-0.53, -0.35, 0.05], [0.53, -0.35, 0.05], [0.53, 0.33, 0.05], [-0.53, 0.33, 0.05]);
  // Back boarding stays dark; amber from the two lamps picks up the near edges.
  face(0x493c3c, [-0.46, -0.27, 0.11], [0.46, -0.27, 0.11], [0.46, -0.27, 0.71], [-0.46, -0.27, 0.71]);
  for (const u of [-0.27, -0.02, 0.24]) line([u, -0.265, 0.13], [u, -0.265, 0.69], 0.011, P.timberBlack);
  for (const u of [-0.455, 0.455]) {
    line([u, -0.27, 0.065], [u, -0.27, 0.81], 0.042, P.iron);
    line([u, 0.265, 0.055], [u, 0.265, 0.78], 0.045, P.iron);
  }
  face(P.timber, [-0.46, 0.262, 0.11], [0.46, 0.262, 0.11], [0.46, 0.262, 0.365], [-0.46, 0.262, 0.365]);
  face(P.timberBlack, [0.46, 0.262, 0.1], [0.46, -0.27, 0.1], [0.46, -0.27, 0.37], [0.46, 0.262, 0.37]);
  line([-0.48, 0.28, 0.355], [0.48, 0.28, 0.355], 0.037, P.rust);
  line([-0.42, 0.28, 0.151], [0.12, 0.28, 0.325], 0.027, P.cutWood);
  line([0.12, 0.28, 0.325], [0.43, 0.28, 0.182], 0.025, P.woodLight);
  for (const u of [-0.16, 0.16]) line([u, 0.267, 0.374], [u, 0.267, 0.766], 0.018, P.steel);
  // A slab roof and yoke turn the open bar shape into a suspended mine car.
  face(P.shale, [-0.52, -0.31, 0.81], [0.52, -0.31, 0.81], [0.5, 0.31, 0.76], [-0.5, 0.31, 0.76]);
  for (const u of [-0.3, 0.29]) {
    line([u, -0.276, 0.814], [u, 0.28, 0.773], 0.019, P.iron);
    const rivet = at(u, 0.23, 0.783);
    brush.splat(...rivet, 0.025, 0.018, 0.025, mix(P.steel, P.brass, 0.4), fine);
  }
  line([-0.51, 0.315, 0.76], [0.51, 0.315, 0.76], 0.045, P.iron);
  line([-0.45, 0.32, 0.774], [0.45, 0.32, 0.774], 0.015, mix(P.steel, P.brass, 0.31));
  line([-0.4, -0.02, 0.81], [-0.09, -0.075, 1.005], 0.024, P.iron);
  line([0.4, -0.02, 0.81], [-0.09, -0.075, 1.005], 0.024, P.iron);
  const top = at(-0.09, -0.075, 1.01);
  beam(brush, ...top, x - 0.09, 2.035, z - 0.09, 0.026, P.steel);
  brush.splat(top[0], top[1], top[2], 0.055, 0.056, 0.042, P.brass, ironDab);
}
function sheave(brush, x, y, z, helpers) {
  const { P, beam } = helpers,
    r = 0.214;
  // Seen against the sky through the headframe, so leave open spokes.
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      b = ((i + 1) * tau) / 8;
    const u = [x + Math.cos(a) * r, y + Math.sin(a) * r, z],
      v = [x + Math.cos(b) * r, y + Math.sin(b) * r, z];
    beam(brush, ...u, ...v, 0.043, P.iron);
    if (i < 4) beam(brush, u[0], u[1] + 0.008, u[2] + 0.017, v[0], v[1] + 0.008, v[2] + 0.017, 0.018, P.steel);
    if (i % 2 === 0) beam(brush, x, y, z + 0.015, u[0], u[1], u[2] + 0.015, 0.02, P.rust);
  }
  brush.splat(x, y, z + 0.033, 0.08, 0.079, 0.052, P.iron, ironDab);
  brush.splat(x, y + 0.008, z + 0.069, 0.042, 0.043, 0.024, P.brass, fine);
}
export function paintLift(brush, well, progress, helpers, litMask = 3) {
  const { P, beam, timber, boxFaces, brushFace, feet, mix } = helpers;
  const x = well.x,
    z = well.z,
    p = Math.max(0, Math.min(1, progress));
  feet(brush, x, z, 1.04, 0.79);
  const put = (...mark) => brush.splat(...mark);
  const pit = (u, v) => [x + u, 0.01, z + v];
  brushFace([pit(-0.67, -0.51), pit(0.68, -0.51), pit(0.68, 0.44), pit(-0.67, 0.44)], P.abyss, put, {
    layer: 0.28,
  });
  for (const side of [-1, 1]) {
    const px = x + side * 0.68;
    // Dark end grain, posts and splayed backstays make the hoist a load-bearing frame.
    boxFaces(brush, px, 0.018, z - 0.27, 0.145, 0.167, 0.142, P.shale, P.rock, P.crevice);
    boxFaces(brush, px, 0.14, z - 0.27, 0.101, 0.11, 1.86, P.cutWood, P.timber, P.timberBlack);
    beam(brush, px - 0.055, 0.26, z - 0.151, px - 0.055, 1.89, z - 0.151, 0.02, P.woodLight, fine);
    timber(brush, [px + side * 0.11, 0.07, z + 0.34], [px, 1.69, z - 0.24], 0.081);
    beam(brush, px + side * 0.105, 0.2, z + 0.29, px + side * 0.097, 0.31, z + 0.25, 0.085, P.iron);
    boxFaces(brush, px, 1.77, z - 0.267, 0.106, 0.115, 0.11, P.rust, P.iron, P.ink);
    brush.splat(px + 0.009, 1.824, z - 0.142, 0.032, 0.032, 0.015, P.brass, fine);
  }
  boxFaces(brush, x, 1.961, z - 0.27, 0.905, 0.145, 0.195, P.woodLight, P.timber, P.timberBlack);
  beam(brush, x - 0.86, 2.122, z - 0.121, x + 0.85, 2.119, z - 0.121, 0.021, mix(P.cutWood, P.copper, 0.27), fine);
  // A forked split runs across the hewn top and down its near face.
  const splitZ = z - 0.119;
  beam(brush, x + 0.42, 2.166, z - 0.378, x + 0.29, 2.166, z - 0.126, 0.028, P.timberBlack, { bias: 0.065 });
  brushFace(
    [
      [x + 0.31, 2.16, splitZ],
      [x + 0.27, 2.16, splitZ],
      [x + 0.178, 2.079, splitZ],
      [x + 0.211, 2.076, splitZ],
      [x + 0.127, 1.982, splitZ],
      [x + 0.24, 2.086, splitZ],
      [x + 0.204, 2.09, splitZ],
    ],
    P.timberBlack,
    put,
    { bias: 0.065 },
    0.02,
  );
  beam(brush, x + 0.289, 2.148, splitZ + 0.004, x + 0.212, 2.095, splitZ + 0.004, 0.014, P.cutWood, {
    bias: 0.069,
  });
  for (const u of [-0.72, 0.68]) {
    boxFaces(brush, x + u, 1.961, z - 0.27, 0.049, 0.149, 0.2, P.steel, P.iron, P.ink);
    brush.splat(x + u, 2.049, z - 0.11, 0.021, 0.021, 0.013, P.brass, fine);
  }
  timber(brush, [x - 0.64, 1.64, z - 0.25], [x - 0.32, 1.973, z - 0.25], 0.048);
  // The opposite diagonal snapped. Pale, offset fracture faces remain after the lift rises.
  timber(brush, [x + 0.66, 1.56, z - 0.235], [x + 0.454, 1.801, z - 0.213], 0.057);
  timber(brush, [x + 0.378, 1.895, z - 0.22], [x + 0.277, 1.989, z - 0.24], 0.057);
  beam(brush, x + 0.469, 1.785, z - 0.212, x + 0.398, 1.856, z - 0.207, 0.022, P.cutWood);
  beam(brush, x + 0.458, 1.789, z - 0.193, x + 0.43, 1.857, z - 0.183, 0.011, P.brass);
  beam(brush, x + 0.384, 1.891, z - 0.199, x + 0.409, 1.853, z - 0.182, 0.016, P.cutWood);
  sheave(brush, x - 0.09, 2.117, z - 0.025, helpers);
  // The slack safety chain hangs off the broken stay, apart from the working suspension.
  const cx = x + 0.5,
    cz = z - 0.105;
  beam(brush, cx, 1.778, cz, cx + 0.049, 1.519, cz + 0.012, 0.02, P.iron);
  for (let j = 0; j < 3; j++) {
    const q = 1.525 - j * 0.076;
    brush.splat(cx + 0.049, q, cz + 0.025, 0.034, 0.052, 0.022, P.steel, ironDab);
    brush.splat(cx + 0.052, q + 0.001, cz + 0.038, 0.016, 0.03, 0.012, P.ink, fine);
  }
  liftCar(brush, x, z, p, helpers);
  // A short ramp sits on the edge of the shaft. It does not project onto the interaction square.
  boxFaces(brush, x, 0.01, z + 0.491, 0.51, 0.095, 0.075, P.woodLight, P.iron, P.timberBlack);
  for (const u of [-0.32, 0.31]) beam(brush, x + u, 0.083, z + 0.43, x + u, 0.082, z + 0.567, 0.024, P.iron);
  const fixtures = liftLamps(well);
  for (let i = 0; i < fixtures.length; i++) {
    const l = fixtures[i],
      side = i === 0 ? -1 : 1,
      py = l.y + 0.285;
    beam(brush, x + side * 0.678, py - 0.06, z - 0.17, l.x, py, l.z, 0.035, P.iron);
    beam(brush, x + side * 0.68, py - 0.22, z - 0.17, l.x, py, l.z, 0.02, P.rust);
    const heat = (litMask & (1 << i)) !== 0 || p > 0 ? 1 : i === 0 ? 0.54 : 0.28;
    oilLamp(brush, l, heat, helpers);
    // Local warm trim picks out the near timber edge beside the practical lamp.
    const tint = mix(P.woodLight, P.amber, heat * 0.59);
    beam(brush, x + side * 0.64, l.y - 0.26, z - 0.153, x + side * 0.64, l.y + 0.11, z - 0.153, 0.019, tint, fine);
  }
}
export function paintSignal(brush, d, helpers) {
  const { P, beam, boxFaces } = helpers,
    x = d.x - 0.37,
    z = d.y - 0.28;
  boxFaces(brush, x, 0.012, z, 0.13, 0.104, 0.095, P.shale, P.rock, P.crevice);
  beam(brush, x, 0.09, z, x, 0.351, z, 0.031, P.iron);
  const px = x + (d.active ? 0.082 : -0.071),
    pz = z + 0.025;
  beam(brush, x, 0.3, z, px, 0.46, pz, 0.03, P.steel);
  beam(brush, px - 0.043, 0.462, pz, px + 0.045, 0.462, pz, 0.027, d.active ? P.turquoise : P.brass);
}
