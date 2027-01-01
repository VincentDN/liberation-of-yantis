// Whole campaigns from the first morning to the liberation of Yantov, headless (card W8). Ported from Partisan's campaign bench
// (partisan-project/tools/campaign: simulate, policy, report): the real rules run (world, contacts, encounter, territory, defence) and a
// simple player gives the orders. New here: raids are played, not auto-resolved. A raid is a dice roll with the player's chance to come
// home and to have cleared the target by then, and its result (target, losses, loot, defence held or fallen) goes through LoYa's own
// bridge (toPartisan). The meeting rules are those of map/campaign-ui.js.
// Bigger garrisons make coming home less likely (W30). It changes no rule. Usage: node tools/dev/island/campaign-sim.mjs [campaigns=200] [days=120] [json file] [filter, as 'steady 0.7'].
// CLEAR=0.6 (chance that the target is cleared before going home, 0.8 without it) and LOOT=0 (nothing carried out) or best (always a rifle that promotes) try other players;
// CAMP=ignore (nobody answers the hunt for the camp, W31) or move (the camp moves to where the band is as soon as it is found) instead of going there to fight;
// LARGE=1: with the large battles of late in the war (SC7, island/loya/large.js); assumed: a won one costs up to three quarters of the volunteers, a lost one half to all of them;
// LOYA_WHATIF (pp.mjs) tries other numbers; the numbers proposed for settling a fight from the map (W84): LOYA_WHATIF="$(cat tools/dev/island/whatif-auto.json)"
// ODDS=novice, average or good: every kind of raid has the chance the stand-in of that level had in real raids (raid-odds.json, U41), one or two allies and three or more
// counted apart, instead of one chance for all (U43). The 0.5, 0.7 and 0.9 then only tell the rows apart: ask for one of them.
import './pp.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {availableParallelism} from 'node:os';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {createWorld, HOURS_PER_SECOND} = await import('pp/shared/campaign/world.js');
const {buildNav, findPath, groundAt} = await import('pp/shared/campaign/nav.js');
const {SOURCES, sourceFor, encounterFor, readResults, settlementSource, ownerOf, isGone} = await import('pp/shared/campaign/contacts.js');
const {deploy, enter, writeResult, settle} = await import('pp/shared/campaign/encounter.js');
const {counterSource, counterTarget, provisions} = await import('pp/shared/campaign/territory.js');
const {campOf, CAMP_RANGE, FIRST_CAMP} = await import('pp/shared/campaign/defence.js');
const {withdrawWithRearguard, scatter, stancesFor, caughtBy} = await import('pp/shared/campaign/stances.js');
const {rest, safeHaven} = await import('pp/shared/campaign/operations.js');
const {response} = await import('pp/shared/campaign/response.js');
const {recruit, volunteersAvailable, villageAvailable, villageStock, barterValue, barterQuote, barter, ROSTER_LIMIT} = await import('pp/shared/campaign/village.js');
const {promote} = await import('pp/convoy/progression.js');
const {SQUAD_MIN, SQUAD_MAX} = await import('pp/convoy/roster.js');
const {TROOPS} = await import('pp/band/troops.js');
const {SETTLEMENTS, PARTY_SPOTS, byId} = await import('pp/map/island.js');
const {toPartisan, opFor} = await import('pp/loya/bridge.js');
const {LARGE, markLarge} = await import('pp/loya/large.js');
if (process.env.LARGE === '1') LARGE.on = true;
const {FELT, isSilent, burntAt} = await import('pp/loya/felt.js');
const {alliesOf} = await import('pp/loya/allies.js');
const {moveCamp, campSite} = await import('pp/loya/camp-hunt.js');
const {campFight, campOp} = await import('pp/loya/camp.js');
const {sentTo} = await import('pp/shared/campaign/hunt.js');
const CAMP = process.env.CAMP || 'defend';
/** W109. SUPPLY: supply raids (W60) on places the Occupier holds, any of these words: 'first' (one at every place before it is fought for), 'soften' (until
 * half its men are left), 'wait' (one a day in Yantov while a freed district is held, instead of resting beside it). Won with the cache carried out: CACHE, as likely as clearing a target.
 * QUIET: share of the raids come home from that never raised the alarm (W107). Clearing a post without that takes the radio first (its loss is heard otherwise), so a map
 * without one is never quiet unless the raid is for supplies. RADIO: how often the radio is silenced in the other raids, too late to stay quiet. ARMOUR: how often the vehicle is burnt where one stands.
 * That a silenced or unarmoured place is easier to raid next time is counted (silentRaids, armourSpared), not played. */
