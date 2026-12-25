// Name Editor modal (native NameEditorOverlay parity) — WebFrame createModalDialog.
import { createModalDialog } from '@abdsynths/shared/components';

export function createNameEditor() {
  document.getElementById('name-editor-modal')?.remove();

  let nameEditorOnSave = null;
  const shell = createModalDialog({
    id: 'name-editor-modal',
    badge: 'PRESET',
    title: 'RENAME PRESET',
    subtitle: 'Max 10 chars · CZ LCD',
    className: 'cz101-name-editor-dialog',
    width: 'min(360px, 92vw)',
    modal: true,
    backdropClose: true,
    closeOnEsc: true,
    closeLabel: 'Cancel (Esc)',
    onClose: () => { nameEditorOnSave = null; },
  });

  shell.body.innerHTML = `
    <div class="name-editor-box" style="display:flex;flex-direction:column;gap:10px;">
      <input type="text" id="name-editor-input" maxlength="10" autocomplete="off" spellcheck="false" style="width:100%;padding:6px 10px;border-radius:4px;border:1px solid var(--color-panel-border);background:var(--color-panel-surface);color:var(--color-text-main);font-family:var(--font-mono);font-size:13px;">
      <div class="name-editor-actions" style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" id="btn-name-editor-cancel" class="btn-glow">CANCEL</button>
        <button type="button" id="btn-name-editor-save" class="btn-glow">SAVE</button>
      </div>
    </div>`;

  const nameEditorInput = shell.body.querySelector('#name-editor-input');
  const btnNameEditorSave = shell.body.querySelector('#btn-name-editor-save');
  const btnNameEditorCancel = shell.body.querySelector('#btn-name-editor-cancel');

  const closeNameEditor = () => shell.close();

  const openNameEditor = ({ title = 'RENAME PRESET', value = '', onSave = null }) => {
    shell.setTitle(title);
    if (nameEditorInput) nameEditorInput.value = value;
    nameEditorOnSave = onSave;
    shell.open();
    nameEditorInput?.focus();
    nameEditorInput?.select();
  };

  btnNameEditorSave?.addEventListener('click', () => {
    const cb = nameEditorOnSave;
    const val = nameEditorInput?.value ?? '';
    closeNameEditor();
    if (cb) cb(val);
  });

  btnNameEditorCancel?.addEventListener('click', closeNameEditor);

  nameEditorInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); btnNameEditorSave?.click(); }
  });

  return { openNameEditor, closeNameEditor };
}
