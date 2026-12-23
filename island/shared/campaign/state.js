// The campaign save (WP-W1): one versioned state for the world, the band, the stash and the encounter log. Pure, no DOM.
// It replaces the separate saves of Partisan Tactical (`parp-squad-v1`, convoy/progression.js) and the Rebel Band
// (`parp-band-v2`, band/band.js), which it migrates on first load. Each module keeps its own save outside a campaign.
// Storage goes through a small adapter (any object with getItem/setItem/removeItem, localStorage in the browser), so
// IndexedDB and transactions (WP-S29) can replace it later without touching the rules. docs/campaign-roadmap.md §8.
import {starterKit} from './starter-kit.js';
import {SETTLEMENTS} from 'pp/map/island.js';
import {TROOPS, GEAR, LEADER, START_BAND} from 'pp/band/troops.js';
import {rememberPeople} from 'pp/loya/people.js';
import {cleanFelt} from 'pp/loya/felt.js';
import {cleanFallen} from 'pp/loya/fallen.js';
import {cleanCampHunt} from 'pp/loya/camp-hunt.js';
import {cleanArms, newArms} from 'pp/loya/standard.js';
import {loadSquad, newSquad, SQUAD_KEY} from 'pp/convoy/progression.js';
import {
  classOf, cleanAftermath, cleanArmoury, cleanCamp, cleanClock, cleanCounters, cleanDeployment, cleanGoods, cleanHuntDates, cleanKit, cleanLedger,
  cleanLog, cleanMarks, cleanParties, cleanParty, cleanSettlements, isObj, isSpot,
} from './save-check.js'; // LoYa (W90)

// Fresh campaigns have no reserve equipment; each fighter owns a Mosin and ten rounds.
export const CAMPAIGN_START_STASH = {};
export const VERSION = 1;
export const CAMPAIGN_KEY = 'loya-campaign-v1'; // LoYa (docs/loya/BRIDGE.md); Partisan's is parp-campaign-v1
export const BAND_KEY = 'parp-band-v2';
const LOG_LIMIT = 200;
const MOST_HEAL = 30 * 24; // no wound takes a month

const num = (v, fallback = 0, min = -Infinity) => (Number.isFinite(v) ? Math.max(min, v) : fallback);
const str = (v, fallback = '') => (typeof v === 'string' ? v : fallback);

/** Stash counts kept to known gear with whole positive counts. */
function cleanStash(o) {
  const out = {};
  if (!isObj(o)) return out;
  for (const [g, n] of Object.entries(o)) if (GEAR[g] && Number.isFinite(n) && n >= 1) out[g] = Math.floor(n);
  return out;
}

/** Band troop stacks kept to known classes: {class id: {count, xp}} (xp is the pool the class's soldiers share). */
function cleanTroops(o) {
  const out = {};
  if (!isObj(o)) return out;
  for (const [id, t] of Object.entries(o))
    if (TROOPS[id] && isObj(t) && Number.isFinite(t.count) && t.count >= 1) out[id] = {count: Math.floor(t.count), xp: num(t.xp, 0, 0)};
  return out;
}

/** The named fighters you deploy and play: {id: {class, xp, wounded}}. Starts as eight tactical rebels. */
function cleanFighters(o, fallback) {
  const out = {};
  if (isObj(o))
    for (const [id, raw] of Object.entries(o)) {
      const f = isObj(raw) ? raw : {}; // LoYa (W90): nobody leaves the band over a broken value
      out[id] = {
        class: classOf(id, f),
        xp: num(f.xp, 0, 0),
        wounded: !!f.wounded,
        healIn: f.wounded ? (f.healIn <= MOST_HEAL ? num(f.healIn, 24, 0) : 24) : 0,
        kit: cleanKit(f.kit, id),
        // the gun assigned in the Weapon Modder (WP-W16): {rifle, parts: {slot: option}, hash}
        ...(isObj(f.build) && typeof f.build.rifle === 'string' && isObj(f.build.parts)
          ? {build: {rifle: f.build.rifle, parts: {...f.build.parts}, hash: String(f.build.hash || ''), ...(/^w_\w+$/.test(f.build.model) ? {model: f.build.model} : {})}}
          : {}),
        // LoYa: lifetime experience (levels and perk points, island/loya/perks.js), perks taken, militia look
        ...(Number.isFinite(f.career) && f.career >= 1 ? {career: Math.floor(f.career)} : {}),
        ...(Array.isArray(f.perks) ? {perks: f.perks.filter(p => typeof p === 'string')} : {}),
        ...(isObj(f.cosmetics) ? {cosmetics: {...f.cosmetics}} : {}),
        // LoYa: where they come from and since when (island/loya/people.js)
        ...(typeof f.name === 'string' && f.name ? {name: f.name} : {}),
        ...(typeof f.home === 'string' ? {home: f.home} : {}),
        ...(Number.isFinite(f.joined) ? {joined: Math.floor(f.joined)} : {}),
      };
    }
  return Object.keys(out).length ? out : fallback;
}

