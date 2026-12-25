// LCD panel — keypad listeners: Compare and Write buttons (part of lcdPanel.js).
export const setupKeypadCompareWrite = ({
  btnCompare,
  btnWrite,
  lcdBnkModeActive,
  exitBnkMode,
  lcdMdlModeActive,
  exitMdlMode,
  writeManager,
  advanceWriteToName,
  confirmWriteSave,
  enterWriteMode,
  enterCompare,
  exitCompare,
  updateLCD,
  resetLCDInactivity,
  lcdState,
}) => {
  if (btnCompare) {
    btnCompare.addEventListener('click', () => {
      if (lcdBnkModeActive()) exitBnkMode(); // Compare takes over the LCD
      if (lcdMdlModeActive()) exitMdlMode();
      if (writeManager.isActive) writeManager.exit();
      if (!lcdState.lcdCompareMode) {
        enterCompare(); // A/B swap (LCD-only indication without the engine)
        lcdState.lcdCompareMode = true;
      } else {
        exitCompare();
        lcdState.lcdCompareMode = false;
      }
      updateLCD();
      resetLCDInactivity();
    });
  }

  if (btnWrite) {
    btnWrite.addEventListener('click', () => {
      if (lcdBnkModeActive()) exitBnkMode(); // Write takes over the LCD
      if (lcdMdlModeActive()) exitMdlMode();
      lcdState.lcdCompareMode = false;
      if (writeManager.isActive) {
        // WRT -> slot -> name -> save
        if (writeManager.state.phase === 'slot') {
          advanceWriteToName();
        } else if (writeManager.state.phase === 'name') {
          if (!confirmWriteSave()) updateLCD(); // saved: let onPresetSaved confirm
        }
      } else {
        enterWriteMode();
      }
      resetLCDInactivity();
    });
  }
};
