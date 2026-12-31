/**
 * ABDCZ101 — ui/czNavBarHost.js
 * Host del SynthNavBar canónico de 2 niveles + AboutDialog único, conectado a
 * i18n, czTheme, czNotices, czHistory, czSettingsModal y al Unified Bank
 * Manager. Capa opt-in: no sustituye todavía a ui/navbar.js ni a sus tests.
 */

import { createSynthNavBar, createAboutDialog } from '@abdsynths/shared/components';
import { buildCzNavMenus } from './czNavBarMenus.js';
import { getLocale, setLocale as setI18nLocale, t } from '../i18n/index.js';

const ABOUT = Object.freeze({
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
});

export function createCzNavBarHost({
  container = null,
  theme = null,
  i18n = null,
  notices = null,
  history = null,
  settingsModal = null,
  actions: hostActions = {},
  menus = null,
  aboutDialog: aboutOverride = null,
  locale = getLocale(),
  brand = { title: 'ABD CZ-101', subtitle: 'Phase Distortion' },
} = {}) {
  const say = (key) => notices?.info?.(t(key));
  const openSettings = () => settingsModal?.open?.();
  const aboutDialog = aboutOverride || createAboutDialog({
    ...ABOUT,
    id: 'cz-about-dialog',
    locale,
    theme: theme?.getFamily?.(),
    mode: theme?.getScheme?.(),
    getJuceBackend: () => (typeof window !== 'undefined' && typeof window.getJuceBackend === 'function'
      ? window.getJuceBackend() : null),
  });

  // Comandos propios de la Fase 2. El resto del inventario (loadBank, randomize,
  // operationMode, zoom, ...) cae al dispatcher heredado de ui/navbar.js.
  const navActions = {
    'set-theme-family': (value) => theme?.setFamily?.(value),
    'set-color-mode': (value) => theme?.setScheme?.(value),
    'toggle-theme': () => theme?.toggleScheme?.(),
    'set-locale': (value) => (i18n?.setLocale || setI18nLocale)(value),
    undo: () => { if (history?.undo?.() === false) say('history.undo'); },
    redo: () => { if (history?.redo?.() === false) say('history.redo'); },
    compare: () => {
      const mode = history?.compare?.();
      if (mode) say(mode === 'B' ? 'history.compareB' : 'history.compareA');
    },
    'open-settings': openSettings,
    audioSettings: openSettings,
    'open-bank-manager': (value, event) => (hostActions.openBankManager || hostActions.bankManager)?.(value, event),
    'open-sysex': (value, event) => (hostActions.openSysex || hostActions.loadPatch)?.(value, event),
    // triggerAction() ya abre/actualiza el AboutDialog único: estos no-op evitan
    // que un handler heredado lo abra por segunda vez.
    about: () => {},
    checkForUpdates: () => {},
  };

  const actions = new Proxy(navActions, {
    get(target, key) {
      if (key in target) return target[key];
      const legacy = hostActions[key];
      return typeof legacy === 'function' ? legacy : undefined;
    },
  });

  const navBar = createSynthNavBar({
    container,
    brand,
    menus: menus || buildCzNavMenus(),
    actions,
    activeValues: () => ({
      'set-theme-family': theme?.getFamily?.(),
      'set-color-mode': theme?.getScheme?.(),
      'set-locale': i18n?.getLocale?.() || getLocale(),
    }),
    locale,
    aboutDialog,
    enableGlobalShortcuts: true,
  });

  const setLocale = (loc) => {
    navBar.setLocale(loc);
    aboutDialog.setLocale?.(loc);
  };

  return {
    navBar,
    aboutDialog,
    getMenus: () => navBar.options.menus,
    dispatch: (action, value, event) => navBar.triggerAction(action, value, event),
    setLocale,
    // navBar.destroy() ya destruye el AboutDialog que recibió (único).
    destroy: () => { navBar.destroy(); },
  };
}

export default createCzNavBarHost;
