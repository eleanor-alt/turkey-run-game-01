// Gobble Run — keyboard and mouse input.
// One job: turn keys and clicks into the few intents the game understands
// (jump, hide, start, restart, pause, mute) and keep them edge-triggered.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let pointerDown = false;
  let pointerPressed = false;

  function codeOf(event) {
    return event.code || event.key;
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(codeOf(event));
    keys.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => keys.delete(codeOf(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pointerDown = true;
    pointerPressed = true;
  });
  window.addEventListener('pointerup', () => {
    pointerDown = false;
  });

  return {
    // Held down this frame.
    jumpHeld() {
      return keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || pointerDown;
    },
    hideHeld() {
      return keys.has('ArrowDown') || keys.has('KeyS');
    },
    // Went down since the last frame was consumed.
    jumpPressed() {
      return pressed.has('Space') || pressed.has('ArrowUp') || pressed.has('KeyW') || pointerPressed;
    },
    // Any key at all, for "press any key" prompts.
    anyPressed() {
      return pressed.size > 0 || pointerPressed;
    },
    startPressed() {
      return pressed.has('Enter') || pressed.has('Space') || pointerPressed;
    },
    restartPressed() {
      return pressed.has('KeyR') || pressed.has('Enter') || pointerPressed;
    },
    pausePressed() {
      return pressed.has('KeyP') || pressed.has('Escape');
    },
    mutePressed() {
      return pressed.has('KeyM');
    },
    // Call once per frame after the game has read the intents.
    consume() {
      pressed.clear();
      pointerPressed = false;
    },
  };
}
