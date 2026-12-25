// WebUI/src/ui/parts/bankManager-crud.js — CRUD del Bank Manager (parte de bankManager.js).
// Handlers de botones Nuevo / Renombrar / Borrar / Importar / Exportar.
import { detectBankModel } from '../../contracts/bankLibrary.js';

export function createCrudFunctions(deps, state) {
  const {
    btnBankNew, btnBankRename, btnBankDelete, btnBankImport, inputBankImport,
    btnBankExport, bankManagerModal, flashLcd, openNameEditor
  } = state;

  const downloadBankJson = (jsonStr, name) => {
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(name || 'cz101_bank').replace(/[^a-zA-Z0-9 _-]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (btnBankNew) {
    btnBankNew.addEventListener('click', () => {
      const name = state.suggestBankName(state.bankLib);
      const bank = state.createBank({ name, model: 'user', readOnly: false });
      state.bankLib = state.addBank(state.bankLib, bank);
      state.persistBankLibrary(state.bankLib);
      state.activateBank(bank.id);
      openNameEditor({
        title: 'RENAME BANK',
        value: name,
        onSave: (newName) => {
          if (newName.trim()) {
            state.bankLib = state.renameBank(state.bankLib, bank.id, newName.trim());
            state.persistBankLibrary(state.bankLib);
            state.renderBankManager();
          }
        }
      });
    });
  }

  if (btnBankRename) {
    btnBankRename.addEventListener('click', () => {
      const b = state.activeBank();
      if (!b) return;
      if (b.readOnly) { flashLcd('READ ONLY', 'FACTORY BANK'); return; }
      openNameEditor({
        title: 'RENAME BANK',
        value: b.name,
        onSave: (newName) => {
          if (newName.trim()) {
            state.bankLib = state.renameBank(state.bankLib, b.id, newName.trim());
            state.persistBankLibrary(state.bankLib);
            state.renderBankManager();
          }
        }
      });
    });
  }

  if (btnBankDelete) {
    btnBankDelete.addEventListener('click', () => {
      const b = state.activeBank();
      if (!b) return;
      if (b.readOnly) { flashLcd('READ ONLY', 'FACTORY BANK'); return; }
      if (window.confirm(`Delete bank "${b.name}"?`)) {
        state.bankLib = state.removeBank(state.bankLib, b.id);
        state.persistBankLibrary(state.bankLib);
        state.renderBankManager();
        state.loadBankIntoEngine(state.activeBank());
      }
    });
  }

  if (btnBankImport) {
    btnBankImport.addEventListener('click', () => inputBankImport && inputBankImport.click());
  }

  if (inputBankImport) {
    inputBankImport.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const isSyx = /\.(syx|sysex)$/i.test(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (isSyx) {
          if (!state.audioEngine()) { flashLcd('INIT AUDIO', 'FIRST'); return; }
          state.pendingSyxImport = { name: file.name.replace(/\.(syx|sysex)$/i, '') };
          state.lcdLine1.innerText = 'PARSING SYSEX...';
          state.lcdLine2.innerText = file.name;
          state.audioEngine().loadSysEx(new Uint8Array(event.target.result), state.PARAMETER_REGISTRY.parameters.map(p => p.id));
        } else {
          const jsonStr = event.target.result;
          let parsed;
          try { parsed = JSON.parse(jsonStr); } catch (err) { flashLcd('BAD JSON', 'INVALID BANK'); return; }
          const presets = Array.isArray(parsed) ? parsed : (parsed && parsed.presets) || [];
          const bank = state.createBank({
            name: file.name.replace(/\.json$/i, '') || 'Imported Bank',
            model: detectBankModel(presets.length),
            readOnly: false,
            presets: presets.map(p => ({ name: (p && p.name) || 'Init' }))
          });
          bank.snapshot = jsonStr;
          state.bankLib = state.addBank(state.bankLib, bank);
          state.persistBankLibrary(state.bankLib);
          state.activateBank(bank.id);
        }
      };
      reader[isSyx ? 'readAsArrayBuffer' : 'readAsText'](file);
      e.target.value = '';
    });
  }

  if (btnBankExport) {
    btnBankExport.addEventListener('click', () => {
      const b = state.activeBank();
      if (!b) return;
      if (!state.audioEngine()) { flashLcd('INIT AUDIO', 'FIRST'); return; }
      state.audioEngine().captureBankJson((jsonStr) => {
        state.bankLib = state.setBankSnapshot(state.bankLib, b.id, jsonStr);
        state.persistBankLibrary(state.bankLib);
        downloadBankJson(jsonStr, b.name);
        flashLcd('BANK EXPORTED', b.name);
      });
    });
  }

  return { downloadBankJson };
}
