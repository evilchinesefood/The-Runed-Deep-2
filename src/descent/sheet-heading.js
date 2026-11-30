import { drawLandmark } from "./landmarks.js";
import "./sheets.css";

const portraits = new Map();

export function setSheetService(sheet, service) {
  sheet.dataset.service = service ?? "";
  const current = sheet.querySelector(".sheet-storefront");
  if (current && current.dataset.service === service) return;
  current?.remove();
  if (!service) return;
  let canvas = portraits.get(service);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "sheet-storefront";
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.service = service;
    const market = ["A", "O", "R"].includes(service);
    canvas.width = market ? 104 : 168;
    canvas.height = service === "O" ? 76 : market ? 100 : 120;
    drawLandmark(canvas.getContext("2d"), service, canvas.width / 2, canvas.height - 7);
    portraits.set(service, canvas);
  }
  sheet.querySelector(".sheet-top").prepend(canvas);
}
