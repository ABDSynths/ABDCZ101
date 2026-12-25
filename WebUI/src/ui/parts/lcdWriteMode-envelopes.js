// Operaciones de envolventes para lcdWriteMode (extraído para < 200 L).
export function createEnvelopeOps({
  envelopeState,
  ENV_TYPES,
  updateEnvelopeControls,
  redrawEnvelopes,
  getAudioEngine,
}) {
  const envTypeMap = { dca: 2, dcw: 1, pitch: 0 };

  const pushEnvelopesToEngine = (envs) => {
    const backend =
      window.getJuceBackend ? window.getJuceBackend() : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
    const audioEngine = getAudioEngine();
    ['dca', 'dcw', 'pitch'].forEach((typeKey) => {
      ['line1', 'line2'].forEach((lineKey) => {
        const env = envs[typeKey][lineKey];
        const envType = envTypeMap[typeKey];
        const line = lineKey === 'line1' ? 1 : 2;
        if (backend) {
          for (let i = 0; i < 8; i++) {
            if (typeof backend.setEnvelopeStage === 'function')
              backend.setEnvelopeStage(envType, line, i, env.rates[i], env.levels[i]);
            if (typeof backend.emitEvent === 'function')
              backend.emitEvent('setEnvelopeStage', {
                envType,
                line,
                stage: i,
                rate: env.rates[i],
                level: env.levels[i],
              });
          }
          if (typeof backend.setEnvelopeSustain === 'function')
            backend.setEnvelopeSustain(envType, line, env.sustainPoint);
          if (typeof backend.emitEvent === 'function')
            backend.emitEvent('setEnvelopeSustain', { envType, line, point: env.sustainPoint });
          if (typeof backend.setEnvelopeEnd === 'function')
            backend.setEnvelopeEnd(envType, line, env.endPoint);
          if (typeof backend.emitEvent === 'function')
            backend.emitEvent('setEnvelopeEnd', { envType, line, point: env.endPoint });
        }
        if (audioEngine) {
          for (let i = 0; i < 8; i++) {
            audioEngine.setEnvelopeStage(envType, line, i, env.rates[i], env.levels[i]);
          }
          audioEngine.setEnvelopeSustain(envType, line, env.sustainPoint);
          audioEngine.setEnvelopeEnd(envType, line, env.endPoint);
        }
      });
    });
  };

  const restoreEnvelopesToState = (envs) => {
    ['dca', 'dcw', 'pitch'].forEach((typeKey) => {
      ['line1', 'line2'].forEach((lineKey) => {
        const src = envs[typeKey][lineKey];
        const dest = envelopeState[typeKey][lineKey];
        dest.rates = [...src.rates];
        dest.levels = [...src.levels];
        dest.sustainPoint = src.sustainPoint;
        dest.endPoint = src.endPoint;
      });
    });
    ENV_TYPES.forEach((typeKey) => {
      updateEnvelopeControls(typeKey, 1);
      updateEnvelopeControls(typeKey, 2);
    });
    redrawEnvelopes();
  };

  return { pushEnvelopesToEngine, restoreEnvelopesToState };
}
