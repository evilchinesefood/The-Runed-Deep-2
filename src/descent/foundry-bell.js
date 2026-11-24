import { box, shape, stroke } from "./pixels.js";

// A cracked bronze bell in its iron headstock. Draw into a three-tile wall
// mount; the clapper and both feet stay above the walkable lip of the room.
export function drawFoundryBell(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const rect = (x,y,w,h,color) => box(ctx,x,y,w,h,color);
  const line = (x,y,ex,ey,color,w) => stroke(ctx,x,y,ex,ey,color,w);
  const metal = "#343c3e", edge = "#68716c", dark = "#262629";
  for (const post of [12,77]) {
    rect(post,9,7,52,dark);
    rect(post+1,10,3,48,metal);
    rect(post+1,13,1,42,edge);
    rect(post-3,56,13,5,metal);
  }
  line(17,29,33,11,metal,4);
  line(77,29,61,11,metal,4);
  rect(8,6,79,8,dark);
  rect(9,7,77,2,edge);
  rect(9,10,76,2,metal);
  for (const bolt of [13,26,64,79]) rect(bolt,9,2,2,"#b19970");
  rect(41,12,13,6,metal);
  rect(45,16,5,5,"#a59068");
  const body = [[43,18],[52,18],[57,22],[59,31],[62,38],[68,43],[68,47],
    [65,49],[31,49],[27,47],[27,43],[33,38],[36,30],[38,22]];
  shape(ctx,body,"#382f2b");
  shape(ctx,[[43,20],[51,20],[55,23],[57,33],[61,40],[65,43],[30,43],[36,38],[39,25]],"#956c44");
  shape(ctx,[[43,21],[47,20],[44,25],[43,34],[40,40],[33,42],[38,35]],"#c49a62");
  shape(ctx,[[51,20],[55,23],[58,34],[63,41],[51,41],[53,34]],"#77593e");
  rect(29,43,37,2,"#d4aa6e");
  rect(30,46,35,2,"#80654a");
  line(51,34,48,39,dark);
  line(48,39,51,40,dark);
  line(51,40,47,47,dark);
  rect(45,49,5,4,"#695a48");
  rect(43,52,9,4,dark);
  rect(44,52,5,2,"#a58a61");
  ctx.restore();
}
