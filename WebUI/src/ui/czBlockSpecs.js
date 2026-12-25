/**
 * ABDCZ101 — ui/czBlockSpecs.js
 * blockSpecs declarativos (UnitKit v2) para la línea CZ: DCO1/2, DCW1/2, DCA1/2,
 * Line/Mod/Ring, Vibrato, filtros, efectos, matriz de modulación, arpegiador y
 * sistema. Cada bloque declara sus zonas basic / expanded / shared y toma
 * rangos, opciones y valores por defecto del registro canónico de parámetros.
 */

import { PARAMETER_REGISTRY } from '../contracts/registry.gen.js';

const REGISTRY = new Map(PARAMETER_REGISTRY.parameters.map((src) => [src.id, src]));

function param(id, extra = {}) {
  const src = REGISTRY.get(id) || {};
  const spec = { key: id, label: src.name || id, ...extra };
  if (Array.isArray(src.choices) && !spec.choices) spec.choices = src.choices;
  if (src.type === 'bool') spec.kind = spec.kind || 'toggle';
  if (src.type === 'choice') spec.kind = spec.kind || 'select';
  if (src.type === 'int' && !spec.step) spec.step = 1;
  if (Number.isFinite(src.min) && spec.min === undefined) spec.min = src.min;
  if (Number.isFinite(src.max) && spec.max === undefined) spec.max = src.max;
  if (Number.isFinite(src.default) && spec.default === undefined) spec.default = src.default;
  return spec;
}

const list = (...ids) => ids.map((id) => param(id));
const slots = (from, to) => {
  const out = [];
  for (let n = from; n <= to; n += 1) {
    out.push(param(`MOD_SLOT_${n}_SRC`), param(`MOD_SLOT_${n}_DEST`), param(`MOD_SLOT_${n}_DEPTH`));
  }
  return out;
};
const block = (id, title, titleEs, basic, expanded = [], sharedBasic = []) => ({
  id, title, titleEs, basic, expanded, sharedBasic, sharedExpanded: [],
});

