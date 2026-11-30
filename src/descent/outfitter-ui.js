import { buyMysteryItem, buyOutfitterItem, outfitterRack } from "./outfitter.js";
import { mineTier } from "./mine-difficulty.js";
import { equipPosition } from "./gear.js";
import { itemFace } from "./pack-item-ui.js";

export function showOutfitter(state, ui) {
  const { show, add, para, choice, apply, compareItem, itemInfo, inspectStored } = ui;
  const balance = () => state.gold + " gold in purse";

  function purchased(result, position) {
    apply(result);
    if (!result.ok) return rackView(result.message);
    inspectStored(result.item, equipPosition(state, result.item, position), {
      label: "Back to Outfitter", open: rackView,
    });
  }

  function inspect(offer, position = equipPosition(state, offer.item)) {
    const { item, price } = offer;
    show("Outfitter · Compare", item.name, () => {
      itemFace(add("div", "", "pack-inspect-face"), item, null, balance());
      compareItem(item, position, slot => inspect(offer, slot));
      choice("Buy for " + price + " gold", () => purchased(buyOutfitterItem(state, item.id), position),
        true, state.gold < price);
      if (state.gold < price) para("Need " + (price - state.gold) + " more gold.");
      choice("Back to rack", rackView);
      itemInfo(item);
    }, "O");
  }

  function mystery(rack) {
    show("Outfitter · Mystery roll", "Choose your gear", () => {
      para("One purchase from this rack. Choose a category to spend " + rack.mysteryPrice +
        " gold and reveal the item. " + balance() + ".");
      for (const category of ["weapon", "armor", "accessory"]) {
        const label = category[0].toUpperCase() + category.slice(1);
        choice(label + " · " + rack.mysteryPrice + " gold",
          () => purchased(buyMysteryItem(state, category, rack.serial)), false, state.gold < rack.mysteryPrice);
      }
      choice("Back to rack", rackView);
    }, "O");
  }

  function rackView(message) {
    const rack = outfitterRack(state);
    show("Town · " + balance(), "Outfitter", () => {
      if (typeof message === "string") para(message);
      add("p", "Stock · Floor " + rack.floor + " · " + mineTier(rack.difficulty).label, "sheet-note");
      for (const offer of rack.offers) {
        const button = choice("", () => inspect(offer), false, offer.sold);
        itemFace(button, offer.item, offer.item.name);
        const price = document.createElement("span");
        price.className = "rack-price";
        price.textContent = offer.sold ? "Sold" : offer.price + " gold";
        button.classList.add("rack-offer");
        button.append(price);
      }
      choice(rack.mysterySold ? "Mystery roll · Sold" : "Mystery roll · " + rack.mysteryPrice + " gold",
        () => mystery(rack), false, rack.mysterySold);
    }, "O");
  }

  rackView();
}
