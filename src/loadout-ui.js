// Operator screen panels for kit: the right-hand backpack and loadout slots, and the "Edit loadout" drawer that swaps kit with the stash.
import { el, button } from './dom.js';
import { emit } from './events.js';
import { SLOTS, kitOf, itemName, options, equip, stashCounts } from './loadout.js';

const ICON = { primary: '▬', sidearm: '◢', armour: '⬡', pocket: '•' };

function slotTile(label, x, cls = '') {
  return el('div', { className: `op-slot ${x ? '' : 'op-empty'} ${cls}` },
    el('span', { className: 'op-slot-label', textContent: label }),
    el('span', { className: 'op-slot-item', textContent: x ? itemName(x) : '—' }));
}

/** Right column: backpack (6 pockets) above the loadout slots, like the reference's inventory side. */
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
    const rebel = c.rebels.find((r) => r.id === rebelId), kit = kitOf(rebel), counts = stashCounts(c.stash);
    const rows = [...SLOTS, { id: 'pocket', label: 'Pocket 1' }].map((s) => {
      const worn = s.id === 'pocket' ? kit.pockets[0] : kit[s.id];
      const swap = (id) => {
        try { equip(c, rebelId, s.id, id, 0); emit('ui:click', { what: `loadout:${s.id}` }); onChange(); render(); } catch (e) { console.warn(e.message); }
      };
      return el('div', { className: 'op-lo-row' },
        el('span', { className: 'op-cos-label', textContent: `${ICON[s.id]} ${s.label}` }),
        el('span', { className: 'op-lo-worn', textContent: itemName(worn) }),
        el('div', { className: 'op-lo-opts' },
          options(c, s.id).map((id) => button(`${itemName(id)} ×${counts[id]}`, () => swap(id))),
          worn ? button('Unequip', () => swap(null)) : null));
    });
    root.replaceChildren(el('p', { className: 'op-hint', textContent: 'Kit comes from the rebel stash. What you take off goes back to it.' }), ...rows);
  };
  render();
  return root;
}