export const CZ_BLOCK_SPECS = Object.freeze({
  dco1: block('dco1', 'DCO 1', 'DCO 1',
    list('OSC1_WAVEFORM', 'OSC1_WAVEFORM2', 'OSC1_WINDOW', 'OSC1_LEVEL'),
    list('LINE1_VELO_PITCH', 'LINE1_VELO_DCW', 'LINE1_VELO_DCA', 'LINE1_KF_PITCH', 'LINE1_KF_DCW', 'LINE1_KF_DCA'),
    list('LINE_SELECT', 'LINE_MIX')),
  dco2: block('dco2', 'DCO 2', 'DCO 2',
    list('OSC2_WAVEFORM', 'OSC2_WAVEFORM2', 'OSC2_WINDOW', 'OSC2_LEVEL'),
    list('OSC2_DETUNE', 'LINE2_VELO_PITCH', 'LINE2_VELO_DCW', 'LINE2_VELO_DCA', 'LINE2_KF_PITCH', 'LINE2_KF_DCW', 'LINE2_KF_DCA'),
    list('HARD_SYNC', 'LINE_MIX')),
  dcw1: block('dcw1', 'DCW 1 (Wave Envelope)', 'DCW 1 (Envolvente de Onda)',
    list('DCW_ATTACK', 'DCW_DECAY', 'DCW_SUSTAIN', 'DCW_RELEASE'),
    list('KEY_TRACK_DCW', 'MOD_VELO_DCW', 'MOD_WHEEL_DCW', 'MOD_AT_DCW'),
    list('LINE1_KF_DCW')),
  dcw2: block('dcw2', 'DCW 2 (Wave Envelope)', 'DCW 2 (Envolvente de Onda)',
    list('DCW_ATTACK', 'DCW_DECAY', 'DCW_SUSTAIN', 'DCW_RELEASE'),
    list('KEY_TRACK_DCW', 'MOD_VELO_DCW', 'MOD_WHEEL_DCW', 'MOD_AT_DCW'),
    list('LINE2_KF_DCW')),
  dca1: block('dca1', 'DCA 1 (Amp Envelope)', 'DCA 1 (Envolvente de Amplitud)',
    list('DCA_ATTACK', 'DCA_DECAY', 'DCA_SUSTAIN', 'DCA_RELEASE'),
    list('LINE1_VELO_DCA', 'LINE1_KF_DCA', 'MOD_VELO_DCA', 'KEY_FOLLOW_DCA'),
    list('MASTER_VOLUME', 'MACRO_TONE')),
  dca2: block('dca2', 'DCA 2 (Amp Envelope)', 'DCA 2 (Envolvente de Amplitud)',
    list('DCA_ATTACK', 'DCA_DECAY', 'DCA_SUSTAIN', 'DCA_RELEASE'),
    list('LINE2_VELO_DCA', 'LINE2_KF_DCA', 'MOD_VELO_DCA', 'KEY_FOLLOW_DCA'),
    list('MASTER_VOLUME', 'MACRO_SPACE')),
  'line-mod-ring': block('line-mod-ring', 'Line / Mod / Ring', 'Línea / Mod / Ring',
    list('LINE_SELECT', 'LINE_MODULATION', 'MOD_SPECIAL'),
    list('HARD_SYNC', 'LINE_MIX', 'GLIDE'),
    list('MACRO_BRILLIANCE', 'MACRO_TONE')),
  vibrato: block('vibrato', 'Vibrato / LFO', 'Vibrato / LFO',
    list('LFO_WAVE', 'LFO_RATE', 'LFO_DEPTH', 'LFO_DELAY'),
    list('MOD_WHEEL_VIB', 'MOD_AT_VIB', 'MOD_WHEEL_LFORATE'),
    list('MOD_WHEEL_DCW')),
  lpf: block('lpf', 'Low-Pass Filter', 'Filtro Paso Bajo',
    list('MODERN_LPF_CUTOFF', 'MODERN_LPF_RESO'), [], list('MACRO_BRILLIANCE')),
  hpf: block('hpf', 'High-Pass Filter', 'Filtro Paso Alto',
    list('MODERN_HPF_CUTOFF'), [], list('MACRO_TONE')),
  chorus: block('chorus', 'Chorus', 'Chorus',
    list('CHORUS_RATE', 'CHORUS_DEPTH', 'CHORUS_MIX'), [], list('MACRO_SPACE')),
  drive: block('drive', 'Drive', 'Saturación',
    list('DRIVE_AMOUNT', 'DRIVE_COLOR', 'DRIVE_MIX'), [], list('MACRO_BRILLIANCE')),
  delay: block('delay', 'Delay', 'Delay',
    list('DELAY_TIME', 'DELAY_FEEDBACK', 'DELAY_MIX'), [], list('MACRO_SPACE')),
  reverb: block('reverb', 'Reverb', 'Reverb',
    list('REVERB_SIZE', 'REVERB_MIX'), [], list('MACRO_SPACE')),
  'mod-matrix': block('mod-matrix', 'Modulation Matrix', 'Matriz de Modulación',
    slots(1, 4), slots(5, 8), list('MACRO_BRILLIANCE')),
  arp: block('arp', 'Arpeggiator', 'Arpegiador',
    list('ARP_ENABLED', 'ARP_LATCH', 'ARP_RATE', 'ARP_BPM'),
    list('ARP_GATE', 'ARP_SWING', 'ARP_SWING_MODE', 'ARP_PATTERN', 'ARP_OCTAVE')),
  system: block('system', 'System', 'Sistema',
    list('OPERATION_MODE', 'MIDI_CH', 'MASTER_VOLUME', 'MASTER_TUNE'),
    list('PITCH_BEND_RANGE', 'KEY_TRANSPOSE', 'OVERSAMPLING_QUALITY', 'PROTECT_SWITCH', 'HARDWARE_NOISE', 'BYPASS', 'SYSTEM_PRG')),
  voice: block('voice', 'Voice Engine', 'Motor de Voz',
    list('LINE_SELECT', 'LINE_MODULATION', 'GLIDE'),
    list('DETUNE_OCT', 'DETUNE_COARSE', 'DETUNE_FINE', 'LINE_MIX', 'MOD_SPECIAL', 'OCTAVE', 'HARD_SYNC')),
  performance: block('performance', 'Performance Controls', 'Controles de Interpretación',
    list('MOD_WHEEL_DCW', 'MOD_WHEEL_LFORATE', 'MOD_WHEEL_VIB'),
    list('MOD_VELO_DCW', 'MOD_VELO_DCA', 'MOD_AT_DCW', 'MOD_AT_VIB', 'KEY_TRACK_DCW', 'KEY_TRACK_PITCH', 'KEY_FOLLOW_DCO', 'KEY_FOLLOW_DCW', 'KEY_FOLLOW_DCA')),
  pitch: block('pitch', 'Pitch Envelope', 'Envolvente de Tono',
    list('MASTER_TUNE', 'PITCH_BEND_RANGE', 'KEY_TRANSPOSE'),
    list('KEY_TRACK_PITCH', 'GLIDE'), list('OCTAVE')),
});

/** Alias de las secciones históricas del drawer (#block-drawer-body). */
export const CZ_BLOCK_ALIASES = Object.freeze({
  sys: 'system',
  ctrl: 'performance',
  'dco-osc1': 'dco1',
  'dco-osc2': 'dco2',
  lfo: 'vibrato',
  'filters-lpf': 'lpf',
  'filters-hpf': 'hpf',
  'effects-chorus': 'chorus',
  'effects-drive': 'drive',
  'effects-delay': 'delay',
  'effects-reverb': 'reverb',
  mod: 'mod-matrix',
  'env-dca': 'dca1',
  'env-dcw': 'dcw1',
  'env-pitch': 'pitch',
});

export function getCzBlockSpec(sectionId) {
  const canonical = CZ_BLOCK_ALIASES[sectionId] || sectionId;
  return CZ_BLOCK_SPECS[canonical] || null;
}

export default CZ_BLOCK_SPECS;
