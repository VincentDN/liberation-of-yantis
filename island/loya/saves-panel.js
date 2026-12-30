// LoYa: the saves in the Rebel band panel (saves.js): keep one of your own, go back to one, delete one of your own.
import {dropSave, OWN, saveLine, savesIn, saveWhen} from './saves.js';
import {askBack, forgetRaid} from './save-rescue.js';

/** The section, as nodes. travel: map/travel.js (keep, goBack); refresh: draws the panel again. */
export function savesSection({el, c, travel, save, refresh, toast}) {
  const list = savesIn(localStorage),
    full = list.filter(s => s.kind === 'own').length >= OWN;
  const focus = sel => (document.querySelector(sel) || document.querySelector('#save-keep:not([disabled])') || document.querySelector('#saves-title'))?.focus();
  const keep = () => {
    const entry = save() && travel.keep('own', 'Saved by you');
    toast(entry ? `Saved: ${saveWhen(entry).replace('Day', 'day')}.` : 'The save could not be kept: browser storage is full or blocked.');
    refresh();
    focus('#save-keep:not([disabled])');
  };
  const back = async s => {
    if (!(await askBack(c, s))) return;
    if (!travel.goBack(s.id)) return toast('This save cannot be opened. Your campaign goes on as it was.');
    forgetRaid();
    location.reload();
  };
  const drop = s => {
    dropSave(localStorage, s.id);
    refresh();
    focus('#save-keep:not([disabled])');
  };
  return [
    el('h3', {id: 'saves-title', tabindex: '-1'}, 'Saves'),
    el('p', {class: 'note'}, `The game keeps a save before every raid and every morning, the newest few of each. You can keep ${OWN} of your own.`),
    el('button', {id: 'save-keep', disabled: full, onclick: keep}, full ? 'Delete one of your saves to make room' : 'Save the campaign'),
    el(
      'ul',
      {class: 'loya-saves'},
      list.map(s =>
        el(
          'li',
          {},
          el('div', {}, el('b', {}, saveWhen(s)), el('small', {}, saveLine(s))),
          el('button', {class: 'save-back', 'data-id': s.id, 'aria-label': `Go back to ${saveWhen(s)}, ${s.name}`, onclick: () => back(s)}, 'Go back'),
          s.kind === 'own' ? el('button', {class: 'save-drop', 'data-id': s.id, 'aria-label': `Delete the save of ${saveWhen(s)}`, onclick: () => drop(s)}, 'Delete') : null,
        ),
      ),
    ),
  ];
}
