import { dressDiscoveries } from "./discoveries.js";
import { getMineTheme, MINE_SEQUENCE } from "./mine-themes.js";

// Start with a connected graph of workings. Cells keep unrelated workings apart;
// their contents, outlines, bearings, passages and optional connections vary.
const adjacent = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const key = (x, y) => x + "," + y;

const plans = {
  chainworks: ["The return sheaves", "Double fall", "Haulage circuit"],
  saltwake: ["Ebb terraces", "The tidal hook", "Double strand"],
  gloamvault: ["Bullion sidings", "Die exchanges", "Counting circuit"],
  stormroot: ["Taproot forks", "Sapwater bend", "Interwoven boughs"],
  observatory: ["Meridian hall", "Twin apertures", "Zodiac court"],
  glassworks: ["Furnace line", "Quenching bays", "Casting galleries"],
  branch: ["Haul road", "Shaft junction", "Open excavation"],
  processional: ["Processional way", "Crossing hall", "Burial circuit"],
  cloister: ["Pilgrims’ court", "Twin chapels", "Outer ambulatory"],
};

function workingGraph(random, network, planIndex, compact) {
  const family = plans[network] ? network : "branch";
  const variant = planIndex ?? random(3);
  const cells = [];
  const edges = [];
  const crosscuts = [];
  const add = (col, row, parent) => {
    const id = cells.length;
    cells.push({ col, row });
    if (parent !== undefined) edges.push([parent, id]);
    return id;
  };
  const extend = (parent, dx, dy) =>
    add(cells[parent].col + dx, cells[parent].row + dy, parent);

  if (compact) {
    add(0,0);
    extend(0,1,0);
    const [dx,dy] = [[1,0],[0,1],[0,-1]][variant];
    extend(1,dx,dy);
  } else if (network === "chainworks") {
    // The winch floor leads around the head of a shaft to its far landing.
    // Service galleries either hang blind or return across the hoist.
    const shaft = [[0,0],[1,0],[2,0],[2,1],[2,2],[1,2],[0,2]];
    shaft.forEach(([col,row],i) => add(col,row,i ? i-1 : undefined));
    const service = extend(1,0,1);
    extend(4,1,0);
    if (variant >= 1) crosscuts.push([service,5]);
    if (variant === 2) crosscuts.push([service,3]);
  } else if (network === "saltwake") {
    // A crooked shoreline steps down through two coves. Dry shelves either
    // lead to a blind inlet or rejoin the next stretch above the brine.
    const shore = [[0,0], [1,0], [1,1], [2,1], [2,2], [3,2]];
    shore.forEach(([col, row], i) => add(col, row, i ? i - 1 : undefined));
    const upperShelf = extend(1, 1, 0), lowerShelf = extend(3, 1, 0);
    extend(2, -1, 0);
    if (variant >= 1) crosscuts.push([upperShelf, 3]);
    if (variant === 2) crosscuts.push([lowerShelf, 5]);
  } else if (network === "gloamvault") {
    // Two long bullion sidings feed a scale house at their shared throat.
    // Cross routes through the die rooms open in the later plans.
    const gate = add(1, 0), scaleHouse = extend(gate, 0, 1);
    const west = extend(scaleHouse, -1, 0), east = extend(scaleHouse, 1, 0);
    const westBay = extend(west, 0, 1), eastBay = extend(east, 0, 1);
    const strongroom = extend(westBay, 0, 1);
    extend(eastBay, 0, 1);
    if (variant >= 1) {
      const exchange = extend(westBay, 1, 0);
      crosscuts.push([exchange, eastBay]);
      if (variant === 2) {
        const vaultWalk = extend(strongroom, 1, 0);
        crosscuts.push([vaultWalk, exchange]);
      }
    }
  } else if (network === "stormroot") {
    // Two crooked roots fork away from the trunk; later plans reconnect one
    // or both tips to a flooded chamber behind the fork.
    const trunk = add(0, 0), fork = extend(trunk, 1, 0);
    const north = extend(fork, 0, -1), south = extend(fork, 0, 1);
    const crown = extend(fork, 1, 0);
    const upper = extend(north, 1, 0), lower = extend(south, 1, 0);
    if (variant !== 0) crosscuts.push([upper, crown]);
    if (variant === 2) crosscuts.push([lower, crown]);
    else extend(lower, 0, 1);
  } else if (network === "observatory") {
    // An axial nave climbs to the viewing hall. The side instruments have
    // separate galleries; the zodiac plan joins both back to the meridian.
    const gate = add(1, 2), hub = extend(gate, 0, -1), summit = extend(hub, 0, -1);
    const west = extend(hub, -1, 0), east = extend(hub, 1, 0);
    const leftEye = extend(west, 0, -1), rightEye = extend(east, 0, -1);
    if (variant === 0) extend(summit, 0, -1);
    if (variant >= 1) crosscuts.push([leftEye, summit]);
    if (variant === 2) crosscuts.push([rightEye, summit]);
  } else if (network === "glassworks") {
    // Parallel hot and cold aisles join at one, two or three crossings.
    for (let x = 0; x < 3; x++) add(x, 0, x ? x - 1 : undefined);
    const junction = variant === 0 ? 1 : 0;
    const cold = extend(junction, 0, 1);
    if (junction === 1) {
      extend(cold, -1, 0);
      extend(cold, 1, 0);
    } else {
      const middle = extend(cold, 1, 0);
      const end = extend(middle, 1, 0);
      crosscuts.push([end, 2]);
      if (variant === 2) crosscuts.push([middle, 1]);
    }
    extend(1, 0, -1);
  } else if (network === "cloister") {
    // Two arcades enclose a court of solid ice. Every chapel hangs off the
    // perimeter. Neither the stairs nor an attached cell crosses the court.
    const court = [[0,0], [1,0], [2,0], [2,1], [2,2], [1,2], [0,2], [0,1]];
    court.forEach(([col, row], i) => add(col, row, i > 0 ? i - 1 : undefined));
    crosscuts.push([7, 0]);
    if (variant === 0) {
      const cell = extend(0, -1, 0);
      extend(cell, 0, 1);
    } else if (variant === 1) {
      extend(3, 1, 0);
      extend(7, -1, 0);
    } else {
      const outer = extend(0, 0, -1);
      const gallery = extend(outer, 1, 0);
      crosscuts.push([gallery, 1]);
      extend(4, 1, 0);
    }
  } else if (variant === 0) {
    // A long spine with short sidings. Reaching a side chamber means
    // leaving the fast route and returning to the same junction.
    const length = 4 + random(2);
    for (let x = 0; x < length; x++) add(x, 0, x ? x - 1 : undefined);
    const sites = shuffled(cells.map((_, i) => i), random);
    const side = random(2) ? 1 : -1;
    extend(sites[0], 0, side);
    extend(sites[1], 0, -side);
    if (random(2)) extend(sites[2], 0, side);
  } else {
    // All four arms open onto a common working. In an excavation the
    // corner galleries reconnect the arms around that broad central floor.
    const center = add(0, 0);
    const bearings = shuffled(adjacent, random);
    for (const [dx, dy] of bearings) extend(center, dx, dy);
    if (variant === 1) {
      const [dx, dy] = bearings[0];
      extend(1, dx, dy);
    } else {
      for (const sign of [-1, 1]) {
        const horizontal = cells.findIndex(c => c.col === sign);
        const vertical = cells.findIndex(c => c.row === sign);
        const corner = extend(horizontal, 0, sign);
        crosscuts.push([corner, vertical]);
      }
    }
  }
  const transpose = random(2), mirror = random(2) ? 1 : -1;
  for (const cell of cells) {
    if (transpose) [cell.col, cell.row] = [cell.row, cell.col];
    cell.col *= mirror;
  }
  const minCol = Math.min(...cells.map((c) => c.col));
  const minRow = Math.min(...cells.map((c) => c.row));
  for (const cell of cells) {
    cell.col -= minCol;
    cell.row -= minRow;
  }
  return {
    plan: plans[family][variant],
    planId: (family === "cloister" ? ["court", "chapels", "ambulatory"] : ["spine", "hub", "loop"])[variant],
    cells,
    edges: [...edges, ...crosscuts],
    cols: 1 + Math.max(...cells.map((c) => c.col)),
    rows: 1 + Math.max(...cells.map((c) => c.row)),
  };
}

