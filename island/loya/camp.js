// LoYa: the camp is defended in person (docs/loya/GREATEST.md W19). Partisan already has the whole rule: hunters who catch the band within
// CAMP_RANGE of its camp fight it there, and a lost fight there overruns the camp (shared/campaign/defence.js). This only tells the raid
// that a hunters fight is one, what the camp is called, and how many of them the player faces.
import {SETTLEMENTS, heightAt, trueName} from 'pp/map/island.js';
import {SOURCES, ownerOf} from 'pp/shared/campaign/contacts.js';
import {campOf, CAMP_RANGE, CAMPS_LOST_MAX, FIRST_CAMP} from 'pp/shared/campaign/defence.js';
import {SQUAD_MAX} from 'pp/convoy/roster.js';
import {ALLIES_MAX} from './allies.js';

/** The camp this hunters fight is about (its settlement), or null. Same test as isOverrun: a fight without a place is never one. */
export function campFight(c, source, at) {
  if (SOURCES[source]?.kind !== 'hunters' || !Number.isFinite(at?.x) || !Number.isFinite(at?.z)) return null;
  const camp = campOf(c, SETTLEMENTS);
  return camp && Math.hypot(at.x - camp.x, at.z - camp.z) < CAMP_RANGE ? camp : null;
}
/** The camp in a sentence: "Oros Camp", or "the camp at Marezha" once the band has moved. */
export const campName = camp => (camp.id === FIRST_CAMP ? trueName(camp.id) : `the camp at ${trueName(camp.id)}`);

export const CAMP_MEN_MIN = 8;
const CAMP_MEN_MOST = 24; // the raid's own limit (efcDefMen, src/efc/98d-efc-loya-defence.js)
/** How many come at the player: all of the hunters when five defend the camp (the lead and four allies), a share of them for fewer. */
export const campMen = (strength, inRaid) => Math.min(CAMP_MEN_MOST, Math.max(CAMP_MEN_MIN, Math.round((strength * Math.min(1 + ALLIES_MAX, inRaid)) / (1 + ALLIES_MAX))));

/** The high ground the band makes for when hunters catch it at `at`: a dune by the sea, the lookout in the forest and the mountains, the hill with
 * the chapel among the fields and on the roads. `ground` is the map's own word for it (shared/campaign/nav.js), null in an older save. */
const SHORE = 25; // map units from the sea that are still the coast, as for the camps (98m2)
export function hillAt({at, ground}) {
  const sea = Number.isFinite(at?.x) && Number.isFinite(at?.z) && [0, 1, 2, 3, 4, 5, 6, 7].some(i => heightAt(at.x + SHORE * Math.cos((i * Math.PI) / 4), at.z + SHORE * Math.sin((i * Math.PI) / 4)) < 0);
  if (sea) return {hill: 'coast', defend: 'the dune'};
  return ['plain', 'road'].includes(ground) ? {hill: 'country', defend: 'the chapel hill'} : {hill: 'ridge', defend: 'the hilltop'};
}

/** What the raid needs to know: {camp, defend, strength}, or null when this deployment is no camp defence. Hunters who catch the band anywhere
 * else come at it on the high ground nearby (W59, W113, src/efc/98q-efc-loya-hilltop.js): {hill, defend, strength}. A band that has dug in first is not caught:
 * it ambushes them (W10, src/efc/99-efc-loya-prepared.js). */
export function campOp(c, d, allies) {
  const camp = campFight(c, d.source, d.at);
  if (!camp && (SOURCES[d.source]?.kind !== 'hunters' || d.variant?.prepared)) return null;
  const strength = campMen(d.enemy?.strength || SQUAD_MAX, 1 + allies);
  return camp ? {camp: camp.id, defend: campName(camp), strength} : {...hillAt(d), strength};
}

/** What is at stake, for the encounter panel: what overrun() takes, and where the band would go (the same choice as overrun). */
export function campStakes(c, camp) {
  const near = o => SETTLEMENTS.filter(s => s.id !== camp.id && ownerOf(c, s) === o).sort((a, b) => Math.hypot(a.x - camp.x, a.z - camp.z) - Math.hypot(b.x - camp.x, b.z - camp.z))[0];
  const to = near('resistance') || near('neutral'),
    troops = Object.values(c.band.troops || {}).some(t => t.count > 1);
  if ((c.world.campsLost || 0) >= CAMPS_LOST_MAX - 1) return `They have found ${campName(camp)}. You have lost one camp already. If this one falls, the war is lost.`;
  return `They have found ${campName(camp)}. If it falls, half of the stash${troops ? ' and of the troops' : ''} is lost and ${to ? `the band moves to ${trueName(to.id)}` : 'there is nowhere left to go'}.`;
}
