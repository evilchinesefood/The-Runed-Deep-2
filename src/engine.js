import { bellGuide, bellRoomRoles, carveBellRoute } from "./bell-route.js";

const STEPS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];
const SLOTS = ["weapon", "offhand", "armor", "charm"];
const RARITIES = ["common", "magic", "rare", "legendary"];
export const REROLL_COST = 4;
export const BROKEN_LIFT_ID = "broken-lift";
export const TRAPPED_BELL_ID = "trapped-bell";
export const EXPEDITION_NAMES = {
  [BROKEN_LIFT_ID]: "The Broken Lift",
  [TRAPPED_BELL_ID]: "The Trapped Bell",
};
const EXPEDITIONS = new Map([
  [
    BROKEN_LIFT_ID,
    {
      generate(state) {
        carveMine(state.run);
        seedRooms(state);
      },
      opening: "Entered the lower workings. Find and engage both winches.",
    },
  ],
  [
    TRAPPED_BELL_ID,
    {
      generate(state) {
        carveBellRoute(state.run, (min, max) => integer(state.run, min, max));
        seedBellRooms(state);
      },
      opening:
        "A muffled bell sounds through the shoring. Follow the swaying chains.",
    },
  ],
]);

function freshProgress() {
  return {
    discovered: true,
    unlockedTier: 1,
    highestClearedTier: 0,
    clears: 0,
  };
}
export function getExpeditionProgress(state, id = BROKEN_LIFT_ID) {
  return state.expeditions && Object.hasOwn(state.expeditions, id)
    ? state.expeditions[id]
    : null;
}
// The original HUD and save format expose these three values at the top level.
// Keep them as views of the lift's record so another destination cannot change them.
function bindLiftProgress(state) {
  if (!state.expeditions) {
    state.expeditions = {
      [BROKEN_LIFT_ID]: {
        discovered: true,
        unlockedTier: state.unlockedTier,
        highestClearedTier: state.highestClearedTier,
        clears: state.clears,
      },
    };
  }
  // Existing camps and in-progress lifts gain an independent Tier I bell record.
  state.expeditions[TRAPPED_BELL_ID] ??= freshProgress();
  if (!Object.getOwnPropertyDescriptor(state, "unlockedTier")?.get) {
    for (const field of ["unlockedTier", "highestClearedTier", "clears"]) {
      Object.defineProperty(state, field, {
        enumerable: true,
        configurable: true,
        get() {
          return this.expeditions[BROKEN_LIFT_ID][field];
        },
        set(value) {
          this.expeditions[BROKEN_LIFT_ID][field] = value;
        },
      });
    }
  }
  if (state.run && state.run.expeditionId === undefined)
    state.run.expeditionId = BROKEN_LIFT_ID;
  return state;
}
export const RUNES = [
  {
    id: "frost",
    name: "Rime",
    description:
      "Deal frost damage. Each enemy loses its next response the first time you freeze it.",
  },
  {
    id: "ember",
    name: "Ember",
    description:
      "Deal fire damage. Your direct hits burn for 25% extra damage.",
  },
  {
    id: "storm",
    name: "Storm",
    description:
      "Deal lightning damage. Arc to a nearby second enemy for half a hit.",
  },
];

const AFFIXES = {
  attack: "Might",
  armor: "Guard",
  maxHp: "Vitality",
  crit: "Keen Edge",
};
const BASES = [
  { name: "Graven Axe", slot: "weapon", family: "axe" },
  { name: "Deep-Iron Sword", slot: "weapon", family: "sword" },
  { name: "Rivet Maul", slot: "weapon", family: "hammer" },
  { name: "Watch Lantern", slot: "offhand", family: "lantern" },
  { name: "Ironbound Shield", slot: "offhand", family: "shield" },
  { name: "Waxed Delver Coat", slot: "armor", family: "coat" },
  { name: "Burial Mail", slot: "armor", family: "mail" },
  { name: "Oath Ring", slot: "charm", family: "ring" },
];
const RELICS = [
  { name: "Rimewake", slot: "weapon", family: "axe", signature: "rimewake" },
  {
    name: "Lantern of Echoes",
    slot: "offhand",
    family: "lantern",
    signature: "echo",
  },
  {
    name: "Stormglass Coil",
    slot: "charm",
    family: "ring",
    signature: "stormglass",
  },
];
const CLAPPER = {
  name: "Cracked Clapper",
  slot: "weapon",
  family: "hammer",
  signature: "clapper",
};
const SIGNATURES = {
  clapper:
    "Every hammer hit sends a shockwave from its target, dealing 70% of the hit to other enemies within two tiles.",
  rimewake:
    "Your weapon always strikes with frost, even with a second rune socketed.",
  echo: "Your weapon skill strikes twice, including its rune and relic effects.",
  stormglass:
    "Each direct frost strike calls lightning for triple attack against its target and adjacent enemies.",
};
const SKILLS = {
  sword: {
    id: "thrust",
    name: "Iron Thrust",
    description: "Drive your blade through two tiles in a line.",
    range: 2,
    cooldown: 3,
  },
  axe: {
    id: "cleave",
    name: "Rune Cleave",
    description: "Sweep the three adjacent tiles in front of you.",
    range: 1,
    cooldown: 3,
  },
  hammer: {
    id: "quake",
    name: "Fault Breaker",
    description:
      "Strike every tile surrounding you with a ground-shaking blow.",
    range: 1,
    cooldown: 4,
  },
};
const TIER_HEALTH = [1, 1.65, 2.5, 3.65, 5.15];
const TIER_DAMAGE = [1, 1.65, 2.4, 3.4, 4.7];
const ENEMY_KINDS = {
  draugr: { name: "Oathless Miner", hp: 15, damage: 5, xp: 5 },
  archer: { name: "Hollow Archer", hp: 12, damage: 7, xp: 6 },
  keeper: { name: "The Bell Keeper", hp: 82, damage: 13, xp: 24 },
  warden: { name: "The Chain Warden", hp: 76, damage: 12, xp: 22 },
};
const clockwise = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
];
const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const same = (a, b) => a.x === b.x && a.y === b.y;
const position = ({ x, y }) => ({ x, y });
const key = ({ x, y }) => x + "," + y;
const isFloor = (run, x, y) => run.tiles[y]?.[x] === ".";

