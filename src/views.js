import { itemArtUrl, itemRuneColor } from "./item-art.js";
import {
  activeAbility,
  BROKEN_LIFT_ID,
  TRAPPED_BELL_ID,
  EXPEDITION_NAMES,
  getExpeditionProgress,
  describeItem,
  getObjective,
  getStats,
  REROLL_COST,
  RUNES,
  xpNeeded,
} from "./engine.js";

export const roman = ["", "I", "II", "III", "IV", "V"];
export const esc = (val) =>
  String(val ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const names = {
  weapon: "Weapon",
  offhand: "Off-hand",
  armor: "Armor",
  charm: "Charm",
};
export const itemFor = (state, slot) =>
  state.inventory.find((i) => i.id === state.equipped[slot]);
const pretty = (s) =>
  s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : "";
export function icon(id, size = "") {
  if (id && typeof id === "object") {
    return (
      '<img class="item-icon gear-icon ' +
      esc(size) +
      '" src="' +
      esc(itemArtUrl(id)) +
      '" alt="" draggable="false">'
    );
  }
  return (
    '<span aria-hidden="true" class="item-icon ico-' +
    esc(id) +
    " " +
    size +
    '"></span>'
  );
}
function stat(label, value) {
  return (
    '<div class="stat"><b>' +
    esc(value) +
    "</b><span>" +
    label +
    "</span></div>"
  );
}
const diamond = '<span class="small-diamond" aria-hidden="true"></span>';
export function campView(tier, route = BROKEN_LIFT_ID) {
  return `<h1 class="camp-name">Ironvein Camp</h1>
    <button class="camp-place smithy" data-cmd="forge"><span class="camp-plaque"><strong>Camp forge</strong><small>Tune equipment</small></span></button>
    <button class="camp-place portal" data-cmd="enter"><span class="camp-plaque"><strong>Enter the mine</strong><small><span data-camp-route>${EXPEDITION_NAMES[route]}</span> · Tier <span data-camp-tier>${roman[tier]}</span></small></span></button>`;
}
function campTiers(state, tier, route) {
  const progress = getExpeditionProgress(state, route);
  const routes = Object.entries(EXPEDITION_NAMES)
    .filter(([id]) => getExpeditionProgress(state, id)?.discovered)
    .map(
      ([id, name]) =>
        `<button class="route-choice" data-cmd="route" data-id="${id}" aria-pressed="${route === id}">${name}</button>`,
    )
    .join("");
  const buttons = roman
    .slice(1)
    .map((r, i) => {
      const n = i + 1,
        locked = n > progress.unlockedTier;
      return (
        "<button " +
        (locked ? "disabled " : "") +
        'class="tier ' +
        (n === tier ? "selected" : "") +
        '" data-cmd="tier" data-id="' +
        n +
        '" aria-label="Tier ' +
        n +
        (locked ? ", locked" : "") +
        '" aria-pressed="' +
        (n === tier) +
        '" title="' +
        (locked
          ? "Clear Tier " + roman[n - 1] + " to unlock"
          : "Select Tier " + r) +
        '">' +
        r +
        "</button>"
      );
    })
    .join("");
  return (
    `<div class="camp-routes" role="group" aria-label="Expedition"><span class="tier-label">Expedition</span><div class="route-options">${routes}</div></div>` +
    '<div class="camp-tiers" role="group" aria-label="Expedition tier"><span class="tier-label">Tier</span><div class="tiers">' +
    buttons +
    "</div></div>"
  );
}
export function hudView(
  state,
  storageOk,
  aiming,
  tier = state.unlockedTier,
  route = BROKEN_LIFT_ID,
) {
  const s = getStats(state),
    run = state.run,
    playing = state.mode === "run" && run,
    hp = playing ? Math.max(0, run.player.hp) : s.maxHp,
    pct = Math.max(0, Math.min(100, (100 * hp) / s.maxHp));
  const xpTarget = xpNeeded(state.level);
  let left =
    '<div class="vital"><div class="vital-emblem" aria-hidden="true"><canvas width="20" height="19"></canvas></div><div class="vital-text"><div class="hero-line"><strong>Wayfarer</strong><span>Lv. ' +
    state.level +
    '</span></div><div class="hp-line"><div class="meter"><i style="width:' +
    pct +
    '%"></i></div><small>' +
    hp +
    " / " +
    s.maxHp +
    '</small></div><div class="xp-track" title="' +
    state.xp +
    " / " +
    xpTarget +
    ' XP"><i style="width:' +
    Math.min(100, (100 * state.xp) / xpTarget) +
    '%"></i></div></div></div>';
  const ability = activeAbility(state);
  const cmd = (action, iconId, key, title, sub, extra = "") =>
    '<button data-cmd="' +
    action +
    '" ' +
    extra +
    ' class="action ' +
    (action === "aim" && aiming ? "armed" : "") +
    '">' +
    (iconId
      ? icon(iconId)
      : '<span class="act-glyph" aria-hidden="true">' +
        (action === "wait" ? "◷" : "⚙") +
        "</span>") +
    "<span><strong>" +
    esc(title) +
    "</strong><small>" +
    esc(sub) +
    "</small></span><kbd>" +
    key +
    "</kbd></button>";
  const middle = playing
    ? '<div class="hotbar">' +
      cmd(
        "aim",
        itemFor(state, "weapon"),
        "1",
        ability.name,
        run.cooldown
          ? "Ready in " + run.cooldown + " turns"
          : aiming
            ? "Choose a target"
            : "Aim skill",
        run.cooldown ? "disabled" : "",
      ) +
      cmd("interact", null, "F", "Interact", "Nearby device") +
      cmd(
        "potion",
        "potion",
        "H",
        "Drink",
        "Flasks · " + run.potions,
        run.potions ? "" : "disabled",
      ) +
      cmd("wait", null, "␣", "Wait", "One turn") +
      "</div>"
    : '<div class="camp-stats">' +
      stat("Attack", s.attack) +
      stat("Armor", s.armor) +
      stat("Salvage", state.salvage) +
      "</div>";
  const right = playing
    ? '<div class="turn"><span class="small-diamond"></span> Turn ' +
      run.turn +
      ' <button data-cmd="journal" title="Field journal (J)" aria-label="Open field journal">☰</button></div>'
    : state.mode === "camp"
      ? campTiers(state, tier, route)
      : "";
  return (
    left +
    middle +
    right +
    (!storageOk
      ? '<span class="save-warning">Browser save unavailable</span>'
      : "")
  );
}
function gearRow(state, item, selected) {
  const eq = Object.values(state.equipped).includes(item.id);
  return (
    '<button data-cmd="select-item" data-id="' +
    esc(item.id) +
    '" class="gear-row ' +
    (selected ? "chosen " : "") +
    esc(item.rarity) +
    '">' +
    icon(item) +
    "<span><strong>" +
    esc(item.name) +
    "</strong><small>" +
    esc(names[item.slot]) +
    " · " +
    esc(pretty(item.rarity)) +
    (item.rune
      ? ' · <span style="color:' +
        itemRuneColor(item) +
        '">' +
        esc(RUNES.find((r) => r.id === item.rune)?.name) +
        "</span>"
      : "") +
    "</small></span>" +
    (eq ? "<i>Worn</i>" : "") +
    "</button>"
  );
}
export function inventoryView(state, selected) {
  const item =
      state.inventory.find((i) => i.id === selected) ||
      itemFor(state, "weapon") ||
      state.inventory[0],
    stats = getStats(state),
    camp = state.mode === "camp",
    worn = item && Object.values(state.equipped).includes(item.id);
  const sorted = [...state.inventory]
    .reverse()
    .sort(
      (a, b) =>
        Number(Object.values(state.equipped).includes(b.id)) -
        Number(Object.values(state.equipped).includes(a.id)),
    );
  let detail = "<p>Select an item.</p>";
  if (item) {
    const projected = getStats({
      ...state,
      equipped: { ...state.equipped, [item.slot]: item.id },
    });
    const dif = (v) => (v > 0 ? "+" + v : String(v));
    const description = describeItem(item);
    const desc = Array.isArray(description)
      ? description.join(" · ")
      : typeof description === "string"
        ? description
        : "";
    const deltas = [
      ["Attack", projected.attack - stats.attack],
      ["Armor", projected.armor - stats.armor],
      ["Max HP", projected.maxHp - stats.maxHp],
      ["Crit", projected.crit - stats.crit],
    ]
      .filter((a) => a[1])
      .map(
        ([k, v]) =>
          '<span class="' +
          (v > 0 ? "up" : "down") +
          '">' +
          esc(dif(v)) +
          " " +
          k +
          "</span>",
      )
      .join("");
    detail =
      '<div class="item-heading ' +
      esc(item.rarity) +
      '">' +
      icon(item, "big") +
      '<div><div class="eyebrow">' +
      esc(pretty(item.rarity)) +
      " · " +
      esc(names[item.slot]) +
      "</div><h3>" +
      esc(item.name) +
      '</h3></div></div><div class="item-desc">' +
      esc(desc) +
      "</div>" +
      (deltas ? '<div class="deltas">' + deltas + "</div>" : "") +
      '<div class="item-actions">' +
      (worn
        ? '<span class="equipped-tag">Equipped</span>'
        : '<button class="primary" data-cmd="equip" data-id="' +
          esc(item.id) +
          '">Equip item</button>') +
      (!worn && camp
        ? '<button class="minor" data-cmd="salvage" data-id="' +
          esc(item.id) +
          '">Salvage item</button>'
        : "") +
      "</div>";
    if (camp) {
      detail += '<div class="forge-block"><h4>At the forge</h4>';
      if (item.slot === "weapon") {
        let options =
          '<option value="">Empty socket</option>' +
          RUNES.map(
            (r) =>
              '<option value="' +
              esc(r.id) +
              '" ' +
              (item.rune === r.id ? "selected" : "") +
              ">" +
              esc(r.name) +
              "</option>",
          ).join("");
        detail +=
          '<label class="rune-select"><span class="socket-label">' +
          (item.rune ? icon({ family: "rune", rune: item.rune }) : "") +
          'Weapon rune</span> <select id="rune-select" data-item="' +
          esc(item.id) +
          '">' +
          options +
          "</select></label>";
        const rune = RUNES.find((r) => r.id === item.rune);
        if (rune)
          detail += '<p class="muted">' + esc(rune.description) + "</p>";
      }
      detail +=
        '<button class="minor reroll" data-cmd="reroll" data-id="' +
        esc(item.id) +
        '" ' +
        (state.salvage < REROLL_COST || !item.affix ? "disabled" : "") +
        ">" +
        (!item.affix
          ? "No bonus to reroll"
          : "Reroll bonus · " + REROLL_COST + " salvage") +
        "</button></div>";
    }
  }
  return (
    '<div class="eyebrow gold">' +
    (camp ? "Equipment</div><h2>Camp forge" : "Field pack</div><h2>Equipment") +
    '</h2><div class="sheet-stats">' +
    stat("Attack", stats.attack) +
    stat("Armor", stats.armor) +
    stat("Max HP", stats.maxHp) +
    stat("Crit", stats.crit + "%") +
    stat("Salvage", state.salvage) +
    '</div><div class="inventory-grid"><div class="gear-list" aria-label="Equipment list">' +
    sorted.map((i) => gearRow(state, i, i.id === item?.id)).join("") +
    "</div>" +
    (item ? heroFitting(item, worn) : "") +
    '<div class="gear-detail">' +
    detail +
    "</div></div>"
  );
}
function heroFitting(item, worn) {
  const title = worn ? "Equipped" : "Try-on";
  return (
    '<figure class="hero-fitting"><figcaption><span class="eyebrow">' +
    title +
    "</span><strong>Wayfarer</strong></figcaption>" +
    '<canvas class="fitting-canvas" data-item="' +
    esc(item.id) +
    '" width="70" height="56" aria-label="' +
    esc("Wayfarer wearing " + item.name) +
    '"></canvas>' +
    '<div class="turn-figure"><button data-cmd="rotate-preview" data-id="-1" aria-label="Rotate Wayfarer left">‹</button>' +
    '<span data-view-name></span><button data-cmd="rotate-preview" data-id="1" aria-label="Rotate Wayfarer right">›</button></div></figure>'
  );
}
export function resultView(state) {
  const win = state.mode === "victory",
    r = state.run,
    bell = r?.expeditionId === TRAPPED_BELL_ID,
    routeName =
      EXPEDITION_NAMES[r?.expeditionId] ?? EXPEDITION_NAMES[BROKEN_LIFT_ID],
    prize = win && state.inventory.find((i) => i.id === r?.bossLootId);
  return (
    '<div class="eyebrow gold">' +
    diamond +
    " " +
    routeName +
    " · Tier " +
    roman[r?.tier || 1] +
    "</div><h2>" +
    (win
      ? bell
        ? "The bell falls silent"
        : "The Warden falls"
      : "The expedition ends") +
    "</h2><p>" +
    (win
      ? bell
        ? "The Keeper drops his clapper. For the first time since you entered the foundry, you can hear water dripping from the gallery roof."
        : "The lift hangs still. Somewhere far below, a second chain begins to move."
      : bell
        ? "Your gear returns to camp with you. The bell still tolls beneath Ironvein."
        : "Your gear returns to camp with you. The Warden still holds the lower shaft.") +
    '</p><div class="sheet-stats">' +
    stat("Foes slain", r?.kills || 0) +
    stat("Finds", r?.lootCount || 0) +
    stat("Turns", r?.turn || 0) +
    "</div>" +
    (prize
      ? '<div class="warden-prize ' +
        esc(prize.rarity) +
        '">' +
        icon(prize, "big") +
        '<div><div class="eyebrow">' +
        (bell ? "Keeper’s" : "Warden’s") +
        " drop · " +
        esc(pretty(prize.rarity)) +
        "</div><h3>" +
        esc(prize.name) +
        "</h3><p>" +
        esc(describeItem(prize)) +
        "</p></div></div>"
      : "") +
    (win && r && r.tier < 5
      ? '<p class="gold">Tier ' +
        roman[r.tier + 1] +
        " is open for " +
        routeName +
        ".</p>"
      : "") +
    '<button class="primary" data-cmd="return">Return to camp <span>⟶</span></button>'
  );
}
export function helpView() {
  return '<div class="eyebrow gold">Field guide</div><h2>Controls</h2><p>The mine moves when you do. Hover to see your path. Click an enemy to approach and strike, or walk into it from an adjacent tile.</p><dl class="bindings"><dt>Click the ground</dt><dd>Walk a path. Near enemies, take one step.</dd><dt>W A S D / Arrows</dt><dd>Move in screen directions. Q E Z C take the diagonals.</dd><dt>1 · then click</dt><dd>Aim and use the skill granted by your weapon.</dd><dt>F / click a device</dt><dd>Open a cache or operate the expedition’s machinery, including the trapped bell.</dd><dt>Mouse wheel</dt><dd>Zoom the 3D camera.</dd><dt>H / Space</dt><dd>Drink a flask / wait one turn.</dd><dt>I / M / J</dt><dd>Equipment / mine map / field journal.</dd><dt>Esc</dt><dd>Cancel aiming, or open the expedition menu.</dd></dl><p class="muted">Progress saves in this browser after every turn. Equipment stays with you when an expedition ends.</p>';
}
export function journalView(state) {
  return (
    '<div class="eyebrow gold">Ironvein Mine</div><h2>Field journal</h2><ol class="journal-list">' +
    state.log
      .slice(-50)
      .reverse()
      .map((l) => "<li>" + esc(l) + "</li>")
      .join("") +
    "</ol>"
  );
}
export function questLabels(state) {
  const objective = getObjective(state);
  if (state.mode !== "run" || state.run.expeditionId !== TRAPPED_BELL_ID)
    return objective;
  const warning = state.run.enemies.find(
    (foe) => foe.intent?.kind === "toll",
  )?.intent;
  if (!warning) return objective;
  const { x, y } = state.run.player;
  const inRing = warning.tiles.some((tile) => tile.x === x && tile.y === y);
  return {
    ...objective,
    detail: inRing
      ? "You’re on the marked ring. Step inside or outside before the clapper falls."
      : "You’re clear of the marked ring. The Keeper has his clapper raised.",
  };
}
