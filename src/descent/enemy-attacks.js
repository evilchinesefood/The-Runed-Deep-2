import {deepRiftCue, planDeepRiftAttack} from "./deep-rift-attacks.js";

// Threatened cells are captured when an enemy raises its weapon. The same
// cells drive the board overlay, saved campaign and eventual damage check.
const labels = {
  "chain-rake":"Chain Rake", "shearfall":"Shearfall",
  "frost-chord": "Frost Chord", "storm-verse": "Storm Verse",
  "burial-ring": "Burial Ring", "grave-cross": "Grave Cross",
  "flood-lane": "Flood Lane", "twin-flood": "Twin Flood", "valve-bash": "Valve Bash",
  "bell-toll": "Bell Toll", "clapper-swing": "Clapper Swing",
  slinger: "Aimed Shot", keeper: "Overhead Swing", lancer: "Spear Thrust",
  bombardier: "Fuse Bomb", charger: "Bull Rush", chanter: "Rune Cross",
};
const compass = [
  [0,-1], [1,-1], [1,0], [1,1], [0,1], [-1,1], [-1,0], [-1,-1],
];
const cardinal = compass.filter(([x,y]) => !x || !y);
const diagonal = compass.filter(([x,y]) => x && y);
const same = (a, b) => a.x === b.x && a.y === b.y;

export function isFloodAttack(attack) {
  return attack === "flood-lane" || attack === "twin-flood";
}

// The north gate feeds each channel from its upstream edge. Rock, water pockets
// and closed doors break a lane. Never offer a flood without a one-step escape.
function planFlood(enemy, hero, map, canStep, occupied) {
  if (!map || Math.max(Math.abs(hero.x - enemy.x), Math.abs(hero.y - enemy.y)) > 6) return null;
  function channel(x) {
    const tiles = [];
    for (let y = 1; y < map.length; y++) {
      const tile = {x, y};
      if (canStep({x,y:y-1}, tile)) tiles.push(tile);
      else if (tiles.length) break;
    }
    return tiles;
  }
  const target = {x:hero.x, y:hero.y};
  const primary = channel(hero.x);
  if (!primary.some(t => same(t, hero))) return null;
  const escapes = compass.map(([dx,dy]) => ({x:hero.x+dx,y:hero.y+dy})).filter(t =>
    t.x !== hero.x && canStep(hero,t) && !occupied(t) && !same(t,enemy) && !"<>".includes(map[t.y][t.x]));
  if (!escapes.length) return null;
  if (enemy.twinFlood) {
    const side = Math.sign(enemy.x - hero.x) || 1;
    for (const offset of [side, -side]) {
      const secondary = channel(hero.x + offset);
      if (secondary.some(t => t.y === hero.y) && escapes.some(t => t.x !== hero.x + offset))
        return {attack:"twin-flood", label:labels["twin-flood"], target, tiles:[...primary,...secondary]};
    }
  }
  return {attack:"flood-lane", label:labels["flood-lane"], target, tiles:primary};
}

export function isCantorAttack(attack) {
  return attack === "frost-chord" || attack === "storm-verse";
}

export function isCairnAttack(attack) {
  return attack === "burial-ring" || attack === "grave-cross";
}

function planCairnAttack(enemy, hero, canStep, occupied, map) {
  const target = {x:hero.x, y:hero.y};
  const distance = (x,y) => Math.max(Math.abs(x-enemy.x), Math.abs(y-enemy.y));
  const radius = distance(hero.x, hero.y);
  if (!radius || radius > 4) return null;
  const escapes = compass.map(([dx,dy]) => ({x:hero.x+dx, y:hero.y+dy})).filter(tile =>
    canStep(hero,tile) && !occupied(tile) && !same(tile,enemy) && !"<>".includes(map[tile.y][tile.x]));
  if (!escapes.length) return null;

  const patterns = enemy.nextCairnAttack === "grave-cross"
    ? ["grave-cross","burial-ring"] : ["burial-ring","grave-cross"];
  for (const attack of patterns) {
    const tiles = [];
    if (attack === "burial-ring") {
      for (let y = enemy.y-radius; y <= enemy.y+radius; y++) {
        for (let x = enemy.x-radius; x <= enemy.x+radius; x++) {
          const tile = {x,y};
          if (distance(x,y) === radius && canStep({x:x-1,y},tile)) tiles.push(tile);
        }
      }
    } else {
      tiles.push(target);
      for (const [dx,dy] of cardinal) {
        const tile = {x:hero.x+dx, y:hero.y+dy};
        if (canStep(hero,tile)) tiles.push(tile);
      }
    }
    if (escapes.some(exit => !tiles.some(tile => same(exit,tile)))) {
      return {attack, label:labels[attack], target, tiles};
    }
  }
  return null;
}

export const isChainAttack = attack => attack === "chain-rake" || attack === "shearfall";

