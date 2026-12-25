// Envelope Editor — setup + state sync (parte de envelopeEditor.js).
// Importa de todas las otras partes (punto final del grafo de dependencias).
import { setupCanvasInteractions } from './envelope-editor-canvas.js';
import { setupEnvelopeControlsListeners } from './envelope-editor-controls.js';
import { envelopeState, ENV_TYPES, selectedNode, updateEnvelopeControls } from './envelope-editor-state.js';
import { redrawEnvelopes, updateMiniGraphics } from './envelope-editor-render.js';

export function setupEnvelopeEditors(getAudioEngine, pushUndo, lcdLine1, lcdLine2) {
  ENV_TYPES.forEach(typeKey => {
    setupCanvasInteractions(getAudioEngine, pushUndo, typeKey, 1);
    setupCanvasInteractions(getAudioEngine, pushUndo, typeKey, 2);
    setupEnvelopeControlsListeners(getAudioEngine, pushUndo, lcdLine1, lcdLine2, typeKey, 1);
    setupEnvelopeControlsListeners(getAudioEngine, pushUndo, lcdLine1, lcdLine2, typeKey, 2);
    updateEnvelopeControls(typeKey, 1);
    updateEnvelopeControls(typeKey, 2);
  });
  redrawEnvelopes();
  updateMiniGraphics();
}

/** Copy one envelope's full state into every line of all types, then redraw. */
export function copyEnvelopesToState(envelopes) {
  if (!envelopes) return;
  ['dca', 'dcw', 'pitch'].forEach((typeKey) => {
    ['line1', 'line2'].forEach((lineKey) => {
      if (envelopes[typeKey] && envelopes[typeKey][lineKey]) {
        const src = envelopes[typeKey][lineKey];
        const dest = envelopeState[typeKey][lineKey];
        dest.rates = [...src.rates];
        dest.levels = [...src.levels];
        dest.sustainPoint = src.sustainPoint;
        dest.endPoint = src.endPoint;
      }
    });
  });
  ENV_TYPES.forEach(typeKey => {
    updateEnvelopeControls(typeKey, 1);
    updateEnvelopeControls(typeKey, 2);
  });
  redrawEnvelopes();
}

export function updateEnvelopeGraphs() {
  redrawEnvelopes();
}
