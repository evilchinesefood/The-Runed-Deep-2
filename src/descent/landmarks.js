import { box, shape, stroke, noise, glow } from "./pixels.js";

const soot = "#28252b",
  wood = "#795237",
  oak = "#ae7950",
  woodLight = "#c99661";

function post(c, x, y, h, w = 5) {
  box(c, x, y, w, h, soot);
  box(c, x + 1, y, w - 2, h, wood);
  box(c, x + 1, y + 1, 1, h - 3, woodLight);
  box(c, x, y + 4, w, 3, "#464449");
  box(c, x + 1, y + 4, w - 2, 1, "#9e9282");
}

function roof(c, x, y, width, height, slate) {
  const edge = 8;
  const colors = slate
    ? ["#495860", "#52646a", "#64767a", "#596971", "#42525c"]
    : ["#914736", "#a1573e", "#b86444", "#994e39", "#78402f"];
  shape(
    c,
    [
      [x + edge, y],
      [x + width - edge, y],
      [x + width, y + height],
      [x + width - 2, y + height + 6],
      [x + 1, y + height + 6],
      [x, y + height],
    ],
    soot,
  );
  for (let row = 0; row < height; row += 5) {
    const inset = Math.ceil(edge * (1 - row / height));
    const left = x + inset + 1,
      right = x + width - inset - 1;
    for (let offset = -5 * ((row / 5) % 2); offset < width; offset += 10) {
      const start = Math.max(left, x + offset),
        end = Math.min(right, x + offset + 9);
      if (end <= start) continue;
      const n = noise(offset, row, slate ? 13 : 21);
      box(
        c,
        start,
        y + row,
        end - start,
        4,
        colors[Math.floor(n * colors.length)],
      );
      box(c, start, y + row, end - start - 1, 1, slate ? "#80908b" : "#cd8555");
      if (n > 0.55)
        box(
          c,
          start + 1,
          y + row + 2,
          Math.max(1, end - start - 4),
          1,
          colors[1],
        );
    }
  }
  box(
    c,
    x + edge - 1,
    y - 2,
    width - edge * 2 + 2,
    3,
    slate ? "#a7a896" : "#dea16c",
  );
  box(c, x + 1, y + height, width - 2, 2, woodLight);
  for (let i = 6; i < width - 3; i += 11)
    box(c, x + i, y + height + 2, 3, 3, wood);
}

function window(c, x, y) {
  box(c, x, y, 14, 14, soot);
  box(c, x + 2, y + 2, 10, 9, "#e2a554");
  box(c, x + 3, y + 2, 8, 4, "#f8d792");
  box(c, x + 6, y + 1, 2, 12, wood);
  box(c, x + 1, y + 6, 12, 2, wood);
  box(c, x - 2, y + 13, 18, 2, oak);
}

function barrel(c, x, y) {
  shape(
    c,
    [
      [x + 2, y],
      [x + 9, y],
      [x + 11, y + 3],
      [x + 11, y + 12],
      [x + 9, y + 15],
      [x + 2, y + 15],
      [x, y + 11],
      [x, y + 3],
    ],
    soot,
  );
  box(c, x + 1, y + 2, 9, 11, wood);
  box(c, x + 3, y + 2, 2, 11, oak);
  box(c, x + 1, y + 4, 9, 2, "#777a72");
  box(c, x + 1, y + 9, 9, 2, "#555a57");
  box(c, x + 3, y + 1, 5, 1, woodLight);
}

function foundation(c, x, y, w, h) {
  box(c, x, y, w, h, "#39373a");
  for (let row = 0; row < h; row += 5)
    for (let i = 0; i < w; i += 10) {
      const start = Math.max(0, i - (row % 2) * 4);
      const n = noise(i, row);
      box(
        c,
        x + start,
        y + row,
        Math.min(w - start, 9),
        4,
        n > 0.6 ? "#847d6b" : "#726f64",
      );
      box(c, x + start, y + row, Math.min(w - start, 8), 1, "#a49d84");
    }
}

