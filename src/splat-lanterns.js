// Lanterns light nearby stone in world space. Stop a ray at the first wall so
// the two sides of a thin gallery can have different pools of light.
import { bellBrazier } from "./splat-bell-workings.js";
import { objectiveLights } from "./splat-objectives.js";

const key = (x, z) => Math.round(x) + "," + Math.round(z);
function reaches(tiles, lamp, x, z, wallEnd = false) {
  const dx = x - lamp.x,
    dz = z - lamp.z,
    steps = Math.ceil(Math.hypot(dx, dz) * 4);
  for (let i = 1; i <= steps; i++) {
    const ix = Math.round(lamp.x + (dx * i) / steps),
      iz = Math.round(lamp.z + (dz * i) / steps);
    if (tiles[iz]?.[ix] === ".") continue;
    return wallEnd && ix === Math.round(x) && iz === Math.round(z);
  }
  return true;
}

export function planLanterns(run, well, rng, mix) {
  const fixtures = [];
  for (const device of run.devices) {
    const lights = device.kind === "bell" ? [bellBrazier(well)] : objectiveLights(device, well);
    for (const [index, lamp] of lights.entries()) {
      const lift = device.kind === "lift";
      const f = {
        ...lamp,
        index,
        lift,
        id: device.id,
        owner: key(device.x, device.y),
        mount: lift || device.kind === "bell" ? key(well.x, well.z) : key(device.x, device.y),
        patches: [],
        level: 0,
      };
      const radius = lift ? 2.62 : 2.28;
      for (let j = -7; j <= 7; j++) {
        for (let i = -7; i <= 7; i++) {
          const x = f.x + (i + (j % 2) * 0.28) * 0.38,
            z = f.z + j * 0.38;
          const d = Math.hypot(x - f.x, z - f.z);
          if (d >= radius || !reaches(run.tiles, f, x, z)) continue;
          const a = (1 - (d * d) / (radius * radius)) ** 2;
          f.patches.push({
            x,
            z,
            key: key(x, z),
            rx: 0.67,
            rz: 0.65,
            angle: 0.13,
            color: mix(0xb07044, 0xffc176, a * 0.84),
            opacity: 0.255 * a,
          });
        }
      }
      for (let i = 0; i < 16; i++) {
        const x = f.x + (rng() - 0.5) * 2.48,
          z = f.z + (rng() - 0.5) * 2.04;
        if (!reaches(run.tiles, f, x, z)) continue;
        const d = Math.hypot(x - f.x, z - f.z);
        f.patches.push({
          x,
          z,
          key: key(x, z),
          rx: 0.065 + rng() * 0.17,
          rz: 0.014 + rng() * 0.012,
          angle: 0.64,
          color: mix(0xbd8656, 0xffda91, Math.max(0, 1 - d)),
          opacity: 0.4 / (1 + d),
        });
      }
      fixtures.push(f);
    }
  }
  return fixtures;
}

const intensities = [0, 0.28, 0.54, 0.69, 1];
export function winchMask(devices) {
  return devices
    .filter((d) => d.kind === "winch")
    .reduce((mask, d, i) => {
      const bit = d.id === "counterweight-a" ? 1 : d.id === "counterweight-b" ? 2 : 1 << i;
      return d.active ? mask | bit : mask;
    }, 0);
}
export function lanternLevel(f, mask, active) {
  if (f.lift) return active || mask & (1 << f.index) ? 4 : f.index === 0 ? 2 : 1;
  return active ? 4 : 3;
}
export function drawLanternLight(brush, f, view, t) {
  if (!f.level || !view.contains(f.x, f.z, 3)) return;
  const pulse = 0.966 + 0.024 * Math.sin(t * 3.3 + f.x) + 0.01 * Math.sin(t * 7.5 + f.z);
  const heat = intensities[f.level] * pulse;
  for (const p of f.patches) {
    if (!view.known.has(p.key)) continue;
    brush.splat(p.x, 0.028, p.z, p.rx, 0.022, p.rz, p.color, {
      layer: 0.93,
      opacity: p.opacity * heat,
      soft: p.rz > 0.1 ? 0.96 : 0.22,
      diffuse: true,
      angle: p.angle,
    });
  }
  brush.splat(f.x, f.y, f.z, 0.4, 0.46, 0.38, 0xffac5a, { soft: 0.98, diffuse: true, opacity: 0.23 * heat });
  brush.splat(f.x, f.y, f.z, 0.22, 0.26, 0.2, 0xffcc72, {
    soft: 0.91,
    diffuse: true,
    opacity: 0.23 * heat,
    bias: 0.07,
  });
}

// Cache the amber edge on the walls next to a fixture. In the steady state the
// wall playback only looks up a pigment, even for the two-lamp lift chamber.
export function bakeWallLight(wall, fixtures, tiles, mix) {
  const lamps = fixtures.filter(
    (f) => Math.hypot(f.x - wall.x, f.z - wall.z) < 3.15 && reaches(tiles, f, wall.x, wall.z, true),
  );
  if (!lamps.length) return;
  // Only the strongest fixture on this section of rock owns its warm edge.
  lamps.sort((a, b) => Math.hypot(a.x - wall.x, a.z - wall.z) - Math.hypot(b.x - wall.x, b.z - wall.z));
  const lamp = lamps[0],
    colors = [];
  for (const strength of intensities) {
    if (!strength) {
      colors.push(null);
      continue;
    }
    colors.push(
      Uint32Array.from(wall.marks, ([x, y, z, , , , color]) => {
        const d2 = (x - lamp.x) ** 2 + (z - lamp.z) ** 2 + (y - lamp.y) ** 2 * 0.72;
        const heat = Math.max(0, 1 - d2 / 9) ** 2 * strength;
        return mix(color, 0xdd9b62, 0.59 * heat);
      }),
    );
  }
  wall.light = { lamp, colors };
}
