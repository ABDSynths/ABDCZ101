// WebUI/tests/helpers/readBankManagerSources.js — Lee y concatena
// WebUI/src/ui/bankManager.js + todos los WebUI/src/ui/parts/bankManager-*.js
// ordenados alfabéticamente, para que los tests que inspeccionan el código
// fuente lean el módulo completo, no solo la fachada.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'WebUI', 'src', 'ui');

export function readBankManagerSources() {
  const facade = readFileSync(join(DIR, 'bankManager.js'), 'utf8').replace(/\r\n/g, '\n');
  const parts = ['bankManager-ctxmenu.js', 'bankManager-crud.js', 'bankManager-engine.js', 'bankManager-library.js', 'bankManager-render.js'];
  return [facade, ...parts.map((f) => readFileSync(join(DIR, 'parts', f), 'utf8').replace(/\r\n/g, '\n'))].join('\n');
}
