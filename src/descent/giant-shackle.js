import {box, shape, stroke} from "./pixels.js";

// Four curled fingers dwarf the hero; a single hot rivet still holds the cuff.
export function drawGiantShackle(c,x,y) {
  c.save();
  c.translate(x,y);
  const black="#24232e", iron="#4d5360", rim="#b2b5a6", palm="#6c685e", light="#999380";
  const rect=(x,y,w,h,color)=>box(c,x,y,w,h,color);
  const line=(a,b,d,e,col,w)=>stroke(c,a,b,d,e,col,w);
  shape(c,[[24,0],[55,0],[56,14],[65,27],[62,40],[50,50],[27,48],[21,37],[23,23]],black);
  shape(c,[[27,0],[51,0],[53,16],[61,28],[56,39],[45,46],[30,44],[25,35],[28,21]],palm);
  for (const [a,b,end] of [[22,34,49],[31,38,56],[41,39,58],[51,36,53]]) {
    shape(c,[[a,b],[a+7,b-3],[a+11,b+1],[a+9,end-2],[a+5,end+2],[a,end]],black);
    shape(c,[[a+1,b+1],[a+6,b-1],[a+8,b+2],[a+6,end-2],[a+2,end-1]],light);
    line(a+2,b+5,a+6,b+3,palm,2);
    rect(a+2,end-5,4,3,"#c1b699");
  }
  shape(c,[[50,26],[60,23],[71,33],[68,40],[62,43],[52,37]],black);
  shape(c,[[53,27],[59,26],[67,34],[64,39],[59,37]],light);
  shape(c,[[20,14],[51,7],[58,19],[24,27]],black);
  shape(c,[[22,15],[51,10],[54,17],[25,23]],iron);
  line(23,15,51,9,rim,2); rect(47,13,4,4,"#ec9765");
  for (const [a,b] of [[3,7],[11,11],[18,15],[58,11],[67,8],[76,5],[85,2]]) {
    shape(c,[[a-3,b],[a+1,b-3],[a+6,b-2],[a+8,b+2],[a+3,b+5],[a-2,b+4]],black);
    line(a-1,b,a+4,b-2,rim,2); line(a+1,b+3,a+6,b+1,iron,2);
  }
  c.restore();
}
