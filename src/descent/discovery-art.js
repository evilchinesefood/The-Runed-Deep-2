import { box, shape, stroke } from "./pixels.js";

function rack(c, claimed) {
  for (const x of [5, 24]) {
    box(c, x, 8, 4, 18, "#382e26");
    box(c, x, 8, 2, 17, "#8c6848");
    box(c, x - 1, 25, 5, 2, "#433831");
  }
  box(c, 4, 11, 24, 5, "#664a35");
  box(c, 4, 11, 24, 1, "#c09a64");
  box(c, 6, 21, 20, 3, "#71553c");
  for (const x of [9, 15, 21]) box(c, x, 12, 2, 2, "#d3bc88");
  if (claimed) return;
  stroke(c, 9, 23, 15, 6, "#322923", 3);
  stroke(c, 9, 23, 15, 6, "#c29562", 2);
  shape(c, [[10,5],[14,4],[19,5],[22,8],[24,12],[19,9],[15,8],[10,8],[7,10]], "#748e94");
  stroke(c, 10, 5, 17, 5, "#e0e2cc");
  stroke(c, 16, 5, 22, 8, "#aec3bc");
}

function salvage(c, claimed) {
  shape(c, [[1,25],[8,18],[14,18],[20,22],[29,21],[32,25],[24,28],[6,28]], "#534c43");
  shape(c, [[5,24],[10,18],[14,19],[16,23],[11,26]], "#8b8271");
  shape(c, [[17,25],[23,19],[29,22],[28,25]], "#706a60");
  stroke(c, 6, 19, 24, 26, "#5d4632", 3);
  stroke(c, 6, 19, 23, 25, "#9a7852");
  if (claimed) return;
  // The open ore skip sits askew between the fallen timbers.
  shape(c, [[4,13],[19,9],[28,13],[12,18]], "#c28c5c");
  shape(c, [[7,13],[18,11],[23,13],[12,16]], "#3c3e3c");
  shape(c, [[4,14],[12,18],[12,24],[6,21]], "#73503c");
  shape(c, [[12,18],[28,13],[26,20],[12,24]], "#a16646");
  for (const x of [15, 22]) stroke(c, x, 17 - (x === 22 ? 2 : 0), x - 1, 21 - (x === 22 ? 2 : 0), "#43565a", 2);
  for (const [x,y] of [[9,12],[14,11],[19,10]]) {
    box(c, x, y, 4, 3, "#768f90");
    box(c, x, y, 3, 1, "#cbd1b8");
  }
}

function strongbox(c, claimed) {
  shape(c, [[3,14],[8,10],[25,10],[29,14],[27,25],[5,25]], "#293237");
  box(c, 5, 16, 22, 8, "#684643");
  box(c, 6, 17, 19, 2, "#985b51");
  if (claimed) {
    box(c, 5, 7, 21, 7, "#495452");
    box(c, 7, 8, 17, 4, "#333633");
    box(c, 7, 14, 17, 3, "#242927");
  } else {
    shape(c, [[4,14],[8,9],[24,9],[28,14],[26,16],[5,16]], "#915b50");
    box(c, 8, 9, 16, 1, "#ce9173");
  }
  for (const x of [7, 23]) {
    box(c, x, claimed ? 15 : 12, 3, claimed ? 9 : 12, "#778582");
    box(c, x, 21, 2, 1, "#b8c2ad");
  }
  if (!claimed) {
    box(c, 14, 14, 5, 6, "#dfb269");
    box(c, 16, 16, 1, 3, "#59432a");
  }
}

const painters = { "tool-rack": rack, salvage, strongbox };

export function drawDiscovery(c, cache) {
  const paint = painters[cache.kind];
  if (!paint) return false;
  c.save();
  c.translate(cache.x * 32, cache.y * 32);
  box(c, 4, 24, 25, 3, "#242a27");
  paint(c, cache.claimed);
  c.restore();
  return true;
}
