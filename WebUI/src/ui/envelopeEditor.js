// Envelope Editor — fachada que re-exporta todo desde las partes (< 200 L cada una).
// Las exportaciones públicas y la firma de createEnvelopeEditor se conservan
// idénticas para app.js (ENV_TYPES, ENV_TYPE_INDEX, ENV_ACCENTS, envelopeState,
// redrawEnvelopes, updateEnvelopeControls, copyEnvelopesToState,
// updateMiniGraphics, updateEnvelopeGraphs, setupEnvelopeEditors).
// createEnvelopeEditor returns these names, so it needs them in scope as well as
// re-exported. A re-export does not bind the name inside this module.
import {
  ENV_TYPES,
  ENV_TYPE_INDEX,
  ENV_ACCENTS,
  envelopeState,
  updateEnvelopeControls,
} from './parts/envelope-editor-state.js';
import { copyEnvelopesToState, updateEnvelopeGraphs, setupEnvelopeEditors } from './parts/envelope-editor-setup.js';
import { redrawEnvelopes, updateMiniGraphics } from './parts/envelope-editor-render.js';

export {
  ENV_TYPES,
  ENV_TYPE_INDEX,
  ENV_ACCENTS,
  envelopeState,
  updateEnvelopeControls
} from './parts/envelope-editor-state.js';
export {
  copyEnvelopesToState,
  updateEnvelopeGraphs,
  setupEnvelopeEditors
} from './parts/envelope-editor-setup.js';
export {
  drawEnvelope8,
  redrawEnvelopes,
  updateMiniGraphics
} from './parts/envelope-editor-render.js';
export { setupCanvasInteractions } from './parts/envelope-editor-canvas.js';
export { setupEnvelopeControlsListeners } from './parts/envelope-editor-controls.js';
export { sendEnvStage, sendEnvSustain, sendEnvEnd } from './parts/envelope-editor-send.js';

export function createEnvelopeEditor(deps) {
  const getAudioEngine = deps.getAudioEngine;
  const pushUndo = (...args) => deps.getPushUndo()(...args);
  const lcdLine1 = deps.lcdLine1;
  const lcdLine2 = deps.lcdLine2;

  return {
    ENV_TYPES,
    ENV_TYPE_INDEX,
    ENV_ACCENTS,
    envelopeState,
    redrawEnvelopes,
    updateEnvelopeControls,
    copyEnvelopesToState,
    updateMiniGraphics,
    updateEnvelopeGraphs,
    setupEnvelopeEditors: () => setupEnvelopeEditors(getAudioEngine, pushUndo, lcdLine1, lcdLine2)
  };
}
