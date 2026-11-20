import { slamContact } from "./enemy-motion.js";

// Warden drawing coordinates are pixels above the floor, between the boots.
// The rightward canonical views are mirrored by the actor renderer.
const unit = 0.064,
  diagonal = Math.SQRT1_2,
  up = 0.829038,
  down = 0.395409;
const poses = {
  // Torso, counterweight elbow and fist, hauling elbow and fist, boot placements.
  idle: [
    [0, 0],
    [-15, 18],
    [-15, 10],
    [15, 19],
    [14, 12],
    [-9, 0],
    [8, 0],
  ],
  left: [
    [1, -1],
    [-15, 21],
    [-17, 14],
    [13, 16],
    [12, 8],
    [-13, 0],
    [5, 3],
  ],
  right: [
    [-1, 1],
    [-13, 17],
    [-11, 8],
    [17, 22],
    [17, 16],
    [-4, 3],
    [13, 0],
  ],
  windup: [
    [-2, -3],
    [-16, 17],
    [-18, 8],
    [16, 16],
    [6, 18],
    [-11, 0],
    [8, 1],
  ],
  ready: [
    [-3, -1],
    [-16, 16],
    [-17, 8],
    [18, 25],
    [10, 30],
    [-12, 0],
    [8, 0],
  ],
  strike: [
    [3, -4],
    [-8, 18],
    [-11, 13],
    [17, 18],
    [25, 16],
    [-8, 1],
    [13, 0],
  ],
  recover: [
    [2, -4],
    [-11, 17],
    [-13, 10],
    [18, 13],
    [15, 5],
    [-9, 0],
    [12, 0],
  ],
};
const views = {
  // Width, horizon turn, mask offset, screen side of the counterweight.
  front: { w: 1, turn: 0, mask: 1, weight: -1 },
  quarter: { w: 0.94, turn: 2, mask: 4, weight: -1 },
  profile: { w: 0.76, turn: 4, mask: 7, weight: -1 },
  away: { w: 0.85, turn: 3, mask: -1, weight: 1 },
  back: { w: 1, turn: 0, mask: -1, weight: 1 },
};
function rig(face, pose) {
  const v = views[face] ?? views.quarter,
    s = poses[pose] ?? poses.idle,
    sign = -v.weight;
  const x = (n) => Math.round(n * v.w),
    bearing = pose === "strike" || pose === "recover" ? v.turn : 0;
  const dir = face === "profile" ? 1 : face === "away" ? 0.75 : face === "quarter" ? 0.55 : 0;
  const swing = pose === "strike" ? 1 : pose === "recover" ? 0.5 : 0;
  const arm = (point, hauling) => [
    x(point[0] * sign) + Math.round(hauling ? swing * dir * (sign < 0 ? 60 : 7) : 0),
    point[1],
  ];
  return {
    v,
    sign,
    back: face === "away" || face === "back",
    sx: x(s[0][0] * sign) + bearing,
    sy: s[0][1],
    hip: x(s[0][0] * 0.33 * sign),
    loadElbow: arm(s[1], false),
    load: arm(s[2], false),
    elbow: arm(s[3], true),
    hand: arm(s[4], true),
    far: [x(s[5][0] * sign), s[5][1]],
    near: [x(s[6][0] * sign), s[6][1]],
  };
}
// Local art can face across or into its own harness as a joint turns. The
// parent pose still owns screen-facing direction and the final sprite mirror.
function local(a, x, y, s = 1) {
  return {
    p(c, ...pts) {
      a.p(c, ...pts.map((n, i) => (i % 2 ? y + n : x + n * s)));
    },
    l(c, x1, y1, x2, y2, w = 1) {
      a.l(c, x + x1 * s, y + y1, x + x2 * s, y + y2, w);
    },
    d(c, u, v) {
      a.d(c, x + u * s, y + v);
    },
  };
}
function boot(a, hip, foot, depth, near, dir) {
  const [fx, fy] = foot,
    kx = Math.round((hip + fx * 2) / 3) + dir,
    ky = 8 + fy;
  a.p(
    "soot",
    hip - 3,
    16 + depth,
    hip + 3,
    16 + depth,
    kx + 3,
    ky + 1,
    fx + 2,
    fy + 4,
    fx + 3,
    fy + 2,
    fx + 3,
    fy,
    fx - 4,
    fy,
    fx - 4,
    fy + 3,
    kx - 3,
    ky,
  );
  a.p(near ? "hide" : "plum", hip - 2, 15 + depth, hip + 2, 15 + depth, kx + 2, ky + 2, kx, ky - 1, kx - 2, ky + 1);
  const b = local(a, fx, fy, dir);
  b.p("soot", -4, 5, -1, 6, 3, 5, 3, 3, 6, 2, 6, 0, 3, -1, -5, -1, -6, 0, -6, 2, -4, 3);
  b.p(near ? "iron" : "soot", -4, 4, 1, 5, 3, 3, 6, 2, 5, 1, 0, 1, -4, 2);
  b.l(near ? "steel" : "iron", 1, 4, 4, 3);
  b.l("hide", -4, 1, 2, 0);
  a.p(
    near ? "iron" : "soot",
    kx - 3,
    ky + 3,
    kx,
    ky + 4,
    kx + 3,
    ky + 2,
    kx + 2,
    ky - 1,
    fx + 1,
    fy + 4,
    fx - 2,
    fy + 4,
    kx - 2,
    ky - 1,
  );
  a.l(near ? "steel" : "iron", kx - 2, ky + 2, kx + 1, ky + 3);
  a.l("leather", fx - 2, fy + 4, fx + 1, fy + 5);
}
function arm(a, shoulder, elbow, hand, heavy, front) {
  const [sx, sy] = shoulder,
    [ex, ey] = elbow,
    [hx, hy] = hand,
    width = heavy ? 3 : 2;
  a.l("soot", sx - width, sy - width, ex - width, ey - width, width * 2 + 1);
  a.l(front ? "hide" : "plum", sx - 1, sy - 2, ex - 1, ey - 1, width + 1);
  a.p("iron", ex - 3, ey + 3, ex, ey + 4, ex + 3, ey + 2, ex + 2, ey - 1, ex - 1, ey - 3, ex - 3, ey - 1);
  a.l(front ? "steel" : "iron", ex - 2, ey + 2, ex, ey + 3);
  a.l("soot", ex - width, ey - width, hx - width, hy - width, width * 2 + 1);
  a.l(heavy ? "iron" : "hide", ex - 1, ey - 1, hx - 1, hy, width + 1);
  if (!heavy) {
    const mx = Math.round((ex + hx) * 0.5),
      my = Math.round((ey + hy) * 0.5);
    a.l("leather", ex, ey, mx, my);
    a.l("brass", mx - 1, my + 1, mx + 1, my);
  }
}
function loadFist(a, x, y, sign) {
  const q = local(a, x, y, sign);
  // A slab gauntlet with three broad squared knuckles under the sling.
  q.p("soot", -5, 3, -3, 6, 1, 6, 4, 4, 4, 0, 2, -4, -2, -4, -5, -2);
  q.p("iron", -4, 3, -2, 5, 1, 5, 3, 3, 2, 1, -2, 0, -4, 1);
  q.l("steel", -3, 3, 0, 4);
  q.p("plum", -4, 0, -1, 1, 2, 1, 2, -1, 0, -2, -3, -2);
  q.l("steel", -4, 0, -4, -2);
  q.l("iron", -2, 0, -2, -2);
  q.d("brass", 1, 4);
}
function haulFist(a, x, y, sign, pose) {
  const q = local(a, x, y, sign);
  q.p("soot", -3, 4, 0, 5, 3, 3, 4, 0, 3, -2, 1, -2, -1, -4, -3, -2, -4, 1);
  q.p("brass", -3, 3, 0, 4, 2, 3, 2, 2, -1, 1, -3, 1);
  q.l("gold", -2, 3, 0, 4);
  q.p("hide", -2, 1, 1, 2, 3, 1, 3, -1, 1, -1, 0, -3, -2, -2);
  q.l("leather", -2, 1, 0, 1);
  q.d("rim", 2, 1);
  if (pose === "strike") {
    q.l("steel", 2, 1, 5, 0);
    q.l("rim", 4, 0, 4, -1);
  } else q.l("steel", 2, 0, 1, -2);
}
function harness(a, r, elite) {
  const cloth = local(a, r.hip, r.sy, r.sign);
  cloth.p("soot", -9, 22, -2, 23, 8, 21, 10, 18, 7, 14, 7, 10, 3, 8, 1, 11, -1, 7, -5, 5, -6, 9, -9, 8, -7, 14);
  cloth.p("oxide", -8, 19, -2, 20, 2, 18, 0, 13, -3, 9, -5, 7, -5, 10, -8, 9, -6, 15);
  cloth.p("wine", -7, 17, -3, 18, -2, 14, -5, 10, -5, 12, -7, 12);
  cloth.l("hide", -7, 16, -4, 17);
  cloth.l("leather", -5, 15, -6, 11);
  cloth.l("hide", -3, 13, -4, 9);
  cloth.p("plum", 1, 18, 6, 17, 6, 14, 4, 11, 1, 10, 2, 14);
  cloth.l("leather", -7, 19, 6, 18, 2);
  cloth.p("brass", -1, 19, 2, 19, 2, 16, -1, 16);
  cloth.d("soot", 0, 18);
  const q = local(a, r.sx, r.sy, r.sign),
    w = Math.round(8 * r.v.w);
  q.p("soot", -w - 1, 29, -2, 31, w - 1, 28, w + 2, 24, w + 1, 20, 4, 18, -3, 18, -w, 20, -w - 2, 24);
  if (r.back) {
    q.p("iron", -w, 28, -2, 30, w - 1, 28, w, 25, w - 2, 22, 1, 20, -5, 21, -w - 1, 24);
    q.p("steel", -w, 28, -2, 30, 3, 28, 0, 27, -w + 1, 25);
    q.l("iron", -6, 25, 4, 26);
    q.p("hide", -5, 29, -3, 29, 4, 21, 5, 20, 3, 20, -1, 23);
    q.l("leather", -4, 28, 2, 22);
    // A grooved iron back plate and eye bolt identify the rear even in silhouette.
    q.p("soot", 1, 25, 3, 27, 6, 26, 6, 23, 4, 21, 1, 22);
    q.l("steel", 2, 25, 4, 26);
    q.d("brass", 4, 24);
  } else {
    q.p("iron", -w, 28, -3, 30, 3, 29, w + 1, 26, w, 23, 4, 20, -2, 19, -w, 22);
    q.p("steel", -w, 27, -3, 29, 3, 28, 4, 26, -1, 25, -w + 1, 24);
    q.l("rim", -w + 1, 27, -3, 28);
    q.l("soot", -w, 23, -1, 22, 2);
    q.l("steel", 0, 22, 5, 24);
    q.p("hide", 4, 29, 6, 29, 1, 23, -3, 20, -5, 21);
    q.l("leather", 4, 28, -2, 22);
    q.p("brass", 1, 26, 3, 26, 3, 24, 1, 24);
    q.d(elite ? "gold" : "rim", 1, 26);
  }
}
function counterweight(a, r, elite) {
  const q = local(a, r.sx, r.sy, r.sign),
    x = -Math.round((r.v.w - 0.8) * 5);
  // The square lifting eye, four chipped brake plates and a bronze pin read as
  // one hoist counterweight. Its lower edge is bolted over the far upper arm.
  q.p("soot", -14 + x, 27, -13 + x, 32, -9 + x, 34, -5 + x, 34, -3 + x, 32, -2 + x, 27, -5 + x, 25);
  q.l("iron", -12 + x, 31, -9 + x, 33, 2);
  q.l("steel", -8 + x, 33, -5 + x, 33);
  q.p("ink", -10 + x, 30, -9 + x, 32, -6 + x, 32, -5 + x, 30);
  q.p(
    "soot",
    -19 + x,
    22,
    -18 + x,
    28,
    -12 + x,
    31,
    -6 + x,
    31,
    -3 + x,
    29,
    -4 + x,
    24,
    -7 + x,
    19,
    -10 + x,
    20,
    -12 + x,
    17,
    -14 + x,
    20,
    -17 + x,
    19,
  );
  q.p("iron", -18 + x, 24, -17 + x, 28, -12 + x, 30, -7 + x, 30, -5 + x, 29, -6 + x, 26, -12 + x, 23, -17 + x, 22);
  q.p("steel", -17 + x, 27, -12 + x, 30, -7 + x, 30, -8 + x, 29, -13 + x, 28, -16 + x, 26);
  q.l(elite ? "gold" : "rim", -14 + x, 29, -11 + x, 30);
  q.p("soot", -18 + x, 22, -13 + x, 25, -7 + x, 27, -5 + x, 26, -7 + x, 23, -14 + x, 20, -17 + x, 20);
  q.l("steel", -17 + x, 23, -8 + x, 26);
  q.l("iron", -15 + x, 21, -8 + x, 24);
  q.p("brass", -10 + x, 25, -9 + x, 27, -7 + x, 27, -7 + x, 25, -9 + x, 24);
  q.d("gold", -9 + x, 26);
  q.l("soot", -12 + x, 29, -10 + x, 29);
  q.l("rim", -8 + x, 30, -6 + x, 30);
  q.d("iron", -15 + x, 25);
  q.d("steel", -5 + x, 28);
}
function mask(a, r, face, elite) {
  const x = r.sx + r.v.mask,
    y = r.sy + (face === "profile" ? 0 : 1),
    q = local(a, x, y);
  q.p("soot", -5, 26, -5, 29, -3, 32, 0, 33, 3, 32, 5, 29, 6, 26, 5, 22, 2, 20, -2, 22, -4, 24);
  q.p("iron", -5, 28, -4, 30, -2, 32, 1, 32, 4, 30, 4, 28, 0, 28, -4, 27);
  q.p("steel", -4, 30, -2, 32, 1, 32, 3, 31, 0, 31, -3, 29);
  if (face === "back" || face === "away") {
    q.p("iron", -4, 28, -1, 29, 3, 28, 5, 27, 4, 24, 2, 22, -1, 23, -3, 25);
    q.l("steel", -3, 27, 3, 28);
    q.l("soot", -3, 25, 2, 25);
    q.l("iron", -1, 24, 2, 24);
    if (face === "away") {
      q.p("soot", 3, 29, 6, 28, 6, 26, 4, 24, 4, 26);
      q.d("teal", 5, 27);
    }
    return;
  }
  const side = face === "profile",
    f = face === "front" ? -1 : 0;
  q.p("ink", -4, 27, 0, 29, 4, 29, 6, 27, 4, 25, 0, 25, -3, 24);
  q.l("steel", -4, 27, 1, 29);
  q.l("rim", 2, 29, 4, 29);
  if (!side) q.l("teal", -3 + f, 26, -1 + f, 27);
  q.l(elite ? "flame" : "eye", side ? 3 : 2 + f, 27, side ? 5 : 4 + f, 27);
  q.d("silver", side ? 5 : 4 + f, 27);
  q.p("iron", -3, 25, 0, 26, 2, 24, 5, 26, 4, 23, 1, 21, -2, 23);
  q.l("steel", 0, 25, 1, 24);
  q.l("steel", 1, 22, 3, 23);
}
export function paintWarden(a, face, pose, elite = false) {
  const r = rig(face, pose),
    loadS = [r.sx - Math.round(9 * r.v.w) * r.sign, r.sy + 26],
    haulS = [r.sx + Math.round(7 * r.v.w) * r.sign, r.sy + 25];
  boot(a, r.hip - 5 * r.sign, r.far, r.sy * 0.4, false, -r.sign);
  boot(a, r.hip + 4 * r.sign, r.near, r.sy * 0.4, true, r.sign);
  arm(a, loadS, r.loadElbow, r.load, true, false);
  if (r.back) arm(a, haulS, r.elbow, r.hand, false, false);
  harness(a, r, elite);
  if (r.back) {
    haulFist(a, ...r.hand, r.sign, pose);
    mask(a, r, face, elite);
  }
  counterweight(a, r, elite);
  loadFist(a, ...r.load, r.sign);
  if (face === "away" && (pose === "strike" || pose === "recover")) {
    haulFist(a, ...r.hand, 1, pose);
  }
  if (!r.back) {
    mask(a, r, face, elite);
    arm(a, haulS, r.elbow, r.hand, false, true);
    const q = local(a, haulS[0], haulS[1], r.sign);
    q.p("soot", -2, 1, 0, 4, 3, 4, 5, 2, 4, -1, 0, -2);
    q.p("iron", -1, 1, 0, 3, 3, 3, 4, 1, 2, 0);
    q.l("steel", 0, 3, 2, 3);
    haulFist(a, ...r.hand, r.sign, pose);
  }
}
const bounded = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => {
  const t = bounded(v);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const point = (x, y, z) => ({ x, y, z });
function between(a, b, t) {
  return point(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));
}
function heading(face, flip) {
  const side = face === "profile" ? 1 : face === "front" || face === "back" ? 0 : diagonal;
  const near =
    face === "front" ? 1 : face === "back" ? -1 : face === "profile" ? 0 : face === "away" ? -diagonal : diagonal;
  return [diagonal * (near + side * flip), diagonal * (near - side * flip)];
}
function wrist(x, z, hand, flip) {
  const across = hand[0] * unit * flip;
  return point(x + across * diagonal, Math.max(0.065, ((hand[1] - 0.45) * unit) / up), z - across * diagonal);
}
function throwEndpoint(ready, first, center, last, rest, pose, p) {
  if (pose === "ready") return ready;
  if (pose === "windup") return between(rest, ready, smooth(p));
  if (pose === "recover") return between(last, rest, smooth((p - 0.63) / 0.37));
  if (pose !== "strike") return rest;
  const [middleBeat, firstBeat, lastBeat] = slamContact;
  if (p < firstBeat) {
    const t = smooth((p - 0.14) / (firstBeat - 0.14)),
      q = between(ready, first, t);
    q.y += Math.sin(t * Math.PI) * 0.32;
    return q;
  }
  if (p <= middleBeat) return between(first, center, smooth((p - firstBeat) / (middleBeat - firstBeat)));
  return between(center, last, smooth((p - middleBeat) / (lastBeat - middleBeat)));
}
const count = 25;
const traceX = new Float64Array(count),
  traceY = new Float64Array(count),
  traceZ = new Float64Array(count),
  travel = new Float64Array(count);
