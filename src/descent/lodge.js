// Keep the active campaign at the existing save root. The resting hero has a
// full campaign snapshot, without a second copy of this shared lodge.
export const CHEST_CAPACITY = 12;

export function lodgeOf(state) {
  return state.lodge ??= {active:1, resting:null, chest:[], serial:0};
}

function loadHero(state, campaign, lodge) {
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, campaign, {lodge});
}

export function selectHero(state, slot, create) {
  const lodge = lodgeOf(state);
  if (![1,2].includes(slot) || lodge.active === slot) return false;
  const destination = lodge.resting ?? create();
  const {lodge:shared, ...current} = state;
  shared.resting = current;
  shared.active = slot;
  loadHero(state, destination, shared);
  return true;
}

export function replaceActiveHero(state, fresh) {
  const lodge = lodgeOf(state);
  // A replacement can generate the same local item IDs as its predecessor.
  for (const entry of lodge.chest) if (entry.from === lodge.active) entry.from = null;
  loadHero(state, fresh, lodge);
}

function atChest(state) {
  return state.area === "town" && state.hero.x === 4 && state.hero.y === 7;
}

const outcome = (ok,message) => ({ok,message,events:[]});

export function depositGear(state, id) {
  if (!atChest(state)) return outcome(false,"Visit the shared chest at the Resting Stag.");
  const lodge = lodgeOf(state);
  if (lodge.chest.length >= CHEST_CAPACITY) return outcome(false,"The shared chest is full.");
  const index = state.pack.findIndex(item => item.id === id);
  if (index < 0) return outcome(false,"Select gear in your pack.");
  const [item] = state.pack.splice(index,1);
  if (item.id === "cobalt-watch-mantle") state.claimedMantle = true;
  if (state.hero.workbenchId === item.id) delete state.hero.workbenchId;
  delete item.salvageMarked;
  lodge.chest.push({key:++lodge.serial, from:lodge.active, item});
  return outcome(true,item.name + " stored.");
}

export function withdrawGear(state, key) {
  if (!atChest(state)) return outcome(false,"Visit the shared chest at the Resting Stag.");
  const lodge = lodgeOf(state);
  const index = lodge.chest.findIndex(entry => entry.key === key);
  if (index < 0) return outcome(false,"That item is no longer in the chest.");
  const [entry] = lodge.chest.splice(index,1);
  const item = entry.item;
  if (entry.from !== lodge.active) {
    // Drop IDs such as loot-1 recur on every hero. Reserve a distinct ID even
    // when this hero hasn't earned their own loot-1 yet.
    if (item.id === "cobalt-watch-mantle" || item.id === "starting-knife") item.originalLook = item.id;
    item.id = "stag-" + entry.key;
  }
  state.pack.push(item);
  return outcome(true,item.name + " moved to your pack.");
}
