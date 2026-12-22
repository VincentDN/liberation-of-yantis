// The Yantov districts as one city (S56, card 3E): for every district, finds the walkable spots that see each shared landmark (84-efc-yantov.js:
// cathedral, bell tower, citadel, glass towers) and the sea, prints where the landmark was really built against the city plan, and shoots the
// view from the best spot, plus one high view turned the same way (north-east) everywhere. PNGs: <out-prefix>_<map>_<view>.png, facts: <out-prefix>_<map>.json.
// node tools/dev/efc/yantov-city-shots.mjs <out-prefix> [map,...] [view,...]   W=1600 H=900 for the size. Real frames, slow with software GL. Muted.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

// district map -> the table that holds its place in the city
const DISTRICTS = { embruns: '[0, 0]', meltem: 'EFC_YV_OLDTOWN.origin', floreal: 'EFC_YV_CENTRE.origin', givre: 'EFC_YV_STATION.city.origin', lotissement: 'EFC_YV_SUBURBS.origin', tephra: 'EFC_YQ.origin', sable: 'EFC_YV_HILL.origin' };
const prefix = path.resolve(process.argv[2] || 'yantov-city'), maps = (process.argv[3] || Object.keys(DISTRICTS).join(',')).split(',');
const only = process.argv[4] ? process.argv[4].split(',') : null, W = +(process.env.W || 1600), H = +(process.env.H || 900);
mkdirSync(path.dirname(prefix), { recursive: true });

for (const map of maps) {
  const browser = await launchEfcBrowser(['--mute-audio']);
  try {
    const { page, errors } = await openGame({ browser, noMap: true, w: W, h: H, settings: { map, minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
    await page.evaluate(async () => { // note where each landmark is built
      window.__marks = {}; freeArray = () => {}; // eslint-disable-line no-undef, no-func-assign -- keeps the geometry in memory for the rays below
      const note = (k, fn) => function (...a) { const e = DECOR.m.elements; (window.__marks[k] = window.__marks[k] || []).push([e[12], e[13], e[14]].map((v) => +v.toFixed(1))); return fn.apply(this, a); };
      efcYvCathedral = note('cathedral', efcYvCathedral); efcYvBellTower = note('belltower', efcYvBellTower); efcYvCitadel = note('citadel', efcYvCitadel); efcYvTower = note('towers', efcYvTower); // eslint-disable-line no-undef, no-func-assign
      await mapEnsure(Settings.map);
      window.requestAnimationFrame = () => 0;
    });
    await startSolo(page);
    const facts = await page.evaluate((org) => {
      for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
      for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
      const [ox, oz] = (0, eval)(org), Y = EFC_YANTOV, A = MAP_DEFS[MAPL.id].atmo, sl = Math.hypot(...A.sun);
      const out = { origin: [ox, oz], sun: { azimuth: +(Math.atan2(A.sun[2], A.sun[0]) * 180 / Math.PI).toFixed(1), height: +(Math.asin(A.sun[1] / sl) * 180 / Math.PI).toFixed(1), color: A.sunColor.toString(16), I: A.sunI }, fog: A.fog, fogD: A.fogD, fogH: A.fogH, sky: MAP_DEFS[MAPL.id].skyPhoto, marks: {}, views: {} };
      const high = { cathedral: [20, 30, 34], belltower: [22, 29, 34], citadel: [12, 19, 24], towers: [60, 80, 100] };
      const list = WORLD.meshes.map((m) => m.mesh || m).filter((m) => m && m.isMesh && m.geometry), ray = new THREE.Raycaster(), spots = []; ray.layers.enableAll();
      for (const m of list) m.updateMatrixWorld();
      for (let n = 0; n < NAV.count && spots.length < 90; n += 1) { const x = NAV.nx[n], z = NAV.nz[n], y = NAV.ny[n]; if (NAV.comp[n] !== NAV.comp[navNode(PL.ent.pos.x, PL.ent.pos.y, PL.ent.pos.z)]) continue; if (spots.every((s) => Math.hypot(s[0] - x, s[2] - z) > 7)) spots.push([x, y + 1.65, z]); }
      out.spots = spots.length; out.meshes = list.length;
      const seen = (s, t) => { const o = new V3(...s), d = new V3(...t).sub(o), L = d.length(); ray.set(o, d.normalize()); ray.near = 0.05; ray.far = L - 9; const h = ray.intersectObjects(list, false)[0]; return !h || (h.distance > L - 36 && /:stone:/.test(h.object.name)); }; // (the landmark's own walls count as seen)
      for (const k of ['cathedral', 'belltower', 'citadel', 'towers']) {
        const b = window.__marks[k], plan = [Y[k][0] - ox, Y[k][1] - oz]; if (!b) { out.marks[k] = 'not built'; continue; }
        const [x, y, z] = b[0]; let best = null, n = 0;
        out.marks[k] = { off: +Math.hypot(x - plan[0], z - plan[1]).toFixed(1), at: b[0], dist: Math.round(Math.hypot(...plan)) };
        for (const s of spots) { const c = high[k].filter((h) => seen(s, [x, y + h, z])).length; if (c) n++; const d = Math.hypot(s[0] - x, s[2] - z), v = c * 1000 - d; if (c && (!best || v > best.v)) best = { v, c, cam: s, look: [x, y + high[k][1] * 0.6, z] }; }
        out.marks[k].seenFrom = `${n}/${spots.length}`; if (best) out.views[k] = best;
      }
      { // the sea: west, 20 degrees either way, at the horizon
        let best = null, n = 0; for (const s of spots) { const c = [-0.3, 0, 0.3].filter((a) => seen(s, [s[0] - 230 * Math.cos(a), s[1] - 2, s[2] + 230 * Math.sin(a)])).length; if (c) n++; const v = c * 1000 - s[0]; if (c && (!best || v > best.v)) best = { v, c, cam: s, look: [s[0] - 200, s[1] - 2, s[2]] }; }
        out.marks.sea = `open to the west from ${n}/${spots.length}`; out.views.sea = best;
      }
      out.views.high = { cam: [-70, 62, 85], look: [60, 0, -40] };
      return out;
    }, DISTRICTS[map]);
    writeFileSync(`${prefix}_${map}.json`, JSON.stringify(facts, null, 1));
    console.log(map, JSON.stringify({ ...facts, views: undefined }));
    await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; }' });
    for (const [v, V] of Object.entries(facts.views)) {
      if (!V || (only && !only.includes(v))) continue;
      await page.evaluate((V) => {
        PL.ent.health = 100; matchTick(1 / 30, false); if (PL.ent.model) PL.ent.model.root.visible = false;
        vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
        for (let i = 0; i < 2; i++) { if (typeof waterUpdate === 'function') waterUpdate(1); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderFrame(0); }
      }, V);
      const out = `${prefix}_${map}_${v}.png`; await page.screenshot({ path: out, timeout: 300000 }); console.log('shot', out);
    }
    if (errors.length) console.log(errors);
  } finally { await browser.close(); }
}
