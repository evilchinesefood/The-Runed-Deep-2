import * as THREE from "three";
import { seeded } from "./mine-materials.js";

const TAU = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const stoneColors = [
  0xb6bfbb, 0x9fa9a6, 0xaaa99f, 0xacb7ba, 0x939e9a, 0xb4afa3,
];

function fracturedStone(seed) {
  const rng = seeded(seed),
    n = 7,
    rings = [[], [], []];
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + (rng() - 0.5) * 0.32)) / n;
    const radius = 0.47 + rng() * 0.11;
    const cx = Math.cos(a) * radius,
      cz = Math.sin(a) * radius;
    rings[0].push([cx * (0.77 + rng() * 0.2), -0.5, cz * (0.77 + rng() * 0.2)]);
    rings[1].push([cx, 0.02 + rng() * 0.23, cz]);
    rings[2].push([
      cx * (0.58 + rng() * 0.27) + 0.045,
      0.34 + rng() * 0.15 + cx * 0.19,
      cz * (0.58 + rng() * 0.27),
    ]);
  }
  const pos = [],
    uv = [];
  function tri(a, b, c, cap = false) {
    pos.push(...a, ...b, ...c);
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    const normalX = uy * vz - uz * vy,
      normalZ = ux * vy - uy * vx;
    for (const p of [a, b, c])
      uv.push(
        (cap || Math.abs(normalZ) > Math.abs(normalX) ? p[0] : p[2]) * 0.66 +
          0.5,
        (cap ? p[2] : p[1]) * 0.66 + 0.5,
      );
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < 2; k++) {
      tri(rings[k][i], rings[k + 1][i], rings[k][j]);
      tri(rings[k][j], rings[k + 1][i], rings[k + 1][j]);
    }
    tri(rings[2][j], rings[2][i], [0.03, 0.49, 0.02], true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function makeGeometryLibrary() {
  const geo = {
    box: new THREE.BoxGeometry(1, 1, 1),
    post: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    drum: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
    sphere: new THREE.IcosahedronGeometry(0.5, 0),
    disk: new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16),
    ring: new THREE.TorusGeometry(0.43, 0.055, 5, 14),
    link: new THREE.TorusGeometry(0.38, 0.105, 4, 8),
    gem: new THREE.ConeGeometry(0.5, 1, 5),
  };
  for (let i = 0; i < 6; i++) geo["stone" + i] = fracturedStone("hematite" + i);
  return geo;
}

// Store transforms by material/geometry pair so the whole mine has a bounded draw-call count.
class Batch {
  constructor(geometries, materials) {
    this.geo = geometries;
    this.mat = materials;
    this.pools = new Map();
    this.frame = null;
  }
  add(
    shape,
    mat,
    x,
    y,
    z,
    sx,
    sy,
    sz,
    rx = 0,
    ry = 0,
    rz = 0,
    tint = 0xffffff,
  ) {
    const key = shape + "|" + mat;
    let pool = this.pools.get(key);
    if (!pool) {
      pool = { shape, mat, parts: [] };
      this.pools.set(key, pool);
    }
    const q = rx?.isQuaternion
      ? rx
      : new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ"));
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      q,
      new THREE.Vector3(sx, sy, sz),
    );
    if (this.frame) matrix.premultiply(this.frame);
    pool.parts.push([matrix, tint]);
  }
  group(x, y, z, a, fn) {
    const old = this.frame;
    this.frame = new THREE.Matrix4().makeRotationY(a);
    this.frame.setPosition(x, y, z);
    if (old) this.frame.premultiply(old);
    fn();
    this.frame = old;
  }
  beam(mat, a, b, w, d = w, shape = "box", color) {
    const delta = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = delta.length(),
      q = new THREE.Quaternion().setFromUnitVectors(up, delta.normalize());
    this.add(
      shape,
      mat,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      length,
      d,
      q,
      0,
      0,
      color,
    );
  }
  finish(root) {
    for (const { shape, mat, parts } of this.pools.values()) {
      const mesh = new THREE.InstancedMesh(
        this.geo[shape],
        this.mat[mat],
        parts.length,
      );
      parts.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new THREE.Color(tint));
      });
      mesh.receiveShadow = true;
      mesh.castShadow = !["puddle", "pale", "amber", "black"].includes(mat);
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }
}
function trackPath(tiles, start, end) {
  if (!end) return [];
  const h = tiles.length,
    w = tiles[0].length;
  const i = start.x + start.y * w,
    j = end.x + end.y * w,
    frontier = [i],
    prev = new Int32Array(h * w).fill(-1);
  prev[i] = i;
  for (let n = 0; n < frontier.length && prev[j] === -1; n++) {
    const k = frontier[n],
      x = k % w,
      y = Math.floor(k / w);
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      const xn = x + dx,
        yn = y + dy,
        nk = xn + yn * w;
      if (!tiles[yn] || tiles[yn][xn] !== "." || prev[nk] !== -1) continue;
      prev[nk] = k;
      frontier.push(nk);
    }
  }
  if (prev[j] === -1) return [];
  const answer = [];
  for (let k = j; ; k = prev[k]) {
    answer.push([k % w, Math.floor(k / w)]);
    if (k === i) break;
  }
  return answer.reverse();
}

