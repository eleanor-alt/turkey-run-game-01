// Gobble Run — the turkey: physics, hiding, and its own drawn art.
// One job: everything about the player bird, from its jump arc to the
// fan of tail feathers it hides behind in a haystack.

import { TURKEY, VIEW } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY.x,
    y: VIEW.groundY - TURKEY.height,
    width: TURKEY.width,
    height: TURKEY.height,
    vy: 0,
    grounded: true,
    hidden: false,
    hiddenTimer: 0,
    runPhase: 0,
    invulnerable: 0,
    flash: 0,
  };
}

export function turkeyJump(turkey, sounds) {
  if (!turkey.grounded || turkey.hidden) return false;
  turkey.vy = TURKEY.jumpVelocity;
  turkey.grounded = false;
  sounds.jump();
  return true;
}

export function turkeyUpdate(turkey, dt, speed) {
  turkey.runPhase += dt * (speed / 28);
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  if (turkey.hidden) {
    turkey.hiddenTimer -= dt;
    if (turkey.hiddenTimer <= 0) {
      turkey.hidden = false;
      turkey.x = TURKEY.x;
    }
    return;
  }
  turkey.vy = Math.min(TURKEY.maxFall, turkey.vy + TURKEY.gravity * dt);
  turkey.y += turkey.vy * dt;
  const floor = VIEW.groundY - turkey.height;
  if (turkey.y >= floor) {
    turkey.y = floor;
    turkey.vy = 0;
    turkey.grounded = true;
  } else {
    turkey.grounded = false;
  }
}

export function turkeyHide(turkey, haystack, sounds) {
  turkey.hidden = true;
  turkey.hiddenTimer = 2.6;
  turkey.x = haystack.x + haystack.width / 2 - turkey.width / 2;
  turkey.y = VIEW.groundY - turkey.height;
  turkey.vy = 0;
  turkey.grounded = true;
  sounds.hide();
}

// Unhide early (a jump while hidden springs out of the haystack).
export function turkeyUnhide(turkey) {
  turkey.hidden = false;
  turkey.hiddenTimer = 0;
  turkey.x = TURKEY.x;
}

// The turkey, drawn from paths: brown body, fanned tail, red wattle,
// orange beak, and legs that scissor as it runs.
export function drawTurkey(ctx, turkey, time) {
  const { x, y, width, height } = turkey;
  const cx = x + width / 2;
  const cy = y + height / 2;
  if (turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
  ctx.save();
  ctx.translate(cx, cy);

  if (turkey.hidden) {
    // Only the tail feathers poke out of the haystack: raised above the
    // haystack's top edge so they still show when the stack is drawn over.
    ctx.translate(0, -36);
    ctx.fillStyle = '#8b5a2b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, -height * 0.55, 7, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  const legSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 8 : 4;
  // Legs.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, height * 0.32);
  ctx.lineTo(-6 + legSwing, height * 0.5);
  ctx.moveTo(6, height * 0.32);
  ctx.lineTo(6 - legSwing, height * 0.5);
  ctx.stroke();

  // Tail feathers, fanned behind.
  ctx.fillStyle = '#6d4423';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(-width * 0.28, -4);
    ctx.rotate(-0.5 + (i + 2) * 0.28);
    ctx.beginPath();
    ctx.ellipse(0, -16, 7, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06a2c';
    ctx.beginPath();
    ctx.ellipse(0, -26, 3.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d4423';
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, width * 0.42, height * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a06a2c';
  ctx.beginPath();
  ctx.ellipse(4, 4, width * 0.3, height * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = '#6d4423';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 13, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(16, -18, 7, 14, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a5a';
  ctx.beginPath();
  ctx.arc(20, -30, 10, 0, Math.PI * 2);
  ctx.fill();

  // Beak.
  ctx.fillStyle = '#f2a03d';
  ctx.beginPath();
  ctx.moveTo(28, -32);
  ctx.lineTo(40, -28);
  ctx.lineTo(28, -24);
  ctx.closePath();
  ctx.fill();

  // Wattle.
  ctx.fillStyle = '#d9382b';
  ctx.beginPath();
  ctx.ellipse(30, -22, 3.5, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Snood and eye.
  ctx.fillStyle = '#d9382b';
  ctx.beginPath();
  ctx.ellipse(26, -36, 2.5, 5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(22, -32, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
