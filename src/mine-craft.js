import * as THREE from "three";
import cragLarge from "./materials/crag-large.json";
import cragTalus from "./materials/crag-talus.json";

function unpack(text, Type) {
  const data = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Type(data.buffer);
}

function scannedGeometry(asset) {
  const packed = unpack(asset.vertices, Int16Array);
  const positions = [],
    normals = [],
    uv = [];
  for (let i = 0; i < packed.length; i += 8) {
    for (let axis = 0; axis < 3; axis++) {
      positions.push(packed[i + axis] / 65534);
      normals.push(packed[i + axis + 3] / 32767);
    }
    uv.push(packed[i + 6] / 32767, packed[i + 7] / 32767);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(
    new THREE.BufferAttribute(unpack(asset.indices, Uint16Array), 1),
  );
  geo.computeBoundingSphere();
  return geo;
}

function hewnBeam(variation) {
  const vertices = [],
    tex = [];
  // Narrow bevels catch lantern light on the adze-cut corners.
  const outline = [
    [-0.45, -0.5],
    [0.43, -0.5],
    [0.5, -0.43],
    [0.5, 0.465],
    [0.45, 0.5],
    [-0.43, 0.5],
    [-0.5, 0.42],
    [-0.5, -0.44],
  ];
  const rings = [-0.5, -0.18, 0.22, 0.5].map((y, j) =>
    outline.map(([x, z], k) => {
      const cut = Math.sin(variation * 14 + k * 11 + j * 27) * 0.011;
      return [x + (x < 0 ? -cut : cut), y, z + (z < 0 ? cut : -cut)];
    }),
  );
  const tri = (a, b, c, ua, ub, uc) => {
    vertices.push(...a, ...b, ...c);
    tex.push(...ua, ...ub, ...uc);
  };
  for (let k = 0; k < 8; k++) {
    const kn = (k + 1) % 8;
    const u = 0.061 + ((k + 2 * variation) % 7) * 0.123,
      u2 = u + (k % 2 === 0 ? 0.069 : 0.01);
    for (let j = 0; j < 3; j++) {
      const a = rings[j][k],
        b = rings[j + 1][k],
        c = rings[j][kn],
        d = rings[j + 1][kn];
      const v1 = a[1] + 0.5 + variation * 0.11,
        v2 = b[1] + 0.5 + variation * 0.11;
      tri(a, b, c, [u, v1], [u, v2], [u2, v1]);
      tri(c, b, d, [u2, v1], [u, v2], [u2, v2]);
    }
    for (const side of [0, 3]) {
      const a = rings[side][k],
        b = rings[side][kn],
        mid = [0, rings[side][k][1], 0];
      const top = side === 3,
        one = top ? b : a,
        two = top ? a : b;
      tri(
        one,
        two,
        mid,
        [0.35 + one[0] * 0.065, 0.4 + one[2] * 0.07],
        [0.35 + two[0] * 0.065, 0.4 + two[2] * 0.07],
        [0.35, 0.4],
      );
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
  g.computeVertexNormals();
  return g;
}

function carvedSlab() {
  const rim = [
    [-0.44, -0.5],
    [0.4, -0.5],
    [0.48, -0.14],
    [0.42, 0.3],
    [0.22, 0.48],
    [-0.27, 0.5],
    [-0.44, 0.35],
    [-0.49, -0.21],
  ];
  const front = rim.map(([x, y]) => [x * 0.86, y * 0.93, 0.5]),
    shoulder = rim.map(([x, y]) => [x, y, 0.31]),
    rear = rim.map(([x, y]) => [x * 0.96, y * 0.97, -0.49]);
  const pos = [],
    uv = [];
  function tri(a, b, c) {
    pos.push(...a, ...b, ...c);
    for (const p of [a, b, c]) uv.push(0.5 + p[0] * 0.65, 0.5 + p[1]);
  }
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    tri([0, 0, 0.5], front[i], front[j]);
    tri([0, 0, -0.49], rear[j], rear[i]);
    tri(front[i], shoulder[i], shoulder[j]);
    tri(front[i], shoulder[j], front[j]);
    tri(shoulder[i], rear[i], rear[j]);
    tri(shoulder[i], rear[j], shoulder[j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function waterFilm() {
  const n = 38,
    pos = [],
    uv = [],
    colors = [],
    index = [];
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      const rim =
        0.47 +
        0.048 * Math.cos(a * 3 + 0.2) +
        0.035 * Math.sin(a * 7 - 0.8) +
        0.018 * Math.sin(a * 12);
      const radius = [0.01, 0.84, 1][r] * rim;
      pos.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      uv.push(0.5 + Math.cos(a) * radius, 0.5 + Math.sin(a) * radius);
      colors.push(1, 1, 1, r === 2 ? 0 : 0.9);
      if (r > 0) {
        const k = (r - 1) * n + i,
          j = (r - 1) * n + ((i + 1) % n);
        index.push(k, j, k + n, j, j + n, k + n);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function craftGeometry() {
  return {
    inscription: carvedSlab(),
    film: waterFilm(),
    crag: scannedGeometry(cragLarge),
    talus: scannedGeometry(cragTalus),
    hewn0: hewnBeam(0),
    hewn1: hewnBeam(1),
    hewn2: hewnBeam(2),
    rivet: new THREE.SphereGeometry(0.5, 8, 5),
    cap: new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    bulb: new THREE.LatheGeometry(
      [
        [-0.5, 0.18],
        [-0.4, 0.34],
        [-0.22, 0.48],
        [0.15, 0.5],
        [0.34, 0.37],
        [0.48, 0.26],
      ].map(([y, x]) => new THREE.Vector2(x, y)),
      10,
    ),
    barrel: new THREE.LatheGeometry(
      [
        [-0.5, 0.39],
        [-0.43, 0.42],
        [-0.12, 0.49],
        [0.1, 0.5],
        [0.42, 0.43],
        [0.5, 0.39],
      ].map(([y, x]) => new THREE.Vector2(x, y)),
      18,
    ),
    plinth: new THREE.CylinderGeometry(0.47, 0.5, 1, 6),
  };
}

export function packingBarrel(b, x, z, scale, rotation = 0) {
  b.group(x, 0.01, z, rotation, () => {
    const w = 0.5 * scale,
      h = 0.67 * scale;
    b.add("barrel", "staves", 0, h * 0.5, 0, w, h, w);
    for (const [t, diameter] of [
      [0.065, 0.833],
      [0.26, 0.948],
      [0.74, 0.945],
      [0.94, 0.831],
    ]) {
      b.add(
        "drum",
        "iron",
        0,
        h * t,
        0,
        w * diameter,
        0.032 * scale,
        w * diameter,
      );
      b.add(
        "rivet",
        "steel",
        w * diameter * 0.34,
        h * t,
        w * diameter * 0.37,
        0.023 * scale,
        0.021 * scale,
        0.025 * scale,
      );
    }
    b.add("drum", "wood", 0, h * 0.99, 0, w * 0.76, 0.018 * scale, w * 0.76);
    b.add(
      "drum",
      "dark",
      w * 0.17,
      h * 1.008,
      0,
      0.055 * scale,
      0.012 * scale,
      0.055 * scale,
    );
  });
}

export function supplyCluster(b, x, z, rng, makeCrate) {
  const a = (rng() - 0.5) * 0.56,
    scale = 0.9 + rng() * 0.16;
  makeCrate(b, x, z, a, 1.065 * scale);
  if (rng() < 0.58)
    b.group(0, 0.42 * scale, 0, 0, () =>
      makeCrate(b, x - 0.032, z + 0.012, a + 0.09, 0.83 * scale),
    );
  packingBarrel(b, x + 0.48, z - 0.12, scale, (rng() - 0.5) * 0.6);
  if (rng() < 0.6) packingBarrel(b, x + 0.79, z - 0.36, scale * 0.78, rng());
  // Coil a miner's spare rope over the corner of the lower crate.
  for (let i = 0; i < 4; i++)
    b.add(
      "ring",
      "rope",
      x - 0.35,
      0.023 + i * 0.018,
      z + 0.12,
      0.32 - i * 0.011,
      0.27 - i * 0.012,
      0.27,
      Math.PI / 2,
      0.1,
    );
  b.beam("wood", [x - 0.2, 0.02, z - 0.17], [x - 0.39, 0.66, z - 0.3], 0.032);
  b.beam(
    "iron",
    [x - 0.51, 0.6, z - 0.3],
    [x - 0.27, 0.71, z - 0.31],
    0.034,
    0.045,
  );
}

export function mushroomShelf(b, x, y, z, faceX, faceZ, scale, rng) {
  // Pale, layered polypore shelves grow out of damp fractures.
  const a = Math.atan2(faceX, faceZ);
  b.group(x, y, z, a, () => {
    for (let i = 0; i < 3; i++) {
      const s = scale * (0.67 + rng() * 0.56),
        xx = (rng() - 0.5) * 0.27;
      b.add(
        "cap",
        "fungus",
        xx,
        i * 0.072,
        0.02 + rng() * 0.07,
        s * 0.63,
        s * 0.14,
        s * 0.48,
        0.09,
        rng() * 0.3,
        0,
        i % 2 ? 0xb2a289 : 0xd1c1a5,
      );
    }
  });
}

export function waystone(b, x, z, angle) {
  b.group(x, 0, z, angle, () => {
    b.add(
      "inscription",
      "rock",
      0,
      0.44,
      0,
      0.5,
      0.99,
      0.195,
      0,
      0,
      0,
      0xa6afa9,
    );
    const paths = [
      [
        [-0.12, 0.3],
        [0.1, 0.64],
      ],
      [
        [-0.1, 0.62],
        [0.1, 0.35],
      ],
      [
        [-0.1, 0.62],
        [0.02, 0.72],
      ],
      [
        [0.02, 0.72],
        [0.12, 0.61],
      ],
      [
        [0.1, 0.35],
        [0.01, 0.22],
      ],
      [
        [0.01, 0.22],
        [-0.12, 0.3],
      ],
    ];
    for (const [[x1, y1], [x2, y2]] of paths)
      b.beam(
        "brass",
        [x1, y1, 0.1],
        [x2, y2, 0.1],
        0.01,
        0.006,
        "box",
        0xaaa590,
      );
  });
}

// A thin seep runs down a handful of damp wall seams. Animation has no effect on turn state.
export function mineSeeps(root, rooms, rng, batch) {
  const sites = [];
  for (const room of rooms ?? []) {
    if (room.w < 5 || rng() < 0.28) continue;
    const x = room.x + 0.35 + rng() * 0.75,
      z = room.y + 0.19 + rng() * 0.13;
    sites.push({
      x,
      z,
      height: 1.32 + rng() * 0.62,
      phase: rng() * 3.5,
      seen: false,
      period: 1.72 + rng() * 1.8,
    });
    batch.add(
      "film",
      "puddle",
      x,
      0.018,
      z,
      0.76 + rng() * 0.3,
      0.01,
      0.43 + rng() * 0.3,
      0,
      rng() * Math.PI,
    );
  }
  const dropMat = new THREE.MeshBasicMaterial({
    color: 0x9eb4b4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0x829391,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const dropGeo = new THREE.IcosahedronGeometry(0.5, 0),
    rippleGeo = new THREE.RingGeometry(0.448, 0.47, 22);
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, sites.length),
    ripples = new THREE.InstancedMesh(rippleGeo, rippleMat, sites.length);
  root.add(drops, ripples);
  drops.frustumCulled = ripples.frustumCulled = false;
  const sprite = new THREE.Object3D();
  return {
    sync(run, known) {
      for (const s of sites)
        s.seen =
          (!known.size || known.has(Math.round(s.x) + "," + Math.round(s.z))) &&
          Math.hypot(s.x - run.player.x, s.z - run.player.y) < 8.0;
    },
    animate(time) {
      for (let i = 0; i < sites.length; i++) {
        const s = sites[i],
          age = (time + s.phase) % s.period,
          fall = 0.49;
        sprite.rotation.set(0, 0, 0);
        sprite.position.set(
          s.x,
          s.height * (1 - (Math.min(age, fall) / fall) ** 2) + 0.022,
          s.z,
        );
        const falling = s.seen && age < fall;
        sprite.scale.set(
          falling ? 0.014 : 0,
          falling ? 0.024 + age * 0.13 : 0,
          falling ? 0.014 : 0,
        );
        sprite.updateMatrix();
        drops.setMatrixAt(i, sprite.matrix);
        const age2 = age - fall,
          pulse = s.seen && age2 >= 0 && age2 < 0.48 ? 0.04 + 0.49 * age2 : 0;
        sprite.rotation.x = -Math.PI / 2;
        sprite.position.set(s.x, 0.023, s.z);
        sprite.scale.setScalar(pulse);
        sprite.updateMatrix();
        ripples.setMatrixAt(i, sprite.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
      ripples.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      dropGeo.dispose();
      rippleGeo.dispose();
      dropMat.dispose();
      rippleMat.dispose();
    },
  };
}
