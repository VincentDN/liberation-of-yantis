// LoYa (GREATEST.md W21): one fighter walks into an occupied town by day, in plain clothes and without a rifle, looks at what the
// occupier has there and walks out again. What they saw helps the band's next raid on that town for a few days (op.scouted,
// src/efc/99f-efc-loya-scouted.js). Recognised, the town is on its guard for a day and the hunters hear of it. The walk itself is
// src/efc/99d-efc-loya-scout.js. Rules and numbers are here, none of them confirmed by Vincent. Pure, but for the panel's button and line.
import {byId, trueName} from 'pp/map/island.js';
import {isShut, isWarm, moodOf} from './moods.js';
import {MAP_OF} from './bridge.js';
import {CITY, DISTRICT_MAPS, districtById, districtOf} from './districts.js';
import {logEvent} from 'pp/shared/campaign/state.js';
import {daylight} from 'pp/shared/campaign/daylight.js';
import {passTime} from 'pp/shared/campaign/contacts.js';
import {alert} from 'pp/shared/campaign/hunt.js';
import {NAMES} from 'pp/convoy/camp.js';

/** The maps a walk is built for (EFC_SCT_TOWNS: every place's map, and each district of Yantov), and what the shut way in is called there. */
export const SCOUT_WAYS = {
  claudov: {x2: 'the rail tunnel'},
  outpost: {x2: 'the north road'},
  village: {x2: 'the east road'},
  simoun: {x2: 'the salt flat'},
  embruns: {x2: 'the landing quay'},
  meltem: {x2: 'the pier'},
  floreal: {x2: 'the north-west gate'},
  givre: {x2: 'the station yard'},
  lotissement: {x2: 'the north common'},
  tephra: {x2: 'the works square'},
  sable: {x2: 'the main street'},
};
/** The map of a place; of one district where the place is Yantov. A base is fought on the outpost's own map (src/efc/94c). */
const mapAt = (id, district) => (id === CITY ? districtById(district)?.map : byId(id)?.kind === 'base' ? 'outpost' : MAP_OF[id] || 'simoun');
const waysAt = (id, district) => SCOUT_WAYS[mapAt(id, district)] || {};
/** Can this place be walked into at all (the panel asks only where the Occupier holds it)? */
export const canScout = id => !!byId(id) && byId(id).kind !== 'camp';
const districtIn = d => (d.source === CITY ? districtOf(d)?.id : undefined);
const placeName = (id, district) => (district ? DISTRICT_MAPS[districtById(district)?.map] : null) || trueName(id);
export const SCOUT_HOURS = 3, // the walk there, about and back
  SCOUT_LASTS = 72, // hours before the garrison has moved about too much for it to help
  GUARD_HOURS = 24, // after a scout was recognised
  BURNT_HEAT = 5;
const now = c => c.world.clock.day * 24 + c.world.clock.hour,
  state = (c, id) => c.world.settlements[id] || {};

/** Why nobody can walk in now, or null. */
export function scoutBar(c, id) {
  const h = c.world.clock.hour;
  if (onGuard(c, id)) return 'They are looking for one of you there. Wait a day';
  return daylight(h) < 0.5 || daylight((h + SCOUT_HOURS) % 24) < 0.5 ? 'By day only: a stranger in the street after dark is stopped at once' : null;
}
export const onGuard = (c, id) => state(c, id).guardUntil > now(c);
/** What is known of a place from the last walk through it, while it still holds: {seen, radio, ways, mines, left (hours)} or null. */
export function scoutedAt(c, id, district) {
  const s = id === CITY ? state(c, id).scoutedIn?.[district] : state(c, id).scouted, // (Yantov: each district is a map of its own)
    left = s ? s.at + SCOUT_LASTS - now(c) : 0;
  return left > 0 ? {seen: s.seen, radio: s.radio, ways: s.ways, mines: s.mines || [], left} : null;
}

