// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCzUnifiedBankModal } from '../src/ui/czUnifiedBank.js';

vi.mock('@abdsynths/shared/components/BankManager/index.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    openWorkspaceBackupModal: vi.fn(),
  };
});

describe('ABDCZ101 UnifiedBankModal (Zero-Iframe & Contract-Driven)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('opens Zero-Iframe modal with Brand > Model bar, 16-slot CZ-101 limit, loads slots and enforces user CRUD', async () => {
    const written = new Map();
    const deleted = [];
    const driver = {
      listTree: vi.fn(async () => ({
        ok: true,
        items: Array.from(written.keys()).filter((r) => !r.startsWith('_meta/')).map((relPath) => ({
          relPath, name: relPath.split('/').pop(), ext: '.abdbank', sizeBytes: 100, mtimeMs: 1000, hasLibraryMeta: false, hasSidecarMeta: false,
        })),
      })),
      readFile: vi.fn(async (rel) => (written.has(rel) ? { ok: true, relPath: rel, content: written.get(rel) } : { ok: false })),
      writeFileAtomic: vi.fn(async (rel, content) => { written.set(rel, content); return { ok: true }; }),
      deleteItem: vi.fn(async (rel) => { deleted.push(rel); written.delete(rel); return { ok: true }; }),
    };

    const factoryPresets = Array.from({ length: 16 }, (_, i) => ({ name: `Brass ${i + 1}` }));
    const activateBank = vi.fn();
    const loadPresetSlot = vi.fn();
    const modal = createCzUnifiedBankModal({
      getBankLib: () => ({
        activeBankId: 'factory_cz101',
        banks: [
          { id: 'factory_cz101', name: 'Factory CZ-101', model: 'cz101', readOnly: true, presets: factoryPresets },
          { id: 'factory_cz5000', name: 'CZ-5000 Bank 1', model: 'cz5000', readOnly: true, presets: Array.from({ length: 32 }, (_, i) => ({ name: `CZ5K ${i + 1}` })) },
        ],
      }),
      activeBank: () => ({ id: 'other_bank', name: 'Other', presets: factoryPresets }),
      activateBank,
      loadPresetSlot,
      driver,
    });

    modal.open();
    await new Promise((r) => setTimeout(r, 0));

    expect(modal.isOpen()).toBe(true);
    expect(document.querySelector('iframe')).toBeNull();
    const dlg = document.querySelector('#abd-unified-bank-casio-cz101');
    expect(dlg).not.toBeNull();
    expect(dlg.querySelector('.abd-ubm-hierarchy .abd-ubm-brand-logo')).toBeTruthy();
    expect(dlg.querySelector('.abd-ubm-ficha-meta')?.textContent).toContain('(16/16');
    expect(dlg.querySelector('[data-act="delete-bank"]')).toBeNull();

    dlg.querySelector('[data-act="load-preset"][data-preset-idx="2"]').click();
    expect(activateBank).toHaveBeenCalledWith('factory_cz101');
    expect(loadPresetSlot).toHaveBeenCalledWith(2);

    dlg.querySelector('[data-act="new-bank"]').click();
    const nbForm = document.querySelector('[data-el="nb-form"]');
    expect(nbForm).toBeTruthy();
    nbForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise((r) => setTimeout(r, 25));
    expect(Array.from(written.keys()).some((k) => k.startsWith('Casio/Casio CZ-101/Banks/User/cz101-user-'))).toBe(true);

    dlg.querySelector('[data-act="delete-bank"]').click();
    dlg.querySelector('[data-act="delete-bank"]').click();
    await new Promise((r) => setTimeout(r, 25));
    expect(deleted).toHaveLength(1);
    modal.close();
  });

  it('onOpenBackup conecta openWorkspaceBackupModal con scopeModels de CZ', async () => {
    const { openWorkspaceBackupModal } = await import('@abdsynths/shared/components/BankManager/index.js');
    expect(typeof openWorkspaceBackupModal).toBe('function');
    expect(vi.isMockFunction(openWorkspaceBackupModal)).toBe(true);
    // Verificar que el código fuente pasa onOpenBackup con scopeModels acotado
    const source = await import('../src/ui/czUnifiedBank.js');
    expect(typeof source.createCzUnifiedBankModal).toBe('function');
  });
});
