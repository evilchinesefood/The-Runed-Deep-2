import { mineTier } from "./mine-difficulty.js";
import { combatCamera, drawEnemyIndicators } from "./combat-camera.js";
import { setWorkbench, workbenchItem } from "./workbench.js";
import { eyeIcon, watchItemControls } from "./gear-watch-ui.js";
import { watchedEffects, watchLabel } from "./gear-watch.js";
import { markSalvage, salvageEligible } from "./marked-salvage.js";
import { lodgeOf, selectHero, replaceActiveHero } from "./lodge.js";
import { heroSlots, sharedChest } from "./lodge-ui.js";
import { activeMineModifier, MINE_MODIFIERS } from "./mine-modifiers.js";
import "./style.css";
import "./town-ui.css";
import "./pack.css";
import { gearPickerFace, itemFace } from "./pack-item-ui.js";
import "./town-markers.css";
import { townBuildingAt, townDoors } from "./town-layout.js";
import { townServices } from "./town-services.js";

import qrcode from "qrcode-generator";
import * as game from "./game.js";
import { temperCrossover } from "./blacksmith.js";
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
import { outfitterRack } from "./outfitter.js";
import { showOutfitter } from "./outfitter-ui.js";
import { setSheetService } from "./sheet-heading.js";
import { showWorkshop } from "./workshop-ui.js";
import { createTownUI } from "./town-qol-ui.js";
import { recordTurn } from "./turn-history.js";
import { surveyFloor, drawExploredMap, rememberedFinds, rememberFind, retraceRoute } from "./explored-map.js";
import { getMineTheme } from "./mine-themes.js";
import { enemyDefinition } from "./enemy-catalog.js";
import { warningTiles, warningText, drawWarningTiles, drawEnemyBadges, drawEnemyReleases } from "./enemy-warnings.js";
import { drawTerrain } from "./terrain.js";
import { drawAshEmber, drawBurning, drawFrost, drawLootEffects } from "./loot-effect-art.js";
import { drawFigure, drawMarker } from "./figures.js";
import { paintIcon } from "./icons.js";
import {
  equipmentSlot, equipPosition, equipPlan, projectEquipment, buildStats, SLOT_LABELS, equipmentComparison, comparisonLabels,
  heroAppearance,
  dropFigure,
  ensureEarlyGear,
} from "./gear.js";
import { ABILITIES, AFFIXES, ATTRIBUTES, SETS, SOCKET_RUNES, itemDetails, affixRollText, perfectAffixes, statUnit } from "./loot-rules.js";
import { abilityName, compareGear, nextLoot, packItems, recentGearIds, statNames, wornPosition } from "./pack.js";
import { openCompendium } from "./compendium-ui.js";
import { openItemEntry } from "./item-entry.js";
import { linkItemTerms } from "./item-reference-ui.js";
import { readyPowers } from "./power-readiness.js";
import { openSave } from "./save.js";

