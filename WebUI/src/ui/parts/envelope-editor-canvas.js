// Envelope Editor — canvas pointer/drag interaction (parte de envelopeEditor.js).
import { getNodeXPositions, envelopeState, ENV_TYPES, selectedNode, updateEnvelopeControls } from './envelope-editor-state.js';
import { sendEnvStage } from './envelope-editor-send.js';
import { redrawEnvelopes } from './envelope-editor-render.js';

export function setupCanvasInteractions(getAudioEngine, pushUndo, typeKey, lineNum) {
  const canvas = document.getElementById(`canvas-env-${typeKey}-line${lineNum}`);
  if (!canvas) return;

  let isDragging = false;

  const getStageFromX = (clientX) => {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const lineKey = lineNum === 1 ? 'line1' : 'line2';
    const env = envelopeState[typeKey][lineKey];
    const xPositions = getNodeXPositions(env, rect.width);

    let closest = 0;
    let minDistance = Infinity;
    for (let i = 0; i < 8; i++) {
      let dist = Math.abs(x - xPositions[i]);
      if (dist < minDistance) {
        minDistance = dist;
        closest = i;
      }
    }
    return closest;
  };

  const handleDrag = (clientY) => {
    const rect = canvas.getBoundingClientRect();
    const y = clientY - rect.top;
    const level = 1 - Math.max(0, Math.min(1, (y - 5) / (rect.height - 10)));

    const lineKey = lineNum === 1 ? 'line1' : 'line2';
    const activeNode = selectedNode[typeKey][lineKey];

    envelopeState[typeKey][lineKey].levels[activeNode] = parseFloat(level.toFixed(2));

    const rate = envelopeState[typeKey][lineKey].rates[activeNode];
    sendEnvStage(getAudioEngine, typeKey, lineNum, activeNode, rate, parseFloat(level.toFixed(2)));

    updateEnvelopeControls(typeKey, lineNum);
    redrawEnvelopes();
  };

  canvas.addEventListener('mousedown', (e) => {
    // Envelope drags are custom controls (ids are not in PARAM_MAP), so the
    // global undo-arm listeners never fire for them. Arm here so one drag
    // session = one undo step, mirroring the registry controls.
    if (!canvas.dataset.undoArmed) {
      canvas.dataset.undoArmed = '1';
      pushUndo();
    }
    isDragging = true;
    const stage = getStageFromX(e.clientX);
    const lineKey = lineNum === 1 ? 'line1' : 'line2';
    selectedNode[typeKey][lineKey] = stage;
    handleDrag(e.clientY);
  });

  canvas.addEventListener('mousemove', (e) => {
    if (isDragging) {
      handleDrag(e.clientY);
    }
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
    // Re-arm so the next drag starts a fresh undo step.
    if (canvas.dataset.undoArmed) canvas.dataset.undoArmed = '';
  });
}
