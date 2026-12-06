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
  fireResist:"fire resistance", coldResist:"cold resistance",
  crushing:"hook collision damage",
  riposting:"next-hit damage after block", kindling:"burn damage per tick", echoing:"casts per echo", reaping:"next-hit damage per kill",
  thorns: "retaliation damage", leech: "Life on hit", fortune: "scrap per kill",
  life: "maximum Life", mana: "maximum mana", heal: "healing",
};

export const ABILITIES = {
  haul: {name:"Haul", description:"Reach up to three tiles. Pull a surviving foe one tile toward you across clear ground. An enemy in the way stops the pull."},
  ashwake:{name:"Ashwake",description:"Step out of reach of an adjacent foe to leave an ember on your old tile for one turn. The first foe to enter it ignites."},
  "forked-string":{name:"Forked String",description:"Every third bow hit forks into up to two foes behind the target, dealing half weapon damage to each."},
  "thorn-charge":{name:"Thorn Charge",description:"A block primes your next weapon hit with extra damage equal to your Thorns. Further blocks refresh the charge."},
  "thorn-pierce":{name:"Piercing Spikes",description:"Retaliation and a charged weapon hit send Thorns through the target into the tile directly behind it."},
  toll: {name:"Third Toll", description:"Every third melee hit staggers all adjacent foes. They lose their next action."},
  undertow: {name:"Undertow", description:"Melee hits send water two tiles beyond the target. Foes in that line take half damage."},
  cairn: {name:"Cairn Harvest", description:"Each kill restores up to 8 Life."},
  refrain: {name:"Winter Refrain", description:"Damage from your attack spells freezes each foe it hits for one action."},
  "barbed-guard": {name:"Barbed Guard", description:"Blocked hits return your full retaliation damage to the attacker."},
  thornwake: {name:"Thornwake", description:"Retaliation kills hit foes next to the slain enemy for your full retaliation damage. These kills can burst again."},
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
  fireward: {name:"Fireward", stat:"fireResist", weight:3, slots:["cloak","ring","neck","torso"], range:[10,25],
    description:"Reduces fire damage after armor. Equipped rolls add together up to 75%."},
  coldward: {name:"Coldward", stat:"coldResist", weight:3, slots:["cloak","ring","neck","torso"], range:[10,25],
    description:"Reduces cold damage after armor. Equipped rolls add together up to 75%."},
  barbed: { name: "Barbed", stat: "thorns", weight: 3, slots: ["torso","offhand","head","hands","cloak"] },
  parrying: { name: "Parrying", stat: "block", weight: 3, step: 4, slots: ["weapon","offhand","hands","ring"] },
  sanguine: { name: "Vampiric", stat: "leech", weight: 2, slots: ["weapon","neck","ring","hands"] },
  lucky: { name: "Prospector’s", stat: "fortune", weight: 2, slots: ["backpack","ring","neck","feet"] },
  riposting: {name:"Riposting", stat:"riposting", weight:2, slots:["offhand","hands"], excludeType:"quiver", range:[2,8],
    description:"After blocking, your next weapon hit gains the rolled damage. Further blocks refresh the charge."},
  kindling: {name:"Kindling", stat:"kindling", weight:2, slots:["weapon","ring"], range:[1,4],
    description:"Adds the rolled damage to each tick of a burn you apply with Ignite."},
  echoing: {name:"Echoing", stat:"echoing", weight:2, slots:["neck","cloak"], range:[4,6], lowerIsBetter:true,
    description:"Every fourth to sixth damaging spell repeats on the same targets at half damage, for no extra Mana or turn. Your fastest interval applies."},
  crushing: {name:"Crushing", stat:"crushing", weight:2, slots:["hands","ring"], range:[25,50],
    description:"When a hooked foe collides with another enemy, both take this percentage of your weapon damage. Equipped rolls add together."},
  reaping: {name:"Reaping", stat:"reaping", weight:2, slots:["weapon","hands"], range:[1,3],
    description:"Each kill from any source adds the rolled damage to your next weapon hit, up to five kills. A weapon hit that leaves its target alive resets the streak."},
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
  ashwake:{name:"Ashwake Cloak",family:"shaft-cloak",visual:"ashwake-cloak",ability:"ashwake"},
  "forked-string":{name:"Forked String",family:"shaft-quiver",visual:"forked-quiver",ability:"forked-string"},
  "bell-hammer": {name:"Bell Keeper’s Hammer", guardian:"winch", family:"ember-maul", ability:"toll"},
  "sluice-pike": {name:"Sluice Pike", guardian:"cut", family:"tide-glaive", ability:"undertow"},
  "cairn-mantle": {name:"Cairnkeeper’s Mantle", guardian:"barrow", family:"shaft-cloak", ability:"cairn"},
  "cantor-chime": {name:"Cantor’s Chime", guardian:"cloister", family:"amber-torque", ability:"refrain"},
  thornwake: {name:"Thornwake", guardian:"stormroot", family:"briar-buckler", visual:"thornwake-shield", stats:{thorns:3}, ability:"thornwake"},
  glassblower: {name:"Glassblower’s Grips", family:"grip-gloves", visual:"kiln-mitts", ability:"ignite"},
  "furnace-heart": {name:"Furnace Heart", guardian:"glassworks", family:"kiln-breaker", ability:"ignite"},
  hailstone: {name:"Hailstone Band", family:"iron-band", ability:"shatter"},
  stormglass: {name:"Stormglass Torc", family:"amber-torque", ability:"conduit"},
  breaker: {name:"Jötunn’s Wedge", family:"ember-maul", ability:"cleave", stats:{might:2}},
  winter: {name:"Skadi’s Last Arrow", family:"shaft-bow", ability:"frost", stats:{finesse:2}},
  spring: {name:"Mímir’s Tear", family:"amber-torque", ability:"siphon", stats:{spirit:2}},
  aegis: {name:"The Bramble Gate", family:"iron-buckler", stats:{thorns:5, block:12}},
};

