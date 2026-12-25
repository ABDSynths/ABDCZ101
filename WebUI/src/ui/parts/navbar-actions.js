// WebUI/src/ui/parts/navbar-actions.js — Acciones del navbar (parte de navbar.js).
// Cada acción mapea 1:1 al menuItemSelected nativo del PluginEditor.
export function createNavbarActions(deps, undo) {
  const {
    getAudioEngine, inputBankFile, inputSysex, inputPresetName, selectPresetSlot,
    makeDefaultBankJson, openBlockDrawer, openUnifiedBankManager,
    toggleSetupMode, toggleLiveSysExInspector, PARAMETER_REGISTRY, PARAM_MAP,
    rawToNormalized, sendParameter, applyParameterToUI, copyEnvelopesToState,
    generateRandomPatch
  } = deps;

  const { pushUndo, flashLcd, doUndo, doRedo } = undo;

  const navbarActions = {
    loadBank: () => { inputBankFile.click(); },
    saveBank: () => { const engine = getAudioEngine(); if (engine) engine.saveBank(); },
    loadPatch: () => { inputSysex.click(); },
    savePatchAs: () => { const engine = getAudioEngine(); if (engine) { pushUndo(); engine.saveSysEx((inputPresetName.value || 'Active Patch').trim()); } },
    exportSysEx: () => { const engine = getAudioEngine(); if (engine) engine.saveSysEx((inputPresetName.value || 'Active Patch').trim()); },
    storePatch: () => { const engine = getAudioEngine(); if (engine) { pushUndo(); engine.savePreset(parseInt(selectPresetSlot.value || 0), (inputPresetName.value || '').trim() || `Slot ${parseInt(selectPresetSlot.value || 0) + 1}`); } },
    storeNewSlot: () => {
      const engine = getAudioEngine();
      if (!engine) return;
      openNameEditor({
        title: 'STORE NEW SLOT',
        value: (inputPresetName.value || '').trim(),
        onSave: (name) => {
          pushUndo();
          const idx = Array.from(selectPresetSlot.options).findIndex(o => (o.text || '').includes('(Empty)'));
          const index = idx === -1 ? 63 : idx;
          engine.savePreset(index, name.trim() || `Slot ${index + 1}`);
        }
      });
    },
    renamePatch: () => {
      openNameEditor({
        title: 'RENAME PRESET',
        value: (inputPresetName.value || '').trim(),
        onSave: (name) => {
          const trimmed = name.trim();
          if (!trimmed) return;
          const engine = getAudioEngine();
          if (engine) engine.renamePreset(parseInt(selectPresetSlot.value || 0), trimmed);
          inputPresetName.value = trimmed;
        }
      });
    },
    initBank: () => {
      const engine = getAudioEngine();
      if (!engine) return;
      if (!window.confirm('Are you sure? This will replace all presets with factory defaults.')) return;
      pushUndo();
      engine.loadBank(makeDefaultBankJson(), PARAMETER_REGISTRY.parameters.map(p => p.id));
    },
    resetPatch: () => {
      pushUndo();
      PARAMETER_REGISTRY.parameters.forEach(p => {
        const inputEl = document.getElementById(p.id);
        if (!inputEl) return;
        const rawVal = p.default;
        const norm = rawToNormalized(p.id, rawVal);
        sendParameter(p.id, norm);
        applyParameterToUI(p.id, norm);
      });
      flashLcd('RESET', 'DEFAULTS APPLIED');
    },
    undo: doUndo,
    redo: doRedo,
    bankManager: () => {
      if (typeof openUnifiedBankManager === 'function') { openUnifiedBankManager(); return; }
      const modal = deps.getBankManagerModal();
      if (!modal) return;
      deps.renderBankManager();
      modal.hidden = false;
    },
    randomize: () => {
      const backend = window.getJuceBackend ? window.getJuceBackend() : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
      const engine = getAudioEngine();
      if (!engine && !backend) { flashLcd('RNDM', 'INIT AUDIO FIRST'); return; }
      pushUndo();
      const patch = generateRandomPatch();
      Object.entries(patch.params).forEach(([id, rawVal]) => {
        const spec = PARAM_MAP.get(id);
        if (!spec) return;
        const norm = rawToNormalized(id, rawVal);
        sendParameter(id, norm);
        applyParameterToUI(id, norm);
      });
      copyEnvelopesToState(patch.envelopes);
      const envTypeMap = { dca: 2, dcw: 1, pitch: 0 };
      ['dca', 'dcw', 'pitch'].forEach(typeKey => {
        ['line1', 'line2'].forEach(lineKey => {
          const env = patch.envelopes[typeKey][lineKey];
          const envType = envTypeMap[typeKey];
          const line = lineKey === 'line1' ? 1 : 2;
          if (backend) {
            for (let i = 0; i < 8; i++) {
              if (typeof backend.setEnvelopeStage === 'function') backend.setEnvelopeStage(envType, line, i, env.rates[i], env.levels[i]);
              if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeStage', { envType, line, stage: i, rate: env.rates[i], level: env.levels[i] });
            }
            if (typeof backend.setEnvelopeSustain === 'function') backend.setEnvelopeSustain(envType, line, env.sustainPoint);
            if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeSustain', { envType, line, point: env.sustainPoint });
            if (typeof backend.setEnvelopeEnd === 'function') backend.setEnvelopeEnd(envType, line, env.endPoint);
            if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeEnd', { envType, line, point: env.endPoint });
          }
          if (engine) {
            for (let i = 0; i < 8; i++) engine.setEnvelopeStage(envType, line, i, env.rates[i], env.levels[i]);
            engine.setEnvelopeSustain(envType, line, env.sustainPoint);
            engine.setEnvelopeEnd(envType, line, env.endPoint);
          }
        });
      });
      flashLcd('RANDOMIZED', 'NEW PATCH GENERATED');
    },
    settingsSystem: () => {
      // Native (PluginEditor.cpp case 205): toggles LCDStateManager between
      // SYSTEM and EDIT and shows a checkmark on the menu item. Same toggle as
      // the SET button: while active the button stays pressed; pressing again
      // (or Ctrl+, again) exits back to Preset Program Mode.
      toggleSetupMode();
    },
    audioSettings: () => {
      openBlockDrawer('model-modes', 'SETTINGS');
    },
    midiChannel: (v) => {
      const sel = document.getElementById('MIDI_CH');
      if (sel) { sel.value = String(v); sel.dispatchEvent(new Event('change')); }
    },
    operationMode: (v) => {
      const sel = document.getElementById('OPERATION_MODE');
      if (sel) { sel.value = String(v); sel.dispatchEvent(new Event('input')); sel.dispatchEvent(new Event('change')); }
    },
    oversampling: (v) => {
      const sel = document.getElementById('OVERSAMPLING_QUALITY');
      if (sel) { sel.value = String(v); sel.dispatchEvent(new Event('input')); sel.dispatchEvent(new Event('change')); }
    },
    zoom: (v) => {
      const container = document.querySelector('.synth-container');
      if (container) {
        container.style.transform = `scale(${v})`;
        container.style.transformOrigin = 'top center';
        document.body.style.minHeight = '100vh';
      }
    },
    theme: (v) => {
      if (deps.themeSwitcher) {
        deps.themeSwitcher.setValue(v);
      }
      try { localStorage.setItem('cz101.theme', v); } catch (err) { /* ignore */ }
      deps.setCurrentThemeId(v);
      deps.syncLCDMode();
    },
    manual: () => {
      window.open('https://github.com/ajabadia/ABDOmegaUnified', '_blank');
    },
    checkForUpdates: () => {
      deps.aboutDialog?.open();
      deps.aboutDialog?.checkForUpdates();
    },
    about: () => {
      deps.aboutDialog?.open();
    },
    liveSysExInspector: () => {
      if (typeof toggleLiveSysExInspector === 'function') {
        toggleLiveSysExInspector();
      }
    }
  };

  return { navbarActions };
}
