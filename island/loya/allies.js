// LoYa: the militia who go into a raid beside you (Vincent, 22 Dec 2026: "1-4 operators spawn in with you and help you in the raid,
// depending on where you are in campaign"). Where you are is Partisan's own measure, the Occupation response (shared/campaign/response.js:
// the band's strength plus the seats you hold): routine patrols, one ally; each tier up, one more. The names are the fighters you deployed,
// after the lead. The number is also written into the save (`allies`), where a Quick raid on the game page reads it.
import {response} from 'pp/shared/campaign/response.js';
import {NAMES} from 'pp/convoy/roster.js';
import {levelOf} from './perks.js';
import {namesFrom} from './people.js';
import {CITY} from './districts.js';
import {MOOD, defendersOf, moodLine} from './moods.js';
import {held, raidGear} from './gear.js';
import {SETTLEMENTS, byId, trueName} from 'pp/map/island.js';
import {sendsVolunteers} from 'pp/shared/campaign/territory.js';

export const ALLIES_MAX = 4;
export const allyCount = c => Math.min(ALLIES_MAX, 1 + response(c).tier);

/** The deployed fighters who fight beside the lead: [{id, name, level, class, cosmetics, and what they were given (gear.js raidGear)}]. */
export function alliesOf(c, ids, looks = {}) {
  const all = held(c);
  return ids
    .slice(1, 1 + allyCount(c))
    .map(id => ({id, f: c.band.fighters[id]}))
    .filter(({f}) => f)
    .map(({id, f}) => ({id, name: NAMES[id] || id, level: levelOf(f), class: f.class, cosmetics: looks[id] || f.cosmetics || null, ...raidGear(c, id, all)}));
}

/**
 * W23: who comes to fight for Yantov from the places you freed, one from each, on top of the band's own: [{id, name, from, class, level}],
 * the first place freed first. Lithia and Vrisi were never taken, so they are not among them. They are not in the band: no meal, no place in
 * the 18, and none of the week's volunteers is used up. The same person comes from a place each time, until somebody of that name joins the band
 * or they die there (fallen.js): then the place sends somebody else.
 */
export function cityVolunteers(c) {
  const taken = new Set(),
    since = s => c.world.settlements[s.id]?.taken ?? 0;
  return SETTLEMENTS.filter(s => s.id !== CITY && s.faction !== 'resistance' && sendsVolunteers(c, s))
    .sort((a, b) => since(a) - since(b))
    .map(s => {
      const [name] = namesFrom(c, s.id, taken);
      taken.add(name);
      return {id: `from-${s.id}`, name, from: trueName(s.id), class: 'volunteer', level: 1};
    });
}
/** `n` people of one place who fight beside the band there, as cityVolunteers gives them; the same ones each time. */
function peopleOf(c, id, n) {
  return namesFrom(c, id)
    .slice(0, n)
    .map((name, k) => ({id: `from-${id}${k ? `-${k + 1}` : ''}`, name, from: trueName(id), class: 'volunteer', level: 1}));
}
/** W15: the people of an occupied place who fight beside the band when it is ready to rise (moods.js). */
export const risers = (c, id) => peopleOf(c, id, MOOD.risers);
/** W79: the people of a free place who help defend it when a column marches on it, more of them the better its mood (moods.js). */
export const defenders = (c, id) => peopleOf(c, id, defendersOf(c, SETTLEMENTS.find(s => s.id === id)));
/**
 * W127: a word before a raid on a town, the fort or Yantov when one ally or none would fight beside the lead (W45: a stand-in player won 57 of 96
 * raids with four allies and 31 of 96 with one). How many go in follows the band's strength (allyCount), so it says how to get more. Empty when the
 * people of the place or of the freed places make up the number, or when nobody else is fit to go. `ids`: the fighters picked, `fit`: how many could be.
 */
export function fewAlliesLine(c, id, ids, fit, risen = false) {
  const place = byId(id),
    n = alliesOf(c, ids).length,
    r = response(c);
  if (!['town', 'base'].includes(place?.kind) || n + (id === CITY ? cityVolunteers(c).length : risen ? MOOD.risers : 0) > 1 || fit <= n + 1 || r.next === null) return '';
  return `${n ? 'One ally is' : 'Going in alone is'} too few for ${trueName(id)}. Four make a big difference. More go in with you as the band grows stronger: promote fighters, take in volunteers, free the places they hold. Strength ${r.score}, the next one joins at ${r.next}.`;
}
const listed = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
/** The encounter panel's line before a defence. */
export function defendersLine(c, id) {
  const L = defenders(c, id).map(v => v.name);
  return `${moodLine(c, SETTLEMENTS.find(s => s.id === id))} ${L.length ? `${listed(L)} will fight beside you.` : 'Nobody there will fight beside you.'}`;
}
/** The encounter panel's line about them, before an attack on the capital. */
export function volunteersLine(c) {
  const L = cityVolunteers(c).map(v => `${v.name} from ${v.from}`);
  if (!L.length) return 'Every place you free sends a fighter to this battle. None is free yet.';
  return `${listed(L)} will fight beside you.`;
}
