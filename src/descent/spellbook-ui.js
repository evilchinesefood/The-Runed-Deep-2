import "./character-menus.css";
import { knownSpellIds } from "./spell-learning.js";
import { buildStats } from "./gear.js";
import { SPELLS, spellDamage } from "./spells.js";
import { spellUnavailable } from "./game.js";

const groups = {
  attack: "Attack", healing: "Healing", defense: "Protection", control: "Control",
  movement: "Movement", divination: "Divination",
};

export function openSpellbook(state, { show, add, choice, cast }) {
  const { spirit } = buildStats(state);
  const known = knownSpellIds(state).map(id => SPELLS[id]);
  show("Magic · " + state.hero.mp + " / " + state.hero.maxMp + " mana", "Spellbook", () => {
    for (const [category, label] of Object.entries(groups)) {
      const entries = known.filter(spell => spell.category === category);
      if (!entries.length) continue;
      add("h3", label, "pack-group");
      for (const spell of entries) {
        const reason = spellUnavailable(state, spell.id);
        const button = choice("", () => cast(spell), false, Boolean(reason));
        button.classList.add("spell-choice", "spell-card");
        const title = document.createElement("strong");
        title.textContent = spell.name;
        const cost = document.createElement("span");
        cost.textContent = spell.cost + " mana";
        const detail = document.createElement("small");
        detail.textContent = spell.category === "attack"
          ? spell.description.replace(spell.power + " + Spirit damage", spellDamage(spell, spirit) + " damage")
          : spell.description;
        button.append(title, cost, detail);
        const turns = (state.hero.spellEffects?.[spell.id] ?? 0) - state.turn;
        if (turns > 0 || reason) {
          const status = document.createElement("small");
          status.className = "spell-status";
          status.textContent = [turns > 0 ? "Active · " + turns + (turns === 1 ? " turn" : " turns") : "", reason].filter(Boolean).join(" · ");
          button.append(status);
        }
      }
    }
  });
}

const inks = {
  cold: "#99e9ff", arcane: "#d6b1ff", fire: "#ff9b4c", lightning: "#ffe889",
  healing: "#a8efa5", defense: "#9ccbff", control: "#dca9ea", divination: "#fff3c1", movement: "#88ded4",
};

export function drawSpellEffects(ctx, frames, time) {
  for (const event of frames) {
    if (event.type !== "spell") continue;
    const t = (time - event.start) / 430;
    if (t < 0 || t >= 1) continue;
    ctx.save();
    const color = inks[event.element] ?? inks.arcane;
    const dx = (event.x - event.fromX) * 32, dy = (event.y - event.fromY) * 32;
    const travel = Math.min(1, t / .42);
    const x = event.fromX * 32 + 16 + dx * travel, y = event.fromY * 32 + 16 + dy * travel;
    ctx.globalAlpha = Math.min(1, (1 - t) * 3);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (travel < 1 && (dx || dy)) {
      const tail = Math.min(travel, .28);
      ctx.moveTo(x - dx * tail, y - dy * tail);
      if (event.element === "lightning") ctx.lineTo(x - dx * tail / 2 + 3, y - dy * tail / 2 - 4);
      ctx.lineTo(x, y);
    } else {
      const radius = SPELLS[event.spellId]?.burst ? 35 : 14;
      ctx.arc(x, y, 3 + radius * t, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.fillStyle = "#fff7da";
    if (travel < 1) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    ctx.restore();
  }
}
