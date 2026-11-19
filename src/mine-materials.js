// Photogrammetric stone and procedural oak are packaged with the game.
import * as THREE from "three";
import floorColor from "./materials/ground-color.webp";
import floorNormal from "./materials/ground-normal.webp";
import floorRough from "./materials/ground-rough.webp";
import cliffColor from "./materials/cliff-color.webp";
import cliffNormal from "./materials/cliff-normal.webp";
import cliffRough from "./materials/cliff-rough.webp";

export function seeded(value) {
  let n = 2166136261;
  for (const ch of String(value)) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeOak() {
  const rand = seeded("oak");
  const size = 256;
  const noise = Float32Array.from({ length: size * size }, rand);
  const at = (x, y) => noise[(x & 255) + ((y & 255) << 8)];
  function layer(x, y, period) {
    x *= period / size;
    y *= period / size;
    const ix = Math.floor(x),
      iy = Math.floor(y);
    let a = x - ix,
      b = y - iy;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    const nx = (ix + 1) % period,
      ny = (iy + 1) % period;
    const px = ((ix % period) + period) % period,
      py = ((iy % period) + period) % period;
    const top = at(px, py) * (1 - a) + at((nx + period) % period, py) * a;
    const bot =
      at(px, (ny + period) % period) * (1 - a) +
      at((nx + period) % period, (ny + period) % period) * a;
    return top * (1 - b) + bot * b;
  }
  const diffuse = new Uint8ClampedArray(size * size * 4),
    height = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = x + y * size,
        fine = at(x, y) - 0.5;
      const mid = layer(x, y, 32),
        wide = layer(x, y, 4);
      const bend = (wide - 0.5) * 6.8 + (layer(x, y, 16) - 0.5) * 1.2;
      const growth = Math.sin(2 * Math.PI * ((x / size) * 17 + bend * 0.35));
      const chasm = Math.pow(Math.max(0, growth), 6);
      const v =
        97 + (wide - 0.5) * 45 + (mid - 0.5) * 18 - chasm * 42 + fine * 17;
      const r = v * 1.04,
        g = v * 0.84,
        b = v * 0.65,
        h = 0.55 + mid * 0.09 + fine * 0.065 - chasm * 0.21;
      const id = k * 4;
      diffuse[id] = r;
      diffuse[id + 1] = g;
      diffuse[id + 2] = b;
      diffuse[id + 3] = 255;
      height[k] = h;
    }
  const normals = new Uint8ClampedArray(size * size * 4);
  const strength = 2.0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const n = (y * size + x) * 4;
      const dx =
        (height[y * size + ((x - 1) & 255)] -
          height[y * size + ((x + 1) & 255)]) *
        strength;
      const dy =
        (height[((y - 1) & 255) * size + x] -
          height[((y + 1) & 255) * size + x]) *
        strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      normals[n] = 127.5 + 127.5 * dx * inv;
      normals[n + 1] = 127.5 - 127.5 * dy * inv;
      normals[n + 2] = 127.5 + 127.5 * inv;
      normals[n + 3] = 255;
    }
  const texture = (pixels, color) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas
      .getContext("2d")
      .putImageData(new ImageData(pixels, size, size), 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  return { map: texture(diffuse, true), normalMap: texture(normals, false) };
}

export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d"),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.12, "rgba(255,255,255,.84)");
  grad.addColorStop(0.35, "rgba(255,255,255,.36)");
  grad.addColorStop(0.68, "rgba(255,255,255,.08)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function createMineMaterials() {
  const loader = new THREE.TextureLoader();
  const surface = (color, normal, rough) => {
    const load = (url, space) => {
      const t = loader.load(url);
      t.colorSpace = space;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      return t;
    };
    return {
      map: load(color, THREE.SRGBColorSpace),
      normalMap: load(normal, THREE.NoColorSpace),
      roughnessMap: load(rough, THREE.NoColorSpace),
    };
  };
  const slate = surface(floorColor, floorNormal, floorRough),
    rock = surface(cliffColor, cliffNormal, cliffRough),
    wood = makeOak();
  const basic = (color, roughness = 0.7, metalness = 0.0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const materials = {
    floor: new THREE.MeshStandardMaterial({
      ...slate,
      vertexColors: true,
      roughness: 0.67,
      metalness: 0.1,
      normalScale: new THREE.Vector2(0.84, 0.84),
    }),
    rock: new THREE.MeshStandardMaterial({
      ...rock,
      roughness: 0.76,
      metalness: 0.09,
      normalScale: new THREE.Vector2(0.8, 0.8),
      flatShading: true,
    }),
    wood: new THREE.MeshStandardMaterial({
      ...wood,
      roughness: 0.8,
      metalness: 0.015,
    }),
    iron: basic(0x454a48, 0.44, 0.65),
    steel: basic(0x828e8a, 0.36, 0.68),
    copper: basic(0xa47a46, 0.52, 0.52),
    coarse: basic(0x454844, 0.9, 0.04),
    leather: basic(0x4a3327, 0.84),
    rope: basic(0x877358, 0.87),
    dark: basic(0x252b29, 0.64, 0.3),
    gear: basic(0x5f5849, 0.52, 0.56),
    gold: basic(0xb39452, 0.39, 0.55),
    black: basic(0x12191a, 0.85, 0.05),
    amber: new THREE.MeshStandardMaterial({
      color: 0xffad44,
      emissive: 0xff941f,
      emissiveIntensity: 2.7,
      roughness: 0.3,
    }),
    pale: new THREE.MeshStandardMaterial({
      color: 0xffecae,
      emissive: 0xffcf7b,
      emissiveIntensity: 2.1,
    }),
    mineral: new THREE.MeshStandardMaterial({
      color: 0x7caca5,
      emissive: 0x234941,
      emissiveIntensity: 0.32,
      roughness: 0.35,
      metalness: 0.22,
      flatShading: true,
    }),
    puddle: new THREE.MeshStandardMaterial({
      color: 0x283b3a,
      roughness: 0.12,
      metalness: 0.32,
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
    }),
  };
  return {
    materials,
    dispose() {
      Object.values(materials).forEach((m) => m.dispose());
      for (const surface of [slate, rock, wood]) {
        surface.map.dispose();
        surface.normalMap.dispose();
        surface.roughnessMap?.dispose();
      }
    },
  };
}
