// Contacts on the campaign map (the first cut of WP-W8 to W14): which mission each enemy leads to, who can go, what a
// fight changed, and healing over time. The map meets an Invader convoy, a garrison post, an Invader settlement or the
// hunters; levelFor picks the map from the contact and where it happens, and the deployment carries the conditions
// (time, weather, ground, the enemy's strength: convoy/levels/variants.js) so the fight is set up from them. Pure.
import {response} from './response.js';
import {logEvent} from './state.js';
import {LEVELS} from 'pp/convoy/levels/index.js';
import {enemyCount} from 'pp/convoy/levels/variants.js';
import {manifestFor} from './cargo.js';
import {byId, SETTLEMENTS} from 'pp/map/island.js';
import {isOverrun, overrun} from './defence.js';
import {counterSource, defenceLine, COUNTER_DELAY} from './territory.js';
import {alert} from './hunt.js';
import {heatOf, markFelt} from 'pp/loya/felt.js';
import {moodAfter, owners, willRise} from 'pp/loya/moods.js';
import {cityEncounter, cityTier, takeDistrict} from 'pp/loya/yantov.js';

/** The enemies on the map: id -> what they are, and the mission meeting them starts. LoYa (W37): `strength` is the men a raid there can meet, all
 * told; Partisan's roadblock had 4, its hunters 31 and 26, for a squad of nine. */
export const SOURCES = {
  'oros-roadblock': {name: 'Oros roadblock', kind: 'roadblock', level: 'roadblock', strength: 10, at: [-138, 60]},
  // a convoy's vehicles (map models, in column order) are the ones the ambush fields (convoy/levels/columns.js, WP-W9)
  'supply-convoy': {name: 'Supply convoy', kind: 'convoy', level: 'convoy', strength: 14, vehicles: ['matv', 'truck', 'truck']},
  'armoured-column': {
    name: 'Armoured column',
    kind: 'convoy',
    level: 'convoy',
    strength: 18,
    vehicles: ['humvee', 'matv', 'truck', 'humvee'],
  },
  'fuel-convoy': {name: 'Fuel convoy', kind: 'convoy', level: 'convoy', strength: 9, vehicles: ['matv', 'truck']},
  'orion-patrol': {name: 'Orion garrison patrol', kind: 'post', patrol: true, level: 'checkpoint', strength: 24},
  'korfos-checkpoint': {name: 'Checkpoint Khorava', kind: 'post', level: 'checkpoint', strength: 12},
  raiders: {name: 'Raiding party', kind: 'hunters', level: 'cave', strength: 16},
  // turned out by heat 50 (hunt.js, WP-W7)
  'orion-hunters': {name: 'Orion hunter column', kind: 'hunters', level: 'hilltop', strength: 14},
};
/** A party's name inside a sentence: "raiding party", but "Orion hunter column", because Orion is a place. */
export const sourceInText = id => {
  const {name} = SOURCES[id];
  return name.startsWith('Orion') ? name : name[0].toLowerCase() + name.slice(1);
};
/** Current strategic strength for a named party; fixed garrisons and convoy manifests remain authoritative. */
export function sourceFor(c, id) {
  const source = SOURCES[id];
  return source?.kind === 'hunters' ? {...source, strength: source.strength + response(c).hunters} : source;
}
/** What each kind of contact is called on the encounter panel, and what the band does there. */
export const ACTIONS = {
  roadblock: {mission: 'Roadblock', verb: 'Raid the roadblock'},
  counterattack: {mission: 'Town defence', verb: 'Defend against the counterattack'},
  convoy: {mission: 'Convoy ambush', verb: 'Ambush the convoy'},
  post: {mission: 'Checkpoint assault', verb: 'Attack the post'},
  patrol: {mission: 'Patrol ambush', verb: 'Ambush the patrol'}, // LoYa (W69): a post that walks (SOURCES.patrol)
  hunters: {mission: 'Defence', verb: 'Stand and fight'},
  settlement: {mission: 'Raid', verb: 'Raid the place'},
};
/** The mission's own name, for the encounter panel. */
export const missionName = level => LEVELS[level]?.title || level;

