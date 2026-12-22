// Captured territory supplies recovery and recruits; the occupier sends a saved, interceptable column to retake it.
import {SETTLEMENTS, byId, trueName} from 'pp/map/island.js';
import {buildNav, findPath, advance} from './nav.js';
import {logEvent} from './state.js';
import {isSilent, silentUntil} from 'pp/loya/felt.js';
import {abandoned, isShut, mealsOf, stepMoods, volunteersOf} from 'pp/loya/moods.js';
const owner = (c, s) => c.world.settlements[s.id]?.owner || s.faction;
const hours = c => c.world.clock.day * 24 + c.world.clock.hour;
let fallbackNav;
export const COUNTER_DELAY = 24;
/** A freed place falls this many hours after the column reaches it, unless the band is within this many map units of it (loya/relief.js says so in advance). */
export const SIEGE_HOURS = 6;
export const HOLD_RANGE = 32;
/** LoYa (W39): the Occupier has one column out at a time, and the next leaves at least this many hours after the last one set out, so days
 * between defences are the band's own. Every column he has sent makes the next one COUNTER_WEARS hours slower to raise: two towns that fall in
 * turn cannot go on for ever. Partisan sent one for every freed place at once. */
export const COUNTER_EVERY = 72;
export const COUNTER_WEARS = 24;
const pause = (c, more = 0) => COUNTER_EVERY + COUNTER_WEARS * ((c.world.countersSent || 0) + more);
const OUT = ['marching', 'besieging'];
const dueAt = (c, s) => c.world.settlements[s.id]?.counterAt;
/** The freed places he still means to retake, the one that has waited longest first. */
const counterQueue = c =>
  SETTLEMENTS.filter(s => owner(c, s) === 'resistance' && Number.isFinite(dueAt(c, s)) && !c.world.counterattacks?.[s.id]).sort(
    (a, b) => dueAt(c, a) - dueAt(c, b),
  );
/** The freed place his next column goes for, or null while he is not ready to send one. */
function nextCounter(c, now) {
  if (now < (c.world.nextCounterAt ?? 0) || Object.values(c.world.counterattacks).some(a => OUT.includes(a.state))) return null;
  const s = counterQueue(c)[0];
  return s && dueAt(c, s) <= now ? s : null;
}
/** LoYa (W107): a place of theirs with men enough to send a column; one whose radio is silenced sends it once that is over (loya/felt.js). */
export const canSend = (c, s) => owner(c, s) === 'invader' && (c.world.settlements[s.id]?.garrison ?? s.garrison) >= 12;
/** The campaign hour a column sets out for freed place `id` as things stand (the raid report says it), or null when none will. */
export function counterDue(c, id) {
  const senders = SETTLEMENTS.filter(s => canSend(c, s)).map(s => silentUntil(c, s.id));
  let at = Math.max(c.world.nextCounterAt ?? 0, senders.length ? Math.min(...senders) : 0),
    n = 0;
  for (const s of counterQueue(c)) {
    at = Math.max(at, dueAt(c, s), hours(c));
    if (s.id === id) return at;
    at += pause(c, n++);
  }
  return null;
}

/** LoYa: the settlement a counterattack's id ('retake-myrtia') is about, or null. */
export const counterTarget = id => (/^retake-/.test(id || '') && byId(id.slice(7)) ? id.slice(7) : null);
/** LoYa: how a defence ended, in the band's own words (the map's report and the field log). */
export const defenceLine = (id, won) => (won ? `${trueName(id)} held. The Occupier's column is broken.` : `${trueName(id)} has fallen to the Occupier.`);

export function counterSource(c, id) {
  const a = Object.values(c.world.counterattacks || {}).find(a => a.id === id && ['marching', 'besieging'].includes(a.state));
  if (!a || !byId(a.target)) return null;
  return {name: `${trueName(a.target)} counterattack`, kind: 'counterattack', level: 'hilltop', strength: a.strength, target: a.target};
}

/** LoYa (W17): every free place where people live sends volunteers: the villages, and the towns and the fort you free. Not the camp, and nobody comes from
 * a place that has shut its doors (W15: how many come follows its mood, loya/moods.js). */
