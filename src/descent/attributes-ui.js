import { ATTRIBUTES } from "./loot-rules.js";
import { buildStats } from "./gear.js";
import { confirmCreation, spendPoint, STARTING_BUDGET, startingAttributes } from "./progression.js";
import { HERO_PRESETS, STARTER_KITS, STARTER_SPELLS, startingEquipment } from "./starting-kits.js";
import { SPELLS } from "./spells.js";

function impact(state, attributes, key) {
  const stats = buildStats({...state, hero:{...state.hero, attributes}});
  switch (key) {
    case "might": return stats.damage + " damage";
    case "finesse": return stats.crit + "% critical chance";
    case "vitality": return Math.max(1, state.hero.naturalHp + stats.life) + " max Life";
    case "spirit": return Math.max(0,state.hero.naturalMp + stats.mana) + " mana · " + (stats.spirit >= 0 ? "+" : "") + stats.spirit + " spell damage · Heal " + Math.max(1,8 + stats.heal);
  }
}

export function createHeroSheet(state, ui, finished) {
  const draft = startingAttributes();
  ui.show("New campaign", "Create your hero", () => {
    ui.para("Pick a starting build, then change any stat, kit or spell. You can lower stats to zero.");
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
    const kit = picker("Starting kit", Object.entries(STARTER_KITS).map(([id, k]) => [id, k.name]), "buckler");
    const kitPreview = ui.add("small", "", "creation-preview");
    const spell = picker("Starting spell", STARTER_SPELLS.map(s => [s.id, s.name]), "cold-bolt");
    const spellPreview = ui.add("small", "", "creation-preview");
    ui.add("small", "Every hero also knows " + SPELLS["heal-minor-wounds"].name + ".", "creation-preview");
    const begin = ui.choice("Begin adventure", () => {
      if (ui.apply(confirmCreation(state, draft, {kit: kit.value, starterSpell: spell.value})).ok) finished();
    }, true);
    function update() {
      const remaining = STARTING_BUDGET - Object.values(draft).reduce((a,b) => a+b,0);
      const projected = {...state, ...startingEquipment(kit.value)};
      const stats = buildStats({...projected, hero: {...state.hero, attributes: draft}});
      const magic = SPELLS[spell.value];
      spellPreview.textContent = magic.cost + " mana · " + magic.description;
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
      balance.textContent = remaining + (remaining === 1 ? " point to place" : " points to place");
      for (const {key, count, preview, minus, plus} of rows) {
        count.textContent = draft[key];
        preview.textContent = impact(projected,draft,key);
        minus.disabled = draft[key] === 0;
        plus.disabled = !remaining;
      }
      begin.disabled = remaining !== 0;
    }
    update();
  });
}

export function spendSheet(state, ui, back) {
  const p = state.hero.progression;
  const attributes = state.hero.attributes ?? {};
  ui.show("Level " + p.level, "Spend a point", () => {
    ui.para(p.points + (p.points === 1 ? " point available." : " points available.") + " Pick an attribute to preview the increase.");
    for (const [key, {name}] of Object.entries(ATTRIBUTES)) {
      const current = attributes[key] ?? 0;
      ui.choice(name + " · " + current + " → " + (current + 1), () => {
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
    }
    ui.choice("Back to pack", back);
  });
}