function cutChamber(grid, room, random) {
  const { x, y, w, h, shape } = room;
  if (shape === "cavern") {
    // A forked face, diagonal pocket and crescent shelf each keep a clear
    // center for the passages. Bays can face any side of the working.
    const mirrorX = random(2),
      mirrorY = random(2);
    const grit = (random(101) - 50) / 1000;
    const outlines = [
      [
        [0.38, 0.49, 0.32, 0.46],
        [0.71, 0.29 + grit, 0.29, 0.24],
        [0.68, 0.72 - grit, 0.28, 0.27],
      ],
      [
        [0.25, 0.25, 0.24, 0.22],
        [0.44, 0.44, 0.29, 0.26],
        [0.66, 0.65, 0.29, 0.25 + grit],
        [0.79, 0.77, 0.18, 0.20],
      ],
      [
        [0.41, 0.31, 0.40, 0.20],
        [0.65, 0.48, 0.29, 0.34],
        [0.62, 0.75, 0.32, 0.20 + grit],
      ],
    ];
    const lobes = outlines[random(outlines.length)];
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) {
        const u = (mirrorX ? w - 1 - dx : dx) / (w - 1),
          v = (mirrorY ? h - 1 - dy : dy) / (h - 1);
        if (
          lobes.some(
            ([a, b, rx, ry]) => ((u - a) / rx) ** 2 + ((v - b) / ry) ** 2 <= 1,
          )
        )
          grid[y + dy][x + dx] = ".";
      }
    return;
  }
  if (shape === "hall") {
    // A central nave with opposed recesses and stone piers. Keep the central
    // axis and its two return aisles continuous for enemies and the player.
    for (let dy = 1; dy < h - 1; dy++)
      for (let dx = 0; dx < w; dx++) {
        const inNave = dy >= 3 && dy < h - 3;
        const niche = (dx + 1) % 5 <= 2 && dx > 0 && dx < w - 1;
        if (inNave || niche) grid[y + dy][x + dx] = ".";
      }
    for (const dx of [3, w - 4])
      for (const dy of [room.cy - 2, room.cy + 2]) grid[dy][x + dx] = "#";
    return;
  }
  const notchEast = random(2) === 1,
    notchNorth = random(2) === 1;
  for (let dy = 0; dy < h; dy++) {
    // Hewn side rooms have a straight storage wall and a recessed corner.
    let left = Math.min(dy, h - 1 - dy) === 0 ? 1 : 0;
    let right = (notchNorth ? dy : h - 1 - dy) < Math.ceil(h / 2) ? 2 : 0;
    if (!notchEast) [left, right] = [right, left];
    for (let dx = left; dx < w - right; dx++) grid[y + dy][x + dx] = ".";
  }
}

