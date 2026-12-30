// Does everybody see and shoot past the same things the player sees? Looks from every guard post and from places all over a map (eye height) to
// men standing or crouching elsewhere: the game's own ray (collision boxes) against what is drawn (every triangle of the map, one-sided faces only
// from their front). Physical props and waving flags are left out (their shape answers for them), leaves are judged by loya-leaf-truth.mjs; cloth and dark panes stop looks only (94k), which counts as right. Two kinds of fault:
//   through: the man is wholly hidden behind something drawn, and the game's look and shots pass   (a wall without substance)
//   air:     the man is in plain view, and the game's look and shots are stopped                   (a wall nobody sees)
// node tools/dev/loya/sight-truth.mjs <map> [json out]     N=looks (30000)  SEED=1  TOP=25 places printed   JS='code' run after the map is built
import { writeFileSync } from 'node:fs';
import { openGame } from '../efc/harness.mjs';
const id = process.argv[2] || 'claudov', N = +(process.env.N || 30000), TOP = +(process.env.TOP || 25);
export async function sightTruth(page, id, N, seed = 1, js = '') {
  return page.evaluate(async ([id, N, seed, js]) => {
    THREE.BufferAttribute.prototype.onUpload = function () { return this; }; freeArray = () => {}; // keep the drawn triangles readable
    window.requestAnimationFrame = () => 0; await mapEnsure(id); LOCK.fallback = true; startMatch({}); for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    if (js) await (0, eval)(js);
    /* 1. what is drawn */
    const pos = [], info = [], names = [], m4 = new THREE.Matrix4(), v = new V3(); scene.updateMatrixWorld(true);
    const leaf = /leaf|cyfol|foliage|foli|herb|grass|gazon|flower|fleur|vine|ivy|lierre|hedge|palm|fern/i, soft = /map depth|water|eau|pond|glassT|carglass|smoke|decal|flame|warm|glow|net$|wire|cable/i;
    const add = (o, mat) => {
      const g = o.geometry, P = g.attributes.position; if (!P || !P.array || !P.array.length) return;
      const M = Array.isArray(o.material) ? o.material[0] : o.material, nm = o.name || M.name || '?', cut = leaf.test(nm) || M.alphaTest > 0, I = g.index, r = g.drawRange, n = Math.min(I ? I.count : P.count, r.start + r.count), k = names.push(nm) - 1;
      const side = M.side === 2 ? 0 : (M.side === 1 ? -1 : 1) * (mat.determinant() < 0 ? -1 : 1);
      for (let t = r.start; t + 2 < n; t += 3) { for (let q = 0; q < 3; q++) { v.fromBufferAttribute(P, I ? I.getX(t + q) : t + q).applyMatrix4(mat); pos.push(v.x, v.y, v.z); } info.push(k, side, cut ? 1 : 0); }
    };
    const walk = (root) => root.traverseVisible((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || /^prop:|^joined shadow/.test(o.name) || TOILES.some((S) => S.mesh === o && S.T.flap) || soft.test(o.name)) return; const M = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!M || M.colorWrite === false || M.visible === false || (M.transparent && M.opacity < 0.95)) return;
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); add(o, m4.clone().premultiply(o.matrixWorld)); } else add(o, o.matrixWorld);
    });
    walk(MAPL.root); for (const c of scene.children) if (/^(efc-container|gunship wreck|radio set|post music)/.test(c.name)) walk(c);
    /* 2. a tree of boxes over the triangles */
    const nT = info.length / 3, T = Float32Array.from(pos), ord = new Uint32Array(nT).map((_, i) => i), cen = new Float32Array(nT * 3); for (let i = 0; i < nT * 3; i++) cen[i] = (T[((i / 3) | 0) * 9 + (i % 3)] + T[((i / 3) | 0) * 9 + 3 + (i % 3)] + T[((i / 3) | 0) * 9 + 6 + (i % 3)]) / 3;
    const nodes = []; // [6 bounds, left or -1, start, count]
    const build = (s, e) => {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = s; i < e; i++) { const t = ord[i]; for (let k = 0; k < 9; k++) { const x = T[t * 9 + k], a = k % 3; if (x < b[a]) b[a] = x; if (x > b[a + 3]) b[a + 3] = x; } for (let a = 0; a < 3; a++) { const x = cen[t * 3 + a]; if (x < c[a]) c[a] = x; if (x > c[a + 3]) c[a + 3] = x; } }
      const me = nodes.length; nodes.push([...b, -1, s, e]); if (e - s <= 6) return me;
      let ax = 0; for (let a = 1; a < 3; a++) if (c[a + 3] - c[a] > c[ax + 3] - c[ax]) ax = a; const mid = (c[ax] + c[ax + 3]) / 2;
      let i = s, j = e - 1; while (i <= j) { if (cen[ord[i] * 3 + ax] < mid) i++; else { const q = ord[i]; ord[i] = ord[j]; ord[j--] = q; } } if (i === s || i === e) { if (e - s < 200) return me; i = (s + e) >> 1; }
      build(s, i); nodes[me][6] = build(i, e); return me;
    };
    build(0, nT); const nN = nodes.length, B = new Float32Array(nN * 6), L = new Int32Array(nN * 3); nodes.forEach((n, i) => { for (let k = 0; k < 6; k++) B[i * 6 + k] = n[k]; L[i * 3] = n[6]; L[i * 3 + 1] = n[7]; L[i * 3 + 2] = n[8]; }); nodes.length = 0;
    const st = new Int32Array(200); let hitT = -1, hitL = 0;
    const ray = (ox, oy, oz, dx, dy, dz, max, leaves) => { // first drawn face met
      const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let best = max, sp = 0; hitT = -1; st[sp++] = 0;
      while (sp) {
        const n = st[--sp], b = n * 6; let a0 = (B[b] - ox) * ix, a1 = (B[b + 3] - ox) * ix, lo = Math.min(a0, a1), hi = Math.max(a0, a1); a0 = (B[b + 1] - oy) * iy; a1 = (B[b + 4] - oy) * iy; lo = Math.max(lo, Math.min(a0, a1)); hi = Math.min(hi, Math.max(a0, a1)); a0 = (B[b + 2] - oz) * iz; a1 = (B[b + 5] - oz) * iz; lo = Math.max(lo, Math.min(a0, a1)); hi = Math.min(hi, Math.max(a0, a1));
        if (hi < Math.max(lo, 0) || lo > best) continue; if (L[n * 3] >= 0) { st[sp++] = L[n * 3]; st[sp++] = n + 1; continue; }
        for (let i = L[n * 3 + 1]; i < L[n * 3 + 2]; i++) {
          const t = ord[i], o = t * 9; if (info[t * 3 + 2] && !leaves) continue; const e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-10 || info[t * 3 + 1] * det < 0) continue;
          const tx = ox - T[o], ty = oy - T[o + 1], tz = oz - T[o + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue;
          const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > 1e-3 && d < best) { best = d; hitT = t; }
        }
      } return hitT < 0 ? max : best;
    };
    /* 3. the looks */
    const R = rngOf(seed), g = []; for (let i = 0; i < NAV.nx.length; i++) if (NAV.comp[i] === NAV.mainComp) g.push([NAV.nx[i], NAV.ny[i], NAV.nz[i]]);
    const md = efcCall('map:data') || {}, posts = [...(md.guards || []), ...(md.inserts || []), ...(md.extracts || [])].map((p) => [p.x, groundHeight(p.x, p.z, (p.y ?? gy0(p.x, p.z)) + 0.3), p.z]).concat(efcMkRoofs().flatMap((f) => f.perches).map((p) => [p.x, p.y, p.z]));
    const gone = (x, y, z) => queryBoxes(x, z, x, z).some((c) => !c.noRay && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1);
    const off = [[0, 0], [-0.2, 0.25], [0.2, 0.25], [-0.2, -0.3], [0.2, -0.3]], F = { through: new Map(), air: new Map() }, out = { looks: 0, clear: 0, through: 0, air: 0, tris: nT }; let tries = 0;
    const note = (kind, key, at, w) => { let c = F[kind].get(key); if (!c) { const n = [...F[kind].values()].find((q) => q.what === w && hyp3(q.at[0] - at[0], q.at[1] - at[1], q.at[2] - at[2]) < 2); if (n) c = n; else F[kind].set(key, c = { n: 0, what: w, at, look: null }); } c.n++; return c; };
    while (out.looks < N && tries++ < N * 60) {
      const p = posts.length && tries % 3 === 0 ? R.pick(posts) : R.pick(g), q = R.pick(g), d = hyp(p[0] - q[0], p[2] - q[2]); if (d < 4 || d > 75) continue;
      const low = R() < 0.4, ox = p[0], oy = p[1] + (R() < 0.3 ? 1.1 : 1.62), oz = p[2], cy = q[1] + (low ? 0.75 : 1.2), sx = (q[2] - p[2]) / d, sz = -(q[0] - p[0]) / d;
      if (gone(ox, oy, oz) || gone(q[0], cy, q[2])) continue; out.looks++;
      let col = 0, vis = 0, solid = 0, w0 = null, t0 = 0, box = null, D = 0, u = null;
      for (let k = 0; k < 5; k++) {
        let dx = q[0] + sx * off[k][0] - ox, dy = cy + off[k][1] - oy, dz = q[2] + sz * off[k][0] - oz; const l = hyp3(dx, dy, dz); dx /= l; dy /= l; dz /= l;
        const h = rayWorld(ox, oy, oz, dx, dy, dz, l, 2), hc = h && h.t < l - 0.05 ? h.t : 0; if (hc) col++; if (!k) { D = l; u = [dx, dy, dz]; if (hc) box = hc; }
        if (k && col && col <= k) break; // some pass, some don't: an edge
        const s = ray(ox, oy, oz, dx, dy, dz, l - 0.05, !!hc); if (hitT >= 0) solid++; if (!k && hitT >= 0) { w0 = names[info[hitT * 3]]; t0 = s; } if (hc ? hitT >= 0 : hitT < 0) break; vis++;
      }
      if (vis < 5) { if (!col && vis === 0) out.clear++; continue; }
      const t = col ? box : t0, at = [ox + u[0] * t, oy + u[1] * t, oz + u[2] * t].map((x) => +x.toFixed(2)), look = [ox, oy, oz, q[0], cy, q[2]].map((x) => +x.toFixed(2));
      if (!col) { if (smokeBlocks(new V3(ox, oy, oz), new V3(q[0], cy, q[2]))) { out.veiled = (out.veiled || 0) + 1; continue; } out.through++; note('through', at.map((x) => Math.round(x / 2)).join() + w0, at, w0).look ||= look; continue; }
      out.air++; const e = 0.02, bx = queryBoxes(at[0] - e, at[2] - e, at[0] + e, at[2] + e).find((c) => !c.noRay && at[0] > c.x0 - e && at[0] < c.x1 + e && at[1] > c.y0 - e && at[1] < c.y1 + e && at[2] > c.z0 - e && at[2] < c.z1 + e);
      const key = bx ? [bx.x0, bx.x1, bx.y0, bx.y1, bx.z0, bx.z1].map((x) => +x.toFixed(2)).join(' ') + ' ' + bx.m + (bx.ray ? ' ray' : '') : 'ground'; note('air', key, at, key).look ||= look;
    }
    for (const k of ['through', 'air']) out[k + 'Places'] = [...F[k].values()].sort((a, b) => b.n - a.n);
    return out;
  }, [id, N, seed, js]);
}
if (process.argv[1].endsWith('sight-truth.mjs')) {
  const { browser, page, errors } = await openGame({ settings: { map: id }, noMap: true }), t0 = Date.now();
  const r = await sightTruth(page, id, N, +(process.env.SEED || 1), process.env.JS); await browser.close();
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(r));
  console.log(`${id}: ${r.looks} looks, through ${r.through} (${(r.through / r.looks * 1000).toFixed(2)} in 1000, ${r.throughPlaces.length} places), air ${r.air} (${(r.air / r.looks * 1000).toFixed(2)} in 1000, ${r.airPlaces.length} places), veiled ${r.veiled || 0}, ${r.tris} triangles, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  for (const k of ['through', 'air']) for (const p of r[k + 'Places'].slice(0, TOP)) console.log(`  ${k} ${p.n} x ${p.what} at ${p.at} look ${p.look}`);
  if (errors.length) console.log(errors.slice(0, 3));
}
