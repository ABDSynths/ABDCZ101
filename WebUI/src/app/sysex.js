// WebUI/src/app/sysex.js — Solicitudes de visualización SysEx (extraído de app.js).
import { audioEngine } from './state.js';

export let lcdParamRawValues = {};
export let sysexDisplayTimeout = null;

export function requestSysexDisplayUpdate() {
  const backend = window.getJuceBackend ? window.getJuceBackend() : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
  if (backend && typeof backend.emitEvent === 'function') {
    clearTimeout(sysexDisplayTimeout);
    sysexDisplayTimeout = setTimeout(() => backend.emitEvent('requestSysex', {}), 150);
  } else if (audioEngine) {
    clearTimeout(sysexDisplayTimeout);
    sysexDisplayTimeout = setTimeout(() => audioEngine.saveSysEx('__UI_SYSEX_DISPLAY__'), 150);
  }
}
