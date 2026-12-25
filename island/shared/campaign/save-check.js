// LoYa (W90): a campaign save that opens but holds broken values. Each part of it is checked on loading (state.js normalize), and only what is
// broken starts again: a field goes back to what a new campaign has, or to what the rest of the save still tells. What is whole is not touched,
// so a healthy save and an older one come through exactly as they are. A save that cannot be read at all is store.js's matter (W83). Pure, no DOM.
import {SIZE, byId} from 'pp/map/island.js';
import {GEAR, TROOPS} from 'pp/band/troops.js';
import {DEFAULT_SQUAD} from 'pp/convoy/roster.js';
import {isFelt} from 'pp/loya/felt.js';
import {starterKit} from './starter-kit.js';
import {CONVOY_ROADS, convoyRoad} from './convoys.js';

export const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const isNum = v => Number.isFinite(v),
  isStr = v => typeof v === 'string',
  isCount = v => isNum(v) && v >= 0,
  isBool = v => typeof v === 'boolean',
  orNull = test => v => v === null || test(v),
  listOf = test => v => Array.isArray(v) && v.every(test);
/** A place on the map: a band, a column or a wreck far outside it would never come back. */
export const isSpot = p => isObj(p) && Math.abs(p.x) <= SIZE.w && Math.abs(p.z) <= SIZE.d && isNum(p.x) && isNum(p.z);
/** The furthest ahead (campaign hours) the rules ever set a date: anything later would lock its part of the war for good. */
const AHEAD = 90 * 24;
const hours = c => c.world.clock.day * 24 + c.world.clock.hour;
const soon = c => v => isNum(v) && v <= hours(c) + AHEAD;

/** `o` with the fields that fail their test left out; the fields without a test stay as they are. */
function keep(o, tests) {
  const out = {...o};
  for (const [k, ok] of Object.entries(tests)) if (k in out && !ok(out[k])) delete out[k];
  return out;
}
/** A list with what is broken in it left out. */
const only = (list, test) => (Array.isArray(list) ? list.filter(test) : []);

/** The clock. A broken day or hour is read back from the last thing the field log says; day 1 would put every date of the war far away. */
export function cleanClock(k, log) {
  const last = Array.isArray(log) ? log.findLast(e => isObj(e) && isNum(e.day) && e.day >= 1 && isNum(e.hour) && e.hour >= 0 && e.hour < 24) : null,
    o = isObj(k) ? k : {},
    day = isNum(o.day) && (!last || o.day <= last.day + 366);
  return {
    day: day ? Math.max(1, o.day) : last?.day ?? 1,
    hour: isNum(o.hour) ? Math.max(0, o.hour) % 24 : last?.hour ?? 8,
    speed: isNum(o.speed) && o.speed <= 4 ? Math.max(0, o.speed) : 0,
  };
}

/** A march: points on the map and the one it is walking to. */
export const isRoute = r => isObj(r) && Array.isArray(r.points) && r.points.length > 0 && r.points.every(isSpot) && Number.isInteger(r.leg) && r.leg >= 0 && r.leg <= r.points.length;
export function cleanParty(p) {
  if (!isSpot(p)) return null; // the map puts the band back at its first place
  const out = keep(p, {heading: isNum});
  if (out.route && !isRoute(out.route)) out.route = null;
  return out;
}

/** Convoys on the road and enemies that are gone. A broken one is left out: the convoy sets out again, the enemy is back at its post. */
export const cleanParties = (list, c) =>
  only(list, p => {
    if (!isObj(p) || !isStr(p.id)) return false;
    if (p.state === 'destroyed') return isNum(p.day) && isNum(p.hour) && p.day <= c.world.clock.day;
    if (!('motion' in p)) return true;
    const m = p.motion,
      far = CONVOY_ROADS[p.id] ? convoyRoad(p.id).total : Infinity;
    return isObj(m) && [m.s, m.wait, m.speed].every(isNum) && [1, -1].includes(m.dir) && Math.abs(m.s) <= far + 100 && m.wait <= 100 && m.speed > 0 && m.speed <= 100;
  });

