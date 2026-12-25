// Envelope Editor — canvas rendering (parte de envelopeEditor.js).
import { getNodeXPositions, envelopeState, ENV_ACCENTS, ENV_TYPES, selectedNode } from './envelope-editor-state.js';
import { drawMiniLfoWave } from './envelope-editor-mini-dco-lfo.js';
import { drawMiniEnvelope } from './envelope-editor-mini-env.js';

/** Draw one 8-node envelope on its canvas, backing store = display size × dpr. */
export function drawEnvelope8(typeKey, lineNum) {
  const canvas = document.getElementById(`canvas-env-${typeKey}-line${lineNum}`);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  if (cssW > 0 && cssH > 0) {
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const w = cssW > 0 ? cssW : canvas.width / dpr;
  const h = cssH > 0 ? cssH : canvas.height / dpr;

  ctx.fillStyle = '#09090e';
  ctx.fillRect(0, 0, w, h);

  const lineKey = lineNum === 1 ? 'line1' : 'line2';
  const env = envelopeState[typeKey][lineKey];
  const activeNode = selectedNode[typeKey][lineKey];

  const accentColor = ENV_ACCENTS[typeKey];
  const xPositions = getNodeXPositions(env, w);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(xPositions[i], 0);
    ctx.lineTo(xPositions[i], h);
    ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i < 8; i++) {
    const x = xPositions[i];
    const y = h - (env.levels[i] * (h - 10) + 5);
    ctx.lineTo(x, y);
  }
  ctx.stroke();

  if (env.sustainPoint >= 0 && env.sustainPoint < 8) {
    const sx = xPositions[env.sustainPoint];
    ctx.strokeStyle = 'rgba(230, 180, 0, 0.5)';
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
    ctx.stroke();
  }

  if (env.endPoint >= 0 && env.endPoint < 8) {
    const ex = xPositions[env.endPoint];
    ctx.strokeStyle = 'rgba(200, 50, 50, 0.5)';
    ctx.beginPath();
    ctx.moveTo(ex, 0);
    ctx.lineTo(ex, h);
    ctx.stroke();
  }

  for (let i = 0; i < 8; i++) {
    const x = xPositions[i];
    const y = h - (env.levels[i] * (h - 10) + 5);
    const isSelected = i === activeNode;

    ctx.fillStyle = isSelected ? '#ffffff' : accentColor;
    ctx.beginPath();
    ctx.arc(x, y, isSelected ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = isSelected ? 1.5 : 0.5;
    ctx.beginPath();
    ctx.arc(x, y, isSelected ? 5 : 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Redraw all envelopes (drawer open / window resize). */
export function redrawEnvelopes() {
  ENV_TYPES.forEach((typeKey) => {
    drawEnvelope8(typeKey, 1);
    drawEnvelope8(typeKey, 2);
  });
  if (typeof updateMiniGraphics === 'function') {
    updateMiniGraphics();
  }
}

/** Master update caller for LCD mini matrix. */
export function updateMiniGraphics() {
  const osc1w1 = parseInt(document.getElementById('OSC1_WAVEFORM')?.value || '0', 10);
  const osc1w2 = parseInt(document.getElementById('OSC1_WAVEFORM2')?.value || '0', 10);
  const osc2w1 = parseInt(document.getElementById('OSC2_WAVEFORM')?.value || '0', 10);
  const osc2w2 = parseInt(document.getElementById('OSC2_WAVEFORM2')?.value || '0', 10);

  const applyWaveSprite = (boxId, w1, isW2) => {
    const box = document.getElementById(boxId);
    if (!box) return;
    const waveIdx = isW2 ? (w1 - 1) : w1;
    if (waveIdx < 0) {
      box.style.backgroundImage = 'none';
    } else {
      box.style.backgroundImage = 'url(assets/czwavs.png)';
      box.style.backgroundSize = '100% 800%';
      box.style.backgroundRepeat = 'no-repeat';
      const yPct = (waveIdx / 7) * 100;
      box.style.backgroundPosition = `0% ${yPct}%`;
    }
  };

  applyWaveSprite('mini-box-osc1-1', osc1w1, false);
  applyWaveSprite('mini-box-osc1-2', osc1w2, true);
  applyWaveSprite('mini-box-osc2-1', osc2w1, false);
  applyWaveSprite('mini-box-osc2-2', osc2w2, true);

  const lfoW = document.getElementById('LFO_WAVE')?.value || 0;
  drawMiniLfoWave('mini-canvas-lfo', lfoW);

  drawMiniEnvelope('mini-canvas-dca', 'dca');
  drawMiniEnvelope('mini-canvas-dcw', 'dcw');
  drawMiniEnvelope('mini-canvas-pitch', 'pitch');
}
