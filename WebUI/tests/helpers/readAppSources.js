// WebUI/tests/helpers/readAppSources.js — Lee y concatena WebUI/src/app.js
// + todos los WebUI/src/app/*.js ordenados alfabéticamente, para que los
// tests que inspeccionan el código fuente lean la app completa, no solo app.js.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(process.cwd(), 'WebUI', 'src');

export function readAppSources() {
  const appJs = readFileSync(join(SRC, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
  const mods = ['audio-callbacks.js', 'audio.js', 'bootstrap.js', 'lcd.js', 'main.js', 'midi-backend.js', 'midi.js', 'parameters.js', 'presets.js', 'refs.js', 'state.js', 'sysex.js', 'theme.js'];
  return [appJs, ...mods.map((f) => readFileSync(join(SRC, 'app', f), 'utf8').replace(/\r\n/g, '\n'))].join('\n');
}
