// Factory presets — barril sobre dos partes (< 200 L cada una).
// FACTORY_PRESETS se conserva idéntico para app.js, bankManager.js y los tests.
import { FACTORY_PRESETS_A } from './parts/factory-presets-a.js';
import { FACTORY_PRESETS_B } from './parts/factory-presets-b.js';

export const FACTORY_PRESETS = [...FACTORY_PRESETS_A, ...FACTORY_PRESETS_B];
