// Each role describes combat and silhouette. Saved IDs identify the
// actual creature, so changing generation never changes an existing floor.
const entries = {
  winch: {
    rat: ["Giant Rat", 9, 2],
    raider: ["Kobold", 13, 3],
    skitter: ["Coal Mite", 6, 4],
    brute: ["Chain Hauler", 17, 4],
    slinger: ["Kobold Slinger", 10, 3],
    lancer: ["Rail Pike", 14, 4],
    bombardier: ["Powder Sapper", 10, 4],
    charger: ["Pit Tusker", 16, 5],
    chanter: ["Cinder Caller", 10, 4],
    keeper: ["Strongbox Keeper", 24, 7],
  },
  cut: {
    rat: ["Bilge Rat", 8, 2],
    raider: ["Drowned Cutter", 12, 3],
    skitter: ["Copperbank Crab", 8, 4],
    brute: ["Ballast Hauler", 20, 4],
    slinger: ["Reed Slinger", 9, 3],
    lancer: ["Eel Spearfisher", 12, 5],
    bombardier: ["Pitch Lobber", 11, 5],
    charger: ["Breakwater Boar", 15, 5],
    chanter: ["Sump Oracle", 10, 4],
    keeper: ["Floodgate Keeper", 23, 7],
  },
  barrow: {
    rat: ["Carrion Rat", 9, 3],
    raider: ["Barrow Thrall", 15, 3],
    skitter: ["Grave Scarab", 7, 5],
    brute: ["Cairn Bearer", 21, 5],
    slinger: ["Bone Slinger", 10, 3],
    lancer: ["Draugr Lancer", 16, 4],
    bombardier: ["Ash Urn Bearer", 12, 4],
    charger: ["Cairn Ram", 18, 6],
    chanter: ["Grave Cantor", 12, 5],
    keeper: ["Oathvault Keeper", 28, 7],
  },
  glassworks: {
    rat: ["Cinder Newt", 10, 4, {melee:"fire"}],
    raider: ["Furnace Tender", 16, 4],
    slinger: ["Cullet Slinger", 11, 5],
    skitter: ["Splinter Beetle", 8, 6],
    brute: ["Crucible Hauler", 23, 5],
    lancer: ["Blowpipe Lancer", 15, 6],
    charger: ["Obsidian Ram", 17, 6],
    bombardier: ["Firepot Hurler", 12, 6, {bombardier:"fire"}],
    chanter: ["Annealing Cantor", 13, 7, {chanter:"fire"}],
    keeper: ["Kiln Keeper", 28, 9],
  },
  stormroot: {
    rat: ["Pine Marten", 10, 4],
    raider: ["Thorncutter", 16, 5],
    skitter: ["Amber Tick", 8, 6],
    brute: ["Burlback Troll", 25, 6],
    slinger: ["Burr Slinger", 11, 5],
    lancer: ["Briar Pike", 15, 6],
    bombardier: ["Pinepitch Hurler", 13, 6, {bombardier:"fire"}],
    charger: ["Stormroot Hart", 18, 7],
    chanter: ["Sap Seer", 14, 7],
    keeper: ["Heartwood Keeper", 29, 9],
  },
  observatory: {
    rat: ["Moon Hare", 10, 5],
    raider: ["Star Dial Warden", 17, 5],
    skitter: ["Escapement Crab", 9, 6],
    brute: ["Counterweight Golem", 26, 6],
    slinger: ["Starshot Slinger", 12, 5],
    lancer: ["Meridian Lancer", 16, 6],
    bombardier: ["Meteor Hurler", 13, 7],
    charger: ["Orrery Ram", 19, 7],
    chanter: ["Rime Lens Adept", 14, 7, {chanter:"cold"}],
    keeper: ["Ephemeris Keeper", 30, 9],
  },
  saltwake: {
    rat: ["Brine Otter", 12, 5],
    raider: ["Salt Reaver", 18, 6],
    skitter: ["Pearlback Crab", 10, 6],
    brute: ["Saltstone Bearer", 28, 7],
    slinger: ["Shell Slinger", 13, 6],
    lancer: ["Tide Harpooner", 17, 7],
    bombardier: ["Brine Flasker", 14, 7, {bombardier:"cold"}],
    charger: ["Tusked Sea Bull", 21, 8],
    chanter: ["Undertide Singer", 15, 8, {chanter:"cold"}],
    keeper: ["Salt Cellar Keeper", 32, 10],
  },
  chainworks: {
    rat: ["Hooktail Stoat", 13, 6],
    raider: ["Chain Rigger", 20, 7],
    skitter: ["Pulley Mite", 11, 7],
    brute: ["Anvilback Hauler", 30, 8],
    slinger: ["Rivet Slinger", 15, 7],
    lancer: ["Gaff Spearman", 19, 8],
    bombardier: ["Cinder Riveter", 16, 8, {bombardier:"fire"}],
    charger: ["Ironshoe Ram", 23, 9],
    chanter: ["Chain Cantor", 17, 8],
    keeper: ["Hoist Keeper", 35, 11],
  },
  gloamvault: {
    rat: ["Gilt Weasel", 12, 5],
    raider: ["Coin Warden", 19, 6],
    skitter: ["Dieback Beetle", 10, 7],
    brute: ["Bullion Porter", 29, 7],
    slinger: ["Blankshot Slinger", 14, 6],
    lancer: ["Assay Pike", 18, 7],
    bombardier: ["Crucible Caster", 15, 8, {bombardier:"fire"}],
    charger: ["Stamping Ox", 22, 8],
    chanter: ["Tally Priest", 16, 8],
    keeper: ["Bullion Keeper", 34, 10],
  },
  cloister: {
    rat: ["Rime Rat", 8, 3],
    raider: ["Vesper Warden", 14, 3],
    skitter: ["Iceback Spider", 6, 5],
    brute: ["Icebound Porter", 20, 4],
    slinger: ["Glass Slinger", 9, 4, {slinger:"cold"}],
    lancer: ["Icicle Sentinel", 13, 5, {lancer:"cold"}],
    bombardier: ["Frost Censer", 10, 5, {bombardier:"cold"}],
    charger: ["Hoarfrost Ibex", 15, 5],
    chanter: ["Choir Shade", 11, 6],
    keeper: ["Reliquary Keeper", 25, 8],
  },
};
const cinderIds = {rat:"rat", raider:"kobold", slinger:"kobold-slinger", keeper:"strongbox-keeper"};