function random(run) {
  run.rng = (Math.imul(run.rng, 1664525) + 1013904223) >>> 0;
  return run.rng / 4294967296;
}
function integer(run, min, max) {
  return min + Math.floor(random(run) * (max - min + 1));
}
function choose(run, values) {
  return values[integer(run, 0, values.length - 1)];
}
function log(state, message) {
  state.log.push(message);
  if (state.log.length > 45) state.log.shift();
}
function item(state, base, rarity, power, affix = null) {
  return {
    id: "gear-" + state.nextId++,
    name: base.name,
    slot: base.slot,
    family: base.family,
    signature: base.signature || null,
    rune: null,
    rarity,
    power,
    affix,
  };
}
export function newGame() {
  const state = {
    version: 1,
    mode: "camp",
    expeditions: { [BROKEN_LIFT_ID]: freshProgress() },
    level: 1,
    xp: 0,
    salvage: 0,
    nextId: 1,
    forgeSeed: 3466187,
    inventory: [],
    equipped: { weapon: null, offhand: null, armor: null, charm: null },
    run: null,
    log: [],
  };
  const sword = item(
    state,
    { name: "Delver’s Sword", slot: "weapon", family: "sword" },
    "common",
    4,
  );
  const coat = item(
    state,
    { name: "Worn Hide Coat", slot: "armor", family: "coat" },
    "common",
    1,
  );
  const lantern = item(
    state,
    { name: "Pit Lantern", slot: "offhand", family: "lantern" },
    "common",
    1,
  );
  state.inventory.push(sword, coat, lantern);
  for (const gear of state.inventory) state.equipped[gear.slot] = gear.id;
  log(state, "The lower lift has gone silent.");
  return bindLiftProgress(state);
}
export const xpNeeded = (level) => 12 + 8 * level;
function worn(state) {
  return state.inventory.filter(
    (gear) => state.equipped[gear.slot] === gear.id,
  );
}
export function getStats(state) {
  const stats = {
    attack: 5 + (state.level - 1) * 2,
    armor: 1,
    maxHp: 50 + (state.level - 1) * 6,
    crit: 5,
  };
  for (const gear of worn(state)) {
    if (gear.slot === "weapon") stats.attack += gear.power;
    if (gear.slot === "armor") stats.armor += gear.power;
    if (gear.slot === "offhand") {
      if (gear.family === "shield") stats.armor += gear.power;
      else stats.attack += gear.power;
    }
    if (gear.slot === "charm") stats.maxHp += gear.power * 2;
    if (gear.affix) stats[gear.affix.stat] += gear.affix.value;
  }
  stats.crit = Math.min(stats.crit, 80);
  return stats;
}
function weapon(state) {
  return state.inventory.find((gear) => gear.id === state.equipped.weapon);
}
export function activeAbility(state) {
  return SKILLS[weapon(state)?.family] || SKILLS.sword;
}
export function describeItem(gear) {
  const suffix =
    gear.slot === "armor" || gear.family === "shield"
      ? "armor"
      : gear.slot === "charm"
        ? "maximum health"
        : "attack";
  const points = gear.slot === "charm" ? gear.power * 2 : gear.power;
  const parts = ["+" + points + " " + suffix + "."];
  if (gear.affix) {
    const names = {
      attack: "attack",
      armor: "armor",
      maxHp: "maximum health",
      crit: "% critical chance",
    };
    parts.push(
      "+" +
        gear.affix.value +
        (gear.affix.stat === "crit" ? "" : " ") +
        names[gear.affix.stat] +
        ".",
    );
  }
  if (gear.signature) parts.push(SIGNATURES[gear.signature]);
  if (gear.slot === "weapon")
    parts.push("Grants " + SKILLS[gear.family].name + ".");
  if (gear.rune)
    parts.push(RUNES.find((rune) => rune.id === gear.rune).description);
  return parts.join(" ");
}
function rollAffix(run, tier, rarity, except = null) {
  const stat = choose(
    run,
    Object.keys(AFFIXES).filter((candidate) => candidate !== except),
  );
  const magnitude =
    integer(run, 1, 2 + tier) + Math.max(0, RARITIES.indexOf(rarity) - 1);
  return {
    stat,
    label: AFFIXES[stat],
    value: magnitude * (stat === "maxHp" ? 4 : stat === "crit" ? 2 : 1),
  };
}
function makeDrop(state, source) {
  const run = state.run;
  const tier = run.tier;
  const roll = random(run);
  const premium = source === "boss" || source === "elite";
  const legendaryChance =
    source === "boss"
      ? 0.5 + tier * 0.08
      : source === "elite"
        ? 0.08 + tier * 0.045
        : 0.01 + tier * 0.012;
  let rarity = "magic";
  let base;
  if (source === "first") base = BASES[0];
  else if (
    source === "boss" &&
    run.expeditionId === TRAPPED_BELL_ID &&
    roll < 0.24 + (tier - 1) * 0.055
  ) {
    base = CLAPPER;
    rarity = "legendary";
  } else if (roll < legendaryChance) {
    base = choose(run, RELICS);
    rarity = "legendary";
  } else {
    base = choose(run, BASES);
    rarity = premium || roll < 0.3 + tier * 0.075 ? "rare" : "magic";
  }
  const basePower = base.slot === "weapon" ? 5 + tier * 3 : 2 + tier * 2;
  const power =
    basePower + RARITIES.indexOf(rarity) + integer(run, 0, tier + 1);
  const drop = item(state, base, rarity, power, rollAffix(run, tier, rarity));
  drop.tier = tier;
  return drop;
}
function grantDrop(state, source, loc, events) {
  const gear = makeDrop(state, source);
  state.inventory.push(gear);
  state.run.lootCount++;
  log(state, "Found " + gear.name + " • " + gear.rarity + ".");
  events.push({ type: "loot", item: gear, ...position(loc) });
  return gear;
}

