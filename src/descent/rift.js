import { enemyDefinition } from "./enemy-catalog.js";
import { createRiftRoom } from "./rift-rooms.js";

export const RIFT_DEPTH = 4;
export const RIFT_TIERS = [
  { tier:1, healthMultiplier:1, damageBonus:0, itemLevel:4 },
  { tier:2, healthMultiplier:1.5, damageBonus:2, itemLevel:8 },
  { tier:3, healthMultiplier:2.25, damageBonus:5, itemLevel:12 },
  { tier:4, healthMultiplier:3.25, damageBonus:9, itemLevel:16 },
  { tier:5, healthMultiplier:4.5, damageBonus:14, itemLevel:20 },
];

export const SEAL_RIFTS = ["winch","cut","barrow","cloister"];

export const RIFTS = {
  winch: {
    title:"Cinder Winch Rift", bossName:"Bell Keeper", bossLabel:"Keeper", unlockHint:"Reach floor 4",
    bossHint:"Step off the ringing band. Attack while the clapper is down.",
    encounters:[
      {kind:"kobold-slinger", name:"Elite Winch Slinger"},
      {kind:"winch-bombardier", name:"Elite Powder Sapper"},
      {kind:"bell-keeper", name:"Bell Keeper"},
    ],
  },
  cut: {
    title:"Drowned Cut Rift", depth:5, bossName:"Sluice Warden", bossLabel:"Warden", unlockHint:"Reach Drowned Cut",
    bossHint:"Step sideways off the arrows. Attack while the gates drain.",
    encounters:[
      {kind:"cut-lancer", name:"Elite Eel Spearfisher"},
      {kind:"cut-charger", name:"Elite Breakwater Boar"},
      {kind:"sluice-warden", name:"Sluice Warden"},
    ],
  },
  barrow: {
    title:"Barrow Breach Rift", depth:9, bossName:"Cairn King", bossLabel:"King", unlockHint:"Reach Barrow Breach",
    bossHint:"Step inside or outside the burial ring. Dodge the grave cross diagonally.",
    encounters:[
      {kind:"barrow-bombardier", name:"Elite Ash Urn Bearer"},
      {kind:"barrow-chanter", name:"Elite Grave Cantor"},
      {kind:"cairn-king", name:"Cairn King"},
    ],
  },
  cloister: {
    title:"Frostbound Cloister Rift", depth:13, bossName:"Rime Cantor", bossLabel:"Cantor", unlockHint:"Reach Frostbound Cloister",
    bossHint:"Watch the ice shards and lightning bolts. Step onto unmarked stone before the Cantor finishes singing.",
    encounters:[
      {kind:"cloister-slinger", name:"Elite Glass Slinger"},
      {kind:"cloister-charger", name:"Elite Hoarfrost Ibex"},
      {kind:"rime-cantor", name:"Rime Cantor"},
    ],
  },
  glassworks: {
    title:"Glassworks Rift", depth:17, bossName:"Kiln Regent", bossLabel:"Regent", unlockHint:"Reach the Glassworks",
    bossHint:"Step off the striped furnace lanes. The Regent vents a burning Cinder Newt. Detonate it beside the open kiln.",
    encounters:[
      {kind:"glassworks-lancer", name:"Elite Blowpipe Lancer"},
      {kind:"glassworks-bombardier", name:"Elite Firepot Hurler"},
      {kind:"kiln-regent", name:"Kiln Regent"},
    ],
  },
  stormroot: {
    title:"Stormroot Hollows Rift", depth:21, bossName:"Briar Matron", bossLabel:"Matron", unlockHint:"Reach Stormroot Hollows",
    bossHint:"Step across the root line or through the open side of the thorn hedge. Attack while the branches droop.",
    encounters:[
      {kind:"stormroot-charger", name:"Elite Stormroot Hart"},
      {kind:"stormroot-chanter", name:"Elite Sap Seer"},
      {kind:"briar-matron", name:"Briar Matron"},
    ],
  },
};

// The finale has one fight and no tier ladder. Its timing record is independent.
const finale = {
  itemLevel:16, title:"The Last Binding", bossName:"Sigrun Chaincutter", bossLabel:"Chaincutter",
  bossHint:"Step toward Sigrun over the dragged chain. When her shears rise, step sideways.",
  encounters:[{kind:"chaincutter", name:"Sigrun Chaincutter"}],
};

export const riftDefinition = id => id === "binding" ? finale : RIFTS[id];

