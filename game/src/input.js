// Keyboard and mouse input, read once per frame. Actions are edge-triggered
// (confirm, jump, slide, dash, pause, variant switch) and drained by the loop,
// while `direction` is level-triggered for held keys. Clicking the canvas jumps;
// clicking while sliding is ignored, so a click never double-fires a jump.

export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_SLIDE = 4;
export const ACTION_DASH = 8;
export const ACTION_PAUSE = 16;

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let variantKey = null;
  let muteKey = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      held.add(code);
      press(ACTION_JUMP | ACTION_CONFIRM);
      event.preventDefault();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      held.add(code);
      press(ACTION_SLIDE);
      event.preventDefault();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      press(ACTION_DASH);
    } else if (code === 'KeyP' || code === 'Escape') {
      press(ACTION_PAUSE);
    } else if (code === 'Enter') {
      press(ACTION_CONFIRM);
    } else if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      variantKey = code.slice(-1);
    } else if (code === 'KeyM') {
      muteKey = true;
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    event.preventDefault();
    press(ACTION_JUMP | ACTION_CONFIRM);
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('blur', onBlur);

  return {
    /** Drain the queued edge-triggered actions since the last read. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** A variant key (1/2/3) pressed since the last read, or null. */
    takeVariantKey() {
      const key = variantKey;
      variantKey = null;
      return key;
    },
    /** Whether M was pressed since the last read (sound toggle). */
    takeMuteKey() {
      const hit = muteKey;
      muteKey = false;
      return hit;
    },
    /** True while the slide key is held down. */
    sliding() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('blur', onBlur);
    },
  };
}
