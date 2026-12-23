// LoYa (GREATEST.md W22): how Yantov is freed. The whole rule is here; every other file only asks. The capital falls district by
// district (districts.js), each won on its own raid map, and only once no other place on the island is occupied; before that it can still
// be raided for supplies. Its owner in the save turns 'resistance' when the last district falls, so whatever waits for a free Yantov
// (the ending, the flags, volunteers) needs to know nothing of districts.
// The save keeps `world.settlements.kastro.districts`, the ids freed so far, while the city is still held. An older save has none, and
// a city freed under the older rule (one won raid) stays free. Pure: no DOM, no three.js.
import {SETTLEMENTS} from 'pp/map/island.js';
import {CITY, DISTRICTS, districtById, districtIs} from './districts.js';

/** after: 'towns' (every other place must be free first) or 'any' (whenever the player likes; then the best the Occupier has stands in the
 * city for as long as another place is held). raids: districts to win before the city falls; 1 is the rule until 22 Dec 2026 (the handbook says the number too: src/efc/88d-efc-loya-handbook.js). men: the
 * share of the city's first garrison that holds on in the rest, after the first district and before the last. hours: campaign hours a freed
 * district must be held before the next can be freed, so the Occupier's own rules (a column, the hunters, the search for the camp) get their turn;
 * 0: one after the other. */
export const CITY_RULE = {after: 'towns', raids: 4, men: [0.9, 0.5], hours: 24};

const city = SETTLEMENTS.find(s => s.id === CITY);
const owner = (c, s) => c.world.settlements[s.id]?.owner || s.faction;
const now = c => c.world.clock.day * 24 + c.world.clock.hour;
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const list = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]);
const nearest = (all, at) => (at ? [...all].sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)) : all)[0] || null;

/** Hours the last district must still be held; the clock adds up in small steps, so a hair left over is none. */
function holdLeft(c) {
  const h = (c.world.settlements[CITY]?.holdUntil ?? 0) - now(c);
  return h > 1e-6 ? h : 0;
}

/** Where the battle for the city stands: {fallen, free, held: districts, left: how many more must be won,
 * waitingFor: the places that must be free first, hold: hours the last district must still be held before the next}. */
export function cityState(c) {
  const fallen = owner(c, city) === 'resistance',
    ids = c.world.settlements[CITY]?.districts || [],
    free = DISTRICTS.filter(d => fallen || ids.includes(d.id));
  return {
    fallen,
    free,
    held: DISTRICTS.filter(d => !free.includes(d)),
    left: fallen ? 0 : Math.max(1, CITY_RULE.raids - free.length),
    hold: fallen ? 0 : holdLeft(c),
    waitingFor: CITY_RULE.after === 'any' || fallen ? [] : SETTLEMENTS.filter(s => s.id !== CITY && owner(c, s) === 'invader'),
  };
}
export const districtFree = (c, id) => cityState(c).free.some(d => d.id === id);

/** What a settlement's encounter adds for the city: may it be freed now ('capture') or only raided, and the district offered first. */
export function cityEncounter(c, id, at = c.world.party) {
  if (id !== CITY) return {intent: 'capture'};
  const s = cityState(c);
  return {intent: s.waitingFor.length || s.hold ? 'raid' : 'capture', district: nearest(s.held, at)?.id};
}
/** With `after: 'any'`: the response level the city fights at. */
export const cityTier = (c, id, tier) =>
  id === CITY && CITY_RULE.after === 'any' && SETTLEMENTS.some(s => s.id !== CITY && owner(c, s) === 'invader') ? 3 : tier;

/**
 * A won fight to free a place (the log entry `e`). Not the city, or its last district: null, and the place changes hands as any other.
 * Otherwise that district is free, the men who are left close up in the others, and the city is still held: {district, left}.
 */
export function takeDistrict(c, e) {
  if (e.source !== CITY) return null;
  const state = (c.world.settlements[CITY] ||= {}),
    before = cityState(c),
    district = before.held.find(d => d.id === e.defenders?.district) || nearest(before.held, e.at);
  // (waitingFor: only a raid begun under the older rule can win here too early; its district counts, the city does not fall)
  if (!district || (before.left <= 1 && !before.waitingFor.length)) {
    delete state.districts;
    delete state.holdUntil;
    // no garrison is left on the island to send or feed a column
    if (!SETTLEMENTS.some(s => s.id !== CITY && owner(c, s) === 'invader'))
      for (const a of Object.values(c.world.counterattacks || {})) if (['marching', 'besieging'].includes(a.state)) a.state = 'defeated';
    return null;
  }
  state.districts = [...(state.districts || []), district.id];
  if (CITY_RULE.hours) state.holdUntil = now(c) + CITY_RULE.hours;
  const {left} = cityState(c),
    [most, least] = CITY_RULE.men,
    share = CITY_RULE.raids > 2 ? least + ((most - least) * (left - 1)) / (CITY_RULE.raids - 2) : least;
  state.garrison = Math.max(state.garrison ?? city.garrison, Math.round(city.garrison * Math.min(most, share)));
  return {district, left};
}

/** "They still hold three districts." / "Win three more and the city is yours." */
export function leftLine({left, held, hold = 0}) {
  const h = Math.ceil(hold - 1e-6),
    wait = h > 0 ? ` Hold what you have for ${h > 1 ? `${h} hours` : 'an hour'}, then go for the next.` : '';
  return leftOnly({left, held}) + wait;
}
function leftOnly({left, held}) {
  if (left === held.length) return left === 1 ? `Only the ${held[0].name} ${districtIs(held[0])} still theirs.` : `They still hold ${NUMBERS[left]} districts.`;
  return `Win ${NUMBERS[left]} more ${left === 1 ? 'district' : 'districts'} and they give up the rest of the city.`;
}
/** The encounter panel's line on the battle for the city. */
export function cityLine(c) {
  const s = cityState(c);
  if (s.waitingFor.length) return `Yantov cannot be freed while they hold ${list(s.waitingFor.map(p => p.name))}. Until then you can raid it for supplies.`;
  return `${s.free.length ? `Free so far: ${list(s.free.map(d => d.name))}. ` : ''}${leftLine(s)}`;
}
/** What is left to do, for the goal panel once the foothold stands: the places still held by name, then the city's own line. */
export function goalLine(c) {
  const held = SETTLEMENTS.filter(s => s.id !== CITY && owner(c, s) === 'invader').map(s => s.name),
    after = cityState(c).waitingFor.length ? ' Yantov can only be freed after that.' : ''; // (an older save may have freed the city first)
  return battleLine(c) || (held.length ? `Next: free ${list(held)}.${after}` : null);
}
/** The band panel's line once the city is what is left, or partly free; else null. */
export function battleLine(c) {
  const s = cityState(c);
  return s.fallen || (s.waitingFor.length && !s.free.length) ? null : `The battle for Yantov: ${s.free.length} of ${DISTRICTS.length} districts free. ${s.waitingFor.length ? cityLine(c) : leftLine(s)}`;
}
