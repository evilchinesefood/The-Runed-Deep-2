import { FORGE_TILE, smithPreview, weaponDamage, workGear } from "./blacksmith.js";
import { roll } from "./random.js";
import { rollGear } from "./gear-catalog.js";
import { mineLayout } from "./mine-layout.js";
import { getMineTheme, MINE_SEQUENCE } from "./mine-themes.js";
import {
  copperKit,
  dropFigure,
  ensureEarlyGear,
  equipmentSlot,
  equippedItem,
  protection,
} from "./gear.js";
// All coordinates are in map tiles. The simulation is serializable between turns.
const townStart = { x: 6, y: 8 };
const offsets = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];
const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const at = (map, x, y) => map[y]?.[x];
const point = ({ x, y }) => ({ x, y });
const key = (x, y) => x + "," + y;
const opaque = (tile) => !tile || "#BL+".includes(tile);
const blocked = (tile) => opaque(tile) || tile === "w";
const result = (ok, message, events = [], stop = true, interaction) => ({
  ok,
  message,
  events,
  stop,
  ...(interaction ? { interaction } : {}),
});

function townMap() {
  const grid = Array.from({ length: 14 }, (_, y) =>
    Array.from({ length: 21 }, (_, x) => {
      if (x === 0 || x === 20 || y === 0 || y === 13) return "#";
      if (y >= 10 && x <= 3 + (y % 2)) return "w";
      if (x + y < 5 || x - y > 14 || x + y > 29) return "#";
      if (x === 10 || (y === 8 && x >= 4 && x <= 15) || (y === 7 && x === 4))
        return ":";
      return ".";
    }),
  );
  for (const [x, y, t] of [
    [4, 7, "I"],
    [FORGE_TILE.x, FORGE_TILE.y, "F"],
    [10, 4, "E"],
  ]) {
    for (let row = y - 3; row < y; row++)
      for (let col = x - 2; col <= x + 2; col++) grid[row][col] = "B";
    grid[y][x] = t;
  }
  for (const [x, y] of [
    [8, 5],
    [12, 5],
    [3, 8],
    [17, 8],
  ])
    grid[y][x] = "L";
  return grid.map((row) => row.join(""));
}
export const TOWN_MAP = townMap();
export const mapOf = (state) =>
  state.area === "town" ? TOWN_MAP : state.mine.map;
export const damage = weaponDamage;
export const forgeCost = (state) => smithPreview(state, "weapon").temper.gold;

function weapon(id, name, base, effect = null) {
  return { id, name, base, bonus: 0, effect };
}
// Early three-section saves stored lengths alone, in this fixed order.
const legacyMineStyles = ["winch", "cut", "barrow"];

function newDescent(rng, difficulty = "normal") {
  return {
    firstFloor: 1,
    difficulty,
    styles: [...MINE_SEQUENCE],
    lengths: MINE_SEQUENCE.map((id) => {
      const { minFloors, maxFloors } = getMineTheme(id);
      return minFloors + roll(rng, maxFloors - minFloors + 1);
    }),
    planOffsets: MINE_SEQUENCE.map(() => roll(rng, 3)),
    visited: {},
  };
}

export function mineProgress(state) {
  const { lengths, firstFloor } = state.descent;
  const totalFloors = lengths.reduce((total, n) => total + n, 0);
  let inside = state.floor - firstFloor + 1;
  for (let i = 0; i < lengths.length; i++) {
    if (inside <= lengths[i]) {
      return {
        style: (state.descent.styles ?? legacyMineStyles)[i],
        sectionFloor: inside,
        sectionLength: lengths[i],
        totalFloors,
      };
    }
    inside -= lengths[i];
  }
  throw new Error("Floor outside the mine descent");
}

