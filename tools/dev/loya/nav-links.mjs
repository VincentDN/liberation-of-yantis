// LoYa: can a body really walk what the path network promises? Moves a soldier's body (the game's own collideCircle and groundHeight, as ctlMove does)
// along every walking link of the network and along many smoothed paths, and lists the places where it is held. Headless, about a minute a map.
// node tools/dev/loya/nav-links.mjs <map id,...> [paths]   env OUT=file.json, RAID=1 (with a raid's crates and vehicles in place), OLD=1 (window.EFC_NAV_OLD)
import fs from 'node:fs';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const maps = (process.argv[2] || 'claudov').split(','), paths = +(process.argv[3] || 1500), res = [];
async function check([map, paths, raid]) {
  LOCK.fallback = true; EFC.loya.test = true; EFC_LOYA_RAID.test = true; Math.random = efcRng(5);
  let t0 = performance.now(); Settings.map = map;
  if (raid) { const op = efcLoyaQuickOp(map); efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); await mapEnsure(map); startMatch({}); for (let i = 0; i < 10; i++) matchTick(1 / 30, false); } else await mapEnsure(map);
  t0 = performance.now(); buildNav(); const build = performance.now() - t0;
  const p = new V3(), dt = 1 / 30, bad = [], N = NAV.count;
  // one step of a body towards (x, z) at v m/s; false when it does not get on
  const step = (x, z, v) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, v * dt); p.x += dx / d * s; p.z += dz / d * s; collideCircle(p, 0.34, 1.75); const g = groundHeight(p.x, p.z, p.y, 0.3); if (g < p.y - 0.5) p.y = Math.max(g, p.y - 0.3); else p.y = g; };
  const walk = (a, b, r, max) => { let best = 1e9, held = 0; for (let i = 0; i < max; i++) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < r && Math.abs(p.y - b.y) < 1) return true; if (d < best - 0.02) { best = d; held = 0; } else if (++held > 12) return false; step(b.x, b.z, 4); } return false; };
  let links = 0; const seen = new Set();
  for (let i = 0; i < N; i++) { if (NAV.comp[i] !== NAV.mainComp) continue; for (let j = NAV.adjStart[i]; j < NAV.adjStart[i + 1]; j++) { if (NAV.adjKind[j]) continue; const m = NAV.adj[j]; if (raid && !efcNavRuntimeEdge(i, m)) continue; links++;
    p.set(NAV.nx[i], NAV.ny[i], NAV.nz[i]); const b = { x: NAV.nx[m], y: NAV.ny[m], z: NAV.nz[m] }; if (!walk(p, b, 0.3, 40)) bad.push([+NAV.nx[i].toFixed(1), +NAV.ny[i].toFixed(2), +NAV.nz[i].toFixed(1), +b.x.toFixed(1), +b.y.toFixed(2), +b.z.toFixed(1)]); } }
  const main = []; for (let i = 0; i < N; i++) if (NAV.comp[i] === NAV.mainComp) main.push(i);
  const node = (i) => new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]), stop = []; let ok = 0, none = 0, tried = 0, jumps = 0, ms = 0;
  for (let k = 0; k < paths; k++) {
    const a = node(main[Math.floor(Math.random() * main.length)]), b = node(main[Math.floor(Math.random() * main.length)]); if (a.distanceTo(b) > 80 || !efcNavRuntimeClear(a.x, a.y, a.z) || !efcNavRuntimeClear(b.x, b.y, b.z)) continue;
    const s = performance.now(), way = findPath(a, b); ms += performance.now() - s; tried++; if (!way) { none++; continue; }
    p.copy(a); let good = true; const f = { pos: p, path: way, pathI: 1 };
    // the engine's own way of following it (pathDir), straight at each point
    let best = 1e9, held = 0, at = 1;
    for (let i = 0; i < 1500; i++) { const pd = pathDir(f); if (!pd) break; const q = way[f.pathI]; if (q.jump || q.drop) { jumps++; p.set(q.x, q.y, q.z); f.pathI++; best = 1e9; held = 0; at = f.pathI; continue; }
      if (f.pathI !== at) { at = f.pathI; best = 1e9; held = 0; } const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < best - 0.02) { best = d; held = 0; } else if (++held > 15) { good = false; stop.push([+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1), +q.x.toFixed(1), +q.y.toFixed(2), +q.z.toFixed(1)]); break; } step(q.x, q.z, 4); }
    if (good) ok++;
  }
  let small = 0; for (let i = 0; i < N; i++) if (NAV.comp[i] !== NAV.mainComp) small++;
  return { map, build: Math.round(build), nodes: N, off: small, links, bad, tried, ok, none, jumps, stop, ms: +(ms / tried).toFixed(2) };
}
for (const map of maps) {
  const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 320, h: 180, init: process.env.OLD ? 'window.EFC_NAV_OLD = true' : '' });
  try { const r = await page.evaluate(check, [map, paths, !!process.env.RAID]); res.push(r);
    const spots = (L) => { const m = {}; for (const q of L) { const k = q.slice(0, 3).map((v) => Math.round(v / 2) * 2).join(); (m[k] = m[k] || []).push(q); } return Object.entries(m).sort((a, b) => b[1].length - a[1].length); };
    console.log(`${map}: ${r.nodes} places (${r.off} cut off), built in ${r.build} ms | links ${r.links}, held on ${r.bad.length} | paths ${r.tried}, walked to the end ${r.ok}, held ${r.stop.length}, no way ${r.none}, ${r.ms} ms each`);
    if (process.env.AT) { for (const [k, L] of spots(r.bad).slice(0, 10)) console.log('   link', L.length, JSON.stringify(L[0])); for (const [k, L] of spots(r.stop).slice(0, 10)) console.log('   path', L.length, JSON.stringify(L[0])); }
    if (errors.length) console.log(errors.slice(0, 2)); } catch (e) { console.log(map, 'CRASH', e.message.split('\n').slice(0, 4).join(' | ')); process.exitCode = 1; }
  await browser.close();
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(res));
