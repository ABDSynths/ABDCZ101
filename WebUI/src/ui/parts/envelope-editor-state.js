// Envelope Editor — estado y utilidades puras (parte de envelopeEditor.js).
// Datos por tipo (DCA/DCW/Pitch) y conversión de posición X de nodo.
// No importa de otras partes de este módulo (sin ciclos de dependencia).
import { PARAM_MAP } from '../../contracts/registry.gen.js';

export const ENV_TYPES = ['dca', 'dcw', 'pitch'];
export const ENV_TYPE_INDEX = { dca: 2, dcw: 1, pitch: 0 };
export const ENV_ACCENTS = { dca: '#00ffcc', dcw: '#ffa500', pitch: '#d28eff' };

export const selectedNode = {
  dca: { line1: 0, line2: 0 },
  dcw: { line1: 0, line2: 0 },
  pitch: { line1: 0, line2: 0 }
};

let envClipboard = null;

export const envelopeState = {
  dca: {
    line1: { rates: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], levels: [0.8, 0.6, 0.8, 0.8, 0.1, 0.3, 0.8, 0.9], sustainPoint: 2, endPoint: 3 },
    line2: { rates: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], levels: [0.0, 0.0, 0.0, 0.8, 0.0, 0.0, 0.0, 0.0], sustainPoint: 3, endPoint: 4 }
  },
  dcw: {
    line1: { rates: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], levels: [0.8, 0.6, 0.6, 0.0, 0.0, 0.0, 0.0, 0.0], sustainPoint: 2, endPoint: 3 },
    line2: { rates: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], levels: [0.8, 0.6, 0.6, 0.0, 0.0, 0.0, 0.0, 0.0], sustainPoint: 2, endPoint: 3 }
  },
  pitch: {
    line1: { rates: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], levels: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], sustainPoint: 2, endPoint: 3 },
    line2: { rates: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], levels: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], sustainPoint: 2, endPoint: 3 }
  }
};

/** X positions of the 8 nodes along the envelope width (exponential rate scale). */
export function getNodeXPositions(env, w) {
  let times = [];
  let totalTime = 0;
  for (let i = 0; i < 8; i++) {
    let r = Math.max(0, Math.min(99, env.rates[i] || 0)) / 99.0;
    let t = Math.pow(1.0 - r, 3) + 0.02;
    times.push(t);
    totalTime += t;
  }
  let positions = [];
  let acc = 0;
  for (let i = 0; i < 8; i++) {
    acc += times[i];
    positions.push((acc / totalTime) * w);
  }
  return positions;
}

/** Refresh slider labels + SUS/END active states for one line. */
export function updateEnvelopeControls(typeKey, lineNum) {
  const lineKey = lineNum === 1 ? 'line1' : 'line2';
  const env = envelopeState[typeKey][lineKey];
  const activeNode = selectedNode[typeKey][lineKey];

  const lblNode = document.getElementById(`lbl-node-env-${typeKey}-line${lineNum}`);
  if (lblNode) lblNode.innerText = (activeNode + 1).toString();

  const sliderRate = document.getElementById(`slider-rate-env-${typeKey}-line${lineNum}`);
  const sliderLevel = document.getElementById(`slider-level-env-${typeKey}-line${lineNum}`);
  const valRate = document.getElementById(`val-rate-env-${typeKey}-line${lineNum}`);
  const valLevel = document.getElementById(`val-level-env-${typeKey}-line${lineNum}`);

  if (sliderRate) {
    sliderRate.value = env.rates[activeNode];
    sliderRate.dispatchEvent(new CustomEvent('filmstrip-update'));
  }
  if (sliderLevel) {
    sliderLevel.value = env.levels[activeNode];
    sliderLevel.dispatchEvent(new CustomEvent('filmstrip-update'));
  }
  if (valRate) valRate.innerText = env.rates[activeNode].toFixed(2);
  if (valLevel) valLevel.innerText = env.levels[activeNode].toFixed(2);

  const btnSus = document.getElementById(`btn-sus-env-${typeKey}-line${lineNum}`);
  const btnEnd = document.getElementById(`btn-end-env-${typeKey}-line${lineNum}`);
  if (btnSus) btnSus.classList.toggle('active', env.sustainPoint === activeNode);
  if (btnEnd) btnEnd.classList.toggle('active', env.endPoint === activeNode);
}
