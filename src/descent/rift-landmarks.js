import { box, shape, stroke } from "./pixels.js";

// The brick kiln has a crown of flues and low glowing arches over the lanes.
export function drawCrownKiln(c, x, y) {
  c.save();
  c.translate(x, y);
  const soot = "#262128", brick = "#773c38", glaze = "#b26649", metal = "#4b4549";
  for (const [left, top] of [[15,13],[33,7],[54,5],[73,12]]) {
    box(c,left,top,9,27,soot);
    box(c,left+2,top+2,5,23,brick);
    box(c,left+2,top+4,2,18,glaze);
    box(c,left-1,top,11,3,metal);
    box(c,left+1,top,6,1,"#dd9a64");
  }
  shape(c,[[5,45],[9,35],[22,29],[28,22],[39,19],[54,19],[67,24],[73,29],[87,34],[91,44],[90,57],[5,57]],soot);
  shape(c,[[9,43],[14,36],[24,32],[30,25],[40,22],[54,22],[65,26],[70,32],[83,36],[87,43],[87,53],[9,53]],brick);
  for (const [top,left,right] of [[25,35,59],[29,29,65],[33,21,73],[37,15,80],[41,12,85]]) {
    box(c,left,top,right-left,1,glaze);
    for (let seam=left+4;seam<right;seam+=11) box(c,seam,top+1,1,3,soot);
  }
  for (const left of [15,39,63]) {
    shape(c,[[left,53],[left,43],[left+4,39],[left+11,38],[left+16,43],[left+16,53]],soot);
    shape(c,[[left+2,51],[left+3,45],[left+6,43],[left+11,42],[left+14,46],[left+14,51]],"#c55838");
    shape(c,[[left+3,51],[left+6,46],[left+8,48],[left+10,43],[left+13,51]],"#ffbe65");
    box(c,left+5,50,7,2,"#ffe2a3");
  }
  box(c,5,55,86,5,metal);
  box(c,7,55,82,1,"#b48e78");
  box(c,3,60,90,2,soot);
  c.restore();
}

// A living arch grows around a split amber seed. Leave the floor beneath clear.
export function drawThornCrown(c, x, y) {
  c.save();
  c.translate(x, y);
  const bark = "#402e30", ridge = "#835b47", sap = "#d09456", moss = "#728071";
  const boughs = [
    [[9,57],[18,45],[21,30],[32,18],[40,16]],
    [[24,59],[31,45],[29,34],[35,27]],
    [[82,59],[73,46],[71,32],[64,23],[52,15]],
    [[65,61],[60,48],[65,39],[62,30]],
    [[19,38],[12,30],[9,21]], [[27,23],[23,15],[25,9]],
    [[71,35],[82,25],[85,15]], [[61,21],[66,14],[65,6]],
  ];
  for (const points of boughs) {
    for (let i=1;i<points.length;i++) {
      const [a,b]=points[i-1], [d,e]=points[i];
      const width = 11-2*i;
      stroke(c,a,b,d,e,bark,width);
      stroke(c,a-1,b-1,d-1,e-1,ridge,Math.max(1,width-4));
      stroke(c,a-2,b-2,d-2,e-2,i%2 ? moss : sap,1);
    }
  }
  for (const [a,b,dir] of [[16,42,-1],[23,26,1],[34,18,1],[62,24,-1],[76,43,1],[82,24,1]]) {
    shape(c,[[a-2,b],[a+dir*6,b-8],[a+2,b+3]],ridge);
    box(c,a+dir*6,b-8,2,2,sap);
  }
  shape(c,[[39,31],[46,21],[53,23],[58,34],[53,47],[45,50],[39,43]],bark);
  shape(c,[[41,32],[47,24],[52,25],[55,34],[51,44],[46,47],[42,42]],"#b97743");
  shape(c,[[42,33],[47,25],[49,28],[46,35],[46,43],[42,40]],"#f0bd74");
  stroke(c,51,27,48,35,bark,2);
  stroke(c,48,35,51,39,bark);
  box(c,43,33,2,3,"#ffe1a0");
  c.restore();
}
