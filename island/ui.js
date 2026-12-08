// Island panels in the Claudov menu look: top line, region card with operations, region list, roster with perks, log, debrief, ends.
import { REGIONS, OPS, PERKS, region, operations, canMove, perkPoints, perkRank, canTakePerk, ready, TREAT_COST } from './campaign.js';
import { LEVEL_XP, MAX_LEVEL } from './campaign-data.js';

export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.flat().filter((k) => k != null && k !== false));
  return n;
}
export const line = (label, onClick, cls = '') => el('button', { type: 'button', className: `isl-line ${cls}`.trim(), textContent: label, onclick: onClick });
const meter = (v, max, cls) => el('span', { className: `isl-meter ${cls}` }, el('span', { style: `width:${Math.round((100 * v) / Math.max(1, max))}%` }));
const MAPS = { claudov: 'Claudov streets', sable: 'Khamsin', simoun: 'Simoun salt' };

export const regionStatus = (c, id) => (c.regions[id].owner === 'resistance' ? 'free' : `Occupier, control ${c.regions[id].control} %`);

export function topBar(c, act) {
  return el('header', { className: 'isl-top' },
    el('h2', { textContent: `Turn ${c.turn}` }),
    el('span', { className: 'isl-where', textContent: `Band at ${region(c.band).name}${c.moved ? ' (moved)' : ''}` }),
    el('span', { className: 'isl-stat' }, 'Supplies ', el('b', { textContent: c.supplies })),
    el('span', { className: 'isl-stat' }, 'Free regions ', el('b', { textContent: REGIONS.filter((r) => c.regions[r.id].owner === 'resistance').length })),
    el('span', { className: 'isl-grow' }),
    line('End turn', act.endTurn), line('Range', act.range), line('Workbench', act.workbench), line('Main menu', act.menu));
}

export function regionList(c, selected, act) {
  return el('ul', { className: 'isl-regions', ariaLabel: 'Regions of Yantis' }, REGIONS.map((r) => {
    const b = line('', () => act.select(r.id), `isl-reg ${c.regions[r.id].owner}${r.id === selected ? ' sel' : ''}`);
    b.dataset.region = r.id;
    b.append(el('b', { textContent: r.name }), el('span', { className: 'isl-sr', textContent: `: ${regionStatus(c, r.id)}` }));
    if (r.id === c.band) b.append(el('i', { textContent: ' · band' }));
    if (c.columns.some((col) => col.at === r.id)) b.append(el('i', { className: 'col', textContent: ' · column' }));
    return el('li', {}, b);
  }));
}

export function regionCard(c, id, ui, act) {
  const r = region(id);
  const reg = c.regions[id];
  const ops = operations(c).filter((o) => o.region === id);
  const fit = ready(c);
  return el('section', { className: 'isl-card', ariaLabel: `Region ${r.name}` },
    el('h2', { textContent: r.name }),
    el('p', { textContent: r.capital ? 'The capital. Free it to win the war.' : id === c.camp ? 'Your camp. If a column takes it, the war is lost.'
      : `Free it for supplies each turn${r.recruit ? ' and a recruit' : ''}. Raids here are fought on ${MAPS[r.map]}.` }),
    reg.owner === 'occupier' ? [el('div', { className: 'isl-state', textContent: `Occupier control ${reg.control} %` }), meter(reg.control, 100, 'occ')]
      : el('div', { className: 'isl-state free', textContent: 'Free' }),
    c.columns.filter((col) => col.at === id).map((col) => el('p', { className: 'isl-colnote', textContent: `Occupier column, strength ${col.strength}${col.to ? `, marching on ${region(col.to).name}` : ''}.` })),
    ops.length && !fit.length ? el('p', { textContent: 'Every rebel is wounded. End the turn to heal.' }) : null,
    fit.length ? ops.map((o) => {
      const b = line(o.name, () => act.launch(o));
      b.title = `${OPS[o.op].control ? `-${OPS[o.op].control} % control, ` : ''}+${OPS[o.op].xp} XP. Ends the turn.`;
      return b;
    }) : null,
    ops.length && fit.length ? el('label', { className: 'isl-night' },
      el('input', { type: 'checkbox', checked: ui.night, onchange: (e) => act.night(e.target.checked) }), ' Go at night') : null,
    canMove(c, id) ? line('Move the band here', () => act.move(id)) : null,
    ops.length && ui.rebelId ? el('p', { className: 'isl-who', textContent: `Sending ${c.rebels.find((x) => x.id === ui.rebelId)?.name}.` }) : null,
    !ops.length && reg.owner === 'occupier' && !canMove(c, id) && id !== c.band ? el('p', { textContent: 'Out of reach. Move the band next to it.' }) : null);
}

