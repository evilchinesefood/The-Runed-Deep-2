function rank(spells, stats) {
  return stats ? { spells, stats } : { spells };
}

export const SPELL_PATHS = {
  elements: { name: "Storm and Cinder", ranks: [
    rank(["magic-arrow", "cold-bolt"]), rank(["fire-bolt"]),
    rank(["lightning-bolt", "cold-ball"]), rank(["fire-ball"]), rank(["ball-lightning"]),
  ]},
  warding: { name: "Runic Wards", ranks: [
    rank(["shield"], {life:3}), rank(["heal-medium-wounds"]),
    rank(["levitation"]), rank(["heal-major-wounds"]), rank(["healing"]),
  ]},
  wayfinding: { name: "Deep Sight", ranks: [
    rank(["light", "detect-objects"]), rank(["detect-traps"]),
    rank(["phase-door"]), rank(["clairvoyance"]), rank(["teleport"]),
  ]},
  dominion: { name: "Seidr", ranks: [
    rank(["detect-monsters"]), rank(["slow-monster"]), rank(["sleep-monster"]),
    rank(["transmogrify-monster"]), rank(["time-stop"]),
  ]},
};
