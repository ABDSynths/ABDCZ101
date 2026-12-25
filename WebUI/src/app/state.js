// WebUI/src/app/state.js — Estado global compartido (extraído de app.js).
export let audioEngine = null;
export let dspModule = null;
export let isAudioStarted = false;
export let liveSysExInspectorInstance = null;
export let isSysExInspectorVisible = false;
export let currentActiveSysExBuffer = null;
export let currentThemeId = 'dark';
export let navbarApi = null;
export let midiApi = null;
export let blockBadgeApi = null;
export const PRESET_SLOT_STORAGE_KEY = 'cz101.activePresetSlot';
export function setLiveSysExInspectorInstance(ref) { liveSysExInspectorInstance = ref; }
export function setIsSysExInspectorVisible(val) { isSysExInspectorVisible = val; }
export function setAudioEngine(engine) { audioEngine = engine; }
export function setIsAudioStarted(val) { isAudioStarted = val; }
export function setCurrentActiveSysExBuffer(buf) { currentActiveSysExBuffer = buf; }

// Live-binding state object for modules that import the whole state
const stateTarget = {};
export const state = new Proxy(stateTarget, {
  get(_, prop) {
    switch (prop) {
      case 'audioEngine': return audioEngine;
      case 'dspModule': return dspModule;
      case 'isAudioStarted': return isAudioStarted;
      case 'liveSysExInspectorInstance': return liveSysExInspectorInstance;
      case 'isSysExInspectorVisible': return isSysExInspectorVisible;
      case 'currentActiveSysExBuffer': return currentActiveSysExBuffer;
      case 'currentThemeId': return currentThemeId;
      case 'navbarApi': return navbarApi;
      case 'midiApi': return midiApi;
      case 'blockBadgeApi': return blockBadgeApi;
      default: return stateTarget[prop];
    }
  },
  set(_, prop, value) {
    switch (prop) {
      case 'audioEngine': audioEngine = value; break;
      case 'dspModule': dspModule = value; break;
      case 'isAudioStarted': isAudioStarted = value; break;
      case 'liveSysExInspectorInstance': liveSysExInspectorInstance = value; break;
      case 'isSysExInspectorVisible': isSysExInspectorVisible = value; break;
      case 'currentActiveSysExBuffer': currentActiveSysExBuffer = value; break;
      case 'currentThemeId': currentThemeId = value; break;
      case 'navbarApi': navbarApi = value; break;
      case 'midiApi': midiApi = value; break;
      case 'blockBadgeApi': blockBadgeApi = value; break;
      default: stateTarget[prop] = value; break;
    }
    return true;
  }
});