const SUPPLY = process.env.SUPPLY || '', CACHE = Number(process.env.CACHE ?? 0.8), QUIET = Number(process.env.QUIET || 0), RADIO = Number(process.env.RADIO || 0), ARMOUR = Number(process.env.ARMOUR || 0);
const ODDS = process.env.ODDS ? JSON.parse(readFileSync(new URL('./raid-odds.json', import.meta.url), 'utf8'))[process.env.ODDS] : null;
/** The kind of raid as play-odds.mjs names it. */
function oddsKind(k, camp) {
  if (camp) return 'camp defence';
  if (k.source.kind === 'counterattack') return byId(counterTarget(k.id))?.kind === 'fort' ? 'fort defence' : 'town defence';
  const own = {'oros-roadblock': 'roadblock', 'korfos-checkpoint': 'checkpoint', 'orion-patrol': 'patrol post', raiders: 'raiders in the hills', 'supply-convoy': 'supply convoy', 'fuel-convoy': 'fuel convoy', 'armoured-column': 'armoured column'}[k.id];
  if (own || k.source.kind !== 'settlement') return own || 'hunter column';
  return k.id === CAPITAL ? 'Yantov' : ['fort', 'town'].includes(byId(k.id)?.kind) ? byId(k.id).kind : 'village';
}
const GAME = f => readFileSync(new URL(`../../../src/efc/${f}`, import.meta.url), 'utf8');
/** The raid maps with a radio set and those with a street for armour, from the game's own tables. */
const mapsIn = (file, name) => new Set([...GAME(file).match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\n\\};`))[1].matchAll(/^ {2}(\w+):/gm)].map(x => x[1]));
const RADIO_MAPS = mapsIn('96d-efc-loya-radio-cut.js', 'EFC_CUT_AT'), ARMOUR_MAPS = mapsIn('97l-efc-loya-armour.js', 'EFC_ARM_MAPS');
/** W84. AUTO=0.5: posts and convoys the map offers to settle at that chance or better are settled there (shared/campaign/auto-resolve.js), not played.
 * AUTO_AMMO=1: everybody has a gun and rounds enough each time; without it the band has what the game gives it. */
const RIFLES = new Set(['ak74', 'ak74m', 'ak15k', 'smg', 'shotgun', 'rpk', 'hunting', 'svd', 'mk14', 'pkm']);
const AUTO = Number(process.env.AUTO || 0), AUTO_AMMO = process.env.AUTO_AMMO === '1';
const {autoPreview, resolveAuto} = await import('pp/shared/campaign/auto-resolve.js');
const {starterKit} = await import('pp/shared/campaign/starter-kit.js');
const {persuasion} = await import('pp/shared/campaign/dialogue.js');
const TRADE = process.env.TRADE || ''; // 'villages' or 'all': the player also trades there for what a promotion needs, and asks for one more volunteer (W66)
const {gearOf} = await import('pp/loya/spoils.js');
const {standardKinds} = await import('pp/loya/standard.js');
const {squadMin} = await import('pp/loya/fallen.js');
const {moodOf} = await import('pp/loya/moods.js');
const {cityState} = await import('pp/loya/yantov.js');

export const CAPITAL = 'kastro';
const CONTACT = 12, RAID = 22, CLEAR = 34; // map/campaign-ui.js
export const RAID_MINUTES = 20; // assumed: a raid with its loading and summary, for the hours of play
const ALLY_DOWN = Number(process.env.DOWN ?? 0.14); // chance that an ally beside you is down at the end of a raid you come home from: 5 of 35 in 18 raids of the campaign run of 22 Dec 2026 (a stand-in player who revives nobody)
/** W14. ALLY_LOST: the same in a raid that kills you (12 of 12 in that run); assumed: SAVE: chance that one who is down is reached in time and does not go down again.
 * Then the game's own rules (98h-efc-loya-loss.js): killed with an ally on their feet, everybody is carried home; with nobody standing WIPE of them die (EFC_LOSS.wipe there; WIPE=99: all, the hard version).
 * RECOVER: chance that the recovery raid the game then offers once (40d) brings them home after all.
 * DEATHS=0: nobody dies, as before 22 Dec 2026. */
const ALLY_LOST = Number(process.env.LOST ?? 1), SAVE = Number(process.env.SAVE ?? 0.7), WIPE = Number(process.env.WIPE ?? 1), RECOVER = Number(process.env.RECOVER ?? 0.5), DEATHS = process.env.DEATHS !== '0';
export const CLEARS = Number(process.env.CLEAR ?? 0.8); // assumed: chance that the target is cleared in a raid you come home from
/** A place worn down below a village's 16 men fields fewer of them, and never more than it has left (efcObjWardens there): easier to survive. EASE=0: not, as before W109. */
const EASE = process.env.EASE !== '0';
/** Wardens on the map, as src/efc/91e-efc-loya-objective.js counts them, by allies and the island's force. Assumed: every man more than a small
 * place fields is as dangerous as the others, so twice the men is surviving the same raid twice over. */
function wardens(allies, force, men = Infinity) {
  const n = Math.min(4, Math.max(0, allies)), bots = 11 + [0, 2, 5, 7, 10][n], kept = 2 + [0, 0, 1, 1, 2][n], most = bots - kept;
  if (EASE && force < 1.6) return Math.min(Math.max(3, men), Math.max(3, Math.round((most * Math.max(0.6, force)) / 1.6)));
  return Math.min(EASE ? Math.max(3, men) : Infinity, most + Math.round(Math.min(1, Math.max(0, (force - 1.6) / 0.8)) * Math.min(most / 2, Math.max(0, 24 - kept - most))));
}
const LOOT = process.env.LOOT !== '0';
/** Assumed: what a player carries out: one gun in each of the two weapon slots, off the bodies of eight Wardens, and sometimes armour, a trauma
 * kit or a part, at about the odds of src/efc/24-efc-loot-tables.js for them. What they carry is the game's own table for the response
 * (src/efc/40j-efc-loya-enemy-guns.js, 1 Jan 2027); one in eight stands at an elite post, every second raid has a gunner, every third a marksman.
 * LOOT=best: the player always looks for a rifle that promotes somebody, else they take any gun. */
const ARMS = GAME('40j-efc-loya-enemy-guns.js'), ROWS = new Function(`${ARMS.match(/const EFC_ARMS_BY = [\s\S]*?\n\];\nconst EFC_ARMS_ELITE = .*/)[0]}; return [...EFC_ARMS_BY, EFC_ARMS_ELITE];`)();
const SMG = ['mp5', 'ppsh41', 'vector'], BUILD = {railed: 'ak_railhg', braked: 'ak_railhg', full: 'ak_railhg', quiet: 'ak_railhg', draco: 'ak_draco', ak15k: 'ak_15k', gunner: 'ak_rpk'};
const VEST = {id: 'armor_t1', kind: 'armor', name: 'Vest', value: 3000};
const EXTRAS = [[0.5, VEST], [0.25, {id: 'armor_t2', kind: 'armor', name: 'Plate carrier', value: 9000}],
  [0.5, {id: 'med_kit', kind: 'med', name: 'Trauma kit', value: 2400}], [0.25, {id: 'part_dot', kind: 'attachment', name: 'Red dot', value: 1500}], [0.1, {id: 'part_can', kind: 'attachment', name: 'Suppressor', value: 2500}]];
/** W72: the band's rare kit, for two weapons crates, a medical crate and two lockers opened in a raid; the odds are the tables' own. */
const RARE = [[0.17, 'mine_at', 'mine', 'Land mine'], [0.12, 'cargo_surgical', 'cargo', 'Surgical kit'], [0.09, 'part_acog', 'attachment', 'Scope'], [0.05, 'cargo_gp25', 'cargo', 'GP-25'], [0.05, 'cargo_fpv', 'cargo', 'Strike drone'],
  [0.04, 'cargo_jammer', 'cargo', 'Jammer'], [0.04, 'cargo_quad', 'cargo', 'Quadcopter'], [0.04, 'cargo_finder', 'cargo', 'Rangefinder']].map(([p, id, kind, name]) => [p, {id, kind, name, value: 2500}]);
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
function gun(rand, row) {
  let r = rand() * row.reduce((n, [w]) => n + w, 0);
  return armed(row.find(([w]) => (r -= w) < 0)?.[1] || 'plain');
}
function armed(k) {
  const g = {kind: 'weapon', value: 4900, name: k};
  if (k === 'scoped' || k === 'heavyMosin') return {...g, id: 'w_mosin', cat: 'sniper', parts: ['part_mos_pu', ...(k === 'scoped' ? [] : ['part_mos_heavy'])]};
  if (SMG.includes(k)) return {...g, id: `w_${k}`, cat: 'smg'};
  if (k === 'rem870' || k === 'stg44') return {...g, id: `w_${k}`, cat: k === 'stg44' ? 'ar' : 'shotgun'};
  return {...g, id: 'w_ak47', cat: 'ar', ...(BUILD[k] && {parts: [`part_${BUILD[k]}`]})};
}
function spoils(rand, firstVest, luck, tier, leader) {
  const bodies = Array.from({length: 8}, (_, i) => gun(rand, i ? ROWS[tier] : ROWS.at(-1)));
  if (rand() < 0.5) bodies[1] = armed('gunner');
  if (rand() < 0.33) bodies[2] = armed(rand() < 0.5 ? 'scoped' : 'heavyMosin');
  if (leader) bodies[3] = armed('railed'); // until somebody is promoted (97e)
  const long = bodies.filter(g => g.cat === 'ar' || g.cat === 'sniper'), short = bodies.filter(g => !long.includes(g));
  const wanted = process.env.LOOT === 'best' && long.find(g => gearOf(g) === 'ak74m');
  const extras = EXTRAS.filter(([p, item]) => rand() < p || (firstVest && item === VEST)).map(([, item]) => item); // the roadblock's vest (97e, W25)
  return [wanted || pick(long, rand), pick(short, rand), ...extras, ...RARE.filter(([p]) => luck() < p).map(([, item]) => item)].filter(Boolean);
}
const HOMES = {raiders: PARTY_SPOTS.raiders, 'orion-hunters': PARTY_SPOTS.column};
const POSTS = {'oros-roadblock': SOURCES['oros-roadblock'].at, 'orion-patrol': PARTY_SPOTS.orion, 'korfos-checkpoint': PARTY_SPOTS.korfos};
const VEHICLES = Object.fromEntries(Object.entries(SOURCES).filter(([, s]) => s.vehicles).map(([id, s]) => [id, s.vehicles.length]));
const SEATS = SETTLEMENTS.filter(s => s.faction === 'invader');
export const elapsed = c => (c.world.clock.day - 1) * 24 + c.world.clock.hour - 8; // hours since the first morning (08:00)
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const fitOf = c => Object.keys(c.band.fighters).filter(id => !c.band.fighters[id].wounded);
let nav;

/** Players. order: what they go after ('yantov' as soon as the rule lets it be freed (W22, loya/yantov.js); 'seats' nearest occupied place first, Yantov last; 'all' convoys and posts
 * as well). squad: how many they send. healTo: they rest until this many are fit. defend: they answer counter-attacks. */
export const PLAYERS = {
  rush: {label: 'Straight for Yantov', order: 'yantov', squad: SQUAD_MAX, healTo: SQUAD_MIN, defend: true},
  steady: {label: 'Town by town', order: 'seats', squad: SQUAD_MAX, healTo: 8, defend: true},
  careful: {label: 'Town by town, sends six', order: 'seats', squad: SQUAD_MIN, healTo: 8, defend: true},
  thorough: {label: 'Convoys and posts first', order: 'all', squad: SQUAD_MAX, healTo: 8, defend: true},
};

/** One campaign. skill: the chance to come home from a raid, clear: to have cleared its target by then (a defence: skill alone). Ends when Yantov is free (`island`: all four
 * occupied places were free at that moment), when the band has no legal move left, or after `days` (counted from the first morning).
 * from: a saved campaign to carry on with instead of a new one. */
export function simulate({seed, player = 'steady', skill = 0.7, clear = CLEARS, days = 120, from = null}) {
  const P = PLAYERS[player];
  nav ||= buildNav();
  let r = (seed * 2654435761) >>> 0;
  const rand = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
  let r2 = (seed * 40503 + 7) >>> 0;
  const die = () => (r2 = (Math.imul(r2, 1664525) + 1013904223) >>> 0) / 4294967296;
  let r3 = (seed * 69069 + 11) >>> 0;
  const luck = () => (r3 = (Math.imul(r3, 1664525) + 1013904223) >>> 0) / 4294967296;
  let r4 = (seed * 40009 + 13) >>> 0;
  const hush = () => (r4 = (Math.imul(r4, 1664525) + 1013904223) >>> 0) / 4294967296;
  const supplied = {}; // place -> campaign hour of its last supply raid
  let c = from ? normalize(from) : newCampaign({id: `soak-${seed}`, seed});
  c.world.party ||= {x: PARTY_SPOTS.player[0], z: PARTY_SPOTS.player[1], route: null};
  let world, ignored = null, nextPlan = 0;
  let lastLoss = null;
  const beaten = new Set();
  const m = {met: {}, seed, player, skill, clear, raids: 0, lost: 0, stood: 0, forces: {}, lostTo: {}, rearguards: 0, scatters: 0, restHours: 0, caught: 0, caughtShort: 0, overruns: 0,
    counters: 0, held: 0, fallen: 0, campFound: 0, campHeld: 0, campLost: 0, campMoved: 0, campLed: 0, supplyRaids: 0, supplyWon: 0, heard: 0, quiet: 0, radios: 0, silentRaids: 0, armourMet: 0, armourBurnt: 0, armourSpared: 0, autos: 0, autosWon: 0, autoHurt: 0, offers: [], fights: [], hills: 0, hillsHeld: 0, foundAt: [], deaths: 0, large: {}, largeWon: 0, volunteers: 0, sent: [], wipes: 0, fewest: 99, promotions: 0, trades: 0, promotedAt: [], firstStandard: null, firstPromotion: null, recruits: 0, firstFreed: null, risen: 0, rose: 0, shutEver: 0, moods: null, cityRaids: 0, cityFrom: null, cityForces: [], yantov: null, island: null, deadEnd: null};
  const load = () => {
    c = normalize(JSON.parse(JSON.stringify(c)));
    world = createWorld(c, {nav, party: c.world.party, hunters: HOMES, vehicles: VEHICLES});
  };
  load();
  const news = s => {
    for (const e of s.territory) {
      if (e.kind === 'out') m.counters++;
      if (e.kind === 'retaken') m.fallen++;
      if (e.kind === 'rose') m.rose++; // W15
    }
    for (const e of s.camp || []) {
      if (e.kind === 'found') m.campFound++, m.foundAt.push(elapsed(c));
      if (e.kind === 'broken') m.campHeld++;
      if (e.kind === 'fallen') m.campLost++;
      if (e.kind === 'led') m.campLed++;
    }
    return s;
  };
  /** Where every enemy stands, in the order the map looks for contacts. */
  function contacts() {
    const out = [];
    for (const id of Object.keys(SOURCES)) {
      if (isGone(c, id)) continue;
      const h = c.world.hunters[id];
      const at = POSTS[id] ? {x: POSTS[id][0], z: POSTS[id][1]} : HOMES[id] ? (Number.isFinite(h?.x) ? h : {x: HOMES[id][0], z: HOMES[id][1]}) : world.convoy(id)?.[0];
      if (at) out.push({id, source: sourceFor(c, id), at: {x: at.x, z: at.z}, r: CONTACT});
    }
    for (const a of Object.values(c.world.counterattacks)) {
      const source = counterSource(c, a.id);
      if (source) out.push({id: a.id, source, at: {x: a.x, z: a.z}, r: CONTACT});
    }
    for (const s of SETTLEMENTS) if (ownerOf(c, s) === 'invader') out.push({id: s.id, source: settlementSource(s, c), at: {x: s.x, z: s.z}, r: RAID});
    return out;
  }
  const contactAt = () => contacts().find(p => dist(c.world.party, p.at) < p.r);
  const need = src => squadMin(c, src.kind === 'roadblock');

  /** The best squad to settle this fight from the map with, or null when the map does not offer it (W84). */
  function offer(e, fit) {
    for (const [id, f] of Object.entries(c.band.fighters)) {
      f.kit ||= starterKit(id); // as opening the kit screen does (map/kit-screen.js)
      if (AUTO_AMMO) f.kit.primary.mag.rounds = [[f.kit.primary.mag.rounds[0]?.[0] || starterKit(id).primary.mag.rounds[0][0], 60]];
    }
    let best = null, supplied = false, strong = false;
    for (let n = SQUAD_MIN; n <= Math.min(SQUAD_MAX, fit.length); n++) {
      const plan = autoPreview(c, {...e, fighters: fit}).equipment.sort((a, b) => b.strength - a.strength), need = w => Math.max(2, Math.ceil((e.enemy.strength * (w.weapon === 'tt' ? 4 : w.weapon === 'hunting' ? 2 : 3)) / n));
      const fighters = plan.filter(w => w.weapon && w.rounds >= need(w)).slice(0, n).map(w => w.id), p = fighters.length === n && autoPreview(c, {...e, fighters});
      if (p) (supplied ||= p.supplied), (strong ||= p.ratio >= 2.5 || !!e.enemy.patrol);
      if (p && p.eligible && (!best || p.odds > best.p.odds)) best = {fighters, p};
    }
    m.offers.push({at: elapsed(c), id: e.source, odds: best?.p.odds ?? null, supplied, strong});
    return best && best.p.odds >= AUTO ? best : null;
  }
  /** What a fight with a post or a convoy cost and paid, played or settled from the map: {id, auto, won, xp, guns, gear, worth, goods, hurt, hours, dead}. */
  function fought(k, auto, before, r) {
    const gain = Object.entries(c.stash).map(([g, n]) => [g, n - (before.stash[g] || 0)]).filter(([, n]) => n > 0);
    m.fights.push({id: k.id, auto, won: r.outcome === 'won', xp: Object.values(r.fighters).reduce((n, f) => n + f.xp, 0), guns: gain.filter(([g]) => RIFLES.has(g)).reduce((n, [, k]) => n + k, 0), ak74: gain.find(([g]) => g === 'ak74')?.[1] || 0,
      gear: gain.reduce((n, [, k]) => n + k, 0), worth: gain.reduce((n, [g, k]) => n + k * barterValue(g), 0), goods: c.goods.length - before.goods, sent: Object.keys(r.fighters).length,
      hurt: Object.values(r.fighters).filter(f => f.state !== 'fit').length, hours: Object.values(r.fighters).reduce((n, f) => n + ({wounded: 24, down: 48}[f.state] || 0), 0), dead: c.band.fallen.length - before.fallen});
  }
  const counted = () => ({stash: {...c.stash}, goods: c.goods.length, fallen: c.band.fallen.length});
  /** W109: is this raid one for supplies? In Yantov the game says so (`hold`), elsewhere the player does (SUPPLY). */
  const goesForSupplies = k => k.source.kind === 'settlement' && (k.id === CAPITAL ? !!cityState(c).hold : (SUPPLY.includes('first') && supplied[k.id] === undefined) || (SUPPLY.includes('soften') && k.source.strength > (byId(k.id).garrison + byId(k.id).militia) / 2));
  const cityDue = () => SUPPLY.includes('wait') && !!cityState(c).hold && !(elapsed(c) - supplied[CAPITAL] < 24);
  /** What of this raid the island will feel (W107), as the game would send it: {alarm, extras}. */
  function noticed(home, supplies) {
    const op = opFor(c);
    op.map = {roadblock: 'roadblock', checkpoint: 'river'}[op.level] || (op.op === 'outpost' ? 'outpost' : op.map); // as src/efc/94c-efc-loya-missions.js does
    const heard = !op.defend && !op.column && !op.patrol, set = heard && RADIO_MAPS.has(op.map) && !op.radioSilent, quiet = heard && home && (supplies || set || op.radioSilent) && hush() < QUIET;
    const cut = set && ((quiet && !supplies) || hush() < RADIO), street = heard && ARMOUR_MAPS.has(op.map) && (op.response >= 3 || (op.response === 2 && op.seed % 2 === 0)), met = street && !op.armourBurnt, burnt = met && home && hush() < ARMOUR;
    m.heard += heard ? 1 : 0, m.quiet += quiet ? 1 : 0, m.radios += cut ? 1 : 0, m.silentRaids += heard && op.radioSilent ? 1 : 0, m.armourMet += met ? 1 : 0, m.armourBurnt += burnt ? 1 : 0, m.armourSpared += street && op.armourBurnt ? 1 : 0;
    return heard ? {alarm: !quiet, extras: [...(set ? [{id: 'radio', done: cut}] : []), ...(met ? [{id: 'armour', kind: 'apc', done: burnt}] : [])]} : {};
  }
  function raid(k) {
    const at = c.world.party, camp = campOf(c, SETTLEMENTS), fit = fitOf(c);
    const e = encounterFor(c, k.id, k.source, {ground: groundAt(nav, at.x, at.z), nearCamp: camp.id === FIRST_CAMP && dist(at, camp) < CAMP_RANGE});
    if (goesForSupplies(k)) e.variant.settlement.intent = 'raid', supplied[k.id] = elapsed(c);
    e.fighters = fit.slice(0, k.source.kind === 'roadblock' ? 3 : P.squad);
    const from = AUTO && ['post', 'convoy'].includes(k.source.kind) ? offer(e, fit) : null;
    if (from) {
      const was = counted(), {result} = resolveAuto(c, {...e, fighters: from.fighters, at: k.at});
      fought(k, true, was, result);
      m.deaths += c.band.fallen.length - was.fallen, m.fewest = Math.min(m.fewest, Object.keys(c.band.fighters).length);
      m.autos++, (m.autosWon += result.outcome === 'won' ? 1 : 0), (m.autoHurt += Object.values(result.fighters).filter(f => f.state !== 'fit').length);
      if (result.outcome === 'won') beaten.add(k.id);
      return back(k);
    }
    deploy(c, {...e, at: k.source.kind === 'hunters' ? {x: at.x, z: at.z} : k.at});
    enter(c, e.id);
    const big = markLarge(c);
    if (e.variant.settlement?.risen) m.risen++; // W15: its people beside the band; that they make the raid easier is not counted
    const force = e.variant.strength, allied = alliesOf(c, e.fighters).length, atCamp = !!campFight(c, k.id, at), kind = ODDS && oddsKind(k, atCamp), home = rand() < (ODDS ? ODDS[kind][allied > 2 ? 1 : 0] : skill ** (k.source.kind === 'settlement' ? wardens(allied, force, k.source.strength) / wardens(allied, 1.6) : Math.max(1, wardens(allied, Math.max(1.6, force)) / wardens(allied, 1.6)))), hill = !!campOp(c, c.deployment, allied)?.hill, defence = k.source.kind === 'counterattack' || atCamp || hill, supplies = e.variant.settlement?.intent === 'raid', won = home && (defence || ODDS || rand() < (supplies ? CACHE : clear)), kills = home ? 4 + Math.floor(rand() * 6) : Math.floor(rand() * 6);
    const allies = Object.fromEntries(alliesOf(c, e.fighters).map(a => [a.id, {down: rand() < (home || !DEATHS ? ALLY_DOWN : ALLY_LOST), kills: 1}]));
    // who died: the dice of its own (die), so a campaign without deaths rolls as it always did
    const downs = DEATHS ? Object.keys(allies).filter(id => allies[id].down) : [], wiped = DEATHS && !home && Object.keys(allies).length === downs.length && die() >= RECOVER;
    const fallen = downs.filter(() => (wiped ? true : home && die() >= SAVE)).map(id => ({id, name: id, how: wiped ? 'all' : 'left', gun: false}));
    if (wiped) while (fallen.length > WIPE) fallen.splice(Math.floor(die() * fallen.length), 1);
    if (wiped && fallen.length < WIPE) fallen.push({id: e.fighters[0], name: e.fighters[0], how: 'lead', gun: false});
    if (wiped) m.wipes++;
    if (ODDS) (m.met[kind] ??= [0, 0])[0]++, (m.met[kind][1] += won ? 1 : 0);
    if (big) { // the volunteers who fell; their deaths are counted apart from the band's
      const share = won ? 0.25 + 0.5 * die() : 0.5 + 0.5 * die(), dead = big.people.filter(() => die() < share);
      fallen.push(...dead.map(p => ({id: p.id, name: p.name, from: p.from, how: 'battle', gun: false})));
      m.large[big.kind] = (m.large[big.kind] || 0) + 1, m.largeWon += won ? 1 : 0, m.volunteers += dead.length, m.sent.push(big.people.length);
    }
    if (k.id === CAPITAL) m.cityRaids++, (m.cityFrom ??= {hours: elapsed(c), raids: m.raids}), m.cityForces.push(force);
    if (k.source.kind === 'settlement') m.forces[force] = (m.forces[force] || 0) + 1;
    writeResult(c, e.id, toPartisan(c.deployment, {opId: e.id, outcome: home ? 'extracted' : 'killed', kills, xp: kills * 20 + (home ? 75 : 0), allies, fallen,
      losses: big ? Math.round(big.men * (won ? 1 : 0.3 + 0.5 * die())) : kills + Object.keys(allies).length, spoils: home && LOOT ? spoils(rand, k.id === 'oros-roadblock' && !c.stash.vest && !m.promotions, luck, response(c).tier, !c.stash.ak74m && !m.promotions) : [], ...noticed(home, supplies), ...(defence ? {defence: won ? 'held' : 'fallen'} : {objective: {done: won}})}));
    const before = counted(), result = settle(c, e.id);
    if (['post', 'convoy'].includes(k.source.kind)) fought(k, false, before, result);
    m.deaths += c.band.fallen.length - before.fallen - fallen.filter(f => f.how === 'battle').length, m.fewest = Math.min(m.fewest, Object.keys(c.band.fighters).length);
    m.raids++;
    if (m.firstStandard === null && standardKinds(c).length) m.firstStandard = elapsed(c); // W13
    if (!home) lastLoss = {kind: k.source.kind, hours: elapsed(c)};
    if (home && !won) m.stood++;
    if (!home) m.lost++, (m.lostTo[k.source.kind] = (m.lostTo[k.source.kind] || 0) + 1);
    if (supplies) m.supplyRaids++, (m.supplyWon += won ? 1 : 0);
    if (won) beaten.add(k.id);
    if (hill) m.hills++, (m.hillsHeld += won ? 1 : 0); // W59: caught in the open, hunters come up a hill; nothing but the band is lost there
    else if (defence) won ? m.held++ : m.fallen++;
    back(k);
  }
  /** Back on the map: a fresh page. */
  function back(k) {
    const overruns = c.log.filter(x => x.kind === 'overrun').length;
    readResults(c, {}, {settlements: SETTLEMENTS});
    m.overruns += c.log.filter(x => x.kind === 'overrun').length - overruns;
    load();
    c.world.party.route = null;
    const now = contactAt(); // the fight just ended does not open again at once
    ignored = now && (now.id === k.id || now.id === counterTarget(k.id)) ? now : null;
  }
  /** Does this player want the fight they have walked into? */
  const wants = k => k.source.kind === 'settlement' ? k.id === CAPITAL ? !cityState(c).waitingFor.length && (!cityState(c).hold || cityDue()) : P.order !== 'yantov' || cityState(c).waitingFor.length > 0 : k.source.kind === 'counterattack' ? P.defend : P.order === 'all' && k.source.kind !== 'hunters';

  function meet(k) {
    const fit = fitOf(c);
    if (k.source.kind === 'hunters' && caughtBy(c, k.id)) {
      m.caught++;
      if (fit.length >= squadMin(c)) return raid(k);
      m.caughtShort++;
      if (!fit.length) {
        if (stancesFor('hunters', {caught: true, fit: 0}).scatter) {
          m.scatters++;
          scatter(c, k.id, HOMES[k.id]);
          ignored = k;
          return;
        }
        // no attack (six needed), no rearguard (nobody fit), no leaving: the panel has no button left that works (as it was until 22 Dec)
        m.deadEnd = {hours: elapsed(c), by: k.id, heat: c.world.heat, haven: !!safeHaven(c, SETTLEMENTS), lastLoss};
        return;
      }
      withdrawWithRearguard(c, k.id, fit.at(-1), HOMES[k.id]);
      m.rearguards++;
      ignored = k;
      return;
    }
    if (wants(k) && fit.length >= need(k.source)) return raid(k);
    ignored = k;
  }
  function spend() {
    for (const [id, f] of Object.entries(c.band.fighters))
      for (const to of TROOPS[f.class].to) {
        const n = promote({classes: {[id]: f.class}, xp: {[id]: f.xp}, stash: c.stash, standard: standardKinds(c)}, id, to);
        if (!n) continue;
        Object.assign(f, {class: n.classes[id], xp: n.xp[id]});
        c.stash = n.stash;
        m.promotions++, m.promotedAt.push(elapsed(c));
        m.firstPromotion ??= elapsed(c);
        break;
      }
    const s = safeHaven(c, SETTLEMENTS);
    if (s && TRADE && villageAvailable(c, s) && (TRADE === 'all' || s.kind === 'village')) trade(s);
    if (s && volunteersAvailable(c, s))
      while (provisions(c, s).recruits > 0 && provisions(c, s).food > 0 && Object.keys(c.band.fighters).length < ROSTER_LIMIT) recruit(c, s), m.recruits++;
  }
  function trade(s) {
    const band = Object.keys(c.band.fighters).length;
    try { persuasion(c, s, 'recruit'), (m.recruits += Object.keys(c.band.fighters).length - band); } catch { /* the band is full, or the place is independent */ }
    try { persuasion(c, s, 'barter'); } catch { /* asked this week */ }
    const wanted = new Set(Object.values(c.band.fighters).flatMap(f => TROOPS[f.class].to.flatMap(to => Object.keys(TROOPS[to].needs || {}))));
    for (const id of Object.keys(villageStock(c, s))) {
      if (!wanted.has(id) || c.stash[id] || !(villageStock(c, s)[id] > 0)) continue;
      const deal = {offer: {}, goods: [], take: {[id]: 1}}, dear = () => !barterQuote(c, s, deal).affordable; // valuables first, then what lies there twice or helps nobody
      for (let i = 0; i < c.goods.length && dear(); i++) deal.goods.push(i);
      for (const [g, n] of Object.entries(c.stash)) for (let k = wanted.has(g) ? 1 : 0; k < n && dear(); k++) try { barterQuote(c, s, {...deal, offer: {[g]: 1}}), (deal.offer[g] = (deal.offer[g] || 0) + 1); } catch { /* not taken in trade */ }
      if (!dear()) barter(c, s, deal), m.trades++;
    }
  }
  let healing = false;
  function orders() {
    const at = c.world.party, fit = fitOf(c).length, all = Object.keys(c.band.fighters).length;
    if (fit < squadMin(c)) healing = true;
    if (fit >= Math.min(P.healTo, all)) healing = false;
    const threat = P.defend && Object.values(c.world.counterattacks).find(a => counterSource(c, a.id));
    const hunt = P.defend && c.world.campHunt?.target === campOf(c, SETTLEMENTS).id ? c.world.campHunt : null;
    if (hunt && CAMP === 'move' && campSite(c)) return moveCamp(c), void m.campMoved++;
    if (healing && !(threat && fit >= squadMin(c))) {
      if (safeHaven(c, SETTLEMENTS)) {
        at.route = null;
        m.restHours += 12;
        rest(c, SETTLEMENTS, 12, h => news(world.skip(h)).healed);
        if (ignored && sentTo(c, ignored.id)) ignored = null;
        return;
      }
      if (at.route && elapsed(c) < nextPlan) return;
      return march(SETTLEMENTS.filter(s => ownerOf(c, s) !== 'invader'));
    }
    if (at.route && elapsed(c) < nextPlan) return;
    const away = () => march(SETTLEMENTS.filter(s => ownerOf(c, s) !== 'invader' && dist(s, ignored.at) >= CLEAR));
    // the map shows one contact at a time: one that was left hides a siege standing on the same spot, so walk off and come back
    if (threat) return ignored && ignored.id !== threat.id && dist(at, threat) < CONTACT ? away() : march([threat]);
    // the camp has been found (W31): be there and wait, resting
    if (hunt && CAMP !== 'ignore') {
      const goal = CAMP === 'move' ? SETTLEMENTS.filter(s => ownerOf(c, s) !== 'invader' && s.id !== hunt.target) : [byId(hunt.target)];
      if (CAMP !== 'move' && dist(at, hunt) < 20) {
        at.route = null;
        m.restHours += 12;
        rest(c, SETTLEMENTS, 12, h => news(world.skip(h)).healed);
        if (ignored && sentTo(c, ignored.id)) ignored = null; // as the map does after a rest
        return;
      }
      return march(goal);
    }
    const others = SETTLEMENTS.filter(s => ownerOf(c, s) === 'invader' && s.id !== CAPITAL); // also a village they took back
    if (P.order === 'all') {
      const extra = contacts().filter(k => !beaten.has(k.id) && ['convoy', 'post', 'roadblock'].includes(k.source.kind)); // each once: convoys come back
      if (extra.length) return march(extra.map(k => k.at));
    }
    const goals = !others.length || (P.order === 'yantov' && !cityState(c).waitingFor.length) ? [byId(CAPITAL)] : others;
    // a district of Yantov must be held for a while before the next (loya/yantov.js): rest in the nearest free place, then go back
    if (goals[0]?.id === CAPITAL && cityState(c).hold > 6 && !cityDue()) {
      if (!safeHaven(c, SETTLEMENTS)) return march(SETTLEMENTS.filter(s => ownerOf(c, s) !== 'invader'));
      at.route = null;
      m.restHours += 12;
      rest(c, SETTLEMENTS, 12, h => news(world.skip(h)).healed);
      if (ignored && sentTo(c, ignored.id)) ignored = null;
      return;
    }
    march(goals);
  }
  function march(goals) {
    const at = c.world.party;
    nextPlan = elapsed(c) + 1;
    const goal = goals.sort((a, b) => dist(at, a) - dist(at, b))[0];
    // ordered back to the enemy it left or lost to, the band meets it again without walking away first (map/campaign-ui.js, W25)
    if (goal && ignored && contacts().find(k => dist(goal, k.at) < k.r)?.id === ignored.id) ignored = null;
    if (!goal || dist(at, goal) < 3) return void (at.route = null);
    if (at.route && at.route.to?.x === goal.x && at.route.to?.z === goal.z) return; // already on its way there
    const p = findPath(nav, at, goal);
    at.route = p ? {points: p.points, leg: 1, to: {x: goal.x, z: goal.z}} : null;
  }
  const horizon = days * 24;
  let heats = 0, steps = 0, still = 0, last = -1, nextSpend = 0;
  const shut = new Set();
  while (elapsed(c) < horizon) {
    if (elapsed(c) !== last) (last = elapsed(c)), (still = 0);
    else if (++still > 50) throw new Error(`seed ${seed} ${player} ${skill}: the clock stands still: ${JSON.stringify({party: c.world.party, fit: fitOf(c).length, healing, ignored: ignored?.id, sea: groundAt(nav, c.world.party.x, c.world.party.z)})}`);
    if (elapsed(c) >= nextSpend) spend(), (nextSpend = elapsed(c) + 1), SETTLEMENTS.forEach(s => moodOf(c, s) === 'shut' && shut.add(s.id));
    if (ignored && dist(c.world.party, ignored.at) >= CLEAR) ignored = null;
    const k = contactAt();
    if (k && k.id !== ignored?.id) {
      meet(k);
      if (m.deadEnd) break;
    } else orders();
    if (c.lost) { m.warLost = elapsed(c); break; } // the camp fell a second time (shared/campaign/defence.js)
    const free = SEATS.filter(s => ownerOf(c, s) === 'resistance');
    if (free.length) m.firstFreed ??= elapsed(c);
    if (free.some(s => s.id === CAPITAL) && !SETTLEMENTS.some(s => ownerOf(c, s) === 'invader')) {
      m.yantov = elapsed(c);
      m.atYantov = {raids: m.raids, seats: free.length, tier: response(c).tier, fighters: Object.keys(c.band.fighters).length, finaleDays: (elapsed(c) - (m.cityFrom?.hours ?? elapsed(c))) / 24, finaleRaids: m.raids - (m.cityFrom?.raids ?? m.raids)};
      if (free.length === SEATS.length) m.island = m.yantov;
      break;
    }
    news(world.step(0.1));
    heats += c.world.heat, steps++;
  }
  m.heatMean = heats / Math.max(1, steps);
  m.hours = elapsed(c);
  m.moods = Object.fromEntries(SETTLEMENTS.filter(s => s.kind !== 'camp').map(s => [s.id, moodOf(c, s)]));
  m.shutEver = shut.size;
  m.standard = standardKinds(c).length;
  m.playMinutes = Math.round(m.raids * RAID_MINUTES + m.hours / HOURS_PER_SECOND / 60);
  return {...m, state: c};
}

const sorted = a => a.filter(n => n !== null && n !== undefined).sort((x, y) => x - y);
const q = (a, p) => { const s = sorted(a); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
export function summary(rows) {
  const goal = 'yantov';
  const won = rows.filter(x => x[goal] !== null), dead = rows.filter(x => x.deadEnd), gone = rows.filter(x => x.warLost);
  const f = n => (n === null ? null : Math.round(n * 10) / 10);
  return {
    won: f((100 * won.length) / rows.length), deadEnd: f((100 * dead.length) / rows.length), warLost: f((100 * gone.length) / rows.length), warLostDay: f(q(gone.map(x => x.warLost / 24 + 1), 0.5)), unfinished: f((100 * (rows.length - won.length - dead.length - gone.length)) / rows.length),
    dayMedian: f(q(won.map(x => x[goal] / 24 + 1), 0.5)), dayP90: f(q(won.map(x => x[goal] / 24 + 1), 0.9)),
    raidsMedian: q(won.map(x => x.raids), 0.5), raidsP90: q(won.map(x => x.raids), 0.9), finaleRaids: q(won.map(x => x.atYantov.finaleRaids), 0.5), finaleRaidsP90: q(won.map(x => x.atYantov.finaleRaids), 0.9), finaleDays: f(q(won.map(x => x.atYantov.finaleDays), 0.5)), cityRaids: q(won.map(x => x.cityRaids), 0.5), minutesMedian: q(won.map(x => x.playMinutes), 0.5),
    restShare: f(100 * mean(rows.map(x => x.restHours / Math.max(1, x.hours)))), caught: f(mean(rows.map(x => x.caught))), rearguards: f(mean(rows.map(x => x.rearguards))), scatters: f(mean(rows.map(x => x.scatters))),
    counters: f(mean(rows.map(x => x.counters))), fallen: f(mean(rows.map(x => x.fallen))), overruns: f(mean(rows.map(x => x.overruns))), campFound: f(mean(rows.map(x => x.campFound))), ...Object.fromEntries(['supplyRaids', 'supplyWon', 'heard', 'quiet', 'radios', 'silentRaids', 'armourMet', 'armourBurnt', 'armourSpared', 'campLost', 'heatMean'].map(k => [k, f(mean(rows.map(x => x[k])))])), autos: f(mean(rows.map(x => x.autos))), autosWon: f(mean(rows.map(x => x.autosWon))), autoHurt: f(mean(rows.map(x => x.autoHurt))), hills: f(mean(rows.map(x => x.hills))), hillsHeld: f(mean(rows.map(x => x.hillsHeld))), campFoundDay: f(q(rows.map(x => x.foundAt.length ? x.foundAt[0] / 24 + 1 : null), 0.5)), campHeld: f(mean(rows.map(x => x.campHeld))), campLost: f(mean(rows.map(x => x.campLost))), campMoved: f(mean(rows.map(x => x.campMoved))), promotions: f(mean(rows.map(x => x.promotions))),
    promotedByDay3: f(mean(rows.map(x => x.promotedAt.filter(h => h < 72).length))), promotedByDay7: f(mean(rows.map(x => x.promotedAt.filter(h => h < 168).length))),
    stood: f(mean(rows.map(x => x.stood))), firstPromotionDay: f(q(rows.map(x => x.firstPromotion === null ? null : x.firstPromotion / 24 + 1), 0.5)),
    moods: Object.fromEntries(['shut', 'afraid', 'watching', 'with', 'ready'].map(k => [k, f(mean(rows.map(x => Object.values(x.moods).filter(w => w === k).length)))])),
    shutEver: f(mean(rows.map(x => x.shutEver))), risen: f(mean(rows.map(x => x.risen))), rose: f(mean(rows.map(x => x.rose))),
    standardIn: f((100 * rows.filter(x => x.firstStandard !== null).length) / rows.length), firstStandardDay: f(q(rows.map(x => x.firstStandard === null ? null : x.firstStandard / 24 + 1), 0.5)), standardAt: f(100 * mean(rows.filter(x => x.firstStandard !== null).map(x => x.firstStandard / Math.max(1, x.hours)))), standard: f(mean(rows.map(x => x.standard))),
    large: Object.fromEntries(['city', 'fort', 'hold', 'column'].map(k => [k, f(mean(rows.map(x => x.large[k] || 0)))])), largeWon: f(mean(rows.map(x => x.largeWon))), volunteersDead: f(mean(rows.map(x => x.volunteers))), volunteersSent: f(mean(rows.flatMap(x => x.sent))),
    ...(ODDS ? {met: Object.fromEntries([...new Set(rows.flatMap(x => Object.keys(x.met)))].map(k => [k, [f(mean(rows.map(x => x.met[k]?.[0] || 0))), f((100 * rows.filter(x => x.met[k]).length) / rows.length)]]))} : {}), // raids of a kind in a campaign, and in how many of a hundred campaigns it comes up at all
    trades: f(mean(rows.map(x => x.trades))), recruits: f(mean(rows.map(x => x.recruits))), deaths: f(mean(rows.map(x => x.deaths))), deathsP90: q(rows.map(x => x.deaths), 0.9), wipes: f(mean(rows.map(x => x.wipes))), fewest: Math.min(...rows.map(x => x.fewest)), tierAtWin: f(mean(won.map(x => x.atYantov.tier))), deadEndDay: f(q(dead.map(x => x.deadEnd.hours / 24 + 1), 0.5)),
  };
}
const runs = () => Object.keys(PLAYERS).flatMap(player => [0.5, 0.7, 0.9].map(skill => ({player, skill})));
const batch = (run, N, days) => Array.from({length: N}, (_, i) => { const {state, ...row} = simulate({...run, seed: i + 1, days}); return row; });
if (!isMainThread && workerData?.campaigns) {
  for (const {i, ...run} of workerData.mine) parentPort.postMessage({i, rows: batch(run, workerData.campaigns, workerData.days)});
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [N = 200, DAYS = 120] = process.argv.slice(2, 4).map(Number), only = process.argv[5], all = runs().filter(r => !only || `${r.player} ${r.skill}`.match(only)), W = Math.max(1, Math.min(availableParallelism(), all.length));
  await Promise.all(Array.from({length: W}, (_, w) => new Promise((ok, bad) => {
    const t = new Worker(new URL(import.meta.url), {workerData: {mine: all.map((r, i) => ({i, player: r.player, skill: r.skill})).filter(r => r.i % W === w), campaigns: N, days: DAYS}});
    t.on('message', ({i, rows}) => Object.assign(all[i], {summary: summary(rows), rows})).on('error', bad).on('exit', ok);
  })));
  for (const r of all) console.log(r.player, r.skill, JSON.stringify(r.summary));
  if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify({campaigns: N, days: DAYS, runs: all}));
}
