// Gobble Run — the game itself: state machine, loop, collisions, scoring.
// One job: run the escape. It owns the screens (title / play / end), the
// lives and the score, and hands the drawing to render.js, the bird to
// turkey.js, the farmer to farmer.js and the hazards to world.js.

import { VIEW, RUN, TURKEY, stageFor } from './config.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import { createTurkey, turkeyJump, turkeyUpdate, turkeyHide, drawTurkey } from './turkey.js';
import { createFarmer, farmerReset, farmerUpdate, farmerGain, farmerSearch, farmerCorner, drawFarmer } from './farmer.js';
import { createWorld, worldUpdate, nearbyHaystack, obstacleHitbox, overlaps, drawObstacle } from './world.js';
import { drawBackground, drawHud, drawTitle, drawEnd, SCREEN_TITLE, SCREEN_PLAY, SCREEN_END } from './render.js';

export function createGame(seed) {
  const world = createWorld(seed);
  const game = {
    screen: SCREEN_TITLE,
    outcome: null,
    score: 0,
    distance: 0,
    lives: RUN.startLives,
    corn: 0,
    hides: 0,
    speed: RUN.baseSpeed,
    time: 0,
    paused: false,
    stage: stageFor(0),
    turkey: createTurkey(),
    farmer: createFarmer(),
    world,
  };
  return game;
}

export function resetRun(game, seed) {
  const fresh = createGame(seed);
  fresh.screen = SCREEN_PLAY;
  Object.assign(game, fresh);
  game.screen = SCREEN_PLAY;
}

function endRun(game, outcome, sounds) {
  game.screen = SCREEN_END;
  game.outcome = outcome;
  sounds.stopMusic();
  if (outcome === 'escaped') sounds.escaped();
  else sounds.caught();
}

function stumble(game, sounds) {
  const turkey = game.turkey;
  if (turkey.invulnerable > 0) return;
  turkey.invulnerable = RUN.invulnerableSeconds;
  game.lives -= 1;
  farmerGain(game.farmer, sounds);
  sounds.stumble();
  if (game.lives <= 0 || game.farmer.gap <= 0) {
    endRun(game, 'caught', sounds);
  }
}

// One fixed step of the run, driven by the live input or by the
// screenshot autopilot. `input` carries jumpPressed() and hideHeld().
export function stepGame(game, dt, input, sounds) {
  if (game.screen !== SCREEN_PLAY || game.paused) return;
  const turkey = game.turkey;
  const world = game.world;
  game.time += dt;

  // Hiding freezes the chase: the world holds still while the farmer
  // searches the haystack, then the run resumes.
  if (turkey.hidden) {
    turkeyUpdate(turkey, dt, 0);
    farmerUpdate(game.farmer, dt, turkey, 0, sounds);
    return;
  }

  game.speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + game.distance * RUN.speedPerMetre);
  game.distance += (game.speed * dt) / 10;
  game.stage = stageFor(game.distance);
  world.distance = game.distance;
  worldUpdate(world, dt, game.speed, () => farmerCorner(game.farmer, turkey));

  if (input.jumpPressed()) turkeyJump(turkey, sounds);
  if (input.hideHeld()) {
    const haystack = nearbyHaystack(world, turkey);
    if (haystack && turkey.grounded) {
      turkeyHide(turkey, haystack, sounds);
      farmerSearch(game.farmer);
      game.hides += 1;
      game.score += RUN.hideBonus;
    }
  }
  turkeyUpdate(turkey, dt, game.speed);

  const turkeyBox = { x: turkey.x, y: turkey.y, width: turkey.width, height: turkey.height };
  for (const ob of world.obstacles) {
    if (ob.hit) continue;
    // A haystack is a hiding place, not a hazard: the turkey slips
    // behind it (or ducks inside it) instead of tripping over it.
    if (ob.kind === 'haystack') continue;
    const box = obstacleHitbox(ob);
    if (!overlaps(turkeyBox, box)) continue;
    if (ob.kind === 'corn') {
      ob.hit = true;
      game.corn += 1;
      game.score += RUN.cornScore;
      sounds.pickup();
      continue;
    }
    ob.hit = true;
    stumble(game, sounds);
    if (game.screen !== SCREEN_PLAY) return;
  }

  // Cornered: in the kitchen the farmer slips ahead and crouches across
  // the way out. Jump over him — running into him is a stumble.
  if (game.farmer.mode === 'corner' && turkey.invulnerable <= 0) {
    const farmerBox = { x: game.farmer.cornerX, y: VIEW.groundY - 95, width: 80, height: 95 };
    if (overlaps(turkeyBox, farmerBox)) {
      stumble(game, sounds);
      if (game.screen !== SCREEN_PLAY) return;
    }
  }

  farmerUpdate(game.farmer, dt, turkey, game.speed, sounds);
  if (game.farmer.gap <= 0) {
    game.lives -= 1;
    farmerReset(game.farmer);
    turkey.invulnerable = RUN.invulnerableSeconds;
    sounds.stumble();
    if (game.lives <= 0) {
      endRun(game, 'caught', sounds);
      return;
    }
  }

  game.score = Math.floor(game.distance) + game.corn * RUN.cornScore + game.hides * RUN.hideBonus;
  if (game.distance >= RUN.escapeDistance) endRun(game, 'escaped', sounds);
}

