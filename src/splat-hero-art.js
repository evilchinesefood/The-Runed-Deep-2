// The Wayfarer's boots mark (0,0). A left view mirrors this drawing after
// painting; the weapon hand and lamp switch depth before that mirror.
export function wayfarerHeading(facing) {
  const dx = Math.sign(facing?.dx || 0),
    dz = Math.sign(facing?.dy || 0);
  const side = dx - dz,
    front = dx + dz;
  let face = !side ? (front < 0 ? "back" : "front") : !front ? "profile" : front < 0 ? "away" : "quarter";
  if (side < 0) face += "Left";
  return { face, flip: Math.sign(side) || 1, dx, dz };
}

function fitting(rarity) {
  return rarity === "legendary" || rarity === "rare" ? "gold" : rarity === "magic" ? "rim" : "steel";
}

function boot(a, hip, foot, y, near, mail, bearing) {
  const { p, l } = a,
    shin = foot + 1,
    knee = hip + (foot - hip) * 0.4;
  p("soot", hip - 2, 17, hip + 2, 17, knee + 2, 10, shin + 1, 6, foot + 1, y + 2, foot - 2, y + 2, knee - 2, 9);
  p(near ? "hide" : "plum", hip - 2, 16, hip + 1, 16, knee + 1, 12, knee, 9, knee - 2, 10);
  p(near ? "leather" : "hide", knee - 2, 10, knee, 11, shin + 1, 8, foot + 1, y + 2, foot - 2, y + 2);
  p(
    "soot",
    foot - 2,
    y + 4,
    foot + 1,
    y + 4,
    foot + 2 + bearing,
    y + 2,
    foot + 3 + bearing,
    y + 1,
    foot + 3 + bearing,
    y,
    foot - 3,
    y,
    foot - 3,
    y + 1,
  );
  l(near ? "strap" : "leather", foot - 2, y + 4, foot + 1, y + 5);
  if (mail) {
    p("iron", knee - 2, 10, knee + 1, 11, shin + 1, 8, foot, 6, foot - 2, 7);
    l("steel", knee - 1, 10, knee + 1, 10);
  }
  p(
    near ? "leather" : "hide",
    foot - 2,
    y + 4,
    foot,
    y + 4,
    foot + 1 + bearing,
    y + 2,
    foot + 2 + bearing,
    y + 1,
    foot,
    y + 1,
    foot - 2,
    y + 2,
  );
  if (near) l("strap", foot + 1, y + 2, foot + 2 + bearing, y + 1);
}
function mantle(a, back, side, cape, step, mail) {
  const { p, l } = a;
  // The split is cut into the hem; unlike a symmetrical triangular cape,
  // the long tail projects past the boot opposite the sword shoulder.
  const hem = mail ? 8 : 6,
    far = cape * (side ? 14 : 12) + step,
    root = cape * 4,
    short = -cape * 3;
  p(
    "wine",
    root,
    29,
    short,
    27,
    short + 2,
    20,
    short,
    hem + 6,
    root,
    hem + 2,
    root + cape,
    hem + 5,
    far,
    hem,
    far - cape,
    hem + 7,
  );
  p("scarlet", root + cape, 28, root - cape, 26, root + cape, 20, far, hem + 1, far - cape, hem + 8);
  p("cloak", root, 27, root + 2 * cape, 26, root + 2 * cape, 21, far - cape, hem + 4, root + cape, hem + 9);
  if (back) {
    p(
      "scarlet",
      root,
      29,
      short,
      27,
      short + 1,
      22,
      short - 1,
      hem + 6,
      root - cape,
      hem + 4,
      root,
      hem + 8,
      far,
      hem + 1,
      root + cape,
      20,
    );
    p("cinder", root, 28, short, 27, short, 25, root - cape, 23, root + cape, 19, root + cape, 24);
    p("wine", short, 21, short, hem + 6, root - cape, hem + 4, root, hem + 12);
  }
  l("cinder", far - cape, hem + 3, far, hem + 1);
}
function torso(a, back, profile, mail, hand) {
  const { p, l, d } = a,
    w = profile ? 3 : 5;
  // Split traveling coat vs a flared, mid-thigh iron hauberk.
  if (mail) {
    p("soot", -w - 1, 22, w + 1, 22, w + 2, 12, 4, 9, 1, 10, -2, 9, -w - 1, 11);
    p("iron", -w, 21, w, 22, w + 1, 13, 3, 11, 1, 12, -2, 10, -w, 12);
    l("steel", -w, 13, -1, 12);
    l("rim", 2, 13, w, 14);
  } else {
    p("pine", -w, 23, w, 23, w + 2, 12, 3, 10, 1, 13, -2, 10, -w - 1, 12);
    p("wax", -w, 21, 0, 21, -1, 14, -3, 11, -w, 12);
    p("moss", 0, 18, 3, 19, 4, 15, 2, 14, 1, 12, 0, 14);
    l("leather", -w + 1, 12, -2, 11);
    l("strap", 3, 12, w, 13);
  }
  p(mail ? "iron" : "wax", -w, 27, -2, 29, 2, 28, w, 26, w, 21, 3, 17, -3, 17, -w, 22);
  p(mail ? "steel" : "hide", -w + 1, 26, -1, 28, 2, 27, w - 1, 25, w - 1, 22, 0, 20, -3, 20);
  if (!back) {
    if (mail) {
      l("rim", -w + 1, 25, -1, 26);
      l("iron", -3, 23, 1, 23);
      l("iron", 1, 21, 3, 22);
    } else {
      p("pine", -3, 26, 1, 27, w - 1, 25, 1, 23, -3, 22);
      l("moss", -3, 25, 0, 26);
    }
    l("soot", -hand * (w - 1), 26, hand * 3, 19, 2);
    l("leather", -hand * (w - 1), 26, hand * 3, 19);
    d("gold", hand, 22);
  }
  l("ink", -w, 18, w, 19, 2);
  l("leather", -w, 19, w - 1, 20);
  l("gold", 0, 19, 1, 19);
  // Small waxed belt pouch opposite the clasp.
  p("hide", hand * 3, 19, hand * 5, 19, hand * 6, 18, hand * 6, 16, hand * 3, 16);
  l("strap", hand * 3, 18, hand * 5, 18);
}
function head(a, view, mail) {
  const { p, l, d } = a,
    straight = view === "front",
    back = view === "back",
    away = view === "away",
    profile = view === "profile";
  const nose = straight ? 0 : profile ? 5 : 3;
  // A red-lined canvas hood falls behind the collar in the light kit. Mail
  // exposes a steel kettle brim, cheek guards and the rust-colored lining.
  if (mail) {
    p("soot", -5, 31, -5, 35, -2, 38, 2, 38, 5, 36, 5, 34, 6, 33, 3, 32, 2, 28, -3, 28);
    p("iron", -5, 34, -3, 37, 0, 38, 3, 37, 4, 35, 3, 34, -2, 33);
    p("steel", -4, 35, -1, 38, 2, 38, 3, 37, 0, 36, -2, 34);
    l("rim", -3, 36, -1, 37);
    l("steel", -5, 33, 5, 34);
  } else {
    p("wine", -6, 30, -6, 34, -4, 37, -1, 38, 2, 38, 5, 35, 5, 33, 3, 32, 2, 28, -2, 27, -4, 29, -6, 28);
    p("scarlet", -5, 33, -4, 36, -1, 38, 2, 37, 4, 35, 1, 34, -2, 33, -4, 30);
    p("cinder", -4, 35, -1, 37, 1, 37, 3, 36, 1, 36, -2, 35);
    l("cloak", -5, 33, -4, 35);
  }
  if (back) {
    p(mail ? "iron" : "scarlet", -4, 34, 0, 36, 4, 34, 4, 31, 2, 29, -1, 28, -3, 30);
    p(mail ? "steel" : "cloak", -4, 34, -1, 36, 1, 36, -1, 34, -3, 32);
    if (mail) l("steel", -3, 31, 2, 30);
    else l("wine", 0, 34, 2, 31);
    return;
  }
  if (away) {
    p(mail ? "iron" : "scarlet", -4, 34, 0, 36, 4, 35, 4, 30, 1, 28, -3, 29, -5, 31);
    l(mail ? "steel" : "cloak", -4, 34, -1, 36);
    p("shade", 3, 34, 5, 33, 5, 31, 6, 31, 6, 30, 4, 30, 3, 29);
    l("skin", 4, 32, 5, 31);
    d("honey", 6, 31);
    l("hide", 3, 29, 4, 29);
    return;
  }
  if (straight) {
    p("beard", -4, 33, -2, 34, 3, 34, 4, 33, 3, 30, 1, 28, -1, 28, -3, 30);
    p("skin", -3, 33, -1, 34, 2, 34, 3, 33, 2, 30, 0, 29, -2, 30);
    d("ink", -2, 33);
    d("ink", 2, 33);
    d("honey", -2, 31);
    l("honey", 0, 33, 0, 31);
    d("bone", 0, 31);
    l("hide", -2, 29, 0, 28);
    l("shade", 0, 29, 2, 30);
    if (mail) {
      d("steel", -4, 32);
      d("steel", 3, 31);
    }
    return;
  }
  const left = straight ? -3 : profile ? 0 : -2,
    right = straight ? 3 : 4;
  p("shade", left - 1, 33, right, 34, right, 32, nose + 1, 31, right, 30, 2, 28, -1, 28, left - 1, 30);
  p("skin", left, 33, right - 1, 33, right - 1, 32, nose + 1, 31, 2, 29, 0, 29, left, 30);
  l("ink", straight ? -3 : 1, 33, straight ? -2 : 3, 33);
  if (straight) d("ink", 2, 33);
  l("honey", nose, 32, nose + 1, 31);
  d("bone", nose, 31);
  l("beard", left, 30, 0, 28);
  l("hide", 0, 28, 2, 29);
  if (!straight) d("honey", 1, 31);
  if (mail) {
    l("iron", left - 1, 33, left - 1, 30);
    d("rim", left - 1, 33);
  } else {
    l("wine", left - 2, 33, left - 2, 30);
    d("scarlet", left - 3, 31);
  }
}
function scarf(a, back, profile, cape, rarity) {
  const { p, l, d } = a;
  p("shade", -5, 28, -3, 30, 2, 29, 5, 28, 4, 26, 1, 24, -2, 24, -5, 26);
  p("linen", -4, 28, -2, 29, 1, 28, 4, 28, 3, 26, 0, 25, -3, 26);
  l("bone", -3, 28, 1, 27);
  if (back) l("linen", -3, 28, 2, 27);
  else {
    p("linen", cape, 26, cape * 3, 26, cape * 3, 23, cape * 2, 22, cape, 24);
    l("bone", cape, 26, cape * 2, 25);
    l(fitting(rarity), cape * 5, 26, cape * 5, 27);
  }
  if (profile) d("bone", 3, 27);
}

