// Gobble Run — the farmer: chase, search and corner behaviour, and his art.
// One job: the hunter. He trails the turkey, closes in on every stumble,
// stops to search a haystack when the turkey vanishes, and in the kitchen
// he cuts ahead to corner his dinner.

import { FARMER, RUN, TURKEY, VIEW } from './config.js';

export const MODE_CHASE = 'chase';
export const MODE_SEARCH = 'search';
export const MODE_CORNER = 'corner';

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    mode: MODE_CHASE,
    searchTimer: 0,
    cornerTimer: 0,
    cornerX: 0,
    walkPhase: 0,
    stepTimer: 0,
    shout: '',
    shoutTimer: 0,
  };
}

export function farmerReset(farmer) {
  farmer.gap = FARMER.startGap;
  farmer.mode = MODE_CHASE;
  farmer.searchTimer = 0;
  farmer.cornerTimer = 0;
  farmer.shout = '';
  farmer.shoutTimer = 0;
}

// The farmer's screen position: behind the turkey by his gap, or, while
// cornering, planted ahead of it in the kitchen.
export function farmerX(farmer, turkey) {
  if (farmer.mode === MODE_CORNER) return farmer.cornerX;
  return turkey.x - farmer.gap;
}

export function farmerUpdate(farmer, dt, turkey, speed, sounds) {
  farmer.walkPhase += dt * (speed / 22);
  if (farmer.shoutTimer > 0) farmer.shoutTimer -= dt;
  if (farmer.mode === MODE_SEARCH) {
    farmer.searchTimer -= dt;
    if (farmer.searchTimer <= 0) {
      farmer.mode = MODE_CHASE;
      farmer.gap = FARMER.maxGap;
    }
    return;
  }
  if (farmer.mode === MODE_CORNER) {
    farmer.cornerTimer -= dt;
    if (farmer.cornerTimer <= 0) farmer.mode = MODE_CHASE;
    return;
  }
  // Chase: the gap slowly opens again as the turkey pulls away, and his
  // boots thud whenever he is close enough to hear.
  farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.recoverPerSecond * dt);
  farmer.stepTimer -= dt;
  if (farmer.gap < 130 && farmer.stepTimer <= 0) {
    farmer.stepTimer = 0.45;
    sounds.footstep();
  }
}

// A stumble lets him close in fast.
export function farmerGain(farmer, sounds) {
  farmer.gap = Math.max(0, farmer.gap - RUN.stumbleFarmerGain);
  farmer.shout = 'GOTCHA... ALMOST!';
  farmer.shoutTimer = 1.4;
  sounds.spotted();
}

// The turkey vanished into a haystack: he stops and searches it.
export function farmerSearch(farmer) {
  farmer.mode = MODE_SEARCH;
  farmer.searchTimer = 2.6;
  farmer.shout = 'WHERE DID THAT BIRD GO?';
  farmer.shoutTimer = 2.4;
}

// In the kitchen he slips ahead and blocks the way out.
export function farmerCorner(farmer, turkey) {
  farmer.mode = MODE_CORNER;
  farmer.cornerTimer = 2.2;
  farmer.cornerX = Math.min(turkey.x + 420, VIEW.width - 120);
  farmer.shout = 'DINNER TIME!';
  farmer.shoutTimer = 2.0;
}

// The farmer, drawn from paths: straw hat, beard, red shirt, blue
// overalls, and the carving knife he is far too proud of.
export function drawFarmer(ctx, farmer, turkey, time) {
  const x = farmerX(farmer, turkey);
  const y = VIEW.groundY;
  if (x < -90 || x > VIEW.width + 40) return;
  const step = Math.sin(farmer.walkPhase) * 6;
  ctx.save();
  ctx.translate(x + 40, y);
  // Cornering, he crouches low across the way out — low enough to jump.
  if (farmer.mode === MODE_CORNER) ctx.scale(1, 0.62);

  // Legs.
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -58);
  ctx.lineTo(-8 + step, 0);
  ctx.moveTo(8, -58);
  ctx.lineTo(8 - step, 0);
  ctx.stroke();

  // Overalls.
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-18, -92, 36, 38);
  ctx.fillStyle = '#c93b2e';
  ctx.fillRect(-18, -112, 36, 24);
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-16, -112, 6, 22);
  ctx.fillRect(10, -112, 6, 22);

  // Arms: one reaching forward, one holding the knife.
  ctx.strokeStyle = '#c93b2e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -104);
  ctx.lineTo(34, -84);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -104);
  ctx.lineTo(-30, -78);
  ctx.stroke();

  // Carving knife in his hand.
  ctx.save();
  ctx.translate(38, -80);
  ctx.rotate(0.7);
  ctx.fillStyle = '#8c6a3f';
  ctx.fillRect(-4, 0, 8, 16);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(5, -2);
  ctx.lineTo(2, -34);
  ctx.lineTo(-2, -34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Head and beard.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -128, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(0, -116, 12, 9, 0, 0, Math.PI);
  ctx.fill();

  // Straw hat.
  ctx.fillStyle = '#e0b64f';
  ctx.beginPath();
  ctx.ellipse(0, -140, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-13, -156, 26, 16);
  ctx.fillStyle = '#8c6a3f';
  ctx.fillRect(-13, -144, 26, 4);

  // Eyes, narrowed.
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(3, -132, 3, 3);
  ctx.fillRect(11, -132, 3, 3);

  ctx.restore();

  // His shout, in a speech bubble.
  if (farmer.shoutTimer > 0 && farmer.shout) {
    ctx.save();
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(farmer.shout).width + 18;
    const bx = Math.max(8, Math.min(VIEW.width - w - 8, x - 10));
    const by = y - 210;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = '#5d3a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 28, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5d3a2e';
    ctx.fillText(farmer.shout, bx + 9, by + 19);
    ctx.restore();
  }
}
