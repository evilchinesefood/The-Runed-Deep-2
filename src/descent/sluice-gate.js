import { box, stroke } from "./pixels.js";

// Three iron sluice doors share a lintel. The light water leaking beneath
// each blade shows the direction of flow before the first flood warning.
export function drawSluiceGate(ctx, x, y) {
  const rect = (dx,dy,w,h,color) => box(ctx,x+dx,y+dy,w,h,color);
  const line = (x1,y1,x2,y2,color,width) => stroke(ctx,x+x1,y+y1,x+x2,y+y2,color,width);
  const iron = "#35484a", patina = "#69817b", dark = "#162c31";
  rect(6,19,84,39,dark);
  for (const left of [11,37,63]) {
    rect(left,22,21,31,"#534c39");
    for (const top of [23,30,37,44]) {
      rect(left,top,21,5,"#78684d");
      rect(left,top,20,1,"#a58f65");
    }
    line(left+2,24,left+17,46,iron,3);
    rect(left,50,21,3,patina);
    rect(left+1,54,19,2,"#49918e");
    rect(left+4,56,5,5,"#68aaa2");
    rect(left+10,55,3,4,"#b4d4c7");
    rect(left+8,9,4,15,iron);
    rect(left+9,10,1,13,"#b4a77a");
  }
  for (const post of [6,32,58,84]) {
    rect(post,17,5,42,iron);
    rect(post,19,2,36,patina);
    rect(post-2,56,9,4,dark);
  }
  rect(3,15,90,5,iron);
  rect(3,15,90,2,patina);
  rect(11,10,71,3,"#8e7958");
  const wheelX=x+47, wheelY=y+11;
  ctx.strokeStyle="#c0a677";
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(wheelX,wheelY,8,0,Math.PI*2);
  ctx.stroke();
  line(41,5,53,17,"#b79c6c",2);
  line(41,17,53,5,"#b79c6c",2);
  rect(45,9,4,4,"#ead2a1");
}
