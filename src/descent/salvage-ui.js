import { SOCKET_RUNES } from "./loot-rules.js";
import { markSalvage, previewSalvage, salvageEligible, salvageMarked } from "./marked-salvage.js";

export function salvageSheet(state,{show,choice,apply,stat,para},back) {
  show("Blacksmith","Salvage marked gear",() => {
    const preview = previewSalvage(state);
    if (preview.items.length) {
      for (const item of preview.items)
        stat(item.name,item.rune ? "Recover " + (SOCKET_RUNES[item.rune]?.name ?? item.rune) : "2 scrap");
      stat("Total scrap","+" + preview.scrap);
      for (const [rune,count] of Object.entries(preview.runes))
        stat("Return to pouch",count + " × " + (SOCKET_RUNES[rune]?.name ?? rune));
      choice("Salvage " + preview.items.length + (preview.items.length === 1 ? " item" : " items") + " · " + preview.scrap + " scrap",() => {
        const outcome = apply(salvageMarked(state,preview));
        back(outcome.message);
      },true);
    } else para("Mark carried gear to preview the scrap and recovered runes.");
    if (state.pack.some(item => salvageEligible(state,item))) choice("Choose gear",edit);
    choice("Back to workshop",() => back());
  });
  function edit() {
    show("Blacksmith","Choose gear to salvage",() => {
      const review = choice("Review marked gear",() => salvageSheet(state,{show,choice,apply,stat,para},back),true);
      function count() { review.textContent = "Review marked gear · " + previewSalvage(state).items.length; }
      for (const item of state.pack.filter(item => salvageEligible(state,item))) {
        const button = choice("",() => {
          apply(markSalvage(state,item.id,!item.salvageMarked));
          refresh();
          count();
        });
        function refresh() {
          button.textContent = (item.salvageMarked ? "✓ " : "") + item.name;
          button.setAttribute("aria-pressed",String(Boolean(item.salvageMarked)));
        }
        refresh();
      }
      count();
    });
  }
}
