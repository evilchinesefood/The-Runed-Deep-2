import { eyeIcon } from "./gear-watch-ui.js";
import { watchedEffects, watchLabel } from "./gear-watch.js";
import { haulCombatSummary } from "./haul-combat.js";
import { openEndless, confirmEndlessRetreat } from "./endless-ui.js";
import { ENDLESS_FLOORS } from "./endless.js";
import { GEAR_CATALOG } from "./gear-families.js";
import { activeMineModifier, MINE_MODIFIERS } from "./mine-modifiers.js";
import { mineAccess, mineTier, MINE_TIERS } from "./mine-difficulty.js";
import { TOWN_MAP, mineHuntPreview, enterFromTown, enterFinale, enterRift, leaveRift, portal, riftAvailable, reachedThemes, damage } from "./game.js";
import { ENEMY_ROSTERS } from "./enemy-catalog.js";
import { buildStats, comparisonLabels, equipmentComparison, equipmentSlot, protection, SLOT_LABELS } from "./gear.js";
import { ABILITIES, GUARDIAN_SIGNATURES, SOCKET_RUNES, SETS, UNIQUES, affixRollText, perfectAffixes } from "./loot-rules.js";
import { wornPosition } from "./pack.js";
import { getMineTheme, MINE_SEQUENCE } from "./mine-themes.js";
import { itemIcon } from "./pack-item-ui.js";
import { RIFTS, RIFT_TIERS, SEAL_RIFTS, activeRiftId, campaignComplete, campaignSeals, riftDefinition, riftAccess } from "./rift.js";
import { riftWeaponRange } from "./gear-catalog.js";

function caption(button, text) {
  const line = document.createElement("small");
  line.className = "town-caption";
  line.textContent = text;
  button.append(line);
}

function disclosure(add, title, extraClass = "") {
  const section = add("details","","town-disclosure " + extraClass);
  const summary = document.createElement("summary");
  summary.textContent = title;
  section.append(summary);
  return section;
}

function haulItemRow(button, item, difference, kind, equipped, watches) {
  const weapon = equipmentSlot(item) === "weapon";
  const value = weapon ? damage(item) : protection(item);
  const base = weapon ? item.base : item.armor ?? 0;
  const icon = itemIcon(item);

  const name = document.createElement("strong");
  name.textContent = item.name;
  const details = document.createElement("small");
  const signature = UNIQUES[item.unique];
  const powers = [item.effect, ABILITIES[GEAR_CATALOG[item.style]?.ability]?.name, ABILITIES[signature?.ability]?.name, SOCKET_RUNES[item.rune]?.name].filter(Boolean);
  if (signature && !signature.ability) powers.push("Unique power");
  const detailsText = [base + " base", ...powers];
  if (watches.length) detailsText.unshift("Watched · " + watches.map(watchLabel).join(", "));
  if (item.set) detailsText.push(SETS[item.set]?.name);
  if (item.cursed) detailsText.push("Cursed");
  if (item.affixes?.length) detailsText.push(item.affixes.length + (item.affixes.length === 1 ? " affix" : " affixes"));
  details.textContent = detailsText.filter(Boolean).join(" · ");
  if (watches.length) details.prepend(eyeIcon());
  if (powers.length) details.className = "haul-effect";
  if (item.rarity) button.dataset.rarity = item.rarity;

  const total = document.createElement("strong");
  total.className = "haul-total";
  total.textContent = value + (weapon ? " damage" : " armor");
  const comparison = document.createElement("small");
  comparison.className = "haul-comparison";
  comparison.textContent = equipped ? "Equipped" : comparisonLabels[kind];
  if (!equipped && kind !== "blocked") {
    comparison.classList.add("verdict-" + kind);
    const delta = document.createElement("span");
    const deltaText = difference ? (difference > 0 ? "+" : "−") + Math.abs(difference) : "Same";
    delta.textContent = deltaText + (weapon ? " damage" : " armor");
    comparison.append(delta);
  }

  button.classList.add("haul-item");
  button.replaceChildren(icon, name, total, details, comparison);
  for (const affix of perfectAffixes(item)) {
    const line = document.createElement("small");
    line.className = "perfect-roll";
    line.textContent = "♛ Perfect roll · " + affixRollText(item, affix);
    button.append(line);
  }
}


