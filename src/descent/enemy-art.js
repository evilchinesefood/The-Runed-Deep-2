// Enemy figures occupy the same 32-pixel canvas as the hero. The outer contour
// carries the attack cue; the palette and headgear identify the local faction.
import { box, shape, stroke } from "./pixels.js";
import {drawBriarMatron,drawKilnRegent} from "./deep-rift-figures.js";

const palettes = {
  winch:  {d:"#453a39", s:"#776053", m:"#a4805c", l:"#d1af79", f:"#8ca069", h:"#c3d59a", a:"#b45239", b:"#fbab64", g:"#ffd28a"},
  cut:    {d:"#30464a", s:"#46676a", m:"#719393", l:"#a6bdb0", f:"#81a997", h:"#bfd4ad", a:"#8c6342", b:"#edba74", g:"#aff2d3"},
  barrow: {d:"#443949", s:"#615464", m:"#94828c", l:"#c1aaa5", f:"#ac9b7a", h:"#e9d5ae", a:"#8e4654", b:"#e59d8c", g:"#ffdbac"},
  glassworks:{d:"#312e3c",s:"#4f4656",m:"#817080",l:"#b7a7ae",f:"#ad7552",h:"#edc594",a:"#a44535",b:"#f88b3e",g:"#ffe18a"},
  stormroot: {d:"#392f2c", s:"#684b39", m:"#a1754c", l:"#d7b47a", f:"#657653", h:"#cbd59a", a:"#366966", b:"#e5a449", g:"#ffdf87"},
  observatory: {d:"#282c43", s:"#40506e", m:"#7484a3", l:"#bdc8d7", f:"#a17b56", h:"#ecd095", a:"#685177", b:"#ceac6d", g:"#afecfa"},
  saltwake: {o:"#16131e", d:"#493743", s:"#805451", m:"#bd8972", l:"#f3dcc4", f:"#976c75", h:"#f7d7bb", a:"#69475d", b:"#fbe6bf", g:"#d5ffed"},
  chainworks: {d:"#20232c", s:"#40495b", m:"#647488", l:"#b9c9cf", f:"#a68d78", h:"#f1ceb1", a:"#a8482a", b:"#e88749", g:"#ffed99"},
  gloamvault: {d:"#28252e", s:"#4d4350", m:"#766471", l:"#b09b93", f:"#8f6452", h:"#dba381", a:"#795341", b:"#d9aa59", g:"#ffe3a0"},
  cloister:{d:"#344350", s:"#546878", m:"#819bad", l:"#bdd7de", f:"#a9bcca", h:"#dfebdf", a:"#655e91", b:"#b8b7ef", g:"#c4fffb"},
};
const outline = "#202029";
const steel = "#aebbbb";
const steelLight = "#e4e6ce";

