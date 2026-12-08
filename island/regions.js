// The 8 regions of Yantis on Partisan's island: seats (Partisan's settlements; Kastro is the capital Claudov), roads, operations.
// Pure data. Positions are Partisan map units (x -480..480 east, z -360..360 south); the seat is where the region's label stands.

/**
 * Regions. `kind` is Partisan's settlement kind (town, base, village, camp) and picks the props drawn there.
 * `ops` lists the operations the region offers, in order (the first is the main one); `map` is the Claudov raid map the
 * region's operations are fought on: 'claudov' (city), 'sable' (Khamsin, desert base and plain), 'simoun' (salt coast).
 * `yields` arrive each turn while the region is free (plus 1 supplies); `recruit` adds a rebel when it is freed.
 */
export const REGIONS = [
  { id: 'oros-camp', name: 'Oros Camp', kind: 'camp', x: -180, z: -30, start: 'resistance', ops: [], map: 'simoun', yields: { bandage: 1 } },
  { id: 'agia-marina', name: 'Agia Marina', kind: 'town', x: -290, z: 0, ops: ['checkpoint', 'depot'], map: 'claudov', yields: { ammo_9: 16 }, recruit: true },
  { id: 'pelekas', name: 'Pelekas', kind: 'village', x: -150, z: 200, ops: ['ambush', 'checkpoint'], map: 'simoun', yields: { bandage: 1 }, recruit: true },
  { id: 'korfos', name: 'Korfos', kind: 'village', x: -60, z: 110, ops: ['checkpoint', 'ambush'], map: 'simoun', yields: { ammo_762: 20 }, recruit: true },
  { id: 'fort-orion', name: 'Fort Orion', kind: 'base', x: 120, z: 40, ops: ['depot', 'ambush'], map: 'sable', yields: { ammo_762: 40 } },
  { id: 'vrisi', name: 'Vrisi', kind: 'village', x: 160, z: -200, ops: ['ambush', 'checkpoint'], map: 'sable', yields: { ammo_762: 20 }, recruit: true },
  { id: 'myrtia', name: 'Myrtia', kind: 'village', x: 320, z: -30, ops: ['checkpoint', 'depot'], map: 'simoun', yields: { bandage: 2 } },
  { id: 'claudov', name: 'Claudov', kind: 'town', x: 220, z: 160, ops: ['checkpoint', 'depot'], map: 'claudov', yields: {}, capital: true },
];

/** Roads between seats (Partisan's ROADS without Lithia, plus the camp's two roads and Vrisi's road to the fort). Links follow roads. */
export const ROADS = [
  ['oros-camp', 'agia-marina'],
  ['oros-camp', 'korfos'],
  ['agia-marina', 'pelekas'],
  ['agia-marina', 'fort-orion'],
  ['pelekas', 'korfos'],
  ['korfos', 'claudov'],
  ['korfos', 'fort-orion'],
  ['claudov', 'fort-orion'],
  ['fort-orion', 'myrtia'],
  ['fort-orion', 'vrisi'],
  ['myrtia', 'vrisi'],
];

for (const r of REGIONS) r.links = ROADS.filter((p) => p.includes(r.id)).map(([a, b]) => (a === r.id ? b : a));

export const region = (id) => REGIONS.find((r) => r.id === id);
export const CAMP = 'oros-camp';
export const CAPITAL = 'claudov';

/** Which region a point on the island belongs to: the nearest seat (Partisan's provinceAt). */
export function regionAt(x, z) {
  let best = null;
  let bd = Infinity;
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.x, z - r.z);
    if (d < bd) [best, bd] = [r, d];
  }
  return best;
}