function planChainAttack(enemy, hero, canStep, occupied, map) {
  const dx = hero.x-enemy.x, dy = hero.y-enemy.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 5) return null;
  const forward = Math.abs(dx) > Math.abs(dy) ? {x:Math.sign(dx),y:0} : {x:0,y:Math.sign(dy)};
  const target = {x:hero.x, y:hero.y};
  const tileAt = (depth,side) => ({x:target.x+depth*forward.x-side*forward.y,
    y:target.y+depth*forward.y+side*forward.x});
  const attacks = enemy.nextChainAttack === "shearfall" ? ["shearfall","chain-rake"] : ["chain-rake","shearfall"];
  for (const attack of attacks) {
    const rake = attack === "chain-rake";
    const exits = rake ? [-1,0,1].map(side=>tileAt(-1,side)) : [-1,1].map(side=>tileAt(0,side));
    if (!exits.some(t=>canStep(hero,t) && !occupied(t) && !same(t,enemy) && !"<>".includes(map[t.y][t.x]))) continue;
    const tiles = [];
    for (let depth = rake ? 0 : -2; depth <= (rake ? 1 : 2); depth++) {
      const width = rake ? 3 : Math.abs(depth);
      for (let side = -width; side <= width; side++) {
        const tile = tileAt(depth,side);
        if (canStep({x:tile.x-1,y:tile.y},tile)) tiles.push(tile);
      }
    }
    return {attack,label:labels[attack],target,tiles};
  }
  return null;
}

export function planEnemyAttack(role, enemy, hero, canStep, occupied, map) {
  if (role === "kiln-regent" || role === "briar-matron") return planDeepRiftAttack(role,enemy,hero,canStep,occupied,map);
  if (role === "chaincutter") return planChainAttack(enemy,hero,canStep,occupied,map);
  if (role === "cairn-king") return planCairnAttack(enemy,hero,canStep,occupied,map);
  if (role === "sluice-warden") {
    const flood = planFlood(enemy, hero, map, canStep, occupied);
    if (flood || !canStep(enemy,hero)) return flood;
    const target = {x:hero.x,y:hero.y};
    return {attack:"valve-bash",label:labels["valve-bash"],target,tiles:[target]};
  }
  let attack = role;
  if (role === "bell-keeper") attack = enemy.nextBellAttack ?? "bell-toll";
  if (role === "rime-cantor") attack = enemy.nextCantorAttack ?? "frost-chord";
  if (!Object.hasOwn(labels, attack)) return null;
  const dx = hero.x - enemy.x, dy = hero.y - enemy.y;
  const d = Math.max(Math.abs(dx), Math.abs(dy));
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const aligned = !dx || !dy || Math.abs(dx) === Math.abs(dy);
  const target = { x:hero.x, y:hero.y };
  const tiles = [];
  function ray(from, xStep, yStep, length, bodiesBlock = false) {
    let prev = from;
    for (let i = 0; i < length; i++) {
      const tile = { x:prev.x + xStep, y:prev.y + yStep };
      if (!canStep(prev, tile) || (bodiesBlock && occupied(tile))) break;
      tiles.push(tile);
      prev = tile;
    }
  }

  if (isCantorAttack(attack)) {
    const canEscape = steps => steps.some(([x,y]) => {
      const tile = {x:hero.x+x, y:hero.y+y};
      return canStep(hero,tile) && !same(tile,enemy) && !occupied(tile) && !"<>".includes(map[tile.y][tile.x]);
    });
    if (d > 5) return null;
    if (!canEscape(attack === "frost-chord" ? cardinal : diagonal)) {
      attack = attack === "frost-chord" ? "storm-verse" : "frost-chord";
      if (!canEscape(attack === "frost-chord" ? cardinal : diagonal)) return null;
    }
  }

  switch (attack) {
    case "frost-chord":
      tiles.push(target);
      for (const [x,y] of diagonal) ray(target,x,y,3);
      break;
    case "storm-verse":
      for (let y = target.y-2; y <= target.y+2; y++) {
        for (let x = target.x-2; x <= target.x+2; x++) {
          const tile = {x,y};
          if (((x-target.x) % 2 === 0 || (y-target.y) % 2 === 0) && canStep({x:x-1,y},tile)) tiles.push(tile);
        }
      }
      break;
    case "bell-toll": {
      if (d > 5 || !d) break;
      const horizontal = Math.abs(dy) >= Math.abs(dx);
      tiles.push(target);
      for (const sign of [-1, 1]) ray(target, horizontal ? sign : 0, horizontal ? 0 : sign, 2);
      break;
    }
    case "slinger":
      if (d <= 4) tiles.push(target);
      break;
    case "clapper-swing":
    case "keeper": {
      if (d !== 1) break;
      const face = compass.findIndex(([x,y]) => x === sx && y === sy);
      for (const offset of [-1,0,1]) {
        const [x,y] = compass[(face + offset + 8) % 8];
        ray(enemy, x, y, 1);
      }
      break;
    }
    case "lancer":
    case "charger":
      if (aligned) ray(enemy, sx, sy, role === "lancer" ? 2 : 3, role === "charger");
      break;
    case "bombardier":
      if (d <= 4) {
        tiles.push(target);
        for (const [x,y] of cardinal) ray(target, x, y, 1);
      }
      break;
    case "chanter":
      if (d <= 4 && aligned) {
        for (const [x,y] of dx && dy ? diagonal : cardinal) ray(enemy, x, y, 4);
      }
      break;
  }
  return tiles.some(tile => same(tile, hero)) ? {attack, label:labels[attack], target, tiles} : null;
}

export function recoversAfter(attack) {
  return Boolean(deepRiftCue(attack)) || isChainAttack(attack) || isCantorAttack(attack) || isCairnAttack(attack) || isFloodAttack(attack) || attack === "valve-bash" || attack === "clapper-swing" || attack === "keeper" || attack === "charger" || attack === "bombardier";
}
