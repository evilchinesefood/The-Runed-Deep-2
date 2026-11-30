import { enemyDefinition } from "./enemy-catalog.js";
import { drawEnemyFigure, raiderArmament } from "./enemy-art.js";
import { drawWornAccessories } from "./worn-gear-art.js";
import { hasGearArt, drawWornArmor, drawWornWeapon, drawWeaponSocket, drawGearDrop } from "./worn-gear-art.js";
// Pixel rows run left to right. Each color block is one screen-independent world pixel.
function sprite(rows, ink) {
  const spans = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const start = x;
      const color = ink[row[x++]];
      while (x < row.length && row[x] === row[start]) x++;
      if (color) spans.push([start, y, x - start, color]);
    }
  });
  return spans;
}

const skin = {
  o: "#191b25",
  d: "#303642",
  s: "#566370",
  S: "#879da4",
  H: "#d2d8c8",
  f: "#d69762",
  F: "#f6ca94",
  b: "#744935",
  B: "#9e6740",
  l: "#99683e",
  L: "#be8752",
  t: "#4d372d",
  g: "#ccad62",
  r: "#853739",
  R: "#ce5141",
  h: "#ee7851",
  j: "#253f65",
  c: "#3768a2",
  C: "#6398cd",
};
const starter = sprite(
  [
    "........oooood",
    "......oodssssso",
    ".....odssSSHSsso",
    ".....ossSHHSSsddo",
    "....oSSSSSSSSSSSso",
    "....oddddsssssdddo",
    ".....obbbFFFFFfFo",
    ".....obbfodffobfo",
    "......obbfFFFFfoo",
    "......obbbfffboo",
    "....orrRRhhhhRoo",
    "...orRRRRRrrrLBoo",
    "...orrhrrLLLBBLLbo",
    "..orrroLLLLLBBLLbbo",
    "..orrodBLLLBtBLLtFo",
    ".orrooBLLLBtBLLbFFo",
    ".orooooLLBtBLLbofo",
    "..oo..ottttggttto",
    "......obbLLbbLLbo",
    "......oddsodsssdo",
    ".....oddssoodssdo",
    ".....oddso..odsdo",
    ".....obbbo..obbbo",
    "....obbBbo..obBBbo",
    "....otttto..otttto",
    "....oooooo..oooooo",
  ],
  skin,
);

const armored = sprite(
  [
    ".......ooooooo",
    ".....oodccccccjo",
    "....ojcCCCHCccjjo",
    "....ojcCCcccjjjjdo",
    "...oCCCccccccccCCco",
    "...odjjccjjjjjjjjdo",
    ".....obbbFFFFFfFo",
    ".....obbfodffobfo",
    "......obbfFFFFfoo",
    "......obbbfffboo",
    "...ooSHIIcccCCcoo",
    "..osSHHHHcCCCCjSSoo",
    ".osIHHSSCccjjSIIHSSo",
    ".oSSSccCCjccjSSSHHso",
    ".odjcCCCjccjjSSSHsdo",
    ".ojcCCCjcjjSssjjjFFo",
    ".ojCCjCCcjsSsjtjFFo",
    ".ocCjcCCjsstggttooo",
    "ocCjcCcjjSssGtboo",
    "ocjcCjjjSssbbdddo",
    "ocjCj.jcSooodssdo",
    "ojcj..jso...odSdo",
    "ojo..ojso...oSSdo",
    "oo...osso...osSso",
    ".....odddo..oddddo",
    ".....ooooo..oooooo",
  ],
  { ...skin, h: "#bacbd1", I: "#e9f6f5" },
);

const splitMantle = sprite(
  [
    ".......ooocccco",
    "......ojjjcCCCco",
    "......ojccCCcCco",
    ".....ojccCCCjcjjo",
    ".....ojcCCCcjcjjjo",
    "....ojccCCcjjcjjo",
    "....ojcCCCcjjcjjo",
    "...ojccCCcjjcjjjo",
    "...ojcCCCcjjcjjjo",
    "..ojccCCcjjccjjjo",
    ".ojcccCCcjjccjjjo",
    "ojcccCCcjjjccjjjo",
    "occcCCccjjjccjjo",
    "ocCCCccjjjjcjcjo",
    "oCCccjjjjoocjjo",
    ".ocjjjjjo..oCjo",
    "..ojjjoo....ojo",
    "...ooo.......o",
  ],
  { ...skin, c: "#477eca", C: "#699bd9", j: "#2c5189" },
);

