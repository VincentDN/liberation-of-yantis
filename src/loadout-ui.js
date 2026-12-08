// Operator screen panels for kit: the right-hand backpack and loadout slots, and the "Edit loadout" drawer that swaps kit with the stash.
import { el, button } from './dom.js';
import { emit } from './events.js';
import { SLOTS, kitOf, itemName, options, equip } from './loadout.js';

function slotTile(label, x, cls = '') {
  return el('div', { className: `op-slot ${x ? '' : 'op-empty'} ${cls}` },
    el('span', { className: 'op-slot-label', textContent: label }),
    el('span', { className: 'op-slot-item', textContent: x ? itemName(x) : '—' }));
}

/** Right column: backpack (the rebel's pockets) above the loadout slots, like the reference's inventory side. */
export function kitPanel(rebel) {
  const kit = kitOf(rebel);
  return el('aside', { className: 'op-right', ariaLabel: 'Backpack and loadout' },
    el('section', { className: 'op-box' },
      el('h3', { textContent: 'Backpack' }),
      el('div', { className: 'op-pack' }, kit.pockets.map((p, i) => slotTile(`${i + 1}`, p, 'op-pocket')))),
    el('section', { className: 'op-box' },
      el('h3', { textContent: 'Loadout' }),
      el('div', { className: 'op-kit' }, SLOTS.map((s) => slotTile(s.label, kit[s.id], `op-kit-${s.id}`)))));
}

/** "Edit loadout" drawer: for each slot, what is worn and what the stash can swap in. onChange() after every swap. */
export function loadoutDrawer(c, rebelId, onChange) {
  const root = el('div', { className: 'op-lo' });
  const render = () => {
    const rebel = c.rebels.find((r) => r.id === rebelId), kit = kitOf(rebel);
    const rows = [...SLOTS, { id: 'pocket', label: 'Pockets' }].map((s) => {
      const pockets = kit.pockets.filter(Boolean);
      const worn = s.id === 'pocket' ? (pockets.length ? pockets.map(itemName).join(', ') : 'Empty') : itemName(kit[s.id]);
      const swap = (item) => { if (equip(c, rebelId, s.id, item)) { emit('ui:click', { what: `loadout:${s.id}` }); onChange(); render(); } };
      const has = s.id === 'pocket' ? pockets.length : kit[s.id];
      return el('div', { className: 'op-lo-row' },
        el('span', { className: 'op-cos-label', textContent: s.label }),
        el('span', { className: 'op-lo-worn', textContent: worn }),
        el('div', { className: 'op-lo-opts' },
          options(c, s.id).map((item) => button(`${s.id === 'pocket' ? 'Add' : 'Take'} ${itemName(item)}`, () => swap(item))),
          has ? button(s.id === 'pocket' ? 'Empty last pocket' : 'Unequip', () => swap(null)) : null));
    });
    root.replaceChildren(el('p', { className: 'op-hint', textContent: 'Kit comes from the rebel stash. What you take off goes back to it.' }), ...rows);
  };
  render();
  return root;
}
