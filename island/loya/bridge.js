// LoYa bridge, island side (docs/loya/BRIDGE.md): Partisan's encounter launch goes to a Claudov raid instead of Partisan's own
// tactical mission (convoy/), and the raid's result comes back into Partisan's mission bridge (shared/campaign/encounter.js:
// writeResult, then the map's usual settle). The deployment stays Partisan's: the squad picked and its kit reserved as Partisan
// does; the lead fighter (the first picked) is the rebel you play in the raid, the rest fight beside them and share the outcome.
import {leaveFor} from './leave.js';
import {timeOf} from 'pp/shared/campaign/daylight.js';
import {undeploy, writeResult} from 'pp/shared/campaign/encounter.js';
import {byId, provinceAt, trueName} from 'pp/map/island.js';
import {counterSource, counterTarget} from 'pp/shared/campaign/territory.js';
import {daysIn} from './people.js';
import {CITY, DISTRICT_MAPS, districtOf} from './districts.js';
import {NAMES} from 'pp/convoy/camp.js';
import {logEvent} from 'pp/shared/campaign/state.js';
import {operation} from 'pp/shared/campaign/operations.js';
import {alliesOf, cityVolunteers, defenders, risers} from './allies.js';
import {moodOf} from './moods.js';
import {largeFight, markLarge} from './large.js';
import {burntAt, feltOf, isSilent} from './felt.js';
import {campOp} from './camp.js';
import {spoilsOf} from './spoils.js';
import {gunsIn} from './standard.js';
import {besideWords} from './gear.js';
import {cargoHome, newsHome, takenAlong} from './homecoming.js';
import {scoutFields, scoutHome} from './scout.js';
import {warOf} from './war-talk.js';
import {GEAR} from 'pp/band/troops.js';
import {describeManifest} from 'pp/shared/campaign/cargo.js';
import {XP_PAY} from 'pp/convoy/progression.js';
import {levelOf, perkMap, perkPoints, LEVEL_XP, MAX_LEVEL} from './perks.js';

