/**
 * ABDCZ101 — ui/czNavBarMenus.js
 * Menús de 2 niveles (SYNTH_NAVBAR.md §11) con el 100% del inventario de
 * contracts/navbarModel.js (File/Edit/Mode/View/Help) más los comandos de la
 * Fase 2: Importar inteligente multi-formato, Unified Bank Manager, Undo/Redo/
 * Compare, 11 familias de tema x claro/oscuro, ES/EN y MIDI 1–16.
 */

import { THEME_FAMILIES } from './czTheme.js';

const sub = (label, labelEs, items) => ({ label, labelEs, submenu: items });

const themeItems = () => THEME_FAMILIES.map((f) => ({
  label: f.label, labelEs: f.label, action: 'set-theme-family', value: f.family,
}));

const schemeItems = [
  { label: 'Dark', labelEs: 'Oscuro', action: 'set-color-mode', value: 'dark' },
  { label: 'Light', labelEs: 'Claro', action: 'set-color-mode', value: 'light' },
];

const localeItems = [
  { label: 'English', labelEs: 'Inglés', action: 'set-locale', value: 'en' },
  { label: 'Español', labelEs: 'Español', action: 'set-locale', value: 'es' },
];

const midiChannels = () => Array.from({ length: 16 }, (_, i) => ({
  label: `Channel ${i + 1}`, labelEs: `Canal ${i + 1}`, action: 'midiChannel', value: i + 1,
}));

const zoomItems = [
  { label: 'Zoom 100%', labelEs: 'Escala 100%', action: 'zoom', value: 1.0 },
  { label: 'Zoom 125%', labelEs: 'Escala 125%', action: 'zoom', value: 1.25 },
  { label: 'Zoom 150%', labelEs: 'Escala 150%', action: 'zoom', value: 1.5 },
];

