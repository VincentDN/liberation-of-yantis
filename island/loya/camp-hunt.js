// LoYa: the occupier looks for the camp himself (docs/loya/GREATEST.md W31; Vincent's yes 22 Dec 2026). Until then hunters came to the camp
// only while they were chasing the band there, so a camp left alone was safe for good.
//  Looking: he gathers clues, slowly by himself, faster while the heat is high, and by every fight near the camp. The band hears of it:
//   questions in the villages, then patrols in the hills, long before he knows.
//  He knows: one of the hunter columns (raised again if both were beaten) gets ready for a day, then marches on the camp. That is a day and a
//   half at least, and a rest that was going on when he found it does not eat into it. He waits while a counterattack is on the march or
//   nobody is fit.
//  The band's answers: be there and fight (the camp defence, camp.js), beat the column on its way, move the camp in time (he finds cold
//   ashes), let the column see the band and lose it far from the camp, or win a raid far away while the column is getting ready.
//  If nobody comes, the camp's guard holds GUARD_HOURS, then the camp is overrun as Partisan's rule has it (shared/campaign/defence.js); the
//   band, being elsewhere, stays where it is.
// The state is c.world.campHunt. Pure, no DOM. The world runs it (shared/campaign/world.js), hunt.js sentTo() tells the column where to go.
import {SETTLEMENTS, byId, trueName} from 'pp/map/island.js';
import {isGone, ownerOf, sourceInText} from 'pp/shared/campaign/contacts.js';
import {COLUMNS} from 'pp/shared/campaign/hunt.js';
import {campOf, overrun, rebuildingFor, CAMP_RANGE, FIRST_CAMP, HOME_SPEED} from 'pp/shared/campaign/defence.js';
import {logEvent} from 'pp/shared/campaign/state.js';
import {campName} from './camp.js';
import {isShut, isWarm} from './moods.js';

/** Every number of the rule in one place. Claude's choices, not yet confirmed by Vincent. */
export const HUNT = {
  graceHours: 96, // the first days of a campaign: he does not know there is a camp to look for
  perDay: 4, // clues a day by himself; he knows at 100
  perHeat: 0.12, // and this much more a day for every point of heat
  shutTalks: 0.25, // each place that has shut its doors to the band talks: this much faster, `talkers` places at most
  talkers: 2,
  warmHush: 0.75, // a place that is with the band, within `hush` of the camp, sends them the wrong way: this much of the speed
  hush: 200,
  warnEarly: 15, // clues earlier that the band hears of it, when any place is with it
  nearFight: 10, // a fight within `near` map units of the camp
  near: 170,
  asking: 40, // clues at which the band hears of questions in the villages
  searching: 70, // and of patrols in the hills
  gatherHours: 24, // from knowing to marching
  drawHours: 24, // a raid won further than `far` from the camp while they gather: they look there first, once
  far: 200,
  counterWait: 72, // he sends them at the latest this long after they were ready, whatever else is on the march
  guardHours: 12, // the camp's guard holds this long without the band
  led: 150, // the column losing the band this far from the camp gives up on the camp
  ledClues: 50, // what he still knows then
  restHours: 96, // after it is over, however it ended, he does not look for so long
  moveHours: 24, // a camp moved on purpose is ready again after this
};
const now = c => c.world.clock.day * 24 + c.world.clock.hour;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const fresh = (c, quiet) => ({state: 'looking', clues: 0, told: 0, read: c.log.at(-1)?.seq || 0, quiet});
/** The people's part in it (moods.js, W15): the places that talk, and one near the camp that keeps quiet. */
function people(c) {
  const camp = campOf(c, SETTLEMENTS),
    live = SETTLEMENTS.filter(s => s.kind !== 'camp');
  return {talk: live.filter(s => isShut(c, s)).slice(0, HUNT.talkers), quiet: live.find(s => dist(s, camp) < HUNT.hush && isWarm(c, s)) || null};
}
/** Who tells the band about the search: the place nearest to the camp that is with it, or null. */
const teller = (c, camp) => SETTLEMENTS.filter(s => s.kind !== 'camp' && isWarm(c, s)).sort((a, b) => dist(a, camp) - dist(b, camp))[0] || null;
function perHour(c) {
  const {talk, quiet} = people(c);
  return (((HUNT.perDay + HUNT.perHeat * c.world.heat) * (1 + HUNT.shutTalks * talk.length)) * (quiet ? HUNT.warmHush : 1)) / 24;
}
/** Said with the state while he is still looking, or ''. */
function peopleLine(c) {
  const {talk, quiet} = people(c),
    names = talk.map(s => trueName(s.id));
  return [names.length ? `People in ${names.join(' and ')} talk to them.` : '', quiet ? `${trueName(quiet.id)} sends them the wrong way.` : ''].filter(Boolean).join(' ');
}

