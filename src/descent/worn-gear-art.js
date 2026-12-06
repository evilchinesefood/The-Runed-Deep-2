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
  "chain-hook": {
    palette:["#181d28","#586272","#a9bdc5","#f2e7ca","#de984c"],
    facets:[
      [0,[[-3,-12],[-4,-17],[-1,-21],[5,-22],[9,-18],[9,-11],[5,-7],[4,-14],[6,-12],[6,-17],[3,-19],[0,-17],[1,-12]]],
      [2,[[-2,-12],[-3,-16],[0,-20],[5,-21],[8,-18],[8,-12],[5,-9],[5,-12],[7,-14],[6,-18],[3,-20],[-1,-17],[0,-13]]],
      [3,[[0,-20],[5,-21],[7,-19],[2,-19],[-2,-16]]],
      [4,[[-2,-12],[1,-12],[2,-9],[-2,-9]]],
      [1,[[-4,-8],[-2,-11],[1,-9],[0,-6],[-3,-5]]],
      [3,[[-3,-8],[-2,-10],[-1,-9],[-2,-7]]],
    ],
    glint:[6,-18],
  },
  "kiln-breaker": {
    palette:["#28232b","#65443f","#925849","#fb702d","#ffe3a5"],
    facets:[
      [0,[[-9,-18],[-4,-18],[-2,-16],[3,-17],[5,-20],[10,-18],[9,-9],[4,-6],[1,-8],[-6,-7],[-9,-10]]],
      [1,[[-8,-16],[-4,-16],[-2,-14],[5,-15],[6,-18],[8,-17],[7,-10],[3,-8],[-6,-9]]],
      [2,[[-7,-14],[4,-15],[5,-10],[-6,-9]]],
      [3,[[-6,-13],[-4,-14],[-4,-10],[-6,-10]]],
      [3,[[-2,-14],[0,-14],[0,-10],[-2,-10]]],
      [4,[[2,-14],[4,-14],[4,-11],[2,-10]]],
      [4,[[6,-18],[9,-17],[8,-15],[6,-15]]],
    ],
    glint:[2,-13],
  },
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
  "watch-sword": {
    palette: ["#202732", "#606e81", "#b0c3d0", "#f0f4ed", "#d9ac60"],
    facets: [
      // Ridged, straight blade and downturned brass quillons.
      [0, [[-3,-5],[-3,-17],[0,-21],[3,-17],[3,-5]]],
      [1, [[0,-20],[2,-16],[2,-5],[0,-5]]],
      [2, [[0,-19],[0,-6],[-2,-6],[-2,-16]]],
      [3, [[-2,-16],[0,-20],[-1,-15],[-1,-7],[-2,-6]]],
      [0, [[-7,-3],[-5,-7],[4,-7],[7,-3],[4,-3],[2,-5],[-4,-5]]],
      [4, [[-6,-4],[-4,-6],[4,-6],[6,-4],[3,-5],[-4,-5]]],
      [3, [[-2,-6],[1,-7],[2,-5],[0,-4]]],
    ],
    glint: [-1,-12],
  },
  "verdigris-axe": {
    palette: ["#172f2e", "#366453", "#579d78", "#b7ebbb", "#d2a66b"],
    facets: [
      // A single broad bearded head sweeps down from the socket.
      [0, [[-5,-15],[-3,-17],[0,-16],[3,-17],[5,-19],[8,-17],[8,-13],[7,-9],[5,-6],[1,-3],[2,-9],[-1,-12],[-5,-12]]],
      [1, [[-4,-15],[-2,-16],[1,-14],[5,-17],[7,-17],[7,-13],[5,-9],[2,-6],[3,-10],[0,-13],[-4,-13]]],
      [2, [[1,-14],[5,-17],[7,-16],[6,-12],[5,-10],[3,-8],[3,-11]]],
      [3, [[7,-17],[8,-16],[7,-12],[5,-8],[1,-4],[4,-10],[6,-13]]],
      [4, [[-2,-16],[1,-15],[1,-12],[-1,-12]]],
    ],
    glint: [6,-12],
  },
  "cinder-flail": {
    palette: ["#28232a", "#713941", "#b7554b", "#ee9980", "#c5c4ac"],
    facets: [
      // Three iron links form a slack arch from the haft to the spiked ball.
      [0, [[-1,-12],[0,-15],[2,-17],[5,-17],[7,-15],[8,-10],[6,-8],[5,-14],[3,-15],[1,-13],[1,-11]]],
      [4, [[-1,-13],[1,-16],[3,-16],[1,-14],[0,-12]]],
      [4, [[4,-16],[6,-15],[6,-13],[5,-14]]],
      [4, [[6,-13],[7,-12],[7,-10],[6,-10]]],
      [0, [[2,-10],[5,-9],[7,-12],[8,-9],[11,-9],[10,-6],[12,-4],[9,-3],[9,0],[6,-2],[4,0],[3,-3],[0,-4],[2,-6]]],
      [1, [[2,-8],[5,-8],[7,-10],[8,-8],[10,-8],[9,-6],[10,-4],[8,-3],[8,-2],[6,-3],[4,-2],[4,-4],[2,-5],[3,-6]]],
      [2, [[3,-7],[5,-8],[8,-8],[8,-6],[6,-3],[4,-4]]],
      [3, [[3,-7],[5,-8],[7,-8],[5,-6],[4,-6]]],
      [4, [[8,-5],[10,-5],[8,-3]]],
    ],
    glint: [5,-7],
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

// Ground and worn positions use the same inked glyphs. Small jewelry uses a
// single bright setting on the figure, so it stays readable at dungeon zoom.
const accessories = {
  quiver:{behind:true,worn:[0,9],ink:["#534030","#94704a","#d1b281","#f1dcaf"],rows:[
    ".do..do..do",".dbo.dbo.do","..bo..bo.bo","..bo..bobo.","..obbbbboo.","..odcccbo..",
    "...obcbao..","...obcbao..","...oabao...","....obao...","....ooo...."]},
  "forked-quiver":{behind:true,worn:[0,7],ink:["#35455a","#53738b","#a3cfce","#ffe49f"],rows:[
    "ddo...do.do",".dbo.ododo.","..boo.dbbo.","...bo..bo..","...bo..bo..","..ooddddbo.",
    "..ocbbbcbo.","...ocbcbo..","...obccbo..","....ocbo...","....oabo...",".....oo...."]},
  "ashwake-cloak":{behind:true,worn:[-3,14],ink:["#482e39","#71434a","#cc663d","#ffd596"],rows:[
    ".......oooo...", ".....oabbcco..", "....oabbbabco.", "...oabcbbbaoo.", "...oabbcbabao.",
    "..oabbbcbabao.", ".oababbbccbao.",".oabcbaabbcbao","oabcbbabbcbaao","oabdbbcbdbbaoo",
    "oacdcbadbcboo.","ocdoobdcbooo..","oo...oco......"]},
  "thornward-targe":{layer:2,worn:[0,12],ink:["#364139","#62745c","#b5bd7d","#ffd6a2"],rows:[
    "o....o....o","oc..odo..co",".occcdccco.","..obdddbo..","oobcabacboo",".ocbdddbco.",
    ".oabcddbao.","..oabbabo..","..ocbbbco..","...obdbo...","....oco...."]},
  "thornward-gauntlets":{worn:[17,15],ink:["#364139","#62745c","#b5bd7d","#ffd6a2"],rows:[
    "..o.o.o..",".ocococoo","oabcccabo","oabdddbbo",".obababo.","..odddo..","..ooooo.."]},
  "thornward-mantle":{behind:true,worn:[-2,15],ink:["#364139","#62745c","#b5bd7d","#ffd6a2"],rows:[
    "..o...o..o...",".oc..ococo...","..obcdddbo...","...obbbcbo...","..obccbbcbo..",
    ".obbbccbbbo..",".obbccbbcbo..","obcbbbccbbbo.","ocbbccbbcbbo.","ocboobbbcboo.","oo...oocbboo."]},
  "briar-buckler": {layer:2, worn:[0,14], ink:["#41392b","#795e35","#ac9955","#d9d394"], rows:[
    "..o..o....","..obocoo..","ooabdcbooo",".obcbabco.","oabcddbbo.","oabcdcbco.",
    ".obbcbboo.","..ocaaabo.","..oobbooo.","....oo...."]},
  "thornwake-shield": {layer:2, worn:[0,11], ink:["#332d35","#603b42","#ae7a5b","#ffd594"], rows:[
    "o....o....o","oc..odo..co",".obocdcobo.","..ocbabco..","oobcdddcboo",".ocdadadco.",
    "oabcdddcbao","oacbdbdbcao",".obcdddcbo.","..obcdcbo..",
    "...obdbo...","...ocbco...","....odo....",".....o....."]},
  shield: { layer: 2, worn:[0,13], ink:["#3d464e","#738991","#b7c7c5","#dcaf65"], rows:[
    "..oooooo..",".oaaabbaao","oabcddbcao","oabdddbcao","oabbddbcao","oabbdabcao",
    ".oabbbaao.",".oaabbaao.","..oaaaao..","...oabo...","....oo...."] },
  helm: { worn:[6,3], ink:["#414659","#7a8498","#bfc8c6","#ecc689"], rows:[
    ".....ooo.....","...oabbbao...","..oabcbcbao..",".oabbdccbbao.","oabbddccbbaao",
    "oabbbbbbbbaao","oaocccccccooo","oo.........oo"] },
  "kiln-mitts": {worn:[17,16], ink:["#473336","#a15a3e","#ff922f","#ffde81"],rows:[
    "....oooo..","..ooacdbo.",".oabccdbo.","oabbccabo.","oaadccabo.",".obbabbbo.","..oddccdo.","..ooooooo."]},
  gloves: { worn:[17,16], ink:["#4b352f","#956341","#d39c61","#e0ba84"], rows:[
    ".ooo.oo.",".obooabo","oabbabco","oabbcbbo","oabbabco",".oaabbao","..odddo.","..oooo.."] },
  boots: { worn:[13,22], ink:["#423433","#875939","#bb7952","#d7b36e"], rows:[
    ".ooooo..",".odddo..",".obaoo..",".obcco..",".obbaoo.","oabbccbo","oaabbaao","oooooooo"] },
  necklace: { worn:[8,12], ink:["#5d4943","#b88654","#ebcb82","#57cabb"], rows:[
    "oco.....oco",".obo...obo.","..obo.obo..","...obcbo...","....odo....","...ocdco...","....odo....",".....o....."] },
  ring: { worn:[18,18], ink:["#77533c","#c79754","#f2d78f","#b585d2"], rows:[
    "...ooo...","..odddo..",".ocdddbo.","ocb...obo","oc.....bo","ob.....bo",".ob...ao.","..obbao..","...ooo..."] },
  cloak: { behind: true, worn:[-2,16], ink:["#323947","#3d6265","#6a9886","#ccb17c"], rows:[
    "......ooo....","....oabdco...","...oabbbbao..","...obbcbbbo..","..oabcbbcbo..",
    "..oabbcbbabo.",".oabbbcbbabo.",".obbcbbcbbabo","oabccbbbbbaao","oaacbboobbaa.","oobboo..oboo.","..oo.....o..."] },
  satchel: { layer: 0, worn:[1,11], ink:["#493b30","#905d39","#c09259","#e3bd76"], rows:[
    "...oooooo...","..obbbbbao..",".obccccbbao.","oabcccccbbao","odbbbbbabbdo","oabcddcbbabo",
    "oabbbbbbbabo","oacbaababbbo","oabbaabbbaao",".oaaaaaaaao.","..oooooooo.."] },
};
const accessoryOutline = "#22252a";
for (const style of Object.values(accessories)) {
  const [a,b,c,d] = style.ink;
  style.palette = {o:accessoryOutline,a,b,c,d};
}

// Socket stones use the same palette on the blade, bow and starting tools.
const socketColors = {
  tinder: "#ff963f", blast: "#ffbf5a", ember: "#eb825b",
  rime: "#8edff5", shard: "#b6c2ff", conduit: "#b5a3ff", storm: "#61e4e4",
  gore: "#f17a8a", iron: "#c4d7d1",
};

export function drawWeaponSocket(ctx, x, y, rune) {
  if (!rune) return;
  const [id, rank] = rune.split("-");
  const color = socketColors[id];
  if (!color) return;
  ctx.fillStyle = "#30303a";
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - 1, y - 2, 3, 5);
  ctx.fillRect(x - 2, y - 1, 5, 3);
  ctx.fillStyle = "#f2f5e5";
  ctx.fillRect(x - 1, y - 1, 2, 1);
  if (rank === "2") ctx.fillRect(x + 1, y + 1, 1, 1);
}

