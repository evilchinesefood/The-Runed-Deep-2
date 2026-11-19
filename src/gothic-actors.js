import * as T from "three";
import { attachments } from "./character-art/attachments.js";
import { actionAttachments } from "./character-art/action-attachments.js";
import { combatAttachments } from "./character-art/combat-attachments.js";
import { createForgeArt } from "./forged-equipment.js";
import { makeWardenChains } from "./warden-chains.js";

const FACES = ["front", "side", "back", "threequarter"];
const CAMERA_AZIMUTH = Math.PI / 4,
  CAMERA_ELEVATION = (34 * Math.PI) / 180;
const ROWS = 36,
  COLS = 32;
const PROFILE = {
  hero: { height: 1.9, girth: 0.19, gripOffset: 0.026 },
  warden: { height: 2.94, girth: 0.315, gripOffset: 0.046 },
};
const sstep = (a, b, t) => {
  const s = T.MathUtils.clamp((t - a) / (b - a), 0, 1);
  return s * s * (3 - 2 * s);
};
const urls = {
  hero: {
    idle: new URL("./character-art/hero-atlas.webp", import.meta.url).href,
    normal: new URL("./character-art/hero-normal.webp", import.meta.url).href,
    action: new URL("./character-art/hero-action.webp", import.meta.url).href,
    actionNormal: new URL(
      "./character-art/hero-action-normal.webp",
      import.meta.url,
    ).href,
  },
  warden: {
    idle: new URL("./character-art/warden-atlas.webp", import.meta.url).href,
    normal: new URL("./character-art/warden-normal.webp", import.meta.url).href,
    action: new URL("./character-art/warden-action.webp", import.meta.url).href,
    actionNormal: new URL(
      "./character-art/warden-action-normal.webp",
      import.meta.url,
    ).href,
    combat: new URL("./character-art/warden-combat.webp", import.meta.url).href,
    combatNormal: new URL(
      "./character-art/warden-combat-normal.webp",
      import.meta.url,
    ).href,
  },
};

function poseFor(yaw, kind) {
  const rel = Math.atan2(
    Math.sin(yaw - CAMERA_AZIMUTH),
    Math.cos(yaw - CAMERA_AZIMUTH),
  );
  const angle = Math.abs(rel);
  let view =
    angle < Math.PI * 0.22
      ? "front"
      : angle < Math.PI * 0.62
        ? "side"
        : angle < Math.PI * 0.91
          ? "threequarter"
          : "back";
  if (kind === "warden") {
    if (angle > Math.PI * 0.1 && angle < Math.PI * 0.59) view = "battle";
    else if (angle >= Math.PI * 0.59 && angle < Math.PI * 0.72) view = "side";
  }
  const center =
    view === "front"
      ? 0
      : view === "battle"
        ? Math.PI * 0.25
        : view === "side"
          ? Math.PI / 2
          : view === "threequarter"
            ? Math.PI * 0.75
            : Math.PI;
  return {
    view,
    flip: rel < 0 && view !== "front" && view !== "back",
    turn: Math.sin(rel - (rel < 0 ? -center : center)),
  };
}

function colorSamples(image) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = Math.round((96 * image.height) / image.width);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

function pixelSamples(pixels, frame, u, v) {
  if (!pixels) return { cloth: 0, alpha: 1 };
  const col = frame % 2,
    row = Math.floor(frame / 2);
  const x = col * 48 + Math.max(0, Math.min(47, Math.round(u * 47)));
  const y = row * 48 + Math.max(0, Math.min(47, Math.round(v * 47)));
  const j = (x + y * 96) * 4,
    r = pixels[j],
    g = pixels[j + 1],
    b = pixels[j + 2];
  return {
    cloth: sstep(4, 20, r - Math.max(g, b)) * (1 - sstep(0.73, 0.97, v)),
    alpha: pixels[j + 3] / 255,
  };
}

