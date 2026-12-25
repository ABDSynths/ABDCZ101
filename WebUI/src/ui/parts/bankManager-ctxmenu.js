// WebUI/src/ui/parts/bankManager-ctxmenu.js — Menú contextual, select, búsqueda y listeners del Bank Manager (parte de bankManager.js).
export function createCtxMenuFunctions(deps, state) {
  const { bankContextMenu, flashLcd, openNameEditor } = state;

  if (state.bankSelect) {
    state.bankSelect.addEventListener('change', (e) => {
      if (e.target.value) state.activateBank(e.target.value);
    });
  }

  if (state.bankSearchInput) {
    state.bankSearchInput.addEventListener('input', (e) => {
      state.bankSearchTerm = e.target.value;
      state.refreshBankSlotList();
    });
  }

  if (state.bankSearchClear) {
    state.bankSearchClear.addEventListener('click', () => {
      state.bankSearchTerm = '';
      if (state.bankSearchInput) state.bankSearchInput.value = '';
      state.refreshBankSlotList();
    });
  }

  const closeBankContextMenu = () => {
    if (bankContextMenu) bankContextMenu.hidden = true;
  };

  const showBankContextMenu = (x, y) => {
    if (!bankContextMenu) return;
    const count = state.BANK_SLOTS_CONST;
    const items = state.buildBankMenu(state.bankMenuRow, count);
    bankContextMenu.innerHTML = '';
    items.forEach(item => {
      if (item.separator) {
        const sep = document.createElement('div');
        sep.className = 'bank-context-separator';
        bankContextMenu.appendChild(sep);
        return;
      }
      const el = document.createElement('div');
      el.className = 'bank-context-item' + (item.disabled ? ' disabled' : '');
      el.textContent = item.label;
      el.addEventListener('click', () => {
        closeBankContextMenu();
        state.handleBankMenuAction(item.id);
      });
      bankContextMenu.appendChild(el);
    });
    bankContextMenu.hidden = false;
    const rect = bankContextMenu.getBoundingClientRect();
    bankContextMenu.style.left = Math.min(x, window.innerWidth - rect.width - 8) + 'px';
    bankContextMenu.style.top = Math.min(y, window.innerHeight - rect.height - 8) + 'px';
  };

  const handleBankMenuAction = (actionId) => {
    const row = state.bankMenuRow;
    const count = state.BANK_SLOTS_CONST;
    const b = state.activeBank();
    const preset = b && b.presets[row] ? b.presets[row] : { name: `Slot ${row + 1}` };
    if (actionId === 1) {
      if (row > 0 && state.audioEngine) state.audioEngine().movePreset(row, row - 1);
    } else if (actionId === 2) {
      if (row < count - 1 && state.audioEngine) state.audioEngine().movePreset(row, row + 1);
    } else if (actionId === 4) {
      openNameEditor({
        title: 'MOVE PRESET',
        value: String(row + 1),
        onSave: (target) => {
          const newPos = state.clampMoveToPosition(target, count);
          if (newPos !== null && state.audioEngine) state.audioEngine().movePreset(row, newPos);
        }
      });
    } else if (actionId === 5) {
      openNameEditor({
        title: 'RENAME PRESET',
        value: preset.name,
        onSave: (newName) => {
          if (newName.trim() && state.audioEngine()) {
            state.audioEngine().renamePreset(row, newName.trim());
          }
        }
      });
    } else if (actionId === 3) {
      if (state.audioEngine()) state.audioEngine().deletePreset(row);
    }
  };

  if (state.btnBankClose) {
    state.btnBankClose.addEventListener('click', () => { bankContextMenu.hidden = true; });
  }

  document.addEventListener('click', (ev) => {
    if (bankContextMenu && !bankContextMenu.hidden && !bankContextMenu.contains(ev.target)) {
      closeBankContextMenu();
    }
  });

  document.addEventListener('contextmenu', (ev) => {
    const inBankList = ev.target && ev.target.closest && ev.target.closest('#bank-slot-list');
    if (bankContextMenu && !bankContextMenu.hidden && !bankContextMenu.contains(ev.target) && !inBankList) {
      closeBankContextMenu();
    }
  });

  return { closeBankContextMenu, showBankContextMenu, handleBankMenuAction };
}
