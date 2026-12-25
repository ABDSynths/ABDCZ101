// LCD panel — LCD inactivity timeout (part of lcdPanel.js).
export const resetLCDInactivity = ({
  lcdState,
  compareManager,
  exitCompare,
  exitSetupMode,
  exitWriteMode,
  exitBnkMode,
  exitMdlMode,
  updateLCD,
}) => {
  if (lcdState.lcdInactivityTimeout) clearTimeout(lcdState.lcdInactivityTimeout);
  lcdState.lcdInactivityTimeout = setTimeout(() => {
    if (lcdState.lcdCompareMode) exitCompare(); // restore edits before returning to normal
    lcdState.lcdMenuIndex = -1;
    lcdState.lcdCompareMode = false;
    exitSetupMode(); // unpress SET and leave System Mode
    exitWriteMode();
    exitBnkMode();  // unpress BNK and leave Bank Browse mode
    exitMdlMode();  // unpress MDL and leave Model Browse mode
    updateLCD();
  }, 10000); // Revert to program select mode after 10s of inactivity
};
