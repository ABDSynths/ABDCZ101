// LCD panel — façade that assembles the extracted parts (< 200 L each).
import { PARAMETER_REGISTRY, PARAM_MAP, rawToNormalized } from '../contracts/registry.gen.js';
import { buildLcdMenu } from '../contracts/lcdMenu.js';
import { formatLcdName } from '../contracts/lcdName.js';
import { attachHoldRepeat } from '../contracts/holdRepeat.js';
import {
  measureLcdChars,
  getScrollSpeed,
  getScrollPause,
  setScrollSetting,
} from './lcdScroller.js';
import {
  lcdState,
  lcdParamRawValues,
  MENU_PARAMETERS,
  currentOperationMode,
  activeMenuParameters,
  getLcdRawValue,
  makeScrollers,
  apiRefs,
  ctx,
  modeApis,
} from './parts/lcdPanel-state.js';
import { initModes } from './parts/lcdPanel-modeinit.js';
import { syncLCDBlink, updateLCD as renderUpdateLCD } from './parts/lcdPanel-render.js';
import { resetLCDInactivity as resetInactivity } from './parts/lcdPanel-inactivity.js';
import { setupKeypadBankMdl } from './parts/lcdPanel-keypad-bankmdl.js';
import { setupKeypadCompareWrite } from './parts/lcdPanel-keypad-comparewrite.js';
import { setupKeypadCursorValue } from './parts/lcdPanel-keypad-cursorvalue.js';
import { setupKeypadSet } from './parts/lcdPanel-keypad-set.js';
import { syncLCDMode, syncModePanels, rebuildLcdMenu } from './parts/lcdPanel-sync.js';
import { setupOpModeListeners } from './parts/lcdPanel-opmode.js';
export function createLcdPanel(deps) {
  const {
    lcdLine1,
    lcdLine2,
    selectPresetSlot,
    inputPresetName,
    getAuthKeyTrackLcdValue,
    getPushUndo,
  } = deps;
  const scrollers = makeScrollers(lcdLine1, lcdLine2);
  const modes = initModes(deps, scrollers);
  const updateLCD = () =>
    renderUpdateLCD({
      lcdLine1,
      lcdLine2,
      lcdState,
      modeApis, // ctx exposes getters/setters for shared flags
      writeManager: modes.writeManager,
      compareManager: modes.compareManager,
      renderBnkLcd: modes.renderBnkLcd,
      renderMdlLcd: modes.renderMdlLcd,
      showBnkBadge: modes.showBnkBadge,
      hideBnkBadge: modes.hideBnkBadge,
      renderBnkBadge: modes.renderBnkBadge,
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
      menuLine1: scrollers.menuLine1,
      menuLine2: scrollers.menuLine2,
      normalLine2: scrollers.normalLine2,
    });
  apiRefs.updateLCD = updateLCD;
  const resetLCDInactivity = () =>
    resetInactivity({
      lcdState,
      compareManager: modes.compareManager,
      exitCompare: modes.exitCompare,
      exitSetupMode: modes.exitSetupMode,
      exitWriteMode: modes.exitWriteMode,
      exitBnkMode: modes.exitBnkMode,
      exitMdlMode: modes.exitMdlMode,
      updateLCD,
    });
  apiRefs.resetLCDInactivity = resetLCDInactivity;
  const {
    btnCompare,
    btnWrite,
    btnCurLeft,
    btnCurRight,
    btnValUp,
    btnValDown,
    btnSet,
    btnBnk,
    btnMdl,
  } = document; // resolved lazily below
  setupKeypadBankMdl({
    btnBnk: document.getElementById('btn-lcd-bnk'),
    btnMdl: document.getElementById('btn-lcd-mdl'),
    toggleBnkMode: modes.toggleBnkMode,
    toggleMdlMode: modes.toggleMdlMode,
    resetLCDInactivity,
  });

  setupKeypadCompareWrite({
    btnCompare: document.getElementById('btn-lcd-compare'),
    btnWrite: document.getElementById('btn-lcd-write'),
    lcdBnkModeActive: modes.lcdBnkModeActive,
    exitBnkMode: modes.exitBnkMode,
    lcdMdlModeActive: modes.lcdMdlModeActive,
    exitMdlMode: modes.exitMdlMode,
    writeManager: modes.writeManager,
    advanceWriteToName: modes.advanceWriteToName,
    confirmWriteSave: modes.confirmWriteSave,
    enterWriteMode: modes.enterWriteMode,
    enterCompare: modes.enterCompare,
    exitCompare: modes.exitCompare,
    updateLCD,
    resetLCDInactivity,
    lcdState,
  });
  setupKeypadCursorValue({
    btnCurLeft: document.getElementById('btn-lcd-cur-left'),
    btnCurRight: document.getElementById('btn-lcd-cur-right'),
    btnValUp: document.getElementById('btn-lcd-val-up'),
    btnValDown: document.getElementById('btn-lcd-val-down'),
    attachHoldRepeat,
    lcdMdlModeActive: modes.lcdMdlModeActive,
    cycleModel: modes.cycleModel,
    lcdBnkModeActive: modes.lcdBnkModeActive,
    cyclePatch: modes.cyclePatch,
    writeManager: modes.writeManager,
    exitWriteMode: modes.exitWriteMode,
    updateLCD,
    resetLCDInactivity,
    lcdState,
    activeMenuParameters,
    PARAM_MAP,
    getLcdRawValue,
    sendParameter: modes.sendParameter,
    getScrollSpeed,
    getScrollPause,
    setScrollSetting,
    menuLine1: scrollers.menuLine1,
    menuLine2: scrollers.menuLine2,
    normalLine2: scrollers.normalLine2,
    mdlLine1: scrollers.mdlLine1,
    bnkLine1: scrollers.bnkLine1,
    bnkLine2: scrollers.bnkLine2,
    getPushUndo: deps.getPushUndo,
  });
  setupKeypadSet({
    btnSet: document.getElementById('btn-lcd-set'),
    toggleSetupMode: modes.toggleSetupMode,
    resetLCDInactivity,
  });
  setupOpModeListeners(lcdState, deps, {
    buildLcdMenu, currentOperationMode, activeMenuParameters,
    updateLCD, syncModePanels, syncLCDMode,
  });
  return {
    updateLCD,
    resetLCDInactivity,
    renderBnkLcd: modes.renderBnkLcd,
    syncLCDMode,
    syncModePanels,
    rebuildLcdMenu: () =>
      rebuildLcdMenu({
        buildLcdMenu,
        currentOperationMode,
        activeMenuParameters,
        updateLCD,
        lcdState,
      }),
    toggleSetupMode: modes.toggleSetupMode,
    exitWriteMode: modes.exitWriteMode,
    activeMenuParameters,
    currentOperationMode,
    compareManager: modes.compareManager,
    writeManager: modes.writeManager,
    normalLine2: scrollers.normalLine2,
    lcdParamRawValues,
    getLcdMenuIndex: () => lcdState.lcdMenuIndex,
    setLcdMenuIndex: (v) => {
      lcdState.lcdMenuIndex = v;
    },
    getLcdCompareMode: () => lcdState.lcdCompareMode,
    setLcdCompareMode: (v) => {
      lcdState.lcdCompareMode = v;
    },
    getLcdSetupMode: () => lcdState.lcdSetupMode,
    getLcdBnkMode: () => modeApis.bnk.getLcdBnkMode(),
    getLcdMdlMode: () => modeApis.mdl.getLcdMdlMode(),
    getMenuParameters: () => MENU_PARAMETERS,
  };
}
