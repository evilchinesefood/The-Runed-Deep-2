import { enterFromTown, damage } from "./game.js";
import { equipmentSlot, protection } from "./gear.js";

export function createTownUI({ state, show, stat, para, choice, apply, close, inspectStored }) {
  function descend(mode) {
    close();
    apply(enterFromTown(state, mode));
  }
  function fresh() {
    show("Mine entrance", "Fresh descent", () => {
      para("Start on floor 1 with your gear, gold and deepest record. This replaces explored floors, your portal and anything left on the ground.");
      choice("Normal · Familiar enemies and drops", () => descend("normal"), true);
      choice("Hard · Stronger enemies and gear", () => {
        show("Fresh descent", "Hard difficulty", () => {
          para("Enemies have 50% more life and hit for 2 more damage before armor. Rolled weapons gain 8 base damage and armor gains 2 protection compared with the same Normal roll.");
          choice("Start Hard · Floor 1", () => descend("hard"), true);
          choice("Back", fresh);
        });
      });
      choice("Back", entrance);
    });
  }
  function entrance() {
    show("Mine entrance", "Head underground", () => {
      const difficulty = state.descent.difficulty === "hard" ? "Hard" : "Normal";
      choice("Continue · Floor " + state.floor + " · " + difficulty, () => descend("continue"), true);
      choice("Start a fresh descent", fresh);
    });
  }
  function recap() {
    const haul = state.lastHaul;
    if (!haul) return;
    show("Last outing · Floor " + haul.floor, "Your haul", () => {
      stat("Ordinary pieces", haul.ordinary);
      if (haul.gold) stat("Gold collected", haul.gold);
      if (haul.recovered.length) stat("Recovered on death", haul.recovered.length);
      const inventory = [state.weapon, state.torso, ...state.pack];
      const delta = (item) => equipmentSlot(item) === "weapon"
        ? damage(item) - damage(state.weapon) : protection(item) - protection(state.torso);
      const items = haul.itemIds.map(id => inventory.find(item => item?.id === id)).filter(Boolean);
      items.sort((a,b) => delta(b) - delta(a));
      for (const item of items) {
        const diff = delta(item);
        const suffix = diff > 0 ? " · +" + diff + (equipmentSlot(item) === "weapon" ? " damage" : " armor") : "";
        choice(item.name + suffix, () => inspectStored(item));
      }
      choice(state.area === "town" ? "Back to town" : "Resume", close, !items.length);
    });
  }
  return { entrance, recap };
}
