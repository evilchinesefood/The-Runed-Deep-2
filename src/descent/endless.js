import { MINE_SEQUENCE } from "./mine-themes.js";
import { roll } from "./random.js";

export const ENDLESS_FLOORS = 3;
export const endlessProgress = state => state.endlessProgress ?? {unlocked:1, selected:1};

// The Last Binding pays level 16. Even the first endless floor rolls above it.
export const endlessItemLevel = (depth, floor) => 18 + (depth - 1) * 4 + floor - 1;
export const effectiveMineFloor = state => state.endless ? endlessItemLevel(state.endless.depth,state.floor) : state.floor;

export function endlessDescent(state) {
  const theme = MINE_SEQUENCE[roll(state,MINE_SEQUENCE.length)];
  return {firstFloor:1, difficulty:"normal", styles:[theme], lengths:[ENDLESS_FLOORS],
    planOffsets:[roll(state,3)], visited:{}};
}
