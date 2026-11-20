import "@fontsource/cinzel/latin-500.css";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "./style.css";
import {
  act,
  activeAbility,
  BROKEN_LIFT_ID,
  EXPEDITION_NAMES,
  getExpeditionProgress,
  getStats,
  newGame,
  pathTo,
  skillTiles,
  startRun,
  validateSave,
} from "./engine.js";
import {
  campView,
  esc,
  helpView,
  hudView,
  icon,
  inventoryView,
  journalView,
  questLabels,
  resultView,
  roman,
} from "./views.js";
import { drawMap, deviceMarks, mapLegend } from "./map.js";
import { drawFitting, drawHeroBust } from "./hero-fitting.js";
import { createSound } from "./sound.js";
import { createCampScene } from "./splat-camp.js";
import { createScene } from "./splat-scene.js";

const $ = (s) => document.querySelector(s);
const SAVE = "rune-deep.lift.v1";
let state,
  lastStored = null,
  externalRevision = 0,
  storageOk = true,
  soundEnabled = true;
try {
  const raw = localStorage.getItem(SAVE);
  lastStored = raw;
  if (raw) {
    try {
      state = validateSave(JSON.parse(raw));
    } catch {}
    if (!state) localStorage.setItem(SAVE + ".unreadable", raw);
  }
  soundEnabled = localStorage.getItem(SAVE + ".audio") !== "off";
} catch {
  storageOk = false;
}
state ||= newGame();
const sound = createSound(soundEnabled);
function campRoute() {
  try {
    const saved = sessionStorage.getItem(SAVE + ".route");
    if (
      Object.hasOwn(EXPEDITION_NAMES, saved) &&
      getExpeditionProgress(state, saved)?.discovered
    )
      return saved;
  } catch {}
  return BROKEN_LIFT_ID;
}
let routeId = state.run?.expeditionId ?? campRoute(),
  tier = state.run?.tier ?? getExpeditionProgress(state, routeId).unlockedTier,
  scene = null,
  campScene = null,
  sceneFault = "",
  aiming = false,
  hover = null,
  modal = "",
  selected = null,
  previewHeading = 1,
  walkTimer = 0,
  resultTimer = 0,
  toastTimer = 0,
  lastLoot = null;
