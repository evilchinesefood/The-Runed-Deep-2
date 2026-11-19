import { wayfarerHeading } from "./splat-hero-art.js";
import { actorArt, chainHand, palette, runeColor } from "./splat-actor-art.js";

const emptyGear = {};
const up = Math.cos((34 * Math.PI) / 180);
const unit = { hero: 0.039, warden: 0.064, draugr: 0.041, archer: 0.041 };
const digitRows = {
  0: ["111", "101", "101", "101", "111"],
  1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"],
  3: ["111", "001", "011", "001", "111"],
  4: ["101", "101", "111", "001", "001"],
  5: ["111", "100", "111", "001", "111"],
  6: ["011", "100", "111", "101", "111"],
  7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"],
  9: ["111", "101", "111", "001", "110"],
  "+": ["000", "010", "111", "010", "000"],
};
const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
export function kitOf(state, equipped = state.equipped) {
  const items = {};
  for (const [slot, id] of Object.entries(equipped)) {
    const item = state.inventory.find((i) => i.id === id);
    if (item) items[slot] = item;
  }
  return {
    weapon: items.weapon?.family,
    offhand: items.offhand?.family,
    armor: items.armor?.family,
    weaponRarity: items.weapon?.rarity,
    offhandRarity: items.offhand?.rarity,
    armorRarity: items.armor?.rarity,
    rune: items.weapon?.rune ?? (items.weapon?.signature === "rimewake" ? "frost" : null),
    rimewake: items.weapon?.signature === "rimewake",
    echo: items.offhand?.signature === "echo",
  };
}
function direction(facing, previousFlip = 1) {
  const { dx = 0, dy = 1 } = facing || {};
  const side = dx - dy,
    depth = dx + dy;
  return {
    face: depth < 0 ? "back" : depth === 0 ? "profile" : "front",
    flip: Math.sign(side) || previousFlip,
  };
}
function position(track, t) {
  const ratio = smooth((t - track.moved) / 0.21);
  return {
    x: track.fromX + (track.x - track.fromX) * ratio,
    z: track.fromZ + (track.z - track.fromZ) * ratio,
  };
}
function tint(rgb, target, amount) {
  const part = (shift) => Math.round(((rgb >> shift) & 255) * (1 - amount) + ((target >> shift) & 255) * amount);
  return (part(16) << 16) | (part(8) << 8) | part(0);
}

