import { GEAR_CATALOG } from "./gear-families.js";
import { ABILITIES, AFFIXES, SETS, SOCKET_RUNES, STAT_LABELS, UNIQUES } from "./loot-rules.js";

export function watchLabel(id) {
  if (typeof id !== "string") return null;
  if (id.startsWith("affix:")) return AFFIXES[id.slice(6)]?.name ?? null;
  if (id === "stat:thorns") return "Thorns";
  if (id.startsWith("stat:")) return STAT_LABELS[id.slice(5)] ?? null;
  return ABILITIES[id]?.name ?? null;
}

export function itemEffectIds(item) {
  const ids = new Set();
  function addPower(power) {
    if (!power) return;
    if (power.ability) ids.add(power.ability);
    if (power.bonusAbility) ids.add(power.bonusAbility);
    for (const [stat, amount] of Object.entries(power.stats ?? {}))
      if (amount > 0) ids.add("stat:" + stat);
  }
  addPower(GEAR_CATALOG[item.style]);
  addPower(UNIQUES[item.unique]);
  addPower(SOCKET_RUNES[item.rune]);
  const set = SETS[item.set];
  if (set?.pieces[item.style]) {
    for (const bonus of set.bonuses) addPower(bonus);
  }
  if (item.effect) {
    const innate = Object.entries(ABILITIES).find(([id,def]) => id === item.effect || def.name === item.effect);
    if (innate) ids.add(innate[0]);
  }
  for (const affix of item.affixes ?? []) {
    const def = AFFIXES[affix.id];
    if (!def) continue;
    ids.add("affix:" + affix.id);
    if (def.stat) ids.add("stat:" + def.stat);
    addPower(def);
  }
  if (item.curse) ids.add("stat:leech");
  return [...ids];
}

export function isEffectWatched(state,id) {
  return Boolean(state.hero?.watchedEffects?.includes(id));
}

export function setEffectWatch(state,id,enabled) {
  const label = watchLabel(id);
  if (!label) return {ok:false,events:[],message:"Unknown gear effect."};
  const selected = new Set(state.hero.watchedEffects ?? []);
  if (enabled) selected.add(id);
  else selected.delete(id);
  state.hero.watchedEffects = [...selected];
  return {ok:true,events:[],message:(enabled ? "Watching " : "Stopped watching ") + label + "."};
}

export function watchedEffects(state,item) {
  if (!state.hero?.watchedEffects?.length) return [];
  return itemEffectIds(item).filter(id => isEffectWatched(state,id));
}
