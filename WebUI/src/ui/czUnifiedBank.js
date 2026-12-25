/**
 * @file czUnifiedBank.js
 * @brief Adaptador Zero-Iframe dirigido por ModelContract Casio CZ para ABDCZ101.
 */

import '@abdsynths/shared/styles/components/modal-dialog.css';
import '@abdsynths/shared/components/BankManager/unifiedBank.css';
import { openUniversalBankManager } from '@abdsynths/shared/components';
import { openWorkspaceBackupModal } from '@abdsynths/shared/components/BankManager/index.js';
import { createWorkspaceStorageDriver } from '@abdsynths/shared/utils/BanksStorage/index.js';
import { buildModelCatalogFromContracts, createContractSysexDetector, resolveContractMeta } from '@abdsynths/shared/components/BankManager/contractBankHelper.js';
import casioCzContract, { casioCz1000Contract, casioCz5000Contract, casioCz1Contract, allCasioContracts } from '@abdsynths/shared/bank-manager-contracts/Models/casio-cz.ts';
import casioLogoUrl from '@abdsynths/shared/assets/brands/casio-logo-white.svg';
import cz101CoverUrl from '@abdsynths/shared/assets/models/casio-cz101.webp';
import cz5000CoverUrl from '@abdsynths/shared/assets/models/casio-cz5000.webp';
import cz1CoverUrl from '@abdsynths/shared/assets/models/casio-cz1.webp';
import {
  base64ToBytes, buildClassifiedFolder, bytesToBase64, classifyBank, createFormatImporterRegistry,
  createWorkspaceBackup, encodeCoverToWebpDataUrl, inspectBackupRestorePlan, parseAbdbankBytes,
  applyWorkspaceBackup, scanWorkspace, smartImportFiles,
} from '@abdsynths/bank-manager-workspace';
import {
  buildCzAbdbankZip, createNewCzBank, deleteCzBank, exportCzBank, exportCzPreset,
  swapCzUserPresets, updateCzUserPreset,
} from './czBankIoAdapter.js';

const dec = new TextDecoder();