function makeMine(state, rng = state) {
  const progress = mineProgress(state);
  const section = state.descent.styles.indexOf(progress.style);
  const offset = state.descent.planOffsets?.[section] ?? state.descent.lengths[section];
  const layout = mineLayout(
    (count) => roll(rng, count),
    progress.style,
    (offset + progress.sectionFloor - 1) % 3,
  );
  const { spawns, ...mine } = layout;
  const enemies = spawns.map(({ x, y, kind }, i) => {
    const normalHp = (kind === "rat" ? 9 : 13) + 3 * (state.floor - 1);
    const maxHp = state.descent.difficulty === "hard" ? Math.ceil(normalHp * 1.5) : normalHp;
    const id = "foe-" + i;
    const guarding = mine.caches?.some(cache => cache.guardId === id);
    return {
      x,
      y,
      kind,
      id,
      name: guarding ? "Strongbox Keeper" : kind === "rat" ? "Giant Rat" : "Kobold",
      hp: maxHp,
      maxHp,
    };
  });
  return { ...mine, enemies, drops: [] };
}

export function upgradeMineLayout(state) {
  if (state.mine.layoutVersion >= 3) {
    let changed = false;
    if (!state.descent.styles) {
      state.descent.styles = [...legacyMineStyles];
      changed = true;
    }
    const descent = state.descent;
    if (descent.lengths.length === legacyMineStyles.length &&
        descent.styles.length === legacyMineStyles.length &&
        legacyMineStyles.every((id, i) => id === descent.styles[i])) {
      const { minFloors, maxFloors } = getMineTheme("cloister");
      descent.styles.push("cloister");
      descent.lengths.push(minFloors + (state.rng >>> 0) % (maxFloors - minFloors + 1));
      changed = true;
    }
    // Keep a previously explored floor exactly where the player left it.
    for (const mine of [state.mine, ...Object.values(state.descent.visited)]) {
      if (!mine.traps || !mine.caches) {
        mine.traps ??= [];
        mine.caches ??= [];
        changed = true;
      }
    }
    return changed;
  }
  const old = state.mine,
    rng = { rng: state.rng };
  state.descent = newDescent(rng);
  const length = state.descent.lengths.reduce((sum, n) => sum + n, 0);
  // An old endless mine can be deeper than the entire new expedition.
  // Keep that character's current depth and deepest record on the transition.
  state.descent.firstFloor = Math.max(1, state.floor - length + 1);
  const mine = makeMine(state, rng);
  const open = [];
  for (let y = 0; y < mine.map.length; y++) {
    for (let x = 0; x < mine.map[y].length; x++) {
      if (".r=".includes(mine.map[y][x])) open.push({ x, y });
    }
  }
  const taken = new Set(
    [...(mine.traps ?? []), ...(mine.caches ?? [])].map(({ x, y }) => key(x, y)),
  );
  if (mine.gearSpot) taken.add(key(mine.gearSpot.x, mine.gearSpot.y));
  function relocate(obj, allowEntry = false) {
    if (allowEntry && obj.x === old.entry.x && obj.y === old.entry.y) {
      Object.assign(obj, mine.entry);
      return;
    }
    const nx = ((obj.x + 0.5) * mine.map[0].length) / old.map[0].length - 0.5;
    const ny = ((obj.y + 0.5) * mine.map.length) / old.map.length - 0.5;
    let best = null,
      shortest = Infinity;
    for (const tile of open) {
      if (taken.has(key(tile.x, tile.y))) continue;
      const d = (tile.x - nx) ** 2 + (tile.y - ny) ** 2;
      if (d < shortest) {
        best = tile;
        shortest = d;
      }
    }
    if (best) taken.add(key(best.x, best.y));
    Object.assign(obj, best ?? open[0]);
  }
  if (state.area === "mine") relocate(state.hero, true);
  if (state.returnTile) relocate(state.returnTile, true);
  for (const enemy of old.enemies) relocate(enemy);
  for (const drop of old.drops) relocate(drop);
  for (const find of mine.caches ?? []) {
    if (find.kind === "strongbox") {
      find.kind = "gold";
      delete find.guardId;
    }
  }
  state.mine = { ...mine, enemies: old.enemies, drops: old.drops };
  ensureEarlyGear(state, true);
  return true;
}