/** The state, made on first use (an older save starts with a clean slate and a day's grace at least). */
function stateOf(c) {
  return (c.world.campHunt ||= fresh(c, Math.max(24 + 8 + HUNT.graceHours, now(c) + 24)));
}
/** A saved state, checked (shared/campaign/state.js normalize). */
export function cleanCampHunt(h) {
  const num = ['clues', 'told', 'read', 'quiet'];
  if (!h || typeof h !== 'object' || !num.every(k => Number.isFinite(h[k]))) return null;
  const out = {state: 'looking', ...Object.fromEntries(num.map(k => [k, h[k]]))};
  if (!['gathering', 'marching'].includes(h.state)) return out;
  if (!COLUMNS[h.by] || !byId(h.target) || !Number.isFinite(h.found) || !Number.isFinite(h.at)) return out;
  const {x, z} = byId(h.target);
  return {...out, state: h.state, by: h.by, target: h.target, x, z, found: h.found, at: h.at, drawn: !!h.drawn, ...(Number.isFinite(h.arrived) ? {arrived: h.arrived} : {})};
}

/** It is over: he looks again after a while, with `clues` left. */
function done(c, clues = 0) {
  const read = c.world.campHunt.read;
  c.world.campHunt = {...fresh(c, now(c) + HUNT.restHours), clues, read, told: clues >= HUNT.asking ? 1 : 0};
}

/** Who goes: the column nearest to the camp that is still there. With both beaten he raises the raiding party again. */
function pickColumn(c, camp, homes) {
  const at = id => ({x: homes[id][0], z: homes[id][1]});
  const ids = Object.keys(COLUMNS).filter(id => homes[id]);
  const left = ids.filter(id => !isGone(c, id)).sort((a, b) => dist(at(a), camp) - dist(at(b), camp));
  if (left.length || !ids.length) return left[0] || null;
  c.world.parties = c.world.parties.filter(p => !(p.id === ids[0] && p.state === 'destroyed'));
  (c.world.hunters ||= {})[ids[0]] = {...at(ids[0]), hunting: false};
  return ids[0];
}

/** What the log says since the last look: fights near the camp are clues, a raid far away draws a gathering column off, an overrun ends it. */
function readLog(c, h, camp) {
  const out = [];
  for (const e of c.log.filter(e => e.seq > h.read)) {
    h.read = e.seq;
    if (e.kind === 'overrun') {
      done(c);
      return out;
    }
    if (e.kind !== 'result' || !Number.isFinite(e.at?.x) || !Number.isFinite(e.at?.z)) continue;
    const d = dist(e.at, camp);
    if (h.state === 'looking' && d < HUNT.near && now(c) >= h.quiet) h.clues += HUNT.nearFight;
    if (h.state === 'gathering' && !h.drawn && d > HUNT.far && ['won', 'raid'].includes(e.outcome)) {
      h.drawn = true;
      h.at = Math.max(h.at, now(c)) + HUNT.drawHours;
      out.push({kind: 'drawn', camp: h.target, by: h.by});
    }
  }
  return out;
}

/** The Occupier holds no place any more: nobody is left to look for the camp, or to march on it. */
const nobodyLeft = c => !SETTLEMENTS.some(s => ownerOf(c, s) === 'invader');

/**
 * One tick, after the hunters have moved. homes: {column id: [x, z]}, their posts; hunts: this tick's 'spotted' and 'lost' (defence.js
 * pursue); resting: when the rest going on began (campaign hours), or null;
 * band: where it is. Returns what the band gets to hear: [{kind, camp, by, ...}].
 */
