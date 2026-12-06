// All artwork is in the same 32-pixel world coordinates as the figures.
function crystal(ctx, x, y, radius, height) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x - radius, y);
  ctx.closePath();
  ctx.fillStyle = "#63cbdf";
  ctx.fill();
  ctx.fillStyle = "#e3ffff";
  ctx.fillRect(x - 1, y - height + 1, 1, height);
}

export function drawFrost(ctx, x, y) {
  crystal(ctx, x * 32 + 9, y * 32 + 20, 2, 4);
  crystal(ctx, x * 32 + 23, y * 32 + 15, 2, 3);
}

function drawArc(ctx, hit, fromShard) {
  const x = hit.fromX * 32 + 16, y = hit.fromY * 32 + 16;
  const dx = (hit.x - hit.fromX) * 32, dy = (hit.y - hit.fromY) * 32;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length * 4, ny = dx / length * 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx * 0.34 + nx, y + dy * 0.34 + ny);
  ctx.lineTo(x + dx * 0.58 - nx, y + dy * 0.58 - ny);
  ctx.lineTo(x + dx, y + dy);
  ctx.strokeStyle = fromShard ? "#6ba6e5" : "#80b7cd";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = fromShard ? "#fff1ae" : "#e6fbff";
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawAshEmber(ctx,tile,time) {
  const x=tile.x*32+16,y=tile.y*32+19;
  ctx.save();
  ctx.fillStyle="#512a28";ctx.fillRect(x-7,y-3,14,6);
  for(const [dx,dy] of [[-5,0],[0,-2],[4,1]]) {
    ctx.fillStyle="#df6535";ctx.fillRect(x+dx,y+dy-2,4,4);
    ctx.fillStyle="#ffe084";ctx.fillRect(x+dx+1,y+dy-2-Math.floor(time/250)%2,2,3);
  }
  ctx.restore();
}

export function drawBurning(ctx,x,y,remaining,time) {
  x = Math.round(x*32); y = Math.round(y*32);
  ctx.save();
  ctx.fillStyle="#311b19"; ctx.fillRect(x+1,y+16,13,12);
  ctx.fillStyle="#fb712d";
  ctx.beginPath();
  ctx.moveTo(x+2,y+25);ctx.lineTo(x+3,y+20);ctx.lineTo(x+5,y+21);
  ctx.lineTo(x+6,y+16+(Math.floor(time/220)%2));ctx.lineTo(x+9,y+22);
  ctx.lineTo(x+7,y+26);ctx.closePath();ctx.fill();
  ctx.fillStyle="#ffe69c";ctx.fillRect(x+5,y+22,2,3);
  // Each ember beside the flame is one remaining damage tick.
  for(let i=0;i<remaining;i++) ctx.fillRect(x+10,y+24-i*4,2,2);
  ctx.restore();
}