export const OP_KEY = 'loya-op',
  RESULT_KEY = 'loya-result',
  LEFT_KEY = 'loya-left', // what a raid that had begun costs when no result comes: quit, reloaded, closed (src/efc/99k-efc-loya-pause.js)
  LOOK_KEY = 'loya-rebel-look',
  BEGAN_KEY = 'loya-op-began';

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
 * yards, Myrtia and Vrisi the village map (94h), the west is Simoun (Khamsin, 'sable', hosted the east until it became Yantov's Outskirts). In the capital it is the map of the
 * district fought over (S56, districts.js); the country round it keeps Claudov. */
export const MAP_OF = {kastro: 'claudov', 'agia-marina': 'claudov', 'fort-orion': 'claudov', vrisi: 'village', myrtia: 'village'};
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

/** The first raids of a campaign are easier (Vincent, 1 Jan 2027): until this many are won. The same three as the first hour's (first-hour.js). */
export const EARLY_RAIDS = 3;
/** How many raids the campaign has won, 0 to EARLY_RAIDS - 1, or null once its easy start is over. */
export const earlyOf = c => (w => (w < EARLY_RAIDS ? w : null))(operation(c).victories);

/** The op the game page reads for a deployment Partisan has just written (c.deployment). */
export function opFor(c) {
  const d = c.deployment,
    lead = d.fighters[0],
    f = c.band.fighters[lead];
  const looks = read(LOOK_KEY) || {},
    allies = alliesOf(c, d.fighters, looks), // the ones who go in beside the lead
    camp = campOp(c, d, allies.length), // the hunters have found the camp, or the band on the march: they come at you
    large = allies.length ? largeFight(c, d) : null, // SC7: one of the war's large battles, or null (large.js)
    volunteers = large ? large.people : d.source === CITY ? cityVolunteers(c) : d.variant?.settlement?.risen ? risers(c, d.source) : counterTarget(d.source) ? defenders(c, counterTarget(d.source)) : []; // allies.js. W23: one fighter from every place freed, for a raid on Yantov; W15: a town that rises; W79: a town you defend
  return {
    id: d.id,
    region: d.at ? provinceAt(d.at.x, d.at.z)?.id ?? null : null,
    place: d.at ? (id => id && trueName(id))(provinceAt(d.at.x, d.at.z)?.id) ?? null : null, // the region by its own people's name (ids are old names)
    op: d.enemy?.patrol ? 'ambush' : opOf(d),
    patrol: !!d.enemy?.patrol, // W69: met on the move (src/efc/99g-efc-loya-patrol.js)
    level: d.level,
    defend: counterTarget(d.source) ? trueName(counterTarget(d.source)) : camp?.defend ?? null, // the place an occupier column is marching on, the camp, or the high ground
    camp: camp?.camp ?? null, // the settlement that is the camp now (defend set too)
    hill: camp?.hill || false, // hunters have caught the band in the open: the high ground it holds, 'ridge' | 'coast' | 'country' (W59, W113, defend set too)
    prepared: !!d.variant?.prepared, // two hours spent digging in (stances.js): the raid starts in position (src/efc/99-efc-loya-prepared.js)
    response: d.variant?.response && earlyOf(c) !== null ? 0 : d.variant?.response?.tier ?? null, // the Occupation response, 0 to 3 (src/efc/99b-efc-loya-response.js); routine patrols while the campaign starts
    early: earlyOf(c), // raids won so far while the start is easy, else null (99b: HQ's squads; 99zzc: damage, extra Wardens, time to be picked up)
    map: mapOf(d),
    // how many men the band meets, and Partisan's measure of them against the usual fight there (0.6 to 2.4, contacts.js). `men`: all there are
    // at a place, a post or in a party, which the raid cannot outnumber (W37); a settlement's losses come back (enemyLosses)
    strength: large?.kind === 'hold' ? large.men : camp?.strength ?? counterSource(c, d.source)?.strength ?? d.enemy?.strength ?? null,
    force: d.variant?.strength ?? 1,
    men: large ? large.men : d.variant?.settlement ? (d.variant.settlement.garrison | 0) + (d.variant.settlement.militia | 0) : ['roadblock', 'post', 'hunters', 'convoy'].includes(d.enemy?.kind) ? d.enemy.strength : null,
    intent: d.variant?.settlement?.intent || null, // 'capture' | 'raid', settlements only
    target: byId(d.source) ? (d.source === CITY && districtOf(d) ? DISTRICT_MAPS[districtOf(d).map] : trueName(d.source)) : null, // (in Yantov the district) the settlement attacked, by its true name
    weather: d.variant?.weather || 'clear', // 'clear' | 'fog' | 'rain'
    time: timeOf(c.world.clock.hour), // 'dawn' | 'day' | 'dusk' | 'night'
    night: timeOf(c.world.clock.hour) === 'night',
    seed: d.seed >>> 0 || 1,
    // the vehicles the map shows; `armour`: its armoured cars come too, and the raid fields the APC and a fifth vehicle (97c, W39)
    column: d.cargo ? {vehicles: d.variant?.convoy?.vehicles?.length || 3, armour: d.variant?.convoy?.vehicles?.includes('humvee') ?? true} : null,
    squad: d.fighters.length,
    allies,
    volunteers,
    ...(large ? {large: {kind: large.kind, size: large.size, rebels: large.people.length}} : {}), // src/efc/99ze-efc-loya-large.js
    war: warOf(c, [...allies, ...volunteers], {region: d.at ? provinceAt(d.at.x, d.at.z)?.id : null, target: counterTarget(d.source) || d.source}), // W64: what the allies talk about (war-talk.js)
    mood: byId(d.source) || counterTarget(d.source) ? moodOf(c, byId(counterTarget(d.source) || d.source)) : null, // W15: how the people of the place fought over feel (moods.js)
    radioSilent: isSilent(c, d.source), // W107: silenced less than a day ago, headquarters hears nobody there (src/efc/99i-efc-loya-felt.js)
    armourBurnt: burntAt(c, d.source), // W107: 'APC' | 'half-track' burnt there last time and not replaced
    rebel: {id: lead, name: NAMES[lead] || lead, level: levelOf(f), perks: perkMap(f), cosmetics: looks[lead] || f.cosmetics || null, home: f.homeName || null, days: daysIn(c, f)},
    ...scoutFields(c, d), // W21: a walk through the town unarmed, or what an earlier one is worth to this raid (scout.js)
  };
}

/** Loadout and looks for one rebel, between operations: the game's operator screen with no operation (op 'loadout'), its kit from
 * Claudov's hideout (the stash is the Resistance stash), then back to the map. The game hides Ready up for it (core, 92-efc-loya-operator.js). */
export function openLoadout(c, id) {
  const f = c.band.fighters[id];
  if (!f) return false;
  const looks = read(LOOK_KEY) || {};
  const rebel = {id, name: NAMES[id] || id, level: levelOf(f), perks: perkMap(f), cosmetics: looks[id] || f.cosmetics || null, home: f.homeName || null, days: daysIn(c, f)};
  if (!write(OP_KEY, {id: null, op: 'loadout', rebel, beside: besideWords(c, id)})) return false;
  leaveFor('index.html#loya-op');
  return true;
}

/** After Partisan's deploy() and a durable save: mark it entered (once its raid has begun, coming back without a result settles
 * as withdrawn, as in Partisan; before that it is undone, takeBack), write loya-op, and open the game page on the operator screen. */
export function launch(c, save) {
  try {
    localStorage.removeItem(BEGAN_KEY);
  } catch {}
  c.deployment.entered = true;
  markLarge(c);
  save();
  if (!write(OP_KEY, {...opFor(c), ...takenAlong(c)})) return false;
  leaveFor('index.html#loya-op');
  return true;
}

/** On opening the map, after takeResult: the band left for an operation and its raid never began, for the game page writes the operation's id under
 * BEGAN_KEY when it does (src/efc/90e-efc-loya-return.js). Then coming back is free: the operation is undone. Returns whether it was. */
export function takeBack(c) {
  const d = c.deployment;
  return !!d?.entered && !d.result && read(BEGAN_KEY) !== d.id && undeploy(c);
}

/** The dead of a settlement's raid, shared between its garrison and its militia by their numbers (encounter.js caps each). */
function lossesOf(d, n) {
  const s = d.variant?.settlement;
  if (!s || !(n > 0)) return {};
  const all = (s.garrison | 0) + (s.militia | 0),
    men = d.variant.large?.men, // SC7: he brought in more men than the place holds; it loses the same share of its own
    dead = Math.round(men > all ? ((n | 0) * all) / men : n | 0),
    garrison = Math.min(s.garrison | 0, Math.round((dead * (s.garrison | 0)) / Math.max(1, all)));
  return {garrison, militia: Math.min(s.militia | 0, dead - garrison)};
}

/** How the fight for the place ended. A defence is decided by its own field, held or fallen. Otherwise: killed = lost, out of time =
 * withdrawn, and getting out wins only with the objective done; without it the band has been on a raid ('raid': loot and experience are
 * kept, the place still stands). A result with no `objective` (a raid finished before 22 Dec 2026) counts as won, as it did then. */
function placeOutcome(r) {
  if (r.scout && r.outcome === 'extracted') return 'raid'; // W21: nothing was fought for
  if (r.defence === 'held') return 'won';
  if (r.defence === 'fallen') return 'lost';
  if (r.outcome !== 'extracted') return r.outcome === 'killed' ? 'lost' : 'withdrawn';
  return r.objective && !r.objective.done ? 'raid' : 'won';
}

/** Claudov's result as Partisan's. The lead comes home as the raid left them (killed = carried off), whatever became of the place. */
export function toPartisan(d, r) {
  const outcome = placeOutcome(r),
    out = r.outcome === 'extracted';
  const lead = d.fighters[0];
  const fighters = {};
  // a raid that went wrong wounds the lead and the allies who went in (the result lists them); the others of the band never left the
  // rendezvous. A result that lists none is from before the allies, or a raid alone: then everyone sent is wounded, as it was
  const stayed = f => !!r.allies && Object.keys(r.allies).length > 0 && !r.allies[f];
  for (const f of d.fighters)
    fighters[f] = {
      // an ally who went down in a raid you came back from comes home wounded, as in Partisan's own missions
      state: f === lead ? (out ? 'fit' : r.outcome === 'killed' ? 'down' : 'wounded') : stayed(f) || ((out || outcome === 'won') && !r.allies?.[f]?.down) ? 'fit' : 'wounded',
      xp: f === lead ? Math.max(0, Math.round(r.xp || 0)) : outcome === 'won' ? XP_PAY.won : outcome === 'raid' ? XP_PAY.survived : 0,
      kills: f === lead ? r.kills | 0 : r.allies?.[f]?.kills | 0,
    };
  const {loot, goods} = out ? spoilsOf(r.spoils) : {loot: {}, goods: []};
  return {
    outcome,
    fighters,
    fallen: r.fallen, // who died for good (W14, fallen.js)
    felt: feltOf(extrasIn(r.extras), r.alarm), // what the island notices of it (W107, felt.js)
    kills: r.kills | 0,
    vehicles: d.cargo ? 3 : 0,
    destroyed: 0,
    captured: outcome === 'won' && opOf(d) !== 'column',
    enemyLosses: lossesOf(d, r.losses),
    ...(d.variant?.large ? {down: r.losses | 0} : {}), // SC7: how many of them fell to everybody, for the report
    loot, // what was carried out, as the band's equipment: it pays for promotions (spoils.js)
    goods,
    guns: out ? gunsIn(r.spoils, outcome === 'won' ? r.cargo : null) : {}, // their models, for standard issue (standard.js)
    cargo: out ? cargoHome(d, r) : null, // a convoy's load, what the band brings of it (homecoming.js)
  };
}

/** Claudov's raid maps by the names the player sees there. */
const MAP_NAMES = {claudov: 'Claudov', simoun: 'Simoun', kastri: 'Kastri', lykos: 'Lykos pass', outpost: 'Fort Orion', convoy: 'Lykos pass', forest: 'Forest road', village: 'Vineyard village', roadblock: 'Oros crossroads', elatos: 'Elatos ridge', ...DISTRICT_MAPS};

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
let taken = null,
  leftTaken = null; // the same for loya-left
/** After every successful campaign save (map/travel.js): the result is in the save now, so it can go. If the save never succeeds
 * (storage full, another tab saved first), the result stays and the next opening of the map takes it again from the older save. */
export function resultSaved() {
  try {
    if (leftTaken !== null && localStorage.getItem(LEFT_KEY) === leftTaken) localStorage.removeItem(LEFT_KEY);
  } catch {}
  leftTaken = null;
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
  const waiting = read(RESULT_KEY),
    r = leftOf(c, waiting) || waiting;
  if (!r) return null;
  taken = localStorage.getItem(RESULT_KEY);
  if (r.quick || /^quick-/.test(String(r.opId || ''))) return takeQuick(c, r);
  const op = takeOperation(c, r),
    opReport = report,
    quick = r.quickRaids && typeof r.quickRaids === 'object' ? takeQuick(c, r.quickRaids) : null;
  if (op && quick && opReport) report = {...opReport, then: report}; // both are said, the operation first
  return op || quick;
}
/** The raid of this deployment was left without a result: what the game had put down for that, with any quick raids that wait. Or null. */
function leftOf(c, waiting) {
  const left = read(LEFT_KEY);
  if (!left || !c.deployment || left.opId !== c.deployment.id || waiting?.opId === left.opId) return null;
  leftTaken = localStorage.getItem(LEFT_KEY);
  const quick = waiting?.quick ? waiting : waiting?.quickRaids;
  return quick ? {...left, quickRaids: quick} : left;
}
function takeOperation(c, r) {
  const d = c.deployment;
  if (!d || r.opId !== d.id || d.result) return null; // another operation's, or already written into this one
  const lead = d.fighters[0],
    f = c.band.fighters[lead],
    before = levelOf(f);
  if (f) f.career = (f.career || 0) + Math.max(0, r.xp | 0);
  const result = toPartisan(d, r);
  writeResult(c, d.id, result);
  scoutHome(c, d, r); // W21
  if (f && !r.left) report = {id: lead, name: NAMES[lead] || lead, xp: Math.max(0, r.xp | 0), career: f.career, before, after: levelOf(f), points: perkPoints(f), loot: lootWords(result.loot, r.outcome === 'extracted' ? gunsIn(r.spoils) : {}), goods: result.goods.length, cargo: describeManifest(d.result.cargo), extras: extrasIn(r.extras), rounds: roundWords(r.outcome === 'extracted' ? r.rounds : null)};
  if (r.left) report = null;
  const news = newsHome(c, r); // what was decoded on their radio (homecoming.js)
  if (news.length) report = {...report, news};
  return r;
}

/** Ammunition brought out, in the player's stash already: "45 rifle rounds, 10 pistol rounds". */
const ROUNDS = {ammo_rifle: 'rifle round', ammo_smg: 'SMG round', ammo_sniper: 'marksman round', ammo_shotgun: 'buckshot shell', ammo_pistol: 'pistol round'};
const roundWords = rounds =>
  Object.entries(ROUNDS)
    .map(([id, word]) => [Math.max(0, Math.floor(Number(rounds?.[id]) || 0)), word])
    .filter(([n]) => n)
    .map(([n, word]) => `${n} ${word}${n === 1 ? '' : 's'}`)
    .join(', ');

/** What was taken, the guns by their own names, with what each counts as in the stash when that is another: "2 MP7 (Submachine gun), 1 Medical kit". */
function lootWords(loot, guns) {
  const rest = {...loot},
    named = [];
  for (const [id, {kind, name, n}] of Object.entries(guns)) {
    if (name === id || !(rest[kind] >= n)) continue;
    rest[kind] -= n;
    named.push(`${n} ${name}${name === GEAR[kind].label ? '' : ` (${GEAR[kind].label})`}`);
  }
  return [...named, describeManifest(rest)].filter(Boolean).join(', ');
}

/** The raid's optional objectives as the game sent them (W86, src/efc/99h-efc-loya-extras.js), checked: [{id, kind, done, xp}]. */
const extrasIn = list =>
  (Array.isArray(list) ? list : [])
    .filter(x => ['radio', 'armour', 'home'].includes(x?.id))
    .map(x => ({id: x.id, kind: x.kind === 'halftrack' ? 'half-track' : 'APC', done: x.done === true, xp: Math.max(0, x.xp | 0)}));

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
  const got = [e.loot, e.rounds, e.goods ? `${e.goods} thing${e.goods === 1 ? '' : 's'} to trade` : ''].filter(Boolean).join(', ');
  const taken = (got ? ` Taken for the band: ${got}.` : '') + (e.cargo ? ` From the convoy's crates: ${e.cargo}.` : '');
  return `${e.name} earned ${e.xp} XP${up ? ` and reached level ${e.after}!` : ` (level ${e.after}).`}${pts}${next}${taken}`;
}
/** The line the map shows: "Mila earned 160 XP and reached level 2. 1 perk point to spend in Rebel band (P)." */
export function reportLine(r) {
  if (!r) return '';
  if (r.then) return [reportLine({...r, then: null}), reportLine(r.then)].filter(Boolean).join(' ');
  if (r.news) return [reportLine({...r, news: null}), 'Heard on their radio:', ...r.news].filter(Boolean).join(' ');
  const q = r.quick;
  const head = q
    ? `${q.raids > 1 ? `${q.raids} quick raids` : 'Quick raid'}: ${q.items ? `${q.items} item${q.items === 1 ? '' : 's'} (value ${q.value.toLocaleString('en-US')}) went to the Resistance stash.` : 'nothing extracted.'}`
    : '';
  if (q && !r.name) return head;
  if (Array.isArray(r.earned) && r.earned.length > 1) return `${head ? head + ' ' : ''}${r.earned.map(reportOne).join(' ')}`;
  return `${head ? head + ' ' : ''}${reportOne(r)}`;
}
