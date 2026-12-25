// WebUI/src/app/parameters.js — Parámetros del registro (extraído de app.js).
import { PARAMETER_REGISTRY, PARAM_MAP, rawToNormalized, normalizedToRaw, usesSkew } from '../contracts/registry.gen.js';
import { audioEngine } from './state.js';
import { requestSysexDisplayUpdate, lcdParamRawValues } from './sysex.js';


export function sendParameter(paramId, normalizedValue) {
  const backend = window.getJuceBackend ? window.getJuceBackend() : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
  if (backend) {
    if (typeof backend.setParameterValue === 'function') backend.setParameterValue(paramId, normalizedValue);
    if (typeof backend.emitEvent === 'function') backend.emitEvent('setParameterValue', { id: paramId, value: normalizedValue });
  } else if (audioEngine) audioEngine.setParameter(paramId, normalizedValue);
  if (!document.getElementById(paramId)) lcdParamRawValues[paramId] = normalizedToRaw(paramId, normalizedValue);
  requestSysexDisplayUpdate();
}

export function applyParameterToControl(paramId, normalizedValue) {
  const spec = PARAM_MAP.get(paramId); if (!spec) return;
  const inputEl = document.getElementById(paramId);
  if (!inputEl) { lcdParamRawValues[paramId] = normalizedToRaw(paramId, normalizedValue); return; }
  const normVal = Math.min(1.0, Math.max(0.0, normalizedValue));
  if (inputEl.tagName === 'BUTTON') { inputEl.classList.toggle('active', normVal >= 0.5); return; }
  const rawVal = normalizedToRaw(paramId, normVal);
  if (usesSkew(spec)) inputEl.value = normVal; else inputEl.value = rawVal;
  const valEl = document.getElementById(`val-${paramId}`);
  if (valEl) {
    let textVal = spec.type === 'choice' ? (spec.choices[rawVal] ?? rawVal) : rawVal;
    if (typeof textVal === 'number' && spec.unit === 'Hz') textVal = Math.round(textVal);
    valEl.innerText = `${textVal} ${spec.unit || ''}`.trim();
  }
  inputEl.dispatchEvent(new CustomEvent('filmstrip-update'));
  if (paramId.startsWith('DCA_') || paramId.startsWith('DCW_')) updateEnvelopeGraphs();
  if (paramId === 'OSC1_WAVEFORM' || paramId === 'OSC1_WAVEFORM2' || paramId === 'OSC1_WINDOW' ||
      paramId === 'OSC2_WAVEFORM' || paramId === 'OSC2_WAVEFORM2' || paramId === 'OSC2_WINDOW' || paramId === 'LFO_WAVE') updateMiniGraphics();
  requestSysexDisplayUpdate();
}

export function applyParameterToUI(paramId, normalizedValue) {
  applyParameterToControl(paramId, normalizedValue);
  blockBadgeApi?.refresh();
}

export function setLCDParam(id, val) {
  const spec = PARAM_MAP.get(id); if (!spec) return;
  setLcdCompareMode(false); exitWriteMode(); compareManager.clear();
  const idx = getMenuParameters().findIndex(p => p.id === id);
  if (idx !== -1) {
    const activeIdx = activeMenuParameters().findIndex(p => p.id === id);
    if (activeIdx !== -1) setLcdMenuIndex(activeIdx);
  } else if (lcdLine1 && lcdLine2) {
    lcdLine1.innerText = `${spec.name}`.toUpperCase(); lcdLine2.innerText = `${val} ${spec.unit || ''}`.toUpperCase().trim();
    resetLCDInactivity(); return;
  }
  updateLCD(); resetLCDInactivity();
}

export function initButtonStates() {
  PARAMETER_REGISTRY.parameters.forEach(p => {
    const inputEl = document.getElementById(p.id);
    if (inputEl && inputEl.tagName === 'BUTTON') inputEl.classList.toggle('active', p.default >= 0.5);
  });
}

export function wireRegistryParameters() {
  PARAMETER_REGISTRY.parameters.forEach(p => {
    const inputEl = document.getElementById(p.id); if (!inputEl) return;
    const updateBadge = (rawVal, textVal) => { const vb = document.getElementById(`val-${p.id}`); if (vb) vb.innerText = `${textVal} ${p.unit || ''}`.trim(); };
    if (inputEl.tagName === 'BUTTON') { inputEl.addEventListener('click', () => { inputEl.classList.toggle('active'); const isActive = inputEl.classList.contains('active'); setLCDParam(p.id, isActive ? 'ON' : 'OFF'); sendParameter(p.id, isActive ? 1.0 : 0.0); }); return; }
    const updateVal = () => {
      let rawVal, normVal;
      if (usesSkew(p)) { normVal = parseFloat(inputEl.value); rawVal = normalizedToRaw(p.id, normVal); }
      else { rawVal = parseFloat(inputEl.value); normVal = rawToNormalized(p.id, rawVal); }
      let textVal = p.type === 'choice' ? (p.choices[rawVal] ?? rawVal) : rawVal;
      if (typeof textVal === 'number' && p.unit === 'Hz') textVal = Math.round(textVal);
      updateBadge(rawVal, textVal); setLCDParam(p.id, textVal); sendParameter(p.id, normVal);
      if (p.id.startsWith('DCA_') || p.id.startsWith('DCW_')) updateEnvelopeGraphs();
      if (p.id.startsWith('OSC1_') || p.id.startsWith('OSC2_') || p.id === 'LFO_WAVE' || p.id === 'LINE_SELECT') updateMiniGraphics();
    };
    inputEl.addEventListener('input', updateVal); inputEl.addEventListener('change', updateVal);
  });
}

// Referencias perezosas a funciones de otros módulos (asignadas en bootstrap.js)
export let setLcdCompareMode = () => {};
export let exitWriteMode = () => {};
export let compareManager = { clear: () => {} };
export let getMenuParameters = () => [];
export let setLcdMenuIndex = () => {};
export let activeMenuParameters = () => [];
export let updateLCD = () => {};
export let resetLCDInactivity = () => {};
export let updateEnvelopeGraphs = () => {};
export let updateMiniGraphics = () => {};
export let lcdLine1 = null;
export let lcdLine2 = null;
export let blockBadgeApi = null;
