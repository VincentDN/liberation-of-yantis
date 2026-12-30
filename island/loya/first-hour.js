// LoYa (GREATEST.md W25): the first hour, taught by playing. Four steps before Partisan's Operation Foothold (shared/campaign/
// operations.js) takes over in the same panel: the first raid, the first stolen gun, the first promotion, the first village.
// Everything is read from what the campaign save already records, so there is nothing to migrate, a step done out of order
// counts, and a campaign that is past this never sees it. Pure: map/campaign-hud.js draws it.
import {operation} from 'pp/shared/campaign/operations.js';
import {SOURCES, FREED_BY, isGone, ownerOf} from 'pp/shared/campaign/contacts.js';
import {missingFor, progress} from 'pp/convoy/progression.js';
import {DEFAULT_SQUAD} from 'pp/convoy/roster.js';
import {squadMin} from './fallen.js';
import {standardKinds} from './standard.js';
import {TROOPS, GEAR} from 'pp/band/troops.js';
import {NAMES} from 'pp/convoy/camp.js';
import {SETTLEMENTS, PARTY_SPOTS, byId, trueName} from 'pp/map/island.js';

export const FIRST_RAID = 'oros-roadblock',
  FIRST_POST = 'korfos-checkpoint', // beating it frees the village beside it (FREED_BY, shared/campaign/contacts.js)
  FIRST_VILLAGE = FREED_BY[FIRST_POST];

/** Off, the gun and promotion steps are left out: nobody could finish them without the loot of operations (loya/spoils.js, W2). */
export const LESSON = {LOOT_COMES_HOME: true};
const LOOT_STEPS = ['gun', 'promotion'];

const spot = id => {
  const [x, z] = id === FIRST_POST ? PARTY_SPOTS.korfos : SOURCES[id].at;
  return {x, z, name: SOURCES[id].name};
};
const place = id => ({x: byId(id).x, z: byId(id).z, name: byId(id).name});

/** A gun taken from the enemy came into the band's stash (the ledger keeps it after it is spent); bought ones do not count. */
const stoleGun = c => c.ledger.some(e => GEAR[e.gear]?.kind === 'weapon' && !/barter$|^the trader$/.test(e.from));
/** Somebody stands higher than they started: the first eight have their own class, everyone since joined as a volunteer. */
const promoted = c => [...Object.entries(c.band.fighters), ...(c.band.fallen || []).map(f => [f.id, f])].some(([id, f]) => f.class !== (DEFAULT_SQUAD[id] || 'volunteer'));
const freed = c => SETTLEMENTS.some(s => s.faction !== 'resistance' && ownerOf(c, s) === 'resistance');

/** The promotion closest to being paid: {id, to, xp: still to earn, kit: [[gear, short by]]}, or null with everyone at the top. */
export function nextPromotion(c) {
  const fighters = Object.entries(c.band.fighters),
    squad = {
      classes: Object.fromEntries(fighters.map(([id, f]) => [id, f.class])),
      xp: Object.fromEntries(fighters.map(([id, f]) => [id, f.xp])),
      stash: c.stash,
      standard: standardKinds(c),
    };
  const all = fighters.flatMap(([id, f]) =>
    (TROOPS[f.class]?.to || []).map(to => {
      const p = progress(squad, id);
      return {id, to, xp: Math.max(0, p.need - p.xp), kit: missingFor(squad, to)};
    }),
  );
  const short = p => p.kit.reduce((n, [, k]) => n + k, 0);
  return all.sort((a, b) => short(a) - short(b) || a.xp - b.xp)[0] || null;
}
const list = parts => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]);

/**
 * Where the player stands in the first hour, or null once it is over: {steps: [{id, title, done}], step: the open one, text: what
 * to do now, target: {x, z, name} on the map or null, band: true when the next thing is in the band panel}.
 */
export function firstHour(c) {
  const op = operation(c);
  const steps = [
    {id: 'raid', title: 'Win your first raid', done: op.victories > 0},
    {id: 'gun', title: 'Bring home a stolen gun', done: stoleGun(c) || promoted(c)},
    {id: 'promotion', title: 'Promote a fighter', done: promoted(c)},
    // (a save that beat the checkpoint before it freed anything is past this step too)
    ...(FIRST_VILLAGE ? [{id: 'village', title: `Free ${trueName(FIRST_VILLAGE)}`, done: freed(c) || isGone(c, FIRST_POST)}] : []),
  ].filter(s => LESSON.LOOT_COMES_HOME || !LOOT_STEPS.includes(s.id));
  const step = steps.find(s => !s.done);
  if (!step || op.fort || op.victories >= 3) return null; // past it, by these steps or in the player's own way
  return {steps, step, target: null, band: false, ...next(c, step.id)};
}

const an = s => `${/^[AEIOU]|^FPV\b/.test(s) ? 'an' : 'a'} ${s}`;

function next(c, id) {
  const promotion = id === 'promotion' ? nextPromotion(c) : null;
  if (promotion && !promotion.xp && !promotion.kit.length)
    return {text: `${NAMES[promotion.id] || promotion.id} is ready to become ${an(TROOPS[promotion.to].label)}. Open the band and promote them.`, band: true};
  // everything else is won in a raid: the roadblock first, then the checkpoint, each while it stands
  const fit = Object.values(c.band.fighters).filter(f => !f.wounded).length,
    foe = (id === 'village' ? [FIRST_POST] : [FIRST_RAID, FIRST_POST]).find(s => !isGone(c, s));
  if (fit < squadMin(c, foe === FIRST_RAID))
    return {text: 'Too many of you are hurt to fight. Walk to Oros Camp and rest: open Rebel band (P), then Rest.', target: place('oros-camp')};
  const where = foe && spot(foe);
  if (id === 'raid')
    return {
      text: where
        ? foe === FIRST_RAID
          ? 'Ten guards hold the Oros roadblock, just down the road. Click it on the map and the band walks there.'
          : `The next post is ${where.name}. Click it on the map and the band walks there.`
        : 'Find an Occupier post or column on the map and walk to it.',
      target: where,
    };
  if (id === 'village')
    return {text: `${spot(FIRST_POST).name} keeps its guns on ${trueName(FIRST_VILLAGE)}. Break it, and the village is free.`, target: spot(FIRST_POST)};
  const at = where ? `at ${where.name}` : 'in the next raid';
  if (id === 'gun') return {text: `The band needs better guns, and the Occupier has them. Take one ${at} and get out with it.`, target: where};
  if (!promotion) return {text: 'Open the band and look at your fighters.', band: true};
  const needs = [...promotion.kit.map(([g, n]) => `${n > 1 ? `${n} × ` : ''}${GEAR[g].label}`), ...(promotion.xp ? [`${promotion.xp} XP`] : [])];
  return {
    text: `${NAMES[promotion.id] || promotion.id} is closest to a promotion. To become ${an(TROOPS[promotion.to].label)} they still need: ${list(needs)}. Win it ${at}.`,
    target: where,
  };
}
