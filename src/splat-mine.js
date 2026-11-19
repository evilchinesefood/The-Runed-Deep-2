// A point-painted mine. Every mark is an ellipsoid in world space.
const P = {
  abyss: 0x131e31,
  crevice: 0x202c42,
  ink: 0x223346,
  rock: 0x34455d,
  shale: 0x475d71,
  ridge: 0x637a85,
  lip: 0x869596,
  violet: 0x4e4c63,
  oxide: 0x776468,
  mineral: 0x7a9899,
  ground: 0x455560,
  groundShade: 0x374751,
  groundLight: 0x61747a,
  pool: 0x2d4854,
  wet: 0x829e9e,
  moss: 0x7b886b,
  timberBlack: 0x392f34,
  timber: 0x775648,
  woodLight: 0xad7a57,
  cutWood: 0xc69b6d,
  iron: 0x33414d,
  steel: 0x778996,
  silver: 0xb3b8ae,
  rust: 0xa46749,
  brass: 0xdba76a,
  copper: 0xd48654,
  amber: 0xffb257,
  flame: 0xffe7a8,
  turquoise: 0x70c1bc,
};
const GROUND = { layer: 0, soft: 0.13 };
const METAL = { soft: 0.12 };
const SHADOW = { layer: 0, soft: 0.38, opacity: 0.65 };
const TRACK = { layer: 1, soft: 0.13 };
const key = (x, z) => x + "," + z;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const mix = (a, b, t) => {
  const one = (shift) => Math.round(((a >>> shift) & 255) * (1 - t) + ((b >>> shift) & 255) * t);
  return (one(16) << 16) | (one(8) << 8) | one(0);
};

