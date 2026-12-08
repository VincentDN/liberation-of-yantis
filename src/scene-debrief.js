// Debrief: applies the raid outcome to the campaign, then back to the island or on to the ending when Claudov falls.
import { applyRaid, region } from './campaign.js';
import { el, button } from './dom.js';

export function enter(game, data) {
  const c = game.campaign;
  const id = game.raid.region;
  applyRaid(c, id, data.outcome);
  const r = c.regions[id];
  const line = data.outcome === 'extracted'
    ? r.owner === 'resistance' ? `${region(id).name} is free!` : `Extracted. Occupier control in ${region(id).name} down to ${r.control} %.`
    : 'Your rebel did not come back. The kit is lost.';
  const panel = el('section', { className: 'panel' }, el('h2', { textContent: 'Debrief' }), el('p', { textContent: line }),
    c.result === 'liberated' ? button('Yantis is free', () => game.go('won'), 'go') : button('Back to the island', () => game.go('back'), 'go'));
  game.ui.append(el('div'), panel);
  panel.querySelector('button').focus();
}

export { frame, resize } from './scene-overworld.js';
