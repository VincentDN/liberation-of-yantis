// The ending: Yantis is free.
import { el, button } from './dom.js';
export { frame, resize } from './scene-title.js';

export function enter(game) {
  const panel = el('section', { className: 'panel' }, el('h1', { textContent: 'Yantis is free' }),
    el('p', { textContent: `The Occupier is gone after ${game.campaign.turn - 1} operations.` }), button('Main menu', () => game.go('again'), 'go'));
  game.ui.append(panel);
  panel.querySelector('button').focus();
}
