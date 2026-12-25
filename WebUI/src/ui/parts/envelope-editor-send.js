// Envelope Editor — enviar etapas/sostenido/final al motor o backend (parte de envelopeEditor.js).
import { ENV_TYPE_INDEX } from './envelope-editor-state.js';

const backendOf = () => window.getJuceBackend ? window.getJuceBackend() : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));

export function sendEnvStage(getAudioEngine, typeKey, lineNum, stage, rate, level) {
  const envType = ENV_TYPE_INDEX[typeKey];
  const backend = backendOf();
  if (backend) {
    if (typeof backend.setEnvelopeStage === 'function') backend.setEnvelopeStage(envType, lineNum, stage, rate, level);
    if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeStage', { envType, line: lineNum, stage, rate, level });
  }
  const audioEngine = getAudioEngine();
  if (audioEngine) {
    audioEngine.setEnvelopeStage(envType, lineNum, stage, rate, level);
  }
}

export function sendEnvSustain(getAudioEngine, typeKey, lineNum, point) {
  const envType = ENV_TYPE_INDEX[typeKey];
  const backend = backendOf();
  if (backend) {
    if (typeof backend.setEnvelopeSustain === 'function') backend.setEnvelopeSustain(envType, lineNum, point);
    if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeSustain', { envType, line: lineNum, point });
  }
  const audioEngine = getAudioEngine();
  if (audioEngine) {
    audioEngine.setEnvelopeSustain(envType, lineNum, point);
  }
}

export function sendEnvEnd(getAudioEngine, typeKey, lineNum, point) {
  const envType = ENV_TYPE_INDEX[typeKey];
  const backend = backendOf();
  if (backend) {
    if (typeof backend.setEnvelopeEnd === 'function') backend.setEnvelopeEnd(envType, lineNum, point);
    if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeEnd', { envType, line: lineNum, point });
  }
  const audioEngine = getAudioEngine();
  if (audioEngine) {
    audioEngine.setEnvelopeEnd(envType, lineNum, point);
  }
}
