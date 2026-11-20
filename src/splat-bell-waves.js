// Keep the drawn edge on the exact set of floor tiles the simulation marked.
// A column, a bend in the gallery, or an unexplored tile clips the band.
const tollEdges = new WeakMap();
const sides = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
function perimeter(intent) {
  if (tollEdges.has(intent)) return tollEdges.get(intent);
  const occupied = new Set(intent.tiles.map(({ x, y }) => x + "," + y));
  const edges = intent.tiles.map(({ x, y }) => sides.filter(([dx, dy]) => !occupied.has(x + dx + "," + (y + dy))));
  tollEdges.set(intent, edges);
  return edges;
}

export function drawTollWarning(brush, foe, view, time) {
  const intent = foe.intent;
  const edges = perimeter(intent);
  const pulse = view.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(time * 3.2);
  const line = { layer: 1.815, soft: 0.12 };
  const wash = { layer: 1.76, soft: 0.56, opacity: 0.28 + 0.1 * pulse };
  for (let i = 0; i < intent.tiles.length; i++) {
    const { x, y: z } = intent.tiles[i];
    if (!view.contains(x, z) || !view.known.has(x + "," + z)) continue;
    brush.splat(x, 0.029, z, 0.48, 0.012, 0.48, 0xdf8256, wash);
    for (const [dx, dz] of edges[i]) {
      const mx = x + dx * 0.465,
        mz = z + dz * 0.465;
      brush.stroke(mx - dz * 0.45, 0.042, mz + dx * 0.45, mx + dz * 0.45, 0.042, mz - dx * 0.45, 0.033, 0xe29b66, line);
      brush.stroke(mx - dz * 0.21, 0.045, mz + dx * 0.21, mx + dz * 0.21, 0.045, mz - dx * 0.21, 0.019, 0xffdfa0, line);
    }
    // The strip traces the circular sound front within the outlined tiles.
    // Clip it at their borders, even when a neighboring tile is unseen.
    const dx = x - foe.x,
      dz = z - foe.y,
      distance = Math.hypot(dx, dz) || 1;
    const ux = dx / distance,
      uz = dz / distance,
      radius = intent.radius ?? distance;
    const cx = foe.x + ux * radius,
      cz = foe.y + uz * radius;
    const inside = (v, center) => Math.min(center + 0.445, Math.max(center - 0.445, v));
    brush.stroke(
      inside(cx - uz * 0.45, x),
      0.046,
      inside(cz + ux * 0.45, z),
      inside(cx + uz * 0.45, x),
      0.046,
      inside(cz - ux * 0.45, z),
      0.027,
      0xffc080,
      line,
    );
  }
}

export function drawBellWave(brush, e, view, time) {
  const p = Math.max(0, Math.min(1, (time - e.time) / e.life));
  const toll = e.kind === "toll";
  const line = { layer: 1.83, soft: 0.19, opacity: Math.min(1, p * 12, (1 - p) * 2.7) };
  // A short front passes across each affected tile, perpendicular to the
  // impact. Empty or occluded space between the struck tiles stays clear.
  for (const { x, y: z } of e.tiles) {
    if (!view.known.has(x + "," + z) || !view.contains(x, z)) continue;
    const dx = x - e.x,
      dz = z - e.z,
      len = Math.hypot(dx, dz);
    if (!len) continue;
    const front = toll ? p : (p * 4.25 - len + 0.8) / 1.65;
    if (front < 0 || front > 1) continue;
    const ux = dx / len,
      uz = dz / len,
      travel = (front - 0.48) * 0.72;
    const cx = x + ux * travel,
      cz = z + uz * travel;
    const reach = 0.3 + 0.11 * Math.sin(Math.PI * front);
    brush.stroke(
      cx - uz * reach,
      0.065,
      cz + ux * reach,
      cx + uz * reach,
      0.065,
      cz - ux * reach,
      0.048,
      toll ? 0xffc58b : 0xf5d783,
      line,
    );
    brush.stroke(
      cx - ux * 0.13 - uz * 0.17,
      0.048,
      cz - uz * 0.13 + ux * 0.17,
      cx - ux * 0.13 + uz * 0.17,
      0.048,
      cz - uz * 0.13 - ux * 0.17,
      0.025,
      toll ? 0xc17758 : 0x88c2b2,
      line,
    );
    const rise = 0.07 + 0.23 * Math.sin(front * Math.PI);
    brush.splat(cx + uz * 0.24, rise, cz - ux * 0.24, 0.033, 0.048, 0.033, toll ? 0xbca892 : 0xddcea3, line);
  }
  if (!toll) {
    const r = 0.08 + 0.5 * p;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        b = ((i + 0.82) * Math.PI) / 6;
      brush.stroke(
        e.x + r * Math.cos(a),
        0.075,
        e.z + r * Math.sin(a),
        e.x + r * Math.cos(b),
        0.075,
        e.z + r * Math.sin(b),
        0.032,
        0xf9d483,
        line,
      );
    }
  }
}
