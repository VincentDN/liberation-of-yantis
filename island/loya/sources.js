// LoYa (W72): where the band finds the kit a promotion asks for, in a few words under the class that lacks it. Convoys are read from their
// manifests (shared/campaign/cargo.js); raids and trade are named here, and tools/dev/efc/test-loya-class-reach.mjs holds them against
// the raid's loot tables (src/efc/24-efc-loot-tables.js) and the weekly stock of the free places (shared/campaign/village.js). Pure, no DOM.
import {MANIFESTS} from 'pp/shared/campaign/cargo.js';

/** Kit that is not on every second body or shelf: what holds it in a raid. */
export const IN_RAIDS = {
  surgical: 'medical crates',
  gp25: 'weapons crates',
  fpv: 'weapons crates',
  mines: 'weapons crates',
  scope: 'weapons crates',
  suppressor: 'weapons crates',
  jammer: 'lockers',
  quad: 'lockers',
  designator: 'lockers',
};
/** Guns that only some of the enemy carry (src/efc/40j-efc-loya-enemy-guns.js): a body drops the gun its man held. */
export const IN_HANDS = {rpk: 'machine gunners', svd: 'rooftop marksmen', mk14: 'rooftop marksmen', ak15k: 'elite posts'};
/** Always in the cache a supply raid is after (W60, src/efc/91f-efc-loya-cache.js). */
export const IN_CACHE = ['helmet', 'grenades'];
/** In the weekly stock of the free places; the cloak in villages only. */
export const IN_TRADE = ['grenades', 'smoke', 'binoculars', 'bipod', 'ghillie'];
const CONVOY = {'supply-convoy': 'supply convoys', 'armoured-column': 'armoured columns', 'fuel-convoy': 'fuel convoys'};
const HARD = new Set([...Object.keys(IN_RAIDS), ...Object.keys(IN_HANDS), ...IN_TRADE, 'helmet', 'nvg', 'explosives', 'rockets', 'rpg', 'pkm', 'atgm']);

/** "medical crates, supply convoys", or '' for kit that needs no telling. */
export const whereFrom = gear =>
  !HARD.has(gear)
    ? ''
    : [IN_RAIDS[gear], IN_HANDS[gear], IN_CACHE.includes(gear) && 'supply raids', (gear === 'ghillie' ? 'village trade' : IN_TRADE.includes(gear) && 'trade'), ...Object.keys(MANIFESTS).map(id => MANIFESTS[id][gear] && CONVOY[id])]
        .filter(Boolean)
        .join(', ');
