// A raid from every start of a map to an extraction (U31): the player walks the path network at 5 m/s from the start to the nearest crate, takes
// what is in it, walks on to the nearest open way out and waits it out. Soldiers live and shoot, the player is not hurt: the way through is under
// test, not the fight. Headless, muted. node tools/dev/efc/map-starts.mjs <map id,...>   exit code 1 when a start does not get out
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';
async function run(map) {
  const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 320, h: 180, settings: { map, minutes: 60 } }); let bad = 0;
  try {
    await page.evaluate((m) => { window.requestAnimationFrame = () => 0; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); return mapEnsure(m); }, map);
    const n = await page.evaluate((m) => MAP_DEFS[m].efc.inserts.length, map);
    for (let i = 0; i < n; i++) {
      await startSolo(page);
      const r = await page.evaluate((i) => {
        GPUX.halt = true; LOCK.fallback = true; EFC_INS.by[0] = i; const me = PL.ent, dt = 1 / 30; me.pos.copy(efcRaidInsert(me)); me.vel.set(0, 0, 0);
        const at = (p) => new V3(p.x, groundHeight(p.x, p.z, (p.y ?? gy0(p.x, p.z)) + 0.5), p.z), route = (p) => findPath(me.pos.clone(), at(p), navNode(me.pos.x, me.pos.y, me.pos.z));
        const len = (p) => p.reduce((a, q, k) => a + (k ? Math.hypot(q.x - p[k - 1].x, q.z - p[k - 1].z) : 0), 0), out = { start: [+me.pos.x.toFixed(1), +me.pos.z.toFixed(1)] };
        let walked = 0, secs = 0; const step = () => { me.vel.set(0, 0, 0); matchTick(dt, false); secs += dt; };
        const walk = (path) => { for (const w of path) for (let last = 1e9, held = 0;;) {
          const dx = w.x - me.pos.x, dz = w.z - me.pos.z, d = Math.hypot(dx, dz); if (w.jump && d < 4) { walked += d; me.pos.copy(w); step(); break; }
          if (d < 0.05 || (d < 0.4 && d > last - 0.02)) break; if (d > last - 0.02) { if (++held > 60) return false; } else { held = 0; last = d; }
          const s = Math.min(d, 5 * dt), x = me.pos.x + (dx / d) * s, z = me.pos.z + (dz / d) * s; me.pos.set(x, groundHeight(x, z, Math.max(me.pos.y, w.y) + 0.6), z); walked += s; step(); if (EFC_RAID.state !== 'live' || secs > 600) return false; } return true; };
        const best = (L) => L.map((q) => ({ q, p: route(q) })).filter((o) => o.p && o.p.length).sort((a, b) => len(a.p) - len(b.p))[0];
        const c = best((efcCall('world:list') || []).filter((q) => q.items && q.items.length).sort((a, b) => Math.hypot(a.x - me.pos.x, a.z - me.pos.z) - Math.hypot(b.x - me.pos.x, b.z - me.pos.z)).slice(0, 6));
        if (!c || !walk(c.p)) return { ...out, fail: c ? 'held on the way to the crate' : 'no way to a crate', at: me.pos.toArray() };
        out.loot = c.q.items[0].id; out.took = !!efcCall('world:take', c.q.id, 0);
        const x = best(efcRaidExtracts().filter((e) => e.open)); if (!x) return { ...out, fail: 'no way to an open extract' };
        out.exit = x.q.name; if (!walk(x.p) && EFC_RAID.state === 'live') return { ...out, fail: 'held on the way out', at: me.pos.toArray() };
        for (let k = 0; k < 40 * 30 && EFC_RAID.state === 'live'; k++) step();
        return { ...out, state: EFC_RAID.state, walked: Math.round(walked), secs: Math.round(secs) };
      }, i);
      const ok = r.state === 'out' && r.took; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', map, i, JSON.stringify(r)); await page.evaluate(() => toMenu());
    }
    if (errors.length) { bad++; console.log(map, errors.slice(0, 3)); }
  } finally { await browser.close(); } return bad;
}
const maps = (process.argv[2] || 'lotissement,givre,tephra,sable').split(','); let bad = 0;
for (let i = 0; i < maps.length; i += 2) bad += (await Promise.all(maps.slice(i, i + 2).map(run))).reduce((a, b) => a + b, 0);
console.log(bad ? bad + ' starts did not get out' : 'every start gets out with loot'); process.exitCode = bad ? 1 : 0;
