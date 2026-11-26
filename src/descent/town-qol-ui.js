import { activeMineModifier, MINE_MODIFIERS } from "./mine-modifiers.js";
import { enterFromTown, enterFinale, enterRift, leaveRift, portal, riftAvailable, reachedThemes, damage } from "./game.js";
import { comparisonLabels, dropFigure, equipmentComparison, equipmentSlot, protection, SLOT_LABELS } from "./gear.js";
import { ABILITIES, SOCKET_RUNES, SETS, UNIQUES } from "./loot-rules.js";
import { wornPosition } from "./pack.js";
import { getMineTheme, MINE_SEQUENCE } from "./mine-themes.js";
import { drawFigure } from "./figures.js";
import { RIFTS, RIFT_TIERS, SEAL_RIFTS, activeRiftId, campaignComplete, campaignSeals, riftDefinition, riftAccess } from "./rift.js";
import { riftWeaponRange } from "./gear-catalog.js";

function haulItemRow(button, item, difference, kind, equipped) {
  const weapon = equipmentSlot(item) === "weapon";
  const value = weapon ? damage(item) : protection(item);
  const base = weapon ? item.base : item.armor ?? 0;
  const icon = document.createElement("canvas");
  icon.width = icon.height = 32;
  icon.setAttribute("aria-hidden", "true");
  drawFigure(icon.getContext("2d"), dropFigure(item), 0, 0, 200);

  const name = document.createElement("strong");
  name.textContent = item.name;
  const details = document.createElement("small");
  const signature = UNIQUES[item.unique];
  const powers = [item.effect, ABILITIES[signature?.ability]?.name, SOCKET_RUNES[item.rune]?.name].filter(Boolean);
  if (signature && !signature.ability) powers.push("Unique power");
  const detailsText = [base + " base", ...powers];
  if (weapon && !powers.length) detailsText.push("No effect");
  if (item.set) detailsText.push(SETS[item.set]?.name);
  if (item.cursed) detailsText.push("Cursed");
  if (item.affixes?.length) detailsText.push(item.affixes.length + (item.affixes.length === 1 ? " affix" : " affixes"));
  details.textContent = detailsText.filter(Boolean).join(" · ");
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
}