export function createGame(seed = Date.now()) {
  const state = {
    version: 1,
    rng: seed >>> 0,
    area: "town",
    floor: 1,
    deepest: 1,
    turn: 0,
    kills: 0,
    gold: 0,
    ordinary: 0,
    weapon: weapon("starting-knife", "Iron Knife", 3),
    pack: [],
    hero: { ...townStart, hp: 24, maxHp: 24, mp: 6, maxMp: 6 },
    returnTile: null,
  };
  state.descent = newDescent(state);
  state.mine = makeMine(state);
  ensureEarlyGear(state);
  return state;
}

function clearStep(map, from, x, y, allowDoor = false) {
  const tile = at(map, x, y);
  if (
    distance(from, { x, y }) !== 1 ||
    (blocked(tile) && !(allowDoor && tile === "+"))
  )
    return false;
  return (
    x === from.x ||
    y === from.y ||
    !(blocked(at(map, x, from.y)) && blocked(at(map, from.x, y)))
  );
}
export function visibleAt(state, x, y) {
  const map = mapOf(state);
  if (!at(map, x, y)) return false;
  if (state.area === "town") return true;
  const hero = state.hero;
  const steps = distance(hero, { x, y });
  if (steps > 5) return false;
  let prev = hero;
  for (let i = 1; i <= steps; i++) {
    const nx = Math.round(hero.x + ((x - hero.x) * i) / steps),
      ny = Math.round(hero.y + ((y - hero.y) * i) / steps);
    if (
      nx !== prev.x &&
      ny !== prev.y &&
      opaque(at(map, prev.x, ny)) &&
      opaque(at(map, nx, prev.y))
    )
      return false;
    if (i < steps && opaque(at(map, nx, ny))) return false;
    prev = { x: nx, y: ny };
  }
  return true;
}
export const visibleEnemies = (state) =>
  state.area === "mine"
    ? state.mine.enemies.filter((e) => visibleAt(state, e.x, e.y))
    : [];

function discoverTraps(state) {
  let first;
  for (const trap of state.mine.traps ?? []) {
    if (!trap.spent && !trap.seen && visibleAt(state, trap.x, trap.y)) {
      trap.seen = true;
      first ??= trap;
    }
  }
  return first;
}

function trapName(state) {
  return getMineTheme(state.mine.style).trapName;
}

function route(map, from, target, occupied, adjacent, forHero = false) {
  const nodes = [{ x: from.x, y: from.y, parent: -1 }],
    seen = new Set([key(from.x, from.y)]);
  for (let i = 0; i < nodes.length; i++) {
    const p = nodes[i];
    const reached = !adjacent && p.x === target.x && p.y === target.y;
    if (forHero && i > 0 && !reached && "EIF<>".includes(at(map, p.x, p.y))) continue;
    if (reached || (adjacent && clearStep(map, p, target.x, target.y))) {
      const path = [];
      for (let j = i; j > 0; j = nodes[j].parent) path.push(point(nodes[j]));
      return path.reverse();
    }
    for (const [dx, dy] of offsets) {
      const x = p.x + dx,
        y = p.y + dy,
        k = key(x, y);
      if (
        seen.has(k) ||
        occupied.has(k) ||
        (!forHero && "<>".includes(at(map, x, y))) ||
        !clearStep(map, p, x, y, forHero)
      )
        continue;
      seen.add(k);
      nodes.push({ x, y, parent: i });
    }
  }
  return [];
}
export function pathTo(state, x, y) {
  const map = mapOf(state);
  if (blocked(at(map, x, y)) && at(map, x, y) !== "+") return [];
  const occupants = new Set(
    visibleEnemies(state).map((e) => key(e.x, e.y)),
  );
  const approachingEnemy = occupants.has(key(x, y));
  if (state.area === "mine") {
    for (const trap of state.mine.traps ?? []) {
      if (
        !trap.spent &&
        (trap.x !== x || trap.y !== y) &&
        (trap.seen || visibleAt(state, trap.x, trap.y))
      )
        occupants.add(key(trap.x, trap.y));
    }
  }
  return route(
    map,
    state.hero,
    { x, y },
    occupants,
    approachingEnemy,
    true,
  );
}
export function markers(state, item) {
  if (equipmentSlot(item) === "torso") {
    if (protection(item) > protection(state.torso)) return ["upgrade"];
    return item.armor > state.torso.armor ? ["base"] : [];
  }
  const tags = [];
  if (damage(item) > damage(state.weapon)) tags.push("upgrade");
  if (item.base > state.weapon.base) tags.push("base");
  if (item.effect) tags.push("rare");
  return tags;
}

