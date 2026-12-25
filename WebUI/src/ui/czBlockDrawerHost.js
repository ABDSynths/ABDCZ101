/**
 * ABDCZ101 — ui/czBlockDrawerHost.js
 * Adaptador fino sobre createBlockDrawer (UnitKit v2). Añade la pila LIFO de
 * secciones: abrir un bloque nuevo apila; cerrar vuelve al anterior en vez de
 * tirar el cajón entero, y solo el último cierre lo colapsa.
 */

import { createBlockDrawer } from '@abdsynths/shared/components/unit-kit';
import { CZ101_UNIT_ID } from './cz101UnitKit.js';
import { getCzBlockSpec } from './czBlockSpecs.js';
import { getLocale, t } from '../i18n/index.js';

export function createCzBlockDrawerHost({
  unitId = CZ101_UNIT_ID,
  side = 'right',
  bridge = null,
  getState = null,
  onClose = null,
  onParamChange = null,
} = {}) {
  const stack = [];
  const drawer = createBlockDrawer({
    id: 'cz-block-drawer',
    unitId,
    side,
    bridge,
    getLocale,
    t,
    getState,
    onParamChange,
    onClose: () => { stack.length = 0; onClose?.(); },
  });

  const reveal = (entry) => drawer.openBlock(getCzBlockSpec(entry.id), null, entry.instance);

  const openBlock = (sectionId, activeInstance = null) => {
    const spec = getCzBlockSpec(sectionId);
    if (!spec) return false;
    const top = stack[stack.length - 1];
    if (top && top.id === spec.id) top.instance = activeInstance;
    else stack.push({ id: spec.id, instance: activeInstance });
    reveal(stack[stack.length - 1]);
    return true;
  };

  const close = () => {
    if (!stack.length) return false;
    stack.pop();
    if (!stack.length) {
      drawer.close();
      return false;
    }
    reveal(stack[stack.length - 1]);
    return true;
  };

  return {
    openBlock,
    openSection: openBlock,
    close,
    isOpen: () => drawer.isOpen(),
    getCurrentBlock: () => drawer.getCurrentBlock(),
    getStack: () => stack.map((entry) => ({ ...entry })),
    getDrawer: () => drawer,
    sync: () => drawer.sync?.(),
    refresh: () => drawer.refresh?.(),
    setLocale: (locale) => drawer.setLocale?.(locale),
    destroy: () => { stack.length = 0; drawer.destroy(); },
  };
}

export default createCzBlockDrawerHost;
