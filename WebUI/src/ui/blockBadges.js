// ─── Distintivo VIVO del cajón de bloques (parámetros tocados por bloque) ───
// createBlockBadge vive en parts/blockBadge-factory.js para mantener este
// archivo < 200 líneas. Las conversiones y el conteo se quedan aquí porque
// blockBadge-factory.js las importa de vuelta (import circular seguro).
import { PARAM_MAP, rawToNormalized, usesSkew } from '../contracts/registry.gen.js';
import { createBlockBadge } from './parts/blockBadge-factory.js';

const TOUCH_EPSILON = 1 / 8192;

const clamp01 = (value) => Math.min(1, Math.max(0, value));

export function rawValueOf(element) {
  if (!element) return Number.NaN;
  if (element.tagName === 'BUTTON') return element.classList.contains('active') ? 1 : 0;
  const value = Number.parseFloat(element.value);
  return Number.isFinite(value) ? value : Number.NaN;
}

export function normalizedValueOf(id, raw) {
  const spec = PARAM_MAP.get(id);
  if (!spec || !Number.isFinite(raw)) return Number.NaN;
  if (usesSkew(spec)) return clamp01(raw);
  return rawToNormalized(id, raw);
}

export function cellsOf(section) {
  if (!section) return [];
  const cells = [];
  for (const element of section.querySelectorAll('[id]')) {
    const spec = PARAM_MAP.get(element.id);
    if (!spec || spec.default === undefined) continue;
    const normalized = normalizedValueOf(element.id, rawValueOf(element));
    if (Number.isFinite(normalized)) cells.push({ id: element.id, normalized });
  }
  return cells;
}

export function factoryValueOf(id) {
  const spec = PARAM_MAP.get(id);
  if (!spec || spec.default === undefined) return Number.NaN;
  return rawToNormalized(id, spec.default);
}

export function countTouched(cells) {
  let touched = 0;
  for (const { id, normalized } of cells) {
    const factory = factoryValueOf(id);
    if (!Number.isFinite(factory)) continue;
    if (Math.abs(normalized - factory) > TOUCH_EPSILON) touched += 1;
  }
  return { touched, total: cells.length };
}

export function badgeText({ touched, total }) {
  return total === 0 ? '' : `${touched}/${total}`;
}

export { createBlockBadge };
