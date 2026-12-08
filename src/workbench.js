// AK-47 workbench panel: turntable view, slot picker, parts limited by the stash, stat bars with a preview of each part.
import { el, button } from './dom.js';
import { emit } from './events.js';
import { GUNS } from './weapons-data.js';
import { SLOTS, part, partsFor, available, fitPart, gunStats, ratings, normaliseMods, meetsNeeds } from './attachments.js';
import { makeTurntable } from './workbench-view.js';

const BARS = [['recoil', 'Recoil control'], ['accuracy', 'Accuracy'], ['hip', 'Hip fire'], ['handling', 'Handling'], ['capacity', 'Capacity'], ['stealth', 'Stealth']];

/**
 * Open the workbench in `container` for `weapon` ({ id: 'ak47', mods }) with the stash counts map `stash`. Fitting a part calls
 * `onChange(weapon, stash)` with new objects (the part leaves the stash, the old one goes back). Returns { close(), weapon, stash }.
 * Esc or the Done button closes it and calls `onClose` if given.
 */
export function openWorkbench(container, weapon, stash, onChange = () => {}, onClose = () => {}) {
  let state = { weapon: { ...weapon, mods: normaliseMods(weapon.mods) }, stash: { ...stash } };
  let slot = SLOTS[0].id;
  const canvas = el('canvas', { className: 'wb-canvas', ariaLabel: 'AK-47 on the workbench. Drag to turn, wheel to zoom.' });
  const slotList = el('div', { className: 'wb-slots', role: 'tablist', ariaLabel: 'Slots' });
  const options = el('ul', { className: 'wb-options', role: 'listbox' });
  const detail = el('p', { className: 'wb-detail' });
  const bars = el('div', { className: 'wb-bars' });
  const numbers = el('p', { className: 'wb-numbers' });
  const done = button('Done', () => close(), 'go');
  const root = el('section', { className: 'wb', role: 'dialog', ariaLabel: 'AK-47 workbench' },
    el('div', { className: 'wb-view' }, canvas, el('p', { className: 'wb-hint', textContent: 'Drag to turn · wheel to zoom' })),
    el('div', { className: 'wb-side panel' },
      el('div', { className: 'wb-head' }, el('h2', { textContent: 'AK-47 workbench' }), done),
      slotList, options, detail, bars, numbers));
  container.append(root);
  const view = makeTurntable(canvas);

  function drawBars(preview) {
    const now = ratings(gunStats(GUNS.ak47, state.weapon.mods));
    const then = preview ? ratings(gunStats(GUNS.ak47, preview)) : now;
    bars.replaceChildren(...BARS.map(([k, label]) => {
      const d = then[k] - now[k];
      return el('div', { className: 'wb-bar' },
        el('span', { textContent: label }),
        el('span', { className: 'wb-track' },
          el('span', { className: 'wb-fill', style: `width:${Math.min(now[k], then[k])}%` }),
          d ? el('span', { className: d > 0 ? 'wb-up' : 'wb-down', style: `left:${Math.min(now[k], then[k])}%;width:${Math.abs(d)}%` }) : null),
        el('span', { className: 'wb-delta ' + (d > 0 ? 'up' : d < 0 ? 'down' : ''), textContent: d ? (d > 0 ? '+' : '') + d : '' }));
    }));
    const s = gunStats(GUNS.ak47, preview || state.weapon.mods);
    numbers.textContent = `${s.mag} rounds · reload ${s.reload.toFixed(1)} s · aim ${(s.ads * 1000).toFixed(0)} ms${s.suppressed ? ' · suppressed' : ''}`;
  }

  function show(p) {
    if (!p) { detail.textContent = ''; drawBars(null); return; }
    const why = !meetsNeeds(p, state.weapon.mods) ? ` Needs the ${Object.values(p.needs).map((n) => part(n).name).join(', ')}.` : '';
    detail.textContent = p.detail + why;
    drawBars(meetsNeeds(p, state.weapon.mods) ? { ...state.weapon.mods, [p.slot]: p.id } : null);
  }

  function drawSlots() {
    slotList.replaceChildren(...SLOTS.map(({ id, label }) => {
      const b = button('', () => { slot = id; view.focus(id); emit('ui:click'); draw(); }, 'wb-slot');
      b.role = 'tab';
      b.ariaSelected = String(id === slot);
      b.append(el('span', { textContent: label }), el('b', { textContent: part(state.weapon.mods[id]).name }));
      return b;
    }));
  }

  function drawOptions() {
    options.ariaLabel = SLOTS.find((s) => s.id === slot).label;
    options.replaceChildren(...partsFor(slot).map((p) => {
      const fitted = state.weapon.mods[slot] === p.id;
      const n = available(state.stash, p.id);
      const owned = fitted || n > 0;
      const fits = meetsNeeds(p, state.weapon.mods);
      const b = button('', () => fit(p.id), 'wb-option' + (fitted ? ' fitted' : ''));
      b.role = 'option';
      b.ariaSelected = String(fitted);
      b.disabled = !owned || !fits;
      b.append(el('span', { textContent: owned ? p.name : `${p.name}` }),
        el('small', { textContent: fitted ? 'fitted' : !owned ? 'find in raids' : !fits ? 'needs rail' : n === Infinity ? '' : `${n} in stash` }));
      b.onmouseenter = b.onfocus = () => { show(p); emit('ui:hover'); };
      b.onmouseleave = b.onblur = () => show(null);
      return el('li', {}, b);
    }));
  }

  function draw() { drawSlots(); drawOptions(); show(null); }

  function fit(id) {
    state = fitPart(state.weapon, state.stash, id);
    emit('workbench:fit', { part: id, slot: part(id).slot });
    view.setMods(state.weapon.mods);
    onChange(state.weapon, state.stash);
    draw();
    options.querySelector('.fitted')?.focus();
  }

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  };
  addEventListener('keydown', onKey);

  let open = true;
  function close() {
    if (!open) return;
    open = false;
    removeEventListener('keydown', onKey);
    view.dispose();
    root.remove();
    onClose(state.weapon, state.stash);
  }

  view.setMods(state.weapon.mods);
  draw();
  slotList.querySelector('button')?.focus();
  return { close, get weapon() { return state.weapon; }, get stash() { return state.stash; }, ready: view.ready };
}
