// The mine ships with local, color-graded photogrammetry. See materials/CREDITS.md.
import * as THREE from "three";
import floorColor from "./materials/slate-color.webp";
import floorNormal from "./materials/slate-normal.webp";
import floorRough from "./materials/slate-rough.webp";
import boulderColor from "./materials/boulder-color.webp";
import boulderNormal from "./materials/boulder-normal.webp";
import boulderRough from "./materials/boulder-rough.webp";
import timberColor from "./materials/oak-color.webp";
import timberNormal from "./materials/oak-normal.webp";
import timberRough from "./materials/oak-rough.webp";
import ironColor from "./materials/iron-color.webp";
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
    wood = surface(timberColor, timberNormal, timberRough),
    boulder = surface(boulderColor, boulderNormal, boulderRough);
  const metalMap = loader.load(ironColor);
  metalMap.colorSpace = THREE.SRGBColorSpace;
  metalMap.wrapS = metalMap.wrapT = THREE.RepeatWrapping;
  const basic = (color, roughness = 0.7, metalness = 0.0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const materials = {
    floor: new THREE.MeshStandardMaterial({
      ...slate,
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.025,
      normalScale: new THREE.Vector2(0.48, 0.48),
    }),
    crag: new THREE.MeshStandardMaterial({
      ...boulder,
      roughness: 0.58,
      metalness: 0.07,
      normalScale: new THREE.Vector2(0.89, 0.89),
      envMapIntensity: 0.82,
    }),
    staves: new THREE.MeshStandardMaterial({
      ...wood,
      roughness: 0.75,
      metalness: 0.03,
    }),
    brass: basic(0xa58b5c, 0.61, 0.4),
    fungus: basic(0x8b7663, 0.9, 0.03),
    moss: basic(0x414c33, 0.85, 0.01),
    glass: new THREE.MeshStandardMaterial({
      color: 0xffbd63,
      emissive: 0xff8e23,
      emissiveIntensity: 1.04,
      metalness: 0.05,
      roughness: 0.17,
    }),
    rock: new THREE.MeshStandardMaterial({
      ...rock,
      roughness: 0.62,
      metalness: 0.09,
      normalScale: new THREE.Vector2(0.8, 0.8),
      flatShading: true,
    }),
    wood: new THREE.MeshStandardMaterial({
      ...wood,
      roughness: 0.71,
      metalness: 0.025,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0xb2b7b3,
      map: metalMap,
      roughness: 0.48,
      metalness: 0.64,
    }),
    steel: basic(0x828e8a, 0.36, 0.68),
    copper: basic(0xa47a46, 0.52, 0.52),
    coarse: basic(0x454844, 0.9, 0.04),
    leather: basic(0x4a3327, 0.84),
    rope: basic(0x877358, 0.87),
    dark: basic(0x252b29, 0.64, 0.3),
    gear: new THREE.MeshStandardMaterial({
      color: 0xbcab8b,
      map: metalMap,
      roughness: 0.52,
      metalness: 0.64,
    }),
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
      color: 0x4a5351,
      vertexColors: true,
      roughness: 0.12,
      metalness: 0.32,
      transparent: true,
      opacity: 0.53,
      depthWrite: false,
    }),
  };
  return {
    materials,
    dispose() {
      Object.values(materials).forEach((m) => m.dispose());
      metalMap.dispose();
      for (const surface of [slate, rock, wood, boulder]) {
        surface.map.dispose();
        surface.normalMap.dispose();
        surface.roughnessMap?.dispose();
      }
    },
  };
}
