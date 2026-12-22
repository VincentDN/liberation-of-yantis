// How well the leaf grid (94i) agrees with the picture: looks between random places a soldier can stand on, through leaves; the grid's depth
// against the share of a standing man's head and chest that is really drawn from there (a marker rendered behind the real leaves).
// node tools/dev/efc/loya-leaf-truth.mjs [map ...]   (N looks a map, default 60)
import { openGame, launchEfcBrowser } from './harness.mjs';
const maps = process.argv.slice(2).length ? process.argv.slice(2) : ['simoun', 'roadblock', 'floreal'], N = +(process.env.N || 60), browser = await launchEfcBrowser(['--mute-audio']), all = [];
for (const map of maps) {
  const { page } = await openGame({ browser, settings: { map, mode: 'raid', quality: 'medium' } });
  const r = await page.evaluate(async (N) => {
    window.requestAnimationFrame = () => 0; for (const e of entities) if (e.model) e.model.root.visible = false;
    const R = rngOf(5), g = []; for (let i = 0; i < NAV.nx.length; i++) if (NAV.comp[i] === NAV.mainComp) g.push([NAV.nx[i], NAV.ny[i], NAV.nz[i]]);
    const cam = new THREE.PerspectiveCamera(5, 1, 0.1, 300), rt = new THREE.WebGLRenderTarget(64, 64), px = new Uint8Array(64 * 64 * 4), mk = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), new THREE.MeshBasicMaterial({ color: 0xff00ff, fog: false, toneMapped: false, side: 2 })); scene.add(mk);
    const count = () => { const o = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, 64, 64, px); renderer.setRenderTarget(o); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 90 && px[i + 2] > 200) n++; return n; };
    const out = []; let cells = 0; if (EFC_LEAF.d) for (const v of EFC_LEAF.d) if (v) cells++;
    let tries = 0; while (out.length < N && tries++ < 200000 && cells) {
      const p = R.pick(g), q = R.pick(g), d = hyp(p[0] - q[0], p[2] - q[2]); if (d < 8 || d > 60) continue;
      const a = new V3(p[0], p[1] + 1.65, p[2]), b = new V3(q[0], q[1] + 1.35, q[2]); const t = efcLeafDepth(a, b); if (t < 0.15 || !lineClear(a, b)) continue; if (out.length % 3 === 0 && t > 1) continue;
      cam.position.copy(a); cam.lookAt(b); cam.fov = 2 * Math.atan(0.7 / a.distanceTo(b)) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); mk.position.copy(b); mk.lookAt(a); mk.updateMatrixWorld();
      out.push([+t.toFixed(2), +(count() / (64 * 64 * 0.45 / 1.96)).toFixed(2), Math.round(d)]);
    }
    return { cells, looks: out };
  }, N);
  await page.close(); all.push(...r.looks); console.log(map, 'cells with leaves', r.cells, 'looks', r.looks.length);
}
for (const [a, b] of [[0.15, 0.4], [0.4, 0.7], [0.7, 1], [1, 1.3], [1.3, 1.7], [1.7, 2.5], [2.5, 99]]) { const L = all.filter((q) => q[0] >= a && q[0] < b).map((q) => q[1]).sort((p, q) => p - q); if (L.length) console.log(`depth ${a} to ${b}: ${L.length} looks, seen: median ${L[L.length >> 1]}, a tenth under ${L[Math.floor(L.length * 0.1)]}, a tenth over ${L[Math.floor(L.length * 0.9)]}`); }
await browser.close();