export const ENEMY_ROSTERS = {};
export const ENEMIES = {};
for (const [theme, roster] of Object.entries(entries)) {
  ENEMY_ROSTERS[theme] = {};
  for (const [role, [name, hp, damage, elements]] of Object.entries(roster)) {
    const id = (theme === "winch" && cinderIds[role]) || theme + "-" + role;
    const definition = {id, name, role, silhouette:role, theme, hp, damage, elements};
    ENEMIES[id] = definition;
    ENEMY_ROSTERS[theme][role] = definition;
  }
}

const bellKeeper = {
  id:"bell-keeper", name:"Bell Keeper", role:"bell-keeper", silhouette:"keeper",
  theme:"winch", hp:60, damage:6,
};

const sluiceWarden = {
  id:"sluice-warden", name:"Sluice Warden", role:"sluice-warden", silhouette:"keeper",
  theme:"cut", hp:66, damage:7,
};

const cairnKing = {
  id:"cairn-king", name:"Cairn King", role:"cairn-king", silhouette:"keeper",
  theme:"barrow", hp:78, damage:8,
};

const rimeCantor = {
  id:"rime-cantor", name:"Rime Cantor", role:"rime-cantor", silhouette:"chanter",
  theme:"cloister", hp:90, damage:9, elements:{"frost-chord":"cold"},
};

const chaincutter = {
  id:"chaincutter", name:"Sigrun Chaincutter", role:"chaincutter", silhouette:"keeper",
  theme:"barrow", hp:112, damage:11,
};

const deepRiftBosses = {
  "kiln-regent": {id:"kiln-regent",name:"Kiln Regent",role:"kiln-regent",silhouette:"brute",
    theme:"glassworks",hp:106,damage:10,elements:{"furnace-lanes":"fire","cross-draft":"fire"}},
  "briar-matron": {id:"briar-matron",name:"Briar Matron",role:"briar-matron",silhouette:"chanter",
    theme:"stormroot",hp:116,damage:11},
};

export function enemyDefinition(enemyOrKind) {
  const kind = enemyOrKind?.kind ?? enemyOrKind;
  if (Object.hasOwn(deepRiftBosses,kind)) return deepRiftBosses[kind];
  if ((enemyOrKind?.kind ?? enemyOrKind) === chaincutter.id) return chaincutter;
  if ((enemyOrKind?.kind ?? enemyOrKind) === rimeCantor.id) return rimeCantor;
  if ((enemyOrKind?.kind ?? enemyOrKind) === cairnKing.id) return cairnKing;
  if ((enemyOrKind?.kind ?? enemyOrKind) === sluiceWarden.id) return sluiceWarden;
  if ((enemyOrKind?.kind ?? enemyOrKind) === bellKeeper.id) return bellKeeper;
  if (enemyOrKind?.kind === "kobold" && enemyOrKind.name === "Strongbox Keeper") return ENEMIES["strongbox-keeper"];
  return ENEMIES[enemyOrKind?.kind ?? enemyOrKind];
}

// Reserve a few rooms on each section floor for an introduction. The order
// inside the floor varies; the rest of the rooms favor that theme's inhabitants.
const lessons = [
  ["raider", "slinger", "skitter"],
  ["lancer", "bombardier", "brute"],
  ["charger", "chanter"],
];
const favored = {
  winch: ["slinger", "raider", "bombardier", "brute"],
  cut: ["skitter", "lancer", "bombardier", "charger"],
  barrow: ["brute", "raider", "charger", "chanter"],
  glassworks: ["brute","lancer","bombardier","raider"],
  stormroot: ["skitter", "charger", "bombardier", "brute"],
  observatory: ["slinger", "lancer", "chanter", "raider"],
  cloister: ["slinger", "lancer", "chanter", "skitter"],
  saltwake: ["skitter", "lancer", "bombardier", "chanter"],
  chainworks: ["lancer", "brute", "charger", "raider"],
  gloamvault: ["brute", "raider", "slinger", "charger"],
};

export function floorEnemies(style, sectionFloor, spawns, caches, random) {
  const roster = ENEMY_ROSTERS[style];
  const introduction = (lessons[sectionFloor - 1] ?? []).slice();
  const pool = lessons.slice(0, sectionFloor).flat();
  pool.push(...favored[style].filter(role => pool.includes(role)));
  const guards = new Set(caches.map(cache => cache.guardId));
  return spawns.map((_, index) => {
    if (index === 0) return roster.rat;
    if (guards.has("foe-" + index)) return roster.keeper;
    const role = introduction.length
      ? introduction.splice(random(introduction.length), 1)[0]
      : pool[random(pool.length)];
    return roster[role];
  });
}
