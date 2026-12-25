// Legacy 1:1 view (one CC -> one param) over the canonical shared N:M store.
// `learn` maps the next CC (consumed), mapped CCs drive `onParam` and override
// the engine defaults; unmapped CCs and non-CC messages pass through untouched.
import { createMidiLearnStore as createShared, MIDI_SOURCE_TYPES } from '@abdsynths/shared/components/MidiLearn/midiLearnStore.js';

const CC = MIDI_SOURCE_TYPES.CC;

export function createMidiLearnStore({ persist = false, storageKey = 'cz101.midiLearn' } = {}) {
  const store = createShared({ persist, storageKey, learnTimeoutMs: 0 });
  let pendingParamId = null;
  const list = () => store.getState().mappings.filter((m) => m.sourceType === CC);
  return {
    learn(paramId) {
      if (!paramId) return false;
      pendingParamId = String(paramId);
      store.startLearning(-1, pendingParamId, 'add'); // keep earlier CCs (native map)
      return true;
    },
    cancelLearn() { pendingParamId = null; store.cancelLearning(); },
    get isLearning() { return pendingParamId !== null && store.getState().isLearning; },
    get pendingParamId() { return pendingParamId; },
    unmapCC(cc) { const hits = list().filter((m) => m.number === cc); hits.forEach((m) => store.removeMapping(m.id)); return hits.length > 0; },
    getCCForParam(paramId) { const hit = list().find((m) => m.targetKey === paramId); return hit ? hit.number : -1; },
    handleMidiMessage(message, onParam) {
      if (!message || message.length < 2 || (message[0] & 0xF0) !== 0xB0) return { consumed: false };
      const cc = message[1];
      const out = store.handleIncomingMidi({ sourceType: CC, channel: 1, number: cc, rawValue: message[2] ?? 0 });
      if (out.learned) { pendingParamId = null; return { consumed: true, learned: { cc, paramId: out.learned.targetKey } }; }
      const hit = out.evaluated?.[0];
      if (!hit) return { consumed: false };
      onParam?.(hit.mapping.targetKey, hit.normalizedValue);
      return { consumed: true, mapped: { cc, paramId: hit.mapping.targetKey, value: hit.normalizedValue } };
    },
    getMappings() { return list().map((m) => [m.number, m.targetKey]).sort((a, b) => a[0] - b[0]); },
    clear() { pendingParamId = null; store.clearAll(); },
  };
}