/** How well the garrison knows this fighter's face, 0 to 1: raids there, and being recognised there before. */
export function knownIn(c, id, fighter) {
  const been = c.log.filter(e => e.source === id && ((e.kind === 'result' && c.log.some(d => d.kind === 'deploy' && d.encounter === e.encounter && d.fighters?.includes(fighter))) || (e.kind === 'scout' && e.burnt && e.fighter === fighter)));
  return Math.min(1, been.reduce((n, e) => n + (e.kind === 'scout' ? 0.5 : 0.25), 0));
}
/** How the town takes a stranger, by its mood (moods.js, W15): under 1 its people cover for them, over 1 they do not. */
const COVER = {shut: 1.35, afraid: 1.1, watching: 1, with: 0.75, ready: 0.6};
export const coverIn = (c, id) => COVER[moodOf(c, byId(id))] ?? 1;
const coverLine = (c, id) => (isShut(c, byId(id)) ? ' Its people will not cover for them.' : isWarm(c, byId(id)) ? ' Its people will cover for them.' : '');

/** The operation's own fields (bridge.js opFor): a walk, or what an earlier walk is worth to this raid. */
export function scoutFields(c, d) {
  const id = d.source;
  if (d.variant?.scout) return {scout: true, free: true, allies: [], volunteers: [], intent: null, time: 'day', night: false, cover: coverIn(c, id), known: knownIn(c, id, d.fighters[0])};
  const s = canScout(id) && scoutedAt(c, id, districtIn(d));
  return {
    ...(s ? {scouted: {seen: s.seen, radio: s.radio, ways: s.ways, ...(s.mines.length ? {mines: s.mines} : {})}} : {}),
    ...(onGuard(c, id) ? {response: Math.min(3, (d.variant?.response?.tier ?? 0) + 1)} : {}), // they expect you
  };
}
/** The encounter as a walk: one fighter, no kit, three hours gone. */
export function asScout(c, e) {
  passTime(c, SCOUT_HOURS);
  return {...e, fighters: e.fighters.slice(0, 1), kit: {}, spend: {}, cargo: null, variant: {...e.variant, scout: true}};
}

/** The walk's result (bridge.js, before it is settled): what was seen comes home only with the one who saw it. */
export function scoutHome(c, d, r) {
  if (!d.variant?.scout) return;
  const id = d.source,
    district = districtIn(d),
    W = waysAt(id, district),
    s = r.scout && typeof r.scout === 'object' ? r.scout : {},
    home = r.outcome === 'extracted',
    burnt = !!s.burnt || !home,
    old = scoutedAt(c, id, district),
    st = (c.world.settlements[id] ||= {});
  const list = (a, ok) => [...new Set((Array.isArray(a) ? a : []).filter(ok))],
    seen = home ? list(s.seen, n => Number.isInteger(n) && n >= 0 && n < 12) : [],
    ways = home ? list(s.ways, w => Object.hasOwn(W, w)) : [],
    mines = home ? list(s.mines, n => Number.isInteger(n) && n >= 0 && n < 3) : [], // (W110, src/efc/97n-efc-loya-minefields.js)
    radio = home && !!s.radio;
  if (seen.length || ways.length || radio || mines.length) {
    const known = {at: now(c), seen: list([...(old?.seen || []), ...seen], () => true).sort((a, b) => a - b), radio: radio || !!old?.radio, ways: list([...(old?.ways || []), ...ways], () => true), mines: list([...(old?.mines || []), ...mines], () => true).sort()};
    if (id === CITY) (st.scoutedIn ||= {})[district] = known;
    else st.scouted = known;
  }
  const dead = Math.min(r.kills | 0, d.variant.settlement?.garrison | 0); // who fell when it went wrong is gone from the garrison (W37)
  if (dead) st.garrison = Math.max(0, (st.garrison ?? d.variant.settlement.garrison) - dead);
  if (burnt) {
    st.guardUntil = now(c) + GUARD_HOURS;
    c.world.heat = Math.min(100, c.world.heat + BURNT_HEAT);
    alert(c, d.at);
  }
  const entry = {kind: 'scout', encounter: d.id, source: id, ...(district ? {district} : {}), fighter: d.fighters[0], home, burnt, seen: seen.length, radio, ways, mines: mines.length, kills: r.kills | 0};
  entry.text = scoutText(entry);
  logEvent(c, entry);
}

