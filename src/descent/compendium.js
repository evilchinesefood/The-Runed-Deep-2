import { ABILITIES, AFFIXES, ATTRIBUTES, RUNES, SETS, SOCKET_RUNES, STAT_LABELS, UNIQUES, powerText, statUnit } from "./loot-rules.js";
import { GEAR_CATALOG } from "./gear-families.js";
import { SLOT_LABELS } from "./gear.js";
import { SPELLS } from "./spells.js";
import { STARTER_SPELLS } from "./starting-kits.js";
import { knownSpellIds } from "./spell-learning.js";
import { TALENT_TREES, baseSpiritNeeded, talentRank } from "./talents.js";
import { RIFTS } from "./rift.js";

const slotName = id => id === "ring" ? "Ring" : SLOT_LABELS[id];
const statNames = {...STAT_LABELS, thorns:"Thorns"};
const statHelp = {
  fireResist: "Reduces fire damage from enemies and traps after armor, up to 75%.",
  coldResist: "Reduces cold damage from enemies and traps after armor, up to 75%.",
  crit: "Chance for your primary weapon strike to deal double damage.",
  armor: "Reduces incoming enemy damage. A hit that gets through deals at least 1 damage.",
  thorns: "Returns damage to an attacker when you survive an unblocked hit. Barbed Guard also returns it on a block.",
  block: "Chance to prevent an incoming hit, up to 75%.",
  leech: "Restores Life on a primary weapon hit.",
  fortune: "Adds scrap to the amount earned per kill.",
};
const power = def => [powerText(def ?? {}), ABILITIES[def?.bonusAbility]?.description].filter(Boolean).join(" ");
const entries = (catalog, make) => Object.entries(catalog).map(([id, def]) => ({id, name:def.name, ...make(id, def)}));

export function compendiumSections(state) {
  const known = knownSpellIds(state);
  const paths = {};
  for (const [treeId, tree] of Object.entries(TALENT_TREES)) {
    tree.ranks.forEach((rank, index) => {
      const spirit = baseSpiritNeeded(treeId, index + 1);
      for (const id of rank.spells ?? []) paths[id] = tree.name + " rank " + (index + 1) + (spirit ? " · " + spirit + " base Spirit" : "");
    });
  }
  return {
    Affixes: entries(AFFIXES, (id, def) => ({
      summary: def.description ?? ("Grants " + STAT_LABELS[def.stat] + ". " + (ATTRIBUTES[def.stat]?.description ?? statHelp[def.stat] ?? "")),
      facts: [
        ["Slots", def.slots?.map(slotName).join(", ") ?? "Any gear"],
        ...(def.range ? [["Roll", def.range[0] + "–" + def.range[1] + statUnit(def.stat) + " · ♛ " + (def.lowerIsBetter ? def.range[0] : def.range[1]) + statUnit(def.stat) + " is best"]] : []),
      ],
      watch:"affix:" + id,
    })),
    Spells: entries(SPELLS, (id, def) => ({
      summary:def.description,
      facts:[
        ["Mana", String(def.cost)], ["Target", {tile:"Visible tile",self:"Self",enemy:"Visible enemy"}[def.target]],
        ["Learn", [id === "heal-minor-wounds" ? "Every hero starts with it" : STARTER_SPELLS.some(spell => spell.id === id) ? "Starter spell choice" : "", paths[id]].filter(Boolean).join(" or ")],
        ["This hero", known.includes(id) ? "Learned" : "Unlearned"],
      ],
    })),
    Powers: entries(ABILITIES, (id, def) => ({summary:def.description, facts:[], watch:id})),
    Runes: entries(RUNES, (id, def) => ({
      summary:def.description,
      facts:[["Rank II", SOCKET_RUNES[id + "-2"].description], ["Fusion", "Two matching loose rank I runes at the Rune Forge"]],
    })),
    Uniques: entries(UNIQUES, (id, def) => {
      const family = GEAR_CATALOG[def.family];
      const facts = [["Base item", family.name], ["Available from", "Floor " + family.minFloor]];
      if (family.ability) facts.push(["Innate power", ABILITIES[family.ability].description]);
      if (def.guardian) facts.push(["Favored hunt", RIFTS[def.guardian].bossName + " · " + RIFTS[def.guardian].title]);
      return {summary:power(def), facts};
    }),
    Sets: entries(SETS, (id, def) => ({
      summary:Object.values(def.pieces).join(" · "),
      facts:def.bonuses.map(bonus => [bonus.count + " distinct pieces", power(bonus)]),
    })),
    Talents: entries(TALENT_TREES, (id, tree) => ({
      summary:"Choose a talent every three levels. Your rank: " + talentRank(state, id) + " / " + tree.ranks.length + ".",
      facts:tree.ranks.map((rank, i) => {
        const spirit = baseSpiritNeeded(id, i + 1);
        return ["Rank " + (i + 1) + (spirit ? " · " + spirit + " Spirit" : ""),
          [...(rank.spells ?? []).map(id => SPELLS[id].name),power(rank)].filter(Boolean).join(" · ")];
      }),
    })),
    Stats: Object.entries({...Object.fromEntries(Object.entries(ATTRIBUTES).map(([id,def]) => [id,def.description])), ...statHelp})
      .map(([id,summary]) => ({id,name:statNames[id][0].toUpperCase() + statNames[id].slice(1),summary,facts:[],watch:"stat:" + id})),
  };
}
