// Small articulated sculptures. Each joint batches its colored metal, cloth and light
// into a few meshes so a roomful of chainmail and buckles stays inexpensive.
import * as T from "three";

const P = {
  iron: "#566271",
  steel: "#a2acac",
  silver: "#dbd9c7",
  shadow: "#232b30",
  soot: "#393736",
  brass: "#bd8b48",
  gold: "#e0b86c",
  leather: "#65452f",
  hide: "#473225",
  wrap: "#88765e",
  cloak: "#6c2832",
  hem: "#47212a",
  tunic: "#514040",
  skin: "#ad7b62",
  beard: "#44352d",
  bone: "#baae91",
  boneLight: "#d9ceac",
  hollow: "#253734",
  teal: "#325756",
  indigo: "#394953",
  copper: "#92654c",
  rust: "#735144",
  timber: "#674e36",
  fire: "#ff9538",
  amber: "#ffd982",
  ice: "#78d5d2",
  green: "#9bd5ad",
  frost: "#aeeeff",
};

const sharedMaterials = {
  matte: new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.04,
    side: T.DoubleSide,
  }),
  metal: new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.48,
    side: T.DoubleSide,
  }),
  light: new T.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
    side: T.DoubleSide,
  }),
};
const cube = new T.BoxGeometry(1, 1, 1);
const spheres = new Map();
const cylinders = new Map();
const rings = new Map();
const scratch = new T.Vector3();
const up = new T.Vector3(0, 1, 0);
const identity = new T.Quaternion();