function random(seed) {
  let state = 2166136261;
  for (const c of String(seed)) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// A narrow opaque core gives a hewn beam or an iron rail a solid silhouette.
function beam(brush, x1, y1, z1, x2, y2, z2, r, color, options = METAL) {
  const dx = x2 - x1,
    dy = y2 - y1,
    dz = z2 - z1,
    flat = Math.hypot(dx, dz),
    length = Math.hypot(flat, dy);
  if (length < 0.001) return;
  brush.splat((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, length * 0.6, r, r, color, {
    ...options,
    angle: Math.atan2(-dz, dx),
    tilt: Math.atan2(dy, flat),
  });
}
function timber(brush, a, b, r) {
  beam(brush, ...a, ...b, r * 1.13, P.timberBlack);
  beam(
    brush,
    a[0] - 0.018,
    a[1] + 0.015,
    a[2] + 0.01,
    b[0] - 0.018,
    b[1] + 0.015,
    b[2] + 0.01,
    r * 0.86,
    P.timber,
  );
  beam(
    brush,
    a[0] - 0.031,
    a[1] + 0.035,
    a[2] + 0.016,
    b[0] - 0.031,
    b[1] + 0.035,
    b[2] + 0.016,
    Math.max(0.011, r * 0.22),
    P.woodLight,
  );
}
// Sweep an authored contour with connected oblong splats. Each mark stays on
// its world-space rock or wood surface, including sloping facets and cliff tops.
const projectedUp = (p) => 0.829038 * p[1] - 0.395409 * (p[0] + p[2]);
const alongScreen = (p) => p[0] - p[2];
function brushFace(points, color, put, opts = {}, step = 0.044) {
  const heights = points.map(projectedUp),
    lo = Math.min(...heights),
    hi = Math.max(...heights);
  if (hi - lo < 0.002) return;
  const count = Math.max(1, Math.ceil((hi - lo) / step)),
    interval = (hi - lo) / count;
  for (let j = 0; j < count; j++) {
    const h = lo + (j + 0.5) * interval;
    let l = null,
      r = null;
    for (let i = 0; i < points.length; i++) {
      const n = (i + 1) % points.length;
      if (heights[i] < h === heights[n] < h) continue;
      const a = points[i],
        b = points[n],
        t = (h - heights[i]) / (heights[n] - heights[i]);
      const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      if (!l || alongScreen(q) < alongScreen(l)) l = q;
      if (!r || alongScreen(q) > alongScreen(r)) r = q;
    }
    if (!l || !r) continue;
    const dx = r[0] - l[0],
      dy = r[1] - l[1],
      dz = r[2] - l[2],
      flat = Math.hypot(dx, dz),
      length = Math.hypot(flat, dy);
    const sections = Math.max(1, Math.ceil(length / 0.52));
    for (let i = 0; i < sections; i++) {
      const t = (i + 0.5) / sections,
        thickness = Math.max(0.012, interval * 0.92);
      put(
        l[0] + dx * t,
        l[1] + dy * t,
        l[2] + dz * t,
        (length / sections) * 0.56 + thickness * 0.6,
        thickness,
        thickness,
        color,
        { ...opts, soft: 0.09, angle: Math.atan2(-dz, dx), tilt: Math.atan2(dy, flat) },
      );
    }
  }
}
function boxFaces(brush, x, y, z, w, d, h, top, front, side) {
  const p = (u, v, t) => [x + u * w, y + t * h, z + v * d];
  const put = (...mark) => brush.splat(...mark);
  const a = p(-1, -1, 1),
    b = p(1, -1, 1),
    c = p(1, 1, 1),
    e = p(-1, 1, 1);
  brushFace([e, c, p(1, 1, 0), p(-1, 1, 0)], front, put, {}, 0.032);
  brushFace([c, b, p(1, -1, 0), p(1, 1, 0)], side, put, {}, 0.032);
  brushFace([a, b, c, e], top, put, {}, 0.032);
}
function painted(draw) {
  const marks = [];
  draw({ splat: (...mark) => marks.push(mark) });
  return marks;
}
function feet(brush, x, z, w, d) {
  brush.splat(x + 0.07, 0.012, z + 0.045, w, 0.018, d, P.crevice, SHADOW);
}
function crate(brush, x, z, size = 0.4) {
  feet(brush, x, z, size * 0.84, size * 0.63);
  brush.splat(x, size * 0.42, z, size * 0.57, size * 0.41, size * 0.5, P.timberBlack, METAL);
  brush.splat(x - 0.015, size * 0.49, z, size * 0.54, size * 0.36, size * 0.46, P.timber, METAL);
  brush.splat(x - 0.012, size * 0.78, z, size * 0.52, size * 0.15, size * 0.47, P.cutWood, METAL);
  for (const side of [-1, 1]) {
    beam(
      brush,
      x + side * size * 0.36,
      size * 0.11,
      z + size * 0.29,
      x + side * size * 0.36,
      size * 0.77,
      z + size * 0.29,
      size * 0.046,
      P.iron,
    );
  }
  beam(
    brush,
    x - size * 0.38,
    size * 0.24,
    z + size * 0.37,
    x + size * 0.35,
    size * 0.73,
    z + size * 0.37,
    size * 0.053,
    P.woodLight,
  );
}
function barrel(brush, x, z, s = 0.48) {
  feet(brush, x, z, s * 0.61, s * 0.49);
  brush.splat(x, s * 0.53, z, s * 0.37, s * 0.54, s * 0.36, P.timber, METAL);
  for (const h of [0.22, 0.78]) brush.splat(x, s * h, z, s * 0.39, s * 0.069, s * 0.37, P.iron, METAL);
  brush.splat(x, s * 0.99, z, s * 0.29, s * 0.056, s * 0.29, P.cutWood, METAL);
}
function lamp(brush, x, z, height, time, side = 1) {
  const arm = 0.29 * side,
    xx = x + arm,
    h = height;
  feet(brush, x, z, 0.3, 0.22);
  timber(brush, [x, 0, z], [x + 0.02, h, z], 0.082);
  timber(brush, [x - 0.11 * side, h - 0.045, z], [xx + 0.075 * side, h + 0.01, z], 0.066);
  beam(brush, x, h - 0.33, z, xx, h - 0.015, z, 0.031, P.woodLight);
  beam(brush, xx, h - 0.022, z, xx, h - 0.18, z, 0.017, P.iron);
  const y = h - 0.3;
  brush.splat(xx, y, z, 0.16, 0.19, 0.15, P.amber, { soft: 0.85, opacity: 0.17 });
  brush.splat(xx, y + 0.005, z, 0.085, 0.113, 0.073, P.amber, METAL);
  brush.splat(xx - 0.012, y + 0.004, z + 0.03, 0.044, 0.083, 0.039, P.flame, {
    opacity: 0.9 + 0.07 * Math.sin(time * 4 + x),
  });
  brush.splat(xx, y + 0.105, z, 0.113, 0.041, 0.094, P.timberBlack, METAL);
  brush.splat(xx, y - 0.089, z, 0.095, 0.036, 0.086, P.brass, METAL);
  beam(brush, xx + 0.056, y - 0.078, z + 0.043, xx + 0.063, y + 0.086, z + 0.04, 0.011, P.timberBlack);
}
function wagon(brush, x, z) {
  feet(brush, x, z, 0.53, 0.38);
  for (const sx of [-0.27, 0.27]) {
    brush.splat(x + sx, 0.16, z + 0.18, 0.126, 0.126, 0.054, P.ink, METAL);
    brush.splat(x + sx, 0.16, z + 0.216, 0.058, 0.058, 0.023, P.brass, METAL);
  }
  brush.splat(x, 0.34, z, 0.47, 0.214, 0.295, P.timberBlack, METAL);
  brush.splat(x, 0.412, z, 0.46, 0.157, 0.288, P.timber, METAL);
  brush.splat(x, 0.503, z, 0.44, 0.079, 0.27, P.iron, METAL);
  for (const [ox, oz, scale] of [
    [-0.18, -0.03, 0.14],
    [0.01, 0.03, 0.17],
    [0.22, -0.01, 0.11],
    [-0.07, -0.1, 0.14],
  ]) {
    brush.splat(x + ox, 0.525, z + oz, scale, scale * 0.78, scale * 0.9, P.shale, METAL);
    brush.splat(
      x + ox - 0.017,
      0.55 + scale * 0.3,
      z + oz,
      scale * 0.57,
      0.024,
      scale * 0.44,
      P.mineral,
      METAL,
    );
  }
  beam(brush, x - 0.34, 0.35, z + 0.218, x + 0.32, 0.36, z + 0.218, 0.025, P.woodLight);
}

function planRail(tiles, from, to) {
  const w = tiles[0].length,
    open = (x, z) => tiles[z]?.[x] === ".";
  const a = from.x + from.y * w,
    b = to.x + to.y * w,
    q = [a],
    previous = new Int32Array(w * tiles.length).fill(-1);
  previous[a] = a;
  for (let i = 0; i < q.length && previous[b] === -1; i++) {
    const at = q[i],
      x = at % w,
      z = Math.floor(at / w);
    for (const [dx, dz] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      const nx = x + dx,
        nz = z + dz,
        k = nx + nz * w;
      if (!open(nx, nz) || previous[k] !== -1) continue;
      previous[k] = at;
      q.push(k);
    }
  }
  if (previous[b] === -1) return [];
  const tilesOnPath = [];
  for (let k = b; ; k = previous[k]) {
    tilesOnPath.push([k % w, Math.floor(k / w)]);
    if (k === a) break;
  }
  tilesOnPath.reverse();
  function clear(u, v) {
    const dx = v[0] - u[0],
      dz = v[1] - u[1],
      dist = Math.hypot(dx, dz),
      n = Math.max(1, Math.ceil(dist * 4.5));
    for (let i = 0; i <= n; i++)
      for (const rim of [-0.22, 0.22]) {
        const f = i / n,
          ox = dist ? (dz / dist) * rim : 0,
          oz = dist ? (-dx / dist) * rim : 0;
        if (!open(Math.round(u[0] + dx * f + ox), Math.round(u[1] + dz * f + oz))) return false;
      }
    return true;
  }
  const corners = [tilesOnPath[0]];
  for (let i = 0; i < tilesOnPath.length - 1; ) {
    let next = tilesOnPath.length - 1;
    while (next > i + 1 && !clear(tilesOnPath[i], tilesOnPath[next])) next--;
    corners.push(tilesOnPath[next]);
    i = next;
  }
  // Round the elbows, keeping the route anchored at the loading bay and the lift.
  const path = [corners[0]],
    part = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
  for (let i = 1; i < corners.length - 1; i++) {
    const u = corners[i - 1],
      c = corners[i],
      v = corners[i + 1],
      d1 = Math.hypot(c[0] - u[0], c[1] - u[1]),
      d2 = Math.hypot(v[0] - c[0], v[1] - c[1]);
    const r = Math.min(0.65, d1 * 0.34, d2 * 0.34),
      p = part(c, u, r / d1),
      n = part(c, v, r / d2);
    path.push(p);
    for (let j = 1; j <= 4; j++) {
      const t = j / 4;
      path.push(part(part(p, c, t), part(c, n, t), t));
    }
  }
  if (corners.length > 1) path.push(corners.at(-1));
  return path;
}

function railMarks(tiles, from, to, put) {
  const pts = planRail(tiles, from, to);
  let distance = 0,
    nextTie = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz);
    if (len < 0.001) continue;
    const tx = dx / len,
      tz = dz / len,
      nx = tz,
      nz = -tx,
      angle = Math.atan2(-dz, dx);
    for (let j = 0, n = Math.ceil(len / 0.51); j < n; j++) {
      const px = a[0] + (dx * (j + 0.5)) / n,
        pz = a[1] + (dz * (j + 0.5)) / n;
      for (const s of [-1, 1]) {
        const x = px + s * nx * 0.205,
          z = pz + s * nz * 0.205;
        put(px, pz, x, 0.067, z, (len / n) * 0.67, 0.032, 0.038, P.ink, { ...TRACK, angle });
        put(px, pz, x - 0.005, 0.079, z, (len / n) * 0.65, 0.021, 0.024, P.steel, { ...TRACK, angle });
      }
    }
    while (nextTie <= distance + len) {
      const d = nextTie - distance,
        px = a[0] + tx * d,
        pz = a[1] + tz * d;
      put(px, pz, px, 0.037, pz, 0.345, 0.027, 0.059, P.timberBlack, {
        ...TRACK,
        angle: angle + Math.PI / 2,
      });
      put(px, pz, px - 0.012, 0.045, pz, 0.321, 0.013, 0.035, P.timber, {
        ...TRACK,
        angle: angle + Math.PI / 2,
      });
      nextTie += 0.39;
    }
    distance += len;
  }
}

