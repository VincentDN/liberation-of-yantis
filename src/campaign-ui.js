// Overworld panels: top bar with turn and stash, region card with operations and move, roster with XP and perks, the turn log.
import { REGIONS, OPS, PERKS, region, operations, canMove, stashCount, perkPoints, rebelStats, ready, perkRank, canTakePerk } from './campaign.js';
import { LEVEL_XP, MAX_LEVEL, TREAT_COST } from './campaign-data.js';
import { el, button } from './dom.js';

const NAMES = { ammo_762: '7.62 rounds', ammo_9: '9 mm rounds', bandage: 'bandage', supplies: 'supplies' };
const STASH_LABELS = [['ak47', 'AK-47'], ['pm', 'PM'], ['ammo_762', '7.62'], ['ammo_9', '9 mm'], ['bandage', 'Bandages'], ['supplies', 'Supplies']];

const bar = (value, max, cls) => el('span', { className: `cmp-meter ${cls}`, role: 'meter', ariaValueNow: value, ariaValueMax: max },
  el('span', { style: `width:${Math.round((100 * value) / Math.max(1, max))}%` }));

export function regionStatus(c, id) {
  const r = c.regions[id];
  return r.owner === 'resistance' ? 'free' : `Occupier, control ${r.control} %`;
}

/** Top bar: turn, where the band is, stash counts, End turn. */
export function topBar(c, act) {
  return el('header', { className: 'cmp-top panel' },
    el('h2', { textContent: `Turn ${c.turn}` }),
    el('span', { className: 'cmp-where', textContent: `Band at ${region(c.band).name}${c.moved ? ' (moved)' : ''}` }),
    el('ul', { className: 'cmp-stash', ariaLabel: 'Stash' },
      STASH_LABELS.map(([id, name]) => el('li', {}, `${name} `, el('b', { textContent: stashCount(c, id) }))),
      el('li', {}, 'Parts ', el('b', { textContent: c.stash.filter((s) => s.kind === 'part').length }))),
    button('End turn', act.endTurn, 'cmp-line'),
    button('Main menu', act.quit, 'cmp-line'));
}

/** Region list: one button per region, for the keyboard and screen readers; text keeps "Name: free" for tests. */
export function regionList(c, selected, act) {
  return el('ul', { className: 'cmp-regions', ariaLabel: 'Regions of Yantis' }, REGIONS.map((r) => {
    const b = button('', () => act.select(r.id), `cmp-line cmp-reg ${c.regions[r.id].owner}${r.id === selected ? ' sel' : ''}`);
    b.dataset.region = r.id;
    b.append(el('b', { textContent: r.name }), el('span', { className: 'cmp-sr', textContent: `: ${regionStatus(c, r.id)}` }));
    if (r.id === c.band) b.append(el('i', { textContent: ' · band' }));
    if ((c.columns || []).some((col) => col.at === r.id)) b.append(el('i', { className: 'col', textContent: ' · column' }));
    return el('li', {}, b);
  }));
}

