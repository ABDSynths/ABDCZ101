// Hold-to-repeat for the LCD keypad — the pointer/keyboard repetition engine
// lives in @abdsynths/shared (Components/Controls/HoldRepeat.js). CZ keeps its
// native LCD keypad timings (LCDKeypad::setRepeatSpeed(400, 60)), disables the
// shared acceleration curve and adds the click fallback used by keyboard or
// synthetic activation, so a real tap never double-fires.

import { attachHoldRepeat as attachSharedHoldRepeat } from '@abdsynths/shared/components/Controls/HoldRepeat.js';

export const HOLD_REPEAT_INITIAL_MS = 400;
export const HOLD_REPEAT_INTERVAL_MS = 60;

export function attachHoldRepeat(el, fire, options = {}) {
  if (!el || typeof fire !== 'function') return () => {};

  const repeat = options.repeat ?? HOLD_REPEAT_INTERVAL_MS;
  let lastPress = Number.NEGATIVE_INFINITY;

  const stop = attachSharedHoldRepeat(el, fire, {
    initialDelayMs: options.initial ?? HOLD_REPEAT_INITIAL_MS,
    repeatIntervalMs: repeat,
    minIntervalMs: repeat,
    accelerate: false,
    onStart: () => { lastPress = Date.now(); },
  });

  const onClick = () => {
    if (Date.now() - lastPress < 250) return;
    fire();
  };

  el.addEventListener('click', onClick);
  return () => {
    stop();
    el.removeEventListener('click', onClick);
  };
}
