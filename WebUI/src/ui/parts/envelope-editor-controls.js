// Envelope Editor — slider / SUS / END / COPY / PASTE listeners (parte de envelopeEditor.js).
import { envelopeState, ENV_TYPES, selectedNode, updateEnvelopeControls } from './envelope-editor-state.js';
import { sendEnvStage, sendEnvSustain, sendEnvEnd } from './envelope-editor-send.js';
import { redrawEnvelopes } from './envelope-editor-render.js';

let envClipboard = null;

export function setupEnvelopeControlsListeners(getAudioEngine, pushUndo, lcdLine1, lcdLine2, typeKey, lineNum) {
  const sliderRate = document.getElementById(`slider-rate-env-${typeKey}-line${lineNum}`);
  const sliderLevel = document.getElementById(`slider-level-env-${typeKey}-line${lineNum}`);
  const lineKey = lineNum === 1 ? 'line1' : 'line2';

  const armUndo = (el) => {
    // One scrub session = one undo step (arm on first input, re-arm on change).
    if (!el.dataset.undoArmed) {
      el.dataset.undoArmed = '1';
      pushUndo();
    }
  };

  if (sliderRate) {
    sliderRate.addEventListener('input', (e) => {
      armUndo(sliderRate);
      const val = parseFloat(e.target.value);
      const activeNode = selectedNode[typeKey][lineKey];

      envelopeState[typeKey][lineKey].rates[activeNode] = val;
      const level = envelopeState[typeKey][lineKey].levels[activeNode];

      sendEnvStage(getAudioEngine, typeKey, lineNum, activeNode, val, level);
      document.getElementById(`val-rate-env-${typeKey}-line${lineNum}`).innerText = val.toFixed(2);
      redrawEnvelopes();
    });
    sliderRate.addEventListener('change', () => { sliderRate.dataset.undoArmed = ''; });
  }

  if (sliderLevel) {
    sliderLevel.addEventListener('input', (e) => {
      armUndo(sliderLevel);
      const val = parseFloat(e.target.value);
      const activeNode = selectedNode[typeKey][lineKey];

      envelopeState[typeKey][lineKey].levels[activeNode] = val;
      const rate = envelopeState[typeKey][lineKey].rates[activeNode];

      sendEnvStage(getAudioEngine, typeKey, lineNum, activeNode, rate, val);
      document.getElementById(`val-level-env-${typeKey}-line${lineNum}`).innerText = val.toFixed(2);
      redrawEnvelopes();
    });
    sliderLevel.addEventListener('change', () => { sliderLevel.dataset.undoArmed = ''; });
  }

  const btnSus = document.getElementById(`btn-sus-env-${typeKey}-line${lineNum}`);
  const btnEnd = document.getElementById(`btn-end-env-${typeKey}-line${lineNum}`);

  if (btnSus) {
    btnSus.addEventListener('click', () => {
      pushUndo();
      const env = envelopeState[typeKey][lineKey];
      const activeNode = selectedNode[typeKey][lineKey];

      const newPoint = env.sustainPoint === activeNode ? -1 : activeNode;
      env.sustainPoint = newPoint;
      sendEnvSustain(getAudioEngine, typeKey, lineNum, newPoint);
      updateEnvelopeControls(typeKey, lineNum);
      redrawEnvelopes();
    });
  }

  if (btnEnd) {
    btnEnd.addEventListener('click', () => {
      pushUndo();
      const env = envelopeState[typeKey][lineKey];
      const activeNode = selectedNode[typeKey][lineKey];

      const newPoint = env.endPoint === activeNode ? -1 : activeNode;
      env.endPoint = newPoint;
      sendEnvEnd(getAudioEngine, typeKey, lineNum, newPoint);
      updateEnvelopeControls(typeKey, lineNum);
      redrawEnvelopes();
    });
  }

  const btnCopy = document.getElementById(`btn-copy-env-${typeKey}-line${lineNum}`);
  const btnPaste = document.getElementById(`btn-paste-env-${typeKey}-line${lineNum}`);

  if (btnCopy) {
    btnCopy.addEventListener('click', () => {
      const env = envelopeState[typeKey][lineKey];

      envClipboard = {
        rates: [...env.rates],
        levels: [...env.levels],
        sustainPoint: env.sustainPoint,
        endPoint: env.endPoint
      };

      lcdLine1.innerText = "ENV COPIED";
      lcdLine2.innerText = `LINE ${lineNum} SAVED`;
    });
  }

  if (btnPaste) {
    btnPaste.addEventListener('click', () => {
      if (!envClipboard) {
        lcdLine1.innerText = "PASTE ERROR";
        lcdLine2.innerText = "CLIPBOARD EMPTY";
        return;
      }
      const env = envelopeState[typeKey][lineKey];

      pushUndo();
      env.rates = [...envClipboard.rates];
      env.levels = [...envClipboard.levels];
      env.sustainPoint = envClipboard.sustainPoint;
      env.endPoint = envClipboard.endPoint;

      for (let i = 0; i < 8; i++) {
        sendEnvStage(getAudioEngine, typeKey, lineNum, i, env.rates[i], env.levels[i]);
      }
      sendEnvSustain(getAudioEngine, typeKey, lineNum, env.sustainPoint);
      sendEnvEnd(getAudioEngine, typeKey, lineNum, env.endPoint);

      updateEnvelopeControls(typeKey, lineNum);
      redrawEnvelopes();

      lcdLine1.innerText = "ENV PASTED";
      lcdLine2.innerText = `LINE ${lineNum} UPDATED`;
    });
  }
}
