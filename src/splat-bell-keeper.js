// Pixel coordinates start at the floor between the Keeper's iron-shod boots.
// The bellfounder's pauldrons are two halves of a cast bell. The crack and
// broken reinforcing band run all the way through the bright striking rim.
const frames = {
  // Body lean and height, clapper grip, shaft angle, free elbow, stride.
  idle: [0, 0, 13, 16, -56, -13, 15, 0],
  left: [0, -1, 13, 16, -50, -14, 17, -3],
  right: [1, 0, 12, 18, -51, -12, 14, 3],
  windup: [-2, -2, 16, 23, 24, -15, 15, -1],
  ready: [-2, 1, 14, 28, 81, -14, 22, -2],
  strike: [3, -4, 15, 12, -28, -8, 12, 1],
  recover: [2, -3, 14, 13, -36, -10, 11, 1],
};
const views = {
  front: [1, 0],
  quarter: [0.93, 2],
  profile: [0.76, 4],
  away: [0.86, 3],
  back: [1, 0],
};

function leg(a, x, foot, lift, near) {
  const shin = (x + foot) * 0.5;
  a.l("soot", x - 2, 14, shin - 2, 7 + lift, 5);
  a.l("plum", x - 1, 14, shin - 1, 8 + lift, 3);
  a.p(
    "iron",
    shin - 3,
    9 + lift,
    shin + 2,
    10 + lift,
    foot + 2,
    4 + lift,
    foot + 4,
    3 + lift,
    foot + 4,
    lift,
    foot - 5,
    lift,
    foot - 4,
    4 + lift,
  );
  a.p(near ? "steel" : "iron", shin - 2, 9 + lift, shin + 1, 9 + lift, foot + 1, 5 + lift, foot - 2, 4 + lift);
  a.l("rim", shin - 2, 9 + lift, shin + 1, 9 + lift);
  a.l(near ? "brass" : "steel", foot - 3, 2 + lift, foot + 2, 2 + lift);
}

function gauntlet(a, x, y) {
  a.p("ink", x - 3, y + 2, x - 1, y + 4, x + 3, y + 3, x + 4, y, x + 2, y - 3, x - 2, y - 3, x - 4, y);
  a.p("iron", x - 3, y + 2, x, y + 3, x + 2, y + 2, x + 2, y, x, y - 2, x - 2, y - 1);
  a.l("brass", x - 2, y + 2, x + 1, y + 2);
  a.d("rim", x + 2, y);
}

function clapper(a, x, y, deg) {
  const angle = (deg * Math.PI) / 180,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  const point = (s, w) => [Math.round(x + s * dx - w * dy), Math.round(y + s * dy + w * dx)];
  const band = (color, s, w, t, v, n = 1) => a.l(color, ...point(s, w), ...point(t, v), n);
  const facet = (color, ...pairs) => a.p(color, ...pairs.flatMap(([s, w]) => point(s, w)));
  // Original suspension eye, wrapped stem and pear-shaped cast iron head.
  facet("iron", [-8, -1], [-8, 2], [-5, 4], [-3, 3], [-2, 1], [-3, -2], [-6, -3]);
  band("steel", -7, 1, -5, 3);
  band("ink", -6, 0, -5, 1);
  facet("soot", [-4, -2], [9, -2], [12, 1], [9, 3], [-4, 2]);
  band("leather", -3, 0, 6, 0, 2);
  band("brass", 6, -2, 6, 2, 2);
  facet("oxide", [8, -2], [10, -3], [13, -5], [17, -5], [19, -3], [19, 2], [17, 5], [13, 6], [10, 4], [8, 2]);
  facet("pine", [10, -2], [14, -5], [17, -5], [19, -3], [19, -1], [17, -2], [13, -3]);
  facet("brass", [8, 0], [10, -2], [13, -3], [17, -3], [18, -1], [17, 2], [14, 4], [11, 3], [9, 1]);
  facet("gold", [11, 1], [13, 0], [16, 0], [17, 1], [15, 3], [13, 4]);
  band("ink", 11, -3, 13, -1);
  band("ink", 13, -1, 12, 0);
  band("wine", 12, 0, 15, 2);
  band("moss", 13, -4, 16, -4);
  facet("iron", [18, -2], [21, -2], [22, 0], [21, 2], [18, 2]);
  band("steel", 20, -1, 21, 0);
}

