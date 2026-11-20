export const deviceMarks = {
  chest: { name: "Supply cache", glyph: "◆", color: "#e7bd73" },
  winch: { name: "Chain winch", glyph: "◇", color: "#f69c50" },
  lift: { name: "Lower lift", glyph: "↑", color: "#b3b6f0" },
  bell: { name: "Trapped bell", glyph: "♪", color: "#e1aa61" },
};
export function mapLegend(run) {
  const kinds = new Set(run.devices.map((d) => d.kind));
  const entries = [
    { name: "You", glyph: "◆", color: "#abf6e8" },
    ...Object.entries(deviceMarks)
      .filter(([kind]) => kinds.has(kind))
      .map(([, mark]) => mark),
    { name: "Enemy", glyph: "■", color: "#ee7b67" },
  ];
  return entries
    .map(
      ({ name, glyph, color }) =>
        `<span style="color:${color}">${glyph} ${name}</span>`,
    )
    .join("");
}

// Rotate the survey to match the game camera: north-west is up on screen.
export function drawMap(canvas, run, mini = false) {
  if (!canvas || !run) return;
  const ctx = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const seen = new Set(run.explored);
  const coords = run.explored.map((key) => key.split(",").map(Number));
  const project = (x, y) => [x - y, (x + y) * 0.64];
  const points = coords.map(([x, y]) => project(x, y));
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const spanX = Math.max(8, Math.max(...xs) - Math.min(...xs)),
    spanY = Math.max(6, Math.max(...ys) - Math.min(...ys));
  const k = mini
    ? 4.7
    : Math.min(13, (w - 50) / (spanX + 2), (h - 36) / (spanY + 2));
  const [mx, my] = mini
    ? project(run.player.x, run.player.y)
    : [
        (Math.max(...xs) + Math.min(...xs)) / 2,
        (Math.max(...ys) + Math.min(...ys)) / 2,
      ];
  const screen = (x, y) => {
    const [a, b] = project(x, y);
    return [w / 2 + (a - mx) * k, h / 2 + (b - my) * k];
  };
  function diamond(x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.66);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x, y + s * 0.66);
    ctx.lineTo(x - s, y);
    ctx.closePath();
    ctx.fill();
  }
  for (const [x, y] of coords) {
    const [a, b] = screen(x, y);
    diamond(a, b, k * 0.95, run.tiles[y][x] === "." ? "#53615c" : "#292f2e");
  }
  for (const d of run.devices) {
    if (!seen.has(d.x + "," + d.y)) continue;
    const [a, b] = screen(d.x, d.y);
    diamond(
      a,
      b,
      mini ? 4.3 : 7,
      d.active ? "#72908c" : deviceMarks[d.kind].color,
    );
    if (!mini && !d.active) {
      ctx.fillStyle = "#101719";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(deviceMarks[d.kind].glyph, a, b);
    }
  }
  for (const e of run.enemies) {
    if (
      Math.max(Math.abs(run.player.x - e.x), Math.abs(run.player.y - e.y)) >
        6 ||
      !seen.has(e.x + "," + e.y)
    )
      continue;
    const [a, b] = screen(e.x, e.y);
    ctx.fillStyle = "#ee7b67";
    ctx.fillRect(a - 2, b - 2, 4, 4);
  }
  const [a, b] = screen(run.player.x, run.player.y);
  ctx.shadowColor = "#95ece5";
  ctx.shadowBlur = 6;
  diamond(a, b, mini ? 4.4 : 7, "#abf6e8");
  ctx.shadowBlur = 0;
}
