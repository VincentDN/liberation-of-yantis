// Who goes in (WP-W12): the encounter panel lists every fit fighter with their class, the first nine ticked; six to
// nine may go, the rest stay with the band as reserves, and the wounded are shown healing. The count line says how
// many are picked; Attack and Prepare wait until it is six to nine. Plain checkboxes, in reading order.
import {SQUAD_MIN, SQUAD_MAX} from 'pp/convoy/roster.js';
import {TROOPS} from 'pp/band/troops.js';

/**
 * opts: {el, campaign, names: {id: name}, fit: [fit ids, in band order], first: [ids ticked at the start], onPick([ids]), inRaid(ids): the ids that
 * go in beside the first}.
 * Returns {nodes: [heading, list, count or note], sync(panel)}: sync enables the actions for the current pick.
 */
export function squadPicker({el, campaign, names, fit, first, onPick, min = SQUAD_MIN, max = SQUAD_MAX, inRaid = null}) {
  // LoYa (W37): only the first few of them fight in the raid itself (loya/allies.js), and the count says who
  const list = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
  function goingIn(ids, with_) {
    const name = id => names[id] || campaign.band.fighters[id].name || id,
      rest = ids.length - 1 - with_.length;
    return `You play ${name(ids[0])}. ${with_.length ? `${list(with_.map(name))} ${with_.length > 1 ? 'go' : 'goes'} in with you` : 'You go in alone'}${rest ? `; the other ${rest === 1 ? 'one waits' : `${rest} wait`} outside` : ''}.`;
  }
  const selected = new Set(first);
  const enough = fit.length >= min;
  const count = el('p', {class: 'enc-count', 'aria-live': 'polite'});
  let panel = null;
  function sync(p = panel) {
    panel = p;
    const ids = fit.filter(id => selected.has(id)),
      ok = ids.length >= min && ids.length <= max;
    onPick(ids);
    for (const b of panel?.querySelectorAll('#enc-attack, #enc-prepare') || []) b.disabled = !ok;
    count.textContent = ok && inRaid ? goingIn(ids, inRaid(ids)) : `Deploying ${ids.length} fighters · choose ${min}–${max}${ok ? '' : ' to continue'}.`;
    count.classList.toggle('bad', !ok);
  }
  const hurt = Object.entries(campaign.band.fighters).filter(([, f]) => f.wounded);
  const nodes = [
    el('h3', {}, enough ? 'Going in' : 'The band needs to recover'),
    el(
      'ul',
      {class: 'enc-fighters'},
      fit.map(id =>
        el(
          'li',
          {},
          el(
            'label',
            {},
            el('input', {
              type: 'checkbox',
              checked: selected.has(id),
              value: id,
              onchange: event => {
                if (event.target.checked) selected.add(id);
                else selected.delete(id);
                sync();
              },
            }),
            `${names[id] || id}, ${TROOPS[campaign.band.fighters[id].class].label}`,
          ),
        ),
      ),
      hurt.map(([id, f]) => el('li', {class: 'hurt'}, `${names[id] || id}: wounded, ${Math.ceil(f.healIn)} h to heal`)),
    ),
    enough ? count : el('p', {class: 'note'}, `At least ${min} fit fighter${min === 1 ? ' is' : 's are'} needed. Rest at a free or independent place until they heal.`),
  ];
  return {nodes, sync};
}
