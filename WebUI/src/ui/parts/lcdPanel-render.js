// LCD panel — LCD render (updateLCD) (part of lcdPanel.js).
// Receives a render context built by createLcdPanel so the shared state and
// mode APIs stay in one module while the paint logic lives here.
import { PARAM_MAP } from '../../contracts/registry.gen.js';
import { activeMenuParameters } from './lcdPanel-state.js';

export const syncLCDBlink = (lcdState) => {
  const display = document.getElementById('lcd-display');
  if (!display) return;
  display.classList.toggle('lcd-blink', lcdState.lcdCompareMode);
};

export const updateLCD = ({
  lcdLine1,
  lcdLine2,
  lcdState,
  modeApis,
  writeManager,
  compareManager,
  renderBnkLcd,
  renderMdlLcd,
  showBnkBadge,
  hideBnkBadge,
  renderBnkBadge,
  MENU_PARAMETERS,
  activeMenuParameters,
  selectPresetSlot,
  inputPresetName,
  getAuthKeyTrackLcdValue,
  getLcdRawValue,
  measureLcdChars,
  formatLcdName,
  PARAM_MAP,
  scrollers,
  menuLine1,
  menuLine2,
  normalLine2,
}) => {
  if (!lcdLine1 || !lcdLine2) return;
  syncLCDBlink(lcdState);

  const lcdBnkMode = modeApis.bnk.getLcdBnkMode();
  const lcdMdlMode = modeApis.mdl.getLcdMdlMode();

  const renderingNormalReadout =
    lcdState.lcdMenuIndex === -1 && !lcdState.lcdCompareMode && !lcdBnkMode && !lcdMdlMode && !writeManager.isActive;
  if (!renderingNormalReadout) scrollers.stopNormalLcdScroll();
  const renderingMenuReadout =
    lcdState.lcdMenuIndex !== -1 && !lcdState.lcdCompareMode && !lcdBnkMode && !lcdMdlMode && !writeManager.isActive;
  if (!renderingMenuReadout) {
    menuLine1.stop();
    menuLine2.stop();
  }

  if (!lcdBnkMode && !writeManager.isActive && !lcdState.lcdCompareMode) hideBnkBadge();

  if (lcdState.lcdCompareMode) {
    lcdLine1.innerText = "   COMPARING    ";
    lcdLine2.innerText = "   ..SOUND..    ";
    const cmpSlot = compareManager.slot;
    if (cmpSlot != null) {
      showBnkBadge();
      renderBnkBadge(cmpSlot + 1);
    }
    return;
  }
  if (lcdBnkMode) {
    renderBnkLcd();
    return;
  }
  if (lcdMdlMode) {
    renderMdlLcd();
    return;
  }
  if (writeManager.isActive) {
    const ws = writeManager.state;
    showBnkBadge('bottom-left');
    if (ws.phase === 'name') {
      const hint = "WRITE: NAME SET";
      lcdLine1.innerText = measureLcdChars(lcdLine1) >= hint.length ? hint : "WRITE: NAME";
      lcdLine2.innerText = formatLcdName(ws.name, ws.cursor);
    } else {
      const slotText = selectPresetSlot && selectPresetSlot.options[ws.targetSlot]
        ? (selectPresetSlot.options[ws.targetSlot].text.split(': ')[1] || "Empty")
        : "Empty";
      lcdLine1.innerText = "WRITE: SELECT SLOT";
      lcdLine2.innerText = `SLOT ${String(ws.targetSlot + 1).padStart(2, '0')} ${slotText.toUpperCase()}`;
    }
    renderBnkBadge(ws.targetSlot + 1, { warnOccupiedSlot: true });
    return;
  }
  if (lcdState.lcdMenuIndex === -1) {
    const activeSlot = parseInt(document.getElementById('select-preset-slot')?.value || 0) + 1;
    const activeName = document.getElementById('input-preset-name')?.value || "Init User";
    lcdLine1.innerText = `PRG: ${activeSlot}`;
    normalLine2.set(activeName.toUpperCase());
    return;
  }

  const menuList = activeMenuParameters();
  if (lcdState.lcdMenuIndex < 0 || lcdState.lcdMenuIndex >= menuList.length) {
    lcdState.lcdMenuIndex = menuList.length > 0 ? 0 : -1;
  }
  const param = activeMenuParameters()[lcdState.lcdMenuIndex];
  if (!param) return;
  if (param.computed) {
    // Computed read-only entry (AUTH K-TRACK): value derived from the free
    // matrix at display time, like the native "K-TRACK DCW/PIT" readouts.
    menuLine1.set(param.name);
    menuLine2.set(getAuthKeyTrackLcdValue());
    return;
  }
  if (param.uiSetting) {
    menuLine1.set(param.name);
    const val = param.id === 'LCD_SCROLL_SPEED' ? getScrollSpeed() : getScrollPause();
    menuLine2.set(`${val} ${param.unit || ''}`.trim().toUpperCase());
    return;
  }
  const inputEl = document.getElementById(param.id);
  if (!inputEl) {
    menuLine1.set(param.name);
    const raw = getLcdRawValue(param.id);
    if (param.type === 'choice' && param.choices && param.choices[raw] != null) {
      menuLine2.set(String(param.choices[raw]).toUpperCase());
    } else {
      menuLine2.set(`${raw} ${param.unit || ''}`.trim().toUpperCase());
    }
    return;
  }

  menuLine1.set(param.name);

  if (param.type === 'choice') {
    const val = parseInt(inputEl.value || 0);
    if (inputEl.tagName === 'BUTTON') {
      const isActive = inputEl.classList.contains('active');
      menuLine2.set(isActive ? "ON" : "OFF");
    } else {
      menuLine2.set(((param.choices && param.choices[val]) || val).toString().toUpperCase());
    }
  } else if (param.type === 'int') {
    const val = parseInt(inputEl.value || 0);
    menuLine2.set(`${val} ${param.unit || ''}`.trim().toUpperCase());
  } else {
    const val = parseFloat(inputEl.value || 0);
    menuLine2.set(`${val.toFixed(2)} ${param.unit || ''}`.trim().toUpperCase());
  }
};
