// What a player's eyes meet on a map that is wrong as geometry (U31): looks from many places a man can stand, in all directions, at the drawn triangles.
//   seethrough: a surface seen from behind, so it is not drawn and he looks through it (a wall without an inside, a gable open to the sky);
//   flicker: two surfaces of different material or colour in one plane (closer than 4 mm, facing the same way), so they fight in the picture.
// node tools/dev/efc/map-seams.mjs <map id> [json out]    PTS=300 DIRS=220 INIT='...'      Findings are places to look at, not verdicts.
import { writeFileSync } from 'node:fs';
import { openGame } from './harness.mjs';
const id = process.argv[2] || 'claudov';
const { browser, page, errors } = await openGame({ settings: { map: id }, noMap: true, init: process.env.INIT });
const r = await page.evaluate(async ([id, PTS, DIRS]) => {
  THREE.BufferAttribute.prototype.onUpload = function () { return this; };
  await mapEnsure(id); buildNav(); scene.updateMatrixWorld(true);
  const T = [], MT = [], G = new Map(), m4 = new THREE.Matrix4(), v = [new V3(), new V3(), new V3()], C = 2;
  const soft = /leaf|grass|herb|plant|flower|foli|water|eau|decal|glow|sky|conifer|gazon|hedge|snowmat|pond|depth/i;
  const add = (o, mat, tint) => {
    const g = o.geometry, P = g.attributes.position, K = g.attributes.color; if (!P || !P.array || !P.array.length) return;
    const I = g.index, n = (I ? I.count : P.count) / 3, q = o.material, mi = MT.push({ n: o.name || q.name || '?', side: q.side, off: !!q.polygonOffset, off2: q.polygonOffsetFactor || 0 }) - 1;
    for (let t = 0; t < n; t++) {
      let col = 0; for (let k = 0; k < 3; k++) { const ix = I ? I.getX(t * 3 + k) : t * 3 + k; v[k].fromBufferAttribute(P, ix).applyMatrix4(mat); if (!k && K) col = K.getX(ix) * 100 + K.getY(ix) * 10 + K.getZ(ix); }
      const x0 = Math.min(v[0].x, v[1].x, v[2].x), x1 = Math.max(v[0].x, v[1].x, v[2].x), z0 = Math.min(v[0].z, v[1].z, v[2].z), z1 = Math.max(v[0].z, v[1].z, v[2].z);
      if (x1 < MAP.x0 - 16 || x0 > MAP.x1 + 16 || z1 < MAP.z0 - 16 || z0 > MAP.z1 + 16) continue;
      const k0 = T.length / 11; T.push(v[0].x, v[0].y, v[0].z, v[1].x - v[0].x, v[1].y - v[0].y, v[1].z - v[0].z, v[2].x - v[0].x, v[2].y - v[0].y, v[2].z - v[0].z, mi, col);
      for (let a = Math.floor(Math.max(x0, MAP.x0 - 16) / C); a <= Math.floor(Math.min(x1, MAP.x1 + 16) / C); a++) for (let b = Math.floor(Math.max(z0, MAP.z0 - 16) / C); b <= Math.floor(Math.min(z1, MAP.z1 + 16) / C); b++) { const k = a * 4096 + b; let L = G.get(k); if (!L) G.set(k, L = []); L.push(k0); }
    }
  };
  MAPL.root.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry || soft.test(o.name + ' ' + (o.material.name || '')) || o.material.transparent || o.material.alphaTest > 0) return;
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); add(o, m4.clone().premultiply(o.matrixWorld)); } } else add(o, o.matrixWorld);
  });
  const stamp = new Int32Array(T.length / 11); let run = 0;
  const cast = (ox, oy, oz, dx, dy, dz, max) => { // all hits up to the first drawn face (and 4 mm past it), nearest first: [t, triangle, seen from the front]
    run++; const H = []; let best = max; const L = Math.hypot(dx, dz) || 1e-6; let cx = Math.floor(ox / C), cz = Math.floor(oz / C);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = Math.abs(C / (dx || 1e-9)), tz = Math.abs(C / (dz || 1e-9)); let nx = Math.abs(((cx + (dx > 0)) * C - ox) / (dx || 1e-9)), nz = Math.abs(((cz + (dz > 0)) * C - oz) / (dz || 1e-9)), at = 0;
    while (at < best + 0.01) {
      for (const t of G.get(cx * 4096 + cz) || []) {
        if (stamp[t] === run) continue; stamp[t] = run; const o = t * 11, e1x = T[o + 3], e1y = T[o + 4], e1z = T[o + 5], e2x = T[o + 6], e2y = T[o + 7], e2z = T[o + 8];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
        const ax = ox - T[o], ay = oy - T[o + 1], az = oz - T[o + 2], u = (ax * px + ay * py + az * pz) / det; if (u < 0 || u > 1) continue;
        const qx = ay * e1z - az * e1y, qy = az * e1x - ax * e1z, qz = ax * e1y - ay * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue;
        const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d < 0.05 || d > best + 0.01) continue;
        const m = MT[T[o + 9]], front = m.side === 2 || (m.side === 1 ? det < 0 : det > 0); H.push([d, t, front]); if (front && d < best) best = d;
      }
      if (nx < nz) { at = nx; nx += tx; cx += sx; } else { at = nz; nz += tz; cz += sz; } if (at > max) break;
    }
    return H.filter((h) => h[0] <= best + 0.004).sort((a, b) => a[0] - b[0]);
  };
  const main = []; for (let i = 0; i < NAV.count; i++) if (NAV.comp[i] === NAV.mainComp) main.push(i);
  const rnd = efcRng(7), S = [], F = [], norm = (t) => { const o = t * 11, n = [T[o + 4] * T[o + 8] - T[o + 5] * T[o + 7], T[o + 5] * T[o + 6] - T[o + 3] * T[o + 8], T[o + 3] * T[o + 7] - T[o + 4] * T[o + 6]], l = Math.hypot(...n) || 1; return n.map((q) => q / l); };
  let rays = 0, sky = 0;
  for (let k = 0; k < PTS; k++) {
    const i = main[Math.floor((k + rnd()) / PTS * main.length)], x = NAV.nx[i], y = NAV.ny[i] + 1.62, z = NAV.nz[i];
    for (let j = 0; j < DIRS; j++) {
      const a = rnd() * 6.2832, s = -0.6 + rnd() * 1.4, c = Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, s * s))), d = [Math.sin(a) * c, s, Math.cos(a) * c], l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l;
      const H = cast(x, y, z, ...d, 32); rays++; const f = H.findIndex((h) => h[2]); if (f < 0) sky++;
      const end = f < 0 ? 99 : H[f][0], b = H.find((h) => !h[2] && h[0] < end - 0.25), at = (t) => [x + d[0] * t, y + d[1] * t, z + d[2] * t].map((q) => +q.toFixed(2)), nm = (h) => MT[T[h[1] * 11 + 9]].n;
      if (b) S.push({ p: at(b[0]), from: [x, y, z].map((q) => +q.toFixed(1)), w: nm(b) + ' > ' + (f < 0 ? 'SKY' : nm(H[f])), t: b[0], sky: f < 0 });
      if (f >= 0) for (const h of H.slice(f + 1)) { if (!h[2]) continue; const A = T[H[f][1] * 11 + 9], B = T[h[1] * 11 + 9]; if (MT[A].off2 !== MT[B].off2) continue; if (MT[A].n === MT[B].n && Math.abs(T[H[f][1] * 11 + 10] - T[h[1] * 11 + 10]) < 3) continue; const na = norm(H[f][1]), nb = norm(h[1]); if (Math.abs(na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2]) < 0.999) continue; F.push({ p: at(h[0]), from: [x, y, z].map((q) => +q.toFixed(1)), w: nm(H[f]) + ' = ' + nm(h), gap: +((h[0] - H[f][0]) * Math.abs(na[0] * d[0] + na[1] * d[1] + na[2] * d[2]) * 1000).toFixed(1), t: h[0] }); break; }
    }
  }
  const cl = (L, r) => { const out = []; for (const q of L) { let c = out.find((c) => c.w === q.w && Math.hypot(c.p[0] - q.p[0], c.p[1] - q.p[1], c.p[2] - q.p[2]) < r); if (!c) out.push(c = { ...q, n: 0 }); c.n++; if (q.t < c.t) { c.t = q.t; c.from = q.from; } } return out.sort((a, b) => b.n - a.n).map((c) => ({ ...c, t: +c.t.toFixed(1) })); };
  return { map: id, rays, sky, tris: T.length / 11, seethrough: cl(S, 3), flicker: cl(F, 2), totals: [S.length, F.length] };
}, [id, +(process.env.PTS || 300), +(process.env.DIRS || 220)]);
await browser.close();
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(r));
console.log(r.map, 'rays', r.rays, 'sky', r.sky, 'tris', r.tris, 'seethrough', r.totals[0], 'flicker', r.totals[1]);
for (const k of ['seethrough', 'flicker']) { console.log('-- ' + k, r[k].length); for (const c of r[k].slice(0, 45)) console.log('  ', c.n, c.w, 'at', c.p.join(','), 'from', c.from.join(','), c.gap !== undefined ? 'gap ' + c.gap + ' mm' : '', c.t + 'm'); }
if (errors.length) console.log(errors);