function carveChamber(map, room, profile, turn) {
  const { x, y, w, h, cx, cy } = room;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      // Orient the working face independently of the tunnel that reaches it.
      const a = turn & 1 ? j : i,
        b = turn & 1 ? i : j;
      const wide = turn & 1 ? h : w,
        deep = turn & 1 ? w : h;
      const u = turn & 2 ? wide - 1 - a : a;
      const v = turn & 2 ? deep - 1 - b : b;
      const side = Math.min(u, wide - 1 - u);
      const corner = side + Math.min(v, deep - 1 - v);
      let rock = false;
      if (profile === 0) rock = corner < (wide >= 6 ? 2 : 1); // faceted ore pocket
      if (profile === 1)
        rock = u < Math.ceil(wide / 3) && v < Math.ceil(deep / 2); // dogleg
      if (profile === 2)
        rock = v < Math.ceil(deep / 2) && side < Math.floor(wide / 3); // T gallery
      if (profile === 3) rock = u + v < 3 || wide - 1 - u + (deep - 1 - v) < 2; // diagonal stope
      // A square loading floor is the fifth profile. Keep each central work area
      // big enough for a pair of miners, the supply cache or the Warden's spawn.
      if (!rock || (Math.abs(x + i - cx) <= 1 && Math.abs(y + j - cy) <= 1))
        map[y + j][x + i] = ".";
    }
  }
}

