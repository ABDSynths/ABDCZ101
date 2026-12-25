// Compare A/B and Write-mode managers — the canonical implementation lives in
// @abdsynths/shared (Utils/PatchFlow.js): the same deps-injected state machines
// used by the rest of the suite. Re-exported under the legacy local path so
// app.js, the LCD keypad flow and the tests keep importing unchanged.
//
//   createCompareManager(deps) — enter()/exit()/clear(), `isActive`, `slot`
//   createWriteManager(deps)   — WRT -> slot -> name -> commit, plus setName(),
//                                cycleSlot(), moveCursor(), cycleChar().
//
// DOM/engine side effects stay injected through `deps` (readSnapshot,
// loadSaved, restore, seedName, sanitizeName, savePreset, ...).

export {
  createCompareManager,
  createWriteManager,
} from '@abdsynths/shared/utils';
