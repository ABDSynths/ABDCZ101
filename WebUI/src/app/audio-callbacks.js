// WebUI/src/app/audio-callbacks.js — Callbacks del motor tras carga de preset/banco/sysex (extraído de audio.js).
import { audioEngine as audioEngineRef, currentActiveSysExBuffer as currentActiveSysExBufferRef, liveSysExInspectorInstance as liveSysExInspectorInstanceRef, setCurrentActiveSysExBuffer, state } from './state.js';
import { PARAMETER_REGISTRY, rawToNormalized } from '../contracts/registry.gen.js';
import { sendParameter, applyParameterToUI } from './parameters.js';
import { copyEnvelopesToState } from '../ui/envelopeEditor.js';
import { getLcdBnkMode, normalLine2, getLcdCompareMode, getLcdSetupMode, getLcdMdlMode, writeManager, renderBnkLcd } from './lcd.js';
import { lcdLine1 as lcdLine1Ref, lcdLine2 as lcdLine2Ref, inputPresetName as inputPresetNameRef } from './refs.js';
import { requestSysexDisplayUpdate } from './sysex.js';
import { occupiedCount } from '../contracts/bankLibrary.js';

export function wireEngineCallbacks(selectPresetSlot, activeBank, loadSavedPresetSlot, syncBankNamesToLibrary) {
  if (!audioEngineRef) return;

  const applyModernMatrixSeeds = state.applyModernMatrixSeeds;
  const syncUiAfterParamLoad = state.syncUiAfterParamLoad;

  audioEngineRef.onPresetLoaded = (params, index, envelopes) => {
    if (!getLcdBnkMode()) {
      lcdLine1Ref.innerText = "SLOT LOADED";
      const name = selectPresetSlot.options[index].text.split(': ')[1] || "Init User";
      lcdLine2Ref.innerText = name;
      if (!getLcdCompareMode() && !getLcdSetupMode() && !getLcdMdlMode() && !writeManager.isActive) {
        normalLine2.set(name.toUpperCase());
      }
    }
    const name = selectPresetSlot.options[index].text.split(': ')[1] || "Init User";
    inputPresetNameRef.value = name;
    selectPresetSlot.value = index;
    Object.keys(params).forEach(id => {
      applyParameterToUI(id, params[id]);
    });
    // Resetear a defaults los parámetros no mencionados por el preset cargado.
    PARAMETER_REGISTRY.parameters.forEach(p => {
      if (params[p.id] === undefined) {
        applyParameterToUI(p.id, p.default !== undefined ? rawToNormalized(p.id, p.default) : 0.0);
      }
    });
    if (envelopes) copyEnvelopesToState(envelopes);
    syncUiAfterParamLoad();
    requestSysexDisplayUpdate();
    if (getLcdBnkMode()) renderBnkLcd();
  };

  audioEngineRef.onBankLoaded = (names, params, envelopes) => {
    if (!getLcdBnkMode()) {
      lcdLine1Ref.innerText = "BANK IMPORTED";
      lcdLine2Ref.innerText = "SUCCESS";
    }
    const b = getActiveBank();
    const useLibraryNames = b && b.readOnly && occupiedCount(b) > 0;
    const displayNames = useLibraryNames ? b.presets.map(p => p.name) : names;
    displayNames.forEach((name, idx) => {
      if (idx < 64) selectPresetSlot.options[idx].text = `Slot ${idx + 1}: ${name}`;
    });
    const saved = loadSavedPresetSlot();
    const savedBank = activeBank();
    const slotIndex = (saved && savedBank && saved.bankId === savedBank.id && saved.slot >= 0 && saved.slot < selectPresetSlot.options.length)
      ? saved.slot : 0;
    selectPresetSlot.value = slotIndex;
    inputPresetNameRef.value = displayNames[slotIndex] || displayNames[0] || "Init User";
    if (slotIndex > 0 && audioEngineRef) {
      audioEngineRef.loadPreset(slotIndex, PARAMETER_REGISTRY.parameters.map(p => p.id));
    }
    Object.keys(params).forEach(id => {
      applyParameterToUI(id, params[id]);
    });
    // Resetear a defaults los parámetros no mencionados por el banco cargado.
    PARAMETER_REGISTRY.parameters.forEach(p => {
      if (params[p.id] === undefined) {
        applyParameterToUI(p.id, p.default !== undefined ? rawToNormalized(p.id, p.default) : 0.0);
      }
    });
    if (envelopes) copyEnvelopesToState(envelopes);
    syncBankNamesToLibrary(displayNames);
    requestSysexDisplayUpdate();
    syncUiAfterParamLoad();
    if (getLcdBnkMode()) renderBnkLcd();
  };

  audioEngineRef.onBankUpdated = (names, activeIndex) => {
    names.forEach((name, idx) => {
      if (idx < selectPresetSlot.options.length) {
        selectPresetSlot.options[idx].text = `Slot ${idx + 1}: ${name}`;
      }
    });
    if (activeIndex !== undefined && activeIndex < selectPresetSlot.options.length) {
      selectPresetSlot.value = activeIndex;
    }
    syncBankNamesToLibrary(names);
  };

  audioEngineRef.onBankSaved = (jsonStr) => {
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cz101_user_bank.json';
    a.click();
    URL.revokeObjectURL(url);
    lcdLine1Ref.innerText = "BANK EXPORTED";
    lcdLine2Ref.innerText = "DOWNLOAD STARTED";
  };

  audioEngineRef.onSysExSaved = (sysexBytes, name) => {
    if (name === '__UI_SYSEX_DISPLAY__') {
      if (sysexBytes && sysexBytes.length > 0) {
        setCurrentActiveSysExBuffer(new Uint8Array(sysexBytes));
        if (liveSysExInspectorInstanceRef && liveSysExInspectorInstanceRef.isOpen()) {
          liveSysExInspectorInstanceRef.updateBuffer(currentActiveSysExBufferRef);
        }
        const hex = Array.from(sysexBytes).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
        const el = document.getElementById('sysex-hex-content');
        if (el) el.innerText = hex;
      }
      return;
    }
    if (!sysexBytes || sysexBytes.length === 0) {
      lcdLine1Ref.innerText = "EXPORT FAILED";
      lcdLine2Ref.innerText = "NO SYSEX DATA";
      return;
    }
    const cleanName = name.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const blob = new Blob([new Uint8Array(sysexBytes)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cleanName}.syx`;
    a.click();
    URL.revokeObjectURL(url);
    lcdLine1Ref.innerText = "SYSEX EXPORTED";
    lcdLine2Ref.innerText = `${name}.syx`;
  };
}
