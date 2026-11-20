// Both figures are drawn from the ground up in authored pixels. The mine
// renderer mirrors the completed right-facing figure for the opposite heading.
function aim(face) {
  switch (face) {
    case "front":
      return [0, -1];
    case "quarter":
      return [0.87, -0.49];
    case "profile":
      return [1, 0];
    case "away":
      return [0.87, 0.49];
    default:
      return [0, 1];
  }
}
function step(pose) {
  return pose === "left" ? -1 : pose === "right" ? 1 : 0;
}
function minerBoot(a, hip, knee, toe, raised, far) {
  const { p, l } = a;
  p(
    "soot",
    hip - 3,
    13,
    hip + 3,
    13,
    knee + 3,
    8,
    toe + 1,
    4 + raised,
    toe + 3,
    2 + raised,
    toe + 3,
    raised,
    toe - 4,
    raised,
    toe - 4,
    4 + raised,
    knee - 3,
    8,
  );
  p(far ? "plum" : "wax", hip - 2, 13, hip + 2, 12, knee + 2, 9, knee, 7, knee - 3, 8);
  p(far ? "iron" : "steel", knee - 3, 9, knee, 10, knee + 2, 8, knee, 7, knee - 2, 7);
  p("hide", toe - 3, 6 + raised, toe + 1, 5 + raised, toe, 3 + raised, toe + 2, 1 + raised, toe - 2, 1 + raised);
  l(far ? "leather" : "strap", toe - 3, 5 + raised, toe, 5 + raised);
}

function minerSkull(a, face, elite) {
  const { p, l, d } = a,
    back = face === "back",
    away = face === "away",
    front = face === "front",
    side = face === "profile";
  const nose = front ? 0 : side ? 6 : 4;
  p("soot", -5, 20, -5, 26, -2, 28, 2, 28, 5, 26, 5, 23, 3, 20, 1, 19, -1, 18, -3, 20);
  if (!back) {
    p("dead", -3, 24, 0, 26, 4, 25, 4, 23, nose + 1, 22, 3, 21, 2, 19, -1, 19, -3, 21);
    if (away) {
      p("iron", -4, 24, 1, 26, 3, 25, 3, 22, 1, 20, -2, 20, -4, 22);
      d("skull", 5, 22);
    } else {
      p("skull", front ? -3 : 0, 24, 3, 25, 4, 24, 3, 23, 1, 23, 0, 22, -2, 22);
      l("ink", front ? -3 : 1, 23, front ? -2 : 4, 24);
      if (front) {
        d("ink", 2, 23);
        d("eye", 2, 23);
      } else d("eye", side ? 4 : 3, 23);
      d("ink", nose - 1, 22);
      l("dead", 0, 20, 3, 21);
      l("skull", 0, 21, 2, 21);
      d("bone", 2, 20);
    }
  }
  // Riveted pit helmet with a broad bent brim. The lamp sits off centre;
  // its lateral shell and mounting bracket still read from behind.
  p("iron", -7, 25, -5, 28, -2, 30, 2, 30, 5, 28, 5, 26, 7, 25, 1, 24, -5, 24);
  p("steel", -5, 27, -3, 29, 1, 30, 3, 29, 0, 28, -3, 27);
  l("soot", -6, 25, 5, 26);
  l("rim", -4, 25, 1, 26);
  const lx = back ? -5 : away ? -5 : front ? -3 : side ? 5 : 3,
    ly = back ? 26 : 27;
  p("ink", lx - 2, ly - 1, lx - 2, ly + 2, lx, ly + 3, lx + 2, ly + 2, lx + 2, ly - 1, lx, ly - 2);
  p("brass", lx - 1, ly - 1, lx - 1, ly + 1, lx, ly + 2, lx + 1, ly + 1, lx + 1, ly - 1);
  if (back || away) {
    l("leather", lx - 1, ly, lx, ly + 1);
    d("gold", lx - 1, ly);
  } else {
    l("gold", lx, ly, lx + 1, ly + 1);
    d("flame", lx, ly + 1);
  }
  if (back) {
    p("iron", -3, 24, 3, 25, 4, 22, 1, 20, -3, 21);
    l("steel", -3, 23, 1, 24);
  }
  if (elite) {
    l("scarlet", -5, 27, 1, 28, 2);
    l("brass", -5, 28, -2, 30);
  }
}

