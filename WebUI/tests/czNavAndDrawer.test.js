// @vitest-environment jsdom
/**
 * ABDCZ101 — tests/czNavAndDrawer.test.js
 * B7: paridad de menús (incluye File → Import y 11 familias x claro/oscuro),
 * despacho por defecto sin `menus` y AboutDialog único.
 * B8: blockSpecs declarativos y apertura/cierre LIFO de czBlockDrawerHost.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@abdsynths/shared/components/unit-kit', () => ({
  createBlockDrawer: vi.fn(() => {
    let open = false;
    let current = null;
    const calls = [];
    return {
      __calls: calls,
      openBlock: vi.fn((spec) => { open = true; current = spec; calls.push(spec.id); }),
      sync: vi.fn(),
      refresh: vi.fn(),
      setLocale: vi.fn(),
      close: vi.fn(() => { open = false; current = null; }),
      isOpen: vi.fn(() => open),
      getCurrentBlock: vi.fn(() => current),
      getDrawer: vi.fn(() => ({})),
      destroy: vi.fn(),
    };
  }),
  registerUnitOverride: vi.fn(),
  unregisterUnitOverride: vi.fn(),
  getUnitOverride: vi.fn(),
  clearUnitOverrides: vi.fn(),
  resolveUnitContext: vi.fn(() => ({})),
  UnitBindingScope: vi.fn(() => ({ destroy: vi.fn(), sync: vi.fn() })),
  mountKitSpecCell: vi.fn(() => ({ cell: document.createElement('div') })),
  createKitCard: vi.fn(),
}));

import { NAVBAR_MENUS } from '../src/contracts/navbarModel.js';
import { THEME_FAMILIES } from '../src/ui/czTheme.js';
import { buildCzNavMenus, listCzNavActions } from '../src/ui/czNavBarMenus.js';
import { createCzNavBarHost } from '../src/ui/czNavBarHost.js';
import { CZ_BLOCK_SPECS, getCzBlockSpec } from '../src/ui/czBlockSpecs.js';
import { createCzBlockDrawerHost } from '../src/ui/czBlockDrawerHost.js';

const flatten = (items = []) => items.flatMap((item) => [item, ...(item.submenu ? flatten(item.submenu) : [])]);
const findMenu = (menus, name) => menus.find((menu) => menu.name === name);
const findItem = (menus, name, label) => flatten(findMenu(menus, name).items).find((item) => item.label === label);

afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

describe('B7 — menús de 2 niveles (paridad con navbarModel.js)', () => {
  it('cubre el 100% del inventario, Import multi-formato y 11 familias L/D', () => {
    const menus = buildCzNavMenus();
    expect(menus.map((menu) => menu.name)).toEqual(['File', 'Edit', 'Mode', 'View', 'Help']);
    expect(menus[0].nameEs).toBe('Archivo');

    const actions = new Set(listCzNavActions(menus));
    for (const item of NAVBAR_MENUS.flatMap((menu) => flatten(menu.items))) {
      if (item.action && item.action !== 'theme') expect(actions.has(item.action), item.action).toBe(true);
    }
    for (const hudAction of ['randomize', 'compare', 'panic']) {
      expect(actions.has(hudAction), hudAction).toBe(true); // controles HUD RNDM / COMPR / ALL OFF
    }

    const importMenu = findItem(menus, 'File', 'Import');
    expect(importMenu.submenu[0].label).toContain('Smart Import');
    expect(importMenu.submenu).toHaveLength(5); // Smart + separador + SysEx + ROM + Hex
    expect(findItem(menus, 'File', 'Unified Bank Manager...').action).toBe('open-bank-manager');

    const themeMenu = findItem(menus, 'View', 'Theme Family');
    expect(themeMenu.submenu).toHaveLength(THEME_FAMILIES.length);
    expect(themeMenu.submenu.map((item) => item.value)).toEqual(THEME_FAMILIES.map((f) => f.family));
    expect(findItem(menus, 'View', 'Color Mode').submenu.map((i) => i.value)).toEqual(['dark', 'light']);
    expect(findItem(menus, 'View', 'Language').submenu.map((i) => i.value)).toEqual(['en', 'es']);

    const midi = findItem(menus, 'Edit', 'MIDI Channel').submenu;
    expect(midi).toHaveLength(16);
    expect(midi[0]).toMatchObject({ action: 'midiChannel', value: 1 });
    expect(midi[15]).toMatchObject({ action: 'midiChannel', value: 16 });
  });
});

describe('B7 — host por defecto y dispatcher', () => {
  it('monta buildCzNavMenus sin recibir `menus` y enruta a los servicios', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const theme = {
      setFamily: vi.fn(), setScheme: vi.fn(), toggleScheme: vi.fn(),
      getFamily: vi.fn(() => 'cz101'), getScheme: vi.fn(() => 'dark'),
    };
    const i18n = { setLocale: vi.fn(), getLocale: vi.fn(() => 'en') };
    const notices = { info: vi.fn() };
    const history = { undo: vi.fn(() => true), redo: vi.fn(() => true), compare: vi.fn(() => 'B') };
    const settingsModal = { open: vi.fn() };
    const loadBank = vi.fn();
    const openBankManager = vi.fn();
    const host = createCzNavBarHost({
      container, theme, i18n, notices, history, settingsModal, actions: { loadBank, openBankManager },
    });

    expect(host.getMenus().map((menu) => menu.name)).toEqual(['File', 'Edit', 'Mode', 'View', 'Help']);
    expect(container.querySelectorAll('.nav-menu-trigger')).toHaveLength(5);

    host.dispatch('set-theme-family', 'juno');
    host.dispatch('set-color-mode', 'light');
    host.dispatch('toggle-theme');
    host.dispatch('set-locale', 'es');
    host.dispatch('undo');
    host.dispatch('redo');
    host.dispatch('compare');
    host.dispatch('open-settings');
    host.dispatch('audioSettings');
    host.dispatch('loadBank');
    host.dispatch('open-bank-manager');

    expect(theme.setFamily).toHaveBeenCalledWith('juno');
    expect(theme.setScheme).toHaveBeenCalledWith('light');
    expect(theme.toggleScheme).toHaveBeenCalled();
    expect(i18n.setLocale).toHaveBeenCalledWith('es');
    expect(history.undo).toHaveBeenCalled();
    expect(history.redo).toHaveBeenCalled();
    expect(history.compare).toHaveBeenCalled();
    expect(notices.info).toHaveBeenCalledWith(expect.stringContaining('Compare'));
    expect(settingsModal.open).toHaveBeenCalledTimes(2);
    expect(loadBank).toHaveBeenCalled();
    expect(openBankManager).toHaveBeenCalled();

    host.aboutDialog.open = vi.fn();
    host.dispatch('about');
    expect(host.aboutDialog.open).toHaveBeenCalledTimes(1); // AboutDialog único
    host.destroy();
  });
});

describe('B8 — czBlockSpecs y apertura/cierre LIFO', () => {
  it('declara las zonas basic/expanded/shared de los bloques CZ', () => {
    for (const [id, spec] of Object.entries(CZ_BLOCK_SPECS)) {
      expect(Array.isArray(spec.basic), id).toBe(true);
      expect(Array.isArray(spec.expanded), id).toBe(true);
      expect(Array.isArray(spec.sharedBasic), id).toBe(true);
      expect(spec.basic.length + spec.expanded.length, id).toBeGreaterThan(0);
    }
    for (const id of ['dco1', 'dco2', 'dcw1', 'dcw2', 'dca1', 'dca2', 'line-mod-ring', 'vibrato']) {
      expect(CZ_BLOCK_SPECS[id], id).toBeTruthy();
    }
    expect(CZ_BLOCK_SPECS.dco1.basic.map((s) => s.key))
      .toEqual(['OSC1_WAVEFORM', 'OSC1_WAVEFORM2', 'OSC1_WINDOW', 'OSC1_LEVEL']);
    expect(getCzBlockSpec('dco-osc2').id).toBe('dco2');
    expect(getCzBlockSpec('effects-delay').id).toBe('delay');
    expect(getCzBlockSpec('no-existe')).toBeNull();
  });

  it('apila secciones y cierra en orden LIFO', () => {
    const bridge = { setParam: vi.fn(), beginGesture: vi.fn(), endGesture: vi.fn(), getState: vi.fn(() => ({})) };
    const drawer = createCzBlockDrawerHost({ bridge });
    expect(drawer.isOpen()).toBe(false);
    expect(drawer.openBlock('no-existe')).toBe(false);
    expect(drawer.openBlock('dco-osc1')).toBe(true);
    expect(drawer.openBlock('dco2')).toBe(true);
    expect(drawer.getStack().map((entry) => entry.id)).toEqual(['dco1', 'dco2']);
    expect(drawer.getCurrentBlock().id).toBe('dco2');

    const mock = drawer.getDrawer();
    expect(mock.__calls).toEqual(['dco1', 'dco2']);
    expect(drawer.close()).toBe(true);
    expect(mock.__calls[2]).toBe('dco1');
    expect(drawer.getCurrentBlock().id).toBe('dco1');
    expect(drawer.close()).toBe(false);
    expect(mock.close).toHaveBeenCalled();
    expect(drawer.isOpen()).toBe(false);
    drawer.destroy();
  });
});