const nimble = [
  "    ooooo    oo",
  "  oodmlllmo oho",
  " odssmllmmdofho",
  "odsmmdsssddffo",
  " ooddfffhffffo",
  "   offoofffoo",
  "    ofgofhhho",
  "    odffssdo",
  "   odasssao",
  "  odmaabsaao",
  " odmmsssbdado",
  " odmsdmdssmdo",
  "  offoaaaamdo",
  "   oosssllfo",
  "    oddssdoo",
  "   odssoddso",
  "   odso odsso",
  "  odssso odsso",
  "  ommso  osmmmo",
  "   oooo   ooooo",
];
const heavy = [
  "      oooooooo",
  "    oodssmllmmo",
  "   oddsmmllmlmmo",
  "   ossmllllllmso",
  "   oddddssdddddo",
  "   odfgoddfgffo",
  "    offsmmlffo",
  "  ooossddmmssooo",
  " odsmmlmssmllmmmo",
  "odmmllmsammmlllmmo",
  "osmmmsdasbsmsmmmsso",
  "odsdddasbbbsdddmddo",
  " odfsdmssslmdssmso",
  " offodsdmdmmooffo",
  "  ooosslllmmo ooo",
  "    odddsssdo",
  "   odssdooosso",
  "   odmsdo odso",
  "  oddsmmo odsmmo",
  "  osmmmoo osmmmo",
  "  oooooo  oooooo",
];
const robe = [
  "         ooo",
  "       oodmso",
  "      odssmso",
  "    oodmmmsso",
  "   osmmllmsso",
  "  odmsdoddmdo",
  "  odsdggodmso",
  "   odddddmso",
  "    osddso",
  "   odmaamso",
  "  odsmaabsso",
  " odsmmaabssmo",
  "odssmadabmssmo",
  "ossoasbbammfoo",
  "ooo dsaabmmfoo",
  "   odsaadmmso",
  "   ossbadmmmo",
  "  odssbaasmmsso",
  " odsddbasdssmmlso",
  "osdoosbasdoodmmso",
  "oo   oooo     ooo",
];
const beast = [
  "             oo    ooo",
  "     ooooo   ofo  ohho",
  "   oosmmmlso offsofhho",
  " oodmmllllmsoooffmmo",
  "odsmmlllllmmmsmffho",
  "odsmmsmmmmssmssffo",
  "odsmsmmssmmmssffgso",
  " odsdssmmsssdffhhffo",
  "  odssddsssdooofhhho",
  "  odso ossso   oooo",
  "  osso odmso",
  " odhho  ohho",
  " oooo   oooo",
];
const crawler = [
  "      ooooo",
  "    oosmmllsoo",
  "   osmmllmmmlso",
  "  odsllmslmdmso",
  " odsmlmmmlmdssso",
  " odsmmsssmsdsfffo",
  "  ossmdsssdffgofo",
  "   oddssdddffhofo",
  "     oooo oooooo",
];
const tusker = [
  "             oo",
  "      ooo  oolfomoo",
  "    oosllsoolfssmmmo",
  "  oodmllllmmssmmlmmo",
  " odsmlmlmlmssmmllmoo",
  "odssmmmlmsssmmlllmso",
  "odssmmmmsdmmmsmmmsso",
  "odsmmssmsdsmsdfffgmmo",
  " odsddssssdsdffhhdffo",
  "  odssoddmsooffhffffo",
  "  odso ossso odhfhho",
  "  odoo osso   ooooo",
  "  osso osso",
  " osmmsoommo",
  " oooo  oooo",
];
const silhouettes = {rat:beast, skitter:crawler, charger:tusker, brute:heavy, keeper:heavy, chanter:robe};
const compiled = new Map();
function printBody(ctx, rows, x, y, palette, flash) {
  if (!compiled.has(rows)) {
    const spans = [];
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length;) {
        const start = dx, color = row[dx++];
        while (row[dx] === color) dx++;
        if (color !== " ") spans.push([start, dy, dx - start, color]);
      }
    });
    compiled.set(rows, spans);
  }
  for (const [dx, dy, w, color] of compiled.get(rows)) {
    ctx.fillStyle = flash || (color === "o" ? palette.o ?? outline : palette[color]);
    ctx.fillRect(x + dx, y + dy, w, 1);
  }
}
function handle(c, x, y, endX, endY, color, flash) {
  stroke(c, x, y, endX, endY, flash || outline, 3);
  stroke(c, x + 1, y + 1, endX + 1, endY + 1, flash || color);
}

