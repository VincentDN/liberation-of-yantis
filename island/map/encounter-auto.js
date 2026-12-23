// Auto-resolve preview and button: update odds whenever the selected squad changes, before committing a fight.
import {autoPreview} from 'pp/shared/campaign/auto-resolve.js';
import {NAMES} from 'pp/convoy/roster.js';

/** LoYa: who lacks the rounds, by name, and what helps. */
function missingLine(p) {
  const short = p.equipment.filter(f => !f.ready),
    names = short.map(f => NAMES[f.id] || f.id),
    need = Math.max(...short.map(f => f.required));
  return `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]} ${names.length > 1 ? 'have' : 'has'} too few rounds: this fight takes ${need} each. ${need > 10 ? 'Leave them out, or take more fighters.' : 'A rest at a free or independent place fills them up to ten.'}`;
}

export function autoChoice({el, campaign, encounter, onResolve}) {
  const text = el('p', {id: 'enc-auto-odds', 'aria-live': 'polite'});
  const button = el('button', {id: 'enc-auto', 'aria-describedby': 'enc-auto-odds', onclick: onResolve}, 'Auto-resolve');
  const node = el('div', {class: 'enc-auto', hidden: true}, text, button);
  function sync() {
    const p = autoPreview(campaign, encounter);
    node.hidden = !p.eligible && !(p.validEncounter && !p.supplied);
    button.disabled = !p.eligible;
    text.textContent = p.eligible
      ? `Auto-resolve: ${Math.round(p.odds * 100)}% chance of victory; about ${p.expectedWounds.toFixed(1)} wounded. ` +
        `Selected strength ${p.strength.toFixed(1)} against ${p.enemy}. Recover 25% less loot (rounded down); no rare bonus cargo. ` +
        `${p.ammunition} carried rounds will be spent on either outcome. ` +
        'Wounds and rewards are applied immediately. Playing the raid gives better recovery opportunities.'
      : `Auto-resolve is not possible. ${p.equipment.some(f => !f.ready) ? missingLine(p) : p.reason}`;
  }
  return {node, sync};
}