// Draw the current screen: backdrop, hazards, farmer, turkey, then the HUD
// or the title/end panel on top.
export function renderGame(ctx, game) {
  const { width, height } = VIEW;
  ctx.clearRect(0, 0, width, height);
  drawBackground(ctx, game.stage, game.world.scroll, game.time);
  for (const ob of game.world.obstacles) {
    if (ob.kind !== 'haystack') drawObstacle(ctx, ob, game.time);
  }
  if (game.screen === SCREEN_TITLE) {
    // The title panel first, then the turkey and the farmer in front of it,
    // so the bird is the first thing the eye finds.
    drawTitle(ctx, game, game.time);
    drawFarmer(ctx, game.farmer, game.turkey, game.time);
    drawTurkey(ctx, game.turkey, game.time);
    return;
  }
  drawFarmer(ctx, game.farmer, game.turkey, game.time);
  drawTurkey(ctx, game.turkey, game.time);
  // Haystacks last, so the turkey slips behind them when it runs past.
  for (const ob of game.world.obstacles) {
    if (ob.kind === 'haystack') drawObstacle(ctx, ob, game.time);
  }
  if (game.screen === SCREEN_PLAY) {
    drawHud(ctx, game);
    if (game.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(30,20,12,0.7)';
      ctx.fillRect(0, height / 2 - 40, width, 80);
      ctx.fillStyle = '#ffe3a3';
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — press P to run on', width / 2, height / 2 + 12);
      ctx.restore();
    }
  } else if (game.screen === SCREEN_END) {
    drawHud(ctx, game);
    drawEnd(ctx, game);
  }
}

// Boot: wire the canvas, the input and the loop. A ?scene=title|play|end
// query hands the frame to the screenshot driver instead of the live loop.
export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 7);
  const game = createGame(seed);
  const sounds = createSoundBank();
  const input = createInput(canvas);

  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  const scene = params.get('scene');
  if (scene) {
    import('./shots.js').then(({ driveScene }) => driveScene(game, scene, sounds, ctx));
    return { game, sounds };
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;
    // stepGame advances time while playing; menus advance it here so the
    // title pulse and the clouds keep moving.
    if (game.screen !== SCREEN_PLAY) game.time += dt;
    sounds.unlock();

    if (input.mutePressed()) {
      const muted = sounds.toggleMute();
      if (!muted && game.screen === SCREEN_PLAY) sounds.startMusic();
    }

    if (game.screen === SCREEN_TITLE) {
      if (input.startPressed()) {
        resetRun(game, seed);
        sounds.unlock();
        sounds.startMusic();
        sounds.gobble();
      }
    } else if (game.screen === SCREEN_PLAY) {
      if (input.pausePressed()) game.paused = !game.paused;
      stepGame(game, dt, input, sounds);
    } else if (game.screen === SCREEN_END) {
      if (input.restartPressed()) {
        resetRun(game, seed);
        sounds.startMusic();
        sounds.gobble();
      }
    }

    renderGame(ctx, game);
    input.consume();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { game, sounds };
}

boot();
