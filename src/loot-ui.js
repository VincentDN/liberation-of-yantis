// Loot prompt and search panel: a quiet "F Search" after a short look, then the item list (1-9 take one, Space take all, F/Esc close).
import { el } from './dom.js';
import { itemName } from './loot-table.js';
import { takeItem, takeAll } from './loot-containers.js';

const DWELL = 0.6; // seconds of looking before the prompt shows

export function makeLootUI(ui) {
  const prompt = el('div', { className: 'raid-loot-prompt' });
  const panel = el('section', { className: 'raid-loot', hidden: true });
  panel.setAttribute('aria-label', 'Search');
  ui.append(prompt, panel);
  let target = null, dwell = 0, open = null;

  function render(state) {
    const list = el('ol');
    open.items.forEach((it, i) => {
      const b = el('button', { type: 'button', textContent: `${i + 1}  ${itemName(it)}` });
      b.addEventListener('click', () => { takeItem(state, open, i); render(state); });
      list.append(el('li', {}, b));
    });
    const all = el('button', { type: 'button', className: 'go', textContent: 'Space  Take all' });
    all.addEventListener('click', () => { takeAll(state, open); render(state); });
    panel.replaceChildren(el('h3', { textContent: open.name }), open.items.length ? list : el('p', { textContent: 'Empty.' }), all,
      el('p', { className: 'raid-hint', textContent: 'F or Esc to close' }));
  }

  return {
    get isOpen() { return !!open; },
    /**
     * Call every frame with the lootable in reach (or null) and core's `input`. Opens on F, takes on 1-9 or Space, closes on
     * F/Esc or when the player walks away. Returns true while the panel is open (core freezes firing then).
     */
    update(state, near, input, dt) {
      if (open && (near !== open || input.hit('Escape') || input.hit('KeyF'))) { open = null; panel.hidden = true; return false; }
      if (open) {
        for (let i = 0; i < 9; i++) if (input.hit(`Digit${i + 1}`) && open.items[i]) { takeItem(state, open, i); render(state); }
        if (input.hit('Space')) { takeAll(state, open); render(state); }
        return true;
      }
      dwell = near && near === target ? dwell + dt : 0;
      target = near;
      prompt.textContent = near ? `F  Search ${near.name.toLowerCase()}` : '';
      prompt.classList.toggle('on', !!near && dwell >= DWELL);
      if (near && input.hit('KeyF')) { open = near; panel.hidden = false; prompt.classList.remove('on'); render(state); return true; }
      return false;
    },
    dispose() { prompt.remove(); panel.remove(); },
  };
}