function carveMine(run) {
  const cellWidth = 11,
    cellHeight = 10,
    columns = 3,
    rows = 3;
  const map = Array.from({ length: rows * cellHeight + 2 }, () =>
    Array(columns * cellWidth + 2).fill("#"),
  );
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const w = integer(run, 5, 8),
        h = integer(run, 5, 7);
      const x = 1 + col * cellWidth + integer(run, 0, cellWidth - w - 1);
      const y = 1 + row * cellHeight + integer(run, 0, cellHeight - h - 1);
      const room = {
        x,
        y,
        w,
        h,
        cx: x + Math.floor(w / 2),
        cy: y + Math.floor(h / 2),
      };
      run.rooms.push(room);
      const profile = (run.seed + col + row * columns) % 5;
      carveChamber(map, room, profile, integer(run, 0, 3));
    }
  }
  const edges = [];
  for (let i = 0; i < run.rooms.length; i++) {
    if (i % columns < columns - 1) edges.push([i, i + 1]);
    if (i < columns * (rows - 1)) edges.push([i, i + columns]);
  }
  for (let n = edges.length - 1; n > 0; n--) {
    const j = integer(run, 0, n);
    [edges[n], edges[j]] = [edges[j], edges[n]];
  }
  const cluster = run.rooms.map((_, i) => i);
  for (const [a, b] of edges) {
    const groupA = cluster[a],
      groupB = cluster[b];
    if (groupA === groupB && random(run) > 0.32) continue;
    if (groupA !== groupB) {
      for (let n = 0; n < cluster.length; n++)
        if (cluster[n] === groupB) cluster[n] = groupA;
    }
    const start = run.rooms[a],
      end = run.rooms[b];
    let x = start.cx,
      y = start.cy;
    const carveX = () => {
      while (x !== end.cx) {
        x += Math.sign(end.cx - x);
        map[y][x] = ".";
      }
    };
    const carveY = () => {
      while (y !== end.cy) {
        y += Math.sign(end.cy - y);
        map[y][x] = ".";
      }
    };
    if (random(run) < 0.5) {
      carveX();
      carveY();
    } else {
      carveY();
      carveX();
    }
  }
  run.tiles = map.map((row) => row.join(""));
}
function makeEnemy(run, kind, x, y, elite = false) {
  const info = ENEMY_KINDS[kind];
  const mult = elite ? 1.5 : 1;
  const maxHp = Math.round(
    (info.hp + integer(run, 0, 3)) * TIER_HEALTH[run.tier - 1] * mult,
  );
  return {
    id: "foe-" + run.nextEnemy++,
    kind,
    name: (elite ? "Elite " : "") + info.name,
    x,
    y,
    hp: maxHp,
    maxHp,
    elite,
    damage: Math.round(info.damage * TIER_DAMAGE[run.tier - 1] * mult),
    intent: null,
    alert: false,
    frostSpent: false,
    frozen: false,
    facing: { dx: 0, dy: 1 },
  };
}
function seedRooms(state) {
  const run = state.run;
  const start = choose(run, [1, 3, 5, 7]);
  const origin = run.rooms[start];
  run.player = {
    x: origin.cx,
    y: origin.cy,
    hp: getStats(state).maxHp,
    facing: { dx: 0, dy: 1 },
  };
  run.spawn = position(run.player);
  const other = run.rooms.map((_, i) => i).filter((i) => i !== start);
  for (let n = other.length - 1; n > 0; n--) {
    const j = integer(run, 0, n);
    [other[n], other[j]] = [other[j], other[n]];
  }
  const liftRoom = other.reduce((best, i) => {
    const dist = (idx) =>
      Math.abs(run.rooms[idx].cx - origin.cx) +
      Math.abs(run.rooms[idx].cy - origin.cy);
    return dist(i) > dist(best) ? i : best;
  });
  const winches = other.filter((i) => i !== liftRoom).slice(0, 2);
  function device(id, kind, x, y) {
    run.devices.push({ id, kind, x, y, active: false });
  }
  device("supply-cache", "chest", origin.cx + 1, origin.cy);
  device(
    "counterweight-a",
    "winch",
    run.rooms[winches[0]].cx,
    run.rooms[winches[0]].cy,
  );
  device(
    "counterweight-b",
    "winch",
    run.rooms[winches[1]].cx,
    run.rooms[winches[1]].cy,
  );
  device("lower-lift", "lift", run.rooms[liftRoom].cx, run.rooms[liftRoom].cy);
  const stashRoom =
    run.rooms[other.find((i) => i !== liftRoom && !winches.includes(i))];
  device("buried-cache", "chest", stashRoom.cx, stashRoom.cy);
  for (const [index, n] of other.entries()) {
    const room = run.rooms[n];
    const num = integer(run, 1, 2);
    for (let k = 0; k < num; k++) {
      const x = room.cx + (k === 0 ? -1 : 1),
        y = room.cy + (k === 0 ? 1 : -1);
      const kind =
        (index % 3 === 2 && k === 0) || (k === 1 && random(run) < 0.4)
          ? "archer"
          : "draugr";
      const elite = random(run) < 0.015 + (run.tier - 1) * 0.065;
      run.enemies.push(makeEnemy(run, kind, x, y, elite));
    }
  }
}
function seedBellRooms(state) {
  const run = state.run;
  const entry = run.rooms.find((r) => r.role === "entry");
  const bell = run.rooms.find((r) => r.role === "belfry");
  const stash = run.rooms.find((r) => r.role === "vestry");
  run.player = {
    x: entry.cx,
    y: entry.cy,
    hp: getStats(state).maxHp,
    facing: { dx: 0, dy: 1 },
  };
  run.spawn = position(run.player);
  run.devices = [
    {
      id: "supply-cache",
      kind: "chest",
      x: entry.cx + 1,
      y: entry.cy,
      active: false,
    },
    {
      id: "buried-cache",
      kind: "chest",
      x: stash.cx,
      y: stash.cy,
      active: false,
    },
    { id: "trapped-bell", kind: "bell", x: bell.cx, y: bell.cy, active: false },
  ];
  for (const room of run.rooms) {
    if (room === entry) continue;
    const count = room === bell ? 1 : integer(run, 1, 2);
    const side = integer(run, 0, 1) ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const x = room.cx + (i === 0 ? side : -side);
      const y = room.cy + (i === 0 ? -1 : 1);
      const kind =
        (room.role === "foundry" && i === 0) || random(run) < 0.28
          ? "archer"
          : "draugr";
      run.enemies.push(
        makeEnemy(
          run,
          kind,
          x,
          y,
          random(run) < 0.015 + (run.tier - 1) * 0.065,
        ),
      );
    }
  }
}
function bellToll(run) {
  const step = bellGuide(run)(run.player.x, run.player.y);
  return { type: "toll", ...position(run.player), ...step };
}
export function startRun(
  state,
  tier = 1,
  seed = Math.floor(Math.random() * 4294967296),
  expeditionId = BROKEN_LIFT_ID,
) {
  if (state.mode !== "camp") return [];
  bindLiftProgress(state);
  const definition = EXPEDITIONS.get(expeditionId);
  const progress = getExpeditionProgress(state, expeditionId);
  if (
    !definition ||
    !progress?.discovered ||
    !Number.isInteger(tier) ||
    tier < 1 ||
    tier > progress.unlockedTier ||
    tier > 5
  )
    return [];
  state.run = {
    expeditionId,
    tier,
    seed: seed >>> 0,
    rng: seed >>> 0,
    turn: 0,
    tiles: [],
    rooms: [],
    explored: [],
    player: null,
    enemies: [],
    devices: [],
    potions: 3,
    cooldown: 0,
    kills: 0,
    lootCount: 0,
    nextEnemy: 1,
  };
  state.mode = "run";
  definition.generate(state);
  reveal(state.run);
  log(state, definition.opening);
  const events = [{ type: "start", tier }];
  if (expeditionId === TRAPPED_BELL_ID) events.push(bellToll(state.run));
  return events;
}
function canStep(run, from, to) {
  if (!isFloor(run, to.x, to.y) || distance(from, to) !== 1) return false;
  return (
    from.x === to.x ||
    from.y === to.y ||
    isFloor(run, from.x, to.y) ||
    isFloor(run, to.x, from.y)
  );
}
function shortest(run, origin, target, blocked) {
  if (!isFloor(run, target.x, target.y) || same(origin, target)) return [];
  const queue = [origin],
    prev = new Map([[key(origin), null]]);
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    const neighbors = STEPS.map(([dx, dy]) => ({
      x: here.x + dx,
      y: here.y + dy,
    }));
    neighbors.sort((a, b) => distance(a, target) - distance(b, target));
    for (const next of neighbors) {
      const idx = key(next);
      if (
        prev.has(idx) ||
        !canStep(run, here, next) ||
        (blocked.has(idx) && !same(next, target))
      )
        continue;
      prev.set(idx, here);
      if (same(next, target)) {
        const route = [];
        for (let p = next; !same(p, origin); p = prev.get(key(p)))
          route.push(position(p));
        return route.reverse();
      }
      queue.push(next);
    }
  }
  return [];
}
export function pathTo(state, x, y) {
  const run = state.run;
  if (!run || !Number.isInteger(x) || !Number.isInteger(y)) return [];
  return shortest(run, run.player, { x, y }, new Set(run.enemies.map(key)));
}
function lineOfSight(run, a, b) {
  let { x, y } = a;
  const dx = Math.abs(b.x - x),
    dy = -Math.abs(b.y - y);
  const sx = Math.sign(b.x - x),
    sy = Math.sign(b.y - y);
  let error = dx + dy;
  while (x !== b.x || y !== b.y) {
    const twice = error * 2,
      last = { x, y };
    if (twice >= dy) {
      error += dy;
      x += sx;
    }
    if (twice <= dx) {
      error += dx;
      y += sy;
    }
    if (!canStep(run, last, { x, y })) return false;
  }
  return true;
}
export function skillTiles(state, x, y) {
  const run = state.run;
  if (!run || !Number.isInteger(x) || !Number.isInteger(y)) return [];
  const p = run.player,
    dx = Math.sign(x - p.x),
    dy = Math.sign(y - p.y);
  const skill = activeAbility(state);
  if (!dx && !dy && skill.id !== "quake") return [];
  if (!isFloor(run, x, y) || distance(p, { x, y }) > skill.range) return [];
  let tiles;
  if (skill.id === "quake")
    tiles = clockwise.map(([a, b]) => ({ x: p.x + a, y: p.y + b }));
  else if (skill.id === "thrust")
    tiles = [1, 2].map((n) => ({ x: p.x + dx * n, y: p.y + dy * n }));
  else {
    const i = clockwise.findIndex(([a, b]) => a === dx && b === dy);
    tiles = [-1, 0, 1]
      .map((n) => clockwise[(i + n + 8) % 8])
      .map(([a, b]) => ({ x: p.x + a, y: p.y + b }));
  }
  const footprint = tiles.filter(
    (tile) => isFloor(run, tile.x, tile.y) && lineOfSight(run, p, tile),
  );
  const aimingAtSelf = skill.id === "quake" && !dx && !dy;
  return aimingAtSelf || footprint.some((tile) => tile.x === x && tile.y === y)
    ? footprint
    : [];
}
export function getObjective(state) {
  if (state.mode === "camp" || !state.run)
    return {
      title: "Wake the Lower Lift",
      detail: "Find two winches and raise the ancient lift.",
      current: 0,
      total: 2,
    };
  if (state.mode === "victory" && state.run.expeditionId === TRAPPED_BELL_ID)
    return {
      title: "The bell is silent",
      detail: "The Keeper has fallen. Your equipment and clear are saved.",
      current: 1,
      total: 1,
    };
  if (state.mode === "victory")
    return {
      title: "The lift is yours",
      detail: "The Warden has fallen. Your equipment and clear are saved.",
      current: 1,
      total: 1,
    };
  if (state.mode === "defeat")
    return {
      title: "Return to camp",
      detail: "Your discoveries and equipment came home with you.",
      current: 0,
      total: 1,
    };
  if (state.run.expeditionId === TRAPPED_BELL_ID) {
    if (state.run.devices.find((d) => d.kind === "bell").active)
      return {
        title: "Slay the Bell Keeper",
        detail: "Step off the marked ring before the clapper falls.",
        current: 0,
        total: 1,
      };
    return {
      title: "Find the trapped bell",
      detail: "Follow the swaying chains to the belfry and ring the bell.",
      current: 0,
      total: 1,
    };
  }
  const winches = state.run.devices.filter(
    (d) => d.kind === "winch" && d.active,
  ).length;
  if (winches < 2)
    return {
      title: "Engage the winches",
      detail: "Find both chain winches and engage them.",
      current: winches,
      total: 2,
    };
  if (!state.run.devices.find((d) => d.kind === "lift").active)
    return {
      title: "Raise the lower lift",
      detail: "Find the lift platform and start the machinery.",
      current: 0,
      total: 1,
    };
  return {
    title: "Slay the Chain Warden",
    detail: "Leave the marked tiles before its chain falls.",
    current: 0,
    total: 1,
  };
}