function costume(c, theme, x, y, p, flash) {
  const ink = color => flash || color;
  if (theme === "winch") {
    box(c, x, y + 1, 11, 2, ink(p.s));
    box(c, x + 5, y, 4, 4, ink(outline));
    box(c, x + 6, y, 2, 2, ink(p.g));
  } else if (theme === "cut") {
    shape(c, [[x-2,y+3],[x+1,y],[x+8,y-1],[x+13,y+3],[x+13,y+5],[x+3,y+4]], ink(p.s));
    stroke(c, x+1,y+2,x+10,y+2, ink(p.l));
    stroke(c, x+2,y+5,x-1,y+10, ink(p.a), 2);
  } else if (theme === "glassworks") {
    shape(c,[[x-1,y+1],[x+1,y-2],[x+8,y-2],[x+12,y+1],[x+10,y+6],[x+7,y+4],[x+2,y+5]],ink(p.s));
    box(c,x+2,y+1,7,2,ink(p.g));
    box(c,x+4,y+1,1,2,ink(p.d));
    stroke(c,x+9,y+3,x+12,y+8,ink(p.m),2);
  } else if (theme === "stormroot") {
    // Splintered bark mask, with sprouting twigs above its left temple.
    shape(c, [[x-2,y+3],[x,y-2],[x+4,y],[x+7,y-2],[x+12,y+2],[x+9,y+9],[x+5,y+5],[x+1,y+6]], ink(p.s));
    stroke(c,x+2,y+1,x-2,y-4,ink(p.l),2);
    stroke(c,x-1,y-3,x+1,y-6,ink(p.h));
    stroke(c,x+2,y+3,x+6,y+4,ink(p.g));
  } else if (theme === "observatory") {
    // A brass meridian arc and a pale lens set into the visor.
    handle(c,x-2,y+2,x+2,y-3,p.b,flash);
    handle(c,x+2,y-3,x+9,y-2,p.b,flash);
    shape(c, [[x-2,y+3],[x+11,y],[x+13,y+3],[x+8,y+7],[x+1,y+6]],ink(p.d));
    box(c,x+7,y+1,4,4,ink(p.b));
    box(c,x+8,y+2,2,2,ink(p.g));
  } else if (theme === "saltwake") {
    // Salt-cutters wear a scalloped shell above a knotted diving hood.
    shape(c,[[x-3,y+3],[x-1,y-1],[x+2,y-3],[x+7,y-4],[x+11,y-2],[x+13,y+3],[x+9,y+5],[x+2,y+4]],ink(p.l));
    for (const rib of [1,5,9]) stroke(c,x+rib,y-2,x+5,y+3,ink(p.m));
    stroke(c,x+2,y+6,x+8,y+6,ink(p.a),2);
  } else if (theme === "chainworks") {
    shape(c, [[x-3,y+4],[x,y-3],[x+7,y-5],[x+12,y-1],[x+14,y+4],[x+10,y+5],[x,y+5]], ink(p.s));
    stroke(c,x-2,y+3,x+12,y+3,ink(p.b),2);
    box(c,x+2,y-3,4,5,ink(p.d)); box(c,x+3,y-2,2,3,ink(p.g));
  } else if (theme === "gloamvault") {
    shape(c,[[x-2,y+4],[x-1,y-2],[x+2,y-4],[x+9,y-4],[x+12,y-2],[x+12,y+6],[x+9,y+9],[x+8,y+3],[x+1,y+5]], ink(p.s));
    box(c,x,y,10,2,ink(p.b));
    box(c,x+3,y-4,4,7,ink(p.b));
    box(c,x+4,y-3,2,3,ink(p.g));
  } else if (theme === "barrow") {
    handle(c, x+1,y+4,x-2,y-2, p.h, flash);
    handle(c, x+9,y+3,x+12,y-1, p.h, flash);
    box(c,x+2,y+2,7,2,ink(p.a));
  } else {
    shape(c, [[x-1,y+3],[x+1,y-2],[x+4,y],[x+6,y-4],[x+9,y],[x+12,y-1],[x+11,y+4]],ink(p.m));
    stroke(c,x+2,y+3,x+10,y+3,ink(p.g));
  }
}

