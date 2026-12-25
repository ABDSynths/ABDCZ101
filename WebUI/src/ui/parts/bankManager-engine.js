// WebUI/src/ui/parts/bankManager-engine.js — Motor del Bank Manager (parte de bankManager.js).
// Carga de bancos en el engine, activación y sincronización de nombres (onBankLoaded).
import { PARAMETER_REGISTRY } from '../../contracts/registry.gen.js';

export function createEngineFunctions(deps, state) {
  const { getAudioEngine, flashLcd } = deps;

  const audioEngine = () => getAudioEngine();

  const loadBankIntoEngine = (bank) => {
    if (!audioEngine() || !bank) return false;
    if (bank.source === 'factory') {
      audioEngine().loadFactoryBank(PARAMETER_REGISTRY.parameters.map(p => p.id));
      return true;
    }
    if (bank.snapshot) {
      audioEngine().loadBank(bank.snapshot, PARAMETER_REGISTRY.parameters.map(p => p.id));
      return true;
    }
    if (bank.source) {
      fetch(bank.source)
        .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
        .then(buf => {
          if (audioEngine()) audioEngine().loadSysEx(new Uint8Array(buf), PARAMETER_REGISTRY.parameters.map(p => p.id));
        })
        .catch(err => {
          console.error('Failed to load factory bank:', err);
          state.lcdLine1.innerText = 'BANK LOAD FAILED';
        });
      return true;
    }
    audioEngine().loadFactoryBank(PARAMETER_REGISTRY.parameters.map(p => p.id));
    return true;
  };

  const activateBank = (id) => {
    if (!state.findBank(state.bankLib, id)) return;
    state.bankLib = state.setActiveBankId(state.bankLib, id);
    state.persistBankLibrary(state.bankLib);
    state.renderBankManager();
    state.loadBankIntoEngine(state.activeBank());
  };

  const syncBankNamesToLibrary = (names) => {
    if (!state.bankLib || !state.bankLib.activeBankId) return;
    const b = state.getActiveBank(state.bankLib);
    if (!b) return;

    if (state.pendingSyxImport) {
      const model = state.detectBankModel(names.filter(n => !n.startsWith('Init')).length || 1, 'user');
      const bank = state.createBank({ name: state.pendingSyxImport.name, model, readOnly: false });
      bank.snapshot = null;
      state.bankLib = state.addBank(state.bankLib, bank);
      state.bankLib = state.setBankPresets(state.bankLib, bank.id, names);
      state.bankLib = state.setActiveBankId(state.bankLib, bank.id);
      state.pendingSyxImport = null;
      if (audioEngine() && typeof audioEngine().captureBankJson === 'function') {
        audioEngine().captureBankJson((jsonStr) => {
          state.bankLib = state.setBankSnapshot(state.bankLib, bank.id, jsonStr);
          state.persistBankLibrary(state.bankLib);
        });
      }
    } else if (b.readOnly && state.occupiedCount(b) > 0) {
      state.renderBankManager();
      return;
    } else {
      state.bankLib = state.setBankPresets(state.bankLib, b.id, names);
      if (!b.readOnly && audioEngine() && typeof audioEngine().captureBankJson === 'function') {
        audioEngine().captureBankJson((jsonStr) => {
          state.bankLib = state.setBankSnapshot(state.bankLib, b.id, jsonStr);
          state.persistBankLibrary(state.bankLib);
        });
      }
    }
    state.persistBankLibrary(state.bankLib);
    state.renderBankManager();
  };

  return {
    audioEngine,
    loadBankIntoEngine,
    activateBank,
    syncBankNamesToLibrary
  };
}