function otherHand(a, gear, x, y, mail, slant) {
  const { p, l, d } = a,
    s = x < 0 ? -1 : 1;
  p(mail ? "iron" : "hide", x - s * 3, 25, x - s, 24, x + s, 21, x + slant, y, x - s * 2, y + 1, x - s * 2, 20);
  l(mail ? "steel" : "strap", x - s * 2, y + 3, x, y + 2);
  const trim = fitting(gear.offhandRarity);
  if (gear.offhand === "shield") {
    a.at(x + s, y - 1, () => {
      p("soot", -5, 3, -3, 6, 1, 7, 4, 5, 5, 1, 4, -3, 1, -6, -2, -6, -5, -3, -6, 0);
      p("steel", -5, 2, -3, 5, 1, 6, 4, 4, 4, 0, 2, -4, -1, -5, -4, -3);
      p("wax", -4, 2, -2, 4, 1, 5, 3, 3, 3, 0, 1, -3, -1, -4, -3, -2);
      l("leather", -3, 1, 0, 4);
      l("strap", -2, -2, 2, 2);
      p("iron", -2, 1, 0, 2, 2, 0, 1, -2, -1, -2);
      d(trim, 0, 1);
      l(trim, -4, 3, -2, 5);
    });
  } else if (gear.offhand === "lantern") {
    const echo = gear.echo,
      frame = trim,
      gem = echo ? "wisp" : "flame";
    a.at(x + slant + s, y, () => {
      l("ink", -1, 0, -2, -2);
      l(frame, -2, -2, 0, -3);
      l(frame, 0, -3, 2, -1);
      d("skin", 0, 0);
      if (echo) {
        p("soot", -4, -5, -2, -3, 1, -3, 4, -5, 4, -8, 1, -11, -1, -11, -4, -8);
        p("teal", -3, -5, 0, -4, 3, -5, 3, -8, 0, -10, -3, -8);
        l("wisp", 1, -5, -1, -7);
        d("silver", -1, -7);
        l("frost", 0, -9, 2, -8);
        p("steel", -4, -6, -4, -4, -2, -3, 0, -4);
        l("rim", 1, -4, 4, -5);
        l(trim, -1, -10, 1, -10);
      } else {
        p("soot", -3, -5, -2, -4, 1, -4, 3, -5, 2, -9, -2, -9);
        p("amberGlass", -2, -5, 1, -5, 1, -8, -2, -8);
        l(gem, 0, -6, -1, -7);
        d("silver", 0, -7);
        l(frame, -3, -5, 2, -5);
        l(frame, -2, -9, 2, -9);
      }
    });
  } else d("skin", x, y);
}