function chest(brush, d, progress) {
  const x = d.x,
    z = d.y;
  feet(brush, x, z, 0.47, 0.32);
  boxFaces(brush, x, 0.055, z, 0.4, 0.235, 0.265, P.iron, P.timber, P.timberBlack);
  const atZ = z - 0.18 * progress,
    atY = 0.324 + 0.14 * progress;
  boxFaces(
    brush,
    x,
    atY,
    atZ,
    0.413,
    0.248 - 0.12 * progress,
    0.101 + 0.062 * progress,
    mix(P.cutWood, P.timber, 0.35),
    P.rust,
    P.timber,
  );
  // The banded lid has a dark parting seam and an oversize latch on the near panel.
  beam(
    brush,
    x - 0.398,
    atY + 0.01,
    atZ + 0.245 - 0.12 * progress,
    x + 0.398,
    atY + 0.01,
    atZ + 0.245 - 0.12 * progress,
    0.026,
    P.ink,
    { bias: 0.11 },
  );
  for (const dx of [-0.26, 0.26]) {
    beam(
      brush,
      x + dx,
      atY + 0.115,
      atZ - 0.225 + 0.12 * progress,
      x + dx,
      atY + 0.115,
      atZ + 0.22 - 0.12 * progress,
      0.036,
      P.iron,
      { bias: 0.13 },
    );
    beam(
      brush,
      x + dx,
      atY + 0.104,
      atZ + 0.233 - 0.12 * progress,
      x + dx,
      atY + 0.018,
      atZ + 0.24 - 0.12 * progress,
      0.027,
      P.brass,
      { bias: 0.12 },
    );
    beam(brush, x + dx, 0.08, z + 0.239, x + dx, 0.29, z + 0.239, 0.028, P.iron, { bias: 0.12 });
  }
  boxFaces(
    brush,
    x,
    0.23,
    z + 0.272,
    0.077,
    0.025,
    0.125,
    P.flame,
    progress > 0.4 ? P.steel : P.brass,
    P.rust,
  );
}
function winch(brush, d, progress) {
  const x = d.x,
    z = d.y;
  feet(brush, x, z, 0.51, 0.35);
  for (const side of [-1, 1]) {
    timber(brush, [x + side * 0.28, 0.045, z + 0.19], [x + side * 0.25, 0.56, z], 0.064);
    timber(brush, [x + side * 0.28, 0.045, z - 0.19], [x + side * 0.25, 0.56, z], 0.055);
  }
  brush.splat(x, 0.53, z, 0.348, 0.139, 0.151, P.timberBlack, METAL);
  brush.splat(x - 0.025, 0.552, z, 0.285, 0.129, 0.13, P.rust, METAL);
  for (const xx of [-0.13, -0.05, 0.03, 0.11])
    brush.splat(x + xx, 0.555, z, 0.022, 0.132, 0.131, P.cutWood, METAL);
  brush.splat(x + 0.288, 0.55, z, 0.061, 0.204, 0.182, P.iron, METAL);
  const a = 0.44 + 1.4 * progress;
  beam(brush, x + 0.31, 0.55, z, x + 0.33, 0.55 + Math.sin(a) * 0.27, z + Math.cos(a) * 0.27, 0.032, P.steel);
  brush.splat(
    x + 0.33,
    0.55 + Math.sin(a) * 0.27,
    z + Math.cos(a) * 0.27,
    0.054,
    0.056,
    0.055,
    progress > 0.8 ? P.turquoise : P.amber,
    METAL,
  );
}
function lift(brush, well, progress) {
  const x = well.x,
    z = well.z,
    h = 1.96;
  feet(brush, x, z, 0.96, 0.73);
  brush.splat(x, 0.047, z, 0.7, 0.06, 0.55, P.abyss, GROUND);
  for (const side of [-1, 1]) {
    const left = x + side * 0.66;
    timber(brush, [left, 0.04, z - 0.34], [x + side * 0.55, h, z - 0.36], 0.115);
    timber(brush, [x + side * 0.76, 0.045, z + 0.31], [x + side * 0.55, h - 0.1, z - 0.34], 0.098);
  }
  timber(brush, [x - 0.75, h, z - 0.36], [x + 0.74, h, z - 0.36], 0.12);
  beam(brush, x - 0.57, h - 0.42, z - 0.33, x - 0.23, h - 0.07, z - 0.33, 0.06, P.woodLight);
  beam(brush, x + 0.57, h - 0.42, z - 0.33, x + 0.23, h - 0.07, z - 0.33, 0.06, P.woodLight);
  brush.splat(x, h - 0.02, z - 0.29, 0.17, 0.17, 0.083, P.iron, METAL);
  brush.splat(x, h - 0.02, z - 0.228, 0.079, 0.085, 0.032, P.brass, METAL);
  const floor = 0.1 + progress * 0.41;
  for (const side of [-1, 1])
    beam(brush, x + side * 0.115, h - 0.105, z - 0.28, x + side * 0.32, floor + 0.52, z - 0.14, 0.02, P.iron);
  brush.splat(x, floor, z, 0.53, 0.095, 0.355, P.timberBlack, METAL);
  brush.splat(x, floor + 0.04, z, 0.49, 0.071, 0.34, P.woodLight, METAL);
  // Three-quarter cage front with pale metal rim and a simple cross brace.
  brush.splat(x, floor + 0.233, z + 0.143, 0.482, 0.206, 0.184, P.timber, METAL);
  for (const side of [-1, 1])
    beam(
      brush,
      x + side * 0.445,
      floor + 0.02,
      z + 0.2,
      x + side * 0.445,
      floor + 0.57,
      z + 0.2,
      0.047,
      P.iron,
    );
  beam(brush, x - 0.47, floor + 0.44, z + 0.19, x + 0.47, floor + 0.44, z + 0.19, 0.042, P.brass);
  beam(brush, x - 0.35, floor + 0.1, z + 0.283, x + 0.35, floor + 0.37, z + 0.283, 0.036, P.cutWood);
  beam(brush, x + 0.35, floor + 0.1, z + 0.283, x - 0.35, floor + 0.37, z + 0.283, 0.031, P.woodLight);
  brush.splat(x + 0.84, 0.55, z - 0.13, 0.092, 0.28, 0.268, P.iron, METAL);
  brush.splat(x + 0.87, 0.56, z - 0.13, 0.081, 0.192, 0.177, P.copper, METAL);
  brush.splat(x + 0.91, 0.55, z - 0.12, 0.051, 0.082, 0.073, P.ink, METAL);
}
function signal(brush, d) {
  // The game interaction tile is the signal pull on the landing.
  const lx = d.x - 0.33,
    lz = d.y - 0.3;
  brush.splat(lx, 0.085, lz, 0.125, 0.125, 0.125, P.shale, METAL);
  beam(brush, lx, 0.15, lz, lx, 0.43, lz, 0.027, P.steel);
  brush.splat(lx, 0.431, lz, 0.055, 0.058, 0.05, d.active ? P.turquoise : P.brass, METAL);
}

