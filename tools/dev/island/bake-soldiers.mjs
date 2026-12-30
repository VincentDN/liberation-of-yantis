// Bakes the island's soldiers from Claudov's own soldier body: builds the game (python3 build.py), opens dist/ headless and muted, builds a
// LoYa militia rebel in every default look (EFC_LOYA_COSMETICS.defaults: the lead, the founders, who comes from each freed place) and four
// occupiers (ARMY below, enemy red bands) with the engine's functions, in their far-away version, poses them with the engine's own
// poseSoldier and writes skinned, vertex-coloured, texture-free, low-poly GLBs with 'idle' and 'walk' clips to island/assets/models/
// (rebel-militia.glb, occupier.glb). Run it again when a body, a default look or an outfit changes in the game.
//   node tools/dev/island/bake-soldiers.mjs [--no-build]
//     From a build WITHOUT the sealed clips (local): the motion is the engine's procedural fallback, Claudov's own code. Committed.
//   node tools/dev/island/bake-soldiers.mjs --clips
//     Deploy only (pages.yml, after the sealed clips are opened and build.py has run): the same capture through the engine's clip-driven
//     poseSoldier, written to dist/island/assets/models/soldier-motion.json (never committed: island/ holds a procedural marker there).
//     The island plays that walk instead of the GLB's when it is present. Idle too: the engine plays the pack's idle when standing (06b-soldier.js, LoYa 9 Dec).
//   node tools/dev/island/bake-soldiers.mjs --ending [--no-build]
//     The band of the last group shot (island/loya/endscreen.js), also from a build without the clips: every founder and city volunteer in
//     their own default look (EFC_LOYA_COSMETICS.defaults), finer than the map's figures, with the pose clips only -> ending-band.glb. Committed.
import fs from 'node:fs';
import path from 'node:path';
import {execSync} from 'node:child_process';
import {openGame, launchEfcBrowser, REPO} from '../efc/harness.mjs';
import {dec, cluster, glbBuffer, minmax, cachedRaw} from './bake-lib.mjs';
import {Matrix4} from '../../../island/vendor/three.module.min.js';

const OUT = path.join(REPO, 'island/assets/models');
const CLIPS = process.argv.includes('--clips'), ENDING = process.argv.includes('--ending');
if (!CLIPS && !process.argv.includes('--no-build')) execSync('python3 build.py', {cwd: REPO, stdio: 'ignore'});
if (!CLIPS && fs.existsSync(path.join(REPO, 'assets/anim/clips.json'))) throw new Error('assets/anim/clips.json is open here: bake the GLBs without the clips (they must hold no Mixamo-derived motion)');

// BAKE_RAW=<file>: keep the page's dump there and reuse it (tuning the writer without reopening the game)
const raw = await cachedRaw(extract);

