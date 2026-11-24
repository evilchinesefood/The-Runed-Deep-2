// Threatened cells are captured when an enemy raises its weapon. The same
// cells drive the board overlay, saved campaign and eventual damage check.
const labels = {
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

export function planEnemyAttack(role, enemy, hero, canStep, occupied) {
  const attack = role === "bell-keeper" ? enemy.nextBellAttack ?? "bell-toll" : role;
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

  switch (attack) {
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
  return attack === "clapper-swing" || attack === "keeper" || attack === "charger" || attack === "bombardier";
}
