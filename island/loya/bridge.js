// LoYa bridge, island side (docs/loya/BRIDGE.md): Partisan's encounter launch goes to a Claudov raid instead of Partisan's own
// tactical mission (convoy/), and the raid's result comes back into Partisan's mission bridge (shared/campaign/encounter.js:
// writeResult, then the map's usual settle). The deployment stays Partisan's: the squad picked and its kit reserved as Partisan
// does; the lead fighter (the first picked) is the rebel you play in the raid, the rest fight beside them and share the outcome.
import {daylight} from 'pp/shared/campaign/daylight.js';
import {writeResult} from 'pp/shared/campaign/encounter.js';
import {provinceAt, trueName} from 'pp/map/island.js';
import {counterTarget} from 'pp/shared/campaign/territory.js';
import {daysIn} from './people.js';
import {CITY, DISTRICT_MAPS, districtOf} from './districts.js';
import {NAMES} from 'pp/convoy/camp.js';
import {logEvent} from 'pp/shared/campaign/state.js';
import {alliesOf} from './allies.js';
import {levelOf, perkMap, perkPoints, LEVEL_XP, MAX_LEVEL} from './perks.js';

export const OP_KEY = 'loya-op',
  RESULT_KEY = 'loya-result',
  LOOK_KEY = 'loya-rebel-look';

/** Partisan's level for an encounter, as the operation type the Claudov raid knows (91-efc-loya-raid.js). */
const OP_OF = {
  roadblock: 'checkpoint',
  checkpoint: 'checkpoint',
  convoy: 'column',
  'forest-road': 'column',
  compound: 'depot',
  settlement: 'depot',
  village: 'depot',
  cave: 'ambush',
  hilltop: 'ambush',
};
/** The op type: Partisan's level, except an attack on a base (Fort Orion) is an 'outpost' raid (the mission maps lane's outpost map). */
const opOf = d => (d.level === 'compound' && d.at && provinceAt(d.at.x, d.at.z)?.kind === 'base' ? 'outpost' : OP_OF[d.level] || 'ambush');
/** Which Claudov map hosts a fight, by the seat nearest to it: towns and Fort Orion's side are Claudov's streets and
 * yards, the hill villages and the west are Simoun (Khamsin, 'sable', hosted the east until it became Yantov's Outskirts). In the capital it is the map of the
 * district fought over (S56, districts.js); the country round it keeps Claudov. */
const MAP_OF = {kastro: 'claudov', 'agia-marina': 'claudov', 'fort-orion': 'claudov', vrisi: 'simoun', myrtia: 'simoun'};
const mapOf = d => {
  const seat = d.at ? provinceAt(d.at.x, d.at.z)?.id : null;
  return (seat === CITY && districtOf(d)?.map) || (d.at ? MAP_OF[seat] || 'simoun' : 'claudov');
};