async function extract() {
const browser = await launchEfcBrowser(['--mute-audio']);
const {page, errors} = await openGame({browser, noMap: true, w: 320, h: 200});
const raw = await page.evaluate(async ([clips, ending]) => {
  const carried = typeof ANIM_DATA !== 'undefined' && !!ANIM_DATA;
  if (carried !== clips) throw new Error(clips ? 'this build has no clips (open them with sealed-clips.sh, then build.py)' : 'the build carries clips: bake the GLBs from a build without them');
  const b64 = ta => {
    const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength);
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const toSrgb = c => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
  const pixels = canvas => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);

  /** The low-detail body of outfit `skin` with what the material would show baked into sRGB vertex colours. */
  function body(skin, rel) {
    const geo = soldierGeometry(skin, 'lo'), T = gearTextures(skin, false), A = geo.attributes, n = A.position.count;
    const map = pixels(T.map.image), rm = pixels(T.rm.image), uv = A.uv.array, vc = A.color.array;
    const ao = soldierAoKernel({P: A.position.array, N: A.normal.array, I: geo.index.array, D: SOLDIER_AO_DIRS});
    const tone = skinTone(skin, rel, new THREE.Color()), tag = skinRelColor(rel, new THREE.Color());
    const col = new Uint8Array(n * 4);
    for (let v = 0; v < n; v++) {
      const at = img => {
        const x = Math.min(img.width - 1, Math.max(0, Math.floor(uv[v * 2] * img.width)));
        const y = Math.min(img.height - 1, Math.max(0, Math.floor((1 - uv[v * 2 + 1]) * img.height)));
        return (y * img.width + x) * 4;
      };
      const k = at(map), r = rm.data[at(rm)] / 255, t = Math.min(1, Math.max(0, (r - 0.7) / 0.2)), shade = 1 - 0.45 * ao[v];
      const c = [tone.r, tone.g, tone.b].map((tn, j) => lin(map.data[k + j] / 255) * vc[v * 3 + j] * tn);
      const out = c.map((x, j) => (x * (1 - t) + [tag.r, tag.g, tag.b][j] * t) * shade);
      for (let j = 0; j < 3; j++) col[v * 4 + j] = toSrgb(Math.min(1, Math.max(0, out[j])));
      col[v * 4 + 3] = 255;
    }
    const si = A.skinIndex.array, sw = A.skinWeight.array, joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4);
    for (let v = 0; v < n; v++) {
      let sum = 0;
      for (let j = 0; j < 4; j++) {
        joints[v * 4 + j] = si[v * 4 + j];
        sum += weights[v * 4 + j] = Math.round(sw[v * 4 + j] * 255);
      }
      weights[v * 4] += 255 - sum; // (normalized bytes must still add up to one)
    }
    return {n, pos: b64(new Float32Array(A.position.array)), nrm: b64(new Float32Array(A.normal.array)), col: b64(col), joints: b64(joints), weights: b64(weights),
      idx: b64(new Uint32Array(geo.index.array)), tris: geo.index.count / 3};
  }

  /** The world rifle's low-detail parts, in the rifle group's frame, flat sRGB colours from their materials. */
  function rifle(group) {
    const P = [], N = [], C = [], I = [];
    group.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert();
    for (const m of group.children) {
      if (!m.isMesh || m.userData.gunLod === 'hi' || m.userData.gunLod === 'sh') continue;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, mat = inv.clone().multiply(m.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(mat);
      const c = m.material.color || new THREE.Color(0.1, 0.1, 0.1), base = P.length / 3, p = new THREE.Vector3();
      for (let i = 0; i < g.attributes.position.count; i++) {
        p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mat);
        P.push(p.x, p.y, p.z);
        p.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize();
        N.push(p.x, p.y, p.z);
        const v = m.material.vertexColors && g.attributes.color, k = v ? [v.getX(i), v.getY(i), v.getZ(i)] : [1, 1, 1]; // (a gun merged into one mesh keeps its colours per corner)
        C.push(toSrgb(c.r * k[0]), toSrgb(c.g * k[1]), toSrgb(c.b * k[2]), 255);
        I.push(base + i);
      }
    }
    return {n: P.length / 3, pos: b64(new Float32Array(P)), nrm: b64(new Float32Array(N)), col: b64(new Uint8Array(C)), idx: b64(new Uint32Array(I)), tris: I.length / 3};
  }

  /** Frames of the engine's own procedural pose (poseSoldier through animSoldier, no clips): bones and rifle, root at the origin. */
  function motion(skin, rel, gun, pose, withPoses = false) {
    const M = makeSoldier(skin, rel, gun);
    scene.remove(M.root);
    const e = {model: M, alive: true, vel: new V3(), pos: new V3(), yaw: 0, vy: 0, pitch: 0, leanX: 0, onGround: true, isPlayer: false, deaths: 0, crouchAmt: 0, recoil: 0,
      lastShotT: -99, lastSeenT: -99, efcPose: pose};
    const grab = () => ({b: M.bones.map(b => [...b.position.toArray(), ...b.quaternion.toArray(), b.scale.x]), g: [...M.gun.position.toArray(), ...M.gun.quaternion.toArray()]});
    const dt = 1 / 30;
    // idle: 6 s at 15 frames a second after settling; the last second eases back to the first frame so the loop closes
    for (let i = 0; i < 90; i++) animSoldier(e, dt);
    const idle = [];
    for (let i = 0; i < 180; i++) {
      animSoldier(e, dt);
      if (i % 2 === 0) idle.push(grab());
    }
    // walk: 1.5 m/s forward (-z, the engine's facing); one stride cycle, from one wrap of the cycle phase to the next
    e.vel.set(0, 0, -1.5);
    for (let i = 0; i < 120; i++) animSoldier(e, dt);
    let last = M.cyc;
    for (let i = 0; i < 60; i++) {
      animSoldier(e, dt);
      if (M.cyc < last) break;
      last = M.cyc;
    }
    const walk = [grab()];
    for (let i = 0; i < 90; i++) {
      last = M.cyc;
      animSoldier(e, dt);
      if (M.cyc < last) {
        // close the cycle at the wrap point, between the last two frames
        const f = (1 - last) / (M.cyc + 1 - last);
        walk.push({...grab(), close: f});
        break;
      }
      walk.push(grab());
    }
    // still poses for the campaign's end screen (S9, island/loya/endscreen.js): 2 s of each, breathing, at 15 frames a second
    const poses = {};
    for (const [name, o] of Object.entries(withPoses ? POSES : {})) {
      e.vel.set(0, 0, 0);
      Object.assign(e, {crouchAmt: o.crouch || 0, pitch: o.pitch || 0, efcPose: o.aim ? EFC_POSE.combat : pose});
      const fire = () => (e.lastShotT = o.aim ? MATCH.time : -99);
      for (let i = 0; i < 90; i++) fire(), animSoldier(e, dt);
      poses[name] = [];
      for (let i = 0; i < 60; i++) {
        fire(), animSoldier(e, dt);
        if (i % 2 === 0) poses[name].push(grab());
      }
    }
    const rifleParts = rifle(M.gun);
    return {idle, walk, poses, rifle: rifleParts};
  }

  // the sculpted bodies and the wardrobe come from files of their own (93g, 93h, 93i): without them the game shows its older bodies
  if (!clips) {
    const sets = {militia: EFC_LOYA_PART, wardrobe: EFC_LOYA_WARD, women: EFC_TWOMEN, occupiers: EFC_LOYA_OCC};
    for (let i = 0; i < 600 && Object.values(sets).some(s => !s.ready && s.state !== 'failed'); i++) await new Promise(ok => setTimeout(ok, 100));
    const missing = Object.keys(sets).filter(k => !sets[k].ready);
    if (missing.length) throw new Error(`not loaded: ${missing.join(', ')}`);
  }

  // end-screen poses (S9): rifle low, aiming level, aiming up at the sky, kneeling, kneeling and aiming
  const POSES = {stand: {}, aim: {aim: 1, pitch: 0.05}, sky: {aim: 1, pitch: 0.55}, kneel: {crouch: 1}, kneelAim: {crouch: 1, aim: 1, pitch: 0.02}};
  const R = soldierRest();
  const D = EFC_LOYA_COSMETICS.defaults, who = Object.keys(D).filter(id => !/^r[2-9]$/.test(id));
  const looks = Object.fromEntries(who.map(id => [id, D[id]])), rest = R.mats.map(m => Array.from(m.elements));
  // the band's women (W80, 93n), shown unless the switch is off: each in her own first clothes
  const women = [];
  if (!clips) {
    efcBandOn = () => true;
    // (only the founders: the volunteers' women, EFC_BAND_NEW, borrow the nearest of these four on the map, rebel-looks.js)
    for (const W of EFC_PEOPLE.filter(W => W?.face && D[W.id])) {
      const look = efcLoyaLookFor({id: W.id});
      looks[`${W.id}-w`] = efcLoyaLookClean(look, W.id);
      women.push({name: `${W.id}-w`, ...body(efcLoyaSkinId(look), 0)});
    }
  }
  const rebel = {bodies: clips ? [] : [...who.map(id => ({name: id, ...body(efcLoyaSkinId(D[id]), 0)})), ...women], ...motion(efcLoyaSkinId(D.r1), 0, 'ak47', 0, ending)};
  if (ending) return {rest, looks, rebel};
  const ARMY = ['grenadier', 'assault', 'sentry', 'smg']; // the line infantry of the raids: no specialists, no runner
  return {rest, looks, rebel, occupier: {bodies: clips ? [] : ARMY.map(s => ({name: s, ...body(s, 1)})), ...motion('sentry', 1, 'ak47', EFC_POSE.idle)}};
}, [CLIPS, ENDING]);
await browser.close();
if (errors.length) console.error(errors.slice(0, 5).join('\n'));
return raw;
}

