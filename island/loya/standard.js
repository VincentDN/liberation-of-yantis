// LoYa (GREATEST.md W13; Vincent's yes 22 Dec 2026): the guns the band steals most become its standard issue, as weapons unlock in Antistasi.
// Every gun brought home is counted by its kind (band/troops.js GEAR, as loya/spoils.js reads it), spent or not. At NEED of one kind the band
// has enough: promotions no longer take one from the stash (convoy/progression.js reads `standard`), the free loadout is the model of it they
// took most often, and allies whose class carries that kind carry it too (src/efc/99c-efc-loya-standard.js reads `c.arms.issue`).
// Bought and bartered guns do not count, nor does Quick raid loot (it never reaches the band's stash). Pure, no DOM except standardSection.
import {GEAR} from 'pp/band/troops.js';
import {logEvent} from 'pp/shared/campaign/state.js';
import {buildOf, gearOf} from './spoils.js';

export const NEED = 8;
/** Nearly every man of the Occupier's carries a plain AKMS now, so of those it takes more (GUNS.md, FG4); the number is not Vincent's yet. */
const NEED_OF = {ak74: 16};
export const needOf = kind => NEED_OF[kind] || NEED;
/** The kinds that can become standard: {name: how the band speaks of it, model: the game's gun when no model was noted (older saves)}.
 * Not in it: what only convoys carry (PKM, RPG-7, ATGM), attachments and armour, which stay scarce. */
export const KINDS = {
  ak74: {name: 'AKMS and older rifles', model: ['w_ak47', 'AKMS']},
  ak74m: {name: 'Railed AKMS', model: ['w_ak74m', 'Railed AKMS']},
  ak15k: {name: 'AK-15K', model: ['w_ak15k', 'AK-15K']},
  smg: {name: 'Submachine guns', model: ['w_mp5', 'MP5']},
  shotgun: {name: 'Shotguns', model: ['w_rem870', 'Remington 870']},
  rpk: {name: 'Light machine guns', model: ['w_rpk', 'Super Heavy AKMS']},
  hunting: {name: 'Bolt-action rifles', model: ['w_mosin', 'Mosin-Nagant']},
  svd: {name: 'Scoped Mosins', model: ['w_svd', 'Scoped Mosin']},
  mk14: {name: 'Heavy Mosins', model: ['w_mk14', 'Heavy Mosin']},
};
/** The free rifle of the first morning, always there to go back to. */
export const FIRST_GUN = ['w_mosin', 'Mosin-Nagant'];
/** The guns the game still has, by the names it gives them (src/efc/18q, 18r). A save's other models went on 1 Jan 2027 and count as their kind's own. */
const MODELS = {
  ...Object.fromEntries(Object.values(KINDS).map(k => k.model)),
  w_draco: 'Draco',
  w_stg44: 'StG 44',
  w_ppsh41: 'PPSh-41',
  w_vector: 'Vector',
  w_m82: 'Barrett M82',
  w_m4: 'M4A1',
  w_sak21: 'SAK-21',
  w_spas12: 'SPAS-12',
};
/** Too heavy a thing to hand to everybody, however many were taken. */
const NOT_ISSUED = ['w_m82'];

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const count = n => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
export const newArms = () => ({taken: {}, models: {}, carry: null, issue: null, kept: []});

/** Is this kind standard issue now? */
export const isStandard = (c, kind) => !!KINDS[kind] && ((c.arms?.taken[kind] || 0) >= needOf(kind) || !!c.arms?.kept?.includes(kind));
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

/** So many more guns of a model in the band's count; a model that is gone is its kind's own. */
function note(a, id, m) {
  const k = MODELS[id] ? id : KINDS[m.kind].model[0];
  a.models[k] ||= {kind: m.kind, name: MODELS[k], n: 0};
  a.models[k].n += count(m.n);
}

/** A save's own, repaired. An older save starts from what it can still show: the guns its ledger says were taken, or those it holds. */
export function cleanArms(raw, c) {
  const a = (c.arms = newArms());
  if (isObj(raw) && isObj(raw.taken)) {
    for (const k of Object.keys(KINDS)) if (count(raw.taken[k])) a.taken[k] = count(raw.taken[k]);
    for (const [id, m] of Object.entries(isObj(raw.models) ? raw.models : {}))
      if (/^w_\w+$/.test(id) && isObj(m) && KINDS[m.kind] && count(m.n)) note(a, id, m);
    if (typeof raw.carry === 'string') a.carry = MODELS[raw.carry] ? raw.carry : KINDS[raw.models?.[raw.carry]?.kind]?.model[0] || null;
    // what was standard stays standard, whatever it takes today
    a.kept = Object.keys(KINDS).filter(k => a.taken[k] < needOf(k) && ((isObj(raw.issue) && isObj(raw.issue.guns) && raw.issue.guns[k]) || (Array.isArray(raw.kept) && raw.kept.includes(k))));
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
    const id = buildOf(e);
    out[id] ||= {kind: gearOf(e), name: MODELS[id] || String(e.name || id), n: 0};
    out[id].n++;
  }
  return out;
}

/** A settled fight's guns join the count (encounter.js settle, after its own log entry). A kind that reaches NEED is said once in the field log. */
export function countGuns(c, {loot, cargo, guns} = {}) {
  const was = standardKinds(c);
  for (const bag of [loot, cargo]) for (const [g, n] of Object.entries(bag || {})) if (KINDS[g] && count(n)) c.arms.taken[g] = (c.arms.taken[g] || 0) + count(n);
  for (const [id, m] of Object.entries(isObj(guns) ? guns : {})) {
    if (!isObj(m) || !KINDS[m.kind] || !count(m.n)) continue;
    note(c.arms, id, m);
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
    el('p', {class: 'note'}, `Bring home ${NEED} guns of one kind (${NEED_OF.ak74} of the plain AKMS) and it is standard: promotions no longer use one up, and your people carry it.`),
    kinds.length
      ? el(
          'ul',
          {id: 'standard-kinds', class: 'stash-list'},
          kinds.map(k => {
            const top = Object.values(c.arms.models).some(m => m.kind === k) ? `, mostly ${modelOf(c, k)[1]}` : '';
            return el('li', {'data-kind': k}, KINDS[k].name, el('small', {class: 'from'}, isStandard(c, k) ? `Standard issue, ${c.arms.taken[k]} taken${top}` : `${c.arms.taken[k]} of ${needOf(k)} taken${top}`));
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
