/**
 * ABDCZ101 -- ui/czTheme.js
 * Shared ThemeManager controller: 11 theme families x light/dark (SSOT catalog).
 * The legacy `contracts/themes.js` (6 native skins) stays untouched; this module
 * drives the suite tokens through `data-theme` and the legacy-var bridge.
 */

import {
  createThemeManager,
  THEME_FAMILIES,
  getThemeFamily,
} from '@abdsynths/shared/components';
import '@abdsynths/shared/styles/tokens.css';
import '../styles/theme-bridge.css';

export const DEFAULT_THEME_FAMILY = 'cz101';
export const THEME_FAMILY_STORAGE_KEY = 'abdsynths.themeFamily';
export const COLOR_MODE_STORAGE_KEY = 'abdsynths.colorMode';

export { THEME_FAMILIES, getThemeFamily };

// The legacy 6-skin ThemeSwitcher (contracts/themes.js) writes these inline on
// <html>. They outrank any stylesheet rule, so they must go before the bridge
// can publish the suite tokens for the selected family.
export const LEGACY_INLINE_VARS = [
  '--bg-dark', '--bg-panel', '--color-section', '--color-surface-light',
  '--border-light', '--color-accent', '--color-accent-dim', '--color-accent-2',
  '--color-accent-3', '--color-glow', '--color-modern', '--color-lcd-bg',
  '--color-lcd-text', '--text-primary', '--text-secondary', '--text-on-accent',
];

function clearLegacyInlineVars(doc) {
  const style = doc?.documentElement?.style;
  if (!style || typeof style.removeProperty !== 'function') return;
  for (const name of LEGACY_INLINE_VARS) style.removeProperty(name);
}

export function createThemeController(options = {}) {
  const manager = createThemeManager({
    defaultFamily: options.defaultFamily || DEFAULT_THEME_FAMILY,
    familyStorageKey: options.familyStorageKey || THEME_FAMILY_STORAGE_KEY,
    schemeStorageKey: options.schemeStorageKey || COLOR_MODE_STORAGE_KEY,
    ...(options.themeManagerOptions || {}),
  });

  let family = manager.getFamily();
  // Ignore the OS preference on first run: the CZ-101 chassis is dark by
  // default and only an explicit (persisted) light choice flips it.
  let storedScheme = null;
  const schemeStorageKey = options.schemeStorageKey || COLOR_MODE_STORAGE_KEY;
  const schemeStorage = options.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  try {
    storedScheme = schemeStorage?.getItem?.(schemeStorageKey) ?? null;
  } catch { storedScheme = null; }
  let scheme = options.scheme === 'light' || options.scheme === 'dark'
    ? options.scheme
    : (storedScheme === 'light' ? 'light' : 'dark');

  const doc = options.doc !== undefined ? options.doc : (typeof document !== 'undefined' ? document : null);

  const apply = (nextFamily = family, nextScheme = scheme) => {
    if (nextFamily) manager.setFamily(nextFamily);
    if (nextScheme === 'light' || nextScheme === 'dark') {
      scheme = nextScheme;
      // ThemeManager.setScheme() erases the key when it equals the OS
      // preference; an explicit controller choice must survive a reload.
      try { schemeStorage?.setItem?.(schemeStorageKey, scheme); } catch { /* ignore */ }
    }
    clearLegacyInlineVars(doc);
    family = manager.getFamily();
    const themeId = manager.apply(scheme);
    options.onChange?.({ family, scheme, themeId });
    return themeId;
  };

  return {
    manager,
    families: THEME_FAMILIES,
    apply,
    getThemeId: () => manager.apply(scheme),
    getFamily: () => family,
    getScheme: () => scheme,
    getFamilyMeta: () => getThemeFamily(family) || THEME_FAMILIES[0],
    setFamily: (next) => apply(next, scheme),
    setScheme: (next) => apply(family, next),
    toggleScheme: () => apply(family, scheme === 'dark' ? 'light' : 'dark'),
    destroy: () => manager.destroy(),
  };
}