export function stepCampHunt(c, dtHours, {homes = {}, hunts = [], resting = null, band = c.world.party} = {}) {
  if (!Object.keys(homes).length) return [];
  let h = stateOf(c);
  // the island is free: nobody is left to look
  if (nobodyLeft(c)) {
    if (h.clues || h.state !== 'looking') done(c);
    return [];
  }
  const camp = campOf(c, SETTLEMENTS),
    say = [],
    tell = (kind, more = {}) => {
      say.push({kind, camp: h.target || camp.id, by: h.by, ...more});
      logEvent(c, {kind: `camp-${kind}`, camp: h.target || camp.id, source: h.by, ...more});
      c.world.campHunt.read = c.log.at(-1).seq;
    };
  for (const e of readLog(c, h, camp)) tell(e.kind);
  h = c.world.campHunt;
  // the occupier took the town the camp was in: it goes with it
  if (ownerOf(c, camp) === 'invader') {
    fall(c, camp, tell);
    return say;
  }

  if (h.state === 'looking') {
    if (now(c) < h.quiet) return say;
    h.clues += perHour(c) * dtHours;
    if (h.clues < 100) {
      const from = teller(c, camp),
        heard = h.clues + (from ? HUNT.warnEarly : 0),
        level = heard >= HUNT.searching ? 2 : heard >= HUNT.asking ? 1 : 0;
      if (level > h.told) {
        h.told = level;
        tell(level === 2 ? 'searching' : 'asking', from ? {place: from.id} : {});
      }
      return say;
    }
    const by = pickColumn(c, camp, homes);
    if (!by) return say;
    Object.assign(h, {state: 'gathering', clues: 100, told: 3, by, target: camp.id, x: camp.x, z: camp.z, found: now(c), at: now(c) + HUNT.gatherHours, drawn: false});
    tell('found');
    return say;
  }

  // the column was beaten, at the camp or on its way: those who knew are gone
  if (isGone(c, h.by)) {
    tell('broken');
    done(c);
    return say;
  }
  if (h.state === 'gathering') {
    // found during a rest: the band is told when it gets up, and has its day from then
    if (resting !== null && h.found >= resting) h.at = Math.max(h.at, now(c) + HUNT.gatherHours);
    if (now(c) < h.at) return say;
    const busy = Object.values(c.world.counterattacks || {}).some(a => ['marching', 'besieging'].includes(a.state));
    if ((busy && now(c) < h.at + HUNT.counterWait) || !Object.values(c.band.fighters).some(f => !f.wounded)) return say;
    h.state = 'marching';
    const col = c.world.hunters?.[h.by];
    if (col) Object.assign(col, {seen: null, search: 0, lost: false}); // an old lead is dropped; a band they can see they still go for
    tell('marching');
    return say;
  }

  const col = c.world.hunters?.[h.by];
  if (!col || !Number.isFinite(col.x)) return say;
  if (hunts.some(e => e.id === h.by && e.event === 'lost') && dist(col, h) > HUNT.led) {
    tell('led');
    done(c, HUNT.ledClues);
    return say;
  }
  if (col.hunting || dist(col, h) > 3) return say;
  if (camp.id !== h.target) {
    // the band has moved: Oros Camp burns, a village that once took the band in is left alone
    if (h.target === FIRST_CAMP) burn(c, byId(FIRST_CAMP));
    tell('empty');
    done(c);
    return say;
  }
  if (band && dist(band, h) <= CAMP_RANGE) return say; // the band is there: they find it, and it is a fight
  if (h.arrived === undefined) {
    h.arrived = now(c);
    tell('siege');
  }
  if (now(c) - h.arrived >= HUNT.guardHours) {
    const by = h.by;
    fall(c, camp, tell);
    if (c.world.hunters[by]) c.world.hunters[by].seen = null;
  }
  return say;
}
/** The camp is lost without the band: Partisan's overrun, only the camp moves. */
function fall(c, camp, tell) {
  const o = overrun(c, SETTLEMENTS, {away: true}),
    items = Object.values(o.lost).reduce((a, b) => a + b, 0);
  tell('fallen', {camp: camp.id, to: o.to?.id || null, items, troops: o.troops});
  done(c);
}
function burn(c, s) {
  const k = c.world.clock;
  (c.world.aftermath ||= []).push({id: s.id, kind: 'raid', x: s.x, z: s.z, day: k.day, hour: k.hour});
  (c.world.burnt ||= []).includes(s.id) || c.world.burnt.push(s.id);
}

/** Where the band could make its camp now: the free or independent place it stands in, or null. */
export function campSite(c, at = c.world.party) {
  const s = at && SETTLEMENTS.find(s => ownerOf(c, s) !== 'invader' && dist(s, at) < 32);
  return s && !c.deployment && !rebuildingFor(c) && s.id !== campOf(c, SETTLEMENTS).id && !(s.id === FIRST_CAMP && c.world.burnt?.includes(s.id)) ? s : null;
}
/** The band moves its camp to where it stands. Nothing is lost; the new camp needs HUNT.moveHours. What he had found out is worth nothing now. */
export function moveCamp(c) {
  const to = campSite(c);
  if (!to) throw new Error('Reach a free or independent place that can take the camp.');
  const from = campOf(c, SETTLEMENTS),
    k = c.world.clock,
    ready = k.hour + HUNT.moveHours;
  c.world.camp = {id: to.id, ready: {day: k.day + Math.floor(ready / 24), hour: ready % 24}};
  logEvent(c, {kind: 'camp-moved', from: from.id, camp: to.id});
  const h = stateOf(c);
  if (h.state === 'looking') Object.assign(h, {clues: 0, told: 0});
  return to;
}

// ---------- in words ----------
const upper = s => s[0].toUpperCase() + s.slice(1);
const the = id => `the ${sourceInText(id)}`;
const span = h => (h < 1.5 ? 'an hour' : h < 36 ? `${Math.round(h)} hours` : `${Math.round(h / 24)} days`);

