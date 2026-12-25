// ─── Navbar (native PluginEditor MenuBar: File / Edit / Mode / View / Help) ───
// Fachada < 190 L. Coordinador: instancia y cablea las partes (undo / actions / dropdown / shortcuts).
// Mantiene 100% de la API pública de createNavbar (ver git HEAD).
import { createSynthNavBar } from '@abdsynths/shared/components';
import { PARAMETER_REGISTRY, PARAM_MAP, rawToNormalized } from '../contracts/registry.gen.js';
import { NAVBAR_MENUS } from '../contracts/navbarModel.js';
import { generateRandomPatch } from '../contracts/patchRandomizer.js';
import { createUndoFunctions } from './parts/navbar-undo.js';
import { createNavbarActions } from './parts/navbar-actions.js';
import { createShortcutFunctions } from './parts/navbar-shortcuts.js';

export function createNavbar(deps) {
  const {
    getAudioEngine, getCurrentThemeId, setCurrentThemeId, themeSwitcher,
    lcdLine1, lcdLine2, inputBankFile, inputSysex, inputPresetName, selectPresetSlot,
    updateLCD, syncLCDMode, toggleSetupMode, envelopeState, ENV_TYPES,
    updateEnvelopeControls, redrawEnvelopes, copyEnvelopesToState,
    openNameEditor, makeDefaultBankJson, renderBankManager, getBankManagerModal,
    openUnifiedBankManager, openBlockDrawer, sendParameter, applyParameterToUI,
    triggerMidiActivity, toggleLiveSysExInspector
  } = deps;

  const navbarMenuBar = document.getElementById('menu-bar');
  const navbarDropdown = document.getElementById('menu-dropdown');

  // ─── Undo/Redo ───
  const undo = createUndoFunctions({
    PARAMETER_REGISTRY, PARAM_MAP, rawToNormalized, sendParameter, applyParameterToUI,
    envelopeState, ENV_TYPES, updateEnvelopeControls, redrawEnvelopes,
    getAudioEngine, lcdLine1, lcdLine2, updateLCD,
    flashLcd: (l1, l2) => {
      if (lcdLine1) lcdLine1.innerText = l1;
      if (lcdLine2) lcdLine2.innerText = l2;
      setTimeout(() => updateLCD(), 1200);
    }
  });

  // ─── Acciones ───
  const actions = createNavbarActions({
    getAudioEngine, inputBankFile, inputSysex, inputPresetName, selectPresetSlot,
    makeDefaultBankJson, openBlockDrawer, openUnifiedBankManager,
    toggleSetupMode, toggleLiveSysExInspector,
    PARAMETER_REGISTRY, PARAM_MAP, rawToNormalized, sendParameter, applyParameterToUI,
    copyEnvelopesToState, generateRandomPatch,
    getBankManagerModal, renderBankManager,
    themeSwitcher, setCurrentThemeId, syncLCDMode,
    aboutDialog: null
  }, undo);

  const navbarActions = actions.navbarActions;

  // ─── Desplegables (SynthNavBar canónico ABDShared) ───
  const getCurrent = (action) => {
    if (action === 'theme') return getCurrentThemeId();
    const el = document.getElementById(
      action === 'operationMode' ? 'OPERATION_MODE'
        : action === 'oversampling' ? 'OVERSAMPLING_QUALITY'
          : action === 'midiChannel' ? 'MIDI_CH'
            : null);
    return el && el.tagName === 'SELECT' ? parseInt(el.value, 10) : undefined;
  };
  let navBar = null;
  if (navbarMenuBar) {
    navbarMenuBar.innerHTML = '';
    navBar = createSynthNavBar({
      container: navbarMenuBar,
      menus: NAVBAR_MENUS,
      brand: { title: 'ABD CZ-101', subtitle: '' },
      activeValues: getCurrent,
      aboutDialog: false,
      enableGlobalShortcuts: false,
      onAction: (action, value) => { if (action && navbarActions[action]) navbarActions[action](value); },
    });
  }

  // ─── Atajos + AboutDialog ───
  const shortcuts = createShortcutFunctions({
    getAudioEngine,
    triggerMidiActivity,
    flashLcd: (l1, l2) => {
      if (lcdLine1) lcdLine1.innerText = l1;
      if (lcdLine2) lcdLine2.innerText = l2;
      setTimeout(() => updateLCD(), 1200);
    }
  }, { navbarActions });

  // aboutDialog se necesita en las acciones (checkForUpdates / about)
  actions.navbarActions.checkForUpdates = () => {
    shortcuts.aboutDialog?.open();
    shortcuts.aboutDialog?.checkForUpdates();
  };
  actions.navbarActions.about = () => {
    shortcuts.aboutDialog?.open();
  };

  return {
    pushUndo: undo.pushUndo,
    flashLcd: (l1, l2) => {
      if (lcdLine1) lcdLine1.innerText = l1;
      if (lcdLine2) lcdLine2.innerText = l2;
      setTimeout(() => updateLCD(), 1200);
    },
    navbarActions,
    doUndo: undo.doUndo,
    doRedo: undo.doRedo,
    renderNavbarDropdown: (menuName) => navBar?.openDropdown(menuName),
    hideNavbarDropdown: () => navBar?.closeDropdown(),
    destroy: () => navBar?.destroy(),
  };
}
