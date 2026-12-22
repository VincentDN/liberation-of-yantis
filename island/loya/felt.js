// LoYa (GREATEST.md W107): what the band does in a raid is felt on the island, beyond who won. A place whose radio was silenced calls for nobody:
// for a day no convoy brings it men (convoys.js), no column leaves it for a freed place (territory.js), and headquarters answers no call from a
// raid there. Armour burnt is missing from the next fight there. A raid that never raised the alarm draws less heat. The game tells what was
// done (src/efc/99i-efc-loya-felt.js, `extras` of W86), shared/campaign/contacts.js marks it here, the raid report says it. Every number of it
// is in FELT. Kept in the save as world.felt[id of the place or post]: {silent: campaign hour it lasts until, burnt: the vehicle, fights: how many
// more it misses}. Pure, no DOM, and imports only the map, so that the campaign's own files can ask it.
import {byId, trueName} from 'pp/map/island.js';

export const FELT = {
  radio: 24, // campaign hours a silenced place stays cut off
  fights: 1, // fights at a place that armour burnt there is missing from
  heat: {loud: 10, quiet: 4}, // what a raid adds to the heat: Partisan's 10, and when nobody raised the alarm
};
const KINDS = ['APC', 'half-track'];
const hours = c => c.world.clock.day * 24 + c.world.clock.hour;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);

/** The campaign hour until which this place is cut off, or 0. */
export const silentUntil = (c, id) => {
  const at = c.world.felt?.[id]?.silent;
  return at > hours(c) ? at : 0;
};
export const isSilent = (c, id) => silentUntil(c, id) > 0;
/** For the map's card of a place: "Silent, 14 h left". */
export const silentText = (c, id) => `Silent, ${Math.max(1, Math.round(silentUntil(c, id) - hours(c)))} h left`;
/** The vehicle this place has lost and not replaced ('APC', 'half-track'), or null. */
export const burntAt = (c, id) => c.world.felt?.[id]?.burnt || null;

/** What the game says was done, as the campaign keeps it on the result: {radio, armour, alarm}, or null when it says nothing (an older result, a
 * fight settled on the map). `extras`: bridge.js has checked them. `alarm`: true, false, or null where there was none to raise. */
export function feltOf(extras, alarm) {
  const done = id => extras.find(x => x.id === id && x.done),
    f = {radio: !!done('radio'), armour: done('armour')?.kind || null, alarm: typeof alarm === 'boolean' ? alarm : null};
  return f.radio || f.armour || f.alarm !== null ? f : null;
}
export const isFelt = f =>
  isObj(f) && typeof f.radio === 'boolean' && (f.armour === null || KINDS.includes(f.armour)) && (f.alarm === null || typeof f.alarm === 'boolean');

/** The heat this raid adds. */
export const heatOf = e => (e.felt?.alarm === false ? FELT.heat.quiet : FELT.heat.loud);

/** After the fight of log entry `e`: what it leaves at the place. `theirs`: the Occupier still holds it; a place freed forgets all of it. */
export function markFelt(c, e, theirs) {
  const all = (c.world.felt ||= {}),
    m = {...all[e.source]};
  if (m.burnt && --m.fights <= 0) (delete m.burnt, delete m.fights); // this was the fight it was missing from
  if (e.felt?.radio) m.silent = e.day * 24 + (e.hour || 0) + FELT.radio;
  if (e.felt?.armour) Object.assign(m, {burnt: e.felt.armour, fights: FELT.fights});
  if (!(m.silent > hours(c))) delete m.silent;
  if (theirs && (m.silent || m.burnt)) all[e.source] = m;
  else delete all[e.source];
}

/** For the raid report: what of it the island will notice. */
export function feltLines(c, e) {
  const f = e.felt,
    m = c.world.felt?.[e.source] || {},
    out = [];
  if (!f) return out;
  if (f.radio && m.silent)
    out.push(byId(e.source) ? `The radio in ${trueName(e.source)} is silent: for a day it gets no new men and sends no column.` : 'Their radio is silent: for a day nobody comes when they call.');
  if (f.armour && m.burnt) out.push(`The ${m.burnt} you burnt is missing from the next fight there.`);
  if (f.alarm === false && (e.outcome === 'won' || (e.outcome === 'raid' && (e.loot || e.kills)))) out.push(`They never raised the alarm: ${FELT.heat.quiet} heat instead of ${FELT.heat.loud}.`);
  return out;
}

/** From a save: only marks that can be true. A date further off than the rules ever set would cut a place off for good. */
export function cleanFelt(all, c) {
  const out = {};
  for (const [id, m] of Object.entries(isObj(all) ? all : {})) {
    if (!isObj(m)) continue;
    const ok = {};
    if (Number.isFinite(m.silent) && m.silent > 0 && m.silent <= hours(c) + FELT.radio) ok.silent = m.silent;
    if (KINDS.includes(m.burnt) && Number.isInteger(m.fights) && m.fights > 0) Object.assign(ok, {burnt: m.burnt, fights: Math.min(m.fights, FELT.fights)});
    if (Object.keys(ok).length) out[id] = ok;
  }
  return out;
}
