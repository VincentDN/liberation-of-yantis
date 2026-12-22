// LoYa: can the band be there in time? (docs/loya/GREATEST.md W55). When a column marches on a freed place the map says when it gets there,
// when the place falls and how long the band needs, from the same roads and the same steps the world itself moves everybody with
// (shared/campaign/nav.js, territory.js). It changes no rule. "Too late" really is: both go at the same pace, so a band that could still cut
// the column off on its way could also be at the place before it falls. Pure, no DOM.
import {byId, trueName} from 'pp/map/island.js';
import {advance, findPath} from 'pp/shared/campaign/nav.js';
import {HOLD_RANGE, SIEGE_HOURS} from 'pp/shared/campaign/territory.js';
import {HOURS_PER_SECOND} from 'pp/shared/campaign/world.js';

const STEP = 0.1; // map seconds
const now = c => c.world.clock.day * 24 + c.world.clock.hour;
const near = (p, s) => Math.hypot(p.x - s.x, p.z - s.z) <= HOLD_RANGE;

/** Campaign hours a party needs along its route, up to where `there` is true (or its end). */
function hoursAlong(nav, {x, z, route}, there = () => false) {
  const p = {x, z, route: {points: route.points, leg: route.leg || 0}};
  let t = 0;
  while (!there(p)) {
    t += STEP;
    if (advance(nav, p, STEP)) break;
  }
  return t * HOURS_PER_SECOND;
}

/**
 * The column whose place falls first, or null: {target, name, prepared, state, arrives, falls, needs, verdict}. Hours from now; `needs` is null when no
 * road leads there. verdict: 'there', 'first' (before the column), 'siege' (before the place falls), 'late' or 'unknown'.
 */
export function relief(c, nav, band = c.world.party) {
  const out = [];
  for (const a of Object.values(c.world.counterattacks || {})) {
    const s = byId(a.target);
    if (!s || !['marching', 'besieging'].includes(a.state)) continue;
    const route = a.route || (a.state === 'marching' ? findPath(nav, a, s) : null),
      arrives = a.state === 'marching' && route ? hoursAlong(nav, {x: a.x, z: a.z, route}) : 0;
    out.push({a, s, arrives, falls: a.state === 'marching' ? arrives + SIEGE_HOURS : Math.max(0, (a.arrived ?? now(c)) + SIEGE_HOURS - now(c))});
  }
  const first = out.sort((p, q) => p.falls - q.falls)[0];
  if (!first) return null;
  const {a, s, arrives, falls} = first,
    route = near(band, s) ? null : findPath(nav, band, s),
    needs = near(band, s) ? 0 : route ? hoursAlong(nav, {x: band.x, z: band.z, route}, p => near(p, s)) : null;
  const verdict = near(band, s) ? 'there' : needs === null ? 'unknown' : needs >= falls ? 'late' : needs <= arrives ? 'first' : 'siege';
  return {target: a.target, name: trueName(a.target), prepared: !!a.prepared, state: a.state, arrives, falls, needs, verdict};
}

const hours = h => (h <= 1 ? 'an hour' : `${h} hours`);
const up = h => hours(Math.ceil(h)), // what the band needs, never promised shorter than it is
  down = h => (h < 1 ? 'less than an hour' : hours(Math.floor(h))); // and what is left, never longer

/** The same in words: what the column does, and what the band can do about it. */
export function reliefText(r) {
  if (!r) return '';
  const siege = r.state === 'besieging',
    column = siege
      ? `${r.name} is under siege. Without the band it falls in ${down(r.falls)}.`
      : `An Occupier column is marching to retake ${r.name} and gets there in ${r.arrives < 1 ? 'less than an hour' : `about ${down(r.arrives)}`}.`;
  const band = {
    there: siege ? 'The band is there.' : r.prepared ? 'The band is there and has dug in.' : 'The band is there to meet it.',
    first: `The band can be there first to defend it, in about ${up(r.needs)}.`,
    siege: siege
      ? `The band can still be there in time, in about ${up(r.needs)}.`
      : `The band needs about ${up(r.needs)}: after the column, but before the place falls. Go now.`,
    late: `The band needs about ${up(r.needs)}${siege ? '' : `, and the place falls in about ${Math.floor(r.falls)}`}: it cannot be there in time.`,
    unknown: '',
  }[r.verdict];
  return `${column} ${band}`.trim();
}
