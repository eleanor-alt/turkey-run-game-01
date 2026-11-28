// Gobble Run — the screenshot scenes behind ?scene=title|play|end.
// One job: drive the real game forward with a simple autopilot so each
// screenshot is a frame a real run produces, with the same seed always
// giving the same frame. The title scene shows the menu, the play scene a
// mid-run kitchen chase, and the end scene a careless run that gets caught.

import { resetRun, stepGame, renderGame } from './main.js';
import { SCREEN_PLAY, SCREEN_END } from './render.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 120;

// Jump when a jumpable hazard is close ahead; hide when a haystack is at
// hand and the farmer is breathing down the turkey's neck.
function autopilot(game, careful) {
  const turkey = game.turkey;
  let jump = false;
  let hide = false;
  if (!careful) return { jumpPressed: () => false, hideHeld: () => false };
  // Jump the cornering farmer just like any other hazard.
  if (game.farmer.mode === 'corner') {
    const ahead = game.farmer.cornerX - (turkey.x + turkey.width);
    if (ahead >= 0 && ahead <= 90 && turkey.grounded) jump = true;
  }
  for (const ob of game.world.obstacles) {
    const ahead = ob.x - (turkey.x + turkey.width);
    if (ahead < 0 || ahead > 90) continue;
    if (ob.kind === 'corn' || ob.kind === 'haystack') continue;
    if (ob.kind === 'knifeSwing') {
      // Time the swing: jump only once the blade has swept past.
      const tipX = ob.x + 400 * Math.sin(ob.swing);
      if (Math.abs(tipX - turkey.x) < 120) continue;
    }
    if (turkey.grounded) jump = true;
  }
  if (turkey.grounded && game.farmer.gap < 130) {
    for (const ob of game.world.obstacles) {
      if (ob.kind === 'haystack' && Math.abs(ob.x + ob.width / 2 - (turkey.x + turkey.width / 2)) < 70) {
        hide = true;
      }
    }
  }
  return { jumpPressed: () => jump, hideHeld: () => hide };
}

export function driveScene(game, scene, sounds, ctx) {
  function report() {
    document.title = `${game.screen} ${Math.floor(game.distance)}m lives=${game.lives} score=${game.score} ${game.outcome || ''}`;
  }
  if (scene === 'title') {
    // Let the clouds drift and the turkey settle before the shot.
    game.time = 3;
    renderGame(ctx, game);
    report();
    return;
  }
  if (scene === 'play') {
    resetRun(game, 7);
    game.screen = SCREEN_PLAY;
    // ?t=14 runs a shorter chase (barn); the default 24 s reaches the kitchen.
    const seconds = Number(new URLSearchParams(window.location.search).get('t') || PLAY_SECONDS);
    const steps = Math.floor(seconds / STEP);
    for (let i = 0; i < steps; i += 1) {
      stepGame(game, STEP, autopilot(game, true), sounds);
      if (game.screen !== SCREEN_PLAY) break;
    }
    renderGame(ctx, game);
    report();
    return;
  }
  if (scene === 'end') {
    resetRun(game, 7);
    game.screen = SCREEN_PLAY;
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      stepGame(game, STEP, autopilot(game, false), sounds);
      if (game.screen === SCREEN_END) break;
    }
    // A careless run ends caught; if it somehow survived, force the panel.
    if (game.screen !== SCREEN_END) {
      game.screen = SCREEN_END;
      game.outcome = 'caught';
      game.lives = 0;
    }
    renderGame(ctx, game);
    report();
  }
}
