import { countTouched, cellsOf, badgeText } from '../blockBadges.js';

// Fábrica del distintivo vivo del cajón de bloques (createBlockBadge + describe).
// Extraída de blockBadges.js para mantener ese archivo < 200 líneas.
export function createBlockBadge({ badge, body, getSectionId, isOpen = () => true }) {
  if (!badge) return { refresh: () => {}, clear: () => {}, destroy: () => {} };

  /** Repinta el distintivo con la sección abierta. Sin sección, lo vacía. */
  function refresh() {
    const sectionId = getSectionId();

    if (!sectionId) {
      clear();
      return;
    }

    const section = body?.querySelector(`.drawer-section[data-drawer-section="${sectionId}"]`);
    const counts = countTouched(cellsOf(section));

    badge.textContent = badgeText(counts);
    badge.title = describe(counts);
    badge.setAttribute('aria-label', describe(counts));
  }

  /** Vacía el distintivo: el cajón cerrado no dice nada de ninguna sección. */
  function clear() {
    badge.textContent = '';
    badge.removeAttribute('title');
    badge.removeAttribute('aria-label');
  }

  const onChange = () => {
    if (isOpen()) refresh();
  };

  body?.addEventListener('input', onChange);
  body?.addEventListener('change', onChange);

  return {
    refresh,
    clear,
    destroy() {
      body?.removeEventListener('input', onChange);
      body?.removeEventListener('change', onChange);
    },
  };
}

/** La frase que va en el title y en la etiqueta accesible. */
function describe({ touched, total }) {
  return `${touched} de ${total} parámetros tocados de fábrica`;
}
