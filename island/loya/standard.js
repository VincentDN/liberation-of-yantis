// LoYa (GREATEST.md W13; Vincent's yes 22 Dec 2026): the guns the band steals most become its standard issue, as weapons unlock in Antistasi.
// Every gun brought home is counted by its kind (band/troops.js GEAR, as loya/spoils.js reads it), spent or not. At NEED of one kind the band
// has enough: promotions no longer take one from the stash (convoy/progression.js reads `standard`), the free loadout is the model of it they
// took most often, and allies whose class carries that kind carry it too (src/efc/99c-efc-loya-standard.js reads `c.arms.issue`).
// Bought and bartered guns do not count, nor does Quick raid loot (it never reaches the band's stash). Pure, no DOM except standardSection.
import {GEAR} from 'pp/band/troops.js';
import {logEvent} from 'pp/shared/campaign/state.js';
import {gearOf} from './spoils.js';

export const NEED = 8;
/** The kinds that can become standard: {name: how the band speaks of it, model: the game's gun when no model was noted (older saves)}.
 * Not in it: what only convoys carry (PKM, RPG-7, ATGM), attachments and armour, which stay scarce. */
export const KINDS = {
  ak74: {name: 'AK-74 and older rifles', model: ['w_ak47', 'AK-47']},
  ak74m: {name: 'AK-74M and modern rifles', model: ['w_ak74m', 'AK-74M']},
  ak15k: {name: 'AK-15K', model: ['w_ak15k', 'AK-15K']},
  smg: {name: 'Submachine guns', model: ['w_mp5', 'MP5']},
  shotgun: {name: 'Shotguns', model: ['w_rem870', 'Remington 870']},
  rpk: {name: 'RPK and light machine guns', model: ['w_rpk', 'RPK']},
  hunting: {name: 'Bolt-action rifles', model: ['w_mosin', 'Mosin-Nagant']},
  svd: {name: 'SVD', model: ['w_svd', 'SVD']},
  mk14: {name: 'Mk 14 EBR', model: ['w_mk14', 'Mk 14 EBR']},
};
/** The free rifle of the first morning, always there to go back to. */
export const FIRST_GUN = ['w_mosin', 'Mosin-Nagant'];
/** Too heavy a thing to hand to everybody, however many were taken. */
const NOT_ISSUED = ['w_m82'];

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const count = n => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
export const newArms = () => ({taken: {}, models: {}, carry: null, issue: null});

/** Is this kind standard issue now? */
export const isStandard = (c, kind) => !!KINDS[kind] && (c.arms?.taken[kind] || 0) >= NEED;
/** The standard kinds, the most stolen first. */
export const standardKinds = c =>
  Object.keys(KINDS)
    .filter(k => isStandard(c, k))
    .sort((a, b) => c.arms.taken[b] - c.arms.taken[a]);
/** The model of a kind the band took most often: [game item id, name]. */
export function modelOf(c, kind) {
  const best = Object.entries(c.arms.models)
    .filter(([id, m]) => m.kind === kind && !NOT_ISSUED.includes(id))
    .sort(([, a], [, b]) => b.n - a.n)[0];
  return best ? [best[0], best[1].name] : KINDS[kind].model;
}
/** Every model of a kind the band took, the most taken first: [[game item id, name, how many]]; the kind's own when none was noted. */
export function modelsOf(c, kind) {
  const all = Object.entries(c.arms.models)
    .filter(([id, m]) => m.kind === kind && !NOT_ISSUED.includes(id))
    .sort(([, a], [, b]) => b.n - a.n)
    .map(([id, m]) => [id, m.name, m.n]);
  return all.length ? all : [[...KINDS[kind].model, 1]];
}
/** What the free loadout can carry: the standard kinds' models, then the Mosin. */
export function choices(c) {
  const out = standardKinds(c).map(k => modelOf(c, k));
  return out.some(([id]) => id === FIRST_GUN[0]) ? out : [...out, FIRST_GUN];
}
/** The gun of the free loadout now: the player's pick while it is still offered, else the kind stolen most. */
export const carried = c => choices(c).find(([id]) => id === c.arms.carry) || choices(c)[0];
/** What the game page reads from the save: {gun: item id, or null for the Mosin, guns: {kind: item id}}, or null with nothing standard. */
function issue(c) {
  const kinds = standardKinds(c),
    gun = carried(c)[0];
  c.arms.issue = kinds.length ? {gun: gun === FIRST_GUN[0] ? null : gun, guns: Object.fromEntries(kinds.map(k => [k, modelOf(c, k)[0]]))} : null;
}
export function carry(c, id) {
  c.arms.carry = choices(c).some(([g]) => g === id) ? id : null;
  issue(c);
}

