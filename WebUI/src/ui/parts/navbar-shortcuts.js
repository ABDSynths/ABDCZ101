// WebUI/src/ui/parts/navbar-shortcuts.js — Botones de cabecera, AboutDialog y atajos de teclado (parte de navbar.js).
import { createAboutDialog } from '@abdsynths/shared/components';
import { matchShortcut, isEditableTarget } from '../../contracts/shortcuts.js';
import '@abdsynths/shared/styles/components/modal-dialog.css';
import '@abdsynths/shared/styles/components/about-dialog.css';

export function createShortcutFunctions(deps, state) {
  const {
    getAudioEngine, btnRandomHandler, btnPanicHandler
  } = deps;

  // Header buttons: RNDM / COMPR / ALL OFF
  const btnRandom = document.getElementById('btn-random');
  if (btnRandom) btnRandom.addEventListener('click', () => state.navbarActions.randomize());

  const btnPanic = document.getElementById('btn-panic');
  if (btnPanic) {
    btnPanic.addEventListener('click', () => {
      const engine = getAudioEngine();
      if (engine) engine.sendMidiMessage(new Uint8Array([0xB0, 0x7B, 0x00]));
      deps.triggerMidiActivity();
      deps.flashLcd('ALL OFF', 'NOTES KILLED');
    });
  }

  // Shared AboutDialog + AutoUpdater wiring
  const resolveBackend = () => (window.getJuceBackend
    ? window.getJuceBackend()
    : ((window.__JUCE__ && window.__JUCE__.backend) || (window.Juce && window.Juce.backend) || null));

  const aboutDialog = typeof document !== 'undefined'
    ? createAboutDialog({
        id: 'about-modal',
        appName: 'ABD CZ-101',
        subtitle: 'Phase Distortion Synthesizer — WebView2 / Web',
        subtitleEs: 'Sintetizador por Distorsión de Fase — WebView2 / Web',
        description: 'Authentic CZ-101 / CZ-5000 / Modern engine (WASM, shared with the C++ core).',
        descriptionEs: 'Motor auténtico CZ-101 / CZ-5000 / Modern (WASM compartido con el núcleo C++).',
        version: '1.0.0',
        buildInfo: 'CZ-101 WASM core (shared with native) — web interface.',
        author: 'ABDSynths',
        copyright: '© 2026 ABDSynths',
        repo: 'ABDSynths/ABDCZ101',
        getJuceBackend: resolveBackend,
      })
    : null;

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (isEditableTarget(e.target)) return;
    const action = matchShortcut(e);
    if (!action || typeof state.navbarActions[action] !== 'function') return;
    e.preventDefault();
    state.navbarActions[action]();
  });

  // Physical arrow keys -> LCD keypad cursors
  document.addEventListener('keydown', (e) => {
    if (isEditableTarget(e.target)) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const arrowToKeypad = {
      ArrowUp: 'btn-lcd-val-up',
      ArrowDown: 'btn-lcd-val-down',
      ArrowLeft: 'btn-lcd-cur-left',
      ArrowRight: 'btn-lcd-cur-right'
    };
    const id = arrowToKeypad[e.key];
    if (!id) return;
    const btn = document.getElementById(id);
    if (!btn) return;
    e.preventDefault();
    btn.click();
  });

  return { aboutDialog };
}
