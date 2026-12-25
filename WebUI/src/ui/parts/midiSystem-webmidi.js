// Insignia de estado MIDI + setup Web MIDI (extraído de midiSystem.js).
// Comparten el estado `midiDevices`, así que van en la misma parte.
import { buildMidiStatus } from '../../contracts/midiStatus.js';

export function setupWebMidiAndBadge({ getAudioEngine, getIsAudioStarted, routeMidi }) {
  const midiStatusBadge = document.getElementById('midi-status-badge');
  const midiChannelSelect = document.getElementById('MIDI_CH');
  let midiDevices = [];

  const activeMidiChannel = () => {
    const v = midiChannelSelect ? parseInt(midiChannelSelect.value) : 1;
    return Number.isFinite(v) ? v : 1;
  };

  function applyMidiStatus(state) {
    if (!midiStatusBadge) return;
    const payload = buildMidiStatus({
      state,
      devices: midiDevices,
      channel: activeMidiChannel(),
    });
    midiStatusBadge.innerText = payload.text;
    midiStatusBadge.title = payload.tooltip;
    midiStatusBadge.style.color = payload.color;
    midiStatusBadge.style.background = payload.bg;
    midiStatusBadge.style.border = payload.border;
  }

  if (midiChannelSelect) {
    midiChannelSelect.addEventListener('change', () => {
      applyMidiStatus(midiDevices.length > 0 ? 'online' : 'no-devices');
    });
  }

  let activeMidiAccess = null;

  function setupWebMIDI() {
    if (window.__JUCE__) {
      applyMidiStatus('online');
      return;
    }
    if (!navigator.requestMIDIAccess) {
      applyMidiStatus('unsupported');
      return;
    }
    navigator.requestMIDIAccess().then((access) => {
      activeMidiAccess = access;
      const scanDevices = () => {
        const inputs = Array.from(access.inputs.values());
        midiDevices = inputs.map((input) => ({ name: input.name || 'MIDI Input' }));
        applyMidiStatus(midiDevices.length > 0 ? 'online' : 'no-devices');
        inputs.forEach((input) => {
          input.onmidimessage = (message) => {
            if (getAudioEngine() && getIsAudioStarted()) {
              routeMidi(message.data);
            }
          };
        });
      };
      access.onstatechange = () => {
        scanDevices();
      };
      scanDevices();
    }).catch((err) => {
      console.warn('MIDI Access request rejected:', err);
      applyMidiStatus('blocked');
    });
  }

  return { applyMidiStatus, setupWebMIDI };
}
