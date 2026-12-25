/**
 * ABDCZ101 -- i18n/index.js
 * Reactive ES/EN layer built on the shared 2-tier i18n engine.
 * Persists in `abdsynths.locale` and mirrors the active locale into <html lang>.
 */

import { DEFAULT_STORAGE_KEY, createSynthI18n } from '@abdsynths/shared/i18n';
import { en } from './en.js';
import { es } from './es.js';

export { SHARED_EN, SHARED_ES, deepMergeLocales } from '@abdsynths/shared/i18n';
export { en, es };

export const SUPPORTED_LOCALES = ['en', 'es'];
export const LOCALE_STORAGE_KEY = DEFAULT_STORAGE_KEY;

export const i18n = createSynthI18n({
  locales: { en, es },
  storageKey: DEFAULT_STORAGE_KEY,
  defaultLocale: 'en',
  // The CZ-101 UI ships in English; a Spanish browser must not flip it until
  // the user chooses ES in Settings (the choice is then persisted).
  detectBrowserLocale: false,
});

const normalizeLocale = (loc) => (SUPPORTED_LOCALES.includes(loc) ? loc : null);

function syncDocumentLang(locale) {
  if (typeof document === 'undefined') return;
  if (document.documentElement) document.documentElement.lang = locale;
}

export const t = (key, vars) => i18n.t(key, vars);
export const applyI18n = (root) => i18n.applyI18n(root);
export const onLocaleChange = (cb) => i18n.onLocaleChange(cb);
export const getLocale = () => i18n.getLocale();
export const getSupportedLocales = () => i18n.getSupportedLocales();

export function setLocale(locale) {
  const next = normalizeLocale(locale);
  if (!next) return getLocale();
  i18n.setLocale(next);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LOCALE_STORAGE_KEY, next);
  } catch { /* storage unavailable */ }
  syncDocumentLang(next);
  return next;
}

export function initI18n(preferredLocale) {
  const stored = normalizeLocale(preferredLocale) || normalizeLocale(i18n.initI18n());
  const next = stored || 'en';
  if (next !== i18n.getLocale()) i18n.setLocale(next);
  syncDocumentLang(next);
  return next;
}