function beastFigure(c, enemy, p, wind, swing, flash) {
  const ink = color => flash || color;
  const {role,theme} = enemy;
  if (role === "skitter") {
    const stride = swing > 0 ? 2 : 0;
    for (const x of [4, 10, 16, 21]) {
      handle(c, x + 2,22,x - 2,24, p.s,flash);
      stroke(c,x-2,24,x-3+stride,28,ink(p.l));
      handle(c, x + 2,17,x + 4,14,p.m,flash);
    }
    printBody(c,crawler,3,14,p,flash);
    if (theme === "cut") {
      box(c,22,15,5,4,ink(p.l)); box(c,25,13,3,2,ink(p.h)); box(c,22,13,2,2,ink(p.h));
    } else if (theme === "glassworks") {
      for (const x of [7,12,17]) shape(c,[[x,18],[x+4,10],[x+4,17]],ink(p.l));
    } else if (theme === "stormroot") {
      shape(c,[[5,17],[7,11],[12,9],[17,12],[19,17],[14,21],[8,20]],ink(p.d));
      shape(c,[[6,16],[8,12],[12,10],[16,13],[17,17],[13,19],[8,18]],ink(p.b));
      stroke(c,8,14,12,11,ink(p.g),2);
    } else if (theme === "observatory") {
      box(c,6,12,12,7,ink(p.d));
      box(c,8,11,8,9,ink(p.b));
      box(c,9,13,6,5,ink(p.s));
      stroke(c,11,16,14,13,ink(p.g));
      handle(c,20,18,26,13,p.b,flash);
      box(c,25,11,3,3,ink(p.h));
    } else if (theme === "saltwake") {
      shape(c,[[4,18],[5,13],[9,10],[15,10],[19,13],[18,18],[14,20],[8,20]],ink(p.m));
      for (const rib of [6,10,15]) stroke(c,rib,13,12,18,ink(p.b));
      shape(c,[[20,17],[24,11],[26,10],[24,15],[28,13],[27,17],[23,19]],ink(p.h));
    } else if (theme === "gloamvault") {
      shape(c,[[4,16],[6,11],[15,9],[21,13],[18,18],[11,20],[6,19]],ink(p.b));
      stroke(c,7,15,14,13,ink(p.d),2);
      stroke(c,12,11,14,17,ink(p.s),2);
    } else if (theme === "cloister") {
      shape(c,[[10,16],[13,9],[15,17]],ink(p.g));
      shape(c,[[6,18],[6,13],[10,16]],ink(p.l));
    } else {
      stroke(c,9,17,13,15,ink(p.b),2);
    }
    return;
  }
  if (role === "rat") {
    stroke(c,4,23,0,18,ink(p.f),2);
    stroke(c,0,18,2,16,ink(p.h));
    printBody(c,beast,4,14,p,flash);
    if (theme === "cut") shape(c,[[8,16],[10,12],[12,15],[14,11],[16,15]],ink(p.m));
    if (theme === "barrow") for (const dx of [8,11,14]) stroke(c,dx,19,dx+1,23,ink(p.h));
    if (theme === "glassworks") shape(c,[[7,17],[8,12],[11,16],[14,11],[16,16]],ink(p.b));
    if (theme === "stormroot") {
      shape(c,[[8,23],[2,22],[0,17],[1,12],[4,14],[4,18],[9,20]],ink(p.s));
      stroke(c,1,13,3,16,ink(p.h),2);
    }
    if (theme === "observatory") {
      shape(c,[[17,17],[14,9],[15,7],[18,8],[21,17]],ink(p.s));
      shape(c,[[19,17],[20,7],[23,5],[24,8],[22,17]],ink(p.h));
      stroke(c,21,14,22,8,ink(p.m));
    }
    if (theme === "saltwake") {
      shape(c,[[9,21],[4,17],[1,16],[0,19],[4,22],[9,24]],ink(p.m));
      stroke(c,17,22,23,22,ink(p.h),2);
    }
    if (theme === "gloamvault") {
      shape(c,[[10,20],[5,15],[1,12],[1,17],[6,21]],ink(p.b));
      stroke(c,11,17,21,17,ink(p.l),2);
    }
    if (theme === "cloister") stroke(c,8,17,15,15,ink(p.g),2);
    return;
  }
  const dip = wind ? 2 : swing;
  printBody(c,tusker,3,12 + dip,p,flash);
  handle(c,22,20+dip,27,17+dip,p.h,flash);
  if (theme === "stormroot") {
    handle(c,22,16+dip,17,7+dip,p.l,flash);
    handle(c,17,7+dip,11,4+dip,p.l,flash);
    stroke(c,18,9+dip,21,5+dip,ink(p.h),2);
    stroke(c,15,6+dip,15,2+dip,ink(p.h),2);
  } else if (theme === "observatory") {
    const ring = [[18,17],[14,12],[16,8],[21,7],[25,10],[24,14],[20,15]];
    for (let i=1;i<ring.length;i++) {
      const [x,y] = ring[i-1], [endX,endY] = ring[i];
      handle(c,x,y+dip,endX,endY+dip,p.b,flash);
    }
    box(c,19,10+dip,2,3,ink(p.g));
  } else if (theme === "saltwake") {
    for (const x of [21,25]) {
      handle(c,x,20+dip,x+1,26+dip,p.h,flash);
      stroke(c,x+1,26+dip,x+4,28+dip,ink(p.h),2);
    }
  } else if (theme === "gloamvault") {
    box(c,17,13+dip,9,6,ink(p.d)); box(c,18,14+dip,7,3,ink(p.b));
    handle(c,21,15+dip,25,8+dip,p.b,flash);
    stroke(c,25,8+dip,29,7+dip,ink(p.g),2);
  } else if (theme === "cloister" || theme === "barrow") {
    handle(c,22,17+dip,19,11+dip,p.l,flash);
    handle(c,19,11+dip,13,9+dip,p.h,flash);
    if (theme === "cloister") stroke(c,16,10+dip,16,7+dip,ink(p.g),2);
  } else {
    handle(c,22,23+dip,28,20+dip,p.h,flash);
    box(c,28,17+dip,2,4,ink(p.h));
  }
  stroke(c,8,17+dip,14,14+dip,ink(p.b),2);
}

