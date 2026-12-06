// Theme IDs and their order are saved with each new descent.
export const MINE_THEMES = {
  winch: {
    title: "Cinder Winch",
    minFloors: 3,
    maxFloors: 5,
    skin: "winch",
    enemyRoster: "winch",
    loot: {
      hint: "Mauls, flails and smithing gloves",
      slots: { weapon: 3, hands: 3 },
      families: { "ember-maul": 4, "cinder-flail": 3 },
      affixes: { mighty: 2, armored: 2 },
    },
    layout: { network: "branch", caverns: 3, flooded: false, rail: true },
    setPieces: ["cable-drum", "ore-chute"],
    props: ["rail-cart", "coil"],
    trap: "tripwire",
    trapName: "Tripwire",
  },
  cut: {
    title: "Drowned Cut",
    minFloors: 3,
    maxFloors: 5,
    skin: "cut",
    enemyRoster: "cut",
    loot: {
      hint: "Bows and frostbound gear",
      slots: { weapon: 3 },
      families: { "shaft-bow": 5, "tide-coat": 2 },
      runeChance: 16,
      runes: { rime: 6 },
    },
    layout: { network: "branch", caverns: 4, flooded: true, rail: false },
    setPieces: ["bucket-crane", "pump-wheel"],
    props: ["barrel", "mooring"],
    trap: "pressure-plate",
    trapName: "Pressure plate",
  },
  barrow: {
    title: "Barrow Breach",
    minFloors: 3,
    maxFloors: 5,
    skin: "barrow",
    enemyRoster: "barrow",
    loot: {
      hint: "Cursed gear and Life on hit",
      slots: { neck: 2, ring: 2 },
      families: { "barrow-cleaver": 3, "barrow-plate": 3 },
      affixes: { sanguine: 6 },
      runes: { gore: 4 },
      curseChance: 22,
    },
    layout: { network: "processional", caverns: 2, flooded: false, rail: false },
    setPieces: ["rune-slab", "burial-arch"],
    props: ["urns", "votives"],
    trap: "rune-seal",
    trapName: "Rune seal",
  },
  cloister: {
    title: "Frostbound Cloister",
    region: "Below the mines",
    minFloors: 3,
    maxFloors: 5,
    skin: "cloister",
    enemyRoster: "cloister",
    loot: {
      hint: "Coldward gear, shatter and storm runes, rings and torcs",
      affixes: {coldward:5},
      slots: { ring: 3, neck: 3 },
      uniques: { hailstone: 3, stormglass: 3 },
      runeChance: 22,
      runes: { shard: 5, storm: 3, conduit: 3 },
    },
    layout: { network: "cloister", caverns: 1, flooded: false, rail: false },
    setPieces: ["vesper-bell", "rose-window"],
    props: ["votive-tree", "choir-stall"],
    trap: "ice-thorns", trapElement: "cold",
    trapName: "Ice thorns",
  },
  glassworks: {
    title: "The Glassworks", region: "Below the mines",
    minFloors: 3, maxFloors: 5, skin: "glassworks", enemyRoster: "glassworks",
    loot: {
      hint: "Fireward gear, kiln hammers, Ignite and Detonate",
      affixes: {fireward:5}, slots: {weapon:3, hands:3}, families: {"kiln-breaker":6, "grip-gloves":3},
      uniques: {glassblower:5, "furnace-heart":5},
      runeChance: 18, runes: {tinder:6, blast:6},
    },
    layout: {network:"glassworks", caverns:3, flooded:true, rail:false},
    setPieces:["pot-furnace","casting-bed"], props:["glass-batch","blowpipes"],
    trap:"flash-vent", trapElement:"fire", trapName:"Flash vent",
  },
  stormroot: {
    title: "Stormroot Hollows", region: "Beneath the mountain",
    minFloors: 3, maxFloors: 5, skin: "stormroot", enemyRoster: "stormroot",
    loot: {
      hint: "Briar shields, Barbed armor and Iron Runes",
      slots: {offhand:4, cloak:2}, families: {"briar-buckler":6,"iron-buckler":3},
      uniques: {thornwake:5,aegis:4}, affixes: {barbed:5,riposting:3},
      runeChance: 20, runes: {iron:5},
    },
    layout: {network:"stormroot", caverns:4, flooded:true, rail:false},
    setPieces:["amber-heart","root-bridge"], props:["shelf-caps","sap-spile"],
    trap:"root-snare", trapName:"Root snare",
  },
  observatory: {
    title: "Skallheim Observatory", region: "Beneath the mountain",
    minFloors: 3, maxFloors: 5, skin: "observatory", enemyRoster: "observatory",
    loot: {
      hint: "Spirit torcs, Echoing cloaks and Storm Runes",
      slots: {neck:4,cloak:3}, families: {"amber-torque":5,"shaft-cloak":4},
      uniques: {spring:5,stormglass:4}, affixes: {inspired:4,echoing:6},
      runeChance: 20, runes: {storm:5,conduit:3},
    },
    layout: {network:"observatory", caverns:1, flooded:false, rail:false},
    setPieces:["armillary","star-lens"], props:["ephemeris","sight-vane"],
    trap:"dial-blades", trapName:"Dial blades",
  },
  saltwake: {
    title: "Saltwake Grotto", region: "Beneath the mountain",
    minFloors: 3, maxFloors: 5, skin: "saltwake", enemyRoster: "saltwake",
    loot: {
      hint: "Coldward coats, Tideglass Glaives and Rime Runes",
      slots: {torso:4, weapon:2}, families: {"tide-coat":6, "tide-glaive":6},
      affixes: {coldward:6}, runeChance:16, runes: {rime:4},
    },
    layout: {network:"saltwake", caverns:5, flooded:true, rail:false},
    setPieces:["salt-fan", "tide-bell"], props:["gauging-pole", "brine-jar"],
    trap:"brine-spout", trapName:"Brine spout", trapElement:"cold",
  },
  chainworks: {
    title: "The Chainworks", region: "Beneath the mountain",
    minFloors: 3, maxFloors: 5, skin: "chainworks", enemyRoster: "chainworks",
    loot: {
      hint: "Hauler’s Hooks, Crushing gear and Mighty rolls",
      slots: {weapon:4}, families: {"chain-hook":7}, affixes: {crushing:6, mighty:3},
    },
    layout: {network:"chainworks", caverns:2, flooded:true, rail:false},
    setPieces:["hauling-engine","counterweight-tower"], props:["hanging-block","shackle-bin"],
    trap:"snap-chain", trapName:"Snap chain",
  },
  gloamvault: {
    title: "Gloamvault Mint", region: "Beneath the mountain",
    minFloors: 3, maxFloors: 5, skin: "gloamvault", enemyRoster: "gloamvault",
    loot: {
      hint: "Barrow Cleavers, Jötunn’s Wedge and Keen gear",
      slots: {weapon:3, ring:3}, families: {"barrow-cleaver":6, "ember-maul":3},
      uniques: {breaker:6}, affixes: {keen:6, mighty:3},
    },
    layout: {network:"gloamvault", caverns:1, flooded:false, rail:true},
    setPieces:["screw-press", "assay-balance"], props:["die-rack", "bullion-tray"],
    trap:"die-teeth", trapName:"Die teeth",
  },
};

export const MINE_SEQUENCE = ["winch", "cut", "barrow", "cloister", "glassworks", "stormroot", "observatory", "saltwake", "gloamvault", "chainworks"];

export const MINE_TRAPS = Object.fromEntries(Object.values(MINE_THEMES).map(theme =>
  [theme.trap, {name:theme.trapName, element:theme.trapElement}]));

export function getMineTheme(id) {
  const theme = MINE_THEMES[id];
  if (!theme) throw new Error("Unknown mine theme: " + id);
  return theme;
}