const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
function persist() {
  try {
    const raw = JSON.stringify(state);
    localStorage.setItem(SAVE, raw);
    lastStored = raw;
    storageOk = true;
  } catch {
    storageOk = false;
  }
}
// A second play tab shares this save. Serialize commands and discard any input
// which was planned against a stale board before it can overwrite newer loot.
function refreshFromStorage() {
  let raw;
  try {
    raw = localStorage.getItem(SAVE);
  } catch {
    return false;
  }
  if (raw === lastStored) return false;
  let incoming;
  try {
    incoming = raw ? validateSave(JSON.parse(raw)) : newGame();
  } catch {}
  if (!incoming) return false;
  stopWalk();
  state = incoming;
  lastStored = raw;
  externalRevision++;
  routeId = state.run?.expeditionId ?? campRoute();
  tier = state.run?.tier ?? getExpeditionProgress(state, routeId).unlockedTier;
  modal = "";
  aiming = false;
  hover = null;
  lastLoot = null;
  $("#dialog-layer").replaceChildren();
  sync();
  return true;
}
function withCurrentSave(action) {
  const observedRevision = externalRevision;
  function run() {
    if (refreshFromStorage() || observedRevision !== externalRevision) {
      toast("Progress updated in another tab.");
      return;
    }
    action();
  }
  if (navigator.locks) return navigator.locks.request(SAVE, run);
  run();
}
window.addEventListener("storage", (event) => {
  if (event.key === SAVE || event.key === null) refreshFromStorage();
});
function toast(text) {
  const el = $("#toast");
  clearTimeout(toastTimer);
  el.textContent = text;
  el.hidden = false;
  toastTimer = setTimeout(() => (el.hidden = true), 2600);
}
function ensureScene() {
  if (scene || sceneFault) return;
  try {
    scene = createScene($("#world"), {
      onTileClick: (x, y) => {
        sound.unlock();
        withCurrentSave(() => tileClick(x, y));
      },
      onTileHover: tileHover,
    });
  } catch (error) {
    sceneFault =
      "The 3D mine needs WebGL 2. Enable hardware acceleration in your desktop browser, then reload to resume.";
    console.error(error);
  }
}
function sync(events = []) {
  const underground = state.mode !== "camp" && state.run;
  $("#game").dataset.mode = underground ? "field" : "camp";
  $("#camp").hidden = !!underground;
  $("#field").hidden = !underground;
  if (underground) ensureScene();
  const defeatDelay = scene?.update(state, events);
  if (!underground) {
    if (!campScene) {
      $("#camp").innerHTML = campView(tier, routeId);
      campScene = createCampScene($("#camp-art"), $("#camp"));
    }
    $("[data-camp-tier]").textContent = roman[tier];
    $("[data-camp-route]").textContent = EXPEDITION_NAMES[routeId];
  } else {
    const obj = questLabels(state);
    $("#quest-location").textContent =
      EXPEDITION_NAMES[state.run.expeditionId] +
      "  /  Tier " +
      roman[state.run.tier];
    $("#objective").textContent =
      obj.title +
      (obj.total > 1 ? "  ·  " + obj.current + "/" + obj.total : "");
    $("#objective-detail").textContent = obj.detail;
    drawMap($("#radar"), state.run, true);
    fieldFeed();
    updateHover();
  }
  document.title =
    "The Runed Deep 2 · " +
    (underground ? EXPEDITION_NAMES[state.run.expeditionId] : "Ironvein Camp");
  campScene?.update(state, Boolean(modal));
  drawHud();
  $("#audio-btn").innerHTML =
    '<span class="sound-bars ' +
    (soundEnabled ? "" : "off") +
    '" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  $("#audio-btn").setAttribute(
    "aria-label",
    soundEnabled ? "Mute sound" : "Enable sound",
  );
  $("#audio-btn").title = soundEnabled ? "Mute sound" : "Enable sound";
  if (sceneFault && underground) {
    $("#turn-notice").textContent = sceneFault;
    $("#turn-notice").classList.add("visible");
  }
  if (state.mode === "victory" || state.mode === "defeat") modal = "result";
  clearTimeout(resultTimer);
  if (defeatDelay > 0 && modal === "result")
    resultTimer = setTimeout(drawDialog, defeatDelay * 1000);
  else if (modal) drawDialog();
}
function drawHud() {
  const button = document.activeElement?.closest(
    '#hud [data-cmd="tier"], #hud [data-cmd="route"]',
  );
  $("#hud").innerHTML = hudView(state, storageOk, aiming, tier, routeId);
  if (button)
    $(
      '#hud [data-cmd="' +
        button.dataset.cmd +
        '"][data-id="' +
        button.dataset.id +
        '"]',
    )?.focus({ preventScroll: true });
  drawHeroBust($("#hud .vital-emblem canvas"), state);
}
function fieldFeed() {
  const run = state.run;
  if (
    lastLoot &&
    run.turn - lastLoot.turn < 9 &&
    state.inventory.some((i) => i.id === lastLoot.item.id) &&
    state.equipped[lastLoot.item.slot] !== lastLoot.item.id
  ) {
    const item = lastLoot.item,
      old = getStats(state),
      next = getStats({
        ...state,
        equipped: { ...state.equipped, [item.slot]: item.id },
      });
    const delta = [
      ["attack", "Attack"],
      ["armor", "Armor"],
      ["maxHp", "HP"],
      ["crit", "Crit"],
    ]
      .filter(([k]) => next[k] > old[k])
      .map(([k, n]) => "+" + (next[k] - old[k]) + " " + n)
      .join(" · ");
    $("#field-feed").innerHTML =
      '<button class="loot-toast ' +
      esc(item.rarity) +
      '" data-cmd="inspect-loot" data-id="' +
      esc(item.id) +
      '">' +
      icon(item) +
      "<span><small>" +
      esc(item.rarity) +
      " loot recovered</small><strong>" +
      esc(item.name) +
      "</strong><em>" +
      esc(delta || "Inspect item") +
      " ›</em></span></button>";
    return;
  }
  const prompt =
    run.turn === 0
      ? "Open the supply cache beside you. Press F."
      : state.log.at(-1);
  $("#field-feed").innerHTML =
    '<div class="last-event">' + esc(prompt) + "</div>";
}
function commit(action, options = {}) {
  if (!options.walk) stopWalk();
  const beforeLevel = state.level,
    beforeStats = getStats(state);
  const events = act(state, action);
  if (!events.length) return false;
  if (action.type === "camp") {
    lastLoot = null;
    hover = null;
    aiming = false;
    tier = getExpeditionProgress(state, routeId).unlockedTier;
  }
  if (action.type === "skill") aiming = false;
  for (const e of events)
    if (e.type === "loot")
      lastLoot = { item: e.item, turn: state.run?.turn || 0 };
  sound.play(events);
  persist();
  sync(events);
  if (state.level > beforeLevel)
    toast(
      "Level " +
        state.level +
        " · " +
        getStats(state).attack +
        " attack · " +
        getStats(state).maxHp +
        " maximum health",
    );
  else if (action.type === "equip") {
    const after = getStats(state),
      gain = after.attack - beforeStats.attack;
    toast(
      "Equipped " +
        (state.inventory.find((i) => i.id === action.id)?.name || "item") +
        (gain ? " · Attack " + beforeStats.attack + " → " + after.attack : ""),
    );
  } else if (["salvage", "rune", "reroll"].includes(action.type))
    toast(state.log.at(-1));
  return true;
}
function start() {
  sound.unlock();
  lastLoot = null;
  hover = null;
  aiming = false;
  const events = startRun(state, tier, undefined, routeId);
  if (!events.length) return;
  persist();
  sync(events);
  sound.play(events);
}
function stopWalk() {
  clearTimeout(walkTimer);
  walkTimer = 0;
}
function tileHover(x, y) {
  hover = Number.isInteger(x) && Number.isInteger(y) ? { x, y } : null;
  updateHover();
}
function updateHover() {
  if (!state.run || modal || sceneFault || state.mode !== "run") {
    scene?.preview([], []);
    return;
  }
  const label = $("#turn-notice"),
    r = state.run;
  const target =
    hover &&
    r.tiles[hover.y]?.[hover.x] === "." &&
    r.explored.includes(hover.x + "," + hover.y)
      ? hover
      : null;
  const route = target && !aiming ? discoveredPath(target.x, target.y) : [],
    tiles = target && aiming ? skillTiles(state, target.x, target.y) : [];
  scene?.preview(route, tiles);
  let hint = "";
  if (aiming)
    hint =
      activeAbility(state).name +
      " · " +
      (tiles.length ? "Click to strike" : "Choose a nearby tile") +
      " · Esc to cancel";
  else if (target) {
    const foe = r.enemies.find((e) => e.x === target.x && e.y === target.y);
    const device = r.devices.find((d) => d.x === target.x && d.y === target.y);
    if (foe)
      hint =
        (foe.elite ? "Elite " : "") +
        {
          draugr: "Oathless Miner",
          archer: "Hollow Archer",
          warden: "Chain Warden",
          keeper: "Bell Keeper",
        }[foe.kind] +
        " · " +
        foe.hp +
        "/" +
        foe.maxHp +
        " HP" +
        (foe.intent?.kind === "shot"
          ? " · Bow drawn"
          : foe.intent?.kind === "slam"
            ? " · Chain raised"
            : foe.intent?.kind === "toll"
              ? " · Clapper raised"
              : "");
    else if (device)
      hint =
        deviceMarks[device.kind].name +
        " · " +
        (device.active ? "Used" : "Click to interact");
  }
  label.textContent = hint;
  label.classList.toggle("visible", !!hint);
}
function discoveredPath(x, y) {
  const known = new Set(state.run.explored);
  if (!known.has(x + "," + y)) return [];
  const route = pathTo(state, x, y);
  return route.every((tile) => known.has(tile.x + "," + tile.y)) ? route : [];
}
function dangerNearby(run) {
  return run.enemies.some(
    (enemy) => enemy.alert && distance(run.player, enemy) <= 6,
  );
}
function discoveredDevices(run) {
  const known = new Set(run.explored);
  return run.devices.filter((d) => known.has(d.x + "," + d.y)).length;
}
function tileClick(x, y) {
  if (
    modal ||
    state.mode !== "run" ||
    !Number.isInteger(x) ||
    !Number.isInteger(y)
  )
    return;
  sound.unlock();
  stopWalk();
  const r = state.run,
    target = { x, y };
  if (aiming) {
    if (!commit({ type: "skill", x, y }))
      toast("Choose a highlighted tile in reach.");
    return;
  }
  if (r.tiles[y]?.[x] !== ".") return;
  const device = r.devices.find((d) => d.x === x && d.y === y && !d.active);
  const enemy = r.enemies.find((foe) => foe.x === x && foe.y === y);
  if (device && !enemy && distance(r.player, target) <= 1) {
    if (!commit({ type: "interact", x, y }))
      toast(state.log.at(-1) || "Move beside the device to use it.");
    return;
  }
  const route = discoveredPath(x, y);
  if (!route.length && distance(r.player, target) > 0) {
    toast("Move closer to explore a route.");
    return;
  }
  let index = 0;
  function step() {
    if (modal || state.mode !== "run" || index >= route.length) return;
    const p = state.run.player,
      next = route[index++],
      hp = p.hp;
    const closeBefore = dangerNearby(r),
      knownBefore = discoveredDevices(r),
      devicesBefore = r.devices.filter((d) => d.active).length,
      lootBefore = r.lootCount;
    if (
      distance(p, next) !== 1 ||
      !commit(
        { type: "move", dx: next.x - p.x, dy: next.y - p.y },
        { walk: true },
      )
    )
      return;
    if (
      state.mode !== "run" ||
      closeBefore ||
      r.player.hp < hp ||
      dangerNearby(r) ||
      discoveredDevices(r) !== knownBefore ||
      r.devices.filter((d) => d.active).length !== devicesBefore ||
      r.lootCount !== lootBefore
    )
      return;
    if (index < route.length)
      walkTimer = setTimeout(() => withCurrentSave(step), 150);
  }
  step();
}
function openDialog(name) {
  if (modal === "result") return;
  stopWalk();
  aiming = false;
  modal = name;
  campScene?.setPaused(true);
  scene?.preview([], []);
  drawDialog();
}
function closeDialog() {
  if (modal === "result") return;
  modal = "";
  $("#dialog-layer dialog")?.close();
  $("#dialog-layer").innerHTML = "";
  if (state.mode === "run") updateHover();
  campScene?.setPaused(false);
  drawHud();
}
function drawDialog() {
  const layer = $("#dialog-layer"),
    exists = layer.querySelector("dialog");
  let dialog = exists;
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.className = "panel";
    layer.appendChild(dialog);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeDialog();
    });
  }
  const focused = document.activeElement?.dataset;
  const runeFocused = document.activeElement?.id === "rune-select";
  const routeName = EXPEDITION_NAMES[state.run?.expeditionId ?? routeId];
  let html;
  if (modal === "inventory") html = inventoryView(state, selected);
  else if (modal === "journal") html = journalView(state);
  else if (modal === "help") html = helpView();
  else if (modal === "map")
    html = `<div class="eyebrow gold">Ironvein Mine</div><h2>${routeName}</h2><canvas id="large-map" width="720" height="350" aria-label="Map of the explored mine"></canvas><div class="map-key">${mapLegend(state.run)}</div>`;
  else if (modal === "result") html = resultView(state);
  else if (modal === "retreat")
    html =
      '<div class="eyebrow gold">' +
      routeName +
      '</div><h2>Return to camp?</h2><p>Keep the gear and experience you found. Leaving now ends this expedition before the boss reward.</p><div class="item-actions"><button class="primary" data-cmd="return">Return to camp</button><button class="minor" data-cmd="close">Stay in the mine</button></div>';
  else
    html =
      '<div class="eyebrow gold">' +
      routeName +
      "</div><h2>Expedition menu</h2><p>" +
      (storageOk
        ? "Your current turn is saved on this device."
        : "Local saves are currently unavailable in this browser.") +
      '</p><div class="menu-list"><button class="primary" data-cmd="close">Resume expedition</button><button class="minor" data-cmd="help">Controls</button><button class="minor" data-cmd="retreat">Return to camp</button></div>';
  dialog.dataset.name = modal;
  dialog.setAttribute(
    "aria-label",
    {
      inventory: "Equipment and forge",
      journal: "Field journal",
      help: "Controls",
      result: "Expedition result",
      retreat: "Return to camp",
      map: "Mine map",
      menu: "Expedition menu",
    }[modal],
  );
  dialog.innerHTML =
    (modal === "result"
      ? ""
      : '<button class="dialog-x" data-cmd="close" aria-label="Close dialog">×</button>') +
    html;
  if (!dialog.open) dialog.showModal();
  else if (runeFocused)
    dialog.querySelector("#rune-select")?.focus({ preventScroll: true });
  else if (focused?.cmd) {
    const buttons = [...dialog.querySelectorAll("[data-cmd]")];
    buttons
      .find((b) => b.dataset.cmd === focused.cmd && b.dataset.id === focused.id)
      ?.focus({ preventScroll: true });
  }
  if (modal === "map") drawMap($("#large-map"), state.run);
  if (modal === "inventory") drawFitting(dialog, state, previewHeading);
}
function command(name, id) {
  sound.unlock();
  if (
    [
      "enter",
      "return",
      "equip",
      "reroll",
      "salvage",
      "potion",
      "wait",
      "interact",
    ].includes(name)
  ) {
    return withCurrentSave(() => handleCommand(name, id));
  }
  handleCommand(name, id);
}
function handleCommand(name, id) {
  sound.unlock();
  stopWalk();
  if (name === "close") {
    closeDialog();
    return;
  }
  if (name === "audio") {
    soundEnabled = !soundEnabled;
    sound.setEnabled(soundEnabled);
    try {
      localStorage.setItem(SAVE + ".audio", soundEnabled ? "on" : "off");
    } catch {}
    sync();
    return;
  }
  if (name === "forge" && state.mode === "camp") {
    selected = state.equipped.weapon;
    openDialog("inventory");
    return;
  }
  if (name === "return") {
    modal = "";
    $("#dialog-layer").innerHTML = "";
    commit({ type: "camp" });
    return;
  }
  if (
    name === "route" &&
    state.mode === "camp" &&
    Object.hasOwn(EXPEDITION_NAMES, id) &&
    getExpeditionProgress(state, id)?.discovered
  ) {
    if (id !== routeId) {
      routeId = id;
      tier = getExpeditionProgress(state, id).unlockedTier;
      try {
        sessionStorage.setItem(SAVE + ".route", id);
      } catch {}
      sync();
    }
    return;
  }
  if (name === "tier" && state.mode === "camp") {
    const n = Number(id);
    if (
      Number.isInteger(n) &&
      n >= 1 &&
      n <= getExpeditionProgress(state, routeId).unlockedTier
    )
      tier = n;
    sync();
    return;
  }
  if (name === "enter") {
    start();
    return;
  }
  if (name === "rotate-preview" && modal === "inventory") {
    previewHeading = (previewHeading + (id === "-1" ? 7 : 1)) % 8;
    drawFitting($("#dialog-layer dialog"), state, previewHeading);
    return;
  }
  if (name === "inspect-loot" || name === "select-item") {
    selected = id;
    openDialog("inventory");
    return;
  }
  if (
    ["inventory", "help", "menu", "retreat", "map", "journal"].includes(name)
  ) {
    openDialog(name);
    return;
  }
  if (["equip", "reroll", "salvage"].includes(name)) {
    commit({ type: name, id });
    return;
  }
  if (state.mode !== "run") return;
  if (name === "aim") {
    if (state.run.cooldown) return;
    aiming = !aiming;
    sync();
    return;
  }
  if (["wait", "potion", "interact"].includes(name)) {
    aiming = false;
    if (!commit({ type: name })) {
      sync();
      toast(
        name === "potion"
          ? "No healing needed or no flasks left."
          : "Stand beside an unused device and press F.",
      );
    }
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-cmd]");
  if (b && !b.disabled) command(b.dataset.cmd, b.dataset.id);
});
document.addEventListener("change", (e) => {
  if (e.target.id === "rune-select")
    withCurrentSave(() =>
      commit({
        type: "rune",
        id: e.target.dataset.item,
        rune: e.target.value || null,
      }),
    );
});
const directions = {
  w: [-1, -1],
  arrowup: [-1, -1],
  d: [1, -1],
  arrowright: [1, -1],
  s: [1, 1],
  arrowdown: [1, 1],
  a: [-1, 1],
  arrowleft: [-1, 1],
  q: [-1, 0],
  e: [0, -1],
  z: [0, 1],
  c: [1, 0],
};
const numDirs = {
  Numpad8: [-1, -1],
  Numpad9: [0, -1],
  Numpad6: [1, -1],
  Numpad3: [1, 0],
  Numpad2: [1, 1],
  Numpad1: [0, 1],
  Numpad4: [-1, 1],
  Numpad7: [-1, 0],
};
document.addEventListener("keydown", (e) => {
  if (
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    e.target.tagName === "SELECT" ||
    e.target.tagName === "INPUT"
  )
    return;
  const key = e.key.toLowerCase();
  if (modal) {
    if (
      key === "escape" ||
      (modal === "inventory" && key === "i") ||
      (modal === "map" && key === "m") ||
      (modal === "journal" && key === "j")
    ) {
      e.preventDefault();
      closeDialog();
    }
    return;
  }
  if (key === "?" || key === "i") {
    e.preventDefault();
    command(key === "i" ? "inventory" : "help");
    return;
  }
  if (state.mode !== "run") return;
  if (key === "escape") {
    e.preventDefault();
    if (aiming) {
      aiming = false;
      sync();
    } else command("menu");
    return;
  }
  const dir = numDirs[e.code] || directions[key];
  if (dir) {
    e.preventDefault();
    sound.unlock();
    aiming = false;
    withCurrentSave(() => commit({ type: "move", dx: dir[0], dy: dir[1] }));
    return;
  }
  const cmd = {
    1: "aim",
    h: "potion",
    f: "interact",
    " ": "wait",
    m: "map",
    j: "journal",
  }[key];
  if (cmd) {
    e.preventDefault();
    if (!e.repeat) command(cmd);
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopWalk();
});
window.addEventListener("blur", stopWalk);
sync();
