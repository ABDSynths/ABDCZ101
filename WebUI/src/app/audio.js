// WebUI/src/app/audio.js — Inicialización del motor WASM (extraído de app.js).
import { CZ101AudioEngine } from '../engine/cz101AudioEngine.js';
import { audioEngine as audioEngineRef, isAudioStarted as isAudioStartedRef, setAudioEngine, setIsAudioStarted, state } from './state.js';
import { PARAMETER_REGISTRY, rawToNormalized } from '../contracts/registry.gen.js';
import { sendParameter, applyParameterToUI } from './parameters.js';
import { copyEnvelopesToState, updateEnvelopeGraphs, redrawEnvelopes } from '../ui/envelopeEditor.js';
import { requestSysexDisplayUpdate } from './sysex.js';
import { enableBankUI } from './presets.js';
import { lcdLine1 as lcdLine1Ref, lcdLine2 as lcdLine2Ref } from './refs.js';

export function initAudioEngine(btnInit, midiApi) {
  btnInit.addEventListener('click', async () => {
    if (isAudioStartedRef) return;

    if (window.__JUCE__) {
      setIsAudioStarted(true);
      btnInit.innerText = 'C++ ENGINE ONLINE';
      btnInit.disabled = true;
      btnInit.classList.add('connected');
      lcdLine1Ref.innerText = 'CZ-101 C++ ONLINE';
      lcdLine2Ref.innerText = 'READY TO PLAY';
      enableBankUI();
      return;
    }

    lcdLine1Ref.innerText = 'INITIALIZING WASM...';
    try {
      const engine = new CZ101AudioEngine();
      setAudioEngine(engine);
      await engine.initialize();

      setIsAudioStarted(true);
      btnInit.innerText = 'AUDIO ONLINE';
      btnInit.disabled = true;
      btnInit.classList.add('connected');

      if (midiApi) midiApi.populateAudioOutputDevices();
      const savedOutput = localStorage.getItem(midiApi ? midiApi.AUDIO_OUTPUT_STORAGE_KEY : 'cz101.audioOutputDevice');
      const audioOutputSelectEl = document.getElementById('audio-output-device');
      if (savedOutput && audioOutputSelectEl) audioOutputSelectEl.value = savedOutput;
      if (midiApi) midiApi.applyAudioOutputDevice(audioOutputSelectEl ? audioOutputSelectEl.value : 'default');
      lcdLine1Ref.innerText = 'CZ-101 WASM ONLINE';
      lcdLine2Ref.innerText = 'READY TO PLAY';
      enableBankUI();
      PARAMETER_REGISTRY.parameters.forEach(p => {
        const el = document.getElementById(p.id);
        if (!el) return;
        const rawVal = el.tagName === 'BUTTON' ? (el.classList.contains('active') ? 1 : 0) : parseFloat(el.value);
        sendParameter(p.id, rawToNormalized(p.id, rawVal));
      });
      updateEnvelopeGraphs();
      audioEngineRef.onSysExLoaded = (params, envelopes) => {
        lcdLine1Ref.innerText = "PRESET LOADED";
        lcdLine2Ref.innerText = "SYSEX IMPORT SUCCESS";
        Object.keys(params).forEach(id => applyParameterToUI(id, params[id]));
        if (envelopes) copyEnvelopesToState(envelopes);
        state.applyModernMatrixSeeds();
        requestSysexDisplayUpdate();
      };
      redrawEnvelopes();
      requestSysexDisplayUpdate();
      try {
        if (navigator.requestMIDIAccess) {
          const midiAccess = await navigator.requestMIDIAccess();
          midiAccess.inputs.forEach(input => {
            input.onmidimessage = (event) => {
              if (event.data && event.data.length && midiApi) midiApi.routeMidi(event.data);
            };
          });
          midiAccess.onstatechange = (e) => {
            if (e.port.type === 'input' && e.port.state === 'connected') {
              e.port.onmidimessage = (event) => {
                if (event.data && event.data.length && midiApi) midiApi.routeMidi(event.data);
              };
            };
          };
        }
      } catch (midiErr) {
        console.warn('[MIDI] Web MIDI API unavailable:', midiErr.message || midiErr);
      }
    } catch (err) {
      console.error('Audio initialization failed:', err);
      lcdLine1Ref.innerText = 'INIT FAILED!';
      lcdLine2Ref.innerText = 'CHECK CONSOLE ERROR';
    }
  });
}
