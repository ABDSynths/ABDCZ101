/**
 * @file czBankIoAdapter.js
 * @brief Operaciones I/O, exportacion .abdbank/.syx/.json y CRUD de usuario para ABDCZ101.
 */

import {
  base64ToBytes,
  buildClassifiedFolder,
  bytesToBase64,
  parseAbdbankBytes,
  writeZipStoreEntries,
} from '@abdsynths/bank-manager-workspace';
import casioCzContract from '@abdsynths/shared/bank-manager-contracts/Models/casio-cz.ts';

const enc = new TextEncoder();
const dec = new TextDecoder();

function triggerBrowserDownload(blob, fileName) {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function safeSlug(name, fallback = 'bank') {
  return String(name || fallback).replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function buildCzAbdbankZip({
  bankName,
  modelId,
  brand = '',
  modelName = '',
  kind = 'Banks',
  origin = 'user',
  presetFormat = 'native',
  patches = [],
}) {
  const manifest = {
    schemaVersion: 2,
    bankName,
    modelId,
    ...(brand ? { brand } : {}),
    ...(modelName ? { modelName } : {}),
    ...(kind ? { kind } : {}),
    origin,
    presetFormat,
    tags: [],
    updatedAt: new Date().toISOString(),
  };
  return writeZipStoreEntries(new Map([
    ['manifest.json', enc.encode(JSON.stringify(manifest, null, 2))],
    ['patches/bank.json', enc.encode(JSON.stringify(patches))],
  ]));
}

export function exportCzBank({ bank, presets, meta, setStatus }) {
  const slug = safeSlug(bank?.name, 'cz101-bank');
  const patches = (presets || []).map((p, i) => ({
    index: i,
    name: p?.name || `Patch ${i + 1}`,
    category: p?.category || '',
    isFavorite: Boolean(p?.isFavorite),
    params: p?.patchData?.params || undefined,
    rawData: p?.patchData?.rawData || undefined,
  }));
  const zip = buildCzAbdbankZip({
    bankName: bank?.name || slug,
    modelId: bank?.modelId || meta.modelId,
    brand: bank?.brand || meta.manufacturer || 'Casio',
    modelName: bank?.modelName || meta.displayName,
    origin: bank?.origin || 'user',
    presetFormat: bank?.presetFormat || 'native',
    patches,
  });
  triggerBrowserDownload(new Blob([zip], { type: 'application/zip' }), `${slug}.abdbank`);
  setStatus(`Exported ${slug}.abdbank`);
}

export function exportCzPreset({ preset, slotIdx, setStatus }) {
  const num = String((Number(slotIdx) || 0) + 1).padStart(3, '0');
  const slug = `${num}_${safeSlug(preset?.name, 'patch')}`;
  const raw = preset?.rawData || preset?.patchData?.rawData;
  if (raw && raw.length >= 128) {
    const u8 = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
    const syx = u8[0] === 0xf0 ? u8 : casioCzContract.buildPatchSysEx(u8, Number(slotIdx) || 0, 0);
    triggerBrowserDownload(new Blob([syx], { type: 'application/octet-stream' }), `${slug}.syx`);
    setStatus(`Exported ${slug}.syx`);
    return;
  }
  const payload = {
    name: preset?.name || `Patch ${(Number(slotIdx) || 0) + 1}`,
    modelId: 'abd-cz101',
    category: preset?.category || '',
    patch: preset?.patchData || {},
  };
  triggerBrowserDownload(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `${slug}.json`);
  setStatus(`Exported ${slug}.json`);
}

async function rewriteCzBank({ bank, driver, mutate, refresh, setStatus, msg }) {
  if (!bank || bank.isBuiltIn || !/\.abdbank$/i.test(bank.relPath || '')) {
    setStatus('Only editable .abdbank user banks can be modified');
    return false;
  }
  const res = await driver.readFile(bank.relPath, 'base64');
  if (!res?.ok) return false;
  const parsed = parseAbdbankBytes(base64ToBytes(res.content), bank.name);
  const bankBytes = parsed?.entries?.get('patches/bank.json');
  const arr = bankBytes ? JSON.parse(dec.decode(bankBytes)) : [];
  mutate(arr);
  const entries = parsed?.entries instanceof Map ? new Map(parsed.entries) : new Map();
  entries.set('patches/bank.json', enc.encode(JSON.stringify(arr)));
  await driver.writeFileAtomic(bank.relPath, bytesToBase64(writeZipStoreEntries(entries)), 'base64');
  await refresh();
  if (msg) setStatus(msg);
  return true;
}

export function updateCzUserPreset({ bank, slotIdx, patchUpdate, driver, refresh, setStatus }) {
  const limit = Number(bank?.slotLimit) || 64;
  if (slotIdx < 0 || slotIdx >= limit) {
    setStatus?.(`Slot ${slotIdx + 1} exceeds bank limit (${limit})`);
    return false;
  }
  return rewriteCzBank({
    bank, driver, refresh, setStatus, msg: `Updated slot ${slotIdx + 1}`,
    mutate: (arr) => {
      while (arr.length <= slotIdx) arr.push({ index: arr.length, name: `Init ${arr.length + 1}`, category: '' });
      const cur = arr[slotIdx] || { index: slotIdx, name: `Patch ${slotIdx + 1}` };
      if (patchUpdate?.pastedPatch) { arr[slotIdx] = { ...patchUpdate.pastedPatch, index: slotIdx, name: patchUpdate.name || cur.name }; return; }
      arr[slotIdx] = {
        ...cur,
        ...(patchUpdate?.rawData !== undefined ? { rawData: Array.from(patchUpdate.rawData) } : {}),
        ...(patchUpdate?.params !== undefined ? { params: { ...(cur.params || {}), ...patchUpdate.params } } : {}),
        ...(patchUpdate?.name !== undefined ? { name: patchUpdate.name } : {}),
        ...(patchUpdate?.category !== undefined ? { category: patchUpdate.category } : {}),
        ...(patchUpdate?.isFavorite !== undefined ? { isFavorite: Boolean(patchUpdate.isFavorite) } : {}),
      };
    },
  });
}

export function swapCzUserPresets({ bank, fromIdx, toIdx, driver, refresh, setStatus }) {
  return rewriteCzBank({
    bank, driver, refresh, setStatus, msg: `Swapped slot ${fromIdx + 1} <-> ${toIdx + 1}`,
    mutate: (arr) => { const a = arr[fromIdx], b = arr[toIdx]; if (!a || !b) return; arr[fromIdx] = { ...b, index: fromIdx }; arr[toIdx] = { ...a, index: toIdx }; },
  });
}

export async function createNewCzBank({ meta, driver, refresh, setStatus }) {
  const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
  const bankName = `CZ User ${stamp}`;
  const patches = Array.from({ length: meta.programsPerBank }, (_, i) => ({ index: i, name: `Init ${meta.getProgramAddress(i)}`, category: '' }));
  const brand = meta.manufacturer || 'Casio';
  const dir = buildClassifiedFolder({ brand, modelName: meta.displayName, kind: 'Banks', origin: 'User' });
  const zip = buildCzAbdbankZip({ bankName, modelId: meta.modelId, brand, modelName: meta.displayName, origin: 'user', presetFormat: 'sysex', patches });
  const relPath = `${dir}/cz101-user-${stamp}.abdbank`;
  await driver.writeFileAtomic(relPath, bytesToBase64(zip), 'base64');
  await refresh();
  setStatus(`Created ${bankName}`);
  return relPath;
}

export async function deleteCzBank({ bank, driver, refresh, setStatus }) {
  if (!bank || bank.isBuiltIn) { setStatus('Factory banks are read-only'); return false; }
  await (driver.deleteItem || driver.deleteFile)?.(bank.relPath);
  await refresh();
  setStatus(`Deleted ${bank.name}`);
  return true;
}
