import { ABILITIES, AFFIXES, SETS, SOCKET_RUNES, UNIQUES } from "./loot-rules.js";
import { statNames } from "./pack.js";

// Longer names win: "Thornwake" can be a unique or its power, and a rank II
// rune should link as a whole to the entry explaining both ranks.
function references(item) {
  const terms = new Map();
  function include(text, category, id) { terms.set(text, {category, id}); }
  for (const [id, def] of Object.entries(ABILITIES)) include(def.name, "Powers", id);
  for (const [id, def] of Object.entries(AFFIXES)) {
    include(def.name, "Affixes", id);
    if (def.range && statNames[def.stat]) include(statNames[def.stat], "Affixes", id);
  }
  for (const [id, def] of Object.entries(SOCKET_RUNES)) include(def.name, "Runes", id.replace(/-2$/, ""));
  if (SETS[item.set]) include(SETS[item.set].name, "Sets", item.set);
  if (UNIQUES[item.unique]) include(UNIQUES[item.unique].name, "Uniques", item.unique);
  return terms;
}

export function linkItemTerms(body, item, open) {
  const terms = references(item);
  const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const names = [...terms.keys()].sort((a,b) => b.length - a.length).map(escape);
  const pattern = new RegExp("(?<![\\p{L}\\p{N}])(?:" + names.join("|") + ")(?![\\p{L}\\p{N}])", "gu");
  for (const row of body.querySelectorAll(".stat, .perfect-roll")) {
    const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    for (const text of nodes) {
      if (text.parentElement.closest("button, a")) continue;
      const matches = [...text.data.matchAll(pattern)];
      if (!matches.length) continue;
      const span = document.createElement("span");
      let offset = 0;
      for (const match of matches) {
        const label = match[0], entry = terms.get(label);
        span.append(text.data.slice(offset, match.index));
        const link = document.createElement("button");
        link.className = "item-term";
        link.textContent = label;
        link.onclick = () => open(entry, link);
        span.append(link);
        offset = match.index + label.length;
      }
      span.append(text.data.slice(offset));
      text.replaceWith(span);
    }
  }
}