export function createTownUI({ state, show, add, stat, para, choice, detailRows, apply, close, inspectStored, walkToEntrance }) {
  function descend(mode, theme, modifier) {
    close();
    apply(enterFromTown(state, mode, theme, modifier));
  }
  const atEntrance = () => state.area === "town" && TOWN_MAP[state.hero.y]?.[state.hero.x] === "E";
  function fresh(id, modifier = "none", back = hunts, selected = mineAccess(state, id).selected) {
    const theme = getMineTheme(id);
    const {unlocked} = mineAccess(state, id);
    show("Fresh descent", theme.title, () => {
      para(theme.loot?.hint ?? "All eligible gear can drop here.");
      const elements = new Set(Object.values(ENEMY_ROSTERS[theme.enemyRoster] ?? {})
        .flatMap(foe => Object.values(foe.elements ?? {})));
      const stats = buildStats(state);
      if (elements.has("fire")) stat("Fire attacks", stats.fireResist + "% resistance equipped");
      if (elements.has("cold")) stat("Cold attacks", stats.coldResist + "% resistance equipped");

      const tiers = add("div", "", "rift-tiers mine-tier-picker");
      tiers.setAttribute("role", "group");
      tiers.setAttribute("aria-label", "Mine difficulty");
      const table = add("table", "", "mine-tier-preview");
      table.setAttribute("aria-label", "Selected and next mine tier");
      const setRow = (label, values, header = false) => {
        const row = table.insertRow();
        for (const [i, value] of [label, ...values].entries()) {
          const cell = document.createElement(header || !i ? "th" : "td");
          if (header || !i) cell.scope = header ? "col" : "row";
          cell.textContent = value;
          row.append(cell);
        }
      };
      for (const rule of MINE_TIERS) {
        const button = document.createElement("button");
        button.textContent = rule.label;
        button.disabled = rule.tier > unlocked;
        button.setAttribute("aria-label", rule.label + (button.disabled ? ", locked" : ""));
        if (button.disabled) {
          const locked = document.createElement("small");
          locked.textContent = "Locked";
          button.append(locked);
        }
        button.onclick = () => { selected = rule.tier; refreshTier(); };
        tiers.append(button);
      }
      if (unlocked < MINE_TIERS.length)
        add("p", "Clear a floor here on " + MINE_TIERS[unlocked - 1].label + " to unlock " +
          MINE_TIERS[unlocked].label + ".", "sheet-note");

      add("h3", "Run modifier", "town-section");
      const row = add("div", "", "mine-modifiers");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Run modifier");
      for (const [key, rule] of Object.entries(MINE_MODIFIERS)) {
        const button = document.createElement("button");
        button.textContent = rule.name;
        button.setAttribute("aria-pressed", String(key === modifier));
        button.onclick = () => {
          modifier = key;
          for (const option of row.children) option.setAttribute("aria-pressed", String(option === button));
          description.textContent = rule.description;
        };
        row.append(button);
      }
      const description = add("p", MINE_MODIFIERS[modifier].description);
      const here = atEntrance();
      if (here) add("p", "Replaces this mine, its portal and ground loot. Carried gear and gold stay yours.", "sheet-note");
      const start = choice("", () => {
        if (!here) return walkToEntrance(() => fresh(id, modifier, back, selected));
        descend(MINE_TIERS[selected - 1].id, id, modifier);
      }, true);
      function refreshTier() {
        for (const [index, button] of Array.from(tiers.children).entries())
          button.setAttribute("aria-pressed", String(index + 1 === selected));
        const rules = MINE_TIERS.slice(selected - 1, selected + 1);
        const previews = rules.map(rule => mineHuntPreview(state, id, rule.id));
        table.replaceChildren();
        setRow("Difficulty", rules.map((rule, i) => (i ? "Next · " : "") + rule.label), true);
        setRow("Enemy Life", rules.map(rule => rule.lifeMultiplier + "×"));
        setRow("Extra hit damage", rules.map(rule => "+" + rule.damageBonus));
        setRow("Floor " + previews[0].floor + " weapon base", previews.map(range => range.min + "–" + range.max));
        start.textContent = here ? "Start on " + rules[0].label : "Walk to mine entrance";
      }
      refreshTier();
      choice("Back", back);
    });
  }
  function hunts() {
    const reached = reachedThemes(state);
    show("Fresh descent", "Choose a hunting ground", () => {
      const locked = MINE_SEQUENCE.filter(id => !reached.has(id));
      for (const id of MINE_SEQUENCE.filter(id => reached.has(id))) {
        const theme = getMineTheme(id);
        const hunt = choice(theme.title,() => fresh(id));
        const access = mineAccess(state, id);
        caption(hunt,["Tiers 1–" + access.unlocked, theme.loot?.hint].filter(Boolean).join(" · "));
      }
      if (locked.length) {
        const details = disclosure(add,locked.length + " unexplored sections");
        const hint = document.createElement("p");
        hint.textContent = "Reach a section in the mine to start a hunt there.";
        details.append(hint);
        for (const id of locked) {
          const line = document.createElement("div");
          line.className = "town-lock";
          line.textContent = getMineTheme(id).title;
          details.append(line);
        }
      }
      choice("Back to mine entrance", entrance);
    });
  }
  function startRift(id, back = entrance) {
    const destination = RIFTS[id];
    const {unlocked, selected} = riftAccess(state, id);
    function preview(tier) {
      show("Mine entrance", destination.title, () => {
        para("Two elites drop extra gear. " + destination.bossName + " guards a rare or better item.");
        stat("Favored loot", getMineTheme(id).loot.hint);
        const signature = UNIQUES[GUARDIAN_SIGNATURES[id]];
        if (signature) {
          const details = add("details", "", "town-disclosure");
          const summary = document.createElement("summary");
          summary.textContent = "Signature · " + signature.name;
          const text = document.createElement("p");
          text.textContent = ABILITIES[signature.ability].description + " The guardian has a 1 in 4 signature roll before its normal reward roll.";
          details.append(summary, text);
        }
        const row = add("div", "", "rift-tiers");
        row.setAttribute("role", "group");
        row.setAttribute("aria-label", "Rift difficulty");
        for (const entry of RIFT_TIERS) {
          const button = document.createElement("button");
          const locked = entry.tier > unlocked;
          button.textContent = "Tier " + entry.tier;
          button.disabled = locked;
          button.setAttribute("aria-label", button.textContent + (locked ? ", locked" : ""));
          button.setAttribute("aria-pressed", String(tier === entry.tier));
          button.onclick = () => {
            tier = entry.tier;
            for (const option of row.children) option.setAttribute("aria-pressed", String(option === button));
            updateTier();
          };
          row.append(button);
        }
        const damage = stat("Weapon base damage", "");
        const challenge = stat("Enemies vs Tier 1", "");
        const nextReward = stat("Next tier", "");
        if (unlocked < RIFT_TIERS.length) {
          para("Defeat the " + destination.bossLabel + " on Tier " + unlocked + " to unlock Tier " + (unlocked + 1) + ".");
        }
        const here = atEntrance();
        const enter = choice("", () => {
          if (!here) return walkToEntrance(() => preview(tier));
          close();
          apply(enterRift(state, tier, id));
        }, true);
        function updateTier() {
          const range = riftWeaponRange(state, tier, id);
          damage.lastElementChild.textContent = range.min + "–" + range.max;
          const rule = RIFT_TIERS[tier - 1];
          challenge.lastElementChild.textContent = rule.healthMultiplier + "× Life · +" + rule.damageBonus + " hit damage";
          nextReward.hidden = tier === RIFT_TIERS.length;
          if (!nextReward.hidden) {
            const next = riftWeaponRange(state, tier + 1, id);
            nextReward.firstChild.textContent = "Tier " + (tier + 1) + " weapon preview";
            nextReward.lastElementChild.textContent = next.min + "–" + next.max;
          }
          enter.textContent = here ? "Enter Tier " + tier : "Walk to mine entrance";
        }
        updateTier();
        choice("Back", back);
      });
    }
    preview(selected);
  }
  function exitRift() {
    if (state.rift.cleared) return apply(leaveRift(state));
    show(riftDefinition(activeRiftId(state)).title, "Leave the Rift?", () => {
      para("Return to town with the gear you’ve earned. Your next Rift starts at the first fight.");
      choice("Stay in the Rift", close, true);
      choice("Leave for town", () => { close(); apply(leaveRift(state)); });
    });
  }
  function binding() {
    const seals = campaignSeals(state);
    show("Beneath the mountain", "The Last Binding", () => {
      para(campaignComplete(state) ? "The giant sleeps. The seals remember the last battle." :
        "Four chains vanish through a stone door. Defeat the four guardians below on Tier 1 to open it.");
      for (const id of SEAL_RIFTS)
        stat(getMineTheme(id).title, seals.includes(id) ? "✓ Seal held" : RIFTS[id].bossName + " · Tier 1");
      if (seals.length === 4) {
        if (!campaignComplete(state)) para("Beyond the door, Sigrun cuts the giant’s last chain. She would wake it to break the mountain and bury the gods’ prison.");
        choice(campaignComplete(state) ? "Challenge Sigrun again" : "Face Sigrun Chaincutter", () => { close(); apply(enterFinale(state)); }, true);
      }
      choice("Back to mine entrance", entrance);
    });
  }
  function entrance() {
    show("Mine entrance", "Head underground", () => {
      const difficulty = mineTier(state.descent.difficulty).label;
      const theme = getMineTheme(state.mine.style);
      const rule = activeMineModifier(state);
      const resume = choice("Continue · Floor " + state.floor, () => descend("continue"), true);
      caption(resume,[theme.title,difficulty,rule === "none" ? "" : MINE_MODIFIERS[rule].name].filter(Boolean).join(" · "));
      choice("Start a fresh descent", hunts);
      if (campaignComplete(state)) choice("Endless Descent",() => openEndless(state,{show,add,para,stat,choice,apply,close,back:entrance}));
      const available = Object.keys(RIFTS).filter(id => riftAvailable(state,id));
      if (available.length) {
        add("h3","Rifts","town-section");
        const grid = add("div","","town-rifts");
        for (const id of available) {
          const destination = RIFTS[id];
          const button = choice(destination.title,() => startRift(id));
          caption(button,"Tier " + riftAccess(state,id).selected);
          grid.append(button);
        }
      }
      const locked = Object.keys(RIFTS).filter(id => !available.includes(id));
      if (locked.length) {
        const details = disclosure(add,locked.length + " locked " + (locked.length === 1 ? "Rift" : "Rifts"));
        for (const id of locked) {
          const line = document.createElement("div");
          const hint = document.createElement("small");
          line.className = "town-lock";
          line.textContent = RIFTS[id].title;
          hint.textContent = RIFTS[id].unlockHint;
          line.append(hint);
          details.append(line);
        }
      }
      choice("The Last Binding · " + (campaignComplete(state) ? "Completed" : campaignSeals(state).length + "/4 seals"), binding);
    }, "E");
  }
  function recap(back = null, savedOrder, selectedId) {
    const haul = state.lastHaul;
    if (!haul) return;
    const destination = riftDefinition(haul.riftId ?? "winch");
    const finale = haul.riftId === "binding";
    const outcome = {cleared:destination.bossName + " defeated", retreated:"Rift abandoned", defeated:"Fallen in the Rift"};
    const riftTitle = destination.title + (haul.riftTier ? " · Tier " + haul.riftTier : "");
    const endless = haul.endless;
    const title = endless ? "Endless Descent · Depth " + endless.depth : haul.rift ? riftTitle : "Last outing · Floor " + haul.floor;
    const summary = endless ? {cleared:"Depth cleared",defeated:"Fallen in the depths",retreated:"Returned to town"}[endless.outcome] : outcome[haul.rift] ?? "Your haul";
    show(title,summary,() => {
      if (endless) {
        stat("Floors reached",haul.floor + " / " + ENDLESS_FLOORS);
        if (endless.unlocked) para("Depth " + endless.unlocked + " unlocked at the mine entrance.");
      }
      if (haul.rift === "cleared") {
        if (haul.sealEarned) {
          stat(getMineTheme(haul.sealEarned).title + " seal", campaignSeals(state).length + "/4 seals held");
          if (campaignSeals(state).length === 4) para("The Last Binding is open at the mine entrance.");
        }
        if (haul.campaignCompleted) {
          stat("Campaign complete", "The Last Binding");
          para("Sigrun’s shears fall silent. You set the four seals into the broken clasp. The giant draws one slow breath and sleeps. Above you, the lamps of the Resting Stag burn steady.");
          para("Your hero can return to the mine, hunt higher Rift tiers, or challenge Sigrun again.");
        }
        if (Number.isInteger(haul.keeperTurns)) {
          const turns = n => n + (n === 1 ? " turn" : " turns");
          const best = Number.isInteger(haul.bestKeeperTurns) ? " · Best " + haul.bestKeeperTurns : "";
          stat(destination.bossLabel + " fight", turns(haul.keeperTurns) + best);
          if (Number.isInteger(haul.previousKeeperTurns)) {
            const delta = haul.keeperTurns - haul.previousKeeperTurns;
            const pace = delta ? Math.abs(delta) + (delta < 0 ? " fewer" : " more") + " this time" : "Same pace";
            stat(finale ? "Previous victory" : "Previous Tier " + haul.riftTier + " clear", turns(haul.previousKeeperTurns) + " · " + pace);
          } else {
            para(finale ? "First victory over Sigrun." : "First recorded clear on Tier " + haul.riftTier + ".");
          }
        }
        if (haul.unlockedRiftTier) para("Tier " + haul.unlockedRiftTier + " unlocked at the mine entrance.");
      }
      const combat = haulCombatSummary(haul.combat);
      if (combat) {
        stat("Build standout", combat.standout);
        detailRows("Combat stats", combat.stats);
      }
      if (haul.ordinary) stat("Sellable scrap", haul.ordinary);
      if (haul.gold) stat("Gold collected", haul.gold);
      if (haul.recovered?.length) stat("Recovered on death", haul.recovered.length);
      if ((haul.rift || endless) && state.area === "town" && state.returnTile)
        choice("Return to mine · Floor " + state.floor, () => { close(); apply(portal(state)); },true);
      const inventory = [...Object.keys(SLOT_LABELS).map(slot => state[slot]), ...state.pack];
      const items = haul.itemIds.map(id => inventory.find(item => item?.id === id)).filter(Boolean);
      const rows = items.map(item => {
        const equipped = Boolean(wornPosition(state, item));
        const {kind, before, after} = equipmentComparison(state, item);
        const stat = equipmentSlot(item) === "weapon" ? "damage" : "armor";
        const difference = equipped || kind === "blocked" ? 0 : after[stat] - before[stat];
        return {item, kind, difference, equipped, watches:watchedEffects(state,item)};
      });
      const priority = {upgrade:0,tradeoff:1,equal:2,downgrade:3,blocked:4};
      rows.sort((a,b) => Number(Boolean(b.watches.length)) - Number(Boolean(a.watches.length)) || priority[a.kind] - priority[b.kind] || b.difference - a.difference);
      if (Array.isArray(savedOrder)) {
        const rank = new Map(savedOrder.map((id,i) => [id,i]));
        rows.sort((a,b) => rank.get(a.item.id) - rank.get(b.item.id));
      }
      const order = rows.map(row => row.item.id);
      function review(index) {
        const backToHaul = () => recap(back, order, order[index]);
        const item = rows[index]?.item;
        if (!item) return backToHaul();
        inspectStored(item,undefined,{label:"Back to haul",open:backToHaul,
          review:{index,count:rows.length,step:delta => review(index + delta)}});
      }
      let more;
      for (const [i,{item, kind, difference, equipped, watches}] of rows.entries()) {
        if (i === 3) more = disclosure(add,"Show " + (rows.length - i) + " more " + (rows.length-i === 1 ? "find" : "finds"),"town-haul-more");
        const button = choice(item.name, () => review(i));
        haulItemRow(button, item, difference, kind, equipped, watches);
        if (more) more.append(button);
        if (item.id === selectedId) {
          if (more) more.open = true;
          // show() resets the scroll position after building the sheet.
          requestAnimationFrame(() => { if (button.isConnected) button.focus(); });
        }
      }
      if (!rows.length && !haul.gold && !haul.ordinary && !haul.rift && !endless)
        para(haul.itemIds.length ? "The gear from this haul is no longer in your pack or loadout." : "No gear, scrap or gold collected on this outing.");
      choice(back?.label ?? (state.area === "town" ? "Back to town" : "Resume"), back?.open ?? close);
    });
  }
  function previewHunt(hunt, back) {
    if (state.area !== "town") return;
    if (hunt.kind === "rift" && riftAvailable(state, hunt.id)) return startRift(hunt.id, back);
    if (hunt.kind === "mine" && reachedThemes(state).has(hunt.id)) return fresh(hunt.id, "none", back);
    show("Locked destination", hunt.title, () => {
      para(hunt.kind === "rift" ? RIFTS[hunt.id].unlockHint : "Reach this section in the mine to start a hunt here.");
      choice("Back", back);
    });
  }
  return { entrance, recap, previewHunt, exitRift, exitEndless:() => confirmEndlessRetreat(state,{show,para,choice,close,apply}) };
}
