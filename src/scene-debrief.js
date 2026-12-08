// Debrief: applies the raid result to the campaign (loot, XP, control, wounds, end of turn) and says what changed.
import { applyRaid, region, rebelById, perkPoints } from './campaign.js';
import { getIsland } from './campaign-world.js';
import { el, button } from './dom.js';

export function enter(game, data = {}) {
  const c = game.campaign;
  const p = c.pending || {};
  const id = p.region || game.raid?.region;
  applyRaid(c, id, { outcome: data.outcome, rebelId: data.rebelId || p.rebelId, loot: data.loot, xp: data.xp, op: p.op, column: p.column });
  getIsland().sync(c);
  const r = rebelById(c, c.last.rebelId);
  const head = data.outcome === 'extracted' ? `${r?.name ?? 'Your rebel'} made it out of ${region(id).name}` : `${r?.name ?? 'Your rebel'} did not come back from ${region(id).name}`;
  const loot = (data.loot || []).map((i) => (i.n ? `${i.n} ${i.id}` : i.id)).join(', ');
  const panel = el('section', { className: 'panel cmp-debrief' }, el('h2', { textContent: 'Debrief' }), el('p', { textContent: head }),
    el('ul', {}, c.last.lines.map((t) => el('li', { className: /free|level|joins/.test(t) ? 'big' : '', textContent: t })),
      loot ? el('li', { textContent: `Loot to the stash: ${loot}.` }) : null,
      r && perkPoints(r) > 0 ? el('li', { className: 'big', textContent: `${r.name} can choose a perk on the island.` }) : null),
    c.result ? button(c.result === 'liberated' ? 'Yantis is free' : 'The camp is lost', () => game.go(c.result === 'liberated' ? 'won' : 'lost'), 'go') : button('Back to the island', () => game.go('back'), 'go'));
  game.ui.append(el('div'), panel);
  panel.querySelector('button').focus();
}

export { frame, resize } from './scene-overworld.js';
