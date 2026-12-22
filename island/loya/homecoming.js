// LoYa W11 and W12: what goes into a raid from the campaign, and comes home from it, besides the fight itself (docs/loya/BRIDGE.md).
//  Cargo: an ambushed convoy's manifest goes into the raid as the load of its weapons truck; the band brings what is left in the crates
//   the player opened (src/efc/97j-efc-loya-cargo.js), never more than the manifest. What the player carried out is `spoils` (spoils.js).
//  News: true things the Occupiers would say on their net. One the player decodes and brings out (src/efc/97k-efc-loya-news.js) goes into
//   the field log, and what it is about keeps its nameplate on the map for KNOWN_HOURS, however far away or dark. Pure, no DOM.
import {byId, provinceAt, trueName} from 'pp/map/island.js';
import {SOURCES, isGone} from 'pp/shared/campaign/contacts.js';
import {CONVOYS} from 'pp/shared/campaign/convoys.js';
import {MANIFESTS, describeManifest} from 'pp/shared/campaign/cargo.js';
import {COLUMNS, isOut, sentTo} from 'pp/shared/campaign/hunt.js';
import {logEvent} from 'pp/shared/campaign/state.js';
import {gearOf} from './spoils.js';
import {toldOf} from './moods.js';

export const KNOWN_HOURS = 24;
const NEWS_MAX = 2; // calls about the island in one raid
const lower = s => s[0].toLowerCase() + s.slice(1);
/** What the Occupier calls a place, whoever holds it now. */
const theirName = id => byId(id)?.held || trueName(id);

/** Where a convoy is driving now: {to: settlement id}, or null when there is none on the road. */
function convoyOn(c, id) {
  const m = c.world.parties.find(p => p.id === id && p.motion)?.motion;
  return m && !isGone(c, id) ? {to: m.dir < 0 ? CONVOYS[id].from : CONVOYS[id].to} : null;
}
/** Where a hunting party is searching now: {near: settlement id}, or null when it is not out. */
function hunterOut(c, id) {
  const h = c.world.hunters?.[id];
  return h && (isOut(c, id) || sentTo(c, id)) && !isGone(c, id) && Number.isFinite(h.x) && Number.isFinite(h.z) ? {near: provinceAt(h.x, h.z).id} : null;
}

/** What the Occupiers have to say to each other during this raid: [{id, text}], the hunters first, never about the enemy being fought. */
export function newsFor(c) {
  const out = [],
    d = c.deployment;
  for (const id of Object.keys(COLUMNS)) {
    const h = id !== d.source && hunterOut(c, id);
    if (h) out.push({id, text: `Actual: ${lower(SOURCES[id].name)} is searching near ${theirName(h.near)}. Report any rebels.`});
  }
  const convoys = Object.keys(CONVOYS).filter(id => id !== d.source && convoyOn(c, id)),
    first = convoys.length ? (d.seed >>> 0) % convoys.length : 0;
  for (const id of [...convoys.slice(first), ...convoys.slice(0, first)])
    out.push({id, text: `Actual: ${lower(SOURCES[id].name)} is on the road to ${theirName(convoyOn(c, id).to)}. Keep it open.`});
  return out.slice(0, NEWS_MAX);
}

/** What the operation carries into the raid for these two (launch in bridge.js). */
export const takenAlong = c => ({cargo: c.deployment.cargo ? {...c.deployment.cargo} : null, news: newsFor(c)});

/** What the band brings of a convoy's load: {gear id: n}, at most the manifest; null for a result that says nothing of it (then
 * Partisan's own rule for a won ambush applies: encounter.js, cleanResult). */
export function cargoHome(d, r) {
  if (!d.cargo || !Array.isArray(r.cargo)) return null;
  const out = {};
  for (const e of r.cargo) {
    const g = gearOf(e);
    if (g && (out[g] || 0) < (d.cargo[g] || 0)) out[g] = (out[g] || 0) + 1;
  }
  return out;
}

/** The band hears what the player decoded: one entry each in the field log. Returns the lines, for the map to say. */
export function newsHome(c, r) {
  const lines = [];
  for (const id of new Set(Array.isArray(r.heard) ? r.heard : [])) {
    const v = CONVOYS[id] && convoyOn(c, id),
      h = COLUMNS[id] && hunterOut(c, id);
    if (!v && !h) continue;
    const name = lower(SOURCES[id].name),
      text = v
        ? `The ${name} is on the road to ${trueName(v.to)} with ${describeManifest(MANIFESTS[id])}.`
        : `The ${name} is searching near ${trueName(h.near)}.`;
    logEvent(c, {kind: 'intercept', source: id, text});
    lines.push(text);
  }
  return lines;
}

/** Does the band know where this party is although it cannot see it: from their radio, or (W15) from the people of a place that is with it, near
 * `at`, where the party is? */
export function isKnown(c, id, at = null) {
  if (!id || !c) return false;
  if (at && toldOf(c, at)) return true;
  const now = c.world.clock.day * 24 + c.world.clock.hour;
  return c.log.some(e => e.kind === 'intercept' && e.source === id && now - (e.day * 24 + (e.hour || 0)) < KNOWN_HOURS);
}
