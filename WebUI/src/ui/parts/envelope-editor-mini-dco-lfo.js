// Envelope Editor — mini DCO / LFO waveform renderers (parte de envelopeEditor.js).
// No importa de otras partes de este módulo.
export function drawMiniDcoWave(canvasId, waveVal1, waveVal2) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(232, 163, 61, 0.08)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
  ctx.stroke();

  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 1.2;
  ctx.beginPath();

  function drawWaveformSegment(wave, startX, endX) {
    const midY = h / 2;
    const amp = h / 2 - 4;
    const len = endX - startX;

    if (wave === 0) { // Sawtooth
      ctx.moveTo(startX, midY + amp);
      ctx.lineTo(endX, midY - amp);
      ctx.lineTo(endX, midY + amp);
    } else if (wave === 1) { // Square
      ctx.moveTo(startX, midY + amp);
      ctx.lineTo(startX, midY - amp);
      ctx.lineTo(startX + len / 2, midY - amp);
      ctx.lineTo(startX + len / 2, midY + amp);
      ctx.lineTo(endX, midY + amp);
      ctx.lineTo(endX, midY - amp);
    } else if (wave === 2) { // Pulse
      ctx.moveTo(startX, midY + amp);
      ctx.lineTo(startX, midY - amp);
      ctx.lineTo(startX + len / 4, midY - amp);
      ctx.lineTo(startX + len / 4, midY + amp);
      ctx.lineTo(endX, midY + amp);
      ctx.lineTo(endX, midY - amp);
    } else if (wave === 3) { // Double Sine
      for (let x = startX; x <= endX; x++) {
        const t = (x - startX) / len;
        const y = midY - Math.sin(t * Math.PI * 4) * amp;
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else if (wave === 4) { // Saw-Pulse
      ctx.moveTo(startX, midY + amp);
      ctx.lineTo(startX + len / 2, midY - amp);
      ctx.lineTo(startX + len / 2, midY + amp);
      ctx.lineTo(startX + 3 * len / 4, midY + amp);
      ctx.lineTo(startX + 3 * len / 4, midY - amp);
      ctx.lineTo(endX, midY - amp);
    } else { // Resonance (5, 6, 7)
      for (let x = startX; x <= endX; x++) {
        const t = (x - startX) / len;
        const decay = Math.exp(-t * 2.2);
        const y = midY - Math.sin(t * Math.PI * 6.5) * amp * decay;
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
  }

  const w1 = parseInt(waveVal1 || 0);
  const w2 = parseInt(waveVal2 || 0);
  if (w2 > 0) {
    drawWaveformSegment(w1, 3, w / 2);
    drawWaveformSegment(w2 - 1, w / 2, w - 3);
  } else {
    drawWaveformSegment(w1, 3, w - 3);
  }
  ctx.stroke();
}

export function drawMiniLfoWave(canvasId, waveVal) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(232, 163, 61, 0.08)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
  ctx.stroke();

  ctx.strokeStyle = '#1c221e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();

  const midY = h / 2;
  const amp = h / 2 - 4;
  const val = parseInt(waveVal || 0);

  if (val === 0) { // Triangle
    ctx.moveTo(3, midY);
    ctx.lineTo(w / 4, midY - amp);
    ctx.lineTo(3 * w / 4, midY + amp);
    ctx.lineTo(w - 3, midY);
  } else if (val === 1) { // Sawtooth Up
    ctx.moveTo(3, midY + amp);
    ctx.lineTo(w - 3, midY - amp);
    ctx.lineTo(w - 3, midY + amp);
  } else if (val === 2) { // Sawtooth Down
    ctx.moveTo(3, midY - amp);
    ctx.lineTo(w - 3, midY + amp);
    ctx.lineTo(w - 3, midY - amp);
  } else { // Square (val === 3)
    ctx.moveTo(3, midY + amp);
    ctx.lineTo(3, midY - amp);
    ctx.lineTo(w / 2, midY - amp);
    ctx.lineTo(w / 2, midY + amp);
    ctx.lineTo(w - 3, midY + amp);
    ctx.lineTo(w - 3, midY - amp);
  }
  ctx.stroke();
}