/** A walk nobody finished (the page was closed): said in the log, nothing learnt. */
export function walkLeft(c, d) {
  if (c.log.some(e => e.kind === 'scout' && e.encounter === d.id)) return;
  const who = NAMES[d.fighters[0]] || d.fighters[0];
  logEvent(c, {kind: 'scout', encounter: d.id, source: d.source, fighter: d.fighters[0], home: true, burnt: false, seen: 0, radio: false, ways: [], kills: 0, text: `${who} turned back before ${placeName(d.source, districtIn(d))}.`});
}

const count = n => `${n} guard post${n === 1 ? '' : 's'}`;
const things = (id, {seen, radio, ways, mines}, district) => {
  const L = [seen && count(seen), radio && 'their radio set', ...(ways || []).map(w => waysAt(id, district)[w]), mines && (mines === 1 ? 'a minefield' : `${mines} minefields`)].filter(Boolean);
  return L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0] || '';
};
function scoutText(e) {
  const who = NAMES[e.fighter] || e.fighter,
    place = placeName(e.source, e.district),
    saw = things(e.source, e, e.district);
  if (!e.home) return `${who} walked into ${place} unarmed and was caught.`;
  return `${who} walked through ${place} unarmed${saw ? ` and saw ${saw}` : ' and saw nothing of use'}.${e.burnt ? ' They were recognised.' : ''}`;
}
const days = h => (h > 36 ? `${Math.round(h / 24)} more days` : h > 20 ? 'one more day' : 'a few more hours');

/** The card on the map when the walk is over (raid-report.js draws it), or null when the last thing was no walk. */
export function scoutReport(c, was, lead = null) {
  const e = c.log.filter(x => x.kind === 'scout' && x.seq > was.seen).at(-1);
  if (!e) return null;
  const who = NAMES[e.fighter] || e.fighter,
    f = c.band.fighters[e.fighter],
    saw = things(e.source, e, e.district),
    place = placeName(e.source, e.district),
    s = scoutedAt(c, e.source, e.district);
  return {
    title: !e.home ? `${who} was caught in ${place}.` : e.burnt ? `They knew ${who} in ${place}.` : `${who} walked through ${place}.`,
    rows: [
      ['Seen', saw ? `${saw[0].toUpperCase()}${saw.slice(1)}.` : e.home ? 'Nothing of use.' : 'Nothing that reached the band. What they saw, the Occupier kept.'],
      ['What it is worth', saw && s ? `Marked on your raids there for ${days(s.left)}.` : null],
      ['Fallen', f ? null : `${who} did not come back.`],
      ['Wounded', f?.wounded ? `${who}.` : null],
      ['Experience', lead?.name && f ? `${lead.name} earned ${lead.xp} XP.` : null],
      ['What they do next', e.burnt ? 'They are on their guard for a day, and the hunters have heard where.' : 'Nothing. They never knew.'],
    ].filter(([, text]) => text),
  };
}

/** The encounter panel: what is known of the place, and the walk as one more choice. [] where no walk is built. */
export function scoutNodes(el, c, {id, fit, onScout}) {
  if (!canScout(id)) return [];
  const known = (id === CITY ? Object.keys(state(c, id).scoutedIn || {}) : [undefined]).map(q => [q, scoutedAt(c, id, q)]).filter(([, s]) => s),
    bar = scoutBar(c, id) || (fit.length ? null : 'Nobody is fit to go');
  return [
    ...known.map(([q, s]) => el('p', {class: 'enc-scouted'}, `${q ? `${districtById(q).name}: you` : 'You'} have seen ${things(id, {...s, seen: s.seen.length, mines: s.mines.length}, q)}. It holds for ${days(s.left)}.`)),
    el(
      'p',
      {class: 'enc-scout'},
      el('button', {id: 'enc-scout', disabled: !!bar, 'aria-describedby': 'enc-scout-text', onclick: onScout}, `Scout it unarmed (${SCOUT_HOURS} h)`),
      el('small', {id: 'enc-scout-text'}, ` ${bar ? `${bar}.` : 'The first fighter picked walks in alone, in plain clothes. What they see is marked on your next raids there.' + coverLine(c, id)}`),
    ),
  ];
}
