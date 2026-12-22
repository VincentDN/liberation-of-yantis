// Loot spots of a LoYa mission map that are blocked or off the nav grid, each with the nearest free spot on the same floor.
// node tools/dev/efc/loya-loot-spots.mjs <map>
import { openGame } from './harness.mjs';
const map = process.argv[2] || 'roadblock', { browser, page } = await openGame({ settings: { map, mode: 'raid', difficulty: 2 } });
console.log((await page.evaluate((map) => {
  const D = MAP_DEFS[map].efc, i0 = D.inserts[0], main = NAV.comp[navNode(i0.x, groundHeight(i0.x, i0.z, (i0.y || 0) + 0.5), i0.z)], out = [];
  const ok = (x, z, y) => { const g = groundHeight(x, z, y + 0.5); if (Math.abs(g - y) > 0.3 || !navClear(x, z, g)) return false; const n = navNode(x, g, z); return n >= 0 && NAV.comp[n] === main && Math.hypot(NAV.nx[n] - x, NAV.nz[n] - z) < 1.2 && Math.abs(NAV.ny[n] - g) < 0.5; };
  D.containers.forEach((c, i) => {
    if (ok(c.x, c.z, c.y || 0)) return; let best = null;
    for (let r = 0.2; r < 4 && !best; r += 0.2) for (let a = 0; a < 6.28; a += 0.3) { const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (ok(x, z, c.y || 0) && lineClear(new V3(x, c.y + 1.9, z), new V3(c.x, c.y + 1.9, c.z))) { best = [+x.toFixed(1), +z.toFixed(1)]; break; } }
    out.push(`${i} ${c.kind}/${c.table} ${c.x},${c.z} y ${(c.y || 0).toFixed(2)} -> ${best}`);
  });
  for (const t of [0, 1]) SPAWNS[t].forEach(([x, z], i) => { if (!ok(x, z, gy0(x, z))) out.push(`spawn ${t}.${i} ${x},${z} blocked`); });
  return out.join('\n') || 'all free';
}, map)));
await browser.close();