function outing(state) {
  return state.haul ??= { floor: state.floor, ordinary: 0, gold: 0, itemIds: [] };
}
function closeOuting(state, recovered = []) {
  const haul = outing(state);
  state.lastHaul = { ...haul, floor: Math.max(haul.floor, state.floor), recovered: recovered.map(d => d.item.id) };
  state.haul = null;
}
function bankOrdinary(state, amount) {
  state.ordinary += amount;
  outing(state).ordinary += amount;
}
function returnAfterDeath(state, events) {
  // Enemy and searched-rack items are earned. The untouched guaranteed
  // floor mantle is scenery loot and is regenerated by ensureEarlyGear.
  const recovered = state.mine.drops.filter((drop) =>
    drop.earned || /^(loot|rack)-\d+$/.test(drop.id)
  );
  for (const drop of recovered) {
    state.pack.push(drop.item);
    outing(state).itemIds.push(drop.item.id);
  }
  closeOuting(state, recovered);
  events.push({ type: "haul" });
  state.mine = makeMine(state);
  ensureEarlyGear(state);
  state.area = "town";
  state.returnTile = null;
  Object.assign(state.hero, townStart, {
    hp: state.hero.maxHp,
    mp: state.hero.maxMp,
  });
  events.push({ type: "death", ...point(state.hero) });
  if (recovered.length) {
    const count = recovered.length === 1 ? "1 find" : recovered.length + " finds";
    return "You wake at the Resting Stag. Recovered " + count + " to your pack.";
  }
  return "You wake at the Resting Stag. Your gear is safe. The mine has shifted.";
}

