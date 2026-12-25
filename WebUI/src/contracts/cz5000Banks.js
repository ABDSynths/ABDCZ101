// CZ-5000 factory banks — barril sobre 7 partes de datos (< 200 L cada una).
// La firma pública addCZ5000Banks(banks, createBank) se conserva idéntica para
// bankManager.js (línea 285 la llama con el array `banks` y el factory createBank).
import { CZ5000_BANKS_A } from './parts/cz5000-banks-a.js';
import { CZ5000_BANKS_B } from './parts/cz5000-banks-b.js';
import { CZ5000_BANKS_C } from './parts/cz5000-banks-c.js';
import { CZ5000_BANKS_D } from './parts/cz5000-banks-d.js';
import { CZ5000_BANKS_E } from './parts/cz5000-banks-e.js';
import { CZ5000_BANKS_F } from './parts/cz5000-banks-f.js';
import { CZ5000_BANKS_G } from './parts/cz5000-banks-g.js';

const ALL_CZ5000_BANKS = [
  ...CZ5000_BANKS_A,
  ...CZ5000_BANKS_B,
  ...CZ5000_BANKS_C,
  ...CZ5000_BANKS_D,
  ...CZ5000_BANKS_E,
  ...CZ5000_BANKS_F,
  ...CZ5000_BANKS_G
];

/** Añade todos los bancos de fábrica CZ-5000 al array `banks` usando `createBank`. */
export function addCZ5000Banks(banks, createBank) {
  ALL_CZ5000_BANKS.forEach((bank) => banks.push(createBank(bank)));
}
