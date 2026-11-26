import { box, shape, stroke } from "./pixels.js";

// Three ranks of silver pipes rise from a carved wind chest. Light is
// concentrated at their mouths so it never overlaps a tile under threat.
export function drawStormOrgan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const rect = (px, py, w, h, color) => box(ctx, px, py, w, h, color);
  const line = (ax, ay, bx, by, color) => stroke(ctx, ax, ay, bx, by, color);
  const shadow = "#24313f", tin = "#829aab", glint = "#d2e4ec", oak = "#5e4c46";
  // A taller centre tower and two leaning wings give the organ its skyline.
  const tops = [13, 18, 23, 28, 14, 5, 14, 28, 23, 18, 13];
  for (const [i, top] of tops.entries()) {
    const px = 13 + i * 6;
    rect(px, top, 6, 42 - top, shadow);
    rect(px + 1, top + 2, 4, 38 - top, tin);
    rect(px + 1, top + 3, 1, 35 - top, glint);
    rect(px, top, 5, 1, glint);
    rect(px + 1, top + 1, 3, 1, "#52657c");
    shape(ctx, [[px+1,33],[px+4,30],[px+4,34],[px+1,34]], "#31465e");
    rect(px+1, 34, 3, 1, "#9cdde3");
  }
  shape(ctx, [[8,37],[23,40],[35,39],[45,35],[57,39],[71,40],[85,37],[82,48],[12,48]], oak);
  line(10,38,25,41,"#b59c81");
  line(25,41,45,36,"#b59c81");
  line(45,36,70,41,"#a18c76");
  line(70,41,84,38,"#c1b0a0");
  rect(13,45,68,10,"#363342");
  for (const side of [15,64]) {
    rect(side,44,13,10,oak);
    for (const dx of [2,5,8]) rect(side+dx,46,1,6,"#ac9179");
  }
  rect(30,43,32,6,shadow);
  for (let px=31; px<62; px+=3) {
    rect(px,44,2,4,"#c9d3d2");
    if (px%4) rect(px+1,44,1,2,"#465463");
  }
  rect(12,55,70,3,oak);
  rect(10,58,74,3,shadow);
  rect(10,58,74,1,"#9fabb2");
  ctx.restore();
}
