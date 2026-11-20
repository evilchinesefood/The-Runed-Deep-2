import { bellGuide } from "./bell-route.js";

const steps = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export function planBellGuides(run, rooms) {
  const direction = bellGuide(run),
    anchors = [],
    cues = [];
  const walkable = (x, z) => run.tiles[z]?.[x] === ".";
  const clear = (x, z) =>
    run.devices.every((d) => Math.hypot(d.x - x, d.y - z) > 1.0) &&
    rooms.every((p) => Math.hypot(x - p.anchor.x, z - p.anchor.z) > 0.95);
  // Follow each room's shortest physical route. Mark the first turn out of
  // every chamber, then space the other hangers along the connected shafts.
  const starts = [
    run.spawn,
    ...rooms.filter((p) => p.kind !== "bell-belfry").map((p) => ({ x: p.room.cx, y: p.room.cy })),
  ];
  for (const start of starts) {
    let x = start.x,
      z = start.y,
      previous = null,
      since = 8;
    for (let g = direction(x, z); g && g.distance > 2; g = direction(x, z)) {
      const bend = previous && (previous.dx !== g.dx || previous.dy !== g.dy);
      if (
        clear(x, z) &&
        since >= 2.0 &&
        (since >= 5 || bend) &&
        anchors.every((p) => Math.hypot(p.x - x, p.z - z) > 2.3)
      ) {
        anchors.push({ x, z });
        since = 0;
        const wall = steps.find(([dx, dz]) => !walkable(x + dx, z + dz)) ?? [-g.dy, g.dx];
        cues.push({ x, z, dx: g.dx, dz: g.dy, distance: g.distance, ox: wall[0] * 0.36, oz: wall[1] * 0.36 });
      }
      x += g.dx;
      z += g.dy;
      previous = g;
      since++;
    }
  }
  return cues;
}

export function paintGuideBracket(brush, cue, { beam, feet }) {
  const { x, z, ox, oz } = cue,
    px = x + ox,
    pz = z + oz;
  feet(brush, px, pz, 0.19, 0.16);
  beam(brush, px, 0.05, pz, px + 0.04, 1.28, pz, 0.056, 0x4a413b);
  beam(brush, px + 0.025, 0.08, pz + 0.012, px + 0.063, 1.26, pz + 0.012, 0.023, 0x8b7255);
  beam(brush, px + 0.04, 1.25, pz, x, 1.27, z, 0.047, 0x6f776a);
  beam(brush, px + 0.034, 0.99, pz, x, 1.23, z, 0.024, 0x5e655e);
  brush.splat(x, 1.27, z, 0.066, 0.045, 0.063, 0xb8a277, { soft: 0.16 });
}
export function paintGuideMotion(brush, cue, time, { beam }, still = false) {
  const { x, z, dx, dz, distance } = cue;
  // The first tilt is always towards the next navigable tile, even at rest.
  // Pulses arrive after the same floor-distance delay in neighboring rooms.
  const cycle = (((time - distance * 0.038) % 3.2) + 3.2) % 3.2;
  const ring = still ? 0 : 0.45 * Math.exp(-cycle * 1.6) * Math.sin(cycle * 9);
  const swing = 0.3 + ring * 0.55;
  const at = (t) => [x + dx * swing * t * t, 1.24 - 0.75 * t, z + dz * swing * t * t];
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5,
      pos = at(t),
      wide = i % 2 ? 0.035 : 0.055;
    brush.splat(...pos, wide, 0.096, 0.041, 0x424d4a, { soft: 0.14 });
    brush.splat(
      pos[0] + 0.011,
      pos[1] + 0.028,
      pos[2] + 0.019,
      wide * 0.43,
      0.042,
      0.023,
      i % 2 ? 0x899581 : 0xad9e70,
      { bias: 0.04, soft: 0.13 },
    );
  }
  const end = at(1),
    tip = [end[0] + dx * 0.13, end[1] - 0.12, end[2] + dz * 0.13];
  beam(brush, ...end, ...tip, 0.068, 0xd7b476);
  if (still) return;
  for (let i = 0; i < 5; i++) {
    const age = cycle - i * 0.105;
    if (age < 0 || age > 1.18) continue;
    const travel = 0.14 + i * 0.055 + age * 0.42;
    const width = 0.023 + (i % 2) * 0.008;
    brush.splat(
      x + dx * travel + dz * 0.06 * Math.sin(i * 3.6),
      1.19 - age * age * 0.74 - i * 0.05,
      z + dz * travel - dx * 0.06 * Math.sin(i * 3.6),
      width,
      width * 1.36,
      width,
      0xdac599,
      { opacity: 0.71 * (1 - age / 1.28), soft: 0.53 },
    );
  }
}