export function raiderArmament(c, theme, swing, flash) {
  const p = palettes[theme], ink = color => flash || color;
  // Broad shield on the near forearm and a short billhook on the far hand.
  // Keep the space above the shoulders clear so a pike is legible in a crowd.
  shape(c, [[3,14],[9,13],[13,16],[12,22],[7,25],[2,22],[1,17]], ink(outline));
  shape(c, [[3,16],[8,14],[11,16],[10,21],[7,23],[3,21]], ink(p.a));
  stroke(c,3,16,7,14,ink(p.l),2);
  box(c,5,17,4,4,ink(p.s));box(c,6,17,2,2,ink(p.g));
  const x = 21 + swing, y = 18 + swing;
  handle(c,x-2,y+6,x,y,p.l,flash);
  shape(c, [[x-1,y+2],[x+1,y-3],[x+4,y-5],[x+8,y-5],[x+7,y-1],[x+5,y+1],[x+5,y-2],[x+2,y+1],[x+1,y+3]], ink(outline));
  shape(c, [[x,y+1],[x+2,y-3],[x+5,y-4],[x+7,y-4],[x+6,y-1],[x+5,y-2],[x+2,y]], ink(steel));
  stroke(c,x+3,y-3,x+6,y-4,ink(steelLight));
}

function tool(c, enemy, p, wind, swing, flash) {
  const {role, theme} = enemy;
  const ink = color => flash || color;
  if (role === "slinger") {
    // Cocked sling forms an empty loop above the hood; after release it
    // stretches into a narrow lash aimed toward the target.
    const x = wind ? 19 : 23 + swing, y = wind ? 9 : 16;
    handle(c,18,19,x,y,p.f,flash);
    const tipX = wind ? x-7 : x+3, tipY = wind ? y-6 : y-8;
    stroke(c,x,y,tipX-3,tipY+2,ink(p.l));
    stroke(c,x,y,tipX+2,tipY-1,ink(p.l));
    box(c,tipX-3,tipY-1,5,4,ink(outline));box(c,tipX-2,tipY,3,2,ink(p.g));
    box(c,7,20,6,5,ink(p.a));box(c,7,20,5,1,ink(p.b));
  } else if (role === "keeper") {
    const x = wind ? 13 : 24+swing, y = wind ? 3 : 13+swing;
    handle(c,17,21,x,y,p.l,flash);
    box(c,x-5,y-2,11,6,ink(outline));box(c,x-4,y-1,9,4,ink(p.m));
    box(c,x-4,y-1,9,1,ink(steelLight));box(c,x+3,y,2,3,ink(p.b));
    // Brass key on the apron reads against a dark square at gameplay zoom.
    box(c,11,18,5,5,ink(outline));box(c,12,19,3,3,ink("#edbf68"));box(c,13,20,1,1,ink(outline));
    box(c,13,21,2,5,ink("#edbf68"));box(c,14,24,3,2,ink("#edbf68"));
  } else if (role === "raider") {
    raiderArmament(c,theme,swing,flash);
  } else if (role === "lancer") {
    const left = wind ? 3 : 9, high = wind || swing ? 17 : 3;
    const tip = wind ? 25 : 29;
    handle(c,left,wind || swing ? 19 : 28,tip-3,high+3,p.m,flash);
    shape(c,[[tip-6,high+2],[tip,high-1],[tip-1,high+5],[tip-4,high+6]],ink(steel));
    box(c,tip-1,high,1,2,ink(steelLight));
    shape(c,[[tip-5,high+4],[tip-8,high+4],[tip-10,high+9],[tip-7,high+8]],ink(p.b));
  } else if (role === "bombardier") {
    const x = wind ? 21 : 22+swing, y = wind ? 6 : 17+swing;
    handle(c,17,19,x,y+2,p.f,flash);
    shape(c,[[x-4,y],[x-2,y-3],[x+2,y-3],[x+4,y],[x+4,y+4],[x+1,y+6],[x-4,y+4]],ink(outline));
    box(c,x-3,y,6,4,ink(p.a));box(c,x-2,y-1,3,2,ink(p.b));
    stroke(c,x+1,y-3,x+3,y-5,ink(p.l));box(c,x+3,y-6,2,2,ink(p.g));
  } else if (role === "chanter") {
    const x = wind ? 24 : 23+swing;
    handle(c,21,27,x,8,p.m,flash);
    const y = wind ? 4 : 7;
    shape(c,[[x+1,y-3],[x+5,y+1],[x+1,y+6],[x-3,y+1]],ink(outline));
    shape(c,[[x+1,y-2],[x+4,y+1],[x+1,y+4],[x-2,y+1]],ink(p.b));
    box(c,x,y,2,2,ink(p.g));
    if (wind) for (const [dx,dy] of [[-4,3],[5,5],[-2,-3]]) box(c,x+dx,y+dy,2,2,ink(p.g));
  } else if (role === "brute") {
    handle(c,18,16,25,24,p.m,flash);
    box(c,21,22,9,6,ink(outline));box(c,22,22,7,4,ink(p.m));box(c,23,23,3,2,ink(p.l));
    for (const dx of [4,8,12]) {
      box(c,dx,12+dx/4,3,3,ink(outline));box(c,dx,12+dx/4,2,1,ink(steel));
    }
  }
  if (role === "bombardier" && theme === "cloister") stroke(c,9,16,7,22,ink(p.g));
}