function chimney(c, x, y) {
  foundation(c, x, y, 10, 16);
  box(c, x - 2, y - 2, 14, 4, "#39383b");
  box(c, x - 2, y - 2, 14, 1, "#a49d84");
}

function inn(c) {
  foundation(c, -54, -30, 108, 28);
  for (let i = 0; i < 3; i++) {
    box(c, -50 + i * 34, -34, 32, 26, "#c5a884");
    box(c, -50 + i * 34, -32, 32, 3, "#92735c");
    stroke(c, -49 + i * 34, -30, -22 + i * 34, -10, wood, 3);
    post(c, -53 + i * 34, -34, 26, 5);
  }
  post(c, 49, -34, 26, 5);
  box(c, -55, -12, 109, 4, wood);
  window(c, -42, -27);
  window(c, 25, -27);
  box(c, -10, -31, 19, 30, soot);
  box(c, -7, -29, 13, 26, wood);
  for (let y = -26; y < -4; y += 5) box(c, -7, y, 12, 1, oak);
  box(c, 2, -16, 2, 2, "#e3c46a");
  foundation(c, -13, -2, 24, 4);
  roof(c, -60, -72, 120, 38, false);
  chimney(c, 31, -83);
  // The projecting porch and hanging antler sign mark the Stag.
  shape(
    c,
    [
      [-19, -29],
      [0, -46],
      [20, -29],
      [19, -26],
      [-19, -26],
    ],
    soot,
  );
  shape(
    c,
    [
      [-16, -29],
      [0, -43],
      [16, -29],
    ],
    "#8c583a",
  );
  stroke(c, -18, -30, -1, -45, woodLight, 2);
  stroke(c, 0, -45, 19, -30, oak, 2);
  box(c, -21, -23, 3, 18, wood);
  box(c, -39, -25, 21, 3, soot);
  box(c, -37, -22, 1, 5, soot);
  box(c, -26, -22, 1, 5, soot);
  box(c, -40, -18, 18, 15, soot);
  box(c, -39, -17, 16, 13, "#754c34");
  box(c, -33, -14, 4, 7, "#eac586");
  stroke(c, -33, -13, -36, -16, "#eac586");
  stroke(c, -29, -13, -26, -16, "#eac586");
  box(c, -35, -17, 1, 3, "#eac586");
  box(c, -28, -17, 1, 3, "#eac586");
  barrel(c, 43, -12);
}

function forge(c) {
  foundation(c, -54, -30, 107, 28);
  box(c, -51, -35, 100, 27, "#3d3434");
  for (let x = -48; x < 44; x += 7) box(c, x, -31, 4, 21, "#514137");
  roof(c, -59, -66, 118, 33, true);
  chimney(c, -33, -81);
  foundation(c, -36, -33, 30, 27);
  shape(
    c,
    [
      [-32, -6],
      [-32, -21],
      [-28, -26],
      [-18, -26],
      [-13, -21],
      [-13, -6],
    ],
    "#2b2728",
  );
  shape(
    c,
    [
      [-31, -9],
      [-28, -19],
      [-26, -14],
      [-22, -23],
      [-19, -16],
      [-16, -18],
      [-14, -9],
    ],
    "#dd6f37",
  );
  shape(
    c,
    [
      [-28, -9],
      [-24, -16],
      [-22, -12],
      [-19, -16],
      [-18, -9],
    ],
    "#ffe18c",
  );
  glow(c, -23, -16, 22, "rgba(254,143,53,.28)");
  post(c, -52, -32, 31);
  post(c, 48, -32, 31);
  post(c, 8, -32, 29, 4);
  // Anvil: long horn, raised heel, narrow waist and a broad stump.
  box(c, 17, -10, 16, 12, "#4b3932");
  box(c, 18, -10, 13, 11, oak);
  shape(
    c,
    [
      [12, -17],
      [34, -17],
      [34, -13],
      [29, -12],
      [26, -9],
      [30, -7],
      [17, -7],
      [21, -11],
      [20, -13],
      [16, -14],
    ],
    "#303941",
  );
  stroke(c, 12, -17, 34, -17, "#c1d6cf", 2);
  box(c, 20, -14, 9, 2, "#83959a");
  stroke(c, 28, -23, 35, -15, woodLight, 2);
  box(c, 25, -24, 7, 3, "#8f9a99");
  barrel(c, -48, -10);
}

