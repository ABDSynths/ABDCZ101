// WebUI/tests/helpers/readNavbarSources.js — Lee y concatena
// WebUI/src/ui/navbar.js + todos los WebUI/src/ui/parts/navbar-*.js ordenados
// alfabéticamente, para que los tests que inspeccionan el código fuente lean
// el módulo completo, no solo la fachada.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'WebUI', 'src', 'ui');

export function readNavbarSources() {
  const facade = readFileSync(join(DIR, 'navbar.js'), 'utf8').replace(/\r\n/g, '\n');
  const parts = ['navbar-actions.js', 'navbar-shortcuts.js', 'navbar-undo.js'];
  return [facade, ...parts.map((f) => readFileSync(join(DIR, 'parts', f), 'utf8').replace(/\r\n/g, '\n'))].join('\n');
}