function drawBow(ctx, x, y, draw, storm, flash) {
  const line = (x1,y1,x2,y2,color,width=1) =>
    stroke(ctx,x+x1,y+y1,x+x2,y+y2,flash || color,width);
  const pull = Math.round(4 * draw);
  line(-4,-13,3,-7,"#342d2d",3);
  line(3,-7,4,3,"#342d2d",3);
  line(4,3,-2,11,"#342d2d",3);
  line(-4,-13,4,-6,"#d5ab66",1);
  line(4,-6,5,3,"#af7848",2);
  line(5,3,-2,11,"#d5ab66",1);
  line(-3,-12,-2-pull,0,"#eadabe");
  line(-2-pull,0,-1,10,"#c5bca4");
  line(-3-pull,0,9-pull,0,"#a68054");
  line(8-pull,-1,10-pull,0,storm ? "#b3fbff" : "#d2dcd7");
  line(8-pull,1,10-pull,0,storm ? "#b3fbff" : "#d2dcd7");
}

const accessoryLayers = Object.entries(accessories).sort(([, a], [, b]) => (a.layer ?? 1) - (b.layer ?? 1));

export function drawWornAccessories(ctx, styles, flash, behind = false) {
  if (!styles?.length) return;
  for (const [kind, style] of accessoryLayers) {
    if (Boolean(style.behind) !== behind || !styles.includes(kind)) continue;
    if (kind === "ring") {
      ctx.fillStyle = flash || style.palette.d;
      ctx.fillRect(...style.worn, 2, 2);
    } else {
      if (kind === "boots") paintRows(ctx, style.rows, style.palette, 5, 22, flash);
      paintRows(ctx, style.rows, style.palette, ...style.worn, flash);
    }
  }
}

