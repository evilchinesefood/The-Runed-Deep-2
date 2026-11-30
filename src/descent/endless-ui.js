import { endlessItemLevel, endlessProgress, ENDLESS_FLOORS } from "./endless.js";
import { enterEndless, leaveEndless } from "./game.js";

export function openEndless(state, {show,add,para,stat,choice,apply,close,back}, depth = endlessProgress(state).selected) {
  const {unlocked} = endlessProgress(state);
  show("Mine entrance","Endless Descent",() => {
    para("Defeat the Depth Warden on floor " + ENDLESS_FLOORS + " and take the stairs to unlock the next depth.");
    const row = add("div","","town-depth-selector");
    const label = document.createElement("label");
    label.htmlFor = "endless-depth";
    label.textContent = unlocked === 1 ? "Depth" : "Depth · 1–" + unlocked;
    const input = document.createElement("input");
    input.id = label.htmlFor;
    input.type = "number";
    input.inputMode = "numeric";
    input.min = 1;
    input.max = unlocked;
    input.step = 1;
    input.value = depth;
    function stepper(delta,label) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = delta > 0 ? "+" : "−";
      button.setAttribute("aria-label",label);
      button.onclick = () => {
        const value = Number.isSafeInteger(input.valueAsNumber) ? input.valueAsNumber : depth;
        input.value = Math.max(1,Math.min(unlocked,value + delta));
        refresh();
      };
      return button;
    }
    const lower = stepper(-1,"Previous depth"), higher = stepper(1,"Next depth");
    if (unlocked === 1) {
      row.classList.add("single-depth");
      input.readOnly = true;
      row.append(label,input);
    } else {
      row.append(label,lower,input,higher);
    }
    const preview = add("p","");
    const enter = choice("Enter depth " + depth,() => {
      const result = enterEndless(state,input.valueAsNumber);
      if (result.ok) close();
      apply(result);
    },true);
    function refresh() {
      const value = input.valueAsNumber;
      lower.disabled = value <= 1;
      higher.disabled = value >= unlocked;
      if (highest) highest.hidden = value >= unlocked - 1;
      enter.disabled = !Number.isSafeInteger(value) || value < 1 || value > unlocked;
      enter.textContent = enter.disabled ? "Choose an unlocked depth" : "Enter depth " + value;
      preview.textContent = enter.disabled ? "Choose a depth from 1 to " + unlocked + "." :
        "Gear levels " + endlessItemLevel(value,1) + "–" + endlessItemLevel(value,ENDLESS_FLOORS) + " · Enemy life and damage rise with depth.";
    }
    input.oninput = refresh;
    const highest = unlocked >= 3 ? choice("Select depth " + unlocked,() => { input.value = unlocked; refresh(); }) : null;
    highest?.classList.add("town-depth-jump");
    refresh();
    choice("Back to mine entrance",back);
  });
}

export function confirmEndlessRetreat(state,{show,para,choice,close,apply}) {
  show("Endless Descent","Leave depth " + state.endless.depth + "?",() => {
    para("Keep your haul and return to town. The next depth unlocks at the final stairs.");
    choice("Stay here",close,true);
    choice("Leave for town",() => { close(); apply(leaveEndless(state)); });
  });
}
