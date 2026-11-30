import {lootSources, renderLootSources} from "./loot-sources.js";
import { eyeIcon } from "./gear-watch-ui.js";
import { compendiumSections } from "./compendium.js";
import { isEffectWatched, setEffectWatch, watchLabel } from "./gear-watch.js";

function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

export function openCompendium(state, {show, add, apply, back, previewHunt}) {
  const sections = compendiumSections(state);
  show("Game menu", "Compendium", () => {
    const input = add("input", "", "codex-search");
    input.type = "search";
    input.placeholder = "Search names and effects";
    input.setAttribute("aria-label", "Search the Compendium");
    const results = add("div", "", "codex-results");
    let section = "";
    function render() {
      const query = input.value.trim().toLocaleLowerCase();
      results.replaceChildren();
      input.placeholder = section ? "Search " + section.toLowerCase() : "Search names and effects";
      if (query || section) {
        const nav = node("div", "", "codex-search-nav");
        if (section) {
          const previous = node("button", query ? "Search all categories" : "‹ All categories", "codex-back");
          previous.onclick = () => {
            const from = section;
            section = "";
            render();
            const target = query ? results.querySelector(".codex-back") : results.querySelector('[data-section="' + from + '"]');
            target?.focus({preventScroll:true});
          };
          nav.append(previous);
        }
        if (query) {
          const clear = node("button", "Clear search", "codex-back");
          clear.onclick = () => {
            input.value = "";
            render();
            results.querySelector("button")?.focus({preventScroll:true});
          };
          nav.append(clear);
        }
        results.append(nav);
      }
      if (!query && !section) {
        const grid = node("div", "", "codex-sections");
        for (const [name, items] of Object.entries(sections)) {
          const button = node("button", name, "choice");
          button.dataset.section = name;
          button.append(node("small", String(items.length)));
          button.onclick = () => { section = name; render(); };
          grid.append(button);
        }
        const menu = node("button", "Back to menu", "choice");
        menu.onclick = back;
        results.append(grid);
        const watching = state.hero.watchedEffects ?? [];
        if (watching.length) {
          const managed = node("details", "", "guide-topic");
          managed.append(node("summary", "Watched effects · " + watching.length));
          for (const id of watching) {
            const remove = node("button", "Remove · " + (watchLabel(id) ?? id), "choice");
            remove.onclick = () => {
              apply(setEffectWatch(state, id, false));
              remove.remove();
              const remaining = state.hero.watchedEffects.length;
              if (remaining) managed.querySelector("summary").textContent = "Watched effects · " + remaining;
              else managed.remove();
            };
            managed.append(remove);
          }
          results.append(managed);
        }
        results.append(menu);
        return;
      }
      let count = 0;
      for (const [category, items] of Object.entries(sections)) {
        if (section && category !== section) continue;
        const matches = items.filter(entry =>
          [entry.name,entry.summary,...entry.facts.map(pair => pair.join(" "))].join(" ").toLocaleLowerCase().includes(query));
        if (!matches.length) continue;
        results.append(node("h3", category, "pack-group"));
        for (const entry of matches.sort((a,b) => a.name.localeCompare(b.name))) {
          const detail = node("details", "", "guide-topic codex-entry");
          const title = node("summary", entry.name);
          detail.append(title, node("p", entry.summary));
          for (const [label, value] of entry.facts) {
            const fact = node("div", "", "codex-fact");
            fact.append(node("small", label), node("span", value));
            detail.append(fact);
          }
          renderLootSources(detail, lootSources(category, entry.id), state.area === "town" && previewHunt);
          if (entry.watch) {
            const button = node("button", "", "choice codex-watch");
            const update = () => {
              const enabled = isEffectWatched(state, entry.watch);
              button.textContent = enabled ? "Watching · remove" : "Watch on loot";
              button.prepend(eyeIcon());
              button.setAttribute("aria-pressed", String(enabled));
            };
            button.onclick = () => {
              apply(setEffectWatch(state, entry.watch, !isEffectWatched(state, entry.watch)));
              update();
            };
            update();
            detail.append(button);
          }
          results.append(detail);
        }
        count += matches.length;
      }
      if (!count) results.append(node("p", section ? "No matches in " + section + "." : "No matching names or effects."));
    }
    input.oninput = render;
    render();
  });
}
