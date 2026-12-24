// Campaigns at the moment of a large battle (SC7), and the operation the island makes of it: for test-loya-large.mjs and tools/dev/loya/large-time.mjs
import '../island/pp.mjs';
export const disk = { 'loya-large': 'on' };
Object.assign(globalThis, { location: { hash: '' }, localStorage: { getItem: (k) => disk[k] ?? null, setItem(k, v) { disk[k] = String(v); }, removeItem(k) { delete disk[k]; } } });
export const { newCampaign, normalize } = await import('pp/shared/campaign/state.js'), { deploy, writeResult, settle } = await import('pp/shared/campaign/encounter.js');
export const { encounterFor, readResults, settlementSource, ownerOf, sourceFor } = await import('pp/shared/campaign/contacts.js'), { counterSource } = await import('pp/shared/campaign/territory.js');
export const { toPartisan, opFor } = await import('pp/loya/bridge.js'), { largeFight, markLarge, LARGE } = await import('pp/loya/large.js'), { SETTLEMENTS, byId } = await import('pp/map/island.js');
export const reload = (c) => normalize(JSON.parse(JSON.stringify(c)));
/** Late in the war: every place but `held` is free, the band is strong. */
function late(held, districts) {
  const c = reload(newCampaign({ id: 'large', seed: 9 }));
  for (const s of SETTLEMENTS) if (s.kind !== 'camp' && s.id !== 'kastro' && s.id !== held && s.faction !== 'resistance') c.world.settlements[s.id] = { owner: 'resistance', garrison: 0, militia: 0, taken: 3 };
  if (districts) c.world.settlements.kastro = { garrison: 13, militia: 0, districts };
  for (const f of Object.values(c.band.fighters)) f.class = 'veteran';
  c.world.clock.day = 12; return c;
}
export const FIGHTS = {
  city: () => { const c = late(null, ['harbour', 'oldtown', 'centre']); return [c, 'kastro', settlementSource(byId('kastro'), c)]; },
  fort: () => { const c = late('fort-orion'); return [c, 'fort-orion', settlementSource(byId('fort-orion'), c)]; },
  hold: () => { const c = late('fort-orion'); c.world.counterattacks = { 'agia-marina': { id: 'retake-agia-marina', target: 'agia-marina', from: 'kastro', strength: 13, x: 0, z: 0, state: 'besieging' } }; return [c, 'retake-agia-marina', counterSource(c, 'retake-agia-marina')]; },
  column: () => { const c = late('fort-orion'); return [c, 'armoured-column', sourceFor(c, 'armoured-column')]; },
};
/** The band sets out: {c, L: the island's large battle or null, op: what the game gets, id}. district: which part of Yantov */
export function sendOff(name, district) {
  const [c, id, source] = FIGHTS[name](), e = encounterFor(c, id, source), s = byId(id.replace('retake-', '')) || { x: 20, z: 20 };
  if (name === 'hold') e.variant.response.tier = 3;
  if (district) e.variant.settlement.district = district;
  e.fighters = Object.keys(c.band.fighters).slice(0, 6); deploy(c, { ...e, at: { x: s.x, z: s.z } });
  const L = markLarge(c);
  return { c, L, op: JSON.parse(JSON.stringify(opFor(c))), id };
}