/** Card for the selected region: owner, control, what it offers, operations in reach, move the band. */
export function regionCard(c, id, rebelId, act) {
  const r = region(id);
  const reg = c.regions[id];
  const ops = operations(c).filter((o) => o.region === id);
  const cols = (c.columns || []).filter((col) => col.at === id);
  const fit = ready(c);
  const yields = Object.entries(r.yields).map(([k, n]) => `${n} ${NAMES[k] || k}`).join(', ');
  return el('section', { className: 'panel cmp-card', ariaLabel: `Region ${r.name}` },
    el('h2', { textContent: r.name }),
    el('p', { textContent: r.capital ? 'The capital. Free it to win the war.' : id === c.camp ? 'Your camp. If a column takes it, the war is lost.' : `Free it for supplies each turn (${yields || 'none'})${r.recruit ? ' and a recruit' : ''}.` }),
    reg.owner === 'occupier'
      ? el('div', {}, el('span', { className: 'cmp-state', textContent: `Occupier control ${reg.control} %` }), bar(reg.control, 100, 'occ'))
      : el('div', { className: 'cmp-state free', textContent: 'Free' }),
    cols.map((col) => el('p', { className: 'cmp-colnote', textContent: `Occupier column, strength ${col.strength}${col.to ? `, marching on ${region(col.to).name}` : ''}.` })),
    ops.length && !fit.length ? el('p', { textContent: 'Every rebel is wounded. End the turn to heal.' }) : null,
    fit.length ? ops.map((o) => {
      const b = button(o.name, () => act.launch(o), 'cmp-line');
      b.title = `${OPS[o.op].control ? `-${OPS[o.op].control} % control, ` : ''}+${OPS[o.op].xp} XP. Ends the turn.`;
      return b;
    }) : null,
    canMove(c, id) ? button(`Move the band here`, () => act.move(id), 'cmp-line') : null,
    !ops.length && reg.owner === 'occupier' && !canMove(c, id) && id !== c.band ? el('p', { textContent: 'Out of reach. Move the band next to it.' }) : null,
    rebelId && ops.length ? el('p', { className: 'cmp-who', textContent: `Sending ${c.rebels.find((x) => x.id === rebelId)?.name}.` }) : null);
}

/** Roster: pick who goes next; XP bar, level, wounds, kit, perk choice when a point is free. */
export function roster(c, rebelId, act) {
  return el('section', { className: 'panel cmp-roster', ariaLabel: 'Rebels' }, el('h2', { textContent: `Rebels ${c.rebels.length}` }),
    c.rebels.map((r) => {
      const next = r.level < MAX_LEVEL ? LEVEL_XP[r.level + 1] : r.xp;
      const kit = [r.kit.primary?.id === 'ak47' ? 'AK-47' : null, r.kit.sidearm ? 'PM' : null].filter(Boolean).join(' + ') || 'unarmed';
      const pick = button(r.name, () => act.pick(r.id), `cmp-line cmp-rebel${r.id === rebelId ? ' sel' : ''}`);
      pick.disabled = !!r.wounded;
      pick.ariaPressed = String(r.id === rebelId);
      const pts = perkPoints(r);
      return el('div', { className: `cmp-rcard${r.wounded ? ' wounded' : ''}` },
        el('div', { className: 'cmp-rhead' }, pick, el('span', { className: 'cmp-lvl', textContent: `Level ${r.level}` })), bar(r.xp - LEVEL_XP[r.level], next - LEVEL_XP[r.level], 'xp'),
        el('small', { textContent: `${kit} · ${rebelStats(r).health} hp${r.wounded ? ` · wounded ${r.wounded} turn${r.wounded > 1 ? 's' : ''}` : ''}${r.perks.length ? ` · ${[...new Set(r.perks)].map((p) => (PERKS[p].ranks > 1 ? `${PERKS[p].name} ${perkRank(r, p)}` : PERKS[p].name)).join(', ')}` : ''}` }),
        pts > 0 ? el('div', { className: 'cmp-perks' }, el('small', { textContent: `${pts} perk point${pts > 1 ? 's' : ''}` }),
          Object.entries(PERKS).filter(([k]) => perkRank(r, k) < PERKS[k].ranks).map(([k, p]) => {
            const label = p.ranks > 1 ? `+ ${p.name} ${perkRank(r, k) + 1} (${p.cost} points)` : `+ ${p.name}`;
            const b = button(label, () => act.perk(r.id, k), 'cmp-line small');
            b.title = p.text;
            b.disabled = !canTakePerk(r, k);
            return b;
          })) : null,
        r.wounded && stashCount(c, 'supplies') >= TREAT_COST ? button(`Treat ${r.name} (${TREAT_COST} supplies)`, () => act.treat(r.id), 'cmp-line small') : null);
    }));
}

export function turnLog(c) {
  return el('ol', { className: 'cmp-log', ariaLabel: 'What happened' }, c.log.slice(-5).map((t) => el('li', { textContent: t })));
}
