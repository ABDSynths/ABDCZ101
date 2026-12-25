// WebUI/src/engine/parts/cz101Worklet-message.js — Manejador de mensajes del worklet (parte de cz101Worklet.js).
// handleMessage(event, ctx) despacha cada tipo de mensaje; ctx expone { wasmInstance, isReady, port }.
// Helpers puros: readActiveEnvelopes, getPresetNames, getUpdatedParams, allocateString.
import { pushScopeSamples } from '../../contracts/scopeRing.js';

const readActiveEnvelopes = (wasmInstance) => {
  const getEnvData = (envType, line) => {
    const rates = [];
    const levels = [];
    for (let i = 0; i < 8; i++) {
      rates.push(wasmInstance._wasm_get_envelope_rate(envType, line, i));
      levels.push(wasmInstance._wasm_get_envelope_level(envType, line, i));
    }
    return { rates, levels, sustainPoint: wasmInstance._wasm_get_envelope_sustain(envType, line), endPoint: wasmInstance._wasm_get_envelope_end(envType, line) };
  };
  return {
    dca: { line1: getEnvData(2, 1), line2: getEnvData(2, 2) },
    dcw: { line1: getEnvData(1, 1), line2: getEnvData(1, 2) },
    pitch: { line1: getEnvData(0, 1), line2: getEnvData(0, 2) }
  };
};

const getPresetNames = (wasmInstance, count, nameBufMax = 256) => {
  const names = [];
  const nameBufPtr = wasmInstance._malloc(nameBufMax);
  for (let i = 0; i < count; i++) {
    wasmInstance._wasm_get_preset_name(i, nameBufPtr, nameBufMax);
    let name = '';
    for (let j = 0; j < nameBufMax; j++) {
      const char = wasmInstance.HEAPU8[nameBufPtr + j];
      if (char === 0) break;
      name += String.fromCharCode(char);
    }
    names.push(name);
  }
  wasmInstance._free(nameBufPtr);
  return names;
};

const getUpdatedParams = (wasmInstance, paramIds) => {
  const updatedParams = {};
  if (paramIds) {
    paramIds.forEach(id => {
      const idPtr = allocateString(wasmInstance, id);
      updatedParams[id] = wasmInstance._wasm_get_param(idPtr);
      wasmInstance._free(idPtr);
    });
  }
  return updatedParams;
};

const allocateString = (wasmInstance, str) => {
  const ptr = wasmInstance._malloc(str.length + 1);
  for (let i = 0; i < str.length; i++) wasmInstance.HEAPU8[ptr + i] = str.charCodeAt(i);
  wasmInstance.HEAPU8[ptr + str.length] = 0;
  return ptr;
};

