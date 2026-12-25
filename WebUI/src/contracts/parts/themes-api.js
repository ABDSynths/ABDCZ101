import { THEMES, THEME_EFFECTS } from './themes-data.js';

/** Look up a theme by id; falls back to the first theme (Dark, like the native default). */
export function getTheme(themeId) {
  return THEMES.find((t) => t.id === themeId) || THEMES[0];
}

/** Apply a theme to `root` (documentElement) via CSS custom properties + effect class. */
export function applyTheme(root, themeId) {
  const theme = getTheme(themeId);
  if (!root || typeof root.style.setProperty !== 'function') return theme;
  Object.entries(theme.vars).forEach(([prop, value]) => {
    root.style.setProperty(prop, value);
  });
  THEME_EFFECTS.forEach((effect) => root.classList.remove(`theme-effect-${effect}`));
  root.classList.add(`theme-effect-${theme.effect}`);
  return theme;
}
