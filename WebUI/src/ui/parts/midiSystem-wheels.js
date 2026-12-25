// Ruedas virtuales PITCH y MOD (extraído de midiSystem.js).
// Recibe callbacks para no acoplarse al alcance de createMidiSystem.
export function attachVirtualWheels({ triggerActivity, sendMidi }) {
  const pitchWheel = document.getElementById('virtual-pitch-bend');
  const modWheel = document.getElementById('virtual-mod-wheel');

  if (pitchWheel) {
    const sendPitchBend = (val) => {
      const shifted = val + 8192;
      const lsb = shifted & 0x7f;
      const msb = (shifted >> 7) & 0x7f;
      sendMidi([0xe0, lsb, msb]);
      triggerActivity();
    };

    pitchWheel.addEventListener('input', (e) => {
      sendPitchBend(parseInt(e.target.value));
      const spriteContainer = document.getElementById('pitch-wheel-sprite');
      if (spriteContainer) {
        const pct = (parseInt(e.target.value) + 8192) / 16383;
        const frame = Math.round(pct * 100);
        spriteContainer.style.backgroundPosition = `0px -${frame * 76}px`;
      }
    });

    const resetPitch = () => {
      pitchWheel.value = 0;
      sendPitchBend(0);
      const spriteContainer = document.getElementById('pitch-wheel-sprite');
      if (spriteContainer) spriteContainer.style.backgroundPosition = '0px -3800px';
    };

    pitchWheel.addEventListener('mouseup', resetPitch);
    pitchWheel.addEventListener('touchend', resetPitch);
  }

  if (modWheel) {
    modWheel.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      sendMidi([0xb0, 0x01, val]);
      triggerActivity();
      const spriteContainer = document.getElementById('mod-wheel-sprite');
      if (spriteContainer) {
        const pct = val / 127;
        const frame = Math.round(pct * 100);
        spriteContainer.style.backgroundPosition = `0px -${frame * 76}px`;
      }
    });
  }
}