const buckler = sprite(
  [
    "...ooooo",
    ".ooSSgSsoo",
    "osgBttBBgso",
    "oSBBlbBlBSso",
    "ogLBBttLLBgo",
    "oSBLtSSBLBso",
    "ogBLsHHsBBSO",
    "oSBBtSSBBBso",
    ".osLBttBBgo",
    "..osgBBgsso",
    "...oosSsoo",
    ".....ooo",
  ],
  { ...skin, O: "#191b25" },
);

const foldedMantle = sprite(
  [
    ".....oossoosssoo",
    "....osHHHSCCSHHso",
    "...osHSsCCjSSSHHso",
    "...oSSCCcCjcSSSSso",
    "...odccCjCCcjcSSso",
    "..ojccCjcCCjccjjjo",
    "..ojcCjccCjcCjjjo",
    ".ojcCjcccjCcjjjo",
    ".ocCjcccjjCCjjo",
    "ocCjcccjjcCjjo",
    "ocjccjjjocCjo",
    "ojcjjjjoocjo",
    "ojjjoo..ojo",
    ".ooo....oo",
  ],
  skin,
);

const rat = sprite(
  [
    "....................oo..oo",
    "...................odedodsdo",
    ".........oooooo....odeeddddo",
    "......ooopppppsoooooppdpbbo",
    "....ooppqqqQqqqpssppqqppo",
    "...opqqqQQwwQQQqqqppqbbppo",
    "..oppqqQQQQwwQQQQqqqqbEebpo",
    ".opppqQQQqqQQQQqqqqqqbbbffpo",
    ".opppqqqppqqQqqqpqqqpbbffNFo",
    ".opbbpqppppqqqqppppppbbooNo",
    "..opbbppppbppqppbbpbbbpo",
    "..obbbboobbpppbboobbbbo",
    "...obbo..obbbbbo..obbbo",
    "...obBBo..obbbbo...oBBDo",
    "...oBBDo...oBBDDo...oooo",
    "....oooo....ooooo",
  ],
  {
    o: "#1c1720",
    p: "#584047",
    q: "#795f65",
    Q: "#9d8584",
    w: "#c1aba0",
    s: "#73515a",
    b: "#47323a",
    B: "#996462",
    D: "#c99383",
    d: "#a67877",
    e: "#eaa08b",
    E: "#f54e37",
    f: "#be9180",
    F: "#eaac98",
    N: "#ffddb1",
  },
);

const kobold = sprite(
  [
    ".......oo.......oo",
    "......oGSoo....oSGo",
    "......ogGGWooooWGgo",
    "......ogGGGGLGLGGgo",
    ".......ogLGLHLGLgo",
    "......ogLLgLHLLLgo",
    "......ogGoegHHoeoGo",
    "......ogGYeGggYeGGo",
    ".......ogggGLGGgGo",
    "........oggLLLLGgo",
    "......oorggMMffgoo",
    ".....orCCrrrfffCro",
    "....ogGgCCrrCrrCgo",
    "...ogLLGrcCCcrrGGGo",
    "...ogGgorbuuCrroLGo",
    "....oggorubbuuoGgGo",
    ".......oKkbbro.oGgo",
    "......obKGGkKKo.oo",
    "......obbbrrboo",
    ".....oggGGoodggo",
    ".....ogGLoo.ogGgo",
    ".....ogGgo..ogGgo",
    "....ogMMoo..oGMMMo",
    "....ooooo...oooooo",
  ],
  {
    o: "#181a20",
    G: "#789255",
    g: "#405b46",
    L: "#9fb76a",
    H: "#c7d58c",
    S: "#8d9c6e",
    W: "#ddbd88",
    e: "#eb6c38",
    Y: "#f8c864",
    M: "#d1bd95",
    f: "#ece1bf",
    r: "#5d3841",
    C: "#be6645",
    c: "#ce8c5b",
    b: "#624739",
    u: "#94755a",
    K: "#d2ad6a",
    k: "#795738",
    d: "#49624c",
  },
);

const axe = sprite(
  [
    "............oo",
    "...........ohho",
    "..........ohHHho",
    ".......ooohHHHmm",
    "......oshMMHHssm",
    ".....osSHHssSso",
    ".....osSSSbbSSo",
    "......osSbbBso",
    ".......obbBoo",
    "......obBBo",
    ".....obBBo",
    "....obBBo",
    "...obBBo",
    "..okBBo",
    ".okKko",
    ".okKo",
    "..oo",
  ],
  {
    o: "#161c26",
    h: "#c0d9de",
    H: "#f2f9e8",
    M: "#9baeb4",
    s: "#516777",
    S: "#8099a4",
    m: "#d6af61",
    b: "#694331",
    B: "#bc8553",
    k: "#86663d",
    K: "#e0b768",
  },
);