const fightersFromSquad = squad =>
  Object.fromEntries(
    Object.keys(squad.classes).map(id => [id, {class: squad.classes[id], xp: squad.xp[id] || 0, wounded: false, healIn: 0, kit: null}]),
  );
/** The band's armoury: a grid container of loose kit (placed by a page with the catalogue), and items not placed yet. */
export const newArmoury = () => ({uid: 'armoury', slug: 'stash', label: 'Armoury', grids: [{w: 10, h: 30, items: []}], inbox: []});

/**
 * A fresh campaign. `id` names it (deployments and results are keyed on it later, WP-W2); `seed` drives the world
 * simulation (WP-W5); `now` is a timestamp from the caller, so the module stays pure and testable.
 */
export function newCampaign({id = 'c1', seed = 1, now = 0} = {}) {
  const squad = newSquad();
  return rememberPeople({
    version: VERSION,
    id,
    seed,
    created: now,
    saved: now,
    rev: 0,
    world: {
      openingSeen: false, // new campaigns begin with the island prologue
      clock: {day: 1, hour: 8, speed: 0}, // speed 0 = paused (WP-W4)
      party: null, // the band's place on the map, set when the map first opens (WP-W3)
      parties: [], // Invader patrols, convoys, hunter columns (WP-W5 onward)
      settlements: {}, // per-settlement state by id: owner, garrison, heat (WP-W19)
      heat: 0,
      rumourDay: 0,
      seen: 0, // the last log entry (by seq) the map has shown: it reports mission results once
      aftermath: [], // what fights left on the map: {id, kind: wreck|fight|raid, x, z, day, hour} (WP-W13)
      camp: null, // after an overrun: {id: the settlement that is the camp now, ready: {day, hour}} (WP-W11)
      counterattacks: {},
      felt: {}, // LoYa (W107): what raids left at a place: {[id]: {silent, burnt, fights}} (loya/felt.js)
      hunters: {}, // hunters on the map by contact id: {x, z, hunting} (WP-W11)
      burnt: [], // camps the Invader burnt
      campsLost: 0, // LoYa: how often the camp was overrun; the second time the war is lost (defence.js)
    },
    band: {
      leader: structuredClone(LEADER),
      fighters: Object.fromEntries(Object.entries(fightersFromSquad(squad)).map(([id, f]) => [id, {...f, kit: starterKit(id)}])),
      rosterVersion: 2,
      troops: structuredClone(START_BAND),
      fallen: [], // LoYa (W14): those who died for good, first to last (island/loya/fallen.js)
    },
    stash: {...CAMPAIGN_START_STASH}, // all further equipment must be acquired
    arms: newArms(), // LoYa (W13): guns taken by kind, and what is standard issue (loya/standard.js)
    armoury: newArmoury(), // loose grid kit: magazines, rounds, weapons set aside (TAC-C-11)
    goods: [],
    scrip: squad.scrip,
    record: squad.record,
    deployment: null, // the mission in progress (WP-W2)
    settled: [], // encounter ids whose result was applied, so a result is settled exactly once (WP-W2)
    ledger: [], // what came into the stash, from where and when (shared/campaign/cargo.js, WP-W14)
    log: [],
    migratedFrom: [],
  });
}

function addCounts(into, from) {
  for (const [g, n] of Object.entries(from)) into[g] = (into[g] || 0) + n;
  return into;
}

/**
 * A stored campaign repaired against the current rules: unknown classes and gear are dropped, missing fields take
 * their fresh values. Throws on anything that is not a version-1 campaign object (the store treats that as corrupt).
 */
