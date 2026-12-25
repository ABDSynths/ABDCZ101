// WebUI/src/ui/parts/bankManager-library.js — Biblioteca de bancos: factory IDs,
// buildDefaultLibrary, resolución del banco activo y warm-up (parte de bankManager.js).
import { FACTORY_PRESETS } from '../../contracts/factoryPresets.js';
import { CZ230S_BANK_NAMES, CZ_PACK1_NAMES, factoryBankNames } from '../../contracts/factoryBankNames.js';
import { addCZ5000Banks } from '../../contracts/cz5000Banks.js';
import {
  createBank, findBank, setActiveBankId, loadLibrary as loadBankLibrary,
  saveLibrary as saveBankLibrary, loadActiveBankId, saveActiveBankId,
  occupiedCount
} from '../../contracts/bankLibrary.js';
import { parseSyxFile, humanizePatchNames } from '../../contracts/syxNames.js';

export const FACTORY_BANK_IDS = {
  cz101: 'factory_cz101',
  czpack1: 'factory_czpack1',
  cz230s: (file) => `factory_cz230s_${file.replace('.syx', '')}`
};

export function buildDefaultLibrary() {
  const cz101Names = [
    "BRASS ENS", "TRUMPET", "VIOLIN", "STRING ENS",
    "ELEC PIANO", "SYNTH STRINGS", "SYNTH CHIMES", "GUITAR",
    "SYNTH BASS", "ELEC BASS", "FUNKY CLAVI", "VIBRAPHONE",
    "ORGAN", "BELLS", "STEEL DRUM", "PERCUSSION"
  ];
  const banks = [createBank({
    id: FACTORY_BANK_IDS.cz101, name: 'Factory CZ-101', model: 'cz101',
    readOnly: true, source: 'factory',
    presets: cz101Names.map(name => ({ name }))
  })];
  Object.keys(CZ230S_BANK_NAMES).forEach(file => {
    const src = `presets/cz230s/${file}`;
    const names = factoryBankNames(src);
    banks.push(createBank({
      id: FACTORY_BANK_IDS.cz230s(file),
      name: `CZ-230S Bank ${file.replace('CZ230S-', '').replace('.syx', '')}`,
      model: 'cz230s', readOnly: true, source: src,
      presets: names ? names.map(n => ({ name: n })) : undefined
    }));
  });
  const pack1Src = 'presets/czpack1/CZPack1-All.syx';
  banks.push(createBank({
    id: FACTORY_BANK_IDS.czpack1, name: 'CZ Pack 1', model: 'czpack1',
    readOnly: true, source: pack1Src,
    presets: factoryBankNames(pack1Src).map(n => ({ name: n }))
  }));
  const virtualCzBanks = [
    { id: 'factory_virtualcz_banka', name: 'VirtualCZ Bank A', src: 'presets/virtualcz/Bank_A_OL.syx' },
    { id: 'factory_virtualcz_bankb', name: 'VirtualCZ Bank B', src: 'presets/virtualcz/Bank_B_DS.syx' },
    { id: 'factory_virtualcz_bankc', name: 'VirtualCZ Bank C', src: 'presets/virtualcz/Bank_C_DS.syx' },
    { id: 'factory_virtualcz_bankd', name: 'VirtualCZ Bank D (AC)', src: 'presets/virtualcz/Bank_D_AC.syx' },
    { id: 'factory_virtualcz_banke', name: 'VirtualCZ Bank E (DS)', src: 'presets/virtualcz/Bank_E_DS.syx' },
    { id: 'factory_czpats_1', name: 'CZ Pats 1', src: 'presets/virtualcz/Bank_CZPats_1.syx' },
    { id: 'factory_czpats_2', name: 'CZ Pats 2', src: 'presets/virtualcz/Bank_CZPats_2.syx' },
    { id: 'factory_czpats_3', name: 'CZ Pats 3', src: 'presets/virtualcz/Bank_CZPats_3.syx' },
    { id: 'factory_magazine', name: 'Magazine Patches', src: 'presets/virtualcz/Bank_Magazine.syx' },
    { id: 'factory_rc20', name: 'Casio RC-20 Cartridge', src: 'presets/virtualcz/Bank_RC20.syx' },
    { id: 'factory_rc30', name: 'Casio RC-30 Cartridge', src: 'presets/virtualcz/Bank_RC30.syx' },
    { id: 'factory_bew', name: 'BEW Patches', src: 'presets/virtualcz/Bank_BEW.syx' }
  ];
  virtualCzBanks.forEach(({ id, name, src }) => {
    banks.push(createBank({
      id, name, model: 'cz101', readOnly: true, source: src,
      presets: factoryBankNames(src).map(n => ({ name: n }))
    }));
  });
  addCZ5000Banks(banks, createBank);
  return { activeBankId: null, banks };
}

export function persistBankLibrary(bankLib) {
  if (!bankLib) return;
  saveBankLibrary(bankLib);
  if (bankLib.activeBankId) saveActiveBankId(bankLib.activeBankId);
}

export function resolveActiveBankId(bankLib, stored, savedActive) {
  const candidates = [savedActive, stored.activeBankId];
  const byId = candidates.find(id => id && findBank(bankLib, id));
  if (byId) return byId;
  const oldId = candidates.find(id => id && stored.banks.some(b => b.id === id));
  const oldBank = oldId ? stored.banks.find(b => b.id === oldId) : null;
  if (oldBank) {
    const bySource = oldBank.source && (bankLib.banks || []).find(b => b.source === oldBank.source);
    if (bySource) return bySource.id;
    const byName = (bankLib.banks || []).find(b => b.name === oldBank.name);
    if (byName) return byName.id;
  }
  return null;
}

export function initBankLibrary() {
  const stored = loadBankLibrary();
  const savedActive = loadActiveBankId();
  const defaults = buildDefaultLibrary();
  let bankLib;
  if (stored && Array.isArray(stored.banks) && stored.banks.length) {
    const userBanks = stored.banks.filter(b => !b.readOnly);
    bankLib = { ...stored, banks: [...defaults.banks, ...userBanks] };
    bankLib.activeBankId = resolveActiveBankId(bankLib, stored, savedActive) || defaults.banks[0].id;
  } else {
    bankLib = defaults;
  }
  if (!bankLib.activeBankId && bankLib.banks.length) bankLib.activeBankId = bankLib.banks[0].id;
  persistBankLibrary(bankLib);
  return bankLib;
}

export function activeBank(bankLib) {
  return findBank(bankLib, bankLib && bankLib.activeBankId);
}

export async function warmFactoryBankNames(bankLib, setBankPresets) {
  const targets = (bankLib.banks || []).filter(b => b.readOnly && b.source && b.source !== 'factory');
  let changed = false;
  for (const bank of targets) {
    if (occupiedCount(bank) > 0) continue;
    try {
      const res = await fetch(bank.source);
      if (!res.ok) continue;
      const bytes = new Uint8Array(await res.arrayBuffer());
      const { count, names } = await parseSyxFile(bytes);
      if (count > 0) {
        const pretty = humanizePatchNames(names.slice(0, count), 'Patch');
        bankLib = setBankPresets(bankLib, bank.id, pretty);
        changed = true;
      }
    } catch (err) {
      console.warn('Factory bank warm-up failed for', bank.name, err);
    }
  }
  return { bankLib, changed };
}
