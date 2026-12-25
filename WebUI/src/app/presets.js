// WebUI/src/app/presets.js — Preset/bank loading handlers (extraído de app.js).
import { FACTORY_PRESETS } from '../contracts/factoryPresets.js';
import { PARAMETER_REGISTRY } from '../contracts/registry.gen.js';
import { audioEngine, state } from './state.js';
import { selectPresetSlot, inputPresetName, getActiveBank } from './refs.js';

export function populatePresetSlots() {
  for (let i = 0; i < 64; i++) selectPresetSlot.appendChild(new Option(`Slot ${i + 1}: (Empty)`, i));
}

export function makeDefaultBankJson() {
  const presets = FACTORY_PRESETS.map(p => {
    const makeEnv = (env) => (env ? env : { rates: [9900, 5000, 5000, 5000, 5000, 5000, 5000, 5000], levels: [10000, 8000, 8000, 0, 0, 0, 0, 0], sustainPoint: 2, endPoint: 3 });
    return { name: p.name, params: p.params, dcwEnv: makeEnv(p.dcwEnv), dcaEnv: makeEnv(p.dcaEnv), pitchEnv: makeEnv(p.pitchEnv), dcwEnv2: makeEnv(p.dcwEnv), dcaEnv2: makeEnv(p.dcaEnv), pitchEnv2: makeEnv(p.pitchEnv) };
  });
  return JSON.stringify({ version: 1, presets });
}

export function enableBankUI() {
  selectPresetSlot.disabled = false; inputPresetName.disabled = false;
  if (audioEngine) state.loadBankIntoEngine?.(getActiveBank());
}

export const PRESET_SLOT_STORAGE_KEY = 'cz101.activePresetSlot';

export const loadSavedPresetSlot = () => {
  try { const raw = localStorage.getItem(PRESET_SLOT_STORAGE_KEY); if (!raw) return null; const parsed = JSON.parse(raw); return (parsed && typeof parsed.slot === 'number') ? parsed : null; } catch (err) { return null; }
}

export function saveActivePresetSlot(slot) { try { localStorage.setItem(PRESET_SLOT_STORAGE_KEY, JSON.stringify({ bankId: (window.__czActiveBankId || ''), slot })); } catch (err) { /* ignore */ } }

export function loadPresetSlot(index) {
  if (window.logToCpp) window.logToCpp(`loadPresetSlot: ${index}`);
  if (!selectPresetSlot.options[index]) return;
  selectPresetSlot.value = index; saveActivePresetSlot(index);
  const backend = window.getJuceBackend ? window.getJuceBackend() : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
  if (backend) { if (typeof backend.loadPreset === 'function') backend.loadPreset(index); if (typeof backend.emitEvent === 'function') backend.emitEvent('loadPreset', index); }
  else if (audioEngine) audioEngine.loadPreset(index, PARAMETER_REGISTRY.parameters.map(p => p.id));
}