const linkInk = 0x272b3b,
  linkDark = 0x465267,
  linkSteel = 0x82929c,
  linkEdge = 0xb1b9b3,
  marker = 0xbb8b5f;
// Sample the chain in three dimensions. Each link is equally far down its
// actual length, so links foreshorten when the sweep points into the room.
function chain(brush, start, end, nx, nz, tension, bow, time, opacity, load) {
  const dx = end.x - start.x,
    dz = end.z - start.z,
    dy = end.y - start.y;
  let total = 0;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1),
      s = Math.sin(Math.PI * u),
      ground = 1 - Math.min(1, u / 0.63);
    const slack =
      Math.sin(Math.PI * u * 1.7) * Math.sin(Math.PI * u) * (0.1 + 0.025 * Math.sin(time * 1.7)) * (1 - tension);
    const bend = bow * s + slack;
    const px = start.x + dx * u + nx * bend,
      pz = start.z + dz * u + nz * bend;
    const hanging = 0.042 + (start.y - 0.042) * ground ** 1.53 + end.y * Math.max(0, (u - 0.66) / 0.34);
    const taut = start.y + dy * u - 0.075 * s;
    const py = i === count - 1 ? end.y : Math.max(0.039, lerp(hanging, taut, tension));
    if (i) total += Math.hypot(px - traceX[i - 1], py - traceY[i - 1], pz - traceZ[i - 1]);
    traceX[i] = px;
    traceY[i] = py;
    traceZ[i] = pz;
    travel[i] = total;
  }
  const links = Math.max(3, Math.min(23, Math.round(total / (load ? 0.176 : 0.218))));
  let j = 1,
    angle = 0;
  for (let i = 0; i < links; i++) {
    const distance = (total * (i + 0.47)) / links;
    while (j < count - 1 && travel[j] < distance) j++;
    const f = (distance - travel[j - 1]) / (travel[j] - travel[j - 1] || 1);
    const wx = lerp(traceX[j - 1], traceX[j], f),
      wy = lerp(traceY[j - 1], traceY[j], f),
      wz = lerp(traceZ[j - 1], traceZ[j], f);
    const vx = traceX[j] - traceX[j - 1],
      vy = traceY[j] - traceY[j - 1],
      vz = traceZ[j] - traceZ[j - 1];
    const screenX = (vx - vz) * diagonal,
      screenY = vy * up - (vx + vz) * down;
    angle = Math.atan2(screenY, screenX);
    const foreshorten = Math.min(1, Math.hypot(screenX, screenY) / (travel[j] - travel[j - 1] || 1));
    const long = Math.max(0.031, (total / links) * foreshorten * (load ? 0.59 : 0.65)),
      broad = i % 2 === 0;
    const r = load ? (broad ? 0.04 : 0.022) : broad ? 0.079 : 0.042,
      style = { angle, soft: 0.045, bias: 0.052, opacity };
    brush.stamp(wx, wy, wz, 0, 0, long + 0.012, r + 0.011, linkInk, style);
    style.bias = 0.057;
    brush.stamp(wx, wy, wz, 0, 0.004, long, r, broad && !load ? 0xc7cdc3 : broad ? linkEdge : linkSteel, style);
    if (broad) {
      style.bias = 0.062;
      brush.stamp(wx, wy, wz, 0, 0.002, long * 0.47, r * 0.43, linkDark, style);
    }
  }
  // A bronze stop identifies the moving end against both floor and spell marks.
  // It is painted at the world endpoint, so deeper tiles and actors occlude it.
  if (!load) {
    const opts = { angle, soft: 0.055, bias: 0.063, opacity };
    brush.stamp(end.x, end.y, end.z, 0, 0, 0.171, 0.107, linkInk, opts);
    opts.bias = 0.069;
    brush.stamp(end.x, end.y, end.z, 0, 0.005, 0.143, 0.084, marker, opts);
    opts.bias = 0.074;
    brush.stamp(end.x, end.y, end.z, -0.013, 0.018, 0.095, 0.031, 0xe0bd82, opts);
    opts.angle = angle + Math.PI * 0.5;
    opts.bias = 0.079;
    brush.stamp(end.x, end.y, end.z, 0.042 * Math.cos(angle), 0.042 * Math.sin(angle), 0.073, 0.021, linkDark, opts);
  }
}
export function drawWardenChains(
  brush,
  { x, z, face = "quarter", flip = 1, pose = "idle", time = 0, progress = 0, opacity = 1, trailing, target, tiles },
) {
  const r = rig(face, pose),
    p = bounded(progress),
    mir = flip < 0 ? -1 : 1;
  const grip = wrist(x, z, r.hand, mir),
    load = wrist(x, z, r.load, mir);
  const marked = target ?? tiles?.[0];
  let [fx, fz] = heading(face, mir);
  if (marked) {
    const dx = marked.x - x,
      dz = marked.y - z,
      len = Math.hypot(dx, dz);
    if (len > 0.001) {
      fx = dx / len;
      fz = dz / len;
    }
  }
  // Backing the swing toward the same anatomical side keeps the ready pose
  // readable through camera-left, camera-right, and depth-only attacks.
  let nx = fz,
    nz = -fx;
  if ((nx - nz) * r.sign * mir < 0) {
    nx = -nx;
    nz = -nz;
  }
  const tailX = trailing?.x ?? 0,
    tailZ = trailing?.z ?? 0;
  const past = (side, forward, height) => point(x + nx * side + fx * forward, height, z + nz * side + fz * forward);
  // The lifted weight rests beyond the silhouette on the hauling side. A pure
  // ground-plane backswing would disappear behind the body looking up a shaft.
  const across = (side, depth, y) => point(x + (side + depth) * diagonal, y, z + (depth - side) * diagonal);
  const handSide = r.sign * mir;
  const rest = across(handSide * 1.64, 0.16, 0.05),
    ready = across(handSide * 1.72, 0.27, 1.25);
  rest.x += tailX * 0.74;
  rest.z += tailZ * 0.74;
  const center = marked ? point(marked.x, 0.052, marked.y) : past(0, 1.22, 0.052);
  const wing = (d) => (d ? point(d.x, 0.052, d.y) : center);
  const end = throwEndpoint(ready, wing(tiles?.[1]), center, wing(tiles?.[2]), rest, pose, p);
  const charge =
    pose === "ready" || pose === "strike"
      ? 1
      : pose === "windup"
        ? smooth(p)
        : pose === "recover"
          ? 1 - smooth((p - 0.63) / 0.37)
          : 0;
  const arc = pose === "strike" ? 0.2 * Math.sin(Math.PI * bounded((p - 0.14) / 0.49)) : 0.09;
  chain(brush, grip, end, nx, nz, charge, arc, time, opacity, false);
  const heel = across(-handSide * 1.46, -0.04, 0.047);
  heel.x += tailX * 0.7;
  heel.z += tailZ * 0.7;
  chain(brush, load, heel, -nx, -nz, 0, 0.1, time, opacity, true);
}