function bellKeeperFigure(c, intent, swing, flash) {
  const ink = color => flash || color;
  const brass = ink("#c18a54"), gold = ink("#ffe2a0"), iron = ink("#33303a");
  // A cracked bronze bell hides the head. Its flared lip sits above the eyes.
  printBody(c, heavy, 3, 9, palettes.winch, flash);
  shape(c, [[4,14],[7,9],[8,5],[11,3],[14,3],[14,1],[18,1],[18,4],
    [21,6],[22,11],[25,14],[25,16],[3,16]], iron);
  shape(c, [[5,13],[9,9],[10,5],[15,4],[20,7],[21,11],[23,14],[5,14]], brass);
  stroke(c,10,7,13,5,gold);
  box(c,4,13,19,2,gold);
  stroke(c,17,6,15,9,iron);
  stroke(c,15,9,18,11,iron);
  stroke(c,18,11,17,15,iron);
  box(c,10,16,3,1,ink("#ffab66"));
  box(c,16,16,3,1,ink("#ffab66"));
  shape(c, [[7,19],[12,20],[15,25],[13,28],[8,26],[5,28]], ink("#8d4537"));
  stroke(c,7,19,13,22,brass,2);

  // The handbell rises on the left for a toll. The iron striker lifts on the right for a swing.
  const bellY = intent?.attack === "bell-toll" ? 6 : 16;
  handle(c,8,18,5,bellY+2,brass,flash);
  box(c,3,bellY,3,2,iron);
  shape(c, [[2,bellY+2],[6,bellY+2],[7,bellY+6],[9,bellY+8],[0,bellY+8]], brass);
  box(c,0,bellY+7,9,2,gold);
  box(c,4,bellY+9,2,2,iron);
  const high = intent?.attack === "clapper-swing";
  const tipX = high ? 24 : 26 + swing, tipY = high ? 4 : 24 - swing;
  handle(c,19,18,tipX,tipY,steel,flash);
  shape(c, [[tipX-3,tipY-2],[tipX+2,tipY-3],[tipX+4,tipY],[tipX+2,tipY+4],
    [tipX-2,tipY+4],[tipX-4,tipY+1]], iron);
  stroke(c,tipX-2,tipY-1,tipX+1,tipY-2,gold);
  box(c,tipX-2,tipY,4,3,ink("#9a8375"));
}

function sluiceWardenFigure(c, intent, swing, flash) {
  const ink = color => flash || color;
  const metal = ink("#94694d"), rim = ink("#e5b676"), dark = ink("#172c33");
  printBody(c,heavy,2,9,palettes.cut,flash);
  // A riveted diving hood above a tarred canvas apron.
  shape(c,[[4,14],[5,6],[9,2],[16,2],[21,6],[22,14],[18,17],[7,17]],dark);
  shape(c,[[6,12],[7,6],[10,4],[16,4],[19,7],[20,13],[17,15],[8,15]],metal);
  box(c,8,7,10,6,dark); box(c,9,8,8,3,ink("#91e3dc")); box(c,12,7,2,6,metal);
  box(c,5,14,16,2,rim);
  shape(c,[[6,17],[19,17],[17,27],[13,25],[7,28]],ink("#2a625e"));
  stroke(c,8,18,16,22,rim,2);
  // The Warden hoists the bronze valve wheel above one shoulder to open the gate.
  const x = 24, y = intent ? 9 : 19 - swing;
  handle(c,17,20,x,y,metal,flash);
  const wheel = [[-5,-7],[3,-7],[7,-3],[7,4],[3,7],[-5,7],[-8,3],[-8,-3],[-5,-7]];
  for (const [width,color] of [[4,dark],[2,rim]]) {
    for (let n=1; n<wheel.length; n++) {
      const [a,b]=wheel[n-1], [d,e]=wheel[n];
      stroke(c,x+a-1,y+b,x+d-1,y+e,color,width);
    }
  }
  stroke(c,x-6,y,x+5,y,metal,2); stroke(c,x,y-6,x,y+6,metal,2);
  box(c,x-1,y-1,3,3,ink("#b4ffee"));
}