export function buildCzNavMenus() {
  return [
    {
      name: 'File', nameEs: 'Archivo',
      items: [
        sub('Import', 'Importar', [
          { label: 'Smart Import (auto-detect)', labelEs: 'Importación inteligente (autodetecta)', action: 'open-sysex' },
          { separator: true },
          { label: 'Import SysEx (.syx)', labelEs: 'Importar SysEx (.syx)', action: 'open-sysex' },
          { label: 'Import ROM (.bin)', labelEs: 'Importar ROM (.bin)', action: 'open-sysex' },
          { label: 'Import Hex (.hex)', labelEs: 'Importar Hex (.hex)', action: 'open-sysex' },
        ]),
        sub('Export', 'Exportar', [
          { label: 'Export Original SysEx (.syx)...', labelEs: 'Exportar SysEx Original (.syx)...', action: 'exportSysEx', shortcut: 'Ctrl+E' },
          { label: 'Save Patch As (.json)...', labelEs: 'Guardar Sonido Como (.json)...', action: 'savePatchAs', shortcut: 'Ctrl+S' },
          { label: 'Save Bank (.json)...', labelEs: 'Guardar Banco (.json)...', action: 'saveBank', shortcut: 'Ctrl+Shift+S' },
        ]),
        { separator: true },
        { label: 'Load Bank (.json)...', labelEs: 'Cargar Banco (.json)...', action: 'loadBank' },
        { label: 'Load Patch (.json, .syx)...', labelEs: 'Cargar Sonido (.json, .syx)...', action: 'loadPatch', shortcut: 'Ctrl+O' },
        { label: 'Unified Bank Manager...', labelEs: 'Gestor de Bancos Unificado...', action: 'open-bank-manager' },
        { separator: true },
        { label: 'Store Patch (Override Slot)', labelEs: 'Guardar Sonido (Sobrescribir Slot)', action: 'storePatch' },
        { label: 'Store to New Slot...', labelEs: 'Guardar en Slot Nuevo...', action: 'storeNewSlot' },
        { label: 'Rename Current Patch', labelEs: 'Renombrar Sonido Actual', action: 'renamePatch' },
        { separator: true },
        { label: 'Init Bank (Factory Reset)', labelEs: 'Iniciar Banco (Restablecer Fábrica)', action: 'initBank' },
        { label: 'Reset Current Patch', labelEs: 'Restablecer Sonido Actual', action: 'resetPatch', shortcut: 'Ctrl+N' },
      ],
    },
    {
      name: 'Edit', nameEs: 'Edición',
      items: [
        { label: 'Undo', labelEs: 'Deshacer', action: 'undo', shortcut: 'Ctrl+Z' },
        { label: 'Redo', labelEs: 'Rehacer', action: 'redo', shortcut: 'Ctrl+Y' },
        { label: 'Compare A/B', labelEs: 'Comparar A/B', action: 'compare' },
        { separator: true },
        { label: 'Bank Manager...', labelEs: 'Navegador de Bancos...', action: 'bankManager' },
        { label: 'Randomize Patch', labelEs: 'Aleatorizar Sonido', action: 'randomize' },
        { label: 'Panic (All Notes Off)', labelEs: 'Pánico (Todas las Notas Off)', action: 'panic' },
        { separator: true },
        { label: 'Settings (System Mode)', labelEs: 'Ajustes (Modo Sistema)', action: 'settingsSystem', shortcut: 'Ctrl+,' },
        { label: 'Global Settings...', labelEs: 'Ajustes Globales...', action: 'open-settings' },
        { label: 'Audio Settings...', labelEs: 'Ajustes de Audio...', action: 'audioSettings' },
        { separator: true },
        sub('MIDI Channel', 'Canal MIDI', midiChannels()),
      ],
    },
    {
      name: 'Mode', nameEs: 'Modo',
      items: [
        { label: 'Classic CZ-101 (Hardware Strict)', labelEs: 'CZ-101 Clásico (Hardware Estricto)', action: 'operationMode', value: 0 },
        { label: 'Classic CZ-1 (Velocity & Chorus)', labelEs: 'CZ-1 Clásico (Velocity y Chorus)', action: 'operationMode', value: 1 },
        { label: 'Classic CZ-5000 (Extended Polyphony)', labelEs: 'CZ-5000 Clásico (Polifonía Extendida)', action: 'operationMode', value: 2 },
        { label: 'Modern (Enhanced Features)', labelEs: 'Moderno (Funciones Ampliadas)', action: 'operationMode', value: 3 },
        { separator: true },
        sub('Oversampling', 'Sobremuestreo', [
          { label: '1x (Eco)', labelEs: '1x (Eco)', action: 'oversampling', value: 0 },
          { label: '2x (High)', labelEs: '2x (Alta)', action: 'oversampling', value: 1 },
          { label: '4x (Ultra)', labelEs: '4x (Ultra)', action: 'oversampling', value: 2 },
        ]),
      ],
    },
    {
      name: 'View', nameEs: 'Ver',
      items: [
        sub('Theme Family', 'Familia de Tema', themeItems()),
        sub('Color Mode', 'Modo de Color', schemeItems),
        { label: 'Toggle Theme', labelEs: 'Alternar Tema', action: 'toggle-theme' },
        { separator: true },
        sub('Language', 'Idioma', localeItems),
        { separator: true },
        sub('Zoom', 'Escala', zoomItems),
        { separator: true },
        { label: 'Live SysEx Inspector...', labelEs: 'Inspector SysEx en Vivo...', action: 'liveSysExInspector', shortcut: 'Ctrl+I' },
      ],
    },
    {
      name: 'Help', nameEs: 'Ayuda',
      items: [
        { label: 'Manual / Wiki', labelEs: 'Manual / Wiki', action: 'manual', shortcut: 'F1' },
        { label: 'Check for Updates...', labelEs: 'Buscar Actualizaciones...', action: 'checkForUpdates' },
        { separator: true },
        { label: 'About...', labelEs: 'Acerca de...', action: 'about' },
      ],
    },
  ];
}

/** Acciones presentes en el árbol (recursivo), para pruebas de paridad. */
export function listCzNavActions(menus) {
  const out = [];
  const walk = (items) => {
    for (const item of items || []) {
      if (!item || item.separator) continue;
      if (item.action) out.push(item.action);
      if (item.submenu) walk(item.submenu);
    }
  };
  for (const menu of menus || []) walk(menu.items);
  return out;
}

export default buildCzNavMenus;
