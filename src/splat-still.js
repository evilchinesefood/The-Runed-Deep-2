// A one-shot renderer for the camp when WebGL is unavailable. Projecting and
// sorting remain shared with the mine. Only the final composite runs on CPU.
import { createProjectedBrush } from "./splat-brush.js";
const grain = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const density = Float32Array.from({ length: 256 }, (_, i) => (Math.exp((-4.2 * i) / 255) - 0.0149956) / 0.9850044);
export function createStillBrush(ctx, camera) {
  return createProjectedBrush(camera, {
    paint({ width, height }, marks, count, stride) {
      const frame = ctx.createImageData(width, height),
        pixels = frame.data;
      for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = 11;
        pixels[i + 1] = 16;
        pixels[i + 2] = 25;
        pixels[i + 3] = 255;
      }
      for (let i = 0; i < count * stride; i += stride) {
        const x = width * 0.5 + marks[i],
          y = height * 0.5 - marks[i + 1];
        const rx = marks[i + 2],
          cross = marks[i + 3],
          ry = marks[i + 4];
        const rgb = [marks[i + 5] * 255, marks[i + 6] * 255, marks[i + 7] * 255];
        const opacity = marks[i + 8],
          soft = marks[i + 9],
          spread = soft < 0 ? -soft - 1 : soft;
        const strength = 74 + (3.6 - 74) * spread;
        const extent = Math.hypot(cross, ry);
        const bottom = Math.min(height - 1, Math.ceil(y + extent)),
          right = Math.min(width - 1, Math.ceil(x + rx));
        for (let py = Math.max(0, Math.floor(y - extent)); py <= bottom; py++) {
          for (let px = Math.max(0, Math.floor(x - rx)); px <= right; px++) {
            const a = (px + 0.5 - x) / rx,
              b = (y - py - 0.5 - cross * a) / ry,
              r = a * a + b * b;
            if (r >= 1) continue;
            let alpha = (1 - Math.exp(-strength * density[Math.round(r * 255)])) * opacity;
            if (soft >= 0) {
              const rank = (grain[(px & 3) + 4 * ((height - 1 - py) & 3)] + 0.5) / 16;
              alpha = alpha * 0.36 + (Math.floor(alpha * 8 + rank) / 8) * 0.64;
            }
            const index = (py * width + px) * 4;
            for (let c = 0; c < 3; c++) pixels[index + c] += (rgb[c] - pixels[index + c]) * alpha;
          }
        }
      }
      ctx.putImageData(frame, 0, 0);
    },
  });
}
