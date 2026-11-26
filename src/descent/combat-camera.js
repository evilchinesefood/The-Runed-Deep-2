// Keep the hero centered until a visible foe would leave the board. With
// enemies on both sides, zoom only as far as a usable combat tile allows.
export function combatCamera(hero, foes, columns, rows, width, height, normalTile) {
  let minX = hero.x, maxX = hero.x, minY = hero.y, maxY = hero.y;
  for (const foe of foes) {
    minX = Math.min(minX, foe.x);
    maxX = Math.max(maxX, foe.x);
    minY = Math.min(minY, foe.y);
    maxY = Math.max(maxY, foe.y);
  }
  const fit = Math.floor(Math.min(width / (maxX - minX + 1), height / (maxY - minY + 1)));
  const tile = foes.length ? Math.min(normalTile, Math.max(32, fit)) : normalTile;
  function offset(c, min, max, count, size) {
    if (count * tile <= size) return Math.round((size - count * tile) / 2);
    let origin = size / 2 - (c + 0.5) * tile;
    if ((max - min + 1) * tile <= size) {
      origin = Math.max(-min * tile, Math.min(size - (max + 1) * tile, origin));
    }
    return Math.round(Math.max(size - count * tile, Math.min(0, origin)));
  }
  const left = offset(hero.x, minX, maxX, columns, width);
  const top = offset(hero.y, minY, maxY, rows, height);
  const indicators = [];
  for (const foe of foes) {
    const x = left + (foe.x + 0.5) * tile, y = top + (foe.y + 0.5) * tile;
    if (x >= 0 && x < width && y >= 0 && y < height) continue;
    const dx = x < 0 ? -1 : Number(x >= width), dy = y < 0 ? -1 : Number(y >= height);
    indicators.push({foe, dx, dy, x: Math.max(14, Math.min(width - 14, x)), y: Math.max(14, Math.min(height - 14, y))});
  }
  return {tile, left, top, indicators};
}

export function drawEnemyIndicators(ctx, view) {
  ctx.save();
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  for (const mark of view.indicators) {
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(Math.atan2(mark.dy, mark.dx));
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#24141d";
    ctx.stroke();
    ctx.fillStyle = "#ff967c";
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