function floorMesh(tiles, mat, rng, liftSite) {
  const verts = [],
    colors = [],
    tex = [],
    indices = [];
  const f = (x, y) => tiles[y]?.[x] === ".";
  for (let z = 0; z < tiles.length; z++)
    for (let x = 0; x < tiles[z].length; x++) {
      if (!f(x, z) || (x === liftSite?.x && z === liftSite?.y)) continue;
      const idx = verts.length / 3,
        noise = 0.97 + rng() * 0.035;
      for (const [dx, dz] of [
        [-0.5, -0.5],
        [-0.5, 0.5],
        [0.5, 0.5],
        [0.5, -0.5],
      ]) {
        const near = [
          f(x + Math.sign(dx), z),
          f(x, z + Math.sign(dz)),
          f(x + Math.sign(dx), z + Math.sign(dz)),
        ].filter(Boolean).length;
        const ao = (0.68 + near * 0.105) * noise;
        verts.push(x + dx, 0, z + dz);
        colors.push(ao, ao, ao);
        tex.push((x + dx) / 3.15, (z + dz) / 3.15);
      }
      indices.push(idx, idx + 1, idx + 2, idx, idx + 2, idx + 3);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function lantern(b, x, y, z) {
  b.add("post", "dark", x, y + 0.012, z, 0.2, 0.047, 0.2);
  b.add("post", "amber", x, y + 0.146, z, 0.139, 0.223, 0.139);
  b.add("post", "pale", x, y + 0.128, z, 0.086, 0.14, 0.086);
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    b.add(
      "box",
      "iron",
      x + Math.cos(a) * 0.078,
      y + 0.145,
      z + Math.sin(a) * 0.078,
      0.016,
      0.23,
      0.016,
    );
  }
  b.add("post", "iron", x, y + 0.273, z, 0.19, 0.06, 0.19);
  b.add("gem", "iron", x, y + 0.33, z, 0.18, 0.07, 0.18);
  b.add("link", "iron", x, y + 0.385, z, 0.095, 0.13, 0.11);
}
function storageCrate(b, x, z, ang, scale) {
  b.group(x, 0.01, z, ang, () => {
    for (let i = -1; i < 2; i++)
      b.add(
        "box",
        "wood",
        i * 0.142 * scale,
        0.185 * scale,
        0,
        0.135 * scale,
        0.36 * scale,
        0.43 * scale,
      );
    for (const v of [-0.16, 0.16]) {
      b.add(
        "box",
        "wood",
        0,
        0.375 * scale,
        v * scale,
        0.48 * scale,
        0.06 * scale,
        0.064 * scale,
      );
      for (const s of [-1, 1])
        b.add(
          "box",
          "wood",
          s * 0.221 * scale,
          0.198 * scale,
          v * scale,
          0.047 * scale,
          0.37 * scale,
          0.065 * scale,
        );
    }
    b.beam(
      "wood",
      [-0.2 * scale, 0.055 * scale, 0.222 * scale],
      [0.2 * scale, 0.336 * scale, 0.222 * scale],
      0.052 * scale,
      0.022 * scale,
    );
  });
}

function bearing(b, x, h, z) {
  b.add("box", "iron", x, h, z, 0.25, 0.19, 0.255);
  b.add("ring", "copper", x, h, z + 0.135, 0.18, 0.18, 0.17);
}
function wheel(b, x, h, z, s) {
  b.add("ring", "iron", x, h, z, s, s, s * 0.85);
  b.add("post", "copper", x, h, z, 0.2 * s, 0.14, 0.2 * s, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    b.beam(
      "steel",
      [x, h, z],
      [x + Math.cos(a) * s * 0.415, h + Math.sin(a) * s * 0.415, z],
      0.034,
      0.04,
    );
  }
  b.add(
    "post",
    "wood",
    x + s * 0.34,
    h + s * 0.11,
    z + 0.08,
    0.067,
    0.2,
    0.067,
    Math.PI / 2,
  );
}
function winch(b, x, z, ang) {
  b.group(x, 0, z, ang, () => {
    for (const s of [-1, 1]) {
      b.add("box", "wood", s * 0.25, 0.068, 0, 0.165, 0.14, 0.77);
      b.beam("wood", [s * 0.25, 0.12, -0.28], [s * 0.25, 0.59, 0.05], 0.125);
      b.beam("wood", [s * 0.25, 0.12, 0.28], [s * 0.25, 0.59, -0.03], 0.125);
      bearing(b, s * 0.25, 0.59, 0.01);
    }
    b.add("drum", "wood", 0, 0.56, 0, 0.29, 0.6, 0.29, 0, 0, Math.PI / 2);
    for (const side of [-0.19, 0.19])
      b.add("drum", "iron", side, 0.56, 0, 0.4, 0.04, 0.4, 0, 0, Math.PI / 2);
    for (let i = -3; i <= 3; i++)
      b.add(
        "ring",
        "rope",
        i * 0.047,
        0.56,
        0,
        0.29,
        0.29,
        0.305,
        0,
        Math.PI / 2,
      );
    b.group(0.38, 0.56, 0, Math.PI / 2, () => wheel(b, 0, 0, 0, 0.64));
  });
}
function lift(b, x, z, ang) {
  b.group(x, 0.012, z, ang, () => {
    b.add("box", "black", 0, -0.985, 0, 1, 0.04, 1);
    for (const side of [-1, 1]) {
      b.add("box", "coarse", side * 0.49, -0.44, 0, 0.045, 0.95, 1.02);
      b.add("box", "coarse", 0, -0.44, side * 0.49, 0.99, 0.95, 0.038);
      b.add("box", "iron", side * 0.49, 0.009, 0, 0.05, 0.029, 1.03);
    }
    b.add("box", "wood", 0, 0.03, 0.46, 1.32, 0.07, 0.12);
    b.add("box", "wood", 0, 0.03, -0.46, 1.32, 0.07, 0.12);
    for (const s of [-1, 1]) {
      b.add("box", "steel", s * 0.5, 0.05, 0, 0.052, 0.029, 1.18);
      const xx = s * 0.72;
      b.beam("wood", [xx, 0.02, -0.52], [xx, 0.99, -0.52], 0.17, 0.18);
      b.beam("wood", [xx, 0.05, 0.48], [xx, 1.85, -0.43], 0.15, 0.144);
      b.add("box", "wood", xx, 0.99, -0.55, 0.22, 1.99, 0.25);
      b.add("box", "iron", xx, 0.18, -0.55, 0.25, 0.23, 0.28);
      b.add("box", "iron", xx, 1.59, -0.55, 0.24, 0.108, 0.28);
      b.beam("wood", [xx, 1.38, -0.55], [s * 0.32, 1.89, -0.55], 0.115);
      for (const off of [-0.07, 0.07])
        b.add("sphere", "steel", xx + off, 1.59, -0.407, 0.034, 0.034, 0.026);
    }
    b.add("box", "wood", 0, 1.96, -0.55, 1.7, 0.23, 0.26);
    b.add("drum", "gear", 0.03, 1.98, -0.4, 0.45, 0.19, 0.45, Math.PI / 2);
    b.add("ring", "steel", 0.03, 1.98, -0.292, 0.42, 0.42, 0.39);
    for (const s of [-0.2, 0.2])
      for (let i = 0; i < 16; i++)
        b.add(
          "link",
          "iron",
          s,
          1.94 - i * 0.121,
          -0.34,
          0.095,
          0.18,
          0.09,
          0,
          ((i % 2) * Math.PI) / 2,
        );
    b.add("box", "iron", 0, 0.34, -0.35, 0.57, 0.09, 0.13);
    b.add("box", "copper", -0.71, 1.17, -0.4, 0.13, 0.22, 0.035);
  });
}
function coffer(b, x, z, ang) {
  b.group(x, 0.014, z, ang, () => {
    b.add("box", "wood", 0, 0.158, 0, 0.66, 0.3, 0.39);
    b.add("box", "black", 0, 0.311, 0, 0.55, 0.014, 0.28);
    for (const off of [-0.22, 0.22]) {
      for (const side of [-1, 1])
        b.add("box", "copper", off, 0.19, side * 0.197, 0.044, 0.34, 0.016);
    }
    b.add("box", "iron", 0, 0.22, 0.202, 0.124, 0.16, 0.024);
    b.add("sphere", "gold", 0, 0.225, 0.222, 0.056, 0.064, 0.032);
  });
}

function oreCart(b, x, z, angle) {
  b.group(x, 0.012, z, angle, () => {
    for (const side of [-1, 1]) {
      b.add("box", "iron", side * 0.2, 0.025, 0, 0.031, 0.045, 1.42);
      for (const zz of [-0.26, 0.26]) {
        b.add(
          "drum",
          "iron",
          side * 0.23,
          0.16,
          zz,
          0.23,
          0.065,
          0.23,
          0,
          0,
          Math.PI / 2,
        );
        b.add(
          "drum",
          "copper",
          side * 0.271,
          0.16,
          zz,
          0.07,
          0.026,
          0.07,
          0,
          0,
          Math.PI / 2,
        );
      }
      b.add(
        "box",
        "iron",
        side * 0.23,
        0.35,
        0,
        0.035,
        0.25,
        0.69,
        0,
        0,
        -side * 0.2,
      );
      for (let i = 0; i < 3; i++)
        b.add(
          "box",
          "wood",
          side * (0.25 + i * 0.017),
          0.37 + i * 0.092,
          0,
          0.055,
          0.087,
          0.8,
          0,
          0,
          -side * 0.11,
          0xaeb0a6,
        );
      for (const zz of [-0.3, 0.3]) {
        b.beam(
          "iron",
          [side * 0.235, 0.27, zz],
          [side * 0.302, 0.62, zz],
          0.036,
          0.042,
        );
        b.add("sphere", "steel", side * 0.312, 0.56, zz, 0.031, 0.032, 0.033);
      }
      b.add("box", "iron", side * 0.305, 0.632, 0, 0.045, 0.037, 0.83);
    }
    b.add("box", "dark", 0, 0.25, 0, 0.47, 0.079, 0.75);
    for (const zz of [-0.38, 0.38]) {
      b.add("box", "wood", 0, 0.45, zz, 0.49, 0.3, 0.044);
      b.add("box", "iron", 0, 0.622, zz, 0.6, 0.041, 0.055);
    }
    for (let n = 0; n < 9; n++) {
      const xx = ((n % 3) - 1) * 0.135,
        zz = (Math.floor(n / 3) - 1) * 0.18;
      b.add(
        "stone" + (n % 6),
        "rock",
        xx,
        0.58 + Math.sin(n * 2) * 0.026,
        zz,
        0.213,
        0.159,
        0.25,
        0,
        n * 2.26,
        0,
        n % 3 === 0 ? 0x849795 : 0x97968c,
      );
    }
    b.beam("wood", [-0.17, 0.61, -0.39], [0.17, 0.75, 0.32], 0.039, 0.036);
    b.beam("iron", [0.049, 0.76, 0.34], [0.29, 0.72, 0.28], 0.055, 0.037);
  });
}

function movingPart(dev, geo, mats) {
  const group = new THREE.Group(),
    b = new Batch(geo, mats);
  group.position.set(dev.x, 0.014, dev.y);
  group.rotation.y = dev.kind === "lift" ? 0 : 0.12;
  if (dev.kind === "chest") {
    group.position.y = 0.323;
    group.position.z -= 0.19;
    b.add("box", "wood", 0, 0.025, 0.19, 0.68, 0.075, 0.4);
    for (const x of [-0.22, 0.22])
      b.add("box", "gold", x, 0.065, 0.19, 0.043, 0.022, 0.41);
  } else if (dev.kind === "winch") {
    group.position.set(dev.x - 0.01, 0.56, dev.y + 0.28);
    b.beam("steel", [0, 0, 0], [0.27, 0.2, 0.015], 0.048, 0.045);
    b.add("post", "wood", 0.27, 0.2, 0.08, 0.066, 0.14, 0.066, Math.PI / 2);
  } else {
    // The deck starts below the lip, with a separate counterweight running in the opposite direction.
    group.position.y = 0;
    for (let i = -3; i <= 3; i++)
      b.add(
        "box",
        "wood",
        0,
        0.015,
        i * 0.125,
        0.94,
        0.07,
        0.118,
        0,
        (i % 2) * 0.018,
        0,
        0xbab3a4,
      );
    for (const side of [-1, 1]) {
      b.add("box", "steel", side * 0.36, 0.063, 0, 0.043, 0.02, 0.9);
      for (const zz of [-0.32, 0.32])
        b.add("sphere", "copper", side * 0.36, 0.077, zz, 0.052, 0.022, 0.052);
    }
    const counter = new THREE.Group(),
      c = new Batch(geo, mats);
    c.add("box", "iron", 0, 0, 0, 0.235, 0.37, 0.2);
    c.add("box", "gear", 0, 0.11, 0, 0.25, 0.045, 0.223);
    c.add("box", "gear", 0, -0.1, 0, 0.25, 0.045, 0.223);
    c.finish(counter);
    counter.position.set(-0.66, 1.34, -0.25);
    group.add(counter);
    group.userData.counter = counter;
  }
  b.finish(group);
  group.userData.progress = dev.active ? 1 : 0;
  return group;
}

function tracks(b, path) {
  if (path.length < 2) return;
  const controls = path.map(([x, z]) => new THREE.Vector3(x, 0.058, z));
  const curve = new THREE.CatmullRomCurve3(controls, false, "centripetal");
  const length = curve.getLength(),
    segments = Math.ceil(length / 0.31);
  let old = null;
  for (let i = 0; i <= segments; i++) {
    const f = i / segments,
      p = curve.getPointAt(f),
      tangent = curve.getTangentAt(f),
      n = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    const rails = [
      p.clone().addScaledVector(n, -0.205),
      p.clone().addScaledVector(n, 0.205),
    ];
    if (old)
      for (let j = 0; j < 2; j++) {
        b.beam("iron", old[j].toArray(), rails[j].toArray(), 0.038, 0.044);
      }
    old = rails;
  }
  const count = Math.max(1, Math.ceil(length / 0.47));
  for (let i = 0; i <= count; i++) {
    const f = i / count,
      p = curve.getPointAt(f),
      t = curve.getTangentAt(f),
      n = new THREE.Vector3(t.z, 0, -t.x).normalize();
    const foot = [p.x, 0.02, p.z];
    b.beam(
      "wood",
      [foot[0] - n.x * 0.32, 0.02, foot[2] - n.z * 0.32],
      [foot[0] + n.x * 0.32, 0.02, foot[2] + n.z * 0.32],
      0.078,
      0.035,
      "box",
      0x9f9c97,
    );
    if (i % 3 === 0)
      for (const s of [-1, 1])
        b.add(
          "sphere",
          "steel",
          p.x + n.x * 0.235 * s,
          0.049,
          p.z + n.z * 0.235 * s,
          0.038,
          0.021,
          0.038,
        );
  }
}

function drawBrace(b, x, z, dx, dz, height, hook) {
  // Upright with a short lintel which cantilevers into the mine. This keeps routes open to the camera.
  const a = Math.atan2(-dx, -dz);
  b.group(x, 0, z, a, () => {
    b.beam("wood", [-0.031, 0, 0], [0.015, height, -0.018], 0.165, 0.2);
    b.add("box", "iron", 0, 0.2, 0, 0.18, 0.168, 0.212);
    b.add("box", "wood", 0, height, 0.15, 0.205, 0.189, 0.65);
    b.beam(
      "wood",
      [0, height - 0.53, 0],
      [0, height - 0.02, 0.38],
      0.101,
      0.113,
    );
    b.add("box", "iron", 0, height - 0.16, 0, 0.185, 0.084, 0.209);
    for (const yy of [0.17, height - 0.16])
      b.add("sphere", "steel", 0, yy, 0.112, 0.043, 0.041, 0.031);
    if (hook) {
      b.add("link", "iron", 0, height - 0.12, 0.33, 0.06, 0.095, 0.07);
      b.add(
        "link",
        "iron",
        0,
        height - 0.185,
        0.33,
        0.06,
        0.095,
        0.07,
        0,
        Math.PI / 2,
      );
      lantern(b, 0, height - 0.565, 0.33);
    }
  });
  return { x: x - dx * 0.33, y: height - 0.415, z: z - dz * 0.33 };
}

export function buildTerrain(scene, run, geometries, materials, glow) {
  const { tiles } = run,
    h = tiles.length,
    w = tiles[0].length;
  // Terrain decoration is independent of loot/combat RNG and of a resumed hero's present location.
  const rng = seeded(String(run.seed) + "|mine"),
    root = new THREE.Group(),
    b = new Batch(geometries, materials);
  scene.add(root);
  const floor = floorMesh(
    tiles,
    materials.floor,
    rng,
    run.devices.find((d) => d.kind === "lift"),
  );
  root.add(floor);
  const walk = (x, z) => tiles[z]?.[x] === ".";
  const start = run.spawn ?? run.start ?? run.rooms?.[0]?.center ?? run.player;
  const lanterns = [],
    braceList = [],
    decos = [],
    devices = run.devices ?? [];
  const liftSite = devices.find((d) => d.kind === "lift");
  const toLift = trackPath(tiles, start, liftSite);
  const trackSet = new Set(toLift.map(([x, z]) => x + "," + z));
  tracks(b, toLift);
  // Small steel-flecked stone formations reveal the walls even where a camera-facing wall is cut away.
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      if (walk(x, z)) {
        const spot = rng();
        if (
          spot < 0.105 &&
          !trackSet.has(x + "," + z) &&
          !devices.some((d) => d.x === x && d.y === z)
        ) {
          const size = 0.25 + rng() * 0.67;
          b.add(
            "stone" + Math.floor(rng() * 6),
            "puddle",
            x + (rng() - 0.5) * 0.21,
            0.008,
            z + (rng() - 0.5) * 0.22,
            size * 1.14,
            0.015,
            size * 0.73,
            0,
            rng() * TAU,
          );
          for (let n = 0; n < 2; n++)
            b.add(
              "stone" + Math.floor(rng() * 6),
              "coarse",
              x + (rng() - 0.5) * size,
              0.027,
              z + (rng() - 0.5) * size,
              0.07,
              0.033,
              0.09,
              0,
              rng() * TAU,
            );
        }
        continue;
      }
      const card = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ].filter(([dx, dz]) => walk(x + dx, z + dz));
      if (!card.length) {
        const diag = [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].some(([dx, dz]) => walk(x + dx, z + dz));
        if (diag) {
          const tall = walk(x + 1, z + 1) ? 1.3 : 0.47;
          b.add(
            "stone" + Math.floor(rng() * 6),
            "rock",
            x,
            tall * 0.45 - 0.12,
            z,
            1.4,
            tall * 1.13,
            1.41,
            0,
            rng() * TAU,
            0,
            stoneColors[Math.floor(rng() * 6)],
          );
        }
        continue;
      }
      const front = card.some(([dx, dz]) => dx + dz < 0),
        back = card.some(([dx, dz]) => dx + dz > 0);
      const factor = front ? 0.26 + rng() * 0.19 : 1.07 + rng() * 0.54;
      const height = back && !front ? factor : Math.min(0.49, factor);
      const tilt = rng() * TAU;
      b.add(
        "stone" + Math.floor(rng() * 6),
        "rock",
        x,
        height * 0.39 - 0.1,
        z,
        1.47,
        height * 1.4 + 0.19,
        1.42,
        0.04,
        tilt,
        0.05,
        stoneColors[Math.floor(rng() * 6)],
      );
      for (const [dx, dz] of card) {
        // Lower talus along the base transitions broken rock into the walkable floor.
        for (let k = 0; k < 3; k++) {
          const offset = (rng() - 0.5) * 0.87,
            d = 0.43 + rng() * 0.27;
          const px = x + dx * d + dz * offset,
            pz = z + dz * d - dx * offset,
            s = 0.13 + rng() * 0.29;
          b.add(
            "stone" + Math.floor(rng() * 6),
            "rock",
            px,
            s * 0.18,
            pz,
            s * 1.32,
            s * (0.46 + rng() * 0.36),
            s,
            0,
            rng() * TAU,
            0,
            stoneColors[Math.floor(rng() * 6)],
          );
        }
        const d = 0.45 + rng() * 0.09,
          px = x + dx * d,
          pz = z + dz * d;
        if (dx + dz > 0 && back && rng() < 0.3) {
          braceList.push({
            x: px + dx * 0.075,
            z: pz + dz * 0.075,
            dx: -dx,
            dz: -dz,
            priority: rng(),
          });
        } else if (dx + dz > 0 && rng() < 0.12) {
          const pieces = 2 + Math.floor(rng() * 4);
          for (let j = 0; j < pieces; j++) {
            const size = 0.09 + rng() * 0.24;
            b.add(
              "gem",
              "mineral",
              px + (rng() - 0.5) * 0.4,
              0.08 + size * 0.4,
              pz + (rng() - 0.5) * 0.4,
              size * 0.34,
              size,
              size * 0.36,
              (rng() - 0.5) * 0.7,
              rng() * TAU,
              (rng() - 0.5) * 0.7,
            );
          }
        }
        if (dx + dz > 0 && rng() < 0.077)
          decos.push([px + dx * 0.22, pz + dz * 0.22, dx, dz]);
      }
      if (!front && rng() < 0.55) {
        const [dx, dz] = card[0],
          ox = x - dx * 0.57,
          oz = z - dz * 0.57;
        const hh = height * (1.22 + rng() * 0.42);
        b.add(
          "stone" + Math.floor(rng() * 6),
          "rock",
          ox,
          hh * 0.32 - 0.03,
          oz,
          1.28 + rng() * 0.38,
          hh * 1.31,
          1.19 + rng() * 0.32,
          0.09,
          rng() * TAU,
          0.03,
          stoneColors[Math.floor(rng() * 6)],
        );
      }
    }
  const nearSpawn = (o) => Math.hypot(o.x - start.x, o.z - start.y);
  braceList.sort((a, b) => nearSpawn(a) - nearSpawn(b));
  const built = [];
  for (const node of braceList) {
    if (built.some((o) => Math.hypot(o.x - node.x, o.z - node.z) < 1.68))
      continue;
    const hangingLamp = lanterns.every(
      (l) => Math.hypot(l.x - node.x, l.z - node.z) > 3.65,
    );
    const pos = drawBrace(
      b,
      node.x,
      node.z,
      node.dx,
      node.dz,
      1.4 + rng() * 0.34,
      hangingLamp,
    );
    built.push(node);
    if (hangingLamp) lanterns.push({ ...pos, phase: rng() * 6 });
  }
  if (!lanterns.length || lanterns.every((l) => nearSpawn(l) > 3.1)) {
    const pos = { x: start.x - 0.48, y: 0.25, z: start.y - 0.44 };
    lantern(b, pos.x, 0.085, pos.z);
    lanterns.push({ ...pos, phase: 0.3 });
    b.add("stone2", "rock", pos.x, 0.04, pos.z, 0.36, 0.16, 0.34);
  }
  for (const [px, pz] of decos) {
    if (
      built.some((o) => Math.hypot(o.x - px, o.z - pz) < 0.78) ||
      devices.some((d) => Math.hypot(d.x - px, d.y - pz) < 0.85)
    )
      continue;
    storageCrate(b, px, pz, rng() * 0.4, 0.82 + rng() * 0.35);
    if (rng() < 0.35) storageCrate(b, px + 0.3, pz + 0.03, rng() * 0.5, 0.65);
  }
  // The abandoned ore wagon always gives the arrival chamber a human scale.
  const room = run.rooms?.find(
    (r) =>
      start.x >= r.x &&
      start.x < r.x + r.w &&
      start.y >= r.y &&
      start.y < r.y + r.h,
  );
  if (room) {
    const at = { x: room.x + Math.min(1.6, room.w * 0.3), z: room.y - 0.1 };
    oreCart(b, at.x, at.z, Math.PI / 2 + 0.06);
    storageCrate(b, at.x + 0.81, at.z + 0.02, 0.1, 0.85);
    b.beam(
      "wood",
      [at.x - 1.23, 0.25, at.z - 0.1],
      [at.x - 0.63, 0.04, at.z + 0.2],
      0.1,
      0.047,
    );
  }
  // Horizontal plates, iron conduit and old hanging cables join compatible timber uprights.
  for (const post of built) {
    const peer = built
      .filter(
        (o) =>
          o !== post &&
          o.dx === post.dx &&
          o.dz === post.dz &&
          Math.abs((o.x - post.x) * post.dx + (o.z - post.z) * post.dz) < 0.3 &&
          (post.dx === 0 ? o.x > post.x : o.z > post.z),
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - post.x, a.z - post.z) -
          Math.hypot(b.x - post.x, b.z - post.z),
      )[0];
    if (!peer) continue;
    const d = Math.hypot(peer.x - post.x, peer.z - post.z);
    if (d > 3.45) continue;
    b.beam("wood", [post.x, 1.43, post.z], [peer.x, 1.43, peer.z], 0.12, 0.13);
    if (rng() < 0.56) {
      const ox = -post.dx * 0.11,
        oz = -post.dz * 0.11;
      b.beam(
        "iron",
        [post.x + ox, 0.41, post.z + oz],
        [peer.x + ox, 0.41, peer.z + oz],
        0.059,
        0.057,
        "post",
      );
      b.beam(
        "iron",
        [post.x + ox, 0.35, post.z + oz],
        [peer.x + ox, 0.35, peer.z + oz],
        0.038,
        0.036,
        "post",
      );
    }
    const segments = 6;
    let previous = [post.x, 1.35, post.z];
    for (let i = 1; i <= segments; i++) {
      const f = i / segments,
        pt = [
          post.x + (peer.x - post.x) * f,
          1.35 - Math.sin(Math.PI * f) * 0.25,
          post.z + (peer.z - post.z) * f,
        ];
      b.beam("rope", previous, pt, 0.021, 0.021, "post");
      previous = pt;
    }
  }
  const deviceGlows = [];
  for (const dev of devices) {
    const angle = dev.kind === "lift" ? 0 : 0.12;
    if (dev.kind === "lift") lift(b, dev.x, dev.y, angle);
    else if (dev.kind === "winch") winch(b, dev.x, dev.y, angle);
    else if (dev.kind === "chest") coffer(b, dev.x, dev.y, angle);
    const mark = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: dev.kind === "chest" ? 0xf7c875 : 0x7cded7,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    mark.position.set(
      dev.x,
      dev.kind === "lift" ? 1.45 : dev.kind === "winch" ? 0.77 : 0.43,
      dev.y + 0.08,
    );
    mark.scale.setScalar(0.47);
    const part = movingPart(dev, geometries, materials);
    root.add(mark, part);
    deviceGlows.push({
      id: dev.id,
      kind: dev.kind,
      mark,
      part,
      active: !!dev.active,
    });
  }
  b.finish(root);
  const lampHalos = [];
  const floorGlowMat = new THREE.MeshBasicMaterial({
    map: glow,
    blending: THREE.AdditiveBlending,
    color: 0xff9848,
    opacity: 0.22,
    depthWrite: false,
    transparent: true,
  });
  const plane = new THREE.PlaneGeometry(1, 1);
  const glowPool = new THREE.InstancedMesh(
    plane,
    floorGlowMat,
    lanterns.length,
  );
  const tmp = new THREE.Object3D();
  tmp.rotation.x = -Math.PI / 2;
  lanterns.forEach((l, i) => {
    tmp.position.set(l.x, 0.016, l.z);
    tmp.scale.set(2.7, 2.7, 1);
    tmp.updateMatrix();
    glowPool.setMatrixAt(i, tmp.matrix);
  });
  glowPool.renderOrder = 1;
  root.add(glowPool);
  for (const l of lanterns) {
    const mat = new THREE.SpriteMaterial({
      map: glow,
      color: 0xff9430,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const s = new THREE.Sprite(mat);
    s.position.set(l.x, l.y, l.z);
    s.scale.setScalar(0.85);
    root.add(s);
    lampHalos.push(s);
  }
  // Fine suspended dust catches light falling from old ventilation shafts.
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { phase: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 rayUV;
      void main() {rayUV=uv;vec3 p=position;p.x+=p.y*.35;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float phase;varying vec2 rayUV;
      void main(){float x=rayUV.x-.5, y=rayUV.y;
        float halo=exp(-x*x*(8.+y*24.))*smoothstep(0.,.35,y)*(1.-smoothstep(.68,1.,y));
        float streak=.75+.25*sin(rayUV.x*16.+.6*sin(phase*.19));
        gl_FragColor=vec4(.48,.65,.69,halo*streak*.082);}`,
  });
  const shaftPlane = new THREE.PlaneGeometry(1, 1),
    shafts = [];
  for (const room of run.rooms ?? []) {
    if (room.w < 4 || room.h < 4 || rng() < 0.22) continue;
    const m = new THREE.Mesh(shaftPlane, shaftMat);
    m.position.set(room.cx - 0.8, 1.57, room.cy - 0.66);
    m.rotation.y = Math.PI / 4;
    m.scale.set(1.9, 3.45, 1);
    m.renderOrder = 2;
    root.add(m);
    shafts.push(m);
  }
  function sync(state) {
    const known = new Set(state.run.explored ?? []);
    const surveyed = (x, z) =>
      !known.size || known.has(Math.round(x) + "," + Math.round(z));
    for (let i = 0; i < lampHalos.length; i++) {
      const l = lanterns[i],
        seen = surveyed(l.x, l.z);
      lampHalos[i].visible = seen;
      glowPool.setColorAt(i, new THREE.Color(seen ? 0xffffff : 0x000000));
    }
    if (glowPool.instanceColor) glowPool.instanceColor.needsUpdate = true;
    for (const m of shafts) m.visible = surveyed(m.position.x, m.position.z);
    for (const rec of deviceGlows) {
      const { id, mark } = rec;
      const d = state.run.devices.find((o) => o.id === id);
      if (!d) continue;
      mark.visible =
        (!known.size || known.has(d.x + "," + d.y)) &&
        !(d.kind === "chest" && d.active);
      rec.active = !!d.active;
      mark.material.color.set(
        d.active ? 0xffc377 : d.kind === "chest" ? 0xf9cb7b : 0x7bd9d4,
      );
    }
  }
  function animate(t, dt) {
    shaftMat.uniforms.phase.value = t;
    for (const { part, kind, active } of deviceGlows) {
      const a = active ? 1 : 0,
        v =
          part.userData.progress +
          (a - part.userData.progress) *
            (1 - Math.exp(-dt * (kind === "lift" ? 2.6 : 5)));
      part.userData.progress = v;
      if (kind === "chest") part.rotation.x = -v * 1.43;
      if (kind === "winch") part.rotation.z = v * Math.PI * 1.48;
      if (kind === "lift") {
        part.position.y = -0.68 + v * 0.73;
        part.userData.counter.position.y = 1.88 - v * 1.41;
      }
    }
    for (let i = 0; i < lampHalos.length; i++)
      lampHalos[i].material.opacity =
        0.48 +
        Math.sin(t * 3.5 + lanterns[i].phase) * 0.04 +
        Math.sin(t * 7 + lanterns[i].phase) * 0.025;
    for (const { mark } of deviceGlows)
      mark.scale.setScalar(0.43 + Math.sin(t * 2.4) * 0.045);
  }
  return {
    root,
    lanterns,
    sync,
    animate,
    dispose() {
      root.removeFromParent();
      floor.geometry.dispose();
      floorGlowMat.dispose();
      plane.dispose();
      shaftMat.dispose();
      shaftPlane.dispose();
      root.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
      for (const o of lampHalos) o.material.dispose();
      for (const { mark } of deviceGlows) mark.material.dispose();
    },
  };
}
