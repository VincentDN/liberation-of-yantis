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
/** In the weekly stock of the free places; the cloak in villages only. */
export const IN_TRADE = ['grenades', 'smoke', 'binoculars', 'bipod', 'ghillie'];
const CONVOY = {'supply-convoy': 'supply convoys', 'armoured-column': 'armoured columns', 'fuel-convoy': 'fuel convoys'};
const HARD = new Set([...Object.keys(IN_RAIDS), ...IN_TRADE, 'helmet', 'nvg', 'explosives', 'rockets', 'rpg', 'pkm', 'atgm']);

/** "medical crates, supply convoys", or '' for kit that needs no telling. */
export const whereFrom = gear =>
  !HARD.has(gear)
    ? ''
    : [IN_RAIDS[gear], (gear === 'ghillie' ? 'village trade' : IN_TRADE.includes(gear) && 'trade'), ...Object.keys(MANIFESTS).map(id => MANIFESTS[id][gear] && CONVOY[id])]
        .filter(Boolean)
        .join(', ');
