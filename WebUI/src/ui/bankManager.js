// Enhanced Bank Manager (ABDEEP-style multi-bank library) — fachada < 190 L.
// Coordinador: instancia y cablea las partes (library / render / engine / crud / ctxmenu).
// Mantiene 100% de la API pública de createBankManager (ver git HEAD).
import { PARAMETER_REGISTRY, PARAM_MAP } from '../contracts/registry.gen.js';
import {
  BANK_MODELS, BANK_SLOTS as BANK_SLOTS_CONST, createBank, findBank,
  getActiveBank, setActiveBankId, addBank, removeBank, renameBank,
  setBankPresets, setBankSnapshot, searchBank as searchBankInLibrary,
  occupiedCount, suggestBankName, describeModel
} from '../contracts/bankLibrary.js';
import {
  buildBankMenu, clampMoveToPosition
} from '../contracts/bankManager.js';
import {
  FACTORY_BANK_IDS, buildDefaultLibrary, persistBankLibrary, resolveActiveBankId,
  initBankLibrary, activeBank, warmFactoryBankNames
} from './parts/bankManager-library.js';
import { createRenderFunctions } from './parts/bankManager-render.js';
import { createEngineFunctions } from './parts/bankManager-engine.js';
import { createCrudFunctions } from './parts/bankManager-crud.js';
import { createCtxMenuFunctions } from './parts/bankManager-ctxmenu.js';

export function createBankManager(deps) {
  const getEngine = deps.getAudioEngine;
  const flashLcd = (...args) => deps.getFlashLcd()(...args);
  const openNameEditor = (...args) => deps.getOpenNameEditor()(...args);
  const selectPresetSlot = deps.selectPresetSlot;
  const lcdLine1 = deps.lcdLine1;
  const lcdLine2 = deps.lcdLine2;
  const loadPresetSlot = deps.loadPresetSlot;

  // ─── DOM refs + estado mutable compartido ───
  const bankManagerModal = document.getElementById('bank-manager-modal');
  const bankSlotList = document.getElementById('bank-slot-list');
  const btnBankClose = document.getElementById('btn-bank-close');
  const bankContextMenu = document.getElementById('bank-context-menu');
  const bankSelect = document.getElementById('bank-select');
  const bankModelFilter = document.getElementById('bank-model-filter');
  const bankModelBadge = document.getElementById('bank-model-badge');
  const bankSearchInput = document.getElementById('bank-search-input');
  const bankSearchClear = document.getElementById('bank-search-clear');
  const bankChipList = document.getElementById('bank-chip-list');
  const bankMgrStatus = document.getElementById('bank-mgr-status');
  const btnBankNew = document.getElementById('btn-bank-new');
  const btnBankRename = document.getElementById('btn-bank-rename');
  const btnBankDelete = document.getElementById('btn-bank-delete');
  const btnBankImport = document.getElementById('btn-bank-import');
  const inputBankImport = document.getElementById('input-bank-import');
  const btnBankExport = document.getElementById('btn-bank-export');

  const state = {
    bankLib: null, pendingSyxImport: null, bankMenuRow: 0,
    bankSearchTerm: '', bankModelFilterValue: '',
    bankManagerModal, bankSlotList, btnBankClose, bankContextMenu,
    bankSelect, bankModelFilter, bankModelBadge, bankSearchInput,
    bankSearchClear, bankChipList, bankMgrStatus,
    btnBankNew, btnBankRename, btnBankDelete, btnBankImport,
    inputBankImport, btnBankExport,
    selectPresetSlot, lcdLine1, lcdLine2,
    audioEngine: getEngine, flashLcd, openNameEditor, loadPresetSlot,
    BANK_SLOTS_CONST, PARAMETER_REGISTRY,
    createBank, findBank, getActiveBank, setActiveBankId, addBank,
    removeBank, renameBank, setBankPresets, setBankSnapshot,
    searchBankInLibrary, occupiedCount, suggestBankName, describeModel,
    buildBankMenu, clampMoveToPosition,
    buildDefaultLibrary, persistBankLibrary, resolveActiveBankId,
    activeBank: () => activeBank(state.bankLib)
  };

  // ─── Biblioteca ───
  state.bankLib = initBankLibrary();
  // (warmFactoryBankNames desactivado para evitar 404 en arranque)

  // ─── Render ───
  const render = createRenderFunctions(deps, state);
  Object.assign(state, {
    updateBankModelBadge: render.updateBankModelBadge,
    renderBankSelect: render.renderBankSelect,
    applyBankModelFilter: render.applyBankModelFilter,
    renderBankStatus: render.renderBankStatus,
    refreshBankSlotList: render.refreshBankSlotList,
    renderBankChips: render.renderBankChips,
    renderBankManager: render.renderBankManager,
    syncHeaderPresetNames: render.syncHeaderPresetNames
  });

  // ─── Motor ───
  const engine = createEngineFunctions(deps, state);
  Object.assign(state, {
    loadBankIntoEngine: engine.loadBankIntoEngine,
    activateBank: engine.activateBank,
    syncBankNamesToLibrary: engine.syncBankNamesToLibrary
  });

  // ─── CRUD + menú contextual ───
  createCrudFunctions(deps, state);
  createCtxMenuFunctions(deps, state);

  // ─── Filtro de modelo ───
  if (bankModelFilter) {
    Object.keys(BANK_MODELS).forEach(key => {
      bankModelFilter.appendChild(new Option(describeModel(key), key));
    });
    bankModelFilter.addEventListener('change', (e) => {
      state.bankModelFilterValue = e.target.value;
      state.applyBankModelFilter();
    });
  }

  // Nombres del banco activo en el header al arrancar
  state.syncHeaderPresetNames();

  return {
    getBankLib: () => state.bankLib,
    activeBank: () => state.activeBank(),
    activateBank: (id) => state.activateBank(id),
    loadBankIntoEngine: (bank) => state.loadBankIntoEngine(bank),
    syncBankNamesToLibrary: (names) => state.syncBankNamesToLibrary(names),
    renderBankManager: state.renderBankManager,
    getBankManagerModal: () => bankManagerModal
  };
}