function yard(c, kind) {
  // A low enclosed work yard fills the blocked footprint behind each house.
  const border = kind === "I" ? "#705f46" : "#656962",
    cap = kind === "I" ? "#a48b60" : "#969b8a";
  box(c, -77, -102, 154, 3, border);
  box(c, -77, -102, 154, 1, cap);
  for (let x = -76; x <= 76; x += 19) {
    box(c, x, -104, 3, 8, border);
    box(c, x, -104, 3, 2, cap);
  }
  for (const x of [-76, 74]) {
    box(c, x, -102, 2, 84, border);
    for (let y = -101; y < -14; y += 17) {
      box(c, x - 1, y, 4, 5, border);
      box(c, x - 1, y, 4, 1, cap);
    }
  }
  if (kind === "I") {
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2; j++) {
        const x = -60 + i * 10,
          y = -88 + j * 7;
        box(c, x - 2, y, 9, 4, "#695a43");
        box(c, x, y, 3, 4, "#617b50");
        box(c, x + 1, y - 1, 2, 1, "#a6a761");
        box(c, x + 4, y, 2, 2, "#9f7854");
      }
  } else {
    for (let i = 0; i < 7; i++) {
      const x = 20 + i * 5,
        y = -91 + (i % 2);
      stroke(c, x, y + 6, x + 8, y - 1, "#4b4438", 4);
      stroke(c, x, y + 5, x + 8, y - 2, "#987c55", 2);
    }
  }
  // Worn earth gathers below eaves and near frequently used doors.
  shape(
    c,
    [
      [-66, -10],
      [-51, -21],
      [-17, -18],
      [12, -22],
      [44, -18],
      [64, -10],
      [61, 1],
      [46, 7],
      [26, 4],
      [13, 11],
      [-9, 10],
      [-14, 6],
      [-41, 8],
      [-62, 3],
    ],
    "#62634a",
  );
  for (let i = 0; i < 38; i++) {
    const x = Math.floor(noise(i, 81) * 110) - 55,
      y = Math.floor(noise(i, 29) * 13) - 7;
    box(
      c,
      x,
      y,
      2 + Math.floor(noise(i, 51) * 3),
      1,
      i % 2 ? "#858067" : "#535747",
    );
  }
  if (kind === "I") {
    // A tiny kitchen garden and a split rail fence sit inside the inn lot.
    for (let x = -65; x < -35; x += 7) {
      box(c, x, -52, 5, 22, "#5a4b3b");
      for (let y = -50; y < -30; y += 6) {
        box(c, x + 1, y, 3, 4, "#55805b");
        box(c, x, y + 1, 2, 1, "#81a06a");
      }
    }
    for (let k = 0; k < 4; k++) {
      const x = -72 + k * 10;
      box(c, x, -52, 3, 13, wood);
      box(c, x, -52, 2, 2, woodLight);
    }
    box(c, -72, -48, 33, 2, oak);
  } else {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - j; i++) {
        const x = 44 + i * 6 + j * 3,
          y = -11 - j * 4;
        stroke(c, x, y, x + 9, y - 5, "#40392e", 5);
        stroke(c, x, y - 1, x + 9, y - 6, "#866747", 3);
        box(c, x, y - 1, 3, 3, "#c39964");
      }
  }
}

