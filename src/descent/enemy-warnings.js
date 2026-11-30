import { enemyDefinition } from "./enemy-catalog.js";
import {deepRiftCue} from "./deep-rift-attacks.js";
import {isChainAttack, isCantorAttack, isCairnAttack, isFloodAttack} from "./enemy-attacks.js";

// One warning per threatened tile, even when several attacks overlap.
export function warningTiles(enemies, canSee) {
  const tiles = new Map();
  for (const enemy of enemies) {
    for (const tile of enemy.intent?.tiles ?? []) {
      if (!canSee(tile.x, tile.y)) continue;
      const key = tile.x + "," + tile.y;
      if (deepRiftCue(enemy.intent.attack)) tiles.set(key, {...tile, riftAttack:enemy.intent.attack});
      else if (isChainAttack(enemy.intent.attack)) tiles.set(key, {...tile, cutter:enemy.intent.attack});
      else if (isCantorAttack(enemy.intent.attack)) tiles.set(key, {...tile, chant:enemy.intent.attack});
      else if (isCairnAttack(enemy.intent.attack)) tiles.set(key, {...tile, rune:enemy.intent.attack});
      else if (isFloodAttack(enemy.intent.attack)) tiles.set(key, {...tile, flood:true});
      else if (!tiles.has(key)) tiles.set(key, tile);
    }
  }
  return [...tiles.values()];
}

export function warningText(enemies, hero) {
  const ready = enemies.filter(e => e.intent);
  if (!ready.length) {
    if (enemies.some(e => e.kind === "kiln-regent" && e.recovering)) {
      const litNewt = enemies.some(e => e.kilnTether && e.burning);
      return {title:"Kiln Regent · Vents open",hint:litNewt ? "Strike the Regent or detonate the newt" : "Strike while the vents are open"};
    }
    if (enemies.some(e => e.kind === "briar-matron" && e.recovering))
      return {title:"Briar Matron · Recovering",hint:"Strike while her branches droop"};
    if (enemies.some(e => e.kind === "chaincutter" && e.recovering))
      return {title:"Sigrun · Recovering", hint:"Strike while her cutters are down"};
    if (enemies.some(e => e.kind === "rime-cantor" && e.recovering))
      return {title:"Rime Cantor · Recovering", hint:"Strike between verses"};
    if (enemies.some(e => e.kind === "cairn-king" && e.recovering))
      return {title:"Cairn King · Recovering", hint:"Strike while his crown is dark"};
    if (enemies.some(e => e.kind === "sluice-warden" && e.recovering))
      return {title:"Sluice Warden · Recovering", hint:"The gate is draining for one turn"};
    const keeper = enemies.find(e => e.kind === "bell-keeper" && e.recovering);
    return keeper ? {title:"Bell Keeper · Recovering", hint:"The clapper is down for one turn"} : null;
  }
  const incoming = ready.find(e => e.intent.tiles.some(t => t.x === hero.x && t.y === hero.y));
  const first = incoming ?? ready[0];
  const cue = {"chain-rake":"Step toward Sigrun, past the chain", "shearfall":"Step sideways out of the jaws", "frost-chord":"Step up, down, left or right", "storm-verse":"Step diagonally between the bolts", "burial-ring":"Step inside or outside the ring", "grave-cross":"Step diagonally off the cross", "flood-lane":"Step sideways off the arrows", "twin-flood":"Step clear of both flood lanes", "bell-toll":"Step off the ringing band", "clapper-swing":"Step outside the hammer arc"}[first.intent.attack];
  const element = enemyDefinition(first)?.elements?.[first.intent.attack];
  return {
    title: first.name + " · " + first.intent.label + (element ? " · " + element : ""),
    hint: (incoming ? (deepRiftCue(first.intent.attack) ?? cue ?? "Move off the marked tiles") : "Keep clear of marked tiles") +
      (ready.length > 1 ? " · " + ready.length + " attacks" : ""),
  };
}