function enemyTurn(state, events) {
  const map = mapOf(state);
  for (const e of visibleEnemies(state)) {
    if (clearStep(map, e, state.hero.x, state.hero.y)) {
      const baseDamage =
        (e.kind === "rat" ? 2 : 3) + Math.floor((state.floor - 1) / 2);
      const amount = Math.max(
        1,
        baseDamage + (state.descent.difficulty === "hard" ? 2 : 0) - protection(state.weapon) - protection(state.torso),
      );
      state.hero.hp = Math.max(0, state.hero.hp - amount);
      events.push({
        type: "hit",
        target: "hero",
        amount,
        x: state.hero.x,
        y: state.hero.y,
        fromX: e.x,
        fromY: e.y,
        kind: e.kind,
      });
      if (state.hero.hp === 0) return returnAfterDeath(state, events);
    } else {
      const occupied = new Set(
        state.mine.enemies
          .filter((other) => other !== e)
          .map((other) => key(other.x, other.y)),
      );
      const next = route(map, e, state.hero, occupied, true)[0];
      if (next) {
        events.push({
          type: "move",
          target: e.id,
          fromX: e.x,
          fromY: e.y,
          ...next,
          kind: e.kind,
        });
        Object.assign(e, next);
      }
    }
  }
  return "";
}
export function enterFromTown(state, mode = "continue") {
  if (state.area !== "town" || at(TOWN_MAP, state.hero.x, state.hero.y) !== "E")
    return result(false, "Walk to the mine entrance.");
  if (mode === "continue") return enterMine(state, true);
  if (!["normal", "hard"].includes(mode)) return result(false, "Choose a difficulty.");
  state.floor = 1;
  state.descent = newDescent(state, mode);
  state.mine = makeMine(state);
  state.returnTile = null;
  ensureEarlyGear(state);
  return enterMine(state);
}
function enterMine(state, useReturn = false) {
  state.haul = null;
  outing(state);
  const dest = (useReturn && state.returnTile) || state.mine.entry;
  state.area = "mine";
  Object.assign(state.hero, dest);
  state.returnTile = null;
  return result(true, "Mine · Floor " + state.floor, [
    { type: "portal", ...point(state.hero) },
  ]);
}
export function portal(state) {
  if (state.area === "town") {
    if (!state.returnTile) return result(false, "Walk to the mine entrance.");
    return enterMine(state, true);
  }
  if (visibleEnemies(state).length)
    return result(false, "Clear nearby enemies before opening a portal.");
  closeOuting(state);
  state.returnTile = point(state.hero);
  state.area = "town";
  Object.assign(state.hero, townStart);
  return result(true, "The portal holds your place in the mine.", [
    { type: "haul" },
    { type: "portal", ...townStart },
  ]);
}
function useStairs(state, down) {
  const descent = state.descent;
  const next = state.floor + (down ? 1 : -1);
  if (
    next < descent.firstFloor ||
    next >= descent.firstFloor + mineProgress(state).totalFloors
  ) {
    closeOuting(state);
    state.area = "town";
    state.returnTile = null;
    Object.assign(state.hero, townStart);
    if (down) {
      state.floor = 1;
      state.descent = newDescent(state, descent.difficulty ?? "normal");
      state.mine = makeMine(state);
      ensureEarlyGear(state);
      return result(
        true,
        "Mines cleared. You return to town with your haul. The next descent begins on a fresh floor.",
        [{type: "haul"}],
      );
    }
    return result(true, "You climb the mine stairs to town.", [{type: "haul"}]);
  }
  descent.visited[state.floor] = state.mine;
  state.floor = next;
  outing(state).floor = Math.max(outing(state).floor, next);
  state.deepest = Math.max(state.deepest, next);
  state.mine = descent.visited[next] || makeMine(state);
  delete descent.visited[next];
  ensureEarlyGear(state);
  Object.assign(state.hero, down ? state.mine.entry : state.mine.exit);
  return result(true, "Mine · Floor " + next, [
    { type: "portal", ...point(state.hero) },
  ]);
}

export function useCurrentStairs(state) {
  const tile = at(mapOf(state), state.hero.x, state.hero.y);
  if (state.area !== "mine" || (tile !== "<" && tile !== ">"))
    return result(false, "There are no stairs here.");
  state.turn++;
  return useStairs(state, tile === ">");
}

function resolveMineTile(state, x, y, approach, events) {
  const trap = state.mine.traps?.find((t) => !t.spent && t.x === x && t.y === y);
  if (trap) {
    trap.spent = true;
    const amount = Math.max(
      1,
      4 + Math.floor((state.floor - 1) / 2) - protection(state.weapon) - protection(state.torso),
    );
    state.hero.hp = Math.max(0, state.hero.hp - amount);
    events.push({ type: "trap", kind: trap.kind, target: "hero", amount, x, y });
    return trapName(state) + " triggered. Lost " + amount + " health.";
  }
  const cache = state.mine.caches?.find((c) => !c.claimed && c.x === x && c.y === y);
  if (cache) {
    cache.claimed = true;
    if (cache.kind === "tool-rack") {
      const id = "rack-" + state.turn;
      const item = rollGear(state, id, "weapon", (n) => roll(state, n));
      // Lay the weapon in the approach tile so the hero cannot obscure its marker.
      state.mine.drops.unshift({ ...approach, id, item, earned: true });
      events.push({ type: "drop", ...approach, id, kind: dropFigure(item) });
      return "Found " + item.name + " on the tool rack. Tap the weapon to compare.";
    }
    if (cache.kind === "salvage") {
      const haul = 2 + roll(state, 2);
      bankOrdinary(state, haul);
      return "Recovered " + haul + " pieces of salvage to sell at the blacksmith.";
    }
    const strongbox = cache.kind === "strongbox";
    const gold = (6 + 2 * state.floor) * (strongbox ? 2 : 1);
    state.gold += gold;
    outing(state).gold += gold;
    events.push({ type: "cache", gold, x, y });
    return (strongbox ? "Unlocked the strongbox. " : "Opened the cache. ") + "Found " + gold + " gold.";
  }
  return "";
}