function paint(ctx, art, x, y, flash) {
  for (const [dx, dy, width, color] of art) {
    ctx.fillStyle = flash || color;
    ctx.fillRect(x + dx, y + dy, width, 1);
  }
}

function line(ctx, color, x0, y0, x1, y1, width = 1) {
  const steps = Math.max(Math.abs(x0 - x1), Math.abs(y0 - y1), 1);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    ctx.fillRect(
      Math.round(x0 + ((x1 - x0) * i) / steps),
      Math.round(y0 + ((y1 - y0) * i) / steps),
      width,
      width,
    );
  }
}

function spark(ctx, x, y, color, radius) {
  ctx.fillStyle = color;
  ctx.fillRect(x - radius, y, 2 * radius + 1, 1);
  ctx.fillRect(x, y - radius, 1, 2 * radius + 1);
}

function shadow(ctx, x, y, width) {
  ctx.fillStyle = "rgba(9,12,18,.44)";
  ctx.fillRect(x + 2, y - 1, width - 4, 1);
  ctx.fillRect(x, y, width, 2);
  ctx.fillRect(x + 2, y + 2, width - 4, 1);
}

function copperPick(ctx, angle, flash, forged) {
  ctx.save();
  ctx.translate(20, 19);
  // Draw a pixel-stepped hooked copper head perpendicular to the long haft.
  function segment(a, b, c, d, color, w) {
    const ca = Math.cos(angle),
      sa = Math.sin(angle);
    line(
      ctx,
      flash || color,
      Math.round(a * ca - b * sa),
      Math.round(a * sa + b * ca),
      Math.round(c * ca - d * sa),
      Math.round(c * sa + d * ca),
      w,
    );
  }
  segment(-3, 0, 11, 0, "#31252b", 3);
  segment(-2, 0, 12, 0, "#c88c51", 1);
  segment(11, -7, 12, -3, "#35262b", 3);
  segment(12, -3, 11, 3, "#35262b", 3);
  segment(11, 3, 8, 7, "#35262b", 3);
  segment(8, 7, 5, 9, "#35262b", 2);
  segment(11, -6, 12, -3, "#f2ae65", 2);
  segment(12, -3, 11, 3, "#dc8b4a", 2);
  segment(11, 3, 8, 7, "#b7663e", 2);
  segment(8, 7, 5, 9, "#e6a063", 1);
  segment(11, -5, 12, -2, forged ? "#fff2b8" : "#ffcd8e", 1);
  segment(10, -1, 10, 1, "#809298", 2);
  ctx.restore();
}

function handWeapon(ctx, t, options, flash) {
  if (drawWornWeapon(ctx, options.weaponStyle, t, options, flash)) return;
  const { copperKit, forged, knife, storm } = options;
  const angle = t === null ? -1.14 : -1.95 + 3 * Math.sin(Math.PI * t);
  if (copperKit) {
    copperPick(ctx, angle, flash, forged);
    if (!flash) drawWeaponSocket(ctx, 20 + Math.round(8 * Math.cos(angle)), 19 + Math.round(8 * Math.sin(angle)), options.weaponRune);
    return;
  }
  const x = Math.round(22 + Math.cos(angle) * 8),
    y = Math.round(18 + Math.sin(angle) * 8);
  line(ctx, "#25252b", 20, 19, x, y, 3);
  line(ctx, "#c49360", 20, 19, x + 1, y);
  if (knife) {
    line(ctx, "#505e62", 20, 18, x, y - 1, 2);
    line(ctx, forged ? "#f6d393" : "#d1d4bf", 21, 17, x + 1, y - 2);
    line(ctx, "#b99465", 19, 16, 22, 19);
    if (!flash) drawWeaponSocket(ctx, 21, 17, options.weaponRune);
    return;
  }
  ctx.fillStyle = "#354857";
  ctx.fillRect(x - 2, y - 2, 6, 4);
  ctx.fillStyle = storm ? "#77d2d5" : forged ? "#e0b762" : "#94b0bb";
  ctx.fillRect(x + 1, y - 4, 3, 6);
  ctx.fillStyle = storm ? "#c2ffff" : forged ? "#fff0ae" : "#dce9de";
  ctx.fillRect(x + 3, y - 5, 1, 2);
  ctx.fillRect(x + 4, y - 3, 1, 4);
  ctx.fillRect(x + 3, y + 1, 1, 2);
  if (forged) spark(ctx, x + 3, y - 2, "#ffdf8c", 1);
  if (!flash) drawWeaponSocket(ctx, x + 1, y - 1, options.weaponRune);
  if (t !== null && t > 0.22 && t < 0.68) {
    const ax = Math.round(22 + Math.cos(angle - 0.55) * 10),
      ay = Math.round(18 + Math.sin(angle - 0.55) * 10);
    line(ctx, "#d7c48a", ax, ay, x + 4, y);
  }
}

