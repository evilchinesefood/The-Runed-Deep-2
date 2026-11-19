import * as T from "three";
import { makeFigure, disposeFigure } from "./figures.js";
import { createGothicArt } from "./gothic-actors.js";
import { makeWardenTell } from "./warden-chains.js";

const runeColors = { frost: "#a7edff", storm: "#c4baff", ember: "#ffc275" };
const effects = {
  steel: "#ffd18a",
  frost: "#a4e7ff",
  storm: "#c8b7ff",
  ember: "#ff9656",
  heal: "#a9e5aa",
};
const rarityGrades = { common: 0, magic: 1, rare: 2, legendary: 3 };
const UP = new T.Vector3(0, 1, 0);
const clamp = T.MathUtils.clamp;
const smooth = (n, d) => 1 - Math.exp(-n * d);

function gearAppearance(state) {
  const slot = (name) =>
    state.inventory?.find((i) => i.id === state.equipped?.[name]);
  const weapon = slot("weapon"),
    offhand = slot("offhand"),
    armor = slot("armor");
  const armorGrade =
    armor?.family === "mail"
      ? Math.max(2, rarityGrades[armor?.rarity] ?? 0)
      : (rarityGrades[armor?.rarity] ?? 0);
  return {
    weapon: weapon?.family || "sword",
    glow:
      runeColors[weapon?.rune] ||
      (weapon?.signature === "rimewake" ? runeColors.frost : null),
    offhand: offhand?.family || null,
    offGlow: offhand?.signature === "echo" ? "#b4e1d8" : null,
    armorGrade,
    cloakColor:
      armorGrade >= 3
        ? "#264d57"
        : armorGrade === 2
          ? "#414556"
          : armorGrade === 1
            ? "#75403c"
            : "#733039",
  };
}

function softTexture() {
  const size = 40,
    data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const dx = ((i % size) + 0.5) / size - 0.5,
      dy = (Math.floor(i / size) + 0.5) / size - 0.5;
    const a = 1 - Math.min(1, 2 * Math.hypot(dx, dy));
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 255;
    data[i * 4 + 3] = Math.round(255 * a * a * (3 - 2 * a));
  }
  const texture = new T.DataTexture(data, size, size);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function label(text, color, isBoss = false) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 72;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = (isBoss ? "bold 41px" : "bold 37px") + " Georgia, serif";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(15,13,12,.95)";
  ctx.shadowBlur = 5;
  ctx.strokeStyle = "#211c18";
  ctx.lineWidth = 5;
  ctx.strokeText(text, c.width * 0.5, c.height * 0.49);
  ctx.fillStyle = color;
  ctx.fillText(text, c.width * 0.5, c.height * 0.49);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearFilter;
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sprite.scale.set(1.06, 0.477, 1);
  sprite.renderOrder = 22;
  return sprite;
}

function healthBar(hp, max, elite, boss) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 18;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "rgba(17,18,18,.94)";
  ctx.fillRect(5, 4, 118, 10);
  ctx.strokeStyle = boss || elite ? "#cb9d5e" : "#746558";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(5, 4, 118, 10);
  ctx.fillStyle = boss ? "#eb954c" : elite ? "#d6975c" : "#c16e57";
  ctx.fillRect(8, 7, 112 * clamp(hp / max, 0, 1), 4);
  for (const x of [3, 125]) {
    ctx.beginPath();
    ctx.moveTo(x, 5);
    ctx.lineTo(x + 3, 9);
    ctx.lineTo(x, 13);
    ctx.lineTo(x - 3, 9);
    ctx.closePath();
    ctx.fillStyle = elite || boss ? "#dda755" : "#827463";
    ctx.fill();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.minFilter = T.LinearFilter;
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sprite.scale.set(boss ? 1.09 : 0.66, boss ? 0.156 : 0.094, 1);
  sprite.renderOrder = 5;
  return sprite;
}

