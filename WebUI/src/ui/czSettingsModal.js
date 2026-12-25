/**
 * ABDCZ101 -- ui/czSettingsModal.js
 * GlobalSettingsModal controller: audio output/SR/buffer, MIDI, the 11 theme
 * families x light/dark, ES/EN and the suite workspace folders. Failures are
 * surfaced via czNotices; no silent IndexedDB fallback without a picker.
 */

import { createGlobalSettingsModal } from '@abdsynths/shared/components';
import '@abdsynths/shared/components/AudioMidiSettings/global-settings.css';
import { getLocale, setLocale, t } from '../i18n/index.js';
import { createCzNotices } from './czNotices.js';
import { createThemeController } from './czTheme.js';

export const WORKSPACE_DIR_KEY = 'abdsynths.workspaceDir';
export const BANKS_ROOT_KEY = 'abdsynths.banksRootDir';
export const DIR_HANDLE_KEY = '__czWorkspaceDirHandle';
const readStored = (key) => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };
const writeStored = (key, value) => { try { localStorage.setItem(key, value); } catch { /* no storage */ } };
const host = () => (typeof window !== 'undefined' ? window : null);

/** Native/web folder picker; '' means this host simply has none. */
async function pickFolder(notices, options, onHandle) {
  const env = host();
  try {
    if (typeof options.pickFolder === 'function') return (await options.pickFolder()) || '';
    if (typeof env?.__ABD_BRIDGE__?.banksFs === 'function') {
      const res = await env.__ABD_BRIDGE__.banksFs('banksFs.pickBanksRootDir', {});
      return (typeof res === 'string' ? res : res?.banksRootDir) || '';
    }
    if (typeof env?.__abdBanksFs === 'function') {
      const res = JSON.parse((await env.__abdBanksFs('banksFs.pickBanksRootDir', '{}')) || '{}');
      return res?.banksRootDir || '';
    }
    if (typeof env?.showDirectoryPicker === 'function') {
      const handle = await env.showDirectoryPicker({ mode: 'readwrite' });
      if (!handle) return '';
      onHandle?.(handle);
      return handle.name || '';
    }
  } catch { /* user cancelled */ }
  notices.warn(t('notices.banksRootUnavailable'));
  return '';
}

export function createCzSettingsController(options = {}) {
  const notices = options.notices || createCzNotices({ translate: options.translate || t });
  const theme = options.theme || createThemeController({ doc: options.doc });
  const state = {
    workingDirectory: options.workingDirectory ?? readStored(WORKSPACE_DIR_KEY),
    banksRootDir: options.banksRootDir ?? readStored(BANKS_ROOT_KEY),
  };
  let dirHandle = null;
  const audio = {
    isStandalone: true, audioDevices: [], currentAudioDevice: 0,
    sampleRates: [44100, 48000], currentSampleRate: 48000,
    bufferSizes: [128, 256, 512], currentBufferSize: 256,
    ...(options.audioConfig || {}),
  };
  let midi = { isStandalone: true, inputs: [], outputs: [] };

  const persistWorkspace = (dir) => {
    if (!dir || dir === state.workingDirectory) return;
    state.workingDirectory = dir;
    writeStored(WORKSPACE_DIR_KEY, dir);
    if (host()) host().__czWorkspaceDir = dir;
    options.onWorkspaceChange?.(dir);
  };
  const persistBanksRoot = (dir) => {
    if (!dir || dir === state.banksRootDir) return;
    state.banksRootDir = dir;
    writeStored(BANKS_ROOT_KEY, dir);
    if (host()) host().__czBanksRootDir = dir;
    try { host()?.__ABD_BRIDGE__?.banksFs?.('banksFs.setConfig', { banksRootDir: dir }); } catch { /* older host */ }
    options.onBanksRootChange?.(dir, dirHandle);
    notices.success(t('notices.banksRootSaved', { dir }));
  };

  const modal = createGlobalSettingsModal({
    id: options.id || 'cz-global-settings-dialog',
    labels: {
      badge: t('settings.badge'), title: t('settings.title'), close: t('settings.close'),
      localeLabel: t('settings.localeLabel'), schemeLabel: t('settings.schemeLabel'),
      themeLabel: t('settings.themeLabel'),
    },
    initialState: {
      workingDirectory: state.workingDirectory, banksRootDir: state.banksRootDir,
      locale: getLocale(), colorScheme: theme.getScheme(), themeFamily: theme.getFamily(),
    },
    getLocale,
    getScheme: () => theme.getScheme(),
    getThemeFamily: () => theme.getFamily(),
    getAudioConfig: () => options.getAudioConfig?.() ?? audio,
    getMidiDevices: () => options.getMidiDevices?.() ?? midi,
    isNative: () => Boolean(options.isNative?.() ?? (host()?.__JUCE__?.backend || host()?.juce)),
    chooseWorkingDir: () => pickFolder(notices, options, () => {}),
    pickBanksRootDir: () => pickFolder(notices, options, (handle) => {
      dirHandle = handle;
      if (host()) host()[DIR_HANDLE_KEY] = handle;
    }),
    onCommit: (next) => { persistWorkspace(next?.workingDirectory); options.onCommit?.(next); },
    onBanksRootChange: persistBanksRoot,
    onLocaleChange: (locale) => { setLocale(locale); options.onLocaleChange?.(getLocale()); },
    onSchemeChange: (scheme) => theme.setScheme(scheme),
    onThemeFamilyChange: (family) => theme.setFamily(family),
    onAudioConfigChange: (payload) => { Object.assign(audio, payload); options.onAudioConfigChange?.(payload); },
    onSelectAudioDevice: (id) => { audio.currentAudioDevice = id; },
    onSelectSampleRate: (rate) => { audio.currentSampleRate = rate; },
    onSelectBufferSize: (size) => { audio.currentBufferSize = size; },
    onRefreshMidi: () => options.onRefreshMidi?.(),
    onSelectMidiInput: (id) => options.onSelectMidiInput?.(id),
  });

  return {
    open: () => modal.open(),
    close: () => modal.close?.(),
    render: () => modal.render?.(),
    destroy: () => { modal.destroy?.(); theme.destroy?.(); notices.destroy?.(); },
    getState: () => ({ ...state, locale: getLocale(), colorScheme: theme.getScheme(), themeFamily: theme.getFamily() }),
    getAudioConfig: () => audio,
    getTheme: () => theme,
    getDirHandle: () => dirHandle,
    getModal: () => modal,
    notices,
  };
}
