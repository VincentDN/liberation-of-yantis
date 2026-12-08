// Bakes the Occupier APC for the end screen (island/loya/endscreen.js) from the missions lane's own low-poly APC (efcLmApcParts in
// src/efc/94-efc-loya-mapkit.js, merged by efcWmMerge in src/efc/30-efc-worldmesh.js): runs that code as is in Node on the island's three.js
// and writes vertex-coloured, texture-free GLBs (flat shaded by GLTFLoader, no normals) to island/assets/models/vehicles/:
//   occupier-apc.glb (intact, the captured one)   occupier-apc-wreck.glb (burnt out)
// Nose toward +z, wheels on y = 0, metres.   node tools/dev/island/bake-apc.mjs [git-ref of the mapkit file, default the working tree]
import fs from 'node:fs';
import path from 'node:path';
import {execSync} from 'node:child_process';
import * as THREE from '../../../island/vendor/three.module.min.js';
import {REPO, glbBuffer, minmax} from './bake-lib.mjs';

const ref = process.argv[2];
const MAPKIT = 'src/efc/94-efc-loya-mapkit.js';
const mapkit = ref ? execSync(`git show ${ref}:${MAPKIT}`, {cwd: REPO, encoding: 'utf8'}) : fs.readFileSync(path.join(REPO, MAPKIT), 'utf8');
const wm = fs.readFileSync(path.join(REPO, 'src/efc/30-efc-worldmesh.js'), 'utf8');
const grab = (src, re) => {
  const m = src.match(re);
  if (!m) throw new Error(`not found: ${re}`);
  return m[0];
};
const fn = (src, name) => grab(src, new RegExp(`function ${name}\\([^]*?\\n}\\n`));
const code = [
  fn(wm, 'efcWmMerge'), fn(wm, 'efcWmM'), grab(wm, /function efcWmBox.*\n/), grab(wm, /function efcWmCyl.*\n/),
  grab(mapkit, /const EFC_LM_APC = .*\n/), fn(mapkit, 'efcLmApcParts'),
  'return w => efcWmMerge(efcLmApcParts(w));',
].join('\n');
const build = new Function('THREE', code)(THREE);

const OUT = path.join(REPO, 'island/assets/models/vehicles');
for (const [file, wreck] of [['occupier-apc.glb', false], ['occupier-apc-wreck.glb', true]]) {
  const g = build(wreck);
  const pos = new Float32Array(g.attributes.position.array), col = g.attributes.color.array, n = pos.length / 3;
  const c4 = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) c4[i * 4 + j] = j < 3 ? Math.round(Math.min(1, col[i * 3 + j]) * 255) : 255;
  const {acc, write} = glbBuffer();
  const name = file.replace('.glb', '');
  const attributes = {POSITION: acc(pos, 'VEC3', 5126, 34962, minmax(pos, 3)), COLOR_0: acc(c4, 'VEC4', 5121, 34962, {normalized: true})};
  const size = write(path.join(OUT, file), {
    asset: {version: '2.0', generator: 'LoYa bake-apc (missions lane efcLmApcParts)'},
    scene: 0, scenes: [{nodes: [0]}], nodes: [{name, mesh: 0}],
    meshes: [{name, primitives: [{attributes, material: 0}]}],
    materials: [{name, pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9}}],
  });
  const b = minmax(pos, 3);
  console.log(`${file}: ${n / 3} tris, ${[0, 1, 2].map(i => (b.max[i] - b.min[i]).toFixed(2)).join(' x ')} m, ${size} bytes`);
}