function pickRig(face, pose, gait) {
  const [dx, dy] = aim(face),
    straight = dx === 0;
  let gx = 9 + gait,
    gy = 12 - Math.abs(gait),
    hx = 21 + gait,
    hy = 21 - Math.abs(gait);
  if (pose === "windup") {
    gx = 0;
    gy = 17;
    hx = -12;
    hy = 26;
  }
  if (pose === "ready") {
    gx = -3;
    gy = 21;
    hx = -13;
    hy = 29;
  }
  if (pose === "strike") {
    gx = straight ? (face === "back" ? 11 : 6) : 9;
    gy = dy > 0 ? 17 : 12;
    hx = gx + (straight ? 3 : Math.round(dx * 13));
    hy = gy + Math.round(dy * 10) - (straight ? 0 : 4);
  }
  if (pose === "recover") {
    gx = straight ? 7 : 8;
    gy = 12;
    hx = gx + (straight ? 5 : 10);
    hy = gy + (dy > 0 ? 7 : 0);
  }
  const span = Math.hypot(hx - gx, hy - gy),
    ux = (hx - gx) / span,
    uy = (hy - gy) / span;
  return { gx, gy, hx, hy, ux, uy, bx: gx - ux * 6, by: gy - uy * 6 };
}
function drawPick(a, rig, elite) {
  const { l, p, d } = a,
    { gx, gy, hx, hy, ux, uy, bx, by } = rig;
  l("soot", bx, by, hx, hy, 2);
  l("leather", bx, by, hx, hy);
  l("strap", gx + ux * 3, gy + uy * 3, hx, hy);
  const pt = (u, v) => [Math.round(hx + uy * u + ux * v), Math.round(hy - ux * u + uy * v)];
  const poly = (c, ...xy) => {
    const pts = [];
    for (let i = 0; i < xy.length; i += 2) pts.push(...pt(xy[i], xy[i + 1]));
    p(c, ...pts);
  };
  // A long single ice-pick tine and a shorter battered chisel on the poll.
  poly("iron", -7, -2, -6, 1, -3, 2, 1, 3, 5, 2, 8, 0, 10, -3, 5, -1, 2, 0, -2, 0, -5, -1);
  poly("steel", -6, 0, -3, 2, 1, 2, 5, 1, 8, -1, 4, 0, 0, 1, -4, 0);
  l("rim", ...pt(0, 2), ...pt(4, 1));
  d("rim", ...pt(9, -2));
  l(elite ? "gold" : "brass", ...pt(-1, -1), ...pt(1, -1));
}
function minerArm(a, sx, sy, ex, ey, gx, gy, far) {
  const { p, l, d } = a;
  p(far ? "soot" : "hide", sx - 2, sy + 1, sx + 2, sy + 1, ex + 2, ey, ex, ey - 2, sx - 2, sy - 2);
  l(far ? "wax" : "leather", sx - 1, sy, ex - 1, ey + 1, 2);
  l("soot", ex, ey, gx - 1, gy, 2);
  l(far ? "dead" : "skull", ex, ey + 1, gx, gy + 1);
  l("iron", gx - 1, gy, gx + 1, gy);
  d(far ? "dead" : "skull", gx, gy + 1);
}
export function paintMiner(a, face, pose, elite) {
  const { p, l, d } = a,
    gait = step(pose),
    back = face === "away" || face === "back",
    side = face === "profile";
  const driving = pose === "strike",
    raising = pose === "ready",
    crouch = driving ? -2 : pose === "windup" ? -1 : 0;
  const lean = face === "front" || face === "back" ? 0 : driving ? 3 : raising ? -2 : 1;
  minerBoot(a, -3, -7 - gait, -6 - gait * 2, Math.max(0, -gait), true);
  minerBoot(a, 3, 6 + gait, 4 + gait * 2 + (driving ? 2 : 0), Math.max(0, gait), false);
  a.at(lean, crouch, () => {
    const rig = pickRig(face, pose, gait),
      { gx, gy, ux, uy } = rig;
    const turnBack = face === "back";
    if (turnBack) drawPick(a, rig, elite);
    // Low shoulder, arched back and stiff leather bib. The dark silhouette
    // of the bucket slung at the left hip makes the overloaded gait visible.
    p("soot", -10, 15, -11, 21, -8, 25, -5, 26, -2, 24, 2, 23, 6, 21, 7, 16, 5, 11, 1, 10, -2, 11, -6, 10, -8, 13);
    p("wax", -9, 20, -8, 24, -4, 25, 1, 23, 4, 21, 4, 16, 1, 13, -5, 13, -8, 15);
    p("leather", -8, 21, -8, 24, -5, 25, -2, 24, -3, 22, -7, 20);
    p("iron", -11, 17, -7, 17, -6, 13, -7, 9, -11, 10, -12, 14);
    l("steel", -11, 16, -7, 16);
    d("brass", -8, 14);
    if (back) {
      p("hide", -7, 23, -3, 24, 3, 22, 5, 19, 2, 17, -4, 16, -7, 19);
      l("strap", -6, 23, 2, 16, 2);
      l("soot", -6, 16, 3, 17);
      if (turnBack) {
        l("leather", 3, 23, -4, 15, 2);
        d("brass", -2, 19);
        p("wax", -5, 19, -2, 20, 1, 18, 0, 16, -4, 16);
        l("strap", -5, 19, -1, 19);
      }
    } else {
      p("oxide", -5, 20, 2, 22, 5, 20, 5, 14, 3, 9, 1, 8, -2, 10, -5, 9, -5, 14);
      p("leather", -4, 20, -1, 21, 2, 20, 2, 17, -3, 15);
      l("hide", -6, 22, -3, 18, 2);
      l("strap", 1, 21, 4, 23);
      l("soot", -5, 14, 4, 15);
      d("brass", 1, 15);
    }
    // The unlit rear of the hammering shoulder stays broad beneath the lamp.
    p("soot", -10, 20, -10, 23, -7, 26, -4, 26, -2, 24, -3, 21, -7, 20);
    p("iron", -9, 23, -7, 25, -4, 25, -3, 24, -6, 23, -8, 21);
    l(elite ? "gold" : "steel", -9, 23, -6, 25);
    if (elite) {
      l("brass", -8, 21, -5, 22);
      d("gold", -4, 23);
    }
    const hx = turnBack ? 0 : side ? 7 : face === "front" ? 0 : 3;
    a.at(hx, 0, () => minerSkull(a, face, elite));
    const rearX = gx - ux * 3,
      rearY = gy - uy * 3,
      leadX = gx + ux * 2,
      leadY = gy + uy * 2;
    minerArm(a, -5, 21, -6 + (driving ? 4 : 0), 15, rearX, rearY, true);
    if (!turnBack) drawPick(a, rig, elite);
    minerArm(a, 3, 20, raising ? 1 : driving ? 8 : 6, raising ? 22 : 16, leadX, leadY, false);
    l("dead", rearX, rearY, rearX + 1, rearY + 1);
  });
}

