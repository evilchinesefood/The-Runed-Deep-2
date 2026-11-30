import { effectiveMineFloor } from "./endless.js";
import { GEAR_CATALOG, mineGearLevel, rollGear, topWeaponBase } from "./gear-catalog.js";
import { roll } from "./random.js";
import { townDoors } from "./town-layout.js";

const categories = ["weapon", "armor", "accessory"];
const categoryFor = slot => slot === "weapon" ? "weapon" :
  ["neck", "ring", "backpack"].includes(slot) ? "accessory" : "armor";

const itemLevel = ({floor, difficulty}) => mineGearLevel(floor, difficulty);
const isStronger = (next, best) => itemLevel(next) > itemLevel(best) ||
  (itemLevel(next) === itemLevel(best) && next.floor > best.floor);

function previousClears(state) {
  // Legacy saves recorded deepest *arrival*, including starts in unlocked sections.
  // Only credit floors where the saved enemy roster actually proves a clear.
  let best = {floor:1, difficulty:"normal"};
  const campaign = state.rift?.checkpoint ?? state.endless?.checkpoint ?? state;
  const collect = (mineState, endless) => {
    const floors = {...mineState.descent?.visited, [mineState.floor]:mineState.mine};
    for (const [number, mine] of Object.entries(floors)) {
      if (mine?.enemies?.length !== 0) continue;
      const difficulty = mineState.descent?.regionDifficulties?.[mine.style] ?? mineState.descent?.difficulty ?? "normal";
      const clear = {floor:effectiveMineFloor({floor:Number(number), endless}), difficulty};
      if (isStronger(clear, best)) best = clear;
    }
  };
  collect(campaign);
  if (state.endless) collect(state, state.endless);
  return best;
}

function rollStock(profile, id, category, rng) {
  const slots = [...new Set(Object.values(GEAR_CATALOG)
    .filter(family => family.minFloor <= profile.floor && categoryFor(family.slot) === category)
    .map(family => family.slot))];
  return rollGear({floor:profile.floor, descent:{difficulty:profile.difficulty}}, id,
    slots[roll(rng, slots.length)], count => roll(rng, count));
}

function stockPrice(item) {
  const premium = {common:0, enchanted:5, rare:14, set:28, unique:36}[item.rarity];
  const bestBase = item.slot === "weapon" && item.base === topWeaponBase(item.level);
  return 15 + 2 * item.level + premium + (bestBase ? 24 : 0);
}

function newRack(state, profile, serial) {
  // Browsing and shopping never consume combat or dungeon-generation randomness.
  const rng = {rng:(state.rng ^ Math.imul(serial, 2654435761)) >>> 0};
  const offers = categories.map(category => {
    const item = rollStock(profile, "outfit-" + serial + "-" + category, category, rng);
    return {item, price:stockPrice(item), sold:false};
  });
  return {...profile, serial, offers, mysterySeed:rng.rng, mysterySold:false,
    mysteryPrice:12 + itemLevel(profile)};
}

export function outfitterRack(state) {
  return state.outfitter ??= newRack(state, previousClears(state), 1);
}

export function refreshOutfitter(state, cleared = false) {
  const rack = outfitterRack(state);
  let profile = {floor:rack.floor, difficulty:rack.difficulty};
  if (cleared) {
    const next = {floor:effectiveMineFloor(state), difficulty:state.descent?.difficulty ?? "normal"};
    if (isStronger(next, profile)) profile = next;
  }
  state.outfitter = newRack(state, profile, rack.serial + 1);
}

function atCounter(state) {
  return state.area === "town" && state.hero.x === townDoors.O.x && state.hero.y === townDoors.O.y;
}

const fail = message => ({ok:false, message, events:[], stop:true});

function purchase(state, item, price) {
  state.gold -= price;
  state.pack.push(item);
  return {ok:true, message:item.name + " added to your pack.", events:[], stop:true, item};
}

export function buyOutfitterItem(state, id) {
  if (!atCounter(state)) return fail("Visit the Outfitter.");
  const offer = outfitterRack(state).offers.find(entry => entry.item.id === id);
  if (!offer || offer.sold) return fail("This item is no longer for sale.");
  if (state.gold < offer.price) return fail("You need more gold.");
  offer.sold = true;
  return purchase(state, structuredClone(offer.item), offer.price);
}

export function buyMysteryItem(state, category, serial) {
  if (!atCounter(state)) return fail("Visit the Outfitter.");
  const rack = outfitterRack(state);
  if (rack.serial !== serial || rack.mysterySold) return fail("This mystery roll is no longer for sale.");
  if (!categories.includes(category)) return fail("Choose a weapon, armor, or accessory.");
  if (state.gold < rack.mysteryPrice) return fail("You need more gold.");
  const item = rollStock(rack, "outfit-" + serial + "-mystery", category, {rng:rack.mysterySeed});
  rack.mysterySold = true;
  return purchase(state, item, rack.mysteryPrice);
}
