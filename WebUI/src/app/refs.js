// WebUI/src/app/refs.js — Referencias DOM y funciones perezosas (extraído de app.js).
export let lcdLine1 = null;
export let lcdLine2 = null;
export let selectPresetSlot = null;
export let inputPresetName = null;
export let btnInit = null;
export let canvas = null;
export let ctx = null;

export function initDOMRefs() {
  lcdLine1 = document.getElementById('lcd-line1');
  lcdLine2 = document.getElementById('lcd-line2');
  selectPresetSlot = document.getElementById('select-preset-slot');
  inputPresetName = document.getElementById('input-preset-name');
  btnInit = document.getElementById('btn-init-audio');
  canvas = document.getElementById('oscilloscope');
  ctx = canvas.getContext('2d');
}

export function getBankLib() { return window.__czBankLib || null; }
export function getActiveBank() { return window.__czActiveBank || null; }
export function activateBank(id) { window.__czActiveBankId = id; }
export function getPushUndo() { return null; }
export function getIsAudioStarted() { return false; }
export function getAudioEngine() { return null; }
export function sendParameter() { /* placeholder */ }
export function applyParameterToUI() { /* placeholder */ }
export function openNameEditor() { /* placeholder */ }

export function setEnvelopeRefs(envState, envTypes, envControls, envRedraw) {
  window.__envState = envState;
  window.__envTypes = envTypes;
  window.__envControls = envControls;
  window.__envRedraw = envRedraw;
}

export let envelopeState = null;
export let ENV_TYPES = null;
export let updateEnvelopeControls = null;
export let redrawEnvelopes = null;
