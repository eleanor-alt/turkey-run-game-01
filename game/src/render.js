// Gobble Run — everything painted that is not a character or an obstacle:
// the autumn sky and farm, the HUD (score, distance, lives, farmer meter)
// and the title and end screens.
// One job: make the game read at a glance, in the autumn palette.

import { VIEW, escapeProgress } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

// The backdrop: sky, sun, drifting clouds, rolling hills, and a building
// that changes with the stage — farmhouse, barn, then the kitchen wall.
export function drawBackground(ctx, stage, scroll, time) {
  const { width, height, groundY } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY);

  // Sun.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(820, 80, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath();
  ctx.arc(820, 80, 34, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 280 - scroll * 0.08 - time * 6) % (width + 240) + width + 240) % (width + 240) - 120;
    const cy = 60 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hills.
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width; x += 40) {
    ctx.lineTo(x, groundY - 46 - Math.sin((x + scroll * 0.2) / 160) * 22);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  drawStageBuilding(ctx, stage, groundY);

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, groundY, width, 10);
  // Speed lines on the dirt: fence posts flashing past.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 8; i += 1) {
    const px = ((i * 160 - scroll) % (width + 160) + width + 160) % (width + 160) - 80;
    ctx.fillRect(px, groundY + 22, 26, 5);
  }
}

