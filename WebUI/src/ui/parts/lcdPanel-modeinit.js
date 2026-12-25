// LCD panel — mode factory wiring (part of lcdPanel.js).
// Creates the four mode factories (BNK, MDL, Write, Setup) with shared lazy
// getters so cross-mode calls resolve at call time regardless of creation
// order. Returns the assembled mode APIs plus the ctx object.
import { createBnkMode } from '../lcdBnkMode.js';
import { createMdlMode } from '../lcdMdlMode.js';
import { createWriteMode } from '../lcdWriteMode.js';
import { createSetupMode } from '../lcdSetupMode.js';
import { modeApis, apiRefs, ctx, lcdState } from './lcdPanel-state.js';

export const initModes = (deps, scrollers) => {
  const {
    lcdLine1,
    lcdLine2,
    selectPresetSlot,
    inputPresetName,
    getAudioEngine,
    getIsAudioStarted,
    getBankLib,
    sendParameter,
    applyParameterToUI,
    openNameEditor,
    activeBank,
    activateBank,
    loadSavedPresetSlot,
    loadPresetSlot,
    envelopeState,
    ENV_TYPES,
    updateEnvelopeControls,
    redrawEnvelopes,
  } = deps;

  const { bnkLine1, bnkLine2 } = scrollers;

  const common = {
    lcdLine1,
    lcdLine2,
    selectPresetSlot,
    getBankLib,
    activeBank,
    activateBank,
    loadSavedPresetSlot,
    loadPresetSlot,
    getExitMdlMode: () => modeApis.mdl && modeApis.mdl.exitMdlMode,
    getExitSetupMode: () => modeApis.setup && modeApis.setup.exitSetupMode,
    getExitWriteMode: () => modeApis.write && modeApis.write.exitWriteMode,
    getUpdateLCD: () => apiRefs.updateLCD(),
    getResetInactivity: () => apiRefs.resetLCDInactivity(),
    getStopNormalLcdScroll: scrollers.stopNormalLcdScroll,
    getLcdCompareMode: () => lcdState.lcdCompareMode,
    setLcdCompareMode: (v) => {
      lcdState.lcdCompareMode = v;
    },
  };

  modeApis.bnk = createBnkMode({ ...common, bnkLine1, bnkLine2 });
  modeApis.mdl = createMdlMode({
    ...common,
    bnkLine1,
    bnkLine2,
    inputPresetName,
    getExitBnkMode: () => modeApis.bnk && modeApis.bnk.exitBnkMode,
  });
  modeApis.write = createWriteMode({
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
    getExitSetupMode: () => modeApis.setup && modeApis.setup.exitSetupMode,
    getUpdateLCD: () => apiRefs.updateLCD(),
    getResetInactivity: () => apiRefs.resetLCDInactivity(),
    getStopNormalLcdScroll: scrollers.stopNormalLcdScroll,
    getShowBnkBadge: () => modeApis.bnk && modeApis.bnk.showBnkBadge,
    getHideBnkBadge: () => modeApis.bnk && modeApis.bnk.hideBnkBadge,
    getRenderBnkBadge: () => modeApis.bnk && modeApis.bnk.renderBnkBadge,
    getLcdCompareMode: () => lcdState.lcdCompareMode,
    setLcdCompareMode: (v) => {
      lcdState.lcdCompareMode = v;
    },
  });
  modeApis.setup = createSetupMode({
    ...common,
    bnkLine1,
    bnkLine2,
    inputPresetName,
    getExitBnkMode: () => modeApis.bnk && modeApis.bnk.exitBnkMode,
    getExitWriteMode: () => modeApis.write && modeApis.write.exitWriteMode,
  });

  const writeManager = modeApis.write.writeManager;
  const compareManager = modeApis.write.compareManager;

  const renderBnkLcd = modeApis.bnk.renderBnkLcd;
  const hideBnkBadge = modeApis.bnk.hideBnkBadge;
  const showBnkBadge = modeApis.bnk.showBnkBadge;
  const renderBnkBadge = modeApis.bnk.renderBnkBadge;
  const renderMdlLcd = modeApis.mdl.renderMdlLcd;
  const toggleSetupMode = modeApis.setup.toggleSetupMode;
  const exitSetupMode = modeApis.setup.exitSetupMode;
  const exitBnkMode = modeApis.bnk.exitBnkMode;
  const toggleBnkMode = modeApis.bnk.toggleBnkMode;
  const cycleBank = modeApis.bnk.cycleBank;
  const cyclePatch = modeApis.bnk.cyclePatch;
  const exitMdlMode = modeApis.mdl.exitMdlMode;
  const toggleMdlMode = modeApis.mdl.toggleMdlMode;
  const cycleModel = modeApis.mdl.cycleModel;
  const enterWriteMode = modeApis.write.enterWriteMode;
  const exitWriteMode = modeApis.write.exitWriteMode;
  const advanceWriteToName = modeApis.write.advanceWriteToName;
  const confirmWriteSave = modeApis.write.confirmWriteSave;
  const enterCompare = modeApis.write.enterCompare;
  const exitCompare = modeApis.write.exitCompare;

  const lcdBnkModeActive = () => modeApis.bnk.getLcdBnkMode();
  const lcdMdlModeActive = () => modeApis.mdl.getLcdMdlMode();

  return {
    writeManager,
    compareManager,
    renderBnkLcd,
    hideBnkBadge,
    showBnkBadge,
    renderBnkBadge,
    renderMdlLcd,
    toggleSetupMode,
    exitSetupMode,
    exitBnkMode,
    toggleBnkMode,
    cycleBank,
    cyclePatch,
    exitMdlMode,
    toggleMdlMode,
    cycleModel,
    enterWriteMode,
    exitWriteMode,
    advanceWriteToName,
    confirmWriteSave,
    enterCompare,
    exitCompare,
    lcdBnkModeActive,
    lcdMdlModeActive,
    ctx,
    getAudioEngine,
    getIsAudioStarted,
    getPushUndo: deps.getPushUndo,
    sendParameter,
    applyParameterToUI,
    openNameEditor,
    activeBank,
    activateBank,
    loadSavedPresetSlot,
    loadPresetSlot,
    envelopeState,
    ENV_TYPES,
    updateEnvelopeControls,
    redrawEnvelopes,
    lcdLine1,
    lcdLine2,
    selectPresetSlot,
    inputPresetName,
  };
};
