// Theme manager — re-exportador de partes tokenizadas (< 200 L cada una).
// Las exportaciones públicas (THEMES, THEME_EFFECTS, getTheme, applyTheme) se
// conservan idénticas para app.js y los tests.

export { withAlpha, luminance, textOn, toVars } from './parts/themes-helpers.js';
export { THEME_EFFECTS, THEMES } from './parts/themes-data.js';
export { getTheme, applyTheme } from './parts/themes-api.js';
