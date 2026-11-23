// Theme IDs and their order are saved with each new descent.
export const MINE_THEMES = {
  winch: {
    title: "Cinder Winch",
    minFloors: 3,
    maxFloors: 5,
    skin: "winch",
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
    layout: { network: "cloister", caverns: 1, flooded: false, rail: false },
    setPieces: ["vesper-bell", "rose-window"],
    props: ["votive-tree", "choir-stall"],
    trap: "ice-thorns",
    trapName: "Ice thorns",
  },
};

export const MINE_SEQUENCE = ["winch", "cut", "barrow", "cloister"];

export function getMineTheme(id) {
  const theme = MINE_THEMES[id];
  if (!theme) throw new Error("Unknown mine theme: " + id);
  return theme;
}
