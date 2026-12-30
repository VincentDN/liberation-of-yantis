// LoYa: can every box that may hide a man (89y) really not be seen through? Boxes are what the game collides with; what is drawn can have holes in it (a rack of shelves, an open shed).
// For every such box of a map: a man is put behind it and you in front, many times over, and wherever the game would leave him out, lines go from your eyes to points of his body.
// Each must meet something opaque of the map, turned towards you. node unseen-walls.mjs <map,map> [tries a box]   Prints per map: boxes tried, lines, lines that got through, and those boxes.
import { openGame } from '../efc/harness.mjs';
const maps = (process.argv[2] || 'lotissement').split(','), tries = +(process.argv[3] || 24);
for (const map of maps) {
  const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180, settings: { map, mode: 'raid', quality: 'high', dynres: false } });
  try {
    const r = await page.evaluate(async ([map, tries]) => {
      freeArray = () => {}; LOCK.fallback = true; await mapEnsure(map); window.requestAnimationFrame = () => 1; startMatch({}); scene.updateMatrixWorld(true); // eslint-disable-line no-global-assign
      const S = 2, grid = new Map(), tri = [], skip = new Set(entities.map((e) => e.model && e.model.root)), a = new V3(), b = new V3(), c = new V3(), m4 = new THREE.Matrix4(); skip.add(VM.root); let lost = 0;
      const walk = (o) => {
        if (skip.has(o) || !o.visible) return; if (o.isMesh && o.geometry && o.geometry.attributes.position && !o.isSkinnedMesh) {
          const g = o.geometry, P = g.attributes.position, I = g.index; if (!P.array || !P.array.length) lost++; else for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
            m4.copy(o.matrixWorld); if (o.isInstancedMesh) { const q = new THREE.Matrix4(); o.getMatrixAt(k, q); m4.multiply(q); }
            const M = Array.isArray(o.material) ? o.material[0] : o.material; if (M.transparent || M.alphaTest > 0 || M.alphaMap || M.visible === false) continue; const flip = m4.determinant() < 0, two = M.side === THREE.DoubleSide, n = I ? I.count : P.count;
            for (let i = 0; i + 2 < n; i += 3) {
              const v = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j)); a.fromBufferAttribute(P, v[0]).applyMatrix4(m4); b.fromBufferAttribute(P, v[flip ? 2 : 1]).applyMatrix4(m4); c.fromBufferAttribute(P, v[flip ? 1 : 2]).applyMatrix4(m4);
              const id = tri.length; tri.push([a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, c.x - a.x, c.y - a.y, c.z - a.z, two || M.side === THREE.BackSide]);
              const x0 = Math.floor(Math.min(a.x, b.x, c.x) / S), x1 = Math.floor(Math.max(a.x, b.x, c.x) / S), z0 = Math.floor(Math.min(a.z, b.z, c.z) / S), z1 = Math.floor(Math.max(a.z, b.z, c.z) / S); if ((x1 - x0) * (z1 - z0) > 4000 || !isFinite(x0 + x1 + z0 + z1)) { tri.pop(); continue; }
              for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const K = x * 4096 + z, l = grid.get(K); if (l) l.push(id); else grid.set(K, [id]); }
            }
          }
        }
        for (const q of o.children) walk(q);
      };
      walk(scene);
      const hit = (o, p) => { // does the line from o to p meet a triangle that faces o?
        const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, n = Math.ceil(Math.hypot(dx, dz) / 0.4), seen = new Set(); let last = NaN;
        for (let i = 0; i <= n; i++) {
          const K = Math.floor((o.x + dx * i / n) / S) * 4096 + Math.floor((o.z + dz * i / n) / S); if (K === last) continue; last = K;
          for (const id of grid.get(K) || []) {
            if (seen.has(id)) continue; seen.add(id); const [ax, ay, az, ux, uy, uz, vx, vy, vz, two] = tri[id];
            const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (two ? Math.abs(det) < 1e-9 : det < 1e-9) continue;
            const tx = o.x - ax, ty = o.y - ay, tz = o.z - az, u = (tx * px + ty * py + tz * pz) / det; if (u < -1e-4 || u > 1.0001) continue;
            const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < -1e-4 || u + v > 1.0001) continue; const t = (vx * qx + vy * qy + vz * qz) / det; if (t > 0 && t < 1) return true;
          }
        }
        return false;
      };
      let s = 7; const R = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const U = EFC_UNSEEN, bad = [], sum = { boxes: 0, lines: 0, through: 0, lost, triangles: tri.length }; const eye = new V3(), p = new V3();
      for (const C of COL) {
        if (!efcUnseenSolid(C) || C.y1 - C.y0 < 1 || C.y1 < 1) continue; const cx = (C.x0 + C.x1) / 2, cz = (C.z0 + C.z1) / 2, along = C.x1 - C.x0 > C.z1 - C.z0; let used = 0, wrong = 0, one = null;
        for (let i = 0; i < tries * 6 && used < tries; i++) {
          const side = R() < 0.5 ? -1 : 1, other = R() < 0.75 ? along : !along, e = 1 + R() * 14, d = 1.1 + R() * 8, w = R() - 0.5, w2 = R() - 0.5; const at = (sd, far, w) => (other ? [C.x0 + (C.x1 - C.x0) * (0.5 + w * 0.9), (sd > 0 ? C.z1 : C.z0) + sd * far] : [(sd > 0 ? C.x1 : C.x0) + sd * far, C.z0 + (C.z1 - C.z0) * (0.5 + w * 0.9)]);
          const [ex, ez] = at(side, e, w), [mx, mz] = at(-side, d, w2), ground = Math.max(groundHeight(ex, ez, C.y0 + 1, 0.3), -1), foot = Math.max(groundHeight(mx, mz, C.y0 + 1, 0.3), -1); if (ground > C.y1 || foot > C.y1 || ex < MAP.x0 || ex > MAP.x1 || ez < MAP.z0 || ez > MAP.z1 || mx < MAP.x0 || mx > MAP.x1 || mz < MAP.z0 || mz > MAP.z1) continue; eye.set(ex, ground + 1.62, ez);
          if (queryBoxes(ex, ez, ex, ez).some((q) => eye.x > q.x0 - 0.2 && eye.x < q.x1 + 0.2 && eye.z > q.z0 - 0.2 && eye.z < q.z1 + 0.2 && eye.y > q.y0 && eye.y < q.y1)) continue;
          if (!efcUnseenCovers(C, eye.x, eye.y, eye.z, mx, foot + 0.02, foot + U.high, mz, U.wide, false)) continue; used++;
          for (const [h, o] of [[0.1, 0.15], [0.1, -0.15], [0.5, 0], [0.9, 0.2], [0.9, -0.2], [1.3, 0.25], [1.3, -0.25], [1.7, 0]]) { p.set(mx + o, foot + h, mz + o); sum.lines++; if (!hit(eye, p)) { wrong++; one = one || [eye.toArray(), p.toArray()].flat().map((v) => +v.toFixed(2)); } }
        }
        if (used) sum.boxes++; if (wrong) { sum.through += wrong; bad.push([wrong, used * 8, C.m, [C.x0, C.x1, C.y0, C.y1, C.z0, C.z1].map((v) => +v.toFixed(2)).join(), one.join()]); }
      }
      bad.sort((a, b) => b[0] - a[0]); return { sum, bad: bad.slice(0, 12), n: bad.length };
    }, [map, tries]);
    console.log(map, JSON.stringify(r.sum), 'boxes seen through:', r.n); for (const b of r.bad) console.log('  ', b.join(' | ')); if (errors.length) console.log(errors.slice(0, 2));
  } catch (e) { console.log(map, 'FAILED', e.message.slice(0, 500)); }
  await browser.close();
}
