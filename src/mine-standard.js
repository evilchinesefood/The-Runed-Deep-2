import * as THREE from "three";
import clothURL from "./materials/ironvein-standard.webp";

function clothGeometry() {
  const cols = 22,
    rows = 26;
  const mesh = new THREE.PlaneGeometry(0.85, 1.52, cols, rows);
  const p = mesh.attributes.position,
    uv = mesh.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      v = 1 - uv.getY(i);
    const fold =
      Math.sin(x * 19 - v * 1.6) * 0.017 + Math.sin(x * 8 + v * 2.1) * 0.041;
    p.setXYZ(
      i,
      x + 0.028 * v * v * Math.sin(v * 3),
      p.getY(i) - 0.033 * (1 - Math.abs(x / 0.425)) * Math.exp(-v * 4),
      fold * (0.25 + 0.75 * v) + 0.018 * v * v,
    );
  }
  mesh.computeVertexNormals();
  return mesh;
}

function wallMount(run, room, lanterns) {
  if (!room) return null;
  // Choose an inward-facing solid wall on the camera-left side of the room.
  // The central tracks and every device cell remain open.
  const options = [];
  for (let z = room.y + 1; z < room.y + room.h - 1; z++) {
    for (let x = room.x; x < room.cx; x++) {
      if (run.tiles[z][x] !== "." || run.tiles[z][x - 1] !== "#") continue;
      const pos = { x: x - 0.17, z: z + 0.03, cell: x + "," + z };
      if (run.devices.some((d) => Math.hypot(d.x - pos.x, d.y - pos.z) < 1.25))
        continue;
      const clearance = Math.min(
        3,
        ...lanterns.map((l) => Math.hypot(l.x - pos.x, l.z - pos.z)),
      );
      if (clearance < 0.65) continue;
      options.push({
        ...pos,
        score: Math.min(1.4, clearance) - Math.abs(z - room.cy) * 0.08,
      });
    }
  }
  return options.sort((a, b) => b.score - a.score)[0];
}

export function createMineStandards(scene) {
  const textile = new THREE.TextureLoader().load(clothURL);
  textile.colorSpace = THREE.SRGBColorSpace;
  textile.anisotropy = 4;
  const cloth = new THREE.MeshStandardMaterial({
    map: textile,
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
    alphaTest: 0.45,
  });
  const iron = new THREE.MeshStandardMaterial({
    color: 0x63564a,
    roughness: 0.65,
    metalness: 0.64,
  });
  const fabric = clothGeometry(),
    shaft = new THREE.CylinderGeometry(0.018, 0.018, 0.97, 10),
    pin = new THREE.CylinderGeometry(0.021, 0.024, 0.3, 9),
    loop = new THREE.TorusGeometry(0.051, 0.009, 6, 12);
  const panels = [];
  function piece(root, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    return m;
  }
  return {
    build(run, lanterns) {
      for (const panel of panels) panel.root.removeFromParent();
      panels.length = 0;
      for (const landmark of ["lift", "chest"]) {
        const device = run.devices.find((d) => d.kind === landmark);
        const room = run.rooms.find(
          (r) =>
            device &&
            device.x >= r.x &&
            device.x < r.x + r.w &&
            device.y >= r.y &&
            device.y < r.y + r.h,
        );
        const pos = wallMount(run, room, lanterns);
        if (!pos || panels.some((panel) => panel.cell === pos.cell)) continue;
        const root = new THREE.Group();
        root.position.set(pos.x, 0, pos.z);
        root.rotation.y = Math.PI / 2;
        root.scale.setScalar(landmark === "lift" ? 1 : 0.85);
        piece(root, shaft, iron, 0, 1.94, 0.018).rotation.z = Math.PI / 2;
        for (const x of [-0.34, 0.34]) {
          piece(root, pin, iron, x, 1.95, -0.1).rotation.x = Math.PI / 2;
          piece(root, loop, iron, x, 1.91, 0.028);
        }
        piece(root, fabric, cloth, 0, 1.14, 0.035);
        root.visible = false;
        scene.add(root);
        panels.push({ root, cell: pos.cell });
      }
    },
    sync(run) {
      for (const { root, cell } of panels)
        root.visible = run.explored.includes(cell);
    },
    dispose() {
      for (const p of panels) p.root.removeFromParent();
      for (const r of [fabric, shaft, pin, loop, cloth, iron, textile])
        r.dispose();
    },
  };
}
