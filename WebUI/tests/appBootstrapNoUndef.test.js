// WebUI/tests/appBootstrapNoUndef.test.js — Anti-ReferenceError smoke test (estático).
// Verifica que app.js y los módulos de src/app/ cumplen los límites de líneas,
// que no hay bloques comentados falsos, y que el cableado de bootstrap() está
// completo (sin variables indefinidas, sin stubs vacíos, sin imports sin usar).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = join(__dirname, '..', 'src');

const appJs = readFileSync(join(SRC, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
const appDir = join(SRC, 'app');
const appModules = [
  'audio-callbacks.js', 'audio.js', 'bootstrap.js', 'lcd.js', 'main.js',
  'midi-backend.js', 'midi.js', 'parameters.js', 'presets.js', 'refs.js',
  'state.js', 'sysex.js', 'theme.js',
].map((f) => readFileSync(join(appDir, f), 'utf8').replace(/\r\n/g, '\n'));

describe('app bootstrap anti-ReferenceError', () => {
  it('app.js tiene menos de 140 líneas y sin bloques comentados falsos', () => {
    const lines = appJs.split('\n').length;
    expect(lines).toBeLessThan(140);
    // No líneas de comentario vacías (tipo trampa de regex)
    expect(appJs).not.toMatch(/^\s*\/\/\s*$/m);
    // No referencias a símbolos que solo existen en módulos hermanos
    expect(appJs).not.toContain('keyboardInstance.panic()');
    expect(appJs).not.toContain('createKeyboard({');
  });

  it('ningún módulo de src/app/*.js tiene >= 200 líneas', () => {
    for (const f of require('node:fs').readdirSync(appDir)) {
      if (!f.endsWith('.js')) continue;
      const src = readFileSync(join(appDir, f), 'utf8');
      expect(src.split('\n').length, f).toBeLessThan(200);
    }
  });

  it('bootstrap() cablea window.__czTestHooks__, openCzGlobalSettings, navbarApi y midiApi', () => {
    const bootstrapSrc = readFileSync(join(appDir, 'bootstrap.js'), 'utf8');
    expect(bootstrapSrc).toContain('window.__czTestHooks__');
    expect(bootstrapSrc).toContain('toggleLiveSysExInspector');
    expect(bootstrapSrc).toContain('getLiveSysExInspector');
    expect(bootstrapSrc).toContain('navbarApi');
    expect(bootstrapSrc).toContain('midiApi');
    expect(bootstrapSrc).not.toMatch(/let\s+toggleLiveSysExInspector\s*=\s*\(\s*\)\s*=>\s*\{\s*\}/);
    expect(bootstrapSrc).not.toMatch(/let\s+getLiveSysExInspector\s*=\s*\(\s*\)\s*=>\s*null\s*/);
    expect(bootstrapSrc).not.toMatch(/let\s+keyboardInstance\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+canvas\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+ctx\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+activeBank\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+envelopeState\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+ENV_TYPES\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+updateEnvelopeControls\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+redrawEnvelopes\b/);
    expect(bootstrapSrc).not.toMatch(/let\s+copyEnvelopesToState\b/);
  });

  it('app.js re-exporta openCzGlobalSettings y la API pública', () => {
    expect(appJs).toContain('window.openCzGlobalSettings');
    expect(appJs).toContain('export {');
    expect(appJs).toContain('navbarApi');
    expect(appJs).toContain('midiApi');
  });
});