export function handleMessage(event, ctx) {
  const { type, data } = event.data;
  const { wasmInstance, isReady, port } = ctx;
  if (!wasmInstance) return;

  if (type === 'NOTE_ON' && isReady) {
    wasmInstance._wasm_note_on(data.note, data.velocity);
  } else if (type === 'NOTE_OFF' && isReady) {
    wasmInstance._wasm_note_off(data.note);
  } else if (type === 'MIDI_MSG' && isReady) {
    const bytes = new Uint8Array(data.bytes);
    const ptr = wasmInstance._malloc(bytes.length);
    wasmInstance.HEAPU8.set(bytes, ptr);
    wasmInstance._wasm_midi_message(ptr, bytes.length);
    wasmInstance._free(ptr);
  } else if (type === 'SET_PARAM' && isReady) {
    const paramIdPtr = allocateString(wasmInstance, data.paramId);
    wasmInstance._wasm_set_param(paramIdPtr, data.value);
    wasmInstance._free(paramIdPtr);
  } else if (type === 'SET_ENV_STAGE' && isReady) {
    wasmInstance._wasm_set_envelope_stage(data.envType, data.line, data.stage, data.rate, data.level);
  } else if (type === 'SET_ENV_SUSTAIN' && isReady) {
    wasmInstance._wasm_set_envelope_sustain(data.envType, data.line, data.point);
  } else if (type === 'SET_ENV_END' && isReady) {
    wasmInstance._wasm_set_envelope_end(data.envType, data.line, data.point);
  } else if (type === 'LOAD_SYSEX' && isReady) {
    const bytes = new Uint8Array(data.sysexBytes);
    const ptr = wasmInstance._malloc(bytes.length);
    wasmInstance.HEAPU8.set(bytes, ptr);
    const loadedCount = wasmInstance._wasm_load_sysex(ptr, bytes.length);
    wasmInstance._free(ptr);
    const updatedParams = getUpdatedParams(wasmInstance, data.paramIds);
    const activeEnvs = readActiveEnvelopes(wasmInstance);
    if (loadedCount > 1) {
      const names = getPresetNames(wasmInstance, loadedCount, 64);
      while (names.length < 64) names.push(`Init User ${names.length + 1}`);
      port.postMessage({ type: 'BANK_LOADED', names, params: updatedParams, envelopes: activeEnvs });
    } else {
      port.postMessage({ type: 'SYSEX_LOADED', params: updatedParams, envelopes: activeEnvs });
    }
  } else if (type === 'SAVE_SYSEX' && isReady) {
    const namePtr = allocateString(wasmInstance, data.name || 'Active Patch');
    const maxLen = 512;
    const outPtr = wasmInstance._malloc(maxLen);
    const bytesWritten = wasmInstance._wasm_save_sysex(outPtr, maxLen, namePtr);
    wasmInstance._free(namePtr);
    let sysexBytes = null;
    if (bytesWritten > 0) sysexBytes = Array.from(wasmInstance.HEAPU8.subarray(outPtr, outPtr + bytesWritten));
    wasmInstance._free(outPtr);
    port.postMessage({ type: 'SYSEX_SAVED', sysexBytes, name: data.name });
  } else if (type === 'LOAD_PRESET' && isReady) {
    wasmInstance._wasm_load_preset(data.index);
    const updatedParams = getUpdatedParams(wasmInstance, data.paramIds);
    port.postMessage({ type: 'PRESET_LOADED', params: updatedParams, index: data.index, envelopes: readActiveEnvelopes(wasmInstance) });
  } else if (type === 'SAVE_PRESET' && isReady) {
    const namePtr = allocateString(wasmInstance, data.name);
    wasmInstance._wasm_save_preset(data.index, namePtr);
    wasmInstance._free(namePtr);
    port.postMessage({ type: 'PRESET_SAVED', index: data.index, name: data.name });
  } else if (type === 'LOAD_BANK' && isReady) {
    const jsonPtr = allocateString(wasmInstance, data.jsonStr);
    wasmInstance._wasm_load_bank(jsonPtr);
    wasmInstance._free(jsonPtr);
    const names = getPresetNames(wasmInstance, 64, 256);
    const updatedParams = getUpdatedParams(wasmInstance, data.paramIds);
    port.postMessage({ type: 'BANK_LOADED', names, params: updatedParams, envelopes: readActiveEnvelopes(wasmInstance) });
  } else if (type === 'LOAD_FACTORY_BANK' && isReady) {
    wasmInstance._wasm_load_factory_bank();
    const names = getPresetNames(wasmInstance, 64, 256);
    const updatedParams = getUpdatedParams(wasmInstance, data.paramIds);
    port.postMessage({ type: 'BANK_LOADED', names, params: updatedParams, envelopes: readActiveEnvelopes(wasmInstance) });
  } else if (type === 'SAVE_BANK' && isReady) {
    const maxLen = 1024 * 1024;
    const bufPtr = wasmInstance._malloc(maxLen);
    const actualLen = wasmInstance._wasm_save_bank(bufPtr, maxLen);
    let jsonStr = '';
    if (actualLen > 0) {
      for (let i = 0; i < actualLen; i++) jsonStr += String.fromCharCode(wasmInstance.HEAPU8[bufPtr + i]);
    }
    wasmInstance._free(bufPtr);
    port.postMessage({ type: 'BANK_SAVED', jsonStr });
  } else if ((type === 'RENAME_PRESET' || type === 'DELETE_PRESET' || type === 'MOVE_PRESET') && isReady) {
    if (type === 'RENAME_PRESET') {
      const namePtr = allocateString(wasmInstance, data.name || 'Init');
      wasmInstance._wasm_rename_preset(data.index, namePtr);
      wasmInstance._free(namePtr);
    } else if (type === 'DELETE_PRESET') {
      wasmInstance._wasm_delete_preset(data.index);
    } else if (type === 'MOVE_PRESET') {
      wasmInstance._wasm_move_preset(data.fromIndex, data.toIndex);
    }
    const names = getPresetNames(wasmInstance, 64, 256);
    const activeIndex = wasmInstance._wasm_get_current_preset_index();
    port.postMessage({ type: 'BANK_UPDATED', names, activeIndex });
  }
}
