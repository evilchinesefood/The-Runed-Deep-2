import { ATTRIBUTES } from "./loot-rules.js";
import "./character-menus.css";
import { drawFigure } from "./figures.js";
import { heroAppearance, buildStats } from "./gear.js";
import { confirmCreation, spendPoint, STARTING_BUDGET, startingAttributes } from "./progression.js";
import { HERO_PRESETS, STARTER_KITS, STARTER_SPELLS, startingEquipment } from "./starting-kits.js";
import { SPELLS } from "./spells.js";
import { retrainingQuote, retrainAttributes } from "./retraining.js";

function impact(state, attributes, key) {
  const stats = buildStats({...state, hero:{...state.hero, attributes}});
  switch (key) {
    case "might": return stats.damage + " damage";
    case "finesse": return stats.crit + "% critical chance";
    case "vitality": return Math.max(1, state.hero.naturalHp + stats.life) + " max Life";
    case "spirit": return Math.max(0,state.hero.naturalMp + stats.mana) + " mana · " + (stats.spirit >= 0 ? "+" : "") + stats.spirit + " spell damage · Heal " + Math.max(1,8 + stats.heal);
  }
}

function attributeRows(ui, draft, update) {
  const rows = [];
  for (const [key, {name}] of Object.entries(ATTRIBUTES)) {
    const row = ui.add("div", "", "attribute-stepper");
    const label = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = name;
    const preview = document.createElement("small");
    label.append(title, preview);
    const count = document.createElement("b");
    function adjust(delta) {
      const button = document.createElement("button");
      button.textContent = delta < 0 ? "−" : "+";
      button.setAttribute("aria-label", (delta < 0 ? "Decrease " : "Increase ") + name);
      button.onclick = () => {
        draft[key] += delta;
        update();
      };
      return button;
    }
    const minus = adjust(-1), plus = adjust(1);
    row.append(label, minus, count, plus);
    rows.push({key, count, preview, minus, plus});
  }
  return (state, remaining) => {
    for (const {key, count, preview, minus, plus} of rows) {
      count.textContent = draft[key];
      preview.textContent = impact(state, draft, key);
      minus.disabled = draft[key] === 0;
      plus.disabled = !remaining;
    }
  };
}

export function createHeroSheet(state, ui, finished, { slot = state.lodge?.active, back, beginLabel = "Begin adventure" } = {}) {
  const draft = startingAttributes();
  ui.show(slot ? "Hero " + slot : "New campaign", "Create your hero", () => {
    ui.add("p", "Choose a preset, or use − and + to move points between attributes.", "build-intro");
    const presets = ui.add("div", "", "creation-presets");
    for (const preset of Object.values(HERO_PRESETS)) {
      const button = document.createElement("button");
      button.textContent = preset.name;
      button.onclick = () => {
        Object.assign(draft, preset.attributes);
        kit.value = preset.kit;
        spell.value = preset.spell;
        update();
      };
      presets.append(button);
    }
    const balance = ui.add("strong", "", "point-balance");
    balance.setAttribute("role", "status");
    const refreshRows = attributeRows(ui, draft, update);
    function picker(label, options, initial) {
      const row = ui.add("label", label, "creation-picker");
      const select = document.createElement("select");
      select.setAttribute("aria-label", label);
      for (const [value, name] of options) select.add(new Option(name, value));
      select.value = initial;
      select.onchange = update;
      row.append(select);
      return select;
    }
    const loadout = ui.add("div", "", "creation-loadout");
    const portrait = document.createElement("canvas");
    portrait.width = portrait.height = 32;
    portrait.setAttribute("aria-hidden","true");
    loadout.append(portrait);
    const kit = picker("Starting kit", Object.entries(STARTER_KITS).map(([id, k]) => [id, k.name]), "buckler");
    const kitPreview = ui.add("small", "", "creation-preview");
    const spell = picker("Starting spell", STARTER_SPELLS.map(s => [s.id, s.name]), "cold-bolt");
    const spellPreview = ui.add("small", "", "creation-preview");
    loadout.append(kit.parentElement, spell.parentElement, kitPreview, spellPreview);
    const begin = ui.choice(beginLabel, () => {
      if (ui.apply(confirmCreation(state, draft, {kit: kit.value, starterSpell: spell.value})).ok) finished();
    }, true);
    if (back) ui.choice("Back to heroes", back);
    function update() {
      const remaining = STARTING_BUDGET - Object.values(draft).reduce((a,b) => a+b,0);
      const projected = {...state, ...startingEquipment(kit.value)};
      const stats = buildStats({...projected, hero: {...state.hero, attributes: draft}});
      const magic = SPELLS[spell.value];
      const ctx = portrait.getContext("2d");
      ctx.clearRect(0, 0, 32, 32);
      drawFigure(ctx, "hero", 0, 0, 0, {...heroAppearance(projected), facing:{x:1,y:0}});
      spellPreview.textContent = magic.cost + " mana · " + magic.description + " Also knows Heal.";
      kitPreview.textContent = [
        stats.damage + " damage",
        stats.range > 1 ? stats.range + "-tile range" : "melee",
        ...(stats.block ? [stats.block + "% block"] : []),
      ].join(" · ");
      for (const [index, preset] of Object.values(HERO_PRESETS).entries()) {
        const matches = kit.value === preset.kit && spell.value === preset.spell
          && Object.keys(draft).every(key => draft[key] === preset.attributes[key]);
        presets.children[index].setAttribute("aria-pressed", String(matches));
      }
      balance.textContent = remaining ? remaining + (remaining === 1 ? " point to place" : " points to place") : "All points assigned";
      refreshRows(projected, remaining);
      begin.disabled = remaining !== 0;
    }
    update();
  });
}

