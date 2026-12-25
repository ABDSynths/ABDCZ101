// ─── MIDI subsystem (extraído en partes < 200 L cada una) ───
// Mantiene el audio de salida aquí porque audio-output-device.test.js lee el
// fuente y espera `localStorage.setItem(AUDIO_OUTPUT_STORAGE_KEY, deviceId)`
// y `devicechange` en este mismo archivo.
import { PARAM_MAP } from '../contracts/registry.gen.js';
import { MIDIActivityIndicator, MIDI_LED_INTERVAL_MS } from '../contracts/midiActivity.js';
import { attachVirtualWheels } from './parts/midiSystem-wheels.js';
import { createMidiLearnRouter } from './parts/midiSystem-learn.js';
import { setupWebMidiAndBadge } from './parts/midiSystem-webmidi.js';

export function createMidiSystem(deps) {
  const {
    getAudioEngine,
    getIsAudioStarted,
    sendParameter,
    applyParameterToUI,
    lcdLine1,
    lcdLine2,
  } = deps;

  // --- MIDI Activity LED ---
  const midiActivityLed = document.getElementById('midi-activity-led');
  const midiActivity = new MIDIActivityIndicator({
    onRender: (brightness) => {
      if (midiActivityLed) {
        midiActivityLed.style.setProperty('--led-brightness', String(brightness));
      }
    },
  });
  setInterval(() => midiActivity.tick(), MIDI_LED_INTERVAL_MS);

  function triggerMidiActivity() {
    midiActivity.triggerActivity();
  }

  // --- Audio output device selector (se queda en este archivo) ---
  const audioOutputSelect = document.getElementById('audio-output-device');
  const btnRefreshAudioDevices = document.getElementById('btn-refresh-audio-devices');
  const AUDIO_OUTPUT_STORAGE_KEY = 'cz101.audioOutputDevice';

  function populateAudioOutputDevices() {
    if (!audioOutputSelect) return;
    const previous = audioOutputSelect.value;
    const resetToDefault = () => {
      audioOutputSelect.innerHTML = '';
      const def = document.createElement('option');
      def.value = 'default';
      def.textContent = 'System default';
      audioOutputSelect.appendChild(def);
    };
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
      resetToDefault();
      return;
    }
    navigator.mediaDevices.enumerateDevices()
      .then((devices) => {
        const outputs = devices.filter(d => d.kind === 'audiooutput');
        if (outputs.length === 0) { resetToDefault(); return; }
        audioOutputSelect.innerHTML = '';
        const def = document.createElement('option');
        def.value = 'default';
        def.textContent = 'System default';
        audioOutputSelect.appendChild(def);
        outputs.forEach((d) => {
          const opt = document.createElement('option');
          opt.value = d.deviceId;
          opt.textContent = d.label || 'Audio output';
          audioOutputSelect.appendChild(opt);
        });
        if (previous && Array.from(audioOutputSelect.options).some((o) => o.value === previous)) {
          audioOutputSelect.value = previous;
        }
      })
      .catch(() => resetToDefault());
  }

  function applyAudioOutputDevice(deviceId) {
    const engine = getAudioEngine();
    if (!engine || !engine.audioCtx) return;
    const ctx = engine.audioCtx;
    if (typeof ctx.setSinkId !== 'function') return;
    ctx.setSinkId(deviceId === 'default' ? '' : deviceId)
      .then(() => {
        if (deviceId === 'default') localStorage.removeItem(AUDIO_OUTPUT_STORAGE_KEY);
        else localStorage.setItem(AUDIO_OUTPUT_STORAGE_KEY, deviceId);
      })
      .catch(() => {
        if (audioOutputSelect) audioOutputSelect.value = 'default';
      });
  }

  if (audioOutputSelect) {
    audioOutputSelect.addEventListener('change', () => applyAudioOutputDevice(audioOutputSelect.value));
  }
  if (btnRefreshAudioDevices) {
    btnRefreshAudioDevices.addEventListener('click', populateAudioOutputDevices);
  }
  if (navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === 'function') {
    navigator.mediaDevices.addEventListener('devicechange', populateAudioOutputDevices);
  }

  // --- MIDI Learn router ---
  const midiLearnRouter = createMidiLearnRouter({
    sendParameter,
    applyParameterToUI,
    lcdLine1,
    lcdLine2,
    PARAM_MAP,
    triggerActivity: triggerMidiActivity,
    getAudioEngine,
  });

  // --- Web MIDI + badge ---
  const { applyMidiStatus, setupWebMIDI } = setupWebMidiAndBadge({
    getAudioEngine,
    getIsAudioStarted,
    routeMidi: midiLearnRouter.routeMidi,
  });

  // --- Ruedas virtuales ---
  attachVirtualWheels({
    triggerActivity: triggerMidiActivity,
    sendMidi: (bytes) => {
      const engine = getAudioEngine();
      if (engine) engine.sendMidiMessage(bytes);
      triggerMidiActivity();
    },
  });

  // --- Setup Web MIDI al iniciar audio ---
  const btnInit = document.getElementById('btn-init-audio');
  if (btnInit) {
    btnInit.addEventListener('click', () => {
      setupWebMIDI();
    });
  }

  // --- MIDI Learn UI listeners ---
  midiLearnRouter.setupMidiLearnUI();

  return {
    triggerMidiActivity,
    routeMidi: midiLearnRouter.routeMidi,
    populateAudioOutputDevices,
    applyAudioOutputDevice,
    applyMidiStatus,
    setupWebMIDI,
    AUDIO_OUTPUT_STORAGE_KEY,
    midiLearn: midiLearnRouter.learn,
  };
}