function ridge(c) {
  shape(
    c,
    [
      [-77, -14],
      [-79, -37],
      [-72, -57],
      [-65, -62],
      [-64, -76],
      [-47, -83],
      [-35, -90],
      [-19, -87],
      [-6, -96],
      [17, -93],
      [29, -85],
      [51, -89],
      [66, -74],
      [70, -59],
      [77, -48],
      [74, -27],
      [67, -10],
      [54, -2],
      [-52, 0],
    ],
    "#394b43",
  );
  const rocks = [
    [-75, -44, 28, 23],
    [-66, -60, 24, 23],
    [-60, -72, 29, 20],
    [-46, -78, 31, 17],
    [-26, -87, 32, 21],
    [-4, -90, 29, 17],
    [14, -78, 29, 26],
    [36, -80, 27, 23],
    [53, -63, 20, 25],
    [56, -39, 18, 25],
    [-68, -21, 18, 17],
    [53, -17, 17, 12],
  ];
  for (const [x, y, w, h] of rocks) {
    shape(
      c,
      [
        [x, y + 7],
        [x + w / 3, y],
        [x + w - 4, y + 1],
        [x + w, y + 9],
        [x + w - 7, y + h],
        [x + 3, y + h - 3],
      ],
      "#535f53",
    );
    shape(
      c,
      [
        [x, y + 7],
        [x + w / 3, y],
        [x + w - 4, y + 1],
        [x + w - 8, y + 6],
        [x + 4, y + 10],
      ],
      "#78806a",
    );
    stroke(c, x + 5, y + 7, x + 10, y + 3, "#929478", 2);
    box(c, x + 6, y + 2, 7, 2, "#728359");
    box(c, x + 9, y, 3, 2, "#82915f");
  }
}

function mineMouth(c) {
  ridge(c);
  shape(
    c,
    [
      [-63, -4],
      [-60, -26],
      [-48, -36],
      [-42, -52],
      [-24, -53],
      [-13, -63],
      [6, -62],
      [16, -56],
      [31, -59],
      [46, -45],
      [52, -29],
      [61, -17],
      [60, -2],
    ],
    "#3b4744",
  );
  const rocks = [
    [-57, -25, 20, 18],
    [-46, -41, 23, 20],
    [-33, -51, 24, 17],
    [-16, -60, 25, 22],
    [6, -54, 28, 16],
    [28, -49, 19, 20],
    [38, -31, 18, 17],
    [-60, -15, 20, 13],
    [44, -15, 17, 13],
  ];
  for (const [x, y, w, h] of rocks) {
    shape(
      c,
      [
        [x, y + 6],
        [x + 6, y],
        [x + w - 3, y + 1],
        [x + w, y + h - 5],
        [x + w - 6, y + h],
        [x + 2, y + h - 2],
      ],
      "#6c7567",
    );
    shape(
      c,
      [
        [x, y + 6],
        [x + 6, y],
        [x + w - 3, y + 1],
        [x + w - 8, y + 6],
        [x + 4, y + 9],
      ],
      "#96a089",
    );
    stroke(c, x + 4, y + 6, x + 10, y + 2, "#b0b399", 2);
  }
  shape(
    c,
    [
      [-33, -2],
      [-32, -30],
      [-17, -43],
      [15, -42],
      [31, -30],
      [32, -2],
    ],
    "#1a2226",
  );
  post(c, -29, -33, 33, 8);
  post(c, 21, -33, 33, 8);
  box(c, -32, -37, 64, 7, soot);
  box(c, -32, -37, 64, 4, oak);
  box(c, -31, -37, 62, 1, woodLight);
  stroke(c, -23, -23, -13, -33, wood, 3);
  stroke(c, 12, -33, 22, -23, wood, 3);
  for (let y = -20; y < 6; y += 6) box(c, -12, y, 25, 3, wood);
  stroke(c, -5, -24, -10, 8, "#96968c", 2);
  stroke(c, 4, -24, 9, 8, "#96968c", 2);
  lamp(c, -35, -8);
  lamp(c, 34, -8);
}

