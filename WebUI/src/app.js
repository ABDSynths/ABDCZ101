// WebUI/src/app.js — Fachada de arranque. Importa y ejecuta bootstrap();
// re-exporta la API pública que el resto de la app y los tests esperan.
// Toda la lógica vive en ./app/*.js (ver git HEAD para la lógica original).
import { bootstrap } from './app/bootstrap.js';
import {
  navbarApi, midiApi, compareManager as compareManagerRef,
  writeManager as writeManagerRef, normalLine2, lcdParamRawValues,
  toggleLiveSysExInspector, getLiveSysExInspector,
} from './app/bootstrap.js';
import { state } from './app/state.js';

export let currentThemeId = state.currentThemeId;
export let currentActiveSysExBuffer = state.currentActiveSysExBuffer;
export let liveSysExInspectorInstance = state.liveSysExInspectorInstance;
export let isSysExInspectorVisible = state.isSysExInspectorVisible;
export let __kbd = null;

window.openCzGlobalSettings = async () => {
  const { createCzSettingsController } = await import('./ui/czSettingsModal.js');
  const czSettingsController = createCzSettingsController({
    getMidiDevices: () => ({ isStandalone: true, inputs: [], outputs: [] }),
    onAudioConfigChange: () => {},
  });
  czSettingsController.open();
  return czSettingsController;
};
window.getCzGlobalSettings = () => null;
window.__kbd = __kbd;

await bootstrap();

export {
  state,
  navbarApi,
  midiApi,
  compareManagerRef as compareManager,
  writeManagerRef as writeManager,
  normalLine2,
  lcdParamRawValues,
  toggleLiveSysExInspector,
  getLiveSysExInspector,
};