/** A save's own, repaired. An older save starts from what it can still show: the guns its ledger says were taken, or those it holds. */
export function cleanArms(raw, c) {
  const a = (c.arms = newArms());
  if (isObj(raw) && isObj(raw.taken)) {
    for (const k of Object.keys(KINDS)) if (count(raw.taken[k])) a.taken[k] = count(raw.taken[k]);
    for (const [id, m] of Object.entries(isObj(raw.models) ? raw.models : {}))
      if (/^w_\w+$/.test(id) && isObj(m) && KINDS[m.kind] && count(m.n)) a.models[id] = {kind: m.kind, name: (typeof m.name === 'string' && m.name || id).slice(0, 40), n: count(m.n)};
    if (typeof raw.carry === 'string') a.carry = raw.carry;
  } else {
    for (const e of c.ledger || []) if (KINDS[e.gear] && !/barter$|^the trader$/.test(e.from)) a.taken[e.gear] = (a.taken[e.gear] || 0) + count(e.n);
    for (const k of Object.keys(KINDS)) if (count(c.stash[k]) > (a.taken[k] || 0)) a.taken[k] = count(c.stash[k]);
  }
  issue(c);
  return a;
}

/** The models among the items a raid brought home (bridge.js): {game item id: {name, n}}. */
export function gunsIn(...lists) {
  const out = {};
  for (const e of lists.flatMap(l => (Array.isArray(l) ? l : []))) {
    if (e?.kind !== 'weapon' || !KINDS[gearOf(e)]) continue;
    out[e.id] ||= {kind: gearOf(e), name: String(e.name || e.id), n: 0};
    out[e.id].n++;
  }
  return out;
}

/** A settled fight's guns join the count (encounter.js settle, after its own log entry). A kind that reaches NEED is said once in the field log. */
export function countGuns(c, {loot, cargo, guns} = {}) {
  const was = standardKinds(c);
  for (const bag of [loot, cargo]) for (const [g, n] of Object.entries(bag || {})) if (KINDS[g] && count(n)) c.arms.taken[g] = (c.arms.taken[g] || 0) + count(n);
  for (const [id, m] of Object.entries(isObj(guns) ? guns : {})) {
    if (!isObj(m) || !KINDS[m.kind] || !count(m.n)) continue;
    c.arms.models[id] ||= {kind: m.kind, name: m.name, n: 0};
    c.arms.models[id].n += count(m.n);
  }
  issue(c);
  for (const k of standardKinds(c)) if (!was.includes(k)) logEvent(c, {kind: 'standard', gear: k, text: standardLine(c, k)});
}
/** "The band lifts the M4: ..." */
const standardLine = (c, k) =>
  `The band lifts the ${modelOf(c, k)[1]}. ${c.arms.taken[k]} of its kind taken from the Occupier: ${KINDS[k].name} are standard issue now. Promotions no longer use one up.`;

/** What the raid report says after the last raid: a kind that has just become standard, else how far the kinds it brought are. */
export function standardNews(c, resultSeq) {
  const e = c.log.filter(x => x.kind === 'standard' && x.seq > resultSeq);
  return e.map(x => x.text).join(' ') || null;
}

/** The band panel's part: how many of each kind were taken, and which standard gun the free loadout carries. */
export function standardSection({el, c, save, refresh, toast}) {
  const kinds = Object.keys(KINDS)
      .filter(k => c.arms.taken[k])
      .sort((a, b) => c.arms.taken[b] - c.arms.taken[a]),
    now = carried(c)[0],
    pick = choices(c);
  return [
    el('h3', {}, 'Standard issue'),
    el('p', {class: 'note'}, `Bring home ${NEED} guns of one kind and it is standard: promotions no longer use one up, and your people carry it.`),
    kinds.length
      ? el(
          'ul',
          {id: 'standard-kinds', class: 'stash-list'},
          kinds.map(k => {
            const top = Object.values(c.arms.models).some(m => m.kind === k) ? `, mostly ${modelOf(c, k)[1]}` : '';
            return el('li', {'data-kind': k}, KINDS[k].name, el('small', {class: 'from'}, isStandard(c, k) ? `Standard issue, ${c.arms.taken[k]} taken${top}` : `${c.arms.taken[k]} of ${NEED} taken${top}`));
          }),
        )
      : el('p', {class: 'note'}, 'No guns taken yet.'),
    pick.length > 1 ? el('p', {class: 'note'}, 'The free loadout, and an empty rifle slot on a raid, carry:') : null,
    pick.length > 1
      ? el(
          'div',
          {class: 'kit-buttons', id: 'standard-carry', role: 'group', 'aria-label': 'Gun of the free loadout'},
          pick.map(([id, name]) =>
            el(
              'button',
              {
                'data-gun': id,
                'aria-pressed': String(id === now),
                onclick: () => {
                  carry(c, id);
                  save();
                  refresh();
                  toast(`The free loadout carries the ${name}.`);
                },
              },
              name,
            ),
          ),
        )
      : null,
  ];
}
