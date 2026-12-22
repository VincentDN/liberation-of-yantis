// What each raid map asks of the graphics card: triangles and draw calls per frame at fixed walkable viewpoints, scenery only (no bots, no
// gun), on the High preset, plus the geometry memory of the map and the share of it that is far scenery. Counts come from the renderer, so
// they are the same on any machine; frame rates are not measured (software GPU here). Compare two builds or a district and its old look.
// Usage: node tools/dev/loya/district-weight.mjs <map[,map...]> [out.json]     OLD=1 : the old Riposte look of a Yantov district
import { writeFileSync } from 'node:fs';
import { openGame, startSolo, launchEfcBrowser } from '../efc/harness.mjs';

const maps = (process.argv[2] || 'embruns,meltem,lotissement,givre,floreal,tephra,sable').split(','), out = process.argv[3], res = {};
const OLD = 'window.EFC_KHAMSIN_DESERT = window.EFC_TEPHRA_VOLCANO = window.EFC_KERVENEC_BRETON = window.EFC_MELTEM_CLASSIC = window.EFC_SUBURBS_FRENCH = window.EFC_HORTUS_CLASSIC = window.EFC_GIVRE_ALPINE = window.EFC_DEPRECATED_MAPS = true;';
for (const map of maps) {
  const browser = await launchEfcBrowser(['--mute-audio']);
  try {
    const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map, minutes: 60, quality: process.env.QUALITY || 'high' }, init: 'window.requestAnimationFrame = ((f) => (cb) => (window.__stop ? 0 : f.call(window, cb)))(window.requestAnimationFrame);' + (process.env.OLD ? OLD : '') });
    await startSolo(page);
    res[map] = await page.evaluate(() => {
      window.__stop = true;
      for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
      for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
      if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false;
      const b = MAPL.def ? MAPL.def.bounds : MAP_DEFS[MAPL.id].bounds, frames = [];
      const shot = (cam, yaw) => {
        camera.position.set(...cam); camera.rotation.set(0, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
        if (typeof updateMapDetail === 'function') updateMapDetail();
        waterUpdate(1 / 30); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx();
        renderer.info.autoReset = false; renderer.info.reset(); renderFrame(0);
        frames.push({ cam: cam.map((v) => +v.toFixed(1)), yaw: +yaw.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles });
      };
      // 3 x 3 grid over the play area, each point moved to the nearest ground a player can stand on; four directions each
      for (const u of [0.2, 0.5, 0.8]) for (const v of [0.15, 0.5, 0.85]) {
        const x = b.x0 + (b.x1 - b.x0) * u, z = b.z0 + (b.z1 - b.z0) * v; let best = null;
        for (let r = 0; r < 12 && !best; r++) for (let k = 0; k < 16 && !best; k++) {
          const px = x + Math.cos(k * TAU / 16) * r, pz = z + Math.sin(k * TAU / 16) * r;
          if (px < b.x0 || px > b.x1 || pz < b.z0 || pz > b.z1) continue;
          const g = groundHeight(px, pz, 1.5); if (navClear(px, pz, g)) best = [px, g + 1.65, pz];
        }
        if (best) for (let k = 0; k < 4; k++) shot(best, k * Math.PI / 2);
      }
      const geo = { tris: 0, far: 0, bytes: 0, byMat: {} };
      MAPL.root.traverse((o) => {
        const g = o.geometry; if (!g || !g.attributes.position) return;
        const t = (g.index ? g.index.count : g.attributes.position.count) / 3; geo.tris += t;
        for (const a of [...Object.values(g.attributes), g.index]) if (a) geo.bytes += a.count * a.itemSize * (a === g.index ? a.count && g.attributes.position.count > 65535 ? 4 : 2 : 4);
        if (/^map:/.test(o.name)) { const s = g.boundingSphere, m = o.name.split(':'); if (s.radius > 150 || Math.hypot(s.center.x, s.center.z) - s.radius > 60) { geo.far += t; geo.byMat[m[1]] = (geo.byMat[m[1]] || 0) + t; } }
      });
      return { frames, geo };
    });
    const F = res[map].frames, avg = (k) => Math.round(F.reduce((s, f) => s + f[k], 0) / F.length), max = (k) => Math.max(...F.map((f) => f[k])), G = res[map].geo;
    res[map].sum = { views: F.length, tris: avg('tris'), trisMax: max('tris'), calls: avg('calls'), callsMax: max('calls') };
    console.log(map.padEnd(12), JSON.stringify(res[map].sum), `geometry ${(G.tris / 1e3).toFixed(0)} k tris, ${(G.bytes / 1e6).toFixed(1)} MB; wide or far meshes ${(G.far / 1e3).toFixed(0)} k`);
    if (process.env.MATS) console.log('  ', JSON.stringify(G.byMat));
    if (errors.length) console.log(errors.slice(0, 5));
  } finally { await browser.close(); }
}
if (out) writeFileSync(out, JSON.stringify(res));
