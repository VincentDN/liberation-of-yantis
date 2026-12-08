// Bakes the island's Occupier trucks from Claudov's own procedural army truck (armyTruckBuild, src/02g-vehicles.js): builds the game
// (python3 build.py), opens dist/ headless and muted, builds the truck with the engine's Maker as a prefab (the tarp as a plain surface, not
// cloth), bakes what its materials would show into vertex colours (linear, as glTF reads COLOR_0) (vertex tint x the mean of the engine's own procedural surface x the
// baked occlusion), simplifies it and writes texture-free, low-poly GLBs to island/assets/models/vehicles/ (map/vehicles.js):
//   occupier-truck.glb        the tarp-covered army truck, dusty, painted the engine's own olive truck tint (02s-sable.js)
//   occupier-truck-wreck.glb  the same truck burnt out (o.wreck: burnt sheet and rust, no glass or tyres, sitting on its rims)
// Claudov's convention is kept: the cab leads toward -z, wheels on y = 0, metres. The red tow shackles are the engine's own.
//   node tools/dev/island/bake-trucks.mjs [--no-build]      (BAKE_RAW=<file> keeps the page's dump to tune the writer offline)
import path from 'node:path';
import {execSync} from 'node:child_process';
import {openGame, launchEfcBrowser} from '../efc/harness.mjs';
import {REPO, dec, cluster, glbBuffer, minmax, cachedRaw} from './bake-lib.mjs';

const OUT = path.join(REPO, 'island/assets/models/vehicles');
if (!process.argv.includes('--no-build')) execSync('python3 build.py', {cwd: REPO, stdio: 'ignore'});

// the engine's default truck paint (02s-sable.js truck()): a dusty olive drab
const OLIVE = [0.42, 0.44, 0.32];
const VARIANTS = [
  {file: 'occupier-truck.glb', name: 'occupier-truck', o: {load: 'tarp', dust: 1}, tint: OLIVE},
  // soot: the engine's wreck colours (rust and burnt sheet) darkened as its grime and soot shading show them in game; flat-lit at map scale
  // under the island's warm sun the bare rust otherwise reads as a red-brown truck, not a burnt one
  {file: 'occupier-truck-wreck.glb', name: 'occupier-truck-wreck', o: {load: 'tarp', wreck: 1}, tint: null, soot: 0.5},
];

const raw = await cachedRaw(async () => {
  const browser = await launchEfcBrowser(['--mute-audio']);
  const {page, errors} = await openGame({browser, noMap: true, w: 320, h: 200});
  const out = await page.evaluate(variants => {
    const b64 = ta => {
      const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength);
      let s = '';
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const toLin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    // the mean albedo (linear) of each surface the engine generates (02b-texlab.js), read back from a small render of it; a metal surface
    // (02c-materials.js: metal x its mask in the map's alpha) shows less of its colour and more of the sky, which a flat bake keeps as half
    const METAL = {paint: 0.6, carpaint: 0.35, steel: 0.9, glass: 0.85};
    const albedo = new Map();
    const mean = k => {
      if (albedo.has(k)) return albedo.get(k);
      let a = [1, 1, 1];
      if (k === 'dark') a = [0.05, 0.05, 0.05].map(sl); // (02c-materials.js: flat colours, no surface)
      else if (k === 'lampOff') a = [0.92, 0.9, 0.84].map(sl);
      else if (TEXLAB[k]) {
        const t = texLabSurface(k, TEXLAB[k], 0.125), rt = t.rt[0], n = rt.width * rt.height, px = new Uint8Array(n * 4);
        renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, px);
        a = [0, 0, 0];
        let mask = 0;
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < 3; j++) a[j] += toLin(px[i * 4 + j] / 255) / n;
          mask += px[i * 4 + 3] / 255 / n;
        }
        const keep = 1 - 0.5 * (METAL[k] || 0) * mask;
        a = a.map(x => x * keep);
        for (const r of t.rt) r.dispose();
      }
      albedo.set(k, a);
      return a;
    };
    const interior = carInterior;
    carInterior = () => {}; // the cab's inside: unseen behind the baked (opaque) glass at map scale
    try {
      return {
        variants: variants.map(V => {
          const P = new Prefab(V.name);
          P.fabric = null; // Maker.toile: a plain surface instead of simulated cloth
          armyTruckBuild(new Maker(P), P, V.o);
          const tint = V.tint && V.tint.map(sl), soot = V.soot || 1;
          const pos = [], nrm = [], col = [], idx = [];
          const mats = {};
          for (const part of P.parts.values()) {
            const g = part.g;
            if (!g.nv) continue;
            const base = pos.length / 3, a = mean(part.mat), t = tint && P.tintable && P.tintable.includes(part.mat) ? tint : [1, 1, 1];
            mats[part.mat] = (mats[part.mat] || 0) + g.ni / 3;
            for (let i = 0; i < g.nv; i++) {
              for (let j = 0; j < 3; j++) pos.push(g.P[i * 3 + j]), nrm.push(g.N[i * 3 + j]);
              const shade = (0.45 + 0.55 * Math.min(1, Math.max(0, g.A[i]))) * soot;
              for (let j = 0; j < 3; j++) col.push(Math.round(255 * Math.min(1, g.C[i * 3 + j] * a[j] * t[j] * shade)));
              col.push(255);
            }
            for (let i = 0; i < g.ni; i++) idx.push(base + g.I[i]);
          }
          return {name: V.name, n: pos.length / 3, pos: b64(new Float32Array(pos)), nrm: b64(new Float32Array(nrm)), col: b64(new Uint8Array(col)),
            idx: b64(new Uint32Array(idx)), tris: idx.length / 3, mats};
        }),
        albedo: Object.fromEntries([...albedo].map(([k, a]) => [k, a.map(x => Math.round(x * 1000) / 1000)])),
      };
    } finally {
      carInterior = interior;
    }
  }, VARIANTS);
  await browser.close();
  if (errors.length) console.error(errors.slice(0, 5).join('\n'));
  return out;
});
console.log('surface means (linear):', JSON.stringify(raw.albedo));

