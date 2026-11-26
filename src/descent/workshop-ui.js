import { salvageSheet } from "./salvage-ui.js";
import { previewSalvage } from "./marked-salvage.js";
import { workbenchItem, setWorkbench } from "./workbench.js";
import { compareGear } from "./pack.js";
import { smithItem, smithPreview, workGear } from "./blacksmith.js";
import { equipmentComparison, equipPlan, equipmentSlot, SLOT_LABELS } from "./gear.js";
import { AFFIXES, RUNES, SOCKET_RUNES, formatModifier, affixRollText, isPerfectAffix } from "./loot-rules.js";
import { equipStored, sellOrdinary } from "./game.js";

function affixText(item, affix) {
  const def = AFFIXES[affix.id];
  return def.name + " · " + affixRollText(item, affix) + (affix.critical ? " · ★ Doubled" : "") +
    (isPerfectAffix(item,affix) ? " · ♛ Perfect roll" : "");
}

export function showWorkshop(state, ui, initialSlot = workbenchItem(state) ? "bench" : "weapon") {
  const {show, add, choice, stat, para, apply} = ui;

  function open(slot, note = "") {
    const item = smithItem(state,slot), p = smithPreview(state, slot);
    if (!p) return;
    const canSocket = !p.locked && !p.enchant.offers && !p.reforge.offer;
    const affordable = cost => state.gold >= cost.gold && state.ordinary >= (cost.parts ?? 0);

    function work(action, value, back = open) {
      const result = apply(workGear(state, slot, action, value));
      back(slot, result.message);
    }
    function pouch(_, message) {
      show("Blacksmith · Rune pouch", item.name, () => {
        stat("Socket", SOCKET_RUNES[item.rune]?.name ?? "Empty");
        stat("Supplies", state.gold + " gold · " + state.ordinary + " scrap");
        if (message) add("p", message, "sheet-note");
        if (canSocket && item.rune) choice("Remove " + SOCKET_RUNES[item.rune].name, () => work("socket", null, pouch));
        for (const [id, def] of Object.entries(SOCKET_RUNES)) {
          const count = state.runes?.[id] ?? 0;
          if (!count) continue;
          if (canSocket && item.rune !== id)
            choice("Fit " + def.name + " (" + count + ") · " + def.description, () => work("socket", id, pouch));
          else stat(def.name + " in pouch", count);
        }
        const ingredients = Object.entries(RUNES).filter(([id]) => state.runes?.[id] > 0);
        for (const [id, rune] of ingredients) {
          const count = state.runes[id], upgraded = SOCKET_RUNES[id + "-2"];
          choice("Preview " + upgraded.name + " · " + count + "/2 loose", () => {
            show("Blacksmith · Rune fusion", upgraded.name, () => {
              stat("Cost", "2 × " + rune.name + " I");
              stat("In your pouch", count);
              add("h3", "Rank I", "pack-group");
              para(rune.description);
              add("h3", "Rank II", "pack-group");
              para(upgraded.description);
              choice("Fuse 2 into " + upgraded.name, () => work("fuse", id, pouch), true, count < 2);
              choice("Back to rune pouch", () => pouch());
            });
          });
        }
        if (!ingredients.length) para("Fuse two matching rank I runes into rank II here. Craft a rune or recover one from unsealed gear.");
        choice("Craft a rune · " + p.rune.gold + " gold + " + p.rune.parts + " scrap", () => {
          show("Rune pouch · Recipes", "Craft a rune", () => {
            for (const [id, def] of Object.entries(RUNES)) {
              choice(def.name + " · " + def.description, () => work("craft", id, pouch), false, !affordable(p.rune));
            }
            choice("Back to rune pouch", () => pouch());
          });
        });
        const fitted = [...state.pack, ...Object.keys(SLOT_LABELS).map(key => state[key])]
          .filter(gear => gear && gear !== item && gear.rune && !gear.locked);
        if (fitted.length) choice("Recover a fitted rune", () => {
          show("Rune pouch", "Recover a rune", () => {
            for (const gear of fitted)
              choice(gear.name + " · " + SOCKET_RUNES[gear.rune].name, () => work("recover-rune", gear.id, pouch));
            choice("Back to rune pouch", () => pouch());
          });
        });
        choice("Back to workshop", () => open(slot));
      });
    }
    function tune() {
      show("Blacksmith · Enchant & finish", item.name, () => {
        stat("Supplies", state.gold + " gold · " + state.ordinary + " scrap");
        choice("Reroll enchantment (+" + p.enchant.current + ") · " + p.enchant.gold + " gold",
          () => work("enchant"), false, !affordable(p.enchant));
        if (item.affixes?.length) choice("Reroll an affix · " + p.reforge.gold + " gold", () => {
          show("Blacksmith · Choose an affix", item.name, () => {
            item.affixes.forEach((affix, i) => choice("Reroll " + affixText(item, affix) + " · " + p.reforge.gold + " gold",
              () => work("reforge", i)));
            choice("Back to workshop", () => open(slot));
          });
        }, false, !affordable(p.reforge));
        if (p.cleanse.available)
          choice("Cleanse · Remove " + formatModifier(item.curse.stat, item.curse.value) + " · " + p.cleanse.gold + " gold",
            () => work("cleanse"), false, !affordable(p.cleanse));
        if (p.rune.available) choice("Imprint Chain Lightning · " + p.rune.gold + " gold + " + p.rune.parts + " scrap",
          () => work("rune"), false, !affordable(p.rune));
        choice("Preview final seal · " + p.seal.gold + " gold", () => {
          show("Blacksmith · Final seal", item.name, () => {
            stat(p.stat === "armor" ? "Armor" : "Damage", p.value + " → " + p.seal.after);
            stat("Socket", SOCKET_RUNES[item.rune]?.name ?? "Empty");
            if (item.cursed) stat("Curse", "Will remain bound");
            para("Sealing permanently locks the gear, its rolls, and its socket.");
            choice("Seal permanently · " + p.seal.gold + " gold", () => work("seal"), true, !affordable(p.seal));
            choice("Back to workshop", () => open(slot));
          });
        });
        choice("Back to workshop", () => open(slot));
      });
    }
    show("Town · Workshop", "The Blacksmith", () => {
      const select = add("select", "", "choice");
      select.setAttribute("aria-label", "Gear to work on");
      const bench = workbenchItem(state);
      if (bench) select.add(new Option("Workbench · " + bench.name,"bench"));
      for (const [id, label] of Object.entries(SLOT_LABELS)) {
        if (state[id]) select.add(new Option(label + " · " + state[id].name, id));
      }
      select.value = slot;
      select.onchange = () => open(select.value);
      stat("Current " + p.stat, p.value);
      stat("Workshop supplies", state.gold + " gold · " + state.ordinary + " scrap");
      if (slot === "bench") {
        const position = equipPlan(state,item).slot;
        const plan = equipPlan(state,item,position);
        if (plan.error) para(plan.error);
        else {
          const comparison = equipmentComparison(state,item,position);
          stat("If equipped · damage",comparison.before.damage + " → " + comparison.after.damage);
          stat("If equipped · armor",comparison.before.armor + " → " + comparison.after.armor);
          const more = add("details","","gear-details");
          const summary = document.createElement("summary");
          summary.textContent = "Full comparison";
          more.append(summary);
          for (const [name,value] of compareGear(state,item,position,comparison)) {
            const line = document.createElement("p");
            line.textContent = name + " · " + value;
            more.append(line);
          }
          const equip = target => {
            const outcome = apply(equipStored(state,item.id,target));
            open(outcome.ok ? target : "bench",outcome.message);
          };
          if (equipmentSlot(item) === "ring") choice("Equip " + item.name, () => {
            show("Workbench","Choose a ring slot",() => {
              for (const target of ["ring1","ring2"]) {
                const diff = equipmentComparison(state,item,target);
                stat(SLOT_LABELS[target],state[target]?.name ?? "Empty");
                for (const [name,value] of compareGear(state,item,target,diff)) stat(name,value);
                choice("Equip on " + SLOT_LABELS[target],() => equip(target));
              }
              choice("Back to workshop",() => open("bench"));
            });
          });
          else choice("Equip " + item.name,() => equip(position));
        }
      }
      if (note) add("p", note, "sheet-note");
      if (p.locked) {
        para("Sealed at the forge. Its final bonus is permanent.");
      } else if (p.enchant.offers) {
        para("Choose an enchantment for " + item.name + ".");
        for (const value of p.enchant.offers)
          choice("Take +" + value + " · " + (p.value - p.enchant.current + value) + " " + p.stat, () => work("choose", value));
        choice("Keep current +" + p.enchant.current, () => work("keep"));
      } else if (p.reforge.offer) {
        const {index, replacement} = p.reforge.offer;
        choice("Replace with " + affixText(item, replacement), () => work("accept-affix"));
        choice("Keep " + affixText(item, item.affixes[index]), () => work("keep-affix"));
      } else {
        choice("Temper · " + p.value + " → " + p.temper.after + " " + p.stat + " · " + p.temper.gold + " gold",
          () => work("temper"), true, !affordable(p.temper));
        choice("Enchant & finish", tune);

      }
      choice("Rune pouch · " + (SOCKET_RUNES[item.rune]?.name ?? "Empty socket"), () => pouch());
      if (state.pack.length) choice("Salvage marked gear · " + previewSalvage(state).items.length,
        () => salvageSheet(state,ui,note => open(slot,note)));
      if (state.pack.length) choice(bench ? "Change workbench item" : "Choose a workbench item",() => {
        show("Blacksmith","Workbench item",() => {
          for (const candidate of state.pack) choice(candidate.name,() => {
            apply(setWorkbench(state,candidate.id));
            open("bench");
          });
          if (bench) choice("Clear workbench",() => { apply(setWorkbench(state,null)); open("weapon"); });
          choice("Back to workshop",() => open(slot));
        });
      });
      function sell(reserve) {
        const result = apply(sellOrdinary(state, reserve));
        open(slot, result.message);
      }
      if (!p.locked && state.ordinary > p.rune.parts)
        choice("Sell surplus · keep " + p.rune.parts + " scrap for a rune", () => sell(p.rune.parts));
      if (state.ordinary)
        choice("Sell " + state.ordinary + " scrap · gain " + state.ordinary * 6 + " gold", () => sell(0));
    }, "F");
  }
  open(initialSlot);
}