function cutHoistShaft(grid, room, random) {
  const width = 3 + random(2);
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.cx - 1; x < room.cx - 1 + width; x++) {
      if (grid[y][x] === ".") grid[y][x] = y === room.cy ? "=" : "w";
    }
  }
}

function flood(grid, room, random) {
  const phase = random(6);
  for (let y = room.y; y < room.y + room.h; y++) {
    const shift = Math.round(Math.sin((y - room.y + phase) * 0.65));
    const x = room.cx + shift;
    for (let dx = 0; dx < 2; dx++) {
      if (grid[y][x + dx] === ".") grid[y][x + dx] = y === room.cy ? "=" : "w";
    }
  }
}

// Offset a passage mouth along an open aisle. A centerline through a broad
// chamber stays useful without every doorway lining up across the room.
function passageMouth(grid, room, horizontal, random) {
  const center = { x: room.cx, y: room.cy };
  if (room.shape === "hall") return center;
  const sites = [center];
  for (const direction of [-1, 1])
    for (let n = 1; n <= 2; n++) {
      const x = center.x + (horizontal ? 0 : direction * n);
      const y = center.y + (horizontal ? direction * n : 0);
      if (!".r=".includes(grid[y][x])) break;
      sites.push({ x, y });
    }
  return sites[random(sites.length)];
}