// Raising the depth along the painted figure lets near shoulders cross a rail
// while boots and the trailing chain still sit behind it.
function spot(brush, x, z, dx, dy, rx, ry, color, options) {
  const height = Math.max(0, dy) * 0.85 + 0.025;
  brush.stamp(x, height, z, dx, dy - height * up, rx, ry, color, options);
}
function body(brush, kind, face, flip, pose, kit, elite, x, z, dy, opacity, tone, amount, fall = 0) {
  const rows = actorArt(kind, face, pose, kit, elite),
    s = unit[kind] ?? unit.hero;
  const options = { soft: 0.045, opacity, bias: 0.09 };
  const mirror = kind === "hero" ? 1 : flip;
  for (const [col, row, length, base] of rows) {
    const color = amount ? tint(base, tone, amount) : base;
    // Capping long runs keeps gaussian ends from tapering away the shoulders.
    const n = Math.ceil(length / 3),
      section = length / n;
    for (let i = 0; i < n; i++) {
      const cx = (col - length / 2 + (i + 0.5) * section) * s * mirror;
      const cy = (row + 0.85) * s;
      spot(
        brush,
        x,
        z,
        cx + fall * cy * 0.65,
        cy * (1 - fall * 0.72) + dy,
        (section * 0.5 + 0.4) * s,
        0.9 * s,
        color,
        options,
      );
    }
  }
}
// Each link alternates between a broad oval and an edge-on shackle. Using
// the same depth for a link's rim and opening keeps it readable on the floor.
function drawChains(brush, x, z, flip, pose, t, strike, opacity, trailing) {
  const s = unit.warden;
  for (const side of [-1, 1]) {
    const [gx, gy] = chainHand(side, pose),
      dir = side * flip,
      hx = gx * s * flip,
      hy = (gy - 0.6) * s;
    const lifted = pose === "lift" && side > 0,
      swept = pose === "strike" && side > 0;
    const sway = 0.025 * Math.sin(t * 2 + side);
    const links = lifted ? 11 : swept ? 10 : 9;
    // A catenary growing into a loose length of chain on the ground.
    const points = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const dx = lifted ? 0.25 * u + 1.02 * u * u : swept ? (1.25 + strike * 0.38) * u : 0.24 * u + 0.95 * u * u;
      const dy = lifted
        ? hy * (1 - u) ** 1.65 + 0.08 * u + 0.4 * Math.sin(Math.PI * u) ** 2
        : swept
          ? hy * (1 - u) + (0.5 + 0.27 * strike) * u + 0.22 * Math.sin(Math.PI * u)
          : 0.07 +
            (hy - 0.07) * Math.max(0, 1 - u / 0.66) ** 1.65 +
            0.11 * Math.sin((u - 0.66) * Math.PI * 3) * Math.max(0, u - 0.66) * 2.9;
      // Shackles follow the wrists. The ends skid after the Warden's feet.
      points.push({
        x: hx + dir * dx + sway * Math.sin(Math.PI * u) + (trailing.x - trailing.z) * 0.7 * u * u,
        y: dy - (trailing.x + trailing.z) * 0.39 * u * u,
        travel: 0,
      });
      if (i)
        points[i].travel =
          points[i - 1].travel + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    const stride = points.at(-1).travel / (links - 1);
    let k = 1;
    for (let i = 0; i < links; i++) {
      const dist = i * stride;
      while (k < points.length - 1 && points[k].travel < dist) k++;
      const prev = points[k - 1],
        next = points[k],
        f = (dist - prev.travel) / (next.travel - prev.travel || 1);
      const px = prev.x + (next.x - prev.x) * f,
        py = prev.y + (next.y - prev.y) * f;
      const angle = Math.atan2(next.y - prev.y, next.x - prev.x),
        edge = i % 2 === 1,
        radius = stride * 0.73;
      const flattened = edge ? 0.047 : 0.095;
      const height = Math.max(0, py) * 0.85 + 0.026;
      const dab = (dx, dy, rx, ry, color, bias) => {
        brush.stamp(x, height, z, px + dx, py - height * up + dy, rx, ry, color, { soft: 0.035, bias, angle, opacity });
      };
      dab(0, 0, radius + 0.016, flattened + 0.012, palette.ink, 0.074);
      dab(0, 0.006, radius, flattened, edge ? palette.steel : palette.rim, 0.081);
      if (!edge) {
        dab(0.002, 0.006, radius * 0.53, flattened * 0.5, palette.ink, 0.087);
      }
    }
  }
}
function bar(brush, track, x, z) {
  const w = track.kind === "warden" ? 0.47 : 0.27;
  const dy = track.kind === "warden" ? 2.41 : 1.52;
  const frac = clamp(track.hp / Math.max(1, track.maxHp));
  // Short overlapping dabs keep the ends blunt on a one-pixel-high gauge.
  const paint = (start, end, h, c, bias) => {
    const count = Math.max(1, Math.ceil((end - start) / 0.1));
    const piece = (end - start) / count;
    for (let j = 0; j < count; j++)
      spot(brush, x, z, start + (j + 0.5) * piece, dy, piece * 0.7 + 0.024, h, c, { bias, soft: 0.04 });
  };
  paint(-w - 0.015, w + 0.015, 0.042, palette.ink, 0.12);
  paint(-w, w, 0.024, palette.oxide, 0.13);
  if (frac > 0) paint(-w, -w + 2 * w * frac, 0.024, track.elite ? palette.gold : palette.cloak, 0.14);
}
function damage(brush, e, t) {
  const p = clamp((t - e.time) / 0.79),
    digit = 0.028 * (e.crit ? 1.22 : 1);
  const h = (e.boss ? 2.36 : 1.47) + 0.32 * p + e.stack * 0.16;
  const opts = { soft: 0.06, bias: 0.28, opacity: Math.min(1, (1 - p) * 3.5) };
  const paint = (color, offset) => {
    for (let n = 0; n < e.text.length; n++) {
      const rows = digitRows[e.text[n]];
      if (!rows) continue;
      for (let j = 0; j < rows.length; j++)
        for (let i = 0; i < 3; i++) {
          if (rows[j][i] !== "1") continue;
          const dx = (n * 4 + i - (e.text.length * 4 - 2) / 2) * digit + offset;
          spot(brush, e.x, e.z, dx, h + (4 - j) * digit - offset, 0.78 * digit, 0.78 * digit, color, opts);
        }
    }
  };
  paint(palette.ink, digit * 0.56);
  opts.bias += 0.025;
  paint(e.color, 0);
}
function hitFx(brush, fx, t) {
  const p = clamp((t - fx.time) / 0.25),
    amount = 1 - p;
  const opts = { soft: 0.14, opacity: amount * 0.9, bias: 0.2 };
  for (const sign of [-1, 1]) {
    const dx = sign * (0.13 + 0.15 * p);
    spot(brush, fx.x, fx.z, dx, 0.83 + 0.12 * p, 0.02, 0.095 * amount + 0.013, fx.color, {
      ...opts,
      angle: -sign * 0.75,
    });
  }
}
export function createSplatActors() {
  const tracks = new Map();
  let kit = emptyGear,
    effects = [];
  function update(state, events = [], changed = false, t = 0) {
    if (changed) {
      tracks.clear();
      effects = [];
    }
    if (!state.run) return;
    kit = kitOf(state);
    const source = [["hero", "hero", state.run.player], ...state.run.enemies.map((e) => [e.id, e.kind, e])];
    const liveIds = new Set();
    for (const [id, kind, v] of source) {
      liveIds.add(id);
      let a = tracks.get(id);
      if (!a) {
        a = {
          id,
          kind,
          fromX: v.x,
          x: v.x,
          fromZ: v.y,
          z: v.y,
          moved: -100,
          attack: -100,
          hurt: -100,
          walk: 0,
          flip: 1,
          dead: null,
        };
        tracks.set(id, a);
      }
      if (a.intent && !v.intent && !changed && events.length > 0) {
        a.attack = t;
        if (a.intent.kind === "shot")
          effects.push({
            kind: "arrow",
            x: a.x,
            z: a.z,
            tx: a.intent.x,
            tz: a.intent.y,
            time: t,
            life: 0.25,
          });
      }
      if (v.x !== a.x || v.y !== a.z) {
        const start = position(a, t);
        a.fromX = start.x;
        a.fromZ = start.z;
        a.x = v.x;
        a.z = v.y;
        a.moved = t;
        if (id === "hero") a.attack = -100;
        a.walk++;
      }
      Object.assign(a, id === "hero" ? wayfarerHeading(v.facing) : direction(v.facing, a.flip), {
        elite: v.elite,
        hp: v.hp,
        maxHp: v.maxHp,
        frozen: v.frozen,
        intent: v.intent || null,
      });
    }
    // Keep defeated enemies only for their brief collapse.
    for (const [id, a] of tracks) {
      if (!liveIds.has(id) && a.dead === null) {
        if (events.some((e) => e.type === "kill" && e.targetId === id)) a.dead = t;
        else tracks.delete(id);
      }
    }
    const stacks = new Map();
    for (const e of events) {
      if (e.type === "hit" || e.type === "heal") {
        const a = tracks.get(e.actorId),
          target = tracks.get(e.targetId);
        if (a) a.attack = t;
        if (target) target.hurt = t;
        const heal = e.type === "heal",
          key = e.x + "," + e.y,
          stack = stacks.get(key) || 0;
        const color = heal
          ? palette.eye
          : e.targetId === "hero"
            ? palette.hem
            : runeColor[e.element] || (e.critical ? palette.gold : palette.silver);
        effects.push({
          kind: "number",
          x: e.x,
          z: e.y,
          time: t,
          life: 0.79,
          text: (heal ? "+" : "") + e.amount,
          color,
          boss: target?.kind === "warden",
          crit: e.critical,
          stack,
        });
        stacks.set(key, stack + 1);
        if (!heal)
          effects.push({
            kind: "impact",
            x: e.x,
            z: e.y,
            time: t,
            life: 0.25,
            color,
          });
      } else if (e.type === "skill") {
        const hero = tracks.get("hero");
        if (hero) hero.attack = t;
        if (kit.echo && hero)
          effects.push({
            kind: "echo",
            x: hero.x,
            z: hero.z,
            tx: e.x,
            tz: e.y,
            time: t + 0.16,
            life: 0.47,
            face: hero.face,
            flip: hero.flip,
            kit,
          });
      } else if (e.type === "defeat") {
        const hero = tracks.get("hero");
        if (hero) hero.dead = t;
      }
    }
  }
  function draw(brush, state, view, t) {
    effects = effects.filter((e) => t - e.time < e.life);
    for (const [id, a] of tracks) {
      const fall = a.dead === null ? 0 : clamp((t - a.dead) / 0.39);
      if (fall >= 1) {
        if (id !== "hero") tracks.delete(id);
        continue;
      }
      if (!view.contains(a.x, a.z, 3) || !view.known.has(a.x + "," + a.z)) continue;
      const { x, z } = position(a, t);
      const hero = id === "hero";
      const duration = hero ? { sword: 0.31, axe: 0.38, hammer: 0.45 }[kit.weapon] || 0.34 : 0.32;
      const walk = clamp((t - a.moved) / 0.21),
        attack = clamp((t - a.attack) / duration),
        swing = Math.sin(attack * Math.PI);
      const stepping = walk > 0 && walk < 1;
      let pose = "idle";
      if (hero) {
        if (attack < 0.23) pose = "lift";
        else if (attack < 0.61) pose = "strike";
        else if (attack < 1) pose = "recover";
        else if (t - a.hurt < 0.18) pose = "stagger";
        else if (stepping) {
          const foot = a.walk % 2 === 0 ? "Left" : "Right";
          pose = (walk > 0.22 && walk < 0.68 ? "stride" : "pass") + foot;
        }
      } else if (swing > 0.4) pose = "strike";
      else if (a.intent) pose = "lift";
      else if (stepping) pose = a.walk % 2 === 0 ? "left" : "right";
      const kitHere = a.kind === "hero" ? kit : emptyGear,
        boss = a.kind === "warden";
      const hit = clamp(1 - (t - a.hurt) / 0.13),
        dy = (stepping ? 0.034 * Math.sin(walk * Math.PI) : 0) - fall * 0.035;
      const facing = a.face === "back" ? -1 : 1;
      const reach = swing * (boss ? 0.075 : 0.1) * a.flip;
      const stride =
        hero && attack < 1
          ? attack < 0.23
            ? -0.025 * Math.sin((attack / 0.23) * Math.PI)
            : 0.16 * Math.sin(((attack - 0.23) / 0.77) * Math.PI)
          : 0;
      const len = Math.hypot(a.dx, a.dz) || 1;
      const ax = hero ? x + (stride * a.dx) / len : x + reach * 0.71 + facing * swing * 0.018;
      const az = hero ? z + (stride * a.dz) / len : z - reach * 0.71 + facing * swing * 0.018;
      brush.splat(x, 0.027, z, boss ? 0.68 : 0.34, 0.018, boss ? 0.45 : 0.25, palette.ink, {
        layer: 1.84,
        opacity: 0.57,
        soft: 0.44,
      });
      if (kitHere.rune) {
        brush.splat(ax + 0.16 * a.flip, 0.03, az - 0.16 * a.flip, 0.34, 0.015, 0.23, runeColor[kitHere.rune], {
          layer: 1.85,
          opacity: 0.17,
          soft: 0.68,
        });
      }
      if (boss) {
        const tail = position(a, t - 0.095);
        drawChains(brush, ax, az, a.flip, pose, t, swing, 1 - fall, { x: tail.x - x, z: tail.z - z });
      }
      body(
        brush,
        a.kind,
        a.face,
        a.flip,
        pose,
        kitHere,
        a.elite,
        ax,
        az,
        dy,
        1 - fall,
        hit ? palette.silver : palette.frost,
        hit * 0.55 + (a.frozen && !hit ? 0.28 : 0),
        fall,
      );
      if (id !== "hero" && a.hp > 0 && (boss || a.hp < a.maxHp) && !fall) bar(brush, a, ax, az);
    }
    for (const fx of effects) {
      if (!view.known.has(fx.x + "," + fx.z) || !view.contains(fx.x, fx.z, 3)) continue;
      if (fx.kind === "number") damage(brush, fx, t);
      else if (fx.kind === "impact") hitFx(brush, fx, t);
      else if (fx.kind === "arrow") {
        const p = clamp((t - fx.time) / fx.life),
          end = Math.min(1, p * 1.3),
          start = Math.max(0, end - 0.15);
        const dx = fx.tx - fx.x,
          dz = fx.tz - fx.z;
        brush.stroke(
          fx.x + dx * start,
          1.0,
          fx.z + dz * start,
          fx.x + dx * end,
          0.94,
          fx.z + dz * end,
          0.024,
          palette.bone,
          { soft: 0.08 },
        );
      } else if (fx.kind === "echo") {
        const p = clamp((t - fx.time) / fx.life),
          fade = Math.sin(Math.PI * p);
        if (p <= 0) continue;
        const step = 0.31 + 0.27 * p;
        const dx = Math.sign(fx.tx - fx.x),
          dz = Math.sign(fx.tz - fx.z);
        body(
          brush,
          "hero",
          fx.face,
          fx.flip,
          "strike",
          fx.kit,
          false,
          fx.x + dx * step - dz * 0.21,
          fx.z + dz * step + dx * 0.21,
          0.035,
          fade * 0.55,
          palette.eye,
          0.73,
        );
      }
    }
  }
  return { update, draw };
}
