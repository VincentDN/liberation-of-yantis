// LoYa W60: on every map a supply raid can go to, the supply cache lies near its guarded post, in a crate a rebel can walk to.
// Usage: python3 build.py; node tools/dev/efc/test-loya-cache-maps.mjs [map ...] ; SHOT=dir writes the first map's crate and its mark.
import path from 'node:path';
import { openGame } from './harness.mjs';
const maps = process.argv.slice(2).filter((a) => a !== 'dist'); if (!maps.length) maps.push('claudov', 'simoun', 'outpost', 'embruns', 'meltem', 'floreal', 'givre', 'lotissement', 'tephra', 'sable', 'village');
const { browser, page, errors } = await openGame({ settings: { map: maps[0] }, ...(process.env.SHOT ? { w: 1280, h: 720 } : {}) });
let bad = 0;
await page.evaluate(() => { EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); });
for (const m of maps) {
  const r = await page.evaluate(async (m) => {
    if (MATCH.state !== 'menu') toMenu(); Settings.map = m; await mapEnsure(m);
    efcCall('loya:start', { op: { id: 'c-' + m, region: 'x', op: m === 'outpost' ? 'outpost' : 'depot', map: m, seed: 42, intent: 'raid', target: 'X', men: 40, force: 1, rebel: { id: 'r', name: 'Mira', perks: {} } } });
    LOCK.fallback = true; startMatch({}); matchTick(1 / 30, false);
    const w = efcCall('cache:state').at, P = EFC_OBJ.post; if (!w) return { map: MAPL.id, none: true };
    const way = findPath(PL.ent.pos, w), end = way && way[way.length - 1];
    return { map: MAPL.id, kind: w.kind, fromPost: +hyp(w.x - P.x, w.z - P.z).toFixed(1), reach: end ? +hyp(end.x - w.x, end.z - w.z).toFixed(1) : null, men: P.members.length };
  }, m);
  const ok = r.map === m && r.kind === 'crate' && r.fromPost <= 40 && r.reach !== null && r.reach < 2.5 && r.men > 0; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', JSON.stringify(r));
  if (process.env.SHOT && m === maps[0]) {
    await page.evaluate(() => {
      const w = efcCall('cache:state').at, e = PL.ent; let best = -1, bd = 1e9;
      for (let n = 0; n < NAV.nx.length; n++) {
        const x = NAV.nx[n], y = NAV.ny[n], z = NAV.nz[n], d = hyp(x - w.x, z - w.z); if (d < 5 || d > 12 || Math.abs(y - w.y) > 0.5 || NAV.comp[n] !== NAV.mainComp) continue;
        const h = rayWorld(x, y + 1.5, z, (w.x - x) / d, -1.1 / d, (w.z - z) / d, d - 1.2), t = h && h.t !== undefined ? h.t : h; if ((!h || t === Infinity || t >= d - 1.3) && Math.abs(d - 7) < bd) { bd = Math.abs(d - 7); best = n; }
      }
      if (best >= 0) { e.pos.set(NAV.nx[best], NAV.ny[best], NAV.nz[best]); PL.yaw = e.yaw = Math.atan2(-(w.x - e.pos.x), -(w.z - e.pos.z)); PL.pitch = -0.12; }
    });
    await page.waitForTimeout(8000); await page.screenshot({ path: path.join(process.env.SHOT, 'supply-cache.png') });
  }
}
if (errors.length) { bad++; console.log('FAIL page errors', errors.slice(0, 3)); }
console.log(bad ? `test-loya-cache-maps: ${bad} FAILED` : 'test-loya-cache-maps ok'); await browser.close(); process.exit(bad ? 1 : 0);
