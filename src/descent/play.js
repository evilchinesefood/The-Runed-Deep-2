import "./style.css";
import qrcode from "qrcode-generator";
import * as game from "./game.js";
import { corridorNext, decisionAt, isCorridorTile } from "./corridor-travel.js";
import { travelSights, travelInterruption } from "./travel-sights.js";
import { smithPreview, workGear } from "./blacksmith.js";
import { createTownUI } from "./town-qol-ui.js";
import { recordTurn } from "./turn-history.js";
import { surveyFloor, drawExploredMap, rememberedFinds, rememberFind, retraceRoute } from "./explored-map.js";
import { getMineTheme } from "./mine-themes.js";
import { drawTerrain } from "./terrain.js";
import { drawFigure, drawMarker } from "./figures.js";
import { paintIcon } from "./icons.js";
import {
  equipmentSlot,
  equippedItem,
  protection,
  heroAppearance,
  dropFigure,
  ensureEarlyGear,
} from "./gear.js";
import { compareGear, nextLoot, packItems, recentGearIds } from "./pack.js";
import { openSave } from "./save.js";

const $ = (id) => document.getElementById(id);
const board = $("board"),
  ctx = board.getContext("2d"),
  sheet = $("sheet");
const labels = { I: "Resting Stag", F: "Blacksmith", E: "Mine entrance" };
const pins = new Map();
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const chebyshev = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
let lastPins = "",
  lastPaint = -100;
let shade = null,
  shadeMap = null,
  shadeX,
  shadeY;
let townUI, previousTurn;
let walking = 0,
  blocked = false,
  save,
  state,
  view,
  frames = [],
  facing = { x: 1, y: 0 },
  trail = [],
  lastScene = "";
