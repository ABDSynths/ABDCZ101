/**
 * ABDCZ101 -- ui/czKeyboard.js
 * Collapsible CZ keybed: enables the shared chevron and persists the state
 * across reloads. The host strip keeps its 180px contract until collapsed.
 */

import '../styles/keyboard-collapse.css';

export const KEYBOARD_COLLAPSE_KEY = 'abdsynths.keyboardCollapsed';
export const COLLAPSED_CLASS = 'keyboard-collapsed';

function readCollapsed(storage) {
  try {
    return storage?.getItem?.(KEYBOARD_COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeCollapsed(storage, collapsed) {
  try {
    storage?.setItem?.(KEYBOARD_COLLAPSE_KEY, collapsed ? '1' : '0');
  } catch { /* storage unavailable */ }
}

/**
 * Options to spread into the shared keyboard `config`.
 * @param {{storage?: Storage, host?: Element}} [options]
 */
export function keyboardCollapseOptions(options = {}) {
  const storage = options.storage
    || (typeof localStorage !== 'undefined' ? localStorage : null);
  const collapsed = readCollapsed(storage);

  const syncHost = (next) => {
    const host = options.host;
    if (!host || !host.classList) return;
    host.classList.toggle(COLLAPSED_CLASS, !!next);
  };
  if (collapsed) syncHost(true);

  return {
    enableCollapse: true,
    collapsed,
    onCollapseChange: (next) => {
      writeCollapsed(storage, !!next);
      syncHost(next);
    },
  };
}

export function resetKeyboardCollapse(storage = null) {
  writeCollapsed(storage || (typeof localStorage !== 'undefined' ? localStorage : null), false);
}
