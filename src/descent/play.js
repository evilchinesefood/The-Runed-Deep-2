import { activeMineModifier, MINE_MODIFIERS } from "./mine-modifiers.js";
import "./style.css";
import qrcode from "qrcode-generator";
import * as game from "./game.js";
import { riftDefinition, activeRiftId, activeRiftTier, restoreKeeperBests } from "./rift.js";
import { openSpellbook, drawSpellEffects } from "./spellbook-ui.js";
import { mapSignals } from "./mine-survey.js";
import { createHeroSheet, spendSheet, retrainSheet } from "./attributes-ui.js";
import { retrainingQuote } from "./retraining.js";
import { ensureProgression, xpNeeded } from "./progression.js";
import { syncVitals } from "./hero-vitals.js";
import { availableTalents } from "./talents.js";
import { talentSheet } from "./talents-ui.js";
import { corridorNext, decisionAt, isCorridorTile } from "./corridor-travel.js";
import { travelSights, travelInterruption } from "./travel-sights.js";
import { showWorkshop } from "./workshop-ui.js";
import { createTownUI } from "./town-qol-ui.js";
import { recordTurn } from "./turn-history.js";
import { surveyFloor, drawExploredMap, rememberedFinds, rememberFind, retraceRoute } from "./explored-map.js";
import { getMineTheme } from "./mine-themes.js";
import { enemyDefinition } from "./enemy-catalog.js";
import { warningTiles, warningText, drawWarningTiles, drawWindupBadge, drawEnemyReleases } from "./enemy-warnings.js";
import { drawTerrain } from "./terrain.js";
import { drawFrost, drawLootEffects } from "./loot-effect-art.js";
import { drawFigure, drawMarker } from "./figures.js";
import { paintIcon } from "./icons.js";
import {
  equipmentSlot, equipPosition, equipPlan, projectEquipment, buildStats, SLOT_LABELS, equipmentComparison, comparisonLabels,
  heroAppearance,
  dropFigure,
  ensureEarlyGear,
} from "./gear.js";
import { ABILITIES, ATTRIBUTES, SETS, itemDetails } from "./loot-rules.js";
import { abilityName, compareGear, itemStat, nextLoot, packItems, recentGearIds, statNames, wornPosition } from "./pack.js";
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
  shadeY,
  shadeRadius;
