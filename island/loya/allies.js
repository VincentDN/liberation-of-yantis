// LoYa: the militia who go into a raid beside you (Vincent, 22 Dec 2026: "1-4 operators spawn in with you and help you in the raid,
// depending on where you are in campaign"). Where you are is Partisan's own measure, the Occupation response (shared/campaign/response.js:
// the band's strength plus the seats you hold): routine patrols, one ally; each tier up, one more. The names are the fighters you deployed,
// after the lead. The number is also written into the save (`allies`), where a Quick raid on the game page reads it.
import {response} from 'pp/shared/campaign/response.js';
import {NAMES} from 'pp/convoy/roster.js';
import {levelOf} from './perks.js';

export const ALLIES_MAX = 4;
export const allyCount = c => Math.min(ALLIES_MAX, 1 + response(c).tier);

/** The deployed fighters who fight beside the lead: [{id, name, level, class, cosmetics}]. */
export function alliesOf(c, ids, looks = {}) {
  return ids
    .slice(1, 1 + allyCount(c))
    .map(id => ({id, f: c.band.fighters[id]}))
    .filter(({f}) => f)
    .map(({id, f}) => ({id, name: NAMES[id] || id, level: levelOf(f), class: f.class, cosmetics: looks[id] || f.cosmetics || null}));
}