function particles(ctx, kind, progress) {
  const colors =
    kind === "rat"
      ? ["#b7a498", "#826b66", "#ce8c67"]
      : ["#abbd79", "#977349", "#d8c7a0"];
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.399;
    const spread = progress * (7 + (i % 3) * 4);
    const x = Math.round(16 + Math.cos(angle) * spread);
    const y = Math.round(
      19 +
        Math.sin(angle) * spread -
        7 * Math.sin(progress * Math.PI) +
        3 * progress,
    );
    ctx.fillStyle = colors[i % 3];
    ctx.fillRect(x, y, progress < 0.45 ? 2 : 1, 1);
  }
}

function phase(value) {
  return Number.isFinite(value) && value >= 0 && value < 1 ? value : null;
}

export function drawFigure(ctx, kind, x, y, time, options = {}) {
  const swing = phase(options.swing),
    hit = phase(options.hit),
    death = phase(options.death);
  const facing = options.facing || { x: 1, y: 0 };
  const bob = options.moving ? Math.round(Math.sin(time / 58)) : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const styledLoot = hasGearArt(kind);
  const loot = styledLoot || kind === "axe" || kind === "copper-kit" || kind === "mantle";
  shadow(ctx, kind === "rat" ? 3 : 7, loot ? 25 : 28, kind === "rat" ? 25 : 18);

  if (loot) {
    const drop = phase(options.drop);
    const hop = drop === null ? 0 : Math.round(Math.sin(Math.PI * drop) * 8);
    if (styledLoot) drawGearDrop(ctx, kind, hop);
    else if (kind === "mantle") paint(ctx, foldedMantle, 6, 11 - hop);
    else if (kind === "copper-kit") {
      ctx.save();
      ctx.translate(-1, 1 - hop);
      paint(ctx, buckler, 5, 14);
      copperPick(ctx, -1.13);
      ctx.restore();
    } else paint(ctx, axe, 7, 8 - hop);
    if (drop !== null && drop > 0.65) {
      const d = Math.round((drop - 0.65) * 15);
      spark(ctx, 9 - d, 21 - d, "#ffe4a1", 1);
      spark(ctx, 23 + d, 22 - d, "#ffe4a1", 1);
    } else if (Math.floor(time / 170) % 13 === 0) {
      spark(ctx, 20, 10, "#fff2b8", 2);
    }
  } else {
    ctx.save();
    if (death !== null) {
      ctx.globalAlpha *= Math.max(0, 1 - death * 1.65);
      ctx.translate(0, Math.round(4 * death));
    }
    const recoil = hit === null ? 0 : Math.round(3 * Math.sin(hit * Math.PI));
    const lunge =
      swing === null ? 0 : Math.round(3 * Math.sin(swing * Math.PI));
    ctx.translate(
      Math.sign(facing.x || 0) * (lunge - recoil),
      bob + Math.sign(facing.y || 0) * (lunge - recoil),
    );
    if ((facing.x || 0) < 0) {
      ctx.translate(32, 0);
      ctx.scale(-1, 1);
    }
    const flash = hit !== null && hit < 0.27 ? "#ffdfb2" : null;
    if (kind === "hero") {
      drawWornAccessories(ctx, options.gearStyles, flash, true);
      const styledArmor = drawWornArmor(ctx, options.torsoStyle, facing, flash);
      if (!styledArmor && options.mantle) paint(ctx, splitMantle, -2, 11, flash);
      if (!styledArmor) paint(ctx, options.mantle ? armored : starter, 2, 3, flash);
      if (!styledArmor && facing.y < 0 && !flash) {
        ctx.fillStyle = options.mantle ? "#233758" : "#596b78";
        ctx.fillRect(9, 10, 11, 3);
        ctx.fillStyle = options.mantle ? "#5383bb" : "#80939c";
        ctx.fillRect(9, 10, 9, 1);
        ctx.fillStyle = "#543e37";
        ctx.fillRect(11, 13, 8, 2);
        ctx.fillStyle = options.mantle ? "#335587" : "#943f3c";
        ctx.fillRect(9, 15, 10, 5);
        ctx.fillStyle = options.mantle ? "#6299d1" : "#b44b40";
        ctx.fillRect(10, 16, 3, 6);
      }
      if (options.copperKit && !options.gearStyles?.some(style=>["shield","briar-buckler","thornwake-shield","thornward-targe"].includes(style)))
        paint(
          ctx,
          buckler,
          options.mantle ? 4 : 0,
          options.mantle ? 14 : 16,
          flash,
        );
      if (options.armorEtched && !flash) {
        line(ctx, "#e7cc8a", 8, 14, 10, 16);
        line(ctx, "#ebdcaa", 15, 16, 17, 14);
      }
      if (options.armorSealed && !flash) {
        ctx.fillStyle = "#ac573d";
        ctx.fillRect(11, 16, 3, 4);
        ctx.fillStyle = "#ffdb85";
        ctx.fillRect(11, 15, 3, 2);
      }
      drawWornAccessories(ctx, options.gearStyles, flash);
      handWeapon(ctx, swing, options, flash);
      if (options.storm && !options.weaponStyle && !flash) {
        spark(ctx, 23, 13, "#a1f3ff", 1);
      }
      if (options.weaponSealed && !flash) {
        ctx.fillStyle = "#ffdb85";
        ctx.fillRect(19, 20, 3, 2);
        ctx.fillStyle = "#a35339";
        ctx.fillRect(19, 22, 2, 2);
      }
    } else if (kind === "rat") {
      const tail = Math.floor(time / 340) % 2;
      line(ctx, "#392e36", 6, 23, 2, 22, 2);
      line(ctx, "#a57570", 2, 22 + tail, 0, 17 + tail);
      line(ctx, "#b78b80", 0, 17 + tail, 3, 14 + tail);
      paint(ctx, rat, 1, 10, flash);
    } else if (kind === "kobold") {
      line(ctx, "#23352e", 7, 23, 3, 26, 3);
      line(ctx, "#728454", 3, 26, 0, 23, 2);
      paint(ctx, kobold, 3, 5, flash);
      raiderArmament(ctx, "winch", swing === null ? 0 : Math.round(3 * Math.sin(swing * Math.PI)), flash);
    } else {
      const enemy = enemyDefinition(kind);
      if (enemy) drawEnemyFigure(ctx, enemy, options.intent, swing, flash, options.recovering);
    }
    ctx.restore();
    if (hit !== null && hit < 0.6) {
      const d = Math.round(hit * 8);
      spark(ctx, 21 + d, 12 - d, "#ffdfa6", 2);
      line(ctx, "#cf7754", 8 - d, 17, 5 - d, 18);
    }
    if (death !== null) particles(ctx, kind, death);
  }
  ctx.restore();
}