export function step(state, x, y) {
  const map = mapOf(state),
    hero = state.hero;
  if (!clearStep(map, hero, x, y, true))
    return result(false, "Choose a reachable tile.");
  if (
    state.area === "mine" &&
    state.mine.enemies.some((e) => e.x === x && e.y === y)
  )
    return result(false, "Tap the enemy to attack.");
  if (state.area === "mine") {
    const box = state.mine.caches?.find((c) => c.kind === "strongbox" && !c.claimed && c.x === x && c.y === y);
    if (box && state.mine.enemies.some((enemy) => enemy.id === box.guardId))
      return result(false, "The kobold guard has the strongbox key.");
    discoverTraps(state);
  }
  if (state.area === "mine" && at(map, x, y) === "+") {
    const updated = map.slice();
    updated[y] = map[y].slice(0, x) + "/" + map[y].slice(x + 1);
    state.mine.map = updated;
    state.turn++;
    const events = [{ type: "door", x, y }];
    const notice = discoverTraps(state) ? " " + trapName(state) + " ahead." : "";
    const death = enemyTurn(state, events);
    return result(true, death || "Door opened." + notice, events);
  }
  const approach = point(hero);
  const events = [
    { type: "move", target: "hero", fromX: approach.x, fromY: approach.y, x, y },
  ];
  Object.assign(hero, { x, y });
  state.turn++;
  const tile = at(map, x, y);
  if (state.area === "town") {
    if (tile === "E") return result(true, "Choose your descent.", events, true, "entrance");
    if (tile === "F")
      return result(
        true,
        "The blacksmith sets down his hammer.",
        events,
        true,
        "forge",
      );
    if (tile === "I") {
      hero.hp = hero.maxHp;
      hero.mp = hero.maxMp;
      return result(
        true,
        "Rested at the Stag. Health and magic restored.",
        events,
        true,
        "inn",
      );
    }
    return result(true, "", events, false);
  }
  if (tile === ">" || tile === "<") return useStairs(state, tile === ">");
  const feature = resolveMineTile(state, x, y, approach, events);
  if (hero.hp === 0)
    return result(true, feature + " " + returnAfterDeath(state, events), events);
  const discovered = discoverTraps(state);
  const spotted = visibleEnemies(state);
  const notice = [
    feature,
    discovered ? trapName(state) + " ahead." : "",
    spotted.length ? spotted[0].name + " in sight." : "",
  ].filter(Boolean).join(" ");
  const death = enemyTurn(state, events);
  return result(true, death || notice, events, Boolean(death || notice));
}

