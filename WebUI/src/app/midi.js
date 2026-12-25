// WebUI/src/app/midi.js — MIDI envío, teclado virtual y Live SysEx Inspector (extraído de app.js).
import { audioEngine, isAudioStarted as isAudioStartedRef, currentActiveSysExBuffer as currentActiveSysExBufferRef, liveSysExInspectorInstance, setLiveSysExInspectorInstance, setIsSysExInspectorVisible } from './state.js';
import { sendParameter, applyParameterToUI } from './parameters.js';
import { getJuceMidiBackend } from './midi-backend.js';
import { createLiveSysExInspector } from '@abdsynths/shared/components';
import { requestSysexDisplayUpdate } from './sysex.js';

export let midiActivity = () => {};
export let keyboardInstance = null;
export let toggleLiveSysExInspector = () => {};
export let getLiveSysExInspector = () => null;

export function initMIDI(lcdLine1, lcdLine2, czKeyboardHost, keyboardCollapseOptions, CZ101_PRESET, attachHoldRepeat, createKeyboard) {
  midiActivity = (...args) => midiApi && midiApi.triggerMidiActivity(...args);

  function getJuceMidiBackendLocal() {
    return window.getJuceBackend
      ? window.getJuceBackend()
      : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
  }

  function sendMidiCc(controller, value) {
    const backend = getJuceMidiBackendLocal();
    if (backend) {
      if (typeof backend.sendMidiMessage === 'function') backend.sendMidiMessage([0xB0, controller, value]);
      if (typeof backend.emitEvent === 'function') backend.emitEvent('sendMidiMessage', [0xB0, controller, value]);
      return;
    }
    if (audioEngine && typeof audioEngine.sendMidiMessage === 'function') {
      audioEngine.sendMidiMessage(new Uint8Array([0xB0, controller, value]));
    }
  }

  keyboardInstance = createKeyboard({
    containerId: 'piano-keyboard',
    wheelPitchId: 'pitch-wheel-container',
    wheelModId: 'mod-wheel-container',
    octUpId: 'octave-up-btn',
    octDownId: 'octave-down-btn',
    ledUpId: 'octave-up-led',
    ledDownId: 'octave-down-led',
    onNoteOn: (note, velocity) => {
      const backend = getJuceMidiBackendLocal();
      const midiVelocity = Math.max(1, Math.min(127, Math.round(velocity * 127)));
      if (window.logToCpp) window.logToCpp(`Key down: note=${note} hasBackend=${!!backend}`);
      if (backend) {
        if (typeof backend.sendMidiMessage === 'function') backend.sendMidiMessage([0x90, note, midiVelocity]);
        if (typeof backend.emitEvent === 'function') backend.emitEvent('sendMidiMessage', [0x90, note, midiVelocity]);
      } else if (audioEngine) {
        audioEngine.noteOn(note, velocity);
      }
      lcdLine1.innerText = 'NOTE ON';
      lcdLine2.innerText = `MIDI NOTE: ${note}`;
      midiActivity();
    },
    onNoteOff: (note) => {
      const backend = getJuceMidiBackendLocal();
      if (backend) {
        if (typeof backend.sendMidiMessage === 'function') backend.sendMidiMessage([0x80, note, 0]);
        if (typeof backend.emitEvent === 'function') backend.emitEvent('sendMidiMessage', [0x80, note, 0]);
      } else if (audioEngine) {
        audioEngine.noteOff(note);
      }
      midiActivity();
    },
    onPitchBend: (val) => {
      const shifted = Math.round(val * 8191) + 8192;
      const lsb = shifted & 0x7F;
      const msb = (shifted >> 7) & 0x7F;
      const backend = getJuceMidiBackendLocal();
      if (backend) {
        if (typeof backend.sendMidiMessage === 'function') backend.sendMidiMessage([0xE0, lsb, msb]);
        if (typeof backend.emitEvent === 'function') backend.emitEvent('sendMidiMessage', [0xE0, lsb, msb]);
        midiActivity();
        return;
      }
      if (audioEngine && typeof audioEngine.sendMidiMessage === 'function') {
        audioEngine.sendMidiMessage(new Uint8Array([0xE0, lsb, msb]));
        midiActivity();
      }
    },
    onModWheel: (val) => {
      const intVal = Math.max(0, Math.min(127, Math.round(val * 127)));
      sendMidiCc(1, intVal);
    },
    onPanic: () => sendMidiCc(123, 0),
    onSustainChange: (on) => sendMidiCc(64, on ? 127 : 0),
    config: {
      ...CZ101_PRESET,
      startNote: 36,
      maxOctaveShift: 2,
      fixedOctaves: true,
      velocitySource: 'fixed',
      fixedVelocity: 102 / 127,
      ...keyboardCollapseOptions({ host: czKeyboardHost }),
    }
  });
  window.__kbd = keyboardInstance;
}

// --- Live SysEx Inspector (flotante transversal, nivel de módulo) ---
export function initLiveSysExInspector(inputPresetName) {
  function getLiveSysExInspector() {
    if (!liveSysExInspectorInstance) {
      setLiveSysExInspectorInstance(createLiveSysExInspector({
        title: 'CZ-101 Live SysEx Inspector',
        floating: true,
        bytesPerRow: 16,
        initialBuffer: currentActiveSysExBufferRef || new Uint8Array(0),
        onClose: () => {
          setIsSysExInspectorVisible(false);
        },
        onOpen: () => {
          setIsSysExInspectorVisible(true);
        },
        onExport: (blob, filename) => {
          const patchName = (inputPresetName?.value || 'CZ101_Patch').trim();
          const fname = filename || `${patchName}.syx`;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fname;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      }));
      liveSysExInspectorInstance.hide();
    }
    return liveSysExInspectorInstanceRef;
  }

  toggleLiveSysExInspector = () => {
    const inspector = getLiveSysExInspector();
    inspector.toggle();
    isSysExInspectorVisibleRef = inspector.isOpen();
    if (isSysExInspectorVisibleRef) {
      requestSysexDisplayUpdate();
    }
  }

  getLiveSysExInspector = getLiveSysExInspector;

  const sysexHexContentEl = document.getElementById('sysex-hex-content');
  if (sysexHexContentEl) {
    sysexHexContentEl.style.cursor = 'pointer';
    sysexHexContentEl.title = 'Click to open Live SysEx Inspector (Ctrl+I)';
    sysexHexContentEl.addEventListener('click', toggleLiveSysExInspector);
  }

  const btnCopySysex = document.getElementById('btn-copy-sysex');
  if (btnCopySysex) {
    btnCopySysex.addEventListener('click', () => {
      toggleLiveSysExInspector();
    });
  }
}

export function initPanicButton() {
  document.getElementById('btn-panic')?.addEventListener('click', () => {
    keyboardInstance.panic();
  });
}
