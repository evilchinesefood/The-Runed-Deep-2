import { GEAR_CATALOG } from "./gear-families.js";

// Stable IDs are stored on items. Descriptions and numeric modifiers stay in
// these catalogs, so old items and freshly generated items use the same rules.
export const ATTRIBUTES = {
  might: { name: "Might", description: "+1 weapon damage per point." },
  finesse: { name: "Finesse", description: "+2% critical strike chance per point." },
  vitality: { name: "Vitality", description: "+3 maximum Life per point." },
  spirit: { name: "Spirit", description: "+1 maximum mana, spell damage and healing per point." },
};

export const STAT_LABELS = {
  might: "Might", finesse: "Finesse", vitality: "Vitality", spirit: "Spirit",
  damage: "damage", armor: "armor", crit: "crit chance", block: "block chance",
  thorns: "retaliation damage", leech: "Life on hit", fortune: "scrap per kill",
  life: "maximum Life", mana: "maximum mana", heal: "healing",
};

export const ABILITIES = {
  ignite: {name:"Ignite", description:"Weapon and Cleave hits light a foe for 2 turns. Each tick deals one quarter of weapon damage."},
  detonate: {name:"Detonate", description:"A melee strike against a burning foe deals an extra weapon hit in a 2-tile blast. Other burning foes caught in it explode too."},
  chain: {name: "Chain Lightning", description: "Arc to a second visible foe within 3 tiles for half damage."},
  cleave: {name: "Cleave", description: "Hit every other adjacent foe for half damage."},
  frost: {name: "Frostbind", description: "Freeze your primary target on hit. Survivors skip their next action and stay icy through your next turn."},
  shatter: {name: "Shatter", description: "Frozen kills send shards to visible foes within 2 tiles for half weapon damage. Each shard can trigger Chain Lightning."},
  conduit: {name: "Hoarfrost Conduit", description: "Your Chain Lightning freezes every foe it strikes, including arcs from shards."},
  "paired-shards": {name:"Twin Shards", description:"Release two shards per nearby foe. Each shard can trigger Chain Lightning."},
  "storm-surge": {name:"Storm Surge", description:"Deal 75% damage with each Chain Lightning arc, including shard arcs."},
  "mana-current": {name:"Mana Current", description:"Restore 1 Mana for each lightning hit."},
  siphon: {name: "Soul Well", description: "Restore 1 mana per kill."},
};

// A stat is always applied once, in its native unit. Percentages are stored as
// whole percentage points. Weights and slot filters affect drop selection only.
export const AFFIXES = {
  hearty: { name: "Hearty", stat: "vitality", weight: 8 },
  mighty: { name: "Mighty", stat: "might", weight: 7 },
  deft: { name: "Deft", stat: "finesse", weight: 7 },
  inspired: { name: "Inspired", stat: "spirit", weight: 7 },
  keen: { name: "Keen", stat: "crit", weight: 4, step: 3 },
  armored: { name: "Hardened", stat: "armor", weight: 4 },
  barbed: { name: "Barbed", stat: "thorns", weight: 3, slots: ["torso","offhand","head","hands","cloak"] },
  parrying: { name: "Parrying", stat: "block", weight: 3, step: 4, slots: ["weapon","offhand","hands","ring"] },
  sanguine: { name: "Vampiric", stat: "leech", weight: 2, slots: ["weapon","neck","ring","hands"] },
  lucky: { name: "Prospector’s", stat: "fortune", weight: 2, slots: ["backpack","ring","neck","feet"] },
};

export const RUNES = {
  tinder: {name:"Tinder Rune", ability:"ignite", description:ABILITIES.ignite.description},
  blast: {name:"Blast Rune", ability:"detonate", description:ABILITIES.detonate.description},
  shard: {name:"Shard Rune", ability:"shatter", description: ABILITIES.shatter.description},
  conduit: {name:"Conduit Rune", ability:"conduit", description: ABILITIES.conduit.description},
  storm: {name:"Storm Rune", ability:"chain", description: ABILITIES.chain.description},
  rime: {name:"Rime Rune", ability:"frost", description: ABILITIES.frost.description},
  gore: {name:"Blood Rune", stats:{leech:2}, description:"Restore 2 Life per primary weapon hit."},
  iron: {name:"Iron Rune", stats:{block:8}, description:"+8% chance to block an enemy hit."},
  ember: {name:"Ember Rune", stats:{might:2}, description:"+2 Might (+2 weapon damage)."},
};

// Existing socket and pouch saves store a rune ID. A fused rune is another
// ID in those same fields. Only the base recipes are rolled or crafted.
const secondRanks = {
  tinder: {stats:{might:3}, description:"Weapon and Cleave hits ignite foes for 2 turns. Gain +3 Might."},
  blast: {stats:{might:4}, description:"Melee hits detonate burning foes. Gain +4 Might."},
  shard: {bonusAbility:"paired-shards", description:"Frozen kills release two shards per nearby foe. Each shard can arc."},
  conduit: {bonusAbility:"mana-current", description:"Lightning freezes its targets and restores 1 Mana per lightning hit."},
  storm: {bonusAbility:"storm-surge", description:"Weapon and shard lightning arcs deal 75% of the triggering hit."},
  rime: {stats:{might:3}, description:"Freeze your primary target on hit and gain +3 Might."},
  gore: {stats:{leech:4}, description:"Restore 4 Life per primary weapon hit."},
  iron: {stats:{block:16}, description:"+16% chance to block an enemy hit."},
  ember: {stats:{might:4}, description:"+4 Might (+4 weapon damage)."},
};

