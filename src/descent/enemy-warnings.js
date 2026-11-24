// One warning per threatened tile, even when several attacks overlap.
export function warningTiles(enemies, canSee) {
  const tiles = new Map();
  for (const enemy of enemies) {
    for (const tile of enemy.intent?.tiles ?? []) {
      if (canSee(tile.x, tile.y)) tiles.set(tile.x + "," + tile.y, tile);
    }
  }
  return [...tiles.values()];
}

export function warningText(enemies, hero) {
  const ready = enemies.filter(e => e.intent);
  if (!ready.length) return null;
  const incoming = ready.find(e => e.intent.tiles.some(t => t.x === hero.x && t.y === hero.y));
  const first = incoming ?? ready[0];
  return {
    title: first.name + " · " + first.intent.label,
    hint: (incoming ? "Move off the marked tiles" : "Keep clear of marked tiles") +
      (ready.length > 1 ? " · " + ready.length + " attacks" : ""),
  };
}

export function drawWarningTiles(ctx, tiles) {
  ctx.save();
  for (const tile of tiles) {
    const x = tile.x * 32, y = tile.y * 32;
    ctx.fillStyle = "#de5b2952";
    ctx.fillRect(x + 1, y + 1, 30, 30);
    ctx.strokeStyle = "#ffd79695";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let n = 5; n <= 55; n += 7) {
      ctx.moveTo(x + Math.max(3, n - 28), y + Math.min(28, n - 3));
      ctx.lineTo(x + Math.min(28, n - 3), y + Math.max(3, n - 28));
    }
    ctx.stroke();
    // Bright L-shaped corners remain visible around a hero or a loot sprite.
    ctx.beginPath();
    for (const dx of [1, -1]) for (const dy of [1, -1]) {
      const cx = x + (dx === 1 ? 2 : 30), cy = y + (dy === 1 ? 2 : 30);
      ctx.moveTo(cx + dx * 6, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * 6);
    }
    ctx.strokeStyle = "#411f1c";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#ffe1a4";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWindupBadge(ctx, x, y) {
  ctx.fillStyle = "#261e24";
  ctx.fillRect(x + 22, y + 2, 9, 12);
  ctx.fillStyle = "#fff0ad";
  ctx.fillRect(x + 25, y + 3, 3, 6);
  ctx.fillRect(x + 25, y + 10, 3, 2);
}

// The impact animation uses the original aim and release footprint, including misses.
export function drawEnemyReleases(ctx, frames, time) {
  for (const frame of frames) {
    if (frame.type !== "release") continue;
    const t = (time - frame.start) / 320;
    if (t < 0 || t >= 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    const aim = frame.aim;
    if (aim && frame.attack === "slinger") {
      const travel = Math.min(1, t * 2.5);
      const x = (frame.x + (aim.x - frame.x) * travel) * 32 + 16;
      const y = (frame.y + (aim.y - frame.y) * travel) * 32 + 16;
      ctx.fillStyle = "#352c28";
      ctx.fillRect(x - 3, y - 3, 6, 6);
      ctx.fillStyle = "#ffe9a4";
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    for (const tile of frame.tiles) {
      const x = tile.x * 32 + 16, y = tile.y * 32 + 16;
      const reach = 2 + 9 * t;
      ctx.strokeStyle = "#ffcb88";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
        ctx.moveTo(x + dx * reach, y + dy * reach);
        ctx.lineTo(x + dx * (reach + 3), y + dy * (reach + 3));
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
