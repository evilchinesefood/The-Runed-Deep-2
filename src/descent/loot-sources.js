import {ABILITIES, AFFIXES, SOCKET_RUNES, SETS, UNIQUES} from "./loot-rules.js";
import {GEAR_CATALOG} from "./gear-families.js";
import {MINE_THEMES} from "./mine-themes.js";
import {RIFTS} from "./rift.js";
import {TALENT_TREES} from "./talents.js";
import {SLOT_LABELS} from "./gear.js";

export function lootSources(category, id) {
  const notes = [], hunts = [];
  function favors(group, key) {
    for (const [theme, def] of Object.entries(MINE_THEMES)) {
      const weight = def.loot?.[group]?.[key];
      if (weight > 1) {
        notes.push(def.title + " · " + weight + "× selection weight for this " + ({affixes:"affix",runes:"rune",families:"family",uniques:"unique"}[group]) + ".");
        if (!hunts.some(hunt => hunt.kind === "mine" && hunt.id === theme))
          hunts.push({kind:"mine",id:theme,title:def.title});
      }
    }
  }
  if (category === "Affixes") {
    const affix = AFFIXES[id];
    const slots = affix.slots?.map(s => s === "ring" ? "Ring" : s === "offhand" && affix.excludeType === "quiver" ? "Shield" : SLOT_LABELS[s]);
    notes.push("Rolls on " + (slots?.join(", ").toLowerCase() ?? "any gear slot") + ". Eligible in every mine section.");
    favors("affixes",id);
    if (!hunts.length) notes.push("No section gives this affix extra selection weight.");
  } else if (category === "Uniques") {
    const item = UNIQUES[id], family = GEAR_CATALOG[item.family];
    notes.push("Can roll on " + family.name + " from floor " + family.minFloor + " in the shared loot pool.");
    if (item.guardian) {
      const rift = RIFTS[item.guardian];
      notes.push(rift.title + " · " + rift.bossName + " · 1-in-4 direct roll before the normal boss reward.");
      hunts.push({kind:"rift",id:item.guardian,title:rift.title});
    }
    favors("uniques",id);
    favors("families", item.family);
  } else if (category === "Runes") {
    notes.push("Find it fitted to gear or craft it at the Rune Forge. Fuse two matching loose runes for rank II.");
    favors("runes", id);
  } else if (category === "Sets") {
    for (const [family,piece] of Object.entries(SETS[id].pieces)) {
      notes.push(piece + " · " + GEAR_CATALOG[family].name + " from floor " + GEAR_CATALOG[family].minFloor + ".");
      favors("families", family);
    }
  } else if (category === "Powers" && ABILITIES[id]) {
    for (const item of Object.values(UNIQUES).filter(u => u.ability === id))
      notes.push("Signature on " + item.name + ".");
    for (const family of Object.values(GEAR_CATALOG).filter(f => f.ability === id))
      notes.push("Innate on " + family.name + ".");
    for (const [runeId, rune] of Object.entries(SOCKET_RUNES))
      if (rune.bonusAbility === id || (rune.ability === id && !runeId.endsWith("-2"))) notes.push("Fit a " + rune.name + ".");
    for (const tree of Object.values(TALENT_TREES)) tree.ranks.forEach((rank, index) => {
      if (rank.ability === id) notes.push(tree.name + " talent · rank " + (index + 1) + ".");
    });
    for (const set of Object.values(SETS)) for (const bonus of set.bonuses)
      if (bonus.ability === id) notes.push(set.name + " · " + bonus.count + " pieces.");
  }
  return {notes:[...new Set(notes)],hunts};
}

export function renderLootSources(parent, source, preview) {
  if (!source?.notes.length) return;
  const panel = document.createElement("details");
  panel.className = "guide-topic hunt-sources";
  const title = document.createElement("summary");
  title.textContent = "Where can I find this?";
  panel.append(title);
  for (const note of source.notes) {
    const p = document.createElement("p");
    p.textContent = note;
    panel.append(p);
  }
  if (preview) for (const hunt of source.hunts) {
    const b = document.createElement("button");
    b.className = "choice";
    b.textContent = "Preview " + hunt.title;
    b.onclick = () => preview(hunt);
    panel.append(b);
  }
  parent.append(panel);
}