function corridor(grid, a, b, horizontal, rail, random) {
  const axis = horizontal ? "cx" : "cy";
  if (a[axis] > b[axis]) [a, b] = [b, a];
  const from = horizontal ? a.x + a.w : a.y + a.h;
  const to = horizontal ? b.x : b.y;
  const bend = from + random(Math.max(1, to - from));
  const spine = [];
  const start = passageMouth(grid, a, horizontal, random);
  const end = passageMouth(grid, b, horizontal, random);
  let { x, y } = start;
  function line(tx, ty) {
    while (x !== tx || y !== ty) {
      x += Math.sign(tx - x);
      y += Math.sign(ty - y);
      const old = grid[y][x];
      grid[y][x] =
        old === "w" || old === "=" ? "=" : rail ? "r" : ".";
      spine.push({ x, y });
    }
  }
  if (horizontal) {
    line(bend, y);
    line(bend, end.y);
  } else {
    line(x, bend);
    line(end.x, bend);
  }
  line(end.x, end.y);
  return spine;
}

function doorSite(grid, x, y) {
  if (!".r".includes(grid[y][x])) return false;
  const open = (dx, dy) => ".r".includes(grid[y + dy][x + dx]);
  return (
    (open(-1, 0) &&
      open(1, 0) &&
      grid[y - 1][x] === "#" &&
      grid[y + 1][x] === "#") ||
    (open(0, -1) &&
      open(0, 1) &&
      grid[y][x - 1] === "#" &&
      grid[y][x + 1] === "#")
  );
}

function distances(grid, room, avoid = -1) {
  const dist = new Int16Array(grid.length * grid[0].length).fill(-1);
  const w = grid[0].length,
    start = room.cy * w + room.cx;
  const todo = [start];
  dist[start] = 0;
  for (let i = 0; i < todo.length; i++) {
    const p = todo[i],
      x = p % w,
      y = Math.floor(p / w);
    // Crossing the down stair leaves the floor, so it cannot be a detour.
    if (grid[y][x] === ">") continue;
    for (const [dx, dy] of adjacent) {
      const nx = x + dx,
        ny = y + dy,
        n = ny * w + nx;
      if (n === avoid || dist[n] >= 0 || "#w".includes(grid[ny][nx])) continue;
      dist[n] = dist[p] + 1;
      todo.push(n);
    }
  }
  return dist;
}

function landmark(grid, room, kind, random, opening) {
  const sites = [];
  for (let y = room.y - 1; y < room.cy; y++) {
    for (let x = room.x + 1; x < room.x + room.w - 1; x++) {
      if (!".r".includes(grid[y + 1][x])) continue;
      if (
        [-1, 0, 1].every(
          (dx) => grid[y][x + dx] === "#" && grid[y - 1]?.[x + dx] === "#",
        )
      ) {
        sites.push({ kind, x, y });
      }
    }
  }
  if (!sites.length) return null;
  if (opening) {
    sites.sort(
      (a, b) =>
        Math.abs(a.x - room.cx + 1) - Math.abs(b.x - room.cx + 1) || b.y - a.y,
    );
    return sites[0];
  }
  return sites[random(sites.length)];
}

