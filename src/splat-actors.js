import { wayfarerHeading } from "./splat-hero-art.js";
import { actorArt, palette, runeColor } from "./splat-actor-art.js";
import { archerNock } from "./splat-mine-foes.js";
import { drawBellWave } from "./splat-bell-waves.js";
import { drawWardenChains } from "./splat-chain-warden.js";
import { beginEnemyAttack, enemyFrame, slamContact } from "./enemy-motion.js";

const emptyGear = {};
const up = Math.cos((34 * Math.PI) / 180);
const unit = { hero: 0.039, keeper: 0.059, warden: 0.064, draugr: 0.041, archer: 0.041 };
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
    clapper: items.weapon?.signature === "clapper",
    echo: items.offhand?.signature === "echo",
  };
}
function position(track, t) {
  const ratio = smooth((t - track.moved) / 0.21);
  return {
    x: track.fromX + (track.x - track.fromX) * ratio,
    z: track.fromZ + (track.z - track.fromZ) * ratio,
  };
}
function enemyHeading(facing) {
  const heading = wayfarerHeading(facing);
  heading.face = heading.face.replace(/Left$/, "");
  return heading;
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
export function drawCampWayfarer(brush, kit, x, z) {
  brush.splat(x + 0.04, 0.024, z + 0.015, 0.37, 0.017, 0.24, palette.ink, { layer: 1.82, soft: 0.48, opacity: 0.57 });
  body(brush, "hero", "quarter", 1, "idle", kit, false, x, z, 0, 1, 0, 0);
}

function bar(brush, track, x, z) {
  const boss = track.kind === "warden" || track.kind === "keeper";
  const w = boss ? 0.47 : 0.27;
  const dy = track.kind === "keeper" ? 3.1 : boss ? 2.55 : track.kind === "archer" ? 1.78 : 1.42;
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
function arrowFx(brush, fx, t) {
  const motion = fx.motion;
  const [nockX, nockY] = archerNock(fx.face, "strike");
  const lateral = nockX * unit.archer * fx.flip * Math.SQRT1_2;
  const sx = fx.x + lateral,
    sz = fx.z - lateral,
    sy = ((nockY + 0.85) * unit.archer) / up;
  const dx = motion.target.x - sx,
    dz = motion.target.y - sz,
    dy = (motion.hit ? 0.79 : 0.075) - sy;
  const p = clamp((t - fx.time) / (motion.impactAt - fx.time));
  const x = sx + dx * p,
    y = sy + dy * p,
    z = sz + dz * p;
  const angle = Math.atan2(
    dy * up - (dx + dz) * Math.SQRT1_2 * Math.sin((34 * Math.PI) / 180),
    (dx - dz) * Math.SQRT1_2,
  );
  const ux = Math.cos(angle),
    uy = Math.sin(angle);
  const opts = {
    angle,
    bias: 0.24,
    soft: 0.055,
    opacity: 1 - clamp((t - motion.impactAt) / (motion.hit ? 0.04 : 0.22)),
  };
  brush.stamp(x, y, z, -ux * 0.08, -uy * 0.08, 0.23, 0.031, palette.ink, opts);
  brush.stamp(x, y, z, -ux * 0.08, -uy * 0.08, 0.21, 0.019, palette.bone, opts);
  brush.stamp(x, y, z, ux * 0.11, uy * 0.11, 0.067, 0.034, palette.silver, opts);
  for (const side of [-1, 1]) {
    brush.stamp(x, y, z, -ux * 0.24 - uy * 0.025 * side, -uy * 0.24 + ux * 0.025 * side, 0.062, 0.022, palette.linen, {
      ...opts,
      angle: angle - side * 0.45,
    });
  }
}
function shaleFx(brush, fx, t) {
  const p = clamp((t - fx.time) / fx.life);
  const opts = { soft: 0.09, opacity: 1 - p, bias: 0.07 };
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + 0.53;
    const radius = 0.035 + 0.3 * p;
    brush.splat(
      fx.x + Math.cos(angle) * radius,
      0.06 + 0.19 * Math.sin(p * Math.PI),
      fx.z + Math.sin(angle) * radius,
      0.043,
      0.037,
      0.041,
      i % 2 ? palette.iron : palette.linen,
      opts,
    );
  }
}
export function createSplatActors() {
  const tracks = new Map();
  let kit = emptyGear,
    effects = [],
    lastTurn = null;
  function update(state, events = [], changed = false, t = 0) {
    if (!state.run) return;
    // A save restored by another tab has authoritative positions and intents,
    // but no local animation events for the intervening turn.
    if (changed || (!events.length && lastTurn !== state.run.turn)) {
      tracks.clear();
      effects = [];
    }
    lastTurn = state.run.turn;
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
          dead: id === "hero" && state.mode === "defeat" && !events.length ? t - 1 : null,
          enemyAttack: null,
          preparingSince: -Infinity,
        };
        tracks.set(id, a);
      }
      if (v.x !== a.x || v.y !== a.z) {
        const start = position(a, t);
        a.fromX = start.x;
        a.fromZ = start.z;
        a.x = v.x;
        a.z = v.y;
        a.moved = t;
        if (id === "hero") a.attack = -100;
        else a.enemyAttack = null;
        a.walk++;
      }
      const aimed = v.intent?.kind === "toll" ? v.intent : v.intent?.tiles?.[0];
      const heading =
        id === "hero"
          ? wayfarerHeading(v.facing)
          : enemyHeading(aimed ? { dx: aimed.x - v.x, dy: aimed.y - v.y } : v.facing);
      Object.assign(a, heading, {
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
        if (events.some((e) => e.type === "kill" && e.targetId === id)) {
          a.dead = t;
          a.hp = 0;
          a.intent = null;
          a.enemyAttack = null;
        } else tracks.delete(id);
      }
    }
    const stacks = new Map();
    let responses = 0;
    let lastEnemyImpact = t;
    const playerActed = events.some((e) => e.actorId === "hero" || e.type === "skill");
    for (const e of events) {
      if (e.type === "enemyAttack") {
        const actor = tracks.get(e.actorId);
        if (actor && actor.dead === null) {
          const start = t + (playerActed ? 0.1 : 0) + Math.min(responses++, 3) * 0.055;
          const motion = beginEnemyAttack(e, start);
          Object.assign(actor, enemyHeading({ dx: e.target.x - e.from.x, dy: e.target.y - e.from.y }));
          actor.enemyAttack = motion;
          if (e.kind === "shot") {
            effects.push({
              kind: "arrow",
              x: e.from.x,
              z: e.from.y,
              time: motion.releaseAt,
              life: motion.impactAt - motion.releaseAt + (motion.hit ? 0.04 : 0.22),
              motion,
              face: actor.face,
              flip: actor.flip,
            });
          } else if (e.kind === "toll") {
            effects.push({
              kind: "toll",
              x: e.from.x,
              z: e.from.y,
              tiles: e.tiles,
              time: motion.impactAt - 0.075,
              life: 0.37,
            });
          } else if (e.kind === "slam") {
            e.tiles.forEach((tile, i) =>
              effects.push({
                kind: "shale",
                x: tile.x,
                z: tile.y,
                time: start + motion.beat.duration * (slamContact[i] ?? slamContact[0]),
                life: 0.24,
              }),
            );
          }
        }
      } else if (e.type === "shockwave") {
        effects.push({ kind: "shockwave", x: e.x, z: e.y, tiles: e.tiles, time: t, life: 0.36 });
      } else if (e.type === "intent") {
        const actor = tracks.get(e.actorId);
        if (actor) {
          actor.preparingSince = t;
          actor.enemyAttack = null;
        }
      } else if (e.type === "hit" || e.type === "heal") {
        const a = tracks.get(e.actorId),
          target = tracks.get(e.targetId);
        if (a?.id === "hero") a.attack = t;
        const contact = e.targetId === "hero" && a?.enemyAttack ? a.enemyAttack.impactAt : t;
        if (e.targetId === "hero") lastEnemyImpact = Math.max(lastEnemyImpact, contact);
        if (target) target.hurt = contact;
        const heal = e.type === "heal",
          key = e.x + "," + e.y,
          stack = stacks.get(key) || 0;
        const color = heal
          ? palette.eye
          : e.targetId === "hero"
            ? palette.hem
            : e.element === "bronze"
              ? palette.brass
              : runeColor[e.element] || (e.critical ? palette.gold : palette.silver);
        effects.push({
          kind: "number",
          x: e.x,
          z: e.y,
          time: contact,
          life: 0.79,
          text: (heal ? "+" : "") + e.amount,
          color,
          boss: target?.kind === "warden" || target?.kind === "keeper",
          crit: e.critical,
          stack,
        });
        stacks.set(key, stack + 1);
        if (!heal)
          effects.push({
            kind: "impact",
            x: e.x,
            z: e.y,
            time: contact,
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
        if (hero) hero.dead = lastEnemyImpact;
      }
    }
    const fallStart = tracks.get("hero")?.dead;
    return state.mode === "defeat" && fallStart != null ? Math.max(0, fallStart + 0.39 - t) : 0;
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
        attack = clamp((t - a.attack) / duration);
      const stepping = walk > 0 && walk < 1;
      const movingPose = stepping ? (a.walk % 2 === 0 ? "left" : "right") : "idle";
      const enemy = hero ? null : enemyFrame(a.enemyAttack, a.intent, a.preparingSince, t, movingPose);
      let pose = enemy?.pose ?? "idle";
      if (hero) {
        if (attack < 0.23) pose = "lift";
        else if (attack < 0.61) pose = "strike";
        else if (attack < 1) pose = "recover";
        else if (t >= a.hurt && t - a.hurt < 0.18) pose = "stagger";
        else if (stepping) {
          const foot = a.walk % 2 === 0 ? "Left" : "Right";
          pose = (walk > 0.22 && walk < 0.68 ? "stride" : "pass") + foot;
        }
      }
      const kitHere = a.kind === "hero" ? kit : emptyGear,
        boss = a.kind === "warden" || a.kind === "keeper";
      const hit = t < a.hurt ? 0 : clamp(1 - (t - a.hurt) / 0.13),
        dy = (stepping ? 0.034 * Math.sin(walk * Math.PI) : 0) - fall * 0.035;
      const stride =
        hero && attack < 1
          ? attack < 0.23
            ? -0.025 * Math.sin((attack / 0.23) * Math.PI)
            : 0.16 * Math.sin(((attack - 0.23) / 0.77) * Math.PI)
          : 0;
      const len = Math.hypot(a.dx, a.dz) || 1;
      const advance = hero ? stride : enemy.travel;
      const ax = x + (advance * a.dx) / len,
        az = z + (advance * a.dz) / len;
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
      if (a.kind === "warden") {
        const tail = position(a, t - 0.095);
        const action = a.intent ?? a.enemyAttack;
        drawWardenChains(brush, {
          x: ax,
          z: az,
          face: a.face,
          flip: a.flip,
          pose,
          time: t,
          progress: enemy.progress,
          opacity: 1 - fall,
          trailing: { x: tail.x - x, z: tail.z - z },
          target: a.intent?.tiles?.[0] ?? a.enemyAttack?.target,
          tiles: action?.tiles,
        });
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
      if (t < fx.time || !view.known.has(fx.x + "," + fx.z) || !view.contains(fx.x, fx.z, 3)) continue;
      if (fx.kind === "number") damage(brush, fx, t);
      else if (fx.kind === "impact") hitFx(brush, fx, t);
      else if (fx.kind === "arrow") arrowFx(brush, fx, t);
      else if (fx.kind === "shale") shaleFx(brush, fx, t);
      else if (fx.kind === "toll" || fx.kind === "shockwave") drawBellWave(brush, fx, view, t);
      else if (fx.kind === "echo") {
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