function drawStageBuilding(ctx, stage, groundY) {
  if (stage.name === 'FARMYARD') {
    // Farmhouse with a pumpkin patch.
    ctx.fillStyle = '#f2e3c9';
    ctx.fillRect(640, groundY - 130, 180, 130);
    ctx.fillStyle = '#a34a2e';
    ctx.beginPath();
    ctx.moveTo(620, groundY - 130);
    ctx.lineTo(730, groundY - 190);
    ctx.lineTo(840, groundY - 130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3a2e';
    ctx.fillRect(710, groundY - 70, 40, 70);
    ctx.fillStyle = '#ffd23d';
    ctx.fillRect(660, groundY - 110, 30, 30);
    ctx.fillRect(770, groundY - 110, 30, 30);
    drawPumpkin(ctx, 560, groundY - 14);
    drawPumpkin(ctx, 600, groundY - 10);
  } else if (stage.name === 'BARN') {
    // The big red barn.
    ctx.fillStyle = '#a33327';
    ctx.fillRect(620, groundY - 170, 200, 170);
    ctx.fillStyle = '#7c241c';
    ctx.beginPath();
    ctx.moveTo(620, groundY - 170);
    ctx.lineTo(720, groundY - 230);
    ctx.lineTo(820, groundY - 170);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2e3c9';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(680, groundY - 120);
    ctx.lineTo(760, groundY - 40);
    ctx.moveTo(760, groundY - 120);
    ctx.lineTo(680, groundY - 40);
    ctx.stroke();
    ctx.strokeRect(680, groundY - 120, 80, 80);
  } else {
    // The kitchen: a brick wall and a window with a pie cooling.
    ctx.fillStyle = '#8a4a3a';
    ctx.fillRect(0, 0, VIEW.width, groundY);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        ctx.fillRect(col * 64 + (row % 2) * 32, row * 44, 58, 6);
      }
    }
    ctx.fillStyle = '#2e4a6b';
    ctx.fillRect(620, 60, 170, 120);
    ctx.fillStyle = '#ffd23d';
    ctx.fillRect(636, 76, 66, 88);
    ctx.fillRect(714, 76, 60, 88);
    ctx.fillStyle = '#c98a3d';
    ctx.beginPath();
    ctx.ellipse(700, 200, 40, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPumpkin(ctx, x, y) {
  ctx.fillStyle = '#e8862e';
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d8a2e';
  ctx.fillRect(x - 2, y - 22, 5, 10);
}
// The HUD: score, distance to freedom, lives, the stage, and how close
// the farmer is — everything a run needs, in one top bar.
export function drawHud(ctx, game) {
  const { width } = VIEW;
  ctx.save();
  ctx.fillStyle = 'rgba(30,20,12,0.72)';
  ctx.beginPath();
  ctx.roundRect(10, 10, width - 20, 64, 10);
  ctx.fill();

  ctx.fillStyle = '#ffe3a3';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`SCORE ${game.score}`, 24, 38);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(game.distance)} m / 1000 m`, 24, 60);

  // Escape progress bar.
  const barX = 260;
  const barW = 300;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(barX, 24, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7fae4e';
  ctx.beginPath();
  ctx.roundRect(barX, 24, barW * escapeProgress(game.distance), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffe3a3';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('ESCAPE', barX, 54);
  ctx.fillText(game.stage.name, barX + barW + 12, 38);

  // Lives as hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = width - 130 + i * 34;
    const hy = 34;
    ctx.fillStyle = i < game.lives ? '#e63946' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 6);
    ctx.bezierCurveTo(hx - 12, hy - 6, hx - 4, hy - 14, hx, hy - 6);
    ctx.bezierCurveTo(hx + 4, hy - 14, hx + 12, hy - 6, hx, hy + 6);
    ctx.fill();
  }

  // Farmer proximity meter.
  const meterW = 120;
  const mx = width - 150;
  const my = 52;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(mx, my, meterW, 8);
  const closeness = 1 - game.farmer.gap / 200;
  ctx.fillStyle = closeness > 0.6 ? '#e63946' : '#f2a03d';
  ctx.fillRect(mx, my, meterW * Math.max(0, Math.min(1, closeness)), 8);
  ctx.fillStyle = '#ffe3a3';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(game.farmer.mode === 'search' ? 'FARMER SEARCHING!' : 'FARMER', mx, my - 4);
  if (game.turkey.hidden) {
    ctx.fillStyle = '#7fae4e';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('HIDING...', width / 2 - 50, 110);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(30,20,12,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#f2a03d';
  ctx.lineWidth = 3;
  ctx.stroke();
}

// The title screen: the bird, the stakes, and the controls.
export function drawTitle(ctx, game, time) {
  const { width, height } = VIEW;
  panel(ctx, width / 2 - 330, 70, 660, 400);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('GOBBLE RUN', width / 2, 140);
  ctx.fillStyle = '#ffe3a3';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', width / 2, 178);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Thanksgiving is coming. The farmer has the oven hot', width / 2, 222);
  ctx.fillText('and the carving knife sharpened. Run, little turkey, run!', width / 2, 246);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('SPACE / CLICK — jump      ↓ — hide in a haystack', width / 2, 292);
  ctx.fillText('Dodge fences, crates and ovens. Grab the corn.', width / 2, 320);
  ctx.fillText('Reach 1000 m and you are FREE. Get caught 3 times and', width / 2, 348);
  ctx.fillText('you are dinner.', width / 2, 372);
  const pulse = 0.7 + Math.sin(time * 4) * 0.3;
  ctx.fillStyle = `rgba(255,227,163,${pulse})`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to run!', width / 2, 428);
  ctx.restore();
}

// The end screen: caught (dinner) or escaped (free), with the final tally.
export function drawEnd(ctx, game) {
  const { width } = VIEW;
  panel(ctx, width / 2 - 300, 90, 600, 360);
  ctx.save();
  ctx.textAlign = 'center';
  if (game.outcome === 'escaped') {
    ctx.fillStyle = '#7fae4e';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('ESCAPED!', width / 2, 170);
    ctx.fillStyle = '#ffffff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('You outran the farmer, the oven and the knife.', width / 2, 212);
    ctx.fillText('This turkey is NOT dinner. Happy Thanksgiving!', width / 2, 240);
  } else {
    ctx.fillStyle = '#e63946';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', width / 2, 170);
    ctx.fillStyle = '#ffffff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('The farmer finally got his hands on you.', width / 2, 212);
    ctx.fillText('The oven was already hot...', width / 2, 240);
  }
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`SCORE ${game.score}`, width / 2, 300);
  ctx.fillStyle = '#ffe3a3';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(`Distance: ${Math.floor(game.distance)} m   •   Corn: ${game.corn}   •   Hides: ${game.hides}`, width / 2, 334);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R or click to run again', width / 2, 400);
  ctx.restore();
}
