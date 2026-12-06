// Totals use enemy Life actually removed. Overkill, failed actions and damage
// to the hero never inflate a source's share.
const labels = {
  collision:"Hook collisions", weapon:"Weapon strikes", spells:"Spells", thorns:"Thorns", fire:"Burn and detonation",
  frost:"Ice shards", lightning:"Chain Lightning", cleave:"Cleave", undertow:"Undertow", fork:"Forked arrows"
};
const sourceByHit = {
  collision:"collision", weapon:"weapon", critical:"weapon", thorns:"thorns", thornburst:"thorns", "thorn-pierce":"thorns", "forked-arrow":"fork", burn:"fire",
  blast:"fire", shard:"frost", lightning:"lightning", cleave:"cleave", undertow:"undertow"
};

export function countHaulHit(haul, hit, lifeBefore) {
  const source = hit.spellId ? "spells" : sourceByHit[hit.kind];
  if (!source) return;
  const combat = haul.combat ??= {damage:{}, kills:0, thornsKills:0, longestChain:0};
  combat.damage[source] = (combat.damage[source] ?? 0) + Math.min(lifeBefore,hit.amount);
  if (lifeBefore <= hit.amount) {
    combat.kills++;
    if (source === "thorns") combat.thornsKills++;
  }
}

export function haulCombatSummary(combat) {
  if (!combat) return null;
  const ranked = Object.entries(combat.damage).filter(([key,n]) => labels[key] && n > 0).sort((a,b) => b[1]-a[1]);
  if (!ranked.length) return null;
  const [[source,amount]] = ranked;
  const standout = combat.longestChain >= 2 ? combat.longestChain + "-foe detonation chain" :
    combat.thornsKills > 0 ? combat.thornsKills + (combat.thornsKills===1 ? " thorns kill" : " thorns kills") :
    labels[source] + " · " + amount + " damage";
  const stats = [
    ["Kills",combat.kills], ["Thorns kills",combat.thornsKills],
    ["Longest detonation chain",combat.longestChain + (combat.longestChain === 1 ? " foe" : " foes")],
    ...ranked.map(([key,n]) => [labels[key],n + " damage"])
  ];
  return {standout,stats};
}
