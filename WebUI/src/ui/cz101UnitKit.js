/**
 * ABDCZ101 — ui/cz101UnitKit.js
 * Canonical UnitKit integration & theme pair registration for CZ-101 Standalone/Plugin.
 */

import {
  UnitBindingScope,
  createKitCard,
  mountKitSpecCell,
  registerUnitOverride,
} from '@abdsynths/shared/components/unit-kit';

export const CZ101_UNIT_ID = 'cz101_standalone';
export const CZ101_THEME_PAIR = Object.freeze({ dark: 'cz101', light: 'cz101-light' });

registerUnitOverride(CZ101_UNIT_ID, {
  skin: 'vector',
  showKnobValue: true,
  knobSizes: { xs: 28, sm: 34, md: 38, lg: 48 },
});

export function createCz101Bridge(sendParameter) {
  return {
    setParam(key, val) {
      if (typeof sendParameter === 'function') sendParameter(key, val);
    },
    beginGesture() {},
    endGesture() {},
  };
}

export function mountCz101UnitControl(host, scope, sendParameter, spec, options = {}) {
  return mountKitSpecCell(
    host,
    scope,
    createCz101Bridge(sendParameter),
    spec,
    { unitId: CZ101_UNIT_ID, ...options },
  );
}

export { createKitCard, UnitBindingScope };
