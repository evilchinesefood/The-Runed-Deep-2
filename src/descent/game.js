import { MINE_TIERS, clearMineTier, mineAccess, mineTier, restoreMineTiers } from "./mine-difficulty.js";
import { outfitterRack, refreshOutfitter } from "./outfitter.js";
import { salvagePackedItem } from "./marked-salvage.js";
import { countHaulHit } from "./haul-combat.js";
import { effectiveMineFloor, endlessDescent, endlessProgress, ENDLESS_FLOORS } from "./endless.js";
import { activeMineModifier, MINE_MODIFIERS } from "./mine-modifiers.js";
import { activeRiftId, activeRiftTier, campaignComplete, campaignSeals, makeRiftMine, riftAccess, riftCampaign, riftDefinition, RIFTS, SEAL_RIFTS, RIFT_DEPTH, RIFT_TIERS, unlockNextRiftTier } from "./rift.js";
import { releaseDeepRiftAttack, removeKilnNewt } from "./deep-rift-attacks.js";
import { planEnemyAttack, recoversAfter } from "./enemy-attacks.js";
import { ENEMY_ROSTERS, enemyDefinition, floorEnemies } from "./enemy-catalog.js";
import { SPELLS, spellDamage } from "./spells.js";
import { scryFloor } from "./mine-survey.js";
import { TOWN_MAP, townDoors } from "./town-layout.js";
export { TOWN_MAP } from "./town-layout.js";
import { smithPreview, weaponDamage, workGear } from "./blacksmith.js";
import { perfectAffixes } from "./loot-rules.js";
import { roll } from "./random.js";
import { knownSpellIds } from "./spell-learning.js";
import { awardExperience, ensureProgression } from "./progression.js";
import { syncVitals } from "./hero-vitals.js";
import { ordinaryWeaponRange, randomLootSlot, rollGear, rollGuardianGear, rollStrongboxGear } from "./gear-catalog.js";
import { mineLayout } from "./mine-layout.js";
import { getMineTheme, MINE_TRAPS, MINE_SEQUENCE } from "./mine-themes.js";
import {
  buildStats,
  SLOT_LABELS,
  equipItem,
  equipPlan,
  equipmentComparison,
  copperKit,
  cobaltMantleId,
  dropFigure,
  ensureEarlyGear,
  equipmentSlot,
  equippedItem,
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
  message: events.some(event => event.type === "key") && !events.some(event => event.type === "death")
    ? "Strongbox unlocked · Rare or better. " + message : message,
  events,
  stop,
  ...(interaction ? { interaction } : {}),
});

export const mapOf = (state) =>
  state.area === "town" ? TOWN_MAP : state.mine.map;
export const damage = weaponDamage;
export const forgeCost = (state) => smithPreview(state, "weapon").temper.gold;

function weapon(id, name, base, effect = null) {
  return { id, name, base, bonus: 0, effect };
}
// Early three-section saves stored lengths alone, in this fixed order.
const legacyMineStyles = ["winch", "cut", "barrow"];

function newDescent(rng, difficulty = "normal", modifier = "none") {
  return {
    firstFloor: 1,
    difficulty, modifier,
    styles: [...MINE_SEQUENCE],
    lengths: MINE_SEQUENCE.map((id) => {
      const { minFloors, maxFloors } = getMineTheme(id);
      return minFloors + roll(rng, maxFloors - minFloors + 1);
    }),
    planOffsets: MINE_SEQUENCE.map(() => roll(rng, 3)),
    visited: {},
  };
}

function huntStartFloor(descent, region) {
  const index = descent.styles.indexOf(region);
  return descent.firstFloor + descent.lengths.slice(0, index).reduce((total, length) => total + length, 0);
}

export function mineHuntPreview(state, region, tierId) {
  const descent = newDescent({rng:state.rng});
  const floor = huntStartFloor(descent, region);
  return {floor, ...ordinaryWeaponRange(floor, tierId)};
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
    Boolean(state.endless),
  );
  const { spawns, ...mine } = layout;
  const rosterId = getMineTheme(progress.style).enemyRoster ?? "winch";
  const roster = floorEnemies(rosterId, progress.sectionFloor, spawns, mine.caches, count => roll(rng, count));
  const enemies = spawns.map(({ x, y }, i) => {
    const enemy = roster[i];
    const normalHp = enemy.hp + 3 * (effectiveMineFloor(state) - 1);
    const maxHp = Math.ceil(normalHp * mineTier(state.descent.difficulty).lifeMultiplier);
    return { x, y, id:"foe-" + i, kind:enemy.id, name:enemy.name, hp:maxHp, maxHp };
  });
  if (activeMineModifier(state) === "elite") {
    const candidates = enemies.slice(1).filter(foe => !mine.caches.some(cache => cache.guardId === foe.id));
    const elite = candidates.length ? candidates[roll(rng, candidates.length)] : enemies[0];
    if (elite) {
      elite.mineElite = true;
      elite.name = "Elite " + elite.name;
      elite.maxHp *= 2;
      elite.hp = elite.maxHp;
    }
  }
  if (state.endless && state.floor === ENDLESS_FLOORS) {
    const guard = ENEMY_ROSTERS[rosterId].keeper;
    const hp = 2 * (guard.hp + 3 * (effectiveMineFloor(state) - 1));
    enemies.push({...mine.exit, id:"depth-warden", kind:guard.id, name:"Depth Warden", hp, maxHp:hp, endlessGuard:true});
  }
  if (state.endless) delete mine.gearSpot;
  return { ...mine, enemies, drops: [] };
}