const isKnown = s => isObj(s) && isNum(s.at) && listOf(isNum)(s.seen) && listOf(isStr)(s.ways) && (s.mines === undefined || listOf(isNum)(s.mines));
/** What the war changed in each place. */
export function cleanSettlements(all, c) {
  const out = {},
    date = soon(c);
  for (const [id, raw] of Object.entries(isObj(all) ? all : {})) {
    if (!isObj(raw)) continue; // the place as it was on the first day
    const s = keep(raw, {
      owner: v => ['resistance', 'invader', 'neutral'].includes(v),
      garrison: isCount,
      militia: isCount,
      taken: isNum,
      counterAt: date,
      holdUntil: date,
      guardUntil: date,
      recruited: isCount,
      provisions: p => isObj(p) && [p.week, p.food, p.recruits].every(isCount),
      market: m => isObj(m) && isNum(m.week) && isObj(m.stock) && Object.values(m.stock).every(isCount),
      dialogue: d => isObj(d) && isNum(d.week) && [d.barter, d.recruit].every(t => t === undefined || isObj(t)),
      mood: m => isObj(m) && isNum(m.v) && m.v >= 0 && m.v <= 100 && (m.at === undefined || (isNum(m.at) && m.at <= hours(c) + 24)),
      districts: Array.isArray,
      scouted: isKnown,
      scoutedIn: isObj,
      fell: f => isObj(f) && isCount(f.n) && isNum(f.at) && f.at <= hours(c) + 24, // loya/large.js
    });
    // whose it is cannot be read: only a place the band freed has a date for his counter-attack
    if (raw.owner !== undefined && !s.owner && isNum(s.counterAt)) s.owner = 'resistance';
    if (s.districts) s.districts = only(s.districts, isStr);
    if (s.scoutedIn) s.scoutedIn = Object.fromEntries(Object.entries(s.scoutedIn).filter(([, k]) => isKnown(k)));
    if (s.mood) {
      s.mood = keep(s.mood, {why: isStr, day: isNum, freed: isBool, again: isBool, traded: isNum, owed: Array.isArray});
      if (s.mood.owed) s.mood.owed = only(s.mood.owed, isStr);
    }
    out[id] = s;
  }
  return out;
}

/** His columns on the way to a freed place. A place that has lost its record is still the band's when one is marching on it. */
export function cleanCounters(all, c) {
  const out = {};
  for (const [id, a] of Object.entries(isObj(all) ? all : {})) {
    if (!isObj(a) || !byId(a.target) || a.id !== `retake-${a.target}` || !isSpot(a) || !(isNum(a.strength) && a.strength > 0 && a.strength <= 100)) continue;
    if (!['marching', 'besieging', 'defeated', 'retaken'].includes(a.state)) continue;
    out[id] = {...keep(a, {from: v => !!byId(v), arrived: isNum, heading: isNum, prepared: v => v === true}), route: isRoute(a.route) ? a.route : null}; // no route: it looks for one again
    const s = (c.world.settlements[a.target] ||= {});
    if (!s.owner && ['marching', 'besieging'].includes(a.state)) Object.assign(s, {owner: 'resistance', garrison: s.garrison ?? 0, militia: s.militia ?? 0});
  }
  return out;
}
/** The camp after an overrun; one nobody knows is the first camp again. */
export function cleanCamp(k, c) {
  if (!isObj(k) || !byId(k.id)) return null;
  const r = k.ready;
  return {id: k.id, ready: isObj(r) && isNum(r.day) && isNum(r.hour) && soon(c)(r.day * 24 + r.hour) ? {day: r.day, hour: r.hour} : null};
}
/** The search for the camp (loya/camp-hunt.js has checked its fields): with a date out of reach it starts again. */
export const cleanHuntDates = (h, c) => (h && [h.quiet, h.found, h.at, h.arrived].every(v => v === undefined || soon(c)(v)) ? h : null);
export const cleanAftermath = (list, c) =>
  only(list, a => isObj(a) && ['wreck', 'fight', 'raid'].includes(a.kind) && isSpot(a) && isNum(a.day) && a.day <= c.world.clock.day && (a.hour === undefined || isNum(a.hour)));