function tell(message, lock = false) {
  $("notice").textContent = message;
  if (lock) {
    $("dismiss").hidden = true;
    blocked = true;
    walking++;
    show("Shared campaign", "Reload your save", () => {
      para(message);
      choice("Reload", () => location.reload(), true);
    });
  }
}
function show(tag, title, body) {
  walking++;
  trail = [];
  $("sheet-tag").textContent = tag;
  $("sheet-title").textContent = title;
  $("sheet-body").replaceChildren();
  body();
  if (!sheet.open) sheet.showModal();
}
function add(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  $("sheet-body").append(el);
  return el;
}
function para(text) {
  add("p", text);
}
function stat(label, value) {
  const el = add("div", label, "stat");
  const val = document.createElement("strong");
  val.textContent = value;
  el.append(val);
}
function choice(text, fn, primary = false, disabled = false) {
  const b = add("button", text, "choice" + (primary ? " primary" : ""));
  b.disabled = disabled;
  b.onclick = fn;
  return b;
}
function hud() {
  const town = state.area === "town",
    h = state.hero;
  $("map-toggle").hidden = town && !state.returnTile;
  const exit = state.mine?.exit;
  $("run-exit").hidden = town || !exit || state.mine.survey?.[exit.y]?.[exit.x] !== ">";
  $("run-exit").disabled = !town && game.visibleEnemies(state).length > 0;
  if (town) {
    $("region").textContent = "Midgard · Town";
    $("place").textContent = "The Resting Stag";
  } else {
    const progress = game.mineProgress(state);
    const theme = getMineTheme(progress.style);
    $("region").textContent =
      (theme.region ?? "Mines") + (state.descent.difficulty === "hard" ? " · Hard" : "") + " · Floor " +
      state.floor +
      " / " +
      (state.descent.firstFloor + progress.totalFloors - 1);
    $("place").textContent = theme.title;
  }
  for (const id of ["hp", "mp"]) {
    const max = id === "hp" ? h.maxHp : h.maxMp;
    $(id).textContent = h[id] + " / " + max;
    $(id).parentElement.style.setProperty(
      "--percent",
      (100 * h[id]) / max + "%",
    );
  }
  $("gold").textContent = state.gold;
  $("heal").disabled = h.hp === h.maxHp || h.mp < 2;
  $("portal").disabled = town
    ? !state.returnTile
    : game.visibleEnemies(state).length > 0;
}
function apply(result) {
  if (result.message) tell(result.message);
  const now = performance.now(),
    map = game.mapOf(state);
  if (lastScene !== map) {
    frames = [];
    lastScene = map;
  }
  const events = result.events ?? [];
  if (!events.some((event) => event.type === "death")) {
    for (const event of events) frames.push({ ...event, start: now });
  }
  if (result.ok) {
    recordTurn(state, previousTurn, result);
    previousTurn = state.turn;
    surveyFloor(state);
    save.store();
    hud();
  }
  if (result.interaction === "entrance") townUI.entrance();
  const haul = state.lastHaul;
  if (events.some(event => event.type === "haul") && haul &&
      (haul.itemIds.length || haul.ordinary || haul.gold || events.some(event => event.type === "death"))) {
    townUI.recap();
  }
  if (result.interaction === "forge") smith();
  if (result.interaction === "inn") inn();
  return result;
}
function smith(slot = "weapon", note = "") {
  const item = state[slot], p = smithPreview(state, slot);
  function work(action, value) {
    const result = apply(workGear(state, slot, action, value));
    smith(slot, result.message);
  }
  show("Town · Workshop", "The Blacksmith", () => {
    const tabs = add("div", "", "smith-tabs");
    for (const [id, title] of [["weapon", "Weapon"], ["torso", "Armor"]]) {
      const tab = document.createElement("button");
      tab.textContent = title;
      tab.setAttribute("aria-pressed", String(id === slot));
      tab.onclick = () => smith(id);
      tabs.append(tab);
    }
    stat(item.name, p.value + " " + p.stat);
    stat("Workshop supplies", state.gold + " gold · " + state.ordinary + " ordinary");
    if (note) add("p", note, "sheet-note");
    if (p.locked) {
      para("Sealed at the forge. Its final bonus is permanent.");
    } else if (p.enchant.offers) {
      para("Choose an enchantment for " + item.name + ".");
      for (const value of p.enchant.offers) {
        choice("Take +" + value + " · " + (p.value - p.enchant.current + value) + " " + p.stat,
          () => work("choose", value));
      }
      choice("Keep current +" + p.enchant.current, () => work("keep"));
    } else {
      choice("Temper to " + p.temper.after + " " + p.stat + " · " + p.temper.gold + " gold",
        () => work("temper"), true, state.gold < p.temper.gold);
      choice("Reroll enchantment (+" + p.enchant.current + ") · " + p.enchant.gold + " gold",
        () => work("enchant"), false, state.gold < p.enchant.gold);
      if (slot === "weapon") {
        if (item.effect) stat("Imprint", item.effect);
        else choice("Imprint Chain Lightning · " + p.rune.gold + " gold + " + p.rune.parts + " ordinary",
          () => work("rune"), false, !p.rune.available || state.gold < p.rune.gold || state.ordinary < p.rune.parts);
      }
      choice("Preview final seal · " + p.seal.gold + " gold", () => {
        show("Blacksmith · Final seal", item.name, () => {
          stat(p.stat === "armor" ? "Armor" : "Damage", p.value + " → " + p.seal.after);
          para("Sealing permanently locks this item. You can still store or equip it.");
          choice("Seal permanently · " + p.seal.gold + " gold", () => work("seal"), true, state.gold < p.seal.gold);
          choice("Back to workshop", () => smith(slot));
        });
      });
    }
    if (!p.locked && slot === "weapon" && !item.effect && state.ordinary > p.rune.parts) {
      choice("Sell surplus · keep " + p.rune.parts + " ordinary for a rune", () => {
        const r = apply(game.sellOrdinary(state, p.rune.parts));
        smith(slot, r.message);
      });
    }
    if (state.ordinary) choice("Sell " + state.ordinary + " ordinary · gain " + (state.ordinary * 6) + " gold", () => {
      const r = apply(game.sellOrdinary(state));
      smith(slot, r.message);
    });
  });
}
function inn() {
  show("Town · Inn", "The Resting Stag", () => {
    stat("Health", state.hero.hp + " / " + state.hero.maxHp);
    stat("Mana", state.hero.mp + " / " + state.hero.maxMp);
    choice("Back to town", () => sheet.close(), true);
  });
}
function heroPortrait(appearance, label) {
  const card = document.createElement("figure");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  canvas.setAttribute("aria-hidden", "true");
  drawFigure(canvas.getContext("2d"), "hero", 0, 0, 0, {
    ...appearance,
    facing: { x: 1, y: 0 },
  });
  const caption = document.createElement("figcaption");
  caption.textContent = label;
  card.append(canvas, caption);
  return card;
}
function wornPreview(item) {
  const row = add("div", "", "worn-preview");
  row.append(heroPortrait(heroAppearance(state), "Wearing"));
  const preview = { ...state, [equipmentSlot(item)]: item };
  row.append(heroPortrait(heroAppearance(preview), "With this item"));
}
function itemStat(item) {
  return equipmentSlot(item) === "torso"
    ? protection(item) + " armor"
    : game.damage(item) + " damage";
}
let packView = "All";
function compareItem(item) {
  wornPreview(item);
  stat("Wearing", equippedItem(state, item).name);
  for (const [label, value] of compareGear(state, item)) stat(label, value);
  if (item.locked) stat("Finish", "Permanently sealed");
}
function inspectStored(item) {
  const equipped = equippedItem(state, item).id === item.id;
  show(equipped ? "Equipped" : "From your pack", item.name, () => {
    if (equipped) {
      stat("Equipped", itemStat(item));
      if (item.effect) stat("Effect", item.effect);
    } else {
      compareItem(item);
      choice("Equip " + item.name, () => {
        apply(game.equipStored(state, item.id));
        pack();
      }, true);
    }
    choice(item.favorite ? "Remove star" : "Star this item", () => {
      item.favorite = !item.favorite;
      save.store();
      inspectStored(item);
    });
    choice("Back to pack", pack);
  });
}
function pack() {
  show("Inventory", "Your pack", () => {
    const loadout = add("div", "", "loadout");
    loadout.append(heroPortrait(heroAppearance(state), "Equipped"));
    const stats = document.createElement("div");
    loadout.append(stats);
    for (const item of [state.weapon, state.torso]) {
      const name = document.createElement("button");
      name.className = "worn-item";
      name.textContent = (item.favorite ? "★ " : "") + item.name;
      name.onclick = () => inspectStored(item);
      const detail = document.createElement("small");
      detail.textContent = itemStat(item) + (item.locked ? " · Sealed" : "");
      stats.append(name, detail);
    }
    stat("Total armor", protection(state.torso) + protection(state.weapon));
    if (state.weapon.effect) stat("Effect", state.weapon.effect);
    stat("Ordinary gear", state.ordinary);
    stat("Next find", nextLoot(state.kills));
    if (state.lastHaul) choice("Review last haul", () => townUI.recap());
    const filters = add("div", "", "smith-tabs pack-tabs");
    for (const view of ["All", "Since town", "Starred"]) {
      const btn = document.createElement("button");
      btn.textContent = view;
      btn.setAttribute("aria-pressed", String(packView === view));
      btn.onclick = () => { packView = view; pack(); };
      filters.append(btn);
    }
    const items = packItems(state, packView);
    const recent = new Set(recentGearIds(state));
    if (!items.length) para(packView === "Starred" ? "Open an item to star it." :
      packView === "Since town" ? "No new items in your pack." : "Your pack is empty.");
    for (const [slot, label] of [["weapon", "Weapons"], ["torso", "Armor"]]) {
      const group = items.filter(item => equipmentSlot(item) === slot);
      if (!group.length) continue;
      add("h3", label, "pack-group");
      for (const item of group)
        choice((item.favorite ? "★ " : "") + item.name + " · " + itemStat(item) +
          (packView === "All" && recent.has(item.id) ? " · New" : ""), () => inspectStored(item));
    }
  });
}
function inspect(drop) {
  if (rememberFind(state, drop)) save.store();
  const item = drop.item;
  show("On the ground", item.name, () => {
    compareItem(item);
    choice("Equip here", () => {
      sheet.close();
      apply(game.equipDrop(state, drop.id));
    }, true);
    choice("Keep in pack", () => {
      sheet.close();
      apply(game.takeDrop(state, drop.id));
    });
  });
}
function inspectPile(x, y) {
  const drops = state.mine.drops.filter((d) => d.x === x && d.y === y);
  if (drops.length === 1) return inspect(drops[0]);
  if (!drops.length) return;
  show("On the ground", "Choose a drop", () => {
    for (const d of drops)
      choice(d.item.name + " · " + itemStat(d.item), () => inspect(d));
  });
}
async function pairPhone() {
  try {
    const link = await save.phoneLink();
    show("Shared campaign", "Play on your phone", () => {
      para(
        "Scan with your phone camera on the same Wi-Fi. Keep the Mac launcher running.",
      );
      const qr = qrcode(0, "M");
      qr.addData(link);
      qr.make();
      const qrImage = document.createElement("img");
      qrImage.src = qr.createDataURL(5, 20);
      qrImage.className = "pair-qr";
      qrImage.alt = "QR code for this private campaign";
      $("sheet-body").append(qrImage);
      const field = add("input", "");
      field.readOnly = true;
      field.value = link;
      field.setAttribute("aria-label", "Private phone link");
      field.onclick = () => field.select();
      choice(
        "Copy private link",
        async () => {
          try {
            await navigator.clipboard.writeText(link);
            field.select();
          } catch {
            field.select();
          }
        },
        true,
      );
    });
  } catch (err) {
    tell(err.message);
  }
}
function floorMap() {
  if (blocked || sheet.open || (state.area === "town" && !state.returnTile)) return;
  const inTown = state.area === "town";
  const position = inTown ? state.returnTile : state.hero;
  let centerMap;
  show(getMineTheme(state.mine.style).title + " · Floor " + state.floor, state.mine.plan ?? "Explored floor", () => {
    const viewport = add("div", "", "survey-viewport");
    const canvas = document.createElement("canvas");
    viewport.append(canvas);
    canvas.className = "survey-map";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Explored passages and known stairs on floor " + state.floor);
    const chart = drawExploredMap(canvas, state.mine, position);
    centerMap = () => viewport.scrollTo(chart.heroX - viewport.clientWidth / 2, chart.heroY - viewport.clientHeight / 2);
    const key = add("div", "", "survey-key");
    for (const label of [inTown ? "● Portal return" : "● You", "━ Walked", "▲ Up", "▼ Down", ...(rememberedFinds(state.mine).length ? ["◆ Loot"] : [])]) {
      const item = document.createElement("span");
      item.textContent = label;
      key.append(item);
    }
    const finds = rememberedFinds(state.mine);
    const landmarks = [...finds.map(d => ({ x:d.x, y:d.y, name:d.item.name })), ...[
      [state.mine.entry, "Upstairs"], [state.mine.exit, "Downstairs"],
    ].filter(([p]) => p && ["<", ">"].includes(state.mine.survey?.[p.y]?.[p.x]))
      .map(([p,name]) => ({...p,name}))];
    const picker = document.createElement("select");
    picker.setAttribute("aria-label", "Known landmarks and loot");
    picker.style.cssText = "width:100%;min-height:44px;margin-top:8px;font:inherit";
    picker.add(new Option("Known stairs and finds", ""));
    landmarks.forEach(({name}, i) => picker.add(new Option(name, String(i))));
    if (landmarks.length) $("sheet-body").append(picker);
    const status = add("p", inTown ? "Drag to look around. Return through the portal to travel." :
      "Tap explored ground to walk there. Drag to look around.", "sheet-note");
    status.setAttribute("role", "status");
    function select(point) {
      if (inTown) {
        const mark = landmarks.find(p => p.x === point.x && p.y === point.y);
        if (mark) status.textContent = mark.name + " · Return through the portal to travel.";
        return;
      }
      if (game.visibleEnemies(state).length) {
        status.textContent = "Clear nearby enemies to travel.";
        return;
      }
      const route = retraceRoute(state, point.x, point.y);
      if (!route) {
        status.textContent = "Choose a reachable, explored tile.";
        return;
      }
      sheet.close();
      startExploredTravel(point, route);
    }
    canvas.onclick = event => select(chart.tileAt(event.clientX, event.clientY));
    picker.onchange = () => {
      if (picker.value !== "") select(landmarks[Number(picker.value)]);
    };
  });
  centerMap();
}
function menu() {
  show("The Runed Deep II", "Field guide", () => {
    para(
      "Tap a passage to follow it to the next choice. Travel pauses for enemies and new finds. Tap a nearby enemy once per attack.",
    );
    if (state.area === "mine") {
      const progress = game.mineProgress(state);
      stat(
        getMineTheme(progress.style).title,
        "Floor " + progress.sectionFloor + " of " + progress.sectionLength,
      );
      para("Approach a door to open it. Stairs lead up or down one floor.");
      para("Watch for marked traps. Explore side shafts for tools, salvage and strongboxes. Step onto a find to search it.");
    }
    stat("↑  Green arrow", "Equipment upgrade");
    stat("⚒  Brass hammer", "Stronger base");
    stat("◇  Violet diamond", "Rare effect");
    para(
      "Every fifth kill earns a weapon or armor. Death sends uncollected enemy and rack finds from that floor to your pack. At the blacksmith, ordinary gear can fund upgrades or a lightning rune.",
    );
    stat(
      "Campaign",
      save.shared ? "Paired with host" : "Saved on this browser",
    );
    if (save.shared) choice("Pair phone on this Wi-Fi", pairPhone);
    choice("Resume", () => sheet.close(), true);
  });
}
function startExploredTravel(target, mappedRoute) {
  if (blocked || state.area !== "mine") return;
  const route = mappedRoute ?? retraceRoute(state, target.x, target.y);
  if (!route) {
    tell(game.visibleEnemies(state).length ? "Enemy in sight. Travel stopped." : "No explored route to that tile.");
    return;
  }
  walk(target.x, target.y, { knownRoute: route });
}

