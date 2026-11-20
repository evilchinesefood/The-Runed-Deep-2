// Each working leaves a different surface under the Wayfarer's boots.
// The colours are slate, wet shale, rust, and sawdust in the same coarse palette.
export const rockBeds = {
  entry: [0x35444e, 0x536068, 0x424454, 0x657079],
  timber: [0x383f45, 0x625749, 0x403f4b, 0x73685e],
  sump: [0x243943, 0x48636a, 0x34464e, 0x597478],
  ore: [0x343843, 0x60545c, 0x494052, 0x796976],
  loading: [0x343f47, 0x5b5b54, 0x40424e, 0x706d68],
  crib: [0x303a48, 0x535361, 0x403d50, 0x6f6571],
  drive: [0x303c47, 0x545856, 0x3f404b, 0x64616a],
  brake: [0x283b44, 0x48595c, 0x344551, 0x5e6b75],
  lift: [0x283443, 0x494f57, 0x3b3c4e, 0x5e5f70],
  tunnel: [0x303c48, 0x485963, 0x3b4052, 0x626d78],
};

export function paintRoomGround(plan, well, brush, rng, { P, mix, beam, brushFace }) {
  const { kind, room, anchor } = plan;
  const machine = plan.device;
  const x = machine?.x ?? anchor.x,
    z = machine?.y ?? anchor.z;
  // Orient the wear from the equipment into the open part of the chamber.
  const guideX = anchor.x + (kind === "drive" ? 0.54 : 0.59);
  const guideZ = anchor.z + (kind === "drive" ? 0.47 : 0.4);
  const angle = machine ? Math.atan2(guideZ - z, guideX - x) : Math.atan2(room.cy - z, room.cx - x);
  const nx = Math.cos(angle),
    nz = Math.sin(angle);
  const pos = (u, v, h = 0.022) => [x + nx * u - nz * v, h, z + nz * u + nx * v];
  const ink = (layer) => ({ layer, soft: 0.11 });
  const floor = ink(0.29),
    accent = ink(0.32);
  const face = (points, col, layer = 0.27) =>
    brushFace(
      points.map(([u, v]) => pos(u, v)),
      col,
      (...m) => brush.splat(...m),
      ink(layer),
      0.049,
    );
  const line = (a, b, r, col, opts = accent) => beam(brush, ...pos(...a), ...pos(...b), r, col, opts);

  if (kind === "sump") {
    // A dark contour, one mass of standing water, then broken horizontal reflections.
    const water = [
      [-0.7, -0.6],
      [0.12, -0.74],
      [0.72, -0.62],
      [1.46, -0.76],
      [2, -0.57],
      [2.65, -0.33],
      [2.43, 0.02],
      [2.53, 0.26],
      [1.86, 0.5],
      [0.98, 0.45],
      [0.49, 0.75],
      [-0.51, 0.65],
      [-0.82, 0.26],
    ];
    face(
      water.map(([u, v]) => [u * 1.04, v * 1.08]),
      0x293a48,
    );
    face(water, 0x314e5a, 0.28);
    face(
      [
        [0.09, -0.36],
        [0.84, -0.52],
        [1.42, -0.47],
        [2.09, -0.22],
        [1.72, -0.04],
        [0.76, 0.2],
        [0.32, 0.07],
      ],
      0x3a5d66,
      0.29,
    );
    for (let i = 0; i < 17; i++) {
      const u = 0.1 + rng() * 2.04,
        v = (rng() - 0.5) * 0.7;
      brush.splat(
        ...pos(u, v, 0.029),
        0.09 + rng() * 0.23,
        0.011,
        i % 4 === 0 ? 0.025 : 0.014,
        i % 4 === 0 ? 0x779294 : 0x50757d,
        { ...accent, angle: Math.PI / 4 },
      );
    }
  } else if (kind === "entry" || kind === "timber") {
    face(
      [
        [-0.45, -0.55],
        [0.7, -0.7],
        [1.73, -0.47],
        [2.1, -0.05],
        [1.55, 0.34],
        [0.39, 0.63],
        [-0.55, 0.22],
      ],
      kind === "entry" ? 0x514e48 : 0x605347,
    );
    if (kind === "entry") {
      // Short split duckboards bridge the damp margin at the pithead.
      for (let i = 0; i < 4; i++) {
        const u = 0.43 + i * 0.3,
          v = 0.17 * Math.sin(i * 1.6);
        face(
          [
            [u - 0.11, -0.65 + v],
            [u + 0.07, -0.7 + v],
            [u + 0.14, 0.59],
            [u - 0.09, 0.55],
          ],
          i % 2 ? 0x5f5148 : 0x685749,
          0.3,
        );
        line([u - 0.08, -0.5 + v], [u - 0.06, 0.49], 0.018, 0x82705a);
      }
    } else {
      for (let i = 0; i < 27; i++) {
        const u = rng() * 1.83,
          v = (rng() - 0.5) * 1.12;
        brush.splat(
          ...pos(u, v, 0.026),
          0.045 + 0.09 * rng(),
          0.012,
          0.018 + 0.025 * rng(),
          [0x927456, 0x756247, 0xa88a64][i % 3],
          { ...accent, angle: rng() * 2 },
        );
      }
    }
  } else if (kind === "ore" || kind === "crib" || kind === "loading") {
    const ore = kind === "ore",
      rubble = kind === "crib";
    const deep = ore ? 0x453d46 : rubble ? 0x42414d : 0x444546;
    const light = ore ? 0xaa7960 : rubble ? 0x72717c : 0x756351;
    face(
      [
        [-0.6, -0.42],
        [0.15, -0.64],
        [1.07, -0.51],
        [1.84, -0.22],
        [1.42, 0.02],
        [1.84, 0.35],
        [0.45, 0.41],
        [-0.63, 0.25],
      ],
      deep,
    );
    for (let i = 0; i < 16; i++) {
      const u = rng() * 1.64,
        v = (rng() - 0.5) * 0.85,
        s = (rubble ? 0.075 : 0.036) + rng() * 0.06;
      const base = pos(u, v, 0.032);
      brush.splat(...base, s * 1.45, s * 0.33, s * 0.73, mix(deep, light, 0.55), floor);
      brush.splat(
        base[0] - 0.012,
        base[1] + s * 0.23,
        base[2],
        s * 0.84,
        0.013,
        s * 0.38,
        mix(deep, light, 0.86),
        accent,
      );
    }
    if (kind === "loading") {
      for (const v of [-0.45, 0.45]) {
        line([0.54, v], [2.55, v - 0.09], 0.058, 0x343a40, floor);
        line([1.28, v - 0.03], [2.34, v - 0.09], 0.02, 0x83817a);
      }
    }
  } else if (kind === "drive" || kind === "brake") {
    // A low cable disappears into a worn groove between the drum and the
    // counterweight. Leave the walking surface and combat marks above it.
    const gap = Math.hypot(guideX - x, guideZ - z);
    for (let u = 0.32; u < gap; u += 0.42) {
      const end = Math.min(u + 0.43, gap);
      line([u, 0.04], [end, 0.04], 0.049, 0x30363c, floor);
      line([u, 0.055], [end, 0.055], 0.022, 0x77746d, accent);
    }
    if (kind === "drive") {
      // Oak sleepers take the load of the drum. Their blunt ends catch the lamplight.
      for (let i = 0; i < 5; i++) {
        const u = -0.68 + i * 0.31,
          end = 0.82 + 0.09 * Math.sin(i * 1.72);
        face(
          [
            [u - 0.12, -end],
            [u + 0.12, -end + 0.03],
            [u + 0.14, end],
            [u - 0.13, end - 0.04],
          ],
          i % 2 ? 0x5f504b : 0x524946,
        );
        line([u - 0.11, -end + 0.15], [u - 0.1, end - 0.08], 0.019, 0x8c725d);
      }
    } else {
      face(
        [
          [-0.67, -0.71],
          [0.64, -0.67],
          [0.83, 0.33],
          [0.49, 0.76],
          [-0.73, 0.62],
        ],
        0x3a434a,
      );
      for (const v of [-0.24, 0.24]) {
        line([-0.35, v], [1.89, v], 0.057, 0x2a3542, floor);
        line([0.06, v - 0.037], [1.8, v - 0.037], 0.021, 0x72787a);
      }
      for (let i = 0; i < 5; i++) {
        line([0.18 + i * 0.37, -0.23], [0.13 + i * 0.37, 0.2], 0.04, 0x4c555a);
      }
    }
  } else if (kind === "lift") {
    // Iron plates lead from the signal bell to the broken cage.
    const dx = well.x - x,
      dz = well.z - z,
      len = Math.hypot(dx, dz) || 1;
    for (let i = 0; i < 4; i++) {
      const f = (i + 0.35) / 4,
        px = x + dx * f,
        pz = z + dz * f;
      beam(
        brush,
        px - (0.36 * dz) / len,
        0.026,
        pz + (0.36 * dx) / len,
        px + (0.36 * dz) / len,
        0.026,
        pz - (0.36 * dx) / len,
        0.089,
        i % 2 ? 0x434c53 : 0x50575a,
        floor,
      );
    }
  }
}