function archerBow(face, pose) {
  const straight = face === "front" || face === "back",
    gait = step(pose);
  const [ux, uy] = aim(face),
    drawn = pose === "ready",
    released = pose === "strike",
    nocking = pose === "windup";
  const aimPose = drawn || released || nocking;
  if (!aimPose) {
    const recovering = pose === "recover";
    const x = straight ? 13 : 15,
      y = (recovering ? 21 : 16) + gait;
    return { x, y, ux: 1, uy: 0, ax: recovering ? 0.24 : 0.04, ay: 1, nx: x - 8, ny: y, depth: 7, arrow: false };
  }
  // The nock moves from the centre of the bow to the cheek on a full draw.
  // The released string springs back down the same projected arrow axis.
  const projection = straight ? 0.56 : 1;
  const pull = (nocking ? 6 : drawn ? 13 : 3) * projection;
  const reach = (nocking ? 8 : 13) * projection;
  const x = straight ? 8 : 2 + ux * reach,
    y = 27 + uy * reach;
  return {
    x,
    y,
    ux,
    uy,
    ax: straight ? 0.71 : pose === "strike" ? 0.2 : 0.1,
    ay: straight ? 0.76 : 1,
    nx: x - ux * pull,
    ny: y - uy * pull,
    depth: 4,
    arrow: drawn || nocking,
  };
}
export function archerNock(face, pose) {
  const b = archerBow(face, pose);
  return [Math.round(b.nx), Math.round(b.ny)];
}
function longbow(a, b, elite) {
  const { l, d } = a,
    { x, y, ux, uy, ax, ay, nx, ny } = b;
  const limb = (along, bend) => [Math.round(x + along * ax - bend * ux), Math.round(y + along * ay - bend * uy)];
  // Wood thickens at the riser, narrows through the working limbs and hooks
  // forward at the nocks. Leave the middle of the bow open to show draw.
  const top = limb(13, b.depth),
    bottom = limb(-13, b.depth + 1);
  l("steel", ...top, nx, ny);
  l("steel", nx, ny, ...bottom);
  for (const side of [-1, 1]) {
    const bend = b.depth + (side === 1 ? 0 : 1);
    const joint = limb(side * 5, 1),
      elbow = limb(side * 9, 3),
      hook = limb(side * 12, bend + 1),
      tip = limb(side * 13, bend);
    l("hide", x, y, ...joint, 2);
    l("leather", ...joint, ...elbow, 2);
    l("strap", ...elbow, ...hook);
    l("bone", ...hook, ...tip);
    l("strap", x, y, ...joint);
  }
  l(elite ? "gold" : "linen", ...limb(-1, 0), ...limb(1, 0));
  if (b.arrow) {
    const tx = x + ux * 4,
      ty = y + uy * 4;
    l("linen", nx, ny, tx, ty);
    const crossX = -uy,
      crossY = ux;
    l("steel", tx - ux * 2 - crossX, ty - uy * 2 - crossY, tx, ty);
    l("rim", tx - ux * 2 + crossX, ty - uy * 2 + crossY, tx, ty);
    d("scarlet", nx - ux, ny - uy);
  }
}
function archerBoot(a, x, knee, toe, h, far) {
  const { p, l } = a;
  p(
    "soot",
    x - 1,
    17,
    x + 2,
    16,
    knee + 1,
    10,
    toe + 1,
    4 + h,
    toe + 2,
    2 + h,
    toe + 3,
    1 + h,
    toe + 3,
    h,
    toe - 2,
    h,
    toe - 2,
    3 + h,
    knee - 1,
    10,
  );
  l(far ? "plum" : "iron", x, 16, knee, 10, 2);
  l(far ? "hide" : "leather", knee, 9, toe, 4 + h, 2);
  l(far ? "wax" : "strap", toe - 1, 5 + h, toe, 6 + h);
  l("hide", toe, 1 + h, toe + 2, 1 + h);
}
function quiver(a, elite) {
  const { p, l } = a;
  // Two separated tails above a shorter shaft give the quiver a forked
  // silhouette at gameplay scale.
  l("leather", -4, 25, -8, 32);
  for (const [x, y] of [
    [-11, 35],
    [-6, 38],
  ]) {
    l("strap", -4, 24, x, y - 2);
    p(elite ? "brass" : "scarlet", x + 1, y - 3, x - 1, y - 3, x - 2, y, x - 1, y, x, y + 1, x + 1, y);
    l(elite ? "gold" : "hem", x - 2, y, x, y - 2);
  }
  p("soot", -8, 28, -5, 29, -1, 19, -2, 15, -5, 16, -8, 24);
  l("hide", -7, 27, -3, 17, 2);
  l("leather", -7, 27, -4, 21);
  l("strap", -8, 28, -4, 29);
}
function hunterHead(a, face, elite) {
  const { p, l, d } = a,
    back = face === "back",
    away = face === "away",
    front = face === "front",
    side = face === "profile";
  // An angular, forward crown and deep eye opening distinguish this hood
  // from the Wayfarer's rounded travel hood.
  p("soot", -6, 32, -4, 35, -3, 37, 0, 36, 3, 36, 5, 33, 5, 30, 3, 27, -1, 26, -4, 27, -5, 29, -7, 29);
  p("pine", -5, 32, -4, 35, -3, 37, 2, 35, 4, 34, 4, 32, 1, 32, -2, 30, -4, 28, -6, 29);
  p("moss", -4, 34, -3, 36, -1, 35, 2, 35, 3, 34, -1, 34, -4, 32);
  if (back) {
    p("pine", -5, 30, -4, 33, 1, 34, 4, 32, 3, 29, 1, 27, -2, 27, -3, 29);
    l("moss", -2, 32, 1, 33);
    d("teal", -4, 31);
    return;
  }
  if (away) {
    p("pine", -4, 31, 1, 34, 4, 33, 4, 30, 2, 28, -1, 27, -4, 29);
    l("moss", -4, 32, -1, 34);
    l("dead", 4, 31, 5, 30);
    d("skull", 5, 30);
    return;
  }
  if (front) {
    p("ink", -4, 32, -2, 34, 2, 34, 4, 32, 3, 29, 1, 27, -1, 27, -3, 29);
    l("dead", -3, 32, 0, 33);
    l("dead", 0, 33, 2, 32);
    d("eye", -2, 32);
    d("eye", 2, 32);
    l("skull", 0, 31, 0, 30);
    l("dead", -2, 29, 0, 28);
    d("skull", 1, 29);
    if (elite) l("brass", -4, 34, -2, 35);
    return;
  }
  const nose = front ? 0 : side ? 5 : 3;
  p("ink", front ? -4 : -2, 32, 2, 34, 4, 33, 4, 31, nose + 1, 30, 3, 28, 0, 27, -2, 28);
  p("dead", front ? -3 : 0, 32, 0, 33, 3, 33, 4, 32, 2, 31, 0, 30, -2, 30);
  l("ink", front ? -2 : 1, 32, front ? -1 : 3, 32);
  d("eye", front ? -2 : 3, 32);
  if (front) d("eye", 2, 32);
  l("skull", nose, 31, nose + 1, 30);
  l("dead", 0, 28, 2, 29);
  if (elite) l("brass", -4, 34, -2, 35);
}
function hunterArm(a, sx, sy, ex, ey, gx, gy, far) {
  const { p, l, d } = a;
  p(far ? "iron" : "pine", sx - 1, sy + 1, sx + 1, sy + 1, ex + 1, ey, ex, ey - 1, sx - 1, sy - 1);
  l(far ? "dead" : "skull", ex, ey, gx, gy);
  l("leather", ex, ey, gx + (ex - gx) * 0.35, gy + (ey - gy) * 0.35, 2);
  d(far ? "dead" : "skull", gx, gy);
}
export function paintArcher(a, face, pose, elite) {
  const { p, l, d } = a,
    gait = step(pose),
    back = face === "away" || face === "back",
    side = face === "profile";
  const full = pose === "ready",
    release = pose === "strike",
    wind = pose === "windup",
    draw = full || release || wind;
  const spread = draw ? 2 : 0,
    b = archerBow(face, pose);
  archerBoot(a, -2, -2 - gait, -4 - gait * 2 - spread, Math.max(0, -gait), true);
  archerBoot(a, 2, 2 + gait, 3 + gait * 2 + spread, Math.max(0, gait), false);
  quiver(a, elite);
  p("soot", -4, 28, -2, 30, 2, 30, 5, 27, 4, 22, 3, 18, 4, 13, 2, 12, 0, 14, -2, 12, -4, 13, -3, 19, -5, 24);
  p("wax", -3, 26, 0, 28, 3, 27, 3, 23, 1, 19, -2, 18, -3, 22);
  if (!back) {
    p("dead", -2, 25, 1, 26, 3, 25, 2, 23, -1, 22);
    l("iron", -2, 24, 1, 24);
    l("hide", -3, 27, 2, 20, 2);
  }
  l("leather", -3, 19, 3, 20);
  d("brass", 1, 20);
  // A tapered split oilcloth mantle falls nearly to the ankles.
  const hem = -8 - gait;
  p(
    "pine",
    -5,
    28,
    -2,
    30,
    2,
    29,
    4,
    27,
    1,
    24,
    -2,
    21,
    -3,
    15,
    -4,
    12,
    -3,
    13,
    hem,
    5,
    hem + 1,
    12,
    hem - 1,
    10,
    -6,
    20,
  );
  p("moss", -5, 27, -3, 29, 0, 29, 1, 28, -2, 27, -5, 23, -6, 20);
  p("soot", -3, 21, -2, 16, -3, 11, -6, 8, -5, 14);
  if (back) {
    p("pine", -4, 29, 2, 29, 4, 27, 4, 23, 2, 18, 3, 12, 0, 8, 0, 13, -3, 11, -3, 16);
    p("moss", -4, 28, -1, 29, 3, 27, 1, 27, -2, 26);
    l("hide", -4, 27, 2, 19, 2);
    if (face === "back") quiver(a, elite);
  }
  if (elite) {
    l("brass", -5, 26, -2, 28);
    l("gold", -4, 27, -3, 27);
  }
  const headX = side ? 2 : face === "quarter" || face === "away" ? 1 : 0;
  a.at(headX, 0, () => hunterHead(a, face, elite));
  if (draw) {
    // At full draw the string hand is at the cheek, and its elbow projects
    // behind the shoulder. Release opens the fingers toward the quiver.
    const handX = release ? headX - 3 : Math.round(b.nx),
      handY = release ? 28 : Math.round(b.ny);
    const ex = full || release ? -8 : -2,
      ey = full || release ? 25 : 21;
    hunterArm(a, -3, 26, ex, ey, handX, handY, true);
    hunterArm(a, 2, 26, 2 + (b.x - 2) * 0.46, 26 + (b.y - 26) * 0.46, b.x, b.y, false);
  } else {
    hunterArm(
      a,
      -3,
      26,
      pose === "recover" ? -6 : -4,
      pose === "recover" ? 23 : 21,
      pose === "recover" ? 0 : -3,
      pose === "recover" ? 23 : 18,
      true,
    );
    hunterArm(a, 2, 26, 4, 21, b.x, b.y, false);
  }
  longbow(a, b, elite);
  d("skull", b.x, b.y + 1);
}
