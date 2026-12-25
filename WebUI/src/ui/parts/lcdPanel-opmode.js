// LCD panel — OPERATION_MODE listeners (part of lcdPanel.js).
// Extracted to keep lcdPanel.js under the 199-line limit.
import { syncLCDBlink } from './lcdPanel-render.js';
import { rebuildLcdMenu } from './lcdPanel-sync.js';

export function setupOpModeListeners(lcdState, deps, {
  buildLcdMenu,
  currentOperationMode,
  activeMenuParameters,
  updateLCD,
  syncModePanels,
  syncLCDMode,
}) {
  syncLCDBlink(lcdState);
  const opModeEl = document.getElementById('OPERATION_MODE');
  if (opModeEl) {
    opModeEl.addEventListener('input', () => {
      syncModePanels();
      syncLCDMode();
      rebuildLcdMenu({
        buildLcdMenu,
        currentOperationMode,
        activeMenuParameters,
        updateLCD,
        lcdState,
      });
      deps.applyModernMatrixSeeds();
    });
    opModeEl.addEventListener('change', () => {
      syncModePanels();
      syncLCDMode();
      rebuildLcdMenu({
        buildLcdMenu,
        currentOperationMode,
        activeMenuParameters,
        updateLCD,
        lcdState,
      });
      deps.applyModernMatrixSeeds();
    });
  }
  syncModePanels();
  syncLCDMode();
}
