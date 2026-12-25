// What the map itself asks of the graphics card, with and without 89x-efc-loya-mapcells.js, and whether the picture stays the same. No soldiers, no gun:
// draws and triangles per picture on a slow turn at spots a player can stand on, as the renderer counts them, split by pass; then each view
// drawn without the finishing effects (film grain) and compared point by point. Counts are the same on any machine; no frame rates here.
// Usage: python3 build.py; node tools/dev/loya/map-cells.mjs <map[,map...]> [folder for pictures]   env: QUALITY=high  TIME=night WEATHER=rain  BIG=1 (pictures of 960x540)  PRE=code run before the map loads
// The old way is the same build with EFC_CELLS.split = true before the map loads.
import { writeFileSync, mkdirSync } from 'node:fs';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const maps = process.argv[2].split(','), dir = process.argv[3], q = process.env.QUALITY || 'high', night = process.env.TIME === 'night', weather = process.env.WEATHER || 'clear';
async function run(map, split) {
  const browser = await launchEfcBrowser(['--mute-audio']);
  try {
    const { page, errors } = await openGame({ browser, noMap: true, w: 320, h: 180, settings: { map, mode: 'raid', quality: q, dynres: false, eco: false } });
    const R = await page.evaluate(async ([map, split, night, weather, big, pre]) => {
      window.requestAnimationFrame = () => 1; Math.random = efcRng(12345); EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; EFC_CELLS.split = split; if (pre) (0, eval)(pre);
      const op = { id: 'cells', region: 'kastro', seed: 11, night, weather, response: 0, op: /^(convoy|forest)$/.test(map) ? 'column' : 'depot', level: 'compound', map, strength: 60, men: 60, force: 1, news: [], rebel: { id: 'player', name: 'Lead', level: 5, perks: {} }, allies: [] };
      efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = map; const t0 = performance.now(); await mapEnsure(map); const ms = performance.now() - t0;
      startMatch({}); for (let i = 0; i < 3; i++) matchTick(1 / 30, false);
      for (const e of entities) { e.off = true; if (e.model) e.model.root.visible = false; } vmScene.visible = false;
      const b = MAPL.def ? MAPL.def.bounds : MAP_DEFS[map].bounds, spots = [], W = big ? 960 : 480, H = big ? 540 : 270, rt = new THREE.WebGLRenderTarget(W, H), rb = renderer.renderBufferDirect;
      for (const [u, v] of [[0.5, 0.12], [0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.3, 0.7], [0.7, 0.7]]) { let id = -1; for (let y = 0; id < 0 && y < 16; y += 2) id = navNode(lerp(b.x0, b.x1, u), y, lerp(b.z0, b.z1, v)); if (id >= 0) spots.push([NAV.nx[id], NAV.ny[id] + 1.65, NAV.nz[id]]); }
      const by = { shadow: [0, 0], pre: [0, 0], screen: [0, 0] }, pics = [], inner = [], names = {}; let views = 0, cpu = 0;
      const set = (s, yaw, pitch = 0) => { camera.position.set(...s); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(); updateMapDetail(); updateShadows(); updatePostFx(); };
      const shot = () => { renderFrame(0); renderer.setRenderTarget(rt); const ac = renderer.autoClear; renderer.autoClear = true; renderer.render(scene, camera); renderer.autoClear = ac; const p = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, p); renderer.setRenderTarget(null); return p; };
      const info = renderer.info; info.autoReset = false;
      for (const s of spots) for (let d = 0; d < 4; d++) {
        for (let k = 0; k < 4; k++) {
          set([s[0] + k * 0.1, s[1], s[2]], d * Math.PI / 2 + k * 0.026, d === 3 ? -0.2 : 0);
          renderer.renderBufferDirect = function (cam, sc, geo, mat, o) {
            const c0 = info.render.calls, t0 = info.render.triangles, r = rb.apply(this, arguments); if (!k) return r;
            const P = csm.lights.some((l) => l.shadow.camera === cam) ? 'shadow' : scene.overrideMaterial && sc === scene ? 'pre' : 'screen', n = info.render.calls - c0, t = info.render.triangles - t0; by[P][0] += n; by[P][1] += t;
            const key = P + ' ' + (o.name || `${(o.parent && o.parent.name) || o.type} ${mat.name || mat.type.replace('Material', '')} ${geo.type.replace('Geometry', '')} ${Math.round((geo.index || geo.attributes.position).count / 3)}`).split(':').slice(0, 3).join(':'); (names[key] ||= [0, 0])[0] += n; names[key][1] += t; return r;
          };
          renderFrame(0); renderer.renderBufferDirect = rb; if (k) views++;
        }
        const p = shot(), fresh = () => { csm.lights.forEach((l) => { l.shadow.needsUpdate = true; }); renderer.shadowMap.needsUpdate = true; }; fresh(); pics.push(shot());
        if (!split) { EFC_CELLS.off = true; fresh(); const a = shot(); EFC_CELLS.off = false; let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - p[i]) > 2) n++; inner.push(n); }
      }
      const f = (v) => Math.round(v / views); for (const L of [by, names]) for (const k in L) L[k] = L[k].map(f);
      const enc = (p) => { let s = ''; for (let i = 0; i < p.length; i += 32768) s += String.fromCharCode(...p.subarray(i, i + 32768)); return btoa(s); };
      return { by, names, inner, ms: Math.round(ms), pics: pics.map(enc), W, H };
    }, [map, split, night, weather, !!process.env.BIG, process.env.PRE]);
    if (errors.length) console.log(map, split ? 'old' : 'new', errors.slice(0, 3));
    R.pics = R.pics.map((s) => Buffer.from(s, 'base64')); return R;
  } finally { await browser.close(); }
}
for (const map of maps) {
  try {
    const [A, B] = await Promise.all([run(map, true), run(map, false)]), sum = (R, i) => Object.values(R.by).reduce((a, v) => a + v[i], 0);
    const line = (R) => `${sum(R, 0)} draws, ${(sum(R, 1) / 1e3).toFixed(0)}k triangles  ` + Object.entries(R.by).map(([k, v]) => `${k} ${v[0]}/${(v[1] / 1e3).toFixed(0)}k`).join('  ');
    const diff = A.pics.map((a, i) => { let n = 0, m = 0; for (let j = 0; j < a.length; j += 4) { const d = Math.max(Math.abs(a[j] - B.pics[i][j]), Math.abs(a[j + 1] - B.pics[i][j + 1]), Math.abs(a[j + 2] - B.pics[i][j + 2])); if (d > 8) n++; m = Math.max(m, d); } return [n, m]; });
    console.log(`\n${map} (${q}${night ? ', night' : ''}${weather !== 'clear' ? ', ' + weather : ''})\n  old ${line(A)}\n  new ${line(B)}\n  points of ${A.W * A.H} that differ: whole map drawn against squares in view ${JSON.stringify(B.inner)}\n    old pieces against new [points off by more than 8 of 255, largest] ${JSON.stringify(diff)}`);
    if (process.env.TOP) for (const R of [A, B]) console.log('   ' + Object.entries(R.names).sort((a, b) => b[1][0] - a[1][0]).slice(0, +process.env.TOP).map(([k, v]) => `${k} ${v[0]}/${(v[1] / 1e3).toFixed(1)}k`).join(', '));
    if (dir) { mkdirSync(dir, { recursive: true }); diff.forEach((d, i) => { for (const [k, R] of [['old', A], ['new', B]]) writeFileSync(`${dir}/${map}-${i}-${k}.rgba`, R.pics[i]); }); }
  } catch (e) { console.log(map, 'FAILED', e.message.slice(0, 600)); }
}
