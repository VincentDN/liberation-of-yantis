// LoYa: names that say north or south agree with the player's compass (GREATEST.md W120), where north is -z: every map's areas and exits, the
// briefings' guard posts and what the island calls an exit after a walk through town. Defences have their own check in test-loya-hilltop.mjs.
// No map is built. Headless, muted. node tools/dev/efc/test-loya-compass.mjs
import '../island/pp.mjs';
import { openGame } from './harness.mjs';
const { SCOUT_WAYS } = await import('../../../island/loya/scout.js');

const { browser, page, errors } = await openGame({ noMap: true });
const { bad, seen, north } = await page.evaluate((ways) => {
  const bad = [], seen = {}, north = Math.round(efcBhudHeading(Math.atan2(0, 1))); // looking along -z
  const check = (map, what, text, x, z) => {
    const h = efcBhudHeading(Math.atan2(-x, -z)) * Math.PI / 180, q = { north: Math.cos(h), south: -Math.cos(h), east: Math.sin(h), west: -Math.sin(h) };
    for (const d of String(text).toLowerCase().match(/north|south/g) || []) { seen[map] = (seen[map] || 0) + 1; if (q[d] <= 0) bad.push(`${map}, ${what}: ${text} (${Math.round(x)}, ${Math.round(z)})`); }
  };
  for (const [map, D] of Object.entries(MAP_DEFS)) {
    const E = D.efc || {};
    for (const [n, x0, x1, z0, z1] of D.zones || []) check(map, 'area', n, (x0 + x1) / 2, (z0 + z1) / 2);
    for (const e of E.extracts || []) { check(map, 'exit', e.name, e.x, e.z); if (ways[map] && ways[map][e.id]) check(map, 'exit on the island', ways[map][e.id], e.x, e.z); }
    const posts = E.guards || [];
    for (const o of Object.values(EFC_LOYA_OPS[map] || {})) { const p = o.post === 'elite' ? posts.find((g) => g.elite) : posts[o.post]; if (p) check(map, 'briefing', o.brief, p.x, p.z); }
  }
  return { bad, seen, north };
}, SCOUT_WAYS);
await browser.close();
console.log(JSON.stringify(seen));
const fails = [...bad, ...errors.slice(0, 5)];
if (north !== 0) fails.push(`north is not -z any more: ${north}`);
for (const m of ['claudov', 'simoun', 'outpost', 'roadblock', 'village', 'forest', 'convoy', 'embruns', 'meltem']) if (!seen[m]) fails.push(`${m}: nothing checked`);
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-compass ok');
