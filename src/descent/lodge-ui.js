import { CHEST_CAPACITY, depositGear, lodgeOf, withdrawGear } from "./lodge.js";
import { itemDetails } from "./loot-rules.js";
import { itemStat } from "./pack.js";

function heroDescription(campaign) {
  return "Level " + (campaign.hero.progression?.level ?? 1) + " · " + campaign.weapon.name;
}

export function heroSlots(state, ui, activate, replace, back) {
  const lodge = lodgeOf(state);
  const active = lodge.active, other = active === 1 ? 2 : 1;
  ui.show("Resting Stag", "Your heroes", () => {
    ui.stat("Hero " + active + " · Playing", heroDescription(state));
    if (lodge.resting) {
      const resume = ui.choice("Resume Hero " + other, () => activate(other), true);
      const description = document.createElement("small");
      description.className = "town-caption";
      description.textContent = heroDescription(lodge.resting);
      resume.append(description);
    } else {
      ui.para("Each hero keeps their own gear, floors and campaign. Both can use the chest at the inn.");
      ui.choice("Create Hero " + other, () => activate(other), true);
    }
    ui.choice("Back", back);
    ui.choice("Start Hero " + active + " over…", replace).classList.add("town-secondary");
  });
}

export function sharedChest(state, ui, back, mode = "withdraw", note = "") {
  const lodge = lodgeOf(state);
  const store = mode === "deposit";
  const refresh = text => sharedChest(state,ui,back,mode,text);
  const entries = store ? state.pack.map(item=>({item,key:item.id})) : lodge.chest;
  function inspect({key,item}) {
    ui.show("Shared chest",item.name,() => {
      ui.stat("Gear",itemStat(item));
      ui.choice(store ? "Deposit in chest" : "Take into pack", () => {
        const result = ui.apply(store ? depositGear(state,key) : withdrawGear(state,key));
        refresh(result.message);
      }, true, store && lodge.chest.length >= CHEST_CAPACITY);
      ui.choice("Back", () => refresh(""));
      const details = ui.add("details","","town-disclosure");
      const summary = document.createElement("summary");
      summary.textContent = "Item details";
      details.append(summary);
      for (const [label,value] of itemDetails(item)) {
        const row = document.createElement("div");
        const detail = document.createElement("strong");
        row.className = "stat";
        row.textContent = label;
        detail.textContent = value;
        row.append(detail);
        details.append(row);
      }
    });
  }
  ui.show("Resting Stag · Hero " + lodge.active, "Shared chest", () => {
    ui.stat("Chest spaces", lodge.chest.length + " / " + CHEST_CAPACITY);
    const tabs = ui.add("div","","smith-tabs town-chest-tabs");
    tabs.setAttribute("role","group");
    tabs.setAttribute("aria-label","Chest actions");
    for (const [id,label] of [["withdraw","Take"],["deposit","Deposit"]]) {
      const button = document.createElement("button");
      button.textContent = label;
      button.setAttribute("aria-pressed", String(id === mode));
      button.onclick = () => {
        sharedChest(state,ui,back,id);
        document.querySelector(".town-chest-tabs [aria-pressed=true]").focus({preventScroll:true});
      };
      tabs.append(button);
    }
    if (note) ui.add("p",note,"sheet-note").setAttribute("role","status");
    if (!entries.length) ui.para(store ? "Your pack is empty." : "The chest is empty. Deposit gear here for either hero.");
    if (store && lodge.chest.length >= CHEST_CAPACITY) ui.para("Take an item out to make room.");
    for (const entry of entries) {
      const row = ui.choice(entry.item.name, () => inspect(entry));
      row.classList.add("town-item-line");
      const stats = document.createElement("small");
      stats.className = "town-caption";
      stats.textContent = itemStat(entry.item);
      row.append(stats);
    }
    ui.choice("Back to the inn",back).classList.add("town-secondary");
  });
}
