import * as T from "three";

const TAU = Math.PI * 2;
const V = (points) => new T.Vector3(...points);

function forgedSurface() {
  const size = 192,
    data = new Uint8Array(size * size * 4);
  let rng = 92161;
  function noise() {
    rng = (1664525 * rng + 1013904223) >>> 0;
    return rng / 4294967296;
  }
  const scratches = Array.from({ length: 160 }, () => ({
    x: noise() * size,
    y: noise() * size,
    length: 1 + noise() * 20,
    slope: noise() * 2.6 - 1.3,
  }));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const idx = (x + y * size) * 4;
      const grain =
        199 +
        25 * Math.sin(0.09 * x + 0.06 * y + Math.sin(y * 0.13)) +
        25 * noise();
      const v = Math.round(grain);
      data.set([v, v, v, 255], idx);
    }
  for (const mark of scratches)
    for (let i = 0; i < mark.length; i++) {
      const x = Math.floor(mark.x + i) % size,
        y = (Math.floor(mark.y + i * mark.slope) + size) % size;
      const idx = (x + y * size) * 4,
        shade = 100 + Math.floor(noise() * 60);
      data.set([shade, shade, shade, 255], idx);
    }
  const t = new T.DataTexture(data, size, size);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function cast(parent, geometry, material) {
  const o = new T.Mesh(geometry, material);
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function shape(points, depth, bevel) {
  const contour = new T.Shape(points.map((p) => new T.Vector2(...p)));
  const g = new T.ExtrudeGeometry(contour, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel * 0.78,
    bevelSegments: 2,
    curveSegments: 6,
  });
  g.translate(0, 0, -depth * 0.5);
  g.computeBoundingBox();
  const uv = g.attributes.uv,
    p = g.attributes.position,
    b = g.boundingBox;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(
      i,
      (p.getX(i) - b.min.x) / Math.max(0.005, b.max.x - b.min.x),
      (p.getY(i) - b.min.y) / Math.max(0.005, b.max.y - b.min.y),
    );
  }
  return g;
}
function lathe(profile) {
  return new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    12,
  );
}
function cord(parent, points, r, mat) {
  const curve = new T.CatmullRomCurve3(points.map(V));
  return cast(
    parent,
    new T.TubeGeometry(curve, Math.max(5, points.length * 2), r, 6, false),
    mat,
  );
}
function blade(parent, points, d, b, mat, x = 0, y = 0, z = 0) {
  const m = cast(parent, shape(points, d, b), mat);
  m.position.set(x, y, z);
  return m;
}
function binding(parent, y, h, r, mat) {
  const p = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * TAU * 5;
    p.push([Math.cos(a) * r, y + (i / 40) * h, Math.sin(a) * r]);
  }
  return cord(parent, p, 0.006, mat);
}
function equipmentMaterials() {
  const wear = forgedSurface();
  const loader = new T.TextureLoader();
  const mailImage = loader.load(
    new URL("./character-art/mail-spaulder.webp", import.meta.url).href,
  );
  const axeImage = loader.load(
    new URL("./character-art/hammered-steel.webp", import.meta.url).href,
  );
  mailImage.colorSpace = axeImage.colorSpace = T.SRGBColorSpace;
  const mailPlate = new T.MeshStandardMaterial({
    map: mailImage,
    alphaTest: 0.28,
    alphaToCoverage: true,
    side: T.DoubleSide,
    emissive: 0x767372,
    emissiveMap: mailImage,
    emissiveIntensity: 0.39,
    metalness: 0.12,
    roughness: 0.78,
  });
  const axeSteel = new T.MeshStandardMaterial({
    color: 0xb0b8bc,
    map: axeImage,
    bumpMap: wear,
    bumpScale: 0.013,
    roughness: 0.57,
    metalness: 0.33,
    emissive: 0x586062,
    emissiveMap: axeImage,
    emissiveIntensity: 0.7,
  });
  function metal(color, roughness = 0.51) {
    return new T.MeshStandardMaterial({
      color,
      metalness: 0.52,
      roughness,
      map: wear,
      bumpMap: wear,
      bumpScale: 0.013,
      roughnessMap: wear,
    });
  }
  function leather(color) {
    return new T.MeshStandardMaterial({
      color,
      roughness: 0.91,
      bumpMap: wear,
      bumpScale: 0.018,
    });
  }
  return {
    wear,
    mailImage,
    axeImage,
    mailPlate,
    axeSteel,
    steel: metal(0x60696c, 0.61),
    edge: metal(0xc7cbc2, 0.45),
    black: metal(0x343b3a, 0.66),
    brass: metal(0x9d8965, 0.62),
    wood: leather(0x694a36),
    leather: leather(0x493b32),
    fur: leather(0x574b43),
    chain: metal(0x747a7b, 0.52),
  };
}
function rune(parent, points, color, z) {
  // The inset is darker than its fine emissive interior; it reads as a cut in the steel.
  const inlay = new T.MeshBasicMaterial({ color, toneMapped: false });
  cord(
    parent,
    points.map(([x, y]) => [x, y, z]),
    0.006,
    inlay,
  );
  return inlay;
}
function axe(root, m, glow) {
  const haft = cast(
    root,
    lathe([
      [0.023, -0.25],
      [0.03, -0.23],
      [0.027, -0.14],
      [0.023, 0.14],
      [0.027, 0.4],
      [0.021, 0.58],
    ]),
    m.wood,
  );
  haft.rotation.z = -0.035;
  binding(root, -0.17, 0.19, 0.028, m.leather);
  cast(
    root,
    lathe([
      [0.029, 0.35],
      [0.033, 0.36],
      [0.031, 0.386],
      [0.028, 0.39],
      [0.028, 0.47],
      [0.037, 0.48],
      [0.037, 0.5],
    ]),
    m.black,
  );
  const outline = [
    [-0.064, 0.425],
    [-0.112, 0.429],
    [-0.124, 0.493],
    [-0.091, 0.548],
    [-0.026, 0.554],
    [0.062, 0.59],
    [0.158, 0.62],
    [0.249, 0.666],
    [0.334, 0.708],
    [0.327, 0.613],
    [0.306, 0.527],
    [0.266, 0.43],
    [0.213, 0.343],
    [0.159, 0.289],
    [0.087, 0.268],
    [0.104, 0.332],
    [0.085, 0.381],
    [0.044, 0.407],
  ];
  blade(root, outline, 0.042, 0.012, m.axeSteel);
  blade(
    root,
    [
      [0.334, 0.699],
      [0.321, 0.615],
      [0.299, 0.53],
      [0.258, 0.431],
      [0.206, 0.348],
      [0.153, 0.297],
      [0.09, 0.271],
      [0.151, 0.321],
      [0.19, 0.38],
      [0.23, 0.457],
      [0.269, 0.545],
      [0.284, 0.625],
    ],
    0.016,
    0.004,
    m.edge,
    0,
    0,
    0.027,
  );
  const loc = new T.Vector3(0.001, 0.492, 0.042);
  const hub = cast(root, new T.SphereGeometry(0.031, 10, 6), m.brass);
  hub.scale.set(1, 0.85, 0.34);
  hub.position.copy(loc);
  // Worn silver-steel inlays surround the inset runes on both sides of the beard.
  for (const face of [-1, 1]) {
    const z = face * 0.032;
    cord(
      root,
      [
        [0.04, 0.445, z],
        [0.092, 0.465, z],
        [0.131, 0.532, z],
        [0.2, 0.56, z],
        [0.25, 0.605, z],
      ],
      0.004,
      m.edge,
    );
    cord(
      root,
      [
        [0.076, 0.438, z],
        [0.115, 0.451, z],
        [0.151, 0.495, z],
        [0.18, 0.48, z],
        [0.147, 0.474, z],
        [0.105, 0.432, z],
      ],
      0.0035,
      m.black,
    );
  }
  if (!glow) {
    cord(
      root,
      [
        [0.08, 0.47, 0.035],
        [0.13, 0.51, 0.035],
        [0.18, 0.53, 0.035],
        [0.22, 0.57, 0.035],
      ],
      0.005,
      m.black,
    );
    return [];
  }
  // Light comes from the edge and the channels in the head. Engraving only
  // the middle vanishes at the normal isometric camera distance.
  const hue = {};
  new T.Color(glow).getHSL(hue);
  const luminous = new T.Color().setHSL(hue.h, Math.max(0.73, hue.s), 0.42);
  const rim = new T.MeshStandardMaterial({
    color: luminous.clone().lerp(new T.Color(0xdaedf4), 0.23),
    emissive: luminous,
    emissiveIntensity: 1.08,
    metalness: 0.25,
    roughness: 0.56,
    side: T.DoubleSide,
  });
  const bevel = [
    [0.335, 0.707],
    [0.333, 0.617],
    [0.31, 0.53],
    [0.271, 0.432],
    [0.214, 0.343],
    [0.16, 0.289],
    [0.09, 0.265],
    [0.147, 0.302],
    [0.197, 0.355],
    [0.253, 0.44],
    [0.294, 0.536],
    [0.314, 0.624],
    [0.321, 0.68],
  ];
  for (const z of [-0.043, 0.043])
    blade(root, bevel, 0.005, 0.002, rim, 0, 0, z);
  return [
    rune(
      root,
      [
        [0.074, 0.468],
        [0.125, 0.495],
        [0.177, 0.535],
        [0.234, 0.566],
        [0.248, 0.598],
      ],
      glow,
      0.037,
    ),
    rune(
      root,
      [
        [0.127, 0.498],
        [0.124, 0.54],
        [0.154, 0.564],
      ],
      glow,
      0.037,
    ),
    rune(
      root,
      [
        [0.174, 0.533],
        [0.173, 0.479],
        [0.201, 0.501],
      ],
      glow,
      0.037,
    ),
    rim,
  ];
}
function sword(root, m, glow) {
  cast(
    root,
    lathe([
      [0.019, -0.176],
      [0.035, -0.15],
      [0.023, -0.11],
      [0.022, 0.085],
      [0.03, 0.103],
    ]),
    m.leather,
  );
  binding(root, -0.11, 0.165, 0.024, m.brass);
  cast(
    root,
    lathe([
      [0.01, -0.2],
      [0.034, -0.184],
      [0.04, -0.159],
      [0.02, -0.133],
    ]),
    m.steel,
  );
  blade(
    root,
    [
      [-0.13, 0.086],
      [-0.11, 0.118],
      [-0.042, 0.12],
      [0, 0.141],
      [0.06, 0.119],
      [0.121, 0.132],
      [0.144, 0.111],
      [0.111, 0.095],
      [0.037, 0.091],
      [-0.03, 0.102],
      [-0.087, 0.091],
    ],
    0.032,
    0.008,
    m.brass,
  );
  blade(
    root,
    [
      [-0.026, 0.112],
      [-0.045, 0.158],
      [-0.042, 0.658],
      [0, 0.839],
      [0.042, 0.659],
      [0.045, 0.158],
      [0.022, 0.112],
    ],
    0.023,
    0.008,
    m.edge,
  );
  blade(
    root,
    [
      [-0.014, 0.149],
      [-0.024, 0.182],
      [-0.019, 0.644],
      [0, 0.756],
      [0.015, 0.645],
      [0.019, 0.18],
    ],
    0.01,
    0.003,
    m.steel,
    0,
    0,
    0.017,
  );
  return glow
    ? [
        rune(
          root,
          [
            [0, 0.22],
            [0, 0.46],
            [0.012, 0.495],
            [0, 0.492],
            [0, 0.634],
          ],
          glow,
          0.025,
        ),
      ]
    : [];
}
function hammer(root, m, glow) {
  cast(
    root,
    lathe([
      [0.025, -0.24],
      [0.033, -0.21],
      [0.023, 0.02],
      [0.029, 0.46],
      [0.033, 0.5],
    ]),
    m.wood,
  );
  binding(root, -0.16, 0.2, 0.027, m.leather);
  const outline = [
    [-0.215, 0.397],
    [-0.169, 0.378],
    [-0.104, 0.412],
    [0.088, 0.413],
    [0.154, 0.373],
    [0.23, 0.397],
    [0.242, 0.53],
    [0.191, 0.576],
    [0.127, 0.547],
    [-0.115, 0.546],
    [-0.175, 0.569],
    [-0.233, 0.543],
  ];
  blade(root, outline, 0.135, 0.019, m.black);
  for (const s of [-1, 1])
    blade(
      root,
      [
        [-0.036, -0.069],
        [0.034, -0.069],
        [0.039, 0.059],
        [0.009, 0.08],
        [-0.033, 0.062],
      ],
      0.158,
      0.012,
      m.steel,
      s * 0.19,
      0.466,
      0,
    );
  return glow
    ? [
        rune(
          root,
          [
            [-0.043, 0.468],
            [0, 0.51],
            [0.037, 0.47],
            [0, 0.438],
            [-0.043, 0.468],
          ],
          glow,
          0.095,
        ),
      ]
    : [];
}
function shield(root, m) {
  const pts = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    pts.push([Math.cos(a) * 0.224, Math.sin(a) * 0.283]);
  }
  blade(root, pts, 0.046, 0.016, m.wood, 0, -0.04, 0);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      b = ((i + 1) / 24) * TAU;
    cord(
      root,
      [
        [0.223 * Math.cos(a), -0.04 + 0.282 * Math.sin(a), 0.023],
        [0.223 * Math.cos(b), -0.04 + 0.282 * Math.sin(b), 0.023],
      ],
      0.012,
      m.black,
    );
  }
  const boss = cast(
    root,
    lathe([
      [0.007, -0.02],
      [0.088, -0.015],
      [0.09, -0.004],
      [0.072, 0.02],
      [0.048, 0.059],
      [0.004, 0.075],
    ]),
    m.steel,
  );
  boss.rotation.x = Math.PI / 2;
  boss.position.set(0, -0.04, 0.046);
}
function lantern(root, m, color) {
  const glass = new T.MeshBasicMaterial({
    color: color || 0xffdc98,
    toneMapped: false,
  });
  const profile = [
    [0.042, -0.26],
    [0.067, -0.24],
    [0.051, -0.11],
    [0.031, -0.1],
  ];
  cast(root, lathe(profile), glass);
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      cord(
        root,
        [
          [s * 0.048, -0.236, k * 0.043],
          [s * 0.054, -0.17, k * 0.045],
          [s * 0.036, -0.106, k * 0.037],
        ],
        0.007,
        m.black,
      );
  cast(
    root,
    lathe([
      [0.038, -0.28],
      [0.071, -0.261],
      [0.071, -0.246],
      [0.063, -0.236],
    ]),
    m.brass,
  );
  cast(
    root,
    lathe([
      [0.066, -0.112],
      [0.063, -0.098],
      [0.037, -0.072],
      [0.014, -0.07],
    ]),
    m.black,
  );
  cord(
    root,
    [
      [-0.036, -0.09, 0],
      [-0.04, -0.025, 0],
      [0, 0.005, 0],
      [0.042, -0.026, 0],
      [0.037, -0.09, 0],
    ],
    0.006,
    m.brass,
  );
  return [glass];
}