export const sendsVolunteers = (c, s) => owner(c, s) === 'resistance' && s.kind !== 'camp' && !isShut(c, s);
/** LoYa (W17): who waits where this week: [{id, name, recruits, food}], the places with nobody left are out. */
export const waitingVolunteers = c =>
  SETTLEMENTS.filter(s => sendsVolunteers(c, s))
    .map(s => ({id: s.id, name: trueName(s.id), recruits: provisions(c, s).recruits, food: provisions(c, s).food}))
    .filter(p => p.recruits > 0);

/** Weekly food and volunteers belong to the settlement, not to repeated visits or captures. */
export function provisions(c, s) {
  const state = (c.world.settlements[s.id] ||= {});
  const week = Math.floor((c.world.clock.day - 1) / 7);
  if (!state.provisions || state.provisions.week !== week)
    state.provisions = {
      week,
      food: owner(c, s) === 'resistance' ? mealsOf(c, s) : 0,
      recruits: sendsVolunteers(c, s) ? volunteersOf(c, s) : 0,
    };
  // LoYa (W17): nobody left although nobody ever joined from here: this week was counted before the place sent volunteers (an older save)
  else if (!state.provisions.recruits && !state.recruited && sendsVolunteers(c, s)) state.provisions.recruits = volunteersOf(c, s);
  return state.provisions;
}
export function mealBonus(c, s, hoursRested) {
  if (owner(c, s) === 'invader' || s.kind === 'camp' || isShut(c, s)) return 0;
  const stock = provisions(c, s),
    meals = Math.min(stock.food, Math.floor(hoursRested / 12));
  stock.food -= meals;
  return meals * 6; // six additional hours of wound recovery per meal; world time is unchanged
}

/** Fixed-step movement. A band present at the target can fight; an undefended seat falls after a six-hour siege. */
export function stepTerritory(c, {dt, nav = null, party = c.world.party} = {}) {
  const events = stepMoods(c, party), // LoYa (W15)
    now = hours(c);
  c.world.counterattacks ||= {};
  const next = nextCounter(c, now);
  for (const s of SETTLEMENTS) {
    const state = c.world.settlements[s.id];
    if (!state || owner(c, s) !== 'resistance' || !Number.isFinite(state.counterAt)) continue;
    let a = c.world.counterattacks[s.id];
    if (s === next) {
      const from = SETTLEMENTS.filter(p => canSend(c, p) && !isSilent(c, p.id)).sort(
        (a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z),
      )[0];
      if (!from) continue;
      nav ||= fallbackNav ||= buildNav();
      const route = findPath(nav, from, s);
      if (!route) {
        state.counterAt = now + 24;
        continue;
      }
      const home = (c.world.settlements[from.id] ||= {});
      const strength = Math.min(24, Math.floor((home.garrison ?? from.garrison) / 2));
      home.garrison = (home.garrison ?? from.garrison) - strength;
      a = c.world.counterattacks[s.id] = {
        id: `retake-${s.id}`,
        target: s.id,
        from: from.id,
        strength,
        x: from.x,
        z: from.z,
        route: {...route, leg: 0},
        state: 'marching',
      };
      c.world.nextCounterAt = now + pause(c);
      c.world.countersSent = (c.world.countersSent || 0) + 1;
      c.world.parties = c.world.parties.filter(p => p.id !== a.id);
      logEvent(c, {kind: 'counterattack-out', source: a.id, target: s.id, from: from.id, strength});
      events.push({kind: 'out', target: s.id});
    }
    if (!a || !OUT.includes(a.state)) continue;
    if (a.state === 'marching') {
      nav ||= fallbackNav ||= buildNav();
      if (!a.route) a.route = findPath(nav, a, s);
      if (a.route && !Number.isInteger(a.route.leg)) a.route.leg = 0;
      if (a.route && advance(nav, a, dt)) {
        a.state = 'besieging';
        a.arrived = now;
        events.push({kind: 'siege', target: s.id});
      }
    }
    if (a.state === 'besieging' && now - (a.arrived ?? now) >= SIEGE_HOURS && (!party || Math.hypot(party.x - s.x, party.z - s.z) > HOLD_RANGE)) {
      state.owner = 'invader';
      state.garrison = a.strength;
      state.militia = 0;
      delete state.counterAt;
      a.state = 'retaken';
      c.world.parties = c.world.parties.filter(p => p.id !== s.id);
      abandoned(c, s); // LoYa (W15)
      logEvent(c, {kind: 'retaken', source: a.id, target: s.id});
      events.push({kind: 'retaken', target: s.id});
    }
  }
  return events;
}
