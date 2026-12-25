// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLocale, initI18n, setLocale, t } from '../src/i18n/index.js';
import { createThemeController, THEME_FAMILIES } from '../src/ui/czTheme.js';
import { keyboardCollapseOptions, KEYBOARD_COLLAPSE_KEY } from '../src/ui/czKeyboard.js';
import { createCzNotices } from '../src/ui/czNotices.js';
import { createCzHistory } from '../src/ui/czHistory.js';
import { createCzSettingsController } from '../src/ui/czSettingsModal.js';

function fakeNotices() {
  return {
    success: vi.fn(), warn: vi.fn(), error: vi.fn(), info: vi.fn(),
    dismiss: vi.fn(), list: () => [], getLog: () => [], destroy: vi.fn(),
  };
}

afterEach(() => {
  setLocale('en');
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.body.innerHTML = '';
});

describe('CZ101 Phase 2 -- i18n ES/EN', () => {
  it('switches live, persists abdsynths.locale and mirrors <html lang>', () => {
    expect(initI18n()).toBe('en');
    expect(t('settings.badge')).toBe('SETTINGS');
    expect(t('navbar.menuFile')).toBe('File'); // Tier-1 shared key
    expect(setLocale('es')).toBe('es');
    expect(getLocale()).toBe('es');
    expect(t('settings.badge')).toBe('AJUSTES');
    expect(t('notices.banksRootSaved', { dir: '/x' })).toContain('/x');
    expect(localStorage.getItem('abdsynths.locale')).toBe('es');
    expect(document.documentElement.lang).toBe('es');
    expect(setLocale('fr')).toBe('es');
    setLocale('en');
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('CZ101 Phase 2 -- 11/11 theme families + token bridge', () => {
  it('exposes 11 families (dark + light ids) and applies family x scheme', () => {
    const themes = createThemeController();
    expect(themes.families).toHaveLength(THEME_FAMILIES.length);
    expect(themes.families).toBe(THEME_FAMILIES);
    expect(THEME_FAMILIES.flatMap((f) => [f.darkId, f.lightId])).toHaveLength(THEME_FAMILIES.length * 2);
    expect(themes.getFamily()).toBe('cz101');
    expect(themes.getScheme()).toBe('dark');
    expect(themes.apply()).toBe('cz101-dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('cz101-dark');
    expect(themes.setFamily('juno')).toBe('juno-dark');
    expect(themes.setScheme('light')).toBe('juno-light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('juno-light');
    expect(localStorage.getItem('abdsynths.themeFamily')).toBe('juno');
    expect(localStorage.getItem('abdsynths.colorMode')).toBe('light');
    expect(themes.toggleScheme()).toBe('juno-dark');
    expect(themes.getFamilyMeta().lightId).toBe('juno-light');
    themes.destroy();
  });
});

describe('CZ101 Phase 2 -- collapsible keyboard persistence', () => {
  it('enables the shared chevron and remembers the collapsed state', () => {
    const host = document.createElement('div');
    host.className = 'keyboard';
    const options = keyboardCollapseOptions({ host });
    expect(options.enableCollapse).toBe(true);
    expect(options.collapsed).toBe(false);
    options.onCollapseChange(true);
    expect(localStorage.getItem(KEYBOARD_COLLAPSE_KEY)).toBe('1');
    expect(host.classList.contains('keyboard-collapsed')).toBe(true);
    const reloaded = keyboardCollapseOptions({ host });
    expect(reloaded.collapsed).toBe(true);
    reloaded.onCollapseChange(false);
    expect(localStorage.getItem(KEYBOARD_COLLAPSE_KEY)).toBe('0');
    expect(host.classList.contains('keyboard-collapsed')).toBe(false);
  });
});

describe('CZ101 Phase 2 -- notices', () => {
  it('deduplicates, keeps severity and dismisses', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const notices = createCzNotices({ host, autoHideMs: 0 });
    notices.info('Workspace ready');
    notices.info('Workspace ready');
    notices.error('Disk write failed');
    const list = notices.list();
    expect(list).toHaveLength(2);
    expect(list[0].count).toBe(2);
    expect(list[1].severity).toBe('error');
    expect(notices.dismiss(list[0].id)).toBe(true);
    expect(notices.list()).toHaveLength(1);
    notices.destroy();
    expect(host.querySelector('.abd-notices')).toBeNull();
  });
});

describe('CZ101 Phase 2 -- history Undo/Redo + Compare A/B', () => {
  it('coalesces a drag, restores snapshots and toggles compare slots', () => {
    let value = 1;
    const history = createCzHistory({
      capture: () => String(value),
      restore: (raw) => { value = Number(raw); },
    });
    value = 2;
    expect(history.record('drag', 'cutoff')).toBe(true);
    value = 3;
    expect(history.record('drag', 'cutoff')).toBe(true);
    expect(history.getStatus().undoCount).toBe(1);
    expect(history.undo()).toBe(true);
    expect(value).toBe(1);
    expect(history.getStatus().canRedo).toBe(true);
    expect(history.redo()).toBe(true);
    expect(value).toBe(3);
    expect(history.compare()).toBe('B');
    expect(history.getCompareMode()).toBe('B');
    expect(history.compare()).toBe('A');
  });

  it('caps the undo stack at 50 steps', () => {
    let value = 0;
    const history = createCzHistory({ capture: () => String(value), restore: (raw) => { value = Number(raw); } });
    for (let i = 1; i <= 60; i += 1) { value = i; history.record('edit', null); }
    expect(history.getStatus().undoCount).toBe(50);
  });
});

describe('CZ101 Phase 2 -- GlobalSettingsModal controller', () => {
  it('renders audio, MIDI, 11 themes, ES/EN and the workspace root', async () => {
    const notices = fakeNotices();
    const ctrl = createCzSettingsController({
      notices,
      audioConfig: { isStandalone: true, audioDevices: [{ index: 0, name: 'Speakers', isDefault: true }], currentSampleRate: 44100 },
      getMidiDevices: () => ({ isStandalone: true, inputs: [{ id: 'in-1', name: 'In 1' }], outputs: [] }),
    });
    ctrl.open();
    const dialog = document.querySelector('#cz-global-settings-dialog');
    expect(dialog).not.toBeNull();
    for (const id of ['workdir', 'locale', 'scheme', 'theme', 'audio-device', 'sample-rate', 'buffer-size']) {
      expect(dialog.querySelector(`#abd-set-${id}`), id).not.toBeNull();
    }
    expect(dialog.querySelector('#abd-btn-refresh-midi')).not.toBeNull();
    expect(dialog.querySelectorAll('#abd-set-theme option')).toHaveLength(THEME_FAMILIES.length);
    expect(dialog.querySelectorAll('#abd-set-locale option').length).toBeGreaterThanOrEqual(2);
    const locale = dialog.querySelector('#abd-set-locale');
    locale.value = 'es';
    locale.dispatchEvent(new Event('change'));
    expect(getLocale()).toBe('es');
    const theme = dialog.querySelector('#abd-set-theme');
    theme.value = 'juno';
    theme.dispatchEvent(new Event('change'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('juno-dark');
    const scheme = dialog.querySelector('#abd-set-scheme');
    scheme.value = 'light';
    scheme.dispatchEvent(new Event('change'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('juno-light');
    dialog.querySelector('#abd-btn-pick-banks-root').click();
    await Promise.resolve();
    await Promise.resolve();
    expect(notices.warn).toHaveBeenCalledTimes(1); // no picker: no silent fallback
    ctrl.destroy();
  });
});
