// LoYa (GREATEST.md W64): what this war has done lately, for the allies in a raid to talk about (op.war, src/efc/98p-efc-loya-war-talk.js).
// Only what the campaign itself knows: who died, which places were freed, lost and held, and whether each ally's home is free. Pure data, no DOM.
import {SETTLEMENTS, byId, trueName} from 'pp/map/island.js';
import {counterTarget} from 'pp/shared/campaign/territory.js';

/** Campaign days a thing stays on people's minds. */
export const TALK_DAYS = {fallen: 7, freed: 7, lost: 7, held: 4};

/** {fallen: [{name, place, near, here, gun, days}], freed: [{name, held, here, days}], lost: [{name}], held: [{name}], homes: {[ally id]: {name, free, ours, here, local}}, more}, the newest first. */
export function warOf(c, people = [], at = {}) {
  const day = c.world.clock.day,
    ago = d => (Number.isFinite(d) ? day - d : Infinity),
    owner = s => c.world.settlements[s.id]?.owner || s.faction,
    won = s => owner(s) === 'resistance' && Number.isFinite(c.world.settlements[s.id]?.taken), // freed by the band, not free from the start
    log = (kind, days) => (c.log || []).filter(e => e.kind === kind && ago(e.day) <= days).reverse(),
    once = ids => [...new Set(ids)].map(byId).filter(Boolean),
    named = s => ({name: trueName(s.id)});
  const homes = {};
  for (const {id} of people) {
    const s = byId(c.band.fighters[id]?.home || /^from-(.+?)(-\d)?$/.exec(id)?.[1]);
    if (s) homes[id] = {...named(s), free: owner(s) === 'resistance', ours: won(s), here: s.id === at.target, local: id.startsWith('from-')}; // local: came from there for this fight
  }
  return {
    fallen: (c.band.fallen || [])
      .filter(f => ago(f.day) <= TALK_DAYS.fallen)
      .slice(-2)
      .reverse()
      .map(f => ({name: f.name, place: f.place && byId(f.place) ? trueName(f.place) : null, near: !!f.near, here: !!f.place && f.place === at.region, gun: !!f.gun, days: ago(f.day)})),
    freed: SETTLEMENTS.filter(s => won(s) && ago(c.world.settlements[s.id].taken) <= TALK_DAYS.freed)
      .sort((a, b) => c.world.settlements[b.id].taken - c.world.settlements[a.id].taken)
      .slice(0, 2)
      .map(s => ({...named(s), held: s.held || null, here: s.id === at.target, days: ago(c.world.settlements[s.id].taken)})),
    lost: once(log('retaken', TALK_DAYS.lost).map(e => e.target)).filter(s => owner(s) === 'invader').slice(0, 1).map(named),
    held: once(log('result', TALK_DAYS.held).filter(e => e.outcome === 'won' && ago(e.day) >= 1).map(e => counterTarget(e.source))).filter(s => owner(s) === 'resistance').slice(0, 1).map(named),
    homes,
    more: SETTLEMENTS.some(s => owner(s) === 'invader'), // the Occupier still holds something to come back from
  };
}