function pauldron(m) {
  const root = new T.Group();
  const g = new T.PlaneGeometry(0.34, 0.41, 12, 14);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    pos.setXYZ(
      i,
      x,
      y - 0.069,
      0.048 * Math.max(0, 1 - (x / 0.19) ** 2) * Math.cos(y * 4.0),
    );
  }
  g.computeVertexNormals();
  cast(root, g, m.mailPlate);
  return root;
}

function createLinkGeometry() {
  // Short parallel flats on the link and the thickened forge weld distinguish each loop from a round torus.
  const geometry = new T.TorusGeometry(0.075, 0.019, 8, 28),
    p = geometry.attributes.position,
    n = geometry.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(y, x);
    const weld = Math.pow(Math.max(0, Math.cos(a - 0.36)), 24) * 0.048;
    p.setXYZ(
      i,
      x * 0.95 + n.getX(i) * weld * 0.08,
      y * 1.33 + Math.tanh(y * 48) * 0.015 + n.getY(i) * weld * 0.08,
      z + n.getZ(i) * weld * 0.08,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createForgeArt() {
  const material = equipmentMaterials(),
    chainGeometry = createLinkGeometry();
  const weaponFns = { sword, axe, hammer };
  function loadout(appearance) {
    const weapon = new T.Group(),
      offhand = new T.Group(),
      owned = [];
    owned.push(
      ...(weaponFns[appearance.weapon] || sword)(
        weapon,
        material,
        appearance.glow,
      ),
    );
    if (appearance.offhand === "lantern")
      owned.push(...lantern(offhand, material, appearance.offGlow));
    else if (appearance.offhand === "shield") shield(offhand, material);
    const shoulder = appearance.armorGrade >= 2 ? pauldron(material) : null;
    const parts = [weapon, offhand, ...(shoulder ? [shoulder] : [])];
    return {
      weapon,
      offhand,
      shoulder,
      dispose() {
        for (const p of parts) {
          p.removeFromParent();
          p.traverse((n) => {
            if (n.isMesh) n.geometry.dispose();
          });
        }
        for (const m of owned) m.dispose();
      },
    };
  }
  return {
    loadout,
    chainGeometry,
    chainMaterial: material.chain,
    dispose() {
      chainGeometry.dispose();
      for (const v of Object.values(material)) v.dispose();
    },
  };
}