function drawCantorMark(ctx, x, y, attack, lift = 0) {
  const ice = attack === "frost-chord";
  ctx.fillStyle = ice ? "#427ba691" : "#9d713493";
  ctx.fillRect(x+1,y+1,30,30);
  ctx.fillStyle = ice ? "#bbf5ff" : "#ffe19c";
  // Edge marks survive the hero sprite on the aimed square.
  for (const side of [3,25]) {
    ctx.fillRect(x+side,y+2,4,3);
    ctx.fillRect(x+side,y+27,4,3);
  }
  const points = ice ? [[17,5],[23,15],[15,26],[10,18]] :
    [[18,4],[8,17],[15,17],[12,28],[25,12],[18,12],[22,4]];
  ctx.beginPath();
  ctx.moveTo(x+points[0][0],y+points[0][1]-lift);
  for (const [dx,dy] of points.slice(1)) ctx.lineTo(x+dx,y+dy-lift);
  ctx.closePath();
  ctx.strokeStyle = "#242b39"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fill();
  if (ice) {
    ctx.beginPath(); ctx.moveTo(x+17,y+8-lift); ctx.lineTo(x+14,y+18-lift);
    ctx.lineTo(x+15,y+23-lift); ctx.strokeStyle="#5296be"; ctx.lineWidth=2; ctx.stroke();
  }
}

function drawCutterMark(ctx,x,y,attack,impact=0) {
  const rake=attack==="chain-rake";
  ctx.fillStyle=rake ? "#af6f3a88" : "#93617488";
  ctx.fillRect(x+1,y+1,30,30);
  ctx.beginPath();
  if (rake) {
    for (const dx of [10,21]) {
      ctx.moveTo(x+dx-5,y+17-impact); ctx.lineTo(x+dx-4,y+12-impact);
      ctx.lineTo(x+dx+3,y+10-impact); ctx.lineTo(x+dx+6,y+15-impact);
      ctx.lineTo(x+dx+4,y+20-impact); ctx.lineTo(x+dx-3,y+22-impact); ctx.closePath();
    }
  } else {
    for (const side of [-1,1]) {
      ctx.moveTo(x+16+side*(9-impact),y+5); ctx.lineTo(x+16+side*3,y+15);
      ctx.lineTo(x+16+side*8,y+26);
    }
  }
  ctx.strokeStyle="#30232c"; ctx.lineWidth=5; ctx.stroke();
  ctx.strokeStyle=rake ? "#ffe4a6" : "#ffdeea"; ctx.lineWidth=2.5; ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle;
  for (const dx of [2,26]) for (const dy of [2,27]) ctx.fillRect(x+dx,y+dy,4,3);
}

function drawDeepRiftMark(ctx,x,y,attack,release=0) {
  const kiln = attack === "furnace-lanes" || attack === "cross-draft";
  ctx.fillStyle = kiln ? "#ae532f75" : "#467c677d";
  ctx.fillRect(x+1,y+1,30,30);
  ctx.beginPath();
  if (kiln) {
    const vertical = attack === "furnace-lanes";
    const end = Math.round(5*(1-release));
    for (const offset of [7,16,25]) {
      ctx.moveTo(x+(vertical ? offset : end+3), y+(vertical ? end+3 : offset));
      ctx.lineTo(x+(vertical ? offset : 28-end), y+(vertical ? 28-end : offset));
    }
  } else {
    const reach = Math.round(4*release);
    ctx.moveTo(x+8,y+26); ctx.lineTo(x+15,y+18); ctx.lineTo(x+18,y+12); ctx.lineTo(x+22+reach,y+6);
    ctx.moveTo(x+15,y+18); ctx.lineTo(x+7-reach,y+12); ctx.lineTo(x+6-reach,y+9);
    ctx.moveTo(x+18,y+12); ctx.lineTo(x+14,y+6-reach);
    if (attack === "thorn-fold") {
      ctx.moveTo(x+13,y+20); ctx.lineTo(x+21,y+20); ctx.lineTo(x+24+reach,y+16);
    }
  }
  ctx.strokeStyle = "#202329"; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = kiln ? (release ? "#fff9b9" : "#ffd088") : (release ? "#f4ffb0" : "#a5f3b7");
  ctx.lineWidth = release ? 3 : 2; ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  for (const dx of [2,26]) for (const dy of [2,27]) ctx.fillRect(x+dx,y+dy,4,2);
}