const read = k => {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null');
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

/** The op the game page reads for a deployment Partisan has just written (c.deployment). */
export function opFor(c) {
  const d = c.deployment,
    lead = d.fighters[0],
    f = c.band.fighters[lead];
  const looks = read(LOOK_KEY) || {};
  return {
    id: d.id,
    region: d.at ? provinceAt(d.at.x, d.at.z)?.id ?? null : null,
    place: d.at ? (id => id && trueName(id))(provinceAt(d.at.x, d.at.z)?.id) ?? null : null, // the region by its own people's name (ids are old names)
    op: opOf(d),
    level: d.level,
    defend: counterTarget(d.source) ? trueName(counterTarget(d.source)) : null, // the place an occupier column is marching on
    map: mapOf(d),
    night: daylight(c.world.clock.hour) < 0.5,
    seed: d.seed >>> 0 || 1,
    column: d.cargo ? {vehicles: d.vehicles || 3} : null,
    squad: d.fighters.length,
    allies: alliesOf(c, d.fighters, looks), // the ones who go in beside the lead
    rebel: {id: lead, name: NAMES[lead] || lead, level: levelOf(f), perks: perkMap(f), cosmetics: looks[lead] || f.cosmetics || null, home: f.homeName || null, days: daysIn(c, f)},
  };
}

/** Loadout and looks for one rebel, between operations: the game's operator screen with no operation (op 'loadout'), its kit from
 * Claudov's hideout (the stash is the Resistance stash), then back to the map. The game hides Ready up for it (core, 92-efc-loya-operator.js). */
export function openLoadout(c, id) {
  const f = c.band.fighters[id];
  if (!f) return false;
  const looks = read(LOOK_KEY) || {};
  const rebel = {id, name: NAMES[id] || id, level: levelOf(f), perks: perkMap(f), cosmetics: looks[id] || f.cosmetics || null, home: f.homeName || null, days: daysIn(c, f)};
  if (!write(OP_KEY, {id: null, op: 'loadout', rebel})) return false;
  location.href = 'index.html#loya-op';
  return true;
}

/** After Partisan's deploy() and a durable save: mark it entered (a reload without a result settles as withdrawn, as in
 * Partisan), write loya-op, and open the game page on the operator screen. */
export function launch(c, save) {
  c.deployment.entered = true;
  save();
  if (!write(OP_KEY, opFor(c))) return false;
  location.href = 'index.html#loya-op';
  return true;
}

/** Claudov's result as Partisan's: extracted = won, killed = lost (the lead is carried off), timeout = withdrawn. */
export function toPartisan(d, r) {
  const outcome = r.outcome === 'extracted' ? 'won' : r.outcome === 'killed' ? 'lost' : 'withdrawn';
  const lead = d.fighters[0];
  const fighters = {};
  for (const f of d.fighters)
    fighters[f] = {
      // an ally who went down in a raid you won comes home wounded, as in Partisan's own missions
      state: outcome === 'won' ? (r.allies?.[f]?.down ? 'wounded' : 'fit') : outcome === 'lost' ? (f === lead ? 'down' : 'wounded') : 'wounded',
      xp: f === lead ? Math.max(0, Math.round(r.xp || 0)) : outcome === 'won' ? 40 : 0, // Partisan's XP_PAY.won for the others
      kills: f === lead ? r.kills | 0 : r.allies?.[f]?.kills | 0,
    };
  return {outcome, fighters, kills: r.kills | 0, vehicles: d.cargo ? 3 : 0, destroyed: 0, captured: outcome === 'won' && d.level !== 'convoy'};
}

/** Claudov's raid maps by the names the player sees there. */
const MAP_NAMES = {claudov: 'Claudov', simoun: 'Simoun', kastri: 'Kastri', lykos: 'Lykos pass', outpost: 'Kastri outpost', convoy: 'Lykos pass', roadblock: 'Oros crossroads', elatos: 'Elatos ridge', ...DISTRICT_MAPS};

/** Quick raids from the game's title menu (Vincent 11 Dec: a 20-minute solo raid with a free loadout whose extracted items go to the
 * campaign's faction stash and count towards the campaign). The items are already in the Resistance stash: Claudov's stash, which
 * the island's Loadout opens. What the campaign takes from it here: the raid's experience for the rebel who played (career, so levels
 * and perk points), and a journal entry with what was brought home. No deployment is touched and no settlement changes hands: a
 * quick raid is not an operation on the map. Several quick raids played before the map opens arrive added up (raids, kills, items).
 * The journal entry keeps the result's id (`raid`), so a result found again after it was saved is not counted twice. */
export function takeQuick(c, r) {
  if (r.opId && c.log.some(e => e.kind === 'quick-raid' && e.raid === r.opId)) return null;
  const earners = [];
  if (r.xpBy && typeof r.xpBy === 'object' && Object.keys(r.xpBy).length) {
    for (const [id, raw] of Object.entries(r.xpBy)) {
      const f = c.band.fighters[id],
        xp = Math.max(0, Math.round(Number(raw) || 0));
      if (f && xp > 0) earners.push({id, f, xp});
    }
  }
  if (!earners.length && r.rebel && c.band.fighters[r.rebel]) {
    earners.push({id: r.rebel, f: c.band.fighters[r.rebel], xp: Math.max(0, r.xp | 0)});
  }
  const earned = earners.map(({id, f, xp}) => {
    const before = levelOf(f);
    if (xp) f.career = (f.career || 0) + xp;
    return {id, name: NAMES[id] || id, xp, career: f.career || 0, before, after: levelOf(f), points: perkPoints(f)};
  });
  const raids = Math.max(1, r.raids | 0),
    items = Array.isArray(r.items) ? r.items.length : 0,
    totalXp = earned.reduce((s, e) => s + e.xp, 0),
    entry = {
      kind: 'quick-raid',
      raid: r.opId || null,
      raids,
      extracted: Math.max(0, r.extracted | 0),
      kills: r.kills | 0,
      items,
      value: Math.max(0, Math.round(r.carriedValue || 0)),
      map: MAP_NAMES[r.map] || null,
      rebel: earned.length ? earned[0].id : null,
      rebelName: earned.length > 1 ? earned.map(e => e.name).join(' and ') : earned.length ? earned[0].name : null,
      xp: totalXp,
    };
  if (earned.length > 1) entry.xpBy = Object.fromEntries(earned.map(e => [e.id, e.xp]));
  logEvent(c, entry);
  const quick = {raids, items, value: Math.max(0, Math.round(r.carriedValue || 0))};
  report = earned.length > 1 ? {...earned[0], quick, earned} : earned.length ? {...earned[0], quick} : {quick};
  return r;
}

/** The stored text of the result taken into the campaign in memory, until a save of that campaign has succeeded (resultSaved). */
let taken = null;
/** After every successful campaign save (map/travel.js): the result is in the save now, so it can go. If the save never succeeds
 * (storage full, another tab saved first), the result stays and the next opening of the map takes it again from the older save. */
export function resultSaved() {
  if (taken === null) return;
  try {
    if (localStorage.getItem(RESULT_KEY) === taken) localStorage.removeItem(RESULT_KEY); // a raid finished since then stays
  } catch {}
  taken = null;
}

/** On opening the map: a waiting loya-result for this deployment is written into it (the map then settles it as usual); a quick
 * raid's result, alone or carried by an operation's (`quickRaids`), goes to takeQuick. The stored result is only removed by
 * resultSaved. Folds loya-rebel-look into the fighters. Returns the raw result or null. */
export function takeResult(c) {
  const looks = read(LOOK_KEY);
  if (looks) for (const [id, look] of Object.entries(looks)) if (c.band.fighters[id]) c.band.fighters[id].cosmetics = look;
  const r = read(RESULT_KEY);
  if (!r) return null;
  taken = localStorage.getItem(RESULT_KEY);
  if (r.quick || /^quick-/.test(String(r.opId || ''))) return takeQuick(c, r);
  const op = takeOperation(c, r),
    opReport = report,
    quick = r.quickRaids && typeof r.quickRaids === 'object' ? takeQuick(c, r.quickRaids) : null;
  if (op && quick && opReport) report = {...opReport, then: report}; // both are said, the operation first
  return op || quick;
}
function takeOperation(c, r) {
  const d = c.deployment;
  if (!d || r.opId !== d.id || d.result) return null; // another operation's, or already written into this one
  const lead = d.fighters[0],
    f = c.band.fighters[lead],
    before = levelOf(f);
  if (f) f.career = (f.career || 0) + Math.max(0, r.xp | 0);
  writeResult(c, d.id, toPartisan(d, r));
  if (f) report = {id: lead, name: NAMES[lead] || lead, xp: Math.max(0, r.xp | 0), career: f.career, before, after: levelOf(f), points: perkPoints(f)};
  return r;
}

/** What the last raid did for the lead rebel, said once on the map (map/campaign-ui.js): experience, a new level, perk points. */
let report = null;
export function takeReport() {
  const r = report;
  report = null;
  return r;
}
function reportOne(e) {
  const up = e.after > e.before,
    next = e.after < MAX_LEVEL ? ` ${LEVEL_XP[e.after + 1] - e.career} XP to level ${e.after + 1}.` : '';
  const pts = e.points > 0 ? ` ${e.points} perk point${e.points === 1 ? '' : 's'} to spend in Rebel band (P).` : '';
  return `${e.name} earned ${e.xp} XP${up ? ` and reached level ${e.after}!` : ` (level ${e.after}).`}${pts}${next}`;
}
/** The line the map shows: "Mila earned 160 XP and reached level 2. 1 perk point to spend in Rebel band (P)." */
export function reportLine(r) {
  if (!r) return '';
  if (r.then) return [reportLine({...r, then: null}), reportLine(r.then)].filter(Boolean).join(' ');
  const q = r.quick;
  const head = q
    ? `${q.raids > 1 ? `${q.raids} quick raids` : 'Quick raid'}: ${q.items ? `${q.items} item${q.items === 1 ? '' : 's'} (value ${q.value.toLocaleString('en-US')}) went to the Resistance stash.` : 'nothing extracted.'}`
    : '';
  if (q && !r.name) return head;
  if (Array.isArray(r.earned) && r.earned.length > 1) return `${head ? head + ' ' : ''}${r.earned.map(reportOne).join(' ')}`;
  return `${head ? head + ' ' : ''}${reportOne(r)}`;
}