export function roster(c, rebelId, act) {
  return el('section', { className: 'isl-roster', ariaLabel: 'Rebels' }, el('h2', { textContent: `Rebels ${c.rebels.length}` }),
    c.rebels.map((r) => {
      const next = r.level < MAX_LEVEL ? LEVEL_XP[r.level + 1] : r.xp;
      const pick = line(r.name, () => act.pick(r.id), `isl-rebel${r.id === rebelId ? ' sel' : ''}`);
      pick.disabled = !!r.wounded;
      pick.ariaPressed = String(r.id === rebelId);
      const pts = perkPoints(r);
      const owned = [...new Set(r.perks)].map((p) => (PERKS[p].ranks > 1 ? `${PERKS[p].name} ${perkRank(r, p)}` : PERKS[p].name));
      return el('div', { className: `isl-rcard${r.wounded ? ' wounded' : ''}` },
        el('div', { className: 'isl-rhead' }, pick, el('span', { className: 'isl-lvl', textContent: `Level ${r.level}` })),
        meter(r.xp - LEVEL_XP[r.level], next - LEVEL_XP[r.level], 'xp'),
        el('small', { textContent: [`${r.raids} raids, ${r.kills} kills`, r.wounded ? `wounded ${r.wounded} turn${r.wounded > 1 ? 's' : ''}` : null, ...owned].filter(Boolean).join(' · ') }),
        pts > 0 ? el('div', { className: 'isl-perks' }, el('small', { textContent: `${pts} perk point${pts > 1 ? 's' : ''}` }),
          Object.entries(PERKS).filter(([k]) => perkRank(r, k) < PERKS[k].ranks).map(([k, p]) => {
            const b = line(p.ranks > 1 ? `+ ${p.name} ${perkRank(r, k) + 1} (${p.cost} points)` : `+ ${p.name}`, () => act.perk(r.id, k), 'small');
            b.title = p.text;
            b.disabled = !canTakePerk(r, k);
            return b;
          })) : null,
        r.wounded && c.supplies >= TREAT_COST ? line(`Treat ${r.name} (${TREAT_COST} supplies)`, () => act.treat(r.id), 'small') : null);
    }));
}

export const turnLog = (c) => el('ol', { className: 'isl-log', ariaLabel: 'What happened' }, c.log.slice(-5).map((t) => el('li', { textContent: t })));

/** The debrief after a raid, over the island. */
export function debrief(c, act) {
  const l = c.last;
  const r = c.rebels.find((x) => x.id === l.rebelId);
  const head = l.outcome === 'extracted' ? `${r.name} made it out of ${region(l.region).name}` : `${r.name} did not come back from ${region(l.region).name}`;
  return el('section', { className: 'isl-over', role: 'dialog', ariaLabel: 'Debrief' },
    el('h2', { textContent: head }),
    el('ul', {}, l.lines.map((t) => el('li', { className: /free|level|joins|destroyed/.test(t) ? 'big' : '', textContent: t })),
      l.kills ? el('li', { textContent: `${l.kills} Occupier soldier${l.kills > 1 ? 's' : ''} down.` }) : null,
      perkPoints(r) > 0 ? el('li', { className: 'big', textContent: `${r.name} can choose a perk.` }) : null),
    line(c.result ? 'Continue' : 'Back to the island', act.closeDebrief));
}

/** Win or lose, over the island. */
export function ending(c, act) {
  const won = c.result === 'liberated';
  const freed = REGIONS.filter((r) => c.regions[r.id].owner === 'resistance').length;
  const best = [...c.rebels].sort((a, b) => b.xp - a.xp)[0];
  return el('section', { className: 'isl-over', role: 'dialog', ariaLabel: won ? 'Victory' : 'Defeat' },
    el('h1', { textContent: won ? 'Yantis is free' : 'The Resistance falls' }),
    el('p', { textContent: won ? `The Occupier is gone after ${c.turn - 1} turns.` : `The column overran ${region(c.camp).name} on turn ${c.turn}.` }),
    el('p', { textContent: `${freed} of 8 regions free · ${c.rebels.length} rebels · best: ${best.name}, level ${best.level}.` }),
    line('New campaign', act.restart), line('Main menu', act.menu));
}
