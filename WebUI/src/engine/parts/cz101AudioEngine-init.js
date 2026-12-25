// Setup del AudioWorklet y del canal de mensajes del worklet (parte grande de
// CZ101AudioEngine.initialize). Se importa en cz101AudioEngine.js para mantener
// ese archivo por debajo de 200 líneas.
export function setupWorklet(engine) {
  return new Promise((resolve) => {
    engine.workletNode.port.onmessage = (event) => {
      if (event.data.type === 'WASM_READY') {
        engine.isReady = true;
        resolve(true);
      } else if (event.data.type === 'SYSEX_LOADED') {
        if (engine.onSysExLoaded) {
          engine.onSysExLoaded(event.data.params, event.data.envelopes);
        }
      } else if (event.data.type === 'PRESET_LOADED') {
        if (engine.onPresetLoaded) {
          engine.onPresetLoaded(event.data.params, event.data.index, event.data.envelopes);
        }
      } else if (event.data.type === 'PRESET_SAVED') {
        if (engine.onPresetSaved) {
          engine.onPresetSaved(event.data.index, event.data.name);
        }
      } else if (event.data.type === 'BANK_LOADED') {
        if (engine.onBankLoaded) {
          engine.onBankLoaded(event.data.names, event.data.params, event.data.envelopes);
        }
      } else if (event.data.type === 'BANK_SAVED') {
        if (engine._bankJsonCapture) {
          const cb = engine._bankJsonCapture;
          engine._bankJsonCapture = null;
          cb(event.data.jsonStr);
        } else if (engine.onBankSaved) {
          engine.onBankSaved(event.data.jsonStr);
        }
      } else if (event.data.type === 'SYSEX_SAVED') {
        if (engine.onSysExSaved) {
          engine.onSysExSaved(event.data.sysexBytes, event.data.name);
        }
      } else if (event.data.type === 'AUDIO_SCOPE') {
        engine.scopeSamples = event.data.data ? event.data.data.samples : event.data.samples;
        if (engine.onScopeUpdated) engine.onScopeUpdated(engine.scopeSamples);
      }
    };
    engine.workletNode.connect(engine.audioCtx.destination);
    engine.workletNode.port.postMessage({
      type: 'INIT_WASM',
      data: { sampleRate: engine.audioCtx.sampleRate },
    });
  });
}
