// WebUI/src/ui/parts/navbar-undo.js — Undo/Redo del navbar (parte de navbar.js).
export function createUndoFunctions(deps) {
  const { PARAMETER_REGISTRY, PARAM_MAP, rawToNormalized, sendParameter, applyParameterToUI, envelopeState, ENV_TYPES, updateEnvelopeControls, redrawEnvelopes, getAudioEngine, lcdLine1, lcdLine2, updateLCD } = deps;

  const UNDO_LIMIT = 32;
  let undoStack = [];
  let redoStack = [];
  let undoLocked = false;

  const capturePatchSnapshot = () => {
    const params = {};
    PARAMETER_REGISTRY.parameters.forEach(p => {
      const el = document.getElementById(p.id);
      if (!el) return;
      params[p.id] = el.tagName === 'BUTTON'
        ? (el.classList.contains('active') ? 1 : 0)
        : parseFloat(el.value);
    });
    return { params, envelopes: JSON.parse(JSON.stringify(envelopeState)) };
  };

  const pushUndo = () => {
    if (undoLocked) return;
    undoStack.push(capturePatchSnapshot());
    if (undoStack.length > UNDO_LIMIT) undoStack.shift();
    redoStack = [];
  };

  const restorePatchSnapshot = (snap) => {
    undoLocked = true;
    try {
      Object.entries(snap.params).forEach(([id, rawVal]) => {
        const spec = PARAM_MAP.get(id);
        if (!spec) return;
        const norm = rawToNormalized(id, rawVal);
        sendParameter(id, norm);
        applyParameterToUI(id, norm);
      });
      const envTypeMap = { dca: 2, dcw: 1, pitch: 0 };
      ['dca', 'dcw', 'pitch'].forEach(typeKey => {
        ['line1', 'line2'].forEach(lineKey => {
          const src = snap.envelopes[typeKey][lineKey];
          const dest = envelopeState[typeKey][lineKey];
          dest.rates = [...src.rates];
          dest.levels = [...src.levels];
          dest.sustainPoint = src.sustainPoint;
          dest.endPoint = src.endPoint;
          const backend = window.getJuceBackend ? window.getJuceBackend() : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend));
          const envType = envTypeMap[typeKey];
          const line = lineKey === 'line1' ? 1 : 2;
          if (backend) {
            for (let i = 0; i < 8; i++) {
              if (typeof backend.setEnvelopeStage === 'function') backend.setEnvelopeStage(envType, line, i, src.rates[i], src.levels[i]);
              if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeStage', { envType, line, stage: i, rate: src.rates[i], level: src.levels[i] });
            }
            if (typeof backend.setEnvelopeSustain === 'function') backend.setEnvelopeSustain(envType, line, src.sustainPoint);
            if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeSustain', { envType, line, point: src.sustainPoint });
            if (typeof backend.setEnvelopeEnd === 'function') backend.setEnvelopeEnd(envType, line, src.endPoint);
            if (typeof backend.emitEvent === 'function') backend.emitEvent('setEnvelopeEnd', { envType, line, point: src.endPoint });
          }
          const engine = getAudioEngine();
          if (engine) {
            for (let i = 0; i < 8; i++) {
              engine.setEnvelopeStage(envType, line, i, src.rates[i], src.levels[i]);
            }
            engine.setEnvelopeSustain(envType, line, src.sustainPoint);
            engine.setEnvelopeEnd(envType, line, src.endPoint);
          }
        });
      });
      ENV_TYPES.forEach(typeKey => {
        updateEnvelopeControls(typeKey, 1);
        updateEnvelopeControls(typeKey, 2);
      });
      redrawEnvelopes();
    } finally {
      undoLocked = false;
    }
  };

  // Snapshot BEFORE a manual parameter edit so Undo captures the previous state.
  document.addEventListener('mousedown', (e) => {
    if (e.target && e.target.id && PARAM_MAP.has(e.target.id) && !e.target.dataset.undoArmed) {
      if (e.target === document.getElementById('OPERATION_MODE')) return;
      e.target.dataset.undoArmed = '1';
      pushUndo();
    }
  }, true);

  document.addEventListener('touchstart', (e) => {
    if (e.target && e.target.id && PARAM_MAP.has(e.target.id) && !e.target.dataset.undoArmed) {
      if (e.target === document.getElementById('OPERATION_MODE')) return;
      e.target.dataset.undoArmed = '1';
      pushUndo();
    }
  }, true);

  document.addEventListener('focus', (e) => {
    if (e.target && e.target.id && PARAM_MAP.has(e.target.id) && !e.target.dataset.undoArmed) {
      if (e.target === document.getElementById('OPERATION_MODE')) return;
      e.target.dataset.undoArmed = '1';
      pushUndo();
    }
  }, true);

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id && PARAM_MAP.has(e.target.id)) {
      e.target.dataset.undoArmed = '';
    }
  }, true);

  const doUndo = () => {
    if (undoStack.length === 0) { flashLcd('UNDO', 'NOTHING TO UNDO'); return; }
    redoStack.push(capturePatchSnapshot());
    restorePatchSnapshot(undoStack.pop());
    flashLcd('UNDO', 'PATCH RESTORED');
  };

  const doRedo = () => {
    if (redoStack.length === 0) { flashLcd('REDO', 'NOTHING TO REDO'); return; }
    undoStack.push(capturePatchSnapshot());
    restorePatchSnapshot(redoStack.pop());
    flashLcd('REDO', 'PATCH RESTORED');
  };

  function flashLcd(line1, line2) {
    if (lcdLine1) lcdLine1.innerText = line1;
    if (lcdLine2) lcdLine2.innerText = line2;
    setTimeout(() => updateLCD(), 1200);
  }

  return { capturePatchSnapshot, pushUndo, restorePatchSnapshot, doUndo, doRedo, flashLcd, undoStack, redoStack, undoLocked };
}
