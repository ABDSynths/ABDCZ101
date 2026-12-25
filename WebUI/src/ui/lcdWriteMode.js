// Write + Compare modes (extracted de lcdPanel.js).
// pushEnvelopesToEngine / restoreEnvelopesToState viven en
// parts/lcdWriteMode-envelopes.js para mantener este archivo < 200 líneas.
import { PARAMETER_REGISTRY, rawToNormalized } from '../contracts/registry.gen.js';
import {
  LCD_NAME_MAX_LEN as LCD_NAME_MAX_LEN_CONST,
  LCD_NAME_CHARS as LCD_NAME_CHARS_CONST,
  seedLcdName,
  formatLcdName,
  cycleLcdChar,
} from '../contracts/lcdName.js';
import { createCompareManager, createWriteManager } from '../contracts/patchFlow.js';
import { measureLcdChars } from './lcdScroller.js';
import { createEnvelopeOps } from './parts/lcdWriteMode-envelopes.js';

export function createWriteMode(ctx) {
  const {
    lcdLine1,
    lcdLine2,
    selectPresetSlot,
    inputPresetName,
    getAudioEngine,
    getIsAudioStarted,
    sendParameter,
    applyParameterToUI,
    envelopeState,
    ENV_TYPES,
    updateEnvelopeControls,
    redrawEnvelopes,
    getExitSetupMode,
    getUpdateLCD,
    getResetInactivity,
    getStopNormalLcdScroll,
    getShowBnkBadge,
    getHideBnkBadge,
    getRenderBnkBadge,
    getLcdCompareMode,
    setLcdCompareMode,
  } = ctx;

  const exitSetupMode = () => getExitSetupMode()();
  const updateLCD = () => getUpdateLCD()();
  const resetLCDInactivity = () => getResetInactivity()();
  const stopNormalLcdScroll = () => getStopNormalLcdScroll()();
  const showBnkBadge = (corner) => getShowBnkBadge()(corner);
  const hideBnkBadge = () => getHideBnkBadge()();
  const renderBnkBadge = (slot, opts) => getRenderBnkBadge()(slot, opts);

  const {
    pushEnvelopesToEngine,
    restoreEnvelopesToState,
  } = createEnvelopeOps({
    envelopeState,
    ENV_TYPES,
    updateEnvelopeControls,
    redrawEnvelopes,
    getAudioEngine,
  });

  const compareManager = createCompareManager({
    readSnapshot: () => {
      const audioEngine = getAudioEngine();
      const isAudioStarted = getIsAudioStarted();
      if (!audioEngine || !isAudioStarted) return null;
      const params = {};
      PARAMETER_REGISTRY.parameters.forEach((p) => {
        const inputEl = document.getElementById(p.id);
        if (!inputEl) return;
        const rawVal = inputEl.tagName === 'BUTTON'
          ? (inputEl.classList.contains('active') ? 1 : 0)
          : parseFloat(inputEl.value);
        params[p.id] = rawToNormalized(p.id, rawVal);
      });
      return {
        slot: parseInt(selectPresetSlot?.value || 0),
        params,
        envelopes: JSON.parse(JSON.stringify(envelopeState)),
      };
    },
    loadSaved: (slot) => {
      const audioEngine = getAudioEngine();
      audioEngine.loadPreset(slot, PARAMETER_REGISTRY.parameters.map((p) => p.id));
    },
    restore: (snap) => {
      Object.entries(snap.params).forEach(([id, norm]) => {
        sendParameter(id, norm);
        applyParameterToUI(id, norm);
      });
      restoreEnvelopesToState(snap.envelopes);
      pushEnvelopesToEngine(snap.envelopes);
    },
  });

  const WRITE_SLOT_COUNT = 64;
  const LCD_NAME_MAX_LEN = LCD_NAME_MAX_LEN_CONST;
  const LCD_NAME_CHARS = LCD_NAME_CHARS_CONST;

  const writeManager = createWriteManager({
    slotCount: WRITE_SLOT_COUNT,
    nameMaxLen: LCD_NAME_MAX_LEN,
    getCurrentSlot: () => {
      const v = parseInt(selectPresetSlot?.value || 0);
      return Number.isNaN(v) ? 0 : v;
    },
    seedName: (slot) => {
      const current = (inputPresetName?.value || '').trim() || `Slot ${slot + 1}`;
      return seedLcdName(current);
    },
    sanitizeName: (raw) => seedLcdName(raw),
    cycleChar: (name, cursor, isUp) => cycleLcdChar(name, cursor, isUp),
    savePreset: (index, name) => {
      const audioEngine = getAudioEngine();
      if (!audioEngine) return false;
      audioEngine.savePreset(index, name);
      return true;
    },
  });

  function enterCompare() {
    stopNormalLcdScroll();
    exitSetupMode(); // Compare takes over the LCD: unpress SET
    return compareManager.enter();
  }

  function exitCompare() {
    compareManager.exit();
  }

  function exitWriteMode() {
    writeManager.exit();
    hideBnkBadge();
  }

  function enterWriteMode() {
    stopNormalLcdScroll();
    exitSetupMode(); // Write flow takes over the LCD: unpress SET
    writeManager.enter();
    setLcdCompareMode(false);
    updateLCD();
    resetLCDInactivity();
  }

  function advanceWriteToName() {
    writeManager.advanceToName();
    updateLCD();
    resetLCDInactivity();
  }

  function confirmWriteSave() {
    const ok = writeManager.commit();
    hideBnkBadge();
    if (!ok) {
      lcdLine1.innerText = "AUDIO OFFLINE";
      lcdLine2.innerText = "INIT WASM FIRST";
      return true;
    }
    return false;
  }

  return {
    compareManager,
    writeManager,
    enterCompare,
    exitCompare,
    exitWriteMode,
    enterWriteMode,
    advanceWriteToName,
    confirmWriteSave,
    pushEnvelopesToEngine,
    restoreEnvelopesToState,
  };
}
