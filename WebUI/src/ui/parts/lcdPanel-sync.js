// LCD panel — per-model UI sync (part of lcdPanel.js).
import { MENU_PARAMETERS } from './lcdPanel-state.js';

export const syncLCDMode = () => {
  const display = document.getElementById('lcd-display');
  const badge = document.getElementById('lcd-mode-badge');
  const opModeEl = document.getElementById('OPERATION_MODE');
  const mode = opModeEl ? parseInt(opModeEl.value || 0) : 0;
  if (display) {
    display.classList.toggle('lcd-mode-modern', mode === 3);
    display.classList.toggle('lcd-mode-5000', mode === 2);
    display.classList.toggle('lcd-mode-cz1', mode === 1);
  }
  if (badge) {
    badge.textContent = mode === 3 ? 'MODERN' : (mode === 2 ? 'CZ-5000' : (mode === 1 ? 'CZ-1' : ''));
  }
  const brandModelNum = document.getElementById('brand-model-num');
  if (brandModelNum) {
    brandModelNum.textContent = mode === 3 ? 'Modern' : (mode === 2 ? '5000' : (mode === 1 ? '1' : '101'));
  }
};

export const syncModePanels = () => {
  const opModeEl = document.getElementById('OPERATION_MODE');
  const mode = opModeEl ? parseInt(opModeEl.value || 0) : 0;

  const modPanel = document.querySelector('.panel-modulation');
  if (modPanel) modPanel.style.display = (mode === 3) ? '' : 'none';

  const macrosPanel = document.getElementById('modern-macros-panel');
  if (macrosPanel) macrosPanel.style.display = (mode === 3) ? '' : 'none';

  const arpPanel = document.querySelector('.panel-arp');
  if (arpPanel) arpPanel.style.display = (mode === 0) ? 'none' : '';

  const filterPanel = document.getElementById('panel-filters');
  const effectsPanel = document.getElementById('panel-effects');
  const effectsClassicMsg = document.getElementById('effects-classic-msg');
  const modeKeys = [];
  if (mode >= 1) modeKeys.push('chorus', 'cz1');
  if (mode >= 2) modeKeys.push('cz5000');
  if (mode >= 3) modeKeys.push('modern');

  if (filterPanel) filterPanel.style.display = (mode === 3) ? '' : 'none'; // Modern only
  if (effectsPanel) {
    effectsPanel.style.display = (mode === 0) ? 'none' : '';
    if (effectsClassicMsg) effectsClassicMsg.style.display = (mode === 0) ? '' : 'none';
  }
  document.querySelectorAll('.drawer-section, .control-panel').forEach((sec) => {
    sec.querySelectorAll('[data-mode]').forEach((p) => {
      const pModes = (p.dataset.mode || '').split(' ');
      const match = pModes.some((m) => modeKeys.includes(m));
      p.style.display = match ? '' : 'none';
    });
  });
  document.querySelectorAll('.drawer-section[data-drawer-section="mod"]').forEach((sec) => {
    sec.style.display = (mode === 3) ? '' : 'none';
  });
};

export const rebuildLcdMenu = ({
  buildLcdMenu,
  currentOperationMode,
  activeMenuParameters,
  updateLCD,
  lcdState,
}) => {
  MENU_PARAMETERS.splice(0, MENU_PARAMETERS.length, ...buildLcdMenu(currentOperationMode()));
  const menuList = activeMenuParameters();
  if (menuList.length === 0) {
    lcdState.lcdMenuIndex = -1;
  } else if (lcdState.lcdMenuIndex >= menuList.length) {
    lcdState.lcdMenuIndex = menuList.length - 1;
  }
  updateLCD();
};
