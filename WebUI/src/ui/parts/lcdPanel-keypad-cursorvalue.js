import { rawToNormalized } from '../../contracts/registry.gen.js';
export const setupKeypadCursorValue = ({
  btnCurLeft,
  btnCurRight,
  btnValUp,
  btnValDown,
  attachHoldRepeat,
  lcdMdlModeActive,
  resetLCDInactivity,
  lcdState,
  activeMenuParameters,
  getLcdRawValue,
  sendParameter,
  getScrollSpeed,
  getScrollPause,
  setScrollSetting,
  menuLine1,
  menuLine2,
  normalLine2,
  mdlLine1,
  bnkLine1,
  bnkLine2,
  getPushUndo,
}) => {
  const pushUndo = (...args) => getPushUndo()(...args);
  const modifyMenuValue = (isUp) => {
    if (lcdMdlModeActive()) {
      cycleModel(isUp ? 1 : -1);
      resetLCDInactivity();
      return;
    }
    if (lcdBnkModeActive()) {
      cycleBank(isUp ? 1 : -1);
      resetLCDInactivity();
      return;
    }
    if (writeManager.isActive) {
      if (writeManager.state.phase === 'name') {
        writeManager.cycleChar(isUp);
      } else {
        writeManager.cycleSlot(isUp);
      }
      updateLCD();
      resetLCDInactivity();
      return;
    }
    if (lcdState.lcdMenuIndex === -1) return;
    const param = activeMenuParameters()[lcdState.lcdMenuIndex];
    if (param.computed) {
      updateLCD();
      resetLCDInactivity();
      return;
    }
    if (param.uiSetting) {
      const min = param.min !== undefined ? param.min : 0;
      const max = param.max !== undefined ? param.max : 100;
      const step = param.step || 1;
      const key = param.id === 'LCD_SCROLL_SPEED' ? 'speed' : 'pause';
      const cur = key === 'speed' ? getScrollSpeed() : getScrollPause();
      const val = isUp ? Math.min(max, cur + step) : Math.max(min, cur - step);
      setScrollSetting(key, val);
      [bnkLine1, bnkLine2, normalLine2, menuLine1, menuLine2, mdlLine1].forEach(s => s.restart());
      updateLCD();
      resetLCDInactivity();
      return;
    }
    const inputEl = document.getElementById(param.id);
    if (!inputEl) {
      const cur = getLcdRawValue(param.id);
      const step = param.step || 1;
      let val;
      if (param.type === 'choice') {
        const maxVal = param.choices.length - 1;
        val = isUp ? Math.min(maxVal, cur + 1) : Math.max(0, cur - 1);
      } else {
        const min = param.min !== undefined ? param.min : 0;
        const max = param.max !== undefined ? param.max : 100;
        val = isUp ? Math.min(max, cur + step) : Math.max(min, cur - step);
      }
      lcdState.lcdParamRawValues = lcdState.lcdParamRawValues || {};
      lcdState.lcdParamRawValues[param.id] = val;
      sendParameter(param.id, rawToNormalized(param.id, val));
      updateLCD();
      resetLCDInactivity();
      return;
    }
    if (inputEl.tagName === 'BUTTON') {
      const wasActive = inputEl.classList.contains('active');
      inputEl.click();
      const isActive = inputEl.classList.contains('active');
      if (wasActive !== isActive) pushUndo();
      updateLCD();
      resetLCDInactivity();
      return;
    }
    let val = parseFloat(inputEl.value || 0);
    const step = param.step || 1;
    if (param.type === 'choice') {
      const maxVal = param.choices.length - 1;
      val = isUp ? Math.min(maxVal, val + 1) : Math.max(0, val - 1);
    } else {
      const min = param.min !== undefined ? param.min : 0;
      const max = param.max !== undefined ? param.max : 100;
      val = isUp ? Math.min(max, val + step) : Math.max(min, val - step);
    }

    if (val !== parseFloat(inputEl.value || 0)) {
      pushUndo();
      inputEl.value = val;
      inputEl.dispatchEvent(new Event('input'));
      inputEl.dispatchEvent(new Event('change'));
    }

    updateLCD();
    resetLCDInactivity();
  };

  if (btnCurLeft) {
    attachHoldRepeat(btnCurLeft, () => {
      if (lcdMdlModeActive()) {
        cycleModel(-1); // previous model
        resetLCDInactivity();
        return;
      }
      if (lcdBnkModeActive()) {
        cyclePatch(-1);
        resetLCDInactivity();
        return;
      }
      if (writeManager.isActive) {
        if (writeManager.state.phase === 'name') {
          writeManager.moveCursor(-1);
        } else {
          exitWriteMode();
        }
        updateLCD();
        resetLCDInactivity();
        return;
      }
      lcdState.lcdCompareMode = false;
      const menuList = activeMenuParameters();
      if (lcdState.lcdMenuIndex === -1) {
        lcdState.lcdMenuIndex = menuList.length - 1;
      } else {
        lcdState.lcdMenuIndex = (lcdState.lcdMenuIndex - 1 + menuList.length) % menuList.length;
      }
      updateLCD();
      resetLCDInactivity();
    });
  }

  if (btnCurRight) {
    attachHoldRepeat(btnCurRight, () => {
      if (lcdMdlModeActive()) {
        cycleModel(1); // next model
        resetLCDInactivity();
        return;
      }
      if (lcdBnkModeActive()) {
        cyclePatch(1); // next patch
        resetLCDInactivity();
        return;
      }
      if (writeManager.isActive) {
        if (writeManager.state.phase === 'name') {
          writeManager.moveCursor(1);
        } else {
          exitWriteMode();
        }
        updateLCD();
        resetLCDInactivity();
        return;
      }
      lcdState.lcdCompareMode = false;
      const menuList = activeMenuParameters();
      if (lcdState.lcdMenuIndex === -1) {
        lcdState.lcdMenuIndex = 0;
      } else {
        lcdState.lcdMenuIndex = (lcdState.lcdMenuIndex + 1) % menuList.length;
      }
      updateLCD();
      resetLCDInactivity();
    });
  }

  if (btnValUp) {
    attachHoldRepeat(btnValUp, () => {
      modifyMenuValue(true);
    });
  }

  if (btnValDown) {
    attachHoldRepeat(btnValDown, () => {
      modifyMenuValue(false);
    });
  }

  return { modifyMenuValue };
};