export const GUARDIAN_SIGNATURES = Object.fromEntries(
  Object.entries(UNIQUES).filter(([, item]) => item.guardian).map(([id, item]) => [item.guardian, id])
);

export const SETS = {
  thornward:{
    name:"Thornward",
    pieces:{"briar-buckler":"Thornward Targe","grip-gloves":"Thornward Gauntlets","shaft-cloak":"Thornward Mantle"},
    visuals:{"briar-buckler":"thornward-targe","grip-gloves":"thornward-gauntlets","shaft-cloak":"thornward-mantle"},
    bonuses:[{count:2,stats:{thorns:2,block:8},ability:"thorn-charge"},{count:3,ability:"thorn-pierce"}],
  },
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

function affixRange(def, depth, critical) {
  if (def.range) return {min:def.range[0],max:def.range[1]};
  const min = (def.step ?? 1) * (critical ? 2 : 1);
  return {min, max:min * (2 + Math.floor(depth / 4))};
}

export function affixRollRange(item, affix) {
  const def = AFFIXES[affix.id];
  if (!def) return null;
  // Legacy drops and paid reforges both used the saved item level.
  const range = affix.rollRange ?? (def.range ? affixRange(def) : Number.isInteger(item.level) && item.level > 0
    ? affixRange(def, item.level, affix.critical) : null);
  if (!range || !Number.isInteger(range.min) || !Number.isInteger(range.max) || range.min < 1 ||
      range.max < range.min || affix.value < range.min || affix.value > range.max ||
      !Number.isInteger(affix.value) || (!def.range && affix.value % range.min !== 0)) return null;
  return range;
}

export function isPerfectAffix(item, affix) {
  const range = affixRollRange(item,affix);
  return Boolean(range && affix.value === (AFFIXES[affix.id].lowerIsBetter ? range.min : range.max));
}

export function perfectAffixes(item) {
  return (item?.affixes ?? []).filter(affix => isPerfectAffix(item,affix));
}

export function affixRollText(item, affix) {
  const def = AFFIXES[affix.id];
  const range = affixRollRange(item, affix);
  if (def.range && range) {
    const value = def.lowerIsBetter ? "Every " + affix.value + " damaging casts" : formatModifier(def.stat, affix.value);
    return value + " · " + range.min + "–" + range.max + statUnit(def.stat) + (def.lowerIsBetter ? ", best " + range.min : "");
  }
  if (!range) return formatModifier(def.stat, affix.value);
  const unit = statUnit(def.stat);
  return "+" + affix.value + unit + " of " + range.max + unit + " " + STAT_LABELS[def.stat];
}

export function rollAffix(item, depth, random, excluded = [], preferences = {}) {
  const eligible = Object.entries(AFFIXES).filter(([id, def]) =>
    !excluded.includes(id) && (!def.excludeType || def.excludeType !== GEAR_CATALOG[item.style]?.type) && (!def.slots || def.slots.includes(item.slot ?? "weapon")));
  const weight = (id, def) => def.weight * (preferences[id] ?? 1);
  let ticket = random(eligible.reduce((total, [id, def]) => total + weight(id, def), 0) || 1);
  for (const [id, def] of eligible) {
    ticket -= weight(id, def);
    if (ticket >= 0) continue;
    const critical = !def.range && random(100) >= 100 - Math.min(18, 2 + depth);
    const rollRange = affixRange(def, depth, critical);
    const step = def.range ? 1 : rollRange.min;
    const value = rollRange.min + step * random(1 + (rollRange.max - rollRange.min) / step);
    return {id, value, critical, rollRange};
  }
  return null;
}

export const statUnit = stat => ["crit", "block", "fireResist", "coldResist", "crushing"].includes(stat) ? "%" : "";

export function formatModifier(stat, value) {
  const unit = statUnit(stat);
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
  if (family?.type === "quiver") rows.push(["Off-hand","Requires a bow"]);
  if (family?.range || family?.hands === 2)
    rows.push(["Reach", (family.range ?? 1) + " tiles" + (family.hands === 2 ? " · two-handed" : "")]);
  if (family?.stats || family?.ability) rows.push(["Innate", powerText(family)]);
  if (item.effect) {
    const effect = Object.values(ABILITIES).find(ability => ability.name === item.effect);
    rows.push(["On hit", item.effect + (effect ? " · " + effect.description : "")]);
  }
  for (const affix of item.affixes ?? []) {
    const def = AFFIXES[affix.id];
    if (def) rows.push([def.name + (affix.critical ? " · ★ Doubled" : ""), affixRollText(item, affix)]);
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
