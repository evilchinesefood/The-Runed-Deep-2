import { enemyDefinition } from "./enemy-catalog.js";
import { createRiftRoom } from "./rift-rooms.js";

export const RIFT_DEPTH = 4;
const encounters = [
  {kind:"kobold-slinger", name:"Elite Winch Slinger"},
  {kind:"winch-bombardier", name:"Elite Powder Sapper"},
  {kind:"bell-keeper", name:"Bell Keeper"},
];

export function makeRiftMine(stage, difficulty) {
  const mine = createRiftRoom(stage);
  const {kind, name} = encounters[stage];
  const boss = stage === encounters.length - 1;
  const base = enemyDefinition(kind).hp + 3 * (RIFT_DEPTH - 1);
  const normalHp = boss ? base : Math.ceil(base * 1.75);
  const maxHp = difficulty === "hard" ? Math.ceil(normalHp * 1.5) : normalHp;
  mine.enemies = [{
    ...mine.spawn, kind, name, id:"rift-foe-" + stage, hp:maxHp, maxHp,
    riftRank:boss ? "boss" : "elite",
  }];
  return mine;
}
