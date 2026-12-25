// Envelope Editor — mini envelope renderers (parte de envelopeEditor.js).
// Importa envelopeState de la parte de estado (sin ciclos de dependencia).
import { envelopeState } from './envelope-editor-state.js';
export function drawMiniEnvelope(canvasId, typeKey) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(28, 34, 30, 0.15)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  const stepWidth = w / 8;
  for (let i = 1; i < 8; i++) {
    const x = stepWidth * i;
    ctx.moveTo(x, 0); ctx.lineTo(x, h);
  }
  for (let y = h / 4; y < h; y += h / 4) {
    ctx.moveTo(0, y); ctx.lineTo(w, y);
  }
  ctx.stroke();

  drawEnvLine(ctx, w, h, typeKey, 1, '#1c221e', false);
  drawEnvLine(ctx, w, h, typeKey, 2, 'rgba(28, 34, 30, 0.5)', true);
}

export function drawEnvLine(ctx, w, h, typeKey, lineNum, color, isDashed) {
  const lineKey = lineNum === 1 ? 'line1' : 'line2';
  const env = envelopeState[typeKey][lineKey];
  if (!env || !env.levels) return;

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  if (isDashed) {
    ctx.setLineDash([2, 1]);
  } else {
    ctx.setLineDash([]);
  }

  ctx.beginPath();
  ctx.moveTo(0, h - 2);
  const stepWidth = w / 8;
  for (let i = 0; i < 8; i++) {
    const x = (i + 1) * stepWidth;
    const y = h - (env.levels[i] * (h - 6) + 3);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}
