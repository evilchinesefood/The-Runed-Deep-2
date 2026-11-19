import { itemArtRows } from "./item-art.js";

const colors = {
  common: 0xc7cabc,
  magic: 0x87c4d2,
  rare: 0xd1a9e6,
  legendary: 0xffc36d,
};

export function createLootReveals() {
  let drops = [];
  function update(events, changed, now) {
    if (changed) drops = [];
    for (const e of events) {
      if (e.type !== "loot") continue;
      const neighbours = drops.filter(
        (d) => now - d.start < 1.4 && d.x === e.x && d.z === e.y,
      );
      const index = neighbours.length;
      drops.push({
        x: e.x,
        z: e.y,
        start: now,
        offset: index ? Math.ceil(index / 2) * (index % 2 ? 0.52 : -0.52) : 0,
        art: itemArtRows(e.item),
        color: colors[e.item.rarity] ?? colors.common,
      });
    }
  }
  function draw(brush, view, now) {
    if (!drops.length) return;
    const duration = 2.5;
    drops = drops.filter((d) => now - d.start < duration);
    for (const drop of drops) {
      if (!view.contains(drop.x, drop.z, 2)) continue;
      const age = now - drop.start;
      const rise = Math.min(1, age / 0.35);
      const height =
        0.85 + 0.45 * (1 - (1 - rise) ** 2) + 0.15 * Math.sin(Math.PI * rise);
      const opacity = Math.max(
        0,
        Math.min(1, age * 13, (duration - age) / 0.5),
      );
      const opts = { soft: 0.12, opacity, bias: 0.17 };
      const unit = 0.021;
      const { rows, height: artHeight } = drop.art;
      for (const [x, y, width, rgb] of rows) {
        const pieces = Math.ceil(width / 3);
        const step = width / pieces;
        for (let i = 0; i < pieces; i++) {
          const mid = x - (width - step) / 2 + i * step;
          brush.stamp(
            drop.x,
            height,
            drop.z,
            drop.offset + mid * unit,
            (y - artHeight / 2) * unit,
            step * unit * 0.56,
            unit * 0.65,
            rgb,
            opts,
          );
        }
      }
      // Two small glints communicate the rarity without covering the dropped gear.
      const flicker = Math.max(0, 1 - age / 1.65);
      if (flicker > 0)
        for (const sign of [-1, 1]) {
          const x = drop.offset + sign * (0.32 + 0.12 * age);
          const y = sign * 0.13 + 0.08 * rise;
          const glint = { soft: 0.15, opacity: opacity * flicker, bias: 0.18 };
          brush.stamp(
            drop.x,
            height,
            drop.z,
            x,
            y,
            0.062,
            0.016,
            drop.color,
            glint,
          );
          brush.stamp(
            drop.x,
            height,
            drop.z,
            x,
            y,
            0.016,
            0.075,
            drop.color,
            glint,
          );
        }
    }
  }
  return { update, draw };
}
