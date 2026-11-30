// Draw at one game pixel per canvas unit. The camera owns the final scaling.
import { box, shape, stroke, noise, glow } from "./pixels.js";
import { townDoors } from "./town-layout.js";
import { drawLandmark, lamp } from "./landmarks.js";
import { drawMineDetails, paintMine, roomArtRevision } from "./room-terrain.js";

const SIZE = 32;
let townScenery, mineScenery;

function grass(c, x, y, tx, ty) {
  box(c, x, y, SIZE, SIZE, "#3b5049");
  // Broad patches follow world coordinates so turf continues across tile seams.
  for (let dy = 0; dy < SIZE; dy += 4) {
    for (let dx = 0; dx < SIZE; dx += 4) {
      const wave = Math.cos((x + dx) / 32) + Math.sin((y + dy) / 27 + (x + dx) / 63);
      const tone = wave + noise(x + dx, y + dy, 14) * .4;
      if (tone > .4 || tone < -.45)
        box(c, x + dx, y + dy, 4, 4, tone > .4 ? "#40554b" : "#394c46");
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = x + 2 + Math.floor(noise(tx, ty, k * 23) * 27);
    const b = y + 3 + Math.floor(noise(ty, tx, k * 19) * 26);
    box(c, a, b, 3, 1, "#30433d");
    box(c, a + 1, b - 2, 1, 2, k === 1 ? "#758063" : "#596c55");
    if (k === 1 && noise(tx, ty, 130) > .78) {
      box(c, a + 1, b - 3, 2, 1, "#b6a378");
      box(c, a + 4, b - 1, 1, 1, "#9b946d");
    }
  }
}

function cobbles(c, x, y, tx, ty, at) {
  grass(c, x, y, tx, ty);
  const paved = (dx, dy) => at(tx + dx, ty + dy) === ":" || Boolean(townDoors[at(tx + dx, ty + dy)]);
  // Clip the verge in short pixel steps, keeping shared paved edges seamless.
  c.save();
  c.beginPath();
  const north = paved(0,-1), south = paved(0,1), west = paved(-1,0), east = paved(1,0);
  for (let dy = 0; dy < SIZE; dy += 2) {
    const left = west ? 0 : 2 + Math.floor(noise(tx, y + dy, 8) * 3);
    const right = east ? SIZE : SIZE - 2 - Math.floor(noise(tx, y + dy, 4) * 3);
    if ((!north && dy < 4) || (!south && dy >= SIZE - 4)) {
      for (let dx = left; dx < right; dx += 2) {
        const inset = noise(x + dx, ty, north ? 11 : 9) * 4;
        if ((north || dy >= inset) && (south || SIZE - dy - 1 >= inset))
          c.rect(x + dx, y + dy, Math.min(2,right-dx), 2);
      }
    } else c.rect(x + left, y + dy, right - left, 2);
  }
  c.clip();
  box(c, x, y, SIZE, SIZE, "#534f48");
  const colors = ["#7f7869", "#776e64", "#847d6e", "#736f65", "#827865"];
  for (let row = 0; row < 4; row++) {
    const line = ty * 4 + row;
    for (let i = -1; i < 4; i++) {
      const column = tx * 3 + i;
      const start = Math.floor(column * SIZE / 3) + (line % 2) * 5;
      const n = noise(column, line, 50);
      const top = y + row * 8 + 1;
      const width = Math.floor((column + 1) * SIZE / 3) - Math.floor(column * SIZE / 3) - 1;
      const face = colors[Math.floor(n * colors.length)];
      box(c, start + 1, top, width - 2, 6, face);
      box(c, start, top + 1, width, 4, face);
      box(c, start + 2, top, Math.round(width * .45), 1, "#a09880");
      if (n > .65) box(c, start + width - 4, top + 4, 3, 1, "#635f55");
    }
  }
  c.restore();
}

function pine(c, x, y, tx, ty) {
  const n = noise(tx, ty, 41);
  if (n > 0.67) {
    broadleaf(c, x, y, tx, ty);
    return;
  }
  const cx = x + 14 + Math.floor(n * 5);
  const bottom = y + 27,
    height = 26 + Math.floor(noise(ty, tx, 78) * 7);
  const base = n > 0.68 ? "#284c41" : "#2b493e";
  const leaf = n > 0.68 ? "#3a6451" : "#405e49";
  const lit = n > 0.68 ? "#608168" : "#708768";
  shape(
    c,
    [
      [cx - 10, bottom - 5],
      [cx, bottom - 8],
      [cx + 18, bottom - 1],
      [cx + 17, bottom + 3],
      [cx + 1, bottom + 4],
    ],
    "rgba(23,36,30,.38)",
  );
  box(c, cx - 2, bottom - 8, 5, 11, "#443c31");
  box(c, cx - 1, bottom - 4, 1, 6, "#9b8255");
  for (let tier = 0; tier < 3; tier++) {
    const span = 14 - tier * 3,
      by = bottom - 2 - tier * 7;
    const top = bottom - height - tier * 2 + 7;
    const tips = [
      [cx, top],
      [cx + span - 3, by - 6],
      [cx + span, by - 3],
      [cx + span - 3, by - 3],
      [cx + span, by],
      [cx + 4, by - 1],
      [cx + 1, by + 1],
      [cx - 3, by - 1],
      [cx - span, by],
      [cx - span + 2, by - 3],
      [cx - span - 1, by - 2],
      [cx - span + 4, by - 8],
    ];
    shape(c, tips, "#263d36");
    shape(
      c,
      [
        [cx, top],
        [cx + span - 3, by - 5],
        [cx + 5, by - 3],
        [cx + 1, by - 4],
        [cx - 3, by - 2],
        [cx - span + 1, by - 2],
        [cx - span + 6, by - 9],
      ],
      base,
    );
    shape(
      c,
      [
        [cx, top],
        [cx + 1, top + 5],
        [cx - 2, by - 6],
        [cx - 6, by - 4],
        [cx - 5, by - 7],
        [cx - span + 3, by - 3],
      ],
      leaf,
    );
    stroke(c, cx - 1, top + 2, cx - 4, top + 6, lit);
    box(c, cx - span + 4, by - 5, 3, 1, lit);
  }
}

function broadleaf(c, x, y, tx, ty) {
  const autumn = noise(tx, ty, 88) > 0.53;
  const dark = autumn ? "#68543e" : "#364f3d",
    mid = autumn ? "#977047" : "#576a48";
  const face = autumn ? "#ac8752" : "#748656",
    rim = autumn ? "#c3a064" : "#8e9a67";
  const cx = x + 15,
    cy = y + 14;
  shape(
    c,
    [
      [cx - 10, cy + 11],
      [cx, cy + 6],
      [cx + 15, cy + 10],
      [cx + 12, cy + 15],
      [cx - 2, cy + 16],
    ],
    "rgba(23,36,30,.4)",
  );
  box(c, cx - 2, cy + 7, 4, 10, "#504133");
  box(c, cx - 2, cy + 9, 1, 8, "#aa895c");
  for (const [dx, dy, r] of [
    [0, 1, 12],
    [-6, -1, 8],
    [6, -2, 8],
    [0, -7, 7],
    [-4, -5, 6],
    [3, 1, 6],
  ]) {
    const a = cx + dx,
      b = cy + dy;
    shape(
      c,
      [
        [a - r, b - 3],
        [a - r + 4, b - r],
        [a + 2, b - r - 1],
        [a + r, b - 4],
        [a + r, b + 4],
        [a + 3, b + r],
        [a - 4, b + r],
        [a - r, b + 3],
      ],
      dark,
    );
    shape(
      c,
      [
        [a - r, b - 3],
        [a - r + 4, b - r],
        [a + 2, b - r - 1],
        [a + r - 2, b - 4],
        [a + 4, b + 3],
        [a - 3, b + 3],
      ],
      mid,
    );
    shape(
      c,
      [
        [a - r + 2, b - 4],
        [a - r + 4, b - r],
        [a + 2, b - r - 1],
        [a + 3, b - r + 2],
        [a - 3, b - 3],
      ],
      face,
    );
    box(c, a - r + 4, b - r + 1, 3, 1, rim);
  }
}

function water(c, x, y, tx, ty, at) {
  box(c, x, y, 32, 32, "#375759");
  for (let i = 0; i < 11; i++) {
    const col = Math.floor(noise(tx + i, ty) * 25),
      row = Math.floor(noise(ty + i, tx) * 30);
    box(
      c,
      x + col,
      y + row,
      3 + Math.floor(noise(i, tx, ty) * 5),
      1,
      i % 3 ? "#416768" : "#71908a",
    );
  }
  const rims = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  for (const [dx, dy] of rims) {
    if (at(tx + dx, ty + dy) === "w") continue;
    const horizontal = dy !== 0;
    for (let q = 0; q < 32; q += 4) {
      const t = Math.floor(noise(x + q, y, 13) * 4);
      const a = x + (horizontal ? q : dx > 0 ? 29 - t : 0),
        b = y + (horizontal ? (dy > 0 ? 29 - t : 0) : q);
      box(c, a, b, horizontal ? 4 : 3 + t, horizontal ? 3 + t : 4, "#66775c");
      box(
        c,
        a + (dx < 0 ? t + 1 : 0),
        b + (dy < 0 ? t + 1 : 0),
        horizontal ? 4 : 1,
        horizontal ? 1 : 4,
        "#a5a383",
      );
      if (noise(tx + q, ty, 28) > 0.7) {
        stroke(c, a + 1, b + 1, a, b - 2, "#9c9c69");
        box(c, a + 3, b - 2, 1, 3, "#787f4d");
      }
    }
  }
}

function straightRails(c, start, end) {
  for (let row = start + 3; row < end; row += 8) {
    box(c, -11, row, 23, 4, "#302f2c");
    box(c, -11, row, 23, 2, "#74604a");
    box(c, -9, row, 7, 1, "#917253");
  }
  for (const offset of [-7, 7]) {
    box(c, offset - 1, start, 3, end - start, "#343d3e");
    box(c, offset, start, 1, end - start, "#92968b");
    for (let row = start + 4; row < end; row += 8)
      box(c, offset + 1, row, 1, 1, "#a69a83");
  }
}

// In the unflipped tile the rail enters from the west and leaves to the south.
// Concentric quarter circles maintain the gauge all the way through the bend.
function railBend(c) {
  const point = (t, radius) => [
    -16 + Math.cos(t) * radius,
    16 + Math.sin(t) * radius,
  ];
  for (let i = 0; i < 4; i++) {
    const t = -Math.PI / 2 + ((i + 0.5) * Math.PI) / 8;
    const [x, y] = point(t, 5),
      [xx, yy] = point(t, 27);
    stroke(c, x, y, xx, yy, "#352f2d", 3);
    stroke(c, x, y, xx, yy, "#866e52", 2);
  }
  for (const r of [9, 23]) {
    for (let i = 0; i < 10; i++) {
      const start = -Math.PI / 2 + (i * Math.PI) / 20;
      const [x, y] = point(start, r),
        [xx, yy] = point(start + Math.PI / 20, r);
      stroke(c, x - 1, y, xx - 1, yy, "#38403e", 3);
      stroke(c, x, y, xx, yy, "#92968b");
    }
  }
}

function tracks(c, x, y, tx, ty, at) {
  const connected = (a, b) => ["r", "<", ">", "=", "+", "/"].includes(at(a, b));
  const top = connected(tx, ty - 1),
    bottom = connected(tx, ty + 1),
    left = connected(tx - 1, ty),
    right = connected(tx + 1, ty);
  c.save();
  c.translate(x + 16, y + 16);
  if (top !== bottom && left !== right) {
    c.scale(left ? 1 : -1, bottom ? 1 : -1);
    railBend(c);
  } else {
    const horizontal = left || right;
    if (horizontal) c.rotate(Math.PI / 2);
    if (horizontal && (top || bottom)) {
      c.save();
      c.rotate(-Math.PI / 2);
      straightRails(c, top ? -16 : 0, bottom ? 16 : 0);
      c.restore();
      straightRails(c, right ? -16 : 0, left ? 16 : 0);
    } else straightRails(c, -16, 16);
  }
  c.restore();
}

function paintTown(c, map) {
  const at = (x, y) => map[y]?.[x] ?? "#";
  const lights = [],
    props = [];
  for (let ty = 0; ty < map.length; ty++)
    for (let tx = 0; tx < map[ty].length; tx++) {
      const tile = map[ty][tx],
        x = tx * SIZE,
        y = ty * SIZE;
      if (tile === ":" || townDoors[tile]) cobbles(c, x, y, tx, ty, at);
      else if (tile === "w") water(c, x, y, tx, ty, at);
      else grass(c, x, y, tx, ty);
      if (tile === "#") props.push(() => pine(c, x, y, tx, ty));
      if (townDoors[tile]) {
        props.push(() => {
          // A shared cast shadow anchors each frontage above its doorstep.
          shape(c, [[x-42,y-12],[x+58,y-12],[x+77,y+6],[x-28,y+6]], "#1a252953");
          drawLandmark(c, tile, x + 16, y + 12);
        });
        if (tile === "F") lights.push([x - 7, y - 4, 22]);
        if (tile === "E")
          lights.push([x - 19, y - 10, 17], [x + 50, y - 10, 17]);
      }
      if (tile === "L") {
        props.push(() => lamp(c, x + 16, y + 23));
        lights.push([x + 16, y + 10, 21]);
      }
    }
  for (const draw of props) draw();
  for (const [x, y, r] of lights) glow(c, x, y, r, "rgba(249,181,88,.16)");
  return lights;
}

function terrainCanvas(map) {
  const canvas = document.createElement("canvas");
  canvas.width = map[0].length * SIZE;
  canvas.height = map.length * SIZE;
  return canvas;
}

export function drawTerrain(ctx, map, area, time = 0, mine, surveyedOnly = false) {
  ctx.imageSmoothingEnabled = false;
  const revision = roomArtRevision(area === "mine" ? mine.style : undefined);
  let art;
  if (area === "town") {
    if (!townScenery || townScenery.map !== map) {
      const canvas = terrainCanvas(map);
      townScenery = {
        map,
        canvas,
        lights: paintTown(canvas.getContext("2d"), map),
      };
    }
    art = townScenery;
  } else {
    // Only the active floor needs a canvas; old floors in the shared save can
    // be repainted on return. Open doors are a cheap live overlay on this base.
    if (
      !mineScenery ||
      mineScenery.floor !== mine ||
      mineScenery.revision !== revision
    ) {
      const canvas = terrainCanvas(map),
        lights = [];
      const details = paintMine(
        canvas.getContext("2d"),
        map,
        mine,
        lights,
        tracks,
      );
      mineScenery = { floor: mine, revision, canvas, lights, ...details };
    }
    art = mineScenery;
  }
  ctx.drawImage(art.canvas, 0, 0);
  if (area === "mine") drawMineDetails(ctx, map, art, time, mine, surveyedOnly);
  const lampColor = art.skin?.lightRgb ?? "255,188,75";
  for (const [x, y, r] of art.lights) {
    const cycle =
      Math.sin(time * 0.004 + x * 0.37) + Math.sin(time * 0.007 + y);
    glow(
      ctx,
      x,
      y,
      Math.floor(r * 0.48 + cycle),
      `rgba(${lampColor},${0.09 + cycle * 0.02})`,
    );
  }
}