/**
 * Hard-surface clustering: vertices merge only with vertices of about the same colour, so the black grille, the olive sheet and the tarp keep
 * crisp borders. The GLB carries no normals: three shades it flat (GLTFLoader sets flatShading), the island props' own low-poly look.
 */
const COL_STEPS = Number(process.env.BAKE_COL_STEPS || 10);
const byColour = col => v => `${Math.round((col[v * 4] / 255) * COL_STEPS)},${Math.round((col[v * 4 + 1] / 255) * COL_STEPS)},${Math.round((col[v * 4 + 2] / 255) * COL_STEPS)}`;
const CELL = Number(process.env.BAKE_CELL || 0.12);

function writeTruck(file, m) {
  const {acc, write} = glbBuffer();
  const pos = dec(m.pos, Float32Array);
  const attributes = {
    POSITION: acc(pos, 'VEC3', 5126, 34962, minmax(pos, 3)),
    COLOR_0: acc(dec(m.col, Uint8Array), 'VEC4', 5121, 34962, {normalized: true}),
  };
  const I = dec(m.idx, Uint32Array);
  const indices = m.n < 65536 ? acc(new Uint16Array(I), 'SCALAR', 5123, 34963) : acc(I, 'SCALAR', 5125, 34963);
  const size = write(file, {
    asset: {version: '2.0', generator: 'LoYa bake-trucks (Escape From Claudov army truck, Riposte: Frontline MIT builder)'},
    scene: 0,
    scenes: [{nodes: [0]}],
    nodes: [{name: m.name, mesh: 0}],
    meshes: [{name: m.name, primitives: [{attributes, indices, material: 0}]}],
    materials: [{name: m.name, pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9}}],
  });
  const b = minmax(pos, 3);
  const dims = [0, 1, 2].map(i => (b.max[i] - b.min[i]).toFixed(2)).join(' x ');
  console.log(`${path.relative(REPO, file)}: ${m.tris} tris, ${m.n} vertices, ${dims} m (x y z, cab toward -z); ${size} bytes`);
}
for (const [i, V] of VARIANTS.entries()) {
  const m = raw.variants[i];
  console.log(`${V.name}: engine ${m.tris} tris (${Object.entries(m.mats).map(([k, t]) => `${k} ${t}`).join(', ')})`);
  writeTruck(path.join(OUT, V.file), cluster(m, CELL, byColour(dec(m.col, Uint8Array))));
}
