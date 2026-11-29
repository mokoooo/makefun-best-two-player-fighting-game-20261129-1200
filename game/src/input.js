// Keyboard input for both fighters on one keyboard, plus the title-screen keys.
// Held keys drive movement and blocking; attack and jump keys are edges (one press = one
// action), so holding punch does not jab forever. Arrow keys and Space are prevented from
// scrolling the page.
//
//   Player 1 (Ash): A/D move, W jump, S block, F jab, G kick, H special.
//   Player 2 (Fern): Left/Right move, Up jump, Down block, K jab, L kick, ; special.
//   Both: Enter or click starts, R restarts after a match, P pauses.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_PAUSE = 4;

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};

const SCROLL_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

function emptyPad() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;

  function onKeyDown(event) {
    if (SCROLL_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', () => { actions |= ACTION_CONFIRM; });

  function pad(keys) {
    const p = emptyPad();
    p.left = held.has(keys.left);
    p.right = held.has(keys.right);
    p.block = held.has(keys.block);
    p.jump = pressed.has(keys.jump);
    p.jab = pressed.has(keys.jab);
    p.kick = pressed.has(keys.kick);
    p.special = pressed.has(keys.special);
    return p;
  }

  return {
    /** The two pads for this frame's world step; edges are consumed on read. */
    takePads() {
      const pads = [pad(P1_KEYS), pad(P2_KEYS)];
      pressed.clear();
      return pads;
    },
    /** One-shot actions (confirm / restart / pause) since the last read. */
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    /** Test hook: pretend a key is held / pressed without a real keyboard. */
    inject(code, down) {
      if (down) { held.add(code); pressed.add(code); }
      else held.delete(code);
    },
  };
}
