// LoYa: large battles in the campaign (docs/loya/LARGE-BATTLES.md, SC7; Vincent, 24 Dec 2026: "Execute the entire plan"). The whole rule is here:
// which fights are large, how many stand on each side, who comes, and what the dead cost. The game page only reacts to `op.large`
// (src/efc/99ze-efc-loya-large.js). OFF until the second processor core has been measured on a real PC (SC5): then set LARGE.on to true.
// A developer row in the game's settings turns it on or off for one browser, whatever LARGE.on says: localStorage 'loya-large' = 'on' or 'off'. Pure data, no DOM.
import {SETTLEMENTS, byId, trueName} from 'pp/map/island.js';
import {counterTarget, sendsVolunteers} from 'pp/shared/campaign/territory.js';
import {CITY} from './districts.js';
import {cityState} from './yantov.js';
import {moodOf} from './moods.js';
import {NEWCOMERS} from './people.js';
import {NAMES} from 'pp/convoy/roster.js';

export const LARGE = {
  on: false, // THE switch
  // which fights are large, each with its size; take one out and it is an ordinary raid again
  fights: {city: 'front', fort: 'large', hold: 'large', column: 'large'},
  // rebels besides you and your four, Occupiers at once, Occupiers in all: EFC_BATTLE_SIZES in src/efc/99z-efc-loya-battles.js (test-loya-large.mjs compares them)
  sizes: {heavy: {more: 5, foes: 24, men: 48}, large: {more: 15, foes: 32, men: 68}, huge: {more: 25, foes: 44, men: 90}, front: {more: 55, foes: 90, men: 180}},
  // Yantov: five freed places send about 50 people, so everybody of both sides is there at once and nobody comes later. The size's own 180 would be three to
  // each of them; this is what the battle had as Huge, and a weakened garrison goes down to `least`
  total: {city: {men: 90, least: 44}},
  places: 2, // late in the war: this many places you freed must send people, or the fight is an ordinary raid
  tier: 3, // the Occupation response from which a counter-attack on a town is large
  each: {afraid: 4, watching: 7, with: 10, ready: 10}, // how many come from one place, by its mood (loya/moods.js); none where the doors are shut
  least: 3, // ... however many of them fell: a lost battle never ends a campaign
  squad: 5, // people of one place who stand together
  reserve: 2, // an attack: up to this many times the rebels who start in it; those over the first wave come as others fall. A defence has the first wave only
  dead: true, // a volunteer who falls is gone for good; false: they come home hurt, and nobody hears of it
  refill: 24, // campaign hours until one more person of a place that lost some is ready to come
  full: {[CITY]: 13, 'fort-orion': 40}, // the men a place has when its battle has all of them; with fewer left, fewer come, never less than stand there at once
};
export const LARGE_KEY = 'loya-large';
export function largeOn() {
  try {
    const own = localStorage.getItem(LARGE_KEY); // this browser's own choice, else what the game ships with
    return own ? own === 'on' : LARGE.on;
  } catch {
    return LARGE.on;
  }
}

const now = c => c.world.clock.day * 24 + c.world.clock.hour;
const since = (c, s) => c.world.settlements[s.id]?.taken ?? 0;
/** The places you freed that send people, the first freed first (Lithia and Vrisi were never taken, as in cityVolunteers), the one defended before all. */
const senders = (c, first) =>
  SETTLEMENTS.filter(s => s.id !== CITY && s.faction !== 'resistance' && sendsVolunteers(c, s)).sort((a, b) => (b.id === first) - (a.id === first) || since(c, a) - since(c, b));

/** Of the people of a place who would come, how many are dead and not replaced yet. */
function missing(c, id) {
  const f = c.world.settlements[id]?.fell;
  return f ? Math.max(0, f.n - Math.floor((now(c) - f.at) / LARGE.refill)) : 0;
}
/** One of them died in a large battle (loya/fallen.js bury). */
export function mourn(c, id) {
  (c.world.settlements[id] ||= {}).fell = {n: Math.min(LARGE.each.with, missing(c, id) + 1), at: now(c)};
}

