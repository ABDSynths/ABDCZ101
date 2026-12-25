// LCD panel — shared state, scroller and mode wiring (part of lcdPanel.js).
// Owns the mutable LCD state (lcdState) and the ctx object handed to the
// extracted mode factories. Every other part imports lcdState to read/write
// shared flags; scrollers are created in createLcdPanel with the real lines.
import { PARAMETER_REGISTRY, PARAM_MAP, rawToNormalized } from '../../contracts/registry.gen.js';
import { buildLcdMenu } from '../../contracts/lcdMenu.js';
import { formatLcdName } from '../../contracts/lcdName.js';
import { attachHoldRepeat } from '../../contracts/holdRepeat.js';
import { createLcdScroller } from '../lcdScroller.js';

export const lcdState = {
  lcdMenuIndex: -1, // -1 = Preset Program Mode, >=0 = Parameter Edit Mode
  lcdCompareMode: false,
  lcdSetupMode: false, // SET pressed: LCD locked to the SYSTEM parameter page
  lcdInactivityTimeout: null,
};

export const lcdParamRawValues = {};

export const currentOperationMode = () => {
  const opModeEl = document.getElementById('OPERATION_MODE');
  return opModeEl ? parseInt(opModeEl.value || 0) : 0;
};

export const MENU_PARAMETERS = buildLcdMenu(currentOperationMode());

export function activeMenuParameters() {
  return lcdState.lcdSetupMode ? MENU_PARAMETERS.filter(p => p.system) : MENU_PARAMETERS;
}

export const getLcdRawValue = (paramId, fallback = 0) => {
  if (lcdParamRawValues[paramId] !== undefined) return lcdParamRawValues[paramId];
  const spec = PARAM_MAP.get(paramId);
  return (spec && spec.default !== undefined) ? spec.default : fallback;
};

export const makeScrollers = (lcdLine1, lcdLine2) => {
  const bnkLine1 = createLcdScroller(lcdLine1);
  const bnkLine2 = createLcdScroller(lcdLine2);
  const normalLine2 = createLcdScroller(lcdLine2);
  const menuLine1 = createLcdScroller(lcdLine1);
  const menuLine2 = createLcdScroller(lcdLine2);
  const mdlLine1 = createLcdScroller(lcdLine1);
  const stopNormalLcdScroll = () => {
    normalLine2.stop();
  };
  return { bnkLine1, bnkLine2, normalLine2, menuLine1, menuLine2, mdlLine1, stopNormalLcdScroll };
};

export const modeApis = {};

export const apiRefs = {
  updateLCD: null,
  resetLCDInactivity: null,
};

export const ctx = {
  getLcdMenuIndex: () => lcdState.lcdMenuIndex,
  setLcdMenuIndex: (v) => {
    lcdState.lcdMenuIndex = v;
  },
  getLcdCompareMode: () => lcdState.lcdCompareMode,
  setLcdCompareMode: (v) => {
    lcdState.lcdCompareMode = v;
  },
  getLcdSetupMode: () => lcdState.lcdSetupMode,
  setLcdSetupMode: (v) => {
    lcdState.lcdSetupMode = v;
  },
  getLcdBnkMode: () => !!(modeApis.bnk && modeApis.bnk.getLcdBnkMode()),
  getLcdMdlMode: () => !!(modeApis.mdl && modeApis.mdl.getLcdMdlMode()),
  getExitBnkMode: () => modeApis.bnk && modeApis.bnk.exitBnkMode,
  getExitMdlMode: () => modeApis.mdl && modeApis.mdl.exitMdlMode,
  getExitSetupMode: () => modeApis.setup && modeApis.setup.exitSetupMode,
  getExitWriteMode: () => modeApis.write && modeApis.write.exitWriteMode,
  getShowBnkBadge: () => modeApis.bnk && modeApis.bnk.showBnkBadge,
  getHideBnkBadge: () => modeApis.bnk && modeApis.bnk.hideBnkBadge,
  getRenderBnkBadge: () => modeApis.bnk && modeApis.bnk.renderBnkBadge,
  getWriteManager: () => modeApis.write && modeApis.write.writeManager,
  getCompareManager: () => modeApis.write && modeApis.write.compareManager,
};
