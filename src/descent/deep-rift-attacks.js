const attacks = {
  "furnace-lanes": ["Furnace Lanes", "Step left or right off the vents"],
  "cross-draft": ["Cross Draft", "Step up or down off the vents"],
  "root-line": ["Root Line", "Step across the branching roots"],
  "thorn-fold": ["Thorn Fold", "Step through the open side of the hedge"],
};

export const deepRiftCue = attack => attacks[attack]?.[1];
const neighbors = [[0,-1], [1,-1], [1,0], [1,1], [0,1], [-1,1], [-1,0], [-1,-1]];
const near = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const same = (a,b) => a.x === b.x && a.y === b.y;

function furnaceTiles(attack, target, canStep) {
  const vertical = attack === "furnace-lanes";
  const tiles = [];
  for (const side of [-2,0,2]) {
    const center = {x:target.x + (vertical ? side : 0), y:target.y + (vertical ? 0 : side)};
    if (!canStep({x:center.x-1,y:center.y},center)) continue;
    tiles.push(center);
    for (const direction of [-1,1]) {
      let from = center;
      for (let n=0; n<3; n++) {
        const next = {x:from.x + (vertical ? 0 : direction), y:from.y + (vertical ? direction : 0)};
        if (!canStep(from,next)) break;
        tiles.push(next);
        from = next;
      }
    }
  }
  return tiles;
}

function rootTiles(attack, boss, hero, canStep, openSide) {
  const dx = boss.x-hero.x, dy = boss.y-hero.y;
  const x = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
  const y = x ? 0 : Math.sign(dy);
  const tiles = [];
  for (let side=-2; side<=2; side++) {
    for (let depth=-2; depth<=2; depth++) {
      // A fork travels toward the hero. The second pattern grows into a hedge
      // with a full three-cell mouth, so the exit remains visible under figures.
      const grows = attack === "root-line" ? depth === Math.abs(side) :
        Math.abs(side) === 2 || depth * openSide <= 0;
      if (!grows) continue;
      const tile = {x:hero.x+x*depth-y*side, y:hero.y+y*depth+x*side};
      if (canStep({x:tile.x-1,y:tile.y},tile)) tiles.push(tile);
    }
  }
  return tiles;
}

export function planDeepRiftAttack(role, boss, hero, canStep, occupied, map) {
  if (near(boss,hero) > 5 || same(boss,hero)) return null;
  const exits = neighbors.map(([dx,dy]) => ({x:hero.x+dx,y:hero.y+dy})).filter(t =>
    canStep(hero,t) && !same(t,boss) && !occupied(t) && !"<>".includes(map[t.y][t.x]));
  if (!exits.length) return null;
  const target = {x:hero.x,y:hero.y};
  const kiln = role === "kiln-regent";
  const choices = kiln ? ["furnace-lanes","cross-draft"] : ["root-line","thorn-fold"];
  if (boss.nextDeepAttack === choices[1]) choices.reverse();
  for (const attack of choices) {
    for (const openSide of attack === "thorn-fold" ? [1,-1] : [1]) {
      const tiles = kiln ? furnaceTiles(attack,target,canStep) : rootTiles(attack,boss,hero,canStep,openSide);
      if (exits.some(exit => !tiles.some(t => same(t,exit)))) {
        return {attack,label:attacks[attack][0],target,tiles};
      }
    }
  }
  return null;
}

export function releaseDeepRiftAttack(state, boss, attack, canStep, occupied, events) {
  if (!deepRiftCue(attack)) return;
  if (boss.kind === "briar-matron") {
    boss.nextDeepAttack = attack === "root-line" ? "thorn-fold" : "root-line";
    return;
  }
  boss.nextDeepAttack = attack === "furnace-lanes" ? "cross-draft" : "furnace-lanes";
  let newt = state.mine.enemies.find(e => e.kilnTether === boss.id && e.hp > 0);
  if (!newt && !boss.ventedNewt) {
    const tile = neighbors.map(([dx,dy]) => ({x:boss.x+dx, y:boss.y+dy}))
      .filter(t => canStep(boss,t) && !same(t,state.hero) && !occupied(t) && !"<>".includes(state.mine.map[t.y][t.x]))
      .sort((a,b) => near(a,state.hero)-near(b,state.hero))[0];
    if (!tile) return;
    const hp = Math.max(5,Math.ceil(boss.maxHp / 5));
    newt = {...tile,id:boss.id+"-newt",kind:"glassworks-rat",name:"Cinder Newt",hp,maxHp:hp,
      kilnTether:boss.id,recovering:true};
    state.mine.enemies.push(newt);
    boss.ventedNewt = true;
  }
  if (newt) {
    newt.burning = {turn:state.turn,remaining:2,damage:Math.max(1,newt.burning?.damage ?? 0)};
    events.push({type:"ignite",target:newt.id,name:newt.name,via:"kiln",x:newt.x,y:newt.y});
  }
}

export function removeKilnNewt(state, boss, events) {
  if (!boss.ventedNewt) return;
  const newt = state.mine.enemies.find(e => e.kilnTether === boss.id);
  if (!newt) return;
  newt.hp = 0;
  state.mine.enemies = state.mine.enemies.filter(e => e !== newt);
  events.push({type:"vent-closed",target:newt.id,name:newt.name,x:newt.x,y:newt.y});
}