export function spendSheet(state, ui, back) {
  const p = state.hero.progression;
  const attributes = state.hero.attributes ?? {};
  ui.show("Level " + p.level, "Spend a point", () => {
    ui.add("strong", p.points + (p.points === 1 ? " point available" : " points available"), "point-balance");
    for (const [key, {name}] of Object.entries(ATTRIBUTES)) {
      const current = attributes[key] ?? 0;
      const pick = ui.choice(name + " · " + current + " → " + (current + 1), () => {
        ui.show("Attribute point", name + " +1", () => {
          ui.stat("Current", impact(state, attributes, key));
          ui.stat("After upgrade", impact(state, {...attributes, [key]:current+1}, key));
          ui.choice("Spend 1 point", () => {
            if (ui.apply(spendPoint(state,key)).ok && p.points) spendSheet(state,ui,back);
            else back();
          }, true);
          ui.choice("Back", () => spendSheet(state,ui,back));
        });
      });
      const preview = document.createElement("small");
      preview.textContent = impact(state, {...attributes, [key]:current+1}, key);
      pick.append(preview);
      pick.classList.add("attribute-pick");
    }
    ui.choice("Back to pack", back);
  });
}

export function retrainSheet(state, ui, back) {
  const quote = retrainingQuote(state);
  const draft = { ...quote.attributes };
  const price = quote.gold ? quote.gold + " gold" : "Free";
  const entries = Object.entries(ATTRIBUTES);

  function edit() {
    ui.show("The Resting Stag", "Retrain attributes", () => {
      ui.stat("Retraining fee", price);
      if (state.gold < quote.gold) ui.para("You need " + (quote.gold - state.gold) + " more gold to confirm changes.");
      if (!quote.budget) {
        ui.para("Spend your first attribute point in the pack to begin training.");
        ui.choice("Back to the Stag", back);
        return;
      }
      ui.para("Move points between attributes. Your unspent points stay in the pack.");
      const balance = ui.add("strong", "", "point-balance");
      balance.setAttribute("role", "status");
      const refreshRows = attributeRows(ui, draft, update);
      const review = ui.choice("Review changes", confirm, true);
      ui.choice("Cancel", back);
      function update() {
        const remaining = quote.budget - Object.values(draft).reduce((total, value) => total + value, 0);
        balance.textContent = remaining ? remaining + (remaining === 1 ? " point" : " points") + " to reassign" : entries.every(([key]) => draft[key] === quote.attributes[key]) ? "Lower an attribute to free a point" : "Ready to review";
        refreshRows(state, remaining);
        review.disabled = remaining !== 0 || entries.every(([key]) => draft[key] === quote.attributes[key]);
      }
      update();
    });
  }

  function confirm() {
    ui.show("The Resting Stag", "Confirm retraining", () => {
      for (const [key, {name}] of entries) {
        if (draft[key] === quote.attributes[key]) continue;
        ui.stat(name, quote.attributes[key] + " → " + draft[key]);
        ui.add("small", impact(state, quote.attributes, key) + " → " + impact(state, draft, key), "creation-preview");
      }
      if (draft.spirit !== quote.attributes.spirit)
        ui.para("Your learned spells stay with you. Future spell ranks use your new base Spirit of " + draft.spirit + ".");
      ui.stat("Retraining fee", price);
      if (quote.gold) ui.stat("Your gold", state.gold);
      if (state.gold < quote.gold) ui.para("Earn " + (quote.gold - state.gold) + " more gold to retrain.");
      ui.choice("Confirm retraining · " + price, () => {
        const outcome = ui.apply(retrainAttributes(state, draft, quote));
        if (outcome.ok) back();
        else ui.show("The Resting Stag", "Retraining", () => {
          ui.para(outcome.message);
          ui.choice("Back to the Stag", back);
        });
      }, true, state.gold < quote.gold);
      ui.choice("Edit points", edit);
      ui.choice("Cancel", back);
    });
  }

  edit();
}