/** LoYa: no two convoys in a row are ambushed on the same road: after the valley the forest, after the forest the valley. The first goes by its
 * ground, and one settled without playing it does not count. */
function convoyRoad(c, level) {
  const last = c.log.findLast(e => e.kind === 'result' && e.resolution !== 'auto' && (e.level === 'convoy' || e.level === 'forest-road'));
  return !last ? level : last.level === 'convoy' ? 'forest-road' : 'convoy';
}

/**
 * Which map a meeting is fought on: a convoy in forest or mountains on the forest road, otherwise in the valley; a
 * post at its checkpoint; a village raided street by street, a town or the base by its walled compound; hunters at
 * the cave when they catch the band near its camp, on a bare hilltop anywhere else.
 */
export function levelFor(source, {ground = 'plain', nearCamp = false} = {}) {
  if (source.kind === 'convoy') return ground === 'forest' || ground === 'mountain' || ground === 'steep' ? 'forest-road' : 'convoy';
  if (source.kind === 'hunters') return nearCamp ? 'cave' : 'hilltop';
  if (source.kind === 'settlement') return source.settlementKind === 'village' ? 'village' : 'compound';
  return source.level;
}
/** The ground of the fight from the map's ground under the band (shared/campaign/nav.js names). */
const GROUND_LOOK = {plain: 'plain', road: 'plain', forest: 'forest', mountain: 'mountain', steep: 'mountain', snow: 'snow', sea: 'coast'};
/** The maximum deployed roster; each mission places these identities at its insertion. */
import {SQUAD_MAX} from 'pp/convoy/roster.js';
export {SQUAD_MAX};

/** LoYa (W15): where the people are ready to rise the militia stands aside. */
const militiaOf = (c, s) => (c && willRise(c, s) ? 0 : (c?.world.settlements[s.id]?.militia ?? s.militia));
/** A settlement as a contact: Invader settlements can be raided; their garrison is the enemy's strength. */
export const settlementSource = (s, c = null) => ({
  name: s.name,
  kind: 'settlement',
  level: 'compound',
  strength: (c?.world.settlements[s.id]?.garrison ?? s.garrison) + militiaOf(c, s), // as resupplied by convoys (WP-W6)
  settlement: s.id,
  settlementKind: s.kind,
  garrison: c?.world.settlements[s.id]?.garrison ?? s.garrison,
  militia: militiaOf(c, s),
  risen: !!c && willRise(c, s),
});

/** Is this enemy gone from the map (destroyed, or its settlement taken)? LoYa: a convoy too once no place is theirs, to leave from or to reach. */
export const isGone = (c, id) => c.world.parties.some(p => p.id === id && p.state === 'destroyed') || (SOURCES[id]?.kind === 'convoy' && islandFree(c));
/** Who holds a settlement now: its owner in the save, or its starting faction. */
export const ownerOf = (c, s) => c.world.settlements[s.id]?.owner || s.faction;

/** LoYa: no place on the island is the Occupier's any more. */
export const islandFree = c => !SETTLEMENTS.some(s => ownerOf(c, s) === 'invader');

/** The fighters fit to go, up to the squad's size. */
export const fitFighters = c =>
  Object.entries(c.band.fighters)
    .filter(([, f]) => !f.wounded)
    .map(([id]) => id)
    .slice(0, SQUAD_MAX);

/**
 * The deployment for meeting `sourceId` (an id of SOURCES, or a settlement id with its source given): pass it to
 * encounter.deploy(). The id is unique per meeting, the seed varies with it, and the enemy and ground travel along.
 */
/** LoYa (W30, W37): how hard a place or party fights, from the men it has, on the raid's own scale: a tenth of them, from 0.6 up to Partisan's
 * 1.6 at a village of 16, then on to 2.4 at the fort's 40, so that the city and the fort are more than a village and every raid that wears
 * them down shows. Posts keep Partisan's measure, the men against the usual number there. */