export function campaignSeals(state) {
  // Tier 2 is a permanent receipt for a first clear, including in old saves.
  return SEAL_RIFTS.filter(id => riftAccess(state,id).unlocked >= 2);
}

export const campaignComplete = state => state.riftsById?.binding?.completed === true;

export const activeRiftId = state => state.rift?.id ?? "winch";

// Original campaigns store Cinder progress directly on the campaign object.
export function riftCampaign(state, id) {
  if (id === "winch") return state;
  state.riftsById ??= {};
  return state.riftsById[id] ??= {};
}

const oldTier = difficulty => difficulty === "hard" ? 2 : 1;
export function activeRiftTier(state) {
  return state.rift.tier ?? oldTier(state.rift.difficulty);
}

export function riftItemLevel(id, tier, enteredDepth) {
  const destination = riftDefinition(id);
  if (destination.itemLevel) return destination.itemLevel;
  const depth = enteredDepth ?? destination.depth ?? RIFT_DEPTH;
  return depth + RIFT_TIERS[tier - 1].itemLevel - RIFT_TIERS[0].itemLevel;
}

export function activeRiftItemLevel(state) {
  // A campaign already in an arena finishes at the depth it entered.
  return riftItemLevel(activeRiftId(state), activeRiftTier(state), state.descent?.firstFloor);
}

export function riftAccess(state, id = "winch") {
  if (id !== "winch") return state.riftsById?.[id]?.riftProgress ?? {unlocked:1, selected:1};
  if (state.riftProgress) return state.riftProgress;
  // The old save retained its latest haul and difficulty. An active run
  // overwrote that difficulty, so only its own victory identifies its tier.
  let cleared = 0;
  if (state.rift?.cleared && activeRiftId(state) === "winch") cleared = activeRiftTier(state);
  else if (state.lastHaul?.rift === "cleared" && (state.lastHaul.riftId ?? "winch") === "winch")
    cleared = state.rift ? 1 : oldTier(state.riftDifficulty);
  const unlocked = Math.min(RIFT_TIERS.length, cleared + 1);
  return {unlocked, selected:Math.min(unlocked, oldTier(state.riftDifficulty))};
}

export function unlockNextRiftTier(state) {
  const id = activeRiftId(state);
  const progress = riftCampaign(state, id).riftProgress ??= {...riftAccess(state, id)};
  const cleared = activeRiftTier(state);
  const next = Math.min(RIFT_TIERS.length, cleared + 1);
  // An in-flight legacy Hard run can earn its first recorded victory here.
  progress.selected = cleared;
  if (next > progress.unlocked) {
    if (cleared === 1 && SEAL_RIFTS.includes(id)) state.rift.sealEarned = id;
    progress.unlocked = next;
    state.rift.unlockedTier = next;
  }
}

// Earlier campaigns kept only the last clear on each tier and one haul recap.
export function restoreKeeperBests(state) {
  if (state.keeperBestTurnsByTier) return;
  const bests = {};
  for (const [tier, turns] of Object.entries(state.keeperTurnsByTier ?? {})) {
    if (Number.isInteger(turns) && turns > 0) bests[tier] = turns;
  }
  const haul = state.lastHaul;
  if (haul?.rift === "cleared" && (haul.riftId ?? "winch") === "winch" && Number.isInteger(haul.riftTier) && haul.keeperTurns > 0) {
    const tier = haul.riftTier;
    for (const turns of [haul.keeperTurns, haul.previousKeeperTurns]) {
      if (Number.isInteger(turns) && turns > 0) bests[tier] = Math.min(bests[tier] ?? turns, turns);
    }
    haul.bestKeeperTurns = bests[tier];
  }
  state.keeperBestTurnsByTier = bests;
}

export function makeRiftMine(stage, tier, id = "winch", enteredDepth) {
  const mine = createRiftRoom(stage, id);
  const {encounters, depth = RIFT_DEPTH} = riftDefinition(id);
  const {kind, name} = encounters[stage];
  const boss = stage === encounters.length - 1;
  const base = enemyDefinition(kind).hp + 3 * ((enteredDepth ?? depth) - 1);
  const normalHp = boss ? base : Math.ceil(base * 1.75);
  const maxHp = Math.ceil(normalHp * RIFT_TIERS[tier - 1].healthMultiplier);
  mine.enemies = [{
    ...mine.spawn, kind, name, id:"rift-foe-" + stage, hp:maxHp, maxHp,
    riftRank:boss ? "boss" : "elite",
  }];
  return mine;
}