export function hasGearArt(kind) {
  return kind === "bow" || Object.hasOwn(accessories, kind) || Object.hasOwn(armor, kind) || Object.hasOwn(weapons, kind);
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
  if (kind === "bow") {
    drawBow(ctx, 21, 17, swing === null ? 0 : Math.sin(Math.PI * swing), options.storm, flash);
    if (!flash) drawWeaponSocket(ctx, 24, 12, options.weaponRune);
    return true;
  }
  const style = weapons[kind];
  if (!style) return false;
  const angle = swing === null ? 0.31 : -0.7 + 2.85 * Math.sin(Math.PI * swing);
  drawWeapon(ctx, style, 20, 20, angle, options, flash);
  if (!flash) drawWeaponSocket(ctx, 20 + Math.round(7 * Math.sin(angle)), 20 - Math.round(7 * Math.cos(angle)), options.weaponRune);
  return true;
}

// Accessories are only a few pixels across on the hero. Frame their original
// sprite at inventory scale so the silhouette stays readable on a phone.
export function drawAccessoryIcon(ctx, kind) {
  const art = accessories[kind];
  if (!art) return false;
  const width = Math.max(...art.rows.map(row => row.length));
  const height = art.rows.length;
  const scale = Math.max(1, Math.floor(26 / Math.max(width, height)));
  ctx.save();
  ctx.translate(Math.floor((32 - width * scale) / 2), Math.floor((32 - height * scale) / 2));
  ctx.scale(scale, scale);
  paintRows(ctx, art.rows, art.palette, 0, 0);
  ctx.restore();
  return true;
}

export function drawGearDrop(ctx, kind, hop) {
  if (kind === "bow") { drawBow(ctx, 14, 17 - hop, 0, false); return; }
  const accessory = accessories[kind];
  if (accessory) {
    const width = Math.max(...accessory.rows.map(row => row.length));
    const scale = kind === "necklace" || kind === "ring" ? 2 : 1;
    ctx.save();
    ctx.translate(Math.floor((32 - width * scale) / 2), 25 - accessory.rows.length * scale - hop);
    ctx.scale(scale, scale);
    paintRows(ctx, accessory.rows, accessory.palette, 0, 0);
    ctx.restore();
    return;
  }
  const coat = armor[kind];
  if (coat) {
    const rows = coat.rows.slice(coat.groundStart, coat.groundEnd);
    paintRows(ctx, rows, coat.palette, 5, 25 - rows.length - hop);
  } else {
    drawWeapon(ctx, weapons[kind], 11, 23 - hop, 0.66, {}, null);
  }
}
