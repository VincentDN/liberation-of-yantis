// Where the enemy sees you from on the way from each start to the target post of a raid map, and whether a covered way in exists (W126).
// Usage: python3 build.py; node tools/dev/loya/ways-in.mjs <map id,...> <out dir> [raids.jsonl of play-odds.mjs]
// Every enemy post is taken as men standing on its own ground (up to 24 spots, eyes at 1.6 m) and every perch of the roof marksman. For each start: who can see it
// (and the 3 m around it), the shortest way to the target, the most covered way, and how many metres of each are seen by somebody. Writes <map>.json and a picture
// <map>.png: dark = walls, red = ground the enemy sees (stronger: more of him), white = shortest way, green = covered way; with raids: orange = first hit, black cross = death.
import fs from 'node:fs';
import { openGame } from '../efc/harness.mjs';
const [ids, dir, raidsFile] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const raids = raidsFile ? fs.readFileSync(raidsFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
await Promise.all(ids.split(',').map(async (id) => {
  const { browser, page } = await openGame({ settings: { map: id, mode: 'raid' }, w: 320, h: 180 });
  const r = await page.evaluate(([raids]) => {
    const md = efcCall('map:data'), G = md.guards, N = NAV.count, main = (i) => NAV.comp[i] === NAV.mainComp, target = Math.max(0, G.findIndex((g) => g.elite)), rng = efcRng(7);
    const eyes = G.map((g) => { let L = []; for (let i = 0; i < N; i++) if (main(i) && hyp(NAV.nx[i] - g.x, NAV.nz[i] - g.z) < g.r - 0.5 && NAV.ny[i] < gy0(NAV.nx[i], NAV.nz[i]) + 0.6) L.push(i); while (L.length > 24) L.splice(Math.floor(rng() * L.length), 1); return L.map((i) => new V3(NAV.nx[i], NAV.ny[i] + 1.6, NAV.nz[i])); });
    const perch = efcMkRoofs().flatMap((q) => q.perches.map((p) => new V3(p.x, p.y + 1.6, p.z)));
    const body = (i) => new V3(NAV.nx[i], NAV.ny[i] + 1.3, NAV.nz[i]), share = (p, k) => eyes[k].filter((o) => lineClear(o, p)).length / Math.max(1, eyes[k].length);
    const see = new Float32Array(N), marks = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (main(i)) { const p = body(i); for (let k = 0; k < G.length; k++) see[i] += share(p, k); if (perch.some((o) => o.distanceTo(p) < EFC.cfg.mkRange && lineClear(o, p))) marks[i] = 1; }
    const way = (from, to, w) => { // Dijkstra: length, times 1 + w x how much of the enemy sees it
      const D = new Float64Array(N).fill(Infinity), back = new Int32Array(N).fill(-1), H = [[0, from]]; D[from] = 0;
      const up = (e) => { H.push(e); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; };
      H.length = 0; up([0, from]);
      while (H.length) { const [d, i] = pop(); if (i === to) break; if (d > D[i]) continue; for (let j = NAV.adjStart[i]; j < NAV.adjStart[i + 1]; j++) { const m = NAV.adj[j]; const l = hyp(NAV.nx[m] - NAV.nx[i], NAV.nz[m] - NAV.nz[i]), c = d + l * (1 + w * Math.min(1, see[m] + marks[m] * 0.25)) + Math.max(0, NAV.adjCost[j] - l); if (c < D[m]) { D[m] = c; back[m] = i; up([c, m]); } } }
      const L = []; for (let i = to; i >= 0; i = back[i]) L.unshift(i); if (L[0] !== from) return null;
      let len = 0, open = 0, first = null, far = 0; for (let k = 1; k < L.length; k++) { const l = hyp(NAV.nx[L[k]] - NAV.nx[L[k - 1]], NAV.nz[L[k]] - NAV.nz[L[k - 1]]), g = G[target], dT = hyp(NAV.nx[L[k]] - g.x, NAV.nz[L[k]] - g.z); len += l; if (dT > g.r + 3 && see[L[k]] > 0) { open += l; if (!first) { first = Math.round(len); far = Math.round(dT); } } }
      return { len: Math.round(len), seen: Math.round(open), firstAt: first, firstFromPost: far, line: L.map((i) => [+NAV.nx[i].toFixed(1), +NAV.nz[i].toFixed(1)]) };
    };
    const g = G[target], to = navNode(g.x, gy0(g.x, g.z), g.z), starts = md.inserts.map((p, i) => {
      const near = []; for (let n = 0; n < N; n++) if (main(n) && hyp(NAV.nx[n] - p.x, NAV.nz[n] - p.z) <= 3 && Math.abs(NAV.ny[n] - gy0(p.x, p.z)) < 0.6) near.push(n);
      const at = navNode(p.x, gy0(p.x, p.z), p.z), who = (n) => G.map((_, k) => Math.round(100 * share(body(n), k)));
      return { i, x: p.x, z: p.z, toTarget: Math.round(hyp(p.x - g.x, p.z - g.z)), nearestPost: Math.round(Math.min(...G.map((q) => hyp(q.x - p.x, q.z - p.z)))), seenBy: who(at), marksman: !!marks[at], within3m: `${near.filter((n) => see[n] > 0).length} of ${near.length}`, short: way(at, to, 0), covered: way(at, to, 15) };
    });
    // the picture
    const S = 9, W = MAP.x1 - MAP.x0, H = MAP.z1 - MAP.z0, c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const x = c.getContext('2d'), X = (v) => (v - MAP.x0) * S, Z = (v) => (v - MAP.z0) * S; x.fillStyle = '#262a2e'; x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < N; i++) if (main(i) && NAV.ny[i] < gy0(NAV.nx[i], NAV.nz[i]) + 1.2) { const s = Math.min(1, see[i] / 1.2); x.fillStyle = s ? `rgb(${Math.round(120 + 125 * s)},${Math.round(112 - 60 * s)},${Math.round(104 - 60 * s)})` : marks[i] ? '#6b6480' : '#5b6266'; x.fillRect(X(NAV.nx[i]) - S / 2, Z(NAV.nz[i]) - S / 2, S + 1, S + 1); }
    const poly = (L, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); L.forEach(([a, b], k) => (k ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b)))); x.stroke(); }, txt = (t, a, b, col = '#fff') => { x.font = 'bold 15px sans-serif'; x.fillStyle = '#000'; x.fillText(t, X(a) + 1, Z(b) + 1); x.fillStyle = col; x.fillText(t, X(a), Z(b)); };
    G.forEach((q, k) => { x.strokeStyle = k === target ? '#ffd23c' : '#e9e9e9'; x.lineWidth = 2; x.beginPath(); x.arc(X(q.x), Z(q.z), q.r * S, 0, 7); x.stroke(); txt((k === target ? 'target ' : 'post ') + k, q.x - 3, q.z); });
    for (const s of starts) { if (s.short) poly(s.short.line, '#fff', 2.5); if (s.covered) poly(s.covered.line, '#4dff8a', 3); x.fillStyle = '#39a7ff'; x.beginPath(); x.arc(X(s.x), Z(s.z), 8, 0, 7); x.fill(); txt('start ' + s.i, s.x + 1, s.z - 1, '#9fd6ff'); }
    for (const e of md.extracts) txt('exit', e.x, e.z, '#bbb');
    for (const r of raids) { const at = (t) => r.trail.reduce((b, q) => (Math.abs(q[0] - t) < Math.abs(b[0] - t) ? q : b), r.trail[0]), h = r.hurt0 ?? r.hurt[0]?.t; if (h !== undefined) { const q = at(h); x.fillStyle = '#ff9d2e'; x.beginPath(); x.arc(X(q[1]), Z(q[2]), 6, 0, 7); x.fill(); } if (r.outcome === 'killed') { const q = r.trail.at(-1); x.strokeStyle = '#000'; x.lineWidth = 4; x.beginPath(); x.moveTo(X(q[1]) - 6, Z(q[2]) - 6); x.lineTo(X(q[1]) + 6, Z(q[2]) + 6); x.moveTo(X(q[1]) + 6, Z(q[2]) - 6); x.lineTo(X(q[1]) - 6, Z(q[2]) + 6); x.stroke(); } }
    return { id: MAPL.id, target, perches: perch.length, starts, png: c.toDataURL('image/png') };
  }, [raids.filter((q) => q.map === id && q.trail && q.trail.length)]);
  await browser.close(); fs.writeFileSync(`${dir}/${id}.png`, Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; fs.writeFileSync(`${dir}/${id}.json`, JSON.stringify(r));
  console.log(`${id}: target post ${r.target}, marksman perches ${r.perches}`); for (const s of r.starts) console.log(`  start ${s.i} (${s.x}, ${s.z}) ${s.toTarget} m from the target, nearest post ${s.nearestPost} m; seen by posts ${s.seenBy.join('/')} %, by the marksman ${s.marksman}, within 3 m ${s.within3m}; shortest ${s.short?.len} m, seen ${s.short?.seen} m from ${s.short?.firstAt} m on (${s.short?.firstFromPost} m from the post); covered ${s.covered?.len} m, seen ${s.covered?.seen} m (${s.covered?.firstFromPost} m from the post)`);
}));
