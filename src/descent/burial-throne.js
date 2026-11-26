import { box, shape, stroke } from "./pixels.js";

// A crown of iron spikes projects above a basalt chair. The two steps and
// carved arms stay entirely on the wall side of the arena's north lip.
export function drawBurialThrone(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const rect = (px,py,w,h,color) => box(ctx,px,py,w,h,color);
  const line = (ax,ay,bx,by,color,width) => stroke(ctx,ax,ay,bx,by,color,width);
  const black = "#22272b", shadow = "#3a4242", stone = "#5c6660", cut = "#9a9d81";
  const iron = "#46494a", rim = "#969079", gold = "#c9ab70";
  shape(ctx, [[18,53],[27,47],[68,47],[79,54],[79,60],[17,60]],shadow);
  rect(18,55,60,3,stone);
  rect(15,59,66,4,black);
  rect(15,59,66,1,cut);
  shape(ctx, [[29,47],[27,22],[35,12],[47,7],[60,12],[67,22],[65,47]],black);
  shape(ctx, [[32,43],[31,23],[37,15],[47,11],[58,15],[63,23],[61,43]],stone);
  shape(ctx, [[36,41],[35,24],[40,18],[47,15],[56,19],[59,25],[58,41]],shadow);
  for (const [px,py] of [[31,9],[39,5],[47,1],[55,5],[63,9]]) {
    shape(ctx, [[px-3,py],[px,py+1],[px+3,py],[px+2,py+10],[px,py+15],[px-2,py+10]],iron);
    line(px-2,py+1,px,py+9,rim);
  }
  line(33,21,47,16,rim,2);
  line(47,16,61,21,iron,2);
  line(47,23,47,36,gold,2);
  line(47,24,42,28,gold);
  line(47,27,52,23,gold);
  rect(31,42,32,8,black);
  shape(ctx, [[34,39],[58,39],[63,44],[31,44]],cut);
  rect(32,45,30,3,stone);
  for (const arm of [25,62]) {
    rect(arm,36,9,17,black);
    rect(arm+1,37,6,14,stone);
    rect(arm-1,34,10,4,iron);
    rect(arm-1,34,10,1,rim);
    rect(arm+2,37,2,2,gold);
  }
  rect(24,52,47,2,cut);
  ctx.restore();
}