function lampPositions(run, rooms, well, rng) {
  const lamps = [],
    floor = (x, z) => run.tiles[Math.round(z)]?.[Math.round(x)] === ".";
  for (const r of rooms) {
    const sites = [
      [r.x + 0.18, r.y + 0.9],
      [r.x + r.w - 0.98, r.y + 0.23],
      [r.x + 0.26, r.y + r.h - 1.38],
      [r.x + r.w - 1.22, r.y + r.h - 1.1],
    ];
    const offset = Math.floor(rng() * sites.length);
    for (let j = 0, placed = 0; j < 4 && placed < (r.w >= 6 ? 2 : 1); j++) {
      const [x, z] = sites[(j + offset) % sites.length],
        height = 1.2 + 0.17 * rng();
      if (
        !floor(x, z) ||
        Math.hypot(x - well.x, z - well.z) < 1.45 ||
        lamps.some((l) => (l.x - x) ** 2 + (l.z - z) ** 2 < 12.1)
      )
        continue;
      lamps.push({ x, z, height, side: x < r.cx ? 1 : -1 });
      placed++;
    }
  }
  lamps.push({ x: well.x + 0.89, z: well.z - 0.27, height: 1.58, side: 1 });
  return lamps;
}

function geology(run, lamps, rng, put, walls) {
  const tiles = run.tiles,
    open = (x, z) => tiles[z]?.[x] === ".";
  function light(x, z) {
    let max = 0;
    for (const lamp of lamps) {
      const dist2 = (x - lamp.x) ** 2 + (z - lamp.z) ** 2;
      max = Math.max(max, 1 / (1 + dist2 * 0.96));
    }
    return max;
  }
  const variation = (x, z) =>
    0.5 + 0.25 * Math.sin(x * 0.55 + z * 0.21) + 0.25 * Math.sin(z * 0.78 - x * 0.17);
  for (let z = 0; z < tiles.length; z++)
    for (let x = 0; x < tiles[z].length; x++) {
      const warm = light(x, z),
        phase = variation(x, z);
      if (open(x, z)) {
        // A near-uniform underpainting hides the simulation grid. Larger broken slabs
        // and damp hollows carry the value changes along the grain of the mine.
        const tone = mix(P.groundShade, 0x4b6169, 0.65 + phase * 0.16);
        put(x, z, x, -0.098, z, 0.87, 0.106, 0.87, tone, GROUND);
        const floorPaint = (...m) => put(x, z, ...m);
        const tileFace = (v, color, bias) =>
          brushFace(
            v.map(([u, w]) => [x + u, 0.014, z + w]),
            color,
            floorPaint,
            { layer: 0.14, bias },
            0.052,
          );
        if (phase > 0.55 && rng() < 0.28) {
          const r = 0.36 + rng() * 0.5;
          tileFace(
            [
              [-r, -0.1],
              [-r * 0.47, -0.21],
              [0.13, -0.17],
              [r, -0.23],
              [r * 0.74, -0.04],
              [0.1, 0.12],
              [-r * 0.68, 0.15],
            ],
            mix(tone, P.wet, 0.18),
            0.016,
          );
          put(x, z, x - r * 0.35, 0.022, z + 0.098, r * 0.44, 0.012, 0.016, mix(tone, P.wet, 0.31), {
            layer: 0.19,
            angle: 0.12,
          });
        } else if (phase < 0.42 && rng() < 0.35) {
          tileFace(
            [
              [-0.62, -0.04],
              [-0.39, -0.23],
              [0.21, -0.18],
              [0.42, -0.07],
              [0.25, 0.02],
              [-0.35, 0.09],
            ],
            mix(tone, P.pool, 0.53),
            0.018,
          );
          put(x, z, x - 0.03, 0.021, z + 0.015, 0.25, 0.01, 0.017, mix(tone, P.wet, 0.29), {
            layer: 0.19,
            angle: 0.13,
          });
        }
        if (rng() < 0.21) {
          const start = (rng() - 0.5) * 0.68;
          for (let i = 0; i < 2 + rng() * 3; i++) {
            const bx = start + i * 0.15 + (rng() - 0.5) * 0.1,
              bz = (rng() - 0.5) * 0.18;
            put(
              x,
              z,
              x + bx,
              0.026,
              z + bz,
              0.047 + rng() * 0.09,
              0.019 + rng() * 0.023,
              0.031 + rng() * 0.04,
              mix(tone, i === 1 ? P.groundLight : P.ink, 0.35),
              { layer: 0.23, angle: -0.34 + rng() * 0.12 },
            );
          }
        }
        continue;
      }
      const faces = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ].filter(([dx, dz]) => open(x + dx, z + dz));
      const neighbor =
        faces[0] ??
        [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ].find(([dx, dz]) => open(x + dx, z + dz));
      if (!neighbor) continue;
      const [fx, fz] = neighbor;
      const front = faces.some(([dx, dz]) => dx + dz < 0) || (!faces.length && fx + fz < 0);
      const h = (front ? 0.27 + 0.29 * phase : 1.02 + 0.62 * phase) + rng() * 0.1;
      const wall = { x, z, h, key: key(x, z), marks: [] };
      walls.push(wall);
      const end = Math.max(1, Math.hypot(fx, fz));
      const nx = fx / end,
        nz = fz / end,
        tx = nz,
        tz = -nx;
      function point(along, out, y) {
        return [x + tx * along + nx * out, y, z + tz * along + nz * out];
      }
      const store = (...m) => wall.marks.push(m);
      // The strata share an asymmetric broken nose. Its front fractures retreat
      // at different angles as the lighter, overhanging upper ledge narrows.
      const offset = (rng() - 0.5) * 0.28,
        stretches = 0.82 + rng() * 0.45;
      const perimeter = [
        [-0.74, -0.56],
        [-0.79, 0.03],
        [-0.5, 0.4],
        [-0.18, 0.48],
        [0.4, 0.46],
        [0.7, 0.13],
        [0.68, -0.48],
        [0.13, -0.66],
      ];
      const crown = perimeter.map(([u, v]) => [
        u * stretches + offset + (rng() - 0.5) * 0.09,
        v + (rng() - 0.5) * 0.1,
        0.83 + 0.17 * phase + (rng() - 0.5) * 0.2 + u * 0.16,
      ]);
      function ring(height, width, inset, wobble) {
        return crown.map(([u, v, r]) =>
          point(u * width, v * width + inset + (rng() - 0.5) * wobble, h * (r * height)),
        );
      }
      const base = ring(-0.05, 1.06, 0.07, 0.065),
        lower = ring(0.4, 1.0, 0.07, 0.07),
        breakline = ring(0.57, 0.94, -0.015, 0.07),
        upper = ring(0.66, 1.03, 0.018, 0.07),
        top = ring(1, 0.88, -0.04, 0.08);
      const rockHue = mix(P.rock, 0x464a61, phase * 0.55),
        topHue = mix(0x536977, 0x806e76, Math.max(0, (phase - 0.48) * 1.27));
      function sides(low, high, colors) {
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8,
            ax = high[j][0] - high[i][0],
            az = high[j][2] - high[i][2];
          if (ax - az < -0.02) continue;
          const directional = clamp(
            0.49 + (0.34 * az) / Math.max(0.01, Math.hypot(ax, az)) + 0.11 * Math.sin(i * 2.1),
            0.09,
            0.86,
          );
          const color = mix(colors[0], colors[1], directional);
          brushFace([low[i], low[j], high[j], high[i]], color, store);
        }
      }
      sides(base, lower, [P.crevice, rockHue]);
      sides(lower, breakline, [mix(P.rock, 0x474152, 0.21), mix(rockHue, 0x73677a, 0.29)]);
      sides(breakline, upper, [P.ink, mix(P.shale, 0x756177, 0.28)]);
      sides(upper, top, [mix(P.rock, 0x453d52, 0.46), mix(P.shale, 0x706775, 0.32)]);
      const peak = point(-0.12 + offset, -0.22, h * (1.0 + 0.13 * phase));
      const topFaces = [];
      for (let i = 0; i < top.length; i++) {
        const a = top[i],
          b = top[(i + 1) % top.length],
          light = clamp(0.28 + 0.15 * (b[2] - a[2]) + 0.035 * Math.cos(i * 2), 0, 0.55);
        const color = mix(topHue, i === 0 || i === 7 ? P.oxide : P.ridge, light);
        brushFace([a, b, peak], color, store);
        topFaces.push([a, b, peak, color]);
      }
      function onFace(face, u, v) {
        const [a, b, c] = face;
        return a.map((value, i) => value * (1 - u - v) + b[i] * u + c[i] * v);
      }
      if (rng() < 0.76) {
        const f = topFaces[1 + Math.floor(rng() * 4)];
        const k = onFace(f, 0.42, 0.23),
          n = onFace(f, 0.29, 0.48),
          j = onFace(f, 0.33, 0.66),
          sink = { splat: store };
        const fissure = mix(f[3], P.crevice, 0.51);
        beam(sink, ...k, ...n, 0.017, fissure, { bias: 0.041 });
        beam(sink, ...n, ...j, 0.015, fissure, { bias: 0.041 });
        for (let i = 0; i < 4; i++) {
          const v = 0.26 + rng() * 0.23,
            u = 0.17 + rng() * 0.24;
          const a = onFace(f, u, v),
            b = onFace(f, u + 0.041 + rng() * 0.055, v + 0.017);
          beam(sink, ...a, ...b, 0.014 + rng() * 0.008, mix(f[3], P.lip, 0.34 + rng() * 0.18), {
            bias: 0.042,
          });
        }
      }

      if (phase > 0.34 && rng() < 0.7) {
        const a = crown[2],
          b = crown[4],
          m = crown[3];
        const v = [
          point(a[0] * 0.78, a[1] * 0.89 - 0.08, h * a[2] + 0.012),
          point(m[0] * 0.88, m[1] * 0.88 - 0.04, h * m[2] + 0.017),
          point(b[0] * 0.63, b[1] * 0.88 - 0.07, h * b[2] + 0.012),
          point(m[0] * 0.86, m[1] * 0.74 - 0.08, h * m[2] + 0.022),
        ];
        brushFace(v, mix(topHue, P.lip, 0.32), store, { bias: 0.04 }, 0.035);
      }
      if (warm > 0.27 || (!front && rng() < 0.13)) {
        const y = h * (0.34 + 0.16 * rng());
        const glow = warm > 0.27 ? mix(P.oxide, P.brass, 0.32) : P.mineral,
          a = point(-0.25, 0.505, y + 0.07),
          b = point(0.02, 0.515, y),
          c = point(0.17, 0.47, y + 0.085);
        const sink = { splat: store };
        beam(sink, ...a, ...b, 0.026, glow, { bias: 0.087 });
        beam(sink, ...b, ...c, 0.023, glow, { bias: 0.087 });
      }
      if (rng() < 0.48) {
        const location = point((rng() - 0.5) * 0.72, 0.55, 0.05),
          q = (u, v, y) => [location[0] + u, y, location[2] + v];
        const a = q(-0.23, -0.07, 0.045),
          b = q(-0.14, 0.15, 0.045),
          c = q(0.17, 0.11, 0.035),
          d = q(0.2, -0.12, 0.05),
          e = q(-0.055, -0.01, 0.18);
        brushFace([a, b, e], P.rock, store);
        brushFace([b, c, e], P.shale, store);
        brushFace([c, d, e], mix(P.shale, P.ridge, 0.29), store);
      }
    }
}

