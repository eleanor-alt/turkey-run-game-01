// Gobble Run — the world: fences, crates, haystacks, corn, the oven and
// the carving knives, and the spawner that makes the farmyard, the barn
// and the kitchen get harder as the turkey runs.
// One job: everything the turkey runs past, jumps over or hides behind.

import { VIEW, stageFor } from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  return {
    rng: makeRng(seed || 20261128),
    obstacles: [],
    nextSpawnX: 900,
    distance: 0,
    speed: 260,
    nextCornerAt: 700,
    scroll: 0,
  };
}

function spawnObstacle(world, kind, x) {
  const ground = VIEW.groundY;
  const base = { kind, x, passed: false, hit: false, swing: 0, vy: 0 };
  if (kind === 'fence') return { ...base, width: 26, height: 46, y: ground - 46 };
  if (kind === 'crate') return { ...base, width: 52, height: 40, y: ground - 40 };
  if (kind === 'pitchfork') return { ...base, width: 30, height: 58, y: ground - 58 };
  if (kind === 'haystack') return { ...base, width: 96, height: 72, y: ground - 72 };
  if (kind === 'corn') return { ...base, width: 30, height: 30, y: ground - 96 };
  if (kind === 'oven') return { ...base, width: 96, height: 96, y: ground - 96 };
  if (kind === 'knifeSwing') return { ...base, width: 20, height: 120, y: 0, swing: world.rng.range(0, Math.PI * 2) };
  if (kind === 'knifeFall') return { ...base, width: 18, height: 64, y: -80, vy: 0 };
  return { ...base, width: 30, height: 30, y: ground - 30 };
}

export function worldUpdate(world, dt, speed, onCorner) {
  const stage = stageFor(world.distance);
  world.speed = speed;
  world.scroll += speed * dt;
  for (const ob of world.obstacles) {
    ob.x -= speed * dt;
    if (ob.kind === 'knifeSwing') ob.swing += dt * 2.2;
    if (ob.kind === 'knifeFall') {
      ob.vy += 1400 * dt;
      ob.y += ob.vy * dt;
      // It sticks in the ground and stays a hazard to jump over.
      if (ob.y >= VIEW.groundY - ob.height) {
        ob.y = VIEW.groundY - ob.height;
        ob.vy = 0;
      }
    }
  }
  world.obstacles = world.obstacles.filter((ob) => ob.x + ob.width > -120 && ob.y < VIEW.height + 80);

  // The farmer corners the turkey in the kitchen, on a schedule.
  if (world.distance >= world.nextCornerAt && world.distance < 1000) {
    world.nextCornerAt += 150;
    if (onCorner) onCorner();
  }

  // Spawn ahead, keeping a fair gap between hazards.
  const last = world.obstacles[world.obstacles.length - 1];
  const lastX = last ? last.x + last.width : 0;
  if (lastX < VIEW.width) {
    const [minGap, maxGap] = stage.spawnGap;
    const x = Math.max(VIEW.width + 60, lastX + world.rng.range(minGap, maxGap));
    const kind = world.rng.pick(stage.hazards);
    world.obstacles.push(spawnObstacle(world, kind, x));
    // Corn often trails a jumpable hazard, as a reward for clearing it.
    if ((kind === 'fence' || kind === 'crate') && world.rng.next() < 0.6) {
      world.obstacles.push(spawnObstacle(world, 'corn', x + 90));
    }
  }
}

// A haystack the turkey can hide in right now.
export function nearbyHaystack(world, turkey) {
  for (const ob of world.obstacles) {
    if (ob.kind !== 'haystack') continue;
    if (Math.abs(ob.x + ob.width / 2 - (turkey.x + turkey.width / 2)) < 70) return ob;
  }
  return null;
}

// Axis-aligned overlap. The swinging knife's blade is a box around its tip:
// the pendulum hangs from a hook at y=40 on a 400px rope, so its tip
// sweeps down to the turkey's height and the bird must time its run past.
export function obstacleHitbox(ob) {
  if (ob.kind === 'knifeSwing') {
    const tipX = ob.x + 400 * Math.sin(ob.swing);
    const tipY = 40 + 400 * Math.cos(ob.swing);
    return { x: tipX - 10, y: tipY - 30, width: 20, height: 44 };
  }
  if (ob.kind === 'knifeFall') {
    return { x: ob.x + 2, y: ob.y + 2, width: ob.width - 4, height: ob.height - 2 };
  }
  // Forgiving by a few pixels on top: a jump that only just clears the
  // hazard still clears it, which keeps narrow escapes fair.
  return { x: ob.x + 4, y: ob.y + 6, width: ob.width - 8, height: ob.height - 6 };
}

export function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
// Drawing for every obstacle kind, appended to world.js: each hazard is
// drawn from paths in the autumn palette, so the game needs no image files.