function footDepths(pixels, frame, flip) {
  // The far boot is higher in the angled portrait. Lower it along the view
  // ray so both soles remain on the floor and cast their own contact shadows.
  if (!pixels) return [0, 0];
  const feet = [0.974, 0.974],
    ox = (frame % 2) * 48,
    oy = Math.floor(frame / 2) * 48;
  for (let side = 0; side < 2; side++) {
    let last = 0;
    for (let y = 32; y < 48; y++)
      for (let x = side ? 24 : 0; x < (side ? 48 : 24); x++) {
        if (pixels[(x + ox + (y + oy) * 96) * 4 + 3] > 155)
          last = Math.max(last, y + 0.5);
      }
    if (last) feet[side] = last / 48;
  }
  const shifts = feet.map((v) => Math.max(0, 0.974 - v));
  return flip ? shifts.reverse() : shifts;
}

function distanceToLimb(u, v, hand) {
  // Shoulder and wrist weights let the free arm, armored fist and held weapon
  // follow each other without bending the breastplate or stretching the face.
  const x = hand[0],
    y = hand[1],
    a = 0.5 + (x - 0.5) * 0.67,
    b = 0.26;
  const vx = x - a,
    vy = y - b;
  const t = T.MathUtils.clamp(
    ((u - a) * vx + (v - b) * vy) / Math.max(0.001, vx * vx + vy * vy),
    0,
    1,
  );
  const d = Math.hypot(u - a - t * vx, v - b - t * vy);
  return (1 - sstep(0.024, 0.097, d)) * sstep(0.04, 0.95, t);
}

function sampleWeights(u, v, hands, pixels, frame, flip, kind) {
  const qa = pixelSamples(pixels, frame, flip ? 1 - u : u, v),
    dx = u - 0.5;
  const right = distanceToLimb(u, v, hands.right),
    left = distanceToLimb(u, v, hands.left);
  const garment =
    kind === "hero"
      ? qa.cloth * sstep(0.2, 0.79, v)
      : sstep(0.22, 0.42, Math.abs(dx)) *
        sstep(0.05, 0.18, v) *
        (1 - sstep(0.5, 0.67, v));
  const leg = sstep(0.58, 0.95, v) * (1 - garment * 0.92);
  const legSide = T.MathUtils.clamp(dx * 14, -1, 1);
  const shoulder = (1 - sstep(0.3, 0.6, v)) * sstep(0.04, 0.19, v);
  // The shallow volume participates in depth occlusion and gives moving metal
  // and torchlight different normals across the chest, shoulders and legs.
  const trunk = Math.exp(-dx * dx * 27 - Math.pow((v - 0.4) * 2.82, 2));
  const skull = Math.exp(-dx * dx * 95 - Math.pow((v - 0.11) * 7.6, 2));
  const bulk =
    qa.alpha * (trunk * 0.79 + skull * 0.44 + Math.abs(legSide) * leg * 0.24);
  return { u, v, right, left, garment, leg, legSide, shoulder, bulk };
}

