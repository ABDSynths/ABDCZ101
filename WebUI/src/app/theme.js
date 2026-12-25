// WebUI/src/app/theme.js — Configuración del ThemeSwitcher (extraído de app.js).
import { ThemeSwitcher } from '@abdsynths/shared/components';

export function createThemeSwitcher(state, getNavbarApi) {
  const themeHost = document.getElementById('theme-selector') || document.querySelector('.theme-switcher-host');
  if (!themeHost) return null;
  const themeSwitcher = new ThemeSwitcher(themeHost, {
    themes: [
      { id: 'dark', label: 'Dark', bodyClass: 'theme-dark', payload: 'dark' },
      { id: 'vintage', label: 'Vintage', bodyClass: 'theme-vintage', payload: 'vintage' },
      { id: 'cyberglow', label: 'CyberGlow', bodyClass: 'theme-cyberglow', payload: 'cyberglow' },
      { id: 'neonretro', label: 'Neon Retro', bodyClass: 'theme-neonretro', payload: 'neonretro' },
      { id: 'steampunk', label: 'Steampunk', bodyClass: 'theme-steampunk', payload: 'steampunk' },
      { id: 'retroterminal', label: 'Retro Terminal', bodyClass: 'theme-retroterminal', payload: 'retroterminal' },
    ],
    variant: 'select',
    storageKey: 'cz101.theme',
    onChange: (themeId) => {
      state.currentThemeId = themeId;
      const api = typeof getNavbarApi === 'function' ? getNavbarApi() : getNavbarApi;
      if (api && api.onThemeChange) api.onThemeChange(themeId);
    },
  });
  return themeSwitcher;
}