export function createCzUnifiedBankModal({
  getAudioEngine, getBankLib, activeBank, activateBank, loadPresetSlot, getParamIds, driver: customDriver,
  getDirHandle, locale = 'en',
} = {}) {
  const meta = resolveContractMeta(casioCzContract);
  const scopeModels = Array.from(new Set([...meta.scopeModels, 'abd-cz101', 'casio-cz1000', 'casio-cz5000', 'casio-cz1']));
  const modelCatalog = [
    { modelId: 'abd-cz101', brand: 'ABDSynths', modelName: 'ABDCZ101', compatibleModels: allCasioContracts.map((c) => c.modelId), brandLogoUrl: '', modelCoverUrl: cz101CoverUrl },
    ...buildModelCatalogFromContracts([casioCzContract, casioCz1000Contract, casioCz5000Contract, casioCz1Contract], {
      brandLogos: { Casio: casioLogoUrl },
      modelCovers: { 'casio-cz101': cz101CoverUrl, 'casio-cz1000': cz101CoverUrl, 'casio-cz5000': cz5000CoverUrl, 'casio-cz1': cz1CoverUrl },
    }),
  ];
  // La carpeta elegida en Ajustes (File System Access) se inyecta aqui: sin
  // handle el driver resuelve NativeFs -> WebFs -> IndexedDb por si mismo.
  const dirHandle = typeof getDirHandle === 'function' ? getDirHandle() : null;
  const driver = customDriver || createWorkspaceStorageDriver(dirHandle ? { dirHandle } : {});
  const registry = createFormatImporterRegistry({ detectSysexModel: createContractSysexDetector(allCasioContracts) });

  let handle = null;
  const setStatus = (msg) => { handle?.modal?.setStatus?.(msg); };
  const refresh = async () => {
    try { handle?.modal?.setWorkspaceData?.(await scanWorkspace({ driver, registry, scopeModels, modelCatalog })); }
    catch (err) { setStatus(`Workspace scan error: ${err?.message || 'failed'}`); }
  };

  const getBuiltInBanks = () => (getBankLib?.()?.banks || []).filter((b) => b.readOnly).map((b) => {
    const is5k = b.model === 'cz5000';
    return {
      relPath: `__builtin__/${b.id}`, legacyBankId: b.id, name: b.name,
      modelId: is5k ? casioCz5000Contract.modelId : meta.modelId,
      brand: 'Casio', modelName: is5k ? casioCz5000Contract.displayName : meta.displayName,
      slotLimit: is5k ? 32 : meta.programsPerBank, origin: 'official', author: 'Casio',
      tags: ['factory', b.model || 'cz101'], presetFormat: 'sysex', isBuiltIn: true,
    };
  });

  const mapRow = (p, i) => ({
    index: i, slotLabel: meta.getProgramAddress(i), name: p?.name || `Patch ${i + 1}`,
    category: p?.category || '', isPro: Boolean(p?.params && Object.keys(p.params).length),
    isFavorite: Boolean(p?.isFavorite), patchData: p,
  });

  const getBankPresets = async (bank) => {
    if (bank?.isBuiltIn) {
      const legacy = (getBankLib?.()?.banks || []).find((x) => x.id === bank.legacyBankId);
      const limit = Number(bank.slotLimit) || meta.programsPerBank;
      return (legacy?.presets || []).slice(0, limit).map(mapRow);
    }
    if (bank?.relPath && /\.abdbank$/i.test(bank.relPath)) {
      const res = await driver.readFile(bank.relPath, 'base64');
      if (res?.ok) {
        const parsed = parseAbdbankBytes(base64ToBytes(res.content), bank.name);
        const bytes = parsed?.entries?.get('patches/bank.json');
        const arr = bytes ? JSON.parse(dec.decode(bytes)) : (parsed?.manifest?.patches || []);
        return arr.map(mapRow);
      }
    }
    if (bank?.relPath && /\.json$/i.test(bank.relPath)) {
      const res = await driver.readFile(bank.relPath, 'utf8');
      if (res?.ok) { const parsed = JSON.parse(res.content); return (Array.isArray(parsed.patches) ? parsed.patches : []).map(mapRow); }
    }
    return [];
  };

  const importFiles = async (files) => {
    const res = await smartImportFiles({ files, driver, registry, modelCatalog, scopeModels, activeModelId: meta.modelId });
    await refresh();
    if (res.imported.length === 1 && res.imported[0]?.relPath) await handle?.modal?.selectBank?.(res.imported[0].relPath);
    if (res.summary) setStatus(res.summary);
  };

  const open = () => {
    if (handle) return;
    const builtInBanks = getBuiltInBanks();
    handle = openUniversalBankManager({
      hostModel: 'abd-cz101', modelId: meta.modelId, scopeModels, bankSlotLimit: meta.programsPerBank,
      title: `ABDCZ101 — ${meta.displayName} / CZ-5000 Bank Manager`,
      zeroIframe: true, lockModel: false, hardwareTargets: meta.hardwareTargets,
      hardwareContracts: allCasioContracts, modelCatalog, modelCoverUrl: cz101CoverUrl,
      models: modelCatalog.map((m) => ({ id: m.modelId, name: `${m.brand} — ${m.modelName}` })),
      builtInBanks, getBankPresets, locale, encodeCover: encodeCoverToWebpDataUrl, useWebMidiFallback: true,
      onRefresh: refresh,
      onPickFolder: async () => { try { await driver.pickBanksRootDir?.(); await refresh(); } catch { /* cancelled */ } },
      onLoadSlot: (_preset, idx, bank) => {
        const slot = Number.isFinite(Number(idx)) ? Number(idx) : 0;
        if (bank?.isBuiltIn && bank.legacyBankId && activeBank?.()?.id !== bank.legacyBankId) activateBank?.(bank.legacyBankId);
        loadPresetSlot?.(slot);
        setStatus(`Loaded ${meta.getProgramAddress(slot)} ${_preset?.name || ''}`);
      },
      onLoadBank: async (bank) => {
        if (bank?.isBuiltIn && bank.legacyBankId) { activateBank?.(bank.legacyBankId); return; }
        if (!bank?.relPath) return;
        const eng = getAudioEngine?.();
        const isJson = /\.json$/i.test(bank.relPath);
        const res = await driver.readFile(bank.relPath, isJson ? 'utf8' : 'base64');
        if (!res?.ok || !eng) return;
        if (/\.syx$/i.test(bank.relPath)) eng.loadSysEx?.(base64ToBytes(res.content), getParamIds?.() || []);
        else if (isJson) eng.loadBank?.(res.content, getParamIds?.() || []);
      },
      onExportBank: (bank, presets) => exportCzBank({ bank, presets, meta, setStatus }),
      onExportPreset: (preset, slotIdx) => exportCzPreset({ preset, slotIdx, setStatus }),
      onEditPreset: (bank, slotIdx, patchUpdate) => updateCzUserPreset({ bank, slotIdx, patchUpdate, driver, refresh, setStatus }),
      onSwapPresets: (bank, fromIdx, toIdx) => swapCzUserPresets({ bank, fromIdx, toIdx, driver, refresh, setStatus }),
      onNewBank: async () => { const rel = await createNewCzBank({ meta, driver, refresh, setStatus }); if (rel) await handle?.modal?.selectBank?.(rel); return rel; },
      onDeleteBank: (bank) => deleteCzBank({ bank, driver, refresh, setStatus }),
      onDropFiles: importFiles,
      onImport: () => new Promise((resolve) => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = '.zip,.abdbank,.syx,.mid,.json';
        inp.onchange = async () => { await importFiles(inp.files); resolve(); }; inp.click();
      }),
      onSaveBank: async () => {
        const cur = activeBank?.();
        const bankName = String(cur?.name || 'ABDCZ101 User Bank');
        const slug = bankName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const patches = (cur?.presets || []).slice(0, meta.programsPerBank).map((p, i) => ({ index: i, name: p?.name || `Patch ${i + 1}` }));
        const abd = modelCatalog[0];
        const zip = buildCzAbdbankZip({ bankName, modelId: abd.modelId, brand: abd.brand, modelName: abd.modelName, origin: 'user', presetFormat: 'native', patches });
        const relPath = `${buildClassifiedFolder({ brand: abd.brand, modelName: abd.modelName, kind: 'Banks', origin: 'User' })}/${slug}.abdbank`;
        await driver.writeFileAtomic(relPath, bytesToBase64(zip), 'base64');
        await refresh(); await handle?.modal?.selectBank?.(relPath); setStatus(`Saved ${bankName}.abdbank`);
      },
      onSaveProperties: async (payload, bank) => { const c = modelCatalog.find((m) => m.modelId === (payload.modelId || bank.modelId)) || modelCatalog[1]; await classifyBank({ driver, relPath: bank.relPath, metadata: { ...payload, modelId: c.modelId, brand: c.brand, modelName: c.modelName, kind: bank.kind || 'Banks' }, moveFile: payload.moveFile }); await refresh(); },
      onClassifyUnclassified: async (item, payload) => { const c = modelCatalog.find((m) => m.modelId === payload.modelId) || modelCatalog[1]; await classifyBank({ driver, relPath: item.relPath, metadata: { ...payload, brand: c.brand, modelName: c.modelName, kind: 'Banks' }, moveFile: payload.moveFile !== false }); await refresh(); },
      onOrganize: async (items) => { for (const b of items || []) { const c = modelCatalog.find((m) => m.modelId === b.modelId) || modelCatalog[1]; await classifyBank({ driver, relPath: b.relPath, metadata: { modelId: c.modelId, brand: c.brand, modelName: c.modelName, kind: b.kind || 'Banks', origin: b.origin || 'User', libraryName: b.libraryName }, moveFile: true }); } await refresh(); },
      onClose: () => { handle = null; },
      onOpenBackup: () => openWorkspaceBackupModal({
        banks: [],
        scopeModels,
        models: modelCatalog,
        locale,
        onCreateBackup: ({ selectedModels }) => createWorkspaceBackup({ driver, scopeModels, selectedModels }),
        onInspectBackupPlan: (backupBytes) => inspectBackupRestorePlan({ driver, backupBytes, scopeModels }),
        onApplyBackup: ({ backupBytes, selectedRelPaths, conflictStrategy }) => applyWorkspaceBackup({ driver, backupBytes, selectedRelPaths, conflictStrategy, scopeModels }),
        onRestored: async () => { await refresh(); },
      }),
    });
    refresh();
  };

  return { open, close: () => { if (!handle) return; const h = handle; handle = null; h.close(); }, toggle: () => (handle ? handle.close() : open()), isOpen: () => handle !== null };
}