function sphere(sides) {
  if (!spheres.has(sides))
    spheres.set(
      sides,
      new T.SphereGeometry(1, sides, Math.max(4, Math.round(sides / 1.5))),
    );
  return spheres.get(sides);
}
function cylinder(tip, sides) {
  const key = tip + "/" + sides;
  if (!cylinders.has(key))
    cylinders.set(key, new T.CylinderGeometry(tip, 1, 1, sides));
  return cylinders.get(key);
}
function torus(radius, tube) {
  const key = radius + "/" + tube;
  if (!rings.has(key)) rings.set(key, new T.TorusGeometry(radius, tube, 5, 12));
  return rings.get(key);
}
function rotation(angles) {
  return new T.Quaternion().setFromEuler(new T.Euler(...angles));
}
function vec(p) {
  return new T.Vector3(...p);
}
function shape(points, depth) {
  const vertices = [];
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const tris = T.ShapeUtils.triangulateShape(s.getPoints(), []);
  // Shape.getPoints removes duplicates in consecutive vertices. Our point sets are simple, open polygons.
  for (const tri of tris) {
    for (const i of tri) vertices.push(...points[i], depth / 2);
    for (const i of tri.slice().reverse())
      vertices.push(...points[i], -depth / 2);
  }
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    vertices.push(
      ...a,
      depth / 2,
      ...b,
      depth / 2,
      ...b,
      -depth / 2,
      ...a,
      depth / 2,
      ...b,
      -depth / 2,
      ...a,
      -depth / 2,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

class Part {
  constructor(parent, origin = [0, 0, 0]) {
    this.group = new T.Group();
    this.group.position.set(...origin);
    parent.add(this.group);
    this.batches = {};
  }
  add(
    geometry,
    position,
    scale,
    color,
    material = "matte",
    quaternion = identity,
  ) {
    const matrix = new T.Matrix4().compose(
      vec(position),
      quaternion,
      vec(scale),
    );
    const normalMatrix = new T.Matrix3().getNormalMatrix(matrix);
    const { position: pos, normal: norm } = geometry.attributes;
    const index = geometry.index?.array;
    const count = index?.length ?? pos.count;
    const c = new T.Color(color);
    const bucket = (this.batches[material] ??= { p: [], n: [], c: [] });
    for (let j = 0; j < count; j++) {
      const i = index ? index[j] : j;
      scratch.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      bucket.p.push(scratch.x, scratch.y, scratch.z);
      scratch.fromBufferAttribute(norm, i).applyNormalMatrix(normalMatrix);
      bucket.n.push(scratch.x, scratch.y, scratch.z);
      bucket.c.push(c.r, c.g, c.b);
    }
  }
  ball(p, s, color, mat = "matte", r = [0, 0, 0], sides = 9) {
    this.add(sphere(sides), p, s, color, mat, rotation(r));
  }
  box(p, s, color, mat = "matte", r = [0, 0, 0]) {
    this.add(cube, p, s, color, mat, rotation(r));
  }
  rod(a, b, radius, tip, color, mat = "matte", sides = 7) {
    const start = vec(a),
      end = vec(b),
      dir = end.clone().sub(start);
    const length = dir.length();
    if (!length || radius === 0) return;
    this.add(
      cylinder(tip / radius, sides),
      start.add(end).multiplyScalar(0.5).toArray(),
      [radius, length, radius],
      color,
      mat,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
  }
  link(p, r, wire, s, color, angles = [0, 0, 0]) {
    this.add(torus(r, wire), p, s, color, "metal", rotation(angles));
  }
  plate(p, points, depth, color, mat = "metal", r = [0, 0, 0]) {
    const g = shape(points, depth);
    this.add(g, p, [1, 1, 1], color, mat, rotation(r));
    g.dispose();
  }
  bake() {
    for (const [family, b] of Object.entries(this.batches)) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(b.n, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(b.c, 3));
      g.computeBoundingSphere();
      const m = new T.Mesh(g, sharedMaterials[family]);
      m.castShadow = family !== "light";
      m.receiveShadow = true;
      this.group.add(m);
    }
    this.batches = {};
    return this.group;
  }
}

function cloth(
  p,
  top,
  bottom,
  rTop,
  rBottom,
  length,
  color,
  trim,
  torn = false,
) {
  // A draped, open-front cloak. Vertical pleats run through the skirt, while
  // uneven hemlines and the hooked top keep the silhouette readable overhead.
  const rows = 6,
    cols = 14,
    positions = [],
    colors = [];
  const grid = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const row = [];
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const th = 0.99 + u * (2 * Math.PI - 1.98);
      const fold = Math.cos(u * 10 * Math.PI) * (0.014 + 0.043 * t);
      const radius = T.MathUtils.lerp(rTop, rBottom, t) + fold;
      const hem = torn
        ? 0.1 * (0.5 + 0.5 * Math.sin(i * 7.9))
        : 0.03 * (1 - Math.cos(i * 2.1));
      row.push([
        Math.sin(th) * radius,
        top -
          length * t +
          Math.sin(Math.PI * u) * (0.048 * (1 - t)) -
          hem * t * t,
        Math.cos(th) * radius * 0.7 + bottom * t - 0.055,
      ]);
    }
    grid.push(row);
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const tint = new T.Color(j === rows - 1 ? trim : color).multiplyScalar(
        0.78 + 0.18 * Math.cos(i * 2.7) + 0.08 * Math.sin(j * 0.6 + i * 1.3),
      );
      for (const [a, b] of [
        [j, i],
        [j + 1, i],
        [j + 1, i + 1],
        [j, i],
        [j + 1, i + 1],
        [j, i + 1],
      ]) {
        positions.push(...grid[a][b]);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
  const g = new T.BufferGeometry();
  // Produce custom face colors in the same material bucket as all the other fabric.
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  const b = (p.batches.matte ??= { p: [], n: [], c: [] });
  b.p.push(...positions);
  b.n.push(...g.attributes.normal.array);
  b.c.push(...colors);
  g.dispose();
}

function maskHero(body) {
  body.ball([0, 1.57, 0.018], [0.144, 0.181, 0.136], P.skin);
  body.ball(
    [0, 1.685, -0.014],
    [0.185, 0.169, 0.162],
    P.iron,
    "metal",
    [0, 0, 0],
    12,
  );
  body.ball([0, 1.655, 0.018], [0.19, 0.048, 0.157], P.brass, "metal");
  body.rod([0, 1.84, -0.025], [0, 1.69, 0.15], 0.028, 0.022, P.silver, "metal");
  body.plate(
    [0, 1.64, 0.15],
    [
      [-0.103, 0.014],
      [-0.036, 0.027],
      [0, 0.009],
      [0.041, 0.028],
      [0.108, 0.017],
      [0.09, -0.009],
      [0.027, -0.022],
      [0, -0.125],
      [-0.025, -0.118],
      [-0.029, -0.017],
      [-0.101, -0.005],
    ],
    0.024,
    P.steel,
  );
  body.plate(
    [0, 1.545, 0.132],
    [
      [-0.106, 0.008],
      [0, -0.004],
      [0.109, 0.011],
      [0.094, -0.071],
      [0.04, -0.135],
      [-0.006, -0.147],
      [-0.076, -0.098],
    ],
    0.04,
    P.beard,
    "matte",
  );
  for (const side of [-1, 1]) {
    body.ball(
      [side * 0.146, 1.572, 0.064],
      [0.038, 0.098, 0.065],
      P.iron,
      "metal",
      [0, 0, side * 0.16],
    );
    body.ball([side * 0.102, 1.615, 0.136], [0.035, 0.01, 0.009], P.hollow);
    body.ball(
      [side * 0.068, 1.619, 0.151],
      [0.014, 0.006, 0.005],
      P.amber,
      "light",
    );
    body.rod(
      [side * 0.038, 1.515, 0.154],
      [side * 0.039, 1.434, 0.119],
      0.017,
      0.009,
      P.wrap,
    );
    body.ball(
      [side * 0.142, 1.633, 0.099],
      [0.015, 0.014, 0.015],
      P.brass,
      "metal",
    );
  }
}
function skull(body, elite, archer) {
  const bone = elite ? P.boneLight : P.bone;
  body.ball([0, 1.62, 0.035], [0.147, 0.151, 0.14], bone);
  body.ball([0, 1.511, 0.11], [0.089, 0.071, 0.065], bone);
  for (const s of [-1, 1]) {
    body.ball(
      [s * 0.071, 1.638, 0.146],
      [0.051, 0.038, 0.029],
      P.hollow,
      "matte",
      [0, 0, s * 0.16],
    );
    body.ball(
      [s * 0.066, 1.635, 0.172],
      [0.026, 0.012, 0.008],
      elite ? P.fire : P.ice,
      "light",
    );
    body.rod(
      [s * 0.126, 1.603, 0.102],
      [s * 0.087, 1.542, 0.136],
      0.027,
      0.032,
      bone,
    );
    body.rod(
      [s * 0.082, 1.539, 0.131],
      [s * 0.075, 1.503, 0.155],
      0.013,
      0.008,
      P.boneLight,
    );
  }
  body.plate(
    [0, 1.579, 0.165],
    [
      [0, 0.024],
      [-0.023, -0.018],
      [0.019, -0.018],
    ],
    0.01,
    P.hollow,
    "matte",
  );
  body.box([0, 1.517, 0.172], [0.112, 0.023, 0.008], P.hollow);
  for (let i = -2; i <= 2; i++)
    body.box([i * 0.023, 1.528, 0.179], [0.014, 0.022, 0.01], bone);
  if (archer) {
    body.ball(
      [0, 1.674, -0.04],
      [0.179, 0.166, 0.15],
      elite ? P.hem : P.indigo,
    );
    body.plate(
      [0, 1.733, 0.08],
      [
        [-0.178, 0.013],
        [-0.034, 0.098],
        [0.02, 0.141],
        [0.146, 0.047],
        [0.183, -0.034],
        [0.117, -0.018],
        [0.013, 0.024],
        [-0.141, -0.027],
      ],
      0.07,
      P.indigo,
      "matte",
    );
    for (const s of [-1, 1])
      body.rod(
        [s * 0.141, 1.646, -0.013],
        [s * 0.137, 1.431, 0.07],
        0.044,
        0.064,
        P.indigo,
      );
  } else {
    body.ball([0, 1.706, -0.022], [0.162, 0.109, 0.14], P.rust, "metal");
    body.box([0, 1.696, 0.118], [0.24, 0.028, 0.045], P.steel, "metal");
    for (const s of [-1, 1]) {
      body.rod(
        [s * 0.111, 1.73, -0.029],
        [s * 0.202, 1.846, -0.01],
        0.041,
        0.02,
        P.bone,
      );
      body.rod(
        [s * 0.202, 1.846, -0.01],
        [s * 0.22, 1.93, -0.045],
        0.02,
        0.002,
        P.boneLight,
      );
    }
  }
}
function bodyStraps(p, width = 0.2) {
  p.rod([-0.165, 1.397, 0.115], [0.14, 0.984, 0.119], 0.032, 0.029, P.leather);
  p.box(
    [-0.062, 1.261, 0.188],
    [0.077, 0.068, 0.024],
    P.brass,
    "metal",
    [0.08, 0, 0.59],
  );
  p.box([0, 0.94, 0.014], [width * 2 + 0.045, 0.074, 0.28], P.hide);
  p.box([0.036, 0.94, 0.161], [0.084, 0.066, 0.026], P.brass, "metal");
  p.box([0.036, 0.94, 0.179], [0.047, 0.036, 0.014], P.soot);
  p.ball([-0.172, 0.843, 0.048], [0.072, 0.079, 0.054], P.leather);
}

function makeLeg(root, side, hero, archer) {
  const part = new Part(root, [side * 0.113, 0.84, 0]);
  if (hero) {
    part.rod(
      [0, 0.002, 0],
      [side * 0.016, -0.357, 0.011],
      0.113,
      0.094,
      P.tunic,
    );
    part.ball(
      [side * 0.014, -0.359, 0.048],
      [0.106, 0.097, 0.096],
      P.iron,
      "metal",
    );
    part.rod(
      [side * 0.018, -0.38, 0],
      [side * 0.039, -0.692, 0.027],
      0.093,
      0.067,
      P.leather,
    );
    part.plate(
      [side * 0.022, -0.466, 0.073],
      [
        [-0.066, 0.074],
        [0.063, 0.074],
        [0.049, -0.124],
        [0.018, -0.173],
        [-0.047, -0.113],
      ],
      0.023,
      P.iron,
    );
    for (const y of [-0.447, -0.59])
      part.box(
        [side * 0.025, y, -0.004],
        [0.153, 0.034, 0.153],
        P.wrap,
        "matte",
        [0, side * 0.1, side * 0.08],
      );
    part.ball([side * 0.04, -0.735, 0.072], [0.095, 0.084, 0.16], P.hide);
    part.ball(
      [side * 0.042, -0.744, 0.159],
      [0.088, 0.054, 0.083],
      P.iron,
      "metal",
    );
  } else {
    const y = -0.366;
    part.rod([0, -0.018, 0], [side * 0.035, y, 0.04], 0.073, 0.044, P.bone);
    part.ball([side * 0.035, y, 0.04], [0.074, 0.064, 0.064], P.boneLight);
    part.rod(
      [side * 0.03, y - 0.03, 0.023],
      [side * 0.055, -0.68, 0],
      0.042,
      0.026,
      P.bone,
    );
    part.rod(
      [side * 0.083, y - 0.049, 0.022],
      [side * 0.088, -0.674, 0],
      0.018,
      0.014,
      P.bone,
    );
    part.rod(
      [side * 0.039, -0.48, 0.022],
      [side * 0.05, -0.603, 0.012],
      0.064,
      0.052,
      P.hide,
    );
    part.ball([side * 0.057, -0.738, 0.075], [0.073, 0.065, 0.142], P.soot);
    if (!archer)
      part.ball(
        [side * 0.035, y, 0.087],
        [0.073, 0.074, 0.036],
        P.copper,
        "metal",
      );
  }
  return part.bake();
}

function armBase(part, s, hero, archer, elite, heavy) {
  if (hero) {
    part.ball(
      [0, -0.025, -0.008],
      [heavy ? 0.184 : 0.147, 0.123, 0.146],
      heavy ? P.steel : P.iron,
      "metal",
      [0, 0, s * 0.17],
    );
    part.rod(
      [s * 0.011, -0.03, 0.01],
      [s * 0.042, -0.25, 0.024],
      0.091,
      0.077,
      P.tunic,
    );
    for (let i = 0; i < (heavy ? 3 : 2); i++) {
      part.plate(
        [s * 0.031, -0.01 - i * 0.051, 0.069 - i * 0.01],
        [
          [-0.119, 0.043],
          [0.099, 0.046],
          [0.11, -0.017],
          [0.005, -0.077],
          [-0.097, -0.055],
        ],
        0.075,
        i === 0 ? P.iron : P.steel,
        "metal",
        [0.09, 0, s * 0.18],
      );
    }
    part.rod(
      [s * 0.044, -0.26, 0.024],
      [s * 0.054, -0.424, 0.111],
      0.082,
      0.068,
      P.leather,
    );
    part.rod(
      [s * 0.047, -0.29, 0.038],
      [s * 0.052, -0.383, 0.097],
      0.089,
      0.074,
      P.steel,
      "metal",
    );
    part.ball([s * 0.057, -0.425, 0.12], [0.068, 0.076, 0.065], P.hide);
    part.ball(
      [s * 0.045, -0.293, 0.11],
      [0.052, 0.033, 0.029],
      P.brass,
      "metal",
    );
  } else {
    part.ball([0, 0, 0], [0.084, 0.077, 0.082], P.bone);
    part.rod([0, 0, 0], [s * 0.044, -0.264, 0.02], 0.044, 0.032, P.bone);
    part.ball([s * 0.044, -0.264, 0.02], [0.049, 0.053, 0.05], P.bone);
    part.rod(
      [s * 0.047, -0.277, 0.03],
      [s * 0.045, -0.425, 0.118],
      0.035,
      0.027,
      P.bone,
    );
    part.rod(
      [s * 0.089, -0.281, 0.02],
      [s * 0.071, -0.416, 0.099],
      0.022,
      0.013,
      P.bone,
    );
    part.ball([s * 0.05, -0.431, 0.12], [0.051, 0.047, 0.045], P.boneLight);
    if (!archer || s < 0)
      part.ball(
        [0, 0.013, 0],
        [0.145, 0.081, 0.132],
        elite ? P.copper : P.iron,
        "metal",
        [0, 0, s * 0.25],
      );
    part.rod(
      [s * 0.047, -0.333, 0.065],
      [s * 0.05, -0.387, 0.095],
      0.054,
      0.045,
      P.hide,
    );
  }
}

function sword(part, hero, glow) {
  const h = [0.057, -0.435, 0.12];
  part.rod(
    [h[0], h[1] - 0.105, h[2] - 0.06],
    [h[0], h[1] + 0.111, h[2] + 0.058],
    0.029,
    0.029,
    P.hide,
  );
  part.ball(
    [h[0], h[1] - 0.109, h[2] - 0.062],
    [0.047, 0.042, 0.047],
    P.brass,
    "metal",
  );
  const grip = [h[0], h[1] + 0.106, h[2] + 0.064];
  const r = [0.71, 0, -0.11];
  part.plate(
    grip,
    [
      [-0.153, -0.022],
      [-0.081, 0.025],
      [0, 0.009],
      [0.063, 0.036],
      [0.141, 0.022],
      [0.158, -0.016],
      [0.066, 0.003],
      [0, -0.016],
      [-0.089, -0.001],
    ],
    0.043,
    hero ? P.brass : P.copper,
    "metal",
    r,
  );
  part.plate(
    grip,
    [
      [-0.019, 0],
      [-0.052, 0.062],
      [-0.044, 0.505],
      [0, 0.685],
      [0.041, 0.506],
      [0.05, 0.059],
      [0.019, 0],
    ],
    0.028,
    hero ? P.silver : P.steel,
    "metal",
    r,
  );
  part.plate(
    [grip[0] + 0.003, grip[1], grip[2] + 0.017],
    [
      [-0.013, 0.047],
      [-0.018, 0.51],
      [0, 0.603],
      [0.005, 0.502],
      [0.006, 0.05],
    ],
    0.008,
    glow || P.iron,
    glow ? "light" : "metal",
    r,
  );
}
function axe(part, tone, glow) {
  part.rod(
    [0.055, -0.75, -0.04],
    [0.062, 0.012, 0.415],
    0.032,
    0.028,
    P.leather,
  );
  part.rod(
    [0.055, -0.27, 0.249],
    [0.061, -0.016, 0.393],
    0.043,
    0.038,
    P.iron,
    "metal",
  );
  const top = [0.064, 0.002, 0.397];
  const face = [
    [-0.027, -0.109],
    [0.085, -0.11],
    [0.172, -0.203],
    [0.26, -0.25],
    [0.337, -0.235],
    [0.305, -0.16],
    [0.313, -0.05],
    [0.351, 0.042],
    [0.292, 0.073],
    [0.157, 0.093],
    [0.058, 0.045],
    [-0.027, 0.039],
  ];
  part.plate(top, face, 0.078, tone || P.steel, "metal", [0.35, 0.17, -0.06]);
  part.plate(
    [0.071, 0.009, 0.443],
    [
      [0.267, -0.205],
      [0.29, -0.167],
      [0.278, -0.065],
      [0.299, 0.026],
      [0.339, 0.045],
      [0.309, -0.057],
      [0.314, -0.148],
      [0.332, -0.229],
    ],
    0.013,
    P.silver,
    "metal",
    [0.35, 0.17, -0.06],
  );
  if (glow)
    part.plate(
      [0.064, 0.002, 0.445],
      [
        [0.113, -0.004],
        [0.141, 0.026],
        [0.16, -0.02],
        [0.212, 0.005],
        [0.168, -0.047],
        [0.149, -0.028],
        [0.128, -0.062],
      ],
      0.009,
      glow,
      "light",
      [0.35, 0.17, -0.06],
    );
}
function hammer(part, glow) {
  part.rod(
    [0.06, -0.7, -0.053],
    [0.078, 0.013, 0.418],
    0.032,
    0.039,
    P.leather,
  );
  part.box(
    [0.083, 0.005, 0.407],
    [0.407, 0.18, 0.18],
    P.iron,
    "metal",
    [0.32, -0.02, -0.12],
  );
  for (const s of [-1, 1])
    part.box(
      [0.084 + s * 0.167, 0.01 - s * 0.013, 0.415],
      [0.088, 0.21, 0.197],
      P.steel,
      "metal",
      [0.32, -0.02, -0.12],
    );
  part.box(
    [0.078, 0.009, 0.512],
    [0.039, 0.13, 0.017],
    glow || P.brass,
    glow ? "light" : "metal",
    [0.32, 0, -0.12],
  );
}
function bow(part) {
  const pts = [
    [0.084, -1.007, -0.096],
    [0.083, -0.946, -0.132],
    [0.146, -0.852, -0.062],
    [0.164, -0.705, 0.039],
    [0.119, -0.573, 0.117],
    [0.056, -0.432, 0.139],
    [0.073, -0.284, 0.15],
    [0.124, -0.13, 0.137],
    [0.162, 0.002, 0.077],
    [0.206, 0.118, -0.026],
    [0.225, 0.177, -0.005],
  ];
  for (let j = 1; j < pts.length; j++) {
    const r = 0.014 + Math.sin((j / pts.length) * Math.PI) * 0.013;
    part.rod(
      pts[j - 1],
      pts[j],
      r,
      r * 0.94,
      j === 5 || j === 6 ? P.wrap : P.timber,
    );
  }
  part.rod(pts[0], pts.at(-1), 0.006, 0.006, P.boneLight);
  for (const tip of [pts[0], pts.at(-1)])
    part.ball(tip, [0.019, 0.033, 0.019], P.brass, "metal");
  part.rod(
    [0.177, -0.443, -0.133],
    [0.032, -0.41, 0.388],
    0.009,
    0.009,
    P.wrap,
  );
  part.rod(
    [0.032, -0.41, 0.388],
    [0.014, -0.404, 0.457],
    0.021,
    0.001,
    P.steel,
    "metal",
    4,
  );
}
function lantern(part, lit) {
  const x = -0.08,
    z = 0.19;
  part.link([x, -0.483, z], 0.049, 0.009, [1, 1.38, 1], P.brass);
  part.box([x, -0.54, z], [0.141, 0.025, 0.132], P.iron, "metal");
  part.box([x, -0.704, z], [0.152, 0.03, 0.145], P.brass, "metal");
  part.ball([x, -0.624, z], [0.061, 0.084, 0.057], lit || P.amber, "light");
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      part.rod(
        [x + a * 0.057, -0.548, z + b * 0.052],
        [x + a * 0.066, -0.693, z + b * 0.062],
        0.009,
        0.011,
        P.iron,
        "metal",
      );
}
function shield(part, hero) {
  const center = [-0.099, -0.299, 0.158];
  part.ball(center, [0.2, 0.238, 0.055], hero ? P.timber : P.hollow);
  part.link(
    [-0.099, -0.299, 0.184],
    0.198,
    0.016,
    [1, 1.15, 1],
    hero ? P.iron : P.copper,
  );
  part.ball([-0.099, -0.299, 0.222], [0.064, 0.064, 0.041], P.steel, "metal");
  for (const s of [-1, 1])
    part.rod(
      [-0.099 + s * 0.106, -0.477, 0.2],
      [-0.099 + s * 0.106, -0.123, 0.2],
      0.008,
      0.008,
      P.iron,
      "metal",
    );
}

function hunter(kind, elite, gear) {
  const hero = kind === "hero",
    archer = kind === "archer";
  const root = new T.Group(),
    rig = new T.Group();
  root.add(rig);
  const torso = new Part(rig);
  const heavy = hero && gear.armorGrade > 1;
  if (hero) {
    cloth(
      torso,
      1.45,
      -0.15,
      0.17,
      heavy ? 0.374 : 0.336,
      0.93,
      gear.cloakColor || P.cloak,
      P.hem,
    );
    torso.ball([0, 1.19, -0.005], [0.244, 0.277, 0.15], P.iron, "metal");
    torso.rod([0, 1.386, -0.004], [0, 1.449, -0.006], 0.135, 0.094, P.hide);
    torso.plate(
      [0, 1.19, 0.116],
      [
        [-0.214, 0.14],
        [-0.096, 0.19],
        [0, 0.154],
        [0.11, 0.187],
        [0.205, 0.131],
        [0.168, -0.101],
        [0.015, -0.195],
        [-0.151, -0.103],
      ],
      0.056,
      heavy ? P.steel : P.iron,
    );
    for (let j = 0; j < 3; j++)
      torso.plate(
        [0, 1.085 - j * 0.045, 0.14 - j * 0.003],
        [
          [-0.155, 0.029],
          [0, 0.006],
          [0.155, 0.031],
          [0.137, -0.021],
          [0, -0.049],
          [-0.139, -0.018],
        ],
        0.027,
        j === 0 ? P.iron : P.steel,
      );
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++)
        torso.ball(
          [-0.14 + i * 0.054, 0.888 - j * 0.045, 0.096],
          [0.027, 0.043, 0.033],
          (i + j) % 2 ? P.iron : P.steel,
          "metal",
          [0, 0, 0],
          6,
        );
    torso.plate(
      [-0.084, 0.814, 0.126],
      [
        [-0.084, 0.071],
        [0.071, 0.071],
        [0.059, -0.143],
        [0.002, -0.181],
        [-0.068, -0.117],
      ],
      0.031,
      P.leather,
      "matte",
    );
    bodyStraps(torso);
    for (const s of [-1, 1]) {
      torso.ball(
        [s * 0.128, 1.399, 0.085],
        [0.056, 0.036, 0.035],
        P.brass,
        "metal",
      );
      torso.rod(
        [s * 0.12, 1.39, 0.114],
        [s * 0.025, 1.352, 0.161],
        0.008,
        0.008,
        P.brass,
        "metal",
      );
    }
    maskHero(torso);
  } else {
    cloth(
      torso,
      1.39,
      -0.092,
      0.145,
      archer ? 0.255 : 0.234,
      archer ? 0.81 : 0.67,
      elite ? P.hem : archer ? P.indigo : P.teal,
      elite ? P.cloak : P.hollow,
      true,
    );
    torso.rod([0, 0.862, -0.004], [0, 1.437, 0.022], 0.046, 0.062, P.bone);
    torso.ball([0, 1.224, -0.03], [0.174, 0.196, 0.084], P.hollow);
    for (let j = 0; j < 4; j++)
      for (const s of [-1, 1]) {
        const y = 1.371 - j * 0.07,
          w = 0.169 - j * 0.014;
        torso.rod(
          [0, y - 0.046, 0.122],
          [s * w, y, 0.065],
          0.021,
          0.023,
          j % 2 ? P.bone : P.boneLight,
        );
        torso.rod(
          [s * w, y, 0.065],
          [s * (w + 0.012), y + 0.003, -0.044],
          0.023,
          0.013,
          P.bone,
        );
      }
    torso.rod([0, 0.874, 0], [0, 0.801, 0], 0.127, 0.143, P.hide);
    bodyStraps(torso, 0.145);
    skull(torso, elite, archer);
    if (archer) {
      torso.rod(
        [-0.096, 1.116, -0.125],
        [0.138, 1.53, -0.144],
        0.052,
        0.068,
        P.leather,
      );
      for (let i = 0; i < 4; i++) {
        torso.rod(
          [0.099 + i * 0.022, 1.483, -0.14],
          [0.178 + i * 0.018, 1.674 + i * 0.03, -0.132],
          0.008,
          0.008,
          P.bone,
        );
        torso.ball(
          [0.174 + i * 0.018, 1.664 + i * 0.03, -0.132],
          [0.021, 0.06, 0.024],
          P.steel,
        );
      }
    }
  }
  const body = torso.bake(),
    legs = [makeLeg(rig, -1, hero, archer), makeLeg(rig, 1, hero, archer)],
    arms = [];
  for (const s of [-1, 1]) {
    const a = new Part(rig, [s * 0.23, 1.371, -0.008]);
    armBase(a, s, hero, archer, elite, heavy);
    if (s > 0) {
      if (archer) bow(a);
      else {
        // Angle the weapon away from the shoulder so its head can be read
        // from above, even when its metal matches the breastplate.
        const weapon = new Part(a.group);
        const pivot = vec([0.057, -0.435, 0.12]),
          angle = -0.55;
        weapon.group.rotation.z = angle;
        weapon.group.position
          .copy(pivot)
          .sub(pivot.clone().applyAxisAngle(new T.Vector3(0, 0, 1), angle));
        if (hero && gear.weapon === "hammer") hammer(weapon, gear.glow);
        else if (hero && gear.weapon === "axe") axe(weapon, P.steel, gear.glow);
        else sword(weapon, hero, gear.glow);
        weapon.bake();
      }
    } else if (hero && gear.offhand === "lantern") lantern(a, gear.offGlow);
    else if (!archer && (hero ? gear.offhand === "shield" : true))
      shield(a, hero);
    arms.push(a.bake());
  }
  rig.scale.setScalar(hero ? 0.83 : archer ? 0.745 : 0.81);
  return { root, rig, body, legs, arms };
}

function warden() {
  const root = new T.Group(),
    rig = new T.Group();
  root.add(rig);
  const p = new Part(rig);
  cloth(p, 1.28, -0.13, 0.25, 0.46, 0.79, P.hide, P.hollow, true);
  p.ball([0, 1.28, -0.035], [0.344, 0.377, 0.227], P.rust, "metal");
  p.plate(
    [0, 1.322, 0.155],
    [
      [-0.307, 0.139],
      [-0.183, 0.236],
      [0, 0.201],
      [0.197, 0.231],
      [0.309, 0.136],
      [0.253, -0.147],
      [0.047, -0.278],
      [-0.171, -0.195],
    ],
    0.095,
    P.iron,
  );
  // Pinion teeth surround the pressure window of the ancient lift engine.
  p.ball([0, 1.337, 0.227], [0.144, 0.142, 0.047], P.soot);
  p.link([0, 1.337, 0.267], 0.12, 0.023, [1, 1, 1], P.brass);
  p.ball([0, 1.337, 0.269], [0.087, 0.089, 0.027], P.fire, "light");
  for (let i = -1; i <= 1; i++)
    p.box(
      [i * 0.052, 1.337, 0.302],
      [0.013, 0.144, 0.015],
      P.soot,
      "metal",
      [0, 0, 0.18],
    );
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    p.ball(
      [Math.sin(ang) * 0.136, 1.337 + Math.cos(ang) * 0.136, 0.255],
      [0.014, 0.014, 0.014],
      P.gold,
      "metal",
    );
  }
  for (const s of [-1, 1]) {
    p.rod(
      [s * 0.069, 1.261, 0.23],
      [s * 0.214, 1.128, 0.186],
      0.021,
      0.031,
      P.copper,
      "metal",
    );
    p.rod(
      [s * 0.218, 1.128, 0.178],
      [s * 0.231, 1.007, 0.125],
      0.031,
      0.024,
      P.copper,
      "metal",
    );
    p.rod(
      [s * 0.184, 1.102, -0.194],
      [s * 0.368, 1.768, -0.151],
      0.076,
      0.056,
      P.timber,
      "matte",
      5,
    );
    p.rod(
      [s * 0.274, 1.386, -0.177],
      [s * 0.31, 1.514, -0.167],
      0.082,
      0.072,
      P.iron,
      "metal",
      6,
    );
    p.rod(
      [s * 0.37, 1.764, -0.15],
      [s * 0.443, 1.853, -0.125],
      0.061,
      0.014,
      P.rust,
      "metal",
      5,
    );
    for (let i = 0; i < 5; i++) {
      p.link(
        [
          s * (0.276 + i * 0.015),
          1.563 - i * 0.065,
          -0.165 + Math.sin(i * 0.75) * 0.069,
        ],
        0.038,
        0.009,
        [1, 1.37, 1],
        P.brass,
        [0, i % 2 ? 1.0 : 0.08, s * 0.3],
      );
    }
  }
  p.box(
    [0, 1.616, -0.178],
    [0.78, 0.135, 0.143],
    P.timber,
    "matte",
    [0, 0, -0.05],
  );
  for (const x of [-0.297, -0.097, 0.14, 0.313])
    p.box(
      [x, 1.616, -0.178],
      [0.045, 0.149, 0.159],
      P.iron,
      "metal",
      [0, 0, -0.05],
    );
  p.box([0, 1.026, -0.018], [0.495, 0.136, 0.356], P.hide);
  p.plate(
    [0, 1.015, 0.18],
    [
      [-0.112, 0.047],
      [0, 0.08],
      [0.121, 0.047],
      [0.084, -0.045],
      [0, -0.074],
      [-0.09, -0.044],
    ],
    0.046,
    P.brass,
  );
  for (const s of [-1, 1])
    p.plate(
      [s * 0.147, 0.877, 0.144],
      [
        [-0.093, 0.084],
        [0.098, 0.084],
        [0.092, -0.105],
        [0.032, -0.207],
        [-0.088, -0.144],
      ],
      0.037,
      P.rust,
    );
  // A riveted, barred helmet with a single hot slit behind the brow.
  p.ball([0, 1.711, 0.067], [0.215, 0.229, 0.185], P.iron, "metal");
  p.ball([0, 1.687, 0.189], [0.172, 0.142, 0.077], P.soot);
  p.plate(
    [0, 1.704, 0.263],
    [
      [-0.133, 0.016],
      [-0.047, 0.035],
      [0.022, 0.014],
      [0.138, 0.023],
      [0.101, -0.01],
      [-0.003, -0.001],
      [-0.114, -0.012],
    ],
    0.012,
    P.amber,
    "light",
  );
  p.plate(
    [0, 1.782, 0.222],
    [
      [-0.175, 0.026],
      [0, 0.088],
      [0.163, 0.029],
      [0.145, -0.029],
      [0.035, -0.044],
      [0, -0.021],
      [-0.119, -0.041],
    ],
    0.059,
    P.copper,
  );
  for (const x of [-0.105, -0.05, 0, 0.05, 0.105])
    p.rod(
      [x, 1.694, 0.263],
      [x * 0.71, 1.572, 0.223],
      0.011,
      0.014,
      P.steel,
      "metal",
    );
  p.rod([0, 1.915, -0.016], [0, 1.836, 0.174], 0.023, 0.025, P.brass, "metal");
  for (const s of [-1, 1]) {
    p.box([s * 0.18, 1.657, 0.13], [0.061, 0.145, 0.111], P.rust, "metal", [
      0,
      0,
      -s * 0.16,
    ]);
  }
  const body = p.bake(),
    legs = [],
    arms = [];
  for (const s of [-1, 1]) {
    const leg = new Part(rig, [s * 0.16, 0.933, 0]);
    leg.rod([0, 0, 0], [s * 0.014, -0.401, 0.025], 0.151, 0.13, P.hide);
    leg.ball(
      [s * 0.017, -0.418, 0.045],
      [0.145, 0.142, 0.122],
      P.iron,
      "metal",
    );
    leg.rod(
      [s * 0.017, -0.45, 0.001],
      [s * 0.036, -0.796, 0.022],
      0.132,
      0.095,
      P.rust,
      "metal",
    );
    leg.plate(
      [s * 0.019, -0.56, 0.119],
      [
        [-0.098, 0.097],
        [0, 0.143],
        [0.101, 0.084],
        [0.054, -0.157],
        [-0.006, -0.209],
        [-0.077, -0.144],
      ],
      0.051,
      P.iron,
    );
    leg.ball([s * 0.037, -0.819, 0.084], [0.128, 0.102, 0.19], P.soot);
    leg.ball(
      [s * 0.033, -0.831, 0.18],
      [0.132, 0.074, 0.121],
      P.steel,
      "metal",
    );
    legs.push(leg.bake());
    const a = new Part(rig, [s * 0.338, 1.51, -0.014]);
    a.rod([0, -0.047, 0], [s * 0.101, -0.317, 0.07], 0.135, 0.119, P.leather);
    a.ball([s * 0.008, 0.001, 0], [0.223, 0.174, 0.199], P.iron, "metal", [
      0,
      0,
      s * 0.18,
    ]);
    for (let i = 0; i < 3; i++) {
      a.plate(
        [s * 0.027, -0.031 - i * 0.06, 0.119 - i * 0.014],
        [
          [-0.166, 0.078],
          [0, 0.098],
          [0.164, 0.052],
          [0.121, -0.056],
          [0.019, -0.103],
          [-0.126, -0.061],
        ],
        0.073,
        i === 0 ? P.copper : P.steel,
        "metal",
        [0.15, 0, s * 0.2],
      );
    }
    for (const k of [-1, 1])
      a.rod(
        [s * 0.071, 0.111, k * 0.05],
        [s * (0.171 + (k + 1) * 0.015), 0.298 - (k + 1) * 0.041, k * 0.068],
        0.051,
        0.004,
        P.bone,
        "matte",
        6,
      );
    a.ball([s * 0.11, -0.313, 0.06], [0.125, 0.115, 0.13], P.hide);
    a.rod(
      [s * 0.108, -0.33, 0.071],
      [s * 0.133, -0.552, 0.131],
      0.139,
      0.089,
      P.iron,
      "metal",
    );
    a.rod(
      [s * 0.13, -0.487, 0.112],
      [s * 0.131, -0.538, 0.13],
      0.124,
      0.119,
      P.brass,
      "metal",
    );
    a.ball([s * 0.134, -0.572, 0.157], [0.095, 0.094, 0.096], P.wrap);
    if (s < 0) {
      for (let j = 0; j < 6; j++)
        a.link(
          [
            -0.138 - j * 0.011,
            -0.586 - j * 0.058,
            0.17 + Math.sin(j * 0.63) * 0.018,
          ],
          0.04,
          0.011,
          [1, 1.32, 1],
          j % 2 ? P.copper : P.steel,
          [0, j % 2 ? 1.12 : 0.08, -0.13],
        );
      a.ball(
        [-0.196, -0.934, 0.154],
        [0.113, 0.133, 0.112],
        P.iron,
        "metal",
        [0, 0, 0.21],
        7,
      );
    } else {
      a.rod(
        [0.089, -0.923, 0.002],
        [0.194, -0.181, 0.403],
        0.054,
        0.047,
        P.timber,
      );
      a.rod(
        [0.191, -0.201, 0.386],
        [0.198, -0.117, 0.434],
        0.066,
        0.066,
        P.brass,
        "metal",
      );
      a.plate(
        [0.192, -0.167, 0.421],
        [
          [-0.221, 0.055],
          [-0.052, 0.118],
          [0.122, 0.095],
          [0.295, -0.031],
          [0.337, -0.165],
          [0.245, -0.289],
          [0.25, -0.169],
          [0.153, -0.077],
          [-0.037, -0.017],
          [-0.2, -0.086],
          [-0.292, -0.177],
          [-0.276, -0.045],
        ],
        0.105,
        P.steel,
        "metal",
        [0.25, 0, -0.12],
      );
      a.ball([0.183, -0.162, 0.48], [0.057, 0.054, 0.037], P.brass, "metal");
    }
    arms.push(a.bake());
  }
  rig.scale.setScalar(1.16);
  return { root, rig, body, legs, arms };
}

export function makeFigure(kind, elite = false, gear = {}) {
  return kind === "warden" ? warden() : hunter(kind, elite, gear);
}
export function disposeFigure(figure) {
  figure.root.traverse((node) => {
    if (node.isMesh) node.geometry.dispose();
  });
  figure.root.removeFromParent();
}
