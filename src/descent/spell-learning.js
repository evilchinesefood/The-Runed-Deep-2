import { SPELL_PATHS } from "./spell-paths.js";

export function knownSpellIds(state) {
  const hero = state.hero;
  const known = new Set(["heal-minor-wounds", hero.starterSpell ?? "cold-bolt"]);
  for (const [id, tree] of Object.entries(SPELL_PATHS)) {
    const ranks = hero.talents?.ranks?.[id] ?? 0;
    for (const rank of tree.ranks.slice(0, ranks)) {
      for (const spell of rank.spells) known.add(spell);
    }
  }
  return [...known];
}