// ---------- the band and what it carries ----------
/** One item of a kit, with what is in it, or null. */
function cleanItem(i) {
  if (!isObj(i) || !isStr(i.slug)) return null;
  const out = keep(i, {chamber: orNull(isStr), count: isCount});
  if ('rounds' in out) out.rounds = only(out.rounds, r => Array.isArray(r) && isStr(r[0]) && isCount(r[1]));
  if (out.mag) out.mag = cleanItem(out.mag);
  if ('grids' in out) {
    if (!listOf(isBox)(out.grids)) return null;
    out.grids = out.grids.map(cleanBox);
  }
  return out;
}
const isBox = g => isObj(g) && isCount(g.w) && isCount(g.h) && Array.isArray(g.items);
const cleanBox = g => ({...g, items: g.items.map(e => (isObj(e) && isNum(e.x) && isNum(e.y) ? {...e, item: cleanItem(e.item)} : null)).filter(e => e?.item)});
/** A fighter's kit: a broken piece is gone, broken pockets are the ones they came with. */
export function cleanKit(k, id) {
  if (!isObj(k) || !(k.primary === null || isObj(k.primary)) || !isObj(k.pockets)) return null;
  const out = keep(k, {armsId: orNull(isStr)});
  for (const slot of ['primary', 'secondary', 'armor', 'headwear', 'rig', 'backpack']) if (out[slot]) out[slot] = cleanItem(out[slot]);
  const pockets = cleanItem(k.pockets);
  out.pockets = Array.isArray(pockets?.grids) ? pockets : starterKit(id).pockets;
  return out;
}
/** The armoury; its boxes one by one. */
export function cleanArmoury(a, fresh) {
  if (!isObj(a)) return fresh;
  const grids = only(a.grids, isBox).map(cleanBox);
  return {...fresh, ...keep(a, {uid: isStr, slug: isStr, label: isStr}), grids: grids.length ? grids : fresh.grids, inbox: only(a.inbox, isObj).map(cleanItem).filter(Boolean)};
}
/** Nobody leaves the band over a broken value: a class nobody knows is the one they started with. */
export const classOf = (id, f) => (TROOPS[f?.class] ? f.class : DEFAULT_SQUAD[id] || 'volunteer');

const gearOnly = o => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([g, n]) => GEAR[g] && isNum(n) && n >= 1));
/**
 * The raid in progress. One that no longer says which raid it is or who went is over: their kits and the gear set aside come back to the band
 * (`c`, whose fighters and stash are read already) and nothing else happens. A broken result is none: the raid was left, as after a closed page.
 */
export function cleanDeployment(d, c) {
  if (!isObj(d)) return null;
  const kits = Object.fromEntries(Object.entries(isObj(d.kits) ? d.kits : {}).map(([id, k]) => [id, cleanKit(k, id)])),
    kit = gearOnly(d.kit),
    fighters = [...new Set(only(d.fighters, isStr))];
  if (!isStr(d.id) || !d.id || !fighters.length) {
    for (const [id, k] of Object.entries(kits)) if (k && c.band.fighters[id]) c.band.fighters[id].kit ??= k;
    for (const [g, n] of Object.entries(kit)) c.stash[g] = (c.stash[g] || 0) + n;
    return null;
  }
  const out = keep(d, {source: orNull(isStr), enemy: orNull(isObj), variant: orNull(isObj), at: orNull(isSpot), cargo: orNull(isObj), time: orNull(isStr), ground: orNull(isStr), level: isStr, seed: isNum});
  if (out.enemy) out.enemy = keep(out.enemy, {name: isStr, strength: isCount});
  if (out.cargo) out.cargo = keep(out.cargo, Object.fromEntries(Object.keys(out.cargo).filter(g => GEAR[g]).map(g => [g, isCount])));
  if (out.variant) {
    out.variant = keep(out.variant, {settlement: isObj, convoy: isObj, response: isObj, strength: isNum, time: isStr, weather: isStr});
    if (out.variant.settlement) out.variant.settlement = keep(out.variant.settlement, {garrison: isCount, militia: isCount, name: isStr, intent: orNull(isStr), district: isStr});
  }
  const result = cleanWritten(d.result, fighters);
  return {...out, fighters, kits, kit, result, entered: isBool(d.entered) ? d.entered || !!result : true};
}
function cleanWritten(r, went) {
  if (!isObj(r) || !['won', 'lost', 'withdrawn', 'raid'].includes(r.outcome)) return null;
  const n = v => (isCount(v) ? v : 0),
    counted = o => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([, v]) => isCount(v)));
  const out = keep(r, {kits: isObj, guns: isObj, kitGains: orNull(isObj), felt: orNull(isFelt), down: isCount});
  out.fighters = Object.fromEntries(
    went.map(id => [id, isObj(r.fighters?.[id]) ? r.fighters[id] : {}]).map(([id, f]) => [id, {...f, state: ['fit', 'wounded', 'down'].includes(f.state) ? f.state : 'fit', xp: n(f.xp), kills: n(f.kills)}]),
  );
  if ('fallen' in r) out.fallen = only(r.fallen, f => isObj(f) && isStr(f.id));
  if (out.kits) out.kits = Object.fromEntries(Object.entries(out.kits).map(([id, k]) => [id, cleanKit(k, id)]).filter(([, k]) => k));
  return {...out, enemyLosses: counted(r.enemyLosses), loot: gearOnly(r.loot), cargo: gearOnly(r.cargo), goods: cleanGoods(r.goods), kills: n(r.kills)};
}
export const cleanGoods = list => only(list, g => isObj(g) && isStr(g.name) && isNum(g.price));
export const cleanLedger = list => only(list, e => isObj(e) && GEAR[e.gear] && isNum(e.n) && e.n >= 1 && isStr(e.from)).map(e => keep(e, {day: isNum}));