function reveal(run) {
  const p = run.player;
  const discovered = new Set(run.explored);
  for (
    let y = Math.max(0, p.y - 6);
    y < Math.min(run.tiles.length, p.y + 7);
    y++
  ) {
    for (
      let x = Math.max(0, p.x - 6);
      x < Math.min(run.tiles[0].length, p.x + 7);
      x++
    ) {
      if (
        discovered.has(x + "," + y) ||
        !isFloor(run, x, y) ||
        !lineOfSight(run, p, { x, y })
      )
        continue;
      discovered.add(x + "," + y);
      for (const [dx, dy] of STEPS) {
        if (run.tiles[y + dy]?.[x + dx] === "#")
          discovered.add(x + dx + "," + (y + dy));
      }
    }
  }
  run.explored = Array.from(discovered);
}
function addXP(state, amount, events) {
  state.xp += amount;
  while (state.xp >= xpNeeded(state.level)) {
    state.xp -= xpNeeded(state.level);
    state.level++;
    const p = state.run.player;
    p.hp = Math.min(getStats(state).maxHp, p.hp + 8);
    log(
      state,
      "Level " + state.level + " reached. +2 attack, +6 maximum health.",
    );
    events.push({ type: "level", level: state.level, ...position(p) });
  }
}
function defeatEnemy(state, enemy, events) {
  const run = state.run;
  run.enemies = run.enemies.filter((other) => other.id !== enemy.id);
  run.kills++;
  events.push({ type: "kill", targetId: enemy.id, ...position(enemy) });
  addXP(
    state,
    ENEMY_KINDS[enemy.kind].xp * run.tier * (enemy.elite ? 2 : 1),
    events,
  );
  if (enemy.kind === "warden" || enemy.kind === "keeper") {
    const progress = getExpeditionProgress(state, run.expeditionId);
    progress.clears++;
    progress.highestClearedTier = Math.max(
      progress.highestClearedTier,
      run.tier,
    );
    progress.unlockedTier = Math.max(
      progress.unlockedTier,
      Math.min(5, run.tier + 1),
    );
    state.salvage += 4 + run.tier * 2;
    run.bossLootId = grantDrop(state, "boss", enemy, events).id;
    state.mode = "victory";
    log(
      state,
      enemy.kind === "keeper"
        ? "The Keeper falls. The trapped bell goes quiet."
        : "The Chain Warden falls. The lift is yours.",
    );
    events.push({ type: "victory", tier: run.tier, ...position(enemy) });
  } else if (enemy.elite || run.lootCount === 0 || random(run) < 0.32) {
    grantDrop(
      state,
      run.lootCount === 0 ? "first" : enemy.elite ? "elite" : "regular",
      enemy,
      events,
    );
  }
}
function strike(
  state,
  enemy,
  damage,
  element,
  events,
  from = state.run.player,
  critical = false,
) {
  if (!enemy || enemy.hp <= 0 || state.mode !== "run") return;
  const amount = Math.max(1, Math.round(damage));
  enemy.hp = Math.max(0, enemy.hp - amount);
  enemy.alert = true;
  events.push({
    type: "hit",
    actorId: "hero",
    targetId: enemy.id,
    ...position(enemy),
    from: position(from),
    amount,
    element,
    critical,
  });
  if (!enemy.hp) defeatEnemy(state, enemy, events);
}
function attack(state, foe, scale, events) {
  const run = state.run,
    stats = getStats(state),
    blade = weapon(state);
  const signatures = new Set(worn(state).map((gear) => gear.signature));
  const cold = blade?.rune === "frost" || signatures.has("rimewake");
  const element = blade?.rune || (cold ? "frost" : "steel");
  const crit = integer(run, 1, 100) <= stats.crit;
  const amount =
    stats.attack *
    scale *
    (crit ? 1.75 : 1) *
    (blade?.rune === "ember" ? 1.25 : 1);
  const victims = run.enemies.filter((enemy) => distance(enemy, foe) <= 1);
  strike(state, foe, amount, element, events, run.player, crit);
  if (blade?.signature === "clapper" && state.mode === "run") {
    const tiles = [];
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const tile = { x: foe.x + dx, y: foe.y + dy };
        if (
          (dx || dy) &&
          isFloor(run, tile.x, tile.y) &&
          lineOfSight(run, foe, tile)
        )
          tiles.push(tile);
      }
    events.push({ type: "shockwave", ...position(foe), tiles });
    for (const victim of run.enemies.filter((e) =>
      tiles.some((t) => same(t, e)),
    ))
      strike(state, victim, amount * 0.7, "bronze", events, foe);
  }
  if (cold && foe.hp > 0 && !foe.frostSpent) {
    foe.frozen = true;
    foe.frostSpent = true;
  }
  if (blade?.rune === "storm") {
    const arc = run.enemies.find(
      (enemy) =>
        enemy.id !== foe.id &&
        distance(enemy, foe) <= 2 &&
        lineOfSight(run, foe, enemy),
    );
    if (arc) strike(state, arc, amount / 2, "storm", events, foe);
  }
  if (cold && signatures.has("stormglass")) {
    for (const victim of victims)
      strike(state, victim, stats.attack * 3, "storm", events, foe);
  }
}
function hurtHero(state, foe, rawDamage, events) {
  const run = state.run,
    p = run.player,
    stats = getStats(state);
  const absorbed = Math.min(stats.armor, rawDamage * 0.65);
  const amount = Math.max(1, Math.round(rawDamage - absorbed));
  p.hp = Math.max(0, p.hp - amount);
  events.push({
    type: "hit",
    actorId: foe.id,
    targetId: "hero",
    ...position(p),
    from: position(foe),
    amount,
    element: "steel",
  });
  if (!p.hp) {
    state.mode = "defeat";
    log(state, "You fell in the mine. Every find remains yours.");
    events.push({ type: "defeat", ...position(p) });
  }
}
function face(actor, target) {
  actor.facing = {
    dx: Math.sign(target.x - actor.x),
    dy: Math.sign(target.y - actor.y),
  };
}
function move(actor, id, destination, events) {
  const from = position(actor);
  face(actor, destination);
  actor.x = destination.x;
  actor.y = destination.y;
  events.push({ type: "move", actorId: id, from, ...position(actor) });
}
function enemiesAct(state, events) {
  const run = state.run,
    p = run.player;
  const occupied = new Set(run.enemies.map(key));
  for (const foe of run.enemies) {
    if (state.mode !== "run") break;
    if (foe.frozen) {
      foe.frozen = false;
      continue;
    }
    const range = distance(p, foe);
    const visible = range <= 7 && lineOfSight(run, foe, p);
    if (!foe.alert && (!visible || range > 5)) continue;
    foe.alert = true;
    if (foe.intent) {
      const intent = foe.intent;
      const hit = intent.tiles.some((tile) => same(tile, p));
      events.push({
        type: "enemyAttack",
        actorId: foe.id,
        kind: intent.kind,
        from: position(foe),
        target: position(
          intent.kind === "toll" ? intent : (intent.tiles[0] ?? foe),
        ),
        tiles: intent.tiles,
        hit,
        hitTile: hit ? position(p) : null,
      });
      if (hit) hurtHero(state, foe, foe.damage, events);
      foe.intent = null;
    } else if (foe.kind === "keeper" && range <= 3 && visible) {
      const radius = Math.round(Math.hypot(p.x - foe.x, p.y - foe.y));
      const tiles = [];
      for (let dy = -radius; dy <= radius; dy++)
        for (let dx = -radius; dx <= radius; dx++) {
          const tile = { x: foe.x + dx, y: foe.y + dy };
          if (
            Math.round(Math.hypot(dx, dy)) === radius &&
            isFloor(run, tile.x, tile.y) &&
            lineOfSight(run, foe, tile)
          )
            tiles.push(tile);
        }
      face(foe, p);
      foe.intent = { kind: "toll", ...position(p), radius, tiles };
      events.push({
        type: "intent",
        actorId: foe.id,
        kind: "toll",
        radius,
        tiles,
      });
    } else if (foe.kind === "warden" && range <= 2 && visible) {
      const tiles = [position(p)];
      const dx = Math.sign(p.x - foe.x),
        dy = Math.sign(p.y - foe.y);
      for (const n of [-1, 1]) {
        const tile = { x: p.x + dy * n, y: p.y - dx * n };
        if (isFloor(run, tile.x, tile.y)) tiles.push(tile);
      }
      face(foe, p);
      foe.intent = { kind: "slam", ...position(p), tiles };
      events.push({ type: "intent", actorId: foe.id, kind: "slam", tiles });
    } else if (foe.kind === "archer" && range <= 5 && visible) {
      face(foe, p);
      foe.intent = { kind: "shot", ...position(p), tiles: [position(p)] };
      events.push({
        type: "intent",
        actorId: foe.id,
        kind: "shot",
        tiles: [position(p)],
      });
    } else if (range === 1 && canStep(run, foe, p)) {
      face(foe, p);
      events.push({
        type: "enemyAttack",
        actorId: foe.id,
        kind: "melee",
        from: position(foe),
        target: position(p),
        hit: true,
      });
      hurtHero(state, foe, foe.damage, events);
    } else {
      const step = shortest(run, foe, p, occupied)[0];
      if (step && !same(step, p) && !occupied.has(key(step))) {
        occupied.delete(key(foe));
        move(foe, foe.id, step, events);
        occupied.add(key(foe));
      }
    }
  }
}
function nearbyDevice(run, target) {
  const candidates = run.devices.filter(
    (device) =>
      !device.active &&
      (same(run.player, device) || canStep(run, run.player, device)),
  );
  if (Number.isInteger(target?.x) && Number.isInteger(target?.y))
    return candidates.find((device) => same(device, target));
  return candidates.sort(
    (a, b) => distance(run.player, a) - distance(run.player, b),
  )[0];
}
function useDevice(state, device, events) {
  const run = state.run;
  if (!device || device.active) return false;
  if (
    device.kind === "lift" &&
    run.devices.some((d) => d.kind === "winch" && !d.active)
  ) {
    log(state, "The lift is locked. Both winches must be engaged.");
    return false;
  }
  if (device.kind === "lift" || device.kind === "bell") {
    const isBell = device.kind === "bell";
    // Across the bell there is room to dodge either side of the first ring.
    const farther = isBell
      ? STEPS.map(([dx, dy]) => ({
          x: device.x + dx * 2,
          y: device.y + dy * 2,
        })).sort((a, b) => distance(b, run.player) - distance(a, run.player))
      : [];
    const sites = [
      ...farther,
      position(device),
      ...STEPS.map(([dx, dy]) => ({ x: device.x + dx, y: device.y + dy })),
    ];
    const spot = sites.find(
      (pos) =>
        isFloor(run, pos.x, pos.y) &&
        !same(pos, run.player) &&
        !run.enemies.some((enemy) => same(enemy, pos)),
    );
    if (!spot) {
      log(
        state,
        isBell
          ? "Clear the bell chamber to ring it."
          : "Clear the lift platform to raise it.",
      );
      return false;
    }
    const boss = makeEnemy(run, isBell ? "keeper" : "warden", spot.x, spot.y);
    boss.alert = true;
    run.enemies.push(boss);
    events.push({ type: "spawn", id: boss.id, ...position(boss) });
    log(
      state,
      isBell
        ? "The bell breaks free. Its Keeper raises the clapper."
        : "The chains tighten. The Chain Warden rises.",
    );
  } else if (device.kind === "winch") {
    const n =
      1 + run.devices.filter((d) => d.kind === "winch" && d.active).length;
    log(
      state,
      n === 1
        ? "First counterweight engaged. One winch remains."
        : "Both counterweights are engaged. Raise the lower lift.",
    );
  } else {
    grantDrop(
      state,
      device.id === "supply-cache" ? "first" : "cache",
      device,
      events,
    );
    state.salvage += 1 + run.tier;
    log(state, "Recovered " + (1 + run.tier) + " salvage.");
  }
  device.active = true;
  events.push({
    type: "device",
    kind: device.kind,
    id: device.id,
    ...position(device),
  });
  return true;
}
function manageGear(state, action, events) {
  const gear = state.inventory.find((item) => item.id === action.id);
  if (!gear || !["camp", "run"].includes(state.mode)) return;
  if (action.type === "equip") {
    if (state.equipped[gear.slot] === gear.id) return;
    state.equipped[gear.slot] = gear.id;
    if (state.run)
      state.run.player.hp = Math.min(
        state.run.player.hp,
        getStats(state).maxHp,
      );
    log(state, "Equipped " + gear.name + ".");
    events.push({ type: "equip", id: gear.id, item: gear });
    return;
  }
  if (state.mode !== "camp") return;
  if (
    action.type === "salvage" &&
    !Object.values(state.equipped).includes(gear.id)
  ) {
    const amount = 2 + RARITIES.indexOf(gear.rarity) * 2;
    state.inventory = state.inventory.filter((other) => gear.id !== other.id);
    state.salvage += amount;
    log(state, "Salvaged " + gear.name + " for " + amount + ".");
    events.push({ type: "salvage", id: gear.id, amount });
  }
  if (
    action.type === "rune" &&
    gear.slot === "weapon" &&
    gear.rune !== action.rune &&
    (action.rune === null || RUNES.some((rune) => rune.id === action.rune))
  ) {
    gear.rune = action.rune;
    log(
      state,
      gear.rune
        ? "Socketed " +
            RUNES.find((r) => r.id === gear.rune).name +
            " in " +
            gear.name +
            "."
        : "Removed the rune from " + gear.name + ".",
    );
    events.push({ type: "rune", id: gear.id, rune: gear.rune });
  }
  if (action.type === "reroll" && gear.affix && state.salvage >= REROLL_COST) {
    const forge = { rng: state.forgeSeed };
    gear.affix = rollAffix(forge, gear.tier || 1, gear.rarity, gear.affix.stat);
    state.forgeSeed = forge.rng;
    state.salvage -= REROLL_COST;
    log(state, "Reforged " + gear.name + " with " + gear.affix.label + ".");
    events.push({ type: "reroll", id: gear.id });
  }
}
export function act(state, action) {
  const events = [];
  if (!action || typeof action.type !== "string") return events;
  bindLiftProgress(state);
  if (action.type === "camp") {
    if (state.mode === "camp") return events;
    state.mode = "camp";
    state.run = null;
    log(state, "Returned to camp.");
    return [{ type: "camp" }];
  }
  if (["equip", "salvage", "rune", "reroll"].includes(action.type)) {
    manageGear(state, action, events);
    return events;
  }
  if (state.mode !== "run" || !state.run) return events;
  const run = state.run,
    p = run.player;
  if (action.type === "move") {
    const { dx, dy } = action;
    if (
      !Number.isInteger(dx) ||
      !Number.isInteger(dy) ||
      Math.max(Math.abs(dx), Math.abs(dy)) !== 1
    )
      return events;
    const to = { x: p.x + dx, y: p.y + dy };
    if (!canStep(run, p, to)) return events;
    const foe = run.enemies.find((enemy) => same(enemy, to));
    if (foe) {
      face(p, foe);
      attack(state, foe, 1, events);
    } else {
      move(p, "hero", to, events);
      reveal(run);
      const device = run.devices.find((d) => !d.active && same(d, p));
      if (device) useDevice(state, device, events);
    }
  } else if (action.type === "interact") {
    if (!useDevice(state, nearbyDevice(run, action), events)) return events;
  } else if (action.type === "potion") {
    const maxHp = getStats(state).maxHp;
    if (!run.potions || p.hp >= maxHp) return events;
    const amount = Math.min(maxHp - p.hp, Math.ceil(maxHp * 0.6));
    run.potions--;
    p.hp += amount;
    events.push({ type: "heal", amount, ...position(p) });
    log(state, "Drank a flask. Restored " + amount + " health.");
  } else if (action.type === "skill") {
    if (run.cooldown > 0) return events;
    const tiles = skillTiles(state, action.x, action.y);
    if (!tiles.length) return events;
    const skill = activeAbility(state);
    p.facing = { dx: Math.sign(action.x - p.x), dy: Math.sign(action.y - p.y) };
    events.push({
      type: "skill",
      id: skill.id,
      x: action.x,
      y: action.y,
      tiles,
    });
    const swings = worn(state).some((gear) => gear.signature === "echo")
      ? 2
      : 1;
    for (let swing = 0; swing < swings && state.mode === "run"; swing++) {
      for (const enemy of run.enemies.filter((foe) =>
        tiles.some((tile) => same(foe, tile)),
      )) {
        if (enemy.hp > 0 && state.mode === "run")
          attack(state, enemy, 1.55, events);
      }
    }
    run.cooldown = skill.cooldown;
  } else if (action.type === "wait") {
    events.push({ type: "wait", ...position(p) });
  } else return events;
  run.turn++;
  if (action.type !== "skill") run.cooldown = Math.max(0, run.cooldown - 1);
  if (state.mode === "run") enemiesAct(state, events);
  if (
    state.mode === "run" &&
    run.expeditionId === TRAPPED_BELL_ID &&
    run.turn % 4 === 0 &&
    run.devices.some((d) => d.kind === "bell" && !d.active)
  )
    events.push(bellToll(run));
  return events;
}

