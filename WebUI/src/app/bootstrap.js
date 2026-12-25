// WebUI/src/app/bootstrap.js — Arranque principal (extraído de app.js).
import { ThemeSwitcher, mountFitStage } from '@abdsynths/shared/components';
import { initI18n } from '../i18n/index.js';
import { keyboardCollapseOptions } from '../ui/czKeyboard.js';
import { createCzSettingsController } from '../ui/czSettingsModal.js';
import { createOscilloscope } from '../ui/oscilloscope.js';
import { createModMatrix } from '../ui/modMatrix.js';
import { createLcdPanel } from '../ui/lcdPanel.js';
import { createBankManager } from '../ui/bankManager.js';
import { createCzUnifiedBankModal } from '../ui/czUnifiedBank.js';
import { createNameEditor } from '../ui/nameEditor.js';
import { createBlockDrawer } from '../ui/blockDrawer.js';
import { createNavbar } from '../ui/navbar.js';
import { createMidiSystem } from '../ui/midiSystem.js';
import { drawLcdGraphics } from '../ui/lcdGraphics.js';
import { initFilmstrips } from '../ui/filmstrips.js';
import { CZ101_UNIT_ID, CZ101_THEME_PAIR } from '../ui/cz101UnitKit.js';
import { createEnvelopeEditor } from '../ui/envelopeEditor.js';
import { createKeyboard, CZ101_PRESET } from '@abdsynths/midi-keyb';
import '@abdsynths/midi-keyb/keyboard.css';
import { attachHoldRepeat } from '../contracts/holdRepeat.js';
import { lcdLine1, lcdLine2, selectPresetSlot, inputPresetName, btnInit, canvas, ctx, initDOMRefs, getBankLib, getActiveBank, activateBank } from './refs.js';
import { state } from './state.js';
import { wireRegistryParameters, initButtonStates, sendParameter, applyParameterToUI } from './parameters.js';
import { PARAMETER_REGISTRY, rawToNormalized } from '../contracts/registry.gen.js';
import { initAudioEngine } from './audio.js';
import { populatePresetSlots, makeDefaultBankJson, enableBankUI, loadPresetSlot, saveActivePresetSlot, loadSavedPresetSlot } from './presets.js';
import { initMIDI, initLiveSysExInspector, initPanicButton, keyboardInstance, toggleLiveSysExInspector, getLiveSysExInspector } from './midi.js';
import { initInputSysex, initInputBankFile, initPresetSlotBindings, initDragAndDrop } from './main.js';
import { setRenderBnkLcd, getLcdMenuIndex } from './lcd.js';
import { createThemeSwitcher } from './theme.js';
import { wireEngineCallbacks } from './audio-callbacks.js';

let navbarApi = null;
let midiApi = null;
let compareManagerRef = null;
let writeManagerRef = null;
let updateLCD = () => {};
export let resetLCDInactivity = () => {};
export let syncLCDMode = () => {};
export let syncModePanels = () => {};
export let rebuildLcdMenu = () => {};
export let toggleSetupMode = () => {};
export let exitWriteMode = () => {};
export let activeMenuParameters = () => [];
export let currentOperationMode = () => 0;
let normalLine2 = null;
let lcdParamRawValues = {};
let themeSwitcher = null;
let blockBadgeApi = null;
let applyModernMatrixSeeds = () => {};

export const syncUiAfterParamLoad = () => {
  syncModePanels();
  syncLCDMode();
  rebuildLcdMenu();
  applyModernMatrixSeeds();
};

