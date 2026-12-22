// LoYa (S56): the districts of Yantov, the capital (settlement id 'kastro'), on the island map. Each one is fought on its own raid map
// on the game page (src/efc/84*-efc-yantov-*.js); `map` is that map's id, the same word the game's MAPS list uses.
// Where they stand: the city plan the raid maps share (EFC_YANTOV, src/efc/84-efc-yantov.js; x east, z south, sea to the west), turned so
// its sea side faces this coast and drawn half as large again (10 m = 1.5 map units), the Harbour then moved to the waterline.
// Pure data and maths: no DOM, no three.js. A campaign save holds only the district chosen for an operation, so old saves need nothing.
export const CITY = 'kastro';
export const DISTRICTS = [
  {id: 'harbour', name: 'Harbour', map: 'embruns', x: 234, z: 191, text: 'The fish market and the quays.'},
  {id: 'oldtown', name: 'Old Town', map: 'meltem', x: 197, z: 192, text: 'Whitewashed lanes round a church square.'},
  {id: 'centre', name: 'Classical Centre', map: 'floreal', x: 233, z: 154, text: 'The botanical garden and its glasshouse.'},
  {id: 'station', name: 'Central Station', map: 'givre', x: 206, z: 156, text: 'The station hall and the rail yards.'},
  {id: 'suburbs', name: 'Suburbs', map: 'lotissement', x: 207, z: 123, text: 'Villas and walled gardens on the hill.'},
  {id: 'quarry', name: 'Quarry', map: 'tephra', x: 252, z: 126, text: 'The limestone works above the city.'},
  {id: 'outskirts', name: 'Outskirts', map: 'sable', x: 166, z: 190, text: 'A dry hill village, its covered market and olive terraces.'},
];
const REACH = 30; // map units: a fight further than this from every district is in the country, not in the city

export const districtById = id => DISTRICTS.find(d => d.id === id) || null;
/** The district nearest to a point, or null when none is within `reach`. */
export function districtAt(at, reach = REACH) {
  if (!at || !Number.isFinite(at.x) || !Number.isFinite(at.z)) return null;
  let best = null,
    bd = reach;
  for (const d of DISTRICTS) {
    const r = Math.hypot(d.x - at.x, d.z - at.z);
    if (r <= bd) [best, bd] = [d, r];
  }
  return best;
}
/** Where a deployment is fought when it is in the capital: the district picked on the encounter panel, else the nearest one. */
export const districtOf = d => districtById(d?.variant?.settlement?.district) || (d?.at ? districtAt(d.at) : null);
/** "is", or "are" for the Suburbs and the Outskirts. */
export const districtIs = d => (/(burbs|skirts)$/.test(d.name) ? 'are' : 'is');
/** The raid maps' full names, by map id. */
export const DISTRICT_MAPS = Object.fromEntries(DISTRICTS.map(d => [d.map, `Yantov ${d.name}`]));
