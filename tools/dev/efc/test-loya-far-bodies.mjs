// The far versions of every body (U23) are closed where the near versions are: an edge with a face on one side only is a tear you see
// the floor through as soon as an arm moves. Also: nothing is left of the gap between the townswoman's coat and her trousers.
//   node tools/dev/efc/test-loya-far-bodies.mjs [folder with the GLBs]
import { readFileSync } from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] || new URL('../../../assets/characters/', import.meta.url).pathname;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
function pieces(file) {
  const b = readFileSync(path.join(dir, file)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = {};
  const size = { 5121: 1, 5120: 1, 5123: 2, 5125: 4, 5126: 4 }, get = { 5121: 'readUInt8', 5120: 'readInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }, wide = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const read = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], w = wide[a.type], s = v.byteStride || w * size[a.componentType], at = (v.byteOffset || 0) + (a.byteOffset || 0); return Array.from({ length: a.count }, (_, k) => Array.from({ length: w }, (_, q) => bin[get[a.componentType]](at + k * s + q * size[a.componentType]))); };
  for (const m of j.meshes) { const p = m.primitives[0]; out[m.name] = { P: read(p.attributes.POSITION), C: read(p.attributes.COLOR_0), I: read(p.indices).flat() }; }
  return out;
}
/* The edges with a face on one side only */
function open({ P, I }) {
  const key = P.map((p) => p.map((v) => Math.round(v * 5000)).join()), edges = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = I[t + e], b = I[t + (e + 1) % 3]; if (key[a] === key[b]) continue; const k = key[a] < key[b] ? key[a] + '|' + key[b] : key[b] + '|' + key[a], o = edges.get(k); if (o) o.n++; else edges.set(k, { n: 1, a: P[a], b: P[b] });
  }
  return [...edges.values()].filter((e) => e.n === 1);
}
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mid = (a, b, k) => a.map((v, d) => v + (b[d] - v) * k);
/* Metres of open edge in the far version where the near one is closed (more than 'near' from any open edge of its own) */
function torn(hi, lo, near = 0.03) {
  const at = open(hi).flatMap((e) => { const n = Math.ceil(len(e.a, e.b) / 0.015); return Array.from({ length: n + 1 }, (_, k) => mid(e.a, e.b, k / n)); });
  return open(lo).filter((e) => { const m = mid(e.a, e.b, 0.5); return !at.some((p) => len(p, m) < near); }).reduce((s, e) => s + len(e.a, e.b), 0);
}
for (const f of ['loya-occupiers', 'loya-partisan', 'loya-wardrobe', 'loya-townswomen', 'loya-townsmen']) {
  const G = pieces(f + '.glb'), r = Object.keys(G).filter((k) => k.endsWith('-lo')).map((k) => [k, torn(G[k.replace('-lo', '-hi')], G[k])]).sort((a, b) => b[1] - a[1]);
  if (process.env.LIST) console.log(r.map(([k, v]) => `${k} ${v.toFixed(2)}`).join('\n'));
  ok(r[0][1] < 1, `${f}: ${r.length} far pieces, the most torn is ${r[0][0]} with ${r[0][1].toFixed(2)} m of open edge`);
  if (G['body-wcoat-hi']) { const v = open(G['body-wcoat-hi']).filter((e) => e.a[1] > 0.7 && e.a[1] < 0.92 && Math.abs(e.a[0]) < 0.25).length; ok(!v, `the belted coat meets her trousers (${v} open edges)`); }
}
process.exitCode = bad ? 1 : 0;