export function normalize(raw) {
  const o = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!isObj(o)) throw new Error('campaign save is not an object');
  if (o.version !== VERSION) throw new Error(`campaign save version ${o.version} is not ${VERSION}`);
  const c = newCampaign({id: str(o.id, 'c1'), seed: num(o.seed, 1), now: num(o.created, 0)});
  c.saved = num(o.saved, c.created);
  c.rev = num(o.rev, 0, 0); // the save's revision: a tab writes only over the revision it loaded (store.js)
  const w = isObj(o.world) ? o.world : {};
  c.world.openingSeen = w.openingSeen !== false; // older campaigns resume directly
  // LoYa (W90): every part is checked on its own and only what is broken in it starts again (save-check.js); the clock first, the dates go by it
  c.world.clock = cleanClock(w.clock, o.log);
  c.world.party = cleanParty(w.party);
  c.world.parties = cleanParties(w.parties, c);
  c.world.settlements = cleanSettlements(w.settlements, c);
  // LoYa (W37): a save from before the garrisons were counted in the raid's own men: no place holds more than it starts with, or than a
  // column that took it back (24)
  for (const s of SETTLEMENTS) {
    const at = s.faction === 'resistance' ? null : c.world.settlements[s.id];
    if (!isObj(at) || (at.owner || s.faction) !== 'invader') continue;
    if (at.garrison > Math.max(24, s.garrison)) at.garrison = s.garrison;
    if (at.militia > s.militia) at.militia = s.militia;
  }
  c.world.heat = Math.min(100, num(w.heat, 0, 0));
  if (Number.isFinite(w.nextCounterAt) && w.nextCounterAt <= (c.world.clock.day + 366) * 24) c.world.nextCounterAt = w.nextCounterAt; // LoYa (W39): when his next counter-attack may set out (territory.js)
  if (Number.isFinite(w.countersSent) && w.countersSent >= 1 && w.countersSent <= 1000) c.world.countersSent = Math.floor(num(w.countersSent, 0, 0));
  c.world.counterattacks = cleanCounters(w.counterattacks, c);
  c.world.felt = cleanFelt(w.felt, c); // LoYa (W107): radios silenced and armour burnt
  c.world.seen = num(w.seen, 0, 0);
  c.world.rumourDay = num(w.rumourDay, 0, 0);
  c.world.camp = cleanCamp(w.camp, c);
  if (isObj(w.hunters))
    for (const [id, h] of Object.entries(w.hunters)) {
      if (!isObj(h) || !(isSpot(h) || isSpot(h.seen))) continue;
      // each field checked, in the order it was saved: where they stand, whether they hunt, their rest after a
      // rearguard (WP-W8), and what they know (WP-W7): where the band was last seen, how long they have searched
      const ok = {
        x: v => Number.isFinite(v),
        z: v => Number.isFinite(v),
        hunting: v => typeof v === 'boolean',
        rest: v => isObj(v) && Number.isFinite(v.day) && Number.isFinite(v.hour),
        seen: v => v === null || isSpot(v),
        search: v => Number.isFinite(v) && v >= 0,
        lost: v => typeof v === 'boolean',
      };
      const out = {};
      for (const [k, v] of Object.entries(h)) if (ok[k]?.(v)) out[k] = isObj(v) ? {...v} : v;
      if (!isSpot(out)) (delete out.x, delete out.z);
      out.hunting = !!out.hunting;
      c.world.hunters[id] = out;
    }
  const hunt = cleanHuntDates(cleanCampHunt(w.campHunt), c); // LoYa (W31)
  if (hunt) c.world.campHunt = hunt;
  if (Array.isArray(w.burnt)) c.world.burnt = w.burnt.filter(s => typeof s === 'string');
  c.world.aftermath = cleanAftermath(w.aftermath, c);
  const b = isObj(o.band) ? o.band : {};
  if (isObj(b.leader)) c.band.leader = {...c.band.leader, ...b.leader};
  c.band.fighters = cleanFighters(b.fighters, c.band.fighters);
  if (!b.rosterVersion && !b.fallen?.length) {
    const additions = fightersFromSquad(newSquad());
    for (const [id, fighter] of Object.entries(additions)) c.band.fighters[id] ??= fighter;
  }
  c.band.fallen = cleanFallen(b.fallen);
  if (isObj(o.lost) && Number.isFinite(o.lost.day)) c.lost = {day: o.lost.day, hour: num(o.lost.hour, 0, 0), camp: typeof o.lost.camp === 'string' ? o.lost.camp : null}; // LoYa: the war is lost (loya/defeat.js)
  if (isObj(o.ending) && Number.isFinite(o.ending.day)) c.ending = {day: o.ending.day, hour: num(o.ending.hour, 0, 0), seen: !!o.ending.seen}; // LoYa (W24): Yantis is free, and whether the ending was seen
  if (isObj(b.troops)) c.band.troops = cleanTroops(b.troops);
  if (isObj(o.stash)) c.stash = cleanStash(o.stash);
  c.armoury = cleanArmoury(o.armoury, newArmoury());
  c.goods = cleanGoods(o.goods);
  c.scrip = num(o.scrip, c.scrip, 0);
  if (isObj(o.record))
    for (const id of Object.keys(c.record))
      if (isObj(o.record[id])) c.record[id] = {played: num(o.record[id].played, 0, 0), won: num(o.record[id].won, 0, 0)};
  c.deployment = cleanDeployment(o.deployment, c);
  if (Array.isArray(o.settled)) c.settled = o.settled.filter(s => typeof s === 'string');
  c.ledger = cleanLedger(o.ledger);
  cleanArms(o.arms, c); // LoYa (W13), after the stash and the ledger
  c.log = cleanLog(o.log).slice(-LOG_LIMIT);
  c.world.campsLost = Number.isFinite(w.campsLost) ? Math.min(9, Math.floor(num(w.campsLost, 0, 0))) : c.log.filter(e => e.kind === 'overrun').length; // LoYa: an older save tells it by its log
  // saves from before entries had a seq: number them, and turn `seen` (then a position in the log) into a seq
  if (c.log.some(e => !Number.isFinite(e.seq))) {
    const wasIndex = c.world.seen;
    c.log.forEach((e, i) => (e.seq = i + 1));
    c.world.seen = Math.min(wasIndex, c.log.length);
  }
  cleanMarks(c);
  if (Array.isArray(o.migratedFrom)) c.migratedFrom = o.migratedFrom.filter(s => typeof s === 'string');
  return rememberPeople(c);
}

