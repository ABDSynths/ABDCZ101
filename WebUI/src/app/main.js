// WebUI/src/app/main.js — Eventos de UI y arrastre (extraído de app.js).
import { audioEngine } from './state.js';
import { PARAMETER_REGISTRY } from '../contracts/registry.gen.js';
import { selectPresetSlot, btnInit, lcdLine1, lcdLine2 } from './refs.js';
import { loadPresetSlot, saveActivePresetSlot } from './presets.js';
import { toggleLiveSysExInspector } from './midi.js';

export const inputSysex = document.getElementById('input-sysex');
export const inputBankFile = document.getElementById('input-bank-file');

export function initInputSysex() {
  inputSysex.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const arrayBuffer = event.target.result;
      const bytes = new Uint8Array(arrayBuffer);
      lcdLine1.innerText = "PARSING SYSEX...";
      lcdLine2.innerText = file.name;
      if (audioEngine) {
        audioEngine.loadSysEx(bytes, PARAMETER_REGISTRY.parameters.map(p => p.id));
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

export function initInputBankFile() {
  inputBankFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const jsonStr = event.target.result;
      lcdLine1.innerText = "IMPORTING BANK...";
      lcdLine2.innerText = file.name;
      if (audioEngine) {
        audioEngine.loadBank(jsonStr, PARAMETER_REGISTRY.parameters.map(p => p.id));
      }
    };
    reader.readAsText(file);
  });
}

export function initPresetSlotBindings() {
  selectPresetSlot.addEventListener('change', (e) => {
    loadPresetSlot(parseInt(e.target.value));
  });

  const btnPresetPrev = document.getElementById('btn-preset-prev');
  const btnPresetNext = document.getElementById('btn-preset-next');

  btnPresetPrev.addEventListener('click', () => {
    const current = parseInt(selectPresetSlot.value);
    if (current > 0) loadPresetSlot(current - 1);
  });

  btnPresetNext.addEventListener('click', () => {
    const current = parseInt(selectPresetSlot.value);
    if (current < selectPresetSlot.options.length - 1) loadPresetSlot(current + 1);
  });
}

export function initDragAndDrop() {
  const DROP_EXT_RE = /\.(syx|sysex|json)$/i;

  window.addEventListener('dragover', (e) => {
    const hasFiles = Array.from(e.dataTransfer?.types || []).includes('Files');
    if (!hasFiles) return;
    e.preventDefault();
    document.body.classList.add('drag-over');
  });

  window.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget) document.body.classList.remove('drag-over');
  });

  window.addEventListener('drop', (e) => {
    document.body.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer?.files || []);
    const file = files.find(f => DROP_EXT_RE.test(f.name));
    if (!file) return;
    e.preventDefault();

    if (/\.(syx|sysex)$/i.test(file.name)) {
      if (!audioEngine) { if (window.navbarApi) window.navbarApi.flashLcd('INIT AUDIO', 'FIRST'); return; }
      const reader = new FileReader();
      reader.onload = (event) => {
        window.pendingSyxImport = { name: file.name.replace(/\.(syx|sysex)$/i, '') };
        lcdLine1.innerText = 'PARSING SYSEX...';
        lcdLine2.innerText = file.name;
        audioEngine.loadSysEx(new Uint8Array(event.target.result), PARAMETER_REGISTRY.parameters.map(p => p.id));
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        lcdLine1.innerText = 'IMPORTING BANK...';
        lcdLine2.innerText = file.name;
        if (audioEngine) {
          audioEngine.loadBank(event.target.result, PARAMETER_REGISTRY.parameters.map(p => p.id));
        }
      };
      reader.readAsText(file);
    }
  });
}