export const BIG_GARRISON = {from: 16, to: 40, most: 2.4};
function forceOf(source, base) {
  const G = BIG_GARRISON;
  if (source.kind === 'roadblock') return 1;
  if (source.kind === 'settlement' && source.strength > G.from) return Math.min(G.most, 1.6 + ((G.most - 1.6) * (source.strength - G.from)) / (G.to - G.from));
  return Math.min(1.6, Math.max(0.6, source.strength / (source.kind === 'settlement' || source.kind === 'hunters' ? 10 : base)));
}

/** The weather of the day, from a meeting's seed (LoYa W73: from the day's own, for the camp: loya/day.js). */
export const weatherOf = seed => {
  const w = ((seed >>> 3) % 100) / 100;
  return w < 0.14 ? 'fog' : w < 0.28 ? 'rain' : 'clear';
};

export function encounterFor(c, sourceId, source = sourceFor(c, sourceId), {ground = null, nearCamp = false} = {}) {
  if (source.kind === 'hunters' && SOURCES[sourceId]) source = sourceFor(c, sourceId);
  const occupation = response(c);
  const n = c.settled.length + 1;
  const id = `${sourceId}-${n}-d${c.world.clock.day}`;
  let seed = c.seed * 7919 + n * 104729;
  for (const ch of sourceId) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  let level = levelFor(source, {ground: ground || 'plain', nearCamp});
  if (source.kind === 'convoy') level = convoyRoad(c, level);
  const h = c.world.clock.hour;
  const time = h < 5 || h >= 21 ? 'night' : h < 7 || h >= 18 ? 'dusk' : 'day';
  const weather = weatherOf(seed);
  // the enemy the level fields, scaled to the party actually met
  const base = enemyCount(LEVELS[level]) || source.strength;
  // a convoy fields its own column and escort (convoy/levels/columns.js): no scaling on top of that
  const column = source.vehicles ? {vehicles: [...source.vehicles], escort: source.strength} : null;
  const convoyVariant = column ? {convoy: column, ambush: 'roadblock', name: source.name} : {};
  const strength = column ? 1 : Math.round(forceOf(source, base) * 100) / 100;
  return {
    id,
    level,
    seed,
    fighters: fitFighters(c).slice(0, source.kind === 'roadblock' ? 3 : SQUAD_MAX),
    source: sourceId,
    enemy: {
      name: source.name,
      kind: source.kind,
      strength: source.strength,
      settlement: source.settlement || null,
      patrol: !!source.patrol,
    },
    ground,
    time,
    variant: {
      time,
      weather,
      ground: GROUND_LOOK[ground] || 'plain',
      strength,
      ...convoyVariant,
      response: {tier: cityTier(c, sourceId, occupation.tier), ...(source.kind === 'hunters' ? {hunters: source.strength} : {})},
      ...(source.kind === 'counterattack' ? {counterattack: source.strength} : {}),
      ...(source.kind === 'settlement'
        ? {
            settlement: {
              garrison: source.garrison ?? source.strength,
              militia: source.militia || 0,
              name: source.name,
              kind: source.settlementKind,
              ...(source.risen ? {risen: true} : {}), // LoYa (W15)
              ...cityEncounter(c, source.settlement), // intent, and Yantov's district (LoYa W22)
            },
          }
        : {}),
    },
    cargo: manifestFor(sourceId), // a convoy's manifest (shared/campaign/cargo.js); null for anything else
  };
}

/** LoYa (GREATEST.md W25, the first hour): an enemy post that holds a neutral village down; beating it frees the village as a won raid
 * frees a held one. Empty this table to switch the rule off. */
export const FREED_BY = {'korfos-checkpoint': 'korfos'};
/** The occupier leaves a village freed this way alone for three days, not one: it is the first place a new player has to look after. */
const FIRST_RESPITE = 72;
function freeVillageOf(c, e) {
  const id = FREED_BY[e.source];
  if (!id || (c.world.settlements[id]?.owner || 'neutral') !== 'neutral') return;
  // this week's supplies are counted again: as a free village it has food and volunteers (territory.js provisions)
  const {provisions, ...state} = c.world.settlements[id] || {};
  c.world.settlements[id] = {...state, owner: 'resistance', garrison: 0, militia: 0, taken: e.day, counterAt: e.day * 24 + (e.hour || 0) + FIRST_RESPITE};
}