function animatePoint(out, w, pose, profile) {
  const { u, v, right, left, garment, leg, legSide, shoulder, bulk } = w;
  const {
    walk,
    stride,
    breath,
    attack,
    recoil,
    brace,
    wind,
    sweep,
    weaponSide,
    fallen,
    advance,
  } = pose;
  const body = 1 - leg * 0.91,
    swing = pose.sideFacing ? 0.36 : 1;
  const spread = profile.height / 1.9;
  const x = (u - 0.5) * profile.height * Math.cos(CAMERA_ELEVATION);
  const y = (0.975 - v) * profile.height;
  out.x =
    x +
    spread *
      (stride * leg * legSide * 0.09 * swing +
        garment * (wind * 0.025 + stride * 0.049) +
        weaponSide * attack * (right * 0.14 - left * 0.072) +
        weaponSide * advance * body * 0.055 +
        brace * (u - 0.5) * 0.12 * shoulder +
        sweep * (right - left) * 0.13 +
        pose.turn * bulk * 0.082);
  out.y =
    y +
    spread *
      (breath * (0.013 * shoulder + 0.004 * body) +
        Math.max(0, stride * legSide) * leg * 0.104 +
        walk * body * 0.029 +
        garment * (wind * 0.018 + walk * 0.022) -
        attack * body * 0.039 +
        right * attack * 0.061 +
        brace * (right + left) * 0.19 +
        recoil * shoulder * 0.039 -
        fallen * body * 0.39);
  out.z =
    bulk * profile.girth +
    spread *
      (stride * legSide * leg * 0.14 +
        attack * (right * 0.19 - left * 0.07 + shoulder * 0.04) +
        recoil * shoulder * 0.07 +
        brace * shoulder * 0.052 +
        garment * wind * 0.031);
  const grounded = w.soleDepth * profile.height * sstep(0.47, 0.86, v);
  out.y -= grounded;
  out.z -= grounded / Math.tan(CAMERA_ELEVATION);
  return out;
}