function freeSprite(s) {
  if (!s) return;
  s.removeFromParent();
  s.material.map?.dispose();
  s.material.dispose();
}

function angleTo(a, b) {
  return Math.atan2(b.x - a.x, b.y - a.y);
}
function modelLibrary() {
  const cache = new Map();
  let heroAppearance;
  function get(kind, elite, appearance) {
    const key = JSON.stringify([kind, elite, appearance]);
    if (kind === "hero" && heroAppearance !== key) {
      if (heroAppearance) {
        disposeFigure(cache.get(heroAppearance));
        cache.delete(heroAppearance);
      }
      heroAppearance = key;
    }
    let original = cache.get(key);
    if (!original) {
      original = makeFigure(kind, elite, appearance);
      cache.set(key, original);
    }
    const root = original.root.clone(true),
      rig = root.children[0];
    const matching = (joint) =>
      rig.children[original.rig.children.indexOf(joint)];
    return {
      root,
      rig,
      body: matching(original.body),
      legs: original.legs.map(matching),
      arms: original.arms.map(matching),
    };
  }
  return {
    get,
    dispose() {
      for (const f of cache.values()) disposeFigure(f);
      cache.clear();
    },
  };
}

function slashGeometry() {
  const p = [],
    colors = [];
  for (let k = 0; k < 24; k++) {
    const a = k / 24,
      b = (k + 1) / 24;
    const pos = (t, outer) => {
      const angle = (t - 0.5) * 2.08,
        radius = outer ? 0.91 : 0.91 - Math.sin(t * Math.PI) * 0.124;
      return [
        Math.sin(angle) * radius,
        0.66 + t * 0.27 + Math.sin(t * Math.PI) * 0.04,
        Math.cos(angle) * radius,
      ];
    };
    for (const [t, outer] of [
      [a, true],
      [a, false],
      [b, true],
      [b, true],
      [a, false],
      [b, false],
    ]) {
      p.push(...pos(t, outer));
      const intensity = 0.52 + 0.48 * Math.sin(t * Math.PI);
      colors.push(intensity, intensity, intensity);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return g;
}
function dangerGeometry(tiles) {
  const vertices = [];
  for (const t of tiles) {
    // Short inward-facing corner brackets preserve the readability of terrain and models.
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = t.x + sx * 0.44,
          z = t.y + sz * 0.44,
          y = 0.086;
        const points = [
          [x, y, z],
          [x - sx * 0.19, y, z],
          [x - sx * 0.038, y, z - sz * 0.038],
          [x, y, z],
          [x - sx * 0.038, y, z - sz * 0.038],
          [x, y, z - sz * 0.19],
        ];
        for (const p of points) vertices.push(...p);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  return g;
}
function makeBasic(color, options = {}) {
  return new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: T.DoubleSide,
    ...options,
  });
}

export function createActors(scene) {
  const layer = new T.Group(),
    actors = new Map(),
    motions = [],
    library = modelLibrary(),
    gothic = createGothicArt(scene);
  layer.name = "Living figures";
  scene.add(layer);
  const softMap = softTexture();
  const shadowMaterial = new T.MeshBasicMaterial({
    color: "#080a09",
    map: softMap,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    toneMapped: false,
  });
  const shadowGeo = new T.PlaneGeometry(1, 1);
  const lightMaterial = new T.MeshBasicMaterial({
    color: "#c6a66a",
    map: softMap,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.19,
    depthWrite: false,
    toneMapped: false,
  });
  const slashGeo = slashGeometry(),
    sparkGeo = new T.OctahedronGeometry(1, 0),
    haloGeo = new T.RingGeometry(0.76, 0.79, 48);
  const traceGeo = new T.CylinderGeometry(0.014, 0.023, 1, 6),
    iceGeo = new T.ConeGeometry(0.029, 0.23, 5);
  const frostMaterial = new T.MeshStandardMaterial({
    color: "#a8e5f5",
    emissive: "#427787",
    metalness: 0.14,
    roughness: 0.27,
  });
  const iceFringe = new T.InstancedMesh(iceGeo, frostMaterial, 7),
    stem = new T.Object3D();
  for (let i = 0; i < 7; i++) {
    const angle = (i * Math.PI * 2) / 7;
    stem.position.set(Math.sin(angle) * 0.22, 0.14, Math.cos(angle) * 0.22);
    stem.rotation.set(Math.cos(angle) * 0.42, angle, -Math.sin(angle) * 0.4);
    stem.scale.set(1.4, 0.81 + 0.42 * (i % 3), 1.4);
    stem.updateMatrix();
    iceFringe.setMatrixAt(i, stem.matrix);
  }
  const threatMaterial = makeBasic("#fb8d44", { opacity: 0.91 });
  let threatMesh = null,
    wardenTell = null,
    threatKey = "",
    seed,
    clock = 0,
    disposed = false,
    counter = 0;

  function transient(node, life, step, dispose) {
    step(0);
    layer.add(node);
    motions.push({ node, life, age: 0, step, dispose });
  }
  function clearMotions() {
    for (const it of motions) {
      it.node.removeFromParent();
      it.dispose?.();
    }
    motions.length = 0;
  }
  function removeActor(a) {
    a.gothic?.dispose();
    a.gothic = null;
    a.model.root.removeFromParent();
    freeSprite(a.bar);
    a.bar = null;
    a.frost?.dispose();
    a.frost = null;
  }
  function reset() {
    for (const a of actors.values()) removeActor(a);
    actors.clear();
    clearMotions();
    if (threatMesh) {
      threatMesh.removeFromParent();
      threatMesh.geometry.dispose();
      threatMesh = null;
    }
    threatKey = "";
    wardenTell?.dispose();
    wardenTell = null;
  }
  function placeModel(a, kind, elite, appearance) {
    const previousBar = a.bar,
      oldPosition = a.model?.root.position.clone();
    a.bar = null;
    if (a.model) removeActor(a);
    const model = library.get(kind, elite, appearance);
    model.root.name = kind + " " + a.id;
    model.root.userData.actorId = a.id;
    if (oldPosition) model.root.position.copy(oldPosition);
    const shadow = new T.Mesh(shadowGeo, shadowMaterial);
    shadow.position.y = 0.039;
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.setScalar(kind === "warden" ? 1.44 : 0.88);
    model.root.add(shadow);
    if (kind === "hero") {
      const underlight = new T.Mesh(shadowGeo, lightMaterial);
      underlight.position.y = 0.048;
      underlight.rotation.x = -Math.PI / 2;
      underlight.scale.setScalar(1.18);
      model.root.add(underlight);
    }
    layer.add(model.root);
    a.model = model;
    a.gothic = gothic?.attach(model, kind, appearance);
    if (previousBar) {
      a.bar = previousBar;
      model.root.add(previousBar);
    }
  }
  function syncActor(id, data, kind, appearance) {
    const key = JSON.stringify([kind, Boolean(data.elite), appearance]);
    let a = actors.get(id);
    if (!a) {
      a = {
        id,
        kind,
        key: "",
        model: null,
        bar: null,
        healthKey: "",
        x: data.x,
        z: data.y,
        walk: 0,
        movePhase: 0,
        yaw: kind === "hero" ? 0.4 : Math.PI,
        angle: kind === "hero" ? 0.4 : Math.PI,
        attack: 0,
        recoil: 0,
        phase:
          id === "hero"
            ? 0.4
            : [...String(id)].reduce((s, c) => s + c.charCodeAt(0) * 0.19, 0),
        spawn: 0,
        death: 0,
        sweep: 0,
      };
      actors.set(id, a);
    }
    if (key !== a.key) {
      placeModel(a, kind, data.elite, appearance);
      a.key = key;
    }
    if (a.x !== data.x || a.z !== data.y) {
      a.walk = 0.31;
      a.movePhase += Math.PI;
      a.yaw = Math.atan2(data.x - a.x, data.y - a.z);
    } else if (data.facing && (data.facing.dx || data.facing.dy)) {
      a.yaw = Math.atan2(data.facing.dx, data.facing.dy);
    }
    a.x = data.x;
    a.z = data.y;
    if (kind === "warden" && a.intent === "slam" && !data.intent)
      a.sweep = 0.71;
    a.intent = data.intent?.kind;
    if (data.frozen && !a.frost) {
      a.frost = iceFringe.clone();
      a.model.root.add(a.frost);
    }
    if (a.frost) a.frost.visible = !!data.frozen;
    if (!a.initialized) {
      a.model.root.position.set(a.x, 0, a.z);
      a.angle = a.yaw;
      a.initialized = true;
    }
    if (kind !== "hero") {
      const visible = data.hp < data.maxHp || data.elite || kind === "warden";
      const healthKey = visible ? data.hp + "/" + data.maxHp : "";
      if (healthKey !== a.healthKey) {
        freeSprite(a.bar);
        a.bar = null;
        if (visible) {
          a.bar = healthBar(data.hp, data.maxHp, data.elite, kind === "warden");
          if (a.bar) {
            a.bar.position.y = kind === "warden" ? 3.04 : 1.61;
            a.model.root.add(a.bar);
          }
        }
        a.healthKey = healthKey;
      }
    }
    return a;
  }
  function refreshThreats(enemies) {
    const tiles = new Map();
    for (const e of enemies)
      for (const t of e.intent?.tiles || []) {
        tiles.set(t.x + "," + t.y, t);
      }
    const boss = enemies.find(
      (e) => e.kind === "warden" && e.intent?.kind === "slam",
    );
    const key =
      [...tiles.keys()].sort().join("|") +
      (boss ? "/" + boss.x + "," + boss.y : "");
    if (key === threatKey) return;
    if (threatMesh) {
      threatMesh.removeFromParent();
      threatMesh.geometry.dispose();
      threatMesh = null;
    }
    wardenTell?.dispose();
    wardenTell = boss ? makeWardenTell(layer, boss) : null;
    if (tiles.size) {
      threatMesh = new T.Mesh(dangerGeometry(tiles.values()), threatMaterial);
      layer.add(threatMesh);
    }
    threatKey = key;
  }
  function numberEffect(text, x, z, color, height, big = false) {
    const s = label(text, color, big);
    if (!s) return;
    const offset = ((++counter % 3) - 1) * 0.12;
    transient(
      s,
      0.88,
      (t) => {
        s.position.set(x + offset + t * 0.06, height + t * 0.65, z);
        s.material.opacity = clamp((1 - t) * 3, 0, 1);
      },
      () => freeSprite(s),
    );
  }
  function sparks(x, z, color, count = 6) {
    const base = clock * 12.6 + counter * 3.481;
    for (let i = 0; i < count; i++) {
      const phase = base + i * 2.3999,
        dx = Math.cos(phase),
        dz = Math.sin(phase);
      const m = makeBasic(color, { blending: T.AdditiveBlending });
      const frost = color === effects.frost;
      const node = new T.Mesh(frost ? iceGeo : sparkGeo, m);
      if (!frost) node.scale.set(0.023, 0.069, 0.024);
      node.rotation.set(dz * 0.9, phase, -dx * 0.8);
      transient(
        node,
        0.22 + 0.11 * ((i % 3) / 2),
        (t) => {
          node.position.set(
            x + dx * (0.09 + t * 0.36),
            0.68 +
              Math.sin(t * Math.PI) * (0.19 + 0.07 * (i % 3)) +
              0.08 * (i % 3),
            z + dz * (0.09 + t * 0.36),
          );
          m.opacity = 1 - t;
        },
        () => m.dispose(),
      );
    }
  }
  function arc(event, heavy) {
    const m = makeBasic(effects[event.element] || effects.steel, {
      vertexColors: true,
      blending: T.AdditiveBlending,
    });
    const node = new T.Mesh(slashGeo, m),
      a = angleTo(event.from, { x: event.x, y: event.y });
    node.position.set(event.from.x, 0, event.from.y);
    node.scale.setScalar(heavy ? 1.2 : 1);
    transient(
      node,
      0.235,
      (t) => {
        node.rotation.y = a - 0.48 + t * 0.81;
        m.opacity = Math.sin(t * Math.PI) * 0.94;
      },
      () => m.dispose(),
    );
  }
  function projectile(event) {
    const from = new T.Vector3(event.from.x, 1.02, event.from.y),
      to = new T.Vector3(event.x, 0.82, event.y),
      delta = to.clone().sub(from);
    const m = makeBasic(effects[event.element] || effects.steel, {
      blending: T.AdditiveBlending,
    });
    const node = new T.Mesh(traceGeo, m);
    node.quaternion.setFromUnitVectors(UP, delta.clone().normalize());
    node.scale.y = 0.43;
    transient(
      node,
      0.19,
      (t) => {
        node.position.copy(from).lerp(to, t);
        m.opacity = Math.min(1, (1 - t) * 5);
      },
      () => m.dispose(),
    );
  }
  function lightning(event) {
    const start = new T.Vector3(event.from.x, 0.91, event.from.y);
    const end = new T.Vector3(event.x, 0.77, event.y);
    if (start.distanceToSquared(end) < 0.45)
      start.set(end.x + 0.26, 2.26, end.z + 0.21);
    const joints = [start],
      points = [];
    for (let i = 1; i < 6; i++) {
      const joint = start.clone().lerp(end, i / 6);
      joint.x += Math.sin(counter * 1.54 + i * 5.1) * 0.135;
      joint.z += Math.cos(counter * 1.83 + i * 4.2) * 0.12;
      joint.y += Math.sin(i * 2.31) * 0.15;
      joints.push(joint);
    }
    joints.push(end);
    const horizontal = end.clone().sub(start);
    horizontal.y = 0;
    if (horizontal.lengthSq() < 0.01) horizontal.set(1, 0, 0);
    const cross = horizontal.normalize().cross(UP).multiplyScalar(0.021);
    const add = (p, s) =>
      points.push(p.x + cross.x * s, p.y + cross.y * s, p.z + cross.z * s);
    for (let i = 1; i < joints.length; i++) {
      const a = joints[i - 1],
        b = joints[i],
        width = i === joints.length - 1 ? 0.3 : 1;
      add(a, 1);
      add(a, -1);
      add(b, width);
      add(b, width);
      add(a, -1);
      add(b, -width);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    const material = makeBasic(effects.storm, { blending: T.AdditiveBlending });
    const node = new T.Mesh(geo, material);
    transient(
      node,
      0.27,
      (t) => {
        material.opacity = (1 - t) * (0.7 + 0.3 * Math.cos(t * 24));
      },
      () => {
        material.dispose();
        geo.dispose();
      },
    );
  }
  function pulse(x, z, color, large = false) {
    const m = makeBasic(color, { blending: T.AdditiveBlending });
    const node = new T.Mesh(haloGeo, m);
    node.rotation.x = -Math.PI / 2;
    node.position.set(x, 0.11, z);
    transient(
      node,
      0.46,
      (t) => {
        node.scale.setScalar(0.18 + t * (large ? 1.34 : 0.52));
        m.opacity = 0.9 * (1 - t);
      },
      () => m.dispose(),
    );
  }
  function eventFx(e) {
    const source = actors.get(e.actorId),
      target = actors.get(e.targetId);
    if (e.type === "hit" && e.from) {
      const angle = angleTo(e.from, { x: e.x, y: e.y });
      if (source) {
        source.yaw = angle;
        source.attack = 0.39;
      }
      if (target) target.recoil = 0.24;
      const far =
        Math.max(Math.abs(e.from.x - e.x), Math.abs(e.from.y - e.y)) > 1;
      if (e.element === "storm") lightning(e);
      else if (source?.kind === "warden")
        source.sweep = Math.max(source.sweep, 0.71);
      else if (far) projectile(e);
      else arc(e, source?.kind === "warden");
      const color = effects[e.element] || effects.steel;
      sparks(e.x, e.y, color, target?.kind === "warden" ? 8 : 5);
      numberEffect(
        String(e.amount) + (e.critical ? "!" : ""),
        e.x,
        e.y,
        e.targetId === "hero" ? "#ff9b83" : color,
        target?.kind === "warden" ? 2.15 : 1.31,
        !!e.critical,
      );
    } else if (e.type === "heal") {
      pulse(e.x, e.y, effects.heal);
      numberEffect("+" + e.amount, e.x, e.y, effects.heal, 1.41);
    } else if (e.type === "skill") {
      const el = /storm|echo|bolt/i.test(e.id)
        ? "storm"
        : /frost|rime/i.test(e.id)
          ? "frost"
          : /fire|ember/i.test(e.id)
            ? "ember"
            : "steel";
      for (const t of (e.tiles || []).slice(0, 15))
        pulse(t.x, t.y, effects[el]);
    } else if (e.type === "loot" && Number.isFinite(e.x)) {
      pulse(
        e.x,
        e.y,
        e.item?.rarity === "legendary" ? "#ffd576" : "#d7b46e",
        true,
      );
    } else if (e.type === "spawn") {
      const a = actors.get(e.id);
      if (a) a.spawn = 0.62;
      pulse(e.x, e.y, "#ffa95e", true);
    } else if (e.type === "level") {
      const a = actors.get("hero");
      if (a) {
        pulse(a.x, a.z, "#ffe5a4", true);
        numberEffect("LEVEL UP", a.x, a.z, "#ffe5a4", 1.82);
      }
    }
  }

  function sync(state, events = []) {
    if (disposed) return;
    const r = state?.run;
    if (!r) {
      reset();
      seed = undefined;
      return;
    }
    if (r.seed !== seed || events.some((e) => e.type === "start")) {
      reset();
      seed = r.seed;
    }
    const present = new Set(["hero"]);
    for (const actor of actors.values()) actor.tiles = r.tiles;
    syncActor("hero", r.player, "hero", gearAppearance(state));
    const explored = Array.isArray(r.explored) ? new Set(r.explored) : null;
    const enemies = r.enemies.filter(
      (e) => e.hp > 0 && (!explored || explored.has(e.x + "," + e.y)),
    );
    for (const e of enemies) {
      present.add(e.id);
      syncActor(e.id, e, e.kind, {});
    }
    for (const e of events) eventFx(e);
    const deaths = new Set(
      events.filter((e) => e.type === "kill").map((e) => e.targetId),
    );
    for (const [id, a] of actors) {
      if (present.has(id) || a.death > 0) continue;
      if (deaths.has(id)) {
        a.death = 0.48;
        freeSprite(a.bar);
        a.bar = null;
      } else {
        removeActor(a);
        actors.delete(id);
      }
    }
    refreshThreats(enemies);
    if (state.mode === "defeat") {
      const hero = actors.get("hero");
      if (hero && !hero.fallen) hero.fallen = true;
    }
  }
  function animate(delta, time) {
    if (disposed) return;
    const dt = clamp(delta ?? 0, 0, 0.09);
    clock = Number.isFinite(time) ? time : clock + dt;
    threatMaterial.opacity = 0.76 + 0.18 * Math.sin(clock * 3.8);
    wardenTell?.update(clock);
    for (const [id, a] of actors) {
      const f = a.model;
      const step = 1 - a.walk / 0.31,
        walk = Math.sin(Math.PI * step);
      const attack = Math.sin((1 - a.attack / 0.39) * Math.PI);
      const recoil = Math.sin((1 - a.recoil / 0.24) * Math.PI);
      a.angle +=
        Math.atan2(Math.sin(a.yaw - a.angle), Math.cos(a.yaw - a.angle)) *
        smooth(21, dt);
      f.root.rotation.y = a.angle;
      f.root.position.x = T.MathUtils.lerp(
        f.root.position.x,
        a.x,
        smooth(21, dt),
      );
      f.root.position.z = T.MathUtils.lerp(
        f.root.position.z,
        a.z,
        smooth(21, dt),
      );
      const breath = Math.sin(
        clock * (a.kind === "warden" ? 1.95 : 2.5) + a.phase,
      );
      f.rig.position.set(0, 0.006 * breath + walk * 0.041, attack * 0.118);
      f.rig.rotation.set(recoil * -0.092 + attack * 0.077, 0, 0);
      f.body.rotation.y =
        Math.sin(clock * 1.1 + a.phase) * 0.021 - attack * 0.18;
      const aim = a.intent === "shot" ? 0.72 : a.intent === "slam" ? 0.89 : 0;
      f.arms[1].rotation.set(
        -attack * 1.24 + breath * 0.014 - aim,
        attack * 0.24,
        attack * 0.28,
      );
      f.arms[0].rotation.set(
        -walk * 0.12 + breath * 0.027 - attack * 0.12 - aim * 0.67,
        aim * 0.18,
        0,
      );
      const swing = Math.sin(a.movePhase + step * Math.PI) * walk;
      f.legs[0].rotation.x = swing * 0.51;
      f.legs[1].rotation.x = -swing * 0.51;
      a.gothic?.update({
        angle: a.angle,
        walk,
        stride: swing,
        breath,
        attack,
        recoil,
        dt,
        time: clock,
        phase: a.phase,
        brace: a.intent === "slam" ? 1 : 0,
        sweep: a.sweep,
        fallen: a.fallen ? 1 : a.death > 0 ? 1 - a.death / 0.48 : 0,
        spawning: a.spawn,
        tiles: a.tiles,
      });
      a.sweep = Math.max(0, a.sweep - dt);
      if (a.spawn > 0) {
        f.rig.position.y -= a.spawn * 0.29;
        a.spawn = Math.max(0, a.spawn - dt);
      }
      if (a.death > 0) {
        const t = 1 - a.death / 0.48;
        f.rig.rotation.z = 0.9 * t;
        f.rig.position.y -= 0.78 * t * t;
        a.death = Math.max(0, a.death - dt);
        if (!a.death) {
          removeActor(a);
          actors.delete(id);
          continue;
        }
      }
      if (a.fallen) {
        f.rig.rotation.z = 0.91;
        f.rig.position.y = -0.38;
      }
      a.walk = Math.max(0, a.walk - dt);
      a.attack = Math.max(0, a.attack - dt);
      a.recoil = Math.max(0, a.recoil - dt);
    }
    for (let i = motions.length - 1; i >= 0; i--) {
      const item = motions[i];
      item.age += dt;
      if (item.age >= item.life) {
        item.node.removeFromParent();
        item.dispose?.();
        motions.splice(i, 1);
        continue;
      }
      item.step(item.age / item.life);
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    reset();
    layer.removeFromParent();
    library.dispose();
    gothic?.dispose();
    for (const res of [
      softMap,
      shadowMaterial,
      shadowGeo,
      lightMaterial,
      slashGeo,
      sparkGeo,
      iceFringe,
      frostMaterial,
      iceGeo,
      haloGeo,
      traceGeo,
      threatMaterial,
    ])
      res.dispose();
  }
  return { sync, animate, dispose };
}