export function drawObstacle(ctx, ob, time) {
  ctx.save();
  if (ob.kind === 'fence') {
    ctx.fillStyle = '#8c6a3f';
    ctx.fillRect(ob.x, ob.y, 6, ob.height);
    ctx.fillRect(ob.x + ob.width - 6, ob.y, 6, ob.height);
    ctx.fillRect(ob.x - 4, ob.y + 8, ob.width + 8, 7);
    ctx.fillRect(ob.x - 4, ob.y + 26, ob.width + 8, 7);
    ctx.fillStyle = '#a8814f';
    ctx.fillRect(ob.x - 4, ob.y + 8, ob.width + 8, 3);
  } else if (ob.kind === 'crate') {
    ctx.fillStyle = '#b07a3e';
    ctx.fillRect(ob.x, ob.y, ob.width, ob.height);
    ctx.strokeStyle = '#7a5222';
    ctx.lineWidth = 3;
    ctx.strokeRect(ob.x + 2, ob.y + 2, ob.width - 4, ob.height - 4);
    ctx.beginPath();
    ctx.moveTo(ob.x + 2, ob.y + 2);
    ctx.lineTo(ob.x + ob.width - 2, ob.y + ob.height - 2);
    ctx.moveTo(ob.x + ob.width - 2, ob.y + 2);
    ctx.lineTo(ob.x + 2, ob.y + ob.height - 2);
    ctx.stroke();
  } else if (ob.kind === 'pitchfork') {
    ctx.strokeStyle = '#5d3a2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ob.x + 15, ob.y + ob.height);
    ctx.lineTo(ob.x + 15, ob.y + 14);
    ctx.stroke();
    ctx.strokeStyle = '#c0c8d0';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(ob.x + 15 + i * 9, ob.y + 16);
      ctx.lineTo(ob.x + 15 + i * 11, ob.y);
      ctx.stroke();
    }
  } else if (ob.kind === 'haystack') {
    ctx.fillStyle = '#e0b64f';
    ctx.beginPath();
    ctx.moveTo(ob.x, ob.y + ob.height);
    ctx.quadraticCurveTo(ob.x + ob.width / 2, ob.y - 26, ob.x + ob.width, ob.y + ob.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c99a2e';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(ob.x + (ob.width * i) / 5, ob.y + 12);
      ctx.quadraticCurveTo(ob.x + (ob.width * i) / 5 + 6, ob.y + ob.height / 2, ob.x + (ob.width * i) / 5, ob.y + ob.height - 4);
      ctx.stroke();
    }
    // A little "HIDE!" hint above a fresh haystack.
    ctx.fillStyle = '#5d3a2e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE ↓', ob.x + ob.width / 2, ob.y - 8);
    ctx.textAlign = 'left';
  } else if (ob.kind === 'corn') {
    const bob = Math.sin(time * 4 + ob.x * 0.05) * 4;
    ctx.save();
    ctx.translate(ob.x + 15, ob.y + 15 + bob);
    ctx.rotate(0.5);
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a41f';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 4, -10);
      ctx.lineTo(i * 4, 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#7fae4e';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-8, 20);
    ctx.lineTo(8, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (ob.kind === 'oven') {
    ctx.fillStyle = '#4a4a52';
    ctx.fillRect(ob.x, ob.y, ob.width, ob.height);
    ctx.fillStyle = '#6a6a72';
    ctx.fillRect(ob.x + 6, ob.y + 6, ob.width - 12, 26);
    ctx.fillStyle = '#1c1c22';
    ctx.fillRect(ob.x + 14, ob.y + 42, ob.width - 28, 40);
    // Flames licking out of the oven door.
    const flick = Math.sin(time * 12 + ob.x) * 3;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(ob.x + 24, ob.y + 82);
    ctx.quadraticCurveTo(ob.x + 34, ob.y + 52 + flick, ob.x + 44, ob.y + 82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.moveTo(ob.x + 52, ob.y + 82);
    ctx.quadraticCurveTo(ob.x + 60, ob.y + 60 - flick, ob.x + 68, ob.y + 82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', ob.x + ob.width / 2, ob.y - 8);
    ctx.textAlign = 'left';
  } else if (ob.kind === 'knifeSwing') {
    const tipX = ob.x + 400 * Math.sin(ob.swing);
    const tipY = 40 + 400 * Math.cos(ob.swing);
    ctx.strokeStyle = '#8c6a3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ob.x, 0);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(ob.swing);
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-7, -30);
    ctx.lineTo(7, -30);
    ctx.lineTo(3, 14);
    ctx.lineTo(-3, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8c6a3f';
    ctx.fillRect(-5, -42, 10, 14);
    ctx.restore();
  } else if (ob.kind === 'knifeFall') {
    ctx.save();
    ctx.translate(ob.x + 9, ob.y + 32);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-6, -26);
    ctx.lineTo(6, -26);
    ctx.lineTo(2, 12);
    ctx.lineTo(-2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8c6a3f';
    ctx.fillRect(-4, 12, 8, 12);
    ctx.restore();
  }
  ctx.restore();
}
