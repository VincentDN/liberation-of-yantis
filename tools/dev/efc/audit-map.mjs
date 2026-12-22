// Playability audit of a map, headless, no frames drawn: walks the player's own collision (step, jump, fall) over the whole map from the raid
// inserts and compares what stops or carries the player with what is drawn. Reports: traps (places a player can get into and not out of),
// exits, containers and posts out of reach, floors drawn above or below the feet, drawn walls a player walks through, containers inside walls.
// node tools/dev/efc/audit-map.mjs <map id> [json out]        INIT='window.X = true' runs first (a map's old look, to compare).
// A finding is a place to look at, not a verdict: foliage and cloth are left out.
import { writeFileSync } from 'node:fs';
import { openGame } from './harness.mjs';
const id = process.argv[2] || 'claudov';
const { browser, page, errors } = await openGame({ settings: { map: id }, noMap: true, init: process.env.INIT });
const r = await page.evaluate(async (id) => {
  THREE.BufferAttribute.prototype.onUpload = function () { return this; }; // keep the drawn triangles readable (the game frees them after the upload)
  await mapEnsure(id);
  const md = efcCall('map:data'), out = { map: MAPL.id, name: mapName(MAPL.id) };
  /* 1. player flood: 0.5 m cells, several floors per cell */
  const S = 0.5, W = Math.ceil((MAP.x1 - MAP.x0) / S), H = Math.ceil((MAP.z1 - MAP.z0) / S), cells = new Map(), N = [];
  const X = (i) => MAP.x0 + (i + 0.5) * S, Z = (j) => MAP.z0 + (j + 0.5) * S;
  const node = (i, j, y) => {
    const k = j * W + i, a = cells.get(k) || []; for (const n of a) if (Math.abs(N[n].y - y) < 0.12) return n;
    N.push({ i, j, x: X(i), z: Z(j), y, out: [] }); a.push(N.length - 1); cells.set(k, a); return N.length - 1;
  };
  const R = 0.36, p = new V3();
  const underRamp = (x, z, y) => RAMPS.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && rampHeight(r, x, z) > y + STEP); // walls of a stair push from outside only
  const fits = (x, z, y, h) => { if (underRamp(x, z, y)) return false; p.set(x, y, z); collideCircle(p, R, h); return Math.hypot(p.x - x, p.z - z) < 0.02; };
  const land = (x, z, y) => groundHeight(x, z, y, 0.3);
  const start = [], q = [];
  const seed = (x, z, y) => { // nearest free cell to a point
    let best = -1, bd = 9; const i0 = Math.floor((x - MAP.x0) / S), j0 = Math.floor((z - MAP.z0) / S);
    for (let i = i0 - 3; i <= i0 + 3; i++) for (let j = j0 - 3; j <= j0 + 3; j++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const g = land(X(i), Z(j), y + 0.2); if (Math.abs(g - y) > 0.6 || !fits(X(i), Z(j), g, 1.2)) continue;
      const d = Math.hypot(X(i) - x, Z(j) - z); if (d < bd) { bd = d; best = node(i, j, g); }
    } return best;
  };
  for (const s of md.inserts) { const n = seed(s.x, s.z, s.y ?? gy0(s.x, s.z)); if (n < 0) (out.badInserts ||= []).push([s.x, s.z]); else { start.push(n); q.push(n); } }
  const seen = new Set(q);
  while (q.length && N.length < 400000) {
    const a = q.pop(), A = N[a];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const i = A.i + di, j = A.j + dj; if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const x = X(i), z = Z(j), mx = (x + A.x) / 2, mz = (z + A.z) / 2;
      let n = -1;
      for (const up of [0, 0.5, 0.95]) { // walk, small jump, full jump (apex 1.04 m, the step still counts in the air)
        const y = A.y + up;
        if (up && (!fits(A.x, A.z, y, 1.2))) break;
        if (!fits(mx, mz, y, 1.2) || !fits(x, z, y, 1.2)) continue;
        const g = land(x, z, y); if (g < A.y - 14) continue;
        n = node(i, j, g); break;
      }
      if (n < 0 || n === a) continue;
      A.out.push(n); if (!seen.has(n)) { seen.add(n); q.push(n); }
    }
  }
  out.cells = N.length;
  // back from the exits: a cell that cannot reach any exit is a trap
  const xs = md.extracts.map((e) => { let b = []; N.forEach((n, k) => { if (Math.hypot(n.x - e.x, n.z - e.z) < (e.r || 3) - 0.3 && Math.abs(n.y - (e.y ?? gy0(e.x, e.z))) < 1.5) b.push(k); }); return b; });
  out.exits = md.extracts.map((e, i) => [e.name, xs[i].length]);
  const inn = N.map(() => []); N.forEach((n, k) => n.out.forEach((m) => inn[m].push(k)));
  const okSet = new Set(xs.flat()), q2 = [...okSet]; while (q2.length) for (const m of inn[q2.pop()]) if (!okSet.has(m)) { okSet.add(m); q2.push(m); }
  const cluster = (list, r = 1.5) => { const cl = []; for (const it of list) { let c = cl.find((c) => c.n < 400 && c.pts.some((p) => Math.hypot(p.x - it.x, p.z - it.z) < r && Math.abs(p.y - it.y) < 1.5)); if (!c) cl.push(c = { n: 0, pts: [] }); c.n++; c.pts.push(it); } return cl.sort((a, b) => b.n - a.n).map((c) => ({ n: c.n, at: [c.pts[0].x, +c.pts[0].y.toFixed(2), c.pts[0].z], what: [...new Set(c.pts.map((p) => p.w).filter(Boolean))].slice(0, 3), box: [Math.min(...c.pts.map((p) => p.x)), Math.max(...c.pts.map((p) => p.x)), Math.min(...c.pts.map((p) => p.z)), Math.max(...c.pts.map((p) => p.z))] })); };
  out.traps = cluster(N.filter((n, k) => !okSet.has(k)));
  /* 2. containers and posts */
  const eyeH = 1.5, reachR = EFC.cfg.interactR; out.containers = [];
  md.containers.forEach((c, i) => {
    const y = groundHeight(c.x, c.z, (c.y ?? gy0(c.x, c.z)) + 0.3), near = N.filter((n, k) => okSet.has(k) && Math.hypot(n.x - c.x, n.y - y, n.z - c.z) < reachR - 0.2);
    const see = near.filter((n) => { const h = rayWorld(n.x, n.y + eyeH, n.z, ...(() => { const d = [c.x - n.x, y + 0.4 - n.y - eyeH, c.z - n.z], l = Math.hypot(...d); return [...d.map((v) => v / l), l, 2]; })()); return !h || h.t > Math.hypot(c.x - n.x, y + 0.4 - n.y - eyeH, c.z - n.z) - 0.45; });
    const inside = COL.filter((b) => !b.ray && c.x > b.x0 + 0.05 && c.x < b.x1 - 0.05 && c.z > b.z0 + 0.05 && c.z < b.z1 - 0.05 && b.y0 < y + 0.3 && b.y1 > y + 0.1).length;
    if (!near.length || !see.length || inside) out.containers.push([i, c.kind, c.x, +y.toFixed(2), c.z, { near: near.length, see: see.length, inside }]);
  });
  out.guards = md.guards.map((g, i) => { const n = N.filter((n, k) => okSet.has(k) && Math.hypot(n.x - g.x, n.z - g.z) < g.r).length; return n < 40 ? [i, g.x, g.z, n] : null; }).filter(Boolean);
  /* 3. what is drawn: every solid triangle, in 1 m columns */
  scene.updateMatrixWorld(true);
  const T = [], names = [], G = new Map(), m4 = new THREE.Matrix4(), v = [new V3(), new V3(), new V3()]; let lost = 0;
  const soft = /leaf|leaves|grass|herb|plant|flower|fleur|foli|water|eau|glass|verre|vitre|smoke|cloth|toile|tissu|flag|decal|curtain|rideau|net|vine|lierre|ivy|gazon|hedge|haie|feuill|palm|bush|wire|cable|petal|glow|light|lamp|far|sky/i;
  const addMesh = (o, mat) => {
    const g = o.geometry, P = g.attributes.position; if (!P || !P.array || !P.array.length) { lost++; return; }
    const I = g.index, nT = (I ? I.count : P.count) / 3, nm = names.push(o.name || o.material.name || '?') - 1;
    for (let t = 0; t < nT; t++) {
      for (let k = 0; k < 3; k++) { const ix = I ? I.getX(t * 3 + k) : t * 3 + k; v[k].fromBufferAttribute(P, ix).applyMatrix4(mat); }
      const x0 = Math.min(v[0].x, v[1].x, v[2].x), x1 = Math.max(v[0].x, v[1].x, v[2].x), z0 = Math.min(v[0].z, v[1].z, v[2].z), z1 = Math.max(v[0].z, v[1].z, v[2].z);
      if (x1 < MAP.x0 || x0 > MAP.x1 || z1 < MAP.z0 || z0 > MAP.z1) continue;
      const id = T.length / 10; T.push(v[0].x, v[0].y, v[0].z, v[1].x, v[1].y, v[1].z, v[2].x, v[2].y, v[2].z, nm);
      for (let a = Math.max(Math.floor(x0), MAP.x0); a <= Math.min(x1, MAP.x1); a++) for (let b = Math.max(Math.floor(z0), MAP.z0); b <= Math.min(z1, MAP.z1); b++) { const k = a * 4096 + b; let L = G.get(k); if (!L) G.set(k, L = []); L.push(id); }
    }
  };
  MAPL.root.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry || soft.test(o.name + ' ' + (o.material.name || '')) || (o.material.transparent && o.material.opacity < 0.9)) return;
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); addMesh(o, m4.clone().premultiply(o.matrixWorld)); } } else addMesh(o, o.matrixWorld);
  });
  out.tris = T.length / 10; out.lostMeshes = lost;
  const ray = (ox, oy, oz, dx, dy, dz, max) => { // short segment: cells of both ends
    let best = max, nm = -1; const ks = new Set([Math.floor(ox) * 4096 + Math.floor(oz), Math.floor(ox + dx * max) * 4096 + Math.floor(oz + dz * max)]);
    for (const k of ks) for (const t of G.get(k) || []) {
      const o = t * 10, ax = T[o], ay = T[o + 1], az = T[o + 2], e1x = T[o + 3] - ax, e1y = T[o + 4] - ay, e1z = T[o + 5] - az, e2x = T[o + 6] - ax, e2y = T[o + 7] - ay, e2z = T[o + 8] - az;
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
      const tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue;
      const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > 1e-4 && d < best) { best = d; nm = T[o + 9]; }
    } return nm < 0 ? null : [best, names[nm]];
  };
  const float = [], sunk = [], through = [], nofloor = [];
  N.forEach((n, k) => {
    if (!okSet.has(k)) return;
    const h = ray(n.x, n.y + 1.1, n.z, 0, -1, 0, 6);
    if (!h) nofloor.push({ ...n, w: '' }); else { const d = 1.1 - h[0]; if (d < -0.3) float.push({ ...n, w: h[1] + ' ' + d.toFixed(2) }); else if (d > 0.35) sunk.push({ ...n, w: h[1] + ' ' + d.toFixed(2) }); }
    for (const m of n.out) { const B = N[m]; if (m < k || Math.abs(B.y - n.y) > 0.3) continue; const d = [B.x - n.x, 0, B.z - n.z], l = Math.hypot(...d);
      for (const hh of [1.0, 1.45]) { const t = ray(n.x, n.y + hh, n.z, d[0] / l, 0, d[2] / l, l); if (t) { through.push({ ...n, w: t[1] + ' h' + hh }); break; } } }
  });
  out.raw = Object.fromEntries(Object.entries({ nofloor, float, sunk, through }).map(([k, l]) => [k, l.map((n) => [n.x, +n.y.toFixed(2), n.z, n.w])]));
  Object.assign(out, { nofloor: cluster(nofloor), float: cluster(float), sunk: cluster(sunk), through: cluster(through) });
  /* the Marksman's perches (82-efc-marksman.js): what is drawn under his boots; + = he stands inside something, - = in mid-air */
  out.perches = efcMkRoofs().flatMap((f) => f.perches).map((p) => { const h = ray(p.x, p.y + 2.6, p.z, 0, -1, 0, 14); return [p.x, +p.y.toFixed(2), p.z, h ? +(2.6 - h[0]).toFixed(2) : 'nothing drawn', h ? h[1] : '']; });
  out.badPerches = out.perches.filter((p) => !(Math.abs(p[3]) < 0.3));
  /* 4. invisible walls: a cell the player cannot enter although nothing is drawn there */
  const ghost = []; for (const c of COL) {
    if (c.ray || c.inv) continue; const w = c.x1 - c.x0, d = c.z1 - c.z0, h = Math.min(c.y1, c.y0 + 2.2) - c.y0; if (h < 0.6 || w < 0.25 || d < 0.25) continue;
    let hit = false; for (let ty = 0.25; ty < 1 && !hit; ty += 0.25) for (const [ox, oz, dx, dz, l] of [[c.x0 - 0.15, (c.z0 + c.z1) / 2, 1, 0, Math.min(w + 0.3, 1.8)], [c.x1 + 0.15, (c.z0 + c.z1) / 2, -1, 0, Math.min(w + 0.3, 1.8)], [(c.x0 + c.x1) / 2, c.z0 - 0.15, 0, 1, Math.min(d + 0.3, 1.8)], [(c.x0 + c.x1) / 2, c.z1 + 0.15, 0, -1, Math.min(d + 0.3, 1.8)]]) if (ray(ox, c.y0 + h * ty, oz, dx, 0, dz, l)) { hit = true; break; }
    if (!hit) ghost.push([+c.x0.toFixed(2), +c.x1.toFixed(2), +c.y0.toFixed(2), +c.y1.toFixed(2), +c.z0.toFixed(2), +c.z1.toFixed(2), c.m, c.noRay ? 'noRay' : '']);
  }
  out.ghost = ghost;
  /* thin walls (the ends of an open container, F7): both long faces sampled along the wall, half or more of it not drawn */
  const thin = []; for (const c of COL) {
    if (c.ray || c.inv || c.noRay) continue; const w = c.x1 - c.x0, d = c.z1 - c.z0, h = Math.min(c.y1, c.y0 + 2.2) - c.y0, L = Math.max(w, d), t = Math.min(w, d); if (h < 1 || t >= 0.25 || L < 0.8) continue;
    if (c.x1 < MAP.x0 || c.x0 > MAP.x1 || c.z1 < MAP.z0 || c.z0 > MAP.z1) continue;
    let bare = 0, n = 0; const ax = w >= d;
    for (let k = 0.5; k < Math.ceil(L / 0.4); k++) for (const ty of [0.35, 0.65]) {
      const s = k / Math.ceil(L / 0.4), y = c.y0 + h * ty, r2 = t + 0.5; n++;
      const a = ax ? ray(c.x0 + s * w, y, c.z0 - 0.25, 0, 0, 1, r2) || ray(c.x0 + s * w, y, c.z1 + 0.25, 0, 0, -1, r2) : ray(c.x0 - 0.25, y, c.z0 + s * d, 1, 0, 0, r2) || ray(c.x1 + 0.25, y, c.z0 + s * d, -1, 0, 0, r2);
      if (!a) bare++;
    }
    if (bare * 2 >= n) thin.push([+c.x0.toFixed(2), +c.x1.toFixed(2), +c.y0.toFixed(2), +c.y1.toFixed(2), +c.z0.toFixed(2), +c.z1.toFixed(2), c.m, bare + '/' + n]);
  }
  out.thin = thin;
  return out;
}, id);
await browser.close();
for (const k of ['nofloor', 'float', 'sunk', 'through', 'traps']) r[k + 'Total'] = r[k].reduce((s, c) => s + c.n, 0), r[k] = r[k].slice(0, 30);
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(r));
console.log(r.map, r.name, 'perches', r.perches.length, 'cells', r.cells, 'tris', r.tris, 'released meshes', r.lostMeshes);
for (const k of ['badInserts', 'exits', 'containers', 'guards', 'traps', 'nofloor', 'float', 'sunk', 'through', 'badPerches', 'ghost', 'thin']) { const L = r[k] || []; console.log(`-- ${k} ${r[k + 'Total'] ?? L.length}`); for (const e of L.slice(0, 22)) console.log('  ', JSON.stringify(e)); }
if (errors.length) console.log(errors);
