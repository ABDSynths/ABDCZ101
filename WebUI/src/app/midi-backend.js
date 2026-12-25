// WebUI/src/app/midi-backend.js — Backend JUCE para MIDI (extraído de app.js).
export function getJuceMidiBackend() {
  return window.getJuceBackend
    ? window.getJuceBackend()
    : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
}
