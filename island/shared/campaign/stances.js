// What the band can do when it meets the enemy (WP-W8), besides attacking at once or leaving: prepare an ambush (two
// campaign hours digging in, then the fight starts with sandbags in front of every fighter), or, caught by hunters,
// withdraw and leave a rearguard (no mission: the band gets away, the rearguard comes back wounded, the hunters are
// thrown back to their post and rest before they hunt again). Hunters who have caught the band cannot simply be left.
// LoYa (W70): a band waiting in a freed place digs in there before the column that marches on it arrives.
// Pure, no DOM.
import {logEvent} from './state.js';
import {passTime} from './contacts.js';
import {HEAL_WOUNDED} from './encounter.js';

export const PREPARE_HOURS = 2;
export const HUNTER_REST_HOURS = 12;
/** LoYa: scattering (nobody fit to hold the rear): the share of every stash stack left behind, and how long the hunters stay away. */
export const SCATTER_LOSS = 1 / 3,
  SCATTER_REST_HOURS = 24; // a wound's healing time, so the band can be on its feet again before they come back

/**
 * Which choices a contact offers. Hunters on the hunt have caught the band: no leaving, a rearguard instead (hunters
 * waiting at their post can be walked away from); with nobody `fit` to hold the rear, the band scatters. Ambushes can be prepared against convoys and hunters,
 * and (LoYa, W87) against a `patrol`: everyone who walks a road.
 */
export const stancesFor = (kind, {caught = kind === 'hunters', fit = 1, patrol = false} = {}) => ({
  prepare: kind === 'convoy' || kind === 'hunters' || patrol,
  rearguard: kind === 'hunters' && caught && fit > 0,
  scatter: kind === 'hunters' && caught && !fit, // LoYa: with nobody fit there was no choice left at all, and the campaign ended there
  leave: !(kind === 'hunters' && caught),
});

/** Have these hunters caught the band (are they on the hunt)? */
export const caughtBy = (c, sourceId) => !!c.world.hunters?.[sourceId]?.hunting;

/** Two hours to dig in: the clock moves on (wounds heal) and the fight will start from prepared positions. */
export function prepare(c, e) {
  passTime(c, PREPARE_HOURS);
  e.variant = {...e.variant, prepared: true};
  logEvent(c, {kind: 'prepare', encounter: e.id, source: e.source, hours: PREPARE_HOURS});
  return e;
}

/**
 * LoYa (W70): can the band dig in at the freed place it stands in, before the column is there? `due` is that column as the map tells it
 * (relief() in loya/relief.js: the band is there, the column still on its way and at least PREPARE_HOURS off). Once is enough.
 */
export const canDigIn = (c, due) =>
  due?.verdict === 'there' && due.state === 'marching' && due.arrives >= PREPARE_HOURS && !c.world.counterattacks[due.target]?.prepared;

/** Two hours of digging in at `target`; `skip(hours)` lets the world run meanwhile (world.js: the column comes closer). Returns what happened. */
export function digIn(c, target, skip) {
  const a = c.world.counterattacks[target],
    step = skip(PREPARE_HOURS);
  a.prepared = true;
  logEvent(c, {kind: 'dug-in', source: a.id, target, hours: PREPARE_HOURS});
  return step;
}

/** Does the band meet this column (a counterattack's id) in the place where it has dug in? `there`: is the band in that place? */
export const dugIn = (c, sourceId, there) => there && Object.values(c.world.counterattacks || {}).some(a => a.id === sourceId && a.prepared === true);

/** The hunters back at their post, resting for `hours` before they hunt again. */
function sendHome(c, sourceId, home, hours) {
  const k = c.world.clock,
    until = k.hour + hours;
  (c.world.hunters ||= {})[sourceId] = {
    x: home[0],
    z: home[1],
    hunting: false,
    rest: {day: k.day + Math.floor(until / 24), hour: until % 24},
  };
}

/**
 * LoYa: caught with nobody fit, the band scatters into the hills. The wounded get away and lose no healing time, but a third of every
 * stash stack stays behind (rounded down, so a single item is never lost), and the hunters carry it home: they rest SCATTER_REST_HOURS.
 * Returns {lost: {gear: n}, items: how many in all}.
 */
export function scatter(c, sourceId, home) {
  if (Object.values(c.band.fighters).some(f => !f.wounded)) throw new Error('Someone is still fit to hold the rear.');
  const lost = {};
  let items = 0;
  for (const [g, n] of Object.entries(c.stash)) {
    const l = Math.floor(n * SCATTER_LOSS + 1e-9);
    if (!l) continue;
    c.stash[g] = n - l;
    lost[g] = l;
    items += l;
  }
  sendHome(c, sourceId, home, SCATTER_REST_HOURS);
  logEvent(c, {kind: 'scatter', source: sourceId, lost, items});
  return {lost, items};
}

/**
 * Withdraw from hunters, leaving `rearguard` (a fit fighter id) to hold them: the rearguard is wounded, the hunters
 * go back to their post (`home`) and rest HUNTER_REST_HOURS before they hunt again. Returns the rearguard's id.
 */
export function withdrawWithRearguard(c, sourceId, rearguard, home) {
  const f = c.band.fighters[rearguard];
  if (!f) throw new Error(`no fighter ${rearguard}`);
  if (f.wounded) throw new Error(`${rearguard} is wounded and cannot hold the rear`);
  f.wounded = true;
  f.healIn = Math.max(f.healIn || 0, HEAL_WOUNDED);
  sendHome(c, sourceId, home, HUNTER_REST_HOURS);
  logEvent(c, {kind: 'rearguard', source: sourceId, fighter: rearguard});
  return rearguard;
}

/** Are these hunters resting after a rearguard action? */
export function resting(c, sourceId) {
  const r = c.world.hunters?.[sourceId]?.rest;
  if (!r) return false;
  return c.world.clock.day < r.day || (c.world.clock.day === r.day && c.world.clock.hour < r.hour);
}
