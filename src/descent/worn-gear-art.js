// Armor rows share a body origin and palette roles. Every weapon is drawn in
// grip-relative coordinates, so its dropped and swinging views share one blade.
import { shape, stroke } from "./pixels.js";

const characterInk = {
  o: "#181b23", k: "#483b35", b: "#755039", B: "#ab7a51",
  f: "#c08a63", F: "#f0bd8c", e: "#372d31", h: "#e6d8b6",
};

const armor = {
  "ember-coat": {
    palette: { d: "#53332c", m: "#8c4130", c: "#c65b34", l: "#e58b48", a: "#867264", A: "#bcb09b", H: "#e3d4b1" },
    rows: [
      ".........ooooooo", ".......ooaaaaaaaao", "......oaAAHHAAaaaao",
      "......oaaAAaaaaaadoo", ".....oaAadddddaaaaao", "......oobFFFFFffo",
      ".......obFeFfFeeo", ".......obbFFFFfoo", ".......okbffbfboo",
      "...oooaAobbbboAao", "..oaAHHHAAAAAHHAao", ".oaHAHAAAAAAHHHAAao",
      "oaHAAaAAHaaaaAHAHAao", "oaAaaaoAdcBBmlaAaaAo", ".oaoomccmBBmmccomao",
      "..omocmmBBdmmccoffo", "..odocmBBdmcclmoFFo", "...oocdBmcllcmmofo",
      "....okkkBhHkkkkoo", "....omlcckkmccco", "...odmmcckmmmlco",
      "...omcmckokmcclmo", "..odmmcko..obccmo", "..oddddo...obdddo",
      "...oobBo...okbBBo", "....okko...okkkko", "....oooo...oooooo",
    ],
    back: ["aaaaaaaao", "aAAAAaado", "aaaaaaado", "ddaaaadoo"],
    groundStart: 9, groundEnd: 24,
  },
  "tide-coat": {
    palette: { d: "#154448", m: "#236b6b", c: "#389a92", l: "#87cfc0", a: "#405969", A: "#7998a4", H: "#ceeee3" },
    rows: [
      "...........ooo", ".........oodcmo", ".......oodcclcmo", "......odcllccmcmo",
      ".....odcllcmdkkmmo", ".....oclcmobFFFfmo", ".....ocmdoFeeFfeo",
      ".....omddobFFFffo", "......odmdbbffbo", ".......odmmddmmoo",
      ".....oomcllccmcmoo", "...oodmclccmmcBHmo", "...odcclcmmmcBBmmoo",
      "..odcclcmdmcBBmccmo", "..oclcmmodmBBmcmFFo", "..occmdodmBBmcmdffo",
      ".odcmdooBBmccmmoo", ".odcmdoBkHkkmmoo", ".ocmdooocmmclmmo",
      ".ocmdoodcmdcclmo", "ocmdoodcmdomclmo", "ocdoodcmdoobclmmo",
      "odo.odcdo..obcmco", "oo.odmdo...obmco", "...odoBo...okddo",
      "....obBo...okBBbo", "....oooo...oooooo",
    ],
    back: ["lccmcmmdo", "ccmcmmddo", "cmmcmmddo", "mmccmddoo"],
    groundStart: 9, groundEnd: 25,
  },
  "barrow-plate": {
    palette: { d: "#38334c", m: "#574b70", c: "#796792", l: "#b6a4c8", a: "#575865", A: "#88929b", H: "#d9d9d8" },
    rows: [
      ".........ooo", "......oooAAHoo", ".....oaAAlHHAao", ".....oAlcmHAAAao",
      "....oaAlcmHaaAao", "....oaaaHHHllllao", ".....oFFeeAeFFfo",
      ".....oddAAHAAddo", "......oaaAlAAao", "..ooo..odaAadoo..oo",
      ".oAlAHooooHHooooHAAlo", "oAlccHAaAlllllaAHlcclo", "oAccmAHAAHHlHAAAlccmmo",
      "oAmmdAAAlccHclAAmmdmmo", ".odddooAmccHcmAoooddo",
      "..oaooAmcmmHcmAoaoo", "..odooAAlcAHmAloFFo", "..oooAAmAAAHAaAoFFo",
      ".....okkBHBBkkoo", "....odmclmccAAmo", "....omcHAmdcHAmo", "....omccmodmccmo",
      ".....oaAAo.oaAAo", ".....oAAao.oaAAo", ".....oaAao.oaAAo",
      "....oaAAao.oaAAAoo", "....oooooo.ooooooo",
    ],
    back: ["AAlcmAao", "AAAlcAao", "aAAAAaao", "aaaAaado"],
    groundStart: 9, groundEnd: 22,
  },
};

