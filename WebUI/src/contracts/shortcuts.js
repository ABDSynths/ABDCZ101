// Keyboard shortcuts — the canonical declarative registry lives in
// @abdsynths/shared (Utils/Shortcuts.js): native parity (Ctrl/Cmd+Z undo,
// Ctrl/Cmd+Y redo) plus the web/DAW conventions (Shift+Z redo, S, Shift+S, O,
// E, N, comma, I and F1). Re-exported under the legacy local path so app.js,
// liveSysExInspector and the tests keep importing unchanged.
//
// `SHORTCUTS` is the historical alias of the shared `DEFAULT_SHORTCUTS` table;
// `matchShortcut()` also ignores editable targets via `isEditableTarget()`.

export {
  DEFAULT_SHORTCUTS as SHORTCUTS,
  matchShortcut,
  isEditableTarget,
} from '@abdsynths/shared/utils';