function cuirass(a, w, back) {
  const x = (n) => Math.round(n * w);
  const p = (c, ...coords) => a.p(c, ...coords.map((v, i) => (i % 2 ? v : x(v))));
  const l = (c, x1, y1, x2, y2, n = 1) => a.l(c, x(x1), y1, x(x2), y2, n);
  p("soot", -9, 24, 9, 24, 9, 15, 12, 6, 5, 5, 0, 9, -6, 4, -10, 6, -9, 14);
  p("pine", -8, 21, 7, 23, 7, 16, 10, 7, 5, 6, 0, 12, -5, 6, -8, 7);
  p("moss", -7, 19, -3, 17, -2, 12, -5, 8, -6, 9);
  p("hide", 2, 22, 6, 22, 4, 14, 5, 8, 2, 10, 0, 14);
  l("brass", -8, 17, 8, 17, 2);
  l("leather", -7, 17, 6, 17);
  // A curved cast shoulder shell flares outward in a low, scalloped rim.
  p(
    "oxide",
    -17,
    22,
    -15,
    26,
    -12,
    28,
    -9,
    33,
    -4,
    35,
    5,
    35,
    11,
    32,
    13,
    28,
    16,
    25,
    18,
    24,
    17,
    21,
    11,
    20,
    6,
    21,
    1,
    19,
    -6,
    20,
    -13,
    19,
    -17,
    20,
  );
  p("pine", -16, 23, -12, 28, -9, 32, -4, 34, 4, 34, 9, 31, 10, 27, 14, 24, 8, 23, 2, 21, -6, 22, -12, 21);
  p("moss", -15, 23, -11, 27, -8, 31, -4, 32, -6, 28, -8, 24, -12, 23);
  p("teal", 2, 30, 6, 32, 9, 30, 10, 27, 13, 25, 8, 25, 5, 27);
  l("brass", -16, 22, -9, 23, 2);
  l("brass", -9, 23, 1, 21, 2);
  l("brass", 2, 21, 7, 23, 2);
  l("brass", 9, 23, 16, 25, 2);
  l("gold", -15, 23, -10, 24);
  l("gold", 10, 24, 15, 25);
  l("soot", -9, 30, -7, 27);
  l("soot", -7, 27, -9, 25);
  l("soot", -9, 25, -8, 22);
  l("ink", -8, 22, -9, 20);
  if (back) {
    p("hide", -4, 32, 0, 34, 4, 33, 2, 30, 5, 24, 2, 23, -1, 28, -2, 25, -5, 26);
    l("strap", -2, 31, 1, 32);
    l("iron", -8, 29, 1, 22, 2);
    l("leather", -8, 30, 1, 23);
    l("hide", 7, 29, 1, 23, 2);
    l("brass", 5, 28, 7, 29);
    p("gold", -1, 24, 1, 25, 3, 23, 1, 21);
    a.d("ink", x(1), 23);
    p("iron", -6, 16, -3, 16, -4, 10, -7, 9, -7, 11);
    l("brass", -6, 13, -5, 14);
  } else {
    l("hide", 0, 27, -1, 18, 2);
    p("soot", -2, 18, 1, 18, 0, 14, -3, 12, -5, 13, -4, 15);
    l("brass", -3, 14, -2, 14);
    p("gold", -2, 24, 0, 25, 2, 23, 0, 21);
    a.d("ink", 0, 23);
  }
}

function hood(a, face) {
  a.p("plum", -6, 28, -7, 32, -4, 38, -1, 40, 3, 39, 6, 36, 6, 32, 4, 28, 1, 26, -3, 28);
  a.p("pine", -6, 32, -3, 37, 0, 39, 3, 38, 5, 36, 1, 36, -2, 34, -3, 30);
  a.l("moss", -4, 35, -1, 38);
  if (face === "back" || face === "away") {
    a.p("soot", -4, 33, 0, 36, 4, 35, 4, 31, 2, 28, 0, 27, -2, 30);
    a.l("pine", -2, 34, 1, 35);
    a.l("moss", -4, 32, -3, 29);
    a.l("brass", -2, 29, 0, 28);
    if (face === "away") {
      a.p("brass", 3, 35, 5, 35, 7, 33, 7, 31, 5, 30, 5, 33);
      a.p("iron", 4, 33, 6, 32, 6, 29, 4, 27, 2, 27, 3, 30);
      a.d("flame", 6, 33);
      a.d("gold", 5, 35);
    }
  } else {
    a.p("ink", -3, 33, 0, 35, 4, 35, 6, 32, 4, 28, 1, 26, -2, 28);
    a.p("brass", -3, 34, 0, 36, 4, 35, 6, 33, 5, 31, 3, 33, -2, 32);
    a.p("iron", -2, 31, 1, 32, 4, 31, 3, 29, 1, 27, -1, 29);
    a.l("ink", -3, 32, 4, 33);
    a.p("brass", 0, 32, 1, 33, 2, 32, 1, 29, 0, 29);
    a.d("flame", face === "profile" ? 4 : -2, 32);
    if (face !== "profile") a.d("flame", 3, 33);
    a.l("moss", -2, 29, 0, 27);
  }
}

export function paintBellKeeper(a, face, pose) {
  const [w, turn] = views[face] ?? views.quarter,
    back = face === "back" || face === "away";
  const [lean, sink, hx, hy, deg, ex, ey, step] = frames[pose] ?? frames.idle;
  const swap = back ? -1 : 1;
  const x = (n) => Math.round(w * n) * swap;
  const handX = x(hx) + turn,
    near = x(9) + step,
    far = x(-8) - step;
  const nearUp = pose === "left" ? 2 : 0,
    farUp = pose === "right" ? 2 : 0;
  leg(a, x(-6), far, farUp, false);
  leg(a, x(6), near, nearUp, true);
  const sleeve = (shoulder, elbow, ey, hand, hy) => {
    a.l("soot", shoulder - 3, 26 + sink, elbow - 3, ey, 6);
    a.l("pine", shoulder - 2, 26 + sink, elbow - 2, ey, 4);
    a.l("soot", elbow - 2, ey - 2, hand - 2, hy - 2, 5);
    a.l("iron", elbow - 1, ey - 1, hand - 1, hy - 1, 3);
    a.l("moss", elbow - 1, ey + 2, elbow + 1, ey + 2);
  };
  const raised = pose === "ready",
    strike = pose === "strike";
  const freeX = x(raised ? -5 : strike ? 4 : -11) + lean;
  const freeY = raised ? 22 : strike ? 12 : 13 + sink;
  sleeve(x(-10) + lean, x(ex), ey, freeX, freeY);
  gauntlet(a, freeX, freeY);
  a.at(lean, sink, () => cuirass(a, w, back));
  a.at(lean + turn, sink, () => hood(a, face));
  sleeve(x(10) + lean, x(raised ? 17 : strike ? 13 : 15), raised ? 25 : strike ? 14 : 17 + sink, handX, hy);
  clapper(a, handX, hy, swap === 1 ? deg : 180 - deg);
  gauntlet(a, handX, hy);
}