// Standing water collects by a room edge. Slender broken, screen-horizontal
// reflections cross a single irregular dark pool, regardless of the tile grid.
function floorDetails(rooms, put, rng) {
  const paint = (...mark) => put(mark[0], mark[2], ...mark);
  for (const room of rooms) {
    const x = room.x + 1.1,
      z = room.y + Math.max(1.3, room.h * 0.51),
      length = 0.91 + room.w * 0.063;
    const g = (u, v, y = 0.013) => [x + u * 0.78 + v * 0.54, y, z - u * 0.62 + v * 0.84];
    const base = [
      [-1.03, 0.06],
      [-0.69, -0.3],
      [-0.36, -0.26],
      [-0.1, -0.35],
      [0.58, -0.34],
      [1.06, -0.19],
      [0.97, -0.02],
      [0.54, 0.15],
      [0.13, 0.17],
      [-0.18, 0.27],
      [-0.79, 0.22],
    ];
    const surface = base.map(([u, v]) => g(u * length, v));
    brushFace(surface, 0x354e59, paint, { layer: 0.27 }, 0.045);
    brushFace(
      [
        g(-length * 0.76, 0.13),
        g(-length * 0.47, -0.16),
        g(length * 0.43, -0.22),
        g(length * 0.71, -0.15),
        g(length * 0.48, 0.014),
        g(-0.05, 0.12),
      ],
      0x3c5b66,
      paint,
      { layer: 0.28 },
      0.043,
    );
    for (let i = 0; i < 12; i++) {
      const u = (rng() - 0.5) * length * 1.5,
        v = (rng() - 0.5) * 0.32,
        loc = g(u, v, 0.026);
      const c = i % 5 === 0 ? 0x819195 : i % 3 === 0 ? 0x64868a : 0x526f79;
      put(loc[0], loc[2], ...loc, 0.054 + rng() * 0.145, 0.009, 0.013 + rng() * 0.008, c, {
        layer: 0.29,
        angle: 0.72,
      });
    }
    // A fractured seam elsewhere cuts through the slate in short, offset pieces.
    const q = (u, v) => [room.x + room.w * 0.68 + u, 0.02, room.y + room.h * 0.62 + v];
    const cuts = [
        q(-0.74, -0.38),
        q(-0.43, -0.18),
        q(-0.19, -0.22),
        q(0.2, 0.19),
        q(0.47, 0.17),
        q(0.64, 0.32),
      ],
      sink = { splat: paint };
    for (let i = 1; i < cuts.length; i++)
      beam(sink, ...cuts[i - 1], ...cuts[i], i === 3 ? 0.018 : 0.014, 0x374c59, { layer: 0.25 });
  }
}
function wallHeight(wall, target) {
  if (!target) return 1;
  const x = target.x,
    z = target.z ?? target.y,
    dx = wall.x - x,
    dz = wall.z - z;
  const forward = (dx + dz) * 0.707107,
    across = Math.abs((dx - dz) * 0.707107);
  if (forward < -0.16 || forward > 3.75 || across > 1.14) return 1;
  const clearance = Math.max(0.12, (forward - 0.46) * 0.68);
  return clamp(clearance / Math.max(0.2, wall.h * 1.12) + Math.max(0, across - 0.68) * 0.8, 0.12, 1);
}

