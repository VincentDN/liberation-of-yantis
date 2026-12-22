// The Yantov districts as one city (S56, card 3E): every district's landmark table agrees with the city plan (84-efc-yantov.js) from its own
// place in it, no two districts' play areas overlap, the sun comes from one side with the same photographed sky turned onto it, the haze is
// one warm family, and every sign's word table is plain English. Reads the map definitions only (no map is built). Exits non-zero on failure.
// node tools/dev/efc/test-yantov-city.mjs      The pictures: yantov-city-shots.mjs
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true });
const r = await page.evaluate(() => {
  const fails = [], Y = EFC_YANTOV, H = MAP_DEFS.embruns, deg = (a) => (a * 180) / Math.PI;
  const D = { embruns: [[0, 0], EFC_YV_HARBOUR], meltem: [EFC_YV_OLDTOWN.origin, EFC_YV_OLDTOWN], floreal: [EFC_YV_CENTRE.origin, EFC_YV_CENTRE], givre: [EFC_YV_STATION.city.origin, EFC_YV_STATION], lotissement: [EFC_YV_SUBURBS.origin, EFC_YV_SUBURBS], tephra: [EFC_YQ.origin, EFC_YQ], sable: [EFC_YV_HILL.origin, EFC_YV_HILL] };
  const names = { 'cathedral dome': 'cathedral', 'bell tower': 'belltower', citadel: 'citadel', 'glass towers': 'towers' }, az = (d) => Math.atan2(d.atmo.sun[2], d.atmo.sun[0]), out = {};
  for (const [id, [o, T]] of Object.entries(D)) {
    const d = MAP_DEFS[id], A = d.atmo, marks = d.landmarks.filter((l) => names[l[3]]);
    if (!marks.length) fails.push(id + ': no city landmark in its table');
    for (const [x, , z, n] of marks) { const p = Y[names[n]]; if (Math.hypot(x + o[0] - p[0], z + o[1] - p[1]) > 1) fails.push(`${id}: ${n} at ${x},${z} is not where the city plan puts it`); }
    const off = deg(Math.abs(az(d) - az(H))); if (off > 5) fails.push(`${id}: sun ${off.toFixed(0)} degrees away from the harbour's`);
    if (d.skyPhoto.key !== H.skyPhoto.key || Math.abs(efcSkyRot(d.skyPhoto.key, d.atmo.sun) - efcSkyRot(H.skyPhoto.key, H.atmo.sun)) > 0.02) fails.push(id + ': another sky, or not turned onto the sun');
    if (!(A.fog[0] > A.fog[1] && A.fog[1] > A.fog[2])) fails.push(id + ': cold haze ' + A.fog);
    const odd = Object.values(T.words || {}).concat(T.signs || []).filter((w) => /[^\x20-\x7e\n·]/.test(w)); if (odd.length) fails.push(`${id}: painted words ${odd.join(' | ')}`);
    for (const [id2, [o2]] of Object.entries(D)) if (id < id2 && Math.hypot(o[0] - o2[0], o[1] - o2[1]) < 80) fails.push(`${id} and ${id2} stand on each other`);
    out[id] = { at: o, landmarks: marks.length, sun: +deg(az(d)).toFixed(1) };
  }
  return { fails, out };
});
await browser.close();
console.log(JSON.stringify(r.out));
const fails = r.fails.concat(errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-yantov-city ok');
