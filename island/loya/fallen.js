// LoYa: fighters who died for good (GREATEST.md W14; Vincent's yes 22 Dec 2026, "Both, lasting death first"). Who dies is decided in the raid
// (src/efc/98h-efc-loya-loss.js, result `fallen`): a fight settled without one (auto-resolve, a rearguard, scattering, a raid that was left)
// and every result from before this only wound, as they did. Here the dead leave the band and are remembered: `c.band.fallen`, read by the
// band panel, the raid report, the field log and the hideout's beam (src/efc/66-efc-range-beam.js). Pure data, no DOM except beamSection.
import {byId, provinceAt, trueName} from 'pp/map/island.js';
import {NAMES, SQUAD_MIN} from 'pp/convoy/roster.js';
import {levelOf} from './perks.js';
import {CITY} from './districts.js';
import {counterTarget} from 'pp/shared/campaign/territory.js';
import {loseGear} from './gear.js';
import {LARGE, mourn} from './large.js';

/** Never lost: the Lead rebel is the player's own (EFC_LOSS.never on the game page). */
export const NEVER = ['player'];
const HOWS = ['left', 'twice', 'all', 'lead', 'battle']; // battle: a volunteer in a large battle (large.js)
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);

/** Fighters a fight asks for: Partisan's six (two at the roadblock), or the whole band once it is smaller, so losses never lock a campaign. */
export const squadMin = (c, roadblock = false) => Math.min(roadblock ? 2 : SQUAD_MIN, Math.max(1, Object.keys(c.band.fighters).length));

/** A volunteer who came to fight for the capital (allies.js, W23) or in a large battle (large.js), or one of a town that rose (W15) or was defended (W79): the place they are from, or null. */
const volunteerHome = (d, id) => {
  const from = /^from-(.+?)(-\d+)?$/.exec(id)?.[1];
  return from && byId(from) && (d.source === CITY || d.variant?.large || (d.variant?.settlement?.risen && d.source === from) || counterTarget(d.source) === from) ? from : null;
};

/** A result's `fallen`, kept to the people who were in that raid. */
export function cleanFallenOf(d, list) {
  if (!Array.isArray(list) || d.resolution === 'auto') return [];
  const seen = new Set();
  return list
    .filter(f => isObj(f) && (LARGE.dead || f.how !== 'battle') && typeof f.id === 'string' && !seen.has(f.id) && seen.add(f.id) && !NEVER.includes(f.id) && (d.fighters.includes(f.id) || volunteerHome(d, f.id)))
    .map(f => ({id: f.id, name: String(f.name || f.id).slice(0, 40), how: HOWS.includes(f.how) ? f.how : 'left', gun: !!f.gun}));
}

/** The save's list, repaired. */
export const cleanFallen = list =>
  (Array.isArray(list) ? list : []).filter(f => isObj(f) && typeof f.id === 'string' && typeof f.name === 'string' && Number.isFinite(f.day)).map(f => ({...f}));

/**
 * The dead of a settled result leave the band (called from encounter.js settle, once their kits are back on them). A gun that was brought
 * out goes to the armoury, the rest of what they carried is lost. The last fighter is never lost: they come home wounded, as before.
 * Returns the entries written.
 */
export function bury(c, d, list) {
  const at = d.at ? provinceAt(d.at.x, d.at.z)?.id : null,
    out = [];
  for (const x of list || []) {
    const f = c.band.fighters[x.id],
      from = f ? null : volunteerHome(d, x.id);
    if (!f && !from) continue;
    if (f && Object.keys(c.band.fighters).length <= 1) continue;
    const entry = {
      id: x.id,
      name: f ? f.name || NAMES[x.id] || x.id : x.name,
      home: f ? f.home || null : from,
      homeName: null,
      class: f ? f.class : 'volunteer',
      level: f ? levelOf(f) : 1,
      joined: f && Number.isFinite(f.joined) ? f.joined : null, // null: a volunteer who was never in the band
      day: c.world.clock.day,
      hour: c.world.clock.hour,
      place: at,
      near: !byId(d.source), // on the road or at a post, not in the place itself
      how: x.how,
      gun: x.gun && !!f?.kit?.primary,
    };
    entry.homeName = entry.home && byId(entry.home) ? trueName(entry.home) : null;
    const given = f && loseGear(c, x.id, {gunHome: !!x.gun, played: x.how === 'lead'}); // W100: a gun they were given is the stash's
    if (given) entry.gun = !!x.gun;
    else if (entry.gun) c.armoury.inbox.push(f.kit.primary);
    if (f) delete c.band.fighters[x.id];
    else if (x.how === 'battle') mourn(c, from); // one fewer to come next time
    (c.band.fallen ||= []).push(entry);
    out.push(entry);
  }
  return out;
}

const where = f => (f.place && byId(f.place) ? ` ${f.near ? 'near' : 'at'} ${trueName(f.place)}` : '');
const HOW = {left: 'left behind', twice: 'died', all: 'died with nobody left standing', lead: 'died leading the raid', battle: 'fell'};
/** "Mila, of Vrisi, left behind at Marezha. The gun came home." */
export const fallenLine = f => `${f.name}${f.home && byId(f.home) ? `, of ${trueName(f.home)},` : ''} ${HOW[f.how] || HOW.left}${where(f)}.${f.gun ? ' The gun came home.' : ''}`;

const listed = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
/** Several of the dead: a line each, and the volunteers of a large battle by the place they came from ("Ana, Luka and Toma, of Marezha, fell at Yantov."). */
export function fallenLines(list) {
  const out = list.filter(f => f.how !== 'battle').map(f => ({day: f.day, text: fallenLine(f)})),
    by = new Map();
  for (const f of list.filter(f => f.how === 'battle')) by.set(`${f.day}|${f.home}|${f.place}|${f.near}`, [...(by.get(`${f.day}|${f.home}|${f.place}|${f.near}`) || []), f]);
  for (const L of by.values()) out.push({day: L[0].day, text: `${listed(L.map(f => f.name))}, of ${trueName(L[0].home)}, fell${where(L[0])}.`});
  return out.sort((a, b) => a.day - b.day);
}

/** The band panel's list of the dead, as their names stand on the hideout's beam; nothing while nobody has died. */
export function beamSection(el, c) {
  const L = c.band.fallen || [];
  if (!L.length) return [];
  return [
    el('h3', {}, 'Names on the beam'),
    el('ul', {id: 'fallen-names'}, fallenLines(L).map(f => el('li', {}, `${f.text} Day ${f.day}.`))),
  ];
}
