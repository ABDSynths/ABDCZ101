import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { NAVBAR_MENUS } from '../src/contracts/navbarModel.js';

import { readNavbarSources } from './helpers/readNavbarSources.js';

describe('AutoUpdater Integration in ABDCZ101 WebUI', () => {
  it('exposes "Check for Updates..." in the Help navbar menu', () => {
    const helpMenu = NAVBAR_MENUS.find(m => m.name === 'Help');
    expect(helpMenu).toBeDefined();

    const checkItem = helpMenu.items.find(i => i.action === 'checkForUpdates');
    expect(checkItem).toBeDefined();
    expect(checkItem.id).toBe(902);
    expect(checkItem.label).toBe('Check for Updates...');

    const actions = helpMenu.items.filter(i => !i.separator).map(i => i.action);
    expect(actions).toEqual(['manual', 'checkForUpdates', 'about']);
  });

  it('removes the legacy inline #about-modal markup from index.html', () => {
    const htmlPath = path.resolve(__dirname, '../index.html');
    const html = fs.readFileSync(htmlPath, 'utf8');

    expect(html).not.toContain('id="about-update-section"');
    expect(html).not.toContain('id="about-modal"');
  });

  it('wires the shared createAboutDialog component and updater actions in navbar.js', () => {
    const js = readNavbarSources();

    expect(js).toContain("from '@abdsynths/shared/components'");
    expect(js).toContain('createAboutDialog(');
    expect(js).toContain("repo: 'ABDSynths/ABDCZ101'");
    expect(js).toContain('aboutDialog?.open()');
    expect(js).toContain('aboutDialog?.checkForUpdates()');
  });
});