// The three market fronts share the same stone plinth and south-facing threshold.
function marketFront(c, type) {
  foundation(c, -42, -30, 84, 30);
  box(c, -40, -40, 80, 28, "#b39773");
  for (const x of [-41, -14, 11, 37]) post(c, x, -40, 34, 4);
  box(c, -9, -32, 18, 30, soot);
  box(c, -6, -29, 12, 26, "#684838");
  box(c, 3, -16, 2, 2, "#d9b473");
  foundation(c, -12, -2, 24, 5);
  if (type === "O") {
    roof(c, -47, -61, 94, 23, false);
    // A striped canvas canopy and a coat displayed outside the counter.
    for (let i = 0; i < 8; i++) {
      const x = -45 + i * 11;
      const bright = i % 2 === 0;
      shape(c, [[x+4,-38],[x+15,-38],[x+11,-21],[x,-21]], bright ? "#dcad69" : "#4c7776");
      box(c, x, -21, 11, 4, bright ? "#a97a4a" : "#385657");
    }
    post(c, -44, -20, 22, 3);
    post(c, 39, -20, 22, 3);
    stroke(c, 22, -19, 22, -1, oak, 3);
    box(c, 16, 0, 15, 2, wood);
    shape(c, [[17,-24],[21,-26],[26,-26],[32,-21],[30,-15],[27,-17],[29,-7],[17,-7],[19,-17],[15,-14],[12,-19]], "#513837");
    shape(c, [[20,-24],[23,-21],[26,-24],[29,-21],[26,-17],[27,-9],[19,-9],[21,-17],[16,-18]], "#b15345");
    box(c, 20, -14, 7, 2, "#e1b57c");
    barrel(c, -31, -12);
  } else if (type === "A") {
    roof(c, -47, -66, 94, 28, true);
    // A violet observatory spire with a brass finial.
    box(c, -12, -63, 24, 15, "#574860");
    shape(c, [[-19,-62],[0,-88],[19,-62],[17,-59],[-17,-59]], soot);
    shape(c, [[-15,-63],[0,-84],[14,-63]], "#78557e");
    shape(c, [[-15,-63],[0,-84],[-4,-63]], "#b18fa6");
    stroke(c, 0, -91, 0, -84, "#d7ab65", 2);
    window(c, -33, -28);
    box(c, 18, -31, 16, 22, "#483046");
    shape(c, [[26,-29],[31,-22],[26,-13],[21,-22]], "#bd82cf");
    shape(c, [[26,-27],[27,-21],[23,-21]], "#e7c5f0");
    box(c, 16, -9, 20, 3, "#a47b53");
  } else {
    roof(c, -46, -62, 92, 24, true);
    chimney(c, 23, -75);
    chimney(c, 10, -70);
    box(c, -38, -28, 21, 17, "#3a3e44");
    box(c, -35, -23, 15, 10, "#ae5b3d");
    box(c, -32, -21, 9, 7, "#f1b16d");
    for (const x of [-33, -28, -23]) box(c, x, -25, 2, 13, "#57545b");
    // Cut basalt and an ice-blue rune contrast with the smith's orange furnace.
    shape(c, [[16,-4],[18,-30],[25,-40],[31,-36],[37,-7],[34,-3]], "#3b444e");
    shape(c, [[18,-6],[21,-29],[25,-35],[27,-32],[29,-6]], "#65777d");
    stroke(c, 24, -26, 24, -12, "#9df1df", 2);
    stroke(c, 25, -25, 30, -21, "#73d7d7", 2);
    stroke(c, 30, -21, 25, -17, "#73d7d7", 2);
  }
}

export function lamp(c, x, y) {
  box(c, x - 4, y + 5, 9, 3, "#333633");
  box(c, x - 1, y - 10, 3, 17, "#39383a");
  box(c, x - 2, y - 9, 1, 13, woodLight);
  box(c, x - 4, y - 17, 9, 10, "#373338");
  box(c, x - 3, y - 16, 7, 7, "#d47e3c");
  box(c, x - 2, y - 15, 4, 5, "#ffe6a0");
  box(c, x - 5, y - 18, 11, 2, "#575553");
  box(c, x - 3, y - 20, 7, 2, "#8c8171");
  box(c, x - 5, y - 9, 11, 2, "#47454a");
}

export function drawLandmark(c, kind, x, y) {
  c.save();
  c.translate(x, y);
  shape(
    c,
    [
      [-59, -17],
      [52, -17],
      [65, -2],
      [58, 5],
      [-50, 5],
    ],
    "rgba(17,25,30,.32)",
  );
  if (kind === "I" || kind === "F") yard(c, kind);
  if (kind === "I") inn(c);
  if (kind === "F") forge(c);
  if (kind === "E") mineMouth(c);
  if (kind === "A" || kind === "O" || kind === "R") marketFront(c, kind);
  c.restore();
}