function blade(a, gear, x, y, ux, uy, edgeSide, lengthScale = 1) {
  const norm = Math.hypot(ux, uy) || 1;
  ux /= norm;
  uy /= norm;
  const pt = (u, v) => [
    Math.round(x + uy * edgeSide * u + ux * v * lengthScale),
    Math.round(y - ux * edgeSide * u + uy * v * lengthScale),
  ];
  const ln = (c, u, v, w, k, width = 1) => a.l(c, ...pt(u, v), ...pt(w, k), width);
  const pg = (c, ...coords) => {
    const pts = [];
    for (let i = 0; i < coords.length; i += 2) pts.push(...pt(coords[i], coords[i + 1]));
    a.p(c, ...pts);
  };
  const dot = (c, u, v) => a.d(c, ...pt(u, v));
  const trim = fitting(gear.weaponRarity);
  const rune = gear.rune,
    special = gear.rimewake;
  if (gear.weapon === "axe") {
    ln("ink", 0, -4, 0, 12, 2);
    ln("strap", 0, -4, 0, 11);
    ln("leather", 0, 3, 0, 8);
    dot(trim, 0, -4);
    ln(trim, 0, 7, 1, 7);
    if (special) {
      // Rimewake's long icicle beard and forked poll are part of the relic.
      pg(
        "iron",
        -4,
        13,
        -3,
        15,
        -1,
        13,
        1,
        13,
        3,
        12,
        6,
        14,
        7,
        16,
        8,
        15,
        7,
        10,
        6,
        6,
        3,
        2,
        4,
        8,
        2,
        9,
        -1,
        9,
        -3,
        10,
      );
      pg("steel", -1, 11, 1, 12, 3, 11, 6, 13, 7, 14, 6, 10, 4, 8, 4, 10, 1, 10);
      ln("frost", 4, 4, 6, 7);
      ln("frost", 6, 7, 7, 11);
      ln("silver", 7, 11, 8, 15);
      ln("frost", -3, 11, -3, 13);
      pg("teal", 0, 10, 2, 11, 4, 11, 2, 9);
      dot(rune || "frost", 2, 10);
    } else {
      pg("iron", -2, 12, 0, 13, 2, 12, 4, 12, 7, 15, 7, 10, 5, 7, 3, 5, 3, 9, 1, 9, -2, 10);
      pg("steel", 0, 12, 2, 11, 4, 11, 6, 13, 6, 10, 4, 9, 2, 10, -1, 11);
      ln(rune || "rim", 4, 6, 6, 9);
      ln(rune || "silver", 6, 9, 7, 13);
      dot(trim, 0, 11);
    }
  } else if (gear.clapper) {
    // The suspension eye protrudes below the wrapped haft and the striking
    // head has the pear profile of the weight the Bell Keeper carries.
    ln("iron", 0, -4, 0, 9, 2);
    pg("brass", -1, -6, 1, -6, 2, -4, 1, -3, -1, -3, -2, -5);
    dot("ink", 0, -5);
    ln("leather", 0, -2, 0, 5, 2);
    ln("strap", 0, 0, 0, 4);
    ln("gold", -1, 6, 1, 6);
    pg("oxide", -1, 7, 2, 7, 4, 10, 5, 13, 4, 16, 2, 18, -2, 18, -4, 16, -5, 13, -4, 11);
    pg("brass", 0, 8, 2, 9, 3, 12, 3, 15, 1, 17, -2, 16, -3, 14, -2, 11);
    ln("gold", -2, 13, -1, 16);
    pg("iron", -2, 17, 2, 17, 2, 19, 0, 20, -2, 19);
    dot("rim", 0, 19);
    ln("ink", 1, 10, 0, 12);
    ln("ink", 0, 12, 2, 13);
    ln(rune || "moss", 2, 13, 0, 16);
    dot("rim", -2, 15);
  } else if (gear.weapon === "hammer") {
    ln("ink", 0, -4, 0, 13, 2);
    ln("strap", 0, -4, 0, 12);
    ln("leather", 0, 0, 0, 7, 2);
    ln("strap", 0, 2, 0, 8);
    ln(trim, -1, 8, 1, 8);
    pg("iron", -5, 9, -5, 14, -3, 15, 4, 15, 6, 13, 6, 9, 4, 8, 2, 9, -2, 9, -3, 8);
    pg("steel", -4, 13, -2, 14, 4, 14, 5, 13, 3, 12, -2, 12);
    ln(trim, -2, 10, -2, 13);
    ln(rune || "rim", 4, 9, 5, 12);
    dot("rim", 4, 13);
  } else {
    ln("hide", 0, -3, 0, 4, 2);
    ln("strap", 0, -2, 0, 2);
    dot(trim, 0, -4);
    pg("steel", -1, 4, 0, 3, 2, 5, 1, 15, 0, 19, -1, 16);
    ln(rune || "silver", 0, 5, 0, 17);
    ln("iron", -1, 6, -1, 14);
    ln(trim, -3, 3, 3, 4);
    ln(trim, -3, 4, -1, 4);
  }
}
function swordHand(a, gear, view, pose, hand) {
  const { p, l, d } = a,
    mail = gear.armor === "mail",
    profile = view === "profile";
  const center = view === "front" || view === "back",
    front = view === "front" || view === "quarter";
  const side = center ? 0 : 1,
    deep = view === "profile" ? 0 : front ? -1 : 1;
  const family = gear.weapon,
    phase = pose === "lift" ? "lift" : pose === "strike" ? "strike" : pose === "recover" ? "recover" : "idle";
  const lift = phase === "lift",
    strike = phase === "strike",
    rest = phase === "recover";
  const walking = pose.endsWith("Left") || pose.endsWith("Right"),
    swing = walking ? (pose.endsWith("Left") ? 1 : -1) : 0;
  const shoulder = hand * (profile ? 3 : 5),
    sy = 26;
  let x = shoulder + hand * (profile ? 3 : 4) + swing,
    y = 18 + swing,
    ex = shoulder + hand * 2,
    ey = 21;
  let ux = hand * (family === "sword" ? 0.52 : 0.4),
    uy = 1,
    foreshortening = 1;
  // A carried maul balances low and outside the shoulder. In profile the
  // full haft crosses empty floor before the head reaches helmet height.
  if (phase === "idle" && family === "hammer") {
    x = hand * (profile ? 10 : 9) + swing;
    y = 15 + swing;
    ex = shoulder + hand * 3;
    ey = 19;
    ux = hand * (profile ? 0.9 : 0.61);
    uy = 0.84;
  }
  if (lift) {
    if (family === "sword") {
      x = shoulder + hand * 2 - side * 2;
      y = 21;
      ux = side || -hand * 0.15;
      uy = deep * 0.8 + 0.18;
    } else {
      x = shoulder + hand * 2 - side * 2;
      y = family === "hammer" ? 28 : 26;
      ux = hand * 0.68 - side * 0.5;
      uy = 1;
      ey = 24;
    }
  } else if (strike) {
    x = view === "back" ? hand * 8 : shoulder * 0.32 + side * (family === "sword" ? 10 : 8);
    y = (family === "hammer" ? 15 : 20) + deep * 3;
    ex = shoulder * 0.4 + side * 3;
    ey = y + 1;
    ux = side * 0.95 + (view === "back" ? hand * 0.08 : center ? -hand * 0.16 : 0);
    uy = deep * (center ? 1 : 0.63) - (family === "hammer" ? 0.39 : family === "axe" ? 0.15 : 0);
    foreshortening = center ? 0.69 : 1;
  } else if (rest) {
    x = shoulder * 0.65 + side * 6;
    y = 17 + deep * 2;
    ex = shoulder;
    ey = 19;
    ux = side * 0.75 + hand * 0.4;
    uy = deep * 0.28 + (family === "sword" ? 0.32 : -0.43);
    foreshortening = center ? 0.72 : 0.9;
  }
  blade(a, gear, x, y, ux, uy, hand, foreshortening);
  p(
    "soot",
    shoulder - 2,
    sy + 1,
    shoulder + 1,
    sy + 1,
    ex + 2,
    ey + 1,
    x + 1,
    y + 1,
    x,
    y - 1,
    ex - 1,
    ey - 1,
    shoulder - 2,
    sy - 2,
  );
  l(mail ? "iron" : "hide", shoulder - 1, sy - 1, ex - 1, ey, 3);
  l(mail ? "steel" : "linen", ex, ey, x - 1, y, 2);
  l("hide", x - 1, y, x, y - 1, 2);
  d("honey", x, y + 1);
  if (mail) {
    p(
      "soot",
      shoulder - 3,
      sy,
      shoulder - 2,
      sy + 3,
      shoulder + 1,
      sy + 4,
      shoulder + 4,
      sy + 2,
      shoulder + 4,
      sy - 1,
      shoulder + 1,
      sy - 1,
    );
    p("steel", shoulder - 2, sy + 1, shoulder, sy + 3, shoulder + 2, sy + 3, shoulder + 3, sy + 1, shoulder, sy);
    l("rim", shoulder - 1, sy + 2, shoulder + 1, sy + 3);
  } else {
    p("wax", shoulder - 2, sy, shoulder - 1, sy + 2, shoulder + 1, sy + 2, shoulder + 2, sy, shoulder, sy - 1);
    d("strap", shoulder, sy + 2);
  }
}

