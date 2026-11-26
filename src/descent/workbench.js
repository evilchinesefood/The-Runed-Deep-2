// The project stays in the hero's pack, so the smith edits the same item and
// rune that will later be equipped. Old campaigns start with an empty bench.
export function workbenchItem(state) {
  return state.hero?.workbenchId ? state.pack.find(item => item.id === state.hero.workbenchId) : null;
}

export function setWorkbench(state,id) {
  const item = id == null ? null : state.pack.find(candidate => candidate.id === id);
  if (id != null && !item) return {ok:false,events:[],message:"Choose an item in your pack."};
  if (item) {
    state.hero.workbenchId = item.id;
    delete item.salvageMarked;
  } else delete state.hero.workbenchId;
  return {ok:true,events:[],message:item ? item.name + " set aside for the workbench." : "Workbench cleared."};
}