function cairnKingFigure(c, intent, swing, flash) {
  const ink = color => flash || color;
  const shadow = ink("#272132"), bone = ink("#e6d5ae"), shade = ink("#a89d88");
  const amethyst = ink(intent ? "#f1d8ff" : "#9b7eab");
  // An ermine mantle and ragged triangular cloak bracket the small bare skull.
  shape(c,[[4,15],[9,12],[19,12],[24,17],[27,30],[21,28],[17,31],
    [12,28],[7,30],[2,29]],shadow);
  shape(c,[[6,16],[13,15],[19,15],[24,28],[17,25],[11,27],[4,27]],ink("#68466e"));
  shape(c,[[6,15],[11,13],[19,13],[22,16],[19,19],[16,17],
    [13,19],[10,17],[7,19],[4,17]],shade);
  box(c,8,8,11,7,bone); box(c,10,14,7,3,shade);
  box(c,9,11,3,2,shadow); box(c,15,11,3,2,shadow);
  box(c,13,13,2,2,shadow); box(c,10,11,1,1,amethyst); box(c,16,11,1,1,amethyst);
  shape(c,[[6,2],[10,5],[13,0],[16,5],[21,1],[19,10],[7,10]],shadow);
  shape(c,[[7,3],[11,7],[13,2],[16,7],[20,3],[18,9],[8,9]],ink("#d0ae70"));
  box(c,12,7,3,3,amethyst);
  // The ring spreads the King's arms; the cross raises his grave crook.
  const ring = intent?.attack === "burial-ring";
  const cross = intent?.attack === "grave-cross";
  stroke(c,8,18,ring ? 1 : 6,ring ? 14 : 22,bone,2);
  stroke(c,18,18,ring ? 24 : 21,cross ? 12 : 18,bone,2);
  const y = cross ? 1 : 6-swing, x = ring ? 26 : 23;
  stroke(c,x,28,x,y+4,shadow,3); stroke(c,x+1,27,x+1,y+4,shade);
  shape(c,[[x-3,y+2],[x,y],[x+5,y+1],[x+6,y+5],[x+3,y+7],
    [x+1,y+6],[x+4,y+4],[x+2,y+2],[x,y+3],[x,y+6]],bone);
}

function rimeCantorFigure(c, intent, swing, flash) {
  const ink = color => flash || color;
  const dark = ink("#233145"), silk = ink("#66829c"), ice = ink("#acedef");
  // Tall split mitre, pleated choir robe, and a fork struck with a baton.
  shape(c,[[7,15],[11,12],[17,12],[21,16],[23,26],[26,29],[19,31],
    [14,29],[8,31],[3,29],[6,24]],dark);
  shape(c,[[9,16],[16,14],[20,19],[21,27],[17,28],[14,26],[7,28]],silk);
  stroke(c,10,18,8,26,ice); stroke(c,17,17,19,26,ice);
  shape(c,[[8,13],[8,6],[11,0],[14,5],[18,2],[20,8],[18,15]],dark);
  shape(c,[[9,8],[11,2],[14,7],[18,4],[18,8],[15,10]],ice);
  box(c,10,10,7,2,ink("#d8eafa")); box(c,12,13,4,1,ink("#92b4ce"));
  const raised = intent?.attack === "storm-verse";
  const forkY = raised ? 1 : 5;
  const tip = raised ? ink("#ffe1a1") : ice;
  stroke(c,25,26,25,forkY+8,ink("#43394c"),3);
  stroke(c,26,26,26,forkY+8,ink("#e1bc89"));
  stroke(c,22,forkY+1,22,forkY+8,tip,2);
  stroke(c,29,forkY,29,forkY+7,tip,2);
  stroke(c,22,forkY+7,26,forkY+11,tip,2);
  stroke(c,26,forkY+11,29,forkY+7,tip,2);
  const batonY = intent?.attack === "frost-chord" ? 6 : 17-swing;
  stroke(c,8,18,1,batonY,ink("#4c5262"),3);
  stroke(c,8,18,1,batonY,ice);
}

