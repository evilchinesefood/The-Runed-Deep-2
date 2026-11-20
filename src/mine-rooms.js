export function mineRandom(seed) {
  let state = 2166136261;
  for (const c of String(seed)) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Derive the dressing from the saved floor plan. Returning to a room, moving an
// enemy or operating a device must never move its timbers, lamps or landing.
const inRoom = (room, x, z) => x >= room.x && x < room.x + room.w && z >= room.y && z < room.y + room.h;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const workings = ["timber", "sump", "ore", "loading", "crib"];

function edgeSites(room, open, devices) {
  const sites = [],
    mouths = [];
  for (let z = room.y; z < room.y + room.h; z++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (!open(x, z)) continue;
      const back = Number(!open(x - 1, z)) + Number(!open(x, z - 1));
      if (back) sites.push({ x, z, back });
      for (const [dx, dz] of [
        [-1, 0],
        [0, -1],
        [1, 0],
        [0, 1],
      ]) {
        if (!inRoom(room, x + dx, z + dz) && open(x + dx, z + dz)) {
          mouths.push({ x, z });
          break;
        }
      }
    }
  }
  for (const p of sites) {
    const mouthGap = Math.min(3, ...mouths.map((m) => distance(m, p)));
    const deviceGap = Math.min(3, ...devices.map((d) => Math.hypot(d.x - p.x, d.y - p.z)));
    p.score = p.back * 0.55 + mouthGap * 1.12 + deviceGap * 1.5;
  }
  return sites;
}

function liftWell(site, room, open) {
  // The bell remains on the interaction tile. The frame needs solid ground
  // behind it and a traversable apron in front, even in a tapered chamber.
  for (const [dx, dz] of [
    [1, -2],
    [0, -2],
    [-1, -2],
    [1, -1],
    [0, -1],
    [-1, -1],
    [0, 0],
  ]) {
    const x = site.x + dx,
      z = site.y + dz;
    if (
      room &&
      inRoom(room, x - 1, z) &&
      inRoom(room, x + 1, z) &&
      open(x - 1, z) &&
      open(x, z) &&
      open(x + 1, z) &&
      open(x, z + 1)
    )
      return { x, z };
  }
  return { x: site.x, z: site.y };
}

export function planMineRooms(run) {
  const rng = mineRandom(run.seed + "|workings");
  const rooms = run.rooms,
    site = run.devices.find((d) => d.kind === "lift" || d.kind === "bell");
  const spawn = run.spawn ?? run.devices.find((d) => d.id === "supply-cache") ?? run.player;
  const open = (x, z) => run.tiles[Math.round(z)]?.[Math.round(x)] === ".";
  const chamber = rooms.find((r) => inRoom(r, site.x, site.y));
  // The foundry pull stands in the middle of its nine-tile arena. Hang its
  // bell to the left, clear of the Keeper's raised weapon and first toll.
  const well = site.kind === "bell" ? { x: site.x - 2, z: site.y + 1 } : liftWell(site, chamber, open);
  const deck = [...workings];
  for (let n = deck.length - 1; n > 0; n--) {
    const pick = Math.floor(rng() * (n + 1));
    [deck[n], deck[pick]] = [deck[pick], deck[n]];
  }
  const plans = rooms.map((room) => {
    const devices = run.devices.filter((d) => inRoom(room, d.x, d.y));
    const winch = devices.find((d) => d.kind === "winch");
    let kind;
    if (site.kind === "bell") kind = "bell-" + room.role;
    else if (room === chamber) kind = "lift";
    else if (winch) kind = winch.id === "counterweight-a" ? "drive" : "brake";
    else if (inRoom(room, spawn.x, spawn.y)) kind = "entry";
    else kind = deck.pop();
    const sites = edgeSites(room, open, devices);
    for (const p of sites) p.score += rng() * 2.4;
    sites.sort((a, b) => b.score - a.score);
    const anchor = sites[0] ?? { x: room.cx, z: room.cy };
    const lampSite = sites.find(
      (p) => distance(anchor, p) >= 2.65 && devices.every((d) => Math.hypot(p.x - d.x, p.z - d.y) >= 1.7),
    );
    const objective = !!winch || room === chamber;
    const lamp =
      !objective && lampSite
        ? { x: lampSite.x, z: lampSite.z, height: 1.19 + rng() * 0.13, side: lampSite.x < room.cx ? 1 : -1 }
        : null;
    return {
      room,
      kind,
      anchor,
      lamp,
      variant: Math.floor(rng() * 4),
      device: winch ?? (room === chamber ? site : null),
    };
  });
  const entry = plans.find((p) => p.kind === "entry");
  const bay = entry ? { x: entry.anchor.x, y: entry.anchor.z } : spawn;
  return { rooms: plans, well, bay, site };
}