async function walk(x, y, { after, knownRoute, followCorridor = false } = {}) {
  const ticket = ++walking;
  const route = knownRoute ?? game.pathTo(state, x, y);
  const stair = knownRoute && ["<", ">"].includes(state.mine.map[y]?.[x]);
  trail = route.slice();
  if (!knownRoute && !route.length && (state.hero.x !== x || state.hero.y !== y)) {
    tell("No clear path to that tile.");
    return;
  }
  const mine = state.area === "mine";
  const inCombat = mine && game.visibleEnemies(state).length > 0;
  if (knownRoute && inCombat) {
    trail = [];
    tell("Enemy in sight. Travel stopped.");
    return;
  }
  let corridor = followCorridor && isCorridorTile(state, state.hero);
  const visited = new Set([state.hero.x + "," + state.hero.y]);
  if (trail.length) tell("Walking…");
  while (trail.length) {
    const tile = trail[0];
    if (corridor && decisionAt(state.mine, tile.x, tile.y) && (tile.x !== x || tile.y !== y)) {
      trail = [];
      tell("Choose your next move.");
      return;
    }
    const previous = { x: state.hero.x, y: state.hero.y };
    const before = mine ? travelSights(state) : null;
    const area = state.area, floor = state.floor;
    facing = { x: tile.x - previous.x, y: tile.y - previous.y };
    const result = apply(game.step(state, tile.x, tile.y));
    if (ticket !== walking || blocked) return;
    if (!result.ok || result.interaction || state.area !== area || state.floor !== floor) {
      trail = [];
      return;
    }
    const opened = result.events?.some(event => event.type === "door");
    const interruption = mine && travelInterruption(state, before, knownRoute ? { x, y } : null);
    if (interruption || inCombat || (result.stop && !(opened && knownRoute))) {
      trail = [];
      if (interruption && !result.message?.includes(interruption)) tell([result.message, interruption].filter(Boolean).join(" "));
      else if (!result.message) tell("Travel stopped.");
      return;
    }
    // Opening a mapped door costs a turn. Keep its tile queued until entered.
    if (!opened) trail.shift();
    if (followCorridor && !opened && (corridor || isCorridorTile(state, state.hero))) {
      corridor = true;
      visited.add(state.hero.x + "," + state.hero.y);
      const next = corridorNext(state, previous);
      trail = next && !visited.has(next.x + "," + next.y) ? [next] : [];
    }
    await new Promise(resolve => setTimeout(resolve, 105));
    if (ticket !== walking || blocked) return;
  }
  if (after) after();
  else if (mine) tell(stair ? "At the stairs. Tap them to use them." : corridor ? "Choose your next move." : "Arrived.");
  else tell("Arrived.");
}
function act(x, y, tap = true) {
  if (blocked || sheet.open) return;
  walking++;
  trail = [];
  const h = state.hero;
  if (state.area === "mine") {
    const enemy = game
      .visibleEnemies(state)
      .find((e) => e.x === x && e.y === y);
    if (enemy) {
      if (chebyshev(h, enemy) > 1) {
        const tile = game.pathTo(state, x, y)[0];
        if (tile) apply(game.step(state, tile.x, tile.y));
        return;
      }
      facing = { x: x - h.x, y: y - h.y };
      apply(game.attack(state, enemy.id));
      return;
    }
    const drop = state.mine.drops.find((d) => d.x === x && d.y === y);
    if (drop && game.visibleAt(state, x, y)) {
      if (chebyshev(h, drop) <= 1) inspectPile(x, y);
      else walk(x, y, { after: () => inspectPile(x, y) });
      return;
    }
    if (x === h.x && y === h.y && ["<", ">"].includes(state.mine.map[y][x])) {
      apply(game.useCurrentStairs(state));
      return;
    }
  } else {
    const symbol = game.mapOf(state)[y]?.[x];
    if (h.x === x && h.y === y && symbol === "E") { townUI.entrance(); return; }
    if (h.x === x && h.y === y && symbol === "F") {
      smith();
      return;
    }
    if (h.x === x && h.y === y && symbol === "I") {
      inn();
      return;
    }
  }
  const terrain = game.mapOf(state)[y]?.[x];
  walk(x, y, { followCorridor: tap && state.area === "mine" && [".", "r", "="].includes(terrain) });
}
function geometry() {
  const map = game.mapOf(state),
    w = board.clientWidth,
    h = board.clientHeight,
    dpr = Math.min(devicePixelRatio || 1, 2);
  if (
    board.width !== Math.round(w * dpr) ||
    board.height !== Math.round(h * dpr)
  ) {
    board.width = Math.round(w * dpr);
    board.height = Math.round(h * dpr);
  }
  const tile =
    w < 600
      ? Math.max(44, Math.round(w / 9))
      : clamp(Math.floor(w / 19), 44, 65);
  function offset(c, n, a) {
    return n * tile <= a
      ? Math.round((a - n * tile) / 2)
      : Math.round(clamp(a / 2 - (c + 0.5) * tile, a - n * tile, 0));
  }
  return {
    map,
    w,
    h,
    tile,
    dpr,
    left: offset(state.hero.x, map[0].length, w),
    top: offset(state.hero.y, map.length, h),
  };
}
function landmarks(v) {
  const layout = [state.area, v.w, v.h, v.tile, v.top, v.left].join(",");
  if (lastPins === layout) return;
  lastPins = layout;
  if (state.area !== "town") {
    for (const p of pins.values()) p.hidden = true;
    return;
  }
  for (const [type, name] of Object.entries(labels)) {
    let pin = pins.get(type);
    if (!pin) {
      const y = v.map.findIndex((row) => row.includes(type)),
        x = v.map[y].indexOf(type);
      pin = document.createElement("button");
      pin.className = "landmark";
      pin.dataset.tile = type;
      pin.dataset.x = x;
      pin.dataset.y = y;
      pin.append(document.createElement("span"));
      pin.onclick = () => act(x, y);
      board.parentElement.append(pin);
      pins.set(type, pin);
    }
    pin.hidden = false;
    const px = v.left + (Number(pin.dataset.x) + 0.5) * v.tile,
      py = v.top + (Number(pin.dataset.y) + 1.22) * v.tile;
    const suffix = px > v.w - 30 ? " ›" : "",
      prefix = px < 30 ? "‹ " : "";
    const text = prefix + name + suffix;
    if (pin.firstChild.textContent !== text) pin.firstChild.textContent = text;
    pin.style.left =
      clamp(px, pin.offsetWidth / 2 + 3, v.w - pin.offsetWidth / 2 - 3) + "px";
    pin.style.top = clamp(py, 62, v.h - 22) + "px";
  }
}
function draw(time) {
  if (time - lastPaint < 30) {
    requestAnimationFrame(draw);
    return;
  }
  lastPaint = time;
  const v = (view = geometry()),
    mine = state.area === "mine";
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  ctx.fillStyle = mine ? "#11191a" : "#172822";
  ctx.fillRect(0, 0, v.w, v.h);
  ctx.translate(v.left, v.top);
  ctx.scale(v.tile / 32, v.tile / 32);
  ctx.imageSmoothingEnabled = false;
  drawTerrain(ctx, v.map, state.area, time, mine ? state.mine : undefined);
  if (mine) {
    // Use a feathered light mask so pillars cast soft shadows across the pixel floor.
    if (
      shadeMap !== v.map ||
      shadeX !== state.hero.x ||
      shadeY !== state.hero.y
    ) {
      shadeMap = v.map;
      shadeX = state.hero.x;
      shadeY = state.hero.y;
      shade ||= document.createElement("canvas");
      shade.width = v.map[0].length;
      shade.height = v.map.length;
      const pen = shade.getContext("2d");
      pen.fillStyle = "#0b101a55";
      pen.fillRect(0, 0, shade.width, shade.height);
      for (
        let y = Math.max(0, shadeY - 5);
        y <= Math.min(v.map.length - 1, shadeY + 5);
        y++
      )
        for (
          let x = Math.max(0, shadeX - 5);
          x <= Math.min(v.map[y].length - 1, shadeX + 5);
          x++
        )
          if (game.visibleAt(state, x, y)) pen.clearRect(x, y, 1, 1);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(shade, 0, 0, shade.width * 32, shade.height * 32);
    ctx.restore();
  }
  ctx.fillStyle = "#ddc3878c";
  for (const p of trail) ctx.fillRect(p.x * 32 + 15, p.y * 32 + 15, 3, 3);
  frames = frames.filter((e) => time - e.start < 900);
  const at = (e, d, delay = 0) =>
    e ? (time - e.start - delay) / d : undefined;
  if (mine) {
    for (const d of state.mine.drops) {
      if (!game.visibleAt(state, d.x, d.y)) continue;
      const ev = frames.findLast(
        (e) => e.type === "drop" && e.x === d.x && e.y === d.y,
      );
      if (ev && time - ev.start < 260) continue;
      drawFigure(ctx, dropFigure(d.item), d.x * 32, d.y * 32, time, {
        drop: at(ev, 360, 260),
      });
      drawMarker(ctx, d.x * 32, d.y * 32, game.markers(state, d.item), time);
    }
    for (const e of game.visibleEnemies(state)) {
      const hit = frames.findLast(
        (f) =>
          f.type === "hit" && f.target !== "hero" && f.x === e.x && f.y === e.y,
      );
      const blow = frames.findLast(
        (f) =>
          f.type === "hit" &&
          f.target === "hero" &&
          f.fromX === e.x &&
          f.fromY === e.y,
      );
      const move = frames.findLast(
        (f) => f.type === "move" && f.target === e.id,
      );
      const p = move ? clamp(at(move, 105), 0, 1) : 1;
      const ex = move ? move.fromX + (e.x - move.fromX) * p : e.x,
        ey = move ? move.fromY + (e.y - move.fromY) * p : e.y;
      drawFigure(ctx, e.kind, ex * 32, ey * 32, time, {
        facing: { x: state.hero.x - e.x, y: state.hero.y - e.y },
        hit: at(hit, 230),
        swing: at(blow, 240),
      });
      if (e.hp < e.maxHp) {
        ctx.fillStyle = "#211820";
        ctx.fillRect(e.x * 32 + 6, e.y * 32 + 1, 20, 2);
        ctx.fillStyle = "#e88969";
        ctx.fillRect(
          e.x * 32 + 6,
          e.y * 32 + 1,
          Math.ceil((20 * e.hp) / e.maxHp),
          2,
        );
      }
    }
    for (const f of frames.filter(
      (e) => e.type === "kill" && time - e.start < 360,
    ))
      drawFigure(ctx, f.kind, f.x * 32, f.y * 32, time, { death: at(f, 360) });
  }
  for (const f of frames.filter(
    (e) => e.type === "hit" && e.kind === "lightning" && time - e.start < 250,
  )) {
    ctx.strokeStyle = "#c5efff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.fromX * 32 + 16, f.fromY * 32 + 16);
    ctx.lineTo((f.fromX + f.x) * 16 + 12, (f.fromY + f.y) * 16 + 11);
    ctx.lineTo((f.fromX + f.x) * 16 + 20, (f.fromY + f.y) * 16 + 22);
    ctx.lineTo(f.x * 32 + 16, f.y * 32 + 16);
    ctx.stroke();
  }
  const move = frames.findLast(
    (e) =>
      e.type === "move" &&
      e.target === "hero" &&
      e.x === state.hero.x &&
      e.y === state.hero.y,
  );
  const p = move ? clamp(at(move, 105), 0, 1) : 1,
    h = state.hero;
  const hx = (move?.fromX ?? h.x) * (1 - p) + h.x * p,
    hy = (move?.fromY ?? h.y) * (1 - p) + h.y * p;
  const swing = frames.findLast((e) => e.type === "hit" && e.target !== "hero");
  drawFigure(ctx, "hero", hx * 32, hy * 32, time, {
    facing,
    swing: at(swing, 240),
    moving: p < 1,
    ...heroAppearance(state),
    hit: at(
      frames.findLast(
        (e) => (e.type === "hit" || e.type === "trap") && e.target === "hero",
      ),
      220,
    ),
  });
  for (const e of frames.filter(
    (f) => ["hit", "trap", "cache"].includes(f.type) && time - f.start < 600,
  )) {
    const t = (time - e.start) / 600;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 4);
    ctx.font = "bold 9px monospace";
    const x = e.x * 32 + 15,
      y = e.y * 32 + 9 - Math.round(t * 11);
    ctx.fillStyle = "#141819";
    const label = e.type === "cache" ? "+" + e.gold : "−" + e.amount;
    ctx.fillText(label, x + 1, y + 1);
    ctx.fillStyle = e.target === "hero" ? "#ffb593" : "#fff0bb";
    ctx.fillText(label, x, y);
    ctx.restore();
  }
  landmarks(v);
  requestAnimationFrame(draw);
}
function resumeMessage() {
  return "Shared campaign resumed · " + (state.area === "town" ? "Midgard town" : "Floor " + state.floor + " · " + getMineTheme(state.mine.style).title);
}
function setup() {
  previousTurn = state.turn;
  townUI = createTownUI({state,show,stat,para,choice,apply,close: () => sheet.close(),inspectStored});
  $("save-status").textContent = save.shared ? (save.resumed ? "Saved to host" : "Paired") : "Local";
  $("message").onclick = () => {
    if (blocked) return;
    show("Field journal", "Recent turns", () => {
      const history = state.turnHistory ?? [];
      if (!history.length) para("Your next turns will appear here.");
      for (const entry of history.slice().reverse()) stat("Turn " + entry.turn, entry.text);
    });
  };
  sheet.addEventListener("cancel", (e) => {
    if (blocked) e.preventDefault();
  });
  hud();
  tell(
    save.resumed ? resumeMessage() : state.area === "town"
      ? "Follow the path to the mine entrance."
      : "Tap the stone floor to explore.",
  );
  for (const id of ["pack", "heal", "portal"])
    paintIcon($(id).querySelector("canvas"), id);
  $("pack").onclick = pack;
  $("menu").onclick = menu;
  $("map-toggle").onclick = floorMap;
  $("run-exit").onclick = () => startExploredTravel(state.mine.exit);
  $("dismiss").onclick = () => sheet.close();
  for (const [id, action] of [
    ["heal", game.heal],
    ["portal", game.portal],
  ])
    $(id).onclick = () => {
      if (!blocked) {
        walking++;
        trail = [];
        apply(action(state));
      }
    };
  board.addEventListener("click", (e) => {
    const r = board.getBoundingClientRect();
    act(
      Math.floor((e.clientX - r.left - view.left) / view.tile),
      Math.floor((e.clientY - r.top - view.top) / view.tile),
    );
  });
  document.addEventListener("keydown", (e) => {
    if (blocked || sheet.open) return;
    const offsets = {
      ArrowUp: [0, -1],
      ArrowRight: [1, 0],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
    };
    if (offsets[e.key]) {
      e.preventDefault();
      act(state.hero.x + offsets[e.key][0], state.hero.y + offsets[e.key][1], false);
    }
    if (e.key === "i") pack();
    if (e.key === "m") floorMap();
  });
  requestAnimationFrame(draw);
  if (save.shared && new URLSearchParams(location.search).has("phone")) {
    history.replaceState(null, "", location.pathname);
    void pairPhone();
  }
}
function prepareCampaign(campaign) {
  game.upgradeMineLayout(campaign);
  ensureEarlyGear(campaign);
  surveyFloor(campaign);
}
openSave(game.createGame, tell, prepareCampaign, text => { $("save-status").textContent = text; })
  .then((s) => {
    save = s;
    state = s.state;
    setup();
    document.addEventListener("visibilitychange", async () => {
      if (document.hidden || !save.shared || blocked) return;
      try {
        if (await save.refresh()) {
          walking++;
          trail = [];
          frames = [];
          if (sheet.open) sheet.close();
          hud();
          previousTurn = state.turn;
          tell(resumeMessage());
        }
      } catch {
        $("save-status").textContent = "Sync paused";
        tell(
          "Could not resume the paired campaign. Reconnect and reload.",
          true,
        );
      }
    });
  })
  .catch((err) => tell(err.message, true));