const badgeShapes = {
  upgrade: ["..x..", ".xxx.", "xxxxx", "..x..", "..x.."],
  tradeoff: [".x...x.", "xxx..x.", ".x...x.", ".x..xxx", ".x...x."],
  base: [".xxx.", "..xxx", "..xx.", ".x...", "x...."],
  perfect: ["x..x..x", "xx.x.xx", "xxxxxxx", ".xxxxx.", ".xxxxx."],
  rare: ["..x..", ".x.x.", "x...x", ".x.x.", "..x.."],
};
const badgeColors = { upgrade: "#b4efb1", tradeoff: "#ffac52", base: "#f3ca7e", rare: "#c9aeff", perfect: "#ffda51" };

export function drawMarker(ctx, x, y, markers, time) {
  const visible = [...new Set(markers || [])].filter((key) => badgeShapes[key]);
  const badgesWidth = visible.reduce((total,key) => total + badgeShapes[key][0].length + 2, 0);
  const gaps = Math.max(0, visible.length - 1);
  const gap = badgesWidth + gaps <= 32 ? 1 : 0;
  const width = badgesWidth + gaps * gap;
  let left = Math.round(x + 16 - width / 2);
  const top = Math.round(y + 1);
  for (const key of visible) {
    ctx.fillStyle = "#151923";
    ctx.fillRect(left, top, badgeShapes[key][0].length + 2, 7);
    ctx.fillStyle = badgeColors[key];
    badgeShapes[key].forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++)
        if (row[dx] === "x") ctx.fillRect(left + 1 + dx, top + 1 + dy, 1, 1);
    });
    left += badgeShapes[key][0].length + 2 + gap;
  }
}