const $ = (id) => document.getElementById(id);
const board = $("board"),
  ctx = board.getContext("2d"),
  sheet = $("sheet");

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
function tell(message, lock = false, retrySave) {
  $("notice").textContent = message;
  if (lock) {
    $("dismiss").hidden = true;
    blocked = true;
    walking++;
    show("Shared campaign", retrySave ? "Save paused" : "Reload your save", () => {
      para(message);
      if (retrySave) {
        const button = choice("Retry save", async () => {
          button.disabled = true;
          if (await retrySave()) {
            blocked = false;
            $("dismiss").hidden = false;
            sheet.close();
            tell("Turn saved.");
            showStartScreen();
          }
        }, true);
      } else choice("Reload", () => location.reload(), true);
    });
  }
}
function clearAim() {
  aimedSpell = undefined;
  $("cancel-aim").hidden = true;
}
let renderCurrentSheet;
function show(tag, title, body, service) {
  renderCurrentSheet = () => show(tag, title, body, service);
  clearAim();
  walking++;
  trail = [];
  setSheetService(sheet, service);
  const help = $("service-help");
  help.hidden = !service;
  help.onclick = service ? () => explainService(service, () => show(tag, title, body, service)) : null;
  if (service) help.setAttribute("aria-label", "About " + townServices[service].name);
  $("sheet-tag").textContent = tag;
  $("sheet-title").textContent = title;
  $("sheet-body").replaceChildren();
  body();
  if (!sheet.open) sheet.showModal();
  else if (!sheet.contains(document.activeElement)) $("sheet-title").focus({preventScroll:true});
  sheet.scrollTop = 0;
  $("sheet-body").scrollTop = 0;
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
  return el;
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
  const ready = readyPowers(state);
  $("ready-powers").hidden = !ready;
  if ($("ready-powers").textContent !== ready) $("ready-powers").textContent = ready;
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
    $("region").textContent = "Town";
    $("place").textContent = "Midgard";
  } else if (state.endless) {
    $("region").textContent = "Endless Descent · Depth " + state.endless.depth;
    $("place").textContent = getMineTheme(state.mine.style).title + " · Floor " + state.floor + "/3";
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
      mineTier(state.descent.difficulty).label + " · Floor " +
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
  const pending = h.progression.points + availableTalents(state);
  $("pack-points").hidden = !pending;
  $("pack-points").textContent = pending;
  $("pack").setAttribute("aria-label", pending ? "Pack, " + pending + " unspent upgrades" : "Pack");
  const healReason = game.spellUnavailable(state, "heal-minor-wounds");
  $("heal").disabled = Boolean(healReason);
  $("heal").title = healReason || "Cast Heal Minor Wounds";
  $("portal-label").textContent = state.endless ? "Leave" : state.rift ? (state.rift.cleared ? "Claim" : "Leave") : town && state.returnTile ? "Return" : "Portal";
  $("portal").disabled = town
    ? !state.returnTile
    : !state.rift && !state.endless && foes.length > 0;
  const healHint = !healReason ? "" : h.hp >= h.maxHp ? "Life full" : healReason.startsWith("Need ") ? healReason.split(".")[0] : "Unlearned";
  $("heal-reason").textContent = healHint;
  $("heal-reason").hidden = !healHint;
  $("portal-reason").textContent = town ? "No return yet" : "Foes nearby";
  $("portal-reason").hidden = !$("portal").disabled;
}
function apply(result) {
  let notice = result.message;
  const now = performance.now(),
    map = game.mapOf(state);
  if (lastScene !== map) {
    frames = [];
    lastScene = map;
  }
  const events = result.events ?? [];
  const blasts = events.filter(e=>e.type==="detonate").length;
  if (blasts) notice = blasts === 1 ? "Detonation · burning foe exploded" : "Chain detonation · " + blasts + " blasts";
  else if (events.some(e=>e.type==="ignite" && e.via==="kiln")) notice = "The vents light the Cinder Newt.";
  else if (events.some(e=>e.type==="ignite")) notice = "Ignited · burns for 2 turns";
  const riftLoot = events.find(e => e.type === "rift-reward");
  if (riftLoot) notice = riftLoot.name + (riftLoot.rank === "boss" ? " earned. Claim your haul." : " earned. The stairs are open.");
  const eliteLoot = events.find(e => e.type === "elite-reward");
  if (eliteLoot) notice = "Elite Hunt reward · " + eliteLoot.name;
  const warden = events.find(event => event.type === "depth-warden");
  if (warden) notice = "Depth Warden defeated. Take the downstairs to clear this depth.";
  const level = events.findLast(e => e.type === "level");
  if (level) {
    const talent = events.some(event => event.type === "level" && event.talent);
    const reward = riftLoot ? riftLoot.name + " earned. " : events.some(event => event.type === "key") ? "Strongbox unlocked. " : "";
    notice = reward + "Level " + level.level + "! " + (talent ? "Talent and attribute point ready in Pack." : "Attribute point ready in Pack.");
  }
  const mineUnlock = events.find(event => event.type === "mine-tier");
  if (mineUnlock) {
    const unlocked = getMineTheme(mineUnlock.region).title + " Tier " + mineUnlock.tier + " unlocked.";
    notice = notice ? notice + " " + unlocked : unlocked;
  }
  if (notice) tell(notice);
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
  if (result.interaction === "endless-retreat") townUI.exitEndless();
  if (result.interaction === "rift-retreat") townUI.exitRift();
  if (result.interaction === "entrance") townUI.entrance();
  const haul = state.lastHaul;
  if (events.some(event => event.type === "haul") && haul &&
      (haul.rift || haul.endless || haul.itemIds.length || haul.ordinary || haul.gold || events.some(event => event.type === "death"))) {
    townUI.recap();
  }
  if (["A", "R", "O"].includes(result.interaction)) openTownShop(result.interaction);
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
function smith(service = "F") {
  showWorkshop(state, { show, add, choice, stat, para, apply }, service);
}
function openTownShop(type) {
  if (type === "O") showOutfitter(state, { show, add, para, choice, apply, compareItem, itemInfo, inspectStored });
  else smith(type);
}
function explainService(type, back) {
  const {name, options} = townServices[type];
  show("Town services", name, () => {
    for (const [label, description] of options) {
      add("h3", label, "service-name");
      add("p", description, "service-description");
    }
    choice(back ? "Back to " + name : "Back to town", back ?? (() => sheet.close()));
  });
}
function inn() {
  show("Town · Inn", "The Resting Stag", () => {
    choice("Shared chest · " + lodgeOf(state).chest.length + " stored", () => sharedChest(state, pointUI, inn));
    choice("Your heroes", () => openHeroes(inn));
    const fee = retrainingQuote(state).gold;
    choice("Retrain attributes · " + (fee ? fee + " gold" : "Free"), () => retrainSheet(state, pointUI, inn));
    choice("Back to town", () => sheet.close());
  }, "I");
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
function detailRows(title, rows) {
  if (!rows.length) return;
  const panel = add("details", "", "gear-details");
  const toggle = document.createElement("summary");
  toggle.textContent = title;
  panel.append(toggle);
  for (const [name, value] of rows) {
    const row = document.createElement("div");
    row.className = "stat";
    const amount = document.createElement("strong");
    amount.textContent = value;
    row.append(name, amount);
    panel.append(row);
  }
}
function previewHunt(hunt) {
  const body = $("sheet-body");
  // Keep the exact Compendium search or item entry alive while browsing tiers.
  const title = $("sheet-title").textContent, tag = $("sheet-tag").textContent;
  const scroll = body.scrollTop;
  const nodes = [...body.childNodes];
  const back = () => {
    show(tag, title, () => body.append(...nodes));
    body.scrollTop = scroll;
  };
  townUI.previewHunt(hunt, back);
}

function walkToEntrance(onArrival) {
  sheet.close();
  const y = game.TOWN_MAP.findIndex(row => row.includes("E"));
  const x = game.TOWN_MAP[y].indexOf("E");
  if (state.hero.x === x && state.hero.y === y) onArrival();
  else walk(x, y, {onArrival});
}
function openItemReference(entry, source) {
  const body = $("sheet-body");
  const redraw = renderCurrentSheet;
  const scrollTop = body.scrollTop;
  const expanded = [...body.querySelectorAll("details")].map(panel => panel.open);
  const sourceIndex = [...body.querySelectorAll(".item-term")].indexOf(source);
  const back = () => {
    redraw();
    [...body.querySelectorAll("details")].forEach((panel, i) => { panel.open = expanded[i] ?? false; });
    body.querySelectorAll(".item-term")[sourceIndex]?.focus({preventScroll:true});
    body.scrollTop = scrollTop;
  };
  openItemEntry(state, {show, add, para, stat, choice, apply, back, previewHunt}, entry.category, entry.id);
}

function itemInfo(item) {
  const names = (item.affixes ?? []).map(affix => AFFIXES[affix.id]?.name).filter(Boolean);
  if (names.length) stat("Affixes", names.join(" · "));
  for (const affix of perfectAffixes(item))
    add("p", "♛ Perfect roll · " + affixRollText(item, affix), "perfect-roll");
  const rows = itemDetails(item);
  if (item.locked) rows.push(["Finish", "Permanently sealed"]);
  detailRows("Item details · " + (item.rarity ?? "common"), rows);
  watchItemControls(state,item,add,apply);
  linkItemTerms($("sheet-body"), item, openItemReference);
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
  const rows = compareGear(state, item, plan.slot, comparison);
  const full = Object.entries(statNames).map(([key,label]) => {
    const row = rows.find(([name])=>name === label);
    if (row) return row;
    const unit = statUnit(key);
    return [label, String(comparison.before[key]) + unit + " · unchanged"];
  });
  for (const key of ["damage","armor","fireResist","coldResist"]) {
    if ((key === "fireResist" || key === "coldResist") && comparison.before[key] === comparison.after[key]) continue;
    const [label,value] = full.find(([name])=>name === statNames[key]);
    const delta = comparison.after[key] - comparison.before[key];
    stat(label,value).dataset.change = delta > 0 ? "gain" : delta < 0 ? "loss" : "same";
  }
  const crossover = temperCrossover(state, item);
  if (crossover) {
    const {count,gold,damage,current} = crossover;
    stat("After " + count + (count === 1 ? " temper" : " tempers") + " · " + gold + " gold",
      damage + " hero damage vs " + current + " now");
  }
  for (const label of ["Gain effect", "Lose effect"]) {
    const names = rows.filter(row => row[0] === label).map(row => row[1]);
    if (names.length) stat(label, names.join(" · ")).dataset.change = label === "Gain effect" ? "gain" : "loss";
  }
  const extra = rows.filter(([name])=>!full.some(([label])=>label === name));
  detailRows("Full comparison", [...full,...extra]);
  return true;
}
function inspectStored(item, position = equipPosition(state, item), back = {label:"Back to pack",open:pack}) {
  const worn = wornPosition(state, item);
  show(worn ? "Equipped · " + SLOT_LABELS[worn] : "From your pack", item.name, () => {
    if (back.review) {
      const {index,count,step} = back.review;
      const nav = add("div","","haul-review-nav");
      nav.setAttribute("aria-label","Haul navigation");
      const previous = choice("Previous",() => step(-1),false,index === 0);
      const cursor = document.createElement("strong");
      cursor.textContent = (index+1) + " of " + count;
      const next = choice("Next",() => step(1),false,index === count-1);
      nav.append(previous,cursor,next);
    }
    itemFace(add("div", "", "pack-inspect-face"), item, null, SLOT_LABELS[worn ?? position]);
    if (worn) {
      for (const [label,value] of itemDetails(item)) {
        if (["Innate","On hit","Socket",item.name].includes(label) && value !== "Empty")
          stat(label === item.name ? "Signature" : label, String(value).split(" · ")[0]);
      }
      if (worn !== "weapon" && worn !== "torso") choice("Move to pack", () => {
        apply(game.unequipStored(state, worn));
        if (back.review) inspectStored(item,position,back); else back.open();
      });
    } else if (compareItem(item, position, slot => inspectStored(item, slot, back))) {
      choice("Equip " + item.name, () => {
        apply(game.equipStored(state, item.id, position));
        if (back.review) inspectStored(item,position,back); else back.open();
      }, true);
    }
    if (!worn) {
      const current = workbenchItem(state);
      const assigned = current?.id === item.id;
      choice(assigned ? "Remove from workbench" : current ? "Replace " + current.name + " on workbench" : "Set on workbench", () => {
        apply(setWorkbench(state,assigned ? null : item.id));
        inspectStored(item,position,back);
      });
    }
    itemInfo(item);
    choice(item.favorite ? "Remove star" : "Star this item", () => {
      item.favorite = !item.favorite;
      if (item.favorite) delete item.salvageMarked;
      save.store();
      inspectStored(item, position, back);
    });
    if (salvageEligible(state,item)) choice(item.salvageMarked ? "Remove salvage mark" : "Mark for salvage", () => {
      apply(markSalvage(state,item.id,!item.salvageMarked));
      inspectStored(item,position,back);
    });
    if (salvageEligible(state,item) && state.area === "town") {
      choice("Salvage for 2 scrap", () => {
        show("Salvage", item.name, () => {
          para("Break this item down for 2 scrap.");
          if (item.rune) stat("Return to rune pouch", SOCKET_RUNES[item.rune]?.name ?? item.rune);
          choice("Salvage item", () => { apply(game.salvageStored(state, item.id)); back.open(); }, true);
          choice("Keep item", () => inspectStored(item, position, back));
        });
      });
    }
    choice(back.label, back.open);
  });
}

function packItemButton(item, position, renderList, label) {
  const button = choice("", () => {
    const scroll = $("sheet-body").scrollTop;
    const back = () => {
      renderList();
      const body = $("sheet-body");
      const previous = Array.from(body.querySelectorAll("button[data-gear-id]"))
        .find(node => node.dataset.gearId === item.id);
      previous?.focus({preventScroll:true});
      body.scrollTop = scroll;
    };
    inspectStored(item, position, {label, open:back});
  });
  button.dataset.gearId = item.id;
  return button;
}

function equipmentSheet() {
  show("Inventory", "Your pack", () => {
    packNavigation(true);
    const entries = Object.entries(SLOT_LABELS);
    for (const [slot, title] of entries) {
      const item = state[slot];
      if (!item) continue;
      const button = packItemButton(item, slot, equipmentSheet, "Back to equipped gear");
      itemFace(button, item, item.name, title);
    }
    const empty = entries.filter(([slot]) => !state[slot]);
    detailRows("Empty slots · " + empty.length, empty.map(([, title]) => [title, "Empty"]));
  });
}
function characterSheet(back, backLabel = "Back to pack") {
  const stats = buildStats(state);
  show("Inventory", "Character", () => {
    const other = [];
    for (const [key,label] of Object.entries(statNames)) {
      if (Object.hasOwn(ATTRIBUTES,key)) continue;
      const row = [label,stats[key] + (statUnit(key))];
      if (stats[key] || key === "armor" || key === "damage") stat(...row);
      else other.push(row);
    }
    detailRows("Inactive stats", other);
    detailRows("Attributes", Object.entries(ATTRIBUTES).map(([id,a])=>[a.name + " · " + stats[id],a.description]));
    for (const id of stats.abilities) stat(abilityName(id), ABILITIES[id]?.description ?? "Active");
    for (const set of stats.sets) stat(SETS[set.id].name, set.count + " equipped");
    choice(backLabel, back);
  });
}
const pointUI = {show, para, stat, choice, add, apply};

function packNavigation(equipped) {
  const tabs = add("nav", "", "smith-tabs pack-sections");
  tabs.setAttribute("aria-label", "Inventory sections");
  for (const [name, action, selected] of [["Carried", pack, !equipped], ["Equipped", equipmentSheet, equipped]]) {
    const tab = document.createElement("button");
    tab.textContent = name;
    tab.setAttribute("aria-pressed", String(selected));
    tab.onclick = action;
    tabs.append(tab);
  }
  const loadout = add("div", "", "loadout pack-loadout");
  loadout.append(heroPortrait(heroAppearance(state), ""));
  const summary = document.createElement("div");
  const totals = buildStats(state);
  const title = document.createElement("strong");
  title.textContent = totals.damage + " damage · " + totals.armor + " armor";
  const stats = document.createElement("button");
  stats.className = "worn-item";
  stats.textContent = "Character stats · Lv " + state.hero.progression.level;
  stats.onclick = () => characterSheet(equipped ? equipmentSheet : pack);
  summary.append(title, stats);
  loadout.append(summary);
}

function pack() {
  show("Inventory", "Your pack", () => {
    packNavigation(false);
    const progress = state.hero.progression;
    if (progress.points) choice("Spend point · " + progress.points + " available", () => spendSheet(state, pointUI, pack), true);
    const talentPicks = availableTalents(state);
    if (talentPicks) choice("Choose talent · " + talentPicks + " available",
      () => talentSheet(state, pointUI, pack), true);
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
      const type = watchedEffects(state,item).length ? "Watched finds" : equipmentSlot(item);
      if (!groups.has(type)) groups.set(type, []);
      groups.get(type).push(item);
    }
    for (const [type, group] of groups) {
      add("h3", SLOT_LABELS[type] ?? (type === "ring" ? "Rings" : type), "pack-group");
      for (const item of group) {
        const button = packItemButton(item, equipPosition(state, item), pack, "Back to pack");
        itemFace(button, item, (item.favorite ? "★ " : "") + item.name);
        const info = document.createElement("small");
        const {kind} = equipmentComparison(state,item);
        const labels = [];
        const watches = watchedEffects(state,item);
        if (watches.length) labels.push("Watched · " + watches.map(watchLabel).join(", "));
        if (item.id === state.hero.workbenchId) labels.push("Workbench");
        if (item.salvageMarked) labels.push("Marked for salvage");
        if (kind === "upgrade" || kind === "tradeoff" || kind === "blocked") labels.push(comparisonLabels[kind]);
        if (perfectAffixes(item).length) {
          const badge = document.createElement("span");
          badge.className = "pack-roll-crown";
          badge.textContent = " ♛";
          badge.setAttribute("aria-label", "Perfect roll");
          button.querySelector("strong").append(badge);
        }
        if (packView === "All" && recent.has(item.id)) labels.push("New");
        info.className = "pack-item-note verdict-" + kind;
        info.textContent = labels.join(" · ");
        if (watches.length) info.prepend(eyeIcon());
        if (labels.length) button.querySelector(".pack-item-copy").append(info);
      }
    }
    detailRows("Progress & supplies", [
      ["Level " + progress.level,progress.xp + " / " + xpNeeded(progress.level) + " XP"],
      ["Ordinary gear",state.ordinary],["Next find",nextLoot(state.kills)],
    ]);
    if (!talentPicks) choice("Talent trees", () => talentSheet(state, pointUI, pack));
    if (state.lastHaul) choice("Review last haul", () => townUI.recap({label:"Back to pack",open:pack}));
  });
}
function inspect(drop, position = equipPosition(state, drop.item), backToPile) {
  if (rememberFind(state, drop)) save.store();
  const item = drop.item;
  show("On the ground", item.name, () => {
    itemFace(add("div", "", "pack-inspect-face"), item, null, SLOT_LABELS[position]);
    if (compareItem(item, position, slot => inspect(drop, slot, backToPile))) {
      choice("Equip here", () => {
        sheet.close();
        apply(game.equipDrop(state, drop.id, position));
      }, true);
    }
    choice("Keep in pack", () => {
      sheet.close();
      apply(game.takeDrop(state, drop.id));
    });
    const bench = workbenchItem(state);
    choice(bench ? "Replace " + bench.name + " on workbench" : "Send to workbench", () => {
      const pickedUp = game.takeDrop(state, drop.id);
      sheet.close();
      apply(pickedUp.ok ? setWorkbench(state, item.id) : pickedUp);
    });
    if (backToPile) choice("Back to drops", backToPile);
    itemInfo(item);
  });
}
function inspectPile(x, y) {
  const drops = state.mine.drops.filter((d) => d.x === x && d.y === y);
  if (drops.length === 1) return inspect(drops[0]);
  if (!drops.length) return;
  show("On the ground", "Choose a drop", () => {
    for (const drop of drops) {
      const button = choice("", () => inspect(drop, undefined, () => inspectPile(x, y)));
      gearPickerFace(button, drop.item);
    }
  });
}
async function pairPhone() {
  if (blocked) return;
  show("Shared campaign", "Pair another device", () => {
    para("Getting your private link…");
    choice("Back to menu", menu);
  });
  const loading = renderCurrentSheet;
  const stillOpen = () => !blocked && sheet.open && renderCurrentSheet === loading;
  try {
    const link = await save.phoneLink();
    if (!stillOpen()) return;
    show("Shared campaign", "Play on your phone", () => {
      para(
        save.hosted
          ? "Scan with your phone camera or open the private link on another device. Anyone with this link can play your campaign."
          : "Scan with your phone camera on the same Wi-Fi. Keep the Mac launcher running.",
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
      const feedback = add("p", "", "pair-feedback");
      feedback.setAttribute("role", "status");
      choice(
        "Copy private link",
        async () => {
          try {
            await navigator.clipboard.writeText(link);
            feedback.textContent = "Private link copied.";
          } catch {
            field.select();
            feedback.textContent = "Press and hold the selected link to copy it.";
          }
        },
        true,
      );
      choice("Back to menu", menu);
    });
  } catch (err) {
    if (!stillOpen()) return;
    show("Shared campaign", "Pair another device", () => {
      para(err.message);
      choice("Try again", pairPhone);
      choice("Back to menu", menu);
    });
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
    const key = add("details", "", "guide-topic map-key");
    const legendTitle = document.createElement("summary");
    legendTitle.textContent = "Map symbols";
    const symbols = document.createElement("div");
    symbols.className = "survey-key";
    key.append(legendTitle, symbols);
    const signals = new Set(mapSignals(state.mine).map(signal => signal.kind));
    const signalKey = Object.entries({trap:"× Trap", foe:"! Last sensed foe", cache:"▣ Cache"})
      .filter(([kind]) => signals.has(kind)).map(([,label]) => label);
    for (const label of [inTown ? "● Portal return" : "● You", "━ Walked", ...(state.mine.survey?.[state.mine.entry?.y]?.[state.mine.entry?.x] === "<" ? ["▲ Up"] : []), ...(state.mine.survey?.[state.mine.exit?.y]?.[state.mine.exit?.x] === ">" ? ["▼ Down"] : []), ...(rememberedFinds(state.mine).length ? ["◆ Loot"] : []), ...signalKey]) {
      const item = document.createElement("span");
      item.textContent = label;
      symbols.append(item);
    }
    const finds = rememberedFinds(state.mine);
    const landmarks = [...finds.map(d => ({ x:d.x, y:d.y, name:d.item.name })), ...[
      [state.mine.entry, "Upstairs"], [state.mine.exit, "Downstairs"],
    ].filter(([p]) => p && ["<", ">"].includes(state.mine.survey?.[p.y]?.[p.x]))
      .map(([p,name]) => ({...p,name}))];
    const picker = document.createElement("select");
    picker.setAttribute("aria-label", "Known landmarks and loot");
    picker.className = "survey-picker";
    picker.add(new Option(inTown ? "Locate stairs or loot…" : "Walk to stairs or loot…", ""));
    landmarks.forEach(({name}, i) => picker.add(new Option(name, String(i))));
    if (landmarks.length) $("sheet-body").append(picker);
    const status = add("p", inTown ? "Drag to look around. Return through the portal to travel." :
      "Tap explored ground to walk there. Drag to look around.", "sheet-note");
    status.setAttribute("role", "status");
    $("sheet-body").append(key);
    function select(point) {
      if (inTown) {
        const mark = landmarks.find(p => p.x === point.x && p.y === point.y);
        if (mark) {
          const at = chart.centerOf(mark);
          viewport.scrollTo(at.x - viewport.clientWidth / 2, at.y - viewport.clientHeight / 2);
          status.textContent = mark.name + " · Return through the portal to travel.";
        }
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
function fieldGuide() {
  show("Game menu", "Field guide", () => {
    if (state.area === "mine" && !state.endless && !state.rift) {
      const theme = getMineTheme(state.mine.style);
      if (theme.loot) guideTopic("Loot in " + theme.title, [theme.loot.hint]);
    }
    guideTopic("Movement and combat", [
      "Tap a passage to walk to the next decision. Tap a monster once to attack. A bow reaches up to four tiles.",
      "Striped tiles mark an incoming attack. Step clear, interrupt the attacker, or finish it this turn.",
      "Once you find the downstairs, use Stairs to run there. You can also tap explored ground on the map. Travel stops for threats and new discoveries.",
    ]);
    guideTopic("Loot markers", [
      "↑  Straight upgrade · At least one improvement with no losses.",
      "⇅  Tradeoff · You gain something and give something up.",
      "⚒  Stronger base · Consider taking it to the blacksmith.",
      "◇  Rare effect · Inspect it even if its base is weaker.",
      "♛  Perfect roll · An affix reached the top of its roll range.",
    ]);
    guideTopic("Loot and returning to town", [
      "Tap a drop to compare or equip it. Every fifth kill earns a weapon or armor.",
      "Use Portal with no enemies in sight. Return takes you back to the same tile.",
      "Death keeps your gear and sends uncollected enemy and rack finds from that floor to your pack. Visit the smith to sell ordinary gear or improve a favorite.",
    ]);
    guideTopic("Town shops", [
      "Tap a building or its sign to walk to its counter. Tap ? for its services.",
      "Temper and seal at the Blacksmith. Reroll, cleanse, and imprint at the Enchanter. Craft, fit, or fuse runes at the Rune Forge.",
      "At the Outfitter, compare a piece before you buy it. Each hero’s rack refreshes on a mine floor clear or death. Portal trips keep the rack.",
    ]);
    choice("Back to menu", menu);
  });
}

function guideTopic(title, lines) {
  const topic = add("details", "", "guide-topic");
  const summary = document.createElement("summary");
  summary.textContent = title;
  topic.append(summary);
  for (const line of lines) {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    topic.append(paragraph);
  }
}

function menu() {
  show("The Runed Deep II", "Game menu", () => {
    if (state.endless) {
      stat("Depth " + state.endless.depth, "Floor " + state.floor + " of 3");
      para("Defeat the Depth Warden on floor 3, then take the stairs.");
    } else if (state.rift) {
      const rift = riftDefinition(activeRiftId(state));
      stat(rift.title, state.rift.cleared ? "Cleared" : activeRiftId(state) === "binding" ? "Final encounter" : "Fight " + (state.rift.stage + 1) + " of 3");
      para(state.rift.cleared ? "Claim your haul to return." : rift.bossHint);
    } else if (state.area === "mine") {
      const progress = game.mineProgress(state);
      const theme = getMineTheme(progress.style);
      stat(theme.title, mineTier(state.descent.difficulty).label + " · Floor " + progress.sectionFloor + " of " + progress.sectionLength);
      const rule = activeMineModifier(state);
      if (rule !== "none") stat(MINE_MODIFIERS[rule].name, MINE_MODIFIERS[rule].description);

    }
    const hero = choice("Character", () => characterSheet(menu, "Back to menu"));
    hero.classList.add("menu-heroes");
    const portrait = heroPortrait(heroAppearance(state), "").querySelector("canvas");
    const summary = document.createElement("small");
    const totals = buildStats(state);
    summary.textContent = "Hero " + lodgeOf(state).active + " · Lv " + state.hero.progression.level +
      " · " + totals.damage + " damage · " + totals.armor + " armor";
    hero.prepend(portrait);
    hero.append(summary);
    const links = add("div", "", "menu-destinations");
    const actions = [
      ["Compendium", () => openCompendium(state, {show, add, apply, back:menu, previewHunt})],
      ["Field guide", fieldGuide],
      ["Recent turns", () => journal(menu)],
      ["Your heroes", () => openHeroes(menu)],
    ];
    if (state.lastHaul) actions.push(["Last haul", () => townUI.recap({label:"Back to menu",open:menu})]);
    for (const [label, open] of actions) links.append(choice(label, open));
    stat("Campaign save", !$("save-status").hidden ? $("save-status").textContent : save.shared ? "Paired with host" : "This browser");
    if (save.shared) choice("Pair another device", pairPhone);
    choice("Resume game", () => sheet.close(), true);
  });
}

function journal(back) {
  if (blocked) return;
  show("Journal", "Recent turns", () => {
    const history = state.turnHistory ?? [];
    if (!history.length) para("Combat, discoveries, and loot will appear here.");
    for (const entry of history.slice().reverse()) {
      const row = add("div", "", "journal-entry");
      const turn = document.createElement("small");
      turn.textContent = entry.firstTurn != null && entry.firstTurn !== entry.turn
        ? "Turns " + entry.firstTurn + "–" + entry.turn : "Turn " + entry.turn;
      const text = document.createElement("p");
      text.textContent = entry.text;
      row.append(turn, text);
    }
    if (back === menu) choice("Back to menu", menu);
    else choice("Resume game", () => sheet.close());
  });
}

function openHeroes(back) {
  function resume() {
    walking++;
    clearAim();
    trail = [];
    frames = [];
    packView = "All";
    prepareCampaign(state);
    previousTurn = state.turn;
    sheet.close();
    save.store();
    hud();
    tell("Hero " + lodgeOf(state).active + " · " + state.weapon.name);
    showStartScreen();
  }
  function draftHero(slot, replacing = false) {
    // The active campaign and shared save change only when the player finishes the draft.
    const draft = game.createGame();
    syncVitals(draft);
    createHeroSheet(draft, { ...pointUI, apply: result => result }, () => {
      if (replacing) replaceActiveHero(state, draft);
      else selectHero(state, slot, () => draft);
      resume();
    }, { slot, back: () => openHeroes(back), beginLabel: replacing ? "Replace Hero " + slot : "Begin adventure" });
  }
  const activate = slot => {
    if (!lodgeOf(state).resting) draftHero(slot);
    else if (selectHero(state, slot, game.createGame)) resume();
  };
  const replace = () => {
    const slot = lodgeOf(state).active;
    show("Hero " + slot, "Replace this hero?", () => {
      para("This erases Hero " + slot + " and their gear and progress" + (save.shared ? " on both paired devices." : ".") + " Your other slot and chest are kept.");
      choice("Keep current hero", () => openHeroes(back), true);
      choice("Set up replacement", () => draftHero(slot, true));
    });
  };
  heroSlots(state, pointUI, activate, replace, back);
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

async function walk(x, y, { after, knownRoute, followCorridor = false, onArrival } = {}) {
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
    // A fresh tap beyond an adjacent door opens it. Automatic corridor travel
    // still stops on the approach, and opening the door ends this move.
    const openDoor = corridor && tile === route[0] && state.mine.map[tile.y]?.[tile.x] === "+";
    if (corridor && !openDoor && decisionAt(state.mine, tile.x, tile.y) && (tile.x !== x || tile.y !== y)) {
      trail = [];
      tell("Choose your next move.");
      return;
    }
    const previous = { x: state.hero.x, y: state.hero.y };
    const before = mine ? travelSights(state) : null;
    const area = state.area, floor = state.floor, stage = state.rift?.stage;
    facing = { x: tile.x - previous.x, y: tile.y - previous.y };
    const result = apply(game.step(state, tile.x, tile.y));
    if (onArrival && result.ok && result.interaction === "entrance") {
      onArrival();
      return;
    }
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
      const marked = (x, y) => dangerTiles.some(tile => tile.x === x && tile.y === y);
      if (chebyshev(h, drop) === 1 && marked(h.x, h.y) && !marked(x, y) &&
          game.pathTo(state, x, y).length === 1 && !"<>".includes(state.mine.map[y][x])) {
        facing = { x: x - h.x, y: y - h.y };
        apply(game.step(state, x, y));
        return;
      }
      if (chebyshev(h, drop) <= 1) inspectPile(x, y);
      else walk(x, y, { after: () => inspectPile(x, y) });
      return;
    }
    if (x === h.x && y === h.y && ["<", ">"].includes(state.mine.map[y][x])) {
      apply(game.useCurrentStairs(state));
      return;
    }
  } else {
    const building = tap && townBuildingAt(x, y);
    if (building) ({x, y} = townDoors[building]);
    const symbol = game.mapOf(state)[y]?.[x];
    if (h.x === x && h.y === y && ["A", "R", "O"].includes(symbol)) {
      openTownShop(symbol);
      return;
    }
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
function geometry(foes) {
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
  return {map, w, h, dpr, ...combatCamera(state.hero, foes, map[0].length, map.length, w, h, tile)};
}
function landmarks(v) {
  const layout = [state.area, v.w, v.h, v.tile, v.top, v.left].join(",");
  if (lastPins === layout) return;
  lastPins = layout;
  if (state.area !== "town") {
    for (const p of pins.values()) p.hidden = true;
    return;
  }
  const placed = [];
  for (const [type, {name}] of Object.entries(townServices)) {
    let group = pins.get(type);
    if (!group) {
      const y = v.map.findIndex(row => row.includes(type));
      const x = v.map[y].indexOf(type);
      group = document.createElement("div");
      group.className = "town-pin";
      group.dataset.x = x;
      group.dataset.y = y;
      const visit = document.createElement("button");
      visit.className = "landmark";
      visit.dataset.tile = type;
      visit.append(document.createElement("span"));
      visit.setAttribute("aria-label", "Visit " + name);
      visit.onclick = () => act(x, y);
      const help = document.createElement("button");
      help.className = "landmark-help";
      help.textContent = "?";
      help.setAttribute("aria-label", "About " + name);
      help.onclick = () => explainService(type);
      group.append(visit, help);
      board.parentElement.append(group);
      pins.set(type, group);
    }
    group.hidden = false;
    const px = v.left + (Number(group.dataset.x) + 0.5) * v.tile;
    const py = v.top + (Number(group.dataset.y) + 1.22) * v.tile;
    const edge = py > v.h - 12 ? "↓" : py < 12 ? "↑" : px < 30 ? "‹" : px > v.w - 30 ? "›" : "";
    group.classList.toggle("offscreen", Boolean(edge));
    group.querySelector("span").textContent = edge ? edge + " " + name : name;
    const width = group.offsetWidth;
    const left = clamp(px - width / 2, 3, v.w - width - 3);
    const top = clamp(py - 22, 2, v.h - 44);
    // When two offscreen buildings point to the same edge, keep both pairs tappable.
    const fits = y => placed.every(p => left + width <= p.left || p.right <= left || y + 44 <= p.top || p.top + 44 <= y);
    const candidates = [top, ...placed.flatMap(p => [p.top - 46, p.top + 46])];
    const y = candidates.filter(y => y >= 0 && y <= v.h - 44 && fits(y))
      .sort((a,b) => Math.abs(a-top) - Math.abs(b-top))[0] ?? top;
    group.style.left = left + "px";
    group.style.top = y + "px";
    placed.push({left, right:left + width, top:y});
  }
}
function draw(time) {
  if (time - lastPaint < 30) {
    requestAnimationFrame(draw);
    return;
  }
  lastPaint = time;
  const foes = game.visibleEnemies(state);
  const v = (view = geometry(foes)),
    mine = state.area === "mine";
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  ctx.fillStyle = mine ? "#11191a" : "#172822";
  ctx.fillRect(0, 0, v.w, v.h);
  ctx.translate(v.left, v.top);
  ctx.scale(v.tile / 32, v.tile / 32);
  ctx.imageSmoothingEnabled = false;
  drawTerrain(ctx, v.map, state.area, time, mine ? state.mine : undefined, true);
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
    if (state.mine.ashEmber && state.turn <= state.mine.ashEmber.turn+1 && game.visibleAt(state,state.mine.ashEmber.x,state.mine.ashEmber.y))
      drawAshEmber(ctx,state.mine.ashEmber,time);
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
    for (const e of foes) {
      const hit = frames.findLast(
        (f) =>
          f.type === "hit" && f.target === e.id,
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
        recovering: e.recovering,
        facing: { x: looking.x - e.x, y: looking.y - e.y },
        hit: at(hit, 230),
        swing: at(blow, 240),
      });
      if (aimedSpell && (aimedSpell.target === "enemy" || aimedSpell.burst)) {
        ctx.strokeStyle = "#dfc5fc";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ex * 32 + 2, ey * 32 + 2, 28, 28);
      }
      if (e.frozen || e.chilled) drawFrost(ctx, ex, ey);
      if (e.burning) drawBurning(ctx,ex,ey,e.burning.remaining,time);
      drawEnemyBadges(ctx, ex, ey, e, state.turn);
    }
    for (const f of frames.filter(
      (e) => e.type === "kill" && time - e.start < 360,
    ))
      drawFigure(ctx, f.kind, f.x * 32, f.y * 32, time, { death: at(f, 360) });
  }
  for (const arrow of frames.filter(e => e.type === "arrow")) {
    const age = time - arrow.start - (arrow.fork ? 150 : 0);
    if (age < 0 || age >= 170) continue;
    const progress = age / 170;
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
    const delay = e.kind === "blast" ? 165 : shardArc ? 240 : shard ? 145 : 0;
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
    ctx.fillStyle = e.target === "hero" ? "#ffb593" : ["blast","burn"].includes(e.kind) ? "#ffab62" : shard ? "#a8effc" : "#fff0bb";
    ctx.fillText(label, x, y);
    ctx.restore();
  }
  if (v.indicators.length) drawEnemyIndicators(ctx, v);
  landmarks(v);
  requestAnimationFrame(draw);
}
function resumeMessage() {
  if (state.endless) return "Endless Descent · Depth " + state.endless.depth + " · Floor " + state.floor;
  if (state.rift) return "Rift resumed · " + state.mine.plan;
  return "Resumed · " + (state.area === "town" ? "Midgard town" : "Floor " + state.floor + " · " + getMineTheme(state.mine.style).title);
}
function setup() {
  previousTurn = state.turn;
  townUI = createTownUI({state,show,add,stat,para,choice,detailRows,apply,walkToEntrance,close: () => sheet.close(),inspectStored});
  saveStatus(save.shared ? "Paired" : "Saved here");
  $("message").onclick = journal;
  hud();
  tell(
    save.resumed ? resumeMessage() : state.area === "town"
      ? "Follow the path to the mine entrance."
      : "Tap the stone floor to explore.",
  );
  for (const id of ["pack", "spells", "heal", "portal", "map-toggle", "menu"])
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
    if (!view) return;
    const r = board.getBoundingClientRect();
    const mark = view.indicators.find(m => Math.hypot(e.clientX - r.left - m.x, e.clientY - r.top - m.y) <= 18);
    if (mark) { act(mark.foe.x, mark.foe.y); return; }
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
    }, { back: state.lodge?.resting ? () => openHeroes(showStartScreen) : undefined });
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
  outfitterRack(campaign);
  restoreKeeperBests(campaign);
  ensureEarlyGear(campaign);
  ensureProgression(campaign);
  syncVitals(campaign);
  surveyFloor(campaign);
}
function saveStatus(text) {
  const status = $("save-status");
  status.textContent = text;
  status.hidden = !["Save failed", "Sync paused", "Saving…"].includes(text);
}
// A paired save can fail before setup has a campaign to render.
sheet.addEventListener("cancel", event => {
  if (blocked || state?.hero.progression.creating) event.preventDefault();
});
openSave(game.createGame, tell, prepareCampaign, saveStatus)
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
        saveStatus("Sync paused");
        tell(
          "Could not resume the paired campaign. Reconnect and reload.",
          true,
        );
      }
    });
  })
  .catch((err) => tell(err.message, true));