export const SOCKET_RUNES = {...RUNES};
for (const [id, upgrade] of Object.entries(secondRanks)) {
  const base = RUNES[id];
  SOCKET_RUNES[id + "-2"] = {...base, ...upgrade, name:base.name + " II"};
}

export const UNIQUES = {
  glassblower: {name:"Glassblower’s Grips", family:"grip-gloves", visual:"kiln-mitts", ability:"ignite"},
  "furnace-heart": {name:"Furnace Heart", family:"kiln-breaker", ability:"ignite"},
  hailstone: {name:"Hailstone Band", family:"iron-band", ability:"shatter"},
  stormglass: {name:"Stormglass Torc", family:"amber-torque", ability:"conduit"},
  breaker: {name:"Jötunn’s Wedge", family:"ember-maul", ability:"cleave", stats:{might:2}},
  winter: {name:"Skadi’s Last Arrow", family:"shaft-bow", ability:"frost", stats:{finesse:2}},
  spring: {name:"Mímir’s Tear", family:"amber-torque", ability:"siphon", stats:{spirit:2}},
  aegis: {name:"The Bramble Gate", family:"iron-buckler", stats:{thorns:5, block:12}},
};

export const SETS = {
  delver: {
    name:"Oath of the Deep",
    pieces:{"lamp-helm":"Oathkeeper’s Lamp", "ore-satchel":"Oathkeeper’s Pack", "grip-gloves":"Oathkeeper’s Grip"},
    bonuses:[
      {count:2, stats:{fortune:2, vitality:2}},
      {count:3, ability:"cleave", stats:{leech:2}},
    ],
  },
  stormwatch: {
    name:"Stormwatch",
    pieces:{"watch-sword":"Stormwatch Blade", "shaft-cloak":"Stormwatch Shroud", "iron-band":"Stormwatch Signet"},
    bonuses:[
      {count:2, stats:{crit:12, might:2}},
      {count:3, ability:"chain", stats:{finesse:4}},
    ],
  },
};

export function rollAffix(item, depth, random, excluded = [], preferences = {}) {
  const eligible = Object.entries(AFFIXES).filter(([id, def]) =>
    !excluded.includes(id) && (!def.slots || def.slots.includes(item.slot ?? "weapon")));
  const weight = (id, def) => def.weight * (preferences[id] ?? 1);
  let ticket = random(eligible.reduce((total, [id, def]) => total + weight(id, def), 0) || 1);
  for (const [id, def] of eligible) {
    ticket -= weight(id, def);
    if (ticket >= 0) continue;
    const critical = random(100) >= 100 - Math.min(18, 2 + depth);
    const value = (1 + random(2 + Math.floor(depth / 4))) * (def.step ?? 1) * (critical ? 2 : 1);
    return {id, value, critical};
  }
  return null;
}

export function formatModifier(stat, value) {
  const unit = stat === "crit" || stat === "block" ? "%" : "";
  return (value >= 0 ? "+" : "−") + Math.abs(value) + unit + " " + STAT_LABELS[stat];
}

export function powerText(power) {
  const parts = Object.entries(power.stats ?? {}).map(([stat,val]) => formatModifier(stat,val));
  if (power.ability) parts.push(ABILITIES[power.ability].name + " · " + ABILITIES[power.ability].description);
  return parts.join(" · ");
}

export function itemDetails(item) {
  const rows = [["Quality", item.rarity ? item.rarity[0].toUpperCase() + item.rarity.slice(1) : "Common"]];
  if (item.level) rows.push(["Item level", String(item.level)]);
  const family = GEAR_CATALOG[item.style];
  if (family?.range || family?.hands === 2)
    rows.push(["Reach", (family.range ?? 1) + " tiles" + (family.hands === 2 ? " · two-handed" : "")]);
  if (family?.stats || family?.ability) rows.push(["Innate", powerText(family)]);
  if (item.effect) {
    const effect = Object.values(ABILITIES).find(ability => ability.name === item.effect);
    rows.push(["On hit", item.effect + (effect ? " · " + effect.description : "")]);
  }
  for (const affix of item.affixes ?? []) {
    const def = AFFIXES[affix.id];
    if (def) rows.push([def.name + (affix.critical ? " ★" : ""), formatModifier(def.stat, affix.value)]);
  }
  const unique = UNIQUES[item.unique];
  if (unique) rows.push([unique.name, powerText(unique)]);
  const set = SETS[item.set];
  if (set) {
    rows.push(["Set", set.name]);
    for (const bonus of set.bonuses) rows.push([bonus.count + " distinct pieces", powerText(bonus)]);
  }
  if (item.curse) {
    rows.push([item.cursed ? "Curse · active" : "Curse · cleansed",
      item.cursed ? formatModifier(item.curse.stat, item.curse.value) : "Penalty removed"]);
    rows.push(["Blood pact", "+2 Life on hit"]);
  }
  const rune = SOCKET_RUNES[item.rune];
  rows.push(["Socket", rune ? rune.name + " · " + rune.description : "Empty"]);
  return rows;
}

export function addPower(stats, abilities, power) {
  if (!power) return;
  if (power.ability) abilities.add(power.ability);
  if (power.bonusAbility) abilities.add(power.bonusAbility);
  for (const [stat, value] of Object.entries(power.stats ?? {})) stats[stat] += value;
}
