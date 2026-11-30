import {box,shape,stroke} from "./pixels.js";

export function drawKilnRegent(c,intent,swing,flash,recovering) {
  const ink = color => flash || color;
  const dark=ink("#24202b"),iron=ink("#514d60"),rim=ink("#b2a0a0"),copper=ink("#ac613e");
  const heat=ink(intent || recovering ? "#ffe095" : "#f99550");
  // Chimneys and a closed grate identify the Regent even beside the forge elites.
  for (const x of [4,22]) {
    box(c,x,4,5,13,dark); box(c,x+1,5,3,10,iron);
    box(c,x-1,4,7,3,copper); box(c,x,4,5,1,rim);
    if (intent) {
      shape(c,[[x,4],[x+2,0],[x+3,2],[x+5,0],[x+4,4]],heat);
    }
  }
  shape(c,[[4,12],[10,9],[20,9],[27,13],[30,23],[25,27],[23,30],
    [17,30],[16,26],[13,30],[6,30],[6,27],[1,24]],dark);
  shape(c,[[5,14],[11,11],[20,11],[26,14],[28,22],[22,24],[8,25],[3,22]],iron);
  stroke(c,6,14,11,12,rim,2); stroke(c,22,13,25,15,copper,2);
  shape(c,[[9,9],[10,5],[13,7],[16,3],[19,7],[22,5],[21,10],[18,13],[12,13]],dark);
  stroke(c,10,8,15,9,copper,2); stroke(c,15,9,21,7,copper,2);
  box(c,12,10,7,2,heat);
  shape(c,[[8,18],[11,14],[20,14],[24,18],[23,23],[9,23]],dark);
  shape(c,[[10,18],[13,15],[18,15],[22,18],[21,22],[10,22]],ink("#c64e34"));
  box(c,13,18,6,3,heat);
  if (recovering) {
    box(c,6,18,4,6,copper); box(c,22,18,4,6,copper);
  } else {
    for (const x of [11,15,19]) box(c,x,15,2,9,iron);
    box(c,9,22,14,2,copper);
  }
  const lifted = intent?.attack === "cross-draft";
  const hand = lifted ? 11 : 20+swing;
  box(c,24,hand,6,5,dark); box(c,24,hand,5,3,iron); box(c,26,hand,3,1,rim);
}

export function drawBriarMatron(c,intent,swing,flash,recovering) {
  const ink=color=>flash || color;
  const dark=ink("#232a29"),bark=ink("#775945"),grain=ink("#b59363"),moss=ink("#80975d");
  const sap=ink(intent ? "#fff3a3" : "#ebbd65");
  // The crown forks high during a windup and hangs almost level in recovery.
  const tip = recovering ? 12 : intent ? 1 : 5;
  for (const direction of [-1,1]) {
    const x=n=>15+n*direction;
    for (const [width,color] of [[4,dark],[2,bark]]) {
      stroke(c,x(3),13,x(9),8,color,width); stroke(c,x(9),8,x(12),tip,color,width);
      stroke(c,x(8),9,x(7),tip-1,color,width);
    }
    box(c,x(13),tip,2,2,moss); box(c,x(7),tip-1,2,2,grain);
  }
  shape(c,[[11,11],[18,10],[21,15],[20,20],[24,28],[29,30],[23,30],[18,26],
    [17,29],[15,31],[14,25],[10,28],[3,30],[6,26],[9,21],[8,15]],dark);
  shape(c,[[11,13],[17,12],[19,16],[17,21],[22,27],[17,24],[14,20],[12,24],[8,26],[11,20]],bark);
  stroke(c,13,15,15,19,grain,2); stroke(c,14,21,11,26,grain);
  box(c,12,12,2,2,sap); box(c,17,12,2,2,sap);
  shape(c,[[13,17],[16,16],[19,19],[16,23],[13,21]],dark);
  shape(c,[[14,18],[16,17],[18,19],[16,21],[14,20]],sap);
  const armY = recovering ? 25 : intent?.attack === "thorn-fold" ? 11 : intent ? 16 : 21-swing;
  for (const sign of [-1,1]) {
    const x=n=>15+n*sign;
    stroke(c,x(5),17,x(10),armY+2,dark,3); stroke(c,x(10),armY+2,x(14),armY-2,dark,2);
    stroke(c,x(5),17,x(10),armY+2,bark,2); stroke(c,x(10),armY+2,x(14),armY-2,grain);
    box(c,x(12),armY,2,2,moss);
  }
}