// ---------- GLB writer (glTF 2.0, one skin of 31 body bones + the rifle bone, with the idle and walk clips, or the end screen's pose-* clips) ----------
// (dec, cluster and the GLB buffer are shared with bake-trucks.mjs: bake-lib.mjs)
const NB = raw.rest.length; // 31: every bone sits directly under the root, as in the engine (makeSoldier)
function writeGlb(file, kind, d) {
  const {acc, write} = glbBuffer();
  // the rifle joins each body as more vertices on bone NB (the rifle group's frame)
  const meshes = d.bodies.map(b => {
    const n = b.n + d.rifle.n;
    const pos = new Float32Array(n * 3),
      nrm = new Float32Array(n * 3),
      col = new Uint8Array(n * 4),
      jo = new Uint8Array(n * 4),
      we = new Uint8Array(n * 4);
    pos.set(dec(b.pos, Float32Array)), pos.set(dec(d.rifle.pos, Float32Array), b.n * 3);
    nrm.set(dec(b.nrm, Float32Array)), nrm.set(dec(d.rifle.nrm, Float32Array), b.n * 3);
    col.set(dec(b.col, Uint8Array)), col.set(dec(d.rifle.col, Uint8Array), b.n * 4);
    jo.set(dec(b.joints, Uint8Array)), we.set(dec(b.weights, Uint8Array));
    for (let v = b.n; v < n; v++) (jo[v * 4] = NB), (we[v * 4] = 255);
    const idx = new Uint16Array([...dec(b.idx, Uint32Array), ...[...dec(d.rifle.idx, Uint32Array)].map(i => i + b.n)]);
    const attributes = {
      POSITION: acc(pos, 'VEC3', 5126, 34962, minmax(pos, 3)),
      ...(ENDING ? {NORMAL: acc(nrm, 'VEC3', 5126, 34962)} : {}), // (without normals the loader shades every facet flat: the map's figures)
      COLOR_0: acc(col, 'VEC4', 5121, 34962, {normalized: true}),
      JOINTS_0: acc(jo, 'VEC4', 5121, 34962),
      WEIGHTS_0: acc(we, 'VEC4', 5121, 34962, {normalized: true}),
    };
    return {name: b.name, primitives: [{attributes, indices: acc(idx, 'SCALAR', 5123, 34963), material: 0}], tris: b.tris + d.rifle.tris};
  });
  const ibm = new Float32Array((NB + 1) * 16);
  raw.rest.forEach((m, i) => ibm.set(invert(m), i * 16));
  ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], NB * 16);
  const aIbm = acc(ibm, 'MAT4', 5126);
  // nodes: 0..NB-1 bones, NB the rifle, then one node per body mesh, then the root
  const first = d.idle[0];
  const nodes = [];
  for (let i = 0; i < NB; i++) nodes.push({name: `b${i}`, translation: first.b[i].slice(0, 3), rotation: first.b[i].slice(3, 7)});
  nodes.push({name: 'rifle', translation: first.g.slice(0, 3), rotation: first.g.slice(3, 7)});
  meshes.forEach((m, i) => nodes.push({name: m.name, mesh: i, skin: 0, ...(d.looks ? {extras: {look: d.looks[m.name]}} : {})}));
  nodes.push({name: kind, children: nodes.map((_, i) => i)});
  // clips: translation, rotation and (for the hand bones that swap) scale of every bone and the rifle
  const animations = [];
  for (const [name, frames, fps] of [
    ...(ENDING ? [] : [['idle', d.idle, 15], ['walk', d.walk, 30]]),
    ...Object.entries(d.poses || {}).map(([p, f]) => [`pose-${p}`, f, 15]),
  ]) {
    const loops = name === 'idle' || name.startsWith('pose-'); // eased back to the first frame over the last second
    const n = frames.length;
    const times = new Float32Array(n);
    for (let i = 0; i < n; i++) times[i] = i / fps;
    if (frames[n - 1].close !== undefined) times[n - 1] = (n - 2 + frames[n - 1].close) / fps;
    // a loop closes on its first frame: the last frame becomes a copy of the first (idle eases into it over its last second)
    const at = (f, i, k) => (i < NB ? f.b[i] : f.g)[k];
    const pick = (i, k0, k1, ease) => {
      const out = new Float32Array(n * (k1 - k0));
      for (let f = 0; f < n; f++)
        for (let k = k0; k < k1; k++) {
          let v = at(frames[f], i, k);
          if (ease) {
            const w = loops ? Math.max(0, (f - (n - fps)) / fps) : f === n - 1 ? 1 : 0;
            v = v * (1 - w) + at(frames[0], i, k) * w;
          }
          out[f * (k1 - k0) + k - k0] = v;
        }
      return out;
    };
    const input = acc(times, 'SCALAR', 5126, undefined, {min: [0], max: [times[n - 1]]});
    const samplers = [],
      channels = [];
    for (let i = 0; i <= NB; i++) {
      const tr = pick(i, 0, 3, true),
        ro = pick(i, 3, 7, false);
      // rotations ease by nlerp, keeping each quaternion on the first frame's side
      for (let f = 0; f < n; f++) {
        const q0 = at(frames[0], i, 3) * ro[f * 4] + at(frames[0], i, 4) * ro[f * 4 + 1] + at(frames[0], i, 5) * ro[f * 4 + 2] + at(frames[0], i, 6) * ro[f * 4 + 3];
        const s = q0 < 0 ? -1 : 1;
        const w = loops ? Math.max(0, (f - (n - fps)) / fps) : f === n - 1 ? 1 : 0;
        let len = 0;
        for (let k = 0; k < 4; k++) len += (ro[f * 4 + k] = ro[f * 4 + k] * s * (1 - w) + at(frames[0], i, 3 + k) * w) ** 2;
        for (let k = 0; k < 4; k++) ro[f * 4 + k] /= Math.sqrt(len);
      }
      samplers.push({input, output: acc(tr, 'VEC3', 5126), interpolation: 'LINEAR'});
      channels.push({sampler: samplers.length - 1, target: {node: i, path: 'translation'}});
      samplers.push({input, output: acc(ro, 'VEC4', 5126), interpolation: 'LINEAR'});
      channels.push({sampler: samplers.length - 1, target: {node: i, path: 'rotation'}});
      if (i < NB && frames.some(f => Math.abs(f.b[i][7] - 1) > 1e-3)) {
        const sc = new Float32Array(n * 3);
        for (let f = 0; f < n; f++) sc.fill(frames[f].b[i][7], f * 3, f * 3 + 3);
        samplers.push({input, output: acc(sc, 'VEC3', 5126), interpolation: 'LINEAR'});
        channels.push({sampler: samplers.length - 1, target: {node: i, path: 'scale'}});
      }
    }
    animations.push({name, samplers, channels});
  }
  // scale of the hand bones at rest (a zero-scale hand stays hidden when no clip plays)
  for (let i = 0; i < NB; i++) if (Math.abs(first.b[i][7] - 1) > 1e-3) nodes[i].scale = [first.b[i][7], first.b[i][7], first.b[i][7]];
  const json = {
    asset: {version: '2.0', generator: 'LoYa bake-soldiers (Escape From Claudov soldier body, Riposte: Frontline MIT builder)'},
    scene: 0,
    scenes: [{nodes: [nodes.length - 1]}],
    nodes,
    meshes: meshes.map(({name, primitives}) => ({name, primitives})),
    materials: [{name: kind, pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9}, ...(ENDING ? {} : {doubleSided: true})}],
    skins: [{joints: nodes.slice(0, NB + 1).map((_, i) => i), inverseBindMatrices: aIbm}],
    animations,
  };
  const size = write(file, json);
  console.log(`${path.relative(REPO, file)}: ${meshes.map(m => `${m.name} ${m.tris} tris`).join(', ')}; idle ${d.idle.length}, walk ${d.walk.length} frames; ${size} bytes`);
}
/** Inverse of a column-major 4x4 matrix (three's own Matrix4, from the island's vendored copy). */
const invert = e => new Matrix4().fromArray(e).invert().elements;
/** The walk as plain frames for the island (soldier-motion.json): fps, the closing time, then per frame 32 x [tx ty tz qx qy qz qw s]. */
function walkJson(d) {
  const r = x => Math.round(x * 1e4) / 1e4;
  const n = d.walk.length, close = d.walk[n - 1].close;
  return {fps: 30, end: close === undefined ? (n - 1) / 30 : (n - 2 + close) / 30,
    frames: d.walk.map((f, i) => (i === n - 1 ? d.walk[0] : f)).map(f => [...f.b.map(b => b.map(r)), [...f.g.map(r), 1]])};
}
/** The idle the same way (15 frames a second over 6 s; the loop closes on its first frame). */
function idleJson(d) {
  const r = x => Math.round(x * 1e4) / 1e4;
  const frames = [...d.idle, d.idle[0]].map(f => [...f.b.map(b => b.map(r)), [...f.g.map(r), 1]]);
  return {fps: 15, end: d.idle.length / 15, frames};
}
raw.rebel.looks = raw.looks; // (each body carries the look it wears, island/loya/rebel-looks.js picks by it)
if (CLIPS) {
  const file = path.join(REPO, 'dist/island/assets/models/soldier-motion.json');
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, JSON.stringify({source: 'clips', rebel: {walk: walkJson(raw.rebel), idle: idleJson(raw.rebel)}, occupier: {walk: walkJson(raw.occupier), idle: idleJson(raw.occupier)}}));
  console.log(`${path.relative(REPO, file)}: clip-driven walk and idle, ${fs.statSync(file).size} bytes`);
  process.exit(0);
}
fs.mkdirSync(OUT, {recursive: true});
if (ENDING) {
  const d = raw.rebel, cell = Number(process.env.BAKE_CELL || 0.018);
  console.log(`bodies ${d.bodies.map(b => b.tris).join(', ')}, rifle ${d.rifle.tris}`);
  d.rifle = cluster(d.rifle, 0.012);
  d.bodies = d.bodies.map(b => cluster(b, cell));
  writeGlb(path.join(OUT, 'ending-band.glb'), 'band', d);
  process.exit(0);
}
fs.writeFileSync(path.join(OUT, 'soldier-motion.json'), JSON.stringify({source: 'procedural'}) + '\n'); // (the deploy replaces it in dist/)
// the recognition bands keep their edge: their red or green never mixes into the sleeve or the helmet
const band = (v, nrm, col) => {
  const [r, g, b] = col.subarray(v * 4, v * 4 + 3);
  return r > 150 && r > g * 2.2 && r > b * 2.2 ? 1 : g > 150 && g > r * 1.5 && g > b * 1.5 ? 2 : 0;
};
const CELL = Number(process.env.BAKE_CELL || 0.021),
  RIFLE_CELL = Number(process.env.BAKE_RIFLE_CELL || 0.02);
for (const d of [raw.rebel, raw.occupier]) {
  console.log(`rifle ${d.rifle.tris} tris, bodies ${d.bodies.map(b => b.tris).join(', ')}`);
  d.rifle = cluster(d.rifle, RIFLE_CELL);
  d.bodies = d.bodies.map(b => cluster(b, CELL, (v, nrm, col, lead) => lead * 4 + band(v, nrm, col)));
}
writeGlb(path.join(OUT, 'rebel-militia.glb'), 'rebel', raw.rebel);
writeGlb(path.join(OUT, 'occupier.glb'), 'occupier', raw.occupier);
