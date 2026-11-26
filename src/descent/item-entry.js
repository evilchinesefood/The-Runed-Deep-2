import {lootSources, renderLootSources} from "./loot-sources.js";
import {compendiumSections} from "./compendium.js";
import {eyeIcon} from "./gear-watch-ui.js";
import {isEffectWatched, setEffectWatch} from "./gear-watch.js";

export function openItemEntry(state, ui, category, id) {
  const entry = compendiumSections(state)[category]?.find(row => row.id === id);
  if (!entry) return;
  ui.show("Compendium · " + category, entry.name, () => {
    ui.para(entry.summary);
    for (const [label, value] of entry.facts) ui.stat(label, value);
    const source = lootSources(category, id);
    if (source.notes.length) renderLootSources(ui.add("div", ""), source, state.area === "town" && ui.previewHunt);
    if (entry.watch) {
      const toggle = ui.choice("", () => {
        ui.apply(setEffectWatch(state, entry.watch, !isEffectWatched(state, entry.watch)));
        update();
      });
      function update() {
        const on = isEffectWatched(state, entry.watch);
        toggle.textContent = on ? "Watching · remove" : "Watch on loot";
        toggle.prepend(eyeIcon());
        toggle.setAttribute("aria-pressed", String(on));
      }
      update();
    }
    ui.choice("Back to item", ui.back, true);
  });
}
