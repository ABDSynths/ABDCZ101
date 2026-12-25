// MIDI Learn + enrutado de mensajes MIDI (extraído de midiSystem.js).
// createMidiLearnRouter devuelve routeMidi y setupMidiLearnUI con todo el
// acoplamiento resuelto mediante parámetros, sin depender del cierre de
// createMidiSystem.
import { createMidiLearnStore } from '../../contracts/midiLearn.js';

export function createMidiLearnRouter({
  midiLearn,
  sendParameter,
  applyParameterToUI,
  lcdLine1,
  lcdLine2,
  PARAM_MAP,
  triggerActivity,
  getAudioEngine,
}) {
  // --- MIDI Learn store ---
  const learn = createMidiLearnStore({ persist: true });

  // --- routeMidi ---
  function routeMidi(data) {
    if (!data || !data.length) return false;
    triggerActivity();

    const cc = (data[0] & 0xf0) === 0xb0 ? data[1] : -1;

    const result = learn.handleMidiMessage(data, (paramId, normValue) => {
      sendParameter(paramId, normValue);
      applyParameterToUI(paramId, normValue);
      const spec = PARAM_MAP.get(paramId);
      if (lcdLine1 && lcdLine2) {
        lcdLine1.innerText = (spec ? spec.name : paramId).toUpperCase();
        lcdLine2.innerText = `CC ${cc} = ${Math.round(normValue * 127)}`;
      }
      updateMidiLearnBadge();
    });

    if (result.consumed) {
      if (result.learned) {
        const spec = PARAM_MAP.get(result.learned.paramId);
        if (lcdLine1 && lcdLine2) {
          lcdLine1.innerText = 'MIDI LEARNED';
          lcdLine2.innerText = `CC ${result.learned.cc} -> ${(spec ? spec.name : result.learned.paramId).toUpperCase()}`;
        }
        updateMidiLearnBadge();
      }
      return true;
    }

    const engine = getAudioEngine();
    if (engine) engine.sendMidiMessage(data);
    return false;
  }

  // --- updateMidiLearnBadge ---
  function updateMidiLearnBadge() {
    const badge = document.getElementById('midi-learn-badge');
    if (!badge) return;
    const mappings = learn.getMappings();
    const learning = learn.isLearning;
    const spec = learning ? PARAM_MAP.get(learn.pendingParamId) : null;
    badge.style.display = (learning || mappings.length > 0) ? '' : 'none';
    badge.textContent = learning
      ? `LEARN: MOVE CC FOR ${(spec ? spec.name : 'PARAM').toUpperCase()}`
      : `MIDI CC MAPS: ${mappings.length}`;
    badge.classList.toggle('learning', learning);
  }

  // --- showMidiLearnMenu ---
  let midiLearnMenu = null;

  function hideMidiLearnMenu() {
    if (midiLearnMenu) midiLearnMenu.remove();
    midiLearnMenu = null;
  }

  function showMidiLearnMenu(paramId, x, y) {
    hideMidiLearnMenu();
    const spec = PARAM_MAP.get(paramId);
    const name = (spec ? spec.name : paramId).toUpperCase();
    const cc = learn.getCCForParam(paramId);

    midiLearnMenu = document.createElement('div');
    midiLearnMenu.className = 'midi-learn-menu';
    midiLearnMenu.style.left = `${x}px`;
    midiLearnMenu.style.top = `${y}px`;

    const title = document.createElement('div');
    title.className = 'midi-learn-menu-title';
    title.textContent = name;
    midiLearnMenu.appendChild(title);

    if (cc !== -1) {
      const mapped = document.createElement('div');
      mapped.className = 'midi-learn-menu-mapped';
      mapped.textContent = `Mapped to CC ${cc}`;
      midiLearnMenu.appendChild(mapped);
    }

    const learnBtn = document.createElement('button');
    learnBtn.type = 'button';
    learnBtn.textContent = cc === -1 ? 'Learn MIDI CC' : 'Re-learn MIDI CC';
    learnBtn.addEventListener('click', () => {
      learn.learn(paramId);
      if (lcdLine1 && lcdLine2) {
        lcdLine1.innerText = 'MIDI LEARN';
        lcdLine2.innerText = `MOVE A CC FOR ${name}`;
      }
      updateMidiLearnBadge();
      hideMidiLearnMenu();
    });
    midiLearnMenu.appendChild(learnBtn);

    if (cc !== -1) {
      const unmapBtn = document.createElement('button');
      unmapBtn.type = 'button';
      unmapBtn.textContent = `Unmap CC ${cc}`;
      unmapBtn.addEventListener('click', () => {
        learn.unmapCC(cc);
        if (lcdLine1 && lcdLine2) {
          lcdLine1.innerText = 'MIDI UNMAPPED';
          lcdLine2.innerText = `CC ${cc} -> ${name} CLEARED`;
        }
        updateMidiLearnBadge();
        hideMidiLearnMenu();
      });
      midiLearnMenu.appendChild(unmapBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Cancel';
    closeBtn.addEventListener('click', hideMidiLearnMenu);
    midiLearnMenu.appendChild(closeBtn);

    document.body.appendChild(midiLearnMenu);
  }

  // --- setup listeners ---
  function setupMidiLearnUI() {
    document.addEventListener('contextmenu', (e) => {
      let el = e.target;
      while (el && el !== document.documentElement) {
        if (el.id && PARAM_MAP.has(el.id)) {
          e.preventDefault();
          showMidiLearnMenu(el.id, e.clientX, e.clientY);
          return;
        }
        el = el.parentElement;
      }
    });

    document.addEventListener('click', (e) => {
      if (midiLearnMenu && !midiLearnMenu.contains(e.target)) hideMidiLearnMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideMidiLearnMenu();
    });
  }

  return { routeMidi, setupMidiLearnUI, updateMidiLearnBadge, learn };
}
