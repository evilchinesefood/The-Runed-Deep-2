// Shapes are rasterized on the game's pixel grid, even on a high-DPI canvas.
export function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

export function shape(c, points, color) {
  const ys = points.map((point) => point[1]);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  c.fillStyle = color;
  for (let y = top; y < bottom; y++) {
    const crossings = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y + 0.5 && y + 0.5 < y2) || (y2 <= y + 0.5 && y + 0.5 < y1)) {
        crossings.push(x1 + ((x2 - x1) * (y + 0.5 - y1)) / (y2 - y1));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const left = Math.round(crossings[i]);
      c.fillRect(left, y, Math.round(crossings[i + 1]) - left, 1);
    }
  }
}

export function stroke(c, x, y, endX, endY, color, thickness = 1) {
  const steps = Math.max(1, Math.abs(endX - x), Math.abs(endY - y));
  c.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    c.fillRect(
      Math.round(x + ((endX - x) * i) / steps),
      Math.round(y + ((endY - y) * i) / steps),
      thickness,
      thickness,
    );
  }
}

export function noise(x, y, salt = 0) {
  let n = (Math.imul(x + salt, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function glow(c, x, y, radius, color) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, "rgba(255,164,65,0)");
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
