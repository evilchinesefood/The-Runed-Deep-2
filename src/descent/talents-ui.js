import "./character-menus.css";
import { powerText } from "./loot-rules.js";
import { chooseTalent } from "./progression.js";
import { SPELL_PATHS } from "./spell-paths.js";
import { knownSpellIds } from "./spell-learning.js";
import { SPELLS } from "./spells.js";
import { availableTalents, baseSpiritNeeded, nextTalentLevel, TALENT_CAPACITY, TALENT_INTERVAL, TALENT_TREES, talentOffer, talentRank } from "./talents.js";

function rankEffects(power, known) {
  const effects = (power.spells ?? []).map(id => {
    const spell = SPELLS[id];
    return spell.name + (known?.includes(id) ? " (known)" : "") + " · " + spell.description;
  });
  const bonus = powerText(power);
  if (bonus) effects.push(bonus);
  return effects;
}

export function talentSheet(state, ui, back) {
  const bank = availableTalents(state);
  const level = nextTalentLevel(state);
  const spirit = state.hero.attributes?.spirit ?? 0;
  const known = knownSpellIds(state);
  const reopen = () => talentSheet(state, ui, back);
  function learn(id) {
    const picked = ui.apply(chooseTalent(state, id, level));
    if (picked.ok && !availableTalents(state)) back();
    else reopen();
  }
  const ids = Object.keys(TALENT_TREES);
  const groups = [
    ["Spell paths", ids.filter(id => Object.hasOwn(SPELL_PATHS, id))],
    ["Martial and delving", ids.filter(id => !Object.hasOwn(SPELL_PATHS, id))],
  ];
  if (!bank) return treeIndex();

  ui.show("Level " + level + " reward", "Choose a talent", () => {
    const eligible = talentOffer(state);
    ui.para(bank + (bank === 1 ? " pick" : " picks") + " available · Base Spirit " + spirit + ".");
    if (!eligible.length) ui.para("Your picks are saved. Spend attribute points on Spirit to open the next spell ranks.");
    for (const [group, trees] of groups) {
      const unfinished = trees.filter(id => eligible.includes(id));
      if (!unfinished.length) continue;
      ui.add("h3", group, "pack-group");
      for (const id of unfinished) {
        const rank = talentRank(state, id) + 1;
        const tree = TALENT_TREES[id];
        const button = ui.choice("", () => learn(id));
        button.classList.add("talent-pick");
        const title = document.createElement("strong");
        title.textContent = tree.name + " · " + rank + "/" + tree.ranks.length;
        button.append(title);
        for (const line of rankEffects(tree.ranks[rank - 1], known)) {
          const effect = document.createElement("small");
          effect.textContent = line;
          button.append(effect);
        }
      }
    }
    const locked = ids.filter(id => !eligible.includes(id) && talentRank(state, id) < TALENT_TREES[id].ranks.length);
    if (locked.length) {
      const details = ui.add("details", "", "talent-locked");
      const summary = document.createElement("summary");
      summary.textContent = "Spirit requirements · " + locked.length + " locked";
      details.append(summary);
      for (const id of locked) {
        const rank = talentRank(state, id) + 1;
        const line = document.createElement("div");
        line.textContent = TALENT_TREES[id].name + " " + rank + " · " + baseSpiritNeeded(id, rank) + " base Spirit";
        details.append(line);
      }
    }
    ui.choice("View talent trees", treeIndex);
    ui.choice("Choose later", back);
  });

  function treeIndex() {
    ui.show("Character", "Talent trees", () => {
      if (!bank) ui.para(level <= TALENT_CAPACITY * TALENT_INTERVAL
        ? "Your next pick is at level " + level + "."
        : "All trees mastered. Every third level now awards an extra attribute point.");
      for (const [group, trees] of groups) {
        ui.add("h3", group, "pack-group");
        const grid = ui.add("div", "", "talent-index");
        for (const id of trees) {
          const tree = TALENT_TREES[id];
          const rank = talentRank(state, id);
          const entry = ui.choice(tree.name + " · " + rank + "/" + tree.ranks.length, () => {
            ui.show("Talent tree · Base Spirit " + spirit, tree.name, () => {
              if (bank && talentOffer(state).includes(id))
                ui.choice("Spend 1 talent pick · Learn rank " + (rank + 1), () => learn(id), true);
              tree.ranks.forEach((power, i) => {
                const needed = baseSpiritNeeded(id, i + 1);
                ui.add("h3", (i < rank ? "✓ " : "") + "Rank " + (i + 1) +
                  (needed ? " · " + needed + " base Spirit" : ""), "pack-group");
                for (const line of rankEffects(power)) ui.para(line);
              });
              ui.choice("Back to trees", treeIndex);
            });
          });
          grid.append(entry);
        }
      }
      if (bank) ui.choice("Back to choices", reopen);
      else ui.choice("Back to pack", back);
    });
  }
}
