import { isEffectWatched, itemEffectIds, setEffectWatch, watchLabel } from "./gear-watch.js";

export function eyeIcon() {
  const eye = document.createElement("span");
  eye.textContent = "👁︎ ";
  eye.setAttribute("aria-hidden","true");
  eye.className = "watch-eye";
  return eye;
}

export function watchItemControls(state,item,add,apply) {
  const ids = itemEffectIds(item);
  if (!ids.length) return;
  const panel = add("details","","gear-details");
  const summary = document.createElement("summary");
  panel.append(summary);
  function refresh() {
    const count = ids.filter(id => isEffectWatched(state,id)).length;
    summary.textContent = count ? "Watched effects · " + count : "Watch an effect";
    summary.prepend(eyeIcon());
  }
  for (const id of ids) {
    const button = document.createElement("button");
    button.className = "choice";
    function label() {
      const watched = isEffectWatched(state,id);
      button.textContent = (watched ? "Watching " : "Watch ") + watchLabel(id);
      button.prepend(eyeIcon());
      button.setAttribute("aria-pressed",String(watched));
    }
    label();
    button.onclick = () => {
      apply(setEffectWatch(state,id,!isEffectWatched(state,id)));
      label();
      refresh();
    };
    panel.append(button);
  }
  refresh();
}