export function createGothicArt(scene) {
  if (typeof document === "undefined" || typeof Image === "undefined")
    return null;
  const loader = new T.TextureLoader(),
    states = new Map(),
    forge = createForgeArt();
  let released = false;
  function sheet(kind, name) {
    const key = kind + "-" + name;
    if (states.has(key)) return states.get(key);
    const entry = { map: null, normal: null, pixels: null, ready: false };
    states.set(key, entry);
    const normalName = name === "idle" ? "normal" : name + "Normal";
    entry.normal = loader.load(urls[kind][normalName]);
    entry.map = loader.load(urls[kind][name], (texture) => {
      if (released) return;
      entry.pixels = colorSamples(texture.image);
      entry.ready = true;
    });
    entry.map.colorSpace = T.SRGBColorSpace;
    entry.map.anisotropy = 4;
    entry.normal.anisotropy = 4;
    return entry;
  }

  function attach(figure, kind, appearance) {
    if (!PROFILE[kind]) return null;
    const profile = PROFILE[kind],
      idle = sheet(kind, "idle"),
      action = actionAttachments[kind] ? sheet(kind, "action") : null;
    const battle = kind === "warden" ? sheet(kind, "combat") : null;
    const pivot = new T.Group();
    figure.root.add(pivot);
    pivot.visible = false;
    const geometry = new T.PlaneGeometry(1, 1, COLS, ROWS);
    const pos = geometry.attributes.position,
      uv = geometry.attributes.uv;
    pos.setUsage(T.DynamicDrawUsage);
    uv.setUsage(T.DynamicDrawUsage);
    const colorAttr = new T.Float32BufferAttribute(
      new Float32Array(pos.count * 3),
      3,
    );
    geometry.setAttribute("color", colorAttr);
    const material = new T.MeshStandardMaterial({
      map: idle.map,
      normalMap: idle.normal,
      vertexColors: true,
      roughness: 0.81,
      metalness: kind === "warden" ? 0.14 : 0.055,
      emissive: 0x969392,
      emissiveIntensity: 0.43,
      emissiveMap: idle.map,
      alphaTest: 0.29,
      alphaToCoverage: true,
      side: T.DoubleSide,
      normalScale: new T.Vector2(0.57, 0.57),
    });
    if (kind === "warden") {
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          float spectral=smoothstep(.018,.115,min(diffuseColor.b-diffuseColor.r,diffuseColor.g-diffuseColor.r));
          totalEmissiveRadiance+=vec3(.43,1.72,2.42)*spectral;`,
        );
      };
    }
    const body = new T.Mesh(geometry, material);
    body.name = kind + " • articulated relief";
    body.castShadow = body.receiveShadow = true;
    body.frustumCulled = false;
    pivot.add(body);
    const gear = kind === "hero" ? forge.loadout(appearance) : null;
    if (gear) {
      pivot.add(gear.weapon, gear.offhand);
      if (gear.shoulder) pivot.add(gear.shoulder);
    }
    const chains = kind === "warden" ? makeWardenChains(scene, forge) : null;
    const hands = [new T.Vector3(), new T.Vector3()],
      p = new T.Vector3(),
      attachment = new T.Vector3(),
      tint = new T.Color();
    let key = "",
      weights = [],
      mounts = null,
      applied = null,
      windup = 0;
    function change(view, flip, variant) {
      const combat = view === "battle";
      const tex = combat ? battle : variant === "action" ? action : idle;
      const index = combat ? Number(variant === "action") : FACES.indexOf(view),
        col = index % 2,
        row = Math.floor(index / 2);
      const source = combat
        ? combatAttachments[variant]
        : (variant === "action" ? actionAttachments : attachments)[kind][view];
      const mirror = (pt) => [flip ? 1 - pt[0] : pt[0], pt[1]];
      const sockets = {
        right: mirror(flip ? source.left : source.right),
        left: mirror(flip ? source.right : source.left),
        shoulder: mirror(source.shoulder),
      };
      const soles = footDepths(tex.pixels, index, flip);
      const w = (u, v) => {
        const weights = sampleWeights(
          u,
          v,
          sockets,
          tex.pixels,
          index,
          flip,
          kind,
        );
        weights.soleDepth = T.MathUtils.lerp(
          soles[0],
          soles[1],
          sstep(0.42, 0.58, u),
        );
        return weights;
      };
      weights = [];
      mounts = {};
      for (let j = 0; j <= ROWS; j++)
        for (let i = 0; i <= COLS; i++) {
          const u = i / COLS,
            v = j / ROWS,
            idx = i + j * (COLS + 1),
            sample = w(u, v);
          weights.push(sample);
          uv.setXY(
            idx,
            (col + (flip ? 1 - u : u)) * 0.5,
            1 - (row + v) * (combat ? 1 : 0.5),
          );
          tint.setRGB(1, 1, 1);
          if (
            kind === "hero" &&
            sample.garment > 0.1 &&
            appearance.armorGrade >= 2
          ) {
            // Mail and its shoulder defenses still leave the Wayfarer's old cloak recognizable.
            const k = sample.garment * 0.2;
            tint.setRGB(1 - k, 1 - k * 0.25, 1 - k * 0.12);
          }
          colorAttr.setXYZ(idx, tint.r, tint.g, tint.b);
        }
      for (const name of ["right", "left", "shoulder"])
        mounts[name] = w(...sockets[name]);
      applied = sockets;
      material.map = material.emissiveMap = tex.map;
      material.normalMap = tex.normal;
      material.normalScale.x = flip ? -0.57 : 0.57;
      material.needsUpdate = true;
      colorAttr.needsUpdate = uv.needsUpdate = true;
      const n = geometry.attributes.normal;
      for (let i = 0; i < weights.length; i++) {
        const vtx = weights[i];
        p.set(
          (vtx.u - 0.5) * vtx.bulk * 4.9,
          (0.52 - vtx.v) * vtx.bulk * 1.05,
          0.93,
        ).normalize();
        n.setXYZ(i, p.x, p.y, p.z);
      }
      n.needsUpdate = true;
    }
    function update(state) {
      if (!idle.ready) return;
      figure.rig.visible = false;
      pivot.visible = true;
      const facing = poseFor(state.angle, kind),
        flip = facing.flip,
        turn = facing.turn;
      const view =
        facing.view === "battle" && !battle?.ready ? "side" : facing.view;
      const amt = state.attack;
      windup = T.MathUtils.lerp(
        windup,
        state.brace,
        1 - Math.exp(-state.dt * 13),
      );
      const actionReady = !!action?.ready;
      const useAction =
        actionReady &&
        (kind === "hero" ? amt > 0.41 : windup > 0.39 || state.sweep > 0.48);
      const variant = useAction ? "action" : "idle";
      const id = view + flip + variant;
      if (id !== key) {
        change(view, flip, variant);
        key = id;
      }
      pivot.rotation.y = CAMERA_AZIMUTH - state.angle;
      pivot.rotation.z = state.fallen * 0.76;
      pivot.position.y = -state.fallen * 0.23 - state.spawning * 0.24;
      const phase = state.sweep > 0 ? 1 - state.sweep / 0.71 : 1;
      const pose = {
        walk: state.walk,
        stride: state.stride,
        breath: state.breath,
        attack: amt * (useAction ? 0.52 : 1),
        advance: amt,
        brace: windup * (useAction ? 0.3 : 1),
        recoil: state.recoil,
        wind:
          Math.sin(state.time * 2.17 + state.phase) * 0.66 +
          0.34 * Math.sin(state.time * 3.83 + state.phase),
        sweep: Math.sin(phase * Math.PI),
        weaponSide: applied.right[0] > 0.51 ? 1 : -1,
        fallen: state.fallen,
        sideFacing: view === "side",
        turn,
      };
      for (let i = 0; i < weights.length; i++) {
        animatePoint(p, weights[i], pose, profile);
        pos.setXYZ(i, p.x, p.y, p.z);
      }
      pos.needsUpdate = true;
      animatePoint(hands[0], mounts.right, pose, profile);
      animatePoint(hands[1], mounts.left, pose, profile);
      const profileView =
        view === "side" || view === "threequarter" || view === "battle";
      const foreground = flip ? 1 : 0;
      for (let i = 0; i < 2; i++) {
        const pt = hands[i];
        const near = !profileView || i === foreground;
        pt.z += near ? profile.gripOffset : -profile.girth * 0.58;
        pt.y += 0.003;
      }
      if (gear) {
        const sign = pose.weaponSide,
          weapon = gear.weapon,
          off = gear.offhand;
        weapon.position.copy(hands[0]);
        off.position.copy(hands[1]);
        // Keep the grip in the fist; the weight of the head travels beyond it on the follow-through.
        weapon.rotation.set(
          0.23 + amt * 0.42 + state.stride * 0.11,
          (flip ? -0.19 : 0.19) - sign * amt * 0.63,
          -sign *
            (0.98 + 0.1 * state.stride - 0.05 * state.breath + amt * 1.13),
        );
        weapon.scale.setScalar(appearance.weapon === "axe" ? 1.19 : 1);
        if (appearance.weapon === "hammer") weapon.rotation.z -= sign * 0.13;
        off.rotation.set(
          appearance.offhand === "shield" ? -0.22 : 0.09 + state.stride * 0.26,
          flip ? -0.3 : 0.3,
          state.walk * 0.11,
        );
        if (gear.shoulder) {
          animatePoint(attachment, mounts.shoulder, pose, profile);
          gear.shoulder.position.copy(attachment);
          gear.shoulder.position.z += 0.039;
          gear.shoulder.scale.set(
            applied.shoulder[0] < 0.5 ? 0.91 : -0.91,
            0.91,
            0.91,
          );
          gear.shoulder.rotation.set(
            0.28,
            flip ? -0.27 : 0.27,
            flip ? 0.14 : -0.14,
          );
        }
      }
      if (chains) {
        pivot.updateWorldMatrix(true, false);
        for (const hand of hands) pivot.localToWorld(hand);
        chains.update(
          hands,
          state.angle,
          state.time,
          windup,
          state.sweep,
          state.walk,
          state.dt,
          state.tiles,
        );
      }
    }
    return {
      update,
      dispose() {
        gear?.dispose();
        chains?.dispose();
        pivot.removeFromParent();
        geometry.dispose();
        material.dispose();
      },
    };
  }
  return {
    attach,
    dispose() {
      released = true;
      for (const resource of states.values()) {
        resource.map.dispose();
        resource.normal.dispose();
      }
      forge.dispose();
    },
  };
}
