// Can enemies get into every house of a LoYa mission map once the loot crates stand in the raid? Crates and lockers have collision only while
// a raid runs, after the nav grid is built (efcWorldCollisionSet, 30-efc-worldmesh.js). Lists roofed floors cut off by the building itself
// ('walls'; tops of furniture and roofs show up too, harmless) and floors closed by a crate, with the nearest spot that keeps them open.
// node tools/dev/efc/loya-house-reach.mjs <map>
import { openGame } from './harness.mjs';
const map = process.argv[2] || 'roadblock', { browser, page } = await openGame({ settings: { map, mode: 'raid', difficulty: 2 } });
const r = await page.evaluate(() => {
  const N = NAV.count, D = MAP_DEFS[Settings.map].efc, st = NAV.adjStart, R = 0.36, i0 = D.inserts[0], start = navNode(i0.x, i0.y || 0, i0.z);
  const foot = (c, x, z) => { const [w, d] = c.kind === 'crate' ? [1.04, 0.64] : [0.62, 0.56], s = Math.abs(Math.sin(c.yaw)), k = Math.abs(Math.cos(c.yaw)), hx = (w * k + d * s) / 2, hz = (w * s + d * k) / 2; return [x - hx, x + hx, z - hz, z + hz]; };
  const under = (c, x, z) => { const [x0, x1, z0, z1] = foot(c, x, z), o = []; for (let i = 0; i < N; i++) if (Math.abs(NAV.ny[i] - (c.y || 0)) < 0.5 && NAV.nx[i] > x0 - R && NAV.nx[i] < x1 + R && NAV.nz[i] > z0 - R && NAV.nz[i] < z1 + R) o.push(i); return o; };
  const solid = D.containers.filter((c) => c.kind === 'crate' || c.kind === 'locker'), sets = solid.map((c) => under(c, c.x, c.z));
  const flood = (S) => { const seen = new Uint8Array(N), B = new Uint8Array(N); for (const a of S) for (const i of a) B[i] = 1; const s = [start]; seen[start] = 1; let n = 1; while (s.length) { const p = s.pop(); for (let j = st[p]; j < st[p + 1]; j++) { const m = NAV.adj[j]; if (!seen[m] && !B[m]) { seen[m] = 1; n++; s.push(m); } } } for (let i = 0; i < N; i++) if (B[i]) seen[i] = 2; return { seen, n }; };
  const free = flood([]), full = flood(sets), out = [], done = new Uint8Array(N), lost = (S) => { const f = flood(S); let k = 0; for (let i = 0; i < N; i++) if (free.seen[i] && !f.seen[i]) k++; return k; };
  for (let i = 0; i < N; i++) {
    if (free.seen[i] || done[i]) continue; const s = [i], P = []; done[i] = 1;
    while (s.length) { const n = s.pop(); P.push(n); for (let j = st[n]; j < st[n + 1]; j++) { const m = NAV.adj[j]; if (!done[m] && !free.seen[m]) { done[m] = 1; s.push(m); } } }
    const a = (A) => +(P.reduce((q, n) => q + A[n], 0) / P.length).toFixed(1), roofed = P.filter((n) => groundHeight(NAV.nx[n], NAV.nz[n], 99) > NAV.ny[n] + 1.7).length;
    if (P.length > 6 && roofed) out.push(`walls: ${P.length} nodes round ${a(NAV.nx)},${a(NAV.nz)} y ${a(NAV.ny)}`);
  }
  const all = lost(sets);
  solid.forEach((c, k) => {
    const rest = sets.filter((_, q) => q !== k), base = lost(rest), cut = all - base; if (cut < 4) return; let best = null;
    for (let r = 0.3; r < 4.5 && !best; r += 0.3) for (let a = 0; a < 6.28 && !best; a += 0.35) {
      const x = +(c.x + Math.cos(a) * r).toFixed(1), z = +(c.z + Math.sin(a) * r).toFixed(1), y = c.y || 0, n = navNode(x, y, z), [x0, x1, z0, z1] = foot(c, x, z);
      if (n < 0 || !free.seen[n] || Math.abs(groundHeight(x, z, y + 0.5) - y) > 0.12 || !navClear(x, z, y)) continue;
      if (queryBoxes(x0, z0, x1, z1).some((b) => !b.ray && b.x0 < x1 && b.x1 > x0 && b.z0 < z1 && b.z1 > z0 && b.y1 > y + 0.1 && b.y0 < y + 0.5)) continue;
      if (lost([...rest, under(c, x, z)]) - base < 3) best = [x, z];
    }
    out.push(`crate: ${c.kind}/${c.table} at ${c.x},${c.z} closes ${cut} nodes -> ${best}`);
  });
  return out.join('\n') || 'every floor can be reached';
});
console.log(map + ': ' + r);
await browser.close();