export function upgradeMineLayout(state) {
  restoreMineTiers(state);
  if (!state.riftProgress && (state.riftDifficulty || state.lastHaul?.rift === "cleared" || (state.rift && activeRiftId(state) === "winch"))) state.riftProgress = {...riftAccess(state)};
  // Upgrade the saved mine behind a side trip, leaving the arena untouched.
  const campaign = (state.rift || state.endless) ? (state.rift ?? state.endless).checkpoint : state;
  if (!campaign?.mine) return false;
  if (campaign.mine.layoutVersion >= 3) {
    let changed = false;
    const descent = campaign.descent;
    if (!descent.styles) {
      descent.styles = MINE_SEQUENCE.slice(0, descent.lengths.length);
      changed = true;
    }
    // Only extend a published campaign prefix. Keep its explored floor data,
    // section lengths, random state, and custom theme orders unchanged.
    const count = descent.styles.length;
    if (count >= legacyMineStyles.length && count === descent.lengths.length &&
        descent.styles.every((id, index) => id === MINE_SEQUENCE[index])) {
      for (let index = count; index < MINE_SEQUENCE.length; index++) {
        const id = MINE_SEQUENCE[index];
        const {minFloors, maxFloors} = getMineTheme(id);
        // Use successive seed digits for appended lengths. This retains the
        // Cloister and Glassworks lengths assigned by earlier migrations.
        const sectionRoll = Math.floor((state.rng >>> 0) / 3 ** (index - legacyMineStyles.length));
        descent.styles.push(id);
        descent.lengths.push(minFloors + sectionRoll % (maxFloors - minFloors + 1));
        changed = true;
      }
    }
    // Keep a previously explored floor exactly where the player left it.
    for (const mine of [campaign.mine, ...Object.values(descent.visited)]) {
      if (!mine.traps || !mine.caches) {
        mine.traps ??= [];
        mine.caches ??= [];
        changed = true;
      }
    }
    return changed;
  }
  if (campaign !== state) return false;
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
    mineTiers: {},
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
  ensureProgression(state).creating = true;
  state.descent = newDescent(state);
  state.mine = makeMine(state);
  ensureEarlyGear(state);
  outfitterRack(state);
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
function spellActive(state, id) {
  return (state.hero.spellEffects?.[id] ?? -1) > (state.turn ?? 0);
}

export function sightRadius(state) {
  return spellActive(state, "light") ? SPELLS.light.range : 5;
}

export function visibleAt(state, x, y) {
  const map = mapOf(state);
  if (!at(map, x, y)) return false;
  if (state.area === "town") return true;
  const hero = state.hero;
  const steps = distance(hero, { x, y });
  if (steps > sightRadius(state)) return false;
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
    const tile = at(map, p.x, p.y);
    if (forHero && i > 0 && !reached && (map === TOWN_MAP ? townDoors[tile] : "<>".includes(tile))) continue;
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
  const wearing = equippedItem(state, item);
  const weapon = equipmentSlot(item) === "weapon";
  const {kind} = equipmentComparison(state, item);
  const tags = [];
  if (kind === "upgrade" || kind === "tradeoff") tags.push(kind);
  if (weapon && item.base > (wearing?.base ?? 0)) tags.push("base");
  if (item.effect || item.rune || item.unique || item.set || item.cursed || item.affixes?.some(a => a.critical) ||
      item.rarity === "rare") tags.push("rare");
  if (perfectAffixes(item).length) tags.push("perfect");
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
  refreshOutfitter(state);
  delete state.hero.riposteCharge;
  delete state.hero.thornCharge;
  delete state.hero.reapingStreak;
  delete state.hero.echoCasts;
  delete state.hero.spellEffects;
  if (state.rift || state.endless) {
    const message = state.rift ? finishRift(state, "defeated", events) : finishEndless(state, "defeated", events);
    Object.assign(state.hero, {hp:state.hero.maxHp, mp:state.hero.maxMp});
    events.push({type:"death", ...point(state.hero)});
    return message;
  }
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

function enterAshEmber(state,e,tile,events) {
  const ember=state.mine.ashEmber;
  if (!ember || (ember.x !== tile.x || ember.y !== tile.y) || state.turn > ember.turn+1) return;
  delete state.mine.ashEmber;
  e.burning={turn:state.turn,remaining:2,damage:ember.damage};
  events.push({type:"ignite",target:e.id,name:e.name,via:"ashwake",...point(tile)});
}

function moveEnemy(state,e, tile, events) {
  enterAshEmber(state,e,tile,events);
  events.push({
    type: "move", target: e.id, kind: e.kind, fromX: e.x, fromY: e.y, ...point(tile),
  });
  Object.assign(e, point(tile));
}

function pierceThorns(state, target, amount, events, stats) {
  if (!amount || !stats.abilities.includes("thorn-pierce")) return;
  const x = target.x + Math.sign(target.x - state.hero.x);
  const y = target.y + Math.sign(target.y - state.hero.y);
  if (!clearStep(state.mine.map, target, x, y)) return;
  const foe = visibleEnemies(state).find(other => other.x === x && other.y === y);
  if (foe) strike(state, foe, amount, events, target, "thorn-pierce", stats);
}

function retaliate(state, attacker, stats, events) {
  if (stats.thorns <= 0) return;
  strike(state, attacker, stats.thorns, events, state.hero, "thorns", stats);
  pierceThorns(state, attacker, stats.thorns, events, stats);
}

// Armor and Shield apply first. Wards round to the nearest point and preserve
// the one-damage minimum for an unblocked hit, including an elemental trap.
function resistedHit(baseDamage, stats, element) {
  const unresisted = Math.max(1, baseDamage);
  if (!element) return {amount:unresisted};
  const percent = stats[element + "Resist"] ?? 0;
  const prevented = Math.min(unresisted - 1, Math.round(unresisted * percent / 100));
  return {amount:unresisted - prevented, element, prevented};
}

function enemyHit(state, e, base, stats, events, element) {
  if (stats.block > 0 && roll(state, 100) < stats.block) {
    events.push({ type: "block", target: "hero", ...point(state.hero) });
    if (stats.riposting) state.hero.riposteCharge = stats.riposting;
    if (stats.abilities.includes("thorn-charge")) state.hero.thornCharge = stats.thorns;
    if (stats.thorns > 0 && stats.abilities.includes("barbed-guard")) {
      events.push({type:"barbed-guard",target:e.id,...point(e),fromX:state.hero.x,fromY:state.hero.y});
      retaliate(state, e, stats, events);
    }
    return "";
  }
  const modifierDamage = activeMineModifier(state) === "blood" ? 3 : e.mineElite ? 2 : 0;
  const hit = resistedHit(base + modifierDamage + Math.floor((effectiveMineFloor(state) - 1) / 2) +
    (state.rift ? RIFT_TIERS[activeRiftTier(state) - 1].damageBonus : mineTier(state.descent.difficulty).damageBonus) - stats.armor -
    (spellActive(state, "shield") ? SPELLS.shield.power : 0), stats, element);
  state.hero.hp = Math.max(0, state.hero.hp - hit.amount);
  events.push({
    type: "hit", target: "hero", ...hit, ...point(state.hero),
    fromX: e.x, fromY: e.y, kind: e.kind, name: e.name,
  });
  if (state.hero.hp === 0) return returnAfterDeath(state, events);
  retaliate(state, e, stats, events);
  return "";
}

function intentEvent(type, e, intent) {
  return {type, target:e.id, kind:e.kind, name:e.name, ...point(e), attack:intent.attack,
    label:intent.label, aim:intent.target, tiles:intent.tiles};
}

function enemyTurn(state, events) {
  const map = mapOf(state);
  const stats = buildStats(state);
  // Apply only older burns, once per spent turn; a fresh flame is always
  // visible for the player's next decision. Tick damage uses its original roll.
  for (const foe of [...state.mine.enemies]) {
    const fire = foe.burning;
    if (!fire || !foe.hp || fire.turn >= state.turn) continue;
    fire.turn = state.turn;
    if (--fire.remaining === 0) delete foe.burning;
    strike(state, foe, fire.damage, events, foe, "burn", stats);
  }
  for (const e of state.mine.enemies) delete e.chilled;
  for (const e of state.mine.enemies) {
    if (e.hp === 0) continue; // A previous attacker may have died to thorns and shattered.
    if (!visibleAt(state, e.x, e.y)) {
      delete e.intent;
      continue;
    }
    if (e.staggered) {
      delete e.staggered;
      delete e.intent;
      events.push({type:"stagger", target:e.id, name:e.name, ...point(e)});
      continue;
    }
    const stoppedBy = spellActive(state, "time-stop") ? "time-stop" :
      state.turn < e.sleepUntil ? "sleep-monster" :
      state.turn < e.slowUntil && (e.slowUntil - state.turn) % 2 === 0 ? "slow-monster" : null;
    if (stoppedBy) {
      if (stoppedBy !== "slow-monster") delete e.intent;
      events.push({type:"spell-hold", spellId:stoppedBy, target:e.id, kind:e.kind, ...point(e)});
      continue;
    }
    if (e.frozen) {
      delete e.intent;
      e.chilled = true;
      delete e.frozen;
      events.push({ type: "freeze", target: e.id, ...point(e) });
      continue;
    }
    if (e.recovering) {
      delete e.recovering;
      continue;
    }

    const definition = enemyDefinition(e) ?? enemyDefinition("kobold");
    const occupied = new Set(state.mine.enemies.filter(other => other !== e).map(other => key(other.x, other.y)));
    const occupiedAt = tile => occupied.has(key(tile.x, tile.y));
    const canStep = (from, tile) => clearStep(map, from, tile.x, tile.y);
    if (e.intent) {
      const intent = e.intent;
      delete e.intent;
      let hit = intent.tiles.some(tile => tile.x === state.hero.x && tile.y === state.hero.y);
      const event = intentEvent("release", e, intent);
      if (intent.attack === "charger") {
        let previous = e, destination = e;
        hit = false;
        for (const tile of intent.tiles) {
          if (occupiedAt(tile) || !canStep(previous, tile)) break;
          if (tile.x === state.hero.x && tile.y === state.hero.y) { hit = true; break; }
          enterAshEmber(state,e,tile,events);
          previous = tile;
          // A rush can cross the marked landing, but leaves the stair itself clear.
          if (!"<>".includes(at(map, tile.x, tile.y))) destination = tile;
        }
        if (destination !== e) moveEnemy(state,e, destination, events);
      }
      events.push({ ...event, hit });
      if (recoversAfter(intent.attack)) e.recovering = true;
      releaseDeepRiftAttack(state, e, intent.attack, canStep, occupiedAt, events);
      if (definition.role === "chaincutter")
        e.nextChainAttack = intent.attack === "chain-rake" ? "shearfall" : "chain-rake";
      if (definition.role === "rime-cantor")
        e.nextCantorAttack = intent.attack === "frost-chord" ? "storm-verse" : "frost-chord";
      if (definition.role === "cairn-king")
        e.nextCairnAttack = intent.attack === "burial-ring" ? "grave-cross" : "burial-ring";
      if (definition.role === "sluice-warden" && intent.attack !== "valve-bash") e.twinFlood = !e.twinFlood;
      if (definition.role === "bell-keeper") {
        e.nextBellAttack = intent.attack === "bell-toll" ? "clapper-swing" : "bell-toll";
      }
      const damage = definition.damage + (intent.attack === "clapper-swing" ? 3 : 0);
      const death = hit && enemyHit(state, e, damage, stats, events, definition.elements?.[intent.attack]);
      if (death) return death;
      continue;
    }

    const intent = planEnemyAttack(definition.role, e, state.hero, canStep, occupiedAt, map);
    if (intent) {
      e.intent = intent;
      events.push(intentEvent("windup", e, intent));
      continue;
    }
    if (canStep(e, state.hero)) {
      if (["chaincutter","cairn-king","rime-cantor","kiln-regent","briar-matron"].includes(definition.role)) continue; // Leave a trapped hero time to reposition.
      const death = enemyHit(state, e, definition.damage, stats, events, definition.elements?.melee);
      if (death) return death;
    } else if (!e.kilnTether) {
      const next = route(map, e, state.hero, occupied, true)[0];
      if (next) moveEnemy(state,e, next, events);
    }
  }
  if (state.mine.ashEmber && state.turn > state.mine.ashEmber.turn) delete state.mine.ashEmber;
  return "";
}
// Legacy campaigns already know the themes of their active and visited floors.
export function reachedThemes(state) {
  return new Set([MINE_SEQUENCE[0], ...(state.reachedThemes ?? []), state.mine.style,
    ...Object.values(state.descent.visited).map(mine => mine.style)]);
}

export function riftAvailable(state, id = "winch") {
  if (id === "winch") return state.deepest >= RIFT_DEPTH;
  return Object.hasOwn(RIFTS, id) && reachedThemes(state).has(id);
}

export function enterRift(state, tier, id = "winch") {
  if (state.rift || state.area !== "town" || at(TOWN_MAP, state.hero.x, state.hero.y) !== "E")
    return result(false, "Visit the mine entrance to open a Rift.");
  if (!Object.hasOwn(RIFTS, id)) return result(false, "Choose a Rift at the mine entrance.");
  if (!riftAvailable(state, id)) return result(false, RIFTS[id].unlockHint + " to unlock the " + RIFTS[id].title + ".");
  const progress = riftAccess(state, id);
  if (tier === undefined) tier = progress.selected;
  if (!Number.isInteger(tier) || tier < 1 || tier > progress.unlocked)
    return result(false, "Clear the previous Rift tier to enter this one.");
  const entered = startRift(state, id, tier);
  riftCampaign(state, id).riftProgress = {...progress, selected:tier};
  return entered;
}

export function enterFinale(state) {
  if (state.rift || state.area !== "town" || at(TOWN_MAP, state.hero.x, state.hero.y) !== "E")
    return result(false, "Visit the mine entrance to open The Last Binding.");
  if (campaignSeals(state).length < SEAL_RIFTS.length)
    return result(false, "Earn all four Rift seals to open The Last Binding.");
  return startRift(state, "binding", 1);
}

function startRift(state, id, tier) {
  const destination = riftDefinition(id);
  const mine = makeRiftMine(0, tier, id);
  const checkpoint = mineCheckpoint(state);
  // Preserve any legacy Cinder clear before a new haul replaces its recap.
  if (!state.riftProgress) state.riftProgress = {...riftAccess(state)};
  state.reachedThemes = [...reachedThemes(state)];
  state.rift = {id, stage:0, tier, cleared:false, checkpoint};
  if (mine.enemies[0].riftRank === "boss") state.rift.keeperEntryTurn = state.turn;
  const depth = destination.depth ?? RIFT_DEPTH;
  state.descent = {difficulty:tier > 1 ? "hard" : "normal", styles:[mine.style], lengths:[destination.encounters.length], firstFloor:depth, visited:{}};
  state.mine = mine;
  state.floor = depth;
  state.area = "mine";
  state.returnTile = null;
  state.haul = null;
  outing(state);
  Object.assign(state.hero, mine.entry);
  return result(true, destination.title + " · " + mine.plan, [{type:"rift-room", stage:0}]);
}

function mineCheckpoint(state) {
  return {mine:state.mine, descent:state.descent, floor:state.floor,
    returnTile:point(state.returnTile ?? state.mine.entry)};
}

export function enterEndless(state, depth = endlessProgress(state).selected) {
  if (state.area !== "town" || at(TOWN_MAP,state.hero.x,state.hero.y) !== "E" || !campaignComplete(state))
    return result(false, "Defeat Sigrun, then visit the mine entrance.");
  const progress = endlessProgress(state);
  if (!Number.isSafeInteger(depth) || depth < 1 || depth > progress.unlocked)
    return result(false, "Clear the previous depth to enter this one.");
  state.endless = {depth, checkpoint:mineCheckpoint(state)};
  state.endlessProgress = {...progress, selected:depth};
  state.descent = endlessDescent(state);
  state.floor = 1;
  state.mine = makeMine(state);
  state.returnTile = null;
  const entered = enterMine(state);
  entered.message = "Endless Descent · Depth " + depth + " · Floor 1 of " + ENDLESS_FLOORS;
  return entered;
}

function finishEndless(state, outcome, events) {
  const {depth, checkpoint} = state.endless;
  const floors = [state.mine,...Object.values(state.descent.visited)];
  const recovered = floors.flatMap(mine => collectEarnedDrops(state,mine));
  closeOuting(state,outcome === "defeated" ? recovered : []);
  state.lastHaul.endless = {depth,outcome,floor:state.floor};
  if (outcome === "cleared" && depth === state.endlessProgress.unlocked) {
    state.lastHaul.endless.unlocked = ++state.endlessProgress.unlocked;
  }
  Object.assign(state,checkpoint);
  delete state.endless;
  state.area = "town";
  Object.assign(state.hero,townStart);
  events.push({type:"haul"});
  return (outcome === "cleared" ? "Depth " + depth + " cleared." : outcome === "defeated" ? "You wake at the Resting Stag." : "You left the endless descent.") +
    " Your mine portal is waiting.";
}

export function leaveEndless(state) {
  if (!state.endless) return result(false, "You are outside the endless descent.");
  const events = [];
  return result(true,finishEndless(state,"retreated",events),events);
}

// Bank the earned gear before discarding an expedition floor.
function collectEarnedDrops(state, mine = state.mine) {
  const drops = mine.drops.filter(drop => drop.earned);
  for (const drop of drops) {
    state.pack.push(drop.item);
    outing(state).itemIds.push(drop.item.id);
  }
  return drops;
}

function finishRift(state, outcome, events) {
  const id = activeRiftId(state);
  const campaign = riftCampaign(state, id);
  const checkpoint = state.rift.checkpoint;
  const collected = collectEarnedDrops(state);
  closeOuting(state, outcome === "defeated" ? collected : []);
  state.lastHaul.rift = outcome;
  state.lastHaul.riftId = id;
  if (id !== "binding") state.lastHaul.riftTier = activeRiftTier(state);
  if (state.rift.sealEarned) state.lastHaul.sealEarned = state.rift.sealEarned;
  if (state.rift.campaignCompleted) state.lastHaul.campaignCompleted = true;
  if (state.rift.unlockedTier) state.lastHaul.unlockedRiftTier = state.rift.unlockedTier;
  if (outcome === "cleared" && Number.isInteger(state.rift.keeperTurns)) {
    const tier = activeRiftTier(state);
    const history = campaign.keeperTurnsByTier ??= {};
    state.lastHaul.previousKeeperTurns = history[tier] ?? null;
    state.lastHaul.keeperTurns = state.rift.keeperTurns;
    const bests = campaign.keeperBestTurnsByTier ??= {};
    const turns = state.rift.keeperTurns;
    bests[tier] = Math.min(bests[tier] ?? history[tier] ?? turns, turns);
    state.lastHaul.bestKeeperTurns = bests[tier];
    history[tier] = turns;
  }
  Object.assign(state, checkpoint);
  delete state.rift;
  state.area = "town";
  Object.assign(state.hero, townStart);
  events.push({type:"haul"}, {type:"rift-end", riftId:id, outcome});
  const title = {cleared:riftDefinition(id).bossName + " defeated.", retreated:"You left the Rift.", defeated:"You wake at the Resting Stag."};
  return title[outcome] + " Your mine portal is waiting.";
}

export function leaveRift(state) {
  if (!state.rift) return result(false, "You are outside the Rift.");
  const events = [];
  const message = finishRift(state, state.rift.cleared ? "cleared" : "retreated", events);
  return result(true, message, events);
}

function requestRiftExit(state) {
  return state.rift.cleared ? leaveRift(state) :
    result(false, "Leave this Rift and return to town?", [], true, "rift-retreat");
}

export function downstairsGuard(state) {
  if (state.rift) return state.mine.enemies[0];
  if (state.endless) return state.mine.enemies.find(enemy => enemy.endlessGuard);
}

function stairBlock(state, down) {
  const guard = down && downstairsGuard(state);
  if (guard) return result(false, state.endless ? "Defeat the Depth Warden to clear this depth." : "Defeat " + guard.name + " to open the gate.");
  if (state.endless) {
    if (!down && state.floor === 1) return result(false,"Return to town?",[],true,"endless-retreat");
  }
  if (!state.rift) return null;
  if (!down && !state.rift.cleared) return requestRiftExit(state);
  return null;
}

export function enterFromTown(state, mode = "continue", startTheme = MINE_SEQUENCE[0], modifier = "none") {
  if (state.area !== "town" || at(TOWN_MAP, state.hero.x, state.hero.y) !== "E")
    return result(false, "Walk to the mine entrance.");
  if (mode === "continue") return enterMine(state, true);
  const tier = MINE_TIERS.find(t => t.id === mode);
  if (!tier) return result(false, "Choose a difficulty.");
  if (!Object.hasOwn(MINE_MODIFIERS, modifier)) return result(false, "Choose a mine modifier.");
  const reached = reachedThemes(state);
  if (!MINE_SEQUENCE.includes(startTheme) || !reached.has(startTheme))
    return result(false, "Reach that mine section before starting a hunt there.");
  const access = mineAccess(state, startTheme);
  if (tier.tier > access.unlocked)
    return result(false, "Clear the previous tier in " + getMineTheme(startTheme).title + " first.");
  const records = restoreMineTiers(state);
  records[startTheme] = {...access, selected:tier.tier};
  state.reachedThemes = [...reached];
  state.descent = newDescent(state, mode, modifier);
  if (tier.tier > 2) {
    // Freeze this hunt's eligible tier in every region. Unlocks earned below
    // become choices for future hunts, including when backtracking on stairs.
    state.descent.regionDifficulties = Object.fromEntries(MINE_SEQUENCE.map(region => [
      region, MINE_TIERS[Math.min(tier.tier, mineAccess(state, region).unlocked) - 1].id,
    ]));
  }
  state.floor = huntStartFloor(state.descent, startTheme);
  state.deepest = Math.max(state.deepest, state.floor);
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
  if (state.endless) return result(false,"Leave this depth?",[],true,"endless-retreat");
  if (state.rift) return requestRiftExit(state);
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
  if (state.endless && down && state.floor === ENDLESS_FLOORS) {
    const events = [];
    return result(true,finishEndless(state,"cleared",events),events);
  }
  if (state.rift) {
    if (state.rift.cleared) return leaveRift(state);
    const stage = state.rift.stage + 1;
    const id = activeRiftId(state);
    const mine = makeRiftMine(stage, activeRiftTier(state), id, state.descent.firstFloor);
    collectEarnedDrops(state);
    state.rift.stage = stage;
    if (mine.enemies.some(foe => foe.riftRank === "boss")) state.rift.keeperEntryTurn = state.turn;
    state.mine = mine;
    Object.assign(state.hero, mine.entry);
    return result(true, RIFTS[id].title + " · " + mine.plan, [{type:"rift-room", stage}]);
  }
  // A returning hero must see a fresh windup before any waiting enemy releases.
  for (const enemy of state.mine.enemies) delete enemy.intent;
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
      state.reachedThemes = [...reachedThemes(state)];
      state.floor = 1;
      state.descent = newDescent(state, descent.regionDifficulties?.[MINE_SEQUENCE[0]] ?? descent.difficulty ?? "normal", descent.modifier);
      if (descent.regionDifficulties) state.descent.regionDifficulties = descent.regionDifficulties;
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
  if (!state.endless) state.deepest = Math.max(state.deepest, next);
  if (descent.regionDifficulties)
    descent.difficulty = descent.regionDifficulties[mineProgress(state).style] ?? "hard";
  state.mine = descent.visited[next] || makeMine(state);
  delete descent.visited[next];
  if (!state.endless && !state.reachedThemes?.includes(state.mine.style)) state.reachedThemes = [...reachedThemes(state)];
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
  const block = stairBlock(state, tile === ">");
  if (block) return block;
  state.turn++;
  return useStairs(state, tile === ">");
}

function resolveMineTile(state, x, y, approach, events) {
  const trap = state.mine.traps?.find((t) => !t.spent && t.x === x && t.y === y);
  if (trap) {
    if (spellActive(state, "levitation")) {
      trap.seen = true;
      return "You float over the " + trapName(state).toLowerCase() + ".";
    }
    trap.spent = true;
    const stats = buildStats(state);
    const element = MINE_TRAPS[trap.kind]?.element;
    const hit = resistedHit(4 + Math.floor((effectiveMineFloor(state) - 1) / 2) - stats.armor, stats, element);
    state.hero.hp = Math.max(0, state.hero.hp - hit.amount);
    events.push({ type: "trap", kind: trap.kind, target: "hero", ...hit, x, y });
    return trapName(state) + " triggered. Lost " + hit.amount + " health.";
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
    if (strongbox) {
      const id = "strongbox-" + state.turn;
      const item = rollStrongboxGear(state, id, n => roll(state, n));
      state.mine.drops.unshift({ ...approach, id, item, earned: true });
      events.push({ type: "drop", ...approach, id, kind: dropFigure(item) });
      return "Unlocked the strongbox. Found " + gold + " gold and " + item.name + ".";
    }
    return "Opened the cache. Found " + gold + " gold.";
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
    if ("<>".includes(at(map, x, y))) {
      const block = stairBlock(state, at(map, x, y) === ">");
      if (block) return block;
    }
    const box = state.mine.caches?.find((c) => c.kind === "strongbox" && !c.claimed && c.x === x && c.y === y);
    if (box && !box.unlocked && state.mine.enemies.some((enemy) => enemy.id === box.guardId))
      return result(false, "Defeat the Keeper to claim its strongbox.");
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
    if (tile === "A" || tile === "R" || tile === "O") return result(true, "", events, true, tile);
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
  if (state.mine.enemies.some(e=>clearStep(map,e,approach.x,approach.y) && !clearStep(map,e,x,y)) &&
      buildStats(state).abilities.includes("ashwake")) {
    const stats=buildStats(state);
    state.mine.ashEmber={...approach,turn:state.turn,damage:Math.ceil(stats.damage/4)+stats.kindling};
    events.push({type:"ash-ember",...approach});
  }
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
  bankOrdinary(state, 1 + roll(state, 2) + buildStats(state).fortune);
  const first = state.kills === 1;
  const milestone = state.kills % 5 === 0;
  if (!first && !milestone && roll(state, 3) !== 0) return;

  const id = "loot-" + state.kills;
  let item;
  if (first && !state.rift && !state.endless) {
    item = copperKit(id);
  } else {
    const slot = milestone ? (state.kills % 10 === 5 ? "weapon" : "torso") : randomLootSlot(state, n => roll(state, n));
    item = rollGear(state, id, slot, (n) => roll(state, n), milestone);
  }
  const wearing = equippedItem(state, item);
  const newStyle = wearing?.style !== item.style &&
    !state.pack.some((stored) => stored.style === item.style) &&
    !state.mine.drops.some((drop) => drop.item.style === item.style);
  const fillsSlot = !wearing && !equipPlan(state, item).error;
  if (first || milestone || newStyle || fillsSlot || item.affixes?.length || markers(state, item).length) {
    state.mine.drops.unshift({ ...point(enemy), id, item, earned: true });
    events.push({ type: "drop", ...point(enemy), id, kind: dropFigure(item) });
  } else bankOrdinary(state, 1);
}
function awardKill(state, enemy, stats, events) {
  if (stats.reaping) state.hero.reapingStreak = Math.min(5,(state.hero.reapingStreak ?? 0)+1);
  else delete state.hero.reapingStreak;
  if (!state.rift && !state.endless) restoreMineTiers(state);
  state.mine.enemies = state.mine.enemies.filter(e => e !== enemy);
  if (!state.rift && !state.mine.enemies.length) {
    refreshOutfitter(state, true);
    const unlocked = !state.endless && clearMineTier(state);
    if (unlocked) events.push(unlocked);
  }
  events.push({type: "kill", target: enemy.id, ...point(enemy), kind: enemy.kind, name: enemy.name});
  const chest = state.mine.caches?.find(c => c.kind === "strongbox" && !c.claimed && c.guardId === enemy.id);
  if (chest) {
    chest.unlocked = true;
    events.push({type:"key", name:enemy.name, ...point(chest)});
  }
  awardExperience(state, enemy, events, Boolean(chest));
  spoils(state, enemy, events);
  if (enemy.endlessGuard && state.endless) {
    const id = "warden-loot-" + state.kills;
    const item = rollStrongboxGear(state,id,n => roll(state,n));
    state.mine.drops.unshift({...point(enemy),id,item,earned:true});
    events.push({type:"drop",...point(enemy),id,kind:dropFigure(item)}, {type:"depth-warden",name:item.name});
  }
  if (enemy.mineElite && activeMineModifier(state) === "elite") {
    const id = "elite-loot-" + state.kills;
    const random = n => roll(state, n);
    const item = rollGear(state, id, randomLootSlot(state, random), random);
    state.mine.drops.unshift({...point(enemy), id, item, earned:true});
    events.push({type:"drop", ...point(enemy), id, kind:dropFigure(item)}, {type:"elite-reward", name:item.name});
  }
  if (state.rift && enemy.riftRank) {
    const id = "rift-loot-" + state.kills;
    const random = n => roll(state, n);
    const boss = enemy.riftRank === "boss";
    const item = boss ? rollGuardianGear(state, id, activeRiftId(state), random) : rollGear(state, id, randomLootSlot(state, random), random);
    state.mine.drops.unshift({...point(enemy), id, item, earned:true});
    events.push({type:"drop", ...point(enemy), id, kind:dropFigure(item)}, {type:"rift-reward", riftId:activeRiftId(state), rank:enemy.riftRank, name:item.name});
    if (boss) {
      removeKilnNewt(state, enemy, events);
      if (Number.isInteger(state.rift.keeperEntryTurn)) state.rift.keeperTurns = state.turn - state.rift.keeperEntryTurn;
      if (activeRiftId(state) === "binding") {
        if (!campaignComplete(state)) state.rift.campaignCompleted = true;
        riftCampaign(state, "binding").completed = true;
      } else {
        unlockNextRiftTier(state);
      }
      state.rift.cleared = true;
    }
  }
  if (stats.abilities.includes("cairn") && state.hero.hp < state.hero.maxHp) {
    const amount = Math.min(8, state.hero.maxHp - state.hero.hp);
    state.hero.hp += amount;
    events.push({type:"heal",amount,target:"hero",...point(state.hero)});
  }
  if (stats.abilities.includes("siphon") && state.hero.mp < state.hero.maxMp) {
    state.hero.mp++;
    events.push({type: "siphon", amount: 1, ...point(state.hero)});
  }
}

function arcTarget(foes, from) {
  return foes.find(e => e !== from && e.hp > 0 && distance(e, from) <= 3);
}

function arcDamage(amount, stats) {
  return Math.ceil(amount * (stats.abilities.includes("storm-surge") ? 0.75 : 0.5));
}

function strike(state, enemy, amount, events, from, kind, stats, spellId) {
  const has = id => stats.abilities.includes(id);
  const hits = [{enemy, amount, from, kind, spellId}];
  let detonations = 0;
  // A death can release one volley; a shard can arc once. Arcs do not
  // produce more arcs on hit. Processing the queue also handles room clears.
  for (const hit of hits) {
    const target = hit.enemy ?? arcTarget(visibleEnemies(state), hit.from);
    if (!target?.hp) continue; // An earlier hit in this volley already killed it.
    delete target.sleepUntil;
    const primary = hit.kind === "weapon" || hit.kind === "critical";
    const detonates = target.burning && (hit.kind === "blast" || (primary && stats.range === 1 && has("detonate")));
    if (detonates) {
      // Consume before queueing any blast. A burning foe can chain exactly
      // once, even when several neighbors overlap or the initial hit is lethal.
      delete target.burning;
      detonations++;
      events.push({type:"detonate",target:target.id,...point(target)});
      for (const nearby of visibleEnemies(state)) {
        if (distance(nearby,target) <= 2 && (nearby !== target || primary))
          hits.push({enemy:nearby,amount:stats.damage,from:target,kind:"blast"});
      }
    } else if ((primary || hit.kind === "cleave") && has("ignite") && hit.amount < target.hp) {
      const fresh = !target.burning;
      target.burning = {turn:state.turn, remaining:2, damage:Math.max(1,Math.ceil(stats.damage/4)) + stats.kindling};
      if (fresh) events.push({type:"ignite",target:target.id,name:target.name,...point(target)});
    }
    const freeze = hit.spellId && has("refrain") ? "refrain" : hit.kind === "cold" ? hit.spellId : primary && has("frost") ? "frost" :
      hit.kind === "lightning" && has("conduit") ? "conduit" : null;
    if (freeze) {
      target.frozen = true;
      events.push({type: "chill", target: target.id, ...point(target), via: freeze});
    }
    const haul = outing(state);
    countHaulHit(haul, hit, target.hp);
    if (detonates) haul.combat.longestChain = Math.max(haul.combat.longestChain, detonations);
    target.hp = Math.max(0, target.hp - hit.amount);
    events.push({
      type: "hit", target: target.id, kind: hit.kind, amount: hit.amount,
      ...point(target), fromX: hit.from.x, fromY: hit.from.y,
      ...(hit.via ? {via: hit.via} : {}),
      ...(hit.spellId ? {spellId: hit.spellId} : {}),
    });
    if (hit.kind === "lightning" && has("mana-current") && state.hero.mp < state.hero.maxMp) {
      state.hero.mp++;
      events.push({type:"mana-current", amount:1, ...point(state.hero)});
    }
    if (primary && target.hp) delete state.hero.reapingStreak;
    if (!target.hp) {
      awardKill(state, target, stats, events);
      if ((hit.kind === "thorns" || hit.kind === "thornburst") && has("thornwake")) {
        events.push({type:"thornwake", target:target.id, ...point(target)});
        for (const nearby of visibleEnemies(state)) {
          if (clearStep(state.mine.map,target,nearby.x,nearby.y))
            hits.push({enemy:nearby,from:target,kind:"thornburst",amount:stats.thorns});
        }
      }
      if (has("shatter") && (target.frozen || target.chilled)) {
        events.push({type: "shatter", target: target.id, ...point(target)});
        for (const nearby of visibleEnemies(state)) {
          if (distance(nearby, target) <= 2) {
            const shard = {enemy: nearby, from: target, kind: "shard", amount: Math.ceil(stats.damage / 2)};
            hits.push(shard);
            if (has("paired-shards")) hits.push(shard);
          }
        }
      }
    }
    if (hit.kind === "shard" && has("chain")) {
      hits.push({from: target, kind: "lightning",
        amount: arcDamage(hit.amount, stats), via: "shatter"});
    }
  }
}
export function canAttack(state, enemy) {
  if (state.area !== "mine" || !visibleAt(state, enemy.x, enemy.y)) return false;
  const range = buildStats(state).range;
  return range > 1 ? distance(state.hero, enemy) <= range :
    clearStep(state.mine.map, state.hero, enemy.x, enemy.y);
}

// Branches travel at most two tiles beyond the impact and never turn backward
// or through a corner. Nearer targets are picked before more distant ones.
function forkTargets(state,primary) {
  const dx=primary.x-state.hero.x, dy=primary.y-state.hero.y;
  return visibleEnemies(state).filter(foe=>{
    const x=foe.x-primary.x, y=foe.y-primary.y, reach=distance(foe,primary);
    const forward=dx*x+dy*y;
    if (!reach || reach>2 || forward<=0 || Math.abs(dx*y-dy*x)>forward) return false;
    let prev=primary;
    for(let i=1;i<=reach;i++) {
      const tile={x:primary.x+Math.round(x*i/reach),y:primary.y+Math.round(y*i/reach)};
      if(!clearStep(state.mine.map,prev,tile.x,tile.y)) return false;
      prev=tile;
    }
    return true;
  }).sort((a,b)=>distance(primary,a)-distance(primary,b)).slice(0,2);
}

function pullHookedFoe(state, enemy, stats, events) {
  if (!enemy.hp || enemy.kilnTether || distance(state.hero, enemy) <= 1) return;
  const x = enemy.x + Math.sign(state.hero.x - enemy.x);
  const y = enemy.y + Math.sign(state.hero.y - enemy.y);
  if (!clearStep(state.mine.map, enemy, x, y) || "<>".includes(state.mine.map[y][x])) return;
  const blocker = state.mine.enemies.find(foe => foe.x === x && foe.y === y);
  if (blocker) {
    if (stats.crushing) {
      const impact = Math.ceil(stats.damage * stats.crushing / 100);
      strike(state, enemy, impact, events, blocker, "collision", stats);
      strike(state, blocker, impact, events, enemy, "collision", stats);
    }
    return;
  }
  moveEnemy(state, enemy, {x,y}, events);
  events.push({type:"pull", target:enemy.id, name:enemy.name});
}

export function attack(state, id) {
  const enemy = visibleEnemies(state).find(e => e.id === id);
  if (!enemy || !canAttack(state, enemy)) return result(false, "Move within weapon range.");
  const events = [];
  const stats = buildStats(state);
  state.turn++;
  const critical = stats.crit > 0 && roll(state, 100) < stats.crit;
  const amount = stats.damage * (critical ? 2 : 1);
  const hooked = stats.abilities.includes("haul");
  if (stats.range > 1) events.push({ type: hooked ? "hook" : "arrow", fromX: state.hero.x, fromY: state.hero.y, ...point(enemy) });
  const riposte = Math.min(stats.riposting,state.hero.riposteCharge ?? 0);
  const reap = stats.reaping * (state.hero.reapingStreak ?? 0);
  delete state.hero.riposteCharge;
  if (riposte) events.push({type:"riposte",amount:riposte,...point(enemy)});
  if (reap) events.push({type:"reaping",amount:reap,...point(enemy)});
  const thorn = stats.abilities.includes("thorn-charge") ? Math.min(state.hero.thornCharge ?? 0,stats.thorns) : 0;
  delete state.hero.thornCharge;
  if (thorn) events.push({type:"thorn-charge",amount:thorn,...point(enemy)});
  strike(state, enemy, amount + riposte + reap + thorn, events, state.hero, critical ? "critical" : "weapon", stats);
  if (hooked) pullHookedFoe(state, enemy, stats, events);
  pierceThorns(state, enemy, thorn, events, stats);
  if (stats.range>1 && stats.abilities.includes("forked-string") && state.offhand) {
    state.offhand.forkShots=((state.offhand.forkShots ?? 0)+1)%3;
    if (!state.offhand.forkShots) {
      for (const foe of forkTargets(state,enemy)) {
        events.push({type:"arrow",fork:true,fromX:enemy.x,fromY:enemy.y,...point(foe)});
        strike(state,foe,Math.ceil(stats.damage/2),events,enemy,"forked-arrow",stats);
      }
    }
  }
  if (stats.range === 1 && stats.abilities.includes("toll")) {
    state.weapon.tollHits = ((state.weapon.tollHits ?? 0) + 1) % 3;
    if (state.weapon.tollHits === 0) {
      events.push({type:"third-toll",...point(state.hero)});
      for (const foe of visibleEnemies(state)) {
        if (clearStep(state.mine.map, state.hero, foe.x, foe.y)) foe.staggered = true;
      }
    }
  }
  if (stats.range === 1 && stats.abilities.includes("undertow")) {
    const dx = Math.sign(enemy.x - state.hero.x), dy = Math.sign(enemy.y - state.hero.y);
    let from = enemy;
    for (let step = 0; step < 2; step++) {
      const tile = {x:from.x + dx, y:from.y + dy};
      if (!clearStep(state.mine.map, from, tile.x, tile.y)) break;
      const foe = visibleEnemies(state).find(e => e.x === tile.x && e.y === tile.y);
      if (foe) strike(state, foe, Math.ceil(amount / 2), events, from, "undertow", stats);
      from = tile;
    }
  }
  if (stats.leech > 0 && state.hero.hp < state.hero.maxHp) {
    const gained = Math.min(stats.leech, state.hero.maxHp - state.hero.hp);
    state.hero.hp += gained;
    events.push({type: "leech", amount: gained, ...point(state.hero)});
  }
  const secondary = Math.max(1, Math.ceil(amount / 2));
  if (stats.abilities.includes("chain")) {
    const second = arcTarget(visibleEnemies(state), enemy);
    if (second) strike(state, second, arcDamage(amount, stats), events, enemy, "lightning", stats);
  }
  if (stats.abilities.includes("cleave")) {
    for (const other of visibleEnemies(state)) {
      if (other !== enemy && clearStep(state.mine.map, state.hero, other.x, other.y))
        strike(state, other, secondary, events, state.hero, "cleave", stats);
    }
  }
  const death = enemyTurn(state, events);
  return result(
    true,
    death || (enemy.hp ? enemy.name + " struck." : enemy.name + " slain."),
    events,
  );
}
export function spellUnavailable(state, id) {
  if (!Object.hasOwn(SPELLS, id) || !knownSpellIds(state).includes(id)) return "You haven’t learned that spell.";
  const spell = SPELLS[id];
  if (state.area !== "mine" && spell.category !== "healing") return "Cast this spell in the mine.";
  if (spell.category === "healing" && state.hero.hp >= state.hero.maxHp) return "Health is full.";
  if (state.hero.mp < spell.cost) return "Need " + spell.cost + " mana. Rest at the Stag to restore magic.";
  return "";
}

function safeLanding(state, x, y) {
  return ".r=/".includes(at(state.mine.map, x, y)) &&
    (x !== state.hero.x || y !== state.hero.y) &&
    !state.mine.enemies.some(e => e.x === x && e.y === y) &&
    !(state.mine.traps ?? []).some(t => !t.spent && t.x === x && t.y === y) &&
    !(state.mine.caches ?? []).some(c => !c.claimed && c.x === x && c.y === y);
}

function randomLanding(state) {
  const tiles = [];
  for (let y = 0; y < state.mine.map.length; y++) {
    for (let x = 0; x < state.mine.map[y].length; x++) {
      if (safeLanding(state, x, y)) tiles.push({x, y});
    }
  }
  return tiles.length ? tiles[roll(state, tiles.length)] : null;
}

function attackSpell(state, spell, tile, foes, events) {
  const stats = buildStats(state);
  const power = spellDamage(spell, stats.spirit);
  const direct = foes.find(e => e.x === tile.x && e.y === tile.y);
  const struck = [];
  function strikeWithSpell(foe, amount, from) {
    struck.push({foe, amount, from});
    strike(state, foe, amount, events, from, spell.element, stats, spell.id);
  }
  if (direct) strikeWithSpell(direct, power, state.hero);
  if (spell.burst) {
    for (const nearby of foes) {
      if (nearby !== direct && nearby.hp && clearStep(state.mine.map, tile, nearby.x, nearby.y))
        strikeWithSpell(nearby, Math.ceil(power / 2), tile);
    }
  } else if (spell.id === "lightning-bolt") {
    const second = arcTarget(foes, direct);
    if (second) strikeWithSpell(second, Math.ceil(power / 2), direct);
  }
  if (!stats.echoing) delete state.hero.echoCasts;
  else if (struck.length) {
    state.hero.echoCasts = (state.hero.echoCasts ?? 0) + 1;
    if (state.hero.echoCasts >= stats.echoing) {
      state.hero.echoCasts = 0;
      events.push({type:"echo",spellId:spell.id,...point(tile)});
      for (const {foe,amount,from} of struck) {
        if (foe.hp) strike(state,foe,Math.ceil(amount/2),events,from,spell.element,stats,spell.id);
      }
    }
  }
  return spell.name + " cast.";
}

function resolveSpell(state, spell, target, foe, foes, events) {
  const hero = state.hero;
  if (spell.category === "attack") return attackSpell(state, spell, target, foes, events);
  if (spell.category === "healing") {
    const amount = Math.min(hero.maxHp - hero.hp, Math.max(1,
      spell.power + buildStats(state).heal, Math.ceil(hero.maxHp * (spell.fraction ?? 0))));
    hero.hp += amount;
    events.push({type:"heal", target:"hero", amount, ...point(hero)});
    return spell.name + " restores " + amount + " Life.";
  }
  if (spell.id === "sleep-monster" || spell.id === "slow-monster") {
    foe[spell.id === "sleep-monster" ? "sleepUntil" : "slowUntil"] = state.turn + spell.turns;
    return foe.name + (spell.id === "sleep-monster" ? " falls asleep." : " slows down.");
  }
  if (spell.id === "transmogrify-monster") {
    foe.maxHp = Math.max(1, Math.ceil(foe.maxHp / 2));
    foe.hp = Math.min(foe.hp, foe.maxHp);
    delete foe.intent;
    delete foe.recovering;
    foe.name = "Frail Rat";
    foe.kind = "rat";
    return "Your foe shrinks into a frail rat.";
  }
  if (spell.id === "teleport" || spell.id === "phase-door") {
    Object.assign(hero, point(target));
    events.push({type:"portal", ...point(hero)});
    discoverTraps(state);
    return spell.name + " carries you to new ground.";
  }
  if (spell.turns) {
    (hero.spellEffects ??= {})[spell.id] = state.turn + spell.turns;
    if (spell.id === "light") discoverTraps(state);
    return spell.name + " cast. " + spell.description;
  }
  return scryFloor(state, spell);
}

export function castSpell(state, id, target) {
  const reason = spellUnavailable(state, id);
  if (reason) return result(false, reason);
  const spell = SPELLS[id];
  let foe;
  if (spell.target !== "self") {
    if (!Number.isInteger(target?.x) || !Number.isInteger(target?.y) || !visibleAt(state, target.x, target.y))
      return result(false, "Choose a tile in sight.");
    foe = state.mine.enemies.find(e => e.x === target.x && e.y === target.y);
    if (spell.target === "enemy" && !foe) return result(false, "Choose a visible enemy.");
    if (spell.burst && blocked(at(state.mine.map, target.x, target.y))) return result(false, "Aim at open ground or an enemy.");
    if (id === "phase-door" && (!safeLanding(state, target.x, target.y) || distance(state.hero, target) > spell.range))
      return result(false, "Choose clear ground within " + spell.range + " tiles.");
  } else if (id === "teleport") {
    target = randomLanding(state);
    if (!target) return result(false, "There is nowhere to land.");
  } else target = point(state.hero);
  const foes = spell.category === "attack" ? visibleEnemies(state) : [];
  state.hero.mp -= spell.cost;
  state.turn++;
  const events = [{type:"spell", spellId:id, element:spell.element ?? spell.category,
    fromX:state.hero.x, fromY:state.hero.y, ...point(target)}];
  const message = resolveSpell(state, spell, target, foe, foes, events);
  const death = state.area === "mine" ? enemyTurn(state, events) : "";
  return result(true, death || message, events);
}

export function heal(state) {
  const outcome = castSpell(state, "heal-minor-wounds");
  // The original quick-heal control plays its own heal event.
  outcome.events = outcome.events.filter(event => event.type !== "spell");
  return outcome;
}

function claimDrop(state, id, equip, slot) {
  const drop = state.area === "mine" && state.mine.drops.find(d => d.id === id);
  if (!drop || !visibleAt(state, drop.x, drop.y)) return result(false, "The item is out of sight.");
  if (equip) {
    const plan = equipItem(state, drop.item, slot);
    if (plan.error) return result(false, plan.error);
    syncVitals(state);
  } else state.pack.push(drop.item);
  if (drop.item.id === cobaltMantleId) state.claimedMantle = true;
  state.mine.drops = state.mine.drops.filter(d => d !== drop);
  outing(state).itemIds.push(drop.item.id);
  return result(true, (equip ? "Equipped " : "Packed ") + drop.item.name + ".");
}
export const equipDrop = (state, id, slot) => claimDrop(state, id, true, slot);
export const takeDrop = (state, id) => claimDrop(state, id, false);

export function equipStored(state, id, slot) {
  const index = state.pack.findIndex(i => i.id === id);
  if (index < 0) return result(false, "Item unavailable.");
  const item = state.pack[index];
  const plan = equipItem(state, item, slot);
  if (plan.error) return result(false, plan.error);
  state.pack.splice(index, 1);
  if (state.hero.workbenchId === item.id) delete state.hero.workbenchId;
  delete item.salvageMarked;
  syncVitals(state);
  return result(true, "Equipped " + item.name + ".");
}

export function unequipStored(state, slot) {
  if (!Object.hasOwn(SLOT_LABELS, slot) || !state[slot] || slot === "weapon" || slot === "torso")
    return result(false, "Choose a worn accessory or replace your weapon or coat.");
  const item = state[slot];
  state.pack.push(item);
  delete state[slot];
  syncVitals(state);
  return result(true, "Packed " + item.name + ".");
}

export function salvageStored(state, id) {
  const item = state.pack.find(candidate => candidate.id === id);
  if (state.area !== "town" || !salvagePackedItem(state,item))
    return result(false, "Choose an unsealed, unstarred item in your pack in town.");
  return result(true, "Salvaged " + item.name + " for 2 ordinary pieces.");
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