/** The people of one place, each with an id of their own that stays theirs ('from-myrtia-7' is the seventh name there), none who died. */
function peopleFrom(c, s) {
  const n = Math.max(LARGE.least, (LARGE.each[moodOf(c, s)] || 0) - missing(c, s.id)),
    band = new Set(Object.entries(c.band.fighters).map(([id, f]) => f.name || NAMES[id] || id)),
    dead = new Set((c.band.fallen || []).filter(f => f.home === s.id).map(f => f.name));
  let i = c.seed >>> 0;
  for (const ch of `${s.id}+`) i = (Math.imul(i, 31) + ch.charCodeAt(0)) >>> 0;
  const all = NEWCOMERS.map((_, k) => (i + k) % NEWCOMERS.length).filter(k => !band.has(NEWCOMERS[k])),
    fresh = all.filter(k => !dead.has(NEWCOMERS[k]));
  return [...fresh, ...all.filter(k => !fresh.includes(k))].slice(0, n).map(k => ({id: `from-${s.id}-${k + 1}`, name: NEWCOMERS[k], from: trueName(s.id), class: 'volunteer', level: 1}));
}
/** Their trades, in turn: the ones of the test battles (EFC_BATTLE_CLASSES, 99z). */
const TRADES = ['machinegunner', 'veteran', 'grenadier', 'medic', 'antiarmour', 'marksman', 'rifleman', 'engineer', 'breacher', 'rifleman'];
/** Everybody who comes, in the order they step in: five of each place, then the next five of each. */
function roster(c, first, most) {
  const L = senders(c, first).map(s => peopleFrom(c, s)),
    out = [];
  for (let at = 0; L.some(p => p.length > at); at += LARGE.squad) for (const p of L) out.push(...p.slice(at, at + LARGE.squad));
  return out.slice(0, most).map((v, i) => ({...v, class: TRADES[i % TRADES.length]}));
}

/** Which of the four this fight is, or null: an encounter (shared/campaign/contacts.js) or a deployment. */
function kindOf(c, e) {
  const v = e.variant || {},
    to = counterTarget(e.source);
  if (v.scout) return null;
  if (to) return ['town', 'base'].includes(byId(to).kind) && (v.response?.tier ?? 0) >= LARGE.tier ? 'hold' : null;
  if (v.convoy) return v.convoy.vehicles?.includes('humvee') ? 'column' : null;
  if (v.settlement?.intent !== 'capture') return null;
  return e.source === 'fort-orion' ? 'fort' : e.source === CITY && cityState(c).left === 1 && !cityState(c).waitingFor.length ? 'city' : null;
}
/**
 * The large battle this fight is, or null for an ordinary raid: {kind, size, more, foes: at once; men: the Occupiers in all; people: every
 * volunteer who comes, the first `more` of them from the start}. The same for as long as the campaign stands still.
 */
export function largeFight(c, e) {
  if (!largeOn() || !e) return null;
  const kind = kindOf(c, e),
    size = LARGE.fights[kind],
    S = LARGE.sizes[size],
    to = counterTarget(e.source);
  if (!S || senders(c).length < LARGE.places || (e.fighters && e.fighters.length < 2)) return null;
  const v = e.variant.settlement,
    T = LARGE.total[kind] || {men: S?.men, least: S?.foes},
    left = v && LARGE.full[e.source] ? ((v.garrison | 0) + (v.militia | 0)) / LARGE.full[e.source] : 1;
  const men = Math.max(T.least, Math.round(T.men * Math.min(1, left)));
  return {
    kind,
    size,
    more: S.more,
    foes: Math.min(S.foes, men),
    men,
    people: roster(c, to, S.more * (kind === 'hold' ? 1 : LARGE.reserve)),
  };
}

/** The band sets out: what the result will be measured against stays with the deployment, whatever the switch says by then. Returns the battle or null. */
export function markLarge(c) {
  const L = largeFight(c, c.deployment);
  if (L) (c.deployment.variant ||= {}).large = {kind: L.kind, men: L.men};
  return L;
}

const listed = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
/** The encounter panel's lines: "Large battle: 55 rebels against 90 Occupiers." `allies`: how many of your own go in beside you. */
export function largeLines(c, e, allies) {
  const L = largeFight(c, e);
  if (!L) return [];
  const own = 1 + allies,
    from = [...new Set(L.people.map(p => p.from))];
  return [
    `Large battle: ${own + L.people.length} rebels against ${L.men} Occupiers.`,
    L.people.length > L.more || L.men > L.foes
      ? `At most ${own + Math.min(L.more, L.people.length)} and ${L.foes} of them fight at once, fewer on a slower computer. The rest come later.`
      : 'All of them fight at once, fewer on a slower computer.',
    `${listed(from)} send${from.length > 1 ? '' : 's'} ${L.people.length} volunteers.${LARGE.dead ? ' Whoever of them falls is gone for good.' : ''}`,
  ];
}
