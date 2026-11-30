import { dropFigure } from "./gear.js";
import { drawAccessoryIcon } from "./worn-gear-art.js";
import { drawFigure } from "./figures.js";
import { GEAR_CATALOG } from "./gear-families.js";
import { ABILITIES, AFFIXES, SETS, SOCKET_RUNES, UNIQUES, affixRollText, powerText } from "./loot-rules.js";
import { shape, stroke } from "./pixels.js";
import { itemStat } from "./pack.js";

export function itemIcon(item) {
  const canvas = document.createElement("canvas");
  canvas.className = "pack-item-icon";
  canvas.width = canvas.height = 32;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  // The starter knife and leathers are part of the hero's base sprite.
  // Give them individual silhouettes when they're shown outside the portrait.
  const look = item.originalLook ?? item.id;
  if (look === "starting-knife") {
    shape(ctx, [[10,20],[23,6],[21,15],[14,22]], "#808c98");
    stroke(ctx, 13, 19, 22, 8, "#e5e7dc", 2);
    stroke(ctx, 12, 22, 7, 27, "#80573f", 3);
    stroke(ctx, 9, 18, 16, 23, "#d1a669", 2);
  } else if (look === "trail-leathers") {
    shape(ctx, [[6,10],[12,7],[16,11],[20,7],[26,10],[25,16],[22,15],[22,25],[10,25],[10,15],[7,17]], "#885e44");
    shape(ctx, [[7,10],[12,8],[16,12],[14,15],[10,12],[7,15]], "#be9270");
    shape(ctx, [[16,12],[20,8],[24,10],[21,12],[18,15]], "#af805b");
    stroke(ctx, 10, 20, 21, 20, "#423334", 2);
    stroke(ctx, 15, 20, 17, 20, "#caa06b", 2);
  } else {
    const kind = dropFigure(item);
    if (!drawAccessoryIcon(ctx, kind)) drawFigure(ctx, kind, 0, 0, 200);
  }
  return canvas;
}

function powerSummary(item, affixFallback) {
  const unique = UNIQUES[item.unique], family = GEAR_CATALOG[item.style];
  const power = unique?.ability ?? family?.ability;
  const effects = new Set([item.effect, ABILITIES[power]?.name, SOCKET_RUNES[item.rune]?.name, SETS[item.set]?.name]);
  const innate = unique?.stats ? unique : family;
  if (innate?.stats) effects.add(powerText({stats: innate.stats}));
  if (item.cursed) effects.add("Cursed");
  const terms = [...effects].filter(Boolean);
  if (!terms.length && affixFallback) {
    const affix = item.affixes?.find(roll => AFFIXES[roll.id]);
    if (affix) terms.push(affixRollText(item, affix));
  }
  return terms.slice(0, 3).join(" · ");
}

export function itemFace(container, item, heading, context, allRolls = false) {
  container.classList.add("pack-item-face");
  container.dataset.rarity = item.rarity ?? "common";
  container.append(itemIcon(item));
  const copy = document.createElement("span");
  copy.className = "pack-item-copy";
  function line(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    copy.append(node);
  }
  const quality = item.rarity ?? "common";
  if (heading) line("strong", heading);
  line("small", [context, quality[0].toUpperCase() + quality.slice(1), item.level ? "Lv " + item.level : ""].filter(Boolean).join(" · "));
  line("span", [itemStat(item), powerSummary(item, !allRolls)].filter(Boolean).join(" · "));
  if (allRolls) {
    const rolls = (item.affixes ?? []).filter(roll => AFFIXES[roll.id]);
    if (rolls.length) line("small", rolls.map(roll => affixRollText(item, roll)).join(" · "));
  }
  container.append(copy);
}

// Show the rolled values when choosing between copies of the same base.
export function gearPickerFace(container, item, context) {
  itemFace(container, item, item.name, context, true);
}