/** What the band hears, as one line: for the map, and for the field log. */
export function campHuntNews(e) {
  const camp = campName(byId(e.camp)),
    by = e.by || e.source,
    word = e.place ? `${trueName(e.place)} sends word: ` : '',
    cap = s => (word ? word + s[0].toLowerCase() + s.slice(1) : s);
  return {
    asking: cap(`Patrols are asking in the villages where ${camp} is.`),
    searching: cap(`Patrols are in the hills near ${camp}. They are getting close.`),
    found: `The Occupier has found ${camp}. ${upper(the(by || 'raiders'))} will march on it in a day.`,
    drawn: `Your raid far away draws them off: ${the(by || 'raiders')} will need another day before marching on ${camp}.`,
    marching: `${upper(the(by || 'raiders'))} is marching on ${camp}.`,
    siege: `${upper(camp)} is under attack. Its guard can hold for ${HUNT.guardHours} hours.`,
    led: `You led ${the(by || 'raiders')} away from ${camp}. They will have to look for it again.`,
    empty: `${upper(the(by || 'raiders'))} found only cold ashes at ${trueName(e.camp)}. The camp was gone.`,
    broken: `The men who knew where ${camp} is are dead. The Occupier has to start again.`,
    fallen: `${upper(camp)} has fallen while the band was away. ${e.items || 0} item${e.items === 1 ? '' : 's'} of the stash${e.troops ? ` and ${e.troops} troops` : ''} lost. ${e.to ? `The camp is at ${trueName(e.to)} now and needs three days.` : 'There is nowhere left to move it to.'}`,
  }[String(e.kind).replace(/^camp-/, '')];
}

/** How far he is, in words: {level: 0 nothing, 1 asking, 2 searching, 3 found, text, advice}. */
export function campHuntStatus(c) {
  const h = stateOf(c),
    camp = campOf(c, SETTLEMENTS),
    name = campName(camp);
  if (nobodyLeft(c)) return {level: 0, text: `Nobody is looking for ${name} any more.`, advice: 'Every place on the island is free.'};
  if (h.state === 'looking') {
    if (h.told < 1) return {level: 0, text: `The Occupier has no idea where ${name} is.`, advice: ['Heat and fights nearby put them on its track.', peopleLine(c)].filter(Boolean).join(' ')};
    const text = campHuntNews({kind: h.told === 2 ? 'searching' : 'asking', camp: camp.id}),
      left = (100 - h.clues) / (24 * perHour(c)) + Math.max(0, h.quiet - now(c)) / 24;
    return {level: h.told, text: `${text} ${left < 1.5 ? 'They could find it within a day.' : `At this rate they find it in about ${Math.round(left)} days.`}`, advice: [peopleLine(c), 'Keep the heat down, fight further away, or move the camp.'].filter(Boolean).join(' ')};
  }
  const by = the(h.by),
    old = campName(byId(h.target));
  if (camp.id !== h.target) return {level: 1, text: `The Occupier still thinks the camp is at ${trueName(h.target)}. ${upper(by)} ${h.state === 'marching' ? 'is on the way there' : 'will march there'} for nothing.`, advice: ''};
  if (h.state === 'gathering') {
    const left = h.at - now(c);
    return {level: 3, text: `The Occupier has found ${old}. ${upper(by)} ${left > 0 ? `marches in ${span(left)}` : 'can march at any moment'}.`, advice: `Move the camp, be there to defend it, or win a raid far away to draw them off${h.drawn ? ' (they will not fall for it again)' : ''}.`};
  }
  const col = c.world.hunters?.[h.by];
  if (h.arrived !== undefined && !col?.hunting) return {level: 3, text: `${upper(old)} is under attack. Its guard holds for ${span(Math.max(0, h.arrived + HUNT.guardHours - now(c)))} more.`, advice: 'Get there and fight, or it falls.'};
  if (col?.hunting) return {level: 3, text: `${upper(by)} was marching on ${old} and is after the band now.`, advice: `Lose them far from the camp and they give up on it.`};
  const eta = col && Number.isFinite(col.x) ? (dist(col, h) / HOME_SPEED) * 0.6 : null;
  return {level: 3, text: `${upper(by)} is marching on ${old}${eta === null ? '' : `, there in about ${span(eta)}`}.`, advice: 'Be there to defend it, stop them on the way, move the camp, or let them see you and lead them away.'};
}
/** The same in one sentence, for someone at the camp to say. */
export const campHuntLine = c => campHuntStatus(c).text;
/** For the raid report's "next": only once he is close. */
export const campHuntNext = c => (campHuntStatus(c).level > 1 ? campHuntLine(c) : null);
