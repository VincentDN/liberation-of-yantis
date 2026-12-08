// The ending: Yantis is free, or the camp is overrun.
import { el, button } from './dom.js';
export { frame, resize } from './scene-title.js';

export function enter(game) {
  const c = game.campaign;
  const won = c.result !== 'overrun';
  const freed = Object.values(c.regions).filter((r) => r.owner === 'resistance').length;
  const best = [...c.rebels].sort((a, b) => b.xp - a.xp)[0];
  const panel = el('section', { className: 'panel' }, el('h1', { textContent: won ? 'Yantis is free' : 'The Resistance falls' }),
    el('p', { textContent: won ? `The Occupier is gone after ${c.turn - 1} turns.` : `The camp was overrun on turn ${c.turn}.` }),
    el('p', { textContent: `${freed} of 8 regions free · ${c.rebels.length} rebels · best: ${best.name}, level ${best.level}.` }),
    button('Main menu', () => game.go('again'), 'go'));
  game.ui.append(panel);
  panel.querySelector('button').focus();
}