/**
 * A new campaign seeded from the older saves (raw JSON strings or null). The tactical squad brings its three rebels
 * (class and experience), scrip, trade goods, record and mission log; the Rebel Band brings its leader and troop
 * stacks. Stashes are added together: both are gear the player took. A save that does not parse is skipped.
 */
export function migrate({squad = null, band = null} = {}, opts = {}) {
  const c = newCampaign(opts);
  const from = [];
  if (squad) {
    let parsed = null;
    try {
      parsed = JSON.parse(squad);
    } catch {}
    if (isObj(parsed)) {
      const s = loadSquad(parsed);
      c.band.fighters = fightersFromSquad(s);
      c.stash = {...s.stash};
      c.goods = s.goods;
      c.scrip = s.scrip;
      c.record = s.record;
      c.log = s.log.slice(-LOG_LIMIT).map((e, i) => ({kind: 'mission', ...e, seq: i + 1}));
      from.push(SQUAD_KEY);
    }
  }
  if (band) {
    let parsed = null;
    try {
      parsed = JSON.parse(band);
    } catch {}
    if (isObj(parsed) && isObj(parsed.band)) {
      c.band.troops = cleanTroops(parsed.band);
      if (isObj(parsed.leader)) c.band.leader = {...c.band.leader, ...parsed.leader};
      const stash = cleanStash(parsed.stash);
      c.stash = from.length ? addCounts(c.stash, stash) : stash;
      from.push(BAND_KEY);
    }
  }
  cleanArms(null, c); // LoYa (W13)
  c.migratedFrom = from;
  return rememberPeople(c);
}

/**
 * Add an entry to the encounter log (kept to the last LOG_LIMIT). Each entry has a `seq` that only ever grows, so a
 * reader can remember where it got to (world.seen) however the log is trimmed. Returns the campaign.
 */
export function logEvent(c, entry) {
  c.log.push({day: c.world.clock.day, hour: c.world.clock.hour, ...entry, seq: (c.log.at(-1)?.seq || 0) + 1});
  if (c.log.length > LOG_LIMIT) c.log.splice(0, c.log.length - LOG_LIMIT);
  return c;
}

export {createStore} from './store.js'; // the save in browser storage, one writer at a time (WP-W24)