const uint = (value) => Number.isSafeInteger(value) && value >= 0;
export function validateSave(raw) {
  if (
    !raw ||
    raw.version !== 1 ||
    !["camp", "run", "victory", "defeat"].includes(raw.mode)
  )
    return null;
  const validProgress = (p) =>
    p &&
    Number.isInteger(p.unlockedTier) &&
    p.unlockedTier >= 1 &&
    p.unlockedTier <= 5 &&
    uint(p.highestClearedTier) &&
    p.highestClearedTier <= 5 &&
    uint(p.clears);
  if (raw.expeditions === undefined) {
    if (!validProgress(raw)) return null;
  } else {
    const records = raw.expeditions;
    if (
      !records ||
      typeof records !== "object" ||
      Array.isArray(records) ||
      !Object.hasOwn(records, BROKEN_LIFT_ID)
    )
      return null;
    if (
      !Object.entries(records).every(
        ([id, p]) =>
          /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) &&
          validProgress(p) &&
          typeof p.discovered === "boolean",
      )
    )
      return null;
  }
  if (![raw.xp, raw.salvage, raw.forgeSeed].every(uint)) return null;
  if (!uint(raw.level) || raw.level < 1 || !uint(raw.nextId) || raw.nextId < 1)
    return null;
  if (
    !Array.isArray(raw.log) ||
    !raw.log.every((line) => typeof line === "string")
  )
    return null;
  if (!Array.isArray(raw.inventory) || !raw.equipped) return null;
  const gearIds = new Set();
  for (const gear of raw.inventory) {
    if (
      !gear ||
      !SLOTS.includes(gear.slot) ||
      !RARITIES.includes(gear.rarity) ||
      !uint(gear.power)
    )
      return null;
    if (
      typeof gear.id !== "string" ||
      gearIds.has(gear.id) ||
      typeof gear.name !== "string"
    )
      return null;
    if (
      !BASES.some(
        (base) => base.slot === gear.slot && base.family === gear.family,
      )
    )
      return null;
    if (
      gear.affix &&
      (!Object.hasOwn(AFFIXES, gear.affix.stat) || !uint(gear.affix.value))
    )
      return null;
    if (gear.rune && !RUNES.some((rune) => rune.id === gear.rune)) return null;
    if (gear.signature && !Object.hasOwn(SIGNATURES, gear.signature))
      return null;
    gearIds.add(gear.id);
  }
  for (const slot of SLOTS) {
    const id = raw.equipped[slot];
    if (id === null && slot !== "weapon") continue;
    if (!raw.inventory.some((gear) => gear.id === id && gear.slot === slot))
      return null;
  }
  if (raw.mode === "camp")
    return raw.run === null ? bindLiftProgress(raw) : null;
  const r = raw.run;
  if (
    r?.expeditionId !== undefined &&
    (!EXPEDITIONS.has(r.expeditionId) ||
      !getExpeditionProgress(raw, r.expeditionId)?.discovered)
  )
    return null;
  if (
    !r ||
    !uint(r.tier) ||
    !r.tier ||
    r.tier > 5 ||
    !Array.isArray(r.tiles) ||
    r.tiles.length < 3 ||
    r.tiles.length > 200
  )
    return null;
  if (
    typeof r.tiles[0] !== "string" ||
    r.tiles[0].length > 200 ||
    !r.tiles.every(
      (row) =>
        typeof row === "string" &&
        row.length === r.tiles[0].length &&
        /^[.#]+$/.test(row),
    )
  )
    return null;
  const isBell = r.expeditionId === TRAPPED_BELL_ID;
  const floorPos = (pos) =>
    pos && uint(pos.x) && uint(pos.y) && isFloor(r, pos.x, pos.y);
  if (
    !floorPos(r.player) ||
    !uint(r.player.hp) ||
    ![
      r.turn,
      r.potions,
      r.cooldown,
      r.seed,
      r.rng,
      r.kills,
      r.lootCount,
      r.nextEnemy,
    ].every(uint)
  )
    return null;
  if (
    !Array.isArray(r.rooms) ||
    r.rooms.length !== (isBell ? bellRoomRoles.length : 9) ||
    (isBell &&
      !bellRoomRoles.every((role) =>
        r.rooms.some((room) => room?.role === role),
      )) ||
    !r.rooms.every(
      (room) =>
        room &&
        [room.x, room.y, room.cx, room.cy, room.w, room.h].every(uint) &&
        room.x + room.w <= r.tiles[0].length &&
        room.y + room.h <= r.tiles.length &&
        room.cx >= room.x &&
        room.cy >= room.y &&
        room.cx < room.x + room.w &&
        room.cy < room.y + room.h &&
        isFloor(r, room.cx, room.cy),
    )
  )
    return null;
  if (
    !Array.isArray(r.devices) ||
    !r.devices.every(
      (d) =>
        floorPos(d) &&
        typeof d.id === "string" &&
        (isBell ? ["bell", "chest"] : ["winch", "lift", "chest"]).includes(
          d.kind,
        ),
    )
  )
    return null;
  if (
    isBell
      ? r.devices.filter((d) => d.kind === "bell").length !== 1
      : r.devices.filter((d) => d.kind === "winch").length !== 2 ||
        r.devices.filter((d) => d.kind === "lift").length !== 1
  )
    return null;
  if (
    !Array.isArray(r.enemies) ||
    !r.enemies.every(
      (e) =>
        floorPos(e) &&
        Object.hasOwn(ENEMY_KINDS, e.kind) &&
        e.kind !== (isBell ? "warden" : "keeper") &&
        typeof e.id === "string" &&
        [e.hp, e.maxHp, e.damage].every(uint),
    )
  )
    return null;
  if (
    r.enemies.some(
      (e) =>
        e.intent &&
        (!Array.isArray(e.intent.tiles) ||
          !e.intent.tiles.length ||
          !e.intent.tiles.every(floorPos) ||
          (e.kind === "keeper" &&
            (e.intent.kind !== "toll" ||
              !floorPos(e.intent) ||
              !Number.isInteger(e.intent.radius) ||
              e.intent.radius < 1 ||
              e.intent.radius > 4))),
    )
  )
    return null;
  if (
    !Array.isArray(r.explored) ||
    !r.explored.every((loc) => typeof loc === "string" && /^\d+,\d+$/.test(loc))
  )
    return null;
  return bindLiftProgress(raw);
}