/**
 * Apply what the log says happened since the map last looked (mission results settled by the mission page): a won
 * fight destroys the enemy party; a won raid takes the settlement for the Resistance. Returns one line per result
 * for the map to show, and marks them seen. `names`: settlement id -> name, for raids.
 */
export function readResults(c, names = {}, {settlements = null} = {}) {
  const lines = [];
  pruneAftermath(c);
  for (const e of c.log.filter(e => e.seq > c.world.seen)) {
    if (e.kind !== 'result') continue;
    const src = SOURCES[e.source] || counterSource(c, e.source);
    const name = src?.name || names[e.source] || e.source || 'the enemy';
    const before = owners(c); // LoYa (W15)
    if (e.defenders && e.source) {
      const state = (c.world.settlements[e.source] ||= {});
      for (const kind of e.defenders.risen ? ['garrison'] : ['garrison', 'militia'])
        state[kind] = Math.max(0, (state[kind] ?? e.defenders[kind] ?? 0) - (e.enemyLosses?.[kind] || 0));
    }
    if (src?.kind === 'counterattack') {
      const a = c.world.counterattacks[src.target];
      if (e.outcome === 'won') a.state = 'defeated';
      else {
        // A failed defence leaves the settlement to the attackers, even if the band remains nearby.
        const s = c.world.settlements[src.target];
        Object.assign(s, {owner: 'invader', garrison: a.strength, militia: 0});
        delete s.counterAt;
        a.state = 'retaken';
        c.world.parties = c.world.parties.filter(p => p.id !== src.target);
      }
    }
    // LoYa: a raid that left the place standing still stirs the occupier up, as a supply raid does
    if (e.outcome === 'raid' && (e.loot || e.kills)) c.world.heat = Math.min(100, c.world.heat + heatOf(e));
    alert(c, e.at); // every fight tells the hunter columns where the band was (hunt.js, WP-W7)
    if (e.outcome === 'won' && e.source) {
      c.world.heat = Math.min(100, c.world.heat + heatOf(e)); // LoYa (W107): less when nobody raised the alarm
      // LoYa (W22): a district of Yantov won, the city still held: nothing else changes hands (loya/yantov.js)
      const part = !src && e.intent !== 'raid' ? takeDistrict(c, e) : null;
      if (part) e.district = {id: part.district.id, left: part.left};
      if (!part && (src || e.intent !== 'raid') && !isGone(c, e.source)) {
        c.world.parties.push({id: e.source, state: 'destroyed', day: e.day, hour: e.hour ?? 0});
        freeVillageOf(c, e);
      }
      // what the fight left on the map: wrecks and smoke where a convoy died, smoke over a taken place (WP-W13)
      if (Number.isFinite(e.at?.x) && Number.isFinite(e.at?.z)) {
        const kind = src?.kind === 'convoy' ? 'wreck' : src ? 'fight' : 'raid';
        (c.world.aftermath ||= []).push({id: e.source, kind, x: part?.district.x ?? e.at.x, z: part?.district.z ?? e.at.z, day: e.day, hour: e.hour ?? 0});
      }
      if (!src && !part && e.intent !== 'raid') {
        delete c.world.counterattacks[e.source];
        c.world.settlements[e.source] = {
          ...c.world.settlements[e.source],
          owner: 'resistance',
          garrison: 0,
          militia: 0,
          taken: e.day,
          counterAt: e.day * 24 + (e.hour || 0) + COUNTER_DELAY,
        };
      }
    }
    const place = byId(e.source);
    markFelt(c, e, place ? ownerOf(c, place) === 'invader' : !!src && !isGone(c, e.source)); // LoYa (W107): their radio, their armour
    moodAfter(c, e, {target: src?.target, before}); // LoYa (W15): what it did to the people
    // a lost defence of the camp: TAC-K-03 (shared/campaign/defence.js, WP-W11)
    if (settlements && isOverrun(c, e, settlements)) {
      const o = overrun(c, settlements);
      const lost = Object.values(o.lost).reduce((a, b) => a + b, 0);
      lines.push(
        c.lost // LoYa: the second camp (loya/defeat.js)
          ? `${name} overran ${o.from.name}. It was the second camp, and the war is lost.`
          : `${name} overran ${o.from.name}: ${lost} item${lost === 1 ? '' : 's'} of the stash lost. ` +
              (o.to ? `The band fell back to ${o.to.name}; the new camp needs three days. ` : 'There is nowhere left to fall back to. ') +
              'The Occupier thinks they have won: the heat halves. If the camp falls again, the war is lost.',
      );
      continue;
    }
    const hurt = e.wounded?.length ? `, ${e.wounded.length} wounded` : '';
    const loot = e.loot ? `, ${e.loot} item${e.loot === 1 ? '' : 's'} taken` : '';
    if (src?.kind === 'counterattack') {
      lines.push(defenceLine(src.target, e.outcome === 'won') + (e.wounded?.length ? ` ${e.wounded.length} wounded.` : '')); // LoYa
      continue;
    }
    lines.push(
      e.outcome === 'won'
        ? `${name}: ${src ? 'destroyed' : e.intent === 'raid' ? 'raided for supplies' : e.district ? 'a district taken for the Resistance' : 'taken for the Resistance'}${loot}${hurt}.`
        : e.outcome === 'raid'
          ? `${name}: raided, and it still stands${loot}${hurt}. ${src ? 'They have to be beaten to be rid of them' : 'Clear the target to free it'}.` // LoYa
          : e.outcome === 'withdrawn'
          ? `${name}: the band fell back. The fighters are wounded.`
          : `${name}: the attack failed${hurt}.`,
    );
  }
  c.world.seen = c.log.at(-1)?.seq ?? c.world.seen;
  return lines;
}

