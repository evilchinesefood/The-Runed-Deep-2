import { TOWN_MAP } from "./game.js";
import { syncVitals } from "./hero-vitals.js";
import { ATTRIBUTES } from "./loot-rules.js";

const keys = Object.keys(ATTRIBUTES);
const result = (ok, message) => ({ ok, message, events: [], stop: true });

export function retrainingQuote(state) {
  const { hero } = state;
  const attributes = Object.fromEntries(keys.map(key => [key, hero.attributes?.[key] ?? 0]));
  const visits = hero.progression?.retrains ?? 0;
  return {
    attributes,
    budget: Object.values(attributes).reduce((total, points) => total + points, 0),
    visits,
    gold: visits ? 4 * hero.progression.level : 0,
  };
}

export function retrainAttributes(state, draft, quote) {
  const { hero } = state;
  if (state.area !== "town" || TOWN_MAP[hero.y]?.[hero.x] !== "I")
    return result(false, "Visit the Resting Stag to retrain.");
  if (!hero.progression || hero.progression.creating) return result(false, "Finish creating your hero first.");
  const current = retrainingQuote(state);
  if (quote?.visits !== current.visits || quote.gold !== current.gold ||
      !keys.every(key => quote.attributes?.[key] === current.attributes[key]))
    return result(false, "Your allocation or fee changed. Review the current offer.");
  if (!draft || Object.keys(draft).length !== keys.length ||
      !keys.every(key => Object.hasOwn(draft, key) && Number.isSafeInteger(draft[key]) && draft[key] >= 0) ||
      keys.reduce((total, key) => total + draft[key], 0) !== current.budget)
    return result(false, "Reassign all " + current.budget + " trained points.");
  if (keys.every(key => current.attributes[key] === draft[key]))
    return result(false, "Move at least one point to retrain.");
  if (state.gold < current.gold) return result(false, "Retraining costs " + current.gold + " gold.");
  state.gold -= current.gold;
  hero.attributes = { ...draft };
  hero.progression.retrains = current.visits + 1;
  syncVitals(state);
  return result(true, current.gold ? "Retrained for " + current.gold + " gold." : "First retraining complete.");
}