export function createTownUI({ state, show, add, stat, para, choice, apply, close, inspectStored }) {
  function descend(mode, theme, modifier) {
    close();
    apply(enterFromTown(state, mode, theme, modifier));
  }
  function fresh(id, modifier = "none") {
    const theme = getMineTheme(id);
    show("Fresh descent", theme.title, () => {
      para(theme.loot?.hint ?? "All eligible gear can drop here.");
      para("Start at this section’s first floor. This replaces your current mine, portal and ground loot. You keep your gear, gold and deepest record.");
      add("h3", "Run modifier");
      const row = add("div", "", "mine-modifiers");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Run modifier");
      for (const [key, rule] of Object.entries(MINE_MODIFIERS)) {
        const button = document.createElement("button");
        button.textContent = rule.name;
        button.setAttribute("aria-pressed", String(key === modifier));
        button.onclick = () => {
          fresh(id, key);
          document.querySelector(".mine-modifiers [aria-pressed=true]").focus();
        };
        row.append(button);
      }
      para(MINE_MODIFIERS[modifier].description);
      choice("Start on Normal", () => descend("normal", id, modifier), true);
      choice("Start on Hard", () => {
        show("Fresh descent · Hard", theme.title, () => {
          para("Enemies have 50% more life and hit for 2 more damage before armor. Gear rolls four item levels higher.");
          stat("Run modifier", MINE_MODIFIERS[modifier].name);
          choice("Enter " + theme.title + " on Hard", () => descend("hard", id, modifier), true);
          choice("Back", () => fresh(id, modifier));
        });
      });
      choice("Back", hunts);
    });
  }
  function hunts() {
    const reached = reachedThemes(state);
    show("Fresh descent", "Choose a hunting ground", () => {
      for (const id of MINE_SEQUENCE) {
        const theme = getMineTheme(id);
        choice(theme.title + (reached.has(id) ? "" : " · Unreached") +
          (theme.loot?.hint ? " — " + theme.loot.hint : ""), () => fresh(id), false, !reached.has(id));
      }
      para("Reach a section by taking the stairs to unlock it as a starting point.");
      choice("Back", entrance);
    });
  }
  function startRift(id) {
    const destination = RIFTS[id];
    const {unlocked, selected} = riftAccess(state, id);
    function preview(tier) {
      const range = riftWeaponRange(state, tier);
      show("Mine entrance", destination.title, () => {
        para("Two elites, then the " + destination.bossName + ". Each elite drops extra gear. The boss drops a rare or better item.");
        stat("Favored loot", getMineTheme(id).loot.hint);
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
            preview(entry.tier);
            document.querySelector(".rift-tiers [aria-pressed=true]").focus();
          };
          row.append(button);
        }
        stat("Weapon base damage", range.min + "–" + range.max);
        if (tier < RIFT_TIERS.length) {
          const next = riftWeaponRange(state, tier + 1);
          stat("Tier " + (tier + 1) + " weapon preview", next.min + "–" + next.max);
        }
        if (unlocked < RIFT_TIERS.length) {
          para("Defeat the " + destination.bossLabel + " on Tier " + unlocked + " to unlock Tier " + (unlocked + 1) + ".");
        }
        choice("Enter Tier " + tier, () => {
          close();
          apply(enterRift(state, tier, id));
        }, true);
        choice("Back", entrance);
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
        "Four chains vanish through a stone door. Each Tier 1 Rift guardian carries a seal for one of its locks.");
      for (const id of SEAL_RIFTS)
        stat(getMineTheme(id).title, seals.includes(id) ? "✓ Seal held" : RIFTS[id].bossName + " · Tier 1");
      if (seals.length === 4) {
        if (!campaignComplete(state)) para("Beyond the door, Sigrun cuts the giant’s last chain. She would wake it to break the mountain and bury the gods’ prison.");
        choice(campaignComplete(state) ? "Challenge Sigrun again" : "Face Sigrun Chaincutter", () => { close(); apply(enterFinale(state)); }, true);
      }
      choice("Back", entrance);
    });
  }
  function entrance() {
    show("Mine entrance", "Head underground", () => {
      const difficulty = state.descent.difficulty === "hard" ? "Hard" : "Normal";
      const theme = getMineTheme(state.mine.style);
      const rule = activeMineModifier(state);
      choice("Continue · Floor " + state.floor + " · " + difficulty + (rule === "none" ? "" : " · " + MINE_MODIFIERS[rule].name), () => descend("continue"), true);
      if (theme.loot) para(theme.title + " · " + theme.loot.hint);
      choice("Start a fresh descent", hunts);
      choice("The Last Binding · " + (campaignComplete(state) ? "Completed" : campaignSeals(state).length + "/4 seals"), binding);
      for (const [id, destination] of Object.entries(RIFTS)) {
        const available = riftAvailable(state, id);
        choice(destination.title + (available ? "" : " · " + destination.unlockHint),
          () => startRift(id), false, !available);
      }
    });
  }
  function recap() {
    const haul = state.lastHaul;
    if (!haul) return;
    const destination = riftDefinition(haul.riftId ?? "winch");
    const finale = haul.riftId === "binding";
    const outcome = {cleared:destination.bossName + " defeated", retreated:"Rift abandoned", defeated:"Fallen in the Rift"};
    const riftTitle = destination.title + (haul.riftTier ? " · Tier " + haul.riftTier : "");
    show(haul.rift ? riftTitle : "Last outing · Floor " + haul.floor, outcome[haul.rift] ?? "Your haul", () => {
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
      stat("Sellable scrap", haul.ordinary);
      if (haul.gold) stat("Gold collected", haul.gold);
      if (haul.recovered.length) stat("Recovered on death", haul.recovered.length);
      const inventory = [...Object.keys(SLOT_LABELS).map(slot => state[slot]), ...state.pack];
      const items = haul.itemIds.map(id => inventory.find(item => item?.id === id)).filter(Boolean);
      const rows = items.map(item => {
        const equipped = Boolean(wornPosition(state, item));
        const {kind, before, after} = equipmentComparison(state, item);
        const stat = equipmentSlot(item) === "weapon" ? "damage" : "armor";
        const difference = equipped || kind === "blocked" ? 0 : after[stat] - before[stat];
        return {item, kind, difference, equipped};
      });
      rows.sort((a,b) => b.difference - a.difference);
      for (const {item, kind, difference, equipped} of rows) {
        const button = choice(item.name, () => inspectStored(item));
        haulItemRow(button, item, difference, kind, equipped);
      }
      if (haul.rift && state.area === "town" && state.returnTile)
        choice("Return to mine · Floor " + state.floor, () => { close(); apply(portal(state)); });
      choice(state.area === "town" ? "Back to town" : "Resume", close, !items.length);
    });
  }
  return { entrance, recap, exitRift };
}
