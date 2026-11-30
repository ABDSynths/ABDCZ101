// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getUnitOverride } from '@abdsynths/shared/components/unit-kit';
import {
  CZ101_THEME_PAIR,
  CZ101_UNIT_ID,
  UnitBindingScope,
  mountCz101UnitControl,
} from '../src/ui/cz101UnitKit.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('ABDCZ101 UnitKit integration', () => {
  it('registers cz101_standalone override with vector skin and cz101 dark/light theme pair', () => {
    const ov = getUnitOverride(CZ101_UNIT_ID);
    expect(CZ101_UNIT_ID).toBe('cz101_standalone');
    expect(ov?.skin).toBe('vector');
    expect(CZ101_THEME_PAIR).toEqual({ dark: 'cz101', light: 'cz101-light' });
  });

  it('mounts a UnitKit control bound to UnitBindingScope and forwards changes', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const scope = new UnitBindingScope();
    const sendParameter = vi.fn();

    const mounted = mountCz101UnitControl(
      host,
      scope,
      sendParameter,
      { id: 'dco1_level', kind: 'knob', label: 'DCO1 LVL', min: 0, max: 99, intStep: true, defaultValue: 50 },
    );

    expect(mounted.cell.dataset.paramId).toBe('dco1_level');
    expect(mounted.valEl?.textContent).toBe('50');

    scope.setParamVisual('dco1_level', 88);
    expect(mounted.valEl?.textContent).toBe('88');

    const toggleMounted = mountCz101UnitControl(
      host,
      scope,
      sendParameter,
      { id: 'chorus_on', kind: 'toggle', label: 'CHORUS', defaultValue: 0 },
    );
    toggleMounted.cell.querySelector('button')?.click();
    expect(sendParameter).toHaveBeenCalledWith('chorus_on', 1);

    scope.destroy();
  });
});