export function createSplatMine(run) {
  const rng = random(String(run.seed) + "|painted-mine");
  const rooms = run.rooms ?? [],
    site = run.devices.find((d) => d.kind === "lift");
  const roomAt = (x, z) => rooms.find((r) => x >= r.x && x < r.x + r.w && z >= r.y && z < r.y + r.h);
  const chamber = roomAt(site.x, site.y),
    entry = roomAt(run.spawn.x, run.spawn.y);
  const well = chamber
    ? { x: Math.min(site.x + 1, chamber.x + chamber.w - 2), z: Math.max(chamber.y + 1, site.y - 2) }
    : { x: site.x, z: site.y };
  const lampSites = lampPositions(run, rooms, well, rng);
  const buckets = new Map(),
    walls = [];
  function put(ownerX, ownerZ, ...mark) {
    const x = Math.round(ownerX),
      z = Math.round(ownerZ),
      id = key(x, z);
    let bucket = buckets.get(id);
    if (!bucket) {
      bucket = { x, z, key: id, marks: [] };
      buckets.set(id, bucket);
    }
    bucket.marks.push(mark);
  }
  geology(run, lampSites, rng, put, walls);
  floorDetails(rooms, put, rng);
  for (const l of lampSites) {
    const x = l.x + l.side * 0.13,
      z = l.z;
    put(l.x, l.z, x, 0.006, z, 1.48, 0.026, 1.0, 0x9e7252, {
      layer: 0.07,
      soft: 0.97,
      opacity: 0.38,
      angle: -0.46,
    });
    put(l.x, l.z, x + 0.07, 0.008, z + 0.13, 0.85, 0.016, 0.53, 0xbc8c58, {
      layer: 0.08,
      soft: 0.93,
      opacity: 0.3,
      angle: -0.41,
    });
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * 0.22;
      put(l.x, l.z, x + off + 0.1, 0.015, z + 0.14 + off * 0.3, 0.13 + 0.09 * rng(), 0.01, 0.017, 0xc99862, {
        layer: 0.2,
        soft: 0.34,
        opacity: 0.43,
        angle: -0.23,
      });
    }
  }
  const bay = entry ? { x: entry.x + 1, y: entry.y } : run.spawn;
  const railEnd = { x: well.x, y: well.z + 1 };
  railMarks(run.tiles, bay, railEnd, put);
  // Continue the last half-meter onto the lift's landing.
  railMarks(run.tiles, railEnd, { x: well.x, y: well.z }, put);
  const corridorProps = [];
  if (entry) corridorProps.push({ kind: "wagon", x: bay.x, z: bay.y + 0.075 });
  for (const room of rooms) {
    const x = room.x + room.w - 1.19,
      z = room.y + 0.11;
    if (Math.hypot(x - well.x, z - well.z) > 0.98) {
      corridorProps.push({ kind: "cache", x, z });
    }
  }
  for (const p of corridorProps) {
    p.marks = painted((brush) => {
      if (p.kind === "wagon") wagon(brush, p.x, p.z);
      else {
        crate(brush, p.x, p.z, 0.45);
        barrel(brush, p.x - 0.36, p.z + 0.055, 0.43);
      }
    });
  }
  const floorBuckets = [...buckets.values()];
  const states = new Map(run.devices.map((d) => [d.id, { p: d.active ? 1 : 0 }]));
  let lastTime = null;
  const liftPick = { x: well.x, z: well.z, width: 1.87, depth: 0.95, height: 2.16, deviceId: site.id };
  return {
    liftPick,
    draw(brush, state, view, time) {
      if (!state.run) return;
      const dt = lastTime === null ? 0 : clamp(time - lastTime, 0, 0.2);
      lastTime = time;
      const seen = (x, z, k) =>
        view.known.has(k ?? key(Math.round(x), Math.round(z))) && view.contains(x, z, 1.7);
      for (const g of floorBuckets) {
        if (!seen(g.x, g.z, g.key)) continue;
        for (const mark of g.marks) brush.splat(...mark);
      }
      for (const w of walls) {
        if (!seen(w.x, w.z, w.key)) continue;
        const scale = Math.min(wallHeight(w, view.hero), wallHeight(w, view.warden));
        for (const m of w.marks) brush.splat(m[0], m[1] * scale, m[2], m[3], m[4] * scale, m[5], m[6], m[7]);
      }
      for (const p of corridorProps) {
        if (!seen(p.x, p.z)) continue;
        for (const mark of p.marks) brush.splat(...mark);
      }
      for (const l of lampSites) if (seen(l.x, l.z)) lamp(brush, l.x, l.z, l.height, time, l.side);
      for (const d of state.run.devices) {
        const value = states.get(d.id);
        if (!value) continue;
        const target = d.active ? 1 : 0;
        value.p += (target - value.p) * (1 - Math.exp(-dt * 6.5));
        if (!seen(d.x, d.y)) continue;
        if (d.kind === "lift") {
          signal(brush, d);
          if (!seen(well.x, well.z)) continue;
        }
        // Keep settled devices as prepared marks. Refresh their contours during motion.
        const pose = Math.round(value.p * 64);
        if (pose !== value.pose) {
          value.pose = pose;
          value.marks = painted((pen) => {
            if (d.kind === "winch") winch(pen, d, pose / 64);
            else if (d.kind === "chest") chest(pen, d, pose / 64);
            else if (d.kind === "lift") lift(pen, well, pose / 64);
          });
        }
        for (const mark of value.marks) brush.splat(...mark);
      }
    },
  };
}