let aimedSpell;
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
function clearAim() {
  aimedSpell = undefined;
  $("cancel-aim").hidden = true;
}
function show(tag, title, body) {
  clearAim();
  walking++;
  trail = [];
  $("sheet-tag").textContent = tag;
  $("sheet-title").textContent = title;
  $("sheet-body").replaceChildren();
  body();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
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
let floorMarkers = new Map();
let dangerTiles = [];
function hud() {
  floorMarkers = new Map();
  const town = state.area === "town",
    h = state.hero;
  const foes = game.visibleEnemies(state);
  dangerTiles = warningTiles(foes, (x, y) => game.visibleAt(state, x, y));
  const warning = warningText(foes, h);
  $("threat").hidden = !warning;
  if (warning) {
    $("threat-title").textContent = warning.title;
    $("threat-hint").textContent = warning.hint;
  }
  $("map-toggle").hidden = town && !state.returnTile;
  const exit = state.mine?.exit;
  $("run-exit").hidden = town || !exit || state.mine.survey?.[exit.y]?.[exit.x] !== ">";
  $("run-exit").disabled = foes.length > 0 || Boolean(state.rift && state.mine.enemies.length);
  if (town) {
    $("region").textContent = "Midgard · Town";
    $("place").textContent = "The Resting Stag";
  } else if (state.rift) {
    const rift = state.rift;
    const destination = riftDefinition(activeRiftId(state));
    const gate = !rift.cleared && !state.mine.enemies.length ? " · Stairs open" : "";
    $("region").textContent = destination.title + (activeRiftId(state) === "binding" ? "" : " · Tier " + activeRiftTier(state)) + gate;
    $("place").textContent = rift.cleared ? destination.bossName + " defeated" : activeRiftId(state) === "binding" ? destination.bossName : "Fight " + (rift.stage + 1) + "/3 · " + state.mine.plan;
  } else {
    const progress = game.mineProgress(state);
    const theme = getMineTheme(progress.style);
    $("region").textContent =
      (theme.region ?? "Mines") + (state.descent.difficulty === "hard" ? " · Hard" : "") + " · Floor " +
      state.floor +
      " / " +
      (state.descent.firstFloor + progress.totalFloors - 1);
    const rule = activeMineModifier(state);
    $("place").textContent = theme.title + (rule === "none" ? "" : " · " + MINE_MODIFIERS[rule].name);
  }
  for (const id of ["hp", "mp"]) {
    const max = id === "hp" ? h.maxHp : h.maxMp;
    $(id).textContent = h[id] + " / " + max;
    $(id).parentElement.style.setProperty(
      "--percent",
      (max ? (100 * h[id]) / max : 0) + "%",
    );
  }
  $("gold").textContent = state.gold;
  $("heal").disabled = Boolean(game.spellUnavailable(state, "heal-minor-wounds"));
  $("portal-label").textContent = state.rift ? (state.rift.cleared ? "Claim" : "Leave") : "Portal";
  $("portal").disabled = town
    ? !state.returnTile
    : !state.rift && foes.length > 0;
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
  const riftLoot = events.find(e => e.type === "rift-reward");
  if (riftLoot) tell(riftLoot.name + (riftLoot.rank === "boss" ? " earned. Claim your haul." : " earned. The stairs are open."));
  const eliteLoot = events.find(e => e.type === "elite-reward");
  if (eliteLoot) tell("Elite Hunt reward · " + eliteLoot.name);
  const level = events.findLast(e => e.type === "level");
  if (level) {
    const talent = events.some(event => event.type === "level" && event.talent);
    const reward = riftLoot ? riftLoot.name + " earned. " : events.some(event => event.type === "key") ? "Strongbox unlocked. " : "";
    tell(reward + "Level " + level.level + "! " + (talent ? "Talent and attribute point ready in Pack." : "Attribute point ready in Pack."));
  }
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
  if (result.interaction === "rift-retreat") townUI.exitRift();
  if (result.interaction === "entrance") townUI.entrance();
  const haul = state.lastHaul;
  if (events.some(event => event.type === "haul") && haul &&
      (haul.rift || haul.itemIds.length || haul.ordinary || haul.gold || events.some(event => event.type === "death"))) {
    townUI.recap();
  }
  if (result.interaction === "forge") smith();
  if (result.interaction === "inn") inn();
  return result;
}
function spells() {
  openSpellbook(state, {show, add, choice, cast(spell) {
    sheet.close();
    if (spell.target === "self") {
      apply(game.castSpell(state, spell.id));
      return;
    }
    aimedSpell = spell;
    $("cancel-aim").textContent = "Cancel " + spell.name;
    $("cancel-aim").hidden = false;
    tell(spell.name + (spell.target === "enemy" ? " · Tap a visible enemy." : " · Tap a visible tile."));
  }});
}
function smith() {
  showWorkshop(state, { show, add, choice, stat, para, apply });
}
function inn() {
  show("Town · Inn", "The Resting Stag", () => {
    stat("Health", state.hero.hp + " / " + state.hero.maxHp);
    stat("Mana", state.hero.mp + " / " + state.hero.maxMp);
    const fee = retrainingQuote(state).gold;
    choice("Retrain attributes · " + (fee ? fee + " gold" : "Free"), () => retrainSheet(state, pointUI, inn));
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
function wornPreview(preview) {
  const row = add("div", "", "worn-preview");
  row.append(heroPortrait(heroAppearance(state), "Wearing"), heroPortrait(heroAppearance(preview), "With this item"));
}

let packView = "All";
function itemInfo(item) {
  for (const [label, value] of itemDetails(item)) stat(label, value);
  if (item.locked) stat("Finish", "Permanently sealed");
}
function compareItem(item, position, selectPosition) {
  const plan = equipPlan(state, item, position);
  const comparison = equipmentComparison(state, item, position);
  const {kind} = comparison;
  add("p", comparisonLabels[kind], "gear-verdict verdict-" + kind);
  if (equipmentSlot(item) === "ring") {
    const tabs = add("div", "", "smith-tabs");
    for (const slot of ["ring1", "ring2"]) {
      const button = document.createElement("button");
      button.textContent = SLOT_LABELS[slot];
      button.setAttribute("aria-pressed", String(slot === plan.slot));
      button.onclick = () => selectPosition(slot);
      tabs.append(button);
    }
  }
  if (plan.error) {
    para(plan.error);
    return false;
  }
  wornPreview(projectEquipment(state, item, plan.slot));
  stat(SLOT_LABELS[plan.slot], state[plan.slot]?.name ?? "Empty");
  for (const displaced of plan.displaced) {
    if (displaced.id !== state[plan.slot]?.id) stat("Moves to pack", displaced.name);
  }
  for (const [label, value] of compareGear(state, item, plan.slot, comparison)) stat(label, value);
  return true;
}
function inspectStored(item, position = equipPosition(state, item)) {
  const worn = wornPosition(state, item);
  show(worn ? "Equipped · " + SLOT_LABELS[worn] : "From your pack", item.name, () => {
    if (worn) {
      stat("Equipped", itemStat(item));
      if (worn !== "weapon" && worn !== "torso") choice("Move to pack", () => {
        apply(game.unequipStored(state, worn));
        pack();
      });
    } else if (compareItem(item, position, slot => inspectStored(item, slot))) {
      choice("Equip " + item.name, () => {
        apply(game.equipStored(state, item.id, position));
        pack();
      }, true);
    }
    itemInfo(item);
    choice(item.favorite ? "Remove star" : "Star this item", () => {
      item.favorite = !item.favorite;
      save.store();
      inspectStored(item, position);
    });
    if (!worn && !item.favorite && !item.locked && state.area === "town") {
      choice("Salvage for 2 ordinary pieces", () => {
        show("Salvage", item.name, () => {
          para("Break this item down into two ordinary pieces for the workshop.");
          choice("Salvage item", () => { apply(game.salvageStored(state, item.id)); pack(); }, true);
          choice("Keep item", () => inspectStored(item, position));
        });
      });
    }
    choice("Back to pack", pack);
  });
}

function equipmentSheet() {
  show("Inventory", "Equipped gear", () => {
    const grid = add("div", "", "gear-slots");
    for (const [slot, title] of Object.entries(SLOT_LABELS)) {
      const item = state[slot];
      const button = document.createElement("button");
      button.disabled = !item;
      const label = document.createElement("small");
      label.textContent = title;
      const name = document.createElement("strong");
      name.textContent = item?.name ?? "Empty";
      button.append(label, name);
      if (item) button.onclick = () => inspectStored(item);
      grid.append(button);
    }
    choice("Back to pack", pack);
  });
}
function characterSheet() {
  const stats = buildStats(state);
  show("Inventory", "Character", () => {
    for (const [key, label] of Object.entries(statNames)) {
      if (Object.hasOwn(ATTRIBUTES, key)) continue;
      const unit = ["crit", "block"].includes(key) ? "%" : "";
      stat(label, stats[key] + unit);
    }
    for (const [id, attribute] of Object.entries(ATTRIBUTES)) {
      stat(attribute.name + " · " + stats[id], attribute.description);
    }
    for (const id of stats.abilities) stat(abilityName(id), ABILITIES[id]?.description ?? "Active");
    for (const set of stats.sets) stat(SETS[set.id].name, set.count + " equipped");
    choice("Back to pack", pack);
  });
}
const pointUI = {show, para, stat, choice, add, apply};

function pack() {
  const totals = buildStats(state);
  show("Inventory", "Your pack", () => {
    const loadout = add("div", "", "loadout");
    loadout.append(heroPortrait(heroAppearance(state), "Equipped"));
    const summary = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = totals.damage + " damage · " + totals.armor + " armor";
    summary.append(title);
    for (const [label, action] of [["Equipped gear", equipmentSheet], ["Character stats", characterSheet]]) {
      const button = document.createElement("button");
      button.className = "worn-item";
      button.textContent = label;
      button.onclick = action;
      summary.append(button);
    }
    loadout.append(summary);
    const progress = state.hero.progression;
    stat("Level " + progress.level, progress.xp + " / " + xpNeeded(progress.level) + " XP");
    if (progress.points) choice("Spend point · " + progress.points + " available", () => spendSheet(state, pointUI, pack), true);
    const talentPicks = availableTalents(state);
    choice(talentPicks ? "Choose talent · " + talentPicks + " available" : "Talent trees",
      () => talentSheet(state, pointUI, pack), talentPicks > 0);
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
    const groups = new Map();
    for (const item of items) {
      const type = equipmentSlot(item);
      if (!groups.has(type)) groups.set(type, []);
      groups.get(type).push(item);
    }
    for (const [type, group] of groups) {
      add("h3", SLOT_LABELS[type] ?? (type === "ring" ? "Rings" : type), "pack-group");
      for (const item of group) {
        const button = choice((item.favorite ? "★ " : "") + item.name + " · " + itemStat(item) +
          (packView === "All" && recent.has(item.id) ? " · New" : ""), () => inspectStored(item));
        if (item.rarity) button.dataset.rarity = item.rarity;
      }
    }
  });
}
function inspect(drop, position = equipPosition(state, drop.item)) {
  if (rememberFind(state, drop)) save.store();
  const item = drop.item;
  show("On the ground", item.name, () => {
    if (compareItem(item, position, slot => inspect(drop, slot))) {
      choice("Equip here", () => {
        sheet.close();
        apply(game.equipDrop(state, drop.id, position));
      }, true);
    }
    choice("Keep in pack", () => {
      sheet.close();
      apply(game.takeDrop(state, drop.id));
    });
    itemInfo(item);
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
  show(state.rift ? riftDefinition(activeRiftId(state)).title + " · Fight " + (state.rift.stage + 1) : getMineTheme(state.mine.style).title + " · Floor " + state.floor, state.mine.plan ?? "Explored floor", () => {
    const viewport = add("div", "", "survey-viewport");
    const canvas = document.createElement("canvas");
    viewport.append(canvas);
    canvas.className = "survey-map";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", state.rift ? "Explored Rift chamber · " + state.mine.plan : "Explored passages and known stairs on floor " + state.floor);
    const chart = drawExploredMap(canvas, state.mine, position);
    centerMap = () => viewport.scrollTo(chart.heroX - viewport.clientWidth / 2, chart.heroY - viewport.clientHeight / 2);
    const key = add("div", "", "survey-key");
    const signals = new Set(mapSignals(state.mine).map(signal => signal.kind));
    const signalKey = Object.entries({trap:"× Trap", foe:"! Last sensed foe", cache:"◆ Cache"})
      .filter(([kind]) => signals.has(kind)).map(([,label]) => label);
    for (const label of [inTown ? "● Portal return" : "● You", "━ Walked", "▲ Up", "▼ Down", ...(rememberedFinds(state.mine).length ? ["◆ Loot"] : []), ...signalKey]) {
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
      "Tap a passage to follow it to the next choice. Travel pauses for enemies and new finds. Tap an enemy once per attack. A bow reaches visible foes up to four tiles away.",
    );
    if (state.rift) {
      const destination = riftDefinition(activeRiftId(state));
      stat(destination.title, activeRiftId(state) === "binding" ? "Final encounter" : "Fight " + (state.rift.stage + 1) + " of 3");
      para((activeRiftId(state) === "binding" ? "" : "Clear each room to open its stairs. ") + destination.bossHint + " Claim your haul after the boss falls.");
    } else if (state.area === "mine") {
      const progress = game.mineProgress(state);
      stat(
        getMineTheme(progress.style).title,
        "Floor " + progress.sectionFloor + " of " + progress.sectionLength,
      );
      const rule = activeMineModifier(state);
      if (rule !== "none") stat(MINE_MODIFIERS[rule].name, MINE_MODIFIERS[rule].description);
      if (getMineTheme(progress.style).loot) para(getMineTheme(progress.style).loot.hint);
      para("Approach a door to open it. Stairs lead up or down one floor.");
      para("Striped tiles show where a foe will strike. Read its attack above the map, then step clear, interrupt it, or finish it this turn.");
      para("Strongbox Keepers wind up a heavy swing. Defeat the guard and open its chest for gold and rare or better gear.");
      para("Watch for marked traps. Explore side shafts for tools, salvage and strongboxes. Step onto a find to search it.");
    }
    stat("↑  Green arrow", comparisonLabels.upgrade);
    stat("⇅  Amber arrows", comparisonLabels.tradeoff);
    stat("⚒  Brass hammer", "Stronger base");
    stat("◇  Violet diamond", "Rare effect");
    para(
      "Every fifth kill earns a weapon or armor. Death sends uncollected enemy and rack finds from that floor to your pack. At the blacksmith, sell ordinary gear for gold or spend it on runes and upgrades.",
    );
    stat(
      "Campaign",
      save.shared ? "Paired with host" : "Saved on this browser",
    );
    if (save.shared) choice("Pair phone on this Wi-Fi", pairPhone);
    choice("Resume", () => sheet.close(), true);
    choice("New hero", () => {
      show("New campaign", "Replace this hero?", () => {
        para(save.shared ? "Starting over replaces the hero, gear and mine progress on both paired devices." :
          "Starting over replaces this browser’s hero, gear and mine progress.");
        choice("Keep current hero", menu, true);
        choice("Replace hero and start over", () => {
          const fresh = game.createGame();
          prepareCampaign(fresh);
          for (const key of Object.keys(state)) delete state[key];
          Object.assign(state, fresh);
          previousTurn = state.turn;
          frames = [];
          packView = "All";
          save.store();
          hud();
          showStartScreen();
        });
      });
    });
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
    const area = state.area, floor = state.floor, stage = state.rift?.stage;
    facing = { x: tile.x - previous.x, y: tile.y - previous.y };
    const result = apply(game.step(state, tile.x, tile.y));
    if (ticket !== walking || blocked) return;
    if (!result.ok || result.interaction || state.area !== area || state.floor !== floor || state.rift?.stage !== stage) {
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
  if (aimedSpell) {
    const direction = {x:x - h.x, y:y - h.y};
    const outcome = game.castSpell(state, aimedSpell.id, {x, y});
    if (outcome.ok) {
      clearAim();
      facing = direction;
    }
    apply(outcome);
    return;
  }
  if (state.area === "mine") {
    const enemy = game
      .visibleEnemies(state)
      .find((e) => e.x === x && e.y === y);
    if (enemy) {
      if (!game.canAttack(state, enemy)) {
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
      shadeY !== state.hero.y ||
      shadeRadius !== game.sightRadius(state)
    ) {
      shadeMap = v.map;
      shadeX = state.hero.x;
      shadeY = state.hero.y;
      shadeRadius = game.sightRadius(state);
      shade ||= document.createElement("canvas");
      shade.width = v.map[0].length;
      shade.height = v.map.length;
      const pen = shade.getContext("2d");
      pen.fillStyle = "#0b101a55";
      pen.fillRect(0, 0, shade.width, shade.height);
      for (
        let y = Math.max(0, shadeY - shadeRadius);
        y <= Math.min(v.map.length - 1, shadeY + shadeRadius);
        y++
      )
        for (
          let x = Math.max(0, shadeX - shadeRadius);
          x <= Math.min(v.map[y].length - 1, shadeX + shadeRadius);
          x++
        )
          if (game.visibleAt(state, x, y)) pen.clearRect(x, y, 1, 1);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(shade, 0, 0, shade.width * 32, shade.height * 32);
    ctx.restore();
    drawWarningTiles(ctx, dangerTiles);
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
      if (!floorMarkers.has(d.id)) floorMarkers.set(d.id, game.markers(state, d.item));
      drawMarker(ctx, d.x * 32, d.y * 32, floorMarkers.get(d.id), time);
    }
    for (const e of game.visibleEnemies(state)) {
      const hit = frames.findLast(
        (f) =>
          f.type === "hit" && f.target !== "hero" && f.x === e.x && f.y === e.y,
      );
      const blow = frames.findLast(
        (f) =>
          (f.type === "release" && f.target === e.id) ||
          (f.type === "hit" && f.target === "hero" && f.fromX === e.x && f.fromY === e.y),
      );
      const move = frames.findLast(
        (f) => f.type === "move" && f.target === e.id,
      );
      const p = move ? clamp(at(move, 105), 0, 1) : 1;
      const ex = move ? move.fromX + (e.x - move.fromX) * p : e.x,
        ey = move ? move.fromY + (e.y - move.fromY) * p : e.y;
      const looking = e.intent?.target ?? blow?.aim ?? state.hero;
      drawFigure(ctx, enemyDefinition(e)?.id ?? "kobold", ex * 32, ey * 32, time, {
        intent: e.intent,
        facing: { x: looking.x - e.x, y: looking.y - e.y },
        hit: at(hit, 230),
        swing: at(blow, 240),
      });
      if (aimedSpell && (aimedSpell.target === "enemy" || aimedSpell.burst)) {
        ctx.strokeStyle = "#dfc5fc";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ex * 32 + 2, ey * 32 + 2, 28, 28);
      }
      if (e.mineElite) {
        const x = Math.round(ex * 32), y = Math.round(ey * 32);
        ctx.fillStyle = "#241724";
        ctx.fillRect(x+1,y+3,12,9);
        ctx.fillStyle = "#ffcf70";
        ctx.fillRect(x+3,y+6,8,4);
        for (const dx of [3,6,10]) ctx.fillRect(x+dx,y+4,1,3);
      }
      if (e.intent) drawWindupBadge(ctx, ex * 32, ey * 32);
      if (e.frozen || e.chilled) drawFrost(ctx, ex, ey);
      if (e.sleepUntil > state.turn || e.slowUntil > state.turn) {
        ctx.save();
        ctx.font = "bold 9px monospace";
        ctx.fillStyle = "#241f2e";
        ctx.fillRect(ex * 32 + 24, ey * 32 + 3, 8, 10);
        ctx.fillStyle = "#ead1fa";
        ctx.fillText(e.sleepUntil > state.turn ? "z" : "↓", ex * 32 + 25, ey * 32 + 11);
        ctx.restore();
      }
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
  for (const arrow of frames.filter(e => e.type === "arrow" && time - e.start < 170)) {
    const progress = clamp(at(arrow, 170), 0, 1);
    const dx = arrow.x - arrow.fromX, dy = arrow.y - arrow.fromY;
    const length = Math.hypot(dx, dy) || 1;
    const x = (arrow.fromX + progress * dx) * 32 + 16;
    const y = (arrow.fromY + progress * dy) * 32 + 16;
    ctx.beginPath();
    ctx.strokeStyle = "#f4d799";
    ctx.lineWidth = 2;
    ctx.moveTo(x - 8 * dx / length, y - 8 * dy / length);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  drawLootEffects(ctx, frames, time);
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
  drawEnemyReleases(ctx, frames, time);
  drawSpellEffects(ctx, frames, time);
  for (const e of frames.filter(f => ["hit", "trap", "cache"].includes(f.type))) {
    const shard = e.kind === "shard";
    const shardArc = e.via === "shatter";
    const delay = shardArc ? 240 : shard ? 145 : 0;
    const t = (time - e.start - delay) / 600;
    if (t < 0 || t >= 1) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 4);
    ctx.font = "bold 9px monospace";
    const x = e.x * 32 + (shard ? 2 : shardArc ? 22 : 12),
      y = e.y * 32 + 9 - Math.round(t * 11);
    ctx.fillStyle = "#141819";
    const label = e.type === "cache" ? "+" + e.gold : "−" + e.amount;
    ctx.fillText(label, x + 1, y + 1);
    ctx.fillStyle = e.target === "hero" ? "#ffb593" : shard ? "#a8effc" : "#fff0bb";
    ctx.fillText(label, x, y);
    ctx.restore();
  }
  landmarks(v);
  requestAnimationFrame(draw);
}
function resumeMessage() {
  if (state.rift) return "Rift resumed · " + state.mine.plan;
  return "Shared campaign resumed · " + (state.area === "town" ? "Midgard town" : "Floor " + state.floor + " · " + getMineTheme(state.mine.style).title);
}
function setup() {
  previousTurn = state.turn;
  townUI = createTownUI({state,show,add,stat,para,choice,apply,close: () => sheet.close(),inspectStored});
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
    if (blocked || state.hero.progression.creating) e.preventDefault();
  });
  hud();
  tell(
    save.resumed ? resumeMessage() : state.area === "town"
      ? "Follow the path to the mine entrance."
      : "Tap the stone floor to explore.",
  );
  for (const id of ["pack", "spells", "heal", "portal"])
    paintIcon($(id).querySelector("canvas"), id);
  $("pack").onclick = pack;
  $("spells").onclick = spells;
  const cancelCast = () => { clearAim(); tell("Cast canceled."); };
  $("cancel-aim").onclick = cancelCast;
  $("menu").onclick = menu;
  $("map-toggle").onclick = floorMap;
  $("run-exit").onclick = () => { clearAim(); startExploredTravel(state.mine.exit); };
  $("dismiss").onclick = () => sheet.close();
  for (const [id, action] of [
    ["heal", game.heal],
    ["portal", game.portal],
  ])
    $(id).onclick = () => {
      if (!blocked) {
        walking++;
        trail = [];
        clearAim();
        if (id === "portal" && state.rift) townUI.exitRift();
        else apply(action(state));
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
    if (e.key === "Escape" && aimedSpell) cancelCast();
    if (e.key === "s") spells();
    if (e.key === "i") pack();
    if (e.key === "m") floorMap();
  });
  requestAnimationFrame(draw);
  showStartScreen();
}
function showStartScreen() {
  if (state.hero.progression.creating) {
    $("dismiss").hidden = true;
    createHeroSheet(state, pointUI, () => {
      $("dismiss").hidden = false;
      sheet.close();
      showStartScreen();
    });
    return;
  }
  $("dismiss").hidden = blocked;
  if (save.shared && new URLSearchParams(location.search).has("phone")) {
    history.replaceState(null, "", location.pathname);
    void pairPhone();
  }
}
function prepareCampaign(campaign) {
  game.upgradeMineLayout(campaign);
  restoreKeeperBests(campaign);
  ensureEarlyGear(campaign);
  ensureProgression(campaign);
  syncVitals(campaign);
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
          clearAim();
          if (sheet.open) sheet.close();
          hud();
          previousTurn = state.turn;
          tell(resumeMessage());
          showStartScreen();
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