function shuffled(items, random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function separation(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

function roomSites(room, accept) {
  const sites = [];
  for (let y = room.y; y < room.y + room.h; y++)
    for (let x = room.x; x < room.x + room.w; x++)
      if (accept(x, y)) sites.push({ x, y });
  return sites;
}

function prospectTiles(mouth, dx, dy, reach, hook) {
  const tiles = [];
  for (let i = 1; i <= reach; i++) {
    tiles.push({ x: mouth.x + dx * i, y: mouth.y + dy * i });
  }
  const elbow = tiles.at(-1);
  for (let i = 1; i <= Math.abs(hook); i++) {
    const n = i * Math.sign(hook);
    tiles.push({ x: elbow.x - dy * n, y: elbow.y + dx * n });
  }
  return tiles;
}

// A prospect shaft may turn once in virgin rock. The ring of untouched rock
// keeps its cache a genuine out-and-back, even on a floor with two crosscuts.
function prospect(grid, room, occupied, random) {
  const mouths = roomSites(room, (x, y) =>
    ".r".includes(grid[y][x]) &&
    !occupied.has(key(x, y)) &&
    adjacent.some(([dx, dy]) => grid[y + dy][x + dx] === "#")
  );
  for (const mouth of shuffled(mouths, random)) {
    for (const [dx, dy] of shuffled(adjacent, random)) {
      const bearing = random(2) ? 1 : -1;
      const patterns = [
        [3 + random(3), 2 * bearing],
        [4 + random(3), 0],
        [3, 0],
      ];
      for (const [reach, hook] of patterns) {
        const tiles = prospectTiles(mouth, dx, dy, reach, hook);
        const virgin = tiles.every(({ x, y }) =>
          grid[y]?.[x] === "#" &&
          adjacent.every(([ax, ay]) =>
            grid[y + ay]?.[x + ax] === "#" ||
            (x + ax === mouth.x && y + ay === mouth.y)
          )
        );
        if (!virgin) continue;
        // A later prospect must not branch from inside this one.
        for (const tile of tiles) {
          grid[tile.y][tile.x] = ".";
          occupied.add(key(tile.x, tile.y));
        }
        return { mouth, cache: { ...tiles.at(-1), claimed: false } };
      }
    }
  }
  return null;
}

function sideWorkings(grid, byDistance, occupied, random) {
  const wanted = 1 + random(2);
  const shafts = [];
  // Start away from either stair. Edge rooms are available on tight layouts.
  const rooms = [
    ...shuffled(byDistance.slice(1, -1), random),
    byDistance.at(-1),
    byDistance[0],
  ];
  for (const room of rooms) {
    const shaft = prospect(grid, room, occupied, random);
    if (!shaft) continue;
    shafts.push({ ...shaft, room });
    if (shafts.length === wanted) break;
  }
  return shafts;
}

// A crosscut rejoins two workings already linked by another passage. Only
// arm it if both ends still connect to the entry with the hazard sealed off.
function crosscutTrap(grid, crosscuts, entry, occupied, random) {
  const width = grid[0].length;
  for (const passage of shuffled(crosscuts, random)) {
    const sites = passage.filter(({ x, y }) =>
      doorSite(grid, x, y) &&
      !occupied.has(key(x, y)) &&
      separation({ x, y }, entry) > 6
    );
    for (const p of shuffled(sites, random)) {
      const d = distances(grid, { cx: entry.x, cy: entry.y }, p.y * width + p.x);
      const openEnds = adjacent.filter(([dx, dy]) =>
        grid[p.y + dy][p.x + dx] !== ">" &&
        d[(p.y + dy) * width + p.x + dx] >= 0
      );
      if (openEnds.length === 2) return p;
    }
  }
  return null;
}

function layTraps(grid, rooms, shafts, entry, crosscuts, occupied, kind, random) {
  const traps = [];
  const shortcut = crosscutTrap(grid, crosscuts, entry, occupied, random);
  if (shortcut) {
    traps.push({ ...shortcut, kind, spent: false });
    occupied.add(key(shortcut.x, shortcut.y));
  }
  // A complete dry ring lets the hero sidestep even with cardinal movement.
  // Prefer the approach to a cache, then another chamber on the way down.
  const targets = [
    ...shafts.map(({ room, mouth }) => ({ room, aim: mouth })),
    ...shuffled(rooms.slice(1), random).map((room) => ({
      room,
      aim: { x: room.cx, y: room.cy },
    })),
  ];
  const usedRooms = new Set();
  for (const { room, aim } of targets) {
    if (usedRooms.has(room)) continue;
    const sites = roomSites(room, (x, y) => {
      if (!".r".includes(grid[y][x]) || occupied.has(key(x, y))) return false;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (!".r=".includes(grid[y + dy][x + dx])) return false;
      return traps.every(trap => separation(trap, { x, y }) > 3);
    });
    if (!sites.length) continue;
    const choices = shuffled(sites, random).sort(
      (a, b) => separation(a, aim) - separation(b, aim),
    );
    const site = choices[0];
    traps.push({ ...site, kind, spent: false });
    occupied.add(key(site.x, site.y));
    usedRooms.add(room);
    if (traps.length === 2) break;
  }
  return traps;
}

function wallProps(grid, rooms, protectedSites, kinds, random) {
  const props = [];
  if (!kinds.length) return props;
  const palette = shuffled(kinds, random);
  for (const room of shuffled(rooms, random)) {
    const sites = [];
    for (let y = room.y - 1; y < room.y + room.h; y++)
      for (let x = room.x; x < room.x + room.w; x++) {
        if (grid[y][x] !== "#" || !".r".includes(grid[y + 1][x])) continue;
        const p = { x, y };
        if (
          protectedSites.every((site) => separation(site, p) > 2) &&
          props.every((site) => separation(site, p) > 4)
        ) sites.push(p);
      }
    if (sites.length) {
      props.push({
        ...sites[random(sites.length)],
        kind: palette[props.length % palette.length],
      });
    }
  }
  return props;
}

export function mineLayout(random, style = MINE_SEQUENCE[0], planIndex, compact = false) {
  const theme = getMineTheme(style);
  const { network, caverns, flooded, rail } = theme.layout;
  const { plan, planId, cells, edges, cols, rows } = workingGraph(random, network, planIndex, compact);
  const cellW = 19 + random(3),
    cellH = 15 + random(3);
  const grid = Array.from({ length: rows * cellH + 6 }, () =>
    Array(cols * cellW + 6).fill("#"),
  );
  const hallIndex = {processional:0, observatory:2, gloamvault:4, chainworks:4}[network];
  const rooms = cells.map(({ col, row }, i) => {
    const shape = i === hallIndex
        ? "hall"
        : i === 0 || i === 2 || (i > 2 && random(5) < caverns)
          ? "cavern"
          : "room";
    const w =
      shape === "hall"
        ? 15
        : shape === "cavern"
          ? (planId === "loop" && i === 0 ? 17 : 13 + random(4))
          : 7 + random(3);
    const h =
      shape === "hall"
        ? 11
        : shape === "cavern"
          ? (planId === "loop" && i === 0 ? 13 : 10 + random(3))
          : 5 + random(3);
    const x = 4 + col * cellW + random(cellW - w - 1);
    const y = 4 + row * cellH + random(cellH - h - 1);
    const room = {
      x,
      y,
      w,
      h,
      cx: x + Math.floor(w / 2),
      cy: y + Math.floor(h / 2),
      shape,
    };
    cutChamber(grid, room, random);
    return room;
  });
  // A dry side room is the entry. Place the exit in a distant working after
  // digging the connecting routes, so bends and shortcuts count in the choice.
  const edgeRooms = rooms
    .map((_, i) => i)
    .filter((i) => edges.filter((e) => e.includes(i)).length === 1);
  const entryIndex = (edgeRooms.length ? edgeRooms : rooms.map((_, i) => i))[
    random(edgeRooms.length || rooms.length)
  ];
  const first = rooms[entryIndex];
  if (flooded) {
    const wet = rooms
      .filter((r) => r !== first)
      .sort((a, b) => b.w * b.h - a.w * a.h);
    const cut = network === "chainworks" ? cutHoistShaft : flood;
    cut(grid, wet[0], random);
    if (wet[1].shape === "cavern") cut(grid, wet[1], random);
  }
  const spines = edges.map(([a, b]) =>
    corridor(
      grid,
      rooms[a],
      rooms[b],
      cells[a].row === cells[b].row,
      rail,
      random,
    ),
  );
  const entry = { x: first.cx - 1, y: first.cy };
  // The first rat stands in a clear, straight lane three tiles from the stairs.
  const rat = { x: first.cx + 2, y: first.cy, kind: "rat" };
  for (let x = entry.x; x <= rat.x; x++) grid[entry.y][x] = ".";
  for (const spine of spines) {
    const choices = spine.filter(({ x, y }) =>
      doorSite(grid, x, y) && !(y === entry.y && x >= entry.x && x <= rat.x)
    );
    if (choices.length) {
      const door = choices[random(choices.length)];
      grid[door.y][door.x] = "+";
    }
  }
  const d = distances(grid, first),
    width = grid[0].length;
  // Water can leave a sliver of dry bank stranded against a concave wall.
  // Submerge those isolated sandbars before placing any loot or inhabitants.
  if (flooded) {
    for (let y = 1; y < grid.length - 1; y++)
      for (let x = 1; x < width - 1; x++) {
        if (d[y * width + x] === -1 && grid[y][x] !== "#") grid[y][x] = "w";
      }
  }
  const byDistance = rooms
    .slice()
    .sort((a, b) => d[a.cy * width + a.cx] - d[b.cy * width + b.cx]);
  const last = byDistance.at(-1);
  // Exit stairs belong on solid ground, even when the far chamber is flooded.
  let exit = { x: last.cx, y: last.cy },
    exitDistance = -1;
  for (let y = last.y; y < last.y + last.h; y++)
    for (let x = last.x; x < last.x + last.w; x++) {
      if (".r".includes(grid[y][x]) && d[y * width + x] > exitDistance) {
        exitDistance = d[y * width + x];
        exit = { x, y };
      }
    }
  const spawns = [rat];
  const occupied = new Set([
    key(entry.x, entry.y),
    key(exit.x, exit.y),
    key(rat.x, rat.y),
  ]);
  function spot(room) {
    const options = [];
    for (let y = room.y; y < room.y + room.h; y++)
      for (let x = room.x; x < room.x + room.w; x++)
        if (
          ".r".includes(grid[y][x]) &&
          !occupied.has(key(x, y)) &&
          Math.max(Math.abs(x - entry.x), Math.abs(y - entry.y)) >= 8
        )
          options.push({ x, y });
    const pick = options[random(options.length)];
    occupied.add(key(pick.x, pick.y));
    return pick;
  }
  for (const room of byDistance.slice(1))
    spawns.push({ ...spot(room), kind: spawns.length % 2 ? "kobold" : "rat" });
  const gearSpot = spot(byDistance[1]);
  grid[entry.y][entry.x] = "<";
  grid[exit.y][exit.x] = ">";
  const shafts = sideWorkings(grid, byDistance, occupied, random);
  const caches = shafts.map(s => s.cache);
  // The spanning tree comes first, followed by any extra passages.
  const crosscuts = spines.slice(cells.length - 1);
  const traps = layTraps(
    grid, byDistance, shafts, entry, crosscuts, occupied, theme.trap, random,
  );
  const features = [];
  const motifs = shuffled(theme.setPieces, random);
  const landmarks = [first, ...shuffled(byDistance.slice(1), random)];
  for (const room of landmarks) {
    if (features.length >= Math.min(3, motifs.length)) break;
    const motif = landmark(grid, room, motifs[features.length], random, room === first);
    if (motif) features.push(motif);
  }
  const doors = spines.flat().filter((p) => grid[p.y][p.x] === "+");
  const protectedSites = [entry, exit, ...features, ...doors, ...traps, ...caches];
  const props = wallProps(grid, rooms, protectedSites, theme.props, random);
  dressDiscoveries(caches, spawns, grid, random, entry);
  return {
    layoutVersion: 3,
    plan,
    planId,
    style,
    map: grid.map((row) => row.join("")),
    entry,
    exit,
    rooms,
    features,
    props,
    traps,
    caches,
    spawns,
    gearSpot,
  };
}