export function drawLootEffects(ctx, frames, time) {
  ctx.save();
  for (const event of frames) {
    const age = time - event.start;
    if (event.type === "hook" && age >= 0 && age < 280) {
      const reach = Math.min(1, age / 80, (280 - age) / 140);
      const x = event.fromX * 32 + 16, y = event.fromY * 32 + 16;
      const endX = x + reach * (event.x - event.fromX) * 32;
      const endY = y + reach * (event.y - event.fromY) * 32;
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(endX,endY);
      ctx.strokeStyle = "#282532"; ctx.lineWidth = 4; ctx.stroke();
      ctx.setLineDash([3,2]); ctx.strokeStyle = "#ead3a0"; ctx.lineWidth = 2; ctx.stroke();
      ctx.setLineDash([]); ctx.beginPath(); ctx.arc(endX,endY,3,0.3,5.6);
      ctx.strokeStyle = "#eef1de"; ctx.stroke(); ctx.restore();
    }
    if (event.type==="ash-ember" && age>=0 && age<220) {
      ctx.globalAlpha=1-age/220; drawAshEmber(ctx,event,time);
    }
    if (event.type==="hit" && event.kind==="thorn-pierce" && age>=0 && age<320) {
      const t=age/320, dx=(event.x-event.fromX)*32, dy=(event.y-event.fromY)*32;
      const x=event.fromX*32+16+dx*t,y=event.fromY*32+16+dy*t;
      ctx.globalAlpha=1-t;ctx.beginPath();ctx.moveTo(x-dx*.2,y-dy*.2);ctx.lineTo(x,y);
      ctx.strokeStyle="#ffdc97";ctx.lineWidth=4;ctx.stroke();
    }
    if (event.type === "barbed-guard" && age >= 0 && age < 320) {
      const t=age/320, x=event.fromX*32+16, y=event.fromY*32+18;
      ctx.globalAlpha=1-t;
      ctx.strokeStyle="#e6da99";ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x-8,y-8);ctx.lineTo(x+8,y-8);ctx.lineTo(x+6,y+1);
      ctx.lineTo(x,y+8);ctx.lineTo(x-6,y+1);ctx.closePath();ctx.stroke();
    }
    if (event.type === "thornwake" && age >= 0 && age < 425) {
      const t=age/425, x=event.x*32+16, y=event.y*32+16;
      ctx.globalAlpha=1-t;
      for(let i=0;i<8;i++) {
        const angle=Math.PI*i/4,dx=Math.cos(angle),dy=Math.sin(angle),r=4+25*t;
        ctx.beginPath();ctx.moveTo(x+r*dx-2*dy,y+r*dy+2*dx);
        ctx.lineTo(x+(r+6)*dx,y+(r+6)*dy);ctx.lineTo(x+r*dx+2*dy,y+r*dy-2*dx);
        ctx.closePath();ctx.fillStyle="#f5d699";ctx.fill();
      }
    }
    if (event.type === "third-toll" && age >= 0 && age < 440) {
      const t = age / 440;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = "#ffe491";
      ctx.lineWidth = 3 - 2*t;
      for (const lag of [0, .17]) {
        if (t < lag) continue;
        ctx.beginPath();
        ctx.arc(event.x*32+16,event.y*32+18,6+39*(t-lag),0,Math.PI*2);
        ctx.stroke();
      }
    }
    if (event.kind === "undertow" && age >= 0 && age < 320) {
      const t = age/320;
      ctx.globalAlpha = 1-t;
      ctx.strokeStyle = "#8be7ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(event.fromX*32+16,event.fromY*32+16);
      ctx.lineTo(event.x*32+16,event.y*32+16);
      ctx.stroke();
    }
    if (event.type === "detonate" && age >= 0 && age < 480) {
      const t = age/480, x=event.x*32+16, y=event.y*32+16;
      ctx.globalAlpha=1-t;
      ctx.beginPath();
      ctx.arc(x,y,4+30*t,0,Math.PI*2);
      ctx.strokeStyle="#fb6427";ctx.lineWidth=5-3*t;ctx.stroke();
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4, reach=6+34*t;
        ctx.fillStyle=i%2 ? "#ffc364" : "#ffefb1";
        ctx.fillRect(Math.round(x+reach*Math.cos(angle)),Math.round(y+reach*Math.sin(angle)),3,3);
      }
    }
    if (event.type === "shatter" && age >= 0 && age < 340) {
      const progress = age / 340;
      ctx.globalAlpha = 1 - progress;
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        const radius = 3 + progress * 17;
        crystal(ctx, event.x * 32 + 16 + Math.cos(angle) * radius,
          event.y * 32 + 16 + Math.sin(angle) * radius, 2, 3);
      }
    }
    if (event.type !== "hit") continue;
    if (event.kind === "shard" && age >= 45 && age < 305) {
      const flight = (age - 45) / 260;
      ctx.globalAlpha = 1;
      const dx = (event.x - event.fromX) * 32, dy = (event.y - event.fromY) * 32;
      const x = event.fromX * 32 + 16 + dx * flight, y = event.fromY * 32 + 16 + dy * flight;
      ctx.fillStyle = "#3192b5";
      ctx.fillRect(Math.round(x - dx * 0.08), Math.round(y - dy * 0.08), 3, 3);
      crystal(ctx, x, y, 3, 5);
    }
    if (event.kind === "lightning") {
      const fromShard = event.via === "shatter";
      const flash = age - (fromShard ? 215 : 0);
      if (flash >= 0 && flash < 245) {
        ctx.globalAlpha = 1 - flash / 310;
        drawArc(ctx, event, fromShard);
      }
    }
  }
  ctx.restore();
}
