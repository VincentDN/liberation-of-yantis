// "Edit rebel" drawer of the operator screen: one row per cosmetic slot with arrows and swatches; changes apply live.
import { el, button } from './dom.js';
import { emit } from './events.js';
import { getCatalogue, cycle, setSlot } from './cosmetics.js';

const LABEL = { bandana: 'Bandana', shirt: 'Shirt', pants: 'Pants', hat: 'Hat' };

/** Builds the drawer. onChange(looks) is called with the new looks after every pick. */
export function cosmeticsDrawer(looks, onChange) {
  const cat = getCatalogue();
  const root = el('div', { className: 'op-cos' });
  const render = () => {
    root.replaceChildren(...cat.slots.map((slot) => {
      const current = cat[slot].find((i) => i.id === looks[slot]) || cat[slot][0];
      const pick = (next) => { looks = next; emit('ui:click', { what: `cosmetic:${slot}` }); onChange(looks); render(); root.querySelector(`[data-slot="${slot}"] .op-cos-name`)?.focus(); };
      const swatches = el('div', { className: 'op-swatches', role: 'radiogroup', ariaLabel: LABEL[slot] }, cat[slot].map((i) => {
        const b = button('', () => pick(setSlot(looks, slot, i.id)), 'op-swatch');
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(i.id === current.id));
        b.title = i.name;
        b.setAttribute('aria-label', i.name);
        b.style.setProperty('--sw', i.colour || 'transparent');
        if (!i.colour) b.classList.add('op-swatch-none');
        return b;
      }));
      const name = button(current.name, () => pick(cycle(looks, slot, 1)), 'op-cos-name');
      name.title = 'Next';
      return el('div', { className: 'op-cos-row' },
        el('span', { className: 'op-cos-label', textContent: LABEL[slot] }),
        el('div', { className: 'op-cos-pick' },
          button('‹', () => pick(cycle(looks, slot, -1)), 'op-arrow'), name, button('›', () => pick(cycle(looks, slot, 1)), 'op-arrow')),
        swatches);
    }));
    root.querySelectorAll('.op-cos-row').forEach((r, i) => { r.dataset.slot = cat.slots[i]; });
    root.querySelectorAll('.op-arrow').forEach((b, i) => b.setAttribute('aria-label', `${i % 2 ? 'Next' : 'Previous'} ${LABEL[cat.slots[i >> 1]].toLowerCase()}`));
  };
  render();
  return root;
}