export function paintWayfarer(a, face, pose, gear) {
  const mirrored = face.endsWith("Left"),
    view = face.replace("Left", "");
  const front = view === "front" || view === "quarter",
    back = view === "back" || view === "away",
    profile = view === "profile";
  const hand = (front ? -1 : 1) * (mirrored ? -1 : 1),
    cape = -hand,
    mail = gear.armor === "mail";
  const phases = { strideLeft: -1, strideRight: 1, passLeft: -0.35, passRight: 0.35 };
  const gait = phases[pose] || 0,
    striking = pose === "strike",
    guard = pose === "lift",
    compact = view === "front" || view === "back";
  const lead = striking ? (compact ? 0 : 3) : guard ? -1 : 0;
  const shift = profile ? 2 : compact ? 0 : 1,
    tilt = guard ? -1 : striking ? (compact ? 0 : 2) : pose === "stagger" ? -2 : 0;
  const bob = pose.startsWith("pass") ? 1 : pose === "stagger" ? -1 : 0;
  const stance = compact ? 3 : profile ? 3 : 4;
  const stepX = compact ? 0 : gait * 4,
    stepY = compact ? gait * 2 : gait;
  boot(a, -stance, -stance - stepX - lead, Math.max(0, 1 + stepY), false, mail, compact ? 0 : 1);
  boot(a, stance, stance + stepX + lead, Math.max(0, -stepY), true, mail, compact ? 0 : 1);
  a.at(tilt, bob, () => {
    const puff = pose === "strideLeft" || striking ? -1 : pose === "strideRight" ? 1 : 0;
    // For profile and three-quarter turns the nearer arm crosses the cloak.
    // The raised/far axe still reads in silhouette outside the trailing seam.
    const weaponNear = view === "front" || view === "back" || (mirrored ? back : !back);
    const offX = -hand * (profile ? 8 : 10),
      offY = 18 - gait * 2 + (guard ? 1 : 0);
    mantle(a, false, profile, cape, puff, mail);
    if (!weaponNear) swordHand(a, gear, view, pose, hand);
    else if (back) otherHand(a, gear, offX, offY, mail, Math.round(-gait));
    torso(a, back, profile, mail, hand);
    if (back) mantle(a, true, profile, cape, puff, mail);
    pCloakShoulder(a, cape, back, mail);
    if (!weaponNear || !back) otherHand(a, gear, offX, offY, mail, Math.round(-gait));
    scarf(a, back, profile, cape, gear.armorRarity);
    if (gear.armorRarity === "rare" || gear.armorRarity === "legendary") {
      if (back) a.l("brass", cape * 5, 13, cape * 7, 11);
      else a.l("brass", hand * 3, 12, hand * 5, 13);
    }
    a.at(shift, 0, () => head(a, view, mail));
    if (weaponNear) swordHand(a, gear, view, pose, hand);
  });
}
function pCloakShoulder(a, cape, back, mail) {
  if (back) return;
  const { p, l } = a;
  // The long fire-red panel crosses the shoulder and projects beside the lamp.
  const tail = mail ? 10 : 14,
    hem = mail ? 11 : 7;
  p(
    "wine",
    cape * 4,
    27,
    cape * 7,
    26,
    cape * 7,
    22,
    cape * 9,
    17,
    cape * tail,
    hem + 1,
    cape * (tail - 1),
    hem,
    cape * 8,
    hem + 3,
    cape * 4,
    16,
    cape * 2,
    21,
  );
  p(
    "scarlet",
    cape * 3,
    26,
    cape * 6,
    26,
    cape * 7,
    22,
    cape * 7,
    18,
    cape * (tail - 1),
    hem + 2,
    cape * 8,
    hem + 5,
    cape * 4,
    17,
  );
  p("cloak", cape * 4, 26, cape * 6, 25, cape * 6, 21, cape * 9, 14, cape * 6, 16, cape * 4, 21);
  l("hem", cape * (tail - 2), hem + 2, cape * tail, hem + 1);
  p("scarlet", cape * 6, 23, cape * 7, 26, cape * 4, 29, 0, 29, -cape, 27, cape * 2, 24, cape * 4, 22);
  p("cinder", cape * 6, 26, cape * 4, 28, 0, 28, cape * 2, 26, cape * 4, 25);
  if (!mail) l("hem", cape * 5, 27, cape * 3, 28);
}