function chaincutterFigure(c, intent, swing, flash) {
  const ink = color => flash || color;
  const dark=ink("#26212a"), copper=ink("#c77951"), hair=ink("#e4b688"), steel=ink("#c8d3c7");
  printBody(c,heavy,2,8,palettes.barrow,flash);
  // A long copper braid crosses a soot-black leather coat.
  shape(c,[[5,17],[15,15],[20,17],[24,29],[16,27],[12,30],[5,28]],dark);
  shape(c,[[6,3],[14,2],[18,5],[17,10],[14,12],[8,10],[6,8]],dark);
  box(c,9,6,7,5,ink("#b78778")); box(c,10,8,5,1,dark);
  stroke(c,6,5,13,3,copper,2); stroke(c,7,7,5,14,copper,3);
  for (const [x,y] of [[5,12],[6,15],[7,18],[9,21]]) box(c,x,y,3,3,hair);
  stroke(c,8,24,18,19,steel,2);
  // The oversized bolt cutter pivots around a copper pin at shoulder height.
  const y=intent?.attack==="shearfall" ? 9 : 13-swing, wide=intent?.attack==="chain-rake" ? 5 : 3;
  stroke(c,14,26,24,y,dark,4); stroke(c,25,28,24,y,dark,4);
  stroke(c,15,26,24,y,copper,2); stroke(c,26,28,24,y,copper,2);
  shape(c,[[23,y+2],[19,y-2],[24-wide,y-8],[25-wide,y-8],[23,y-3],[26,y]],steel);
  shape(c,[[25,y+2],[29,y-3],[25+wide,y-9],[23+wide,y-7],[26,y-3],[23,y]],steel);
  box(c,23,y,4,3,dark); box(c,24,y,2,2,ink("#ffd6a0"));
}

export function drawEnemyFigure(c, enemy, intent, swingPhase, flash, recovering) {
  const p = palettes[enemy.theme];
  const wind = Boolean(intent);
  const swing = swingPhase === null ? 0 : Math.round(3*Math.sin(swingPhase*Math.PI));
  const {role,theme} = enemy;
  if (role === "kiln-regent") return drawKilnRegent(c,intent,swing,flash,recovering);
  if (role === "briar-matron") return drawBriarMatron(c,intent,swing,flash,recovering);
  if (role === "chaincutter") return chaincutterFigure(c,intent,swing,flash);
  if (role === "rime-cantor") return rimeCantorFigure(c,intent,swing,flash);
  if (role === "cairn-king") return cairnKingFigure(c,intent,swing,flash);
  if (role === "sluice-warden") return sluiceWardenFigure(c,intent,swing,flash);
  if (role === "bell-keeper") return bellKeeperFigure(c,intent,swing,flash);
  if (role === "skitter" || role === "rat" || role === "charger") {
    beastFigure(c,enemy,p,wind,swing,flash);
    return;
  }
  const body = silhouettes[enemy.silhouette] ?? nimble;
  const x = body === heavy ? 4 : 5, y = body === nimble ? 8 : 7;
  if (role === "bombardier") {
    box(c,2,12,8,13,flash || outline);box(c,3,13,6,11,flash || p.a);
    for (const band of [15,21]) box(c,2,band,8,2,flash || p.l);
  }
  printBody(c,body,x,y,p,flash);
  if (role !== "chanter") costume(c,theme,body === heavy ? 9 : 8,y,p,flash);
  else if (theme === "stormroot") {
    handle(c,9,13,6,8,p.m,flash);
    stroke(c,6,9,3,7,flash || p.l,2);
    stroke(c,7,8,8,5,flash || p.h,2);
    box(c,10,17,4,4,flash || p.b);
  } else if (theme === "observatory") {
    box(c,9,10,8,4,flash || p.b);
    box(c,11,9,5,6,flash || p.g);
    box(c,13,11,3,3,flash || p.s);
  } else if (theme === "barrow" || theme === "cloister") {
    stroke(c,10,16,15,19,flash || p.b);
    stroke(c,15,19,17,15,flash || p.g);
  }
  tool(c,enemy,p,wind,swing,flash);
}
