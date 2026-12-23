// W96: the packed bodies (tools/glb_pack.py, efcGlbUnpack) arrive whole: every triangle of the sources in assets/characters/ is in the game's
// copy, same winding, same colours, bones and weights, no corner moved by more than a quarter of a millimetre.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame } from '../efc/harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true });
try {
  for (const name of ['loya-occupiers', 'loya-wardrobe', 'loya-partisan', 'loya-townswomen', 'loya-townsmen']) {
    const src = fs.readFileSync(`assets/characters/${name}.glb`).toString('base64');
    const r = await page.evaluate(async ({ name, src }) => {
      const url = JSON.parse(document.querySelector('meta[name="efc-fppack"]').content)[name];
      const raw = await (await fetch(url)).arrayBuffer(), old = Uint8Array.from(atob(src), (c) => c.charCodeAt(0)).buffer;
      const read = (d) => new Promise((a, b) => new THREE.GLTFLoader().parse(d, '', a, b));
      const meshes = async (d) => { const out = {}; (await read(d)).scene.traverse((o) => { if (o.isMesh) out[o.name] = o.geometry; }); return out; };
      const A = await meshes(old), B = await meshes(raw), names = Object.keys(A);
      let tris = 0, far = 0, wrong = 0;
      const at = (a, i, k) => a.isInterleavedBufferAttribute ? a.data.array[i * a.data.stride + a.offset + k] : a.array[i * a.itemSize + k];
      for (const m of names) {
        const a = A[m], b = B[m], keys = Object.keys(a.attributes).filter((k) => k !== 'position');
        if (!b || a.index.count !== b.index.count || a.attributes.position.count !== b.attributes.position.count) { wrong++; continue; }
        // a triangle's name: all it carries except its place, corner by corner; triangles with the same name are matched by place
        const list = (g) => {
          const L = new Map(), I = g.index.array;
          for (let t = 0; t < I.length; t += 3) {
            const key = [0, 1, 2].map((c) => keys.map((k) => { const q = g.attributes[k]; let s = ''; for (let e = 0; e < q.itemSize; e++) s += at(q, I[t + c], e) + ','; return s; }).join('')).join('|');
            const p = []; for (let c = 0; c < 3; c++) for (let e = 0; e < 3; e++) p.push(at(g.attributes.position, I[t + c], e));
            if (L.has(key)) L.get(key).push(p); else L.set(key, [p]);
          }
          return L;
        };
        const La = list(a), Lb = list(b);
        for (const [key, ps] of La) {
          const qs = Lb.get(key) || [];
          for (const p of ps) {
            let best = Infinity, w = -1;
            qs.forEach((q, i) => { let d = 0; for (let e = 0; e < 9; e++) d = Math.max(d, Math.abs(p[e] - q[e])); if (d < best) { best = d; w = i; } });
            tris++; if (w < 0) wrong++; else { qs.splice(w, 1); far = Math.max(far, best); }
          }
        }
      }
      return { meshes: names.length, same: names.length === Object.keys(B).length, tris, wrong, far };
    }, { name, src });
    console.log(name, JSON.stringify(r));
    assert.ok(r.same && r.meshes > 3 && r.tris > 1000, name); assert.equal(r.wrong, 0, name); assert.ok(r.far <= 0.00026, name);
  }
  assert.deepEqual(errors, []);
  console.log('test-glb-pack: ok');
} finally { await browser.close(); }