// ---------- aftermath (WP-W13) ----------
/** Campaign hours the marks of a fight stay on the map: the smoke thins over two days, the wrecks over two weeks. */
export const SMOKE_HOURS = 48,
  AFTERMATH_HOURS = 14 * 24;
/** How many campaign hours ago a mark was left. */
export const ageOf = (c, a) => (c.world.clock.day - a.day) * 24 + (c.world.clock.hour - (a.hour || 0));
/** Drop marks older than AFTERMATH_HOURS. */
export function pruneAftermath(c) {
  if (c.world.aftermath) c.world.aftermath = c.world.aftermath.filter(a => ageOf(c, a) < AFTERMATH_HOURS);
  return c.world.aftermath || [];
}
/** What a mark looks like now: smoke 1..0 over SMOKE_HOURS, the wreck and scorch 1..0 over AFTERMATH_HOURS. */
export function aftermathLook(c, a) {
  const age = Math.max(0, ageOf(c, a));
  return {smoke: Math.max(0, 1 - age / SMOKE_HOURS), remains: Math.max(0, 1 - age / AFTERMATH_HOURS)};
}

/** Let campaign time pass: wounds heal. Returns the ids of fighters fit again. */
export function heal(c, hours) {
  const back = [];
  for (const [id, f] of Object.entries(c.band.fighters)) {
    if (!f.wounded) continue;
    f.healIn = Math.max(0, (f.healIn || 0) - hours);
    if (!f.healIn) {
      f.wounded = false;
      back.push(id);
    }
  }
  if (back.length) logEvent(c, {kind: 'healed', fighters: back});
  return back;
}

/** Advance the campaign clock by `hours` (healing as it goes). Returns the fighters fit again. */
export function passTime(c, hours) {
  const clock = c.world.clock;
  clock.hour += hours;
  while (clock.hour >= 24) {
    clock.hour -= 24;
    clock.day++;
  }
  return heal(c, hours);
}