function spoils(state, enemy, events) {
  state.kills++;
  bankOrdinary(state, 1 + roll(state, 2));
  const first = state.kills === 1;
  const milestone = state.kills % 5 === 0;
  if (!first && !milestone && roll(state, 3) !== 0) return;

  const id = "loot-" + state.kills;
  let item;
  if (first) {
    item = copperKit(id);
  } else {
    const weaponDrop = milestone ? state.kills % 10 === 5 : roll(state, 2) === 1;
    const slot = weaponDrop ? "weapon" : "torso";
    item = rollGear(state, id, slot, (n) => roll(state, n), milestone);
  }
  const wearing = equippedItem(state, item);
  const newStyle = wearing.style !== item.style &&
    !state.pack.some((stored) => stored.style === item.style) &&
    !state.mine.drops.some((drop) => drop.item.style === item.style);
  if (first || milestone || newStyle || markers(state, item).length) {
    state.mine.drops.unshift({ ...point(enemy), id, item, earned: true });
    events.push({ type: "drop", ...point(enemy), id, kind: dropFigure(item) });
  } else bankOrdinary(state, 1);
}
function strike(state, enemy, amount, events, from, kind) {
  enemy.hp = Math.max(0, enemy.hp - amount);
  events.push({
    type: "hit",
    target: enemy.id,
    kind,
    amount,
    ...point(enemy),
    fromX: from.x,
    fromY: from.y,
  });
  if (enemy.hp === 0) {
    state.mine.enemies = state.mine.enemies.filter((e) => e !== enemy);
    events.push({
      type: "kill",
      target: enemy.id,
      ...point(enemy),
      kind: enemy.kind,
    });
    spoils(state, enemy, events);
  }
}
export function attack(state, id) {
  const enemy = visibleEnemies(state).find((e) => e.id === id);
  if (!enemy || !clearStep(state.mine.map, state.hero, enemy.x, enemy.y))
    return result(false, "Move next to your target.");
  const events = [];
  state.turn++;
  strike(state, enemy, damage(state.weapon), events, state.hero, "weapon");
  if (state.weapon.effect === "Chain Lightning") {
    const second = visibleEnemies(state).find(
      (e) => e !== enemy && distance(e, enemy) <= 3,
    );
    if (second)
      strike(
        state,
        second,
        Math.max(1, Math.ceil(damage(state.weapon) / 2)),
        events,
        enemy,
        "lightning",
      );
  }
  const death = enemyTurn(state, events);
  return result(
    true,
    death || (enemy.hp ? enemy.name + " struck." : enemy.name + " slain."),
    events,
  );
}
export function heal(state) {
  if (state.hero.hp >= state.hero.maxHp)
    return result(false, "Health is full.");
  if (state.hero.mp < 2)
    return result(false, "Rest at the Stag to restore magic.");
  const amount = Math.min(8, state.hero.maxHp - state.hero.hp);
  state.hero.mp -= 2;
  state.hero.hp += amount;
  state.turn++;
  const events = [
    { type: "heal", target: "hero", amount, ...point(state.hero) },
  ];
  const death = state.area === "mine" ? enemyTurn(state, events) : "";
  return result(
    true,
    death || "Heal Minor Wounds restores " + amount + " health.",
    events,
  );
}

function claimDrop(state, id, equip) {
  const drop =
    state.area === "mine" && state.mine.drops.find((d) => d.id === id);
  if (!drop || !visibleAt(state, drop.x, drop.y))
    return result(false, "The item is out of sight.");
  state.mine.drops = state.mine.drops.filter((d) => d !== drop);
  outing(state).itemIds.push(drop.item.id);
  if (equip) {
    state.pack.push(equippedItem(state, drop.item));
    state[equipmentSlot(drop.item)] = drop.item;
  } else state.pack.push(drop.item);
  return result(true, (equip ? "Equipped " : "Packed ") + drop.item.name + ".");
}
export const equipDrop = (state, id) => claimDrop(state, id, true);
export const takeDrop = (state, id) => claimDrop(state, id, false);
export function equipStored(state, id) {
  const index = state.pack.findIndex((i) => i.id === id);
  if (index < 0) return result(false, "Item unavailable.");
  const item = state.pack[index];
  state.pack[index] = equippedItem(state, item);
  state[equipmentSlot(item)] = item;
  return result(true, "Equipped " + item.name + ".");
}
export function sellOrdinary(state, reserve = 0) {
  if (state.area !== "town" || !Number.isSafeInteger(reserve) || reserve < 0)
    return result(false, "Choose a valid haul to sell in town.");
  const count = Math.max(0, state.ordinary - reserve);
  if (!count) return result(false, "No ordinary gear available to sell.");
  const gold = count * 6;
  state.ordinary -= count;
  state.gold += gold;
  return result(true, "Sold " + count + " ordinary gear for " + gold + " gold.");
}
export function forge(state) {
  return workGear(state, "weapon", "temper");
}