// ---------- the field log ----------
const place = v => !!byId(v);
const FIELDS = {
  source: orNull(isStr), encounter: isStr, level: isStr, text: isStr, fighter: isStr, target: isStr, from: isStr, to: orNull(isStr), settlement: isStr, camp: isStr, by: isStr, about: isStr,
  gear: isStr, outcome: isStr, weather: isStr, resolution: isStr, changed: isStr, rebel: isStr, rebelName: isStr, map: isStr, place: orNull(isStr), intent: orNull(isStr), at: orNull(isSpot),
  defenders: orNull(isObj), enemyLosses: v => isObj(v) && Object.values(v).every(isCount), fighters: listOf(isStr), squad: listOf(isStr), wounded: listOf(isStr),
  fallen: listOf(f => isObj(f) && isStr(f.id) && isStr(f.name)), moods: listOf(m => isObj(m) && isStr(m.id)), district: v => isStr(v) || (isObj(v) && isStr(v.id)),
  ...Object.fromEntries(['hours', 'kills', 'down', 'loot', 'added', 'strength', 'xp', 'raids', 'value', 'large'].map(k => [k, isNum])), men: orNull(isNum), felt: isFelt,
};
/** What an entry cannot be told without. */
const NEEDS = {
  'counterattack-out': {target: place}, retaken: {target: place}, recruit: {settlement: isStr, fighter: isStr}, rest: {hours: isNum}, 'camp-moved': {from: place, camp: place},
  ...Object.fromEntries(['rumour', 'intercept', 'standard', 'people', 'scout'].map(k => [k, {text: isStr}])),
};
/** The entries that still say something, without the fields that do not. `seq` grows from one to the next: one out of line is left out. */
export function cleanLog(list) {
  const numbered = only(list, isObj).filter(e => e.seq === undefined || isNum(e.seq));
  return numbered
    .filter((e, i) => !isNum(e.seq) || ((!i || !(numbered[i - 1].seq >= e.seq)) && !(numbered[i + 1]?.seq <= e.seq)))
    .filter(e => [e.day, e.hour].every(v => v === undefined || isCount(v)) && (e.kind === undefined || isStr(e.kind)))
    .map(e => keep(e, FIELDS))
    .filter(e => {
      const needs = NEEDS[e.kind] || (/^camp-/.test(e.kind) ? {camp: place} : {});
      return Object.entries(needs).every(([k, ok]) => ok(e[k]));
    });
}

/** Counters that must not run ahead of what they count: the day's rumour, and the last entry the map and the search for the camp have read. */
export function cleanMarks(c) {
  const last = c.log.at(-1)?.seq || 0,
    w = c.world;
  w.rumourDay = Math.min(w.rumourDay, w.clock.day);
  w.seen = Math.min(w.seen, last);
  if (w.campHunt) w.campHunt.read = Math.min(w.campHunt.read, last);
}
