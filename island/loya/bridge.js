// LoYa bridge, island side (docs/loya/BRIDGE.md): Partisan's encounter launch goes to a Claudov raid instead of Partisan's own
// tactical mission (convoy/), and the raid's result comes back into Partisan's mission bridge (shared/campaign/encounter.js:
// writeResult, then the map's usual settle). The deployment stays Partisan's: the squad picked and its kit reserved as Partisan
// does; the lead fighter (the first picked) is the rebel you play in the raid, the rest fight beside them and share the outcome.
import {daylight} from 'pp/shared/campaign/daylight.js';
import {writeResult} from 'pp/shared/campaign/encounter.js';
import {provinceAt} from 'pp/map/island.js';
import {NAMES} from 'pp/convoy/camp.js';
import {levelOf, perkMap} from './perks.js';

export const OP_KEY = 'loya-op',
  RESULT_KEY = 'loya-result',
  LOOK_KEY = 'loya-rebel-look';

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
/** Which Claudov map hosts a fight, by the seat nearest to it: towns and the fort are Claudov's streets and yards, the
 * east (Fort Orion's side) is Khamsin ('sable'), the hill villages and the west are Simoun. */
const MAP_OF = {kastro: 'claudov', 'agia-marina': 'claudov', 'fort-orion': 'sable', vrisi: 'sable', myrtia: 'sable'};
const mapAt = at => (at ? MAP_OF[provinceAt(at.x, at.z)?.id] || 'simoun' : 'claudov');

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

/** The op the game page reads for a deployment Partisan has just written (c.deployment). */
export function opFor(c) {
  const d = c.deployment,
    lead = d.fighters[0],
    f = c.band.fighters[lead];
  const looks = read(LOOK_KEY) || {};
  return {
    id: d.id,
    region: d.at ? provinceAt(d.at.x, d.at.z)?.id ?? null : null,
    op: opOf(d),
    level: d.level,
    map: mapAt(d.at),
    night: daylight(c.world.clock.hour) < 0.5,
    seed: d.seed >>> 0 || 1,
    column: d.cargo ? {vehicles: d.vehicles || 3} : null,
    squad: d.fighters.length,
    rebel: {id: lead, name: NAMES[lead] || lead, level: levelOf(f), perks: perkMap(f), cosmetics: looks[lead] || f.cosmetics || null},
  };
}

/** Loadout and looks for one rebel, between operations: the game's operator screen with no operation (op 'loadout'), its kit from
 * Claudov's hideout (the stash is the Resistance stash), then back to the map. The game hides Ready up for it (core, 92-efc-loya-operator.js). */
export function openLoadout(c, id) {
  const f = c.band.fighters[id];
  if (!f) return false;
  const looks = read(LOOK_KEY) || {};
  const rebel = {id, name: NAMES[id] || id, level: levelOf(f), perks: perkMap(f), cosmetics: looks[id] || f.cosmetics || null};
  if (!write(OP_KEY, {id: null, op: 'loadout', rebel})) return false;
  location.href = 'index.html#loya-op';
  return true;
}

/** After Partisan's deploy() and a durable save: mark it entered (a reload without a result settles as withdrawn, as in
 * Partisan), write loya-op, and open the game page on the operator screen. */
export function launch(c, save) {
  c.deployment.entered = true;
  save();
  if (!write(OP_KEY, opFor(c))) return false;
  location.href = 'index.html#loya-op';
  return true;
}

/** Claudov's result as Partisan's: extracted = won, killed = lost (the lead is carried off), timeout = withdrawn. */
export function toPartisan(d, r) {
  const outcome = r.outcome === 'extracted' ? 'won' : r.outcome === 'killed' ? 'lost' : 'withdrawn';
  const lead = d.fighters[0];
  const fighters = {};
  for (const f of d.fighters)
    fighters[f] = {
      state: outcome === 'won' ? 'fit' : outcome === 'lost' ? (f === lead ? 'down' : 'wounded') : 'wounded',
      xp: f === lead ? Math.max(0, Math.round(r.xp || 0)) : outcome === 'won' ? 40 : 0, // Partisan's XP_PAY.won for the others
      kills: f === lead ? r.kills | 0 : 0,
    };
  return {outcome, fighters, kills: r.kills | 0, vehicles: d.cargo ? 3 : 0, destroyed: 0, captured: outcome === 'won' && d.level !== 'convoy'};
}

/** On opening the map: a waiting loya-result for this deployment is written into it (the map then settles it as usual).
 * Folds loya-rebel-look into the fighters. Returns the raw result or null. */
export function takeResult(c) {
  const looks = read(LOOK_KEY);
  if (looks) for (const [id, look] of Object.entries(looks)) if (c.band.fighters[id]) c.band.fighters[id].cosmetics = look;
  const r = read(RESULT_KEY);
  if (!r) return null;
  try {
    localStorage.removeItem(RESULT_KEY);
  } catch {}
  const d = c.deployment;
  if (!d || r.opId !== d.id) return null;
  for (const f of d.fighters) c.band.fighters[f] && (c.band.fighters[f].career = (c.band.fighters[f].career || 0) + (f === d.fighters[0] ? r.xp | 0 : 0));
  writeResult(c, d.id, toPartisan(d, r));
  return r;
}
