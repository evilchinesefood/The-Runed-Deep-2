import * as THREE from "three";
import { createRockCutaway } from "./mine-cutaway.js";
import { seeded } from "./mine-materials.js";
import {
  craftGeometry,
  packingBarrel,
  supplyCluster,
  mushroomShelf,
  waystone,
  mineSeeps,
} from "./mine-craft.js";

const TAU = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const stoneColors = [
  0xe0e6e2, 0xc5cfcc, 0xe0d9ca, 0xc8d7db, 0xbccdc8, 0xd5d4be,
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
    ...craftGeometry(),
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
const rotationX = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(1, 0, 0),
  Math.PI / 2,
);
const rotationZ = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 0, 1),
  Math.PI / 2,
);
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
    let q = rx?.isQuaternion
      ? rx.clone()
      : new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ"));
    if (shape.startsWith("stone") && mat === "rock") {
      const large = Math.max(sx, sy, sz);
      shape = large > 0.84 ? "crag" : large > 0.19 ? "talus" : shape;
      mat = large > 0.19 ? "crag" : "rock";
    }
    if (shape === "box" && mat === "wood") {
      shape = "hewn" + (Math.abs(Math.round(x * 269 + y * 149 + z * 73)) % 3);
      if (sx > sy && sx >= sz) {
        [sx, sy] = [sy, sx];
        q.multiply(rotationZ);
      } else if (sz > sy) {
        [sz, sy] = [sy, sz];
        q.multiply(rotationX);
      }
    }
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      q,
      new THREE.Vector3(sx, sy, sz),
    );
    if (this.frame) matrix.premultiply(this.frame);
    // Split the expensive scanned geology into spatial batches. Outside-camera chunks are culled.
    const chunk =
      shape === "crag" || shape === "talus"
        ? "|" +
          Math.floor(matrix.elements[12] / 7) +
          "," +
          Math.floor(matrix.elements[14] / 7)
        : "";
    const key = shape + "|" + mat + chunk;
    let pool = this.pools.get(key);
    if (!pool) {
      pool = { shape, mat, parts: [] };
      this.pools.set(key, pool);
    }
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
  finish(root, cutaway = null) {
    for (const { shape, mat, parts } of this.pools.values()) {
      const mesh = new THREE.InstancedMesh(
        this.geo[shape],
        this.mat[mat],
        parts.length,
      );
      parts.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new THREE.Color(tint));
        if (cutaway && mat === "crag") cutaway.register(mesh, matrix, i);
      });
      mesh.receiveShadow = true;
      mesh.castShadow = !["puddle", "pale", "amber", "black"].includes(mat);
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }
}
function trackPath(tiles, start, end, blocked) {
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
      if (
        !tiles[yn] ||
        tiles[yn][xn] !== "." ||
        prev[nk] !== -1 ||
        (blocked?.x === xn && blocked?.y === yn)
      )
        continue;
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
  const phase = rng() * Math.PI * 2;
  // Low relief remains below the input plane. UVs and heights agree across tile boundaries.
  const elevation = (x, z) =>
    -0.013 +
    0.016 * Math.sin(x * 1.6 + phase) * Math.cos(z * 1.8) +
    0.012 * Math.sin((x + z) * 3.1);
  for (let z = 0; z < tiles.length; z++)
    for (let x = 0; x < tiles[z].length; x++) {
      if (!f(x, z) || (x === liftSite?.x && z === liftSite?.y)) continue;
      const base = verts.length / 3,
        sub = 3;
      for (let j = 0; j <= sub; j++)
        for (let i = 0; i <= sub; i++) {
          const dx = i / sub - 0.5,
            dz = j / sub - 0.5,
            px = x + dx,
            pz = z + dz;
          const edgeX = !f(x + Math.sign(dx), z) ? Math.abs(dx) * 2 : 0;
          const edgeZ = !f(x, z + Math.sign(dz)) ? Math.abs(dz) * 2 : 0;
          const damp =
            0.92 +
            0.08 * Math.sin(px * 1.47 + pz * 0.81 + phase) * Math.cos(pz * 2.1);
          const ao = damp * (1 - 0.34 * Math.max(edgeX, edgeZ) ** 1.8);
          verts.push(px, elevation(px, pz), pz);
          colors.push(ao, ao, ao);
          tex.push(
            (px + 0.055 * Math.sin(pz * 2.1)) / 7.6,
            (pz + 0.073 * Math.cos(px * 1.4)) / 7.6,
          );
        }
      for (let j = 0; j < sub; j++)
        for (let i = 0; i < sub; i++) {
          const v = base + j * (sub + 1) + i;
          indices.push(v, v + sub + 1, v + sub + 2, v, v + sub + 2, v + 1);
        }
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
  const ring = (dy, w, depth, mat = "iron") =>
    b.add("drum", mat, x, y + dy, z, w, depth, w);
  ring(0.02, 0.22, 0.04);
  ring(0.052, 0.18, 0.047, "brass");
  b.add("bulb", "glass", x, y + 0.158, z, 0.159, 0.229, 0.159);
  b.add("bulb", "pale", x, y + 0.134, z, 0.066, 0.16, 0.067);
  ring(0.254, 0.19, 0.029);
  ring(0.281, 0.216, 0.021);
  b.add("cap", "iron", x, y + 0.285, z, 0.205, 0.111, 0.205);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6,
      c = Math.cos(a),
      d = Math.sin(a);
    b.beam(
      "iron",
      [x + c * 0.076, y + 0.055, z + d * 0.076],
      [x + c * 0.095, y + 0.22, z + d * 0.095],
      0.014,
      0.014,
      "post",
    );
    b.beam(
      "iron",
      [x + c * 0.095, y + 0.22, z + d * 0.095],
      [x + c * 0.063, y + 0.287, z + d * 0.063],
      0.012,
      0.013,
      "post",
    );
  }
  b.add("ring", "brass", x, y + 0.149, z, 0.184, 0.184, 0.15, Math.PI / 2);
  b.add("link", "iron", x, y + 0.372, z, 0.119, 0.133, 0.103);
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
  b.group(x, 0.008, z, ang, () => {
    b.add("box", "black", 0, -1.03, 0, 1.03, 0.04, 1.02);
    for (const side of [-1, 1]) {
      b.add("box", "rock", side * 0.5, -0.47, 0, 0.065, 1.05, 1.02);
      b.add("box", "rock", 0, -0.47, side * 0.5, 0.99, 1.05, 0.065);
      b.add("box", "iron", side * 0.48, 0.014, 0, 0.069, 0.035, 1.1);
      const bx = side * 0.91,
        tx = side * 0.735;
      b.beam("wood", [bx, 0.01, -0.61], [tx, 2.73, -0.61], 0.235, 0.267);
      b.beam("wood", [side * 0.99, 0.01, 0.4], [tx, 2.64, -0.57], 0.23, 0.23);
      b.beam("wood", [bx, 0.045, -0.63], [side * 0.98, 0.045, 0.45], 0.2, 0.14);
      b.beam(
        "wood",
        [side * 0.805, 1.81, -0.62],
        [side * 0.245, 2.55, -0.62],
        0.144,
        0.159,
      );
      for (const [h, offset, zz] of [
        [0.16, 0.983, 0.345],
        [0.78, 0.92, 0.115],
        [2.15, 0.78, -0.41],
      ]) {
        b.add("box", "iron", side * offset, h, zz, 0.263, 0.104, 0.246, 0.34);
        for (const q of [-0.066, 0.066])
          b.add(
            "rivet",
            "steel",
            side * offset + q,
            h,
            zz + 0.125,
            0.034,
            0.036,
            0.025,
          );
      }
    }
    b.add("box", "wood", 0, 2.69, -0.61, 1.97, 0.248, 0.267);
    b.add("box", "wood", 0, 2.46, -0.63, 1.69, 0.132, 0.19);
    for (const xx of [-0.76, -0.16, 0.16, 0.76]) {
      b.add("box", "iron", xx, 2.69, -0.61, 0.115, 0.268, 0.282);
      b.add("rivet", "steel", xx, 2.68, -0.457, 0.041, 0.043, 0.03);
    }
    b.add("drum", "gear", 0, 2.58, -0.44, 0.54, 0.18, 0.54, Math.PI / 2);
    b.add("ring", "steel", 0, 2.58, -0.329, 0.54, 0.54, 0.58);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 18; i++)
        b.add(
          "link",
          "iron",
          side * 0.18,
          2.52 - i * 0.121,
          -0.37,
          0.106,
          0.173,
          0.104,
          0,
          ((i % 2) * Math.PI) / 2,
        );
    }
    // Side-mounted toothed winding drum and cable, bolted to a separate wooden cradle.
    b.group(1.045, 0.015, -0.16, 0, () => {
      for (const xx of [-0.11, 0.4]) {
        b.add("box", "wood", xx, 0.32, 0, 0.102, 0.65, 0.115);
        b.add("box", "wood", xx, 0.05, 0.019, 0.15, 0.09, 0.54);
        b.beam("wood", [xx, 0.05, 0.22], [xx, 0.47, 0], 0.091);
      }
      b.add(
        "drum",
        "gear",
        0.145,
        0.61,
        0,
        0.37,
        0.63,
        0.37,
        0,
        0,
        Math.PI / 2,
      );
      for (let i = 0; i < 11; i++)
        b.add(
          "ring",
          "rope",
          -0.085 + i * 0.042,
          0.61,
          0,
          0.37,
          0.37,
          0.3,
          0,
          Math.PI / 2,
        );
      for (const end of [-0.12, 0.42])
        b.group(end, 0.61, 0, Math.PI / 2, () => {
          wheel(b, 0, 0, 0, 0.68);
          for (let j = 0; j < 18; j++) {
            const a = (j * TAU) / 18;
            b.add(
              "box",
              "gear",
              Math.cos(a) * 0.31,
              Math.sin(a) * 0.31,
              0,
              0.074,
              0.051,
              0.075,
              0,
              0,
              a,
            );
          }
        });
    });
    b.beam(
      "rope",
      [1.13, 0.8, -0.12],
      [0.02, 2.69, -0.46],
      0.037,
      0.037,
      "post",
    );
    b.beam("wood", [0.85, 1.89, -0.5], [1.08, 1.89, -0.14], 0.07);
    lantern(b, 1.035, 1.46, -0.18);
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
    // The working cage has three enclosed sides and a separate hinged, cross-braced gate.
    const carWidth = 0.93,
      depth = 0.81,
      railTop = 0.89;
    for (const side of [-1, 1]) {
      for (const zz of [-0.37, 0.36]) {
        b.add("box", "wood", side * 0.446, 0.49, zz, 0.085, 0.99, 0.095);
        b.add("box", "iron", side * 0.446, 0.17, zz, 0.096, 0.095, 0.107);
        b.add(
          "rivet",
          "steel",
          side * 0.446,
          0.17,
          zz + 0.054,
          0.03,
          0.03,
          0.02,
        );
      }
      for (let zz = -0.29; zz <= 0.3; zz += 0.127)
        b.add("box", "wood", side * 0.452, 0.424, zz, 0.04, 0.65, 0.119);
      for (const dy of [0.133, 0.73])
        b.add("box", "iron", side * 0.464, dy, 0, 0.046, 0.06, depth);
      b.beam(
        "wood",
        [side * 0.447, 0.15, -0.34],
        [side * 0.447, 0.72, 0.34],
        0.057,
        0.04,
      );
    }
    for (let i = -3; i <= 3; i++)
      b.add("box", "wood", i * 0.12, 0.395, -0.385, 0.112, 0.58, 0.042);
    b.add("box", "wood", 0, railTop, -0.37, carWidth, 0.073, 0.091);
    const gate = new THREE.Group(),
      gb = new Batch(geo, mats);
    gate.position.z = 0.39;
    for (let i = -3; i <= 3; i++)
      gb.add("box", "wood", i * 0.121, 0.394, 0, 0.117, 0.59, 0.041);
    for (const dy of [0.11, 0.73]) {
      gb.add("box", "iron", 0, dy, 0.025, carWidth, 0.091, 0.058);
      for (const xx of [-0.39, -0.2, 0, 0.2, 0.39])
        gb.add("rivet", "steel", xx, dy, 0.06, 0.029, 0.028, 0.018);
    }
    gb.beam("wood", [-0.41, 0.15, 0.037], [0.41, 0.683, 0.037], 0.062, 0.032);
    gb.beam("wood", [0.41, 0.15, 0.038], [-0.41, 0.683, 0.038], 0.061, 0.032);
    gb.finish(gate);
    group.add(gate);
    group.userData.gate = gate;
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

function railCentreline(path, tiles) {
  const floor = (x, z) => tiles[Math.round(z)]?.[Math.round(x)] === ".";
  function canLay(a, b) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz);
    if (length < 0.001) return true;
    const count = Math.ceil(length * 5);
    for (let i = 1; i <= count; i++) {
      const t = i / count,
        x = a[0] + dx * t,
        z = a[1] + dz * t;
      for (const d of [-0.24, 0.24])
        if (!floor(x + (dz / length) * d, z - (dx / length) * d)) return false;
    }
    return true;
  }
  const sparse = [path[0]];
  // Smooth the route over open rooms, then reserve a straight approach to the cage.
  const end = Math.max(0, path.length - 2);
  for (let i = 0; i < end; ) {
    let j = end;
    while (j > i + 1 && !canLay(path[i], path[j])) j--;
    sparse.push(path[j]);
    i = j;
  }
  if (path.length > 1) sparse.push(path.at(-1));
  const p = sparse.map(([x, z]) => new THREE.Vector3(x, 0.083, z)),
    curve = new THREE.CurvePath();
  let tip = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const incoming = p[i - 1].clone().sub(p[i]),
      outgoing = p[i + 1].clone().sub(p[i]);
    const span = Math.min(
      0.73,
      incoming.length() * 0.4,
      outgoing.length() * 0.4,
    );
    const before = p[i].clone().add(incoming.normalize().multiplyScalar(span)),
      after = p[i].clone().add(outgoing.normalize().multiplyScalar(span));
    if (tip.distanceTo(before) > 0.001)
      curve.add(new THREE.LineCurve3(tip, before));
    curve.add(new THREE.QuadraticBezierCurve3(before, p[i], after));
    tip = after;
  }
  if (tip.distanceTo(p.at(-1)) > 0.001)
    curve.add(new THREE.LineCurve3(tip, p.at(-1)));
  return curve;
}
function tracks(b, path, tiles) {
  if (path.length < 2) return [];
  const curve = railCentreline(path, tiles),
    length = curve.getLength(),
    segments = Math.ceil(length / 0.18);
  let old = null;
  for (let i = 0; i <= segments; i++) {
    const f = i / segments,
      p = curve.getPointAt(f),
      t = curve.getTangentAt(f),
      n = new THREE.Vector3(t.z, 0, -t.x).normalize();
    const rails = [
      p.clone().addScaledVector(n, -0.245),
      p.clone().addScaledVector(n, 0.245),
    ];
    if (old)
      for (let j = 0; j < 2; j++) {
        b.beam(
          "iron",
          [old[j].x, 0.061, old[j].z],
          [rails[j].x, 0.061, rails[j].z],
          0.065,
          0.052,
        );
        b.beam(
          "steel",
          old[j].toArray(),
          rails[j].toArray(),
          0.044,
          0.038,
          "box",
          0xa9a7a0,
        );
      }
    old = rails;
  }
  const count = Math.max(1, Math.ceil(length / 0.41));
  for (let i = 0; i <= count; i++) {
    const p = curve.getPointAt(i / count),
      t = curve.getTangentAt(i / count),
      n = new THREE.Vector3(t.z, 0, -t.x).normalize();
    b.add(
      "box",
      "wood",
      p.x,
      0.019,
      p.z,
      0.784 + Math.sin(i * 19) * 0.046,
      0.071,
      0.115,
      0,
      Math.atan2(-n.z, n.x) + 0.018 * Math.sin(i * 11),
      0,
      0xaba69b,
    );
    for (const side of [-1, 1]) {
      b.add(
        "rivet",
        "iron",
        p.x + n.x * 0.291 * side,
        0.064,
        p.z + n.z * 0.291 * side,
        0.038,
        0.027,
        0.04,
      );
    }
  }
  return curve.getSpacedPoints(Math.ceil(length / 0.3));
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
  const liftSite = run.devices.find((d) => d.kind === "lift");
  const liftRoom = run.rooms?.find(
    (r) =>
      liftSite.x >= r.x &&
      liftSite.x < r.x + r.w &&
      liftSite.y >= r.y &&
      liftSite.y < r.y + r.h,
  );
  // The lift sits against the room's rear wall. Its apron stays clear for the Warden's arrival.
  const well = liftRoom
    ? {
        x: Math.min(liftSite.x + 1, liftRoom.x + liftRoom.w - 2),
        y: Math.max(liftRoom.y + 1, liftSite.y - 2),
      }
    : { x: liftSite.x, y: liftSite.y };
  const liftPick = {
    x: well.x,
    z: well.y,
    width: 2.12,
    depth: 1.13,
    height: 2.82,
    deviceId: liftSite.id,
  };
  const floor = floorMesh(tiles, materials.floor, rng, well);
  root.add(floor);
  const walk = (x, z) => tiles[z]?.[x] === ".";
  const start = run.spawn ?? run.start ?? run.rooms?.[0]?.center ?? run.player;
  const lanterns = [],
    braceList = [],
    decos = [],
    devices = run.devices ?? [];
  const landing = walk(well.x, well.y + 1)
    ? { x: well.x, y: well.y + 1 }
    : well;
  const entryRoom = run.rooms?.find(
    (r) =>
      start.x >= r.x &&
      start.x < r.x + r.w &&
      start.y >= r.y &&
      start.y < r.y + r.h,
  );
  const loadingBay = entryRoom
    ? {
        x: entryRoom.x + Math.round(Math.min(1.6, entryRoom.w * 0.3)),
        y: entryRoom.y,
      }
    : start;
  const toLift = trackPath(
    tiles,
    loadingBay,
    landing,
    landing === well ? null : well,
  );
  if (landing !== well) toLift.push([well.x, well.y]);
  const trackSet = new Set(toLift.map(([x, z]) => x + "," + z));
  const railSpine = tracks(b, toLift, tiles);
  const onTrack = (x, z, pad = 0.57) =>
    railSpine.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < pad * pad);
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
            "film",
            "puddle",
            x + (rng() - 0.5) * 0.21,
            0.016,
            z + (rng() - 0.5) * 0.22,
            size * 1.84,
            0.015,
            size * 0.93,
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
        const diagonal = [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ].find(([dx, dz]) => walk(x + dx, z + dz));
        if (diagonal) {
          const rear = diagonal[0] + diagonal[1] > 0,
            tall = rear ? 2.42 + rng() * 0.88 : 0.4 + rng() * 0.46;
          b.add(
            "crag",
            "crag",
            x,
            tall * 0.37 - 0.12,
            z,
            1.72,
            tall * 1.33,
            1.65,
            (rng() - 0.5) * 0.32,
            rng() * TAU,
            (rng() - 0.5) * 0.28,
            stoneColors[Math.floor(rng() * 6)],
          );
        } else {
          // Tall rough ridges continue up behind the accessible mine. The foreground remains cut away.
          const behind =
            walk(x + 2, z) ||
            walk(x, z + 2) ||
            walk(x + 2, z + 1) ||
            walk(x + 1, z + 2);
          if (behind && !walk(x - 2, z) && !walk(x, z - 2)) {
            const tall = 2.5 + rng() * 1.15;
            b.add(
              "crag",
              "crag",
              x + (rng() - 0.5) * 0.24,
              tall * 0.42 - 0.13,
              z,
              2.06 + rng() * 0.74,
              tall,
              2.13 + rng() * 0.78,
              0.32 + rng() * 0.33,
              rng() * TAU,
              -0.2 + rng() * 0.19,
              stoneColors[Math.floor(rng() * 6)],
            );
          }
        }
        continue;
      }
      const front = card.some(([dx, dz]) => dx + dz < 0),
        back = card.some(([dx, dz]) => dx + dz > 0);
      const height = front ? 0.6 + rng() * 0.42 : 1.55 + rng() * 0.85;
      const [faceX, faceZ] = card[0];
      const jitter = 0.1 * (rng() - 0.5);
      b.add(
        "crag",
        "crag",
        x - faceX * 0.17 + jitter,
        height * 0.35 - 0.08,
        z - faceZ * 0.17 + jitter,
        1.89 + rng() * 0.45,
        height * 1.34 + 0.11,
        1.36 + rng() * 0.22,
        (rng() - 0.5) * 0.19,
        (faceX !== 0 ? Math.PI / 2 : 0) +
          0.22 * (rng() - 0.5) +
          (rng() < 0.5 ? Math.PI : 0),
        (rng() - 0.5) * 0.25,
        stoneColors[Math.floor(rng() * 6)],
      );
      if (!front && rng() < 0.63) {
        const layer = 0.31 + rng() * 0.47;
        b.add(
          "crag",
          "crag",
          x + faceX * 0.29 + faceZ * 0.17,
          layer * 0.35 - 0.025,
          z + faceZ * 0.29 - faceX * 0.17,
          1.13 + rng() * 0.54,
          layer,
          1.0 + rng() * 0.21,
          -0.06,
          (faceX ? Math.PI / 2 : 0) + 0.37,
          0.08,
          stoneColors[Math.floor(rng() * 6)],
        );
      }
      for (const [dx, dz] of card) {
        // Lower talus along the base transitions broken rock into the walkable floor.
        for (let k = 0; k < 8; k++) {
          const offset = (rng() - 0.5) * 0.87,
            d = 0.41 + rng() * 0.51;
          const px = x + dx * d + dz * offset,
            pz = z + dz * d - dx * offset,
            s = 0.042 + Math.pow(rng(), 1.5) * 0.35;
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
        if (rng() < 0.16 && dx + dz > 0)
          mushroomShelf(
            b,
            px + dx * 0.045,
            0.24 + rng() * 0.65,
            pz + dz * 0.045,
            dx,
            dz,
            0.17 + rng() * 0.21,
            rng,
          );
        if (dx + dz > 0 && back && rng() < 0.42) {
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
        if (dx + dz > 0 && rng() < 0.125)
          decos.push([px + dx * 0.22, pz + dz * 0.22, dx, dz]);
      }
      if (!front && rng() < 0.55) {
        const [dx, dz] = card[0],
          ox = x - dx * 0.57,
          oz = z - dz * 0.57;
        const hh = height * (1.03 + rng() * 0.28);
        b.add(
          "stone" + Math.floor(rng() * 6),
          "rock",
          ox,
          hh * 0.32 - 0.03,
          oz,
          1.78 + rng() * 0.48,
          hh * 1.12,
          1.66 + rng() * 0.39,
          0.27,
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
    if (
      Math.hypot(node.x - well.x, node.z - well.y) < 1.64 ||
      built.some((o) => Math.hypot(o.x - node.x, o.z - node.z) < 1.68)
    )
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
      1.65 + rng() * 0.33,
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
      onTrack(px, pz, 0.69) ||
      onTrack(px + 0.52, pz - 0.12, 0.6) ||
      Math.hypot(px - well.x, pz - well.y) < 1.85 ||
      built.some((o) => Math.hypot(o.x - px, o.z - pz) < 0.78) ||
      devices.some((d) => Math.hypot(d.x - px, d.y - pz) < 0.85)
    )
      continue;
    if (rng() < 0.46) supplyCluster(b, px, pz, rng, storageCrate);
    else if (rng() < 0.64) packingBarrel(b, px, pz, 0.89 + rng() * 0.25, rng());
    else waystone(b, px, pz, 0.2 + rng() * 0.5);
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
    const packingX = onTrack(at.x + 1.07, at.z, 0.59)
      ? at.x - 1.2
      : at.x + 0.83;
    if (!onTrack(packingX, at.z + 0.02, 0.51))
      supplyCluster(b, packingX, at.z + 0.03, rng, storageCrate);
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
    if (dev.kind === "lift") {
      lift(b, well.x, well.y, angle);
      lanterns.push({
        x: well.x + 1.035,
        y: 1.61,
        z: well.y - 0.18,
        phase: 1.15,
      });
      // A low signal pull identifies the actual interaction tile while leaving its center clear.
      b.group(dev.x - 0.34, 0, dev.y - 0.34, 0, () => {
        b.add("plinth", "rock", 0, 0.085, 0, 0.22, 0.18, 0.2);
        b.add("post", "iron", 0, 0.239, 0, 0.045, 0.35, 0.045);
        b.beam(
          "gear",
          [0, 0.383, 0],
          [-0.079, 0.493, 0.04],
          0.028,
          0.028,
          "post",
        );
        b.add("rivet", "brass", -0.084, 0.491, 0.043, 0.066, 0.046, 0.046);
      });
    } else if (dev.kind === "winch") winch(b, dev.x, dev.y, angle);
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
    const part = movingPart(
      dev.kind === "lift" ? { ...dev, x: well.x, y: well.y } : dev,
      geometries,
      materials,
    );
    root.add(mark, part);
    deviceGlows.push({
      id: dev.id,
      kind: dev.kind,
      mark,
      part,
      active: !!dev.active,
    });
  }
  const seeps = mineSeeps(root, run.rooms, rng, b);
  const cutaway = createRockCutaway();
  b.finish(root, cutaway);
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
    seeps.sync(state.run, known);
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
      mark.visible = (!known.size || known.has(d.x + "," + d.y)) && !d.active;
      rec.active = !!d.active;
      // Lower the cage gate when a nearby hero or monster would be hidden behind its planks.
      if (rec.part.userData.gate) {
        const actors = [
          state.run.player,
          ...state.run.enemies.filter((e) => e.hp > 0),
        ];
        rec.part.userData.gate.visible = !actors.some(
          (p) =>
            p.x >= well.x - 1 &&
            p.x <= well.x &&
            p.y >= well.y - 1 &&
            p.y <= well.y,
        );
      }
      mark.material.color.set(
        d.active ? 0xffc377 : d.kind === "chest" ? 0xf9cb7b : 0x7bd9d4,
      );
    }
  }
  function animate(t, dt) {
    cutaway.animate(dt);
    shaftMat.uniforms.phase.value = t;
    seeps.animate(t);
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
        part.position.y = -0.58 + v * 0.66;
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
    liftPick,
    setSightTargets: cutaway.setSightTargets,
    lanterns,
    sync,
    animate,
    dispose() {
      seeps.dispose();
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