export async function bootstrap() {
  initDOMRefs(); drawLcdGraphics(); initI18n();
  // The preset browser needs its 64 slots before the bank manager and the LCD
  // panel wire their handlers to them.
  populatePresetSlots();
  const { envelopeState: es, ENV_TYPES: et, redrawEnvelopes: re, updateEnvelopeControls: ec, copyEnvelopesToState: ces, setupEnvelopeEditors: see } = createEnvelopeEditor({ getAudioEngine: () => state.audioEngine, getPushUndo: () => navbarApi && navbarApi.pushUndo, lcdLine1, lcdLine2 });
  state.envelopeState = es; state.ENV_TYPES = et; state.updateEnvelopeControls = ec; state.redrawEnvelopes = re; state.copyEnvelopesToState = ces; see();
  const czKeyboardHost = document.getElementById('piano-keyboard')?.closest('.keyboard') || null;
  initMIDI(lcdLine1, lcdLine2, czKeyboardHost, keyboardCollapseOptions, CZ101_PRESET, attachHoldRepeat, createKeyboard);
  initLiveSysExInspector(inputPresetName); initPanicButton();
  const { syncModSlotBadges, getAuthKeyTrackLcdValue, applyModernMatrixSeeds: amms } = createModMatrix({ getSendParameter: () => sendParameter, getRawToNormalized: () => rawToNormalized, getLcdMenuIndex: () => getLcdMenuIndex(), getActiveMenuParameters: () => activeMenuParameters, getUpdateLCD: () => updateLCD, getCurrentOperationMode: () => currentOperationMode });
  applyModernMatrixSeeds = amms; state.applyModernMatrixSeeds = applyModernMatrixSeeds;
  createOscilloscope({ canvas, ctx, getAudioEngine: () => state.audioEngine, getIsAudioStarted: () => state.isAudioStarted });
  const { openNameEditor, closeNameEditor } = createNameEditor();
  midiApi = createMidiSystem({ getAudioEngine: () => state.audioEngine, getIsAudioStarted: () => state.isAudioStarted, sendParameter, applyParameterToUI, lcdLine1, lcdLine2 }); state.midiApi = midiApi;
  initAudioEngine(btnInit, midiApi);
  const bankManager = createBankManager({ getAudioEngine: () => state.audioEngine, getFlashLcd: () => navbarApi && navbarApi.flashLcd, getOpenNameEditor: () => openNameEditor, selectPresetSlot, lcdLine1, lcdLine2, makeDefaultBankJson, loadPresetSlot });
  state.loadBankIntoEngine = bankManager.loadBankIntoEngine;
  const lcdApi = createLcdPanel({ lcdLine1, lcdLine2, selectPresetSlot, inputPresetName, getAudioEngine: () => state.audioEngine, getIsAudioStarted: () => state.isAudioStarted, getPushUndo: () => navbarApi && navbarApi.pushUndo, getBankLib: () => bankManager.getBankLib(), sendParameter, applyParameterToUI, openNameEditor, activeBank: bankManager.activeBank, activateBank: bankManager.activateBank, loadSavedPresetSlot, loadPresetSlot, getAuthKeyTrackLcdValue, applyModernMatrixSeeds, envelopeState: state.envelopeState, ENV_TYPES: state.ENV_TYPES, updateEnvelopeControls: state.updateEnvelopeControls, redrawEnvelopes: state.redrawEnvelopes });
  ({ updateLCD, resetLCDInactivity, syncLCDMode, syncModePanels, rebuildLcdMenu, toggleSetupMode, exitWriteMode, activeMenuParameters, currentOperationMode, compareManager: compareManagerRef, writeManager: writeManagerRef, normalLine2, lcdParamRawValues } = lcdApi);
  setRenderBnkLcd(lcdApi.renderBnkLcd);
  wireRegistryParameters(); initButtonStates(); initInputSysex(); initInputBankFile(); initPresetSlotBindings(); initDragAndDrop(); initFilmstrips();
  const { openBlockDrawer, refreshBlockBadge } = createBlockDrawer({ redrawEnvelopes: state.redrawEnvelopes });
  blockBadgeApi = { refresh: refreshBlockBadge }; state.blockBadgeApi = blockBadgeApi;
  themeSwitcher = createThemeSwitcher(state, () => state.navbarApi);
  const czUnifiedBank = createCzUnifiedBankModal({ getAudioEngine: () => state.audioEngine, getBankLib: () => bankManager.getBankLib(), activeBank: bankManager.activeBank, activateBank: bankManager.activateBank, loadPresetSlot, getParamIds: () => PARAMETER_REGISTRY.parameters.map((p) => p.id), getDirHandle: () => (typeof window !== 'undefined' ? window.__czWorkspaceDirHandle : null) });
  navbarApi = createNavbar({ getAudioEngine: () => state.audioEngine, getCurrentThemeId: () => state.currentThemeId, setCurrentThemeId: (v) => { state.currentThemeId = v; }, themeSwitcher, lcdLine1, lcdLine2, inputBankFile: document.getElementById('input-bank-file'), inputSysex: document.getElementById('input-sysex'), inputPresetName, selectPresetSlot, updateLCD, syncLCDMode, toggleSetupMode, envelopeState: state.envelopeState, ENV_TYPES: state.ENV_TYPES, updateEnvelopeControls: state.updateEnvelopeControls, redrawEnvelopes: state.redrawEnvelopes, copyEnvelopesToState: state.copyEnvelopesToState, openNameEditor, makeDefaultBankJson, renderBankManager: bankManager.renderBankManager, getBankManagerModal: bankManager.getBankManagerModal, openUnifiedBankManager: () => czUnifiedBank.open(), openBlockDrawer, sendParameter, applyParameterToUI, triggerMidiActivity: (...args) => midiApi && midiApi.triggerMidiActivity(...args), toggleLiveSysExInspector });
  wireEngineCallbacks(selectPresetSlot, bankManager.activeBank, loadSavedPresetSlot, bankManager.syncBankNamesToLibrary);
  const detachFitStage = mountFitStage(document.querySelector('.synth-container'), { width: 1409, height: 768, minScale: 0.25, maxScale: 3 });
  window.__czTestHooks__ = window.__czTestHooks__ || {};
  window.__czTestHooks__.detachFitStage = detachFitStage;
  window.__czTestHooks__.toggleLiveSysExInspector = toggleLiveSysExInspector;
  window.__czTestHooks__.getLiveSysExInspector = getLiveSysExInspector;
  window.__czTestHooks__.unitId = CZ101_UNIT_ID;
  window.__czTestHooks__.themePair = CZ101_THEME_PAIR;
  state.navbarApi = navbarApi;
}
export { navbarApi, midiApi, compareManagerRef as compareManager, writeManagerRef as writeManager, normalLine2, lcdParamRawValues, toggleLiveSysExInspector, getLiveSysExInspector };
