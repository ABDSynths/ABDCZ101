// WebUI/src/ui/parts/bankManager-render.js — Render del Bank Manager (parte de bankManager.js).
import { BANK_SLOTS as BANK_SLOTS_CONST, describeModel } from '../../contracts/bankLibrary.js';

export function createRenderFunctions(deps, state) {
  const {
    bankManagerModal, bankSlotList, btnBankClose, bankContextMenu,
    bankSelect, bankModelFilter, bankModelBadge, bankSearchInput,
    bankSearchClear, bankChipList, bankMgrStatus
  } = state;

  const updateBankModelBadge = () => {
    const b = state.activeBank();
    if (bankModelBadge) {
      bankModelBadge.textContent = b ? describeModel(b.model) : '';
      bankModelBadge.title = b && b.readOnly ? 'Read-only factory bank' : 'User bank';
    }
  };

  const renderBankSelect = () => {
    if (!bankSelect) return;
    bankSelect.innerHTML = '';
    const bankModelFilterValue = state.bankModelFilterValue;
    const model = bankModelFilterValue;
    const bankLib = state.bankLib;
    (bankLib.banks || [])
      .filter(b => !model || b.model === model)
      .forEach(b => {
        const opt = new Option(`${b.readOnly ? '[RO] ' : ''}${b.name} (${describeModel(b.model)})`, b.id);
        if (b.id === bankLib.activeBankId) opt.selected = true;
        bankSelect.appendChild(opt);
      });
  };

  const applyBankModelFilter = () => {
    if (!bankSelect) return;
    renderBankSelect();
    const bankModelFilterValue = state.bankModelFilterValue;
    const activateBank = state.activateBank;
    const bankLib = state.bankLib;
    const active = state.activeBank();
    if (bankModelFilterValue && active && active.model !== bankModelFilterValue) {
      const firstMatch = (bankLib.banks || []).find(b => b.model === bankModelFilterValue);
      if (firstMatch) {
        activateBank(firstMatch.id);
        return;
      }
    }
    state.refreshBankSlotList();
    updateBankModelBadge();
    state.syncHeaderPresetNames();
  };

  const renderBankStatus = () => {
    if (!bankMgrStatus) return;
    const b = state.activeBank();
    if (!b) { bankMgrStatus.textContent = ''; return; }
    bankMgrStatus.textContent =
      `${state.occupiedCount(b)}/64 occupied · ${b.readOnly ? 'factory' : 'user'} bank` +
      (state.bankModelFilterValue ? ` · model: ${describeModel(state.bankModelFilterValue)}` : '') +
      (state.bankSearchTerm ? ` · filtered` : '');
  };

  const refreshBankSlotList = () => {
    if (!bankSlotList) return;
    bankSlotList.innerHTML = '';
    const b = state.activeBank();
    if (!b) return;
    const visible = state.searchBankInLibrary(b, state.bankSearchTerm);
    const activeSlot = parseInt(state.selectPresetSlot.value);
    visible.forEach(i => {
      const p = b.presets[i] || { name: `Slot ${i + 1}` };
      const row = document.createElement('div');
      row.className = 'bank-slot-row';
      if (i === activeSlot) row.classList.add('selected');
      if ((p.name || '').startsWith('Init')) row.classList.add('empty');
      const num = document.createElement('span');
      num.className = 'bank-slot-num';
      num.textContent = String(i + 1).padStart(2, '0');
      const name = document.createElement('span');
      name.className = 'bank-slot-name';
      name.textContent = p.name || `Slot ${i + 1}`;
      row.appendChild(num);
      row.appendChild(name);
      row.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        state.bankMenuRow = i;
        state.showBankContextMenu(ev.clientX, ev.clientY);
      });
      row.addEventListener('click', () => {
        state.loadPresetSlot(i);
        state.refreshBankSlotList();
        state.syncHeaderPresetNames();
      });
      row.addEventListener('dblclick', () => {
        state.loadPresetSlot(i);
        state.syncHeaderPresetNames();
        if (bankManagerModal) bankManagerModal.hidden = true;
      });
      bankSlotList.appendChild(row);
    });
    renderBankStatus();
  };

  const renderBankChips = () => {
    if (!bankChipList) return;
    bankChipList.innerHTML = '';
    const model = state.bankModelFilterValue;
    const activateBank = state.activateBank;
    const bankLib = state.bankLib;
    (bankLib.banks || [])
      .filter(b => !model || b.model === model)
      .forEach(b => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'bank-chip';
        if (b.id === bankLib.activeBankId) chip.classList.add('active');
        const modelTag = document.createElement('span');
        modelTag.className = `bank-chip-model bank-chip-model-${b.model === 'user' ? 'user' : 'factory'}`;
        modelTag.textContent = describeModel(b.model);
        const name = document.createElement('span');
        name.className = 'bank-chip-name';
        name.textContent = b.name;
        const occ = document.createElement('span');
        const n = state.occupiedCount(b);
        occ.className = `bank-chip-occ ${n > 0 ? 'occ-ok' : 'occ-empty'}`;
        occ.textContent = `${n}/${BANK_SLOTS_CONST}`;
        chip.appendChild(modelTag);
        chip.appendChild(name);
        chip.appendChild(occ);
        chip.addEventListener('click', () => {
          if (b.id !== bankLib.activeBankId) activateBank(b.id);
        });
        bankChipList.appendChild(chip);
      });
  };

  const renderBankManager = () => {
    renderBankSelect();
    renderBankChips();
    updateBankModelBadge();
    refreshBankSlotList();
    state.syncHeaderPresetNames();
  };

  const syncHeaderPresetNames = () => {
    const b = state.activeBank();
    if (!b || !state.selectPresetSlot) return;
    for (let i = 0; i < state.selectPresetSlot.options.length; i++) {
      const p = b.presets[i];
      const name = p ? (p.name || `Slot ${i + 1}`) : `Slot ${i + 1}`;
      state.selectPresetSlot.options[i].text = `Slot ${i + 1}: ${name}`;
    }
  };

  return {
    updateBankModelBadge,
    renderBankSelect,
    applyBankModelFilter,
    renderBankStatus,
    refreshBankSlotList,
    renderBankChips,
    renderBankManager,
    syncHeaderPresetNames
  };
}