export function drawWarningTiles(ctx, tiles) {
  ctx.save();
  for (const tile of tiles) {
    const x = tile.x * 32, y = tile.y * 32;
    if (tile.riftAttack) {
      drawDeepRiftMark(ctx,x,y,tile.riftAttack);
      continue;
    }
    if (tile.cutter) {
      drawCutterMark(ctx,x,y,tile.cutter);
      continue;
    }
    if (tile.chant) {
      drawCantorMark(ctx,x,y,tile.chant);
      continue;
    }
    if (tile.rune) {
      ctx.fillStyle = "#8c63be80";
      ctx.fillRect(x+1,y+1,30,30);
      // Corner stones stay visible under a figure. The ring and fork have
      // separate shapes so a player can recognize the attack without color.
      ctx.fillStyle = "#f2ddff";
      for (const left of [2,26]) for (const top of [2,26]) ctx.fillRect(x+left,y+top,4,4);
      ctx.beginPath();
      if (tile.rune === "burial-ring") {
        ctx.moveTo(x+16,y+6); ctx.lineTo(x+24,y+16); ctx.lineTo(x+16,y+26);
        ctx.lineTo(x+8,y+16); ctx.closePath();
      } else {
        ctx.moveTo(x+16,y+26); ctx.lineTo(x+16,y+6);
        ctx.moveTo(x+8,y+10); ctx.lineTo(x+16,y+17); ctx.lineTo(x+24,y+10);
      }
      ctx.strokeStyle="#372b49"; ctx.lineWidth=6; ctx.stroke();
      ctx.strokeStyle="#fff2d4"; ctx.lineWidth=2.5; ctx.stroke();
      continue;
    }
    if (tile.flood) {
      ctx.fillStyle = "#239eae77";
      ctx.fillRect(x + 1,y,30,32);
      ctx.fillStyle = "#a0fff4";
      ctx.fillRect(x + 1,y,2,32);
      ctx.fillRect(x + 29,y,2,32);
      ctx.beginPath();
      for (const top of [6,16]) {
        ctx.moveTo(x + 8,y + top);
        ctx.lineTo(x + 16,y + top + 6);
        ctx.lineTo(x + 24,y + top);
      }
      ctx.strokeStyle = "#10333f"; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = "#d8ffef"; ctx.lineWidth = 2; ctx.stroke();
      continue;
    }
    ctx.fillStyle = "#de5b2952";
    ctx.fillRect(x + 1, y + 1, 30, 30);
    ctx.strokeStyle = "#ffd79695";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let n = 5; n <= 55; n += 7) {
      ctx.moveTo(x + Math.max(3, n - 28), y + Math.min(28, n - 3));
      ctx.lineTo(x + Math.min(28, n - 3), y + Math.max(3, n - 28));
    }
    ctx.stroke();
    // Bright L-shaped corners remain visible around a hero or a loot sprite.
    ctx.beginPath();
    for (const dx of [1, -1]) for (const dy of [1, -1]) {
      const cx = x + (dx === 1 ? 2 : 30), cy = y + (dy === 1 ? 2 : 30);
      ctx.moveTo(cx + dx * 6, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * 6);
    }
    ctx.strokeStyle = "#411f1c";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#ffe1a4";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// Keep the upper right clear for the attack cue, even on a slowed elite.
export function drawEnemyBadges(ctx, tileX, tileY, enemy, turn) {
  const x = Math.round(tileX * 32), y = Math.round(tileY * 32);
  if (enemy.mineElite) {
    ctx.fillStyle = "#241724";
    ctx.fillRect(x, y + 1, 10, 8);
    ctx.fillStyle = "#ffd58b";
    ctx.fillRect(x + 2, y + 5, 6, 2);
    for (const dx of [1, 4, 7]) ctx.fillRect(x + dx, y + 3, 2, 3);
  }
  if (enemy.intent) {
    ctx.fillStyle = "#301d22";
    ctx.fillRect(x + 22, y + 1, 10, 12);
    ctx.fillStyle = "#ffd28b";
    ctx.fillRect(x + 24, y + 1, 6, 1);
    ctx.fillRect(x + 26, y + 3, 2, 5);
    ctx.fillRect(x + 26, y + 10, 2, 2);
  }
  const asleep = enemy.sleepUntil > turn;
  if (asleep || enemy.slowUntil > turn) {
    const top = y + (enemy.mineElite ? 10 : 1);
    ctx.fillStyle = "#2b263e";
    ctx.fillRect(x, top, 9, 9);
    ctx.fillStyle = "#dfcafd";
    if (asleep) {
      ctx.fillRect(x + 2, top + 2, 5, 1);
      for (let i = 0; i < 5; i++) ctx.fillRect(x + 6 - i, top + 2 + i, 1, 1);
      ctx.fillRect(x + 2, top + 6, 5, 1);
    } else {
      ctx.fillRect(x + 4, top + 1, 1, 5);
      ctx.fillRect(x + 2, top + 4, 5, 1);
      ctx.fillRect(x + 3, top + 5, 3, 1);
      ctx.fillRect(x + 4, top + 6, 1, 1);
    }
  }
  if (enemy.hp < enemy.maxHp) {
    ctx.fillStyle = "#261d24";
    ctx.fillRect(x + 5, y + 28, 22, 4);
    ctx.fillStyle = "#f3a380";
    ctx.fillRect(x + 6, y + 29, Math.ceil(20 * enemy.hp / enemy.maxHp), 2);
  }
}

// The impact animation uses the original aim and release footprint, including misses.
export function drawEnemyReleases(ctx, frames, time) {
  for (const frame of frames) {
    if (frame.type !== "release") continue;
    const t = (time - frame.start) / 320;
    if (t < 0 || t >= 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    const aim = frame.aim;
    if (aim && frame.attack === "clapper-swing") {
      const angle = Math.atan2(aim.y - frame.y, aim.x - frame.x);
      const sweep = angle - .9 + t * 1.8;
      ctx.beginPath();
      ctx.arc(frame.x * 32 + 16, frame.y * 32 + 16, 24, sweep - .55, sweep);
      ctx.strokeStyle = "#ffdb92";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    if (aim && frame.attack === "slinger") {
      const travel = Math.min(1, t * 2.5);
      const x = (frame.x + (aim.x - frame.x) * travel) * 32 + 16;
      const y = (frame.y + (aim.y - frame.y) * travel) * 32 + 16;
      ctx.fillStyle = "#352c28";
      ctx.fillRect(x - 3, y - 3, 6, 6);
      ctx.fillStyle = "#ffe9a4";
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    for (const tile of frame.tiles) {
      const x = tile.x * 32 + 16, y = tile.y * 32 + 16;
      if (deepRiftCue(frame.attack)) {
        drawDeepRiftMark(ctx,x-16,y-16,frame.attack,1-t);
        continue;
      }
      if (isChainAttack(frame.attack)) {
        drawCutterMark(ctx,x-16,y-16,frame.attack,Math.round(5*t));
        continue;
      }
      if (isCantorAttack(frame.attack)) {
        drawCantorMark(ctx,x-16,y-16,frame.attack,Math.round((frame.attack === "frost-chord" ? 4 : -4) * t));
        continue;
      }
      if (isCairnAttack(frame.attack)) {
        ctx.fillStyle = "#b790ed99";
        ctx.fillRect(x-13,y-13,26,26);
        const reach = 3 + 9*t;
        ctx.strokeStyle = "#fff0d6"; ctx.lineWidth = 3;
        ctx.beginPath();
        for (const side of [-1,1]) {
          ctx.moveTo(x+side*reach,y+7); ctx.lineTo(x+side*(reach-2),y-5-8*t);
        }
        ctx.stroke();
        continue;
      }
      if (isFloodAttack(frame.attack)) {
        ctx.fillStyle = "#39b3b9aa";
        ctx.fillRect(x - 15,y - 16,30,32);
        ctx.strokeStyle = "#d1fff0";
        ctx.lineWidth = 3;
        const crest = y - 13 + t * 22;
        ctx.beginPath(); ctx.moveTo(x - 14, crest); ctx.lineTo(x - 6, crest + 2);
        ctx.lineTo(x + 1,crest - 1); ctx.lineTo(x + 7,crest + 2); ctx.lineTo(x + 14,crest);
        ctx.stroke();
        continue;
      }
      if (frame.attack === "bell-toll") {
        ctx.strokeStyle = "#ffe6a1";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(x, y, 4 + 11 * t, 2 + 7 * t, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      const reach = 2 + 9 * t;
      ctx.strokeStyle = "#ffcb88";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
        ctx.moveTo(x + dx * reach, y + dy * reach);
        ctx.lineTo(x + dx * (reach + 3), y + dy * (reach + 3));
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
