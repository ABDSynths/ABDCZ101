/**
 * ABDCZ101 -- ui/czHistory.js
 * Shared HistoryManager over a generic parameter snapshot: Undo/Redo with
 * drag coalescing (50 steps / 350 ms) plus the Compare A/B slots.
 */

import { createHistoryManager } from '@abdsynths/shared/utils';

export const HISTORY_MAX_STEPS = 50;
export const HISTORY_COALESCE_MS = 350;

/**
 * @param {{
 *   capture: () => (object|string|null),
 *   restore?: (state: any) => void,
 *   maxSteps?: number,
 *   coalesceMs?: number,
 * }} options
 */
export function createCzHistory(options = {}) {
  const manager = createHistoryManager({
    maxSteps: options.maxSteps ?? HISTORY_MAX_STEPS,
    coalesceMs: options.coalesceMs ?? HISTORY_COALESCE_MS,
  });
  const capture = options.capture || (() => null);
  const restore = options.restore || (() => {});
  let current = null;

  function init() {
    current = capture();
    if (current != null) manager.init(current);
    return current;
  }

  function record(label = 'change', coalesceKey = null) {
    const snapshot = capture();
    if (snapshot == null) return false;
    if (current == null) {
      init();
      return false;
    }
    if (!manager.push(snapshot, label, { coalesceKey })) return false;
    current = snapshot;
    return true;
  }

  function apply(result) {
    if (!result) return false;
    current = result.state;
    restore(result.state);
    return true;
  }

  const undo = () => apply(manager.undo());
  const redo = () => apply(manager.redo());

  /** Toggles between Compare A and B, restoring the target slot. */
  function compare() {
    if (current == null) init();
    const result = manager.toggleCompare(capture());
    if (!result) return null;
    current = result.state;
    restore(result.state);
    return result.mode;
  }

  function captureBaseline() {
    const baseline = capture();
    current = baseline;
    manager.captureCompareBaseline(baseline);
    return baseline;
  }

  init();

  return {
    manager,
    init,
    record,
    undo,
    redo,
    compare,
    captureBaseline,
    snapshot: () => current,
    getStatus: () => manager.getStatus(),
    getCompareMode: () => manager.getStatus().compareMode,
    onChange: (cb) => manager.onChange(cb),
  };
}
