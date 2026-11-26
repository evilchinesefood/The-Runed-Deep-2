// Style identifies an item family in the save. Visual IDs can be shared by
// different families and are used for the held, worn, and dropped artwork.
export const GEAR_CATALOG = {
  "kiln-breaker": { name:"Kiln Breaker", slot:"weapon", minFloor:4, visual:"kiln-breaker", hands:2, ability:"detonate" },
  "ember-maul": { name: "Ember Maul", slot: "weapon", minFloor: 1, visual: "ember-maul" },
  "watch-sword": { name: "Watchman's Sword", slot: "weapon", minFloor: 1, visual: "watch-sword" },
  "verdigris-axe": { name: "Verdigris Axe", slot: "weapon", minFloor: 1, visual: "verdigris-axe" },
  "cinder-flail": { name: "Cinderchain Flail", slot: "weapon", minFloor: 1, visual: "cinder-flail" },
  "ember-coat": { name: "Cinderhide Coat", slot: "torso", minFloor: 1, visual: "ember-coat" },
  "tide-glaive": { name: "Tideglass Glaive", slot: "weapon", minFloor: 2, visual: "tide-glaive" },
  "tide-coat": { name: "Tidewarden Coat", slot: "torso", minFloor: 2, visual: "tide-coat" },
  "barrow-cleaver": { name: "Barrow Cleaver", slot: "weapon", minFloor: 3, visual: "barrow-cleaver" },
  "barrow-plate": { name: "Barrow Plate", slot: "torso", minFloor: 3, visual: "barrow-plate" },
  "shaft-bow": { name: "Shaft Bow", slot: "weapon", minFloor: 1, visual: "bow", range: 4, hands: 2 },
  "iron-buckler": { name: "Iron Buckler", slot: "offhand", minFloor: 1, visual: "shield", stats: {block:8} },
  "lamp-helm": { name: "Lamplighter’s Helm", slot: "head", minFloor: 1, visual: "helm" },
  "grip-gloves": { name: "Winch Gloves", slot: "hands", minFloor: 1, visual: "gloves" },
  "rail-boots": { name: "Ironshod Boots", slot: "feet", minFloor: 1, visual: "boots" },
  "amber-torque": { name: "Amber Torc", slot: "neck", minFloor: 1, visual: "necklace", stats: {spirit:1} },
  "iron-band": { name: "Forged Band", slot: "ring", minFloor: 1, visual: "ring", stats: {finesse:1} },
  "shaft-cloak": { name: "Shaftwarden Cloak", slot: "cloak", minFloor: 1, visual: "cloak" },
  "ore-satchel": { name: "Ore Satchel", slot: "backpack", minFloor: 1, visual: "satchel", stats: {fortune:1} },
};