// Material slots on a weapon: the dark outline, shadow, face, hot edge and inlay.
const weapons = {
  "ember-maul": {
    palette: ["#302728", "#755031", "#bb7940", "#f1bf6d", "#ffdb94"],
    facets: [
      [0, [[-8,-14],[-6,-17],[4,-17],[7,-15],[7,-9],[4,-7],[-6,-7],[-8,-9]]],
      [1, [[-7,-13],[-4,-15],[5,-15],[6,-13],[6,-10],[3,-8],[-6,-8]]],
      [2, [[-5,-15],[4,-15],[4,-10],[-5,-10]]],
      [3, [[-6,-15],[3,-16],[5,-14],[-5,-13]]],
      [1, [[-3,-15],[-1,-15],[-1,-9],[-3,-9]]],
      [3, [[4,-15],[6,-14],[6,-10],[4,-9]]],
      [4, [[0,-13],[2,-13],[2,-11],[0,-11]]],
    ],
    glint: [4,-15],
  },
  "tide-glaive": {
    palette: ["#1b303c", "#345574", "#5791a9", "#acf7e3", "#dafff2"],
    facets: [
      [0, [[-2,-7],[-3,-12],[-1,-19],[4,-22],[3,-18],[6,-20],[4,-13],[1,-9]]],
      [1, [[-2,-10],[-2,-14],[0,-18],[3,-20],[1,-14],[4,-17],[3,-13],[0,-9]]],
      [2, [[-2,-12],[0,-18],[3,-20],[1,-16],[0,-12]]],
      [3, [[0,-18],[3,-21],[1,-17],[-1,-13]]],
      [4, [[-3,-9],[1,-10],[2,-8],[-2,-7]]],
    ],
    glint: [1,-17],
  },
  "barrow-cleaver": {
    palette: ["#292538", "#544462", "#8c6a9f", "#cfb5dd", "#f0d6e8"],
    facets: [
      [0, [[-5,-18],[-1,-16],[1,-16],[4,-14],[7,-16],[7,-10],[5,-5],[2,-3],[2,-8],[-1,-11],[-5,-10]]],
      [1, [[-4,-16],[-1,-14],[1,-15],[4,-12],[6,-14],[6,-10],[4,-6],[3,-5],[3,-9],[-1,-12],[-4,-11]]],
      [2, [[1,-14],[4,-12],[6,-14],[5,-9],[3,-8],[2,-11]]],
      [3, [[6,-15],[6,-10],[4,-6],[3,-5],[4,-9]]],
      [2, [[-4,-16],[-1,-14],[-2,-12],[-4,-12]]],
      [4, [[-1,-13],[1,-13],[1,-11],[-1,-11]]],
    ],
    glint: [5,-11],
  },
};

export function hasGearArt(kind) {
  return Object.hasOwn(armor, kind) || Object.hasOwn(weapons, kind);
}

function paintRows(ctx, rows, ink, x, y, flash) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length;) {
      const start = i++;
      while (i < row.length && row[i] === row[start]) i++;
      if (ink[row[start]]) {
        ctx.fillStyle = flash || ink[row[start]];
        ctx.fillRect(x + start, y + j, i - start, 1);
      }
    }
  }
}

for (const style of Object.values(armor)) style.palette = { ...characterInk, ...style.palette };

export function drawWornArmor(ctx, kind, facing, flash) {
  const style = armor[kind];
  if (!style) return false;
  paintRows(ctx, style.rows, style.palette, 2, 2, flash);
  if (facing.y < 0) paintRows(ctx, style.back, style.palette, 10, 7, flash);
  return true;
}

function drawWeapon(ctx, style, x, y, angle, options, flash) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  function transform([u,v]) {
    return [Math.round(x + u*cos - v*sin), Math.round(y + u*sin + v*cos)];
  }
  function segment(a,b,color,width) {
    stroke(ctx, ...transform(a), ...transform(b), flash || color, width);
  }
  segment([0,4],[0,-13],"#28262c",3);
  segment([1,4],[1,-13],"#a47147",1);
  segment([0,-6],[1,-6],"#e4bb75",2);
  segment([0,3],[1,3],"#c8a76c",2);
  for (const [tone, vertices] of style.facets) {
    shape(ctx, vertices.map(transform), flash || style.palette[tone]);
  }
  if ((options.storm || options.forged) && !flash) {
    const [gx,gy] = transform(style.glint);
    stroke(ctx,gx-2,gy,gx+2,gy,options.storm ? "#8bf4ff" : "#ffe9a2");
    stroke(ctx,gx,gy-2,gx,gy+2,options.storm ? "#ddffff" : "#fff3c5");
  }
}

export function drawWornWeapon(ctx, kind, swing, options, flash) {
  const style = weapons[kind];
  if (!style) return false;
  const angle = swing === null ? 0.31 : -0.7 + 2.85 * Math.sin(Math.PI * swing);
  drawWeapon(ctx, style, 20, 20, angle, options, flash);
  return true;
}

export function drawGearDrop(ctx, kind, hop) {
  const coat = armor[kind];
  if (coat) {
    const rows = coat.rows.slice(coat.groundStart, coat.groundEnd);
    paintRows(ctx, rows, coat.palette, 5, 25 - rows.length - hop);
  } else {
    drawWeapon(ctx, weapons[kind], 11, 23 - hop, 0.66, {}, null);
  }
}
