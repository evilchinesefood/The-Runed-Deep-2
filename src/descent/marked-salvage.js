import { FORGE_TILE } from "./blacksmith.js";
import { SLOT_LABELS } from "./gear.js";

const result = (ok,message) => ({ok,message,events:[]});
export function salvageEligible(state,item) {
  return Boolean(item && state.hero?.workbenchId !== item.id && state.pack.includes(item) && !item.favorite && !item.locked &&
    !Object.keys(SLOT_LABELS).some(slot => state[slot]?.id === item.id));
}

export function markSalvage(state,id,enabled) {
  const item = state.pack.find(candidate => candidate.id === id);
  if (!item || (enabled && !salvageEligible(state,item))) return result(false,"Select unstarred, unsealed gear in your pack.");
  if (enabled) item.salvageMarked = true;
  else delete item.salvageMarked;
  return result(true,enabled ? "Marked for salvage." : "Salvage mark removed.");
}

export function previewSalvage(state) {
  const items = state.pack.filter(item => item.salvageMarked && salvageEligible(state,item));
  const runes = {};
  for (const item of items) if (item.rune) runes[item.rune] = (runes[item.rune] ?? 0) + 1;
  return {items:items.map(({id,name,rune}) => ({id,name,rune:rune ?? null})),scrap:items.length * 2,runes};
}

export function salvagePackedItem(state,item) {
  if (!salvageEligible(state,item)) return false;
  state.pack.splice(state.pack.indexOf(item),1);
  if (item.rune) {
    state.runes ??= {};
    state.runes[item.rune] = (state.runes[item.rune] ?? 0) + 1;
  }
  state.ordinary += 2;
  return true;
}

export function salvageMarked(state,preview) {
  if (state.area !== "town" || state.hero.x !== FORGE_TILE.x || state.hero.y !== FORGE_TILE.y)
    return result(false,"Visit the blacksmith in town.");
  let count = 0;
  for (const entry of preview.items) {
    const item = state.pack.find(candidate => candidate.id === entry.id);
    if (item?.salvageMarked && (item.rune ?? null) === entry.rune && salvagePackedItem(state,item)) count++;
  }
  return result(Boolean(count), count ? "Salvaged " + count + (count === 1 ? " item" : " items") + " for " + (count * 2) + " scrap." : "No eligible marked gear remains.");
}
