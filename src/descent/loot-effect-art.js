// All artwork is in the same 32-pixel world coordinates as the figures.
function crystal(ctx, x, y, radius, height) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x - radius, y);
  ctx.closePath();
  ctx.fillStyle = "#63cbdf";
  ctx.fill();
  ctx.fillStyle = "#e3ffff";
  ctx.fillRect(x - 1, y - height + 1, 1, height);
}

export function drawFrost(ctx, x, y) {
  crystal(ctx, x * 32 + 9, y * 32 + 20, 2, 4);
  crystal(ctx, x * 32 + 23, y * 32 + 15, 2, 3);
}

function drawArc(ctx, hit, fromShard) {
  const x = hit.fromX * 32 + 16, y = hit.fromY * 32 + 16;
  const dx = (hit.x - hit.fromX) * 32, dy = (hit.y - hit.fromY) * 32;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length * 4, ny = dx / length * 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx * 0.34 + nx, y + dy * 0.34 + ny);
  ctx.lineTo(x + dx * 0.58 - nx, y + dy * 0.58 - ny);
  ctx.lineTo(x + dx, y + dy);
  ctx.strokeStyle = fromShard ? "#6ba6e5" : "#80b7cd";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = fromShard ? "#fff1ae" : "#e6fbff";
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawLootEffects(ctx, frames, time) {
  ctx.save();
  for (const event of frames) {
    const age = time - event.start;
    if (event.type === "shatter" && age >= 0 && age < 340) {
      const progress = age / 340;
      ctx.globalAlpha = 1 - progress;
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        const radius = 3 + progress * 17;
        crystal(ctx, event.x * 32 + 16 + Math.cos(angle) * radius,
          event.y * 32 + 16 + Math.sin(angle) * radius, 2, 3);
      }
    }
    if (event.type !== "hit") continue;
    if (event.kind === "shard" && age >= 45 && age < 305) {
      const flight = (age - 45) / 260;
      ctx.globalAlpha = 1;
      const dx = (event.x - event.fromX) * 32, dy = (event.y - event.fromY) * 32;
      const x = event.fromX * 32 + 16 + dx * flight, y = event.fromY * 32 + 16 + dy * flight;
      ctx.fillStyle = "#3192b5";
      ctx.fillRect(Math.round(x - dx * 0.08), Math.round(y - dy * 0.08), 3, 3);
      crystal(ctx, x, y, 3, 5);
    }
    if (event.kind === "lightning") {
      const fromShard = event.via === "shatter";
      const flash = age - (fromShard ? 215 : 0);
      if (flash >= 0 && flash < 245) {
        ctx.globalAlpha = 1 - flash / 310;
        drawArc(ctx, event, fromShard);
      }
    }
  }
  ctx.restore();
}
